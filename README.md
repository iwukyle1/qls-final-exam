# The Multimillionaire Journey — Transitional Math QLS Final Exam

An interactive, self-grading final exam for Transitional Math QLS (Illinois). Any teacher at any school is welcome to use it.
Created by Kyle Stern.

Students live out the steps to becoming a multimillionaire, from graduation to retirement day.

- **Choose a career** at the start: electrician, carpenter, HVAC, police officer, teacher, medical assistant, IT help desk, cosmetologist, retail manager — or **My own career**, where the student picks any of the 831 careers in the BLS **Occupational Outlook Handbook** (`ooh.js`). Pay once trained is the BLS 2025 national median pay, and student debt comes from the career's typical entry-level education. Career pay doesn't start until the student finishes school: until then they work a part-time job at the Illinois minimum wage ($15/hour, `EXAM_SCHOOL_JOB`) or a side hustle, which is what their first-paycheck math uses. Paid apprentices earn apprentice pay from the start. Each career also has a **training path with typical student debt** (for example, bachelor's ≈ $29,500, law ≈ $130,000, medical ≈ $215,000) and an estimated salary once trained. The estimate rules (`EXAM_PAY_GUESS`, `EXAM_PATHS`) are at the top of `questions.js`, with sources.
- **7 chapters on a journey map:** 💼 First Paycheck (age 18, 12 pts) · 🏠 Plan Your Budget & Your Debt (19, 17) · 🧾 Tax Season (20, 11) · 🚗 First Car & Credit (21, 18) · 📈 Level Up With Data (24, 20) · 🌱 Start Investing (25, 17) · 🏖️ Retirement Day (67, 5).
- **Two class periods, two pages, two grades.** Day 1 (`day1.html`): the start pages, every life choice (1 point each just for answering; they can't be wrong) and the budget plan (5 points, the one graded Day 1 question). Day 1 is out of 33 (28 life choices + the budget). Day 2 (`day2.html`): 31 graded questions, 98 points (82 with the IEP/504 "Fewer questions" accommodation, set by `fewerQuestions` in config.js), graded as a percent. Students use the same computer and browser both days (work is saved there). A student who misses Day 1 can still take Day 2. `removeQuestions` in config.js leaves questions off (the p-value question for now); `twoDays: false` puts everything on one page.
- **Budget plan with student loans (5 pts):** students give every dollar of their take-home pay a job, pay at least the 10-year loan payment, cover minimum needs (Chicago area, 2026: rent & utilities $1,100, food $400, transportation $350, phone & internet $100, growing with inflation and scaled down for low take-home pay), and save at least 10%. Points: balanced budget 2, loan payment 1, needs 1, savings 1. A live counter shows money left to assign and when they'd be debt-free. Minimums are in `EXAM_BUDGET_RULES`.
- Chapters turn green on the map as they're finished.
- **Badges:** a chapter badge for 80% or better (Paycheck Pro, Budget Boss, Tax Pro, Credit Champion, Data Detective, Smart Investor, Multimillionaire).
- **Retirement age:** students choose when they'll retire (55–71). It sets the Retirement Day chapter, their final 401k calculation, and the finale.
- **Warren Buffett's advice** in the investing chapter (start early, low-cost S&P 500 index fund, watch fees, be patient), from his Berkshire Hathaway shareholder letters (1988, 2013, 2017). Two investing questions use his 90/10 advice and his $1 million bet against hedge funds.
- **No student names are collected.** Answers save automatically in the browser, and students can change any answer until they submit (graded on the answer showing at submission).
- **Retirement Day finale** after submitting: their story recap, badges, grade, and a multimillionaire calculator.
- **Every student gets different numbers** on the calculation questions, and the multiple-choice answers are shuffled. The printout shows a *version code*.
- **No Check button** (`maxChecks: 0`): it works like a regular test, and every answer is graded when the student submits.
- **One question at a time** for every student, with Back/Next and a jump menu. After submitting, everything shows at once for review.
- **Built-in graphing calculator** (`calc.js`, works like a TI-84: Ans, powers, roots, logs, nCr, lists L1/L2, 1-Var Stats, LinReg, normalcdf, invNorm, binompdf/cdf, Y= graphing with TRACE). Its button appears only on calculation questions.
- Progress bar, formula sheet, autosave, and save codes to switch devices. (No timer.)
- **Submit & print** grades and locks the exam and opens the print window (students choose *Save as PDF*). The printout has the grade by part and every answer with ✓/✗.
- After submitting, students see the answer key with worked solutions and a "multimillionaire plan" calculator.

## Putting it on GitHub Pages
1. Create a new repository (for example `qls-final-exam`).
2. Upload every file in this folder (`day1.html`, `day2.html`, `style.css`, `app.js`, `questions.js`, `config.js`, `README.md`).
3. **Settings → Pages →** Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)` → Save.
4. In a minute or two the exam is live at `https://<your-username>.github.io/qls-final-exam/`.

## Teacher settings (`config.js`)
- `examMinutes` — the "should take about __ minutes" number on the start page (there is no timer).
- `maxChecks` — `0` (default, no Check buttons), or `1`/`2` to turn Check buttons back on.
- `wrongCheckPenalty` — points off the score for each wrong check (default `1`; a correct check costs nothing). Set to `0` to use `secondTryCredit` instead.
- `secondTryCredit` — credit for a correct 2nd check when `wrongCheckPenalty` is `0` (default `0.5`).
- `showKeyAfterSubmit` — show correct answers + work on screen after submitting. Set to `false` if later periods might see a classmate's screen.
- `printKey` — also print the correct answers on the PDF (default `false`).
- `resetPinHash` / `accPinHash` — scrambled (SHA-256) versions of the Teacher reset code and the IEP/504 accommodations code. The codes themselves aren't stored in these public files.
- **IEP/504 accommodations** (behind the accommodations code): extended time, breaks, no points off for leaving, the formula on each calculation question (everyone else gets only the 📐 formula sheet and decides which formula fits), fewer answer choices, fewer questions (one multiple-choice question removed per chapter; the grade is out of the points left), no points off for wrong checks, and extra checks (twice as many).

## Editing questions (`questions.js`)
Chapters, stories, badges, and careers are at the top of the file. Multiple choice: the **first** choice in the list is the correct one (the site shuffles them).
Calculation questions use a `gen(R)` function that makes random numbers and returns the answer, the worked solution, and hints for common mistakes.

## Good to know
Work is saved in each student's browser. A student who clears their browser data could start over with new numbers. The printout shows the submit time and version code, so you can spot a retake.
