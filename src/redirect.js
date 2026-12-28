/* Safe legacy redirect from post.html?slug=<slug> -> ./<slug>/ */
(function () {
    'use strict';
    const el = document.getElementById('redirect-app');
    const validSlugs = new Set(
        (el?.dataset.slugs || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
    );
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('slug');

    if (slug && validSlugs.has(slug)) {
        window.location.replace(`./${encodeURIComponent(slug)}/`);
    } else {
        const msg = document.getElementById('redirect-message');
        if (msg) {
            msg.textContent = slug
                ? 'That post could not be found. Head back to the blog homepage.'
                : 'Redirecting you to the blog homepage...';
        }
        if (!slug) {
            window.location.replace('./index.html');
        }
    }
})();
