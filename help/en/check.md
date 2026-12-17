# Checking

The Schemer checks the coding with every change. It shows the result in two ways: as a marker before the names in the
variable list and as a list of all problems.

## Markers

A red square before a name stands for *Probleme, die das Kodieren verhindern* (problems that prevent coding), a yellow
one for *Warnungen (können ignoriert werden)* (warnings, can be ignored). Without a square the variable has *Keine
Probleme* (no problems). If a variable has both, it shows red. More on this is in the chapter [Overview](overview.html).

## Prüfe Syntax Kodierschema

*Prüfe Syntax Kodierschema* (check syntax of coding scheme) in the menu *Weitere Aktionen* opens the dialog
*Kodierschema prüfen* (check coding scheme). It lists the variables with problems ordered by name (capital letters
before small ones), below each one a line per problem with a red or yellow stripe. If the problem concerns a certain
code, *Code:* and its number stand on the right. If there are no problems, it says *keine Probleme gefunden.* (no
problems found). The dialog is available with read rights as well.

![The dialog Kodierschema prüfen](problems-dialog.png)

The problems do not prevent saving: a coding with red markers goes to the host as well.

## The kinds of problem

| Message | Level | arises when | removed by |
|---|---|---|---|
| *Ohne Codes und nicht abgeleitet. (Wert kopiert)* (no codes and not derived, value copied) | yellow | the variable has no codes and its value does not go into another variable via *Wert kopieren* either | creating codes |
| *Anzahl der Code-Parameter ungültig.* (number of code parameters invalid) | red | a rule has too many or too few entries; this only comes from imported data or data changed by hand | deleting the rule and creating it anew |
| *Quelle nicht gefunden. (Basisvariable nicht in Definition oder Ableitung ohne Quelle)* (source not found) | red | a derived variable has no source or a source that no longer exists, or a base variable no longer belongs to an element of the unit | choosing sources via *Basis-/Ableitungsparameter*; deleting an orphaned base variable |
| *Ungültige Quelle.* (invalid source) | red | a deactivated base variable belongs to an element that has a value; as deactivated variables are not in the list, only this dialog shows it | bringing the variable back with *Aktiviere Basisvariable ohne Wert* |
| *Ungültiger regulärer Ausdruck in der Regel.* (invalid regular expression in the rule) | red | a *Regulärer Ausdruck* cannot be read, for instance `(Licht` | correcting the expression |
| *Ungültiger Parameter in der Regel.* (invalid parameter in the rule) | red | a number rule is empty or holds no number, so also right after it is created; a rule refers to a fragment but the variable has no pattern for fragments; a number or true/false rule belongs to a value that is neither number nor truth value nor text, for instance a math table response in JSON format | entering the number, setting the pattern or changing the rule |
| *Ungültiger numerischer Bereich in der Regel.* (invalid numeric range in the rule) | red | a limit of *Bereich* is missing or the lower one is greater than the upper one | correcting the limits |
| *Ungültige Position im Werte-Array im Regelsatz.* (invalid position in the value array in the rule set) | red | a rule set refers to a position although the variable has only one value, or to a position that does not exist | changing the reference |
| *Eine Ableitung sollte mehr als eine Quelle haben.* (a derivation should have more than one source) | yellow | a derived variable has exactly one source, except with *Wert kopieren* | adding a source if that is what is meant |
| *Es wurde ein Wert kopiert, aber nicht von einer Basisvariablen.* (a value was copied, but not from a base variable) | yellow | *Wert kopieren* has a derived variable as its source | choosing a base variable as the source |
| *Es wurde ein Wert kopiert, aber es gibt mehr als eine Quelle.* (a value was copied, but there is more than one source) | yellow | *Wert kopieren* has several sources; only the first counts | removing the other sources |
| *Eine Quellreferenz bezeichnet mehrere Variablen.* (a source reference names several variables) | red | the name of a source fits several variables | making the names unique (see [Conflicts and repair](conflicts.html)) |
| *Zyklische Ableitung: Diese Variable ist Teil eines Ableitungszyklus.* (cyclic derivation) | red | derived variables depend on each other in a circle; the Schemer itself does not allow this, it only comes from loaded data | removing a source from the circle |

## Showing the coding scheme

*Zeige Kodierschema* (show coding scheme) in the menu *Weitere Aktionen* shows the whole coding scheme in the dialog
*Kodierschema* as text in JSON format. The button at the top right copies it to the clipboard and reports *In
Zwischenablage kopiert* (copied to clipboard).

![The dialog Kodierschema](coding-scheme-dialog.png)
