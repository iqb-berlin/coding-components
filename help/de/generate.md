# Kodierung generieren

Der Zauberstab in der Werkzeugleiste der Kodierung (*Variableninformation / Kodierung generieren*) zeigt, was die
Aufgabe über die Variable meldet, und schlägt eine Kodierung dafür vor. Mit Leserechten ist er gesperrt.

## Der Dialog

Oben im Dialog steht die Variableninformation, etwa *Datentyp: String/Text* und *Mögliche Werte*. Meldet die Aufgabe,
dass es keine anderen Werte geben kann, steht dort auch *Es sind keine anderen als die gelisteten Werte möglich
(geschlossenes Format).* Darunter folgt im grauen Kasten *Vorschlag für Generieren des Kodierschemas:* mit den Eingaben,
die zur Variable passen.

![Der Dialog für eine Einfachauswahl](generate-single-choice.png)

*Generiere Kodierung* ersetzt die Kodierung der Variable durch den Vorschlag, ohne Rückfrage; darauf weist der Satz
*Achtung: Sollten Kodierinformationen bereits vorhanden sein, werden diese gelöscht.* hin. Ersetzt werden die Codes, die
Code-Anzeige, die Antwortverarbeitung und das Muster für Fragmente. Allgemeine Hinweise mit Inhalt bleiben, ebenso
*Position/Zuordnung* und *Seite*. *Schließen* schließt den Dialog, ohne etwas zu ändern.

Abgeleitete Variablen haben keine eigene Variableninformation. Bei *Wert kopieren* zeigt der Dialog die der ersten
Quelle; auch der Titel nennt dann die Quelle. Bei *Codes aneinanderhängen* sind die möglichen Werte die Kombinationen
der Codes der Quellen, wenn die Quellen zusammen weniger als 10 Codes haben; sonst schlägt der Dialog eine Texteingabe
vor. Bei den übrigen Methoden behandelt der Dialog den Wert als ganze Zahl. Ohne Quelle, und bei *Wert kopieren* aus
einer abgeleiteten Variable, meldet der Dialog *Für diese Variable ist keine Variableninformation verfügbar.*

## Die Vorschläge

Welcher Vorschlag erscheint, hängt von der Variable ab. Der erzeugte Richtig-Code hat die Nummer 1 und die Bewertung 1.

| Variable | Eingaben im Dialog | erzeugte Kodierung |
|---|---|---|
| Auswahl mit bis zu 20 Werten | *Bitte wählen Sie den Wert für 'Richtig':* als Liste, dazu *Langformat* | Code 1 trifft zu, wenn der gewählte Wert gegeben wird. Mit *Langformat* bekommt jede andere Option einen eigenen Falsch-Code; nummeriert wird wie bei Strg + Klick auf *Codes numerisch sortieren*, also etwa 41, 42 und so fort. |
| Auswahl mit mehr als 20 Werten | dieselbe Frage als Auswahlfeld | wie oben, ohne *Langformat* |
| Mehrfachauswahl | Liste der Werte, dazu *Ist die Reihenfolge wichtig?* | siehe unten |
| Mehrere Bereiche, die je ja oder nein melden, etwa bei einer Bildauswahl | *Hotspot-Auswahl pro Bereich (Ja/Nein)* mit einem Kästchen je Bereich | Code 1 trifft zu, wenn genau die angekreuzten Bereiche gewählt sind. |
| Ganze Zahl, Zahl in GeoGebra | *Übereinstimmung*, *Untere Grenze* und *Obere Grenze*; bei GeoGebra dazu *GeoGebra-Wert hinter '=' kodieren* | Code 1 mit den passenden Zahlregeln (siehe unten) |
| Texteingabe | ein Textfeld und *Soll der Textinput als Zahl interpretiert werden?* | Code 1 trifft zu, wenn die Antwort einer Zeile des Textfelds gleicht; als Zahl wie bei einer ganzen Zahl. |
| Mehrere Texteingaben in einer Variable | wie bei einer Texteingabe, dazu *Position*, wenn die Aufgabe die Positionen benennt | Code 1 bezieht sich auf die gewählte Position, sonst auf mindestens einen Wert. |
| Texteingabe in GeoGebra | *GeoGebra-Wert hinter '=' kodieren* und *Wie soll der GeoGebra-Wert kodiert werden?* mit *Zahl*, *Winkel*, *Punkt*, *Wahr/Falsch* und *Text* | Code 1 mit Regeln für die Art des Werts. Mit *GeoGebra-Wert hinter '=' kodieren* zählt nur der Teil hinter dem Gleichheitszeichen; dafür setzt der Schemer ein Muster für Fragmente. Beim *Punkt* zerlegt er den Wert in die x- und die y-Koordinate. |
| Wahr/Falsch-Wert in GeoGebra | *GeoGebra-Wert hinter '=' kodieren* und *Welcher Wert ist richtig?* | Code 1 mit *Wahr* oder *Falsch* |
| Rechenkästchen | *Welche Kodierstruktur soll erzeugt werden?* | siehe unten |

Für andere Variablen, etwa eine Zahl mit Nachkommastellen außerhalb von GeoGebra, meldet der Dialog *Für diese Variable
konnte kein Vorschlag zur Kodierung ermittelt werden.*, und *Generiere Kodierung* ist gesperrt.

### Mehrfachauswahl

Ohne *Ist die Reihenfolge wichtig?* werden die richtigen Werte in der Liste angeklickt. Code 1 trifft dann zu, wenn
einer der gewählten Werte angekreuzt ist; weitere Werte stören nicht.

![Der Dialog für eine Mehrfachauswahl](generate-multiple-choice.png)

Mit *Ist die Reihenfolge wichtig?* werden die Werte aus der linken Liste in die rechte gezogen, in der Reihenfolge, die
richtig ist. Code 1 trifft zu, wenn die Werte in dieser Reihenfolge an den ersten Positionen stehen; weitere Werte
dahinter stören nicht. Das Umschalten leert die Auswahl.

### Zahlen

Für eine Zahl wird entweder *Übereinstimmung* ausgefüllt oder mindestens eine Grenze. Ist *Übereinstimmung* ausgefüllt,
zählen die Grenzen nicht. Bei jeder Grenze gibt es zwei Felder: In der Zeile *Untere Grenze* stehen *Größer als* und
*Größer gleich*, in der Zeile *Obere Grenze* darunter *Kleiner als* und *Kleiner gleich*; je Grenze wird nur eines
gefüllt. Die Zeile *Wert für 'Richtig'-Code:* zeigt, was daraus wird, etwa *Bereich 4 / 6*, oder was fehlt, etwa *Bitte
eine gültige Zahl eintragen*. Solange dort ein Fehler steht, ist *Generiere Kodierung* gesperrt. Ein Komma wird wie ein
Punkt gelesen.

![Der Dialog für eine ganze Zahl](generate-number.png)

### Texteingaben

Im Textfeld steht je Zeile eine richtige Antwort. Mit *Soll der Textinput als Zahl interpretiert werden?* erscheinen
statt des Textfelds die Felder für Zahlen.

![Der Dialog für eine Texteingabe](generate-text.png)

### Rechenkästchen

Für ein Rechenkästchen gibt es zwei Kodierstrukturen:

- *Ergebniszeile automatisch prüfen*: Im Feld *Erwartetes Ergebnis* wird das Ergebnis eingetragen. Code 1 trifft zu,
  wenn genau dieses Ergebnis in der Ergebniszeile steht; leere Kästchen davor und dahinter stören nicht. Leerzeichen im
  Feld zählen nicht, und `-`, `*` und `/` stehen für die Rechenzeichen des Rechenkästchens.
- *Rechenweg manuell prüfen*: Es entstehen ein Richtig-Code 1, ein Teilweise Richtig-Code 2, ein Code 'zu prüfen' 3 und
  ein Falsch-Code 4 ohne Regeln, jeder mit einer Instruktion, und Allgemeine Hinweise für das Kodieren von Hand.

## Methode für Abschluss

Bei Texteingaben, ganzen Zahlen, allem aus GeoGebra und der Ergebniszeile eines Rechenkästchens wählt *Methode für
Abschluss*, was mit allen übrigen Antworten geschieht; vorgewählt ist *Alle anderen - Automatisch*, bei mehreren
Texteingaben in einer Variable *Alle anderen - Manuell*:

- *Alle anderen - Automatisch*: Der Code 0 *Falsch: Alle anderen Antworten - AUTOMATISCH* kodiert sie automatisch.
- *Alle anderen - Manuell*: Der Code 0 *Falsch: Alle anderen Antworten* steht beim Kodieren von Hand zur Wahl.
- *kein Abschluss*: Es gibt keinen Code für die übrigen Antworten.

Beide Codes 0 bekommen die Instruktion „Alle anderen Antworten“.

Bei den übrigen Vorschlägen legt der Schemer das selbst fest. Bei einer Auswahl nimmt er *Alle anderen - Automatisch*,
wenn die Aufgabe meldet, dass es keine anderen Werte geben kann, sonst *Alle anderen - Manuell*. Bei Bereichen mit ja
oder nein nimmt er *Alle anderen - Automatisch*; *Rechenweg manuell prüfen* bekommt keinen Code für die übrigen
Antworten.

![Die erzeugten Codes einer Einfachauswahl](generated-codes.png)

## Strg + Klick auf den Zauberstab

Wird beim Klick auf den Zauberstab die Strg-Taste gehalten, öffnet sich kein Dialog. Stattdessen bekommen die Codes ohne
Typ (*Code universell*) einen Typ nach ihrem Titel:

- Enthält der Titel „teilw“, wird der Code ein Teilweise Richtig-Code.
- Enthält er sonst „richtig“, wird er ein Richtig-Code.
- Enthält er sonst „falsch“, wird er ein Falsch-Code.

Groß- und Kleinschreibung zählen dabei nicht. Bei den Codes, die einen Typ bekommen, wird der Titel geleert; die übrigen
bleiben, wie sie sind. Danach werden alle Codes sortiert und neu nummeriert wie bei Strg + Klick auf *Codes numerisch
sortieren* (siehe [Codes](codes.html)); Cmd löst es nicht aus.
