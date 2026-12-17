# Prüfen

Der Schemer prüft die Kodierung bei jeder Änderung. Das Ergebnis zeigt er auf zwei Wegen: als Markierung vor den Namen
in der Variablenliste und als Liste aller Probleme.

## Markierungen

Ein rotes Quadrat vor einem Namen steht für *Probleme, die das Kodieren verhindern*, ein gelbes für *Warnungen (können
ignoriert werden)*. Ohne Quadrat hat die Variable *Keine Probleme*. Hat eine Variable beides, zeigt sie Rot. Mehr dazu
steht im Kapitel [Überblick](overview.html).

## Prüfe Syntax Kodierschema

*Prüfe Syntax Kodierschema* im Menü *Weitere Aktionen* öffnet den Dialog *Kodierschema prüfen*. Er listet die Variablen
mit Problemen nach Namen geordnet auf (Großbuchstaben vor Kleinbuchstaben), darunter je Problem eine Zeile mit einem
roten oder gelben Streifen. Betrifft das Problem einen bestimmten Code, steht rechts *Code:* und seine Nummer. Gibt es
keine Probleme, steht dort *keine Probleme gefunden.* Der Dialog steht auch mit Leserechten zur Verfügung.

![Der Dialog Kodierschema prüfen](problems-dialog.png)

Die Probleme hindern nicht am Speichern: Auch eine Kodierung mit roten Markierungen geht an den Host.

## Die Problemarten

| Meldung | Stufe | entsteht, wenn | behoben durch |
|---|---|---|---|
| *Ohne Codes und nicht abgeleitet. (Wert kopiert)* | gelb | die Variable keine Codes hat und ihr Wert auch nicht über *Wert kopieren* in eine andere Variable geht | Codes anlegen |
| *Anzahl der Code-Parameter ungültig.* | rot | eine Regel zu viele oder zu wenige Einträge hat; das kommt nur aus importierten oder von Hand geänderten Daten | die Regel löschen und neu anlegen |
| *Quelle nicht gefunden. (Basisvariable nicht in Definition oder Ableitung ohne Quelle)* | rot | eine abgeleitete Variable keine Quelle hat oder eine Quelle nicht mehr gibt, oder wenn eine Basisvariable zu keinem Element der Aufgabe mehr gehört | Quellen über *Basis-/Ableitungsparameter* wählen; eine verwaiste Basisvariable löschen |
| *Ungültige Quelle.* | rot | eine deaktivierte Basisvariable zu einem Element gehört, das einen Wert hat; weil deaktivierte Variablen in der Liste nicht stehen, zeigt das nur dieser Dialog | die Variable mit *Aktiviere Basisvariable ohne Wert* zurückholen |
| *Ungültiger regulärer Ausdruck in der Regel.* | rot | ein *Regulärer Ausdruck* sich nicht lesen lässt, etwa `(Licht` | den Ausdruck korrigieren |
| *Ungültiger Parameter in der Regel.* | rot | eine Zahlregel leer ist oder keine Zahl enthält, also auch gleich nach dem Anlegen; wenn eine Regel sich auf ein Fragment bezieht, die Variable aber kein Muster für Fragmente hat; wenn eine Zahl- oder Wahr/Falsch-Regel zu einem Wert gehört, der weder Zahl noch Wahrheitswert noch Text ist, etwa zu einer Rechenkästchen-Antwort im JSON-Format | die Zahl eintragen, das Muster setzen oder die Regel ändern |
| *Ungültiger numerischer Bereich in der Regel.* | rot | bei *Bereich* eine Grenze fehlt oder die untere größer ist als die obere | die Grenzen korrigieren |
| *Ungültige Position im Werte-Array im Regelsatz.* | rot | ein Regelsatz sich auf eine Position bezieht, obwohl die Variable nur einen Wert hat, oder auf eine Position, die es nicht gibt | den Bezug ändern |
| *Eine Ableitung sollte mehr als eine Quelle haben.* | gelb | eine abgeleitete Variable genau eine Quelle hat, außer bei *Wert kopieren* | eine Quelle ergänzen, wenn das gemeint ist |
| *Es wurde ein Wert kopiert, aber nicht von einer Basisvariablen.* | gelb | *Wert kopieren* eine abgeleitete Variable als Quelle hat | eine Basisvariable als Quelle wählen |
| *Es wurde ein Wert kopiert, aber es gibt mehr als eine Quelle.* | gelb | *Wert kopieren* mehrere Quellen hat; nur die erste zählt | die übrigen Quellen entfernen |
| *Eine Quellreferenz bezeichnet mehrere Variablen.* | rot | ein Name einer Quelle zu mehreren Variablen passt | die Namen eindeutig machen (siehe [Konflikte und Reparatur](conflicts.html)) |
| *Zyklische Ableitung: Diese Variable ist Teil eines Ableitungszyklus.* | rot | abgeleitete Variablen im Kreis voneinander abhängen; der Schemer selbst lässt das nicht zu, es kommt nur aus geladenen Daten | eine Quelle aus dem Kreis entfernen |

## Kodierschema zeigen

*Zeige Kodierschema* im Menü *Weitere Aktionen* zeigt das ganze Kodierschema im Dialog *Kodierschema* als Text im
JSON-Format. Der Knopf oben rechts kopiert es in die Zwischenablage und meldet *In Zwischenablage kopiert*.

![Der Dialog Kodierschema](coding-scheme-dialog.png)
