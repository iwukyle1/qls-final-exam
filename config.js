/* =====================================================================
   Teacher settings — edit these, commit, and GitHub Pages updates.
   ===================================================================== */
window.EXAM_CONFIG = {
  title: "The Multimillionaire Journey",
  subtitle: "QLS Final Exam",
  course: "Transitional Math QLS Final Exam",
  teacher: "Mr. Stern",

  // "It should take about __ minutes" on the start page (there is no timer).
  examMinutes: 50,

  // Two class periods, two pages: Day 1 (index.html) is the start pages and every life choice (1 point each for
  // answering). Day 2 (day2.html) is the graded questions and the submit button. Students use the same computer and
  // browser both days, since their work is saved there. Set to false for one page with the life choices mixed in.
  twoDays: true,

  // Questions left off the exam (ids from questions.js). Delete an id to put it back.
  //   s2 p-value ("stock guru")
  removeQuestions: ["s2"],

  // Two separate grades: Day 1 is out of day1Points (1 point per life choice + 5 for the budget); Day 2 is a percent.
  day1Points: 33,
  // IEP/504 "Fewer questions" accommodation: Day 2 questions removed for those students (Day 1 is never shortened).
  //   t2 tax-bracket myth (t3 tests brackets)   c5 when compound interest helps (i4 tests it)
  //   c7 unsubsidized-loan interest (c6 tests interest)   s9 normalcdf (s4 tests the Normal curve)   i6 bond prices
  fewerQuestions: ["t2", "c5", "c7", "s9", "i6"],

  // "Check" button on each question:
  //   maxChecks: 2  → right on the 1st check = full points,
  //                   right on the 2nd check = secondTryCredit × points.
  //   maxChecks: 1  → one check per question (no second try).
  //   maxChecks: 0  → no check buttons at all (a regular test).
  maxChecks: 0,
  secondTryCredit: 0.5,       // only used when wrongCheckPenalty is 0
  // Partial credit on Day 2 calculation questions (share of the question's points):
  partialRounding: 0.75,      // the right answer, rounded to fewer decimal places than asked
  partialClose: 0.5,          // an answer within partialClosePct of the right answer
  partialClosePct: 0.01,      // 0.01 = within 1%
  wrongCheckPenalty: 1,       // points taken off the score for each wrong check (a correct check costs nothing)

  showFormulaSheet: true,     // 📐 Formula sheet button
  showKeyAfterSubmit: true,   // after submitting, show the correct answers + work on screen
  printKey: false,            // also put the correct answers on the printout / PDF

  // Staying on the exam: students must stay in full screen and may not open another
  // tab or window. Each time they leave (new tab, new window, another app, or exiting
  // full screen), it's recorded and points come off their score.
  leavePenalty: 2,            // points taken off each time a student leaves the exam
  maxLeavePenalty: 20,        // the most that can be taken off in total
  escPenalty: 1,              // points taken off each time a student presses the Esc key during the exam
  maxEscPenalty: 10,          // the most that can be taken off for Esc in total
  requireFullscreen: true,    // ask for full screen (skipped on devices that can't do it)

  // "Teacher reset" box at the bottom of the page: erases a student's exam on that computer
  // (for example, if they need to retake it). Only a scrambled version (SHA-256 of "qls-reset:" + the code)
  // is stored here, so the code can't be read from this public file. To change it, ask for a new resetPinHash.
  resetPinHash: "c115c1cdd3fd6c74868c92047c9cc88299b8377903c6e1173dbc3f729434fa6e",

  // Accommodations (IEP / 504) code. Only a scrambled version (SHA-256 of "qls-acc:" + the code) is stored here,
  // so the code itself can't be read from this public file. The teacher types the code to unlock the panel.
  // To change it, ask for a new accPinHash.
  accPinHash: "9af2623bad8b7da237d4f2101198b882f7fbfe32d75c1b88b0567dd613061a1f",

  // Teacher "exit full screen" code: lets the teacher take a student's computer out of full screen during the exam
  // without it counting as leaving (for that day only). Only a scrambled version (SHA-256 of "qls-fs:" + the code in
  // lowercase) is stored here. To change it, ask for a new fsOffPinHash.
  fsOffPinHash: "22126e05770839a92a1319886bbefee04254d3254faf28c3fcfde6df250ceafb",

  // Teacher "refresh" code (Day 2): lets the teacher reload a student's page (for example when buttons stop working)
  // without it counting as leaving the exam. Only a scrambled version (SHA-256 of "qls-rf:" + the code in lowercase)
  // is stored here. To change it, ask for a new refreshPinHash.
  refreshPinHash: "5c9702116fefaffbb3cd054a3e654169f1bb551c55f8e2f5dd375b77d31e3656",
  // Day 2 "Restore points (teacher)" button: each use gives back the points from the student's most recent
  // counted leave (for example, a computer crash). Only a fingerprint of the code is stored here.
  restorePinHash: "59be5a1a68450bc6b4ed943d869958a236a126ae6ac52ef01238b3bda0098238",

  // Read-aloud voice for every student. Voices come from each student's device (Chromebook, Windows, Mac).
  // names: exact voice names to try first, in order (the teacher voice panel at the bottom of the page shows them).
  // gender: "male" or "female" — used when none of the names is on a device. rate: speed (1 = normal). pitch: 1 = normal.
  voice: { names: ["Microsoft Guy Online (Natural) - English (United States)", "Microsoft Andrew Online (Natural) - English (United States)", "Microsoft David - English (United States)", "Google UK English Male", "Alex", "Daniel"], gender: "male", rate: 0.95, pitch: 0.95 },
};
