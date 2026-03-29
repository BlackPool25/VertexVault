import type { ExtractedMessage } from '../graph-engine/types';

function isVisibleTextNode(element: Element): boolean {
  const text = element.textContent?.trim() ?? '';
  if (text.length < 2) {
    return false;
  }

  const htmlElement = element as HTMLElement;
  const style = window.getComputedStyle(htmlElement);
  if (style.display === 'none' || style.visibility === 'hidden') {
    return false;
  }

  return true;
}

function getCandidateElements(root: ParentNode): Element[] {
  const selector = 'article, [role="article"], section, div, p, li';
  const all = Array.from(root.querySelectorAll(selector));
  return all.filter(isVisibleTextNode);
}

function uniqueBlocks(elements: Element[]): string[] {
  const seen = new Set<string>();
  const blocks: string[] = [];

  for (const element of elements) {
    const text = element.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (text.length < 8 || seen.has(text)) {
      continue;
    }

    seen.add(text);
    blocks.push(text);
  }

  return blocks;
}

/**
 * Fallback: extract messages via full-page text heuristics. Always returns something.
 */
export function domWalkerExtract(): ExtractedMessage[] {
  const root = document.querySelector('main') ?? document.body;
  const elements = getCandidateElements(root);
  const blocks = uniqueBlocks(elements).slice(0, 80);

  if (blocks.length === 0) {
    const bodyText = document.body?.innerText?.replace(/\s+/g, ' ').trim() ?? '';
    if (bodyText.length > 0) {
      return [{ role: 'assistant', content: bodyText, index: 0 }];
    }

    console.warn('[VertexVault] dom-walker returned 0 messages');
    return [];
  }

  return blocks.map((content, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    content,
    index,
  }));
}
