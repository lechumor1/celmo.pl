/* Zapytanie od firmy (strona "Dla firm"). Trafia do tego samego skryptu Google co zwykłe zgłoszenie. */
(() => {
const $ = id => document.getElementById(id), form = $('form'), ADRES = document.body.dataset.skrypt, pola = [...form.querySelectorAll('.pole[data-id]')], pliki = [], start = Date.now();
const wartosc = id => { const r = form.querySelector(`input[type=radio][name="${id}"]:checked`); return r ? r.value : ($(id)?.value || '').trim() };
const odswiez = () => pola.forEach(p => { if (p.dataset.gdy) { const [k, v] = p.dataset.gdy.split('='); p.hidden = !v.split('|').includes(wartosc(k)) } });
const komunikat = t => { $('komunikat').textContent = t; $('komunikat').hidden = !t; if (t) $('komunikat').scrollIntoView({ block: 'center' }) };
function sprawdz(p) {
  const v = wartosc(p.dataset.id), id = p.dataset.id, zle = !p.hidden && 'wymagane' in p.dataset && (!v || (id === 'telefon' && v.replace(/\D/g, '').length < 9) || (id === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)));
  p.classList.toggle('zle', zle); let b = p.querySelector('.blad'); if (zle && !b) { b = document.createElement('span'); b.className = 'blad'; b.textContent = p.dataset.blad; p.append(b) } else if (!zle) b?.remove(); return !zle;
}
form.addEventListener('input', e => { const p = e.target.closest('.zle'); if (p) sprawdz(p) }); form.addEventListener('change', odswiez);

/* ---------- załączniki ---------- */
const DOBRE = /\.(pdf|docx?|odt|xlsx?|dwg|dxf|jpe?g|png|webp)$/i;
async function naJpg(f) { const b = await createImageBitmap(f), s = Math.min(1, 3000 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); return new Promise((ok, zle) => c.toBlob(q => q ? ok(q) : zle(new Error('zdjęcie')), 'image/jpeg', .86)) }
$('pliki').onchange = async () => {
  for (const f of [...$('pliki').files]) {
    const p = { nazwa: f.name, blob: f, blad: '' }; if (pliki.length >= 15) { komunikat('Możesz dodać najwyżej 15 plików. Resztę wyślesz po naszej odpowiedzi.'); break }
    if (!DOBRE.test(f.name)) p.blad = 'Tego formatu nie przyjmujemy. Zapisz plik jako PDF.';
    else if (/\.(png|webp)$/i.test(f.name) || (/\.jpe?g$/i.test(f.name) && f.size > 4e6)) try { p.blob = await naJpg(f); p.nazwa = f.name.replace(/\.\w+$/, '.jpg') } catch { p.blad = 'Nie udało się otworzyć zdjęcia.' }
    if (!p.blad && p.blob.size > 12e6) p.blad = 'Plik ma ponad 12 MB. Wklej link do niego w uwagach.'; pliki.push(p);
  }
  $('pliki').value = ''; rysuj();
};
function rysuj() { $('lista').replaceChildren(...pliki.map(p => { const li = document.createElement('li'), t = document.createElement('span'), n = document.createElement('span'), s = document.createElement('small'), b = document.createElement('button'); t.className = 'typ'; t.textContent = p.nazwa.split('.').pop().slice(0, 4).toUpperCase(); n.className = 'nazwa'; n.textContent = p.nazwa; s.textContent = p.blad || Math.max(.1, p.blob.size / 1e6).toFixed(1).replace('.', ',') + ' MB'; b.type = 'button'; b.className = 'usun'; b.textContent = 'Usuń'; b.onclick = () => { pliki.splice(pliki.indexOf(p), 1); rysuj() }; li.append(t, n, b, s); return li })) }

/* ---------- wysyłka ---------- */
async function wyslijDo(o, wTle = false) { for (let i = 0; ; i++) try { const j = await (await fetch(ADRES, { method: 'POST', body: JSON.stringify(o), keepalive: wTle })).json(); if (j.ok) return j; const e = new Error(j.blad); e.koniec = !j.ponow; throw e } catch (e) { if (e.koniec || i >= 2) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))) } }
const naBase64 = b => new Promise((ok, zle) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = zle; r.readAsDataURL(b) });
form.addEventListener('submit', async e => {
  e.preventDefault(); komunikat(''); const zle = pola.filter(p => !sprawdz(p)); if (zle.length) { komunikat(zle.length === 1 ? 'Popraw jedno zaznaczone pole.' : 'Popraw zaznaczone pola (' + zle.length + ').'); $(zle[0].dataset.id)?.focus(); return }
  if (!ADRES) return komunikat('Formularz jest chwilowo wyłączony. Zadzwoń: ' + form.dataset.telefon + '.');
  const odp = pola.filter(p => !p.hidden && wartosc(p.dataset.id)).map(p => ({ id: p.dataset.id, sekcja: p.closest('.sekcja').dataset.tytul, etykieta: p.dataset.etykieta, jednostka: p.dataset.jednostka || '', wartosc: (p.dataset.id === 'typ' ? 'Zapytanie: ' : '') + wartosc(p.dataset.id) }));
  const dobre = pliki.filter(p => !p.blad), postep = (n, t) => { $('pasek').value = n; $('postep-opis').textContent = t }, pilnuj = ev => ev.preventDefault(); form.hidden = true; $('postep').hidden = false; $('postep').scrollIntoView({ block: 'center' }); postep(5, 'Zapisujemy dane'); addEventListener('beforeunload', pilnuj);
  try {
    const s = await wyslijDo({ akcja: 'start', pola: odp, www: $('www').value, czas: Date.now() - start, strona: location.origin + location.pathname, skad: window.celmoSkad?.() || '' }), nieudane = []; let nast = 0, ile = 0;
    const tor = async () => { while (nast < dobre.length) { const n = nast++, p = dobre[n]; postep(15 + 80 * ile / dobre.length, `Zapytanie ${s.nr} już do nas dotarło. Dosyłamy pliki: ${ile} z ${dobre.length}.`); try { await wyslijDo({ akcja: 'plik', nr: s.nr, klucz: s.klucz, lp: n + 1, kategoria: 'inne', nazwa: p.nazwa, dane: await naBase64(p.blob) }) } catch { nieudane.push(p.nazwa) } ile++ } };
    await Promise.all([tor(), tor(), tor()]); wyslijDo({ akcja: 'koniec', nr: s.nr, klucz: s.klucz, nieudane: nieudane.length }, true).catch(() => { }); window.celmoRuch?.('zgloszenie');
    const h = document.createElement('h2'), a = document.createElement('p'); h.textContent = 'Zapytanie dotarło'; a.textContent = `Numer: ${s.nr}. Odpowiemy na adres ${wartosc('email')} albo oddzwonimy.`; $('wynik').replaceChildren(h, a);
    if (nieudane.length) { const b = document.createElement('p'); b.className = 'blad'; b.textContent = 'Nie doszły pliki: ' + nieudane.join(', ') + '. Wyślij je w odpowiedzi na nasz e-mail.'; $('wynik').append(b) }
    $('postep').hidden = true; $('wynik').hidden = false; $('wynik').focus(); $('wynik').scrollIntoView({ block: 'center' });
  } catch (err) { $('postep').hidden = true; form.hidden = false; komunikat((err.koniec && err.message || 'Nie udało się połączyć z serwerem.') + ' Dane w formularzu zostały. Spróbuj ponownie albo zadzwoń: ' + form.dataset.telefon + '.') }
  finally { removeEventListener('beforeunload', pilnuj) }
});
const dla = { deweloper: 'Deweloper lub wykonawca', gmina: 'Gmina lub instytucja publiczna', zarzadca: 'Wspólnota, spółdzielnia, zarządca' }[new URLSearchParams(location.search).get('dla')], r = dla && [...form.querySelectorAll('input[name=typ]')].find(x => x.value === dla); if (r) r.checked = true;
odswiez(); form.addEventListener('focusin', () => window.celmoRuch?.('formularz'), { once: true });
})();
