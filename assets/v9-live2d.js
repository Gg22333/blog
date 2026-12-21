/* ==========================================================================
   zezeze · 夜航祈愿画廊 v10.2 — 隐藏动态卡面 + 全屏觉醒演出引擎 (assets/v9-live2d.js)
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'zezeze_l2d_unlocked_v2';
  var ROOT = (document.body && document.body.dataset && document.body.dataset.root) || '';
  var L2D_BASE = ROOT + 'assets/live2d/';
  var GAL_BASE = ROOT + 'assets/gallery/';

  var L2D_CATALOG = [
    {
      id: 'xiangsu-monv',
      title: '像素魔女 · 隐藏动态款',
      baseTitle: '像素魔女',
      file: 'xiangsu-monv.webp',
      gif: 'xiangsu-monv.gif',
      tag: 'HIDDEN DYNAMIC · 01',
      themeColor: '#a855f7',
      quotes: [
        '左手蓝火右手炎剑——今天你想先吃哪一发？',
        '像素颗粒可是复古灵魂，不许说我糊！',
        '16-bit Boss 战 BGM 已就绪，准备好了吗？'
      ]
    },
    {
      id: 'shouhui-shuishou',
      title: '踢腿水手服 · 隐藏动态款',
      baseTitle: '踢腿水手服',
      file: 'shouhui-shuishou.webp',
      gif: 'shouhui-shuishou.gif',
      tag: 'HIDDEN DYNAMIC · 02',
      themeColor: '#38bdf8',
      quotes: [
        '一、二、踢腿！今天也是元气满满的一天！',
        '隐藏款解锁成功！一起去放学路上散步吧！',
        '今天的风也很舒服呢～'
      ]
    },
    {
      id: 'baifa-xizhuang',
      title: '白发西装 · 隐藏动态款',
      baseTitle: '白发西装',
      file: 'baifa-xizhuang.webp',
      gif: 'baifa-xizhuang.gif',
      tag: 'HIDDEN DYNAMIC · 03',
      themeColor: '#f43f5e',
      quotes: [
        '……盯着我看干嘛？领带刚系好。',
        '抽到隐藏款算你运气好，下不为例。',
        '有事直说，别一直戳屏幕。'
      ]
    }
  ];

  var L2D_MAP = {};
  L2D_CATALOG.forEach(function (item) { L2D_MAP[item.id] = item; });

  function getUnlocked() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function unlockL2D(id) {
    var arr = getUnlocked();
    if (arr.indexOf(id) === -1) {
      arr.push(id);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (e) {}
      return true;
    }
    return false;
  }

  function showToast(msg) {
    var t = document.createElement('div');
    t.className = 'l2d-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 20);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 300);
    }, 3400);
  }

  function getLiveUrl(cfg) {
    return L2D_BASE + cfg.gif;
  }

  /* ---- Web Audio 隐藏觉醒上升琶音和弦 ---- */
  function playAwakeningChime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      var now = ctx.currentTime;
      notes.forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = idx >= 4 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.085);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.085 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.72);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.085);
        osc.stop(now + idx * 0.085 + 0.75);
      });
    } catch (e) {}
  }

  /* ---- 自动升级首页本命展柜与全图鉴中的隐藏动态卡面 ---- */
  function upgradeDynamicCardsInDOM() {
    var unlocked = getUnlocked();
    L2D_CATALOG.forEach(function (cfg) {
      var liveUrl = getLiveUrl(cfg);
      var selectors = [
        '#pedestal-grid .pedestal-card[data-id="' + cfg.id + '"]',
        '.dex-card-wrap[data-id="' + cfg.id + '"]'
      ];
      selectors.forEach(function (sel) {
        document.querySelectorAll(sel).forEach(function (el) {
          var img = el.querySelector('img');
          if (img && img.getAttribute('src') !== liveUrl) {
            img.src = liveUrl;
          }
          if (!el.querySelector('.l2d-live-chip')) {
            var chip = document.createElement('span');
            chip.className = 'l2d-live-chip';
            chip.textContent = unlocked.indexOf(cfg.id) !== -1 ? '✦ 隐藏动态' : '✦ 动态';
            el.style.position = el.style.position || 'relative';
            el.appendChild(chip);
          }
        });
      });
    });
  }

  /* ========================================================================
     1. 全屏「✦ HIDDEN AWAKENING」隐藏动态款专属出货演出 (原生 <dialog> 顶层)
     ======================================================================== */
  function pinToPedestal(id) {
    try {
      var KEY = 'zezeze_showcase_ids';
      var cur = JSON.parse(localStorage.getItem(KEY) || '["yao-long","maojin-heifa","ai-juankuan-manhua"]');
      if (!Array.isArray(cur) || cur.length < 3) cur = ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua'];
      if (cur.indexOf(id) === -1) cur[1] = id;
      localStorage.setItem(KEY, JSON.stringify(cur));
      showToast('⭐ 已将「' + L2D_MAP[id].baseTitle + '」钉选到首页本命展柜 C 位！刷新首页即可查看');
    } catch (e) {}
  }

  function closeCutsceneOverlay(overlay) {
    if (!overlay) return;
    try { if (overlay.open && overlay.close) overlay.close(); } catch (e) {}
    overlay.remove();
  }

  function playHiddenAwakeningCutscene(cfg) {
    if (!cfg) return;
    playAwakeningChime();

    var old = document.getElementById('l2d-cutscene-overlay');
    if (old) closeCutsceneOverlay(old);

    var overlay = document.createElement('dialog');
    overlay.id = 'l2d-cutscene-overlay';
    overlay.className = 'l2d-cutscene';
    overlay.innerHTML =
      '<div class="l2d-cs-beams"><span></span><span></span><span></span></div>' +
      '<div class="l2d-cs-ring"></div>' +
      '<div class="l2d-cs-stage">' +
        '<div class="l2d-cs-kicker">✦ HIDDEN AWAKENING · 隐藏动态款觉醒 ✦</div>' +
        '<div class="l2d-cs-card-frame" style="--accent:' + cfg.themeColor + '">' +
          '<img class="l2d-cs-img" id="l2d-cs-img" src="' + getLiveUrl(cfg) + '" alt="' + cfg.title + '">' +
          '<span class="l2d-cs-badge">' + cfg.tag + '</span>' +
        '</div>' +
        '<h2 class="l2d-cs-title">' + cfg.title + '</h2>' +
        '<p class="l2d-cs-quote">「' + cfg.quotes[0] + '」</p>' +
        '<div class="l2d-cs-actions">' +
          '<button type="button" class="l2d-cs-btn primary" id="l2d-cs-open">✨ 进入动态鉴赏台</button>' +
          '<button type="button" class="l2d-cs-btn" id="l2d-cs-pin">⭐ 钉上本命 C 位</button>' +
          '<button type="button" class="l2d-cs-btn ghost" id="l2d-cs-close">收下继续</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);
    if (overlay.showModal) {
      try { overlay.showModal(); } catch (e) { overlay.setAttribute('open', ''); }
    } else {
      overlay.setAttribute('open', '');
    }

    var img = overlay.querySelector('#l2d-cs-img');
    img.onerror = function () { img.src = GAL_BASE + cfg.file; };

    requestAnimationFrame(function () { overlay.classList.add('active'); });

    overlay.querySelector('#l2d-cs-open').addEventListener('click', function () {
      closeCutsceneOverlay(overlay);
      openL2DStage(cfg.id);
    });
    overlay.querySelector('#l2d-cs-pin').addEventListener('click', function () {
      pinToPedestal(cfg.id);
    });
    overlay.querySelector('#l2d-cs-close').addEventListener('click', function () {
      closeCutsceneOverlay(overlay);
    });
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeCutsceneOverlay(overlay);
    });
    overlay.addEventListener('cancel', function () {
      closeCutsceneOverlay(overlay);
    });
  }

  /* ========================================================================
     2. 隐藏动态卡面鉴赏台 (原生 <dialog> 顶层，纯净玩家界面)
     ======================================================================== */
  var currentId = 'xiangsu-monv';
  var quoteIdx = 0;

  function openL2DStage(id) {
    if (id && L2D_MAP[id]) currentId = id;
    var cfg = L2D_MAP[currentId] || L2D_CATALOG[0];
    var modal = document.getElementById('l2d-stage-modal');
    if (!modal) {
      modal = document.createElement('dialog');
      modal.id = 'l2d-stage-modal';
      modal.className = 'l2d-modal-backdrop';
      modal.setAttribute('aria-label', '隐藏动态卡面鉴赏台');
      modal.innerHTML =
        '<div class="l2d-modal-card">' +
          '<div class="l2d-modal-head">' +
            '<div>' +
              '<span class="l2d-pill-badge" id="l2d-tag">HIDDEN DYNAMIC</span>' +
              '<h3 id="l2d-title">隐藏动态卡面</h3>' +
            '</div>' +
            '<button type="button" class="l2d-close-btn" id="l2d-close" aria-label="关闭">✕</button>' +
          '</div>' +
          '<div class="l2d-tabs" id="l2d-tabs"></div>' +
          '<div class="l2d-stage-wrap" id="l2d-stage-wrap">' +
            '<img id="l2d-fallback-img" alt="" style="display:block;width:100%;max-height:56vh;object-fit:contain;background:#090d1e;">' +
            '<div class="l2d-speech-bubble" id="l2d-speech">点击画面切换台词 ✨</div>' +
            '<span class="l2d-lock-banner" id="l2d-lock-banner"></span>' +
          '</div>' +
          '<div class="l2d-controls">' +
            '<span class="l2d-tip">✨ 点击画面切换台词 · 隐藏动态限定</span>' +
            '<div class="l2d-btn-group">' +
              '<button type="button" class="l2d-ctrl-btn" id="l2d-pin-btn">⭐ 钉上本命 C 位</button>' +
              '<button type="button" class="l2d-ctrl-btn active" id="l2d-replay-cs">🎬 播放觉醒演出</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);

      modal.addEventListener('click', function (e) { if (e.target === modal) closeL2DStage(); });
      modal.addEventListener('cancel', function (e) { e.preventDefault(); closeL2DStage(); });
      modal.querySelector('#l2d-close').addEventListener('click', closeL2DStage);

      modal.querySelector('#l2d-pin-btn').addEventListener('click', function () {
        pinToPedestal(currentId);
      });

      modal.querySelector('#l2d-replay-cs').addEventListener('click', function () {
        closeL2DStage();
        playHiddenAwakeningCutscene(L2D_MAP[currentId] || L2D_CATALOG[0]);
      });

      var stageWrap = modal.querySelector('#l2d-stage-wrap');
      stageWrap.addEventListener('click', function () {
        var c = L2D_MAP[currentId] || L2D_CATALOG[0];
        quoteIdx = (quoteIdx + 1) % c.quotes.length;
        var bubble = document.getElementById('l2d-speech');
        if (bubble) {
          bubble.textContent = c.quotes[quoteIdx];
          bubble.classList.remove('pop');
          void bubble.offsetWidth;
          bubble.classList.add('pop');
        }
      });
    }

    renderL2DTabs();
    selectL2DCharacter(cfg.id);
    if (!modal.open) {
      if (modal.showModal) {
        try { modal.showModal(); } catch (e) { modal.setAttribute('open', ''); }
      } else {
        modal.setAttribute('open', '');
      }
    }
    modal.classList.add('open');
  }

  function closeL2DStage() {
    var modal = document.getElementById('l2d-stage-modal');
    if (modal) {
      modal.classList.remove('open');
      try { if (modal.open && modal.close) modal.close(); } catch (e) { modal.removeAttribute('open'); }
    }
  }

  function renderL2DTabs() {
    var tabs = document.getElementById('l2d-tabs');
    if (!tabs) return;
    var unlocked = getUnlocked();
    tabs.innerHTML = L2D_CATALOG.map(function (c) {
      var isU = unlocked.indexOf(c.id) !== -1;
      return '<button type="button" class="l2d-tab-btn' + (c.id === currentId ? ' active' : '') + '" data-id="' + c.id + '">' +
        (isU ? '✨ ' : '🔒 ') + c.baseTitle +
      '</button>';
    }).join('');
    tabs.querySelectorAll('.l2d-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { selectL2DCharacter(btn.dataset.id); });
    });
  }

  function selectL2DCharacter(id) {
    currentId = id;
    var cfg = L2D_MAP[id] || L2D_CATALOG[0];
    var unlocked = getUnlocked().indexOf(id) !== -1;

    var tagEl = document.getElementById('l2d-tag');
    var titleEl = document.getElementById('l2d-title');
    var speechEl = document.getElementById('l2d-speech');
    var lockEl = document.getElementById('l2d-lock-banner');
    var img = document.getElementById('l2d-fallback-img');

    if (tagEl) {
      tagEl.textContent = cfg.tag;
      tagEl.style.borderColor = cfg.themeColor;
    }
    if (titleEl) titleEl.textContent = cfg.title;
    if (speechEl) speechEl.textContent = cfg.quotes[0];
    if (lockEl) {
      lockEl.textContent = unlocked ? '✨ 已通过祈愿觉醒 · 隐藏动态款' : '🔍 预览中 · 抽中该卡翻开即触发觉醒演出';
      lockEl.classList.toggle('unlocked', unlocked);
    }
    if (img) {
      img.onerror = function () { img.src = GAL_BASE + cfg.file; };
      img.src = getLiveUrl(cfg);
    }

    document.querySelectorAll('.l2d-tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.id === id);
    });
  }

  /* ========================================================================
     3. 动态挂载监听（适配 gacha.js 懒创建的 #wish-grid 与 #lightbox）
     ======================================================================== */
  var wishGridHooked = false;
  var lightboxHooked = false;

  function processWishCards(grid) {
    var cards = grid.querySelectorAll('.pull-card:not([data-l2d-checked])');
    if (!cards.length) return;
    var batchPlayed = false;

    cards.forEach(function (card) {
      card.setAttribute('data-l2d-checked', '1');
      var id = card.getAttribute('data-id');
      if (!id || !L2D_MAP[id]) return;

      var cfg = L2D_MAP[id];
      var isFirstTime = getUnlocked().indexOf(id) === -1;
      if (isFirstTime || Math.random() < 0.45) {
        card.classList.add('l2d-hidden-pull');
        var badge = card.querySelector('.rarity-badge');
        if (badge) {
          badge.textContent = '✦ 动态隐藏';
          badge.className = 'rarity-badge rarity-L2D';
        }
        var frontImg = card.querySelector('.pull-front img');
        if (frontImg) frontImg.src = getLiveUrl(cfg);

        unlockL2D(id);
        upgradeDynamicCardsInDOM();

        var triggered = false;
        var flipObs = new MutationObserver(function () {
          if (!triggered && card.classList.contains('flipped')) {
            triggered = true;
            flipObs.disconnect();
            if (!batchPlayed) {
              batchPlayed = true;
              setTimeout(function () { playHiddenAwakeningCutscene(cfg); }, 260);
            }
          }
        });
        flipObs.observe(card, { attributes: true, attributeFilter: ['class'] });

        card.addEventListener('click', function (ev) {
          if (card.classList.contains('flipped')) {
            ev.stopImmediatePropagation();
            openL2DStage(id);
          }
        }, true);
      }
    });
  }

  function attachWishGridObserver(grid) {
    if (!grid || wishGridHooked) return;
    wishGridHooked = true;
    processWishCards(grid);
    var obs = new MutationObserver(function () { processWishCards(grid); });
    obs.observe(grid, { childList: true });
  }

  function attachLightboxObserver(lb) {
    if (!lb || lightboxHooked) return;
    lightboxHooked = true;
    function syncBtn() {
      var img = lb.querySelector('#lightbox-img');
      if (!img) return;
      var src = img.getAttribute('src') || '';
      var matched = null;
      L2D_CATALOG.forEach(function (c) {
        if (src.indexOf(c.file) !== -1 || src.indexOf(c.gif) !== -1) matched = c;
      });
      var existing = document.getElementById('lb-l2d-btn');
      if (!matched) {
        if (existing) existing.style.display = 'none';
        return;
      }
      if (!existing) {
        var bar = lb.querySelector('.lb-tools') || lb.querySelector('.lb-caption') || lb;
        existing = document.createElement('button');
        existing.type = 'button';
        existing.id = 'lb-l2d-btn';
        existing.className = 'pill-btn l2d-lb-trigger';
        bar.appendChild(existing);
      }
      existing.style.display = 'inline-flex';
      existing.textContent = '✨ 查看动态隐藏款';
      existing.onclick = function (e) {
        e.stopPropagation();
        openL2DStage(matched.id);
      };
    }
    syncBtn();
    var obs = new MutationObserver(syncBtn);
    obs.observe(lb, { attributes: true, subtree: true, attributeFilter: ['src', 'class', 'open'] });
  }

  function watchLazyModals() {
    var existingGrid = document.getElementById('wish-grid');
    if (existingGrid) attachWishGridObserver(existingGrid);
    var existingLb = document.getElementById('lightbox');
    if (existingLb) attachLightboxObserver(existingLb);

    var bodyObs = new MutationObserver(function () {
      if (!wishGridHooked) {
        var g = document.getElementById('wish-grid');
        if (g) attachWishGridObserver(g);
      }
      if (!lightboxHooked) {
        var l = document.getElementById('lightbox');
        if (l) attachLightboxObserver(l);
      }
      if (wishGridHooked && lightboxHooked) bodyObs.disconnect();
    });
    bodyObs.observe(document.body, { childList: true, subtree: true });
  }

  function mountDockEntry() {
    var dock = document.querySelector('.v7-dock');
    if (!dock || document.getElementById('dock-l2d-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'dock-l2d-btn';
    btn.className = 'dock-btn';
    btn.innerHTML = '✨ 动态隐藏';
    btn.title = '打开隐藏动态卡面鉴赏台与觉醒演出';
    btn.addEventListener('click', function () { openL2DStage(currentId); });
    dock.appendChild(btn);
  }

  function boot() {
    watchLazyModals();
    mountDockEntry();
    upgradeDynamicCardsInDOM();
    setTimeout(function () { mountDockEntry(); upgradeDynamicCardsInDOM(); }, 700);
    window.ZEZEZE_L2D = {
      open: openL2DStage,
      playCutscene: function (id) { playHiddenAwakeningCutscene(L2D_MAP[id] || L2D_CATALOG[0]); },
      catalog: L2D_CATALOG,
      getUnlocked: getUnlocked
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
