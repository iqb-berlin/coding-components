# Instruktionen schreiben

Instruktionen richten sich an die Personen, die Antworten von Hand kodieren. Der Schemer kennt zwei Orte dafür:

- im Kopf der Variable die Karte *Allgemeine Hinweise*; was dort steht, gilt für alle ihre Codes (siehe
  [Kopf einer Variable](head.html));
- die *Instruktionen für manuelles Kodieren* bei jedem Code, die erklären, wann er vergeben wird (siehe
  [Codes](codes.html)).

Beide werden im selben Texteditor geschrieben. Der Stift neben der Überschrift öffnet ihn; sein Titel nennt, was
bearbeitet wird, etwa *Instruktionen für manuelles Kodieren ändern*.

![Der Texteditor für eine Instruktion](instruction-editor.png)

## Der Texteditor

Über dem Text stehen die Werkzeuge in Gruppen:

| Gruppe | Werkzeuge |
|---|---|
| Schriftauszeichnung | *Fett*, *Kursiv*, *Unterstrichen*, *Hochgestellt*, *Tiefgestellt*, *Durchgestrichen* |
| Schrift | *Größe*, *Textfarbe*, *Texthintergrund*; der Pfeil neben einer Farbe wählt eine andere |
| Absatz | *Typ* (Überschrift H1 bis H4 oder Paragraph) und *Abstand* (Absatzabstand) |
| Listen | *Aufzählung* und *Aufzählung (nummeriert)*; der Pfeil daneben wählt die Art der Zeichen oder Nummern |
| Textausrichtung | *Linksbündig*, *Rechtsbündig*, *Zentriert*, *Blocksatz* |
| Einrückung | *Einrücken*, *Einrückung verringern*, *Hängende Einrückung*, *Hängende Einrückung entfernen*; *Tiefe* legt fest, wie weit |
| Bild | *Bild in eigenem Absatz einfügen*, *Bild rechts einfügen*, *Bild links einfügen* |
| Sonderzeichen | *Sonderzeichen* (unter anderem Anführungszeichen, Striche, geschützte Leerzeichen und Zeichen wie ≤, ≥, √ und ∞), *Formel einfügen*, *Zitat* |

Ein Bild wird aus einer Datei geladen und in der Instruktion selbst gespeichert. *Formel einfügen* öffnet einen
Formeleditor; ein Klick auf eine eingefügte Formel öffnet ihn wieder als *Formel bearbeiten*.

Unter dem Text stehen drei Knöpfe:

- *Speichern* übernimmt den Text.
- *Abbrechen* verwirft die Änderungen.
- *Alles löschen* leert die Instruktion und schließt den Editor, ohne zu fragen.

Eine Instruktion lässt sich auch ohne den Editor löschen: Steht die Maus über ihrer Kopfzeile, erscheint ein X, das sie
ohne Rückfrage löscht.

## Wo Instruktionen gebraucht werden

Instruktionen für Codes werden nur gebraucht, wenn Antworten von Hand kodiert werden. Hat die Variable den Restcode
*Falsch: Alle anderen Antworten - AUTOMATISCH* oder *Absichtlich unvollständig*, wird jede Antwort automatisch kodiert;
eine Instruktion bei einem anderen Code bekommt dann ein rotes Fehlerzeichen. Bei der Methode Solver entfällt dieses
Zeichen (siehe [Codes](codes.html)).

Ob die Codes ihre Instruktionen zeigen, legt die Code-Anzeige in der Werkzeugleiste fest: *Regeln und Instruktionen*,
*Nur Regeln* oder *Nur Instruktionen*. *Kodierung als Text* nennt nur, ob es eine Instruktion gibt, nicht ihren Text.
