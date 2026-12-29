/* =====================================================================
   THE MULTIMILLIONAIRE JOURNEY — Transitional Math QLS Final Exam
   ---------------------------------------------------------------------
   7 chapters of a student's financial life, age 18 → the retirement age they choose (55–71).
   20 multiple choice questions (2 points each)  = 40 points
   12 calculation questions      (5 points each)  = 60 points
    1 budget plan with student loans             =  5 points
   Total                                          = 105 points
   + 1 point for each life choice the student locks in (24 or 25 cards)

   Multiple choice: the FIRST choice listed is always the correct one.
   The site shuffles the choices for every student.

   Calculation questions make new numbers for every student. gen(R) gets:
     R.pick([..]) R.int(lo, hi) R.step(lo, hi, step) R.money(x) R.fmt(x, d)
     R.job   the career the student picked, like "electrician apprentice" (R.aJob = "an electrician apprentice")
     R.wage  that career's starting hourly pay
     R.retireAge  the retirement age the student chose (55–71)
     R.fin   { debt, rate, payment, salary, takeHome, pathLabel } once fully trained
   and returns { prompt, answer, unit, decimals, tol, work: [...], diag(v) }.
   In chapter stories, {job} and {aJob} are replaced by the student's starting job,
   and {goal} by ", on your way to becoming a teacher" when they start as something else.
   ===================================================================== */

// Training paths: typical student debt when you finish, and the federal loan rate.
// Sources (Dec 2026): College Board / U.S. News (bachelor's ≈ $29,500), Minnesota OHE (associate ≈ $15,000),
// AAMC class of 2025 (medical median $215,000), ABA/NerdWallet (law ≈ $130,000), ADEA class of 2025
// (dental $297,800), AVMA 2025 (vet ≈ $212,500), pharmacy ≈ $171,000, master's ≈ $82,000,
// other doctoral degrees ≈ $125,300 (Education Data Initiative, average debt of PhD holders).
// Federal rates for 2026-27: undergraduate 6.52%, graduate 8.07%. Standard plan = 10 years.
// Apprenticeships are usually paid, so their debt is a small estimate for related classes and tools.
window.EXAM_PATHS = {
  apprentice: { label: "a paid apprenticeship plus a few community college classes", debt: 5000, rate: 6.52, startAge: 22 },
  somecc:     { label: "a year of community college classes", debt: 5000, rate: 6.52, startAge: 19 },
  cert:       { label: "a certificate program", debt: 15000, rate: 6.52, startAge: 20 },
  assoc:      { label: "an associate degree (2 years of community college)", debt: 15000, rate: 6.52, startAge: 20 },
  bach:       { label: "a bachelor's degree (community college, then a university)", debt: 29500, rate: 6.52, startAge: 22 },
  master:     { label: "a bachelor's degree plus a master's degree", debt: 82000, rate: 8.07, startAge: 24 },
  law:        { label: "a bachelor's degree plus 3 years of law school", debt: 130000, rate: 8.07, startAge: 25 },
  pharm:      { label: "pharmacy school", debt: 171000, rate: 8.07, startAge: 26 },
  vet:        { label: "a bachelor's degree plus 4 years of veterinary school", debt: 212500, rate: 8.07, startAge: 26 },
  med:        { label: "a bachelor's degree, 4 years of medical school, and residency", debt: 215000, rate: 8.07, startAge: 29 },
  dent:       { label: "a bachelor's degree plus 4 years of dental school", debt: 297800, rate: 8.07, startAge: 26 },
  doct:       { label: "a bachelor's degree plus a doctoral degree", debt: 125300, rate: 8.07, startAge: 27 },
};

// Going back to school mid-career (the "Go back to school?" life choice). Tuition is in today's dollars and is paid
// as you go, out of what you'd otherwise invest, spread over the years in school. "mult" = your pay afterward compared
// with before.
//   Teachers: Chicago Teachers Union 2026-27 schedule (228-day, step 1): Lane 1 (bachelor's) $118,638, Lane 2 (master's)
//   $123,917, Lane 4 (master's + 30 credits) $129,195. Master of Education ≈ $44,640 (Education Data Initiative);
//   30 more graduate credits ≈ $18,000 (about $600 a credit at a public university).
//   Nurses: registered nurse → nurse practitioner (MSN). BLS OOH median pay: RN $97,550, NP $132,300. Public MSN-NP
//   programs cost about $28,000–$37,000 in tuition and fees; we use $35,000.
//   IT help desk: finish a bachelor's (2 more years at public in-state tuition, $11,950 a year, College Board 2025-26,
//   plus fees and books ≈ $30,000) and move up to network and computer systems administrator. BLS OOH median pay:
//   computer user support specialists $61,860, network and computer systems administrators $99,130.
window.EXAM_DEGREES = {
  teach: { at: 3, what: "a master's degree",
    options: [
      { key: "no", label: "Stay in the bachelor's lane.", phases: [], invest: 0,
        note: "No tuition, but you stay on the lowest pay lane for your whole career." },
      { key: "ma", label: "Get a master's degree (Lane 2) and invest the raise.", phases: [{ from: 0, to: 2, cost: 44640, mult: 123917 / 118638 }], invest: 1,
        note: "Tuition comes out of your investing for 2 years. After that you earn about 4.5% more every year. With a small raise, an expensive degree takes many years to pay for itself." },
      { key: "maspend", label: "Get a master's degree (Lane 2) and spend the raise.", phases: [{ from: 0, to: 2, cost: 44640, mult: 123917 / 118638 }], invest: 0,
        note: "Lifestyle creep: you paid the tuition, but none of the raise goes to your future." },
      { key: "ma30", label: "Get a master's, then a second master's or 30 more credits (Lane 4), and invest the raises.", phases: [{ from: 0, to: 2, cost: 44640, mult: 123917 / 118638 }, { from: 2, to: 5, cost: 18000, mult: 129195 / 118638 }], invest: 1,
        note: "More tuition, but you end up about 9% higher on the pay schedule for the rest of your career." },
    ] },
  nurse: { at: 3, what: "a master's degree to become a nurse practitioner",
    options: [
      { key: "no", label: "Stay a registered nurse.", phases: [], invest: 0, note: "No tuition and no extra classes on top of your shifts." },
      { key: "np", label: "Become a nurse practitioner and invest the raise.", phases: [{ from: 0, to: 3, cost: 35000, mult: 132300 / 97550 }], invest: 1,
        note: "Three years of classes while you work, then about 36% more pay for the rest of your career." },
      { key: "nphalf", label: "Become a nurse practitioner and invest half the raise.", phases: [{ from: 0, to: 3, cost: 35000, mult: 132300 / 97550 }], invest: 0.5,
        note: "A balance: a nicer life now and more money later." },
      { key: "npspend", label: "Become a nurse practitioner and spend the raise.", phases: [{ from: 0, to: 3, cost: 35000, mult: 132300 / 97550 }], invest: 0,
        note: "Lifestyle creep: you paid the tuition, but none of the raise goes to your future." },
    ] },
  it: { at: 2, what: "a bachelor's degree in IT",
    options: [
      { key: "no", label: "Stay on the help desk.", phases: [], invest: 0, note: "No tuition, but your pay grows only with experience." },
      { key: "ba", label: "Finish a bachelor's, move up to systems administrator, and invest the raise.", phases: [{ from: 0, to: 3, cost: 30000, mult: 99130 / 61860 }], invest: 1,
        note: "Three years of classes while you work, then about 60% more pay." },
      { key: "bahalf", label: "Finish a bachelor's, move up, and invest half the raise.", phases: [{ from: 0, to: 3, cost: 30000, mult: 99130 / 61860 }], invest: 0.5,
        note: "A balance: a nicer life now and more money later." },
      { key: "baspend", label: "Finish a bachelor's, move up, and spend the raise.", phases: [{ from: 0, to: 3, cost: 30000, mult: 99130 / 61860 }], invest: 0,
        note: "Lifestyle creep: you paid the tuition, but none of the raise goes to your future." },
    ] },
};
// Medical residency (doctors): 3 years after medical school, before your first doctor paycheck. Average resident pay,
// AAMC Survey of Resident/Fellow Stipends and Benefits 2025: year 1 $68,166, year 2 $70,499, year 3 $73,301.
window.EXAM_RESIDENCY = { years: 3, pay: [68166, 70499, 73301] };

// Careers students choose at the start.
//   wage   = starting hourly pay at 18 (used in Chapter 1)
//   path   = training path (above), which sets the student debt
//   salary = estimated yearly pay once fully trained (classroom estimate, used in the budget)
//   startAs (optional) = the job they start with at 18 while working toward the career
window.EXAM_CAREERS = [
  { id: "elec", emoji: "⚡", title: "Electrician apprentice", wage: 20.0, path: "apprentice", salary: 70000, oohName: "Electricians" },
  { id: "carp", emoji: "🪚", title: "Carpenter", startAs: "carpenter apprentice", wage: 21.0, path: "apprentice", salary: 65000, oohName: "Carpenters" },
  { id: "hvac", emoji: "🔧", title: "HVAC technician trainee", wage: 19.75, path: "cert", salary: 58000, oohName: "Heating, air conditioning, and refrigeration mechanics and installers" },
  { id: "police", emoji: "🚓", title: "Police officer", startAs: "community service officer", wage: 19.5, path: "assoc", salary: 65000, oohName: "Police and sheriff's patrol officers" },
  { id: "teach", emoji: "🍎", title: "Teacher", startAs: "classroom aide", wage: 17.5, path: "bach", salary: 50000, oohName: "Secondary school teachers, except special and career/technical education" },
  { id: "med", emoji: "🩺", title: "Medical assistant", wage: 18.5, path: "cert", salary: 42000, oohName: "Medical assistants" },
  { id: "it", emoji: "💻", title: "IT help desk technician", wage: 19.25, path: "assoc", salary: 52000, oohName: "Computer user support specialists" },
  { id: "cosmo", emoji: "💇", title: "Cosmetologist", wage: 17.0, path: "cert", salary: 38000, oohName: "Hairdressers, hairstylists, and cosmetologists" },
  { id: "biz", emoji: "🛍️", title: "Retail assistant manager", wage: 18.0, path: "somecc", salary: 45000, oohName: "First-line supervisors of retail sales workers" },
];
// "My own career": students type a career and the site estimates their starting job, pay,
// training path, and salary from the first rule whose keywords match. Classroom estimates
// for the Chicago area — edit them any time. (Illinois minimum wage is $15.)
window.EXAM_PAY_GUESS = [
  { match: /hygien/i, startAs: "dental office assistant", wage: 17.5, path: "assoc", salary: 80000 },
  { match: /pharm(acy)? tech/i, startAs: "pharmacy technician trainee", wage: 17.0, path: "cert", salary: 40000 },
  { match: /nurs/i, startAs: "certified nursing assistant (CNA)", wage: 18.5, path: "assoc", salary: 75000 },
  { match: /doctor|physician|surgeon|pediatric|dermatolog|psychiatr|medic(al|ine)|hospital/i, startAs: "hospital patient care tech", wage: 17.5, path: "med", salary: 250000 },
  { match: /\bdent|orthodont/i, startAs: "dental office assistant", wage: 17.5, path: "dent", salary: 160000 },
  { match: /pharm/i, startAs: "pharmacy technician", wage: 17.5, path: "pharm", salary: 120000 },
  { match: /\bvet|animal|zoo/i, startAs: "veterinary assistant", wage: 16.5, path: "vet", salary: 110000 },
  { match: /physical therap|occupational therap|athletic train|personal train|kinesi/i, startAs: "physical therapy aide", wage: 16.5, path: "master", salary: 75000 },
  { match: /fire ?fight|paramedic|\bemt\b/i, startAs: "EMT", wage: 19.0, path: "assoc", salary: 65000 },
  { match: /police|sheriff|detective|law enforcement|\bcop\b|state trooper|\bfbi\b|\bcia\b/i, startAs: "community service officer", wage: 19.5, path: "assoc", salary: 65000 },
  { match: /lawyer|attorney|judge/i, startAs: "law office assistant", wage: 17.0, path: "law", salary: 85000 },
  { match: /paralegal|legal/i, startAs: "law office assistant", wage: 17.0, path: "assoc", salary: 55000 },
  { match: /teach|educat|professor|daycare|child ?care|preschool/i, startAs: "classroom aide", wage: 17.5, path: "bach", salary: 50000 },
  { match: /coach/i, startAs: "assistant youth coach", wage: 16.0, path: "bach", salary: 48000 },
  { match: /psycholog|therap|counsel|social work/i, startAs: "youth program aide", wage: 16.5, path: "master", salary: 55000 },
  { match: /software|program|developer|coder|coding|computer|cyber|data|\bit\b|tech support|web/i, startAs: "IT support technician", wage: 19.0, path: "bach", salary: 80000 },
  { match: /engineer/i, startAs: "manufacturing technician", wage: 19.0, path: "bach", salary: 75000 },
  { match: /architect|draft/i, startAs: "drafting assistant", wage: 17.5, path: "master", salary: 65000 },
  { match: /account|financ|bank|\binvest(or|ing|ment)|actuar|economi|stock/i, startAs: "bank teller", wage: 17.5, path: "bach", salary: 62000 },
  { match: /real estate|realtor|property/i, startAs: "leasing assistant", wage: 16.5, path: "cert", salary: 50000 },
  { match: /business|entrepreneur|\bceo\b|own (my|a)|manag|market/i, startAs: "retail shift lead", wage: 17.0, path: "bach", salary: 58000 },
  { match: /chef|cook|culinar|bak|restaurant|food/i, startAs: "line cook", wage: 16.5, path: "cert", salary: 42000 },
  { match: /barber|hair|stylist|nail|makeup|esthetic|cosmet|beauty/i, startAs: "salon assistant", wage: 16.0, path: "cert", salary: 38000 },
  { match: /mechanic|\bauto|diesel/i, startAs: "auto technician apprentice", wage: 18.5, path: "cert", salary: 52000 },
  { match: /weld/i, startAs: "welder apprentice", wage: 20.0, path: "apprentice", salary: 55000 },
  { match: /plumb|pipefit|steamfit/i, startAs: "plumber apprentice", wage: 21.0, path: "apprentice", salary: 70000 },
  { match: /electric|lineman|lineworker/i, startAs: "electrician apprentice", wage: 20.0, path: "apprentice", salary: 70000 },
  { match: /hvac|heating|refrigerat/i, startAs: "HVAC technician trainee", wage: 19.75, path: "cert", salary: 58000 },
  { match: /carpent|construct|roof|mason|brick|iron ?work|laborer|operat(ing|or) engineer|crane/i, startAs: "construction apprentice", wage: 21.0, path: "apprentice", salary: 65000 },
  { match: /truck|cdl|driver|delivery|\buber\b|lyft/i, startAs: "delivery driver", wage: 18.0, path: "cert", salary: 55000 },
  { match: /pilot|flight|aviation|airline/i, startAs: "airport ramp agent", wage: 18.0, path: "bach", salary: 70000 },
  { match: /warehouse|logistic|amazon|forklift/i, startAs: "warehouse associate", wage: 18.5, path: "somecc", salary: 45000 },
  { match: /athlete|nba|nfl|wnba|mlb|soccer|basketball|football|baseball|sports?\b/i, startAs: "sports facility staff member", wage: 15.5, path: "bach", salary: 45000 },
  { match: /music|singer|rapper|\bdj\b|artist|actor|actress|influencer|youtub|stream|content|photograph|video|design|tattoo|fashion|model/i, startAs: "part-time creative assistant", wage: 15.5, path: "assoc", salary: 42000 },
  { match: /game|gaming|esport/i, startAs: "game store associate", wage: 15.5, path: "bach", salary: 60000 },
  { match: /retail|sales|store|cashier/i, startAs: "retail sales associate", wage: 16.0, path: "somecc", salary: 42000 },
];
window.EXAM_PAY_FALLBACK = { startAs: "entry-level worker", wage: 16.0, path: "bach", salary: 50000 };
// Career pay doesn't start until a student finishes school. Until then they work a part-time job at the
// Illinois minimum wage ($15.00 an hour since January 1, 2025) or start a side hustle. Paid apprentices earn apprentice pay.
window.EXAM_SCHOOL_JOB = { startAs: "part-time retail worker", wage: 15.0, maxHours: 20 }; // students in school work at most 20 hours a week
// Raises with experience, on top of a cost-of-living raise each year (about inflation).
//   Most careers: BLS median weekly earnings of full-time workers by age, 3rd quarter 2026 ($1,173 ages 25-34,
//   $1,414 ages 35-44, $1,407 ages 45-54; ages 55-64 about 5% below 45-54). Pay "once trained" counts as the
//   25-34 level, so pay climbs about 20% (beyond inflation) over the first 10 years, then levels off.
//   Teachers: the step schedule in the Chicago Teachers Union contract (2026-27, Lane 1, steps 1-25), which
//   raises pay about 46% by step 16 and 66% by step 25, beyond the yearly cost-of-living raise.
window.EXAM_PAY_PATH = {
  years: [[0, 1173], [10, 1414], [20, 1407], [30, 1339]],
  teacherSteps: [82687, 82687, 83839, 85268, 86870, 89451, 92705, 96247, 99908, 103689, 107406, 110990, 114164, 117018, 119615, 120539, 124059, 128728, 131646, 133201, 135414, 136633, 136633, 136633, 137607],
};
// Teachers: first-year pay with a bachelor's degree from each city's public school district contract or salary
// schedule (2026-27 unless noted). Used instead of the city's average-pay adjustment for teaching careers.
window.EXAM_TEACHER_START = {
  "Chicago, IL": { pay: 74612, district: "Chicago Public Schools", note: "CTU contract, Lane 1 Step 1, with the 7% pension pickup" },
  "New York, NY": { pay: 71314, district: "NYC Public Schools", note: "UFT contract, bachelor's, from Sept. 14, 2026" },
  "Los Angeles, CA": { pay: 77000, district: "Los Angeles Unified", note: "UTLA agreement, beginning teacher" },
  "Dallas, TX": { pay: 68000, district: "Dallas ISD", note: "2026-27 starting teacher pay" },
  "Houston, TX": { pay: 70000, district: "Houston ISD", note: "2026-27 starting teacher pay" },
  "Washington, DC": { pay: 63373, district: "DC Public Schools", note: "WTU contract, bachelor's, Step 1" },
  "Philadelphia, PA": { pay: 57444, district: "School District of Philadelphia", note: "PFT contract, bachelor's, Step 1 (2025-26 $55,771 plus the 3% 2026 raise)" },
  "Miami, FL": { pay: 53159, district: "Miami-Dade County Public Schools", note: "UTD contract, includes the 6% referendum supplement" },
  "Atlanta, GA": { pay: 61816, district: "Atlanta Public Schools", note: "T4 bachelor's, Step 1 (2025-26 schedule)" },
  "Boston, MA": { pay: 71501, district: "Boston Public Schools", note: "BTU contract, bachelor's, Step 1" },
  "Phoenix, AZ": { pay: 53530, district: "Phoenix Union High School District", note: "Range 1 (bachelor's), Step A" },
  "Las Vegas, NV": { pay: 57471, district: "Clark County School District", note: "CCEA contract, starting pay" },
  "Indianapolis, IN": { pay: 55600, district: "Indianapolis Public Schools", note: "IEA contract, minimum salary" },
  "St. Louis, MO": { pay: 52232, district: "St. Louis Public Schools", note: "AFT Local 420 contract, starting salary" },
  "Pittsburgh, PA": { pay: 48000, district: "Pittsburgh Public Schools", note: "PFT Local 400 contract, starting salary (about)" },
};

// Money facts for a career once fully trained: debt, monthly loan payment (10-year standard plan),
// and monthly take-home pay after federal, Social Security and Medicare, and state + city income taxes.
// 2026 federal income tax for a single filer: $16,100 standard deduction, then each slice taxed at its bracket's rate.
// The exam's plan grows at the S&P 500's historical average: about 10% a year since 1928 with dividends
// (9.9% compounded 1928–2025, Shiller data). Each expert's portfolio uses real long-run returns (see EXAM_STYLES below).
window.EXAM_GROWTH = 0.10;
window.EXAM_PORTFOLIOS = { orman: 0.0995, buffett: 0.0928, ramsey: 0.0898, edelman: 0.0838 };
// Investment styles, picked on the start page. Expected yearly growth = each part's long-run return × its share − fees.
// Historical long-run returns used in this exam (with dividends/interest, before inflation):
//   U.S. stocks (S&P 500) 10.0% a year since 1928; international stocks (MSCI EAFE) about 8.5% since 1970;
//   short-term government bonds (T-bills) about 3.3% since 1928; other bonds (10-year Treasuries) about 4.5%.
//   Orman 10.0 − 0.05 fee = 9.95%. Buffett 0.9×10 + 0.1×3.3 − 0.05 = 9.28%.
//   Ramsey 0.75×10 + 0.25×8.5 − 0.65 managed-fund fees = 8.98%. Edelman 0.75×10 + 0.25×4.5 − 0.25 = 8.38%.
// No one knows crypto's long-run return (bitcoin is only ~17 years old), so it's treated like stocks here (it swings far more).
// Worst years: 2008 for stock funds (S&P 500 −37%), 2022 for Edelman's mix (stocks −18%, bitcoin −64%, bonds −13%).
// Best years since 1976 (total returns, minus fees): Orman 1995 (S&P 500 +37.6%); Buffett 1995 (0.9×37.6 + 0.1×5.6 T-bills);
//   Ramsey 1985 (0.75×31.7 S&P + 0.25×56.7 EAFE − 0.65); Edelman 2020, counting years regular investors could buy crypto in funds (0.5×18.4 stocks + 0.25×303% bitcoin + 0.25×11.3% 10-yr Treasuries − 0.25).
window.EXAM_STYLES = [
  { key: "orman", expert: "Suze Orman", name: "All stocks, lowest fees", mix: "100% in a low-cost S&P 500 index fund", growth: "the S&P 500's 10% historical average", fee: "0.05%", rate: 0.0995, drop: 37, worstYr: 2008, best: 38, bestYr: 1995,
    note: "The most growth, but all stocks: in a crash you can lose about a third of your money for a while." },
  { key: "buffett", expert: "Warren Buffett", name: "Mostly stocks, a little safety", mix: "90% S&P 500 index fund and 10% short-term government bonds", growth: "stocks 10%, bonds 3.3%", fee: "0.05%", rate: 0.0928, drop: 33, worstYr: 2008, best: 34, bestYr: 1995,
    note: "A little less growth than all stocks, but the bonds soften crashes, which helps many people stay invested." },
  { key: "ramsey", expert: "Dave Ramsey", name: "All stocks, managed funds", mix: "25% each in growth and income, growth, aggressive growth, and international stock mutual funds", growth: "U.S. stocks 10%, international 8.5%", fee: "about 0.65%", rate: 0.0898, drop: 40, worstYr: 2008, best: 37, bestYr: 1985,
    note: "Spread across company sizes and countries, but managed-fund fees take a cut every year." },
  { key: "edelman", expert: "Ric Edelman", name: "Stocks, crypto, and bonds", mix: "50% stocks, 25% crypto, and 25% bonds", growth: "stocks 10%, bonds 4.5%, crypto assumed to grow like stocks (no one knows)", fee: "about 0.25%", rate: 0.0838, drop: 28, worstYr: 2022, best: 88, bestYr: 2020,
    note: "Crypto could grow much faster or crash much harder than stocks (bitcoin fell 64% in 2022). The most unpredictable mix." },
];
window.EXAM_TAX = {
  year: 2026, STD: 16100, ssBase: 184500,
  // Illinois: flat 4.95% after a $2,925 personal exemption (2026, Illinois Comptroller payroll bulletin 1-26).
  // Illinois teachers pay 9% of pay (up to the 2026 Tier 2 cap of $129,192) into TRS instead of Social Security;
  // TRS contributions come out before federal and state income tax (they're left out of federal AGI). They still pay Medicare.
  ilExempt: 2925, trs: { rate: 0.09, cap: 129192 },
  // Chicago police and firefighters (Tier 2, hired 2011 or later) pay into a city pension fund instead of Social Security:
  // police 9% of pay (Policemen's Annuity and Benefit Fund), firefighters 9.125% (Firemen's Annuity and Benefit Fund).
  // Pensionable pay is capped at $141,407.74 from July 1, 2025 (Public Act 104-0065), rising each year by the lesser of
  // 3% or half the rise in prices.
  police: { rate: 0.09, cap: 141408 }, fire: { rate: 0.09125, cap: 141408 },
  BR: [[12400, 10], [50400, 12], [105700, 22], [201775, 24], [256225, 32], [640600, 35], [Infinity, 37]],
  federal(salary) { const ti = Math.max(0, salary - this.STD); let lo = 0, t = 0; for (const [hi, r] of this.BR) { if (ti <= lo) break; t += (Math.min(ti, hi) - lo) * r / 100; lo = hi; } return t; },
  // married filing jointly (IRS Rev. Proc. 2025-32): one return for the household's combined income
  MFJ: { STD: 32200, BR: [[24800, 10], [100800, 12], [211400, 22], [403550, 24], [512450, 32], [768700, 35], [Infinity, 37]] },
  federalMFJ(income) { const ti = Math.max(0, income - this.MFJ.STD); let lo = 0, t = 0; for (const [hi, r] of this.MFJ.BR) { if (ti <= lo) break; t += (Math.min(ti, hi) - lo) * r / 100; lo = hi; } return t; },
};
// Health and dental care (2026). Worker share of employer premiums, per month:
//   KFF 2026 Employer Health Benefits Survey: workers pay $1,672 a year for single coverage and $7,471 for family.
//   Public employers (teachers, police): workers pay 14% of single and 29% of family premiums vs. 22% and 33% in
//   private industry (BLS), so about $88 and $548. Union workers in private industry pay about 20% and 21% (BLS
//   2023), so about $126 and $396. Dental (typical employer plan, worker share): about $20 single, $60 family.
//   Out-of-pocket care (copays, deductibles, prescriptions, dental visits): $1,632 a person in 2024 (CMS) = $136 a month.
//   Premiums grow about 6% a year: the historical average (KFF family premiums $5,791 in 1999 to $26,993 in 2025, 6.1% a year; single 5.7%); out-of-pocket costs about 3.3% a year (CMS projections 2026-2033).
//   Retirement: Fidelity's 2026 estimate is $185,500 for one 65-year-old ($371,000 for a couple), on Medicare.
//   Before 65 (no Medicare yet): the full single premium, $9,804 a year (KFF 2026), plus an individual dental plan
//   (about $40 a month, $480 a year, a typical estimate), plus out-of-pocket costs.
//   Payroll premiums come out before taxes (a Section 125 plan), so they lower taxable pay.
window.EXAM_HEALTH = {
  plans: { private: { single: 139, family: 623 }, public: { single: 88, family: 548 }, union: { single: 126, family: 396 } },
  dental: { single: 20, family: 60 }, oop: 136, fullSingle: 9804, fullDental: 480,
  growth: { premium: 0.06, oop: 0.033 }, retire: { single: 185500, couple: 371000, medicareAge: 65 },
};
// Unions. Yearly raises: contract (union) jobs about 3.5% a year, between union first-year raises before 2020
// (about 3.2%) and in 2025 (5.0%, Bloomberg Law); jobs without a contract about 2.6% (the average salary-structure
// raise employers planned for 2026, Mercer). Union pay vs. all workers in the same field (BLS median weekly
// earnings by union affiliation): construction trades 2024 union $1,492, all $1,017, non-union $974; installation,
// maintenance and repair 2022 union $1,346, all $1,043, non-union $1,007; healthcare support 2024 union $796,
// all $753, non-union $750. Union dues are about 1.5% of pay (an estimate; locals differ).
// Public school teachers can't bargain contracts in Texas or Georgia; Atlanta police can't either.
window.EXAM_UNION = {
  raise: { contract: 0.035, none: 0.026 }, dues: 0.015,
  noTeacherContract: ["TX", "GA"], noPoliceContract: ["GA"],
  groups: {
    construction: { name: "construction trades", union: 1492, all: 1017, non: 974, year: 2024, example: "IBEW, Carpenters, Laborers" },
    repair: { name: "installation, maintenance, and repair", union: 1346, all: 1043, non: 1007, year: 2022, example: "UA pipefitters, SMART sheet metal workers" },
    health: { name: "healthcare support", union: 796, all: 753, non: 750, year: 2024, example: "SEIU healthcare locals" },
  },
  byId: { elec: "construction", carp: "construction", hvac: "repair", med: "health" },
  match: [
    [/electric|carpent|plumb|pipefit|weld|iron ?work|sheet metal|construct|mason|brick|roof|drywall|glazier|concrete|laborer|operating engineer/i, "construction"],
    [/hvac|mechanic|repair|maintenance|elevator|line ?(worker|man)|millwright/i, "repair"],
    [/medical assistant|nursing assistant|\bcna\b|home health|phlebot|patient care|orderl/i, "health"],
  ],
};
window.EXAM_FINANCE = function (c) {
  const p = window.EXAM_PATHS[c.path] || window.EXAM_PATHS.bach;
  const i = p.rate / 100 / 12, n = 120;
  const payment = Math.round(((p.debt * i) / (1 - Math.pow(1 + i, -n))) * 100) / 100;
  // Taxes taken out of a single filer's pay: federal income tax (2026 brackets after the standard deduction),
  // Social Security (6.2% up to the 2026 wage base) and Medicare (1.45%), and state + city income tax for where you live.
  // Health and dental premiums come out of each paycheck before taxes.
  const HL = window.EXAM_HEALTH, plan = HL.plans[c.healthPlan] || (c.public ? HL.plans.public : HL.plans.private);
  const health = { medical: plan.single, dental: HL.dental.single, total: plan.single + HL.dental.single, plan: c.healthPlan || (c.public ? "public" : "private") };
  const T = window.EXAM_TAX, s = c.salary, taxable = s - 12 * health.total;
  const IL = /, IL$/.test(c.city || "Chicago, IL"), cop = c.id === "police" || (c.id === "custom" && /police|sheriff|trooper|detective|law enforcement/i.test(c.title || ""));
  const fire = c.id === "custom" && /fire ?fight|firefighter|fireman|paramedic/i.test(c.title || "");
  // Illinois teachers (TRS), police, and firefighters pay into a pension instead of Social Security
  const penKind = IL ? (c.id === "teach" ? "trs" : cop ? "police" : fire ? "fire" : null) : null;
  const trs = penKind === "trs" ? (T.trs || { rate: 0.09, cap: 129192 }) : penKind ? (T[penKind] || { rate: 0.09, cap: 141408 }) : null;
  const penName = { trs: "TRS pension", police: "police pension", fire: "firefighter pension" }[penKind] || "";
  const rateSt = c.inc == null ? 0.0495 : c.inc, stTax = (tx) => Math.max(0, tx - (IL ? T.ilExempt || 2925 : 0)) * rateSt;
  // Social Security + Medicare, or for an Illinois teacher TRS (9%, before federal tax) + Medicare
  const PR = window.EXAM_PAYROLL, trsOf = (tx) => (trs ? trs.rate * Math.min(tx, trs.cap) : 0);
  const payTax = (tx) => (trs ? trsOf(tx) : Math.min(tx, T.ssBase) * PR.ss / 100) + tx * PR.medicare / 100;
  const federal = T.federal(taxable - trsOf(taxable)), fica = payTax(taxable), state = stTax(taxable - trsOf(taxable));
  const takeHome = Math.round((taxable - federal - fica - state) / 12 / 10) * 10;
  // take-home pay each month for any yearly salary, run through the same tax brackets (used when raises push pay up:
  // each extra dollar is taxed at your top bracket, so take-home pay grows a little slower than pay)
  // joint: married filing jointly with a spouse who earns about the same; this returns your half of the household's take-home
  // (federal tax on the combined income with the joint brackets, split in half; Social Security, Medicare, and state tax are per person)
  const takeHomeOf = (sal, joint) => { const tx = sal - 12 * health.total, ftx = tx - trsOf(tx), fed = joint ? T.federalMFJ(2 * ftx) / 2 : T.federal(ftx); return (tx - fed - payTax(tx) - stTax(ftx)) / 12; };
  const taxes = { federal: Math.round(federal / 12), fica: Math.round(fica / 12), state: Math.round(state / 12), trs: !!trs, penName, penRate: trs ? trs.rate : 0 };
  return { pathLabel: p.label, debt: p.debt, rate: p.rate, payment, salary: s, takeHome, takeHomeOf, taxes, health, trs: !!trs, penKind, startAge: p.startAge || 22 };
};
// Needs minimums rise with pay so all needs come to about 50% of take-home pay (the 50/30/20 guide): people who earn
// more rent a nicer place, eat better, drive a better car. Housing gets 60% of the increase; the other needs share the
// rest in proportion to their size. Never more than the budget can hold after the loan, savings, and emergency fund.
window.EXAM_NEEDS_SHARE = 0.5;
window.EXAM_NEEDS = (take, B, room) => {
  const keys = ["rent", "food", "transport", "insurance", "renters", "phone", "health", "clothes", "yearly"], sum = (o) => keys.reduce((t, k) => t + (o[k] || 0), 0);
  let target = Math.round(take * window.EXAM_NEEDS_SHARE); if (room != null) target = Math.min(target, Math.floor(room));
  const add = target - sum(B); if (add <= 0) return { ...B };
  const other = keys.slice(1), oSum = other.reduce((t, k) => t + (B[k] || 0), 0), out = { ...B };
  out.rent = B.rent + Math.round(add * 0.6 / 10) * 10;
  other.forEach((k) => (out[k] = (B[k] || 0) + Math.floor(add * 0.4 * (B[k] || 0) / oSum / 10) * 10));
  if (room != null) while (sum(out) > room) out.rent -= 10; // stay inside the budget
  return out;
};
// Budget minimums for needs (Chicago area, sharing a 2-bedroom apartment, Dec 2026) and the savings goal.
//   rent: half of a typical Chicago 2-bedroom (about $1,870–$2,070 a month in 2026) plus utilities
//   food: the USDA Low-Cost Food Plan for an adult 19–50 (about $335–$397 a month in May 2026)
//   transport: gas, upkeep, and some bus or train fares (about $220 a month)
//   insurance: car insurance, about $130 a month (minimum coverage for a young driver in Illinois). Its own line.
//   renters: renters insurance, its own line (see below). Living with your parents, you don't need it.
//     Homeowners insurance is part of the cost of owning a home in the housing choice.
//   phone: a phone plan plus home internet, about $150 a month (2026: a single phone line costs about $50 to $90 a month,
//     J.D. Power; home internet averages about $81 a month, BroadbandNow)
// These grow with inflation (data.js). If a career's take-home pay can't cover them plus the loan payment
// and 10% savings, the needs are scaled down (more roommates, taking the bus) so the budget can still balance.
// Before a student's first car (they pick the age in setup): transportation is public transit and rideshares and
// insurance is renters insurance only.
//   noCarTransport: a CTA/Pace 30-day pass ($85 in 2026, up from $75) plus 2 rideshares a month for trips transit can't
//     cover (about $20 each) = $125
//   renters: renters insurance, about $15 a month (MoneyGeek 2026 national average; Bankrate/III about $14)
window.EXAM_BUDGET_RULES = { noCarTransport: 125, renters: 15, rent: 1100, food: 400, transport: 220, insurance: 130, phone: 150, health: 136, clothes: 120, yearly: 80, saveShare: 0.10, efShare: 0.05 }; // saveShare: the savings goal (students may save less, even $0, with a warning) // health: out-of-pocket care (CMS 2024 average)
//   clothes: clothes, shoes, haircuts, toiletries, and laundry. Households under 25 spend about $2,190 a year on apparel and
//     personal care ($1,541 + $647, BLS Consumer Expenditure Survey 2024), about $180 a month; $120 is a basic amount for one person.
//   yearly: costs that come once a year, saved a little each month: gifts for family and friends (about $628 a person for
//     the holidays, NRF 2025), Illinois car registration ($151 a year), and a new phone every few years. About $80 a month.
// Monthly prices for the subscriptions students can pick in the setup (2026)
// Live events, cost of one ticket (2026): a concert averages about $136 (Pollstar, North America); a pro sports game is about
// $100 with parking and food (baseball tickets average about $38, football about $194). Spread over 12 months in the budget.
window.EXAM_EVENTS = { sport: 100, concert: 136 };
// More wants students pick in the setup (monthly, 2026). Pets: ASPCA yearly cost after the first year, dog $1,391 and
// cat $1,149. Delivery: about $9.30 more than picking up the same meal (LendingTree), added to the price of a meal out.
// Rideshare: about $20 a ride in Chicago (Uber base fare, per-mile and per-minute rates). Going out: a movie, bowling, and
// so on, about $25 a time. Dates: about $60 each (dinner and an activity). Gen Z spends about $175 a month socializing (Self).
// A new phone: about $960 paid over 2 years (about $40 a month), or a new one every year (about $80 a month).
window.EXAM_MORE_WANTS = {
  pet: { cat: 96, dog: 116 }, deliveryFee: 9.3, ride: 20, out: 25, date: 60,
  phone: { keep: 0, two: 40, one: 80 },
};
window.EXAM_SUBS = [
  { id: "netflix", name: "Netflix (with ads)", price: 8.99 },
  { id: "spotify", name: "Spotify Premium", price: 12.99 },
  { id: "youtube", name: "YouTube Premium", price: 15.99 },
  { id: "disney", name: "Disney+ (no ads)", price: 18.99 },
  { id: "paramount", name: "Paramount+", price: 9.0 },
  { id: "crunchy", name: "Crunchyroll", price: 9.99 },
  { id: "hbo", name: "HBO Max (with ads)", price: 10.99 },
  { id: "peacock", name: "Peacock Premium (with ads)", price: 12.99 },
  { id: "prime", name: "Amazon Prime", price: 14.99 },
  { id: "xbox", name: "Xbox Game Pass Premium", price: 14.99 },
  { id: "gym", name: "Gym (Planet Fitness)", price: 15.0 },
];

window.EXAM_SECTIONS = [
  { id: "job", age: 18, emoji: "💼", title: "Your First Paycheck", short: "Paycheck", badge: "Paycheck Pro",
    story: "You graduated! You work as <strong>{aJob}</strong>{goal} and take community college classes. Payday is here." },
  { id: "budget", age: 19, emoji: "🏠", title: "Plan Your Budget & Your Debt", short: "Budget", badge: "Budget Boss",
    story: "To become {aCareer}, you'll do <strong>{path}</strong>. Student loans: about <strong>{debt}</strong>. Pay once trained: <strong>{salary} a year</strong> (<strong>{takeHome} a month</strong> after taxes and health &amp; dental insurance)." },
  { id: "taxes", age: 20, emoji: "🧾", title: "Tax Season", short: "Taxes", badge: "Tax Pro",
    story: "It's April. You file your own taxes for the first time." },
  { id: "credit", age: 21, emoji: "🚗", title: "Your First Car & Credit", short: "Credit", badge: "Credit Champion",
    story: "You need a car, and you have student loans. Borrow smart." },
  { id: "data", age: 24, emoji: "📈", title: "Level Up With Data", short: "Data", badge: "Data Detective",
    story: "You got promoted because you're good with data. Prove it!" },
  { id: "invest", age: 25, emoji: "🌱", title: "Start Investing", short: "Invest", badge: "Smart Investor",
    story: "You join your company's 401(k). First, learn from the great investor <strong>Warren Buffett</strong> (1930–2026).",
    // Warren Buffett's advice (sources: Berkshire Hathaway shareholder letters 1988, 2013, 2017)
    tips: [
      ["🗓️", "Start early", "Buffett bought his first stock at age 11. More years means more compounding."],
      ["📈", "Buy the whole market, cheaply", "Buffett said most people should buy a low-cost S&P 500 index fund, not pick stocks."],
      ["💸", "Watch out for fees", "Buffett bet $1 million that a low-fee index fund would beat high-fee hedge funds over 10 years. He won: 125.8% vs. 87.7%."],
      ["⏳", "Be patient", "“Our favorite holding period is forever.” Buy and hold."],
    ] },
  { id: "retire", age: 67, emoji: "🏖️", title: "Retirement Day", short: "Retire", badge: "Multimillionaire",
    story: "It's your retirement party at age {retireAge}. <strong>Did you become a multimillionaire?</strong>" },
];

(function () {
  const near = (v, x, t) => isFinite(x) && Math.abs(v - x) <= (t == null ? 0.011 : t);
  const r2 = (x) => Math.round(x * 100) / 100;

  window.EXAM_QUESTIONS = [
    /* ===================== Chapter 1 · Age 18 · First Paycheck ===================== */
    { id: "b1", section: "job", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "b5", section: "job", type: "num", points: 5, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "t5", section: "job", type: "num", points: 5, checks: 2, stub: true, uses: "b5" }, // the question itself loads only on Day 2 (questions-day2.js)

    /* ===================== Chapter 2 · Age 19 · Budget ===================== */
    { id: "b3", section: "budget", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "b6", section: "budget", type: "num", points: 5, goal: "This 20% pays your loans and builds your 401(k) at the same time. It's the engine of your multimillionaire plan, and your retirement question uses it.", checks: 2, formulaHelp: "50/30/20 budget: needs = 50%, wants = 30%, savings &amp; debt = 20% of take-home pay",
      gen(R) {
        const M = R.fin.takeHome;
        const save = M * 0.2;
        return {
          prompt: `Your take-home pay is <strong>${R.money(M)} a month</strong>. In a <strong>50/30/20 budget</strong>, how much goes to <strong>savings and debt</strong> (the 20%)?`,
          answer: save, unit: "$", decimals: 2, tol: 0.011, monthly: save,
          checkWhy: "Your last question uses this answer.",
          work: ["50/30/20: 50% needs, 30% wants, 20% savings, investing & extra debt payments", `20% of ${R.money(M)} = 0.20 × ${R.money(M)} = <strong>${R.money(save)}</strong>`],
          diag(v) {
            if (near(v, M * 0.5)) return "That's the 50% for needs. Savings and investing is the 20%.";
            if (near(v, M * 0.3)) return "That's the 30% for wants. Savings and investing is the 20%.";
            if (near(v, 20)) return "The answer should be in dollars: 20% of your take-home pay.";
            return "Multiply your take-home pay by 20% (0.20).";
          },
        };
      } },

    { id: "d1a", part: "a", section: "budget", type: "num", points: 2, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "d1", part: "b", section: "budget", type: "num", points: 3, checks: 2, stub: true, uses: "d1a" }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "d2", section: "budget", type: "budget", points: 5,
      buffett: "Pay yourself first. Decide how much you'll save and invest, take it out right away, and spend only what's left. Stay away from high-interest debt like credit cards.",
      edelman: "Save at least 10% to 15% of every paycheck for the future, and set it up to happen automatically. Keep some cash for emergencies, and live below your means.",
      ramsey: "Make a zero-based budget: give every dollar a job before the month starts. Cover the four walls first (food, housing, utilities, and transportation), build a starter emergency fund, then attack your debt.",
      orman: "Needs come before wants. Build an emergency fund big enough to cover about 8 months of living costs, and never carry a credit card balance you can't pay off.", goal: "A budget that pays your loans and still saves for the future is the plan that gets you to multimillionaire. Wants get less for now.", big: true,
      gen(R) {
        const F0 = R.fin, B0 = window.EXAM_BUDGET_RULES, D = window.EXAM_DATA || {}, K = Number(D.cpiFactor) > 0 ? Number(D.cpiFactor) : 1;
        // the health plan (picked before the budget) sets your premium: a cheaper plan leaves more take-home pay
        const HP = R.hplan || null, premOff = HP ? Math.round(HP.premDiff * 100) / 100 : 0;
        const F = Object.assign({}, F0, { takeHome: Math.round((F0.takeHome + premOff) * 100) / 100 });
        const saveGoal = Math.ceil(F.takeHome * B0.saveShare), saveMin = 0; const efMin = Math.ceil(F.takeHome * (B0.efShare || 0.05));
        // needs grow with inflation; if the take-home pay can't cover them, scale them down so the budget can balance
        const keys = ["rent", "food", "transport", "insurance", "renters", "phone", "health", "clothes", "yearly"], need0 = keys.reduce((t, k) => t + B0[k] * K * (k === "rent" ? R.rentF || 1 : R.goodsF || 1), 0);
        const room = F.takeHome - F.payment - saveGoal - efMin, scale = Math.min(1, room / need0), tight = scale < 1;
        // no car of your own yet (the student picked a later age, or never): transit + rideshares, and renters insurance only
        const noCar = !!(R.car && R.car.noCar);
        const B = {}; keys.forEach((k) => (B[k] = Math.floor((B0[k] * K * scale * (k === "rent" ? R.rentF || 1 : R.goodsF || 1)) / 10) * 10));
        // needs should come to about half of take-home pay (the 50/30/20 guide): housing makes up the difference,
        // so people who earn more rent a nicer place (their own apartment instead of a shared one)
        const rent0 = B.rent; if (!tight) Object.assign(B, window.EXAM_NEEDS(F.takeHome, B, room));
        const nicer = B.rent > rent0;
        // no car of your own yet: transit + rideshares and renters insurance only, so the budget really costs less
        // (rounded to $5 since these lines are small); the other needs stay the same as with a car
        if (noCar) { B.transport = Math.round((B0.noCarTransport || 125) * K * scale * (R.goodsF || 1) / 5) * 5; B.insurance = 0; }
        B.renters = Math.round((B0.renters || 15) * K * scale * (R.goodsF || 1) / 5) * 5; // renters insurance: a small line, rounded to $5
        // where you live sets the rent line (Day 1 asks before the budget): your share of an apartment, your own 1-bedroom
        // (the city's typical rent plus utilities), or what you pay your parents while you live at home
        // (the housing card's rent plus utilities; a shared apartment on a very tight budget keeps the cheaper rent with more roommates)
        const H = R.home, rentOut = !H ? B.rent : H.single ? Math.ceil((H.rent1 + H.util) / 10) * 10 : tight ? B.rent : Math.ceil(((H.share || 0) + H.util) / 10) * 10;
        let rentNote = H ? (H.single ? "your own 1-bedroom, plus utilities" : "your share of an apartment with roommates, plus utilities") : "";
        B.rent = rentOut;
        if (H && H.atHome) { B.rent = Math.round(H.parents / 10) * 10; rentNote = "what you pay your parents while you live at home"; B.renters = 0; } // your parents' homeowners insurance covers your things
        // your health plan's typical copays and prescriptions (an HMO costs less, a high-deductible plan more)
        const health0 = B.health; if (HP) B.health = Math.round(B.health * HP.oopF / 5) * 5;
        const homeSave = H && H.invest ? Math.max(0, rentOut - B.rent) : 0;
        // buying a home later: save for the down payment in a high-yield
        // savings account (about 3.5% a year) every month until you buy
        const DP = R.down || null, stA = F0.startAge || 22, nDP = DP ? Math.round((DP.age - stA) * 12) : 0, rDP = 0.035 / 12;
        const bigMin = DP && nDP > 0 ? Math.ceil(DP.amt * rDP / (Math.pow(1 + rDP, nDP) - 1)) : 0;
        // a first car when you start work: the car payment (loan or lease) goes in the transportation line with gas and upkeep
        const carPay = !noCar && R.car && R.car.pay > 0 ? Math.round(R.car.pay * 100) / 100 : 0;
        if (carPay) B.transport = Math.round((B.transport + carPay) * 100) / 100;
        return {
          prompt: `<strong>Build your monthly budget.</strong> Take-home pay: <strong>${R.money(F.takeHome)}</strong> (after taxes and ${R.money(F0.health.total - premOff)} for ${HP ? `your ${HP.name}` : "health"} &amp; dental insurance). Follow all 4 rules:
            <ol class="bud-rules">
              <li><strong>Use every dollar:</strong> the total is exactly ${R.money(F.takeHome)}.</li>
              <li><strong>Loan:</strong> at least ${R.money(F.payment)}. Extra is OK!</li>
              <li><strong>Needs:</strong> rent at least ${R.money(B.rent)}${rentNote ? ` (${rentNote})` : ""}, food at least ${R.money(B.food)}, ${noCar ? `transportation (a public transit pass and rideshares${R.car.never ? ", since you won't own a car" : `, until you get your first car at ${R.car.age}`}) at least ${R.money(B.transport)}, no car insurance yet` : `transportation (${carPay ? `your ${R.money(carPay)} car payment for your ${R.car.payName}, plus gas and upkeep` : "gas, upkeep, fares"}) at least ${R.money(B.transport)}, car insurance at least ${R.money(B.insurance)}`}, ${B.renters ? `renters insurance at least ${R.money(B.renters)}` : "no renters insurance (your parents' homeowners insurance covers your things)"}, phone &amp; internet at least ${R.money(B.phone)}, health &amp; dental care (copays, prescriptions, dentist visits${HP ? ` with your ${HP.name}` : ""}) at least ${R.money(B.health)}, clothes &amp; personal care (haircuts, toiletries, laundry) at least ${R.money(B.clothes)}, and once-a-year costs saved monthly (gifts &amp; holidays, car registration, a new phone) at least ${R.money(B.yearly)}.${tight ? `<br><span class="bud-warn">⚠️ <strong>You can't afford the real cost of living in ${R.city || "Chicago, IL"} with this job.</strong> Your needs are cut to fit your pay: more roommates, the bus, and no extras.</span>` : H && !tight ? ` <em>(Real costs in ${R.city || "Chicago, IL"}. Your rent comes from where you chose to live${carPay ? ", and your transportation includes your car payment" : ""}.)</em>` : nicer ? ` <em>(Real costs in ${R.city || "Chicago, IL"} for your pay: needs come to about half of your take-home pay, the 50/30/20 guide. The more you earn, the nicer the place you can afford.)</em>` : ` <em>(Real costs in ${R.city || "Chicago, IL"}, sharing a 2-bedroom.)</em>`}</li>
              <li><strong>Save:</strong> ${bigMin ? `you plan to buy a ${DP.name} at ${DP.age}. The down payment will be about $${Math.round(DP.amt).toLocaleString("en-US")}, so <strong>saving for a big purchase must be at least ${R.money(bigMin)} a month</strong> (in a high-yield savings account at about 3.5% interest, that adds up to the down payment by age ${DP.age}). ` : ""}${homeSave ? `you chose to invest the rent you save by living at home, so savings &amp; investing must be at least ${R.money(homeSave)}. ` : ""}Your emergency fund at least ${R.money(efMin)} (5%). For savings &amp; investing, aim for at least ${R.money(saveGoal)} (10%). You can save less, even $0, but saving less than 10% means you're living above your means. You can also save for a big purchase, like a house down payment or a car; it counts toward your 10%.</li>
            </ol>
            <p class="small">🎉 <strong>Wants:</strong> your eating out &amp; drinks line has to cover the meals and drinks out you picked, and your subscriptions line has to cover the subscriptions you picked, and your entertainment &amp; hobbies line has to cover the events and vacations you picked. Beyond that, how much you spend on entertainment &amp; hobbies is up to you.</p>
            <p class="small">🧭 <strong>This budget is your plan for life.</strong> Your loan payment, savings &amp; investing, emergency fund, and living costs (needs + wants) are used in all of your Retirement Day numbers. Paying extra on your loan gets you debt-free sooner. Once your emergency fund is full, that money gets invested.</p>`,
          takeHome: F.takeHome, hpKey: HP ? HP.key : "", hpPrem: premOff, hpCare: HP ? health0 - B.health : 0, hpBase: health0, payment: F.payment, debt: F.debt, rate: F.rate, saveMin, saveGoal, efMin, rentOut, rentNote, homeSave, bigMin, downAmt: DP ? DP.amt : 0, downAge: DP ? DP.age : 0, downName: DP ? DP.name : "", carPay, carName: carPay ? R.car.payName : "",
          mins: { rent: B.rent, food: B.food, transport: B.transport, insurance: B.insurance, renters: B.renters, phone: B.phone, health: B.health, clothes: B.clothes, yearly: B.yearly },
        };
      } },

    /* ===================== Chapter 3 · Age 20 · Taxes ===================== */
    { id: "t1", section: "taxes", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "t2", section: "taxes", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "t3a", part: "a", section: "taxes", type: "num", points: 1, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "t3b", part: "b", section: "taxes", type: "num", points: 1, checks: 2, stub: true, uses: "t3a" }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "t3c", part: "c", section: "taxes", type: "num", points: 1, checks: 2, stub: true, uses: "t3a" }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "t3", part: "d", section: "taxes", type: "num", points: 2, checks: 2, stub: true, uses: "t3a" }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "t4", section: "taxes", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    /* ===================== Chapter 4 · Age 21 · Car & Credit ===================== */
    { id: "c1", section: "credit", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "c2", section: "credit", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "c3", section: "credit", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "c5", section: "credit", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "c6", section: "credit", type: "num", points: 5, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "c7", section: "credit", type: "num", points: 5, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    /* ===================== Chapter 5 · Age 24 · Data ===================== */
    { id: "s1", section: "data", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "s10", section: "data", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "s2", section: "data", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "s4", section: "data", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "s9", section: "data", type: "num", points: 5, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "s5", section: "data", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "s6", section: "data", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "s7a", part: "a", section: "data", type: "num", points: 2, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "s7", part: "b", section: "data", type: "num", points: 3, checks: 2, stub: true, uses: "s7a" }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "s8", section: "data", type: "num", points: 5, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    /* ===================== Chapter 6 · Age 25 · Investing ===================== */
    { id: "i1", section: "invest", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "i2", section: "invest", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "i3", section: "invest", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "i4", section: "invest", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)

    { id: "i5", section: "invest", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "i6", section: "invest", type: "mc", points: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "i7a", part: "a", section: "invest", type: "num", points: 2, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "i7", part: "b", section: "invest", type: "num", points: 3, checks: 2, stub: true, uses: "i7a" }, // the question itself loads only on Day 2 (questions-day2.js)

    /* ===================== Chapter 7 · Retirement (age the student chose) ===================== */
    { id: "i8a", part: "a", section: "retire", type: "num", points: 2, checks: 2, stub: true }, // the question itself loads only on Day 2 (questions-day2.js)
    { id: "i8", part: "b", section: "retire", type: "num", points: 3, goal: "Small amounts invested every month grow into a fortune when compounding has decades to work.", big: true, checks: 2,
      formulaHelp: "Total money invested = amount going in each month × 12 × years<br>Growth from compounding = account value − total money invested",
      gen(R) {
        // builds on question b6 (the 20% for savings & debt). For 10 years it pays the student loans
        // (any extra comes out of wants) and whatever is left of the 20% is invested, with the employer
        // matching it; once debt-free, the student invests the full 20%, and the
        // employer matches dollar-for-dollar on the first 4% of salary (the typical maximum match in
        // Vanguard's How America Saves). With no debt, the 401(k) is the net worth.
        // The Retirement Day box (reveal) opens once question b6 is checked; the student then finds
        // how much of that net worth came from compound growth.
        const pq = R.prev.b6, S = pq.monthly, F = R.fin;
        const P = F.payment, start = F.startAge, free = start + 10;
        const retire = R.retireAge || 67;
        const extra = Math.max(0, Math.round((P - S) * 100) / 100);
        const E = R.noMatch ? 0 : Math.round(F.salary * 0.04 / 12 * 100) / 100; // employer match: 4% of salary (none in jobs that don't usually match)
        const M = Math.round((S + E) * 100) / 100;
        const g = R.growth || window.EXAM_GROWTH, st = R.style, gTxt = (Math.round(g * 10000) / 100).toString() + "%";
        const years = retire - free, i = g / 12;
        const ann = (y) => (y > 0 ? (Math.pow(1 + i, 12 * y) - 1) / i : 0), grow = (y) => Math.pow(1 + i, 12 * Math.max(0, y));
        // while paying the loans: invest what's left of the 20%, and the employer matches it (up to the 4% match)
        const left = Math.max(0, Math.round((S - P) * 100) / 100), matchL = Math.min(left, E), L1 = Math.round((left + matchL) * 100) / 100, ly = free - start;
        const FV1 = L1 * ann(ly) * grow(years);
        const FV = Math.round(FV1 + M * ann(years));
        const put1 = Math.round(L1 * 12 * ly * 100) / 100, put2 = Math.round(M * 12 * years * 100) / 100;
        const put = Math.round((put1 + put2) * 100) / 100;
        const growth = Math.round((FV - put) * 100) / 100;
        const d0 = (x) => R.money(Math.round(x)).replace(".00", "");
        const goal = 2e6, multi = FV >= goal;
        const needS = Math.ceil(((goal - FV1) / ann(years) - E) / 10) * 10;
        let ageNeed = null; for (let a = retire + 1; a <= 80; a++) if (L1 * ann(ly) * grow(a - free) + M * ann(a - free) >= goal) { ageNeed = a; break; }
        const steps = multi
          ? [`Train for your career, pay off your student loans (you're debt-free at ${free}), and invest what's left of your 20% while you pay them.`,
             `Invest 20% of your take-home pay every month in a low-cost S&P 500 index fund.`,
             E > 0 ? `Always put in enough to get your full employer 401(k) match. It's free money.` : `Your job has no employer match, so every dollar you invest comes from you: start early.`,
             `Never stop investing, and let compounding do the work until you retire.`]
          : [`<strong>Invest ${d0(needS)} a month instead of ${d0(S)}</strong> once your loans are paid off. ${E > 0 ? `With your employer's ${d0(E)} match, that` : "That"} gets you to ${d0(goal)} by age ${retire}. Spending less on wants is how you find the extra money.`,
             ageNeed ? `<strong>Or work a little longer:</strong> keep investing ${d0(S)} a month and retire at <strong>${ageNeed}</strong> instead of ${retire}.` : `<strong>Or work longer:</strong> every extra year adds more than the year before.`,
             `<strong>Pay extra on your loans</strong> so you're debt-free sooner and can invest your full 20% earlier.`,
             `<strong>Invest more every time you get a raise.</strong> This plan assumes your pay never goes up, so raises are your easiest path to more.`];
        const assumptions = [
          `<strong>Your pay:</strong> you earn about ${d0(F.salary)} a year (${d0(F.takeHome)} a month after taxes and health insurance) for your whole career, with <em>no raises</em>. Real pay usually rises, so this is a cautious guess.`,
          `<strong>Student loans:</strong> about ${d0(F.debt)}, the typical amount for your path, on the standard 10-year federal plan at ${F.rate}% (this year's federal rate for ${F.rate > 7 ? "graduate" : "undergraduate"} loans): ${R.money(P)} a month.`,
          `<strong>Employer match:</strong> your employer adds dollar-for-dollar up to 4% of your salary (${R.money(E)} a month), a typical 401(k) match. You get it only if you put in at least that much.`,
          st ? `<strong>Growth:</strong> about ${gTxt} a year, compounded monthly: the expected rate for your investment style, ${st.expert}'s ${st.mix} (${st.growth}, minus fees of ${st.fee}). Real years go up and down. Its worst year was about −${st.drop}% (${st.worstYr}).` : `<strong>Growth:</strong> 10% a year, compounded monthly: the S&P 500's historical average since 1928 (with dividends). Real years go up and down, and some years lose money. After inflation, it's about 7% a year.`,
          st ? `<strong>Fees:</strong> ${st.fee} a year, already taken out of the growth rate.` : `<strong>Fees:</strong> a low-cost S&P 500 index fund, so fees are tiny and left out.`,
          `<strong>Inflation:</strong> the cost of living goes up about 3% a year, so ${d0(FV)} in the future will buy less than it would today. That's one more reason to invest more as your pay grows.`,
          `<strong>Taxes:</strong> a traditional 401(k) is taxed when you take money out in retirement, so you'll keep a little less than the total.`,
          `<strong>Not counted:</strong> Social Security, a home you own, and anything you save outside your 401(k). These would add to your net worth.`];
        const reveal = `<div class="rd-head">🏖️ Your Retirement Day at age ${retire}</div>
          <table class="rd-table"><tbody>
            <tr><td>Age ${start} to ${free} (paying your loans): into your 401(k) each month</td><td><strong>${R.money(L1)}</strong>${L1 > 0 ? ` (you ${R.money(left)} left after your loan payment + employer match ${R.money(matchL)})` : " (your loan payment uses all of your 20%)"}</td></tr>
            <tr><td>Age ${free} to ${retire} (debt-free): into your 401(k) each month</td><td><strong>${R.money(M)}</strong> (you ${R.money(S)} + employer match ${R.money(E)})</td></tr>
            <tr><td>Your net worth (401(k) with $0 debt)</td><td><strong class="rd-big">${d0(FV)}</strong>${multi ? " 🎉 multimillionaire!" : ""}</td></tr>
          </tbody></table>
          <p class="rd-steps-head"><strong>${multi ? "You did it! The steps that made you a multimillionaire:" : "You're not a multimillionaire yet. Steps that would get you there:"}</strong></p>
          <ol class="rd-steps">${steps.map((x) => `<li>${x}</li>`).join("")}</ol>
          <details class="rd-assume" open><summary>The assumptions behind these numbers</summary><ul>${assumptions.map((x) => `<li>${x}</li>`).join("")}</ul></details>`;
        const loanLine = extra > 0
          ? `Your loan payment (<strong>${R.money(P)}</strong>) was more than your 20%, so <strong>${R.money(extra)}</strong> a month came out of wants.`
          : `Your loan payment (<strong>${R.money(P)}</strong>) came out of that 20%, and you invested the <strong>${R.money(left)}</strong> left over, plus your <strong>employer's match</strong>.`;
        return {
          // the question itself (a stand-alone compound growth problem) loads only on Day 2: questions-day2.js adds it here.
          // The Retirement Day box and the finale use the student's own plan.
          prompt: "", answer: null,
          reveal, revealLocked: `🔒 Check your answer to <strong>question ${pq.n}</strong> to open your Retirement Day numbers.`,
          finale: { S, P, M, match: E, E, start, free, years, put, debt: F.debt, extra, FV, L1, left, matchL },
        };
      } },
  ];
})();

/* =====================================================================
   Life choices — choose-your-own-adventure decisions. They are NOT graded.
   Each option changes the student's net worth on Retirement Day.
   L (the plan) gives: S = monthly 20%, P = loan payment, E = employer match,
   start = age training ends, free = age debt-free, R = retirement age,
   raise = monthly raise after taxes, raiseAge, and stream(amount, fromAge, toAge)
   = what a monthly amount from fromAge to toAge is worth at retirement.
   ===================================================================== */
// Life choices (choose your own adventure). Not graded. Each card shows a short question ("ask");
// the longer explanation ("story") is in a "How this is figured" dropdown, to keep the exam near 50 minutes.
// Retirement-day realism (all in 2026 numbers; the exam grows them with prices):
//   401(k) limit: $24,500 a year in 2026; catch-up $8,000 at 50+, $11,250 at ages 60–63 (IRS IR-2025-111, Notice 2025-67).
//   Social Security: 2026 PIA formula, 90% / 32% / 15% with bend points $1,286 and $7,749 of average indexed monthly
//   earnings (SSA); taxable pay tops out at $184,500. Full benefit at 67; 70% at 62, 124% at 70.
//   S&P 500 yearly total returns with dividends, 1928–2025 (Aswath Damodaran, NYU Stern, histretSP, January 2026).
//   Child care: the city's state average for full-time center care (EXAM_CITIES care; Child Care Aware of America 2024).
//   Vacations, per person, one week: U.S. about $1,991 (Chime, 2025); abroad: the same week with a $1,217 international
//   round-trip flight instead of a $290 domestic one, about $2,918; a staycation (day trips, eating out) about $500 (estimate).
//   Layoff at 55: about 28% of stable, longtime workers are laid off between 50 and retirement, and only 1 in 10 of
//   those pushed out ever earn as much again (ProPublica and the Urban Institute, 2018, Health and Retirement Study).
//   Divorce: about 4 in 10 of today's first marriages are expected to end in divorce (Institute for Family Studies, 2025);
//   marriages that end in divorce last about 12 years (Pew Research Center, 2023 data). Mediation about $3,000–$8,000 total;
//   a court battle about $15,000–$30,000 per spouse (National Law Review, 2026).
window.EXAM_RETIRE = {
  limit: { base: 24500, c50: 8000, c6063: 11250 }, bend: [1286, 7749], ssBase: 184500, withdraw: 0.04,
  vacation: { stay: 500, us: 1991, intl: 2918 },
  care: 13184, layoff55Odds: 0.28, divorceOdds: 0.4, divorceAfter: 12, mediate: 5500, court: 22500,
  sp: { 1928: 43.81, 1929: -8.30, 1930: -25.12, 1931: -43.84, 1932: -8.64, 1933: 49.98, 1934: -1.19, 1935: 46.74, 1936: 31.94, 1937: -35.34,
    1938: 29.28, 1939: -1.10, 1940: -10.67, 1941: -12.77, 1942: 19.17, 1943: 25.06, 1944: 19.03, 1945: 35.82, 1946: -8.43, 1947: 5.20,
    1948: 5.70, 1949: 18.30, 1950: 30.81, 1951: 23.68, 1952: 18.15, 1953: -1.21, 1954: 52.56, 1955: 32.60, 1956: 7.44, 1957: -10.46,
    1958: 43.72, 1959: 12.06, 1960: 0.34, 1961: 26.64, 1962: -8.81, 1963: 22.61, 1964: 16.42, 1965: 12.40, 1966: -9.97, 1967: 23.80,
    1968: 10.81, 1969: -8.24, 1970: 3.56, 1971: 14.22, 1972: 18.76, 1973: -14.31, 1974: -25.90, 1975: 37.00, 1976: 23.83, 1977: -6.98,
    1978: 6.51, 1979: 18.52, 1980: 31.74, 1981: -4.70, 1982: 20.42, 1983: 22.34, 1984: 6.15, 1985: 31.24, 1986: 18.49, 1987: 5.81,
    1988: 16.54, 1989: 31.48, 1990: -3.06, 1991: 30.23, 1992: 7.49, 1993: 9.97, 1994: 1.33, 1995: 37.20, 1996: 22.68, 1997: 33.10,
    1998: 28.34, 1999: 20.89, 2000: -9.03, 2001: -11.85, 2002: -21.97, 2003: 28.36, 2004: 10.74, 2005: 4.83, 2006: 15.61, 2007: 5.48,
    2008: -36.55, 2009: 25.94, 2010: 14.82, 2011: 2.10, 2012: 15.89, 2013: 32.15, 2014: 13.52, 2015: 1.38, 2016: 11.77, 2017: 21.61,
    2018: -4.23, 2019: 31.21, 2020: 18.02, 2021: 28.47, 2022: -18.04, 2023: 26.06, 2024: 24.88, 2025: 17.78 },
};
// the bonus card: each half of the bonus can be invested, used to pay down student loans, put in the emergency fund
// (money market, about 4%), put in savings for a big purchase (high-yield savings, about 3.5%), or spent.
// When and why each career gets its bonus (after taxes, in today's dollars). Bonuses come once you've proven
// yourself on the job, not in your first year, and they look different in each line of work.
window.EXAM_BONUS = (c, start) => {
  c = c || {}; const t = `${c.title || ""} ${c.oohName || ""}`, s = Number(c.salary) || 50000;
  const B = {
    teach: [6, 2000, "your union negotiates a new contract, and it includes a one-time bonus for every teacher"],
    police: [5, 3000, "your department pays a retention bonus to officers who stay 5 years"],
    elec: [4, 4000, "a big data center job runs months of overtime, and the contractor pays a bonus when it finishes on time"],
    carp: [4, 3500, "your crew finishes a big job early, and the contractor pays everyone a bonus"],
    hvac: [3, 3000, "a record summer heat wave means months of overtime, and your company pays a season-end bonus"],
    med: [3, 1500, "your clinic pays a bonus to medical assistants who stay 3 years"],
    it: [4, 5000, "your company has a great year, and you get a year-end performance bonus for your work"],
    cosmo: [3, 2000, "your regular clients tip extra over the holidays, and the salon pays a bonus for selling the most products"],
    biz: [3, 3000, "your store beats its yearly sales goal, and every manager gets a bonus"],
  }[c.id];
  const round = (x) => Math.max(1000, Math.min(15000, Math.round(x / 500) * 500));
  const pick = B || (c.path === "med" || /doctor|physician|surgeon|nurse|dentist|pharmac/i.test(t) ? [2, round(s * 0.05), "your hospital pays a retention bonus to staff who stay 2 years"]
    : /police|sheriff|trooper|fire/i.test(t) ? [5, round(s * 0.05), "your department pays a retention bonus to people who stay 5 years"]
    : /teacher|educat/i.test(t) ? [6, round(s * 0.04), "your union negotiates a new contract, and it includes a one-time bonus for everyone"]
    : /electric|plumb|weld|carpent|mechanic|hvac|construct|lineman|pipefit/i.test(t) ? [4, round(s * 0.05), "a big job runs months of overtime, and your company pays a bonus when it's done"]
    : /sales|real estate|broker|insur/i.test(t) ? [4, round(s * 0.08), "you have your best sales year yet and earn a big commission bonus"]
    : /engineer|software|develop|analyst|account|financ|manag|consult|lawyer|attorney/i.test(t) ? [4, round(s * 0.08), "your company has a great year, and you get a year-end performance bonus for your work"]
    : [4, round(s * 0.05), "your boss gives you a year-end bonus for your hard work"]);
  return { age: start + pick[0], amt: pick[1], text: pick[2] };
};
// The value of each half on Retirement Day (for half the bonus, in today's dollars, at the bonus age):
const BONUS_PARTS = {
  invest: { half: "invest half", all: "Invest all of it.", val: (L) => L.lump(L.bonus.amt / 2, L.bonus.age),
    why: "invested money grows the most over the long run" },
  loans: { half: "use half to pay down my student loans", all: "Use all of it to pay down my student loans.", loans: true,
    val: (L) => { const a = L.bonus.age, r = (L.loanRate || 0) / 100 / 12, yrs = Math.max(0, L.paid - a); return L.at(L.bonus.amt / 2, a) * Math.pow(1 + r, 12 * yrs) * L.grow(L.R - Math.max(a, L.paid)); },
    why: "paying extra on your loans is a sure return equal to your loan's interest rate, and you're debt-free sooner" },
  ef: { half: "put half in my emergency fund", all: "Put all of it in my emergency fund.", val: (L) => L.at(L.bonus.amt / 2, L.bonus.age) * Math.pow(1.04, L.R - L.bonus.age),
    why: "an emergency fund is a safe cushion, but a money market account earns only about 4%" },
  big: { half: "put half in my savings for a big purchase", all: "Put all of it in my savings for a big purchase (like a house down payment).", val: (L) => L.at(L.bonus.amt / 2, L.bonus.age) * Math.pow(1.035, L.R - L.bonus.age),
    why: "saving for a big purchase gets you to a down payment sooner, but a high-yield savings account earns only about 3.5%" },
  spend: { half: "treat myself with half", all: "Spend it on a vacation and new clothes.", val: () => 0,
    why: "spending is fun now, but that money is gone for good" },
};
const BONUS_KEYS = { "invest+invest": "invest", "invest+spend": "half", "invest+loans": "loans", "invest+ef": "efhalf", "ef+ef": "efall", "big+big": "bigall", "spend+spend": "spend" };
const BONUS_OPTS = (() => {
  const ks = ["invest", "loans", "ef", "big", "spend"], out = [];
  ks.forEach((a, i) => ks.slice(i).forEach((b) => {
    const A = BONUS_PARTS[a], B = BONUS_PARTS[b], key = BONUS_KEYS[a + "+" + b] || a + "_" + b;
    const cap = (t) => t[0].toUpperCase() + t.slice(1);
    const label = a === b ? A.all : `${cap(A.half)} and ${B.half.replace(/^(invest|use|put|treat myself with) half/, (m) => m.replace(/half$/, "the other half"))}.`;
    const note = a === b ? cap(A.why) + "." : `${cap(A.why)}, and ${B.why}.`;
    out.push({ key, label, loans: !!(A.loans || B.loans), eff: (L) => A.val(L) + B.val(L), note });
  }));
  return out;
})();
// the "what will you cut back on?" list on a check-in card (only when saving more): each want the student picked in
// setup (meals out a week, concerts a year, dates a month, subscriptions, ...), with how many to keep from now on
const PER_TXT = { week: "a week", month: "a month", year: "a year" };
const cutBox = (L, A, P, W) => {
  const ch = window.examChoices ? window.examChoices() : {}, pick = ch["lc_check" + A], lock = window.examLocked && window.examLocked("lc_check" + A);
  if (!/^up/.test(pick || "")) return "";
  const pct = pick === "up10" ? 0.1 : 0.05, goal = pct * P.pay, up = L.priceUp(A), items = window.examWantItems ? window.examWantItems() : [];
  if (!items.length) return `<p class="home-over">You don't have any wants in your budget to cut, so you can't save more right now.</p>`;
  const rows = items.map((x) => {
    const base = window.examKept(x.k, A, false), now = window.examKept(x.k, A, true), save = (x.mo(base) - x.mo(now)) * up;
    const opts = x.per === "sub" ? [[1, "Keep it"], [0, "Cancel it"]].filter((o) => o[0] <= base)
      : x.per === "amt" ? [[100, "Keep all of it"], [50, "Cut it in half"], [0, "Cut it out"]].filter((o) => o[0] <= base)
      : Array.from({ length: base + 1 }, (_, c) => [base - c, `${base - c} ${PER_TXT[x.per]}`]);
    const sel = `<select data-lc="c${A}${x.k}"${lock ? " disabled" : ""}>${opts.map(([v, t]) => `<option value="${v}"${v === now ? " selected" : ""}>${t}</option>`).join("")}</select>`;
    const cur = x.per === "sub" ? (base ? `${L.m(x.price * up)} a month` : "canceled") : x.per === "amt" ? `${L.m(x.mo(base) * up)} a month` : `${base} ${PER_TXT[x.per]} (about ${L.m(x.price * up)} each)`;
    return `<tr><td>${x.name}<br><span class="muted small">now: ${cur}</span></td><td>${sel}</td><td>${save > 0.5 ? `saves <strong>${L.m(save)}</strong> a month` : ""}</td></tr>`;
  }).join("");
  const cut = (window.examCutMo ? window.examCutMo(A) : 0) * up;
  const gave = items.map((x) => { const base = window.examKept(x.k, A, false), now = window.examKept(x.k, A, true); if (now >= base) return "";
    return x.per === "sub" ? `canceling ${x.name.replace(/^\S+ /, "")}` : x.per === "amt" ? `${now ? "half of" : "all of"} your ${x.name.replace(/^\S+ /, "").toLowerCase()}` : `${base - now} ${x.name.replace(/^\S+ /, "").toLowerCase()} ${PER_TXT[x.per]}`; }).filter(Boolean);
  const msg = cut < 0.5 ? `<p class="muted small">Pick at least one thing to cut back on, then lock in your choice.</p>`
    : `<p class="${cut < goal - 0.5 ? "home-over" : "home-ok"}">✂️ <strong>What you're giving up:</strong> ${gave.join(", ")}. That frees up <strong>${L.m(cut)} a month</strong>${cut < goal - 0.5 ? `, short of your ${L.m(goal)} goal. You'll save the ${L.m(cut)} you cut; cut more to reach the full goal.` : cut > goal + 0.5 ? `, more than your ${L.m(goal)} goal: ${L.m(goal)} goes to savings and the rest stays yours to spend.` : `: that's your ${L.m(goal)} goal. 🎉`}</p>`;
  return `<p><strong>✂️ What will you cut back on to save ${L.m(goal)} more a month?</strong> Pick how many of each you'll keep from now on (prices at age ${A}).</p><table class="cs-table cut-table"><tbody>${rows}</tbody></table>${msg}`;
};
// money check-ins at 30, 40, and 50: where you stand (take-home pay, debt, net worth so far), then a chance to
// change how much of your take-home pay you save and invest from that age on
const checkInCard = (A) => ({ id: "lc_check" + A, after: "s7", emoji: "🧭", title: `Money check-in at ${A}`, checkAge: A,
  buffett: "Buffett kept living in the house he bought in 1958 and invested the rest. Spend less than you earn, and invest the difference.",
  edelman: "Edelman says to raise your savings every time you get a raise, so you never miss the money.",
  ramsey: "Ramsey says that once you're debt-free (except the house), invest 15% of your income for retirement.",
  orman: "Orman says to check your money at least once a year and to save more as your income grows.",
  ask: (L) => {
    const P = L.payAll(A), W = L.wantsAt(A), D = L.debtAt(A), nw = window.examNwAt ? window.examNwAt(A) : 0, sh = L.th(A) > 0 ? Math.round(100 * L.Sat(A) / L.th(A)) : 0;
    const dl = [D.loan > 0.5 ? `student loans ${L.m(D.loan)}` : "", D.car > 0.5 ? `car loans ${L.m(D.car)}` : "", D.mort > 0.5 ? `mortgage ${L.m(D.mort)}` : ""].filter(Boolean);
    return `You're ${A}. Here's where you stand:<ul class="check-in">`
      + `<li>💵 <strong>Take-home pay:</strong> ${L.m(P.pay)} a month${P.wed ? (P.spHome ? " (your spouse is home with the kids)" : `, plus your spouse's ${L.m(P.spPay || 0)}`) : ""}</li>`
      + `<li>💳 <strong>Debt:</strong> ${dl.length ? `${L.m(D.total)} (${dl.join(", ")})` : "none! 🎉"}${D.loan <= 0.5 && L.loanFreeAge <= A && L.loanFreeAge > L.start ? ` · student loans paid off at ${Math.round(L.loanFreeAge)}` : ""}</li>`
      + `<li>📈 <strong>Net worth so far:</strong> about ${L.m(nw)} (what you own minus what you owe)</li>`
      + `<li>🏦 <strong>Saving and investing:</strong> about ${sh}% of your take-home pay</li>`
      + `<li>🎉 <strong>Wants</strong> (eating out, subscriptions, fun): about ${L.m(W)} a month</li></ul>`
      + `Do you want to change how much of your take-home pay you save and invest from now on? `
      + `<span class="muted small">Saving more comes out of your <strong>wants</strong>. Your rent or house payment, car payment, phone, food, insurance, and loan payments stay the same: they're bills you have to pay.${W < 0.1 * P.pay ? ` You only spend about ${L.m(W)} a month on wants, so that's the most you can move to savings right now.` : ""}</span>`
      + cutBox(L, A, P, W);
  },
  options: [
    { key: "keep", label: "Keep my plan the same.", eff: () => 0, note: "Steady wins: your plan keeps working, and your pay still grows with raises." },
    { key: "up5", label: "Save 5% more of my take-home pay from now on (out of my wants).", eff: (L) => { const c = window.examCutMo ? window.examCutMo(A) : 0; return L.gsum((age) => Math.min(0.05 * L.payNow(age), c * L.priceUp(age)), A, L.R); },
      note: "A little less to spend each month, a lot more on Retirement Day. Raising your savings when your pay goes up makes it easy." },
    { key: "up10", label: "Save 10% more of my take-home pay from now on (out of my wants).", eff: (L) => { const c = window.examCutMo ? window.examCutMo(A) : 0; return L.gsum((age) => Math.min(0.1 * L.payNow(age), c * L.priceUp(age)), A, L.R); },
      note: "A big step toward multimillionaire. You live on less than you could, and your money does more of the work." },
    { key: "down5", label: "Save 5% less and enjoy more now.", eff: (L) => -Math.min(0.05, L.th(A) > 0 ? L.Sat(A) / L.th(A) : 0) * L.gsum((age) => L.payNow(age), A, L.R),
      note: "More fun now, but every dollar you don't invest at this age would have grown for years. Retirement Day goes down." },
  ] });
window.EXAM_CHOICES = [
  { id: "lc_vacation", after: "s1", emoji: "🏖️", title: "Vacations", vacation: true, setup: true, // asked in setup (before the budget), not as a Day 1 step
    ramsey: 'Ramsey says to pay cash for vacations by saving up for them ahead of time, never with a credit card.',
    orman: 'Orman says never put a trip on a credit card you can\'t pay off right away.',
    ask: (L) => `How often do you want to take each kind of vacation? Every trip costs money for you, your spouse if you marry, and your kids while they live at home. Trips come out of the <strong>wants</strong> in your budget (${L.m(L.bud.wants || 0)} a month now), up to about 5% of your take-home pay. The rest comes out of what you invest, so the more you (and your spouse) earn, the less trips affect your retirement.`,
    story: (L) => `A one-week trip in the U.S. costs about ${L.m(1991 * L.K)} per person, and a week abroad about ${L.m(2918 * L.K)} (the same trip with a $1,217 international flight instead of a $290 domestic one). A staycation (day trips and eating out near home) is about ${L.m(500 * L.K)} per person. Prices go up 3% a year. If you also pay for kids by cutting wants, trips use up some of those wants first.`,
    options: [] },
  { id: "lc_roth", after: "t1", emoji: "🏦", title: "Roth or traditional 401(k)?",
    ramsey: 'Ramsey recommends a Roth 401(k) when your job offers one, so your money grows tax-free.',
    orman: 'Orman is a big fan of Roth accounts: pay the tax now and never pay tax on the growth.',
    edelman: 'Edelman says the right choice depends on whether your tax rate will be higher now or in retirement, and no one knows future tax rates.',
    ask: (L) => `Your job's 401(k) comes in two kinds. <strong>Roth:</strong> you pay taxes now, and everything you take out in retirement is tax-free. <strong>Traditional:</strong> you skip taxes now, so the same cut from your paycheck puts more in, but you pay income tax on everything you take out. Which will you use?`,
    story: (L) => `On extra pay, your tax rate is about <strong>${Math.round(L.nowTax * 100)}%</strong> now (federal and state income tax). In retirement, taking out 4% a year plus Social Security, you'd pay about <strong>${Math.round(L.retTax * 100)}%</strong> on what you take out. Traditional wins when your tax rate in retirement is lower than now; Roth wins when it's higher. No one knows what tax rates will be in 40 years. Your employer's match always goes in before taxes, so it's taxed when you take it out either way.`,
    options: [
      { key: "roth", label: "Roth: pay taxes now, take it out tax-free.", eff: () => 0,
        note: "Your money grows tax-free, and you know exactly what you'll have. You're protected if tax rates go up." },
      { key: "trad", label: "Traditional: skip taxes now, pay them when I take it out.", eff: (L) => L.tradEff,
        note: "More goes in now, but you owe income tax on every dollar you take out in retirement." },
    ] },
  { id: "lc_carfix", after: "c2", emoji: "🔧", title: "Surprise! Your car breaks down",
    ramsey: 'Ramsey says car repairs are exactly what an emergency fund is for.',
    orman: 'Orman says to pay surprise bills from savings, not credit cards.',
    ask: (L) => `At age ${L.carAge}, your car's transmission fails. The repair costs <strong>${L.m(L.at(3500, L.carAge))}</strong>. How do you pay for it?`,
    options: [
      { key: "fund", label: "Use my emergency fund, then refill it.", eff: (L) => -L.lump(3500, L.carAge),
        note: "Best choice: you only lose the repair itself." },
      { key: "card", label: "Put it on a credit card at 24% and pay it off over 3 years.", eff: (L) => -L.cardCost(L.at(3500, L.carAge), L.carAge),
        note: "Interest adds about 40% to the repair bill." },
      { key: "cashout", label: "Take the money out of my 401(k) early.", eff: (L) => -L.lump(3500 / L.cashKeep, L.carAge),
        note: "Worst choice: penalties and taxes, and that money stops growing." },
    ] },
  { id: "lc_creep", after: "s4", emoji: "🛍️", title: "Upgrade your lifestyle?",
    buffett: 'Buffett still lives in the Omaha house he bought in 1958.',
    ramsey: '“Live like no one else, so later you can live like no one else.”',
    ask: (L) => `You've been getting raises. Your budget${L.budAt ? " " + L.budAt : ""} only goes up with prices (about 3% a year), so each raise leaves you extra money. How do you plan to spend your raises? Do you keep living on that budget and invest the extra, or upgrade your lifestyle as your pay grows: a nicer apartment, a newer car, more eating out? (Until you answer, your Retirement Day estimate counts your raises as spent.)`,
    story: (L) => `"Lifestyle creep" is when spending rises every time pay does. Each raise above 3% a year is money you could invest; spending it means less invested, less employer match (if you drop below the match), and less growth.`,
    options: [
      { key: "keep", label: "Keep my budget. Invest my raises.", eff: () => 0,
        note: "Your raises become investments, and they grow for decades." },
      { key: "half", label: "Upgrade a little: spend half of each raise and invest the rest.", eff: (L) => L.creep(0.5),
        note: "A balance: you enjoy some of your raises and still invest half." },
      { key: "all", label: "Upgrade with every raise: spend it all.", eff: (L) => L.creep(1),
        note: "Your lifestyle goes up, but your investing never grows past your first budget." },
    ] },
  { id: "lc_divorce", after: "s8", emoji: "💔", title: "Your marriage ends", divorce: true,
    ramsey: 'Ramsey says couples should make money decisions together; money fights are a leading cause of divorce.',
    orman: 'Orman tells people to keep their own savings and know exactly what the household owns.',
    optionsFor: (L) => (L.divorced ? null : [{ key: "none", label: L.fam.married ? "Our marriage lasts. 🎉" : "I'm not married, so this doesn't apply.", eff: () => 0, note: L.fam.married ? "About 4 in 10 marriages end in divorce, but yours lasts." : "Nothing changes." }]),
    ask: (L) => !L.divorced ? (L.fam.married ? `About 4 in 10 marriages end in divorce. Good news: <strong>yours lasts</strong>. You keep sharing costs and saving together.` : `About 4 in 10 marriages end in divorce. You're not married, so this one doesn't apply to you.`) : `About 4 in 10 marriages end in divorce. Yours ends at age ${L.divAge}, after ${L.divAge - L.fam.mAge} years. You each keep half of what you built together, and from now on you pay all of your living costs alone. How do you handle the divorce?`,
    story: (L) => `Before the divorce, you shared rent and bills, so living cost each of you about 20% less, and your spouse invested too. After it, you're back to paying everything yourself. Mediation (working it out with a neutral helper) costs about ${L.m(L.at(5500, L.divAge))} in all, shared; a court battle costs about ${L.m(L.at(22500, L.divAge))} for each of you.`,
    options: [
      { key: "mediate", label: "Work it out with a mediator.", eff: (L) => L.divorceEff(2750),
        note: "Much cheaper and faster than court, but you still lose the savings of sharing a home." },
      { key: "court", label: "Fight it out in court with lawyers.", eff: (L) => L.divorceEff(22500),
        note: "Lawyers bill by the hour; a court battle can cost many times more than mediation." },
    ] },
  { id: "lc_layoff55", after: "i6", emoji: "🧳", title: "Laid off later in your career?", late: true,
    ramsey: 'Ramsey says to cut your budget to the basics, live on your emergency fund, and leave retirement money alone.',
    orman: 'Orman says this is why she wants an 8-month emergency fund.',
    optionsFor: (L) => (L.lay55hit ? null : [{ key: "none", label: "I keep my job. 🎉", eff: () => 0, note: "Nothing changes." }]),
    ask: (L) => !L.lay55hit ? `About 28% of people with steady, long-time jobs are laid off later in their careers, before they choose to retire. Good news: <strong>you keep your job</strong> all the way to retirement.` : `About 28% of people with steady, long-time jobs are laid off later in their careers, before they choose to retire, and you're one of them. At age ${L.layAge}, your job is cut. ${L.layAge >= 50 ? "Older workers often take longer to find work: it" : "It"} takes you <strong>8 months</strong> to find a new job, and it pays <strong>10% less</strong>. You keep your health insurance with COBRA at the full price: about ${L.m(L.cobraMo55)} a month by then (health costs rise about 5% a year). How do you get through it?`,
    options: [
      { key: "fund", label: "Live on my emergency fund (and a credit card if it runs out), and pause investing.", eff: (L) => L.lay55("fund"),
        note: "Your 401(k) keeps growing untouched. Any shortfall goes on a card at 24%." },
      { key: "cashout", label: "Cash out part of my 401(k) to pay the bills.", eff: (L) => L.lay55("cashout"),
        note: "Before 59½ you pay a 10% penalty plus income taxes, and that money stops growing." },
    ] },
  { id: "lc_advisor", after: "i1", emoji: "🧑‍💼", title: "Hire a financial advisor?",
    buffett: 'Buffett has said most people are best off in a low-cost S&P 500 index fund, and he won a 10-year bet that an index fund would beat hedge-fund managers after their fees.',
    edelman: 'Edelman, who built one of the biggest financial advisory firms, says a good advisor can help you stick to your plan.',
    ramsey: 'Ramsey recommends working with an investing pro who teaches you, not one who just takes your money.',
    orman: 'Orman warns that fees quietly eat your returns and favors low-cost funds.',
    ask: (L) => `A financial advisor offers to manage your 401(k) for <strong>1% of your money every year</strong>. (Your investment style's fund fees, ${L.style ? L.style.fee : "about 0.05%"} a year, are already counted.) Do you hire them?`,
    story: (L) => `1% sounds small, but it's 1% of everything you have, every year. When your account is worth $1 million, that's $10,000 a year, and the fee money never gets to grow.`,
    options: [
      { key: "diy", label: "No, I'll stick with my plan and keep fees low.", eff: () => 0,
        note: "You keep the 1% a year, and it compounds for you." },
      { key: "advisor", label: "Yes, pay the advisor 1% a year.", eff: (L) => L.advisorEff,
        note: "Advice can help you avoid panic-selling, but the fee takes a big bite over 40 years." },
    ] },
  { id: "lc_hplan", after: "b3", emoji: "🩺", title: "Pick your health insurance plan", hplan: true,
    buffett: 'Buffett has called rising health care costs a tapeworm on the American economy. Know what you are paying for.',
    edelman: 'Edelman likes health savings accounts (HSAs): money goes in tax-free, grows tax-free, and comes out tax-free for medical bills.',
    ramsey: 'Ramsey says an HSA with a high-deductible plan is a smart choice once you have an emergency fund to cover the deductible.',
    ask: (L) => `Your new job offers three health insurance plans. Whichever you pick, <strong>premiums go up every year</strong>: since 1999 they have risen about <strong>6% a year</strong> on average, faster than most raises (KFF: a family plan cost $5,791 a year in 1999 and $26,993 in 2025). With a PPO, your share starts at about <strong>${L.m(L.hp.prem("ppo", L.start))} a month</strong> and grows to about ${L.m(L.hp.prem("ppo", 40))} a month at 40 and ${L.m(L.hp.prem("ppo", 60))} a month at 60. The part of that growth your raises don't cover comes out of what you invest. Tap each plan to learn more, then choose.`,
    story: (L) => `Premiums are what you pay every month just to have insurance. The <strong>deductible</strong> is what you pay for care each year before the plan starts paying most of the bill. After that you usually pay 20% (coinsurance), until you reach the <strong>out-of-pocket max</strong>, the most you'll pay for covered care in a year. A <strong>copay</strong> is a set fee for a visit or a prescription. Costs here are your share at a typical employer (KFF Employer Health Benefits Survey 2026: PPO single premium $10,272 a year; HSA-qualified plans $8,989; average single deductible $1,955), adjusted for your job, and the HMO and HSA numbers are estimates of how they compare with a PPO. With the HSA plan, your employer puts $3,000 a year into your HSA (going up with prices), and whatever you don't spend stays invested. Out-of-pocket costs are what a typical person spends on care in a year (about ${L.m(L.hp.oop("ppo", L.start))} a month with a PPO). They go up about 3.3% a year, and premiums about 6% a year.`,
    options: [
      { key: "ppo", label: (L) => `🅿️ PPO: about ${L.m(L.hp.prem("ppo", L.start))} a month, ${L.m(L.hp.ded("ppo"))} deductible, ${L.m(L.hp.max("ppo"))} out-of-pocket max.`, eff: (L) => L.hp.eff("ppo"),
        note: "The most freedom to see any doctor, and the highest premium. Many people pay extra for that choice." },
      { key: "hmo", label: (L) => `🏥 HMO: about ${L.m(L.hp.prem("hmo", L.start))} a month, ${L.m(L.hp.ded("hmo"))} deductible, ${L.m(L.hp.max("hmo"))} out-of-pocket max.`, eff: (L) => L.hp.eff("hmo"),
        note: "Lower costs, as long as you stay in the network and see your primary doctor first." },
      { key: "hsa", label: (L) => `💰 High-deductible plan with an HSA: about ${L.m(L.hp.prem("hsa", L.start))} a month, ${L.m(L.hp.ded("hsa"))} deductible, ${L.m(L.hp.max("hsa"))} out-of-pocket max, and your employer puts $3,000 a year in your HSA.`, eff: (L) => L.hp.eff("hsa"),
        note: "The lowest premium plus tax-free savings for medical bills. You need money set aside for the high deductible, so an emergency fund matters." },
    ] },
  { id: "lc_union", after: "b3", emoji: "🤝", title: "Union job or non-union job?", union: true,
    ask: (L) => `Two employers want to hire you as ${L.union.as}. One is a <strong>union</strong> shop with a contract; the other is <strong>non-union</strong>. Which job do you take?`,
    story: (L) => `Union pay compares BLS median weekly earnings for ${L.union.g.name} (${L.union.g.year}): union members $${L.union.g.union.toLocaleString()}, all workers $${L.union.g.all.toLocaleString()}, non-union $${L.union.g.non.toLocaleString()}. Contract raises are about ${(L.union.rU * 100).toFixed(1)}% a year; without a contract, about ${(L.union.rN * 100).toFixed(1)}%. Union members pay dues (about 1.5% of pay) and usually pay less for health insurance. These compare all union and non-union workers, so some of the gap comes from things like experience and location, not only the union. Real pay depends on the local and the employer.`,
    options: [
      { key: "union", label: (L) => `Union job (like ${L.union.g.example}): about ${L.m(L.union.payU)} a year to start, contract raises of about ${(L.union.rU * 100).toFixed(1)}% a year, dues about ${L.m(L.union.duesMo)} a month, health insurance about ${L.m(L.union.hU)} a month.`, eff: (L) => L.union.effU,
        note: "A contract sets your raises, benefits, and rules in writing, and you have a say in the next one. Dues pay for bargaining and representation." },
      { key: "non", label: (L) => `Non-union job: about ${L.m(L.union.payN)} a year to start, raises of about ${(L.union.rN * 100).toFixed(1)}% a year if the company gives them, no dues, health insurance about ${L.m(L.union.hN)} a month.`, eff: (L) => L.union.effN,
        note: "No dues, but your pay, raises, and benefits are whatever the company decides, and they can change." },
    ] },
  { id: "lc_hustle", after: "b5", emoji: "🚀", title: "Start a side hustle?", hustle: true,
    buffett: '“The best investment you can make is in yourself.” Learning skills people will pay for raises what you can earn.',
    edelman: 'Edelman stresses investing early and steadily, so extra income put to work young has the most time to grow.',
    ramsey: 'Ramsey often tells people to take extra jobs and work hard for a while to get out of debt and build wealth faster.',
    orman: 'Orman encourages earning more and using it to build security first: an emergency fund and retirement savings.',
    ask: (L) => `Now that you're starting your career at ${L.start}, will you earn extra money on the side? After costs and taxes, you choose how much goes to <strong>your student loans</strong>; the rest pays for living expenses and fun. Once you're debt-free, that part gets invested.`,
    story: () => `Pay is an estimate per hour after expenses like gas or supplies. About 25% goes to self-employment and income taxes, and the rest is invested. Like your pay, side-hustle pay goes up 3% a year.`,
    options: [] },
  { id: "lc_efund", after: "d2", emoji: "🛟", title: "Build an emergency fund",
    buffett: 'Buffett always kept plenty of cash on hand, so a surprise never forced him to sell investments or borrow.',
    edelman: 'Edelman says to keep an emergency cash reserve, but not to let extra money sit idle. Invest the rest for long-term growth.',
    ramsey: 'Ramsey’s Baby Step 1 is a $1,000 starter fund. After all non-mortgage debt is paid off, Baby Step 3 builds a full 3 to 6 months of expenses.',
    orman: 'Orman recommends a bigger cushion than most: at least 8 months of expenses, because job searches can take a long time.',
    ask: (L) => `You <strong>must</strong> save an emergency fund of 3 months to 1 year of living costs (about ${L.m(L.efExp)} a month for you, from your budget${L.budAt ? " " + L.budAt : ""}). Your budget puts <strong>${L.m(L.efC)} a month</strong> into it. How many months will you save?`,
    story: (L) => `An emergency fund covers a job loss, a car repair, or a medical bill so you never have to sell investments or use a credit card. Starting at age ${L.start}, the emergency fund line in your budget goes into a high-yield money market account (about 4% a year) until the fund is full. After that, that money gets invested in your 401(k). The fund stays in the money market account, earning interest, and counts toward your net worth.`,
    options: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => ({ key: String(m), label: (L) => `${m === 12 ? "1 year (12 months)" : `${m} months`}: save ${L.m(L.efAmt(m))}, which takes about ${L.efTime(m)}.`, eff: (L) => L.efund(m),
      note: m === 3 ? "The minimum. Less of your money sits in cash, but a long job search could empty it." : m <= 5 ? "A middle ground between safety and starting to invest." : m === 6 ? "A common goal: you're protected for half a year, but your emergency fund line stays out of your 401(k) for longer." : m === 8 ? "Suze Orman's suggestion: a bigger cushion for a long job search, but more money sits in savings instead of growing in your 401(k)." : m === 12 ? "The biggest cushion: a whole year of protection. It takes the longest to build, and that money grows slowly in savings instead of in your 401(k)." : "A big cushion: very safe, but it takes longer to start investing, and more money grows slowly in savings." })) },
  { id: "lc_bet", after: "b6", emoji: "🎲", title: "A friend sends you a betting app",
    buffett: 'Buffett got rich by owning great businesses for decades, not by betting on what happens next.',
    edelman: 'Edelman says wealth comes from investing steadily for decades, not from looking for quick wins.',
    ramsey: 'Ramsey calls the lottery a tax on people who are bad at math, and says gambling is not a way to build wealth.',
    orman: 'Orman warns that money you gamble away is money that can never grow for your future.',
    ask: (L) => `A friend sends you a sports betting app with a sign-up bonus. What do you do?`,
    story: (L) => `Sportsbooks are built to win over time, and most people who bet regularly lose money. This exam assumes you lose about half of what you bet, and the money comes out of what you would have invested, starting at age ${L.start}.`,
    options: [
      { key: "skip", label: "Delete it. I'm not betting.", eff: () => 0,
        note: "Best choice: every dollar stays in your plan." },
      { key: "fun", label: (L) => `Bet ${L.m(25 * L.K)} a week \u201cjust for fun\u201d until I retire.`, eff: (L) => -L.gstream(54 * L.K, L.start, L.R, 18),
        note: "A small weekly habit, lost for decades, adds up to a huge amount by retirement." },
      { key: "chase", label: "Bet more to win back my losses.", eff: (L) => -L.gstream(217 * L.K, L.start, L.start + 5, 18) - L.cardCost(L.at(5000, L.start + 5), L.start + 5),
        note: "Worst choice: chasing losses usually means betting more, and this assumes 5 years of it plus credit card debt when you finally stop." },
    ] },
  { id: "lc_match", after: "d2", emoji: "🤝", title: "Keep investing while you pay off loans?",
    buffett: '“Someone’s sitting in the shade today because someone planted a tree a long time ago.” Start early.',
    edelman: 'Edelman says to always put in enough to get the full employer match. It’s free money.',
    ramsey: 'Ramsey says to pause all investing, even the match, until every debt except your house is paid off (Baby Step 2).',
    orman: 'Orman says to always contribute enough to get the full employer match.',
    ask: (L) => (L.E > 0 ? `Your job matches your 401(k) up to <strong>${L.m(L.E)} a month</strong> from day one. Get it now, even while paying off loans?` : `<strong>Your job doesn't match your retirement savings.</strong> ${L.penKind ? (L.penKind === "trs" ? "Like most public school districts, yours gives you a pension instead of a match." : "Like most police and fire departments, yours gives you a pension instead of a match.") : "Most people in your line of work are self-employed or work for small businesses that don't offer a match."} Every dollar in your retirement account comes from you. Will you keep investing while you pay off your loans?`) + `<br><span class="muted small">💡 About 7 in 10 private-industry workers can get a retirement plan at work, and most of those plans have a match (in this exam, up to 4% of pay). State and local government workers usually get a pension instead (BLS, March 2026).</span>`,
    story: (L) => `Your budget ${L.budAt || "from question " + L.budN} pays ${L.m(L.Lp)} a month on your student loans until about age ${Math.round(L.paid)}, and puts ${L.m(L.bud.save)} a month into savings &amp; investing. Keep investing while you pay off your loans, or pause investing and spend that money on wants until the loans are gone?`,
    options: [
      { key: "yes", label: (L) => (L.E > 0 ? "Yes, keep investing and get the match while I pay off my loans." : "Yes, keep investing while I pay off my loans."), eff: () => 0,
        note: (L) => (L.E > 0 ? "Smart. A match is an instant 100% return, and the money gets extra years to grow." : "Smart. Money you invest in your 20s gets the most years to grow.") },
      { key: "no", label: (L) => (L.E > 0 ? "No, pause investing (and the match) until my loans are paid off." : "No, pause investing until my loans are paid off."), eff: (L) => -L.gsum(L.pre, L.start, L.paid),
        note: (L) => (L.E > 0 ? "You'll start later, and you miss years of free money and growth." : "You'll start later and miss years of growth.") },
    ] },
  { id: "lc_bonus", after: "t2", emoji: "🎁", title: "Surprise! A bonus",
    buffett: 'Pay yourself first: Buffett’s habit was to save and invest before spending, not to spend first and save what’s left.',
    edelman: 'Edelman encourages investing windfalls for the long term instead of spending them.',
    ramsey: 'Ramsey says to use extra money to finish your current Baby Step, like paying off debt or building your emergency fund.',
    orman: 'Orman says to use extra money to build your emergency fund and pay off credit cards before spending it.',
    ask: (L) => `At age ${L.bonus.age}, ${L.bonus.text}: <strong>${L.m(L.at(L.bonus.amt, L.bonus.age))}</strong> after taxes. What do you do?`,
    options: BONUS_OPTS,
    optionsFor(L) { return this.options.filter((o) => !o.loans || L.paid > L.bonus.age); } }, // no loans left to pay down: no loan options
  { id: "lc_bill", after: "c1", emoji: "🚑", title: "Surprise! A big bill",
    buffett: 'Buffett said that if he borrowed money at 18% or 20%, he’d go broke.',
    edelman: 'Edelman warns that high-interest credit card debt should be avoided or paid off first.',
    ramsey: 'Ramsey says this is exactly what an emergency fund is for, and to never use credit cards.',
    orman: 'Orman says to pay surprise bills from savings, not credit cards, because card interest keeps you stuck.',
    ask: (L) => `Life brings surprise bills, and which one you get is luck. 🎲 Yours: at age ${L.billA}, ${L.bill.text} <strong>${L.m(L.at(L.billAmt, L.billA))}${L.bill.tail ? " " + L.bill.tail : ""}</strong>. How do you pay it?<br><span class="muted small">Other students might get an emergency room visit or a hospital stay (your health plan pays most of it; you pay at most your out-of-pocket max), a parent who needs care (the average family caregiver spends about ${L.m(L.at(11508, L.billA))} a year, AARP 2026), or, if they own a home, a new furnace (up to about ${L.m(L.at(5400, L.billA))}) or water heater (up to about ${L.m(L.at(1800, L.billA))}).</span>`,
    options: [
      { key: "fund", label: "Use my emergency fund, then refill it.", eff: (L) => -L.lump(L.billAmt, L.billA),
        note: "Best choice: that's what the fund is for. You only lose the bill itself." },
      { key: "card", label: "Put it on a credit card at 24% and pay it off over 3 years.", eff: (L) => -L.cardCost(L.at(L.billAmt, L.billA), L.billA),
        note: "Interest adds about 40% to the bill, and that money can't be invested." },
      { key: "cashout", label: "Take the money out of my 401(k) early.", eff: (L) => -L.lump(L.billAmt / L.cashKeep, L.billA),
        note: "Worst choice: after a 10% penalty and income taxes, you must take out about $1.30 to $1.60 for every $1 you need (it depends on your pay and your state), and it stops growing." },
    ] },
  // credit cards: TransUnion's average card balance per borrower was $6,610 (Q2 2026); the Federal Reserve's average APR
  // on cards that charge interest was about 22% (G.19, 2026). Balances grow with prices; you still owe them on Retirement Day.
  { id: "lc_cards", after: "c5", emoji: "💳", title: "Your first credit card",
    buffett: 'Buffett said that if he owed money at 18% interest, the first thing he would do with any money he had is pay it off.',
    edelman: 'Edelman says to pay off high-interest credit card debt before you invest.',
    ramsey: 'Ramsey tells people to cut up their credit cards and pay off debts smallest to largest.',
    orman: 'Orman says to pay your card balance in full, and if you can’t, to pay far more than the minimum.',
    ask: (L) => `At age ${L.start}, you get a credit card with a big limit. How will you use it?<br><span class="muted small">💡 How you use your first card sets your <strong>credit score</strong>, and your score sets the interest rate on every car loan and on your mortgage. On a 30-year mortgage, the gap between excellent and poor credit is about 1 percentage point (myFICO), which can add up to tens of thousands of dollars.</span>`,
    options: [
      { key: "full", label: "Pay the full balance every month.", eff: () => 0,
        note: "Best choice: you never pay interest, and you build an excellent credit score (about 780), so you get the lowest rates on car loans and a mortgage." },
      { key: "carry", label: (L) => `Carry about ${L.m(L.at(6600, L.start))} (the typical balance) and pay only the interest, about ${L.m(L.at(6600 * 0.22 / 12, L.start))} a month at 22%.`,
        eff: (L) => -L.gstream(6600 * 0.22 / 12 * L.K, L.start, L.R, 18) - L.at(6600, L.R),
        note: "The interest can't be invested, you still owe the whole balance on Retirement Day, and carrying a big balance drops your credit score to about 690 (fair), so car loans and a mortgage cost more." },
      { key: "spend", label: (L) => `Spend more than I make until I owe about ${L.m(L.at(25000, L.start + 5))}, then pay only the interest.`,
        eff: (L) => -L.gstream(25000 * 0.22 / 12 / 2 * L.K, L.start, L.start + 5, 18) - L.gstream(25000 * 0.22 / 12 * L.K, L.start + 5, L.R, 18) - L.at(25000, L.R),
        note: "This is how people end up in debt for life: hundreds of dollars a month go to interest instead of investing, you still owe it all when you retire, and your credit score falls to about 630 (poor), so every car loan and your mortgage cost much more." },
    ] },
  { id: "lc_marry", after: "t3", emoji: "💍", title: "Will you get married?",
    buffett: 'Buffett said the most important decision you will make in life is who you marry.',
    edelman: 'Edelman encourages couples to agree on their goals and build one financial plan together.',
    ramsey: 'Ramsey tells married couples to combine their money and make a budget together every month.',
    orman: 'Orman encourages couples to be completely open about money, and suggests a joint account plus a personal account for each partner.',
    ask: (L) => `Will you get married? 📊 In the U.S., the median age at a first marriage is <strong>30.8 for men and 28.4 for women</strong> (U.S. Census Bureau, 2025), up from 23.5 and 21.1 in 1975. Your spouse earns about what you earn, but brings the average American's debts: about ${L.m(40800 * L.K)} in student loans and ${L.m(6610 * L.K)} on a credit card in today's dollars (debts grow with prices, so they'll be bigger by the time you marry). If you marry, you'll choose how your spouse pays those off. Married couples share rent, utilities, and groceries, so each of you spends about <strong>20% less</strong> on living costs and can invest more. You share everything, so your Retirement Day counts <strong>your half</strong>.`,
    story: (L) => `Married couples file taxes together (\u201cmarried filing jointly\u201d), share costs, and build a household net worth. The joint tax brackets are about twice as wide as the single ones, so two people who earn about the same pay about the same tax together as they did single; after the wedding, your raises are taxed with the joint brackets. The average U.S. wedding costs about ${L.m(34200 * L.K)}. You either save up for it ahead of time or take out a loan and pay it off after.`,
    age: { key: "marryAge", label: "Age when you get married", min: 18, max: 60, def: 28, show: (ch) => ch.lc_marry && ch.lc_marry !== "no" },
    options: [
      { key: "no", label: "No, I'll stay single.", eff: () => 0,
        note: "You can still become a multimillionaire on one income. You just carry every cost yourself." },
      { key: "big", label: (L) => `Yes, with an average ${L.m(34200 * L.K)} wedding.`, eff: (L) => L.fam.marry,
        note: "Sharing living costs lets you both invest more, after your spouse's debts and the wedding are paid off." },
      { key: "small", label: (L) => `Yes, with a small ${L.m(10000 * L.K)} wedding.`, eff: (L) => L.fam.marry,
        note: "A smaller wedding means less to save up or pay back, so more of your money keeps growing." },
    ] },
  { id: "lc_car", after: "c3", emoji: "🚗", title: "New car, used car, or lease?",
    buffett: '“If you’re smart, you’re going to make a lot of money without borrowing.”',
    edelman: 'Edelman points out that cars lose value, so keep car costs down and put more money into investments that grow.',
    ramsey: 'Ramsey says to pay cash for a reliable used car, never lease, and avoid car loans.',
    orman: 'Orman says not to lease. Buy a car you can afford and drive it for many years.',
    ask: (L) => `At age ${L.carStart} you get your first car of your own. What will you do for this car? (When your lease ends, or this car gets old, you'll choose your next car.)${L.carRun > 0 ? ` (Besides the car payment, gas, upkeep, and car insurance cost about ${L.m(L.carRunAt(L.carStart))} a month more than the transit and rideshares you've been paying for, so that comes out of what you invest.)` : ""}` + (L.carAtStart ? `<br><span class="muted small">🧾 You get this car when you start work, so it goes in your <strong>first budget</strong>: a loan or lease payment is added to your budget's transportation line (with gas and upkeep).${L.carPay0 > 0 ? ` Right now that's <strong>${L.m(L.carPay0)} a month</strong> for your ${L.carPay0Name}.` : ""}</span>` : L.carBudget ? L.carBudget(L.carStart) : ""),
    story: (L) => `Payments are U.S. averages (Experian, updated with Federal Reserve car-loan rates and car prices${L.data.cars && L.data.cars.asOf ? `, ${L.monthName(L.data.cars.asOf)}` : ""}). Car prices go up about 3% a year, so every car you get costs more than the last one. Your payment is set when you get each car and stays the same until it's paid off. A lease starts at about ${L.m(L.carPayAt("lease", L.carStart))} a month and lasts 3 years. You keep a new car 10 years and a used car 8 years. If you take a loan, you choose 4, 5 or 6 years of payments, then you drive it with no payment until it's time for your next car. Then you choose your next car: which one, new, used, or lease, and cash or a loan. Every car payment comes out of what you invest. ${L.carRun > 0 ? "Until your first car, your budget paid for transit and rideshares. Gas, upkeep, and car insurance cost more, so the difference comes out of what you invest too (rising 3% a year)." : "Your budget's transportation line pays for gas and upkeep."}${L.fam.married ? ` Once you're married, your spouse needs a car too: they pick their own car at your wedding, and you split the cost of both cars.` : ""}${L.carBudget ? L.carBudget(L.carStart) : ""}`,
    options: [
      { key: "lease", label: (L) => L.carDesc("lease"), eff: (L) => -L.carCost("lease", 2),
        note: "With a lease you never stop paying, never own the car, and have nothing to trade in." },
      { key: "new", label: (L) => L.carDesc("new"), eff: (L) => -L.carCost("new", 2),
        note: "A new car loses a big part of its value in the first few years, and you pay for that loss." },
      { key: "used", label: (L) => L.carDesc("used"), eff: (L) => -L.carCost("used", 2),
        note: "Someone else paid for the biggest drop in value, and you own the car. Used-car loans charge more interest than new-car loans, though. Check the table to see which choice costs your retirement the least for the car you picked." },
    ] },
  { id: "lc_home", after: "c6", emoji: "🏠", title: "Where will you live?", home: true,
    buffett: 'Buffett lived for decades in the Omaha house he bought in 1958 for $31,500. “Price is what you pay. Value is what you get.”',
    edelman: 'Edelman has argued for a 30-year mortgage and not rushing to pay it off, investing the difference instead.',
    ramsey: 'Ramsey recommends a 15-year fixed mortgage with a payment no more than 25% of your take-home pay, and at least 10% down.',
    orman: 'Orman suggests putting 20% down, buying only what you can easily afford, and having your home paid off by retirement.',
    ask: (L) => `${L && L.atHome ? `After you move out of your parents' house at ${L.homeTo}, where` : "Where"} will you live until you're married or buy a home? And when, if ever, will you buy a home: a condo, townhome, or single-family home?`,
    story: (L) => `Until you're married, your rent is the rent line in your budget, so choose this before you build your budget. If you move out of your parents' house later, or your rent goes above your budget's rent line, the extra comes out of what you invest. Once you're married, your housing budget is about 30% of your two incomes before taxes, and anything above it comes out of what you invest. A shared apartment is about ${L.m(L.home && L.home.share ? L.home.share : 1000 * L.K)} a month for your share when you move in, plus about ${L.m(L.util0 || 100)} for utilities (your budget's rent line covers both); a 1-bedroom depends on the city${L.data.homes && L.data.homes.rentAsOf ? ` (Zillow, ${L.monthName(L.data.homes.rentAsOf)})` : ""}. Married couples rent a 2-bedroom until they buy. Home prices start from each area's typical home value (Zillow${L.data.homes && L.data.homes.asOf ? `, ${L.monthName(L.data.homes.asOf)}` : ""}) and change with the type and size of home. Buying assumes 10% down plus 3% closing costs, your choice of a 30-year fixed mortgage at ${L.mortRate(30).toFixed(2)}% or a 15-year fixed at ${L.mortRate(15).toFixed(2)}% (Freddie Mac average${L.credit ? `, adjusted for your ${L.credit.name} credit score (myFICO)` : ""}${L.data.mortgage && L.data.mortgage.asOf ? `, ${L.monthName(L.data.mortgage.asOf)}` : ""}), property tax for that state, insurance, saving 1% of the home's value every year for repairs and improvements (a new furnace, a new roof, and so on), a monthly homeowners association (HOA) fee for condos (about $350 a month today) and townhomes (about $250), and mortgage insurance until you own 20%. Rents go up 3% a year. A home you own grows in value at your state's average since 1991 (FHFA): about 3.5% a year in Illinois, up to about 5% in Florida, Arizona, and D.C. When the mortgage is paid off, the payment you used to make gets invested. A home you buy counts toward your net worth on Retirement Day.`,
    options: [] },
  { id: "lc_payoff", after: "c7", emoji: "❄️", title: "Snowball or avalanche?",
    buffett: 'Buffett has said that if he owed money at 18% interest, the first thing he would do with any money he had is pay it off.',
    ramsey: 'Ramsey teaches the debt snowball: pay off debts from smallest balance to largest, because quick wins keep you going.',
    orman: 'Orman recommends paying off the debt with the highest interest rate first, because it costs you the most.',
    ask: (L) => `When you owe on more than one debt, how will you pay them off? With the snowball and the avalanche, you make the minimum payment on every debt, and all of your extra money goes to one debt at a time. When that debt is gone, its payment rolls into the next one.<br><br>
      ⛄ <strong>Debt snowball:</strong> pay off the <strong>smallest balance</strong> first, no matter the interest rate. You get quick wins, which keeps many people motivated.<br>
      🏔️ <strong>Debt avalanche:</strong> pay off the <strong>highest interest rate</strong> first. You pay the least interest overall, so you're debt-free sooner and can invest more.<br>
      💳 <strong>Minimum payments only:</strong> pay just the minimum on every debt and <strong>invest</strong> your extra money instead. Your debts last much longer, and you keep paying interest the whole time.<br><br>
      ${L.debtCount > 1 ? `In this simulation your debts can include your student loan (${L.m(L.bud.loan)} a month at ${L.loanRate}%)${L.card.gap > 0 || (L.home && (L.home.rentGap > 0 || (L.home.buying && L.home.gap > 0))) ? ", a credit card at 24%" : ""}.${L.fam.married ? " Your spouse's debts are part of your marriage choice." : ""}` : `Right now your only debt is your student loan, so both methods work the same for you. The method matters as soon as you owe on more than one debt.`}`,
    options: [
      { key: "snowball", label: "⛄ Debt snowball: smallest balance first.", eff: (L) => L.snowCost,
        note: (L) => (L.snowCost < -1 ? `Quick wins keep you motivated, but paying your smaller student loan first let your 24% credit card keep growing. You paid more interest and had less to invest.` : L.debtCount > 1 ? "For your debts, the smallest balance was also the one with the highest interest rate, so snowball and avalanche worked the same." : "With only one debt, snowball and avalanche work the same. Quick wins keep you motivated if you ever owe on more than one.") },
      { key: "avalanche", label: "🏔️ Debt avalanche: highest interest rate first.", eff: () => 0,
        note: (L) => (L.snowCost < -1 ? "Paying the 24% credit card first saved you the most interest, so more of your money went to investing sooner." : L.debtCount > 1 ? "For your debts, the highest interest rate was also the smallest balance, so snowball and avalanche worked the same." : "With only one debt, snowball and avalanche work the same. If you ever owe on more than one, the avalanche saves the most interest.") },

      { key: "min", label: "💳 Minimum payments only: pay just the minimum on every debt and invest the rest.", eff: (L) => L.minCost,
        note: (L) => (L.minCost < -1 ? `Paying only the minimum let your 24% credit card drag on for years. The interest cost you more than your investments earned (about 9% a year), so you ended up with less on Retirement Day.` : L.debtCount > 1 ? "Your credit card was paid off quickly anyway, so minimum payments didn't cost you much this time. On a 24% card, paying only the minimum usually costs far more than investing earns." : "Your only debt is your student loan, and you pay its regular payment either way. On a 24% credit card, paying only the minimum costs far more than investing earns.") },
    ] },
  { id: "lc_kids", after: "c7", emoji: "👶", title: "Will you have kids?", kids: true,
    buffett: 'Buffett said parents should leave their kids enough to do anything, but not so much that they do nothing.',
    edelman: 'Edelman encourages starting a 529 college savings plan early so compounding does most of the work.',
    ramsey: 'Ramsey says to save for your kids’ college only after you’re investing 15% for retirement, with a goal of no student loans.',
    orman: 'Orman says not to put college ahead of your own retirement. Your kids can borrow for college, but you can’t borrow for retirement.',
    ask: () => `Will you have kids? If so, how many, and how old will you be?`,
    story: (L) => `Raising a child costs about ${L.m(16900 * L.K)} a year on average until age 18, about $303,418 in all (LendingTree, 2026): food, clothes, a bigger home, transportation, health care, school costs, and child care. In this exam, each child costs <strong>${L.m(L.kidMo)} a month</strong> where you live until age 18, and that comes out of what you invest; if it's more than you invest, it comes out of your savings. If no parent stays home, child care for ages 0 to 4 costs another <strong>${L.m(L.careMo)} a month per child</strong> where you live: the average price of full-time care at a child care center in your state (Child Care Aware 2024). It ranges from about $10,400 a year in Georgia to about $23,800 in Massachusetts and Washington, D.C. In many cities that's more than rent. These costs go up 3% a year. If your spouse stays home and goes back to work later, they're rehired at the same pay they had when they left, so they miss the raises from those years. If you're married, your kids need health insurance too: the family switches to a family plan until the kids turn 18, which costs more than two single plans, and premiums rise about 6% a year.`,
    options: [] },
  { id: "lc_insure", after: "s2", emoji: "🛡️", title: "Life insurance",
    buffett: 'Buffett warned that high fees quietly eat away at your money over time.',
    edelman: 'Edelman says most families need life insurance to protect their kids, not an expensive policy sold as an investment.',
    ramsey: 'Ramsey says to buy term life insurance worth 10 to 12 times your income and invest the difference, and never to use life insurance as an investment.',
    orman: 'Orman recommends term life insurance for most families and says whole life usually isn\u2019t worth the cost.',
    ask: (L) => `${L.insAge.reason}. Life insurance would pay your family $500,000 if you died. What do you choose?`,
    story: (L) => `A healthy 30-year-old pays about $30 a month for 20 years of term coverage, or about $440 a month for whole life (Policygenius). Whole life builds a small cash value, but it grows slowly. Premiums come out of what you invest.`,
    options: [
      { key: "term", label: (L) => `20-year term insurance for about ${L.m(30 * L.K)} a month.`, eff: (L) => -L.gstream(30 * L.K, L.insAge.age, L.insAge.age + 20, 18),
        note: "Best choice for most families: cheap protection while your kids are growing up." },
      { key: "whole", label: (L) => `Whole life insurance for about ${L.m(440 * L.K)} a month until I retire.`, eff: (L) => -L.gstream(440 * L.K, L.insAge.age, L.R, 18) + L.cashValue(440 * L.K, L.insAge.age),
        note: "It covers you for life, but it costs about 15 times as much, and that money isn't growing at 10%." },
      { key: "none", label: "No life insurance.", eff: () => 0,
        note: "It costs nothing, but if anyone depends on your income, they'd be left with nothing." },
    ] },
  checkInCard(30), checkInCard(40), checkInCard(50),
  { id: "lc_raise", after: "s7", emoji: "💼", title: "You got a promotion!",
    buffett: 'Even as a billionaire, Buffett kept living simply. Spending less than you earn is how wealth grows.',
    edelman: 'Edelman says to raise how much you save every time your pay goes up.',
    ramsey: 'Ramsey warns against lifestyle creep. Put raises toward your current Baby Step instead of a bigger lifestyle.',
    orman: 'Orman says to save or invest raises instead of letting your spending grow.',
    ask: (L) => `At age ${L.raiseAge} you're promoted and take home <strong>${L.m(L.raise)} more a month</strong>. What do you do with it?`,
    options: [
      { key: "all", label: "Invest all of it.", eff: (L) => L.gstream(L.raise, L.raiseAge, L.R, L.raiseAge),
        note: "You never got used to spending it, and it grows for decades." },
      { key: "half", label: "Invest half and enjoy half.", eff: (L) => L.gstream(L.raise / 2, L.raiseAge, L.R, L.raiseAge),
        note: "A balanced choice: some fun now, more money later." },
      { key: "spend", label: "Spend it all.", eff: () => 0,
        note: "Lifestyle creep: your spending grew, but your future didn't." },
    ] },
  { id: "lc_degree", after: "s7", emoji: "🎓", title: "Go back to school?", degree: true,
    edelman: 'Edelman says to spend on education only when the raise it brings is worth more than what it costs.',
    ramsey: 'Ramsey says to cash-flow school (pay as you go) instead of taking on new student loans.',
    ask: (L) => {
      const d = L.deg; if (!d) return "";
      const x = d.g === "teach"
        ? `Teachers are paid by <strong>lane</strong> (your education) and <strong>step</strong> (your years). In the Chicago Teachers Union contract, Lane 1 is a bachelor's, Lane 2 a master's, Lane 3 a master's + 15 credits, Lane 4 a master's + 30, Lane 5 a master's + 45, and Lane 6 a doctorate. Most Chicago teachers have a master's. A master's in education costs about <strong>${L.m(44640)}</strong> on average, but prices vary a lot, and some districts help pay. (Your TRS pension counts your pay only up to a cap, so a higher lane may not raise your pension.)`
        : d.g === "nurse"
          ? `Nurse practitioners can diagnose patients and write prescriptions. The national median pay is <strong>${L.m(132300)}</strong> a year, compared with <strong>${L.m(97550)}</strong> for registered nurses (BLS). A master's (MSN) program at a public university costs about <strong>${L.m(35000)}</strong>, and many hospitals help pay tuition.`
          : `Network and computer systems administrators earn a national median of <strong>${L.m(99130)}</strong> a year, compared with <strong>${L.m(61860)}</strong> for help desk workers (BLS). Finishing a bachelor's costs about <strong>${L.m(30000)}</strong> at a public university, and some employers help pay.`;
      return `At age ${d.age} you could go back to school part time for <strong>${d.D.what}</strong> while you keep working. ${x} Tuition comes out of what you'd invest while you're in school. What do you do?`;
    },
    optionsFor: (L) => (L.deg ? L.deg.D.options.map((o) => ({ key: o.key, label: o.label, note: o.note, eff: (L2) => (L2.deg ? L2.deg.effOf(o) : 0) })) : null),
    options: [{ key: "no", label: "Don't go back to school.", eff: () => 0, note: "Nothing changes." }] },
  { id: "lc_resident", after: "s7", emoji: "🩺", title: "Residency: your first doctor paycheck", resident: true,
    ask: (L) => {
      const r = window.EXAM_RESIDENCY, a = L.start - r.years;
      return `After medical school, new doctors train as <strong>residents</strong> for at least ${r.years} years (ages ${a} to ${L.start}) before they earn full doctor pay. Residents often work 80 hours a week. The average resident earns <strong>${L.m(r.pay[0])}</strong> the first year, rising to <strong>${L.m(r.pay[r.years - 1])}</strong> by year ${r.years} (AAMC), or about <strong>${L.m(r.pay[0] * 0.72 / 12)} a month</strong> after taxes. In this simulation your student loan payments start when residency ends. Your hospital has a 403(b) retirement plan. What do you do?`;
    },
    options: [
      { key: "ten", label: "Invest 10% of my resident pay.", eff: (L) => L.residentFV(0.10),
        note: "Money invested in your 20s has the most years to grow, even if the paychecks are small." },
      { key: "five", label: "Invest 5% of my resident pay.", eff: (L) => L.residentFV(0.05),
        note: "A start. Even a little invested early grows a lot by retirement." },
      { key: "none", label: "Spend it all. Money is tight, and real pay starts soon.", eff: () => 0,
        note: (L) => `Your investing starts at ${L.start} instead of ${L.start - 3}, so those 3 years of growth are gone.` },
    ] },
  { id: "lc_layoff", after: "i3", emoji: "📦", title: "Will you lose your job?",
    buffett: '“Rule No. 1: Never lose money. Rule No. 2: Never forget rule No. 1.”',
    edelman: 'Edelman warns that cashing out retirement accounts early costs penalties and taxes and years of growth.',
    ramsey: 'Ramsey says to cut your budget to the basics, live on your emergency fund, and leave retirement money alone.',
    orman: 'Orman says this is why she wants an 8-month emergency fund: so a job loss never forces you into debt or into your retirement money.',
    optionsFor: (L) => (L.layHit ? null : [{ key: "none", label: "I keep my job. 🎉", eff: () => 0, note: "Nothing changes." }]),
    ask: (L) => `Each year, about <strong>${L.lay.u}%</strong> of workers in ${L.lay.group === "all" ? "the U.S." : `${L.lay.group} jobs`} are out of work (BLS, 2025), so from your first job to age ${L.lay.end} there's about a <strong>${Math.round(L.lay.odds * 100)}% chance</strong> you lose your job at least once. 🎲 ` + (!L.layHit ? `Good news: <strong>you never lose your job</strong> before ${L.lay.end}.` : `It happens to you: at age ${L.layA}, your job is cut, and it takes <strong>4 months</strong> to find a new job. Your health insurance ends with the job, so you keep it with <strong>COBRA</strong>: the full price, about <strong>${L.m(L.cobraMo)} a month</strong>. How do you get through it?`),
    options: [
      { key: "fund", label: "Live on my emergency fund and pause investing until I'm working again.", eff: (L) => -L.gsum(L.Mat, L.layA, L.layA + 4 / 12) - L.cobra - L.efUse40 * Math.pow(1.04, L.R - L.layA) - L.cardCost(Math.max(0, L.efNeed40 - L.efUse40), L.layA + 4 / 12),
        note: "Best choice: your fund carries you, and your 401(k) keeps growing untouched. Watch your emergency fund balance at the top drop by what you used." },
      { key: "cards", label: "Put living costs on credit cards and pay them off later.", eff: (L) => -L.gsum(L.Mat, L.layA, L.layA + 4 / 12) - L.cardCost(4 * L.expAt(L.layA), L.layA + 4 / 12) - L.cobra,
        note: "Three years of credit card payments at 24% take a big bite out of what you could invest." },
      { key: "cashout", label: "Cash out part of my 401(k) to pay the bills.", eff: (L) => -L.gsum(L.Mat, L.layA, L.layA + 4 / 12) - (4 * L.expAt(L.layA) / L.cashKeep) * L.grow(L.R - L.layA) - L.cobra,
        note: "Worst choice: you pay a penalty and taxes, and that money never gets to grow again." },
    ] },
  { id: "lc_tip", after: "i5", emoji: "🪙", title: "A hot tip",
    buffett: 'Buffett called bitcoin \u201crat poison squared\u201d and said never to invest in something you don\u2019t understand.',
    edelman: 'Edelman has suggested that if you buy crypto, keep it to a small slice of a diversified portfolio, such as 1%.',
    ramsey: 'Ramsey says not to buy single stocks or crypto, and to stick with diversified mutual funds.',
    orman: 'Orman says only put money into crypto that you can afford to lose, never money you need.',
    ask: (L) => `At 30, a coworker swears a crypto coin will be worth 10 times as much in a year. What do you do?<br><span class="tip-warn">⚠️ <strong>A hot tip is all luck.</strong> No one, not your coworker, not an expert, can tell you what one coin or stock will do next year. The same bet that doubles your money for one person can wipe out half of it for another, and you only find out after your money is in.</span>`,
    story: () => `Most crypto coins fail: of the millions of coins listed since 2021, 53% had stopped trading by the end of 2025 (CoinGecko), leaving their owners with nothing. Even the biggest coin, Bitcoin, can double in a year or lose most of its value. If you buy, you hold the coin for one year, then move what's left back into your index fund. In this exam, your coin has a 53% chance of failing (worth $0). If it survives, it follows Bitcoin's real price over a random 12-month stretch since 2014. You won't know how it turns out until you lock in your choice.`,
    options: [
      { key: "ignore", label: "Ignore it and stick with my index fund.", eff: () => 0,
        note: (L) => `Your plan keeps growing. ${L.tip.line} ${L.tip.g < 1 ? "You dodged that loss." : "You missed that gain, but you never risked money on a tip."}` },
      { key: "small", label: (L) => `Put in ${L.m(L.at(500, 30))}, money I can afford to lose.`, eff: (L) => L.tipEff(500),
        note: (L) => `${L.tip.line} Your ${L.m(L.at(500, 30))} became ${L.m(L.at(500, 30) * L.tip.g)}. ${L.tip.g > 1 ? "You got lucky this time. A small bet limits the damage if you don't." : "A small bet limits the damage, but it still cost you."}` },
      { key: "big", label: (L) => `Move ${L.m(L.at(10000, 30))} of my investments into it.`, eff: (L) => L.tipEff(10000),
        note: (L) => `${L.tip.line} Your ${L.m(L.at(10000, 30))} became ${L.m(L.at(10000, 30) * L.tip.g)}. ${L.tip.g > 1 ? "You got lucky this time, but a stretch like this one could just as easily have wiped out years of saving." : "Going big on a hot tip can wipe out years of saving."}` },
    ] },
  // Four experts' portfolios. Expected yearly growth = each part's long-run return × its share − fees.
  // Historical long-run returns used in this exam (with dividends/interest, before inflation):
  //   U.S. stocks (S&P 500) 10.0% a year since 1928; international stocks (MSCI EAFE) about 8.5% since 1970;
  //   short-term government bonds (T-bills) about 3.3% since 1928; other bonds (10-year Treasuries) about 4.5%.
  //   Orman 10.0 − 0.05 fee = 9.95%. Buffett 0.9×10 + 0.1×3.3 − 0.05 = 9.28%.
  //   Ramsey 0.75×10 + 0.25×8.5 − 0.65 managed-fund fees = 8.98%. Edelman 0.75×10 + 0.25×4.5 − 0.25 = 8.38%.
  // No one knows crypto's long-run return (bitcoin is only ~17 years old), so it's treated like stocks here (it swings far more). Worst years: 2008 for stock
  // funds (S&P 500 −37%), 2022 for Edelman's mix (stocks −18%, bitcoin −64%, bonds −13%).
  { id: "lc_crash", after: "i7", emoji: "📉", title: "The market crashes",
    buffett: '“Be fearful when others are greedy and greedy when others are fearful.”',
    edelman: 'Edelman says to stay invested and keep your plan. Downturns are temporary for long-term investors.',
    ramsey: 'Ramsey says not to panic or sell. You only lock in a loss if you sell.',
    orman: 'Orman says to keep investing every month through a downturn. If you have many years to go, falling prices are a chance to buy more.',
    ask: (L) => `At 45, the stock market crashes. Your ${L.style ? `${L.style.expert} portfolio` : "portfolio"} drops about ${L.style ? L.style.drop : 30}% in a few months, like its worst year (${L.style ? L.style.worstYr : 2008}). What do you do?`,
    options: [
      { key: "stay", label: "Keep investing every month.", eff: () => 0,
        note: "Markets have always recovered, and you kept buying while prices were low." },
      { key: "pause", label: "Stop investing for 2 years.", eff: (L) => -L.gsum(L.Mat, 45, 47),
        note: "You missed buying while prices were low." },
      { key: "sell", label: "Sell everything and buy back in 2 years.", eff: (L) => -((L.style ? L.style.drop : 30) / 100) * L.bal(45) * L.grow(L.R - 45),
        note: "Selling locked in the 30% loss, and you missed the recovery." },
    ] },
  // live with your parents for a while after school: the rent you would have paid, minus $300 a month to help at home
  { id: "lc_parents", after: "b1", emoji: "🏡", title: "Live with your parents for a while?",
    ask: (L) => `Your training is done and you start work at ${L.start}. Your parents say you can live at home until ${L.homeTo} if you pay them <strong>${L.m(L.parentsPay)} a month</strong>. Moving out, your rent would be at least about <strong>${L.m(L.rentOut)} a month</strong>. What do you do?<br><span class="muted small">💡 You choose this before your budget, because it sets your budget's rent line. Live at home, and your rent line is what you pay your parents. When you move out at ${L.homeTo}, the jump to apartment rent comes out of what you invest.</span>`,
    options: [
      { key: "out", label: "Move out right away.", eff: () => 0,
        note: "More freedom, but rent takes a big piece of every paycheck." },
      { key: "invest", label: `Stay home, pay my parents, and invest the rent money I save.`, eff: () => 0,
        note: (L) => `A few years of saved rent, invested early, grows for decades. Your budget's savings & investing line must include the ${L.m(Math.max(0, L.rentOut - L.parentsPay))} a month you save on rent.` },
      { key: "spend", label: "Stay home, pay my parents, and spend the rent money I save.", eff: () => 0,
        note: "Living at home helped only if you save the money. Spending it on wants in your budget leaves you right where you started, and those wants are hard to give up when you move out." },
    ] },
  // a family member asks for money
  { id: "lc_family", after: "s5", emoji: "🫶", title: "Family asks for help",
    ramsey: 'Ramsey says never to cosign a loan, and that if you help family, give the money as a gift instead of a loan.',
    orman: 'Orman says not to lend money you can’t afford to lose, and not to cosign loans.',
    ask: (L) => `At ${L.start + 4}, your older brother's car dies and he needs one to keep his job. He asks you for <strong>${L.m(L.at(2000, L.start + 4))}</strong>, or to <strong>cosign</strong> a ${L.m(L.at(15000, L.start + 4))} car loan with him. What do you do?`,
    options: [
      { key: "gift", label: "Give him the money from my emergency fund as a gift, then refill the fund.", eff: (L) => -L.lump(2000, L.start + 4),
        note: "You help, you know the cost up front, and a gift can't turn into a fight about paying it back." },
      { key: "lend", label: "Lend him the money.", eff: (L) => -L.lump(1000, L.start + 4),
        note: "He paid back about half. Loans to family often aren't paid back in full, so only lend what you could afford to give." },
      // cosigning always goes badly here: the lesson is that a cosigner owes the whole loan
      { key: "cosign", label: "Cosign the car loan.", eff: (L) => -L.lump(9000, L.start + 5) - L.lump(1500, L.start + 6),
        note: (L) => `A year later he lost his job and stopped paying. As the cosigner, you owed the rest of the loan, about ${L.m(L.at(9000, L.start + 5))}. The missed payments also went on <strong>your</strong> credit report, so your next loans cost more (about ${L.m(L.at(1500, L.start + 6))} in late fees and extra interest). Cosigning is never a good idea: you take on all of the risk and get none of the car.` },
      { key: "no", label: "Say no to money, but help in other ways (rides to work, helping him find a used car).", eff: () => 0,
        note: "Saying no to money doesn't mean saying no to helping." },
    ] },
  // Illinois teachers: a pension through TRS instead of Social Security (Tier 2, for teachers hired since 2011)
  { id: "lc_pension", after: "i4", emoji: "🏛️", title: "Your job comes with a pension", teacher: true,
    ask: (L) => L.pension && L.pension.kind !== "trs" ? `As a Chicago ${L.pension.kind === "police" ? "police officer" : "firefighter"}, you pay <strong>${L.pension.kind === "police" ? "9%" : "9.125%"} of your pay into the ${L.pension.kind === "police" ? "Policemen's" : "Firemen's"} Annuity and Benefit Fund</strong> instead of Social Security. With ${L.pension.yrs} years on the job, your pension starts at <strong>${L.pension.start}</strong>: about <strong>${L.m(L.pension.mo)} a month in today's dollars</strong> for life (2.5% for each year you serve: ${Math.round(L.pension.pct * 100)}% of your average pay in your last 8 years${L.pension.pct >= 0.75 ? ", the most it pays" : ""}, with a cap on how much pay counts${L.pension.start < 55 ? `, then cut 6% for each year you start before 55` : ""}). Do you still invest in a 457(b)?` : L.pension ? `As an Illinois teacher, you pay <strong>9% of your pay into TRS</strong> (the Teachers' Retirement System) instead of Social Security. With ${L.pension.yrs} years of teaching, your TRS pension starts at <strong>${L.pension.start}</strong>: about <strong>${L.m(L.pension.mo)} a month in today's dollars</strong> for life (2.2% for each year you teach: ${Math.round(L.pension.pct * 100)}% of your average pay in your last 8 years${L.pension.pct >= 0.75 ? ", the most TRS pays" : ""}, with a cap on how much pay counts${L.pension.start < 67 ? `, then cut 6% for each year you start before 67` : ""}). Do you still invest in a 403(b)?` : "Do you still invest for retirement on your own?",
    options: [
      { key: "full", label: (L) => `Yes, keep investing my full plan in a ${L.pension && L.pension.kind !== "trs" ? "457(b)" : "403(b)"}.`, eff: () => 0,
        note: (L) => `Your pension and your ${L.pension && L.pension.kind !== "trs" ? "457(b)" : "403(b)"} together give you the most to live on.` },
      { key: "half", label: "Invest half as much, since I'll have a pension.", eff: (L) => -0.5 * (L.ownFV || 0),
        note: "The pension helps, but it replaces only part of your pay. Investing less now means less to live on later." },
      { key: "none", label: "Stop investing. The pension is enough.", eff: (L) => -(L.ownFV || 0) - (L.matchFV || 0),
        note: "Most pensions don't replace your whole paycheck, and you have no savings for emergencies or extras in retirement." },
    ] },
];

// your next car, and your spouse's cars: one card each time a lease ends (3 years) or a car gets old (10 years for a
// new car, 8 for a used one), with no limit, so a student who keeps leasing gets a card every 3 years until retirement.
// Your spouse's first car comes at the wedding, and a couple can share one car instead.
(function () {
  const list = window.EXAM_CHOICES, N = 20, cards = [];
  const tips = { ramsey: "Ramsey says to pay cash for a reliable used car and drive it until the wheels fall off.", orman: "Orman says to buy a car you can afford and keep it for many years." };
  const opts = (who, n) => [
    { key: "lease", label: (L) => L.carRepDesc(who, n, "lease"), eff: (L) => L.carRepEff(who, n, "lease"), note: "With a lease you never stop paying, never own the car, and have nothing to trade in." },
    { key: "new", label: (L) => L.carRepDesc(who, n, "new"), eff: (L) => L.carRepEff(who, n, "new"), note: "A new car loses a big part of its value in the first few years, and you pay for that loss." },
    { key: "used", label: (L) => L.carRepDesc(who, n, "used"), eff: (L) => L.carRepEff(who, n, "used"), note: "Someone else paid for the biggest drop in value, and you own the car." },
  ];
  const share = (n) => ({ key: "share", label: (L) => L.carRepDesc("sp", n, "share"), eff: (L) => L.carRepEff("sp", n, "share"), note: "One car means one payment and one insurance bill, but you'll have to plan around each other's schedules." });
  for (let n = 2; n <= N; n++) cards.push(Object.assign({ id: "lc_car" + n, after: "c3", emoji: "🚙", title: "Time for your next car", carRep: n, carWho: "me", ask: (L) => L.carRepAsk("me", n), options: opts("me", n) }, tips));
  for (let n = 1; n <= N; n++) cards.push(Object.assign({ id: "lc_spcar" + (n === 1 ? "" : n), after: "c3", emoji: "🚘", title: n === 1 ? "Your spouse's car" : "Time for your spouse's next car", carRep: n, carWho: "sp", ask: (L) => L.carRepAsk("sp", n), options: opts("sp", n).concat([share(n)]) }, tips));
  const at = list.findIndex((c) => c.id === "lc_car") + 1;
  list.splice(at, 0, ...cards);
})();

// Cities for the housing choice: typical home value (Zillow Home Value Index, metro, fall 2026) and an approximate
// yearly property tax rate for that state. data.js replaces the home values (and adds rents) each month automatically.
// Where students live. Picked on the start page; it changes pay, rent, taxes, and home prices.
//   value: typical home value (Zillow).  tax: property tax rate.
//   pay: average pay compared with Chicago (BLS OEWS May 2024, mean hourly wage, all jobs; Boston from May 2025).
//   rent2 / rent1: HUD Fair Market Rent FY2027 for a 2-bedroom / 1-bedroom.
//   inc: state + city income tax, about (Illinois is a flat 4.95%).
//   minWage: 2026 state minimum wage (New York City's for New York; Florida's from Sept. 30, 2026); students earn it while in school.
//   appr: how fast home prices grew each year in that state, Jan. 1991 to 2026 Q3 (FHFA House Price Index, purchase-only;
//     U.S. 338% in all, about 4.2% a year). Homes in the exam grow in value at this rate.
//   care: average yearly price of full-time center child care in that state, infant, toddler, and 4-year-old averaged
//     (Child Care Aware of America, 2024 Price of Care, Table I; California has no toddler price).
//   col / goods: BEA Regional Price Parities 2024 (U.S. = 100): all prices, and goods. Goods set the food,
//   transportation, and phone minimums in the budget question; HUD rents set the rent minimum.
window.EXAM_CITIES = [
  { name: "Chicago, IL", value: 355700, tax: 0.021, pay: 1, rent2: 2011, rent1: 1780, inc: 0.0495, minWage: 15.0, col: 103.6, goods: 107.3, appr: 0.0347, care: 18594 },
  { name: "New York, NY", value: 730100, tax: 0.016, pay: 1.181, rent2: 2971, rent1: 2729, inc: 0.09, minWage: 17.0, col: 112.6, goods: 110.3, appr: 0.0421, care: 18814 },
  { name: "Los Angeles, CA", value: 948800, tax: 0.0075, pay: 1.064, rent2: 2964, rent1: 2402, inc: 0.045, minWage: 16.9, col: 113.6, goods: 106.6, appr: 0.0411, care: 19646 },
  { name: "Dallas, TX", value: 355200, tax: 0.018, pay: 0.956, rent2: 1807, rent1: 1536, inc: 0, minWage: 7.25, col: 103.1, goods: 102.8, appr: 0.0429, care: 10832 },
  { name: "Houston, TX", value: 300500, tax: 0.019, pay: 0.926, rent2: 1497, rent1: 1261, inc: 0, minWage: 7.25, col: 98.6, goods: 100.6, appr: 0.0429, care: 10832 },
  { name: "Washington, DC", value: 568100, tax: 0.0085, pay: 1.263, rent2: 2438, rent1: 2204, inc: 0.06, minWage: 18.4, col: 108.9, goods: 104.8, appr: 0.0508, care: 23754 },
  { name: "Philadelphia, PA", value: 384800, tax: 0.014, pay: 0.972, rent2: 1860, rent1: 1558, inc: 0.068, minWage: 7.25, col: 102.6, goods: 96.8, appr: 0.0386, care: 13848 },
  { name: "Miami, FL", value: 478700, tax: 0.009, pay: 0.926, rent2: 2564, rent1: 2121, inc: 0, minWage: 15.0, col: 114.2, goods: 103.6, appr: 0.0489, care: 11294 },
  { name: "Atlanta, GA", value: 372900, tax: 0.009, pay: 0.98, rent2: 1762, rent1: 1619, inc: 0.0519, minWage: 7.25, col: 100.1, goods: 100.4, appr: 0.0414, care: 10392 },
  { name: "Boston, MA", value: 724400, tax: 0.011, pay: 1.219, rent2: 3008, rent1: 2518, inc: 0.05, minWage: 15.0, col: 108.3, goods: 99.7, appr: 0.0451, care: 23775 },
  { name: "Phoenix, AZ", value: 439000, tax: 0.006, pay: 0.943, rent2: 1734, rent1: 1493, inc: 0.025, minWage: 15.15, col: 103.3, goods: 95.0, appr: 0.0496, care: 13678 },
  { name: "Las Vegas, NV", value: 419000, tax: 0.006, pay: 0.826, rent2: 1686, rent1: 1435, inc: 0, minWage: 12.0, col: 100.2, goods: 96.3, appr: 0.0413, care: 11569 },
  { name: "Indianapolis, IN", value: 283000, tax: 0.009, pay: 0.879, rent2: 1536, rent1: 1336, inc: 0.05, minWage: 7.25, col: 95.7, goods: 94.3, appr: 0.0382, care: 15004 },
  { name: "St. Louis, MO", value: 261700, tax: 0.012, pay: 0.888, rent2: 1349, rent1: 1104, inc: 0.057, minWage: 15.0, col: 95.1, goods: 100.0, appr: 0.0406, care: 11683 },
  { name: "Pittsburgh, PA", value: 221700, tax: 0.016, pay: 0.878, rent2: 1389, rent1: 1146, inc: 0.061, minWage: 7.25, col: 94.7, goods: 100.7, appr: 0.0386, care: 13848 },
];
// Numbers that change every year come from data.js (updated automatically every July 1; rents monthly):
// minimum wages, pay compared with Chicago, cost of living, goods prices, 2-bedroom rents, and federal tax brackets.
(function () {
  const D = window.EXAM_DATA || {}, F = D.cityFacts || {};
  (window.EXAM_CITIES || []).forEach((c) => { const f = F[c.name]; if (f) ["pay", "minWage", "col", "goods", "rent2"].forEach((k) => { if (Number(f[k]) > 0) c[k] = Number(f[k]); }); });
  if (D.tax && Array.isArray(D.tax.BR) && Number(D.tax.STD) > 0) {
    window.EXAM_TAX.year = D.tax.year; window.EXAM_TAX.STD = Number(D.tax.STD);
    window.EXAM_TAX.BR = D.tax.BR.map(([hi, r]) => [hi == null ? Infinity : Number(hi), Number(r)]);
    // joint brackets: from the data file if it has them, otherwise grown by the same inflation as the single brackets
    const MJ = window.EXAM_TAX.MFJ, f = Number(D.tax.STD) / 16100;
    if (Array.isArray(D.tax.BR_MFJ) && Number(D.tax.STD_MFJ) > 0) { MJ.STD = Number(D.tax.STD_MFJ); MJ.BR = D.tax.BR_MFJ.map(([hi, r]) => [hi == null ? Infinity : Number(hi), Number(r)]); }
    else if (f > 0 && f !== 1) { MJ.STD = Math.round(MJ.STD * f / 50) * 50; MJ.BR = MJ.BR.map(([hi, r]) => [hi === Infinity ? hi : Math.round(hi * f / 50) * 50, r]); }
  }
  // payroll (FICA) tax: Social Security + Medicare, employee share (from data.js; 2026: 6.2% + 1.45% = 7.65%)
  const P = D.payroll || {}, num = (x, lo, hi, d) => (Number(x) >= lo && Number(x) <= hi ? Number(x) : d);
  const ss = num(P.ss, 3, 10, 6.2), medicare = num(P.medicare, 0.5, 4, 1.45), total = Math.round((ss + medicare) * 100) / 100;
  window.EXAM_PAYROLL = { year: P.year || 2026, ss, medicare, total, dec: Math.round(total * 100) / 10000 };
  if (Number(P.ssBase) > 100000) window.EXAM_TAX.ssBase = Number(P.ssBase);
  // questions that name this year's standard deduction
  const std = "$" + window.EXAM_TAX.STD.toLocaleString("en-US");
  (window.EXAM_QUESTIONS || []).forEach((q) => ["prompt", "explain", "hint"].forEach((k) => { if (typeof q[k] === "string") q[k] = q[k].split("$16,100").join(std); }));
})();

// Crypto hot tip (life choice "A hot tip"): Bitcoin, the biggest crypto coin, on the 1st of each month from January 2014
// (officialdata.org, USD). Each student's coin follows Bitcoin for one random 12-month stretch in this history.
// deadOdds: 53.2% of cryptocurrencies listed on GeckoTerminal since 2021 were dead by Dec 31, 2025 (CoinGecko, "Dead Coins: Over 50% of Cryptocurrencies Have Failed").
window.EXAM_CRYPTO = { name: "Bitcoin", start: [2014, 1], deadOdds: 0.532, source: "officialdata.org Bitcoin price history (1st of each month)",
  px: [754.22, 813.23, 567.47, 479.46, 460.97, 630.71, 638.25, 598.20, 476.25, 383.61, 325.75, 379.24, 314.25, 226.97, 260.20, 247.27, 232.08, 222.93, 258.62, 281.60, 228.12, 237.55, 325.43, 362.49, 434.33, 373.06, 435.12, 417.96, 451.88, 536.92, 676.30, 606.27, 572.30, 613.98, 729.79, 756.77, 998.33, 989.02, 1222.50, 1080.50, 1421.60, 2407.88, 2434.55, 2718.26, 4892.01, 4403.74, 6767.31, 10975.60, 13657.20, 9170.54, 10951, 6844.23, 9119.01, 7541.45, 6385.82, 7624.91, 7193.25, 6589.62, 6377.78, 4214.67, 3843.52, 3487.95, 3859.58, 4158.18, 5402.70, 8564.02, 10583.13, 10399.67, 9757.97, 8343.28, 9261.10, 7424.29, 7200.17, 9392.88, 8562.45, 6606.78, 8864.77, 10167.27, 9228.33, 11759.59, 11970.48, 10619.45, 13737.11, 18803, 29374.15, 33537.18, 49631.24, 59095.81, 57828.05, 36684.93, 33572.12, 39974.89, 48847.03, 48116.94, 61004.41, 57229.83, 47686.81, 38743.27, 44354.64, 46281.64, 38469.09, 29799.08, 19269.37, 23314.20, 20127.14, 19312.10, 20485.27, 16967.13, 16625.08, 23723.77, 23646.55, 28411.04, 28091.57, 26819.97, 30590.08, 29675.73, 25800.72, 27983.75, 35437.25, 38688.75, 44167.33, 43075.77, 62440.63, 69702.15, 58254.01, 67706.94, 62851.98, 65357.50, 57325.49, 60837.01, 69482.47, 97279.79, 94419.76, 100655.91, 86031.91, 85169.17, 96492.34, 105652.10, 105698.28, 113320.09, 109250.59, 118648.93, 110064.02, 86321.57, 88731.98, 76974.45, 65738.10, 68078.55, 78179, 71319.77, 60003.76, 62763.32, 77403.63, 84853.10, 78248.45, 59621.58] };

// Cars students can pick (life choice "New car, used car, or lease?"), cheapest to most expensive: popular mid-level trims,
// not base models. 2026 sticker prices with destination (Kelley Blue Book, Cars.com and iSeeCars, Dec 2026) and seats.
// dep5 = share of the price lost in 5 years (iSeeCars 2026 depreciation study: industry average 41.8%, Honda CR-V 28.9%,
// Tesla Model Y 57.8%, luxury models lose the most; KBB 5-year depreciation: Odyssey $21,405, Palisade SEL $21,836,
// F-150 XLT $20,292). A car keeps (1 - dep5) of its value every 5 years, so a 3-year-old car costs (1 - dep5)^0.6 of the
// new price, and a car you replace is traded in at what it's still worth. Leases: 36 months, residual = the 3-year-old
// value, money factor = the new-car APR / 2400, nothing down. Loan rates and terms: Experian, Q3 2026 averages.
// ins: full-coverage insurance compared with a Honda CR-V, the cheapest to insure (Insurify 2026: CR-V $1,896, F-Series
// $2,069, Escalade $2,434, BMW $2,860, Tesla Model Y $3,457; Insurance.com 2026: CR-V $1,932, Palisade $2,360, Corolla
// $2,399; MoneyGeek 2026: CR-V $1,249, Odyssey $1,252).
window.EXAM_CARS = {
  rates: { newAPR: 6.36, usedAPR: 11.16, newMonths: 72, usedMonths: 60, asOf: "Q3 2026", source: "Experian" },
  list: [
    { id: "corolla", name: "Toyota Corolla SE", kind: "compact car", seats: 5, price: 26760, dep5: 0.25, ins: 1.24 },
    { id: "crv", name: "Honda CR-V EX", kind: "small SUV", seats: 5, price: 34600, dep5: 0.289, ins: 1.0 },
    { id: "palisade", name: "Hyundai Palisade SEL", kind: "mid-size SUV", seats: 7, price: 42935, dep5: 0.50, ins: 1.22 },
    { id: "modely", name: "Tesla Model Y Long Range", kind: "electric SUV", seats: 5, price: 46630, dep5: 0.578, ins: 1.82 },
    { id: "odyssey", name: "Honda Odyssey Touring", kind: "minivan", seats: 8, price: 48945, dep5: 0.48, ins: 1.0 },
    { id: "bmw3", name: "BMW 330i xDrive", kind: "luxury sedan", seats: 5, price: 51350, dep5: 0.52, ins: 1.51 },
    { id: "f150", name: "Ford F-150 XLT SuperCab 4x4", kind: "pickup truck, extended cab", seats: 5, price: 52290, dep5: 0.40, ins: 1.09 },
    { id: "escalade", name: "Cadillac Escalade Luxury 4WD", kind: "luxury SUV", seats: 7, price: 107995, dep5: 0.55, ins: 1.28 },
  ],
};

// Car insurance (life choice "New car, used car, or lease?"). The budget's insurance line covers a typical driver in
// their 30s. Young drivers pay more and older drivers less: full-coverage averages by age, women and men averaged
// (Experian 2026, middle of each age range): under 20 $3,313, 20s $2,776, 30s $2,354, 40s $2,223, 50s and older $2,013 a year.
window.EXAM_CAR_INS = { age: [[0, 20, 1.407], [20, 30, 1.179], [30, 40, 1], [40, 50, 0.944], [50, 200, 0.855]] };

// Credit scores (life choice "Your first credit card"). How you use your first card sets your credit score, and your
// score sets the rate on car loans and your mortgage.
//   Car loans: Experian average APRs by credit tier (super prime 781+ / prime 661-780 / near prime 601-660), new Q2 2026, used Q1 2026.
//   Mortgage: myFICO average 30-year APR by score: 760-850 6.924%, 700-759 7.227%, 680-699 7.331%, 620-639 7.934%.
//     "mort" is added to the average (Freddie Mac) rate, which is about what a 700-759 borrower pays.
window.EXAM_CREDIT = {
  full: { score: 780, name: "excellent", autoNew: 4.41, autoUsed: 6.30, mort: -0.30 },
  carry: { score: 690, name: "fair", autoNew: 6.15, autoUsed: 8.77, mort: 0.10 },
  spend: { score: 630, name: "poor", autoNew: 9.71, autoUsed: 14.03, mort: 0.71 },
};

// Losing your job (life choice "Surprise! You lose your job"): each year until 50 there's about your career's
// unemployment rate chance of losing your job (BLS Current Population Survey, 2025 annual averages, by occupation group).
window.EXAM_UNEMP = [
  [/teach|educat|instructor|librar|professor|tutor/i, 2.9, "education, training, and library"],
  [/police|sheriff|firefight|security|correction|detective|protective/i, 3.1, "protective service"],
  [/heating|hvac|mechanic|repair|installer|maintenance/i, 3.2, "installation, maintenance, and repair"],
  [/electric|carpent|plumb|construct|mason|roof|painter|welder|laborer/i, 5.4, "construction"],
  [/medical assistant|nursing assistant|home health|aide|phlebot|healthcare support/i, 4.3, "healthcare support"],
  [/nurse|physician|pharmac|therap|hygienist|technologist|paramedic|emt/i, 1.5, "healthcare practitioners"],
  [/cosmet|hair|barber|nail|personal care|esthetic|massage/i, 4.8, "personal care and service"],
  [/computer|software|network|developer|data|programmer|web|it help/i, 3.3, "computer and math"],
  [/retail|sales|cashier/i, 4.6, "sales"],
  [/cook|chef|food|server|bartend|restaurant/i, 7.0, "food preparation and serving"],
  [/driver|truck|transport|warehouse|material|delivery/i, 6.0, "transportation and moving"],
  [/account|financ|business|analyst|banker/i, 2.7, "business and finance"],
  [/office|clerk|administrative|receptionist|secretar/i, 3.9, "office and administrative support"],
];
window.EXAM_UNEMP_ALL = 4.3; // all workers, 2025

// Surprise bills (life choice "Surprise! A big bill"): each student gets one, by luck. Today's dollars.
//   er: an emergency room visit. parent: the average family caregiver's out-of-pocket cost for a year (AARP, Oct. 2026).
//   furnace: replacing a furnace ($2,000 to $5,400) and water: a water heater ($800 to $1,800), homeowners only (2025 averages).
window.EXAM_BILLS = [
  // er and hospital are medical bills (med): your health plan pays most, and you owe your deductible, then 20%, never more
  // than your plan's out-of-pocket max. The amounts are the full bills: an ER visit and a few days in the hospital.
  { id: "er", amt: 3000, med: true, text: "a trip to the emergency room leaves you with a" },
  { id: "hospital", amt: 30000, med: true, text: "you have emergency surgery and three days in the hospital, a" },
  { id: "parent", amt: 11508, text: "your mom gets sick and needs your help. This year you spend", tail: "on her care, the average for family caregivers (AARP, 2026)" },
  { id: "furnace", amt: 5400, home: true, text: "your home's furnace dies in January. A new one costs", tail: "" },
  { id: "water", amt: 1800, home: true, text: "your home's water heater bursts. Replacing it and cleaning up costs", tail: "" },
];
