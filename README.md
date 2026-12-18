# leap-site

Zero-dependency static HTML + CSS website for **Leap** (iOS spatial logic puzzle), designed for GitHub Pages at `https://adenes.github.io/leap-site/`.

## Files

| File | Purpose |
| :--- | :--- |
| `index.html` | Marketing & overview page introducing Leap, gameplay rules, board tiers, and LEAP+. |
| `board.html` | Direct / Universal Link subpage (`?code=XXXX-XXXX`) to preview, copy, or open a shared board in Leap. |
| `board.js` | Zero-dependency JS port of `BoardCodeCodec` (SHA-256 + Crockford Base32 checksum) and board page controller. |
| `support.html` | Support contact page (`mailto:` link) and user / App Review FAQ. |
| `privacy.html` | App Store–compliant Privacy Policy matching Leap's on-device and iCloud KVS practices. |
| `styles.css` | Shared responsive stylesheet implementing Sunlit Pond (Light) and Firefly Pond (Dark). |
| `.nojekyll` | Preserves `.well-known/` when deployed on GitHub Pages. |
| `.well-known/apple-app-site-association` | Apple Universal Links association manifest for `38654ABKL9.com.leapgame.leap`. |
| `_headers` | `Content-Type: application/json` header rule for Cloudflare Pages / Netlify hosting. |
| `assets/` | Resized light/dark app icons, Apple touch icon, and favicons. |

## Board Direct & Universal Links

Shareable board links use the format:

```text
https://adenes.github.io/leap-site/board.html?code=XXXX-XXXX
```

`board.js` validates the 8-character Crockford Base32 checksum locally in the browser (supporting lowercase, whitespace, missing hyphens, and `O`/`I`/`L` lookalikes), displays the board's grid tier, provides one-tap **Copy Code** / **Copy Link** actions, and links directly to `leap://board/XXXX-XXXX`.

### Important iOS Universal Links Hosting Requirements

While `board.html?code=XXXX-XXXX` works immediately on GitHub Pages as a shareable web landing page (and via the `leap://board/XXXX-XXXX` custom scheme), full automatic **iOS Universal Links** (opening the app straight from a tap without passing through Safari) have two strict Apple requirements that plain project-subpath GitHub Pages (`adenes.github.io/leap-site/`) cannot satisfy alone:

1. **Domain-root AASA path:** Apple's `swcd` daemon fetches `apple-app-site-association` strictly from the **domain root** (`https://<host>/.well-known/apple-app-site-association`), never from a repository subpath like `/leap-site/.well-known/...`.
2. **`Content-Type: application/json` header:** Plain GitHub Pages serves extensionless files as `application/octet-stream`, whereas Apple expects `application/json` with no redirects.

**Recommended zero-cost setup for full Universal Links:** Deploy `adenes/leap-site` on **Cloudflare Pages** or **Netlify** (both honor `_headers` and serve `.well-known/apple-app-site-association` at the domain root with `Content-Type: application/json`), or front a custom domain with Cloudflare.

## Pre-Launch Checklist

Before pushing to GitHub, replace `TODO_SUPPORT_EMAIL` across `support.html` and `privacy.html` with your live support email address:

```bash
rg "TODO_SUPPORT_EMAIL"
```

## Local Preview

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` and inspect desktop and mobile viewport sizes in both light and dark modes.

## GitHub Pages Deployment

Once `TODO_SUPPORT_EMAIL` has been replaced and the `adenes/leap-site` repository exists on GitHub:

```bash
git push -u origin main
```

Enable GitHub Pages via **Repository -> Settings -> Pages -> Source: Deploy from a branch -> `main` / `(root)` -> Save**, or with the GitHub CLI:

```bash
gh api -X POST repos/adenes/leap-site/pages \
  -f build_type=legacy \
  -f "source[branch]=main" \
  -f "source[path]=/"
```

## App Store Connect URLs

- **Marketing URL** *(optional)*: `https://adenes.github.io/leap-site/`
- **Support URL** *(required)*: `https://adenes.github.io/leap-site/support.html`
- **Privacy Policy URL** *(required)*: `https://adenes.github.io/leap-site/privacy.html`
- **Terms of Use**: `https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`
