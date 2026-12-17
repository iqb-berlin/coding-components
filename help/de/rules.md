# Regeln und Regelsätze

Die Regeln eines Codes legen fest, auf welche Antworten er zutrifft. Sie stehen in einem Regelsatz; bei Variablen mit
mehreren Werten kann ein Code mehrere Regelsätze haben. Restcodes zeigen keine Regeln (siehe [Codes](codes.html)).

![Zwei Regeln eines Codes, mit ODER verknüpft](rules.png)

## Regeln hinzufügen, ändern und löschen

Ein neuer Code beginnt mit einer Regel *Übereinstimmung* (Zeichen/Text) und einem leeren Feld. Das + unter den Regeln
(*Regel hinzufügen*) öffnet ein Menü mit allen Regelarten, geordnet nach *Zeichen/Text*, *Numerisch* und *Logisch*;
darunter stehen *Leere Eingabe* und *Technisch 'null'*. Hat ein Regelsatz keine Regel, steht dort *Keine Regeln
gesetzt.*

![Das Menü der Regelarten](rule-menu.png)

Das Zeichen links vor einer Regel (*Regel ändern*) öffnet dasselbe Menü; die gewählte Art ersetzt die bisherige. Der
eingetragene Text bleibt erhalten, wenn zwischen den beiden Textregeln und der numerischen *Übereinstimmung* gewechselt
wird; sonst wird das Feld geleert. Steht die Maus über einer Regel, erscheint rechts der Papierkorb (*Regel löschen*);
gelöscht wird ohne Rückfrage. Der Tooltip über einer Regel beschreibt ihre Art.

## Die Regelarten

| Gruppe | Regel | Eintrag | trifft zu, wenn |
|---|---|---|---|
| Zeichen/Text | *Übereinstimmung* | ein Wert je Zeile | die Antwort einem der Werte genau gleicht |
| Zeichen/Text | *Regulärer Ausdruck* | ein Ausdruck je Zeile | einer der Ausdrücke in der Antwort vorkommt |
| Numerisch | *Übereinstimmung* | eine Zahl je Zeile | die Antwort eine dieser Zahlen ist |
| Numerisch | *Bereich* | zwei Zahlen | die Antwort zwischen beiden liegt, die Grenzen eingeschlossen |
| Numerisch | *Größer gleich*, *Größer als*, *Kleiner als*, *Kleiner gleich* | eine Zahl | die Antwort im Vergleich mit der Zahl passt |
| Logisch | *Wahr* | – | die Antwort wahr ist: `true` oder 1 |
| Logisch | *Falsch* | – | die Antwort falsch ist: `false` oder 0 |
| | *Leere Eingabe* | – | die Antwort ein leerer Text oder eine leere Liste ist |
| | *Technisch 'null'* | – | die Antwort den Wert `null` hat, den manche Elemente für einen bestimmten Zustand liefern |

*Übereinstimmung* vergleicht die ganze Antwort: „Licht“ trifft nicht auf „Licht und Wasser“ zu. Ob Groß- und
Kleinschreibung und Leerzeichen zählen, legt die Antwortverarbeitung fest (siehe
[Antwortverarbeitung und Fragmente](processing.html)).

Ein *Regulärer Ausdruck* muss nur in der Antwort vorkommen: `\bLicht` trifft auch auf „Licht und Wasser“ zu. Soll er die
ganze Antwort beschreiben, beginnt er mit `^` und endet mit `$`. Von der Antwortverarbeitung wirkt hier nur
*Groß-/Kleinschreibung ignorieren*. Jede Zeile des Felds ist ein eigener Ausdruck; eine leere Zeile ist ein leerer
Ausdruck und trifft auf jede Antwort zu, die nicht leer ist. Das gilt auch für eine Leerzeile am Ende des Felds.

Die numerischen Regeln lesen die Antwort als Zahl. Leerzeichen werden dabei übergangen, und ein Komma gilt wie ein
Punkt: „4,5“ und „ 4.5 “ sind beide 4,5. Ist die Antwort keine Zahl, etwa „4,5 cm“, oder ist sie leer, trifft keine
numerische Regel zu. In die Felder der Regeln wird eine Dezimalzahl mit Punkt eingetragen, etwa `4.5`.

Steht bei einer Regel *Veraltete Bereichsregel gesetzt, aktuelle im Menü auswählen!*, stammt sie aus einer älteren
Fassung des Schemers. Sie wird über *Regel ändern* durch *Bereich* ersetzt; dabei werden beide Grenzen neu eingetragen.
Die alte Regel schloss die untere Grenze aus, *Bereich* schließt sie ein.

## Mehrere Regeln

Hat ein Regelsatz mehr als eine Regel, steht unter den Regeln der Umschalter *Verknüpfung der Regeln*:

- *ODER*: Der Regelsatz trifft zu, wenn eine seiner Regeln zutrifft. So ist ein neuer Regelsatz eingestellt.
- *UND*: Der Regelsatz trifft zu, wenn alle seine Regeln zutreffen.

## Regelsätze

Bei einer Variable mit mehreren Werten, etwa einer Liste oder einer Mehrfachauswahl, stehen die Regeln eines Codes in
Regelsätzen. Über ihnen steht die Überschrift *Regelsätze*; sie sind nummeriert.

![Zwei Regelsätze einer Variable mit mehreren Werten](rule-sets.png)

- Das + unter den Regelsätzen (*Regelsatz hinzufügen*) fügt einen Regelsatz mit einer leeren *Übereinstimmung* an.
- Das rote Zeichen rechts neben einem Regelsatz (*Regelsatz löschen*) löscht ihn ohne Rückfrage.
- Ab zwei Regelsätzen steht oben der Umschalter *Verknüpfung der Regelsätze*: Mit *ODER* trifft der Code zu, wenn einer
  seiner Regelsätze zutrifft, mit *UND*, wenn alle zutreffen. Ein neuer Code ist auf *UND* gestellt; sollen die
  Regelsätze Alternativen sein, wird auf *ODER* umgeschaltet.

Auch bei einer Variable mit einem Wert kann ein Code mehrere Regelsätze haben, etwa aus einem Import. Dann zeigt der
Schemer sie ebenso, bietet aber kein + an.

## Bezug auf die Werte

Bei einer Variable mit mehreren Werten steht links unter der Nummer jedes Regelsatzes, der eine Regel hat, ein Knopf mit
*A* und dem Bezug (*Position im Werte-Array ändern*). Er öffnet einen Dialog, in dem gewählt wird, worauf sich die
Regeln des Regelsatzes beziehen:

| Bezug | Knopf | Der Regelsatz trifft zu, wenn |
|---|---|---|
| *Alle vorhandenen Werte müssen passen* | A A | jeder Wert der Antwort die Regeln erfüllt; ein weiterer, nicht passender Wert verhindert den Treffer |
| *Mindestens ein Wert muss passen* | A O | wenigstens ein Wert die Regeln erfüllt; weitere Werte, die nicht passen, stören nicht |
| *Summe* | A S | die Summe der Werte die Regeln erfüllt; was keine Zahl ist, zählt als 0 |
| *Länge* | A L | die Anzahl der Werte die Regeln erfüllt |
| *Bestimmte Position* | A 1, A 2 … | der Wert an dieser Stelle die Regeln erfüllt; gezählt wird ab 1 |

![Der Dialog Position im Werte-Array ändern](array-reference-dialog.png)

Ein neuer Regelsatz bezieht sich auf alle vorhandenen Werte. Für *Summe* und *Länge* passen die numerischen Regeln. Für
*Alle vorhandenen Werte müssen passen* und *Mindestens ein Wert muss passen* erklärt der Dialog die Wahl unter der Liste
mit einem Beispiel.

Ältere Regelsätze haben noch keinen Bezug; ihr Knopf zeigt *A Bisher*. Für sie bietet der Dialog zusätzlich *Bisherige
Auswertung beibehalten* an: Jede Regel braucht nur einen passenden Wert, und mit *UND* dürfen die Regeln auf
verschiedene Werte zutreffen. Das bleibt so, bis ein anderer Bezug gespeichert wird.

## Bezug auf Fragmente

Ist für die Variable ein Muster für Fragmente eingetragen (siehe [Antwortverarbeitung und Fragmente](processing.html)),
steht rechts neben jeder Regel ein Knopf mit *F* und dem Bezug (*Fragment ändern*). Im Dialog wird gewählt, ob die Regel
für *Irgendeines* der Fragmente gilt oder für ein *Spezielles*, dessen Nummer dann eingetragen wird; gezählt wird ab 1.

## Mit Leserechten

Wer die Aufgabe nur lesen darf, sieht die Regeln, kann sie aber nicht ändern. Die Umschalter *ODER*/*UND* und die Knöpfe
für den Bezug auf die Werte fehlen dann; der Bezug auf ein Fragment steht als Text neben der Regel.
