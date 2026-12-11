# werkZeug 🧰

**Dein digitaler Werkzeugkasten im Browser:** 26 Werkzeuge für Content, Medien, Social Media, Texte, Unterricht und Alltag.
Alles läuft direkt im Browser – keine Anmeldung, kein Server, **deine Daten bleiben auf deinem Gerät**. Installierbar als App (PWA) und offline nutzbar.

## Werkzeuge

| Bereich | Werkzeug | Was es kann |
|---|---|---|
| 🎨 Content erstellen | 🎨 Design-Studio | Posts, Storys, Thumbnails, Karussells: Foto/Verlauf als Hintergrund, Text, Sticker, Emojis und Bilder als Ebenen (ziehen, skalieren, drehen), Vorlagen, Sicherheitszonen |
| | 🎞️ Video-Studio | Video in 9:16 / 4:5 / 1:1 / 16:9 bringen (auch mit unscharfem Rand), kürzen, Tempo, Text/Sticker/Bilder mit Animation und Zeiten, Musik, Export als MP4 |
| | 🎬 Text-zu-Video | Text wird zum animierten Video (Wort für Wort, Zoom …), mit Foto-Diashow oder Hintergrund-Video und Musik |
| | 🌀 GIF-Maker | GIFs aus Video-Ausschnitten oder Fotos, mit Meme-Text |
| | 🏷️ Sticker-Maker | Hintergrund entfernen, weißer Rand, Beschriftung, 512×512 PNG/WebP (WhatsApp) |
| | 🧩 Collage | 10 Layouts, Vorher/Nachher, alle Formate |
| | 🖼️ Foto-Editor | Zuschneiden für alle Formate, Filter, Text, Komprimierung |
| | 📐 Formate & Rahmen | Alle Größen für Instagram, TikTok, Facebook, YouTube, Pinterest, LinkedIn, X + Rahmen-Vorlagen |
| 🎬 Medien & Musik | 🎚️ DJ-Mix | Mixtape aus zwei Songs: Übergang aus Effekten, Scratches und Beats, Spuren-Editor, Export als MP3 (eigene Vollbild-Seite unter `djmix/`) |
| | 🎛️ Musik-Mixer | 2 Decks, Wellenform, EQ (Höhen/Mitten/Bässe), Tempo, Cue, Loop, Crossfader, Auto-Überblendung, Sound-Pads, Mix aufnehmen → MP3 |
| | 🎧 MP3-Konverter | Ton aus Videos holen, schneiden, ein-/ausblenden, normalisieren → MP3 oder WAV |
| | ⬇️ Datei-Downloader | Dateien von direkten Links speichern (mit Fortschritt & Verlauf) |
| | 🎙️ Sprach-Rekorder | Voiceover, Podcast, Sprachnotizen → MP3/WAV |
| 📱 Social Media | 🔳 QR-Code-Ersteller | Link, Text, WLAN, Kontakt (vCard), E-Mail, Telefon; Farben, Logo, PNG/SVG |
| | 📜 Teleprompter | Automatisch laufender Text, Tempo, Schriftgröße, Spiegeln, Vollbild |
| | 📅 Content-Planer | Kanban-Board von Idee bis veröffentlicht, Plattform/Format/Datum, CSV-Export |
| ✍️ Text & Schreiben | 📝 Text-Werkstatt | Verbessern, Kürzen, Füllwörter, Lesbarkeit, Zeichen-Limits je Plattform |
| | 🖋️ Text-Schreiber | Vorlagen: Caption, YouTube, Reel-Skript, Elternbrief, E-Mail, Einladung … + Hook-Ideen |
| 🗂️ Organisation | 🗒️ Notizen | Suche, Farben, Anheften, Export |
| | 🔗 Linksammlung | Kategorien, Suche, Export als Browser-Lesezeichen |
| | ✅ Aufgaben | Listen, Priorität, Fälligkeit, „Heute“-Ansicht |
| | 💾 Sicherung & Daten | Alles als Datei sichern und auf anderem Gerät einspielen |
| 🎓 Unterricht | 🎲 Klassen-Werkzeug | Zufallsauswahl, Gruppen bilden, Würfel/Münze, Lautstärke-Ampel |
| | 📊 Notenrechner | Notenschlüssel (mit Tendenzen), Nachschlagen, Durchschnitt & Verteilung |
| 🧰 Alltag | ⏱️ Timer & Stoppuhr | Countdown mit Signal, Stoppuhr mit Runden, Pomodoro, Vollbild |
| | 🧮 Alltagsrechner | Prozent, MwSt., Rabatt, Rechnung teilen, Einheiten, Tage zwischen Daten |

## Starten

Es gibt keinen Build-Schritt – reines HTML, CSS und JavaScript.

- **Lokal:** im Ordner `python3 -m http.server` ausführen und `http://localhost:8000` öffnen.
- **Online (GitHub Pages):** Repository → *Settings* → *Pages* → *Source: Deploy from a branch* → Branch wählen, Ordner `/ (root)` → *Save*.
  Nach ca. 1 Minute läuft die App unter `https://<benutzername>.github.io/werkZeug/`.

## Hinweise

- Der Datei-Downloader lädt nur **direkte Datei-Links**. Videos von YouTube, Instagram, TikTok & Co. werden bewusst nicht unterstützt (Nutzungsbedingungen/Urheberrecht).
- Mikrofon-Werkzeuge (Rekorder, Lautstärke-Ampel) brauchen HTTPS oder `localhost`.

## Verwendete Bibliotheken

- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) von Kazuhiko Arase – MIT-Lizenz (`vendor/qrcode.js`)
- [lamejs](https://github.com/zhuker/lamejs) – MP3-Encoder auf Basis von [LAME](https://lame.sourceforge.io), LGPL (`vendor/lame.min.js`, Lizenz in `vendor/LICENSE-lamejs.txt`)
- [Archivo](https://github.com/Omnibus-Type/Archivo) (Schrift im DJ-Mix) – SIL Open Font License 1.1 (`djmix/fonts/`)
- [gifenc](https://github.com/mattdesl/gifenc) – GIF-Encoder, MIT-Lizenz (`vendor/gifenc.js`)
- Schriften Anton, Bebas Neue, Caveat, Lobster, Montserrat, Oswald, Pacifico, Permanent Marker, Playfair Display – SIL Open Font License 1.1 (`fonts/`)
