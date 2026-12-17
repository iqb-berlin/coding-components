# Response processing and fragments

The response processing sets how a response is made alike before it is compared with the rules, for instance without
regard to upper and lower case. Fragments split a text response into parts that single rules refer to.

## The dialog

The button *Antwortverarbeitung und Fragmente* (response processing and fragments) stands on the right above the codes.
Below it the Schemer shows what is set: each ticked option with a check mark and the pattern for fragments. The button
opens a dialog with the options under *Allgemeine Parameter für die Verarbeitung der Antwort* (general parameters for
the processing of the response) and the field *Fragment(e)* (fragments). *Speichern* (save) takes over the setting,
*Abbrechen* (cancel) discards it.

![The dialog Antwortverarbeitung und Fragmente](processing-dialog.png)

## The options

| Option | Effect |
|---|---|
| *Groß-/Kleinschreibung ignorieren* (ignore upper/lower case) | For *Übereinstimmung* and *Regulärer Ausdruck* upper and lower case do not count. |
| *Alle Leerzeichen entfernen* (remove all spaces) | For *Übereinstimmung* all spaces are removed from response and values: “Son nen licht” equals “Sonnenlicht”. |
| *Doppelte Leerzeichen entfernen* (remove double spaces) | For *Übereinstimmung* spaces at the beginning and end are dropped, and several spaces in a row count as one. |
| *Werte sortieren* (sort values) | The values of a variable with several values are sorted alphabetically before the comparison. This matters above all for the reference to a certain position. |
| *Für Kodierung komplette Unit-Ansicht erforderlich (Replay)* (coding needs the whole unit view) | Note for coding by hand: the response is looked at within the whole unit. |
| *Für Kodierung separate Datei erforderlich (Bild, Audio)* (coding needs a separate file, picture or audio) | Note for coding by hand: a file of its own belongs to the response. |
| *Erhöhter Schulungsaufwand* (more training needed) | Note for coding by hand: coding this variable needs more training. |

The three notes do not change the automatic coding. Number rules skip spaces anyway (see
[Rules and rule sets](rules.html)). *Kodierung als Text* names the ticked options as well.

## Fragments

The field *Fragment(e)* holds a regular expression with groups in round brackets. When coding, it is applied to the
response; what the groups of the first hit capture are the fragments 1, 2 and so on. With the pattern `(\d+)\s*(cm|mm)`
“etwa 5 cm” gives the fragments “5” and “cm”. For “etwa 5cm, dann 2 mm” only the first hit counts. With a pattern, all
rules of the variable check the fragments instead of the whole response. A rule without reference to a certain fragment
applies if it applies to one of the fragments: for “etwa 5 cm” *Übereinstimmung* with “cm” applies, with “5 cm” it does
not. If the response does not fit the pattern, there are no fragments, and no rule applies, not even *Leere Eingabe*.
For a variable with several values each value is split on its own.

The pattern itself tells upper and lower case apart even when *Groß-/Kleinschreibung ignorieren* is ticked; the option
acts only on the rules. If “5 CM” is to fit, the pattern names both spellings, for instance `(cm|CM)`.

As soon as a pattern is entered, every rule has a button *F* for the reference to a fragment (see
[Rules and rule sets](rules.html)). In the example below the code applies if the first fragment is at least 3 and the
second is “cm”.

![A code with rules on two fragments](fragments.png)
