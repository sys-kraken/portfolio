/* ═══════════════════════════════════════════════════════════
   TARS-style lens display for the avatar's sunglasses.
   Shared by the hero (site.js) and the Stack Lab (lab-room.js).

   TarsLens(lensMesh) → tick(dt); tick.say('line') pushes a line
   into the code feed ahead of the idle loop.
   The lens mesh ships without UVs, so its bind-pose shape is
   projected flat onto the face to map a canvas onto it.
   ═══════════════════════════════════════════════════════════ */
window.TarsLens = function (mesh) {
    'use strict';
    mesh.updateMatrixWorld(true);
    const pos = mesh.geometry.attributes.position, v = new THREE.Vector3();
    const pts = [];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        pts.push(v.x, v.y);
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
        uv[i * 2] = (pts[i * 2] - x0) / (x1 - x0 || 1);
        uv[i * 2 + 1] = (pts[i * 2 + 1] - y0) / (y1 - y0 || 1);
    }
    mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

    // Higher-res canvas, same pixel font → smaller text on the lens, still crisp
    const W = 300, H = Math.max(72, Math.round(W * (y1 - y0) / (x1 - x0 || 1)));
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    mesh.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, skinning: !!mesh.isSkinnedMesh });

    // TARS-style readout: code feed on one lens, settings dials on the other
    const half = W / 2, FS = 8, LH = 9;
    const FEED = [
        'deploy --edge --prod', '> build ok 1.2s', 'ping fw-lan', '> 0% loss 2ms',
        'docker ps -q | wc -l', '> 9 running', 'n8n run lead-route', '> sheet +1 row',
        'curl -I hydrogen.ca', '> HTTP/2 200', 'uptime', '> up 214 days', 'git push origin main',
        '> main -> main', 'webflow publish', '> live', 'wg show', '> peer ok', 'nginx -t', '> syntax ok'
    ];
    const dials = [['HUMOR', 75], ['HONESTY', 90], ['TRUST', 100], ['CPU', 23], ['NET', 61]];
    const lines = [];
    let feedI = 0, typed = '', acc = 0, step = 0;
    const queue = [];   // lines pushed in by the page (real commands) go first

    function frame() {
        // graphite panels with a hairline split between the lenses
        g.fillStyle = '#0b1016'; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,.035)';
        for (let y = 0; y < H; y += 2) g.fillRect(0, y, W, 1);   // scanlines
        g.font = '600 ' + FS + 'px "Geist Mono", ui-monospace, monospace';
        g.textBaseline = 'top';

        // Left lens: code feed
        const rows = Math.floor((H - 4) / LH);
        const shown = lines.slice(-(rows - 1)).concat([typed + (step % 2 ? '_' : ' ')]);
        shown.forEach((l, i) => {
            g.fillStyle = l.startsWith('>') ? '#8fa3b8' : '#eef6ff';
            g.fillText(l.slice(0, 24), 5, 4 + i * LH);
        });

        // Right lens: settings dials
        dials.forEach(([name, val], i) => {
            const y = 3 + i * LH;
            if (y + LH > H) return;
            g.fillStyle = '#eef6ff';
            g.fillText(name, half + 4, y);
            const bx = half + 46, bw = half - 52;
            g.fillStyle = 'rgba(238,246,255,.15)'; g.fillRect(bx, y + 2, bw, 4);
            g.fillStyle = '#eef6ff'; g.fillRect(bx, y + 2, bw * val / 100, 4);
        });
        tex.needsUpdate = true;
    }

    const tick = dt => {
        acc += dt;
        if (acc < 0.07) return;
        acc = 0;
        step++;
        const target = queue.length ? queue[0] : FEED[feedI % FEED.length];
        if (typed.length < target.length) typed += target[typed.length];
        else if (step % (queue.length ? 2 : 6) === 0) {
            lines.push(typed); typed = '';
            if (queue.length) queue.shift(); else feedI++;
            if (lines.length > 40) lines.shift();
        }
        // CPU and NET breathe; the personality settings stay put
        if (step % 5 === 0) {
            dials[3][1] = Math.max(8, Math.min(95, dials[3][1] + (Math.random() - 0.5) * 18));
            dials[4][1] = Math.max(15, Math.min(98, dials[4][1] + (Math.random() - 0.5) * 22));
        }
        frame();
    };
    tick.say = line => { queue.push(String(line).slice(0, 40)); if (queue.length > 8) queue.shift(); };
    return tick;
};
