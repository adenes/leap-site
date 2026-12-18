(function (root) {
  "use strict";

  var ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  var DECODE_TABLE = Object.create(null);
  for (var i = 0; i < ALPHABET.length; i++) {
    DECODE_TABLE[ALPHABET[i]] = i;
  }
  DECODE_TABLE["O"] = 0;
  DECODE_TABLE["I"] = 1;
  DECODE_TABLE["L"] = 1;

  var TIERS = [
    {
      rawValue: 0,
      id: "warmUp",
      name: "Warm-up",
      gridSize: 4,
      gridDescription: "4\u00d74",
      playableCells: 16,
      waterCells: 0,
      maxJump: 3,
      accentIndex: 1
    },
    {
      rawValue: 1,
      id: "standard",
      name: "Standard",
      gridSize: 5,
      gridDescription: "5\u00d75",
      playableCells: 20,
      waterCells: 5,
      maxJump: 3,
      accentIndex: 2
    },
    {
      rawValue: 2,
      id: "deep",
      name: "Deep",
      gridSize: 5,
      gridDescription: "5\u00d75",
      playableCells: 23,
      waterCells: 2,
      maxJump: 3,
      accentIndex: 3
    },
    {
      rawValue: 3,
      id: "master",
      name: "Master",
      gridSize: 6,
      gridDescription: "6\u00d76",
      playableCells: 28,
      waterCells: 8,
      maxJump: 4,
      accentIndex: 4
    }
  ];

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str);
    }
    var utf8 = unescape(encodeURIComponent(str));
    var out = new Uint8Array(utf8.length);
    for (var j = 0; j < utf8.length; j++) {
      out[j] = utf8.charCodeAt(j);
    }
    return out;
  }

  var CHK_PREFIX = utf8Bytes("LEAP:chk:v1:");
  var MASK_PREFIX = utf8Bytes("LEAP:mask:v1:");

  var SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function rotr(value, bits) {
    return (value >>> bits) | (value << (32 - bits));
  }

  /**
   * Synchronous FIPS 180-4 SHA-256 over a Uint8Array, returning a 32-byte Uint8Array.
   */
  function sha256(message) {
    var msgLen = message.length;
    var bitLenHi = Math.floor((msgLen * 8) / 0x100000000);
    var bitLenLo = (msgLen * 8) >>> 0;
    var paddedLen = Math.ceil((msgLen + 9) / 64) * 64;
    var padded = new Uint8Array(paddedLen);
    padded.set(message, 0);
    padded[msgLen] = 0x80;
    var dv = new DataView(padded.buffer);
    dv.setUint32(paddedLen - 8, bitLenHi, false);
    dv.setUint32(paddedLen - 4, bitLenLo, false);

    var h0 = 0x6a09e667;
    var h1 = 0xbb67ae85;
    var h2 = 0x3c6ef372;
    var h3 = 0xa54ff53a;
    var h4 = 0x510e527f;
    var h5 = 0x9b05688c;
    var h6 = 0x1f83d9ab;
    var h7 = 0x5be0cd19;

    var w = new Uint32Array(64);

    for (var offset = 0; offset < paddedLen; offset += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = dv.getUint32(offset + t * 4, false);
      }
      for (var t2 = 16; t2 < 64; t2++) {
        var s0 = rotr(w[t2 - 15], 7) ^ rotr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3);
        var s1 = rotr(w[t2 - 2], 17) ^ rotr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10);
        w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
      }

      var a = h0;
      var b = h1;
      var c = h2;
      var d = h3;
      var e = h4;
      var f = h5;
      var g = h6;
      var h = h7;

      for (var idx = 0; idx < 64; idx++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + SHA256_K[idx] + w[idx]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }

    var out = new Uint8Array(32);
    var outView = new DataView(out.buffer);
    outView.setUint32(0, h0, false);
    outView.setUint32(4, h1, false);
    outView.setUint32(8, h2, false);
    outView.setUint32(12, h3, false);
    outView.setUint32(16, h4, false);
    outView.setUint32(20, h5, false);
    outView.setUint32(24, h6, false);
    outView.setUint32(28, h7, false);
    return out;
  }

  function concatBytes(prefix, rest) {
    var combined = new Uint8Array(prefix.length + rest.length);
    combined.set(prefix, 0);
    combined.set(rest, prefix.length);
    return combined;
  }

  function bigEndianBytes32(value) {
    var v = value >>> 0;
    return new Uint8Array([
      (v >>> 24) & 0xff,
      (v >>> 16) & 0xff,
      (v >>> 8) & 0xff,
      v & 0xff
    ]);
  }

  function computeChecksum10(plain30) {
    var digest = sha256(concatBytes(CHK_PREFIX, bigEndianBytes32(plain30)));
    return ((digest[0] << 2) | (digest[1] >>> 6)) & 0x03ff;
  }

  function computeMask30(chk10) {
    var chkBytes = new Uint8Array([(chk10 >>> 8) & 0xff, chk10 & 0xff]);
    var digest = sha256(concatBytes(MASK_PREFIX, chkBytes));
    var raw32 = ((digest[0] << 24) | (digest[1] << 16) | (digest[2] << 8) | digest[3]) >>> 0;
    return (raw32 & 0x3fffffff) >>> 0;
  }

  function encodeBoardCode(tierRaw, seed28) {
    var tierIndex = tierRaw & 0x03;
    var tier = TIERS[tierIndex];
    var clampedSeed = (seed28 & 0x0fffffff) >>> 0;
    var plain30 = (((tierIndex << 28) >>> 0) | clampedSeed) >>> 0;
    var chk10 = computeChecksum10(plain30);
    var mask30 = computeMask30(chk10);
    var obf30 = (plain30 ^ mask30) >>> 0;
    var packed40 = (BigInt(obf30) << 10n) | BigInt(chk10);

    var chars = [];
    for (var shift = 35n; shift >= 0n; shift -= 5n) {
      var alphabetIdx = Number((packed40 >> shift) & 0x1fn);
      chars.push(ALPHABET[alphabetIdx]);
    }
    var canonical = chars.join("");
    var formatted = canonical.slice(0, 4) + "-" + canonical.slice(4);
    return {
      ok: true,
      canonical: canonical,
      formatted: formatted,
      tier: tier,
      seed28: clampedSeed
    };
  }

  function decodeBoardCode(rawInput) {
    var upper = String(rawInput || "").toUpperCase();
    var cleaned = [];
    for (var k = 0; k < upper.length; k++) {
      var ch = upper[k];
      if (ch === "-" || ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\u00b7") {
        continue;
      }
      cleaned.push(ch);
    }

    if (cleaned.length !== 8) {
      return {
        ok: false,
        error: "invalidLength",
        actualLength: cleaned.length,
        message: "Board codes must be 8 characters (e.g. K7M2-X9Q4)."
      };
    }

    var packed40 = 0n;
    for (var m = 0; m < cleaned.length; m++) {
      var c = cleaned[m];
      var val = DECODE_TABLE[c];
      if (val === undefined) {
        return {
          ok: false,
          error: "invalidCharacter",
          char: c,
          message: "That code contains unsupported characters."
        };
      }
      packed40 = (packed40 << 5n) | BigInt(val);
    }

    var chk10 = Number(packed40 & 0x03ffn);
    var obf30 = Number((packed40 >> 10n) & 0x3fffffffn) >>> 0;
    var mask30 = computeMask30(chk10);
    var plain30 = (obf30 ^ mask30) >>> 0;

    var expectedChk10 = computeChecksum10(plain30);
    if (expectedChk10 !== chk10) {
      return {
        ok: false,
        error: "invalidChecksum",
        message: "Unrecognized board code. Check for typos and try again."
      };
    }

    var tierRaw = (plain30 >>> 28) & 0x03;
    if (!TIERS[tierRaw]) {
      return {
        ok: false,
        error: "invalidChecksum",
        message: "Unrecognized board code. Check for typos and try again."
      };
    }
    var seed28 = (plain30 & 0x0fffffff) >>> 0;
    return encodeBoardCode(tierRaw, seed28);
  }

  function extractFirstValidCode(text) {
    var source = String(text || "");
    var direct = decodeBoardCode(source);
    if (direct.ok) {
      return direct;
    }
    var tokens = source.split(/\s+/);
    for (var t = 0; t < tokens.length; t++) {
      var trimmed = tokens[t].replace(/^[^\p{L}\p{N}-]+|[^\p{L}\p{N}-]+$/gu, "");
      if (!trimmed) continue;
      var decoded = decodeBoardCode(trimmed);
      if (decoded.ok) {
        return decoded;
      }
    }
    return null;
  }

  function formatLiveInput(raw) {
    var stripped = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    var limited = stripped.slice(0, 11);
    if (limited.length > 4 && limited.length <= 8) {
      return limited.slice(0, 4) + "-" + limited.slice(4);
    }
    return limited;
  }

  function extractRawCodeFromLocation(locationLike) {
    var search = (locationLike && locationLike.search) || "";
    var hash = (locationLike && locationLike.hash) || "";

    if (search) {
      var params = new URLSearchParams(search);
      var fromQuery = params.get("code");
      if (fromQuery !== null && fromQuery.trim() !== "") {
        return fromQuery.trim();
      }
      var shortQuery = params.get("c");
      if (shortQuery !== null && shortQuery.trim() !== "") {
        return shortQuery.trim();
      }
    }

    if (hash && hash.length > 1) {
      var hashBody = hash.slice(1).trim();
      if (hashBody.indexOf("=") !== -1) {
        var hashParams = new URLSearchParams(hashBody);
        var fromHashCode = hashParams.get("code") || hashParams.get("c");
        if (fromHashCode && fromHashCode.trim() !== "") {
          return fromHashCode.trim();
        }
      }
      return decodeURIComponent(hashBody);
    }

    return "";
  }

  var LeapBoardCodec = {
    TIERS: TIERS,
    sha256: sha256,
    encodeBoardCode: encodeBoardCode,
    decodeBoardCode: decodeBoardCode,
    extractFirstValidCode: extractFirstValidCode,
    formatLiveInput: formatLiveInput,
    extractRawCodeFromLocation: extractRawCodeFromLocation
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = LeapBoardCodec;
  } else {
    root.LeapBoardCodec = LeapBoardCodec;
  }

  // MARK: - Browser UI Controller

  if (typeof document === "undefined") {
    return;
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopyText(text);
      });
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function fallbackCopyText(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_) {
      copied = false;
    }
    document.body.removeChild(area);
    return copied;
  }

  function buildCanonicalBoardURL(formattedCode) {
    var url = new URL(window.location.href);
    url.search = "?code=" + encodeURIComponent(formattedCode);
    url.hash = "";
    return url.toString();
  }

  function initBoardPage() {
    var validSection = document.getElementById("board-valid");
    var invalidSection = document.getElementById("board-invalid");
    var lookupCard = document.getElementById("board-lookup-card");
    var lookupHeading = document.getElementById("board-lookup-heading");
    var lookupSubtitle = document.getElementById("board-lookup-subtitle");

    var codeDisplay = document.getElementById("board-code-display");
    var tierBadge = document.getElementById("board-tier-badge");
    var metaText = document.getElementById("board-meta-text");
    var manualCodeInline = document.getElementById("manual-code-inline");
    var openInAppBtn = document.getElementById("open-in-app-btn");
    var copyCodeBtn = document.getElementById("copy-code-btn");
    var copyCodeLabel = document.getElementById("copy-code-label");
    var copyLinkBtn = document.getElementById("copy-link-btn");
    var copyLinkLabel = document.getElementById("copy-link-label");

    var invalidMsgEl = document.getElementById("invalid-code-message");
    var invalidRawEl = document.getElementById("invalid-code-raw");

    var lookupForm = document.getElementById("board-lookup-form");
    var codeInput = document.getElementById("board-code-input");
    var lookupStatus = document.getElementById("lookup-status");

    if (!validSection || !invalidSection || !lookupForm || !codeInput) {
      return;
    }

    var defaultTitle = document.title;
    var activeFormattedCode = "";
    var copyCodeTimer = null;
    var copyLinkTimer = null;

    function resetCopyTimers() {
      if (copyCodeTimer) {
        clearTimeout(copyCodeTimer);
        copyCodeTimer = null;
      }
      if (copyLinkTimer) {
        clearTimeout(copyLinkTimer);
        copyLinkTimer = null;
      }
      if (copyCodeBtn && copyCodeLabel) {
        copyCodeBtn.classList.remove("is-copied");
        copyCodeLabel.textContent = "Copy Code";
      }
      if (copyLinkBtn && copyLinkLabel) {
        copyLinkBtn.classList.remove("is-copied");
        copyLinkLabel.textContent = "Copy Link";
      }
    }

    function setLookupFeedback(decoded, rawValue) {
      lookupStatus.classList.remove("is-valid", "is-error");
      var trimmed = String(rawValue || "").trim();
      if (!trimmed) {
        lookupStatus.textContent = "Paste an 8-character code (XXXX-XXXX) or a full Leap share caption.";
        return;
      }
      if (decoded && decoded.ok) {
        lookupStatus.classList.add("is-valid");
        lookupStatus.textContent = "Valid \u00b7 " + decoded.tier.gridDescription + " " + decoded.tier.name;
        return;
      }
      if (decoded && decoded.error === "invalidCharacter") {
        lookupStatus.classList.add("is-error");
        lookupStatus.textContent = decoded.message;
        return;
      }
      if (decoded && decoded.error === "invalidLength" && decoded.actualLength < 8) {
        lookupStatus.textContent = decoded.actualLength + "/8 characters";
        return;
      }
      lookupStatus.classList.add("is-error");
      lookupStatus.textContent = (decoded && decoded.message) || "Unrecognized board code.";
    }

    function renderFromRawCode(rawCode, urlSyncMode) {
      resetCopyTimers();
      var trimmed = String(rawCode || "").trim();

      if (!trimmed) {
        activeFormattedCode = "";
        validSection.hidden = true;
        invalidSection.hidden = true;
        lookupCard.classList.remove("is-secondary");
        if (lookupHeading) lookupHeading.textContent = "Open a Leap Board";
        if (lookupSubtitle) {
          lookupSubtitle.textContent = "Enter an 8-character board code or paste a friend\u2019s shared Leap result to verify it and generate its direct link.";
        }
        document.title = defaultTitle;
        codeInput.value = "";
        setLookupFeedback(null, "");
        return;
      }

      var decoded = decodeBoardCode(trimmed);
      if (decoded.ok) {
        activeFormattedCode = decoded.formatted;
        validSection.hidden = false;
        invalidSection.hidden = true;
        lookupCard.classList.add("is-secondary");
        if (lookupHeading) lookupHeading.textContent = "Load Another Board Code";
        if (lookupSubtitle) {
          lookupSubtitle.textContent = "Paste another XXXX-XXXX code or Leap result caption to switch boards.";
        }

        document.title = "Leap Board " + decoded.formatted + " (" + decoded.tier.gridDescription + " " + decoded.tier.name + ") \u2014 Play in Leap";
        codeDisplay.textContent = decoded.formatted;
        if (manualCodeInline) manualCodeInline.textContent = decoded.formatted;

        tierBadge.textContent = decoded.tier.gridDescription + " " + decoded.tier.name;
        tierBadge.className = "tier-size tier-badge--" + decoded.tier.accentIndex;

        metaText.textContent =
          decoded.tier.playableCells +
          " lily pads \u00b7 Jumps 1\u2013" +
          decoded.tier.maxJump +
          " \u00b7 100% offline";

        openInAppBtn.setAttribute("href", "leap://board/" + decoded.formatted);
        openInAppBtn.setAttribute("aria-label", "Open board " + decoded.formatted + " in Leap");

        codeInput.value = "";
        setLookupFeedback(null, "");

        if (window.location.protocol.indexOf("http") === 0) {
          var canonicalUrl = buildCanonicalBoardURL(decoded.formatted);
          if (urlSyncMode === "push" && window.location.href !== canonicalUrl) {
            window.history.pushState({ code: decoded.formatted }, "", canonicalUrl);
          } else if (urlSyncMode === "replace" && window.location.href !== canonicalUrl) {
            window.history.replaceState({ code: decoded.formatted }, "", canonicalUrl);
          }
        }
      } else {
        activeFormattedCode = "";
        validSection.hidden = true;
        invalidSection.hidden = false;
        lookupCard.classList.remove("is-secondary");
        if (lookupHeading) lookupHeading.textContent = "Fix or Enter a Board Code";
        if (lookupSubtitle) {
          lookupSubtitle.textContent = "Check for typos below, or paste the full shared Leap message to extract the code automatically.";
        }
        document.title = "Unrecognized Board Code \u2014 Leap";
        if (invalidMsgEl) invalidMsgEl.textContent = decoded.message;
        if (invalidRawEl) invalidRawEl.textContent = trimmed;

        codeInput.value = formatLiveInput(trimmed);
        setLookupFeedback(decoded, codeInput.value);
      }
    }

    if (copyCodeBtn) {
      copyCodeBtn.addEventListener("click", function () {
        if (!activeFormattedCode) return;
        copyTextToClipboard(activeFormattedCode).then(function () {
          copyCodeBtn.classList.add("is-copied");
          if (copyCodeLabel) copyCodeLabel.textContent = "Copied!";
          if (copyCodeTimer) clearTimeout(copyCodeTimer);
          copyCodeTimer = setTimeout(function () {
            copyCodeBtn.classList.remove("is-copied");
            if (copyCodeLabel) copyCodeLabel.textContent = "Copy Code";
          }, 1800);
        });
      });
    }

    if (copyLinkBtn) {
      copyLinkBtn.addEventListener("click", function () {
        if (!activeFormattedCode) return;
        var shareUrl = buildCanonicalBoardURL(activeFormattedCode);
        copyTextToClipboard(shareUrl).then(function () {
          copyLinkBtn.classList.add("is-copied");
          if (copyLinkLabel) copyLinkLabel.textContent = "Link Copied!";
          if (copyLinkTimer) clearTimeout(copyLinkTimer);
          copyLinkTimer = setTimeout(function () {
            copyLinkBtn.classList.remove("is-copied");
            if (copyLinkLabel) copyLinkLabel.textContent = "Copy Link";
          }, 1800);
        });
      });
    }

    codeInput.addEventListener("input", function () {
      var raw = codeInput.value;
      var extracted = raw.length > 9 || /\s/.test(raw) ? extractFirstValidCode(raw) : null;
      if (extracted) {
        codeInput.value = extracted.formatted;
        setLookupFeedback(extracted, extracted.formatted);
        return;
      }
      var formatted = formatLiveInput(raw);
      if (formatted !== raw) {
        codeInput.value = formatted;
      }
      setLookupFeedback(decodeBoardCode(codeInput.value), codeInput.value);
    });

    lookupForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var raw = codeInput.value.trim();
      var extracted = extractFirstValidCode(raw);
      if (extracted) {
        renderFromRawCode(extracted.formatted, "push");
        validSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      var decoded = decodeBoardCode(raw);
      setLookupFeedback(decoded, raw);
      codeInput.focus();
    });

    window.addEventListener("popstate", function () {
      renderFromRawCode(extractRawCodeFromLocation(window.location), "none");
    });

    renderFromRawCode(extractRawCodeFromLocation(window.location), "replace");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBoardPage);
  } else {
    initBoardPage();
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
