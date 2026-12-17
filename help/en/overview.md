# Overview

The Schemer sets, for every variable of a unit, how its responses are coded: which codes there are, how they are
scored, and by which rules or instructions a response gets its code. All codings of a unit together make up its coding
scheme. In the studio the Schemer is found in the tab *Kodierung* (coding) of a unit. The Schemer speaks German only;
this help names each label as it stands on the screen, followed by a translation in brackets.

![The Schemer: the variable list on the left, the coding of the chosen variable on the right](schemer.png)

## Layout

The variable list stands on the left, the coding of the variable chosen in the list on the right. A click on a name in
the list chooses the variable, which is then highlighted.

The coding on the right has three parts:

- the head with the fields *Position/Zuordnung* (position/assignment) and *Seite* (page), the button
  *Basis-/Ableitungsparameter* (base/derivation parameters) with the display below it and the card
  *Allgemeine Hinweise* (general instructions);
- the toolbar and the bar *Code hinzufügen* (add code);
- the codes.

When the Schemer is narrower than about 650 pixels, the list stands above the coding instead of beside it.

## The variable list

![The variable list with markers and the buttons below it](variable-list.png)

The list has two groups:

- *Basisvariablen* (base variables) come from the unit: the elements that produce responses provide them. Their name
  comes from the editor and is changed there. When an element of that kind is added to the unit, its variable is in the
  list the next time the Schemer opens.
- *Abgeleitete Variablen* (derived variables) are created in the Schemer. They form a value from other variables, for
  example the sum of their scores.

Within each group the names are sorted alphabetically, regardless of upper and lower case. Digits are compared
character by character, so `v10` comes before `v2`. Variables that the unit reports as having no value are not in the
list (see [Managing variables](variables.html)). If the unit has no base variables at all, the list is replaced by the
message *Es sind keine Basis-Variablen definiert. …* (no base variables are defined); then elements that produce
responses are added in the editor first.

On opening, the first derived variable is chosen; without derived variables, the first base variable.

Below the list stand five buttons. They and the menu *Weitere Aktionen* (more actions) are described in the chapter
[Managing variables](variables.html).

## Markers

A coloured square may stand before a name. It shows whether the coding of the variable has problems; its tooltip names
the level:

| Marker | Tooltip | Meaning |
|---|---|---|
| red | Probleme, die das Kodieren verhindern (problems that prevent coding) | Responses to this variable cannot be coded as it is. |
| yellow | Warnungen (können ignoriert werden) (warnings, may be ignored) | Coding works, but probably not as intended, for instance because the variable has no codes yet. |
| none | Keine Probleme (no problems) | |

Which problems there are in detail is shown by *Prüfe Syntax Kodierschema* (check coding scheme syntax) in the menu
*Weitere Aktionen* (see [Checking](check.html)).

## Reading and editing

Whether the coding may be changed is decided by the host; in the studio it depends on the role in the workspace. Who
may only read sees the coding as when editing, only without the bar *Code hinzufügen* (add code) and without the
buttons for sorting and pasting codes. All other buttons, menu entries and fields that change something are locked.
Viewing, checking and exporting remain possible.

The Schemer reports every change to the host at once. In the studio it is saved with the unit.

## Info

*Info* in the menu *Weitere Aktionen* opens a short description of the Schemer. It also names the version of the format
the coding scheme is stored in. Older coding schemes are taken over and stored in the current format the next time
they are saved.

![The dialog Info](info-dialog.png)

## Examples

How typical tasks are coded, such as a multiple choice, a short answer or a matching, is shown by the guide
[Kodierschema](https://iqb-berlin.github.io/tba-info/tasks/coding-scheme/) on tba-info (in German), with the pages
[Elemente und Variablen](https://iqb-berlin.github.io/tba-info/tasks/coding-scheme/steps.html),
[Basisfälle](https://iqb-berlin.github.io/tba-info/tasks/coding-scheme/basic.html) and
[Sonderfälle](https://iqb-berlin.github.io/tba-info/tasks/coding-scheme/extended.html).
