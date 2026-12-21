# Writing instructions

Instructions are meant for the people who code responses by hand. The Schemer has two places for them:

- the *Allgemeine Hinweise* (general instructions) in the head of the variable, which apply to all its codes (see
  [Head of a variable](head.html));
- the *Instruktionen für manuelles Kodieren* (instructions for manual coding) at each code, which explain when it is
  given (see [Codes](codes.html)).

Both are written in the same text editor. The pen beside the heading opens it; its title names what is edited, for
instance *Instruktionen für manuelles Kodieren ändern* (change instructions for manual coding).

![The text editor for an instruction](instruction-editor.png)

## The text editor

Above the text the tools stand in groups:

| Group | Tools |
|---|---|
| Schriftauszeichnung (font style) | *Fett*, *Kursiv*, *Unterstrichen*, *Hochgestellt*, *Tiefgestellt*, *Durchgestrichen* (bold, italic, underlined, superscript, subscript, struck out) |
| Schrift (font) | *Größe*, *Textfarbe*, *Texthintergrund* (size, text colour, text background); the arrow beside a colour chooses another |
| Absatz (paragraph) | *Typ* (heading H1 to H4 or paragraph) and *Abstand* (spacing between paragraphs) |
| Listen (lists) | *Aufzählung* and *Aufzählung (nummeriert)* (bulleted and numbered list); the arrow beside them chooses the kind of bullets or numbers |
| Textausrichtung (alignment) | *Linksbündig*, *Rechtsbündig*, *Zentriert*, *Blocksatz* (left, right, centred, justified) |
| Einrückung (indent) | *Einrücken*, *Einrückung verringern*, *Hängende Einrückung*, *Hängende Einrückung entfernen* (indent, outdent, hanging indent, remove hanging indent); *Tiefe* (depth) sets how far |
| Bild (picture) | *Bild in eigenem Absatz einfügen*, *Bild rechts einfügen*, *Bild links einfügen* (insert picture in a paragraph of its own, on the right, on the left) |
| Sonderzeichen (special characters) | *Sonderzeichen* (among others quotation marks, dashes, non-breaking spaces and signs such as ≤, ≥, √ and ∞), *Formel einfügen* (insert formula), *Zitat* (quotation) |

A picture is loaded from a file and stored in the instruction itself. *Formel einfügen* opens a formula editor; a click
on an inserted formula opens it again as *Formel bearbeiten* (edit formula).

Below the text stand three buttons:

- *Speichern* (save) takes over the text.
- *Abbrechen* (cancel) discards the changes.
- *Alles löschen* (delete all) empties the instruction and closes the editor without asking.

An instruction can also be deleted without the editor: when the mouse is over its header line, an X appears that deletes
it without asking.

## Where instructions are needed

Instructions for codes are needed only when responses are coded by hand. If the variable has the residual code *Falsch:
Alle anderen Antworten - AUTOMATISCH* or *Absichtlich unvollständig*, every response is coded automatically; an
instruction at another code then gets a red error sign. With the method Solver this sign is left out (see
[Codes](codes.html)).

Whether the codes show their instructions is set by the code display in the toolbar: *Regeln und Instruktionen*, *Nur
Regeln* or *Nur Instruktionen*. *Kodierung als Text* names only whether there is an instruction, not its text.
