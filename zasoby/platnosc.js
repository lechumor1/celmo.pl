/* Strona płatności: klient wchodzi z linku od audytora (#NUMER.KLUCZ). Kwota i numer konta przychodzą ze skryptu Google. */
(() => {
'use strict';
const $ = i => document.getElementById(i), W = $('platnosc'), ADRES = document.body.dataset.skrypt || '';
const el = (t, a = {}, ...d) => { const e = Object.assign(document.createElement(t), a); e.append(...d); return e };
const TEL = document.querySelector('.gora .tel')?.textContent.trim() || '', m = /^#([\w-]+)\.(\w{20,})$/.exec(location.hash), zl = n => n.toLocaleString('pl-PL', { minimumFractionDigits: n % 1 ? 2 : 0 }) + '\u00a0zł';
const pytaj = async o => { const r = await fetch(ADRES, { method: 'POST', body: JSON.stringify({ ...o, nr: m[1], klucz: m[2] }) }); return r.json() };
const stan = t => { $('p-stan').textContent = t };
const blad = t => { W.hidden = true; stan(t + (TEL && !t.includes(TEL) ? ' Zadzwoń: ' + TEL + '.' : '')) };
/* Kod 2D do przelewów krajowych: NIP|PL|konto|kwota w groszach|odbiorca|tytuł||| */
const kodQr = (p, kwota) => { const t = [p.nip || '', 'PL', p.konto, String(Math.round(kwota * 100)).padStart(6, '0'), p.odbiorca.slice(0, 20), p.tytul.slice(0, 32), '', '', ''].join('|'); qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; const q = qrcode(0, 'L'); q.addData(t); q.make(); return el('div', { className: 'qr', role: 'img', ariaLabel: 'Kod QR do przelewu', innerHTML: q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) }) };
function wiersz(etykieta, pokaz, kopiuj = pokaz) {
  const b = el('button', { type: 'button', className: 'kopiuj', textContent: 'Kopiuj' }); b.setAttribute('aria-label', 'Kopiuj: ' + etykieta.toLowerCase());
  b.onclick = async () => { try { await navigator.clipboard.writeText(kopiuj) } catch { getSelection().selectAllChildren(b.previousElementSibling); document.execCommand('copy') } b.textContent = 'Skopiowano'; setTimeout(() => b.textContent = 'Kopiuj', 2000) };
  return el('div', {}, el('dt', { textContent: etykieta }), el('dd', {}, el('span', { textContent: pokaz }), b));
}
function pokaz(d) {
  if (d.oplacone) {
    $('p-tytul').textContent = 'Dziękujemy, zapłacone'; stan(`Zlecenie ${d.nr}, ${d.adres}.` + (d.kiedy ? ` Wpłata z ${d.kiedy}.` : '')); W.hidden = true; return;
  }
  stan(`Zlecenie ${d.nr}, ${d.adres}`); const kwota = zl(d.kwota), lewa = el('div', { className: 'sposoby' });
  if (d.online) {
    const b = el('button', { type: 'button', className: 'guzik', textContent: 'Zapłać ' + kwota }), info = el('p', { className: 'blad', hidden: true });
    b.onclick = async () => { b.disabled = true; b.textContent = 'Otwieramy płatność…'; try { const r = await pytaj({ akcja: 'zaplac' }); if (r.oplacone) return start(); if (!r.adres) throw new Error(r.blad); location.href = r.adres } catch (e) { info.textContent = 'Nie udało się otworzyć płatności. Spróbuj ponownie' + (d.przelew ? ' albo zrób przelew poniżej.' : '.'); info.hidden = false; b.disabled = false; b.textContent = 'Zapłać ' + kwota } };
    lewa.append(el('section', { className: 'sposob glowny' }, el('h2', { textContent: 'BLIK, karta lub szybki przelew' }), el('p', { textContent: 'Zapłacisz na bezpiecznej stronie Stripe i od razu dostaniesz potwierdzenie.' }), b, info));
  }
  if (d.blik) lewa.append(el('section', { className: 'sposob' }, el('h2', { textContent: 'BLIK na telefon' }), el('p', { textContent: 'W aplikacji banku wybierz przelew na telefon.' }), el('dl', {}, wiersz('Numer telefonu', d.blik, d.blik.replace(/[^\d+]/g, '')), wiersz('Kwota', kwota, String(d.kwota).replace('.', ',')), wiersz('Tytuł', 'Świadectwo ' + d.nr))));
  if (d.przelew) {
    const p = d.przelew, s = el('section', { className: 'sposob' }, el('h2', { textContent: 'Przelew z banku' }), el('div', { className: 'przelew' }, el('dl', {}, wiersz('Odbiorca', p.odbiorca), wiersz('Numer konta', p.konto.replace(/^(\d\d)/, '$1 ').replace(/(\d{4})(?=\d)/g, '$1 '), p.konto), wiersz('Kwota', kwota, String(d.kwota).replace('.', ',')), wiersz('Tytuł', p.tytul)), el('div', {}, kodQr(p, d.kwota), el('small', { textContent: 'Zeskanuj w aplikacji banku, a dane przelewu wpiszą się same.' }))));
    lewa.append(s);
  }
  W.replaceChildren(el('aside', { className: 'doplaty' }, el('p', { textContent: 'Do zapłaty' }), el('strong', { textContent: kwota }), el('p', { textContent: 'Świadectwo energetyczne' }), el('p', { textContent: d.adres }), el('hr'), el('p', { textContent: 'Masz pytanie?' }), el('a', { className: 'wielki', href: 'tel:' + TEL.replace(/\s/g, ''), textContent: TEL })), lewa); W.hidden = false;
}
async function start() {
  if (!m) return blad('Tę stronę otwiera się z linku, który wysyłamy po wykonaniu świadectwa.');
  if (!ADRES) return blad('Płatności jeszcze nie działają.');
  const poPowrocie = new URLSearchParams(location.search).get('wynik') === 'ok';
  try {
    let d; for (let i = 0; i < (poPowrocie ? 8 : 1); i++) { if (poPowrocie) stan('Potwierdzamy płatność…'); d = await pytaj({ akcja: 'platnosc' }); if (!d.ok || d.oplacone) break; if (poPowrocie) await new Promise(r => setTimeout(r, 2000)) }
    if (!d.ok) return blad(d.blad || 'Nie udało się wczytać płatności.');
    pokaz(d); if (poPowrocie) { history.replaceState(null, '', location.pathname + location.hash); if (!d.oplacone) stan('Bank jeszcze nie potwierdził płatności. Odśwież stronę za kilka minut, nie płać drugi raz.') }
  } catch { blad('Nie udało się połączyć. Odśwież stronę.') }
}
start();
})();
