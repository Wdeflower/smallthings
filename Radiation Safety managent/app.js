(function () {
  "use strict";

  const questions = window.QUESTIONS || [];
  const allIds = questions.map((q) => q.category + "-" + q.number);
  const appConfig = window.APP_CONFIG || {
    categories: [
      { id: 1, name: "安全与防护基础" },
      { id: 2, name: "法律法规" },
    ],
  };

  const state = {
    category: 0,
    type: 0,
    reviewWrong: false,
    index: 0,
    submitted: false,
    answers: loadState(),
  };

  const els = {
    categoryTabs: document.getElementById("categoryTabs"),
    typeTabs: document.getElementById("typeTabs"),
    questionGrid: document.getElementById("questionGrid"),
    typeBadge: document.getElementById("typeBadge"),
    categoryBadge: document.getElementById("categoryBadge"),
    questionIndex: document.getElementById("questionIndex"),
    questionText: document.getElementById("questionText"),
    options: document.getElementById("options"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    submitBtn: document.getElementById("submitBtn"),
    resetBtn: document.getElementById("resetBtn"),
    reviewWrongBtn: document.getElementById("reviewWrongBtn"),
    resultPanel: document.getElementById("resultPanel"),
    answeredCount: document.getElementById("answeredCount"),
    remainingCount: document.getElementById("remainingCount"),
    scoreValue: document.getElementById("scoreValue"),
    progressFill: document.getElementById("progressFill"),
    progressText: document.getElementById("progressText"),
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(appConfig.storageKey || "radiation-quiz-answers");
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function persist() {
    try {
      localStorage.setItem(appConfig.storageKey || "radiation-quiz-answers", JSON.stringify(state.answers));
    } catch (error) {
      // Storage can be unavailable when opening the page directly from disk.
    }
  }

  function filteredQuestions() {
    return questions.filter((q) => {
      if (state.category && q.category !== state.category) return false;
      if (state.type && q.type !== state.type) return false;
      if (state.reviewWrong) {
        const user = state.answers[q.category + "-" + q.number] || [];
        if (user.length && isCorrect(q, user)) return false;
      }
      return true;
    });
  }

  function isCorrect(q, user) {
    const expected = q.answer.slice().sort().join("");
    const actual = user.slice().sort().join("");
    return actual === expected && actual.length > 0;
  }

  function currentList() {
    return filteredQuestions();
  }

  function currentQuestion() {
    return currentList()[state.index] || null;
  }

  function qid(q) {
    return q.category + "-" + q.number;
  }

  function answerFor(q) {
    return state.answers[qid(q)] || [];
  }

  function setCategory(value) {
    state.category = Number(value);
    state.index = 0;
    render();
  }

  function setType(value) {
    state.type = value === 0 ? 0 : String(value);
    state.index = 0;
    render();
  }

  function initTabs() {
    els.categoryTabs.innerHTML = "";
    const categories = [{ id: 0, name: "全部" }, ...appConfig.categories];
    categories.forEach((category) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.category = String(category.id);
      btn.textContent = category.name;
      els.categoryTabs.appendChild(btn);
    });

    els.typeTabs.innerHTML = "";
    [
      { id: 0, name: "全部" },
      { id: "single", name: "单选题" },
      { id: "multiple", name: "多选题" },
    ].forEach((type) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.type = String(type.id);
      btn.textContent = type.name;
      els.typeTabs.appendChild(btn);
    });
  }

  function categoryName(id) {
    if (!id) return "全部题库";
    const category = appConfig.categories.find((item) => item.id === id);
    return category ? category.name : "题库";
  }

  function goToIndex(index) {
    const list = currentList();
    if (index < 0 || index >= list.length) return;
    state.index = index;
    render();
    document.querySelector(".question-card").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function chooseOption(letter) {
    const q = currentQuestion();
    if (!q || state.submitted) return;
    const id = qid(q);
    const selected = state.answers[id] || [];
    if (q.type === "single") {
      state.answers[id] = selected[0] === letter ? [] : [letter];
    } else {
      state.answers[id] = selected.includes(letter)
        ? selected.filter((item) => item !== letter)
        : [...selected, letter].sort();
    }
    persist();
    render();
  }

  function submit() {
    if (state.submitted) return;
    const list = currentList();
    if (!list.length) return;
    const unanswered = list.filter((q) => !(state.answers[qid(q)] || []).length).length;
    if (unanswered > 0) {
      const ok = window.confirm(
        "还有 " + unanswered + " 题未作答，提交后未答题将按错误计入。是否继续提交？"
      );
      if (!ok) return;
    }
    state.submitted = true;
    state.reviewWrong = false;
    render();
    document.querySelector(".quiz-area").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function reset() {
    if (
      window.confirm("确定要清空当前答题进度并重新开始吗？")
    ) {
      state.answers = {};
      state.submitted = false;
      state.reviewWrong = false;
      state.index = 0;
      persist();
      render();
    }
  }

  function toggleReviewWrong() {
    if (!state.submitted) return;
    state.reviewWrong = !state.reviewWrong;
    state.index = 0;
    render();
  }

  function renderTabs() {
    els.categoryTabs.querySelectorAll("button").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.category) === state.category);
    });
    els.typeTabs.querySelectorAll("button").forEach((btn) => {
      const value = btn.dataset.type === "0" ? 0 : btn.dataset.type;
      btn.classList.toggle("is-active", value === state.type);
    });
  }

  function renderGrid() {
    const list = currentList();
    els.questionGrid.innerHTML = "";
    list.forEach((q, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = q.number;
      btn.title = "第 " + q.number + " 题";
      const id = qid(q);
      const user = state.answers[id] || [];
      if (index === state.index) btn.classList.add("is-current");
      else if (state.submitted && user.length) {
        btn.classList.add(isCorrect(q, user) ? "is-correct" : "is-wrong");
      } else if (user.length) {
        btn.classList.add("is-answered");
      }
      btn.addEventListener("click", () => goToIndex(index));
      els.questionGrid.appendChild(btn);
    });
  }

  function optionMarkup(q) {
    const user = answerFor(q);
    const correct = new Set(q.answer);
    const letters = q.options.map((_, index) => String.fromCharCode(65 + index));
    const optionImages = q.optionImages || (q.imageOptions ? q.options : null);

    return q.options
      .map((option, index) => {
        const letter = letters[index];
        const selected = user.includes(letter);
        const isCorrectOption = state.submitted && correct.has(letter);
        const isWrongOption = state.submitted && selected && !correct.has(letter);
        const classes = ["option"];
        if (selected) classes.push("is-selected");
        if (isCorrectOption) classes.push("is-correct");
        if (isWrongOption) classes.push("is-wrong");
        if (state.submitted) classes.push("is-disabled");

        let content = "";
        if (optionImages && optionImages[index]) {
          content +=
            '<img class="option-image" src="' +
            escapeHtml(optionImages[index]) +
            '" alt="选项 ' +
            letter +
            '" />';
        }
        if (!q.imageOptions) {
          content += '<span class="option-content">' + escapeHtml(option) + "</span>";
        }

        let result = "";
        if (isCorrectOption) {
          result =
            '<span class="option-result"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"></path></svg>正确答案</span>';
        } else if (isWrongOption) {
          result =
            '<span class="option-result"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"></path></svg>你的答案</span>';
        }

        return (
          '<div class="' +
          classes.join(" ") +
          '" data-letter="' +
          letter +
          '"><span class="option-letter">' +
          letter +
          "</span>" +
          content +
          result +
          "</div>"
        );
      })
      .join("");
  }

  function renderQuestion() {
    const q = currentQuestion();
    if (!q) {
      els.questionText.textContent = "当前筛选条件下暂无题目。";
      els.options.innerHTML = "";
      els.questionIndex.textContent = "";
      els.typeBadge.textContent = "无题目";
      els.categoryBadge.textContent = "筛选结果";
      return;
    }

    const list = currentList();
    const id = qid(q);
    const user = state.answers[id] || [];
    els.typeBadge.textContent = q.type === "single" ? "单选题" : "多选题";
    els.categoryBadge.textContent = categoryName(q.category);
    els.questionIndex.textContent = "第 " + (state.index + 1) + " 题 / 共 " + list.length + " 题";
    els.questionText.textContent = q.question;
    document.querySelectorAll("#questionCard .stem-images").forEach((node) => node.remove());
    if (q.stemImages && q.stemImages.length) {
      const stemImages = document.createElement("div");
      stemImages.className = "stem-images";
      q.stemImages.forEach((src) => {
        const img = document.createElement("img");
        img.src = src;
        img.alt = "题目示意图";
        img.loading = "lazy";
        stemImages.appendChild(img);
      });
      els.questionText.after(stemImages);
    }
    els.options.innerHTML = optionMarkup(q);

    els.options.querySelectorAll(".option").forEach((node) => {
      node.addEventListener("click", () => chooseOption(node.dataset.letter));
    });

    if (state.submitted) {
      const correct = q.answer.join(",");
      const answerText = user.length ? user.join(",") : "未作答";
      const resultLine = document.createElement("div");
      resultLine.className = "question-answer-line";
      resultLine.innerHTML =
        "<span>你的答案：<strong>" +
        escapeHtml(answerText) +
        "</strong></span><span>正确答案：<strong>" +
        escapeHtml(correct) +
        "</strong></span>";
      els.options.appendChild(resultLine);
    }

    els.prevBtn.disabled = state.index === 0;
    els.nextBtn.disabled = state.index >= list.length - 1;
  }

  function renderResult() {
    if (!state.submitted) {
      els.resultPanel.hidden = true;
      els.resultPanel.innerHTML = "";
      els.scoreValue.textContent = "--";
      return;
    }

    const list = currentList();
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    list.forEach((q) => {
      const user = state.answers[qid(q)] || [];
      if (!user.length) unanswered += 1;
      else if (isCorrect(q, user)) correct += 1;
      else wrong += 1;
    });
    const total = list.length || 1;
    const score = Math.round((correct / total) * 100);
    els.scoreValue.textContent = score + "%";

    els.resultPanel.hidden = false;
    els.resultPanel.innerHTML =
      '<div class="result-head"><h2>答题结果</h2><span class="result-score">' +
      score +
      '%</span></div><div class="result-grid">' +
      '<div class="result-item"><strong>' +
      total +
      '</strong><span>题目总数</span></div>' +
      '<div class="result-item"><strong>' +
      correct +
      '</strong><span>回答正确</span></div>' +
      '<div class="result-item"><strong>' +
      wrong +
      '</strong><span>回答错误</span></div>' +
      '<div class="result-item"><strong>' +
      unanswered +
      "</strong><span>未作答</span></div></div>";
  }

  function renderStats() {
    const list = currentList();
    const answered = list.filter((q) => (state.answers[qid(q)] || []).length > 0).length;
    els.answeredCount.textContent = answered;
    els.remainingCount.textContent = list.length - answered;

    const answeredOverall = questions.filter(
      (q) => (state.answers[qid(q)] || []).length > 0
    ).length;
    const percent = questions.length ? (answeredOverall / questions.length) * 100 : 0;
    els.progressFill.style.width = percent + "%";
    els.progressText.textContent = answeredOverall + " / " + questions.length;
  }

  function render() {
    const list = currentList();
    if (state.index >= list.length) state.index = Math.max(0, list.length - 1);
    renderTabs();
    renderGrid();
    renderQuestion();
    renderResult();
    renderStats();
    els.reviewWrongBtn.classList.toggle("is-active", state.reviewWrong);
    els.reviewWrongBtn.disabled = !state.submitted;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  initTabs();
  els.categoryTabs.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-category]");
    if (btn) setCategory(btn.dataset.category);
  });

  els.typeTabs.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-type]");
    if (btn) setType(btn.dataset.type);
  });

  els.prevBtn.addEventListener("click", () => goToIndex(state.index - 1));
  els.nextBtn.addEventListener("click", () => goToIndex(state.index + 1));
  els.submitBtn.addEventListener("click", submit);
  els.resetBtn.addEventListener("click", reset);
  els.reviewWrongBtn.addEventListener("click", toggleReviewWrong);

  render();
})();
