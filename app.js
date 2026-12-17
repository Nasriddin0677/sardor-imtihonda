"use strict";

const bank = window.SARDOR_QUESTION_BANK;
if (!bank || !Array.isArray(bank.subjects) || !Array.isArray(bank.questions)) {
  throw new Error("Test savollari topilmadi. questions.js faylini tekshiring.");
}

const icons = ["Aa", "⚽", "🏃", "✦", "◉"];
const colors = [
  ["#eeeaff", "#7559c8"],
  ["#e8f7ef", "#26865b"],
  ["#fff1e5", "#d27a2c"],
  ["#e9f2ff", "#3973cb"],
  ["#fcecf1", "#c25179"],
];
const letters = ["A", "B", "C", "D"];

const homeScreen = document.querySelector("#home-screen");
const libraryScreen = document.querySelector("#library-screen");
const quizScreen = document.querySelector("#quiz-screen");
const resultScreen = document.querySelector("#result-screen");
const subjectGrid = document.querySelector("#subject-grid");
const answerList = document.querySelector("#answer-list");
const questionList = document.querySelector("#question-list");
const questionSearch = document.querySelector("#question-search");
const answerFeedback = document.querySelector("#answer-feedback");
const nextButton = document.querySelector("#next-question");
const progressTrack = document.querySelector(".progress-track");
const progressFill = document.querySelector("#progress-fill");
const quizFooterHint = document.querySelector("#quiz-footer-hint");

let activeSubject = null;
let currentQuestions = [];
let currentQuestionIndex = 0;
let correctCount = 0;
let selectedAnswer = null;
let reviewAnswers = [];

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function questionsForSubject(subjectId) {
  return bank.questions.filter((question) => question.subjectId === subjectId);
}

function renderSubjects() {
  const totalQuestions = bank.questions.length;
  document.querySelector("#total-question-count").textContent = totalQuestions.toLocaleString("uz-UZ");
  document.querySelector("#total-subject-count").textContent = bank.subjects.length.toLocaleString("uz-UZ");

  subjectGrid.replaceChildren(
    ...bank.subjects.map((subject, index) => {
      const card = document.createElement("article");
      const icon = document.createElement("span");
      const title = document.createElement("h3");
      const footer = document.createElement("div");
      const count = document.createElement("span");
      const open = document.createElement("span");
      const subjectQuestions = questionsForSubject(subject.id);
      const [tint, color] = colors[index % colors.length];

      card.className = "subject-card";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${subject.name}, ${subjectQuestions.length} ta savol`);
      icon.className = "subject-icon";
      icon.textContent = icons[index % icons.length];
      icon.setAttribute("aria-hidden", "true");
      icon.style.setProperty("--subject-tint", tint);
      icon.style.setProperty("--subject-color", color);
      title.textContent = subject.name;
      footer.className = "subject-card-footer";
      count.textContent = `${subjectQuestions.length} ta savol`;
      open.className = "subject-open";
      open.textContent = "Boshlash →";
      footer.append(count, open);
      card.append(icon, title, footer);
      card.addEventListener("click", () => openSubjectLibrary(subject));
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openSubjectLibrary(subject);
        }
      });
      return card;
    }),
  );
}

function showScreen(screen) {
  homeScreen.hidden = screen !== homeScreen;
  libraryScreen.hidden = screen !== libraryScreen;
  quizScreen.hidden = screen !== quizScreen;
  resultScreen.hidden = screen !== resultScreen;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openSubjectLibrary(subject) {
  activeSubject = subject;
  const questions = questionsForSubject(subject.id);
  document.querySelector("#library-subject-name").textContent = subject.name;
  document.querySelector("#library-question-count").textContent =
    subject.id === "yengil-atletika"
      ? `${questions.length} ta savol. Manba faylida 96-savol yo‘q.`
      : `${questions.length} ta savol`;
  questionSearch.value = "";
  renderQuestionLibrary();
  showScreen(libraryScreen);
}

function normalizeSearch(value) {
  return value
    .toLocaleLowerCase("uz-UZ")
    .replace(/[‘’`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function renderQuestionLibrary() {
  const questions = questionsForSubject(activeSubject.id);
  const searchTerm = normalizeSearch(questionSearch.value);
  const matches = questions.filter((question) => {
    if (!searchTerm) return true;
    return normalizeSearch(
      `${question.question} ${question.options.map((option) => option.text).join(" ")}`,
    ).includes(searchTerm);
  });

  document.querySelector("#search-summary").textContent = searchTerm
    ? `${questions.length} ta savoldan ${matches.length} tasi mos keldi`
    : `Barcha ${questions.length} ta savol va javob variantlari`;

  if (matches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-search";
    empty.textContent = "Bu so‘z bo‘yicha savol yoki javob varianti topilmadi.";
    questionList.replaceChildren(empty);
    return;
  }

  questionList.replaceChildren(
    ...matches.map((question, index) => {
      const card = document.createElement("article");
      const heading = document.createElement("div");
      const number = document.createElement("span");
      const prompt = document.createElement("h2");
      const options = document.createElement("ol");

      card.className = "library-question";
      heading.className = "library-question-heading";
      number.className = "library-question-number";
      number.textContent = String(question.number || index + 1).padStart(2, "0");
      prompt.className = "library-question-text";
      prompt.textContent = question.question;
      options.className = "library-options";
      question.options.forEach((option, optionIndex) => {
        const item = document.createElement("li");
        const letter = document.createElement("span");
        const answerText = document.createElement("span");
        item.className = `library-option${option.isCorrect ? " is-correct" : ""}`;
        letter.className = "library-option-letter";
        letter.textContent = letters[optionIndex];
        letter.setAttribute("aria-hidden", "true");
        answerText.className = "library-option-text";
        answerText.textContent = option.text;
        item.append(letter, answerText);
        if (option.isCorrect) {
          const label = document.createElement("span");
          label.className = "correct-answer-label";
          label.textContent = "To‘g‘ri javob";
          item.append(label);
        }
        options.append(item);
      });
      heading.append(number, prompt);
      card.append(heading, options);
      return card;
    }),
  );
}

function beginSubject(subject, questionCount) {
  activeSubject = subject;
  const subjectQuestions = questionsForSubject(subject.id);
  const amount = Math.min(questionCount || 20, subjectQuestions.length);
  currentQuestions = shuffle(subjectQuestions).slice(0, amount);
  currentQuestionIndex = 0;
  correctCount = 0;
  selectedAnswer = null;
  reviewAnswers = [];
  renderQuestion();
  showScreen(quizScreen);
}

function renderQuestion() {
  const question = currentQuestions[currentQuestionIndex];
  if (!question) {
    showResults();
    return;
  }

  selectedAnswer = null;
  document.querySelector("#quiz-subject-name").textContent = activeSubject.name;
  document.querySelector("#quiz-progress-label").textContent =
    `Savol ${currentQuestionIndex + 1} / ${currentQuestions.length}`;
  document.querySelector("#quiz-score").textContent = `${correctCount} to‘g‘ri`;
  document.querySelector("#question-number").textContent = `SAVOL ${currentQuestionIndex + 1}`;
  document.querySelector("#question-text").textContent = question.question;
  progressFill.style.width = `${(currentQuestionIndex / currentQuestions.length) * 100}%`;
  progressTrack.setAttribute(
    "aria-valuenow",
    String(Math.round((currentQuestionIndex / currentQuestions.length) * 100)),
  );
  answerFeedback.hidden = true;
  answerFeedback.className = "answer-feedback";
  answerFeedback.textContent = "";
  nextButton.hidden = true;
  quizFooterHint.hidden = false;
  nextButton.textContent =
    currentQuestionIndex === currentQuestions.length - 1 ? "Natijani ko‘rish" : "Keyingi savol →";

  const options = shuffle(question.options);
  answerList.replaceChildren(
    ...options.map((option, index) => {
      const button = document.createElement("button");
      const letter = document.createElement("span");
      const text = document.createElement("span");
      button.type = "button";
      button.className = "answer-option";
      letter.className = "answer-letter";
      letter.textContent = letters[index];
      letter.setAttribute("aria-hidden", "true");
      text.textContent = option.text;
      button.append(letter, text);
      button.addEventListener("click", () => selectAnswer(button, option, options));
      return button;
    }),
  );
}

function selectAnswer(button, chosenOption, options) {
  if (selectedAnswer) return;

  selectedAnswer = chosenOption;
  const correctOption = options.find((option) => option.isCorrect);
  const isCorrect = chosenOption.isCorrect;
  if (isCorrect) correctCount += 1;

  const buttons = [...answerList.querySelectorAll(".answer-option")];
  buttons.forEach((answerButton, index) => {
    answerButton.disabled = true;
    if (options[index].isCorrect) answerButton.classList.add("is-correct");
  });
  if (!isCorrect) button.classList.add("is-wrong");

  answerFeedback.hidden = false;
  answerFeedback.classList.add(isCorrect ? "is-correct" : "is-wrong");
  answerFeedback.textContent = isCorrect
    ? "To‘g‘ri javob! Barakalla."
    : `Noto‘g‘ri javob. To‘g‘ri javob: ${correctOption.text}`;
  quizFooterHint.hidden = true;
  nextButton.hidden = false;
  document.querySelector("#quiz-score").textContent = `${correctCount} to‘g‘ri`;
  reviewAnswers.push({
    question: currentQuestions[currentQuestionIndex],
    selected: chosenOption.text,
    correct: correctOption.text,
    isCorrect,
  });
}

function showResults() {
  const percent = Math.round((correctCount / currentQuestions.length) * 100);
  document.querySelector("#result-percent").textContent = `${percent}%`;
  document.querySelector("#result-correct").textContent = String(correctCount);
  document.querySelector("#result-total").textContent = String(currentQuestions.length);
  document.querySelector("#result-title").textContent =
    percent === 100 ? "Mukammal natija!" : percent >= 70 ? "Ajoyib natija!" : "Yaxshi urinish!";
  document.querySelector("#result-message").textContent = `${activeSubject.name} fanidan testingiz yakunlandi.`;

  const reviewList = document.querySelector("#review-list");
  reviewList.replaceChildren(
    ...reviewAnswers.map((answer, index) => {
      const item = document.createElement("article");
      const question = document.createElement("p");
      item.className = `review-item ${answer.isCorrect ? "review-correct" : "review-wrong"}`;
      question.className = "review-question";
      question.textContent = `${index + 1}. ${answer.question.question}`;
      item.append(question);
      if (!answer.isCorrect) {
        const selected = document.createElement("p");
        selected.className = "review-answer";
        selected.append(document.createTextNode("Sizning javobingiz: "));
        const selectedText = document.createElement("strong");
        selectedText.textContent = answer.selected;
        selected.append(selectedText);
        item.append(selected);
      }
      const correct = document.createElement("p");
      correct.className = "review-answer";
      correct.append(document.createTextNode("To‘g‘ri javob: "));
      const correctText = document.createElement("strong");
      correctText.textContent = answer.correct;
      correct.append(correctText);
      item.append(correct);
      return item;
    }),
  );
  showScreen(resultScreen);
}

document.querySelector("#back-to-home").addEventListener("click", () => showScreen(homeScreen));
document.querySelector("#library-back").addEventListener("click", () => showScreen(homeScreen));
document.querySelector("#top-search-button").addEventListener("click", () => {
  if (!homeScreen.hidden) {
    document.querySelector("#subjects-heading").scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (libraryScreen.hidden && activeSubject) openSubjectLibrary(activeSubject);
  window.setTimeout(() => {
    questionSearch.scrollIntoView({ behavior: "smooth", block: "center" });
    questionSearch.focus({ preventScroll: true });
  }, 50);
});
document.querySelector("#choose-another").addEventListener("click", () => showScreen(homeScreen));
document.querySelector("#retry-test").addEventListener("click", () =>
  beginSubject(activeSubject, currentQuestions.length),
);
document.querySelector("#start-subject-test").addEventListener("click", () =>
  beginSubject(activeSubject, 20),
);
questionSearch.addEventListener("input", renderQuestionLibrary);
nextButton.addEventListener("click", () => {
  currentQuestionIndex += 1;
  renderQuestion();
});

renderSubjects();
