// The fixed texts of the codebook, one table per language. German is the default. The generator runs
// without Angular (in the backends and in the browser), so these texts are not in translations/*.json.
// Terms follow the glossary of the studio (TRANSLATION.md in studio-lite); "Missing" is an IQB term and stays.

// Every language has to name every entry: a text added to German without its translation does not compile.
export interface CodebookTexts {
  // Locale of the date in the footer.
  dateLocale: string;
  page: string;
  of: string;
  invalidMissing: string;
  noValidMissings: string;
  items: string;
  htmlNotProcessed: string;
  legacyScheme: string;
  invalidScheme: (unitKey: string) => string;
}

const DE: CodebookTexts = {
  dateLocale: 'de-DE',
  page: ' Seite ',
  of: ' von ',
  invalidMissing: 'kein valides Missing ',
  noValidMissings: 'keine validen Missings gefunden',
  items: 'Item(s)',
  htmlNotProcessed: 'HTML konnte nicht verarbeitet werden.',
  legacyScheme: 'Kodierschema mit Schemer Version ab 1.5 erzeugen!',
  invalidScheme: unitKey => `Ungültiges Kodierschema für Aufgabe ${unitKey}.`
};

const EN: CodebookTexts = {
  dateLocale: 'en-GB',
  page: ' Page ',
  of: ' of ',
  invalidMissing: 'no valid missing',
  noValidMissings: 'no valid missings found',
  items: 'Item(s)',
  htmlNotProcessed: 'HTML could not be processed.',
  legacyScheme: 'Create the coding scheme with Schemer version 1.5 or later!',
  invalidScheme: unitKey => `Invalid coding scheme for unit ${unitKey}.`
};

/** The texts for a language ('de', 'en'); German for no or an unknown language. */
export const codebookTextsFor = (language?: string): CodebookTexts => (language === 'en' ? EN : DE);
