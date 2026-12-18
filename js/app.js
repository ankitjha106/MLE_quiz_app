/**
 * QuizForge Main Application Controller
 * Wires DOM event listeners, modals, toasts, question bank editor, and keyboard shortcuts.
 */
window.QuizForge = window.QuizForge || {};

window.QuizForge.App = {
  init() {
    const state = window.QuizForge.State;
    // Load built-in sample bank on startup so app is immediately interactive
    state.questions = state.questions.length ? state.questions : JSON.parse(JSON.stringify(window.QuizForge.SAMPLE_MCQS));
    window.QuizForge.Configurator.syncSectionCount(state.config.sectionCount);

    this.bindEvents();
    this.renderView();
    this.renderQuestionBankPreview();
    window.QuizForge.Configurator.renderBlueprint();
    if (window.lucide) window.lucide.createIcons();
  },

  escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const colors = {
      success: 'bg-emerald-600 text-white',
      error: 'bg-rose-600 text-white',
      info: 'bg-slate-900 text-white'
    };
    const toast = document.createElement('div');
    toast.className = `px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium animate-enter ${colors[type] || colors.info}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  },

  renderView() {
    const view = window.QuizForge.State.view;
    ['setup', 'quiz', 'results'].forEach(v => {
      const el = document.getElementById(`view-${v}`);
      if (el) el.classList.toggle('hidden', v !== view);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  renderQuestionBankPreview() {
    const state = window.QuizForge.State;
    const countEl = document.getElementById('bank-count-badge');
    const sourceEl = document.getElementById('bank-source-name');
    const listEl = document.getElementById('question-bank-list');

    if (countEl) countEl.textContent = `${state.questions.length} MCQs`;
    if (sourceEl) sourceEl.textContent = state.sourceName;

    if (!listEl) return;
    if (!state.questions.length) {
      listEl.innerHTML = `<div class="text-center py-8 text-sm text-slate-400">No questions loaded yet. Upload a PDF/Word file or load the sample bank.</div>`;
      return;
    }

    const optLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
    listEl.innerHTML = state.questions.map((q, idx) => `
      <div class="group flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-indigo-200 transition-colors">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 mb-1">
            <span class="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">Q${idx + 1}</span>
            <span class="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              Ans: ${optLetters[q.correctIndex] || 'A'}
            </span>
          </div>
          <p class="text-xs sm:text-sm font-medium text-slate-800 line-clamp-2">${this.escapeHtml(q.question)}</p>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-edit-qid="${q.id}" title="Edit Question"
            class="edit-q-btn p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" data-del-qid="${q.id}" title="Remove Question"
            class="del-q-btn p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>
    `).join('');

    if (window.lucide) window.lucide.createIcons();
  },

  async handleFileUpload(file) {
    if (!file) return;
    const statusEl = document.getElementById('upload-status-text');
    if (statusEl) statusEl.textContent = `Parsing "${file.name}"...`;

    try {
      const { questions } = await window.QuizForge.Parser.parseFile(file);
      const state = window.QuizForge.State;
      state.questions = questions;
      state.sourceName = file.name;
      window.QuizForge.Configurator.autoDistributeQuestions();
      this.renderQuestionBankPreview();
      window.QuizForge.Configurator.renderBlueprint();
      if (statusEl) statusEl.textContent = `Parsed ${questions.length} MCQs from ${file.name}`;
      this.showToast(`Successfully extracted ${questions.length} MCQs from ${file.name}!`, 'success');
    } catch (err) {
      if (statusEl) statusEl.textContent = 'Drop PDF, Word (.docx), or TXT file here';
      this.showToast(err.message || 'Failed to parse document.', 'error');
    }
  },

  openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('hidden');
  },

  closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('hidden');
  },

  openSubmitModal() {
    const session = window.QuizForge.State.session;
    if (!session) return;
    const totalQs = session.sections.reduce((acc, s) => acc + s.questions.length, 0);
    const answered = Object.keys(session.answers).length;
    const flagged = Object.values(session.flagged).filter(Boolean).length;
    const unanswered = totalQs - answered;

    const bodyEl = document.getElementById('submit-modal-summary');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="grid grid-cols-3 gap-3 text-center my-4">
          <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div class="text-lg font-extrabold text-emerald-700">${answered}</div>
            <div class="text-[11px] font-medium text-emerald-700">Answered</div>
          </div>
          <div class="p-3 rounded-xl bg-rose-50 border border-rose-200">
            <div class="text-lg font-extrabold text-rose-700">${unanswered}</div>
            <div class="text-[11px] font-medium text-rose-700">Unanswered</div>
          </div>
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div class="text-lg font-extrabold text-amber-700">${flagged}</div>
            <div class="text-[11px] font-medium text-amber-700">Flagged</div>
          </div>
        </div>
      `;
    }
    this.openModal('submit-confirm-modal');
  },

  openQuestionEditor(qId) {
    const state = window.QuizForge.State;
    const q = state.questions.find(item => item.id === qId);
    if (!q) return;
    state.editingQuestionId = qId;

    document.getElementById('edit-q-text').value = q.question;
    document.getElementById('edit-opt-0').value = q.options[0] || '';
    document.getElementById('edit-opt-1').value = q.options[1] || '';
    document.getElementById('edit-opt-2').value = q.options[2] || '';
    document.getElementById('edit-opt-3').value = q.options[3] || '';
    document.getElementById('edit-correct-idx').value = String(q.correctIndex);
    document.getElementById('edit-q-exp').value = q.explanation || '';

    this.openModal('edit-question-modal');
  },

  saveEditedQuestion() {
    const state = window.QuizForge.State;
    const q = state.questions.find(item => item.id === state.editingQuestionId);
    if (!q) return;

    const text = document.getElementById('edit-q-text').value.trim();
    const opts = [0, 1, 2, 3].map(i => document.getElementById(`edit-opt-${i}`).value.trim()).filter(Boolean);
    const corr = parseInt(document.getElementById('edit-correct-idx').value, 10) || 0;
    const exp = document.getElementById('edit-q-exp').value.trim();

    if (!text || opts.length < 2) {
      this.showToast('Question text and at least 2 options are required.', 'error');
      return;
    }
    q.question = text;
    q.options = opts;
    q.correctIndex = Math.min(corr, opts.length - 1);
    q.explanation = exp;

    this.closeModal('edit-question-modal');
    this.renderQuestionBankPreview();
    this.showToast('Question updated.', 'success');
  },

  bindEvents() {
    const state = window.QuizForge.State;

    // File input & drag-and-drop
    const fileInput = document.getElementById('doc-file-input');
    const dropzone = document.getElementById('doc-dropzone');

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', e => {
        if (e.target.files && e.target.files[0]) {
          this.handleFileUpload(e.target.files[0]);
          e.target.value = '';
        }
      });

      ['dragenter', 'dragover'].forEach(ev => {
        dropzone.addEventListener(ev, e => {
          e.preventDefault();
          dropzone.classList.add('drag-active');
        });
      });
      ['dragleave', 'drop'].forEach(ev => {
        dropzone.addEventListener(ev, e => {
          e.preventDefault();
          dropzone.classList.remove('drag-active');
        });
      });
      dropzone.addEventListener('drop', e => {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) this.handleFileUpload(file);
      });
    }

    // Paste Raw Text modal
    const openPasteBtn = document.getElementById('open-paste-modal-btn');
    if (openPasteBtn) {
      openPasteBtn.addEventListener('click', () => {
        const ta = document.getElementById('paste-mcq-textarea');
        if (ta && !ta.value.trim()) ta.value = window.QuizForge.Parser.getSampleFormatText();
        this.openModal('paste-text-modal');
      });
    }
    const closePasteBtn = document.getElementById('close-paste-modal-btn');
    if (closePasteBtn) closePasteBtn.addEventListener('click', () => this.closeModal('paste-text-modal'));

    const parsePasteBtn = document.getElementById('parse-pasted-text-btn');
    if (parsePasteBtn) {
      parsePasteBtn.addEventListener('click', () => {
        const raw = document.getElementById('paste-mcq-textarea').value;
        const parsed = window.QuizForge.Parser.extractMCQsFromText(raw);
        if (!parsed.length) {
          this.showToast('Could not detect MCQs. Use numbered questions with A), B), C), D) options.', 'error');
          return;
        }
        state.questions = parsed;
        state.sourceName = 'Pasted MCQ Text';
        window.QuizForge.Configurator.autoDistributeQuestions();
        this.renderQuestionBankPreview();
        window.QuizForge.Configurator.renderBlueprint();
        this.closeModal('paste-text-modal');
        this.showToast(`Parsed ${parsed.length} MCQs from pasted text!`, 'success');
      });
    }

    // Load Sample Bank button
    const loadSampleBtn = document.getElementById('load-sample-btn');
    if (loadSampleBtn) {
      loadSampleBtn.addEventListener('click', () => {
        state.questions = JSON.parse(JSON.stringify(window.QuizForge.SAMPLE_MCQS));
        state.sourceName = 'Sample CS & Tech Bank (Built-in)';
        window.QuizForge.Configurator.autoDistributeQuestions();
        this.renderQuestionBankPreview();
        window.QuizForge.Configurator.renderBlueprint();
        this.showToast('Loaded 18 built-in CS & Tech MCQs.', 'success');
      });
    }

    // Download sample template (.txt)
    const dlTemplateBtn = document.getElementById('download-template-btn');
    if (dlTemplateBtn) {
      dlTemplateBtn.addEventListener('click', () => {
        const blob = new Blob([window.QuizForge.Parser.getSampleFormatText()], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sample-mcq-template.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showToast('Downloaded sample MCQ format template.', 'info');
      });
    }

    // Section Count slider
    const secCountInput = document.getElementById('section-count-slider');
    const secCountLabel = document.getElementById('section-count-label');
    if (secCountInput && secCountLabel) {
      secCountInput.addEventListener('input', e => {
        const val = parseInt(e.target.value, 10);
        secCountLabel.textContent = `${val} ${val === 1 ? 'Section' : 'Sections'}`;
        window.QuizForge.Configurator.syncSectionCount(val);
        window.QuizForge.Configurator.renderBlueprint();
      });
    }

    // Auto-distribute button
    const autoDistBtn = document.getElementById('auto-distribute-btn');
    if (autoDistBtn) {
      autoDistBtn.addEventListener('click', () => {
        window.QuizForge.Configurator.autoDistributeQuestions();
        window.QuizForge.Configurator.renderBlueprint();
        this.showToast('Questions evenly distributed across sections.', 'info');
      });
    }

    // Delegated section config inputs
    const secList = document.getElementById('sections-config-list');
    if (secList) {
      secList.addEventListener('input', e => {
        const target = e.target.closest('.sec-input');
        if (!target) return;
        const idx = parseInt(target.getAttribute('data-sec-idx'), 10);
        const field = target.getAttribute('data-sec-field');
        window.QuizForge.Configurator.updateSectionField(idx, field, target.value);
        // Refresh summary & max badge without losing focus on active input
        const stats = window.QuizForge.Configurator.getBlueprintStats();
        const card = target.closest('.rounded-xl');
        const sec = state.config.sections[idx];
        if (card && sec) {
          const badge = card.querySelector('.rounded-full');
          if (badge) badge.textContent = `Max: ${Number((sec.questionCount * sec.marksPerCorrect).toFixed(2))} pts`;
        }
        // Re-render summary bar cleanly
        const summaryEl = document.getElementById('blueprint-summary');
        const startBtn = document.getElementById('start-quiz-btn');
        if (summaryEl && startBtn) {
          const overAllocated = stats.allocated > stats.available;
          const statusBadge = overAllocated
            ? `<span class="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">Exceeds bank by ${stats.allocated - stats.available} Qs</span>`
            : stats.allocated === 0
            ? `<span class="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">Assign at least 1 question</span>`
            : `<span class="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">Ready (${stats.remaining} unused in bank)</span>`;
          summaryEl.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Exam Blueprint Summary</span>
              ${statusBadge}
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-center">
                <div class="text-xl font-extrabold ${overAllocated ? 'text-rose-600' : 'text-slate-900'}">${stats.allocated} <span class="text-xs font-medium text-slate-400">/ ${stats.available}</span></div>
                <div class="text-[11px] font-medium text-slate-500 mt-0.5">Questions</div>
              </div>
              <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-center">
                <div class="text-xl font-extrabold text-indigo-600">${stats.maxMarks}</div>
                <div class="text-[11px] font-medium text-slate-500 mt-0.5">Total Marks</div>
              </div>
              <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-center">
                <div class="text-xl font-extrabold text-slate-900">${stats.totalMinutes}<span class="text-xs font-medium text-slate-400">m</span></div>
                <div class="text-[11px] font-medium text-slate-500 mt-0.5">Total Time</div>
              </div>
            </div>
          `;
          startBtn.disabled = !stats.isValid;
          startBtn.classList.toggle('opacity-50', !stats.isValid);
          startBtn.classList.toggle('cursor-not-allowed', !stats.isValid);
        }
      });
    }

    // Timer mode & toggles
    document.querySelectorAll('input[name="timer-mode"]').forEach(radio => {
      radio.addEventListener('change', e => {
        state.config.timerMode = e.target.value;
      });
    });
    const shufQ = document.getElementById('toggle-shuffle-q');
    if (shufQ) shufQ.addEventListener('change', e => { state.config.shuffleQuestions = e.target.checked; });
    const shufO = document.getElementById('toggle-shuffle-opt');
    if (shufO) shufO.addEventListener('change', e => { state.config.shuffleOptions = e.target.checked; });

    // Question bank edit/delete delegation
    const bankList = document.getElementById('question-bank-list');
    if (bankList) {
      bankList.addEventListener('click', e => {
        const editBtn = e.target.closest('.edit-q-btn');
        if (editBtn) {
          this.openQuestionEditor(editBtn.getAttribute('data-edit-qid'));
          return;
        }
        const delBtn = e.target.closest('.del-q-btn');
        if (delBtn) {
          const id = delBtn.getAttribute('data-del-qid');
          state.questions = state.questions.filter(q => q.id !== id);
          window.QuizForge.Configurator.autoDistributeQuestions();
          this.renderQuestionBankPreview();
          window.QuizForge.Configurator.renderBlueprint();
          this.showToast('Question removed from bank.', 'info');
        }
      });
    }

    // Edit Question Modal actions
    const closeEditBtn = document.getElementById('close-edit-modal-btn');
    if (closeEditBtn) closeEditBtn.addEventListener('click', () => this.closeModal('edit-question-modal'));
    const saveEditBtn = document.getElementById('save-edit-question-btn');
    if (saveEditBtn) saveEditBtn.addEventListener('click', () => this.saveEditedQuestion());

    // Start Quiz button
    const startBtn = document.getElementById('start-quiz-btn');
    if (startBtn) startBtn.addEventListener('click', () => window.QuizForge.QuizEngine.startQuiz());

    // Quiz Arena delegated clicks
    const quizView = document.getElementById('view-quiz');
    if (quizView) {
      quizView.addEventListener('click', e => {
        const optBtn = e.target.closest('.option-card');
        if (optBtn) {
          window.QuizForge.QuizEngine.selectOption(parseInt(optBtn.getAttribute('data-opt-idx'), 10));
          return;
        }
        const palBtn = e.target.closest('.palette-btn');
        if (palBtn) {
          window.QuizForge.QuizEngine.jumpTo(state.session.currentSectionIdx, parseInt(palBtn.getAttribute('data-palette-q'), 10));
          return;
        }
        const tabBtn = e.target.closest('.sec-tab-btn');
        if (tabBtn) {
          window.QuizForge.QuizEngine.jumpTo(parseInt(tabBtn.getAttribute('data-jump-sec'), 10), 0);
          return;
        }
        if (e.target.closest('#quiz-prev-btn')) window.QuizForge.QuizEngine.prevQuestion();
        else if (e.target.closest('#quiz-next-btn')) window.QuizForge.QuizEngine.nextQuestion();
        else if (e.target.closest('#quiz-clear-btn')) window.QuizForge.QuizEngine.clearResponse();
        else if (e.target.closest('#quiz-flag-btn')) window.QuizForge.QuizEngine.toggleFlag();
        else if (e.target.closest('#quiz-submit-top-btn')) this.openSubmitModal();
      });
    }

    // Sound toggle in header
    const soundBtn = document.getElementById('global-sound-toggle');
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        state.config.soundEnabled = !state.config.soundEnabled;
        soundBtn.innerHTML = state.config.soundEnabled
          ? '<i data-lucide="volume-2" class="w-4 h-4"></i>'
          : '<i data-lucide="volume-x" class="w-4 h-4"></i>';
        if (window.lucide) window.lucide.createIcons();
        this.showToast(state.config.soundEnabled ? 'Sound effects enabled' : 'Sound effects muted', 'info');
      });
    }

    // Submit Confirmation Modal
    const cancelSubmitBtn = document.getElementById('cancel-submit-modal-btn');
    if (cancelSubmitBtn) cancelSubmitBtn.addEventListener('click', () => this.closeModal('submit-confirm-modal'));
    const confirmSubmitBtn = document.getElementById('confirm-submit-quiz-btn');
    if (confirmSubmitBtn) {
      confirmSubmitBtn.addEventListener('click', () => {
        this.closeModal('submit-confirm-modal');
        window.QuizForge.QuizEngine.finishQuiz();
      });
    }

    // Results Actions
    const exportCsvBtn = document.getElementById('export-csv-btn');
    if (exportCsvBtn) exportCsvBtn.addEventListener('click', () => window.QuizForge.Evaluator.exportCSV());

    const retakeBtn = document.getElementById('retake-quiz-btn');
    if (retakeBtn) retakeBtn.addEventListener('click', () => window.QuizForge.QuizEngine.startQuiz());

    const backSetupBtn = document.getElementById('back-to-setup-btn');
    if (backSetupBtn) {
      backSetupBtn.addEventListener('click', () => {
        state.view = 'setup';
        this.renderView();
        window.QuizForge.Configurator.renderBlueprint();
      });
    }

    // Review filter buttons
    const filterBar = document.getElementById('review-filter-bar');
    if (filterBar) {
      filterBar.addEventListener('click', e => {
        const btn = e.target.closest('.review-filter-btn');
        if (!btn) return;
        state.reviewFilter = btn.getAttribute('data-filter');
        window.QuizForge.Evaluator.renderReviewList();
      });
    }

    // Keyboard shortcuts during quiz
    document.addEventListener('keydown', e => {
      if (state.view !== 'quiz') return;
      const modalOpen = !document.getElementById('submit-confirm-modal').classList.contains('hidden');
      if (modalOpen) return;

      const key = e.key.toLowerCase();
      if (['1', '2', '3', '4'].includes(key)) {
        const idx = parseInt(key, 10) - 1;
        const curQ = state.session.sections[state.session.currentSectionIdx].questions[state.session.currentQuestionIdx];
        if (idx < curQ.options.length) window.QuizForge.QuizEngine.selectOption(idx);
      } else if (['a', 'b', 'c', 'd'].includes(key)) {
        const idx = key.charCodeAt(0) - 97;
        const curQ = state.session.sections[state.session.currentSectionIdx].questions[state.session.currentQuestionIdx];
        if (idx < curQ.options.length) window.QuizForge.QuizEngine.selectOption(idx);
      } else if (e.key === 'ArrowRight') {
        window.QuizForge.QuizEngine.nextQuestion();
      } else if (e.key === 'ArrowLeft') {
        window.QuizForge.QuizEngine.prevQuestion();
      } else if (key === 'm') {
        window.QuizForge.QuizEngine.toggleFlag();
      }
    });
  }
};

window.addEventListener('DOMContentLoaded', () => {
  window.QuizForge.App.init();
});
