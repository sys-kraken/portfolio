/* ═══════════════════════════════════════════════════════════
   Stack Lab — 3D server room.

   The 2D diagram's logic (network-lab.js) stays the source of
   truth; this draws it as a rack you can patch. Every stage is
   a rack unit, every link a patch cord. Click a cord to pull it.

   Franklin sits at the ops desk typing. When a link drops the
   NOC screen goes red; he leans in and runs a few checks, gets
   up, walks to the rack, kneels if the port is low, picks up the
   loose cord and plugs it back into the exact port. Hands are
   placed with two-bone IK; sitting, kneeling and walking are
   posed in code on top of his standing clip.
   ═══════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const svg = document.getElementById('net-svg');
    const stage = svg && svg.closest('.lab-stage');
    const labEl = svg && svg.closest('.lab');
    if (!stage || typeof window.THREE === 'undefined' || !THREE.GLTFLoader) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    let lab = null, started = false;

    (function boot() {
        lab = window.StackLab;
        if (!lab) { setTimeout(boot, 150); return; }
        const io = new IntersectionObserver(es => {
            if (started || !es.some(e => e.isIntersecting)) return;
            started = true;
            io.disconnect();
            init();
        }, { rootMargin: '400px 0px' });
        io.observe(stage);
    })();

    function init() {
        const V3 = THREE.Vector3;
        const UP = new V3(0, 1, 0);

        /* ── Renderer, camera, DOM ──────────────────────────── */
        const canvas = document.createElement('canvas');
        canvas.className = 'room-canvas';
        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        } catch (e) { return; }
        stage.appendChild(canvas);
        labEl.classList.add('is-3d');

        const hint = document.createElement('p');
        hint.className = 'room-hint';
        hint.textContent = fine ? 'Click a patch cord to pull it — Franklin will notice.' : 'Tap a cord to pull it';
        stage.appendChild(hint);

        // Keyboard / screen-reader route to every cord
        const keys = document.createElement('div');
        keys.className = 'rack-keys';
        keys.setAttribute('role', 'group');
        keys.setAttribute('aria-label', 'Patch cords');
        stage.appendChild(keys);

        const small = innerWidth < 760;
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.shadowMap.enabled = !small;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.setClearColor(0x05070a, 1);

        const scene = new THREE.Scene();
        scene.fog = new THREE.Fog(0x05070a, 6, 11);
        const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.05, 40);
        const camTarget = new V3(0.05, 0.95, -0.45);
        const camDir = new V3(0.28, 0.3, 1).normalize();

        /* ── Lights ─────────────────────────────────────────── */
        scene.add(new THREE.HemisphereLight(0x9cc4ff, 0x06080c, 0.32));
        const key = new THREE.DirectionalLight(0xdbe9ff, 0.95);
        key.position.set(2.2, 4.2, 3);
        key.target.position.set(0, 0, -0.5);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -2, near: 0.5, far: 12 });
        key.shadow.bias = -0.0005;
        scene.add(key, key.target);
        const lamp = new THREE.PointLight(0xffc98f, 0.9, 2.6, 2);   // desk lamp
        scene.add(lamp);
        const rackGlow = new THREE.PointLight(0x4da3ff, 0.8, 2.4, 2);
        rackGlow.position.set(-1, 1.2, 0.4);
        scene.add(rackGlow);

        const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.1 }, o));
        const box = (w, h, d, m, x, y, z, parent = scene) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
            mesh.position.set(x, y, z);
            mesh.castShadow = mesh.receiveShadow = true;
            parent.add(mesh);
            return mesh;
        };

        /* ── Room ───────────────────────────────────────────── */
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), mat(0x07090c, { roughness: 0.85, metalness: 0.2 }));
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        scene.add(floor);
        const grid = new THREE.GridHelper(12, 24, 0x1c3550, 0x0f1c2b);
        grid.position.y = 0.002;
        grid.material.transparent = true;
        grid.material.opacity = 0.5;
        scene.add(grid);
        const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), mat(0x070a0f, { roughness: 0.95 }));
        wall.position.set(0, 1.7, -1.42);
        wall.receiveShadow = true;
        scene.add(wall);
        for (let i = -5; i <= 5; i++) box(0.012, 3.4, 0.01, mat(0x101722), i * 0.9, 1.7, -1.41);

        /* ── Desk, chair, laptop, NOC screen ────────────────── */
        // The whole workstation is built facing +z, then turned so he faces
        // the viewer at three-quarters (rack to his left, NOC wall behind).
        const SEAT_H = -0.62;                                   // his heading at the desk
        const deskRig = new THREE.Group();
        deskRig.position.set(0.88, 0, -0.42);
        deskRig.rotation.y = SEAT_H;
        scene.add(deskRig);
        const DESK = { z: 0.5, w: 1.25, d: 0.58, h: 0.72 };
        const deskMat = mat(0x1a1410, { roughness: 0.6 });
        const steel = mat(0x0c0f14, { roughness: 0.4, metalness: 0.8 });
        box(DESK.w, 0.035, DESK.d, deskMat, 0, DESK.h - 0.017, DESK.z, deskRig);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) =>
            box(0.04, DESK.h - 0.035, 0.04, steel, sx * (DESK.w / 2 - 0.05), (DESK.h - 0.035) / 2, DESK.z + sz * (DESK.d / 2 - 0.05), deskRig));

        // Laptop: base + lid hinged at the far edge, screen facing him
        const LAP = { x: 0.03, z: 0.43 };
        const lapBody = mat(0x1d232c, { roughness: 0.35, metalness: 0.6 });
        box(0.34, 0.016, 0.23, lapBody, LAP.x, DESK.h + 0.008, LAP.z, deskRig);
        const termCanvas = document.createElement('canvas');
        termCanvas.width = 512; termCanvas.height = 320;
        const termTex = new THREE.CanvasTexture(termCanvas);
        termTex.encoding = THREE.sRGBEncoding;
        const lid = new THREE.Group();
        lid.position.set(LAP.x, DESK.h + 0.016, LAP.z + 0.115);
        lid.rotation.x = 0.32;
        deskRig.add(lid);
        box(0.34, 0.22, 0.01, lapBody, 0, 0.11, 0, lid);
        const termScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19), new THREE.MeshBasicMaterial({ map: termTex, toneMapped: false }));
        termScreen.position.set(0, 0.11, -0.0056);
        termScreen.rotation.y = Math.PI;
        lid.add(termScreen);
        // Soft screen glow on his face
        const screenGlow = new THREE.PointLight(0x7cc4ff, 0.5, 1.2, 2);
        screenGlow.position.set(LAP.x, DESK.h + 0.2, LAP.z - 0.05);
        deskRig.add(screenGlow);

        // Desk lamp + mug, for life
        box(0.12, 0.012, 0.12, steel, -0.5, DESK.h + 0.006, DESK.z + 0.14, deskRig);
        box(0.012, 0.42, 0.012, steel, -0.5, DESK.h + 0.21, DESK.z + 0.14, deskRig);
        box(0.16, 0.05, 0.1, mat(0x0c0f14, { emissive: 0xffc98f, emissiveIntensity: 0.25 }), -0.44, DESK.h + 0.43, DESK.z + 0.1, deskRig);
        const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 20), mat(0xe8ecf1, { roughness: 0.4 }));
        mug.position.set(0.44, DESK.h + 0.045, DESK.z - 0.02);
        mug.castShadow = true;
        deskRig.add(mug);
        const lampLocal = new THREE.Object3D();
        lampLocal.position.set(-0.44, DESK.h + 0.38, DESK.z + 0.1);
        deskRig.add(lampLocal);

        // Chair at the rig origin, back behind him
        const chair = new THREE.Group();
        deskRig.add(chair);
        const chairMat = mat(0x111821, { roughness: 0.55 });
        box(0.48, 0.06, 0.46, chairMat, 0, 0.42, 0, chair);   // seat top at 45cm
        box(0.46, 0.5, 0.05, chairMat, 0, 0.78, -0.25, chair);
        box(0.04, 0.39, 0.04, steel, 0, 0.2, 0, chair);
        for (let i = 0; i < 5; i++) {
            const a = i / 5 * Math.PI * 2;
            box(0.26, 0.025, 0.03, steel, Math.cos(a) * 0.13, 0.03, Math.sin(a) * 0.13, chair).rotation.y = -a;
        }

        deskRig.updateMatrixWorld(true);
        const toWorld = (x, y, z) => deskRig.localToWorld(new V3(x, y, z));
        const CHAIR = toWorld(0, 0, 0.02);                      // where his hips sit
        const CHAIR_OUT = toWorld(0, 0, -0.45);                 // push back and stand up behind the chair
        const KEYS = toWorld(LAP.x, DESK.h + 0.022, LAP.z - 0.05);
        const SCREEN = toWorld(LAP.x, DESK.h + 0.13, LAP.z + 0.1);   // where his eyes go
        lamp.position.copy(lampLocal.getWorldPosition(new V3()));

        // NOC wall screen (behind him, facing the viewer)
        const nocCanvas = document.createElement('canvas');
        nocCanvas.width = 1024; nocCanvas.height = 576;
        const nocTex = new THREE.CanvasTexture(nocCanvas);
        nocTex.encoding = THREE.sRGBEncoding;
        box(1.3, 0.76, 0.04, steel, 1.0, 1.55, -1.39);
        const noc = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.7), new THREE.MeshBasicMaterial({ map: nocTex, toneMapped: false }));
        noc.position.set(1.0, 1.55, -1.365);
        scene.add(noc);
        const nocGlow = new THREE.PointLight(0x4da3ff, 0.6, 2.2, 2);
        nocGlow.position.set(1.0, 1.55, -1.0);
        scene.add(nocGlow);

        /* ── Rack ───────────────────────────────────────────── */
        const RACK = { x: -1.02, front: -0.2, w: 0.66, uh: 0.1, gap: 0.014, top: 1.86 };
        const cab = new THREE.Group();
        scene.add(cab);
        const cabMat = mat(0x07090d, { roughness: 0.5, metalness: 0.6 });
        [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) =>
            box(0.04, 2.02, 0.04, cabMat, RACK.x + sx * (RACK.w / 2 + 0.03), 1.01, RACK.front - 0.4 + sz * 0.42, cab));
        box(RACK.w + 0.1, 0.04, 0.88, cabMat, RACK.x, 2.02, RACK.front - 0.4, cab);
        box(RACK.w + 0.1, 0.06, 0.88, cabMat, RACK.x, 0.03, RACK.front - 0.4, cab);
        box(0.02, 2.0, 0.84, mat(0x0a0e14, { roughness: 0.6 }), RACK.x - RACK.w / 2 - 0.05, 1.0, RACK.front - 0.4, cab);
        box(0.02, 2.0, 0.84, mat(0x0a0e14, { roughness: 0.6 }), RACK.x + RACK.w / 2 + 0.05, 1.0, RACK.front - 0.4, cab);

        let units = {}, cords = {}, rackGroup = null, cordMeshes = [];
        const unitBody = mat(0x1b2028, { roughness: 0.45, metalness: 0.55 });
        const socketMat = mat(0x030405, { roughness: 0.9 });

        function drawFace(u, up) {
            const c = u.canvas, g = c.getContext('2d');
            g.clearRect(0, 0, c.width, c.height);
            const grd = g.createLinearGradient(0, 0, 0, c.height);
            grd.addColorStop(0, '#2a3038'); grd.addColorStop(1, '#161a20');
            g.fillStyle = grd; g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = 'rgba(255,255,255,.07)';
            for (let i = 0; i < 5; i++) g.fillRect(c.width - 70, 14 + i * 13, 44, 4);
            g.fillStyle = '#e8eef7';
            g.font = '700 30px "Geist Mono", ui-monospace, monospace';
            g.fillText(u.dev.label, u.labelX, 40);
            g.fillStyle = '#7f8b9b';
            g.font = '18px "Geist Mono", ui-monospace, monospace';
            g.fillText(u.dev.sub, u.labelX, 66);
            g.fillStyle = up ? '#4da3ff' : '#ff6b6b';
            g.font = '700 15px "Geist Mono", ui-monospace, monospace';
            g.fillText(up ? 'ONLINE' : 'OFFLINE', u.labelX, 88);
            u.tex.needsUpdate = true;
        }

        function buildRack() {
            if (rackGroup) {
                rackGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); });
                scene.remove(rackGroup);
            }
            rackGroup = new THREE.Group();
            scene.add(rackGroup);
            units = {}; cords = {}; cordMeshes = [];
            const L = lab.layout;
            const n = L.devices.length;
            const uh = Math.min(RACK.uh, (1.62 - n * RACK.gap) / n);
            const used = {};
            L.cables.forEach(c => { used[c.a] = 'out'; used[c.b] = 'in'; });

            L.devices.forEach((d, i) => {
                const y = RACK.top - i * (uh + RACK.gap) - uh / 2;
                const zc = RACK.front - 0.25;
                box(RACK.w, uh, 0.5, unitBody, RACK.x, y, zc, rackGroup);
                const cv = document.createElement('canvas');
                cv.width = 1024; cv.height = Math.round(1024 * uh / RACK.w);
                const tex = new THREE.CanvasTexture(cv);
                tex.encoding = THREE.sRGBEncoding;
                tex.anisotropy = 4;
                const face = new THREE.Mesh(new THREE.PlaneGeometry(RACK.w, uh), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.3 }));
                face.position.set(RACK.x, y, RACK.front + 0.001);
                rackGroup.add(face);
                const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 12), new THREE.MeshBasicMaterial({ color: 0x22c55e, toneMapped: false }));
                led.position.set(RACK.x - RACK.w / 2 + 0.025, y + uh * 0.22, RACK.front + 0.006);
                rackGroup.add(led);

                // Ports: inputs on the left, outputs on the right of each faceplate
                const ports = {};
                const ins = Object.keys(L.ports).filter(p => L.ports[p].dev === d.id && used[p] === 'in');
                const outs = Object.keys(L.ports).filter(p => L.ports[p].dev === d.id && used[p] === 'out');
                ins.forEach((p, k) => { ports[p] = new V3(RACK.x - RACK.w / 2 + 0.06 + k * 0.034, y - uh * 0.12, RACK.front + 0.004); });
                outs.forEach((p, k) => { ports[p] = new V3(RACK.x + RACK.w / 2 - 0.1 - k * 0.034, y - uh * 0.12, RACK.front + 0.004); });
                Object.values(ports).forEach(pv => box(0.022, 0.018, 0.01, socketMat, pv.x, pv.y, pv.z - 0.002, rackGroup).castShadow = false);
                const labelX = Math.round((0.06 + Math.max(1, ins.length) * 0.034 + 0.02) / RACK.w * 1024);
                units[d.id] = { dev: d, y, led, canvas: cv, tex, ports, labelX, up: true };
            });

            L.cables.forEach((c, i) => {
                const color = new THREE.Color(c.color);
                const m = new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity: 0.08 });
                const tube = new THREE.Mesh(new THREE.BufferGeometry(), m);
                tube.castShadow = true;
                const plugA = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.036), m);
                const plugB = plugA.clone();
                rackGroup.add(tube, plugA, plugB);
                // A fatter invisible sleeve, so the cord is easy to hover and click
                const hit = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
                rackGroup.add(hit);
                const cord = { c, i, tube, hit, plugA, plugB, m, carry: null, hang: null };
                [hit, plugA, plugB].forEach(o => { o.userData.cord = c.id; cordMeshes.push(o); });
                cords[c.id] = cord;
            });

            fontsReady.then(() => refresh(true));
            buildKeys();
        }

        const portOf = id => { for (const k in units) if (units[k].ports[id]) return units[k].ports[id]; return null; };

        // Patch-cord geometry: out of the port, loop forward, into the far port (or hang loose)
        function cordCurve(cord) {
            const A = portOf(cord.c.a), B = portOf(cord.c.b);
            if (!A || !B) return null;
            const lift = 0.07 + (cord.i % 4) * 0.025;
            const pts = [A.clone(), A.clone().add(new V3(0, -0.01, 0.05))];
            let end;
            if (cord.carry) end = cord.carry.clone();
            else if (lab.isOut(cord.c.id)) {
                if (!cord.hang) cord.hang = new V3(A.x + 0.05 + (cord.i % 3) * 0.03, Math.max(0.04, A.y - 0.5), A.z + 0.16);
                end = cord.hang;
            } else end = B.clone();
            const mid = A.clone().lerp(end, 0.5);
            mid.z = Math.max(A.z, end.z) + lift + Math.abs(A.y - end.y) * 0.18;
            mid.y -= 0.04 + Math.abs(A.x - end.x) * 0.06;
            pts.push(mid);
            if (!cord.carry && !lab.isOut(cord.c.id)) pts.push(end.clone().add(new V3(0, -0.01, 0.05)));
            pts.push(end);
            return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
        }

        function updateCord(cord) {
            const curve = cordCurve(cord);
            if (!curve) return;
            cord.tube.geometry.dispose();
            cord.tube.geometry = new THREE.TubeGeometry(curve, 48, 0.0055, 8, false);
            cord.hit.geometry.dispose();
            cord.hit.geometry = new THREE.TubeGeometry(curve, 24, 0.028, 6, false);
            const place = (plug, t) => {
                const p = curve.getPointAt(t), tg = curve.getTangentAt(t);
                plug.position.copy(p);
                plug.quaternion.setFromUnitVectors(new V3(0, 0, 1), tg.clone().multiplyScalar(t < 0.5 ? -1 : 1).negate());
            };
            place(cord.plugA, 0.004);
            place(cord.plugB, 0.996);
        }

        function refresh(all) {
            const L = lab.layout;
            if (!L) return;
            const live = lastLive || new Set(L.devices.map(d => d.id));
            for (const id in units) {
                const up = live.has(id);
                if (all || up !== units[id].up) drawFace(units[id], up);
                units[id].up = up;
                units[id].led.material.color.set(up ? 0x22c55e : 0xff4d4d);
            }
            for (const id in cords) {
                const cord = cords[id];
                if (!lab.isOut(id)) cord.hang = null;
                updateCord(cord);
            }
            buildKeys();
            drawNoc();
        }

        function buildKeys() {
            const L = lab.layout;
            keys.innerHTML = '';
            L.cables.forEach(c => {
                const b = document.createElement('button');
                b.type = 'button';
                const out = lab.isOut(c.id);
                b.textContent = (out ? 'Plug in: ' : 'Unplug: ') + c.label;
                b.addEventListener('click', () => lab.toggle(c.id));
                keys.appendChild(b);
            });
        }

        /* ── Screens ────────────────────────────────────────── */
        const fontsReady = (document.fonts && document.fonts.ready) || Promise.resolve();
        const termLines = ['kraken@ops:~$ uptime', ' up 214 days, load 0.12', 'kraken@ops:~$ _'];
        let typingLine = null;

        function drawTerm() {
            const g = termCanvas.getContext('2d');
            g.fillStyle = '#05080c'; g.fillRect(0, 0, 512, 320);
            g.fillStyle = 'rgba(77,163,255,.12)'; g.fillRect(0, 0, 512, 26);
            g.fillStyle = '#7cc4ff'; g.font = '600 15px "Geist Mono", monospace';
            g.fillText('kraken@ops — ssh lab-gw', 12, 18);
            g.font = '16px "Geist Mono", monospace';
            const lines = termLines.slice(-12);
            lines.forEach((l, i) => {
                g.fillStyle = /fail|loss|down|timeout|\* \* \*/i.test(l) ? '#ff8f8f' : /ok|up|0% loss|green/i.test(l) && !/\$/.test(l) ? '#34d399' : '#b7c2cf';
                g.fillText(l, 12, 50 + i * 22);
            });
            termTex.needsUpdate = true;
        }

        let blink = 0;
        function drawNoc() {
            const g = nocCanvas.getContext('2d');
            const L = lab.layout;
            const live = lastLive || new Set(L.devices.map(d => d.id));
            const down = L.devices.filter(d => !live.has(d.id));
            const bad = down.length > 0;
            g.fillStyle = '#04070b'; g.fillRect(0, 0, 1024, 576);
            g.fillStyle = bad ? (blink % 2 ? '#3a0b10' : '#24070b') : '#06131f';
            g.fillRect(0, 0, 1024, 92);
            g.fillStyle = bad ? '#ff8f8f' : '#34d399';
            g.font = '700 40px "Geist Mono", monospace';
            g.fillText(bad ? '● INCIDENT — ' + down.length + ' STAGE' + (down.length > 1 ? 'S' : '') + ' DOWN' : '● ALL SYSTEMS OPERATIONAL', 32, 60);
            g.fillStyle = '#5a626d'; g.font = '20px "Geist Mono", monospace';
            g.fillText('NOC · ' + new Date().toLocaleTimeString('en-GB'), 780, 58);
            L.devices.forEach((d, i) => {
                const col = i % 2, row = (i / 2) | 0;
                const x = 32 + col * 490, y = 140 + row * 44;
                const up = live.has(d.id);
                g.fillStyle = up ? '#22c55e' : (blink % 2 ? '#ff4d4d' : '#7a1f24');
                g.beginPath(); g.arc(x + 8, y - 8, 8, 0, Math.PI * 2); g.fill();
                g.fillStyle = up ? '#cfd8e3' : '#ff8f8f';
                g.font = '24px "Geist Mono", monospace';
                g.fillText(d.label, x + 28, y);
                g.fillStyle = up ? '#4da3ff' : '#ff6b6b';
                g.fillText(up ? 'OK' : 'DOWN', x + 400, y);
            });
            nocTex.needsUpdate = true;
        }

        // Types a command onto the laptop and into the lab console, char by char
        async function type(cmd, out, my) {
            typingFast = true;
            termLines[termLines.length - 1] = 'kraken@ops:~$ ';
            for (const ch of cmd) {
                if (my !== token) return;
                termLines[termLines.length - 1] += ch;
                drawTerm();
                await wait(0.045 + Math.random() * 0.05);
            }
            lab.log('info', 'kraken@ops$ ' + cmd);
            if (shades) shades.say(cmd);
            await wait(0.35);
            (Array.isArray(out) ? out : [out]).forEach(o => { termLines.push(' ' + o); });
            if (shades && out) shades.say('> ' + (Array.isArray(out) ? out[0] : out));
            if (out) lab.log(/loss|down|timeout|\*/.test(out[0] || out) ? 'warn' : 'ok', (Array.isArray(out) ? out[0] : out));
            termLines.push('kraken@ops:~$ _');
            drawTerm();
            typingFast = false;
            await wait(0.5);
        }

        /* ── Avatar ─────────────────────────────────────────── */
        const loader = new THREE.GLTFLoader();
        const draco = new THREE.DRACOLoader();
        draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/');
        loader.setDRACOLoader(draco);

        const rig = new THREE.Group();
        scene.add(rig);
        let model, mixer, stance, B = {}, lensMesh = null, shades = null;
        const restore = {};
        // Hip heights for each posture (seat top 45cm + ~9cm to the hip joint)
        const sit = { standFwd: 0, standY: 0.95, sitY: 0.54, kneelY: 0.5 };
        const hipsTarget = new V3(), hipsW = new V3();
        let heading = SEAT_H, headingTarget = SEAT_H;     // at the desk, facing the viewer
        let seated = 1, seatedTarget = 1, kneel = 0, kneelTarget = 0, glide = false;
        let walking = null, phase = 0, ready = false;
        let typing = 1, typingTarget = 1, typingFast = false;
        const reach = { side: 'Right', w: 0, wt: 0, target: new V3() };   // the patching hand
        let lookAt = null;

        loader.load('assets/3d/avatar.glb', gltf => {
            model = gltf.scene;
            model.traverse(o => {
                if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; }
                if (o.isMesh && o.material && /glasses_1/.test(o.material.name)) lensMesh = o;
                if (o.isBone) B[o.name] = o;
            });
            const bb = new THREE.Box3().setFromObject(model);
            model.position.y = -bb.min.y;
            rig.add(model);
            if (lensMesh && window.TarsLens) shades = window.TarsLens(lensMesh);
            mixer = new THREE.AnimationMixer(model);
            stance = mixer.clipAction(gltf.animations[0]);

            start();
        });

        // Which way a pose faces: perpendicular to the hip line
        function poseHeading(action) {
            mixer.stopAllAction();
            action.reset().play();
            mixer.update(0);
            rig.rotation.y = 0;
            rig.updateMatrixWorld(true);
            const l = B.LeftUpLeg.getWorldPosition(new V3()), r = B.RightUpLeg.getWorldPosition(new V3());
            const fwd = new V3().crossVectors(UP, r.sub(l)).setY(0).normalize();
            return Math.atan2(fwd.x, fwd.z);
        }

        function start() {
            sit.standFwd = poseHeading(stance);
            const h = B.Hips.getWorldPosition(new V3());
            sit.standY = h.y;
            const thigh = B.LeftUpLeg.getWorldPosition(new V3()).distanceTo(B.LeftLeg.getWorldPosition(new V3()));
            sit.kneelY = thigh + 0.07;            // knee on the floor, thigh upright
            ready = true;
            hipsTarget.copy(CHAIR);
            drawTerm();
            canvas.classList.add('is-on');
        }

        /* ── Bone helpers (world-space, so local axes don't matter) ── */
        const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _a = new V3(), _b = new V3();
        function rotateWorld(bone, q) {
            bone.parent.getWorldQuaternion(_pq);
            const t = _pq.clone().invert().multiply(q).multiply(_pq);
            bone.quaternion.premultiply(t);
            bone.updateMatrixWorld(true);
        }
        function turn(bone, axis, angle) {
            if (!bone || !angle) return;
            rotateWorld(bone, _q.setFromAxisAngle(axis, angle));
        }
        function aim(bone, child, target) {
            bone.getWorldPosition(_a); child.getWorldPosition(_b);
            const v1 = _b.clone().sub(_a).normalize(), v2 = target.clone().sub(_a).normalize();
            rotateWorld(bone, new THREE.Quaternion().setFromUnitVectors(v1, v2));
        }
        // Two-bone IK: put the hand on `target`, elbow bending toward `pole`
        function ik(side, target, pole, w) {
            const arm = B[side + 'Arm'], fore = B[side + 'ForeArm'], hand = B[side + 'Hand'];
            const S = arm.getWorldPosition(new V3()), E = fore.getWorldPosition(new V3()), H = hand.getWorldPosition(new V3());
            const a = S.distanceTo(E), b = E.distanceTo(H);
            const T = H.clone().lerp(target, w);
            const toT = T.clone().sub(S);
            const d = Math.min(Math.max(toT.length(), 0.05), a + b - 0.002);
            const dir = toT.normalize();
            const cosA = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
            const p = pole.clone().sub(S);
            p.sub(dir.clone().multiplyScalar(p.dot(dir))).normalize();
            const Ed = S.clone().add(dir.clone().multiplyScalar(a * cosA)).add(p.multiplyScalar(a * Math.sqrt(1 - cosA * cosA)));
            aim(arm, fore, Ed);
            aim(fore, hand, S.clone().add(dir.multiplyScalar(d)));
        }

        /* ── Story ──────────────────────────────────────────── */
        let now = 0, token = 0, busy = false, lastUser = -99, lastLive = null, idleSince = 0;
        const timers = [];
        const wait = s => new Promise(r => timers.push({ t: now + s, r }));
        const fwdOf = h => new V3(Math.sin(h), 0, Math.cos(h));
        const rightOf = h => new V3(-Math.cos(h), 0, Math.sin(h));   // character's right hand side

        function walkTo(x, z, slide) {
            return new Promise(resolve => {
                walking = { x, z, resolve, slide: !!slide };
            });
        }
        // Behind the desk, so he never walks through it
        const AISLE = new V3(0.35, 0, -0.95);

        async function standUp(my) {
            typingTarget = 0;
            await wait(0.35);
            seatedTarget = 0;                 // rise while pushing the chair back
            await walkTo(CHAIR_OUT.x, CHAIR_OUT.z, true);
            if (my !== token) return;
        }

        async function sitDown(my) {
            if (hipsTarget.x < 0.2) await walkTo(AISLE.x, AISLE.z);
            if (my !== token) return;
            await walkTo(CHAIR_OUT.x, CHAIR_OUT.z);
            if (my !== token) return;
            headingTarget = SEAT_H;
            await wait(0.35);
            seatedTarget = 1;                 // lower onto the seat while pulling in
            await walkTo(CHAIR.x, CHAIR.z, true);
            if (my !== token) return;
            await wait(0.3);
            typingTarget = 1;
        }

        // Where to stand to work a port: in front of the rack, port by the right hand
        // Facing the rack (−z) his left hand is on −x: left-side ports get the left hand
        function standFor(port) {
            const left = port.x < RACK.x;
            reach.side = left ? 'Left' : 'Right';
            const x = port.x + (left ? 0.2 : -0.2);
            return { x: Math.min(RACK.x + 0.45, Math.max(RACK.x - 0.3, x)), z: RACK.front + (port.y < 0.9 ? 0.62 : 0.48) };
        }

        // Low ports: take a knee (the knee on the reaching side goes down)
        async function crouchFor(port, my, on) {
            if (port.y >= 0.9) return;
            kneelTarget = on ? 1 : 0;
            await wait(on ? 0.7 : 0.55);
        }

        async function reachTo(target, my, dur = 0.6) {
            reach.target.copy(target);
            reach.wt = 1;
            await wait(dur);
        }

        async function fixCord(id, my) {
            const cord = cords[id];
            if (!cord) return;
            const port = portOf(cord.c.b);
            const sp = standFor(port);
            lookAt = port.clone();
            if (hipsTarget.x > 0.2) await walkTo(AISLE.x, AISLE.z);
            if (my !== token) return;
            await walkTo(sp.x, sp.z);
            if (my !== token) return;
            headingTarget = Math.PI;
            await wait(0.3);
            await crouchFor(port, my, true);
            if (my !== token) return;
            // Pick up the loose end…
            const loose = (cord.hang || portOf(cord.c.a)).clone();
            lookAt = loose.clone();
            await reachTo(loose, my, 0.7);
            if (my !== token) return;
            cord.carry = new V3();
            carrying = cord;
            // …and seat it in the port
            lookAt = port.clone();
            await reachTo(port.clone().add(new V3(0, 0, 0.03)), my, 0.8);
            if (my !== token) return;
            await reachTo(port.clone(), my, 0.25);
            carrying = null;
            cord.carry = null;
            if (lab.isOut(id)) {
                lab.plug(id);
                lab.log('ok', 'kraken: reseated ' + cord.c.label + ' — click');
            }
            reach.wt = 0;
            await wait(0.4);
            await crouchFor(port, my, false);
            lookAt = new V3(port.x, port.y + 0.05, port.z);
            await wait(0.6);
            lookAt = null;
        }

        let carrying = null;

        const host = label => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

        async function respond(my) {
            busy = true;
            const out = lab.outCables();
            if (!out.length) { busy = false; return; }
            // Notice, lean in, investigate
            lookAt = new V3(RACK.x, 1.2, RACK.front);
            await wait(0.7);
            lookAt = null;
            const c0 = out[0];
            await type('ping -c 3 ' + host(c0.label), ['3 packets transmitted, 0 received, 100% packet loss'], my);
            if (my !== token) return;
            await type('show interface ' + host(c0.label), [c0.label + ' is down, line protocol is down (no carrier)'], my);
            if (my !== token) return;
            lab.log('warn', 'kraken: physical layer — heading to the rack');
            await standUp(my);
            if (my !== token) return;
            let next;
            while ((next = lab.outCables()[0])) {
                await fixCord(next.id, my);
                if (my !== token) return;
            }
            await sitDown(my);
            if (my !== token) return;
            await type('ping -c 3 ' + host(c0.label), ['3 packets transmitted, 3 received, 0% packet loss'], my);
            if (my !== token) return;
            lab.log('ok', 'kraken: all links green — incident closed');
            busy = false;
            idleSince = now;
        }

        async function drill(my) {
            busy = true;
            const live = lab.layout.cables.filter(c => !lab.isOut(c.id));
            const c = live[(Math.random() * live.length) | 0];
            if (!c) { busy = false; return; }
            await type('echo "failover drill: ' + host(c.label) + '"', ['failover drill: ' + host(c.label)], my);
            if (my !== token) return;
            await standUp(my);
            if (my !== token) return;
            const port = portOf(c.b);
            const sp = standFor(port);
            lookAt = port.clone();
            await walkTo(AISLE.x, AISLE.z);
            if (my !== token) return;
            await walkTo(sp.x, sp.z);
            if (my !== token) return;
            headingTarget = Math.PI;
            await crouchFor(port, my, true);
            if (my !== token) return;
            await reachTo(port.clone(), my, 0.7);
            if (my !== token) return;
            const cord = cords[c.id];
            cord.carry = new V3();
            carrying = cord;
            lab.unplug(c.id);
            lab.log('warn', 'kraken: failover drill — pulled ' + c.label);
            await reachTo(port.clone().add(new V3(0.08, -0.25, 0.2)), my, 0.6);
            carrying = null; cord.carry = null; cord.hang = null;
            reach.wt = 0;
            refresh();
            await crouchFor(port, my, false);
            await sitDown(my);
            if (my !== token) return;
            await wait(1.2);
            respond(my);
        }

        lab.on(e => {
            if (e.type === 'build') {
                token++;
                busy = false; walking = null; carrying = null;
                lastLive = null;
                buildRack();
                if (ready) {
                    seated = seatedTarget = 1; kneel = kneelTarget = 0; typing = typingTarget = 1; reach.w = reach.wt = 0;
                    heading = headingTarget = SEAT_H;
                    hipsTarget.copy(CHAIR);
                }
                return;
            }
            lastLive = e.live;
            refresh();
            if (e.source === 'user') { lastUser = now; idleSince = now; }
        });

        /* ── Pointer: pick a cord ───────────────────────────── */
        const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
        let hover = null;
        function pick(ev) {
            const r = canvas.getBoundingClientRect();
            ndc.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
            ray.setFromCamera(ndc, camera);
            const hit = ray.intersectObjects(cordMeshes, false)[0];
            return hit ? hit.object.userData.cord : null;
        }
        // Hover card: what the cord is, where it runs, and what dies without it
        const tip = document.createElement('div');
        tip.className = 'cord-tip';
        tip.setAttribute('aria-hidden', 'true');
        stage.appendChild(tip);

        const devName = id => { const d = lab.layout.devices.find(x => x.id === id); return d ? d.label : id; };
        function impact(c) {
            // Everything fed (directly or downstream) by the far end of this cord
            const L = lab.layout, hit = new Set([L.ports[c.b].dev]);
            let grew = true;
            while (grew) {
                grew = false;
                L.cables.forEach(k => {
                    if (hit.has(L.ports[k.a].dev) && !hit.has(L.ports[k.b].dev)) { hit.add(L.ports[k.b].dev); grew = true; }
                });
            }
            return [...hit].map(devName);
        }
        function showTip(id, ev) {
            const cord = cords[id];
            if (!cord) return;
            const c = cord.c, out = lab.isOut(id), L = lab.layout;
            const hit = impact(c);
            const color = '#' + new THREE.Color(c.color).getHexString();
            tip.innerHTML =
                '<div class="cord-tip-head"><i style="background:' + color + '"></i>' + c.label + '</div>' +
                '<div class="cord-tip-route">' + devName(L.ports[c.a].dev) + ' <span>→</span> ' + devName(L.ports[c.b].dev) + '</div>' +
                '<div class="cord-tip-state ' + (out ? 'is-out' : 'is-up') + '">' + (out ? '● Unplugged — link down' : '● Connected — link up') + '</div>' +
                '<div class="cord-tip-impact"><b>' + (out ? 'Offline now' : 'If pulled') + ':</b> ' + hit.join(', ') + '</div>' +
                '<div class="cord-tip-hint">' + (fine ? 'Click' : 'Tap') + ' to ' + (out ? 'plug it back in' : 'unplug') + '</div>';
            moveTip(ev);
            tip.classList.add('is-on');
        }
        function moveTip(ev) {
            const r = stage.getBoundingClientRect();
            let x = ev.clientX - r.left + 16, y = ev.clientY - r.top + 16;
            const w = tip.offsetWidth || 240, h = tip.offsetHeight || 120;
            if (x + w > r.width - 8) x = ev.clientX - r.left - w - 16;
            if (y + h > r.height - 8) y = ev.clientY - r.top - h - 16;
            tip.style.transform = 'translate(' + Math.max(8, x) + 'px,' + Math.max(8, y) + 'px)';
        }
        function hideTip() { tip.classList.remove('is-on'); }

        canvas.addEventListener('pointermove', ev => {
            const id = pick(ev);
            if (id === hover) { if (hover) moveTip(ev); return; }
            if (hover && cords[hover]) cords[hover].m.emissiveIntensity = 0.08;
            hover = id;
            if (hover && cords[hover]) cords[hover].m.emissiveIntensity = 0.6;
            canvas.style.cursor = hover ? 'pointer' : '';
            if (hover && fine) showTip(hover, ev); else hideTip();
        });
        canvas.addEventListener('pointerleave', () => {
            if (hover && cords[hover]) cords[hover].m.emissiveIntensity = 0.08;
            hover = null;
            hideTip();
        });
        canvas.addEventListener('click', ev => {
            const id = pick(ev);
            if (!id || (carrying && carrying.c.id === id)) return;
            lab.toggle(id);
            hint.classList.add('is-done');
            if (fine && hover === id) showTip(id, ev);
        });

        /* ── Layout ─────────────────────────────────────────── */
        let parX = 0, parY = 0, px = 0, py = 0;
        if (fine) canvas.addEventListener('pointermove', ev => {
            const r = canvas.getBoundingClientRect();
            parX = (ev.clientX - r.left) / r.width - 0.5;
            parY = (ev.clientY - r.top) / r.height - 0.5;
        });
        function size() {
            const w = stage.clientWidth;
            const narrow = w < 640;
            const h = Math.round(narrow ? w * 1.15 : Math.min(w * 0.56, 640));
            canvas.style.height = h + 'px';
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            // Fit the room: ~3.6m wide, ~2.3m tall around the target
            const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
            const dist = Math.max(1.25 / tanV, 1.85 / (tanV * camera.aspect));
            camera.userData.dist = dist;
            camera.updateProjectionMatrix();
        }
        size();
        addEventListener('resize', size);

        /* ── Frame loop ─────────────────────────────────────── */
        let visible = false;
        new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
        const clock = new THREE.Clock();
        let nocTick = 0;
        buildRack();
        drawNoc();

        (function tick() {
            requestAnimationFrame(tick);
            const dt = Math.min(clock.getDelta(), 0.05);
            if (!visible || document.hidden) return;
            now += dt;
            for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= now) timers.splice(i, 1)[0].r();

            // NOC clock + alarm blink
            nocTick += dt;
            if (nocTick > 0.5) { nocTick = 0; blink++; drawNoc(); }

            // Camera: fixed three-quarter view with a little parallax
            px += (parX - px) * 0.05; py += (parY - py) * 0.05;
            camera.position.copy(camTarget).add(camDir.clone().multiplyScalar(camera.userData.dist || 5)).add(new V3(px * 0.5, -py * 0.25, 0));
            camera.lookAt(camTarget);

            if (ready) {
                // React to visitors; drill when it's been quiet a while
                if (!reduced && !busy && lab.outCables().length && now - lastUser > 1.6 && !lab.dragging()) respond(++token);
                else if (!reduced && !busy && !lab.outCables().length && now - idleSince > 45) drill(++token);
                animate(dt);
            }
            renderer.render(scene, camera);
        })();

        function animate(dt) {
            // Walking: steer the hips target, face the direction of travel
            let gait = 0;
            if (walking) {
                const dx = walking.x - hipsTarget.x, dz = walking.z - hipsTarget.z;
                const d = Math.hypot(dx, dz), step = (walking.slide ? 0.55 : 1.15) * dt;
                if (d > 0.02 && !walking.slide) headingTarget = Math.atan2(dx, dz);
                if (d <= step) {
                    hipsTarget.x = walking.x; hipsTarget.z = walking.z;
                    const r = walking.resolve; walking = null; r();
                } else {
                    hipsTarget.x += dx / d * step; hipsTarget.z += dz / d * step;
                    if (!walking.slide) { phase += dt * 8.2; gait = 1; }
                }
            }

            // Turn smoothly (shortest way round)
            let dh = headingTarget - heading;
            dh = Math.atan2(Math.sin(dh), Math.cos(dh));
            heading += dh * Math.min(1, dt * 7);
            seated += (seatedTarget - seated) * Math.min(1, dt * 4);
            kneel += (kneelTarget - kneel) * Math.min(1, dt * 4);
            typing += (typingTarget - typing) * Math.min(1, dt * 5);

            if (shades) shades(dt);

            // Pose
            for (const n in restore) B[n].quaternion.copy(restore[n]);
            mixer.update(dt);
            for (const n in B) (restore[n] = restore[n] || new THREE.Quaternion()).copy(B[n].quaternion);

            // Rig orientation: compensate for the clip's built-in facing
            rig.rotation.y = heading - sit.standFwd;
            rig.updateMatrixWorld(true);

            const fwd = fwdOf(heading), right = rightOf(heading);
            const lat = new V3().crossVectors(UP, fwd).normalize();   // bend axis for this facing

            const ease = t => t * t * (3 - 2 * t);

            // Sitting: thighs level, knees at 90°, feet flat, back straight with a slight lean
            const sw = ease(seated);
            if (sw > 0.001) {
                turn(B.LeftUpLeg, lat, -1.52 * sw);
                turn(B.RightUpLeg, lat, -1.52 * sw);
                turn(B.LeftLeg, lat, 1.52 * sw);
                turn(B.RightLeg, lat, 1.52 * sw);
                turn(B.LeftUpLeg, UP, 0.08 * sw);        // knees a touch apart
                turn(B.RightUpLeg, UP, -0.08 * sw);
                turn(B.Spine, lat, (0.05 + 0.1 * typing) * sw);
            }

            // Kneeling: knee down on the reaching side, other foot planted, leaning in
            const kw = ease(kneel);
            if (kw > 0.001) {
                const down = reach.side, up = down === 'Right' ? 'Left' : 'Right';
                turn(B[up + 'UpLeg'], lat, -1.45 * kw);
                turn(B[up + 'Leg'], lat, 1.5 * kw);
                turn(B[down + 'UpLeg'], lat, 0.08 * kw);
                turn(B[down + 'Leg'], lat, 1.58 * kw);
                turn(B[down + 'Foot'], lat, -0.55 * kw);  // toes tucked under
                turn(B.Spine, lat, 0.3 * kw);
            }

            if (gait && sw < 0.1 && kw < 0.1) {
                const s = Math.sin(phase), c = Math.cos(phase);
                turn(B.LeftUpLeg, lat, -s * 0.4);
                turn(B.RightUpLeg, lat, s * 0.4);
                turn(B.LeftLeg, lat, 0.1 + Math.max(0, c) * 0.7);
                turn(B.RightLeg, lat, 0.1 + Math.max(0, -c) * 0.7);
                turn(B.LeftArm, lat, s * 0.22);
                turn(B.RightArm, lat, -s * 0.22);
                turn(B.Spine1, UP, s * 0.04);
            }

            // Head: glance at whatever matters right now
            const look = lookAt || (seated > 0.5 ? SCREEN : null);
            if (look && B.Head) {
                const head = B.Head.getWorldPosition(new V3());
                const to = look.clone().sub(head);
                const yaw = Math.atan2(to.x, to.z) - heading;
                const yawC = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(yaw), Math.cos(yaw))));
                const pitch = Math.max(-0.6, Math.min(0.5, Math.atan2(to.y, Math.hypot(to.x, to.z))));
                turn(B.Neck, UP, yawC * 0.4);
                turn(B.Head, UP, yawC * 0.5);
                turn(B.Head, lat, -pitch * 0.6);
            }

            // Hands: on the keys while typing, on the cord/port while patching
            if (typing > 0.02 && seated > 0.5) {
                const fast = typingFast ? 2.4 : 1;
                const jit = (k) => Math.max(0, Math.sin(now * 11 * fast + k)) * 0.008;
                const pole = side => B[side + 'Arm'].getWorldPosition(new V3()).add(new V3(0, -0.5, 0)).add(right.clone().multiplyScalar(side === 'Right' ? 0.25 : -0.25));
                ik('Left', KEYS.clone().add(right.clone().multiplyScalar(-0.075)).add(new V3(0, jit(0), 0)), pole('Left'), typing);
                ik('Right', KEYS.clone().add(right.clone().multiplyScalar(0.075)).add(new V3(0, jit(2.1), 0)), pole('Right'), typing);
            }
            reach.w += (reach.wt - reach.w) * Math.min(1, dt * 5);
            if (reach.w > 0.01) {
                const out = reach.side === 'Right' ? 0.3 : -0.3;
                const pole = B[reach.side + 'Arm'].getWorldPosition(new V3()).add(new V3(0, -0.45, 0)).add(right.clone().multiplyScalar(out));
                ik(reach.side, reach.target, pole, reach.w);
            }

            // Carried plug follows the right hand
            if (carrying) {
                B[reach.side + 'Hand'].getWorldPosition(carrying.carry);
                updateCord(carrying);
            }

            // Pin the hips: over the target, at the height of the current posture
            B.Hips.getWorldPosition(hipsW);
            const bob = gait ? Math.abs(Math.sin(phase)) * 0.018 : 0;
            const wantY = sit.standY + (sit.sitY - sit.standY) * sw + (sit.kneelY - sit.standY) * kw + bob;
            rig.position.x += hipsTarget.x - hipsW.x;
            rig.position.z += hipsTarget.z - hipsW.z;
            rig.position.y += wantY - hipsW.y;
        }
    }
})();
