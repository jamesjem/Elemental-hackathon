// DOM helpers shared by every view. Views build their DOM with el(); text always
// goes in as text nodes, so data can never turn into markup.
import { SOURCES } from '../lib/sources.js';

function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === false || child === undefined) continue;
    if (Array.isArray(child)) appendChildren(parent, child);
    else if (child instanceof Node) parent.appendChild(child);
    else parent.appendChild(document.createTextNode(String(child)));
  }
}

// el('a', {class: 'btn', href: '#/'}, 'text', childNode, [more, children])
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'class') node.className = String(value);
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  appendChildren(node, children);
  return node;
}

export function card(title, ...children) {
  return el('section', { class: 'card' }, el('h2', {}, title), ...children);
}

// A tappable "ที่มา" under a number: opens in place, so it works offline; the link needs signal.
export function sourceNote(...ids) {
  const items = ids.map((id) => {
    const s = SOURCES[id];
    if (!s) throw new Error(`unknown source: ${id}`);
    return el(
      'li',
      {},
      el('strong', {}, s.org), ': ', s.title,
      s.note ? el('div', { class: 'muted' }, s.note) : null,
      s.url ? el('div', {}, el('a', { href: s.url, target: '_blank', rel: 'noopener' }, 'เปิดเอกสาร'), s.checked ? ` (ตรวจเมื่อ ${s.checked})` : null) : null,
    );
  });
  return el('details', { class: 'src' }, el('summary', {}, 'ที่มา'), el('ul', {}, items));
}

// Asks the router in app.js to draw the current page again.
export function rerender() {
  window.dispatchEvent(new Event('fireair:rerender'));
}
