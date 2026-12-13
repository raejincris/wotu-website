import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const agg = {};
for (const u of ['/', '/san-pham/tu-quan-ao/', '/noi-that-quy-nhon/', '/combo/', '/bao-gia/', '/san-pham/']) {
  await p.goto('http://localhost:4399' + u, { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => { const o = {}; for (const el of document.querySelectorAll('body *')) { if (!el.offsetParent || !el.childNodes.length) continue; if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)) continue; const cs = getComputedStyle(el); const s = Math.round(parseFloat(cs.fontSize)); const k = s + 'px'; const sel = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').filter((c) => !c.startsWith('astro') && !c.startsWith('data')).slice(0, 2).join('.') : ''); (o[k] ??= {}); o[k][sel] = (o[k][sel] || 0) + 1; } return o; });
  for (const [k, v] of Object.entries(r)) { agg[k] ??= {}; for (const [s, n] of Object.entries(v)) agg[k][s] = (agg[k][s] || 0) + n; }
}
for (const k of Object.keys(agg).sort((a, b) => parseInt(a) - parseInt(b))) console.log(k.padEnd(5), Object.entries(agg[k]).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([s, n]) => s + '×' + n).join('  '));
await b.close();
