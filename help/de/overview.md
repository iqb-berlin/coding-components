# Überblick

Mit dem Schemer wird für jede Variable einer Aufgabe festgelegt, wie ihre Antworten kodiert werden: welche Codes es
gibt, wie sie bewertet werden und nach welchen Regeln oder Hinweisen eine Antwort ihren Code bekommt. Alle Kodierungen
einer Aufgabe zusammen bilden ihr Kodierschema. Im Studio steht der Schemer im Reiter *Kodierung* einer Aufgabe.

![Der Schemer: links die Variablenliste, rechts die Kodierung der gewählten Variable](schemer.png)

## Aufbau

Links steht die Variablenliste, rechts die Kodierung der Variable, die in der Liste gewählt ist. Ein Klick auf einen
Namen in der Liste wählt die Variable; sie ist dann farbig hinterlegt.

Die Kodierung rechts besteht aus drei Teilen:

- dem Kopf mit den Feldern *Position/Zuordnung* und *Seite*, dem Knopf *Basis-/Ableitungsparameter* mit der Anzeige
  darunter und der Karte *Allgemeine Hinweise*;
- der Werkzeugleiste und der Leiste *Code hinzufügen*;
- den Codes.

Ist der Schemer schmaler als etwa 650 Pixel, steht die Liste über der Kodierung statt daneben.

## Die Variablenliste

![Die Variablenliste mit Markierungen und den Knöpfen darunter](variable-list.png)

Die Liste hat zwei Gruppen:

- *Basisvariablen* kommen aus der Aufgabe: Die Elemente, die Antworten erzeugen, liefern sie. Ihr Name kommt aus dem
  Editor und wird dort geändert. Kommt in der Aufgabe ein solches Element hinzu, steht seine Variable beim nächsten
  Öffnen in der Liste.
- *Abgeleitete Variablen* werden im Schemer angelegt. Sie bilden einen Wert aus anderen Variablen, zum Beispiel die
  Summe ihrer Bewertungen.

In jeder Gruppe sind die Namen alphabetisch sortiert; Groß- und Kleinschreibung zählt dabei nicht. Ziffern werden
Zeichen für Zeichen verglichen, `v10` steht also vor `v2`. Variablen, die laut Aufgabe keinen Wert haben, stehen nicht
in der Liste (siehe [Variablen verwalten](variables.html)). Hat die Aufgabe gar keine Basisvariablen, steht statt der
Liste die Meldung *Es sind keine Basis-Variablen definiert. …*; dann werden im Editor zuerst Elemente angelegt, die
Antworten erzeugen.

Beim Öffnen ist die erste abgeleitete Variable gewählt, ohne abgeleitete Variablen die erste Basisvariable.

Unter der Liste stehen fünf Knöpfe. Sie und das Menü *Weitere Aktionen* beschreibt das Kapitel
[Variablen verwalten](variables.html).

## Markierungen

Vor einem Namen kann ein farbiges Quadrat stehen. Es zeigt, ob die Kodierung der Variable Probleme hat; der Tooltip
nennt die Stufe:

| Markierung | Tooltip | Bedeutung |
|---|---|---|
| rot | Probleme, die das Kodieren verhindern | Antworten dieser Variable können so nicht kodiert werden. |
| gelb | Warnungen (können ignoriert werden) | Die Kodierung läuft, aber vermutlich nicht wie gemeint, etwa weil die Variable noch keine Codes hat. |
| keine | Keine Probleme | |

Welche Probleme es im Einzelnen sind, zeigt *Prüfe Syntax Kodierschema* im Menü *Weitere Aktionen* (siehe
[Prüfen](check.html)).

## Lesen und bearbeiten

Ob die Kodierung geändert werden darf, legt der Host fest; im Studio hängt es von der Rolle im Arbeitsbereich ab.
Wer nur lesen darf, sieht die Kodierung wie beim Bearbeiten, nur ohne die Leiste *Code hinzufügen* und ohne die
Knöpfe zum Sortieren und Einfügen von Codes. Alle übrigen Knöpfe, Menüeinträge und Felder, die etwas ändern, sind
gesperrt. Ansehen, prüfen und exportieren geht weiter.

Der Schemer meldet jede Änderung sofort an den Host. Im Studio wird sie mit der Aufgabe gespeichert.

## Info

*Info* im Menü *Weitere Aktionen* öffnet eine kurze Beschreibung des Schemers. Sie nennt auch die Version des
Formats, in dem das Kodierschema gespeichert wird. Ältere Kodierschemata werden übernommen und beim nächsten
Speichern im aktuellen Format abgelegt.

![Der Dialog Info](info-dialog.png)

## Beispiele

Wie typische Aufgaben kodiert werden, etwa eine Mehrfachauswahl, eine Kurzantwort oder eine Zuordnung, zeigt die
Anleitung [Kodierschema](https://iqb-berlin.github.io/tba-info/tasks/coding-scheme/) auf tba-info, mit den Seiten
[Elemente und Variablen](https://iqb-berlin.github.io/tba-info/tasks/coding-scheme/steps.html),
[Basisfälle](https://iqb-berlin.github.io/tba-info/tasks/coding-scheme/basic.html) und
[Sonderfälle](https://iqb-berlin.github.io/tba-info/tasks/coding-scheme/extended.html).
