/* ============================================
   SEER CALCULATOR - JAVASCRIPT
   ============================================ */

// Constants
const BTU_PER_TON = 12000;

// Climate zones - annual cooling hours
const CLIMATE_ZONES = {
  hot: { name: 'Hot (AZ, TX, FL)', hours: 2500 },
  warm: { name: 'Warm (GA, NC, TN)', hours: 1800 },
  moderate: { name: 'Moderate (IL, OH, PA)', hours: 1200 },
  mild: { name: 'Mild (WA, OR, CA coast)', hours: 600 }
};

// Average electricity rate (US)
const AVG_ELECTRICITY_RATE = 0.15; // $/kWh

// Initialize
document.addEventListener('DOMContentLoaded', init);

function init() {
  setupTabs();
  setupCalculateButtons();
  setupClimateZone();
  setupFAQ();
  setupMobileNav();
  activateTabFromHash();
}

function setupTabs() {
  document.querySelectorAll('.calc-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      switchTab(tab.dataset.tab);
    });
  });
}

function switchTab(tabId) {
  document.querySelectorAll('.calc-tab').forEach(t => {
    const isActive = t.dataset.tab === tabId;
    t.classList.toggle('active', isActive);
    t.setAttribute('aria-selected', isActive);
  });
  document.querySelectorAll('.calc-panel').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById(`panel-${tabId}`);
  if (panel) panel.classList.add('active');
}

function activateTabFromHash() {
  const hash = window.location.hash.replace('#', '');
  if (hash.startsWith('panel-')) {
    const tabId = hash.replace('panel-', '');
    const tab = document.querySelector(`.calc-tab[data-tab="${tabId}"]`);
    if (tab) switchTab(tabId);
  }
}

function setupClimateZone() {
  const climateSelect = document.getElementById('climate-zone');
  if (climateSelect) {
    climateSelect.addEventListener('change', () => {
      const zone = climateSelect.value;
      const hoursInput = document.getElementById('cooling-hours');
      if (zone && CLIMATE_ZONES[zone] && hoursInput) {
        hoursInput.value = CLIMATE_ZONES[zone].hours;
      }
    });
  }
}

function setupCalculateButtons() {
  document.getElementById('calc-savings-btn')?.addEventListener('click', calculateSavings);
  document.getElementById('calc-compare-btn')?.addEventListener('click', calculateComparison);
  document.getElementById('calc-convert-btn')?.addEventListener('click', calculateConversion);
  document.getElementById('calc-cost-btn')?.addEventListener('click', calculateCost);
}

// ============================================
// TAB 1: SEER SAVINGS CALCULATOR
// ============================================
function calculateSavings() {
  const currentSeer = parseFloat(document.getElementById('current-seer')?.value) || 10;
  const newSeer = parseFloat(document.getElementById('new-seer')?.value) || 16;
  const unitSize = parseFloat(document.getElementById('unit-size')?.value) || 3;
  const coolingHours = parseFloat(document.getElementById('cooling-hours')?.value) || 1500;
  const electricityRate = parseFloat(document.getElementById('electricity-rate')?.value) || AVG_ELECTRICITY_RATE;
  const upgradeCost = parseFloat(document.getElementById('upgrade-cost')?.value) || 0;
  
  if (currentSeer <= 0 || newSeer <= 0) {
    showValidationError('savings-results', 'Please enter valid SEER ratings (greater than 0).');
    return;
  }
  if (newSeer <= currentSeer) {
    showValidationError('savings-results', 'New SEER should be higher than current SEER to calculate savings.');
    return;
  }
  
  const btuPerHour = unitSize * BTU_PER_TON;
  
  // Calculate annual kWh for each
  // kWh = (BTU/hr × hours) / (SEER × 1000)
  const currentKwh = (btuPerHour * coolingHours) / (currentSeer * 1000);
  const newKwh = (btuPerHour * coolingHours) / (newSeer * 1000);
  
  const kwhSaved = currentKwh - newKwh;
  const annualSavings = kwhSaved * electricityRate;
  const monthlySavings = annualSavings / 12;
  const tenYearSavings = annualSavings * 10;
  
  const percentReduction = ((currentKwh - newKwh) / currentKwh) * 100;
  
  // Payback period
  let paybackYears = 0;
  if (upgradeCost > 0 && annualSavings > 0) {
    paybackYears = upgradeCost / annualSavings;
  }
  
  displaySavingsResults({
    annualSavings,
    monthlySavings,
    tenYearSavings,
    kwhSaved,
    percentReduction,
    paybackYears,
    currentKwh,
    newKwh,
    currentSeer,
    newSeer,
    upgradeCost
  });
}

function displaySavingsResults(results) {
  const section = document.getElementById('savings-results');
  const report = document.getElementById('savings-report');
  if (!section) return;

  // Basic results
  document.getElementById('annual-savings').textContent = '$' + results.annualSavings.toFixed(0);
  document.getElementById('savings-percent').textContent = results.percentReduction.toFixed(0) + '% less energy';
  document.getElementById('monthly-savings').textContent = '$' + results.monthlySavings.toFixed(0);
  document.getElementById('ten-year-savings').textContent = '$' + results.tenYearSavings.toLocaleString(undefined, {maximumFractionDigits: 0});
  document.getElementById('kwh-saved').textContent = results.kwhSaved.toFixed(0) + ' kWh';

  if (results.upgradeCost > 0 && results.paybackYears > 0) {
    document.getElementById('payback-years').textContent = results.paybackYears.toFixed(1) + ' yrs';
  } else {
    document.getElementById('payback-years').textContent = 'Enter cost';
  }

  // Comparison bars
  const maxKwh = Math.max(results.currentKwh, results.newKwh);
  const currentPercent = (results.currentKwh / maxKwh) * 100;
  const newPercent = (results.newKwh / maxKwh) * 100;

  document.getElementById('old-bar-fill').style.width = currentPercent + '%';
  document.getElementById('old-bar-value').textContent = results.currentKwh.toFixed(0) + ' kWh/yr';
  document.getElementById('old-bar-label').textContent = 'Current (' + results.currentSeer + ' SEER)';
  document.getElementById('new-bar-fill').style.width = newPercent + '%';
  document.getElementById('new-bar-value').textContent = results.newKwh.toFixed(0) + ' kWh/yr';
  document.getElementById('new-bar-label').textContent = 'New (' + results.newSeer + ' SEER)';

  section.classList.add('visible');

  // Enhanced Report
  if (report) {
    report.style.display = 'block';

    // Get input values for report
    const unitSize = parseFloat(document.getElementById('unit-size')?.value) || 3;
    const coolingHours = parseFloat(document.getElementById('cooling-hours')?.value) || 1500;
    const electricityRate = parseFloat(document.getElementById('electricity-rate')?.value) || AVG_ELECTRICITY_RATE;

    // Input summary
    document.getElementById('rpt-current-seer').textContent = results.currentSeer + ' SEER';
    document.getElementById('rpt-new-seer').textContent = results.newSeer + ' SEER';
    document.getElementById('rpt-unit-size').textContent = unitSize + ' Tons';
    document.getElementById('rpt-cooling-hours').textContent = coolingHours.toLocaleString() + ' hrs/yr';
    document.getElementById('rpt-elec-rate').textContent = '$' + electricityRate.toFixed(2) + '/kWh';
    document.getElementById('rpt-upgrade-cost').textContent = results.upgradeCost > 0 ? '$' + results.upgradeCost.toLocaleString() : 'Not entered';

    // Visual scale marker (0-1000+ range)
    const markerPos = Math.min((results.annualSavings / 1000) * 100, 100);
    const marker = document.getElementById('savings-marker');
    marker.style.left = markerPos + '%';
    marker.setAttribute('data-value', '$' + results.annualSavings.toFixed(0) + '/yr');

    // Results table
    const currentCost = results.currentKwh * electricityRate;
    const newCost = results.newKwh * electricityRate;
    const fifteenYearSavings = results.annualSavings * 15;

    document.getElementById('tbl-annual-savings').textContent = '$' + results.annualSavings.toFixed(0);
    document.getElementById('tbl-monthly-savings').textContent = '$' + results.monthlySavings.toFixed(0);
    document.getElementById('tbl-10yr-savings').textContent = '$' + results.tenYearSavings.toLocaleString(undefined, {maximumFractionDigits: 0});
    document.getElementById('tbl-15yr-savings').textContent = '$' + fifteenYearSavings.toLocaleString(undefined, {maximumFractionDigits: 0});
    document.getElementById('tbl-energy-reduction').textContent = results.percentReduction.toFixed(0) + '%';
    document.getElementById('tbl-kwh-saved').textContent = results.kwhSaved.toFixed(0) + ' kWh';
    document.getElementById('tbl-current-cost').textContent = '$' + currentCost.toFixed(0) + '/yr';
    document.getElementById('tbl-new-cost').textContent = '$' + newCost.toFixed(0) + '/yr';

    if (results.upgradeCost > 0 && results.paybackYears > 0) {
      document.getElementById('tbl-payback').textContent = results.paybackYears.toFixed(1) + ' years';
      const paybackContext = document.getElementById('tbl-payback-context');
      if (results.paybackYears < 7) {
        paybackContext.textContent = 'Excellent';
        paybackContext.className = 'value-good';
      } else if (results.paybackYears < 12) {
        paybackContext.textContent = 'Good';
        paybackContext.className = 'value-good';
      } else if (results.paybackYears < 15) {
        paybackContext.textContent = 'Marginal';
        paybackContext.className = 'value-warning';
      } else {
        paybackContext.textContent = 'Long payback';
        paybackContext.className = 'value-bad';
      }
    } else {
      document.getElementById('tbl-payback').textContent = 'N/A';
      document.getElementById('tbl-payback-context').textContent = 'Enter upgrade cost above';
    }

    // Interpretation
    const interpretation = document.getElementById('savings-interpretation');
    let interpText = '';

    if (results.annualSavings < 100) {
      interpText = `<p>Your estimated savings of <strong>$${results.annualSavings.toFixed(0)}/year</strong> are modest. This typically indicates a mild climate or smaller efficiency jump. The upgrade may still be worthwhile for comfort, reliability, or environmental benefits, but the financial payback will be longer.</p>`;
    } else if (results.annualSavings < 300) {
      interpText = `<p>You could save approximately <strong>$${results.annualSavings.toFixed(0)} per year</strong> with this upgrade - a meaningful reduction in your cooling costs. Over a 15-year system lifespan, that's <strong>$${fifteenYearSavings.toLocaleString()}</strong> in total savings.</p>`;
    } else {
      interpText = `<p>Your estimated savings of <strong>$${results.annualSavings.toFixed(0)}/year</strong> are substantial! This indicates significant AC usage where efficiency really matters. Over a 15-year lifespan, you could save <strong>$${fifteenYearSavings.toLocaleString()}</strong>.</p>`;
    }

    if (results.upgradeCost > 0) {
      if (results.paybackYears < 10) {
        interpText += `<p>With a payback period of <strong>${results.paybackYears.toFixed(1)} years</strong>, this upgrade is a solid investment. You'll recoup the cost well within the typical 15-20 year lifespan of an AC unit.</p>`;
      } else if (results.paybackYears < 15) {
        interpText += `<p>The <strong>${results.paybackYears.toFixed(1)}-year payback</strong> is reasonable but not exceptional. Consider whether rebates or tax credits could improve the economics, or whether a mid-tier SEER might offer better value.</p>`;
      } else {
        interpText += `<p>The <strong>${results.paybackYears.toFixed(1)}-year payback</strong> exceeds the typical AC lifespan. Consider a lower SEER rating that still offers improvement, or wait for better pricing/incentives.</p>`;
      }
    } else {
      interpText += `<p><strong>Tip:</strong> Enter your upgrade cost above to calculate your payback period - the time it takes for energy savings to cover the cost of the new system.</p>`;
    }

    interpretation.innerHTML = interpText;
  }
}

// ============================================
// TAB 2: SEER COMPARISON
// ============================================
function calculateComparison() {
  const seerA = parseFloat(document.getElementById('seer-a')?.value) || 14;
  const seerB = parseFloat(document.getElementById('seer-b')?.value) || 20;
  const unitSize = parseFloat(document.getElementById('compare-unit-size')?.value) || 3;
  const coolingHours = parseFloat(document.getElementById('compare-hours')?.value) || 1500;
  const electricityRate = parseFloat(document.getElementById('compare-rate')?.value) || AVG_ELECTRICITY_RATE;
  
  const btuPerHour = unitSize * BTU_PER_TON;
  
  const kwhA = (btuPerHour * coolingHours) / (seerA * 1000);
  const kwhB = (btuPerHour * coolingHours) / (seerB * 1000);
  
  const costA = kwhA * electricityRate;
  const costB = kwhB * electricityRate;
  
  const difference = Math.abs(costA - costB);
  const moreEfficient = seerA > seerB ? 'A' : 'B';
  const efficiencyImprovement = Math.abs((seerB - seerA) / seerA * 100);
  
  displayComparisonResults({
    seerA,
    seerB,
    kwhA,
    kwhB,
    costA,
    costB,
    difference,
    moreEfficient,
    efficiencyImprovement
  });
}

function displayComparisonResults(results) {
  const section = document.getElementById('compare-results');
  if (!section) return;

  document.getElementById('diff-value').textContent = '$' + results.difference.toFixed(0);
  document.getElementById('diff-note').textContent = results.seerB + ' SEER saves $' + results.difference.toFixed(0) + '/year vs ' + results.seerA + ' SEER';

  document.getElementById('cost-a').textContent = '$' + results.costA.toFixed(0) + '/yr';
  document.getElementById('kwh-a').textContent = results.kwhA.toFixed(0) + ' kWh';
  document.getElementById('seer-a-label').textContent = results.seerA + ' SEER';

  document.getElementById('cost-b').textContent = '$' + results.costB.toFixed(0) + '/yr';
  document.getElementById('kwh-b').textContent = results.kwhB.toFixed(0) + ' kWh';
  document.getElementById('seer-b-label').textContent = results.seerB + ' SEER';

  // Comparison bars
  const maxKwh = Math.max(results.kwhA, results.kwhB);
  document.getElementById('cmp-bar-a-fill').style.width = (results.kwhA / maxKwh * 100) + '%';
  document.getElementById('cmp-bar-a-value').textContent = results.kwhA.toFixed(0) + ' kWh/yr';
  document.getElementById('cmp-bar-a-label').textContent = results.seerA + ' SEER';
  document.getElementById('cmp-bar-b-fill').style.width = (results.kwhB / maxKwh * 100) + '%';
  document.getElementById('cmp-bar-b-value').textContent = results.kwhB.toFixed(0) + ' kWh/yr';
  document.getElementById('cmp-bar-b-label').textContent = results.seerB + ' SEER';

  // Interpretation
  const interp = document.getElementById('compare-interpretation');
  if (interp) {
    const tenYearDiff = results.difference * 10;
    const percentDiff = ((results.kwhA - results.kwhB) / results.kwhA * 100).toFixed(0);
    interp.innerHTML = `<p>The <strong>${results.seerB} SEER</strong> unit uses <strong>${percentDiff}% less energy</strong> than the ${results.seerA} SEER unit. Over 10 years, that's <strong>$${tenYearDiff.toLocaleString()}</strong> in savings. If the price difference between the two units is less than this amount, the higher-efficiency option is the better long-term value.</p>`;
  }

  section.classList.add('visible');
}

// ============================================
// TAB 3: EER ↔ SEER CONVERTER
// ============================================
function calculateConversion() {
  const convertFrom = document.querySelector('input[name="convert-from"]:checked')?.value || 'eer';
  const inputValue = parseFloat(document.getElementById('convert-value')?.value) || 0;
  
  if (inputValue <= 0) {
    showValidationError('convert-results', 'Please enter a value greater than 0 to convert.');
    return;
  }
  
  let eer, seer;
  
  if (convertFrom === 'eer') {
    eer = inputValue;
    // SEER ≈ EER × 1.12 (simplified)
    // More accurate: SEER = (1.12 × EER) - (0.02 × EER²) for typical units
    seer = eer * 1.12;
  } else {
    seer = inputValue;
    eer = seer / 1.12;
  }
  
  displayConversionResults({
    eer,
    seer,
    convertFrom
  });
}

function displayConversionResults(results) {
  const section = document.getElementById('convert-results');
  const report = document.getElementById('convert-report');
  if (!section) return;

  if (results.convertFrom === 'eer') {
    document.getElementById('convert-result-label').textContent = 'SEER Rating';
    document.getElementById('convert-result-value').textContent = results.seer.toFixed(1);
    document.getElementById('convert-input-display').textContent = 'EER ' + results.eer.toFixed(1) + ' ≈ SEER ' + results.seer.toFixed(1);
  } else {
    document.getElementById('convert-result-label').textContent = 'EER Rating';
    document.getElementById('convert-result-value').textContent = results.eer.toFixed(1);
    document.getElementById('convert-input-display').textContent = 'SEER ' + results.seer.toFixed(1) + ' ≈ EER ' + results.eer.toFixed(1);
  }

  document.getElementById('result-eer').textContent = results.eer.toFixed(1);
  document.getElementById('result-seer').textContent = results.seer.toFixed(1);

  section.classList.add('visible');

  // Enhanced Report
  if (report) {
    report.style.display = 'block';

    // Conversion display
    if (results.convertFrom === 'eer') {
      document.getElementById('conv-from-label').textContent = 'EER';
      document.getElementById('conv-from-value').textContent = results.eer.toFixed(1);
      document.getElementById('conv-to-label').textContent = 'SEER';
      document.getElementById('conv-to-value').textContent = results.seer.toFixed(1);
    } else {
      document.getElementById('conv-from-label').textContent = 'SEER';
      document.getElementById('conv-from-value').textContent = results.seer.toFixed(1);
      document.getElementById('conv-to-label').textContent = 'EER';
      document.getElementById('conv-to-value').textContent = results.eer.toFixed(1);
    }
  }
}

// ============================================
// TAB 4: COOLING COST CALCULATOR
// ============================================
function calculateCost() {
  const seer = parseFloat(document.getElementById('cost-seer')?.value) || 14;
  const unitSize = parseFloat(document.getElementById('cost-unit-size')?.value) || 3;
  const hoursPerDay = parseFloat(document.getElementById('hours-per-day')?.value) || 8;
  const coolingMonths = parseFloat(document.getElementById('cooling-months')?.value) || 5;
  const electricityRate = parseFloat(document.getElementById('cost-rate')?.value) || AVG_ELECTRICITY_RATE;
  
  const btuPerHour = unitSize * BTU_PER_TON;
  const totalHours = hoursPerDay * 30 * coolingMonths;
  
  const annualKwh = (btuPerHour * totalHours) / (seer * 1000);
  const annualCost = annualKwh * electricityRate;
  const monthlyCost = annualCost / coolingMonths;
  const costPerHour = (btuPerHour / (seer * 1000)) * electricityRate;
  
  // Compare to average (14 SEER)
  const avgKwh = (btuPerHour * totalHours) / (14 * 1000);
  const avgCost = avgKwh * electricityRate;
  const vsAverage = annualCost - avgCost;
  
  displayCostResults({
    annualCost,
    monthlyCost,
    costPerHour,
    annualKwh,
    vsAverage,
    seer
  });
}

function displayCostResults(results) {
  const section = document.getElementById('cost-results');
  const report = document.getElementById('cost-report');
  if (!section) return;

  document.getElementById('annual-cost').textContent = '$' + results.annualCost.toFixed(0);
  document.getElementById('cost-seer-display').textContent = results.seer + ' SEER system';

  document.getElementById('monthly-cost').textContent = '$' + results.monthlyCost.toFixed(0);
  document.getElementById('hourly-cost').textContent = '$' + results.costPerHour.toFixed(2);
  document.getElementById('annual-kwh').textContent = results.annualKwh.toFixed(0) + ' kWh';

  const vsAvgEl = document.getElementById('vs-average');
  if (results.vsAverage < 0) {
    vsAvgEl.textContent = '$' + Math.abs(results.vsAverage).toFixed(0) + ' less';
    vsAvgEl.style.color = '#059669';
  } else if (results.vsAverage > 0) {
    vsAvgEl.textContent = '$' + results.vsAverage.toFixed(0) + ' more';
    vsAvgEl.style.color = '#dc2626';
  } else {
    vsAvgEl.textContent = 'Same as avg';
    vsAvgEl.style.color = '#6b7280';
  }

  section.classList.add('visible');

  // Enhanced Report
  if (report) {
    report.style.display = 'block';

    // Get input values
    const unitSize = parseFloat(document.getElementById('cost-unit-size')?.value) || 3;
    const hoursPerDay = parseFloat(document.getElementById('hours-per-day')?.value) || 8;
    const coolingMonths = parseFloat(document.getElementById('cooling-months')?.value) || 5;
    const electricityRate = parseFloat(document.getElementById('cost-rate')?.value) || AVG_ELECTRICITY_RATE;
    const totalHours = hoursPerDay * 30 * coolingMonths;
    const btuPerHour = unitSize * BTU_PER_TON;

    // Input summary
    document.getElementById('rpt-cost-seer').textContent = results.seer + ' SEER';
    document.getElementById('rpt-cost-size').textContent = unitSize + ' Tons (' + btuPerHour.toLocaleString() + ' BTU/hr)';
    document.getElementById('rpt-cost-hours').textContent = hoursPerDay + ' hrs/day';
    document.getElementById('rpt-cost-months').textContent = coolingMonths + ' months';
    document.getElementById('rpt-cost-rate').textContent = '$' + electricityRate.toFixed(2) + '/kWh';
    document.getElementById('rpt-cost-total-hours').textContent = totalHours.toLocaleString() + ' hrs/year';

    // Cost breakdown
    const dailyCost = results.costPerHour * hoursPerDay;
    document.getElementById('tbl-annual-cost').textContent = '$' + results.annualCost.toFixed(0);
    document.getElementById('tbl-monthly-cost').textContent = '$' + results.monthlyCost.toFixed(0);
    document.getElementById('tbl-daily-cost').textContent = '$' + dailyCost.toFixed(2);
    document.getElementById('tbl-hourly-cost').textContent = '$' + results.costPerHour.toFixed(2);
    document.getElementById('tbl-annual-kwh').textContent = results.annualKwh.toFixed(0) + ' kWh';

    // Comparison to other SEER ratings
    const calcCostForSeer = (seerVal) => {
      const kwh = (btuPerHour * totalHours) / (seerVal * 1000);
      return kwh * electricityRate;
    };

    const cost10 = calcCostForSeer(10);
    const cost14 = calcCostForSeer(14);
    const cost20 = calcCostForSeer(20);
    const maxCost = Math.max(cost10, cost14, results.annualCost, cost20);

    document.getElementById('cmp-cost-10-value').textContent = '$' + cost10.toFixed(0) + '/yr';
    document.getElementById('cmp-cost-10-fill').style.width = (cost10 / maxCost * 100) + '%';
    document.getElementById('cmp-cost-14-value').textContent = '$' + cost14.toFixed(0) + '/yr';
    document.getElementById('cmp-cost-14-fill').style.width = (cost14 / maxCost * 100) + '%';
    document.getElementById('cmp-cost-current-label').textContent = results.seer + ' SEER (You)';
    document.getElementById('cmp-cost-current-value').textContent = '$' + results.annualCost.toFixed(0) + '/yr';
    document.getElementById('cmp-cost-current-fill').style.width = (results.annualCost / maxCost * 100) + '%';
    document.getElementById('cmp-cost-20-value').textContent = '$' + cost20.toFixed(0) + '/yr';
    document.getElementById('cmp-cost-20-fill').style.width = (cost20 / maxCost * 100) + '%';

    // Interpretation
    const interpretation = document.getElementById('cost-interpretation');
    let interpText = '';

    if (results.annualCost < 200) {
      interpText = `<p>Your estimated annual cooling cost of <strong>$${results.annualCost.toFixed(0)}</strong> is quite low. This typically indicates efficient equipment, a mild climate, or conservative usage patterns.</p>`;
    } else if (results.annualCost < 500) {
      interpText = `<p>Your estimated annual cooling cost of <strong>$${results.annualCost.toFixed(0)}</strong> is moderate. At <strong>$${results.monthlyCost.toFixed(0)}/month</strong> during the cooling season, this is typical for many households.</p>`;
    } else {
      interpText = `<p>Your estimated annual cooling cost of <strong>$${results.annualCost.toFixed(0)}</strong> is substantial. This may indicate heavy AC usage, a hot climate, or lower efficiency equipment.</p>`;
    }

    if (results.seer < 14) {
      interpText += `<p>Your ${results.seer} SEER unit is below the current minimum efficiency standard. Upgrading to a 16 SEER system could save approximately <strong>$${(results.annualCost - calcCostForSeer(16)).toFixed(0)}/year</strong>.</p>`;
    } else if (results.seer >= 14 && results.seer < 18) {
      interpText += `<p>Your ${results.seer} SEER unit meets modern efficiency standards. A 20 SEER upgrade would save about <strong>$${(results.annualCost - cost20).toFixed(0)}/year</strong>, but consider the upfront cost difference.</p>`;
    } else {
      interpText += `<p>Your ${results.seer} SEER unit is highly efficient! You're already saving <strong>$${(cost14 - results.annualCost).toFixed(0)}/year</strong> compared to a standard 14 SEER system.</p>`;
    }

    interpretation.innerHTML = interpText;
  }
}

// ============================================
// VALIDATION
// ============================================
function showValidationError(sectionId, message) {
  const section = document.getElementById(sectionId);
  if (!section) return;
  let errorEl = section.querySelector('.validation-error');
  if (!errorEl) {
    errorEl = document.createElement('p');
    errorEl.className = 'validation-error';
    errorEl.style.cssText = 'color:#dc2626;font-size:0.875rem;font-weight:500;margin:0.5rem 0 0;padding:0.5rem 0.75rem;background:#fee2e2;border-radius:0.375rem;border:1px solid #fecaca';
    section.parentNode.insertBefore(errorEl, section);
  }
  errorEl.textContent = message;
  section.classList.remove('visible');
  setTimeout(() => { errorEl.remove(); }, 5000);
}

// ============================================
// UTILITY
// ============================================
function setupFAQ() {
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => {
        i.classList.remove('open');
        i.querySelector('.faq-question')?.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

function setupMobileNav() {
  const toggle = document.querySelector('.nav-toggle');
  const mobileNav = document.querySelector('.nav-mobile');
  if (toggle && mobileNav) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('active');
      toggle.setAttribute('aria-expanded', isOpen);
    });
    document.addEventListener('click', (e) => {
      if (!toggle.contains(e.target) && !mobileNav.contains(e.target)) {
        mobileNav.classList.remove('active');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }
}
