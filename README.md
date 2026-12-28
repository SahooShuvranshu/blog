# 📝 Blog — Shuvransu Sekhar Sahoo

A fast, secure, zero-framework static blog matching the **Discord Retro Brutalist** design of [sahooshuvranshu.is-a.dev](https://sahooshuvranshu.is-a.dev).

🌐 **Live Site:** https://sahooshuvranshu.is-a.dev/blog/

---

## ✨ Features

- **Clean Slug URLs & Real Link Previews:** Every Markdown post builds to `/blog/<slug>/index.html` with baked-in Open Graph, Twitter Card, canonical URL, and JSON-LD `BlogPosting` metadata.
- **Zero-Framework Build:** Pure HTML/CSS/JS built by `scripts/build.mjs` using pinned `marked`, `highlight.js`, and `sanitize-html`.
- **Strong Static Security:** Build-time HTML sanitization, strict Content Security Policy (zero inline executable JS), slug allowlisting for legacy `?slug=` redirects, and `rel="noopener noreferrer"` on external links.
- **Search & Tag Filtering:** Instant client-side search + multi-tag pills with accessible focus outlines and mobile `≥44px` touch targets.
- **Reader Experience:** Adaptive layout (`600px` homepage, `720px` post view), reading time estimate, reading progress bar, collapsible Table of Contents, syntax-highlighted code blocks with one-click **Copy**, and Prev/Next navigation.
- **Feeds & SEO:** Auto-generated `posts.json`, `sitemap.xml`, `feed.xml` (RSS 2.0), and styled `404.html`.
- **Optional Comments:** Giscus (GitHub Discussions) ready out of the box.

---

## 📁 Project Structure

```text
blog/
├── posts/                     # Markdown blog posts (YAML frontmatter + GFM)
├── scripts/
│   ├── config.mjs             # Site metadata, CSP policy & Giscus config
│   ├── build.mjs              # Static generator -> dist/
│   └── verify.mjs             # Post-build security & SEO checks
├── src/
│   ├── styles.css             # Shared Discord Retro Brutalist stylesheet
│   ├── blog.js                # Search, filters, progress bar, TOC, copy button
│   └── redirect.js            # Safe legacy post.html?slug= redirect
├── .github/workflows/
│   └── deploy.yml             # Automated GitHub Pages build & deploy
└── package.json
```

---

## 🚀 Local Development

```bash
npm install
npm run build
npm test
```

Preview locally:

```bash
python3 -m http.server -d dist 8765
```

---

## ✍️ Adding a New Post

Create `posts/my-new-post.md`:

```markdown
---
title: "My New Post Title"
date: "2026-12-28"
description: "Short summary for cards, SEO, and Discord/X previews."
slug: "my-new-post"
tags: [ai, python, linux]
---

Write your post in GitHub Flavored Markdown here!
```

Push to `main` — GitHub Actions builds and deploys `/blog/my-new-post/`, updates `posts.json`, `sitemap.xml`, and `feed.xml` automatically.

---

## ⚙️ One-Time Setup Notes

1. **GitHub Pages Source:** Go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
2. **Giscus Comments (Optional):** Enable **GitHub Discussions** on this repo, grab your `repoId` and `categoryId` from [giscus.app](https://giscus.app/), and update `giscus` in `scripts/config.mjs` with `enabled: true`.

---

## 📧 Contact

- Portfolio: [sahooshuvranshu.is-a.dev](https://sahooshuvranshu.is-a.dev)
- Blog: [sahooshuvranshu.is-a.dev/blog/](https://sahooshuvranshu.is-a.dev/blog/)
- Email: `contact@sahooshuvranshu.is-a.dev`
- GitHub: [@SahooShuvranshu](https://github.com/SahooShuvranshu)
