/* Investing and retirement words students may not have learned yet (Unit 7, days 7-10).
   The first time each word shows up in a question, life choice or start step, it gets a dotted underline.
   Tapping or hovering it shows a short definition. It works on phones and iPads (tap) and never picks an answer. */
(function () {
  "use strict";
  const TERMS = [
    ["sp500", /\bS&P 500\b/, "The 500 largest U.S. companies. People use it to measure how the whole stock market is doing."],
    ["index", /\bindex funds?\b/i, "A fund that buys every stock on a list, like the 500 companies in the S&P 500, so you own a small piece of all of them. Index funds have very low fees."],
    ["mutual", /\bmutual funds?\b/i, "A fund that pools money from many people to buy many stocks or bonds at once."],
    ["divers", /\bdiversif(?:ication|ied|y)\b/i, "Spreading your money across many investments, so one bad one can't sink you."],
    ["alloc", /\basset allocation\b/i, "How you split your money between kinds of investments, like stocks and bonds."],
    ["fee", /\bfund fees?\b|\bexpense ratio\b/i, "The yearly fee a fund takes, as a percent of your money. A 0.05% fee is 5 cents for every $100 you have."],
    ["match", /\bemployer(?:'s)? match\b|\b(?:company|employer) match(?:es|ing)?\b/i, "Free money your employer adds to your 401(k) when you put money in, up to a limit. For example, they add $1 for each $1 you put in, up to 5% of your pay."],
    ["k401", /\b401\(k\)s?/i, "A retirement account through your job. Money goes in straight from your paycheck, grows for decades, and many employers add a match."],
    ["b403", /\b403\(b\)s?/i, "The same as a 401(k), for teachers, hospitals and nonprofits."],
    ["ira", /\bIRAs?\b/, "An Individual Retirement Account. You open it yourself, not through a job."],
    ["roth", /\bRoth\b/, "A Roth account: you pay taxes on the money now, and everything you take out in retirement is tax-free."],
    ["trad", /\btraditional\b(?= (?:401|403|IRA|account)|:)/i, "A traditional account: you skip taxes on the money now, and you pay income tax when you take it out in retirement."],
    ["bond", /\bbonds?\b/i, "A loan you make to the government or a company. It pays you interest. Safer than stocks, but it usually grows less."],
  ];
  // Spanish meanings, for students who turned on 🌐 Español (Google Translate doesn't translate these)
  const ES = { sp500: "Las 500 empresas más grandes de EE. UU. Se usa para medir cómo le va a toda la bolsa de valores.",
    index: "Un fondo que compra todas las acciones de una lista, como las 500 empresas del S&P 500, así que tienes un pedacito de todas. Cobra comisiones muy bajas.",
    mutual: "Un fondo que junta el dinero de muchas personas para comprar muchas acciones o bonos a la vez.",
    divers: "Repartir tu dinero en muchas inversiones, para que una mala no te hunda.",
    alloc: "Cómo repartes tu dinero entre tipos de inversiones, como acciones y bonos.",
    fee: "La comisión anual que cobra un fondo, como porcentaje de tu dinero. Una comisión de 0.05% son 5 centavos por cada $100.",
    match: "Dinero gratis que tu empleador agrega a tu 401(k) cuando tú pones dinero, hasta un límite.",
    k401: "Una cuenta de jubilación por medio de tu trabajo. El dinero sale directo de tu cheque, crece por décadas y muchos empleadores agregan una contribución.",
    b403: "Igual que un 401(k), para maestros, hospitales y organizaciones sin fines de lucro.",
    ira: "Una cuenta individual de jubilación (IRA). La abres tú mismo, no por medio de un trabajo.",
    roth: "Cuenta Roth: pagas impuestos sobre el dinero ahora, y todo lo que sacas en la jubilación está libre de impuestos.",
    trad: "Cuenta tradicional: no pagas impuestos ahora, y pagas impuesto sobre la renta cuando sacas el dinero en la jubilación.",
    bond: "Un préstamo que le haces al gobierno o a una empresa. Te paga interés. Más seguro que las acciones, pero normalmente crece menos." };
  const LANG_ES = !!(window.QLSLang && window.QLSLang.es);
  const HOLDERS = ".q, .lc-card, .wiz-step";
  const SKIP = "button, select, option, input, textarea, script, style, code, kbd, a, h2, h3, .term, .term-def, .ps-head, #printSheet, .calc-panel";
  function mark(holder) {
    for (const [key, re, def] of TERMS) {
      if (holder.querySelector(`.term[data-t="${key}"]`)) continue;
      const walker = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && !n.parentElement.closest(SKIP) && re.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
      const node = walker.nextNode(); if (!node) continue;
      const m = node.nodeValue.match(re); if (!m) continue;
      const after = node.splitText(m.index); after.splitText(m[0].length);
      // the meaning lives in an attribute and shows with CSS, so it never becomes part of the question's text
      const span = document.createElement("span");
      span.className = "term"; span.dataset.t = key; const mean = LANG_ES && ES[key] ? ES[key] : def; span.dataset.def = "📘 " + mean; span.tabIndex = 0; span.setAttribute("role", "button");
      span.setAttribute("aria-label", `${after.nodeValue}: ${mean}`);
      span.textContent = after.nodeValue; after.replaceWith(span);
    }
  }
  function scan(root) { (root.matches && root.matches(HOLDERS) ? [root] : []).concat([...(root.querySelectorAll ? root.querySelectorAll(HOLDERS) : [])]).forEach(mark); }
  let queued = false;
  const later = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; scan(document.body); }); };
  // a tap shows the word's meaning; it never selects the answer the word sits in
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest(".term"); if (!t) { document.querySelectorAll(".term.open").forEach((x) => x.classList.remove("open")); return; }
    e.preventDefault(); e.stopPropagation();
    const was = t.classList.contains("open"); document.querySelectorAll(".term.open").forEach((x) => x.classList.remove("open")); if (!was) t.classList.add("open");
  }, true);
  document.addEventListener("keydown", (e) => { const t = e.target.closest && e.target.closest(".term"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.classList.toggle("open"); } });
  const start = () => { scan(document.body); new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
