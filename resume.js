/* ═══════════════════════════════════════════════════════════
   Resume viewer — shared by every page.
   Links marked [data-resume] open the PDF in an in-page viewer;
   where browsers can't show PDFs inline (most phones) they fall
   through to a normal new-tab open.
   ═══════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const PDF = 'resume/FranklinTripole-Resume.pdf';
    const links = document.querySelectorAll('[data-resume]');
    if (!links.length) return;

    const inline = navigator.pdfViewerEnabled !== false && !matchMedia('(max-width: 860px), (pointer: coarse)').matches;

    let viewer, frame, lastFocus = null;

    function build() {
        viewer = document.createElement('div');
        viewer.className = 'resume-viewer';
        viewer.setAttribute('role', 'dialog');
        viewer.setAttribute('aria-modal', 'true');
        viewer.setAttribute('aria-label', 'Resume');
        viewer.innerHTML = `
            <div class="resume-box">
                <div class="resume-bar">
                    <span class="resume-title"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>FranklinTripole-Resume.pdf</span>
                    <a class="btn-pill" href="${PDF}" target="_blank" rel="noopener">Open in new tab <i aria-hidden="true">↗</i></a>
                    <a class="btn-pill solid" href="${PDF}" download="FranklinTripole-Resume.pdf">Download <i aria-hidden="true">↓</i></a>
                    <button class="resume-close" type="button" aria-label="Close resume">✕</button>
                </div>
                <iframe title="Franklin Tripole — resume" loading="lazy"></iframe>
            </div>`;
        document.body.appendChild(viewer);
        frame = viewer.querySelector('iframe');
        viewer.querySelector('.resume-close').addEventListener('click', close);
        viewer.addEventListener('click', e => { if (e.target === viewer) close(); });
    }

    function open() {
        if (!viewer) build();
        if (!frame.src) frame.src = PDF + '#view=FitH&toolbar=0';
        lastFocus = document.activeElement;
        viewer.classList.add('open');
        document.body.classList.add('modal-open');
        dispatchEvent(new CustomEvent('overlay:open'));
        viewer.querySelector('.resume-close').focus({ preventScroll: true });
    }

    function close() {
        if (!viewer || !viewer.classList.contains('open')) return;
        viewer.classList.remove('open');
        document.body.classList.remove('modal-open');
        dispatchEvent(new CustomEvent('overlay:close'));
        if (lastFocus) lastFocus.focus({ preventScroll: true });
    }

    links.forEach(a => a.addEventListener('click', e => {
        if (!inline || e.metaKey || e.ctrlKey || e.shiftKey) return;   // let the browser handle it
        e.preventDefault();
        // Leave a mobile menu if the link sat inside one
        const menuBtn = document.getElementById('burger');
        if (menuBtn && menuBtn.getAttribute('aria-expanded') === 'true') menuBtn.click();
        open();
    }));

    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
