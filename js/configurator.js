/**
 * QuizForge Section & Marking Scheme Configurator
 * Manages dynamic section count (1-6), per-section marks, negative marking, question counts, and timers.
 */
window.QuizForge = window.QuizForge || {};

window.QuizForge.Configurator = {
  syncSectionCount(newCount) {
    const state = window.QuizForge.State;
    const clamped = Math.max(1, Math.min(6, parseInt(newCount, 10) || 1));
    state.config.sectionCount = clamped;

    const labels = window.QuizForge.SECTION_LABELS;
    const defaultMarks = [1, 2, 4, 3, 5, 2];
    const defaultNeg = [0, 0.5, 1, 0.5, 1, 0];
    const defaultMins = [5, 8, 10, 10, 12, 8];

    while (state.config.sections.length < clamped) {
      const i = state.config.sections.length;
      state.config.sections.push({
        id: 'sec-' + i,
        name: 'Section ' + labels[i],
        questionCount: 1,
        marksPerCorrect: defaultMarks[i] || 1,
        negativeMarks: defaultNeg[i] || 0,
        timeMinutes: defaultMins[i] || 5
      });
    }
    if (state.config.sections.length > clamped) {
      state.config.sections = state.config.sections.slice(0, clamped);
    }

    this.autoDistributeQuestions();
  },

  autoDistributeQuestions() {
    const state = window.QuizForge.State;
    const totalAvailable = state.questions.length;
    const count = state.config.sections.length;
    if (!count) return;

    if (totalAvailable === 0) {
      state.config.sections.forEach(s => { s.questionCount = 0; });
      return;
    }

    const base = Math.floor(totalAvailable / count);
    let rem = totalAvailable % count;

    state.config.sections.forEach(s => {
      s.questionCount = base + (rem > 0 ? 1 : 0);
      if (rem > 0) rem--;
    });
  },

  updateSectionField(index, field, value) {
    const sec = window.QuizForge.State.config.sections[index];
    if (!sec) return;

    if (field === 'name') {
      sec.name = String(value).trim() || ('Section ' + window.QuizForge.SECTION_LABELS[index]);
    } else if (field === 'questionCount') {
      sec.questionCount = Math.max(0, Math.min(500, parseInt(value, 10) || 0));
    } else if (field === 'marksPerCorrect') {
      sec.marksPerCorrect = Math.max(0.25, Math.min(100, parseFloat(value) || 1));
    } else if (field === 'negativeMarks') {
      sec.negativeMarks = Math.max(0, Math.min(50, parseFloat(value) || 0));
    } else if (field === 'timeMinutes') {
      sec.timeMinutes = Math.max(1, Math.min(180, parseInt(value, 10) || 1));
    }
  },

  getBlueprintStats() {
    const state = window.QuizForge.State;
    const sections = state.config.sections;
    const available = state.questions.length;
    let allocated = 0;
    let maxMarks = 0;
    let totalMinutes = 0;

    sections.forEach(s => {
      const qCount = Math.max(0, Number(s.questionCount) || 0);
      const marks = Number(s.marksPerCorrect) || 0;
      const mins = Number(s.timeMinutes) || 0;
      allocated += qCount;
      maxMarks += qCount * marks;
      totalMinutes += mins;
    });

    const isValid = available > 0 && allocated > 0 && allocated <= available && sections.some(s => s.questionCount > 0);
    return {
      available,
      allocated,
      remaining: available - allocated,
      maxMarks: Number(maxMarks.toFixed(2)),
      totalMinutes,
      isValid
    };
  },

  renderBlueprint() {
    const state = window.QuizForge.State;
    const container = document.getElementById('sections-config-list');
    const summaryEl = document.getElementById('blueprint-summary');
    const startBtn = document.getElementById('start-quiz-btn');
    if (!container || !summaryEl || !startBtn) return;

    const stats = this.getBlueprintStats();

    container.innerHTML = state.config.sections.map((sec, idx) => {
      const secTotalMarks = Number(((sec.questionCount || 0) * (sec.marksPerCorrect || 0)).toFixed(2));
      return `
        <div class="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-indigo-300 transition-colors">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div class="flex items-center gap-2.5 flex-1 min-w-[160px]">
              <span class="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                ${window.QuizForge.SECTION_LABELS[idx]}
              </span>
              <input type="text" data-sec-idx="${idx}" data-sec-field="name"
                value="${window.QuizForge.App.escapeHtml(sec.name)}"
                class="sec-input text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none px-1 py-0.5 w-full max-w-[180px]"
                aria-label="Section name" />
            </div>
            <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              Max: ${secTotalMarks} pts
            </span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label class="block">
              <span class="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">Questions</span>
              <input type="number" min="0" max="${Math.max(1, state.questions.length)}" step="1"
                data-sec-idx="${idx}" data-sec-field="questionCount" value="${sec.questionCount}"
                class="sec-input w-full px-2.5 py-1.5 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-indigo-500 focus:outline-none" />
            </label>
            <label class="block">
              <span class="block text-[11px] font-medium text-emerald-700 uppercase tracking-wider mb-1">+Marks / Q</span>
              <input type="number" min="0.25" max="100" step="0.25"
                data-sec-idx="${idx}" data-sec-field="marksPerCorrect" value="${sec.marksPerCorrect}"
                class="sec-input w-full px-2.5 py-1.5 text-sm font-semibold text-emerald-700 bg-emerald-50/50 border border-emerald-200 rounded-lg focus:bg-white focus:border-emerald-500 focus:outline-none" />
            </label>
            <label class="block">
              <span class="block text-[11px] font-medium text-rose-700 uppercase tracking-wider mb-1">-Negative</span>
              <input type="number" min="0" max="50" step="0.25"
                data-sec-idx="${idx}" data-sec-field="negativeMarks" value="${sec.negativeMarks}"
                class="sec-input w-full px-2.5 py-1.5 text-sm font-semibold text-rose-700 bg-rose-50/50 border border-rose-200 rounded-lg focus:bg-white focus:border-rose-500 focus:outline-none" />
            </label>
            <label class="block">
              <span class="block text-[11px] font-medium text-indigo-700 uppercase tracking-wider mb-1">Time (Min)</span>
              <input type="number" min="1" max="180" step="1"
                data-sec-idx="${idx}" data-sec-field="timeMinutes" value="${sec.timeMinutes}"
                class="sec-input w-full px-2.5 py-1.5 text-sm font-semibold text-indigo-700 bg-indigo-50/50 border border-indigo-200 rounded-lg focus:bg-white focus:border-indigo-500 focus:outline-none" />
            </label>
          </div>
        </div>
      `;
    }).join('');

    // Render summary bar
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
    if (stats.isValid) {
      startBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    } else {
      startBtn.classList.add('opacity-50', 'cursor-not-allowed');
    }
  }
};
