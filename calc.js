/* =====================================================================
   Built-in graphing calculator (works like a TI-84 for this exam)
   - Calc: arithmetic, powers, roots, logs, nCr/nPr, factorial, Ans
   - Stats: lists L1–L2, 1-Var Stats, LinReg(ax+b), normalcdf, invNorm, binompdf/cdf
   - Graph: Y1 and Y2 with a window
   The exam shows the 🧮 button only on calculation questions (window.QLSCalc.setAvailable).
   ===================================================================== */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  let ans = 0, lists = { L1: [], L2: [] }, available = false;

  // ---------- math helpers ----------
  const fact = (n) => { if (n < 0 || n !== Math.floor(n)) throw new Error("DOMAIN"); if (n > 170) return Infinity; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; };
  const nCr = (n, r) => { if (r < 0 || r > n || n !== Math.floor(n) || r !== Math.floor(r)) throw new Error("DOMAIN"); r = Math.min(r, n - r); let t = 1; for (let k = 1; k <= r; k++) t = (t * (n - r + k)) / k; return Math.round(t); };
  const nPr = (n, r) => { if (r < 0 || r > n || n !== Math.floor(n) || r !== Math.floor(r)) throw new Error("DOMAIN"); let t = 1; for (let k = 0; k < r; k++) t *= n - k; return t; };
  // complementary error function (Numerical Recipes erfcc; relative error < 1.2e-7), refined for the normal cdf below
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  // standard normal cdf by Simpson's rule on the density (accurate to about 1e-12 for |z| < 40)
  function Phi(z) {
    if (z === Infinity) return 1; if (z === -Infinity) return 0;
    if (Math.abs(z) > 8) return z > 0 ? 1 - 0.5 * erfc(z / Math.SQRT2) : 0.5 * erfc(-z / Math.SQRT2);
    const a = 0, b = Math.abs(z), n = 2000, h = (b - a) / n, f = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
    let s = f(a) + f(b);
    for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h);
    const area = (s * h) / 3;
    return z >= 0 ? 0.5 + area : 0.5 - area;
  }
  // inverse normal (Acklam), then two Newton steps
  function invPhi(p) {
    if (!(p > 0 && p < 1)) throw new Error("DOMAIN");
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425; let x;
    if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p <= 1 - pl) { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    else { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    for (let k = 0; k < 2; k++) { const e = Phi(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); x -= u / (1 + x * u / 2); }
    return x;
  }
  const binompdf = (n, p, x) => nCr(n, x) * Math.pow(p, x) * Math.pow(1 - p, n - x);
  const sorted = (L) => L.slice().sort((x, y) => x - y);
  const med = (L) => { const s = sorted(L), n = s.length; if (!n) throw new Error("DIM"); return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const sum = (L) => L.reduce((t, x) => t + x, 0);
  const mean = (L) => { if (!L.length) throw new Error("DIM"); return sum(L) / L.length; };
  const sampleVar = (L) => { if (L.length < 2) throw new Error("DIM"); const m = mean(L); return L.reduce((t, x) => t + (x - m) * (x - m), 0) / (L.length - 1); };
  const popVar = (L) => { const m = mean(L); return L.reduce((t, x) => t + (x - m) * (x - m), 0) / L.length; };
  // TI-84 quartiles: medians of the lower and upper halves (the middle value is left out when n is odd)
  function quartiles(L) {
    const s = sorted(L), n = s.length, h = Math.floor(n / 2);
    if (n < 2) return [s[0], s[0]];
    return [med(s.slice(0, h)), med(s.slice(n % 2 ? h + 1 : h))];
  }
  const asList = (v) => (Array.isArray(v) ? v : [v]);

  const FUNCS = {
    sqrt: (x) => { if (x < 0) throw new Error("NONREAL ANSWER"); return Math.sqrt(x); },
    abs: Math.abs, ln: (x) => { if (x <= 0) throw new Error("DOMAIN"); return Math.log(x); }, log: (x, base) => { if (x <= 0) throw new Error("DOMAIN"); return base ? Math.log(x) / Math.log(base) : Math.log10(x); },
    sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp,
    round: (x, d) => { const f = Math.pow(10, d || 0); return Math.round(x * f) / f; }, int: Math.floor, ipart: Math.trunc,
    ncr: nCr, npr: nPr,
    mean: (L) => mean(asList(L)), median: (L) => med(asList(L)), sum: (L) => sum(asList(L)),
    stddev: (L) => Math.sqrt(sampleVar(asList(L))), variance: (L) => sampleVar(asList(L)),
    min: (...a) => Math.min(...a.flatMap(asList)), max: (...a) => Math.max(...a.flatMap(asList)),
    normalcdf: (lo, hi, mu, sd) => { mu = mu == null ? 0 : mu; sd = sd == null ? 1 : sd; if (sd <= 0) throw new Error("DOMAIN"); return Phi((hi - mu) / sd) - Phi((lo - mu) / sd); },
    normalpdf: (x, mu, sd) => { mu = mu == null ? 0 : mu; sd = sd == null ? 1 : sd; return Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI)); },
    invnorm: (p, mu, sd) => (mu == null ? 0 : mu) + (sd == null ? 1 : sd) * invPhi(p),
    binompdf: (n, p, x) => (x == null ? Array.from({ length: n + 1 }, (_, k) => binompdf(n, p, k)) : binompdf(n, p, x)),
    binomcdf: (n, p, x) => { let t = 0; for (let k = 0; k <= x; k++) t += binompdf(n, p, k); return Math.min(1, t); },
  };

  // ---------- expression parser (no eval) ----------
  function tokenize(src) {
    const s = src.replace(/×|\*/g, "*").replace(/÷/g, "/").replace(/−|–/g, "-").replace(/π/g, " pi ").replace(/²/g, "^2").replace(/√/g, " sqrt ").replace(/\{/g, "[").replace(/\}/g, "]");
    const out = []; let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (num) { out.push({ t: "n", v: parseFloat(num[0]) }); i += num[0].length; continue; }
      const id = /^[A-Za-z][A-Za-z0-9]*/.exec(s.slice(i));
      if (id) { out.push({ t: "id", v: id[0] }); i += id[0].length; continue; }
      if ("+-*/^!(),[]".includes(ch)) { out.push({ t: ch }); i++; continue; }
      throw new Error("SYNTAX");
    }
    return out;
  }
  function evaluate(src, vars) {
    const T = tokenize(src); let p = 0;
    const peek = () => T[p], take = (t) => { if (!T[p] || T[p].t !== t) throw new Error("SYNTAX"); return T[p++]; };
    const startsFactor = (tk) => tk && (tk.t === "n" || tk.t === "id" || tk.t === "(" || tk.t === "[");
    const bin = (a, b, f) => (Array.isArray(a) || Array.isArray(b) ? (() => { const A = asList(a), B = asList(b), n = Math.max(A.length, B.length); if (Array.isArray(a) && Array.isArray(b) && A.length !== B.length) throw new Error("DIM MISMATCH"); return Array.from({ length: n }, (_, k) => f(A[Array.isArray(a) ? k : 0], B[Array.isArray(b) ? k : 0])); })() : f(a, b));
    function expr() { let v = term(); while (peek() && (peek().t === "+" || peek().t === "-")) { const o = T[p++].t, r = term(); v = bin(v, r, o === "+" ? (x, y) => x + y : (x, y) => x - y); } return v; }
    function term() {
      let v = unary();
      for (;;) {
        const tk = peek();
        if (tk && (tk.t === "*" || tk.t === "/")) { p++; const r = unary(); v = bin(v, r, tk.t === "*" ? (x, y) => x * y : (x, y) => { if (y === 0) throw new Error("DIVIDE BY 0"); return x / y; }); }
        else if (startsFactor(tk)) { const r = power(); v = bin(v, r, (x, y) => x * y); } // implied multiplication: 2(3), 3x, 2pi
        else return v;
      }
    }
    function unary() { if (peek() && peek().t === "-") { p++; const v = unary(); return bin(v, 0, (x) => -x); } if (peek() && peek().t === "+") { p++; return unary(); } return power(); }
    function power() { const b = postfix(); if (peek() && peek().t === "^") { p++; const e = unary(); return bin(b, e, (x, y) => { const r = Math.pow(x, y); if (isNaN(r)) throw new Error("NONREAL ANSWER"); return r; }); } return b; }
    function postfix() { let v = primary(); while (peek() && peek().t === "!") { p++; v = bin(v, 0, (x) => fact(x)); } return v; }
    function primary() {
      const tk = T[p++];
      if (!tk) throw new Error("SYNTAX");
      if (tk.t === "n") return tk.v;
      if (tk.t === "(") { const v = expr(); if (peek() && peek().t === ")") p++; return v; } // like a TI, a missing ")" at the end is OK
      if (tk.t === "[") { const items = []; if (peek() && peek().t !== "]") { items.push(expr()); while (peek() && peek().t === ",") { p++; items.push(expr()); } } take("]"); return items.flatMap(asList); }
      if (tk.t === "id") {
        const name = tk.v, lo = name.toLowerCase();
        if (lo === "pi") return Math.PI;
        if (lo === "e" && !(peek() && peek().t === "(")) return Math.E;
        if (lo === "ans") return ans;
        if (/^l[1-6]$/.test(lo)) return (lists[name.toUpperCase()] || []).slice();
        if (vars && lo in vars) return vars[lo];
        if (FUNCS[lo]) {
          let args = [];
          if (peek() && peek().t === "(") { p++; if (peek() && peek().t !== ")") { args.push(expr()); while (peek() && peek().t === ",") { p++; args.push(expr()); } } if (peek() && peek().t === ")") p++; }
          else args = [power()]; // like "sqrt 9" or "ln 5"
          const listy = ["mean", "median", "sum", "stddev", "variance", "min", "max"].includes(lo);
          if (!listy && args.length === 1 && Array.isArray(args[0])) return args[0].map((x) => FUNCS[lo](x));
          return FUNCS[lo](...args);
        }
        throw new Error("UNDEFINED: " + name);
      }
      throw new Error("SYNTAX");
    }
    const v = expr();
    if (p < T.length) throw new Error("SYNTAX");
    return v;
  }
  // TI-style number display: up to 10 significant digits
  function show(v) {
    if (Array.isArray(v)) return "{" + v.map(show).join(", ") + "}";
    if (!isFinite(v)) return v > 0 ? "OVERFLOW" : "ERROR";
    if (v === 0) return "0";
    const a = Math.abs(v);
    if (a >= 1e10 || a < 1e-9) { const [m, e] = v.toExponential(9).split("e"); return String(Number(m)) + "E" + Number(e); }
    return String(Number(v.toPrecision(10)));
  }

  // ---------- panel ----------
  const KEYS = [
    ["x²", "^2"], ["^", "^"], ["√(", "√("], ["(", "("], [")", ")"],
    ["ln(", "ln("], ["log(", "log("], ["π", "π"], [",", ","], ["!", "!"],
    ["7", "7"], ["8", "8"], ["9", "9"], ["÷", "÷"], ["DEL", "DEL"],
    ["4", "4"], ["5", "5"], ["6", "6"], ["×", "×"], ["CLEAR", "CLEAR"],
    ["1", "1"], ["2", "2"], ["3", "3"], ["−", "−"], ["Ans", "Ans"],
    ["0", "0"], [".", "."], ["(−)", "-"], ["+", "+"], ["ENTER", "ENTER"],
  ];
  function buildPanel() {
    if ($("calcPanel")) return;
    const st = document.createElement("style");
    st.textContent = `.calc-dist{flex-wrap:wrap;gap:6px}.calc-how-btn{background:#334155!important;color:#f8fafc!important}
.calc-wiz-sub{font-family:system-ui,sans-serif;font-size:.78rem;color:#94a3b8;font-weight:400}
.calc-step{margin:8px 0 4px;font-size:.85rem;color:#e5e7eb}.calc-step code{background:#3f4652;padding:0 4px;border-radius:4px}
.calc-kind{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 2px}.calc-kind .calc-act{font-size:.8rem;padding:6px 8px}
.calc-kind .calc-act.on{outline:3px solid #facc15;outline-offset:1px}
.calc-guide{margin-top:10px;padding:10px 12px;border:1px solid #475569;border-radius:10px;background:#0b1220;color:#e5e7eb;font-size:.85rem}
.calc-guide p{margin:6px 0}.calc-guide ol{margin:6px 0;padding-left:20px}.calc-guide ul{margin:4px 0;padding-left:18px}.calc-guide li{margin:3px 0}
.calc-guide code{background:#3f4652;padding:0 4px;border-radius:4px;color:#f8fafc}`;
    document.head.appendChild(st);
    const btn = document.createElement("button");
    btn.id = "calcBtn"; btn.type = "button"; btn.className = "calc-fab no-print"; btn.hidden = true;
    btn.innerHTML = "🧮 Calculator"; btn.setAttribute("aria-label", "Open the graphing calculator");
    const pn = document.createElement("div");
    pn.id = "calcPanel"; pn.className = "calc-panel no-print"; pn.hidden = true; pn.setAttribute("role", "dialog"); pn.setAttribute("aria-label", "Graphing calculator");
    pn.innerHTML = `<div class="calc-head"><strong>🧮 Graphing calculator</strong><span class="calc-sub">TI-84 style</span><button type="button" class="calc-zm" id="calcZoomOut" aria-label="Make the calculator smaller" title="Smaller">A−</button><button type="button" class="calc-zm" id="calcZoomIn" aria-label="Make the calculator bigger" title="Bigger">A+</button><button type="button" class="calc-x" id="calcClose" aria-label="Close the calculator">✕</button></div>
      <div class="calc-tabs" role="tablist"><button type="button" class="on" data-ct="calc">Calc</button><button type="button" data-ct="stat">Stats</button><button type="button" data-ct="graph">Graph</button><button type="button" data-ct="help">Help</button></div>
      <div class="calc-pane" data-cp="calc">
        <div class="calc-screen" id="calcHist" aria-live="polite"></div>
        <input id="calcIn" class="calc-in" type="text" autocomplete="off" spellcheck="false" aria-label="Type a calculation, then press Enter" placeholder="Type, then press ENTER">
        <div class="calc-keys">${KEYS.map(([l, v]) => `<button type="button" data-k="${v}" class="${/^(ENTER)$/.test(v) ? "enter" : /^(CLEAR|DEL)$/.test(v) ? "clr" : /^[0-9.]$/.test(v) ? "num" : ""}">${l}</button>`).join("")}</div>
        <div class="calc-row calc-dist"><button type="button" class="calc-act" id="calcNcdfOpen">normalcdf(</button><button type="button" class="calc-act calc-how-btn" id="calcNcdfHow">❓ How to use normalcdf</button></div>
        <div class="calc-wiz" id="calcNcdf" hidden>
          <p class="calc-wiz-h"><strong>normalcdf</strong> <span class="calc-wiz-sub">finds the share of a Normal curve between two numbers</span></p>
          <p class="calc-step"><b>1.</b> What does the question ask about?</p>
          <div class="calc-kind"><button type="button" class="calc-act" data-nk="below">Less than a number</button><button type="button" class="calc-act" data-nk="between">Between two numbers</button><button type="button" class="calc-act" data-nk="above">More than a number</button></div>
          <p class="calc-step" id="ncKindTip"><b>2.</b> Fill in all four boxes. Press Enter to go to the next box.</p>
          <label>lower: <input id="ncLo" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="smallest value"></label>
          <label>upper: <input id="ncHi" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="largest value"></label>
          <label>μ: <input id="ncMu" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="the mean"></label>
          <label>σ: <input id="ncSd" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="the standard deviation"></label>
          <p class="calc-hint">No lower limit (“less than”)? lower is <code>−1E99</code>. No upper limit (“more than”)? upper is <code>1E99</code>. Type the numbers without the % sign: 12% is <code>12</code>.</p>
          <p class="calc-step"><b>3.</b> Press <strong>Paste</strong>. The answer is a decimal. <strong>× 100</strong> makes it a percent.</p>
          <p class="calc-wiz-err" id="ncErr" aria-live="polite"></p>
          <div class="calc-row"><button type="button" class="calc-act" id="ncPaste">Paste</button><button type="button" class="calc-act calc-cancel" id="ncCancel">Cancel</button></div>
        </div>
      </div>
      <div class="calc-pane" data-cp="stat" hidden>
        <label>L1 <textarea id="calcL1" rows="2" placeholder="Numbers with commas or spaces: 12, 15, 9, 20"></textarea></label>
        <label>L2 <textarea id="calcL2" rows="2" placeholder="(for LinReg) y-values in the same order"></textarea></label>
        <div class="calc-row"><button type="button" class="calc-act" id="calc1Var">1-Var Stats L1</button><button type="button" class="calc-act" id="calcLinReg">LinReg(ax+b) L1, L2</button><button type="button" class="calc-act" id="calc2Var">2-Var Stats</button></div>
        <div class="calc-screen" id="calcStatOut"></div>
        <p class="calc-hint">In <strong>Calc</strong> you can also use L1 and L2: <code>mean(L1)</code>, <code>median(L1)</code>, <code>sum(L1)</code>, <code>stdDev(L1)</code>, <code>normalcdf(lo,hi,μ,σ)</code>, <code>invNorm(area,μ,σ)</code>, <code>binompdf(n,p,x)</code>, <code>binomcdf(n,p,x)</code>, <code>nCr(n,r)</code>.</p>
      </div>
      <div class="calc-pane" data-cp="graph" hidden>
        <label>Y1 = <input id="calcY1" type="text" spellcheck="false" placeholder="like 2x+3 or 1000(1.08)^x"></label>
        <label>Y2 = <input id="calcY2" type="text" spellcheck="false" placeholder="optional"></label>
        <div class="calc-win"><label>Xmin <input id="calcXmin" type="text" value="-10"></label><label>Xmax <input id="calcXmax" type="text" value="10"></label><label>Ymin <input id="calcYmin" type="text" value="-10"></label><label>Ymax <input id="calcYmax" type="text" value="10"></label></div>
        <div class="calc-row"><button type="button" class="calc-act" id="calcGraph">GRAPH</button><button type="button" class="calc-act" id="calcFit">ZoomFit</button><button type="button" class="calc-act" id="calcStd">ZStandard</button></div>
        <canvas id="calcCanvas" width="320" height="220" aria-label="Graph"></canvas>
        <div class="calc-row"><label class="calc-trace">TRACE x = <input id="calcTx" type="text" value="0"></label><span id="calcTy" class="calc-ty"></span></div>
      </div>
      <div class="calc-pane calc-help" data-cp="help" hidden>
        <p><strong>Like your TI-84:</strong></p>
        <ul>
          <li><code>(−)</code> is the negative sign; <code>−</code> subtracts. Typing a minus sign works for both.</li>
          <li>Powers: <code>1.08^30</code>. Roots: <code>√(49)</code>. Percent: type the decimal, like <code>0.0765</code>.</li>
          <li><code>Ans</code> is your last answer, so <code>Ans×12</code> works.</li>
          <li>Stats: put data in L1 (and L2), then press <strong>1-Var Stats</strong> or <strong>LinReg</strong>. Sx is the sample standard deviation, σx is the population one.</li>
          <li>Normal: see <strong>How to use normalcdf</strong> below.</li>
          <li>Graph: type Y1 with <code>x</code>, then press GRAPH. Use TRACE to find y for any x.</li>
        </ul>
        <div class="calc-guide" id="calcNcdfGuide">
          <p><strong>📊 How to use normalcdf</strong></p>
          <p>normalcdf tells you what share of a Normal curve falls between a <b>lower</b> number and an <b>upper</b> number.</p>
          <ol>
            <li>Go to the <strong>Calc</strong> tab and press <strong>normalcdf(</strong>.</li>
            <li>Pick what the question asks about:
              <ul>
                <li><b>Less than</b> a number (“below,” “lose money,” “under”): lower = <code>−1E99</code>, upper = that number.</li>
                <li><b>More than</b> a number (“above,” “over,” “gain more than”): lower = that number, upper = <code>1E99</code>.</li>
                <li><b>Between</b> two numbers: lower = the smaller one, upper = the bigger one.</li>
              </ul></li>
            <li>Type the mean in <b>μ</b> and the standard deviation in <b>σ</b>. Leave off % and $ signs.</li>
            <li>Press <strong>Paste</strong>. The calculator shows a decimal, like <code>0.9332</code>.</li>
            <li>For a percent, multiply by 100: <code>0.9332 × 100 = 93.32%</code>. The calculator shows this for you too.</li>
          </ol>
          <p><b>Example:</b> Test scores are Normal with mean 70 and SD 10. What percent of students score <b>below 85</b>?<br>“Below” means less than, so lower = <code>−1E99</code>, upper = <code>85</code>, μ = <code>70</code>, σ = <code>10</code>.<br>normalcdf(−1E99, 85, 70, 10) = 0.9332, so about <b>93.32%</b>.</p>
          <p><b>“Lose money”</b> means a return below 0, so upper = <code>0</code>.</p>
          <div class="calc-row"><button type="button" class="calc-act" id="calcNcdfTry">Try the example</button></div>
        </div>
      </div>`;
    document.body.appendChild(btn); document.body.appendChild(pn);
    btn.addEventListener("click", () => open(true));
    $("calcClose").addEventListener("click", () => open(false));
    // zoom the calculator in or out (saved on this computer), so students can read the numbers on any screen
    let cz = 1; try { cz = parseFloat(localStorage.getItem("qls-calc-zoom")) || 1; } catch (e) {}
    const applyZoom = () => {
      cz = Math.min(2, Math.max(0.7, Math.round(cz * 10) / 10));
      pn.style.zoom = cz;
      pn.style.maxHeight = `calc((100vh - 20px) / ${cz})`; pn.style.maxWidth = `calc((100vw - 20px) / ${cz})`;
      try { localStorage.setItem("qls-calc-zoom", String(cz)); } catch (e) {}
    };
    applyZoom();
    $("calcZoomIn").addEventListener("click", (e) => { e.stopPropagation(); cz += 0.1; applyZoom(); });
    $("calcZoomOut").addEventListener("click", (e) => { e.stopPropagation(); cz -= 0.1; applyZoom(); });
    pn.querySelectorAll("[data-ct]").forEach((b) => b.addEventListener("click", () => {
      pn.querySelectorAll("[data-ct]").forEach((x) => x.classList.toggle("on", x === b));
      pn.querySelectorAll("[data-cp]").forEach((x) => (x.hidden = x.dataset.cp !== b.dataset.ct));
      if (b.dataset.ct === "graph") graph();
    }));
    const inp = $("calcIn");
    pn.querySelector(".calc-keys").addEventListener("click", (e) => {
      const k = e.target.closest("[data-k]"); if (!k) return;
      const v = k.dataset.k;
      if (v === "ENTER") run();
      else if (v === "CLEAR") { if (inp.value) inp.value = ""; else $("calcHist").innerHTML = ""; }
      else if (v === "DEL") inp.value = inp.value.slice(0, -1);
      else {
        // like a TI: an operator first means "use the last answer"
        if (!inp.value && /^(\^2|\^|×|÷|\+|−|!)$/.test(v) && $("calcHist").children.length) inp.value = "Ans";
        inp.value += v;
      }
      inp.focus();
    });
    // normalcdf prompts like the TI-84: lower, upper, μ, σ, then Paste
    const wiz = $("calcNcdf"), ncIds = ["ncLo", "ncHi", "ncMu", "ncSd"];
    const ncOpen = (on) => {
      wiz.hidden = !on; pn.querySelector(".calc-keys").hidden = on; $("calcNcdfOpen").hidden = on; inp.hidden = on;
      $("ncErr").textContent = "";
      if (on) $("ncLo").focus(); else inp.focus();
    };
    $("calcNcdfOpen").addEventListener("click", () => ncOpen(true));
    $("calcNcdfHow").addEventListener("click", () => showHelp());
    const KIND_TIP = {
      below: "<b>2.</b> Less than: lower is <code>−1E99</code> (no lower limit). Type the number in <b>upper</b>, then μ and σ.",
      above: "<b>2.</b> More than: upper is <code>1E99</code> (no upper limit). Type the number in <b>lower</b>, then μ and σ.",
      between: "<b>2.</b> Between: type the smaller number in <b>lower</b> and the bigger one in <b>upper</b>, then μ and σ.",
    };
    wiz.querySelectorAll("[data-nk]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.nk;
      wiz.querySelectorAll("[data-nk]").forEach((x) => x.classList.toggle("on", x === b));
      $("ncKindTip").innerHTML = KIND_TIP[k];
      if (k === "below") { $("ncLo").value = "−1E99"; if (/1E99/.test($("ncHi").value)) $("ncHi").value = ""; $("ncHi").focus(); }
      else if (k === "above") { $("ncHi").value = "1E99"; if (/1E99/.test($("ncLo").value)) $("ncLo").value = ""; $("ncLo").focus(); }
      else { ["ncLo", "ncHi"].forEach((id) => { if (/1E99/.test($(id).value)) $(id).value = ""; }); $("ncLo").focus(); }
    }));
    $("calcNcdfTry").addEventListener("click", () => {
      pn.querySelector('[data-ct="calc"]').click();
      ncOpen(true);
      wiz.querySelector('[data-nk="below"]').click();
      $("ncHi").value = "85"; $("ncMu").value = "70"; $("ncSd").value = "10";
      $("ncErr").textContent = "Example filled in. Press Paste to see the answer.";
      $("ncPaste").focus();
    });
    $("ncCancel").addEventListener("click", () => ncOpen(false));
    const ncPaste = () => {
      const vals = ncIds.map((id) => $(id).value.trim().replace(/−|–/g, "-"));
      const names = ["lower", "upper", "μ", "σ"];
      const miss = vals.findIndex((v) => !v);
      if (miss >= 0) { $("ncErr").textContent = `Type a number for ${names[miss]}.`; $(ncIds[miss]).focus(); return; }
      for (let k = 0; k < 4; k++) { try { const v = evaluate(vals[k]); if (typeof v !== "number" || !isFinite(v)) throw 0; } catch (e) { $("ncErr").textContent = `${names[k]} must be a number.`; $(ncIds[k]).focus(); return; } }
      if (evaluate(vals[3]) <= 0) { $("ncErr").textContent = "σ must be greater than 0."; $("ncSd").focus(); return; }
      ncOpen(false);
      inp.value = `normalcdf(${vals.join(",")})`;
      run();
      const last = $("calcHist").lastChild;
      if (last && !last.querySelector(".err") && typeof ans === "number" && isFinite(ans)) line("As a percent: Ans × 100", show(Math.round(ans * 1e6) / 1e4) + "%");
    };
    $("ncPaste").addEventListener("click", ncPaste);
    ncIds.forEach((id) => $(id).addEventListener("focus", (e) => e.target.select()));
    ncIds.forEach((id, k) => $(id).addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (k < 3) $(ncIds[k + 1]).focus(); else ncPaste();
    }));
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); run(); }
      else if (!inp.value && /^[+*/^]$/.test(e.key) && $("calcHist").children.length) inp.value = "Ans";
    });
    ["calcL1", "calcL2"].forEach((id, k) => $(id).addEventListener("input", () => { lists["L" + (k + 1)] = parseList($(id).value); }));
    $("calc1Var").addEventListener("click", oneVar);
    $("calcLinReg").addEventListener("click", linReg);
    $("calc2Var").addEventListener("click", twoVar);
    $("calcGraph").addEventListener("click", graph);
    $("calcFit").addEventListener("click", () => { zoomFit(); graph(); });
    $("calcStd").addEventListener("click", () => { [["calcXmin", -10], ["calcXmax", 10], ["calcYmin", -10], ["calcYmax", 10]].forEach(([id, v]) => ($(id).value = v)); graph(); });
    ["calcY1", "calcY2"].forEach((id) => $(id).addEventListener("keydown", (e) => { if (e.key === "Enter") graph(); }));
    $("calcTx").addEventListener("input", trace);
    // drag the panel by its title bar
    const head = pn.querySelector(".calc-head"); let drag = null;
    head.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; const r = pn.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; head.setPointerCapture(e.pointerId); });
    head.addEventListener("pointermove", (e) => { if (!drag) return; pn.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - drag.dx)) + "px"; pn.style.top = Math.max(0, Math.min(innerHeight - 60, e.clientY - drag.dy)) + "px"; pn.style.right = "auto"; pn.style.bottom = "auto"; });
    head.addEventListener("pointerup", () => (drag = null));
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const parseList = (t) => (t.match(/-?\d*\.?\d+(e[+-]?\d+)?/gi) || []).map(Number).filter((x) => isFinite(x));
  function line(expr, out, err) {
    const h = $("calcHist"), d = document.createElement("div");
    d.className = "calc-line"; d.innerHTML = `<div class="calc-expr">${esc(expr)}</div><div class="calc-ans${err ? " err" : ""}">${esc(out)}</div>`;
    h.appendChild(d); while (h.children.length > 30) h.removeChild(h.firstChild); h.scrollTop = h.scrollHeight;
  }
  function run() {
    const inp = $("calcIn"), src = inp.value.trim();
    if (!src) { if ($("calcHist").lastChild) { /* ENTER on an empty line repeats the last answer */ line("", show(ans)); } return; }
    try { const v = evaluate(src); if (!Array.isArray(v)) ans = v; line(src, show(v)); inp.value = ""; }
    catch (e) { line(src, "ERR: " + (e.message || "SYNTAX"), true); }
  }
  function statOut(rows) { $("calcStatOut").innerHTML = rows.map(([k, v]) => `<div class="calc-stat"><span>${k}</span><b>${typeof v === "number" ? show(v) : esc(v)}</b></div>`).join(""); }
  function oneVar() {
    const L = lists.L1 = parseList($("calcL1").value);
    if (!L.length) return statOut([["ERR", "Put numbers in L1 first."]]);
    const [q1, q3] = quartiles(L), s = sorted(L);
    statOut([["x̄ =", mean(L)], ["Σx =", sum(L)], ["Σx² =", sum(L.map((x) => x * x))], ["Sx =", L.length > 1 ? Math.sqrt(sampleVar(L)) : "—"], ["σx =", Math.sqrt(popVar(L))], ["n =", L.length], ["minX =", s[0]], ["Q1 =", q1], ["Med =", med(L)], ["Q3 =", q3], ["maxX =", s[s.length - 1]]]);
  }
  function pairs() {
    const X = lists.L1 = parseList($("calcL1").value), Y = lists.L2 = parseList($("calcL2").value);
    if (X.length < 2 || X.length !== Y.length) { statOut([["ERR", "L1 and L2 need the same number of values (at least 2)."]]); return null; }
    return [X, Y];
  }
  function linReg() {
    const P = pairs(); if (!P) return;
    const [X, Y] = P, n = X.length, mx = mean(X), my = mean(Y);
    let sxy = 0, sxx = 0, syy = 0; for (let k = 0; k < n; k++) { sxy += (X[k] - mx) * (Y[k] - my); sxx += (X[k] - mx) ** 2; syy += (Y[k] - my) ** 2; }
    if (!sxx) return statOut([["ERR", "All the x-values are the same."]]);
    const a = sxy / sxx, b = my - a * mx, r = syy ? sxy / Math.sqrt(sxx * syy) : 1;
    statOut([["LinReg", "y = ax + b"], ["a =", a], ["b =", b], ["r² =", r * r], ["r =", r]]);
    $("calcY1").value = `${show(a)}x+${show(b)}`.replace("+-", "-");
  }
  function twoVar() {
    const P = pairs(); if (!P) return;
    const [X, Y] = P;
    statOut([["x̄ =", mean(X)], ["Σx =", sum(X)], ["Σx² =", sum(X.map((x) => x * x))], ["Sx =", Math.sqrt(sampleVar(X))], ["σx =", Math.sqrt(popVar(X))], ["n =", X.length], ["ȳ =", mean(Y)], ["Σy =", sum(Y)], ["Σy² =", sum(Y.map((y) => y * y))], ["Sy =", Math.sqrt(sampleVar(Y))], ["σy =", Math.sqrt(popVar(Y))], ["Σxy =", sum(X.map((x, k) => x * Y[k]))]]);
  }
  const num = (id, d) => { try { const v = evaluate($(id).value || String(d)); return isFinite(v) ? v : d; } catch (e) { return d; } };
  function fns() { return ["calcY1", "calcY2"].map((id) => $(id).value.trim()).map((src) => (src ? (x) => { try { const v = evaluate(src, { x }); return typeof v === "number" ? v : NaN; } catch (e) { return NaN; } } : null)); }
  function zoomFit() {
    const xmin = num("calcXmin", -10), xmax = num("calcXmax", 10); let lo = Infinity, hi = -Infinity;
    fns().forEach((f) => { if (!f) return; for (let k = 0; k <= 200; k++) { const y = f(xmin + ((xmax - xmin) * k) / 200); if (isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); } } });
    if (!isFinite(lo)) return;
    if (lo === hi) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.05; $("calcYmin").value = show(lo - pad); $("calcYmax").value = show(hi + pad);
  }
  function graph() {
    const cv = $("calcCanvas"); if (!cv) return;
    const g = cv.getContext("2d"), W = cv.width, H = cv.height;
    const xmin = num("calcXmin", -10), xmax = num("calcXmax", 10), ymin = num("calcYmin", -10), ymax = num("calcYmax", 10);
    g.fillStyle = "#f8fbf4"; g.fillRect(0, 0, W, H);
    if (!(xmax > xmin && ymax > ymin)) { g.fillStyle = "#b91c1c"; g.fillText("ERR: WINDOW RANGE", 10, 20); return; }
    const X = (x) => ((x - xmin) / (xmax - xmin)) * W, Y = (y) => H - ((y - ymin) / (ymax - ymin)) * H;
    g.strokeStyle = "#cbd5c0"; g.lineWidth = 1; g.beginPath();
    if (xmin < 0 && xmax > 0) { g.moveTo(X(0), 0); g.lineTo(X(0), H); }
    if (ymin < 0 && ymax > 0) { g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); }
    g.stroke();
    ["#1d4ed8", "#be123c"].forEach((col, k) => {
      const f = fns()[k]; if (!f) return;
      g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); let pen = false, prev = null;
      for (let px = 0; px <= W; px++) {
        const x = xmin + ((xmax - xmin) * px) / W, y = f(x);
        if (!isFinite(y) || (prev != null && Math.abs(Y(y) - Y(prev)) > H * 2)) { pen = false; prev = isFinite(y) ? y : null; continue; }
        if (pen) g.lineTo(px, Y(y)); else { g.moveTo(px, Y(y)); pen = true; }
        prev = y;
      }
      g.stroke();
    });
    trace();
  }
  function trace() {
    const f = fns()[0], out = $("calcTy"); if (!out) return;
    let x; try { x = evaluate($("calcTx").value || "0"); } catch (e) { out.textContent = ""; return; }
    if (!f) { out.textContent = "Type Y1 first."; return; }
    const y = f(x); out.textContent = isFinite(y) ? `Y1 = ${show(y)}` : "Y1 is undefined there";
  }
  function showHelp() {
    open(true);
    const pn = $("calcPanel"); if (!pn || pn.hidden) return;
    pn.querySelector('[data-ct="help"]').click();
    const g = $("calcNcdfGuide"); if (g && g.scrollIntoView) g.scrollIntoView({ block: "start" });
  }
  function open(on) {
    buildPanel();
    $("calcPanel").hidden = !on || !available;
    $("calcBtn").classList.toggle("on", !!on && available);
    document.body.classList.toggle("calc-open", !!on && available);
    if (on && available) setTimeout(() => $("calcIn").focus(), 0);
  }
  window.QLSCalc = {
    // the exam calls this when the current question changes; the calculator only shows on calculation questions
    setAvailable(on) { buildPanel(); available = !!on; $("calcBtn").hidden = !available; if (!available) open(false); },
    evaluate: (s) => evaluate(s), show, Phi, invPhi, quartiles,
    ncdfHelp: () => showHelp(), // opens the calculator to "How to use normalcdf"
  };
})();
