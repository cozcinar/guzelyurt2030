// Hedef Güzelyurt 2030: offline support. The page comes from the network when there is one; pictures, fonts
// and the song are kept on the phone as they are used, and everything is saved once it is on the home screen.
const VERSION = '1c7be7af45';
const SHELL = 'shell-' + VERSION, MEDIA = 'media-9ad486aa66';
const CORE = ["./", "fonts.css", "manifest.webmanifest", "icons/icon-64.png", "icons/icon-192.png", "icons/icon-512.png", "img/kapak.jpg", "img/ubp_turuncu.png"];
const ALL = ["audio/emek_inanc_heyecan.mp3", "fonts.css", "fonts/barlow-condensed-latin-600-normal.woff2", "fonts/barlow-condensed-latin-700-normal.woff2", "fonts/barlow-condensed-latin-800-normal.woff2", "fonts/barlow-condensed-latin-ext-600-normal.woff2", "fonts/barlow-condensed-latin-ext-700-normal.woff2", "fonts/barlow-condensed-latin-ext-800-normal.woff2", "fonts/barlow-latin-400-italic.woff2", "fonts/barlow-latin-400-normal.woff2", "fonts/barlow-latin-500-normal.woff2", "fonts/barlow-latin-600-italic.woff2", "fonts/barlow-latin-600-normal.woff2", "fonts/barlow-latin-700-italic.woff2", "fonts/barlow-latin-700-normal.woff2", "fonts/barlow-latin-800-normal.woff2", "fonts/barlow-latin-ext-400-italic.woff2", "fonts/barlow-latin-ext-400-normal.woff2", "fonts/barlow-latin-ext-500-normal.woff2", "fonts/barlow-latin-ext-600-italic.woff2", "fonts/barlow-latin-ext-600-normal.woff2", "fonts/barlow-latin-ext-700-italic.woff2", "fonts/barlow-latin-ext-700-normal.woff2", "fonts/barlow-latin-ext-800-normal.woff2", "fonts/barlow-semi-condensed-latin-600-normal.woff2", "fonts/barlow-semi-condensed-latin-700-normal.woff2", "fonts/barlow-semi-condensed-latin-800-normal.woff2", "fonts/barlow-semi-condensed-latin-ext-600-normal.woff2", "fonts/barlow-semi-condensed-latin-ext-700-normal.woff2", "fonts/barlow-semi-condensed-latin-ext-800-normal.woff2", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-64.png", "img/aday_01.jpg", "img/aday_02.jpg", "img/aday_03.jpg", "img/aday_04.jpg", "img/aday_05.jpg", "img/aday_06.jpg", "img/aday_07.jpg", "img/aday_08.jpg", "img/aday_09.jpg", "img/aday_10.jpg", "img/aday_11.jpg", "img/aday_12.jpg", "img/aday_13.jpg", "img/aday_14.jpg", "img/arka_kapak.jpg", "img/d_01.jpg", "img/d_02.jpg", "img/d_03.jpg", "img/d_04.jpg", "img/d_05.jpg", "img/d_06.jpg", "img/d_07.jpg", "img/d_08.jpg", "img/i_atik.png", "img/i_dijital.png", "img/i_enerji.png", "img/i_insan.png", "img/i_kultur.png", "img/i_ortak.png", "img/i_su.png", "img/i_ulasim.png", "img/i_ureten.png", "img/i_yesil.png", "img/kapak.jpg", "img/meclis_mahmut.webp", "img/mektup_mahmut.webp", "img/sarki_kapak.jpg", "img/t_01.jpg", "img/t_02.jpg", "img/t_03.jpg", "img/t_04.jpg", "img/t_05.jpg", "img/t_06.jpg", "img/t_07.jpg", "img/t_08.jpg", "img/t_09.jpg", "img/t_10.jpg", "img/t_11.jpg", "img/t_12.jpg", "img/t_13.jpg", "img/t_14.jpg", "img/t_15.jpg", "img/t_16.jpg", "img/ubp_turuncu.png", "img/unal_ustel.jpg", "img/v_atik.jpg", "img/v_dijital.jpg", "img/v_enerji.jpg", "img/v_insan.jpg", "img/v_kultur.jpg", "img/v_ortak.jpg", "img/v_su.jpg", "img/v_ulasim.jpg", "img/v_ureten.jpg", "img/v_yesil.jpg", "manifest.webmanifest", "og.jpg"];
const ROOT = new URL('./', self.location).href;
const SONG = new URL('audio/emek_inanc_heyecan.mp3', ROOT).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE.map(u => new URL(u, ROOT).href))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => (k.startsWith('shell-') && k !== SHELL) || (k.startsWith('media-') && k !== MEDIA)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// the page sends what it has already downloaded (kept at no extra cost); an installed app asks for everything
self.addEventListener('message', e => {
  const d = e.data || {};
  const ok = u => typeof u === 'string' && u.startsWith(ROOT) && !u.includes('/video/') && !u.includes('?') && !/\.(mp3|pdf)$/.test(u);
  const urls = (d.keep || []).filter(ok);
  if (d.all) ALL.forEach(u => urls.push(new URL(u, ROOT).href));
  e.waitUntil(store(urls));
});
async function store(urls) {
  const c = await caches.open(MEDIA);
  for (const u of new Set(urls)) {
    if (await caches.match(u)) continue;
    try { const r = await fetch(u); if (r.ok && r.status === 200) await c.put(u, r); } catch (_) {}
  }
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(ROOT)) return;
  const u = new URL(r.url);
  if (u.pathname.includes('/video/')) return;                 // videos always stream from the network
  if (r.mode === 'navigate') return e.respondWith(page(r, u));
  if (u.pathname.endsWith('.mp3')) return e.respondWith(song(r));
  e.respondWith(asset(r));
});

async function page(r, u) {
  const here = u.origin + u.pathname, isRoot = here === ROOT || here === ROOT + 'index.html';
  try {
    const res = await fetch(r);
    if (isRoot && res.ok) { const cp = res.clone(); caches.open(SHELL).then(c => c.put(ROOT, cp)); }
    return res;
  } catch (_) {
    return (await caches.match(isRoot ? ROOT : r, {ignoreSearch: true})) || (await caches.match(ROOT)) || Response.error();
  }
}

async function asset(r) {
  const hit = await caches.match(r);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok && res.status === 200 && res.type === 'basic') { const cp = res.clone(); caches.open(MEDIA).then(c => c.put(r, cp)); }
  return res;
}

// the song, once saved, is served from the phone, including the byte ranges a media player asks for
async function song(r) {
  const hit = await caches.match(SONG);
  if (!hit) return fetch(r);
  const buf = await hit.arrayBuffer(), size = buf.byteLength;
  const head = {'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes'};
  const m = /bytes=(\d*)-(\d*)/.exec(r.headers.get('range') || '');
  if (!m) return new Response(buf, {status: 200, headers: Object.assign({'Content-Length': String(size)}, head)});
  const start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  const end = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
  return new Response(buf.slice(start, end + 1), {status: 206, statusText: 'Partial Content',
    headers: Object.assign({'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(end - start + 1)}, head)});
}
