(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.FinanceEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function clamp(val, min, max) {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function safeNum(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? n : (fallback || 0);
  }

  function round(val, digits) {
    const p = Math.pow(10, digits || 0);
    return Math.round((Number(val) + Number.EPSILON) * p) / p;
  }

  // ---------------------------------------------------------------------------
  // 1. BUDGET & FINANCIAL HEALTH ENGINE
  // ---------------------------------------------------------------------------
  function computeBudgetHealth(input) {
    const income = Math.max(0, safeNum(input.income, 0));
    const fixedHousing = Math.max(0, safeNum(input.fixedHousing, 0));
    const fixedBills = Math.max(0, safeNum(input.fixedBills, 0));
    const fixedEducation = Math.max(0, safeNum(input.fixedEducation, 0));
    const fixedTransport = Math.max(0, safeNum(input.fixedTransport, 0));
    const varFood = Math.max(0, safeNum(input.varFood, 0));
    const varLeisure = Math.max(0, safeNum(input.varLeisure, 0));
    const varShopping = Math.max(0, safeNum(input.varShopping, 0));
    const debtPayments = Math.max(0, safeNum(input.debtPayments, 0));
    const monthlySavings = Math.max(0, safeNum(input.monthlySavings, 0));
    const emergencyCash = Math.max(0, safeNum(input.emergencyCash, 0));
    const totalAssets = Math.max(0, safeNum(input.totalAssets, 0));
    const totalLiabilities = Math.max(0, safeNum(input.totalLiabilities, 0));

    const totalFixed = fixedHousing + fixedBills + fixedEducation + fixedTransport;
    const totalVariable = varFood + varLeisure + varShopping;
    // Essential expenses include fixed + groceries (varFood) + debt minimums
    const essentialExpenses = totalFixed + varFood + debtPayments;
    const totalExpenses = totalFixed + totalVariable + debtPayments;
    const freeCashflow = income - totalExpenses - monthlySavings;
    const totalMonthlySavingPower = Math.max(0, monthlySavings + Math.max(0, freeCashflow));
    const savingsRatePct = income > 0 ? (totalMonthlySavingPower / income) * 100 : 0;
    const plannedSavingsRatePct = income > 0 ? (monthlySavings / income) * 100 : 0;
    const emergencyMonths = essentialExpenses > 0 ? emergencyCash / essentialExpenses : (emergencyCash > 0 ? 12 : 0);
    const emergencyTargetAmount = essentialExpenses * 6;
    const netWorth = totalAssets - totalLiabilities;

    // 50/30/20 buckets (Needs = fixed + food, Wants = leisure + shopping, Future = savings + debt repayment + positive surplus)
    const needsAmount = totalFixed + varFood;
    const wantsAmount = varLeisure + varShopping;
    const futureAmount = monthlySavings + debtPayments + Math.max(0, freeCashflow);

    const needsPct = income > 0 ? (needsAmount / income) * 100 : 0;
    const wantsPct = income > 0 ? (wantsAmount / income) * 100 : 0;
    const futurePct = income > 0 ? (futureAmount / income) * 100 : 0;
    const debtToIncomePct = income > 0 ? (debtPayments / income) * 100 : 0;

    // Health score rubric (0-100):
    // A. Cashflow & Savings Rate: 30 pts
    let scoreSavings = 0;
    if (income > 0) {
      if (freeCashflow < 0) {
        scoreSavings = clamp(10 + (freeCashflow / income) * 40, 0, 10);
      } else {
        scoreSavings = clamp((savingsRatePct / 20) * 30, 0, 30);
      }
    }
    // B. Emergency Fund Coverage (target 6 months): 25 pts
    const scoreEmergency = clamp((emergencyMonths / 6) * 25, 0, 25);

    // C. Debt-to-Income burden (<=10% full 20pts, >=40% 0pts): 20 pts
    let scoreDebt = 20;
    if (income > 0) {
      if (debtToIncomePct <= 10) scoreDebt = 20;
      else if (debtToIncomePct >= 40) scoreDebt = 0;
      else scoreDebt = ((40 - debtToIncomePct) / 30) * 20;
    } else if (debtPayments > 0) {
      scoreDebt = 0;
    }

    // D. Needs ratio (50% rule, <=55% full 15pts, >=85% 0pts): 15 pts
    let scoreNeeds = 0;
    if (income > 0) {
      if (needsPct <= 55) scoreNeeds = 15;
      else if (needsPct >= 85) scoreNeeds = 0;
      else scoreNeeds = ((85 - needsPct) / 30) * 15;
    }

    // E. Net Worth positivity: 10 pts
    let scoreNetWorth = 0;
    if (netWorth > 0) {
      const annualIncome = income * 12;
      if (annualIncome > 0) {
        scoreNetWorth = clamp(5 + (netWorth / (annualIncome * 2)) * 5, 5, 10);
      } else {
        scoreNetWorth = 10;
      }
    } else if (netWorth === 0 && totalAssets > 0) {
      scoreNetWorth = 4;
    }

    const healthScore = Math.round(clamp(scoreSavings + scoreEmergency + scoreDebt + scoreNeeds + scoreNetWorth, 0, 100));

    let healthLabel = 'דורש חיזוק';
    let healthTone = 'danger';
    if (healthScore >= 80) {
      healthLabel = 'מצוין — בסיס איתן';
      healthTone = 'good';
    } else if (healthScore >= 60) {
      healthLabel = 'טוב — עם מקום לשיפור';
      healthTone = 'mid';
    } else if (healthScore >= 40) {
      healthLabel = 'בינוני — כדאי לייצב';
      healthTone = 'warn';
    }

    // Generate 3 personalized actionable Hebrew insights
    const insights = [];
    if (income === 0) {
      insights.push({
        tone: 'info',
        title: 'התחילו מהכנסה והוצאות',
        body: 'הזינו את ההכנסה החודשית נטו וההוצאות העיקריות (או לחצו על "טען דוגמת משפחה ישראלית") כדי לקבל ציון בריאות פיננסית והמלצות מדויקות.'
      });
    } else {
      if (freeCashflow < 0) {
        insights.push({
          tone: 'danger',
          title: 'תזרים חודשי שלילי — עדיפות ראשונה לאיזון',
          body: `ההוצאות וההפקדות עולות על ההכנסה ב-₪${Math.round(Math.abs(freeCashflow)).toLocaleString('en-US')} בחודש. מומלץ למפות הוצאות משתנות (${round(wantsPct, 1)}% מההכנסה) ולסגור את הגירעון לפני הגדלת סיכון בהשקעות.`
        });
      } else if (freeCashflow > 500) {
        insights.push({
          tone: 'good',
          title: 'יש תזרים פנוי שאפשר להפעיל',
          body: `נשארים לכם ₪${Math.round(freeCashflow).toLocaleString('en-US')} פנויים בכל חודש מעבר להפקדה הקבועה. הפנייתם בהוראת קבע לקרן כספית או לאפיק השקעה מתאים תמנע מהכסף להישחק בעו״ש.`
        });
      }

      if (emergencyMonths < 3) {
        const gap = Math.max(0, Math.round(essentialExpenses * 3 - emergencyCash));
        insights.push({
          tone: 'warn',
          title: 'חיזוק קרן חירום (יעד ראשון: 3–6 חודשי הוצאות)',
          body: `קרן החירום מכסה כרגע ${round(emergencyMonths, 1)} חודשי הוצאות חיוניות. חסרים כ-₪${gap.toLocaleString('en-US')} כדי להגיע לרשת ביטחון בסיסית של 3 חודשים — כדאי לשמור אותה בקרן כספית שקלית נזילה.`
        });
      } else if (emergencyMonths < 6) {
        insights.push({
          tone: 'info',
          title: 'קרן החירום בדרך הנכונה',
          body: `יש לכם כיסוי של ${round(emergencyMonths, 1)} חודשי הוצאות חיוניות. המשיכו לבנות בהדרגה לעבר יעד מלא של 6 חודשים (₪${Math.round(emergencyTargetAmount).toLocaleString('en-US')}) במקביל להשקעה לטווח ארוך.`
        });
      } else {
        insights.push({
          tone: 'good',
          title: 'כרית ביטחון חזקה',
          body: `קרן החירום מכסה ${round(emergencyMonths, 1)} חודשים — מעל רף ה-6 חודשים המומלץ. בדקו שעודפי מזומן מעל יעד הביטחון לא שוכבים בעו״ש ללא תשואה.`
        });
      }

      if (debtToIncomePct > 20) {
        insights.push({
          tone: 'warn',
          title: 'נטל החזרי חוב גבוה מ-20%',
          body: `החזרי ההלוואות תופסים ${round(debtToIncomePct, 1)}% מההכנסה נטו. בדקו מיחזור או איחוד הלוואות יקרות (במיוחד ריביות מעל 6%) לפני שמגדילים סיכון בשוק ההון.`
        });
      } else if (needsPct > 60) {
        insights.push({
          tone: 'warn',
          title: 'ההוצאות ההכרחיות גבוהות מכלל ה-50%',
          body: `סעיפי הדיור, החשבונות, החינוך והמזון מגיעים ל-${round(needsPct, 1)}% מההכנסה. שווה לבדוק אחת לשנה ביטוחים, תקשורת, עמלות בנק ומחזור משכנתא.`
        });
      } else if (savingsRatePct >= 20) {
        insights.push({
          tone: 'good',
          title: 'קצב חיסכון מרשים מעל 20%',
          body: `שיעור החיסכון הכולל שלכם עומד על ${round(savingsRatePct, 1)}% — עומד ואף עובר את יעד 50/30/20. הצעד הבא הוא לייעל מס ודמי ניהול דרך לשונית "יועץ ההשקעות".`
        });
      } else {
        insights.push({
          tone: 'info',
          title: 'הגדלת שיעור החיסכון בצעדים קטנים',
          body: `שיעור החיסכון עומד על ${round(savingsRatePct, 1)}% לעומת יעד של 20%. העלאה הדרגתית של 2%–3% בכל עדכון שכר תצטבר למאות אלפי ₪ בעשור הקרוב.`
        });
      }
    }

    return {
      income,
      totalFixed,
      totalVariable,
      essentialExpenses,
      totalExpenses,
      debtPayments,
      monthlySavings,
      freeCashflow,
      totalMonthlySavingPower,
      savingsRatePct: round(savingsRatePct, 1),
      plannedSavingsRatePct: round(plannedSavingsRatePct, 1),
      emergencyCash,
      emergencyMonths: round(emergencyMonths, 1),
      emergencyTargetAmount: round(emergencyTargetAmount, 0),
      netWorth,
      buckets: {
        needsAmount,
        wantsAmount,
        futureAmount,
        needsPct: round(needsPct, 1),
        wantsPct: round(wantsPct, 1),
        futurePct: round(futurePct, 1)
      },
      debtToIncomePct: round(debtToIncomePct, 1),
      healthScore,
      healthLabel,
      healthTone,
      insights: insights.slice(0, 3)
    };
  }

  // ---------------------------------------------------------------------------
  // 2. INTERACTIVE INVESTMENT & FINANCIAL ADVISOR ENGINE
  // ---------------------------------------------------------------------------
  function computeAdvisorPlan(answers) {
    const goal = answers.goal || 'growth';           // preserve | mid_goal | growth | passive
    const horizon = answers.horizon || 'over10';     // under2 | 2to5 | 5to10 | over10
    const emergency = answers.emergency || 'partial';// none | partial | full
    const drawdown = answers.drawdown || 'wait';     // sell | reduce | wait | buy_more
    const highDebt = answers.highDebt || 'no';       // yes | no
    const halacha = answers.halacha || 'regular';    // yes | regular

    const goalScoreMap = { preserve: 1, mid_goal: 2, growth: 4, passive: 3 };
    const horizonScoreMap = { under2: 0, '2to5': 2, '5to10': 3, over10: 4 };
    const drawdownScoreMap = { sell: 0, reduce: 1, wait: 3, buy_more: 4 };

    const rawScore = (goalScoreMap[goal] || 2) + (horizonScoreMap[horizon] || 2) + (drawdownScoreMap[drawdown] || 2);

    // Horizon safety guardrail: short horizons (<2y) should stay solid regardless of risk appetite
    let profileKey = 'balanced';
    if (horizon === 'under2' || goal === 'preserve' || rawScore <= 3) {
      profileKey = 'solid';
    } else if (horizon === '2to5' || rawScore <= 6) {
      profileKey = 'balanced';
    } else if (rawScore <= 9) {
      profileKey = 'growth';
    } else {
      profileKey = 'aggressive';
    }

    const profiles = {
      solid: {
        key: 'solid',
        name: 'סולידי (שמירת ערך ונזילות)',
        badge: 'סיכון נמוך',
        expectedReturnRange: '3.8% – 5.0%',
        expectedNominalMid: 4.4,
        volatilityNote: 'תנודתיות נמוכה מאוד (ירידה זמנית משוערת עד כ-3%–5% בתרחישי קיצון). מתאים לכסף שנדרש בשנתיים הקרובות או למי שמעדיפים שקט נפשי מרבי.',
        allocation: { stocks: 15, bonds: 35, moneyMarket: 50 }
      },
      balanced: {
        key: 'balanced',
        name: 'מאוזן (שילוב צמיחה ויציבות)',
        badge: 'סיכון בינוני',
        expectedReturnRange: '5.5% – 7.0%',
        expectedNominalMid: 6.2,
        volatilityNote: 'תנודתיות בינונית (ירידות זמניות של 10%–18% אפשריות בשוק יורד). מאזן בין פוטנציאל צמיחה לריפוד אג״חי.',
        allocation: { stocks: 50, bonds: 35, moneyMarket: 15 }
      },
      growth: {
        key: 'growth',
        name: 'צמיחה (בניית הון ארוכת טווח)',
        badge: 'סיכון בינוני-גבוה',
        expectedReturnRange: '6.8% – 8.5%',
        expectedNominalMid: 7.5,
        volatilityNote: 'תנודתיות מורגשת בטווח הקצר (ירידות זמניות של 20%–30% קורות מעת לעת), אך היסטורית מתגמלת באופק של 7–10 שנים ומעלה.',
        allocation: { stocks: 75, bonds: 20, moneyMarket: 5 }
      },
      aggressive: {
        key: 'aggressive',
        name: 'אגרסיבי (מקסום צמיחת הון)',
        badge: 'סיכון גבוה',
        expectedReturnRange: '7.5% – 9.5%',
        expectedNominalMid: 8.2,
        volatilityNote: 'חשיפה מנייתית גבוהה מאוד — תיתכן ירידה זמנית של 30%–40% במשבר שוק. מחייב משמעת ברזל, אופק של 10+ שנים וכרית ביטחון נפרדת.',
        allocation: { stocks: 90, bonds: 5, moneyMarket: 5 }
      }
    };

    const profile = profiles[profileKey];

    // Build dynamically ordered Israeli tax-priority action ladder
    const actionSteps = [];
    let stepNum = 1;

    if (highDebt === 'yes') {
      actionSteps.push({
        step: stepNum++,
        priority: 'דחוף',
        tone: 'danger',
        title: 'סגירת מינוס וחובות בריבית גבוהה (מעל 6%)',
        desc: 'סגירת מינוס או הלוואה בריבית של 8%–12% שקולה לתשואה מובטחת ופטורה ממס של 8%–12%. לפני השקעה מוגדלת בשוק ההון, ממפים את ההלוואות היקרות ובונים תוכנית סגירה או מחזור.'
      });
    }

    if (emergency === 'none' || emergency === 'partial') {
      actionSteps.push({
        step: stepNum++,
        priority: emergency === 'none' ? 'חיוני' : 'השלמה',
        tone: 'warn',
        title: 'בניית קרן חירום (3–6 חודשי הוצאות) בקרן כספית שקלית',
        desc: 'כסף נזיל לבלת״מים שמונע מכירה בהפסד כשהשוק יורד. קרן כספית שקלית מציעה נזילות יומית, דמי ניהול נמוכים (~0.1%–0.15%) ומיסוי ריאלי (25% רק מעל האינפלציה) — לרוב עדיפה על פיקדון בנקאי.'
      });
    }

    actionSteps.push({
      step: stepNum++,
      priority: 'יתרון מס #1',
      tone: 'good',
      title: 'מיצוי קרן השתלמות (שכירים ועצמאיים)',
      desc: 'האפיק המשתלם ביותר בישראל: פטור מלא ממס רווחי הון (25%) על הרווחים עד תקרת ההפקדה המוטבת. אם יש קרן השתלמות ותיקה (מעל 6 שנים) ואין צורך מיידי בכסף — לעיתים קרובות משתלם להשאיר אותה ממשיכה לצבור פטור ממס.'
    });

    if (horizon !== 'under2') {
      actionSteps.push({
        step: stepNum++,
        priority: 'דחיית מס וגמישות',
        tone: 'info',
        title: 'קופת גמל להשקעה (עד תקרת ההפקדה השנתית ליחיד)',
        desc: 'מאפשרת מעבר חופשי בין מסלולי השקעה ללא אירוע מס (דחיית מס), נזילות בכל עת בתשלום 25% מס ריאלי על הרווח, או פטור מלא ממס אם בוחרים למשוך כקצבה חודשית מגיל 60.'
      });

      actionSteps.push({
        step: stepNum++,
        priority: 'עלויות נמוכות',
        tone: 'info',
        title: 'תיק השקעות עצמאי מחקה מדדים רחבים (ETF / קרנות איריות או ישראליות)',
        desc: 'לסכומים מעבר לתקרות או להשקעה לטווח ארוך (10+ שנים): פיזור עולמי (כגון מדד עולמי MSCI ACWI או S&P 500 לצד אג״ח) בדמי ניהול של ~0.07%–0.25% דרך בית השקעות מפוקח חוסך עשרות אלפי ₪ לאורך השנים.'
      });
    } else {
      actionSteps.push({
        step: stepNum++,
        priority: 'לטווח הקצר',
        tone: 'info',
        title: 'שמירה על הקרן בקרן כספית / מק״מ / פיקדון קצר',
        desc: 'מאחר שאופק הכסף קצר משנתיים, נמנעים מחשיפה מנייתית גבוהה כדי לא להידרש למשוך בדיוק בזמן ירידות בשוק. בוחנים קרן כספית שקלית או מק״מ לטווח התואם את מועד היעד.'
      });
    }

    actionSteps.push({
      step: stepNum++,
      priority: 'תחזוקה שנתית',
      tone: 'neutral',
      title: 'בדיקת דמי ניהול בפנסיה ואיזון מחדש אחת לשנה',
      desc: 'הפחתה של 0.3%–0.5% בדמי הניהול מהצבירה בקרן הפנסיה ובהשתלמות שווה עשרות ואף מאות אלפי ₪ עד הפרישה. פעם בשנה בודקים שהרכב התיק עדיין תואם את פרופיל הסיכון.'
    });

    const halachaNote = halacha === 'yes' ? {
      enabled: true,
      title: 'התאמה למסלולי הלכה וכשרות בשוק ההון הישראלי',
      body: 'בכל בתי ההשקעות והגופים המוסדיים המובילים בישראל קיימים היום מסלולי הלכה מאושרים (בפיקוח בד״ץ העדה החרדית / גלאט הון / תשואה כהלכה / מכון כת״ר) — כולל מסלולי מחקי מדד S&P 500 הלכה, מניות עולמי הלכה, פנסיה הלכה, השתלמות הלכה וקרנות כספיות כשרות. במסלולים אלה מתבצע פיקוח על היתר עסקה וסינון חברות בהתאם לכללי ההלכה, תוך שמירה על פיזור רחב ודמי ניהול תחרותיים.'
    } : { enabled: false };

    return {
      rawScore,
      profile,
      allocation: profile.allocation,
      actionSteps,
      halachaNote,
      horizonGuardrailTriggered: horizon === 'under2' && drawdown === 'buy_more'
    };
  }

  // ---------------------------------------------------------------------------
  // 3. COMPOUND INTEREST SIMULATOR (WITH INFLATION, FEES & ISRAELI TAX)
  // ---------------------------------------------------------------------------
  function computeCompoundSimulation(params) {
    const initial = Math.max(0, safeNum(params.initial, 0));
    const monthly = Math.max(0, safeNum(params.monthly, 0));
    const annualReturnPct = clamp(params.annualReturnPct, 0, 25);
    const years = Math.round(clamp(params.years, 1, 50));
    const inflationPct = clamp(params.inflationPct, 0, 15);
    const feePct = clamp(params.feePct, 0, 5);
    const taxMode = params.taxMode || 'real25'; // exempt | real25 | nominal15

    const grossMonthlyRate = Math.pow(1 + annualReturnPct / 100, 1 / 12) - 1;
    // Effective annual net rate after annual management fee
    const netAnnualRate = (1 + annualReturnPct / 100) * (1 - feePct / 100) - 1;
    const netMonthlyRate = Math.pow(1 + netAnnualRate, 1 / 12) - 1;
    const monthlyInflation = Math.pow(1 + inflationPct / 100, 1 / 12) - 1;

    let balNet = initial;
    let balGrossNoFee = initial;
    let principal = initial;
    let inflationAdjustedBasis = initial;

    const yearly = [{
      year: 0,
      principal: round(principal, 0),
      valueBeforeTax: round(balNet, 0),
      grossNoFee: round(balGrossNoFee, 0),
      feeDrag: 0,
      realValueBeforeTax: round(balNet, 0)
    }];

    const totalMonths = years * 12;
    for (let m = 1; m <= totalMonths; m++) {
      // Compound existing balances
      balNet = balNet * (1 + netMonthlyRate) + monthly;
      balGrossNoFee = balGrossNoFee * (1 + grossMonthlyRate) + monthly;
      principal += monthly;
      // Israeli real capital gains basis tracks CPI on initial + every monthly deposit
      inflationAdjustedBasis = inflationAdjustedBasis * (1 + monthlyInflation) + monthly;

      if (m % 12 === 0) {
        const y = m / 12;
        const deflator = Math.pow(1 + inflationPct / 100, y);
        yearly.push({
          year: y,
          principal: round(principal, 0),
          valueBeforeTax: round(balNet, 0),
          grossNoFee: round(balGrossNoFee, 0),
          feeDrag: round(Math.max(0, balGrossNoFee - balNet), 0),
          realValueBeforeTax: round(balNet / deflator, 0)
        });
      }
    }

    const nominalGain = Math.max(0, balNet - principal);
    const realTaxableGain = Math.max(0, balNet - inflationAdjustedBasis);

    let estimatedTax = 0;
    if (taxMode === 'exempt') {
      estimatedTax = 0;
    } else if (taxMode === 'real25') {
      estimatedTax = realTaxableGain * 0.25;
    } else if (taxMode === 'nominal15') {
      estimatedTax = nominalGain * 0.15;
    }

    const finalNetAfterTax = Math.max(0, balNet - estimatedTax);
    const totalDeflator = Math.pow(1 + inflationPct / 100, years);
    const realPurchasingPower = finalNetAfterTax / totalDeflator;
    const totalFeeDrag = Math.max(0, balGrossNoFee - balNet);
    const effectiveTaxRatePct = nominalGain > 0 ? (estimatedTax / nominalGain) * 100 : 0;

    return {
      initial,
      monthly,
      years,
      annualReturnPct,
      inflationPct,
      feePct,
      taxMode,
      totalPrincipal: round(principal, 0),
      finalNominalBeforeTax: round(balNet, 0),
      finalGrossNoFee: round(balGrossNoFee, 0),
      nominalGain: round(nominalGain, 0),
      inflationAdjustedBasis: round(inflationAdjustedBasis, 0),
      realTaxableGain: round(realTaxableGain, 0),
      estimatedTax: round(estimatedTax, 0),
      effectiveTaxRatePct: round(effectiveTaxRatePct, 1),
      finalNetAfterTax: round(finalNetAfterTax, 0),
      realPurchasingPower: round(realPurchasingPower, 0),
      totalFeeDrag: round(totalFeeDrag, 0),
      yearly
    };
  }

  // ---------------------------------------------------------------------------
  // 4. MORTGAGE (SPITZER + 3-TRACK ISRAELI MIX + EARLY PREPAYMENT)
  // ---------------------------------------------------------------------------
  function spitzerMonthlyPayment(principal, annualRatePct, months) {
    const P = Math.max(0, safeNum(principal, 0));
    const n = Math.max(1, Math.round(safeNum(months, 1)));
    const r = Math.max(0, safeNum(annualRatePct, 0)) / 100 / 12;
    if (P === 0) return 0;
    if (r === 0) return P / n;
    const factor = Math.pow(1 + r, n);
    return (P * r * factor) / (factor - 1);
  }

  function amortizeTrack(track, cpiAnnualPct, extraMonthly, lumpSumAmount, lumpSumMonth) {
    const amount = Math.max(0, safeNum(track.amount, 0));
    const years = Math.max(1, Math.round(clamp(track.years, 1, 35)));
    const months = years * 12;
    const annualRatePct = clamp(track.ratePct, 0, 20);
    const indexed = Boolean(track.indexed);
    const r = annualRatePct / 100 / 12;
    const cpiMonthly = indexed ? (Math.pow(1 + clamp(cpiAnnualPct, 0, 10) / 100, 1 / 12) - 1) : 0;

    if (amount <= 0) {
      return {
        firstPayment: 0,
        peakPayment: 0,
        totalPaid: 0,
        totalInterestAndLinkage: 0,
        monthsPaid: 0,
        monthlyPayments: [],
        yearlyBalances: Array.from({ length: years + 1 }, (_, i) => ({ year: i, balance: 0 }))
      };
    }

    let balance = amount;
    let totalPaid = 0;
    let firstPayment = 0;
    let peakPayment = 0;
    let monthsPaid = 0;
    const monthlyPayments = [];
    const yearlyBalances = [{ year: 0, balance: amount }];

    for (let m = 1; m <= months; m++) {
      if (balance <= 0.01) {
        monthlyPayments.push(0);
        if (m % 12 === 0) yearlyBalances.push({ year: m / 12, balance: 0 });
        continue;
      }

      // Apply CPI linkage on indexed track before month's payment
      if (indexed && cpiMonthly > 0) {
        balance *= (1 + cpiMonthly);
      }

      const remainingMonths = months - m + 1;
      const basePmt = spitzerMonthlyPayment(balance, annualRatePct, remainingMonths);
      const interestPart = balance * r;
      let principalPart = basePmt - interestPart;
      let actualPmt = basePmt;

      if (extraMonthly > 0) {
        principalPart += extraMonthly;
        actualPmt += extraMonthly;
      }

      if (principalPart >= balance) {
        actualPmt = balance + interestPart;
        balance = 0;
      } else {
        balance -= principalPart;
      }

      // Optional lump-sum prepayment at specified month
      if (lumpSumAmount > 0 && m === lumpSumMonth && balance > 0) {
        const appliedLump = Math.min(balance, lumpSumAmount);
        balance -= appliedLump;
        totalPaid += appliedLump;
      }

      totalPaid += actualPmt;
      monthsPaid = m;
      if (m === 1) firstPayment = basePmt; // base first payment before extra
      if (actualPmt > peakPayment) peakPayment = actualPmt;
      monthlyPayments.push(actualPmt);

      if (m % 12 === 0) {
        yearlyBalances.push({ year: m / 12, balance: Math.max(0, balance) });
      }
    }

    return {
      firstPayment,
      peakPayment,
      totalPaid,
      totalInterestAndLinkage: Math.max(0, totalPaid - amount),
      monthsPaid,
      monthlyPayments,
      yearlyBalances
    };
  }

  function computeMortgage(params) {
    const mode = params.mode || 'mix'; // 'simple' | 'mix'
    const cpiAnnualPct = clamp(params.cpiAnnualPct !== undefined ? params.cpiAnnualPct : 2.5, 0, 10);
    const extraMonthly = Math.max(0, safeNum(params.extraMonthly, 0));
    const lumpSumAmount = Math.max(0, safeNum(params.lumpSumAmount, 0));
    const lumpSumYear = Math.max(1, Math.round(clamp(params.lumpSumYear || 5, 1, 30)));
    const lumpSumMonth = lumpSumYear * 12;

    let tracks = [];
    if (mode === 'simple') {
      tracks = [{
        id: 'simple',
        name: 'מסלול שפיצר קבוע',
        amount: Math.max(0, safeNum(params.simpleAmount, 1000000)),
        years: clamp(params.simpleYears || 25, 1, 35),
        ratePct: clamp(params.simpleRatePct !== undefined ? params.simpleRatePct : 4.8, 0, 20),
        indexed: false
      }];
    } else {
      tracks = (params.tracks || []).map(function (t) {
        return {
          id: t.id,
          name: t.name,
          amount: Math.max(0, safeNum(t.amount, 0)),
          years: clamp(t.years || 25, 1, 35),
          ratePct: clamp(t.ratePct, 0, 20),
          indexed: Boolean(t.indexed)
        };
      });
    }

    const totalLoan = tracks.reduce(function (s, t) { return s + t.amount; }, 0);
    const maxYears = tracks.reduce(function (m, t) { return Math.max(m, Math.round(t.years)); }, 1);
    const maxMonths = maxYears * 12;

    // Baseline (no prepayment)
    const baseResults = tracks.map(function (t) {
      return amortizeTrack(t, cpiAnnualPct, 0, 0, 0);
    });

    // Allocate prepayment proportionally across tracks (or highest-cost track first: let's allocate proportionally by remaining share so all tracks reflect the reduction cleanly, or prioritize highest rate track — highest rate track first is financially optimal! Let's prioritize highest effective cost track first for lump sum & extra monthly: indexed/highest rate first!)
    // Actually, for clean single-pass multi-track prepayment simulation, let's simulate month-by-month across all tracks together so that when one track finishes early, the extra payment rolls over!
    function simulateCombined(applyPrepay) {
      const states = tracks.map(function (t) {
        const yrs = Math.max(1, Math.round(t.years));
        const r = t.ratePct / 100 / 12;
        const cpiM = t.indexed ? (Math.pow(1 + cpiAnnualPct / 100, 1 / 12) - 1) : 0;
        return {
          id: t.id,
          name: t.name,
          initial: t.amount,
          balance: t.amount,
          months: yrs * 12,
          ratePct: t.ratePct,
          r: r,
          indexed: t.indexed,
          cpiM: cpiM,
          effCost: t.ratePct + (t.indexed ? cpiAnnualPct : 0),
          baseFirstPayment: spitzerMonthlyPayment(t.amount, t.ratePct, yrs * 12)
        };
      });

      let totalPaid = 0;
      let firstMonthPayment = 0;
      let peakMonthPayment = 0;
      let monthsToPayoff = 0;
      const yearlyBalances = [{ year: 0, balance: round(totalLoan, 0) }];

      for (let m = 1; m <= maxMonths; m++) {
        let monthPmt = 0;
        let anyActive = false;

        // 1. Regular scheduled payments for each active track
        // Under prepayment ("קיצור תקופה"), keep original scheduled payment (CPI-indexed if applicable) so prepayments genuinely shorten the loan term!
        for (let i = 0; i < states.length; i++) {
          const st = states[i];
          if (st.balance <= 0.01 || m > st.months) continue;
          anyActive = true;
          if (st.indexed && st.cpiM > 0) {
            st.balance *= (1 + st.cpiM);
            st.baseFirstPayment *= (1 + st.cpiM);
          }
          const remMonths = st.months - m + 1;
          const pmt = applyPrepay
            ? Math.max(st.baseFirstPayment, spitzerMonthlyPayment(st.balance, st.ratePct, remMonths))
            : spitzerMonthlyPayment(st.balance, st.ratePct, remMonths);
          const interest = st.balance * st.r;
          const principalPart = pmt - interest;
          if (principalPart >= st.balance) {
            monthPmt += st.balance + interest;
            st.balance = 0;
          } else {
            monthPmt += pmt;
            st.balance -= principalPart;
          }
        }

        if (m === 1) firstMonthPayment = monthPmt;

        // 2. Apply extra monthly payment to active track with highest effective cost (avalanche)
        if (applyPrepay && extraMonthly > 0 && anyActive) {
          let remExtra = extraMonthly;
          const sorted = states.filter(function (s) { return s.balance > 0.01; })
            .sort(function (a, b) { return b.effCost - a.effCost; });
          for (let j = 0; j < sorted.length && remExtra > 0.01; j++) {
            const take = Math.min(sorted[j].balance, remExtra);
            sorted[j].balance -= take;
            monthPmt += take;
            remExtra -= take;
          }
        }

        // 3. Apply lump sum at lumpSumMonth to highest effective cost active tracks
        if (applyPrepay && lumpSumAmount > 0 && m === lumpSumMonth) {
          let remLump = lumpSumAmount;
          const sorted = states.filter(function (s) { return s.balance > 0.01; })
            .sort(function (a, b) { return b.effCost - a.effCost; });
          for (let j = 0; j < sorted.length && remLump > 0.01; j++) {
            const take = Math.min(sorted[j].balance, remLump);
            sorted[j].balance -= take;
            totalPaid += take;
            remLump -= take;
          }
        }

        totalPaid += monthPmt;
        if (monthPmt > peakMonthPayment) peakMonthPayment = monthPmt;
        if (anyActive) monthsToPayoff = m;

        if (m % 12 === 0) {
          const remTotal = states.reduce(function (s, st) { return s + Math.max(0, st.balance); }, 0);
          yearlyBalances.push({ year: m / 12, balance: round(remTotal, 0) });
        }
      }

      const totalInterest = Math.max(0, totalPaid - totalLoan);
      const costPerShekel = totalLoan > 0 ? totalPaid / totalLoan : 0;

      return {
        firstMonthPayment: round(firstMonthPayment, 0),
        peakMonthPayment: round(peakMonthPayment, 0),
        totalPaid: round(totalPaid, 0),
        totalInterest: round(totalInterest, 0),
        costPerShekel: round(costPerShekel, 2),
        monthsToPayoff: monthsToPayoff,
        yearlyBalances: yearlyBalances
      };
    }

    const baseline = simulateCombined(false);
    const hasPrepay = extraMonthly > 0 || lumpSumAmount > 0;
    const shortened = hasPrepay ? simulateCombined(true) : baseline;

    const monthsSaved = Math.max(0, baseline.monthsToPayoff - shortened.monthsToPayoff);
    const interestSaved = Math.max(0, baseline.totalInterest - shortened.totalInterest);

    const trackSummaries = tracks.map(function (t, idx) {
      const br = baseResults[idx];
      return {
        id: t.id,
        name: t.name,
        amount: round(t.amount, 0),
        sharePct: totalLoan > 0 ? round((t.amount / totalLoan) * 100, 1) : 0,
        years: Math.round(t.years),
        ratePct: t.ratePct,
        indexed: t.indexed,
        firstPayment: round(br.firstPayment, 0),
        totalInterest: round(br.totalInterestAndLinkage, 0)
      };
    });

    return {
      mode,
      totalLoan: round(totalLoan, 0),
      maxYears,
      cpiAnnualPct,
      tracks: trackSummaries,
      baseline,
      shortened,
      hasPrepay,
      monthsSaved,
      yearsSavedPart: Math.floor(monthsSaved / 12),
      monthsSavedPart: monthsSaved % 12,
      interestSaved: round(interestSaved, 0)
    };
  }

  // ---------------------------------------------------------------------------
  // 5. RETIREMENT & FIRE SIMULATOR
  // ---------------------------------------------------------------------------
  function computeRetirementPlan(params) {
    const currentAge = Math.round(clamp(params.currentAge || 35, 18, 75));
    const targetAge = Math.round(clamp(params.targetAge || 65, currentAge + 1, 85));
    const existingCapital = Math.max(0, safeNum(params.existingCapital, 0));
    const monthlyContribution = Math.max(0, safeNum(params.monthlyContribution, 0));
    const realReturnPct = clamp(params.realReturnPct !== undefined ? params.realReturnPct : 4.5, 0, 12);
    const desiredMonthlySpending = Math.max(0, safeNum(params.desiredMonthlySpending, 14000));
    const conversionFactor = clamp(params.conversionFactor || 200, 150, 260);
    const swrPct = clamp(params.swrPct || 3.8, 2.5, 6);

    const yearsToTarget = Math.max(1, targetAge - currentAge);
    const monthlyRate = Math.pow(1 + realReturnPct / 100, 1 / 12) - 1;

    // Capital required for FIRE under SWR
    const requiredFireCapital = desiredMonthlySpending > 0 ? (desiredMonthlySpending * 12) / (swrPct / 100) : 0;
    // Capital required under Israeli pension conversion factor
    const requiredPensionCapital = desiredMonthlySpending * conversionFactor;

    let balance = existingCapital;
    const trajectory = [{ age: currentAge, year: 0, capital: round(balance, 0) }];

    for (let y = 1; y <= yearsToTarget; y++) {
      for (let m = 0; m < 12; m++) {
        balance = balance * (1 + monthlyRate) + monthlyContribution;
      }
      trajectory.push({ age: currentAge + y, year: y, capital: round(balance, 0) });
    }

    const projectedCapital = balance;
    const estMonthlyPension = projectedCapital / conversionFactor;
    const estMonthlySwr = (projectedCapital * (swrPct / 100)) / 12;
    const monthlyGapPension = estMonthlyPension - desiredMonthlySpending;
    const monthlyGapSwr = estMonthlySwr - desiredMonthlySpending;
    const progressFirePct = requiredFireCapital > 0 ? clamp((projectedCapital / requiredFireCapital) * 100, 0, 200) : 100;

    // Estimate extra monthly saving needed if there's a FIRE gap
    let extraMonthlyNeededForFire = 0;
    if (projectedCapital < requiredFireCapital && yearsToTarget > 0) {
      const gapCapital = requiredFireCapital - projectedCapital;
      const n = yearsToTarget * 12;
      if (monthlyRate > 0) {
        const annuityFactor = (Math.pow(1 + monthlyRate, n) - 1) / monthlyRate;
        extraMonthlyNeededForFire = gapCapital / annuityFactor;
      } else {
        extraMonthlyNeededForFire = gapCapital / n;
      }
    }

    return {
      currentAge,
      targetAge,
      yearsToTarget,
      existingCapital: round(existingCapital, 0),
      monthlyContribution: round(monthlyContribution, 0),
      realReturnPct,
      desiredMonthlySpending: round(desiredMonthlySpending, 0),
      conversionFactor,
      swrPct,
      requiredFireCapital: round(requiredFireCapital, 0),
      requiredPensionCapital: round(requiredPensionCapital, 0),
      projectedCapital: round(projectedCapital, 0),
      estMonthlyPension: round(estMonthlyPension, 0),
      estMonthlySwr: round(estMonthlySwr, 0),
      monthlyGapPension: round(monthlyGapPension, 0),
      monthlyGapSwr: round(monthlyGapSwr, 0),
      progressFirePct: round(progressFirePct, 1),
      extraMonthlyNeededForFire: round(extraMonthlyNeededForFire, 0),
      trajectory
    };
  }

  // ---------------------------------------------------------------------------
  // 6. ISRAELI INVESTMENT VEHICLES SIDE-BY-SIDE COMPARISON
  // ---------------------------------------------------------------------------
  function compareIsraeliVehicles(params) {
    const initial = Math.max(0, safeNum(params.initial, 50000));
    const monthly = Math.max(0, safeNum(params.monthly, 1500));
    const years = Math.round(clamp(params.years || 10, 1, 30));
    const inflationPct = clamp(params.inflationPct !== undefined ? params.inflationPct : 2.5, 0, 10);

    const defs = [
      {
        id: 'bank_deposit',
        name: 'פיקדון בנקאי שקלי',
        badge: 'יציב · מס נומינלי',
        annualReturnPct: 4.0,
        feePct: 0.0,
        taxMode: 'nominal15',
        taxLabel: '15% מס נומינלי',
        liquidity: 'מוגבלת לתחנות יציאה',
        pros: ['ודאות גבוהה על הריבית הקבועה', 'ללא דמי ניהול'],
        cons: ['15% מס על כל הרווח הנומינלי גם כשיש אינפלציה', 'שחיקה ריאלית גבוהה יחסית לטווח ארוך']
      },
      {
        id: 'money_market',
        name: 'קרן כספית שקלית',
        badge: 'נזיל · יתרון מס ריאלי',
        annualReturnPct: 4.2,
        feePct: 0.12,
        taxMode: 'real25',
        taxLabel: '25% מס ריאלי (מעל המדד)',
        liquidity: 'יומית בכל יום מסחר',
        pros: ['מס רק על רווח ריאלי מעל האינפלציה', 'נזילות יומית ומתאימה מאוד לקרן חירום'],
        cons: ['התשואה משתנה בהתאם לריבית בנק ישראל', 'לא מיועדת לצמיחת הון גבוהה לטווח של 10+ שנים']
      },
      {
        id: 'gemel_invest',
        name: 'קופת גמל להשקעה (מניות/משולב)',
        badge: 'דחיית מס · גמיש',
        annualReturnPct: 7.0,
        feePct: 0.65,
        taxMode: 'real25',
        taxLabel: '25% ריאלי במשיכה (0% כקצבה מגיל 60)',
        liquidity: 'נזילות מלאה תוך ימי עסקים',
        pros: ['מעבר חופשי בין מסלולים בלי אירוע מס', 'אפשרות להמרה לקצבה פטורה ממס מגיל 60'],
        cons: ['דמי ניהול גבוהים יותר מתיק מדדים עצמאי (~0.5%–0.8%)', 'תקרת הפקדה שנתית ליחיד']
      },
      {
        id: 'hishtalmut_index',
        name: 'קרן השתלמות (מסלול מדדים / מניות)',
        badge: 'פטור מלא ממס רווחי הון',
        annualReturnPct: 7.5,
        feePct: 0.30,
        taxMode: 'exempt',
        taxLabel: '0% מס (פטור עד תקרה מוטבת)',
        liquidity: 'נזילה ופטורה אחרי 6 שנים',
        pros: ['פטור מוחלט ממס רווחי הון (25%) — האפיק הטוב בישראל', 'אפשרות להמשיך לצבור ללא הגבלת זמן אחרי 6 שנים'],
        cons: ['מוגבלת לתקרת הפקדה שנתית (שכיר/עצמאי)', 'נדרשת סבלנות של 6 שנים לשמירת הפטור']
      }
    ];

    const results = defs.map(function (d) {
      const sim = computeCompoundSimulation({
        initial: initial,
        monthly: monthly,
        annualReturnPct: d.annualReturnPct,
        years: years,
        inflationPct: inflationPct,
        feePct: d.feePct,
        taxMode: d.taxMode
      });
      return Object.assign({}, d, {
        totalPrincipal: sim.totalPrincipal,
        finalNominalBeforeTax: sim.finalNominalBeforeTax,
        estimatedTax: sim.estimatedTax,
        effectiveTaxRatePct: sim.effectiveTaxRatePct,
        totalFeeDrag: sim.totalFeeDrag,
        finalNetAfterTax: sim.finalNetAfterTax,
        realPurchasingPower: sim.realPurchasingPower,
        netProfit: Math.max(0, sim.finalNetAfterTax - sim.totalPrincipal)
      });
    });

    // Also compute independent ETF portfolio (7.5%, 0.15% fee, 25% real tax) as reference note
    const independentEtf = computeCompoundSimulation({
      initial: initial,
      monthly: monthly,
      annualReturnPct: 7.5,
      years: years,
      inflationPct: inflationPct,
      feePct: 0.15,
      taxMode: 'real25'
    });

    return {
      initial,
      monthly,
      years,
      inflationPct,
      vehicles: results,
      independentEtfRef: {
        name: 'תיק מדדים עצמאי (ד״נ 0.15%, 25% מס ריאלי)',
        finalNetAfterTax: independentEtf.finalNetAfterTax,
        realPurchasingPower: independentEtf.realPurchasingPower,
        estimatedTax: independentEtf.estimatedTax,
        totalFeeDrag: independentEtf.totalFeeDrag
      }
    };
  }

  return {
    computeBudgetHealth,
    computeAdvisorPlan,
    computeCompoundSimulation,
    spitzerMonthlyPayment,
    computeMortgage,
    computeRetirementPlan,
    compareIsraeliVehicles
  };
}));
