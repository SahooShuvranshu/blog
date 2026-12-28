<div align="center">

<a href="https://sahooshuvranshu.is-a.dev/blog/">
  <img src="https://avatars.githubusercontent.com/u/70892515?v=4" alt="Shuvransu Sekhar Sahoo Avatar" width="96" height="96" />
</a>

# Shuvransu Sekhar Sahoo — Blog

**Retro Discord Brutalist Static Blog — Part of [sahooshuvranshu.is-a.dev](https://sahooshuvranshu.is-a.dev/).**  
Built with a **zero-framework Node.js generator**, pre-rendered clean `/<slug>/` URLs, build-time syntax highlighting & HTML sanitization, and deployed on **GitHub Pages Actions** at **[sahooshuvranshu.is-a.dev/blog/](https://sahooshuvranshu.is-a.dev/blog/)**.

<p>
  <a href="https://sahooshuvranshu.is-a.dev/blog/">🌐 Live Blog</a> •
  <a href="https://sahooshuvranshu.is-a.dev/">🏠 Main Portfolio</a> •
  <a href="#-key-features">✨ Features</a> •
  <a href="#-architecture">⚙️ Architecture</a> •
  <a href="#-quick-start">🚀 Quick Start</a> •
  <a href="#-writing-a-post">✍️ Write a Post</a>
</p>

<!-- Core Stack -->
[![Node.js](https://img.shields.io/badge/Node.js-22+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![HTML5](https://img.shields.io/badge/HTML5-Static_Pages-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://html.spec.whatwg.org/)
[![CSS3](https://img.shields.io/badge/CSS3-Discord_Brutalism-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://www.w3.org/Style/CSS/)
[![Markdown](https://img.shields.io/badge/Markdown-GFM-000000?style=for-the-badge&logo=markdown&logoColor=white)](https://github.github.com/gfm/)
[![GitHub Actions](https://img.shields.io/badge/Deploy-GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)](.github/workflows/deploy.yml)

<!-- Site & Repository Metadata -->
[![Blog Status](https://img.shields.io/website?url=https%3A%2F%2Fsahooshuvranshu.is-a.dev%2Fblog%2F&up_message=online&down_message=offline&style=for-the-badge&logo=githubpages&logoColor=white&label=Status)](https://sahooshuvranshu.is-a.dev/blog/)
[![Main Repo](https://img.shields.io/badge/Part_of-SahooShuvranshu.github.io-5865F2?style=for-the-badge&logo=github&logoColor=white)](https://github.com/SahooShuvranshu/SahooShuvranshu.github.io)
[![License](https://img.shields.io/github/license/SahooShuvranshu/blog?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](LICENSE)
[![Stars](https://img.shields.io/github/stars/SahooShuvranshu/blog?style=for-the-badge&color=FFD700&logo=github)](https://github.com/SahooShuvranshu/blog/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/SahooShuvranshu/blog?style=for-the-badge&color=3ba55c&logo=git)](https://github.com/SahooShuvranshu/blog/commits/main)

<br />

![Blog Views](https://count.getloli.com/@SahooShuvranshu-blog?name=SahooShuvranshu-blog&theme=nixietube&padding=6&offset=0&align=top&scale=0.6&pixelated=1&darkmode=auto)

</div>

---

> [!TIP]
> **Connected to the Main Website**  
> This repository powers the **`/blog/`** route of [**sahooshuvranshu.is-a.dev**](https://sahooshuvranshu.is-a.dev/) ([`SahooShuvranshu/SahooShuvranshu.github.io`](https://github.com/SahooShuvranshu/SahooShuvranshu.github.io)). It shares the same Discord Retro Brutalist design tokens, self-hosted pixel-art assets, pixel snowflake overlay (`src/snow.js`), and MIT License.

---

## ✨ Key Features

| Area | Details |
| :--- | :--- |
| **Clean Slug URLs & SEO** | Every post in `posts/*.md` builds into **`/blog/<slug>/index.html`** with baked-in `<title>`, `<meta name="description">`, Open Graph, Twitter Card, canonical URL, and JSON-LD `BlogPosting` metadata so Discord, X, and LinkedIn show real per-post previews. |
| **Zero-Framework Build** | A single script ([`scripts/build.mjs`](scripts/build.mjs)) using pinned `marked`, `highlight.js`, and `sanitize-html` compiles the entire site to `dist/` with zero frontend framework bloat. |
| **Static Security Baseline** | Strict Content Security Policy (`script-src 'self' https://giscus.app`, zero inline executable JS), build-time HTML sanitization, allowlisted legacy `?slug=` redirects, and `rel="noopener noreferrer"` on external links. |
| **Search & Tag Filtering** | Instant client-side search across title, description, and tags paired with multi-tag filter pills, live result counts, and an empty-filter reset button. |
| **Reader Experience** | Adaptive width (`600px` homepage card, `720px` post view), reading time estimate, `#5865f2` reading progress bar, collapsible Table of Contents with active-heading highlight, syntax-highlighted code blocks with one-click **Copy**, and **Prev / Next** navigation. |
| **Self-Hosted Snow Effect** | Bundles the exact pixel-art snowflake canvas from the main website ([`src/snow.js`](src/snow.js)), honoring `prefers-reduced-motion` and scaling automatically for mobile. |
| **Feeds & Legacy Support** | Auto-generates [`posts.json`](posts.json), `sitemap.xml`, `feed.xml` (RSS 2.0), a styled `404.html`, and safe redirects from legacy `post.html?slug=...` URLs. |
| **Optional Comments** | Built-in **Giscus** (GitHub Discussions) hook — stays gracefully hidden with zero console errors until `repoId` & `categoryId` are set in [`scripts/config.mjs`](scripts/config.mjs). |

---

## ⚙️ Architecture

```mermaid
flowchart TD
    subgraph Source["Repository Source (SahooShuvranshu/blog)"]
        MD["posts/*.md (YAML frontmatter + GFM)"]
        SRC["src/ (styles.css • blog.js • redirect.js • snow.js)"]
        CFG["scripts/config.mjs (Site metadata, CSP & Giscus)"]
    end

    subgraph Build["Build Pipeline (GitHub Actions)"]
        BLD["scripts/build.mjs\n(marked + highlight.js + sanitize-html)"]
        TST["scripts/verify.mjs\n(CSP, SEO, slug & syntax checks)"]
    end

    subgraph Output["Deployed Site (sahooshuvranshu.is-a.dev/blog/)"]
        HOME["index.html (Search + Tag filters)"]
        POST["<slug>/index.html (OG, JSON-LD, TOC)"]
        FEEDS["posts.json • sitemap.xml • feed.xml"]
        AUX["post.html (redirect) • 404.html"]
    end

    subgraph MainSite["Main Website (SahooShuvranshu.github.io)"]
        PORT["sahooshuvranshu.is-a.dev/"]
    end

    MD & SRC & CFG --> BLD --> Output
    BLD --> TST
    Output <--> PORT
```

---

## 📁 Project Structure

```text
blog/
├── posts/                     # Markdown articles (YAML frontmatter + GFM)
├── scripts/
│   ├── config.mjs             # Site metadata, CSP policy & Giscus settings
│   ├── build.mjs              # Static generator -> dist/
│   └── verify.mjs             # Post-build security, SEO & syntax verifier
├── src/
│   ├── styles.css             # Discord Retro Brutalist stylesheet + hljs theme
│   ├── blog.js                # Search, tag filters, progress bar, TOC & Copy button
│   ├── redirect.js            # Allowlisted legacy post.html?slug= redirect
│   └── snow.js                # Self-hosted pixel-art snowfall (synced with main site)
├── .github/workflows/
│   └── deploy.yml             # Automated build, test & GitHub Pages deploy
├── .gitattributes             # LF line-ending normalization
├── package.json               # Pinned build-only dependencies
├── LICENSE                    # MIT License (carried over from main website repo)
└── README.md
```

---

## 🚀 Quick Start

```bash
git clone https://github.com/SahooShuvranshu/blog.git
cd blog
npm install
npm run build
npm test
python3 -m http.server -d dist 8765
```

Open **`http://localhost:8765/`** in your browser to preview the built site cleanly with clean `/<slug>/` routes.

---

## ✍️ Writing a Post

Drop a new `.md` file in `posts/` (for example `posts/my-new-post.md`):

```markdown
---
title: "My New Post Title"
date: "2026-12-28"
description: "Short summary used on post cards, SEO, and Discord/X previews."
slug: "my-new-post"
tags: [ai, python, linux]
---

Write your post in GitHub Flavored Markdown here!
```

Push to `main` — [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) automatically builds `dist/`, runs `npm test`, and publishes `/blog/my-new-post/`, `posts.json`, `sitemap.xml`, and `feed.xml`.

> [!NOTE]
> **Enabling Giscus Comments (Optional)**  
> Turn on **GitHub Discussions** in this repository, get your `repoId` and `categoryId` from [giscus.app](https://giscus.app/), paste them into [`scripts/config.mjs`](scripts/config.mjs), and set `enabled: true`.

---

## 📬 Connect & Policies

- **Main Portfolio:** [sahooshuvranshu.is-a.dev](https://sahooshuvranshu.is-a.dev/) ([`SahooShuvranshu.github.io`](https://github.com/SahooShuvranshu/SahooShuvranshu.github.io))
- **Live Blog:** [sahooshuvranshu.is-a.dev/blog/](https://sahooshuvranshu.is-a.dev/blog/)
- **RSS Feed:** [sahooshuvranshu.is-a.dev/blog/feed.xml](https://sahooshuvranshu.is-a.dev/blog/feed.xml)
- **Email:** [contact@sahooshuvranshu.is-a.dev](mailto:contact@sahooshuvranshu.is-a.dev)
- **GitHub:** [@SahooShuvranshu](https://github.com/SahooShuvranshu)
- **Organizations:** [Crystal Studio Labs](https://github.com/Crystal-Studio-Labs) • [Odisha Students Code Community](https://github.com/Odisha-Students-Code-Community)
- **Docs:** [Contributing](CONTRIBUTING.md) • [Code of Conduct](CODE_OF_CONDUCT.md) • [Security Policy](SECURITY.md) • [MIT License](LICENSE)

<div align="center">
  <sub>Made with 💜 and ☕ by <b>Shuvransu Sekhar Sahoo</b> • © 2026 All Rights Reserved</sub>
</div>
