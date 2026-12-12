// Updates data.js with current numbers. Run by .github/workflows/update-data.yml once a month.
// Sources (all free, no key needed):
//   Freddie Mac 30- and 15-year mortgage rates (via FRED: MORTGAGE30US, MORTGAGE15US)
//   Inflation (FRED: CPIAUCSL), new and used car prices (FRED: CUSR0000SETA01, CUSR0000SETA02)
//   New car loan rates (FRED: TERMCBAUTO48NS)
//   Zillow typical home values (ZHVI) and typical rents (ZORI) by metro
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

D.updated = new Date().toISOString().slice(0, 10);
const changed = JSON.stringify({ ...D, updated: 0 }) !== JSON.stringify({ ...old, updated: 0 });
if (changed) writeFileSync(FILE, header + "window.EXAM_DATA = " + JSON.stringify(D, null, 2) + ";\n");
console.log((changed ? "Updated data.js: " : "No changes: ") + log.join(" · "));
