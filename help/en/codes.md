# Codes

Below the toolbar stand the codes of the variable. Each code sets which responses get it and how they are scored.

![The codes of the variable auswahl](codes.png)

When coding, the codes are checked from top to bottom. A response gets the first code whose rules apply to it. If none
applies, the residual code decides (see below); without a residual code the response is coded by hand. Without codes the
area shows *Derzeit sind keine Codes definiert.* (no codes are defined at present).

## Kinds of code

The bar *Code hinzufügen* (add code) has a button for each kind of code; its tooltip names the kind.

| Icon | Tooltip | Code |
|---|---|---|
| two green ticks | *Richtig-Code* (correct code) | correct; a new code has the score 1 |
| one green tick | *Teilweise Richtig-Code* (partly correct code) | partly correct |
| blue question mark | *Code 'zu prüfen'* (code “to check”) | to check |
| yellow struck-out ticks | *Falsch-Code* (wrong code) | wrong; the field *Bewertung* (score) is locked |
| empty box | *Code universell* (universal code) | without a fixed meaning; it has a field *Code-Titel* (code title) |
| grey box with a cross | *Absichtlich unvollständig* (intentionally incomplete) | residual code: the response counts as intentionally incomplete. |
| black cross | *Falsch: Alle anderen Antworten* (wrong: all other responses) | residual code for coding by hand |
| red cross | *Falsch: Alle anderen Antworten - AUTOMATISCH* (wrong: all other responses – automatic) | residual code: the response gets it automatically. |

A new code is placed among the codes of its kind. Its code is the number of its kind in this list (1 for correct, 2 for
partly correct …) or, if there is a code of its kind already, the next number. If that number is taken, it gets the
highest number present plus 1. A residual code usually gets 0.

## Residual codes

A variable has at most one residual code. When a second one is added, the Schemer reports *Es existiert bereits ein Code
für 'Alle anderen Antworten'.* (a code for “all other responses” exists already). A residual code shows no rules.

- *Falsch: Alle anderen Antworten - AUTOMATISCH* and *Absichtlich unvollständig* are given to every response that no
  other code applies to. Every response is then coded automatically; instructions for coding by hand are no longer
  needed. If another code has one all the same, a red error sign with this note stands by it. With the method Solver the
  automatic residual code shows an instruction preset to “Alle anderen Antworten” (all other responses); the error sign
  about the automatic residual code is left out there.
- *Falsch: Alle anderen Antworten* is not given automatically. Responses that no code applies to are coded by hand; this
  code is then one of the choices, with its instruction.

With the button *Schalte Wert ungültig* (switch value to invalid) beside a residual code, it gives the status invalid
instead of a code. The code then shows *Kein Code wird vergeben, sondern Status 'ungültig'/'INVALID'.* (no code is
given, but the status invalid). *Schalte Wert gültig* (switch value to valid) undoes this; the code then gets 0 or, if 0
is taken, the highest number plus 1.

![A residual code switched to invalid](invalid-code.png)

## A code in detail

- The button on the left shows the kind of the code. It opens a menu in which the kind is changed; the code keeps its
  number. The residual codes are locked there when the variable has an automatic residual code or *Absichtlich
  unvollständig* already.
- *Code* is the number a response gets. If the same number occurs twice in the variable, the field has an orange border.
- *Bewertung* (score) is the number of points. If it is greater than 0, the field has a green border. Residual codes
  have no field *Bewertung*.
- The rules set which responses the code applies to (see chapter [Rules and rule sets](rules.html)).
- *Instruktionen für manuelles Kodieren* (instructions for manual coding) explain when the code is given by hand. The
  pen opens a text editor (see [Writing instructions](instructions.html)). If there is an instruction and the mouse is
  over its header line, an X appears; it deletes the instruction without asking.
- On the right stand *Code kopieren* (copy code, two sheets) and *Code löschen* (delete code, bin). Deleting does not
  ask.

## Code display

The three toggles in the toolbar set what each code shows:

| Tooltip | Display |
|---|---|
| *Regeln und Instruktionen* (rules and instructions) | the rules and the instruction, side by side or, when the Schemer is narrow, one below the other |
| *Nur Regeln* (rules only) | only the rules |
| *Nur Instruktionen* (instructions only) | only the instruction |

Rules and instructions that are not shown at the moment are kept. The setting belongs to the variable. Switching alone
does not count as a change; the setting is saved with the next change of the unit.

## Sorting, copying, pasting

Above the codes stand the heading *Codes* and two buttons:

- *Codes numerisch sortieren* (sort codes numerically, two arrows) sorts the codes by kind and, within a kind, by code.
  With Ctrl + click the codes are numbered anew: if a kind has several codes, they get 11, 12 … (for correct), 21, 22 …
  (for partly correct) and so on, with more than nine codes of a kind three digits, for instance 101, 102 … A single
  code gets the number of its kind, a single residual code 0; *Absichtlich unvollständig* keeps its number. Ctrl is held
  down for this; Cmd does not trigger it.
- *Code einfügen* (paste code, clipboard) pastes the code copied last. It gets a new number and keeps everything else.
  The copied code stays stored in the browser tab, also when the variable or the unit changes. The button is locked as
  long as nothing is copied, or when a residual code would be pasted where there is one already.

If the code may not fit the variable, the Schemer asks *Code einfügen?* (paste code?) and names the reason, for instance
*Der Code enthält numerische Regeln.* (the code contains numeric rules) for a variable whose values are not numbers.
*Trotzdem einfügen* (paste anyway) pastes it. If this causes new problems, the Schemer shows them afterwards under *Code
eingefügt* (code pasted).

![The question when pasting a code](paste-warning-dialog.png)

On the right above the codes stands the button *Antwortverarbeitung und Fragmente* (response processing and fragments,
see chapter [Response processing and fragments](processing.html)).
