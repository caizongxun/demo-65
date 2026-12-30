/* Roast & Latitude — Origin Explorer, Flavor Matcher, Subscription Estimator & Intent Desk */
(function () {
  'use strict';

  var ORIGINS = [
    { id: 'eth-yirg', name: 'Ethiopia Yirgacheffe Halo', roast: 'Light', level: 2, process: 'Washed', brew: 'Pour-Over', alt: '2,050m', notes: 'Bergamot blossom, white peach, and crisp jasmine finish.' },
    { id: 'col-huila', name: 'Colombia Huila Finca La Pradera', roast: 'Medium', level: 3, process: 'Washed', brew: 'Pour-Over', alt: '1,820m', notes: 'Panela caramel, blood orange, and toasted almond sweetness.' },
    { id: 'ken-nyeri', name: 'Kenya Nyeri Karatina AA', roast: 'Light', level: 2, process: 'Washed', brew: 'Pour-Over', alt: '1,900m', notes: 'Blackcurrant jam, ruby grapefruit, and sparkling acidity.' },
    { id: 'gua-huehue', name: 'Guatemala Huehuetenango El Injerto', roast: 'Medium', level: 3, process: 'Honey', brew: 'Immersion', alt: '1,740m', notes: 'Milk chocolate, roasted hazelnut, and baked red apple.' },
    { id: 'cri-tarrazu', name: 'Costa Rica Tarrazu Las Lajas', roast: 'Medium', level: 3, process: 'Natural', brew: 'Immersion', alt: '1,650m', notes: 'Wild strawberry compote, brown sugar, and velvety body.' },
    { id: 'bra-sul', name: 'Brazil Sul de Minas Espresso Lot', roast: 'Espresso', level: 4, process: 'Natural', brew: 'Espresso', alt: '1,280m', notes: 'Dark cacao nib, molasses crema, and roasted pecan.' }
  ];

  var state = {
    selectedOriginId: 'col-huila',
    quizBrew: 'pourover',
    quizFlavor: 'caramel',
    quizMilk: 'black',
    cupsPerDay: 2,
    bagGrams: 500,
    cadence: 'biweekly',
    grind: 'Whole Bean'
  };

  /* 1. Persistent Theme */
  function applyTheme(t) {
    if (t !== 'parchment' && t !== 'espresso' && t !== 'botanical') t = 'parchment';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('roastlat_theme', t); } catch (e) {}
    var btns = document.querySelectorAll('[data-theme-btn]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-theme-btn') === t ? 'true' : 'false');
    }
  }

  function initTheme() {
    var saved = 'parchment';
    try { saved = localStorage.getItem('roastlat_theme') || 'parchment'; } catch (e) {}
    applyTheme(saved);
    var btns = document.querySelectorAll('[data-theme-btn]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () { applyTheme(this.getAttribute('data-theme-btn')); });
    }
  }

  /* 2. Mobile Drawer */
  function initDrawer() {
    var openBtn = document.getElementById('mobileMenuBtn');
    var closeBtn = document.getElementById('drawerCloseBtn');
    var drawer = document.getElementById('mobileDrawer');
    if (!openBtn || !closeBtn || !drawer) return;
    function open() { drawer.classList.add('is-open'); openBtn.setAttribute('aria-expanded', 'true'); closeBtn.focus(); }
    function close() { drawer.classList.remove('is-open'); openBtn.setAttribute('aria-expanded', 'false'); openBtn.focus(); }
    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    drawer.addEventListener('click', function (e) { if (e.target === drawer) close(); });
    var links = drawer.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) links[i].addEventListener('click', close);
  }

  /* 3. Origin Explorer */
  function renderOrigins() {
    var grid = document.getElementById('originsGrid');
    var cnt = document.getElementById('originCountText');
    if (!grid) return;

    var r = (document.getElementById('filterRoast') || {}).value || 'all';
    var p = (document.getElementById('filterProcess') || {}).value || 'all';
    var b = (document.getElementById('filterBrew') || {}).value || 'all';

    var list = ORIGINS.filter(function (o) {
      if (r !== 'all' && o.roast !== r) return false;
      if (p !== 'all' && o.process !== p) return false;
      if (b !== 'all' && o.brew !== b) return false;
      return true;
    });

    if (cnt) cnt.textContent = 'Showing ' + list.length + ' of ' + ORIGINS.length + ' Tuesday micro-lots';

    if (!list.length) {
      grid.innerHTML = '<div class="panel-card" style="grid-column:1/-1;text-align:center;"><p style="margin:0;">No micro-lots match this filter combination.</p><button type="button" class="btn btn-secondary btn-sm" id="resetOriginInline" style="align-self:center;">Reset Filters</button></div>';
      var rb = document.getElementById('resetOriginInline');
      if (rb) rb.addEventListener('click', resetOriginFilters);
      return;
    }

    var html = '';
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      var isSel = state.selectedOriginId === o.id;
      var dots = '';
      for (var d = 1; d <= 5; d++) {
        dots += '<span class="roast-dot' + (d <= o.level ? ' is-lit' : '') + '"></span>';
      }
      html += '<article class="origin-card' + (isSel ? ' is-selected' : '') + '">' +
        '<div class="origin-top"><span class="roast-pill">' + o.roast + ' · ' + o.process + '</span><span class="alt-tag">' + o.alt + '</span></div>' +
        '<h3 class="origin-name">' + o.name + '</h3>' +
        '<p class="origin-notes">' + o.notes + '</p>' +
        '<div class="roast-meter" aria-label="Roast level ' + o.level + ' of 5">' + dots + '<span class="roast-meter-lbl">Best: ' + o.brew + '</span></div>' +
        '<button type="button" class="btn ' + (isSel ? 'btn-primary' : 'btn-secondary') + ' btn-sm" data-pick-origin="' + o.id + '">' + (isSel ? 'Selected First Bag' : 'Select as First Bag') + '</button>' +
        '</article>';
    }
    grid.innerHTML = html;

    var btns = grid.querySelectorAll('[data-pick-origin]');
    for (var k = 0; k < btns.length; k++) {
      btns[k].addEventListener('click', function () {
        state.selectedOriginId = this.getAttribute('data-pick-origin');
        renderOrigins();
        syncBoxPreview();
      });
    }
  }

  function resetOriginFilters() {
    ['filterRoast', 'filterProcess', 'filterBrew'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = 'all';
    });
    renderOrigins();
  }

  /* 4. Flavor Profile Matcher */
  function updateFlavorMatch() {
    var matchId = 'col-huila';
    var grindRec = 'Whole Bean';
    if (state.quizBrew === 'espresso' || state.quizMilk === 'milk') {
      matchId = 'bra-sul';
      grindRec = state.quizBrew === 'espresso' ? 'Espresso Grind' : 'Whole Bean';
    } else if (state.quizFlavor === 'citrus') {
      matchId = 'eth-yirg';
      grindRec = 'Pour-Over Grind';
    } else if (state.quizFlavor === 'berry') {
      matchId = state.quizBrew === 'immersion' ? 'cri-tarrazu' : 'ken-nyeri';
      grindRec = state.quizBrew === 'immersion' ? 'Coarse Press' : 'Pour-Over Grind';
    } else if (state.quizBrew === 'immersion') {
      matchId = 'gua-huehue';
      grindRec = 'Coarse Press';
    }

    var o = ORIGINS.filter(function (x) { return x.id === matchId; })[0] || ORIGINS[0];
    var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    set('matchOriginTitle', o.name);
    set('matchOriginNotes', o.notes);
    set('matchRoastProfile', o.roast + ' Roast · ' + o.process + ' Process');
    set('matchGrindRec', grindRec + ' (or Whole Bean)');

    var btn = document.getElementById('applyMatchBtn');
    if (btn) {
      btn.setAttribute('data-matched-id', o.id);
      btn.setAttribute('data-matched-grind', grindRec);
    }
  }

  function initFlavorMatcher() {
    var bind = function (attr, key) {
      var btns = document.querySelectorAll('[' + attr + ']');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
          state[key] = this.getAttribute(attr);
          for (var j = 0; j < btns.length; j++) btns[j].setAttribute('aria-pressed', btns[j] === this ? 'true' : 'false');
          updateFlavorMatch();
        });
      }
    };
    bind('data-q-brew', 'quizBrew');
    bind('data-q-flavor', 'quizFlavor');
    bind('data-q-milk', 'quizMilk');

    var applyBtn = document.getElementById('applyMatchBtn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        state.selectedOriginId = this.getAttribute('data-matched-id') || 'col-huila';
        state.grind = this.getAttribute('data-matched-grind') || 'Whole Bean';
        var gSel = document.getElementById('grindSelect');
        if (gSel) gSel.value = state.grind;
        renderOrigins();
        updateEstimator();
        syncBoxPreview();
        var sec = document.getElementById('estimator');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      });
    }
    updateFlavorMatch();
  }

  /* 5. Illustrative Subscription Cost & Volume Estimator */
  function updateEstimator() {
    var bagPrices = { 250: 19, 500: 34, 1000: 62 };
    var cadenceMult = { weekly: 4, biweekly: 2, monthly: 1 };
    var cadenceNames = { weekly: 'Weekly', biweekly: 'Every 2 Weeks', monthly: 'Monthly' };

    var monthlyGramsNeed = state.cupsPerDay * 16 * 30;
    var shipmentsPerMonth = cadenceMult[state.cadence] || 2;
    var gramsPerShipmentNeed = monthlyGramsNeed / shipmentsPerMonth;
    var bagsPerShipment = Math.max(1, Math.ceil(gramsPerShipmentNeed / state.bagGrams));

    var baseShipCost = bagsPerShipment * (bagPrices[state.bagGrams] || 34);
    var shipCost = Math.round(baseShipCost * (bagsPerShipment >= 2 ? 0.92 : 1));
    var monthlyTotal = shipCost * shipmentsPerMonth;
    var totalMonthlyGrams = bagsPerShipment * state.bagGrams * shipmentsPerMonth;
    var estCupsMonth = Math.round(totalMonthlyGrams / 16);
    var perCup = (monthlyTotal / Math.max(1, estCupsMonth)).toFixed(2);

    var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    set('estShipmentPrice', '$' + shipCost + ' / box');
    set('estMonthlyTotal', '$' + monthlyTotal + ' / mo (illustrative)');
    set('estBagsRec', bagsPerShipment + ' × ' + state.bagGrams + 'g (' + cadenceNames[state.cadence] + ')');
    set('estCupsMonth', '~' + estCupsMonth + ' brewed cups / mo');
    set('estPerCup', '$' + perCup + ' / cup');

    syncBoxPreview(bagsPerShipment, shipCost, cadenceNames[state.cadence]);
  }

  function syncBoxPreview(bags, shipCost, cadenceLabel) {
    var o = ORIGINS.filter(function (x) { return x.id === state.selectedOriginId; })[0] || ORIGINS[0];
    var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    set('boxOriginVal', o.name);
    set('boxGrindVal', state.grind);
    if (bags && shipCost && cadenceLabel) {
      set('boxVolumeVal', bags + ' × ' + state.bagGrams + 'g · ' + cadenceLabel);
      set('boxPriceVal', '$' + shipCost + ' / box (illustrative, no charge)');
    }
  }

  function initEstimator() {
    var bind = function (attr, key, fn) {
      var btns = document.querySelectorAll('[' + attr + ']');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
          state[key] = fn(this.getAttribute(attr));
          for (var j = 0; j < btns.length; j++) btns[j].setAttribute('aria-pressed', btns[j] === this ? 'true' : 'false');
          updateEstimator();
        });
      }
    };
    bind('data-cups', 'cupsPerDay', function (v) { return parseInt(v, 10); });
    bind('data-bag', 'bagGrams', function (v) { return parseInt(v, 10); });
    bind('data-cadence', 'cadence', function (v) { return v; });

    var gSel = document.getElementById('grindSelect');
    if (gSel) gSel.addEventListener('change', function () { state.grind = this.value; updateEstimator(); });

    var carryBtn = document.getElementById('carryBoxBtn');
    if (carryBtn) {
      carryBtn.addEventListener('click', function () {
        var o = ORIGINS.filter(function (x) { return x.id === state.selectedOriginId; })[0] || ORIGINS[0];
        var vol = (document.getElementById('boxVolumeVal') || {}).textContent || '';
        var pr = (document.getElementById('boxPriceVal') || {}).textContent || '';
        var notes = document.getElementById('subNotes');
        if (notes) {
          notes.value = 'First Bag: ' + o.name + '\nGrind: ' + state.grind + '\nIllustrative Box: ' + vol + ' | ' + pr;
        }
        var sec = document.getElementById('subscribe');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      });
    }
    updateEstimator();
  }

  /* 6. Non-Binding Subscription Intent Form */
  function initSubForm() {
    var form = document.getElementById('subForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (document.getElementById('subName') || {}).value.trim();
      var email = (document.getElementById('subEmail') || {}).value.trim();
      var region = (document.getElementById('subRegion') || {}).value;
      var err = document.getElementById('subFormError');
      var ok = document.getElementById('subFormSuccess');

      if (!name || !email || email.indexOf('@') < 1) {
        if (err) { err.textContent = 'Please enter your full name and a valid email address so we can send your Tuesday roast schedule.'; err.classList.add('is-visible'); }
        if (ok) ok.classList.remove('is-visible');
        return;
      }
      if (err) err.classList.remove('is-visible');
      var code = 'RL-' + String(Math.floor(1000 + Math.random() * 9000));
      var originName = (document.getElementById('boxOriginVal') || {}).textContent || '';
      if (ok) {
        ok.innerHTML = 'Roast-box preference logged for <strong>' + name + '</strong> (' + region + ', starting with ' + originName + '). <strong>No payment card was collected and no recurring charge has been initiated.</strong><br><span class="ref-chip">Roast Ref: ' + code + '</span>';
        ok.classList.add('is-visible');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initDrawer();
    ['filterRoast', 'filterProcess', 'filterBrew'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('change', renderOrigins);
    });
    var rb = document.getElementById('resetOriginBtn');
    if (rb) rb.addEventListener('click', resetOriginFilters);

    renderOrigins();
    initFlavorMatcher();
    initEstimator();
    initSubForm();
  });
})();
