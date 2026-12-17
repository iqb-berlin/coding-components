# Conflicts and repair

At the start the Schemer matches the variables of the unit with the stored coding scheme. If the two do not fit, for
instance because an element of the unit was replaced, one of two dialogs opens.

Neither dialog closes with Esc; a button is chosen.

## Alte Kodierung übernehmen?

This dialog (take over old coding?) appears when a coding belongs to a base variable that no longer exists in the unit,
and an element of the unit has the same name but no coding yet. It names the name, the current and the old technical ID
and sums up the old coding: the start of the general instructions, the number of codes and the first five codes with
score, rules and instruction, each shortened. *Abhängige Kodierungen* (dependent codings) lists the derived variables
that use the old variable as a source.

![The dialog Alte Kodierung übernehmen?](old-coding-dialog.png)

- *Kodierung übernehmen* (take over coding) transfers the old coding to the current element. The dependent variables get
  the current element as their source.
- *Neu beginnen und alte Kodierung löschen* (start anew and delete old coding) gives the current element an empty coding
  and deletes the old one. The dependent variables keep the old source; afterwards they show *Fehlende Quellen* (see
  [Derived variables](derived.html)).
- *Abbrechen* (cancel) discards the choice; the Schemer then shows the substitute view (see below).

If there are several old codings for one name, each one that is no longer needed is marked with *Alte Kodierung zum
Löschen vormerken* (mark old coding for deletion); the last one can then be taken over or discarded as well. If the name
belongs to an element without a response value, for instance a text element, or if the old variable is deactivated, the
old coding cannot be taken over. With several conflicts the dialog shows them one after the other (*Konflikt 1 von 2*
and so on); all decisions are applied only after the last one.

## Ungültige Variablenbezeichner

This dialog (invalid variable identifiers) appears when names are invalid or several variables are named alike. The box
*Erlaubte Bezeichner* (allowed identifiers) says which characters a name may have and links the documentation on it.
Below, the errors stand in groups:

| Group | Reason |
|---|---|
| *Ungültige Zeichen* (invalid characters) | The identifier holds characters that are not allowed. |
| *Leerer Bezeichner* (empty identifier) | The identifier is empty or missing. |
| *Doppelte ID* (duplicate ID) | The technical ID occurs more than once. |
| *Doppelter Alias* (duplicate alias) | The alias occurs more than once. |
| *Kollision öffentlicher Bezeichner* (collision of public identifiers) | Alias and public ID name different variables alike. |

Each entry names its *Quelle* (source: the variable list of the unit or the coding scheme), *ID*, *Alias*, what is
*Betroffen* (affected), the *Fehlergrund* (reason) and, where there is one, the *Konfliktpartner* (conflicting entry).

![The dialog Ungültige Variablenbezeichner](identifier-conflicts-dialog.png)

If a derived variable with a valid, unique technical ID is affected, it can be repaired in the section *Abgeleitete
Variablen bearbeiten* (edit derived variables):

- In the field *Neuer Alias für …* (new alias for) it gets a new name. Codes and sources stay, references in formulas
  are adjusted.
- *Ableitung zum Löschen vormerken* (mark derivation for deletion) marks it for deletion; *Rückgängig* (undo) takes this
  back. It is deleted only when *Vorgemerkte Ableitungen einschließlich ihrer Kodierung löschen* (delete marked
  derivations including their coding) is ticked. If another variable uses it as a source, it cannot be deleted.

*Änderungen übernehmen* (apply changes) becomes available as soon as the changes are valid; otherwise the dialog says
what is missing. *Abbrechen* discards them.

![A derived variable gets a new name](derived-conflict-edit.png)

If none of the variables affected can be repaired here, the dialog only has *Schließen* (close). What cannot be repaired
here is corrected at the source named, for instance in the unit, and the Schemer is loaded again.

## The substitute view

If a conflict dialog is cancelled or closed, the Schemer shows, instead of the variable list and the coding, only a note
with three buttons: *Konflikte prüfen* (check conflicts) opens the dialog again, *Info* and *Zeige Kodierschema* work as
in the menu *Weitere Aktionen*. Until the conflicts are resolved, the coding cannot be edited.

![The substitute view with name conflicts](conflict-view.png)

## Message on the version

If the coding scheme loaded has an older major version than the Schemer or a newer version, it reports *Achtung:
Abweichende Daten-Version* (caution: different data version) at the start. The text says which case it is (*Geringere
Hauptversion*, *Größere Nebenversion* or *Größere Hauptversion*: lower major, greater minor or greater major version),
and in which version the coding scheme is after saving. A coding scheme without a version counts as an older major
version. An older minor version of the same major version is taken over without a message. With a message, the Schemer
passes the coding scheme on to the host at once, in its own version and as changed. *Schließen* closes the message; the
Schemer then goes on working with the coding scheme. Which version the Schemer writes is also named by *Info* (see
[Overview](overview.html)).

![The message on an older version](version-message.png)
