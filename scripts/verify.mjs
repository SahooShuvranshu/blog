import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const POSTS = path.join(ROOT, 'posts');

// 1. Verify required top-level files
for (const f of ['index.html', 'post.html', '404.html', 'styles.css', 'blog.js', 'redirect.js', 'snow.js', 'posts.json', 'sitemap.xml', 'feed.xml', 'robots.txt', 'llms.txt', '.nojekyll', 'images/bg.gif', 'images/banner.gif', 'images/social-preview.jpg', 'images/social-preview.png']) {
  const full = path.join(DIST, f);
  assert.ok(fs.existsSync(full), `Missing dist/${f}`);
}

// 2. Verify posts.json matches posts/*.md
const mdFiles = fs.readdirSync(POSTS).filter(f => f.endsWith('.md'));
const postsJson = JSON.parse(fs.readFileSync(path.join(DIST, 'posts.json'), 'utf8'));
assert.equal(postsJson.length, mdFiles.length, 'posts.json count should match posts/*.md count');

// 3. Verify every post generated a clean URL index.html with valid metadata & security
for (const post of postsJson) {
  assert.match(post.slug, /^[a-z0-9-]+$/, `Invalid slug in posts.json: ${post.slug}`);
  const htmlPath = path.join(DIST, post.slug, 'index.html');
  assert.ok(fs.existsSync(htmlPath), `Missing dist/${post.slug}/index.html`);

  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(!html.includes('Invalid Date'), `Invalid Date found in ${post.slug}`);
  assert.ok(html.includes('Content-Security-Policy'), `Missing CSP meta tag in ${post.slug}`);
  assert.ok(html.includes(`property="og:title"`), `Missing og:title in ${post.slug}`);
  assert.ok(html.includes(`property="og:image:type"`), `Missing og:image:type in ${post.slug}`);
  assert.ok(html.includes(`property="og:image:alt"`), `Missing og:image:alt in ${post.slug}`);
  assert.ok(html.includes(`property="og:locale"`), `Missing og:locale in ${post.slug}`);
  assert.ok(html.includes(`name="twitter:site"`), `Missing twitter:site in ${post.slug}`);
  assert.ok(html.includes(`name="twitter:image:alt"`), `Missing twitter:image:alt in ${post.slug}`);
  assert.ok(html.includes('social-preview.jpg?v=2'), `Missing ?v=2 OG image cache-buster in ${post.slug}`);
  assert.ok(html.includes('"@graph"'), `Missing Schema.org @graph in ${post.slug}`);
  assert.ok(html.includes(`application/ld+json`), `Missing JSON-LD in ${post.slug}`);
  assert.ok(!html.includes('i.pinimg.com'), `Found Pinterest hotlink in ${post.slug}`);
  assert.ok(!/<script(?![^>]*src=)(?![^>]*ld\+json)[^>]*>/i.test(html), `Unexpected inline executable <script> in ${post.slug}`);
  assert.ok(!/target="_blank"(?![^>]*rel="noopener noreferrer")/i.test(html), `External link missing rel="noopener noreferrer" in ${post.slug}`);
  assert.ok(!post.title.startsWith('"') && !post.title.endsWith('"'), `Unstripped quotes in title for ${post.slug}`);
  assert.ok(Array.isArray(post.tags) && post.tags.length > 0, `Expected non-empty tags for ${post.slug}`);
}

// 4. Verify homepage CSP, search/tag UI, and JS syntax
const homeHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
if (postsJson.length > 0) {
  assert.ok(homeHtml.includes('id="blog-search"'), 'Missing search input on homepage');
  assert.ok(homeHtml.includes('id="tag-filters"'), 'Missing tag filters on homepage');
} else {
  assert.ok(homeHtml.includes('No posts yet'), 'Missing empty-state message when there are 0 posts');
}
assert.ok(homeHtml.includes('Content-Security-Policy'), 'Missing CSP meta tag on homepage');
assert.ok(homeHtml.includes('"@graph"'), 'Missing Schema.org @graph on homepage');
assert.ok(homeHtml.includes('social-preview.jpg?v=2'), 'Missing ?v=2 OG image cache-buster on homepage');
assert.ok(!homeHtml.includes('i.pinimg.com'), 'Found Pinterest hotlink on homepage');
assert.ok(!/<script(?![^>]*src=)(?![^>]*ld\+json)[^>]*>/i.test(homeHtml), 'Unexpected inline executable <script> on homepage');

const css = fs.readFileSync(path.join(DIST, 'styles.css'), 'utf8');
assert.ok(!css.includes('i.pinimg.com'), 'Found Pinterest hotlink in styles.css');
assert.ok(css.includes('./images/bg.gif'), 'styles.css should use self-hosted bg.gif');
assert.ok(css.includes('./images/banner.gif'), 'styles.css should use self-hosted banner.gif');

// 5. Verify sitemap.xml and feed.xml contain every slug
const sitemap = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const feed = fs.readFileSync(path.join(DIST, 'feed.xml'), 'utf8');
const llms = fs.readFileSync(path.join(DIST, 'llms.txt'), 'utf8');
const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
assert.ok(robots.includes('Sitemap:'), 'Missing Sitemap directive in robots.txt');
for (const post of postsJson) {
  assert.ok(sitemap.includes(`/${post.slug}/`), `Missing ${post.slug} in sitemap.xml`);
  assert.ok(feed.includes(`/${post.slug}/`), `Missing ${post.slug} in feed.xml`);
  assert.ok(llms.includes(`/${post.slug}/`), `Missing ${post.slug} in llms.txt`);
}

// 6. Verify legacy redirect contains explicit slug allowlist
const redirectHtml = fs.readFileSync(path.join(DIST, 'post.html'), 'utf8');
assert.ok(redirectHtml.includes('data-slugs='), 'Missing data-slugs allowlist in post.html');
assert.ok(redirectHtml.includes('redirect.js'), 'Missing redirect.js script in post.html');

// 7. Verify client JS syntax
for (const jsFile of ['blog.js', 'redirect.js', 'snow.js']) {
  const code = fs.readFileSync(path.join(DIST, jsFile), 'utf8');
  new Function(code);
}

console.log(`PASS: All ${postsJson.length} posts, CSP checks, SEO metadata, feeds, and JS syntax verified.`);
