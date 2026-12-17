# Rules and rule sets

The rules of a code set which responses it applies to. They stand in a rule set; for variables with several values a
code can have several rule sets. Residual codes show no rules (see [Codes](codes.html)).

![Two rules of a code, joined with ODER](rules.png)

## Adding, changing and deleting rules

A new code starts with a rule *Übereinstimmung* (match, Zeichen/Text) and an empty field. The + below the rules (*Regel
hinzufügen*, add rule) opens a menu with all kinds of rule, ordered by *Zeichen/Text* (characters/text), *Numerisch*
(numeric) and *Logisch* (logical); below stand *Leere Eingabe* and *Technisch 'null'*. If a rule set has no rule, it
shows *Keine Regeln gesetzt.* (no rules set).

![The menu of the kinds of rule](rule-menu.png)

The sign on the left of a rule (*Regel ändern*, change rule) opens the same menu; the chosen kind replaces the previous
one. The text entered is kept when changing between the two text rules and the numeric *Übereinstimmung*; otherwise the
field is emptied. When the mouse is over a rule, the bin (*Regel löschen*, delete rule) appears on the right; deleting
does not ask. The tooltip over a rule describes its kind.

## The kinds of rule

| Group | Rule | Entry | applies when |
|---|---|---|---|
| Zeichen/Text | *Übereinstimmung* (match) | one value per line | the response equals one of the values exactly |
| Zeichen/Text | *Regulärer Ausdruck* (regular expression) | one expression per line | one of the expressions occurs in the response |
| Numerisch | *Übereinstimmung* (match) | one number per line | the response is one of these numbers |
| Numerisch | *Bereich* (range) | two numbers | the response lies between both, the limits included |
| Numerisch | *Größer gleich*, *Größer als*, *Kleiner als*, *Kleiner gleich* (at least, greater than, less than, at most) | one number | the response fits the comparison with the number |
| Logisch | *Wahr* (true) | – | the response is true: `true` or 1 |
| Logisch | *Falsch* (false) | – | the response is false: `false` or 0 |
| | *Leere Eingabe* (empty input) | – | the response is an empty text or an empty list |
| | *Technisch 'null'* (technically null) | – | the response has the value `null`, which some elements give for a certain state |

*Übereinstimmung* compares the whole response: “Licht” does not apply to “Licht und Wasser”. Whether upper and lower
case and spaces count is set by the response processing (see [Response processing and fragments](processing.html)).

A *Regulärer Ausdruck* only has to occur in the response: `\bLicht` also applies to “Licht und Wasser”. If it is to
describe the whole response, it begins with `^` and ends with `$`. Of the response processing only
*Groß-/Kleinschreibung ignorieren* acts here. Each line of the field is an expression of its own; an empty line is an
empty expression and applies to every response that is not empty. This also holds for an empty line at the end of the
field.

The numeric rules read the response as a number. Spaces are skipped, and a comma counts like a point: “4,5” and “ 4.5 ”
are both 4.5. If the response is not a number, for instance “4,5 cm”, or if it is empty, no numeric rule applies. A
decimal number is entered into the fields of the rules with a point, for instance `4.5`.

If a rule shows *Veraltete Bereichsregel gesetzt, aktuelle im Menü auswählen!* (outdated range rule, choose the current
one in the menu), it comes from an older version of the Schemer. It is replaced by *Bereich* via *Regel ändern*; both
limits are entered anew then. The old rule left out the lower limit, *Bereich* includes it.

## Several rules

If a rule set has more than one rule, the toggle *Verknüpfung der Regeln* (joining of the rules) stands below the rules:

- *ODER* (or): the rule set applies if one of its rules applies. A new rule set is set like this.
- *UND* (and): the rule set applies if all of its rules apply.

## Rule sets

For a variable with several values, such as a list or a multiple choice, the rules of a code stand in rule sets. Above
them stands the heading *Regelsätze* (rule sets); they are numbered.

![Two rule sets of a variable with several values](rule-sets.png)

- The + below the rule sets (*Regelsatz hinzufügen*, add rule set) appends a rule set with an empty *Übereinstimmung*.
- The red sign on the right of a rule set (*Regelsatz löschen*, delete rule set) deletes it without asking.
- From two rule sets on, the toggle *Verknüpfung der Regelsätze* (joining of the rule sets) stands at the top: with
  *ODER* the code applies if one of its rule sets applies, with *UND* if all apply. A new code is set to *UND*; if the
  rule sets are meant as alternatives, it is switched to *ODER*.

A code of a variable with a single value can have several rule sets as well, for instance from an import. The Schemer
then shows them in the same way but offers no +.

## Reference to the values

For a variable with several values, a button with *A* and the reference (*Position im Werte-Array ändern*, change
position in the value array) stands on the left below the number of each rule set that has a rule. It opens a dialog in
which it is chosen what the rules of the rule set refer to:

| Reference | Button | The rule set applies when |
|---|---|---|
| *Alle vorhandenen Werte müssen passen* (all present values must fit) | A A | every value of the response meets the rules; one more value that does not fit prevents the match |
| *Mindestens ein Wert muss passen* (at least one value must fit) | A O | at least one value meets the rules; further values that do not fit do no harm |
| *Summe* (sum) | A S | the sum of the values meets the rules; what is not a number counts as 0 |
| *Länge* (length) | A L | the number of values meets the rules |
| *Bestimmte Position* (certain position) | A 1, A 2 … | the value at this place meets the rules; counting starts at 1 |

![The dialog Position im Werte-Array ändern](array-reference-dialog.png)

A new rule set refers to all present values. The numeric rules fit *Summe* and *Länge*. For *Alle vorhandenen Werte
müssen passen* and *Mindestens ein Wert muss passen* the dialog explains the choice below the list with an example.

Older rule sets have no reference yet; their button shows *A Bisher* (so far). For them the dialog offers *Bisherige
Auswertung beibehalten* (keep the previous evaluation) as well: each rule needs only one fitting value, and with *UND*
the rules may apply to different values. This stays so until another reference is saved.

## Reference to fragments

If a pattern for fragments is entered for the variable (see [Response processing and fragments](processing.html)), a
button with *F* and the reference (*Fragment ändern*, change fragment) stands on the right of each rule. In the dialog
it is chosen whether the rule applies to *Irgendeines* (any) of the fragments or to a *Spezielles* (specific) one, whose
number is then entered; counting starts at 1.

## With read rights

Whoever may only read the unit sees the rules but cannot change them. The toggles *ODER*/*UND* and the buttons for the
reference to the values are missing then; the reference to a fragment stands as text beside the rule.
