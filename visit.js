// Pings the visitor-alert Worker once per browser session.
(() => {
  const ENDPOINT = 'https://portfolio-visitor.nzeus624.workers.dev';
  if (!ENDPOINT) return;
  try { if (sessionStorage.getItem('ft_seen')) return; sessionStorage.setItem('ft_seen', '1'); } catch (e) {}

  const send = (extra) => {
    const data = Object.assign({
      page: location.pathname + location.hash,
      referrer: document.referrer || '',
      screen: `${screen.width}×${screen.height} @${devicePixelRatio || 1}x`,
      lang: navigator.language || '',
    }, extra);
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      keepalive: true,
    }).catch(() => {});
  };

  // Chromium exposes exact OS version and phone model through client hints
  const hints = navigator.userAgentData && navigator.userAgentData.getHighEntropyValues;
  if (hints) {
    navigator.userAgentData.getHighEntropyValues(['platform', 'platformVersion', 'model'])
      .then((h) => {
        let ver = h.platformVersion || '';
        // Windows 11 reports platformVersion 13+
        if (h.platform === 'Windows') ver = parseInt(ver, 10) >= 13 ? '11' : '10';
        send({ platform: h.platform, platformVersion: ver, model: h.model || '' });
      })
      .catch(() => send({}));
  } else send({});
})();
