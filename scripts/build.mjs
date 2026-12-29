import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import hljs from 'highlight.js';
import sanitizeHtml from 'sanitize-html';
import { siteConfig, CSP_META } from './config.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const POSTS_DIR = path.join(ROOT, 'posts');
const SRC_DIR = path.join(ROOT, 'src');
const DIST_DIR = path.join(ROOT, 'dist');

const SLUG_RE = /^[a-z0-9-]+$/;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return escapeHtml(str);
}

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseTags(raw) {
  if (!raw) return [];
  const trimmed = raw.trim();
  const inner = trimmed.startsWith('[') && trimmed.endsWith(']')
    ? trimmed.slice(1, -1)
    : trimmed;
  return inner
    .split(',')
    .map(t => stripQuotes(t).toLowerCase())
    .filter(Boolean);
}

function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!match) {
    return { metadata: {}, body: normalized };
  }

  const metadata = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim();
    const rawVal = line.slice(colon + 1).trim();
    if (!key || !rawVal) continue;
    metadata[key] = key === 'tags' ? parseTags(rawVal) : stripQuotes(rawVal);
  }
  return { metadata, body: match[2] };
}

function slugifyHeading(text) {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/&[a-z0-9#]+;/gi, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-') || 'section';
}

function parseLocalDate(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!m) return new Date(dateStr);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function formatDate(dateStr, style = 'short') {
  const d = parseLocalDate(dateStr);
  if (Number.isNaN(d.getTime())) return 'Date unknown';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    day: 'numeric'
  });
}

function estimateReadingTime(markdownBody) {
  const text = markdownBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/[#>*_~\-\[\]()]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return { words, minutes, label: `${minutes} min read` };
}

function isRecentPost(dateStr, days = 14) {
  const d = parseLocalDate(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const ageMs = Date.now() - d.getTime();
  return ageMs >= 0 && ageMs <= days * 24 * 60 * 60 * 1000;
}

function renderMarkdown(markdownBody) {
  const toc = [];
  const usedIds = new Map();

  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const innerHtml = this.parser.parseInline(tokens);
        const plainText = innerHtml.replace(/<[^>]*>/g, '').trim();
        const base = slugifyHeading(plainText);
        const count = usedIds.get(base) || 0;
        usedIds.set(base, count + 1);
        const id = count === 0 ? base : `${base}-${count}`;

        if (depth === 2 || depth === 3) {
          toc.push({ depth, id, text: plainText });
        }
        return `<h${depth} id="${escapeHtml(id)}">${innerHtml}</h${depth}>\n`;
      },
      code({ text, lang }) {
        const language = (lang || '').trim().split(/\s+/)[0].toLowerCase();
        const hasLang = language && hljs.getLanguage(language);
        const highlighted = hasLang
          ? hljs.highlight(text, { language }).value
          : hljs.highlightAuto(text).value;
        const langLabel = hasLang ? language : (language || 'code');
        const langClass = hasLang ? ` language-${escapeHtml(language)}` : '';
        return (
          `<div class="code-block">` +
          `<div class="code-block-header">` +
          `<span class="code-lang">${escapeHtml(langLabel)}</span>` +
          `<button type="button" class="code-copy-btn" aria-label="Copy code">Copy</button>` +
          `</div>` +
          `<pre><code class="hljs${langClass}">${highlighted}</code></pre>` +
          `</div>\n`
        );
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens);
        const safeHref = href || '';
        const isExternal = /^https?:\/\//i.test(safeHref) && !safeHref.startsWith(siteConfig.authorUrl);
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
        const extAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${escapeHtml(safeHref)}"${titleAttr}${extAttrs}>${inner}</a>`;
      },
      table(token) {
        const headerCells = token.header
          .map(cell => {
            const align = cell.align ? ` style="text-align:${escapeHtml(cell.align)}"` : '';
            return `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
          })
          .join('');
        const rows = token.rows
          .map(row => {
            const cells = row
              .map(cell => {
                const align = cell.align ? ` style="text-align:${escapeHtml(cell.align)}"` : '';
                return `<td${align}>${this.parser.parseInline(cell.tokens)}</td>`;
              })
              .join('');
            return `<tr>${cells}</tr>`;
          })
          .join('\n');
        return `<div class="table-scroll"><table><thead><tr>${headerCells}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      }
    }
  });

  const rawHtml = marked.parse(markdownBody);
  const cleanHtml = sanitizeHtml(rawHtml, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'img', 'button', 'span', 'div', 'del', 'hr',
      'table', 'thead', 'tbody', 'tr', 'th', 'td'
    ]),
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'loading'],
      code: ['class'],
      pre: ['class'],
      span: ['class'],
      div: ['class'],
      button: ['type', 'class', 'aria-label'],
      h1: ['id'],
      h2: ['id'],
      h3: ['id'],
      h4: ['id'],
      h5: ['id'],
      h6: ['id'],
      th: ['style'],
      td: ['style']
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https', 'data']
    },
    transformTags: {
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: 'lazy' }
      })
    }
  });

  return { html: cleanHtml, toc };
}

function renderFooter() {
  return `
    <footer class="discord-footer">
        <div class="discord-footer-content">
            <div class="discord-footer-text">
                Made with ❤️ and ☕ by <span class="discord-footer-highlight">${escapeHtml(siteConfig.author)}</span>
            </div>
            <div class="discord-footer-links">
                <a href="${escapeHtml(siteConfig.repoUrl)}" target="_blank" rel="noopener noreferrer" class="discord-footer-link" title="View Source Code">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                    </svg>
                    Source Code
                </a>
                <span class="discord-footer-divider" aria-hidden="true">•</span>
                <a href="${escapeHtml(siteConfig.githubProfile)}" target="_blank" rel="noopener noreferrer" class="discord-footer-link" title="GitHub Profile">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M20 0H4v24h16V0zM6 21v-2h2v2H6zm0-5v-2h2v2H6zm0-5V9h2v2H6zm0-5V4h2v2H6zm5 15v-5h2v5h-2zm0-7V9h2v2h-2zm0-5V4h2v2h-2zm7 12v-2h-2v2h2zm0-5v-2h-2v2h2zm0-5V9h-2v2h2zm0-5V4h-2v2h2z"/>
                    </svg>
                    Projects
                </a>
                <span class="discord-footer-divider" aria-hidden="true">•</span>
                <a href="${escapeHtml(siteConfig.baseUrl)}/feed.xml" class="discord-footer-link" title="RSS Feed">
                    RSS
                </a>
                <span class="discord-footer-divider" aria-hidden="true">•</span>
                <a href="mailto:${escapeHtml(siteConfig.email)}" class="discord-footer-link" title="Email Me">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                    </svg>
                    Contact
                </a>
                <span class="discord-footer-divider" aria-hidden="true">•</span>
                <a href="#" class="discord-top-btn" title="Back to top">↑ Top</a>
            </div>
            <div class="discord-footer-tagline">
                © 2026 All rights reserved.
            </div>
        </div>
    </footer>`;
}

function renderHead({ title, description, canonicalUrl, ogType = 'website', keywords, publishedTime, assetPrefix = './', jsonLd }) {
  const ldTag = jsonLd
    ? `\n    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
    : '';
  const publishedMeta = publishedTime
    ? `\n    <meta property="article:published_time" content="${escapeHtml(publishedTime)}">`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="${escapeHtml(CSP_META)}">

    <title>${escapeHtml(title)}</title>
    <meta name="title" content="${escapeHtml(title)}">
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="author" content="${escapeHtml(siteConfig.author)}">
    <meta name="keywords" content="${escapeHtml(keywords || siteConfig.keywords)}">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
    <link rel="alternate" type="application/rss+xml" title="${escapeHtml(siteConfig.title)}" href="${escapeHtml(siteConfig.baseUrl)}/feed.xml">

    <!-- Open Graph -->
    <meta property="og:type" content="${escapeHtml(ogType)}">
    <meta property="og:locale" content="${escapeHtml(siteConfig.ogLocale)}">
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:image" content="${escapeHtml(siteConfig.ogImage)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="${escapeHtml(siteConfig.ogImageType)}">
    <meta property="og:image:alt" content="${escapeHtml(siteConfig.ogImageAlt)}">
    <meta property="og:site_name" content="${escapeHtml(siteConfig.title)}">${publishedMeta}

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:url" content="${escapeHtml(canonicalUrl)}">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <meta name="twitter:image" content="${escapeHtml(siteConfig.ogImage)}">
    <meta name="twitter:image:alt" content="${escapeHtml(siteConfig.ogImageAlt)}">
    <meta name="twitter:site" content="${escapeHtml(siteConfig.twitterHandle)}">
    <meta name="twitter:creator" content="${escapeHtml(siteConfig.twitterHandle)}">

    <link rel="icon" type="image/x-icon" href="${escapeHtml(siteConfig.avatarUrl)}">
    <link rel="apple-touch-icon" href="${escapeHtml(siteConfig.avatarUrl)}">
    <meta name="theme-color" content="${escapeHtml(siteConfig.themeColor)}">

    <link rel="stylesheet" href="${escapeHtml(assetPrefix)}styles.css?v=3">${ldTag}
</head>`;
}

function baseGraphNodes() {
  return [
    {
      '@type': 'Person',
      '@id': `${siteConfig.authorUrl}/#person`,
      name: siteConfig.author,
      alternateName: [siteConfig.shortName, siteConfig.handle],
      url: siteConfig.authorUrl,
      image: siteConfig.avatarUrl,
      jobTitle: 'Data Scientist & Machine Learning Developer',
      worksFor: {
        '@type': 'Organization',
        name: siteConfig.organization,
        url: siteConfig.organizationUrl
      },
      sameAs: [
        siteConfig.githubProfile,
        'https://twitter.com/Its_Shuvranshu',
        siteConfig.organizationUrl
      ]
    },
    {
      '@type': 'WebSite',
      '@id': `${siteConfig.authorUrl}/#website`,
      name: siteConfig.author,
      url: siteConfig.authorUrl,
      publisher: { '@id': `${siteConfig.authorUrl}/#person` }
    }
  ];
}

function buildHomePage(posts) {
  const allTags = Array.from(
    new Set(posts.flatMap(p => p.tags))
  ).sort();

  const tagButtonsHtml = [
    `<button type="button" class="tag-pill active" data-tag="__all__" aria-pressed="true">All</button>`,
    ...allTags.map(
      tag => `<button type="button" class="tag-pill" data-tag="${escapeHtml(tag)}" aria-pressed="false">${escapeHtml(tag)}</button>`
    )
  ].join('\n                        ');

  const cardsHtml = posts.map(post => {
    const newBadge = isRecentPost(post.date)
      ? `<span class="post-status">NEW</span>`
      : '';
    const tagsHtml = post.tags.length > 0
      ? `<div class="post-card-tags">${post.tags.map(t => `<span class="post-tag">${escapeHtml(t)}</span>`).join('')}</div>`
      : '';

    return `
                <a href="./${encodeURIComponent(post.slug)}/" class="post-card" data-title="${escapeHtml(post.title)}" data-description="${escapeHtml(post.description)}" data-tags="${escapeHtml(post.tags.join(','))}">
                    <div class="post-card-header">
                        <div class="post-card-meta-left">
                            <span class="post-date">${escapeHtml(formatDate(post.date, 'short'))}</span>
                            <span class="post-read-time">⏱ ${escapeHtml(post.readTimeLabel)}</span>
                        </div>
                        ${newBadge}
                    </div>
                    <div class="post-card-body">
                        <h2 class="post-title">${escapeHtml(post.title)}</h2>
                        <p class="post-description">${escapeHtml(post.description)}</p>
                        ${tagsHtml}
                    </div>
                </a>`;
  }).join('\n');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      ...baseGraphNodes(),
      {
        '@type': 'Blog',
        '@id': `${siteConfig.baseUrl}/#blog`,
        name: siteConfig.title,
        description: siteConfig.description,
        url: `${siteConfig.baseUrl}/`,
        inLanguage: siteConfig.language,
        author: { '@id': `${siteConfig.authorUrl}/#person` },
        publisher: { '@id': `${siteConfig.authorUrl}/#person` },
        isPartOf: { '@id': `${siteConfig.authorUrl}/#website` },
        blogPost: posts.map(p => ({
          '@type': 'BlogPosting',
          headline: p.title,
          description: p.description,
          datePublished: p.date,
          keywords: p.tags.join(', '),
          author: { '@id': `${siteConfig.authorUrl}/#person` },
          url: `${siteConfig.baseUrl}/${p.slug}/`
        }))
      }
    ]
  };

  return `${renderHead({
    title: `Blog - ${siteConfig.author} | Data Scientist & ML Developer`,
    description: siteConfig.description,
    canonicalUrl: `${siteConfig.baseUrl}/`,
    ogType: 'website',
    assetPrefix: './',
    jsonLd
  })}
<body>
    <main class="discord-container container-home">
        <div class="discord-banner"></div>

        <header class="blog-header">
            <div class="header-left">
                <span aria-hidden="true">📰</span>
                <span>LATEST POSTS</span>
            </div>
            <div class="header-right">
                <a href="${escapeHtml(siteConfig.slotUrl)}" class="slot-btn" title="Book a Session">Book</a>
                <a href="${escapeHtml(siteConfig.socialsUrl)}" class="socials-btn">Socials</a>
                <a href="${escapeHtml(siteConfig.authorUrl)}/" class="back-btn">Home</a>
            </div>
        </header>

        <div class="blog-content">
            <section class="welcome-section">
                <div class="welcome-header">
                    <span class="welcome-icon" aria-hidden="true">👋</span>
                    <h1 class="welcome-title">Welcome to My Blog!</h1>
                </div>
                <p class="welcome-text">
                    Hey there! I'm <strong>${escapeHtml(siteConfig.author)}</strong>, a Data Scientist &amp; ML Developer sharing my journey through AI, Python, Linux, and real-world builds.
                </p>
                <p class="welcome-text">
                    Whether you're just starting out or looking to level up your skills, you'll find tutorials, guides, and honest engineering notes here.
                </p>
                <div class="welcome-highlights">
                    <div class="highlight-item">
                        <span class="highlight-emoji" aria-hidden="true">🧠</span>
                        <span class="highlight-text">AI &amp; ML Guides</span>
                    </div>
                    <div class="highlight-item">
                        <span class="highlight-emoji" aria-hidden="true">🚀</span>
                        <span class="highlight-text">Project Tutorials</span>
                    </div>
                    <div class="highlight-item">
                        <span class="highlight-emoji" aria-hidden="true">🐧</span>
                        <span class="highlight-text">Linux &amp; Tooling</span>
                    </div>
                    <div class="highlight-item">
                        <span class="highlight-emoji" aria-hidden="true">✨</span>
                        <span class="highlight-text">Developer Insights</span>
                    </div>
                </div>
            </section>

            ${posts.length > 0 ? `<section class="blog-controls" aria-label="Search and filter posts">
                <div class="search-row">
                    <input type="search" id="blog-search" class="search-input" placeholder="Search posts by title, topic, or tag..." aria-label="Search blog posts">
                    <span class="results-count" id="results-count">${posts.length} of ${posts.length} posts</span>
                </div>
                <div class="tag-filters" id="tag-filters" role="group" aria-label="Filter by tag">
                    ${tagButtonsHtml}
                </div>
            </section>

            <div id="posts-container" class="posts-grid">
${cardsHtml}
            </div>

            <div id="empty-filter-state" class="empty-state" hidden>
                <div class="empty-icon" aria-hidden="true">🔍</div>
                <div class="empty-text">No posts match your search or selected tags.</div>
                <button type="button" id="clear-filters-btn" class="clear-filters-btn">Clear filters</button>
            </div>` : `<section class="empty-state" aria-label="No posts yet">
                <div class="empty-icon" aria-hidden="true">📭</div>
                <div class="empty-text">No posts yet — fresh articles on AI, ML, Python &amp; Linux coming soon!</div>
            </section>`}
        </div>

        ${renderFooter()}
    </main>

    <script src="./blog.js" defer></script>
    <script src="./snow.js" defer></script>
</body>
</html>
`;
}

function buildPostPage(post, prevPost, nextPost) {
  const canonicalUrl = `${siteConfig.baseUrl}/${post.slug}/`;
  const tocHtml = post.toc.length >= 2
    ? `
        <nav class="toc-card" aria-label="Table of contents">
            <button type="button" class="toc-toggle" id="toc-toggle" aria-expanded="true" aria-controls="toc-list">
                <span>Table of Contents</span>
                <span class="toc-toggle-icon" aria-hidden="true">▾</span>
            </button>
            <ul class="toc-list" id="toc-list">
                ${post.toc.map(item => `
                <li class="toc-item toc-level-${item.depth}">
                    <a href="#${escapeHtml(item.id)}" class="toc-link">${escapeHtml(item.text)}</a>
                </li>`).join('')}
            </ul>
        </nav>`
    : '';

  const tagsHtml = post.tags.length > 0
    ? `<div class="post-card-tags">${post.tags.map(t => `<span class="post-tag">${escapeHtml(t)}</span>`).join('')}</div>`
    : '';

  const navCards = [];
  if (prevPost) {
    navCards.push(`
            <a href="../${encodeURIComponent(prevPost.slug)}/" class="post-nav-card prev">
                <span class="post-nav-label">← Older Post</span>
                <span class="post-nav-title">${escapeHtml(prevPost.title)}</span>
            </a>`);
  }
  if (nextPost) {
    navCards.push(`
            <a href="../${encodeURIComponent(nextPost.slug)}/" class="post-nav-card next">
                <span class="post-nav-label">Newer Post →</span>
                <span class="post-nav-title">${escapeHtml(nextPost.title)}</span>
            </a>`);
  }
  const navHtml = navCards.length > 0
    ? `\n        <nav class="post-nav" aria-label="Adjacent posts">${navCards.join('')}\n        </nav>`
    : '';

  const g = siteConfig.giscus;
  const giscusHtml = `
        <section class="comments-section" id="comments-section" hidden aria-label="Comments">
            <h2 class="comments-heading">Comments</h2>
            <div id="giscus-container"
                data-enabled="${escapeHtml(String(Boolean(g.enabled && g.repoId && g.categoryId)))}"
                data-repo="${escapeHtml(g.repo)}"
                data-repo-id="${escapeHtml(g.repoId)}"
                data-category="${escapeHtml(g.category)}"
                data-category-id="${escapeHtml(g.categoryId)}"
                data-mapping="${escapeHtml(g.mapping)}"
                data-theme="${escapeHtml(g.theme)}"
                data-lang="${escapeHtml(g.lang)}"></div>
        </section>`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      ...baseGraphNodes(),
      {
        '@type': 'BlogPosting',
        '@id': `${canonicalUrl}#article`,
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        dateModified: post.updated || post.date,
        wordCount: post.words,
        keywords: post.tags.join(', '),
        inLanguage: siteConfig.language,
        author: { '@id': `${siteConfig.authorUrl}/#person` },
        publisher: { '@id': `${siteConfig.authorUrl}/#person` },
        isPartOf: { '@id': `${siteConfig.baseUrl}/#blog` },
        url: canonicalUrl,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl
        },
        image: siteConfig.ogImage
      }
    ]
  };

  return `${renderHead({
    title: `${post.title} - ${siteConfig.author}`,
    description: post.description,
    canonicalUrl,
    ogType: 'article',
    keywords: post.tags.length > 0 ? post.tags.join(', ') : siteConfig.keywords,
    publishedTime: post.date,
    assetPrefix: '../',
    jsonLd
  })}
<body>
    <div class="reading-progress" aria-hidden="true">
        <div class="reading-progress-bar" id="reading-progress-bar"></div>
    </div>

    <main class="discord-container container-post" id="post-article">
        <div class="discord-banner"></div>

        <header class="post-header">
            <div class="header-left">
                <span aria-hidden="true">📰</span>
                <span>BLOG POST</span>
            </div>
            <div class="header-right">
                <a href="../" class="blog-nav-btn">← Blog</a>
                <a href="${escapeHtml(siteConfig.slotUrl)}" class="slot-btn" title="Book a Session">Book</a>
                <a href="${escapeHtml(siteConfig.socialsUrl)}" class="socials-btn">Socials</a>
                <a href="${escapeHtml(siteConfig.authorUrl)}/" class="back-btn">Home</a>
            </div>
        </header>

        <article>
            <header class="post-meta">
                <h1 class="post-title-main">${escapeHtml(post.title)}</h1>
                <div class="post-info">
                    <span class="post-date-badge">📅 ${escapeHtml(formatDate(post.date, 'long'))}</span>
                    <span class="post-info-pill">⏱ ${escapeHtml(post.readTimeLabel)}</span>
                    <span class="post-info-pill">✍️ ${escapeHtml(siteConfig.author)}</span>
                </div>
                ${tagsHtml}
            </header>
            ${tocHtml}
            <div class="post-content">
                <div class="markdown-content">
                    ${post.html}
                </div>
            </div>
        </article>${navHtml}${giscusHtml}

        ${renderFooter()}
    </main>

    <script src="../blog.js" defer></script>
    <script src="../snow.js" defer></script>
</body>
</html>
`;
}

function buildRedirectPage(posts) {
  const validSlugs = posts.map(p => p.slug).join(',');
  return `${renderHead({
    title: `Redirecting… - ${siteConfig.author}`,
    description: siteConfig.description,
    canonicalUrl: `${siteConfig.baseUrl}/`,
    assetPrefix: './'
  })}
<body>
    <main class="discord-container container-home" id="redirect-app" data-slugs="${escapeHtml(validSlugs)}">
        <div class="discord-banner"></div>
        <div class="error-state">
            <div class="error-icon" aria-hidden="true">↪️</div>
            <h1 class="error-title">Redirecting…</h1>
            <p class="error-text" id="redirect-message">Taking you to the clean post URL…</p>
            <a href="./index.html" class="error-btn">← Back to Blog</a>
        </div>
        ${renderFooter()}
    </main>
    <script src="./redirect.js" defer></script>
</body>
</html>
`;
}

function build404Page() {
  return `${renderHead({
    title: `Page Not Found - ${siteConfig.author}`,
    description: 'The requested blog page could not be found.',
    canonicalUrl: `${siteConfig.baseUrl}/404.html`,
    assetPrefix: './'
  })}
<body>
    <main class="discord-container container-home">
        <div class="discord-banner"></div>
        <div class="error-state">
            <div class="error-icon" aria-hidden="true">⚠️</div>
            <h1 class="error-title">404 — Post Not Found</h1>
            <p class="error-text">The page you're looking for doesn't exist or may have moved.</p>
            <a href="${escapeHtml(siteConfig.baseUrl)}/" class="error-btn">← Back to Blog</a>
        </div>
        ${renderFooter()}
    </main>
</body>
</html>
`;
}

function buildRobotsTxt() {
  return `User-agent: *
Allow: /

Sitemap: ${siteConfig.baseUrl}/sitemap.xml
`;
}

function buildLlmsTxt(posts) {
  const list = posts
    .map(p => `- [${p.title}](${siteConfig.baseUrl}/${p.slug}/) (${p.date}, ${p.readTimeLabel}, tags: ${p.tags.join(', ') || 'general'}): ${p.description}`)
    .join('\n');

  return `# ${siteConfig.title}

> ${siteConfig.description}

- Author: ${siteConfig.author} (${siteConfig.handle})
- Organization: ${siteConfig.organization} (${siteConfig.organizationUrl})
- Location: ${siteConfig.location}
- Main Portfolio: ${siteConfig.authorUrl}/
- Blog: ${siteConfig.baseUrl}/
- RSS Feed: ${siteConfig.baseUrl}/feed.xml
- Sitemap: ${siteConfig.baseUrl}/sitemap.xml
- Contact: ${siteConfig.email}

## Articles

${list}
`;
}

function buildSitemap(posts) {
  const today = new Date().toISOString().split('T')[0];
  const urls = [
    { loc: `${siteConfig.baseUrl}/`, lastmod: posts[0]?.date || today, priority: '1.0', changefreq: 'weekly' },
    ...posts.map(p => ({
      loc: `${siteConfig.baseUrl}/${p.slug}/`,
      lastmod: p.updated || p.date || today,
      priority: '0.8',
      changefreq: 'monthly'
    }))
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
}

function buildRssFeed(posts) {
  const items = posts.map(p => {
    const pubDate = parseLocalDate(p.date);
    const rfcDate = Number.isNaN(pubDate.getTime()) ? new Date().toUTCString() : pubDate.toUTCString();
    const url = `${siteConfig.baseUrl}/${p.slug}/`;
    const categories = p.tags.map(t => `      <category>${escapeXml(t)}</category>`).join('\n');
    return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${escapeXml(rfcDate)}</pubDate>
      <description>${escapeXml(p.description)}</description>
${categories}
    </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteConfig.title)}</title>
    <link>${escapeXml(siteConfig.baseUrl)}/</link>
    <description>${escapeXml(siteConfig.description)}</description>
    <language>${escapeXml(siteConfig.language)}</language>
    <atom:link href="${escapeXml(siteConfig.baseUrl)}/feed.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

function main() {
  // Clean dist/
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  // Load and parse posts
  const files = fs.readdirSync(POSTS_DIR).filter(f => f.endsWith('.md'));
  const posts = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
    const { metadata, body } = parseFrontmatter(raw);
    const slug = metadata.slug || path.basename(file, '.md');

    if (!SLUG_RE.test(slug)) {
      throw new Error(`Invalid slug "${slug}" in ${file}. Use lowercase letters, numbers, and hyphens only.`);
    }

    const title = metadata.title || slug;
    const date = metadata.date || new Date().toISOString().split('T')[0];
    const parsedDate = parseLocalDate(date);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new Error(`Invalid date "${date}" in ${file}. Use YYYY-MM-DD format.`);
    }

    const { words, minutes, label: readTimeLabel } = estimateReadingTime(body);
    const { html, toc } = renderMarkdown(body);

    posts.push({
      slug,
      title,
      date,
      updated: metadata.updated || '',
      description: metadata.description || '',
      tags: Array.isArray(metadata.tags) ? metadata.tags : [],
      words,
      readTimeMinutes: minutes,
      readTimeLabel,
      toc,
      html,
      timestamp: parsedDate.getTime()
    });
  }

  // Sort newest first
  posts.sort((a, b) => b.timestamp - a.timestamp);

  // Write homepage
  fs.writeFileSync(path.join(DIST_DIR, 'index.html'), buildHomePage(posts), 'utf8');

  // Write per-post clean URL pages
  posts.forEach((post, i) => {
    const nextPost = i > 0 ? posts[i - 1] : null;       // newer
    const prevPost = i < posts.length - 1 ? posts[i + 1] : null; // older
    const postDir = path.join(DIST_DIR, post.slug);
    fs.mkdirSync(postDir, { recursive: true });
    fs.writeFileSync(path.join(postDir, 'index.html'), buildPostPage(post, prevPost, nextPost), 'utf8');
  });

  // Write legacy redirect, 404, posts.json, sitemap.xml, feed.xml
  fs.writeFileSync(path.join(DIST_DIR, 'post.html'), buildRedirectPage(posts), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), build404Page(), 'utf8');
  fs.writeFileSync(
    path.join(DIST_DIR, 'posts.json'),
    JSON.stringify(
      posts.map(({ slug, title, date, updated, description, tags, words, readTimeMinutes }) => ({
        slug, title, date, updated: updated || date, description, tags, words, readTimeMinutes,
        url: `${siteConfig.baseUrl}/${slug}/`
      })),
      null,
      2
    ),
    'utf8'
  );
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), buildSitemap(posts), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'feed.xml'), buildRssFeed(posts), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), buildRobotsTxt(), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), buildLlmsTxt(posts), 'utf8');

  // Copy static assets & local images
  fs.copyFileSync(path.join(SRC_DIR, 'styles.css'), path.join(DIST_DIR, 'styles.css'));
  fs.copyFileSync(path.join(SRC_DIR, 'blog.js'), path.join(DIST_DIR, 'blog.js'));
  fs.copyFileSync(path.join(SRC_DIR, 'redirect.js'), path.join(DIST_DIR, 'redirect.js'));
  fs.copyFileSync(path.join(SRC_DIR, 'snow.js'), path.join(DIST_DIR, 'snow.js'));
  const imagesDir = path.join(ROOT, 'images');
  if (fs.existsSync(imagesDir)) {
    fs.cpSync(imagesDir, path.join(DIST_DIR, 'images'), { recursive: true });
  }
  fs.writeFileSync(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

  console.log(`Built ${posts.length} posts into dist/`);
}

main();
