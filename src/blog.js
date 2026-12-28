/* ==========================================================================
   Blog Client Enhancements (CSP-safe, zero inline handlers)
   - Homepage: search + tag filtering
   - Post page: reading progress bar, copy code button, TOC toggle/highlight,
                optional Giscus loader
   ========================================================================== */

(function () {
    'use strict';

    // ------------------------------------------------------------------
    // Homepage: Search & Tag Filtering
    // ------------------------------------------------------------------
    function initHomeFilters() {
        const searchInput = document.getElementById('blog-search');
        const tagContainer = document.getElementById('tag-filters');
        const postsContainer = document.getElementById('posts-container');
        const resultsCount = document.getElementById('results-count');
        const emptyState = document.getElementById('empty-filter-state');
        const clearBtn = document.getElementById('clear-filters-btn');

        if (!postsContainer || (!searchInput && !tagContainer)) return;

        const cards = Array.from(postsContainer.querySelectorAll('.post-card'));
        const activeTags = new Set();

        function applyFilters() {
            const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
            let visible = 0;

            cards.forEach(card => {
                const title = (card.dataset.title || '').toLowerCase();
                const desc = (card.dataset.description || '').toLowerCase();
                const cardTags = (card.dataset.tags || '')
                    .split(',')
                    .map(t => t.trim().toLowerCase())
                    .filter(Boolean);

                const matchesQuery =
                    !query ||
                    title.includes(query) ||
                    desc.includes(query) ||
                    cardTags.some(t => t.includes(query));

                const matchesTags =
                    activeTags.size === 0 ||
                    Array.from(activeTags).every(t => cardTags.includes(t));

                const show = matchesQuery && matchesTags;
                card.hidden = !show;
                if (show) visible += 1;
            });

            if (resultsCount) {
                resultsCount.textContent = `${visible} of ${cards.length} post${cards.length === 1 ? '' : 's'}`;
            }

            if (emptyState) {
                emptyState.hidden = visible > 0;
            }
        }

        if (searchInput) {
            searchInput.addEventListener('input', applyFilters);
        }

        if (tagContainer) {
            tagContainer.addEventListener('click', event => {
                const btn = event.target.closest('.tag-pill');
                if (!btn) return;
                const tag = (btn.dataset.tag || '').toLowerCase();
                if (!tag) return;

                if (tag === '__all__') {
                    activeTags.clear();
                    tagContainer.querySelectorAll('.tag-pill').forEach(p => {
                        p.classList.toggle('active', p.dataset.tag === '__all__');
                        p.setAttribute('aria-pressed', String(p.dataset.tag === '__all__'));
                    });
                } else {
                    const allPill = tagContainer.querySelector('[data-tag="__all__"]');
                    if (allPill) {
                        allPill.classList.remove('active');
                        allPill.setAttribute('aria-pressed', 'false');
                    }

                    if (activeTags.has(tag)) {
                        activeTags.delete(tag);
                        btn.classList.remove('active');
                        btn.setAttribute('aria-pressed', 'false');
                    } else {
                        activeTags.add(tag);
                        btn.classList.add('active');
                        btn.setAttribute('aria-pressed', 'true');
                    }

                    if (activeTags.size === 0 && allPill) {
                        allPill.classList.add('active');
                        allPill.setAttribute('aria-pressed', 'true');
                    }
                }

                applyFilters();
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                if (searchInput) searchInput.value = '';
                activeTags.clear();
                if (tagContainer) {
                    tagContainer.querySelectorAll('.tag-pill').forEach(p => {
                        const isAll = p.dataset.tag === '__all__';
                        p.classList.toggle('active', isAll);
                        p.setAttribute('aria-pressed', String(isAll));
                    });
                }
                applyFilters();
                if (searchInput) searchInput.focus();
            });
        }

        applyFilters();
    }

    // ------------------------------------------------------------------
    // Post Page: Reading Progress Bar
    // ------------------------------------------------------------------
    function initReadingProgress() {
        const bar = document.getElementById('reading-progress-bar');
        const article = document.getElementById('post-article');
        if (!bar || !article) return;

        let ticking = false;
        function update() {
            const rect = article.getBoundingClientRect();
            const total = article.offsetHeight - window.innerHeight;
            const scrolled = Math.max(0, -rect.top);
            const pct = total > 0 ? Math.min(100, (scrolled / total) * 100) : 100;
            bar.style.width = `${pct.toFixed(1)}%`;
            ticking = false;
        }

        window.addEventListener('scroll', () => {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        }, { passive: true });

        window.addEventListener('resize', update, { passive: true });
        update();
    }

    // ------------------------------------------------------------------
    // Post Page: Code Copy Buttons
    // ------------------------------------------------------------------
    function initCopyButtons() {
        document.addEventListener('click', async event => {
            const btn = event.target.closest('.code-copy-btn');
            if (!btn) return;
            const block = btn.closest('.code-block');
            const codeEl = block ? block.querySelector('pre code') : null;
            if (!codeEl) return;

            const text = codeEl.textContent || '';
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                } else {
                    const ta = document.createElement('textarea');
                    ta.value = text;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                }
                const prev = btn.textContent;
                btn.textContent = 'Copied!';
                btn.classList.add('copied');
                window.setTimeout(() => {
                    btn.textContent = prev || 'Copy';
                    btn.classList.remove('copied');
                }, 1600);
            } catch {
                btn.textContent = 'Failed';
                window.setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
            }
        });
    }

    // ------------------------------------------------------------------
    // Post Page: Collapsible Table of Contents & Active Heading Highlight
    // ------------------------------------------------------------------
    function initToc() {
        const toggle = document.getElementById('toc-toggle');
        const list = document.getElementById('toc-list');
        if (!toggle || !list) return;

        // Collapse by default on narrow mobile screens
        const isMobile = window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
        if (isMobile) {
            list.hidden = true;
            toggle.setAttribute('aria-expanded', 'false');
            const icon = toggle.querySelector('.toc-toggle-icon');
            if (icon) icon.textContent = '▸';
        }

        toggle.addEventListener('click', () => {
            const expanded = toggle.getAttribute('aria-expanded') === 'true';
            toggle.setAttribute('aria-expanded', String(!expanded));
            list.hidden = expanded;
            const icon = toggle.querySelector('.toc-toggle-icon');
            if (icon) icon.textContent = expanded ? '▸' : '▾';
        });

        const links = Array.from(list.querySelectorAll('.toc-link'));
        const headings = links
            .map(link => {
                const id = link.getAttribute('href')?.slice(1);
                return id ? document.getElementById(id) : null;
            })
            .filter(Boolean);

        if (headings.length > 0 && 'IntersectionObserver' in window) {
            const observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        links.forEach(l => {
                            const match = l.getAttribute('href') === `#${entry.target.id}`;
                            l.classList.toggle('active', match);
                        });
                    }
                });
            }, { rootMargin: '-15% 0px -70% 0px' });

            headings.forEach(h => observer.observe(h));
        }
    }

    // ------------------------------------------------------------------
    // Post Page: Optional Giscus Comments Loader
    // ------------------------------------------------------------------
    function initGiscus() {
        const section = document.getElementById('comments-section');
        const container = document.getElementById('giscus-container');
        if (!section || !container) return;

        const enabled = container.dataset.enabled === 'true';
        const repo = container.dataset.repo;
        const repoId = container.dataset.repoId;
        const category = container.dataset.category;
        const categoryId = container.dataset.categoryId;

        if (!enabled || !repo || !repoId || !categoryId) {
            return;
        }

        section.hidden = false;
        const script = document.createElement('script');
        script.src = 'https://giscus.app/client.js';
        script.setAttribute('data-repo', repo);
        script.setAttribute('data-repo-id', repoId);
        script.setAttribute('data-category', category || 'Announcements');
        script.setAttribute('data-category-id', categoryId);
        script.setAttribute('data-mapping', container.dataset.mapping || 'pathname');
        script.setAttribute('data-strict', '0');
        script.setAttribute('data-reactions-enabled', '1');
        script.setAttribute('data-emit-metadata', '0');
        script.setAttribute('data-input-position', 'bottom');
        script.setAttribute('data-theme', container.dataset.theme || 'dark_dimmed');
        script.setAttribute('data-lang', container.dataset.lang || 'en');
        script.setAttribute('crossorigin', 'anonymous');
        script.async = true;
        container.appendChild(script);
    }

    document.addEventListener('DOMContentLoaded', () => {
        initHomeFilters();
        initReadingProgress();
        initCopyButtons();
        initToc();
        initGiscus();
    });
})();
