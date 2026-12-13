/* =====================================================================
   Live numbers for the life choices: mortgage rates, home values and rents,
   car payments, and inflation (monthly), plus tax brackets and payroll (FICA) tax rates
   (every July 1). The formula sheets read these too. This file is updated automatically
   by .github/workflows/update-data.yml (scripts/update-data.mjs). If an update
   can't reach a source, the last good numbers stay. You can also edit by hand.
   cpiFactor: prices now ÷ prices in the base month (Sept 2026). The exam multiplies
   its other dollar amounts (wedding, child care, college, shared rent, side-hustle pay,
   bonus, bills) by it, so they keep up with inflation in future years.
   ===================================================================== */
window.EXAM_DATA = {
  "updated": "2026-12-12",
  "cpiFactor": 1.0027,
  "cpiBase": "2026-09",
  "payroll": { "year": 2026, "ss": 6.2, "medicare": 1.45, "ssBase": 184500, "source": "SSA" },
  "mortgage": {
    "rate30": 7.23,
    "rate15": 6.51,
    "asOf": "2026-12-10",
    "source": "Freddie Mac"
  },
  "cars": {
    "newPay": 772,
    "usedPay": 535,
    "leasePay": 623,
    "asOf": "2026-11",
    "source": "Experian 2026 averages, updated with Federal Reserve car-loan rates and car prices"
  },
  "homes": {
    "asOf": "2026-10",
    "source": "Zillow",
    "cities": {
      "New York, NY": {
        "value": 730100,
        "rent1": 2760
      },
      "Los Angeles, CA": {
        "value": 948800,
        "rent1": 2330
      },
      "Chicago, IL": {
        "value": 355700,
        "rent1": 1700
      },
      "Dallas, TX": {
        "value": 355200,
        "rent1": 1320
      },
      "Houston, TX": {
        "value": 300500,
        "rent1": 1300
      },
      "Washington, DC": {
        "value": 568100,
        "rent1": 1900
      },
      "Philadelphia, PA": {
        "value": 384800,
        "rent1": 1510
      },
      "Miami, FL": {
        "value": 478700,
        "rent1": 2120
      },
      "Atlanta, GA": {
        "value": 372900,
        "rent1": 1460
      },
      "Boston, MA": {
        "value": 724400,
        "rent1": 2360
      },
      "Phoenix, AZ": {
        "value": 438900,
        "rent1": 1370
      },
      "St. Louis, MO": {
        "value": 272300,
        "rent1": 1130
      },
      "Pittsburgh, PA": {
        "value": 225700,
        "rent1": 1180
      },
      "Las Vegas, NV": {
        "value": 419400,
        "rent1": 1380
      },
      "Indianapolis, IN": {
        "value": 290300,
        "rent1": 1210
      }
    },
    "rentAsOf": "2026-10"
  }
};
