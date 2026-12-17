# Antwortverarbeitung und Fragmente

Die Antwortverarbeitung legt fest, wie eine Antwort vor dem Vergleich mit den Regeln angeglichen wird, etwa ohne
Rücksicht auf Groß- und Kleinschreibung. Fragmente zerlegen eine Textantwort in Teile, auf die sich einzelne Regeln
beziehen.

## Der Dialog

Rechts über den Codes steht der Knopf *Antwortverarbeitung und Fragmente*. Darunter zeigt der Schemer, was eingestellt
ist: jede angekreuzte Option mit einem Häkchen und das Muster für Fragmente. Der Knopf öffnet einen Dialog mit den
Optionen unter *Allgemeine Parameter für die Verarbeitung der Antwort* und dem Feld *Fragment(e)*. *Speichern* übernimmt
die Einstellung, *Abbrechen* verwirft sie.

![Der Dialog Antwortverarbeitung und Fragmente](processing-dialog.png)

## Die Optionen

| Option | Wirkung |
|---|---|
| *Groß-/Kleinschreibung ignorieren* | Bei *Übereinstimmung* und *Regulärer Ausdruck* zählt Groß- und Kleinschreibung nicht. |
| *Alle Leerzeichen entfernen* | Bei *Übereinstimmung* werden alle Leerzeichen aus Antwort und Werten entfernt: „Son nen licht“ gleicht „Sonnenlicht“. |
| *Doppelte Leerzeichen entfernen* | Bei *Übereinstimmung* fallen Leerzeichen am Anfang und Ende weg, und mehrere Leerzeichen hintereinander zählen als eines. |
| *Werte sortieren* | Die Werte einer Variable mit mehreren Werten werden vor dem Vergleich alphabetisch sortiert. Das betrifft vor allem den Bezug auf eine bestimmte Position. |
| *Für Kodierung komplette Unit-Ansicht erforderlich (Replay)* | Hinweis für die Kodierung von Hand: Die Antwort wird in der ganzen Aufgabe angesehen. |
| *Für Kodierung separate Datei erforderlich (Bild, Audio)* | Hinweis für die Kodierung von Hand: Zur Antwort gehört eine eigene Datei. |
| *Erhöhter Schulungsaufwand* | Hinweis für die Kodierung von Hand: Das Kodieren dieser Variable braucht mehr Schulung. |

Die drei Hinweise ändern die automatische Kodierung nicht. Zahlregeln übergehen Leerzeichen ohnehin (siehe
[Regeln und Regelsätze](rules.html)). Auch *Kodierung als Text* nennt die angekreuzten Optionen.

## Fragmente

Im Feld *Fragment(e)* steht ein regulärer Ausdruck mit Gruppen in runden Klammern. Beim Kodieren wird er auf die Antwort
angewendet; was die Gruppen des ersten Treffers erfassen, sind die Fragmente 1, 2 und so fort. Mit dem Muster
`(\d+)\s*(cm|mm)` ergibt „etwa 5 cm“ die Fragmente „5“ und „cm“. Bei „etwa 5cm, dann 2 mm“ zählt nur der erste Treffer.
Mit einem Muster prüfen alle Regeln der Variable die Fragmente statt der ganzen Antwort. Eine Regel ohne Bezug auf ein
bestimmtes Fragment trifft zu, wenn sie auf eines der Fragmente zutrifft: Bei „etwa 5 cm“ trifft *Übereinstimmung* mit
„cm“ zu, mit „5 cm“ dagegen nicht. Passt die Antwort nicht zum Muster, gibt es keine Fragmente, und keine Regel trifft
zu, auch *Leere Eingabe* nicht. Bei einer Variable mit mehreren Werten wird jeder Wert für sich zerlegt.

Das Muster selbst unterscheidet Groß- und Kleinschreibung auch dann, wenn *Groß-/Kleinschreibung ignorieren* angekreuzt
ist; die Option wirkt erst auf die Regeln. Soll „5 CM“ passen, nennt das Muster beide Schreibweisen, etwa `(cm|CM)`.

Sobald ein Muster eingetragen ist, hat jede Regel einen Knopf *F* für den Bezug auf ein Fragment (siehe
[Regeln und Regelsätze](rules.html)). Im Beispiel unten trifft der Code zu, wenn das erste Fragment mindestens 3 ist und
das zweite „cm“.

![Ein Code mit Regeln auf zwei Fragmenten](fragments.png)
