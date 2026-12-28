<div align="center">

# Contributing Guide

**Thanks for helping improve [sahooshuvranshu.is-a.dev/blog/](https://sahooshuvranshu.is-a.dev/blog/) — part of [SahooShuvranshu.github.io](https://github.com/SahooShuvranshu/SahooShuvranshu.github.io).**  
Typo fixes, accessibility tweaks, new post improvements, and bug reports are always welcome.

</div>

---

## 🛠️ How to Contribute

| Type | Steps |
| :--- | :--- |
| **Bug Reports** | Open an issue with clear reproduction steps, browser/device viewport, and a screenshot if visual. |
| **Suggestions** | Open an issue explaining what you'd like to improve and how it fits the Discord Retro Brutalist theme. |
| **Pull Requests** | Fork the repo, create a feature branch, run `npm run build && npm test`, and submit a focused PR. |

---

## ✅ Local Checks Before Opening a PR

1. **Build & verify:** Run `npm install && npm run build && npm test` so `scripts/verify.mjs` validates CSP, SEO metadata, feeds, and JS syntax.
2. **Preview locally:** Run `python3 -m http.server -d dist 8765` to check clean `/<slug>/` routes, search, and tag filtering.
3. **Preserve responsive layout:** Confirm zero horizontal overflow on mobile (`320px`–`480px`) and desktop, keeping mobile touch targets `≥44px`.
4. **Match line endings:** This repo enforces LF line endings via `.gitattributes`.
5. **Security issues:** Never open public issues for vulnerabilities — see [SECURITY.md](SECURITY.md).

---

## 📜 Code of Conduct & License

By participating in this repository, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md). All contributions are covered under the repository's [MIT License](LICENSE), carried over from the main website repository ([`SahooShuvranshu.github.io`](https://github.com/SahooShuvranshu/SahooShuvranshu.github.io)).
