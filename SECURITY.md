<div align="center">

# Security Policy

**Private vulnerability reporting for [sahooshuvranshu.is-a.dev/blog/](https://sahooshuvranshu.is-a.dev/blog/) — part of [SahooShuvranshu.github.io](https://github.com/SahooShuvranshu/SahooShuvranshu.github.io).**

</div>

---

## 🛡️ Supported Versions

| Version | Status |
| :--- | :--- |
| **`main` (latest / `dist/` deployed via GitHub Actions)** | ✅ Actively maintained |
| **Older commits / legacy client-rendered blog** | ❌ Unsupported |

---

## 📬 Reporting a Vulnerability

> [!IMPORTANT]
> **Do not open a public GitHub issue for security vulnerabilities.**

Please send vulnerability details privately to:

- **Email:** [contact@sahooshuvranshu.is-a.dev](mailto:contact@sahooshuvranshu.is-a.dev)

Include reproduction steps, affected URL or file path, and potential impact. Reports are acknowledged within **48 hours** and addressed promptly.

---

## 🔒 Security Baseline

- **Zero server-side execution or database** — 100% static HTML deployed on GitHub Pages.
- **Strict Content Security Policy** — `script-src 'self' https://giscus.app`, zero inline executable JavaScript.
- **Build-time sanitization** — All Markdown output is passed through `sanitize-html` with an explicit allowlist.
- **Safe redirects & external links** — Legacy `post.html?slug=` validates against a build-time slug allowlist; external `target="_blank"` links enforce `rel="noopener noreferrer"`.
- **Shared governance** — Licensed under the same [MIT License](LICENSE) as the main website repository.
