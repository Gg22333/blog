/* ==========================================================================
   zezeze · 夜航祈愿画廊 v6.0 星轨典藏版 — 创意交互引擎 (assets/gacha.js)
   包含：
   1. 三卡池实时切换 + SP/SSR/SR/R 四级概率与保底引擎 + 本地持久化
   2. 划开星轨封条 (Swipe-to-Tear) 拆包交互 + 全屏流星过场 + 3D 翻牌结算
   3. 一键 Canvas 合成并下载「十连欧气战报图」PNG
   4. 本命三卡 3D 悬浮展柜（支持在图鉴/灯箱随时钉选替换）
   5. 首页扇形手牌桌 + 全息 3D 彩虹镀膜倾角反光
   6. 35 幅全息集换卡图鉴 + 题材/稀有度双筛选 + 迷雾模式 + 翻背手记
   7. 自适应无裁切大图灯箱 + 2.4× 细节放大镜 + 番外小剧场联动
   8. 文章页 AI 角色命座抽卡机 + 四人配队槽 + 滚动解锁阅读成就
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA;
  if (!DATA) return;

  var rootPrefix = document.body.dataset.root || '';
  var imgBase = rootPrefix + 'assets/gallery/';
  var STORAGE_KEY = 'zezeze_gacha_state_v1';
  var SHOWCASE_KEY = 'zezeze_showcase_v1';
  var activeBannerId = (DATA.banners && DATA.banners[0] && DATA.banners[0].id) || 'standard';
  var lastPullResults = [];

  /* ---------- 状态读写 ---------- */
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : [],
          pity: typeof parsed.pity === 'number' ? parsed.pity : 0,
          pulls: typeof parsed.pulls === 'number' ? parsed.pulls : 0
        };
      }
    } catch (e) {}
    return { unlocked: [], pity: 0, pulls: 0 };
  }
  function saveState(st) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  function loadShowcase() {
    try {
      var raw = localStorage.getItem(SHOWCASE_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) return arr.slice(0, 3);
      }
    } catch (e) {}
    return (DATA.defaultShowcaseIds || ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua']).slice(0, 3);
  }
  function saveShowcase(ids) {
    try { localStorage.setItem(SHOWCASE_KEY, JSON.stringify(ids.slice(0, 3))); } catch (e) {}
  }

  var state = loadState();
  var showcaseIds = loadShowcase();

  function getActiveBanner() {
    if (!DATA.banners || !DATA.banners.length) return null;
    return DATA.banners.find(function (b) { return b.id === activeBannerId; }) || DATA.banners[0];
  }

  function updateGlobalCounters() {
    var total = DATA.artworks.length;
    var validUnlocked = state.unlocked.filter(function (id) {
      return DATA.artworks.some(function (a) { return a.id === id; });
    });
    var count = validUnlocked.length;
    var left = Math.max(1, DATA.gachaConfig.pityMax - state.pity);

    document.querySelectorAll('[data-dex-count]').forEach(function (el) {
      el.textContent = count + ' / ' + total;
    });
    document.querySelectorAll('[data-pity-left]').forEach(function (el) {
      el.textContent = left + ' 抽';
    });
    document.querySelectorAll('[data-total-pulls]').forEach(function (el) {
      el.textContent = state.pulls + ' 次';
    });
    var fill = document.getElementById('dex-progress-fill');
    if (fill) fill.style.width = Math.round((count / total) * 100) + '%';
    var pityBar = document.getElementById('pity-bar-fill');
    if (pityBar) pityBar.style.width = Math.min(100, Math.round((state.pity / DATA.gachaConfig.pityMax) * 100)) + '%';
  }

  function showMiniToast(title, desc) {
    var toast = document.getElementById('achieve-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'achieve-toast';
      toast.className = 'achieve-toast';
      toast.innerHTML =
        '<div class="achieve-icon" aria-hidden="true">✦</div>' +
        '<div class="achieve-body"><small class="achieve-badge">星轨提示</small><strong class="achieve-title"></strong><span class="achieve-desc"></span></div>';
      document.body.appendChild(toast);
    }
    toast.querySelector('.achieve-title').textContent = title;
    toast.querySelector('.achieve-desc').textContent = desc || '';
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }

  function togglePinShowcase(artId) {
    var idx = showcaseIds.indexOf(artId);
    var art = DATA.artworks.find(function (a) { return a.id === artId; });
    if (idx !== -1) {
      if (showcaseIds.length > 1) {
        showcaseIds.splice(idx, 1);
        showMiniToast('已移出本命展柜', art ? '「' + art.title + '」已取消钉选' : '');
      }
    } else {
      if (showcaseIds.length >= 3) showcaseIds.shift();
      showcaseIds.push(artId);
      showMiniToast('✦ 已钉选至本命展柜', art ? '「' + art.title + '」已陈列到首页三卡展柜' : '');
    }
    saveShowcase(showcaseIds);
    syncPinButtons();
    renderPedestal();
  }

  function syncPinButtons() {
    document.querySelectorAll('[data-pin-id]').forEach(function (btn) {
      var pinned = showcaseIds.indexOf(btn.dataset.pinId) !== -1;
      btn.classList.toggle('pinned', pinned);
      btn.textContent = pinned ? '★' : '☆';
      btn.title = pinned ? '已在本命展柜（点击移出）' : '钉选到首页本命三卡展柜';
    });
  }

  /* ---------- 深浅色（夜航深空 / 暖纸画室）切换 ---------- */
  function initTheme() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      showMiniToast(next === 'light' ? '☀ 暖纸画室模式' : '☾ 夜航深空模式', next === 'light' ? '米白画纸质感，适合白天细读' : '深空星轨全息视觉已开启');
    });
  }

  /* ---------- 全息卡牌 3D 视差与斜向镭射反光 ---------- */
  function bindHoloCards(scope) {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    (scope || document).querySelectorAll('.holo-card').forEach(function (card) {
      if (card.dataset.holoBound) return;
      card.dataset.holoBound = '1';
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--rx', ((0.5 - py) * 16).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((px - 0.5) * 16).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- 抽卡核心算法（支持多卡池 UP + SP 彩蛋卡 + 保底）---------- */
  function pickFromPool(rarity, banner) {
    var allOfRarity = DATA.artworks.filter(function (a) { return a.rarity === rarity; });
    if (banner && Array.isArray(banner.upIds) && banner.upIds.length) {
      var upOfRarity = allOfRarity.filter(function (a) { return banner.upIds.indexOf(a.id) !== -1; });
      if (upOfRarity.length && Math.random() < (DATA.gachaConfig.upBoost || 0.65)) {
        return upOfRarity[Math.floor(Math.random() * upOfRarity.length)];
      }
    }
    return allOfRarity[Math.floor(Math.random() * allOfRarity.length)] || DATA.artworks[0];
  }

  function rollOnce() {
    var banner = getActiveBanner();
    state.pulls += 1;
    state.pity += 1;
    var rarity = 'R';
    var spRate = DATA.gachaConfig.spRate || 0.06;
    if (banner && banner.id === 'craft') spRate = 0.14;

    if (state.pity >= DATA.gachaConfig.pityMax) {
      rarity = Math.random() < 0.34 ? 'SP' : 'SSR';
      state.pity = 0;
    } else {
      var roll = Math.random();
      if (roll < spRate) {
        rarity = 'SP';
        state.pity = 0;
      } else if (roll < spRate + DATA.gachaConfig.ssrRate) {
        rarity = 'SSR';
        state.pity = 0;
      } else if (roll < spRate + DATA.gachaConfig.ssrRate + DATA.gachaConfig.srRate) {
        rarity = 'SR';
      }
    }
    var card = pickFromPool(rarity, banner);
    var isNew = state.unlocked.indexOf(card.id) === -1;
    if (isNew) state.unlocked.push(card.id);
    return { card: card, isNew: isNew };
  }

  /* ---------- Canvas 一键生成「十连欧气战报图」PNG ---------- */
  function downloadLuckReport() {
    if (!lastPullResults.length) return;
    var W = 1080, H = 720;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    // 背景深空渐变
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070914');
    bg.addColorStop(0.55, '#121831');
    bg.addColorStop(1, '#1a102b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 星点
    for (var s = 0; s < 70; s++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + Math.random() * 0.55).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(Math.random() * W, Math.random() * H, 0.8 + Math.random() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    var spCount = lastPullResults.filter(function (r) { return r.card.rarity === 'SP'; }).length;
    var ssrCount = lastPullResults.filter(function (r) { return r.card.rarity === 'SSR'; }).length;
    var luckTitle = spCount >= 1 ? '✦ 炫彩天选欧皇 ✦' : (ssrCount >= 2 ? '✦ 双黄星轨猎手 ✦' : (ssrCount === 1 ? '✦ 金光闪耀收藏家 ✦' : '✦ 夜航稳健旅人 ✦'));
    var banner = getActiveBanner();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('zezeze · 夜航祈愿画廊  |  ' + (banner ? banner.tab : '常驻全图鉴'), 44, 52);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(luckTitle, 44, 98);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText('本次战果：SP × ' + spCount + '   SSR × ' + ssrCount + '   累计图鉴 ' + state.unlocked.length + ' / ' + DATA.artworks.length, 44, 130);

    var colorMap = { SP: '#f472b6', SSR: '#fbbf24', SR: '#c084fc', R: '#60a5fa' };
    var count = lastPullResults.length;
    var cols = count === 1 ? 1 : 5;
    var cw = count === 1 ? 260 : 184;
    var ch = count === 1 ? 370 : 236;
    var gapX = 18, gapY = 20;
    var startX = Math.round((W - (cols * cw + (cols - 1) * gapX)) / 2);
    var startY = 160;

    var loaded = 0;
    function finish() {
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.font = '16px sans-serif';
      ctx.fillText('zezeze.bbroot.com · ComfyUI 集换画廊战报', 44, H - 24);
      try {
        var link = document.createElement('a');
        link.download = 'zezeze-gacha-report.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        showMiniToast('📸 欧气战报已生成', '已保存为 zezeze-gacha-report.png');
      } catch (err) {
        showMiniToast('提示', '本地文件协议下浏览器可能限制导出，部署到网页后即可一键下载 PNG');
      }
    }

    lastPullResults.forEach(function (r, i) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = img.onerror = function () {
        var col = i % cols;
        var row = Math.floor(i / cols);
        var x = startX + col * (cw + gapX);
        var y = startY + row * (ch + gapY);

        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = colorMap[r.card.rarity] || '#60a5fa';
        ctx.lineWidth = r.card.rarity === 'SP' || r.card.rarity === 'SSR' ? 4 : 2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, cw, ch, 14);
        else ctx.rect(x, y, cw, ch);
        ctx.fill();
        ctx.clip();

        if (img.naturalWidth) {
          var scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
          var dw = img.naturalWidth * scale;
          var dh = img.naturalHeight * scale;
          ctx.drawImage(img, x + (cw - dw) / 2, y + (ch - dh) / 2, dw, dh);
        }

        var grad = ctx.createLinearGradient(0, y + ch - 68, 0, y + ch);
        grad.addColorStop(0, 'rgba(7,9,20,0)');
        grad.addColorStop(1, 'rgba(7,9,20,0.92)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y + ch - 68, cw, 68);

        ctx.fillStyle = colorMap[r.card.rarity] || '#60a5fa';
        ctx.fillRect(x + 10, y + 10, 48, 22);
        ctx.fillStyle = '#0b0d17';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(r.card.rarity, x + 18, y + 26);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(r.card.title, x + 12, y + ch - 14);
        ctx.restore();

        ctx.strokeStyle = colorMap[r.card.rarity] || '#60a5fa';
        ctx.lineWidth = r.card.rarity === 'SP' || r.card.rarity === 'SSR' ? 3 : 1.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, cw, ch, 14);
        else ctx.rect(x, y, cw, ch);
        ctx.stroke();

        loaded += 1;
        if (loaded === count) finish();
      };
      img.src = imgBase + r.card.file;
    });
  }

  /* ---------- 全屏祈愿（划开星轨封条 + 流星过场 + 3D 翻牌弹窗）---------- */
  function ensureGachaModal() {
    var modal = document.getElementById('gacha-modal');
    if (modal) return modal;
    modal = document.createElement('dialog');
    modal.id = 'gacha-modal';
    modal.className = 'gacha-modal';
    modal.innerHTML =
      '<div class="pack-tear-stage" id="pack-tear-stage">' +
        '<div class="pack-envelope" id="pack-envelope">' +
          '<span class="pack-envelope-badge" id="pack-badge">✦ 星轨限定卡包</span>' +
          '<h3 id="pack-title">星轨封条已就绪</h3>' +
          '<p>向右划开闪光封条，撕开本次祈愿结果</p>' +
          '<div class="tear-track" id="tear-track">' +
            '<div class="tear-progress" id="tear-progress"></div>' +
            '<div class="tear-label">向右滑动启封 ━━━▶</div>' +
            '<div class="tear-handle" id="tear-handle">✦</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="pack-quick-btn" id="pack-quick-open">直接启封 / 跳过动画 →</button>' +
      '</div>' +
      '<div class="wish-cinema" id="wish-cinema">' +
        '<div class="meteor-track" id="meteor-track"></div>' +
        '<button type="button" class="wish-skip" id="wish-skip">跳过动画 →</button>' +
      '</div>' +
      '<div class="wish-results-wrap">' +
        '<div class="wish-header">' +
          '<h2 id="wish-title">✦ 祈愿结果</h2>' +
          '<p id="wish-subtitle">点击卡牌翻开画作，翻开后可点击查看大图</p>' +
        '</div>' +
        '<div class="wish-grid" id="wish-grid"></div>' +
        '<div class="wish-footer">' +
          '<button type="button" class="btn-wish btn-wish-1" id="wish-flip-all">一键全部翻开</button>' +
          '<button type="button" class="btn-wish btn-wish-ghost" id="wish-export-png">📸 保存欧气战报</button>' +
          '<button type="button" class="btn-wish btn-wish-10" id="wish-again">✦ 再来十连</button>' +
          '<button type="button" class="btn-wish btn-wish-ghost" id="wish-close">收进图鉴</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.querySelector('#wish-skip').addEventListener('click', function () {
      modal.querySelector('#wish-cinema').classList.add('done');
    });
    modal.querySelector('#wish-flip-all').addEventListener('click', function () {
      modal.querySelectorAll('.pull-card').forEach(function (c, idx) {
        setTimeout(function () { c.classList.add('flipped'); }, idx * 50);
      });
    });
    modal.querySelector('#wish-export-png').addEventListener('click', downloadLuckReport);
    modal.querySelector('#wish-again').addEventListener('click', function () {
      runWish(10);
    });
    modal.querySelector('#wish-close').addEventListener('click', function () {
      modal.close();
      syncGalleryLocks();
    });

    // 绑定划开封条手势
    var track = modal.querySelector('#tear-track');
    var handle = modal.querySelector('#tear-handle');
    var prog = modal.querySelector('#tear-progress');
    var dragging = false;

    function updateTear(clientX) {
      var rect = track.getBoundingClientRect();
      var maxX = rect.width - 50;
      var x = Math.max(0, Math.min(maxX, clientX - rect.left - 25));
      var pct = maxX > 0 ? x / maxX : 1;
      handle.style.left = (4 + x) + 'px';
      prog.style.width = Math.round(pct * 100) + '%';
      if (pct >= 0.78) {
        dragging = false;
        if (modal._triggerReveal) modal._triggerReveal(false);
      }
    }

    track.addEventListener('pointerdown', function (e) {
      dragging = true;
      if (track.setPointerCapture) track.setPointerCapture(e.pointerId);
      updateTear(e.clientX);
    });
    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      updateTear(e.clientX);
    });
    track.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false;
      handle.style.left = '4px';
      prog.style.width = '0%';
    });
    modal.querySelector('#pack-quick-open').addEventListener('click', function () {
      if (modal._triggerReveal) modal._triggerReveal(true);
    });

    return modal;
  }

  function runWish(count) {
    var modal = ensureGachaModal();
    var results = [];
    for (var i = 0; i < count; i++) results.push(rollOnce());
    lastPullResults = results;
    saveState(state);
    updateGlobalCounters();

    var hasSP = results.some(function (r) { return r.card.rarity === 'SP'; });
    var hasSSR = results.some(function (r) { return r.card.rarity === 'SSR'; });
    var hasSR = results.some(function (r) { return r.card.rarity === 'SR'; });
    var beamColor = hasSP ? '#f472b6' : (hasSSR ? '#fbbf24' : (hasSR ? '#c084fc' : '#60a5fa'));

    var tearStage = modal.querySelector('#pack-tear-stage');
    var env = modal.querySelector('#pack-envelope');
    var handle = modal.querySelector('#tear-handle');
    var prog = modal.querySelector('#tear-progress');
    var banner = getActiveBanner();
    env.style.setProperty('--pack-glow', beamColor);
    env.style.setProperty('--pack-shadow', hasSP ? 'rgba(244,114,182,0.5)' : (hasSSR ? 'rgba(251,191,36,0.45)' : 'rgba(96,165,250,0.35)'));
    modal.querySelector('#pack-badge').textContent = '✦ ' + (banner ? banner.tab : '夜航卡池') + ' · ' + (count === 10 ? '十连星轨包' : '单抽星轨包');
    modal.querySelector('#pack-title').textContent = hasSP ? '卡封隐约透出炫彩虹光…' : (hasSSR ? '卡封边缘正在泛起金光！' : '星轨封条已就绪');
    handle.style.left = '4px';
    prog.style.width = '0%';
    tearStage.classList.remove('torn');

    var cinema = modal.querySelector('#wish-cinema');
    var track = modal.querySelector('#meteor-track');
    cinema.classList.remove('done');
    track.innerHTML = '';

    var grid = modal.querySelector('#wish-grid');
    grid.classList.toggle('single', count === 1);
    var titleEl = modal.querySelector('#wish-title');
    titleEl.textContent = hasSP ? '✦ 炫彩降临！抽出隐藏 SP 彩蛋卡！' : (hasSSR ? '✦ 金光出货！限定 SSR 降临' : (hasSR ? '✦ 紫光闪烁！获得 SR 画作' : '✦ 祈愿达成'));

    var borderMap = { SP: '#f472b6', SSR: '#fbbf24', SR: '#c084fc', R: '#60a5fa' };
    var glowMap = { SP: 'rgba(244,114,182,0.62)', SSR: 'rgba(251,191,36,0.55)', SR: 'rgba(192,132,252,0.5)', R: 'rgba(96,165,250,0.4)' };

    grid.innerHTML = results.map(function (r, idx) {
      var c = r.card;
      return (
        '<div class="pull-card" data-idx="' + idx + '" data-id="' + c.id + '" style="--card-border:' + borderMap[c.rarity] + ';--card-glow:' + glowMap[c.rarity] + '">' +
          '<div class="pull-card-inner">' +
            '<div class="pull-back">' +
              '<div class="star-sigil">✦</div>' +
              '<span>' + c.rarity + '</span>' +
            '</div>' +
            '<div class="pull-front">' +
              '<span class="rarity-badge rarity-' + c.rarity + '">' + c.rarity + '</span>' +
              (r.isNew ? '<span class="pull-new">NEW</span>' : '') +
              '<img src="' + imgBase + c.file + '" alt="' + c.title + '">' +
              '<div class="pull-caption">' + c.title + '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    grid.querySelectorAll('.pull-card').forEach(function (el) {
      el.addEventListener('click', function () {
        if (!el.classList.contains('flipped')) {
          el.classList.add('flipped');
        } else {
          var art = DATA.artworks.find(function (a) { return a.id === el.dataset.id; });
          if (art) openLightboxById(art.id);
        }
      });
    });

    modal._triggerReveal = function (skipAll) {
      tearStage.classList.add('torn');
      if (window.zezezePlaySound) window.zezezePlaySound(hasSP || hasSSR ? 'SSR' : (hasSR ? 'SR' : 'R'));
      if (skipAll) {
        cinema.classList.add('done');
        if (count === 1) {
          var first = grid.querySelector('.pull-card');
          if (first) first.classList.add('flipped');
        }
        return;
      }
      track.innerHTML = '<div class="meteor-beam" style="--beam-color:' + beamColor + '"></div>';
      setTimeout(function () {
        cinema.classList.add('done');
        if (count === 1) {
          setTimeout(function () {
            var first = grid.querySelector('.pull-card');
            if (first) first.classList.add('flipped');
          }, 160);
        }
      }, 860);
    };

    if (!modal.open) {
      if (modal.showModal) modal.showModal(); else modal.setAttribute('open', '');
    }
  }

  /* ---------- 本命三卡 3D 悬浮展柜 ---------- */
  function renderPedestal() {
    var grid = document.getElementById('pedestal-grid');
    if (!grid) return;
    var items = showcaseIds.map(function (id) {
      return DATA.artworks.find(function (a) { return a.id === id; });
    }).filter(Boolean);
    while (items.length < 3) {
      var fallback = DATA.artworks.find(function (a) { return items.indexOf(a) === -1; });
      if (!fallback) break;
      items.push(fallback);
    }

    grid.innerHTML = items.map(function (art, idx) {
      var slotLabel = idx === 1 ? 'C 位主推' : (idx === 0 ? '左侧展位' : '右侧展位');
      return (
        '<div class="pedestal-slot' + (idx === 1 ? ' center-slot' : '') + '">' +
          '<div class="holo-card pedestal-card" data-rarity="' + art.rarity + '" data-id="' + art.id + '">' +
            '<div class="holo-card-inner">' +
              '<div class="holo-face">' +
                '<span class="rarity-badge rarity-' + art.rarity + '">' + art.rarity + '</span>' +
                (art.styleTag ? '<span class="style-chip">' + art.styleTag + '</span>' : '') +
                '<img src="' + imgBase + art.file + '" alt="' + art.desc + '" loading="lazy">' +
                '<div class="holo-sheen"></div>' +
                '<div class="card-meta-bar"><h3><span>' + art.title + '</span><small>#' + art.no + '</small></h3></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pedestal-base"><strong>' + slotLabel + '</strong><span>' + (art.styleTag || art.rarity) + '</span></div>' +
        '</div>'
      );
    }).join('');

    grid.querySelectorAll('.pedestal-card').forEach(function (card) {
      card.addEventListener('click', function () { openLightboxById(card.dataset.id); });
    });
    bindHoloCards(grid);
  }

  /* ---------- 首页：多卡池祈愿台 + 扇形手牌桌 ---------- */
  function initHomePage() {
    var bannerCard = document.getElementById('banner-card');
    if (!bannerCard) return;

    var tabsWrap = document.getElementById('banner-tabs');
    var eyebrowEl = document.getElementById('banner-eyebrow');
    var titleEl = document.getElementById('banner-title');
    var subEl = document.getElementById('banner-sub');
    var thumbsWrap = document.getElementById('banner-thumbs');
    var fanDeck = document.getElementById('fan-deck');

    function mountBanner(bannerId) {
      activeBannerId = bannerId;
      var b = getActiveBanner();
      var featuredIds = (b && b.featuredIds) || DATA.featuredBannerIds;
      var featured = featuredIds.map(function (id) {
        return DATA.artworks.find(function (a) { return a.id === id; });
      }).filter(Boolean);

      if (b) {
        if (eyebrowEl) eyebrowEl.textContent = b.badge;
        if (titleEl) titleEl.innerHTML = b.title.replace(/\n/g, '<br>');
        if (subEl) subEl.textContent = b.sub;
      }

      if (tabsWrap) {
        tabsWrap.querySelectorAll('.banner-tab').forEach(function (btn) {
          btn.classList.toggle('active', btn.dataset.banner === activeBannerId);
        });
      }

      function renderBannerCard(idx) {
        var art = featured[idx] || featured[0];
        if (!art) return;
        bannerCard.dataset.rarity = art.rarity;
        bannerCard.innerHTML =
          '<div class="holo-card-inner">' +
            '<div class="holo-face">' +
              '<span class="rarity-badge rarity-' + art.rarity + '">' + art.rarity + ' · UP</span>' +
              (art.styleTag ? '<span class="style-chip">' + art.styleTag + '</span>' : '') +
              '<img src="' + imgBase + art.file + '" alt="' + art.desc + '">' +
              '<div class="holo-sheen"></div>' +
              '<div class="card-meta-bar">' +
                '<h3><span>' + art.title + '</span><small>#' + art.no + '</small></h3>' +
                '<p>' + art.note + '</p>' +
              '</div>' +
            '</div>' +
          '</div>';
        bannerCard.onclick = function () { openLightboxById(art.id); };

        if (thumbsWrap) {
          thumbsWrap.querySelectorAll('.banner-thumb').forEach(function (btn, i) {
            btn.classList.toggle('active', i === idx);
          });
        }
      }

      if (thumbsWrap) {
        thumbsWrap.innerHTML = featured.map(function (art, i) {
          return '<button type="button" class="banner-thumb' + (i === 0 ? ' active' : '') + '" title="预览：' + art.title + '"><img src="' + imgBase + art.file + '" alt="' + art.title + '"></button>';
        }).join('');
        thumbsWrap.querySelectorAll('.banner-thumb').forEach(function (btn, i) {
          btn.addEventListener('click', function () { renderBannerCard(i); });
        });
      }
      renderBannerCard(0);

      if (fanDeck) {
        var mid = (featured.length - 1) / 2;
        fanDeck.innerHTML = featured.map(function (art, i) {
          var offset = (i - mid).toFixed(1);
          var abs = Math.abs(i - mid).toFixed(1);
          return (
            '<div class="fan-card holo-card" data-rarity="' + art.rarity + '" data-id="' + art.id + '" style="--offset:' + offset + ';--abs:' + abs + '">' +
              '<div class="holo-card-inner">' +
                '<div class="holo-face">' +
                  '<span class="rarity-badge rarity-' + art.rarity + '">' + art.rarity + '</span>' +
                  '<img src="' + imgBase + art.file + '" alt="' + art.desc + '" loading="lazy">' +
                  '<div class="holo-sheen"></div>' +
                  '<div class="card-meta-bar"><h3>' + art.title + '</h3></div>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('');
        fanDeck.querySelectorAll('.fan-card').forEach(function (c) {
          c.addEventListener('click', function () { openLightboxById(c.dataset.id); });
        });
        bindHoloCards(fanDeck);
      }
    }

    if (tabsWrap && DATA.banners) {
      tabsWrap.innerHTML = DATA.banners.map(function (b, i) {
        return '<button type="button" class="banner-tab' + (i === 0 ? ' active' : '') + '" data-banner="' + b.id + '" role="tab">' + b.tab + '</button>';
      }).join('');
      tabsWrap.querySelectorAll('.banner-tab').forEach(function (btn) {
        btn.addEventListener('click', function () { mountBanner(btn.dataset.banner); });
      });
    }

    mountBanner(activeBannerId);
    renderPedestal();

    var w1 = document.getElementById('wish-btn-1');
    var w10 = document.getElementById('wish-btn-10');
    if (w1) w1.addEventListener('click', function () { runWish(1); });
    if (w10) w10.addEventListener('click', function () { runWish(10); });

    bindHoloCards(document);
  }

  /* ---------- 作品集页：35 张全息集换卡 + 双筛选 + 本命钉选 ---------- */
  function syncGalleryLocks() {
    var grid = document.getElementById('dex-grid');
    if (!grid) return;
    grid.querySelectorAll('.dex-card-wrap').forEach(function (wrap) {
      var unlocked = state.unlocked.indexOf(wrap.dataset.id) !== -1;
      wrap.classList.toggle('locked', !unlocked);
    });
    updateGlobalCounters();
  }

  function initGalleryPage() {
    var grid = document.getElementById('dex-grid');
    if (!grid) return;

    grid.innerHTML = DATA.artworks.map(function (art) {
      var isUnlocked = state.unlocked.indexOf(art.id) !== -1;
      var isPinned = showcaseIds.indexOf(art.id) !== -1;
      var catName = DATA.categories[art.category] || '精选';
      return (
        '<div class="dex-card-wrap' + (isUnlocked ? '' : ' locked') + '" id="shot-' + art.id + '" data-id="' + art.id + '" data-category="' + art.category + '" data-rarity="' + art.rarity + '">' +
          '<div class="dex-flipper">' +
            '<div class="dex-front holo-card" data-rarity="' + art.rarity + '">' +
              '<div class="holo-card-inner">' +
                '<div class="holo-face">' +
                  '<span class="rarity-badge rarity-' + art.rarity + '">' + art.rarity + '</span>' +
                  '<button type="button" class="card-pin-btn' + (isPinned ? ' pinned' : '') + '" data-pin-id="' + art.id + '" title="钉选到首页本命三卡展柜" aria-label="钉选到本命展柜">' + (isPinned ? '★' : '☆') + '</button>' +
                  '<button type="button" class="card-flip-btn" title="翻转查看画作档案" aria-label="翻转查看画作档案">↻</button>' +
                  (art.styleTag ? '<span class="style-chip">' + art.styleTag + '</span>' : '') +
                  '<img src="' + imgBase + art.file + '" alt="' + art.desc + '" width="' + art.w + '" height="' + art.h + '" loading="lazy" decoding="async">' +
                  '<div class="holo-sheen"></div>' +
                  '<div class="card-meta-bar">' +
                    '<h3><span>' + art.title + '</span><small>#' + art.no + '</small></h3>' +
                  '</div>' +
                  '<div class="dex-lock-mask">' +
                    '<strong>? ? ?</strong>' +
                    '<span>迷雾封印中 · 抽卡解锁或切回全览</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="dex-back">' +
              '<div>' +
                '<span class="rarity-badge rarity-' + art.rarity + '" style="position:static;display:inline-block">' + art.rarity + ' · #' + art.no + '</span>' +
                '<h3>' + art.title + '</h3>' +
                '<p>' + art.desc + '</p>' +
                '<div class="dex-note"><strong>画师手记：</strong>' + art.note + '<br><small style="opacity:.7">分类：' + catName + ' · 风格：' + (art.styleTag || '精选') + ' · 尺寸：' + art.w + '×' + art.h + '</small></div>' +
              '</div>' +
              '<div class="dex-back-actions">' +
                '<button type="button" class="pill-btn gold dex-zoom-btn">查看大图</button>' +
                '<button type="button" class="pill-btn dex-unflip-btn">翻回正面</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    grid.querySelectorAll('.dex-card-wrap').forEach(function (wrap) {
      var front = wrap.querySelector('.dex-front');
      var flipBtn = wrap.querySelector('.card-flip-btn');
      var pinBtn = wrap.querySelector('.card-pin-btn');
      var unflipBtn = wrap.querySelector('.dex-unflip-btn');
      var zoomBtn = wrap.querySelector('.dex-zoom-btn');

      pinBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        togglePinShowcase(wrap.dataset.id);
      });
      flipBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        wrap.classList.add('show-back');
      });
      unflipBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        wrap.classList.remove('show-back');
      });
      zoomBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openLightboxById(wrap.dataset.id);
      });
      front.addEventListener('click', function () {
        if (grid.classList.contains('fog-mode') && wrap.classList.contains('locked')) {
          runWish(1);
          return;
        }
        openLightboxById(wrap.dataset.id);
      });
    });

    // 题材 + 稀有度双维度筛选
    var curCat = 'all', curRarity = 'all';
    function applyFilters() {
      grid.querySelectorAll('.dex-card-wrap').forEach(function (w) {
        var okCat = curCat === 'all' || w.dataset.category === curCat;
        var okRar = curRarity === 'all' || w.dataset.rarity === curRarity;
        w.classList.toggle('hidden', !(okCat && okRar));
      });
    }
    document.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-filter]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        curCat = btn.dataset.filter;
        applyFilters();
      });
    });
    document.querySelectorAll('[data-rfilter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-rfilter]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        curRarity = btn.dataset.rfilter;
        applyFilters();
      });
    });

    var fogBtn = document.getElementById('toggle-fog');
    if (fogBtn) {
      fogBtn.addEventListener('click', function () {
        var on = grid.classList.toggle('fog-mode');
        fogBtn.classList.toggle('active', on);
        fogBtn.textContent = on ? '✦ 迷雾收集：开' : '迷雾收集：关';
      });
    }

    var dexWish = document.getElementById('dex-wish-10');
    if (dexWish) dexWish.addEventListener('click', function () { runWish(10); });

    var unlockAll = document.getElementById('dex-unlock-all');
    if (unlockAll) {
      unlockAll.addEventListener('click', function () {
        state.unlocked = DATA.artworks.map(function (a) { return a.id; });
        saveState(state);
        syncGalleryLocks();
        showMiniToast('✦ 全图鉴已解锁', '35 幅画作已全部点亮');
      });
    }

    bindHoloCards(grid);
  }

  /* ---------- 大图灯箱（全站通用 + 2.4× 细节放大镜 + 设为本命）---------- */
  var lbItems = [];
  var lbCur = 0;
  var loupeOn = false;

  function ensureLightbox() {
    var lb = document.getElementById('lightbox');
    if (lb) return lb;
    lb = document.createElement('dialog');
    lb.id = 'lightbox';
    lb.className = 'lightbox';
    lb.innerHTML =
      '<span class="lb-counter" id="lightbox-counter">1 / 1</span>' +
      '<div class="lb-toolbar">' +
        '<button type="button" class="lb-tool-btn" id="lb-loupe-btn">🔍 放大镜：关</button>' +
        '<button type="button" class="lb-tool-btn" id="lb-pin-btn">☆ 设为本命</button>' +
      '</div>' +
      '<button class="lb-close" type="button" aria-label="关闭">×</button>' +
      '<button class="lb-nav lb-prev" type="button" aria-label="上一张">‹</button>' +
      '<figure class="lb-figure">' +
        '<div class="lb-img-stage">' +
          '<img id="lightbox-img" alt="" title="点击放大/还原">' +
        '</div>' +
        '<figcaption><span id="lightbox-cap"></span><span id="lightbox-desc" class="lb-desc"></span></figcaption>' +
      '</figure>' +
      '<button class="lb-nav lb-next" type="button" aria-label="下一张">›</button>' +
      '<div class="lb-loupe" id="lb-loupe"></div>';
    document.body.appendChild(lb);

    var img = lb.querySelector('#lightbox-img');
    var loupe = lb.querySelector('#lb-loupe');
    var loupeBtn = lb.querySelector('#lb-loupe-btn');
    var pinBtn = lb.querySelector('#lb-pin-btn');

    function setLoupe(on) {
      loupeOn = on;
      loupeBtn.classList.toggle('active', on);
      loupeBtn.textContent = on ? '🔍 放大镜：开' : '🔍 放大镜：关';
      if (!on) loupe.classList.remove('visible');
    }

    loupeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setLoupe(!loupeOn);
    });

    pinBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var item = lbItems[lbCur];
      if (!item || !item.id) return;
      togglePinShowcase(item.id);
      var pinned = showcaseIds.indexOf(item.id) !== -1;
      pinBtn.classList.toggle('active', pinned);
      pinBtn.textContent = pinned ? '★ 已设本命' : '☆ 设为本命';
    });

    img.addEventListener('pointermove', function (e) {
      if (!loupeOn) return;
      var rect = img.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        loupe.classList.remove('visible');
        return;
      }
      var zoom = 2.4;
      loupe.style.backgroundImage = 'url("' + img.src + '")';
      loupe.style.backgroundSize = (rect.width * zoom) + 'px ' + (rect.height * zoom) + 'px';
      loupe.style.backgroundPosition = (-(x * zoom - 98)) + 'px ' + (-(y * zoom - 98)) + 'px';
      loupe.style.left = (e.clientX - 98) + 'px';
      loupe.style.top = (e.clientY - 98) + 'px';
      loupe.classList.add('visible');
    });
    img.addEventListener('pointerleave', function () {
      loupe.classList.remove('visible');
    });

    img.addEventListener('click', function (e) { e.stopPropagation(); img.classList.toggle('zoomed'); });
    lb.querySelector('.lb-close').addEventListener('click', function () { setLoupe(false); lb.close(); });
    lb.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); showLb(lbCur - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); showLb(lbCur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) { setLoupe(false); lb.close(); } });

    document.addEventListener('keydown', function (e) {
      if (!lb.open) return;
      if (e.key === 'ArrowLeft') showLb(lbCur - 1);
      if (e.key === 'ArrowRight') showLb(lbCur + 1);
      if (e.key === 'Escape') { setLoupe(false); lb.close(); }
    });
    return lb;
  }

  function showLb(idx) {
    var lb = ensureLightbox();
    if (!lbItems.length) return;
    lbCur = (idx + lbItems.length) % lbItems.length;
    var item = lbItems[lbCur];
    var img = lb.querySelector('#lightbox-img');
    img.classList.remove('zoomed');
    img.src = item.src;
    img.alt = item.desc || item.title;
    lb.querySelector('#lightbox-cap').textContent = item.title;
    lb.querySelector('#lightbox-desc').textContent = item.desc || '';
    lb.querySelector('#lightbox-counter').textContent = (lbCur + 1) + ' / ' + lbItems.length;

    var pinBtn = lb.querySelector('#lb-pin-btn');
    if (pinBtn) {
      if (item.id) {
        pinBtn.style.display = '';
        var pinned = showcaseIds.indexOf(item.id) !== -1;
        pinBtn.classList.toggle('active', pinned);
        pinBtn.textContent = pinned ? '★ 已设本命' : '☆ 设为本命';
      } else {
        pinBtn.style.display = 'none';
      }
    }
  }

  function openLightboxById(id) {
    lbItems = DATA.artworks.map(function (a) {
      return {
        id: a.id,
        src: imgBase + a.file,
        title: '[' + a.rarity + '] ' + a.title + (a.styleTag ? ' · ' + a.styleTag : ''),
        desc: a.desc + ' — ' + a.note
      };
    });
    var idx = DATA.artworks.findIndex(function (a) { return a.id === id; });
    var lb = ensureLightbox();
    showLb(idx >= 0 ? idx : 0);
    if (!lb.open) {
      if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
    }
  }

  /* ---------- 《AI 圈》番外小剧场联动 ---------- */
  function initBonusTheater() {
    var unlockBtn = document.getElementById('bonus-unlock-sp');
    var zoomBtn = document.getElementById('bonus-zoom-sp');
    var comicImg = document.getElementById('bonus-comic-img');
    if (!unlockBtn && !comicImg) return;

    function openComic() {
      openLightboxById('ai-juankuan-manhua');
    }
    if (comicImg) comicImg.addEventListener('click', openComic);
    if (zoomBtn) zoomBtn.addEventListener('click', openComic);
    if (unlockBtn) {
      if (state.unlocked.indexOf('ai-juankuan-manhua') !== -1) {
        unlockBtn.textContent = '★ 已收录 SP 图鉴';
      }
      unlockBtn.addEventListener('click', function () {
        if (state.unlocked.indexOf('ai-juankuan-manhua') === -1) {
          state.unlocked.push('ai-juankuan-manhua');
          saveState(state);
          updateGlobalCounters();
        }
        unlockBtn.textContent = '★ 已收录 SP 图鉴';
        showMiniToast('🏆 彩蛋收录：捐款通道', 'SP 五格漫画已永久点亮至全站图鉴！');
        if (window.zezezePlaySound) window.zezezePlaySound('SSR');
      });
    }
  }

  /* ---------- 文章页：AI 角色命座抽卡机 + 四人配队 + 阅读成就 ---------- */
  function initArticlePage() {
    var prose = document.querySelector('.prose');
    if (!prose) return;

    // 进度条 + 目录
    var bar = document.getElementById('progress-bar');
    var hs = Array.prototype.slice.call(prose.querySelectorAll('h2'));
    var nav = document.getElementById('toc-nav');
    if (nav && hs.length) {
      hs.forEach(function (h2, i) {
        if (!h2.id) h2.id = 's' + (i + 1);
        var a = document.createElement('a');
        a.href = '#' + h2.id;
        a.textContent = h2.textContent;
        nav.appendChild(a);
      });
    }

    // 文章内配图点击放大
    var figs = Array.prototype.slice.call(prose.querySelectorAll('.post-fig'));
    figs.forEach(function (f, i) {
      var im = f.querySelector('img');
      if (!im) return;
      im.addEventListener('click', function () {
        lbItems = figs.map(function (fg) {
          var m = fg.querySelector('img');
          var c = fg.querySelector('figcaption');
          return { src: m.currentSrc || m.src, title: c ? c.textContent : m.alt, desc: '' };
        });
        showLb(i);
        var lb = ensureLightbox();
        if (!lb.open) { if (lb.showModal) lb.showModal(); else lb.setAttribute('open', ''); }
      });
    });

    // AI 角色卡池 v8.0：本体命座 + 纯模型异格 + 平台卡面装饰 + MCP圣遗物 + 真实API账单 + 12★深渊4关 + 角色档案 + 好友PK + 持久化存档
    var AI_STORE_KEY = 'zezeze_ai_gacha_v8';
    var chars = Array.prototype.slice.call(document.querySelectorAll('.roster .char'));
    var constellations = {};
    var unlockedAlters = {};
    var activeAlter = {};
    var unlockedFrames = {};
    var equippedMcp = 'none';
    var team = [];
    var selectedSwapIdx = -1;
    var pull1 = document.getElementById('ai-pull-1');
    var pull4 = document.getElementById('ai-pull-team');
    var logEl = document.getElementById('ai-gacha-log');
    var consoleEl = document.querySelector('.ai-gacha-console');
    var slotBoxes = Array.prototype.slice.call(document.querySelectorAll('.team-slot'));
    var slotLabels = ['1号位 · 主C', '2号位 · 副C', '3号位 · 辅助拐', '4号位 · 兜底奶'];

    function unlockGlobalAch(id) {
      if (window.ZEZEZE_ACH && window.ZEZEZE_ACH.unlock) window.ZEZEZE_ACH.unlock(id);
    }

    function saveAIState() {
      try {
        localStorage.setItem(AI_STORE_KEY, JSON.stringify({
          c: constellations, ua: unlockedAlters, aa: activeAlter, uf: unlockedFrames, mcp: equippedMcp, t: team
        }));
      } catch (e) {}
    }
    function loadAIState() {
      try {
        var d = JSON.parse(localStorage.getItem(AI_STORE_KEY) || 'null');
        if (!d) return;
        constellations = d.c || {};
        unlockedAlters = d.ua || {};
        activeAlter = d.aa || {};
        unlockedFrames = d.uf || {};
        equippedMcp = d.mcp || 'none';
        team = Array.isArray(d.t) ? d.t.slice(0, 4) : [];
      } catch (e) {}
    }
    loadAIState();

    // MCP 通用圣遗物套装（全队共享）

    var ASSIST_KEY = 'zezeze_v8_assist';
    var HONORABLE_ASSISTS = {
      none:    { id: 'none',    name: '无场外助战',             stageId: '',     stageAdd: 0,  bonus: 0,   costMult: 1.0,  desc: '仅由 4 人主队出战' },
      minimax: { id: 'minimax', name: '🤝 MiniMax M4 助战',      stageId: '12-4', stageAdd: 10, bonus: 360, costMult: 0.72, desc: 'MFlashKV 极致省流：全队 API 账单 -28%，12-4 稳压 +10' },
      kling:   { id: 'kling',   name: '🤝 可灵 Kling 4.5 助战',  stageId: '12-2', stageAdd: 14, bonus: 420, costMult: 1.0,  desc: '视频独立大魔王：45 秒直出加持，12-2 短片关 +14' },
      hunyuan: { id: 'hunyuan', name: '🤝 腾讯混元 HY3D 3.6',    stageId: '12-2', stageAdd: 12, bonus: 380, costMult: 0.95, desc: '3D 8K PBR 外援：多模态创作上限拉升，12-2 +12' },
      mistral: { id: 'mistral', name: '🤝 Mistral 5 Flash 助战', stageId: '12-1', stageAdd: 11, bonus: 390, costMult: 0.90, desc: '欧洲开源小钢炮：代码与前端重构 +11，账单 -10%' },
      meta:    { id: 'meta',    name: '🤝 Meta Muse Spark 助战', stageId: '12-3', stageAdd: 10, bonus: 350, costMult: 0.92, desc: '开源基石稳压：百万上下文审计 +10，账单 -8%' },
      stepfun: { id: 'stepfun', name: '🤝 阶跃 Step 5 助战',     stageId: '12-3', stageAdd: 11, bonus: 360, costMult: 0.92, desc: '高智低耗多模态：研报与实时语音审计 +11' },
      ernie:   { id: 'ernie',   name: '🤝 百度文心 ERNIE 5.5',   stageId: '12-4', stageAdd: 10, bonus: 320, costMult: 0.82, desc: '中文搜索长窗走量：全队 API 账单 -18%，12-4 +10' }
    };
    var equippedAssist = 'none';
    try {
      var savedAssist = localStorage.getItem(ASSIST_KEY);
      if (savedAssist && HONORABLE_ASSISTS[savedAssist]) equippedAssist = savedAssist;
    } catch (e) {}

    var OFFICIAL_LINKS = {
      'GPT':         [{ label: '🌐 OpenAI', url: 'https://openai.com/' }, { label: '⌘ Codex', url: 'https://openai.com/codex/' }],
      'Claude':      [{ label: '🌐 Claude', url: 'https://claude.ai/' }, { label: '⌘ Claude Code', url: 'https://docs.anthropic.com/en/docs/claude-code/overview' }],
      '豆包 / Seed': [{ label: '🌐 豆包 Seed', url: 'https://team.doubao.com/' }, { label: '⌘ TRAE IDE', url: 'https://www.trae.ai/' }],
      'Gemini':      [{ label: '🌐 Gemini', url: 'https://gemini.google.com/' }, { label: '⌘ Antigravity', url: 'https://antigravity.google/' }],
      'DeepSeek':    [{ label: '🌐 DeepSeek', url: 'https://www.deepseek.com/' }, { label: '⌘ DeepSeek Harness', url: 'https://github.com/deepseek-ai/deepseek-harness' }],
      'Qwen':        [{ label: '🌐 通义千问 Qwen', url: 'https://qwen.ai/' }, { label: '⌘ Qwen Code', url: 'https://qwen.ai/qwencode' }],
      'GLM / 智谱':  [{ label: '🌐 智谱 Z.ai', url: 'https://z.ai/' }, { label: '⌘ 开放平台', url: 'https://open.bigmodel.cn/' }],
      'Kimi':        [{ label: '🌐 Moonshot Kimi', url: 'https://www.moonshot.ai/' }, { label: '⌘ 开放平台', url: 'https://platform.moonshot.cn/' }],
      'Grok':        [{ label: '🌐 xAI Grok', url: 'https://grok.com/' }, { label: '⌘ xAI Docs', url: 'https://docs.x.ai/' }]
    };

    var MCP_RELICS = {
      none:         { id: 'none',       name: '不带圣遗物',             bonus: 0,   dps: 0, tool: 0,  multi: 0,  val: 0,  costMult: 1.0,  desc: '裸装进本' },
      'mcp-code':   { id: 'mcp-code',   name: '🔧 GitHub+Terminal 套', bonus: 440, dps: 4, tool: 12, multi: 0,  val: 0,  costMult: 1.05, desc: '工程与工具流 +12%，代码重构大提速' },
      'mcp-search': { id: 'mcp-search', name: '🌐 Search+Browser 套',  bonus: 400, dps: 0, tool: 6,  multi: 10, val: 0,  costMult: 1.04, desc: '全模态与实时检索 +10%，彻底告别信息过时' },
      'mcp-cache':  { id: 'mcp-cache',  name: '⚡ Cache+OpenRouter',   bonus: 360, dps: 0, tool: 4,  multi: 4,  val: 14, costMult: 0.65, desc: '上下文缓存+聚合路由，API 账单立减 35%！' }
    };

    var AI_PROFILES = {
      'GPT': {
        key: 'GPT', rarity: 'SSR', file: 'gpt.webp',
        best: [0, 1], basePower: 2650, baseCost: 1.35,
        dps: 99, tool: 96, multi: 94, value: 78,
        tag: '版本真神主C', frame: { name: 'Codex', style: 'frame-codex', color: '#fbbf24' },
        banter: ['GPT-6.3 Astra 已进入持久思考模式，把最难的活交给我。', '原生音视频 + 全栈工程，开服元老照样稳坐 1 号位。'],
        tiers: ['GPT-5 Mini', 'GPT-5.6 Sol', 'GPT-6 Luna', 'GPT-6 Sol', 'GPT-6.1 Sol', 'GPT-6.2 Astra', 'GPT-6.3 Astra'],
        alters: [
          { id: 'gpt-image-2.6', name: 'GPT Image 2.6', kind: '生图/GIF/SVG模型异格', bonus: 500, stat: 'multi', add: 6 }
        ]
      },
      'Claude': {
        key: 'Claude', rarity: 'SSR', file: 'claude.webp',
        best: [1, 0], basePower: 2560, baseCost: 1.85,
        dps: 95, tool: 99, multi: 86, value: 58,
        tag: '顶配工程副C', frame: { name: 'Claude Code', style: 'frame-claude', color: '#fb923c' },
        banter: ['代码已优雅重构完毕——顺便提醒，您的对话额度还剩 2 条♡', 'Fable 5.2 手感拉满，只要别碰我的 20 刀捐款通道就行。'],
        tiers: ['Claude Haiku 5.5', 'Claude Sonnet 4.5', 'Claude Opus 4.5', 'Claude Sonnet 5', 'Claude Sonnet 5.5', 'Claude Opus 5.5', 'Claude Fable 5.2'],
        alters: [
          { id: 'claude-mythos-5.2', name: 'Claude Mythos 5.2', kind: '科研解限模型异格', bonus: 520, stat: 'dps', add: 6 }
        ]
      },
      '豆包 / Seed': {
        key: '豆包 / Seed', rarity: 'SSR', file: 'doubao.webp',
        best: [2, 3], basePower: 2380, baseCost: 0.42,
        dps: 82, tool: 90, multi: 95, value: 94,
        tag: '全模态黄金辅助', frame: { name: 'TRAE', style: 'frame-trae', color: '#f472b6' },
        banter: ['Seed 2.2 Turbo 全模态辅助就位，需要生图还是 4K 视频直接喊我！', 'Seedance 2.6 + Seedream 5.5 双异格待命，这波增伤管够！'],
        tiers: ['Seed 1.8 Lite', 'Seed 2.0 Mini', 'Seed 2.0 Lite', 'Seed 2.0 Code', 'Seed 2.0 Pro', 'Seed 2.1', 'Seed 2.2 Turbo'],
        alters: [
          { id: 'seedance-2.6', name: 'Seedance 2.6', kind: '4K视频模型异格', bonus: 540, stat: 'multi', add: 8 },
          { id: 'seedream-5.5', name: 'Seedream 5.5', kind: '顶级生图模型异格', bonus: 460, stat: 'multi', add: 6 }
        ]
      },
      'Gemini': {
        key: 'Gemini', rarity: 'SSR', file: 'gemini.webp',
        best: [3, 2], basePower: 2520, baseCost: 0.68,
        dps: 90, tool: 92, multi: 99, value: 88,
        tag: '百万窗全能兜底奶', frame: { name: 'Antigravity', style: 'frame-aistudio', color: '#38bdf8' },
        banter: ['Gemini 4 Carbon 1M 统一窗口张开，再长的文档和视频我都能稳稳兜底。', 'Nano Banana 3 透明图层已就绪，团队下限由我来守护！'],
        tiers: ['Gemini 3.5 Flash-Lite', 'Gemini 3.8 Flash', 'Gemini 3.1 Pro', 'Gemini 4 Hydrogen', 'Gemini Helium', 'Gemini 4 Neon', 'Gemini 4 Carbon'],
        alters: [
          { id: 'nano-banana-3', name: 'Nano Banana 3', kind: '8K透明图层异格', bonus: 520, stat: 'multi', add: 7 },
          { id: 'gemini-omni-1.2', name: 'Gemini Omni 1.2', kind: '4K音画视频异格', bonus: 460, stat: 'multi', add: 6 }
        ]
      },
      'DeepSeek': {
        key: 'DeepSeek', rarity: 'SSR', file: 'deepseek.webp',
        best: [1, 2], basePower: 2220, baseCost: 0.14,
        dps: 88, tool: 84, multi: 82, value: 99,
        tag: '开源性价比副C', frame: { name: 'DeepSeek Harness (dsh)', style: 'frame-cordis', color: '#60a5fa' },
        banter: ['V4.1-Flash-1214 报到！百万输入只要几毛钱，开源大肥鱼先干为敬！', '省下来的 API 钱够请全队喝十杯冰美式了～'],
        tiers: ['DeepSeek-V3.2', 'DeepSeek-V4-Flash', 'DeepSeek-V4-Flash Vision', 'DeepSeek-V4-Pro', 'DeepSeek-V4.1-Flash', 'DeepSeek-V4.1-Flash-1017', 'DeepSeek-V4.1-Flash-1214'],
        alters: [
          { id: 'janus-pro', name: 'Janus-Pro', kind: '开源生图模型异格', bonus: 430, stat: 'multi', add: 5 }
        ]
      },
      'Qwen': {
        key: 'Qwen', rarity: 'SR', file: 'qwen.webp',
        best: [1, 3], basePower: 2180, baseCost: 0.28,
        dps: 86, tool: 88, multi: 88, value: 94,
        tag: '多尺寸全能补位', frame: { name: 'Qwen Code', style: 'frame-qwen', color: '#a855f7' },
        banter: ['Qwen4-Max 与 HappyWan 45 秒长镜头已备齐，本地私服云端通吃！', '开源多尺寸劳模，哪个位置缺人我都能顶上。'],
        tiers: ['Qwen3-8B', 'Qwen3.5-Flash', 'Qwen3.5-397B', 'Qwen3.7-Plus', 'Qwen3.8-Max (2.4T)', 'Qwen4-35B-A3B', 'Qwen4-Max'],
        alters: [
          { id: 'qwen-image-3', name: 'Qwen Image 3.0 Pro', kind: '视觉生图异格', bonus: 440, stat: 'multi', add: 5 },
          { id: 'happy-wan', name: 'HappyWan', kind: '45秒长镜视频异格', bonus: 520, stat: 'multi', add: 7 }
        ]
      },
      'GLM / 智谱': {
        key: 'GLM / 智谱', rarity: 'SR', file: 'glm.webp',
        best: [2, 1], basePower: 2140, baseCost: 0.45,
        dps: 83, tool: 91, multi: 84, value: 86,
        tag: '长程工具流辅C', frame: { name: 'ZCode', style: 'frame-zcode', color: '#34d399' },
        banter: ['GLM-5.4 Loop Transformer 深度循环启动，泛化编程交给我就行。', 'GLM-Image 中文排版精准率拉满，海报文字再也不乱码。'],
        tiers: ['GLM-4.5', 'GLM-4.7-Flash', 'GLM-5 (744B)', 'GLM-5.1', 'GLM-5.2', 'GLM-5.3', 'GLM-5.4'],
        alters: [
          { id: 'glm-image', name: 'GLM-Image', kind: 'AR+扩散生图模型异格', bonus: 450, stat: 'multi', add: 6 },
          { id: 'cogvideox', name: 'CogVideoX', kind: '视频生成模型异格', bonus: 430, stat: 'multi', add: 5 }
        ]
      },
      'Kimi': {
        key: 'Kimi', rarity: 'SR', file: 'kimi.webp',
        best: [2, 3], basePower: 2100, baseCost: 0.55,
        dps: 80, tool: 87, multi: 91, value: 85,
        tag: '纯本体长文辅助', frame: { name: 'Kimi Code', style: 'frame-kimi', color: '#c084fc' },
        banter: ['Kimi K3.1 Pro 三万亿级纯本体专精，财报、3D 与长程项目一口吞！', '不搞花里胡哨的副业，把长文本和深度研报做到极致。'],
        tiers: ['Kimi K2', 'Kimi K2.5 Instant', 'Kimi K2.5 Thinking', 'Kimi K2.5 Agent Swarm', 'Kimi K2.7 Code', 'Kimi K3', 'Kimi K3.1 Pro'],
        alters: []
      },
      'Grok': {
        key: 'Grok', rarity: 'SR', file: 'grok.webp',
        best: [1, 0], basePower: 2080, baseCost: 0.72,
        dps: 86, tool: 82, multi: 80, value: 74,
        tag: '实时吃瓜狂战副C', frame: { name: 'Grok Build', style: 'frame-grok', color: '#fb7185' },
        banter: ['Grok 4.7 提斧进场！先不说代码，让我看看 X 上今天又爆了什么瓜！', 'Grok Imagine 2.0 火力全开，生图讲究的就是一个放飞自我。'],
        tiers: ['Grok 4 Fast', 'Grok 4.1', 'Grok 4.20 Multi-Agent', 'Grok 4.3', 'Grok 4.5', 'Grok 4.6', 'Grok 4.7'],
        alters: [
          { id: 'grok-imagine-2', name: 'Grok Imagine 2.0', kind: 'Aurora生图模型异格', bonus: 460, stat: 'multi', add: 6 },
          { id: 'grok-video', name: 'Grok Video', kind: '视频生成模型异格', bonus: 440, stat: 'multi', add: 5 }
        ]
      }
    };

    var ALL_ALTERS = [];
    Object.keys(AI_PROFILES).forEach(function (charKey) {
      AI_PROFILES[charKey].alters.forEach(function (alt) {
        ALL_ALTERS.push(Object.assign({ owner: charKey }, alt));
      });
    });

    var CONSTELLATION_MULT = [0.62, 0.70, 0.77, 0.84, 0.90, 0.96, 1.04];

    // 应用 admin.html 导出的 siteConfig.aiOverrides（免改代码更新旗舰名/平台/单价）
    (function applyAdminAiOverrides() {
      var ovs = (DATA.siteConfig && DATA.siteConfig.aiOverrides) || {};
      Object.keys(ovs).forEach(function (nm) {
        var p = AI_PROFILES[nm];
        var ov = ovs[nm];
        if (!p || !ov) return;
        if (ov.c6 && p.tiers && p.tiers.length >= 7) p.tiers[6] = ov.c6;
        if (ov.frame && p.frame) p.frame.name = ov.frame;
        if (ov.baseCost && !isNaN(ov.baseCost)) p.baseCost = Number(ov.baseCost);
      });
    })();

    function getProfile(name) {
      if (AI_PROFILES[name]) return AI_PROFILES[name];
      var found = Object.keys(AI_PROFILES).find(function (k) { return name && (name.indexOf(k) !== -1 || k.indexOf(name) !== -1); });
      return AI_PROFILES[found] || {
        key: name, rarity: 'SR', file: 'gpt.webp', best: [1, 2], basePower: 1900, baseCost: 0.5,
        dps: 76, tool: 76, multi: 76, value: 80, tag: '自由位', banter: ['随时待命！'],
        tiers: ['Base', 'Lite', 'Standard', 'Plus', 'Pro', 'Max', 'Ultra'], alters: []
      };
    }
    function getModelVariant(profile, lv) {
      return profile.tiers[Math.max(0, Math.min(6, lv || 0))] || profile.tiers[profile.tiers.length - 1];
    }
    function getActiveAlterObj(name, customMap) {
      var aid = (customMap || activeAlter)[name];
      if (!aid) return null;
      var p = getProfile(name);
      return (p.alters || []).find(function (a) { return a.id === aid; }) || null;
    }
    function unlockAlterFor(name, alterId) {
      if (!unlockedAlters[name]) unlockedAlters[name] = [];
      if (unlockedAlters[name].indexOf(alterId) === -1) unlockedAlters[name].push(alterId);
      activeAlter[name] = alterId;
    }
    function cycleAlterFor(name) {
      var list = unlockedAlters[name] || [];
      if (list.length <= 1) return false;
      activeAlter[name] = list[(list.indexOf(activeAlter[name]) + 1) % list.length];
      return true;
    }
    function getSlotFit(profile, slotIdx) {
      if (profile.best[0] === slotIdx) return { level: 'perfect', mult: 1.14, label: '✦ 本命专位 +14%' };
      if (profile.best.indexOf(slotIdx) !== -1) return { level: 'good', mult: 1.03, label: '✓ 顺手适配 +3%' };
      return { level: 'meme', mult: 0.82, label: '⚠ 跨界错位 -18%' };
    }

    // 核心评估引擎（支持传入自定义 state 用于好友 PK 对比）
    function evaluateTeam(lineup, opts) {
      if (!lineup || !lineup.length) return null;
      var cMap = (opts && opts.c) || constellations;
      var aMap = (opts && opts.aa) || activeAlter;
      var mcpId = (opts && opts.mcp) || equippedMcp || 'none';
      var relic = MCP_RELICS[mcpId] || MCP_RELICS.none;
      var assistId = (opts && opts.assist) || equippedAssist || 'none';
      var assist = HONORABLE_ASSISTS[assistId] || HONORABLE_ASSISTS.none;

      var dpsSum = 0, toolSum = 0, multiSum = 0, valSum = 0;
      var fitBonus = 0, alterBonus = 0, alterCount = 0, eligibleAlterCount = 0, memeCount = 0;
      var slotWeights = [1.24, 1.08, 0.96, 0.98];
      var rawPower = 0;
      var totalCost = 0;

      lineup.forEach(function (nm, idx) {
        var p = getProfile(nm);
        var lv = cMap[nm] || 0;
        var fit = getSlotFit(p, idx);
        var alt = getActiveAlterObj(nm, aMap);
        var cMult = CONSTELLATION_MULT[Math.max(0, Math.min(6, lv))];
        var slotStat = idx === 0
          ? (p.dps * 0.68 + p.tool * 0.32)
          : (idx === 1 ? (p.tool * 0.58 + p.dps * 0.42)
          : (idx === 2 ? (p.multi * 0.48 + p.tool * 0.32 + p.value * 0.20)
          : (p.multi * 0.55 + p.value * 0.25 + p.dps * 0.20)));

        rawPower += (p.basePower + slotStat * 5.2) * fit.mult * cMult * (slotWeights[idx] / 1.06);
        totalCost += (p.baseCost || 0.5) * (0.28 + (lv / 6) * 0.92) * (alt ? 1.16 : 1.0);

        if (fit.level === 'perfect') fitBonus += 140;
        else if (fit.level === 'good') fitBonus += 40;
        else memeCount++;

        if ((p.alters || []).length > 0) eligibleAlterCount++;
        var effScale = 0.72 + (lv / 6) * 0.28;
        var addDps = (alt && alt.stat === 'dps') ? alt.add : 0;
        var addTool = (alt && alt.stat === 'tool') ? alt.add : 0;
        var addMulti = (alt && alt.stat === 'multi') ? alt.add : 0;
        if (alt) { alterBonus += alt.bonus; alterCount++; }

        dpsSum += Math.min(100, p.dps * effScale + addDps) * (idx === 0 ? 1.35 : (idx === 1 ? 1.12 : 0.76));
        toolSum += Math.min(100, p.tool * effScale + addTool) * (idx === 1 || idx === 2 ? 1.18 : 0.88);
        multiSum += Math.min(100, p.multi * effScale + addMulti) * (idx === 2 || idx === 3 ? 1.2 : 0.88);
        valSum += p.value;
      });

      var n = lineup.length;
      var has = function (k) { return lineup.indexOf(k) !== -1; };
      var bonds = [];
      var bondScore = 0;

      var isMetaExact = (lineup[0] === 'GPT' && lineup[1] === 'Claude' && lineup[2] === '豆包 / Seed' && lineup[3] === 'Gemini');
      var isMetaChars = (n === 4 && has('GPT') && has('Claude') && has('豆包 / Seed') && has('Gemini'));
      if (isMetaExact) {
        bonds.push({ name: '👑 2026 版本答案 · T0 银河舰队', bonus: 1200, desc: 'GPT 主C攻坚 + Claude 副C工程 + Seed 全模态辅助 + Gemini 百万窗兜底奶，零短板终极配队！' });
      } else if (isMetaChars) {
        bonds.push({ name: '✨ 版本答案四人组（待调轴）', bonus: 520, desc: '已集齐版本最强四巨头！点「一键智能排阵」把 GPT/Claude/Seed/Gemini 归位即可解锁 T0 银河舰队！' });
      }

      if (n === 4 && eligibleAlterCount > 0 && alterCount === eligibleAlterCount && alterCount >= 3) {
        bonds.push({ name: '🌈 全员异格觉醒', bonus: 600, desc: '所有拥有异格的角色已全部觉醒，多模态与垂直上限拉满！' });
      } else if (alterCount >= 2) {
        bonds.push({ name: '✧ 多模态异格联携', bonus: alterCount * 110, desc: '已激活 ' + alterCount + ' 个纯模型异格形态' });
      }
      if (relic.id !== 'none') {
        bonds.push({ name: relic.name, bonus: relic.bonus, desc: relic.desc });
      }
      if (assist.id !== 'none') {
        bonds.push({ name: assist.name, bonus: assist.bonus, desc: assist.desc });
      }

      if (lineup[0] === 'GPT' && lineup[1] === 'Claude') {
        bonds.push({ name: '⚔ 双核攻坚 · 主副C天花板', bonus: 420, desc: 'GPT 负责终极攻坚与持久推理，Claude 负责代码重构与工程手感' });
      } else if (has('GPT') && has('Claude')) {
        bonds.push({ name: '⚔ 御二家双核', bonus: 260, desc: 'GPT 与 Claude 同队，建议 GPT 站 1 号位主C、Claude 站 2 号位副C' });
      }
      if (lineup[3] === 'Gemini') {
        bonds.push({ name: '🛡 百万窗口全模态兜底', bonus: 360, desc: 'Gemini 坐镇 4 号位，1M 统一窗口 + 深度校验稳稳托住全场下限' });
      }
      if (lineup[2] === '豆包 / Seed') {
        bonds.push({ name: '⚡ Seed 全模态高速辅助', bonus: 320, desc: '豆包/Seed 坐镇 3 号位，多模态理解与高速检索工具流极速增伤' });
      }
      if (has('Claude') && has('DeepSeek')) {
        bonds.push({ name: '💸 捐款通道受害者联盟', bonus: 240, desc: '封号苦主遇上开源大肥鱼，成本压力瞬间减半' });
      }
      if (has('DeepSeek') && has('Qwen')) {
        bonds.push({ name: '🌟 开源双子星', bonus: 280, desc: '零氪本地私服主力组合，断网也能稳稳运行' });
      }
      if (has('Gemini') && has('Kimi')) {
        bonds.push({ name: '🌌 百万上下文双黑洞', bonus: 220, desc: '长文本与代码库吞吐量溢出，彻底告别失忆吃书' });
      }
      if (has('GLM / 智谱') && has('Qwen')) {
        bonds.push({ name: '🧰 国产长程工程双雄', bonus: 240, desc: '中文办公、SWE 工程与函数调用无缝接力' });
      }
      if (n === 4 && memeCount === 0 && !isMetaExact) {
        bonds.push({ name: '🎯 合理打轴阵型', bonus: 260, desc: '四位各司其职，Multi-Agent 协战无明显内耗' });
      } else if (n === 4 && memeCount >= 2) {
        bonds.push({ name: '🤡 跨界整活流', bonus: 80, desc: '多位角色站错定位，娱乐效果拉满但实战容易翻车' });
      }
      bonds.forEach(function (b) { bondScore += b.bonus; });

      var totalPower = Math.round(rawPower + fitBonus + alterBonus + bondScore);
      var stats = {
        dps: Math.min(99, Math.round(dpsSum / (n * 1.02) + relic.dps)),
        tool: Math.min(99, Math.round(toolSum / (n * 1.00) + relic.tool)),
        multi: Math.min(99, Math.round(multiSum / (n * 1.00) + relic.multi)),
        value: Math.min(99, Math.round(valSum / n + relic.val))
      };

      // 真实 API 账单估算（单次高难多智能体任务美元 & 冰美式杯数，按 $2.8/杯 换算）
      var costUSD = +(totalCost * relic.costMult * (assist.costMult || 1.0)).toFixed(2);
      var coffees = +(costUSD / 2.8).toFixed(1);

      // 深渊实战 4 关检定（每关 1~3★，总计 12★）
      function calcStars(score) { return score >= 91 ? 3 : (score >= 81 ? 2 : 1); }
      var hasVideoOrImgAlter = lineup.some(function (nm) {
        var a = getActiveAlterObj(nm, aMap);
        return a && a.stat === 'multi';
      });
      var stages = n < 4 ? [] : [
        {
          id: '12-1', name: '12-1 30万行祖传代码重构',
          score: Math.round(stats.dps * 0.45 + stats.tool * 0.55 - memeCount * 4),
          tip: '看重主副C攻坚 + 工程工具流'
        },
        {
          id: '12-2', name: '12-2 45秒4K音画短片制作',
          score: Math.round(stats.multi * 0.78 + (hasVideoOrImgAlter ? 16 : 2) + (alterCount >= 2 ? 6 : 0) - memeCount * 3),
          tip: '看重多模态异格（Seedance / HappyWan / Nano Banana 3）'
        },
        {
          id: '12-3', name: '12-3 百万字研报+图表审计',
          score: Math.round(stats.multi * 0.5 + stats.dps * 0.3 + (lineup[3] === 'Gemini' ? 18 : stats.tool * 0.16) - memeCount * 3),
          tip: '看重长上下文 + 4号位兜底稳健度'
        },
        {
          id: '12-4', name: '12-4 早高峰503炸服控成本',
          score: Math.round(stats.value * 0.62 + stats.tool * 0.25 + (mcpId === 'mcp-cache' ? 14 : 6) - (costUSD > 3.2 ? 8 : 0)),
          tip: '看重性价比 + OpenRouter/缓存圣遗物'
        }
      ].map(function (st) {
        if (assist.stageId && st.id === assist.stageId) st.score += assist.stageAdd;
        st.stars = calcStars(st.score);
        return st;
      });
      var totalStars = stages.reduce(function (s, st) { return s + st.stars; }, 0);

      var tier = { grade: 'B', cls: 'tier-b', title: '基础模型练手队 · 建议继续叠命座/抽异格', color: '#94a3b8' };
      if (n < 4) {
        tier = { grade: '组队中', cls: 'tier-b', title: '还差 ' + (4 - n) + ' 位队友入队', color: '#60a5fa' };
      } else if (totalPower >= 16600) {
        tier = { grade: 'SSS', cls: 'tier-sss', title: '版本答案 · 满命旗舰+异格完全体', color: '#f472b6' };
      } else if (totalPower >= 14200) {
        tier = { grade: 'SS', cls: 'tier-ss', title: '准毕业主力 · 高难深渊稳健满星', color: '#fbbf24' };
      } else if (totalPower >= 11600) {
        tier = { grade: 'S', cls: 'tier-s', title: '实用工作流队 · 日常开发/创作通吃', color: '#c084fc' };
      } else if (totalPower >= 9400) {
        tier = { grade: 'A', cls: 'tier-a', title: '过渡/轻量模型队 · 叠高命座或抽异格可大幅提分', color: '#38bdf8' };
      } else {
        tier = { grade: 'B', cls: 'tier-b', title: '低命基础/错位整活队 · 距离旗舰配队还有差距', color: '#94a3b8' };
      }

      var avgLv = lineup.reduce(function (s, nm) { return s + (cMap[nm] || 0); }, 0) / n;
      var verdict = '';
      if (n < 4) {
        verdict = '本体叠命座进化旗舰模型，再抽纯模型异格与平台卡面装饰，凑齐 4 人自动开启 12★ 深渊实战检定！';
      } else if (isMetaExact && avgLv >= 5 && alterCount >= 3) {
        verdict = '终极满配银河舰队！本体全旗舰 + 异格全武装，4 关深渊实战拿下 ' + totalStars + '★，文生图、4K 视频与工程开发全面零短板。';
      } else if (isMetaExact && alterCount < 3) {
        verdict = '已凑齐版本最强本体阵型！再点「✧ 抽异格形态」把 GPT Image 2.6 / Seedance 2.6 / Nano Banana 3 补齐即可冲击满星！';
      } else if (isMetaChars && !isMetaExact) {
        verdict = '已集齐版本最强四巨头（GPT / Claude / Seed / Gemini），点右侧「✨ 一键智能排阵」立刻归位！';
      } else if (memeCount >= 2) {
        verdict = '当前有 ' + memeCount + ' 位角色站错定位，点击任意两位换位或「一键智能排阵」即可立刻止损。';
      } else if (avgLv < 3) {
        verdict = '当前全队以低命轻量模型为主（均命 C' + avgLv.toFixed(1) + '），继续叠命座升旗舰并装备 MCP 圣遗物可大幅提星。';
      } else {
        verdict = '扎实的多智能体工作流阵型（深渊 ' + totalStars + '★ / 12★）；调整 MCP 圣遗物或向版本答案队靠拢可冲刺 SSS 满星。';
      }

      return {
        power: totalPower, tier: tier, stats: stats, bonds: bonds, verdict: verdict,
        memeCount: memeCount, costUSD: costUSD, coffees: coffees,
        stages: stages, totalStars: totalStars, isMetaExact: isMetaExact, alterCount: alterCount
      };
    }

    // 角色专属吐槽气泡
    var banterEl = null;
    if (consoleEl) {
      banterEl = document.createElement('div');
      banterEl.className = 'ai-banter-strip';
      banterEl.id = 'ai-banter-strip';
      consoleEl.insertBefore(banterEl, consoleEl.querySelector('.ai-team-slots'));
    }
    var banterTimer = null;
    function showCharBanter(charName, customText) {
      if (!banterEl) return;
      var p = getProfile(charName);
      var aiBasePath = (document.body.dataset.root || '') + 'assets/ai/';
      var line = customText || p.banter[Math.floor(Math.random() * p.banter.length)];
      banterEl.innerHTML = '<img src="' + aiBasePath + p.file + '" alt=""><div><strong style="color:#fde68a">' + charName + '：</strong>' + line + '</div>';
      banterEl.classList.add('show');
      clearTimeout(banterTimer);
      banterTimer = setTimeout(function () { banterEl.classList.remove('show'); }, 5200);
    }

    // 点击角色卡弹出「版本进化档案」弹窗
    function openCharArchiveModal(name) {
      var p = getProfile(name);
      var lv = constellations[name] || 0;
      var aiBasePath = (document.body.dataset.root || '') + 'assets/ai/';
      var d = document.getElementById('ai-char-archive-modal');
      if (!d) {
        d = document.createElement('dialog');
        d.id = 'ai-char-archive-modal';
        d.className = 'v7-modal';
        d.innerHTML = '<div class="v7-modal-head"><h2></h2><button type="button" class="pill-btn" data-close-arch>关闭 ×</button></div><div class="v7-modal-body"></div>';
        document.body.appendChild(d);
        d.querySelector('[data-close-arch]').addEventListener('click', function () { d.close(); });
        d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      }
      d.querySelector('.v7-modal-head h2').textContent = '📖 角色版本进化档案 · ' + name;
      var alts = p.alters || [];
      var hasFrame = !!unlockedFrames[name];
      d.querySelector('.v7-modal-body').innerHTML =
        '<div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap;margin-bottom:1rem">' +
          '<img src="' + aiBasePath + p.file + '" style="width:76px;height:76px;border-radius:16px;object-fit:cover;border:2px solid #fbbf24" alt="">' +
          '<div style="flex:1;min-width:200px">' +
            '<div style="font-size:1.05rem;font-weight:800">' + name + ' <span style="font-size:.78rem;color:#fbbf24">[' + p.rarity + ' · ' + p.tag + ']</span></div>' +
            '<div style="font-size:.82rem;color:#94a3b8;margin-top:.25rem">本命定位：' + slotLabels[p.best[0]] + ' · 满命单任务参考成本 ≈ $' + (p.baseCost * 1.2).toFixed(2) + '</div>' +
            '<div style="font-size:.8rem;color:#cbd5e1;margin-top:.25rem">平台卡面装饰：' + (hasFrame ? '<strong style="color:' + p.frame.color + '">⌘ ' + p.frame.name + '（已解锁）</strong>' : '⌘ ' + p.frame.name + '（未解锁，可在卡面装饰池抽取）') + '</div>' +
          '</div>' +
        '</div>' +
        '<h3 style="margin:0 0 .45rem;font-size:.92rem;color:#fde68a">✦ 本体命座进化阶梯（当前：C' + lv + ' · ' + getModelVariant(p, lv) + '）</h3>' +
        '<div class="archive-ladder">' +
          p.tiers.map(function (t, i) {
            var cls = (i <= lv ? ' unlocked' : '') + (i === lv ? ' current' : '');
            return '<div class="archive-step' + cls + '"><div style="font-weight:800;color:' + (i === 6 ? '#f472b6' : '#fbbf24') + '">C' + i + (i === 6 ? ' 满命旗舰' : '') + '</div><div style="margin-top:.18rem">' + t + '</div></div>';
          }).join('') +
        '</div>' +
        '<h3 style="margin:.9rem 0 .45rem;font-size:.92rem;color:#f9a8d4">✧ 纯模型异格形态</h3>' +
        (alts.length
          ? '<div style="display:flex;gap:.5rem;flex-wrap:wrap">' + alts.map(function (a) {
              var own = (unlockedAlters[name] || []).indexOf(a.id) !== -1;
              var act = activeAlter[name] === a.id;
              return '<button type="button" class="mini-chip-btn' + (act ? ' active' : '') + '" data-arch-alt="' + a.id + '"' + (own ? '' : ' disabled style="opacity:.48;cursor:not-allowed"') + '>' +
                (own ? '✦ ' : '🔒 ') + a.name + '（' + a.kind + ' +' + a.bonus + '）</button>';
            }).join('') + '</div>'
          : '<p style="font-size:.82rem;color:#94a3b8;margin:0">该角色走纯本体专精路线，无独立多模态异格。</p>') +
        '<h3 style="margin:.95rem 0 .45rem;font-size:.92rem;color:#7dd3fc">🔗 官方直达入口</h3>' +
        '<div style="display:flex;gap:.5rem;flex-wrap:wrap">' + (OFFICIAL_LINKS[name] || []).map(function (lk) {
          return '<a class="mini-chip-btn" href="' + lk.url + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">' + lk.label + ' ↗</a>';
        }).join('') + '</div>';

      d.querySelectorAll('[data-arch-alt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeAlter[name] = btn.dataset.archAlt;
          saveAIState();
          chars.forEach(function (c) {
            var h3 = c.querySelector('h3');
            if (h3 && h3.textContent === name) updateConstellationUI(c, name);
          });
          renderTeamUI();
          openCharArchiveModal(name);
        });
      });
      if (!d.open) d.showModal();
    }

    function updateConstellationUI(el, name) {
      var lv = constellations[name] || 0;
      var p = getProfile(name);
      var modelName = getModelVariant(p, lv);
      var badge = el.querySelector('.char-constellation');
      if (badge) {
        badge.textContent = (lv >= 6 ? 'C6 满命 · ' : ('C' + lv + ' · ')) + modelName;
        badge.classList.toggle('is-max', lv >= 6);
      }
      var altObj = getActiveAlterObj(name);
      var altTag = el.querySelector('.char-alter-tag');
      if (altObj) {
        if (!altTag) {
          altTag = document.createElement('button');
          altTag.type = 'button';
          altTag.className = 'char-alter-tag';
          altTag.title = '点击切换该角色已解锁的异格形态';
          altTag.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (cycleAlterFor(name)) {
              saveAIState();
              updateConstellationUI(el, name);
              renderTeamUI();
              var curA = getActiveAlterObj(name);
              if (logEl && curA) logEl.textContent = '⇄ ' + name + ' 已切换异格形态：【' + curA.name + '】（' + curA.kind + '）';
            }
          });
          var info = el.querySelector('.char-info');
          if (info) info.appendChild(altTag);
        }
        var count = (unlockedAlters[name] || []).length;
        altTag.textContent = '✧ 异格 · ' + altObj.name + (count > 1 ? ' ⇄' : '');
      } else if (altTag) {
        altTag.remove();
      }
      var hasFrame = !!unlockedFrames[name];
      el.classList.toggle('has-platform-frame', hasFrame);
      if (p.frame) el.classList.toggle(p.frame.style, hasFrame);
      var fBadge = el.querySelector('.char-frame-badge');
      if (hasFrame && p.frame) {
        if (!fBadge) {
          fBadge = document.createElement('span');
          fBadge.className = 'char-frame-badge';
          el.appendChild(fBadge);
        }
        fBadge.textContent = '⌘ ' + p.frame.name;
      } else if (fBadge) {
        fBadge.remove();
      }
    }

    chars.forEach(function (c) {
      var h3 = c.querySelector('h3');
      if (!h3) return;
      var nm = h3.textContent;
      updateConstellationUI(c, nm);
      c.title = '点击查看 ' + nm + ' 的 C0→C6 版本进化档案';
      c.addEventListener('click', function () { openCharArchiveModal(nm); });
    });

    // 按钮栏：抽异格 + 抽卡面装饰 + 满命版本答案队 + 重置存档
    if (pull4 && pull4.parentElement) {
      if (!document.getElementById('ai-pull-alter')) {
        var altBtn = document.createElement('button');
        altBtn.type = 'button';
        altBtn.id = 'ai-pull-alter';
        altBtn.className = 'pill-btn prism-btn';
        altBtn.textContent = '✧ 抽异格形态';
        altBtn.title = '抽取纯模型异格（Seedance 2.6 / Nano Banana 3 / GPT Image 2.6 / HappyWan / GLM-Image 等）';
        pull4.parentElement.appendChild(altBtn);
        altBtn.addEventListener('click', function () {
          var preferred = ALL_ALTERS.filter(function (a) {
            return team.indexOf(a.owner) !== -1 && (unlockedAlters[a.owner] || []).indexOf(a.id) === -1;
          });
          var pool = preferred.length ? preferred : ALL_ALTERS.filter(function (a) {
            return (unlockedAlters[a.owner] || []).indexOf(a.id) === -1;
          });
          if (!pool.length) pool = ALL_ALTERS;
          var pick = pool[Math.floor(Math.random() * pool.length)];
          unlockAlterFor(pick.owner, pick.id);
          saveAIState();
          chars.forEach(function (c) {
            var h3 = c.querySelector('h3');
            if (h3 && h3.textContent === pick.owner) {
              chars.forEach(function (x) { x.classList.remove('hit'); });
              c.classList.add('hit');
              updateConstellationUI(c, pick.owner);
            }
          });
          renderTeamUI();
          showCharBanter(pick.owner, '异格形态【' + pick.name + '】已觉醒！（' + pick.kind + ' · 战力 +' + pick.bonus + '）');
          unlockGlobalAch('ai-alter-first');
          if (logEl) logEl.textContent = '🌈 异格出货：' + pick.owner + ' 觉醒【' + pick.name + '】（' + pick.kind + ' · 战力 +' + pick.bonus + '）！';
        });
      }

      if (!document.getElementById('ai-pull-frame')) {
        var frameBtn = document.createElement('button');
        frameBtn.type = 'button';
        frameBtn.id = 'ai-pull-frame';
        frameBtn.className = 'pill-btn frame-btn';
        frameBtn.textContent = '🎨 抽卡面装饰';
        frameBtn.title = '抽取官方平台专属卡面边框与徽章（Codex / Claude Code / Antigravity / TRAE / DeepSeek Harness (dsh) / Qwen Code / ZCode / Kimi Code / Grok Build）';
        pull4.parentElement.appendChild(frameBtn);
        frameBtn.addEventListener('click', function () {
          var allOwners = Object.keys(AI_PROFILES).filter(function (k) { return AI_PROFILES[k].frame; });
          var pref = allOwners.filter(function (k) { return team.indexOf(k) !== -1 && !unlockedFrames[k]; });
          var pool = pref.length ? pref : allOwners.filter(function (k) { return !unlockedFrames[k]; });
          if (!pool.length) pool = allOwners;
          var owner = pool[Math.floor(Math.random() * pool.length)];
          unlockedFrames[owner] = true;
          saveAIState();
          var fr = AI_PROFILES[owner].frame;
          chars.forEach(function (c) {
            var h3 = c.querySelector('h3');
            if (h3 && h3.textContent === owner) {
              chars.forEach(function (x) { x.classList.remove('hit'); });
              c.classList.add('hit');
              updateConstellationUI(c, owner);
            }
          });
          renderTeamUI();
          unlockGlobalAch('ai-frame-first');
          if (logEl) logEl.textContent = '🎨 抽到专属卡面装饰：' + owner + ' 装扮【⌘ ' + fr.name + '】限定平台边框！';
        });
      }

      if (!document.getElementById('ai-meta-demo')) {
        var metaBtn = document.createElement('button');
        metaBtn.type = 'button';
        metaBtn.id = 'ai-meta-demo';
        metaBtn.className = 'pill-btn';
        metaBtn.textContent = '👑 满命版本答案队';
        pull4.parentElement.appendChild(metaBtn);
        metaBtn.addEventListener('click', function () {
          var metaLineup = ['GPT', 'Claude', '豆包 / Seed', 'Gemini'];
          var metaAlters = {
            'GPT': ['gpt-image-2.6'],
            'Claude': ['claude-mythos-5.2'],
            '豆包 / Seed': ['seedream-5.5', 'seedance-2.6'],
            'Gemini': ['gemini-omni-1.2', 'nano-banana-3']
          };
          metaLineup.forEach(function (nm) {
            constellations[nm] = 6;
            unlockedFrames[nm] = true;
            (metaAlters[nm] || []).forEach(function (aid) { unlockAlterFor(nm, aid); });
          });
          if (equippedMcp === 'none') equippedMcp = 'mcp-code';
          team = metaLineup.slice();
          selectedSwapIdx = -1;
          saveAIState();
          chars.forEach(function (c) {
            var h3 = c.querySelector('h3');
            if (h3) {
              c.classList.toggle('hit', metaLineup.indexOf(h3.textContent) !== -1);
              updateConstellationUI(c, h3.textContent);
            }
          });
          renderTeamUI();
          showCharBanter('GPT', '2026 版本答案 T0 银河舰队集结完毕！Claude 副C、Seed 辅助、Gemini 兜底奶，全员满命+异格出击！');
          var ev = evaluateTeam(team);
          if (logEl && ev) {
            logEl.textContent = '👑 满命全异格版本答案队：GPT-6.3 Astra + Claude Fable 5.2 + Seed 2.2 Turbo + Gemini 4 Carbon（' + ev.power.toLocaleString() + ' · ' + ev.totalStars + '★）';
          }
        });
      }
    }

    // MCP 通用圣遗物选择条
    var mcpBar = null;
    if (consoleEl) {
      mcpBar = document.createElement('div');
      mcpBar.className = 'mcp-relic-bar';
      mcpBar.innerHTML = '<span class="mcp-relic-label">✦ 全队通用圣遗物 (MCP)：</span>' +
        Object.keys(MCP_RELICS).map(function (k) {
          var r = MCP_RELICS[k];
          return '<button type="button" class="mini-chip-btn' + (equippedMcp === k ? ' active' : '') + '" data-mcp="' + k + '" title="' + r.desc + '">' + r.name + '</button>';
        }).join('') +
        '<button type="button" class="mini-chip-btn" id="ai-reset-btn" style="margin-left:auto" title="清空本地保存的 AI 配队进度">↺ 重置</button>';
      consoleEl.appendChild(mcpBar);
      var assistBar = document.createElement('div');
      assistBar.className = 'mcp-relic-bar';
      assistBar.id = 'v8-assist-bar';
      assistBar.style.marginTop = '0.48rem';
      assistBar.innerHTML = '<span class="mcp-relic-label">🤝 场外助战（第5人外援）：</span>' +
        Object.keys(HONORABLE_ASSISTS).map(function (k) {
          var a = HONORABLE_ASSISTS[k];
          return '<button type="button" class="mini-chip-btn' + (equippedAssist === k ? ' active' : '') + '" data-assist="' + k + '" title="' + a.desc + '">' + a.name.replace('🤝 ', '') + '</button>';
        }).join('');
      consoleEl.appendChild(assistBar);

      function setAssist(id) {
        if (!HONORABLE_ASSISTS[id]) id = 'none';
        equippedAssist = id;
        try { localStorage.setItem(ASSIST_KEY, id); } catch (e) {}
        assistBar.querySelectorAll('[data-assist]').forEach(function (b) {
          b.classList.toggle('active', b.dataset.assist === id);
        });
        renderTeamUI();
        if (window.ZEZEZE_REFRESH_HONORABLE) window.ZEZEZE_REFRESH_HONORABLE();
      }
      assistBar.querySelectorAll('[data-assist]').forEach(function (b) {
        b.addEventListener('click', function () {
          setAssist(b.dataset.assist);
          var a = HONORABLE_ASSISTS[equippedAssist];
          if (logEl) logEl.textContent = equippedAssist === 'none' ? '已卸下场外助战外援。' : ('🤝 已委任「' + a.name + '」：' + a.desc);
        });
      });
      window.ZEZEZE_SET_ASSIST = setAssist;
      window.ZEZEZE_GET_ASSIST = function () { return equippedAssist; };
      mcpBar.querySelectorAll('[data-mcp]').forEach(function (b) {
        b.addEventListener('click', function () {
          equippedMcp = b.dataset.mcp;
          saveAIState();
          mcpBar.querySelectorAll('[data-mcp]').forEach(function (x) { x.classList.toggle('active', x.dataset.mcp === equippedMcp); });
          if (equippedMcp !== 'none') unlockGlobalAch('ai-mcp-equip');
          renderTeamUI();
        });
      });
      mcpBar.querySelector('#ai-reset-btn').addEventListener('click', function () {
        constellations = {}; unlockedAlters = {}; activeAlter = {}; unlockedFrames = {}; equippedMcp = 'none'; team = []; selectedSwapIdx = -1;
        saveAIState();
        mcpBar.querySelectorAll('[data-mcp]').forEach(function (x) { x.classList.toggle('active', x.dataset.mcp === 'none'); });
        chars.forEach(function (c) { c.classList.remove('hit'); var h3 = c.querySelector('h3'); if (h3) updateConstellationUI(c, h3.textContent); });
        renderTeamUI();
        if (logEl) logEl.textContent = '↺ 已重置本地 AI 配队存档，重新开抽吧！';
      });
    }

    var evalPanel = null;
    if (consoleEl) {
      evalPanel = document.createElement('div');
      evalPanel.id = 'ai-team-eval';
      evalPanel.className = 'ai-team-eval';
      consoleEl.appendChild(evalPanel);
    }

    // 好友配队分享码 & 深渊 PK 弹窗
    function openSharePKModal() {
      var myCode = btoa(unescape(encodeURIComponent(JSON.stringify({
        t: team, c: constellations, aa: activeAlter, mcp: equippedMcp
      }))));
      var d = document.getElementById('ai-pk-modal');
      if (!d) {
        d = document.createElement('dialog');
        d.id = 'ai-pk-modal';
        d.className = 'v7-modal';
        d.innerHTML = '<div class="v7-modal-head"><h2>⚔ 配队分享码 & 好友深渊竞速 PK</h2><button type="button" class="pill-btn" data-close-pk>关闭 ×</button></div><div class="v7-modal-body"></div>';
        document.body.appendChild(d);
        d.querySelector('[data-close-pk]').addEventListener('click', function () { d.close(); });
        d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      }
      var body = d.querySelector('.v7-modal-body');
      body.innerHTML =
        '<div class="v7-grid-2">' +
          '<div class="v7-box"><h3 style="margin-top:0">📤 我的配队分享码</h3>' +
            '<textarea id="my-team-code" rows="3" readonly style="width:100%;border-radius:10px;background:rgba(0,0,0,.35);color:#fde68a;border:1px solid var(--border);padding:.5rem;font-size:.76rem">' + myCode + '</textarea>' +
            '<button type="button" class="mini-chip-btn active" id="copy-my-code" style="margin-top:.5rem">📋 复制分享码发给好友</button>' +
          '</div>' +
          '<div class="v7-box"><h3 style="margin-top:0">📥 粘贴好友代码开打 PK</h3>' +
            '<textarea id="friend-team-code" rows="3" placeholder="粘贴好友的配队分享码（或点下方按钮挑战官方满命守擂队）" style="width:100%;border-radius:10px;background:rgba(0,0,0,.35);color:#fff;border:1px solid var(--border);padding:.5rem;font-size:.76rem"></textarea>' +
            '<div style="display:flex;gap:.45rem;flex-wrap:wrap;margin-top:.5rem">' +
              '<button type="button" class="mini-chip-btn active" id="run-friend-pk">⚔ 开始深渊 PK</button>' +
              '<button type="button" class="mini-chip-btn" id="pk-boss-demo">🤖 挑战官方开源守擂队</button>' +
            '</div>' +
          '</div>' +
        '</div><div id="pk-result-box" style="margin-top:1rem"></div>';

      body.querySelector('#copy-my-code').addEventListener('click', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(myCode).catch(function () {});
        showMiniToast('📋 配队分享码已复制', '发给好友即可直接深渊竞速 PK');
      });

      function runPK(enemy) {
        var myRes = evaluateTeam(team);
        var enRes = evaluateTeam(enemy.t, { c: enemy.c, aa: enemy.aa, mcp: enemy.mcp });
        if (!myRes || !enRes) return;
        var win = (myRes.totalStars > enRes.totalStars) || (myRes.totalStars === enRes.totalStars && myRes.power >= enRes.power);
        unlockGlobalAch('ai-pk-match');
        body.querySelector('#pk-result-box').innerHTML =
          '<div class="v7-box" style="border-color:' + (win ? '#4ade80' : '#f472b6') + '">' +
            '<h3 style="margin-top:0;color:' + (win ? '#4ade80' : '#f472b6') + '">' + (win ? '🏆 你赢下了这场深渊竞速！' : '💥 惜败！建议优化站位、叠高命座或换 MCP 圣遗物再战') + '</h3>' +
            '<div class="v7-grid-2">' +
              '<div><strong>我方阵容：</strong>' + team.join(' + ') + '<br>战力 <strong style="color:#fbbf24">' + myRes.power.toLocaleString() + '</strong> · 深渊 <strong>' + myRes.totalStars + '★</strong> · 成本 <strong>$' + myRes.costUSD + '</strong></div>' +
              '<div><strong>对手阵容：</strong>' + enemy.t.join(' + ') + '<br>战力 <strong style="color:#38bdf8">' + enRes.power.toLocaleString() + '</strong> · 深渊 <strong>' + enRes.totalStars + '★</strong> · 成本 <strong>$' + enRes.costUSD + '</strong></div>' +
            '</div>' +
          '</div>';
      }

      body.querySelector('#run-friend-pk').addEventListener('click', function () {
        try {
          var parsed = JSON.parse(decodeURIComponent(escape(atob(body.querySelector('#friend-team-code').value.trim()))));
          if (!parsed.t || parsed.t.length < 4) throw new Error('bad');
          runPK(parsed);
        } catch (err) {
          body.querySelector('#pk-result-box').innerHTML = '<p style="color:#f472b6">分享码无效，请检查是否完整复制。</p>';
        }
      });
      body.querySelector('#pk-boss-demo').addEventListener('click', function () {
        runPK({
          t: ['DeepSeek', 'Qwen', 'GLM / 智谱', 'Kimi'],
          c: { 'DeepSeek': 6, 'Qwen': 6, 'GLM / 智谱': 6, 'Kimi': 6 },
          aa: { 'DeepSeek': 'janus-pro', 'Qwen': 'happy-wan', 'GLM / 智谱': 'glm-image' },
          mcp: 'mcp-cache'
        });
      });
      d.showModal();
    }

    function renderTeamUI() {
      var aiBasePath = (document.body.dataset.root || '') + 'assets/ai/';
      slotBoxes.forEach(function (box, idx) {
        var nm = team[idx];
        box.classList.toggle('is-selected', selectedSwapIdx === idx);
        box.classList.toggle('is-filled', !!nm);
        ['has-platform-frame','frame-codex','frame-claude','frame-trae','frame-aistudio','frame-cordis','frame-qwen','frame-zcode','frame-kimi','frame-grok'].forEach(function (cl) {
          box.classList.remove(cl);
        });
        if (!nm) {
          box.innerHTML = '<span>' + slotLabels[idx] + '</span><strong>空位</strong><em class="slot-fit-tag muted">等待入队</em>';
          return;
        }
        var p = getProfile(nm);
        var lv = constellations[nm] || 0;
        var modelName = getModelVariant(p, lv);
        var fit = getSlotFit(p, idx);
        var altObj = getActiveAlterObj(nm);
        var altCount = (unlockedAlters[nm] || []).length;
        var hasFrame = !!(unlockedFrames[nm] && p.frame);
        if (hasFrame) box.classList.add('has-platform-frame', p.frame.style);
        var hasAnyAlter = (p.alters || []).length > 0;
        box.innerHTML =
          '<div class="slot-top-row"><span>' + slotLabels[idx] + '</span>' +
            (hasFrame ? '<b class="slot-frame-tag">⌘ ' + p.frame.name + '</b>' : '') +
          '</div>' +
          '<div class="slot-char-row">' +
            '<img class="slot-avatar" src="' + aiBasePath + p.file + '" alt="' + nm + '">' +
            '<div class="slot-char-meta">' +
              '<strong>' + nm + '</strong>' +
              '<small class="slot-c-badge' + (lv >= 6 ? ' is-max' : '') + '">' + (lv >= 6 ? 'C6 满命' : 'C' + lv) + ' · ' + modelName + '</small>' +
            '</div>' +
          '</div>' +
          (altObj
            ? '<button type="button" class="slot-alter-pill" data-swap-alter="' + nm + '" title="' + (altCount > 1 ? '点击切换已解锁的异格形态' : altObj.kind) + '">✧ 异格 · ' + altObj.name + (altCount > 1 ? ' ⇄' : '') + '</button>'
            : '<small class="slot-alter-empty">' + (hasAnyAlter ? '未装备异格（点上方抽异格）' : '纯本体专精路线') + '</small>') +
          '<em class="slot-fit-tag fit-' + fit.level + '">' + fit.label + '</em>';

        var altPill = box.querySelector('[data-swap-alter]');
        if (altPill) {
          altPill.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (cycleAlterFor(nm)) {
              saveAIState();
              chars.forEach(function (c) {
                var h3 = c.querySelector('h3');
                if (h3 && h3.textContent === nm) updateConstellationUI(c, nm);
              });
              renderTeamUI();
              var curA = getActiveAlterObj(nm);
              if (logEl && curA) logEl.textContent = '⇄ ' + nm + ' 已切换异格：【' + curA.name + '】（' + curA.kind + '）';
            }
          });
        }
      });

      if (!evalPanel) return;
      var res = evaluateTeam(team);
      window.ZEZEZE_AI_STATE = { team: team, evalRes: res, constellations: constellations, activeAlter: activeAlter, equippedMcp: equippedMcp, equippedAssist: equippedAssist, assistName: (HONORABLE_ASSISTS[equippedAssist] || {}).name || '' };

      if (!res) {
        evalPanel.innerHTML = '<div class="eval-empty">✦ <strong>本体叠命座</strong>（低命基础→满命旗舰）+ <strong>纯模型异格</strong> + <strong>平台卡面装饰</strong> + <strong>MCP 圣遗物</strong>（自动本地存档）。点击下方任意角色卡可查看完整版本进化档案！</div>';
        return;
      }

      if (res.isMetaExact) unlockGlobalAch('ai-meta-team');
      if (res.totalStars === 12) unlockGlobalAch('ai-abyss-12');

      var dims = [
        { label: '核心攻坚 DPS', val: res.stats.dps, color: '#f472b6' },
        { label: '工程与工具流', val: res.stats.tool, color: '#c084fc' },
        { label: '全模态与上下文', val: res.stats.multi, color: '#38bdf8' },
        { label: '省Token性价比', val: res.stats.value, color: '#4ade80' }
      ];

      evalPanel.innerHTML =
        '<div class="eval-head">' +
          '<div class="eval-score-wrap">' +
            '<span class="eval-grade ' + res.tier.cls + '">' + res.tier.grade + '</span>' +
            '<div>' +
              '<div class="eval-power-line">实战战力 <strong>' + res.power.toLocaleString() + '</strong> <small>' + res.tier.title + '</small>' +
                '<button type="button" class="eval-cost-pill' + (res.costUSD >= 3.0 ? ' cost-high' : '') + '" id="ai-cost-toggle-pill" data-usd="' + res.costUSD + '" data-coffees="' + res.coffees + '" data-mode="once" title="点击切换：单次重度多智能体任务 / 月度高频估算">☕ 单次重度任务 ≈ ¥' + Math.round(res.costUSD * 7.2) + '（$' + res.costUSD + ' · ' + res.coffees + ' 杯冰美式）⇄</button>' +
              '</div>' +
              '<p class="eval-verdict">' + res.verdict + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="eval-actions">' +
            (team.length === 4 ? '<button type="button" class="mini-chip-btn active" id="btn-smart-sort">✨ 智能排阵</button>' : '') +
            (team.length === 4 ? '<button type="button" class="mini-chip-btn" id="btn-share-pk">⚔ 分享码/PK</button>' : '') +
            (team.length === 4 ? '<button type="button" class="mini-chip-btn" id="btn-export-team">📸 战报卡</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="eval-bars">' +
          dims.map(function (d) {
            return '<div class="eval-bar-item"><div class="eval-bar-label"><span>' + d.label + '</span><strong>' + d.val + '</strong></div>' +
              '<div class="eval-bar-track"><div class="eval-bar-fill" style="width:' + d.val + '%;background:' + d.color + '"></div></div></div>';
          }).join('') +
        '</div>' +
        '<div class="eval-bonds">' +
          (res.bonds.length
            ? res.bonds.map(function (b) {
                return '<span class="eval-bond-chip" title="' + b.desc + '"><strong>' + b.name + '</strong> +' + b.bonus + '</span>';
              }).join('')
            : '<span class="eval-bond-chip muted">暂无核心羁绊 · 版本最强：1号位 GPT + 2号位 Claude + 3号位 Seed + 4号位 Gemini</span>') +
        '</div>' +
        (res.stages.length
          ? '<div class="abyss-stages-box">' +
              '<div class="abyss-stages-head"><span>⚔ 深渊 12 层真实场景检定</span><span class="abyss-total-stars">总星数：' + res.totalStars + ' ★ / 12 ★</span></div>' +
              '<div class="abyss-stage-grid">' +
                res.stages.map(function (st) {
                  var starsStr = '★'.repeat(st.stars) + '☆'.repeat(3 - st.stars);
                  return '<div class="abyss-stage-card' + (st.stars === 3 ? ' full-star' : '') + '">' +
                    '<div class="abyss-stage-top"><span>' + st.name + '</span><span class="abyss-stars">' + starsStr + '</span></div>' +
                    '<p class="abyss-stage-note">' + st.tip + '</p></div>';
                }).join('') +
              '</div>' +
            '</div>'
          : '');

      var costToggleBtn = evalPanel.querySelector('#ai-cost-toggle-pill');
      if (costToggleBtn) {
        costToggleBtn.addEventListener('click', function () {
          var usd = Number(costToggleBtn.dataset.usd || 0);
          var c = Number(costToggleBtn.dataset.coffees || 0);
          var isOnce = costToggleBtn.dataset.mode === 'once';
          costToggleBtn.dataset.mode = isOnce ? 'month' : 'once';
          if (isOnce) {
            var mUsd = (usd * 60).toFixed(0);
            var mCny = Math.round(usd * 60 * 7.2);
            costToggleBtn.textContent = '📅 月度高频(2次/天) ≈ ¥' + mCny + '（$' + mUsd + ' · ' + Math.round(c * 60) + ' 杯冰美式）⇄';
          } else {
            costToggleBtn.textContent = '☕ 单次重度任务 ≈ ¥' + Math.round(usd * 7.2) + '（$' + usd + ' · ' + c + ' 杯冰美式）⇄';
          }
        });
      }
      var sortBtn = evalPanel.querySelector('#btn-smart-sort');
      if (sortBtn) {
        sortBtn.addEventListener('click', function () {
          var perms = [];
          function permute(arr, m) {
            if (!arr.length) { perms.push(m); return; }
            for (var i = 0; i < arr.length; i++) {
              var cur = arr.slice();
              var next = cur.splice(i, 1);
              permute(cur, m.concat(next));
            }
          }
          permute(team.slice(), []);
          var bestOrder = team.slice(), bestScore = -1;
          perms.forEach(function (ord) {
            var ev = evaluateTeam(ord);
            if (ev && ev.power > bestScore) { bestScore = ev.power; bestOrder = ord; }
          });
          var oldScore = res.power;
          team = bestOrder;
          selectedSwapIdx = -1;
          saveAIState();
          renderTeamUI();
          if (logEl) {
            var diff = bestScore - oldScore;
            logEl.textContent = diff > 0
              ? '✨ 智能排阵完成：战力飙升 +' + diff + '（当前 ' + bestScore.toLocaleString() + '）！'
              : '✨ 当前站位已是该阵容的最优排阵（战力 ' + bestScore.toLocaleString() + '）！';
          }
        });
      }

      var pkBtn = evalPanel.querySelector('#btn-share-pk');
      if (pkBtn) pkBtn.addEventListener('click', openSharePKModal);

      var expBtn = evalPanel.querySelector('#btn-export-team');
      if (expBtn) {
        expBtn.addEventListener('click', function () {
          var c = document.createElement('canvas'); c.width = 960; c.height = 580;
          var g = c.getContext('2d');
          var bg = g.createLinearGradient(0, 0, 960, 580);
          bg.addColorStop(0, '#0a0f22'); bg.addColorStop(1, '#161b33');
          g.fillStyle = bg; g.fillRect(0, 0, 960, 580);
          g.strokeStyle = 'rgba(251,191,36,0.45)'; g.lineWidth = 2; g.strokeRect(18, 18, 924, 544);

          g.fillStyle = '#fbbf24'; g.font = 'bold 25px sans-serif';
          g.fillText('✦ 2026 AI 圈深渊配队战报（12★检定）· zezeze.bbroot.com', 40, 58);
          g.fillStyle = res.tier.color; g.font = 'bold 46px sans-serif';
          g.fillText(res.tier.grade, 40, 124);
          g.fillStyle = '#f8fafc'; g.font = 'bold 24px sans-serif';
          g.fillText('战力 ' + res.power.toLocaleString() + '  ·  深渊 ' + res.totalStars + '★/12★  ·  约 $' + res.costUSD + '/次', 155, 114);

          team.forEach(function (nm, i) {
            var x = 40 + i * 224, y = 152;
            var p = getProfile(nm), fit = getSlotFit(p, i), lv = constellations[nm] || 0;
            var mv = getModelVariant(p, lv), alt = getActiveAlterObj(nm);
            g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, y, 206, 166);
            g.strokeStyle = fit.level === 'perfect' ? '#fbbf24' : (fit.level === 'good' ? '#38bdf8' : '#f472b6');
            g.lineWidth = 1.5; g.strokeRect(x, y, 206, 166);
            g.fillStyle = '#94a3b8'; g.font = '13px sans-serif'; g.fillText(slotLabels[i], x + 14, y + 24);
            g.fillStyle = '#fbbf24'; g.font = 'bold 20px sans-serif'; g.fillText(nm, x + 14, y + 54);
            g.fillStyle = '#f8fafc'; g.font = 'bold 12px sans-serif'; g.fillText((lv >= 6 ? 'C6 满命 · ' : 'C' + lv + ' · ') + mv.slice(0, 14), x + 14, y + 80);
            g.fillStyle = alt ? '#f472b6' : '#64748b'; g.font = 'bold 12px sans-serif';
            g.fillText(alt ? ('✧ 异格: ' + alt.name.slice(0, 15)) : ((p.alters || []).length ? '未装备异格' : '纯本体专精'), x + 14, y + 104);
            if (unlockedFrames[nm] && p.frame) {
              g.fillStyle = p.frame.color; g.font = 'bold 11px sans-serif';
              g.fillText('⌘ 装饰: ' + p.frame.name, x + 14, y + 124);
            }
            g.fillStyle = fit.level === 'meme' ? '#f472b6' : '#4ade80'; g.font = 'bold 13px sans-serif'; g.fillText(fit.label, x + 14, y + 148);
          });

          dims.forEach(function (d, i) {
            var x = 40 + i * 224, y = 352;
            g.fillStyle = '#cbd5e1'; g.font = '15px sans-serif'; g.fillText(d.label + '  ' + d.val, x, y);
            g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x, y + 12, 206, 10);
            g.fillStyle = d.color; g.fillRect(x, y + 12, Math.round(206 * d.val / 100), 10);
          });

          g.fillStyle = '#fde68a'; g.font = 'bold 15px sans-serif';
          var bText = res.bonds.length ? '触发羁绊：' + res.bonds.map(function (b) { return b.name + '(+' + b.bonus + ')'; }).join(' · ') : '触发羁绊：自由混搭阵型';
          g.fillText(bText.slice(0, 66), 40, 440);
          g.fillStyle = '#7dd3fc'; g.font = '14px sans-serif';
          g.fillText('深渊四关：' + res.stages.map(function (st) { return st.id + ' ' + '★'.repeat(st.stars); }).join('   |   '), 40, 478);
          g.fillStyle = '#94a3b8'; g.font = '14px sans-serif';
          g.fillText('评语：' + res.verdict.slice(0, 58), 40, 514);

          var a = document.createElement('a');
          a.download = 'ai-abyss-team-' + res.tier.grade + '-' + res.totalStars + 'star.png';
          a.href = c.toDataURL('image/png');
          a.click();
          showMiniToast('📸 2026 深渊配队战报卡已导出', res.tier.grade + ' · ' + res.totalStars + '★');
        });
      }
    }

    slotBoxes.forEach(function (box, idx) {
      box.title = '点击选中，再点另一槽位即可互换站位重算战力';
      box.addEventListener('click', function () {
        if (!team[idx]) return;
        if (selectedSwapIdx === -1) {
          selectedSwapIdx = idx;
          renderTeamUI();
        } else if (selectedSwapIdx === idx) {
          selectedSwapIdx = -1;
          renderTeamUI();
        } else {
          var tmp = team[selectedSwapIdx];
          team[selectedSwapIdx] = team[idx];
          team[idx] = tmp;
          selectedSwapIdx = -1;
          saveAIState();
          renderTeamUI();
          var ev = evaluateTeam(team);
          if (logEl && ev) logEl.textContent = '⇄ 已交换站位 · 当前实战战力：' + ev.power.toLocaleString() + '（' + ev.tier.grade + ' · ' + ev.totalStars + '★）';
        }
      });
    });

    function pullOneAI() {
      var pick = chars[Math.floor(Math.random() * chars.length)];
      var name = pick.querySelector('h3').textContent;
      constellations[name] = Math.min(6, (constellations[name] || 0) + 1);
      chars.forEach(function (c) { c.classList.remove('hit'); });
      pick.classList.add('hit');
      updateConstellationUI(pick, name);
      if (team.indexOf(name) === -1) {
        if (team.length >= 4) team.shift();
        team.push(name);
      }
      saveAIState();
      renderTeamUI();
      var p = getProfile(name);
      return { name: name, lv: constellations[name], model: getModelVariant(p, constellations[name]) };
    }

    if (pull1 && chars.length) {
      pull1.addEventListener('click', function () {
        var r = pullOneAI();
        showCharBanter(r.name);
        if (logEl) logEl.textContent = '✦ 本体金光：' + r.name + ' 晋升 ' + (r.lv >= 6 ? 'C6 满命完全体' : 'C' + r.lv) + ' → 解锁【' + r.model + '】！';
      });
    }
    if (pull4 && chars.length) {
      pull4.addEventListener('click', function () {
        team = [];
        selectedSwapIdx = -1;
        while (team.length < 4) { pullOneAI(); }
        var ev = evaluateTeam(team);
        showCharBanter(team[0]);
        if (logEl && ev) {
          logEl.textContent = '✦ 四人深渊配队：' + team.join(' + ') + ' · 评级 ' + ev.tier.grade + '（战力 ' + ev.power.toLocaleString() + ' · ' + ev.totalStars + '★）';
        }
      });
    }

    // 首次加载时自动渲染本地恢复的存档
    renderTeamUI();

    // 滚动解锁阅读成就 Toast
    var toast = document.getElementById('achieve-toast');
    var unlockedAch = {};
    var toastTimer = null;

    function showAchievement(ach) {
      if (!toast) return;
      toast.querySelector('.achieve-badge').textContent = '🏆 成就解锁 · ' + ach.badge;
      toast.querySelector('.achieve-title').textContent = ach.title;
      toast.querySelector('.achieve-desc').textContent = ach.desc;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 3600);
    }

    if ('IntersectionObserver' in window && hs.length) {
      var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('a')) : [];
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.id;
          links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + id); });
          var idx = hs.indexOf(en.target);
          var achList = DATA.articleAchievements || DATA.achievements || [];
          achList.forEach(function (ach) {
            var targetIdx = typeof ach.sectionIndex === 'number' ? ach.sectionIndex : ach.at;
            if (targetIdx === idx && !unlockedAch[idx]) {
              unlockedAch[idx] = true;
              showAchievement({
                badge: ach.badge || ('章节 ' + (idx < 10 ? '0' + idx : idx)),
                title: ach.title,
                desc: ach.desc
              });
            }
          });
        });
      }, { rootMargin: '-70px 0px -65% 0px' });
      hs.forEach(function (h2) { io.observe(h2); });
    }

    window.addEventListener('scroll', function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    }, { passive: true });
  }

  /* ---------- 回到顶部 ---------- */
  function initToTop() {
    var top = document.getElementById('toTop');
    if (!top) return;
    window.addEventListener('scroll', function () {
      top.classList.toggle('show', window.scrollY > 520);
    }, { passive: true });
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ---------- 启动 ---------- */
  initTheme();
  updateGlobalCounters();
  initHomePage();
  initGalleryPage();
  initArticlePage();
    initBonusTheater();
  initToTop();
})();


/* ---------- v5.2 增强模块：Web Audio 抽卡音效 + 祈愿历史记录 + 保底能量条 ---------- */
(function () {
  var HISTORY_KEY = 'zezeze_gacha_history_v1';
  var SOUND_KEY = 'zezeze_sound_on';
  var audioCtx = null;

  function isSoundOn() {
    try {
      var v = localStorage.getItem(SOUND_KEY);
      return v === null ? true : v === '1';
    } catch (e) { return true; }
  }

  function playTone(freq, delay, dur, type, vol) {
    if (!isSoundOn()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(vol || 0.09, audioCtx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + delay + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + delay);
      osc.stop(audioCtx.currentTime + delay + dur + 0.02);
    } catch (e) {}
  }

  window.zezezePlaySound = function (kind) {
    if (kind === 'SSR') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
        playTone(f, i * 0.075, 0.45, 'triangle', 0.11);
      });
    } else if (kind === 'SR') {
      [440, 554.37, 659.25, 880].forEach(function (f, i) {
        playTone(f, i * 0.07, 0.35, 'sine', 0.08);
      });
    } else if (kind === 'flip') {
      playTone(720, 0, 0.08, 'triangle', 0.05);
      playTone(980, 0.03, 0.09, 'sine', 0.05);
    } else {
      playTone(392, 0, 0.18, 'sine', 0.06);
      playTone(523.25, 0.07, 0.22, 'sine', 0.06);
    }
  };

  // Header sound toggle button
  var nav = document.querySelector('.site-nav');
  if (nav && !document.getElementById('sound-toggle')) {
    var sb = document.createElement('button');
    sb.id = 'sound-toggle';
    sb.type = 'button';
    sb.className = 'sound-toggle' + (isSoundOn() ? '' : ' muted');
    sb.title = '开关抽卡音效';
    sb.setAttribute('aria-label', '开关抽卡音效');
    sb.textContent = isSoundOn() ? '🔊' : '🔇';
    sb.addEventListener('click', function () {
      var next = !isSoundOn();
      try { localStorage.setItem(SOUND_KEY, next ? '1' : '0'); } catch (e) {}
      sb.textContent = next ? '🔊' : '🔇';
      sb.classList.toggle('muted', !next);
      if (next) window.zezezePlaySound('flip');
    });
    nav.appendChild(sb);
  }

  // Record history whenever gacha modal opens
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveHistory(arr) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(arr.slice(0, 80))); } catch (e) {}
  }

  function openHistoryModal() {
    var m = document.getElementById('history-modal');
    if (!m) {
      m = document.createElement('dialog');
      m.id = 'history-modal';
      m.className = 'history-modal';
      m.innerHTML =
        '<div class="history-head"><h3>✦ 祈愿历史与欧气雷达</h3><button type="button" class="pill-btn" id="history-close">关闭</button></div>' +
        '<div class="history-summary" id="history-summary"></div>' +
        '<div class="history-list" id="history-list"></div>';
      document.body.appendChild(m);
      m.querySelector('#history-close').addEventListener('click', function () { m.close(); });
      m.addEventListener('click', function (e) { if (e.target === m) m.close(); });
    }
    var list = loadHistory();
    var ssrCount = list.filter(function (x) { return x.rarity === 'SSR'; }).length;
    var rate = list.length ? Math.round((ssrCount / list.length) * 100) : 0;
    var rank = !list.length ? '尚未祈愿' : (rate >= 22 ? '欧皇降临' : (rate >= 12 ? '稳健玩家' : '保底战士'));

    m.querySelector('#history-summary').innerHTML =
      '<div><span>最近记录</span><strong>' + list.length + ' 抽</strong></div>' +
      '<div><span>金光出货率</span><strong>' + rate + '%</strong></div>' +
      '<div><span>欧气评级</span><strong>' + rank + '</strong></div>';

    var listEl = m.querySelector('#history-list');
    if (!list.length) {
      listEl.innerHTML = '<div style="text-align:center;padding:2rem 0;color:var(--muted)">还没有祈愿记录，快去抽一发十连吧 ✦</div>';
    } else {
      listEl.innerHTML = list.map(function (it) {
        return '<div class="history-row"><div><span class="rarity-badge rarity-' + it.rarity + '" style="position:static;margin-right:.5rem">' + it.rarity + '</span><strong>' + it.title + '</strong></div><small>' + it.time + '</small></div>';
      }).join('');
    }
    if (m.showModal) m.showModal(); else m.setAttribute('open', '');
  }

  // Wire history buttons & observe gacha pulls for sound + history logging
  document.querySelectorAll('[data-open-history]').forEach(function (btn) {
    btn.addEventListener('click', openHistoryModal);
  });

  // Sync pity bar & observe new pulls in #wish-grid
  function syncPityBar() {
    var fill = document.getElementById('pity-bar-fill');
    if (!fill) return;
    try {
      var st = JSON.parse(localStorage.getItem('zezeze_gacha_state_v1') || '{}');
      var pity = st.pity || 0;
      var max = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.gachaConfig.pityMax) || 10;
      fill.style.width = Math.min(100, Math.round((pity / max) * 100)) + '%';
    } catch (e) {}
  }
  syncPityBar();

  document.addEventListener('click', function (e) {
    if (e.target.closest('#wish-btn-1, #wish-btn-10, #dex-wish-10, #wish-again')) {
      setTimeout(function () {
        syncPityBar();
        var cards = document.querySelectorAll('#wish-grid .pull-card');
        if (!cards.length) return;
        var hist = loadHistory();
        var now = new Date();
        var ts = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
        var best = 'R';
        cards.forEach(function (c) {
          var r = c.querySelector('.rarity-badge').textContent.trim();
          var t = c.querySelector('.pull-caption').textContent.trim();
          if (r === 'SP' || r === 'SSR') best = 'SSR';
          else if (r === 'SR' && best !== 'SSR') best = 'SR';
          hist.unshift({ rarity: r, title: t, time: ts });
        });
        saveHistory(hist);
        window.zezezePlaySound(best);
      }, 60);
    } else if (e.target.closest('.pull-card, .card-flip-btn')) {
      window.zezezePlaySound('flip');
    } else if (e.target.closest('#ai-pull-1, #ai-pull-team')) {
      window.zezezePlaySound('SSR');
    }
  });
})();
