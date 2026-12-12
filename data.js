/* =====================================================================
   Live numbers for the life choices: mortgage rates, home values and rents,
   car payments, and inflation. This file is updated automatically once a month
   by .github/workflows/update-data.yml (scripts/update-data.mjs). If an update
   can't reach a source, the last good numbers stay. You can also edit by hand.
   cpiFactor: prices now ÷ prices in the base month (Sept 2026). The exam multiplies
   its other dollar amounts (wedding, child care, college, shared rent, side-hustle pay,
   bonus, bills) by it, so they keep up with inflation in future years.
   ===================================================================== */
window.EXAM_DATA = {
  "updated": "2026-12-11",
  "cpiFactor": 1,
  "cpiBase": "2026-09",
  "mortgage": { "rate30": 7.21, "rate15": 6.5, "asOf": "2026-12-03", "source": "Freddie Mac" },
  "cars": { "newPay": 765, "usedPay": 542, "leasePay": 617, "asOf": "Q2 2026", "source": "Experian" },
  "homes": { "asOf": "2026-10", "source": "Zillow", "cities": {} }
};
