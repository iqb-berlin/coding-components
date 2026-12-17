# Head of a variable

Above the codes stands the head of the chosen variable. It describes the variable as a whole: where it stands in the
unit, where its value comes from and what generally matters when coding it. Below it stands the toolbar.

![The head of the variable begruendung](head.png)

## Position/Zuordnung and Seite

*Position/Zuordnung* (position/assignment) takes a free text that places the variable in the unit, for instance “part
b”. It also appears in the title of *Kodierung als Text* (see below).

*Seite* (page) takes the page number of the variable in the test; the tooltip says so too. The Schemer checks neither
field.

## Basis-/Ableitungsparameter

The button *Basis-/Ableitungsparameter* (base/derivation parameters) opens a dialog with the parameters of the variable.
Below it the head shows what is set: for a base variable the ticked options with a check mark, for a derived variable
also the derivation method and the sources, for the solver the expression as well. The chapter
[Derived variables](derived.html) describes the dialog of a derived variable.

For a base variable the dialog shows its name, which cannot be changed here, and three options:

| Option | Effect |
|---|---|
| *Angezeigt = Wert geändert* (displayed = value changed) | A response that was displayed but not worked on is coded as if it had been changed. |
| *Nicht erreicht = Wert geändert* (not reached = value changed) | The same for a response whose element was not reached. |
| *Leerer Antwortwert ist gültig* (empty response value is valid) | An empty response is coded. Without this option it counts as invalid. |

Empty means an empty text or an empty list here. The options act one after the other: a displayed response with an empty
value becomes a changed one with *Angezeigt = Wert geändert* and then counts as invalid without *Leerer Antwortwert ist
gültig*.

![The dialog Basis-/Ableitungsparameter of a base variable](base-parameters-dialog.png)

## Allgemeine Hinweise

The card *Allgemeine Hinweise* (general instructions) takes instructions that apply to all codes of the variable, for
instance what to look for when coding by hand. The pen (*Allgemeine Hinweise ändern*, change general instructions) opens
a text editor (see [Writing instructions](instructions.html)). While the mouse is over the header of the card, an X
appears on the right (*Allgemeine Hinweise komplett löschen*, delete general instructions completely); clicking it
deletes the instructions without asking.

## The toolbar

![The toolbar with the bar Code hinzufügen](coding-toolbar.png)

| Button | Tooltip | described in |
|---|---|---|
| magic wand | *Variableninformation / Kodierung generieren* (variable information / generate coding) | chapter [Generating a coding](generate.html) |
| three toggles | *Regeln und Instruktionen*, *Nur Regeln*, *Nur Instruktionen* (rules and instructions, rules only, instructions only) | [Codes](codes.html) |
| sheet | *Kodierung als Text* (coding as text) | below |
| circle with a cross | *Variable deaktivieren* (deactivate variable) | [Managing variables](variables.html) |

Beside or below it stands the bar *Code hinzufügen* (add code). The chapter [Codes](codes.html) describes it.

## Kodierung als Text

*Kodierung als Text* (coding as text) describes the coding of the variable in words. The title holds the name and, if
filled in, *Position/Zuordnung*. Below follow the source of the variable, the response processing, whether there are
general instructions, and a table of the codes with code, score, title, conditions and whether there is an instruction.

![The dialog Kodierung als Text](coding-as-text.png)

The switch *Verkürzter Text-Modus* (shortened text mode) shortens the description for a coding manual: the kinds of code
are in capitals, matches list only the values, regular expressions are left out, and rules and rule sets are not
numbered. *Schließen* (close) keeps the chosen form for the next time; if the dialog is closed with Esc or a click
beside it, the previous form stays.
