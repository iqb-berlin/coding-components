# Managing variables

With the five buttons below the variable list and the menu *Weitere Aktionen* (more actions), derived variables are
created, renamed and deleted, and codings are copied, exported and imported. Base variables come from the unit; in the
Schemer they are deactivated and activated again, and orphaned ones deleted.

![The buttons below the variable list](list-buttons.png)

| Button | Tooltip | Effect |
|---|---|---|
| + | *Abgeleitete Variable hinzufügen* (add derived variable) | creates a new derived variable |
| Bin | *Variable(n) löschen* (delete variable(s)) | deletes derived and orphaned base variables |
| Pencil | *Variable umbenennen* (rename variable) | renames the chosen derived variable |
| Two sheets | *Kodierung kopieren* (copy coding) | transfers the coding of the chosen variable to others |
| Three lines | *Weitere Aktionen* (more actions) | opens the menu with the remaining actions |

## Adding a derived variable

*Abgeleitete Variable hinzufügen* opens the dialog of the same name. In it the *Name*, the *Quell-Variablen* (source
variables) and the *Ableitungsmethode* (derivation method) are entered; *Bewertung summieren* (sum of scores) is
preselected. What the methods do and which options they have is described in the chapter
[Derived variables](derived.html). *Speichern* (save) becomes available once the name is valid and at least one source
is chosen. The new variable then stands in the list and is chosen.

![The dialog Abgeleitete Variable hinzufügen](add-variable-dialog.png)

The name follows the same rules as when renaming (see below); the field itself points out an invalid character. If the
name is taken already, *Speichern* brings up the message *Neue Variable - Fehler* (new variable – error), and the
variable is not created; what was entered in the dialog is lost.

## Deleting variables

*Variable(n) löschen* opens the dialog *Variable/Kodierung löschen* (delete variable/coding). It offers the derived
variables. Base variables it offers only when the unit no longer lists them as variables with a value, above all
orphaned base variables: codings of elements that are no longer in the unit. The variables carry the same markers as
in the list. If the chosen variable is among them, it is ticked in advance; more can be ticked. *Löschen* (delete)
removes all ticked variables together with their coding.

![The dialog Variable/Kodierung löschen](delete-dialog.png)

The other base variables are not offered. When their element is removed in the editor, a base variable without codes
disappears by itself the next time the Schemer opens. One with codes stays in the list as an orphaned base variable,
marked red, until it is deleted here. A base variable that is not to be coded is deactivated instead (see below).

If another derived variable uses a deleted variable as its source, that source is missing afterwards: its marker turns
red, and its coding shows the note *Fehlende Quellen: …* (missing sources). *Löschen* asks no further question.

## Renaming a variable

*Variable umbenennen* is available only while a derived variable is chosen; base variables are renamed in the editor.
The dialog *Variable umbenennen* shows the current name, which *Speichern* replaces with the new one.

![The dialog Variable umbenennen](rename-dialog.png)

A name

- has at least one character,
- consists only of the letters A to Z and a to z, digits, `_` and `-`; umlauts, ß and spaces are not allowed,
- occurs only once among all variables of the unit, including those not in the list, regardless of upper and lower
  case.

If the new name breaks one of these rules, the message *Variable umbenennen - Fehler* (rename variable – error) gives
the reason, and the old name stays.

## Copying a coding

*Kodierung kopieren* transfers the coding of the chosen variable to other variables. The dialog
*Kodierung von "…" kopieren* (copy coding of "…") offers all other variables, with their markers. *Kopieren* (copy)
overwrites the coding of every ticked variable: its codes, the setting of the code display, its general instructions,
*Position/Zuordnung*, *Seite*, the response processing with its fragments, and the base parameters.

![The dialog Kodierung kopieren, with one target variable ticked](copy-dialog.png)

If the source or the target is a derived variable, the target keeps its kind, its derivation method, its sources and
its derivation parameters; everything else is copied.

Single codes are transferred with *Code kopieren* (copy code) and *Code einfügen* (paste code) at the codes.

## Deactivating a variable

A base variable whose responses are not to be coded is deactivated. To do so, it is chosen, and *Variable deaktivieren*
(deactivate variable) is clicked in the toolbar of the coding (a circle with a cross). After the question
*Deaktiviere Variable '…'* (deactivate variable '…'), *Deaktivieren* (deactivate) removes its coding, and it
disappears from the list.

![The question before deactivating](deactivate-dialog.png)

The button is locked while a derived variable is chosen, or when only one base variable is left in the list.

## Activating a base variable without value

Base variables without value are variables the unit reports as having no value, for instance for a button, and
deactivated base variables. They are not in the list.
*Aktiviere Basisvariable ohne Wert* (activate base variable without value) in the menu *Weitere Aktionen* opens the
dialog *Basisvariable ohne Wert aktivieren*. *Aktivieren* (activate) turns the ticked variables into base variables
again; they stand in the list, without codes.

![The dialog Basisvariable ohne Wert aktivieren](activate-dialog.png)

## The menu Weitere Aktionen

![The menu Weitere Aktionen](more-actions.png)

| Entry | Effect |
|---|---|
| *Info* | describes the Schemer and the format of the coding scheme (see [Overview](overview.html)) |
| *Aktiviere Basisvariable ohne Wert* (activate base variable without value) | brings deactivated base variables back (see above) |
| *Prüfe Syntax Kodierschema* (check coding scheme syntax) | lists all problems of the codings (see [Checking](check.html)) |
| *Zeige Kodierschema* (show coding scheme) | shows the whole coding scheme as text in JSON format, with a button to copy it (see [Checking](check.html)) |
| *Variable exportieren* (export variable) | saves the coding of a variable as a file (see below) |
| *Variable importieren* (import variable) | takes over such a file (see below) |
| *Ableitungen Liste* (list of derivations) | shows from which sources each derived variable is formed (see below); locked without derived variables |

## Exporting and importing a variable

Export and import transfer the coding of a variable to another unit.

- *Variable exportieren* opens a dialog in which a variable is ticked; the chosen one is ticked in advance. If several
  are ticked, only the one ticked first is exported. With *Export* the browser downloads the file `….variable.json`.
  Its name holds the internal identifier of the variable, not necessarily its name in the list.
- *Variable importieren* opens the browser's file selection for such a file. If the variable exists already, judged by
  its internal identifier, the Schemer asks *Variable überschreiben?* (overwrite variable?); *Überschreiben*
  (overwrite) replaces its coding with the file. Otherwise the variable is added.

Only the internal identifier is compared. A base variable therefore reaches its element only if the target unit has a
variable with the same internal identifier; otherwise it stands in the list as an orphaned base variable, marked red.
Derived variables keep the internal identifiers of their sources.

If the file does not fit, *Variable importieren - Fehler* (import variable – error) gives the reason, for example
*Ungültiges Import-Format.* (invalid import format) or *Import enthält ungültige oder nicht eindeutige
Variablenbezeichner.* (the import holds invalid or ambiguous variable identifiers). If the file is not JSON at all, the
message gives the browser's error.

## List of derivations

*Ableitungen Liste* shows one row per derived variable: its sources on the left, the variable itself on the right. A
derived variable without a source shows *(Keine Quellen)* (no sources) on the left. If the list cannot be drawn, it
reports *Darstellung nicht möglich: Zirkelbezug* (cannot be shown: circular reference). This happens when a derivation
refers to itself through others, but also when a derived variable lacks a source or a source is a base variable without
value.

![The dialog Ableitungen Liste](derivations-dialog.png)

## With read rights

Who may only read cannot add, delete, rename, copy, deactivate, activate or import a variable; these buttons and entries
are locked. *Info*, *Prüfe Syntax Kodierschema*, *Zeige Kodierschema*, *Variable exportieren* and *Ableitungen Liste*
remain available.
