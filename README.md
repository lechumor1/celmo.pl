# Strona celmo.pl

Tu zmieniasz stronę. Kliknij to, co chcesz zmienić, popraw tekst i zapisz zielonym przyciskiem **Commit changes**. Strona odświeży się sama w ciągu 1-2 minut.

| Co chcesz zrobić? | Kliknij |
| --- | --- |
| Zmienić **ceny i progi** (estymator, formularz, kwota do zapłaty) | [cennik](https://github.com/lechumor1/celmo.pl/edit/main/_data/cennik.yml) |
| Zmienić **dopłaty** i co jest w cenie | [dopłaty](https://github.com/lechumor1/celmo.pl/edit/main/_data/doplaty.yml) |
| Zmienić **telefon, e-mail lub adres** | [dane firmy](https://github.com/lechumor1/celmo.pl/edit/main/_data/firma.yml) |
| Zmienić **zdjęcie na stronie głównej** | nazwij plik dokładnie `zdjecie-glowne.jpg` (poziome, około 1600 pikseli szerokości) i [wgraj go](https://github.com/lechumor1/celmo.pl/upload/main/zdjecia), zastąpi obecne |
| Zmienić **kolory** | [wiersz :root w stylach](https://github.com/lechumor1/celmo.pl/edit/main/zasoby/styl.css) |
| Dodać **realizację** | [przygotuj zdjęcie](https://lechumor1.github.io/celmo.pl/narzedzia), potem [wgraj je](https://github.com/lechumor1/celmo.pl/upload/main/zdjecia) i [dopisz do listy](https://github.com/lechumor1/celmo.pl/edit/main/_data/realizacje.yml) |
| Napisać **artykuł** do poradnika | [nowy artykuł z gotowym szablonem](https://github.com/lechumor1/celmo.pl/new/main/_posts?filename=2027-01-15-krotki-tytul-bez-polskich-liter.md&value=---%0Atitle%3A%20Tytu%C5%82%20artyku%C5%82u%0Adescription%3A%20Jedno%20zdanie%2C%20kt%C3%B3re%20poka%C5%BCe%20si%C4%99%20w%20Google%20i%20na%20li%C5%9Bcie%20artyku%C5%82%C3%B3w.%0Adate%3A%202027-01-15%2010%3A00%3A00%20%2B0100%0A---%0A%0APierwszy%20akapit.%0A%0A%23%23%20%C5%9Ar%C3%B3dtytu%C5%82%0A%0A-%20punkt%0A-%20punkt%0A%0ALink%3A%20%5Btekst%20linku%5D%28https%3A//adres.pl%29%0A) |
| Ustawić **aktualności** (tematy, portale, własne linki) | [tematy](https://github.com/lechumor1/celmo.pl/edit/main/_data/tematy.yml); artykuły dobierają się same co wtorek, od razu: [uruchom teraz](https://github.com/lechumor1/celmo.pl/actions/workflows/aktualnosci.yml) |
| Skopiować **wpis na wizytówkę Google** | [gotowe teksty](https://lechumor1.github.io/celmo.pl/narzedzia#google) |
| Zmienić stronę **dla firm** | [tekst](https://github.com/lechumor1/celmo.pl/edit/main/dla-firm.html), [pytania w zapytaniu](https://github.com/lechumor1/celmo.pl/edit/main/_data/zapytanie.yml) |
| Zmienić stronę **dla deweloperów** | [tekst](https://github.com/lechumor1/celmo.pl/edit/main/dla-deweloperow.html), [limity EP, terminy, dokumenty, pytania](https://github.com/lechumor1/celmo.pl/edit/main/_data/deweloperzy.yml) |
| Dodać **link do urzędu** | [linki](https://github.com/lechumor1/celmo.pl/edit/main/_data/linki.yml) |
| Zmienić **częste pytania** | [pytania](https://github.com/lechumor1/celmo.pl/edit/main/_data/pytania.yml) |
| Zmienić **pytania w formularzu** | [formularz](https://github.com/lechumor1/celmo.pl/edit/main/_data/formularz.yml) |
| Odświeżyć **liczby z rejestru** | robi się samo 2. dnia miesiąca; od razu: [uruchom teraz](https://github.com/lechumor1/celmo.pl/actions/workflows/rejestr.yml), przycisk „Run workflow” |
| Zmienić teksty na **stronie głównej** | [strona główna](https://github.com/lechumor1/celmo.pl/edit/main/index.html) |
| Zmienić **politykę prywatności** | [polityka](https://github.com/lechumor1/celmo.pl/edit/main/prywatnosc.html) |

## Artykuły w kolejce

W folderze [_posts](https://github.com/lechumor1/celmo.pl/tree/main/_posts) artykuł z przyszłą datą w nazwie i w polu `date` czeka. Pojawi się na stronie sam, w pierwszy wtorek od tej daty. Chcesz go pokazać od razu? Zmień obie daty na dzisiejszą.

## Trzy zasady

1. **Zmieniaj tekst po dwukropku**, a wcięcia i myślniki na początku wiersza zostaw tak, jak są.
2. **Tekst w cudzysłowie zmieniaj w środku cudzysłowu.** Dopisujesz coś nowego z dwukropkiem, przecinkiem lub znakiem zapytania? Weź cały tekst w cudzysłów: `opis: "Uwaga: tylko do końca miesiąca"`.
3. **Nie wgrywaj tu dokumentów ani zdjęć od klientów.** To repozytorium jest publiczne. Dane klientów są tylko na Twoim Dysku Google.

## Coś się zepsuło?

- Nowa wersja się nie pokazuje: spójrz na znaczek przy ostatniej zmianie na [liście zmian](https://github.com/lechumor1/celmo.pl/commits/main). Zielony ptaszek: opublikowana. Czerwony krzyżyk: błąd w ostatnio zmienionym pliku, najczęściej brakujący cudzysłów. Strona działa wtedy dalej w poprzedniej wersji.
- Cofnięcie zmiany: [historia zmian](https://github.com/lechumor1/celmo.pl/commits/main), kliknij zmianę, potem **Revert**.

## Co jest czym

| Miejsce | Zawartość |
| --- | --- |
| `_data` | treści, które zmieniasz najczęściej |
| `_posts` | artykuły poradnika |
| `zdjecia` | zdjęcia na stronie |
| `pliki` | arkusz do zestawienia lokali |
| `*.html` | poszczególne podstrony |
| `zasoby`, `_layouts`, `_includes` | wygląd i działanie strony |
| `_skrypty`, `.github` | automaty, które GitHub uruchamia sam |
| `google` | kopia skryptu, który działa na koncie Google (zmiana tutaj nie zmienia skryptu w Google) |
