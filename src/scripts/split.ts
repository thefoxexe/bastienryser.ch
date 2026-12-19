/**
 * Split text maison, accessible : les fragments visuels sont aria-hidden,
 * une copie .sr-only du texte reste lue par les lecteurs d'écran.
 */

type SplitResult = { lines: HTMLElement[]; revert: () => void };

const originals = new WeakMap<HTMLElement, string>();

function remember(el: HTMLElement) {
  if (!originals.has(el)) originals.set(el, el.innerHTML);
}

/** Copie lisible par les lecteurs d'écran (aria-label est interdit sur p/span). */
function addReadable(el: HTMLElement, text: string) {
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;
  el.appendChild(sr);
}

function restore(el: HTMLElement) {
  const html = originals.get(el);
  if (html !== undefined) el.innerHTML = html;
}

/** Découpe en caractères, chacun dans un masque. Les éléments enfants (<br>…) sont conservés tels quels. */
export function splitChars(el: HTMLElement, readable = true): HTMLElement[] {
  remember(el);
  restore(el);
  const chars: HTMLElement[] = [];
  const text = (el.textContent ?? '').replace(/[ \t\n\r]+/g, ' ').trim();
  const nodes = Array.from(el.childNodes);
  el.innerHTML = '';
  for (const node of nodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      const words = text.split(/([ \t\n\r]+)/);
      for (const word of words) {
        if (!word) continue;
        if (/^[ \t\n\r]+$/.test(word)) {
          el.appendChild(document.createTextNode(' '));
          continue;
        }
        const w = document.createElement('span');
        w.className = 'split-word';
        w.setAttribute('aria-hidden', 'true');
        for (const c of word) {
          const mask = document.createElement('span');
          mask.className = 'split-char-mask';
          const ch = document.createElement('span');
          ch.className = 'split-char';
          ch.textContent = c;
          mask.appendChild(ch);
          w.appendChild(mask);
          chars.push(ch);
        }
        el.appendChild(w);
      }
    } else if (node instanceof HTMLElement) {
      el.appendChild(node);
      // élément enfant (ex. point en couleur d'accent) : découpé aussi, sans copie lisible
      if (node.tagName !== 'BR' && !node.classList.contains('sr-only')) {
        node.setAttribute('aria-hidden', 'true');
        chars.push(...splitChars(node, false));
      }
    }
  }
  if (readable) addReadable(el, text);
  return chars;
}

/** Découpe en lignes réelles (mesurées), chaque ligne dans un masque. */
export function splitLines(el: HTMLElement): SplitResult {
  remember(el);
  restore(el);
  // \s inclurait l'espace insécable : on ne coupe que sur les espaces ordinaires
  const text = (el.textContent ?? '').replace(/[ \t\n\r]+/g, ' ').trim();
  const words = text.split(' ');
  el.innerHTML = '';
  const spans = words.map((w, i) => {
    const s = document.createElement('span');
    s.className = 'split-word';
    s.textContent = w;
    el.appendChild(s);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    return s;
  });

  const groups: string[][] = [];
  let lastTop = Number.NaN;
  for (const s of spans) {
    const top = s.offsetTop;
    if (top !== lastTop) {
      groups.push([]);
      lastTop = top;
    }
    groups[groups.length - 1].push(s.textContent ?? '');
  }

  el.innerHTML = '';
  const lines = groups.map((g) => {
    const mask = document.createElement('span');
    mask.className = 'split-line';
    mask.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.className = 'split-line-inner';
    inner.textContent = g.join(' ');
    mask.appendChild(inner);
    el.appendChild(mask);
    return inner;
  });
  addReadable(el, text);

  return { lines, revert: () => restore(el) };
}
