(function () {
  'use strict';

  const FE = window.FinanceEngine;
  const STORAGE_KEY = 'mitzpan_finansi_state_v1';

  // Realistic Israeli household default/demo preset
  const DEMO_STATE = {
    activeTab: 'dashboard',
    budget: {
      income: 24500,
      fixedHousing: 6800,
      fixedBills: 2400,
      fixedEducation: 2100,
      fixedTransport: 1800,
      varFood: 3400,
      varLeisure: 1600,
      varShopping: 1200,
      debtPayments: 800,
      monthlySavings: 3200,
      emergencyCash: 72000,
      totalAssets: 2350000,
      totalLiabilities: 1120000
    },
    advisor: {
      goal: 'growth',
      horizon: 'over10',
      emergency: 'partial',
      drawdown: 'wait',
      highDebt: 'no',
      halacha: 'regular'
    },
    compound: {
      initial: 50000,
      monthly: 2000,
      annualReturnPct: 7.5,
      years: 15,
      inflationPct: 2.5,
      feePct: 0.35,
      taxMode: 'real25'
    },
    mortgage: {
      mode: 'mix',
      simpleAmount: 1200000,
      simpleYears: 25,
      simpleRatePct: 4.9,
      cpiAnnualPct: 2.5,
      extraMonthly: 600,
      lumpSumAmount: 80000,
      lumpSumYear: 6,
      tracks: [
        { id: 'kalatz', name: 'קל״צ (קבועה לא צמודה)', amount: 480000, years: 20, ratePct: 4.8, indexed: false },
        { id: 'prime', name: 'פריים (משתנה לא צמודה)', amount: 420000, years: 25, ratePct: 5.5, indexed: false },
        { id: 'madad', name: 'צמודת מדד', amount: 300000, years: 25, ratePct: 3.2, indexed: true }
      ]
    },
    retirement: {
      currentAge: 38,
      targetAge: 65,
      existingCapital: 480000,
      monthlyContribution: 4800,
      desiredMonthlySpending: 15000,
      realReturnPct: 4.5,
      swrPct: 3.8,
      conversionFactor: 200
    },
    vehicles: {
      initial: 50000,
      monthly: 1500,
      years: 10,
      inflationPct: 2.5
    }
  };

  const EMPTY_STATE = {
    activeTab: 'dashboard',
    budget: {
      income: 15000,
      fixedHousing: 4500,
      fixedBills: 1500,
      fixedEducation: 1000,
      fixedTransport: 1200,
      varFood: 2500,
      varLeisure: 1000,
      varShopping: 800,
      debtPayments: 0,
      monthlySavings: 1500,
      emergencyCash: 25000,
      totalAssets: 150000,
      totalLiabilities: 0
    },
    advisor: {
      goal: 'growth',
      horizon: 'over10',
      emergency: 'partial',
      drawdown: 'wait',
      highDebt: 'no',
      halacha: 'regular'
    },
    compound: {
      initial: 20000,
      monthly: 1000,
      annualReturnPct: 7.0,
      years: 10,
      inflationPct: 2.5,
      feePct: 0.35,
      taxMode: 'real25'
    },
    mortgage: {
      mode: 'mix',
      simpleAmount: 1000000,
      simpleYears: 25,
      simpleRatePct: 4.8,
      cpiAnnualPct: 2.5,
      extraMonthly: 0,
      lumpSumAmount: 0,
      lumpSumYear: 5,
      tracks: [
        { id: 'kalatz', name: 'קל״צ (קבועה לא צמודה)', amount: 400000, years: 20, ratePct: 4.8, indexed: false },
        { id: 'prime', name: 'פריים (משתנה לא צמודה)', amount: 350000, years: 25, ratePct: 5.5, indexed: false },
        { id: 'madad', name: 'צמודת מדד', amount: 250000, years: 25, ratePct: 3.2, indexed: true }
      ]
    },
    retirement: {
      currentAge: 35,
      targetAge: 65,
      existingCapital: 250000,
      monthlyContribution: 3500,
      desiredMonthlySpending: 13000,
      realReturnPct: 4.5,
      swrPct: 3.8,
      conversionFactor: 200
    },
    vehicles: {
      initial: 30000,
      monthly: 1000,
      years: 10,
      inflationPct: 2.5
    }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEMO_STATE);
      const parsed = JSON.parse(raw);
      return Object.assign(deepClone(DEMO_STATE), parsed);
    } catch (_) {
      return deepClone(DEMO_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  let state = loadState();
  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, 2600);
  }

  // Formatting helpers with strict LTR isolation
  function fmtNIS(n) {
    const num = Math.round(Number(n) || 0);
    const sign = num < 0 ? '-' : '';
    return '<span class="ltr-num">' + sign + '₪' + Math.abs(num).toLocaleString('en-US') + '</span>';
  }

  function fmtNISPlain(n) {
    const num = Math.round(Number(n) || 0);
    const sign = num < 0 ? '-' : '';
    return sign + '₪' + Math.abs(num).toLocaleString('en-US');
  }

  function fmtShortNIS(n) {
    const num = Number(n) || 0;
    const abs = Math.abs(num);
    const sign = num < 0 ? '-' : '';
    if (abs >= 1000000) return sign + '₪' + (abs / 1000000).toFixed(1) + 'M';
    if (abs >= 1000) return sign + '₪' + Math.round(abs / 1000) + 'K';
    return sign + '₪' + Math.round(abs);
  }

  function fmtPct(n, digits) {
    const d = digits !== undefined ? digits : 1;
    const num = Number(n) || 0;
    return '<span class="ltr-num">' + num.toFixed(d).replace(/\.0$/, '') + '%</span>';
  }

  function fmtNum(n, digits) {
    const d = digits !== undefined ? digits : 0;
    const num = Number(n) || 0;
    return '<span class="ltr-num">' + num.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + '</span>';
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function $(id) {
    return document.getElementById(id);
  }

  // =========================================================================
  // NAVIGATION
  // =========================================================================
  function switchTab(tabId) {
    state.activeTab = tabId;
    saveState();
    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      const active = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.module-panel').forEach(function (panel) {
      panel.classList.toggle('is-active', panel.id === 'panel-' + tabId);
    });
  }

  // =========================================================================
  // MODULE 1: BUDGET & HEALTH DASHBOARD
  // =========================================================================
  function syncBudgetInputsFromState() {
    const b = state.budget;
    $('b-income').value = b.income;
    $('b-savings').value = b.monthlySavings;
    $('b-housing').value = b.fixedHousing;
    $('b-bills').value = b.fixedBills;
    $('b-education').value = b.fixedEducation;
    $('b-transport').value = b.fixedTransport;
    $('b-food').value = b.varFood;
    $('b-leisure').value = b.varLeisure;
    $('b-shopping').value = b.varShopping;
    $('b-debt').value = b.debtPayments;
    $('b-emergency').value = b.emergencyCash;
    $('b-assets').value = b.totalAssets;
    $('b-liabilities').value = b.totalLiabilities;
  }

  function renderHealthGauge(score, tone) {
    const colorMap = { good: '#15803D', mid: '#0F766E', warn: '#D97706', danger: '#DC2626' };
    const color = colorMap[tone] || '#0F766E';
    const r = 64;
    const cx = 85;
    const cy = 84;
    const halfCirc = Math.PI * r;
    const filled = halfCirc * (Math.max(0, Math.min(100, score)) / 100);

    $('health-gauge').innerHTML =
      '<svg viewBox="0 0 170 105" role="img" aria-label="ציון בריאות פיננסית ' + score + ' מתוך 100">' +
        '<path d="M 21 84 A 64 64 0 0 1 149 84" fill="none" stroke="#E2E8E5" stroke-width="14" stroke-linecap="round"/>' +
        '<path d="M 21 84 A 64 64 0 0 1 149 84" fill="none" stroke="' + color + '" stroke-width="14" stroke-linecap="round" ' +
          'stroke-dasharray="' + filled.toFixed(1) + ' ' + halfCirc.toFixed(1) + '"/>' +
        '<text x="' + cx + '" y="76" text-anchor="middle" font-family="Heebo, sans-serif" font-size="30" font-weight="800" fill="#0F172A" direction="ltr">' + score + '</text>' +
        '<text x="' + cx + '" y="96" text-anchor="middle" font-family="Assistant, sans-serif" font-size="11.5" font-weight="600" fill="#64748B">מתוך 100</text>' +
      '</svg>';
  }

  function render503020Chart(res) {
    const rows = [
      { label: 'צרכים הכרחיים', actual: res.buckets.needsPct, target: 50, amt: res.buckets.needsAmount, color: '#0B3B3C' },
      { label: 'איכות חיים ופנאי', actual: res.buckets.wantsPct, target: 30, amt: res.buckets.wantsAmount, color: '#D97706' },
      { label: 'חיסכון והפחתת חוב', actual: res.buckets.futurePct, target: 20, amt: res.buckets.futureAmount, color: '#0F766E' }
    ];

    const W = 560;
    const rowH = 68;
    const H = rows.length * rowH + 22;
    const barLeft = 18;
    const barMaxW = 352;

    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="השוואת תקציב לכלל 50/30/20">';
    rows.forEach(function (row, idx) {
      const y = idx * rowH + 14;
      const actualW = Math.min(100, Math.max(0, row.actual)) / 100 * barMaxW;
      const targetX = barLeft + (row.target / 100) * barMaxW;
      // Label on right side for RTL feel
      svg += '<text x="' + (W - 10) + '" y="' + (y + 14) + '" text-anchor="start" direction="rtl" font-family="Heebo, sans-serif" font-size="13" font-weight="700" fill="#0F172A">' + row.label + '</text>';
      svg += '<text x="' + (W - 10) + '" y="' + (y + 34) + '" text-anchor="end" direction="ltr" font-family="Heebo, sans-serif" font-size="12" font-weight="700" fill="' + row.color + '">' +
        row.actual.toFixed(1) + '% (' + fmtNISPlain(row.amt) + ')</text>';

      // Background track
      svg += '<rect x="' + barLeft + '" y="' + (y + 8) + '" width="' + barMaxW + '" height="18" rx="9" fill="#EFF4F2"/>';
      // Actual bar
      svg += '<rect x="' + barLeft + '" y="' + (y + 8) + '" width="' + Math.max(4, actualW).toFixed(1) + '" height="18" rx="9" fill="' + row.color + '"/>';
      // Target marker line
      svg += '<line x1="' + targetX.toFixed(1) + '" y1="' + (y + 2) + '" x2="' + targetX.toFixed(1) + '" y2="' + (y + 32) + '" stroke="#0F172A" stroke-width="2" stroke-dasharray="3,2"/>';
      svg += '<text x="' + targetX.toFixed(1) + '" y="' + (y + 46) + '" text-anchor="middle" direction="ltr" font-family="Assistant, sans-serif" font-size="10.5" font-weight="700" fill="#475569">יעד ' + row.target + '%</text>';
    });
    svg += '</svg>';
    $('chart-503020').innerHTML = svg;
  }

  function renderBudget() {
    const res = FE.computeBudgetHealth(state.budget);
    $('kpi-cashflow').innerHTML = fmtNIS(res.freeCashflow);
    $('kpi-cashflow-meta').textContent = res.freeCashflow >= 0
      ? 'יתרה פנויה אחרי הוצאות והפקדות'
      : 'גירעון חודשי — נדרש איזון תקציב';

    const srEl = $('kpi-savings-rate');
    srEl.innerHTML = fmtPct(res.savingsRatePct, 1);
    srEl.className = 'kpi-value ' + (res.savingsRatePct >= 20 ? 'tone-good' : (res.savingsRatePct >= 10 ? '' : 'tone-warn'));

    const emEl = $('kpi-emergency');
    emEl.innerHTML = fmtNum(res.emergencyMonths, 1) + ' חודשים';
    emEl.className = 'kpi-value ' + (res.emergencyMonths >= 6 ? 'tone-good' : (res.emergencyMonths >= 3 ? '' : 'tone-warn'));
    $('kpi-emergency-meta').innerHTML = 'יעד 6 חודשים: ' + fmtNIS(res.emergencyTargetAmount);

    const nwEl = $('kpi-networth');
    nwEl.innerHTML = fmtNIS(res.netWorth);
    nwEl.className = 'kpi-value ' + (res.netWorth >= 0 ? 'tone-good' : 'tone-danger');

    $('summary-total-exp').innerHTML = fmtNIS(res.totalExpenses);
    $('summary-dti').innerHTML = fmtPct(res.debtToIncomePct, 1);

    const badge = $('health-badge');
    badge.textContent = res.healthLabel;
    badge.className = 'badge badge-' + res.healthTone;

    renderHealthGauge(res.healthScore, res.healthTone);
    render503020Chart(res);

    $('budget-insights').innerHTML = res.insights.map(function (ins) {
      return '<div class="insight-item tone-' + ins.tone + '">' +
        '<div class="insight-title">' + escHtml(ins.title) + '</div>' +
        '<div class="insight-body">' + escHtml(ins.body) + '</div>' +
      '</div>';
    }).join('');
  }

  // =========================================================================
  // MODULE 2: INTERACTIVE INVESTMENT ADVISOR
  // =========================================================================
  function syncAdvisorButtonsFromState() {
    document.querySelectorAll('#advisor-quiz .quiz-q').forEach(function (qEl) {
      const qKey = qEl.getAttribute('data-q');
      const curVal = state.advisor[qKey];
      qEl.querySelectorAll('.quiz-opt').forEach(function (btn) {
        btn.classList.toggle('is-selected', btn.getAttribute('data-val') === curVal);
      });
    });
  }

  function renderAdvisorDonut(alloc) {
    const segs = [
      { label: 'מניות עולמיות ומדדים', pct: alloc.stocks, color: '#0B3B3C' },
      { label: 'אג״ח ממשלתי / קונצרני', pct: alloc.bonds, color: '#14B8A6' },
      { label: 'קרן כספית / נזיל', pct: alloc.moneyMarket, color: '#D97706' }
    ];
    const r = 68;
    const cx = 95;
    const cy = 95;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    let circles = '';
    segs.forEach(function (s) {
      const len = (s.pct / 100) * circ;
      circles += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="24" ' +
        'stroke-dasharray="' + len.toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" ' +
        'transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
      offset += len;
    });

    $('adv-donut').innerHTML =
      '<svg viewBox="0 0 190 190" role="img" aria-label="תרשים הקצאת נכסים מומלצת">' +
        circles +
        '<text x="' + cx + '" y="91" text-anchor="middle" font-family="Heebo, sans-serif" font-size="22" font-weight="800" fill="#0B3B3C" direction="ltr">' + alloc.stocks + '%</text>' +
        '<text x="' + cx + '" y="111" text-anchor="middle" font-family="Assistant, sans-serif" font-size="12" font-weight="600" fill="#475569">מניות / מדדים</text>' +
      '</svg>';

    $('adv-legend').innerHTML = segs.map(function (s) {
      return '<div class="legend-row">' +
        '<span class="legend-label"><span class="dot" style="background:' + s.color + '"></span>' + s.label + '</span>' +
        '<strong><span class="ltr-num">' + s.pct + '%</span></strong>' +
      '</div>';
    }).join('');
  }

  function renderAdvisor() {
    const plan = FE.computeAdvisorPlan(state.advisor);
    $('adv-profile-name').textContent = plan.profile.name;
    $('adv-badge').textContent = plan.profile.badge;
    $('adv-return-range').innerHTML = '<span class="ltr-num">' + plan.profile.expectedReturnRange + '</span>';
    $('adv-volatility-note').textContent = plan.profile.volatilityNote;

    renderAdvisorDonut(plan.allocation);

    $('adv-halacha-container').innerHTML = plan.halachaNote.enabled
      ? '<div class="halacha-box"><h4>✦ ' + escHtml(plan.halachaNote.title) + '</h4><p>' + escHtml(plan.halachaNote.body) + '</p></div>'
      : '';

    $('adv-ladder').innerHTML = plan.actionSteps.map(function (st) {
      const badgeTone = st.tone === 'neutral' ? 'info' : st.tone;
      return '<div class="ladder-step tone-' + st.tone + '">' +
        '<div class="ladder-num"><span class="ltr-num">' + st.step + '</span></div>' +
        '<div class="ladder-content">' +
          '<h4>' + escHtml(st.title) + ' <span class="badge badge-' + badgeTone + '">' + escHtml(st.priority) + '</span></h4>' +
          '<p>' + escHtml(st.desc) + '</p>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  // =========================================================================
  // MODULE 3: COMPOUND INTEREST SIMULATOR
  // =========================================================================
  function syncCompoundInputsFromState() {
    const c = state.compound;
    $('c-initial').value = c.initial;
    $('c-monthly').value = c.monthly;
    $('c-return').value = c.annualReturnPct;
    $('c-years').value = c.years;
    $('c-inflation').value = c.inflationPct;
    $('c-fee').value = c.feePct;
    document.querySelectorAll('#c-tax-seg .seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-tax') === c.taxMode);
    });
  }

  function renderCompoundChart(sim) {
    const pts = sim.yearly;
    const W = 580;
    const H = 290;
    const padL = 62;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxY = Math.max(10000, sim.finalGrossNoFee * 1.06);
    const maxX = Math.max(1, sim.years);

    function xOf(yr) { return padL + (yr / maxX) * plotW; }
    function yOf(val) { return padT + plotH - (val / maxY) * plotH; }

    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="גרף צמיחת ריבית דריבית לאורך שנים">';

    // Horizontal grid lines & Y axis labels
    for (let i = 0; i <= 4; i++) {
      const v = (maxY / 4) * i;
      const y = yOf(v);
      svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#E2E8E5" stroke-width="1"/>';
      svg += '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" direction="ltr" font-family="Heebo, sans-serif" font-size="11" fill="#64748B">' + fmtShortNIS(v) + '</text>';
    }

    // Stacked area: Total Net Before Tax (teal)
    let areaTotal = 'M ' + xOf(0).toFixed(1) + ' ' + yOf(0).toFixed(1);
    pts.forEach(function (p) { areaTotal += ' L ' + xOf(p.year).toFixed(1) + ' ' + yOf(p.valueBeforeTax).toFixed(1); });
    areaTotal += ' L ' + xOf(maxX).toFixed(1) + ' ' + yOf(0).toFixed(1) + ' Z';
    svg += '<path d="' + areaTotal + '" fill="rgba(20, 184, 166, 0.28)" stroke="#0F766E" stroke-width="2.5"/>';

    // Stacked area: Principal (deep emerald-navy)
    let areaPrinc = 'M ' + xOf(0).toFixed(1) + ' ' + yOf(0).toFixed(1);
    pts.forEach(function (p) { areaPrinc += ' L ' + xOf(p.year).toFixed(1) + ' ' + yOf(p.principal).toFixed(1); });
    areaPrinc += ' L ' + xOf(maxX).toFixed(1) + ' ' + yOf(0).toFixed(1) + ' Z';
    svg += '<path d="' + areaPrinc + '" fill="rgba(11, 59, 60, 0.78)" stroke="#0B3B3C" stroke-width="2"/>';

    // Dashed line: Gross without fees (gold)
    let lineGross = pts.map(function (p, i) {
      return (i === 0 ? 'M ' : 'L ') + xOf(p.year).toFixed(1) + ' ' + yOf(p.grossNoFee).toFixed(1);
    }).join(' ');
    svg += '<path d="' + lineGross + '" fill="none" stroke="#D97706" stroke-width="2" stroke-dasharray="5,4"/>';

    // Dashed line: Real Purchasing Power (slate)
    let lineReal = pts.map(function (p, i) {
      return (i === 0 ? 'M ' : 'L ') + xOf(p.year).toFixed(1) + ' ' + yOf(p.realValueBeforeTax).toFixed(1);
    }).join(' ');
    svg += '<path d="' + lineReal + '" fill="none" stroke="#64748B" stroke-width="2" stroke-dasharray="3,3"/>';

    // X-axis year ticks
    const tickCount = Math.min(6, maxX);
    for (let t = 0; t <= tickCount; t++) {
      const yr = Math.round((maxX / tickCount) * t);
      const x = xOf(yr);
      svg += '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" direction="ltr" font-family="Heebo, sans-serif" font-size="11" fill="#64748B">שנה ' + yr + '</text>';
    }

    svg += '</svg>';
    $('chart-compound').innerHTML = svg;
  }

  function renderCompound() {
    const c = state.compound;
    $('c-initial-lbl').innerHTML = fmtNIS(c.initial);
    $('c-monthly-lbl').innerHTML = fmtNIS(c.monthly);
    $('c-return-lbl').innerHTML = fmtPct(c.annualReturnPct, 2);
    $('c-years-lbl').innerHTML = fmtNum(c.years, 0) + ' שנים';
    $('c-inflation-lbl').innerHTML = fmtPct(c.inflationPct, 2);
    $('c-fee-lbl').innerHTML = fmtPct(c.feePct, 2);

    const sim = FE.computeCompoundSimulation(c);
    $('cmp-gross').innerHTML = fmtNIS(sim.finalNominalBeforeTax);
    $('cmp-principal-meta').innerHTML = 'סך הפקדות (קרן): ' + fmtNIS(sim.totalPrincipal);
    $('cmp-tax').innerHTML = fmtNIS(sim.estimatedTax);
    $('cmp-tax-meta').innerHTML = 'מס אפקטיבי מהרווח: ' + fmtPct(sim.effectiveTaxRatePct, 1);
    $('cmp-net').innerHTML = fmtNIS(sim.finalNetAfterTax);
    $('cmp-fee-meta').innerHTML = 'אובדן מצטבר מדמי ניהול: ' + fmtNIS(sim.totalFeeDrag);
    $('cmp-real').innerHTML = fmtNIS(sim.realPurchasingPower);

    renderCompoundChart(sim);

    const exemptCompare = FE.computeCompoundSimulation(Object.assign({}, c, { taxMode: 'exempt' }));
    const taxSavedIfExempt = Math.max(0, exemptCompare.finalNetAfterTax - sim.finalNetAfterTax);
    $('cmp-takeaway').innerHTML =
      '<div class="insight-title">תובנת מס ודמי ניהול</div>' +
      '<div class="insight-body">מתוך שווי נטו של ' + fmtNIS(sim.finalNetAfterTax) + ', הרווח הנקי (אחרי מס) הוא ' +
      fmtNIS(Math.max(0, sim.finalNetAfterTax - sim.totalPrincipal)) + '. דמי ניהול של ' + fmtPct(c.feePct, 2) +
      ' גורעים ' + fmtNIS(sim.totalFeeDrag) + ' מהתוצאה הסופית' +
      (taxSavedIfExempt > 0 ? ', ופטור ממס (כמו בקרן השתלמות) היה מוסיף עוד ' + fmtNIS(taxSavedIfExempt) + ' נטו לכיס!' : ' — ובמסלול פטור ממס אתם שומרים 100% מהרווח!') +
      '</div>';
  }

  // =========================================================================
  // MODULE 4: MORTGAGE & EARLY PREPAYMENT SIMULATOR
  // =========================================================================
  function syncMortgageInputsFromState() {
    const m = state.mortgage;
    document.querySelectorAll('#m-mode-seg .seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-mode') === m.mode);
    });
    $('m-simple-box').style.display = m.mode === 'simple' ? 'block' : 'none';
    $('m-mix-box').style.display = m.mode === 'mix' ? 'block' : 'none';

    $('m-simple-amount').value = m.simpleAmount;
    $('m-simple-years').value = m.simpleYears;
    $('m-simple-rate').value = m.simpleRatePct;
    $('m-cpi').value = m.cpiAnnualPct;
    $('m-extra-mo').value = m.extraMonthly;
    $('m-lump-amt').value = m.lumpSumAmount;
    $('m-lump-yr').value = m.lumpSumYear;

    if (m.tracks && m.tracks.length >= 3) {
      $('t1-amt').value = m.tracks[0].amount;
      $('t1-yrs').value = m.tracks[0].years;
      $('t1-rate').value = m.tracks[0].ratePct;

      $('t2-amt').value = m.tracks[1].amount;
      $('t2-yrs').value = m.tracks[1].years;
      $('t2-rate').value = m.tracks[1].ratePct;

      $('t3-amt').value = m.tracks[2].amount;
      $('t3-yrs').value = m.tracks[2].years;
      $('t3-rate').value = m.tracks[2].ratePct;
    }
  }

  function renderMortgageChart(res) {
    const basePts = res.baseline.yearlyBalances;
    const shortPts = res.shortened.yearlyBalances;
    const W = 580;
    const H = 265;
    const padL = 62;
    const padR = 18;
    const padT = 16;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxY = Math.max(100000, res.totalLoan * 1.05);
    const maxX = Math.max(1, res.maxYears);

    function xOf(yr) { return padL + (yr / maxX) * plotW; }
    function yOf(val) { return padT + plotH - (val / maxY) * plotH; }

    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="גרף יתרת קרן משכנתא לאורך שנים">';

    for (let i = 0; i <= 4; i++) {
      const v = (maxY / 4) * i;
      const y = yOf(v);
      svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#E2E8E5" stroke-width="1"/>';
      svg += '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" direction="ltr" font-family="Heebo, sans-serif" font-size="11" fill="#64748B">' + fmtShortNIS(v) + '</text>';
    }

    // Baseline curve
    const baseLine = basePts.map(function (p, i) {
      return (i === 0 ? 'M ' : 'L ') + xOf(p.year).toFixed(1) + ' ' + yOf(p.balance).toFixed(1);
    }).join(' ');
    svg += '<path d="' + baseLine + '" fill="none" stroke="#94A3B8" stroke-width="2.5" stroke-dasharray="6,4"/>';

    // Shortened area + curve
    let shortArea = 'M ' + xOf(0).toFixed(1) + ' ' + yOf(0).toFixed(1);
    shortPts.forEach(function (p) { shortArea += ' L ' + xOf(p.year).toFixed(1) + ' ' + yOf(p.balance).toFixed(1); });
    shortArea += ' L ' + xOf(maxX).toFixed(1) + ' ' + yOf(0).toFixed(1) + ' Z';
    svg += '<path d="' + shortArea + '" fill="rgba(15, 118, 110, 0.14)"/>';

    const shortLine = shortPts.map(function (p, i) {
      return (i === 0 ? 'M ' : 'L ') + xOf(p.year).toFixed(1) + ' ' + yOf(p.balance).toFixed(1);
    }).join(' ');
    svg += '<path d="' + shortLine + '" fill="none" stroke="#0F766E" stroke-width="3"/>';

    const tickCount = Math.min(6, maxX);
    for (let t = 0; t <= tickCount; t++) {
      const yr = Math.round((maxX / tickCount) * t);
      svg += '<text x="' + xOf(yr).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" direction="ltr" font-family="Heebo, sans-serif" font-size="11" fill="#64748B">שנה ' + yr + '</text>';
    }

    svg += '</svg>';
    $('chart-mortgage').innerHTML = svg;
  }

  function renderMortgage() {
    const m = state.mortgage;
    $('m-cpi-lbl').innerHTML = fmtPct(m.cpiAnnualPct, 2);
    $('m-lump-yr-lbl').innerHTML = 'שנה ' + fmtNum(m.lumpSumYear, 0);

    const res = FE.computeMortgage(m);
    $('m-first-pmt').innerHTML = fmtNIS(res.baseline.firstMonthPayment);
    $('m-total-loan-meta').innerHTML = 'סך הלוואה: ' + fmtNIS(res.totalLoan);
    $('m-peak-pmt').innerHTML = fmtNIS(res.baseline.peakMonthPayment);
    $('m-total-int').innerHTML = fmtNIS(res.baseline.totalInterest);
    $('m-total-paid-meta').innerHTML = 'סך החזר כולל: ' + fmtNIS(res.baseline.totalPaid);
    $('m-per-shekel').innerHTML = '<span class="ltr-num">₪' + res.baseline.costPerShekel.toFixed(2) + '</span>';

    if (m.mode === 'mix' && res.tracks.length >= 3) {
      $('t1-share').innerHTML = fmtPct(res.tracks[0].sharePct, 0);
      $('t2-share').innerHTML = fmtPct(res.tracks[1].sharePct, 0);
      $('t3-share').innerHTML = fmtPct(res.tracks[2].sharePct, 0);
    }

    renderMortgageChart(res);

    if (res.hasPrepay && (res.interestSaved > 0 || res.monthsSaved > 0)) {
      const yStr = res.yearsSavedPart === 1 ? 'שנה אחת' : (res.yearsSavedPart === 2 ? 'שנתיים' : (res.yearsSavedPart > 2 ? res.yearsSavedPart + ' שנים' : ''));
      const mStr = res.monthsSavedPart === 1 ? 'חודש אחד' : (res.monthsSavedPart === 2 ? 'חודשיים' : (res.monthsSavedPart > 2 ? res.monthsSavedPart + ' חודשים' : ''));
      const timeStr = yStr + (yStr && mStr ? ' ו-' : '') + (mStr || (!yStr ? '0 חודשים' : ''));
      $('m-saved-text').innerHTML = 'חיסכון של ' + fmtNIS(res.interestSaved) + ' בריבית וקיצור של ' + timeStr + '!';
      $('m-saved-badge').textContent = 'קיצור אפקטיבי';
    } else {
      $('m-saved-text').textContent = 'הזינו תוספת חודשית או פירעון חד-פעמי כדי לראות כמה ריבית ושנים תחסכו.';
      $('m-saved-badge').textContent = 'ללא פירעון מוקדם';
    }

    // Compact track summary cards
    $('m-tracks-table').innerHTML = res.tracks.map(function (t) {
      return '<div class="legend-row" style="margin-bottom:6px;">' +
        '<span class="legend-label">' + escHtml(t.name) + ' (' + fmtPct(t.sharePct, 0) + ')</span>' +
        '<span style="font-size:0.83rem;color:var(--ink-secondary);">החזר ראשוני: <strong>' + fmtNIS(t.firstPayment) + '</strong> · ריבית: <strong>' + fmtNIS(t.totalInterest) + '</strong></span>' +
      '</div>';
    }).join('');
  }

  // =========================================================================
  // MODULE 5: RETIREMENT & FIRE SIMULATOR
  // =========================================================================
  function syncRetirementInputsFromState() {
    const r = state.retirement;
    $('r-age').value = r.currentAge;
    $('r-target-age').value = r.targetAge;
    $('r-existing').value = r.existingCapital;
    $('r-monthly').value = r.monthlyContribution;
    $('r-spending').value = r.desiredMonthlySpending;
    $('r-return').value = r.realReturnPct;
    $('r-swr').value = r.swrPct;
    $('r-factor').value = r.conversionFactor;
  }

  function renderRetirementChart(res) {
    const pts = res.trajectory;
    const W = 580;
    const H = 275;
    const padL = 62;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxY = Math.max(res.projectedCapital, res.requiredFireCapital, 500000) * 1.1;
    const minAge = res.currentAge;
    const maxAge = Math.max(minAge + 1, res.targetAge);

    function xOf(age) { return padL + ((age - minAge) / (maxAge - minAge)) * plotW; }
    function yOf(val) { return padT + plotH - (val / maxY) * plotH; }

    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="גרף צבירה לפרישה מול יעד עצמאות כלכלית">';

    for (let i = 0; i <= 4; i++) {
      const v = (maxY / 4) * i;
      const y = yOf(v);
      svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#E2E8E5" stroke-width="1"/>';
      svg += '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" direction="ltr" font-family="Heebo, sans-serif" font-size="11" fill="#64748B">' + fmtShortNIS(v) + '</text>';
    }

    // Accumulation area & curve
    let area = 'M ' + xOf(minAge).toFixed(1) + ' ' + yOf(0).toFixed(1);
    pts.forEach(function (p) { area += ' L ' + xOf(p.age).toFixed(1) + ' ' + yOf(p.capital).toFixed(1); });
    area += ' L ' + xOf(maxAge).toFixed(1) + ' ' + yOf(0).toFixed(1) + ' Z';
    svg += '<path d="' + area + '" fill="rgba(15, 118, 110, 0.16)"/>';

    const line = pts.map(function (p, i) {
      return (i === 0 ? 'M ' : 'L ') + xOf(p.age).toFixed(1) + ' ' + yOf(p.capital).toFixed(1);
    }).join(' ');
    svg += '<path d="' + line + '" fill="none" stroke="#0F766E" stroke-width="3"/>';

    // Horizontal Target FIRE Line
    const targetY = yOf(res.requiredFireCapital);
    svg += '<line x1="' + padL + '" y1="' + targetY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + targetY.toFixed(1) + '" stroke="#D97706" stroke-width="2.2" stroke-dasharray="6,4"/>';
    svg += '<text x="' + (W - padR - 6) + '" y="' + Math.max(14, targetY - 6).toFixed(1) + '" text-anchor="start" direction="rtl" font-family="Heebo, sans-serif" font-size="11.5" font-weight="700" fill="#B45309">יעד עצמאות: <tspan direction="ltr" unicode-bidi="isolate">' + fmtShortNIS(res.requiredFireCapital) + '</tspan></text>';

    const tickCount = Math.min(6, maxAge - minAge);
    for (let t = 0; t <= tickCount; t++) {
      const age = Math.round(minAge + ((maxAge - minAge) / tickCount) * t);
      svg += '<text x="' + xOf(age).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" direction="ltr" font-family="Heebo, sans-serif" font-size="11" fill="#64748B">גיל ' + age + '</text>';
    }

    svg += '</svg>';
    $('chart-retirement').innerHTML = svg;
  }

  function renderRetirement() {
    const r = state.retirement;
    $('r-spending-lbl').innerHTML = fmtNIS(r.desiredMonthlySpending);
    $('r-return-lbl').innerHTML = fmtPct(r.realReturnPct, 2);
    $('r-swr-lbl').innerHTML = fmtPct(r.swrPct, 1);
    $('r-factor-lbl').innerHTML = fmtNum(r.conversionFactor, 0);

    const res = FE.computeRetirementPlan(r);
    $('r-req-capital').innerHTML = fmtNIS(res.requiredFireCapital);
    $('r-req-meta').innerHTML = 'לפי משיכה של ' + fmtPct(res.swrPct, 1) + ' לשנה (פנסיה: ' + fmtNIS(res.requiredPensionCapital) + ')';
    $('r-proj-capital').innerHTML = fmtNIS(res.projectedCapital);
    $('r-progress-meta').innerHTML = fmtPct(res.progressFirePct, 0) + ' מיעד העצמאות הכלכלית';
    $('r-est-pension').innerHTML = fmtNIS(res.estMonthlyPension);
    $('r-swr-meta').innerHTML = 'או ' + fmtNIS(res.estMonthlySwr) + ' בחודש לפי כלל ' + fmtPct(res.swrPct, 1);

    const gapEl = $('r-gap-val');
    gapEl.innerHTML = fmtNIS(res.monthlyGapPension);
    gapEl.className = 'kpi-value ' + (res.monthlyGapPension >= 0 ? 'tone-good' : 'tone-warn');
    $('r-gap-meta').textContent = res.monthlyGapPension >= 0 ? 'עודף חודשי מעל ההוצאה הרצויה' : 'פער חודשי מול ההוצאה הרצויה';

    renderRetirementChart(res);

    const insBox = $('r-insight');
    if (res.monthlyGapSwr >= 0) {
      insBox.className = 'insight-item tone-good';
      insBox.innerHTML =
        '<div class="insight-title">במסלול מצוין לעצמאות כלכלית!</div>' +
        '<div class="insight-body">בגיל ' + fmtNum(res.targetAge, 0) + ' (בעוד ' + fmtNum(res.yearsToTarget, 0) + ' שנים) הצבירה הריאלית הצפויה שלכם תעמוד על ' +
        fmtNIS(res.projectedCapital) + ' — מעל היעד הנדרש. הקצבה המשוערת לפי מקדם ' + fmtNum(res.conversionFactor, 0) + ' היא ' + fmtNIS(res.estMonthlyPension) + ' בחודש (בערכי היום).</div>';
    } else {
      insBox.className = 'insight-item tone-warn';
      insBox.innerHTML =
        '<div class="insight-title">כך סוגרים את פער העצמאות הכלכלית</div>' +
        '<div class="insight-body">כדי להגיע ליעד העצמאות המלא (' + fmtNIS(res.requiredFireCapital) + ') בגיל ' + fmtNum(res.targetAge, 0) +
        ', תוספת הפקדה חודשית של כ-' + fmtNIS(res.extraMonthlyNeededForFire) + ' (או הפחתת דמי ניהול / דחיית גיל היעד ב-2–3 שנים) תסגור את הפער. שימו לב שקצבת זקנה מביטוח לאומי עשויה להשלים חלק מההוצאה בגיל הפרישה החוקי.</div>';
    }
  }

  // =========================================================================
  // MODULE 6: ISRAELI VEHICLES SIDE-BY-SIDE COMPARISON
  // =========================================================================
  function syncVehiclesInputsFromState() {
    const v = state.vehicles;
    $('v-initial').value = v.initial;
    $('v-monthly').value = v.monthly;
    $('v-years').value = v.years;
    $('v-inflation').value = v.inflationPct;
  }

  function renderVehiclesChart(cmp) {
    const items = cmp.vehicles;
    const W = 660;
    const rowH = 58;
    const H = items.length * rowH + 24;
    const barLeft = 18;
    const barMaxW = 368;
    const maxVal = Math.max(10000, Math.max.apply(null, items.map(function (v) { return v.finalNetAfterTax; })) * 1.05);
    const colors = ['#64748B', '#0D9488', '#D97706', '#0B3B3C'];

    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="השוואת שווי נטו בין 4 אפיקי השקעה בישראל">';
    items.forEach(function (v, idx) {
      const y = idx * rowH + 14;
      const totalW = (v.finalNetAfterTax / maxVal) * barMaxW;
      const princW = (v.totalPrincipal / maxVal) * barMaxW;

      svg += '<text x="' + (W - 10) + '" y="' + (y + 15) + '" text-anchor="start" direction="rtl" font-family="Heebo, sans-serif" font-size="12.5" font-weight="700" fill="#0F172A">' + escHtml(v.name) + '</text>';
      svg += '<text x="' + (W - 10) + '" y="' + (y + 35) + '" text-anchor="end" direction="ltr" font-family="Heebo, sans-serif" font-size="12.5" font-weight="800" fill="' + colors[idx] + '">' +
        fmtNISPlain(v.finalNetAfterTax) + '</text>';

      svg += '<rect x="' + barLeft + '" y="' + (y + 9) + '" width="' + barMaxW + '" height="22" rx="11" fill="#EFF4F2"/>';
      svg += '<rect x="' + barLeft + '" y="' + (y + 9) + '" width="' + Math.max(8, totalW).toFixed(1) + '" height="22" rx="11" fill="' + colors[idx] + '"/>';
      svg += '<rect x="' + barLeft + '" y="' + (y + 9) + '" width="' + Math.max(4, princW).toFixed(1) + '" height="22" rx="11" fill="rgba(255,255,255,0.28)"/>';
    });
    svg += '</svg>';
    $('chart-vehicles').innerHTML = svg;
  }

  function renderVehicles() {
    const v = state.vehicles;
    $('v-initial-lbl').innerHTML = fmtNIS(v.initial);
    $('v-monthly-lbl').innerHTML = fmtNIS(v.monthly);
    $('v-years-lbl').innerHTML = fmtNum(v.years, 0) + ' שנים';
    $('v-inflation-lbl').innerHTML = fmtPct(v.inflationPct, 2);

    const cmp = FE.compareIsraeliVehicles(v);
    renderVehiclesChart(cmp);

    const bestNet = Math.max.apply(null, cmp.vehicles.map(function (x) { return x.finalNetAfterTax; }));
    const mm = cmp.vehicles[1];
    const bank = cmp.vehicles[0];
    const mmAdvantage = mm.finalNetAfterTax - bank.finalNetAfterTax;

    $('v-etf-note').innerHTML =
      '<div class="insight-title">השוואת מס ודמי ניהול חיה</div>' +
      '<div class="insight-body">באינפלציה של ' + fmtPct(v.inflationPct, 2) + ', <strong>קרן כספית</strong> משאירה ' +
      fmtNIS(mmAdvantage) + ' יותר נטו מפיקדון בנקאי בזכות המיסוי הריאלי! בנוסף, להשקעה לטווח ארוך מעבר לתקרת קרן ההשתלמות: <strong>' +
      escHtml(cmp.independentEtfRef.name) + '</strong> היה מגיע ל-' + fmtNIS(cmp.independentEtfRef.finalNetAfterTax) +
      ' נטו (כוח קנייה ריאלי: ' + fmtNIS(cmp.independentEtfRef.realPurchasingPower) + ').</div>';

    $('vehicles-cards').innerHTML = cmp.vehicles.map(function (item) {
      const isBest = item.finalNetAfterTax === bestNet;
      return '<article class="vehicle-card' + (isBest ? ' is-best' : '') + '">' +
        '<div class="vehicle-top">' +
          '<div>' +
            '<h4 class="vehicle-name">' + escHtml(item.name) + '</h4>' +
            '<div style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">תשואה משוערת ' + fmtPct(item.annualReturnPct, 1) + ' · ד״נ ' + fmtPct(item.feePct, 2) + ' · ' + escHtml(item.taxLabel) + '</div>' +
          '</div>' +
          '<span class="badge ' + (isBest ? 'badge-good' : 'badge-info') + '">' + escHtml(isBest ? 'נטו גבוה ביותר' : item.badge) + '</span>' +
        '</div>' +
        '<div class="vehicle-metrics">' +
          '<div><div class="vm-label">שווי סופי נטו</div><div class="vm-val is-primary">' + fmtNIS(item.finalNetAfterTax) + '</div></div>' +
          '<div><div class="vm-label">כוח קנייה ריאלי</div><div class="vm-val">' + fmtNIS(item.realPurchasingPower) + '</div></div>' +
          '<div><div class="vm-label">מס משוער (אפקטיבי ' + fmtPct(item.effectiveTaxRatePct, 1) + ')</div><div class="vm-val">' + fmtNIS(item.estimatedTax) + '</div></div>' +
          '<div><div class="vm-label">נזילות</div><div class="vm-val" style="font-size:0.84rem;font-weight:700;">' + escHtml(item.liquidity) + '</div></div>' +
        '</div>' +
        '<div class="pro-con">' +
          item.pros.map(function (p) { return '<div class="pro-item">' + escHtml(p) + '</div>'; }).join('') +
          item.cons.map(function (c) { return '<div class="con-item">' + escHtml(c) + '</div>'; }).join('') +
        '</div>' +
      '</article>';
    }).join('');
  }

  // =========================================================================
  // PRINTABLE EXECUTIVE FINANCIAL PLAN
  // =========================================================================
  function buildPrintSummary() {
    const b = FE.computeBudgetHealth(state.budget);
    const a = FE.computeAdvisorPlan(state.advisor);
    const c = FE.computeCompoundSimulation(state.compound);
    const m = FE.computeMortgage(state.mortgage);
    const r = FE.computeRetirementPlan(state.retirement);
    const today = new Date().toLocaleDateString('he-IL');

    $('print-summary').innerHTML =
      '<div class="print-head">' +
        '<h1>מצפן פיננסי — סיכום תוכנית פיננסית אישית</h1>' +
        '<p>תאריך הפקה: ' + escHtml(today) + ' · כל הערכים בש״ח (₪)</p>' +
      '</div>' +
      '<div class="print-section">' +
        '<h3>1. תקציב ובריאות פיננסית</h3>' +
        '<div class="print-grid">' +
          '<div>ציון בריאות: <strong>' + b.healthScore + '/100</strong> (' + escHtml(b.healthLabel) + ')</div>' +
          '<div>תזרים פנוי: <strong>' + fmtNISPlain(b.freeCashflow) + '</strong></div>' +
          '<div>שיעור חיסכון: <strong>' + b.savingsRatePct + '%</strong></div>' +
          '<div>קרן חירום: <strong>' + b.emergencyMonths + ' חודשים</strong></div>' +
          '<div>שווי נקי: <strong>' + fmtNISPlain(b.netWorth) + '</strong></div>' +
          '<div>יחס 50/30/20: <strong>' + b.buckets.needsPct + '% / ' + b.buckets.wantsPct + '% / ' + b.buckets.futurePct + '%</strong></div>' +
        '</div>' +
      '</div>' +
      '<div class="print-section">' +
        '<h3>2. פרופיל השקעות וסולם עדיפויות</h3>' +
        '<p><strong>פרופיל מזוהה:</strong> ' + escHtml(a.profile.name) + ' | הקצאה: מניות ' + a.allocation.stocks + '%, אג״ח ' + a.allocation.bonds + '%, כספית ' + a.allocation.moneyMarket + '%</p>' +
        '<ol>' + a.actionSteps.map(function (s) { return '<li><strong>' + escHtml(s.title) + ':</strong> ' + escHtml(s.desc) + '</li>'; }).join('') + '</ol>' +
      '</div>' +
      '<div class="print-section">' +
        '<h3>3. סימולציות עיקריות</h3>' +
        '<div class="print-grid">' +
          '<div><strong>ריבית דריבית (' + c.years + ' ש׳):</strong> ' + fmtNISPlain(c.finalNetAfterTax) + ' נטו (ריאלי: ' + fmtNISPlain(c.realPurchasingPower) + ')</div>' +
          '<div><strong>משכנתא:</strong> החזר ראשוני ' + fmtNISPlain(m.baseline.firstMonthPayment) + ' | חיסכון מקיצור: ' + fmtNISPlain(m.interestSaved) + '</div>' +
          '<div><strong>פרישה (גיל ' + r.targetAge + '):</strong> הון צפוי ' + fmtNISPlain(r.projectedCapital) + ' | קצבה משוערת ' + fmtNISPlain(r.estMonthlyPension) + '</div>' +
        '</div>' +
      '</div>' +
      '<p style="font-size:11px;color:#475569;margin-top:14px;">גילוי נאות: מסמך זה הופק לצורכי תכנון עצמי והדמיה בלבד ואינו מהווה ייעוץ השקעות, ייעוץ פנסיוני או ייעוץ מס אישי על-פי חוק.</p>';
  }

  // =========================================================================
  // EVENT WIRING
  // =========================================================================
  function renderAll() {
    syncBudgetInputsFromState();
    syncAdvisorButtonsFromState();
    syncCompoundInputsFromState();
    syncMortgageInputsFromState();
    syncRetirementInputsFromState();
    syncVehiclesInputsFromState();

    renderBudget();
    renderAdvisor();
    renderCompound();
    renderMortgage();
    renderRetirement();
    renderVehicles();
    switchTab(state.activeTab || 'dashboard');
  }

  function bindEvents() {
    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    // Demo, Reset & Print buttons
    function loadDemo() {
      const curTab = state.activeTab;
      state = deepClone(DEMO_STATE);
      state.activeTab = curTab;
      saveState();
      renderAll();
      showToast('נטענו נתוני דוגמה של משפחה ישראלית ✓');
    }
    $('btn-load-demo').addEventListener('click', loadDemo);
    $('btn-demo-inline').addEventListener('click', loadDemo);

    $('btn-reset-all').addEventListener('click', function () {
      const curTab = state.activeTab;
      state = deepClone(EMPTY_STATE);
      state.activeTab = curTab;
      saveState();
      renderAll();
      showToast('הנתונים אופסו לערכי פתיחה נקיים');
    });

    $('btn-print-plan').addEventListener('click', function () {
      buildPrintSummary();
      window.print();
    });

    // Budget inputs
    const budgetMap = {
      'b-income': 'income',
      'b-savings': 'monthlySavings',
      'b-housing': 'fixedHousing',
      'b-bills': 'fixedBills',
      'b-education': 'fixedEducation',
      'b-transport': 'fixedTransport',
      'b-food': 'varFood',
      'b-leisure': 'varLeisure',
      'b-shopping': 'varShopping',
      'b-debt': 'debtPayments',
      'b-emergency': 'emergencyCash',
      'b-assets': 'totalAssets',
      'b-liabilities': 'totalLiabilities'
    };
    Object.keys(budgetMap).forEach(function (id) {
      $(id).addEventListener('input', function () {
        state.budget[budgetMap[id]] = Math.max(0, Number(this.value) || 0);
        saveState();
        renderBudget();
      });
    });

    // Advisor quiz
    document.querySelectorAll('#advisor-quiz .quiz-q').forEach(function (qEl) {
      const qKey = qEl.getAttribute('data-q');
      qEl.querySelectorAll('.quiz-opt').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.advisor[qKey] = btn.getAttribute('data-val');
          saveState();
          syncAdvisorButtonsFromState();
          renderAdvisor();
        });
      });
    });

    // Compound inputs
    const cmpMap = {
      'c-initial': 'initial',
      'c-monthly': 'monthly',
      'c-return': 'annualReturnPct',
      'c-years': 'years',
      'c-inflation': 'inflationPct',
      'c-fee': 'feePct'
    };
    Object.keys(cmpMap).forEach(function (id) {
      $(id).addEventListener('input', function () {
        state.compound[cmpMap[id]] = Number(this.value) || 0;
        saveState();
        renderCompound();
      });
    });
    document.querySelectorAll('#c-tax-seg .seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.compound.taxMode = btn.getAttribute('data-tax');
        saveState();
        syncCompoundInputsFromState();
        renderCompound();
      });
    });

    // Mortgage inputs
    document.querySelectorAll('#m-mode-seg .seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mortgage.mode = btn.getAttribute('data-mode');
        saveState();
        syncMortgageInputsFromState();
        renderMortgage();
      });
    });

    const mDirect = {
      'm-simple-amount': 'simpleAmount',
      'm-simple-years': 'simpleYears',
      'm-simple-rate': 'simpleRatePct',
      'm-cpi': 'cpiAnnualPct',
      'm-extra-mo': 'extraMonthly',
      'm-lump-amt': 'lumpSumAmount',
      'm-lump-yr': 'lumpSumYear'
    };
    Object.keys(mDirect).forEach(function (id) {
      $(id).addEventListener('input', function () {
        state.mortgage[mDirect[id]] = Number(this.value) || 0;
        saveState();
        renderMortgage();
      });
    });

    [
      ['t1-amt', 0, 'amount'], ['t1-yrs', 0, 'years'], ['t1-rate', 0, 'ratePct'],
      ['t2-amt', 1, 'amount'], ['t2-yrs', 1, 'years'], ['t2-rate', 1, 'ratePct'],
      ['t3-amt', 2, 'amount'], ['t3-yrs', 2, 'years'], ['t3-rate', 2, 'ratePct']
    ].forEach(function (spec) {
      $(spec[0]).addEventListener('input', function () {
        state.mortgage.tracks[spec[1]][spec[2]] = Number(this.value) || 0;
        saveState();
        renderMortgage();
      });
    });

    // Retirement inputs
    const retMap = {
      'r-age': 'currentAge',
      'r-target-age': 'targetAge',
      'r-existing': 'existingCapital',
      'r-monthly': 'monthlyContribution',
      'r-spending': 'desiredMonthlySpending',
      'r-return': 'realReturnPct',
      'r-swr': 'swrPct',
      'r-factor': 'conversionFactor'
    };
    Object.keys(retMap).forEach(function (id) {
      $(id).addEventListener('input', function () {
        state.retirement[retMap[id]] = Number(this.value) || 0;
        saveState();
        renderRetirement();
      });
    });

    // Vehicles inputs
    const vehMap = {
      'v-initial': 'initial',
      'v-monthly': 'monthly',
      'v-years': 'years',
      'v-inflation': 'inflationPct'
    };
    Object.keys(vehMap).forEach(function (id) {
      $(id).addEventListener('input', function () {
        state.vehicles[vehMap[id]] = Number(this.value) || 0;
        saveState();
        renderVehicles();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    renderAll();
  });
})();
