import type { DocxHeading, DocxOutlineSpyView } from '../types';

export interface OutlineSpy {
  update: (headings: DocxHeading[]) => void;
  destroy: () => void;
}

export function createOutlineScrollSpy(options: {
  view: DocxOutlineSpyView;
  root: HTMLElement;
  headings: DocxHeading[];
  onActive: (pos: number) => void;
}): OutlineSpy {
  let headings = options.headings.slice();
  const scroller = findScroller(options.view.dom ?? options.root);
  const onScroll = () => {
    if (!scroller || headings.length === 0) return;
    const top = scroller.getBoundingClientRect().top + 24;
    let active = headings[0];
    const nodes = scroller.querySelectorAll('[data-outline-pos], h1, h2, h3, h4, h5, h6, p');
    nodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.top <= top) {
        const text = node.textContent?.trim() ?? '';
        const found = headings.find((item) => item.text === text);
        if (found) active = found;
      }
    });
    if (active) options.onActive(active.pos);
  };
  scroller?.addEventListener('scroll', onScroll, { passive: true });
  return {
    update(next) {
      headings = next.slice();
      onScroll();
    },
    destroy() {
      scroller?.removeEventListener('scroll', onScroll);
    },
  };
}

function findScroller(root: HTMLElement | undefined): HTMLElement | null {
  if (!root) return null;
  const prose = root.querySelector('.ProseMirror') as HTMLElement | null;
  let node: HTMLElement | null = prose?.parentElement ?? root;
  while (node) {
    const style = getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY)) return node;
    node = node.parentElement;
  }
  return prose?.parentElement ?? root;
}
