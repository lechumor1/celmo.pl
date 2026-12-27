/* Co tydzień GitHub szuka świeżych artykułów do tematów z _data/tematy.yml i zapisuje je w _data/aktualnosci.yml.
   Bierze tylko portale z listy, pomija powtórki i tytuły z zakazanymi słowami. Gdy nic nie znajdzie, zostawia poprzednie. */
const { chromium } = require('playwright-core'), yaml = require('js-yaml'), fs = require('fs');
const U = yaml.load(fs.readFileSync('_data/tematy.yml', 'utf8')), PLIK = '_data/aktualnosci.yml', stare = (fs.existsSync(PLIK) && yaml.load(fs.readFileSync(PLIK, 'utf8'))) || {};
const NEWS = process.env.NEWS || 'https://news.google.com', BING = process.env.BING || 'https://www.bing.com', TERAZ = Date.now(), DNI = 864e5;
const norm = s => String(s).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, ''), dzien = d => new Date(d).toISOString().slice(0, 10);
const html = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
const portal = a => { try { const h = new URL(a).hostname.replace(/^www\./, ''); return Object.keys(U.zrodla).sort((x, y) => y.length - x.length).find(d => h === d || h.endsWith('.' + d)) } catch { return null } };
const czysty = a => { try { const u = new URL(a);[...u.searchParams.keys()].forEach(k => /^(utm_|fbclid|gclid|ref$|src$|source$|oc$|ito$)/i.test(k) && u.searchParams.delete(k)); u.hash = ''; return /^https?:$/.test(u.protocol) ? u.href : '' } catch { return '' } };
const slowa = t => new Set(norm(t).split(/[^a-z0-9]+/).filter(w => w.length > 3).map(w => w.slice(0, 6))), podobne = (a, b) => { const x = slowa(a), y = slowa(b); let w = 0; x.forEach(s => y.has(s) && w++); return w / Math.max(1, Math.min(x.size, y.size)) > .6 };
const spij = ms => new Promise(r => setTimeout(r, process.env.SZYBKO ? 5 : ms));
const ma = (tytul, poczatek) => new RegExp('[^a-z0-9]' + norm(poczatek).replace(/[^a-z0-9 ]/g, '.')).test(' ' + norm(tytul)); // słowo w tytule zaczyna się tak
async function rss(adres, proba = 0) { const r = await fetch(adres, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36', 'accept-language': 'pl' } }); if ((r.status === 429 || r.status >= 500) && proba < 3) { await spij([12, 30, 60][proba] * 1000); return rss(adres, proba + 1) } if (!r.ok) throw new Error(r.status + ' ' + new URL(adres).host); const t = await r.text(), z = (x, n) => html((new RegExp('<' + n + '[^>]*>([\\s\\S]*?)</' + n + '>').exec(x) || [])[1] || ''); return (t.match(/<item>[\s\S]*?<\/item>/g) || []).map(x => ({ tytul: z(x, 'title'), link: z(x, 'link'), data: z(x, 'pubDate'), zr: (/<source url="(.*?)"/.exec(x) || [])[1] || '' })) }
async function szukaj(q, dni) {
  try { const w = await rss(`${NEWS}/rss/search?q=${encodeURIComponent((q.includes('(') ? q : '(' + q + ')') + ' when:' + dni + 'd')}&hl=pl&gl=PL&ceid=PL:pl`); if (w.length) return w.map(x => ({ ...x, tytul: x.tytul.replace(/\s+[-–|]\s+[^-–|]{2,40}$/, '') })) } catch (e) { console.log('Google News:', e.message) }
  return (await rss(`${BING}/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=pl&cc=PL`)).map(x => { const l = new URL(x.link).searchParams.get('url') || x.link; return { ...x, link: l, zr: l } });
}
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), s = await (await b.newContext({ locale: 'pl-PL' })).newPage();
  const cel = async l => { if (new URL(l).host !== new URL(NEWS).host) return czysty(l); for (let i = 0; i < 2; i++) try { await s.goto(l, { waitUntil: 'domcontentloaded', timeout: 30000 }); await s.waitForURL(u => !/(^|\.)google\.[a-z.]+$/.test(u.hostname) && u.host !== new URL(NEWS).host, { timeout: 20000, waitUntil: 'commit' }); return czysty(s.url()) } catch { } return '' };
  const uzyte = [], wynik = []; let nowych = 0;
  for (const t of U.tematy) {
    const pasuje = x => t.musi.some(m => ma(x.tytul, m)) && (!t.oraz || t.oraz.some(m => ma(x.tytul, m))) && !U.pomijaj.some(m => ma(x.tytul, m));
    const dawne = ((stare.tematy || []).find(x => x.id === t.id)?.lista || []).filter(x => TERAZ - new Date(x.data) < 180 * DNI && pasuje(x) && portal(x.adres)).map(x => ({ ...x, data: dzien(x.data) }));
    let kand = []; try { await spij(4000); kand = await szukaj(t.szukaj, t.dni || 75) } catch (e) { console.log(t.id, 'bez nowych:', e.message) }
    kand = kand.map(x => ({ tytul: x.tytul, link: x.link, d: portal(x.zr), t: Date.parse(x.data) })).filter(x => x.d && x.t && x.t < TERAZ + DNI && x.tytul.length > 20 && x.tytul.length < 160 && pasuje(x)).sort((a, c) => c.t - a.t);
    const lista = []; for (const naPortal of [1, 2]) for (const x of kand) { // najpierw po jednym artykule z portalu, potem najwyżej po dwa
      if (lista.length >= t.ile) break; if (x.zly || lista.filter(y => y.d === x.d).length >= naPortal || [...uzyte, ...lista].some(y => podobne(y.tytul, x.tytul))) continue; const bylo = dawne.find(y => podobne(y.tytul, x.tytul)); if (bylo) { lista.push({ ...bylo, d: x.d }); continue }
      const a = await cel(x.link); if (!a || portal(a) !== x.d || uzyte.some(y => y.adres === a)) { x.zly = true; console.log('pomijam', x.tytul.slice(0, 60)); continue } lista.push({ tytul: x.tytul, adres: a, zrodlo: U.zrodla[x.d], data: dzien(x.t), d: x.d }); nowych++;
    }
    for (const y of dawne) { if (lista.length >= t.ile) break; if (![...uzyte, ...lista].some(z => z.adres === y.adres || podobne(z.tytul, y.tytul))) lista.push(y) }
    const przypiete = (t.przypiete || []).map(x => ({ ...x, data: dzien(x.data) })); lista.sort((a, c) => c.data.localeCompare(a.data)); uzyte.push(...lista); wynik.push({ id: t.id, lista: [...przypiete, ...lista.map(({ tytul, adres, zrodlo, data }) => ({ tytul, adres, zrodlo, data }))].slice(0, t.ile + przypiete.length) }); console.log(t.id, lista.length, 'artykułów');
  }
  await b.close(); if (!wynik.some(x => x.lista.length)) throw new Error('Nie znaleziono żadnego artykułu, niczego nie zmieniam.');
  const q = JSON.stringify, wpis = x => `{tytul: ${q(x.tytul)}, adres: ${q(x.adres)}, zrodlo: ${q(x.zrodlo)}, data: ${x.data}}`, najnowsze = wynik.flatMap(x => x.lista).sort((a, c) => c.data.localeCompare(a.data)).slice(0, 5);
  fs.writeFileSync(PLIK, `# TEN PLIK PISZE AUTOMAT, co wtorek. Tematy, portale i własne artykuły ustawiasz w tematy.yml.\nstan_na: ${new Date(TERAZ).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Warsaw' })}\nnajnowsze:\n${najnowsze.map(x => '  - ' + wpis(x)).join('\n')}\ntematy:\n${wynik.map(t => `  - id: ${t.id}\n    lista:${t.lista.length ? '\n' + t.lista.map(x => '      - ' + wpis(x)).join('\n') : ' []'}`).join('\n')}\n`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `opis=${nowych} nowych artykułów\n`); console.log('nowych:', nowych);
})().catch(e => { console.error(String(e.message || e)); process.exit(1) });
