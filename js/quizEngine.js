/**
 * QuizForge Interactive Quiz Game Engine
 * Handles session initialization, section/overall countdown timers, question palette,
 * answer selection, review flags, and keyboard navigation.
 */
window.QuizForge = window.QuizForge || {};

window.QuizForge.QuizEngine = {
  timerInterval: null,

  shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  },

  startQuiz() {
    const state = window.QuizForge.State;
    const stats = window.QuizForge.Configurator.getBlueprintStats();
    if (!stats.isValid) {
      window.QuizForge.App.showToast('Please allocate valid questions within your bank size.', 'error');
      return;
    }

    let pool = state.questions.map(q => {
      if (state.config.shuffleOptions) {
        const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
        const shuffled = this.shuffleArray(indexed);
        return {
          ...q,
          options: shuffled.map(o => o.text),
          correctIndex: shuffled.findIndex(o => o.isCorrect)
        };
      }
      return { ...q, options: q.options.slice() };
    });

    if (state.config.shuffleQuestions) {
      pool = this.shuffleArray(pool);
    }

    // Build active sections (skip any section with 0 questions)
    const activeSections = [];
    let cursor = 0;
    state.config.sections.forEach(sec => {
      const count = Math.max(0, parseInt(sec.questionCount, 10) || 0);
      if (count > 0 && cursor < pool.length) {
        const slice = pool.slice(cursor, cursor + count);
        cursor += slice.length;
        activeSections.push({
          ...sec,
          questions: slice,
          remainingSeconds: (sec.timeMinutes || 5) * 60,
          completed: false
        });
      }
    });

    const totalSeconds = activeSections.reduce((acc, s) => acc + s.remainingSeconds, 0);

    state.session = {
      sections: activeSections,
      currentSectionIdx: 0,
      currentQuestionIdx: 0,
      answers: {}, // key: `${secIdx}-${qIdx}` -> optionIdx
      flagged: {}, // key: `${secIdx}-${qIdx}` -> boolean
      visited: { '0-0': true },
      timerMode: state.config.timerMode,
      overallRemainingSeconds: totalSeconds,
      startedAt: Date.now(),
      finishedAt: null
    };

    state.view = 'quiz';
    window.QuizForge.App.renderView();
    this.renderQuizArena();
    this.startTimer();
  },

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  },

  startTimer() {
    this.stopTimer();
    this.updateTimerDisplay();

    this.timerInterval = setInterval(() => {
      const session = window.QuizForge.State.session;
      if (!session || window.QuizForge.State.view !== 'quiz') {
        this.stopTimer();
        return;
      }

      if (session.timerMode === 'overall') {
        session.overallRemainingSeconds = Math.max(0, session.overallRemainingSeconds - 1);
        this.updateTimerDisplay();
        if (session.overallRemainingSeconds <= 0) {
          this.stopTimer();
          window.QuizForge.App.showToast('Time is up! Evaluating your quiz automatically.', 'info');
          this.finishQuiz();
        }
      } else {
        const curSec = session.sections[session.currentSectionIdx];
        curSec.remainingSeconds = Math.max(0, curSec.remainingSeconds - 1);
        this.updateTimerDisplay();

        if (curSec.remainingSeconds <= 0) {
          curSec.completed = true;
          if (session.currentSectionIdx < session.sections.length - 1) {
            session.currentSectionIdx++;
            session.currentQuestionIdx = 0;
            session.visited[`${session.currentSectionIdx}-0`] = true;
            window.QuizForge.App.showToast(`Time ended for ${curSec.name}. Moving to ${session.sections[session.currentSectionIdx].name}.`, 'info');
            this.renderQuizArena();
          } else {
            this.stopTimer();
            window.QuizForge.App.showToast('Final section time expired! Submitting quiz.', 'info');
            this.finishQuiz();
          }
        }
      }
    }, 1000);
  },

  formatTime(secs) {
    const s = Math.max(0, Math.floor(secs));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const pad = n => String(n).padStart(2, '0');
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
  },

  updateTimerDisplay() {
    const session = window.QuizForge.State.session;
    const timerEl = document.getElementById('quiz-timer-badge');
    const timerValEl = document.getElementById('quiz-timer-value');
    if (!session || !timerEl || !timerValEl) return;

    const secs = session.timerMode === 'overall'
      ? session.overallRemainingSeconds
      : session.sections[session.currentSectionIdx].remainingSeconds;

    timerValEl.textContent = this.formatTime(secs);

    if (secs <= 60) {
      timerEl.classList.remove('bg-slate-900', 'text-white');
      timerEl.classList.add('bg-rose-600', 'text-white', 'timer-urgent');
    } else {
      timerEl.classList.remove('bg-rose-600', 'timer-urgent');
      timerEl.classList.add('bg-slate-900', 'text-white');
    }
  },

  selectOption(optIdx) {
    const session = window.QuizForge.State.session;
    if (!session) return;
    const key = `${session.currentSectionIdx}-${session.currentQuestionIdx}`;
    session.answers[key] = optIdx;
    window.QuizForge.Sound.play('select');
    this.renderQuizArena();
  },

  clearResponse() {
    const session = window.QuizForge.State.session;
    if (!session) return;
    const key = `${session.currentSectionIdx}-${session.currentQuestionIdx}`;
    delete session.answers[key];
    this.renderQuizArena();
  },

  toggleFlag() {
    const session = window.QuizForge.State.session;
    if (!session) return;
    const key = `${session.currentSectionIdx}-${session.currentQuestionIdx}`;
    session.flagged[key] = !session.flagged[key];
    window.QuizForge.Sound.play('flag');
    this.renderQuizArena();
  },

  jumpTo(secIdx, qIdx) {
    const session = window.QuizForge.State.session;
    if (!session) return;
    // In per-section mode, lock completed sections and prevent skipping ahead unless user confirms section switch
    if (session.timerMode === 'per-section' && secIdx !== session.currentSectionIdx) {
      if (session.sections[secIdx].completed) {
        window.QuizForge.App.showToast(`${session.sections[secIdx].name} timer has already ended.`, 'error');
        return;
      }
      if (secIdx > session.currentSectionIdx) {
        window.QuizForge.App.showToast('Use "Next Section" or switch to Overall Timer mode to jump freely.', 'info');
        return;
      }
    }
    session.currentSectionIdx = secIdx;
    session.currentQuestionIdx = qIdx;
    session.visited[`${secIdx}-${qIdx}`] = true;
    this.renderQuizArena();
  },

  prevQuestion() {
    const session = window.QuizForge.State.session;
    if (!session) return;
    if (session.currentQuestionIdx > 0) {
      session.currentQuestionIdx--;
      session.visited[`${session.currentSectionIdx}-${session.currentQuestionIdx}`] = true;
      this.renderQuizArena();
    } else if (session.timerMode === 'overall' && session.currentSectionIdx > 0) {
      session.currentSectionIdx--;
      session.currentQuestionIdx = session.sections[session.currentSectionIdx].questions.length - 1;
      session.visited[`${session.currentSectionIdx}-${session.currentQuestionIdx}`] = true;
      this.renderQuizArena();
    }
  },

  nextQuestion() {
    const session = window.QuizForge.State.session;
    if (!session) return;
    const curSec = session.sections[session.currentSectionIdx];
    if (session.currentQuestionIdx < curSec.questions.length - 1) {
      session.currentQuestionIdx++;
      session.visited[`${session.currentSectionIdx}-${session.currentQuestionIdx}`] = true;
      this.renderQuizArena();
    } else if (session.currentSectionIdx < session.sections.length - 1) {
      if (session.timerMode === 'per-section') {
        curSec.completed = true;
      }
      session.currentSectionIdx++;
      session.currentQuestionIdx = 0;
      session.visited[`${session.currentSectionIdx}-0`] = true;
      this.renderQuizArena();
    } else {
      window.QuizForge.App.openSubmitModal();
    }
  },

  finishQuiz() {
    this.stopTimer();
    const state = window.QuizForge.State;
    if (!state.session) return;
    state.session.finishedAt = Date.now();
    state.evaluation = window.QuizForge.Evaluator.evaluateSession(state.session);
    state.reviewFilter = 'all';
    state.view = 'results';
    window.QuizForge.Sound.play('complete');
    window.QuizForge.App.renderView();
    window.QuizForge.Evaluator.renderResults();
  },

  renderQuizArena() {
    const session = window.QuizForge.State.session;
    if (!session) return;

    const curSec = session.sections[session.currentSectionIdx];
    const curQ = curSec.questions[session.currentQuestionIdx];
    const key = `${session.currentSectionIdx}-${session.currentQuestionIdx}`;
    const selectedOpt = session.answers[key];
    const isFlagged = !!session.flagged[key];

    // 1. Render Section Tabs
    const tabsEl = document.getElementById('quiz-section-tabs');
    if (tabsEl) {
      tabsEl.innerHTML = session.sections.map((sec, sIdx) => {
        const isActive = sIdx === session.currentSectionIdx;
        const answeredInSec = sec.questions.filter((_, qIdx) => session.answers[`${sIdx}-${qIdx}`] !== undefined).length;
        const locked = session.timerMode === 'per-section' && sIdx !== session.currentSectionIdx;
        const negText = sec.negativeMarks > 0 ? ` / -${sec.negativeMarks}` : '';
        return `
          <button type="button" data-jump-sec="${sIdx}"
            class="sec-tab-btn flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
              isActive
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : locked
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
            }">
            <span>${window.QuizForge.App.escapeHtml(sec.name)}</span>
            <span class="px-1.5 py-0.5 rounded-md text-[10px] ${isActive ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'}">
              +${sec.marksPerCorrect}${negText}
            </span>
            <span class="text-[10px] opacity-80">${answeredInSec}/${sec.questions.length}</span>
          </button>
        `;
      }).join('');
    }

    // 2. Progress bar across entire quiz
    const totalQs = session.sections.reduce((acc, s) => acc + s.questions.length, 0);
    const totalAnswered = Object.keys(session.answers).length;
    const progressEl = document.getElementById('quiz-progress-fill');
    const progressLabelEl = document.getElementById('quiz-progress-label');
    if (progressEl && progressLabelEl) {
      const pct = totalQs > 0 ? Math.round((totalAnswered / totalQs) * 100) : 0;
      progressEl.style.width = `${pct}%`;
      progressLabelEl.textContent = `${totalAnswered} of ${totalQs} answered (${pct}%)`;
    }

    // 3. Render Active Question Card
    const qContainer = document.getElementById('quiz-question-stage');
    if (qContainer) {
      const optLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
      const negBadge = curSec.negativeMarks > 0
        ? `<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">-${curSec.negativeMarks} Wrong</span>`
        : `<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">No Negative</span>`;

      const isLastInSection = session.currentQuestionIdx === curSec.questions.length - 1;
      const isLastSection = session.currentSectionIdx === session.sections.length - 1;
      const nextBtnText = isLastInSection
        ? (isLastSection ? 'Review & Submit' : 'Next Section →')
        : 'Next Question →';

      const prevDisabled = session.currentQuestionIdx === 0 && (session.timerMode === 'per-section' || session.currentSectionIdx === 0);

      qContainer.innerHTML = `
        <div class="animate-enter">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                ${window.QuizForge.App.escapeHtml(curSec.name)} • Q${session.currentQuestionIdx + 1} of ${curSec.questions.length}
              </span>
              <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                +${curSec.marksPerCorrect} ${curSec.marksPerCorrect === 1 ? 'Mark' : 'Marks'}
              </span>
              ${negBadge}
            </div>
            <button type="button" id="quiz-flag-btn"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                isFlagged
                  ? 'bg-amber-50 text-amber-700 border-amber-300'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }">
              <i data-lucide="flag" class="w-3.5 h-3.5"></i>
              ${isFlagged ? 'Marked for Review' : 'Mark for Review'}
            </button>
          </div>

          <h2 class="text-lg sm:text-xl font-bold text-slate-900 leading-relaxed mb-6">
            ${window.QuizForge.App.escapeHtml(curQ.question)}
          </h2>

          <div class="space-y-3 mb-7" role="radiogroup" aria-label="Answer choices">
            ${curQ.options.map((opt, idx) => {
              const isSelected = selectedOpt === idx;
              return `
                <button type="button" data-opt-idx="${idx}"
                  class="option-card w-full text-left flex items-start gap-3.5 p-4 rounded-xl border-2 ${
                    isSelected ? 'option-selected' : 'border-slate-200 bg-white'
                  }">
                  <span class="w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                  }">
                    ${optLetters[idx] || (idx + 1)}
                  </span>
                  <span class="text-sm sm:text-base font-medium ${isSelected ? 'text-indigo-950' : 'text-slate-800'} leading-snug pt-0.5">
                    ${window.QuizForge.App.escapeHtml(opt)}
                  </span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <div class="flex items-center gap-2">
              <button type="button" id="quiz-prev-btn" ${prevDisabled ? 'disabled' : ''}
                class="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 transition-colors ${prevDisabled ? 'opacity-40 cursor-not-allowed' : ''}">
                ← Previous
              </button>
              <button type="button" id="quiz-clear-btn" ${selectedOpt === undefined ? 'disabled' : ''}
                class="px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors ${selectedOpt === undefined ? 'opacity-40 cursor-not-allowed' : ''}">
                Clear
              </button>
            </div>
            <button type="button" id="quiz-next-btn"
              class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors">
              ${nextBtnText}
            </button>
          </div>
        </div>
      `;
    }

    // 4. Render Question Palette
    const paletteEl = document.getElementById('quiz-palette-grid');
    if (paletteEl) {
      paletteEl.innerHTML = curSec.questions.map((_, qIdx) => {
        const k = `${session.currentSectionIdx}-${qIdx}`;
        const ans = session.answers[k] !== undefined;
        const flg = !!session.flagged[k];
        const vis = !!session.visited[k];
        const isCurrent = qIdx === session.currentQuestionIdx;

        let cls = 'bg-slate-100 text-slate-600 border-slate-200 hover:border-indigo-300';
        if (ans && flg) {
          cls = 'bg-violet-600 text-white border-violet-600';
        } else if (ans) {
          cls = 'bg-emerald-500 text-white border-emerald-500';
        } else if (flg) {
          cls = 'bg-amber-400 text-slate-900 border-amber-500';
        } else if (vis) {
          cls = 'bg-rose-50 text-rose-700 border-rose-300';
        }

        const ring = isCurrent ? 'ring-2 ring-indigo-600 ring-offset-2' : '';

        return `
          <button type="button" data-palette-q="${qIdx}"
            class="palette-btn w-9 h-9 rounded-lg border text-xs font-bold flex items-center justify-center transition-all ${cls} ${ring}">
            ${qIdx + 1}
          </button>
        `;
      }).join('');
    }

    this.updateTimerDisplay();
    if (window.lucide) window.lucide.createIcons();
  }
};
