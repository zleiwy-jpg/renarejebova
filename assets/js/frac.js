/* Kəsrləri saytın hər yerində alt-alta göstərir (sonradan yaranan mətnlər də daxil).
   Yazı qaydası:
     3/5, √3/2, x/12          — "/" boşluqsuz: yalnız yanındakı iki ifadə kəsr olur
     a·h / 2, (a + b) / 2     — "/" boşluqlu: soldakı bütün hasil surət olur
   textContent dəyişmir: "/" və mötərizələr gizli saxlanılır. */
(() => {
  "use strict";

  const group = String.raw`\((?:[^()/]|\([^()/]*\))*\)`;
  const number = String.raw`\d+(?:[.,]\d+)?[a-zπ]?`;
  const letter = String.raw`[a-zA-Zπ](?!\p{L})`;
  const marks = String.raw`[₀-₉ₙ]*[²³ⁿ]?`;
  const atom = String.raw`√?(?:${group}|${number}|${letter})${marks}`;
  // "^" yanında kəsr qurulmur: x^2/4 yazısında 2 qüvvət göstəricisidir, surət deyil
  const start = String.raw`(?<![\p{L}\p{N}.,/^])`;
  const end = String.raw`(?![\p{L}\p{N}/^])`;
  const pattern = new RegExp(
    // boşluqlu: hasil / ifadə
    String.raw`${start}([−-]?${atom}(?:(?: ?· ?)?${atom})*) / ([−-]?${atom})${end}` +
    // boşluqsuz: ifadə/ifadə
    String.raw`|${start}([−-]?${atom})/([−-]?${atom})${end}`,
    "gu"
  );
  const skip = "script, style, textarea, select, option, svg, m-frac, .answered-count, [contenteditable]";

  const make = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };

  // surət və ya məxrəc bütöv mötərizədirsə, mötərizə gizlədilir
  function part(tag, text) {
    const node = make(tag);
    if (new RegExp(`^${group}$`).test(text)) {
      node.append(make("m-hide", "("), text.slice(1, -1), make("m-hide", ")"));
    } else {
      node.textContent = text;
    }
    return node;
  }

  function convert(textNode) {
    const text = textNode.nodeValue;
    if (!text.includes("/") || !textNode.parentElement || textNode.parentElement.closest(skip)) return;
    const matches = [...text.matchAll(pattern)];
    if (!matches.length) return;

    const wrapper = make("m-text");
    let position = 0;
    for (const match of matches) {
      const spaced = match[1] !== undefined;
      const top = spaced ? match[1] : match[3];
      const bottom = spaced ? match[2] : match[4];
      const fraction = make("m-frac");
      fraction.append(part("m-num", top), make("m-hide", spaced ? " / " : "/"), part("m-den", bottom));
      wrapper.append(text.slice(position, match.index), fraction);
      position = match.index + match[0].length;
    }
    wrapper.append(text.slice(position));
    textNode.replaceWith(wrapper);
  }

  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) return convert(node);
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest(skip)) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const found = [];
    while (walker.nextNode()) found.push(walker.currentNode);
    found.forEach(convert);
  }

  const style = make("style", `
    m-frac { display: inline-flex; flex-direction: column; align-items: center; margin: 0 0.15em; vertical-align: middle; line-height: 1.25; white-space: nowrap; text-indent: 0; position: relative; }
    m-num { padding: 0 0.25em; }
    m-den { align-self: stretch; padding: 0 0.25em; border-top: 0.08em solid currentColor; text-align: center; }
    m-hide { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: pre; }  `);
  document.head.append(style);

  walk(document.body);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "characterData") convert(record.target);
      else record.addedNodes.forEach(walk);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
})();
