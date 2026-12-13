// Updates data.js with current numbers. Run by .github/workflows/update-data.yml once a month.
// Sources (all free, no key needed):
//   Freddie Mac 30- and 15-year mortgage rates (via FRED: MORTGAGE30US, MORTGAGE15US)
//   Inflation (FRED: CPIAUCSL), new and used car prices (FRED: CUSR0000SETA01, CUSR0000SETA02)
//   New car loan rates (FRED: TERMCBAUTO48NS)
//   Zillow typical home values (ZHVI) and typical rents (ZORI) by metro
// Once a year (the July 1 run, or any run with YEARLY=1), it also updates:
//   State minimum wages (U.S. Department of Labor, State Minimum Wage Laws page)
//   Pay in each metro compared with Chicago (BLS OEWS mean hourly wage, all jobs, via the BLS public API)
//   Cost of living and goods prices by metro (BEA Regional Price Parities, via FRED: RPPALL*, RPPGOOD*)
//   Federal tax brackets and standard deduction for the new tax year (indexed with chained CPI, FRED SUUR0000SA0,
//   the way the IRS does it; check them against the IRS numbers when they come out)
//   Payroll (FICA) tax: Social Security and Medicare rates (SSA tax rates table) and the Social Security wage base
//   (SSA contribution and benefit base). These change only by law; the formula sheets and questions read them.
// Rent for a 2-bedroom in each city follows Zillow's rent index every month.
// If a source fails or looks wrong, the previous value is kept.
import { readFileSync, writeFileSync } from "node:fs";

const FILE = new URL("../data.js", import.meta.url);
const old = JSON.parse(readFileSync(FILE, "utf8").replace(/^[\s\S]*?window\.EXAM_DATA\s*=\s*/, "").replace(/;\s*$/, ""));
const D = structuredClone(old);
const header = readFileSync(FILE, "utf8").split("window.EXAM_DATA")[0];

// Base numbers the exam was built with (Experian Q2 2026 averages; base months for price changes)
const BASE = { cpiMonth: "2026-09", carMonth: "2026-06", rateMonth: "2026-05",
  car: { new: { pay: 765, rate: 6.35, n: 70 }, used: { pay: 542, rate: 11.19, n: 68 }, lease: { pay: 617 } } };
const CITIES = ["Chicago, IL", "New York, NY", "Los Angeles, CA", "Dallas, TX", "Houston, TX", "Washington, DC", "Philadelphia, PA", "Miami, FL",
  "Atlanta, GA", "Boston, MA", "Phoenix, AZ", "Las Vegas, NV", "Indianapolis, IN", "St. Louis, MO", "Pittsburgh, PA"];

async function get(url) {
  const r = await fetch(url, { headers: { "User-Agent": "qls-final-exam data updater" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}
function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.length > 1);
}
async function fred(id) {
  const rows = parseCSV(await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`)).slice(1)
    .map(([d, v]) => [d, Number(v)]).filter(([, v]) => Number.isFinite(v));
  if (!rows.length) throw new Error("no data " + id);
  return rows; // [[date, value], ...] oldest first
}
const latest = (rows) => rows[rows.length - 1];
const at = (rows, month) => { let best = null; for (const r of rows) if (r[0].slice(0, 7) <= month) best = r; return best || rows[0]; };
const ok = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
const r2 = (x) => Math.round(x * 100) / 100, r0 = (x) => Math.round(x);
const ann = (ratePct, n) => { const i = ratePct / 1200; return i / (1 - Math.pow(1 + i, -n)); };
const log = [];
// metro area codes (CBSA) for each city, and the exam's starting numbers (HUD FY2027 2-bedroom rents; 2026 tax law)
const CBSA = { "Chicago, IL": "16980", "New York, NY": "35620", "Los Angeles, CA": "31080", "Dallas, TX": "19100", "Houston, TX": "26420",
  "Washington, DC": "47900", "Philadelphia, PA": "37980", "Miami, FL": "33100", "Atlanta, GA": "12060", "Boston, MA": "14460", "Phoenix, AZ": "38060",
  "Las Vegas, NV": "29820", "Indianapolis, IN": "26900", "St. Louis, MO": "41180", "Pittsburgh, PA": "38300" };
const STATE = { "Chicago, IL": "Illinois", "New York, NY": "New York", "Los Angeles, CA": "California", "Dallas, TX": "Texas", "Houston, TX": "Texas",
  "Washington, DC": "District of Columbia", "Philadelphia, PA": "Pennsylvania", "Miami, FL": "Florida", "Atlanta, GA": "Georgia", "Boston, MA": "Massachusetts",
  "Phoenix, AZ": "Arizona", "Las Vegas, NV": "Nevada", "Indianapolis, IN": "Indiana", "St. Louis, MO": "Missouri", "Pittsburgh, PA": "Pennsylvania" };
const RENT2 = { "Chicago, IL": 2011, "New York, NY": 2971, "Los Angeles, CA": 2964, "Dallas, TX": 1807, "Houston, TX": 1497, "Washington, DC": 2438,
  "Philadelphia, PA": 1860, "Miami, FL": 2564, "Atlanta, GA": 1762, "Boston, MA": 3008, "Phoenix, AZ": 1734, "Las Vegas, NV": 1686,
  "Indianapolis, IN": 1536, "St. Louis, MO": 1349, "Pittsburgh, PA": 1389 };
const TAX2026 = { year: 2026, STD: 16100, BR: [[12400, 10], [50400, 12], [105700, 22], [201775, 24], [256225, 32], [640600, 35], [null, 37]] };
const now = new Date(), YEARLY = process.env.YEARLY === "1" || (now.getUTCMonth() === 6 && now.getUTCDate() <= 7) || !old.yearly;
D.cityFacts ||= {};
const fact = (name) => (D.cityFacts[name] ||= {});

try {
  const m30 = latest(await fred("MORTGAGE30US")), m15 = latest(await fred("MORTGAGE15US"));
  if (ok(m30[1], 2, 15) && ok(m15[1], 2, 15)) { D.mortgage = { rate30: m30[1], rate15: m15[1], asOf: m30[0], source: "Freddie Mac" }; log.push(`mortgage ${m30[1]} / ${m15[1]}`); }
} catch (e) { log.push("mortgage kept: " + e.message); }

try {
  const cpi = await fred("CPIAUCSL"), f = latest(cpi)[1] / at(cpi, BASE.cpiMonth)[1];
  if (ok(f, 0.8, 3)) { D.cpiFactor = Math.round(f * 10000) / 10000; D.cpiBase = BASE.cpiMonth; log.push(`cpiFactor ${D.cpiFactor}`); }
} catch (e) { log.push("cpi kept: " + e.message); }

try {
  const nv = await fred("CUSR0000SETA01"), uv = await fred("CUSR0000SETA02"), rate = await fred("TERMCBAUTO48NS");
  const fNew = latest(nv)[1] / at(nv, BASE.carMonth)[1], fUsed = latest(uv)[1] / at(uv, BASE.carMonth)[1];
  const dRate = latest(rate)[1] - at(rate, BASE.rateMonth)[1];
  const C = BASE.car;
  const newPay = C.new.pay * fNew * ann(C.new.rate + dRate, C.new.n) / ann(C.new.rate, C.new.n);
  const usedPay = C.used.pay * fUsed * ann(C.used.rate + dRate, C.used.n) / ann(C.used.rate, C.used.n);
  const leasePay = C.lease.pay * (newPay / C.new.pay);
  if (ok(newPay, 300, 2500) && ok(usedPay, 200, 2000) && ok(leasePay, 200, 2000)) {
    D.cars = { newPay: r0(newPay), usedPay: r0(usedPay), leasePay: r0(leasePay), asOf: latest(nv)[0].slice(0, 7), source: "Experian 2026 averages, updated with Federal Reserve car-loan rates and car prices" };
    log.push(`cars ${D.cars.newPay}/${D.cars.usedPay}/${D.cars.leasePay}`);
  }
} catch (e) { log.push("cars kept: " + e.message); }

async function zillow(url) {
  const rows = parseCSV(await get(url)), head = rows[0], iName = head.indexOf("RegionName"), out = {};
  let last = head.length - 1;
  for (const row of rows.slice(1)) {
    if (!CITIES.includes(row[iName])) continue;
    for (let j = head.length - 1; j > iName; j--) if (row[j] && Number.isFinite(Number(row[j]))) { out[row[iName]] = Number(row[j]); last = Math.min(last, j); break; }
  }
  return { values: out, asOf: head[last].slice(0, 7) };
}
try {
  const z = await zillow("https://files.zillowstatic.com/research/public_csvs/zhvi/Metro_zhvi_uc_sfrcondo_tier_0.33_0.67_sm_sa_month.csv");
  let n = 0;
  for (const [name, v] of Object.entries(z.values)) if (ok(v, 50000, 3000000)) { (D.homes.cities[name] ||= {}).value = r0(v / 100) * 100; n++; }
  if (n) { D.homes.asOf = z.asOf; D.homes.source = "Zillow"; log.push(`home values ${n} cities (${z.asOf})`); }
} catch (e) { log.push("home values kept: " + e.message); }
try {
  const z = await zillow("https://files.zillowstatic.com/research/public_csvs/zori/Metro_zori_uc_sfrcondomfr_sm_month.csv");
  let n = 0;
  // Zillow's typical rent covers all rentals; a 1-bedroom is about 80% of it
  for (const [name, v] of Object.entries(z.values)) if (ok(v, 500, 8000)) { (D.homes.cities[name] ||= {}).rent1 = r0(v * 0.8 / 10) * 10; n++; }
  if (n) { D.homes.rentAsOf = z.asOf; log.push(`rents ${n} cities (${z.asOf})`); }
} catch (e) { log.push("rents kept: " + e.message); }

// rent for a 2-bedroom follows Zillow's rent index (the first Zillow number seen is the starting point)
try {
  const z = D.homes.cities; D.rentBase ||= {}; let n = 0;
  for (const name of CITIES) {
    const cur = z[name] && z[name].rent1; if (!cur) continue;
    if (!D.rentBase[name]) D.rentBase[name] = cur;
    const r2 = r0(RENT2[name] * cur / D.rentBase[name]); if (ok(r2, 600, 8000)) { fact(name).rent2 = r2; n++; }
  }
  if (n) log.push(`2-bedroom rents ${n} cities`);
} catch (e) { log.push("2-bedroom rents kept: " + e.message); }

if (YEARLY) {
  // state minimum wages: the Department of Labor lists each state under its own heading with a "Basic Minimum Rate"
  try {
    const text = (await get("https://www.dol.gov/agencies/whd/minimum-wage/state")).replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ");
    const ALL = ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia", "Florida", "Georgia", "Hawaii",
      "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri",
      "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania",
      "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "West Virginia", "Virginia", "Washington", "Wisconsin", "Wyoming"];
    // every place a state name appears, then each "Basic Minimum Rate" belongs to the last state named before it
    const marks = [];
    for (const st of ALL) { const re = new RegExp(`(^|[^A-Za-z])(${st})(?![A-Za-z])`, "g"); let m; while ((m = re.exec(text))) marks.push([m.index + m[1].length, st]); }
    marks.sort((a, b) => a[0] - b[0]);
    const rate = {}, re = /Basic Minimum Rate[^$]{0,60}\$\s?(\d+(?:\.\d{1,2})?)/gi; let m;
    while ((m = re.exec(text))) { let st = null; for (const [p, s2] of marks) { if (p > m.index) break; if (!(s2 === "Virginia" && text.slice(p - 5, p) === "West ")) st = s2; } if (st && rate[st] == null) rate[st] = Number(m[1]); }
    const START = { Illinois: 15, "New York": 17, California: 16.9, Texas: 7.25, "District of Columbia": 18.4, Pennsylvania: 7.25, Florida: 15, Georgia: 7.25,
      Massachusetts: 15, Arizona: 15.15, Nevada: 12, Indiana: 7.25, Missouri: 15 };
    let n = 0;
    for (const name of CITIES) {
      const st = STATE[name]; if (rate[st] == null) continue;
      const prev = fact(name).minWage || START[st];
      let w = Math.max(7.25, rate[st]); // the federal minimum applies when a state's is lower
      if (w < prev) w = prev; // minimum wages don't go down; keep a newer raise the page hasn't posted yet
      if (w > prev * 1.3) continue; // a jump this big is probably a reading mistake; keep the old number
      fact(name).minWage = w; n++;
    }
    if (n) { D.minWageAsOf = now.toISOString().slice(0, 7); log.push(`minimum wages ${n} cities`); }
  } catch (e) { log.push("minimum wages kept: " + e.message); }

  // pay in each metro compared with Chicago: BLS OEWS mean hourly wage for all jobs
  try {
    const ids = CITIES.map((c) => `OEUM${CBSA[c].padStart(7, "0")}00000000000003`);
    const r = await fetch("https://api.bls.gov/publicAPI/v1/timeseries/data/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seriesid: ids }) });
    const js = await r.json(), wage = {};
    for (const s of (js.Results && js.Results.series) || []) { const v = Number(s.data && s.data[0] && s.data[0].value); const c = CITIES[ids.indexOf(s.seriesID)]; if (c && ok(v, 10, 100)) wage[c] = v; }
    if (wage["Chicago, IL"]) { let n = 0; for (const c of CITIES) if (wage[c]) { fact(c).pay = Math.round(wage[c] / wage["Chicago, IL"] * 1000) / 1000; n++; } D.payAsOf = "BLS OEWS"; log.push(`metro pay ${n} cities`); }
    else log.push("metro pay kept: no Chicago data");
  } catch (e) { log.push("metro pay kept: " + e.message); }

  // cost of living (all items) and goods prices by metro: BEA Regional Price Parities via FRED
  let nR = 0;
  for (const c of CITIES) {
    try {
      const all = latest(await fred("RPPALL" + CBSA[c])), goods = latest(await fred("RPPGOOD" + CBSA[c]));
      if (ok(all[1], 70, 140) && ok(goods[1], 70, 140)) { fact(c).col = r2(all[1]); fact(c).goods = r2(goods[1]); D.rppYear = all[0].slice(0, 4); nR++; }
    } catch (e) { /* keep */ }
  }
  log.push(nR ? `price levels ${nR} cities (${D.rppYear})` : "price levels kept");

  // federal tax brackets: the IRS raises them each year by chained CPI (Sept.–Aug. average), rounding down to $25 ($50 for the deduction)
  try {
    const year = now.getUTCFullYear();
    if (year > TAX2026.year) {
      const c = await fred("SUUR0000SA0");
      const avg = (y) => { const rows = c.filter(([d]) => d >= `${y - 2}-09` && d < `${y - 1}-09`); return rows.length === 12 ? rows.reduce((t, r) => t + r[1], 0) / 12 : NaN; };
      const f = avg(year) / avg(TAX2026.year);
      if (ok(f, 1, 2)) {
        D.tax = { year, STD: Math.floor(TAX2026.STD * f / 50) * 50, BR: TAX2026.BR.map(([hi, r]) => [hi == null ? null : Math.floor(hi * f / 25) * 25, r]), note: "estimated from inflation, like the IRS" };
        log.push(`tax brackets ${year} (×${f.toFixed(4)})`);
      }
    }
  } catch (e) { log.push("tax brackets kept: " + e.message); }
  // payroll (FICA) tax rates and the Social Security wage base, from the Social Security Administration
  try {
    const year = now.getUTCFullYear(), P = { ...(D.payroll || {}) }, text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
    // tax rates table: "<year> [and later]  OASI  DI  OASDI  HI  Total" (employee rates, percent)
    const t = text(await get("https://www.ssa.gov/oact/progdata/taxRates.html"));
    const rows = [...t.matchAll(/(\d{4})(?: and later)?\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/g)]
      .map((m) => ({ y: +m[1], ss: +m[4], hi: +m[5], tot: +m[6] })).filter((r) => r.y <= year && Math.abs(r.ss + r.hi - r.tot) < 0.011 && ok(r.ss, 3, 10) && ok(r.hi, 0.5, 4));
    const r = rows.sort((a, b) => b.y - a.y)[0];
    if (r) { P.ss = r.ss; P.medicare = r.hi; }
    // wage base: "<year> $<amount>"
    const b = text(await get("https://www.ssa.gov/oact/cola/cbb.html"));
    const base = [...b.matchAll(/\b(\d{4})\s+\$?(\d{3},\d{3})\b/g)].map((m) => [+m[1], +m[2].replace(/,/g, "")]).filter(([y, v]) => y === year && ok(v, 100000, 400000));
    if (base.length) P.ssBase = base[0][1];
    if (r || base.length) { P.year = year; P.source = "SSA"; D.payroll = P; log.push(`payroll ${P.ss}% + ${P.medicare}%, wage base ${P.ssBase}`); }
    else log.push("payroll kept");
  } catch (e) { log.push("payroll kept: " + e.message); }
  D.yearly = now.toISOString().slice(0, 10);
}

D.updated = new Date().toISOString().slice(0, 10);
const changed = JSON.stringify({ ...D, updated: 0 }) !== JSON.stringify({ ...old, updated: 0 });
if (changed) writeFileSync(FILE, header + "window.EXAM_DATA = " + JSON.stringify(D, null, 2) + ";\n");
console.log((changed ? "Updated data.js: " : "No changes: ") + log.join(" · "));
