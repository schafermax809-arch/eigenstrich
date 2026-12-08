# Eigenstrich

Eine Website für deine eigene Druckschrift: Schreibvorlage herunterladen, mit dem Apple Pencil in Goodnotes ausfüllen, als PDF hochladen und eine installierbare OpenType-Schrift erzeugen.

## Erste Version

- A4-Vorlage mit 94 Zeichen und drei bis sechs handgeschriebenen Varianten pro Zeichen, sieben Seiten.
- Einseitige Testvorlage mit a, e, n und m, jeweils sechs Varianten.
- Verarbeitung ausgefüllter PDF-Dateien direkt im Browser; keine Dateiübertragung an einen Server.
- Erkennung der Vorlagenseite auch nach einem flachen PDF-Export über eine visuelle Seitenmarkierung.
- Vektorisierung der dunklen Stiftstriche mit Innenkonturen, Punkten und Unterlängen.
- Varianten einzeln aktivieren, Zeichengröße und Grundlinienposition bearbeiten.
- Echte Schriftvorschau, verstellbare Lebendigkeit und Abstände, OTF-Export mit kontextabhängigen Varianten (`calt`).
- Lokales Speichern in IndexedDB sowie Projektdateien für Sicherung und Gerätewechsel.

## In Goodnotes verwenden

1. Zunächst die kurze Testvorlage herunterladen und in Goodnotes importieren.
2. Mit einem schwarzen, deckenden Stift innerhalb der Felder schreiben. Die untere Hilfslinie ist die Grundlinie. Felder müssen nicht vollständig ausgefüllt werden.
3. Als PDF in Originalgröße exportieren, ohne Zuschneiden oder Drehen, und im Studio hochladen.
4. Buchstaben prüfen, OTF herunterladen und auf dem iPad etwa über iFont installieren.
5. In einem Goodnotes-Textfeld die Schrift auswählen und „anna mamma eeee“ tippen.

**Die automatische Verwendung der Varianten in Goodnotes ist noch nicht auf einem echten iPad bestätigt.** Die Datei enthält ein GSUB-`calt`-Feature; ob eine App dieses Feature anwendet, entscheidet deren Textdarstellung. Die Browser-Vorschau verwendet dieselbe erzeugte Schriftdatei. Die Varianten folgen einem kontextabhängigen Zyklus; es handelt sich nicht um echten Zufall. Fehlende Zeichen werden nicht durch fremde Schriftzeichen in der exportierten Datei ergänzt. Unregelmäßigkeit ist in den Konturen gespeichert und bleibt auch ohne `calt` sichtbar, wiederholte Zeichen wechseln dann jedoch nicht automatisch.

Eigene Schriftarten werden in Goodnotes-Textfeldern benutzt. Der ganzseitige Textmodus ist laut Goodnotes-Dokumentation auf Helvetica beschränkt.

[Offizielle Goodnotes-Anleitung](https://support.goodnotes.com/hc/en-us/articles/8590342351759-Install-custom-fonts-for-use-in-Goodnotes)

## Lokal starten

Node.js 22 oder neuer. Keine Installation oder Build-Schritte notwendig.

```sh
npm run dev
```

Danach `http://127.0.0.1:4186` öffnen. Die Inhalte unter `dist/` lassen sich auf jedem statischen HTTPS-Host veröffentlichen. Relative Asset-Pfade unterstützen auch GitHub-Pages-Projektpfade.

```sh
npm test
```

Die Prüfungen erzeugen PDF- und Schrift-Testdateien im benachbarten `qa/`-Verzeichnis. Sie prüfen Vorlagengeometrie, PDF-Erstellung, Konturen mit Innenflächen und den Roundtrip der OTF-Datei inklusive GSUB. Für die iPad-Kompatibilität ist zusätzlich der oben beschriebene Gerätetest nötig.

## GitHub Pages

In **Settings → Pages → Build and deployment → Source** „GitHub Actions“ auswählen. Der mitgelieferte Workflow veröffentlicht den Inhalt von `dist/` bei Pushes auf `main` oder manuellem Start.

## Aufbau

- `dist/app.js`: Oberfläche, Projektzustand, PDF-Import und Vorschau
- `dist/core.js`: Vorlagengeometrie und Konturverfolgung
- `dist/template.js`: PDF-Vorlage und Seitenmarkierung
- `dist/font.js`: OTF-Export und OpenType-Varianten
- `dist/vendor/`: fest versionierte Browser-Bibliotheken und Beispielschrift

## Datenschutz

Es gibt keinen Analysecode, keine Anmeldung und keine Datei-Uploads an einen Verarbeitungsserver. Der Webhost liefert nur die statischen Dateien aus. Projekte bleiben in der Browserdatenbank dieses Geräts; zum Wechseln oder Sichern die Projektdatei herunterladen. Browserdaten können vom Nutzer oder Betriebssystem entfernt werden.

## Abhängigkeiten und Lizenzen

Siehe `THIRD_PARTY_NOTICES.md`. Die Beispielschrift ist als Demo gekennzeichnet und basiert auf Kalam unter der SIL Open Font License. Sie wird beim Import eigener Zeichen ersetzt.
