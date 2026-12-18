/**
 * QuizForge Evaluation & Analytics Engine
 * Calculates section-wise and overall marks, negative deductions, accuracy,
 * renders Chart.js visualizations, answer review cards, and CSV/JSON exports.
 */
window.QuizForge = window.QuizForge || {};

window.QuizForge.Evaluator = {
  evaluateSession(session) {
    let totalEarned = 0;
    let totalMax = 0;
    let totalCorrect = 0;
    let totalWrong = 0;
    let totalSkipped = 0;
    const sectionReports = [];
    const detailedItems = [];

    session.sections.forEach((sec, sIdx) => {
      let secEarned = 0;
      const secMax = Number((sec.questions.length * sec.marksPerCorrect).toFixed(2));
      let secCorrect = 0;
      let secWrong = 0;
      let secSkipped = 0;

      sec.questions.forEach((q, qIdx) => {
        const key = `${sIdx}-${qIdx}`;
        const userAns = session.answers[key];
        const isFlagged = !!session.flagged[key];
        let status = 'skipped';
        let marksAwarded = 0;

        if (userAns === undefined) {
          secSkipped++;
          totalSkipped++;
        } else if (userAns === q.correctIndex) {
          status = 'correct';
          marksAwarded = sec.marksPerCorrect;
          secCorrect++;
          totalCorrect++;
        } else {
          status = 'incorrect';
          marksAwarded = -(sec.negativeMarks || 0);
          secWrong++;
          totalWrong++;
        }

        secEarned += marksAwarded;
        detailedItems.push({
          sectionName: sec.name,
          sectionIdx: sIdx,
          questionNum: qIdx + 1,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          userAnswer: userAns,
          status,
          flagged: isFlagged,
          marksAwarded: Number(marksAwarded.toFixed(2)),
          maxMarks: sec.marksPerCorrect,
          explanation: q.explanation || ''
        });
      });

      secEarned = Number(secEarned.toFixed(2));
      totalEarned += secEarned;
      totalMax += secMax;

      const attempted = secCorrect + secWrong;
      sectionReports.push({
        name: sec.name,
        totalQuestions: sec.questions.length,
        marksPerCorrect: sec.marksPerCorrect,
        negativeMarks: sec.negativeMarks,
        correct: secCorrect,
        wrong: secWrong,
        skipped: secSkipped,
        earned: secEarned,
        maxMarks: secMax,
        accuracy: attempted > 0 ? Math.round((secCorrect / attempted) * 100) : 0
      });
    });

    totalEarned = Number(totalEarned.toFixed(2));
    totalMax = Number(totalMax.toFixed(2));
    const totalAttempted = totalCorrect + totalWrong;
    const percentage = totalMax > 0 ? Math.max(0, Number(((totalEarned / totalMax) * 100).toFixed(1))) : 0;
    const accuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
    const durationSec = Math.max(1, Math.round(((session.finishedAt || Date.now()) - session.startedAt) / 1000));

    let tier = { label: 'Needs Practice', color: 'rose' };
    if (percentage >= 85) tier = { label: 'Distinction', color: 'emerald' };
    else if (percentage >= 70) tier = { label: 'Merit', color: 'indigo' };
    else if (percentage >= 50) tier = { label: 'Pass', color: 'amber' };

    return {
      totalEarned,
      totalMax,
      percentage,
      accuracy,
      totalCorrect,
      totalWrong,
      totalSkipped,
      totalQuestions: totalCorrect + totalWrong + totalSkipped,
      durationSec,
      tier,
      sectionReports,
      detailedItems
    };
  },

  renderResults() {
    const state = window.QuizForge.State;
    const ev = state.evaluation;
    if (!ev) return;

    // 1. Hero KPI Summary
    const heroEl = document.getElementById('results-hero-summary');
    if (heroEl) {
      const tierColors = {
        emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        amber: 'bg-amber-100 text-amber-800 border-amber-200',
        rose: 'bg-rose-100 text-rose-800 border-rose-200'
      };
      heroEl.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${tierColors[ev.tier.color]} mb-3">
              <i data-lucide="award" class="w-3.5 h-3.5"></i>
              ${ev.tier.label}
            </div>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Score: <span class="text-indigo-600">${ev.totalEarned}</span>
              <span class="text-slate-400 font-semibold text-xl">/ ${ev.totalMax}</span>
            </h2>
            <p class="text-sm text-slate-500 mt-1">
              Source: ${window.QuizForge.App.escapeHtml(state.sourceName)} • Completed in ${window.QuizForge.QuizEngine.formatTime(ev.durationSec)}
            </p>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center">
              <div class="text-xl font-extrabold text-indigo-600">${ev.percentage}%</div>
              <div class="text-[11px] font-medium text-slate-500">Score %</div>
            </div>
            <div class="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3 text-center">
              <div class="text-xl font-extrabold text-emerald-700">${ev.totalCorrect}</div>
              <div class="text-[11px] font-medium text-emerald-700">Correct</div>
            </div>
            <div class="bg-rose-50/70 border border-rose-200 rounded-xl px-4 py-3 text-center">
              <div class="text-xl font-extrabold text-rose-700">${ev.totalWrong}</div>
              <div class="text-[11px] font-medium text-rose-700">Incorrect</div>
            </div>
            <div class="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center">
              <div class="text-xl font-extrabold text-slate-700">${ev.accuracy}%</div>
              <div class="text-[11px] font-medium text-slate-500">Accuracy</div>
            </div>
          </div>
        </div>
      `;
    }

    // 2. Section Breakdown Table
    const tbody = document.getElementById('results-section-tbody');
    if (tbody) {
      tbody.innerHTML = ev.sectionReports.map(r => `
        <tr class="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
          <td class="py-3 px-4 font-semibold text-slate-900">${window.QuizForge.App.escapeHtml(r.name)}</td>
          <td class="py-3 px-4 text-xs font-medium text-slate-600">+${r.marksPerCorrect} / -${r.negativeMarks}</td>
          <td class="py-3 px-4 text-center font-semibold text-emerald-600">${r.correct}</td>
          <td class="py-3 px-4 text-center font-semibold text-rose-600">${r.wrong}</td>
          <td class="py-3 px-4 text-center text-slate-500">${r.skipped}</td>
          <td class="py-3 px-4 text-right font-bold text-slate-900">${r.earned} <span class="text-xs font-normal text-slate-400">/ ${r.maxMarks}</span></td>
          <td class="py-3 px-4 text-right font-semibold text-indigo-600">${r.accuracy}%</td>
        </tr>
      `).join('');
    }

    // 3. Render Charts
    this.renderCharts(ev);

    // 4. Render Detailed Review List
    this.renderReviewList();

    // 5. Confetti on high score
    if (ev.percentage >= 70 && typeof window.confetti === 'function') {
      try {
        window.confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
      } catch (e) { /* ignore */ }
    }

    if (window.lucide) window.lucide.createIcons();
  },

  renderCharts(ev) {
    const state = window.QuizForge.State;
    if (typeof window.Chart === 'undefined') return;

    if (state.charts.sectionChart) {
      state.charts.sectionChart.destroy();
      state.charts.sectionChart = null;
    }
    if (state.charts.distChart) {
      state.charts.distChart.destroy();
      state.charts.distChart = null;
    }

    const secCanvas = document.getElementById('section-performance-chart');
    if (secCanvas) {
      state.charts.sectionChart = new window.Chart(secCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: ev.sectionReports.map(s => s.name),
          datasets: [
            {
              label: 'Earned Marks',
              data: ev.sectionReports.map(s => s.earned),
              backgroundColor: '#4f46e5',
              borderRadius: 6
            },
            {
              label: 'Max Marks',
              data: ev.sectionReports.map(s => s.maxMarks),
              backgroundColor: '#e2e8f0',
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } } },
          scales: {
            y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
            x: { grid: { display: false } }
          }
        }
      });
    }

    const distCanvas = document.getElementById('response-dist-chart');
    if (distCanvas) {
      state.charts.distChart = new window.Chart(distCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ['Correct', 'Incorrect', 'Skipped'],
          datasets: [{
            data: [ev.totalCorrect, ev.totalWrong, ev.totalSkipped],
            backgroundColor: ['#10b981', '#f43f5e', '#94a3b8'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } } }
        }
      });
    }
  },

  renderReviewList() {
    const state = window.QuizForge.State;
    const ev = state.evaluation;
    const container = document.getElementById('results-review-list');
    if (!ev || !container) return;

    // Update filter pill active states
    document.querySelectorAll('.review-filter-btn').forEach(btn => {
      const f = btn.getAttribute('data-filter');
      if (f === state.reviewFilter) {
        btn.classList.add('bg-indigo-600', 'text-white', 'border-indigo-600');
        btn.classList.remove('bg-white', 'text-slate-600', 'border-slate-200');
      } else {
        btn.classList.remove('bg-indigo-600', 'text-white', 'border-indigo-600');
        btn.classList.add('bg-white', 'text-slate-600', 'border-slate-200');
      }
    });

    const filtered = ev.detailedItems.filter(item => {
      if (state.reviewFilter === 'all') return true;
      if (state.reviewFilter === 'flagged') return item.flagged;
      return item.status === state.reviewFilter;
    });

    if (!filtered.length) {
      container.innerHTML = `
        <div class="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
          No questions match the selected filter.
        </div>
      `;
      return;
    }

    const optLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
    container.innerHTML = filtered.map(item => {
      const badgeMap = {
        correct: { text: `+${item.marksAwarded} Correct`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        incorrect: { text: `${item.marksAwarded} Wrong`, cls: 'bg-rose-50 text-rose-700 border-rose-200' },
        skipped: { text: '0 Skipped', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
      };
      const badge = badgeMap[item.status];

      return `
        <div class="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                ${window.QuizForge.App.escapeHtml(item.sectionName)} • Q${item.questionNum}
              </span>
              ${item.flagged ? '<span class="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">Flagged</span>' : ''}
            </div>
            <span class="text-xs font-bold px-2.5 py-0.5 rounded-full border ${badge.cls}">
              ${badge.text}
            </span>
          </div>
          <p class="text-sm sm:text-base font-semibold text-slate-900 mb-4">${window.QuizForge.App.escapeHtml(item.question)}</p>
          <div class="grid sm:grid-cols-2 gap-2.5 mb-3">
            ${item.options.map((opt, idx) => {
              const isCorrectOpt = idx === item.correctIndex;
              const isUserOpt = idx === item.userAnswer;
              let optCls = 'bg-slate-50 border-slate-200 text-slate-700';
              let tag = '';
              if (isCorrectOpt) {
                optCls = 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold';
                tag = '<span class="ml-auto text-[11px] font-bold text-emerald-700">Correct</span>';
              } else if (isUserOpt && !isCorrectOpt) {
                optCls = 'bg-rose-50 border-rose-300 text-rose-900 font-semibold';
                tag = '<span class="ml-auto text-[11px] font-bold text-rose-700">Your Choice</span>';
              }
              return `
                <div class="flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs sm:text-sm ${optCls}">
                  <span class="font-bold">${optLetters[idx]}.</span>
                  <span>${window.QuizForge.App.escapeHtml(opt)}</span>
                  ${tag}
                </div>
              `;
            }).join('')}
          </div>
          ${item.explanation ? `
            <div class="mt-3 pt-3 border-t border-slate-100 text-xs sm:text-sm text-slate-600 bg-indigo-50/40 rounded-lg p-3">
              <span class="font-bold text-indigo-800">Explanation:</span> ${window.QuizForge.App.escapeHtml(item.explanation)}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  },

  exportCSV() {
    const ev = window.QuizForge.State.evaluation;
    if (!ev) return;
    const optLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const rows = [
      ['Section', 'Q#', 'Question', 'Your Answer', 'Correct Answer', 'Status', 'Marks Awarded', 'Max Marks']
    ];
    ev.detailedItems.forEach(item => {
      const userText = item.userAnswer !== undefined ? `${optLetters[item.userAnswer]}: ${item.options[item.userAnswer]}` : 'Skipped';
      const corrText = `${optLetters[item.correctIndex]}: ${item.options[item.correctIndex]}`;
      rows.push([
        item.sectionName,
        item.questionNum,
        item.question,
        userText,
        corrText,
        item.status,
        item.marksAwarded,
        item.maxMarks
      ]);
    });
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'quizforge-evaluation-report.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    window.QuizForge.App.showToast('Evaluation report exported as CSV.', 'success');
  }
};
