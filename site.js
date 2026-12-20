/* ═══════════════════════════════════════════════════════════
   Franklin Tripole — portfolio interactions
   Preloader, smooth scroll, 3D globe, scroll-driven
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

    addEventListener('overlay:open', () => { if (lenis) lenis.stop(); });
    addEventListener('overlay:close', () => { if (lenis && !menu.classList.contains('is-open')) lenis.start(); });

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
    matchMedia('(min-width: 861px)').addEventListener('change', e => { if (e.matches) closeMenu(); });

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
        const c1 = new THREE.Color('#7cc4ff'), c2 = new THREE.Color('#22d3ee'), c3 = new THREE.Color('#2563eb');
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
            color: 0x3b82f6, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false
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
                color: 0x4da3ff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false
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
            const ring = new THREE.LineLoop(cg, new THREE.LineBasicMaterial({ color: 0x7cc4ff, transparent: true, opacity: 0.12 }));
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

    /* ── 3D avatar ───────────────────────────────────────── */
    initAvatar();

    function initAvatar() {
        const canvas = $('#avatar');
        const box = $('#hero-portrait');
        const hero = $('#home');
        if (!canvas || typeof window.THREE === 'undefined' || !THREE.GLTFLoader) { root.classList.remove('expect-3d'); return; }

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        } catch (e) { root.classList.remove('expect-3d'); return; }
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));

        // WebGL works, so keep the photo out of sight while the model loads;
        // it only comes back if the model fails or takes far too long.
        setTimeout(() => { if (!hero.classList.contains('is-3d')) root.classList.remove('expect-3d'); }, 12000);
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

        // Soft studio light with blue rims, to sit in the hero glow
        scene.add(new THREE.HemisphereLight(0xeef6ff, 0x0c1626, 0.9));
        const key = new THREE.DirectionalLight(0xffffff, 1.5);
        key.position.set(1.5, 2.5, 3);
        scene.add(key);
        const rimL = new THREE.DirectionalLight(0x4da3ff, 2.6);
        rimL.position.set(-3, 2, -2.5);
        scene.add(rimL);
        const rimR = new THREE.DirectionalLight(0x22d3ee, 1.4);
        rimR.position.set(3, 1.5, -2.5);
        scene.add(rimR);

        const loader = new THREE.GLTFLoader();
        const dracoLoader = new THREE.DRACOLoader();
        dracoLoader.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/');
        loader.setDRACOLoader(dracoLoader);

        const hint = $('.avatar-hint');
        const MOVES = ['stiff-taunt', 'kickball', 'backflip', 'crouch'];
        const clips = {};
        let model, mixer, stance, current = null, height = 1.8;
        const bones = {};
        const base = {};
        let busy = false, look = 0, hips = null, camX = null, shadowMesh = null;
        // Phones: he sits on the name heading, turned to face the camera
        let chill = null, restNow = null, lift = 0, baseY = 0;
        const seat = { y: 0.4, yaw: 0, measured: false };
        const SEAT_FACING = Math.atan2(0.75, 0.66);   // raised knee points right and toward us
        const PHONE_H = 3.1, PHONE_UP = 0.55;           // phone framing: visible height, centre above the seat
        const hipsWorld = new THREE.Vector3();
        const frame = { y: 0, h: 0 };      // animated camera framing
        const target = { y: 0, h: 0 };

        // Sunglasses run the shared TARS readout (tars-lens.js)
        let lensMesh = null, shades = null;

        // Phones: a row of server racks stands behind him and the hero text — he sits on the
        // middle one and rests a hand on the left one. They render in their own pass onto a
        // canvas *behind* the text; he stays in front.
        const hands = {};
        let racks = null, rackHand = '', rackBottom = -1, fadeAt = 0, backPx = 0, frameH = 0, backShown = false, ledClock = 0;
        const backScene = new THREE.Scene();
        backScene.add(new THREE.HemisphereLight(0xeef6ff, 0x0c1626, 0.9), key.clone(), rimL.clone(), rimR.clone());
        const backCanvas = document.createElement('canvas');
        backCanvas.className = 'avatar-back';
        canvas.parentNode.insertBefore(backCanvas, canvas);
        const backCtx = backCanvas.getContext('2d');
        const RACK_Z = 0.05, RACK_D = 0.7, UNIT = 0.12, UNITS = 8;   // front face just ahead of his hips, so he sits on the top
        // Screen columns (fractions of the canvas width) and how high each rack reaches
        // Columns are fractions of the canvas width. The fourth, shorter rack stands in front,
        // right under him, so its top edge meets the bottom of his seat.
        const COLS = [[-0.06, 0.29], [0.305, 0.665], [0.68, 1.06], [0.1, 0.57]];
        const ZS = [[RACK_Z, RACK_D], [RACK_Z, RACK_D], [RACK_Z, RACK_D], [0.42, 0.55]];   // front face z, depth
        const rackTop = [null, null, null, null];

        // One rack face: 8 server units with drive bays, vents and status LEDs
        const face = document.createElement('canvas');
        face.width = 256; face.height = 64 * UNITS;
        const fx = face.getContext('2d');
        function drawFace() {
            fx.fillStyle = '#05080c'; fx.fillRect(0, 0, 256, face.height);
            for (let u = 0; u < UNITS; u++) {
                const y = u * 64;
                fx.fillStyle = '#0c121a'; fx.fillRect(6, y + 4, 244, 56);
                fx.strokeStyle = '#1c2836'; fx.lineWidth = 2; fx.strokeRect(6, y + 4, 244, 56);
                // drive bays
                for (let d = 0; d < 6; d++) {
                    fx.fillStyle = '#121b26'; fx.fillRect(14 + d * 22, y + 12, 18, 40);
                    fx.fillStyle = Math.random() < 0.55 ? '#4da3ff' : '#163049';
                    fx.fillRect(17 + d * 22, y + 44, 4, 4);
                }
                // vents
                fx.fillStyle = '#0a0f15';
                for (let v = 0; v < 6; v++) fx.fillRect(152, y + 14 + v * 6, 60, 2);
                // status LEDs
                const s = Math.random();
                fx.fillStyle = s < 0.82 ? '#22c55e' : s < 0.95 ? '#7cc4ff' : '#f59e0b';
                fx.beginPath(); fx.arc(228, y + 22, 4, 0, Math.PI * 2); fx.fill();
                fx.fillStyle = Math.random() < 0.5 ? '#4da3ff' : '#123049';
                fx.beginPath(); fx.arc(228, y + 40, 4, 0, Math.PI * 2); fx.fill();
            }
        }

        function buildRacks() {
            drawFace();
            const body = new THREE.MeshStandardMaterial({ color: 0x0a0f16, roughness: 0.55, metalness: 0.6 });
            const edge = new THREE.MeshBasicMaterial({ color: 0x4da3ff });
            const lid = new THREE.MeshStandardMaterial({ color: 0x1c2735, roughness: 0.4, metalness: 0.7 });   // top he sits on
            racks = COLS.map((c, i) => {
                const tex = new THREE.CanvasTexture(face);
                tex.encoding = THREE.sRGBEncoding;
                tex.wrapT = THREE.RepeatWrapping;
                tex.offset.y = i * 0.37;   // so the three racks don't blink in step
                tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
                const front = new THREE.MeshBasicMaterial({ map: tex });
                const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [body, body, lid, body, front, body]);
                const glow = new THREE.Mesh(new THREE.BoxGeometry(1, 0.006, 0.01), edge);
                const base = glow.clone();   // matching line along the foot
                const g = new THREE.Group();
                g.add(box, glow, base);
                g.visible = false;
                backScene.add(g);
                return { g, box, glow, base, tex };
            });
        }

        const _v = new THREE.Vector3(), _d = new THREE.Vector3(), tl = new THREE.Vector3(), br = new THREE.Vector3(), palmW = new THREE.Vector3();
        // Screen point (NDC) → world point on the plane z
        function atDepth(nx, ny, out, z) {
            out.set(nx, ny, 0.5).unproject(camera);
            _d.copy(out).sub(camera.position).normalize();
            return out.copy(camera.position).addScaledVector(_d, (z - camera.position.z) / _d.z);
        }

        function updateRacks(dt) {
            const on = narrow && chill && seat.measured && !busy && chill.getEffectiveWeight() > 0.9 && backPx > 0;
            racks.forEach(r => { r.g.visible = !!on; });
            if (!on) return;
            camera.updateMatrixWorld();
            if (!rackHand) {
                // The hand on the left of the screen rests on the left rack
                hands.LeftHand.getWorldPosition(tl); hands.RightHand.getWorldPosition(br);
                rackHand = tl.x < br.x ? 'Left' : 'Right';
            }
            hands[rackHand + 'Hand'].getWorldPosition(palmW);
            const mid = hands[rackHand + 'HandMiddle1'];
            if (mid) palmW.lerp(mid.getWorldPosition(_v), 0.35);
            const handY = palmW.project(camera).y - 0.012;
            const seatY = _v.set(hipsWorld.x, hipsWorld.y - 0.04, hipsWorld.z).project(camera).y;   // just under his hip joints, hidden behind him
            const buttY = _v.set(hipsWorld.x, hipsWorld.y - 0.12, hipsWorld.z).project(camera).y;
            const want = [handY, seatY, seatY + (handY - seatY) * 0.45, buttY];
            // Tops settle slowly so the racks stay put while he breathes
            for (let i = 0; i < 4; i++) rackTop[i] = rackTop[i] === null ? want[i] : rackTop[i] + (want[i] - rackTop[i]) * Math.min(1, dt * 2);

            ledClock += dt;
            if (ledClock > 0.35) { ledClock = 0; drawFace(); racks.forEach(r => { r.tex.needsUpdate = true; }); }

            racks.forEach((r, i) => {
                const [z, d] = ZS[i];
                atDepth(COLS[i][0] * 2 - 1, rackTop[i], tl, z);
                atDepth(COLS[i][1] * 2 - 1, rackBottom, br, z);
                const w = br.x - tl.x, h = tl.y - br.y;
                r.box.position.set((tl.x + br.x) / 2, (tl.y + br.y) / 2, z - d / 2);
                r.box.scale.set(w, h, d);
                r.tex.repeat.set(1, h / (UNIT * UNITS));
                r.glow.position.set((tl.x + br.x) / 2, tl.y, z);
                r.glow.scale.x = w;
                r.base.position.set((tl.x + br.x) / 2, br.y, z);
                r.base.scale.x = w;
            });
        }

        loader.load('assets/3d/avatar.glb', gltf => {
            model = gltf.scene;
            model.traverse(o => {
                if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 1; }
                // Anisotropic filtering keeps face and fabric crisp at an angle
                if (o.isMesh && o.material) ['map', 'normalMap', 'roughnessMap'].forEach(k => {
                    const t = o.material[k];
                    if (t) { t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.needsUpdate = true; }
                });
                if (o.isMesh && o.material && /glasses_1/.test(o.material.name)) lensMesh = o;
                if (o.isBone && ['Head', 'Neck', 'Spine1', 'Spine2'].includes(o.name)) bones[o.name] = o;
                if (o.isBone && o.name === 'Hips') hips = o;
                if (o.isBone && /^(Left|Right)Hand(Middle1)?$/.test(o.name)) hands[o.name] = o;
            });
            scene.add(model);
            buildRacks();
            if (lensMesh && window.TarsLens) shades = window.TarsLens(lensMesh);

            const bb = new THREE.Box3().setFromObject(model);
            height = Math.max(1.2, bb.max.y - bb.min.y);
            model.position.y = baseY = -bb.min.y;

            // Contact shadow for the moves that show the feet
            const sc = document.createElement('canvas');
            sc.width = sc.height = 128;
            const sx = sc.getContext('2d');
            const g = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
            g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            sx.fillStyle = g; sx.fillRect(0, 0, 128, 128);
            const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1),
                new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
            shadow.rotation.x = -Math.PI / 2;
            shadow.position.y = 0.002;
            scene.add(shadow);
            shadowMesh = shadow;

            mixer = new THREE.AnimationMixer(model);
            const stanceClip = gltf.animations[0];
            const hipsTrack = stanceClip && stanceClip.tracks.find(t => /Hips\.position$/.test(t.name));
            const hipsXZ = hipsTrack ? [hipsTrack.values[0], hipsTrack.values[2]] : [0, 0];
            if (stanceClip) {
                stance = mixer.clipAction(stanceClip);
                stance.play();
                restNow = stance;
            }

            size();
            setFrame('bust', true);
            if (!narrow) hero.classList.add('is-3d');
            mixer.addEventListener('finished', backToStance);

            // Sitting pose for phones; reveal once he's seated so he never pops
            loader.load('assets/3d/anim-chill.glb', a => {
                if (a.animations[0]) {
                    chill = mixer.clipAction(a.animations[0]);
                    syncRest(0.01);
                    setFrame('bust', true);   // start already framed, no zoom while fading in
                }
                hero.classList.add('is-3d');
                size();   // the phone layout reorders once he's seated
            }, undefined, () => { hero.classList.add('is-3d'); size(); });

            // Moves stream in after the avatar is on screen
            MOVES.forEach(name => loader.load(`assets/3d/anim-${name}.glb`, a => {
                const clip = a.animations[0];
                if (!clip) return;
                // Keep moves on the spot: pin hips X/Z to the stance, keep the vertical motion.
                clip.tracks.forEach(t => {
                    if (!/Hips\.position$/.test(t.name)) return;
                    const x0 = t.values[0], z0 = t.values[2];
                    for (let i = 0; i < t.values.length; i += 3) {
                        t.values[i] = hipsXZ[0] + (t.values[i] - x0) * 0.15;
                        t.values[i + 2] = hipsXZ[1] + (t.values[i + 2] - z0) * 0.15;
                    }
                });
                clips[name] = clip;
                if (name === 'stiff-taunt' && !reduced && !narrow) setTimeout(() => play('stiff-taunt'), 2600);
            }));

            showHint();
        }, undefined, () => root.classList.remove('expect-3d'));   // model failed: show the photo

        function setFrame(kind, snap) {
            // 'bust' frames head and chest; 'full' fits the whole body for the big moves
            // Phones keep one fixed framing so the seat stays locked to the name
            // Phones: the seat stays pinned to the name; moves zoom out around that point
            if (narrow && chill) {
                const k = kind === 'full' ? 1.85 : 1;
                target.y = seat.y + PHONE_UP * k; target.h = PHONE_H * k;
            }
            else if (kind === 'full') { target.y = height * 0.6; target.h = height * (narrow ? 1.35 : 1.55); }
            else if (narrow) { target.y = height * 0.5; target.h = height * 1.04; }
            else { target.y = height * 0.76; target.h = height * 0.66; }
            if (snap) { frame.y = target.y; frame.h = target.h; }
        }

        function play(name) {
            const clip = clips[name];
            if (!clip || !mixer || reduced) return;
            const action = mixer.clipAction(clip);
            action.reset();
            action.setLoop(THREE.LoopOnce, 1);
            action.clampWhenFinished = true;
            action.fadeIn(0.3).play();
            if (restNow) restNow.fadeOut(0.3);
            if (current && current !== action) current.fadeOut(0.3);
            current = action;
            busy = true;
            setFrame(name === 'stiff-taunt' && !narrow ? 'bust' : 'full');
        }

        function backToStance(e) {
            if (e.action !== current) return;
            restNow = restAction();
            if (restNow) restNow.reset().fadeIn(0.45).play();
            current.fadeOut(0.45);
            current = null;
            busy = false;
            setFrame('bust');
            if (queued) { queued = false; setTimeout(nextMove, 350); }
        }

        function restAction() { return narrow && chill ? chill : stance; }

        // Cross-fade between standing (desktop) and sitting (phone) when the layout changes
        function syncRest(fade) {
            const r = restAction();
            if (!r || r === restNow || busy) return;
            r.reset().fadeIn(fade).play();
            if (restNow) restNow.fadeOut(fade);
            restNow = r;
            setFrame('bust');
        }

        // Measure the seated pose once (unrotated): seat height under the hips,
        // and the turn needed so the raised knee points the way it does in Avaturn.
        function measureSeat() {
            const hipW = new THREE.Vector3(), knee = new THREE.Vector3(), tmp = new THREE.Vector3();
            hips.getWorldPosition(hipW);
            let top = -Infinity;
            model.traverse(o => {
                if (!o.isBone || !/(Left|Right)Leg$/.test(o.name)) return;
                o.getWorldPosition(tmp);
                if (tmp.y > top) { top = tmp.y; knee.copy(tmp); }
            });
            seat.y = hipW.y - 0.16;
            if (top > -Infinity) seat.yaw = Math.atan2(knee.z - hipW.z, knee.x - hipW.x) - SEAT_FACING;
            seat.measured = true;
            model.rotation.y = seat.yaw;   // appear already turned and centred
            camX = null;
            setFrame('bust', true);
        }

        let lastMove = '', queued = false;
        function nextMove() {
            hideHint();
            if (busy) { queued = true; return; }
            const ready = MOVES.filter(m => clips[m] && m !== lastMove);
            if (!ready.length) return;
            lastMove = ready[(Math.random() * ready.length) | 0];
            play(lastMove);
        }
        // Pointer cursor only over him, not the empty sides of the hero
        canvas.addEventListener('pointermove', e => {
            const r = canvas.getBoundingClientRect(), b = box.getBoundingClientRect();
            canvas.style.cursor = Math.abs(e.clientX - (r.left + r.width / 2)) > b.width * 0.75 ? 'default' : 'pointer';
        });
        // Only clicks on or near him count, now that the canvas spans the hero
        canvas.addEventListener('click', e => {
            const r = canvas.getBoundingClientRect(), b = box.getBoundingClientRect();
            if (Math.abs(e.clientX - (r.left + r.width / 2)) > b.width * 0.75) return;
            if (narrow) return;   // phones: he just sits
            nextMove();
        });

        let hintTimer;
        function showHint() {
            if (reduced || narrow) return;
            hint.textContent = finePointer ? 'Click me ✦' : 'Tap me ✦';
            hintTimer = setTimeout(() => hint.classList.add('is-on'), 5200);
        }
        function hideHint() { clearTimeout(hintTimer); hint.classList.remove('is-on'); }

        // Head follows the pointer; on touch, or once the mouse rests, it glances around on its own
        let px = 0, py = 0, hx = 0, hy = 0, pointerAt = -99;
        if (finePointer) addEventListener('pointermove', e => {
            pointerAt = performance.now();
            const r = canvas.getBoundingClientRect();
            px = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)));
            py = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.3)) / (innerHeight / 2)));
        }, { passive: true });

        // Desktop: full hero height, centred on the portrait slot.
        // Mobile: fills the slot, a little taller so the head has room.
        let narrow = false;
        function size() {
            const hr = hero.getBoundingClientRect(), br = box.getBoundingClientRect();
            if (!br.width) return;
            narrow = innerWidth <= 860;
            if (narrow) hideHint();
            const cx = br.left - hr.left + br.width / 2;
            let w, h, top;
            const SEAT_F = 0.5 + PHONE_UP / PHONE_H, HEAD_F = 0.5 - (0.92 - PHONE_UP) / PHONE_H;   // from the fixed phone framing
            if (narrow) {
                // Seat lands on the bottom of the slot (the middle rack's top); head reaches the top of it
                const seatPx = br.bottom - hr.top;
                h = Math.max(260, (seatPx - (br.top - hr.top)) / (SEAT_F - HEAD_F));
                top = seatPx - SEAT_F * h;
                w = hr.width;
            } else {
                // Span the whole hero (centred on him) so outstretched arms never clip
                top = 0; h = hr.height; w = 2 * Math.max(cx, hr.width - cx);
            }
            // Phones: the canvas runs on below the framing so the racks reach the bottom of the hero
            let extra = 0;
            if (narrow) {
                // Racks run to the bottom edge of the hero
                backPx = hr.height - top;
                extra = Math.max(0, backPx - h);
                rackBottom = -1.02;
            } else backPx = 0;
            frameH = h;
            Object.assign(canvas.style, { left: (cx - w / 2) + 'px', top: top + 'px', width: w + 'px', height: (h + extra) + 'px' });
            Object.assign(backCanvas.style, { left: canvas.style.left, top: canvas.style.top, width: canvas.style.width, height: canvas.style.height });
            // Racks fade to solid black behind the intro copy (hiding the globe there too)
            fadeAt = narrow ? $('.hero-meta').getBoundingClientRect().top - hr.top - top : 0;
            hint.style.left = (cx + Math.min(w * 0.2, 150)) + 'px';
            hint.style.top = (top + h * (narrow ? HEAD_F + 0.02 : 0.3)) + 'px';
            // Phones: render at full screen density (the canvas is small); desktop stays capped
            renderer.setPixelRatio(Math.min(devicePixelRatio || 1, narrow ? 3 : 1.75));
            renderer.setSize(w, h + extra, false);
            backCanvas.width = canvas.width; backCanvas.height = canvas.height;
            backShown = false;
            camera.aspect = w / h;
            if (extra) camera.setViewOffset(w, h, 0, 0, w, h + extra);
            else camera.clearViewOffset();
            camera.updateProjectionMatrix();
            if (mixer) syncRest(0.5);
            setFrame(busy ? 'full' : 'bust');
        }
        addEventListener('resize', size);

        let visible = true;
        new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe($('#home'));

        const clock = new THREE.Clock();
        const q = new THREE.Quaternion(), eul = new THREE.Euler();

        (function tick() {
            requestAnimationFrame(tick);
            const dt = Math.min(clock.getDelta(), 0.05);
            if (!visible || !mixer) return;
            const t = clock.elapsedTime;
            if (shades) shades(dt);

            // Undo last frame's procedural offsets before the mixer writes the pose
            for (const n in base) bones[n].quaternion.copy(base[n]);
            mixer.update(dt);
            for (const n in bones) base[n] = (base[n] || new THREE.Quaternion()).copy(bones[n].quaternion);

            if (chill) {
                if (narrow && restNow === chill && !busy && !seat.measured && chill.getEffectiveWeight() > 0.99) measureSeat();
                // On phones the moves happen standing on top of the name
                lift += ((narrow && busy ? seat.y : 0) - lift) * 0.12;
                model.position.y = baseY + lift;
                const yaw = narrow && seat.measured ? seat.yaw : 0;
                model.rotation.y += (yaw - model.rotation.y) * 0.1;
            }
            if (shadowMesh) shadowMesh.visible = !narrow;

            if (!finePointer || performance.now() - pointerAt > 2500) {
                px = Math.sin(t * 0.45) * 0.55; py = Math.sin(t * 0.3) * 0.15;
            }
            hx += (px - hx) * 0.08; hy += (py - hy) * 0.08;
            look += ((busy ? 0 : 1) - look) * 0.08;

            const add = (name, x, y, z) => {
                const b = bones[name];
                if (!b) return;
                b.quaternion.multiply(q.setFromEuler(eul.set(x, y, z)));
            };
            const breathe = reduced ? 0 : Math.sin(t * 1.6) * 0.018 * look;
            add('Spine1', breathe, hx * 0.12 * look, 0);
            add('Spine2', breathe * 0.6, hx * 0.12 * look, 0);
            add('Neck', hy * 0.18 * look, hx * 0.3 * look, 0);
            add('Head', hy * 0.28 * look, hx * 0.45 * look, -hx * 0.06 * look);

            // Ease the camera between bust and full-body framing
            frame.y += (target.y - frame.y) * 0.06;
            frame.h += (target.h - frame.h) * 0.06;
            const dist = (frame.h / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
            // Centre on the hips (the rig carries a sideways offset)
            if (hips) {
                hips.getWorldPosition(hipsWorld);
                // Seated, the crossed legs reach right: centre the whole figure, not the hips
                const aim = hipsWorld.x + (narrow && chill && restNow === chill && !busy ? 0.3 : 0);
                camX = camX === null ? aim : camX + (aim - camX) * 0.05;
            }
            const cx = camX || 0;
            if (shadowMesh) shadowMesh.position.x = cx;
            camera.position.set(cx, frame.y, dist);
            camera.lookAt(cx, frame.y, 0);
            if (racks) {
                updateRacks(dt);
                // Racks pass first, copied to the canvas behind the text; then him on top
                if (racks[0].g.visible) {
                    renderer.render(backScene, camera);
                    backCtx.clearRect(0, 0, backCanvas.width, backCanvas.height);
                    backCtx.drawImage(canvas, 0, 0);
                    if (fadeAt) {
                        const k = backCanvas.width / (parseFloat(backCanvas.style.width) || backCanvas.width);
                        const g = backCtx.createLinearGradient(0, (fadeAt - 70) * k, 0, (fadeAt + 40) * k);
                        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
                        backCtx.fillStyle = g;
                        backCtx.fillRect(0, (fadeAt - 70) * k, backCanvas.width, backCanvas.height);
                    }
                    backShown = true;
                } else if (backShown) {
                    backCtx.clearRect(0, 0, backCanvas.width, backCanvas.height);
                    backShown = false;
                }
            }

            renderer.render(scene, camera);
        })();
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

    // The boot screen plays once per browser session
    const booted = root.classList.contains('booted');
    if (booted) pageLoaded = true;
    const t0 = performance.now();
    const MIN = reduced || booted ? 0 : 1700;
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
        try { sessionStorage.setItem('ft_booted', '1'); } catch (e) { }
        if (!hasGsap || reduced) {
            $('#home').classList.add('intro-done');
            loader.remove();
            if (hasGsap) ScrollTrigger.refresh();
            return;
        }
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        const ready = () => { loader.remove(); if (lenis) lenis.start(); ScrollTrigger.refresh(); };
        if (booted) tl.add(ready);
        else tl.to('.loader-word', { yPercent: -120, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'expo.in' })
            .to('.loader-top, .loader-bottom, .loader-bar', { autoAlpha: 0, duration: 0.4 }, '<')
            .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '-=0.2')
            .add(ready);
        tl.to(globe ? globe.canvas : {}, { autoAlpha: 1, scale: 1, duration: 2.2 }, booted ? 0 : '-=0.6')
            .to('.hero-line .ch', { yPercent: 0, duration: 1.3, stagger: 0.035 }, '<0.1')
            .to('.hero-portrait', { autoAlpha: 1, scale: 1, y: 0, duration: 1.6 }, '<0.1')
            .to(['.hero-hello', '.hero-right', '.nav', '.rail'], { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.08 }, '<0.2')
            .to('.hero-meta > *', { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, '<0.3')
            .add(() => {
                gsap.set('.nav, .rail', { clearProps: 'transform' });
                // Hand the name back to plain text so phones can't drop letters while scrolling
                gsap.set('.hero-line .ch', { clearProps: 'transform' });
                $('#home').classList.add('intro-done');
                dispatchEvent(new Event('resize'));
            });
    }

    if (!hasGsap) { initFallbacks(); }
    else initScroll();

    /* ── Scroll-driven sections ──────────────────────────── */
    function initScroll() {
        if (reduced) { initCounters(); litAllWords(); return; }

        // Hero parallax out
        gsap.matchMedia().add('(min-width: 861px)', () => {
            gsap.to('.hero-inner', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        });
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
        const jumps = $$('.work-jump button');
        const setJump = i => jumps.forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
        let jumpTo = null;
        jumps.forEach(b => b.addEventListener('click', () => { if (jumpTo) jumpTo(+b.dataset.jump); }));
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
                        const i = Math.min(cards.length, Math.floor(self.progress * cards.length * 0.999) + 1);
                        idx.textContent = String(i).padStart(2, '0');
                        setJump(i - 1);
                    }
                }
            });
            jumpTo = i => {
                const st = tween.scrollTrigger, d = dist();
                const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
                const p = d ? Math.min(1, Math.max(0, (cards[i].offsetLeft - pad) / d)) : 0;
                scrollToTarget(st.start + p * (st.end - st.start) + 1);
            };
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
                const i = Math.min(n, Math.round(p * (n - 1)) + 1);
                idx.textContent = String(i).padStart(2, '0');
                setJump(i - 1);
            };
            jumpTo = i => {
                const c = $$('.work-card', track)[i];
                const max = track.scrollWidth - track.clientWidth;
                const to = Math.min(max, Math.max(0, c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2));
                if (reduced) { track.scrollLeft = to; return; }
                // Native smooth scroll fights scroll-snap, so tween it with snap paused
                gsap.killTweensOf(track);
                track.style.scrollSnapType = 'none';
                gsap.to(track, { scrollLeft: to, duration: .7, ease: 'power3.out', onUpdate: onX, onComplete: () => { track.style.scrollSnapType = ''; onX(); } });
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
            img.src = `https://cdn.simpleicons.org/${slug}/${filled ? '04101c' : 'e8ecf1'}`;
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
            if (m.filled) { g.addColorStop(0, '#d9eeff'); g.addColorStop(0.55, '#4da3ff'); g.addColorStop(1, '#1d4ed8'); }
            else { g.addColorStop(0, '#1f2833'); g.addColorStop(0.7, '#0f141a'); g.addColorStop(1, '#05070a'); }
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = g; ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = m.filled ? 'rgba(255,255,255,.35)' : 'rgba(77,163,255,.28)';
            ctx.stroke();
            const img = icons[m.i];
            if (img.ok) {
                const s = r * 0.9;
                ctx.drawImage(img, -s / 2, -s / 2, s, s);
            } else {
                ctx.fillStyle = m.filled ? '#04101c' : '#e8ecf1';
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

    /* ── Marquee: two identical sets, each wider than the screen ── */
    const mqTrack = $('.marquee-track');
    if (mqTrack) {
        const items = [...mqTrack.children];
        const fill = () => {
            const set = document.createElement('div');
            set.className = 'marquee-set';
            items.forEach(n => set.appendChild(n.cloneNode(true)));
            mqTrack.replaceChildren(set);
            const need = Math.max(innerWidth, screen.width || 0) * 1.1;
            while (set.scrollWidth < need && set.children.length < 400) items.forEach(n => set.appendChild(n.cloneNode(true)));
            const copy = set.cloneNode(true);
            copy.setAttribute('aria-hidden', 'true');
            mqTrack.appendChild(copy);
            mqTrack.style.animationDuration = Math.round(set.scrollWidth / 50) + 's';   // ~50px per second at any width
        };
        fill();
        let mqW = innerWidth;
        addEventListener('resize', () => { if (innerWidth > mqW * 1.05) { mqW = innerWidth; fill(); } });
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
        globalrisk: {
            name: "GlobalRisk", tag: "Personal Project", image: './assets/globalrisk.png',
            gallery: ['./assets/gallery/globalrisk-1.jpg', './assets/gallery/globalrisk-2.jpg'],
            link: 'https://globalrisk.site/',
            desc: "A real-time global risk monitor. Reported events — natural disasters, conflict, fires and weather alerts — are plotted as markers on an interactive 3D globe or flat map, with active tropical storms drawn along their track and forecast cone. Live flight and satellite layers sit alongside, and every country opens an intelligence panel with maritime port activity, energy disruptions and the latest news.",
            roleLabel: "What I built",
            role: "Designed and built it end to end as a personal project: the data feeds and how they come together, the globe and map layers, storm and orbit rendering, and the country intelligence panels. It runs as a live public site at globalrisk.site."
        },
        hppygtm: {
            name: "HPPY GTM", icon: 'HG', tag: "Worked Project",
            image: './assets/proj-hppygtm.png',
            gallery: ['./assets/gallery/hppygtm-1.jpg', './assets/gallery/hppygtm-2.jpg', './assets/gallery/hppygtm-3.jpg'],
            link: 'https://hppygtm.com/',
            desc: "A high-performance agency site built around Go-To-Market strategy and conversion. Designed to communicate the agency's GTM methodology clearly and drive qualified leads.",
            role: "Responsible for the full Webflow build — translating design mockups into a responsive, production-ready site. Handled layout, animations, CMS structure, and performance optimisation."
        },
        ethos: {
            name: "ethos", icon: 'ET', tag: "Worked Project",
            image: './assets/proj-heyethos.png',
            gallery: ['./assets/gallery/ethos-1.jpg', './assets/gallery/ethos-2.jpg', './assets/gallery/ethos-3.jpg'],
            link: 'https://heyethos.com/',
            desc: "A brand identity platform focused on positioning professionals and businesses for growth. Clean, editorial design with a strong emphasis on storytelling and service clarity.",
            role: "Developed the site in Webflow, implementing the visual identity system, responsive layouts, and interactive elements that bring the Ethos brand to life."
        },
        hydrogen: {
            name: "Edmonton Region Hydrogen Hub", icon: 'H2', tag: "Worked Project",
            image: './assets/proj-hyd.png',
            gallery: ['./assets/gallery/hydrogen-1.jpg', './assets/gallery/hydrogen-2.jpg', './assets/gallery/hydrogen-3.jpg'],
            link: 'https://hydrogen.ca/',
            desc: "A knowledge and convening platform for Canada's hydrogen sector, positioning the Edmonton region as the country's first hydrogen hub. It carries initiative pages, a knowledge hub of research, webinars and a TCO calculator, plus news, events and a partner directory.",
            role: "Built the front end in Webflow, translating the design into responsive page templates and CMS-driven collections for the knowledge hub, news, events and partner listings."
        },
        hppy: {
            name: "HPPY Hour Agency", icon: 'HA', tag: "Company Hub",
            image: './assets/proj-hppy.png',
            gallery: ['./assets/gallery/hppy-1.jpg', './assets/gallery/hppy-2.jpg'],
            link: 'https://hppy.agency/',
            desc: "The main agency hub for HPPY Hour — showcasing their creative services, team, and digital capabilities. Built to convert visitors into clients.",
            role: "Core developer on the agency's own site. Handled the Webflow build, component architecture, page transitions, and ongoing maintenance as the site evolves."
        },
        elsalvador: {
            name: "Elsalvador Beach Resort", tag: "Redesign",
            image: './assets/proj-elsalvador.png',
            gallery: ['./assets/gallery/elsalvador-1.jpg', './assets/gallery/elsalvador-2.jpg', './assets/gallery/elsalvador-3.jpg'],
            link: 'https://sys-kraken.github.io/el-salvador/',
            desc: "A redesign of a family beach resort's website in Danao City, Cebu. It covers 39 rooms, lagoon pools, day-use cottages, a restaurant, spa and function hall, with a room rates table guests can read at a glance.",
            role: "Designed and built the whole site: page templates for rooms, facilities, day use, events and the restaurant, generated from one data file by a small static site generator, and published on GitHub Pages."
        },
        cebubeach: {
            name: "The Beach House", tag: "Redesign",
            image: './assets/proj-cebubeach.png',
            gallery: ['./assets/gallery/cebubeach-1.jpg', './assets/gallery/cebubeach-2.jpg', './assets/gallery/cebubeach-3.jpg'],
            link: 'https://sys-kraken.github.io/cebubeach/',
            desc: "A redesign for three private beachfront houses for rent in Carmen, Cebu. The site compares the houses side by side and covers rates, food, activities, the staff and guest stories.",
            role: "Set the design direction and built every page: a warm, unhurried look taken from the houses themselves, a page per house, and a static site generator that keeps rates and details in one place."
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
    let gal = null;

    const chev = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    function buildGallery(media, srcs, name) {
        media.innerHTML = `
            <div class="gal-main">
                <img class="modal-media" alt="">
                <button type="button" class="gal-nav prev" aria-label="Previous image">${chev('M15 6l-6 6 6 6')}</button>
                <button type="button" class="gal-nav next" aria-label="Next image">${chev('M9 6l6 6-6 6')}</button>
            </div>
            <div class="gal-foot">
                <div class="gal-thumbs">${srcs.map((src, i) => `<button type="button" aria-label="Show image ${i + 1} of ${srcs.length}"><img src="${src}" alt="" loading="lazy"></button>`).join('')}</div>
                <span class="gal-count"></span>
            </div>`;
        const main = $('.gal-main img', media);
        const thumbs = $$('.gal-thumbs button', media);
        const count = $('.gal-count', media);
        let cur = -1;
        const show = i => {
            i = (i + srcs.length) % srcs.length;
            if (i === cur) return;
            const first = cur < 0;
            cur = i;
            const set = () => {
                main.src = srcs[i];
                main.alt = `${name}, screen ${i + 1} of ${srcs.length}`;
                main.classList.remove('is-swapping');
            };
            if (first || reduced) set();
            else { main.classList.add('is-swapping'); setTimeout(set, 180); }
            thumbs.forEach((t, k) => t.setAttribute('aria-current', k === i ? 'true' : 'false'));
            const strip = thumbs[i].parentElement;
            strip.scrollTo({ left: thumbs[i].offsetLeft - (strip.clientWidth - thumbs[i].offsetWidth) / 2 });
            count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(srcs.length).padStart(2, '0')}`;
        };
        thumbs.forEach((t, k) => t.addEventListener('click', () => show(k)));
        $('.gal-nav.prev', media).addEventListener('click', () => show(cur - 1));
        $('.gal-nav.next', media).addEventListener('click', () => show(cur + 1));
        show(0);
        gal = { step: n => show(cur + n) };
    }

    window.openModal = function (id) {
        const d = modalData[id];
        if (!d) return;
        lastFocus = document.activeElement;
        $('#modal-name').textContent = d.name;
        $('#modal-tag').textContent = d.tag;
        $('#modal-desc').textContent = d.desc;
        $('#modal-role').textContent = d.role;
        $('#modal-role-label').textContent = d.roleLabel || 'My Role';
        const link = $('#modal-link');
        link.hidden = !d.link;
        if (d.link) link.href = d.link;
        const media = $('#modal-right');
        media.innerHTML = '';
        gal = null;
        if (d.image && d.gallery) {
            buildGallery(media, [d.image, ...d.gallery], d.name);
        } else if (d.image) {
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
        if (gal && modal.classList.contains('open') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) gal.step(e.key === 'ArrowLeft' ? -1 : 1);
    });
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    $$('.work-link').forEach(a => a.addEventListener('click', e => e.stopPropagation()));
    $$('.work-card').forEach(c => {
        c.tabIndex = 0;
        c.setAttribute('role', 'button');
        c.addEventListener('keydown', e => { if (e.target !== c) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
    });

    /* ── Location map (Leaflet + Esri satellite, no API key) ── */
    (function () {
        const mapEl = document.getElementById('map');
        const section = document.getElementById('location');
        if (!mapEl || !section) return;

        const ORIGIN = [10.5199, 124.0272];
        const VIEW = [11.2, 123.6];
        let map = null;

        function build() {
            if (map || typeof window.L === 'undefined') return;
            const narrow = innerWidth < 640;
            map = L.map(mapEl, {
                center: VIEW, zoom: narrow ? 6 : 7,
                zoomControl: false, scrollWheelZoom: false,
                dragging: !L.Browser.mobile, tap: false,
                attributionControl: true
            });
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                maxZoom: 18, attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
            }).addTo(map);
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
                maxZoom: 18, className: 'map-labels'
            }).addTo(map);
            L.control.zoom({ position: 'bottomright' }).addTo(map);

            const reticle = L.divIcon({
                className: 'reticle-icon',
                html: '<span class="hud-reticle">' +
                    '<i class="r-ring r1"></i><i class="r-ring r2"></i><i class="r-ring r3"></i>' +
                    '<i class="r-ping"></i><i class="r-cross"></i><i class="r-dot"></i></span>',
                iconSize: [0, 0], iconAnchor: [0, 0]
            });
            L.marker(ORIGIN, { icon: reticle, interactive: false, keyboard: false }).addTo(map);

            // Wheel zoom only after a deliberate click, so the page keeps scrolling past it.
            map.once('click', () => map.scrollWheelZoom.enable());

            const zoomOut = document.getElementById('mc-zoom');
            const sync = () => { if (zoomOut) zoomOut.textContent = map.getZoom(); };
            map.on('zoomend', sync);
            sync();

            // Slow push-in onto Danao once the feed is on screen.
            if (!reduced) setTimeout(() => map.flyTo(ORIGIN, narrow ? 9 : 10, { duration: 3.2 }), 600);

            let rt;
            addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => map.invalidateSize(), 200); }, { passive: true });
        }

        const io = new IntersectionObserver(es => {
            if (!es.some(e => e.isIntersecting)) return;
            io.disconnect();
            build();
        }, { rootMargin: '200px 0px' });
        io.observe(section);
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
