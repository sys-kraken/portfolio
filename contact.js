/* ═══════════════════════════════════════════════════════════
   Contact page — nav, reveals, brief builder, terminal.
   ═══════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const EMAIL = 'tripolefranklin67@gmail.com';

    /* ── Text roll links ─────────────────────────────────── */
    $$('[data-roll]').forEach(a => {
        const t = a.textContent.trim();
        a.innerHTML = `<span class="roll" data-t="${t}">${t}</span>`;
    });

    /* ── Nav + mobile menu ───────────────────────────────── */
    const nav = $('#nav');
    const burger = $('#burger');
    const menu = $('#menu');
    let lastY = 0;
    addEventListener('scroll', () => {
        const y = scrollY;
        nav.classList.toggle('is-stuck', y > 30);
        nav.classList.toggle('is-hidden', y > lastY && y > 500 && !menu.classList.contains('is-open'));
        lastY = y;
    }, { passive: true });

    function setMenu(open) {
        burger.setAttribute('aria-expanded', String(open));
        menu.classList.toggle('is-open', open);
        menu.setAttribute('aria-hidden', String(!open));
        document.body.style.overflow = open ? 'hidden' : '';
    }
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    $$('.menu-link').forEach(l => l.addEventListener('click', () => setMenu(false)));
    matchMedia('(min-width: 861px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

    /* ── Reveals ─────────────────────────────────────────── */
    const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('is-in');
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('[data-reveal]').forEach((el, i) => {
        if (reduced) { el.classList.add('is-in'); return; }
        el.style.transitionDelay = (Math.min(i, 4) * 0.08) + 's';
        io.observe(el);
    });

    /* ── Local clock ─────────────────────────────────────── */
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hour12: false });
    const clock = $('#c-clock');
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 15000);

    /* ── Brief builder → mailto ──────────────────────────── */
    $$('.pick').forEach(group => {
        const multi = group.hasAttribute('data-multi');
        $$('button', group).forEach(b => {
            b.setAttribute('aria-pressed', 'false');
            b.addEventListener('click', () => {
                const on = b.getAttribute('aria-pressed') !== 'true';
                if (!multi) $$('button', group).forEach(x => x.setAttribute('aria-pressed', 'false'));
                b.setAttribute('aria-pressed', String(on));
            });
        });
    });

    const picked = name => $$(`.pick[data-name="${name}"] button[aria-pressed="true"]`).map(b => b.textContent.trim());

    $('#brief').addEventListener('submit', e => {
        e.preventDefault();
        const note = $('#brief-note');
        const need = picked('need');
        const timeline = picked('timeline')[0];
        const name = $('#b-name').value.trim();
        const company = $('#b-company').value.trim();
        const msg = $('#b-msg').value.trim();

        if (!need.length && !msg) {
            note.textContent = 'Pick at least one option or write a line about the project.';
            note.classList.add('is-warn');
            return;
        }
        note.classList.remove('is-warn');

        const subject = 'Project enquiry' + (need.length ? ' — ' + need.join(', ') : '') + (name ? ' from ' + name : '');
        const lines = [
            'Hi Franklin,',
            '',
            msg || "I'd like to talk about a project.",
            '',
            need.length ? 'What I need: ' + need.join(', ') : '',
            timeline ? 'Timeline: ' + timeline : '',
            company ? 'Company: ' + company : '',
            '',
            'Thanks,',
            name || ''
        ].filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i > 0));

        location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
        note.textContent = "Your mail app should open now. If it doesn't, email " + EMAIL + '.';
    });

    /* ── Copy email ──────────────────────────────────────── */
    $('#copy-mail').addEventListener('click', () => {
        const state = $('#copy-state');
        const done = ok => {
            state.textContent = ok ? 'copied ✓' : 'press ctrl+c';
            setTimeout(() => { state.textContent = 'click to copy'; }, 2200);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(() => done(true), () => done(false));
        else done(false);
    });

    /* ── Terminal ────────────────────────────────────────── */
    const history = $('#terminal-history');
    const inputRow = $('#input-row');
    const cmdInput = $('#cmd-input');
    const termBody = $('#term-body');
    const PROMPT = '<span class="prompt"><span class="path">PS</span> C:\\Users\\kraken&gt;</span>';

    const contactBlock = `
        <div class="dim" style="margin-bottom:8px">&gt; initiating communication protocol… <span class="term-acc">[OK]</span></div>
        <div class="term-grid">
            <span class="c-key">[Email]</span><span class="c-val"><a href="mailto:${EMAIL}">${EMAIL}</a></span>
            <span class="c-key">[GitHub]</span><span class="c-val"><a href="https://github.com/syskraken" target="_blank" rel="noopener">github.com/syskraken</a></span>
            <span class="c-key">[Location]</span><span class="c-val">Danao City, Philippines</span>
            <span class="c-key">[Status]</span><span class="c-val term-acc">Open to opportunities</span>
        </div>`;

    const commands = {
        help: `<span class="hl">Available commands:</span><br><br>
<span class="term-acc">whoami</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;— who's behind the keyboard<br>
<span class="term-acc">email</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;— get my email<br>
<span class="term-acc">github</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;— GitHub profile<br>
<span class="term-acc">location</span> &nbsp;&nbsp;&nbsp;&nbsp;— base of operations<br>
<span class="term-acc">status</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;— availability<br>
<span class="term-acc">stack</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;— primary tooling<br>
<span class="term-acc">ipconfig</span> &nbsp;&nbsp;&nbsp;&nbsp;— network configuration<br>
<span class="term-acc">ls</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;— list directory<br>
<span class="term-acc">clear</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;— clear the window<br>
<span class="term-acc">matrix</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;— ???<br>
<span class="term-acc">./get_contact_info.ps1</span> — full contact script`,
        whoami: `<span class="hl">kraken</span><br>Franklin Tripole<br>Web Developer — Danao City, Philippines`,
        email: `<a href="mailto:${EMAIL}">${EMAIL}</a>`,
        github: `<a href="https://github.com/syskraken" target="_blank" rel="noopener">github.com/syskraken</a>`,
        location: `<span class="hl">Danao City</span>, Central Visayas, Philippines`,
        status: `<span class="term-acc">●</span> <span class="hl">Open to work</span> — available for freelance and full-time roles.`,
        stack: `<span class="hl">Front end</span> &nbsp;JavaScript, HTML, CSS, Webflow, Framer<br>
<span class="hl">Back end</span> &nbsp;&nbsp;Node, Python, MySQL, Supabase, Firebase<br>
<span class="hl">Infra</span> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Linux, Docker, Nginx, n8n, WireGuard`,
        './get_contact_info.ps1': contactBlock,
        ipconfig: `Windows IP Configuration<br><br>
Ethernet adapter vEthernet (WSL):<br><br>
&nbsp;&nbsp;Connection-specific DNS Suffix . : bbrouter<br>
&nbsp;&nbsp;IPv4 Address. . . . . . . . . . : <span class="hl">192.168.1.77</span><br>
&nbsp;&nbsp;Subnet Mask . . . . . . . . . . : 255.255.255.0<br>
&nbsp;&nbsp;Default Gateway . . . . . . . . : 192.168.1.1`,
        ls: `Mode &nbsp;&nbsp;&nbsp;&nbsp;LastWriteTime &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Name<br>
<span class="dim">---- &nbsp;&nbsp;&nbsp;&nbsp;------------- &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;----</span><br>
d----- &nbsp;3/29/2026 03:44 AM &nbsp;All Safe Database<br>
d----- &nbsp;3/26/2026 11:20 PM &nbsp;captive-portal-redesign<br>
-a---- &nbsp;3/28/2026 08:00 AM &nbsp;<span class="term-acc">get_contact_info.ps1</span>`
    };

    const scrollBottom = () => { termBody.scrollTop = termBody.scrollHeight; };

    function printCmd(cmd) {
        const el = document.createElement('div');
        el.className = 'hist-cmd';
        el.innerHTML = PROMPT + '<span class="cmd-text"></span>';
        el.querySelector('.cmd-text').textContent = cmd;
        history.appendChild(el);
    }

    function printOutput(html) {
        const el = document.createElement('div');
        el.className = 'hist-output';
        el.innerHTML = html;
        history.appendChild(el);
        scrollBottom();
    }

    function printError(raw) {
        const el = document.createElement('div');
        el.className = 'hist-output term-err';
        const name = document.createElement('span');
        name.textContent = "'" + raw + "'";
        el.appendChild(name);
        el.append(' is not recognized as a cmdlet, function, script file, or operable program.');
        el.appendChild(document.createElement('br'));
        el.append("Check the spelling of the name, or type 'help' for available commands.");
        history.appendChild(el);
        scrollBottom();
    }

    function run(raw) {
        const cmd = raw.toLowerCase();
        printCmd(raw);
        if (cmd === '') { scrollBottom(); return; }
        if (cmd === 'clear' || cmd === 'cls') { history.innerHTML = ''; stopMatrix(); }
        else if (cmd === 'matrix') {
            startMatrix();
            printOutput(`<span class="matrix-msg">Wake up, kraken…<br>The Matrix has you.<br><span class="dim">(type 'clear' to escape)</span></span>`);
        }
        else if (commands[cmd]) printOutput(commands[cmd]);
        else printError(raw);
        scrollBottom();
    }

    termBody.addEventListener('click', () => { if (!inputRow.hidden) cmdInput.focus({ preventScroll: true }); });
    cmdInput.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        const raw = cmdInput.value.trim();
        cmdInput.value = '';
        run(raw);
    });
    $$('.term-chips button').forEach(b => b.addEventListener('click', () => {
        if (inputRow.hidden) return;
        run(b.dataset.cmd);
    }));

    /* Matrix easter egg, in the site accent */
    const mCanvas = $('#matrix-canvas');
    const mCtx = mCanvas.getContext('2d');
    let matrixRaf = null;

    function startMatrix() {
        mCanvas.width = innerWidth;
        mCanvas.height = innerHeight;
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$+-*/=%<>[]{}';
        const size = 14;
        const drops = Array(Math.floor(mCanvas.width / size)).fill(1);
        mCanvas.classList.add('active');
        function draw() {
            mCtx.fillStyle = 'rgba(0, 0, 0, 0.07)';
            mCtx.fillRect(0, 0, mCanvas.width, mCanvas.height);
            mCtx.fillStyle = '#4da3ff';
            mCtx.font = size + 'px "Geist Mono", monospace';
            drops.forEach((y, i) => {
                mCtx.fillText(chars[(Math.random() * chars.length) | 0], i * size, y * size);
                if (y * size > mCanvas.height && Math.random() > 0.975) drops[i] = 0;
                drops[i]++;
            });
            matrixRaf = requestAnimationFrame(draw);
        }
        if (matrixRaf) cancelAnimationFrame(matrixRaf);
        draw();
    }

    function stopMatrix() {
        if (matrixRaf) { cancelAnimationFrame(matrixRaf); matrixRaf = null; }
        mCanvas.classList.remove('active');
        mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
    }

    /* Boot: types the contact script once the terminal scrolls into view */
    const BOOT = './get_contact_info.ps1';
    function boot() {
        const line = document.createElement('div');
        line.className = 'hist-cmd';
        line.innerHTML = PROMPT + '<span class="cmd-text"></span><span class="cursor-blink"></span>';
        history.appendChild(line);
        const typer = line.querySelector('.cmd-text');
        let i = 0;
        (function typeChar() {
            if (i < BOOT.length) {
                typer.textContent += BOOT[i++];
                setTimeout(typeChar, reduced ? 0 : 45);
                return;
            }
            line.querySelector('.cursor-blink').remove();
            setTimeout(() => {
                printOutput(commands[BOOT]);
                inputRow.hidden = false;
                scrollBottom();
            }, 350);
        })();
    }
    const bootIO = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return;
        bootIO.disconnect();
        setTimeout(boot, 500);
    }, { threshold: 0.3 });
    bootIO.observe($('#terminal-window'));

    /* ── Visitor counter (counts once per browser, same as home) ── */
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
