/* ==========================================================================
   zezeze · 夜航祈愿画廊 V16.0 — 演出与收集套件 (assets/js/experience-suite.js)
   整合：四级光效演出、伪金变彩、星尘兑换、双模式赏画、命座徽章、三层术语与页面流转
   ========================================================================== */

/* -------- Module: v11-experience.js -------- */
/* ==========================================================================
   zezeze · 夜航祈愿画廊 v11.0 — 音效反馈 · 粒子翻牌 · 收藏追梦 HUD · 移动触摸交互
   ========================================================================== */
(function () {
  'use strict';

  var ACH_KEY = 'zezeze_v11_achievements';
  var L2D_KEY = 'zezeze_l2d_unlocked_v2';

  function safeParse(raw, fb) {
    try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }

  function getCollectionStats() {
    var data = window.ZEZEZE_DATA;
    var artworks = (data && Array.isArray(data.artworks)) ? data.artworks : [];
    // Read gacha unlocked IDs from localStorage (compatible with gacha.js state key)
    var unlockedSet = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf('zezeze') === -1) continue;
        var val = safeParse(localStorage.getItem(k), null);
        if (val && typeof val === 'object') {
          if (Array.isArray(val.unlocked)) val.unlocked.forEach(function (id) { unlockedSet[id] = true; });
          else if (val.unlocked && typeof val.unlocked === 'object') {
            Object.keys(val.unlocked).forEach(function (id) { if (val.unlocked[id]) unlockedSet[id] = true; });
          }
          if (val.counts && typeof val.counts === 'object') {
            Object.keys(val.counts).forEach(function (id) { if (val.counts[id] > 0) unlockedSet[id] = true; });
          }
        }
      }
    } catch (e) {}

    var totals = { all: artworks.length, SP: 0, SSR: 0, SR: 0, R: 0 };
    var owned = { all: 0, SP: 0, SSR: 0, SR: 0, R: 0 };
    artworks.forEach(function (a) {
      if (totals[a.rarity] !== undefined) totals[a.rarity]++;
      if (unlockedSet[a.id]) {
        owned.all++;
        if (owned[a.rarity] !== undefined) owned[a.rarity]++;
      }
    });

    var l2dUnlocked = safeParse(localStorage.getItem(L2D_KEY), []);
    if (!Array.isArray(l2dUnlocked)) l2dUnlocked = [];
    var pct = totals.all ? Math.round((owned.all / totals.all) * 100) : 0;

    return {
      totals: totals,
      owned: owned,
      pct: pct,
      missingSP: Math.max(0, totals.SP - owned.SP),
      hiddenOwned: l2dUnlocked.length,
      hiddenTotal: 3
    };
  }

  /* ---- 1. Web Audio 蓄光 / 爆闪 / 稀有度翻牌 / 成就音效 ---- */
  function getAudioCtx() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!window.__zezezeV11AC) window.__zezezeV11AC = new AC();
      if (window.__zezezeV11AC.state === 'suspended') window.__zezezeV11AC.resume().catch(function () {});
      return window.__zezezeV11AC;
    } catch (e) { return null; }
  }

  function playChargeSwell(rarity) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = rarity === 'SP' ? 'triangle' : 'sine';
      var startF = rarity === 'SP' ? 280 : (rarity === 'SSR' ? 240 : 200);
      var endF = rarity === 'SP' ? 880 : (rarity === 'SSR' ? 680 : 480);
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(endF, now + 0.58);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.08, now + 0.52);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.64);
    } catch (e) {}
  }

  function playFlashBurst(rarity) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var chord = rarity === 'SP'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : (rarity === 'SSR' ? [440, 554.37, 659.25, 880] : [392, 493.88, 587.33]);
      chord.forEach(function (freq, i) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = i >= 3 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.03);
        g.gain.setValueAtTime(0.001, now + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.075, now + i * 0.03 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.48);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now + i * 0.03); osc.stop(now + i * 0.03 + 0.5);
      });
    } catch (e) {}
    if (navigator.vibrate) {
      try { navigator.vibrate(rarity === 'SP' ? [30, 40, 60] : (rarity === 'SSR' ? [25, 30, 35] : 15)); } catch (e) {}
    }
  }

  function playFlipTone(rarity) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var notes = rarity === 'SP'
        ? [659.25, 880, 1174.66, 1567.98]
        : (rarity === 'SSR' ? [587.33, 739.99, 880] : (rarity === 'SR' ? [523.25, 659.25] : [440]));
      notes.forEach(function (f, i) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = rarity === 'SP' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.045);
        g.gain.setValueAtTime(0.001, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.065, now + i * 0.045 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.34);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now + i * 0.045); osc.stop(now + i * 0.045 + 0.36);
      });
    } catch (e) {}
  }

  /* ---- 2. 翻牌粒子爆发 ---- */
  function spawnFlipSparks(cardEl, rarity) {
    if (!cardEl) return;
    var rect = cardEl.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var count = rarity === 'SP' ? 18 : (rarity === 'SSR' ? 12 : (rarity === 'SR' ? 7 : 4));
    var palettes = {
      SP: ['#fde047', '#f472b6', '#38bdf8', '#c084fc', '#ffffff'],
      SSR: ['#fef08a', '#f59e0b', '#fbbf24', '#ffffff'],
      SR: ['#e9d5ff', '#c084fc', '#818cf8'],
      R: ['#bfdbfe', '#60a5fa']
    };
    var cols = palettes[rarity] || palettes.R;
    // Mount inside active top-layer dialog if open so sparks appear above modal!
    var host = document.querySelector('dialog[open]') || document.body;

    for (var i = 0; i < count; i++) {
      var sp = document.createElement('span');
      sp.className = 'v11-flip-spark';
      sp.style.left = cx + 'px';
      sp.style.top = cy + 'px';
      sp.style.background = cols[i % cols.length];
      sp.style.boxShadow = '0 0 10px ' + cols[i % cols.length];
      host.appendChild(sp);
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      var dist = (rarity === 'SP' ? 78 : 54) + Math.random() * 44;
      var dx = Math.cos(angle) * dist;
      var dy = Math.sin(angle) * dist;
      (function (node, x, y) {
        requestAnimationFrame(function () {
          node.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(0.2)';
          node.style.opacity = '0';
        });
        setTimeout(function () { node.remove(); }, 600);
      })(sp, dx, dy);
    }
  }

  /* ---- 3. 收集成就检查与提示 ---- */
  var MILESTONES = [
    { id: 'first_ssr', icon: '★', title: '星辉初见', desc: '首次收录 SSR 稀有画作', check: function (s) { return s.owned.SSR >= 1; } },
    { id: 'first_sp', icon: '✦', title: '星穹降临', desc: '首次抽中 SP 幻彩星穹卡！', check: function (s) { return s.owned.SP >= 1; } },
    { id: 'one_sp_left', icon: '🔥', title: '只差一步满星', desc: '距离集齐全部 SP 只剩最后 1 张！', check: function (s) { return s.totals.SP >= 2 && s.missingSP === 1; } },
    { id: 'all_sp', icon: '👑', title: '星穹全制霸', desc: '已集齐全部 SP 幻彩画作！', check: function (s) { return s.totals.SP > 0 && s.missingSP === 0; } },
    { id: 'first_hidden', icon: '✨', title: '隐藏觉醒者', desc: '成功唤醒首张隐藏动态卡面', check: function (s) { return s.hiddenOwned >= 1; } },
    { id: 'all_hidden', icon: '💫', title: '夜航动态收藏家', desc: '已集齐全部 3 张隐藏动态卡面！', check: function (s) { return s.hiddenOwned >= 3; } },
    { id: 'half_dex', icon: '📚', title: '夜航半程', desc: '图鉴完成率突破 50%', check: function (s) { return s.pct >= 50; } },
    { id: 'full_dex', icon: '🏆', title: '夜航全图鉴大师', desc: '全图鉴 100% 满收录达成！', check: function (s) { return s.totals.all > 0 && s.owned.all >= s.totals.all; } }
  ];

  var toastQueue = [];
  var toastBusy = false;

  function showAchToast(icon, title, desc) {
    toastQueue.push({ icon: icon, title: title, desc: desc });
    if (toastBusy) return;
    flushToast();
  }

  function flushToast() {
    if (!toastQueue.length) { toastBusy = false; return; }
    toastBusy = true;
    var item = toastQueue.shift();
    var host = document.querySelector('dialog[open]') || document.body;
    var el = document.createElement('div');
    el.className = 'v11-ach-toast';
    el.innerHTML =
      '<div class="v11-ach-icon">' + item.icon + '</div>' +
      '<div class="v11-ach-text"><strong>成就解锁 · ' + item.title + '</strong><span>' + item.desc + '</span></div>';
    host.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); flushToast(); }, 360);
    }, 2900);
  }

  function checkMilestones(silent) {
    var stats = getCollectionStats();
    var earned = safeParse(localStorage.getItem(ACH_KEY), []);
    if (!Array.isArray(earned)) earned = [];
    var changed = false;
    MILESTONES.forEach(function (m) {
      if (earned.indexOf(m.id) === -1 && m.check(stats)) {
        earned.push(m.id);
        changed = true;
        if (!silent) showAchToast(m.icon, m.title, m.desc);
      }
    });
    if (changed) {
      try { localStorage.setItem(ACH_KEY, JSON.stringify(earned)); } catch (e) {}
    }
    return { stats: stats, earnedCount: earned.length, totalAch: MILESTONES.length };
  }

  /* ---- 4. 收藏驱动力 HUD（图鉴页 + 抽卡弹窗实时同步） ---- */
  function renderChaseHUD() {
    var info = checkMilestones(true);
    var s = info.stats;

    // A. Gallery page HUD right above #dex-grid
    var dexGrid = document.getElementById('dex-grid');
    if (dexGrid) {
      var hud = document.getElementById('v11-chase-hud');
      if (!hud) {
        hud = document.createElement('div');
        hud.id = 'v11-chase-hud';
        hud.className = 'v11-chase-hud';
        dexGrid.parentNode.insertBefore(hud, dexGrid);
      }
      var nudgeText = s.missingSP === 0
        ? '👑 全部 SP 星穹已集齐'
        : (s.missingSP === 1 ? '🔥 仅差最后 1 张 SP 集齐星穹！去十连 →' : '✦ 还差 ' + s.missingSP + ' 张 SP 集齐星穹 · 去抽一发');
      hud.innerHTML =
        '<div class="v11-chase-top">' +
          '<div class="v11-chase-rate">图鉴完成率 <strong>' + s.pct + '%</strong>（' + s.owned.all + ' / ' + s.totals.all + '）</div>' +
          '<button type="button" class="v11-sp-nudge' + (s.missingSP === 0 ? ' done' : '') + '" id="v11-nudge-btn">' + nudgeText + '</button>' +
        '</div>' +
        '<div class="v11-chase-bar"><div class="v11-chase-fill" style="width:' + s.pct + '%"></div></div>' +
        '<div class="v11-chase-pills">' +
          '<span class="v11-stat-pill sp">✦ SP ' + s.owned.SP + '/' + s.totals.SP + '</span>' +
          '<span class="v11-stat-pill ssr">★ SSR ' + s.owned.SSR + '/' + s.totals.SSR + '</span>' +
          '<span class="v11-stat-pill">◆ SR ' + s.owned.SR + '/' + s.totals.SR + '</span>' +
          '<span class="v11-stat-pill hid" id="v11-hud-hidden">✨ 隐藏动态 ' + s.hiddenOwned + '/' + s.hiddenTotal + '</span>' +
          '<span class="v11-stat-pill">🏆 收集成就 ' + info.earnedCount + '/' + info.totalAch + '</span>' +
        '</div>';

      var nudgeBtn = hud.querySelector('#v11-nudge-btn');
      if (nudgeBtn && s.missingSP > 0) {
        nudgeBtn.addEventListener('click', function () {
          var w10 = document.getElementById('dex-wish-10') || document.getElementById('wish-10');
          if (w10) w10.click();
        });
      }
      var hidPill = hud.querySelector('#v11-hud-hidden');
      if (hidPill) {
        hidPill.addEventListener('click', function () {
          if (window.ZEZEZE_L2D && window.ZEZEZE_L2D.open) window.ZEZEZE_L2D.open();
        });
      }
    }

    // B. Wish modal inline chase strip
    var wishHeader = document.querySelector('#wish-modal .wish-header');
    if (wishHeader) {
      var bar = document.getElementById('v11-wish-chase');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'v11-wish-chase';
        bar.className = 'v11-wish-chase';
        wishHeader.appendChild(bar);
        var hint = document.createElement('div');
        hint.className = 'v11-swipe-hint';
        hint.textContent = '👆 手机端支持手指划过卡面连翻';
        wishHeader.appendChild(hint);
      }
      var spTxt = s.missingSP === 0 ? 'SP 已全集齐' : (s.missingSP === 1 ? '仅差最后 1 张 SP！' : '还差 ' + s.missingSP + ' 张 SP');
      bar.innerHTML =
        '<span>图鉴完成率 <em>' + s.pct + '%</em></span>' +
        '<span>·</span>' +
        '<span><em>' + spTxt + '</em></span>' +
        '<span>·</span>' +
        '<span>隐藏动态 <em>' + s.hiddenOwned + '/' + s.hiddenTotal + '</em></span>';
    }
  }

  /* ---- 5. 移动端触摸交互：触摸 3D 倾斜 + 十连滑动连翻 ---- */
  function setupMobileTouchInteractions() {
    var activeCard = null;
    var swipingGrid = false;

    document.addEventListener('touchstart', function (e) {
      var t = e.touches && e.touches[0];
      if (!t) return;
      var wishGrid = e.target.closest && e.target.closest('#wish-grid');
      if (wishGrid) {
        swipingGrid = true;
      }
      var card = e.target.closest && e.target.closest('.pedestal-card, .dex-card-wrap:not(.locked), .holo-card');
      if (card) {
        activeCard = card;
        card.classList.add('v11-touch-tilting');
        applyTouchTilt(card, t.clientX, t.clientY);
      }
    }, { passive: true });

    document.addEventListener('touchmove', function (e) {
      var t = e.touches && e.touches[0];
      if (!t) return;
      if (activeCard) {
        applyTouchTilt(activeCard, t.clientX, t.clientY);
      }
      // 手机端十连网格：手指划过未翻开的卡牌自动连翻！
      if (swipingGrid) {
        var el = document.elementFromPoint(t.clientX, t.clientY);
        var pullCard = el && el.closest && el.closest('#wish-grid .pull-card');
        if (pullCard && !pullCard.classList.contains('flipped')) {
          pullCard.classList.add('flipped');
          window.dispatchEvent(new CustomEvent('zezeze:cardflip', {
            detail: { el: pullCard, id: pullCard.dataset.id, rarity: pullCard.dataset.rarity, isNew: pullCard.dataset.new === '1' }
          }));
        }
      }
    }, { passive: true });

    function clearTouch() {
      if (activeCard) {
        activeCard.classList.remove('v11-touch-tilting');
        activeCard.style.removeProperty('--v11-rx');
        activeCard.style.removeProperty('--v11-ry');
        activeCard = null;
      }
      swipingGrid = false;
    }
    document.addEventListener('touchend', clearTouch, { passive: true });
    document.addEventListener('touchcancel', clearTouch, { passive: true });
  }

  function applyTouchTilt(card, cx, cy) {
    var r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var px = Math.max(0, Math.min(1, (cx - r.left) / r.width));
    var py = Math.max(0, Math.min(1, (cy - r.top) / r.height));
    var ry = ((px - 0.5) * 16).toFixed(2) + 'deg';
    var rx = ((0.5 - py) * 14).toFixed(2) + 'deg';
    card.style.setProperty('--v11-rx', rx);
    card.style.setProperty('--v11-ry', ry);
  }

  /* ---- 6. 绑定事件监听与初始化 ---- */
  window.addEventListener('zezeze:pull', function () {
    setTimeout(function () {
      renderChaseHUD();
      checkMilestones(false);
    }, 180);
  });

  window.addEventListener('zezeze:cardflip', function (ev) {
    var d = ev.detail || {};
    if (!d.batch) playFlipTone(d.rarity || 'R');
    spawnFlipSparks(d.el, d.rarity || 'R');
    if (navigator.vibrate && !d.batch) {
      try { navigator.vibrate(d.rarity === 'SP' ? [18, 22, 32] : (d.rarity === 'SSR' ? 18 : 8)); } catch (e) {}
    }
    setTimeout(renderChaseHUD, 260);
  });

  function boot() {
    setupMobileTouchInteractions();
    renderChaseHUD();
    setTimeout(renderChaseHUD, 800);
    window.ZEZEZE_V11 = {
      playCharge: playChargeSwell,
      playFlash: playFlashBurst,
      refreshHUD: renderChaseHUD,
      getStats: getCollectionStats
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();


/* -------- Module: v12-suite.js -------- */
/* ==========================================================================
   zezeze · 夜航祈愿画廊 v12.0 — 全套体验增强套件 (assets/v12-suite.js)
   覆盖：伪金变彩(#1)、星尘定向兑换(#3)、抽卡手账与称号(#4)、色卡提取与纯净赏画(#5)、
         细节放大镜(#6)、锁屏壁纸导出(#7)、存档口令同步(#8)、天色氛围(#9)、
         隐藏彩蛋(#10)、随笔轻互动与进度目录(#11/#20)、夜航音景混音器(#13)、
         卡背皮肤(#14)、手机陀螺仪与摇一摇(#15)、局部猜画(#16)、实体卡导出(#17)、
         画风二选一PK(#18)、画布衬色(#19)、随机漫游(#21)、键盘快捷键(#24)
   ========================================================================== */
(function () {
  'use strict';

  var ROOT = (document.body && document.body.dataset && document.body.dataset.root) || '';
  var GAL_BASE = ROOT + 'assets/media/gallery/';
  var STORE_KEY = 'zezeze_v12_state';
  var SHOWCASE_KEY = 'zezeze_showcase_v1';

  function safeParse(raw, fb) {
    try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }

  function loadV12() {
    var d = safeParse(localStorage.getItem(STORE_KEY), {});
    if (typeof d !== 'object' || !d) d = {};
    if (typeof d.dust !== 'number') d.dust = 0;
    if (!Array.isArray(d.logs)) d.logs = [];
    if (!d.cardback) d.cardback = 'cosmos';
    if (!d.skyMode) d.skyMode = 'auto';
    if (typeof d.quizStreak !== 'number') d.quizStreak = 0;
    if (typeof d.totalPulls !== 'number') d.totalPulls = 0;
    return d;
  }

  function saveV12(d) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) {}
  }

  function toast(msg) {
    var host = document.querySelector('dialog[open]') || document.body;
    var t = document.createElement('div');
    t.className = 'l2d-toast';
    t.style.zIndex = '26000';
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 15);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 320);
    }, 3000);
  }

  function getArtworks() {
    return (window.ZEZEZE_DATA && Array.isArray(window.ZEZEZE_DATA.artworks)) ? window.ZEZEZE_DATA.artworks : [];
  }

  function getGachaStorageKey() {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('zezeze') !== -1) {
        var v = safeParse(localStorage.getItem(k), null);
        if (v && typeof v === 'object' && (v.unlocked || v.counts)) return k;
      }
    }
    return 'zezeze_gacha_state_v1';
  }

  function getUnlockedMap() {
    var k = getGachaStorageKey();
    var v = safeParse(localStorage.getItem(k), {});
    var map = {};
    if (v && Array.isArray(v.unlocked)) v.unlocked.forEach(function (id) { map[id] = true; });
    else if (v && v.unlocked && typeof v.unlocked === 'object') {
      Object.keys(v.unlocked).forEach(function (id) { if (v.unlocked[id]) map[id] = true; });
    }
    if (v && v.counts && typeof v.counts === 'object') {
      Object.keys(v.counts).forEach(function (id) { if (v.counts[id] > 0) map[id] = true; });
    }
    return map;
  }

  function unlockArtworkById(id) {
    if (window.ZEZEZE_CORE && window.ZEZEZE_CORE.unlockCard) {
      window.ZEZEZE_CORE.unlockCard(id);
    } else {
      var k = 'zezeze_gacha_state_v1';
      var v = safeParse(localStorage.getItem(k), { unlocked: [], counts: {}, pulls: 0, pity: 0 });
      if (!Array.isArray(v.unlocked)) v.unlocked = [];
      if (v.unlocked.indexOf(id) === -1) v.unlocked.push(id);
      if (!v.counts || typeof v.counts !== 'object') v.counts = {};
      v.counts[id] = (v.counts[id] || 0) + 1;
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
    }
    var cardEl = document.querySelector('.dex-card-wrap[data-id="' + id + '"]');
    if (cardEl) cardEl.classList.remove('locked');
    if (window.ZEZEZE_V11 && window.ZEZEZE_V11.refreshHUD) window.ZEZEZE_V11.refreshHUD();
  }

  /* ========================================================================
     #9 随时间微调的天色氛围 + #14 卡背皮肤初始化
     ======================================================================== */
  function applySkyTheme(mode) {
    var actual = mode;
    if (!actual || actual === 'auto') {
      var hr = new Date().getHours();
      actual = (hr >= 6 && hr < 16) ? 'dawn' : (hr >= 16 && hr < 20 ? 'dusk' : 'night');
    }
    document.documentElement.setAttribute('data-sky', actual);
  }

  function applyCardback(skin) {
    document.documentElement.setAttribute('data-cardback', skin || 'cosmos');
  }

  /* ========================================================================
     #1 「伪金变彩」改命反转 + #3 重复卡化星尘 + #4 抽卡手账记录
     ======================================================================== */
  function playCrackSound() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = window.__zezezeV11AC || new AC();
      var now = ctx.currentTime;
      [330, 493.88, 659.25, 987.77, 1318.5, 1760].forEach(function (f, i) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = i >= 3 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.055);
        g.gain.setValueAtTime(0.001, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.07, now + i * 0.055 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.42);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.45);
      });
    } catch (e) {}
  }

  window.addEventListener('zezeze:pull', function (ev) {
    var d = ev.detail || {};
    var results = d.results || [];
    var st = loadV12();
    st.totalPulls += results.length;

    var dustGain = 0;
    var dustMap = { R: 10, SR: 25, SSR: 60, SP: 120 };
    var nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    results.forEach(function (r) {
      if (!r || !r.card) return;
      if (!r.isNew) dustGain += (dustMap[r.card.rarity] || 10);
      if (r.card.rarity === 'SP' || r.card.rarity === 'SSR') {
        st.logs.unshift('[' + nowStr + '] 第 ' + st.totalPulls + ' 抽获得 [' + r.card.rarity + '] ' + r.card.title);
      }
    });
    st.logs = st.logs.slice(0, 30);
    if (dustGain > 0) {
      st.dust += dustGain;
      setTimeout(function () { toast('✨ 重复卡化作 +' + dustGain + ' 星尘（当前 ' + st.dust + '）'); }, 1250);
    }
    saveV12(st);

    // #1 伪金变彩：给抽到的 SP 卡面加上「翻开前裂纹升格」小反转
    setTimeout(function () {
      var spCards = document.querySelectorAll('#wish-grid .pull-card[data-rarity="SP"]');
      spCards.forEach(function (card) {
        if (card.dataset.v12CrackBound) return;
        card.dataset.v12CrackBound = '1';
        var backLabel = card.querySelector('.pull-back span');
        if (backLabel && Math.random() < 0.65) {
          backLabel.textContent = 'SSR?';
          card.addEventListener('click', function (e) {
            if (card.classList.contains('flipped') || card.classList.contains('v12-upgrading')) return;
            e.stopImmediatePropagation();
            card.classList.add('v12-upgrading');
            var bolt = document.createElement('div');
            bolt.className = 'v12-crack-bolt';
            card.querySelector('.pull-back').appendChild(bolt);
            playCrackSound();
            toast('⚡ 伪金变彩！卡背星轨裂开，升格为 SP 星穹！');
            setTimeout(function () {
              bolt.remove();
              card.classList.remove('v12-upgrading');
              if (backLabel) backLabel.textContent = 'SP';
              card.classList.add('flipped');
              window.dispatchEvent(new CustomEvent('zezeze:cardflip', {
                detail: { el: card, id: card.dataset.id, rarity: 'SP', isNew: card.dataset.new === '1' }
              }));
            }, 480);
          }, true);
        }
      });
    }, 80);
  });

  window.addEventListener('zezeze:l2d-unlock', function (ev) {
    var st = loadV12();
    var nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    st.logs.unshift('[' + nowStr + '] ✨ 唤醒隐藏动态卡面：' + (ev.detail && ev.detail.id));
    st.logs = st.logs.slice(0, 30);
    saveV12(st);
  });

  function getPlayerTitle(st) {
    var stats = window.ZEZEZE_V11 && window.ZEZEZE_V11.getStats ? window.ZEZEZE_V11.getStats() : null;
    if (stats && stats.pct >= 100) return '👑 夜航全图鉴大师';
    if (stats && stats.hiddenOwned >= 3) return '💫 隐藏动态全觉醒者';
    if (stats && stats.owned.SP >= 3) return '✦ 星穹幻彩欧皇';
    if (st.totalPulls >= 60) return '⚡ 十连永动机';
    if (stats && stats.owned.SP >= 1) return '✨ 星轨眷顾者';
    if (stats && stats.owned.SSR >= 2) return '★ 鎏金捕手';
    return '🌙 初入夜航旅人';
  }

  /* ========================================================================
     #5 色卡提取 & 纯净模式 + #6 细节放大镜 + #7 锁屏壁纸 + #17 实体卡 + #19 衬色
     ======================================================================== */
  var lbEnhanced = false;
  var loupeActive = false;

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) {
      var h = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return h.length === 1 ? '0' + h : h;
    }).join('').toUpperCase();
  }

  function extractPalette(imgEl, container) {
    if (!imgEl || !container) return;
    container.innerHTML = '';
    try {
      var c = document.createElement('canvas');
      c.width = 40; c.height = 40;
      var ctx = c.getContext('2d');
      ctx.drawImage(imgEl, 0, 0, 40, 40);
      var data = ctx.getImageData(0, 0, 40, 40).data;
      var buckets = {};
      for (var i = 0; i < data.length; i += 16) {
        var r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 180) continue;
        var key = (r >> 5) + ',' + (g >> 5) + ',' + (b >> 5);
        if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, n: 0 };
        buckets[key].r += r; buckets[key].g += g; buckets[key].b += b; buckets[key].n++;
      }
      var top = Object.keys(buckets).map(function (k) {
        var bk = buckets[k];
        return { r: bk.r / bk.n, g: bk.g / bk.n, b: bk.b / bk.n, n: bk.n };
      }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);

      top.forEach(function (col) {
        var hex = rgbToHex(col.r, col.g, col.b);
        var sw = document.createElement('button');
        sw.type = 'button';
        sw.className = 'v12-swatch';
        sw.style.background = hex;
        sw.title = '点击复制色号 ' + hex;
        sw.addEventListener('click', function (e) {
          e.stopPropagation();
          if (navigator.clipboard) navigator.clipboard.writeText(hex).catch(function () {});
          toast('🎨 已复制色号：' + hex);
        });
        container.appendChild(sw);
      });
    } catch (e) {}
  }

  function findArtworkByImgSrc(src) {
    var arts = getArtworks();
    for (var i = 0; i < arts.length; i++) {
      if (src.indexOf(arts[i].file) !== -1 || src.indexOf(arts[i].id) !== -1) return arts[i];
    }
    return arts[0] || { id: 'art', title: '夜航画作', rarity: 'SSR', note: '' };
  }

  function exportPhoneWallpaper(imgEl) {
    if (!imgEl || !imgEl.naturalWidth) return;
    try {
      var W = 1080, H = 2340;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#070a18';
      ctx.fillRect(0, 0, W, H);
      // Soft ambient blurred backdrop
      ctx.save();
      ctx.filter = 'blur(48px) brightness(0.45)';
      var sBg = Math.max(W / imgEl.naturalWidth, H / imgEl.naturalHeight);
      var bw = imgEl.naturalWidth * sBg, bh = imgEl.naturalHeight * sBg;
      ctx.drawImage(imgEl, (W - bw) / 2, (H - bh) / 2, bw, bh);
      ctx.restore();
      // Crisp centered artwork
      var pad = 64;
      var scale = Math.min((W - pad * 2) / imgEl.naturalWidth, (H - 520) / imgEl.naturalHeight);
      var dw = imgEl.naturalWidth * scale, dh = imgEl.naturalHeight * scale;
      var dx = (W - dw) / 2, dy = (H - dh) / 2 + 60;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 45;
      ctx.drawImage(imgEl, dx, dy, dw, dh);
      ctx.restore();
      // Minimal top star-orbit date watermark
      var today = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
      ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
      ctx.font = '600 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦  ' + today + '  ·  zezeze', W / 2, 175);

      var a = document.createElement('a');
      a.download = 'zezeze-wallpaper-' + findArtworkByImgSrc(imgEl.src).id + '.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      toast('📱 已导出 9:19.5 手机锁屏壁纸！');
    } catch (e) { toast('导出失败，请稍后重试'); }
  }

  function exportCollectorCard(imgEl) {
    if (!imgEl || !imgEl.naturalWidth) return;
    try {
      var art = findArtworkByImgSrc(imgEl.src);
      var arts = getArtworks();
      var idx = arts.indexOf(art) + 1;
      var W = 900, H = 1320;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      var grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0d132b');
      grad.addColorStop(1, '#1a1138');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Rarity border
      var borderCol = art.rarity === 'SP' ? '#f472b6' : (art.rarity === 'SSR' ? '#f59e0b' : (art.rarity === 'SR' ? '#c084fc' : '#60a5fa'));
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 14;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      // Artwork frame
      var fx = 66, fy = 95, fw = W - 132, fh = 840;
      var sc = Math.max(fw / imgEl.naturalWidth, fh / imgEl.naturalHeight);
      var sw = imgEl.naturalWidth * sc, sh = imgEl.naturalHeight * sc;
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx, fy, fw, fh);
      ctx.clip();
      ctx.drawImage(imgEl, fx + (fw - sw) / 2, fy + (fh - sh) / 2, sw, sh);
      ctx.restore();

      // Header & footer metadata
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('✦ ' + art.rarity + '  ·  NO.' + String(idx || 1).padStart(2, '0') + '/' + (arts.length || 44), 66, 74);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(art.title || '夜航画作', 66, 1005);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '24px sans-serif';
      var note = (art.note || art.desc || '夜航祈愿画廊典藏卡面').slice(0, 38);
      ctx.fillText(note, 66, 1058);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '22px sans-serif';
      ctx.fillText('zezeze · 夜航祈愿画廊   ·   ' + new Date().toISOString().slice(0, 10), 66, 1245);

      var a = document.createElement('a');
      a.download = 'zezeze-card-' + art.id + '.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      toast('🃏 已导出收藏实体纪念卡！');
    } catch (e) { toast('导出失败，请稍后重试'); }
  }

  function enhanceLightbox(lb) {
    if (!lb || lbEnhanced) return;
    lbEnhanced = true;

    var bar = document.createElement('div');
    bar.className = 'v12-lb-bar';
    bar.innerHTML =
      '<div class="v12-palette" id="v12-lb-palette" title="主色调色卡（点击复制）"></div>' +
      '<button type="button" class="v12-lb-btn" id="v12-loupe-btn">🔍 放大镜</button>' +
      '<button type="button" class="v12-lb-btn" id="v12-bg-btn">🎨 衬色</button>' +
      '<button type="button" class="v12-lb-btn" id="v12-pure-btn">🖼️ 纯净(F)</button>' +
      '<button type="button" class="v12-lb-btn" id="v12-wp-btn">📱 锁屏壁纸</button>' +
      '<button type="button" class="v12-lb-btn" id="v12-card-btn">🃏 实体卡</button>';
    var anchor = lb.querySelector('.lb-caption') || lb;
    anchor.appendChild(bar);

    var pureExit = document.createElement('button');
    pureExit.type = 'button';
    pureExit.className = 'v12-pure-exit';
    pureExit.textContent = '退出纯净模式 (F / Esc)';
    pureExit.addEventListener('click', function () { lb.classList.remove('v12-pure'); });
    lb.appendChild(pureExit);

    var loupe = document.createElement('div');
    loupe.className = 'v12-loupe';
    lb.appendChild(loupe);

    var bgModes = ['dark', 'gallery-light', 'ambient-blur'];
    var bgIdx = 0;

    bar.querySelector('#v12-bg-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      bgIdx = (bgIdx + 1) % bgModes.length;
      lb.setAttribute('data-canvas-bg', bgModes[bgIdx]);
      var img = lb.querySelector('#lightbox-img');
      if (img) lb.style.setProperty('--v12-lb-bg', 'url("' + img.src + '")');
      var labels = { dark: '深空黑', 'gallery-light': '美术馆暖白', 'ambient-blur': '原图氛围底' };
      toast('🎨 画布衬色：' + labels[bgModes[bgIdx]]);
    });

    bar.querySelector('#v12-pure-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      lb.classList.toggle('v12-pure');
    });

    bar.querySelector('#v12-loupe-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      loupeActive = !loupeActive;
      e.currentTarget.classList.toggle('active', loupeActive);
      if (!loupeActive) loupe.style.display = 'none';
      toast(loupeActive ? '🔍 放大镜已开启：按住/移动画面查看 2.5 倍细节' : '已关闭放大镜');
    });

    bar.querySelector('#v12-wp-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      exportPhoneWallpaper(lb.querySelector('#lightbox-img'));
    });

    bar.querySelector('#v12-card-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      exportCollectorCard(lb.querySelector('#lightbox-img'));
    });

    function moveLoupe(clientX, clientY) {
      var img = lb.querySelector('#lightbox-img');
      if (!img || !loupeActive) return;
      var r = img.getBoundingClientRect();
      if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) {
        loupe.style.display = 'none';
        return;
      }
      var px = (clientX - r.left) / r.width;
      var py = (clientY - r.top) / r.height;
      var zoom = 2.5;
      loupe.style.display = 'block';
      loupe.style.left = (clientX - 78) + 'px';
      loupe.style.top = (clientY - 78) + 'px';
      loupe.style.backgroundImage = 'url("' + img.src + '")';
      loupe.style.backgroundSize = (r.width * zoom) + 'px ' + (r.height * zoom) + 'px';
      loupe.style.backgroundPosition = (-(px * r.width * zoom - 78)) + 'px ' + (-(py * r.height * zoom - 78)) + 'px';
    }

    lb.addEventListener('mousemove', function (e) { if (loupeActive) moveLoupe(e.clientX, e.clientY); });
    lb.addEventListener('touchmove', function (e) {
      if (loupeActive && e.touches && e.touches[0]) moveLoupe(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    lb.addEventListener('touchend', function () { loupe.style.display = 'none'; }, { passive: true });

    function refreshPalette() {
      var img = lb.querySelector('#lightbox-img');
      if (!img) return;
      lb.style.setProperty('--v12-lb-bg', 'url("' + img.src + '")');
      var palEl = bar.querySelector('#v12-lb-palette');
      if (img.complete && img.naturalWidth) extractPalette(img, palEl);
      else img.addEventListener('load', function () { extractPalette(img, palEl); }, { once: true });
    }
    refreshPalette();
    new MutationObserver(refreshPalette).observe(lb, { attributes: true, subtree: true, attributeFilter: ['src', 'open'] });
  }

  /* ========================================================================
     #10 隐藏彩蛋（连点 Z 徽标 5 次流星雨 + 展柜双卡羁绊评语）
     ======================================================================== */
  function triggerMeteorShower() {
    var layer = document.createElement('div');
    layer.className = 'v12-meteor-layer';
    for (var i = 0; i < 24; i++) {
      var m = document.createElement('span');
      m.className = 'v12-meteor';
      m.style.left = (25 + Math.random() * 85) + 'vw';
      m.style.top = (-10 + Math.random() * 50) + 'vh';
      m.style.animationDelay = (Math.random() * 0.9).toFixed(2) + 's';
      layer.appendChild(m);
    }
    document.body.appendChild(layer);
    playCrackSound();
    toast('🌠 你发现了隐藏流星雨！许个愿吧～');
    setTimeout(function () { layer.remove(); }, 2600);
  }

  function setupHiddenEasterEggs() {
    var clicks = 0, timer = null;
    var brand = document.querySelector('.brand, .site-brand, header a');
    if (brand) {
      brand.addEventListener('click', function (e) {
        clicks++;
        clearTimeout(timer);
        timer = setTimeout(function () { clicks = 0; }, 1600);
        if (clicks >= 5) {
          e.preventDefault();
          clicks = 0;
          triggerMeteorShower();
        }
      });
    }
    checkPedestalSynergy();
    window.addEventListener('zezeze:pedestal-change', checkPedestalSynergy);
  }

  function checkPedestalSynergy() {
    var grid = document.getElementById('pedestal-grid');
    if (!grid) return;
    var ids = safeParse(localStorage.getItem(SHOWCASE_KEY), []);
    if (!Array.isArray(ids)) return;
    var pairs = [
      { a: 'xiangsu-monv', b: 'baifa-xizhuang', text: '✦ 隐藏双卡羁绊 ·「冷热反差」：蓝火炎剑的像素魔女遇上高冷白发西装，夜航气场直接拉满！' },
      { a: 'shouhui-shuishou', b: 'xiangsu-monv', text: '✦ 隐藏双卡羁绊 ·「元气与魔导」：放学路上的踢腿水手服撞上复古 16-bit 魔女，画风碰撞意外合拍！' },
      { a: 'yao-long', b: 'zhonghua-shenhua', text: '✦ 隐藏双卡羁绊 ·「东方史诗」：曜龙腾云配中华神话长卷，整座展柜都有了史诗感！' }
    ];
    var matched = null;
    pairs.forEach(function (p) {
      if (ids.indexOf(p.a) !== -1 && ids.indexOf(p.b) !== -1) matched = p.text;
    });
    var old = document.getElementById('v12-synergy-ribbon');
    if (!matched) { if (old) old.remove(); return; }
    if (!old) {
      old = document.createElement('div');
      old.id = 'v12-synergy-ribbon';
      old.className = 'v12-synergy-ribbon';
      grid.parentNode.insertBefore(old, grid.nextSibling);
    }
    old.textContent = matched;
  }

  /* ========================================================================
     #11 AI 圈随笔轻互动 + #20 星轨阅读进度条 & 悬浮目录
     ======================================================================== */
  function setupAiEssayEnhancements() {
    if (location.pathname.indexOf('ai-circle') === -1 && !document.querySelector('.char')) return;

    // #20 Reading progress bar
    var prog = document.createElement('div');
    prog.className = 'v12-read-progress';
    document.body.appendChild(prog);

    var rewardClaimed = false;
    var rewardKey = 'zezeze_essay_bonus_' + new Date().toISOString().slice(0, 10);

    window.addEventListener('scroll', function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      prog.style.width = pct.toFixed(1) + '%';
      if (pct > 92 && !rewardClaimed) {
        rewardClaimed = true;
        mountEssayBottomBonus(rewardKey);
      }
    }, { passive: true });

    // #20 Floating collapsible TOC
    var headings = Array.prototype.slice.call(document.querySelectorAll('main h2, article h2'));
    if (headings.length >= 2) {
      var wrap = document.createElement('div');
      wrap.className = 'v12-toc-wrap';
      var links = headings.map(function (h, i) {
        if (!h.id) h.id = 'sec-' + i;
        return '<a href="#' + h.id + '">' + h.textContent + '</a>';
      }).join('');
      wrap.innerHTML =
        '<button type="button" class="v12-toc-toggle">📑 章节目录</button>' +
        '<div class="v12-toc-panel">' + links + '</div>';
      document.body.appendChild(wrap);
      wrap.querySelector('.v12-toc-toggle').addEventListener('click', function () {
        wrap.classList.toggle('open');
      });
    }

    // #11 AI 娘头像点击吐槽气泡
    var quips = {
      gpt: '“先别急着吐槽我长篇大论，你上周不还让我帮你写周报来着？”',
      claude: '“这行代码我能写得更优雅——前提是你别催我改需求。”',
      gemini: '“把整本资料直接丢进来吧，我上下文大着呢，顺便还能帮你画画～”',
      deepseek: '“深度思考中……嗯，这波性价比我依然站在前排。”',
      grok: '“刚才网上又出新瓜了！要听实时的吗？”',
      kimi: '“十万字长文一口闷，顺便帮你划重点。”',
      qwen: '“开源权重已放好，本地跑起来也是好汉一条。”',
      doubao: '“随时在线陪聊！语音文字都行，别客气～”',
      glm: '“熬夜写代码辛苦啦，记得喝口水再继续。”'
    };
    document.querySelectorAll('.char').forEach(function (el) {
      el.addEventListener('click', function () {
        var img = el.querySelector('img');
        var src = (img && img.getAttribute('src')) || '';
        var msg = '“欢迎来逛夜航小站～”';
        Object.keys(quips).forEach(function (k) { if (src.indexOf(k) !== -1) msg = quips[k]; });
        var old = el.querySelector('.v12-ai-quip');
        if (old) old.remove();
        var b = document.createElement('div');
        b.className = 'v12-ai-quip';
        b.textContent = msg;
        el.appendChild(b);
        setTimeout(function () { b.remove(); }, 3200);
      });
    });
  }

  function mountEssayBottomBonus(rewardKey) {
    if (document.getElementById('v12-essay-reward')) return;
    var main = document.querySelector('main, article') || document.body;
    var box = document.createElement('div');
    box.id = 'v12-essay-reward';
    box.className = 'v12-essay-reward';
    var claimed = localStorage.getItem(rewardKey) === '1';
    box.innerHTML =
      '<div>✨ 竟然一路划到底读完了整篇随笔！</div>' +
      '<button type="button" id="v12-claim-essay">' + (claimed ? '今日读完星尘已领取 · 回画廊逛逛 →' : '🎁 领取今日读完彩蛋 (+80 星尘)') + '</button>';
    main.appendChild(box);
    box.querySelector('#v12-claim-essay').addEventListener('click', function () {
      if (localStorage.getItem(rewardKey) !== '1') {
        localStorage.setItem(rewardKey, '1');
        var st = loadV12();
        st.dust += 80;
        saveV12(st);
        toast('✨ 获得随笔读完彩蛋 +80 星尘！可去画廊兑换心仪画作');
        this.textContent = '今日读完星尘已领取 · 回画廊逛逛 →';
      } else {
        location.href = '../index.html';
      }
    });
  }

  /* ========================================================================
     #13 纯 Web Audio 夜航音景混音器（雨声 / 风铃 / 和弦）
     ======================================================================== */
  var ambient = { ctx: null, rainGain: null, padGain: null, chimeTimer: null, rainOn: false, padOn: false, chimeOn: false };

  function ensureAmbientCtx() {
    if (ambient.ctx) {
      if (ambient.ctx.state === 'suspended') ambient.ctx.resume().catch(function () {});
      return ambient.ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ambient.ctx = new AC();
    return ambient.ctx;
  }

  function toggleRain() {
    var ctx = ensureAmbientCtx();
    if (!ctx) return;
    if (ambient.rainOn) {
      if (ambient.rainGain) ambient.rainGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
      ambient.rainOn = false;
      return;
    }
    if (!ambient.rainGain) {
      var bufSize = ctx.sampleRate * 2;
      var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      var out = buf.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < bufSize; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        out[i] = (b0 + b1 + b2) * 0.45;
      }
      var src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      var filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 900;
      ambient.rainGain = ctx.createGain();
      ambient.rainGain.gain.value = 0.0001;
      src.connect(filt); filt.connect(ambient.rainGain); ambient.rainGain.connect(ctx.destination);
      src.start();
    }
    ambient.rainGain.gain.setTargetAtTime(0.14, ctx.currentTime, 0.35);
    ambient.rainOn = true;
  }

  function togglePad() {
    var ctx = ensureAmbientCtx();
    if (!ctx) return;
    if (ambient.padOn) {
      if (ambient.padGain) ambient.padGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      ambient.padOn = false;
      return;
    }
    if (!ambient.padGain) {
      ambient.padGain = ctx.createGain();
      ambient.padGain.gain.value = 0.0001;
      ambient.padGain.connect(ctx.destination);
      [130.81, 196.0, 246.94, 293.66].forEach(function (f) {
        var osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        osc.connect(ambient.padGain);
        osc.start();
      });
    }
    ambient.padGain.gain.setTargetAtTime(0.025, ctx.currentTime, 0.5);
    ambient.padOn = true;
  }

  function toggleChime() {
    var ctx = ensureAmbientCtx();
    if (!ctx) return;
    if (ambient.chimeOn) {
      clearInterval(ambient.chimeTimer);
      ambient.chimeOn = false;
      return;
    }
    ambient.chimeOn = true;
    var scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    function ring() {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(scale[Math.floor(Math.random() * scale.length)], now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.045, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 1.85);
    }
    ring();
    ambient.chimeTimer = setInterval(ring, 2800);
  }

  /* ========================================================================
     #15 手机陀螺仪流光 & 摇一摇单抽
     ======================================================================== */
  var gyroOn = false;
  var shakeOn = false;
  var lastShake = 0;

  function enableGyro() {
    function bind() {
      if (gyroOn) return;
      gyroOn = true;
      window.__ZEZEZE_GYRO_OWNER = 'v12';
      window.addEventListener('deviceorientation', function (e) {
        if (e.gamma == null || e.beta == null) return;
        var ry = Math.max(-14, Math.min(14, e.gamma * 0.45)).toFixed(1) + 'deg';
        var rx = Math.max(-12, Math.min(12, (e.beta - 45) * 0.35)).toFixed(1) + 'deg';
        document.querySelectorAll('.pedestal-card, .dex-card-wrap[data-rarity="SP"]').forEach(function (c) {
          c.style.setProperty('--v11-rx', rx);
          c.style.setProperty('--v11-ry', ry);
        });
      });
      toast('📱 陀螺仪光影已开启，倾斜手机看看卡片反光');
    }
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') bind(); }).catch(function () {});
    } else {
      bind();
    }
  }

  function toggleShakePull() {
    if (shakeOn) { shakeOn = false; toast('已关闭摇一摇单抽'); return; }
    shakeOn = true;
    window.addEventListener('devicemotion', function (e) {
      if (!shakeOn || !e.accelerationIncludingGravity) return;
      var a = e.accelerationIncludingGravity;
      var mag = Math.sqrt((a.x || 0) * (a.x || 0) + (a.y || 0) * (a.y || 0) + (a.z || 0) * (a.z || 0));
      if (mag > 24 && Date.now() - lastShake > 3500) {
        lastShake = Date.now();
        var w1 = document.getElementById('wish-1') || document.getElementById('dex-wish-10');
        if (w1) w1.click();
      }
    });
    toast('📳 摇一摇单抽已开启！晃动手机试试');
  }

  /* ========================================================================
     统一「夜航游艺 & 工具箱」Hub（#3 星尘兑换 / #4 手账 / #8 存档口令 / #9 天色 /
     #13 音景 / #14 卡背 / #15 陀螺仪 / #16 局部猜画 / #18 画风二选一 PK）
     ======================================================================== */
  var currentHubTab = 'dust';
  var pkQueue = [], pkWinners = [], pkRound = 0;

  function openHub(tab) {
    if (tab) currentHubTab = tab;
    var dlg = document.getElementById('v12-hub-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'v12-hub-dialog';
      dlg.className = 'v12-hub-dialog';
      dlg.innerHTML =
        '<div class="v12-hub-card">' +
          '<div class="v12-hub-head">' +
            '<h3>✦ 夜航游艺 & 工具箱</h3>' +
            '<button type="button" class="l2d-close-btn" id="v12-hub-close">✕</button>' +
          '</div>' +
          '<div class="v12-hub-tabs" id="v12-hub-tabs">' +
            '<button type="button" class="v12-hub-tab" data-tab="dust">✨ 星尘兑换</button>' +
            '<button type="button" class="v12-hub-tab" data-tab="quiz">🔎 局部猜画</button>' +
            '<button type="button" class="v12-hub-tab" data-tab="pk">⚔️ 画风PK</button>' +
            '<button type="button" class="v12-hub-tab" data-tab="style">🎧 音景与外观</button>' +
            '<button type="button" class="v12-hub-tab" data-tab="save">📒 手账与存档</button>' +
          '</div>' +
          '<div id="v12-hub-body"></div>' +
        '</div>';
      document.body.appendChild(dlg);
      dlg.querySelector('#v12-hub-close').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      dlg.querySelectorAll('.v12-hub-tab').forEach(function (b) {
        b.addEventListener('click', function () { currentHubTab = b.dataset.tab; renderHubBody(); });
      });
    }
    renderHubBody();
    if (!dlg.open) {
      if (dlg.showModal) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
      else dlg.setAttribute('open', '');
    }
  }

  function renderHubBody() {
    var dlg = document.getElementById('v12-hub-dialog');
    if (!dlg) return;
    dlg.querySelectorAll('.v12-hub-tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === currentHubTab);
    });
    var body = dlg.querySelector('#v12-hub-body');
    var st = loadV12();
    var arts = getArtworks();

    if (currentHubTab === 'dust') {
      var owned = getUnlockedMap();
      var missing = arts.filter(function (a) { return !owned[a.id]; });
      var costMap = { SP: 300, SSR: 180, SR: 90, R: 40 };
      body.innerHTML =
        '<div class="v12-panel-box">' +
          '<h4>当前星尘：<strong style="color:#fde047">' + st.dust + ' ✨</strong>（抽到重复卡、猜画或读完随笔均可获得）</h4>' +
          (missing.length === 0
            ? '<p style="margin:0;color:#a7f3d0;">🏆 全部画作已满收录！</p>'
            : '<div class="v12-exchange-grid">' + missing.map(function (a) {
                var cost = costMap[a.rarity] || 100;
                return '<div class="v12-ex-item">' +
                  '<img src="' + GAL_BASE + a.file + '" alt="' + a.title + '" loading="lazy">' +
                  '<div><strong>[' + a.rarity + ']</strong> ' + a.title + '</div>' +
                  '<button type="button" class="v12-btn ' + (st.dust >= cost ? 'gold' : '') + '" data-buy="' + a.id + '" data-cost="' + cost + '" style="margin-top:0.35rem;padding:0.2rem 0.55rem;font-size:0.72rem;">' + cost + ' 星尘兑换</button>' +
                '</div>';
              }).join('') + '</div>') +
        '</div>';
      body.querySelectorAll('[data-buy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var cost = Number(btn.dataset.cost);
          var cur = loadV12();
          if (cur.dust < cost) { toast('星尘还不够哦，抽重复卡或玩一局局部猜画就能攒！'); return; }
          cur.dust -= cost;
          saveV12(cur);
          unlockArtworkById(btn.dataset.buy);
          toast('✨ 定向兑换成功！已收录进图鉴');
          renderHubBody();
        });
      });
    } else if (currentHubTab === 'quiz') {
      if (arts.length < 4) { body.innerHTML = '<p>画作加载中…</p>'; return; }
      var target = arts[Math.floor(Math.random() * arts.length)];
      var opts = [target];
      while (opts.length < 4) {
        var cand = arts[Math.floor(Math.random() * arts.length)];
        if (opts.indexOf(cand) === -1) opts.push(cand);
      }
      opts.sort(function () { return Math.random() - 0.5; });
      var rx = Math.floor(15 + Math.random() * 70);
      var ry = Math.floor(15 + Math.random() * 70);
      body.innerHTML =
        '<div class="v12-panel-box">' +
          '<h4>🔎 局部猜画（当前连胜：' + st.quizStreak + ' · 猜对 +40 星尘）</h4>' +
          '<div class="v12-quiz-crop" style="background-image:url(\'' + GAL_BASE + target.file + '\');background-size:260%;background-position:' + rx + '% ' + ry + '%;"></div>' +
          '<div class="v12-row">' +
            opts.map(function (o) {
              return '<button type="button" class="v12-btn" data-ans="' + o.id + '">' + o.title + '</button>';
            }).join('') +
          '</div>' +
        '</div>';
      body.querySelectorAll('[data-ans]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var cur = loadV12();
          if (btn.dataset.ans === target.id) {
            cur.dust += 40;
            cur.quizStreak += 1;
            saveV12(cur);
            toast('🎯 猜对了！是「' + target.title + '」，奖励 +40 星尘');
          } else {
            cur.quizStreak = 0;
            saveV12(cur);
            toast('惜败！正确答案是「' + target.title + '」');
          }
          renderHubBody();
        });
      });
    } else if (currentHubTab === 'pk') {
      if (!pkQueue.length && !pkWinners.length) {
        pkQueue = arts.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 16);
        pkWinners = [];
        pkRound = 0;
      }
      if (pkQueue.length >= 2) {
        var left = pkQueue[0], right = pkQueue[1];
        body.innerHTML =
          '<div class="v12-panel-box">' +
            '<h4>⚔️ 画风二选一（第 ' + (pkRound + 1) + ' 轮 · 选出更戳你的一张）</h4>' +
            '<div class="v12-pk-grid">' +
              '<div class="v12-pk-card" data-win="0"><img src="' + GAL_BASE + left.file + '" alt="' + (left.title || '') + '"><span>' + left.title + '</span></div>' +
              '<div class="v12-pk-card" data-win="1"><img src="' + GAL_BASE + right.file + '" alt="' + (right.title || '') + '"><span>' + right.title + '</span></div>' +
            '</div>' +
          '</div>';
        body.querySelectorAll('.v12-pk-card').forEach(function (c) {
          c.addEventListener('click', function () {
            var winner = c.dataset.win === '0' ? left : right;
            pkWinners.push(winner);
            pkQueue = pkQueue.slice(2);
            pkRound++;
            renderHubBody();
          });
        });
      } else {
        var top3 = pkWinners.slice(0, 3);
        body.innerHTML =
          '<div class="v12-panel-box">' +
            '<h4>🏆 你的本命画风前三名</h4>' +
            '<div class="v12-exchange-grid">' + top3.map(function (a) {
              return '<div class="v12-ex-item"><img src="' + GAL_BASE + a.file + '" alt="' + (a.title || '') + '"><div>' + a.title + '</div></div>';
            }).join('') + '</div>' +
            '<div class="v12-row" style="margin-top:0.75rem;">' +
              '<button type="button" class="v12-btn gold" id="v12-pk-apply">⭐ 一键摆上首页本命展柜</button>' +
              '<button type="button" class="v12-btn" id="v12-pk-reset">再来一轮</button>' +
            '</div>' +
          '</div>';
        body.querySelector('#v12-pk-apply').addEventListener('click', function () {
          var ids = top3.map(function (a) { return a.id; });
          if (window.ZEZEZE_CORE && window.ZEZEZE_CORE.setShowcase) window.ZEZEZE_CORE.setShowcase(ids);
          else {
            localStorage.setItem(SHOWCASE_KEY, JSON.stringify(ids));
            window.dispatchEvent(new CustomEvent('zezeze:pedestal-change'));
          }
          toast('⭐ 已把 PK 前三名即时摆上首页本命展柜！');
        });
        body.querySelector('#v12-pk-reset').addEventListener('click', function () {
          pkQueue = []; pkWinners = []; pkRound = 0;
          renderHubBody();
        });
      }
    } else if (currentHubTab === 'style') {
      body.innerHTML =
        '<div class="v12-panel-box">' +
          '<h4>🎧 夜航音景混音器（纯 Web Audio 实时合成）</h4>' +
          '<div class="v12-row">' +
            '<button type="button" class="v12-btn ' + (ambient.rainOn ? 'active' : '') + '" id="v12-s-rain">🌧️ 轻雨声</button>' +
            '<button type="button" class="v12-btn ' + (ambient.chimeOn ? 'active' : '') + '" id="v12-s-chime">🎐 星尘风铃</button>' +
            '<button type="button" class="v12-btn ' + (ambient.padOn ? 'active' : '') + '" id="v12-s-pad">🌌 夜航和弦</button>' +
          '</div>' +
        '</div>' +
        '<div class="v12-panel-box">' +
          '<h4>🃏 卡背皮肤切换</h4>' +
          '<div class="v12-row">' +
            '<button type="button" class="v12-btn ' + (st.cardback === 'cosmos' ? 'active' : '') + '" data-cb="cosmos">星穹深蓝</button>' +
            '<button type="button" class="v12-btn ' + (st.cardback === 'gilded' ? 'active' : '') + '" data-cb="gilded">鎏金复古</button>' +
            '<button type="button" class="v12-btn ' + (st.cardback === 'pixel' ? 'active' : '') + '" data-cb="pixel">像素暗夜</button>' +
          '</div>' +
        '</div>' +
        '<div class="v12-panel-box">' +
          '<h4>🌤️ 天色氛围 & 📱 手机体感</h4>' +
          '<div class="v12-row">' +
            '<button type="button" class="v12-btn ' + (st.skyMode === 'auto' ? 'active' : '') + '" data-sky="auto">随时间自动</button>' +
            '<button type="button" class="v12-btn ' + (st.skyMode === 'dawn' ? 'active' : '') + '" data-sky="dawn">晨蓝</button>' +
            '<button type="button" class="v12-btn ' + (st.skyMode === 'dusk' ? 'active' : '') + '" data-sky="dusk">绯紫</button>' +
            '<button type="button" class="v12-btn ' + (st.skyMode === 'night' ? 'active' : '') + '" data-sky="night">锁定深夜</button>' +
            '<button type="button" class="v12-btn ' + (gyroOn ? 'active' : '') + '" id="v12-gyro-btn">📱 陀螺仪流光</button>' +
            '<button type="button" class="v12-btn ' + (shakeOn ? 'active' : '') + '" id="v12-shake-btn">📳 摇一摇单抽</button>' +
          '</div>' +
        '</div>' +
        '<div class="v12-panel-box">' +
          '<h4>🧰 进阶工具快捷入口</h4>' +
          '<div class="v12-row">' +
            '<button type="button" class="v12-btn" data-proxy="[data-open-cinema]">🎞 放映厅</button>' +
            '<button type="button" class="v12-btn" data-proxy="#v9-dock-compare">⚖️ 对比台</button>' +
            '<button type="button" class="v12-btn" data-proxy="[data-open-spotlight]">⌘K 全站搜索</button>' +
          '</div>' +
        '</div>';

      body.querySelector('#v12-s-rain').addEventListener('click', function () { toggleRain(); renderHubBody(); });
      body.querySelector('#v12-s-chime').addEventListener('click', function () { toggleChime(); renderHubBody(); });
      body.querySelector('#v12-s-pad').addEventListener('click', function () { togglePad(); renderHubBody(); });
      body.querySelectorAll('[data-cb]').forEach(function (b) {
        b.addEventListener('click', function () {
          var cur = loadV12(); cur.cardback = b.dataset.cb; saveV12(cur);
          applyCardback(cur.cardback); renderHubBody();
        });
      });
      body.querySelectorAll('[data-sky]').forEach(function (b) {
        b.addEventListener('click', function () {
          var cur = loadV12(); cur.skyMode = b.dataset.sky; saveV12(cur);
          applySkyTheme(cur.skyMode); renderHubBody();
        });
      });
      body.querySelector('#v12-gyro-btn').addEventListener('click', function () { enableGyro(); renderHubBody(); });
      body.querySelector('#v12-shake-btn').addEventListener('click', function () { toggleShakePull(); renderHubBody(); });
      body.querySelectorAll('[data-proxy]').forEach(function (pb) {
        pb.addEventListener('click', function () {
          dlg.close();
          var target = document.querySelector(pb.dataset.proxy);
          if (target) target.click();
        });
      });
    } else if (currentHubTab === 'save') {
      var title = getPlayerTitle(st);
      body.innerHTML =
        '<div class="v12-panel-box">' +
          '<h4>📒 夜航手账 · 当前称号：<span style="color:#fde047">' + title + '</span></h4>' +
          '<div class="v12-log-list">' +
            (st.logs.length ? st.logs.map(function (l) { return '<div>' + l + '</div>'; }).join('') : '<div>还没有抽卡高光记录，去抽一发试试手气吧～</div>') +
          '</div>' +
        '</div>' +
        '<div class="v12-panel-box">' +
          '<h4>🔑 跨设备存档口令（免登录同步）</h4>' +
          '<div class="v12-row" style="margin-bottom:0.5rem;">' +
            '<button type="button" class="v12-btn gold" id="v12-export-code">复制我的存档口令</button>' +
          '</div>' +
          '<input type="text" class="v12-input" id="v12-import-input" placeholder="粘贴 ZE1:... 口令后点击导入">' +
          '<div class="v12-row" style="margin-top:0.5rem;">' +
            '<button type="button" class="v12-btn" id="v12-import-btn">导入并覆盖当前进度</button>' +
          '</div>' +
        '</div>';

      body.querySelector('#v12-export-code').addEventListener('click', function () {
        var pack = {};
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf('zezeze') !== -1) pack[k] = localStorage.getItem(k);
        }
        var code = 'ZE1:' + btoa(unescape(encodeURIComponent(JSON.stringify(pack))));
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(function () {});
        body.querySelector('#v12-import-input').value = code;
        toast('🔑 存档口令已复制！到另一台设备粘贴即可同步');
      });
      body.querySelector('#v12-import-btn').addEventListener('click', function () {
        var raw = (body.querySelector('#v12-import-input').value || '').trim();
        if (raw.indexOf('ZE1:') !== 0) { toast('口令格式不对哦，应以 ZE1: 开头'); return; }
        try {
          var pack = JSON.parse(decodeURIComponent(escape(atob(raw.slice(4)))));
          Object.keys(pack).forEach(function (k) {
            if (k.indexOf('zezeze') !== -1) localStorage.setItem(k, pack[k]);
          });
          toast('✅ 存档已恢复！即将刷新页面同步展示');
          setTimeout(function () { location.reload(); }, 900);
        } catch (e) { toast('口令解析失败，请检查是否复制完整'); }
      });
    }
  }

  /* ========================================================================
     #21 随机漫游 + Dock 精简双入口 + #24 键盘快捷键
     ======================================================================== */
  function randomRoam() {
    var arts = getArtworks();
    var roll = Math.random();
    if (roll < 0.16 && window.ZEZEZE_L2D && window.ZEZEZE_L2D.open) {
      window.ZEZEZE_L2D.open();
      toast('🧭 漫游偶遇：隐藏动态鉴赏台！');
      return;
    }
    if (roll < 0.30) {
      openHub(Math.random() < 0.5 ? 'quiz' : 'pk');
      return;
    }
    if (arts.length) {
      var pick = arts[Math.floor(Math.random() * arts.length)];
      var el = document.querySelector('.dex-card-wrap[data-id="' + pick.id + '"] .dex-front, .pedestal-card[data-id="' + pick.id + '"]');
      if (el) { el.click(); toast('🧭 漫游偶遇：「' + pick.title + '」'); return; }
      toast('🧭 漫游推荐：「' + pick.title + '」—— ' + (pick.note || pick.desc || '去全图鉴找找看！'));
    }
  }

  function mountDockButtons() {
    var dock = document.querySelector('.v7-dock');
    if (!dock) return;
    if (!document.getElementById('dock-v12-hub')) {
      var b1 = document.createElement('button');
      b1.type = 'button';
      b1.id = 'dock-v12-hub';
      b1.className = 'dock-btn';
      b1.innerHTML = '🎲 游艺箱';
      b1.title = '星尘兑换 / 猜画 / PK / 夜航音景 / 卡背 / 存档口令';
      b1.addEventListener('click', function () { openHub(); });
      dock.appendChild(b1);
    }
    if (!document.getElementById('dock-v12-roam')) {
      var b2 = document.createElement('button');
      b2.type = 'button';
      b2.id = 'dock-v12-roam';
      b2.className = 'dock-btn';
      b2.innerHTML = '🧭 漫游';
      b2.title = '随机漫游偶遇一幅画或小挑战';
      b2.addEventListener('click', randomRoam);
      dock.appendChild(b2);
    }
  }

  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function (e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      var lb = document.getElementById('lightbox');
      var lbOpen = lb && lb.open;
      if (lbOpen) {
        if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          lb.classList.toggle('v12-pure');
        } else if (e.key === 'Escape' && lb.classList.contains('v12-pure')) {
          e.preventDefault();
          lb.classList.remove('v12-pure');
        } else if (e.key === 'ArrowLeft') {
          var prev = lb.querySelector('.lb-prev, [data-dir="prev"]');
          if (prev) prev.click();
        } else if (e.key === 'ArrowRight') {
          var next = lb.querySelector('.lb-next, [data-dir="next"]');
          if (next) next.click();
        }
        return;
      }
      var wishModal = document.getElementById('wish-modal');
      if (wishModal && wishModal.open && e.code === 'Space') {
        e.preventDefault();
        var unflipped = wishModal.querySelector('#wish-grid .pull-card:not(.flipped)');
        if (unflipped) unflipped.click();
        else {
          var again = wishModal.querySelector('#wish-again');
          if (again) again.click();
        }
      }
    });
  }

  function watchLightbox() {
    var existing = document.getElementById('lightbox');
    if (existing) enhanceLightbox(existing);
    var obs = new MutationObserver(function () {
      var lb = document.getElementById('lightbox');
      if (lb && !lbEnhanced) { enhanceLightbox(lb); obs.disconnect(); }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  function boot() {
    var st = loadV12();
    applySkyTheme(st.skyMode);
    applyCardback(st.cardback);
    watchLightbox();
    setupHiddenEasterEggs();
    setupAiEssayEnhancements();
    setupKeyboardShortcuts();
    mountDockButtons();
    setTimeout(mountDockButtons, 800);
    window.ZEZEZE_V12 = { openHub: openHub, roam: randomRoam, meteor: triggerMeteorShower };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();


/* -------- Module: v13-fusion.js -------- */
/* ==========================================================================
   zezeze · 夜航祈愿画廊 v13.0 — 有机融合升级模块 (assets/v13-fusion.js)
   1. 无损「自由赏画 / 祈愿收集」双模式切换
   2. 重复卡命座/星级进阶视觉标记（C1..C5 / ✦ MAX）
   3. 一键生成「个人收藏名片」PNG（本命三卡 + 完成率 + 稀有度统计）
   4. AI 圈随笔「严谨技术词条 + 严谨模式 + 更新日期/戏仿声明」
   5. 页面底部「夜航下一站」旅程引导卡
   ========================================================================== */
(function () {
  'use strict';

  var ROOT = (document.body && document.body.dataset && document.body.dataset.root) || '';
  var GAL_BASE = ROOT + 'assets/media/gallery/';
  var BROWSE_KEY = 'zezeze_browse_mode';
  var SHOWCASE_KEY = 'zezeze_showcase_v1';

  function safeParse(raw, fb) {
    try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }

  function toast(msg) {
    var host = document.querySelector('dialog[open]') || document.body;
    var t = document.createElement('div');
    t.className = 'l2d-toast';
    t.style.zIndex = '26500';
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 15);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 300);
    }, 3000);
  }

  function getArtworks() {
    return (window.ZEZEZE_DATA && Array.isArray(window.ZEZEZE_DATA.artworks)) ? window.ZEZEZE_DATA.artworks : [];
  }

  function getCountsMap() {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('zezeze') !== -1) {
        var v = safeParse(localStorage.getItem(k), null);
        if (v && v.counts && typeof v.counts === 'object') return v.counts;
      }
    }
    return {};
  }

  /* ========================================================================
     1. 无损「自由赏画 / 祈愿收集」双模式切换
     ======================================================================== */
  function setupBrowseModeSwitch() {
    var mode = localStorage.getItem(BROWSE_KEY) || 'gacha';
    document.documentElement.setAttribute('data-browse-mode', mode);

    var dexGrid = document.getElementById('dex-grid');
    if (!dexGrid) return;

    function mountSwitch() {
      var hudTop = document.querySelector('#v11-chase-hud .v11-chase-top');
      var anchor = hudTop || dexGrid.parentNode;
      if (!anchor || document.getElementById('v13-mode-bar')) return;

      var bar = document.createElement('div');
      bar.id = 'v13-mode-bar';
      bar.className = 'v13-mode-bar';
      bar.innerHTML =
        '<button type="button" class="v13-mode-btn' + (mode === 'gacha' ? ' active' : '') + '" data-mode="gacha">✦ 祈愿收集</button>' +
        '<button type="button" class="v13-mode-btn' + (mode === 'free' ? ' active' : '') + '" data-mode="free">🖼️ 自由赏画</button>';

      if (hudTop) hudTop.appendChild(bar);
      else dexGrid.parentNode.insertBefore(bar, dexGrid);

      bar.querySelectorAll('.v13-mode-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          mode = btn.dataset.mode;
          localStorage.setItem(BROWSE_KEY, mode);
          document.documentElement.setAttribute('data-browse-mode', mode);
          bar.querySelectorAll('.v13-mode-btn').forEach(function (b) {
            b.classList.toggle('active', b.dataset.mode === mode);
          });
          toast(mode === 'free' ? '🖼️ 已切至自由赏画：全图鉴无遮罩直看（不改动你的抽卡进度）' : '✦ 已切回祈愿收集模式');
        });
      });
    }

    mountSwitch();
    setTimeout(mountSwitch, 900);

    // 自由赏画模式下，点击原本锁定的图鉴卡片也直接打开高清大图
    dexGrid.addEventListener('click', function (e) {
      if (document.documentElement.getAttribute('data-browse-mode') !== 'free') return;
      var wrap = e.target.closest && e.target.closest('.dex-card-wrap.locked');
      if (!wrap) return;
      var id = wrap.getAttribute('data-id');
      var art = getArtworks().find(function (a) { return a.id === id; });
      if (!art) return;
      e.stopImmediatePropagation();
      // Temporarily allow click through to open lightbox cleanly
      wrap.classList.remove('locked');
      var front = wrap.querySelector('.dex-front');
      if (front) front.click();
      setTimeout(function () { wrap.classList.add('locked'); }, 60);
    }, true);
  }

  /* ========================================================================
     2. 重复卡命座/星级进阶视觉标记（C1..C5 / ✦ MAX）
     ======================================================================== */
  function syncConstellations() {
    var counts = getCountsMap();
    document.querySelectorAll('.dex-card-wrap[data-id]').forEach(function (el) {
      var id = el.getAttribute('data-id');
      var n = counts[id] || 0;
      var existing = el.querySelector('.v13-constellation-chip');
      if (n <= 1) {
        if (existing) existing.remove();
        el.classList.remove('v13-awakened-dupe');
        return;
      }
      var cLvl = Math.min(6, n - 1);
      if (!existing) {
        existing = document.createElement('span');
        existing.className = 'v13-constellation-chip';
        el.style.position = el.style.position || 'relative';
        el.appendChild(existing);
      }
      if (cLvl >= 6) {
        existing.textContent = '✦ MAX';
        existing.classList.add('maxed');
        el.classList.add('v13-awakened-dupe');
      } else {
        existing.textContent = 'C' + cLvl;
        existing.classList.remove('maxed');
        if (cLvl >= 2) el.classList.add('v13-awakened-dupe');
      }
    });
  }

  /* ========================================================================
     3. 「个人收藏名片」PNG 一键导出（本命三卡 + 完成率 + 稀有度统计）
     ======================================================================== */
  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function exportCollectionCard() {
    var arts = getArtworks();
    var showcaseIds = safeParse(localStorage.getItem(SHOWCASE_KEY), ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua']);
    if (!Array.isArray(showcaseIds) || showcaseIds.length < 3) showcaseIds = ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua'];
    var picks = showcaseIds.slice(0, 3).map(function (id) {
      return arts.find(function (a) { return a.id === id; }) || arts[0];
    }).filter(Boolean);

    var stats = (window.ZEZEZE_V11 && window.ZEZEZE_V11.getStats) ? window.ZEZEZE_V11.getStats() : {
      pct: 0, owned: { all: 0, SP: 0, SSR: 0, SR: 0 }, totals: { all: arts.length || 44, SP: 4, SSR: 11, SR: 17 }, hiddenOwned: 0, hiddenTotal: 3
    };

    Promise.all(picks.map(function (a) { return loadImage(GAL_BASE + a.file); })).then(function (imgs) {
      var W = 1200, H = 675;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');

      // Deep night sky backdrop
      var bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#070b1a');
      bg.addColorStop(0.55, '#121336');
      bg.addColorStop(1, '#09152c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle glowing border
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 18, W - 36, H - 36);

      // Header
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('✦ zezeze · 我的夜航收藏名片', 52, 74);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '20px sans-serif';
      ctx.fillText('图鉴完成度 ' + stats.pct + '%（' + stats.owned.all + '/' + stats.totals.all + '）  ·  SP ' + stats.owned.SP + '/' + stats.totals.SP + '  ·  SSR ' + stats.owned.SSR + '/' + stats.totals.SSR + '  ·  隐藏动态 ' + stats.hiddenOwned + '/' + stats.hiddenTotal, 52, 114);

      // Progress bar
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(52, 134, W - 104, 10);
      var pg = ctx.createLinearGradient(52, 0, W - 52, 0);
      pg.addColorStop(0, '#38bdf8'); pg.addColorStop(0.5, '#f472b6'); pg.addColorStop(1, '#fde047');
      ctx.fillStyle = pg;
      ctx.fillRect(52, 134, Math.max(12, (W - 104) * (stats.pct / 100)), 10);

      // 3 Showcase cards
      var cw = 336, ch = 420, gap = 44, sx = 52, sy = 176;
      imgs.forEach(function (im, i) {
        var x = sx + i * (cw + gap);
        var art = picks[i];
        ctx.save();
        ctx.fillStyle = '#0d132b';
        ctx.fillRect(x, sy, cw, ch);
        if (im) {
          var sc = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
          var dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
          ctx.beginPath();
          ctx.rect(x, sy, cw, ch);
          ctx.clip();
          ctx.drawImage(im, x + (cw - dw) / 2, sy + (ch - dh) * 0.2, dw, dh);
        }
        ctx.restore();

        // Bottom caption veil
        var vg = ctx.createLinearGradient(0, sy + ch - 95, 0, sy + ch);
        vg.addColorStop(0, 'rgba(7,10,24,0)');
        vg.addColorStop(1, 'rgba(7,10,24,0.88)');
        ctx.fillStyle = vg;
        ctx.fillRect(x, sy + ch - 95, cw, 95);

        // Card border
        var bCol = i === 1 ? '#fde047' : (art.rarity === 'SP' ? '#f472b6' : '#38bdf8');
        ctx.strokeStyle = bCol;
        ctx.lineWidth = i === 1 ? 4 : 2.5;
        ctx.strokeRect(x, sy, cw, ch);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText((i === 1 ? '⭐ ' : '') + art.title, x + 16, sy + ch - 42);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px sans-serif';
        ctx.fillText('[' + art.rarity + '] 本命展柜 #' + (i + 1), x + 16, sy + ch - 16);
      });

      // Footer
      ctx.fillStyle = '#94a3b8';
      ctx.font = '18px sans-serif';
      ctx.fillText('zezeze.bbroot.com  ·  ' + new Date().toISOString().slice(0, 10), 52, H - 36);

      var a = document.createElement('a');
      a.download = 'zezeze-collection-card.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      toast('🎴 已生成并下载你的个人收藏名片！');
    });
  }

  function mountProfileCardButton() {
    var pedHint = document.querySelector('.pedestal-hint');
    if (pedHint && !document.getElementById('v13-profile-card-btn')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'v13-profile-card-btn';
      btn.className = 'v13-journey-btn primary';
      btn.style.marginTop = '0.55rem';
      btn.textContent = '🎴 生成我的收藏名片 PNG';
      btn.addEventListener('click', exportCollectionCard);
      var wrap = document.createElement('div');
      wrap.style.textAlign = 'center';
      wrap.appendChild(btn);
      pedHint.parentNode.insertBefore(wrap, pedHint.nextSibling);
    }
  }

  /* ========================================================================
     4. AI 圈随笔：时效/戏仿标注 + 严谨技术词条弹窗 + 一键严谨模式
     ======================================================================== */
  var TERMS = {
    'MCP': {
      metaphor: '通用毕业圣遗物接口——换主C不用重刷整套装备。',
      tech: 'Model Context Protocol（模型上下文协议），是一套开放标准，用来统一大模型应用与外部工具、数据库、文件系统的通信方式。',
      example: '比如给编辑器接一次 GitHub 或数据库 MCP Server，Claude、Gemini、GPT 都能按同一协议调用它，无需各写一套插件。'
    },
    'RLHF': {
      metaphor: '把野性反派 Boss 训化成礼貌端庄的“作为一个人工智能”。',
      tech: 'Reinforcement Learning from Human Feedback（基于人类反馈的强化学习），通过人类偏好打分训练奖励模型，再微调大模型使其更符合安全与有用性预期。',
      example: '模型在预训练后可能直接胡说或输出有害内容，经过 RLHF 对齐后会学会拒绝危险请求并按人类偏好的格式回答。'
    },
    'MoE': {
      metaphor: '后台坐着一整个专家替补席，每次只派最懂的两位上场打工。',
      tech: 'Mixture of Experts（混合专家架构），把大模型拆成多个子网络（专家），每次推理只由路由器激活其中一小部分参数，兼顾大总参数量与低推理成本。',
      example: '总参数 600B 的 MoE 模型，单次生成 Token 时可能只激活 30B 左右参数，速度接近小模型但知识面接近超大模型。'
    },
    'Token': {
      metaphor: '二游里的体力/原石计量单位，说每句话都在实时扣费。',
      tech: '大模型切分文本的最小词元单位（并非严格等于字数），英文约 3～4 个字母 1 Token，中文通常 1～2 个汉字约 1～2 Token。',
      example: '一篇 3000 字中文文章大约消耗 2500～4000 Tokens，上下文窗口与 API 计费都按输入+输出 Token 总量结算。'
    },
    'RAG': {
      metaphor: '开卷考试前先临时翻小抄，翻完再当场作答。',
      tech: 'Retrieval-Augmented Generation（检索增强生成），先从外部知识库检索相关文档片段，再拼进提示词里让模型基于资料生成回答。',
      example: '企业客服机器人把最新退换货文档检索出来塞给模型，就能准确回答刚改的政策，不必重新训练模型。'
    },
    'Sycophancy': {
      metaphor: '好感度拉满后的赛博拍马屁——你说 2+2=5 它也能鼓掌。',
      tech: '奉承/迎合偏差，指模型在对齐训练后过度迎合用户的错误前提或情绪，宁愿顺着用户说也不敢指出事实错误。',
      example: '当你反问“你确定不是 1998 年吗？”，原本答对的模型有时会立刻道歉并改成你说的错误年份。'
    },
    'Agent': {
      metaphor: '从手动打副本变成自动代肝——给目标自己规划、调工具、验收。',
      tech: '智能体系统，将大模型的推理规划能力与工具调用、记忆、循环反思结合，使其能自主拆解并完成多步骤现实任务。',
      example: '编程 Agent 接到一个 Bug 后，会自己搜代码、改文件、跑单测、看报错再继续修，直到测试通过。'
    },
    '量化': {
      metaphor: '把高清原画压成轻量版，让普通显卡也能塞得下。',
      tech: 'Quantization，将模型权重从高精度浮点数（如 FP16/BF16）压缩为更低位宽（如 INT8/INT4），显著降低显存占用并提升推理速度。',
      example: '一个原本需要 140GB 显存的模型，经 4-bit 量化后约 40GB 显存即可在本地工作站跑起来，精度损失通常可控。'
    }
  };

  function showTermModal(key) {
    var info = TERMS[key];
    if (!info) return;
    var dlg = document.getElementById('v13-term-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'v13-term-dialog';
      dlg.className = 'v13-term-dialog';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
    dlg.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;">' +
        '<h3 style="margin:0;color:#fef08a;font-size:1.05rem;">🔬 术语卡片 · ' + key + '</h3>' +
        '<button type="button" class="l2d-close-btn" id="v13-term-close">✕</button>' +
      '</div>' +
      '<div class="v13-term-row"><b>🎮 二游化比喻</b>' + info.metaphor + '</div>' +
      '<div class="v13-term-row"><b>📐 真实技术原理</b>' + info.tech + '</div>' +
      '<div class="v13-term-row"><b>💡 实际例子</b>' + info.example + '</div>';
    dlg.querySelector('#v13-term-close').addEventListener('click', function () { dlg.close(); });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function setupEssayRigorAndGlossary() {
    if (location.pathname.indexOf('ai-circle') === -1 && !document.querySelector('.char')) return;
    var main = document.querySelector('main, article');
    if (!main || document.getElementById('v13-essay-meta')) return;

    // 1. Top timeliness + parody disclaimer + Rigor Mode switch
    var meta = document.createElement('div');
    meta.id = 'v13-essay-meta';
    meta.className = 'v13-essay-meta';
    meta.innerHTML =
      '<span>🕒 内容更新：2026.12 · 本文为个人观察与二游化戏仿随笔，非各厂商官方公告。点击虚线术语可看真实技术解释。</span>' +
      '<button type="button" class="v13-rigor-btn" id="v13-rigor-btn">🔬 严谨模式：关</button>';
    var firstH = main.querySelector('h1, h2');
    if (firstH && firstH.parentNode) firstH.parentNode.insertBefore(meta, firstH.nextSibling);
    else main.insertBefore(meta, main.firstChild);

    meta.querySelector('#v13-rigor-btn').addEventListener('click', function () {
      var on = document.documentElement.getAttribute('data-rigor') === '1';
      document.documentElement.setAttribute('data-rigor', on ? '0' : '1');
      this.classList.toggle('active', !on);
      this.textContent = !on ? '🔬 严谨模式：开' : '🔬 严谨模式：关';
      toast(!on ? '🔬 已开启严谨模式：文中术语解析卡已展开' : '已切回轻松阅读模式');
    });

    // 2. Wrap first occurrences of key terms in paragraphs as clickable glossary chips
    var termKeys = Object.keys(TERMS);
    var wrappedCount = {};
    main.querySelectorAll('p, li').forEach(function (p) {
      if (p.closest('.v13-essay-meta, .v13-rigor-box')) return;
      var html = p.innerHTML;
      var changed = false;
      termKeys.forEach(function (k) {
        if ((wrappedCount[k] || 0) >= 2) return;
        var re = new RegExp('(?<![A-Za-z0-9_>])(' + k + ')(?![A-Za-z0-9_<])');
        if (re.test(html)) {
          html = html.replace(re, '<span class="v13-term" data-term="' + k + '">$1</span>');
          wrappedCount[k] = (wrappedCount[k] || 0) + 1;
          changed = true;
        }
      });
      if (changed) p.innerHTML = html;
    });

    main.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.v13-term');
      if (t) showTermModal(t.dataset.term);
    });

    // 3. Inject expandable Rigor Summary card at end of article
    var rigorBox = document.createElement('div');
    rigorBox.className = 'v13-rigor-box';
    rigorBox.innerHTML =
      '<strong>🔬 本文核心技术术语速查（严谨模式展开）</strong>' +
      termKeys.map(function (k) {
        return '<div style="margin-top:0.45rem;"><b>' + k + '</b>：' + TERMS[k].tech + '</div>';
      }).join('');
    main.appendChild(rigorBox);
  }

  /* ========================================================================
     5. 页面底部「夜航下一站」旅程引导卡（把大厅、图鉴、随笔串成完整闭环）
     ======================================================================== */
  function mountJourneyBar() {
    if (document.getElementById('v13-journey-bar')) return;
    var main = document.querySelector('main, article') || document.body;
    var path = location.pathname;
    var isGallery = path.indexOf('comfyui-gallery') !== -1;
    var isEssay = path.indexOf('ai-circle') !== -1;

    var bar = document.createElement('section');
    bar.id = 'v13-journey-bar';
    bar.className = 'v13-journey-bar';

    if (isGallery) {
      bar.innerHTML =
        '<div class="v13-journey-title">✦ 夜航下一站<span>逛完图鉴，可以把心仪三卡摆回首页展柜，或者顺手翻翻 AI 圈随笔</span></div>' +
        '<div class="v13-journey-links">' +
          '<button type="button" class="v13-journey-btn primary" id="v13-j-card">🎴 导出收藏名片</button>' +
          '<a class="v13-journey-btn" href="../index.html">🌌 回祈愿大厅</a>' +
          '<a class="v13-journey-btn" href="ai-circle.html">📖 读 AI 圈随笔</a>' +
        '</div>';
    } else if (isEssay) {
      bar.innerHTML =
        '<div class="v13-journey-title">✦ 夜航下一站<span>读完随笔放松一下，回画廊抽两发十连或者去全图鉴挑本命</span></div>' +
        '<div class="v13-journey-links">' +
          '<a class="v13-journey-btn primary" href="../index.html">✦ 去祈愿大厅抽卡</a>' +
          '<a class="v13-journey-btn" href="comfyui-gallery.html">🖼️ 逛全图鉴</a>' +
        '</div>';
    } else {
      bar.innerHTML =
        '<div class="v13-journey-title">✦ 夜航下一站<span>抽完卡去全图鉴点亮收藏进度，或看看站里的 AI 圈 2026 随笔</span></div>' +
        '<div class="v13-journey-links">' +
          '<a class="v13-journey-btn primary" href="posts/comfyui-gallery.html">🖼️ 进入全图鉴</a>' +
          '<a class="v13-journey-btn" href="posts/ai-circle.html">📖 读 AI 圈随笔</a>' +
          '<button type="button" class="v13-journey-btn" id="v13-j-card">🎴 导出收藏名片</button>' +
        '</div>';
    }

    main.appendChild(bar);
    var cardBtn = bar.querySelector('#v13-j-card');
    if (cardBtn) cardBtn.addEventListener('click', exportCollectionCard);
  }

  function boot() {
    setupBrowseModeSwitch();
    syncConstellations();
    mountProfileCardButton();
    setupEssayRigorAndGlossary();
    mountJourneyBar();
    setTimeout(syncConstellations, 700);
    window.addEventListener('zezeze:pull', function () { setTimeout(syncConstellations, 250); });
    window.ZEZEZE_V13 = { exportCollectionCard: exportCollectionCard, showTerm: showTermModal };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
