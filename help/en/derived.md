# Derived variables

A derived variable forms its value from other variables, its sources. It is created with the button + below the list
(see [Managing variables](variables.html)) and changed afterwards with the button *Basis-/Ableitungsparameter*
(base/derivation parameters) in the head. It codes its value with codes of its own, like any other variable.

## The dialog

![The dialog Basis-/Ableitungsparameter of the variable wahl_mit_grund](derive-dialog.png)

- *Name*: the name of the variable. It can be renamed here as well; the rules of [Managing variables](variables.html)
  apply.
- *Quell-Variablen* (source variables): the sources. *Alle auswählen* (select all) ticks all that are offered. All
  variables are offered except the variable itself, base variables without value and variables derived from it.
- *Ableitungsmethode* (derivation method): how the sources become the value (see below).
- Below stand the options of the chosen method and, for some methods, a note.

*Speichern* (save) is locked until the name is valid, a method is chosen and at least one source is ticked. If the new
name is taken already, the Schemer reports it only after *Speichern*, with *Variable umbenennen - Fehler* (rename
variable – error); the changes made in the dialog are lost.

If the new sources turn a variable with several values into one with a single value and its rule sets have array
references, the Schemer asks *Arraybezüge entfernen?* (remove array references?). *Entfernen und speichern* (remove and
save) removes the array references and saves the changes; *Abbrechen* (cancel) discards all changes of the dialog (see
chapter [Rules and rule sets](rules.html)).

## The methods

| Method | Value |
|---|---|
| *Wert kopieren* (copy value) | the value of the source, so that the same response can be coded a second time with other codes |
| *Codes aneinanderhängen* (concatenate codes) | the codes of the sources joined by `_`, for instance `1_0`; where a source has no code, `?` stands |
| *Codes summieren* (sum of codes) | the sum of the codes of the sources |
| *Bewertung summieren* (sum of scores) | the sum of the scores of the sources |
| *Auf Einzigartigkeit prüfen* (check for uniqueness) | true if no two sources have the same value, false otherwise |
| *Mathematischer Ausdruck (Solver)* (mathematical expression) | the result of an expression over the values of the sources (see below) |
| *Manuell* (manual) | no value; the variable is coded by hand from its sources |

*Wert kopieren* is meant for exactly one base variable as its source. With more than one source, or a source that is not
a base variable, the variable is marked yellow. The other methods are marked yellow when they have only one source.

A derivation from codes or scores is formed only once its sources are coded. If a source still has to be coded by hand,
the derivation waits for it.

## The options

| Method | Options |
|---|---|
| *Codes aneinanderhängen* | *Sortiere Werte* (sort values) sorts the codes as text, so `10` before `2`, before they are joined. In addition the three options for partly worked tasks. |
| *Codes summieren*, *Bewertung summieren* | the three options for partly worked tasks |
| *Auf Einzigartigkeit prüfen* | *Alle Leerzeichen entfernen* (remove all spaces), *Überflüssige Leerzeichen entfernen* (remove needless spaces), *In Zahl umwandeln* (convert to a number), *In Kleinbuchstaben umwandeln* (convert to lower case): they make the values alike before they are compared. *In Zahl umwandeln* turns every value that is not a number into 0; two different texts then count as equal. |
| *Manuell* | *Angezeigt = Wert geändert*, *Nicht erreicht = Wert geändert*: they act on the sources. With them a displayed or unreached source does not hold the variable up; without them the variable gets a status such as *displayed* or *invalid*. |

The three options for partly worked tasks apply to tasks that were worked on only in part. Without them a sum is formed
only when all sources are coded. With them, depending on the option, a displayed, an empty invalid or an unreached
source counts as 0, or as `x` when concatenating (for instance `0_x`). This holds only if at least one source is
regularly coded; a task not worked on at all keeps its status. The note in the dialog gives the details.

## Solver

With *Mathematischer Ausdruck (Solver)* the variable computes its value from an expression.

![The dialog with the method Solver and a test](solver-dialog.png)

- *Ausdruck für Solver* (expression for the solver) takes the expression. A source is inserted with `${name}`, for
  instance `${tabelle_z1} + ${tabelle_z2}`.
- The button in the field (*Quellvariable einfügen*, insert source variable) offers the ticked sources and inserts the
  chosen one at the cursor; for a source with fragments also single fragments, for instance `${bruch[0]}`.
- If the expression names a variable that is not ticked as a source, a warning with its name appears. *Speichern* stays
  possible, but when coding, the derivation then ends with an error for every response. The same holds for an empty
  expression and for a result that is not a number, for instance a comparison such as `${a} > 3`.
- *Solver-Test*: there is a field for a test value for each source. *Testen* (test) computes the expression with these
  values and shows the result or the error; with `INC` it shows that the coding stays incomplete.
- The *Syntaxhilfe für Solver-Ausdrücke* (syntax help for solver expressions) gives the notation with examples. The
  expression is evaluated with math.js; *math.js-Syntax öffnen* (open math.js syntax) shows its description in a new
  tab.

After the name of a source it can be stated what happens with an empty or non-numeric value:
`${name:empty:non-numeric}`. Possible are `INC` (the variable stays incomplete), `ERROR` (error) or a number that takes
the place of the value. Without a statement `ERROR` applies.

These statements apply to sources whose value was changed. If a source was only displayed or not reached, nothing is
computed, not even with a number as replacement; the variable then gets a status such as *displayed* or *invalid*. For a
field not worked on to count as empty, the source needs the option *Angezeigt = Wert geändert*, for an unreached one
*Nicht erreicht = Wert geändert* (see [Head of a variable](head.html)).

## Missing sources

If a derived variable lacks a source, for instance because it was deleted, its coding shows the note *Fehlende Quellen:
…* (missing sources) at the top, with the internal identifiers of the missing sources; for a derived source this is an
identifier such as `d_1712345678`, not its name. The coding is kept; the fitting sources are chosen in the dialog. For
the solver the references in the expression are replaced as well and checked with *Testen*. Until then the variable is
marked red.

If a derived variable has no source left, the head shows *Keine Quelle definiert.* (no source defined) instead of the
sources.
