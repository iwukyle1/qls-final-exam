# The Multimillionaire Journey — Transitional Math QLS Final Exam

An interactive, self-grading final exam for Transitional Math QLS (Illinois). Any teacher at any school is welcome to use it.
Created by Kyle Stern.

Students live out the steps to becoming a multimillionaire, from graduation to retirement day.

- **Choose a career** at the start: electrician, carpenter, HVAC, police officer, teacher, medical assistant, IT help desk, cosmetologist, retail manager — or **My own career**, where the student types any career and the site estimates a realistic starting job and pay for an 18-year-old (for example, Nurse → certified nursing assistant at $18.50/hour). That pay shows up in their paycheck math. Each career also has a **training path with typical student debt** (for example, bachelor's ≈ $29,500, law ≈ $130,000, medical ≈ $215,000) and an estimated salary once trained. The estimate rules (`EXAM_PAY_GUESS`, `EXAM_PATHS`) are at the top of `questions.js`, with sources.
- **7 chapters on a journey map:** 💼 First Paycheck (age 18, 12 pts) · 🏠 Plan Your Budget & Your Debt (19, 17) · 🧾 Tax Season (20, 11) · 🚗 First Car & Credit (21, 18) · 📈 Level Up With Data (24, 20) · 🌱 Start Investing (25, 17) · 🏖️ Retirement Day (67, 5).
- **32 questions, 100 points:** 20 multiple choice (2 pts each) + 11 calculations (5 pts each) + a budget plan (5 pts), built for about 50 minutes.
- **Budget plan with student loans (5 pts):** students give every dollar of their take-home pay a job, pay at least the 10-year loan payment, cover minimum needs (rent $1,000, food $350, transportation $250, phone $80), and save at least 10%. Points: balanced budget 2, loan payment 1, needs 1, savings 1. A live counter shows money left to assign and when they'd be debt-free. Minimums are in `EXAM_BUDGET_RULES`.
- Correct checks trigger a cheer and a burst of money confetti. Chapters turn green on the map as they're finished.
- **Badges:** a chapter badge for 80% or better (Paycheck Pro, Budget Boss, Tax Pro, Credit Champion, Data Detective, Smart Investor, Multimillionaire).
- **Retirement age:** students choose when they'll retire (60–71). It sets the Retirement Day chapter, their final 401k calculation, and the finale.
- **Warren Buffett's advice** in the investing chapter (start early, low-cost S&P 500 index fund, watch fees, be patient), from his Berkshire Hathaway shareholder letters (1988, 2013, 2017). Two investing questions use his 90/10 advice and his $1 million bet against hedge funds.
- **No student names are collected.** Answers save automatically in the browser, and students can change any answer until they submit (graded on the answer showing at submission; a wrong check still lowers that question to half credit).
- **Retirement Day finale** after submitting: their story recap, badges, grade, and a multimillionaire calculator.
- **Every student gets different numbers** on the calculation questions, and the multiple-choice answers are shuffled. The printout shows a *version code*.
- **Check button** on each question: right on the 1st check = full points; right on the 2nd check = half points. Unchecked answers are graded at submission.
- Mistake-specific hints after a wrong check (for example, "change 7.65% to 0.0765 first").
- Progress bar, formula sheet, autosave, and save codes to switch devices. (No timer.)
- **Submit & print** grades and locks the exam and opens the print window (students choose *Save as PDF*). The printout has the grade by part and every answer with ✓/✗.
- After submitting, students see the answer key with worked solutions and a "multimillionaire plan" calculator.

## Putting it on GitHub Pages
1. Create a new repository (for example `qls-final-exam`).
2. Upload every file in this folder (`index.html`, `style.css`, `app.js`, `questions.js`, `config.js`, `README.md`).
3. **Settings → Pages →** Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)` → Save.
4. In a minute or two the exam is live at `https://<your-username>.github.io/qls-final-exam/`.

## Teacher settings (`config.js`)
- `examMinutes` — the "should take about __ minutes" number on the start page (there is no timer).
- `maxChecks` — `2` (default), `1`, or `0` to turn the Check buttons off for a traditional test.
- `secondTryCredit` — credit for a correct 2nd check (default `0.5`).
- `showKeyAfterSubmit` — show correct answers + work on screen after submitting. Set to `false` if later periods might see a classmate's screen.
- `printKey` — also print the correct answers on the PDF (default `false`).
- `teacherPin` — PIN for **Teacher reset** at the bottom of the page (erases the exam on that computer so a student can retake it with new numbers). Change it before you publish; anyone who reads the code can see it.

## Editing questions (`questions.js`)
Chapters, stories, badges, and careers are at the top of the file. Multiple choice: the **first** choice in the list is the correct one (the site shuffles them).
Calculation questions use a `gen(R)` function that makes random numbers and returns the answer, the worked solution, and hints for common mistakes.

## Good to know
Work is saved in each student's browser. A student who clears their browser data could start over with new numbers. The printout shows the submit time and version code, so you can spot a retake.
