# Austin Oduma: Portfolio

A static portfolio site (HTML, CSS, JavaScript). No build step, no backend, no framework.
Live site: **https://austinoduma9.github.io/austinportfolio/**

```
index.html
css/styles.css
js/main.js
assets/
  favicon.svg
  profile-cutout.webp      (your photo, background removed: shown on the page)
  profile.jpg              (your photo, used by search engines)
  og-image.jpg             (placeholder share image)
  Austin_Oduma_CV.pdf      (your CV)
  projects/
    rentroll.mp4           (3D building animation)
    rentroll.png           (still frame shown before it plays)
    remote-phonebook.jpg   (advert image)
    oduma-hub.jpg          (screenshot)
```

## Preview on your computer

```bash
python3 -m http.server 8000
```

Open http://localhost:8000.

## Deployment

GitHub Pages publishes the `main` branch (Settings → Pages → Deploy from a branch → `main`, `/ (root)`).
Push a change and the site updates within a few minutes.

## Updating images and CV

Keep the same file names and no code changes are needed.
File names are case-sensitive on GitHub (`profile.jpg` is not `Profile.JPG`).

| What | File | Recommended |
|---|---|---|
| Your photo (on page) | `assets/profile-cutout.webp` | Transparent background, 4:5, about 760×950, under 150 KB |
| Your photo (search) | `assets/profile.jpg` | Any clear portrait, under 150 KB |
| Share image | `assets/og-image.jpg` | 1200×630, under 300 KB |
| Your CV | `assets/Austin_Oduma_CV.pdf` | PDF, under 2 MB |

Use screenshots with sample data only. Do not show real tenant names, phone numbers or contacts.

## Common edits

- **Text:** edit `index.html`. The terminal answers are repeated in `js/main.js`.
- **Colours:** the variables at the top of `css/styles.css`.
- **Skill signal bars:** change `data-level` (2, 3 or 4) and the matching `aria-label` in `index.html`.
- **Contact form via Formspree:** follow the comment above the `<form>` in `index.html`.
- **Custom domain:** also update the `https://austinoduma9.github.io/austinportfolio/` addresses in the `<head>` of `index.html`.

## Checks

- Run Lighthouse (Chrome DevTools → Lighthouse) on the live URL, on both Mobile and Desktop.
- Check the share preview with https://www.linkedin.com/post-inspector/
