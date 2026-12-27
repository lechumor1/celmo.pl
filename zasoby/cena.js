/* Cena z cennika (te same zasady ma skrypt Google). Zwraca {kwota, dokladna} albo null, gdy wycena jest indywidualna. */
window.celmoCena = (c, { typ, m2, dane }) => {
  const w = c.cennik.find(x => x.nazwa === typ), m = parseFloat(String(m2 ?? '').replace(/\s/g, '').replace(',', '.')), d = c.doplaty.find(x => x.wybor === dane || x.id === dane)?.cena || 0;
  if (!w) return null;
  if (w.progi.length && m > 0) return { kwota: (w.progi.find(p => p.do && m <= p.do) || w.progi.at(-1)).cena + d, dokladna: true };
  return w.od ? { kwota: w.od + d, dokladna: false } : null;
};
/* Zdanie o wybranej dopłacie albo pusty tekst */
window.celmoDoplata = (c, dane) => { const x = c.doplaty.find(x => x.wybor === dane || x.id === dane); return !x ? '' : x.odliczana ? `Konsultacja kosztuje ${x.odliczana} zł, ale odliczamy ją od ceny świadectwa.` : 'Kwota zawiera wybraną dopłatę.' };
/* Estymator na stronie z cenami */
(() => {
  const $ = i => document.getElementById(i), f = $('wycena'); if (!f) return;
  const C = JSON.parse($('ceny').textContent), zl = n => n.toLocaleString('pl-PL') + '\u00a0zł';
  const licz = () => {
    const typ = f.querySelector('input[name=w-typ]:checked').value, dane = f.querySelector('input[name=w-dane]:checked').value, t = $('w-m2').value.trim(), m = parseFloat(t.replace(/\s/g, '').replace(',', '.')), zle = t !== '' && !(m > 0 && m < 1e5);
    const progi = C.cennik.find(x => x.nazwa === typ).progi.length, r = window.celmoCena(C, { typ, m2: zle ? '' : t, dane });
    $('w-blad').hidden = !zle; $('w-m2').setAttribute('aria-invalid', zle);
    $('w-co').textContent = typ + (m > 0 && !zle ? ', ' + m.toLocaleString('pl-PL') + ' m²' : '');
    $('w-cena').textContent = r ? (r.dokladna ? '' : 'od ') + zl(r.kwota) : 'Wycena indywidualna'; $('w-cena').classList.toggle('slownie', !r);
    $('w-uwaga').textContent = !r ? 'Wyślij zgłoszenie, a oddzwonimy z ceną.' : progi && !r.dokladna ? 'Wpisz powierzchnię, a podamy dokładną kwotę.' : r.dokladna ? window.celmoDoplata(C, dane) || C.warunek : 'Dokładną cenę podamy po sprawdzeniu zgłoszenia.';
    const q = new URLSearchParams({ typ }); if (m > 0 && !zle) q.set('m2', t); if (dane) q.set('dane', dane); $('w-zamow').href = 'zamow?' + q; $('w-zamow').textContent = r?.dokladna ? 'Zamów w tej cenie' : r ? 'Zamów świadectwo' : 'Zapytaj o cenę';
  };
  f.addEventListener('input', licz); f.addEventListener('submit', e => { e.preventDefault(); $('w-zamow').focus() }); licz();
  f.addEventListener('input', () => window.celmoRuch?.('wycena'), { once: true });
})();
