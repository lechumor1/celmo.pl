/* Statystyki bez plików cookie i bez danych osobowych: podstrona, skąd ktoś przyszedł, telefon czy komputer. */
(() => {
const ADRES = document.body.dataset.skrypt || '';
let pomijaj = navigator.globalPrivacyControl || navigator.doNotTrack === '1' || /bot|crawl|spider|headless/i.test(navigator.userAgent);
/* Właściciel: wejdź raz na celmo.pl/#to-ja, a Twoje własne wizyty nie będą liczone. */
try { if (location.hash === '#to-ja') localStorage.setItem('celmo-to-ja', '1'); if (localStorage.getItem('celmo-to-ja')) pomijaj = true } catch { }
const skad = (() => { try { const z = new URLSearchParams(location.search).get('z'); if (z) return z.slice(0, 40); if (!document.referrer) return 'bezpośrednio'; const h = new URL(document.referrer).hostname.replace(/^www\./, ''); return h === location.hostname.replace(/^www\./, '') ? '' : h } catch { return '' } })();
window.celmoSkad = () => skad;
window.celmoRuch = z => { if (!ADRES || pomijaj) return; try { navigator.sendBeacon(ADRES, JSON.stringify({ akcja: 'ruch', z, s: location.pathname.split('/').pop() || 'start', r: skad, u: matchMedia('(max-width:820px)').matches ? 'telefon' : 'komputer' })) } catch { } };
celmoRuch('odslona');
addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (!a) return; if (a.href.startsWith('tel:')) celmoRuch('telefon'); else if (a.href.startsWith('mailto:')) celmoRuch('mail') });
})();
