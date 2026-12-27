/* Formularz CELMO: pytania warunkowe, zdjęcia (zamiana na JPG i zmniejszanie), wysyłka do skryptu w Google. */
(() => {
'use strict';
const $ = i => document.getElementById(i), form = $('form');
if (!form) return;
const ADRES = document.body.dataset.skrypt || '';
const FIRMA = JSON.parse($('firma').textContent), CENY = JSON.parse($('ceny').textContent);
const pola = [...form.querySelectorAll('.pole')], start = Date.now();
const el = (t, a = {}, ...d) => { const e = Object.assign(document.createElement(t), a); e.append(...d); return e };
const czekaj = ms => new Promise(r => setTimeout(r, ms));
const skrypty = {};
const doczytaj = n => skrypty[n] ??= new Promise((ok, zle) => { const s = el('script', { src: 'zasoby/' + n }); s.onload = ok; s.onerror = () => { delete skrypty[n]; zle(new Error('Brak biblioteki ' + n)) }; document.head.append(s) });

/* Uzupełnianie istniejącego zgłoszenia: adres #u=NUMER.KLUCZ.TYP */
const UZUP = (() => { const m = /^#u=([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(location.hash); return m ? { nr: m[1], klucz: m[2], typ: m[3] } : null })();

/* ---------- wartości i pytania warunkowe ---------- */
const wartosc = id => { const r = form.querySelector(`input[name="${id}"]:checked`); if (r) return r.value; const e = $(id); return e && 'value' in e ? e.value.trim() : '' };
const spelnia = g => g.split('||').some(x => x.split('&&').every(w => { const i = w.indexOf('='), id = w.slice(0, i).trim(), p = polePo[id]; return p && !p.hidden && w.slice(i + 1).split('|').includes(wartosc(id)) }));
const polePo = Object.fromEntries(pola.map(p => [p.dataset.id, p]));
function odswiez() {
  for (let i = 0; i < 4; i++) { let zm = false; for (const p of pola) if (p.dataset.gdy) { const h = !spelnia(p.dataset.gdy); if (h !== p.hidden) { p.hidden = h; zm = true } } if (!zm) break }
  for (const s of form.querySelectorAll('.krok[data-krok="3"] .sekcja')) {
    const w = [...s.querySelectorAll('.pole')].filter(p => !p.hidden), n = w.filter(p => wartosc(p.dataset.id) || (p.dataset.id === 'okna_wymiary' && czytajOkna().length)).length;
    s.querySelector('summary i').textContent = n ? n + ' z ' + w.length : '';
  }
  const typ = wartosc('typ'), c = CENY.cennik.find(x => x.nazwa === typ), r = celmoCena(CENY, { typ, m2: wartosc('powierzchnia'), dane: wartosc('dane') });
  $('bok-typ').textContent = typ; $('bok-cena').textContent = r ? (r.dokladna ? '' : 'od ') + r.kwota + ' zł' : 'wycena indywidualna';
  $('bok-cena').classList.toggle('slownie', !r); $('bok-opis').textContent = r?.dokladna ? (CENY.doplaty.some(x => x.wybor === wartosc('dane')) ? 'Kwota zawiera wybraną dopłatę.' : CENY.warunek) : c?.opis || '';
}

/* ---------- lista okien ---------- */
const STRONY = ['', 'północ', 'płn.-wschód', 'wschód', 'płd.-wschód', 'południe', 'płd.-zachód', 'zachód', 'płn.-zachód'];
const tabOkien = $('okna_wymiary'); let nrOkna = 0;
function dodajOkno(o = {}) {
  const n = ++nrOkna, wiersz = el('div', { className: 'okno' });
  const poleW = (k, et, mode) => el('label', {}, et, el('input', { id: `okno${n}-${k}`, value: o[k] || '', inputMode: mode, maxLength: 40 }));
  const sel = el('select', { id: `okno${n}-strona` }); STRONY.forEach(s => sel.append(el('option', { value: s, textContent: s || 'nie wiem' }))); sel.value = o.strona || '';
  const usun = el('button', { type: 'button', className: 'usun', textContent: 'Usuń' }); usun.setAttribute('aria-label', 'Usuń okno'); usun.onclick = () => { wiersz.remove(); zmiana() };
  wiersz.append(poleW('gdzie', 'Pomieszczenie', 'text'), poleW('szer', 'Szer. cm', 'decimal'), poleW('wys', 'Wys. cm', 'decimal'), poleW('szt', 'Sztuk', 'numeric'), el('label', {}, 'Strona świata', sel), usun);
  if (!o.szt) wiersz.querySelector(`#okno${n}-szt`).value = '1';
  tabOkien.append(wiersz); return wiersz;
}
const czytajOkna = () => [...tabOkien.children].map(w => { const g = k => w.querySelector(`[id$="-${k}"]`).value.trim(); return { gdzie: g('gdzie'), szer: g('szer'), wys: g('wys'), szt: g('szt'), strona: g('strona') } }).filter(o => o.szer || o.wys || o.gdzie);
$('okna_wymiary-dodaj').onclick = () => { dodajOkno().querySelector('input').focus(); zmiana() };

/* ---------- adres z Google Maps: podpowiedź, nigdy nie blokuje ---------- */
const ADR = ['ulica', 'kod', 'miejscowosc'].map($), mapa = el('div', { className: 'mapa pelne', hidden: true }); mapa.setAttribute('aria-live', 'polite'); $('miejscowosc').closest('.pole').after(mapa);
const upros = t => t.toLowerCase().replace(/^(ul|ulica|al|aleja|aleje|pl|plac|os|osiedle)\.?\s+/, '').replace(/[\s-]+/g, ' ').trim(); let zegarAdr, ostatniAdr = '', nrAdr = 0;
async function sprawdzAdres() {
  const [u, k, m] = ADR.map(p => p.value.trim()), q = [u, k, m].join('|'); if (!ADRES || UZUP || q === ostatniAdr) return; ostatniAdr = q; const n = ++nrAdr;
  if (!/\D{2}.*\d/.test(u) || !(m.length > 2 || /^\d\d-?\d{3}$/.test(k) || /,/.test(u))) { mapa.hidden = true; return }
  if (mapa.hidden) { mapa.replaceChildren(el('p', { textContent: 'Szukamy adresu w Google Maps…' })); mapa.hidden = false }
  let r; try { r = await wyslijDo({ akcja: 'adres', ulica: u, kod: k, miejscowosc: m }, 1) } catch { if (n === nrAdr) mapa.hidden = true; return }
  if (n !== nrAdr) return; // klient pisze dalej
  const bez = r.lokal ? u.slice(0, u.length - r.lokal.length).trim() : u, zgodny = w => w.dokladny && upros(w.ulica) === upros(bez) && upros(w.miejscowosc) === upros(m) && (!w.kod || w.kod.replace('-', '') === k.replace('-', ''));
  const zdj = r.mapa ? [el('img', { src: r.mapa, alt: 'Mapa z zaznaczonym adresem' })] : [];
  if (r.wyniki.some(zgodny)) return mapa.replaceChildren(el('p', { textContent: '✓ Adres zgadza się z Google Maps' }), ...zdj);
  if (!r.wyniki.length) return mapa.replaceChildren(el('p', { textContent: 'Google Maps nie znajduje tego adresu. Sprawdź numer i kod. Jeśli są dobre, zostaw je bez zmian.' }));
  mapa.replaceChildren(el('p', { textContent: 'Google Maps podpowiada:' }), el('div', { className: 'propozycje' }, ...r.wyniki.slice(0, 3).map(w => {
    const ul = w.ulica + (r.lokal ? (r.lokal[0] === '/' ? '' : ' ') + r.lokal : ''), b = el('button', { type: 'button', textContent: ul + ', ' + (w.kod ? w.kod + ' ' : '') + w.miejscowosc });
    b.onclick = () => { ADR[0].value = ul; if (w.kod) ADR[1].value = w.kod; ADR[2].value = w.miejscowosc; ostatniAdr = ADR.map(p => p.value.trim()).join('|'); nrAdr++; ADR.forEach(p => sprawdz(p.closest('.pole'))); mapa.replaceChildren(el('p', { textContent: '✓ Wpisano adres z Google Maps' }), ...zdj); zmiana() }; return b;
  })), ...zdj);
}
ADR.forEach(p => { p.addEventListener('input', () => { clearTimeout(zegarAdr); zegarAdr = setTimeout(sprawdzAdres, 900) }); p.addEventListener('change', () => { clearTimeout(zegarAdr); sprawdzAdres() }) });

/* ---------- pliki: wszystko, co jest obrazem, zamieniamy na JPG ---------- */
const pliki = []; // {kat, nazwa, blob, typ, rola, url, stan}
const LIMIT = { ile: 40, dokument: 12e6 };
const PO_CO = { rzut: [3000, .86, 3e6], budynek: [2400, .84, 2.2e6], inne: [2600, .84, 2.5e6] };
const rozszerzenie = n => (/\.([a-z0-9]+)$/i.exec(n)?.[1] || '').toLowerCase();
const naBlob = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
async function dekoduj(p) {
  const r = rozszerzenie(p.name);
  if (r === 'tif' || r === 'tiff' || p.type === 'image/tiff') {
    await doczytaj('utif.js'); const b = await p.arrayBuffer(), strony = UTIF.decode(b).slice(0, 10), out = [];
    for (const s of strony) { UTIF.decodeImage(b, s); if (!s.width) continue; const c = el('canvas', { width: s.width, height: s.height }); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(s)), s.width, s.height), 0, 0); out.push(c) }
    if (!out.length) throw new Error('pusty TIFF'); return out;
  }
  try { return [await createImageBitmap(p, { imageOrientation: 'from-image' })] } catch { }
  if (r === 'heic' || r === 'heif' || /hei[cf]/.test(p.type) || !p.type) { await doczytaj('heic-to.js'); return [await createImageBitmap(await HeicTo({ blob: p, type: 'image/jpeg', quality: .92 }))] }
  throw new Error('nieznany format');
}
async function naJpg(obraz, [maks, q, limit]) {
  let sk = Math.min(1, maks / Math.max(obraz.width, obraz.height)), b;
  for (let i = 0; i < 8; i++) {
    const c = el('canvas', { width: Math.max(1, Math.round(obraz.width * sk)), height: Math.max(1, Math.round(obraz.height * sk)) }), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(obraz, 0, 0, c.width, c.height);
    b = await naBlob(c, q); if (b.size <= limit) return b;
    if (q > .5) q -= .1; else sk *= .82;
  }
  return b;
}
async function przyjmij(kat, p) {
  const poz = { kat, nazwa: p.name || 'zdjecie.jpg', stan: 'praca' }; pliki.push(poz); rysujPliki(kat);
  try {
    const r = rozszerzenie(poz.nazwa), dokument = /^(pdf|docx?|odt|xlsx?|dwg|dxf)$/.test(r) || p.type === 'application/pdf';
    if (dokument) {
      if (p.size > LIMIT.dokument) throw new Error('Plik ma ponad 12 MB. Wyślij go mailem albo zmniejsz.');
      Object.assign(poz, { blob: p, typ: p.type || 'application/octet-stream', rola: 'oryginał', stan: 'ok' });
    } else {
      const obrazy = await dekoduj(p).catch(() => { throw new Error('Nie umiemy otworzyć tego pliku. Wyślij JPG, PNG, HEIC, TIFF lub PDF.') });
      for (const [i, o] of obrazy.entries()) {
        const cel = i ? { kat, nazwa: poz.nazwa } : poz, b = await naJpg(o, PO_CO[kat] || PO_CO.inne);
        Object.assign(cel, { blob: b, typ: 'image/jpeg', rola: 'oryginał', stan: 'ok', url: URL.createObjectURL(b), nazwa: poz.nazwa.replace(/\.[^.]*$/, '') + (i ? '-' + (i + 1) : '') + '.jpg' });
        if (i) pliki.push(cel);
        if (kat === 'budynek') cel.maly = await naJpg(o, [1200, .84, 98e3]); // rejestr i CERTO przyjmują zdjęcie budynku do 100 kB
        o.close?.();
      }
    }
  } catch (e) { poz.stan = 'blad'; poz.blad = e.message }
  rysujPliki(kat);
}
function rysujPliki(kat) {
  const ul = form.querySelector(`[data-lista="${kat}"]`); ul.replaceChildren(...pliki.filter(p => p.kat === kat).map(p => {
    const li = el('li', { className: p.stan });
    if (p.url) li.append(el('img', { src: p.url, alt: '' })); else li.append(el('span', { className: 'typ', textContent: p.stan === 'praca' ? '…' : rozszerzenie(p.nazwa).toUpperCase() || '?' }));
    li.append(el('span', { className: 'nazwa', textContent: p.nazwa }), el('small', { textContent: p.stan === 'praca' ? 'przygotowujemy' : p.stan === 'blad' ? p.blad : (p.blob.size / 1e6 < .1 ? '0,1' : (p.blob.size / 1e6).toFixed(1).replace('.', ',')) + ' MB' }));
    const u = el('button', { type: 'button', className: 'usun', textContent: 'Usuń' }); u.setAttribute('aria-label', 'Usuń ' + p.nazwa); u.onclick = () => { if (p.url) URL.revokeObjectURL(p.url); pliki.splice(pliki.indexOf(p), 1); rysujPliki(kat) };
    li.append(u); return li;
  }));
}
async function przyjmijWiele(kat, lista) {
  for (const p of lista) { if (pliki.length >= LIMIT.ile) { komunikat('Można dodać najwyżej ' + LIMIT.ile + ' plików.'); break } await przyjmij(kat, p) }
}
form.querySelectorAll('input[type=file]').forEach(i => i.addEventListener('change', () => { przyjmijWiele(i.dataset.kat, [...i.files]); i.value = '' }));
form.querySelectorAll('.r-pliki').forEach(d => {
  d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('nad') }); d.addEventListener('dragleave', () => d.classList.remove('nad'));
  d.addEventListener('drop', e => { e.preventDefault(); d.classList.remove('nad'); przyjmijWiele(d.dataset.id, [...e.dataTransfer.files]) });
});

/* ---------- sprawdzanie ---------- */
const ok = { powierzchnia: v => /^\d{1,5}([.,]\d+)?$/.test(v.replace(/\s/g, '')) && parseFloat(v.replace(',', '.')) > 0, kod: v => /^\d{2}-?\d{3}$/.test(v), telefon: v => v.replace(/\D/g, '').length >= 9, email: v => !v || /^\S+@\S+\.\S+$/.test(v) };
function sprawdz(p) {
  const id = p.dataset.id, v = wartosc(id), wym = 'wymagane' in p.dataset && !UZUP, dobrze = p.hidden || (v ? (ok[id] ? ok[id](v) : true) : !wym), i = $(id);
  let m = p.querySelector('.blad'); p.classList.toggle('zle', !dobrze); i?.setAttribute?.('aria-invalid', !dobrze);
  if (!dobrze && !m) { m = el('span', { className: 'blad', id: id + '-b', textContent: p.dataset.blad }); p.append(m) }
  if (dobrze) m?.remove(); return dobrze;
}
const komunikat = t => { $('komunikat').textContent = t || ''; $('komunikat').hidden = !t };

/* ---------- kroki ---------- */
let krok = 1; const KROKI = 3;
function pokazKrok(n, przewin = true) {
  krok = n; form.querySelectorAll('.krok').forEach(k => k.hidden = +k.dataset.krok !== n);
  document.querySelectorAll('#etapy button').forEach(b => { const t = +b.dataset.do === n; b.classList.toggle('teraz', t); t ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current') });
  $('wstecz').hidden = n === 1; $('dalej').hidden = n === KROKI; $('dalej').textContent = n === 1 ? 'Dalej: rzut i zdjęcia' : 'Dalej: dane techniczne'; komunikat('');
  if (przewin) $('etapy').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
function sprawdzKrok1() { const zle = pola.filter(p => !sprawdz(p)); if (!zle.length) return true; pokazKrok(+zle[0].closest('.krok').dataset.krok, false); ($(zle[0].dataset.id) || zle[0].querySelector('input'))?.focus(); komunikat(zle.length === 1 ? 'Popraw jedno zaznaczone pole.' : 'Popraw zaznaczone pola (' + zle.length + ').'); return false }
$('dalej').onclick = () => { if (krok === 1 && !sprawdzKrok1()) return; pokazKrok(krok + 1) };
$('wstecz').onclick = () => pokazKrok(krok - 1);
$('etapy').onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.do; if (n > 1 && krok === 1 && !sprawdzKrok1()) return; pokazKrok(n) };

/* ---------- szkic w przeglądarce klienta ---------- */
const KLUCZ = 'celmo-szkic'; let zegar;
function zmiana() { odswiez(); clearTimeout(zegar); if (!UZUP) zegar = setTimeout(() => { try { const d = {}; pola.forEach(p => { const v = wartosc(p.dataset.id); if (v && !p.classList.contains('r-pliki')) d[p.dataset.id] = v }); localStorage.setItem(KLUCZ, JSON.stringify({ d, okna: czytajOkna() })) } catch { } }, 400) }
form.addEventListener('input', e => { const p = e.target.closest('.pole'); if (p?.classList.contains('zle')) sprawdz(p); zmiana() }); form.addEventListener('change', zmiana);
function wczytajSzkic() { try { const s = JSON.parse(localStorage.getItem(KLUCZ) || 'null'); if (!s) return; for (const [id, v] of Object.entries(s.d)) { const r = [...form.querySelectorAll(`input[type=radio][name="${CSS.escape(id)}"]`)].find(x => x.value === v); if (r) r.checked = true; else if ($(id) && 'value' in $(id)) $(id).value = v } (s.okna || []).forEach(dodajOkno) } catch { } }
$('czysc').onclick = () => { try { localStorage.removeItem(KLUCZ) } catch { } form.reset(); tabOkien.replaceChildren(); pliki.splice(0).forEach(p => p.url && URL.revokeObjectURL(p.url)); form.querySelectorAll('.lista-plikow').forEach(u => u.replaceChildren()); pola.forEach(p => { p.classList.remove('zle'); p.querySelector('.blad')?.remove() }); odswiez(); pokazKrok(1) };

/* ---------- wysyłka ---------- */
function odpowiedzi() {
  return pola.filter(p => !p.hidden && !p.classList.contains('r-pliki') && !(UZUP && p.closest('.krok').dataset.krok === '1')).map(p => {
    const id = p.dataset.id, s = p.closest('.sekcja').dataset.tytul;
    if (id === 'okna_wymiary') { const o = czytajOkna(); return o.length ? { id, sekcja: s, etykieta: 'Wymiary okien', wartosc: o } : null }
    const v = wartosc(id); return v ? { id, sekcja: s, etykieta: p.dataset.etykieta, wartosc: v, jednostka: p.dataset.jednostka || '' } : null;
  }).filter(Boolean);
}
async function wyslijDo(o, proby = 3, wTle = false) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(ADRES, { method: 'POST', body: JSON.stringify(o), keepalive: wTle }), j = await r.json(); if (j.ok) return j; const e = new Error(j.blad || 'Serwer odrzucił zgłoszenie.'); e.koniec = !j.ponow; throw e }
    catch (e) { if (e.koniec || i >= proby - 1) throw e; await czekaj(1500 * (i + 1)) }
  }
}
const naBase64 = b => new Promise((ok, zle) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = zle; r.readAsDataURL(b) });
const postep = (p, t) => { $('pasek').value = p; $('postep-opis').textContent = t };
let lp = 0; // numer pliku w zgłoszeniu; ten sam numer przy powtórce nie zrobi duplikatu
async function dosylaj(nr, klucz, lista) {
  const zad = lista.flatMap(p => [[p, p.blob, 'oryginał'], ...(p.maly ? [[p, p.maly, 'do-rejestru']] : [])]), nieudane = []; let nast = 0, ile = 0;
  const opis = () => postep(12 + 82 * ile / zad.length, `Zgłoszenie ${nr} już do nas dotarło. Dosyłamy pliki: ${ile} z ${zad.length}. Nie zamykaj jeszcze strony.`);
  const tor = async () => { while (nast < zad.length) { const [p, b, rola] = zad[nast++], n = ++lp; opis(); try { await wyslijDo({ akcja: 'plik', nr, klucz, lp: n, kategoria: p.kat, nazwa: p.nazwa, typ: rola === 'do-rejestru' ? 'image/jpeg' : p.typ, rola, dane: await naBase64(b) }) } catch { if (!nieudane.includes(p)) nieudane.push(p) } ile++; opis() } };
  await Promise.all([tor(), tor(), tor(), tor()]); // cztery pliki naraz
  return nieudane;
}
form.addEventListener('submit', async e => {
  e.preventDefault(); komunikat('');
  if (pliki.some(p => p.stan === 'praca')) return komunikat('Jeszcze przygotowujemy zdjęcia. Spróbuj za chwilę.');
  if (!sprawdzKrok1()) return;
  const gotowe = pliki.filter(p => p.stan === 'ok'), odp = odpowiedzi();
  if (UZUP && !gotowe.length && !odp.length) return komunikat('Dodaj zdjęcie albo uzupełnij przynajmniej jedno pole.');
  if (!ADRES) return komunikat('Wysyłka ruszy, gdy strona zostanie połączona z kontem Google. Na razie zadzwoń: ' + FIRMA.telefon + '.');
  form.hidden = true; $('postep').hidden = false; $('postep').scrollIntoView({ block: 'center' }); postep(4, 'Zapisujemy dane');
  const pilnuj = ev => ev.preventDefault(); addEventListener('beforeunload', pilnuj);
  try {
    const s = await wyslijDo({ akcja: UZUP ? 'uzupelnij' : 'start', nr: UZUP?.nr, klucz: UZUP?.klucz, pola: odp, plikow: gotowe.length, www: $('www').value, czas: Date.now() - start, strona: location.origin + location.pathname, skad: window.celmoSkad?.() || '' });
    lp = s.lp || 0; const nieudane = await dosylaj(s.nr, s.klucz, gotowe); wyslijDo({ akcja: 'koniec', nr: s.nr, klucz: s.klucz, nieudane: nieudane.length }, 3, true).catch(() => { }); // klient nie musi na to czekać
    try { localStorage.removeItem(KLUCZ) } catch { } window.celmoRuch?.('zgloszenie'); sukces(s, nieudane, odp);
  } catch (err) { $('postep').hidden = true; form.hidden = false; komunikat((err.koniec ? err.message : 'Nie udało się połączyć z serwerem.') + ' Dane w formularzu zostały. Spróbuj ponownie albo zadzwoń: ' + FIRMA.telefon + '.') }
  finally { removeEventListener('beforeunload', pilnuj) }
});
async function sukces(s, nieudane, odp) {
  $('postep').hidden = true; $('bok').hidden = true; const w = $('wynik'), typ = UZUP?.typ || wartosc('typ').split(' ')[0].toLowerCase();
  const link = location.origin + location.pathname + `#u=${s.nr}.${s.klucz}.${typ.normalize('NFD').replace(/[^\w]/g, '') || 'x'}`;
  w.replaceChildren(el('h2', { textContent: UZUP ? 'Dziękujemy, dane dotarły' : 'Zgłoszenie dotarło' }), el('p', { textContent: UZUP ? `Dopisaliśmy je do zgłoszenia ${s.nr}.` : `Numer zgłoszenia: ${s.nr}. Oddzwonimy z ceną i terminem. Zapisz nasz numer, żeby rozpoznać połączenie: ${FIRMA.telefon}.` }));
  if (nieudane.length) { const b = el('button', { type: 'button', className: 'guzik', textContent: 'Wyślij je ponownie' }); b.onclick = async () => { w.hidden = true; $('postep').hidden = false; const n = await dosylaj(s.nr, s.klucz, nieudane); await wyslijDo({ akcja: 'koniec', nr: s.nr, klucz: s.klucz, nieudane: n.length }).catch(() => { }); sukces(s, n, odp) }; w.append(el('p', { className: 'blad', textContent: 'Nie doszły pliki: ' + nieudane.map(p => p.nazwa).join(', ') }), b) }
  if (!UZUP) {
    const box = el('div', { className: 'telefonem' }), opis = el('div', {}, el('h3', { textContent: 'Dodaj zdjęcia telefonem' }), el('p', { textContent: 'Zeskanuj kod telefonem albo zachowaj ten link. Możesz wracać do niego, żeby dosłać rzut, zdjęcia i dane.' }), el('a', { href: link, textContent: 'Otwórz stronę do uzupełnienia' }));
    try { await doczytaj('qr.js'); const q = qrcode(0, 'M'); q.addData(link); q.make(); box.append(el('div', { className: 'qr', innerHTML: q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) })) } catch { }
    box.append(opis); w.append(box);
  }
  w.hidden = false; w.focus(); w.scrollIntoView({ block: 'center' });
}
/* ---------- start ---------- */
if (UZUP) {
  $('naglowek').textContent = 'Uzupełnij zgłoszenie ' + UZUP.nr; $('podtytul').textContent = 'Dodaj brakujące zdjęcia, rzut lub dane. Dopiszemy je do Twojego zgłoszenia, niczego nie musisz podawać drugi raz.';
  const t = { mieszkanie: 'Mieszkanie', dom: 'Dom', lokal: 'Lokal usługowy', budynek: 'Budynek', garaz: 'Garaż' }[UZUP.typ]; const r = [...form.querySelectorAll('input[name=typ]')].find(x => x.value === t); if (r) r.checked = true;
  document.querySelector('#etapy li').hidden = true; $('wyslij').textContent = 'Wyślij uzupełnienie'; odswiez(); pokazKrok(2, false); $('wstecz').hidden = true;
} else {
  wczytajSzkic();
  const q = new URLSearchParams(location.search), t = q.get('typ') || { '#mieszkanie': 'Mieszkanie', '#dom': 'Dom', '#lokal': 'Lokal usługowy', '#budynek': 'Budynek' }[location.hash], r = t && [...form.querySelectorAll('input[name=typ]')].find(x => x.value === t);
  if (r) r.checked = true;
  if (q.get('m2')) $('powierzchnia').value = q.get('m2').slice(0, 9); const dop = CENY.doplaty.find(x => x.id === q.get('dane')); if (dop) $('dane').value = dop.wybor; else if (q.has('typ')) $('dane').selectedIndex = 0; // przyszedł z estymatora
  if (r) { ['typ', 'm2', 'dane'].forEach(k => q.delete(k)); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '')) } // po odświeżeniu liczy się wybór klienta, nie link
  odswiez(); pokazKrok(1, false);
}
form.addEventListener('focusin', () => window.celmoRuch?.('formularz'), { once: true });
})();
