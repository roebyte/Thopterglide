# THOPTER GLIDE — Flucht über Arrakis

Ein stilisiertes Dune/Arrakis Launch-and-Glide-Browsergame ohne externe Abhängigkeiten (HTML5 Canvas 2D, CSS3, Vanilla JS & Web Audio API).

👉 **Direkt im Browser spielen:** https://roebyte.github.io/Thopterglide/

## Über das Spiel
Dein Hauptmotor ist ausgefallen — mit einem letzten Not-Impuls schleuderst du deinen Ornithopter von der Startklippe in die Wüste von Arrakis! Rutsche auf dem Bauch über Dünen und echte **Gewürzfelder**, nutze den **Sturzflug**, um auf Bergab-Hängen ordentlich Schwung aufzubauen, reite mit etwas Glück einen der seltenen Sandwürmer und halte den Coriolis-Sturm auf Abstand.

### Highlights
- **Bauch-Rutsch-Thopter** ohne Kufen mit eingeklappbaren Libellen-Flügeln und Cockpit-Pilot
- **Boden-Dynamo (max. 4× pro Run):** Der unendliche Takt-Impuls ist Geschichte – nur Bodenmanöver (perfekte Sturzflüge, schnelles Rutschen, Trommelsand, Harvester-Bounce & Sandwürmer) laden den Not-Flügelschlag mit steigenden Kosten auf (Wettersatelliten geben +50 % Not-Ladung)!
- **Trommelsand-Dünen**, **Gewürzfelder**, **Spice-Harvester** (oben bouncen, seitlich ausweichen!), **Coriolis-Jetstreams**, **Fremen-Klopfer** (lockt Würmer direkt in die Landezone), **Spice-Geysire**, **Carryalls**, **Impuls-Minen**, **Holtzman-Schilde**, **Treibsand-Senken**, **Harkonnen-Drohnen** & **Basalt-Felsnadeln**
- **Seltene Sandwürmer in 4 Größen** (nur auf Arrakis!) – *Jungwurm*, *Sandwurm*, *Großer Shai-Hulud* & der legendäre, bildschirmfüllende *Der Alte Mann*
- **6 vertikale Dune-Ebenen bis ~540 m & seltene Highliner:** Steige durch **Wüste**, **Stratosphäre (80 m)**, **Mesosphäre (170 m)**, **Niederen Orbit (270 m)**, **Hohen Orbit (380 m)** und den **Raumfaltungs-Gürtel (480 m+)** — vorbei an **CHOAM-Gewürzballons**, **Gewitterwolken**, **Harkonnen-Fregatten**, **Sardaukar-Kreuzern**, **CHOAM-Erzfrachtern**, **Orbital-Trümmern**, **Abwehr-Satelliten** und **Raumfaltungs-Rissen** bis zu den seltenen **Gilden-Highlinern**!
- **Arrakis & 3 begrenzte Bonus-Welten:** Spice & Sandwürmer gibt es exklusiv auf Arrakis. **Caladan (750 m)**, **Giedi Prime (850 m)** & **Salusa Secundus (950 m)** sind zeitlose High-Risk/High-Reward-Bonuslevel mit eigenen Mechaniken (Water-Skimming, Öl-Rampen, Lava-Thermik), exklusiven Ressourcen (`💧`, `⬢`, `🜂`) und einem **Rückkehr-Portal** zurück nach Arrakis!
- **Solari (◉), 24 Dune-Sammelkarten (6 Sets), 12 Skins & 6 Packs:** Sammle Figuren, Wesen & Artefakte (*Paul Muad'Dib*, *Chani*, *Shai-Hulud*, *Baron Harkonnen*, *Caladan-Leviathan* u. v. m.) in 3 Solari-Packs & 3 exklusiven **Planeten-Packs** (`💧`, `⬢`, `🜂`). Vervollständige Sets für exklusive Skins (+40 ◉ Bonus) oder ziehe seltene, legendäre und **mythische Direkt-Drop-Skins**!
- **Erweiterte Thopter-Werkstatt** (bis Stufe 7/6/4) & **Arrakis- & Orbit-Kodex (30 Einträge)** mit `localStorage`-Speicherung
- **Prozeduraler Web-Audio-Sound** (Wind, Sandrutschen, Sturm-Grollen, Wurm-Gebrüll, Spice- & Solari-Chimes, Pack-Openings & Raumfaltungs-Warp)

## Steuerung
| Taste / Aktion | Effekt |
| :--- | :--- |
| `Linksklick` / `Leertaste` | **Start:** 1× Winkel fixieren, 2× Schubkraft zünden (`PERF!`-Zone = +25 %) |
| `Linksklick` / `Leertaste` | **Im Flug:** Not-Flügelschlag (auch zur Rettung aus Sand/Treibsand) |
| `Rechtsklick` / `↓` / `S` / `Shift` | **Sturzflug** (Nase neigen → Turbo auf Bergab-Hängen!) |
| `R` | Schnell-Neustart |
| `M` | Ton an / aus |
| `P` | Packs & Skins (Hangar) öffnen |
| `U` | Werkstatt öffnen (am Start) |
| `K` | Arrakis-Kodex öffnen |
| `ESC` | Von Schubkraft zurück zur Winkeleinstellung / Modal schließen |
| `Touch` (Querformat-First) | **Start:** `▶ FLUG STARTEN` → Winkel/Schub per Tipp (oder Button `🎯 FIXIEREN` / `🔥 ZÜNDEN!`), `↩ Winkel` zum Zurückgehen · **Im Flug:** `⬇ NASE NEIGEN` / linke Hälfte halten (= Sturzflug), `🪽 FLÜGELSCHLAG` / rechte Hälfte tippen |

### Android / Mobile als Vollbild-App (PWA)
- Das Spiel ist **Querformat-first** (optimal für Handy-Querformat und Desktop-Breitbild). Im Hochkant-Modus pausiert der Flug automatisch mit einem Dreh-Hinweis.
- Über **„⛶ Vollbild“** wechselt Android direkt in Vollbild + Querformat-Sperre.
- Über **„📲 App installieren“** (oder im Browser-Menü *„Zum Startbildschirm hinzufügen“ / „App installieren“*) lässt sich **Thopter Glide** mit eigenem Icon als echte Offline-fähige Vollbild-App ohne Browser-Leiste installieren.

## Lokal starten
- **Einfachste Variante:** `index.html` direkt im Browser öffnen.
- **Mit lokalem Server (Node.js):**
  ```bash
  node serve.mjs
  ```
  Danach im Browser http://localhost:4173 öffnen.
