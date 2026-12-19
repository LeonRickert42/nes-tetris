# NES Tetris – Web-App (PWA)

Ein möglichst originalgetreuer Nachbau von **Tetris für das NES (1989)** als installierbare Web-App –
spielbar im Browser und auf dem iPhone wie eine echte App (Vollbild, offline).

**▶ Spielen:** https://leonrickert42.github.io/nes-tetris/

## Auf dem iPhone installieren
1. Link oben in **Safari** öffnen.
2. Unten auf **Teilen** (Quadrat mit Pfeil) tippen.
3. **„Zum Home-Bildschirm“** wählen → fertig. Die App startet im Vollbild und funktioniert auch offline.

## Steuerung
| NES       | Touch                 | Tastatur              |
|-----------|-----------------------|-----------------------|
| ◀ ▶       | Steuerkreuz           | Pfeiltasten / A D     |
| ▼ Soft Drop | Steuerkreuz unten   | ↓ / S                 |
| A (rechts drehen) | roter Knopf A | X / K                 |
| B (links drehen)  | roter Knopf B | Z / Y / J             |
| START (Pause)     | START         | Enter / P             |
| SELECT (Vorschau an/aus, Musik im Menü) | SELECT | Leertaste / Shift |

Gamepads (Bluetooth-Controller) werden ebenfalls unterstützt.
Im Levelmenü: **A gedrückt halten + START** = Startlevel +10 (wie beim Original).

## Was originalgetreu nachgebaut ist
- 10×20-Spielfeld, NES-Auflösung 256×224, 60,0988 Hz Spiellogik (NTSC)
- **Nintendo Rotation System** – keine Wall-Kicks, gleiche Drehpunkte/Spawn-Ausrichtungen
- **Fallgeschwindigkeits-Tabelle** (48 Frames auf Level 0 … 1 Frame ab Level 29 „Killscreen“)
- **DAS** 16 Frames Verzögerung / 6 Frames Wiederholung, Wand-„Aufladen“, kein Seitwärts beim Soft Drop
- Soft Drop mit ½ G, Punkte pro gedroppter Zeile
- **Kein Lock Delay**, Entry Delay (ARE) 10–18 Frames je nach Höhe
- **Zufallsgenerator** des NES (würfeln aus 8, bei Wiederholung einmal neu)
- Punkte 40 / 100 / 300 / 1200 × (Level + 1)
- Level-Übergänge wie im Original (z. B. Start 18 → erster Wechsel bei 130 Linien)
- 10 Farbpaletten, Blockstile pro Teil, Statistik-Anzeige, NEXT-Box, TOP/SCORE/LINES/LEVEL
- Zeilen-Löschanimation von der Mitte nach außen, Bildschirm-Blitzen bei Tetris
- Game-Over-„Vorhang“, Highscore-Tabelle mit Namenseingabe (lokal gespeichert)
- Pause blendet das Spielfeld aus; Musik wird schneller, wenn der Stapel hoch ist

Musik: eigenes Chiptune-Arrangement des gemeinfreien Volkslieds *Korobeiniki* (WebAudio, keine Original-Assets).

## Technik
Reines HTML/CSS/JavaScript ohne Abhängigkeiten:
- `index.html`, `style.css`, `game.js` – Spiel + Touch-Controller
- `manifest.webmanifest`, `sw.js` – PWA (installierbar, offline per Service Worker)
- `tools/make_icons.py` – erzeugt die App-Icons

Lokal starten: `python3 -m http.server` und http://localhost:8000 öffnen.

> Fan-Projekt ohne Verbindung zu Nintendo oder The Tetris Company. „Tetris“ ist eine Marke von The Tetris Holding, LLC.
