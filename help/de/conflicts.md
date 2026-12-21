# Konflikte und Reparatur

Beim Start gleicht der Schemer die Variablen der Aufgabe mit dem gespeicherten Kodierschema ab. Passen beide nicht
zusammen, etwa weil in der Aufgabe ein Element ersetzt wurde, öffnet sich einer von zwei Dialogen.

Beide Dialoge schließen sich nicht mit Esc; es wird ein Knopf gewählt.

## Alte Kodierung übernehmen?

Dieser Dialog erscheint, wenn eine Kodierung zu einer Basisvariable gehört, die es in der Aufgabe nicht mehr gibt, und
ein Element der Aufgabe denselben Namen hat, aber noch keine Kodierung. Er nennt den Namen, die aktuelle und die alte
technische ID und fasst die alte Kodierung zusammen: den Anfang der Allgemeinen Hinweise, die Zahl der Codes und die
ersten fünf Codes mit Bewertung, Regeln und Instruktion, jeweils gekürzt. Unter *Abhängige Kodierungen* stehen die
abgeleiteten Variablen, die die alte Variable als Quelle nutzen.

![Der Dialog Alte Kodierung übernehmen?](old-coding-dialog.png)

- *Kodierung übernehmen* überträgt die alte Kodierung auf das aktuelle Element. Die abhängigen Variablen bekommen das
  aktuelle Element als Quelle.
- *Neu beginnen und alte Kodierung löschen* gibt dem aktuellen Element eine leere Kodierung und löscht die alte. Die
  abhängigen Variablen behalten die alte Quelle; sie zeigen danach *Fehlende Quellen* (siehe
  [Abgeleitete Variablen](derived.html)).
- *Abbrechen* verwirft die Auswahl; der Schemer zeigt dann die Ersatzansicht (siehe unten).

Gibt es zu einem Namen mehrere alte Kodierungen, wird jede, die nicht mehr gebraucht wird, mit *Alte Kodierung zum
Löschen vormerken* vorgemerkt; die letzte kann dann übernommen oder ebenfalls verworfen werden. Gehört der Name zu einem
Element ohne Antwortwert, etwa einem Textelement, oder ist die alte Variable deaktiviert, lässt sich die alte Kodierung
nicht übernehmen. Bei mehreren Konflikten zeigt der Dialog sie nacheinander (*Konflikt 1 von 2* und so fort); alle
Entscheidungen werden erst nach dem letzten angewendet.

## Ungültige Variablenbezeichner

Dieser Dialog erscheint, wenn Namen ungültig sind oder mehrere Variablen gleich bezeichnen. Der Kasten *Erlaubte
Bezeichner* sagt, welche Zeichen ein Name haben darf, und verlinkt die Dokumentation dazu. Darunter stehen die Fehler in
Gruppen:

| Gruppe | Fehlergrund |
|---|---|
| *Ungültige Zeichen* | Der Bezeichner enthält nicht erlaubte Zeichen. |
| *Leerer Bezeichner* | Der Bezeichner ist leer oder fehlt. |
| *Doppelte ID* | Die technische ID kommt mehrfach vor. |
| *Doppelter Alias* | Der Alias kommt mehrfach vor. |
| *Kollision öffentlicher Bezeichner* | Alias und öffentliche ID bezeichnen verschiedene Variablen gleich. |

Jeder Eintrag nennt seine *Quelle* (die Variablenliste der Aufgabe oder das Kodierschema), *ID*, *Alias*, was
*Betroffen* ist, den *Fehlergrund* und, wo es einen gibt, den *Konfliktpartner*.

![Der Dialog Ungültige Variablenbezeichner](identifier-conflicts-dialog.png)

Ist eine abgeleitete Variable mit gültiger, eindeutiger technischer ID betroffen, lässt sie sich im Abschnitt
*Abgeleitete Variablen bearbeiten* reparieren:

- Im Feld *Neuer Alias für …* bekommt sie einen neuen Namen. Codes und Quellen bleiben, Verweise in Formeln werden
  angepasst.
- *Ableitung zum Löschen vormerken* merkt sie zum Löschen vor; *Rückgängig* nimmt das zurück. Gelöscht wird erst, wenn
  *Vorgemerkte Ableitungen einschließlich ihrer Kodierung löschen* angekreuzt ist. Nutzt eine andere Variable sie als
  Quelle, ist das Löschen nicht möglich.

*Änderungen übernehmen* wird frei, sobald die Änderungen gültig sind; sonst nennt der Dialog, was fehlt. *Abbrechen*
verwirft sie.

![Eine abgeleitete Variable bekommt einen neuen Namen](derived-conflict-edit.png)

Lässt sich keine der betroffenen Variablen hier reparieren, hat der Dialog nur *Schließen*. Was sich hier nicht
reparieren lässt, wird an der genannten Quelle korrigiert, etwa in der Aufgabe, und der Schemer neu geladen.

## Die Ersatzansicht

Wird ein Konfliktdialog abgebrochen oder geschlossen, zeigt der Schemer statt Variablenliste und Kodierung nur einen
Hinweis mit drei Knöpfen: *Konflikte prüfen* öffnet den Dialog wieder, *Info* und *Zeige Kodierschema* wie im Menü
*Weitere Aktionen*. Bis die Konflikte gelöst sind, lässt sich die Kodierung nicht bearbeiten.

![Die Ersatzansicht bei Namenskonflikten](conflict-view.png)

## Meldung zur Version

Hat das geladene Kodierschema eine ältere Hauptversion als der Schemer oder eine neuere Version, meldet er beim Start
*Achtung: Abweichende Daten-Version*. Der Text nennt, welcher Fall vorliegt (*Geringere Hauptversion*, *Größere
Nebenversion* oder *Größere Hauptversion*), und in welcher Version das Kodierschema nach dem Speichern vorliegt. Ein
Kodierschema ohne Versionsangabe gilt als ältere Hauptversion. Eine ältere Nebenversion derselben Hauptversion übernimmt
der Schemer ohne Meldung. Bei einer Meldung gibt der Schemer das Kodierschema gleich in seiner eigenen Version als
geändert an den Host weiter. *Schließen* schließt die Meldung; der Schemer arbeitet dann mit dem Kodierschema weiter.
Welche Version der Schemer schreibt, nennt auch *Info* (siehe [Überblick](overview.html)).

![Die Meldung zu einer älteren Version](version-message.png)
