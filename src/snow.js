(function () {
    'use strict';

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    var canvas = document.createElement('canvas');
    canvas.id = 'retro-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998;display:block;';
    document.body.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var flakes = [];
    var w = 0;
    var h = 0;

    function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function countForViewport() {
        if (w < 480) return 36;
        if (w < 900) return 55;
        return 75;
    }

    function makeFlake(randomY) {
        var size = Math.random() < 0.7 ? 2 : 3;
        return {
            x: Math.random() * w,
            y: randomY ? Math.random() * h : -6,
            size: size,
            vy: 0.45 + Math.random() * 0.9,
            vx: (Math.random() - 0.5) * 0.35,
            drift: Math.random() * Math.PI * 2,
            driftSpeed: 0.008 + Math.random() * 0.012,
            alpha: 0.35 + Math.random() * 0.5
        };
    }

    function initFlakes() {
        flakes = [];
        var n = countForViewport();
        for (var i = 0; i < n; i++) flakes.push(makeFlake(true));
    }

    function step() {
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.drift += f.driftSpeed;
            f.x += f.vx + Math.sin(f.drift) * 0.35;
            f.y += f.vy;

            if (f.y > h + 8) {
                flakes[i] = makeFlake(false);
                continue;
            }
            if (f.x > w + 8) f.x = -8;
            if (f.x < -8) f.x = w + 8;

            ctx.fillStyle = 'rgba(235, 244, 255, ' + f.alpha.toFixed(2) + ')';
            // Crisp pixel-art square snowflakes matching the retro backdrop
            ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
        }
        requestAnimationFrame(step);
    }

    resize();
    initFlakes();
    step();

    var resizeTimer = null;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            resize();
            initFlakes();
        }, 180);
    });
})();
