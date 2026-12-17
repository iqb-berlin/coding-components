# Abgeleitete Variablen

Eine abgeleitete Variable bildet ihren Wert aus anderen Variablen, ihren Quellen. Sie wird mit dem Knopf + unter der
Liste angelegt (siehe [Variablen verwalten](variables.html)) und danach mit dem Knopf *Basis-/Ableitungsparameter* im
Kopf geändert. Ihren Wert kodiert sie mit eigenen Codes wie jede andere Variable.

## Der Dialog

![Der Dialog Basis-/Ableitungsparameter der Variable wahl_mit_grund](derive-dialog.png)

- *Name*: der Name der Variable. Hier kann sie auch umbenannt werden; es gelten die Regeln aus
  [Variablen verwalten](variables.html).
- *Quell-Variablen*: die Quellen. *Alle auswählen* kreuzt alle angebotenen an. Angeboten werden alle Variablen außer der
  Variable selbst, Basisvariablen ohne Wert und Variablen, die von ihr abgeleitet sind.
- *Ableitungsmethode*: wie aus den Quellen der Wert wird (siehe unten).
- Darunter stehen die Optionen der gewählten Methode und, bei manchen Methoden, ein Hinweis.

*Speichern* ist gesperrt, bis der Name gültig ist, eine Methode gewählt und mindestens eine Quelle angekreuzt ist. Ist
der neue Name schon vergeben, meldet der Schemer das erst nach *Speichern* mit *Variable umbenennen - Fehler*; die
Änderungen im Dialog gehen dabei verloren.

Machen die neuen Quellen aus einer Variable mit mehreren Werten eine mit einem Wert und haben ihre Regelsätze
Arraybezüge, fragt der Schemer *Arraybezüge entfernen?*. Mit *Entfernen und speichern* werden die Arraybezüge entfernt
und die Änderungen gespeichert, mit *Abbrechen* alle Änderungen des Dialogs verworfen (siehe Kapitel
[Regeln und Regelsätze](rules.html)).

## Die Methoden

| Methode | Wert |
|---|---|
| *Wert kopieren* | der Wert der Quelle, damit dieselbe Antwort ein zweites Mal mit anderen Codes kodiert werden kann |
| *Codes aneinanderhängen* | die Codes der Quellen mit `_` verbunden, etwa `1_0`; fehlt einer Quelle der Code, steht dort `?` |
| *Codes summieren* | die Summe der Codes der Quellen |
| *Bewertung summieren* | die Summe der Bewertungen der Quellen |
| *Auf Einzigartigkeit prüfen* | wahr, wenn keine zwei Quellen denselben Wert haben, sonst falsch |
| *Mathematischer Ausdruck (Solver)* | das Ergebnis eines Rechenausdrucks über die Werte der Quellen (siehe unten) |
| *Manuell* | kein Wert; die Variable wird anhand ihrer Quellen von Hand kodiert |

*Wert kopieren* ist für genau eine Basisvariable als Quelle gedacht. Bei mehr als einer Quelle oder einer Quelle, die
keine Basisvariable ist, wird die Variable gelb markiert. Die übrigen Methoden werden gelb markiert, wenn sie nur eine
Quelle haben.

Eine Ableitung über Codes oder Bewertungen wird erst gebildet, wenn ihre Quellen kodiert sind. Muss eine Quelle noch von
Hand kodiert werden, wartet die Ableitung darauf.

## Die Optionen

| Methode | Optionen |
|---|---|
| *Codes aneinanderhängen* | *Sortiere Werte* sortiert die Codes als Text, also `10` vor `2`, bevor sie verbunden werden. Dazu die drei Optionen zur Teilbearbeitung. |
| *Codes summieren*, *Bewertung summieren* | die drei Optionen zur Teilbearbeitung |
| *Auf Einzigartigkeit prüfen* | *Alle Leerzeichen entfernen*, *Überflüssige Leerzeichen entfernen*, *In Zahl umwandeln*, *In Kleinbuchstaben umwandeln*: So werden die Werte vor dem Vergleich angeglichen. *In Zahl umwandeln* macht aus jedem Wert, der keine Zahl ist, 0; zwei verschiedene Texte gelten dann als gleich. |
| *Manuell* | *Angezeigt = Wert geändert*, *Nicht erreicht = Wert geändert*: Sie wirken auf die Quellen. Mit ihnen hält eine angezeigte oder nicht erreichte Quelle die Variable nicht auf; ohne sie bekommt die Variable einen Status wie *angezeigt* oder *ungültig*. |

Die drei Optionen zur Teilbearbeitung gelten für Aufgaben, die nur zum Teil bearbeitet wurden. Ohne sie wird eine Summe
nur gebildet, wenn alle Quellen kodiert sind. Mit ihnen zählt, je nach Option, eine angezeigte, eine leere ungültige
oder eine nicht erreichte Quelle als 0, beim Aneinanderhängen als `x` (etwa `0_x`). Das gilt nur, wenn mindestens eine
Quelle regulär kodiert ist; eine ganz unbearbeitete Aufgabe behält ihren Status. Die Einzelheiten nennt der Hinweis im
Dialog.

## Solver

Mit *Mathematischer Ausdruck (Solver)* rechnet die Variable ihren Wert aus einem Ausdruck aus.

![Der Dialog mit der Methode Solver und einem Test](solver-dialog.png)

- *Ausdruck für Solver* nimmt den Ausdruck auf. Eine Quelle wird mit `${Name}` eingesetzt, etwa `${tabelle_z1} +
  ${tabelle_z2}`.
- Der Knopf im Feld (*Quellvariable einfügen*) bietet die angekreuzten Quellen an und setzt die gewählte an der
  Schreibmarke ein; bei einer Quelle mit Fragmenten auch einzelne Fragmente, etwa `${bruch[0]}`.
- Nennt der Ausdruck eine Variable, die nicht als Quelle angekreuzt ist, erscheint eine Warnung mit ihrem Namen.
  *Speichern* bleibt möglich; beim Kodieren endet die Ableitung dann aber für jede Antwort mit einem Fehler. Ebenso bei
  einem leeren Ausdruck und bei einem Ergebnis, das keine Zahl ist, etwa bei einem Vergleich wie `${a} > 3`.
- *Solver-Test*: Für jede Quelle gibt es ein Feld für einen Testwert. *Testen* rechnet den Ausdruck mit diesen Werten
  aus und zeigt das Ergebnis oder den Fehler; bei `INC` zeigt er, dass die Kodierung unvollständig bleibt.
- Die *Syntaxhilfe für Solver-Ausdrücke* nennt die Schreibweise mit Beispielen. Ausgewertet wird mit math.js;
  *math.js-Syntax öffnen* zeigt dessen Beschreibung in einem neuen Tab.

Hinter dem Namen einer Quelle kann stehen, was bei einem leeren oder nicht numerischen Wert geschieht:
`${Name:leer:nicht-numerisch}`. Möglich sind `INC` (die Variable bleibt unvollständig), `ERROR` (Fehler) oder eine Zahl,
die an die Stelle des Werts tritt. Ohne Angabe gilt `ERROR`.

Diese Angaben gelten für Quellen, deren Wert geändert wurde. Ist eine Quelle nur angezeigt oder nicht erreicht, wird
nicht gerechnet, auch nicht mit einer Zahl als Ersatz; die Variable bekommt dann einen Status wie *angezeigt* oder
*ungültig*. Soll ein unbearbeitetes Feld als leer zählen, braucht die Quelle die Option *Angezeigt = Wert geändert*, für
ein nicht erreichtes *Nicht erreicht = Wert geändert* (siehe [Kopf einer Variable](head.html)).

## Fehlende Quellen

Fehlt einer abgeleiteten Variable eine Quelle, etwa weil sie gelöscht wurde, zeigt ihre Kodierung oben den Hinweis
*Fehlende Quellen: …* mit den internen Kennungen der fehlenden Quellen; bei einer abgeleiteten Quelle ist das eine
Kennung wie `d_1712345678`, nicht ihr Name. Die Kodierung bleibt erhalten; im Dialog werden die passenden Quellen
gewählt. Beim Solver werden auch die Verweise im Ausdruck ersetzt und mit *Testen* geprüft. Bis dahin ist die Variable
rot markiert.

Hat eine abgeleitete Variable keine Quelle mehr, zeigt der Kopf statt der Quellen *Keine Quelle definiert.*
