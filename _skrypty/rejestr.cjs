/* Raz w miesiącu GitHub otwiera publiczny wykaz świadectw, filtruje numery audytora i zapisuje liczby w _data/rejestr.yml.
   Gdy rejestr nie odpowiada albo wynik wygląda podejrzanie, skrypt niczego nie zmienia i kończy się błędem. */
const { chromium } = require('playwright-core'), fs = require('fs');
const PLIK = '_data/rejestr.yml', stary = fs.readFileSync(PLIK, 'utf8'), WPIS = /^wpis:\s*"?(\d+)"?/m.exec(fs.readFileSync('_data/firma.yml', 'utf8'))[1];
const ADRES = process.env.REJESTR || 'https://rejestrcheb.mrit.gov.pl/wykaz-swiadectw-charakterystyki-energetycznej-budynkow', MOD = 'ZatwierdzoneSwiadectwoEnergetyczneWykaz', P = 'ox_bgk-sr_' + MOD + '__', FILTR = 'SCHE/' + WPIS + '/';
const spij = ms => new Promise(r => setTimeout(r, ms));
/* literówki i dzielnice wpisane w rejestrze jako miejscowość */
const POPRAWKI = { Miekinia: 'Miękinia', 'Muchobór Wielki': 'Wrocław', Grabiszyn: 'Wrocław' };
const nazwa = m => { m = m.replace(/\s+/g, ' ').replace(/\s*\(.*\)$/, '').trim(); if (m.length > 3 && (m === m.toUpperCase() || m === m.toLowerCase())) m = m.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/ (Nad|Pod|W|Na|I) /g, x => x.toLowerCase()); m = m.replace(/^(Wrocław|Kraków|Warszawa|Łódź|Poznań)-.+/, '$1'); return POPRAWKI[m] || m };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), s = await b.newPage({ locale: 'pl-PL', timezoneId: 'Europe/Warsaw' }); s.setDefaultTimeout(120000);
  const wiersze = async () => { try { return await s.evaluate(P => [...(document.getElementById(P + 'list')?.rows || [])].map(r => [2, 3, 5].map(i => r.cells[i]?.innerText.trim() || '')).filter(w => /^SCHE\//.test(w[0])), P) } catch { return [] } }; // podczas przeładowania strony: pusto
  const akcja = (a, arg = '') => s.evaluate(([m, a, arg]) => { openxava.executeAction('bgk-sr', m, '', false, a, arg) }, [MOD, a, arg]).catch(() => { });
  const czekaj = async (warunek, opis) => { for (let i = 0; i < 160; i++) { await spij(750); const w = await wiersze(); if (w.length && warunek(w)) return w } throw new Error('Rejestr nie odpowiedział: ' + opis) };
  await s.goto(ADRES, { waitUntil: 'domcontentloaded' }); await czekaj(() => true, 'otwarcie wykazu');
  await s.fill(`[name="${P}conditionValue___0"]`, FILTR); await akcja('List.filter'); let w = await czekaj(x => x.every(y => y[0].startsWith(FILTR)), 'filtr');
  if (w.length === 20) { await akcja('List.setPageRowCount', 'rowCount=100,collection='); w = await czekaj(x => x.length > 20, '100 wierszy na stronie') }
  const wszystkie = new Map();
  for (let n = 1; n < 60; n++) {
    w.forEach(x => wszystkie.set(x[0], x)); console.log('strona', n, 'razem', wszystkie.size);
    if (w.length < 100 || !await s.evaluate(i => !!document.getElementById(i), P + 'List___goNextPage')) break;
    const pierwszy = w[0][0]; await akcja('List.goNextPage'); w = await czekaj(x => x[0][0] !== pierwszy, 'strona ' + (n + 1));
  }
  await b.close();
  const dane = [...wszystkie.values()], bylo = +/^razem: (\d+)/m.exec(stary)[1]; if (dane.length < bylo - 3) throw new Error(`Wynik ${dane.length} jest mniejszy niż poprzedni ${bylo}, nie zapisuję.`);
  const teraz = new Date(), rok = new Date(teraz); rok.setFullYear(rok.getFullYear() - 1); const odKiedy = rok.toISOString().slice(0, 10), ile = {};
  dane.forEach(x => { const m = nazwa(x[2]); if (m) ile[m] = (ile[m] || 0) + 1 });
  const lista = Object.entries(ile).sort((a, c) => c[1] - a[1] || a[0].localeCompare(c[0], 'pl')), q = JSON.stringify, dzis = teraz.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Warsaw' }), wRoku = dane.filter(x => x[1] >= odKiedy).length;
  fs.writeFileSync(PLIK, `# LICZBY Z CENTRALNEGO REJESTRU (rejestrcheb.mrit.gov.pl, numery ${FILTR}).
# Ten plik odświeża się sam 2. dnia każdego miesiąca. Ręcznie: Actions > Statystyki z rejestru > Run workflow.
stan_na: ${dzis}
razem: ${dane.length}
miejscowosci: ${lista.length}
ostatnie_12_miesiecy: ${wRoku}
top:
${lista.slice(0, 12).map(([n, i]) => `  - {nazwa: ${q(n)}, ile: ${i}}`).join('\n')}
inne: ${q(lista.slice(12).filter(x => x[1] > 1).map(x => x[0]).join(', '))}
`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `opis=${dane.length} świadectw, ${wRoku} w ostatnich 12 miesiącach\n`); console.log('zapisano', dane.length, 'świadectw,', lista.length, 'miejscowości,', wRoku, 'w ostatnich 12 miesiącach');
})().catch(e => { console.error(String(e.message || e)); process.exit(1) });
