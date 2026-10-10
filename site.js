/* ═══════════════════════════════════════════════════════════
   Franklin Tripole — portfolio interactions
   Preloader, smooth scroll, cursor, 3D globe, scroll-driven
   sections, physics tech stack, modals, map, counters.
   ═══════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const root = document.documentElement;
    const body = document.body;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];

    // The intro plays from the hero, so don't restore a mid-page scroll on reload.
    if (!location.hash && 'scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
        scrollTo(0, 0);
    }

    if (hasGsap) gsap.registerPlugin(ScrollTrigger);
    if (reduced || !hasGsap) root.classList.add('no-motion');

    // Inner scrollers keep their own wheel behaviour under Lenis.
    $$('.lab-log, .modal-box, .modal-copy, .menu').forEach(el => el.setAttribute('data-lenis-prevent', ''));

    /* ── Smooth scroll ───────────────────────────────────── */
    let lenis = null;
    if (!reduced && hasGsap && typeof window.Lenis !== 'undefined') {
        lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
        lenis.stop();
    }

    function scrollToTarget(target) {
        if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
        else {
            const el = typeof target === 'string' ? $(target) : target;
            if (typeof target === 'number') scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' });
            else if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        }
    }

    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        if (id.length < 2 || !$(id)) return;
        e.preventDefault();
        closeMenu();
        scrollToTarget(id);
    }));

    $('#to-top').addEventListener('click', () => scrollToTarget(0));

    /* ── Text roll links ─────────────────────────────────── */
    $$('[data-roll]').forEach(a => {
        const t = a.textContent.trim();
        a.innerHTML = `<span class="roll" data-t="${t}">${t}</span>`;
    });

    /* ── Mobile menu ─────────────────────────────────────── */
    const burger = $('#burger');
    const menu = $('#menu');
    function closeMenu() {
        burger.setAttribute('aria-expanded', 'false');
        menu.classList.remove('is-open');
        menu.setAttribute('aria-hidden', 'true');
        if (lenis && !body.classList.contains('modal-open')) lenis.start();
    }
    burger.addEventListener('click', () => {
        const open = burger.getAttribute('aria-expanded') !== 'true';
        burger.setAttribute('aria-expanded', String(open));
        menu.classList.toggle('is-open', open);
        menu.setAttribute('aria-hidden', String(!open));
        if (lenis) open ? lenis.stop() : lenis.start();
    });
    $$('.menu-link').forEach(l => l.addEventListener('click', closeMenu));

    /* ── Nav: stuck, hide on scroll down, scroll-spy ─────── */
    const nav = $('#nav');
    let lastY = 0;
    function onScroll() {
        const y = scrollY;
        nav.classList.toggle('is-stuck', y > 30);
        nav.classList.toggle('is-hidden', y > lastY && y > 500 && !menu.classList.contains('is-open'));
        lastY = y;
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const spyLinks = new Map();
    $$('.nav-links a[href^="#"]').forEach(a => spyLinks.set(a.getAttribute('href').slice(1), a));
    const spy = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        spyLinks.forEach(l => l.classList.remove('is-active'));
        const l = spyLinks.get(e.target.id);
        if (l) l.classList.add('is-active');
    }), { rootMargin: '-45% 0px -50% 0px' });
    spyLinks.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

    /* ── Cursor ──────────────────────────────────────────── */
    if (finePointer) {
        const cur = $('.cursor');
        const dot = $('.cursor-dot');
        const ring = $('.cursor-ring');
        const label = $('.cursor-label');
        let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
        addEventListener('pointermove', e => {
            mx = e.clientX; my = e.clientY;
            dot.style.transform = `translate(${mx}px, ${my}px)`;
            cur.classList.remove('is-hidden');
        }, { passive: true });
        document.addEventListener('pointerleave', () => cur.classList.add('is-hidden'));
        (function loop() {
            rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
            ring.style.transform = `translate(${rx}px, ${ry}px)`;
            requestAnimationFrame(loop);
        })();
        document.addEventListener('pointerover', e => {
            const t = e.target.closest('[data-cursor], a, button, .lab-tab, .nl-cable');
            cur.classList.remove('is-hover', 'is-view');
            if (!t) return;
            if (t.dataset.cursor === 'view') { cur.classList.add('is-view'); label.textContent = 'View'; }
            else cur.classList.add('is-hover');
        });
    }

    /* ── Magnetic elements ───────────────────────────────── */
    if (finePointer && !reduced) {
        $$('[data-magnetic], .nav-logo, .rail a').forEach(el => {
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                const x = e.clientX - r.left - r.width / 2;
                const y = e.clientY - r.top - r.height / 2;
                el.style.transform = `translate(${x * 0.12}px, ${y * 0.18}px)`;
            });
            el.addEventListener('pointerleave', () => { el.style.transform = ''; });
        });
    }

    /* ── Clocks (Philippine time) ────────────────────────── */
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hour12: false });
    const fmtS = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    function tick() {
        const d = new Date();
        const hm = fmt.format(d);
        const hc = $('#hero-clock'); if (hc) hc.textContent = hm + ' PHT';
        const fc = $('#foot-clock'); if (fc) fc.textContent = hm;
        const mc = $('#mc-clock'); if (mc) mc.textContent = fmtS.format(d);
    }
    tick();
    setInterval(tick, 1000);

    /* ── Hero: split name, rotating roles ────────────────── */
    $$('[data-chars]').forEach(el => {
        el.innerHTML = el.textContent.trim().split('').map(c => `<span class="ch">${c}</span>`).join('');
    });

    $$('.role-swap').forEach((box, bi) => {
        const roles = $$('.role', box);
        let i = 0;
        if (reduced || roles.length < 2) return;
        setTimeout(() => setInterval(() => {
            const cur = roles[i];
            cur.classList.remove('is-on'); cur.classList.add('is-out');
            setTimeout(() => cur.classList.remove('is-out'), 900);
            i = (i + 1) % roles.length;
            roles[i].classList.add('is-on');
        }, 2800), bi * 180);
    });

    /* ── 3D network globe ────────────────────────────────── */
    const globe = initGlobe();

    function initGlobe() {
        const canvas = $('#globe');
        if (!canvas || typeof window.THREE === 'undefined') return null;
        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        } catch (e) { return null; }
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
        const group = new THREE.Group();
        scene.add(group);

        const small = innerWidth < 760;
        const R = 2.2;
        const N = small ? 520 : 1100;

        // Round, soft sprite for every point
        const sc = document.createElement('canvas');
        sc.width = sc.height = 64;
        const sx = sc.getContext('2d');
        const g = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'rgba(255,255,255,.6)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        sx.fillStyle = g; sx.fillRect(0, 0, 64, 64);
        const sprite = new THREE.CanvasTexture(sc);

        // Fibonacci sphere
        const pts = [];
        const golden = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < N; i++) {
            const y = 1 - (i / (N - 1)) * 2;
            const r = Math.sqrt(1 - y * y);
            const th = golden * i;
            pts.push(new THREE.Vector3(Math.cos(th) * r * R, y * R, Math.sin(th) * r * R));
        }

        const pos = new Float32Array(N * 3);
        const col = new Float32Array(N * 3);
        const c1 = new THREE.Color('#c2a4ff'), c2 = new THREE.Color('#ff8fd8'), c3 = new THREE.Color('#6b4bd8');
        pts.forEach((p, i) => {
            pos.set([p.x, p.y, p.z], i * 3);
            const c = Math.random() < 0.08 ? c2 : (Math.random() < 0.5 ? c1 : c3);
            col.set([c.r, c.g, c.b], i * 3);
        });
        const pg = new THREE.BufferGeometry();
        pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
        group.add(new THREE.Points(pg, new THREE.PointsMaterial({
            size: small ? 0.07 : 0.06, map: sprite, vertexColors: true, transparent: true,
            depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.95
        })));

        // Mesh: link each node to its nearest neighbours
        const linkMax = small ? 0.42 : 0.3;
        const seg = [];
        for (let i = 0; i < N; i++) {
            let found = 0;
            for (let j = i + 1; j < N && found < 2; j++) {
                if (pts[i].distanceTo(pts[j]) < linkMax) {
                    seg.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
                    found++;
                }
            }
        }
        const lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
        group.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({
            color: 0x8a5cff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false
        })));

        // Arcs with travelling packets
        const arcs = [];
        const arcCount = small ? 7 : 14;
        for (let k = 0; k < arcCount; k++) {
            const a = pts[(Math.random() * N) | 0], b = pts[(Math.random() * N) | 0];
            if (a.distanceTo(b) < 1.2) { k--; continue; }
            const mid = a.clone().add(b).multiplyScalar(0.5);
            mid.setLength(R + a.distanceTo(b) * 0.45);
            const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
            const ag = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
            group.add(new THREE.Line(ag, new THREE.LineBasicMaterial({
                color: 0xc481ff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false
            })));
            const pk = new THREE.Sprite(new THREE.SpriteMaterial({
                map: sprite, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
            }));
            pk.scale.setScalar(0.16);
            group.add(pk);
            arcs.push({ curve, pk, t: Math.random(), speed: 0.003 + Math.random() * 0.004 });
        }

        // Tilted orbit rings
        [[1.25, 0.5, 0.2], [1.38, -0.6, 0.9]].forEach(([s, rx, rz]) => {
            const cg = new THREE.BufferGeometry().setFromPoints(
                new THREE.EllipseCurve(0, 0, R * s, R * s, 0, Math.PI * 2).getPoints(160).map(p => new THREE.Vector3(p.x, p.y, 0)));
            const ring = new THREE.LineLoop(cg, new THREE.LineBasicMaterial({ color: 0xc2a4ff, transparent: true, opacity: 0.12 }));
            ring.rotation.set(Math.PI / 2 + rx, 0, rz);
            group.add(ring);
        });

        group.rotation.x = 0.35;

        function size() {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            // Sphere fills ~92% of the shorter side
            const frac = Math.min(0.92, (w * 0.95) / h);
            const visH = (R * 2) / frac;
            camera.position.z = visH / (2 * Math.tan((camera.fov * Math.PI / 180) / 2));
            camera.updateProjectionMatrix();
        }
        size();
        addEventListener('resize', size);

        let tx = 0, ty = 0, cx = 0, cy = 0;
        if (finePointer) addEventListener('pointermove', e => {
            tx = (e.clientX / innerWidth - 0.5);
            ty = (e.clientY / innerHeight - 0.5);
        }, { passive: true });

        let visible = true;
        new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe($('#home'));

        (function frame() {
            requestAnimationFrame(frame);
            if (!visible) return;
            cx += (tx - cx) * 0.04; cy += (ty - cy) * 0.04;
            group.rotation.y += reduced ? 0 : 0.0016;
            group.rotation.x = 0.35 + cy * 0.4;
            group.rotation.z = cx * 0.15;
            if (!reduced) arcs.forEach(a => {
                a.t = (a.t + a.speed) % 1;
                a.pk.position.copy(a.curve.getPoint(a.t));
                a.pk.material.opacity = Math.sin(a.t * Math.PI);
            });
            renderer.render(scene, camera);
        })();

        return { group, canvas };
    }

    /* ── Preloader → hero intro ──────────────────────────── */
    const loader = $('#loader');
    const pctEl = $('#loader-pct');
    const barEl = $('#loader-bar');
    const words = $$('.loader-word');
    let pageLoaded = document.readyState === 'complete';
    addEventListener('load', () => { pageLoaded = true; });

    if (hasGsap && !reduced) {
        gsap.set('.hero-line .ch', { yPercent: 110 });
        gsap.set(['.hero-hello', '.hero-right', '.hero-meta > *', '.rail', '.nav'], { autoAlpha: 0, y: 24 });
        gsap.set('.hero-portrait', { autoAlpha: 0, scale: 0.9, y: 40 });
        if (globe) gsap.set(globe.canvas, { autoAlpha: 0, scale: 0.7 });
    }

    const t0 = performance.now();
    const MIN = reduced ? 0 : 1700;
    let finished = false;
    const progressTimer = setInterval(progress, 30);
    progress();
    function progress() {
        // Time-driven (not frame-driven), so a throttled tab can't stall it.
        const timePct = MIN ? Math.min(1, (performance.now() - t0) / MIN) : 1;
        const eased = 1 - Math.pow(1 - timePct, 2);
        const p = Math.round(pageLoaded ? eased * 100 : Math.min(eased * 100, 88));
        pctEl.textContent = p;
        barEl.style.width = p + '%';
        words.forEach(w => w.style.setProperty('--p', p + '%'));
        if (p >= 100) { clearInterval(progressTimer); finishLoading(); }
    }
    // Never trap anyone behind the loader if a resource hangs.
    setTimeout(() => { pageLoaded = true; }, 6000);

    function finishLoading() {
        if (finished) return;
        finished = true;
        body.classList.remove('is-loading');
        if (!hasGsap || reduced) {
            loader.remove();
            if (hasGsap) ScrollTrigger.refresh();
            return;
        }
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        tl.to('.loader-word', { yPercent: -120, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'expo.in' })
            .to('.loader-top, .loader-bottom, .loader-bar', { autoAlpha: 0, duration: 0.4 }, '<')
            .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '-=0.2')
            .add(() => { loader.remove(); if (lenis) lenis.start(); ScrollTrigger.refresh(); })
            .to(globe ? globe.canvas : {}, { autoAlpha: 1, scale: 1, duration: 2.2 }, '-=0.6')
            .to('.hero-line .ch', { yPercent: 0, duration: 1.3, stagger: 0.035 }, '<0.1')
            .to('.hero-portrait', { autoAlpha: 1, scale: 1, y: 0, duration: 1.6 }, '<0.1')
            .to(['.hero-hello', '.hero-right', '.nav', '.rail'], { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.08 }, '<0.2')
            .to('.hero-meta > *', { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, '<0.3')
            .add(() => gsap.set('.nav, .rail', { clearProps: 'transform' }));
    }

    if (!hasGsap) { initFallbacks(); }
    else initScroll();

    /* ── Scroll-driven sections ──────────────────────────── */
    function initScroll() {
        if (reduced) { initCounters(); litAllWords(); return; }

        // Hero parallax out
        gsap.to('.hero-inner', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        if (globe) gsap.to(globe.group.scale, { x: 1.5, y: 1.5, z: 1.5, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.hero-glow', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

        // Generic reveals
        ScrollTrigger.batch('[data-reveal]', {
            start: 'top 88%',
            once: true,
            onEnter: els => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1 })
        });

        // About: words light up as you read
        const lead = $('[data-scrub-words]');
        if (lead) {
            const HL = new Set(['end', 'infrastructure', 'fast,', 'accessible,', 'maintainable', 'break', 'purpose', 'server', 'network:']);
            lead.innerHTML = lead.textContent.trim().split(/\s+/).map(w =>
                `<span class="w${HL.has(w.toLowerCase()) ? ' hl' : ''}">${w}</span>`).join(' ');
            const ws = $$('.w', lead);
            let lit = -1;
            ScrollTrigger.create({
                trigger: lead, start: 'top 82%', end: 'bottom 50%', scrub: true,
                onUpdate: self => {
                    const n = Math.round(self.progress * ws.length);
                    if (n === lit) return;
                    ws.forEach((w, i) => w.classList.toggle('on', i < n));
                    lit = n;
                }
            });
        }

        initCounters();

        // Timeline glow
        const tlBox = $('#timeline');
        if (tlBox) {
            const fill = $('#tl-fill'), spark = $('#tl-spark');
            const items = $$('.tl-item', tlBox);
            ScrollTrigger.create({
                trigger: tlBox, start: 'top 65%', end: 'bottom 65%', scrub: 0.6,
                onUpdate: self => {
                    const h = tlBox.offsetHeight * self.progress;
                    fill.style.height = h + 'px';
                    spark.style.top = h + 'px';
                    items.forEach(it => it.classList.toggle('is-lit', it.offsetTop + 14 <= h + 2));
                }
            });
        }

        // Work: vertical scroll drives a horizontal track
        const mm = gsap.matchMedia();
        mm.add('(min-width: 761px)', () => {
            const track = $('#work-track');
            const bar = $('#work-progress');
            const idx = $('#work-idx');
            const cards = $$('.work-card', track);
            const dist = () => Math.max(0, track.scrollWidth - innerWidth);
            const tween = gsap.to(track, {
                x: () => -dist(), ease: 'none',
                scrollTrigger: {
                    trigger: '#work', start: 'top top', end: () => '+=' + dist(),
                    pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
                    onUpdate: self => {
                        bar.style.width = (self.progress * 100) + '%';
                        idx.textContent = String(Math.min(cards.length, Math.floor(self.progress * cards.length * 0.999) + 1)).padStart(2, '0');
                    }
                }
            });
            // Each screenshot drifts against the track for depth
            cards.forEach(c => gsap.fromTo($('.work-shot img', c), { xPercent: -4 }, {
                xPercent: 4, ease: 'none',
                scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
            }));
        });
        mm.add('(max-width: 760px)', () => {
            const track = $('#work-track');
            const bar = $('#work-progress');
            const idx = $('#work-idx');
            const n = $$('.work-card', track).length;
            const onX = () => {
                const max = track.scrollWidth - track.clientWidth || 1;
                const p = track.scrollLeft / max;
                bar.style.width = (p * 100) + '%';
                idx.textContent = String(Math.min(n, Math.round(p * (n - 1)) + 1)).padStart(2, '0');
            };
            track.addEventListener('scroll', onX, { passive: true });
            onX();
            return () => track.removeEventListener('scroll', onX);
        });

        // Footer giant word rises in
        gsap.from('.footer-giant', { yPercent: 40, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

        addEventListener('load', () => ScrollTrigger.refresh());
    }

    function litAllWords() {
        $$('.about-lead').forEach(l => { l.style.color = 'var(--text)'; });
    }

    function initCounters() {
        const io = new IntersectionObserver(entries => entries.forEach(e => {
            if (!e.isIntersecting) return;
            io.unobserve(e.target);
            const el = e.target, target = parseFloat(el.dataset.count), suf = el.dataset.suffix || '';
            if (reduced) { el.textContent = target + suf; return; }
            const s = performance.now();
            requestAnimationFrame(function step(now) {
                const p = Math.min((now - s) / 1600, 1);
                el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suf;
                if (p < 1) requestAnimationFrame(step);
            });
        }), { threshold: 0.6 });
        $$('[data-count]').forEach(el => io.observe(el));
    }

    function initFallbacks() {
        // No GSAP: show everything, keep counters working.
        $$('[data-reveal]').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
        initCounters();
        litAllWords();
    }

    /* ── What-I-do cards ─────────────────────────────────── */
    $$('.do-card').forEach(card => {
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
        if (!finePointer) card.addEventListener('click', () => {
            const open = !card.classList.contains('is-open');
            $$('.do-card').forEach(c => c.classList.remove('is-open'));
            card.classList.toggle('is-open', open);
            if (hasGsap) setTimeout(() => ScrollTrigger.refresh(), 750);
        });
    });

    /* ── Tilt on infra cards ─────────────────────────────── */
    if (finePointer && !reduced) $$('[data-tilt]').forEach(card => {
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
            card.style.transform = `perspective(900px) rotateY(${px * 9}deg) rotateX(${-py * 9}deg) translateY(-4px)`;
        });
        card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });

    /* ── Physics tech stack ──────────────────────────────── */
    initBalls();

    function initBalls() {
        const canvas = $('#balls');
        if (!canvas || typeof window.Matter === 'undefined') return;
        const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint } = Matter;
        const ctx = canvas.getContext('2d');
        const section = canvas.parentElement;

        const STACK = [
            ['javascript', 'JS'], ['python', 'Py'], ['html5', 'HTML'], ['css', 'CSS'], ['mysql', 'SQL'],
            ['firebase', 'FB'], ['supabase', 'SB'], ['linux', 'Linux'], ['ubuntu', 'Ubuntu'], ['android', 'Droid'],
            ['webflow', 'WF'], ['n8n', 'n8n'], ['wordpress', 'WP'], ['wix', 'Wix'], ['framer', 'Framer'],
            ['docker', 'Docker'], ['figma', 'Figma'], ['nginx', 'Nginx'], ['cloudflare', 'CF'], ['wireguard', 'WG'],
            ['git', 'Git'], ['github', 'GH']
        ];

        const icons = STACK.map(([slug], i) => {
            const filled = i % 3 === 0;
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.ok = false;
            img.onload = () => { img.ok = true; };
            img.src = `https://cdn.simpleicons.org/${slug}/${filled ? '120a1c' : 'eae5ec'}`;
            return img;
        });

        let W = 0, H = 0, dpr = 1, engine, balls = [], walls = [], started = false, visible = false;

        function measure() {
            const r = canvas.getBoundingClientRect();
            W = r.width; H = r.height;
            dpr = Math.min(devicePixelRatio || 1, 2);
            canvas.width = W * dpr; canvas.height = H * dpr;
        }

        function radius() {
            return Math.max(30, Math.min(84, Math.sqrt((0.36 * W * H) / (STACK.length * Math.PI))));
        }

        function buildWalls() {
            if (walls.length) Composite.remove(engine.world, walls);
            const t = 400;
            walls = [
                Bodies.rectangle(W / 2, H + t / 2, W * 3, t, { isStatic: true }),
                Bodies.rectangle(-t / 2, H / 2, t, H * 6, { isStatic: true }),
                Bodies.rectangle(W + t / 2, H / 2, t, H * 6, { isStatic: true }),
                Bodies.rectangle(W / 2, -H * 1.6 - t / 2, W * 3, t, { isStatic: true })
            ];
            Composite.add(engine.world, walls);
        }

        function start() {
            if (started) return;
            started = true;
            measure();
            engine = Engine.create();
            engine.gravity.y = 1;
            buildWalls();
            const r = radius();
            balls = STACK.map((s, i) => {
                const b = Bodies.circle(r + Math.random() * (W - r * 2), -r - Math.random() * H * 1.4, r * (0.85 + Math.random() * 0.3), {
                    restitution: 0.55, friction: 0.05, frictionAir: 0.012, density: 0.002
                });
                b.meta = { i, label: s[1], filled: i % 3 === 0 };
                return b;
            });
            Composite.add(engine.world, balls);

            if (finePointer) {
                const mouse = Mouse.create(canvas);
                mouse.pixelRatio = dpr;
                ['wheel', 'mousewheel', 'DOMMouseScroll'].forEach(ev => canvas.removeEventListener(ev, mouse.mousewheel));
                const mc = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } });
                Composite.add(engine.world, mc);
                canvas.addEventListener('pointermove', e => {
                    const r0 = canvas.getBoundingClientRect();
                    const x = e.clientX - r0.left, y = e.clientY - r0.top;
                    let over = false;
                    balls.forEach(b => {
                        const dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy);
                        if (d < b.circleRadius) over = true;
                        if (d < 150 && d > 1 && !mc.body) {
                            const f = (1 - d / 150) * 0.0035 * b.mass;
                            Body.applyForce(b, b.position, { x: dx / d * f, y: dy / d * f });
                        }
                    });
                    canvas.style.cursor = mc.body ? 'grabbing' : over ? 'grab' : 'default';
                });
            } else {
                // Touch: tap sends a shockwave instead of grabbing (keeps page scroll free)
                canvas.addEventListener('pointerdown', e => {
                    const r0 = canvas.getBoundingClientRect();
                    const x = e.clientX - r0.left, y = e.clientY - r0.top;
                    balls.forEach(b => {
                        const dx = b.position.x - x, dy = b.position.y - y, d = Math.max(20, Math.hypot(dx, dy));
                        if (d < 260) Body.setVelocity(b, { x: b.velocity.x + dx / d * 14, y: b.velocity.y + dy / d * 14 - 6 });
                    });
                });
            }
            loop();
        }

        function draw(b) {
            const { x, y } = b.position, r = b.circleRadius, m = b.meta;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(b.angle);
            const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
            if (m.filled) { g.addColorStop(0, '#e6d4ff'); g.addColorStop(0.55, '#b07cff'); g.addColorStop(1, '#5a2aa8'); }
            else { g.addColorStop(0, '#2a2433'); g.addColorStop(0.7, '#121016'); g.addColorStop(1, '#070609'); }
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = g; ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = m.filled ? 'rgba(255,255,255,.35)' : 'rgba(196,129,255,.28)';
            ctx.stroke();
            const img = icons[m.i];
            if (img.ok) {
                const s = r * 0.9;
                ctx.drawImage(img, -s / 2, -s / 2, s, s);
            } else {
                ctx.fillStyle = m.filled ? '#120a1c' : '#eae5ec';
                ctx.font = `600 ${Math.round(r * 0.36)}px Geist, sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(m.label, 0, 0);
            }
            // specular highlight
            ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.45, r * 0.28, r * 0.14, -0.6, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
            ctx.restore();
        }

        function loop() {
            requestAnimationFrame(loop);
            if (!visible) return;
            Engine.update(engine, 1000 / 60);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            balls.forEach(b => {
                if (b.position.y > H + 300 || b.position.x < -300 || b.position.x > W + 300) {
                    Body.setPosition(b, { x: W / 2, y: -100 }); Body.setVelocity(b, { x: 0, y: 0 });
                }
                draw(b);
            });
        }

        new IntersectionObserver(es => {
            visible = es[0].isIntersecting;
            if (visible) start();
        }, { threshold: 0.25 }).observe(section);

        let rt;
        addEventListener('resize', () => {
            clearTimeout(rt);
            rt = setTimeout(() => {
                if (!started) return;
                const oldW = W;
                measure();
                buildWalls();
                if (Math.abs(oldW - W) > 80) {
                    const r = radius();
                    balls.forEach(b => {
                        Body.scale(b, r / b.circleRadius, r / b.circleRadius);
                        Body.setPosition(b, { x: Math.min(W - r, Math.max(r, b.position.x)), y: -r - Math.random() * 400 });
                    });
                }
            }, 200);
        });
    }

    /* ── Copy email ──────────────────────────────────────── */
    const copyBtn = $('#copy-mail');
    if (copyBtn) copyBtn.addEventListener('click', () => {
        const state = $('#copy-state');
        const mail = 'tripolefranklin67@gmail.com';
        const done = ok => {
            state.textContent = ok ? 'Copied ✓' : mail;
            setTimeout(() => { state.textContent = 'Click to copy'; }, 2200);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(mail).then(() => done(true), () => done(false));
        else done(false);
    });

    /* ── Project modal ───────────────────────────────────── */
    const modalData = {
        hppygtm: {
            name: "HPPY GTM", icon: 'HG', tag: "Worked Project",
            image: './assets/proj-hppygtm.png',
            desc: "A high-performance agency site built around Go-To-Market strategy and conversion. Designed to communicate the agency's GTM methodology clearly and drive qualified leads.",
            role: "Responsible for the full Webflow build — translating design mockups into a responsive, production-ready site. Handled layout, animations, CMS structure, and performance optimisation."
        },
        ethos: {
            name: "ethos", icon: 'ET', tag: "Worked Project",
            image: './assets/proj-heyethos.png',
            desc: "A brand identity platform focused on positioning professionals and businesses for growth. Clean, editorial design with a strong emphasis on storytelling and service clarity.",
            role: "Developed the site in Webflow, implementing the visual identity system, responsive layouts, and interactive elements that bring the Ethos brand to life."
        },
        hydrogen: {
            name: "Edmonton Region Hydrogen Hub", icon: 'H2', tag: "Worked Project",
            image: './assets/proj-hyd.png',
            desc: "A knowledge and convening platform for Canada's hydrogen sector, positioning the Edmonton region as the country's first hydrogen hub. It carries initiative pages, a knowledge hub of research, webinars and a TCO calculator, plus news, events and a partner directory.",
            role: "Built the front end in Webflow, translating the design into responsive page templates and CMS-driven collections for the knowledge hub, news, events and partner listings."
        },
        hppy: {
            name: "HPPY Hour Agency", icon: 'HA', tag: "Company Hub",
            image: './assets/proj-hppy.png',
            desc: "The main agency hub for HPPY Hour — showcasing their creative services, team, and digital capabilities. Built to convert visitors into clients.",
            role: "Core developer on the agency's own site. Handled the Webflow build, component architecture, page transitions, and ongoing maintenance as the site evolves."
        },
        design: {
            name: "Interface Design", tag: "Design", image: './assets/figma.png',
            desc: "Most briefs arrive as a design file, so the work starts by reading it properly: what the spacing system is doing, which type sizes are load-bearing, and which states the designer has and has not drawn. Anything ambiguous gets resolved before the build rather than guessed at in markup.",
            roleLabel: "How I work in it",
            role: "Figma for layout, spacing scales and component states, checked at every breakpoint before a line of markup exists. The build then mirrors those tokens, so what ships matches what was designed instead of drifting from it a screen at a time."
        },
        server: {
            name: "Self-Hosted Server", tag: "Infrastructure", image: './assets/server.png',
            desc: "A dedicated Linux host running my staging environments, internal tooling, and backup storage. It gives me a controlled environment to validate deployments, test failure scenarios, and rehearse recovery before any of it touches a production site.",
            roleLabel: "Stack and configuration",
            role: "Ubuntu Server as the base, Docker for service isolation, and Nginx handling reverse proxying and TLS termination. Remote access runs over a Cloudflare Tunnel, so no ports are exposed to the public internet. Scheduled snapshots cover backups, and the configuration is documented well enough to rebuild the host from scratch."
        },
        networking: {
            name: "Network Architecture", tag: "Networking", image: './assets/networking.png',
            desc: "A segmented network built so that untrusted devices cannot reach the systems that matter, with local name resolution and genuine visibility into what is on the wire.",
            roleLabel: "How it's configured",
            role: "VLANs isolating IoT devices from workstations and servers, Pi-hole handling DNS and filtering network-wide, and static DHCP reservations for predictable addressing. Remote access runs over WireGuard. When something behaves unexpectedly, Wireshark is the first tool out."
        },
        vscode: {
            name: "Development Environment", tag: "Workflow", image: './assets/vscode.png',
            desc: "A deliberately standardised editor setup. The objective is consistent output regardless of which project I am in, and catching problems at authoring time rather than in review.",
            roleLabel: "Configuration",
            role: "ESLint and Prettier enforced on save so formatting never reaches a diff, GitLens for inline blame and file history, and Live Server for rapid iteration against static builds. Custom snippets and keybindings cover the patterns I write repeatedly."
        },
        n8n: {
            name: "Workflow Automation", tag: "Automation", image: './assets/n8n.png',
            desc: "Self-hosted automation covering the recurring operational work around client sites: lead routing, uptime monitoring, and moving structured data between services on a schedule.",
            roleLabel: "Workflows in production",
            role: "Runs on the same infrastructure as everything else. Active flows route contact form submissions into a spreadsheet and raise a Telegram notification, run scheduled uptime checks against client sites with alerting on failure, and synchronise structured data between services at fixed intervals."
        }
    };

    const modal = $('#proj-modal');
    let lastFocus = null;

    window.openModal = function (id) {
        const d = modalData[id];
        if (!d) return;
        lastFocus = document.activeElement;
        $('#modal-name').textContent = d.name;
        $('#modal-tag').textContent = d.tag;
        $('#modal-desc').textContent = d.desc;
        $('#modal-role').textContent = d.role;
        $('#modal-role-label').textContent = d.roleLabel || 'My Role';
        const media = $('#modal-right');
        media.innerHTML = '';
        if (d.image) {
            const img = document.createElement('img');
            img.className = 'modal-media';
            img.src = d.image;
            img.alt = d.name;
            media.appendChild(img);
        } else {
            media.innerHTML = `<div class="modal-mark">${d.icon || ''}</div>`;
        }
        modal.classList.add('open');
        body.classList.add('modal-open');
        if (lenis) lenis.stop();
        $('.modal-close', modal).focus({ preventScroll: true });
    };

    window.closeModal = function () {
        if (!modal.classList.contains('open')) return;
        modal.classList.remove('open');
        body.classList.remove('modal-open');
        if (lenis) lenis.start();
        if (lastFocus) lastFocus.focus({ preventScroll: true });
    };

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') { closeModal(); closeMenu(); }
    });
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    $$('.work-card').forEach(c => {
        c.tabIndex = 0;
        c.setAttribute('role', 'button');
        c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
    });

    /* ── Location map (Google Maps, hybrid) ──────────────── */
    (function () {
        const FEED = { lat: 10.5199, lng: 124.0272 };
        const VIEW = { lat: 12.4000, lng: 122.5000 };
        const KEY = 'AIzaSyCtrD5bCZHCrm9AV2QzqTdJWbWh3UUpbWA';
        const mapEl = document.getElementById('map');
        if (!mapEl) return;
        const fail = reason => console.warn('[map] ' + reason);
        window.gm_authFailure = () => fail('authentication failed');

        window.initMap = function () {
            if (!window.google || !google.maps) return fail('api object missing');
            let map;
            try {
                map = new google.maps.Map(mapEl, {
                    center: VIEW, zoom: 6, mapTypeId: google.maps.MapTypeId.HYBRID, tilt: 0,
                    backgroundColor: '#04070a', mapTypeControl: false, streetViewControl: false,
                    fullscreenControl: false, gestureHandling: 'cooperative'
                });
            } catch (err) { return fail('map constructor threw: ' + err.message); }

            const reticle = document.querySelector('.hud-reticle');
            if (reticle) {
                const pin = new google.maps.OverlayView();
                pin.onAdd = pin.onRemove = function () { };
                pin.draw = function () {
                    const proj = this.getProjection();
                    if (!proj) return;
                    const pt = proj.fromLatLngToContainerPixel(new google.maps.LatLng(FEED.lat, FEED.lng));
                    if (!pt) return;
                    reticle.style.left = pt.x + 'px';
                    reticle.style.top = pt.y + 'px';
                };
                pin.setMap(map);
            }

            const zoomOut = document.getElementById('mc-zoom');
            if (zoomOut) {
                const sync = () => { zoomOut.textContent = map.getZoom(); };
                map.addListener('zoom_changed', sync);
                sync();
            }

            function refresh() { google.maps.event.trigger(map, 'resize'); map.setCenter(VIEW); }
            const io = new IntersectionObserver(es => {
                if (es.some(e => e.isIntersecting)) { refresh(); io.disconnect(); }
            }, { threshold: 0.01 });
            io.observe(document.getElementById('location'));
            let rt;
            addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(refresh, 200); }, { passive: true });
        };

        // Load the API only when the section gets close, so it never slows the intro.
        const near = new IntersectionObserver(es => {
            if (!es.some(e => e.isIntersecting)) return;
            near.disconnect();
            const tag = document.createElement('script');
            tag.src = 'https://maps.googleapis.com/maps/api/js?key=' + KEY + '&callback=initMap&loading=async&v=weekly';
            tag.async = true;
            tag.onerror = () => fail('script failed to load');
            document.head.appendChild(tag);
        }, { rootMargin: '800px 0px' });
        near.observe(document.getElementById('location'));
    })();

    /* ── Visitor counter ─────────────────────────────────── */
    (function () {
        const readouts = $$('.visit-count');
        if (!readouts.length) return;
        const BASE = 'https://abacus.jasoncameron.dev', NS = 'syskraken-portfolio', KEY = 'visits', FLAG = 'ft_counted';
        let first = false;
        try { first = !localStorage.getItem(FLAG); } catch (e) { first = false; }
        fetch(BASE + (first ? '/hit/' : '/get/') + NS + '/' + KEY)
            .then(r => r.ok ? r.json() : Promise.reject(r.status))
            .then(data => {
                if (!data || typeof data.value !== 'number') throw new Error('bad payload');
                readouts.forEach(el => { el.textContent = data.value.toLocaleString(); });
                $$('.visit-counter').forEach(el => el.removeAttribute('hidden'));
                if (first) { try { localStorage.setItem(FLAG, '1'); } catch (e) { } }
            })
            .catch(() => { });
    })();
})();
