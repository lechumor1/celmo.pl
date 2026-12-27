---
title: "Ile kosztuje świadectwo energetyczne we Wrocławiu"
description: Cena zależy od powierzchni, rodzaju budynku i tego, czy masz rzut z wymiarami. Tabela cen i sposób na sprawdzenie taniej oferty.
date: 2026-12-27 10:00:00 +0100
---
{%- assign m = site.data.cennik | where: "nazwa", "Mieszkanie" | first -%}{%- assign d = site.data.cennik | where: "nazwa", "Dom" | first %}

**U nas świadectwo mieszkania kosztuje od {{ m.od }} zł, a domu od {{ d.od }} zł.** Kwotę dla swojej powierzchni policzysz w [kalkulatorze](../cennik).

## Ceny mieszkań według powierzchni

<table class="progi"><tbody>{% assign od = 0 %}{% for p in m.progi %}<tr><th scope="row">{% if p.do == nil %}ponad {{ od }} m²{% elsif od == 0 %}do {{ p.do }} m²{% else %}ponad {{ od }} do {{ p.do }} m²{% endif %}</th><td>{{ p.cena }} zł</td></tr>{% assign od = p.do %}{% endfor %}</tbody></table>

## Ceny domów według powierzchni

<table class="progi"><tbody>{% assign od = 0 %}{% for p in d.progi %}<tr><th scope="row">{% if p.do == nil %}ponad {{ od }} m²{% elsif od == 0 %}do {{ p.do }} m²{% else %}ponad {{ od }} do {{ p.do }} m²{% endif %}</th><td>{{ p.cena }} zł</td></tr>{% assign od = p.do %}{% endfor %}</tbody></table>

## Od czego zależy cena

- **Powierzchnia.** Większe mieszkanie lub dom to więcej ścian, okien i pomieszczeń do policzenia.
- **Rodzaj budynku.** Dom ma dach, podłogę na gruncie i ściany z każdej strony, dlatego kosztuje więcej niż mieszkanie.
- **Dane, które już masz.** Rzut z wymiarami i zdjęcia okien, ogrzewania i budynku zwykle wystarczą. Jeśli ich nie ma, możesz zamówić wizję lokalną.{% for x in site.data.doplaty.doplaty %}{% if x.id == 'wizja' %} Dopłata wynosi {{ x.cena }} zł.{% endif %}{% endfor %}
- **Liczba lokali.** Przy kilku lokalach w jednym budynku część danych zbiera się raz. Takie zlecenia [wyceniamy osobno](../dla-firm).

## Co dostajesz

{% for x in site.data.doplaty.w_cenie %}- {{ x }}
{% endfor %}
## Jak sprawdzić bardzo tanią ofertę

W internecie są oferty za około 100 zł. Zanim zapłacisz, sprawdź trzy rzeczy:

1. Czy wystawca jest w [wykazie osób uprawnionych](https://rejestrcheb.mrit.gov.pl/rejestr-uprawnionych).
2. Czy świadectwo dostanie numer z centralnego rejestru. Zaczyna się od liter SCHE.
3. Czy cena obejmuje podpis, wersję papierową i wysyłkę.

Pytanie o rzut, okna i ogrzewanie to dobry znak. Bez tych danych nie da się policzyć zużycia energii.
