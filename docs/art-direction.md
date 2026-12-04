# Art direkcija

> Vlasnik ovog dokumenta je art direktor. Agenti ga čitaju pre svakog vizuelnog rada; promene predlažu, ne uvode sami.

## Referenca
visionOS / Apple Vision Pro stil, „coverflow" vrteška destinacija (referentna slika: ski destinacije u Rusiji, centralna kartica „Rosa khutor").
Osećaj: premium, mirno, prostorno, kao staklo koje lebdi u prostoriji.

## Početna strana (`/`): anatomija
```
            [ Naslov serije / zemlje ]          (npr. „Gruzija")
            [ datumi ili trajanje, sitno ]      (npr. „12 dana · 3 zemlje")

  [kartica] [kartica] [ CENTRALNA KARTICA ] [kartica] [kartica]
     -2        -1            0               +1        +2

        ( ⟳ 1.240 km ) ( ↗ 2.347 m ) ( ☀ 24° ) ( € 480 )   ← stat pill-ovi
```
- **Centralna kartica**: fotografija preko cele kartice; donji gradijent ka crnoj (≈ 0 → 70%); naziv destinacije krupno, beli, semibold (mobilni 32px, desktop 40px); region ispod, 13px, 70% opaciteta.
- **Isečak u gornjem desnom uglu** („notch"): kartica ima izrezan pravougaonik u gornjem desnom uglu sa zaobljenim prelazom (konkavni radijus), a u njemu stoji brojač `1 / 20` (12px, tabular-nums, 80% bele). Napraviti preko SVG `clipPath` ili CSS `mask`, ne preko preklopljenog diva.
- **Bočne kartice**: pozicija ±1 je skala 0.82, `rotateY` ±18°, opacitet 0.9; ±2 je skala 0.68, `rotateY` ±28°, opacitet 0.75. Naslov je manji (20px). Preklapaju se ispod centralne (z-index).
- **Stat pill-ovi ispod**: staklo (`backdrop-blur-xl`, `bg-white/10`, `border-white/15`), visina 32px, radius pun, ikona i vrednost 13px. Menjaju se sa aktivnom karticom (crossfade).
- **Pozadina**: fotografija aktivnog putovanja, `blur(40px)`, `scale(1.2)`, zatamnjena (`brightness 0.45`), crossfade 600ms pri promeni. Preko nje vinjeta.
- **Gornja traka**: logo „Izazovi avanturu" levo (mali), dugme naloga desno (okrugla staklena ikonica).

## Interakcija (kao Instagram stories)
- Prevlačenje levo/desno (drag sa inercijom, snap na karticu). Prag: 20% širine ili brzina > 500px/s.
- Tap na bočnu karticu je čini aktivnom. Tap na aktivnu karticu otvara `/trip/[slug]` (shared-element prelaz slike ako je moguće, inače fade + scale).
- Tastatura ←/→ i Enter; točkić miša / trackpad horizontalno (debounce).
- Na mobilnom, **iznad naslova tanke trake napretka kao kod stories-a** (po jedna za svako putovanje, aktivna puna). Opciono auto-napredovanje se NE uključuje.
- Opruga: `type: "spring", stiffness: 260, damping: 30`.

## Raspored po ekranima
- **Mobilni (< 768px)**: centralna kartica 78vw, odnos 3:4.2; vide se samo ivice ±1 kartica; ±2 sakrivene. Pill-ovi u jednom redu, horizontalni scroll ako ne staju.
- **Tablet**: vidljive ±1.
- **Desktop (≥ 1024px)**: vidljivo 5 kartica kao na referenci; centralna ~360px široka, visina ~60vh max 560px.

## Boje i tip
- Pozadina baze: `#0B0B0D`. Tekst: bela 100 / 70 / 50%.
- Akcenat (CTA „Kupi blueprint"): topla narandžasta `#FF7A1A` (privremeno, dok ne dobijemo boje kanala). Hover/pressed: svetlije/tamnije za 8%.
- Staklo: `rgba(255,255,255,0.08–0.14)` + blur 24–40px + 1px border `rgba(255,255,255,0.15)`.
- Font: **Inter** (`next/font`), brojke `tabular-nums`. Naslovi `-0.02em` tracking.
- Radijusi: kartice 28px, pill-ovi pun, dugmad 16px, bottom-sheet 28px gore.

## Stranica putovanja (`/trip/[slug]`)
- Hero: ista fotografija (nastavak iz kartice), naslov i region dole levo.
- Sadržaj u staklenim panelima: „Šta dobijaš" (rute, snimci, mape, budžet), „Agencija vs. sam" (dve kolone sa cenama, naša ušteda istaknuta), ugrađena YouTube epizoda, galerija, FAQ.
- **Lepljiva donja traka** (mobilni) / desni lepljivi panel (desktop): cena (prekrižena ako je akcija) + dugme „Kupi blueprint".

## Checkout
- Bottom-sheet (mobilni) / centrirani modal (desktop), stakleni.
- Korak 1: prijava (email magic link + Google). Ako je već prijavljen, preskače se.
- Korak 2: pregled (putovanje, cena), pa plaćanje (Lemon Squeezy overlay / mock).
- Uspeh: kratka animacija i „Otvori moja putovanja".

## Ton teksta
Direktan, avanturistički, „ti" obraćanje. Kratko. Primeri: „Kreni našim stopama.", „Isto putovanje. Do 10× manje para.", „Kupi blueprint".
