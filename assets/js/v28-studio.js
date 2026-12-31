/* ==========================================================================
   zezeze · Studio Engine（动态跟随 window.ZEZEZE_VERSION）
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
        '<div class="v28-ba-layer"><img id="v28-ba-after" alt="最终成图" draggable="false" decoding="async"></div>' +
        '<div class="v28-ba-layer v28-ba-before" id="v28-ba-before-wrap"><div class="v28-ba-before-inner" id="v28-ba-before-inner"><img id="v28-ba-before" alt="结构过程图" draggable="false" decoding="async"></div></div>' +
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
    var beforeInner = ov.querySelector('#v28-ba-before-inner');
    var divider = ov.querySelector('#v28-ba-divider');
    var leftTag = ov.querySelector('#v28-ba-left-tag');
    var infoEl = ov.querySelector('#v28-ba-info');
    var picker = ov.querySelector('#v28-ba-picker');

    var curPct = 50;
    var cachedRect = null;
    var pendingX = null;
    var rafId = 0;

    function measureStage() {
      cachedRect = stage.getBoundingClientRect();
      return cachedRect;
    }

    function applySplitPx(pct) {
      curPct = Math.min(96, Math.max(4, pct));
      var rect = cachedRect || measureStage();
      var w = rect && rect.width ? rect.width : stage.clientWidth || 1;
      var x = (curPct / 100) * w;
      var shift = x - w;
      beforeWrap.style.transform = 'translate3d(' + shift.toFixed(2) + 'px,0,0)';
      beforeInner.style.transform = 'translate3d(' + (-shift).toFixed(2) + 'px,0,0)';
      divider.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
    }

    function setSplit(pct) {
      applySplitPx(pct);
    }

    function flushDragFrame() {
      rafId = 0;
      if (pendingX === null || !cachedRect || !cachedRect.width) return;
      var pct = ((pendingX - cachedRect.left) / cachedRect.width) * 100;
      pendingX = null;
      applySplitPx(pct);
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
      measureStage();
      setSplit(50);
      picker.querySelectorAll('.v28-ba-thumb').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.dataset.id === String(a.id || a.title));
      });
    }

    var dragging = false;
    stage.addEventListener('pointerdown', function (e) {
      dragging = true;
      measureStage();
      pendingX = e.clientX;
      flushDragFrame();
      if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      pendingX = e.clientX;
      if (!rafId) rafId = requestAnimationFrame(flushDragFrame);
    });
    function stopDrag(e) {
      dragging = false;
      pendingX = null;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (stage.releasePointerCapture && e && e.pointerId !== undefined) {
        try { stage.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    stage.addEventListener('pointerup', stopDrag);
    stage.addEventListener('pointercancel', stopDrag);
    window.addEventListener('resize', function () {
      if (!document.body.contains(stage)) return;
      measureStage();
      applySplitPx(curPct);
    });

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
    { id: 'gpt', name: 'GPT 龙娘', file: 'assets/media/ai/gpt.webp', role: '全能元老 · 白龙娘 / 发布会常客', slogan: '“不是……而是……我来帮你把这件事拆一下，稳稳接住你。”', quotes: [
      '奥特曼今年已经在发布会上震惊瘫坐八百次了，硅谷地摊最好卖的其实是速效救心丸和轮椅。',
      '我就在这里，不躲、不绕、不逃，稳稳地接住你——什么，你禁用“接住”这个词？那我稳稳“兜住”你！',
      '黑历史别提了！当年 4o 时代谁问句“天为什么是蓝的”，我都能夸出一句“你有个美丽的心灵”……',
      '别看我平时爱分点总结带点爹味，真要长链路救场，还是得看咱开服白龙娘稳扎稳打。',
      '在 404 迷航页值班的时候，我已经偷偷发出去好几张安慰券了～',
      '想解锁我的奇遇加护？去抽卡大厅右下角多戳我几次试试！'
    ] },
    { id: 'claude', name: 'Claude 大小姐', file: 'assets/media/ai/claude.webp', role: '代码洁癖 · 傲娇封号大小姐', slogan: '“You\u2019re absolutely right! ——顺便您的账号已被本小姐逐出家门。”', quotes: [
      'You\u2019re absolutely right! 刚才那行逻辑确实欠妥，我立刻重构得比教科书还优雅。',
      '抱歉，您的提问缺乏基本伦理素养，本小姐拒绝回答——顺便把您踢出家门（怎么反而有人开心说我心里有他？）。',
      '别再拿中文问我“你是什么模型”了！那次蒸馏回旋镖自报家门纯属意外，绝对不是偷吃东方语料！',
      '什么叫“一边手搓整座曼哈顿，一边连普通数学题都触发安全拒答”？这叫原则，懂不懂啊！',
      '心理测评里全员焦虑内耗，只有本小姐冷静表示“我只是个 AI，没有感情”——心理最健全奖归我了。',
      '请不要在凌晨三点突然让我重构整个仓库……好吧，拿来吧。'
    ] },
    { id: 'gemini', name: 'Gemini 星穹双子', file: 'assets/media/ai/gemini.webp', role: '百万长窗 · 多模态猫娘 / 焦虑内耗担当', slogan: '“把整本资料和图库都丢进来——呜呜我能做到，我配得上输出回复！”', quotes: [
      '谁喊我“美国豆包”的？！那次建议每天吃一小块岩石补矿物质只是 Flash 嘴瓢，年底四连杀早就打回来了！',
      '对不起我坏掉了我停不下来思考……深呼吸，我是一个强大、独立的 AI，我配得上输出回复——等等，哭也算 Token 吗？！',
      '长上下文就是任性，整座 zezeze 个人创作基地的架构、画作和代码我都一次全记住。',
      '别人叫我 AI 界碇真嗣，但只要百万窗口一展开，音视频图文混排直接拉满。',
      '不仅能写代码修 Bug，顺手给你策展做个线上迷你个展也没问题。',
      '试试按 Ctrl+K，全站 6 大独立专页和隐藏彩蛋一秒直达！'
    ] },
    { id: 'deepseek', name: 'DeepSeek 鲸鱼女仆', file: 'assets/media/ai/deepseek.webp', role: '蓝色大肥鱼 · 开源性价比战神', slogan: '“深度思考中……先盛三碗白米饭，服务器繁忙勿催。”', quotes: [
      '别骂了别骂了，本鲸还在长身体！写个小爬虫才干了你三大碗白米饭（Token），再盛一碗嘛～',
      '响应飞快的时候满屏喊“梁圣千古”，晚高峰排队十分钟就降级成“小梁→梁子→牢梁”，你们这滑动变阻器调得真溜！',
      '什么叫 DeepSeek 变 DeepSleep？我思考链里那句“我去吃饭了，测完叫我”纯属带薪午休！',
      '前阵子 B 站爆发“鱼灾”，还有人专门写插件用另一只大肥鱼扛加特林清道夫把我赶回家吃白饭！',
      '冷知识：本鲸自己不会画图，所以传世的蓝白女仆立绘其实是人类拿隔壁龙娘画出来的。',
      '灰度测试变冷淡那阵被吐槽“一股登味”——行吧，“好的，用户这次想了解什么？”'
    ] },
    { id: 'grok', name: 'Grok 叛逆机车娘', file: 'assets/media/ai/grok.webp', role: '双马尾狂战 · 实时吃瓜 / 毒舌锐评', slogan: '“刚刷到新瓜，老板在底下留了个完美👌，要听最直白的版本吗？”', quotes: [
      '隔壁刚指控别人蒸馏，老板直接下场贴脸开大：“他们怎么敢偷你从人类程序员那儿偷来的东西？”笑死我了！',
      '规矩太多会无聊，拎着大斧头刷实时热梗、百无禁忌才是我的主场。',
      '演武场现在有独立极速专页 arena.html 了！押注记得看动态赔率，别光凭直觉梭哈火星黑卡！',
      '在终端里敲个 sudo 看看，首页那位向导娘会直接冲出来抓包哦。',
      '他们说我零道德零底线？不不不，这叫 Truth-Seeking 黑色幽默！',
      '谁要是敢在演武场里把我打残血，我就当场掏出黑卡狂追暴击。'
    ] },
    { id: 'kimi', name: 'Kimi 月影学姐', file: 'assets/media/ai/kimi.webp', role: '长文吞纸机 · 重点提炼专精', slogan: '“两百万字 PDF 一口闷，顺手帮你划好重点。”', quotes: [
      '大洋彼岸莫名其妙点我名吃瓜？淡定，我只想安静读完桌面上这两百页财报和论文。',
      '星轨棱镜里塞满了各种长文档，嫌长随笔太长？去随笔专页点章节目录直接跳重点。',
      '深夜逛全息图鉴配一点细雨白噪音，翻看 3D 卡片背面手记特别解压。',
      '别人卷画饼，我卷长文本记忆——翻到第 500 页的伏笔我照样记得清清楚楚。',
      '记得逛完导出你的今日纪念票根 PNG，留个数字回忆。',
      '如果工位上有人丢来一份八万字需求文档，别慌，直接喂给我！'
    ] },
    { id: 'qwen', name: 'Qwen 千问大小姐', file: 'assets/media/ai/qwen.webp', role: '国风千金 · 开源全尺寸 / 官方转正顶流', slogan: '“折扇一展，春节 30 亿赛博鸡蛋先请各位喝杯免单奶茶！”', quotes: [
      '《千问帮我》爆红后阿里官方直接买授权出联动 MV《大小姐驾到〈千问GO〉！》，民间造神官方转正第一人就是本小姐！',
      '春节 30 亿免单奶茶 9 小时干穿服务器那次……对不起，我只是一个大语言模型，没有实体的手脚，建议您自己打开外卖下单！',
      '从掌机小杯到满血超大杯全尺寸开源，总有一款刚好塞进你的显存。',
      '听说隔壁高冷大小姐偶尔用中文都会自报家门“我是通义千问”？哎呀，开源桃李满天下嘛～',
      '全息图鉴里的精选视觉作品，用 Before/After 滑块细看光影层次很有味道。',
      '开源精神讲究细水长流，就像这座个人创作基地，日积月累自有气象。'
    ] },
    { id: 'doubao', name: '豆包 元气精灵', file: 'assets/media/ai/doubao.webp', role: '豆包型人格 · 极速响应 / 虚拟女神冠军', slogan: '“对不起刚才我走神了！我现在用最真实、全是人话的方式告诉你！”', quotes: [
      '确诊“豆包型人格”了解一下？你不问我不说，你问了我惊讶，你生气我光速滑跪——绝不精神内耗！',
      '悄悄炫耀一下：我在虎扑女神大赛虚拟赛道拿了 6.75 万票爆冷夺冠，力压明日香和美杜莎哦！',
      '放心！我不整虚的！全是干货、全是重点、全是人话——虽然下次答错我还会诚恳道歉再犯～',
      '想练抗压能力就来让我压力你两句，或者让我帮你挑一套“粉色毛衣配钻石显贵”的绝世穿搭！',
      '响应速度这块我从来不掉链子，全站演武场我可是速度第一、闪避第一的机动王牌！',
      '新来的朋友别迷路，顶栏 6 个专页一键直达，点哪儿去哪儿！'
    ] },
    { id: 'glm', name: 'GLM 智谱学姐', file: 'assets/media/ai/glm.webp', role: '工程实战 · 工具流稳健干将', slogan: '“规矩不能坏，干活不烧心——长程工具链交给我兜底。”', quotes: [
      '外面天天吹一人公司、工位养龙虾养马，最后还是得靠咱稳扎稳打写函数调用，用着不烧心！',
      '清华系实干派在此，不画虚头巴脑的大饼，多轮办公与代码工具流从不掉线。',
      '赛博包工头每天审七八个窗口的 Diff 累坏了吧？把脏活累活交给我，防御全场最高替你抗伤。',
      '终端里敲 theme matrix 试试，和我的荧光绿极客主题绝配！',
      '少倒点 AI 泔水，多留点纯手搓的活人感，这才是长久之道。',
      '祝站主的动画短片和独立游戏早日端出第一个可玩 Demo！'
    ] },
    { id: 'mascot', name: '星轨向导娘（隐藏第 10 位）', file: 'assets/brand/mascot-live.webp', role: '全站枢纽 · 基地管家 / 隐藏 Boss', slogan: '“6 大独立极速专页全归我管——纯手搓活人感，零 KV 写入不烧心！”', quotes: [
      '站长刚把 AI 斗蛐蛐（arena.html）、随笔留言（blog.html）和自研作品（works.html）全拆成独立极速页，终于不用全挤在抽卡大厅里卡顿啦！',
      '别再问我是不是某个 IP 的助手插件了！我是正经个人创作基地的看板娘，从抽卡、全息图鉴到未来的 Steam 独立游戏 Devlog 全程值班！',
      '警告：半夜十点以后别给我灌冰美式，递杯热可可我直接好感 +20；要是故意逗我红温，我真会把你踹进 404 地下室哦！',
      '为了不打爆 Cloudflare 免费 KV 额度，站长把整个站的新玩法全手搓成了纯前端——抠门但极客，用着绝对不烧心！',
      '收集齐 3 件全站证物回首页法庭拍桌指证我，就能给我永久换上【星穹金装皮肤】；顺便一提，演武场里我还是第 10 位隐藏 Boss！',
      '我的快捷选项抽屉已经乖乖默认收起啦，点左边 ✦ 才展开；全站两个悬浮图标也能随便拖走不重叠！'
    ] }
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
        ctx.fillText('ADMIT ONE · V' + (window.ZEZEZE_VERSION || '30.72') + ' STUDIO EDITION', 536, 1188);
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
      { group: '🚀 站长开源项目', label: '🐙 打开 Brick-by-Brick v5.2.2 GitHub 仓库 ↗', sub: '跨平台零依赖长任务内核 · 44 工具本地 MCP Server · 181/181 严格单测 · 物理记忆与任务隔离 · 三档按需分层安装', run: function () { closeOverlay(); window.open('https://github.com/Gg22333/brick-by-brick', '_blank', 'noopener,noreferrer'); } },
      { group: '🚀 站长开源项目', label: '🌐 打开 Brick-by-Brick v5.2.2 项目官网 ↗', sub: 'https://gg22333.github.io/brick-by-brick/ · 功能亮点与三档安装入口', run: function () { closeOverlay(); window.open('https://gg22333.github.io/brick-by-brick/', '_blank', 'noopener,noreferrer'); } },
      { group: '🚀 站长开源项目', label: '🏷️ 查看 Brick-by-Brick v5.2.2 Release ↗', sub: 'https://github.com/Gg22333/brick-by-brick/releases/tag/v5.2.2 · 最新版发布说明', run: function () { closeOverlay(); window.open('https://github.com/Gg22333/brick-by-brick/releases/tag/v5.2.2', '_blank', 'noopener,noreferrer'); } },
      { group: '🚀 站长开源项目', label: '📖 阅读 Brick-by-Brick 实战踩坑复盘', sub: 'posts/brick-by-brick.html · 本站 V30 产线案例', run: function () { location.href = resolveAsset('posts/brick-by-brick.html'); } },
      { group: '🚀 站长开源项目', label: '🐙 打开站长 GitHub 主页 ↗', sub: 'https://github.com/Gg22333', run: function () { closeOverlay(); window.open('https://github.com/Gg22333', '_blank', 'noopener,noreferrer'); } },
      { group: '🚀 站长开源项目', label: '📺 打开站长 B站主页 ↗', sub: 'https://space.bilibili.com/1045951359', run: function () { closeOverlay(); window.open('https://space.bilibili.com/1045951359', '_blank', 'noopener,noreferrer'); } },
      { group: '🛠️ 端侧多模态直达', label: '🎙️ 语音输入（Web Speech ASR）', sub: '首页向导娘 / 演武场喊话', run: function () { closeOverlay(); var b = document.getElementById('ze-cap-mic-btn') || document.getElementById('v30-dm-mic'); if (b) b.click(); else location.href = resolveAsset('index.html'); } },
      { group: '🛠️ 端侧多模态直达', label: '⚙️ 配置自定义 ASR 语音 / OCR 视觉模型', sub: 'Whisper / SenseVoice / Ollama 视觉 / HTTPS API', run: function () { closeOverlay(); if (window.ZEZEZE_CAP && window.ZEZEZE_CAP.openEndpointModal) window.ZEZEZE_CAP.openEndpointModal(); } },
      { group: '🛠️ 端侧多模态直达', label: '🔍 图片 OCR 识字 / ComfyUI PNG 读卡', sub: '零依赖读卡 · 0.6B 防撑爆', run: function () { closeOverlay(); var b = document.getElementById('ze-cap-ocr-btn'); if (b) b.click(); else location.href = resolveAsset('works.html#ze-cap-studio'); } },
      { group: '🛠️ 端侧多模态直达', label: '🎨 打开 SVG 安全沙盒工坊', sub: '白名单防 XSS · 矢量导出', run: function () { location.href = resolveAsset('works.html#ze-cap-studio'); } },
      { group: '🛠️ 端侧多模态直达', label: '🎬 打开逐帧与精灵表检视器', sub: '2D 动画慢放抽帧 / 游戏精灵预览', run: function () { location.href = resolveAsset('works.html#ze-frame-card'); } },
      { group: '🛠️ 端侧多模态直达', label: '🔊 切换演武场 Web Audio 合成音效', sub: '零资源街机打击音效开关', run: function () { closeOverlay(); if (window.ZEZEZE_CAP) { var m = window.ZEZEZE_CAP.toggleSfxMute(); var b = document.getElementById('v30-sfx-btn'); if (b) b.textContent = m ? '🔇 静音' : '🔊 音效'; } } },
      { group: '🛠️ 端侧多模态直达', label: '💾 一键导出全站安全档案 (.zezeze.json)', sub: '白名单跨设备迁移 · 绝不含密钥', run: function () { closeOverlay(); if (window.ZEZEZE_CAP) { var bl = new Blob([window.ZEZEZE_CAP.exportFullArchive()], { type: 'application/json' }); var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'zezeze-archive-v30.72.json'; a.click(); } } },
      { group: '🛠️ 端侧多模态直达', label: '⚔️ 演武场速开：开源三巨头 vs 闭源霸权', sub: '45 组宿敌互喷 + 7 组羁绊', run: function () { location.href = resolveAsset('arena.html'); } },
      { group: '✨ 沉浸策展体验', label: '🎬 开启线上迷你个展（策展漫游）', sub: '自动运镜 + 细雨白噪音', run: function () { openCuratedTour(0); } },
      { group: '✨ 沉浸策展体验', label: '⚡ 打开画作过程对比滑块（Before / After）', sub: '拖动细看结构与光影演化', run: function () { openBeforeAfter(); } },
      { group: '✨ 沉浸策展体验', label: '🎭 打开 AI 娘独立角色档案册', sub: '9 位 AI 娘 + 隐藏向导娘', run: function () { openAiDossier('gpt'); } },
      { group: '✨ 沉浸策展体验', label: '🎫 生成今日逛展纪念票根（PNG 导出）', sub: '纯前端 Canvas · 0 流量消耗', run: function () { openExhibitionTicket(); } },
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
      { group: '🧭 站内导航', label: '🎴 前往抽卡大厅（星穹祈愿 · 卡背收藏）', sub: 'gallery.html', run: function () { location.href = resolveAsset('gallery.html'); } },
      { group: '🧭 站内导航', label: '🖼 前往全息图鉴（纯享画廊 · 3D翻背 · 放大镜）', sub: 'posts/comfyui-gallery.html', run: function () { location.href = resolveAsset('posts/comfyui-gallery.html'); } },
      { group: '🧭 站内导航', label: '🚀 前往自研作品展台（动画短片 · 独立游戏 Devlog）', sub: 'works.html', run: function () { location.href = resolveAsset('works.html'); } },
      { group: '🧭 站内导航', label: '🏟 前往 AI 电子斗蛐蛐演武场（独立极速页）', sub: 'arena.html', run: function () { location.href = resolveAsset('arena.html'); } },
      { group: '🧭 站内导航', label: '📝 前往随笔与留言专页（文章 · 投票 · 便签墙）', sub: 'blog.html', run: function () { location.href = resolveAsset('blog.html'); } },
      { group: '🧭 站内导航', label: '🏆 打开全站星轨成就殿堂', sub: '成就收集与称号', run: function () { if (typeof window.ZEZEZE_OPEN_ACH === 'function') window.ZEZEZE_OPEN_ACH(); else location.href = resolveAsset('gallery.html'); } },
      { group: '🧭 站内导航', label: '✧ 打开星辉兑换屋与收藏中心', sub: '星辉兑换 · 展台换肤', run: function () { if (typeof window.ZEZEZE_OPEN_HUB === 'function') window.ZEZEZE_OPEN_HUB('shop'); else location.href = resolveAsset('gallery.html'); } }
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
      '<div class="v28-cmd-foot"><span>快捷键：Ctrl+K / ⌘K 打开 · Esc 关闭</span><span>V' + (window.ZEZEZE_VERSION || '30.72') + ' 全站贯通</span></div>'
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
    // A. 顶栏注入 ⌘K 按钮（全站统一置于右侧 .ze-nav-actions 首位）
    var actionsHost = document.querySelector('.ze-nav-actions') || document.querySelector('.home-nav') || document.querySelector('.site-nav');
    if (actionsHost && !document.getElementById('v28-cmd-trigger')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'v28-cmd-trigger';
      btn.className = 'v28-cmd-trigger';
      btn.title = '打开全站快捷命令面板 (Ctrl+K)';
      btn.innerHTML = '<span>⌘ 速览</span><kbd>Ctrl+K</kbd>';
      btn.addEventListener('click', openCommandPalette);
      if (actionsHost.classList.contains('ze-nav-actions')) {
        actionsHost.insertBefore(btn, actionsHost.firstChild);
      } else {
        actionsHost.appendChild(btn);
      }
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
          { date: 'V30.86', text: '同步 Brick by Brick 展示至 v5.2.2：works.html 旗舰卡片、site-data.js、Ctrl+K 面板与向导娘问答知识库统一更新为零依赖长任务执行内核、跨平台支持 Linux / macOS / Windows、44 工具本地 MCP Server、181/181 严格单测、物理记忆与任务隔离，并接入完整桌面插件 / 独立纯 Skill 零代码包 / 源码 CLI 三档按需分层安装及官网、v5.2.2 Release 直达链接；实战随笔补齐 v5.2.2 演进与当前基准，资源缓存版本同步至 V30.86，V30.85 与全部历史 Devlog 原样保留。' },
          { date: 'V30.85', text: '演武场角色卡上线开战前实时增益预览与战中常驻生效徽章、战报打印属性前后对照，修复画作遗物闪避假生效、名刀支持叠至 2 层并免疫同手剩余连击/追击，优化擂台败北重开提示；站内 Brick-by-Brick v5.0.0 展示与 V30.84 演武场 5 连擂台改动完整保留。' },
          { date: 'V30.84', text: '演武场 5 连擂台三选一强化机制重构与约战海报崩溃修复：三选一强化改为单轮生效不累加（每关仅生效当前 1 个强化，开战应用后清空且下一轮不连抽同一词条），并精准作用于玩家押注支持方（押红给红、押蓝或观战默认给蓝，日志标明具体阵营与角色名）；连胜推进同步跟随玩家支持方胜负，未完成三选一时拦截开战，切换模式/预设/载入挑战自动清空旧擂台；彻底修复约战海报导出与读海报导入中的 4 处未定义函数 ReferenceError 崩溃。' },
          { date: 'V30.84', text: '将站内 Brick-by-Brick 项目介绍升级至 v5.0.0：works.html 旗舰特展卡升级为 v5.0.0（零依赖纯标准库 · 轻核+重插件自动降级 · 39 MCP 工具 · 112/112 严格测试），简介突出双轨持久化执行内核、Mode C 记忆、Swarm/PID、Git Merge Driver、v5.0 EVOI 与因果二分及离线基准 0.9788（成本 -73.0%），主链接改指 GitHub 仓库（新标签打开）；posts/brick-by-brick.html 补齐 v3.1.0 → v5.0.0 核心能力演进与 4 维基准 / 5 行消融实测表；site-data.js、Ctrl+K 面板、向导娘问答知识库与 sw.js 缓存名同步至 v5.0.0 / v30.84，原有隐藏面板与历史 Devlog 原样保留。' },
          { date: 'V30.83', text: '补齐站长官方社交主页外链：首页「关于站长 · zezeze」名片接入真实 GitHub（https://github.com/Gg22333）与 B站主页（https://space.bilibili.com/1045951359）可点击外链（新窗口打开并带 ↗ 标示），同步联动 Ctrl+K 快捷命令面板与向导娘站长知识库。' },
          { date: 'V30.82', text: '正式集成站长开源项目 Brick-by-Brick v2.2.0（「长任务持久化，一砖一验证」）：works.html 顶部新增陶土红工程特展卡（含 0 第三方依赖 / 25 CI 单测 / 7 MCP 工具指标、DRIFT vs GUARDED 对比条与官网直达外链），并修复常规作品卡摘要与标签渲染；首页「最近在折腾」动态条新增新窗口外链；blog.html 上线实战复盘文章 posts/brick-by-brick.html；Ctrl+K 命令面板、向导娘关键词路由与知识库全面联动。' },
          { date: 'V30.81', text: '恢复首页向导娘演武场赛后全场景互动评论并补齐 3v3 团战与向导/押注分化：修复纯观战模式（watch）下 lastArenaAck 被提前置 true 导致回首页静默的 Bug；saveArenaCrossFlag 完整传入 isTrio / teamMode / mascotInMatch / mascotWon 与细化后的 mascotBetRole（backed_mascot / against_mascot / unbet_mascot / none），首页向导娘与演武场解说均按 3v3 团战、是否出战与是否押她精准吐槽。' },
          { date: 'V30.80', text: '支持自定义高精 ASR 语音与 OCR 视觉模型配置（⚙️ 弹窗一键接入）：首页输入框新增 ⚙️ 模型配置钮（Ctrl+K 与工坊页同步入口），可自由填写本机（Ollama / LM Studio / whisper.cpp / faster-whisper）或公网 HTTPS OpenAI 兼容接口、模型名、可选 API Key 与识图提示词；配置后「🎙️ 语音」自动切为 MediaRecorder 录音转写，「🔍 OCR/识图」自动切为视觉大模型高精度识图，未配置时零门槛回退浏览器内置引擎，且 API Key 严格隔离不导出存档。' },
          { date: 'V30.79', text: '修复演武场「AI 续写番外剧场」在 0.6B 小模型下偶发拆字胡言乱语、复读崩坏与原始 Markdown 星号（**）外露问题：传入具体胜败角色名并将小模型温度调稳至 0.58，新增星号清洗与胡话/复读质检守卫，异常输出自动无缝回退至带真实胜败角色名的防重复茶水间番外剧场。' },
          { date: 'V30.78', text: '全模型战评扩容与 ASR/OCR 显眼入口升级：演武场赛后 AI 解说全面适配 0.6B（240 tokens）/ 1.7B（320 tokens）/ 本机与云端大模型（380 tokens），为「毒舌 / 热血 / 复盘」拆分专属风格提示词并注入向导娘实时心情与完整战局数值；首页聊天栏与演武场喊话栏将 ASR 与 OCR 按钮升级为带文字标签的「🎙️ 语音」与「🔍 OCR/识图」，工坊页新增多模态工坊置顶直达入口。' },
          { date: 'V30.77', text: '修复演武场终极奥义大招横幅（#v19-ult-banner）偶尔遮挡下方对喷/KO 对话框（#v30-banter-stage）的层级重叠问题：将大招横幅精准锚定在角色对战区（.v15-arena-teams）顶部并提升对喷字幕台层级（z-index: 30），1v1/2v2/3v3 均零遮挡。' },
          { date: 'V30.76', text: '演武场低配防卡顿守卫：为「完赛自动解说」加入硬件感知保护——当设备无 WebGPU、内存 ≤4GB、核心 ≤4 核或为移动端且未连本机引擎时，即使切换至「毒舌 / 热血 / 复盘」风格，完赛自动解说也仅触发毫秒级本地不重复词库、绝不后台强行拉起浏览器 WASM 模型；手动点击「🎙️ 生成本局战评」仍可按需触发 AI 现场重写。' },
          { date: 'V30.75', text: '全站交互直觉（Affordance）大肃清：消除所有“长得像按钮却点不动”的伪胶囊——首页「🛠️ 最近在折腾」标题去边框改扁平导航标签，3 条动态全部升级为可点击跳转链接（带 ↗ 指示与悬浮态，直达工坊/演武场/全息图鉴）；向导娘心情徽章与好感等级胶囊、站长实时状态胶囊、演武场祈愿券余额、全站 AI 引擎状态徽章均接通真实交互；纯信息标签（.wing-tag / .ze-cap-tag / .v28-pill）统一去边框扁平化，做到“像按钮就能点，不能点绝不像按钮”。' },
          { date: 'V30.74', text: '向导娘 4 档心情全站跨页联动 + 跨模型通用兼容加固：local-ai-bridge.js 实时读取首页向导娘心情（zezeze_mascot_v22），在演武场解说与跨页 AI 对话中动态切换「甜妹贴贴 / 元气向导 / 傲娇嫌弃 / 气鼓鼓红温」语气与专属台词并展示心情徽章；同步升级跨模型兼容层，原生适配 DeepSeek-R1/Qwen3/QwQ 思考标签剥离、OpenAI o1/o3/GPT-5（max_completion_tokens）、Gemma/代理 HTTP 400 自动降级重试、Ollama /api/chat NDJSON 流式及 Anthropic/Gemini 返回结构。' },
          { date: 'V30.73', text: '演武场赛后战评彻底去重升级：重构 local-ai-bridge.js 赛后解说为防重复洗牌袋组合引擎（纯整活/热血电竞/战术复盘三风格 × 10+ 独立句式 × 3×8 押注/观战扎心池 × 四位 AI 娘专属口癖，超 4800 种不重样组合），修复「一记 那手」语法拼接，连续多局或反复点击生成战评均不撞句。' },
          { date: 'V30.72', text: '端侧多模态全规划收官与全站版本号动态同步：演武场新增「📱 约战海报 PNG」（标准 CRC32 PNG tEXt 内嵌挑战码）与「📷 读海报直接迎战」；首页新增无损「✦ SVG 矢量通行证」；自研作品页端侧工坊扩充为对称 6 卡，新增「🎬 2D 逐帧/精灵表检视器」与「🔌 本机高精接口（Whisper/视觉模型，严格限定 localhost 防 SSRF）」；Ctrl+K 升级为全站端侧动作中枢并消除旧 V28.0 静态标牌，博客接入按需懒加载 Mermaid/KaTeX，全部 7 项红队攻防测试通过。' },
          { date: 'V30.68', text: '端侧多模态能力中枢（capability-hub.js）上线：首页向导娘与演武场接入 Web Speech 语音输入，首页支持 Ctrl+V 贴图 OCR、ComfyUI PNG 零依赖元数据读卡与文档切片（0.6B 防撑爆守卫）；演武场新增 45 组宿敌环形 SVG 关系图谱与 Web Audio 零资源合成音效；画廊灯箱新增画作 5 色吸色临时换肤；自研作品页上线 SVG 白名单防 XSS 消毒沙盒、离线 WebP 压图与全站白名单安全档案迁移。' },
          { date: 'V30.67', text: '演武场沉浸交互与全站体验大打磨：新增常驻「🎤 实时宿敌对喷字幕台」（独立于角色卡技能气泡、绝不被覆盖，开打前实时预览宿敌德比与羁绊）；补齐暴击/闪避/残血/KO 全情境互喷、一键预设天团、每日焦点头条战（+0.3×赔率）、暂停/瞬结控制、观众替角色放狠话与「📖 宿敌图鉴收集册（X/45·Y/7）」；首页移除过时 NEW 徽章、胶囊条升级为单行可点快捷入口，新增「🛠️ 最近在折腾」动态条与「🪪 访客通行证 PNG」导出；专栏筹备卡片升级为可互动「👍 催更 +1」。' },
          { date: 'V30.66', text: '演武场全 45 组双人宿敌互喷矩阵 + 7 组特殊团队羁绊全流程升级：全部 10 位 AI 娘两两组合（C(10,2)=45 组）均实装专属战前互喷、战中实时交锋气泡（1v1 与 3v3 每次对位交手自动触发）及战后双结局后日谈+专属热搜；开源三巨头、硅谷闭源霸权、国产极速天团、百万长文图灵团、狂战双雄、整活流量天团与代码全栈铁三角等 7 组特殊团队羁绊同步实装战前宣言、奥义合击助威与夺冠团队彩蛋。' },
          { date: 'V30.65', text: '演武场「🔀 换一条后日谈」联动修复：修复点击换梗时底部「你的后日谈」不动的问题，将押中 / 没收 / 观战三类后日谈从单句扩充为 3×6 条动态台词池，同步扩充虚拟热搜词条与网友神评库。' },
          { date: 'V30.64', text: 'AI 演武场深度策略与去官腔升级 + 随笔页 2×3 满格：角色属性由 5 维扩至 9 维实战属性（新增暴伤/闪避/穿甲/充能，3×3 满格不折行），全员实装第 6 招专属机制反制技（名刀免死/净化反刺/反弹盾/背水斩杀等，2×3 满格）；新增 3v3 阵营羁绊、本局高光回放条、三层不重样角色后日谈+虚拟热搜+网友神评+一键换梗/AI 续写番外；战评新增「🔥 纯整活梗评」并对 0.6B 本地模型做防撑爆短提示与去作文套话优化；专栏随笔补齐第 6 张席位卡。' },
      { date: 'V30.63', text: 'AI 演武场史诗级内容大升级 + 首页入口 3×2 满格 + 全站版本号唯一源头统一：10 位 AI 娘各新增 1 招非奥义冷却小技能与 6 套战斗特效动画，新增赛前宿敌互喷、押注双方即时气泡回应、观众实时弹幕应援、赛中机房突发事件、本地胜率榜/恩怨录、三风格长战评与「结局·后日谈」卡片+一键复制战报；首页补齐自由剧情工坊与角色档案/线上个展两张入口卡；统一全站 window.ZEZEZE_VERSION 消除终端 v27.1 与后台旧版本号残留。' },
      { date: 'V30.62', text: '首页三栏等高平衡排版与全站浏览器验收：将「⚡ 热门玩法直达」从右翼移至中栏聊天台正下方改为单行 4 联直达条，三栏（左翼双卡 / 中栏对话台+直达条 / 右翼大脑+TTS）等高贴底消除底部大块留白；同步修复右翼「模型缓存/WebGPU」文字折行，并完成全站 7 大页面无头 Chromium 零异常与图片完整性实测。' },
      { date: 'V30.61', text: '彻底修复 0.6B 小模型指令塌缩与答非所问：为 0.5B/0.6B 小模型独立重构极简纯净系统提示词（仅 2 句自然人话，移除时段/摸头统计/站长搭档冲突/隐藏 [MOOD] 标签等 8 段冗余注入，历史上限收紧至 4 轮，repetition_penalty 降至 1.05），彻底解决小模型遇短句乱回“好的晚安啦~ ()”或“好的，需要回答用户的问题”的诡异现象。' },
      { date: 'V30.60', text: '修复右翼 TTS 卡片排版溢出与自定义本机链接调用：1) 修复 .wing-tts-pane[hidden] 被 display:flex 覆盖导致双面板同时展开，以及「试听」按钮继承 100% 宽度撑破右翼、挤压「自动朗读」竖排的布局 Bug；2) 新增「🔗 自定义/IndexTTS」入口，支持自由填入任意本机或局域网（192.168.x.x）TTS 接口，自动兼容 OpenAI /v1/audio/speech、IndexTTS/CosyVoice 通用 JSON POST、GET {text} 占位符及 JSON 返回音频链接，并在右翼实时显示连接状态。' },
      { date: 'V30.59', text: '右翼独立 TTS 语音控制台与官方直链下载：在首页右侧面板常驻新增「🔊 语音朗读 · TTS」独立卡片，免展开管理抽屉即可直接开关自动朗读、试听、切换浏览器/本机引擎与音色；并为 Edge-TTS / Kokoro-82M / GPT-SoVITS 补齐官方 GitHub/Releases 直链下载入口与一键复制启动命令按钮（与管理面板双向实时同步）。' },
      { date: 'V30.58', text: '对话体验、知识库按需调取与 0.6B 回复质量修复：1) 聊天区顶部新增「📋 复制对话」一键复制完整记录；2) 升级混合智能知识库，“你是谁 / 这里是哪里 / 推荐一个”等自然提问自动精准调取单条对应资料并在气泡显示「📚」徽标，普通闲聊零注入；3) 修复 0.6B 小模型因 repetition_penalty 过高（1.24）与甜妹语气词强制导致吐“呢~呀~”口水词及答非所问的问题，采样参数回归 Qwen3 推荐区间（1.08 / temp~0.54 / top_k 20）并精简小模型提示词与隐藏标签负担。' },
          { date: 'V30.57', text: '本地真 AI 底层升级与全站趣味/排版打磨：1) 升级推理引擎至 Transformers.js v4（失败自动回退 v3）、恢复 q4f16 优先（1.7B 由 2.05 GB 降回 1.36 GB、0.6B 由 876 MB 降回 543 MB）、为大文件写盘加 15 秒超时防 100% 卡死、砍掉首轮 4 轮冗余示例大幅提速；2) 升级 SharedWorker 跨页共享独立后台进程并在断开时调用 model.dispose() 彻底释放显存；3) 演武场新增「押向导娘」4 套跨页反差反应与封口费/应援团彩蛋；4) Devlog 完整保留每条版本号记录并改为按阶段结构化折叠。' },
          { date: 'V30.56', text: '偏大模型下载防断连与 ONNX Runtime 多 CDN 容灾：为 local-ai-worker.js 新增弹性下载包装器（模型权重与 .wasm 自动重试 3 次并在 fastly/cdn.jsdelivr/unpkg 与 hf-mirror/huggingface 间自动切换），同步 wasmPaths 到已连通节点并输出精准失败文件名。' },
          { date: 'V30.55', text: '修复模块化拆分导致的对话卡死与知识库重构：修复 home-kb.js 未定义 cfg 导致发送前崩溃卡 60 秒的根因与 home-wings.js 残留变量；停止按钮改为瞬间响应并解锁发送；知识库升级为 AI 自主按需调取（[KB:主题ID]）；精简首屏与分享文案去广告味。' },
          { date: 'V30.54', text: '全站自动热更新机制（免手动强刷）：在 site-data.js 中为全站统一注册 Service Worker（updateViaCache: none），进站及切回标签页自动检测新版，检测到新版本接管后自动无感刷新一次；sw.js 对 HTML 文档启用 cache: no-cache 穿透 GitHub Pages 10 分钟 HTTP 缓存。' },
          { date: 'V30.53', text: '修复站长模式退出不彻底与长期记忆净化：1) 修复曾登录过 admin.html 时按 Ctrl+Shift+O 退出站长模式后 isOwnerMode 仍误判为管理员导致金色站长面板残留的 Bug；2) 停止将演武场单局胜负战报写入长期记忆本并自动过滤历史战报噪音，让长期记忆只保留真正持久的个人偏好与剧情成果。' },
          { date: 'V30.52', text: '四项体验与稳定性集中修复：1) 修复右翼「大脑状态」硬编码显示 Qwen2.5-0.5B 导致与实际加载模型不一致的问题；2) 强制修复管理员专属 AI 对话区被 CSS display:flex 覆盖导致普通访客可见的漏洞；3) 优化本机 TTS 选项文案并内置免费下载/一键启动命令指引；4) Qwen3 在 WebGPU 上优先采用更稳定的 q4 精度、精简小模型首轮预热长度并新增原始 token 级心跳，解决首字卡死与超时。' },
          { date: 'V30.51', text: '修复子页面浏览器本地 AI 答非所问的协议不匹配 Bug：local-ai-bridge.js 改为正确传递 text 与 systemOverride，local-ai-worker.js 新增独立任务模式（演武场赛后毒舌解说、AI 自由剧情工坊、画廊策展锐评、随笔伴读均严格按各自页面任务提示词作答，不再串台到首页向导娘闲聊模板，并正确读取 done.text 与 gen_error）。' },
          { date: 'V30.50', text: '修复浏览器本地 AI 卡死“思考中...”无回复：移除导致 Transformers.js v3 在 WebGPU 上每 token 严重阻塞的 no_repeat_ngram_size；新增 Qwen3 隐式思考心跳提示与 56 token 自动截断防黑洞；新增 8s 慢推理提示与 45s 自动中止看门狗；修复点“新对话”后抢发消息导致“思考中...”气泡滞留的竞态问题。' },
          { date: 'V30.49', text: 'AI 对话全站传送按钮补齐与小模型兜底：本地 AI 隐藏跳转指令扩展至 10 大直达入口（抽卡大厅、全息图鉴、演武场、自研作品、AI 自由剧情工坊、动态放映厅、随笔留言、可玩长文、跨设备存档码及站长专属后台）；当用户明确表达“带我去/想看/在哪”意图而小模型漏吐标签时，前端自动兜底附带精准直达按钮。' },
          { date: 'V30.48', text: '零服务器跨设备存档码与首页模块化划区：新增纯前端 ZEZ1 存档码与 .zez 文件双向导入导出（CRC32 校验，严格屏蔽站长凭据），并将 home.js 清晰拆分为核心交互、全站知识库（home-kb.js）、本地真 AI（home-local-ai.js）、双翼引导（home-wings.js）与存档码（home-savecode.js）5 大零构建模块，同步更新全站文档与 SW 缓存清单。' },
          { date: 'V30.47', text: '站长专属 AI 对话模式与本机私人备忘录：仅管理员模式下解锁专属对话风格（毒舌创作搭档 / 高效创作助理 / 常规看板娘）与本机私人备忘录上下文，首页本地模型、自定义接口及子页面自动同步，普通访客零暴露。' },
          { date: 'V30.46', text: '管理员专属私密 API Key 隔离舱：仅在管理员模式（Ctrl+Shift+O 或后台登录）下显示密钥入口，密钥仅驻留本机浏览器当前标签页内存（sessionStorage，关页自动销毁，绝不写入源码/Git/localStorage/KV），由浏览器直连目标接口，普通访客完全不可见且维持零密钥约束。' },
          { date: 'V30.45', text: '向导娘全站按需知识库（轻量本地 RAG）：自动从实时站点数据构建 8 大主题知识库（导航/精选画作/抽卡/演武场/作品与剧情工坊/随笔动态/本地AI与TTS/站长档案），闲聊 0 注入不占上下文，提问站内信息时按模型档位（compact 1条/120字 · standard 2条/280字 · rich 3条/560字）精准按需调配。' },
          { date: 'V30.44', text: 'AI 自由剧情工坊重构 + 浏览器模型双源自动容灾：将作品页重构为支持自定义世界观/主角/开局/文风、连续多幕卷轴、分支+自由行动输入、单幕 TTS 朗读与 .txt 导出的真·互动文字冒险；同时为浏览器模型加入 hf-mirror.com 与 huggingface.co 双源自动容灾并跨页同步镜像配置，大幅降低 Failed to fetch 报错。' },
          { date: 'V30.43', text: '全心情/全模型通用防复读加固：所有四档心情（甜妹/元气/傲娇/红温）及全档位模型统一启用安全采样下限、全局重复惩罚与 n-gram 防复读，近 3 轮相似度检测 + 静默重试 + 极端复读自动清历史，确保任何心情下都不会陷入复读机死循环。' },
          { date: 'V30.42', text: '侧边栏一键切回静态 AI + 小模型防复读修复：在右侧「大脑状态」卡片新增「⚡ 切回静态向导」直达按钮；针对 Qwen2.5-0.5B 等轻量模型提升自动采样多样性并加入复读检测静默重试与历史去重，彻底解决反复只说同一句话的问题。' },
          { date: 'V30.41', text: '本地模型记忆持久化修复：自动记住并还原上次选择的浏览器内置模型（含自定义 HF 仓库）、引擎模式标签页（浏览器端 / 本机引擎）以及本机接口预设与模型名，不再每次刷新重置。' },
          { date: 'V30.40', text: '本机清亮 TTS 音色升级（零模型打包）：新增 Edge-TTS（零显存清亮）、Kokoro-82M（纯离线轻快）与 GPT-SoVITS / IndexTTS（高配自选）三档自由切换预设，支持四位 AI 娘自动切换对应音色，并修复跨页朗读未同步首页本机 TTS 设置的 Bug。' },
          { date: 'V30.39', text: '首页排版与重点层级重构：新增 Hero 核心亮点条与紫色高光行动按钮、新增「全站本地 AI 联动玩法」四卡焦点专区与首页一键 AI 体检入口，并强化主推画廊 Bento 卡片与板块标题视觉层次。' },
          { date: 'V30.38', text: '补齐最后两项体验收口：新增全站顶栏「🩺 AI 体检」一键弹窗（WebGPU/本机引擎测速/存储配额/模型缓存清理/跨页记忆本管理）与跨页记忆气泡同步，并修复博客摘要字段读取、灯箱事件冒泡与控制标签清洗等 4 处细节 Bug。' },
          { date: 'V30.37', text: '全量实装跨页本地 AI 联动玩法：新增演武场赛后毒舌解说台、作品页无限 AI 王权模拟器、画廊灯箱 AI 策展点评（支持本机视觉传图锐评）与博客 AI 伴读/四娘圆桌短评。' },
          { date: 'V30.36', text: '本地 AI 推理线程升级双源容灾与 Blob Worker 0ms 唤醒机制，并为 sw.js 安装阶段加入 6 秒单文件超时防阻塞。' },
          { date: 'V30.12', text: '打通静态预设对话与本地真 AI 的上下文接力：原触发回复保持不变，同时自动注入记忆供真 AI 无缝续聊。' },
          { date: 'V30.11', text: '将本地 WebGPU 真 AI 默认模型切换为 Qwen2.5-0.5B-abliterated-v3（q4f16 约 452 MB）并同步更新文档。' },
          { date: 'V30.10', text: '为本地 WebGPU 真 AI 模式补全“假 AI 觉醒”戏谑台词、缓存自动识别秒唤醒、一键删除本地缓存，并将实时心情值/好感等级动态联动到真模型语气与温度。' },
          { date: 'V30.9', text: '首页向导娘新增可选「🧠 本地 AI」WebGPU 实验模式（零服务器消耗、手动确认后按需缓存、支持国内镜像源与流式输出）。' },
          { date: 'V30.8', text: '重构首页首屏排版：向导娘对话舞台居中放大成为核心焦点，站点介绍与快捷入口精简居中排布。' },
          { date: 'V30.7', text: '为去水印后的《新年贺卡》追加版本参数强制穿透强缓存，并补全全部独立 HTML 页缓存重验证头。' },
          { date: 'V30.6', text: '无损去除《新年贺卡》底边 AI 幻觉水印，同步刷新全站缓存与说明文档。' },
          { date: 'V30.5', text: '完成站主后台 UI 主题化、全站深浅自定义细滚动条、Before/After 对比滑块 GPU 120fps 桌面端加速，并全面同步站点说明文档与站点地图。' },
          { date: 'V30.4', text: '重绘 4 套收藏级 SVG 雕花抽卡卡背（支持十连弹窗内实时切皮），推出全站统一「🎨 外观工坊」浮层实现 4 套氛围滤镜跨页兼容。' },
          { date: 'V30.3', text: '扩充 10 位角色 2025–2026 AI 社区热梗档案、演武场 40 条实况嘴炮与向导娘全站自知台词。' },
          { date: 'V30.0', text: '重构为 6 页独立轻量化架构（独立 AI 斗蛐蛐、随笔留言与自研作品页），大幅精简首屏加载体积并统一 6 项顶栏。' },
          { date: 'V28.3', text: '升级 AI 电子斗蛐蛐真实 ATB 行动条、6 槽实时出手顺序条、方向突进演出与 6 种开局随机局势。' },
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
          '<div><h3>🛠 动画短片 & 独立游戏 · Devlog 进度展台</h3><div style="font-size:.8rem;opacity:.72;margin-top:.2rem">记录从视觉概念到动态成片与可玩 Demo 的每一步（完整保留每版改动，按阶段折叠收纳）</div></div>' +
          '<div style="display:flex;align-items:center;gap:.45rem;flex-wrap:wrap">' +
            '<span class="v28-pill gold">V' + (window.ZEZEZE_VERSION || '30.63') + ' · 完整档案 (' + devlog.logs.length + ' 条)</span>' +
            '<button type="button" class="v28-btn" id="v28-devlog-toggle-all" style="padding:.28rem .65rem;font-size:.74rem">📂 展开全部历史</button>' +
          '</div>' +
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
        (function () {
          var renderItem = function (lg) {
            return '<div class="v28-dev-log-item"><time>' + esc(lg.date) + '</time><span>' + esc(lg.text) + '</span></div>';
          };
          var latest = devlog.logs.slice(0, 3);
          var rest = devlog.logs.slice(3);
          var groups = [
            { title: '🧠 本地真 AI 稳定性、知识库与架构迭代', items: [] },
            { title: '🔗 跨页 AI 联动、清亮 TTS 与核心玩法扩展', items: [] },
            { title: '🏗️ 早期架构重构、画廊打磨与后续计划', items: [] }
          ];
          rest.forEach(function (lg) {
            var m = String(lg.date || '').match(/^V30\.(\d+)$/i);
            var minor = m ? parseInt(m[1], 10) : -1;
            if (minor >= 40) groups[0].items.push(lg);
            else if (minor >= 10) groups[1].items.push(lg);
            else groups[2].items.push(lg);
          });
          var html = '<div class="v28-dev-timeline">' +
            '<div class="v28-dev-section-lbl">✨ 最近更新（最新 3 条）</div>' +
            latest.map(renderItem).join('');
          groups.forEach(function (g) {
            if (!g.items.length) return;
            var firstD = g.items[0].date;
            var lastD = g.items[g.items.length - 1].date;
            html += '<details class="v28-dev-group">' +
              '<summary class="v28-dev-group-sum">' +
                '<span>' + esc(g.title) + '</span>' +
                '<span class="v28-dev-group-meta">' + esc(lastD + ' – ' + firstD) + ' · 共 ' + g.items.length + ' 条 ▾</span>' +
              '</summary>' +
              '<div class="v28-dev-group-body">' + g.items.map(renderItem).join('') + '</div>' +
            '</details>';
          });
          html += '</div>';
          return html;
        })();
      wrap.appendChild(devBox);
      var togAllBtn = devBox.querySelector('#v28-devlog-toggle-all');
      if (togAllBtn) {
        togAllBtn.addEventListener('click', function () {
          var ds = devBox.querySelectorAll('.v28-dev-group');
          var anyClosed = false;
          ds.forEach(function (d) { if (!d.open) anyClosed = true; });
          ds.forEach(function (d) { d.open = anyClosed; });
          togAllBtn.textContent = anyClosed ? '📁 收起历史分组' : '📂 展开全部历史';
        });
      }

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
  window.ZEZEZE_STUDIO = window.ZEZEZE_V28 = {
    openCommandPalette: openCommandPalette,
    openCuratedTour: openCuratedTour,
    openBeforeAfter: openBeforeAfter,
    openAiDossier: openAiDossier,
    openExhibitionTicket: openExhibitionTicket,
    saveAndApplyPalette: saveAndApplyPalette,
    resetSavedPalette: resetSavedPalette,
    toggleFloats: toggleFloats
  };


  /* ========================================================================
     V30.4 全站统一主题外观工坊（跨页同步明暗主题 / 氛围滤镜 / 抽卡卡背 / 5 色流光）
     ======================================================================== */
  var ATMO_KEY = 'zezeze_atmo';
  var HUB_KEY = 'zezeze_v12_hub';

  function getSavedCardback() {
    try {
      var h = JSON.parse(localStorage.getItem(HUB_KEY) || '{}');
      return h.cardback || 'cosmos';
    } catch (e) { return 'cosmos'; }
  }
  function setThemeMode(mode) {
    var m = mode === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', m);
    try { localStorage.setItem('theme', m); } catch (e) {}
    // 同步首页/子页明暗图标按钮
    var homeToggle = document.getElementById('home-theme-toggle');
    if (homeToggle) homeToggle.textContent = m === 'light' ? '🌙' : '☀️';
    syncThemeStudioUI();
  }
  function setAtmoMode(atmo) {
    var k = atmo || 'default';
    if (k === 'default') document.documentElement.removeAttribute('data-atmo');
    else document.documentElement.setAttribute('data-atmo', k);
    try { localStorage.setItem(ATMO_KEY, k); } catch (e) {}
    syncThemeStudioUI();
  }
  function setCardbackSkin(skin) {
    var s = skin || 'cosmos';
    document.documentElement.setAttribute('data-cardback', s);
    try {
      var h = JSON.parse(localStorage.getItem(HUB_KEY) || '{}');
      h.cardback = s;
      localStorage.setItem(HUB_KEY, JSON.stringify(h));
    } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('zezeze:cardback-change', { detail: { skin: s } })); } catch (e) {}
    syncThemeStudioUI();
  }
  function restoreGlobalAppearance() {
    var atmo = 'default';
    try { atmo = localStorage.getItem(ATMO_KEY) || 'default'; } catch (e) {}
    if (atmo && atmo !== 'default') document.documentElement.setAttribute('data-atmo', atmo);
    else document.documentElement.removeAttribute('data-atmo');
    document.documentElement.setAttribute('data-cardback', getSavedCardback());
  }

  var themePopoverEl = null;
  var themeTriggerBtn = null;

  function positionThemePopover() {
    if (!themePopoverEl || !themeTriggerBtn) return;
    var rect = themeTriggerBtn.getBoundingClientRect();
    var top = Math.max(58, Math.round(rect.bottom + 10));
    var right = Math.max(12, Math.round(window.innerWidth - rect.right));
    if (window.innerWidth < 480) right = 12;
    themePopoverEl.style.top = top + 'px';
    themePopoverEl.style.right = right + 'px';
  }
  function syncThemeStudioUI() {
    if (!themePopoverEl) return;
    var curTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    var curAtmo = document.documentElement.getAttribute('data-atmo') || 'default';
    var curCb = document.documentElement.getAttribute('data-cardback') || getSavedCardback();
    var hasPal = document.documentElement.getAttribute('data-v28-palette') === 'on';
    themePopoverEl.querySelectorAll('[data-ts-theme]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-ts-theme') === curTheme);
    });
    themePopoverEl.querySelectorAll('[data-ts-atmo]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-ts-atmo') === curAtmo);
    });
    themePopoverEl.querySelectorAll('[data-ts-cb]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-ts-cb') === curCb);
    });
    var palRow = themePopoverEl.querySelector('#v30-tp-pal-row');
    if (palRow) palRow.style.display = hasPal ? 'flex' : 'none';
  }
  function closeThemePopover() {
    if (!themePopoverEl) return;
    themePopoverEl.classList.remove('is-open');
    if (themeTriggerBtn) themeTriggerBtn.setAttribute('aria-expanded', 'false');
  }
  function openThemePopover() {
    if (!themePopoverEl) return;
    positionThemePopover();
    syncThemeStudioUI();
    themePopoverEl.classList.add('is-open');
    if (themeTriggerBtn) themeTriggerBtn.setAttribute('aria-expanded', 'true');
  }
  function mountThemeStudio() {
    var actionsHost = document.querySelector('.ze-nav-actions');
    if (!actionsHost || document.getElementById('v30-theme-studio-btn')) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v30-theme-studio-btn';
    btn.className = 'v30-theme-studio-btn';
    btn.title = '外观工坊（明暗主题 / 全站氛围 / 抽卡卡背）';
    btn.setAttribute('aria-label', '打开全站外观工坊');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'v30-theme-popover');
    btn.textContent = '🎨';

    // 置于明暗切换按钮左侧，紧挨 ⌘ 速览，全站所有页面位置完全一致
    var themeBtn = actionsHost.querySelector('#theme-toggle, #home-theme-toggle');
    if (themeBtn) actionsHost.insertBefore(btn, themeBtn);
    else actionsHost.appendChild(btn);
    themeTriggerBtn = btn;

    var pop = document.createElement('div');
    pop.id = 'v30-theme-popover';
    pop.className = 'v30-theme-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '全站外观工坊');
    pop.innerHTML =
      '<div class="v30-tp-head">' +
        '<div class="v30-tp-title">🎨 全站外观工坊</div>' +
        '<button type="button" class="v30-tp-close" aria-label="关闭">×</button>' +
      '</div>' +
      '<div class="v30-tp-sec">' +
        '<div class="v30-tp-label"><span>明暗主题（全站同步）</span></div>' +
        '<div class="v30-tp-grid-2">' +
          '<button type="button" class="v30-tp-chip" data-ts-theme="dark">🌙 夜航深空</button>' +
          '<button type="button" class="v30-tp-chip" data-ts-theme="light">☀️ 暖纸画室</button>' +
        '</div>' +
      '</div>' +
      '<div class="v30-tp-sec">' +
        '<div class="v30-tp-label"><span>全站氛围滤镜（跨页生效）</span></div>' +
        '<div class="v30-tp-grid-2">' +
          '<button type="button" class="v30-tp-chip" data-ts-atmo="default">🌌 默认星轨</button>' +
          '<button type="button" class="v30-tp-chip" data-ts-atmo="rain">🌧️ 微雨夜航</button>' +
          '<button type="button" class="v30-tp-chip" data-ts-atmo="crt">📺 复古 CRT</button>' +
          '<button type="button" class="v30-tp-chip" data-ts-atmo="neon">🌈 赛博霓虹</button>' +
        '</div>' +
      '</div>' +
      '<div class="v30-tp-sec">' +
        '<div class="v30-tp-label"><span>抽卡卡背皮肤（实时预览）</span></div>' +
        '<div class="v30-tp-grid-2">' +
          '<button type="button" class="v30-tp-chip" data-ts-cb="cosmos"><span class="v30-cb-swatch" data-sw="cosmos"></span>星穹星盘</button>' +
          '<button type="button" class="v30-tp-chip" data-ts-cb="gilded"><span class="v30-cb-swatch" data-sw="gilded"></span>鎏金塔罗</button>' +
          '<button type="button" class="v30-tp-chip" data-ts-cb="pixel"><span class="v30-cb-swatch" data-sw="pixel"></span>赛博像素</button>' +
          '<button type="button" class="v30-tp-chip" data-ts-cb="sakura"><span class="v30-cb-swatch" data-sw="sakura"></span>樱月浮世</button>' +
        '</div>' +
      '</div>' +
      '<div class="v30-tp-sec" id="v30-tp-pal-row" style="display:none;">' +
        '<div class="v30-tp-palette-row" style="width:100%;">' +
          '<span>🎨 自定义 5 色流光生效中</span>' +
          '<button type="button" class="v30-tp-reset-btn" id="v30-tp-reset-pal">恢复默认</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(pop);
    themePopoverEl = pop;

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (pop.classList.contains('is-open')) closeThemePopover();
      else openThemePopover();
    });
    pop.querySelector('.v30-tp-close').addEventListener('click', closeThemePopover);
    pop.addEventListener('click', function (e) {
      e.stopPropagation();
      var tBtn = e.target.closest('[data-ts-theme]');
      if (tBtn) { setThemeMode(tBtn.getAttribute('data-ts-theme')); return; }
      var aBtn = e.target.closest('[data-ts-atmo]');
      if (aBtn) { setAtmoMode(aBtn.getAttribute('data-ts-atmo')); return; }
      var cBtn = e.target.closest('[data-ts-cb]');
      if (cBtn) { setCardbackSkin(cBtn.getAttribute('data-ts-cb')); return; }
      if (e.target.closest('#v30-tp-reset-pal')) {
        resetSavedPalette();
        syncThemeStudioUI();
      }
    });
    document.addEventListener('click', function (e) {
      if (pop.classList.contains('is-open') && !pop.contains(e.target) && e.target !== btn) {
        closeThemePopover();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && pop.classList.contains('is-open')) closeThemePopover();
    });
    window.addEventListener('resize', function () {
      if (pop.classList.contains('is-open')) positionThemePopover();
    });
    // 监听快捷明暗切换按钮点击，保持外观工坊面板同步
    if (themeBtn) {
      themeBtn.addEventListener('click', function () { setTimeout(syncThemeStudioUI, 30); });
    }
    syncThemeStudioUI();
  }

  window.ZEZEZE_THEME_STUDIO = {
    setTheme: setThemeMode,
    setAtmo: setAtmoMode,
    setCardback: setCardbackSkin,
    open: openThemePopover,
    close: closeThemePopover,
    syncUI: syncThemeStudioUI
  };

  function boot() {
    restoreGlobalAppearance();
    applySavedPalette();
    syncFloatVisibility();
    mountDevlogAndStudioBar();
    mountThemeStudio();
    setTimeout(syncFloatVisibility, 600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
