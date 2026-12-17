# Kopf einer Variable

Über den Codes steht der Kopf der gewählten Variable. Er beschreibt die Variable als Ganzes: wo sie in der Aufgabe
steht, woher ihr Wert kommt und was beim Kodieren allgemein zu beachten ist. Darunter steht die Werkzeugleiste.

![Der Kopf der Variable begruendung](head.png)

## Position/Zuordnung und Seite

*Position/Zuordnung* nimmt einen freien Text auf, der die Variable in der Aufgabe einordnet, etwa „Teilaufgabe b“. Er
steht auch im Titel von *Kodierung als Text* (siehe unten).

*Seite* nimmt die Seitenzahl der Variable im Test auf; so sagt es auch der Tooltip. Der Schemer prüft beide Felder
nicht.

## Basis-/Ableitungsparameter

Der Knopf *Basis-/Ableitungsparameter* öffnet einen Dialog mit den Parametern der Variable. Darunter zeigt der Kopf, was
eingestellt ist: bei einer Basisvariable die angekreuzten Optionen mit einem Häkchen, bei einer abgeleiteten Variable
auch Ableitungsmethode und Quellen, beim Solver dazu den Ausdruck. Den Dialog einer abgeleiteten Variable beschreibt das
Kapitel [Abgeleitete Variablen](derived.html).

Bei einer Basisvariable zeigt der Dialog ihren Namen, der hier nicht geändert werden kann, und drei Optionen:

| Option | Wirkung |
|---|---|
| *Angezeigt = Wert geändert* | Eine Antwort, die angezeigt, aber nicht bearbeitet wurde, wird so kodiert, als sei sie geändert worden. |
| *Nicht erreicht = Wert geändert* | Ebenso eine Antwort, deren Element nicht erreicht wurde. |
| *Leerer Antwortwert ist gültig* | Eine leere Antwort wird kodiert. Ohne diese Option gilt sie als ungültig. |

Als leer gelten hier ein leerer Text und eine leere Liste. Die Optionen wirken nacheinander: Eine angezeigte Antwort mit
leerem Wert wird mit *Angezeigt = Wert geändert* zu einer geänderten und gilt dann ohne *Leerer Antwortwert ist gültig*
als ungültig.

![Der Dialog Basis-/Ableitungsparameter einer Basisvariable](base-parameters-dialog.png)

## Allgemeine Hinweise

Die Karte *Allgemeine Hinweise* nimmt Hinweise auf, die für alle Codes der Variable gelten, zum Beispiel worauf beim
Kodieren von Hand zu achten ist. Der Stift (*Allgemeine Hinweise ändern*) öffnet einen Texteditor (siehe
[Instruktionen schreiben](instructions.html)). Steht die Maus über der Kopfzeile der Karte, erscheint rechts ein X
(*Allgemeine Hinweise komplett löschen*); ein Klick darauf löscht die Hinweise ohne Rückfrage.

## Die Werkzeugleiste

![Die Werkzeugleiste mit der Leiste Code hinzufügen](coding-toolbar.png)

| Knopf | Tooltip | beschrieben in |
|---|---|---|
| Zauberstab | *Variableninformation / Kodierung generieren* | Kapitel [Kodierung generieren](generate.html) |
| drei Umschalter | *Regeln und Instruktionen*, *Nur Regeln*, *Nur Instruktionen* | [Codes](codes.html) |
| Blatt | *Kodierung als Text* | unten |
| Kreis mit Kreuz | *Variable deaktivieren* | [Variablen verwalten](variables.html) |

Daneben oder darunter steht die Leiste *Code hinzufügen*. Sie ist im Kapitel [Codes](codes.html) beschrieben.

## Kodierung als Text

*Kodierung als Text* beschreibt die Kodierung der Variable in Worten. Im Titel stehen der Name und, falls ausgefüllt,
*Position/Zuordnung*. Darunter folgen die Quelle der Variable, die Antwortverarbeitung, ob es allgemeine Hinweise gibt,
und eine Tabelle der Codes mit Code, Bewertung (*Score*), Titel, Bedingungen und der Angabe, ob es eine Instruktion
gibt.

![Der Dialog Kodierung als Text](coding-as-text.png)

Der Schalter *Verkürzter Text-Modus* kürzt die Beschreibung für ein Kodierhandbuch: Die Code-Arten stehen in
Großbuchstaben, bei Übereinstimmungen stehen nur die Werte, reguläre Ausdrücke fehlen, und Regeln und Regelsätze werden
nicht nummeriert. *Schließen* merkt sich die gewählte Darstellung für den nächsten Aufruf; wird der Dialog mit Esc oder
einem Klick daneben geschlossen, bleibt die bisherige.
