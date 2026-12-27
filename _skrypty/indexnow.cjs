/* Zgłasza nowości do Binga i innych wyszukiwarek (protokół IndexNow). Google sam czyta mapę strony.
   Działa dopiero wtedy, gdy celmo.pl pokazuje nową stronę. Klucz jest jawny, tak wymaga protokół. */
const KLUCZ = '7ca045e27fb9cdac5c0478eee7638a19', STRONA = process.env.STRONA || 'https://celmo.pl', IN = process.env.INDEXNOW || 'https://api.indexnow.org/indexnow';
(async () => {
  const r = await fetch(`${STRONA}/${KLUCZ}.txt`).catch(() => null); if (!r || !r.ok || (await r.text()).trim() !== KLUCZ) return console.log('celmo.pl nie pokazuje jeszcze nowej strony, pomijam.');
  const mapa = await (await fetch(STRONA + '/sitemap.xml')).text(), od = new Date(Date.now() - 8 * 864e5).toISOString().slice(0, 10), nowe = [...mapa.matchAll(/<loc>(.*?)<\/loc><lastmod>(.*?)<\/lastmod>/g)].filter(x => x[2] >= od).map(x => x[1]);
  if (!nowe.length) return console.log('Brak nowości.'); const o = await fetch(IN, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(STRONA).host, key: KLUCZ, urlList: nowe }) }); console.log('IndexNow:', o.status, nowe.join(' '));
})().catch(e => console.log('IndexNow się nie udał:', e.message));
