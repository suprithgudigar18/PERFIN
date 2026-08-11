// ============================================================
// FinanceFlow — Charts Logic (charts.js)
// Uses Chart.js (loaded via CDN in dashboard.html)
// ============================================================

/* ===== Chart Defaults ===== */
Chart.defaults.color = '#A8B2D8';
Chart.defaults.font.family = 'Inter, sans-serif';
Chart.defaults.font.size = 12;

/* ===== Registered Chart Instances ===== */
let cashflowChartInstance = null;
let expenseChartInstance  = null;
let reportBarInstance     = null;
let reportPieInstance     = null;
let savingsTrendInstance  = null;

/* ===== Cashflow Chart (Bar — Overview) ===== */
function updateCashflowChart() {
  const period = parseInt(document.getElementById('cashflowPeriod')?.value || '6');
  const labels = [], incData = [], expData = [];

  for (let i = period - 1; i >= 0; i--) {
    labels.push(getMonthLabel(i));
    const d = getMonthData(i);
    incData.push(d.inc);
    expData.push(d.exp);
  }

  const ctx = document.getElementById('cashflowChart');
  if (!ctx) return;

  if (cashflowChartInstance) cashflowChartInstance.destroy();

  cashflowChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: incData,
          backgroundColor: 'rgba(0,217,163,0.75)',
          borderColor: '#00D9A3',
          borderWidth: 2,
          borderRadius: 6,
          borderSkipped: false
        },
        {
          label: 'Expenses',
          data: expData,
          backgroundColor: 'rgba(255,77,109,0.75)',
          borderColor: '#FF4D6D',
          borderWidth: 2,
          borderRadius: 6,
          borderSkipped: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            padding: 16,
            color: '#A8B2D8'
          }
        },
        tooltip: {
          backgroundColor: 'rgba(20,21,48,0.95)',
          borderColor: 'rgba(108,99,255,0.4)',
          borderWidth: 1,
          padding: 12,
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${fmt(ctx.raw)}`
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#A8B2D8' }
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: {
            color: '#A8B2D8',
            callback: (v) => fmt(v)
          },
          beginAtZero: true
        }
      }
    }
  });
}

/* ===== Expense Doughnut Chart (Overview) ===== */
function updateExpenseChart() {
  const ctx = document.getElementById('expenseChart');
  if (!ctx) return;

  const catColors = {
    Food:          '#00D9A3',
    Transport:     '#FF6B9D',
    Housing:       '#FFB800',
    Entertainment: '#a855f7',
    Utilities:     '#06b6d4',
    Healthcare:    '#f97316',
    Shopping:      '#6C63FF',
    Education:     '#10b981',
    Other:         '#64748b'
  };

  const catTotals = {};
  state.expenses.forEach(e => {
    catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
  });

  const labels = Object.keys(catTotals);
  const data   = Object.values(catTotals);
  const colors = labels.map(l => catColors[l] || '#6C63FF');
  const total  = data.reduce((s, v) => s + v, 0);

  // Update center label
  document.getElementById('doughnutValue').textContent = fmt(total);

  if (expenseChartInstance) expenseChartInstance.destroy();

  if (labels.length === 0) {
    // Draw empty state
    expenseChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['No Data'],
        datasets: [{ data: [1], backgroundColor: ['rgba(255,255,255,0.07)'], borderWidth: 0 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '72%',
        plugins: { legend: { display: false }, tooltip: { enabled: false } }
      }
    });
    return;
  }

  expenseChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#0C0D24',
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '72%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            usePointStyle: true,
            padding: 12,
            color: '#A8B2D8',
            font: { size: 11 }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(20,21,48,0.95)',
          borderColor: 'rgba(108,99,255,0.4)',
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const pct = ((ctx.raw / total) * 100).toFixed(1);
              return ` ${ctx.label}: ${fmt(ctx.raw)} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

/* ===== Report Bar Chart (Yearly) ===== */
function initReportCharts() {
  // Update year dropdown
  initReportYears();

  const year = parseInt(document.getElementById('reportYear')?.value || new Date().getFullYear());

  // Monthly Bar Chart
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const incData = months.map((_, i) =>
    state.income.filter(t => { const d=new Date(t.date); return d.getMonth()===i && d.getFullYear()===year; }).reduce((s,t)=>s+t.amount, 0)
  );
  const expData = months.map((_, i) =>
    state.expenses.filter(t => { const d=new Date(t.date); return d.getMonth()===i && d.getFullYear()===year; }).reduce((s,t)=>s+t.amount, 0)
  );
  const savData = months.map((_, i) => Math.max(0, incData[i] - expData[i]));

  const barCtx = document.getElementById('reportBarChart');
  if (barCtx) {
    if (reportBarInstance) reportBarInstance.destroy();
    reportBarInstance = new Chart(barCtx, {
      type: 'bar',
      data: {
        labels: months,
        datasets: [
          {
            label: 'Income',
            data: incData,
            backgroundColor: 'rgba(0,217,163,0.7)',
            borderColor: '#00D9A3', borderWidth: 2,
            borderRadius: 5, borderSkipped: false
          },
          {
            label: 'Expenses',
            data: expData,
            backgroundColor: 'rgba(255,77,109,0.7)',
            borderColor: '#FF4D6D', borderWidth: 2,
            borderRadius: 5, borderSkipped: false
          },
          {
            label: 'Savings',
            data: savData,
            type: 'line',
            borderColor: '#FFB800', backgroundColor: 'rgba(255,184,0,0.1)',
            borderWidth: 2.5, fill: true,
            tension: 0.4,
            pointBackgroundColor: '#FFB800', pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', labels: { usePointStyle: true, padding: 16, color: '#A8B2D8' } },
          tooltip: {
            backgroundColor: 'rgba(20,21,48,0.95)',
            borderColor: 'rgba(108,99,255,0.3)', borderWidth: 1, padding: 12,
            callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${fmt(ctx.raw)}` }
          }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#A8B2D8' } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#A8B2D8', callback: (v) => fmt(v) }, beginAtZero: true }
        }
      }
    });
  }

  // Pie Chart (expense category)
  const catColors = {
    Food:'#00D9A3', Transport:'#FF6B9D', Housing:'#FFB800',
    Entertainment:'#a855f7', Utilities:'#06b6d4', Healthcare:'#f97316',
    Shopping:'#6C63FF', Education:'#10b981', Other:'#64748b'
  };

  const catTotals = {};
  state.expenses.filter(t => new Date(t.date).getFullYear() === year).forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });

  const pieCtx = document.getElementById('reportPieChart');
  if (pieCtx) {
    if (reportPieInstance) reportPieInstance.destroy();
    const pieLabels = Object.keys(catTotals);
    const pieData   = Object.values(catTotals);
    const pieColors = pieLabels.map(l => catColors[l] || '#6C63FF');
    reportPieInstance = new Chart(pieCtx, {
      type: 'polarArea',
      data: {
        labels: pieLabels.length ? pieLabels : ['No data'],
        datasets: [{
          data: pieData.length ? pieData : [1],
          backgroundColor: pieData.length ? pieColors.map(c => c + 'CC') : ['rgba(255,255,255,0.07)'],
          borderColor: pieData.length ? pieColors : ['rgba(255,255,255,0.05)'],
          borderWidth: 2
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { usePointStyle: true, padding: 12, color: '#A8B2D8', font: { size: 11 } } },
          tooltip: {
            backgroundColor: 'rgba(20,21,48,0.95)', borderColor: 'rgba(108,99,255,0.3)',
            borderWidth: 1, padding: 10,
            callbacks: { label: (ctx) => ` ${ctx.label}: ${fmt(ctx.raw)}` }
          }
        },
        scales: { r: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { display: false } } }
      }
    });
  }

  // Savings Trend Line Chart
  const trendCtx = document.getElementById('savingsTrendChart');
  if (trendCtx) {
    if (savingsTrendInstance) savingsTrendInstance.destroy();
    let cumSavings = 0;
    const trendData = months.map((_, i) => {
      cumSavings += Math.max(0, incData[i] - expData[i]);
      return cumSavings;
    });
    savingsTrendInstance = new Chart(trendCtx, {
      type: 'line',
      data: {
        labels: months,
        datasets: [{
          label: 'Cumulative Savings',
          data: trendData,
          borderColor: '#6C63FF',
          backgroundColor: createGradient(trendCtx, '#6C63FF', '#00D9A3'),
          borderWidth: 2.5, fill: true, tension: 0.4,
          pointBackgroundColor: '#6C63FF', pointRadius: 4, pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(20,21,48,0.95)', borderColor: 'rgba(108,99,255,0.3)',
            borderWidth: 1, padding: 10,
            callbacks: { label: (ctx) => ` Cumulative Savings: ${fmt(ctx.raw)}` }
          }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#A8B2D8' } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#A8B2D8', callback: (v) => fmt(v) }, beginAtZero: true }
        }
      }
    });
  }
}

/* ===== Gradient Helper ===== */
function createGradient(ctx, color1, color2) {
  const chart = ctx.getContext('2d');
  const gradient = chart.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, color1 + '55');
  gradient.addColorStop(1, color2 + '08');
  return gradient;
}
