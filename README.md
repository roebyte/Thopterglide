# THOPTER GLIDE — Flucht über Arrakis

Ein stilisiertes Dune/Arrakis Launch-and-Glide-Browsergame ohne externe Abhängigkeiten (HTML5 Canvas 2D, CSS3, Vanilla JS & Web Audio API).

👉 **Direkt im Browser spielen:** https://roebyte.github.io/Thopterglide/

## Über das Spiel
Dein Hauptmotor ist ausgefallen — mit einem letzten Not-Impuls schleuderst du deinen Ornithopter von der Startklippe in die Wüste von Arrakis! Rutsche auf dem Bauch über Dünen und echte **Gewürzfelder**, nutze den **Sturzflug**, um auf Bergab-Hängen ordentlich Schwung aufzubauen, reite mit etwas Glück einen der seltenen Sandwürmer und halte den Coriolis-Sturm auf Abstand.

### Highlights
- **Bauch-Rutsch-Thopter** ohne Kufen mit eingeklappbaren Libellen-Flügeln und Cockpit-Pilot
- **Aufladbare Not-Flügelschläge** (3 grüne **Wind-Kondensatoren** = +1 Flügelschlag)
- **Echte Gewürzfelder** auf dem Dünensand, **Glas-Dünen**, **Treibsand-Senken**, **Fremen-Klopfer**, **Spice-Geysire**, **Carryalls**, **Impuls-Minen**, **Holtzman-Schilde**, **Harkonnen-Drohnen** & tödliche **Basalt-Felsnadeln**
- **Seltene Sandwürmer in 4 Größen** (*Jungwurm*, *Sandwurm*, *Großer Shai-Hulud* & der legendäre, bildschirmfüllende *Der Alte Mann*)
- **4 Biome** (*Erg von Arrakeen → Gewürzbecken → Schildwall-Schluchten → Die Tiefe Wüste*)
- **Thopter-Werkstatt** (5 aufrüstbare Systeme) & **Arrakis-Kodex (14 Einträge)** mit `localStorage`-Speicherung
- **Prozeduraler Web-Audio-Sound** (Wind, Sandrutschen, Sturm-Grollen, Wurm-Gebrüll, Spice-Chimes)

## Steuerung
| Taste / Aktion | Effekt |
| :--- | :--- |
| `Linksklick` / `Leertaste` | **Start:** 1× Winkel fixieren, 2× Schubkraft zünden (`PERF!`-Zone = +25 %) |
| `Linksklick` / `Leertaste` | **Im Flug:** Not-Flügelschlag (auch zur Rettung aus Sand/Treibsand) |
| `Rechtsklick` / `↓` / `S` / `Shift` | **Sturzflug** (Nase neigen → Turbo auf Bergab-Hängen!) |
| `R` | Schnell-Neustart |
| `M` | Ton an / aus |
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
