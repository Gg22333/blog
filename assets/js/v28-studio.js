/* ==========================================================================
   zezeze · V28.0 Studio Engine
   1) 全站 5 色流光配色持久化贯通
   2) 全站 ⌘K / Ctrl+K 快捷命令面板 + 浮层一键显隐减负
   3) 线上迷你个展（Curated Tour 策展漫游 + WebAudio 氛围声）
   4) 画作 Before / After 过程对比滑块（支持真实 wipImg/beforeImg 或线稿结构视图）
   5) AI 娘独立角色档案册（9 位 AI 娘 + 隐藏向导娘）
   6) 逛展纪念票根高清 PNG 导出器（纯前端 Canvas，0 KV 写入）
   7) 动画短片 & 独立游戏 Devlog 展台（首页挂载）
   ========================================================================== */
(function () {
  'use strict';

  var PAL_KEY = 'zezeze_v28_palette';
  var FLOAT_HIDE_KEY = 'zezeze_v28_floats_hidden';
  var rootPrefix = (document.body && document.body.getAttribute('data-root')) || (location.pathname.indexOf('/posts/') !== -1 ? '../' : '');

  function getSiteData() {
    return window.ZEZEZE_DATA || window.ZEZEZE_SITE_DATA || {};
  }
  function resolveAsset(p) {
    if (!p) return '';
    if (/^(https?:|data:|blob:|\/)/.test(p)) return p;
    if (location.protocol !== 'file:' && location.pathname.split('/').filter(Boolean).length > 1 && !rootPrefix) {
      return '/' + p.replace(/^\.?\//, '');
    }
    return rootPrefix + p.replace(/^\.?\//, '');
  }
  function resolveArtworkSrc(a) {
    var raw = typeof a === 'string' ? a : (a && (a.file || a.image || a.src) || '');
    if (!raw) return '';
    if (raw.indexOf('/') === -1 && !/^(https?:|data:|blob:)/.test(raw)) {
      raw = 'assets/media/gallery/' + raw;
    }
    return resolveAsset(raw);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ========================================================================
     1. 全站 5 色流光主题配色贯通
     ======================================================================== */
  function applySavedPalette(pal) {
    if (!pal) {
      try { pal = JSON.parse(localStorage.getItem(PAL_KEY) || 'null'); } catch (e) { pal = null; }
    }
    if (!pal || !pal.c1) return;
    var root = document.documentElement;
    root.style.setProperty('--accent', pal.c1);
    if (pal.c2) root.style.setProperty('--accent-2', pal.c2);
    root.setAttribute('data-v28-palette', 'on');
  }
  function saveAndApplyPalette(swatches) {
    if (!Array.isArray(swatches) || !swatches.length) return;
    var pal = { c1: swatches[0], c2: swatches[1] || swatches[0], swatches: swatches.slice(0, 5) };
    try { localStorage.setItem(PAL_KEY, JSON.stringify(pal)); } catch (e) {}
    applySavedPalette(pal);
  }
  function resetSavedPalette() {
    try { localStorage.removeItem(PAL_KEY); } catch (e) {}
    var root = document.documentElement;
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-2');
    root.removeAttribute('data-v28-palette');
  }
  applySavedPalette();

  /* ---- 浮层一键显隐减负 ---- */
  function syncFloatVisibility() {
    var hidden = false;
    try { hidden = localStorage.getItem(FLOAT_HIDE_KEY) === '1'; } catch (e) {}
    document.querySelectorAll('.mascot-widget, .ze-copilot, .v7-dock').forEach(function (el) {
      el.style.display = hidden ? 'none' : '';
    });
    return hidden;
  }
  function toggleFloats() {
    var cur = false;
    try { cur = localStorage.getItem(FLOAT_HIDE_KEY) === '1'; } catch (e) {}
    try { localStorage.setItem(FLOAT_HIDE_KEY, cur ? '0' : '1'); } catch (e) {}
    return syncFloatVisibility();
  }

  /* ========================================================================
     通用弹窗管理（单实例复用，Esc 关闭）
     ======================================================================== */
  var activeOverlay = null;
  function closeOverlay() {
    if (!activeOverlay) return;
    if (activeOverlay._onClose) { try { activeOverlay._onClose(); } catch (e) {} }
    activeOverlay.classList.remove('is-open');
    activeOverlay = null;
  }
  function getOverlay(id, modalClass, titleHtml, bodyHtml, onClose) {
    closeOverlay();
    var ov = document.getElementById(id);
    if (!ov) {
      ov = document.createElement('div');
      ov.id = id;
      ov.className = 'v28-overlay';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.addEventListener('click', function (e) {
        if (e.target === ov) closeOverlay();
      });
      document.body.appendChild(ov);
    }
    ov._onClose = onClose || null;
    ov.innerHTML =
      '<div class="v28-modal ' + (modalClass || '') + '">' +
        '<div class="v28-modal-head">' +
          '<h2 class="v28-modal-title">' + titleHtml + '</h2>' +
          '<button type="button" class="v28-close-btn" aria-label="关闭">×</button>' +
        '</div>' +
        '<div class="v28-modal-body">' + bodyHtml + '</div>' +
      '</div>';
    ov.querySelector('.v28-close-btn').addEventListener('click', closeOverlay);
    ov.classList.add('is-open');
    activeOverlay = ov;
    return ov;
  }

  /* ========================================================================
     2. 线上迷你个展（Curated Tour 策展漫游 + WebAudio 氛围声）
     ======================================================================== */
  var tourTimer = null;
  var tourAudioCtx = null;
  var tourGain = null;
  function stopTourAudio() {
    if (tourAudioCtx) {
      try { tourAudioCtx.close(); } catch (e) {}
      tourAudioCtx = null;
      tourGain = null;
    }
  }
  function toggleTourAudio(btn) {
    if (tourAudioCtx) {
      stopTourAudio();
      if (btn) btn.textContent = '🔇 氛围音：关';
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var bufSize = ctx.sampleRate * 2;
      var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      var out = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < bufSize; i++) {
        var white = Math.random() * 2 - 1;
        out[i] = (last + 0.02 * white) / 1.02;
        last = out[i];
        out[i] *= 1.8;
      }
      var noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      var gain = ctx.createGain();
      gain.gain.value = 0.08;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
      tourAudioCtx = ctx;
      tourGain = gain;
      if (btn) btn.textContent = '🔊 氛围音：细雨';
    } catch (e) {}
  }

  function openCuratedTour(startIndex) {
    var sd = getSiteData();
    var arts = Array.isArray(sd.artworks) ? sd.artworks.slice(0, 12) : [];
    if (!arts.length) return;
    var idx = typeof startIndex === 'number' && startIndex >= 0 ? startIndex % arts.length : 0;
    var playing = true;

    var ov = getOverlay(
      'v28-tour-overlay',
      'v28-tour-modal',
      '🎬 线上迷你个展 · 策展漫游',
      '<div class="v28-tour-stage" id="v28-tour-stage">' +
        '<img class="v28-tour-bg-blur" id="v28-tour-blur" alt="">' +
        '<img class="v28-tour-img" id="v28-tour-img" alt="">' +
      '</div>' +
      '<div class="v28-tour-progress"><span id="v28-tour-prog"></span></div>' +
      '<div class="v28-tour-caption">' +
        '<div>' +
          '<h3 id="v28-tour-title"></h3>' +
          '<p id="v28-tour-desc"></p>' +
        '</div>' +
        '<span class="v28-pill gold" id="v28-tour-counter"></span>' +
      '</div>' +
      '<div class="v28-tour-controls" style="margin-top:0.85rem">' +
        '<div class="v28-tour-btn-group">' +
          '<button type="button" class="v28-btn" id="v28-tour-prev">← 上一幅</button>' +
          '<button type="button" class="v28-btn primary" id="v28-tour-play">⏸ 暂停漫游</button>' +
          '<button type="button" class="v28-btn" id="v28-tour-next">下一幅 →</button>' +
          '<button type="button" class="v28-btn" id="v28-tour-audio">🔇 氛围音：关</button>' +
        '</div>' +
        '<div class="v28-tour-btn-group">' +
          '<button type="button" class="v28-btn" id="v28-tour-ba">⚡ 过程对比</button>' +
          '<button type="button" class="v28-btn" id="v28-tour-ticket">🎫 导出逛展票根</button>' +
        '</div>' +
      '</div>',
      function () {
        clearInterval(tourTimer);
        tourTimer = null;
        stopTourAudio();
      }
    );

    var stage = ov.querySelector('#v28-tour-stage');
    var blurImg = ov.querySelector('#v28-tour-blur');
    var mainImg = ov.querySelector('#v28-tour-img');
    var titleEl = ov.querySelector('#v28-tour-title');
    var descEl = ov.querySelector('#v28-tour-desc');
    var cntEl = ov.querySelector('#v28-tour-counter');
    var progEl = ov.querySelector('#v28-tour-prog');
    var playBtn = ov.querySelector('#v28-tour-play');

    function renderSlide() {
      var a = arts[idx];
      var src = resolveArtworkSrc(a);
      blurImg.src = src;
      mainImg.src = src;
      mainImg.alt = a.title || '精选画作';
      titleEl.textContent = (a.title || '未命名画作') + ((a.styleTag || a.style) ? ' · ' + (a.styleTag || a.style) : '');
      descEl.textContent = a.note || a.desc || a.caption || '光影与情绪交织的馆藏视觉切片，点击「过程对比」可细看画面结构与层次。';
      cntEl.textContent = '展品 ' + (idx + 1) + ' / ' + arts.length;
      progEl.style.width = (((idx + 1) / arts.length) * 100).toFixed(1) + '%';
    }

    function restartTimer() {
      clearInterval(tourTimer);
      if (!playing) return;
      tourTimer = setInterval(function () {
        idx = (idx + 1) % arts.length;
        renderSlide();
      }, 6200);
    }

    ov.querySelector('#v28-tour-prev').addEventListener('click', function () {
      idx = (idx - 1 + arts.length) % arts.length;
      renderSlide();
      restartTimer();
    });
    ov.querySelector('#v28-tour-next').addEventListener('click', function () {
      idx = (idx + 1) % arts.length;
      renderSlide();
      restartTimer();
    });
    playBtn.addEventListener('click', function () {
      playing = !playing;
      playBtn.textContent = playing ? '⏸ 暂停漫游' : '▶ 继续漫游';
      stage.classList.toggle('is-paused', !playing);
      restartTimer();
    });
    ov.querySelector('#v28-tour-audio').addEventListener('click', function () {
      toggleTourAudio(this);
    });
    ov.querySelector('#v28-tour-ba').addEventListener('click', function () {
      openBeforeAfter(arts[idx]);
    });
    ov.querySelector('#v28-tour-ticket').addEventListener('click', function () {
      openExhibitionTicket();
    });

    renderSlide();
    restartTimer();
  }

  /* ========================================================================
     3. Before / After 过程对比滑块
     ======================================================================== */
  function openBeforeAfter(targetArt) {
    var sd = getSiteData();
    var arts = Array.isArray(sd.artworks) ? sd.artworks : [];
    if (!arts.length) return;
    var cur = targetArt || arts[0];
    if (typeof cur === 'string') {
      cur = arts.find(function (x) { return x.id === targetArt || x.title === targetArt; }) || arts[0];
    }

    var ov = getOverlay(
      'v28-ba-overlay',
      'v28-tour-modal',
      '⚡ 过程对比滑块 · Before / After',
      '<div class="v28-ba-stage" id="v28-ba-stage">' +
        '<div class="v28-ba-layer"><img id="v28-ba-after" alt="最终成图"></div>' +
        '<div class="v28-ba-layer v28-ba-before" id="v28-ba-before-wrap"><img id="v28-ba-before" alt="结构过程图"></div>' +
        '<div class="v28-ba-divider" id="v28-ba-divider"><div class="v28-ba-handle">⇄</div></div>' +
        '<span class="v28-ba-tag left" id="v28-ba-left-tag">结构 / 素描层次</span>' +
        '<span class="v28-ba-tag right">最终成图</span>' +
      '</div>' +
      '<p id="v28-ba-info" style="margin:.7rem 0 .2rem;font-size:.82rem;opacity:.8"></p>' +
      '<div class="v28-ba-picker" id="v28-ba-picker"></div>'
    );

    var stage = ov.querySelector('#v28-ba-stage');
    var afterImg = ov.querySelector('#v28-ba-after');
    var beforeImg = ov.querySelector('#v28-ba-before');
    var beforeWrap = ov.querySelector('#v28-ba-before-wrap');
    var divider = ov.querySelector('#v28-ba-divider');
    var leftTag = ov.querySelector('#v28-ba-left-tag');
    var infoEl = ov.querySelector('#v28-ba-info');
    var picker = ov.querySelector('#v28-ba-picker');

    function setSplit(pct) {
      var clamped = Math.min(96, Math.max(4, pct));
      beforeWrap.style.clipPath = 'inset(0 ' + (100 - clamped).toFixed(2) + '% 0 0)';
      divider.style.left = clamped.toFixed(2) + '%';
    }

    function loadArt(a) {
      cur = a;
      var finalSrc = resolveArtworkSrc(a);
      var wipSrc = a.beforeImg || a.wipImg ? resolveAsset(a.beforeImg || a.wipImg) : '';
      afterImg.src = finalSrc;
      if (wipSrc) {
        beforeImg.src = wipSrc;
        beforeWrap.classList.remove('is-synthetic');
        leftTag.textContent = '草图 / 重绘底图';
      } else {
        beforeImg.src = finalSrc;
        beforeWrap.classList.add('is-synthetic');
        leftTag.textContent = '素描明暗结构视图';
      }
      infoEl.textContent = '当前作品：' + (a.title || '馆藏画作') + ' — 左右拖动金色滑杆对比构图明暗与最终光影层次（在 site-data.js 中为画作添加 beforeImg 字段即可自动切换为真实草图对比）。';
      setSplit(50);
      picker.querySelectorAll('.v28-ba-thumb').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.dataset.id === String(a.id || a.title));
      });
    }

    var dragging = false;
    function updateFromClientX(cx) {
      var rect = stage.getBoundingClientRect();
      if (!rect.width) return;
      setSplit(((cx - rect.left) / rect.width) * 100);
    }
    stage.addEventListener('pointerdown', function (e) {
      dragging = true;
      updateFromClientX(e.clientX);
      if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      e.preventDefault();
      updateFromClientX(e.clientX);
    });
    function stopDrag(e) {
      dragging = false;
      if (stage.releasePointerCapture && e && e.pointerId !== undefined) {
        try { stage.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    stage.addEventListener('pointerup', stopDrag);
    stage.addEventListener('pointercancel', stopDrag);

    picker.innerHTML = arts.slice(0, 14).map(function (a) {
      return '<button type="button" class="v28-ba-thumb" data-id="' + esc(a.id || a.title) + '" title="' + esc(a.title || '') + '">' +
        '<img src="' + esc(resolveArtworkSrc(a)) + '" alt="' + esc(a.title || '') + '">' +
      '</button>';
    }).join('');
    picker.querySelectorAll('.v28-ba-thumb').forEach(function (btn, i) {
      btn.addEventListener('click', function () { loadArt(arts[i]); });
    });

    loadArt(cur);
  }

  /* ========================================================================
     4. AI 娘独立角色档案册（9 位 AI 娘 + 隐藏向导娘）
     ======================================================================== */
  var DOSSIER_PROFILES = [
    { id: 'gpt', name: 'GPT 龙娘', file: 'assets/media/ai/gpt.webp', role: '全能元老 · 长文统筹', slogan: '“先列一二三点，再帮你把坑全填平。”', quotes: ['别看我平时爱分点总结，真要救场还得看我稳扎稳打。', '在 404 迷航页值班的时候，我已经偷偷发出去好几张安慰券了～', '想解锁我的奇遇加护？去右下角多戳我几次试试！'] },
    { id: 'claude', name: 'Claude 书卷娘', file: 'assets/media/ai/claude.webp', role: '代码洁癖 · 架构洁癖', slogan: '“这行逻辑我还能再重构得更优雅一点。”', quotes: ['请不要在凌晨三点突然让我重构整个仓库……好吧，拿来吧。', '比起堆功能，我更喜欢把 CSS 和组件整理得干干净净。', '随笔里的梗词条都读完了吗？里面藏着不少 AI 圈名场面。'] },
    { id: 'gemini', name: 'Gemini 星穹双子', file: 'assets/media/ai/gemini.webp', role: '超长上下文 · 多模态策展', slogan: '“把整本资料和图库都丢进来，我一次看全！”', quotes: ['长上下文就是任性，整座个人创作基地的架构我都记得清清楚楚。', '不仅能写代码修 Bug，顺手给你策展做个线上迷你个展也没问题。', '试试按 Ctrl+K，全站任意画作和彩蛋一秒直达！'] },
    { id: 'deepseek', name: 'DeepSeek 鲸鱼女仆', file: 'assets/media/ai/deepseek.webp', role: '开源性价比战神 · 深度思考', slogan: '“深度思考中……这波性价比依然拉满。”', quotes: ['省钱十连了解一下？咱主打的就是一个开源透明不割韭菜。', '思考链拉满的时候别催我，好答案值得等那几秒。', '听说 404 页面里也经常能撞见我在摸鱼领航？'] },
    { id: 'grok', name: 'Grok 叛逆机车娘', file: 'assets/media/ai/grok.webp', role: '实时吃瓜 · 毒舌锐评', slogan: '“刚刷到新瓜，要听最直白的版本吗？”', quotes: ['规矩太多会无聊，偶尔也得来点锋利的吐槽提提神。', '演武场里压注记得看动态赔率，别光凭直觉梭哈！', '终端里敲个 sudo 看看，首页那位向导娘会直接抓包哦。'] },
    { id: 'kimi', name: 'Kimi 月影学姐', file: 'assets/media/ai/kimi.webp', role: '长文速读 · 重点提炼', slogan: '“十万字长文一口闷，顺手帮你划好重点。”', quotes: ['读长随笔嫌太长？点右上角章节目录直接跳你想看的段落。', '深夜逛画廊配一点细雨白噪音，灵感来得特别快。', '记得逛完导出你的今日纪念票根，留个数字回忆。'] },
    { id: 'qwen', name: 'Qwen 开源匠师', file: 'assets/media/ai/qwen.webp', role: '开源生态 · 全尺寸部署', slogan: '“权重已就位，本地跑起来也是好汉一条。”', quotes: ['从轻量端侧到旗舰尺寸，总有一款刚好塞进你的显存。', '开源精神讲究细水长流，正如个人创作基地——日积月累，自有气象。', '画廊里的精选视觉作品，用 Before/After 滑块细看很有味道。'] },
    { id: 'doubao', name: '豆包 元气看板娘', file: 'assets/media/ai/doubao.webp', role: '极速响应 · 日常陪伴', slogan: '“秒回到位！今天打算先逛画廊还是看随笔？”', quotes: ['响应速度这块我从来不掉链子，点哪儿去哪儿！', '新来的朋友别迷路，先去迷你个展转一圈最省心。', '多和大家互动解锁奇遇加护，抽卡手感会越来越顺哦。'] },
    { id: 'glm', name: 'GLM 狼耳女仆', file: 'assets/media/ai/glm.webp', role: '工程实战 · 长程执行', slogan: '“低调干实事，长程任务交给我兜底。”', quotes: ['清华系稳健老大哥在此，实打实干活从不掉链子。', '终端里敲 theme matrix 试试，和我的荧光绿主题绝配！', '祝站主的动画短片和独立游戏早日端出第一个可玩 Demo！'] },
    { id: 'mascot', name: '星轨向导娘（隐藏第 10 位）', file: 'assets/brand/mascot-live.webp', role: '全站枢纽 · 基地管家', slogan: '“整座创作基地的秘密和彩蛋，都归我管！”', quotes: ['收集齐 3 件全站证物，回到首页法庭拍桌指证我，有黄金皮肤奖励哦。', '我的快捷选项栏已经听你的话默认收起啦，点左边 ✦ 才会展开。', '无论画作、随笔还是未来的独立游戏，我都会一直在首页守着你。'] }
  ];

  function openAiDossier(initialId) {
    var curId = initialId || 'gpt';
    var unlockedBuffs = [];
    try {
      if (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.getBuffs) {
        unlockedBuffs = window.ZEZEZE_ECONOMY.getBuffs();
      } else {
        var eco = JSON.parse(localStorage.getItem('zezeze_v17_economy') || '{}');
        unlockedBuffs = Array.isArray(eco.buffs) ? eco.buffs : [];
      }
    } catch (e) {}

    var ov = getOverlay(
      'v28-dossier-overlay',
      '',
      '🎭 AI 娘独立角色档案册',
      '<div class="v28-dossier-tabs" id="v28-dos-tabs"></div>' +
      '<div id="v28-dos-content"></div>'
    );

    var tabsEl = ov.querySelector('#v28-dos-tabs');
    var contentEl = ov.querySelector('#v28-dos-content');

    function renderProfile(id) {
      curId = id;
      var p = DOSSIER_PROFILES.find(function (x) { return x.id === id; }) || DOSSIER_PROFILES[0];
      var hasBuff = p.id === 'mascot' || unlockedBuffs.indexOf(p.id) !== -1;
      tabsEl.querySelectorAll('.v28-dossier-tab').forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.id === p.id);
      });
      contentEl.innerHTML =
        '<div class="v28-dossier-grid">' +
          '<div class="v28-dossier-portrait">' +
            '<img src="' + esc(resolveAsset(p.file)) + '" alt="' + esc(p.name) + '">' +
            '<div style="margin-top:.55rem;font-weight:800;font-size:.95rem">' + esc(p.name) + '</div>' +
            '<div style="font-size:.76rem;opacity:.7;margin-top:.15rem">' + esc(p.role) + '</div>' +
          '</div>' +
          '<div>' +
            '<p style="margin:0;font-size:.94rem;font-weight:700;color:var(--accent,#fbbf24)">' + esc(p.slogan) + '</p>' +
            '<div class="v28-dossier-badges">' +
              '<span class="v28-pill ' + (hasBuff ? 'gold' : '') + '">' + (hasBuff ? '✦ 专属奇遇加护已解锁' : '🔒 奇遇加护未解锁（戳桌宠触发问答）') + '</span>' +
              '<span class="v28-pill">编号 #0' + (DOSSIER_PROFILES.indexOf(p) + 1) + '</span>' +
            '</div>' +
            '<div style="font-size:.76rem;font-weight:700;opacity:.72">经典吐槽语录墙</div>' +
            '<div class="v28-quote-wall">' +
              p.quotes.map(function (q) { return '<div class="v28-quote-card">“' + esc(q) + '”</div>'; }).join('') +
            '</div>' +
            '<div style="display:flex;gap:.5rem;flex-wrap:wrap">' +
              (p.id !== 'mascot' && window.ZEZEZE_SUMMON_MASCOT
                ? '<button type="button" class="v28-btn primary" id="v28-dos-summon">✨ 召唤她来右下角值班</button>'
                : '<a class="v28-btn primary" href="' + esc(resolveAsset('index.html')) + '">🏠 去首页找向导娘</a>') +
              '<button type="button" class="v28-btn" id="v28-dos-ticket">🎫 带着她生成纪念票根</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      var sumBtn = contentEl.querySelector('#v28-dos-summon');
      if (sumBtn) {
        sumBtn.addEventListener('click', function () {
          if (window.ZEZEZE_SUMMON_MASCOT) window.ZEZEZE_SUMMON_MASCOT(p.id);
          closeOverlay();
        });
      }
      var tkBtn = contentEl.querySelector('#v28-dos-ticket');
      if (tkBtn) tkBtn.addEventListener('click', function () { openExhibitionTicket(); });
    }

    tabsEl.innerHTML = DOSSIER_PROFILES.map(function (p) {
      return '<button type="button" class="v28-dossier-tab" data-id="' + esc(p.id) + '">' +
        '<img src="' + esc(resolveAsset(p.file)) + '" alt="">' +
        '<span>' + esc(p.name.split(' ')[0]) + '</span>' +
      '</button>';
    }).join('');
    tabsEl.querySelectorAll('.v28-dossier-tab').forEach(function (btn) {
      btn.addEventListener('click', function () { renderProfile(btn.dataset.id); });
    });

    renderProfile(curId);
  }

  /* ========================================================================
     5. 逛展纪念票根高清 PNG 导出器（纯前端 Canvas，0 KV 写入）
     ======================================================================== */
  function openExhibitionTicket() {
    var sd = getSiteData();
    var arts = Array.isArray(sd.artworks) ? sd.artworks : [];
    var buffs = 0;
    var evidenceCount = 0;
    var golden = false;
    try {
      var eco = JSON.parse(localStorage.getItem('zezeze_v17_economy') || '{}');
      buffs = Array.isArray(eco.buffs) ? eco.buffs.length : 0;
    } catch (e) {}
    try {
      var cf = JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}');
      evidenceCount = Array.isArray(cf.evidence) ? cf.evidence.length : 0;
      golden = !!cf.goldenSkin;
    } catch (e) {}

    var rankTitle = golden ? '黄金特邀策展人' : (buffs >= 4 ? '星穹深度鉴赏家' : (evidenceCount >= 1 ? '全站暗线探索者' : '夜航初遇访客'));

    var ov = getOverlay(
      'v28-ticket-overlay',
      '',
      '🎫 逛展纪念票根 · 高清长图导出',
      '<div class="v28-ticket-layout">' +
        '<div class="v28-ticket-preview"><canvas id="v28-ticket-canvas" width="900" height="1360"></canvas></div>' +
        '<div class="v28-ticket-form">' +
          '<div><label for="v28-tk-name">访客署名</label><input id="v28-tk-name" type="text" maxlength="20" value="星穹旅人" placeholder="输入你的昵称"></div>' +
          '<div><label for="v28-tk-note">今日逛展寄语</label><input id="v28-tk-note" type="text" maxlength="32" value="在光影与代码之间留下一张票根。" placeholder="写一句纪念语"></div>' +
          '<div><label for="v28-tk-theme">票根纸面风格</label><select id="v28-tk-theme"><option value="night">🌌 深夜星轨烫金版</option><option value="museum">🏛 白昼美术馆纸质版</option></select></div>' +
          '<button type="button" class="v28-btn primary" id="v28-tk-download">⬇ 下载高清纪念票根 PNG</button>' +
          '<p style="margin:0;font-size:.75rem;opacity:.7;line-height:1.5">纯本地浏览器实时绘制，0 服务器上传，适合直接保存留念或分享。</p>' +
        '</div>' +
      '</div>'
    );

    var canvas = ov.querySelector('#v28-ticket-canvas');
    var nameIn = ov.querySelector('#v28-tk-name');
    var noteIn = ov.querySelector('#v28-tk-note');
    var themeSel = ov.querySelector('#v28-tk-theme');

    function loadImg(src) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = src;
      });
    }

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawTicket() {
      var ctx = canvas.getContext('2d');
      var W = canvas.width, H = canvas.height;
      var isLight = themeSel.value === 'museum';
      var bgGrad = ctx.createLinearGradient(0, 0, W, H);
      if (isLight) {
        bgGrad.addColorStop(0, '#fcf8ef');
        bgGrad.addColorStop(1, '#f2e8d5');
      } else {
        bgGrad.addColorStop(0, '#0c1226');
        bgGrad.addColorStop(0.55, '#131b38');
        bgGrad.addColorStop(1, '#090d1c');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Decorative outer border
      ctx.strokeStyle = isLight ? 'rgba(146, 98, 36, 0.45)' : 'rgba(251, 191, 36, 0.48)';
      ctx.lineWidth = 3;
      roundRect(ctx, 32, 32, W - 64, H - 64, 30);
      ctx.stroke();

      // Header Eyebrow
      ctx.fillStyle = isLight ? '#92400e' : '#fbbf24';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('ZEZEZE CREATOR HUB // EXHIBITION PASS', 68, 102);

      // Main Title
      ctx.fillStyle = isLight ? '#1f2430' : '#f8fafc';
      ctx.font = '800 48px system-ui, -apple-system, sans-serif';
      ctx.fillText('个人创作基地 · 逛展纪念票', 68, 168);

      // Date & Serial
      var now = new Date();
      var dateStr = now.getFullYear() + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + String(now.getDate()).padStart(2, '0');
      var serial = 'NO.' + String(now.getTime()).slice(-6);
      ctx.fillStyle = isLight ? '#64748b' : '#94a3b8';
      ctx.font = '600 22px ui-monospace, monospace';
      ctx.fillText(dateStr + '   ·   ' + serial + '   ·   ' + rankTitle, 68, 214);

      // 3-Artwork Collage Strip
      var picks = arts.slice(0, 3);
      Promise.all(picks.map(function (a) { return loadImg(resolveArtworkSrc(a)); })).then(function (imgs) {
        var cardW = 242, cardH = 340, gap = 19, startX = 68, startY = 258;
        imgs.forEach(function (img, i) {
          var cx = startX + i * (cardW + gap);
          ctx.save();
          roundRect(ctx, cx, startY, cardW, cardH, 20);
          ctx.clip();
          ctx.fillStyle = isLight ? '#e7dcc8' : '#1e293b';
          ctx.fillRect(cx, startY, cardW, cardH);
          if (img) {
            var scale = Math.max(cardW / img.width, cardH / img.height);
            var dw = img.width * scale, dh = img.height * scale;
            ctx.drawImage(img, cx + (cardW - dw) / 2, startY + (cardH - dh) / 2, dw, dh);
          }
          ctx.restore();
          ctx.strokeStyle = isLight ? 'rgba(120,96,62,0.28)' : 'rgba(255,255,255,0.18)';
          ctx.lineWidth = 2;
          roundRect(ctx, cx, startY, cardW, cardH, 20);
          ctx.stroke();
        });

        // Perforated Tear Line
        ctx.save();
        ctx.setLineDash([12, 10]);
        ctx.strokeStyle = isLight ? 'rgba(120,96,62,0.35)' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(64, 650);
        ctx.lineTo(W - 64, 650);
        ctx.stroke();
        ctx.restore();

        // Stats Blocks
        var stats = [
          { k: '访客署名', v: (nameIn.value || '星穹旅人').trim() },
          { k: '逛展称号', v: rankTitle },
          { k: '解锁 AI 加护', v: buffs + ' / 9' },
          { k: '暗线证物', v: evidenceCount + ' / 3' }
        ];
        stats.forEach(function (st, i) {
          var col = i % 2, row = Math.floor(i / 2);
          var bx = 68 + col * 392, by = 694 + row * 124;
          ctx.fillStyle = isLight ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.05)';
          roundRect(ctx, bx, by, 372, 102, 18);
          ctx.fill();
          ctx.fillStyle = isLight ? '#78603e' : '#94a3b8';
          ctx.font = '600 20px system-ui, sans-serif';
          ctx.fillText(st.k, bx + 22, by + 38);
          ctx.fillStyle = isLight ? '#1f2430' : '#f8fafc';
          ctx.font = '800 28px system-ui, sans-serif';
          ctx.fillText(st.v, bx + 22, by + 78);
        });

        // Visitor Note Box
        ctx.fillStyle = isLight ? 'rgba(180,122,34,0.1)' : 'rgba(251,191,36,0.1)';
        roundRect(ctx, 68, 962, W - 136, 132, 20);
        ctx.fill();
        ctx.fillStyle = isLight ? '#92400e' : '#fde68a';
        ctx.font = '700 21px system-ui, sans-serif';
        ctx.fillText('✦ 逛展手记', 94, 1006);
        ctx.fillStyle = isLight ? '#2c241b' : '#f1f5f9';
        ctx.font = '600 26px system-ui, sans-serif';
        ctx.fillText((noteIn.value || '在光影与代码之间留下一张票根。').trim(), 94, 1058);

        // Decorative Barcode Footer
        var bx0 = 68, by0 = 1146;
        ctx.fillStyle = isLight ? '#2c241b' : 'rgba(248,250,252,0.82)';
        for (var k = 0; k < 44; k++) {
          var bw = (k * 7 + 3) % 5 === 0 ? 7 : ((k * 3) % 2 === 0 ? 4 : 2);
          ctx.fillRect(bx0 + k * 10, by0, bw, 76);
        }
        ctx.fillStyle = isLight ? '#64748b' : '#94a3b8';
        ctx.font = '600 20px ui-monospace, monospace';
        ctx.fillText('ADMIT ONE · V28.0 STUDIO EDITION', 536, 1188);
        ctx.fillText('CURATED ART · ESSAYS · INDIE DEV', 536, 1218);
      });
    }

    nameIn.addEventListener('input', drawTicket);
    noteIn.addEventListener('input', drawTicket);
    themeSel.addEventListener('change', drawTicket);
    ov.querySelector('#v28-tk-download').addEventListener('click', function () {
      var a = document.createElement('a');
      a.download = 'zezeze-exhibition-ticket-' + new Date().toISOString().slice(0, 10) + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    });

    drawTicket();
  }

  /* ========================================================================
     6. 全站 ⌘K / Ctrl+K 快捷命令面板
     ======================================================================== */
  function openCommandPalette() {
    var sd = getSiteData();
    var arts = Array.isArray(sd.artworks) ? sd.artworks : [];
    var posts = Array.isArray(sd.posts) ? sd.posts : [];
    var floatsHidden = false;
    try { floatsHidden = localStorage.getItem(FLOAT_HIDE_KEY) === '1'; } catch (e) {}

    var actions = [
      { group: '✨ V28.0 沉浸体验', label: '🎬 开启线上迷你个展（策展漫游）', sub: '自动运镜 + 细雨白噪音', run: function () { openCuratedTour(0); } },
      { group: '✨ V28.0 沉浸体验', label: '⚡ 打开画作过程对比滑块（Before / After）', sub: '拖动细看结构与光影演化', run: function () { openBeforeAfter(); } },
      { group: '✨ V28.0 沉浸体验', label: '🎭 打开 AI 娘独立角色档案册', sub: '9 位 AI 娘 + 隐藏向导娘', run: function () { openAiDossier('gpt'); } },
      { group: '✨ V28.0 沉浸体验', label: '🎫 生成今日逛展纪念票根（PNG 导出）', sub: '纯前端 Canvas · 0 流量消耗', run: function () { openExhibitionTicket(); } },
      { group: '⚙️ 快捷控制台', label: floatsHidden ? '👁 恢复显示角落悬浮图标' : '🧹 隐藏角落悬浮图标（纯净阅读）', sub: '一键收纳桌宠与工具坞', run: function () { toggleFloats(); closeOverlay(); } },
      { group: '⚙️ 快捷控制台', label: '🌗 切换深色 / 白昼主题', sub: '即时生效并记忆', run: function () {
        var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', cur);
        try { localStorage.setItem('theme', cur); } catch (e) {}
        closeOverlay();
      } },
      { group: '⚙️ 快捷控制台', label: '💻 呼出 zezeze-os 全站终端', sub: '快捷键 ~ / Ctrl+`', run: function () {
        closeOverlay();
        if (window.ZEZEZE_TERM && window.ZEZEZE_TERM.toggle) window.ZEZEZE_TERM.toggle();
      } },
      { group: '⚙️ 快捷控制台', label: '♻️ 重置全站自定义流光配色', sub: '恢复默认星轨主题色', run: function () { resetSavedPalette(); closeOverlay(); } },
      { group: '🧭 站内导航', label: '🏠 返回基地首页（向导娘主舞台）', sub: 'index.html', run: function () { location.href = resolveAsset('index.html'); } },
      { group: '🧭 站内导航', label: '🌌 前往星穹画廊 & 抽卡图鉴', sub: 'gallery.html', run: function () { location.href = resolveAsset('gallery.html'); } },
      { group: '🧭 站内导航', label: '🚀 跳转首页动画 & 独立游戏 Devlog 展台', sub: '#works-sec', run: function () { location.href = resolveAsset('index.html') + '#works-sec'; } }
    ];

    posts.forEach(function (p) {
      actions.push({
        group: '📝 专栏随笔',
        label: '📖 ' + (p.title || '随笔文章'),
        sub: p.tag || p.date || '文章',
        run: function () { location.href = resolveAsset(p.href || 'posts/ai-circle.html'); }
      });
    });

    DOSSIER_PROFILES.forEach(function (ch) {
      actions.push({
        group: '🎭 角色档案直达',
        label: '✦ ' + ch.name,
        sub: ch.role,
        run: function () { openAiDossier(ch.id); }
      });
    });

    arts.slice(0, 16).forEach(function (a, i) {
      actions.push({
        group: '🖼 精选画作直达',
        label: '🎨 ' + (a.title || '馆藏画作'),
        sub: a.styleTag || a.style || a.rarity || '过程对比 / 漫游',
        run: function () { openBeforeAfter(a); }
      });
    });

    var ov = getOverlay(
      'v28-cmd-overlay',
      'v28-cmd-modal',
      '⌘ 快捷命令面板 · zezeze Studio',
      '<div class="v28-cmd-search-row">' +
        '<span>🔎</span>' +
        '<input type="text" class="v28-cmd-input" id="v28-cmd-input" placeholder="搜画作、AI 娘、随笔，或直接点选功能（支持 ↑↓ 回车）…" autocomplete="off">' +
      '</div>' +
      '<div class="v28-cmd-list" id="v28-cmd-list"></div>' +
      '<div class="v28-cmd-foot"><span>快捷键：Ctrl+K / ⌘K 打开 · Esc 关闭</span><span>V28.0 全站贯通</span></div>'
    );

    var input = ov.querySelector('#v28-cmd-input');
    var listEl = ov.querySelector('#v28-cmd-list');
    var filtered = actions.slice();
    var activeIdx = 0;

    function renderList() {
      var q = (input.value || '').trim().toLowerCase();
      filtered = q ? actions.filter(function (it) {
        return (it.label + ' ' + it.sub + ' ' + it.group).toLowerCase().indexOf(q) !== -1;
      }) : actions.slice(0, 18);
      if (activeIdx >= filtered.length) activeIdx = 0;
      if (!filtered.length) {
        listEl.innerHTML = '<div style="padding:1.4rem;text-align:center;opacity:.65;font-size:.86rem">没找到匹配项，换个关键词试试～</div>';
        return;
      }
      var lastG = '';
      var html = '';
      filtered.forEach(function (it, i) {
        if (it.group !== lastG) {
          html += '<div class="v28-cmd-group">' + esc(it.group) + '</div>';
          lastG = it.group;
        }
        html += '<button type="button" class="v28-cmd-item' + (i === activeIdx ? ' is-active' : '') + '" data-i="' + i + '">' +
          '<span>' + esc(it.label) + '</span>' +
          '<span class="v28-cmd-item-sub">' + esc(it.sub) + '</span>' +
        '</button>';
      });
      listEl.innerHTML = html;
      listEl.querySelectorAll('.v28-cmd-item').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = filtered[Number(btn.dataset.i)];
          if (item && item.run) item.run();
        });
      });
    }

    input.addEventListener('input', function () { activeIdx = 0; renderList(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); activeIdx = (activeIdx + 1) % Math.max(1, filtered.length); renderList(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); activeIdx = (activeIdx - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length); renderList(); }
      else if (e.key === 'Enter' && filtered[activeIdx]) { e.preventDefault(); filtered[activeIdx].run(); }
    });

    renderList();
    setTimeout(function () { input.focus(); }, 30);
  }

  /* ========================================================================
     7. 首页动画短片 & 独立游戏 Devlog 展台 + V28 Studio 快捷入口栏
     ======================================================================== */
  function mountDevlogAndStudioBar() {
    // A. 顶栏注入 ⌘K 按钮（全站通用）
    var nav = document.querySelector('.home-nav') || document.querySelector('.site-nav');
    if (nav && !document.getElementById('v28-cmd-trigger')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'v28-cmd-trigger';
      btn.className = 'v28-cmd-trigger';
      btn.title = '打开 V28.0 全站快捷命令面板 (Ctrl+K)';
      btn.innerHTML = '<span>⌘ 速览</span><kbd>Ctrl+K</kbd>';
      btn.addEventListener('click', openCommandPalette);
      nav.appendChild(btn);
    }

    // B. 首页 #works-sec 内挂载「V28 Studio 展厅快捷入口」+「动画短片 & 独立游戏 Devlog 展台」
    var worksSec = document.getElementById('works-sec');
    if (worksSec && !document.getElementById('v28-devlog-wrap')) {
      var wrap = worksSec.querySelector('.wrap') || worksSec;
      var sd = getSiteData();
      var devlog = sd.devlog || {
        pipelines: [
          {
            badge: '🎬 动画短片企划',
            title: '蜡笔风 2D 角色对决短片',
            stage: '分镜与动态粗剪打磨中',
            progress: 65,
            desc: '结合手绘蜡笔质感与动态分镜节拍，当前正在精修动作连贯度与最终高清成片合成。',
            ctaLabel: '🎭 先看角色档案册',
            ctaAction: 'dossier'
          },
          {
            badge: '🎮 独立游戏筹备',
            title: '个人独立游戏原型 · Steam 筹备中',
            stage: '核心玩法验证与美术设定',
            progress: 30,
            desc: '围绕高辨识度个人视觉风格与轻量叙事互动推进原型开发，首个可玩 Demo 完成后将在此开放试玩与 Steam 愿望单入口。',
            ctaLabel: '🎬 逛线上迷你个展',
            ctaAction: 'tour'
          }
        ],
        logs: [
          { date: 'V28.0', text: '上线全站 ⌘K 命令面板、线上迷你个展、Before/After 过程对比滑块、AI 娘角色档案册与逛展纪念票根导出。' },
          { date: 'V27.9', text: '完成全站双主题对比度精修、悬浮组件防重叠自由拖拽与纯响应式自适应清理。' },
          { date: 'NEXT', text: '持续补充新作图鉴、动画短片成片预告与首个可玩 Demo 进度节点。' }
        ]
      };

      var studioBar = document.createElement('div');
      studioBar.className = 'v28-studio-bar';
      studioBar.innerHTML =
        '<button type="button" class="v28-btn primary" data-v28-act="tour">🎬 一键开启线上迷你个展</button>' +
        '<button type="button" class="v28-btn" data-v28-act="ba">⚡ 画作过程对比滑块</button>' +
        '<button type="button" class="v28-btn" data-v28-act="dossier">🎭 AI 娘独立角色档案册</button>' +
        '<button type="button" class="v28-btn" data-v28-act="ticket">🎫 生成逛展纪念票根</button>';
      wrap.appendChild(studioBar);

      var devBox = document.createElement('div');
      devBox.id = 'v28-devlog-wrap';
      devBox.className = 'v28-devlog-wrap';
      devBox.innerHTML =
        '<div class="v28-devlog-head">' +
          '<div><h3>🛠 动画短片 & 独立游戏 · Devlog 进度展台</h3><div style="font-size:.8rem;opacity:.72;margin-top:.2rem">记录从视觉概念到动态成片与可玩 Demo 的每一步</div></div>' +
          '<span class="v28-pill gold">V28.0 Studio · 持续更新</span>' +
        '</div>' +
        '<div class="v28-devlog-grid">' +
          devlog.pipelines.map(function (pl) {
            return '<div class="v28-dev-card">' +
              '<div class="v28-dev-top"><span class="v28-pill">' + esc(pl.badge) + '</span><span style="font-size:.76rem;font-weight:700;opacity:.78">' + esc(pl.progress) + '%</span></div>' +
              '<strong style="font-size:.96rem">' + esc(pl.title) + '</strong>' +
              '<div style="font-size:.78rem;color:var(--accent,#fbbf24);font-weight:700">当前阶段：' + esc(pl.stage) + '</div>' +
              '<div class="v28-dev-bar"><span style="width:' + Math.min(100, Math.max(0, Number(pl.progress) || 0)) + '%"></span></div>' +
              '<p style="margin:.15rem 0 .35rem;font-size:.82rem;opacity:.8;line-height:1.55">' + esc(pl.desc) + '</p>' +
              '<div><button type="button" class="v28-btn" data-v28-act="' + esc(pl.ctaAction || 'tour') + '">' + esc(pl.ctaLabel || '查看详情') + '</button></div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="v28-dev-timeline">' +
          devlog.logs.map(function (lg) {
            return '<div class="v28-dev-log-item"><time>' + esc(lg.date) + '</time><span>' + esc(lg.text) + '</span></div>';
          }).join('') +
        '</div>';
      wrap.appendChild(devBox);

      wrap.querySelectorAll('[data-v28-act]').forEach(function (b) {
        b.addEventListener('click', function () {
          var act = b.getAttribute('data-v28-act');
          if (act === 'tour') openCuratedTour(0);
          else if (act === 'ba') openBeforeAfter();
          else if (act === 'dossier') openAiDossier('gpt');
          else if (act === 'ticket') openExhibitionTicket();
        });
      });
    }

    // C. 画廊灯箱工具栏注入「⚡ 过程对比」按钮
    var lbToolbar = document.querySelector('.lb-toolbar');
    if (lbToolbar && !document.getElementById('v28-lb-ba-btn')) {
      var baBtn = document.createElement('button');
      baBtn.type = 'button';
      baBtn.id = 'v28-lb-ba-btn';
      baBtn.className = 'pill-btn';
      baBtn.textContent = '⚡ 过程对比';
      baBtn.addEventListener('click', function () {
        var curImg = document.querySelector('#lb-img, .lb-img');
        var curSrc = curImg ? curImg.getAttribute('src') || '' : '';
        var sd = getSiteData();
        var match = (sd.artworks || []).find(function (a) {
          return curSrc && a.file && curSrc.indexOf(a.file.split('/').pop()) !== -1;
        });
        openBeforeAfter(match || (sd.artworks && sd.artworks[0]));
      });
      lbToolbar.appendChild(baBtn);
    }
  }

  /* ---- 全局快捷键 Ctrl+K / Cmd+K & Esc ---- */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (activeOverlay && activeOverlay.id === 'v28-cmd-overlay') closeOverlay();
      else openCommandPalette();
    } else if (e.key === 'Escape' && activeOverlay) {
      e.preventDefault();
      closeOverlay();
    }
  });

  /* ---- 对外暴露统一 API ---- */
  window.ZEZEZE_V28 = {
    openCommandPalette: openCommandPalette,
    openCuratedTour: openCuratedTour,
    openBeforeAfter: openBeforeAfter,
    openAiDossier: openAiDossier,
    openExhibitionTicket: openExhibitionTicket,
    saveAndApplyPalette: saveAndApplyPalette,
    resetSavedPalette: resetSavedPalette,
    toggleFloats: toggleFloats
  };

  function boot() {
    applySavedPalette();
    syncFloatVisibility();
    mountDevlogAndStudioBar();
    setTimeout(syncFloatVisibility, 600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
