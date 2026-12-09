import katex from 'katex';
import { normalizeFormulaLatex } from './formula-latex.utils';
import { InstructionHtmlUse, sanitizeManualInstruction } from './manual-instruction-sanitizer';

const FORMULA_TOKEN_REGEX = /\[\[iqb-math:([\s\S]*?)]]/g;

const renderFormula = (latex: string): string => {
  const formula = normalizeFormulaLatex(latex);
  if (!formula) return '';
  return katex.renderToString(formula, {
    output: 'mathml',
    trust: false,
    throwOnError: false,
    strict: 'ignore'
  });
};

const decodeTokenFormula = (encodedFormula: string): string => {
  try {
    return decodeURIComponent(encodedFormula);
  } catch {
    return encodedFormula;
  }
};

export const renderManualInstructionMath = (html: string, use: InstructionHtmlUse = 'instruction'): string => {
  if (!html) return html;

  const container = document.createElement('div');
  container.innerHTML = sanitizeManualInstruction(html, use);

  // Tokens are text, never HTML or attribute syntax. Build their wrappers with DOM APIs.
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
  textNodes.forEach(node => {
    if (node.parentElement?.closest('math, .iqb-math-formula, aspect-nodeview-math-formula')) return;
    const text = node.textContent || '';
    const matches = [...text.matchAll(FORMULA_TOKEN_REGEX)];
    if (!matches.length) return;
    const fragment = document.createDocumentFragment();
    let offset = 0;
    matches.forEach(match => {
      fragment.append(document.createTextNode(text.slice(offset, match.index)));
      const latex = normalizeFormulaLatex(decodeTokenFormula(match[1]));
      const formula = document.createElement('span');
      formula.className = 'iqb-math-formula';
      formula.setAttribute('data-latex', latex);
      fragment.append(formula);
      offset = (match.index || 0) + match[0].length;
    });
    fragment.append(document.createTextNode(text.slice(offset)));
    node.replaceWith(fragment);
  });

  container.querySelectorAll('span.iqb-math-formula[data-latex]').forEach(node => {
    const latex = node.getAttribute('data-latex') || '';
    node.innerHTML = renderFormula(latex);
  });

  return sanitizeManualInstruction(container.innerHTML, use);
};
