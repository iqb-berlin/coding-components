# Variablen verwalten

Mit den fünf Knöpfen unter der Variablenliste und dem Menü *Weitere Aktionen* werden abgeleitete Variablen angelegt,
umbenannt und gelöscht, Kodierungen kopiert, exportiert und importiert. Basisvariablen kommen aus der Aufgabe; im
Schemer werden sie deaktiviert und wieder aktiviert, verwaiste auch gelöscht.

![Die Knöpfe unter der Variablenliste](list-buttons.png)

| Knopf | Tooltip | Wirkung |
|---|---|---|
| + | *Abgeleitete Variable hinzufügen* | legt eine neue abgeleitete Variable an |
| Papierkorb | *Variable(n) löschen* | löscht abgeleitete und verwaiste Basisvariablen |
| Stift | *Variable umbenennen* | benennt die gewählte abgeleitete Variable um |
| Zwei Blätter | *Kodierung kopieren* | überträgt die Kodierung der gewählten Variable auf andere |
| Drei Striche | *Weitere Aktionen* | öffnet das Menü mit den übrigen Aktionen |

## Abgeleitete Variable hinzufügen

Mit *Abgeleitete Variable hinzufügen* öffnet sich der gleichnamige Dialog. Eingetragen werden der *Name*, die
*Quell-Variablen* und die *Ableitungsmethode*; vorgewählt ist *Bewertung summieren*. Was die Methoden tun und welche
Optionen sie haben, beschreibt das Kapitel [Abgeleitete Variablen](derived.html). *Speichern* ist frei, sobald der Name
gültig und mindestens eine Quelle gewählt ist. Danach steht die neue Variable in der Liste und ist gewählt.

![Der Dialog Abgeleitete Variable hinzufügen](add-variable-dialog.png)

Für den Namen gelten dieselben Regeln wie beim Umbenennen (siehe unten); ein ungültiges Zeichen meldet schon das
Feld. Ist der Name schon vergeben, erscheint nach *Speichern* die Meldung *Neue Variable - Fehler*, und die Variable
wird nicht angelegt; die Eingaben im Dialog gehen dabei verloren.

## Variable(n) löschen

*Variable(n) löschen* öffnet den Dialog *Variable/Kodierung löschen*. Er bietet die abgeleiteten Variablen an.
Basisvariablen bietet er nur an, wenn die Aufgabe sie nicht mehr als Variable mit Wert führt, vor allem verwaiste
Basisvariablen: Kodierungen von Elementen, die nicht mehr in der Aufgabe sind. Die Variablen tragen dieselben
Markierungen wie in der Liste. Ist die gewählte Variable darunter, ist sie vorab angekreuzt; weitere lassen sich dazu
ankreuzen. Mit *Löschen* werden alle angekreuzten Variablen mit ihrer Kodierung entfernt.

![Der Dialog Variable/Kodierung löschen](delete-dialog.png)

Die übrigen Basisvariablen stehen nicht in der Auswahl. Wird ihr Element im Editor entfernt, verschwindet eine
Basisvariable ohne Codes beim nächsten Öffnen von selbst. Eine mit Codes bleibt als verwaiste Basisvariable rot
markiert in der Liste, bis sie hier gelöscht wird. Soll eine Basisvariable nicht kodiert werden, wird sie deaktiviert
(siehe unten).

Nutzt eine andere abgeleitete Variable eine gelöschte Variable als Quelle, fehlt ihr danach diese Quelle: Ihre
Markierung wird rot, und ihre Kodierung zeigt den Hinweis *Fehlende Quellen: …*. Nach *Löschen* folgt keine weitere
Rückfrage.

## Variable umbenennen

*Variable umbenennen* ist nur frei, wenn eine abgeleitete Variable gewählt ist; Basisvariablen werden im Editor
umbenannt. Im Dialog *Variable umbenennen* steht der bisherige Name, der mit *Speichern* durch den neuen ersetzt wird.

![Der Dialog Variable umbenennen](rename-dialog.png)

Ein Name

- enthält mindestens ein Zeichen,
- besteht nur aus den Buchstaben A bis Z und a bis z, Ziffern, `_` und `-`; Umlaute, ß und Leerzeichen gehen nicht,
- kommt unter allen Variablen der Aufgabe nur einmal vor, auch unter denen, die nicht in der Liste stehen; Groß- und
  Kleinschreibung zählt dabei nicht.

Verletzt der neue Name eine dieser Regeln, erscheint die Meldung *Variable umbenennen - Fehler* mit dem Grund, und der
alte Name bleibt.

## Kodierung kopieren

*Kodierung kopieren* überträgt die Kodierung der gewählten Variable auf andere Variablen. Der Dialog
*Kodierung von "…" kopieren* bietet alle übrigen Variablen an, mit ihren Markierungen. Mit *Kopieren* wird die
Kodierung jeder angekreuzten Variable überschrieben: ihre Codes, die Stellung der Code-Anzeige, ihre allgemeinen
Hinweise, *Position/Zuordnung*, *Seite*, die Antwortverarbeitung mit den Fragmenten und die Basisparameter.

![Der Dialog Kodierung kopieren, mit einer angekreuzten Zielvariable](copy-dialog.png)

Ist die Quelle oder das Ziel eine abgeleitete Variable, behält das Ziel seine Art, seine Ableitungsmethode, seine
Quellen und seine Ableitungsparameter; kopiert wird dann alles Übrige.

Einzelne Codes werden mit *Code kopieren* und *Code einfügen* an den Codes übertragen.

## Variable deaktivieren

Eine Basisvariable, deren Antworten nicht kodiert werden sollen, wird deaktiviert. Dazu wird sie gewählt und in der
Werkzeugleiste der Kodierung *Variable deaktivieren* angeklickt (Kreis mit Kreuz). Nach der Rückfrage
*Deaktiviere Variable '…'* wird mit *Deaktivieren* ihre Kodierung entfernt, und sie verschwindet aus der Liste.

![Die Rückfrage vor dem Deaktivieren](deactivate-dialog.png)

Der Knopf ist gesperrt, wenn eine abgeleitete Variable gewählt ist oder nur noch eine Basisvariable in der Liste
steht.

## Basisvariable ohne Wert aktivieren

Basisvariablen ohne Wert sind Variablen, die die Aufgabe ohne Wert meldet, etwa für einen Knopf, und deaktivierte
Basisvariablen. Sie stehen nicht in der Liste.
*Aktiviere Basisvariable ohne Wert* im Menü *Weitere Aktionen* öffnet den Dialog
*Basisvariable ohne Wert aktivieren*. Mit *Aktivieren* werden die angekreuzten Variablen wieder zu Basisvariablen und
stehen in der Liste, ohne Codes.

![Der Dialog Basisvariable ohne Wert aktivieren](activate-dialog.png)

## Das Menü Weitere Aktionen

![Das Menü Weitere Aktionen](more-actions.png)

| Eintrag | Wirkung |
|---|---|
| *Info* | beschreibt den Schemer und das Format des Kodierschemas (siehe [Überblick](overview.html)) |
| *Aktiviere Basisvariable ohne Wert* | holt deaktivierte Basisvariablen zurück (siehe oben) |
| *Prüfe Syntax Kodierschema* | listet alle Probleme der Kodierungen auf (siehe [Prüfen](check.html)) |
| *Zeige Kodierschema* | zeigt das ganze Kodierschema als Text im JSON-Format, mit einem Knopf zum Kopieren (siehe [Prüfen](check.html)) |
| *Variable exportieren* | speichert die Kodierung einer Variable als Datei (siehe unten) |
| *Variable importieren* | übernimmt eine solche Datei (siehe unten) |
| *Ableitungen Liste* | zeigt, aus welchen Quellen jede abgeleitete Variable gebildet wird (siehe unten); gesperrt ohne abgeleitete Variablen |

## Variable exportieren und importieren

Mit Export und Import wird die Kodierung einer Variable in eine andere Aufgabe übertragen.

- *Variable exportieren* öffnet einen Dialog, in dem eine Variable angekreuzt wird; vorab angekreuzt ist die gewählte.
  Sind mehrere angekreuzt, wird nur die zuerst angekreuzte exportiert. Mit *Export* lädt der Browser die Datei
  `….variable.json` herunter. Ihr Name enthält die interne Kennung der Variable, nicht unbedingt ihren Namen in
  der Liste.
- *Variable importieren* öffnet die Dateiauswahl des Browsers für eine solche Datei. Gibt es die Variable schon,
  gemessen an der internen Kennung, fragt der Schemer *Variable überschreiben?*; mit *Überschreiben* ersetzt die Datei
  ihre Kodierung. Sonst kommt die Variable hinzu.

Verglichen wird nur die interne Kennung. Eine Basisvariable kommt deshalb nur dann bei ihrem Element an, wenn die
Zielaufgabe eine Variable mit derselben internen Kennung hat; sonst steht sie als verwaiste Basisvariable rot markiert
in der Liste. Abgeleitete Variablen behalten die internen Kennungen ihrer Quellen.

Passt die Datei nicht, erscheint *Variable importieren - Fehler* mit dem Grund, zum Beispiel *Ungültiges
Import-Format.* oder *Import enthält ungültige oder nicht eindeutige Variablenbezeichner.* Ist die Datei gar kein
JSON, nennt die Meldung den Fehler des Browsers.

## Ableitungen Liste

*Ableitungen Liste* zeigt je abgeleitete Variable eine Zeile: links ihre Quellen, rechts die Variable selbst. Hat
eine abgeleitete Variable keine Quelle, steht links *(Keine Quellen)*. Kann die Liste nicht gezeichnet werden, meldet
sie *Darstellung nicht möglich: Zirkelbezug*. Das geschieht, wenn sich eine Ableitung über andere auf sich selbst
bezieht, aber auch, wenn einer abgeleiteten Variable eine Quelle fehlt oder eine Quelle eine Basisvariable ohne Wert
ist.

![Der Dialog Ableitungen Liste](derivations-dialog.png)

## Mit Leserechten

Wer nur lesen darf, kann keine Variable hinzufügen, löschen, umbenennen, kopieren, deaktivieren, aktivieren oder
importieren; diese Knöpfe und Einträge sind gesperrt. *Info*, *Prüfe Syntax Kodierschema*, *Zeige Kodierschema*,
*Variable exportieren* und *Ableitungen Liste* stehen weiter zur Verfügung.
