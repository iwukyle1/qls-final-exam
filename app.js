/* QLS Final Exam — created by Kyle Stern */
(function () {
  "use strict";
  const CFG = window.EXAM_CONFIG;
  const SECTIONS = window.EXAM_SECTIONS;
  // all questions, and the ones on the exam (a teacher can leave some out with removeQuestions in config.js)
  const QALL = window.EXAM_QUESTIONS, CUT = new Set(CFG.removeQuestions || []);
  const QDEFS = QALL.filter((d) => !CUT.has(d.id));
  const CAREERS = window.EXAM_CAREERS;
  const GUESS = window.EXAM_PAY_GUESS || [];
  const FALLBACK = window.EXAM_PAY_FALLBACK || { startAs: "entry-level worker", wage: 16 };
  // ---------- careers from the BLS Occupational Outlook Handbook (ooh.js) ----------
  // each row: [OOH name, median yearly pay (0 = not reported), entry-level education code, on-the-job training code]
  const OOH = (window.EXAM_OOH && window.EXAM_OOH.rows) || [];
  const OOH_EDU = { D: "Doctoral or professional degree", M: "Master's degree", B: "Bachelor's degree", A: "Associate's degree", P: "Postsecondary nondegree award", S: "Some college, no degree", H: "High school diploma or equivalent", N: "No formal educational credential" };
  const oohByName = {};
  OOH.forEach((r) => { oohByName[r[0].toLowerCase()] = r; });
  // "Accountants and auditors" -> "Accountant"; "Heating, air conditioning, and refrigeration mechanics and installers" -> "... mechanic"
  function oohSingular(name) {
    const fixed = { "police and detectives": "Police officer", "police and sheriff's patrol officers": "Police officer", "clergy": "Member of the clergy", "transit and railroad police": "Transit and railroad police officer", "computer occupations, all other": "Computer worker", "mathematical science occupations, all other": "Mathematical science worker" };
    if (fixed[name.toLowerCase()]) return fixed[name.toLowerCase()];
    const helper = /^Helpers--(.*)$/.exec(name);
    if (helper) { const t = oohSingular(helper[1].charAt(0).toUpperCase() + helper[1].slice(1)); return t + " helper"; }
    const college = /^(.*?) (?:instructors and )?teachers, postsecondary(, all other)?$/i.exec(name);
    if (college) return "College " + (/^English/.test(college[1]) ? college[1] : college[1].charAt(0).toLowerCase() + college[1].slice(1)) + " teacher";
    // job nouns ("electricians", "assemblers"), not describing words ("surfaces", "systems", "electronics")
    const role = (w) => /(ers|ors|ists|ians|ants|ents|eers|ees|mechanics|men|aides|nurses|cooks|chefs|clerks|guards|pilots|models|judges|surgeons|actuaries|secretaries|attendants|orderlies|midwives|bellhops|wardens|detectives|chauffeurs|hosts|hostesses|waitresses|tutors|coaches|scouts|umpires|referees|officials|mates|captains|sailors|persons|magistrates|technologists|athletes|chiropractors|podiatrists|veterinarians|economists|architects|analysts|specialists|therapists|hygienists|dentists|pharmacists|artists|journalists|stonemasons|blockmasons|brickmasons|masons|glaziers|roustabouts|fallers|bakers|butchers|tellers|typists|cashiers|dishwashers|bartenders|janitors|maids|housekeepers|sheriffs|jailers|bailiffs|paramedics|opticians|audiologists|dietitians|nutritionists|pathologists|sonographers|phlebotomists|anesthetists|practitioners|lifeguards|ushers|roofers|tapers|riggers|millwrights|boilermakers|pipelayers|paperhangers|machinists|welders|helpers|planners|editors|curators|archivists|librarians|historians|geographers|foresters|physicists|chemists|biologists|surveyors|cartographers|drafters|engineers|programmers|developers|administrators|managers|supervisors|executives|directors|producers|composers|singers|musicians|dancers|choreographers|actors|competitors|trainers|instructors|educators|counselors|psychologists|workers|assistants|technicians|operators|tenders|setters|installers|repairers|servicers|painters|carpenters|plumbers|electricians|drivers|conductors|dispatchers|controllers|agents|keyers|processors|receptionists|collectors|adjusters|examiners|investigators|underwriters|accountants|auditors|consultants|statisticians|mathematicians|inspectors|testers|sorters|samplers|weighers|graders|cutters|trimmers|servers|stockers|fillers|packers|movers|loaders|cleaners|officers|firefighters|physicians|optometrists|teachers|scientists|designers|writers|authors|translators|interpreters|reporters|appraisers|assessors|brokers|carriers|monitors|screeners|aides|laborers|landscapers|groundskeepers|farmers|ranchers|fishers|hunters|loggers|breeders|caretakers|groomers|sitters|nannies|barbers|hairdressers|hairstylists|cosmetologists|manicurists|pedicurists|embalmers|undertakers|morticians|arrangers|coordinators|recruiters|fundraisers|promoters|demonstrators|displayers|announcers|jockeys|photographers|animators|illustrators|sculptors|editors|anthropologists|archeologists|astronomers|meteorologists|sociologists|zoologists|hydrologists|epidemiologists|microbiologists|biochemists|biophysicists|geoscientists|psychiatrists|neurologists|cardiologists|dermatologists|radiologists|anesthesiologists|ophthalmologists|obstetricians|gynecologists|pediatricians|orthodontists|prosthodontists|lawyers|clerks|representatives|concierges|guides|paramedics)$/i.test(w) && !/(ics|ss)$/i.test(w.replace(/(mechanics|paramedics)$/i, "x"));
    const one = (w) => /people$/i.test(w) ? w.replace(/people$/i, "person") : /men$/i.test(w) ? w.replace(/men$/i, "man") : /(ies)$/i.test(w) ? w.replace(/ies$/i, "y") : /(ch|sh|ss|x)es$/i.test(w) ? w.replace(/es$/i, "") : /ves$/i.test(w) && /midwives/i.test(w) ? w.replace(/ves$/i, "fe") : /s$/i.test(w) ? w.slice(0, -1) : w;
    const last = (s) => s.trim().split(/\s+/).pop();
    let part = name; const re = /,? (?:and|or) |, /g; let m;
    while ((m = re.exec(name))) { const left = name.slice(0, m.index); if (role(last(left))) { part = left; break; } }
    // singularize the last job noun that ends the phrase or comes right before a comma ("Bus drivers, school")
    const of = /^(.*?)(\S+)( of .*)$/.exec(part);
    if (of && role(of[2])) return of[1] + one(of[2]) + of[3];
    const segs = part.split(", ");
    for (let k = segs.length - 1; k >= 0; k--) { const w = last(segs[k]); if (role(w)) { segs[k] = segs[k].replace(new RegExp(w + "$"), one(w)); return segs.join(", "); } }
    return part;
  }
  function oohFind(t) {
    const k = String(t || "").trim().toLowerCase();
    if (!k) return null;
    return oohByName[k] || OOH.find((r) => oohSingular(r[0]).toLowerCase() === k) || null;
  }
  function oohCareer(r) {
    const [name, pay, edu, train, hourly] = r, single = oohSingular(name);
    const path = edu === "D" ? (/orthodont|prosthodont|dentist/i.test(name) ? "dent" : /physician|surgeon|pediatrician|anesthesiolog|cardiolog|dermatolog|neurolog|psychiatr|radiolog|ophthalmolog|obstetric|patholog/i.test(name) ? "med" : /lawyer|judge/i.test(name) ? "law" : /pharmacist/i.test(name) ? "pharm" : /veterinarian/i.test(name) ? "vet" : "doct")
      : edu === "M" ? "master" : edu === "B" ? "bach" : edu === "A" ? "assoc" : edu === "P" ? "cert" : edu === "S" ? "somecc" : train === "A" ? "apprentice" : "somecc";
    const guess = GUESS.find((g) => g.match.test(name));
    // BLS gives only an hourly median for a few careers (like actors): assume full time, 2,080 hours a year
    const salary = pay > 0 ? pay : hourly > 0 ? Math.round((hourly * 2080) / 10) * 10 : (guess || FALLBACK).salary;
    let startAs, wage;
    if (["apprentice", "somecc", "cert"].includes(path)) {
      // no long school: start in the field, at about 60% of the median hourly pay (at least $15.50, at most $24)
      startAs = `${single} ${train === "A" ? "apprentice" : "trainee"}`;
      wage = Math.min(24, Math.max(15.5, Math.round((salary / 2080) * 0.6 * 4) / 4));
    } else if (guess) { startAs = guess.startAs; wage = guess.wage; }
    else { startAs = FALLBACK.startAs; wage = FALLBACK.wage; }
    return { title: single, startAs, wage, path, salary, ooh: { name, pay, hourly: hourly || 0, edu: OOH_EDU[edu] || "", train } };
  }
  // estimate the starting job and pay for a career the student typed
  function estimate(title) {
    const hit = oohFind(title);
    if (hit) return oohCareer(hit);
    const r = GUESS.find((g) => g.match.test(title)) || FALLBACK;
    const same = r.startAs.toLowerCase().replace(/ (apprentice|trainee)$/, "") === title.toLowerCase().replace(/ (apprentice|trainee)$/, "");
    return { startAs: same ? undefined : r.startAs, wage: r.wage, path: r.path, salary: r.salary };
  }
  // until they finish school, students work a part-time minimum-wage job (paid apprentices earn apprentice pay)
  const SCHOOL_JOB = window.EXAM_SCHOOL_JOB || { startAs: "part-time retail worker", wage: 15 };
  // the city a student lives in changes pay (BLS metro pay compared with Chicago), income taxes, and rent
  const STATES = { IL: "Illinois", NY: "New York City", CA: "California", TX: "Texas", DC: "Washington, DC", PA: "Pennsylvania", FL: "Florida", GA: "Georgia", MA: "Massachusetts", AZ: "Arizona", NV: "Nevada", IN: "Indiana", MO: "Missouri" };
  const stateOf = (C) => STATES[(C.name || "").split(", ").pop()] || C.name;
  const chiOf = () => (window.EXAM_CITIES || [])[0] || { rent2: 2011, goods: 107.3, col: 103.6 }; // Chicago, the starting point
  const cityOf = () => (window.EXAM_CITIES || [])[Number(S && S.city) || 0] || { name: "Chicago, IL", pay: 1, rent2: 2011, rent1: 1780, inc: 0.0495, minWage: 15 };
  // teachers earn what the local public school district's contract pays a first-year teacher
  const isTeacher = (c) => c.id === "teach" || (c.id === "custom" && /\bteacher\b/i.test(c.title || "") && !/assistant|aide|substitute|preschool|professor/i.test(c.title || ""));
  const teachStart = (C) => (window.EXAM_TEACHER_START || {})[C.name];
  const isPolice = (c) => c.id === "police" || (c.id === "custom" && /police|sheriff|trooper|detective|law enforcement/i.test(c.title || ""));
  const isFire = (c) => c.id === "custom" && /fire ?fight|firefighter|fireman|paramedic/i.test(c.title || "");
  // Illinois teachers (TRS), police, and firefighters (Chicago's city funds) get a pension instead of Social Security
  const penKindOf = (c) => (!c || stateCode(cityOf()) !== "IL" ? null : c.id === "teach" ? "trs" : isPolice(c) ? "police" : isFire(c) ? "fire" : null);
  const penKind = () => penKindOf(careerOf());
  // the retirement savings plan public workers use instead of a 401(k)
  const planOf = (c) => (isTeacher(c) ? "403(b)" : isPolice(c) || isFire(c) ? "457(b)" : "401(k)");
  const isPublic = (c) => isTeacher(c) || isPolice(c) || (c.id === "custom" && /fire ?fight|firefighter|paramedic|public school|city worker|mail carrier|postal/i.test(c.title || ""));
  // careers where the employer usually doesn't match retirement savings: Illinois teachers, police, and firefighters
  // (a pension instead, which the exam counts), and work that is usually self-employed, freelance, or gig work, or at
  // small businesses that rarely offer one (salons, restaurants, creative work, real estate, rideshare and delivery
  // apps, running your own business). Outside Illinois the exam doesn't count a pension, so the match stands in for it.
  const NO_MATCH_RE = /barber|hair|stylist|nail|makeup|esthetic|cosmet|beauty|music|singer|rapper|\bdj\b|artist|actor|actress|influencer|youtub|stream|content creat|photograph|tattoo|\bmodel\b|real estate|realtor|entrepreneur|own (my|a)|business owner|\buber\b|lyft|doordash|instacart|chef|cook|culinar|restaurant|server|bartend|freelanc/i;
  const noMatch = (c) => !!c && (!!penKindOf(c) || c.id === "cosmo" || (c.id === "custom" && NO_MATCH_RE.test(c.title || "")));
  const stateCode = (C) => ((C && C.name) || "").split(", ").pop();
  // a union contract sets raises for public school teachers and police, except where the state doesn't allow bargaining
  const hasContract = (c, C) => { const U = window.EXAM_UNION || {}; C = C || cityOf(); if (isTeacher(c)) return !(U.noTeacherContract || []).includes(stateCode(C)); if (isPolice(c)) return !(U.noPoliceContract || []).includes(stateCode(C)); return false; };
  const raiseRate = (c, C) => { const U = (window.EXAM_UNION || {}).raise || { contract: 0.035, none: 0.026 }; return hasContract(c, C) ? U.contract : U.none; };
  // careers where both union and non-union employers hire (the union life choice)
  const unionGroup = (c) => { const U = window.EXAM_UNION; if (!U) return null; if (U.byId[c.id]) return U.byId[c.id]; if (c.id !== "custom") return null; const m = U.match.find(([re]) => re.test(c.title || "")); return m ? m[1] : null; };
  // how much pay has grown from experience (not counting cost-of-living raises) after y years in the career
  const careerMult = (c, y) => {
    const P = window.EXAM_PAY_PATH; if (!P) return 1;
    y = Math.max(0, y);
    if (isTeacher(c)) { const s = P.teacherSteps; return s[Math.min(s.length - 1, Math.floor(y))] / s[0]; }
    const pts = P.years, b = pts[0][1];
    for (let k = 1; k < pts.length; k++) if (y <= pts[k][0]) { const [y0, v0] = pts[k - 1], [y1, v1] = pts[k]; return (v0 + (v1 - v0) * (y - y0) / (y1 - y0)) / b; }
    return pts[pts.length - 1][1] / b;
  };
  // yearly pay after y years: experience raises plus a 3% cost-of-living raise each year
  const payAfter = (c, y) => c.salary * careerMult(c, y) * Math.pow(1 + raiseRate(c), Math.floor(y));
  const payReal = (c, y) => c.salary * careerMult(c, y) * Math.pow((1 + raiseRate(c)) / (1 + RAISE), Math.floor(y)); // in today's dollars
  const localize = (c, C) => {
    C = C || cityOf(); const p = C.pay || 1;
    const wage = c.inSchool ? C.minWage || SCHOOL_JOB.wage : Math.round(c.wage * p * 4) / 4; // in school: the local minimum wage
    const T = isTeacher(c) ? teachStart(C) : null;
    return Object.assign({}, c, { salary: T ? T.pay : Math.round(c.salary * p / 100) * 100, district: T ? T.district : undefined, public: isPublic(c), wage, inc: C.inc == null ? 0.0495 : C.inc, city: C.name });
  };
  const atStart = (c, C) => localize(c.path === "apprentice" ? c : Object.assign({}, c, { startAs: SCHOOL_JOB.startAs, wage: SCHOOL_JOB.wage, inSchool: true }), C);
  function careerOf() {
    if (S && S.career === "custom" && S.custom && S.custom.title) return atStart(Object.assign({ id: "custom", emoji: "⭐", title: S.custom.title }, estimate(S.custom.title))); // an OOH match replaces the title with its singular form
    // Day 2 has no career step: each student gets a random career from their exam seed (never shown), so salaries and loans differ
    return atStart(CAREERS.find((c) => c.id === S.career) || (PAGE_DAY === 2 && S && S.seed != null ? CAREERS[hash("career:" + S.seed) % CAREERS.length] : CAREERS[0]));
  }
  // the same career if the student lived in Chicago (to compare)
  function careerIn(C) {
    if (S && S.career === "custom" && S.custom && S.custom.title) return atStart(Object.assign({ id: "custom", emoji: "⭐", title: S.custom.title }, estimate(S.custom.title)), C);
    return atStart(CAREERS.find((c) => c.id === S.career) || CAREERS[0], C);
  }
  // Day 1 and Day 2 keep separate saved work, so one day never blocks or changes the other on a shared computer
  const KEY1 = "qls-final-exam";
  const KEY = (window.QLS_DAY || (/[?&]day=2\b/.test(location.search) ? 2 : 1)) === 2 ? "qls-final-exam-day2" : KEY1;
  const LOCKS = "qls-final-exam-locks";
  const CHECKLOG = "qls-final-exam-checks";
  const LEAVELOG = "qls-final-exam-leaves";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (x, d) => Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const money = (x) => (x < 0 ? "−$" : "$") + fmt(Math.abs(x), 2);
  const roundTo = (x, d) => { const f = Math.pow(10, d); return Math.round(x * f) / f; };
  const LETTERS = "ABCDEF";

  // ---------- random numbers that are the same every time for a student ----------
  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const jobOf = (c) => (c.startAs || c.title).replace(/^\S+/, (w) => (w === w.toUpperCase() ? w : w.toLowerCase()));
  // "a" or "an" (also handles acronyms like "an NBA player", "an IT tech")
  const article = (w) => { const f = (w.match(/^\S+/) || [""])[0]; return (f.length > 1 && f === f.toUpperCase() && /[A-Z]/.test(f)) ? (/^[AEFHILMNORSX]/.test(f) ? "an" : "a") : (/^[aeiou]/i.test(f) ? "an" : "a"); };
  const aJob = (c) => article(jobOf(c)) + " " + jobOf(c);
  const titleLower = (c) => c.title.replace(/^\S+/, (w) => (w === w.toUpperCase() ? w : w.toLowerCase()));
  const aCareer = (c) => article(c.title) + " " + titleLower(c);
  const money0 = (x) => money(x).replace(/\.00$/, "");
  const goalOf = (c) => (c.startAs ? `, on your way to becoming ${article(c.title)} ${c.title.replace(/^\S+/, (w) => (w === w.toUpperCase() ? w : w.toLowerCase()))}` : "");
  // Day 1's budget comes after the choices that set it: the car payment (a first car when you start work, from the car
  // card) and the rent (living with your parents, a shared apartment, or your own 1-bedroom)
  // down payment choices and the mortgage insurance (PMI) rate for each, a share of the loan a year. Typical rates:
  // about 0.85%-1.5% with 5% down, 0.5%-1% with 10% down, 0.3%-0.7% with 15% down, none at 20% (Urban Institute,
  // Arch MI rate card, Nov. 2026). These are middle-of-the-range picks for a borrower with good credit.
  const DOWN_OPTS = [3, 5, 10, 15, 20, 100], pmiOf = (d) => (d >= 20 ? 0 : d >= 15 ? 0.0035 : d >= 10 ? 0.0055 : d >= 5 ? 0.0085 : 0.0105); // students can put 3% to 100% down
  let CARPAY0 = { pay: 0, name: "" }, DOWN0 = { amt: 0, age: 0, name: "" }; // first car payment and the home down payment, for the budget
  function homeForBudget() {
    const ch = (S && S.choices) || {}, c = careerOf(); if (!c || PAGE_DAY !== 1) return null;
    let st = 18; try { st = window.EXAM_FINANCE(c).startAge || 18; } catch (e) { /* ignore */ }
    const upSt = Math.pow(1 + RAISE, Math.max(0, st - 18)), city = cityOf(), cd = (typeof cityData === "function" ? cityData(city.name) : {}) || {};
    const rent1 = (cd.rent1 || city.rent1 || 600 + (cd.value || city.value || 360000) * 0.0028) * upSt;
    const share = 1000 * K * ((city.rent2 || 2011) / (chiOf().rent2 || 2011)) * upSt; // your half of a 2-bedroom (the same as the housing card)
    return { atHome: ["invest", "spend"].includes(ch.lc_parents), invest: ch.lc_parents === "invest", single: ch.aptType === "single", parents: 300 * K * upSt, rent1, share, util: 100 * K * ((city.goods || 107.3) / (chiOf().goods || 107.3)) };
  }
  // the health plan picked before the budget: its premium compared with a PPO, and its typical care (copays, prescriptions)
  const HPLAN_F = { ppo: { prem: 1, oop: 1, name: "PPO" }, hmo: { prem: 0.9, oop: 0.75, name: "HMO" }, hsa: { prem: 0.65, oop: 1.35, name: "high-deductible (HSA) plan" } };
  function hplanForBudget() {
    const k = ((S && S.choices) || {}).lc_hplan, c = careerOf(); if (PAGE_DAY !== 1 || !c || !HPLAN_F[k]) return null;
    const F = window.EXAM_FINANCE(c); return { key: k, name: HPLAN_F[k].name, premDiff: F.health.medical * (1 - HPLAN_F[k].prem), oopF: HPLAN_F[k].oop };
  }
  function helper(rand, career) {
    return {
      rand, growth: styleRate(), style: styleOf(), job: esc(jobOf(career)), aJob: esc(aJob(career)), wage: career.wage, inSchool: !!career.inSchool, maxHours: career.inSchool ? SCHOOL_JOB.maxHours || 20 : 40, fin: window.EXAM_FINANCE(career), retireAge: retireAge(), city: esc(cityOf().name), rentF: (cityOf().rent2 || 2011) / (chiOf().rent2 || 2011), goodsF: (cityOf().goods || 107.3) / (chiOf().goods || 107.3), car: (() => { const p = carPlanned(); return { noCar: !!(p.never || (p.age != null && p.age > p.st)), never: !!p.never, age: p.age, pay: CARPAY0.pay, payName: CARPAY0.name }; })(), home: homeForBudget(), hplan: hplanForBudget(), down: PAGE_DAY === 1 && DOWN0.amt > 0 ? Object.assign({}, DOWN0) : null, noMatch: PAGE_DAY === 1 && noMatch(career),
      int: (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)),
      step: (lo, hi, st) => roundTo(lo + Math.floor(rand() * (Math.round((hi - lo) / st) + 1)) * st, 4),
      pick: (arr) => arr[Math.floor(rand() * arr.length)],
      money, fmt,
    };
  }

  // ---------- state ----------
  let S = null;
  let Q = []; // built questions for this student
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  let savedTimer = null;
  function save() {
    let ok = true;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { ok = false; }
    logChecks();
    logLeaves();
    const n = $("savedNote");
    if (n) {
      n.textContent = ok ? "✓ Saved" : "⚠️ Not saved — use a save code";
      n.classList.toggle("bad", !ok);
      n.classList.add("pulse");
      clearTimeout(savedTimer);
      savedTimer = setTimeout(() => n.classList.remove("pulse"), 900);
    }
  }
  const newSeed = () => (Math.floor(Math.random() * 2 ** 31) ^ Date.now()) >>> 0;
  const retireAge = () => (S && S.retireAge) || 67;
  // investment style, picked on the start page: sets how fast the 401(k) grows
  const styleOf = () => (window.EXAM_STYLES || []).find((x) => S && x.key === S.style) || null;
  const styleRate = () => (styleOf() ? styleOf().rate : window.EXAM_GROWTH || 0.10);
  const fresh = () => ({ v: 1, seed: newSeed(), name: "", sid: "", period: "", career: null, retireAge: null, started: null, answers: {}, checks: {}, locked: false, final: null });
  const versionCode = () => S.seed.toString(36).toUpperCase().padStart(6, "0").slice(-6);

  // Remember every check and every submitted exam in this browser, so loading an old
  // save code can't erase used checks or unlock a submitted exam.
  function logChecks() {
    try {
      const all = JSON.parse(localStorage.getItem(CHECKLOG) || "{}");
      all[S.seed] = S.checks;
      localStorage.setItem(CHECKLOG, JSON.stringify(all));
    } catch (e) { /* blocked */ }
  }
  function mergeKnown(st) {
    try {
      const log = JSON.parse(localStorage.getItem(CHECKLOG) || "{}")[st.seed] || {};
      st.checks = st.checks || {};
      for (const id in log) if ((log[id] || []).length > (st.checks[id] || []).length) st.checks[id] = log[id];
      const lv = JSON.parse(localStorage.getItem(LEAVELOG) || "{}")[st.seed] || [];
      if (lv.length > (st.leaves || []).length) st.leaves = lv;
      const lock = JSON.parse(localStorage.getItem(LOCKS) || "{}")[st.seed];
      if (lock && !st.locked) Object.assign(st, lock, { locked: true });
    } catch (e) { /* ignore */ }
    return st;
  }
  function logLeaves() {
    try {
      const all = JSON.parse(localStorage.getItem(LEAVELOG) || "{}");
      if ((S.leaves || []).length >= (all[S.seed] || []).length) all[S.seed] = S.leaves || [];
      localStorage.setItem(LEAVELOG, JSON.stringify(all));
    } catch (e) { /* blocked */ }
  }
  function rememberLock() {
    try {
      const all = JSON.parse(localStorage.getItem(LOCKS) || "{}");
      all[S.seed] = { final: S.final, answers: S.answers, checks: S.checks, period: S.period, sid: S.sid };
      localStorage.setItem(LOCKS, JSON.stringify(all));
    } catch (e) { /* blocked */ }
  }

  // ---------- save codes ----------
  const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
  async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
  async function makeCode() {
    const json = new TextEncoder().encode(JSON.stringify(S));
    if (window.CompressionStream) return "QLSF2-" + b64url(await pipe(json, new CompressionStream("deflate-raw")));
    return "QLSF1-" + b64url(json);
  }
  async function readCode(code) {
    code = String(code || "").replace(/\s+/g, "");
    const m = code.match(/^QLSF([12])-(.+)$/);
    if (!m) throw new Error("bad");
    const bytes = unb64url(m[2]);
    const raw = m[1] === "2" ? await pipe(bytes, new DecompressionStream("deflate-raw")) : bytes;
    const obj = JSON.parse(new TextDecoder().decode(raw));
    if (!obj || obj.v !== 1 || typeof obj.seed !== "number") throw new Error("bad");
    return obj;
  }

  // ---------- build this student's version of the exam ----------
  // accommodation "fewer questions" (Day 2 only): the questions in fewerQuestions (config.js); without that list,
  // the last multiple-choice question in each chapter that no other question builds on. Day 1 life choices are never removed.
  const DROP_FEWER = Array.isArray(CFG.fewerQuestions) ? new Set(CFG.fewerQuestions.filter((id) => !QDEFS.some((d) => d.uses === id))) : (() => {
    const used = new Set(QDEFS.map((d) => d.uses).filter(Boolean)), out = new Set();
    SECTIONS.forEach((sec) => { const mc = QDEFS.filter((d) => d.section === sec.id && d.type === "mc" && !used.has(d.id)); if (mc.length > 1) out.add(mc[mc.length - 1].id); });
    return out;
  })();
  const activeDefs = () => (S && S.acc && S.acc.fewer ? QDEFS.filter((d) => !DROP_FEWER.has(d.id)) : QDEFS);
  // a life choice shows after its question; if that question was removed, after the closest earlier question still on the exam
  function afterOf(c) {
    if (Q.some((q) => q.id === c.after)) return c.after;
    const i = QALL.findIndex((d) => d.id === c.after);
    for (let k = i; k >= 0; k--) if (Q.some((q) => q.id === QALL[k].id)) return QALL[k].id;
    return Q.length ? Q[0].id : c.after;
  }
  function build(again) {
    const rs = SECTIONS.find((x) => x.id === "retire"); if (rs) rs.age = retireAge();
    const built = {}; // earlier questions, so a question can use a previous answer
    let num = 0;
    Q = activeDefs().map((d) => {
      const rand = mulberry(S.seed ^ hash(d.id));
      const q = Object.assign({ n: CFG.twoDays !== false && d.type === "budget" ? "💰" : d.part ? (d.part === "a" ? ++num : num) + d.part : ++num }, d); // parts of one question: 9a, 9b, 9c…
      if (d.stub) { Object.assign(q, { prompt: "", choices: [], order: [], answer: null }); built[d.id] = q; return q; } // a Day 2 question on the Day 1 page: only its id, chapter and points
      if (d.type === "mc") {
        const order = d.choices.map((_, i) => i);
        for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        q.order = order; // order[displayPos] = original index; original index 0 is correct
        // accommodation: show one fewer wrong answer
        if (S.acc && S.acc.reduced && d.choices.length >= 4) q.order = order.filter((o) => o !== d.choices.length - 1);
      } else {
        const R = helper(rand, careerOf()); R.prev = built;
        Object.assign(q, d.gen(R));
      }
      built[d.id] = q;
      return q;
    });
    // the car payment in the budget comes from the car card, which needs the budget built first: build once more if it changed
    if (PAGE_DAY === 1 && !again && S && S.career) {
      let cp = { pay: 0, name: "" }; try { const L = lifePlan(styleRate()); cp = { pay: Math.round((L.carPay0 || 0) * 100) / 100, name: L.carPay0Name || "" }; } catch (e) { /* not ready */ }
      let dp = { amt: 0, age: 0, name: "" }; try { const L = lifePlan(styleRate()); if (L.down0) dp = { amt: Math.round(L.down0.amt), age: L.down0.age, name: L.down0.name }; } catch (e) { /* not ready */ }
      if (Math.abs(cp.pay - CARPAY0.pay) > 0.004 || cp.name !== CARPAY0.name || dp.amt !== DOWN0.amt || dp.age !== DOWN0.age) { CARPAY0 = cp; DOWN0 = dp; build(true); }
    }
  }
  // life choices: 1 point each for answering (locking in a choice). Only the cards this student sees count.
  const LC_PTS = 1;
  const lcCards = () => { if (S && S.noDay1) return []; /* missed Day 1: life choices are excused */ const ix = (c) => Q.findIndex((q) => q.id === afterOf(c)); return CHOICES.filter((c) => (PAGE_DAY === 1 ? d1Card(c) : showChoice(c)) && ix(c) >= 0).sort((x, y) => ix(x) - ix(y)); };
  const lcDone = (c) => !!(S && S.choices && S.choices.final && S.choices.final[c.id]);
  const lcGot = () => lcCards().filter(lcDone).length * LC_PTS;
  const TOTAL = () => (TWO_DAYS_CFG ? d2Qs() : Q).reduce((s, q) => s + q.points, 0) + (TWO_DAYS_CFG ? 0 : lcCards().length * LC_PTS);
  const TWO_DAYS_CFG = CFG.twoDays !== false, DAY1_PTS = CFG.day1Points || 33; // two days = two grades: Day 1 out of 33, Day 2 a percent

  // ---------- answers ----------
  function parseNum(raw) {
    let s = String(raw == null ? "" : raw).trim();
    if (!s) return NaN;
    const neg = /^[−–-]|^\$\s*[−–-]|^\(.*\)$/.test(s);
    s = s.replace(/[−–]/g, "-").replace(/[$,%\s()]/g, "").replace(/^-/, "");
    if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return NaN;
    const v = parseFloat(s);
    return neg ? -v : v;
  }
  function isRight(q, a) {
    if (a == null || a === "") return false;
    if (q.type === "mc") return Number(a) === 0;
    if (q.type === "budget") return budParts(q, a) === q.points;
    const v = parseNum(a);
    if (isNaN(v)) return false;
    return Math.abs(v - q.answer) <= q.tol + 1e-9 || Math.abs(v - roundTo(q.answer, q.decimals)) <= q.tol + 1e-9;
  }
  // right answer, rounded to fewer decimal places than asked?
  function roundedTooMuch(q, raw) {
    const v = parseNum(raw);
    if (isNaN(v) || q.tol >= 0.5) return false;
    const typed = String(raw).replace(/[^0-9.]/g, "");
    const dec = typed.includes(".") ? typed.split(".")[1].length : 0;
    if (dec >= q.decimals) return false;
    return Math.abs(Math.abs(v) - Math.abs(roundTo(q.answer, dec))) < 1e-9 && Math.sign(v || 1) === Math.sign(q.answer || 1);
  }
  // ---------- budget plan ----------
  const BUD = [
    ["rent", "🏠 Rent & utilities"], ["food", "🛒 Food & groceries"], ["transport", "🚗 Transportation (gas, upkeep, fares)"], ["insurance", "🚗 Car insurance"], ["renters", "🛡️ Renters insurance"], ["phone", "📱 Phone & internet"], ["health", "🩺 Health & dental care"],
    ["clothes", "👕 Clothes & personal care"], ["yearly", "🗓️ Once-a-year costs (gifts, car registration, new phone)"],
    ["loan", "🎓 Student loan payment"], ["save", "📈 Savings & investing"], ["ef", "🛟 Emergency fund"], ["big", "🏡 Saving for a big purchase (house down payment, car)"],
    ["eat", "🍔 Eating out, drinks & delivery"], ["subs", "📺 Subscriptions"], ["extra", "🛍️ Shopping, pets & extras"], ["fun", "🎉 Entertainment & hobbies"],
  ];
  // no car of your own yet: the transportation and insurance lines are transit + rideshares and renters insurance
  const budName = (k, n) => { const bq = typeof Q !== "undefined" && Q.find((x) => x.type === "budget");
    if (k === "transport" && bq && bq.carPay > 0) return `🚗 Transportation (car payment for your ${bq.carName}, gas, upkeep)`;
    if (k === "rent" && bq && bq.rentNote && /parents/.test(bq.rentNote)) return "🏠 Rent (paid to your parents)";
    return budName0(k, n); };
  const budName0 = (k, n) => (k === "transport" || k === "insurance") && typeof noCarAtStart === "function" && S && S.career && noCarAtStart() ? (k === "transport" ? "🚌 Transportation (transit pass & rideshares)" : "🚗 Car insurance (no car yet)") : n;
  const NEED_KEYS = ["rent", "food", "transport", "insurance", "renters", "phone", "health", "clothes", "yearly"], WANT_KEYS = ["eat", "subs", "extra", "fun"];
  const NEED_NAMES = { rent: "rent & utilities", food: "food", transport: "transportation", insurance: "car insurance", renters: "renters insurance", phone: "phone & internet", health: "health & dental care", clothes: "clothes & personal care", yearly: "once-a-year costs" };
  // subscriptions the student picked in the setup, and what they cost each month (2026 prices)
  const subsList = () => { const L = window.EXAM_SUBS || [], on = (S && S.subs) || []; return L.filter((x) => on.includes(x.id)); };
  const subsMin = () => Math.round(subsList().reduce((t, x) => t + x.price, 0) * 100) / 100; // today's prices, the same ones shown in the setup
  // sporting events and concerts a year (picked in the setup), saved for each month: the entertainment & hobbies line must cover it
  const EVT = () => window.EXAM_EVENTS || { sport: 100, concert: 136 };
  const eventsYear = () => ((S && S.sports) || 0) * EVT().sport + ((S && S.concerts) || 0) * EVT().concert;
  const eventsMin = () => Math.round(eventsYear() / 12);
  const budVals = (a) => { const o = {}; BUD.forEach(([k]) => { const v = parseNum(a && a[k]); o[k] = isNaN(v) ? 0 : v; }); return o; };
  const budTotal = (v) => Math.round(BUD.reduce((t, [k]) => t + v[k], 0) * 100) / 100;
  function budRules(q, a) {
    const v = budVals(a), m = q.mins;
    return [
      { pts: 2, ok: Math.abs(budTotal(v) - Math.max(q.takeHome, budFloor(q))) < 0.01, text: budShort(q) ? `Every dollar has a job, and you spend no more than your minimums (total = ${money(budFloor(q))})` : `Every dollar has a job (total = ${money(q.takeHome)})`,
        miss: () => { if (budShort(q)) { const d = Math.round((budTotal(v) - budFloor(q)) * 100) / 100; return d > 0 ? `You're already spending more than you take home. Cut ${money(d)} so every line is at its minimum.` : `Every line must be at least its minimum (total ${money(budFloor(q))}).`; } const left = Math.round((q.takeHome - budTotal(v)) * 100) / 100; return left > 0 ? `You still have ${money(left)} without a job. Add it to a category.` : `You budgeted ${money(-left)} more than you take home. Cut some spending.`; } },
      { pts: 1, ok: v.loan >= q.payment - 0.005, text: `Student loan payment is at least ${money(q.payment)}`, miss: () => `Your loan payment must be at least ${money(q.payment)}.` },
      { pts: 1, ok: NEED_KEYS.every((k) => v[k] >= (m[k] || 0)), text: "Needs meet the minimums",
        miss: () => "Check your needs: " + NEED_KEYS.map((k) => [k, NEED_NAMES[k]]).filter(([k]) => v[k] < (m[k] || 0)).map(([k, n]) => `${budName(k, "") ? budName(k, "").replace(/^\S+ /, "").toLowerCase() : n} needs at least ${money(m[k])}`).join("; ") + "." },
      { pts: 1, ok: v.save >= (q.saveMin || 0) - 0.005 && (v.ef || 0) >= (q.efMin || 0) - 0.005, text: `The emergency fund is at least ${money(q.efMin || 0)}, and savings & investing is $0 or more`, miss: () => (v.ef || 0) < (q.efMin || 0) - 0.005 ? `Build your emergency fund: put at least ${money(q.efMin || 0)} into it.` : `Savings & investing can't be less than $0.` },
    ];
  }
  const budParts = (q, a) => budRules(q, a).reduce((t, r) => t + (r.ok ? r.pts : 0), 0);
  // the student's budget as their plan for life (used for Retirement Day). Not answered yet: the budget that just meets
  // every rule. Each need is at least its minimum and the loan payment at least the required payment; whatever isn't
  // saved, invested, put in the emergency fund, or paid on the loan is living costs (needs + wants).
  function budPlan() {
    const q = Q.find((x) => x.type === "budget"); if (!q) return { take: 0, loan: 0, save: 0, ef: 0, exp: 0 };
    const mins = Object.values(q.mins || {}).reduce((t, x) => t + x, 0), a = S.answers[q.id], v = budVals(a), has = budTotal(v) > 0;
    const loan = has ? Math.max(v.loan, q.payment) : q.payment;
    let save = has ? Math.max(0, v.save) + Math.max(0, v.big || 0) : (q.saveGoal != null ? Math.min(q.saveGoal, Math.max(0, q.takeHome - budFloor(q))) : q.saveMin), ef = has ? Math.max(0, v.ef || 0) : q.efMin || 0;
    // never plan with money the student doesn't have: a budget over take-home pay is cut from savings first, then the emergency fund
    const extra = has ? budTotal(v) - Math.max(q.takeHome, budFloor(q)) : 0;
    if (extra > 0.005) { const cs = Math.min(extra, Math.max(0, save - (q.saveMin || 0))); save -= cs; ef = Math.max(q.efMin || 0, ef - (extra - cs)); }
    const exp = Math.max(mins, q.takeHome - loan - save - ef);
    const wants = has ? Math.max(0, WANT_KEYS.reduce((t, k) => t + (v[k] || 0), 0)) : Math.max(0, q.takeHome - mins - loan - save - ef);
    const wb = has ? { eat: Math.max(0, v.eat || 0), subs: Math.max(0, v.subs || 0), extra: Math.max(0, v.extra || 0), fun: Math.max(0, v.fun || 0) } : { eat: 0, subs: 0, extra: 0, fun: wants };
    return { take: q.takeHome, loan, save, ef, exp, wants, wb, mine: has };
  }
  // months to pay off a loan with a monthly payment (null if the payment never pays it off)
  function payoffMonths(debt, ratePct, pay) {
    const i = ratePct / 1200;
    if (pay <= debt * i) return null;
    return Math.ceil(-Math.log(1 - (debt * i) / pay) / Math.log(1 + i) - 0.05);
  }
  const yrsMos = (n) => { const y = Math.floor(n / 12), m = n % 12; return [y ? `${y} year${y === 1 ? "" : "s"}` : "", m ? `${m} month${m === 1 ? "" : "s"}` : ""].filter(Boolean).join(" ") || "0 months"; };
  // share of take-home pay for one category, and the 50/30/20 groups
  const budPct = (q, k) => { const v = budVals(S.answers[q.id]); return v[k] > 0 && q.takeHome > 0 ? `${(v[k] / q.takeHome * 100).toFixed(1)}%` : ""; };
  function budGroups(q) {
    const v = budVals(S.answers[q.id]), T = q.takeHome || 1, p = (x) => (x / T * 100).toFixed(1) + "%";
    const needs = NEED_KEYS.reduce((t, k) => t + (v[k] || 0), 0), wants = WANT_KEYS.reduce((t, k) => t + (v[k] || 0), 0), save = v.loan + v.save + (v.ef || 0) + (v.big || 0);
    if (!budTotal(v)) return "";
    return `<table class="bud-groups"><thead><tr><th>Of your take-home pay</th><th>You</th><th>50/30/20 guide</th></tr></thead><tbody>
      <tr><td>🏠 Needs (rent, food, transportation, insurance, phone, health care, clothes, once-a-year costs)</td><td><strong>${p(needs)}</strong></td><td>50%</td></tr>
      <tr><td>🎉 Wants (eating out, subscriptions, entertainment)</td><td><strong>${p(wants)}</strong></td><td>30%</td></tr>
      <tr><td>📈 Savings &amp; debt (loan + saving + emergency fund + big purchase)</td><td><strong>${p(save)}</strong></td><td>20%</td></tr></tbody></table><p class="muted small">The 50/30/20 split is only a guide. To go on, you only need the minimums in the 4 rules, plus enough for the eating out, drinks, and subscriptions you picked.</p>`;
  }
  // Question 7 gate: students can't move past the budget question until every minimum is met
  // (each need, the loan payment, savings & investing, the emergency fund, and enough wants to cover eating out)
  let budGateTried = false;
  const budN = () => { const q = Q.find((x) => x.type === "budget"); return q ? q.n : 7; }; // the budget question's number
  // two days: the budget is part of Day 1 (it goes with the life simulation). It's the only graded question on Day 1.
  const isD1Q = (q) => !!q && CFG.twoDays !== false && q.type === "budget";
  const d2Qs = () => Q.filter((q) => !isD1Q(q));
  const budAt = () => (CFG.twoDays !== false ? (PAGE_DAY === 1 ? "" : "from Day 1") : `from question ${budN()}`); // on Day 1 itself, just "your budget"
  // eating out: the Wants & fun line must cover the meals out the student chose before the exam
  const budEatHTML = () => {
    const subs = subsList(), sm = subsMin(), sp = (S && S.sports) || 0, co = (S && S.concerts) || 0, P = mwParts();
    const on = (line) => P.filter((x) => x[0] === line).map((x) => `${x[1]} = ${money0(x[2])}`);
    // entertainment & hobbies: sporting events and concerts (a year, spread over 12 months) plus games, going out, dates, rides
    const ev = [sp ? `🏟️ ${sp} sporting event${sp === 1 ? "" : "s"} a year (about ${money0(EVT().sport)} each)` : "", co ? `🎤 ${co} concert${co === 1 ? "" : "s"} a year (about ${money0(EVT().concert)} each)` : ""].filter(Boolean);
    const evTxt = ev.length ? [`${ev.join(" + ")} = ${money0(eventsYear())} a year, about ${money0(eventsMin())} a month`] : [];
    const funL = evTxt.concat(on("fun"), vacMin() ? [`🏖️ your vacations = ${money0(vacMin())} a month`] : []);
    const evP = funL.length ? `<p class="bud-eat">🎉 <strong>Entertainment &amp; hobbies minimum:</strong> ${funL.join(" + ")} → <strong>${money0(funMin())} a month</strong>. Your entertainment &amp; hobbies line must be at least ${money0(funMin())}.</p>` : "";
    const exL = on("extra");
    const exP = exL.length ? `<p class="bud-eat">🛍️ <strong>Shopping, pets &amp; extras minimum:</strong> ${exL.join(" + ")} → <strong>${money0(extraMin())} a month</strong>. Your shopping, pets &amp; extras line must be at least ${money0(extraMin())}.</p>` : `<p class="bud-eat">🛍️ <strong>Shopping, pets &amp; extras minimum: $0.</strong> No pet, extra shopping, or new phone.</p>`;
    const subsP = subs.length ? `<p class="bud-eat">📺 <strong>Subscriptions minimum:</strong> ${subs.map((x) => `${esc(x.name)} ${money(x.price)}`).join(" + ")} → <strong>${money(sm)} a month</strong>. Your subscriptions line must be at least ${money(sm)}.</p>`
      : `<p class="bud-eat">📺 <strong>Subscriptions minimum: $0.</strong> You didn't pick any subscriptions.</p>`;
    const e = S.eatOut || 0, d = S.drinks || 0, em = Math.round(eatMonthly()), dm = Math.round(drinkMonthly());
    const parts = [];
    if (e) parts.push(`🍔 eating out ${e} time${e === 1 ? "" : "s"} a week (about ${money(eatMeal())} a meal) = ${money0(em)}`);
    if (d) parts.push(`☕ drinks out ${d} a week (about ${money(drinkEach())} a drink) = ${money0(dm)}`);
    const eatP = (S.eatOut == null && S.drinks == null && !on("eat").length) ? ""
      : !parts.length && !on("eat").length ? `<p class="bud-eat">🍔 <strong>Eating out, drinks &amp; delivery minimum: $0.</strong> You'll cook and make your drinks at home.</p>`
      : `<p class="bud-eat">🍔 <strong>Eating out, drinks &amp; delivery minimum:</strong> ${parts.concat(on("eat")).join(" + ")} → <strong>${money0(eatAll())} a month</strong>. Your eating out, drinks &amp; delivery line must be at least ${money0(eatAll())}.</p>`;
    return eatP + subsP + exP + evP;
  };
  const eatMin = () => (S.eatOut || S.drinks ? Math.round(eatMonthly()) + Math.round(drinkMonthly()) : 0); // eating out + drinks out
  // more wants picked in the setup (pet, delivery, rideshares, games, shopping, personal care, phone, going out, dates):
  // [budget line, what it is, monthly cost]. Delivery goes on the eating out line; pet, shopping, care, and phone on
  // the shopping, pets & extras line; the rest on entertainment & hobbies.
  const MW_KEYS = ["pet", "delivery", "rides", "games", "shop", "care", "phone", "out", "dates"];
  const mw = (k) => (S && S.mw && S.mw[k] != null ? S.mw[k] : null), mwN = (k) => Number(mw(k)) || 0;
  const mwParts = () => {
    const W = window.EXAM_MORE_WANTS || {}, p = [], pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
    const pet = mw("pet"); if (pet === "cat" || pet === "dog") p.push(["extra", pet === "dog" ? "🐶 a dog" : "🐱 a cat", (W.pet || {})[pet] || 0]);
    if (mwN("delivery")) p.push(["eat", `🛵 ${pl(mwN("delivery"), "delivery order", "delivery orders")} a month (about ${money(eatMeal() + (W.deliveryFee || 9.3))} each)`, mwN("delivery") * (eatMeal() + (W.deliveryFee || 9.3))]);
    if (mwN("shop")) p.push(["extra", "👟 shopping beyond the basics", mwN("shop")]);
    if (mwN("care")) p.push(["extra", "💅 personal care extras", mwN("care")]);
    if (mw("phone") && (W.phone || {})[mw("phone")]) p.push(["extra", mw("phone") === "one" ? "📱 a new phone every year" : "📱 a new phone every 2 years", W.phone[mw("phone")]]);
    if (mwN("games")) p.push(["fun", "🎮 video games", mwN("games")]);
    if (mwN("out")) p.push(["fun", `🎳 going out ${pl(mwN("out"), "time", "times")} a month (about ${money0(W.out || 25)} each)`, mwN("out") * (W.out || 25)]);
    if (mwN("dates")) p.push(["fun", `❤️ ${pl(mwN("dates"), "date", "dates")} a month (about ${money0(W.date || 60)} each)`, mwN("dates") * (W.date || 60)]);
    if (mwN("rides")) p.push(["fun", `🚗 ${pl(mwN("rides"), "rideshare", "rideshares")} a month (about ${money0(W.ride || 20)} each)`, mwN("rides") * (W.ride || 20)]);
    return p.map(([l, t, a]) => [l, t, Math.round(a)]);
  };
  const mwOn = (line) => mwParts().filter((x) => x[0] === line).reduce((t, x) => t + x[2], 0);
  const eatAll = () => eatMin() + mwOn("eat"); // the eating out, drinks & delivery line minimum
  // first car of your own (picked in setup): an age, "never", or not picked (older saves: the age your loans are paid off)
  const carPlanned = () => { let st = 18; try { st = window.EXAM_FINANCE(careerOf()).startAge || 18; } catch (e) { /* no career yet */ }
    const v = S && S.carAge; if (v === "never") return { never: true, st }; const n = Number(v); return v != null && v !== "" && Number.isFinite(n) ? { age: Math.max(st, n), st } : { st }; };
  // the budget is built on the setup plan (transit until the first car); getting married or having a baby is a life event,
  // and a student still without a car can decide to get one then (like switching health plans)
  // your next car (and your spouse's): when a lease ends (3 years), or a new car is 10 years old (8 for a used car), you
  // choose again: which car, new/used/lease, and cash or loan. No limit: a student who keeps leasing gets a card every
  // 3 years until retirement. Your spouse's cars start at the wedding and stop at a divorce; a couple can share one car.
  const CAR_CYC = { lease: 3, new: 10, used: 8 }, CAR_NREP = 19;
  const sfx = (n) => (n === 1 ? "" : String(n));
  const CAR_WHO = {
    me: { id: (n) => "lc_car" + sfx(n), model: (n) => "carModel" + sfx(n), fin: (n) => "carFin" + sfx(n), term: (n) => "carTerm" + sfx(n), down: (n) => "carDown" + sfx(n) },
    sp: { id: (n) => "lc_spcar" + sfx(n), model: (n) => "spModel" + sfx(n), fin: (n) => "spFin" + sfx(n), term: (n) => "spTerm" + sfx(n), down: (n) => "spDown" + sfx(n) },
  };
  // the wedding age and, if there's a divorce, when your spouse's car stops being part of your costs
  function marryInfo() {
    const ch = (S && S.choices) || {}; if (!(ch.lc_marry === "big" || ch.lc_marry === "small")) return null;
    const R = retireAge(), m = clampAge(ch.marryAge, 18, R - 1, 28), RT = window.EXAM_RETIRE || {}, dA = Math.min(R - 2, m + (RT.divorceAfter || 12));
    return { m, end: dA > m && luck("divorce") < (RT.divorceOdds || 0.4) ? dA : R };
  }
  function carChainStart(who) {
    if (!careerOf()) return null;
    if (who === "sp") { const mi = marryInfo(); return mi && mi.m < mi.end ? { b: mi.m, end: mi.end } : null; }
    const p = carPick(); if (p.never || p.age == null) return null; const R = retireAge(); return { b: Math.min(p.age, R), end: R };
  }
  // the car cards for you (who "me": cards 2, 3, ...) or your spouse (who "sp": cards 1, 2, ...), with their ages
  function carRepl(who) {
    who = who || "me"; const W = CAR_WHO[who], ch = (S && S.choices) || {}, st = carChainStart(who); if (!st) return [];
    const out = who === "sp" ? [{ n: 1, id: W.id(1), age: st.b }] : [];
    let k = ch[W.id(1)]; if (!CAR_CYC[k]) return out; let a = st.b;
    for (let n = 2; n <= CAR_NREP + 1; n++) {
      a += CAR_CYC[k]; if (a > st.end - 1 + 1e-9) break;
      out.push({ n, id: W.id(n), age: a, prevK: k });
      const kk = ch[W.id(n)]; if (kk === "share") break; if (CAR_CYC[kk]) k = kk;
    }
    return out;
  }
  const carRepAge = (who, n) => { const r = carRepl(who).find((x) => x.n === n); return r ? r.age : retireAge(); };
  const noCarAtStart = () => { const p = carPlanned(); return !!(p.never || (p.age != null && p.age > p.st)); };
  // the ages of those life events, and whether the student had a car by then
  const carEvents = () => { const c = (S && S.choices) || {}, out = [], p = carPlanned(), noCarAt = (a) => p.never || (p.age != null && p.age > a);
    if (c.lc_marry === "big" || c.lc_marry === "small") { const a = Number(c.marryAge) || 28; if (noCarAt(a)) out.push({ field: "carWed", age: a, why: "Getting married is a life event." }); }
    const kn = Number(c.kids) || 0; if (kn > 0) { const ka = (Array.isArray(c.kidAges) && c.kidAges.length ? Math.min(...c.kidAges.slice(0, kn)) : null); const wedBuy = out.find((e) => e.field === "carWed" && c.carWed === "buy" && e.age <= ka); if (ka != null && noCarAt(ka) && !wedBuy) out.push({ field: "carKids", age: ka, why: "Having a baby is a life event." }); }
    return out; };
  // the first car: the setup age, or an earlier life event where the student chose to get one
  const carPick = () => { const p = carPlanned(), ev = carEvents().filter((e) => (S.choices || {})[e.field] === "buy").map((e) => e.age);
    if (!ev.length) return p; const a = Math.max(p.st, Math.min(...ev, p.age != null ? p.age : Infinity)); return { age: a, st: p.st, life: a !== p.age }; };
  // vacations picked in setup: your own trips, spread over 12 months (they're paid from the entertainment & hobbies line)
  const VAC_KEYS = { stay: "vacStay", us: "vacUS", intl: "vacIntl" };
  const vacMin = () => { if (!(S && S.vacSetup)) return 0; const ch = S.choices || {}, VC = (window.EXAM_RETIRE || {}).vacation || { stay: 500, us: 1991, intl: 2918 }, per = (y) => (Number(y) > 0 ? 1 / Number(y) : 0);
    const st = carPick().st; return Math.round(Object.keys(VAC_KEYS).reduce((t, k) => t + per(ch[VAC_KEYS[k]]) * VC[k] * K * Math.pow(1 + RAISE, Math.max(0, st - 18)), 0) / 12); };
  const funMin = () => eventsMin() + mwOn("fun") + vacMin(); // the entertainment & hobbies line minimum
  const extraMin = () => mwOn("extra"); // the shopping, pets & extras line minimum
  // the least a student can spend: every minimum in the 4 rules plus eating out. If that's more than take-home pay,
  // they're living beyond their means and the gap goes on a credit card.
  // the minimum for one budget line, shown next to its box (the same minimums the budget checks)
  const budMinOf = (q, k) => NEED_KEYS.includes(k) ? (q.mins && q.mins[k]) || 0 : k === "loan" ? q.payment || 0 : k === "save" ? q.saveMin || 0 : k === "ef" ? q.efMin || 0 : k === "eat" ? eatAll() : k === "subs" ? subsMin() : k === "fun" ? funMin() : k === "extra" ? extraMin() : k === "big" ? q.bigMin || 0 : 0;
  const budFloor = (q) => Math.round((Object.values(q.mins || {}).reduce((t, x) => t + x, 0) + q.payment + q.saveMin + (q.efMin || 0) + (q.bigMin || 0) + eatAll() + subsMin() + funMin() + extraMin()) * 100) / 100;
  const budShortRaw = (q) => Math.max(0, Math.round((budFloor(q) - q.takeHome) * 100) / 100); // before any side hustle
  const budCover = (q) => { const h = hustlePick(); return h ? Math.min(budShortRaw(q), Math.round(h.mo * 100) / 100) : 0; }; // side hustle money that covers the gap
  const budShort = (q) => Math.max(0, Math.round((budShortRaw(q) - budCover(q)) * 100) / 100);
  const CARD_APR = 0.24, CARD_LIMIT = 10000; // credit card interest and limit (limit in today's dollars, grows with prices)
  const budMinMiss = () => { const q = Q.find((x) => x.type === "budget"); if (!q || S.locked) return null; const m = budRules(q, S.answers[q.id]).slice(1).filter((r) => !r.ok).map((r) => r.miss());
    { const over = Math.round((budTotal(budVals(S.answers[q.id])) - Math.max(q.takeHome, budFloor(q))) * 100) / 100; // can't plan to spend money you don't have
      if (over < -0.005 && !budShort(q)) m.push(`You still have ${money(-over)} left to give a job. Add it to a line (like savings) so "Left to give a job" is $0.00.`);
      if (over > 0.005) m.push(`Your budget adds up to ${money(over)} more than ${budShort(q) ? "your minimums" : "you take home"} ("Left to give a job" is below $0). Lower a line so the total is no more than ${money(Math.max(q.takeHome, budFloor(q)))}.` + budOverText(q, budVals(S.answers[q.id]), over)); }
    if (eatAll() && budVals(S.answers[q.id]).eat < eatAll()) m.push(`The eating out, drinks${mwOn("eat") ? ", and delivery" : ""} you picked cost about ${money0(eatAll())} a month, so your eating out, drinks & delivery line must be at least ${money0(eatAll())}.`);
    if (funMin() && budVals(S.answers[q.id]).fun < funMin()) m.push(`The events, vacations, and fun you picked cost about ${money0(funMin())} a month, so your entertainment & hobbies line must be at least ${money0(funMin())}.`);
    if (extraMin() && budVals(S.answers[q.id]).extra < extraMin()) m.push(`Your pet, shopping, personal care, and phone picks cost about ${money0(extraMin())} a month, so your shopping, pets & extras line must be at least ${money0(extraMin())}.`);
    if (q.homeSave > 0 && (budVals(S.answers[q.id]).save || 0) + (budVals(S.answers[q.id]).big || 0) < q.homeSave - 0.005) m.push(`You chose to live at home and invest the rent you save, so your savings & investing line must be at least ${money(q.homeSave)}.`);
    if (q.bigMin > 0 && (budVals(S.answers[q.id]).big || 0) < q.bigMin - 0.005) m.push(`You plan to buy a ${q.downName} at ${q.downAge}, so you need about ${money0(q.downAmt)} for the down payment. Your saving for a big purchase line must be at least ${money(q.bigMin)} a month.`);
    if (subsMin() && budVals(S.answers[q.id]).subs < subsMin() - 0.005) m.push(`The subscriptions you picked cost ${money(subsMin())} a month, so your subscriptions line must be at least ${money(subsMin())}.`);
    return m.length ? m : null; };
  // when the budget is over take-home pay: the lines above their minimum (the most over first), so students know which to lower
  const budOverLines = (q, v) => BUD.filter(([k]) => (v[k] || 0) > budMinOf(q, k) + 0.005).map(([k, n]) => ({ k, n: budName(k, n), amt: v[k] || 0, min: budMinOf(q, k), extra: (v[k] || 0) - budMinOf(q, k) })).sort((a, b) => b.extra - a.extra);
  // over budget: cut wants first, then extra on needs or the loan; savings & investing (the path to a multimillionaire
  // retirement) and the emergency fund come last
  const CUT_ORDER = ["eat", "subs", "extra", "fun", "rent", "food", "transport", "insurance", "renters", "phone", "health", "clothes", "yearly", "loan", "big", "ef", "save"];
  const budCutPlan = (q, v, over) => { const L = budOverLines(q, v).sort((a, b) => CUT_ORDER.indexOf(a.k) - CUT_ORDER.indexOf(b.k));
    const nm = (x) => x.n.replace(/^\S+\s/, ""), keep = L.filter((x) => x.k !== "save" && x.k !== "ef" && x.k !== "big"), one = keep.find((x) => x.extra >= over - 0.005), room = keep.reduce((t, x) => t + x.extra, 0);
    return { L, nm, one, room, fits: room >= over - 0.005 }; };
  const budOverText = (q, v, over) => { const P = budCutPlan(q, v, over); if (!P.L.length) return "";
    return ` These lines are above their minimum: ${P.L.slice(0, 5).map((x) => `${P.nm(x)} (${money(x.amt)}, minimum ${money(x.min)})`).join("; ")}. ${P.one ? `Lowering ${P.nm(P.one)} by ${money(over)} would fix it, and your savings stay the same.` : P.fits ? `Lower those lines by ${money(over)} in all, and keep your savings.` : `Your other lines are at or near their minimums. To keep your savings, lower a minimum: cut back on your spending choices, or unlock a choice like your car, where you live, or your health plan. Cut savings only as a last resort.`}`; };
  // what the four money experts would say about a budget that doesn't fit
  const budExpertsHTML = () => `<details class="lc-experts" open><summary>💬 What would money experts say?</summary>
      <p><strong>Warren Buffett:</strong> Don't save what is left after spending; spend what is left after saving. Pay yourself first.</p>
      <p><strong>Dave Ramsey:</strong> Cut your lifestyle, not your future: eat at home, drop the extras, and never pay for wants with a credit card.</p>
      <p><strong>Ric Edelman:</strong> Keep saving at least 10% to 15% of every paycheck, automatically. When money is tight, trim spending instead.</p>
      <p><strong>Suze Orman:</strong> Know the difference between a need and a want. Cut the wants first, and stop buying things you can't afford.</p></details>`;
  const budOverHTML = (q, v, over) => { const P = budCutPlan(q, v, over);
    const lead = P.L.length ? `<p class="small">Lines above their minimum: ${P.L.slice(0, 5).map((x) => `${esc(P.nm(x))} (${money(x.amt)}, minimum ${money(x.min)})`).join("; ")}.</p>` : "";
    const fix = P.one ? `<p>✂️ <strong>Lower ${esc(P.nm(P.one))} by ${money(over)}</strong> and your savings stay the same.</p>` : P.fits ? `<p>✂️ <strong>Lower those lines by ${money(over)} in all</strong> and keep your savings.</p>`
      : `<p>✂️ Your other lines are at or near their minimums. <strong>Don't cut your savings first</strong>: every dollar you invest now could grow to many dollars by Retirement Day, and that's how you become a multimillionaire. Instead, lower a minimum (below). Cut savings only as a last resort.</p>`;
    return lead + fix + (P.one || P.fits ? "" : budCutHTML(q, over)) + budExpertsHTML(); };
  const budGateHTML = () => { if (!budGateTried) return ""; const m = budMinMiss();
    return m ? `<div class="msg error bud-gate">${budWhyHTML(m)}</div>` : `<div class="msg ok bud-gate">✅ Every minimum is met. You can go on.</div>`; };
  // why the student can't leave the budget page yet, as a list of what to fix
  const budWhyHTML = (m) => `🚧 <strong>You can't go to the next page yet. Here's why:</strong><ul class="bud-why">${m.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>Every minimum must be met, and every dollar needs a job ("Left to give a job" must be $0.00).`;
  // a life choice sent the student here to fix their budget: a button back to that choice
  // minimums that cost more than you take home: ways to save, with the numbers, and the way back to each choice that set
  // a minimum (the cards before the budget open again; the spending choices from setup can be changed right here)
  const CUT_COUNTS = [0, 1, 2, 3, 4, 5, 6, 7, 10, 14], CUT_EVENTS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25];
  function budCutHTML(q, over) {
    const ch = S.choices || {}, H = homeForBudget(), tips = [], m0 = (x) => money0(Math.round(x)), done = (id) => !!(ch.final && ch.final[id]);
    const btn = (ids, t) => `<button class="btn small-btn" type="button" data-reopen="${ids}">↩ ${t}</button>`;
    if (H && !H.atHome) {
      const own = H.rent1 + H.util, sh = (H.share || 0) + H.util;
      if (H.single && own > sh + 10) tips.push(`🏠 <strong>Share an apartment with roommates</strong> instead of living alone: about ${m0(own - sh)} a month less. ${btn("lc_home", "Change where you live")}`);
      if (sh > H.parents + 10) tips.push(`🏡 <strong>Live with your parents for a while</strong>: you'd pay them about ${m0(H.parents)} a month instead of about ${m0(H.single ? own : sh)} in rent. ${btn("lc_parents,lc_home", "Change where you live")}`);
    }
    if (q.carPay > 0) tips.push(`🚗 <strong>Your car payment is ${money(q.carPay)} a month.</strong> A cheaper car, a used car, or a longer loan lowers it. ${btn("lc_car", "Change your car")}`);
    if (ch.lc_hplan === "ppo") tips.push(`🩺 <strong>An HMO or a high-deductible plan</strong> costs less each month than a PPO. ${btn("lc_hplan", "Change your health plan")}`);
    const eat = eatMin(), subs = subsMin(), fun = funMin(), extra = extraMin();
    const sel = (key, list, cur, lab) => `<label>${lab} <select data-cut="${key}">${list.map((n) => `<option value="${n}"${Number(cur) === n ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
    const vsel = (key, lab) => `<label>${lab} <select data-cut="${key}">${VAC_FREQ.map(([y, t]) => `<option value="${y}"${Number(ch[key]) === y ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
    const subsBox = (window.EXAM_SUBS || []).length ? `<div class="cut-subs"><strong>Subscriptions:</strong> ${(window.EXAM_SUBS || []).map((x) => `<label><input type="checkbox" data-cutsub="${x.id}"${((S && S.subs) || []).includes(x.id) ? " checked" : ""}> ${esc(x.name)} (${money(x.price)})</label>`).join(" ")}</div>` : "";
    const wants = `<p>🎉 <strong>Your spending choices from the start</strong> set some minimums: eating out &amp; drinks ${m0(eat)}, subscriptions ${money(subs)}, entertainment &amp; trips ${m0(fun)}${extra ? `, extras ${m0(extra)}` : ""} a month. Cut back here, and the minimums change right away:</p>
      <div class="lc-fields cut-fields">${sel("eatOut", CUT_COUNTS, S.eatOut, "Eat out (times a week)")}${sel("drinks", CUT_COUNTS, S.drinks, "Drinks out (a week)")}${sel("sports", CUT_EVENTS, S.sports, "Sporting events (a year)")}${sel("concerts", CUT_EVENTS, S.concerts, "Concerts (a year)")}${S.vacSetup ? vsel("vacStay", "Staycations") + vsel("vacUS", "U.S. trips") + vsel("vacIntl", "Trips abroad") : ""}</div>${subsBox}`;
    return `<div class="msg bud-cut"><p>💡 <strong>${over != null ? "Ways to free up money without cutting your savings" : "Ways to make your budget work"}</strong> (you're short ${money(over != null ? over : budShort(q))} a month):</p>${tips.length ? `<ul>${tips.map((t) => `<li>${t}</li>`).join("")}</ul><p class="muted small">Going back opens that choice again. Change it, lock it in again, then press Next to come back to your budget.</p>` : ""}${wants}</div>`;
  }
  function budReturnHTML() {
    const c = S.returnTo && CHOICES.find((x) => x.id === S.returnTo);
    return c && PAGE_DAY === 1 ? `<div class="msg bud-return">✏️ You came here to adjust your budget for <strong>${c.emoji || ""} ${esc(c.title)}</strong>. Change any line, then <button class="btn primary small-btn" type="button" data-retstep="${c.id}">↩ Go back to that choice</button></div>` : "";
  }
  // living beyond your means: earn more with a side hustle that fits your career (it covers the gap for as long as you keep it)
  function budHustleHTML(q) {
    if (PAGE_DAY !== 1) return "";
    const c = careerOf(), raw = budShortRaw(q), h = hustlePick(), keep = hustleKeepEst(), ch = S.choices || {}; if (!c || !(raw > 0)) return "";
    const lock = !!(ch.final && ch.final.lc_hustle), dis = lock || S.locked ? " disabled" : "";
    const opts = hustleOpts(c), need = (o) => Math.ceil(raw / (o.rate * 52 / 12 * keep));
    let t = `<div class="msg bud-hustle"><p>💼 <strong>Earn more with a side hustle.</strong> Pick one that fits your career, and the money you keep after taxes (about ${Math.round(keep * 100)}%) covers the ${money(raw)} a month you're short instead of a credit card.</p>
      <div class="lc-fields"><label>Side hustle <select data-budhustle="1"${dis}><option value="">No side hustle</option>${opts.map((o) => `<option value="${o.key}"${h && h.o.key === o.key ? " selected" : ""}>${esc(o.name)}: about ${money0(o.rate)} an hour (${need(o) > 20 ? "more than 20" : need(o)} hours a week to cover it)</option>`).join("")}</select></label>`;
    if (h) t += `<label>Hours a week <select data-budhrs="1"${dis}>${[5, 10, 15, 20].map((x) => `<option value="${x}"${h.hrs === x ? " selected" : ""}>${x}</option>`).join("")}</select></label>`;
    t += `</div>`;
    if (h) { const cov = Math.min(raw, h.mo);
      t += `<p>${esc(h.o.label)}: ${h.hrs} hours × ${money0(h.o.rate)} × 52 weeks ÷ 12 months, minus taxes = about <strong>${money(h.mo)} a month</strong>. ${cov >= raw - 0.005 ? `✅ That covers the whole ${money(raw)} gap${h.mo > raw + 0.5 ? `, and the extra ${money(h.mo - raw)} a month goes to your student loans and investing` : ""}.` : `It covers ${money(cov)} of the ${money(raw)} gap. The other <strong>${money(raw - cov)} a month</strong> still goes on a credit card. Add hours, pick a better-paying side hustle, or cut back.`}</p>
        <p class="muted small">You'll choose how many years to keep it on the “Start a side hustle?” card. When it ends, any gap your raises haven't covered yet goes back on the credit card.</p>`; }
    else t += `<p class="muted small">${opts.slice(0, 3).map((o) => `${esc(o.label)} (about ${money0(o.rate)} an hour)`).join("; ")}.</p>`;
    return t + `</div>`;
  }
  function budgetLive(q) {
    const v = budVals(S.answers[q.id]), left = Math.round((q.takeHome + budCover(q) - budTotal(v)) * 100) / 100;
    const n = v.loan > 0 ? payoffMonths(q.debt, q.rate, v.loan) : null;
    const interest = n ? Math.max(0, v.loan * n - q.debt) : null;
    const sh = budShort(q);
    const over = sh ? `<div class="msg error bud-over">💳 <strong>You're living beyond your means.</strong> Your minimums${eatMin() ? ` plus ${S.drinks && S.eatOut ? "eating out and drinks" : S.drinks ? "drinks out" : "eating out"}` : ""} cost ${money(budFloor(q))} a month, but you take home only ${money(q.takeHome)}. The <strong>${money(sh)} a month</strong> you're short goes on a <strong>credit card at about ${Math.round(CARD_APR * 100)}% interest</strong>. That is not good: the balance grows every month, the interest is money you never get back, and paying it off takes money away from investing. It comes out of your Retirement Day number. To fix it in real life: earn more, find cheaper housing or roommates, or eat out less.</div>${budHustleHTML(q)}${budCutHTML(q)}${budExpertsHTML()}` : budCover(q) > 0 ? budHustleHTML(q) : "";
    const saveAll = Math.max(0, v.save) + Math.max(0, v.big || 0);
    // saving for a big purchase: what it grows to in a high-yield savings account (about 3.5% a year)
    const bigFV = (yrs) => { const r = 0.035 / 12, n = yrs * 12; return v.big * ((Math.pow(1 + r, n) - 1) / r); };
    const bigP = (v.big || 0) > 0 ? `<p class="bud-eat">🏡 <strong>Saving for a big purchase:</strong> at ${money(v.big)} a month in a high-yield savings account (about 3.5% interest), you'd have about <strong>${money0(Math.round(bigFV(2)))}</strong> in 2 years and <strong>${money0(Math.round(bigFV(5)))}</strong> in 5 years. After 5 years, that covers the down payment and closing costs (about 13%) on a home costing about ${money0(Math.round(bigFV(5) / 0.13 / 1000) * 1000)}, or a good part of a car. It counts toward your 10% savings.</p>` : "";
    const lowSave = q.saveGoal && budTotal(v) > 0 && saveAll < q.saveGoal - 0.005 ? `<div class="msg bud-lowsave">⚠️ <strong>You're living above your means.</strong> You're saving ${money(saveAll)} a month, less than 10% of your take-home pay (${money(q.saveGoal)}). Saving less now means less money in your 401(k) on Retirement Day. You can still go on.</div>` : "";
    return budReturnHTML() + budGateHTML() + over + lowSave + bigP + `<div class="bud-left ${Math.abs(left) < 0.01 ? "zero" : left < 0 ? "over" : ""}"><span>Left to give a job:</span> <b>${money(left)}</b></div>` + (left < -0.005 && !sh ? `<div class="msg error bud-overline">⬇️ <strong>You've planned ${money(-left)} more than you take home.</strong>${budOverHTML(q, v, -left)}</div>` : "") + budGroups(q) +
      (v.loan > 0 ? `<div class="bud-payoff">${n ? `🎓 At ${money(v.loan)} a month, you'd be <strong>debt-free in ${yrsMos(n)}</strong> and pay about ${money0(Math.round(interest))} in interest.` : `🎓 ${money(v.loan)} a month isn't enough to cover the interest — your loan would never be paid off.`}</div>` : "");
  }

  const checksOf = (q) => S.checks[q.id] || [];
  // a question can turn on its own Check button (checks: 2) even when the exam's default is 0
  // with a wrong-check penalty, a question that has a Check button gets as many checks as it's worth in points
  const maxChecksOf = (q) => { const n = q.checks != null ? q.checks : CFG.maxChecks; const base = n > 0 && (CFG.wrongCheckPenalty == null || Number(CFG.wrongCheckPenalty) > 0) ? q.points : n; return base > 0 && S && S.acc && S.acc.extraChecks ? base * 2 : base; };
  // points a question earns right now (used for the grade)
  function earned(q) {
    // Graded on the answer showing now. A wrong check before getting it right lowers the most it can earn.
    const mult = creditMult(q);
    if (q.type === "budget") return budParts(q, S.answers[q.id]) * mult;
    if (isRight(q, S.answers[q.id])) return q.points * mult;
    return q.points * partialOf(q, S.answers[q.id]).f * mult;
  }
  // partial credit on calculation questions: the right answer rounded too much, or an answer very close to the right one
  function partialOf(q, a) {
    if (q.type === "mc" || q.type === "budget" || a == null || a === "" || isRight(q, a)) return { f: 0 };
    if (roundedTooMuch(q, a)) return { f: CFG.partialRounding != null ? CFG.partialRounding : 0.75, why: "rounded too much" };
    const v = parseNum(a), pct = CFG.partialClosePct != null ? CFG.partialClosePct : 0.01;
    if (!isNaN(v) && q.answer && Math.abs(v - q.answer) <= Math.abs(q.answer) * pct + 1e-9) return { f: CFG.partialClose != null ? CFG.partialClose : 0.5, why: `within ${Math.round(pct * 100)}% of the answer` };
    return { f: 0 };
  }
  // "right" = locked correct, "out" = no more tries, "retry" = wrong once, "open"
  function creditMult(q) {
    const c = checksOf(q), firstOk = c.findIndex((x) => x.ok);
    const wrongBefore = firstOk < 0 ? c.length : firstOk;
    return wrongBefore === 0 || CHECK_PEN_CFG > 0 ? 1 : maxChecksOf(q) >= 2 ? CFG.secondTryCredit : 0;
  }
  // each wrong check takes cpen() points off the total score; a correct check costs nothing
  const CHECK_PEN_CFG = CFG.wrongCheckPenalty != null ? Number(CFG.wrongCheckPenalty) : 1;
  // accommodation: no points off for wrong checks
  const cpen = () => (S && S.acc && S.acc.noCheckPen ? 0 : CHECK_PEN_CFG);
  const wrongChecksOf = (q) => checksOf(q).filter((x) => !x.ok).length;
  const wrongChecks = () => (CFG.twoDays !== false ? d2Qs() : Q).reduce((s, q) => s + wrongChecksOf(q), 0);
  const penTxt = (n) => `${ptsTxt(n)} point${n === 1 ? "" : "s"}`;
  // "right" = checked correct and unchanged, "out" = no checks left, "retry" = wrong check, "open"
  function status(q) {
    const c = checksOf(q);
    if (c.some((x) => x.ok) && isRight(q, S.answers[q.id])) return "right";
    if (c.length && c.length >= maxChecksOf(q)) return "out";
    if (c.some((x) => !x.ok)) return "retry";
    return "open";
  }
  const answered = (q) => {
    const a = S.answers[q.id];
    if (q.type === "budget") return !!a && BUD.some(([k]) => a[k] != null && String(a[k]).trim() !== "");
    return a != null && String(a).trim() !== "";
  };

  // ---------- rendering ----------
  function shownAnswer(q, a) {
    if (q.type === "budget") {
      if (!answered(q)) return "<em>(blank)</em>";
      const v = budVals(a);
      return BUD.map(([k, n]) => `${budName(k, n).replace(/^\S+ /, "")} ${money(v[k])}`).join(" · ") + ` (total ${money(budTotal(v))})`;
    }
    if (a == null || String(a).trim() === "") return "<em>(blank)</em>";
    if (q.type === "mc") { const pos = q.order.indexOf(Number(a)); return `${LETTERS[pos]}. ${q.choices[Number(a)]}`; }
    return esc(a);
  }
  function correctShown(q) {
    if (q.type === "budget") return "Any budget that follows all four rules (there are many right answers).";
    if (q.type === "mc") { const pos = q.order.indexOf(0); return `${LETTERS[pos]}. ${q.choices[0]}`; }
    const r = roundTo(q.answer, q.decimals);
    return q.unit === "$" ? (q.decimals ? money(r) : money(r).replace(/\.00$/, "")) : q.unit === "%" ? fmt(r, q.decimals) + "%" : fmt(r, q.decimals);
  }
  const ptsTxt = (p) => (Number.isInteger(p) ? String(p) : String(Math.round(p * 100) / 100));

  function renderExam() {
    let html = "";
    SECTIONS.forEach((sec, si) => {
      const qs = Q.filter((q) => q.section === sec.id);
      const pts = qs.reduce((s, q) => s + q.points, 0);
      html += `<section class="card section" id="sec-${sec.id}"><div class="scene scene-${sec.id}"><div class="scene-emoji" aria-hidden="true">${sec.emoji}</div><div><p class="scene-kicker">${sec.unit ? `Unit ${sec.unit}` : `Chapter ${si + 1}`}${PAGE_DAY === 2 ? "" : ` · Age ${sec.age}`}</p><h2>${esc(sec.title)}</h2>${PAGE_DAY === 2 && (!sec.story || /\{/.test(sec.story)) ? "" : `<p class="scene-story">${story(sec.story)}</p>`}</div><span class="sec-pts">${pts} pts</span></div>`;
      if (sec.tips) html += `<div class="tips no-print"><p class="tips-head">💡 Warren Buffett's advice for new investors</p><div class="tips-grid">${sec.tips.map(([ic, h, t]) => `<div class="tip-card"><span class="tip-ic" aria-hidden="true">${ic}</span><div><b>${esc(h)}</b><p>${esc(t)}</p></div></div>`).join("")}</div></div>`;
      html += PAGE_DAY === 1 ? qs.filter(isD1Q).map(renderQ).join("") + d1Order().filter((x) => x.kind === "lc" && x.sec === sec.id).map((x) => choiceCard(x.c)).join("")
        : qs.map((q) => renderQ(q) + CHOICES.filter((c) => afterOf(c) === q.id && showChoice(c)).map(choiceCard).join("")).join("");
      html += `</section>`;
    });
    $("exam").innerHTML = html;
    buildSteps();
    observeChapters();
    applyStep(false);
  }
  // ---------- read aloud (text to speech) for any question or life choice ----------
  const canSpeak = () => "speechSynthesis" in window;
  const speakBtn = (target) => (canSpeak() ? `<button type="button" class="speak-btn no-print" data-speak="${target}" aria-label="Read this out loud" title="Read this out loud">🔊</button>` : "");
  // lock in a life choice, then show its result
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-final]");
    if (!b || !S || S.locked) return;
    S.choices = Object.assign({}, S.choices || {});
    S.choices.final = Object.assign({}, S.choices.final || {}, { [b.dataset.final]: true });
    // remember the Retirement Day total right after this choice, so the card can show it
    if (PAGE_DAY === 1) { try {
      S.nwAt = Object.assign({}, S.nwAt || {}, { [b.dataset.final]: Math.round(debtCheck()) });
      // and the emergency fund at the age this choice happens
      const res = lifeResult(), L = res && res.L, c = CHOICES.find((x) => x.id === b.dataset.final);
      if (L && c) { const age = choiceAge(c, L), P = payAt(L, age); S.efAt = Object.assign({}, S.efAt || {}, { [c.id]: Object.assign({ age, ef: Math.round(L.efBal(age)), has: !!L.efM }, P) }); }
    } catch (err) { /* ignore */ } }
    save(); refreshChoices();
    // a choice can add or move later steps (your next car comes 3, 8, or 10 years later): redraw if the steps changed
    if (PAGE_DAY === 1 && d1Order().map((x) => x.id).join() !== STEPS.filter((x) => x.kind !== "day1").map((x) => x.id).join()) render();
    const el = $("lce-" + b.dataset.final); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-speak]"); if (!b || !canSpeak()) return;
    const el = $(b.dataset.speak); if (!el) return;
    const wasMe = b.classList.contains("speaking");
    speechSynthesis.cancel(); document.querySelectorAll(".speaking").forEach((x) => x.classList.remove("speaking"));
    if (wasMe) return;
    const clone = el.cloneNode(true); clone.querySelectorAll(".speak-btn, .fb, script, svg, details:not([open]), select, datalist, [hidden], [aria-hidden=true], .term-def").forEach((x) => x.remove());
    const text = clone.innerText.replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").replace(/−\$\s?([\d,]+(?:\.\d+)?)/g, "negative $1 dollars").replace(/\$\s?([\d,]+(?:\.\d+)?)/g, "$1 dollars").replace(/\$/g, " dollars ").replace(/\/(hour|hr)\b/g, " per hour").replace(/\/year\b/g, " per year").replace(/\s+/g, " ").trim();
    const u = voiceUtter(text);
    u.onend = u.onerror = () => b.classList.remove("speaking");
    b.classList.add("speaking"); speechSynthesis.speak(u);
  });
  if (!canSpeak()) document.querySelectorAll(".speak-btn").forEach((b) => (b.hidden = true)); // start-page buttons are in the HTML
  // ---------- read-aloud voice: the class default is in config.js; a teacher can pick a different one on a computer ----------
  const VOICE_KEY = "qls-voice";
  const voiceSettings = () => { let o = null; try { o = JSON.parse(localStorage.getItem(VOICE_KEY) || "null"); } catch (e) { /* ignore */ } return Object.assign({ names: [], gender: "male", rate: 0.95, pitch: 1 }, CFG.voice || {}, o || {}); };
  const MALE = /\b(male|man|guy|david|mark|alex|daniel|fred|tom|james|george|ryan|andrew|brian|christopher|eric|roger|aaron|arthur|davis|jason|tony|steffan|thomas|oliver|rishi)\b/i;
  const FEMALE = /\b(female|woman|zira|aria|jenny|samantha|victoria|karen|moira|tessa|fiona|susan|hazel|libby|sonia|emma|ava|allison|michelle|serena|kate|nicky|catherine)\b/i;
  function pickVoice(st) {
    const all = canSpeak() ? speechSynthesis.getVoices() : [], en = all.filter((v) => /^en/i.test(v.lang));
    for (const n of [].concat(st.name || [], st.names || [])) { const v = all.find((x) => x.name === n); if (v) return v; }
    const want = st.gender === "female" ? FEMALE : st.gender === "male" ? MALE : null, avoid = st.gender === "female" ? MALE : FEMALE;
    const us = en.filter((v) => /en[-_]US/i.test(v.lang));
    if (want) { const v = us.find((x) => want.test(x.name) && !avoid.test(x.name)) || en.find((x) => want.test(x.name) && !avoid.test(x.name)); if (v) return v; }
    return us.find((v) => v.default) || us[0] || en[0] || null;
  }
  function voiceUtter(text, st) {
    st = st || voiceSettings();
    const u = new SpeechSynthesisUtterance(text);
    if (window.QLSLang && window.QLSLang.es) { const es = (canSpeak() ? speechSynthesis.getVoices() : []).filter((x) => /^es/i.test(x.lang)); const v2 = es.find((x) => /es[-_](US|MX)/i.test(x.lang)) || es[0]; if (v2) u.voice = v2; u.lang = v2 ? v2.lang : "es-US"; }
    else { const v = pickVoice(st); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US"; }
    u.rate = Number(st.rate) || 0.95; u.pitch = Number(st.pitch) || 1;
    return u;
  }
  if (canSpeak()) speechSynthesis.getVoices(); // starts loading the device's voices
  // teacher panel: test voices on this computer and save one for it
  function fillVoicePanel() {
    const st = voiceSettings(), cur = pickVoice(st), all = canSpeak() ? speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)) : [];
    $("voiceSel").innerHTML = all.length ? all.map((v) => `<option value="${esc(v.name)}"${cur && cur.name === v.name ? " selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("") : `<option value="">No voices found on this computer</option>`;
    $("voiceRate").value = st.rate; $("voicePitch").value = st.pitch;
    $("voiceRateOut").textContent = Number(st.rate).toFixed(2); $("voicePitchOut").textContent = Number(st.pitch).toFixed(2);
    $("voiceNow").textContent = cur ? `Students on this computer hear: ${cur.name}.` : "This computer has no read-aloud voices.";
  }
  if (canSpeak() && "onvoiceschanged" in speechSynthesis) speechSynthesis.addEventListener("voiceschanged", () => { if (!$("voiceFields").hidden) fillVoicePanel(); });
  const panelSt = () => ({ name: $("voiceSel").value, names: [], gender: voiceSettings().gender, rate: Number($("voiceRate").value), pitch: Number($("voicePitch").value) });
  $("voiceUnlock").addEventListener("click", async () => {
    const code = $("voicePin").value.trim(); $("voicePin").value = "";
    const ok = (await codeOK(code, "qls-reset:", CFG.resetPinHash)) || (await codeOK(code, "qls-acc:", CFG.accPinHash));
    $("voiceMsg").textContent = ok ? "" : "That code isn't right.";
    $("voiceFields").hidden = !ok; if (ok) fillVoicePanel();
  });
  $("voicePin").addEventListener("keydown", (e) => { if (e.key === "Enter") $("voiceUnlock").click(); });
  ["voiceRate", "voicePitch"].forEach((id) => $(id).addEventListener("input", () => ($(id + "Out").textContent = Number($(id).value).toFixed(2))));
  $("voiceTest").addEventListener("click", () => { if (!canSpeak()) return; speechSynthesis.cancel(); speechSynthesis.speak(voiceUtter("Hi, this is Mr. Stern. Your goal is to retire a multimillionaire, so let's work through this question together.", panelSt())); });
  $("voiceSave").addEventListener("click", () => { const s = panelSt(); try { localStorage.setItem(VOICE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ } fillVoicePanel(); $("voiceMsg").textContent = `Saved for this computer: ${s.name}, speed ${s.rate.toFixed(2)}, pitch ${s.pitch.toFixed(2)}.`; });
  $("voiceReset").addEventListener("click", () => { try { localStorage.removeItem(VOICE_KEY); } catch (e) { /* ignore */ } fillVoicePanel(); $("voiceMsg").textContent = "This computer now uses the class default voice."; });
  // ---------- life choices (choose your own adventure; never graded) ----------
  const CHOICES = window.EXAM_CHOICES || [];
  // the union choice only shows for careers where both union and non-union employers hire
  const ilTeacher = () => careerOf().id === "teach" && stateCode(cityOf()) === "IL";
  const showChoice = (c) => (!c.checkAge || (c.checkAge > (window.EXAM_FINANCE(careerOf()).startAge || 18) + 1 && c.checkAge < retireAge())) && (!c.union || !!unionGroup(careerOf())) && (!c.teacher || !!penKind()) && (!c.carRep || carRepl(c.carWho).some((r) => r.n === c.carRep)) && (!c.degree || !!degGroup()) && (!c.resident || isMedPath()) && !(c.id === "lc_raise" && degGroup() === "teach") && !((c.id === "lc_car" || c.id === "lc_carfix") && carPick().never);
  // vacations picked in setup aren't a Day 1 step (older saves still get the vacation life choice)
  const d1Card = (c) => showChoice(c) && !(c.setup && S && S.vacSetup);
  // some cards change their options with the student's life (divorce only if married, and so on)
  const optsOf = (c, L) => (c.optionsFor && L ? c.optionsFor(L) || c.options : c.options);
  const RAISE = 0.03; // yearly raise, about the rate of inflation (CPI)
  // live numbers from data.js (updated monthly); K = inflation since the exam was written, applied to fixed dollar amounts
  const DATA = window.EXAM_DATA || {}, K = Number(DATA.cpiFactor) > 0 ? Number(DATA.cpiFactor) : 1;
  // monthly HOA fee today: Chicago condos average about $375 (Redfin) and $300 to $400 is typical; townhomes have fewer shared costs
  const HOA_FEE = { condo: 350, town: 250, house: 0 };
  const MORT = { 30: (DATA.mortgage && DATA.mortgage.rate30) || 7.21, 15: (DATA.mortgage && DATA.mortgage.rate15) || 6.5 };
  const CARPAY = { new: (DATA.cars && DATA.cars.newPay) || 765, used: (DATA.cars && DATA.cars.usedPay) || 542, lease: (DATA.cars && DATA.cars.leasePay) || 617 };
  const cityData = (name) => (DATA.homes && DATA.homes.cities && DATA.homes.cities[name]) || {};
  const monthName = (s) => { const m = /^(\d{4})-(\d{2})/.exec(s || ""); return m ? `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][+m[2] - 1]} ${m[1]}` : s || ""; };
  // raising a child: about $303,418 over 18 years, about $16,900 a year (LendingTree, 2026), including child care. Child care
  // is counted on its own below (ages 0–4, only when no parent stays home), so the rest is spread over 18 years:
  // $16,900 − 5 years of child care ÷ 18 ≈ $13,240 a year. Adjusted for the city's prices; it all comes out of investing.
  const KID_COST = (16900 - 13184 * 5 / 18) / 12 * K; // per child, per month (today's dollars, national)
  const kidCost = () => KID_COST * ((cityOf().goods || 100) / 100);
  // how parents pay for kids: share of the budget's wants they give up first (the rest comes out of investing)
  const KID_PAY = { invest: 0, half: 0.5, wants: 1 };
  // vacation frequency: once every N years (0 = never)
  const VAC_FREQ = [[0.5, "Every 6 months"], [1, "Every 12 months"], [2, "Every 2 years"], [3, "Every 3 years"], [4, "Every 4 years"], [5, "Every 5 years"], [6, "Every 6 years"], [7, "Every 7 years"], [8, "Every 8 years"], [9, "Every 9 years"], [10, "Every 10 years"], [0, "Never"]];
  const KID_PAY_OPTS = [["wants", "Cut our wants first (eating out, trips, fun), then invest less if that's not enough."], ["half", "Cut our wants in half, and invest less for the rest."], ["invest", "Keep our wants. Invest less instead."]];
  // child care for ages 0–4: the average price of full-time center care in the student's state (Child Care Aware 2024,
  // infant, toddler, and 4-year-old averaged); the 2025 national average ($13,184 a year), adjusted for prices, if missing
  const careCost = () => (cityOf().care || ((window.EXAM_RETIRE || {}).care || 13184) * ((cityOf().goods || 100) / 100)) / 12 * K;
  // a stable number 0–1 for this student (from their ID), for chance events like divorce
  const luck = (salt) => { let h = 2166136261; for (const ch of String((S && (S.sid || S.seed)) || "") + salt) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
  // (9) losing your job: each year from your first job until 50, the chance is your career's unemployment rate (BLS 2025)
  // going back to school mid-career: teachers move up a pay lane, registered nurses become nurse practitioners, and
  // IT help desk workers finish a bachelor's and become systems administrators (EXAM_DEGREES in questions.js)
  function degGroup(c) {
    c = c || careerOf(); if (!c) return null;
    if (isTeacher(c)) return "teach";
    const t = `${c.title || ""} ${c.oohName || ""} ${(c.ooh && c.ooh.name) || ""}`;
    if (/\bnurs/i.test(t) && !/practitioner|assistant|aide|anesthet|midwi|practical|vocational|\bLPN\b|\bCNA\b/i.test(t)) return "nurse";
    if (c.id === "it" || /help desk|user support|computer support|tech(nical)? support/i.test(t)) return "it";
    return null;
  }
  // doctors (the medical school path) train as residents for 3 years before their first doctor paycheck
  const isMedPath = (c) => { c = c || careerOf(); return !!c && c.path === "med"; };
  function degPlan() {
    const c = careerOf(), g = degGroup(c), D = g && (window.EXAM_DEGREES || {})[g]; if (!D) return null;
    const st = window.EXAM_FINANCE(c).startAge || 18, key = (S && S.choices && S.choices.lc_degree) || "no";
    const opt = D.options.find((o) => o.key === key) || D.options[0];
    return { g, D, age: Math.min(retireAge() - 6, st + D.at), opt };
  }
  // your pay compared with no extra degree, at a given age (for your pension and Social Security)
  function degMult(age) {
    const d = degPlan(); if (!d || !d.opt.phases.length) return 1;
    let m = 1; d.opt.phases.forEach((p) => { if (age >= d.age + p.to) m = p.mult; }); return m;
  }
  function layoffPlan() {
    if (!careerOf()) return { u: 4.3, group: "all", hit: false, age: 40, odds: 0, end: 50 };
    const c = careerOf(), txt = `${c.title || ""} ${c.oohName || ""} ${c.startAs || ""}`, U = window.EXAM_UNEMP || [];
    const hit = U.find((x) => x[0].test(txt)), u = hit ? hit[1] : (window.EXAM_UNEMP_ALL || 4.3), group = hit ? hit[2] : "all";
    const st = (window.EXAM_FINANCE(c).startAge || 18), R = retireAge(), end = Math.min(50, R - 2);
    let age = null; for (let y = st + 1; y < end; y++) if (luck("lay" + y) < u / 100) { age = y; break; }
    const yrs = Math.max(0, end - st - 1);
    return { u, group, hit: age != null, age: age != null ? age : 40, odds: 1 - Math.pow(1 - u / 100, yrs), end };
  }
  // (10) the surprise bill comes at a random age, 2 to 8 years after your loans are paid off
  const billAge = () => (careerOf() ? window.EXAM_FINANCE(careerOf()).startAge || 18 : 18) + 12 + Math.floor(luck("billAge") * 7);
  // college per year at an in-state public 4-year university, today's prices (College Board 2026-27 tuition and fees; 2025-26 housing and food)
  const COLLEGE = { full: 26000 * K, tuition: 12300 * K, loans: 0 };
  const k$ = (x) => money(Math.round(x * K / 100) * 100).replace(/\.00$/, "");
  const COLLEGE_OPTS = [
    ["full", `Pay for all of it: 4 years of tuition, fees, housing, and food at an in-state public university (about ${k$(26000)} a year in today's prices).`, "Your kids start adult life debt-free and can start investing right away. The money you save for them doesn't grow for your retirement."],
    ["tuition", `Pay for tuition and fees only (about ${k$(12300)} a year in today's prices). My kids cover housing and food with work, grants, or smaller loans.`, "A middle path: your kids graduate with less debt, and you keep more for retirement."],
    ["loans", "Nothing. My kids take out student loans and pay for college themselves.", "Your retirement keeps growing, but your kids start adult life in debt and must pay it off before they can invest, just like you did."],
  ];
  // a spouse's debts: the national averages (federal student loans, USAFacts June 2026; credit card balance, TransUnion Q2 2026;
  // card APR, Federal Reserve G.19 Q3 2026; this year's undergraduate federal loan rate)
  const SPOUSE_DEBT = { loan: 40800, loanRate: 0.0653, card: 6610, cardRate: 0.2236 };
  // married couples share rent, utilities, internet, and groceries: a two-person household costs about $47,483 a year and a
  // single-person household about $29,880 (CNBC), so each spouse's living costs are about 20% lower (23,742 ÷ 29,880 = 0.795)
  const MARRIED_COST = 0.795;
  const WED_LOAN_APR = 0.12, WED_SAVE_APY = 0.04; // personal loan rate (2026 average, about 12%) and a high-yield savings account (about 4%)
  // what the side hustle money does: part pays for living expenses and fun; the rest pays off student loans first, then gets invested
  const HUSTLE_SAVE = 0.10; // while in school, 10% goes to paying off debt; 90% pays for living expenses and fun
  const HUSTLE_SAVE_OPTS = [10, 20, 50, 75, 100]; // after school, the student picks the share for loans (then investing)
  function hustleNote(L) {
    const H = L.hustle, ageTxt = (a) => { const y = Math.floor(a + 1e-9), m = Math.round((a - y) * 12); return m ? `${y} and ${m} month${m === 1 ? "" : "s"}` : String(y); };
    if (!H.opt) return "";
    const sooner = L.paid - H.freeAge, endAge = L.start + H.yrs, ageT = (a) => { const y = Math.floor(a + 1e-9), m = Math.round((a - y) * 12); return m ? `${y} and ${m} month${m === 1 ? "" : "s"}` : String(y); };
    const pct = (x) => Math.round(x * 100) + "%", inSchool = false, working = endAge > L.start; // the side hustle starts with your career
    let t = H.cover > 0.5 ? `About ${L.m(H.cover)} a month of it pays the bills your budget couldn't cover, so that part isn't saved. ` : "";
    t += inSchool ? `While you're in school, ${pct(1 - HUSTLE_SAVE)} (about ${L.m(H.monthly * (1 - HUSTLE_SAVE))} a month) pays for living expenses and fun, and ${pct(HUSTLE_SAVE)} (about ${L.m(H.monthly * HUSTLE_SAVE)} a month) is saved for your student loans. ` : "";
    if (working) t += `${inSchool ? "Once you're working" : "Each month"}, ${pct(H.save)} of ${H.cover > 0.5 ? "the rest" : "it"} (about ${L.m((H.monthly - (H.cover || 0)) * H.save)} a month) goes to your loans (then investing, once they're paid off)${H.save < 1 ? ` and ${pct(1 - H.save)} pays for living expenses and fun` : ""}. `;
    t += `In all, about ${L.m(H.toDebt)} goes to extra loan payments. `;
    t += sooner > 0.01 ? `You're debt-free at <strong>${ageTxt(H.freeAge)}</strong> instead of ${ageT(L.paid)}, so you invest your full 20%${L.E > 0 ? " plus your employer's match" : ""} ${sooner >= 1 ? `${Math.round(sooner * 10) / 10} years` : `${Math.round(sooner * 12)} months`} sooner.` : `Your side hustle ends before it can pay off your loans early.`;
    if (endAge > H.freeAge && sooner > 0.01) t += ` After your loans are paid off, your side hustle money is invested until you stop at age ${endAge}.`;
    return t;
  }
  // side hustle ideas: one that fits the student's career, plus ones anyone can do (pay per hour after expenses, today's dollars)
  function hustleOpts(c) {
    // side jobs that fit the student's career, plus ones anyone can do. Pay is per hour after expenses like gas or
    // supplies, in today's dollars (rough national estimates; it grows with prices like the rest of the exam).
    const t = `${c.title || ""} ${c.oohName || ""}`, out = [], add = (key, name, label, rate) => out.push({ key, name, label, rate: Math.round(rate * K) });
    if (/\belectric/i.test(t)) add("trade", "Electrical side jobs", "Do small electrical jobs for neighbors on weekends, like installing lights and outlets", 45);
    else if (/hvac|heating|refrigerat/i.test(t)) add("trade", "HVAC side jobs", "Service furnaces and air conditioners for neighbors on weekends", 45);
    else if (/carpent|construct|roof|mason|plumb|weld|mechanic/i.test(t) || c.path === "apprentice") add("trade", "Handyman side jobs", "Do handyman and repair jobs on weekends", 40);
    if (/\bteach|educat/i.test(t) && !/aide|assistant/i.test(t)) { add("coach", "Coaching or sponsoring a club", "Coach a school sport or sponsor a club (paid as a stipend, about $3,000 to $5,000 a year)", 25); add("tutor", "Private tutoring", "Tutor students privately in my subject", 45); }
    if (/police|sheriff|trooper|law enforcement/i.test(t)) add("security", "Off-duty security details", "Work off-duty security details at events, stores, and construction sites", 50);
    else if (/fire|emt|paramedic/i.test(t)) add("security", "Event EMT shifts", "Work as an EMT at concerts and sporting events", 30);
    else if (/security/i.test(t)) add("security", "Private security shifts", "Work private security shifts at events", 25);
    if (/physician|doctor|surgeon/i.test(t) || c.path === "med") add("moonlight", "Moonlighting shifts", "Work extra urgent care or hospital shifts (moonlighting)", 120);
    else if (/\bnurs/i.test(t)) add("perdiem", "Extra nursing shifts", "Pick up an extra shift at my hospital (paid overtime, about time and a half)", 60);
    else if (/medic|health|dental|pharm|patient|hospital|cna|phleb/i.test(t)) add("shifts", "Extra health care shifts", "Pick up extra shifts through a health care staffing app", 22);
    if (/\bit\b|computer|help desk|software|program|developer|web|cyber|tech support|network/i.test(t)) { add("itbiz", "Freelance IT support", "Do IT support for small businesses as a freelancer", 45); add("techfix", "Computer repair", "Fix computers and set up home Wi-Fi for neighbors", 35); }
    if (/cosmet|hair|barber|nail|stylist|beauty|makeup|salon/i.test(t)) { add("wedding", "Wedding and prom hair", "Do hair and makeup for weddings and proms", 45); add("clients", "Private clients", "Take my own clients at home", 35); }
    if (/retail|sales|store|business|manag|market/i.test(t)) { add("retailshift", "Weekend store shifts", "Work weekend shifts at another store", 18); add("resell", "Online reselling", "Buy and resell clothes and sneakers online", 18); }
    if (!out.some((o) => o.key === "tutor")) add("tutoronline", "Online tutoring", "Tutor kids in math or reading online", 25);
    add("drive", "Food delivery driving", "Deliver food for DoorDash or Uber Eats", 15);
    add("pets", "Dog walking and pet sitting", "Walk dogs and pet-sit on apps like Rover", 18);
    return out;
  }
  // a side hustle picked to cover a short budget: what you keep a month after taxes (today's dollars)
  const hustleKeepEst = () => { const ci = cityOf().inc == null ? 0.0495 : cityOf().inc; return 1 - (0.153 * 0.9235 + 0.12 + ci); };
  const hustlePick = () => { const ch = (S && S.choices) || {}, c = careerOf(); if (!c || PAGE_DAY !== 1) return null; const o = hustleOpts(c).find((x) => x.key === ch.hustle); if (!o) return null;
    const hrs = [5, 10, 15, 20].includes(Number(ch.hustleHrs)) ? Number(ch.hustleHrs) : 10; return { o, hrs, mo: o.rate * hrs * 52 / 12 * hustleKeepEst() }; };
  function lifePlan(rate) {
    const fq = Q.find((q) => q.finale); if (!fq) return null;
    const f = fq.finale, F = window.EXAM_FINANCE(careerOf()), R = retireAge();
    const i = rate / 12, ann = (y) => (y > 0 ? (Math.pow(1 + i, 12 * y) - 1) / i : 0), grow = (y) => Math.pow(1 + i, 12 * Math.max(0, y));
    const stream = (amt, a, b) => { a = Math.max(a, 0); b = Math.min(b, R); return b > a ? amt * ann(b - a) * grow(R - b) : 0; };
    const E = f.E != null ? f.E : f.match;
    // pay (and what you invest) goes up RAISE each year after you start working; ref = age when amt is the amount
    const up = (age, ref) => Math.pow(1 + RAISE, Math.max(0, Math.floor(age - ref)));
    // pay (and what you save from it) grows with cost-of-living raises plus raises from experience
    const CAR0 = careerOf(), RR = raiseRate(CAR0), payUp = (age) => Math.pow(1 + RR, Math.max(0, Math.floor(age - f.start))) * careerMult(CAR0, Math.floor(age - f.start));
    const gsum = (fn, a, b) => { let t = 0; for (let k = Math.round(a * 12), e = Math.round(Math.min(b, R) * 12); k < e; k++) { const age = k / 12; t += fn(age) * Math.pow(1 + i, (R * 12 - k - 1)); } return t; };
    const L = { S: f.S, P: f.P, E, M: f.S + E, start: f.start, free: f.free, R, i, ann, grow, stream, up, payUp, gsum, m: (x) => money(Math.round(x)).replace(/\.00$/, ""),
      raise: Math.max(100, Math.round(F.takeHome * 0.08 / 10) * 10), raiseAge: f.start + 5 };
    L.style = styleOf();
    // car cycles from the age your loans are paid off until retirement (2026 U.S. average payments, rising 3% a year)
    const CAR = { used: { pay: CARPAY.used, years: 5, cycle: 8 }, new: { pay: CARPAY.new, years: 6, cycle: 10 }, lease: { pay: CARPAY.lease, years: 3, cycle: 3 } };
    L.carPay = CARPAY; L.K = K; L.mort = MORT; L.data = DATA; L.monthName = monthName;
    // every car: you get a new one every "cycle" years, and car prices rise 3% a year, so each car costs more than the
    // last. The payment is set when you get the car and stays the same until it's paid off. Every payment comes out
    // of what you invest (your budget's transportation line covers gas and upkeep, not a car payment).
    // your first car comes at the age you picked in setup (older saves: the age your loans are paid off). Before it, your
    // budget pays for transit, rideshares, and renters insurance; from then on gas, upkeep, and car insurance cost more, and
    // that difference (rising 3% a year) comes out of what you invest, like the car payment.
    const CP = carPick(), CS = CP.never ? R : CP.age != null ? Math.min(CP.age, R) : f.free;
    L.carStart = CS; L.carNever = !!CP.never;
    { const BR = window.EXAM_BUDGET_RULES || {}, gF = (cityOf().goods || 107.3) / (chiOf().goods || 107.3);
      L.carRun = noCarAtStart() && !CP.never ? Math.max(0, ((BR.transport || 220) + (BR.insurance || 130) - (BR.noCarTransport || 125)) * K * gF) : 0; }
    L.carRunAt = (age) => L.carRun * up(age, 18);
    const carBuyAge = (k, age) => { const c = CAR[k]; return CS + Math.floor((age - CS) / c.cycle + 1e-9) * c.cycle; };
    // the car the student picks (EXAM_CARS), paid with an auto loan or cash; a lease is always monthly. Older saves with no
    // car picked keep the average payments (CARPAY).
    const CARS = window.EXAM_CARS || { list: [], rates: {} }, CL = CARS.list || [], CR8 = CARS.rates || {};
    const chc = (S && S.choices) || {}, mIx = chc.carModel != null && chc.carModel !== "" && CL[Number(chc.carModel)] ? Number(chc.carModel) : null;
    // (6) your credit score sets your auto loan rate (Experian averages by credit tier); before you pick, the overall average
    const CRc = (window.EXAM_CREDIT || {})[chc.lc_cards] || null;
    const APRn = CRc ? CRc.autoNew : CR8.newAPR || 6.36, APRu = CRc ? CRc.autoUsed : CR8.usedAPR || 11.16;
    L.carAPR = { new: APRn, used: APRu, credit: CRc };
    L.bonus = window.EXAM_BONUS(careerOf() || {}, f.start);
    L.pub = isPublic(careerOf() || {}); L.carModels = CL; L.carModelIx = mIx; L.carFin = Number(chc.carFin) === 2 ? "cash" : Number(chc.carFin) === 1 ? "loan" : null; L.carRates = CR8;
    // the household at an age (you, your spouse, kids under 18): your car has to seat everyone
    L.famAt = (age) => 1 + (married && age >= mAge && !(L.divorced && age >= L.divAge) ? 1 : 0) + kAges.filter((b) => age >= b && age - b < 18).length;
    // if your family outgrows the car you picked, your next car is the cheapest one on the list that seats everyone
    L.carFit = (ix, age) => { const need = L.famAt(age); if (!CL[ix] || CL[ix].seats >= need) return ix; const ok = CL.map((m, j) => [m, j]).filter(([m]) => m.seats >= need).sort((a, b) => a[0].price - b[0].price); return ok.length ? ok[0][1] : CL.reduce((b, m, j) => (m.seats > CL[b].seats ? j : b), 0); };
    // a car keeps (1 - dep5) of its value every 5 years, so a 3-year-old car costs (1 - dep5)^0.6 of the new price
    const keep = (ix, yrs) => Math.pow(1 - CL[ix].dep5, yrs / 5);
    L.carPrice = (ix, k, age) => CL[ix].price * (k === "used" ? keep(ix, 3) : 1) * K * up(age, 18); // the price when you buy it (3% a year)
    const amort = (P, apr, n) => { const r = apr / 1200; return r ? (P * r) / (1 - Math.pow(1 + r, -n)) : P / n; };
    L.carLease = (ix, age) => { const P = L.carPrice(ix, "new", age), res = P * keep(ix, 3); return (P - res) / 36 + (P + res) * (APRn / 2400); };
    // the loan length is the student's choice: 4, 5 or 6 years (48, 60 or 72 months); not picked yet = 6 years new, 5 used
    L.termOf = (v, k) => ([48, 60, 72].includes(Number(v)) ? Number(v) : k === "new" ? CR8.newMonths || 72 : CR8.usedMonths || 60);
    L.carLoan = (ix, k, age, P, mos) => amort(P != null ? P : L.carPrice(ix, k, age), k === "new" ? APRn : APRu, L.termOf(mos, k));
    // when you replace a car you own, you trade in the old one: what it's worth lowers what you pay for the next car
    const netPrice = (k, b, fit, first) => { const ix = fit ? L.carFit(mIx, b) : mIx, P = L.carPrice(ix, k, b), cyc = CAR[k].cycle;
      if (first) return { ix, P, net: P, trade: 0 };
      const pIx = fit ? L.carFit(mIx, b - cyc) : mIx, trade = L.carPrice(pIx, k, b) * keep(pIx, cyc);
      return { ix, P, trade, net: Math.max(0, P - trade) }; };
    // what you pay in a month at an age for a car bought at buyAge: a lease or loan payment, or the whole price in cash
    const payFor = (k, age, b, fit, first) => {
      if (mIx == null || !CL.length) { const c = CAR[k], y = age - b; return y < c.years ? c.pay * up(b, 18) : 0; }
      const mo = Math.round((age - b) * 12);
      if (k === "lease") return L.carLease(fit ? L.carFit(mIx, b) : mIx, b);
      const N = netPrice(k, b, fit, first);
      // you have no savings yet when you start work, so a first car then is always an auto loan; later cars can be cash
      if (L.carFin === "cash" && !(first && carAtStart() && b <= CS + 1e-9)) return mo === 0 ? N.net : 0;
      return mo < L.termOf(chc.carTerm, k) ? L.carLoan(N.ix, k, b, N.net, chc.carTerm) : 0; };
    const carPay = (k, age) => { const b = carBuyAge(k, age); return payFor(k, age, b, true, b <= CS + 1e-9); };
    L.carPayAt = (k, age) => (mIx == null || !CL.length ? CAR[k].pay * up(age, 18) : k === "lease" ? L.carLease(L.carFit(mIx, age), age) : L.carLoan(L.carFit(mIx, age), k, age, null, chc.carTerm));
    // the option text for the car you picked
    L.carDesc = (k) => {
      const years = { new: 10, used: 8 }[k];
      if (mIx == null && CL.length && !(chc.final && chc.final.lc_car)) return k === "lease" ? "Lease a new car and get a new one every 3 years (pick your car above to see what it costs)." : k === "new" ? "Buy a new car every 10 years (pick your car above to see what it costs)." : "Buy a 3-year-old used car every 8 years (pick your car above to see what it costs).";
      if (mIx == null || !CL.length) return k === "lease" ? `Lease a new car every 3 years (about ${L.m(L.carPayAt("lease", L.carStart))} a month to start, and the payments never end).` : k === "new" ? `Buy a new car every 10 years (about ${L.m(L.carPayAt("new", L.carStart))} a month for 6 years on the first one).` : `Buy a reliable used car every 8 years (about ${L.m(L.carPayAt("used", L.carStart))} a month for 5 years on the first one).`;
      const ix = L.carFit(mIx, L.carStart), m = CL[ix], a = L.carStart, swap = ix !== mIx ? ` (a ${CL[mIx].name} won't fit your family)` : "";
      if (k === "lease") return `Lease a new ${m.name}${swap} for 3 years: about ${L.m(L.carLease(ix, a))} a month. When the lease ends, you'll choose your next car. (You can't pay cash for a lease.)`;
      const loanTxt = `a ${L.termOf(chc.carTerm, k) / 12}-year auto loan at ${k === "new" ? APRn : APRu}% (${L.m(L.carLoan(ix, k, a, null, chc.carTerm))} a month)`;
      const price = L.carPrice(ix, k, a), how = L.carFin === "cash" && carAtStart() ? `${L.m(price)} with ${loanTxt}, since you have no savings yet when you start work` : L.carFin === "cash" ? `pay the whole ${L.m(price)} in cash` : L.carFin === "loan" ? (() => { const dn = !carAtStart() && Number(chc.carDown) > 0 ? Math.min(price, Number(chc.carDown)) : 0, ln = price - dn, p = L.carLoan(ix, k, a, ln, chc.carTerm); return `${L.m(price)}${dn > 0 ? `: ${L.m(dn)} down from your big-purchase savings, then` : " with"} a ${L.termOf(chc.carTerm, k) / 12}-year auto loan at ${k === "new" ? APRn : APRu}% (${L.m(p)} a month, ${L.m(p * L.termOf(chc.carTerm, k) - ln)} in interest)`; })() : `${L.m(price)} (choose cash or a loan above)`;
      return `Buy a ${k === "used" ? "3-year-old used" : "new"} ${m.name}${swap} and keep it ${years} years: ${how}. Then you'll choose your next car, and trading in this one lowers its price.`;
    };
    // once you're married, your spouse needs a car too (the same plan as yours, starting at the wedding), and you share
    // the cost of both cars: your half
    const spCarPay = (k, age, m) => { const b = m + Math.floor((age - m) / CAR[k].cycle + 1e-9) * CAR[k].cycle; return payFor(k, age, b, false, b <= m + 1e-9); }; // your spouse's car: the one you picked
    // (5) car insurance: the budget's insurance line is for a typical car and a driver in their 30s. Younger drivers pay
    // more and older drivers less (Experian 2026 averages by age), and some cars cost more to insure than others
    // (ins: compared with a Honda CR-V; a typical car is about 1.21). The difference comes out of what you invest.
    const INS = window.EXAM_CAR_INS || { age: [] }, BRi = window.EXAM_BUDGET_RULES || {};
    L.insAgeF = (age) => { const r = (INS.age || []).find(([a, b]) => age >= a && age < b); return r ? r[2] : 1; };
    L.insCarF = (ix) => (CL[ix] && CL[ix].ins ? CL[ix].ins / 1.21 : 1);
    L.insBase = (BRi.insurance || 130) * K * ((cityOf().goods || 107.3) / (chiOf().goods || 107.3));
    L.insAt = (age, ix) => L.insBase * up(age, 18) * L.insAgeF(age) * L.insCarF(ix != null ? ix : mIx == null ? -1 : L.carFit(mIx, age)); // car insurance a month at an age
    L.insExtra = (age) => L.insAt(age) - L.insBase * up(age, 18); // more (or less) than the budget's insurance line
    // a first car when you start work: its payment (loan or lease) is a line in your budget. The budget's line keeps
    // going (rising 3% a year like the rest of your budget), so only what your cars cost beyond it comes out of investing.
    { const k0 = chc.lc_car, ok = carAtStart() && mIx != null && ["new", "used", "lease"].includes(k0) && (k0 === "lease" || !!L.carFin); // the first car is always a loan (no savings yet)
      const ix0 = ok ? mIx : null; // at the age you start work, it's just you, so any car fits
      L.carPay0 = ok ? (k0 === "lease" ? L.carLease(ix0, CS) : L.carLoan(ix0, k0, CS, null, chc.carTerm)) : 0;
      L.carAtStart = carAtStart();
      L.carPay0Name = ok ? `${k0 === "lease" ? "leased" : k0 === "used" ? "used" : "new"} ${CL[ix0].name}` : ""; }
    { const bqc = Q.find((q) => q.type === "budget"), P0 = (bqc && bqc.carPay) || 0;
      L.carCover = P0 > 0 ? gsum((age) => P0 * Math.pow(1 + RAISE, Math.max(0, Math.floor(age - f.start))), CS, R) : 0; }
    const oldCarCost = (k) => gsum((age) => (age >= CS ? carPay(k, age) : 0) * wedShare(age), CS, R)
      + (L.carRun ? gsum((age) => L.carRunAt(age), CS, R) : 0) + (CP.never ? 0 : gsum((age) => L.insExtra(age), CS, R)) - L.carCover;
    // once you're married, you and your spouse split the cost of both cars: you pay half (until a divorce)
    const wedShare = (age) => { const Fm = L.fam || {}; return Fm.married && age >= Fm.mAge && !(L.divorced && age >= L.divAge) ? 0.5 : 1; };
    // your cars (who "me"), one after another: the first car (the car card), then each time your lease ends or your car
    // gets old (10 years for a new car, 8 for a used one) you choose again (lc_car2, lc_car3, ...). Your spouse's cars
    // (who "sp") work the same way, starting at the wedding (lc_spcar, lc_spcar2, ...). A card you haven't answered yet,
    // and everything after the last card, repeats the last choice.
    //   cut: use only the cards before card number "cut"; over: try a different answer on card over.n
    const numOr = (v, d) => (v == null || v === "" || !CL[Number(v)] ? d : Number(v));
    const finOf = (v, d) => (Number(v) === 2 ? "cash" : Number(v) === 1 ? "loan" : d);
    const W8 = CAR_WHO;
    const chainOf = (who) => {
      if (who === "me") return { b: CS, end: R, k0: chc.lc_car, ix0: mIx, fin0: L.carFin, mos0: chc.carTerm, down0: chc.carDown };
      const Fm = L.fam || {}; if (!Fm.married) return null; const end = L.divorced ? L.divAge : R; if (Fm.mAge >= end) return null;
      return { b: Fm.mAge, end, k0: chc.lc_spcar, ix0: numOr(chc.spModel, mIx == null ? 0 : mIx), fin0: finOf(chc.spFin, null), mos0: chc.spTerm, down0: chc.spDown };
    };
    L.carSegs = (who, k0, cut, over) => {
      const W = W8[who], st = chainOf(who); if (!st || (cut != null && cut <= 1)) return [];
      let first;
      if (over && over.n === 1) first = { b: st.b, k: over.k, ix: numOr(over.ix, st.ix0), fin: over.fin || st.fin0, mos: over.mos, down: st.down0, n: 1 };
      else { const kk = k0 != null ? k0 : st.k0; if (!CAR[kk] && kk !== "share") return []; first = { b: st.b, k: kk, ix: st.ix0, fin: st.fin0, mos: st.mos0, down: st.down0, n: 1 }; }
      const out = [first]; if (first.k === "share" || (over && over.n === 1)) return out;
      let a = st.b, prev = first;
      for (let n = 2; n <= CAR_NREP + 1; n++) {
        a += CAR[prev.k].cycle; if (a > st.end - 1 + 1e-9 || (cut != null && n >= cut)) break;
        let sg;
        if (over && over.n === n) sg = { b: a, k: over.k, ix: numOr(over.ix, prev.ix), fin: over.fin || prev.fin, mos: over.mos, down: chc[W.down(n)], n };
        else { const kk = chc[W.id(n)]; if (!CAR[kk] && kk !== "share") break; sg = { b: a, k: kk, ix: numOr(chc[W.model(n)], prev.ix), fin: finOf(chc[W.fin(n)], prev.fin), mos: chc[W.term(n)], down: chc[W.down(n)], n }; }
        out.push(sg); prev = sg; if (sg.k === "share" || (over && over.n === n)) break;
      }
      return out;
    };
    // every car: the last plan repeats until the chain ends; a car you own is traded in when you replace it
    L.carBuys = (segs, who) => {
      const buys = [], st = chainOf(who || "me"), stop = st ? st.end : R;
      segs.forEach((sg, j) => { const end = j + 1 < segs.length ? segs[j + 1].b : stop;
        if (sg.k === "share") { const pv = buys[buys.length - 1]; if (pv && pv.k !== "lease") buys.push({ b: sg.b, k: "share", ix: pv.ix, P: 0, trade: 0, net: 0, sale: L.carPrice(pv.ix, pv.k, sg.b) * keep(pv.ix, sg.b - pv.b), n: sg.n }); return; }
        const cyc = CAR[sg.k].cycle;
        for (let b = sg.b; b < end - 1e-9; b += cyc) {
          const pv = buys[buys.length - 1], ix = who === "sp" ? sg.ix : L.carFit(sg.ix, b), P = L.carPrice(ix, sg.k, b);
          const trade = pv && pv.k !== "lease" && pv.k !== "share" ? L.carPrice(pv.ix, pv.k, b) * keep(pv.ix, b - pv.b) : 0;
          buys.push({ b, k: sg.k, ix, fin: sg.fin, mos: L.termOf(sg.mos, sg.k), dAmt: b <= sg.b + 1e-9 && Number(sg.down) > 0 ? Number(sg.down) : 0, P, trade, net: Math.max(0, P - trade), sale: sg.k === "lease" ? trade : 0, first: !pv, n: sg.n }); } });
      buys.forEach((x, j) => { x.end = j + 1 < buys.length ? buys[j + 1].b : stop;
        // you have no savings yet when you start work, so a first car then is always an auto loan; later cars can be cash
        x.loan = x.k !== "lease" && x.k !== "share" && !(x.fin === "cash" && !(who !== "sp" && x.first && carAtStart() && x.b <= CS + 1e-9));
        // a down payment comes from your big-purchase savings (never your emergency fund), so you borrow less
        x.down = x.loan && !(who !== "sp" && x.first && carAtStart() && x.b <= CS + 1e-9) ? Math.min(x.net, x.dAmt) : 0;
        x.pay = x.k === "share" ? 0 : x.k === "lease" ? L.carLease(x.ix, x.b) : x.loan ? L.carLoan(x.ix, x.k, x.b, x.net - x.down, x.mos) : 0; });
      return buys;
    };
    const buyPay = (x, age) => { if (age < x.b - 1e-9) return 0; const mo = Math.round((age - x.b) * 12);
      if (x.k === "share") return mo === 0 ? -x.sale : 0; // sharing one car: sell your spouse's car
      if (x.k === "lease") return (age < x.end - 1e-9 ? x.pay : 0) - (mo === 0 ? x.sale : 0); // switching to a lease: you sell the car you owned
      if (x.loan) return (mo === 0 ? x.down || 0 : 0) + (mo < x.mos ? x.pay : 0);
      return mo === 0 ? x.net : 0; };
    const tlCost = (who, segs) => {
      if (!segs.length) return 0;
      const buys = L.carBuys(segs, who), own = (age) => { let t = 0; for (const x of buys) t += buyPay(x, age); return t; };
      // a down payment comes out of big-purchase savings, which earn about 3.5% (not the market's return) while the loan would have run
      const dCorr = buys.reduce((t, x) => { const amt = x.down > 0 ? x.down : !x.loan && x.k !== "lease" && x.k !== "share" ? x.net : 0, yrs = Math.min(R - x.b, (x.down > 0 ? x.mos : 60) / 12); return t + (amt > 0 && x.b < R ? amt * (grow(R - x.b) - Math.pow(1.035, yrs) * grow(R - x.b - yrs)) * (who === "sp" ? 0.5 : wedShare(x.b)) : 0); }, 0); // cash and down payments come from savings earning about 3.5%
      if (who === "sp") { const st = chainOf("sp"); return st ? gsum((age) => 0.5 * own(age), st.b, st.end) - dCorr : 0; }
      const insX = (age) => { let ix = -1; for (const x of buys) if (age >= x.b - 1e-9) ix = x.ix; return L.insBase * up(age, 18) * (L.insAgeF(age) * L.insCarF(ix) - 1); };
      return gsum((age) => own(age) * wedShare(age), CS, R)
        + (L.carRun ? gsum((age) => L.carRunAt(age), CS, R) : 0) + (CP.never ? 0 : gsum(insX, CS, R)) - L.carCover - dCorr;
    };
    L.carCost = (k, cut, over) => (mIx == null || !CL.length ? oldCarCost(k) : tlCost("me", L.carSegs("me", k, cut, over)));
    L.spCarCost = () => tlCost("sp", L.carSegs("sp"));
    const chainOK = (who) => CL.length && (who === "sp" ? !!chainOf("sp") : mIx != null && !!CAR[chc.lc_car]);
    // a car card's option: what it costs compared with keeping the plan you had (so the cards add up)
    L.carRepEff = (who, n, k) => { if (!chainOK(who)) return 0; const W = W8[who];
      const base = tlCost(who, L.carSegs(who, null, n)), segs = L.carSegs(who, null, null, { n, k, ix: chc[W.model(n)], fin: finOf(chc[W.fin(n)], null), mos: chc[W.term(n)] });
      if (!segs.some((x) => x.n === n)) return 0;
      return -(tlCost(who, segs) - base); };
    // what a car card needs to show: the age, the car you have now, and your family size
    L.carRep = (who, n) => { if (!chainOK(who)) return null; const W = W8[who], st = chainOf(who);
      const ix = numOr(chc[W.model(n)], null), fin = finOf(chc[W.fin(n)], null), mos = chc[W.term(n)], dAmt = Number(chc[W.down(n)]) > 0 ? Number(chc[W.down(n)]) : 0;
      if (n === 1) return { who, n, age: st.b, prevK: null, cur: null, curName: null, need: L.famAt(st.b), ix, fin, mos, dAmt, trade: 0 };
      const segs = L.carSegs(who, null, n), last = segs[segs.length - 1];
      if (segs.length !== n - 1 || last.k === "share") return null;
      const age = last.b + CAR[last.k].cycle; if (age > st.end - 1 + 1e-9) return null;
      const buys = L.carBuys(segs, who).filter((x) => x.b < age - 1e-9), cur = buys[buys.length - 1];
      return { who, n, age, prevK: last.k, cur, curName: CL[cur.ix].name, need: L.famAt(age), ix, fin, mos, dAmt,
        trade: cur.k === "lease" ? 0 : L.carPrice(cur.ix, cur.k, age) * keep(cur.ix, age - cur.b) }; };
    // the question on a car card
    L.carRepAsk = (who, n) => { const r = L.carRep(who, n), sp = who === "sp", yr = sp ? "your spouse's" : "your";
      const tail = ` <span class="muted small">(Each result shows how that choice changes your Retirement Day compared with ${n === 1 ? "not counting a car for your spouse" : `doing the same thing you did for ${yr} last car`}.)</span>`;
      if (!r) return sp ? "Your spouse needs a car too. What will you do?" : "It's time for your next car. What will you do?";
      if (n === 1) return `You got married at ${r.age}, so your spouse needs a car too. You split the cost of both of your cars, so you pay half. Which car will your spouse drive, will it be new, used, or a lease, and how will you pay? Or will you share one car?` + tail;
      const why = r.prevK === "lease" ? `${yr} 3-year lease on the ${r.curName} ends` : `${yr} ${r.curName} is ${CAR[r.prevK].cycle} years old${r.prevK === "used" ? " (and it was used when you got it)" : ""}`;
      return `At age ${r.age}, ${why}. Time for ${yr} next car! Which car will it be, new, used, or a lease, and how will you pay?${sp ? " Or will you share one car?" : ""}${r.trade ? ` If you buy, you trade in the ${r.curName}, worth about ${L.m(r.trade)} now, which lowers the price.` : ""}` + tail; };
    // the option text on a car card
    L.carRepDesc = (who, n, k) => { const r = L.carRep(who, n), sp = who === "sp";
      if (k === "share") { const t = r && r.cur && r.cur.k !== "lease" ? ` You sell the ${r.curName} for about ${L.m(r.trade)}, which goes back into your investments.` : ""; return `Share one car. ${sp ? "Your spouse doesn't" : "You don't"} get a car of their own until you retire.${t}`; }
      const pick = " (pick the car above to see what it costs)";
      if (!r) return { lease: "Lease a new car for 3 years.", new: "Buy a new car and keep it 10 years.", used: "Buy a 3-year-old used car and keep it 8 years." }[k];
      if (r.ix == null) return { lease: "Lease a new car for 3 years" + pick + ".", new: "Buy a new car and keep it 10 years" + pick + ".", used: "Buy a 3-year-old used car and keep it 8 years" + pick + "." }[k];
      const m = CL[r.ix], a = r.age, half = sp ? " (you pay half)" : "";
      if (k === "lease") return `Lease a new ${m.name} for 3 years: about ${L.m(L.carLease(r.ix, a))} a month${half}, and you'll choose again when the lease ends. (You can't pay cash for a lease.)${r.trade ? ` You sell the ${r.curName} for about ${L.m(r.trade)}, which goes back into your investments.` : ""}`;
      const P = L.carPrice(r.ix, k, a), net = Math.max(0, P - r.trade), mos = L.termOf(r.mos, k);
      const tr = r.trade ? ` After trading in the ${r.curName} (worth about ${L.m(r.trade)}), you owe ${L.m(net)}.` : r.cur && r.cur.k === "lease" ? " The lease ended, so there's nothing to trade in." : "";
      const how = r.fin === "cash" ? `pay ${L.m(net)} in cash, all at once, out of your big-purchase savings${half}` : r.fin === "loan" ? (() => { const dn = Math.min(net, r.dAmt || 0), ln = net - dn, p = L.carLoan(r.ix, k, a, ln, mos); return `${dn > 0 ? `${L.m(dn)} down from your big-purchase savings, then ` : ""}a ${mos / 12}-year auto loan at ${k === "new" ? APRn : APRu}%: about ${L.m(p)} a month${half}, ${L.m(p * mos - ln)} in interest`; })() : "pick cash or a loan above";
      return `Buy a ${k === "used" ? "3-year-old used" : "new"} ${m.name} for about ${L.m(P)} and keep it ${CAR[k].cycle} years.${tr} How you pay: ${how}.`; };
    L.carCount = (k) => Math.ceil((R - CS) / CAR[k].cycle);
    L.carCyc = (k) => CAR[k].cycle;
    // your monthly budget at the age you get a car, with each car plan's payment in it (the payment comes out of what you invest)
    L.carBudget = (age, ix, mos) => {
      if (!(L.Sat && L.th)) return "";
      const th = L.th(age), live = Exp0 * colUp(age), loan = loanAt(age), left = Math.max(0, th - live - loan), m0 = (x) => money0(Math.round(x));
      const rows = [["used", "🚙 Used car"], ["new", "🚗 New car"], ["lease", "📄 Lease"]].map(([k, n]) => { const p = ix != null && CL[ix] ? (k === "lease" ? L.carLease(ix, age) : L.carLoan(ix, k, age, null, mos)) : L.carPayAt(k, age); return `<tr><td>${n}</td><td>${m0(p)}</td><td><strong>${m0(Math.max(0, left - p))}</strong>${p > left ? ` <span class="bud-warn">(${m0(p - left)} short)</span>` : ""}</td></tr>`; }).join("");
      return `<div class="car-budget"><p><strong>🧾 Your monthly budget at age ${age}</strong> (your budget${budAt() ? " " + budAt() : ""}, with raises and prices since then): take-home pay <strong>${m0(th)}</strong> − living costs (needs + wants) ${m0(live)}${loan ? ` − student loan ${m0(loan)}` : ""} = <strong>${m0(left)} a month to save and invest</strong>. A car payment comes out of that:</p>
        <table class="cs-table"><thead><tr><th>Car plan</th><th>Car payment</th><th>Left to save &amp; invest each month</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    };
    // a one-time amount (in today's dollars, grown 3% a year) at an age, and what it would grow to by retirement
    L.at = (amt, age) => amt * K * up(age, 18);
    L.lump = (amt, age) => (age < R ? amt * K * up(age, 18) * grow(R - age) : 0);
    // the crypto hot tip at 30: the coin follows Bitcoin for a random 12-month stretch (this student's luck), held one
    // year, then what's left goes back into the index fund. The change vs. leaving it in the index fund that year.
    { const CR = window.EXAM_CRYPTO || { px: [1, 0.2], start: [2014, 1], name: "the coin" }, n = Math.max(1, CR.px.length - 12), k = Math.floor(luck("tip") * n), g = CR.px[k + 12 < CR.px.length ? k + 12 : CR.px.length - 1] / CR.px[k];
      const mo = (j) => new Date(CR.start[0], CR.start[1] - 1 + j, 1).toLocaleString("en-US", { month: "long", year: "numeric" }), pct = Math.round((g - 1) * 100);
      // most coins fail: 53.2% of the crypto coins listed on GeckoTerminal since 2021 had stopped trading by the end of 2025
      // (CoinGecko, 2026). A student's coin dies with that chance (worth $0); a coin that survives follows Bitcoin.
      const dead = luck("tipdead") < (CR.deadOdds || 0.532), gg = dead ? 0 : g;
      L.tip = { g: gg, dead, from: mo(k), to: mo(k + 12), line: dead ? `Your coin was one of the more than half of all crypto coins that fail: it stopped trading, and it was worth $0.` : `Your coin was one of the lucky ones that survived. It followed ${CR.name}'s real price from ${mo(k)} to ${mo(k + 12)}: ${pct >= 0 ? "up" : "down"} ${Math.abs(pct)}%.` };
      L.tipEff = (amt) => (30 < R ? amt * K * up(30, 18) * (gg - grow(1)) * grow(R - 31) : 0); }
    L.expAt = (age) => budPlan().exp * Math.pow(1 + RAISE, Math.max(0, Math.floor(age - f.start))); // monthly needs + wants at an age (your budget, up 3% a year)
    // a credit card balance at 24% a year (2% a month), paid off in 36 equal payments that can't be invested
    L.cardCost = (bal, age) => stream(bal * 0.02 / (1 - Math.pow(1.02, -36)), age, age + 3);
    L.gstream = (amt, a, b, ref) => gsum((age) => amt * (ref == null ? payUp(age) : ref === L.raiseAge ? payUp(age) / payUp(ref) : up(age, ref)), Math.max(a, 0), b);
    // going back to school: tuition (today's dollars, rising 3% a year) comes out of what you invest while you're in
    // school; afterward the raise (take-home, growing with your pay) is invested in full, half, or not at all
    L.deg = degPlan();
    if (L.deg) {
      const d = L.deg, th0 = F.takeHome;
      d.raiseOf = (mult) => Math.max(0, F.takeHomeOf(F.salary * mult) - th0);
      d.effOf = (o) => {
        let v = 0; const ph = o.phases || [];
        ph.forEach((p, k) => {
          const a = d.age + p.from, b = d.age + p.to, n = Math.max(1, p.to - p.from);
          v -= gsum((age) => p.cost / (12 * n) * up(age, 18), a, b);
          if (o.invest) v += o.invest * L.gstream(d.raiseOf(p.mult), b, k + 1 < ph.length ? d.age + ph[k + 1].to : R);
        });
        return v;
      };
    }
    // medical residency: invest a share of resident pay (AAMC averages, today's dollars) in the years before you start
    L.residentFV = (frac) => { const r = window.EXAM_RESIDENCY; if (!r) return 0; const a0 = L.start - r.years;
      return gsum((age) => frac * r.pay[Math.min(r.years - 1, Math.max(0, Math.floor(age - a0)))] / 12 * up(age, 18), a0, L.start); };
    // while paying your loans (age start to free): invest what's left of your 20% after the loan payment, plus the
    // employer match on it (up to the 4% match). Your pay (and 20%) grows with raises; the loan payment doesn't.
    // the cost of living (needs + wants, 80% of take-home pay at the start) goes up 3% a year. It eats into each raise:
    // what you can invest is your take-home pay minus your living costs, so only raises above 3% add to it.
    // THE STUDENT'S BUDGET (question 7) is their plan for life: their loan payment, their living costs (needs + wants),
    // their savings & investing, and their emergency fund line. Not answered yet: the budget that just meets every rule.
    const B = budPlan(), T0 = B.take, Exp0 = B.exp, colUp = (age) => Math.pow(1 + RAISE, Math.max(0, Math.floor(age - f.start)));
    L.bud = B; L.wantsAt = (age) => (B.wants || 0) * colUp(age); L.priceUp = colUp; L.wantAt = (k, age) => (k && B.wb && k !== "mix" ? B.wb[k] || 0 : B.wants || 0) * colUp(age); L.Lp = B.loan; L.loanRate = F.rate; L.budN = budN(); L.budAt = budAt();
    // living at home after school: your budget's rent (or its minimum), minus $300 a month to your parents, until 24
    // (at least 2 years), invested; rent and the $300 rise with prices
    { const bq = Q.find((q) => q.type === "budget"), bv = bq ? budVals(S.answers[bq.id]) : {};
      L.rent0 = (bv.rent > 0 ? bv.rent : bq && bq.mins ? bq.mins.rent : 1000) || 1000;
      { const hb = homeForBudget(); L.util0 = Math.round(hb ? hb.util : 100 * K); L.parentsPay = Math.round(hb ? hb.parents : 300 * K * up(f.start, 18)); L.rentOut = Math.round((bq && bq.rentOut) || L.rent0); }
      L.homeTo = Math.max(24, f.start + 2);
      L.atHome = ["invest", "spend"].includes(((S && S.choices) || {}).lc_parents); // stayed with parents: apartment costs start at move-out
      L.homeSave = gsum((age) => Math.max(0, L.rent0 - 300 * K * up(f.start, 18)) * up(age, f.start), f.start, L.homeTo);
      L.cosignBad = luck("cosign") < 0.5; }
    // a bigger loan payment pays the loans off sooner (the standard plan takes 10 years)
    const nPay = payoffMonths(F.debt, F.rate, B.loan);
    L.paid = Math.min(f.free, f.start + (nPay == null ? 10 : nPay / 12));
    const loanAt = (age) => (age >= L.start && age < L.paid ? B.loan : 0);
    // what you can invest: take-home pay (with raises) minus living costs (up 3% a year) minus the loan payment.
    // At the start that's your savings line plus your emergency fund line (it gets invested until you build the fund).
    // take-home pay after a raise goes through the tax brackets. Brackets (and the Social Security wage base) rise with
    // prices every year, so: take today's-dollar pay (pay ÷ price growth), find its take-home with today's brackets,
    // then grow it back with prices. Only raises above inflation push you into a higher bracket.
    const th0 = F.takeHomeOf ? F.takeHomeOf(F.salary) : T0;
    // joint: married, filing jointly (your half of the household's take-home)
    L.th = (age, pf, joint) => { const p = pf == null ? payUp(age) : pf; if (!F.takeHomeOf) return T0 * p; const cu = colUp(age); return T0 * F.takeHomeOf(F.salary * p / cu, joint) * cu / th0; };
    L.Sat = (age, pf, noLoan) => Math.max(0, L.th(age, pf) - Exp0 * colUp(age) - (noLoan ? 0 : loanAt(age)));
    L.Mpay = (age, pf, noLoan) => { const s = L.Sat(age, pf, noLoan); return s + Math.min(s, E * (pf == null ? payUp(age) : pf)); }; // plus the employer match
    L.Mat = (age) => (age >= L.start ? L.Mpay(age) : 0);
    L.MatNL = (age) => L.Mpay(age, null, true); // if the loans were already paid off
    // married: each spouse's living costs are about 20% lower, so more of each paycheck can be invested
    L.SatM = (age) => Math.max(0, L.th(age, null, true) - Exp0 * colUp(age) * MARRIED_COST - loanAt(age));
    L.MatM = (age) => { const s = L.SatM(age); return s + Math.min(s, E * payUp(age)); };
    L.SatS = (age) => Math.max(0, L.th(age, null, true) - Exp0 * colUp(age) * MARRIED_COST); // your spouse (their own debts are below)
    L.MatS = (age) => { const s = L.SatS(age); return s + Math.min(s, E * payUp(age)); };
    L.preM = L.MatM;
    L.pre = (age) => (age >= L.start && age < L.paid ? L.Mat(age) : 0);
    const s1 = Math.max(0, T0 - Exp0 - B.loan), s2 = Math.max(0, T0 - Exp0);
    L.flat = stream(s1 + Math.min(s1, E), L.start, L.paid) + stream(s2 + Math.min(s2, E), L.paid, R); // your budget with pay that never goes up
    // the same plan's balance at age t (in that year's dollars), for the net worth box
    L.flatAt = (t) => { const c1 = s1 + Math.min(s1, E), c2 = s2 + Math.min(s2, E), a1 = Math.min(t, L.paid), g = (y) => Math.pow(1 + i, 12 * Math.max(0, y));
      return (t > L.start ? c1 * ann(a1 - L.start) * g(t - a1) : 0) + (t > L.paid ? c2 * ann(t - L.paid) : 0); };
    L.base = gsum(L.Mat, L.start, R);
    L.bal = (age) => (age > L.start ? gsum(L.Mat, L.start, Math.min(age, R)) / grow(R - Math.min(age, R)) : 0);
    // living beyond your means (question 7): the monthly gap goes on a credit card at 24%. Raises and paying off your
    // student loans free up money; that money goes to the card (and the gap) before anything else, instead of investing.
    // paying off more than one debt (the "Snowball or avalanche?" life choice). You always pay the student loan's monthly
    // payment and at least the card's minimum (interest + 1% of the balance). Extra money goes to one debt at a time:
    //   avalanche: the highest interest rate first (the credit card, 24%), then the next;
    //   snowball: the smallest balance first. Paying the loan off early frees up its monthly payment for the card.
    const LRm = (F.rate || 0) / 1200;
    const loanBalAt = (age) => { if (!(F.debt > 0) || age >= L.paid) return 0; const k = Math.max(0, Math.round((age - L.start) * 12)); return LRm ? Math.max(0, F.debt * Math.pow(1 + LRm, k) - B.loan * (Math.pow(1 + LRm, k) - 1) / LRm) : Math.max(0, F.debt - B.loan * k); };
    const debtPayer = (method, age0) => {
      const D = { lb: loanBalAt(age0), early: null };
      // one month: card balance (with this month's interest) and the money you have for it; returns what's left on the
      // card, what you spent from investing money, and the loan payment you no longer have to make
      D.pay = (bal, avail, age) => {
        let bonus = 0;
        if (age >= L.paid) D.lb = 0;
        else if (D.lb > 0) D.lb = Math.max(0, D.lb * (1 + LRm) - B.loan);
        else if (D.early != null) bonus = B.loan;
        avail += bonus;
        let toCard = Math.min(avail, bal), toLoan = 0;
        // minimum payments only: just the card's minimum (interest + 1% of the balance); everything else is invested
        if (method === "min") toCard = Math.min(avail, bal, bal * (0.01 + CARD_APR / 12));
        if (method === "snowball" && D.lb > 0 && D.lb < bal) {
          toCard = Math.min(avail, bal, bal * (0.01 + CARD_APR / 12));
          toLoan = Math.min(avail - toCard, D.lb); D.lb -= toLoan;
          if (D.lb < 1 && D.early == null) { D.lb = 0; D.early = age; }
        }
        return { bal: bal - toCard, used: toCard + toLoan - bonus };
      };
      // after the card is paid off: months the loan payment is still free (snowball paid the loan off early)
      D.after = (age) => (D.early != null && age < L.paid ? gsum(() => B.loan, age, L.paid) : 0);
      return D;
    };
    L.debtPayer = debtPayer;
    const budgetCard = (method) => { const bq = Q.find((x) => x.type === "budget"), gap0 = bq ? budShortRaw(bq) : 0, cov0 = bq ? budCover(bq) : 0;
      const hEndC = f.start + clampAge(((S && S.choices) || {}).hustleYrs, 1, Math.max(1, R - f.start), 5), covAt = (age) => (age < hEndC ? cov0 : 0); // a side hustle covers its part of the gap while you keep it
      const out = { gap: gap0, cost: 0, peak: 0, payoff: null, left: 0, cutAge: null, maxed: false };
      out.gap = Math.max(0, gap0 - cov0);
      if (gap0 - cov0 > 0.005 || (gap0 > 0 && cov0 > 0 && hEndC < R)) {
        // phase 1: the gap goes on the card until raises and paying off your loans cover it, or the card hits its limit.
        // phase 2: no more new charges, and everything you'd invest goes to the card until it's paid off (at 24%,
        // paying it off beats investing).
        let bal = 0, over = true, D = null, endAge = R; const cr = CARD_APR / 12, base0 = B.save + B.ef;
        for (let k = Math.round(L.start * 12), e = Math.round(R * 12); k < e; k++) {
          const age = k / 12, sat = L.Sat(age), gk = Math.pow(1 + i, R * 12 - k - 1);
          bal *= 1 + cr;
          let use;
          if (over) {
            const need = Math.max(0, gap0 - covAt(age)) * colUp(age), ex = Math.max(0, sat - base0 * colUp(age));
            if (ex < gap0 * colUp(age) && need <= ex && bal < 1) use = need; // a side hustle covers the gap for now (it comes back when the side hustle ends)
            else if (ex >= gap0 * colUp(age) || (need <= ex && covAt(age) === 0)) { over = false; out.cutAge = age; D = debtPayer(method, age); const r = D.pay(bal + need, sat, age); bal = r.bal; use = r.used; }
            else if (bal + need - ex > CARD_LIMIT * colUp(age)) { over = false; out.maxed = true; out.cutAge = age; D = debtPayer(method, age); const r = D.pay(bal, sat, age); bal = r.bal; use = r.used; }
            else { use = ex; bal += need - ex; }
          } else { const r = D.pay(bal, sat, age); bal = r.bal; use = r.used; }
          out.cost += use * gk;
          out.peak = Math.max(out.peak, bal);
          if (!over && out.payoff == null && bal < 1) out.payoff = age;
          if (!over && bal < 1) { endAge = age + 1 / 12; break; }
        }
        if (D) out.cost -= D.after(endAge);
        out.left = bal; out.cost += bal; // still owed at retirement: paid from your nest egg
      }
      return out; };
    L.card = budgetCard("avalanche");
    L.snow = { budget: budgetCard("snowball").cost - L.card.cost, rent: 0, home: 0 }; // extra cost of the snowball method
    L.mins = { budget: budgetCard("min").cost - L.card.cost, rent: 0, home: 0 }; // extra cost of paying only the minimums
    // health and dental care: premiums come out of your pay, out-of-pocket care is in your budget
    const HL = window.EXAM_HEALTH, HP = HL.plans[F.health.plan] || HL.plans.private;
    // the plan type the student picks. The rest of the exam's health costs are for a typical (PPO) plan; an HMO or a
    // high-deductible plan with an HSA changes your share of the premium and what you spend on care, compared with that.
    //   prem: your share of the premium; oop: what you spend on care; ded: the deductible (single, today's dollars);
    //   tax: an HSA pays medical bills with money that's never taxed (about 25% saved: income tax + FICA)
    //   max: the out-of-pocket maximum, the most you pay for covered care in a year (single, today's dollars). KFF 2026:
    //     14% of workers have a limit of $2,000 or less and 24% above $6,000; HSA plans can go up to $8,500 (IRS, 2026).
    //   After the deductible you pay 20% of the bill (coinsurance) until you reach the maximum.
    const HPLAN = { ppo: { prem: 1, oop: 1, ded: 1700, max: 4500, tax: 0 }, hmo: { prem: 0.9, oop: 0.75, ded: 1200, max: 4000, tax: 0 }, hsa: { prem: 0.65, oop: 1.35, ded: 3300, max: 6500, tax: 0.25, seed: 3000 } };
    L.hp = {
      prem: (k, age) => F.health.medical * HPLAN[k].prem * Math.pow(1 + HL.growth.premium, Math.max(0, age - L.start)),
      oop: (k, age) => HL.oop * K * HPLAN[k].oop * Math.pow(1 + HL.growth.oop, Math.max(0, age - L.start)),
      ded: (k) => Math.round(HPLAN[k].ded * K / 50) * 50,
      max: (k) => Math.round(HPLAN[k].max * K / 50) * 50,
      // what you owe on a medical bill (today's dollars): the deductible, then 20%, never more than the out-of-pocket max
      owe: (k, bill) => Math.min(HPLAN[k].max, Math.min(bill, HPLAN[k].ded) + 0.2 * Math.max(0, bill - HPLAN[k].ded)),
      names: { ppo: "PPO", hmo: "HMO", hsa: "high-deductible (HSA) plan" },
      // your employer puts money into your HSA every year (rising with prices like everything else)
      seed: (k, age) => (HPLAN[k].seed || 0) / 12 * Math.pow(1 + RAISE, Math.max(0, age - L.start)),
      // what you save each month compared with a PPO (negative = it costs more), grown to Retirement Day
      // marriage and a new baby let you switch plans (a "qualifying life event"); "keep" stays on the plan you had
      planAt: (k0, age) => { const c = (S && S.choices) || {}, Fm = L.fam || {}; let k = k0;
        if (Fm.married && age >= Fm.mAge && HPLAN[c.hplanWed]) k = c.hplanWed;
        if (Fm.kids && age >= Math.min(...Fm.kAges) && HPLAN[c.hplanKids]) k = c.hplanKids;
        return k; },
      // married with kids at home: the family plan costs more, so the difference between plans is bigger (your half)
      famF: (age) => { const Fm = L.fam || {}; return Fm.married && age >= Fm.mAge && (Fm.kAges || []).some((b) => age >= b && age - b < 18) ? HP.family / HP.single / 2 : 1; },
      diff: (k, age) => (L.hp.prem("ppo", age) - L.hp.prem(k, age)) * L.hp.famF(age) + (L.hp.oop("ppo", age) - L.hp.oop(k, age) * (1 - HPLAN[k].tax)) + L.hp.seed(k, age),
      // the budget (made with the plan you picked) already has its premium and typical care in it, growing with your pay
      // and prices; only the rest of the difference (later premium growth, HSA money and taxes, switching plans) counts here
      covered: (k0, age) => { const bq = (Q || []).find((x) => x.type === "budget"); if (!bq || !bq.hpKey || !HPLAN[k0]) return 0;
        const pd = F.health.medical * (1 - HPLAN[k0].prem), cd = (bq.hpBase || 0) - Math.round((bq.hpBase || 0) * HPLAN[k0].oop / 5) * 5;
        return pd * L.th(age) / T0 + cd * colUp(age); },
      eff: (k0) => gsum((age) => L.hp.diff(L.hp.planAt(k0, age), age) - L.hp.covered(k0, age), L.start, R),
    };
    // health costs grow faster than most pay; whatever outgrows your raises comes out of what you invest
    const hc = (age) => { const t = Math.max(0, age - L.start), pay = payUp(age);
      return Math.max(0, F.health.medical * (Math.pow(1 + HL.growth.premium, t) - pay) + F.health.dental * (Math.pow(1 + RAISE, t) - pay) + HL.oop * K * (Math.pow(1 + HL.growth.oop, t) - pay)); };
    L.health = { prem: F.health.total, oop: HL.oop * K, plan: F.health.plan };
    L.health.squeeze = gsum(hc, L.start, R);
    L.health.at = (age) => (F.health.medical * Math.pow(1 + HL.growth.premium, age - L.start) + F.health.dental * Math.pow(1 + RAISE, age - L.start) + HL.oop * K * Math.pow(1 + HL.growth.oop, age - L.start)) * 12;
    // losing your job (at the layoff age, if it happens): COBRA lets you keep your plan, but you pay the full premium plus 2%
    { const LP = layoffPlan(); L.lay = LP; L.layA = LP.age; L.layHit = LP.hit; }
    L.cobraMo = HL.fullSingle / 12 * 1.02 * Math.pow(1 + HL.growth.premium, L.layA - 18);
    L.cobra = L.layHit ? 4 * L.cobraMo * grow(R - L.layA) : 0;
    // marriage and kids: simulate the household month by month
    const ch = (S && S.choices) || {};
    const married = ch.lc_marry === "big" || ch.lc_marry === "small";
    const mAge = clampAge(ch.marryAge, 18, R - 1, 28);
    const kids = Math.max(0, Math.min(6, Number(ch.kids) || 0));
    const kAges = famKidAges(kids, ch, R);
    const spouse = married && kids ? (ch.spouse || "work") : "work";
    // the wedding: the student either saves up for it ahead of time (in a savings account at about 4%) or takes out
    // a personal loan (about 12% APR, the 2026 average) and pays it off after the wedding. The student picks how many
    // years (1-3) and where the monthly money comes from: wants, what they invest, or half and half.
    // Only the part taken from investing changes Retirement Day.
    const wedCost = married ? (ch.lc_marry === "small" ? 10000 : 34200) * K * up(mAge, 18) : 0; // prices rise 3% a year from today
    const wedYrs = [1, 2, 3].includes(Number(ch.wedYrs)) ? Number(ch.wedYrs) : 2, wedInv = [0, 50, 100].includes(Number(ch.wedRefill)) ? Number(ch.wedRefill) / 100 : 0.5;
    const wedLoan = ch.wedPay === "loan", wedN = 12 * wedYrs, wr = wedLoan ? WED_LOAN_APR / 12 : WED_SAVE_APY / 12;
    const wedMo = wedLoan ? wedCost * wr / (1 - Math.pow(1 + wr, -wedN)) : wedCost * wr / (Math.pow(1 + wr, wedN) - 1);
    const wedFrom = wedLoan ? mAge : Math.max(18, mAge - wedYrs), wedTo = wedLoan ? mAge + wedYrs : mAge;
    L.wed = { cost: wedCost, yrs: wedYrs, inv: wedInv, mo: wedMo, loan: wedLoan, total: wedMo * wedN, from: wedFrom, to: wedTo };
    const first = kids ? Math.min(...kAges) : 99, youngest5 = kids ? Math.max(...kAges) + 5 : 0;
    const spouseHome = (age) => kids && married && age >= first && (spouse === "home" || (spouse === "k5" && age < youngest5));
    // your spouse earns about what you earn but brings the national average debts into the marriage: federal student
    // loans (about $40,800, 10-year plan at 6.53%) and a credit card balance (about $6,610 at 22.36%), in today's dollars.
    // Their 20% goes to those debts first (the card first, it costs the most); once they're paid off, your spouse
    // invests the full 20% plus the employer match. After you marry, everything is shared: your Retirement Day counts
    // your half of what the two of you invest, minus your half of shared costs (the wedding, kids, family health care).
    const spDebt = { loan: SPOUSE_DEBT.loan * K * up(mAge, 18), card: SPOUSE_DEBT.card * K * up(mAge, 18) };
    const spPay = ["avalanche", "snowball", "min"].includes(ch.spPay) ? ch.spPay : "avalanche", spMatch = ch.lc_match === "yes";
    const mkSpInv = (withLeave) => {
      const out = [], k0 = Math.round(mAge * 12), kN = Math.round(R * 12), rl = SPOUSE_DEBT.loanRate / 12, rc = SPOUSE_DEBT.cardRate / 12;
      const pmt = spDebt.loan * rl / (1 - Math.pow(1 + rl, -120));
      let lb = spDebt.loan, cb = spDebt.card, paid = null;
      // a spouse who stays home with the kids until the youngest starts kindergarten is rehired at the same pay they
      // had when they left (no raises while away); raises start again from there. Costs keep going up 3% a year.
      const leaveYrs = withLeave && spouse === "k5" ? Math.max(0, youngest5 - first) : 0;
      const payAge = (age) => (leaveYrs && age >= first ? (age >= youngest5 ? age - leaveYrs : first) : age);
      const sS = (age) => Math.max(0, L.th(payAge(age), null, true) - Exp0 * colUp(age) * MARRIED_COST);
      for (let k = k0; k < kN; k++) {
        const age = k / 12, s = sS(age);
        if (lb > 0.005 || cb > 0.005) {
          lb *= 1 + rl; cb *= 1 + rc;
          // the minimum on each debt first: the loan's 10-year payment, and the card's usual minimum
          // (the interest plus 1% of the balance, at least $25)
          let left = s;
          const lp = Math.min(lb, pmt, left); lb -= lp; left -= lp;
          const cm = Math.min(cb, Math.max(25, cb * (rc + 0.01)), left); cb -= cm; left -= cm;
          // avalanche: everything else to the highest interest rate first; snowball: to the smallest balance first.
          // minimum only: everything else gets invested instead
          let inv = 0;
          if (spPay !== "min") {
            // if you chose to get your employer's match while paying off loans, your spouse does the same
            if (spMatch) { inv = Math.min(left, E * payUp(payAge(age))); left -= inv; }
            const cardFirst = spPay === "snowball" ? cb <= lb : SPOUSE_DEBT.cardRate >= SPOUSE_DEBT.loanRate;
            for (const d of cardFirst ? ["c", "l"] : ["l", "c"]) { if (d === "c") { const x = Math.min(cb, left); cb -= x; left -= x; } else { const x = Math.min(lb, left); lb -= x; left -= x; } }
          }
          if (lb <= 0.005 && cb <= 0.005 && paid == null) paid = age + 1 / 12;
          inv += left;
          out.push(inv + Math.min(inv, E * payUp(payAge(age)))); // what gets invested, with the employer's match
        } else out.push(s + Math.min(s, E * payUp(payAge(age))));
      }
      return { at: (age) => out[Math.round(age * 12) - k0] || 0, paid: paid == null ? mAge : paid, pmt };
    };
    const spInv = mkSpInv(false), spInvK = mkSpInv(true); // spInvK: with the stay-home years (kids)
    // household monthly wants (both spouses after the wedding) and household vacation cost at an age
    { const VC = (window.EXAM_RETIRE || {}).vacation || { stay: 500, us: 1991, intl: 2918 };
      const ppl = (age) => 1 + (married && age >= mAge ? 1 : 0) + kAges.filter((b) => age >= b && age - b < 18).length;
      L.wantsHH = (age) => (B.wants || 0) * colUp(age) * (married && age >= mAge ? 2 : 1);
      // trips: three kinds, each with its own "once every N years" (0 = never), chosen by the student
      L.vacYrs = { stay: Number(ch.vacStay) || 0, us: Number(ch.vacUS) || 0, intl: Number(ch.vacIntl) || 0 };
      L.vacChosen = ch.vacStay != null && ch.vacUS != null && ch.vacIntl != null;
      L.vacCost = VC;
      const perYr = (y) => (y > 0 ? 1 / y : 0);
      L.vacHH = (age, yrs) => { const Y = yrs || L.vacYrs; return ["stay", "us", "intl"].reduce((t, k) => t + perYr(Y[k]) * L.at(VC[k], age), 0) / 12 * ppl(age); };
      // wants can cover trips up to 5% of the household's take-home pay (and never more than half of the wants, since you
      // still need money for everyday fun); the rest of a trip comes out of investing. Raises and a working spouse raise
      // that limit, so trips cost higher earners less of their retirement.
      L.vacPct = 0.05;
      L.vacCap = (age) => Math.min(L.th(age) * (married && age >= mAge ? 2 : 1) * L.vacPct, L.wantsHH(age) * 0.5);
      L.vacSolo = (age, yrs) => { const Y = yrs || L.vacYrs; return ["stay", "us", "intl"].reduce((t, k) => t + perYr(Y[k]) * L.at(VC[k], age), 0) / 12; };
      // trips picked in setup are already in the budget's entertainment & hobbies line, so your own trips are covered
      L.vacFromWants = (age, yrs) => Math.min(L.vacHH(age, yrs), Math.max(L.vacCap(age), S.vacSetup ? L.vacSolo(age, yrs) : 0)); }
    const hInt = (useMarry, useKids) => (age) => {
      const wed = useMarry && married && age >= mAge;
      let inv = wed ? (age >= L.start ? L.MatM(age) : 0) : L.Mat(age);
      if (wed && !(useKids && spouseHome(age))) inv += (useKids ? spInvK : spInv).at(age);
      if (useMarry && married && age >= wedFrom && age < wedTo) inv -= wedMo * wedInv * (wed ? 1 : 0.5); // saving up for the wedding (split with your partner), or paying off the wedding loan
      if (useKids) {
        let kc = 0;
        for (const b of kAges) {
          const k = age - b; if (k < 0 || k >= 18) continue;
          let cost = kidCost(); if (k < 5 && !(married && spouseHome(age))) cost += careCost();
          kc += cost * up(age, 18); // the cost of living goes up 3% a year
        }
        // the student chooses how to pay: cut wants first (up to all, or half, of the wants in their budget), or invest less
        const share = KID_PAY[ch.kidPay] != null ? KID_PAY[ch.kidPay] : 0;
        const wantsNow = Math.max(0, L.wantsHH(age) - L.vacFromWants(age)) * share; // vacations use wants first
        inv -= Math.max(0, kc - wantsNow);
      }
      // a spouse at home goes on your health and dental plan (family coverage costs more than single)
      // family coverage: a spouse at home goes on your plan, and once you're married with kids at home, the whole family
      // needs a family plan instead of two single plans (family coverage costs more)
      const gP = Math.pow(1 + HL.growth.premium, Math.max(0, age - 18));
      if (useKids && spouseHome(age)) inv -= (HP.family - HP.single + HL.dental.family - HL.dental.single) * gP;
      else if (useKids && wed && kAges.some((b) => age >= b && age - b < 18)) inv -= Math.max(0, HP.family - 2 * HP.single + HL.dental.family - 2 * HL.dental.single) * gP;
      // kids can cost more than you invest: then the extra comes out of your savings (a negative month)
      return (useKids && kAges.length ? inv : Math.max(0, inv)) * (wed ? 0.5 : 1); // married: your half of the household
    };
    const household = (useMarry, useKids) => gsum(hInt(useMarry, useKids), Math.min(L.start, mAge), R);
    const hM = household(true, false), hK = household(true, true);
    // your spouse's half: their half of everything the two of you invest after the wedding (they bring debts, not savings)
    const spouseShare = married ? gsum(hInt(true, true), mAge, R) : 0;
    // what you invested on your own before the wedding, grown to Retirement Day (that part of your half is yours alone)
    const preWed = married ? gsum(hInt(true, true), Math.min(L.start, mAge), mAge) : 0;
    L.fam = { married, mAge, kids, kAges, spouse, marry: married ? hM - L.base : 0, kids$: hK - hM, spouseShare, preWed, spDebt, spPaid: spInv.paid, spPmt: spInv.pmt, spPay, spMatch, spPayPicked: !!ch.spPay, spIncome: married ? F.salary * payUp(mAge) : 0 };
    L.careMo = careCost(); L.kidMo = kidCost();
    // vacations: what wants can't cover comes out of investing (married: your half of the household's trips)
    L.vacEff = (yrs) => -gsum((age) => { if (age < L.start) return 0; const wed = married && age >= mAge; return Math.max(0, L.vacHH(age, yrs) - L.vacFromWants(age, yrs)) * (wed ? 0.5 : 1); }, L.start, R);
    // divorce: about 4 in 10 marriages; this student's luck decides. It happens about 12 years after the wedding.
    { const RT = window.EXAM_RETIRE || {}; L.divAge = Math.min(R - 2, mAge + (RT.divorceAfter || 12));
      L.divorced = married && L.divAge > mAge && luck("divorce") < (RT.divorceOdds || 0.4);
      const hYou = hInt(true, true);
      // from the divorce on: your own paycheck and costs instead of your half of the household (you keep your half of what you built)
      L.divorceEff = (legal) => -Math.max(0, gsum(hYou, L.divAge, R) - gsum(L.Mat, L.divAge, R)) - L.lump(legal, L.divAge); }
    // health care in retirement: Medicare starts at 65; Fidelity's 2026 estimate for costs Medicare doesn't cover
    // (grown with premiums to your retirement). Retiring before 65 means buying your own coverage until Medicare.
    {
      const RE = HL.retire, g = (age) => Math.pow(1 + HL.growth.premium, Math.max(0, age - 18)), ppl = married ? 2 : 1;
      const bridgeYrs = Math.max(0, RE.medicareAge - R), bridge = bridgeYrs * (HL.fullSingle + (HL.fullDental || 0) + HL.oop * 12 * K) * ppl * g(R);
      const after65 = (married ? RE.couple : RE.single) * g(Math.max(R, RE.medicareAge)) * Math.min(1, Math.max(0.25, (85 - Math.max(R, RE.medicareAge)) / 20));
      L.retireHealth = { bridgeYrs, bridge, after65, total: (bridge + after65) / ppl, ppl }; // married: your half
    }
    // union or non-union job (careers where both kinds of employers hire)
    {
      const UN = window.EXAM_UNION, gk = unionGroup(CAR0);
      if (UN && gk) {
        const gp = UN.groups[gk], fU = gp.union / gp.all, fN = gp.non / gp.all, rU = UN.raise.contract, rN = UN.raise.none;
        const growU = (age) => Math.pow(1 + rU, Math.max(0, Math.floor(age - f.start))) * careerMult(CAR0, Math.floor(age - f.start));
        const hU = HL.plans.union.single, hN = HL.plans.private.single, duesMo = UN.dues * F.salary * fU / 12;
        const effU = gsum((age) => L.Mat(age) * fU * growU(age) / payUp(age) - 0.2 * duesMo * growU(age) + 0.2 * (hN - hU) * Math.pow(1 + HL.growth.premium, age - L.start) - L.Mat(age), L.free, R);
        const effN = gsum((age) => L.Mat(age) * (fN - 1), L.free, R);
        L.union = { key: gk, g: gp, as: aCareer(CAR0), rU, rN, payU: F.salary * fU, payN: F.salary * fN, duesMo, hU, hN, effU, effN };
      }
    }
    // life insurance starts when your first child is born, or when you marry, or at 30
    L.insAge = L.fam.kids ? { age: Math.min(...L.fam.kAges), reason: "Your first child is born" } : L.fam.married ? { age: L.fam.mAge, reason: "You just got married" } : { age: 30, reason: "You're 30" };
    L.insAge.age = Math.max(L.start, Math.min(R - 1, L.insAge.age));
    // whole life cash value: about half of each premium builds cash value at about 3% a year
    L.cashValue = (prem, age) => { let t = 0; for (let k = Math.round(age * 12), e = Math.round(R * 12); k < e; k++) t += prem * 0.5 * up(k / 12, 18) * Math.pow(1.0025, e - k - 1); return t; };
    // college: save in a 529 from birth to 18; the money is spent on college instead of growing for retirement
    const col = COLLEGE[ch.college] || 0, cost18 = (b) => 4 * col * Math.pow(1 + RAISE, Math.max(0, b - 18));
    L.fam.college = kids ? ch.college : null;
    L.fam.pmt529 = (b) => (cost18(b) ? cost18(b) / ann(18) : 0);
    L.fam.college$ = kids && col ? -kAges.reduce((t, b) => t + stream(L.fam.pmt529(b), b, b + 18), 0) : 0;
    // taxes, realistic for where you live: a side hustle pays self-employment tax (15.3% on 92.35% of profit) plus about
    // 12% federal and the state + city rate. Cashing out a 401(k) early: 10% penalty + your federal bracket + state + city.
    const cityInc = cityOf().inc == null ? 0.0495 : cityOf().inc, T = window.EXAM_TAX;
    const fedRate = (() => { const ti = Math.max(0, F.salary - T.STD); let lo = 0; for (const [hi, r] of T.BR) { if (ti <= hi) return r / 100; lo = hi; } return 0.37; })();
    L.hustleTax = 0.153 * 0.9235 + 0.12 + cityInc; L.hustleKeep = 1 - L.hustleTax;
    L.cashTax = 0.10 + fedRate + cityInc; L.cashKeep = 1 - L.cashTax;
    // side hustle: invested after taxes from the age you're fully trained, for the years the student picks
    const hOpt = hustleOpts(careerOf()).find((o) => o.key === ch.hustle);
    const hHrs = [5, 10, 15, 20].includes(Number(ch.hustleHrs)) ? Number(ch.hustleHrs) : 10;
    const hYrs = clampAge(ch.hustleYrs, 1, Math.max(1, R - f.start), 5);
    const hMo = hOpt ? hOpt.rate * hHrs * 52 / 12 * L.hustleKeep : 0;
    // a side hustle can start at 18, while the student is still in school. What you keep after expenses and taxes
    // pays off your student loans first (money earned while in school goes to the loans when payments start), so you're
    // debt-free sooner and start investing your 20% + match sooner. Once the loans are gone, the side hustle money is invested.
    const hSave = HUSTLE_SAVE_OPTS.includes(Number(ch.hustleSave)) ? Number(ch.hustleSave) / 100 : 0.5;
    L.hustle = { opt: hOpt, hrs: hHrs, yrs: hYrs, monthly: hMo, save: hSave, delta: 0, freeAge: L.paid, toDebt: 0, invested: 0 };
    if (hOpt) {
      // the side hustle starts when your career starts and runs for the years you picked
      const s0 = Math.round(f.start * 12), hEnd = s0 + Math.round(hYrs * 12), fv = (amt, k) => (k < R * 12 ? amt * Math.pow(1 + i, R * 12 - k - 1) : 0);
      const bqH = Q.find((x) => x.type === "budget"), covF = bqH && hMo > 0 ? Math.min(1, budCover(bqH) / hMo) : 0; L.hustle.cover = covF * hMo; // the part that covers a short budget pays your bills
      const hAt = (k) => (k >= s0 && k < hEnd ? hMo * (1 - covF) * hSave * up(k / 12, 18) : 0); // the rest pays for living expenses and fun
      let pool = 0;
      let D = F.debt, toDebt = Math.min(pool, D), extraFV = 0, k = s0;
      D -= toDebt; if (pool > toDebt) extraFV += fv(pool - toDebt, s0);
      const r = F.rate / 100 / 12;
      while (D > 0.005 && k < s0 + 120) { const h = hAt(k); D = D * (1 + r) - L.Lp; const use = Math.min(h, Math.max(0, D)); D -= use; toDebt += use; if (h > use) extraFV += fv(h - use, k); k++; }
      const freeK = Math.min(k, Math.round(L.paid * 12));
      for (let m = Math.max(freeK, k); m < hEnd; m++) extraFV += fv(hAt(m), m); // after payoff, the side hustle money is invested
      L.hustle.freeAge = freeK / 12; L.hustle.toDebt = toDebt;
      L.hustle.delta = gsum((age) => L.MatNL(age) - L.Mat(age), freeK / 12, L.paid) + extraFV; // once debt-free early, you invest your full 20% + match instead of just what was left after the loan payment
    }
    // emergency fund: months of expenses (needs + wants, about 80% of take-home) saved in a money market
    // account at about 4% before investing starts; the fund stays there and counts toward net worth
    L.efExp = Exp0; // a month of living costs (needs + wants) from your budget
    L.efAmt = (m) => m * L.efExp;
    L.efSplit = false;
    L.efC = B.ef > 0 ? B.ef : Math.ceil(T0 * 0.05); // the emergency fund line in your budget
    L.efMonths = (m) => Math.ceil(L.efAmt(m) / L.efC);
    L.efTime = (m) => { const n = L.efMonths(m); return n < 12 ? `${n} months` : `${Math.floor(n / 12)} year${n >= 24 ? "s" : ""}${n % 12 ? ` ${n % 12} months` : ""}`; };
    // first: nothing goes to the 401(k) (so no match) until the fund is full; split: half of the 20% plus the full match keeps going in
    // while the fund fills, your emergency fund line goes to the money market instead of your 401(k) (you may lose some match)
    L.efund = (m) => { const t = L.efMonths(m) / 12; return L.efAmt(m) * Math.pow(1.04, R - L.start - t) - gsum((age) => { const s = L.Sat(age), s2 = Math.max(0, s - L.efC); return (s + Math.min(s, E * payUp(age))) - (s2 + Math.min(s2, E * payUp(age))); }, L.start, L.start + t); };
    // running balance of the emergency fund in a high-yield money market account (about 4% a year, paid monthly).
    // It fills from age L.free; if the student lives on it after losing their job, 4 months of living costs
    // plus COBRA come out of it.
    L.efM = Number(ch.lc_efund) || 0;
    L.efNeed40 = L.layHit ? 4 * (L.expAt(L.layA) + L.cobraMo) : 0;
    L.efBal = (age, useLayoff) => {
      if (!L.efM) return 0;
      // the goal keeps up with your living costs (up 3% a year), so you top it up when it falls short, and refill it after using it
      const c = L.efC, r = 0.04 / 12;
      let bal = 0;
      for (let k = Math.round(L.start * 12), e = Math.round(Math.min(age, R) * 12); k < e; k++) {
        const a = k / 12, tgt = L.efGoal(a);
        bal *= 1 + r;
        if (bal < tgt) bal += Math.min(c * up(a, L.start), tgt - bal);
        if (L.layHit && k === Math.round(L.layA * 12) && useLayoff !== false && ch.lc_layoff === "fund") bal -= Math.min(bal, L.efNeed40);
      }
      return bal;
    };
    L.efGoal = (age) => (L.efM ? L.efAmt(L.efM) * up(age, L.start) : 0);
    L.efFull = (age) => L.efM && L.efBal(age) >= L.efGoal(age) - 1;
    L.efUse40 = L.efM && L.layHit ? Math.min(L.efBal(L.layA, false), L.efNeed40) : 0; // what living on the fund after a layoff takes out of it
    // housing. Until you're married (or until you buy if you never marry): a shared apartment ($1,000 a month today)
    // or your own 1-bedroom. Married couples rent a 2-bedroom until they buy. Then: buy a condo, townhome, or
    // single-family home at the age you choose, or keep renting.
    const city = Object.assign({ value: 360000, tax: 0.012 }, cityOf()); // where the student chose to live on the start page
    // (8) once you own it, your home's value grows at your state's average since 1991 (FHFA House Price Index); your
    // property taxes and upkeep grow with it
    const APPR = city.appr || RAISE;
    // (6) your credit score (from how you use your first credit card) changes your mortgage and car loan rates
    const CRD = (window.EXAM_CREDIT || {})[ch.lc_cards] || null; L.credit = CRD;
    L.mortRate = (t) => MORT[t] + (CRD ? CRD.mort : 0);
    const apt = ch.aptType === "single" ? "single" : "share";
    const hType = ["condo", "town", "house", "rent"].includes(ch.homeType) ? ch.homeType : null;
    const buying = hType && hType !== "rent";
    const beds = [1, 2, 3, 4, 5].includes(Number(ch.homeBeds)) ? Number(ch.homeBeds) : hType === "condo" ? 2 : 3;
    const baths = [1, 1.5, 2, 2.5, 3, 3.5].includes(Number(ch.homeBaths)) ? Number(ch.homeBaths) : 2;
    const hAge = clampAge(ch.homeAge, L.start, R - 1, Math.max(L.start, L.fam.married ? L.fam.mAge + 2 : 32));
    const typeF = { condo: 0.65, town: 0.8, house: 1 }[hType] || 1;
    const bedF = { 1: 0.65, 2: 0.82, 3: 1, 4: 1.22, 5: 1.45 }[beds], bathF = { 1: 0.93, 1.5: 0.97, 2: 1, 2.5: 1.04, 3: 1.08, 3.5: 1.12 }[baths];
    const cityValue = cityData(city.name).value || city.value;
    const price0 = cityValue * typeF * bedF * bathF, priceB = price0 * Math.pow(1 + RAISE, hAge - 18);
    // housing budget: about 30% of gross pay (two incomes once married); only spending above it cuts what you invest
    const isWed = (age) => L.fam.married && age >= L.fam.mAge;
    const baseRent = (age) => 0.3 * F.salary / 12 * payUp(age) * (isWed(age) ? 2 : 1);
    // a 1-bedroom apartment in that city: Zillow's typical rent when data.js has it, otherwise an estimate from home values
    const rent1 = (age) => (cityData(city.name).rent1 || city.rent1 || 600 + cityValue * 0.0028) * up(age, 18);
    const shareRent = (age) => 1000 * K * ((city.rent2 || 2011) / (chiOf().rent2 || 2011)) * up(age, 18); // your half of a 2-bedroom, scaled to the city
    const rent2 = (age) => (city.rent2 || rent1(18) * 1.3) * up(age, 18); // a married couple rents a whole 2-bedroom (HUD)
    let rentMove = null; // age you had to move back in with roommates (couldn't afford your own 1-bedroom)
    const aptCost = (age) => (isWed(age) ? rent2(age) : apt === "single" && !(rentMove != null && age >= rentMove) ? rent1(age) : shareRent(age));
    const rentEnd = buying ? hAge : R;
    const mo = L.atHome ? Math.min(R, Math.max(L.start, L.homeTo)) : L.start; // move-out age
    const H = { apt, type: hType, buying, city, share: shareRent(mo), moveOut: mo, beds, baths, age: hAge, price0, priceB, delta: 0, rent1: rent1(mo), rent2: rent2(Math.max(L.start, L.fam.mAge || L.start)), budget: baseRent(mo) };
    // typical (median) price today in this city for each kind of home with these bedrooms and bathrooms
    H.prices = { condo: cityValue * 0.65 * bedF * bathF, town: cityValue * 0.8 * bedF * bathF, house: cityValue * bedF * bathF };
    H.takeHome = F.takeHome * up(hAge, L.start) * (isWed(hAge) ? 2 : 1);
    const sh = (age) => (isWed(age) ? 0.5 : 1); // married: housing is shared, and you count your half
    // your own 1-bedroom: if the rent above your housing budget is more than you have left to invest each month, the gap
    // goes on a credit card at 24%. Raises let you pay it back later (instead of investing). If the card hits its limit,
    // you have to move back in with roommates.
    // before you're married, your budget's rent line pays the rent (it rises 3% a year with the rest of your budget):
    // only rent above it comes out of what you invest. Living with your parents, the budget's rent is what you pay them,
    // so when you move out, the jump to apartment rent comes out of what you invest.
    const bqr = Q.find((q) => q.type === "budget"), bvr = bqr ? budVals(S.answers[bqr.id]) : {}, budRent = (bvr.rent > 0 ? bvr.rent : bqr && bqr.mins ? bqr.mins.rent : 0) || 0;
    const covered = (age) => (isWed(age) || !budRent ? baseRent(age) : budRent * Math.pow(1 + RAISE, Math.max(0, Math.floor(age - L.start))));
    const soloEnd = Math.min(rentEnd, L.fam.married ? L.fam.mAge : R), rentOver = (age) => Math.max(0, rent1(age) - covered(age));
    H.rentGap = apt === "single" && soloEnd > mo ? Math.max(0, rentOver(mo) - L.Sat(mo)) : 0;
    const rentCard = (method, live) => {
      const RC = { extra: 0, peak: 0, payoff: null, moved: null, left: 0 };
      if (!(H.rentGap > 0)) return RC;
      let cb = 0, moved = null, D = null, endAge = R; const cr = CARD_APR / 12;
      for (let k = Math.round(mo * 12), e = Math.round(R * 12); k < e; k++) {
        const age = k / 12, gk = Math.pow(1 + i, R * 12 - k - 1), gap = (age < soloEnd && moved == null ? rentOver(age) : 0) - L.Sat(age);
        cb *= 1 + cr;
        if (gap > 0) {
          if (cb + gap > CARD_LIMIT * up(age, 18)) { moved = age; RC.moved = age; if (live) rentMove = age; continue; }
          cb += gap; RC.extra -= gap * gk;
        } else if (cb > 0) { if (!D) D = debtPayer(method, age); const r = D.pay(cb, -gap, age); cb = r.bal; RC.extra += r.used * gk; }
        RC.peak = Math.max(RC.peak, cb);
        if (RC.payoff == null && cb < 1 && RC.peak > 0) { RC.payoff = age; endAge = age + 1 / 12; break; }
      }
      if (D) RC.extra -= D.after(endAge);
      RC.left = cb;
      return RC; };
    const RC = rentCard("avalanche", true);
    L.snow.rent = (() => { const s2 = rentCard("snowball", false); return s2.extra + s2.left - RC.extra - RC.left; })();
    L.mins.rent = (() => { const s2 = rentCard("min", false); return s2.extra + s2.left - RC.extra - RC.left; })();
    H.rentCard = RC;
    H.rentDelta = -gsum((age) => Math.max(0, aptCost(age) - covered(age)) * sh(age), mo, rentEnd) - RC.extra - RC.left;
    H.delta = H.rentDelta;
    if (buying) {
      // 30-year fixed at 7.2% or 15-year fixed at 6.5% (Freddie Mac, Dec. 2026)
      const term = ch.mortTerm === "15" ? 15 : 30; H.term = term;
      const dRaw = Number(ch.downPct), dpPct = dRaw >= 3 ? Math.min(100, Math.round(dRaw)) : 10, dp = dpPct / 100; H.downPct = dpPct; H.downPicked = dRaw >= 3; H.downLow = ch.downPct != null && dRaw > 0 && dRaw < 3;
      const pmiRate = pmiOf(dpPct); // mortgage insurance a year, as a share of the loan (less down = higher rate)
      const loan = priceB * (1 - dp), r = L.mortRate(term) / 100 / 12, n = term * 12, pmt = loan * r / (1 - Math.pow(1 + r, -n));
      const maint = 0.01, hoa = (HOA_FEE[hType] || 0); // condo and townhome HOA fees, in today's dollars (grow with inflation)
      const bal = (k) => (k >= n ? 0 : loan * (Math.pow(1 + r, n) - Math.pow(1 + r, k)) / (Math.pow(1 + r, n) - 1));
      let pmiMonths = 0; while (pmiRate > 0 && pmiMonths < n && bal(pmiMonths) > priceB * 0.8) pmiMonths++; // mortgage insurance (PMI) until you owe 80% of the price (you own 20%), then you ask the lender to drop it
      const cost = (age) => { const k = Math.round((age - hAge) * 12); return (k < n ? pmt : 0) + priceB * Math.pow(1 + APPR, Math.floor(age - hAge)) * (city.tax + 0.005 + maint) / 12 + hoa * up(age, 18) + (k < pmiMonths ? loan * pmiRate / 12 : 0); };
      const yrs = R - hAge, equity = priceB * Math.pow(1 + APPR, yrs) - bal(Math.round(yrs * 12));
      H.mortBalAt = (age) => (age < hAge || (H.card && H.card.sold != null && age >= H.card.sold) ? 0 : bal(Math.round((age - hAge) * 12)) * sh(age)); // what you still owe on the mortgage (your share)
      H.pmt = pmt; H.hoaNow = hoa * up(hAge, 18); H.monthly = cost(hAge); H.equity = equity; H.value = priceB * Math.pow(1 + APPR, yrs); H.appr = APPR; H.mortLeft = bal(Math.round(yrs * 12)); H.ownPart = sh(R - 0.01); H.buyBudget = baseRent(hAge);
      H.parts = [["Mortgage payment (principal + interest)", pmt], ["Property tax", priceB * city.tax / 12], ["Homeowners insurance", priceB * 0.005 / 12], ["Saving for repairs and improvements (1% of the home's value a year: a new furnace, roof, and so on)", priceB * maint / 12]]
        .concat(hoa ? [["HOA fees", hoa * up(hAge, 18)]] : [], pmiRate > 0 ? [[`Mortgage insurance (PMI), about ${(pmiRate * 100).toFixed(2).replace(/0$/, "")}% of the loan a year, until you own 20% (about ${Math.max(1, Math.round(pmiMonths / 12))} years)`, loan * pmiRate / 12]] : []);
      H.down = priceB * dp; H.closing = priceB * 0.03; H.mr = r; H.mn = n; H.otherMo = cost(hAge) - pmt - (pmiMonths > 0 ? loan * pmiRate / 12 : 0); // taxes, insurance, repairs, HOA
      H.moAt = (d) => { const ln = priceB * (1 - d / 100); return ln * r / (1 - Math.pow(1 + r, -n)) + ln * pmiOf(d) / 12 + H.otherMo; };
      H.pmiYrs = pmiMonths / 12; H.pmi = loan * pmiRate / 12; H.pmiRate = pmiRate;
      // 🏦 will a bank approve the mortgage? Lenders add the home's monthly cost (mortgage, taxes, insurance, PMI, HOA) to
      // every other monthly debt payment (student loans, car loans and leases, credit card minimums) and compare the total
      // with pay before taxes (both incomes once married, with the spouse's debts too). Most want this debt-to-income
      // ratio (DTI) at 43% or less (CFPB). Paying 100% cash needs no bank.
      {
        const DTI = 0.43, grossAt = (age) => baseRent(age) / 0.3;
        const carsAt = (age) => { let t = 0; ["me", "sp"].forEach((who) => { if (who === "sp" && !isWed(age)) return; let bs = []; try { bs = L.carBuys(L.carSegs(who), who); } catch (e) { bs = []; }
          bs.forEach((x) => { if (age < x.b - 1e-9 || !(x.pay > 0)) return; const k = Math.round((age - x.b) * 12); if (x.k === "lease" ? age < x.end - 1e-9 : x.loan && k < x.mos) t += x.pay; }); }); return t; };
        const loanAt = (age) => (F.debt > 0 && age >= L.start && age < L.paid ? B.loan : 0);
        const cardAt = (age) => { const b0 = ch.lc_cards === "carry" ? 6600 : ch.lc_cards === "spend" ? 25000 * Math.min(1, Math.max(0, (age - L.start) / 5)) : 0; return L.at(b0, age) * (0.22 / 12 + 0.01); }; // minimum payment: interest + 1% of the balance
        const spAt = (age) => { const Fm = L.fam; if (!isWed(age) || !Fm.spDebt) return 0; const end = Fm.spPaid != null ? Fm.spPaid : Fm.mAge + 10; return age < end ? (Fm.spPmt || 0) + (Fm.spDebt.card || 0) * (SPOUSE_DEBT.cardRate / 12 + 0.01) : 0; };
        const otherAt = (age) => carsAt(age) + loanAt(age) + cardAt(age) + spAt(age);
        const houseAt = (age, d, t) => { const pA = price0 * Math.pow(1 + RAISE, age - 18), lA = pA * (1 - d / 100), rr = L.mortRate(t) / 1200, nn = t * 12;
          return (d >= 100 ? 0 : lA * rr / (1 - Math.pow(1 + rr, -nn)) + lA * pmiOf(d) / 12) + pA * (city.tax + 0.005 + maint) / 12 + hoa * up(age, 18); };
        const okAt = (age, d, t) => d >= 100 || houseAt(age, d, t) + otherAt(age) <= DTI * grossAt(age) + 0.5;
        const g = grossAt(hAge), oth = otherAt(hAge), hm = houseAt(hAge, dpPct, term);
        const BK = { ok: okAt(hAge, dpPct, term), gross: g, house: hm, cars: carsAt(hAge), loan: loanAt(hAge), card: cardAt(hAge), sp: spAt(hAge), other: oth, limit: DTI * g, ratio: (hm + oth) / g, wed: isWed(hAge) };
        if (!BK.ok) {
          const per = (1 - dp) * (r / (1 - Math.pow(1 + r, -n)) + pmiRate / 12) + (city.tax + 0.005 + maint) / 12, room = BK.limit - oth - hoa * up(hAge, 18);
          BK.maxPrice = room > 0 ? room / per : 0; BK.maxToday = BK.maxPrice / Math.pow(1 + RAISE, hAge - 18);
          BK.minDown = null; for (let d = dpPct + 1; d <= 50; d++) if (okAt(hAge, d, term)) { BK.minDown = d; break; }
          BK.later = null; for (let a2 = hAge + 1; a2 <= Math.min(R - 1, hAge + 20); a2++) if (okAt(a2, dpPct, term)) { BK.later = a2; break; }
          BK.term30 = term === 15 && okAt(hAge, dpPct, 30);
          BK.noCar = BK.cars > 0 && hm + oth - BK.cars <= BK.limit + 0.5;
          BK.noCard = BK.card > 0 && hm + oth - BK.card <= BK.limit + 0.5;
        }
        H.bank = BK;
      }
      // buying a home later: the down payment is saved in the budget (closing costs come out of investments) (the whole amount, so the budget
      // doesn't change if you marry later; a spouse who helps just means you get there with money to spare)
      L.down0 = hAge > L.start + 0.5 ? { amt: H.down, age: hAge, name: { condo: "condo", town: "townhome", house: "house" }[hType] || "home" } : null;
      // once the mortgage is paid off, the payment you used to make gets invested
      const overAt = (age) => (Math.max(0, cost(age) - baseRent(age)) - (Math.round((age - hAge) * 12) >= n ? pmt : 0)) * sh(age);
      // can you afford it? Your share of what the home costs above your housing budget vs. what you have left to invest
      // each month. If it's more, the gap goes on a credit card at 24%. Raises (and a paid-off mortgage) let you pay the
      // card back later, instead of investing. If the card hits its limit, you have to sell the home and rent again.
      const capAt = (age) => (isWed(age) ? L.SatM(age) : L.Sat(age));
      H.gap = Math.max(0, overAt(hAge) - capAt(hAge));
      const homeCard = (method) => {
        const C = { extra: 0, peak: 0, payoff: null, sold: null, left: 0 };
        if (!(H.gap > 0)) return C;
        let bal = 0, D = null, endAge = R; const cr = CARD_APR / 12;
        for (let k = Math.round(hAge * 12), e = Math.round(R * 12); k < e; k++) {
          const age = k / 12, gk = Math.pow(1 + i, R * 12 - k - 1), gap = overAt(age) - capAt(age);
          bal *= 1 + cr;
          if (gap > 0) {
            if (bal + gap > CARD_LIMIT * up(age, 18)) { C.sold = age; break; }
            bal += gap; C.extra -= gap * gk; // borrowed, so it didn't come out of investing...
          } else if (bal > 0) { if (!D) D = debtPayer(method, age); const r = D.pay(bal, -gap, age); bal = r.bal; C.extra += r.used * gk; } // ...but paying it back does
          C.peak = Math.max(C.peak, bal);
          if (C.payoff == null && bal < 1 && gap <= 0 && C.peak > 0) { C.payoff = age; endAge = age + 1 / 12; break; }
        }
        if (D && C.sold == null) C.extra -= D.after(endAge);
        C.left = bal;
        return C; };
      const C = homeCard("avalanche");
      { const C2 = homeCard("snowball"); L.snow.home = C.sold == null && C2.sold == null ? C2.extra + C2.left - C.extra - C.left : 0; }
      { const C3 = homeCard("min"); L.mins.home = C.sold == null && C3.sold == null ? C3.extra + C3.left - C.extra - C.left : 0; }
      H.card = C;
      if (C.sold != null) {
        // forced sale: sell (6% selling costs), pay off the card from what you get, and rent again
        const s0 = C.sold, ks = Math.round((s0 - hAge) * 12), val = priceB * Math.pow(1 + APPR, Math.floor(s0 - hAge));
        const net = val * 0.94 - bal(ks);
        H.equity = 0; H.saleNet = net;
        H.buyDelta = (net * sh(s0) - C.left) * grow(R - s0) - priceB * (dp + 0.03) * sh(hAge) * grow(yrs) - gsum(overAt, hAge, s0) - C.extra
          - gsum((age) => Math.max(0, aptCost(age) - baseRent(age)) * sh(age), s0, R);
      } else {
        H.buyDelta = equity * sh(R - 0.01) - priceB * (dp + 0.03) * sh(hAge) * grow(yrs) - gsum(overAt, hAge, R) - C.extra - C.left;
      }
      H.delta += H.buyDelta;
    }
    L.home = H;
    // (10) the surprise bill: which one you get is luck. Furnace and water heater bills only come if you own a home then.
    { const a = Math.min(R - 1, billAge()), own = H.buying && a >= H.age && !(H.card && H.card.sold != null && a >= H.card.sold);
      const BL = (window.EXAM_BILLS || []).filter((b) => own || !b.home), b = BL.length ? BL[Math.floor(luck("bill") * BL.length)] : { id: "er", amt: 3000, text: "a trip to the emergency room leaves you with a", tail: "bill" };
      L.billA = a; L.bill = b; L.billAmt = b.amt;
      // a medical bill: your health plan pays most of it. You owe the deductible, then 20%, up to the out-of-pocket max.
      if (b.med) { const k = L.hp.planAt(ch.lc_hplan || "ppo", a), owe = L.hp.owe(k, b.amt), atMax = owe >= HPLAN[k].max - 0.5;
        L.billAmt = owe;
        L.bill = Object.assign({}, b, { text: `${b.text} ${L.m(L.at(b.amt, a))} bill. ` + (b.amt <= HPLAN[k].ded ? `That's less than your ${L.hp.names[k]}'s ${L.m(L.at(HPLAN[k].ded, a))} deductible, so you pay all of it. You owe` : `Your ${L.hp.names[k]} pays most of it: you pay the ${L.m(L.at(HPLAN[k].ded, a))} deductible${atMax ? ` and 20% of the rest, until you hit your ${L.m(L.at(HPLAN[k].max, a))} out-of-pocket max, the most you can owe in a year. You owe` : `, then 20% of the rest. You owe`}`), tail: "" }); } }
    // snowball vs. avalanche: what paying the smallest balance first costs you, compared with the highest rate first
    L.snowCost = -Math.max(0, L.snow.budget + L.snow.rent + L.snow.home);
    L.minCost = -Math.max(0, L.mins.budget + L.mins.rent + L.mins.home); // a 24% card always costs more than investing earns
    L.debtCount = 1 + (L.card.gap > 0 || H.rentGap > 0 || (H.buying && H.gap > 0) ? 1 : 0);
    // ---------- realism: 401(k) limit, taxes in retirement, Social Security, fees, lifestyle creep, shocks ----------
    {
      const RT = window.EXAM_RETIRE || {}, lim = RT.limit || { base: 24500, c50: 8000, c6063: 11250 };
      L.gsumAt = (fn, a, b, rr) => { const j = rr / 12; let t = 0; for (let k = Math.round(a * 12), e = Math.round(Math.min(b, R) * 12); k < e; k++) t += fn(k / 12) * Math.pow(1 + j, R * 12 - k - 1); return t; };
      const own = (age) => (age >= L.start ? L.Sat(age) : 0), matchOf = (age) => (age >= L.start ? Math.min(L.Sat(age), E * payUp(age)) : 0);
      // 401(k) yearly limit, rising with prices; anything over it goes to a regular investing account (15% tax on its gains)
      L.limitYr = (age) => (lim.base + (age >= 60 && age <= 63 ? lim.c6063 : age >= 50 ? lim.c50 : 0)) * Math.pow(1 + RAISE, Math.max(0, Math.floor(age - 18)));
      const over = (age) => Math.max(0, own(age) - L.limitYr(age) / 12);
      // above the 401(k) limit: a Roth IRA first (2026: $7,500 a year, $1,100 more from age 50, rising with prices; grows
      // tax-free), then a regular investing account (15% tax on its gains)
      const ira = RT.ira || { base: 7500, c50: 1100 };
      L.iraYr = (age) => (ira.base + (age >= 50 ? ira.c50 : 0)) * Math.pow(1 + RAISE, Math.max(0, Math.floor(age - 18)));
      const overT = (age) => Math.max(0, over(age) - L.iraYr(age) / 12);
      L.overFV = gsum(overT, L.start, R); L.overIn = L.gsumAt(overT, L.start, R, 0);
      L.overAge = null; for (let a = L.start; a < R; a++) if (over(a) > 0) { L.overAge = a; break; }
      L.overTAge = null; for (let a = L.start; a < R; a++) if (overT(a) > 0) { L.overTAge = a; break; }
      L.overCost = 0.15 * Math.max(0, L.overFV - L.overIn);
      L.ownMax = 0; for (let a = L.start; a < R; a++) L.ownMax = Math.max(L.ownMax, own(a) * 12 / Math.pow(1 + RAISE, Math.max(0, Math.floor(a - 18))));
      // Social Security (2026 formula) on your top 35 years of pay, in today's dollars
      const c = careerOf(), yrs = Math.max(0, Math.floor(R - f.start)), pays = [];
      for (let y = 0; y < yrs; y++) pays.push(Math.min(RT.ssBase || 184500, payReal(c, y) * degMult(f.start + y)));
      pays.sort((a, b) => b - a);
      const aime = pays.slice(0, 35).reduce((t, x) => t + x, 0) / 35 / 12, bp = RT.bend || [1286, 7749];
      const pia = 0.9 * Math.min(aime, bp[0]) + 0.32 * Math.max(0, Math.min(aime, bp[1]) - bp[0]) + 0.15 * Math.max(0, aime - bp[1]);
      const claim = Math.min(70, Math.max(62, R)), adj = { 62: 0.7, 63: 0.75, 64: 0.8, 65: 0.8667, 66: 0.9333, 67: 1, 68: 1.08, 69: 1.16, 70: 1.24 }[claim];
      L.ss = { aime, pia, claim, mo: pia * adj };
      // Illinois teachers: a TRS Tier 2 pension instead of Social Security for teaching. 2.2% of final average salary
      // (the last 8 years, capped at $129,192 in 2026; the cap rises about half as fast as prices) for each year taught,
      // up to 75%. Full at 67 with 10 years; from 62, 6% less for each year before 67. Today's dollars.
      L.pension = null;
      // Chicago police and firefighters (Tier 2): 2.5% of final average salary (the last 8 years, capped at $141,408 in
      // 2025, rising about half as fast as prices) for each year of service, up to 75%. Full at 55 with 10 years; from
      // 50, 6% less for each year before 55 (Public Act 104-0065). Today's dollars.
      const PK = penKind(); L.penKind = PK;
      if (PK) {
        const P = PK === "trs" ? { cap: 129192, per: 0.022, full: 67, early: 62 } : { cap: 141408, per: 0.025, full: 55, early: 50 };
        const ty = Math.max(0, Math.floor(R - f.start)), last = [];
        for (let y = Math.max(0, ty - 8); y < ty; y++) last.push(payReal(c, y) * degMult(f.start + y));
        const capR = P.cap * Math.pow(1.015 / (1 + RAISE), Math.max(0, R - 18)), fas = Math.min(last.reduce((t, x) => t + x, 0) / Math.max(1, last.length), capR);
        const start = Math.max(R, P.early), pct = Math.min(0.75, P.per * ty), red = start >= P.full ? 1 : 1 - 0.06 * (P.full - start);
        L.pension = ty >= 10 ? { kind: PK, yrs: ty, pct, fas, start, full: P.full, per: P.per, mo: fas * pct * red / 12 } : null;
      }
      // tax rates: now, on a dollar put into a traditional 401(k) (federal + state, mid-career pay in today's dollars),
      // and in retirement, on the 4% you take out each year on top of Social Security (today's brackets)
      const T = window.EXAM_TAX, mar = L.fam && L.fam.married, real = Math.pow(1 + RAISE, R - 18);
      const W = (RT.withdraw || 0.04) * L.base / real, ssTaxed = 12 * L.ss.mo * 0.85;
      const fed = (x) => (mar ? T.federalMFJ(2 * x) / 2 : T.federal(x));
      L.retState = stateCode(cityOf()) === "IL" ? 0 : (cityOf().inc || 0); // Illinois doesn't tax retirement income
      L.retTax = W > 0 ? Math.max(0, (fed(W + ssTaxed) - fed(ssTaxed)) / W) + L.retState : 0;
      const mid = payReal(c, Math.floor((R - f.start) / 2)), th = F.takeHomeOf;
      L.nowTax = th ? Math.max(0, Math.min(0.6, 1 - 12 * (th(mid + 1000) - th(mid)) / 1000 - (mid < T.ssBase ? window.EXAM_PAYROLL.dec : window.EXAM_PAYROLL.medicare / 100))) : 0.22;
      L.ownFV = gsum(own, L.start, R); L.matchFV = gsum(matchOf, L.start, R);
      L.tradEff = L.ownFV * ((1 - L.retTax) / (1 - L.nowTax) - 1);
      L.matchTax = L.matchFV * L.retTax;
      // a financial advisor's 1% a year comes out of your growth
      L.advisorEff = L.gsumAt(L.Mat, L.start, R, rate - 0.01) - gsum(L.Mat, L.start, R);
      // lifestyle creep: spend a share of every raise above prices instead of investing it
      L.creep = (sh) => -gsum((age) => { if (age < L.start) return 0; const cu = colUp(age), realUp = L.th(age) / (T0 * cu), s = L.Sat(age), x = Math.min(s, Exp0 * cu * sh * Math.max(0, realUp - 1)), e = E * payUp(age), s2 = s - x; return (s + Math.min(s, e)) - (s2 + Math.min(s2, e)); }, L.start, R);
      // car repair a few years into your career
      L.carAge = CP.age != null ? Math.min(R - 1, L.carStart + 3) : Math.min(R - 1, Math.max(L.free + 3, 30)); // a few years after you get your first car
      // out of work at 55 for 8 months, then a job that pays 10% less
      // only some workers: about 28% of stable, longtime workers are laid off between 50 and retirement (ProPublica and
      // the Urban Institute, 2018, Health and Retirement Study); this student's luck decides
      // students who retire at 55 or 56 face the same chance at 45 instead
      L.layAge = R > 56 ? 55 : 45;
      L.lay55hit = R > L.layAge + 1 && luck("layoff55") < ((RT.layoff55Odds) || 0.28);
      L.cobraMo55 = HL.fullSingle / 12 * 1.02 * Math.pow(1 + HL.growth.premium, L.layAge - 18);
      L.lay55 = (how) => {
        const a = L.layAge, b = a + 8 / 12, need = 8 * L.expAt(a), gap = gsum(L.Mat, a, b), cobra = 8 * L.cobraMo55 * grow(R - b);
        const cut = gsum((age) => L.Mat(age) - L.Mpay(age, payUp(age) * 0.9), b, R);
        if (how === "cashout") return -gap - cobra - cut - (need / L.cashKeep) * grow(R - a);
        const fund = Math.min(need, L.efBal ? L.efBal(a) : 0);
        return -gap - cobra - cut - fund * Math.pow(1.04, R - a) - L.cardCost(Math.max(0, need - fund), b);
      };
    }
    // what you owe at an age: student loans, car loans (yours and your spouse's), and the mortgage
    L.carDebtAt = (age) => {
      let t = 0;
      ["me", "sp"].forEach((who) => { let buys = []; try { buys = L.carBuys(L.carSegs(who), who); } catch (e) { buys = []; }
        buys.forEach((x) => { if (!x.loan || age < x.b - 1e-9) return; const k = Math.round((age - x.b) * 12); if (k >= x.mos) return;
          const r = (x.k === "new" ? APRn : APRu) / 1200, g = Math.pow(1 + r, k); t += Math.max(0, (x.net - (x.down || 0)) * g - x.pay * (g - 1) / r); }); });
      return t;
    };
    L.debtAt = (age) => { const loan = age >= L.start ? loanBalAt(age) : 0, car = L.carDebtAt(age), mort = L.home && L.home.buying && L.home.mortBalAt ? L.home.mortBalAt(age) : 0;
      return { loan, car, mort, total: loan + car + mort }; };
    L.loanFreeAge = L.paid;
    L.payNow = (age) => payAt(L, age).pay; // your own take-home pay a month
    L.payAll = (age) => payAt(L, age);
    // cash on hand: the budget's big-purchase savings (high-yield savings, about 3.5%) at an age, after the home down
    // payment and earlier car down payments come out of it. The emergency fund is never used for these.
    L.bigCashAt = (age, skipB) => {
      const bq = Q.find((x) => x.type === "budget"), mo = bq ? Math.max(0, budVals(S.answers[bq.id]).big || 0) : 0, out = [], H = L.home || {};
      if (H.buying && H.age > L.start + 0.5) out.push([H.age, H.down]);
      ["me", "sp"].forEach((who) => { let bs = []; try { bs = L.carBuys(L.carSegs(who), who); } catch (e) { bs = []; } bs.forEach((x) => { const amt = x.down > 0 ? x.down : !x.loan && x.k !== "lease" && x.k !== "share" ? x.net : 0; if (amt > 0 && !(skipB != null && Math.abs(x.b - skipB) < 1e-6)) out.push([x.b, amt * (who === "sp" ? 0.5 : 1)]); }); });
      const bk = String(ch.lc_bonus || ""), bh = bk === "bigall" ? 2 : bk.split("_").filter((x) => x === "big").length; // bonus put in big-purchase savings
      if (bh > 0 && L.bonus) out.push([L.bonus.age, -L.at(L.bonus.amt / 2, L.bonus.age) * bh]);
      let bal = 0; const r = 0.035 / 12;
      for (let k = Math.round(L.start * 12), e = Math.round(age * 12); k < e; k++) { bal = bal * (1 + r) + mo; out.forEach(([b, amt]) => { if (Math.round(b * 12) === k + 1) bal -= amt; }); }
      return bal; };
    return L;
  }
  function clampAge(v, lo, hi, def) { v = Math.round(Number(v)); return Number.isFinite(v) && v >= lo && v <= hi ? v : Math.min(hi, Math.max(lo, def)); }
  function famKidAges(n, ch, R) { const m = clampAge(ch.marryAge, 18, R - 1, 28), out = []; for (let k = 0; k < n; k++) out.push(clampAge((ch.kidAges || [])[k], 16, 50, Math.min(50, (ch.lc_marry && ch.lc_marry !== "no" ? m : 28) + 2 + 3 * k))); return out; }
  function lifeResult() {
    const G = styleRate(), L8 = lifePlan(G); if (!L8) return null; // your 401(k) grows at your investment style's rate
    const ch = S.choices || {}, L = L8;
    const order = (id) => QALL.findIndex((q) => q.id === id);
    const items = CHOICES.slice().filter(showChoice).sort((x, y) => d1Age(x) - d1Age(y) || D1_AGES.indexOf(x.id) - D1_AGES.indexOf(y.id) || order(x.after) - order(y.after)).map((c) => {
      if (c.hustle) {
        if (!ch.hustle) return { c, opt: null, delta: 0 };
        const H = L.hustle;
        if (!H.opt) return { c, opt: { key: "none", label: "No side hustle", note: "That's fine: your main job and your 20% can still get you there. A side hustle is a way to get there faster." }, delta: 0 };
        return { c, opt: { key: H.opt.key, label: `${H.opt.name}, ${H.hrs} hours a week for ${H.yrs} ${H.yrs === 1 ? "year" : "years"}`, note: hustleNote(L) }, delta: H.delta };
      }
      if (c.home) {
        if (!ch.aptType && !ch.homeType) return { c, opt: null, delta: 0 };
        if (L.fam.married && !ch.homeType) return { c, opt: null, delta: 0 }; // married: must buy a home or rent an apartment
        const H = L.home, nm = { condo: "condo", town: "townhome", house: "single-family home" }[H.type];
        if (H.buying && !H.downPicked && !lcDone(c)) return { c, opt: null, delta: 0 }; // must choose a down payment
        if (H.buying && H.bank && !H.bank.ok && !lcDone(c)) return { c, opt: null, delta: 0 }; // the bank must approve the mortgage first
        const first = H.apt === "single" ? `my own 1-bedroom in ${H.city.name}` : `a shared apartment in ${H.city.name}`;
        const label = H.buying ? `Rent ${first}, then buy a ${H.beds} bed, ${H.baths} bath ${nm} at age ${H.age} (about ${L.m(H.priceB)}, ${H.downPct === 100 ? "paid in cash" : `${H.downPct}% down, ${H.term}-year mortgage`})` : `Rent ${first}${L.fam.married ? ", then a 2-bedroom once married" : ""}, and never buy`;
        const HC = H.card || {};
        const cardNote = H.buying && H.gap > 0 ? (HC.sold != null ? ` 💳 You couldn't afford it: the gap went on a credit card at ${Math.round(CARD_APR * 100)}%, and at about age ${Math.floor(HC.sold)} the card hit its limit, so you had to sell the home and rent again.` : ` 💳 You couldn't afford it: about ${L.m(H.gap)} a month went on a credit card at ${Math.round(CARD_APR * 100)}%. The balance peaked at about ${L.m(HC.peak)}${HC.payoff != null ? ` and was paid off at about age ${Math.floor(HC.payoff)}` : ""}, and paying it back took money away from investing.`) : "";
        const RCn = H.rentCard || {};
        const rentNote = H.apt === "single" && H.rentGap > 0 ? ` 💳 You couldn't afford your own 1-bedroom: about ${L.m(H.rentGap)} a month went on a credit card at ${Math.round(CARD_APR * 100)}%${RCn.moved != null ? `, and at about age ${Math.floor(RCn.moved)} the card hit its limit, so you moved back in with roommates` : ""}. The balance peaked at about ${L.m(RCn.peak)}${RCn.payoff != null ? ` and was paid off at about age ${Math.floor(RCn.payoff)}` : ""}.` : "";
        const note0 = H.buying ? (HC.sold != null ? `About ${L.m(H.monthly)} a month at first.${cardNote}` : `About ${L.m(H.monthly)} a month at first. ${H.age + H.term < L.R ? `The mortgage is paid off at age ${H.age + H.term}, and then you invest what you used to pay each month. ` : "The mortgage payment stays the same while your pay grows. "}You own a home worth about ${L.m(H.equity)} on Retirement Day.${cardNote}`) : L.fam.married ? "You rent your own 2-bedroom once you're married. Rent goes up every year, and you never build home equity." : "Rent goes up every year, and you never build home equity.";
        const note = note0 + rentNote;
        return { c, opt: { key: "home", label, note }, delta: H.delta };
      }
      if (c.vacation) {
        if (!L.vacChosen) return { c, opt: null, delta: 0 };
        const Y = L.vacYrs, lbl = (y) => (VAC_FREQ.find((o) => o[0] === y) || [0, "Never"])[1].toLowerCase();
        const label = `Staycations ${lbl(Y.stay)}, U.S. trips ${lbl(Y.us)}, trips abroad ${lbl(Y.intl)}`;
        const none = !Y.stay && !Y.us && !Y.intl;
        return { c, opt: { key: "vac", label, note: none ? "No trips: your wants money goes to everyday fun." : "Trips come out of your wants first; what your wants can't cover comes out of investing." }, delta: L.vacEff() };
      }
      if (c.kids) {
        if (ch.kids == null) return { c, opt: null, delta: 0 };
        const F = L.fam, sp = { work: "my spouse keeps working", k5: "my spouse stays home until our youngest starts kindergarten", home: "my spouse stays home for good" };
        const label = F.kids ? `${F.kids} ${F.kids === 1 ? "child" : "children"}, born when I'm ${F.kAges.join(", ")}${F.married ? `; ${sp[F.spouse]}` : ""}; ${{ wants: "we cut wants first", half: "we cut wants in half", invest: "we kept our wants and invested less" }[ch.kidPay || "invest"].replace(/^we/, F.married ? "we" : "I").replace("our", F.married ? "our" : "my")}` : "No kids";
        const note = !F.kids ? "Fewer costs means more to invest. Kids are a choice about the life you want, not just money." : F.married && F.spouse !== "work" ? "A parent at home saves child-care costs, but the family invests less while one income is missing." : "Kids cost a lot, but families who keep investing still grow their money for decades.";
        const out = [{ c, opt: { key: "kids", label, note }, delta: F.kids$ }];
        const co = F.kids && COLLEGE_OPTS.find((o) => o[0] === F.college);
        if (co) out.push({ c: { id: "college", emoji: "🎓", title: "Kids' college" }, opt: { key: co[0], label: co[1], note: co[2] }, delta: F.college$ });
        return out;
      }
      // raises: until the student says how they'll spend them, don't assume they invest them (count them as spent)
      if (c.id === "lc_creep" && !ch[c.id]) return { c, opt: null, delta: L.creep(1) };
      const key = ch[c.id], opt0 = (optsOf(c, L) || []).find((o) => o.key === key);
      const opt = opt0 && typeof opt0.note === "function" ? Object.assign({}, opt0, { note: opt0.note(L) }) : opt0; // a note can depend on the student's plan
      return { c, opt, delta: opt ? opt.eff(L) : 0 };
    }).flat();
    const raiseItem = { c: { id: "raise", emoji: "📈", title: "Yearly raises" }, opt: { label: (() => { const c = careerOf(), yr = L8.R - L8.start, uc = (S.choices || {}).lc_union, UNI = L8.union && (uc === "union" || uc === "non") ? L8.union : null;
      // the union life choice sets the starting pay and the raises
      const rate = UNI ? (uc === "union" ? UNI.rU : UNI.rN) : raiseRate(c), sal0 = UNI ? (uc === "union" ? UNI.payU : UNI.payN) : c.salary, contract = UNI ? uc === "union" : hasContract(c);
      const pA = (y) => sal0 * careerMult(c, y) * Math.pow(1 + rate, Math.floor(y)), pR = (y) => sal0 * careerMult(c, y) * Math.pow((1 + rate) / (1 + RAISE), Math.floor(y));
      return `Your pay goes up about ${(rate * 100).toFixed(1)}% a year (${contract ? `set by ${UNI ? "your" : "a"} union contract` : "no contract, so raises are up to your employer; prices rise about 3% a year"}), plus raises as you gain experience${isTeacher(c) ? " (the steps on a teachers' salary schedule)" : ""}: about ${money0(Math.round(pA(10)))} a year after 10 years and ${money0(Math.round(pA(yr)))} by retirement (${money0(Math.round(pR(yr)))} in today's dollars). Each raise is taxed at your top tax bracket, and a big enough raise moves you into a higher one, so your take-home pay grows a little slower than your pay. Rising living costs eat into each raise too, so only the part of your raises above 3% (after taxes) is left over. How much of that you invest is up to you: see “Upgrade your lifestyle?”.`; })() }, delta: L8.base - L8.flat, auto: true };
    const HL0 = window.EXAM_HEALTH || {}, RH = L8.retireHealth, hp = L8.health;
    const healthItem = { c: { id: "health", emoji: "🩺", title: "Health & dental care" }, opt: { label: `Health and dental insurance (${money0(hp.prem)} a month) comes out of your pay, and you budget ${money0(Math.round(hp.oop))} a month for copays, prescriptions, and the dentist. Premiums rise about ${Math.round(HL0.growth.premium * 100)}% a year, faster than most raises, so by age ${L8.R} your health care costs about ${money0(Math.round(hp.at(L8.R) / 12))} a month. The extra comes out of what you invest.` }, delta: -hp.squeeze, auto: true };
    const retHealthItem = { c: { id: "rhealth", emoji: "🏥", title: "Health care in retirement" }, opt: { label: `${RH.bridgeYrs ? `You retire before Medicare starts at 65, so you buy your own health and dental insurance for ${RH.bridgeYrs} year${RH.bridgeYrs === 1 ? "" : "s"} (about ${money0(Math.round(RH.bridge))}). ` : ""}After 65, Medicare doesn't cover everything: Fidelity estimates ${money0(RH.ppl === 2 ? HL0.retire.couple : HL0.retire.single)} for ${RH.ppl === 2 ? "a couple" : "one person"} retiring today, about ${money0(Math.round(RH.after65))} by the time you retire. You set this aside from your savings on Retirement Day.` }, delta: -RH.total, auto: true };
    const RT0 = window.EXAM_RETIRE || {}, lim0 = (RT0.limit || {}).base || 24500;
    const plan = planOf(careerOf());
    const k401Item = { c: { id: "k401", emoji: "🏦", title: `${plan} limit and taxes` }, opt: { label: `Your own money goes into a Roth ${plan}: you put it in after taxes (it comes out of your take-home pay), so it comes out tax-free in retirement. You can put up to ${money0(lim0)} a year into it in 2026 (more after age 50), and the limit rises with prices. ${L8.overAge != null ? `You hit the limit at age ${L8.overAge}, so the extra goes into a Roth IRA first (up to $7,500 a year in 2026, $8,600 after 50; it also grows tax-free)${L8.overTAge != null ? `, and from age ${L8.overTAge} anything above that goes into a regular investing account, where you pay 15% tax on its gains` : ""}.` : `Your most in a year is about ${money0(Math.round(L8.ownMax))} (today's dollars), so you never hit the limit.`} ${L8.E > 0 ? "Your employer's match goes in before taxes, so you pay income tax on it when you" : "(Your job has no employer match.) Any match would go in before taxes, so it would be taxed when you"} take it out: about ${Math.round(L8.retTax * 100)}% on what you withdraw${L8.retState ? "" : " (Illinois doesn't tax retirement income)"}.` }, delta: -(L8.overCost + L8.matchTax), auto: true };
    const CD = L8.card || {};
    const cardItem = CD.gap > 0 ? { c: { id: "card", emoji: "💳", title: "Credit card debt" }, opt: { label: `Your budget${budAt() ? " " + budAt() : ""} spends ${money0(Math.round(CD.gap))} a month more than you take home, so it went on a credit card at about ${Math.round(CARD_APR * 100)}% interest. That is not good. ${CD.maxed ? `At about age ${Math.floor(CD.cutAge)} the card hit its limit (about ${money0(CARD_LIMIT)} in today's dollars), so you had to cut back to what you earn, and you stopped investing to pay it off.` : `By about age ${Math.floor(CD.cutAge)}, raises${L8.paid <= CD.cutAge ? " and paying off your student loans" : ""} finally covered the gap, and you put all of your investing money toward the card until it was paid off.`} The balance peaked at about ${money0(Math.round(CD.peak))}${CD.payoff != null ? ` and was paid off at about age ${Math.floor(CD.payoff)}` : `, and you still owed about ${money0(Math.round(CD.left))} when you retired`}. Every dollar that went to the card and its interest was a dollar you couldn't invest.` }, delta: -CD.cost, auto: true } : null;
    const total = L8.flat + raiseItem.delta + healthItem.delta + retHealthItem.delta + k401Item.delta + (cardItem ? cardItem.delta : 0) + items.reduce((t, x) => t + x.delta, 0);
    return { L, L8, items: [raiseItem, healthItem, ...(cardItem ? [cardItem] : []), ...items, k401Item, retHealthItem], total };
  }
  // net worth can be negative (you owe more than you own). In real life lenders cut you off long before debt grows
  // without limit, so debt stops at about one year of pay; past that come collections and often bankruptcy.
  // net worth at an age along the way (an estimate): your budget plan's balance by then, plus each choice made by then,
  // counted as if its effect built up evenly from its age to Retirement Day. At Retirement Day it equals the full total.
  function nwAt(t, LR) {
    LR = LR || lifeResult(); if (!LR) return 0;
    const L = LR.L, R = L.R, i = styleRate() / 12, ann = (y) => (y > 0 ? (Math.pow(1 + i, 12 * y) - 1) / i : 0);
    if (t >= R) return netWorth(LR).nw;
    let v = L.flatAt(t);
    LR.items.forEach((x) => { if (!x || !x.delta) return; const id = (x.c && x.c.id) || "";
      const a = CHOICES.includes(x.c) ? choiceAge(x.c, L) : /ret/i.test(id) ? R : L.start;
      if (t > a && R > a) v += x.delta * ann(t - a) / ann(R - a); });
    return v;
  }
  window.examChoices = () => (S && S.choices) || {};
  // the wants the student picked in setup, one by one, for the money check-ins ("what will you cut back on?")
  // per: week / month / year = a count of times; amt = dollars a month (cut by a percent); sub = a subscription (keep or cancel)
  function wantItems() {
    const W = window.EXAM_MORE_WANTS || {}, it = [];
    if (S.eatOut) it.push({ k: "eat", name: "🍔 Meals out", per: "week", n: S.eatOut, price: eatMeal() });
    if (S.drinks) it.push({ k: "drinks", name: "🍺 Drinks out", per: "week", n: S.drinks, price: drinkEach() });
    if (mwN("delivery")) it.push({ k: "delivery", name: "🛵 Delivery orders", per: "month", n: mwN("delivery"), price: eatMeal() + (W.deliveryFee || 9.3) });
    if (S.sports) it.push({ k: "sports", name: "🏟️ Sporting events", per: "year", n: S.sports, price: EVT().sport });
    if (S.concerts) it.push({ k: "concerts", name: "🎤 Concerts", per: "year", n: S.concerts, price: EVT().concert });
    if (mwN("dates")) it.push({ k: "dates", name: "❤️ Dates", per: "month", n: mwN("dates"), price: W.date || 60 });
    if (mwN("out")) it.push({ k: "out", name: "🎳 Going out with friends", per: "month", n: mwN("out"), price: W.out || 25 });
    if (mwN("rides")) it.push({ k: "rides", name: "🚗 Rideshares", per: "month", n: mwN("rides"), price: W.ride || 20 });
    if (mwN("games")) it.push({ k: "games", name: "🎮 Video games", per: "amt", n: mwN("games") });
    if (mwN("shop")) it.push({ k: "shop", name: "👟 Shopping beyond the basics", per: "amt", n: mwN("shop") });
    if (mwN("care")) it.push({ k: "care", name: "💅 Personal care extras", per: "amt", n: mwN("care") });
    subsList().forEach((x) => it.push({ k: "s_" + x.id, name: "📺 " + x.name, per: "sub", n: 1, price: x.price }));
    const listed = it.reduce((t, x) => t + itemMo(x, x.n), 0), other = Math.max(0, Math.round((budPlan().wants || 0) - listed));
    if (other >= 5) it.push({ k: "other", name: "🛍️ Other wants in your budget", per: "amt", n: other });
    return it;
  }
  const itemMo = (x, c) => (x.per === "week" ? c * x.price * 52 / 12 : x.per === "month" ? c * x.price : x.per === "year" ? c * x.price / 12 : x.per === "amt" ? x.n * c / 100 : c * x.price);
  const fullOf = (x) => (x.per === "amt" ? 100 : x.n); // the "count" when nothing is cut (amt items: 100% kept)
  // how many of an item you keep after the check-in at age A (earlier check-ins' cuts carry forward)
  const keptAt = (x, A, upTo) => { const ch = S.choices || {}; let n = fullOf(x);
    [30, 40, 50].forEach((B) => { if (B > A || (!upTo && B === A)) return; if (!/^up/.test(ch["lc_check" + B] || "")) return; const v = ch["c" + B + x.k]; if (v != null && v !== "") n = Math.min(n, Number(v)); });
    return n; };
  // monthly cut at a check-in, in first-budget (today's) dollars
  const cutMo = (A) => wantItems().reduce((t, x) => t + Math.max(0, itemMo(x, keptAt(x, A, false)) - itemMo(x, keptAt(x, A, true))), 0);
  window.examWantItems = () => wantItems().map((x) => Object.assign({}, x, { mo: (c) => itemMo(x, c), full: fullOf(x) }));
  window.examKept = (k, A, upTo) => { const x = wantItems().find((y) => y.k === k); return x ? keptAt(x, A, upTo) : 0; };
  window.examCutMo = (A) => { try { return cutMo(A); } catch (e) { return 0; } };
  window.examLocked = (id) => !!(S && S.choices && S.choices.final && S.choices.final[id]);
  window.examMeal = () => { try { return eatMeal(); } catch (e) { return 20; } };
  window.examNwAt = (t) => { try { return nwAt(t); } catch (e) { return 0; } };
  function netWorth(LR) {
    const t = LR.total, L = LR.L, cap = window.EXAM_FINANCE(careerOf()).salary * L.payUp(L.R);
    return { nw: Math.max(t, -cap), raw: t, capped: t < -cap, cap };
  }
  // monthly take-home pay at an age, for the student and (once married) the spouse. A spouse who stays home with the
  // kids earns nothing then, and goes back at the pay they had when they left.
  function payAt(L, age) {
    const Fm = L.fam || {}, wed = Fm.married && age >= Fm.mAge && !(L.divorced && age >= L.divAge);
    const out = { pay: age >= L.start ? Math.round(L.th(age, null, wed)) : 0, wed: !!wed };
    if (wed) {
      const ks = Fm.kids ? Fm.kAges || [] : [], first = ks.length ? Math.min(...ks) : null, y5 = ks.length ? Math.max(...ks) + 5 : null;
      const home = first != null && age >= first && (Fm.spouse === "home" || (Fm.spouse === "k5" && age < y5));
      out.spHome = home;
      out.spPay = home ? 0 : Math.round(L.th(Fm.spouse === "k5" && first != null && age >= y5 ? age - (y5 - first) : age, null, true));
    }
    return out;
  }
  // the age a life choice happens (marriage and kids at the age the student picked)
  function choiceAge(c, L) {
    if (c.id === "lc_marry" && L.fam && L.fam.married) return L.fam.mAge;
    if (c.kids && L.fam && L.fam.kids && L.fam.kAges && L.fam.kAges.length) return Math.min(...L.fam.kAges);
    return Math.round(d1Age(c));
  }
  // Retirement Day net worth (your half if married) with the choices as they stand now, cached until something changes
  const dcCache = { key: "", nw: 0 };
  function debtCheck() {
    const k = JSON.stringify([S.choices, S.answers, S.career, S.retireAge, S.style, S.city, S.eatOut, S.drinks, S.subs, S.sports, S.concerts, S.mw, S.carAge, S.vacSetup]);
    if (dcCache.key !== k) { const r = lifeResult(); dcCache.key = k; dcCache.nw = r ? netWorth(r).nw : 0; }
    return dcCache.nw;
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("[data-adjbud]");
    if (a) { S.returnTo = a.dataset.adjbud; save(); const b = STEPS.findIndex((x) => x.kind === "q" && x.q.type === "budget"); if (b >= 0) { S.stepAt = STEPS[b].id; save(); applyStep(true); }
      const q = Q.find((x) => x.type === "budget"), live = q && $("budlive-" + q.id); if (live) live.innerHTML = budgetLive(q); return; }
    const ro = e.target.closest && e.target.closest("[data-reopen]");
    if (ro) { const ids = ro.dataset.reopen.split(","); S.choices = Object.assign({}, S.choices || {}); S.choices.final = Object.assign({}, S.choices.final || {}); ids.forEach((id) => delete S.choices.final[id]);
      save(); render(); const i = STEPS.findIndex((x) => x.id === ids[0]); if (i >= 0) goStep(i); return; }
    const r = e.target.closest && e.target.closest("[data-retstep]");
    if (r) { const i = STEPS.findIndex((x) => x.id === r.dataset.retstep); if (budMinMiss()) return budGateStop(); delete S.returnTo; save(); const bq = Q.find((x) => x.type === "budget"), bl = bq && $("budlive-" + bq.id); if (bl) bl.innerHTML = budgetLive(bq); refreshChoices(); if (i >= 0) goStep(i); }
  });
  // marriage or a new baby: a chance to switch health plans
  // a student without a car can get one at a life event (they pick the car, new/used/lease, and how to pay on the car card)
  // which car (it has to seat your family at that age) and how you'll pay: on the car card, and wherever a car can be bought
  // a down payment on a car loan, from cash on hand (big-purchase savings), never from the emergency fund
  function carDownInfo(L, age, n, who) {
    const sp = who === "sp", W = CAR_WHO[sp ? "sp" : "me"], ch = S.choices || {}, fD = n ? W.down(n) : "carDown", fM = n ? W.model(n) : "carModel";
    const k = ch[n ? W.id(n) : "lc_car"], mi = ch[fM] == null ? null : Number(ch[fM]);
    if (!L || !L.carModels || !L.carModels.length || mi == null || !(k === "new" || k === "used")) return { fD, k, net: 0, cash: L && L.bigCashAt ? L.bigCashAt(age) : 0, amt: 0 };
    let net;
    if (n) { const r = L.carRep(sp ? "sp" : "me", n); net = r ? Math.max(0, L.carPrice(r.ix != null ? r.ix : mi, k, age) - (r.trade || 0)) : L.carPrice(mi, k, age); }
    else net = L.carPrice(L.carFit(mi, age), k, age);
    const amt = Number(ch[fD]) > 0 ? Number(ch[fD]) : 0, share = sp ? 0.5 : 1;
    let cash = L.bigCashAt ? L.bigCashAt(age, age) : 0, homeHold = 0;
    const H = L.home || {}; if (H.buying && H.age > age + 1e-9 && H.age > L.start + 0.5) { const after = L.bigCashAt(H.age + 1 / 12, age), mos = Math.round((H.age - age) * 12) + 1, room = after / Math.pow(1 + 0.035 / 12, mos); // keep enough for the home down payment
      if (room < cash) { homeHold = cash - Math.max(0, room); cash = Math.max(0, room); } }
    const fF = n ? W.fin(n) : "carFin", payCash = Number(ch[fF]) === 2 && !(!n && !sp && carAtStart() && age <= (L.carStart || 0) + 1e-9);
    return { fD, k, net, cash, homeHold, homeAge: H.age, amt: payCash ? 0 : amt, share, payCash, cashShort: payCash && net * share > cash + 0.5, tooBig: !payCash && amt > 0 && (amt * share > cash + 0.5 || amt > net + 0.5) };
  }
  // paying cash: only with money already saved (big-purchase savings), never the emergency fund or investments
  function carCashHTML(L, age, n, who) {
    const D = carDownInfo(L, age, n, who); if (!D.net || !D.payCash) return "";
    const cost = D.net * D.share;
    return `<p class="muted small car-down">💵 <strong>Paying cash:</strong> the car costs ${L.m(D.net)}${D.share < 1 ? ` (your half: ${L.m(cost)})` : ""}. You'll have about <strong>${L.m(Math.max(0, D.cash))}</strong> saved in your big-purchase savings at age ${age}${D.homeHold > 0.5 ? ` that you can use (the rest is for your home down payment at ${D.homeAge})` : ""}. Cash comes only from money you've saved, never your emergency fund.</p>${D.cashShort ? `<p class="home-over">⚠️ You can't pay cash: you're ${L.m(cost - Math.max(0, D.cash))} short. Take an auto loan (you can put your savings down), pick a cheaper or used car, or save more in your budget's “Saving for a big purchase” line.</p>` : ""}`;
  }
  function carDownHTML(L, dis, age, n, who) {
    const D = carDownInfo(L, age, n, who); if (!D.net) return "";
    const most = Math.max(0, Math.min(D.net, D.cash / D.share)), loan = Math.max(0, D.net - Math.min(D.net, D.amt));
    return `<label>Down payment ($) <input type="number" min="0" max="${Math.floor(D.net)}" step="100" data-lc="${D.fD}" value="${D.amt || ""}" placeholder="0"${dis}></label>
      <p class="muted small car-down">💵 <strong>Cash on hand at age ${age}:</strong> about <strong>${L.m(Math.max(0, D.cash))}</strong> in your big-purchase savings${D.homeHold > 0.5 ? ` that you can use (the rest is for your home down payment at ${D.homeAge})` : ""}${D.cash < 1 ? `. To put money down, save in your budget's “Saving for a big purchase” line` : `, so you can put down up to about <strong>${L.m(most)}</strong>${D.share < 1 ? " (you pay half of it)" : ""}`}. The car costs ${L.m(D.net)}${D.amt > 0 && !D.tooBig ? `, so with ${L.m(D.amt)} down you borrow ${L.m(loan)}` : ""}. A down payment means you borrow less, so your payments and interest are smaller. Your emergency fund is never used for a down payment.</p>${D.tooBig ? `<p class="home-over">⚠️ ${D.amt > D.net + 0.5 ? `That's more than the car costs (${L.m(D.net)}).` : `You don't have ${L.m(D.amt * D.share)} in cash on hand at age ${age}.`} Type ${L.m(most)} or less.</p>` : ""}`;
  }
  function carFieldsHTML(L, dis, age, n, who) {
    const sp = who === "sp", W = CAR_WHO[sp ? "sp" : "me"], fM = n ? W.model(n) : "carModel", fF = n ? W.fin(n) : "carFin", fT = n ? W.term(n) : "carTerm", ti = (S.choices || {})[fT] == null ? "" : String((S.choices || {})[fT]), sx = n ? String(n) : "", ch = S.choices || {}, need = sp ? 1 : L.famAt(age), noCash = !sx && carAtStart() && age <= L.start, mi = ch[fM] == null ? "" : String(ch[fM]), fi = ch[fF] == null ? "" : String(ch[fF]);
    return `<div class="lc-fields car-fields"><label>${sp ? "Which car for your spouse?" : "Which car?"} <select data-lc="${fM}"${dis}><option value=""${mi === "" ? " selected" : ""}>Choose…</option>${L.carModels.map((m, j) => `<option value="${j}"${mi === String(j) ? " selected" : ""}${m.seats < need ? " disabled" : ""}>${esc(m.name)}: ${m.kind}, seats ${m.seats}, about ${L.m(L.carPrice(j, "new", 18))} new or ${L.m(L.carPrice(j, "used", 18))} used today${m.seats < need ? ` (too small for your family of ${need})` : ""}</option>`).join("")}</select></label>
          <label>How will you pay if you buy? <select data-lc="${fF}"${dis}><option value=""${fi === "" ? " selected" : ""}>Choose…</option><option value="1"${fi === "1" ? " selected" : ""}>Take out an auto loan</option>${noCash ? "" : `<option value="2"${fi === "2" ? " selected" : ""}>Pay cash</option>`}</select></label>
          ${fi === "2" && !noCash ? "" : `<label>Loan length (if you take a loan) <select data-lc="${fT}"${dis}><option value=""${ti === "" ? " selected" : ""}>Choose…</option>${[[48, "4 years"], [60, "5 years"], [72, "6 years"]].map(([v, t]) => `<option value="${v}"${ti === String(v) ? " selected" : ""}>${t} (${v} payments)</option>`).join("")}</select></label>`}${fi === "1" && !noCash ? carDownHTML(L, dis, age, n, who) : fi === "2" && !noCash ? carCashHTML(L, age, n, who) : ""}</div>${fi === "2" && !noCash ? "" : `<p class="muted small">📅 <strong>A shorter loan</strong> means bigger payments but less interest, and the car is paid off sooner. <strong>A longer loan</strong> means smaller payments but more interest.</p>`}${noCash ? `<p class="muted small">💵 You start work with no savings, so you can't pay cash for this first car: it takes an auto loan. When it's time for your next car, you'll choose again, and you may have saved enough to pay cash.</p>` : sx ? `<p class="muted small">💵 <strong>Cash</strong> means no interest, but the whole price comes out of your investments at once. 🏦 <strong>A loan</strong> spreads out the cost, but you pay interest${L.carAPR.credit ? ` (with your ${L.carAPR.credit.name} credit score: ${L.carAPR.new}% on a new car, ${L.carAPR.used}% on a used one)` : ""}.</p>` : ""}`;
  }
  function carSwitch(field, dis, L) {
    const e = carEvents().find((x) => x.field === field); if (!e) return "";
    const cur = (S.choices || {})[field] || "keep", planned = carPlanned();
    const opts = [["keep", planned.never ? "Keep using public transit and rideshares." : `Keep using public transit and rideshares until age ${planned.age}, as planned.`], ["buy", `Get a car now, at age ${e.age}.`]];
    return `<p class="lc-q"><strong>🚗 ${e.why} You don't have a car yet. Do you want to get one now?</strong></p><div class="lc-options">${opts.map(([k, t]) => `<label class="lc-opt${cur === k ? " picked" : ""}"><input type="radio" name="lcs-${field}" value="${k}"${cur === k ? " checked" : ""}${dis}> <span>${t}</span></label>`).join("")}</div>`
      + (cur === "buy" && L && L.carModels && L.carModels.length ? `<p class="lc-q"><strong>Which car will you get, and how will you pay?</strong></p>${carFieldsHTML(L, dis, e.age)}<p class="muted small">🚗 The next card shows what each choice costs (new, used, or lease) and adds it to your monthly budget at age ${e.age}. The payment comes out of what you invest.</p>` : "");
  }
  function hplanSwitch(field, L, age, why, dis) {
    const ch = S.choices || {}, cur = ch[field] || "keep", P = { ppo: "🅿️ PPO", hmo: "🏥 HMO", hsa: "💰 High-deductible plan with an HSA" };
    const now = L.hp.planAt(ch.lc_hplan || "ppo", age - 0.01), f = L.hp.famF(age + 0.01);
    const opts = [["keep", `Keep my plan (${P[now] || "PPO"})`]].concat(Object.keys(P).filter((k) => k !== now).map((k) => [k, `Switch to the ${P[k]} (about ${L.m(L.hp.prem(k, age) * (f > 1 ? f * 2 : 1))} a month${f > 1 ? " for the family plan" : ""})`]));
    return `<p class="lc-q"><strong>🩺 ${why} You can switch health insurance plans now. Which plan will you use?</strong></p><div class="lc-options">${opts.map(([k, t]) => `<label class="lc-opt${cur === k ? " picked" : ""}"><input type="radio" name="lcs-${field}" value="${k}"${cur === k ? " checked" : ""}${dis}> <span>${t}</span></label>`).join("")}</div>`;
  }
  // Retirement Day net worth (your half if married) for each value of a sub-choice, like how to pay off your spouse's debts
  const nwCache = { key: "", map: {} };
  function nwByChoice(field, keys) {
    const ck = JSON.stringify([S.choices, S.career, S.retireAge, S.custom, S.city]);
    if (nwCache.key !== ck) { nwCache.key = ck; nwCache.map = {}; }
    const mk = field + "|" + keys.join(",");
    if (nwCache.map[mk]) return nwCache.map[mk];
    const saved = S.choices || {}, out = {};
    try { keys.forEach((k) => { S.choices = Object.assign({}, saved, { [field]: k }); const r = lifeResult(); out[k] = r ? netWorth(r).nw : 0; }); }
    finally { S.choices = saved; }
    return (nwCache.map[mk] = out);
  }
  // after a choice is locked in: what every option would have done to Retirement Day, so students can see which is best
  const cmpCache = { key: "", map: {} };
  function optionDeltas(field, itemId, keys) {
    const ck = JSON.stringify([S.choices, S.career, S.retireAge, S.custom, S.city]);
    if (cmpCache.key !== ck) { cmpCache.key = ck; cmpCache.map = {}; }
    const mk = field + "|" + itemId + "|" + keys.join(",");
    if (cmpCache.map[mk]) return cmpCache.map[mk];
    const saved = S.choices || {}, out = {};
    try {
      keys.forEach((k) => {
        S.choices = Object.assign({}, saved, { [field]: k });
        const r = lifeResult(), it = r && r.items.find((x) => x.c.id === itemId);
        out[k] = it ? it.delta : 0;
      });
    } finally { S.choices = saved; }
    return (cmpCache.map[mk] = out);
  }
  // where the most money isn't the wisest choice, name the best choice and say why
  const BEST_PICK = { lc_insure: ["term", "No insurance leaves the most money, but if anyone depends on your income, they'd be left with nothing. Term insurance protects your family for very little money, so it's the best choice for most people."] };
  function cmpTable(L, title, field, itemId, list, cur) {
    if (!L || list.length < 2) return "";
    const d = optionDeltas(field, itemId, list.map((x) => x[0]));
    { const vals = list.map((x) => d[x[0]]); if (Math.max(...vals) - Math.min(...vals) < 1) return `<p class="muted small">📊 Every choice here gives the same Retirement Day number.</p>`; }
    const best = Math.max(...list.map((x) => d[x[0]])), pick = field === itemId && BEST_PICK[itemId];
    const rows = list.map(([k, label]) => {
      const v = d[k], mine = String(k) === String(cur);
      const isBest = pick ? k === pick[0] : Math.abs(v - best) < 1, mostMoney = pick && Math.abs(v - best) < 1 && !isBest;
      return `<tr class="${mine ? "cmp-mine" : ""}${isBest ? " cmp-best" : ""}"><td>${label}${mine ? ' <span class="cmp-tag">your choice</span>' : ""}${isBest ? ` <span class="cmp-tag best">${pick ? "best choice" : "best for retirement"}</span>` : ""}${mostMoney ? ' <span class="cmp-tag">most money, but risky</span>' : ""}</td><td class="num">${v > 0 ? "+" : v < 0 ? "−" : ""}${L.m(Math.abs(v))}</td></tr>`;
    }).join("");
    return `<div class="lc-compare"><p class="lc-q"><strong>📊 ${title}</strong></p><table class="cmp-table"><tbody>${rows}</tbody></table>${pick ? `<p class="muted small">${pick[1]}</p>` : ""}</div>`;
  }
  function compareHTML(c, L) {
    const ch = S.choices || {}, lbl = (o) => (typeof o.label === "function" ? o.label(L) : o.label);
    if (c.hustle) return ch.hustle ? cmpTable(L, `How each choice changes your Retirement Day (at ${L.hustle.hrs || 10} hours a week for ${L.hustle.yrs || 5} years):`, "hustle", c.id, [["none", "No side hustle"], ...hustleOpts(careerOf()).map((o) => [o.key, esc(o.name)])], ch.hustle) : "";
    if (c.home) {
      let h = ch.aptType ? cmpTable(L, "Before you buy: shared or your own apartment?", "aptType", c.id, [["share", "Shared apartment with roommates"], ["single", "My own 1-bedroom"]], ch.aptType) : "";
      if (ch.homeType) h += cmpTable(L, "How each kind of home changes your Retirement Day:", "homeType", c.id, [["condo", "Condo"], ["town", "Townhome"], ["house", "Single-family home"], ["rent", "Keep renting, never buy"]], ch.homeType);
      if (L.home && L.home.buying) h += cmpTable(L, "30-year or 15-year mortgage?", "mortTerm", c.id, [["30", "30-year fixed"], ["15", "15-year fixed"]], ch.mortTerm || "30");
      return h;
    }
    if (c.kids) return (L.fam && L.fam.kids ? cmpTable(L, "How each way of paying for your kids changes your Retirement Day:", "kidPay", "lc_kids", KID_PAY_OPTS.map(([k, t]) => [k, esc(t.split(".")[0])]), ch.kidPay || "invest") : "") + (L.fam && L.fam.kids && ch.college ? cmpTable(L, "How each college plan changes your Retirement Day:", "college", "college", COLLEGE_OPTS.map((o) => [o[0], esc(o[1].split(":")[0].split(" (")[0])]), ch.college) + `<p class="muted small">How many kids to have is about the life you want, not just money, so it isn't compared here.</p>` : "");
    const oo = optsOf(c, L);
    let h = oo && oo.length > 1 ? cmpTable(L, "How each choice changes your Retirement Day:", c.id, c.id, oo.map((o) => [o.key, lbl(o)]), ch[c.id]) : "";
    return h;
  }
  // 🏦 the bank said no: show the debt-to-income math and what would get the mortgage approved
  function bankBox(L, H) {
    const K = H.bank, pc = (x) => Math.round(x * 100) + "%", nm = { condo: "condo", town: "townhome", house: "single-family home" }[H.type] || "home";
    const rows = [[`${K.wed ? "Your household's" : "Your"} pay before taxes`, K.gross], [`Your ${nm} (mortgage, property tax, insurance, repairs${H.hoaNow ? ", HOA" : ""}${H.pmiRate > 0 ? ", PMI" : ""})`, K.house]]
      .concat(K.loan > 0 ? [["Your student loan payment", K.loan]] : [], K.cars > 0 ? [[K.wed ? "Car loan and lease payments (both of your cars)" : "Your car loan or lease payment", K.cars]] : [], K.card > 0 ? [["Credit card minimum payment", K.card]] : [], K.sp > 0 ? [["Your spouse's student loan and credit card payments", K.sp]] : []);
    const fix = [];
    fix.push(K.maxPrice > 1000 ? `<strong>Pick a cheaper home.</strong> With ${H.downPct}% down at age ${H.age}, a bank would approve a home up to about <strong>${L.m(K.maxPrice)}</strong> (about ${L.m(K.maxToday)} in today's prices, to compare with the table above). Try a condo or townhome, or fewer bedrooms or bathrooms.`
      : `<strong>Your other debts are too big for any home right now.</strong> Your debt payments already use up what a bank allows, so pay them down first or buy later.`);
    if (K.minDown) fix.push(`<strong>Put more down.</strong> With <strong>${K.minDown}%</strong> down, you'd borrow less and the bank would approve it (you'd save ${L.m(H.priceB * K.minDown / 100)} before you buy).`);
    if (K.term30) fix.push(`<strong>Choose the 30-year mortgage.</strong> Its smaller monthly payment would get approved.`);
    if (K.later) fix.push(`<strong>Buy later.</strong> At age <strong>${K.later}</strong>, your pay will be higher${K.loan > 0 || K.cars > 0 || K.sp > 0 ? " and some of your debts will be paid off" : ""}, so this same home would get approved.`);
    if (K.cars > 0) fix.push(`<strong>Lower your car payment.</strong> ${K.noCar ? "With no car payment, this home would get approved." : "Your car payment counts against you."} Pick a cheaper car or a used car, or pay cash${PAGE_DAY === 1 ? " (🔓 unlock your car choice to change it)" : ""}.`);
    if (K.card > 0) fix.push(`<strong>Pay your credit card in full.</strong> ${K.noCard ? "Without the card payment, this home would get approved." : "The card's minimum payment counts against you."} Paying in full also gives you a better credit score and a lower mortgage rate (🔓 unlock your credit card choice to change it).`);
    fix.push(`<strong>Keep renting</strong> instead of buying.`);
    return `<div class="home-over bank-no"><p>🏦 <strong>The bank won't approve this mortgage.</strong> Banks add up your home's monthly cost and all your other monthly debt payments, then compare the total with your pay before taxes. This is your <strong>debt-to-income ratio (DTI)</strong>. Most banks want it at <strong>43% or less</strong>. Yours is <strong>${pc(K.ratio)}</strong>.</p>
      <table class="cs-table bank-dti"><tbody>${rows.map(([t, v], k) => `<tr><td>${t}</td><td>${L.m(v)}${k === 0 ? " a month" : ""}</td></tr>`).join("")}
        <tr class="tot"><td><strong>Total debt payments</strong></td><td><strong>${L.m(K.house + K.other)}</strong> (${pc(K.ratio)})</td></tr>
        <tr><td>The most a bank allows (43% of pay before taxes)</td><td>${L.m(K.limit)}</td></tr></tbody></table>
      <p><strong>To get approved, change at least one of these:</strong></p><ul>${fix.map((t) => `<li>${t}</li>`).join("")}</ul>
      <p><strong>You can't go on until the bank approves your mortgage.</strong></p></div>`;
  }
  function choiceCard(c) {
    const res = lifeResult(), L = res ? res.L : null;
    const ch = S.choices || {}, key = ch[c.id], lock = S.locked;
    // the result on Retirement Day stays hidden until the student locks in the choice
    const fin = lock || !!(ch.final && ch.final[c.id]), dis = fin ? " disabled" : "";
    const item = res && res.items.find((x) => x.c.id === c.id);
    const needSp = (c.checkAge && /^up/.test(key || "") && !(cutMo(c.checkAge) > 0.5)) || (c.id === "lc_marry" && L && L.fam.married && !L.fam.spPayPicked) || (c.id === "lc_car" && L && L.carModels && L.carModels.length && (ch.carModel == null || (key !== "lease" && (ch.carFin == null || ((Number(ch.carFin) === 1 || carAtStart()) && ch.carTerm == null)))))
      || (c.carRep && L && L.carModels && L.carModels.length && key !== "share" && (ch[CAR_WHO[c.carWho].model(c.carRep)] == null || (key !== "lease" && (ch[CAR_WHO[c.carWho].fin(c.carRep)] == null || (Number(ch[CAR_WHO[c.carWho].fin(c.carRep)]) === 1 && ch[CAR_WHO[c.carWho].term(c.carRep)] == null)))));
    // Day 1: a pick that leaves the student retiring in debt gets a warning before they lock it in, with a way to fix the budget
    const nwNow = !fin && PAGE_DAY === 1 && item && item.opt ? debtCheck() : null;
    const debtWarn = nwNow != null && nwNow < 0 ? `<div class="msg error lc-debt">⚠️ <strong>Heads up: with this choice, you'd retire in debt</strong> (${L ? "−" + L.m(-nwNow) : ""} on Retirement Day). Your choices so far cost more than your budget saves. You can pick a different option, or adjust your budget (spend less on wants, or save more) and come back. <button class="btn small-btn" type="button" data-adjbud="${c.id}">✏️ Adjust my budget</button></div>` : "";
    // after it's locked in: the student's Retirement Day total with this choice and every choice before it
    const nwAfter = fin && S.nwAt && S.nwAt[c.id] != null && L ? S.nwAt[c.id] : null;
    const efA = fin && S.efAt && S.efAt[c.id];
    const payLine = !efA || efA.pay == null ? "" : `💵 <strong>Your monthly take-home pay at age ${efA.age}:</strong> <strong>${L.m(efA.pay)}</strong><br>${efA.wed ? `💵 <strong>Your spouse's monthly take-home pay:</strong> ${efA.spHome ? "<strong>$0</strong> while staying home with the kids" : `<strong>${L.m(efA.spPay)}</strong>`}<br>` : ""}`;
    const efLine = !efA ? "" : payLine + `🛟 <strong>Your emergency fund at age ${efA.age}:</strong> ${efA.has ? (efA.ef > 0 ? `<strong>${L.m(efA.ef)}</strong> in a money market account` : "<strong>$0</strong> so far. It starts filling from your paychecks now") : "<strong>$0</strong>. You don't have one yet"}<br>`;
    const nwLine = nwAfter == null ? "" : `<p class="lc-nw ${nwAfter < 0 ? "in-debt" : ""}"><strong>After this choice:</strong><br>${efLine}📈 <strong>Your retirement account on Retirement Day:</strong> ${nwAfter < 0 ? `<strong>−${L.m(-nwAfter)}</strong>, so you'd retire in debt` : `<strong>${L.m(nwAfter)}</strong>`}${L.fam && L.fam.married ? " (your half of the household)" : ""}, counting every choice you've made so far.${nwAfter >= 1e6 ? (nwAfter >= 2e6 ? " You're on track to be a <strong>multimillionaire</strong>! 🎉" : " You're on track to be a millionaire! 🎉") : ""}</p>`;
    const carDownNo = !fin && L && (c.id === "lc_car" || c.carRep) && (() => { const ag = c.carRep ? (L.carRep(c.carWho, c.carRep) || {}).age : L.carStart; return ag != null && (() => { const D = carDownInfo(L, ag, c.carRep, c.carWho); return D.tooBig || D.cashShort; })(); })();
    const bankNo = !fin && c.home && L && L.home && L.home.buying && L.home.downPicked && L.home.bank && !L.home.bank.ok;
    const effect = debtWarn + (carDownNo ? `<p class="lc-effect muted">💵 You don't have that much cash saved. Change how you pay (see above), then lock in your choice.</p>` : bankNo ? `<p class="lc-effect muted">🏦 The bank won't approve this mortgage yet. Make one of the changes above, then lock in your choice.</p>` : !fin && needSp ? `<p class="lc-effect muted">${c.checkAge ? "Choose what you'll cut back on, then lock in your choice." : c.id === "lc_car" || c.carRep ? "Choose your car and how you'll pay for it, then lock in your choice." : "Choose how you'll pay off your spouse's debts, then lock in your choice."}</p>` : !fin ? (item && item.opt ? `<div class="lc-final"><button class="btn primary small-btn" type="button" data-final="${c.id}">🔒 Make this my final choice</button> <span class="muted small">Decide first. You'll see how this changes your Retirement Day after you lock it in, and ${PAGE_DAY === 1 && preBudgetIds().includes(c.id) ? "since it sets part of your budget, you can unlock it later if your budget doesn't work" : "you can't change it after that"}.</span></div>` : `<p class="lc-effect muted">${c.kids ? "Choose how many kids" : "Make your choice"}, then lock it in to see the result.</p>`)
      : item && item.opt ? `<p class="lc-effect ${item.delta > 0 ? "up" : item.delta < 0 ? "down" : ""}">🔒 ${c.kids ? "👶 <strong>Raising your kids:</strong> " : ""}<strong>${item.delta > 0 ? "+" : item.delta < 0 ? "−" : ""}${L.m(Math.abs(item.delta))}</strong> on Retirement Day. ${item.opt.note}</p>${nwLine}${PAGE_DAY === 1 && preBudgetIds().includes(c.id) ? `<p class="lc-unlock"><button class="btn small-btn" type="button" data-reopen="${c.id}">🔓 Unlock to change this</button> <span class="muted small">This choice sets part of your budget, so you can change it to make your budget work. Lock it in again when you're done.</span></p>` : ""}` : `<p class="lc-effect muted">${c.kids ? "Choose how many kids" : "Pick one"} to see the result.</p>`);
    let body = "";
    if (c.home && L) {
      const H = L.home, CITIES = window.EXAM_CITIES || [], radios = (name, cur, list) => `<div class="lc-options">${list.map(([k, t]) => `<label class="lc-opt${cur === k ? " picked" : ""}"><input type="radio" name="lcs-${name}" value="${k}"${cur === k ? " checked" : ""}${dis}> <span>${t}</span></label>`).join("")}</div>`;
      void CITIES; body = `<p class="lc-q">📍 You live in <strong>${esc(H.city.name)}</strong>.</p>`;
      body += `<p class="lc-q"><strong>${L.atHome ? `After you move out of your parents' house at ${H.moveOut}, where will you live ${L.fam.married ? "until you're married" : "until you buy a home"}?` : `${L.fam.married ? "Until you're married" : "Until you buy a home"}, where will you live?`}</strong> ${L.atHome ? `While you live at home, your budget's rent line is what you pay your parents. When you move out, the jump from that to the rent below (plus utilities) comes out of what you invest.` : `Your choice sets your budget's rent line: the rent below plus utilities.`}</p>`;
      body += radios("aptType", ch.aptType, [["share", `A shared apartment with roommates (about ${L.m(H.share)} a month for your share, plus about ${L.m(L.util0)} for utilities).`], ["single", `My own 1-bedroom apartment (about ${L.m(H.rent1)} a month in ${esc(H.city.name)}, plus about ${L.m(L.util0)} for utilities).`]]);
      if (H.rentGap > 0) body += `<p class="home-over home-cant">💳 <strong>You can't afford your own 1-bedroom.</strong> The rent is ${L.m(H.rentGap)} a month more than you have left after your budget. If you rent it anyway, that gap goes on a <strong>credit card at about ${Math.round(CARD_APR * 100)}% interest</strong>. The balance grows every month, paying it back takes money away from investing, and if the card hits its limit you'd have to move back in with roommates. This will hurt your retirement.</p>`;
      const wed = L.fam.married;
      body += `<p class="lc-q"><strong>${wed ? `Once you're married (age ${L.fam.mAge}), when, if ever, will you buy a home? Or will you keep renting an apartment?` : "When, if ever, will you buy a home? If you buy, what kind?"}</strong></p>`;
      if (wed) body += `<p class="lc-note">💍 Married couples need their own place, so no more roommates. You must <strong>buy a home</strong> or <strong>rent your own apartment</strong>.${ch.homeType ? "" : " Choose one below."}</p>`;
      body += radios("homeType", ch.homeType, [["condo", `A condo (HOA fee about ${L.m(HOA_FEE.condo)} a month today).`], ["town", `A townhome (HOA fee about ${L.m(HOA_FEE.town)} a month today).`], ["house", "A single-family home (no HOA fee)."], ["rent", wed ? `We'll rent our own 2-bedroom apartment (about ${L.m(H.rent2)} a month at age ${Math.max(L.start, L.fam.mAge)}) and never buy.` : "I'll keep renting and never buy."]]);
      if (H.buying) {
        body += `<div class="lc-fields"><label>Age you buy (when?) <input type="number" min="${L.start}" max="${L.R - 1}" step="1" data-lc="homeAge" value="${H.age}"${dis}></label>
          <label>Bedrooms <select data-lc="homeBeds"${dis}>${[1, 2, 3, 4, 5].map((b) => `<option value="${b}"${H.beds === b ? " selected" : ""}>${b}</option>`).join("")}</select></label>
          <label>Bathrooms <select data-lc="homeBaths"${dis}>${[1, 1.5, 2, 2.5, 3, 3.5].map((b) => `<option value="${b}"${H.baths === b ? " selected" : ""}>${b}</option>`).join("")}</select></label></div>` + `<p class="lc-note">📊 <strong>Real life:</strong> the median age of a first-time home buyer in the U.S. is now <strong>40</strong>, the oldest ever (National Association of REALTORS®, 2025). It was 29 in 1981 and 33 in 2021. Buyers are older because saving for a down payment takes longer while home prices rise. The median first-time buyer put down 10%.</p>`;
        body += `<p class="lc-q"><strong>Which mortgage?</strong></p>` + radios("mortTerm", ch.mortTerm || "30", [["30", `30-year fixed at about ${L.mortRate(30).toFixed(2)}%: a smaller monthly payment, but much more interest.`], ["15", `15-year fixed at about ${L.mortRate(15).toFixed(2)}%: a bigger monthly payment, but the home is paid off in half the time.`]]);
        const nm = { condo: "condo", town: "townhome", house: "single-family home" }, over = H.monthly - H.buyBudget;
        body += `<div class="home-box"><p>🏷️ <strong>Median price in ${esc(H.city.name)}</strong> for a ${H.beds}-bed, ${H.baths}-bath home today:</p>
          <table class="cs-table home-prices"><tbody>${["condo", "town", "house"].map((t) => `<tr${t === H.type ? ' class="picked"' : ""}><td>${t === H.type ? "👉 " : ""}${nm[t][0].toUpperCase() + nm[t].slice(1)}</td><td><strong>${L.m(H.prices[t])}</strong></td></tr>`).join("")}</tbody></table>
          <p>Your ${nm[H.type]} at age ${H.age}: about <strong>${L.m(H.priceB)}</strong> (prices grow about 3% a year until you buy). 📈 <strong>Once you own it, your home's value grows about ${(H.city.appr ? H.city.appr * 100 : 3).toFixed(1)}% a year</strong>, the average in ${({ IL: "Illinois", NY: "New York", CA: "California", TX: "Texas", DC: "Washington, D.C.", PA: "Pennsylvania", FL: "Florida", GA: "Georgia", MA: "Massachusetts", AZ: "Arizona", NV: "Nevada", IN: "Indiana", MO: "Missouri" })[H.city.name.split(", ")[1]] || "your state"} since 1991 (FHFA House Price Index). Your property taxes and repair savings grow with it. Past growth isn't a promise: prices fell about 30% nationwide from 2006 to 2012. Closing costs (about 3%, for the loan, title, and inspection): <strong>${L.m(H.closing)}</strong>, from your investments.</p>
          <p class="lc-q"><strong>💵 How much will you put down?</strong> The <strong>median first-time buyer puts down 10%</strong> (National Association of REALTORS®, 2025), but many financial advisors recommend <strong>20%</strong>, so you skip mortgage insurance and borrow less. The least most loans allow is 3%.</p>
          <table class="cs-table home-down"><tbody><tr><th>Down payment</th><th>You save</th><th>Mortgage</th><th>Mortgage insurance</th><th>Total each month</th></tr>${DOWN_OPTS.map((d) => { const ln = H.priceB * (1 - d / 100); return `<tr${H.downPicked && d === H.downPct ? ' class="picked"' : ""}><td>${d === 100 ? "100% (pay cash)" : d + "%"}${d === 10 ? " (median)" : d === 20 ? " (advisors)" : ""}</td><td>${L.m(H.priceB * d / 100)}</td><td>${L.m(ln ? ln * H.mr / (1 - Math.pow(1 + H.mr, -H.mn)) : 0)}</td><td>${pmiOf(d) ? L.m(ln * pmiOf(d) / 12) : "none"}</td><td><strong>${L.m(H.moAt(d))}</strong></td></tr>`; }).join("")}</tbody></table>
          <div class="lc-fields"><label><strong>Your down payment (3% to 100%):</strong> <input type="number" min="3" max="100" step="1" data-lc="downPct" value="${H.downPicked ? H.downPct : ""}" placeholder="%"${dis}> %</label></div>
          ${H.downLow ? `<p class="home-over">⚠️ The least most loans allow is 3% down. Type 3 or more.</p>` : ""}${H.downPicked ? `<p class="${H.pmiRate > 0 ? "home-over" : "home-ok"}">💵 <strong>${H.downPct}% down = ${L.m(H.down)}</strong> saved before you buy. ${H.downPct === 100 ? "You pay cash, so there's no mortgage at all: no monthly mortgage payment and no interest." : `You borrow ${L.m(H.priceB - H.down)}.`} Total each month: <strong>${L.m(H.moAt(H.downPct))}</strong>${H.pmiRate > 0 ? `, including about ${L.m(H.pmi)} a month of mortgage insurance` : ""}.</p>` : ""}
          <p class="muted small">Taxes, insurance, repairs${H.hoaNow ? ", and HOA fees" : ""} are about ${L.m(H.otherMo)} a month no matter how much you put down; they're in every total above.</p>
          <div class="home-experts"><p><strong>💬 What the money experts say about down payments:</strong></p><ul><li><strong>Dave Ramsey:</strong> aim for 20% down so you skip PMI. First-time buyers can put down 5% to 10%, but then you pay PMI. Be debt-free with a full emergency fund first, use a 15-year fixed mortgage, and keep the whole house payment at 25% of your take-home pay or less.</li><li><strong>Suze Orman:</strong> try for 20%, and never put down less than 10%. Keep about 8 months of living expenses in your emergency fund on top of your down payment, and don't buy if you have credit card debt.</li><li><strong>Ric Edelman:</strong> the opposite view. Put down as little as you can, take a big 30-year mortgage, never pay it off early, and invest the money you kept. His bet: over time, your investments grow faster than your mortgage interest.</li><li><strong>Warren Buffett:</strong> he doesn't set a down payment rule, but he calls the 30-year fixed mortgage “the best instrument in the world”: if rates go up you keep your low rate, and if rates go down you can refinance. When he bought a $150,000 vacation home in 1971, he put about 20% down and borrowed the rest on a 30-year mortgage.</li></ul><p class="muted small">Less down usually leaves more money invested, so it can grow your Retirement Day if the stock market beats your mortgage rate. More down means a smaller monthly payment, no PMI, and less risk if home prices fall or you lose your job. Neither choice is wrong; it's a trade-off.</p></div>
          <p class="home-pmi">🛡️ <strong>What is mortgage insurance (PMI)?</strong> If you put down less than 20%, the bank makes you pay for private mortgage insurance. It protects the bank, not you, in case you stop paying. The less you put down, the more it costs. Once you owe 80% of the price (you own 20%), you can ask the bank to drop it.${H.downPicked ? (H.pmiRate > 0 ? ` With ${H.downPct}% down, yours is about <strong>${L.m(H.pmi)} a month</strong> for about <strong>${Math.max(1, Math.round(H.pmiYrs))} years</strong>${H.term === 15 ? "" : " (a 15-year mortgage gets there much faster)"}. It's already in your monthly cost below.` : ` With 20% down, <strong>you pay no mortgage insurance</strong>.`) : ""} Putting less down means saving less before you buy, but a bigger loan, more interest, and PMI every month.</p>
          <p><strong>Your monthly cost at age ${H.age}:</strong></p>
          <table class="cs-table home-costs"><tbody>${H.parts.map(([t, v]) => `<tr><td>${t}</td><td>${L.m(v)}</td></tr>`).join("")}
            <tr class="tot"><td><strong>Total each month</strong></td><td><strong>${L.m(H.monthly)}</strong></td></tr>
            <tr><td>Your housing budget (30% of pay before taxes)</td><td>${L.m(H.buyBudget)}</td></tr>
            <tr><td>Share of your take-home pay</td><td>${Math.round(H.monthly / H.takeHome * 100)}%</td></tr></tbody></table>
          ${H.type !== "house" ? `<p class="home-hoa">🏢 <strong>${H.type === "condo" ? "Condos" : "Townhomes"} charge a homeowners association (HOA) fee.</strong> It pays for shared things like the roof and outside of the building, hallways, landscaping, and snow removal. Today it's about ${L.m(HOA_FEE[H.type])} a month for a ${nm[H.type]}, and it goes up with prices. At age ${H.age}, yours is about <strong>${L.m(H.hoaNow)} a month</strong>. It's already in your monthly cost above.</p>` : ""}
          <p class="home-repairs">🔧 <strong>Homeowners must save for repairs.</strong> Every year, you put away 1% of your home's value for repairs and improvements, like a new furnace or a new roof. For your ${nm[H.type]}, that's about <strong>${L.m(H.priceB * 0.01)} a year</strong> (${L.m(H.priceB * 0.01 / 12)} a month), and it goes up as your home's value goes up. It's already in your monthly cost above.</p>
          <p class="${over > 0 ? "home-over" : "home-ok"}">${over > 0 ? `⚠️ That's <strong>${L.m(over)} a month over</strong> your housing budget. That money comes out of what you invest, so it lowers your Retirement Day.` : `✅ That fits your housing budget, so you keep investing your full 20%.`}</p>${H.downPicked && H.bank && !H.bank.ok ? bankBox(L, H) : ""}${H.gap > 0 ? `<p class="home-over home-cant">💳 <strong>You can't afford this home.</strong> At age ${H.age} it costs ${L.m(H.gap)} a month more than you have left after your budget${L.fam.married && H.age >= L.fam.mAge ? " (your half)" : ""}. If you buy it anyway, that gap goes on a <strong>credit card at about ${Math.round(CARD_APR * 100)}% interest</strong>. The balance grows every month, paying it back takes money away from investing, and if the card hits its limit you'd have to sell the home. This will hurt your retirement. Try a cheaper home, fewer bedrooms, or buying later when you earn more.</p>` : ""}</div>`;
      }
    } else if (c.hustle && L) {
      const opts = hustleOpts(careerOf()), hk = ch.hustle, H = L.hustle;
      body = `<div class="lc-options"><label class="lc-opt${hk === "none" ? " picked" : ""}"><input type="radio" name="lcs-hustle" value="none"${hk === "none" ? " checked" : ""}${dis}> <span>No side hustle. I'll focus on my main job.</span></label>${opts.map((o) => `<label class="lc-opt${hk === o.key ? " picked" : ""}"><input type="radio" name="lcs-hustle" value="${o.key}"${hk === o.key ? " checked" : ""}${dis}> <span>${esc(o.label)} <span class="muted">(about ${money0(o.rate)} an hour)</span></span></label>`).join("")}</div>`;
      { const bq = Q.find((x) => x.type === "budget"), raw = bq ? budShortRaw(bq) : 0, left = bq ? budShort(bq) : 0; // like real life: you can quit, but the bills don't go away
        if (raw > 0.005) body += left > 0.5 ? `<p class="home-over">⚠️ <strong>Your budget is ${money(raw)} a month short.</strong> ${hk && hk !== "none" ? `This side hustle covers ${money(raw - left)} of it, so` : "Without a side hustle,"} <strong>${money(left)} a month goes on a credit card</strong> at about 24% interest. The balance grows every month and comes out of your Retirement Day. Pick a side hustle with enough hours, or go back and lower your wants in the budget.</p>`
          : `<p class="home-ok">✅ Your side hustle covers the ${money(raw)} a month your budget was short. When you stop it at age ${L.start + (H.yrs || 0)}, any gap your raises haven't covered yet goes on a credit card.</p>`; }
      if (H.opt) body += `<div class="lc-fields"><label>Hours a week <select data-lc="hustleHrs"${dis}>${[5, 10, 15, 20].map((h) => `<option value="${h}"${H.hrs === h ? " selected" : ""}>${h}</option>`).join("")}</select></label><label>How many years? <input type="number" min="1" max="${Math.max(1, L.R - L.start)}" step="1" data-lc="hustleYrs" value="${H.yrs}"${dis}></label>${L.start + H.yrs > L.start ? `<label>How much goes to your loans (then investing)? <select data-lc="hustleSave"${dis}>${HUSTLE_SAVE_OPTS.map((p) => `<option value="${p}"${Math.round(H.save * 100) === p ? " selected" : ""}>${p}%</option>`).join("")}</select></label>` : ""}</div><p class="muted">${H.hrs} hours × ${money0(H.opt.rate)} × 52 weeks ÷ 12 months, minus ${Math.round(L.hustleTax * 100)}% for taxes (self-employment, federal, and state) = about <strong>${L.m(H.monthly)} a month</strong> you keep. (The pay per hour is already after your costs, like gas and supplies.) ${hustleNote(L)}</p>`;
    } else if (c.vacation && L) {
      const sel = (k, cur, what) => `<label>${what} <select data-lc="${k}"${dis}><option value=""${cur == null ? " selected" : ""}>Choose…</option>${VAC_FREQ.map(([y, t]) => `<option value="${y}"${cur != null && Number(cur) === y ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
      body = `<div class="lc-fields vac-fields">${sel("vacStay", ch.vacStay, `🏡 Staycation (about ${L.m(L.at(L.vacCost.stay, L.start))} per person)`)}${sel("vacUS", ch.vacUS, `🇺🇸 U.S. vacation (about ${L.m(L.at(L.vacCost.us, L.start))} per person)`)}${sel("vacIntl", ch.vacIntl, `🌍 International vacation (about ${L.m(L.at(L.vacCost.intl, L.start))} per person)`)}</div>`;
      if (L.vacChosen) {
        const F = L.fam, none = !L.vacYrs.stay && !L.vacYrs.us && !L.vacYrs.intl;
        const row = (a, who) => { const t = L.vacHH(a), fw = L.vacFromWants(a); return `<tr><td>${who} (age ${a})</td><td class="num">${L.m(t)}</td><td class="num">${L.m(fw)}</td><td class="num">${L.m(t - fw)}</td></tr>`; };
        const ages = [[L.start, "Just you"]];
        if (F.married && F.mAge < L.R) ages.push([Math.max(F.mAge, L.start), "You and your spouse"]);
        if (F.kids) { const a = Math.min(L.R - 1, Math.max(...F.kAges) + 1); ages.push([a, `Your family of ${1 + (F.married ? 1 : 0) + F.kids}`]); }
        body += none ? `<p class="lc-effect">✈️ No trips: all of your wants money goes to everyday fun.</p>` : `<p class="lc-effect">✈️ Trips come out of your wants first, up to about <strong>5% of your${F.married ? " household's" : ""} take-home pay</strong> (and never more than half of your wants, since you still need money for everyday fun). The rest comes out of investing. The more you and your family earn, the more of each trip your wants can cover.</p>
          <table class="lc-table"><thead><tr><th>Each month (saving up for trips)</th><th class="num">Trips cost</th><th class="num">From wants</th><th class="num">From investing</th></tr></thead><tbody>${ages.map(([a, w]) => row(a, w)).join("")}</tbody></table>`;
      } else body += `<p class="muted small">Choose all three to see what your trips cost.</p>`;
    } else if (c.kids) {
      const n = ch.kids == null ? "" : String(ch.kids), F = L ? L.fam : null;
      body = `<div class="lc-fields"><label>How many kids? <select data-lc="kids"${dis}><option value=""${n === "" ? " selected" : ""}>Choose…</option>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<option value="${k}"${n === String(k) ? " selected" : ""}>${k}</option>`).join("")}</select></label>`;
      if (F && F.kids) body += F.kAges.map((a, k) => `<label>Your age when child ${k + 1} is born <input type="number" min="16" max="50" step="1" data-lc="kidAge" data-k="${k}" value="${a}"${dis}></label>`).join("");
      body += `</div>`;
      if (F && F.kids && F.married) {
        const sp = ch.spouse || "work";
        body += `<p class="lc-q"><strong>When you have kids, will your spouse keep working or stay home?</strong></p><div class="lc-options">${[["work", "Keep working. We pay for child care."], ["k5", "Stay home until our youngest starts kindergarten, then go back to work at the same pay they had when they left (no raises while away)."], ["home", "Stay home for good."]].map(([k, t]) => `<label class="lc-opt${sp === k ? " picked" : ""}"><input type="radio" name="lcs-spouse" value="${k}"${sp === k ? " checked" : ""}${dis}> <span>${t}</span></label>`).join("")}</div>`;
      } else if (F && F.kids) body += `<p class="muted">You're single, so you'll pay for child care while you work.</p>`;
      if (F && F.kids) body += hplanSwitch("hplanKids", L, Math.min(...F.kAges), "Having a baby is a life event.", dis) + carSwitch("carKids", dis, L);
      if (F && F.kids) {
        const kp = ch.kidPay || "invest";
        body += `<p class="lc-q"><strong>Kids cost about ${L.m(L.kidMo)} a month each${L.careMo ? `, plus ${L.m(L.careMo)} a month for child care until age 5 if no parent stays home` : ""}. How will you pay for it?</strong> Your budget has about ${L.m((L.bud.wants || 0) * (F.married ? 2 : 1))} a month in wants${F.married ? " for the two of you" : ""}.</p><div class="lc-options">${KID_PAY_OPTS.map(([k, t]) => `<label class="lc-opt${kp === k ? " picked" : ""}"><input type="radio" name="lcs-kidPay" value="${k}"${kp === k ? " checked" : ""}${dis}> <span>${t}</span></label>`).join("")}</div>`;
      }
      if (F && F.kids) {
        const cl = ch.college, it = res.items.find((x) => x.c.id === "college");
        const p = Math.round(L.fam.pmt529(F.kAges[0]) || (4 * COLLEGE.full * Math.pow(1 + RAISE, Math.max(0, F.kAges[0] - 18))) / L.ann(18));
        body += `<p class="lc-q"><strong>Will you save for your ${F.kids === 1 ? "child's" : "kids'"} college, or will ${F.kids === 1 ? "they" : "your kids"} take out student loans?</strong> Many parents save in a <strong>529 college savings plan</strong>, which grows tax-free when it's used for college. ${cl === "tuition" ? "Paying tuition only" : "Paying for all of it"} for child 1 means saving about <strong>${L.m(cl === "tuition" ? p * COLLEGE.tuition / COLLEGE.full : p)} a month</strong> from birth to age 18, since college prices go up too.</p>`;
        { const all = F.kAges.reduce((t, b) => t + (L.fam.pmt529(b) || (4 * COLLEGE.full * Math.pow(1 + RAISE, Math.max(0, b - 18))) / L.ann(18)), 0) * (cl === "tuition" ? COLLEGE.tuition / COLLEGE.full : 1);
          body += `<p class="college-warn">⚠️ <strong>Saving for college means less money saved for your retirement.</strong> Every dollar you put in a 529 comes out of what you would have invested in your 401(k), and that money never gets to grow for you.${F.kids > 1 ? ` For all ${F.kids} kids, that's about <strong>${L.m(all)} a month</strong> while they're growing up.` : ""} Your kids can borrow for college, but you can't borrow for retirement.</p>`; }
        body += `<div class="lc-options">${COLLEGE_OPTS.map(([k, t]) => `<label class="lc-opt${cl === k ? " picked" : ""}"><input type="radio" name="lcs-college" value="${k}"${cl === k ? " checked" : ""}${dis}> <span>${t}</span></label>`).join("")}</div>`;
        body += !fin ? "" : it ? `<p class="lc-effect ${it.delta < 0 ? "down" : ""}">🎓 <strong>College:</strong> <strong>${it.delta < 0 ? "−" : ""}${L.m(Math.abs(it.delta))}</strong> on Retirement Day. ${it.opt.note}</p>` : `<p class="lc-effect muted">Pick one to see the result.</p>`;
      }
    } else if (!c.hustle && !c.home) {
      body = `<div class="lc-options">${optsOf(c, L).map((o) => `<label class="lc-opt${key === o.key ? " picked" : ""}"><input type="radio" name="lc-${c.id}" value="${o.key}"${key === o.key ? " checked" : ""}${dis}> <span>${typeof o.label === "function" ? o.label(L) : o.label}</span></label>`).join("")}</div>`;
      // a second question on the same card (like where you'll go on vacation)
      if (c.hplan && L) body = `<div class="hplan-info">${[
        ["ppo", "🅿️ PPO (Preferred Provider Organization)", "You can see any doctor or specialist you want, with no referral. Doctors in the plan's network cost less, and doctors outside it are still partly covered.", ["See any doctor or specialist, no referral needed", "Some coverage outside the network, even when you travel", "Most common plan: about half of workers have one"], ["Highest premium of the three", "Out-of-network care can cost a lot more"]],
        ["hmo", "🏥 HMO (Health Maintenance Organization)", "You pick a primary care doctor who handles most of your care and refers you to specialists. You must use doctors in the plan's network, except in an emergency.", ["Lower premium than a PPO", "Low copays and a lower deductible, so fewer surprise bills", "Your primary doctor coordinates your care"], ["You need a referral to see a specialist", "No coverage outside the network, except emergencies", "Fewer doctors to choose from"]],
        ["hsa", "💰 High-deductible PPO with an HSA (Health Savings Account)", "A PPO with a low premium and a high deductible. You can put money in an HSA tax-free, use it for medical bills tax-free, and invest what you don't use. It's yours to keep, even if you change jobs.", ["Lowest premium", "Your employer puts $3,000 a year into your HSA, which covers most of the deductible", "Triple tax break: money goes in, grows, and comes out tax-free for medical bills", "Unused HSA money keeps growing for retirement"], ["You pay much more before the plan pays, so one bad year can cost thousands", "People sometimes skip care they need to avoid the cost", "You need an emergency fund to cover the deductible"]],
      ].map(([k, h, d, plus, minus]) => `<details class="hplan"><summary>ℹ️ ${h}</summary><p>${d}</p><p class="hplan-cost">💲 <strong>Your cost to start:</strong> about ${L.m(L.hp.prem(k, L.start))} a month for your share of the premium, a ${L.m(L.hp.ded(k))} deductible, and about ${L.m(L.hp.oop(k, L.start))} a month for care in a typical year${k === "hsa" ? ` (paid from your HSA, so about 25% less after taxes). Your employer adds <strong>$3,000 a year</strong> to your HSA` : ""}.</p><p><strong>✅ Pluses</strong></p><ul>${plus.map((x) => `<li>${x}</li>`).join("")}</ul><p><strong>⚠️ Minuses</strong></p><ul>${minus.map((x) => `<li>${x}</li>`).join("")}</ul></details>`).join("")}</div>` + body;
      if (c.sub && L) { const sv = ch[c.sub.key] || c.sub.def; body += `<p class="lc-q"><strong>${c.sub.q}</strong></p><div class="lc-options">${c.sub.opts.map(([k, t]) => `<label class="lc-opt${sv === k ? " picked" : ""}"><input type="radio" name="lcs-${c.sub.key}" value="${k}"${sv === k ? " checked" : ""}${dis}> <span>${typeof t === "function" ? t(L) : t}</span></label>`).join("")}</div>`; }
      // the car: which one (it has to seat your family) and how you'll pay
      if (c.id === "lc_car" && L && L.carModels && L.carModels.length) {
        const need = L.famAt(L.carStart), mi = ch.carModel == null ? "" : String(ch.carModel), fi = ch.carFin == null ? "" : String(ch.carFin);
        body = carFieldsHTML(L, dis, L.carStart) + `
          <p class="muted small">🏷️ The list shows <strong>today's prices</strong> (2026 sticker prices). Car prices rise about 3% a year, so by age ${L.carStart} each car costs about ${Math.round((L.up(L.carStart, 18) - 1) * 100)}% more; the choices below show those prices. 👨‍👩‍👧 <strong>Your car has to fit your family.</strong> At ${L.carStart} that's ${need === 1 ? "just you" : `${need} people`}. If your family grows, your next car will be the cheapest one on this list that seats everyone. 💵 <strong>Cash</strong> means no interest, but the whole price comes out of your investments at once. 🏦 <strong>A loan</strong> spreads out the cost, but you pay interest: ${L.carAPR.credit ? `with your <strong>${L.carAPR.credit.name} credit score (about ${L.carAPR.credit.score})</strong>, ${L.carAPR.new}% on a new car and ${L.carAPR.used}% on a used one (Experian averages for your credit score). Better credit means lower rates.` : `${L.carAPR.new}% on a new car, ${L.carAPR.used}% on a used one (${L.carRates.source} ${L.carRates.asOf} averages).`}</p>
          <p class="muted small">🛡️ <strong>Car insurance</strong> depends on your age and your car. Drivers under 25 pay the most, and prices drop as you get older (Experian 2026). ${mi !== "" ? `For a ${esc(L.carModels[L.carFit(Number(mi), L.carStart)].name)}, expect about <strong>${L.m(L.insAt(L.carStart))} a month at age ${L.carStart}</strong>. In today's dollars, that's about ${L.m(L.insAt(L.carStart) / L.up(L.carStart, 18))} a month${L.carStart < 50 ? `, dropping to about ${L.m(L.insAt(50) / L.up(50, 18))} by age 50` : ""}. ` : ""}Electric and luxury cars cost the most to insure (a Tesla Model Y costs about 80% more than a Honda CR-V); family SUVs and minivans cost the least. Anything above the insurance line in your budget comes out of what you invest.</p>` + body;
      }
      if (c.carRep && L && L.carModels && L.carModels.length) { const r = L.carRep(c.carWho, c.carRep);
        if (r) body = carFieldsHTML(L, dis, r.age, c.carRep, c.carWho) + `<p class="muted small">🏷️ Prices are for age ${r.age}: car prices rise about 3% a year. ${c.carWho === "sp" ? `👨‍👩‍👧 Only one of your cars has to fit your whole family (at ${r.age} that's ${r.need} people).` : `👨‍👩‍👧 <strong>Your car has to fit your family:</strong> at ${r.age} that's ${r.need === 1 ? "just you" : `${r.need} people`}.`}${r.ix != null ? ` 🛡️ Car insurance for a ${esc(L.carModels[r.ix].name)} at ${r.age}: about ${L.m(L.insAt(r.age, r.ix))} a month.` : ""}</p>${L.carBudget ? L.carBudget(r.age, r.ix, r.mos) : ""}` + body; }
      if (c.age && c.age.show(ch) && L) body += `<div class="lc-fields"><label>${c.age.label} <input type="number" min="${c.age.min}" max="${Math.min(c.age.max, L.R - 1)}" step="1" data-lc="${c.age.key}" value="${L.fam.mAge}"${dis}></label></div>`;
      if (c.id === "lc_marry" && L && L.fam.married) {
        const Fm = L.fam, pct = (r) => `${(r * 100).toFixed(2).replace(/0$/, "")}%`;
        body += `<div class="wed-congrats"><p><strong>🎉 Congratulations! You married a wonderful spouse.</strong> Here's who you're building a life with at age ${Fm.mAge}:</p>
          <ul><li>💼 <strong>Income:</strong> about ${L.m(Fm.spIncome)} a year, about what you earn.</li>
          <li>🎓 <strong>College debt:</strong> ${L.m(Fm.spDebt.loan)} in student loans at ${pct(SPOUSE_DEBT.loanRate)} interest, about ${L.m(Fm.spPmt)} a month for 10 years.</li>
          <li>💳 <strong>Credit card debt:</strong> ${L.m(Fm.spDebt.card)} at ${pct(SPOUSE_DEBT.cardRate)} interest.</li></ul>
</div>`;
        const SPO = [["avalanche", "🏔️ Avalanche: pay the minimum on both, and put everything else on the highest interest rate first (the credit card), then the student loan."], ["snowball", "⛄ Snowball: pay the minimum on both, and put everything else on the smallest balance first, then the next one."], ["min", "🐢 Minimum payments only: pay just the minimum on each debt every month, and invest the rest."]];
        const sp = Fm.spPayPicked ? Fm.spPay : "";
        body += `<p class="lc-q"><strong>How will you and your spouse chip away at your spouse's debts?</strong></p><div class="lc-options">${SPO.map(([k, t]) => `<label class="lc-opt${sp === k ? " picked" : ""}"><input type="radio" name="lcs-spPay" value="${k}"${sp === k ? " checked" : ""}${dis}> <span>${t}</span></label>`).join("")}</div>`;
        if (sp) body += `<p class="muted">${sp === "min" ? `Paying only the minimums, the student loan is gone in 10 years, but the credit card minimum shrinks as the balance does, so the card takes much longer and costs a lot more interest. Meanwhile your spouse invests what's left, plus their employer's match.` : `Until the debts are gone, ${Fm.spMatch ? "your spouse invests just enough to get their employer's full match (like you chose to), and the rest of their savings goes to the debts" : "all of your spouse's savings go to the debts, so your spouse doesn't invest yet (like you, they skip the employer's match while paying off debt)"}.${Fm.spDebt.card <= Fm.spDebt.loan ? " The credit card is both the smallest balance and the highest interest rate, so snowball and avalanche work the same here." : ""}`}${Fm.spPaid > Fm.mAge + 0.05 ? ` Both debts are paid off by about age ${Math.ceil(Fm.spPaid)}, and then your spouse invests their full savings plus their employer's match.` : ""}</p>`;
        if (fin && Fm.spPayPicked) {
          const nw = nwByChoice("spPay", SPO.map(([k]) => k)), gr = Math.round(L.i * 1200 * 10) / 10;
          if (nw.min > Math.max(nw.avalanche, nw.snowball) + 1) body += `<p class="muted small">Why does paying only the minimums come out ahead here? Your investments are expected to grow about ${gr}% a year, and the student loan costs only ${(SPOUSE_DEBT.loanRate * 100).toFixed(2)}%, so paying it off early earns less than investing. The ${(SPOUSE_DEBT.cardRate * 100).toFixed(2)}% credit card is the opposite: it costs more than investing earns. In real life, many people do both: pay off the credit card fast, then invest instead of paying extra on a low-interest loan.</p>`;
          body += `<div class="lc-compare"><p class="lc-q"><strong>📊 Your half of your household's net worth on Retirement Day with each way:</strong></p><table class="cmp-table"><tbody>${SPO.map(([k, t]) => `<tr class="${k === sp ? "cmp-mine" : ""}${nw[k] >= Math.max(...Object.values(nw)) - 0.5 ? " cmp-best" : ""}"><td>${t.split(":")[0]}${k === sp ? ' <span class="cmp-tag">your choice</span>' : ""}${nw[k] >= Math.max(...Object.values(nw)) - 0.5 ? ' <span class="cmp-tag best">best for retirement</span>' : ""}</td><td class="num">${nw[k] < 0 ? "−" : ""}${L.m(Math.abs(nw[k]))}</td></tr>`).join("")}</tbody></table></div>`;
        }
      }
      if (c.id === "lc_marry" && L && L.fam.married) body += hplanSwitch("hplanWed", L, L.fam.mAge, "Getting married is a life event.", dis) + carSwitch("carWed", dis, L);
      if (c.id === "lc_marry" && L && L.wed && L.wed.cost) {
        const W = L.wed, fromInv = W.mo * W.inv, fromWants = W.mo - fromInv, yrs = `${W.yrs} year${W.yrs === 1 ? "" : "s"}`;
        body += `<p class="lc-q"><strong>Your wedding will cost about ${L.m(W.cost)} by then (prices rise about 3% a year). How will you pay for it?</strong></p>
          <div class="lc-options">${[["save", `Save up for it ahead of time in a savings account (about ${Math.round(WED_SAVE_APY * 100)}% interest).`], ["loan", `Take out a personal loan and pay it off after the wedding (about ${Math.round(WED_LOAN_APR * 100)}% interest).`]].map(([k, t]) => `<label class="lc-opt${(W.loan ? "loan" : "save") === k ? " picked" : ""}"><input type="radio" name="lcs-wedPay" value="${k}"${(W.loan ? "loan" : "save") === k ? " checked" : ""}${dis}> <span>${t}</span></label>`).join("")}</div>
          <div class="lc-fields"><label>${W.loan ? "Pay it off in" : "Save up over"} <select data-lc="wedYrs"${dis}>${[1, 2, 3].map((y) => `<option value="${y}"${W.yrs === y ? " selected" : ""}>${y} year${y === 1 ? "" : "s"}</option>`).join("")}</select></label><label>The money comes from <select data-lc="wedRefill"${dis}>${[[0, "our wants (less fun money)"], [50, "half wants, half what we invest"], [100, "what we invest (invest less for a while)"]].map(([v, t]) => `<option value="${v}"${Math.round(W.inv * 100) === v ? " selected" : ""}>${t}</option>`).join("")}</select></label></div>
          <p class="muted">${W.loan
            ? `Loan payments: about <strong>${L.m(W.mo)} a month</strong> for ${yrs} after the wedding (ages ${W.from} to ${W.to}). You pay back about <strong>${L.m(W.total)}</strong> in all, so the loan costs you about ${L.m(W.total - W.cost)} in interest.`
            : `Savings: about <strong>${L.m(W.mo)} a month</strong> for ${yrs} before the wedding (ages ${W.from} to ${W.to}). You put in about <strong>${L.m(W.total)}</strong>, and interest adds the other ${L.m(W.cost - W.total)}.`} That's ${fromWants > 0.5 ? `${L.m(fromWants)} a month less for wants` : ""}${fromWants > 0.5 && fromInv > 0.5 ? " and " : ""}${fromInv > 0.5 ? `${L.m(fromInv)} a month less invested` : ""}. ${fromInv > 0.5 ? "Only the money you don't invest changes your Retirement Day." : "Your investing keeps going, so the wedding doesn't change your Retirement Day. You just have less fun money for a while."}</p>`;
      }
    }
    return planName(`<div class="lc-card no-print" id="lc-${c.id}"><p class="lc-tag">🔀 Life choice · <strong>${LC_PTS} point for answering${TWO_DAYS_CFG ? ", can't be wrong" : ""}</strong></p>
      <h3>${c.emoji} ${esc(c.title)} ${speakBtn(`lc-${c.id}`)}</h3>${L ? (c.ask ? `<p class="lc-story">${c.ask(L)}</p>${expertsHTML(c)}${c.story ? `<details class="lc-more"><summary>📊 How this is figured</summary><p>${c.story(L)}</p></details>` : ""}` : `<p class="lc-story">${c.story(L)}</p>`) : ""}
      ${body}
      <div id="lce-${c.id}">${effect}${fin && L && item ? compareHTML(c, L) : ""}</div></div>`);
  }
  // public school teachers save in a 403(b), not a 401(k): same idea, so only the name changes on their cards
  const planName = (h) => { const p = careerOf() ? planOf(careerOf()) : "401(k)"; return p === "401(k)" ? h : h.replace(/401\(k\)/g, p); };
  function refreshChoices() { CHOICES.forEach((c) => { const el = $("lc-" + c.id); if (el) el.outerHTML = choiceCard(c); }); renderEF(); }
  // running emergency fund tracker in the top bar: the balance at the age of the step the student is on
  const LC_AGE = { lc_crash: 45 }; // lc_layoff: the layoff age (layoffPlan)
  // running retirement tracker in the top bar: Retirement Day net worth with every choice made so far, plus the
  // couple's total while they're married; a one-time congratulations at $1 million and at $2 million
  const retCache = { key: null, LR: null };
  function renderRet() {
    const box = $("retBox"); if (!box) return;
    if (!(S && S.started) || PAGE_DAY === 2) { box.hidden = true; return; } // Day 2 is graded questions, not the life simulation
    // until the budget is filled in, we don't know how much the student will invest, so the estimate stays at $0
    const bq = Q.find((x) => x.type === "budget");
    if (bq && !S.locked && (!(budTotal(budVals(S.answers[bq.id])) > 0) || budMinMiss())) {
      box.hidden = false; $("retAmt").textContent = "$0"; $("retNote").textContent = "Finish your budget first"; return;
    }
    const key = JSON.stringify([S.choices, S.answers, S.career, S.retireAge, S.style, S.city, S.eatOut, S.drinks, S.subs, S.sports, S.concerts, S.mw, S.carAge, S.vacSetup]);
    let LR = retCache.key === key ? retCache.LR : null;
    if (!LR) { try { LR = lifeResult(); } catch (e) { LR = null; } retCache.key = key; retCache.LR = LR; }
    if (!LR) { box.hidden = true; return; }
    box.hidden = false;
    const L = LR.L, nw = netWorth(LR).nw, hh = !!(L.fam && L.fam.married && !L.divorced);
    const both = hh && nw > 0 ? nw + Math.max(0, nw - ((L.fam && L.fam.preWed) || 0)) : nw;
    $("retAmt").textContent = (nw < 0 ? "−" : "") + money0(Math.round(Math.abs(nw)));
    $("retNote").innerHTML = `At age ${L.R}${hh && nw > 0 ? ` · your half · <strong>together: ${money0(Math.round(both))}</strong>` : hh ? " · your half" : ""}${nw < 0 ? " · in debt" : ""}`;
    const top = hh ? both : nw;
    const anyLocked = Object.keys((S.choices && S.choices.final) || {}).length > 0; // cheer only once real choices are in
    const atEnd = STEPS.length > 0 && STEPS[stepIdx()] && STEPS[stepIdx()].kind === "day1"; // no congratulations until the last page
    if (PAGE_DAY === 1 && !S.locked && anyLocked && atEnd) {
      S.cheered = S.cheered || {};
      const who = hh ? "You and your spouse" : "You";
      if (top >= 2e6 && !S.cheered.m2) { S.cheered.m2 = S.cheered.m1 = 1; save(); cheer(`🎉 Congratulations! ${who} became ${hh ? "<strong>multimillionaires</strong>" : "a <strong>multimillionaire</strong>"}: ${money0(Math.round(top))} on Retirement Day!`); }
      else if (top >= 1e6 && !S.cheered.m1) { S.cheered.m1 = 1; save(); cheer(`🎉 Congratulations! ${who} became ${hh ? "<strong>millionaires</strong>" : "a <strong>millionaire</strong>"}: ${money0(Math.round(top))} on Retirement Day!`); }
    }
  }
  // the final page (end of Day 1, and the finished exam on Day 2): a congratulations banner at the top, with confetti,
  // for anyone who ends up a multimillionaire on Retirement Day
  let multiThrown = false;
  function multiBanner() {
    const key = JSON.stringify([S.choices, S.answers, S.career, S.retireAge, S.style, S.city, S.eatOut, S.drinks, S.subs, S.sports, S.concerts, S.mw, S.carAge, S.vacSetup]);
    let LR = retCache.key === key ? retCache.LR : null;
    if (!LR) { try { LR = lifeResult(); } catch (e) { LR = null; } retCache.key = key; retCache.LR = LR; }
    let nw = null, hh = false, both = null;
    if (LR) { const L = LR.L; nw = netWorth(LR).nw; hh = !!(L.fam && L.fam.married && !L.divorced); both = hh && nw > 0 ? nw + Math.max(0, nw - ((L.fam && L.fam.preWed) || 0)) : nw; }
    else { const fq = Q.find((q) => q.finale); nw = fq && fq.finale && fq.finale.FV != null ? fq.finale.FV : null; both = nw; }
    const top = hh ? both : nw;
    if (!(top >= 2e6)) return "";
    if (!multiThrown) { multiThrown = true; setTimeout(() => { try { confetti(null, 140); } catch (e) { /* ignore */ } }, 300); }
    return `<div class="multi-banner" role="status" style="margin:0 0 14px;padding:14px 18px;border-radius:12px;background:#16a34a;color:#fff;font-size:1.15rem;text-align:center">🎉 <strong>Congratulations! ${hh ? "You and your spouse are multimillionaires" : "You're a multimillionaire"}!</strong> ${money0(Math.round(top))} on Retirement Day${hh ? " together" : ""}. 🎉</div>`;
  }
  function cheer(html) {
    const d = document.createElement("div");
    d.className = "cheer-toast no-print"; d.setAttribute("role", "status"); d.innerHTML = html;
    d.style.cssText = "position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:9000;background:#16a34a;color:#fff;padding:14px 20px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:1.1rem;max-width:90vw;text-align:center";
    document.body.appendChild(d);
    try { confetti(null, 90); } catch (e) { /* ignore */ }
    setTimeout(() => d.remove(), 7000);
  }
  function renderAnswered() {
    if (!$("answeredCount") || !Q.length) return;
    // Day 2 counts only Day 2's questions (the Day 1 budget isn't on it)
    const d1Tot = PAGE_DAY === 1 ? Q.filter(isD1Q).length + lcCards().length : PAGE_DAY === 2 ? d2Qs().length : Q.length;
    const n = PAGE_DAY === 1 ? Q.filter((q) => isD1Q(q) && answered(q)).length + lcCards().filter(lcDone).length : PAGE_DAY === 2 ? d2Qs().filter(answered).length : Q.filter(answered).length;
    $("answeredCount").textContent = `${n} / ${d1Tot}`;
    if ($("meterFill")) $("meterFill").style.width = `${(n / Math.max(1, d1Tot)) * 100}%`;
  }
  function renderEF() {
    renderAnswered();
    renderRet();
    const box = $("efBox"); if (!box) return;
    ["bigBox", "payBox", "debtBox", "nwBox"].forEach((id) => { const e = $(id); if (e) e.hidden = true; });
    if (PAGE_DAY === 2) { box.hidden = true; return; }
    const L = S && S.started ? lifePlan(styleRate()) : null;
    if (!L) { box.hidden = true; return; }
    box.hidden = false;
    let age = 18;
    if (S.locked) age = L.R;
    else if (stepMode() && STEPS.length) { const s = STEPS[stepIdx()], sec = SECTIONS.find((x) => x.id === s.sec); age = s.kind === "end" || s.kind === "day1" ? L.R : (s.id === "lc_layoff" ? layoffPlan().age : LC_AGE[s.id]) || s.age || (sec && sec.age) || 18; } // the end of Day 1 shows Retirement Day
    else age = L.R;
    const bal = L.efBal(age);
    $("efAmt").textContent = money0(Math.round(bal));
    const goal = L.efGoal(age), used = (S.choices || {}).lc_layoff === "fund" && L.layHit && age > L.layA;
    $("efNote").innerHTML = !L.efM ? "Not started yet" : age < L.start ? `Starts at age ${L.start}` : L.efFull(age) ? `Age ${Math.round(age)} · full (${L.efM} months of costs), earning about 4%${used ? " · refilled after your job loss" : ""}` : `Age ${Math.round(age)} · ${used ? "refilling after your job loss" : "building"} toward ${money0(Math.round(goal))}`;
    // big purchase savings: the budget's "saving for a big purchase" line in a high-yield savings account (about 3.5%),
    // from the first paycheck until the home is bought (then the down payment comes out of it)
    const bb = $("bigBox");
    if (bb) {
      const bq = Q.find((x) => x.type === "budget"), mo = bq ? Math.max(0, budVals(S.answers[bq.id]).big || 0) : 0, H = L.home || {};
      const fv = (yrs) => { const r = 0.035 / 12, n = Math.max(0, Math.round(yrs * 12)); return mo * ((Math.pow(1 + r, n) - 1) / r); };
      const buys = H.buying && H.age > L.start + 0.5, hName = { condo: "condo", town: "townhome", house: "house" }[H.type] || "home";
      bb.hidden = false;
      let bal = 0, note = "";
      if (!(mo > 0)) note = buys ? `Not started yet · need ${money0(Math.round((bq && bq.bigMin) || 0))}/month` : "Not started yet (optional)";
      else if (age < L.start) note = `Starts at age ${L.start}`;
      else if (buys && age >= H.age) { const left = Math.max(0, fv(H.age - L.start) - H.down); bal = left; note = `Paid ${money0(Math.round(H.down))} down on your ${hName} at ${H.age}`; }
      else { bal = fv(age - L.start); note = buys ? `Age ${Math.round(age)} · goal ${money0(Math.round(H.down))} by ${H.age}` : `Age ${Math.round(age)} · earning about 3.5%`; }
      if (mo > 0 && age >= L.start && L.bigCashAt) bal = Math.max(0, L.bigCashAt(age)); // after the home and any car down payments
      $("bigAmt").textContent = money0(Math.round(bal)); $("bigNote").innerHTML = note;
    }
    // take-home pay, debt, and net worth at this age
    if ($("payBox")) {
      const P = payAt(L, age), D = L.debtAt ? L.debtAt(age) : { total: 0 };
      $("payBox").hidden = false; $("payAmt").textContent = age < L.start ? "$0" : money0(P.pay) + "/mo";
      $("payNote").innerHTML = age < L.start ? `Starts at age ${L.start}` : `Age ${Math.round(age)}${P.wed ? (P.spHome ? " · spouse at home" : ` · + spouse ${money0(P.spPay || 0)}`) : ""}`;
      $("debtBox").hidden = false; $("debtAmt").textContent = money0(Math.round(D.total));
      const parts = [D.loan > 0.5 ? `loans ${money0(Math.round(D.loan))}` : "", D.car > 0.5 ? `car ${money0(Math.round(D.car))}` : "", D.mort > 0.5 ? `mortgage ${money0(Math.round(D.mort))}` : ""].filter(Boolean);
      $("debtNote").innerHTML = parts.length ? parts.join(" · ") : age >= L.start ? "Debt-free! 🎉" : "";
      const bq2 = Q.find((x) => x.type === "budget"), budOK = !bq2 || S.locked || (budTotal(budVals(S.answers[bq2.id])) > 0 && !budMinMiss());
      let nw = 0; try { nw = budOK ? nwAt(age) : 0; } catch (e) { nw = 0; }
      $("nwBox").hidden = false; $("nwAmt").textContent = (nw < 0 ? "−" : "") + money0(Math.round(Math.abs(nw)));
      $("nwNote").innerHTML = !budOK ? "Finish your budget first" : nw >= 1e6 ? `Age ${Math.round(age)} · a millionaire! 🎉` : `Age ${Math.round(age)} · goal: $1,000,000+`;
    }
  }
  const story = (t) => { const c = careerOf(), F = window.EXAM_FINANCE(c); return t.replace(/\{retireAge\}/g, String(retireAge())).replace(/\{aCareer\}/g, esc(aCareer(c))).replace(/\{path\}/g, esc(F.pathLabel)).replace(/\{debt\}/g, money0(F.debt)).replace(/\{salary\}/g, money0(F.salary)).replace(/\{takeHome\}/g, money0(F.takeHome)).replace(/\{goal\}/g, esc(goalOf(careerOf()))).replace(/\{aJob\}/g, esc(aJob(careerOf()))).replace(/\{job\}/g, esc(jobOf(careerOf()))); };
  // "Show formula" button on calculation questions (the formula stays open once shown).
  // Only for students with the IEP / 504 formula accommodation; everyone else uses the 📐 Formula sheet and decides which formula fits.
  const openFormulas = new Set();
  const accFormulas = () => !!(S && S.acc && S.acc.formulas);
  function formulaHelp(q) {
    if (!q.formulaHelp || !accFormulas()) return "";
    const open = openFormulas.has(q.id);
    return `<div class="formula-help no-print"><button class="btn small-btn formula-q-btn" type="button" data-formula="${q.id}" aria-expanded="${open}">📐 ${open ? "Hide formula" : "Show formula"}</button><p class="formula-line" id="fm-${q.id}"${open ? "" : " hidden"}>${q.formulaHelp}</p></div>`;
  }
  // reminder of the student's own answer to the earlier question a linked question builds on (uses: "<id>")
  // Day 2: the floating formula sheet button shows only on questions (like the calculator), not on the start or finished pages
  function fabShow(on) { const fb = document.querySelector(".formula-fab"); if (fb) fb.style.display = on ? "" : "none"; }
  // the earlier answers a question shows: its uses question, or a list (show: [...]) like 9d showing 9a, 9b and 9c
  const prevIds = (q) => (q.show && q.show.length ? q.show : q.uses ? [q.uses] : []);
  function prevNoteInner(q) {
    return prevIds(q).map((id) => prevLine(Q.find((x) => x.id === id))).filter(Boolean).join("<br>");
  }
  function prevLine(p) {
    if (!p) return "";
    const a = S.answers[p.id], has = a != null && String(a).trim() !== "", st = status(p);
    const num = has ? parseNum(a) : NaN;
    const val = !has ? "" : p.unit === "$" && !isNaN(num) ? money(num) : `${esc(String(a).trim())}${p.unit === "%" ? "%" : ""}`;
    const tag = !has ? "you haven't answered it yet" : st === "right" ? "✓ checked and correct" : st === "out" ? "✗ marked incorrect" : st === "retry" ? "✗ not correct yet, so fix it before you use it" : "not checked yet, so check it before you use it";
    return `📎 <strong>Your answer to question ${p.n}:</strong> ${val ? `<span class="prev-val">${val}</span> ` : ""}<span class="prev-tag">(${tag})</span> <a href="#q-${p.id}">Go to question ${p.n}</a>`;
  }
  const prevNote = (q) => (prevIds(q).length ? `<p class="prev-ans no-print" id="prev-${q.id}">${prevNoteInner(q)}</p>` : "");
  // a box that opens once the earlier question it builds on is settled (checked right, or out of checks)
  function revealInner(q) {
    const p = Q.find((x) => x.id === q.uses);
    const open = S.locked || !p || ["right", "out"].includes(status(p));
    return open ? q.reveal : `<p class="rd-locked">${q.revealLocked || ""}</p>`;
  }
  const revealBox = (q) => (q.reveal ? `<div class="rd-box" id="rev-${q.id}">${revealInner(q)}</div>` : "");
  function refreshPrev(id) {
    Q.filter((x) => prevIds(x).includes(id)).forEach((x) => {
      const el = $("prev-" + x.id); if (el) el.innerHTML = prevNoteInner(x);
      const rv = $("rev-" + x.id); if (rv) rv.innerHTML = revealInner(x);
    });
  }
  // calculator + rounding instructions shown on every calculation question
  function calcNote(q) {
    const d = q.decimals;
    const round = d === 2 ? (q.unit === "$" ? "Round to the nearest cent." : q.unit === "%" ? "Round to the nearest hundredth of a percent." : "Round to the nearest hundredth.")
      : d === 0 ? (q.unit === "$" ? "Round to the nearest dollar." : "Round to the nearest whole number.") : `Round to ${d} decimal place${d === 1 ? "" : "s"}.`;
    return `<p class="calc-note">🧮 ${round}${q.checkWhy ? ` <strong>${q.checkWhy}</strong>` : ""}${q.calcHelp === "ncdf" && accFormulas() ? ` <button class="btn small-btn no-print" type="button" data-ncdf-help>❓ How to use normalcdf on the calculator</button>` : ""}</p>`;
  }
  // "What would money experts say?" box (life choices and the budget question)
  function expertsHTML(c) {
    if (!(c.buffett || c.edelman || c.ramsey || c.orman)) return "";
    return `<details class="lc-experts"><summary>💬 What would money experts say?</summary>${c.buffett ? `<p class="lc-buffett"><strong>Warren Buffett:</strong> ${esc(c.buffett)}</p>` : ""}${c.edelman ? `<p class="lc-buffett lc-edelman"><strong>Ric Edelman:</strong> ${esc(c.edelman)}</p>` : ""}${c.ramsey ? `<p class="lc-buffett lc-ramsey"><strong>Dave Ramsey:</strong> ${esc(c.ramsey)}</p>` : ""}${c.orman ? `<p class="lc-buffett lc-orman"><strong>Suze Orman:</strong> ${esc(c.orman)}</p>` : ""}<p class="muted small">Tips are short summaries of each expert's well-known advice. Experts disagree sometimes, and you decide.</p></details>`;
  }
  function renderQ(q) {
    const st = status(q), a = S.answers[q.id];
    const lock = S.locked;
    let body = "";
    if (q.type === "budget") {
      const v = a || {};
      body = `${expertsHTML(q)}${PAGE_DAY === 1 && !S.locked ? `<div class="pre-calc" id="preCalc-${q.id}">${preCalcHTML(q)}</div>` : ""}<div class="bud" data-q="${q.id}"><table class="bud-table"><tbody>${BUD.map(([k, n]) => `<tr><th scope="row"><label for="bud-${q.id}-${k}">${budName(k, n)}</label></th><td><span class="unit">$</span><input id="bud-${q.id}-${k}" class="bud-in" data-q="${q.id}" data-k="${k}" type="text" inputmode="decimal" autocomplete="off" value="${esc(v[k] == null ? "" : v[k])}" ${lock ? "disabled" : ""}>${k === "big" ? (q.bigMin > 0 ? `<span class="bud-min" title="${money0(q.downAmt)} ${esc(q.downName || "home")} down payment by age ${q.downAge}">at least ${money(q.bigMin)} (down payment)</span>` : `<span class="bud-min">optional</span>`) : k === "save" && q.saveGoal ? `<span class="bud-min">aim for ${money(q.saveGoal)} (10%)</span>` : budMinOf(q, k) > 0 ? `<span class="bud-min">at least ${money(budMinOf(q, k))}</span>` : ""}</td><td class="bud-pct" id="budpct-${q.id}-${k}">${budPct(q, k)}</td></tr>`).join("")}</tbody></table><div class="bud-side" id="budlive-${q.id}">${budgetLive(q)}</div></div>${budEatHTML()}`;
    } else if (q.type === "mc") {
      body = `<div class="choices">${q.order.map((orig, pos) => `<label class="choice${String(a) === String(orig) ? " picked" : ""}"><input type="radio" name="q-${q.id}" value="${orig}" ${String(a) === String(orig) ? "checked" : ""} ${lock ? "disabled" : ""}><span class="letter">${LETTERS[pos]}</span><span>${q.choices[orig]}</span></label>`).join("")}</div>`;
    } else {
      const pre = q.unit === "$" ? `<span class="unit">$</span>` : "";
      const post = q.unit === "%" ? `<span class="unit">%</span>` : "";
      body = `${prevNote(q)}${revealBox(q)}${q.formula ? `<p class="formula-line">${q.formula}</p>` : ""}${formulaHelp(q)}${calcNote(q)}<div class="num-row"><label class="num-label" for="in-${q.id}">Your answer:</label><span class="ans-wrap">${pre}<input id="in-${q.id}" class="ans" data-q="${q.id}" type="text" inputmode="decimal" autocomplete="off" value="${esc(a == null ? "" : a)}" ${lock ? "disabled" : ""}>${post}</span></div>`;
    }
    const fb = feedback(q, st);
    const cls = S.locked ? (earned(q) === q.points ? "q-right" : earned(q) > 0 ? "q-part" : "q-wrong") : st === "right" ? "q-right" : st === "out" ? "q-wrong" : st === "retry" ? "q-retry" : "";
    const checkBtn = !S.locked && maxChecksOf(q) > 0 && (st === "open" || st === "retry")
      ? `<button class="btn small-btn check-btn" type="button" data-check="${q.id}">${st === "retry" ? "Check again" : "Check"}</button>${cpen() > 0 ? `<span class="check-warn">⚠️ A wrong check takes ${penTxt(cpen())} off your score. A correct check costs nothing.</span>` : ""}` : "";
    return `<article class="q ${cls}${q.big ? " q-big" : ""}" id="q-${q.id}"><div class="q-top"><span class="q-num">${q.n}</span><div class="q-prompt">${speakBtn(`q-${q.id}`)}${q.prompt}${q.goal && (st === "right" || S.locked) ? `<p class="q-goal">🎯 <strong>Multimillionaire move:</strong> ${q.goal}</p>` : ""}</div><span class="q-pts">${q.points} pts</span></div>${body}<div class="q-foot">${checkBtn}<div class="fb" id="fb-${q.id}" aria-live="polite">${fb}</div></div>${S.locked && CFG.showKeyAfterSubmit ? keyBlock(q) : ""}</article>`;
  }
  function feedback(q, st) {
    const c = checksOf(q);
    const half = ptsTxt(q.points * CFG.secondTryCredit);
    if (S.locked) {
      const e = earned(q);
      if (q.type === "budget") return `<span class="mark ${e === q.points ? "ok" : e > 0 ? "part" : "no"}">${e === q.points ? "✓" : e > 0 ? "½" : "✗"} ${ptsTxt(e)} / ${q.points} points</span>`;
      const pw = e > 0 && e < q.points ? partialOf(q, S.answers[q.id]).why : "";
      return `<span class="mark ${e === q.points ? "ok" : e > 0 ? "part" : "no"}">${e === q.points ? "✓" : e > 0 ? "◐" : "✗"} ${ptsTxt(e)} / ${q.points} points${pw ? ` (partial credit: ${pw})` : ""}</span>`;
    }
    const wc = wrongChecksOf(q);
    if (CHECK_PEN_CFG > 0 && cpen() === 0) {
      // accommodation: wrong checks cost nothing
      if (st === "right") return `<span class="mark ok">✓ Correct — ${q.points} of ${q.points} points</span>`;
      if (st === "out") return `<span class="mark no">✗ You're out of checks for this question.</span> ${outTip(q, c)}<span class="muted small">You can still change your answer — it will be graded when you submit.</span>`;
      if (st === "retry") {
        const tip = tipFor(q, c);
        return `<span class="mark no">✗ Not quite.</span> ${tip ? `<span class="tip-text">💡 ${tip}</span>` : ""}<span class="muted small d-block">Fix your answer and check again. You have ${maxChecksOf(q) - c.length} check${maxChecksOf(q) - c.length === 1 ? "" : "s"} left, and wrong checks don't cost you points.</span>`;
      }
      return "";
    }
    if (cpen() > 0) {
      if (st === "right") return `<span class="mark ok">✓ Correct — ${q.points} of ${q.points} points</span>${wc ? ` <span class="muted small d-block">Your wrong check${wc === 1 ? "" : "s"} took ${penTxt(wc * cpen())} off your score.</span>` : ""}`;
      if (st === "out") return `<span class="mark no">✗ You're out of checks for this question.</span> ${outTip(q, c)}<span class="muted small">Your wrong checks took ${penTxt(wc * cpen())} off your score. You can still change your answer — it will be graded when you submit.</span>`;
      if (st === "retry") {
        const tip = tipFor(q, c);
        return `<span class="mark no">✗ Not quite. −${penTxt(cpen())}.</span> ${tip ? `<span class="tip-text">💡 ${tip}</span>` : ""}<span class="muted small d-block">Fix your answer. You have ${maxChecksOf(q) - c.length} check${maxChecksOf(q) - c.length === 1 ? "" : "s"} left, but another wrong check takes ${penTxt(cpen())} more off your score.</span>`;
      }
      return "";
    }
    if (st === "right") return `<span class="mark ok">✓ Correct${creditMult(q) < 1 ? ` on your 2nd try — ${half} of ${q.points} points` : ` — ${q.points} of ${q.points} points`}</span>`;
    if (st === "out") return `<span class="mark no">✗ You're out of checks for this question.</span> ${outTip(q, c)}<span class="muted small">You can still change your answer — it will be graded when you submit.</span>`;
    if (st === "retry") {
      const tip = tipFor(q, c);
      return `<span class="mark no">✗ Not quite.</span> ${tip ? `<span class="tip-text">💡 ${tip}</span>` : ""}<span class="muted small d-block">Fix your answer and check again for ${half} of ${q.points} points.</span>`;
    }
    return "";
  }
  // hint for a wrong check, from the student's latest checked answer (Day 2 calculation questions spot common mistakes)
  function tipFor(q, c) {
    const last = c && c.length ? c[c.length - 1] : null;
    if (!last) return "";
    if (q.type === "mc") return q.hint || "";
    if (q.type === "budget") return budRules(q, last.val).filter((r) => !r.ok).map((r) => r.miss()).join(" ");
    const v = parseNum(last.val), a = q.answer;
    if (typeof a === "number" && !isNaN(v) && a !== 0 && v !== 0) {
      const near2 = (x, y) => Math.abs(x - y) <= Math.max(Math.abs(y) * 0.006, 0.006);
      if (roundedTooMuch(q, last.val)) return `So close! Check your rounding: give your answer to ${q.decimals || 0} decimal place${q.decimals === 1 ? "" : "s"}${q.decimals ? "" : " (a whole number)"}.`;
      if (q.unit === "%" && near2(v, a / 100)) return "That looks like a decimal. The question asks for a percent, so multiply by 100.";
      if (near2(v, a * 100) || near2(v, a / 100) || near2(v, a * 10) || near2(v, a / 10)) return `Check your decimal point: your answer is about ${near2(v, a * 100) || near2(v, a / 100) ? 100 : 10} times too ${Math.abs(v) > Math.abs(a) ? "big" : "small"}.`;
    }
    try { return (q.diag && q.diag(v)) || ""; } catch (e) { return ""; }
  }
  // out of checks after a wrong check: still show what probably went wrong, so the student can fix it before submitting
  function outTip(q, c) {
    const last = c && c.length ? c[c.length - 1] : null;
    if (!last || isRight(q, last.val)) return "";
    const t = tipFor(q, c);
    return t ? `<span class="tip-text">💡 ${t}</span> ` : "";
  }
  function keyBlock(q) {
    if (q.type === "budget") {
      const rules = budRules(q, S.answers[q.id]);
      const m = q.mins, base = NEED_KEYS.reduce((t, k) => t + (m[k] || 0), 0) + q.payment + (q.saveMin || 0) + (q.efMin || 0) + eatAll() + subsMin() + extraMin();
      const short = budShort(q), keySave = short ? (q.saveMin || 0) : Math.round(Math.max(q.saveMin || 0, Math.min(q.saveGoal || 0, q.takeHome - base - funMin())) * 100) / 100; // save 10% when it fits
      const fun = short ? funMin() : Math.round((q.takeHome - base - keySave + (q.saveMin || 0)) * 100) / 100;
      return `<div class="ans-key no-print"><p><strong>Your budget:</strong></p><ul>${rules.map((r) => `<li>${r.ok ? "✓" : "✗"} ${r.text} (${r.pts} pt${r.pts === 1 ? "" : "s"})</li>`).join("")}</ul>
        <p><strong>One budget that works:</strong> ${NEED_KEYS.map((k) => `${budName(k, "") ? budName(k, "").replace(/^\S+ /, "").toLowerCase() : NEED_NAMES[k]} ${money(m[k] || 0)}`).join(", ")}, student loan ${money(q.payment)}, savings &amp; investing ${money(keySave)}, emergency fund ${money(q.efMin || 0)}, eating out, drinks &amp; delivery ${money(eatAll())}, subscriptions ${money(subsMin())}, shopping, pets &amp; extras ${money(extraMin())}, entertainment &amp; hobbies ${money(fun)} = ${money(short ? budFloor(q) : q.takeHome)}. ${short ? `That's ${money(short)} more than you take home, so it goes on a credit card. Eating out and buying drinks less often is the fastest way to live within your means.` : "Moving some of the wants money to your loan or your 401k makes you debt-free — and rich — sooner."}</p></div>`;
    }
    const work = q.type === "mc" ? `<p>${q.explain}</p>` : `<ul>${q.work.map((w) => `<li>${w}</li>`).join("")}</ul>`;
    return `<div class="ans-key no-print"><p><strong>Correct answer:</strong> ${correctShown(q)}${earned(q) < q.points ? (isRight(q, S.answers[q.id]) ? ` <span class="muted">(you got it after a wrong check, so it earned ${Math.round(CFG.secondTryCredit * 100)}% credit)</span>` : ` <span class="muted">(you answered ${shownAnswer(q, S.answers[q.id])}${partialOf(q, S.answers[q.id]).why ? `: partial credit, ${partialOf(q, S.answers[q.id]).why}` : ""})</span>`) : ""}</p>${work}</div>`;
  }

  function computeGrade() {
    const secs = SECTIONS.map((sec) => {
      const qs = (TWO_DAYS_CFG ? d2Qs() : Q).filter((q) => q.section === sec.id);
      return { id: sec.id, title: sec.title, age: sec.age, emoji: sec.emoji, badge: sec.badge, pts: qs.reduce((s, q) => s + q.points, 0), got: qs.reduce((s, q) => s + earned(q), 0), right: qs.filter((q) => earned(q) === q.points).length, n: qs.length };
    });
    const lcN = lcCards().length, lcGotPts = lcGot();
    const leaves = countedLeaves().length, penalty = leavePts(), awayText = fmtDur(awayMs());
    const wrong = wrongChecks(), checkPen = wrong * cpen(), escs = escCount(), escPen = escPts();
    const blank = (TWO_DAYS_CFG ? d2Qs() : Q).filter((q) => !answered(q)).length;
    if (!TWO_DAYS_CFG) {
      const raw = secs.reduce((s, x) => s + x.got, 0) + lcGotPts;
      return { secs, lcN, lcGot: lcGotPts, raw, leaves, penalty, awayText, wrong, checkPen, escs, escPen, got: Math.max(0, raw - penalty - checkPen - escPen), total: TOTAL(), blank };
    }
    // two separate grades. Leaving the exam and Esc count on the day they happened (before or after Day 2 started).
    const d2at = S.day2 || Infinity, r1 = (x) => Math.round(x * 10) / 10;
    const capL = CFG.maxLeavePenalty == null ? Infinity : CFG.maxLeavePenalty, capE = CFG.maxEscPenalty == null ? Infinity : CFG.maxEscPenalty;
    const lv = countedLeaves(), ex = S.escs || [];
    const day = (atDay1) => {
      const L = lv.filter((l) => (l.at < d2at) === atDay1).length, E = ex.filter((t) => (t < d2at) === atDay1).length;
      return { leaves: L, escs: E, penalty: atDay1 ? 0 : Math.min(capL, L * penaltyEachRaw()), escPen: atDay1 ? 0 : Math.min(capE, E * escEachRaw()) };
    };
    const p1 = day(true), p2 = day(false);
    // Day 1 = life choices (credit for answering, can't be wrong) + the budget question (the one graded question on Day 1)
    const bq = Q.find(isD1Q), budPts = bq ? bq.points : 0, budGot = bq ? earned(bq) : 0, lcOf = DAY1_PTS - budPts;
    // 1 point per life choice; a card that doesn't apply to this student's career (like the union card) counts as answered.
    // A student with more cards than that (every new car, a spouse's cars) shares the same life-choice points among them,
    // so Day 1 is always out of the same total.
    const lcPts = !lcN ? 0 : lcN * LC_PTS <= lcOf ? r1(lcGotPts + Math.max(0, lcOf - lcN * LC_PTS)) : r1(lcGotPts * lcOf / (lcN * LC_PTS));
    const d1raw = r1(lcPts + budGot);
    const d1 = S.noDay1 ? null : d1raw; // no points come off on Day 1 for leaving the exam or pressing Esc
    const raw = secs.reduce((s, x) => s + x.got, 0), total = TOTAL();
    const got = Math.max(0, raw - p2.penalty - p2.escPen - checkPen);
    return { two: true, secs, lcN, lcGot: lcGotPts, lcPts, lcOf, bq, budPts, budGot, d1raw, d1, d1Pts: DAY1_PTS, p1, p2, raw, leaves, penalty: p1.penalty + p2.penalty, awayText, wrong, checkPen, escs, escPen: p1.escPen + p2.escPen,
      got, total, pct: total ? r1(got / total * 100) : 0, blank };
  }
  // time on the exam, time away from it, and breaks
  function timeLine() {
    const F = S.final, ms = (x) => (typeof x === "number" ? x : new Date(x).getTime()), start = ms(S.started), end = ms((F && F.when) || Date.now());
    if (!isFinite(start) || !isFinite(end)) return "";
    const used = Math.max(0, end - start), awayT = awayMs(), br = (S.breaks || []).filter((b) => b.back).reduce((t, b) => t + (b.back - b.at), 0);
    return `<p class="time-line">⏱️ <strong>Time used:</strong> ${fmtDur(used)} · <strong>On other tabs, windows, or apps:</strong> ${fmtDur(awayT)} · <strong>On the exam:</strong> ${fmtDur(Math.max(0, used - awayT - br))}${br ? ` · <strong>Breaks:</strong> ${fmtDur(br)}` : ""}</p>`;
  }
  function renderGradeBox(G, el, submitted) {
    const F = S.final;
    if (G.two) return renderGradeBox2(G, el, submitted, PAGE_DAY === 2);
    const total = Math.round(G.got * 10) / 10;
    el.innerHTML = `<div class="grade-top"><div class="grade-pts"><span class="label">Points</span><b>${ptsTxt(total)} / ${G.total}</b></div>
      <div class="grade-pct"><span class="label">Grade</span><b>${((total / G.total) * 100).toFixed(1)}%</b></div>
      <div class="grade-notes"><strong>${esc(CFG.title)}</strong>${G.blank ? `<br>${G.blank} question${G.blank === 1 ? "" : "s"} left blank` : ""}${submitted && F ? `<br>Submitted ${new Date(F.when).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}${F.minutes != null ? ` · ${F.minutes} min` : ""}` : ""}</div></div>
      <table class="grade-table"><tbody>${G.secs.map((s, i) => `<tr><td>${s.emoji} Ch. ${i + 1} (age ${s.age}): ${esc(s.title)}</td><td class="num">${s.right} of ${s.n} fully correct</td><td class="num"><b>${ptsTxt(s.got)}</b> / ${s.pts}</td></tr>`).join("")}${G.lcN ? `<tr><td>🔀 Life choices (${LC_PTS} point each for locking in an answer)</td><td class="num">${G.lcGot / LC_PTS} of ${G.lcN} answered</td><td class="num"><b>${ptsTxt(G.lcGot)}</b> / ${G.lcN * LC_PTS}</td></tr>` : ""}${S.noDay1 ? `<tr><td>🔀 Life choices: <b>missed Day 1</b> (excused, not counted)</td><td class="num"></td><td class="num">—</td></tr>` : ""}</tbody>
      <tr class="sub-row"><td>Points from your answers</td><td class="num"></td><td class="num"><b>${ptsTxt(Math.round(G.raw * 10) / 10)}</b> / ${G.total}</td></tr>
      <tr class="leave-row"><td>❌ Wrong checks: ${G.wrong}${S.acc && S.acc.noCheckPen ? " (no penalty: accommodation)" : ` (${penTxt(cpen())} off each)`}</td><td class="num"></td><td class="num"><b>${G.checkPen ? "−" + ptsTxt(G.checkPen) : "0"}</b></td></tr>
      <tr class="leave-row"><td>⚠️ Left the exam (new tab, window, app, minimized, or left full screen): ${G.leaves} time${G.leaves === 1 ? "" : "s"}${penaltyEach() ? ` (${ptsTxt(penaltyEach())} off each${CFG.maxLeavePenalty != null ? `, up to ${ptsTxt(CFG.maxLeavePenalty)}` : ""})` : " (no penalty)"}</td><td class="num">${G.awayText} away</td><td class="num"><b>${G.penalty ? "−" + ptsTxt(G.penalty) : "0"}</b></td></tr>
      <tr class="leave-row"><td>⛔ Pressed the Esc key: ${G.escs} time${G.escs === 1 ? "" : "s"}${escEach() ? ` (${ptsTxt(escEach())} off each${CFG.maxEscPenalty != null ? `, up to ${ptsTxt(CFG.maxEscPenalty)}` : ""})` : " (no penalty)"}</td><td class="num"></td><td class="num"><b>${G.escPen ? "−" + ptsTxt(G.escPen) : "0"}</b></td></tr>
      <tfoot><tr><td>Total</td><td class="num"><b>${((total / G.total) * 100).toFixed(1)}%</b></td><td class="num"><b>${ptsTxt(total)}</b> / ${G.total}</td></tr></tfoot></table>${timeLine()}`;
  }

  // two days: Day 1 out of 30 and Day 2 as a percent, each with its own penalties
  function renderGradeBox2(G, el, submitted, d2only) {
    // Day 2: points by unit (the teacher's units), not by chapter
    const unitRows = () => UNIT_NAMES.map(([k, name]) => {
      const qs = Q.filter((q) => !q.stub && !isD1Q(q) && Q_UNIT[q.id] === k); if (!qs.length) return "";
      const got = qs.reduce((s, q) => s + earned(q), 0), pts = qs.reduce((s, q) => s + q.points, 0), right = qs.filter((q) => earned(q) >= q.points).length;
      return `<tr><td>${UNIT_EMOJI[k]} ${name} <span class="muted">(question${qs.length === 1 ? "" : "s"} ${qs.map((q) => q.n).join(", ")})</span></td><td class="num">${right} of ${qs.length} fully correct</td><td class="num"><b>${ptsTxt(Math.round(got * 100) / 100)}</b> / ${pts}</td></tr>`;
    }).join("");
    const F = S.final, pen = (n) => (n ? "−" + ptsTxt(Math.round(n * 10) / 10) : "0");
    const leaveTxt = (n) => `⚠️ Left the exam (new tab, window, app, minimized, or left full screen): ${n} time${n === 1 ? "" : "s"}${penaltyEachRaw() ? ` (${ptsTxt(penaltyEachRaw())} off each${CFG.maxLeavePenalty != null ? `, up to ${ptsTxt(CFG.maxLeavePenalty)}` : ""})` : " (no penalty)"}`;
    const escTxt = (n) => `⛔ Pressed the Esc key: ${n} time${n === 1 ? "" : "s"}${escEachRaw() ? ` (${ptsTxt(escEachRaw())} off each${CFG.maxEscPenalty != null ? `, up to ${ptsTxt(CFG.maxEscPenalty)}` : ""})` : " (no penalty)"}`;
    const d1Show = G.d1 == null ? "Missed" : `${ptsTxt(G.d1)} / ${G.d1Pts}`;
    const d1Rows = d2only ? "" : `      <tr class="sub-row"><td colspan="3"><b>📅 Day 1: Life choices &amp; your budget</b> (out of ${G.d1Pts})</td></tr>
      ${G.d1 == null ? `<tr><td>🔀 Missed Day 1</td><td class="num"></td><td class="num">—</td></tr>` : `<tr><td>🔀 Life choices locked in: ${G.lcGot / LC_PTS} of ${G.lcN} (${LC_PTS} point each for answering)</td><td class="num"></td><td class="num"><b>${ptsTxt(G.lcPts)}</b> / ${G.lcOf}</td></tr>
      ${G.bq ? `<tr><td>💰 Your budget (graded)</td><td class="num">${G.budGot === G.budPts ? "fully correct" : answered(G.bq) ? "" : "blank"}</td><td class="num"><b>${ptsTxt(Math.round(G.budGot * 10) / 10)}</b> / ${G.budPts}</td></tr>` : ""}
      ${G.p1.leaves || G.p1.escs ? `<tr class="leave-row"><td>Day 1: left the exam ${G.p1.leaves} time${G.p1.leaves === 1 ? "" : "s"}, pressed Esc ${G.p1.escs} time${G.p1.escs === 1 ? "" : "s"} (recorded, no points off on Day 1)</td><td class="num"></td><td class="num">0</td></tr>` : ""}`}
      <tr class="sub-row"><td><b>Day 1 total</b></td><td class="num"></td><td class="num"><b>${d1Show}</b></td></tr>`;
    el.innerHTML = `<div class="grade-top">${d2only ? "" : `<div class="grade-pts"><span class="label">Day 1 (life choices &amp; budget)</span><b>${d1Show}</b></div>`}
      <div class="grade-pct"><span class="label">Day 2 grade</span><b>${G.pct.toFixed(1)}%</b></div>
      <div class="grade-notes">${d2only ? "Day 2 grade (a percent, out of 100)." : `<strong>${esc(CFG.title)}</strong>` + `<br>Two separate grades: Day 1 is out of ${G.d1Pts} points. Day 2 is a percent (out of 100).`}${G.blank ? `<br>${G.blank} question${G.blank === 1 ? "" : "s"} left blank` : ""}${submitted && F ? `<br>Submitted ${new Date(F.when).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}${F.minutes != null ? ` · ${F.minutes} min` : ""}` : ""}</div></div>
      <table class="grade-table"><tbody>
${d1Rows}
      <tr class="sub-row"><td colspan="3"><b>📅 Day 2: Graded questions</b>${S.acc && S.acc.fewer ? " (fewer questions: accommodation)" : ""}</td></tr>
      ${d2only ? unitRows() : G.secs.filter((s) => s.n).map((s, i) => `<tr><td>${s.emoji} Ch. ${i + 1} (age ${s.age}): ${esc(s.title)}</td><td class="num">${s.right} of ${s.n} fully correct</td><td class="num"><b>${ptsTxt(s.got)}</b> / ${s.pts}</td></tr>`).join("")}
      <tr class="sub-row"><td>Points from your answers</td><td class="num"></td><td class="num"><b>${ptsTxt(Math.round(G.raw * 10) / 10)}</b> / ${G.total}</td></tr>
      <tr class="leave-row"><td>❌ Wrong checks: ${G.wrong}${S.acc && S.acc.noCheckPen ? " (no penalty: accommodation)" : ` (${penTxt(cpen())} off each)`}</td><td class="num"></td><td class="num"><b>${pen(G.checkPen)}</b></td></tr>
      <tr class="leave-row"><td>${leaveTxt(G.p2.leaves)}</td><td class="num">${G.awayText} away${d2only ? "" : " (both days)"}</td><td class="num"><b>${pen(G.p2.penalty)}</b></td></tr>
      <tr class="leave-row"><td>${escTxt(G.p2.escs)}</td><td class="num"></td><td class="num"><b>${pen(G.p2.escPen)}</b></td></tr></tbody>
      <tfoot><tr><td>Day 2 total (${ptsTxt(Math.round(G.got * 10) / 10)} of ${G.total} points)</td><td class="num"></td><td class="num"><b>${G.pct.toFixed(1)}%</b></td></tr></tfoot></table>${timeLine()}`;
  }

  // Day 1 printout: the Day 1 score, the budget, and every life choice
  function printDay1() {
    $("printSheet").innerHTML = day1Sheet();
    window.print();
  }
  // the Day 1 printout (the only printout on the Day 1 page, from the button or the browser's own Print)
  function day1Sheet() {
    const G = computeGrade(), LR = lifeResult(), bq = Q.find(isD1Q);
    const dt = new Date().toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
    let h = `<div class="ps-head"><div><strong>Name:</strong> ______________________</div><div><strong>Printed:</strong> ${dt}</div><div><strong>Version:</strong> ${versionCode()}</div><div><strong>Career:</strong> ${esc(careerOf().title)}${outlookShort(careerOf())}</div><div><strong>Retirement age:</strong> ${retireAge()}</div></div>
      <h2 style="margin:8px 0">📅 Day 1: Life choices &amp; your budget</h2>
      <table class="ps-table"><tbody>
        <tr><td>🔀 Life choices locked in: ${G.lcGot / LC_PTS} of ${G.lcN} (${LC_PTS} point each)</td><td class="ps-pts">${ptsTxt(G.lcPts)}/${G.lcOf}</td></tr>
        ${bq ? `<tr><td>💰 Budget: ${shownAnswer(bq, S.answers[bq.id])}</td><td class="ps-pts">${ptsTxt(Math.round(G.budGot * 10) / 10)}/${G.budPts}</td></tr>` : ""}
        <tr><td><strong>Day 1 total</strong></td><td class="ps-pts"><strong>${G.d1 == null ? "—" : ptsTxt(G.d1)}/${G.d1Pts}</strong></td></tr></tbody></table>`;
    if (LR) h += `<h3>Your life choices</h3><table class="ps-table"><tbody>${LR.items.filter((x) => !x.auto).map((x) => `<tr><td>${x.c.emoji || ""} ${esc(x.c.title)}</td><td>${x.opt ? (typeof x.opt.label === "function" ? x.opt.label(LR.L) : x.opt.label) : "<em>not chosen</em>"}</td></tr>`).join("")}</tbody></table>
      <p><strong>Retirement Day preview (net worth):</strong> ${money(Math.round(netWorth(LR).nw)).replace(/\.00$/, "")}</p>`;
    if (LR) { const fq = Q.find((q) => q.finale); if (fq) try { finaleHTML(fq); } catch (e) { /* optional */ } } // fills histCache
    const HC = LR ? histCache : null, d0p = (x) => money(Math.round(x)).replace(/\.00$/, "");
    if (HC && HC.broke) h += `<h3>💡 Your retirement money ran out. Better moves you could have made</h3>
      ${HC.moves.length ? `<table class="ps-table"><tbody>${HC.moves.map((m) => `<tr><td>${m.emoji} <strong>${esc(m.title)}</strong>: ${esc(m.tip)}</td><td class="ps-pts">cost ${d0p(m.cost)}</td></tr>`).join("")}</tbody></table>` : ""}
      <p>And the big one: <strong>start investing early, invest 20% every year, and never touch your 401(k) before retirement.</strong></p>`;
    else     if (HC) h += `<h3>📜 Your retirement money vs. history</h3>
      <p>Years investing = retirement age − age you start investing = ${HC.R} − ${HC.start} = <strong>${HC.N} consecutive years</strong></p>
      <table class="ps-table"><tbody>
        <tr><td>😀 Best ${HC.N} consecutive years in history (${HC.best.from}–${HC.best.to})</td><td class="ps-pts"><strong>${d0p(HC.inv * HC.best.x)}</strong></td></tr>
        <tr><td>📈 Your estimate (a steady ${(HC.rate * 100).toFixed(2)}% a year)</td><td class="ps-pts">${d0p(HC.inv)}</td></tr>
        <tr><td>😟 Worst ${HC.N} consecutive years in history (${HC.worst.from}–${HC.worst.to})</td><td class="ps-pts"><strong>${d0p(HC.inv * HC.worst.x)}</strong></td></tr></tbody></table>
      <p class="muted small">Your 401(k) and other investments on Retirement Day, replayed through all ${HC.n} real ${HC.N}-year stretches from 1928 to 2025.</p>`;
    return h;
  }
  // which of the teacher's units each Day 2 question comes from (shown on the Day 2 printout)
  const Q_UNIT = { b1: "bud", b5: "bud", b3: "bud", b6: "bud", t5: "tax", t1: "tax", t2: "tax", t3a: "tax", t3b: "tax", t3c: "tax", t3: "tax", t4: "tax",
    d1a: "u4", d1: "u4", c1: "u4", c2: "u4", c3: "u4", c5: "u4", c6: "u4", c7: "u4", s1: "u1", s10: "u1", s4: "u2", s8: "u2", s9: "u2", s5: "u3", s6: "u3", s7a: "u3", s7: "u3",
    i1: "u7", i2: "u7", i3: "u7", i4: "u7", i5: "u7", i6: "u7", i7a: "u7", i7: "u7", i8a: "u7", i8: "u7" };
  const UNIT_NAMES = [["u1", "Unit 1: Exploring Data"], ["u2", "Unit 2: Normal Distributions & the Empirical Rule"], ["u3", "Unit 3: Correlation & Regression"],
    ["u4", "Unit 4: Credit Basics"], ["bud", "Unit 5: Budgeting Strategies"], ["tax", "Unit 6: Taxes & Fundamentals of Algebra"], ["u7", "Unit 7: Investing & Exponential Functions"]];
  const UNIT_EMOJI = { u1: "📊", u2: "🔔", u3: "📈", u4: "💳", bud: "💰", tax: "🧾", u7: "🌱" };
  function renderPrintSheet() {
    if (PAGE_DAY === 1) { $("printSheet").innerHTML = day1Sheet(); return; } // Day 1 never prints Day 2
    const G = computeGrade();
    const sub = S.locked;
    let h = `<div class="ps-head"><div><strong>Name:</strong> ______________________</div><div><strong>Date:</strong> ${new Date((S.final && S.final.when) || Date.now()).toLocaleDateString("en-US")}</div><div><strong>Version:</strong> ${versionCode()}</div>${PAGE_DAY !== 2 ? `<div><strong>Career:</strong> ${esc(careerOf().title)}${outlookShort(careerOf())}</div>` : ""}${styleOf() && PAGE_DAY !== 2 ? `<div><strong>Investment style:</strong> ${esc(styleOf().expert)} (about ${(Math.round(styleRate() * 10000) / 100)}% a year)</div>` : ""}${S.eatOut != null && PAGE_DAY !== 2 ? `<div><strong>Eating out:</strong> ${S.eatOut} time${S.eatOut === 1 ? "" : "s"} a week (about ${money0(Math.round(eatMonthly()))} a month)</div>` : ""}${S.drinks != null && PAGE_DAY !== 2 ? `<div><strong>Drinks out:</strong> ${S.drinks} a week (about ${money0(Math.round(drinkMonthly()))} a month)</div>` : ""}</div>`;
    const dt = (x) => new Date(x).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" });
    h += `<div class="ps-head"><div><strong>Started:</strong> ${S.started ? dt(S.started) : "not started"}</div><div><strong>Completed:</strong> ${sub && S.final && S.final.when ? dt(S.final.when) : "not completed (not submitted yet)"}</div></div>`;
    if (!sub) h += `<p class="ps-warn">NOT SUBMITTED — this is not a final grade. Click “Submit &amp; print” on the exam to turn it in.</p>`;
    h += `<div class="grade-box" id="psGrade"></div>`;
    const groups = PAGE_DAY === 2 ? UNIT_NAMES.map(([k, name]) => ({ head: `${UNIT_EMOJI[k]} ${name}`, qs: Q.filter((q) => !q.stub && !isD1Q(q) && Q_UNIT[q.id] === k) })).filter((g) => g.qs.length)
      : SECTIONS.map((sec, si) => ({ head: `${sec.emoji} Chapter ${si + 1} · Age ${sec.age}: ${esc(sec.title)}`, qs: Q.filter((q) => q.section === sec.id && !q.stub && isD1Q(q)) }));
    groups.forEach((gr) => {
      h += `<h3>${gr.head}</h3><table class="ps-table"><tbody>`;
      gr.qs.forEach((q) => { // each day prints only its own work
        const e = earned(q), c = checksOf(q);
        const w = c.filter((x) => !x.ok).length;
        const pw = e > 0 && e < q.points ? partialOf(q, S.answers[q.id]).why : "";
        const tries = (pw ? ` <span class="muted">(partial credit: ${pw})</span>` : "") + (c.length ? ` <span class="muted">(checked ${c.length}×${w && cpen() ? `, ${w} wrong: −${penTxt(w * cpen())}` : ""})</span>` : "");
        h += `<tr><td class="ps-n">${q.n}.</td><td class="ps-q">${stripLong(q.prompt)}<div class="ps-a"><strong>Answer:</strong> ${shownAnswer(q, S.answers[q.id])}${tries}${CFG.printKey && sub && e < q.points ? `<br><strong>Correct:</strong> ${correctShown(q)}` : ""}</div></td><td class="ps-pts ${e === q.points ? "ok" : e > 0 ? "part" : "no"}">${e === q.points ? "✓" : e > 0 ? "½" : "✗"} ${ptsTxt(e)}/${q.points}</td></tr>`;
      });
      h += `</tbody></table>`;
    });
    const lv = S.leaves || [];
    const acc = accList(), br = S.breaks || [];
    if (acc.length || br.length) h = h.replace('<div class="grade-box" id="psGrade"></div>', `<div class="grade-box" id="psGrade"></div><p class="ps-leaves"><strong>Accommodations:</strong> ${acc.length ? acc.join(", ") : "none"}${br.length ? ` · <strong>Breaks:</strong> ${br.length}, ${fmtDur(br.reduce((t, b) => t + (b.back - b.at), 0))} in all` : ""}</p>`);
    const ex = S.escs || [];
    h = h.replace('<div class="grade-box" id="psGrade"></div>', `<div class="grade-box" id="psGrade"></div><p class="ps-leaves"><strong>Pressed the Esc key: ${ex.length} time${ex.length === 1 ? "" : "s"}${ex.length ? ":" : ""}</strong> ${ex.length ? ex.map((t, k) => `${k + 1}) ${new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })}`).join(", ") : "never"}</p>`);
    h = h.replace('<div class="grade-box" id="psGrade"></div>', `<div class="grade-box" id="psGrade"></div>${deviceLine()}<p class="ps-leaves"><strong>Time on other tabs, windows, or apps: ${fmtDur(awayMs())} in all (left the exam ${lv.length} time${lv.length === 1 ? "" : "s"}${shortLeaves().length ? `; ${shortLeaves().length} short interruption${shortLeaves().length === 1 ? "" : "s"} with no points off` : ""}):</strong> ${lv.length ? "" : "none"}${lv.map((l, k) => `${k + 1}) ${new Date(l.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })}, ${l.why === "online" ? "went online (airplane mode off or Wi-Fi on)" : l.why === "fullscreen" ? "left full screen" : l.why === "tab" ? "new tab or minimized" : "new window or app"}, ${l.back ? fmtDur(l.back - l.at) : "did not return"}${isShort(l) ? " (short interruption, no points off)" : ""}${l.forgiven ? " (points restored by teacher)" : ""}`).join(" · ")}</p>`);
    $("printSheet").innerHTML = h;
    renderGradeBox(G, $("psGrade"), sub);
    if (sub) {
      const got = G.secs.filter((x) => x.got / x.pts >= 0.8);
      const LR = lifeResult();
      if (PAGE_DAY !== 2 && LR && LR.items.some((x) => x.opt && !x.auto)) $("psGrade").insertAdjacentHTML("afterend", `<p class="ps-badges"><strong>Life choices:</strong> ${LR.items.filter((x) => x.opt && !x.auto).map((x) => `${esc(x.c.title)}: ${typeof x.opt.label === "function" ? x.opt.label(LR.L) : x.opt.label}`).join(" · ")} <strong>Net worth with choices: ${money(Math.round(netWorth(LR).nw)).replace(/\.00$/, "")}</strong></p>`);
      $("psGrade").insertAdjacentHTML("afterend", `<p class="ps-badges"><strong>Badges earned (${got.length} of ${G.secs.length}):</strong> ${got.length ? got.map((x) => `${x.emoji} ${esc(x.badge)}`).join(" · ") : "none yet"}</p>`);
    }
  }
  const stripLong = (html) => html.replace(/<span class="muted">.*?<\/span>/g, "");

  // Day 1's road is a timeline of the student's life: the budget, then each decade of choices (with the ages they
  // happen), then Retirement Day. Each stop jumps to its first step.
  const D1_STAGES = [{ id: "budget", emoji: "💰", name: "Budget" }, { id: "20s", emoji: "🎓", name: "Your 20s" }, { id: "30s", emoji: "🏡", name: "Your 30s" },
    { id: "40s", emoji: "💼", name: "Your 40s" }, { id: "50s", emoji: "🌅", name: "Your 50s+" }, { id: "retire", emoji: "🏖️", name: "Retire" }];
  const L0age = () => { try { return window.EXAM_FINANCE(careerOf()).startAge || 18; } catch (e) { return 18; } };
  const stageOf = (age) => (age < 30 ? "20s" : age < 40 ? "30s" : age < 50 ? "40s" : "50s");
  const stepDone = (x) => (x.kind === "q" ? answered(x.q) : x.kind === "lc" ? lcDone(x.c) : false);
  function renderRoad() {
    if (PAGE_DAY === 1) {
      const work = STEPS.filter((x) => x.kind === "q" || x.kind === "lc"), all = work.length && work.every(stepDone);
      $("road").innerHTML = D1_STAGES.map((g) => {
        const list = g.id === "retire" ? STEPS.filter((x) => x.kind === "day1") : work.filter((x) => x.stage === g.id);
        if (!list.length) return "";
        const ages = list.map((x) => (g.id === "retire" ? retireAge() : g.id === "budget" ? L0age() : Math.floor(x.age))).filter((a) => a != null);
        const lo = Math.min(...ages), hi = Math.max(...ages), done = g.id === "retire" ? all : list.every(stepDone);
        return `<a class="stop${done ? " done" : ""}" href="#" data-sec="${g.id}" title="${esc(g.name)}: ${lo === hi ? `age ${lo}` : `ages ${lo} to ${hi}`}"><span class="dot">${done ? "✓" : g.emoji}</span><span class="stop-age">${lo === hi ? lo : `${lo}–${hi}`}</span><span class="stop-name">${esc(g.name)}</span></a>`;
      }).join("");
      markCurrent();
      return;
    }
    const d1o = PAGE_DAY === 1 ? d1Order() : null;
    $("road").innerHTML = SECTIONS.map((sec, i) => {
      const qs = Q.filter((q) => q.section === sec.id && (PAGE_DAY !== 1 || isD1Q(q)));
      const lcs = d1o ? d1o.filter((x) => x.kind === "lc" && x.sec === sec.id) : [];
      if (d1o && !qs.length && !lcs.length && sec.id !== "retire") return ""; // Day 1: only chapters with Day 1 work
      const done = qs.every(answered) && lcs.every((x) => lcDone(x.c));
      // Day 2: under each chapter, the question numbers it holds (Q1–3), not a story age
      const nums = PAGE_DAY === 2 ? [...new Set(STEPS.filter((x) => x.kind === "q" && x.sec === sec.id).map((x) => parseInt(String(x.q.n), 10)).filter((v) => !isNaN(v)))] : [];
      if (PAGE_DAY === 2 && !nums.length) return "";
      const tag = PAGE_DAY === 2 ? `Q${nums[0]}${nums.length > 1 ? `–${nums[nums.length - 1]}` : ""}` : sec.age;
      return `<a class="stop${done ? " done" : ""}" href="#sec-${sec.id}" data-sec="${sec.id}" title="${sec.unit ? `Unit ${sec.unit}` : `Chapter ${i + 1}`}: ${esc(sec.title)}"><span class="dot">${done ? "✓" : d1o && !qs.length && sec.id !== "retire" ? "🔀" : sec.emoji}</span><span class="stop-age">${tag}</span><span class="stop-name">${esc(d1o ? (sec.id === "retire" ? sec.short : qs.length ? sec.short : "Choices") : sec.short)}</span></a>`;
    }).join("");
    markCurrent();
  }
  let currentSec = null;
  function markCurrent() { document.querySelectorAll("#road .stop").forEach((a) => a.classList.toggle("here", a.dataset.sec === currentSec)); }
  let observer = null;
  function observeChapters() {
    if (!("IntersectionObserver" in window)) return;
    if (observer) observer.disconnect();
    if (stepMode()) return; // one question at a time: the current step sets the chapter
    observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { currentSec = e.target.id.replace("sec-", ""); markCurrent(); } });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("#exam .section").forEach((el) => observer.observe(el));
  }
  // ---------- one question at a time (for every student until they submit) ----------
  let STEPS = [];
  const stepMode = () => !!(S && S.started && !S.locked) && !window.QLS_ALL_QUESTIONS && !day2Gate(); // QLS_ALL_QUESTIONS: used only by automated tests
  // two days (twoDays in config.js), two pages: index.html is Day 1 (every life choice, then a stop: "day1"),
  // day2.html opens this page with ?day=2 for the graded questions and the submit button
  const TWO_DAYS = CFG.twoDays !== false;
  const PAGE_DAY = TWO_DAYS ? (window.QLS_DAY || (/[?&]day=2\b/.test(location.search) ? 2 : 1)) : 0;
  const atDay1Stop = () => PAGE_DAY === 1 && stepMode() && S.stepAt === "day1";
  // Day 2 starts like Day 1: the rules, then IEP/504 accommodations, then get ready (for students who did Day 1)
  const day2Gate = () => PAGE_DAY === 2 && !!S && !!S.started && !S.locked && !S.day2Ready;
  const inDay1 = () => PAGE_DAY === 1;
  const isCalcQ = (q) => !!q && (q.type === "num" || q.type === "budget");
  // Day 1 goes in order of age: the budget (your plan for life) first, then each life choice at the age it happens.
  // Ages come from the career only (when training ends and the standard 10-year loan payoff), so the order never
  // changes while a student works. Choices whose age the student picks (marriage, kids) use the usual ages.
  // Same-age order tells a life story: your first job and its benefits (union, health plan, pension, 401(k)), then where
  // you live, then your money habits (credit card, paying off debt, emergency fund), then fun (vacations, betting).
  const D1_AGES = ["lc_resident", "lc_hustle", "lc_union", "lc_hplan", "lc_pension", "lc_roth", "lc_match", "lc_parents", "lc_cards", "lc_home", "lc_payoff", "lc_efund", "lc_vacation", "lc_bet", "lc_bonus", "lc_family", "lc_raise", "lc_degree", "lc_creep", "lc_car", ...Array.from({ length: 19 }, (_, i) => "lc_car" + (i + 2)), "lc_bill", "lc_marry", "lc_spcar", ...Array.from({ length: 19 }, (_, i) => "lc_spcar" + (i + 2)), "lc_kids", "lc_insure", "lc_tip", "lc_carfix", "lc_advisor", "lc_layoff", "lc_divorce", "lc_crash", "lc_layoff55", "lc_check30", "lc_check40", "lc_check50"];
  // life insurance comes up when your first child is born, or when you marry, or at 30
  // (never before the marriage and kids cards, which come at 28)
  const insAge0 = () => { const ch = (S && S.choices) || {}, k = Number(ch.kids) || 0, ka = k ? famKidAges(k, ch, retireAge()) : [];
    if (ka.length) return Math.max(28.01, Math.min(...ka) + 0.01); if (ch.lc_marry === "big" || ch.lc_marry === "small") return Math.max(28.01, (Number(ch.marryAge) || 28) + 0.01); return 30; };
  function d1Age(c) {
    const st = window.EXAM_FINANCE(careerOf()).startAge || 18, free = st + 10, R = retireAge();
    const CPk = carPick(), carA = CPk.age != null ? Math.min(R - 1, CPk.age) + (CPk.life ? 0.001 : 0) : free; // a car from a life event comes right after that card
    const A = { lc_hustle: st, lc_union: st, lc_hplan: st, lc_parents: st, lc_roth: st, lc_match: st, lc_efund: st, lc_pension: st, lc_cards: st, lc_bet: st, lc_home: st, lc_vacation: st, lc_payoff: st,
      lc_resident: st - ((window.EXAM_RESIDENCY || {}).years || 3), lc_degree: (degPlan() || {}).age || st + 3, lc_bonus: window.EXAM_BONUS(careerOf(), st).age, lc_family: st + 4, lc_raise: st + 5, lc_creep: st + 5, lc_car: carA, lc_bill: billAge(), lc_marry: 28, lc_kids: 28, lc_insure: insAge0(), lc_tip: 30,
      lc_carfix: CPk.age != null ? Math.min(R - 1, carA + 3) : Math.min(R - 1, Math.max(free + 3, 30)), lc_advisor: 35, lc_layoff: layoffPlan().age, lc_divorce: (() => { const ch = (S && S.choices) || {}, wed = ch.lc_marry === "big" || ch.lc_marry === "small"; return Math.min(R - 2, wed ? clampAge(ch.marryAge, 18, R - 1, 28) + ((window.EXAM_RETIRE || {}).divorceAfter || 12) : 40); })(), lc_crash: 45, lc_layoff55: R > 56 ? 55 : 45, lc_check30: 30.4, lc_check40: 40.4, lc_check50: 50.4 };
    if (c.carRep) return carRepAge(c.carWho, c.carRep) + (c.carWho === "sp" ? 0.002 : 0);
    return A[c.id] != null ? A[c.id] : 30;
  }
  // a first car at the age you start work (not from a life event) goes in your first budget
  const carAtStart = () => { if (!careerOf()) return false; const p = carPick(); return !p.never && !p.life && p.age != null && p.age <= p.st; };
  const preBudgetIds = () => (isMedPath() ? ["lc_resident"] : []).concat(["lc_parents", "lc_cards"]).concat(carAtStart() ? ["lc_car"] : []).concat(["lc_home", "lc_hplan"]); // the credit card sets the credit score (mortgage and car loan rates); the car payment counts when the bank checks the mortgage
  function d1Order() {
    const bq = Q.find(isD1Q), bi = Math.max(0, SECTIONS.findIndex((x) => x.id === (bq ? bq.section : "budget")));
    const secAt = (age) => { let k = bi; SECTIONS.forEach((x, j) => { if (j > bi && x.id !== "retire" && x.age <= age) k = j; }); return SECTIONS[k].id; };
    const rank = (c) => { const r = D1_AGES.indexOf(c.id); return r < 0 ? 99 : r; };
    const cards = CHOICES.filter(d1Card).map((c) => ({ c, age: d1Age(c) })).sort((a, b) => a.age - b.age || rank(a.c) - rank(b.c));
    // these come BEFORE the budget, because they set its lines: living with your parents or not and where you'll live
    // (the rent line), and, if your first car comes when you start work, your credit score and your car (the car payment)
    const pre = preBudgetIds(), first = pre.map((id) => cards.find((x) => x.c.id === id)).filter(Boolean), rest = cards.filter((x) => !pre.includes(x.c.id));
    const lc = (x, stage) => ({ kind: "lc", id: x.c.id, sec: bq ? bq.section : secAt(x.age), c: x.c, day: 1, age: x.age, stage: stage || stageOf(x.age) });
    return [...first.map((x) => lc(x, "budget")), ...(bq ? [{ kind: "q", id: bq.id, sec: bq.section, q: bq, day: 1, stage: "budget" }] : []), ...rest.map((x) => ({ kind: "lc", id: x.c.id, sec: secAt(x.age), c: x.c, day: 1, age: x.age, stage: stageOf(x.age) }))];
  }
  function buildSteps() {
    STEPS = [];
    if (PAGE_DAY === 1) {
      d1Order().forEach((x) => STEPS.push(x));
      STEPS.push({ kind: "day1", id: "day1", sec: SECTIONS[0].id, day: 1, stage: "retire" });
      return;
    } else if (PAGE_DAY === 2) {
      SECTIONS.forEach((sec) => d2Qs().filter((q) => q.section === sec.id).forEach((q) => STEPS.push({ kind: "q", id: q.id, sec: sec.id, q, day: 2 })));
    } else {
      SECTIONS.forEach((sec) => {
        Q.filter((q) => q.section === sec.id).forEach((q) => {
          STEPS.push({ kind: "q", id: q.id, sec: sec.id, q });
          CHOICES.filter((c) => afterOf(c) === q.id && showChoice(c)).forEach((c) => STEPS.push({ kind: "lc", id: c.id, sec: sec.id, c }));
        });
      });
    }
    STEPS.push({ kind: "end", id: "end", sec: SECTIONS[SECTIONS.length - 1].id, day: 2 });
  }
  // the stop at the end of Day 1
  const FUT_WRAP = document.getElementById("futureWrap"); // the calculator: on the Day 1 stop, then again after Day 2
  function renderDay1() {
    let card = $("day1Card");
    if (!card) {
      card = document.createElement("section"); card.id = "day1Card"; card.className = "card highlight no-print"; $("submitCard").parentNode.insertBefore(card, $("submitCard"));
      // backup code buttons (the card is redrawn often, so listen on the card)
      card.addEventListener("click", async (e) => {
        const b = e.target.closest("button"); if (!b) return;
        const code = $("d1Code") ? $("d1Code").value : "", msg = $("d1Msg");
        if (b.id === "d1Copy") { try { await navigator.clipboard.writeText(code); } catch (x) { $("d1Code").select(); document.execCommand("copy"); } if (msg) msg.textContent = "Copied! Now paste it into an email to yourself or a private Canvas comment."; }
        if (b.id === "d1Print") { printDay1(); return; }
        if (b.id === "d1Dl") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([code + "\n"], { type: "text/plain" })); a.download = `Final-exam-Day-1-backup${S.sid ? "-" + S.sid : ""}.txt`; document.body.appendChild(a); a.click(); a.remove(); if (msg) msg.textContent = "Downloaded. Keep the file (Google Drive is a good place)."; }
      });
      card.addEventListener("change", (e) => { if (e.target.id === "d1Saved") { S.backupSaved = e.target.checked ? Date.now() : null; save(); renderDay1(); } });
    }
    const show = stepMode() && PAGE_DAY === 1 && S.stepAt === "day1";
    card.hidden = !show; if (!show) return;
    if (!S.day1Date) { S.day1Date = new Date().toDateString(); save(); }
    const open = lcCards().filter((c) => !lcDone(c));
    card.innerHTML = S.day2 ? `<h2>✅ Day 1 is done</h2><p>You already started Day 2. Open the <strong>Day 2</strong> page your teacher gave you to keep going.</p>`
      : `${multiBanner()}<h2>🏁 End of Day 1: Life choices &amp; your budget</h2>
      ${open.length ? `<p class="msg error">You haven't locked in <strong>${open.length} life choice${open.length === 1 ? "" : "s"}</strong>: ${open.map((c) => esc(c.title)).join(", ")}. Each one is worth ${LC_PTS} point just for answering. Use ← Back or the step menu to finish them.</p>` : `<p class="msg ok">✅ You locked in all ${lcCards().length} life choices.</p>`}
      <p class="msg ok">📅 <strong>Day 1 score: ${(() => { const G = computeGrade(); return G.two && G.d1 != null ? `${ptsTxt(G.d1)} / ${G.d1Pts}` : ""; })()}</strong> (life choices: ${LC_PTS} point for each one you lock in, ${DAY1_PTS - ((Q.find(isD1Q) || {}).points || 0)} points; your budget: ${(Q.find(isD1Q) || {}).points || 0} points, the only graded question on Day 1).</p>
      <p>You're almost done for today: <strong>save your Day 1 as a PDF and submit it</strong> (below). Then you can close the exam. Day 2 works on any computer. Leaving at this point doesn't cost any points.</p>
`;
    if (S.day2) return;
    // a Day 1 printout, in case the student misses Day 2
    card.insertAdjacentHTML("beforeend", `<div class="d1-submit" style="margin:14px 0;padding:12px 16px;border-radius:10px;background:#fff7ed;border:2px solid #ea580c">
      <h3 style="margin:0 0 6px">📄 Required: save your Day 1 as a PDF and submit it</h3>
      <p style="margin:0 0 8px">The <strong>🖨️ Print my Day 1</strong> button makes a printout of your Day 1 work. You <strong>must save it as a PDF and submit it</strong> before you leave. Your exam isn't turned in until you do.</p>
      <ol style="margin:0 0 10px 18px">
        <li>Tap <strong>🖨️ Print my Day 1</strong>.</li>
        <li>In the print window, change <strong>Destination</strong> (or Printer) to <strong>Save as PDF</strong>, then tap <strong>Save</strong>. On an iPad, tap <strong>Share</strong> (or pinch out on the preview), then <strong>Save to Files</strong>.</li>
        <li><strong>Submit the PDF in Canvas:</strong> open the Day 1 final exam assignment, tap <strong>Start Assignment</strong> (or <strong>Submit Assignment</strong>), upload your PDF, and tap <strong>Submit</strong>.</li>
      </ol>
      <div class="actions"><button id="d1Print" class="btn primary" type="button">🖨️ Print my Day 1</button></div></div>`);
    // Day 1 is finished by printing and submitting the PDF; no save code needed at the end
    // Day 1 payoff: a Retirement Day preview from the life choices, then the multimillionaire calculator to play with
    const fq = Q.find((q) => q.finale);
    if (fq) { try { card.insertAdjacentHTML("beforeend", `<div class="finale day1-finale"><p class="finale-kicker">🏖️ Age ${retireAge()} · Your Retirement Day preview</p><div class="finale-line">${finaleHTML(fq)}</div></div>`); } catch (e) { /* preview is optional */ } }
    if (FUT_WRAP) { card.appendChild(FUT_WRAP); FUT_WRAP.hidden = false; renderFuture(); }
  }
  const stepIdx = () => { const i = STEPS.findIndex((s) => s.id === S.stepAt); return i < 0 ? 0 : i; };
  function applyStep(scroll) {
    let st = $("stepStyle");
    if (!st) { st = document.createElement("style"); st.id = "stepStyle"; document.head.appendChild(st); }
    const nav = $("stepNav");
    if (!stepMode() || !STEPS.length) {
      st.textContent = ""; if (nav) nav.hidden = true;
      if (window.QLSCalc) window.QLSCalc.setAvailable(false);
      fabShow(false);
      return;
    }
    const i = stepIdx(), s = STEPS[i], first = STEPS.findIndex((x) => x.sec === s.sec && x.day === s.day) === i;
    // show only this step's chapter, and in it only this question or life choice (the chapter story shows with its first step)
    st.textContent = s.kind === "end" || s.kind === "day1" ? "#exam .section{display:none!important}"
      : `#exam .section:not(#sec-${s.sec}){display:none!important}#sec-${s.sec} .q:not(#q-${s.id}),#sec-${s.sec} .lc-card:not(#lc-${s.id}){display:none!important}${first ? "" : `#sec-${s.sec} .scene,#sec-${s.sec} .tips{display:none!important}`}`;
    $("submitCard").hidden = s.kind !== "end";
    renderDay1();
    renderEF();
    nav.hidden = false;
    $("stepBack").disabled = i === 0;
    $("stepNext").hidden = s.kind === "end" || s.kind === "day1";
    if (missMode && (s.kind === "end" || s.kind === "day1" || !missingSteps().length)) missMode = false;
    $("stepNext").textContent = missMode ? (nextMissingIdx(i) === STEPS.length - 1 ? (PAGE_DAY === 1 ? "Back to the end of Day 1 →" : "Back to review & submit →") : "Next missing →") : STEPS[i + 1] && STEPS[i + 1].kind === "day1" ? "Finish Day 1 →" : i === STEPS.length - 2 ? "Finish →" : "Next →";
    renderMissBox(s);
    const sec = SECTIONS.find((x) => x.id === s.sec), si = SECTIONS.indexOf(sec) + 1;
    $("stepLabel").innerHTML = s.kind === "day1" ? `🏁 End of Day 1` : s.kind === "q" ? (isD1Q(s.q) ? `💰 <strong>Your budget</strong> <span class="muted">· the one graded question on Day 1 · ${s.q.points} points</span>` : `Question <strong>${s.q.n}</strong> of ${(TWO_DAYS ? d2Qs() : Q).filter((q) => !q.part || q.part === "a").length} <span class="muted">· ${SECTIONS[si - 1] && SECTIONS[si - 1].unit ? `Unit ${SECTIONS[si - 1].unit}: ${esc(SECTIONS[si - 1].title)}` : `Chapter ${si}`}</span>`) : s.kind === "lc" ? `🔀 Life choice <span class="muted">· ${LC_PTS} point for answering${TWO_DAYS ? ", can't be wrong" : ""}</span>` : `🏁 All done: review or submit`;
    const blank = (TWO_DAYS ? d2Qs() : Q).filter((q) => !answered(q));
    // every step is in the menu, by chapter: graded questions and the ungraded life choices between them
    const fin = (S.choices && S.choices.final) || {};
    const optOf = (x) => `<option value="${x.id}"${S.stepAt === x.id ? " selected" : ""}>${x.kind === "q" ? `${answered(x.q) ? "✓" : "○"} ${isD1Q(x.q) ? "💰 Your budget" : `Question ${x.q.n}`}` : x.kind === "lc" ? `${fin[x.id] ? "✓" : "○"} ${PAGE_DAY === 1 && x.age != null ? `Age ${Math.floor(x.age)}: ` : "🔀 "}${esc(x.c.title)}${PAGE_DAY === 1 ? "" : ` (${LC_PTS} pt)`}` : x.kind === "day1" ? "🏁 End of Day 1" : "🏁 Review &amp; submit"}</option>`;
    const groups = (day) => SECTIONS.map((sec, k) => {
      const list = STEPS.filter((x) => x.sec === sec.id && (x.kind === "q" || x.kind === "lc") && (day == null || x.day === day));
      return list.length ? `<optgroup label="${day ? `Day ${day} · ` : ""}${sec.unit ? `Unit ${sec.unit}: ${esc(sec.title)}` : `Chapter ${k + 1}: ${esc(sec.short || sec.title)}`}">${list.map(optOf).join("")}</optgroup>` : "";
    }).join("");
    $("stepJump").innerHTML = `<option value="">Go to a step…</option>` + (TWO_DAYS
      ? (PAGE_DAY === 2 ? groups(2) + optOf(STEPS[STEPS.length - 1]) : D1_STAGES.map((g) => { const list = STEPS.filter((x) => x.stage === g.id && (x.kind === "q" || x.kind === "lc")); return list.length ? `<optgroup label="${esc(g.name)}">${list.map(optOf).join("")}</optgroup>` : ""; }).join("") + optOf(STEPS.find((x) => x.kind === "day1")))
      : groups(null) + optOf(STEPS[STEPS.length - 1]));
    $("stepLeft").textContent = s.kind === "end" ? (blank.length ? `${blank.length} question${blank.length === 1 ? "" : "s"} still blank: ${blank.map((q) => q.n).join(", ")}` : "Every question is answered.") : "";
    currentSec = PAGE_DAY === 1 ? s.stage : s.sec; markCurrent();
    if (window.QLSCalc) window.QLSCalc.setAvailable(s.kind === "q" && (PAGE_DAY === 2 || isCalcQ(s.q))); // Day 2: the calculator is on every question
    fabShow(s.kind === "q");
    if (scroll) {
      const top = $("exam").getBoundingClientRect().top + window.scrollY - (($("bar") && $("bar").offsetHeight) || 0) - 10;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
      const el = s.kind === "q" ? $("q-" + s.id) : s.kind === "lc" ? $("lc-" + s.id) : $("submitCard");
      const h = el && el.querySelector("input, button, select");
      if (h && s.kind === "q" && h.focus) try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }
  // missing questions: from the end of Day 1 or the review page, a button jumps through only the steps still blank
  // (questions not answered, life choices not locked in). Next then goes to the next missing one.
  let missMode = false;
  const isMissing = (x) => (x.kind === "q" && !answered(x.q)) || (x.kind === "lc" && !lcDone(x.c));
  const missingSteps = () => (S.locked || (PAGE_DAY === 1 && S.day2) ? [] : STEPS.filter(isMissing));
  const nextMissingIdx = (from) => { const i = STEPS.findIndex((x, k) => k > from && isMissing(x)); return i >= 0 ? i : STEPS.length - 1; };
  const stepName = (x) => (x.kind === "lc" ? `🔀 ${esc(x.c.title)}` : isD1Q(x.q) ? "💰 Your budget" : `Question ${x.q.n}`);
  function renderMissBox(s) {
    let box = $("missBox");
    if (!box) { box = document.createElement("div"); box.id = "missBox"; box.className = "miss-box no-print"; $("stepNav").insertAdjacentElement("beforebegin", box); }
    const M = s && (s.kind === "end" || s.kind === "day1") ? missingSteps() : [];
    box.hidden = !M.length && !missMode;
    if (missMode && s && s.kind !== "end" && s.kind !== "day1") {
      const left = missingSteps().length;
      box.innerHTML = `🔎 <strong>Showing your missing ${PAGE_DAY === 1 ? "steps" : "questions"}</strong> (${left} left). Answer this one, then press <strong>Next missing →</strong>. <button class="btn small-btn" type="button" data-missoff>Show all steps</button>`;
      return;
    }
    if (!M.length) { box.innerHTML = ""; return; }
    box.innerHTML = `⚠️ <strong>${M.length} ${PAGE_DAY === 1 ? `step${M.length === 1 ? " is" : "s are"} not finished` : `question${M.length === 1 ? " is" : "s are"} still blank`}:</strong> ${M.map(stepName).join(", ")}.
      <button class="btn primary small-btn" type="button" data-misson>➡️ Go to the missing ${PAGE_DAY === 1 ? "steps" : "questions"}</button>`;
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-misson]")) { missMode = true; const i = STEPS.findIndex(isMissing); if (i >= 0) { S.stepAt = STEPS[i].id; save(); applyStep(true); } return; }
    if (e.target.closest("[data-missoff]")) { missMode = false; applyStep(false); }
  });
  // Next on a blank question or an unlocked life choice: remind the student first (pressing Next again skips it for now)
  let remindedAt = null;
  function stepWarn(msg) {
    let w = $("stepWarn");
    if (!w) { w = document.createElement("p"); w.id = "stepWarn"; w.className = "step-warn"; w.setAttribute("role", "alert"); $("stepNav").insertAdjacentElement("beforebegin", w); }
    w.hidden = !msg; w.innerHTML = msg || "";
  }
  function stepRemind() {
    const s = STEPS[stepIdx()]; if (!s) return false;
    let msg = "";
    if (s.kind === "q" && !answered(s.q)) msg = isD1Q(s.q) ? "⚠️ <strong>You can't go to the next page yet: your budget is blank.</strong> Type an amount in each box. Every box shows the least it can be, and \"Left to give a job\" must reach $0.00. It's the one graded question on Day 1." : "⚠️ <strong>You haven't answered this question yet.</strong> Answer it, then press Next. To skip it for now, press Next again: you can come back to it from the menu.";
    else if (s.kind === "lc" && !lcDone(s.c)) msg = document.querySelector(`#lc-${s.id} [data-final]`) ? "⚠️ <strong>Lock in your choice before you move on:</strong> press <strong>🔒 Make this my final choice</strong>. Each life choice you lock in is worth 1 point." : "⚠️ <strong>Make your choice and lock it in before you move on.</strong> Each life choice you lock in is worth 1 point.";
    if (PAGE_DAY === 1) { stepWarn(msg); return !!msg; } // Day 1: no skipping ahead until this step is done (Back still works)
    const key = s.id + "|" + msg; // a new reminder (like "now lock it in") shows even after an earlier one
    if (!msg || remindedAt === key) { stepWarn(""); remindedAt = null; return false; }
    remindedAt = key; stepWarn(msg + (s.kind === "lc" ? " To skip it for now, press Next again." : "")); return true;
  }
  function goStep(i) {
    stepWarn(""); remindedAt = null;
    i = Math.max(0, Math.min(STEPS.length - 1, i));
    // Day 1: going forward (Next or the menu) stops at the first step that isn't locked in yet; going back is always fine
    if (PAGE_DAY === 1 && !S.day2) { const cur = stepIdx(), stop = STEPS.findIndex((x, k) => k >= cur && k < i && isMissing(x)); if (stop >= 0) { if (stop !== cur) { S.stepAt = STEPS[stop].id; save(); applyStep(true); } stepRemind(); return; } }
    if (PAGE_DAY === 1 && S.day2) i = STEPS.length - 1; // Day 1 is over once Day 2 starts
    const b = STEPS.findIndex((s) => s.kind === "q" && s.q.type === "budget");
    if (b >= 0 && i > b && budMinMiss()) return budGateStop(b);
    S.stepAt = STEPS[i].id; save(); applyStep(true);
  }
  // send the student back to question 7 and show what's still below its minimum
  function budGateStop(b) {
    budGateTried = true;
    if (b == null) b = STEPS.findIndex((s) => s.kind === "q" && s.q.type === "budget");
    if (b >= 0 && S.stepAt !== STEPS[b].id) { S.stepAt = STEPS[b].id; save(); applyStep(true); }
    const q = Q.find((x) => x.type === "budget"), live = q && $("budlive-" + q.id);
    if (live) { live.innerHTML = budgetLive(q); const g = live.querySelector(".bud-gate"); if (g && g.scrollIntoView) g.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    const m = budMinMiss(); if (m) stepWarn(budWhyHTML(m)); // the same reasons right above the Next button
  }
  document.addEventListener("click", (e) => {
    if (!stepMode()) return;
    if (e.target.closest("#stepNext")) { if (stepRemind()) return; if (missMode) { const j = nextMissingIdx(stepIdx()); if (j === STEPS.length - 1) missMode = false; return goStep(j); } return goStep(stepIdx() + 1); }
    if (e.target.closest("#stepBack")) return goStep(stepIdx() - 1);
    const stop = e.target.closest("#road .stop");
    if (stop) { e.preventDefault(); const i = STEPS.findIndex((s) => (PAGE_DAY === 1 ? s.stage : s.sec) === stop.dataset.sec); if (i >= 0) goStep(i); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id !== "stepJump" || !stepMode() || !e.target.value) return;
    const i = STEPS.findIndex((s) => s.id === e.target.value); if (i >= 0) goStep(i);
  });
  function renderBar() {
    renderRoad();
    // Day 1 counts only Day 1 work (the budget and the life choices); Day 2 is kept completely separate
    renderEF();
    renderLeaveNote();
    tick();
  }
  function tick() {
    const el = $("timeLeft");
    if (!el) return;
    if (!S || !S.started) { el.textContent = `${CFG.examMinutes}:00`; return; }
    if (S.locked) { el.textContent = "Submitted"; el.className = "amt"; return; }
    const left = CFG.examMinutes * 60 - Math.floor((Date.now() - S.started) / 1000);
    if (left <= 0) { el.textContent = "Time's up — submit!"; el.className = "amt bad"; return; }
    const m = Math.floor(left / 60), s = left % 60;
    el.textContent = `${m}:${String(s).padStart(2, "0")}`;
    el.className = "amt " + (left <= 300 ? "bad" : left <= 600 ? "warnc" : "good");
  }

  function render() {
    const started = !!S.started && !day2Gate();
    $("startCard").hidden = started;
    if (!started && $("stepNav")) $("stepNav").hidden = true; // the step menu shows only once the exam has begun
    $("bar").hidden = !started;
    $("exam").hidden = !started;
    $("submitCard").hidden = !started || S.locked || PAGE_DAY === 1; // Day 1 is never submitted here: it ends at the Day 1 printout
    $("barSubmit").hidden = !!S.locked || PAGE_DAY === 1;
    $("doneCard").hidden = !S.locked;
    $("formulaBtn").hidden = !CFG.showFormulaSheet;
    const DEFS = Q.length ? Q : QDEFS;
    let dn = 0; // the number each question shows (9a, 9b… for parts; the budget question has no number on two-day exams)
    const checkQs = DEFS.map((d) => ({ d, n: d.n != null ? d.n : CFG.twoDays !== false && d.type === "budget" ? "💰" : d.part ? (d.part === "a" ? ++dn : dn) + d.part : ++dn })).filter((x) => maxChecksOf(x.d) > 0);
    document.querySelectorAll(".check-note").forEach((el) => (el.hidden = checkQs.length === 0));
    // questions that build on an earlier answer (uses: "<id>") and the questions they build on get a Check button
    const nOf = (id) => DEFS.findIndex((d) => d.id === id) + 1;
    const links = DEFS.map((d, i) => (d.uses ? `question ${i + 1} uses your answer to question ${nOf(d.uses)}` : "")).filter(Boolean);
    const joinAnd = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + (a.length > 2 ? "," : "") + " and " + a[a.length - 1]);
    if ($("checkWhich")) $("checkWhich").textContent = CFG.maxChecks > 0 ? "Each question has a Check button." : `The calculation questions (${joinAnd(checkQs.map((x) => String(x.n)))}) have a Check button.`;
    const twoChecks = Math.max(CFG.maxChecks, ...checkQs.map((x) => maxChecksOf(x.d))) >= 2;
    if (CHECK_PEN_CFG > 0 && cpen() === 0) {
      $("checkRule").innerHTML = `<strong>Your accommodation: wrong checks don't cost you any points.</strong>`;
      $("halfNote").textContent = `You get ${joinAnd([...new Set(checkQs.map((x) => maxChecksOf(x.d)))].sort((p, q) => q - p).map((n) => `${n} checks`))} per question.`;
    } else if (cpen() > 0) {
      $("checkRule").innerHTML = `<strong>⚠️ A wrong check costs ${penTxt(cpen())}. A correct check costs nothing.</strong>`;
      const pairs = [...new Set(checkQs.map((x) => `${maxChecksOf(x.d)} checks on a ${x.d.points}-point question`))];
      $("halfNote").textContent = S && S.acc && S.acc.extraChecks ? `Your accommodation doubles your checks (${joinAnd(pairs)}).` : `Checks per question = its points.`;
    } else $("halfNote").textContent = twoChecks ? `If you're wrong, you get one more try for ${Math.round(CFG.secondTryCredit * 100)}% of the points.` : "You get one check per question.";
    document.querySelectorAll(".checkPts").forEach((el) => (el.textContent = penTxt(cpen())));
    document.querySelectorAll(".check-ack").forEach((el) => (el.hidden = !(cpen() > 0 && checkQs.length)));
    $("studentLine").textContent = started ? `${S.sid ? "ID " + S.sid + " · " : ""}${S.period ? "Period " + S.period + " · " : ""}${PAGE_DAY === 2 ? "" : `${careerOf().emoji} ${careerOf().title} · `}Version ${versionCode()}` : "";
    if (Q.length) { if ($("qCount")) $("qCount").textContent = Q.length; if ($("ptsTotal")) $("ptsTotal").textContent = TOTAL(); if ($("mcCount")) $("mcCount").textContent = Q.filter((q) => q.type === "mc").length; }
    renderCareers();
    renderRetire(); renderCity();
    renderStyle(); // keep the investment-style choices in step with S (a teacher reset unlocks them)
    if ($("eatOutIn") && document.activeElement !== $("eatOutIn")) $("eatOutIn").value = S.eatOut == null ? "" : String(S.eatOut);
    if ($("drinksIn") && document.activeElement !== $("drinksIn")) $("drinksIn").value = S.drinks == null ? "" : String(S.drinks);
    renderEatOut();
    if (!started) return;
    renderExam();
    renderBar();
    if (S.locked) {
      const G = computeGrade();
      renderGradeBox(G, $("doneGrade"), true);
      $("badges").innerHTML = G.secs.map((s) => { const got = s.got / s.pts >= 0.8; return `<div class="badge${got ? " got" : ""}"><span class="badge-emoji">${got ? s.emoji : "🔒"}</span><b>${esc(s.badge)}</b><span>${got ? "Earned!" : `${ptsTxt(s.got)}/${s.pts} — need 80%`}</span></div>`; }).join("");
      const fq = Q.find((q) => q.finale);
      const bq = Q.find((q) => q.type === "budget"), bv = bq ? budVals(S.answers[bq.id]) : null;
      void bv;
      if (fq) $("finaleLine").innerHTML = finaleHTML(fq);
      { let mt = $("multiTop"); if (!mt) { mt = document.createElement("div"); mt.id = "multiTop"; $("doneCard").insertBefore(mt, $("doneCard").firstChild); } mt.innerHTML = multiBanner(); }
      $("finaleKicker").textContent = `🏖️ Age ${retireAge()} · Retirement Day`;
      $("keyNote").hidden = !CFG.showKeyAfterSubmit;
      if (PAGE_DAY === 2) { // Day 2 stands on its own: no Day 1 story, badges or Retirement Day plan, just the Day 2 grade and printout
        $("finaleKicker").textContent = "🎓 Day 2 · Graded questions";
        const h2 = $("doneCard").querySelector("h2"); if (h2) h2.textContent = "Day 2 complete!";
        $("finaleLine").innerHTML = ""; if ($("multiTop")) $("multiTop").innerHTML = "";
        $("badges").hidden = true; const bh = $("badges").previousElementSibling; if (bh && bh.tagName === "H3") bh.hidden = true;
        $("futureWrap").hidden = true;
      } else renderFuture();
    }
    renderPrintSheet();
  }
  // update a question's color, Check button, and message without redrawing its inputs
  // Retirement Day summary: the student's path to net worth, and the steps that make anyone a multimillionaire
  // real markets: replay the student's plan with real S&P 500 years (1928–2025) drawn at random, shifted so their
  // long-run growth matches the student's investment style and scaled by how hard that style falls in a crash
  function marketRange(L) {
    const RT = window.EXAM_RETIRE || {}, sp = Object.values(RT.sp || {}).map((x) => x / 100); if (!sp.length || !L) return null;
    const st = styleOf() || {}, vol = (st.drop || 37) / 37, g = Math.pow(1 + L.i, 12) - 1;
    const gm = (sh) => Math.exp(sp.reduce((t, x) => t + Math.log(Math.max(0.01, 1 + sh + vol * x)), 0) / sp.length) - 1;
    let lo = -0.3, hi = 0.3; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (gm(m) < g) lo = m; else hi = m; }
    const sh = (lo + hi) / 2, yrs = [];
    for (let a = Math.floor(L.start); a < L.R; a++) { let c = 0; for (let m = 0; m < 12; m++) c += L.Mat(a + m / 12); yrs.push(c); }
    const fv = (rs) => yrs.reduce((b, c, k) => b * (1 + rs[k]) + c * Math.sqrt(Math.max(0, 1 + rs[k])), 0);
    const base = fv(yrs.map(() => g)); if (!(base > 0)) return null;
    let seed = 0; for (const ch of String((S && (S.sid || S.seed)) || "") + "mkt") seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const out = []; for (let n = 0; n < 1000; n++) out.push(fv(yrs.map(() => sh + vol * sp[Math.floor(rnd() * sp.length)])) / base);
    out.sort((a, b) => a - b);
    return { bad: out[100], mid: out[500], good: out[900], below: out.filter((x) => x < 1).length / 10, base401: L.base };
  }
  // history check: replay the student's own plan (what they put in each year, from the age they start investing to
  // retirement) through every real stretch of the same number of years from 1928 to 2025, and find the best and worst.
  // Yearly returns (with dividends/interest): S&P 500, 3-month T-bills and 10-year Treasury bonds, from Aswath
  // Damodaran, NYU Stern (histretSP, 1928–2025). Each expert's mix, minus fees: Orman 100% S&P 500 − 0.05%;
  // Buffett 90% S&P 500 + 10% T-bills − 0.05%; Ramsey all stock funds (counted as the S&P 500) − 0.65%;
  // Edelman 75% S&P 500 (crypto counted as stocks, as everywhere in this exam) + 25% 10-year bonds − 0.25%.
  const HIST_TB = [3.08,3.16,4.55,2.31,1.07,0.96,0.28,0.17,0.17,0.28,0.07,0.05,0.04,0.13,0.34,0.38,0.38,0.38,0.38,0.6,1.05,1.12,1.2,1.52,1.72,1.89,0.94,1.72,2.62,3.22,1.77,3.39,2.87,2.35,2.77,3.16,3.55,3.95,4.86,4.29,5.34,6.67,6.39,4.33,4.06,7.04,7.85,5.79,4.98,5.26,7.18,10.05,11.39,14.04,11.09,8.95,9.92,7.72,6.15,5.96,6.89,8.39,7.75,5.54,3.51,3.07,4.37,5.66,5.15,5.2,4.91,4.78,6,3.48,1.64,1.03,1.4,3.22,4.85,4.48,1.4,0.15,0.14,0.05,0.09,0.06,0.03,0.05,0.32,0.95,1.97,2.11,0.36,0.04,2.09,5.28,5.18,4.21]; // 1928–2025, %
  const HIST_BD = [0.84,4.2,4.54,-2.56,8.79,1.86,7.96,4.47,5.02,1.38,4.21,4.41,5.4,-2.02,2.29,2.49,2.58,3.8,3.13,0.92,1.95,4.66,0.43,-0.3,2.27,4.14,3.29,-1.34,-2.26,6.8,-2.1,-2.65,11.64,2.06,5.69,1.68,3.73,0.72,2.91,-1.58,3.27,-5.01,16.75,9.79,2.82,3.66,1.99,3.61,15.98,1.29,-0.78,0.67,-2.99,8.2,32.81,3.2,13.73,25.71,24.28,-4.96,8.22,17.69,6.24,15,9.36,14.21,-8.04,23.48,1.43,9.94,14.92,-8.25,16.66,5.57,15.12,0.38,4.49,2.87,1.96,10.21,20.1,-11.12,8.46,16.04,2.97,-9.1,10.75,1.28,0.69,2.8,-0.02,9.64,11.33,-4.42,-17.83,3.88,-1.64,7.8]; // 1928–2025, %
  function historyRange(L) {
    const RT = window.EXAM_RETIRE || {}, spo = RT.sp || {}, y0 = 1928, sp = Object.keys(spo).map(Number).sort((a, b) => a - b).map((y) => spo[y] / 100);
    if (!L || sp.length !== HIST_TB.length) return null;
    const k = (styleOf() || {}).key;
    const ret = sp.map((s, j) => { const tb = HIST_TB[j] / 100, bd = HIST_BD[j] / 100;
      return k === "buffett" ? 0.9 * s + 0.1 * tb - 0.0005 : k === "ramsey" ? s - 0.0065 : k === "edelman" ? 0.75 * s + 0.25 * bd - 0.0025 : k === "orman" ? s - 0.0005 : s; });
    const yrs = []; for (let a = Math.floor(L.start); a < L.R; a++) { let c = 0; for (let m = 0; m < 12; m++) c += L.Mat(a + m / 12); yrs.push(c); }
    const N = yrs.length; if (!N || N > ret.length) return { N, tooLong: N > ret.length };
    const g = Math.pow(1 + L.i, 12) - 1;
    const fv = (rs) => yrs.reduce((b, c, j) => b * (1 + rs[j]) + c * Math.sqrt(Math.max(0, 1 + rs[j])), 0); // money added through the year earns about half the year
    const base = fv(yrs.map(() => g)); if (!(base > 0)) return null;
    let best = null, worst = null, n = 0;
    for (let s = 0; s + N <= ret.length; s++) { const v = fv(ret.slice(s, s + N)) / base; n++;
      if (!best || v > best.x) best = { x: v, from: y0 + s, to: y0 + s + N - 1 };
      if (!worst || v < worst.x) worst = { x: v, from: y0 + s, to: y0 + s + N - 1 }; }
    return { N, start: Math.floor(L.start), R: L.R, best, worst, n };
  }
  // your spouse's half of the household on Retirement Day. After the wedding everything is shared 50/50: both paychecks
  // (your spouse earns about what you earn and brings the national average student loans and credit card debt), and
  // every shared cost and life choice. So your spouse's half equals your half, minus what you invested on your own
  // before the wedding (grown to Retirement Day).
  const spouseHalf = (LR, FV) => Math.max(0, Math.min(FV, FV - ((LR && LR.L.fam && LR.L.fam.preWed) || 0)));
  // better moves: for a student whose investments are gone by Retirement Day, the choices that cost them the most
  // and what would have helped (only choices with a clearly better option; kids, marriage and a big emergency fund aren't "mistakes")
  const BETTER = {
    lc_carfix: ["fund", "Pay for surprises from an emergency fund instead of a 24% credit card or your 401(k)."],
    lc_bill: ["fund", "Pay for surprises from an emergency fund instead of a 24% credit card or your 401(k)."],
    lc_layoff: ["fund", "Live on your emergency fund during a layoff instead of credit cards or cashing out your 401(k)."],
    lc_layoff55: ["fund", "Live on your emergency fund instead of cashing out your 401(k) (taxes plus a 10% penalty)."],
    lc_creep: ["keep", "Keep your budget when you get raises and invest the extra."],
    lc_raise: ["all", "Invest your promotion money instead of spending it."],
    lc_resident: ["ten", "Start investing during residency, even a small share of a small paycheck."],
    lc_bonus: ["invest", "Invest bonuses instead of spending them."],
    lc_check30: ["up10", "Save a bigger share of your pay as it grows."], lc_check40: ["up10", "Save a bigger share of your pay as it grows."], lc_check50: ["up10", "Save a bigger share of your pay as it grows."],
    lc_divorce: ["mediate", "Use a mediator instead of a court fight with lawyers."],
    lc_advisor: ["diy", "Keep fees low: a 1% advisor fee every year adds up to a lot by retirement."],
    lc_bet: ["skip", "Skip betting apps. The odds always favor the house."],
    lc_match: ["yes", "Keep investing while you pay off your loans, and always take an employer match if your job has one. It's free money."],
    lc_cards: ["full", "Pay your credit card in full every month so you never pay interest."],
    lc_insure: ["term", "Cheap term life insurance instead of expensive whole life (or none)."],
    lc_tip: ["ignore", "Ignore hot tips and stick with your index fund."],
    lc_crash: ["stay", "Keep investing when the market crashes. Stocks are on sale."],
    lc_parents: ["invest", "If you live with your parents, invest the rent money you save."],
    lc_family: ["no", "Help family in ways that don't drain your savings."],
    lc_pension: ["full", "Keep investing your full plan even with a pension."],
    lc_payoff: ["avalanche", "Pay more than the minimum on debt. The avalanche (highest rate first) costs the least."],
    lc_car: ["used", "Buy a reliable used car instead of a new car or a lease."],
    lc_home: [null, "Pick housing you can afford (share an apartment, or buy a cheaper home), so it never goes on a credit card."],
    lc_vacation: [null, "Take fewer or cheaper trips (like staycations) so more goes to investing."],
    lc_marry: ["small", "A smaller wedding leaves more money to invest."],
    lc_hustle: [null, null] };
  function betterMoves(LR) {
    if (!LR) return [];
    return LR.items.filter((x) => x.opt && !x.auto && x.delta < 0 && BETTER[x.c.id] && BETTER[x.c.id][1] && x.opt.key !== BETTER[x.c.id][0])
      .sort((p, q) => p.delta - q.delta).slice(0, 4).map((x) => ({ title: x.c.title, emoji: x.c.emoji || "🔀", cost: -x.delta, tip: BETTER[x.c.id][1] }));
  }
  let histCache = null;
  function finaleHTML(fq) {
    let FV = fq.finale.FV != null ? fq.finale.FV : fq.answer;
    const f = fq.finale, R = retireAge(), FV0 = f.FV != null ? f.FV : fq.answer, d0 = (x) => money(Math.round(x)).replace(/\.00$/, "");
    const E = f.E != null ? f.E : f.match, Mo = f.S + E;
    const i = styleRate() / 12, ann = (y) => (y > 0 ? (Math.pow(1 + i, 12 * y) - 1) / i : 0);
    let h = `<p>You started work as ${esc(aCareer(careerOf()))} at ${(window.EXAM_FINANCE(careerOf()) || {}).startAge || 18}. You paid off your ${money0(f.debt)} in student loans by age ${f.free}${f.extra > 0 ? `, which meant ${d0(f.extra)} a month less for wants for 10 years` : `, and invested the ${d0(f.left || 0)} a month left from your 20% while you did`}. Then you invested ${d0(f.S)} a month, your employer added a ${d0(E)} match, and you never stopped until age ${R}.</p>`;
    const LR = lifeResult(), chosen = LR ? LR.items.filter((x) => x.opt && !x.auto) : [];
    let invRD = null; // your 401(k) and other investments on Retirement Day
    histCache = null;
    const div = LR && LR.L.divorced && ["mediate", "court"].includes((S.choices || {}).lc_divorce);
    const hh = LR && LR.L.fam.married && !div;
    if (LR) { // your budget from question 7 is your plan for life
      const B = LR.L.bud, pa = LR.L.paid, y = Math.floor(pa + 1e-9), mo = Math.round((pa - y) * 12), paTxt = mo ? `${y} and ${mo} month${mo === 1 ? "" : "s"}` : y;
      h = `<p>You started work as ${esc(aCareer(careerOf()))} at ${(window.EXAM_FINANCE(careerOf()) || {}).startAge || 18}. Your budget${budAt() ? " " + budAt() : ""} became your plan for life: you paid ${d0(B.loan)} a month on your ${money0(f.debt)} in student loans and were debt-free by age ${paTxt}, put ${d0(B.ef)} a month into your emergency fund until it was full, and lived on ${d0(B.exp)} a month for needs and wants (going up about 3% a year). Everything else, starting with your ${d0(B.save)} a month for savings &amp; investing, went into your 401(k) with your employer's match until age ${R}.</p>`;
    }
    if (LR) {
      FV = LR.L8.flat;
      h += `<p>Your budget plan ${budAt()} alone, with pay that never goes up, would give you <strong>${d0(FV)}</strong>. Then real life changed it${chosen.length ? ", including your life choices" : ""}:</p><table class="lc-table"><tbody>${LR.items.map((x) => `<tr><td>${x.c.emoji} ${esc(x.c.title)}</td><td>${x.opt ? (typeof x.opt.label === "function" ? x.opt.label(LR.L) : x.opt.label) : "<em>You didn't choose</em>"}</td><td class="num ${x.delta > 0 ? "up" : x.delta < 0 ? "down" : ""}">${x.delta > 0 ? "+" : x.delta < 0 ? "−" : ""}${d0(Math.abs(x.delta))}</td></tr>`).join("")}</tbody></table>`;
      const NW = netWorth(LR); FV = NW.nw;
      if (FV < 0) {
        const worst = LR.items.filter((x) => x.delta < 0 && !x.auto).sort((p, q) => p.delta - q.delta).slice(0, 3).map((x) => esc(x.c.title));
        h += `<div class="finale-debt"><p>⚠️ <strong>You retire in debt.</strong> Your choices cost more than you earned and saved, so you had to borrow to keep up. ${worst.length ? `The choices that hurt most: <strong>${worst.join(", ")}</strong>.` : ""}</p>${NW.capped ? `<p>Your choices cost about ${d0(-NW.raw)} more than your plan could cover. Lenders stop lending long before that, so your debt tops out around one year of pay (${d0(NW.cap)}), with collection calls, a ruined credit score, and possibly bankruptcy.</p>` : ""}<p>With debt and no savings, you'd live on Social Security alone or keep working past ${R}.</p></div>`;
      }
    }
    h += `<p class="finale-net${FV < 0 ? " in-debt" : ""}">Your ${hh ? "half of your household's " : ""}net worth on Retirement Day${chosen.length ? ", with your life choices" : ""}: <strong>${FV < 0 ? "−" + d0(-FV) : d0(FV)}</strong>${FV >= 2e6 ? " — a <strong>multimillionaire</strong>! 🎉" : FV >= 1e6 ? " — a millionaire! 🎉" : FV < 0 ? " — <strong>in debt</strong>" : ""}</p>`;
    // net worth = what you own − what you owe, on Retirement Day
    if (LR) {
      const L = LR.L, H = L.home || {}, own = [], owe = [];
      const homeKept = H.buying && H.value && !(H.card && H.card.sold != null);
      if (homeKept) { own.push(["🏠 Your home" + (H.ownPart < 1 ? " (your half)" : ""), H.value * H.ownPart]); if (H.mortLeft > 0.5) owe.push(["🏠 Mortgage still owed" + (H.ownPart < 1 ? " (your half)" : ""), H.mortLeft * H.ownPart]); }
      const ef = L.efBal ? L.efBal(R) : 0; if (ef > 0.5) own.push(["🛟 Emergency fund (money market)", ef]);
      const cards = ((L.card && L.card.left) || 0) + ((H.rentCard && H.rentCard.left) || 0) + ((H.card && H.card.left) || 0);
      if (cards > 0.5) owe.push(["💳 Credit card still owed", cards]);
      const sumOwn = own.reduce((t, x) => t + x[1], 0), sumOwe = owe.reduce((t, x) => t + x[1], 0);
      let inv = FV - sumOwn + sumOwe;
      invRD = Math.max(0, inv);
      if (inv < 0) { owe.push(["💸 Other money you borrowed to keep up", -inv]); inv = 0; }
      own.unshift([`📈 401(k) and other investments${hh ? " (your half)" : ""}`, inv]);
      const tot = (a) => a.reduce((t, x) => t + x[1], 0), row = (x, neg) => `<tr><td>${x[0]}</td><td class="num">${neg ? "−" : ""}${d0(x[1])}</td></tr>`;
      h += `<div class="finale-pkg"><p class="finale-pkg-h">🧮 Your net worth on Retirement Day = what you own − what you owe</p>
        <table class="lc-table"><tbody><tr><th colspan="2">What you own</th></tr>${own.map((x) => row(x)).join("")}<tr><td><strong>Total you own</strong></td><td class="num"><strong>${d0(tot(own))}</strong></td></tr>
        <tr><th colspan="2">What you owe</th></tr>${owe.length ? owe.map((x) => row(x, true)).join("") : `<tr><td>Nothing. You're debt-free! 🎉</td><td class="num">$0</td></tr>`}<tr><td><strong>Total you owe</strong></td><td class="num"><strong>${tot(owe) > 0.5 ? "−" : ""}${d0(tot(owe))}</strong></td></tr></tbody>
        <tfoot><tr><td><strong>Your ${hh ? "half of your household's " : ""}net worth</strong></td><td class="num"><strong>${FV < 0 ? "−" + d0(-FV) : d0(FV)}</strong></td></tr></tfoot></table>
        <p class="muted small">${L.pension ? `Your ${L.pension.kind === "trs" ? "TRS" : L.pension.kind === "police" ? "police" : "firefighter"} pension isn't` : "Social Security isn't"} counted here. It pays you every month in retirement, but it isn't money you own today.</p></div>`;
    }
    if (PAGE_DAY === 1 && invRD === 0 && LR) {
        const BM = betterMoves(LR);
        histCache = { broke: true, moves: BM };
        h += `<div class="finale-history"><p class="finale-pkg-h">💡 Your retirement money ran out. Here's what could have saved it</p>
          ${BM.length ? `<p>These choices cost you the most. A better move each time:</p><ul>${BM.map((m) => `<li>${m.emoji} <strong>${esc(m.title)}</strong> (cost about ${d0(m.cost)} by Retirement Day): ${esc(m.tip)}</li>`).join("")}</ul>` : ""}
          <p>And the big one: <strong>start investing early, invest 20% every year, and never touch your 401(k) before retirement.</strong> Time does most of the work.</p></div>`;
    }
    if (hh && FV > -1) {
      const sp = spouseHalf(LR, FV), both = FV + sp;
      h += `<div class="finale-pkg"><p class="finale-pkg-h">💍 You and your spouse's final retirement package</p>
        <table class="lc-table"><tbody><tr><td>Your half</td><td class="num">${d0(FV)}</td></tr><tr><td>Your spouse's half (the same as your half, minus what you saved on your own before the wedding)</td><td class="num">${d0(sp)}</td></tr></tbody>
        <tfoot><tr><td><strong>Together, on Retirement Day</strong></td><td class="num"><strong>${d0(both)}</strong></td></tr></tfoot></table>
        <p class="finale-net">You and your spouse retire with <strong>${d0(both)}</strong> together.${both >= 2e6 ? " You're <strong>multimillionaires</strong>! 🎉" : both >= 1e6 ? " You're millionaires! 🎉" : ""} This is the money the two of you will live on for the rest of your lives.</p></div>`;
    }
    if (LR && FV > 0) {
      const L8 = LR.L8, realF = Math.pow(1 + RAISE, R - 18), today = (x) => x / realF;
      const both = hh ? FV + spouseHalf(LR, FV) : FV;
      h += `<p class="finale-today">💲 <strong>In today's dollars:</strong> ${hh ? "together, " : ""}${d0(both)} in ${R - 18} years will buy about what <strong>${d0(today(both))}</strong> buys today, because prices rise about 3% a year.${div ? " (After your divorce, this is all yours: you each kept half of what you built together.)" : ""}</p>`;
      // income: the 4% rule plus Social Security, in today's dollars, compared with the budget's needs and wants
      const PN = L8.pension, ssMo = PN ? (hh ? L8.ss.mo : 0) + PN.mo : L8.ss.mo * (hh ? 2 : 1);
      const wMo = today(0.04 * both) / 12, need = L8.bud.exp * (hh ? 2 * MARRIED_COST : 1), tot = wMo + ssMo, pct = Math.round(tot / need * 100);
      h += `<div class="finale-income"><p class="finale-pkg-h">💵 What it pays ${hh ? "the two of you" : "you"} each month (today's dollars)</p>
        <table class="lc-table"><tbody>
        <tr><td>From your savings, using the <strong>4% rule</strong>: take out 4% the first year, then raise it with prices, and your money should last at least 30 years</td><td class="num">${d0(wMo)}</td></tr>
        <tr><td>${PN ? `Your ${PN.kind === "trs" ? "TRS teacher" : PN.kind === "police" ? "Chicago police" : "Chicago firefighter"} pension (about ${d0(PN.mo)} a month from age ${PN.start}; ${PN.kind === "trs" ? "Illinois teachers" : PN.kind === "police" ? "Chicago police officers" : "Chicago firefighters"} don't get Social Security for that work)${hh ? `, plus your spouse's Social Security (estimated like yours would be)` : ""}` : `Social Security${hh ? " for both of you" : ""}, estimated from your pay (2026 formula)`}${PN ? "" : `, starting at age ${L8.ss.claim}${L8.ss.claim < 67 ? ` (smaller because you start before 67, the full age)` : L8.ss.claim > 67 ? " (bigger because you waited past 67)" : ""}`}</td><td class="num">${d0(ssMo)}</td></tr></tbody>
        <tfoot><tr><td><strong>Each month in retirement</strong></td><td class="num"><strong>${d0(tot)}</strong></td></tr></tfoot></table>
        <p>Your needs and wants in your budget: about <strong>${d0(need)}</strong> a month${hh ? " for two" : ""}. Your retirement income covers about <strong>${pct}%</strong> of that.${pct >= 100 ? " You can keep living the way you do now. 🎉" : " You'd need to cut back, save more, or work longer."}${R < 62 ? ` Social Security can't start until 62, so from ${R} to 62 you live on your savings alone.` : ""}</p></div>`;
      // markets go up and down
      const MR = marketRange(L8);
      if (MR) {
        const adj = (x) => FV * x;
        h += `<div class="finale-market"><p class="finale-pkg-h">📊 Real markets go up and down</p>
          <p>Your number above assumes your investments grow the same ${(styleRate() * 100).toFixed(2)}% every year. Real years jump around: 2008 lost about 37%, and 2013 gained 32%. We replayed your plan 1,000 times using real S&P 500 years from 1928 to 2025 in a random order, adjusted for ${esc((styleOf() || {}).expert || "your")}'s mix:</p>
          <table class="lc-table"><tbody>
          <tr><td>😟 Bad luck (1 in 10 turn out worse)</td><td class="num">${d0(Math.max(0, adj(MR.bad)))}</td></tr>
          <tr><td>😐 Typical (the middle)</td><td class="num">${d0(adj(MR.mid))}</td></tr>
          <tr><td>😀 Good luck (1 in 10 turn out better)</td><td class="num">${d0(adj(MR.good))}</td></tr></tbody></table>
          <p class="muted small">Same plan, same savings: only the luck of which years you get, and when, changes. Bad years right before you retire hurt the most, which is why many people move some money into bonds as retirement gets close.${hh ? " These numbers are your half." : ""}</p></div>`;
      }
      // history check: your investing years through the best and worst real stretches since 1928
      const HR = PAGE_DAY === 1 && invRD > 0 ? historyRange(L8) : null; // Day 1 only
      if (HR && HR.best) histCache = { ...HR, inv: invRD, rate: styleRate() }; // also printed on the Day 1 printout
      if (HR && HR.tooLong) h += `<div class="finale-history"><p class="finale-pkg-h">📜 Your investing years vs. history</p><p>You invest for <strong>${HR.N} years</strong>. That's longer than the ${HIST_TB.length} years of stock market records we have (1928–2025), so there's no real stretch that long to compare.</p></div>`;
      else if (HR && HR.best) {
        const st = styleOf();
        h += `<div class="finale-history"><p class="finale-pkg-h">📜 Your investing years vs. history</p>
          <p><strong>Years investing</strong> = retirement age − age you start investing = ${HR.R} − ${HR.start} = <strong>${HR.N} years</strong>.</p>
          <p>Your 401(k) and other investments${hh ? " (your half)" : ""} come to <strong>${d0(invRD)}</strong>, growing a steady ${(styleRate() * 100).toFixed(2)}% a year. We replayed your plan, the same money in each year, through every real ${HR.N}-year stretch from 1928 to 2025 (${HR.n} of them) with ${st ? `${esc(st.expert)}'s mix` : "the S&P 500"}:</p>
          <table class="lc-table"><tbody>
          <tr><td>😀 <strong>Best</strong> ${HR.N} consecutive years in history: ${HR.best.from}–${HR.best.to}</td><td class="num"><strong>${d0(invRD * HR.best.x)}</strong></td></tr>
          <tr><td>📈 Your estimate (a steady ${(styleRate() * 100).toFixed(2)}% every year)</td><td class="num">${d0(invRD)}</td></tr>
          <tr><td>😟 <strong>Worst</strong> ${HR.N} consecutive years in history: ${HR.worst.from}–${HR.worst.to}</td><td class="num"><strong>${d0(invRD * HR.worst.x)}</strong></td></tr></tbody></table>
          <p class="muted small">Even the worst ${HR.N}-year stretch since 1928 ended with ${HR.worst.x >= 1 ? "more than your estimate" : `${Math.round(HR.worst.x * 100)}% of your estimate`}. The longer you stay invested, the closer the best and worst get. Returns: S&P 500, Treasury bills and bonds, 1928–2025 (Damodaran, NYU Stern).${st && st.key === "edelman" ? " Crypto is counted as stocks, since it's only about 17 years old." : st && st.key === "ramsey" ? " International funds are counted as U.S. stocks." : ""}</p></div>`;
      }
    }
    const goal = 2e6, y = f.years;
    const L1 = f.L1 || 0, ly = f.free - f.start, gr = (yy) => Math.pow(1 + i, 12 * Math.max(0, yy)), FV1 = L1 * ann(ly) * gr(y);
    void FV1;
    // what it would take from where the student actually ends up (after their life choices): the extra each month on top
    // of what they invest now, or the extra years of investing at today's amount
    const needS = Math.ceil((f.S + Math.max(0, goal - FV) / Math.max(1, ann(y))) / 10) * 10;
    let ageNeed = null; for (let a = R + 1; a <= 80; a++) if (FV * gr(a - R) + Mo * ann(a - R) >= goal) { ageNeed = a; break; }
    const steps = FV < 0
      ? [`<strong>Stop borrowing:</strong> pay your credit card in full every month and only spend what you earn.`, `<strong>Pay off debt, highest interest first,</strong> before you do anything else with extra money.`, `<strong>Build an emergency fund</strong> so surprise bills don't go on a card.`, `<strong>Then invest 20% of your take-home pay</strong> and take your employer's full match.`]
      : FV >= goal
      ? [`Get trained for a career and pay off your student loans (you were debt-free at ${LR ? Math.floor(LR.L.paid + 1e-9) : f.free}).`, `Invest at least 20% of your take-home pay every month in a low-cost S&P 500 index fund.`, f.E > 0 ? `Always put in enough to get your full employer 401(k) match. It's free money.` : `Your job has no employer match, so every dollar you invest comes from you: start early.`, `Never stop investing, and let compounding work until you retire.`]
      : [`<strong>Invest ${d0(needS)} a month instead of ${d0(f.S)}</strong> once your loans are paid off. ${f.E > 0 ? "With your employer's match, that" : "That"} gets you to ${d0(goal)} by age ${R}. Cutting back on wants is how you find the extra money.`,
         ageNeed ? `<strong>Or work a little longer:</strong> keep investing ${d0(f.S)} a month and retire at <strong>${ageNeed}</strong> instead of ${R}.` : `Working longer helps too: every extra year adds more than the year before.`,
         `<strong>Pay extra on your loans</strong> so you're debt-free sooner and can invest your full 20% earlier.`,
         `<strong>Invest more every time you get a raise or promotion,</strong> instead of spending it.`];
    h += `<div class="finale-steps"><p><strong>${FV >= goal ? "The steps that got you there:" : FV < 0 ? "How to get out of debt and start building wealth:" : "How you could still become a multimillionaire:"}</strong></p><ol>${steps.map((x) => `<li>${x}</li>`).join("")}</ol></div>`;
    return h;
  }

  function refreshFoot(id) {
    const q = Q.find((x) => x.id === id), el = $("q-" + id);
    if (!q || !el || S.locked) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = renderQ(q);
    const fresh = wrap.firstChild;
    el.className = fresh.className;
    el.querySelector(".q-foot").replaceWith(fresh.querySelector(".q-foot"));
  }
  function refreshQ(id) {
    const q = Q.find((x) => x.id === id);
    const old = $("q-" + id);
    if (!q || !old) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = renderQ(q);
    old.replaceWith(wrap.firstChild);
    renderBar();
  }

  // ---------- events ----------
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!S || S.locked) return;
    if (t.classList.contains("ans")) { S.answers[t.dataset.q] = t.value; save(); renderBar(); refreshFoot(t.dataset.q); refreshPrev(t.dataset.q); }
    if (t.classList.contains("bud-in")) {
      const id = t.dataset.q, q = Q.find((x) => x.id === id);
      S.answers[id] = Object.assign({}, S.answers[id] || {}, { [t.dataset.k]: t.value });
      save(); renderBar();
      const live = $("budlive-" + id); if (live && q) live.innerHTML = budgetLive(q);
      if (q) BUD.forEach(([k]) => { const c = $(`budpct-${id}-${k}`); if (c) c.textContent = budPct(q, k); });
      refreshFoot(id);
    }
  });
  // a choice that sets a budget line (rent, car payment) rebuilds the budget; returns true if the page was redrawn
  function budSync(field) {
    if (PAGE_DAY !== 1 || !/^(lc_parents|aptType|lc_hplan|lc_home|homeType|homeAge|homeBeds|homeBaths|downPct|lc_cards|lc_car|carModel|carFin|carTerm)$/.test(field)) return false;
    const bq0 = Q.find((x) => x.type === "budget"), was = bq0 ? JSON.stringify([bq0.mins, bq0.carPay, bq0.homeSave, bq0.rentNote, bq0.takeHome, bq0.bigMin]) : "";
    build(); const bq = Q.find((x) => x.type === "budget");
    if (!bq || JSON.stringify([bq.mins, bq.carPay, bq.homeSave, bq.rentNote, bq.takeHome, bq.bigMin]) === was) return false;
    render(); return true;
  }
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!S || S.locked) return;
    if (t.type === "radio" && t.name.startsWith("lc-")) {
      S.choices = Object.assign({}, S.choices || {}, { [t.name.slice(3)]: t.value });
      save(); if (!budSync(t.name.slice(3))) refreshChoices();
      return;
    }
    if (t.dataset && (t.dataset.budhustle || t.dataset.budhrs)) { const c = Object.assign({}, S.choices || {}); if (t.dataset.budhustle) { if (t.value) c.hustle = t.value; else delete c.hustle; } else c.hustleHrs = Number(t.value); S.choices = c; save(); render(); return; }
    if (t.dataset && t.dataset.cut) { const k = t.dataset.cut, v = Number(t.value); if (/^vac/.test(k)) { S.choices = Object.assign({}, S.choices || {}, { [k]: v }); } else S[k] = v; save(); render(); return; }
    if (t.dataset && t.dataset.cutsub) { const on = new Set((S && S.subs) || []); if (t.checked) on.add(t.dataset.cutsub); else on.delete(t.dataset.cutsub); S.subs = [...on]; save(); render(); return; }
    if (t.type === "radio" && t.name.startsWith("lcs-")) { S.choices = Object.assign({}, S.choices || {}, { [t.name.slice(4)]: t.value }); save(); if (/^car(Wed|Kids)$/.test(t.name.slice(4))) render(); else if (!budSync(t.name.slice(4))) refreshChoices(); return; }
    if (t.dataset && t.dataset.lc) {
      const c = Object.assign({}, S.choices || {});
      if (t.dataset.lc === "kidAge") { const arr = famKidAges(Number(c.kids) || 0, c, retireAge()); arr[Number(t.dataset.k)] = Number(t.value); c.kidAges = arr; }
      else if (t.dataset.lc === "kids") { if (t.value === "") delete c.kids; else { c.kids = Number(t.value); c.kidAges = famKidAges(c.kids, c, retireAge()); } }
      else if (t.value === "" && /^(vac|car|spModel|spFin|spTerm|spDown|downPct|c\d\d)/.test(t.dataset.lc)) delete c[t.dataset.lc];
      else c[t.dataset.lc] = Number(t.value);
      S.choices = c; save(); if (!budSync(t.dataset.lc)) refreshChoices(); return;
    }
    if (t.type === "radio" && t.name.startsWith("q-")) {
      const id = t.name.slice(2);
      S.answers[id] = Number(t.value);
      save();
      t.closest(".choices").querySelectorAll(".choice").forEach((l) => l.classList.toggle("picked", l.contains(t)));
      renderBar();
      refreshFoot(id);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList && (e.target.classList.contains("ans") || e.target.classList.contains("bud-in"))) {
      const b = document.querySelector(`[data-check="${e.target.dataset.q}"]`);
      if (b) b.click();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-ncdf-help]") && window.QLSCalc && QLSCalc.ncdfHelp) { QLSCalc.ncdfHelp(); return; }
    const fb = e.target.closest("[data-formula]");
    if (fb) {
      const id = fb.dataset.formula, box = $("fm-" + id), open = box.hidden;
      box.hidden = !open; fb.setAttribute("aria-expanded", String(open));
      fb.textContent = open ? "📐 Hide formula" : "📐 Show formula";
      if (open) openFormulas.add(id); else openFormulas.delete(id);
      return;
    }
    const b = e.target.closest("[data-check]");
    if (b) doCheck(b.dataset.check);
  });
  function doCheck(id) {
    const q = Q.find((x) => x.id === id);
    if (!q || S.locked) return;
    const st = status(q);
    if (st === "right" || st === "out") return;
    const raw = S.answers[id];
    const fb = $("fb-" + id);
    if (!answered(q)) { fb.innerHTML = `<span class="mark no">Answer the question first, then check.</span>`; return; }
    if (q.type === "budget") {
      const bad = BUD.filter(([k]) => raw[k] != null && String(raw[k]).trim() !== "" && isNaN(parseNum(raw[k])));
      if (bad.length) { fb.innerHTML = `<span class="mark no">Type just numbers in your budget (like <code>1200</code>).</span> <span class="muted small">(This didn't use up a check.)</span>`; return; }
    }
    if (q.type === "num") {
      if (isNaN(parseNum(raw))) { fb.innerHTML = `<span class="mark no">Type just a number, like <code>${q.unit === "$" ? "1234.56" : q.unit === "%" ? "12.34" : "-3.25"}</code>.</span> <span class="muted small">(This didn't use up a check.)</span>`; return; }
      if (!isRight(q, raw) && roundedTooMuch(q, raw)) {
        fb.innerHTML = `<span class="mark no">Almost! Round to ${q.decimals} decimal place${q.decimals === 1 ? "" : "s"}.</span> <span class="muted small">(This didn't use up a check.)</span>`;
        return;
      }
    }
    const ok = isRight(q, raw);
    S.checks[id] = checksOf(q).concat([{ val: q.type === "budget" ? Object.assign({}, raw) : raw, ok, at: Date.now() }]);
    save();
    refreshQ(id);
    refreshPrev(id);
    if (ok) { toast(CHEERS[Math.floor(Math.random() * CHEERS.length)]); confetti($("q-" + id), 26); }
  }

  // ---------- celebrations ----------
  const CHEERS = ["💰 Cha-ching! Full speed ahead.", "🚀 Nailed it — your future self says thanks.", "📈 Your net worth just went up (in spirit).", "🏆 That's how multimillionaires think!", "✨ Correct! Compounding knowledge.", "💪 Boss move."];
  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg; t.hidden = false; t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.classList.remove("show"); t.hidden = true; }, 2200);
  }
  const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function confetti(anchor, count) {
    if (reduceMotion()) return;
    const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2 - 100, top: innerHeight / 3, width: 200 };
    const box = document.createElement("div");
    box.className = "confetti no-print";
    const bits = ["💵", "🪙", "✨", "💰"];
    for (let i = 0; i < count; i++) {
      const sp = document.createElement("span");
      const big = count > 40;
      sp.textContent = i % 3 === 0 ? bits[i % bits.length] : "";
      sp.style.left = (r.left + Math.random() * (r.width || 200)) + "px";
      sp.style.top = (big ? -20 : r.top + 10) + "px";
      sp.style.background = sp.textContent ? "none" : ["#1f7a4d", "#f2b632", "#13294b", "#5cbf4a"][i % 4];
      sp.style.setProperty("--dx", (Math.random() * 240 - 120) + "px");
      sp.style.setProperty("--dy", (big ? innerHeight + 40 : 160 + Math.random() * 140) + "px");
      sp.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
      sp.style.animationDelay = (Math.random() * (big ? 0.9 : 0.15)) + "s";
      box.appendChild(sp);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), count > 40 ? 3600 : 1800);
  }

  // career picker
  function renderCity() {
    if ($("retireGrid")) renderRetire(); // a career or city with a legal retirement age limits the ages
    const sel = $("citySel"); if (!sel) return;
    const CITIES = window.EXAM_CITIES || [], k = Number(S.city) || 0, C = cityOf(), pct = (x) => `${Math.abs(Math.round((x - 1) * 100))}%`;
    sel.innerHTML = CITIES.map((x, i) => `<option value="${i}"${i === k ? " selected" : ""}>${esc(x.name)}</option>`).join("");
    sel.disabled = !!S.started;
    const CHI = CITIES[0] || C, BR0 = window.EXAM_BUDGET_RULES || { rent: 1100, food: 400, transport: 220, insurance: 130, renters: 15, phone: 150, health: 136, clothes: 120, yearly: 80 };
    const DK = Number((window.EXAM_DATA || {}).cpiFactor) > 0 ? Number(window.EXAM_DATA.cpiFactor) : 1, gC = CHI.goods || 107.3, rC = CHI.rent2 || 2011;
    const mins = (X) => ({ rent: BR0.rent * DK * (X.rent2 || rC) / rC, food: BR0.food * DK * (X.goods || gC) / gC, transport: BR0.transport * DK * (X.goods || gC) / gC, insurance: (BR0.insurance || 0) * DK * (X.goods || gC) / gC, renters: (BR0.renters || 15) * DK * (X.goods || gC) / gC, phone: BR0.phone * DK * (X.goods || gC) / gC, health: (BR0.health || 136) * DK * (X.goods || gC) / gC, clothes: (BR0.clothes || 0) * DK * (X.goods || gC) / gC, yearly: (BR0.yearly || 0) * DK * (X.goods || gC) / gC });
    const mH = mins(C), mC = mins(CHI), r10 = (x) => money0(Math.floor(x / 10) * 10);
    // housing rises with pay so needs come to about half of take-home pay (see EXAM_HOUSING)
    const picked0 = S.career && (S.career !== "custom" || (S.custom && S.custom.title && S.custom.title.length > 1));
    // can this career pay the real cost of living here? needs (at their real minimums) + loan payment + 10% savings + 5% emergency fund
    const B0 = window.EXAM_BUDGET_RULES || {}, sum10 = (m) => Object.keys(m).reduce((t, k) => t + Math.floor(m[k] / 10) * 10, 0);
    const shortBy = (X, car) => { const F = window.EXAM_FINANCE(car); return sum10(mins(X)) + F.payment + Math.ceil(F.takeHome * (B0.saveShare || 0.1)) + Math.ceil(F.takeHome * (B0.efShare || 0.05)) - F.takeHome; };
    let warn = "";
    if (picked0) {
      const gap = shortBy(C, careerOf());
      if (gap > 0) {
        const ok = CITIES.filter((X) => X !== C && shortBy(X, careerIn(X)) <= 0).map((X) => esc(X.name));
        warn = `<div class="city-warn">⚠️ <strong>You can't afford to live in ${esc(C.name)} as ${esc(aCareer(careerOf()))}.</strong> Your needs, student loan payment, and savings come to about <strong>${money0(Math.ceil(gap))} a month more</strong> than you take home. On the final, your needs would be cut below what they really cost (roommates, the bus, and no extras). ${ok.length ? `With this career, you <em>can</em> afford: ${ok.join(", ")}. ` : ""}Pick a different city or a career that pays more.</div>`;
      }
    }
    const needsFor = (m, car) => { const f10 = {}; Object.keys(m).forEach((k) => (f10[k] = Math.floor(m[k] / 10) * 10)); return picked0 && window.EXAM_NEEDS ? window.EXAM_NEEDS(window.EXAM_FINANCE(car).takeHome, f10) : f10; };
    const nH = needsFor(mH, picked0 ? careerOf() : null), nC = needsFor(mC, picked0 ? careerIn(CHI) : null);
    const upH = nH.rent > Math.floor(mH.rent / 10) * 10;
    Object.keys(nH).forEach((k) => (mH[k] = nH[k])); Object.keys(nC).forEach((k) => (mC[k] = nC[k]));
    const hH = mH.rent, hC = mC.rent;
    const vs = (x, unit) => (Math.abs(x - 1) < 0.005 ? "the same as Chicago" : `about <strong>${pct(x)} ${x > 1 ? "more" : "less"}</strong> than Chicago${unit || ""}`);
    const here = k > 0, picked = S.career && (S.career !== "custom" || (S.custom && S.custom.title && S.custom.title.length > 1));
    let inc = "";
    if (picked) {
      const cH = careerOf(), cC = careerIn(CHI), FH = window.EXAM_FINANCE(cH), FC = window.EXAM_FINANCE(cC);
      inc = `<tr><td>💼 Your pay as ${esc(aCareer(cH))}${cH.district ? `<br><span class="small">first-year pay at ${esc(cH.district)}</span>` : ""}</td><td><strong>${money0(cH.salary)} a year</strong>, ${money0(FH.takeHome)} a month after taxes</td>${here ? `<td>${money0(cC.salary)} a year, ${money0(FC.takeHome)} a month</td>` : ""}</tr>`;
    }
    if ($("careerWarn")) $("careerWarn").innerHTML = warn;
    renderEatOut();
    $("cityNote").innerHTML = warn + `<p>Where you live changes what you earn and what things cost. <strong>${here ? "Compared with Chicago:" : "These are Chicago's numbers."}</strong></p>
      <ul class="city-facts">
        <li>💵 <strong>Pay:</strong> ${vs(C.pay)}${here ? " (average pay for all jobs)" : ""}</li>
        <li>🛒 <strong>Cost of living:</strong> ${vs((C.col || 103.6) / (CHI.col || 103.6))} (all prices, including rent)</li>
        <li>🧾 <strong>State and city income tax:</strong> ${C.inc ? `about ${(C.inc * 100).toFixed(1).replace(/\.0$/, "")}% of your pay` : "none"}</li>
        <li>🏡 <strong>Typical home:</strong> about ${money0(C.value)}${here ? ` (Chicago: ${money0(CHI.value)})` : ""}</li>
      </ul>
      <table class="cs-table city-table"><thead><tr><th>Each month</th><th>${esc(C.name)}</th>${here ? "<th>Chicago</th>" : ""}</tr></thead><tbody>
        ${inc}
        <tr><td>🏠 Housing (rent &amp; utilities)${upH ? `<br><span class="small">set so your needs come to about half of your take-home pay</span>` : picked0 ? `<br><span class="small">your share of a 2-bedroom (at your pay, needs are more than half of what you take home)</span>` : `<br><span class="small">your share of a 2-bedroom; needs go up with your pay</span>`}</td><td>at least ${r10(hH)}</td>${here ? `<td>${r10(hC)}</td>` : ""}</tr>
        <tr><td>🍎 Food</td><td>at least ${r10(mH.food)}</td>${here ? `<td>${r10(mC.food)}</td>` : ""}</tr>
        <tr><td>🚗 Transportation (gas, upkeep, fares)</td><td>at least ${r10(mH.transport)}</td>${here ? `<td>${r10(mC.transport)}</td>` : ""}</tr>
        <tr><td>🚗 Car insurance</td><td>at least ${r10(mH.insurance)}</td>${here ? `<td>${r10(mC.insurance)}</td>` : ""}</tr>
        <tr><td>🛡️ Renters insurance</td><td>at least ${money0(Math.round(mH.renters / 5) * 5)}</td>${here ? `<td>${money0(Math.round(mC.renters / 5) * 5)}</td>` : ""}</tr>
        <tr><td>📱 Phone &amp; internet</td><td>at least ${r10(mH.phone)}</td>${here ? `<td>${r10(mC.phone)}</td>` : ""}</tr>
        <tr><td>🩺 Health &amp; dental care (copays, prescriptions, dentist)</td><td>at least ${r10(mH.health)}</td>${here ? `<td>${r10(mC.health)}</td>` : ""}</tr>
        <tr><td>👕 Clothes &amp; personal care (haircuts, toiletries, laundry)</td><td>at least ${r10(mH.clothes)}</td>${here ? `<td>${r10(mC.clothes)}</td>` : ""}</tr>
        <tr><td>🗓️ Once-a-year costs, saved monthly (gifts, car registration, a new phone)</td><td>at least ${r10(mH.yearly)}</td>${here ? `<td>${r10(mC.yearly)}</td>` : ""}</tr>
${picked ? `        <tr><td>🏥 Health &amp; dental insurance (taken out of your pay)</td><td>${money0(window.EXAM_FINANCE(careerOf()).health.total)}${careerOf().public ? " (public employer)" : ""}</td>${here ? `<td>${money0(window.EXAM_FINANCE(careerIn(CHI)).health.total)}</td>` : ""}</tr>` : ""}
      </tbody></table>
      <p>Your budget question uses these minimums.${picked ? "" : " Pick a career below to see your pay here."}</p>
      <details class="minwage-list"><summary>⏱️ Minimum wage in every state on the list (${esc(String(((window.EXAM_DATA || {}).minWageAsOf || "2026").slice(0, 4)))})</summary>
        <p class="muted">The federal minimum wage is $7.25 an hour. States and some cities set a higher one.</p>
        <table class="cs-table"><tbody>${CITIES.slice().sort((x, y) => y.minWage - x.minWage || stateOf(x).localeCompare(stateOf(y))).filter((x, i, arr) => arr.findIndex((z) => stateOf(z) === stateOf(x)) === i).map((x) => `<tr${stateOf(x) === stateOf(C) ? ' class="picked"' : ""}><td>${esc(stateOf(x))}</td><td>${money(x.minWage)}${x.minWage <= 7.25 ? " (federal)" : ""}</td></tr>`).join("")}</tbody></table>
      </details>`;
  }
  if ($("citySel")) $("citySel").addEventListener("change", (e) => {
    if (S.started) return;
    S.city = Number(e.target.value) || 0; save(); renderCity(); renderCareers(); if (typeof showEstimate === "function") showEstimate();
  });
  function renderCareers() {
    const cu = S.custom || {};
    $("careerGrid").innerHTML = CAREERS.map((c) => atStart(c)).map((c) => `<button type="button" class="career${S.career === c.id ? " picked" : ""}" data-career="${c.id}"><span class="career-emoji">${c.emoji}</span><span class="career-title">${esc(c.title)}</span>${c.inSchool ? "" : `<span class="career-pay">💵 <strong>Starting pay: ${money(c.wage)}/hour</strong>${c.startAs ? ` <span class="career-as">as ${esc(aJob(c))}</span>` : ""}</span>`}<span class="career-salary">💼 Once trained in ${esc((c.city || "Chicago, IL").split(", ")[0])}: ${money0(c.salary)}/year${c.district ? ` <span class="career-as">starting pay at ${esc(c.district)}</span>` : ""}</span><span class="career-raise">📈 With raises: ${money0(Math.round(payReal(c, 10) / 100) * 100)} after 10 years, ${money0(Math.round(payReal(c, 25) / 100) * 100)} after 25, in today's dollars (${hasContract(c) ? `contract raises about ${(raiseRate(c) * 100).toFixed(1)}% a year${isTeacher(c) ? " plus salary steps" : ""}` : `raises about ${(raiseRate(c) * 100).toFixed(1)}% a year, no contract`})</span><span class="career-debt">🎓 Typical student debt: <strong>${money0(window.EXAM_FINANCE(c).debt)}</strong></span></button>`).join("") +
      `<button type="button" class="career career-own${S.career === "custom" ? " picked" : ""}" data-career="custom"><span class="career-emoji">✏️</span><span class="career-title">My own career</span><span class="career-pay">any career from the Occupational Outlook Handbook</span></button>`;
    $("customCareer").hidden = S.career !== "custom";
    const pick = S.career && S.career !== "custom" ? CAREERS.find((c) => c.id === S.career) : null;
    $("careerSummary").hidden = !pick;
    if (pick) $("careerSummary").innerHTML = careerSummaryHTML(atStart(pick));
    if (document.activeElement !== $("customTitle")) $("customTitle").value = cu.title || "";
    showEstimate();
  }
  $("careerGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-career]");
    if (!b || S.started) return;
    S.career = b.dataset.career; save(); renderCareers(); renderCity();
    if (S.career === "custom") $("customTitle").focus();
  });
  function showEstimate() {
    const t = (S.custom && S.custom.title) || "";
    if (t.length < 2) { $("customEstimate").innerHTML = "Type a career to see your estimated starting job and pay."; return; }
    const c = careerOf();
    const F = window.EXAM_FINANCE(c);
    $("customEstimate").innerHTML = careerSummaryHTML(c, true);
    renderCity();
  }
  // job outlook from the BLS Employment Projections (ooh-outlook.js), in the Occupational Outlook Handbook's words
  // (OOH glossary: much faster than average = 7% or more, faster 5-6%, as fast 3-4%, slower 1-2%, little or no change, decline = -1% or less)
  function outlookOf(c) {
    const O = window.EXAM_OOH_OUTLOOK, name = c && ((c.ooh && c.ooh.name) || c.oohName), row = O && name && O.rows[name];
    if (!row) return null;
    const [pct, open] = row, r = Math.round(pct);
    const [label, icon] = r >= 7 ? ["Much faster than average", "🚀"] : r >= 5 ? ["Faster than average", "📈"] : r >= 3 ? ["As fast as average", "➡️"] : r >= 1 ? ["Slower than average", "🐢"] : r > -1 ? ["Little or no change", "⏸️"] : ["Decline", "📉"];
    return { name, pct, open, label, icon, avg: O.avg };
  }
  const outlookRow = (c) => {
    const o = outlookOf(c); if (!o) return "";
    const n = Math.round(o.open * 1000), opens = n >= 1000 ? Math.round(n / 100) * 100 : n;
    return `<tr><td>${o.icon} Job outlook, 2025–35</td><td><strong>${o.label}</strong>: jobs for ${esc(o.name.toLowerCase())} are projected to ${o.pct >= 0 ? "grow" : "shrink"} ${Math.abs(o.pct)}% from 2025 to 2035 (all jobs: ${o.avg}%).<br><span class="muted">About ${opens.toLocaleString("en-US")} job openings a year across the U.S., counting workers who retire or change jobs. Source: BLS Occupational Outlook Handbook.</span></td></tr>`;
  };
  for (let n = 2; n <= CAR_NREP + 1; n++) BETTER["lc_car" + n] = BETTER.lc_car;
  for (let n = 1; n <= CAR_NREP + 1; n++) BETTER["lc_spcar" + sfx(n)] = BETTER.lc_car;

  const outlookShort = (c) => { const o = outlookOf(c); return o ? ` <span class="muted">(job outlook: ${o.label.toLowerCase()}, ${o.pct >= 0 ? "+" : ""}${o.pct}% by 2035)</span>` : ""; };
  // what a career pays at the start, what training costs, and what it pays once trained
  function careerSummaryHTML(c, est) {
    const F = window.EXAM_FINANCE(c), yr = Math.round(c.wage * 2080 / 100) * 100;
    const src = c.ooh ? `<p class="cs-src">📘 From the U.S. Bureau of Labor Statistics <strong>Occupational Outlook Handbook</strong>: <em>${esc(c.ooh.name)}</em>. ${c.ooh.pay ? `National median pay: <strong>${money0(c.ooh.pay)} a year</strong>.` : c.ooh.hourly ? `BLS lists only an hourly median: <strong>${money(c.ooh.hourly)} an hour</strong>, so the yearly pay assumes full time (2,080 hours). Many people in this career work part time.` : "BLS doesn't publish a median pay for this career, so the pay is a classroom estimate."} Typical entry-level education: ${esc(c.ooh.edu)}.${window.EXAM_OOH && window.EXAM_OOH.asOf ? ` <span class="muted">(${esc(window.EXAM_OOH.asOf)})</span>` : ""}</p>` : est ? `<p class="cs-src muted">This career isn't on the Handbook list, so this is a rougher classroom estimate. Pick a career from the list for Handbook pay.</p>` : "";
    return `<p class="cs-head">${est ? "Estimated for" : "Your career:"} <strong>${esc(c.title || "")}</strong></p>${src}<table class="cs-table"><tbody>
      ${c.inSchool ? "" : `<tr><td>💵 Starting pay at 18</td><td><strong>${money(c.wage)}/hour</strong> as ${esc(aJob(c))}<br><span class="muted">about ${money0(yr)} a year working full time (40 hours × 52 weeks)</span></td></tr>`}
      <tr><td>🎓 Training</td><td>${esc(F.pathLabel)}</td></tr>
      ${outlookRow(c)}
      <tr><td>💳 Typical student debt</td><td><strong>${money0(F.debt)}</strong>${F.debt ? ` <span class="muted">at ${F.rate}% interest, about ${money(F.payment)} a month for 10 years</span>` : ""}</td></tr>
      <tr><td>💼 Pay once fully trained</td><td><strong>${money0(c.salary)} a year</strong> in ${esc(cityOf().name)}, starting at age ${F.startAge}<br><span class="muted">about ${money0(F.takeHome)} a month after taxes${cityOf().pay !== 1 ? ` (pay adjusted for ${esc(cityOf().name)})` : ""}</span></td></tr>
      ${F.taxes ? `<tr><td>🧾 Taxes each month</td><td>Federal income tax ${money0(F.taxes.federal)} · ${F.taxes.trs ? `${F.taxes.penName || "TRS pension"} (${Math.round((F.taxes.penRate || 0.09) * 10000) / 100}%, instead of Social Security) &amp; Medicare` : "Social Security &amp; Medicare"} ${money0(F.taxes.fica)} · ${/, IL$/.test(cityOf().name) ? "Illinois income tax (4.95% after a $2,925 exemption)" : "State &amp; city income tax"} ${F.taxes.state ? money0(F.taxes.state) : "$0 (none here)"}</td></tr>` : ""}
    </tbody></table>`;
  }
  if ($("oohList") && OOH.length) $("oohList").innerHTML = OOH.map((r) => `<option value="${esc(r[0])}"></option>`).join("");
  $("customTitle").addEventListener("input", () => {
    if (S.started) return;
    const t = $("customTitle").value.trim().slice(0, 150);
    S.custom = { title: t ? t.charAt(0).toUpperCase() + t.slice(1) : "" };
    save(); showEstimate();
  });

  // retirement age picker
  // retiring before 65: no Medicare yet, so you buy your own health and dental insurance until 65
  function medicareGap(age) {
    const HL = window.EXAM_HEALTH; if (!HL || age >= HL.retire.medicareAge) return null;
    const yrs = HL.retire.medicareAge - age, K = Number((window.EXAM_DATA || {}).cpiFactor) > 0 ? Number(window.EXAM_DATA.cpiFactor) : 1;
    const perYrToday = HL.fullSingle + (HL.fullDental || 0) + HL.oop * 12 * K, grow = Math.pow(1 + HL.growth.premium, age - 18);
    return { yrs, perYrToday, perYr: perYrToday * grow, total: perYrToday * grow * yrs };
  }
  // jobs with a legal retirement age: the latest age the student can pick for that career (null = no limit)
  // federal law: air traffic controllers 56 (5 U.S.C. 8335/8425), federal law enforcement 57, airline pilots 65 (FAA);
  // Chicago (the exam's home city): police 65 (raised from 63 in 2024), firefighters 63
  function retireMax() {
    if (!S || !S.career || (S.career === "custom" && !(S.custom && S.custom.title && S.custom.title.length > 1))) return null;
    const c = careerOf(), t = `${c.title || ""} ${(S.career === "custom" && S.custom && S.custom.title) || ""}`, chi = (cityOf().name || "") === "Chicago, IL";
    if (/air ?traffic/i.test(t)) return { age: 56, why: "Air traffic controllers must retire at 56 (federal law)." };
    if (/\bfbi\b|federal (agent|law enforcement|officer|police)|secret service|border patrol|customs and border|\bdea\b|\batf\b|\bu\.?s\.? marshal|air marshal|\bice agent/i.test(t)) return { age: 57, why: "Federal law enforcement officers must retire at 57 (federal law)." };
    if (/airline|\bpilot/i.test(t) && !/drone/i.test(t)) return { age: 65, why: "Airline pilots can't fly passenger flights after 65 (federal law)." };
    if (chi && isPolice(c)) return { age: 65, why: "Chicago police officers must retire at 65." };
    if (chi && /fire ?fight/i.test(t)) return { age: 63, why: "Chicago firefighters must retire at 63." };
    return null;
  }
  function renderRetire() {
    const M = retireMax();
    if (M && !S.started && S.retireAge > M.age) { S.retireAge = M.age; save(); } // picked before the career: move it down to the limit
    const pick = S.retireAge;
    $("retireGrid").innerHTML = Array.from({ length: 17 }, (_, k) => 55 + k).map((a) => { const off = M && a > M.age; return `<button type="button" class="retire-age${pick === a ? " picked" : ""}" data-retire="${a}"${off ? ` disabled title="${esc(M.why)}"` : ""}>${a}</button>`; }).join("");
    $("retireNote").innerHTML = pick ? `You'll retire at <strong>${pick}</strong> — that's ${pick - 18} years after you graduate. ${pick < 67 ? "Retiring early is a great goal, but it means fewer years of saving and compounding." : pick > 67 ? "Working longer gives compounding more time to grow your money." : "67 is the full retirement age for Social Security."}` : "Pick an age. You can retire as early as 55 or as late as 71.";
    if (M) $("retireNote").innerHTML = `<span class="retire-max">⏳ <strong>${esc(M.why)}</strong> You can pick any age up to ${M.age}.</span> ` + $("retireNote").innerHTML;
    const MG = pick ? medicareGap(pick) : null;
    if (MG) $("retireNote").innerHTML += `<span class="medicare-warn">⚠️ <strong>Medicare doesn't start until 65.</strong> If you retire at ${pick}, you'll have to buy your own health and dental insurance for <strong>${MG.yrs} year${MG.yrs === 1 ? "" : "s"}</strong>. Today that costs about ${money0(Math.round(MG.perYrToday / 12))} a month (${money0(Math.round(MG.perYrToday))} a year for health insurance, a dental plan, and copays). With insurance prices rising about ${Math.round(window.EXAM_HEALTH.growth.premium * 100)}% a year, by age ${pick} it will be about <strong>${money0(Math.round(MG.perYr))} a year</strong>, or <strong>${money0(Math.round(MG.total))} in all</strong> until you turn 65. It comes out of your retirement savings on Retirement Day.</span>`;
  }
  $("retireGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-retire]");
    if (!b || S.started || b.disabled) return;
    S.retireAge = Number(b.dataset.retire); save(); renderRetire(); renderSetupCalc();
  });

  // investment style picker (start page, step 4)
  function renderStyle() {
    const el = $("styleGrid"); if (!el) return;
    el.innerHTML = (window.EXAM_STYLES || []).map((x) => `<label class="lc-opt style-opt${S.style === x.key ? " picked" : ""}"><input type="radio" name="examStyle" value="${x.key}"${S.style === x.key ? " checked" : ""}${S.started ? " disabled" : ""}> <span><strong>${esc(x.expert)}: ${esc(x.name)}.</strong> ${esc(x.mix)}. Expected growth: <strong>about ${(Math.round(x.rate * 10000) / 100)}% a year</strong> (${esc(x.growth)}, minus fees of ${esc(x.fee)}). Worst year: <strong>about −${x.drop}%</strong> (${x.worstYr}).${x.best ? ` Best year since 1976: <strong>about +${x.best.toLocaleString("en-US")}%</strong> (${x.bestYr}).` : ""} <span class="muted">${esc(x.note)}</span></span></label>`).join("");
  }
  document.addEventListener("change", (e) => {
    if (e.target.name !== "examStyle" || !S || S.started) return;
    S.style = e.target.value; save(); renderStyle(); renderSetupCalc();
  });

  // ---------- staying on the exam (full screen, no other tabs or windows) ----------
  const fsOK = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const inFS = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  // phones and iPads: a teacher "device check" (Guided Access or app pinning set up) relaxes the rules: no full screen,
  // and coming back within SHORT_LEAVE seconds is a short interruption (recorded, no points off)
  const onMobile = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const SHORT_LEAVE = (CFG.shortLeaveSec || 15) * 1000;
  // a device check belongs to this phone or iPad only (a save code moved to a Chromebook doesn't carry it over)
  const devChecked = () => !!(S && S.device && S.device.checked && onMobile() && S.device.kind === deviceKind() && (S.device.day || 1) === PAGE_DAY);
  const devGuided = () => devChecked() && !!S.device.guided; // Guided Access / app pinning: other apps are locked too
  const isShort = (l) => devGuided() && l.why !== "online" && l.back && l.back - l.at < SHORT_LEAVE;
  const lastAway = () => { const L = (S && S.leaves) || []; for (let i = L.length - 1; i >= 0; i--) if (L[i].why !== "online") return L[i]; return null; };
  const countedLeaves = () => ((S && S.leaves) || []).filter((l) => !isShort(l) && !l.forgiven); // forgiven: points restored by the teacher
  const shortLeaves = () => ((S && S.leaves) || []).filter(isShort);
  const deviceKind = () => { const u = navigator.userAgent; return /iPhone|iPod/.test(u) ? "iPhone" : /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(u) ? (/Mobile/.test(u) ? "Android phone" : "Android tablet") : "computer"; };
  const needFS = () => PAGE_DAY !== 1 && CFG.requireFullscreen !== false && fsOK() && !devChecked() && !(S && S.fsOff === PAGE_DAY);
  // Day 1 (life choices, graded for completion): leaving, new tabs, Esc and full screen are not watched at all
  const penaltyEachRaw = () => (S && S.acc && S.acc.noPenalty ? 0 : CFG.leavePenalty || 0);
  const penaltyEach = () => (PAGE_DAY === 1 ? 0 : penaltyEachRaw());
  const leavePts = () => Math.min(CFG.maxLeavePenalty == null ? Infinity : CFG.maxLeavePenalty, countedLeaves().length * penaltyEach());
  const watching = () => PAGE_DAY !== 1 && S && S.started && !S.locked && !S.onBreak && !atDay1Stop() && !day2Gate();
  let away = false;
  // time away: each leave records when it started (at) and when the student came back (back)
  const fmtDur = (ms) => { const s = Math.max(0, Math.round(ms / 1000)), m = Math.floor(s / 60); return m ? `${m} min ${s % 60} sec` : `${s} sec`; };
  const awayMs = () => ((S && S.leaves) || []).reduce((t, l) => t + ((l.back || (away ? Date.now() : l.at)) - l.at), 0);
  function markReturn() {
    const l = lastAway();
    if (l && !l.back && !document.hidden && document.hasFocus()) { l.back = Date.now(); save(); renderLeaveNote(); if (devGuided()) settleReturn(); else if (!$("leaveOverlay").hidden) showLeave(true); }
  }
  function goFS() {
    const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    try { const p = f && f.call(el); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed */ }
  }
  function renderLeaveNote() {
    const n = countedLeaves().length, sh = shortLeaves().length, el = $("leaveNote");
    if (!el) return;
    const ne = escCount();
    el.hidden = !(n || ne || sh) || !S.started;
    el.textContent = [n ? `⚠️ Left exam ${n}× · ${fmtDur(awayMs())} away (−${ptsTxt(leavePts())})` : "", sh ? `📱 Short interruptions ${sh}× (no points off)` : "", ne ? `⛔ Esc ${ne}× (−${ptsTxt(escPts())})` : ""].filter(Boolean).join(" · ");
  }
  const deviceLine = () => (S.device || onMobile()) ? `<p class="ps-leaves"><strong>Device:</strong> ${esc((S.device && S.device.kind) || deviceKind())}${devChecked() ? ` · teacher-checked in airplane mode${S.device.guided ? " with Guided Access / app pinning" : ""} at ${new Date(S.device.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} · full screen not required${S.device.guided ? ` · interruptions under ${SHORT_LEAVE / 1000} seconds: no points off` : ""} · times it went back online: ${((S.leaves || []).filter((l) => l.why === "online")).length}` : " · not teacher-checked"} · counted leaves: ${countedLeaves().length} · short interruptions: ${shortLeaves().length}</p>` : "";
  // the phone/iPad box on the start page: the strict-rules warning, or the teacher's device check
  function renderDevNote() {
    const el = $("mobileNote"); if (!el) return;
    const kind = deviceKind(), an = /^[aeiou]/i.test(kind) ? "an" : "a";
    el.className = devChecked() ? (navigator.onLine ? "msg error" : "msg ok") : "msg error";
    el.innerHTML = devChecked()
      ? (navigator.onLine ? `<strong>📶 This ${esc(kind)} is online.</strong> Turn <strong>airplane mode</strong> back on (and Wi-Fi off) before you go on.` : `<strong>✈️ Teacher-checked ${esc(kind)}, in airplane mode${S.device.guided ? " with Guided Access" : ""}.</strong> Full screen isn't needed on this device. Keep airplane mode on: turning it off or turning on Wi-Fi is recorded and counts like leaving the exam${PAGE_DAY === 2 ? " (2 points each on Day 2)" : ""}.${S.device.guided ? ` Coming back to the exam within ${SHORT_LEAVE / 1000} seconds (a notification, the screen dimming) is a short interruption, with no points off.` : " Switching to another app also counts as leaving the exam."}`)
      : `<strong>📱 You're on ${an} ${esc(kind)}. Before you start, your teacher must put this device in airplane mode and check it.</strong> Raise your hand. You can't start the exam on a phone or iPad until your teacher does this${PAGE_DAY === 2 ? " (again today, for Day 2)" : ""}. A Chromebook or laptop is best.
        <details class="dev-check"><summary>👩‍🏫 Teacher: device check</summary>
          <ol class="small">
            <li>Make sure this page has finished loading, then turn on <strong>airplane mode</strong> and check that <strong>Wi-Fi is off</strong>.</li>
            <li>Optional, stronger: turn on <strong>Guided Access</strong> (iPhone or iPad: Settings → Accessibility → Guided Access, then triple-click the side or Home button) or <strong>app pinning</strong> (Android). It locks the device to the exam.</li>
            <li>Enter your teacher code.</li>
          </ol>
          <label class="small"><input type="checkbox" id="devGuided"> Guided Access or app pinning is on</label><br>
          <input id="devPin" type="password" placeholder="Teacher code" autocomplete="off"> <button id="devBtn" class="btn small-btn" type="button">Check this device</button> <span id="devMsg" class="small"></span>
        </details>`;
  }
  // (only redraw once the device is checked, so the teacher's open device-check box doesn't close when airplane mode goes on)
  window.addEventListener("online", () => { if (devChecked()) renderDevNote(); });
  window.addEventListener("offline", () => { if (devChecked()) renderDevNote(); });
  document.addEventListener("click", async (e) => {
    if (!e.target.closest("#devBtn")) return;
    const code = $("devPin").value.trim(); $("devPin").value = "";
    const ok = (await codeOK(code, "qls-acc:", CFG.accPinHash)) || (await codeOK(code, "qls-reset:", CFG.resetPinHash));
    if (!ok) { $("devMsg").textContent = "That code isn't right."; return; }
    if (navigator.onLine) { $("devMsg").textContent = "This device is still online. Turn on airplane mode and turn off Wi-Fi, then try again."; return; }
    S.device = { kind: deviceKind(), checked: true, at: Date.now(), day: PAGE_DAY, airplane: true, guided: !!($("devGuided") && $("devGuided").checked) }; save(); renderDevNote(); renderLeaveNote();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target && e.target.id === "devPin") $("devBtn").click(); });
  function showLeave(counted) {
    const n = countedLeaves().length, last = (S.leaves || [])[(S.leaves || []).length - 1];
    const lastTime = last && last.back ? ` You were away for <strong>${fmtDur(last.back - last.at)}</strong>.` : "";
    $("leaveText").innerHTML = counted
      ? `You left the exam (a new tab, a new window, another app, minimizing, or leaving full screen).${lastTime} ${penaltyEach() ? `<strong>${ptsTxt(penaltyEach())} points</strong> came off your score.` : "It was recorded for your teacher."}<br>You've left <strong>${n} time${n === 1 ? "" : "s"}</strong>, for <strong>${fmtDur(awayMs())}</strong> in all and <strong>−${ptsTxt(leavePts())} points</strong> so far. Your teacher will see this.`
      : `This exam runs in <strong>full screen</strong>. Opening a new tab or window, switching apps, or leaving full screen ${penaltyEach() ? `takes <strong>${ptsTxt(penaltyEach())} points</strong> off your score each time` : "is recorded for your teacher"}.`;
    $("leaveBack").textContent = needFS() ? "Return to full screen and keep going" : "Back to my exam";
    if ($("leaveReset")) $("leaveReset").hidden = !onMobile(); // phones and iPads: the teacher can reset right here
    $("leaveOverlay").hidden = false;
  }
  // teacher refresh: from the moment the teacher code is entered until the student is back in full screen after the
  // reload (at most 3 minutes), leaving isn't counted
  const freeRefresh = () => S && S.freeRefresh && Date.now() - S.freeRefresh < 180000;
  function leftExam(why) {
    if (!watching() || away || freeRefresh()) return;
    away = true;
    S.leaves = S.leaves || [];
    S.leaves.push({ at: Date.now(), why });
    save(); renderLeaveNote();
    if (!devGuided()) showLeave(true); // Guided Access phone/iPad: decide when the student comes back (short or not)
  }
  // a checked phone/iPad is back: a short interruption just shows a small note; a longer one shows the warning
  function settleReturn() {
    const l = lastAway();
    if (!devGuided() || !l || !l.back) return;
    if (isShort(l)) { away = false; $("leaveOverlay").hidden = true; renderLeaveNote(); flashShort(); }
    else if ($("leaveOverlay").hidden) showLeave(true);
  }
  // airplane mode: a checked phone/iPad going back online (airplane mode off, or Wi-Fi on) counts like leaving the exam
  const onlineNow = () => devChecked() && navigator.onLine;
  let onlineShown = false;
  function wentOnline() {
    if (!devChecked() || !watching()) return;
    S.leaves = S.leaves || [];
    if (!S.leaves.some((l) => l.why === "online" && !l.back)) { S.leaves.push({ at: Date.now(), why: "online" }); save(); renderLeaveNote(); }
    showOnline();
  }
  function showOnline() {
    const n = countedLeaves().length;
    $("leaveText").innerHTML = `📶 <strong>This device went back online</strong> (airplane mode turned off, or Wi-Fi turned on). It was recorded for your teacher${penaltyEach() ? ` and <strong>${ptsTxt(penaltyEach())} points</strong> came off your score` : ""}. Turn <strong>airplane mode</strong> back on (and Wi-Fi off) to keep going.<br>You've left the exam or gone online <strong>${n} time${n === 1 ? "" : "s"}</strong>${penaltyEach() ? ` (−${ptsTxt(leavePts())} points so far)` : ""}. Your teacher will see this.`;
    $("leaveBack").textContent = "I turned airplane mode back on";
    if ($("leaveReset")) $("leaveReset").hidden = !onMobile();
    $("leaveOverlay").hidden = false; onlineShown = true;
  }
  function backOffline() {
    const l = ((S && S.leaves) || []).find((x) => x.why === "online" && !x.back);
    if (l) { l.back = Date.now(); save(); renderLeaveNote(); }
  }
  window.addEventListener("online", wentOnline);
  window.addEventListener("offline", backOffline);
  function flashShort() {
    let t = $("shortNote");
    if (!t) { t = document.createElement("div"); t.id = "shortNote"; t.className = "short-note no-print"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = `📱 Short interruption (under ${SHORT_LEAVE / 1000} seconds): recorded, no points off. Stay on the exam.`;
    t.hidden = false; clearTimeout(flashShort.tm); flashShort.tm = setTimeout(() => (t.hidden = true), 4000);
  }
  // back on the exam: record the return time; the warning stays up until the student clicks its button
  function backOnExam(fromButton) {
    if (!watching()) { $("leaveOverlay").hidden = true; away = false; return; }
    if (document.hidden || !document.hasFocus() || (needFS() && !inFS())) return;
    if (onlineNow()) return showOnline(); // an airplane-mode device must go offline again first
    const l = lastAway();
    if (l && !l.back) { l.back = Date.now(); save(); if (devGuided()) settleReturn(); else if (!$("leaveOverlay").hidden) showLeave(true); }
    away = false; renderLeaveNote();
    if (fromButton) $("leaveOverlay").hidden = true;
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) leftExam("tab"); else setTimeout(markReturn, 50); });
  window.addEventListener("blur", () => setTimeout(() => { if (!document.hasFocus()) leftExam(document.hidden ? "tab" : "window"); }, 150));
  // ---------- the Esc key ----------
  // In full screen, Chrome, Edge, and Chromebooks let the exam "lock" the Esc key: a quick press comes to the exam
  // instead of closing full screen (holding Esc down still leaves full screen, which counts as leaving the exam).
  // Each press during the exam is blocked, recorded with its time, shows a warning, and costs escPenalty points.
  // Other browsers (Safari, Firefox) can't lock it: Esc leaves full screen there, which counts as leaving the exam.
  const escEachRaw = () => (S && S.acc && S.acc.noPenalty ? 0 : CFG.escPenalty == null ? 1 : CFG.escPenalty);
  const escEach = () => (PAGE_DAY === 1 ? 0 : escEachRaw());
  const escCount = () => ((S && S.escs) || []).length;
  const escPts = () => Math.min(CFG.maxEscPenalty == null ? Infinity : CFG.maxEscPenalty, escCount() * escEach());
  const lockEsc = () => { try { if (navigator.keyboard && navigator.keyboard.lock && inFS()) navigator.keyboard.lock(["Escape"]).catch(() => {}); } catch (e) { /* not supported */ } };
  function pressedEsc() {
    S.escs = S.escs || []; S.escs.push(Date.now()); save(); renderLeaveNote();
    const n = escCount();
    $("escText").innerHTML = `The Esc key is <strong>blocked</strong> during the exam. Pressing it does nothing except cost you points. ${escEach() ? `<strong>${ptsTxt(escEach())} point${escEach() === 1 ? "" : "s"}</strong> came off your score.` : "It was recorded for your teacher."}<br>You've pressed Esc <strong>${n} time${n === 1 ? "" : "s"}</strong>${escEach() ? ` (−${ptsTxt(escPts())} so far)` : ""}. Every press is on your printout.`;
    $("escOverlay").hidden = false;
  }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !watching()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) pressedEsc();
  }, true);
  $("escBack").addEventListener("click", () => { $("escOverlay").hidden = true; if (needFS() && !inFS()) goFS(); });
  const onFS = () => { fsOffShow(); if (inFS()) { if (S.freeRefresh) { delete S.freeRefresh; save(); } lockEsc(); backOnExam(false); } else if (needFS()) leftExam("fullscreen"); };
  // teacher opt-out: the teacher types a code to take this computer out of full screen for the rest of today's exam
  function fsOffShow() { const b = $("fsOffBtn"); if (b) b.hidden = !(inFS() && watching()); }
  setInterval(fsOffShow, 1500);
  $("fsOffBtn").addEventListener("click", () => { $("fsOffMsg").hidden = true; $("fsOffPin").value = ""; $("fsOffOverlay").hidden = false; setTimeout(() => $("fsOffPin").focus(), 50); });
  $("fsOffCancel").addEventListener("click", () => { $("fsOffOverlay").hidden = true; $("fsOffPin").value = ""; });
  $("fsOffPin").addEventListener("keydown", (e) => { if (e.key === "Enter") $("fsOffGo").click(); });
  $("fsOffGo").addEventListener("click", async () => {
    const code = $("fsOffPin").value.trim().toLowerCase(); $("fsOffPin").value = "";
    if (!code || !(await codeOK(code, "qls-fs:", CFG.fsOffPinHash))) { $("fsOffMsg").hidden = false; $("fsOffMsg").textContent = "That code isn't right."; return; }
    S.fsOff = PAGE_DAY; S.fsOffAt = Date.now(); save();
    $("fsOffOverlay").hidden = true;
    try { if (inFS()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* ignore */ }
    fsOffShow();
  });
  // teacher refresh (Day 2): reload the page with the teacher code, without it counting as leaving the exam
  function rfShow() { const b = $("rfBtn"); if (b) b.hidden = !watching(); const r = $("rsBtn"); if (r) r.hidden = !(PAGE_DAY === 2 && S && S.started && !day2Gate()); } // restore also works after Submit
  if ($("rfBtn")) {
    setInterval(rfShow, 1500); rfShow();
    $("rfBtn").addEventListener("click", () => { $("rfMsg").hidden = true; $("rfPin").value = ""; $("rfOverlay").hidden = false; setTimeout(() => $("rfPin").focus(), 50); });
    $("rfCancel").addEventListener("click", () => { $("rfOverlay").hidden = true; $("rfPin").value = ""; });
    $("rfPin").addEventListener("keydown", (e) => { if (e.key === "Enter") $("rfGo").click(); });
    $("rfGo").addEventListener("click", async () => {
      const code = $("rfPin").value.trim().toLowerCase(); $("rfPin").value = "";
      if (!code || !(await codeOK(code, "qls-rf:", CFG.refreshPinHash))) { $("rfMsg").hidden = false; $("rfMsg").textContent = "That code isn't right."; return; }
      S.freeRefresh = Date.now(); S.teacherRefreshes = (S.teacherRefreshes || 0) + 1; save();
      location.reload();
    });
  }
  // teacher restore (Day 2): give back the points from the most recent counted leave (for example, a computer crash)
  if ($("rsBtn")) {
    const rsOpen = () => { $("rsMsg").hidden = true; $("rsMsg").className = "msg error"; $("rsPin").value = ""; $("rsOverlay").hidden = false; setTimeout(() => $("rsPin").focus(), 50); };
    $("rsBtn").addEventListener("click", rsOpen);
    if ($("leaveRestore")) $("leaveRestore").addEventListener("click", rsOpen); // also inside the "Stay on your exam" box, which covers the top bar
    $("rsCancel").addEventListener("click", () => { $("rsOverlay").hidden = true; $("rsPin").value = ""; });
    $("rsPin").addEventListener("keydown", (e) => { if (e.key === "Enter") $("rsGo").click(); });
    $("rsGo").addEventListener("click", async () => {
      const code = $("rsPin").value.trim().toLowerCase(); $("rsPin").value = "";
      const msg = $("rsMsg"); msg.hidden = false;
      if (!code || !(await codeOK(code, "qls-rs:", CFG.restorePinHash))) { msg.className = "msg error"; msg.textContent = "That code isn't right."; return; }
      const C = countedLeaves(), l = C[C.length - 1];
      if (!l || !penaltyEach() || leavePts() === 0) { msg.className = "msg ok"; msg.textContent = "No points have come off for leaving the exam, so there's nothing to restore."; return; }
      const before = leavePts(); l.forgiven = Date.now(); S.teacherRestores = (S.teacherRestores || 0) + 1; save();
      const back = before - leavePts();
      renderLeaveNote(); if (S.locked) { try { render(); } catch (e) {} } // after Submit, redraw the grade
      msg.className = "msg ok";
      msg.textContent = `Restored ${ptsTxt(back)} point${back === 1 ? "" : "s"} (the leave at ${new Date(l.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}). Points off for leaving now: ${ptsTxt(leavePts())}. Use the code again to restore another leave.`;
    });
  }
  document.addEventListener("fullscreenchange", onFS);
  document.addEventListener("webkitfullscreenchange", onFS);
  window.addEventListener("focus", () => setTimeout(() => { markReturn(); backOnExam(false); }, 50));
  $("leaveBack").addEventListener("click", () => {
    if (onlineNow()) { $("leaveText").innerHTML = `📶 <strong>This device is still online.</strong> Turn on <strong>airplane mode</strong> and make sure <strong>Wi-Fi is off</strong>, then tap the button again.`; return; }
    if (onlineShown) { onlineShown = false; backOffline(); if (!lastAway() || lastAway().back) { away = false; $("leaveOverlay").hidden = true; return; } }
    if (needFS() && !inFS()) goFS(); setTimeout(() => backOnExam(true), 300);
  });

  // ---------- accommodations (IEP / 504), set by the teacher with the PIN ----------
  const ACC_NAMES = { time: "extended time", breaks: "breaks", noPenalty: "no points off for leaving the exam", reduced: "fewer answer choices", fewer: "fewer questions", noCheckPen: "no points off for wrong checks", extraChecks: "extra checks", formulas: "formula on each calculation question", readAloud: "read aloud" };
  const ACC_KEYS = ["breaks", "noPenalty", "reduced", "fewer", "noCheckPen", "extraChecks", "formulas"];
  function accList() { const A = (S && S.acc) || {}; const out = []; if (A.time > 1) out.push(`${A.time}× ${ACC_NAMES.time}`); ACC_KEYS.forEach((k) => A[k] && out.push(ACC_NAMES[k])); return out; }
  function applyAcc() {
    const A = (S && S.acc) || {};
    const mins = Math.round(CFG.examMinutes * (A.time || 1));
    if ($("minutesText")) $("minutesText").textContent = mins;
    if ($("accTimeNote")) $("accTimeNote").hidden = !(A.time > 1);
    $("breakBtn").hidden = !(A.breaks && S.started && !S.locked);
    document.querySelectorAll(".leavePts").forEach((el) => (el.textContent = ptsTxt(PAGE_DAY === 1 ? penaltyEachRaw() : penaltyEach()))); // the Day 1 page states the Day 2 rules
    const list = accList();
    $("accSummary").textContent = list.length ? `On for this student: ${list.join(", ")}.` : "No accommodations are on.";
    document.documentElement.classList.toggle("text-lg", S.textSize === 1);
    document.documentElement.classList.toggle("text-xl", S.textSize === 2);
    $("textBtn").setAttribute("aria-pressed", String(!!S.textSize));
    $("textBtn").textContent = ["A+ Bigger text", "A++ Biggest text", "A Normal text"][S.textSize || 0];
  }
  // teacher codes are checked against scrambled (SHA-256) versions stored in config.js
  async function codeOK(code, salt, hash) {
    if (!code || !hash || !(window.crypto && crypto.subtle)) return false;
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + code));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("") === hash;
  }
  const accCodeOK = (code) => codeOK(code, "qls-acc:", CFG.accPinHash);
  // the accommodations panel appears only after the student agrees to the rules (stay on the exam)
  const showAccPanel = () => { $("accPanel").hidden = !$("ackLeave").checked; $("accWait").hidden = $("ackLeave").checked; if ($("accPanel").hidden) { $("accFields").disabled = true; } };
  $("ackLeave").addEventListener("change", showAccPanel); showAccPanel();
  $("accPin").addEventListener("keydown", (e) => { if (e.key === "Enter") $("accUnlock").click(); });
  $("accUnlock").addEventListener("click", async () => {
    const code = $("accPin").value.trim(); $("accPin").value = "";
    if (!code || !(await accCodeOK(code))) { $("accMsg").hidden = false; $("accMsg").textContent = "That code isn't right."; $("accFields").disabled = true; return; }
    $("accMsg").hidden = true; $("accFields").disabled = false; $("accPin").value = "";
    const A = S.acc || {};
    $("accTime").value = String(A.time || 1); ACC_KEYS.forEach((k) => ($("acc_" + k).checked = !!A[k]));
  });
  $("accSave").addEventListener("click", () => {
    if (S.started && !S.locked && $("acc_reduced").checked !== !!(S.acc && S.acc.reduced)) { /* changing answer choices mid-exam rebuilds the questions */ }
    S.acc = { time: Number($("accTime").value) || 1 }; ACC_KEYS.forEach((k) => (S.acc[k] = $("acc_" + k).checked));
    save(); build(); render(); applyAcc(); renderLeaveNote();
    $("accFields").disabled = true; $("accMsg").hidden = false; $("accMsg").textContent = "Saved. The panel is locked again.";
  });
  $("textBtn").addEventListener("click", () => { S.textSize = ((S.textSize || 0) + 1) % 3; save(); applyAcc(); });
  // breaks: leaving the exam during a break is not counted
  $("breakBtn").addEventListener("click", () => {
    if (!S.started || S.locked) return;
    S.onBreak = Date.now(); save();
    $("breakOverlay").hidden = false;
    if (canSpeak()) speechSynthesis.cancel();
  });
  $("breakBack").addEventListener("click", () => {
    if (S.onBreak) { S.breaks = S.breaks || []; S.breaks.push({ at: S.onBreak, back: Date.now() }); }
    S.onBreak = null; away = false; save();
    $("breakOverlay").hidden = true;
    if (needFS() && !inFS()) goFS();
  });

  // start page: one step per screen (1 rules, 2 accommodations, 3 career, 4 retirement age, 5 get ready)
  let wizStep = 0;
  const WIZ_N = 5;
  const wizMsg = (t) => { $("startMsg").hidden = !t; $("startMsg").textContent = t || ""; };
  const wizList = () => (day2Gate() || PAGE_DAY === 2 ? [1, 2, 5] : [3, 4]); // Day 2 stands on its own: rules, accommodations, get ready. Day 1 (graded for completion) skips the rules and accommodations steps
  const wizMove = (d) => { const L = wizList(), i = L.indexOf(wizStep); return L[Math.max(0, Math.min(L.length - 1, (i < 0 ? 0 : i) + d))]; };
  let wiz4Hook = null; // set in init: redraws the car-age and vacation pickers
  function showWiz(n) {
    const L = wizList();
    wizStep = L.includes(n) ? n : L[Math.max(0, Math.min(L.length - 1, L.findIndex((x) => x >= n)))] || L[0];
    const k = L.indexOf(wizStep);
    document.querySelectorAll(".wiz-step").forEach((el) => (el.hidden = Number(el.dataset.step) !== wizStep));
    $("wizProgress").textContent = `Step ${k + 1} of ${L.length}`;
    document.querySelectorAll(".wiz-step h3").forEach((h) => { const m = h.firstChild; if (m && m.nodeType === 3) m.nodeValue = m.nodeValue.replace(/^Step \d+:/, `Step ${L.indexOf(Number(h.parentNode.dataset.step)) + 1}:`); });
    $("wizHero").hidden = k !== 0;
    if (wizStep === 4) { renderWants(); if (wiz4Hook) wiz4Hook(); } // the car ages start at the career's start age
    $("wizBack").hidden = k === 0;
    $("wizNext").hidden = k === L.length - 1;
    $("startBtn").hidden = k !== L.length - 1;
    $("startBtn").textContent = day2Gate() || PAGE_DAY === 2 ? "Start Day 2 →" : "Start my journey →";
    wizMsg("");
    const card = $("startCard"); if (card && card.scrollIntoView) card.scrollIntoView({ block: "start" });
    const head = document.querySelector(`.wiz-step[data-step="${wizStep}"] h3`); if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
  }
  // eating out: a blend of a fast-food combo ($10.29) and a casual sit-down meal ($22.97), Revenue Management Solutions,
  // May 2026, about $16.63 a meal, adjusted for the city's prices. It comes out of the Wants line of the budget.
  const EAT_MEAL = (10.29 + 22.97) / 2;
  const eatMeal = () => EAT_MEAL * ((cityOf().goods || 100) / 100);
  const eatMonthly = () => (S.eatOut || 0) * eatMeal() * 52 / 12;
  // drinks out (coffee, a refresher, a shake): about $5 each, an estimate blending Starbucks, Dunkin', McDonald's and
  // 7 Brew prices, adjusted for the city's prices. Like eating out, it comes out of the Wants line of the budget.
  const DRINK = 5;
  const drinkEach = () => DRINK * ((cityOf().goods || 100) / 100);
  const drinkMonthly = () => (S.drinks || 0) * drinkEach() * 52 / 12;
  // what eating out and drinks out add up to, in words, for budget messages
  const outWhat = () => [S.eatOut ? `eating out ${S.eatOut} time${S.eatOut === 1 ? "" : "s"} a week` : "", S.drinks ? `${S.drinks} drink${S.drinks === 1 ? "" : "s"} out a week` : ""].filter(Boolean).join(" and ");
  // setup: can the student afford the wants they picked (eating out, drinks, subscriptions, sporting events, concerts)?
  // What's left of take-home pay after needs, the student loan, and the minimum saving is what they have for wants.
  function wantsFit() {
    if (!S || !S.career || S.started) return null;
    try { build(); } catch (e) { return null; }
    const q = (Q || []).find((x) => x.type === "budget"); if (!q || !q.takeHome) return null;
    const fixed = Object.values(q.mins || {}).reduce((t, x) => t + x, 0) + (q.payment || 0) + (q.saveMin || 0) + (q.efMin || 0);
    const spare = Math.max(0, Math.floor(q.takeHome - fixed)), wants = Math.round((eatAll() + subsMin() + funMin() + extraMin()) * 100) / 100;
    const goal = Math.ceil(q.takeHome * ((window.EXAM_BUDGET_RULES || {}).saveShare || 0.1));
    return { spare, wants, over: wants > spare + 0.005, goal, low: wants > spare - goal + 0.005 };
  }
  const wantsTooMuch = (f) => `💳 <strong>You can't afford all of these.</strong> All the wants you picked (eating out, drinks, subscriptions, events, and more wants) cost about <strong>${money(f.wants)} a month</strong>, but after your needs, student loan, and emergency fund, your pay leaves only about <strong>${money0(f.spare)} a month</strong> for wants. <strong>You must reduce your choices:</strong> uncheck some subscriptions, or pick less eating out, fewer drinks, fewer events, or fewer of the more wants, until it's ${money0(f.spare)} or less.`;
  function renderWants() {
    const el = $("wantsMsg"); if (!el) return;
    const f = wantsFit();
    el.hidden = !(f && (f.over || f.low));
    el.className = f && f.over ? "msg error" : "msg";
    if (f && f.over) el.innerHTML = wantsTooMuch(f);
    else if (f && f.low) el.innerHTML = `⚠️ <strong>You'd be living above your means.</strong> These choices cost about ${money(f.wants)} a month. That leaves less than ${money0(f.goal)} a month (10% of your take-home pay) to save and invest. You can still go on, but you'll save less for Retirement Day.`;
  }
  function renderDrinks() {
    const el = $("drinksNote"); if (!el) return;
    el.innerHTML = S.drinks == null ? "" : S.drinks === 0 ? "No drinks out. You'll make your coffee at home and keep that money." : `☕ ${S.drinks} drink${S.drinks === 1 ? "" : "s"} a week at about ${money(drinkEach())} each is about <strong>${money0(Math.round(drinkMonthly()))} a month</strong>, or about ${money0(Math.round(drinkMonthly() * 12))} a year. You'll see it in your budget later.`;
  }
  function renderEatOut() {
    renderDrinks();
    const el = $("eatOutNote"); if (!el) return;
    el.innerHTML = S.eatOut == null ? "" : S.eatOut === 0 ? "You'll cook every meal at home. That leaves more of your wants money for other fun." : `🍔 ${S.eatOut} time${S.eatOut === 1 ? "" : "s"} a week at about ${money(eatMeal())} a meal is about <strong>${money0(Math.round(eatMonthly()))} a month</strong>. You'll see it in your budget later.`;
    renderWants();
  }
  function wizCheck(n) {
    if (n === 1 && !$("ackLeave").checked) return "Read the rules, then check the box to show you understand and accept them.";
    if (n === 3 && !S.career) return "Pick the career you want to start your journey with.";
    if (n === 3 && S.career === "custom" && ($("customTitle").value || "").trim().length < 2) return "Type the career you want (like “Nurse” or “Welder”).";
    if (n === 4 && !S.retireAge) return "Choose the age you want to retire (55–71).";
    if (n === 4 && !styleOf()) return "Pick your investment style.";
    if (n === 4 && $("carAgeIn") && (S.carAge == null || S.carAge === "")) return "Choose the age you want your first car of your own (or never).";
    if (n === 4 && $("vacStayIn") && !(S.vacSetup && ["vacStay", "vacUS", "vacIntl"].every((k) => (S.choices || {})[k] != null))) return "Choose how often you want each kind of vacation (pick Never if you don't want that kind).";
    if (n === 4 && S.eatOut == null) return "Choose how many times a week you want to eat out.";
    if (n === 4 && S.drinks == null) return "Choose how many drinks a week you'll buy out (coffee, a refresher, and so on).";
    if (n === 4 && $("sportsIn") && S.sports == null) return "Choose how many sporting events you'd like to go to a year.";
    if (n === 4 && $("concertsIn") && S.concerts == null) return "Choose how many concerts you'd like to go to a year.";
    if (n === 4 && $("mwPet")) { const k = MW_KEYS.find((x) => mw(x) == null); if (k) return { pet: "Choose whether you want a pet.", delivery: "Choose how many times a month you'll order food delivery.", rides: "Choose how many rideshares you'll take a month.", games: "Choose how much you'll spend on video games.", shop: "Choose how much you'll spend on shopping beyond the basics.", care: "Choose how much you'll spend on personal care extras.", phone: "Choose how often you'll get a new phone.", out: "Choose how many times a month you'll go out.", dates: "Choose how many dates a month." }[k]; }
    if (n === 4 && $("wantsMsg")) { const f = wantsFit(); if (f && f.over) { renderWants(); return `You can't afford all of these: they cost about ${money(f.wants)} a month, and you have only about ${money0(f.spare)} a month for wants. Reduce your choices to go on.`; } }
    if (n === 5 && $("ackTabs") && !$("ackTabs").checked) return "Close all other tabs, windows, and apps, then check the box.";
    return "";
  }
  $("wizNext").addEventListener("click", () => {
    const m = wizCheck(wizStep); if (m) return wizMsg(m);
    if (wizStep === 1) { openModal("rulesConfirm"); $("rulesNo").focus(); return; } // make sure they really read the rules
    showWiz(wizMove(1));
  });
  $("rulesYes").addEventListener("click", () => { closeModal("rulesConfirm"); showWiz(wizMove(1)); });
  $("rulesNo").addEventListener("click", () => { closeModal("rulesConfirm"); const s = document.querySelector('.wiz-step[data-step="1"]'); if (s && s.scrollIntoView) s.scrollIntoView({ block: "start" }); });
  $("wizBack").addEventListener("click", () => showWiz(wizMove(-1)));
  // right before the exam starts: remind students to close other tabs and windows. A web page can't see other tabs,
  // but it can tell if this exam is open in another tab (BroadcastChannel) or if another window is in front of it.
  let tabsOK = false, otherExamTabs = 0;
  try {
    const bc = new BroadcastChannel("qls-final-exam");
    bc.onmessage = (e) => { if (e.data === "ping") bc.postMessage("pong"); else if (e.data === "pong") otherExamTabs++; };
    bc.postMessage("ping");
  } catch (e) { /* older browsers */ }
  function showTabsCheck() {
    const w = [];
    if (otherExamTabs) w.push("This exam is open in another tab. Close the other one.");
    if (!document.hasFocus()) w.push("Another window or app is in front of this exam. Close it.");
    $("tabsWarn").hidden = !w.length; $("tabsWarn").textContent = w.join(" ");
    openModal("tabsConfirm"); $("tabsNo").focus();
  }
  $("tabsYes").addEventListener("click", () => { closeModal("tabsConfirm"); tabsOK = true; $("startBtn").click(); });
  $("tabsNo").addEventListener("click", () => closeModal("tabsConfirm"));
  $("startBtn").addEventListener("click", () => {
    if (PAGE_DAY !== 1 && onMobile() && CFG.mobileAirplane !== false) { // Day 1 is for completion: no airplane mode needed
      const sm = (t) => { $("startMsg").hidden = false; $("startMsg").textContent = t; if ($("mobileNote")) $("mobileNote").scrollIntoView({ block: "center" }); };
      if (!devChecked()) return sm("Your teacher must put this device in airplane mode and check it before you start. Raise your hand (see the box at the top of the page).");
      if (navigator.onLine) return sm("This device is online. Turn airplane mode back on (and Wi-Fi off) before you start.");
    }
    for (const n of wizList()) { const m = wizCheck(n); if (m) { showWiz(n); return wizMsg(m); } }
    if (!tabsOK && !window.QLS_ALL_QUESTIONS && PAGE_DAY !== 1) return showTabsCheck();
    if (day2Gate()) { // back for Day 2: their Day 1 setup is already saved
      if (needFS()) goFS();
      S.period = $("periodIn").value || S.period; S.sid = ($("idIn").value || "").trim() || S.sid;
      S.day2Ready = Date.now(); S.day2 = S.day2 || S.day2Ready;
      build(); save(); render();
      if (!STEPS.some((x) => x.id === S.stepAt)) { S.stepAt = STEPS.some((x) => x.id === S.day2At) ? S.day2At : STEPS[0].id; save(); render(); }
      applyAcc(); window.scrollTo({ top: 0 }); return;
    }
    if (PAGE_DAY === 2) { // Day 2 doesn't use Day 1's setup (career, retirement age, style): fill in defaults so the questions can be built
      if (!S.career || (S.career === "custom" && !((S.custom && S.custom.title) || "").trim())) S.career = careerOf().id; // a random career for each student (never shown on Day 2), so salaries and loans differ from student to student
      S.retireAge = S.retireAge || 67; if (!styleOf()) S.style = ((window.EXAM_STYLES || [])[0] || {}).key; if (S.eatOut == null) S.eatOut = 0; if (S.drinks == null) S.drinks = 0; if (S.sports == null) S.sports = 0; if (S.concerts == null) S.concerts = 0; S.mw = Object.assign({ pet: "none", phone: "keep" }, S.mw || {}); MW_KEYS.forEach((k) => { if (S.mw[k] == null) S.mw[k] = 0; });
    }
    if (!S.career) { $("startMsg").hidden = false; $("startMsg").textContent = "Pick the career you want to start your journey with."; return; }
    if (!S.retireAge) { $("startMsg").hidden = false; $("startMsg").textContent = "Choose the age you want to retire (55–71)."; return; }
    if (!styleOf()) { showWiz(4); return wizMsg("Pick your investment style."); }
    if (S.career === "custom") {
      const t = (S.custom && S.custom.title) || "";
      if (t.length < 2) { $("startMsg").hidden = false; $("startMsg").textContent = "Type the career you want (like “Nurse” or “Welder”)."; $("customTitle").focus(); return; }
    }
    if (PAGE_DAY !== 1 && !$("ackLeave").checked) { $("startMsg").hidden = false; $("startMsg").textContent = "Read the rules, then check the box to show you understand and accept them."; return; }
    if (needFS()) goFS();
    S.period = $("periodIn").value;
    S.sid = ($("idIn").value || "").trim();
    S.started = Date.now();
    S.leaves = S.leaves || [];
    if (PAGE_DAY === 2) { S.noDay1 = true; S.day2 = S.started; S.day2Ready = S.started; } // missed Day 1
    build();
    save();
    render();
    applyAcc();
    confetti(null, 30);
    window.scrollTo({ top: 0 });
  });

  // submit
  const openModal = (id) => { $(id).hidden = false; };
  const closeModal = (id) => { $(id).hidden = true; };
  function askSubmit() {
    if (PAGE_DAY === 1) return; // Day 1 can't submit the exam (that would open Day 2 and its answers)
    if (stepMode() && STEPS.some((x) => x.kind === "q" && x.q.type === "budget") && budMinMiss()) return budGateStop();
    const blank = (TWO_DAYS ? d2Qs() : Q).filter((q) => !answered(q)), openLc = lcCards().filter((c) => !lcDone(c));
    $("submitInfo").innerHTML = (blank.length
      ? `<p class="msg error">You left <strong>${blank.length} question${blank.length === 1 ? "" : "s"} blank</strong>: #${blank.map((q) => q.n).join(", #")}. Blank answers get 0 points.</p>`
      : `<p class="msg ok">You answered all ${Q.length} questions. 👍</p>`)
      + (openLc.length ? `<p class="msg error">You didn't lock in <strong>${openLc.length} life choice${openLc.length === 1 ? "" : "s"}</strong>: ${openLc.map((c) => esc(c.title)).join(", ")}. Each one is worth ${LC_PTS} point just for answering.</p>` : "");
    openModal("submitConfirm");
  }
  $("submitBtn").addEventListener("click", askSubmit);
  $("barSubmit").addEventListener("click", askSubmit);
  $("submitNo").addEventListener("click", () => closeModal("submitConfirm"));
  // ---------- results to the teacher (resultsUrl in config.js: a Google Apps Script web app) ----------
  // After submitting, the student's results go to the teacher's script, which emails a strengths/weaknesses summary
  // and keeps a sheet for the 3 p.m. class summary. If the computer is offline, it tries again next time the page opens.
  const plain = (h) => String(h == null ? "" : h).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
  function resultsPayload() {
    const G = computeGrade(), LR = lifeResult();
    const bq = Q.find((q) => q.type === "budget");
    return {
      v: 1, sid: S.sid || "", period: S.period || "", when: (S.final && S.final.when) || new Date().toISOString(), version: versionCode(),
      career: plain(jobOf(careerOf())), city: cityOf().name, retireAge: retireAge(), style: (styleOf() || {}).expert || "",
      got: G.got, total: G.total, pct: G.pct != null ? G.pct : G.total ? Math.round(G.got / G.total * 1000) / 10 : 0, day1: G.two ? G.d1 : undefined, day1Of: G.two ? G.d1Pts : undefined, minutes: (S.final && S.final.minutes) || null,
      leaves: G.leaves, leavePts: G.penalty, escs: G.escs, wrongChecks: G.wrong, acc: accList(),
      sections: G.secs.map((x) => ({ title: x.title, got: x.got, pts: x.pts })),
      lcGot: G.lcGot, lcN: G.lcN, noDay1: !!S.noDay1, unlocked: lcCards().filter((c) => !lcDone(c)).map((c) => c.title),
      items: Q.map((q) => ({ id: q.id, n: q.n, sec: (SECTIONS.find((x) => x.id === q.section) || {}).title || q.section, type: q.type, pts: q.points,
        earned: earned(q), blank: !answered(q), ans: plain(shownAnswer(q, S.answers[q.id])), correct: plain(correctShown(q)), prompt: plain(q.prompt).slice(0, 240) })),
      budgetMissed: bq ? budRules(bq, S.answers[bq.id]).filter((r) => !r.ok).map((r) => plain(r.text)) : [],
      retirementDay: LR ? Math.round(LR.total) : null,
    };
  }
  function sendResults() {
    if (!CFG.resultsUrl || !S || !S.locked || S.resultsSent) return;
    try {
      fetch(CFG.resultsUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(resultsPayload()) })
        .then(() => { S.resultsSent = Date.now(); save(); }).catch(() => {});
    } catch (e) { /* try again next time */ }
  }
  $("submitYes").addEventListener("click", () => {
    closeModal("submitConfirm");
    const G = computeGrade();
    S.final = { got: G.got, total: G.total, pct: G.pct, day1: G.d1, when: new Date().toISOString(), minutes: S.started ? Math.round((Date.now() - S.started) / 60000) : null };
    S.locked = true; S.onBreak = null;
    S.final.leaves = (S.leaves || []).length; S.final.penalty = G.penalty; S.final.escs = G.escs; S.final.escPen = G.escPen;
    $("breakBtn").hidden = true;
    rememberLock();
    $("leaveOverlay").hidden = true; away = false;
    try { if (inFS()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* ignore */ }
    save();
    render();
    window.scrollTo({ top: 0 });
    confetti(null, 90);
    sendResults();
    setTimeout(() => window.print(), 1800);
  });
  $("printAgain").addEventListener("click", () => window.print());
  window.addEventListener("beforeprint", () => { if (S && S.started) renderPrintSheet(); });

  // formula sheet
  $("formulaBtn").addEventListener("click", () => openModal("formulaPanel"));
  $("formulaClose").addEventListener("click", () => closeModal("formulaPanel"));

  // save codes
  async function openSave() {
    $("saveCode").value = "Making your code…";
    $("loadMsg").hidden = true;
    $("copyMsg").textContent = "";
    openModal("savePanel");
    $("saveCode").value = await makeCode();
  }
  $("saveCodeBtn").addEventListener("click", openSave);
  $("startLoad").addEventListener("click", openSave);
  $("saveClose").addEventListener("click", () => closeModal("savePanel"));
  $("copyCode").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("saveCode").value); $("copyMsg").textContent = "Copied!"; }
    catch (e) { $("saveCode").select(); document.execCommand("copy"); $("copyMsg").textContent = "Copied!"; }
  });
  $("loadBtn").addEventListener("click", async () => {
    const m = $("loadMsg");
    m.hidden = false;
    try {
      const obj = mergeKnown(await readCode($("loadCode").value));
      S = obj; save(); build(); render();
      closeModal("savePanel");
      if (PAGE_DAY === 2 && S.started && !S.locked && !day2Gate() && STEPS.length && !STEPS.some((x) => x.id === S.stepAt)) { S.day2 = S.day2 || Date.now(); S.stepAt = STEPS.some((x) => x.id === S.day2At) ? S.day2At : STEPS[0].id; save(); render(); }
      if (watching() && needFS() && !inFS()) showLeave(false);
    } catch (e) { m.className = "msg error"; m.textContent = "That code didn't work. Make sure you copied the whole thing."; }
  });

  // modals close on backdrop click / Escape
  document.querySelectorAll(".modal-backdrop").forEach((bd) => bd.addEventListener("click", (e) => { if (e.target === bd) bd.hidden = true; }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !watching()) document.querySelectorAll(".modal-backdrop").forEach((bd) => (bd.hidden = true)); });

  // teacher reset
  $("resetPin").addEventListener("keydown", (e) => { if (e.key === "Enter") $("resetBtn").click(); });
  // teacher reset: from the page footer, or (on a phone or iPad) right from the "Stay on your exam" box
  $("resetBtn").addEventListener("click", () => { const code = $("resetPin").value.trim(); $("resetPin").value = ""; teacherReset(code, $("resetMsg")); });
  if ($("leaveResetBtn")) {
    $("leaveResetPin").addEventListener("keydown", (e) => { if (e.key === "Enter") $("leaveResetBtn").click(); });
    $("leaveResetBtn").addEventListener("click", async () => {
      const code = $("leaveResetPin").value.trim(); $("leaveResetPin").value = "";
      if (await teacherReset(code, $("leaveResetMsg"))) { away = false; $("leaveOverlay").hidden = true; $("leaveReset").open = false; $("leaveResetMsg").textContent = ""; }
    });
  }
  async function teacherReset(code, m) {
    if (!(await codeOK(code, "qls-reset:", CFG.resetPinHash))) { m.textContent = "That code isn't right."; return false; }
    if (!confirm("Erase this student's exam on this device? This can't be undone.")) return false;
    try {
      const locks = JSON.parse(localStorage.getItem(LOCKS) || "{}"); delete locks[S.seed]; localStorage.setItem(LOCKS, JSON.stringify(locks));
      const log = JSON.parse(localStorage.getItem(CHECKLOG) || "{}"); delete log[S.seed]; localStorage.setItem(CHECKLOG, JSON.stringify(log));
      localStorage.removeItem(KEY);
    } catch (e) { /* ignore */ }
    S = fresh(); build(); save();
    // clear the last student's setup so the next one starts clean at step 1
    ["idIn", "customTitle"].forEach((id) => { if ($(id)) $(id).value = ""; });
    if ($("periodIn")) $("periodIn").value = "";
    ["ackLeave", "ackTabs"].forEach((id) => { if ($(id)) $(id).checked = false; });
    tabsOK = false;
    render(); showWiz(0); renderDevNote();
    $("resetPin").value = ""; m.textContent = "Erased. A new version of the exam is ready.";
    window.scrollTo({ top: 0 });
    // reload so every setup question (subscriptions, eating out, events, more wants...) is cleared and unlocked
    try { sessionStorage.setItem("qls-reset-done", "1"); } catch (e) { /* ignore */ }
    setTimeout(() => location.reload(), 300);
    return true;
  }

  // ---------- multimillionaire planner (Day 1, above the budget) ----------
  // a simple version of the calculator at the end of Day 1, so students know how much to try to invest before budgeting
  const pcPlan = () => { let st = 22; try { st = window.EXAM_FINANCE(careerOf()).startAge || 22; } catch (e) { /* no career yet */ }
    return Object.assign({ age: st, retire: retireAge(), rate: Math.round(styleRate() * 10000) / 100, monthly: null }, S.pc || {}); };
  const pcNeed = (p) => { const i = p.rate / 1200, k = 12 * Math.max(1, p.retire - p.age); return i ? 2e6 / ((Math.pow(1 + i, k) - 1) / i) : 2e6 / k; };
  // the return in the calculator starts at the student's investment style; if they change it, remind them it's an estimate
  const pcRateNote = (p) => { const st = styleOf(), r0 = Math.round(styleRate() * 10000) / 100; if (!st || Math.abs((p.rate || 0) - r0) < 0.005) return "";
    return `<p class="msg bud-lowsave">📌 <strong>Remember: ${p.rate}% is only an estimate.</strong> The calculator started at <strong>${r0}% a year</strong>, the expected growth for the plan you chose (${esc(st.expert || "")}: ${esc(st.name || st.key)}). Real returns change every year: some years are up a lot, some are down. The rest of the exam uses ${r0}%. <button class="btn small-btn" type="button" data-pcreset="1">↺ Go back to ${r0}%</button></p>`; };
  // the same calculator on the start page, right after the retirement age and investment style
  function setupCalcHTML() {
    if (!styleOf() || !careerOf()) return "";
    const p = pcPlan(), need = Math.ceil(pcNeed(p)), mo = p.monthly == null ? need : p.monthly;
    return `<h3>🚀 Your multimillionaire calculator</h3>
      <p>Mr. Stern and your teacher want you to be a <strong>multimillionaire</strong> on Retirement Day. With your retirement age and investment style, here's how much you'd need to invest each month. Play with the numbers.</p>
      <div class="fut-inputs">
        <label>Invest each month ($)<input class="pc-in" data-k="monthly" type="number" min="0" step="25" value="${Math.round(mo)}"></label>
        <label>Starting at age<input class="pc-in" data-k="age" type="number" min="16" max="66" step="1" value="${p.age}"></label>
        <label>Retiring at age<input class="pc-in" data-k="retire" type="number" min="50" max="75" step="1" value="${p.retire}"></label>
        <label>Average yearly return (%)<input class="pc-in" data-k="rate" type="number" min="0" max="15" step="0.5" value="${p.rate}"></label>
      </div><div class="pc-out" id="pcOut-setup">${setupCalcOut()}</div>`;
  }
  function setupCalcOut() {
    const p = pcPlan(), need = Math.ceil(pcNeed(p)), mo = p.monthly == null ? need : p.monthly, yrs = Math.max(1, p.retire - p.age), total = fv(mo, p.rate, yrs), m0 = (x) => money0(Math.round(x));
    return `<div class="fut-result">
        <div class="tile mine"><span class="label">At age ${p.retire} you'd have</span><span class="amt">${m0(total)}</span><p>${total >= 2e6 ? "🎉 Multimillionaire!" : total >= 1e6 ? "Millionaire! Keep going…" : "Keep building…"}</p></div>
        <div class="tile"><span class="label">To reach $2 million</span><span class="amt">${m0(need)} a month</span><p>starting at age ${p.age} and earning ${p.rate}% a year</p></div>
      </div>${pcRateNote(p)}<p class="muted small">You'll see this again before you build your budget, so you can plan how much to put in savings &amp; investing. It doesn't count your employer's 401(k) match or raises.</p>`;
  }
  function renderSetupCalc() { const el = $("setupCalc"); if (el && PAGE_DAY === 1) el.innerHTML = setupCalcHTML(); }
  function preCalcHTML(q) {
    const p = pcPlan(), need = Math.ceil(pcNeed(p)), mo = p.monthly == null ? need : p.monthly;
    return `<h3>🚀 Before you budget: how much should you invest?</h3>
      <p>Mr. Stern and your teacher want you to be a <strong>multimillionaire</strong> on Retirement Day. Play with the numbers to see how much to put in your <strong>📈 Savings &amp; investing</strong> line.</p>
      <div class="fut-inputs">
        <label>Invest each month ($)<input class="pc-in" data-k="monthly" type="number" min="0" step="25" value="${Math.round(mo)}"></label>
        <label>Starting at age<input class="pc-in" data-k="age" type="number" min="16" max="66" step="1" value="${p.age}"></label>
        <label>Retiring at age<input class="pc-in" data-k="retire" type="number" min="50" max="75" step="1" value="${p.retire}"></label>
        <label>Average yearly return (%)<input class="pc-in" data-k="rate" type="number" min="0" max="15" step="0.5" value="${p.rate}"></label>
      </div><div class="pc-out" id="pcOut-${q.id}">${preCalcOut(q)}</div>`;
  }
  function preCalcOut(q) {
    const p = pcPlan(), need = Math.ceil(pcNeed(p)), mo = p.monthly == null ? need : p.monthly, yrs = Math.max(1, p.retire - p.age);
    const total = fv(mo, p.rate, yrs), save = parseNum(((S.answers || {})[q.id] || {}).save), have = isNaN(save) ? 0 : save, m0 = (x) => money0(Math.round(x));
    let msg;
    if (!(have > 0)) msg = `<p>👉 Try to put about <strong>${m0(need)} a month</strong> in your Savings &amp; investing line below.</p>`;
    else if (have >= need) msg = `<p class="ok-line">✅ Your budget invests <strong>${m0(have)} a month</strong>. That's enough to reach $2 million by age ${p.retire}.</p>`;
    else msg = `<p class="warn-line">⚠️ Your budget invests <strong>${m0(have)} a month</strong>, ${m0(need - have)} short of ${m0(need)}. <strong>If you can't save that much now</strong>, try cutting back on your wants (eating out, subscriptions, shopping, entertainment). Or realize you'll have to invest more in the future, as your pay goes up.</p>`;
    return `<div class="fut-result">
        <div class="tile mine"><span class="label">At age ${p.retire} you'd have</span><span class="amt">${m0(total)}</span><p>${total >= 2e6 ? "🎉 Multimillionaire!" : total >= 1e6 ? "Millionaire! Keep going…" : "Keep building…"}</p></div>
        <div class="tile"><span class="label">To reach $2 million</span><span class="amt">${m0(need)} a month</span><p>starting at age ${p.age} and earning ${p.rate}% a year</p></div>
      </div>${pcRateNote(p)}${msg}<p class="muted small">This planner is simple. It doesn't count your employer's 401(k) match, raises, or the life choices you'll make later; the Retirement Day estimate at the top counts all of those.</p>`;
  }
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!S || S.locked || !t.classList) return;
    if (t.classList.contains("pc-in")) { const v = Number(t.value); S.pc = Object.assign({}, S.pc || {}, { [t.dataset.k]: isNaN(v) ? null : v }); save(); }
    else if (!t.classList.contains("bud-in")) return;
    document.querySelectorAll('[id^="pcOut-"]').forEach((el) => { if (el.id === "pcOut-setup") { el.innerHTML = setupCalcOut(); return; } const q = Q.find((x) => x.id === el.id.slice(6)); if (q) el.innerHTML = preCalcOut(q); });
    // the monthly amount follows "what you need for $2 million" until the student types their own
    { const p = pcPlan(); if (p.monthly == null) document.querySelectorAll('.pc-in[data-k="monthly"]').forEach((i) => { if (i !== document.activeElement) i.value = String(Math.ceil(pcNeed(p))); }); }
  });
  // back to the investment style's rate
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-pcreset]"); if (!b || !S) return;
    S.pc = Object.assign({}, S.pc || {}); delete S.pc.rate; save();
    document.querySelectorAll('.pc-in[data-k="rate"]').forEach((i) => { i.value = String(Math.round(styleRate() * 10000) / 100); });
    document.querySelectorAll('[id^="pcOut-"]').forEach((el) => { if (el.id === "pcOut-setup") { el.innerHTML = setupCalcOut(); return; } const q = Q.find((x) => x.id === el.id.slice(6)); if (q) el.innerHTML = preCalcOut(q); });
    // the monthly amount follows "what you need for $2 million" until the student types their own
    { const p = pcPlan(); if (p.monthly == null) document.querySelectorAll('.pc-in[data-k="monthly"]').forEach((i) => { if (i !== document.activeElement) i.value = String(Math.ceil(pcNeed(p))); }); }
  });

  // ---------- multimillionaire calculator (after submitting) ----------
  function fv(P, rPct, years) { const i = rPct / 100 / 12, k = 12 * years; return i ? P * ((Math.pow(1 + i, k) - 1) / i) : P * k; }
  function renderFuture() {
    const f = futPlan();
    const wrap = $("futureWrap");
    if (!wrap.dataset.ready) {
      wrap.innerHTML = `<h3>🚀 Your multimillionaire plan</h3>
        <p>Mr. Stern and your teacher want you to become a <strong>multimillionaire</strong> when you retire. Play with the numbers to see how you can get there. Remember Warren Buffett's advice: start early, keep fees low with an index fund, and be patient.</p>
        <div class="fut-inputs">
          <label>Invested each year, with any employer match ($)<input id="futYearly" type="number" min="0" step="100"><span class="small" id="futPerMonth"></span></label>
          <label>Starting at age<input id="futAge" type="number" min="16" max="66" step="1"></label>
          <label>Retiring at age<input id="futRetire" type="number" min="50" max="75" step="1"></label>
          <label>Average yearly return (%)<input id="futRate" type="number" min="0" max="15" step="0.5"></label>
        </div>
        <div id="futOut"></div>`;
      wrap.dataset.ready = "1";
      $("futYearly").value = f.yearly; $("futAge").value = f.age; $("futRetire").value = f.retire; $("futRate").value = f.rate;
      wrap.addEventListener("input", () => {
        const retire = Math.min(75, Math.max(50, +$("futRetire").value || retireAge()));
        const yearly = Math.max(0, +$("futYearly").value || 0);
        S.fut = { yearly, monthly: yearly / 12, age: Math.min(retire - 1, Math.max(16, +$("futAge").value || 22)), retire, rate: Math.max(0, Math.min(15, +$("futRate").value || 0)) };
        save(); drawFuture();
      });
    }
    drawFuture();
  }
  // the plan on the Retirement Day page: how much the student invests each year (shown per month too)
  function futPlan() {
    const fq = Q.find((q) => q.finale), base = fq ? { monthly: Math.round(fq.finale.M), age: fq.finale.free } : { monthly: 500, age: 22 };
    const f = Object.assign({ monthly: base.monthly, age: base.age, rate: Math.round(styleRate() * 10000) / 100, retire: retireAge() }, S.fut || {});
    if (f.yearly == null) f.yearly = Math.round(f.monthly * 12);
    f.monthly = f.yearly / 12;
    return f;
  }
  function drawFuture() {
    const f = futPlan();
    if ($("futPerMonth")) $("futPerMonth").innerHTML = `That's <strong>${money(f.monthly)}</strong> a month.`;
    const years = Math.max(1, f.retire - f.age);
    const total = fv(f.monthly, f.rate, years), put = f.monthly * 12 * years;
    const i = f.rate / 1200, k = 12 * years;
    const need = i ? 2e6 / ((Math.pow(1 + i, k) - 1) / i) : 2e6 / k;
    const waitTen = years > 10 ? fv(f.monthly, f.rate, years - 10) : 0;
    // chart
    const W = 640, H = 220, padL = 70, padB = 26, padT = 10;
    const pts = [], putPts = [];
    for (let y = 0; y <= years; y++) { pts.push(fv(f.monthly, f.rate, y)); putPts.push(f.monthly * 12 * y); }
    const maxV = Math.max(2.2e6, total) * 1.05;
    const X = (y) => padL + (y / Math.max(1, years)) * (W - padL - 10);
    const Y = (v) => padT + (1 - v / maxV) * (H - padT - padB);
    const line = (arr) => arr.map((v, y) => `${y ? "L" : "M"}${X(y).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const ticks = [0, 1e6, 2e6, 3e6, 4e6, 5e6, 6e6, 8e6, 10e6].filter((v) => v <= maxV);
    const ageTicks = []; for (let a = Math.ceil(f.age / 10) * 10; a <= f.retire; a += 10) ageTicks.push(a);
    const svg = `<svg class="fut-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="401k balance by age">
      ${ticks.map((v) => `<line class="grid" x1="${padL}" x2="${W - 10}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${padL - 8}" y="${Y(v) + 4}" text-anchor="end">${v ? "$" + v / 1e6 + "M" : "$0"}</text>`).join("")}
      <line class="goal" x1="${padL}" x2="${W - 10}" y1="${Y(2e6)}" y2="${Y(2e6)}"/><text class="goal-t" x="${W - 12}" y="${Y(2e6) - 5}" text-anchor="end">Multimillionaire: $2M</text>
      ${ageTicks.map((a) => `<text x="${X(a - f.age)}" y="${H - 6}" text-anchor="middle">age ${a}</text>`).join("")}
      <path class="area" d="${line(pts)}L${X(years)},${Y(0)}L${X(0)},${Y(0)}Z"/>
      <path class="put" d="${line(putPts)}"/><path class="bal" d="${line(pts)}"/></svg>`;
    $("futOut").innerHTML = `<div class="fut-result">
        <div class="tile mine"><span class="label">At age ${f.retire} you'd have</span><span class="amt">${money(Math.round(total)).replace(/\.00$/, "")}</span><p>${total >= 2e6 ? "🎉 Multimillionaire!" : total >= 1e6 ? "Millionaire! Keep going…" : "Keep building!"}</p></div>
        <div class="tile"><span class="label">Money invested (you + match)</span><span class="amt">${money(put).replace(/\.00$/, "")}</span><p>Growth from compounding: ${money(Math.round(Math.max(0, total - put))).replace(/\.00$/, "")}</p></div>
        <div class="tile"><span class="label">Each year to reach $2 million</span><span class="amt">${money(Math.ceil(need) * 12).replace(/\.00$/, "")}</span><p>${money(Math.ceil(need)).replace(/\.00$/, "")} a month, starting at age ${f.age}</p></div>
      </div>
      <p class="legend"><span class="key bal"></span>401k balance <span class="key put"></span>Money invested</p>${svg}
      ${years > 10 ? `<p class="small">⏰ <strong>Why start early?</strong> If you waited 10 years and started at age ${f.age + 10}, the same ${money(f.yearly).replace(/\.00$/, "")} a year (${money(f.monthly)} a month) would grow to only <strong>${money(Math.round(waitTen)).replace(/\.00$/, "")}</strong>.</p>` : ""}`;
  }

  // ---------- go ----------
  function init() {
    try { if (sessionStorage.getItem("qls-reset-done")) { sessionStorage.removeItem("qls-reset-done"); setTimeout(() => { const d = $("resetMsg"); if (d) { d.textContent = "Erased. A new version of the exam is ready."; const t = d.closest("details"); if (t) t.open = true; } }, 0); } } catch (e) { /* ignore */ }
    document.title = CFG.title;
    $("examTitle").textContent = CFG.title;
    $("courseLine").textContent = CFG.course;
    if ($("minutesText")) $("minutesText").textContent = CFG.examMinutes;
    S = load();
    if (PAGE_DAY === 2 && !S) { // first time on the Day 2 page in this browser
      let d1 = null; try { d1 = JSON.parse(localStorage.getItem(KEY1)); } catch (e) { /* ignore */ }
      if (d1 && d1.v === 1 && (d1.day2Ready || d1.day2)) S = d1; // Day 2 already started here before the days were split: keep going
      else if (d1 && d1.v === 1) { S = fresh(); ["sid", "period", "acc"].forEach((k) => { if (d1[k] != null) S[k] = d1[k]; }); } // only the student ID, period and IEP/504 settings carry over
    }
    if (!S || S.v !== 1 || typeof S.seed !== "number") S = fresh();
    S = mergeKnown(S);
    build();
    if ($("qCount")) $("qCount").textContent = Q.length;
    renderCareers();
    if ($("ptsTotal")) $("ptsTotal").textContent = TOTAL();
    if (S.period) $("periodIn").value = S.period;
    if (S.sid) $("idIn").value = S.sid;
    if (S.eatOut != null) $("eatOutIn").value = String(S.eatOut);
    renderEatOut();
    $("eatOutIn").addEventListener("change", (e) => { S.eatOut = e.target.value === "" ? null : Number(e.target.value); save(); renderEatOut(); });
    if (S.drinks != null && $("drinksIn")) $("drinksIn").value = String(S.drinks);
    if ($("drinksIn")) $("drinksIn").addEventListener("change", (e) => { S.drinks = e.target.value === "" ? null : Number(e.target.value); save(); renderEatOut(); });
    // sporting events and concerts a year: their cost, spread over 12 months, is the entertainment & hobbies line minimum
    [["sportsIn", "sports", "sportsNote", "sport", "sporting event"], ["concertsIn", "concerts", "concertsNote", "concert", "concert"]].forEach(([id, key, note, k, word]) => {
      const sel = $(id); if (!sel) return;
      const show = () => { const n = S[key], c = EVT()[k]; $(note).innerHTML = n == null ? "" : n === 0 ? `No ${word}s. That leaves more of your wants money for other fun.` : `🎟️ ${n} ${word}${n === 1 ? "" : "s"} a year at about ${money0(c)} each is <strong>${money0(n * c)} a year</strong>, or about ${money0(Math.round(n * c / 12))} a month. You'll see it in your budget later.`; };
      if (S[key] != null) sel.value = String(S[key]);
      if (S.started) sel.disabled = true;
      sel.addEventListener("change", (e) => { S[key] = e.target.value === "" ? null : Number(e.target.value); save(); show(); renderWants(); });
      show();
    });
    // first car of your own: before it, the budget pays for transit and rideshares (and renters insurance only)
    const renderCarAge = () => {
      const sel = $("carAgeIn"); if (!sel) return;
      const st = carPick().st, top = Math.max(st + 1, Math.min(45, (S.retireAge || 67) - 1)), cur = S.carAge == null ? "" : String(S.carAge);
      const opts = [`<option value="">Choose…</option>`];
      for (let a = st; a <= top; a++) opts.push(`<option value="${a}">${a}${a === st ? " (right when I start working)" : ""}</option>`);
      opts.push(`<option value="never">Never. I'll use public transit and rideshares.</option>`);
      sel.innerHTML = opts.join(""); sel.value = [...sel.options].some((o) => o.value === cur) ? cur : ""; if (sel.value === "" && cur) { S.carAge = null; save(); }
      if (S.started) sel.disabled = true;
      const BR = window.EXAM_BUDGET_RULES || {}, gF = (cityOf().goods || 107.3) / (chiOf().goods || 107.3), r5 = (x) => Math.round(x * K * gF / 5) * 5, f10 = (x) => Math.floor(x * K * gF / 10) * 10; // the same rounding as the budget
      const p = carPlanned(), transit = money0(r5(BR.noCarTransport || 125)), car = money0(f10(BR.transport || 220) + f10(BR.insurance || 130)), noCar = money0(r5(BR.noCarTransport || 125) + r5(BR.renters || 15));
      $("carNote").innerHTML = S.carAge == null ? "" : p.never ? `🚌 You'll get around by public transit and rideshares your whole life: about <strong>${transit} a month</strong> (a 30-day transit pass plus 2 rideshares). No car payments, gas, or car insurance. Your budget will include it.`
        : p.age === st ? `🚗 You'll have a car from your first day of work. Your budget pays for gas, upkeep, and car insurance (about ${car} a month), and later you'll choose new, used, or lease. Car payments come out of what you invest.`
        : `🚌 Until age ${p.age}, you'll get around by public transit and rideshares: about <strong>${transit} a month</strong> (a 30-day transit pass plus 2 rideshares), and you'll need only renters insurance. Your budget will include that (${noCar} a month, instead of about ${car} for a car's gas, upkeep, and insurance). At ${p.age} you'll choose new, used, or lease.`;
    };
    renderCarAge();
    if ($("carAgeIn")) $("carAgeIn").addEventListener("change", (e) => { const v = e.target.value; S.carAge = v === "" ? null : v === "never" ? "never" : Number(v); save(); renderCarAge(); renderWants(); });
    // vacations (before the budget): your own trips are part of the entertainment & hobbies minimum
    const renderVacSetup = () => {
      const ch = S.choices || {}, VC = (window.EXAM_RETIRE || {}).vacation || { stay: 500, us: 1991, intl: 2918 }, st = carPick().st, price = (k) => money0(Math.round(VC[k] * K * Math.pow(1 + RAISE, Math.max(0, st - 18))));
      [["vacStayIn", "stay"], ["vacUSIn", "us"], ["vacIntlIn", "intl"]].forEach(([id, k]) => {
        const sel = $(id); if (!sel) return; const cur = ch[VAC_KEYS[k]];
        sel.innerHTML = `<option value="">Choose…</option>` + VAC_FREQ.map(([y, t]) => `<option value="${y}">${t}</option>`).join("");
        sel.value = cur == null || !S.vacSetup ? "" : String(cur); if (S.started) sel.disabled = true;
        const lab = sel.closest("label"); if (lab && !lab.dataset.priced) { lab.firstChild.nodeValue = lab.firstChild.nodeValue.trimEnd() + ` (about ${price(k)} per person) `; lab.dataset.priced = "1"; }
      });
      const done = S.vacSetup && ["vacStay", "vacUS", "vacIntl"].every((k) => ch[k] != null), v = vacMin();
      if ($("vacNote")) $("vacNote").innerHTML = !done ? "" : v ? `🏖️ Your trips cost about <strong>${money0(v)} a month</strong> spread over the year, so your entertainment &amp; hobbies line must include it. If you marry or have kids, their trips cost more; your wants pay for part of that and the rest comes out of what you invest.` : "No vacations. That leaves more of your wants money for other fun.";
    };
    renderVacSetup();
    wiz4Hook = () => { renderCarAge(); renderVacSetup(); renderSetupCalc(); };
    [["vacStayIn", "vacStay"], ["vacUSIn", "vacUS"], ["vacIntlIn", "vacIntl"]].forEach(([id, key]) => { if ($(id)) $(id).addEventListener("change", (e) => { const v = e.target.value; S.choices = Object.assign({}, S.choices || {}); if (v === "") delete S.choices[key]; else S.choices[key] = Number(v); S.vacSetup = true; save(); renderVacSetup(); renderWants(); }); });
    // more wants: each answer adds to a budget line minimum (see mwParts)
    const mwNote = () => { if (!$("mwNote")) return; const p = mwParts(), t = p.reduce((s, x) => s + x[2], 0); $("mwNote").innerHTML = MW_KEYS.some((k) => mw(k) == null) ? "" : t ? `These add about <strong>${money0(t)} a month</strong>: ${p.map((x) => `${x[1]} ${money0(x[2])}`).join(", ")}. You'll see them in your budget later.` : "None of these: $0 a month. That leaves more of your money for other things."; };
    const MW_IDS = { pet: "mwPet", delivery: "mwDelivery", rides: "mwRides", games: "mwGames", shop: "mwShop", care: "mwCare", phone: "mwPhone", out: "mwOut", dates: "mwDates" };
    MW_KEYS.forEach((k) => {
      const sel = $(MW_IDS[k]); if (!sel) return;
      if (mw(k) != null) sel.value = String(mw(k));
      if (S.started) sel.disabled = true;
      sel.addEventListener("change", (e) => { const v = e.target.value; S.mw = Object.assign({}, S.mw || {}); S.mw[k] = v === "" ? null : (k === "pet" || k === "phone" ? v : Number(v)); save(); mwNote(); renderWants(); });
    });
    mwNote();
    // subscriptions picker: each one checked adds its price to the subscriptions line minimum in the budget
    if ($("subsGrid")) {
      $("subsGrid").innerHTML = (window.EXAM_SUBS || []).map((x) => `<label class="subs-pick"><input type="checkbox" value="${x.id}"${((S.subs || []).includes(x.id)) ? " checked" : ""}${S.started ? " disabled" : ""}> ${esc(x.name)} <span class="muted">${money(x.price)}/month</span></label>`).join("");
      const subsNote = () => { const sm = subsMin(); $("subsNote").textContent = sm ? `That's ${money(sm)} a month, about ${money0(sm * 12)} a year. Your budget's subscriptions line has to cover it.` : "No subscriptions: $0 a month."; };
      $("subsGrid").addEventListener("change", () => { S.subs = [...$("subsGrid").querySelectorAll("input:checked")].map((i) => i.value); save(); subsNote(); renderWants(); });
      subsNote();
    }
    renderStyle();
    $("idIn").addEventListener("input", (e) => { const v = e.target.value.replace(/\D/g, ""); if (v !== e.target.value) e.target.value = v; });
    save();
    render();
    setInterval(tick, 1000);
    document.querySelectorAll(".leavePts").forEach((el) => (el.textContent = ptsTxt(PAGE_DAY === 1 ? penaltyEachRaw() : penaltyEach()))); // the Day 1 page states the Day 2 rules
    document.querySelectorAll(".leaveMax").forEach((el) => (el.textContent = ptsTxt(CFG.maxLeavePenalty || 0)));
    document.querySelectorAll(".escPts").forEach((el) => (el.textContent = ptsTxt(PAGE_DAY === 1 ? escEachRaw() : escEach())));
    document.querySelectorAll(".leave-rule").forEach((el) => (el.hidden = !CFG.leavePenalty));
    { const l = S.leaves && S.leaves[S.leaves.length - 1]; if (l && !l.back) { l.back = Date.now(); save(); } }
    renderLeaveNote();
    applyAcc();
    if ($("twoDayRule")) $("twoDayRule").hidden = !TWO_DAYS;
    // phones and iPads can't lock the exam in full screen, and a screen lock or a notification counts as leaving
    const mobile = onMobile();
    if (mobile && PAGE_DAY !== 1 && $("wizProgress") && !S.locked) { $("wizProgress").insertAdjacentHTML("beforebegin", `<div class="msg" id="mobileNote"></div>`); renderDevNote(); }
    if (onlineNow() && watching()) wentOnline();
    // keep a copy of the exam on this device so it reloads in airplane mode (the newest version is used whenever online)
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
    if (PAGE_DAY === 2 && $("twoDayRule")) $("twoDayRule").innerHTML = $("twoDayRule").innerHTML.replace("Day 1 (this page)", "Day 1").replace("📅 Day 2 is the graded questions, on a separate page your teacher gives you next class.", "📅 Day 2 (this page) is the graded questions.");
    if (day2Gate()) { if ($("noDay1Note")) $("noDay1Note").remove(); $("wizProgress").insertAdjacentHTML("beforebegin", `<div class="msg ok" id="day2Note"><strong>📅 Welcome back for Day 2: Graded questions.</strong> Your Day 1 work is here. Read the rules, then your teacher can set up IEP/504 accommodations, then start.</div>`); showWiz(1); }
    if (!S.started) showWiz(0); // number the setup steps from the start (Day 1: 3 steps, Day 2: 3 steps)
    // formula sheet numbers that change by law (payroll tax, standard deduction) come from data.js
    { const PR = window.EXAM_PAYROLL || {}, T = window.EXAM_TAX || {}, V = { ss: PR.ss, medicare: PR.medicare, fica: PR.total, ficaDec: PR.dec, std: T.STD ? "$" + T.STD.toLocaleString("en-US") : null, taxYear: T.year };
      document.querySelectorAll("[data-rate]").forEach((el) => { const v = V[el.dataset.rate]; if (v != null) el.textContent = v; }); }
    sendResults(); // results that didn't go through last time (offline)
    if (PAGE_DAY) document.title = PAGE_DAY === 2 ? "QLS Final Exam · Day 2" : `${CFG.title} · Day ${PAGE_DAY}`;
    if (PAGE_DAY === 2 && !S.started && $("wizProgress")) { // no Day 1 on this computer: set up here, then go straight to the Day 2 questions
      $("wizProgress").insertAdjacentHTML("beforebegin", `<div class="msg ok" id="noDay1Note"><strong>📅 Day 2: Graded questions.</strong> Day 2 works on any computer, even one you didn't use on Day 1. Go through the setup steps below, then you'll go straight to the Day 2 questions. Your Day 1 grade comes from the Day 1 PDF you submitted in Canvas.</div>`);
    }
    if (PAGE_DAY === 2 && S.started && !S.locked && !day2Gate() && STEPS.length && !STEPS.some((x) => x.id === S.stepAt)) { S.day2 = S.day2 || Date.now(); S.stepAt = STEPS.some((x) => x.id === S.day2At) ? S.day2At : STEPS[0].id; save(); render(); }
    if (PAGE_DAY === 1 && S.started && !S.locked && S.day2 && S.stepAt !== "day1") { S.day2At = S.stepAt; S.stepAt = "day1"; save(); render(); } // keep the Day 2 spot
    if (S.onBreak && !S.locked) $("breakOverlay").hidden = false;
    // came back to an exam in progress (reload): ask for full screen again before continuing
    if (S.freeRefresh && !(watching() && needFS())) { delete S.freeRefresh; save(); } // teacher refresh is done
    if (watching() && needFS() && !inFS()) showLeave(false);
  }
  init();
})();

// on-page zoom: − / + buttons (browser zoom and pinch-zoom also work)
(function () {
  const KEY = "qls-zoom", MIN = 0.7, MAX = 2, STEP = 0.1;
  let z = 1;
  try { z = Math.min(MAX, Math.max(MIN, parseFloat(localStorage.getItem(KEY)) || 1)); } catch (e) {}
  const box = document.createElement("div");
  box.className = "zoom-ctl no-print";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Zoom");
  box.innerHTML = '<button type="button" data-z="-1" aria-label="Zoom out" title="Zoom out">−</button><button type="button" data-z="0" class="zoom-pct" title="Reset zoom to 100%">100%</button><button type="button" data-z="1" aria-label="Zoom in" title="Zoom in">+</button>';
  document.body.appendChild(box);
  const pct = box.querySelector(".zoom-pct");
  const apply = () => {
    document.documentElement.style.setProperty("--page-zoom", z);
    document.body.classList.toggle("zoomed", z !== 1);
    pct.textContent = Math.round(z * 100) + "%";
    box.querySelector('[data-z="-1"]').disabled = z <= MIN + 0.001;
    box.querySelector('[data-z="1"]').disabled = z >= MAX - 0.001;
    try { localStorage.setItem(KEY, z); } catch (e) {}
  };
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-z]");
    if (!b) return;
    const d = +b.dataset.z;
    z = d === 0 ? 1 : Math.round(Math.min(MAX, Math.max(MIN, z + d * STEP)) * 10) / 10;
    apply();
  });
  apply();
})();
