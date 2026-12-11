/* =====================================================================
   Teacher settings — edit these, commit, and GitHub Pages updates.
   ===================================================================== */
window.EXAM_CONFIG = {
  title: "The Multimillionaire Journey",
  subtitle: "QLS Final Exam",
  course: "Transitional Math QLS Final Exam · Argo Community High School",
  teacher: "Mr. Stern",

  // Countdown shown at the top of the page. It only warns students;
  // it never submits the exam for them.
  examMinutes: 50,

  // "Check" button on each question:
  //   maxChecks: 2  → right on the 1st check = full points,
  //                   right on the 2nd check = secondTryCredit × points.
  //   maxChecks: 1  → one check per question (no second try).
  //   maxChecks: 0  → no check buttons at all (a regular test).
  maxChecks: 2,
  secondTryCredit: 0.5,

  showFormulaSheet: true,     // 📐 Formula sheet button
  showKeyAfterSubmit: true,   // after submitting, show the correct answers + work on screen
  printKey: false,            // also put the correct answers on the printout / PDF

  // Typed in the "Teacher reset" box at the bottom of the page to erase a
  // student's exam on that computer (for example, if they need to retake it).
  teacherPin: "3376",
};
