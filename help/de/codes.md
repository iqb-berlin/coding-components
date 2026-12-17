# Codes

Unter der Werkzeugleiste stehen die Codes der Variable. Jeder Code legt fest, welche Antworten ihn bekommen und wie sie
bewertet werden.

![Die Codes der Variable auswahl](codes.png)

Beim Kodieren werden die Codes von oben nach unten geprüft. Die Antwort bekommt den ersten Code, dessen Regeln auf sie
zutreffen. Trifft keiner zu, entscheidet der Restcode (siehe unten); ohne Restcode wird die Antwort von Hand kodiert.
Ohne Codes steht hier *Derzeit sind keine Codes definiert.*

## Code-Arten

Die Leiste *Code hinzufügen* hat für jede Code-Art einen Knopf; der Tooltip nennt die Art.

| Symbol | Tooltip | Code |
|---|---|---|
| zwei grüne Häkchen | *Richtig-Code* | richtig; ein neuer Code hat die Bewertung 1 |
| ein grünes Häkchen | *Teilweise Richtig-Code* | teilweise richtig |
| blaues Fragezeichen | *Code 'zu prüfen'* | zu prüfen |
| gelbe, durchgestrichene Häkchen | *Falsch-Code* | falsch; das Feld *Bewertung* ist gesperrt |
| leeres Kästchen | *Code universell* | ohne feste Bedeutung; er hat ein Feld *Code-Titel* |
| graues Kästchen mit Kreuz | *Absichtlich unvollständig* | Restcode: Die Antwort gilt als absichtlich unvollständig. |
| schwarzes Kreuz | *Falsch: Alle anderen Antworten* | Restcode für die Kodierung von Hand |
| rotes Kreuz | *Falsch: Alle anderen Antworten - AUTOMATISCH* | Restcode: Die Antwort bekommt ihn automatisch. |

Ein neuer Code wird bei den Codes seiner Art eingereiht. Er bekommt als Code die Nummer seiner Art in dieser Liste (1
für richtig, 2 für teilweise richtig …) oder, wenn es schon einen Code seiner Art gibt, die nächste Nummer. Ist die
Nummer vergeben, bekommt er die höchste vorhandene plus 1. Ein Restcode bekommt in der Regel 0.

## Restcodes

Eine Variable hat höchstens einen Restcode. Wird ein zweiter hinzugefügt, meldet der Schemer *Es existiert bereits ein
Code für 'Alle anderen Antworten'.* Ein Restcode zeigt keine Regeln.

- *Falsch: Alle anderen Antworten - AUTOMATISCH* und *Absichtlich unvollständig* bekommt jede Antwort, auf die kein
  anderer Code zutrifft. Damit wird jede Antwort automatisch kodiert; Instruktionen für das Kodieren von Hand werden
  nicht mehr gebraucht. Hat ein anderer Code trotzdem eine, steht bei ihr ein rotes Fehlerzeichen mit diesem Hinweis.
  Bei der Methode Solver zeigt der automatische Restcode eine Instruktion, die mit „Alle anderen Antworten“ vorbelegt
  ist; das Fehlerzeichen zum automatischen Restcode entfällt dort.
- *Falsch: Alle anderen Antworten* wird nicht automatisch vergeben. Antworten, auf die kein Code zutrifft, werden von
  Hand kodiert; dieser Code steht dann mit seiner Instruktion zur Wahl.

Mit dem Knopf *Schalte Wert ungültig* neben einem Restcode vergibt dieser statt eines Codes den Status ungültig. Der
Code zeigt dann *Kein Code wird vergeben, sondern Status 'ungültig'/'INVALID'.* *Schalte Wert gültig* macht das
rückgängig; der Code bekommt dann 0 oder, wenn 0 vergeben ist, die höchste Nummer plus 1.

![Ein ungültig geschalteter Restcode](invalid-code.png)

## Ein Code im Einzelnen

- Der Knopf links zeigt die Art des Codes. Er öffnet ein Menü, in dem die Art gewechselt wird; der Code behält dabei
  seine Nummer. Die Restcodes sind dort gesperrt, wenn die Variable schon einen automatischen Restcode oder *Absichtlich
  unvollständig* hat.
- *Code* ist die Nummer, die eine Antwort bekommt. Kommt dieselbe Nummer in der Variable zweimal vor, ist das Feld
  orange umrandet.
- *Bewertung* ist die Punktzahl. Ist sie größer als 0, ist das Feld grün umrandet. Restcodes haben kein Feld
  *Bewertung*.
- Die Regeln legen fest, auf welche Antworten der Code zutrifft (siehe Kapitel [Regeln und Regelsätze](rules.html)).
- *Instruktionen für manuelles Kodieren* erklären, wann der Code von Hand vergeben wird. Der Stift öffnet einen
  Texteditor (siehe [Instruktionen schreiben](instructions.html)). Gibt es eine Instruktion und steht die Maus über
  ihrer Kopfzeile, erscheint ein X; es löscht die Instruktion ohne Rückfrage.
- Rechts stehen *Code kopieren* (zwei Blätter) und *Code löschen* (Papierkorb). Gelöscht wird ohne Rückfrage.

## Code-Anzeige

Die drei Umschalter in der Werkzeugleiste legen fest, was jeder Code zeigt:

| Tooltip | Anzeige |
|---|---|
| *Regeln und Instruktionen* | Regeln und Instruktion, nebeneinander oder, wenn der Schemer schmal ist, untereinander |
| *Nur Regeln* | nur die Regeln |
| *Nur Instruktionen* | nur die Instruktion |

Regeln und Instruktionen, die gerade nicht gezeigt werden, bleiben erhalten. Die Einstellung gehört zur Variable. Ein
Wechsel allein gilt nicht als Änderung; gespeichert wird sie mit der nächsten Änderung der Aufgabe.

## Sortieren, kopieren, einfügen

Über den Codes stehen die Überschrift *Codes* und zwei Knöpfe:

- *Codes numerisch sortieren* (zwei Pfeile) sortiert die Codes nach Art und innerhalb einer Art nach Code. Mit Strg +
  Klick werden die Codes dabei neu nummeriert: Gibt es von einer Art mehrere, bekommen sie 11, 12 … (bei richtig), 21,
  22 … (bei teilweise richtig) und so fort; bei mehr als neun Codes einer Art dreistellig, etwa 101, 102 … Ein einzelner
  Code bekommt die Nummer seiner Art, ein einzelner Restcode 0; *Absichtlich unvollständig* behält seine Nummer. Dafür
  wird Strg gedrückt gehalten; Cmd löst es nicht aus.
- *Code einfügen* (Klemmbrett) fügt den zuletzt kopierten Code ein. Er bekommt eine neue Nummer und behält alles andere.
  Der kopierte Code bleibt im Browser-Tab gespeichert, auch beim Wechsel der Variable oder der Aufgabe. Der Knopf ist
  gesperrt, solange nichts kopiert ist oder ein Restcode eingefügt würde, wo es schon einen gibt.

Passt der Code womöglich nicht zur Variable, fragt der Schemer *Code einfügen?* und nennt den Grund, zum Beispiel *Der
Code enthält numerische Regeln.* bei einer Variable, deren Werte keine Zahlen sind. Mit *Trotzdem einfügen* wird er
eingefügt. Entstehen dadurch neue Probleme, zeigt der Schemer sie danach unter *Code eingefügt*.

![Die Rückfrage beim Einfügen eines Codes](paste-warning-dialog.png)

Rechts über den Codes steht der Knopf *Antwortverarbeitung und Fragmente* (siehe Kapitel
[Antwortverarbeitung und Fragmente](processing.html)).
