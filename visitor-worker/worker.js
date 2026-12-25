// Two jobs, both ending in Telegram: POST /project delivers the portfolio's
// "Start a project" form, and POST / sends a visitor alert. The bot token and chat id live in
// Cloudflare secrets (TG_TOKEN, TG_CHAT) — they never ship to the browser.

const ALLOWED = [
  'https://sys-kraken.github.io',
  'http://localhost',
  'http://127.0.0.1',
];

const allowed = (origin) => ALLOWED.some((a) => origin === a || origin.startsWith(a + ':'));

const cors = (origin) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Vary': 'Origin',
});

function parseUA(ua) {
  let os = 'Unknown OS';
  if (/Windows NT 10/.test(ua)) os = 'Windows 10/11';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS ' + ((ua.match(/OS (\d+[_\d]*)/) || [])[1] || '').replace(/_/g, '.');
  else if (/Android/.test(ua)) os = 'Android ' + ((ua.match(/Android ([\d.]+)/) || [])[1] || '');
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/CrOS/.test(ua)) os = 'ChromeOS';
  else if (/Linux/.test(ua)) os = 'Linux';

  let browser = 'Unknown browser';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  else if (/Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';

  const device = /iPad|Tablet/.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/.test(ua) ? 'Phone' : 'Desktop';
  const bot = /bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua);
  return { os: os.trim(), browser, device, bot };
}

const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).slice(0, 300);

// The form trusts nothing from the browser: every field is trimmed, capped and escaped here too
const clean = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

async function project(request, env, origin) {
  const reply = (status, data) => Response.json(data, { status, headers: cors(origin) });

  let b;
  try { b = await request.json(); } catch {}
  if (!b || typeof b !== 'object') return reply(400, { ok: false, error: 'Bad request' });
  if (b.website2) return reply(200, { ok: true }); // hidden field: only bots fill it in

  const name = clean(b.name, 80), email = clean(b.email, 120), about = clean(b.about, 1200);
  if (!name || !about || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400, { ok: false, error: 'Missing name, email or message' });

  if (env.FORM_LIMIT) {
    const { success } = await env.FORM_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
    if (!success) return reply(429, { ok: false, error: 'Too many messages' });
  }

  const row = (label, value) => (value ? `<b>${label}:</b> ${value}` : null);
  const text = [
    '<b>NEW PROJECT</b>',
    row('Need', clean(b.need, 60)),
    row('Timeline', clean(b.timeline, 60)),
    row('Name', name),
    row('Email', email),
    row('Link', clean(b.link, 300)),
    '',
    about,
  ].filter((l) => l !== null).join('\n');

  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TG_CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    if (res.ok) return reply(200, { ok: true });
    console.error('Telegram said', res.status);
  } catch (err) {
    console.error('Telegram unreachable', err.message);
  }
  return reply(502, { ok: false, error: 'Not delivered' });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (!allowed(origin)) return new Response('Forbidden', { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors(origin) });
    if (new URL(request.url).pathname === '/project') return project(request, env, origin);

    let body = {};
    try { body = await request.json(); } catch {}

    const cf = request.cf || {};
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const ua = request.headers.get('User-Agent') || '';
    const u = parseUA(ua);
    if (u.bot) return new Response(null, { status: 204, headers: cors(origin) });

    // Client hints are more exact than the UA string where the browser offers them
    const os = body.platform ? `${body.platform} ${body.platformVersion || ''}`.trim() : u.os;
    const device = body.model ? `${u.device} (${body.model})` : u.device;
    const place = [cf.city, cf.region, cf.country].filter(Boolean).join(', ') || 'Unknown';
    const map = cf.latitude && cf.longitude ? `https://maps.google.com/?q=${cf.latitude},${cf.longitude}` : '';

    const when = new Date().toLocaleString('en-US', {
      timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short',
    });
    const row = (label, value) => (value ? `<b>${label}:</b> ${value}` : '');

    const utm = body.utm && typeof body.utm === 'object' ? body.utm : {};
    const UTM_LABELS = { source: 'Source', medium: 'Medium', campaign: 'Campaign', term: 'Term', content: 'Content', ref: 'Ref' };
    const campaign = Object.keys(UTM_LABELS).filter((k) => utm[k]).map((k) => row(UTM_LABELS[k], esc(utm[k])));

    const text = [
      '<b>PORTFOLIO VISIT</b>',
      `<i>${esc(when)} (PHT)</i>`,
      '',
      '<b>Network</b>',
      row('IP address', `<code>${esc(ip)}</code>`),
      row('ISP', `${esc(cf.asOrganization || 'Unknown')}${cf.asn ? ' (AS' + cf.asn + ')' : ''}`),
      row('Location', `${esc(place)}${cf.postalCode ? ' ' + esc(cf.postalCode) : ''}`),
      row('Timezone', esc(cf.timezone)),
      map ? `<a href="${map}">View approximate location</a>` : '',
      '',
      '<b>Device</b>',
      row('Operating system', esc(os)),
      row('Device', `${esc(device)}, ${esc(u.browser)}`),
      row('Screen', esc(body.screen)),
      row('Language', esc(body.lang)),
      '',
      '<b>Visit</b>',
      row('Page', esc(body.page || '/')),
      row('Referrer', esc(body.referrer || 'Direct')),
      ...(campaign.length ? ['', '<b>Campaign</b>', ...campaign] : []),
    ].filter((l, i, a) => l || (a[i - 1] && i < a.length - 1)).join('\n');

    await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TG_CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });

    return new Response(null, { status: 204, headers: cors(origin) });
  },
};
