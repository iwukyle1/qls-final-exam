/* Day 2 questions. Only day2.html loads this file, so the Day 1 page never has the Day 2 questions or their answers.
   Each one replaces its placeholder (stub) in window.EXAM_QUESTIONS from questions.js. */
(function () {
  const near = (v, x, t) => isFinite(x) && Math.abs(v - x) <= (t == null ? 0.011 : t);
  const r2 = (x) => Math.round(x * 100) / 100;
  // federal brackets and standard deduction for a single filer (2026 from the IRS; later years from data.js), shared by the tax parts
  const taxOf = (R) => {
    const STD = window.EXAM_TAX.STD, BR = window.EXAM_TAX.BR;
    const sal = Math.round(R.fin.salary), ti = Math.max(0, sal - STD);
    const slices = []; let lo = 0, total = 0;
    for (const [hi, rate] of BR) { if (ti <= lo) break; const amt = Math.min(ti, hi) - lo; const t = r2(amt * rate / 100); slices.push([lo, Math.min(ti, hi), rate, amt, t]); total += t; lo = hi; }
    const d0 = (x) => R.money(x).replace(".00", "");
    const onSal = (x) => { let l = 0, t = 0; for (const [hi, rate] of BR) { if (x <= l) break; t += (Math.min(x, hi) - l) * rate / 100; l = hi; } return t; };
    const rows = BR.map(([hi, rate], k) => `<tr><td>${rate}%</td><td>${k === 0 ? "$0" : d0(BR[k - 1][0] + 1)} ${hi === Infinity ? "and up" : "to " + d0(hi)}</td></tr>`).join("");
    const table = `<table class="tax-table"><thead><tr><th>Rate</th><th>Taxable income (single, ${window.EXAM_TAX.year || 2026})</th></tr></thead><tbody>${rows}</tbody></table>`;
    return { STD, BR, sal, ti, slices, total: r2(total), d0, onSal, table };
  };
  const Q2 = [
    { id: "b1", section: "job", type: "mc", points: 2, goal: "Budgeting with your take-home pay keeps you from spending money you never actually get, so there's money left to invest.",
      prompt: "Which amount on your pay stub is your <strong>take-home pay</strong>?",
      choices: ["Net pay", "Gross pay", "Your hourly wage", "Your yearly salary"],
      hint: "Which pay is left after taxes and other deductions come out?",
      explain: "Net pay is what's left after taxes and deductions — the money you can actually spend, save, and invest." },
    { id: "b5", section: "job", type: "num", points: 5, goal: "Every dollar you will ever invest starts as a paycheck. Knowing exactly what you earn is step one.", checks: 2, formulaHelp: "Gross pay = hours per week × pay per hour × number of weeks",
      gen(R) {
        const h = R.inSchool ? R.int(12, R.maxHours) : R.int(18, 28), w = R.wage; // students in school work 20 hours a week or less
        const pay = h * w * 2;
        return {
          prompt: `You work <strong>${h} hours a week</strong> at <strong>${R.money(w)} an hour</strong>. You get paid <strong>every 2 weeks</strong>. Find your <strong>gross pay</strong> for one paycheck.`,
          answer: pay, unit: "$", decimals: 2, tol: 0.011, gross: pay,
          checkWhy: "The next question uses this answer.",
          work: [`One week: ${h} hours × ${R.money(w)} = ${R.money(h * w)}`, `Two weeks: ${R.money(h * w)} × 2 = <strong>${R.money(pay)}</strong>`],
          diag(v) {
            if (near(v, h * w)) return "That's one week of pay. You get paid every 2 weeks.";
            if (near(v, h * w * 4) || near(v, h * w * 52) || near(v, h * w * 26)) return "One paycheck covers 2 weeks of work.";
            if (v < pay) return "Gross pay is before any taxes come out: hours × rate × number of weeks.";
            return "Gross pay = hours per week × pay per hour × 2 weeks.";
          },
        };
      } },
    { id: "t5", section: "job", type: "num", points: 5, goal: "Payroll taxes come out before you see your pay. Planning with your real pay tells you how much you can invest.", checks: 2, uses: "b5", formulaHelp: "Payroll tax = gross pay × tax rate (change the percent to a decimal: divide by 100)",
      gen(R) {
        const pq = R.prev.b5, gross = pq.gross;
        const PR = window.EXAM_PAYROLL, rate = PR.total, dec = PR.dec, tax = gross * dec;
        return {
          prompt: `Payroll (FICA) tax is <strong>${rate}%</strong>. Find the payroll tax on your <strong>gross pay from question ${pq.n}</strong>.`,
          answer: tax, unit: "$", decimals: 2, tol: 0.011,
          work: [`Gross pay from question ${pq.n}: ${R.money(gross)}`, `Payroll tax: ${rate}% = ${dec}`, `${R.money(gross)} × ${dec} = <strong>${R.money(tax)}</strong>`],
          diag(v) {
            if (near(v, gross * rate, 0.5)) return `Change the percent to a decimal first: ${rate}% = ${dec}.`;
            if (near(v, gross * dec * 10)) return `${rate}% as a decimal is ${dec} (move the decimal 2 places left).`;
            if (near(v, gross * PR.ss / 100)) return `That's only Social Security. Payroll tax is Social Security + Medicare = ${rate}%.`;
            if (near(v, gross * PR.medicare / 100)) return `That's only Medicare. Payroll tax is Social Security + Medicare = ${rate}%.`;
            if (near(v, gross * dec * 2)) return `${Math.round(rate * 200) / 100}% includes your employer's share. The question asks what comes out of YOUR paycheck: ${rate}%.`;
            if (near(v, gross - tax)) return "That's your pay after the tax. The question asks for the tax amount.";
            if (near(v, gross)) return `That's your gross pay. Now find ${rate}% of it.`;
            return `Multiply your gross pay from question ${pq.n} by ${dec}. If question ${pq.n} isn't marked correct yet, fix it first.`;
          },
        };
      } },
    { id: "b3", section: "budget", type: "mc", points: 2, goal: "Covering needs first and keeping wants in check is what frees up the 20% that can make you a multimillionaire.",
      prompt: "In a <strong>50/30/20 budget</strong>, which one is a <strong>need</strong> (the 50%)?",
      choices: ["Rent", "A streaming service", "Concert tickets", "Name-brand shoes"],
      hint: "Needs are things you must pay for to live and work.",
      explain: "Rent is a need. Streaming, concerts, and name-brand shoes are wants (the 30%)." },
    { id: "d1a", part: "a", section: "budget", type: "num", points: 2, checks: 2, goal: "Seeing the total you pay back shows how much a loan really costs.", formulaHelp: "Total paid = monthly payment × number of payments (10 years = 120 payments)",
      gen(R) {
        const F = R.fin, P = F.payment, total = Math.round(P * 120 * 100) / 100;
        return {
          prompt: `Student loans: <strong>${R.money(F.debt).replace(".00", "")}</strong> at <strong>${R.fmt(F.rate, 2)}%</strong>. You pay <strong>${R.money(P)} a month</strong> for <strong>10 years</strong>. Find the <strong>total amount you pay back</strong> over the 10 years.`,
          answer: total, unit: "$", decimals: 2, tol: 1.0,
          work: ["10 years × 12 payments = 120 payments", `Total paid: ${R.money(P)} × 120 = <strong>${R.money(total)}</strong>`],
          diag(v) {
            if (near(v, P * 10, 1)) return "There are 12 payments a year: 10 years = 120 payments.";
            if (near(v, P * 12, 1)) return "That's one year of payments. The plan lasts 10 years.";
            if (near(v, total - F.debt, 1)) return "That's the interest. This part asks for the total you pay back: payment × 120.";
            return "Multiply the monthly payment by the number of payments (120).";
          },
        };
      } },
    { id: "d1", part: "b", section: "budget", type: "num", points: 3, checks: 2, uses: "d1a", goal: "Every dollar of interest is a dollar you can't invest. Seeing the total interest shows why paying off debt matters.", formulaHelp: "Interest = total paid − amount borrowed",
      gen(R) {
        const F = R.fin, P = F.payment, total = Math.round(P * 120 * 100) / 100, interest = total - F.debt;
        return {
          prompt: `Student loans: <strong>${R.money(F.debt).replace(".00", "")}</strong> at <strong>${R.fmt(F.rate, 2)}%</strong>. You pay <strong>${R.money(P)} a month</strong> for <strong>10 years</strong>. Use the total you pay back to find the total <strong>interest</strong> you pay.`,
          answer: interest, unit: "$", decimals: 2, tol: 1.0,
          work: ["10 years × 12 payments = 120 payments", `Total paid: ${R.money(P)} × 120 = ${R.money(total)}`, `Interest = total paid − amount borrowed = ${R.money(total)} − ${R.money(F.debt)} = <strong>${R.money(interest)}</strong>`,
            "Paying extra each month pays the loan off sooner and cuts the interest."],
          diag(v) {
            if (near(v, total, 1)) return "That's the total you pay back. Interest is the part above what you borrowed: total paid − amount borrowed.";
            if (near(v, P * 10 - F.debt, 1) || near(v, P * 10, 1)) return "There are 12 payments a year: 10 years = 120 payments.";
            if (near(v, P * 120 + F.debt, 1)) return "Subtract the amount you borrowed from the total you paid.";
            if (near(v, P * 12, 1)) return "That's one year of payments. The plan lasts 10 years.";
            return "Find the total paid (payment × 120), then subtract the amount you borrowed.";
          },
        };
      } },
    { id: "t1", section: "taxes", type: "mc", points: 2, goal: "With brackets, earning more always leaves you more money to invest, so raises and better careers are always worth it.",
      prompt: "People with higher incomes pay a higher tax rate. What kind of tax is this?",
      choices: ["Progressive", "Regressive", "Proportional (flat)", "Sales tax"],
      hint: "Which kind of tax rate goes up as income goes up?",
      explain: "A progressive tax takes a larger percent from higher incomes. A regressive tax takes a larger percent from lower incomes, and a proportional tax takes the same percent from everyone." },
    { id: "t2", section: "taxes", type: "mc", points: 2, goal: "Turning down a raise to “avoid a higher bracket” throws away money you could invest. A raise always means more take-home pay.",
      prompt: "Your coworker turned down a raise to avoid a “higher tax bracket.” What is true?",
      choices: [
        "Only the income in the higher bracket is taxed more, so a raise always helps",
        "All of your income is taxed at your highest rate",
        "A raise can lower your take-home pay",
        "Everyone pays the same percent",
      ],
      hint: "Think of filling up the first “bucket” at the lowest rate, then the next bucket at the next rate…",
      explain: "Only the dollars inside each bracket are taxed at that bracket's rate. Your coworker should have taken the raise!" },
    // federal income tax, in four parts so each step can earn points: taxable income, the 10% slice, the top slice, the total
    { id: "t3a", part: "a", section: "taxes", type: "num", points: 1, checks: 2, goal: "The standard deduction is money you don't pay federal income tax on, so more of your pay is left to invest.", formulaHelp: "Taxable income = salary − standard deduction",
      gen(R) {
        const T = taxOf(R);
        return {
          prompt: `<strong>Parts a, b, c, and d of this question go together</strong>, step by step. You earn <strong>${T.d0(T.sal)} a year</strong>. The <strong>standard deduction</strong> is <strong>${T.d0(T.STD)}</strong>. What is your <strong>taxable income</strong>?`,
          answer: T.ti, unit: "$", decimals: 0, tol: 1,
          work: [`Taxable income = salary − standard deduction = ${T.d0(T.sal)} − ${T.d0(T.STD)} = <strong>${T.d0(T.ti)}</strong>`],
          diag(v) {
            if (near(v, T.sal + T.STD, 1)) return "Subtract the standard deduction from your salary. Don't add it.";
            if (near(v, T.sal, 1)) return "That's your whole salary. Subtract the standard deduction first.";
            return `Taxable income = ${T.d0(T.sal)} − ${T.d0(T.STD)}.`;
          },
        };
      } },
    { id: "t3b", part: "b", section: "taxes", type: "num", points: 1, checks: 2, uses: "t3a", goal: "Every taxpayer's first slice of income is taxed at the lowest rate.", formulaHelp: "Tax on a slice = the dollars in that slice × the bracket's rate (as a decimal)",
      gen(R) {
        const T = taxOf(R), s = T.slices[0];
        return {
          prompt: `Use your taxable income and the table. How much tax do you pay on the part of your income in the <strong>10% bracket</strong>?${T.table}`,
          answer: s[4], unit: "$", decimals: 0, tol: 1,
          work: [`The 10% bracket is ${T.d0(s[0])} to ${T.d0(s[1])}: ${T.d0(s[3])} of your income`, `10% of ${T.d0(s[3])} = 0.10 × ${T.d0(s[3])} = <strong>${R.money(s[4])}</strong>`],
          diag(v) {
            if (near(v, T.ti * 0.1, 1)) return `Only the first ${T.d0(s[1])} of your taxable income is in the 10% bracket.`;
            if (near(v, T.sal * 0.1, 1)) return `Only the first ${T.d0(s[1])} of your taxable income is in the 10% bracket.`;
            if (near(v, s[3], 1)) return "That's how many dollars are in the 10% bracket. Now take 10% of it.";
            return `Take 10% of the dollars in the 10% bracket (${T.d0(s[0])} to ${T.d0(s[1])}).`;
          },
        };
      } },
    { id: "t3c", part: "c", section: "taxes", type: "num", points: 1, checks: 2, uses: "t3a", goal: "Only the dollars in your highest bracket are taxed at your highest rate.", formulaHelp: "Dollars in your top slice = taxable income − where that bracket starts. Then multiply by the bracket's rate (as a decimal).",
      gen(R) {
        const T = taxOf(R), s = T.slices[T.slices.length - 1];
        return {
          prompt: `Find the <strong>highest bracket</strong> your taxable income reaches. How much tax do you pay on <strong>just the part of your income in that bracket</strong>?${T.table}`,
          answer: s[4], unit: "$", decimals: 0, tol: 1,
          work: [`Your taxable income (${T.d0(T.ti)}) reaches the ${s[2]}% bracket.`, `Dollars in that bracket: ${T.d0(T.ti)} − ${T.d0(s[0])} = ${T.d0(s[3])}`, `${s[2]}% of ${T.d0(s[3])} = ${(s[2] / 100).toFixed(2)} × ${T.d0(s[3])} = <strong>${R.money(s[4])}</strong>`],
          diag(v) {
            if (near(v, T.ti * s[2] / 100, 1)) return `Only the dollars above ${T.d0(s[0])} are in the ${s[2]}% bracket. Subtract ${T.d0(s[0])} first.`;
            if (near(v, s[3], 1)) return `That's how many dollars are in your top bracket. Now multiply by its rate.`;
            if (near(v, T.total, 1)) return "That's your total tax. This question asks for just the top slice.";
            for (const o of T.slices) if (o !== s && near(v, o[4], 1)) return `That's the tax on your ${o[2]}% slice. Which bracket is the highest one your income reaches?`;
            return `Which bracket does ${T.d0(T.ti)} land in? Subtract where that bracket starts, then multiply by its rate.`;
          },
        };
      } },
    { id: "t3", part: "d", section: "taxes", type: "num", points: 2, checks: 2, uses: "t3a", show: ["t3a", "t3b", "t3c"], goal: "Each slice of income is taxed at its own rate, so more pay always means more to invest.", formulaHelp: "Tax each slice at its bracket's rate, then add the slices.",
      gen(R) {
        const T = taxOf(R), top = T.slices[T.slices.length - 1][2];
        return {
          prompt: `Now find your <strong>total federal income tax</strong>: the tax on every slice of your taxable income, added together.${T.table}`,
          answer: T.total, unit: "$", decimals: 0, tol: 1,
          work: [`Taxable income: ${T.d0(T.sal)} − ${T.d0(T.STD)} = ${T.d0(T.ti)}`].concat(T.slices.map(([a, b, rate, amt, t]) => `${rate}% of ${T.d0(amt)} (${T.d0(a)} to ${T.d0(b)}) = ${R.money(t)}`), [`Total tax = <strong>${R.money(T.total)}</strong>`]),
          diag(v) {
            if (near(v, T.ti * top / 100, 1)) return `Only the part of your income in the ${top}% bracket is taxed at ${top}%. Tax each slice at its own rate.`;
            if (near(v, T.sal * top / 100, 1)) return "Subtract the standard deduction first. Then tax each slice at its own rate.";
            if (near(v, T.onSal(T.sal), 1)) return `Subtract the ${T.d0(T.STD)} standard deduction first.`;
            if (near(v, T.ti * 0.1, 1)) return `Only the first ${T.d0(T.BR[0][0])} is taxed at 10%. The next slices have higher rates.`;
            if (near(v, T.ti, 1)) return "That's your taxable income. Now find the tax on it, slice by slice.";
            if (T.slices.length > 1 && near(v, T.slices[0][4] + T.slices[T.slices.length - 1][4], 1)) return "Don't skip the brackets in the middle. Add the tax on every slice.";
            return `Tax each slice of ${T.d0(T.ti)} at its own rate, then add the slices.`;
          },
        };
      } },
    { id: "t4", section: "taxes", type: "mc", points: 2, goal: "Choosing the deduction that saves you the most tax leaves more money for your future.",
      prompt: "Your itemized deductions are <strong>$9,800</strong>. The standard deduction is <strong>$16,100</strong>. What should you do?",
      choices: [
        "Take the standard deduction (it's larger)",
        "Itemize (it's always better)",
        "Take both",
        "Take neither",
      ],
      hint: "You pick ONE. Which lowers your taxable income more?",
      explain: "Choose the larger one. $16,100 is more than $9,800, so the standard deduction lowers your taxable income more." },
    { id: "c1", section: "credit", type: "mc", points: 2, goal: "Comparing loans by principal, rate and term keeps you from overpaying for a car, money that could be growing in your 401(k).",
      prompt: "What are the three basic parts of a loan?",
      choices: ["Principal, interest rate, and term", "Principal, credit score, and cosigner", "Mortgage, auto loan, and student loan", "Down payment, fees, and taxes"],
      hint: "How much you borrow, what it costs per year, and how long you have to pay it back.",
      explain: "Principal = amount borrowed, interest rate = the cost of borrowing, term = how long you have to repay." },
    { id: "c2", section: "credit", type: "mc", points: 2, goal: "Missing payments on a secured loan can cost you the car and hurt your credit, which makes every future loan cost more.",
      prompt: "Your car loan is a <strong>secured loan</strong>. Why is it less risky for the lender?",
      choices: [
        "The lender can take the car if you don't pay",
        "The lender can do a background check",
        "Secured loans have no interest",
        "Secured loans are always paid early",
      ],
      hint: "What is the loan “secured” by?",
      explain: "A secured loan is backed by collateral. If the borrower doesn't pay, the lender can take the collateral — for example, repossess the car." },
    { id: "c3", section: "credit", type: "mc", points: 2, goal: "Comparing APRs, not just interest rates, finds the cheapest loan, so less of your money goes to interest.",
      prompt: "The interest rate is 6.9%, but the <strong>APR</strong> is 7.3%. Why?",
      choices: [
        "APR includes fees, so it shows the full yearly cost",
        "APR is always lower than the interest rate",
        "APR is only for savings accounts",
        "The dealer made a mistake",
      ],
      hint: "Think about loans that have an origination fee.",
      explain: "APR adds fees (like origination fees) to the interest rate, so it is usually a bit higher and shows the true yearly cost." },
    { id: "c5", section: "credit", type: "mc", points: 2, goal: "Compound interest builds wealth when you invest and drains it when you carry debt. Multimillionaires stay on the investing side.",
      prompt: "When do you <strong>want</strong> compound interest (interest on interest)?",
      choices: [
        "When investing, not when borrowing",
        "When borrowing, not when investing",
        "Always",
        "Never",
      ],
      hint: "Compounding makes balances grow faster. Do you want money you OWE or money you OWN to grow faster?",
      explain: "Compounding makes balances grow faster. That's great for your investments, but it makes debts like credit cards grow faster too." },
    { id: "c6", section: "credit", type: "num", points: 5, checks: 2, goal: "Interest is the price of borrowing. The less you pay in interest, the more you can invest.", formulaHelp: "Simple interest: I = P × r × t (P = amount borrowed, r = rate as a decimal, t = years)",
      gen(R) {
        const P = R.step(4000, 12000, 500), rate = R.step(4.5, 9.5, 0.1), t = R.int(2, 5);
        const I = P * (rate / 100) * t;
        return {
          prompt: `Car loan: <strong>${R.money(P).replace(".00", "")}</strong> at <strong>${R.fmt(rate, 1)}% simple interest</strong> for <strong>${t} years</strong>. Find the <strong>interest</strong>.`,
          answer: I, unit: "$", decimals: 2, tol: 0.011,
          work: ["I = P × r × t", `I = ${R.money(P)} × ${R.fmt(rate / 100, 3)} × ${t} = <strong>${R.money(I)}</strong>`],
          diag(v) {
            if (near(v, P + I)) return "That's the total you pay back (principal + interest). The question asks for just the interest.";
            if (near(v, P * rate * t, 1)) return `Change the rate to a decimal first: ${R.fmt(rate, 1)}% = ${R.fmt(rate / 100, 3)}.`;
            if (near(v, P * (rate / 100))) return "That's one year of interest. Multiply by the number of years, t.";
            return "I = P × r × t, with r written as a decimal.";
          },
        };
      } },
    { id: "c7", section: "credit", type: "num", points: 5, checks: 2, goal: "Interest that piles up while you're in school means more debt later and less money to invest.", formulaHelp: "Compound interest: A = P(1 + r/n)<sup>nt</sup> (r = rate as a decimal, n = 12 for monthly, t = years)",
      gen(R) {
        const P = R.step(6000, 15000, 1000), rate = R.pick([3.6, 4.2, 4.5, 4.8, 5.4, 6]), t = R.int(3, 5);
        const A = P * Math.pow(1 + rate / 100 / 12, 12 * t);
        return {
          prompt: `Student loans: <strong>${R.money(P).replace(".00", "")}</strong> at <strong>${R.fmt(rate, 1)}%</strong>, <strong>compounded monthly</strong>. You pay nothing for <strong>${t} years</strong>. How much do you owe then?`,
          answer: A, unit: "$", decimals: 2, tol: 1.0,
          work: ["A = P(1 + r/n)<sup>nt</sup>", `P = ${R.money(P)}, r = ${R.fmt(rate / 100, 3)}, n = 12 (monthly), t = ${t}`,
            `A = ${R.money(P)}(1 + ${R.fmt(rate / 100, 3)}/12)<sup>12×${t}</sup> = ${R.money(P)}(${R.fmt(1 + rate / 1200, 5)})<sup>${12 * t}</sup>`, `A = <strong>${R.money(A)}</strong>`],
          diag(v) {
            if (near(v, P * Math.pow(1 + rate / 100, t), 1)) return "That compounds once a year. Monthly means n = 12: divide the rate by 12 and use 12 × t for the exponent.";
            if (near(v, P * Math.pow(1 + rate / 1200, t), 1)) return `The exponent is the number of times it compounds: n × t = 12 × ${t} = ${12 * t}.`;
            if (near(v, A - P, 1)) return "That's the interest only. The question asks how much you will owe in total.";
            if (near(v, P * (1 + (rate / 100) * t), 1)) return "That's simple interest. This loan compounds monthly: A = P(1 + r/n)^(nt).";
            if (v > A * 3) return `Write the rate as a decimal first: ${R.fmt(rate, 1)}% = ${R.fmt(rate / 100, 3)}.`;
            return "Use A = P(1 + r/n)^(nt) with n = 12.";
          },
        };
      } },
    { id: "s1", section: "data", type: "mc", points: 2, goal: "Comparing jobs by the numbers helps you choose a career that can make you a multimillionaire.",
      prompt: "Which column in a job-offer spreadsheet is <strong>quantitative</strong>?",
      choices: ["Starting salary", "Office zip code", "Company name", "Job title"],
      hint: "A quantitative variable is a number where it makes sense to find an average. Does an “average zip code” make sense?",
      explain: "You can find the average starting salary, so it is quantitative. A zip code is written with digits, but an average zip code means nothing, so it's categorical." },
    { id: "s10", section: "data", type: "mc", points: 2, goal: "Wealth works like this histogram: a few people end up far out on the right. Investing early is how you get there.",
      prompt: `The histogram shows the <strong>net worth of 1,000 retirees</strong>. <strong>Describe the shape</strong> of the distribution.<svg class="q-fig" viewBox="0 0 440 250" role="img" aria-label="Histogram: number of retirees by net worth at retirement, in millions of dollars. Bars from left to right: 380, 250, 150, 90, 60, 40, 30." style="display:block;width:100%;max-width:440px;height:auto;margin:8px 0"><line x1="58" x2="428" y1="200" y2="200" stroke="#94a3b8" stroke-opacity="0.35"/><text x="52" y="204" font-size="11" text-anchor="end" fill="currentColor">0</text><line x1="58" x2="428" y1="154" y2="154" stroke="#94a3b8" stroke-opacity="0.35"/><text x="52" y="158" font-size="11" text-anchor="end" fill="currentColor">100</text><line x1="58" x2="428" y1="107" y2="107" stroke="#94a3b8" stroke-opacity="0.35"/><text x="52" y="111" font-size="11" text-anchor="end" fill="currentColor">200</text><line x1="58" x2="428" y1="60" y2="60" stroke="#94a3b8" stroke-opacity="0.35"/><text x="52" y="64" font-size="11" text-anchor="end" fill="currentColor">300</text><line x1="58" x2="428" y1="14" y2="14" stroke="#94a3b8" stroke-opacity="0.35"/><text x="52" y="18" font-size="11" text-anchor="end" fill="currentColor">400</text><rect x="58.0" y="23.3" width="52.9" height="176.7" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1"/><rect x="110.9" y="83.8" width="52.9" height="116.2" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1"/><rect x="163.7" y="130.2" width="52.9" height="69.8" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1"/><rect x="216.6" y="158.2" width="52.9" height="41.9" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1"/><rect x="269.4" y="172.1" width="52.9" height="27.9" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1"/><rect x="322.3" y="181.4" width="52.9" height="18.6" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1"/><rect x="375.1" y="186.1" width="52.9" height="13.9" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1"/><text x="58.0" y="215" font-size="11" text-anchor="middle" fill="currentColor">0</text><text x="110.9" y="215" font-size="11" text-anchor="middle" fill="currentColor">0.5</text><text x="163.7" y="215" font-size="11" text-anchor="middle" fill="currentColor">1</text><text x="216.6" y="215" font-size="11" text-anchor="middle" fill="currentColor">1.5</text><text x="269.4" y="215" font-size="11" text-anchor="middle" fill="currentColor">2</text><text x="322.3" y="215" font-size="11" text-anchor="middle" fill="currentColor">2.5</text><text x="375.1" y="215" font-size="11" text-anchor="middle" fill="currentColor">3</text><text x="428.0" y="215" font-size="11" text-anchor="middle" fill="currentColor">3.5</text><line x1="58" x2="428" y1="200" y2="200" stroke="currentColor"/><text x="243" y="236" font-size="12" font-weight="600" text-anchor="middle" fill="currentColor">Net worth at retirement (millions of dollars)</text><text transform="translate(14 107) rotate(-90)" font-size="12" font-weight="600" text-anchor="middle" fill="currentColor">Number of retirees</text></svg>`,
      choices: ["Right skewed", "Left skewed", "Symmetric", "Uniform"],
      hint: "Find the long tail. A distribution is skewed toward the side where its long tail is.",
      explain: "Most retirees are on the left (lower net worth), and a few multimillionaires make a long tail to the right, so it is right skewed. That tail pulls the mean above the median." },
    { id: "s2", section: "data", type: "mc", points: 2, goal: "Following “gurus” instead of evidence is how people lose money. Smart investors check whether results could just be luck.",
      prompt: "A “stock guru” called the market right on <strong>8 of 12 days</strong>. A simulation of guessing gives a <strong>p-value of 0.19</strong>. What should you conclude?",
      choices: [
        "Not convincing: a guesser does this often",
        "Convincing: he can predict the market",
        "There's a 19% chance he can predict the market",
        "He was right 67% of the time, so follow him",
      ],
      hint: "A p-value is only “small” (convincing) if it's less than about 0.05. Is 0.19 small?",
      explain: "A p-value of 0.19 means a guesser gets 8 or more right about 19% of the time — that happens a lot. No convincing evidence. (And remember: nobody can reliably time the market!)" },
    { id: "s4", section: "data", type: "mc", points: 2, goal: "Knowing your normal range of spending lets you budget with confidence and invest the rest.",
      prompt: "Monthly grocery spending is <strong>Normal</strong>: mean <strong>$400</strong>, SD <strong>$50</strong>. About what percent of months are between <strong>$300 and $500</strong>?",
      choices: ["95%", "68%", "99.7%", "50%"],
      hint: "How many standard deviations away from the mean are $300 and $500? Use the 68–95–99.7 rule.",
      explain: "$300 and $500 are each $100 = 2 standard deviations from the mean. About 95% of values are within 2 SD of the mean, so a $500 grocery line covers almost every month." },
    { id: "s9", section: "data", type: "num", points: 5, checks: 2, goal: "Stocks drop some years. Knowing how often helps you stay calm and keep investing.", calcHelp: "ncdf", formulaHelp: "normalcdf(lower, upper, μ, σ) × 100. lower = the smaller number, upper = the bigger number. On the 🧮 Calculator, press normalcdf(, fill in the boxes, then Paste.",
      gen(R) {
        // the normal CDF (Abramowitz & Stegun 7.1.26 for erf; error under 0.0000002)
        const erf = (x) => { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
        const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
        const mu = 12, sd = R.pick([18, 19, 20]); // S&P 500 yearly returns since 1928: simple average about 12%, SD about 19–20%
        // always a lower and an upper bound: the share of years with a return between two numbers
        const [lo, hi, what] = R.pick([[-10, 0, "a loss of up to 10%"], [-20, 0, "a loss of up to 20%"], [0, 20, "a gain of up to 20%"], [10, 30, "a gain of 10% to 30%"], [-10, 10, "between a 10% loss and a 10% gain"]]);
        const p = Phi((hi - mu) / sd) - Phi((lo - mu) / sd);
        const ans = r2(p * 100);
        return {
          prompt: `Since 1928, the S&P 500's yearly return has been roughly <strong>Normal</strong>: mean <strong>${mu}%</strong>, SD <strong>${sd}%</strong>. In what <strong>percent of years</strong> would the return be <strong>between ${lo}% and ${hi}%</strong> (${what})?<br><span class="muted">lower = ${lo}, upper = ${hi}</span>`,
          answer: ans, unit: "%", decimals: 2, tol: 0.05,
          work: [`normalcdf(${lo}, ${hi}, ${mu}, ${sd}) = ${p.toFixed(4)}`, `${p.toFixed(4)} × 100 = <strong>${ans.toFixed(2)}%</strong>`],
          diag(v) {
            if (near(v, p, 0.002)) return "That's a decimal. Multiply by 100 to make it a percent.";
            if (near(v, -ans, 0.1)) return `Your lower and upper are switched. lower = ${lo} (the smaller number), upper = ${hi}.`;
            return `On the calculator: normalcdf(${lo}, ${hi}, ${mu}, ${sd}), then × 100.`;
          },
        };
      } },
    { id: "s5", section: "data", type: "mc", points: 2, goal: "Daily spending habits and savings go together. Small choices change how much you can invest.",
      prompt: "In 20 cities, fast-food restaurants and household savings have <strong>r = −0.66</strong>. Which is correct?",
      choices: [
        "Moderate, negative, linear, but it doesn't prove cause",
        "Strong, positive, linear",
        "More fast food will cause people to save less",
        "66% of fast-food eaters save less",
      ],
      hint: "The sign of r gives the direction, the size gives the strength. And correlation is not causation.",
      explain: "r is negative and about 0.66 in size, so the association is moderate and negative. Correlation alone never proves that one variable causes the other." },
    { id: "s6", section: "data", type: "mc", points: 2, goal: "Experience raises your pay, and more pay means more to invest. The slope shows what each year of experience is worth.",
      prompt: "Salary model: <strong>ŷ = 38,000 + 2,150x</strong> (x = years of experience). What does the <strong>slope</strong> mean?",
      choices: [
        "Each extra year adds about $2,150 to predicted salary",
        "Everyone earns $2,150 a year",
        "Each extra $1 adds 2,150 years of experience",
        "A new worker earns exactly $2,150",
      ],
      hint: "Slope = change in the response variable (y) for each 1-unit increase in the explanatory variable (x). Use the word “predicted.”",
      explain: "The slope 2,150 means the model predicts about $2,150 more salary, on average, for each additional year of experience." },
    { id: "s7a", part: "a", section: "data", type: "num", points: 2, checks: 2, goal: "A regression line predicts what someone like you should earn.", formulaHelp: "Predicted value: plug x into ŷ = 38,000 + 2,150x",
      gen(R) {
        const x = R.int(2, 9);
        const pred = 38000 + 2150 * x;
        let off = R.step(-6000, 6000, 50); if (Math.abs(off) < 1200) off = off < 0 ? -2350 : 2850;
        const actual = pred + off;
        return {
          _d: { x, pred, off, actual },
          prompt: `Salaries at a company follow the regression line <strong>ŷ = 38,000 + 2,150x</strong> (x = years of experience). A coworker has <strong>${x} years</strong> of experience and earns <strong>${R.money(actual).replace(".00", "")}</strong>. Find the coworker's <strong>predicted salary ŷ</strong>.`,
          answer: pred, unit: "$", decimals: 0, tol: 0.51,
          work: [`Predicted: ŷ = 38,000 + 2,150(${x}) = <strong>${R.money(pred).replace(".00", "")}</strong>`],
          diag(v) {
            if (near(v, 2150 * x, 0.51)) return "Don't forget to add the 38,000.";
            if (near(v, (38000 + 2150) * x, 0.51)) return "Multiply only 2,150 by x, then add 38,000.";
            if (near(v, actual, 0.51)) return "That's the actual salary. Plug the years into the equation to get the predicted salary.";
            return `Plug x = ${x} into ŷ = 38,000 + 2,150x.`;
          },
        };
      } },
    { id: "s7", part: "b", section: "data", type: "num", points: 3, checks: 2, uses: "s7a", goal: "Earning less than the model predicts is evidence for asking for a raise, and a raise means more to invest.", formulaHelp: "Residual = actual value − predicted value (ŷ)",
      gen(R) {
        const { x, pred, off, actual } = R.prev.s7a._d;
        return {
          prompt: `Same coworker: <strong>${x} years</strong> of experience, earns <strong>${R.money(actual).replace(".00", "")}</strong>, and the line is <strong>ŷ = 38,000 + 2,150x</strong>. Use the predicted salary to find the <strong>residual</strong>.`,
          answer: off, unit: "$", decimals: 2, tol: 0.011,
          work: [`Predicted: ŷ = 38,000 + 2,150(${x}) = ${R.money(pred).replace(".00", "")}`, `Residual = actual − predicted = ${R.money(actual).replace(".00", "")} − ${R.money(pred).replace(".00", "")} = <strong>${R.money(off).replace(".00", "")}</strong>`,
            off < 0 ? "Negative residual: this coworker earns LESS than the model predicts — time to ask for a raise!" : "Positive residual: this coworker earns MORE than the model predicts."],
          diag(v) {
            if (near(v, -off, 0.51)) return "Residual = actual − predicted. It looks like you did predicted − actual.";
            if (near(v, pred, 0.51)) return "That's the predicted salary. Now find actual − predicted.";
            if (near(v, actual - 2150 * x, 0.51)) return "Don't forget the 38,000 when you find the predicted salary.";
            return "First plug the years into the equation to get the predicted salary. Then do actual − predicted.";
          },
        };
      } },
    { id: "s8", section: "data", type: "num", points: 5, checks: 2, goal: "Scoring well above average can earn you a raise. More income means more money to invest.", formulaHelp: "z-score: z = (your score − mean) ÷ standard deviation",
      gen(R) {
        const mean = 80, sd = 8;
        let x = R.int(84, 99);
        const z = (x - mean) / sd;
        return {
          prompt: `Test scores: <strong>mean ${mean}</strong>, <strong>SD ${sd}</strong>. You scored <strong>${x}</strong>. Find your <strong>z-score</strong>.`,
          answer: z, unit: "", decimals: 2, tol: 0.0101,
          work: ["z = (score − mean) ÷ standard deviation", `z = (${x} − ${mean}) ÷ ${sd} = ${x - mean} ÷ ${sd} = <strong>${R.fmt(z, 2)}</strong>`,
            `Your score is ${R.fmt(z, 2)} standard deviations above the mean. Raise earned! 🎉`],
          diag(v) {
            if (near(v, x - mean, 0.01)) return "You found how many points above the mean. Now divide by the standard deviation.";
            if (near(v, -z)) return "Your score is above the mean, so the z-score should be positive.";
            if (near(v, x / sd)) return "Subtract the mean first: (score − mean) ÷ standard deviation.";
            return "z = (score − mean) ÷ standard deviation.";
          },
        };
      } },
    { id: "i1", section: "invest", type: "mc", points: 2, goal: "Saving keeps money safe; investing makes it grow. Multimillionaires invest.",
      prompt: "Which describes <strong>investing</strong>, not saving?",
      choices: [
        "Stocks and bonds: goes up and down, but grows more over time",
        "For short-term goals, like a phone next month",
        "No risk: the balance never goes down",
        "Money kept in checking",
      ],
      hint: "Saving = safe and short-term. Investing = some risk, long-term, higher average returns.",
      explain: "Investing uses stocks, bonds, and funds. Values go up and down, but over long periods investing has grown much faster than savings." },
    { id: "i2", section: "invest", type: "mc", points: 2, goal: "Money that grows slower than inflation loses buying power. Investing is how you beat inflation over time.",
      prompt: "Savings earns <strong>1%</strong> a year. Inflation is <strong>2%</strong> a year. Over time, the money will…",
      choices: ["buy less than it does today", "buy more than it does today", "buy exactly the same amount", "double every year"],
      hint: "Are prices going up faster or slower than the account?",
      explain: "Prices rise 2% a year but the money only grows 1%, so it loses purchasing power. That's why you invest to beat inflation." },
    { id: "i3", section: "invest", type: "mc", points: 2, goal: "Bull and bear markets both come and go. Investors who keep investing through the bear markets are the ones who become multimillionaires.",
      prompt: "Stock prices have been <strong>rising</strong> for months, and investors feel <strong>optimistic</strong>. What is this called?",
      choices: ["A bull market", "A bear market", "A recession", "A bond market"],
      hint: "A bull charges by throwing its horns UP. A bear swipes its paws DOWN.",
      explain: "A bull market is a long stretch of rising stock prices and optimism. A bear market is the opposite: prices fall 20% or more and investors are pessimistic." },
    { id: "i4", section: "invest", type: "mc", points: 2, goal: "Only exponential growth can turn monthly deposits into millions. Put your retirement money where it compounds.",
      prompt: "Which grows <strong>exponentially</strong>?",
      choices: [
        "$75 in an index fund earning 6% a year",
        "$10 in a jar, plus $10 each month",
        "$75 in checking with no interest",
        "A side job paying $3,000 a month",
      ],
      hint: "Exponential growth multiplies by the same factor each time. Linear growth adds the same amount each time.",
      explain: "Growing 6% a year means multiplying by 1.06 each year — a constant growth factor, so it's exponential. Adding $10 each month is linear." },
    { id: "i5", section: "invest", type: "mc", points: 2, goal: "Diversification spreads your money over many investments, so one company failing can't wipe out your retirement.",
      prompt: "Why is owning stocks of <strong>many different companies</strong> (plus some bonds) less risky than putting all your money in <strong>one company's stock</strong>?",
      choices: [
        "If one company does badly, it's only a small part of your money (diversification)",
        "Stocks of many companies can never lose money",
        "The government insures stocks like a bank account",
        "Owning more companies means you pay no taxes",
      ],
      hint: "Remember the jelly beans: choosing 1 bean vs. choosing 50.",
      explain: "That's diversification: losses in some investments are balanced by gains in others, so no single company can sink you. Mixing stocks and bonds (asset allocation) spreads the risk even more." },
    { id: "i6", section: "invest", type: "mc", points: 2, goal: "Bonds are the steadier part of a portfolio. Knowing how they react to interest rates helps you stay calm when markets move.",
      prompt: "You own a bond that pays <strong>3%</strong>. Interest rates rise, and new bonds now pay <strong>5%</strong>. What usually happens to the <strong>price</strong> of your 3% bond?",
      choices: [
        "It goes down, because new bonds pay more",
        "It goes up, because rates went up",
        "It stays the same, because bonds never change price",
        "It doubles",
      ],
      hint: "Would anyone pay full price for your 3% bond when they can buy a new one that pays 5%?",
      explain: "Bond prices and interest rates move in opposite directions. When rates rise, older bonds that pay less are worth less, so their prices fall. When rates fall, older bonds are worth more." },
    { id: "i7a", part: "a", section: "invest", type: "num", points: 2, checks: 2, goal: "The gain or loss in dollars is the first step to judging an investment.", formulaHelp: "Gain or loss = current value − amount paid (a loss is negative)",
      gen(R) {
        const C = R.pick([1200, 1500, 1850, 2000, 2400, 2750, 3000]);
        let pct = R.step(-25, 140, 0.5); if (Math.abs(pct) < 5) pct = 18.5;
        const V = r2(C * (1 + pct / 100) + R.pick([0.17, 0.43, 0.68, 0.91]));
        const g = r2(V - C);
        return {
          _d: { C, V },
          prompt: `You paid <strong>${R.money(C)}</strong> for a stock. It's now worth <strong>${R.money(V)}</strong>. Find your <strong>gain or loss in dollars</strong>. (A loss is negative.)`,
          answer: g, unit: "$", decimals: 2, tol: 0.011,
          work: [`Gain/loss = value today − cost = ${R.money(V)} − ${R.money(C)} = <strong>${R.money(g)}</strong>`],
          diag(v) {
            if (near(v, -g)) return g < 0 ? "The stock lost value, so the answer is negative. Do value today − cost." : "Do value today − cost, not cost − value today.";
            if (near(v, V)) return "That's the value today. Subtract what you paid.";
            if (near(v, V + C)) return "Subtract what you paid. Don't add it.";
            return "Gain or loss = value today − what you paid.";
          },
        };
      } },
    { id: "i7", part: "b", section: "invest", type: "num", points: 3, checks: 2, uses: "i7a", goal: "ROI tells you whether a decision is growing your wealth or losing money.", formulaHelp: "ROI = gain or loss ÷ amount paid × 100",
      gen(R) {
        const { C, V } = R.prev.i7a._d;
        const roi = ((V - C) / C) * 100;
        return {
          prompt: `Same stock: you paid <strong>${R.money(C)}</strong> and it's now worth <strong>${R.money(V)}</strong>. Use your gain or loss to find your <strong>ROI</strong> as a percent.`,
          answer: roi, unit: "%", decimals: 2, tol: 0.0101,
          work: ["ROI = (Value today − Cost) ÷ Cost × 100", `Gain/loss = ${R.money(V)} − ${R.money(C)} = ${R.money(V - C)}`, `ROI = ${R.money(V - C)} ÷ ${R.money(C)} × 100 = <strong>${R.fmt(roi, 2)}%</strong>`],
          diag(v) {
            if (near(v, V - C)) return "That's the gain/loss in dollars. ROI divides it by the cost and multiplies by 100.";
            if (near(v, ((V - C) / V) * 100)) return "Divide by what you paid (the cost), not the value today.";
            if (near(v, (V - C) / C, 0.0002)) return "Multiply by 100 to turn the decimal into a percent.";
            if (near(v, (V / C) * 100)) return "You did Value ÷ Cost × 100. Use (Value − Cost) ÷ Cost × 100 (or subtract 100 from your answer).";
            if (near(v, -roi)) return roi < 0 ? "The shares lost value, so the ROI is negative. Put a minus sign in front." : "The shares gained value, so the ROI is positive.";
            return "ROI = (Value today − Cost) ÷ Cost × 100.";
          },
        };
      } },
  ];
  const byId = {}; Q2.forEach((d) => (byId[d.id] = d));
  window.EXAM_QUESTIONS = window.EXAM_QUESTIONS.map((d) => byId[d.id] || d);
  // question 31 (i8): how much of an account came from compound growth (its own numbers). Its Retirement Day box and the finale
  // (in questions.js) still use the student's own plan.
  // question 32a: how much money went in. Question 32b (i8) uses the same numbers.
  const i8data = (R) => {
    const dep = R.pick([100, 150, 200, 250, 300, 350, 400, 450, 500]), rate = R.pick([6, 7, 8, 9, 10]), yrs = R.pick([20, 25, 30, 35, 40]);
    const who = R.pick(["Jordan", "Maya", "Luis", "Aaliyah", "Marcus", "Sofia"]), ri = rate / 100 / 12, nt = 12 * yrs;
    const fv = Math.round(dep * (Math.pow(1 + ri, nt) - 1) / ri);
    return { dep, rate, yrs, who, fv, dIn: dep * nt };
  };
  const i8a = window.EXAM_QUESTIONS.find((d) => d.id === "i8a");
  if (i8a) Object.assign(i8a, { stub: false, goal: "Knowing how much you actually put in shows how much compounding did for you.", formulaHelp: "Total money put in = amount each month × 12 × years",
    gen(R) {
      const D = i8data(R), { dep, rate, yrs, who, fv, dIn } = D;
      return {
        _d: D,
        prompt: `<strong>Compound growth:</strong> ${who} invested <strong>${R.money(dep)}</strong> every month for <strong>${yrs} years</strong> in an S&P 500 index fund that grew about ${rate}% a year. At the end, the account is worth <strong>${R.money(fv)}</strong>. How much money did <strong>${who} put in</strong> over the ${yrs} years?`,
        answer: dIn, unit: "$", decimals: 0, tol: 1,
        work: [`Money ${who} put in: ${R.money(dep)} × 12 months × ${yrs} years = <strong>${R.money(dIn)}</strong>`],
        diag(v) {
          if (near(v, dep * yrs, 1)) return "Money went in every month, so multiply by 12 months as well as the number of years.";
          if (near(v, dep * 12, 1)) return "That's one year. Multiply by the number of years too.";
          if (near(v, fv - dIn, 1)) return "That's the growth. This part asks for the money put in.";
          return `Money put in = ${R.money(dep)} × 12 × ${yrs}.`;
        },
      };
    } });
  const i8q = (R) => {
            const { dep, rate, yrs, who, fv, dIn } = R.prev.i8a._d, growth = fv - dIn;
            return {
              prompt: `<strong>Compound growth:</strong> ${who} invested <strong>${R.money(dep)}</strong> every month for <strong>${yrs} years</strong> at about ${rate}% a year, and the account is now worth <strong>${R.money(fv)}</strong>. Use the money ${who} put in to find how much came from <strong>compound growth</strong>.`,
              formulaHelp: "Growth from compounding = account value − total money put in",
              answer: growth, unit: "$", decimals: 0, tol: 1, tolNote: "Answers within $1 count as correct.",
              work: [`Money ${who} put in: ${R.money(dep)} × 12 months × ${yrs} years = ${R.money(dIn)}`,
                `Compound growth = account value − money put in`,
                `${R.money(fv)} − ${R.money(dIn)} = <strong>${R.money(growth)}</strong>`,
                `${who} put in ${R.money(dIn)}, and compounding added ${R.money(growth)}: ${Math.round(growth / fv * 100)}% of the account.`],
              diag(v) {
                if (near(v, dIn, 1)) return `That's the money ${who} put in. Subtract it from the account value to find the growth.`;
                if (near(v, fv, 1)) return "That's the whole account. Subtract the money put in to find just the growth.";
                if (near(v, fv - dep * yrs, 1)) return "Money went in every month, so multiply by 12 months as well as the number of years.";
                if (near(v, fv - dep * 12, 1)) return "Money went in every month for every year: multiply by 12 and by the number of years.";
                return `Money put in = ${R.money(dep)} × 12 × ${yrs}. Then subtract that from ${R.money(fv)}.`;
              },
            };
  };
  const i8 = window.EXAM_QUESTIONS.find((d) => d.id === "i8");
  // Day 2 stands on its own: no Retirement Day box from the student's Day 1 plan on this question
  if (i8) { i8.uses = "i8a"; const g0 = i8.gen; i8.gen = (R) => { const o = Object.assign(g0(R), i8q(R)); delete o.reveal; delete o.revealLocked; return o; }; }

  // Day 2 is in the order of the teacher's units (the files they uploaded), Unit 1 first. Only the order and the unit
  // headings change; every question stays the same. Each question keeps its place within its unit.
  const UNITS = [
    { id: "data", unit: 1, emoji: "📊", title: "Exploring Data", short: "Data", badge: "Data Detective", ids: ["s1", "s10", "s2"] },
    { id: "normal", unit: 2, emoji: "🔔", title: "Normal Distributions & the Empirical Rule", short: "Normal", badge: "Bell Curve Boss", ids: ["s4", "s9", "s8"] },
    { id: "regress", unit: 3, emoji: "📈", title: "Correlation & Regression", short: "Regression", badge: "Trend Spotter", ids: ["s5", "s6", "s7a", "s7"] },
    { id: "credit", unit: 4, emoji: "💳", title: "Credit Basics", short: "Credit", badge: "Credit Champion", ids: ["d1a", "d1", "c1", "c2", "c3", "c5", "c6", "c7"] },
    { id: "budget", unit: 5, emoji: "💰", title: "Budgeting Strategies", short: "Budget", badge: "Budget Boss", ids: ["b1", "b5", "b3", "b6"] },
    { id: "taxes", unit: 6, emoji: "🧾", title: "Taxes & Fundamentals of Algebra", short: "Taxes", badge: "Tax Pro", ids: ["t5", "t1", "t2", "t3a", "t3b", "t3c", "t3", "t4"] },
    { id: "invest", unit: 7, emoji: "🌱", title: "Investing & Exponential Functions", short: "Invest", badge: "Smart Investor", ids: ["i1", "i2", "i3", "i4", "i5", "i6", "i7a", "i7", "i8a", "i8"] },
  ];
  const oldSec = {}; (window.EXAM_SECTIONS || []).forEach((x) => (oldSec[x.id] = x));
  const unitOf = {}; UNITS.forEach((u) => u.ids.forEach((id) => (unitOf[id] = u.id)));
  const all = window.EXAM_QUESTIONS, ordered = [];
  UNITS.forEach((u) => u.ids.forEach((id) => { const d = all.find((x) => x.id === id); if (d) { d.section = u.id; ordered.push(d); } }));
  all.forEach((d) => { if (!unitOf[d.id]) ordered.push(d); }); // the Day 1 budget (not on Day 2) and anything not listed keep their chapter
  window.EXAM_QUESTIONS = ordered;
  window.EXAM_SECTIONS = UNITS.map((u) => ({ id: u.id, unit: u.unit, age: 18, emoji: u.emoji, title: u.title, short: u.short, badge: u.badge, story: "",
    tips: u.id === "invest" && oldSec.invest ? oldSec.invest.tips : undefined }));
})();
