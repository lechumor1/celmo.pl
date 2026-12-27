/* Karta do CERTO: kliknięcie kopiuje wartość, a okno może pływać nad programem. Dane przychodzą z Twojego Google po tajnym kluczu z linku. */
(() => {
const A = document.body.dataset.skrypt, k = location.hash.slice(1), K = document.getElementById('karta'), stan = document.getElementById('stan');
document.querySelectorAll('.koniec,.stopka,.dol').forEach(e => e.remove());
const el = (t, a = {}, ...d) => { const e = Object.assign(document.createElement(t), a); e.append(...d); return e };
if (!k) return void (stan.textContent = 'Otwórz tę stronę linkiem z e-maila o zgłoszeniu.');
if (!A) return void (stan.textContent = 'Brak adresu skryptu w _data/firma.yml.');
fetch(A + '?k=' + encodeURIComponent(k)).then(r => r.json()).then(d => { if (!d.ok) throw 0; rysuj(d) }).catch(() => { stan.textContent = 'Nie udało się wczytać danych. Sprawdź, czy link jest cały i czy zlecenie nie zostało usunięte.' });
async function kopiuj(b, okno) {
  const v = b.dataset.v; try { await okno.navigator.clipboard.writeText(v) } catch { const t = el('textarea', { value: v }); b.after(t); t.select(); okno.document.execCommand('copy'); t.remove() }
  K.querySelectorAll('.teraz').forEach(x => x.classList.remove('teraz')); b.classList.add('zrobione', 'teraz'); K.querySelector('#ost').textContent = 'W schowku: ' + v;
}
function rysuj(d) {
  document.title = 'Karta ' + d.nr;
  const nast = el('button', { className: 'guzik', textContent: 'Kopiuj następne' }), plyw = el('button', { className: 'guzik obrys', textContent: 'Trzymaj nad CERTO' }), ost = el('p', { id: 'ost', textContent: 'Kliknij wartość, potem wklej ją w CERTO (Ctrl+V).' });
  nast.onclick = e => { const w = [...K.querySelectorAll('.w')], i = w.findIndex(x => x.classList.contains('teraz')), b = w[i + 1]; if (!b) { ost.textContent = 'To była ostatnia wartość.'; return } kopiuj(b, e.view); b.scrollIntoView({ block: 'center' }) };
  K.replaceChildren(el('div', { className: 'pasek' }, el('h1', { textContent: d.nr + ' ' + d.tytul }), ost, el('div', { className: 'akcje' }, nast, plyw)), ...d.grupy.map(g => el('section', {}, el('h2', { textContent: g.tytul }), ...g.wiersze.map(w => { const b = el('button', { className: 'w' + (w.u ? ' uwaga' : ''), title: w.u || 'Kopiuj' }, el('span', { textContent: w.e }), el('b', { textContent: w.w + (w.j ? ' ' + w.j : '') })); b.dataset.v = w.w; if (w.u) b.append(el('small', { textContent: w.u })); b.onclick = e => kopiuj(b, e.view); return b }))));
  if (!('documentPictureInPicture' in window)) plyw.hidden = true;
  plyw.onclick = async () => { const o = await documentPictureInPicture.requestWindow({ width: 380, height: 640 }), dom = K.parentNode; document.querySelectorAll('link[rel=stylesheet]').forEach(l => o.document.head.append(l.cloneNode())); o.document.body.append(K); o.document.body.className = 'plywa'; plyw.hidden = true; o.addEventListener('pagehide', () => { dom.append(K); plyw.hidden = false }) };
}
})();
