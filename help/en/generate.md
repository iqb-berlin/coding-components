# Generating a coding

The magic wand in the toolbar of the coding (*Variableninformation / Kodierung generieren*, variable information /
generate coding) shows what the unit reports about the variable and suggests a coding for it. With read rights it is
locked.

## The dialog

At the top the dialog shows the variable information, for instance *Datentyp: String/Text* (data type) and *Mögliche
Werte* (possible values). If the unit reports that there can be no other values, it also says *Es sind keine anderen als
die gelisteten Werte möglich (geschlossenes Format).* (no values other than the listed ones are possible, closed
format). Below, the grey box *Vorschlag für Generieren des Kodierschemas:* (suggestion for generating the coding scheme)
holds the entries that fit the variable.

![The dialog for a single choice](generate-single-choice.png)

*Generiere Kodierung* (generate coding) replaces the coding of the variable by the suggestion, without asking; the
sentence *Achtung: Sollten Kodierinformationen bereits vorhanden sein, werden diese gelöscht.* (caution: coding
information that exists already is deleted) points this out. The codes, the code display, the response processing and
the pattern for fragments are replaced. General instructions with content stay, and so do *Position/Zuordnung* and
*Seite*. *Schließen* (close) closes the dialog without changing anything.

Derived variables have no variable information of their own. For *Wert kopieren* the dialog shows that of the first
source; the title then names the source as well. For *Codes aneinanderhängen* the possible values are the combinations
of the codes of the sources if the sources have fewer than 10 codes together; otherwise the dialog suggests a text
input. For the other methods the dialog treats the value as a whole number. Without a source, and for *Wert kopieren*
from a derived variable, the dialog reports *Für diese Variable ist keine Variableninformation verfügbar.* (no variable
information is available for this variable).

## The suggestions

Which suggestion appears depends on the variable. The correct code generated has the number 1 and the score 1.

| Variable | Entries in the dialog | Coding generated |
|---|---|---|
| Choice with up to 20 values | *Bitte wählen Sie den Wert für 'Richtig':* (choose the value for correct) as a list, with *Langformat* (long format) | Code 1 applies if the chosen value is given. With *Langformat* every other option gets a wrong code of its own; they are numbered as with Ctrl + click on *Codes numerisch sortieren*, so for instance 41, 42 and so on. |
| Choice with more than 20 values | the same question as a drop-down | as above, without *Langformat* |
| Multiple choice | list of the values, with *Ist die Reihenfolge wichtig?* (does the order matter?) | see below |
| Several areas that each report yes or no, for instance in a picture choice | *Hotspot-Auswahl pro Bereich (Ja/Nein)* (hotspot choice per area, yes/no) with a box for each area | Code 1 applies if exactly the ticked areas are chosen. |
| Whole number, number in GeoGebra | *Übereinstimmung*, *Untere Grenze* and *Obere Grenze* (match, lower limit, upper limit); for GeoGebra also *GeoGebra-Wert hinter '=' kodieren* (code the GeoGebra value after '=') | Code 1 with the fitting number rules (see below) |
| Text input | a text field and *Soll der Textinput als Zahl interpretiert werden?* (read the text input as a number?) | Code 1 applies if the response equals a line of the text field; as a number like a whole number. |
| Several text inputs in one variable | as for a text input, with *Position* if the unit names the positions | Code 1 refers to the chosen position, otherwise to at least one value. |
| Text input in GeoGebra | *GeoGebra-Wert hinter '=' kodieren* (code the GeoGebra value after '=') and *Wie soll der GeoGebra-Wert kodiert werden?* (how is the GeoGebra value to be coded?) with *Zahl*, *Winkel*, *Punkt*, *Wahr/Falsch* and *Text* (number, angle, point, true/false, text) | Code 1 with rules for the kind of value. With *GeoGebra-Wert hinter '=' kodieren* only the part after the equals sign counts; for this the Schemer sets a pattern for fragments. For *Punkt* it splits the value into the x and the y coordinate. |
| True/false value in GeoGebra | *GeoGebra-Wert hinter '=' kodieren* and *Welcher Wert ist richtig?* (which value is correct?) | Code 1 with *Wahr* or *Falsch* |
| Math table | *Welche Kodierstruktur soll erzeugt werden?* (which coding structure is to be generated?) | see below |

For other variables, for instance a number with decimals outside GeoGebra, the dialog reports *Für diese Variable konnte
kein Vorschlag zur Kodierung ermittelt werden.* (no suggestion could be found for this variable), and *Generiere
Kodierung* is locked.

### Multiple choice

Without *Ist die Reihenfolge wichtig?* the correct values are clicked in the list. Code 1 then applies if one of the
chosen values is ticked; further values do no harm.

![The dialog for a multiple choice](generate-multiple-choice.png)

With *Ist die Reihenfolge wichtig?* the values are dragged from the left list into the right one, in the order that is
correct. Code 1 applies if the values stand at the first positions in this order; further values behind them do no harm.
Switching empties the choice.

### Numbers

For a number either *Übereinstimmung* is filled in, or at least one limit. If *Übereinstimmung* is filled in, the limits
do not count. Each limit has two fields: the line *Untere Grenze* holds *Größer als* and *Größer gleich* (greater than,
at least), the line *Obere Grenze* below it *Kleiner als* and *Kleiner gleich* (less than, at most); only one of them is
filled for each limit. The line *Wert für 'Richtig'-Code:* (value for the correct code) shows what results, for instance
*Bereich 4 / 6* (range), or what is missing, for instance *Bitte eine gültige Zahl eintragen* (enter a valid number). As
long as an error stands there, *Generiere Kodierung* is locked. A comma is read like a point.

![The dialog for a whole number](generate-number.png)

### Text inputs

The text field holds one correct response per line. With *Soll der Textinput als Zahl interpretiert werden?* the fields
for numbers appear instead of the text field.

![The dialog for a text input](generate-text.png)

### Math tables

For a math table there are two coding structures:

- *Ergebniszeile automatisch prüfen* (check the result line automatically): the result is entered in the field
  *Erwartetes Ergebnis* (expected result). Code 1 applies if exactly this result stands in the result line; empty boxes
  before and after it do no harm. Spaces in the field do not count, and `-`, `*` and `/` stand for the operators of the
  math table.
- *Rechenweg manuell prüfen* (check the working by hand): a correct code 1, a partly correct code 2, a code 'zu prüfen'
  (to check) 3 and a wrong code 4 are created without rules, each with an instruction, plus general instructions for
  coding by hand.

## Methode für Abschluss

For text inputs, whole numbers, everything from GeoGebra and the result line of a math table, *Methode für Abschluss*
(method for closing) chooses what happens to all other responses; *Alle anderen - Automatisch* is preset, for several
text inputs in one variable *Alle anderen - Manuell*:

- *Alle anderen - Automatisch* (all others, automatic): the code 0 *Falsch: Alle anderen Antworten - AUTOMATISCH* codes
  them automatically.
- *Alle anderen - Manuell* (all others, by hand): the code 0 *Falsch: Alle anderen Antworten* is on offer when coding by
  hand.
- *kein Abschluss* (no closing): there is no code for the other responses.

Both codes 0 get the instruction “Alle anderen Antworten” (all other responses).

For the other suggestions the Schemer decides this itself. For a choice it takes *Alle anderen - Automatisch* if the
unit reports that there can be no other values, otherwise *Alle anderen - Manuell*. For areas with yes or no it takes
*Alle anderen - Automatisch*; *Rechenweg manuell prüfen* gets no code for the other responses.

![The codes generated for a single choice](generated-codes.png)

## Ctrl + click on the magic wand

If the Ctrl key is held while clicking the magic wand, no dialog opens. Instead the codes without a type (*Code
universell*) get a type from their title:

- If the title contains “teilw”, the code becomes a partly correct code.
- Otherwise, if it contains “richtig”, it becomes a correct code.
- Otherwise, if it contains “falsch”, it becomes a wrong code.

Upper and lower case do not count. The codes that get a type have their title emptied; the others stay as they are. Then
all codes are sorted and numbered anew as with Ctrl + click on *Codes numerisch sortieren* (see [Codes](codes.html));
Cmd does not trigger it.
