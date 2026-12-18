# leap-site

Zero-dependency static HTML + CSS website for **Leap** (iOS spatial logic puzzle), designed for GitHub Pages at `https://adenes.github.io/leap-site/`.

## Files

| File | Purpose |
| :--- | :--- |
| `index.html` | Marketing & overview page introducing Leap, gameplay rules, board tiers, and LEAP+. |
| `support.html` | Support contact page (`mailto:` link) and user / App Review FAQ. |
| `privacy.html` | App Store–compliant Privacy Policy matching Leap's on-device and iCloud KVS practices. |
| `styles.css` | Shared responsive stylesheet implementing Sunlit Pond (Light) and Firefly Pond (Dark). |
| `assets/` | Resized light/dark app icons, Apple touch icon, and favicons. |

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
