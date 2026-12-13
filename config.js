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

  // Questions left off the exam to fit one class period (ids from questions.js). Delete an id to put it back.
  //   t1 progressive tax · t4 standard deduction · c1 parts of a loan · c2 secured loan · s1 quantitative variable
  //   s4 Normal 68-95 · s5 correlation · i1 saving vs. investing · i3 bull market · i6 bond prices
  //   t5 payroll tax · d1 student loan interest · t3 tax brackets · c6 simple interest · s9 normalcdf
  //   s7 residual · i7 ROI
  removeQuestions: ["t1", "t4", "c1", "c2", "s1", "s4", "s5", "i1", "i3", "i6", "t5", "d1", "t3", "c6", "s9", "s7", "i7"],

  // "Check" button on each question:
  //   maxChecks: 2  → right on the 1st check = full points,
  //                   right on the 2nd check = secondTryCredit × points.
  //   maxChecks: 1  → one check per question (no second try).
  //   maxChecks: 0  → no check buttons at all (a regular test).
  maxChecks: 0,
  secondTryCredit: 0.5,       // only used when wrongCheckPenalty is 0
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

  // Read-aloud voice for every student. Voices come from each student's device (Chromebook, Windows, Mac).
  // names: exact voice names to try first, in order (the teacher voice panel at the bottom of the page shows them).
  // gender: "male" or "female" — used when none of the names is on a device. rate: speed (1 = normal). pitch: 1 = normal.
  voice: { names: ["Microsoft Guy Online (Natural) - English (United States)", "Microsoft Andrew Online (Natural) - English (United States)", "Microsoft David - English (United States)", "Google UK English Male", "Alex", "Daniel"], gender: "male", rate: 0.95, pitch: 0.95 },
};
