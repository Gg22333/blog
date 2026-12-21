/* ==========================================================================
   zezeze · 夜航祈愿画廊 v9.0 终极典藏版 — 沉浸玩法与自定义生态 (assets/v9-extras.js)
   包含：
   1. 站长自定义全局公告栏（读取 site-data.js -> siteConfig.noticeText）
   2. 🎋 每日一签（星轨运势 · AI 宜忌 · 今日幸运画作 · 签到星辉 · PNG 签文导出）
   3. ⚖️ 画廊双画并排 / 左右拉帘滑块对比台（含双图色卡与标签并列对照）
   4. 💬 《AI 圈长文》行内热梗词典悬浮卡（自动标注圈内黑话，悬停/点击弹出释义）
   5. 🌧 纯前端 Web Audio 夜航环境音景（深夜细雨 / 星光和弦，零外链零体积负担）
   6. 📮 夜航留言墙（支持 Giscus 零代码开启；未开启时自动降级为本地观展随手记本）
   7. 灯箱顶部轻提示条（滚轮缩放 · 拖拽平移 · ←/→ 切图）
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA || { artworks: [], siteConfig: {} };
  var CFG = DATA.siteConfig || {};
  var rootPrefix = document.body.dataset.root || '';
  var imgBase = rootPrefix + 'assets/gallery/';
  var META_KEY = 'zezeze_v7_meta';
  var FORTUNE_KEY = 'zezeze_v9_daily_fortune';
  var NOTES_KEY = 'zezeze_v9_guest_notes';

  function safeParse(k, fb) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; }
  }
  function safeSave(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function toast(msg) {
    var t = document.getElementById('zezeze-v8-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'zezeze-v8-toast';
      t.style.cssText = 'position:fixed;top:4.6rem;left:50%;transform:translateX(-50%) translateY(-10px);z-index:120;padding:0.62rem 1.1rem;border-radius:999px;background:rgba(15,23,46,0.94);border:1px solid rgba(251,191,36,0.58);color:#fde68a;font-size:0.84rem;font-weight:700;box-shadow:0 12px 32px rgba(0,0,0,0.45);opacity:0;pointer-events:none;transition:opacity 0.24s ease,transform 0.24s ease;max-width:90vw;text-align:center;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    t.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(t._timer);
    t._timer = setTimeout(function () {
      t.style.opacity = '0';
      t.style.transform = 'translateX(-50%) translateY(-10px)';
    }, 3200);
  }
  function addStarlight(n) {
    var m = safeParse(META_KEY, { starlight: 0 });
    m.starlight = (m.starlight || 0) + n;
    safeSave(META_KEY, m);
    var el = document.getElementById('v7-starlight-val');
    if (el) el.textContent = m.starlight;
  }

  /* ========================================================================
     1. 站长自定义顶部公告栏（由 admin.html 配置 siteConfig.noticeText）
     ======================================================================== */
  function initSiteNotice() {
    if (!CFG.noticeText || !CFG.noticeText.trim()) return;
    if (document.getElementById('v9-site-notice')) return;
    var bar = document.createElement('div');
    bar.id = 'v9-site-notice';
    bar.className = 'site-notice-bar';
    bar.innerHTML = '<span>📢 ' + CFG.noticeText.replace(/</g, '&lt;') + '</span><button type="button" aria-label="关闭公告">×</button>';
    bar.querySelector('button').addEventListener('click', function () { bar.remove(); });
    document.body.insertBefore(bar, document.body.firstChild);
  }

  /* ========================================================================
     2. 🎋 每日一签（星轨运势 & AI 宜忌签筒 + PNG 导出）
     ======================================================================== */
  var FORTUNE_TIERS = [
    { grade: '上上签 · 天选欧皇', color: '#f472b6', buff: '今日十连保底心理欧气 +30%' },
    { grade: '大吉 · 满命顺风',   color: '#fbbf24', buff: '今日写代码一次编译通过概率 UP' },
    { grade: '中吉 · 稳健吃分',   color: '#38bdf8', buff: '今日 API 响应丝滑无 503' },
    { grade: '小吉 · 细水长流',   color: '#34d399', buff: '今日适合慢慢逛图鉴淘细节' }
  ];
  var AI_DOS = [
    '用 Claude Code 重构祖传屎山代码',
    '在 Gemini Antigravity 跑一次百万窗长文审计',
    '给首页本命展柜换一套新壁纸',
    '用 DeepSeek Harness (dsh) 零氪白嫖跑脚本',
    '在画廊试试「以画换肤」换个心情',
    '给退役旧神 GPT-4o 献一朵电子白花',
    '用豆包 Seedance 2.6 / 可灵 4.5 剪条短片'
  ];
  var AI_DONTS = [
    '早高峰硬刚 503 炸服还不存草稿',
    '把 4 个主C全塞进一队不带兜底奶',
    '清浏览器缓存前忘了导出全站星轨存档',
    '对着 20 刀捐款通道疯狂连点刷新',
    '写完 Prompt 不看 Token 账单直接跑满循环'
  ];

  function getTodayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function buildTodayFortune() {
    var today = getTodayKey();
    var h = hashStr('zezeze-' + today);
    var tier = FORTUNE_TIERS[h % FORTUNE_TIERS.length];
    var do1 = AI_DOS[h % AI_DOS.length];
    var do2 = AI_DOS[(h + 3) % AI_DOS.length];
    var dont1 = AI_DONTS[(h >> 2) % AI_DONTS.length];
    var arts = DATA.artworks || [];
    var luckyArt = arts.length ? arts[(h >> 3) % arts.length] : null;
    return { date: today, tier: tier, do1: do1, do2: do2, dont1: dont1, art: luckyArt };
  }

  function exportFortunePng(f) {
    var W = 800, H = 1080;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0a0e22'); bg.addColorStop(1, '#1a1236');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = f.tier.color; ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 24px "PingFang SC", sans-serif';
    ctx.fillText('ZEZEZE · 夜航星轨每日一签 · ' + f.date, 68, 96);

    ctx.fillStyle = f.tier.color; ctx.font = '900 54px "PingFang SC", sans-serif';
    ctx.fillText(f.tier.grade, 68, 178);

    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 26px "PingFang SC", sans-serif';
    ctx.fillText('✦ ' + f.tier.buff, 68, 232);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(68, 280, W - 136, 260);
    ctx.fillStyle = '#86efac'; ctx.font = 'bold 28px "PingFang SC", sans-serif';
    ctx.fillText('【宜】' + f.do1, 96, 344);
    ctx.fillText('【宜】' + f.do2, 96, 404);
    ctx.fillStyle = '#fda4af';
    ctx.fillText('【忌】' + f.dont1, 96, 476);

    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 26px "PingFang SC", sans-serif';
    ctx.fillText('🎨 今日幸运画作：' + (f.art ? ('[' + f.art.rarity + '] 《' + f.art.title + '》') : '夜航星海'), 68, 616);

    function finish() {
      ctx.fillStyle = '#64748b'; ctx.font = '22px "PingFang SC", sans-serif';
      ctx.fillText('zezeze.bbroot.com · 每日星轨签筒', 68, H - 62);
      var a = document.createElement('a');
      a.download = 'zezeze-fortune-' + f.date + '.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      toast('🎋 今日星轨签文 PNG 已保存！');
    }

    if (f.art) {
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        ctx.drawImage(im, 68, 648, 250, 320);
        ctx.fillStyle = '#f8fafc'; ctx.font = '24px "PingFang SC", sans-serif';
        ctx.fillText(f.art.styleTag || '', 346, 706);
        ctx.fillStyle = '#94a3b8'; ctx.font = '22px "PingFang SC", sans-serif';
        ctx.fillText((f.art.note || f.art.desc || '').slice(0, 20), 346, 756);
        finish();
      };
      im.onerror = finish;
      im.src = imgBase + f.art.file;
    } else {
      finish();
    }
  }

  function openFortuneModal() {
    var f = buildTodayFortune();
    var saved = safeParse(FORTUNE_KEY, {});
    var firstToday = saved.lastDate !== f.date;
    if (firstToday) {
      saved.lastDate = f.date;
      safeSave(FORTUNE_KEY, saved);
      addStarlight(20);
      toast('🎋 摇到「' + f.tier.grade + '」 · 每日签到星辉 +20！');
    }

    var d = document.getElementById('v9-fortune-modal');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'v9-fortune-modal';
      d.className = 'v7-modal';
      d.innerHTML =
        '<div class="v7-modal-head"><h2>🎋 每日一签 · 星轨运势与 AI 宜忌</h2><button type="button" class="pill-btn" data-close-f>关闭 ×</button></div>' +
        '<div class="v7-modal-body" id="v9-fortune-body"></div>';
      document.body.appendChild(d);
      d.querySelector('[data-close-f]').addEventListener('click', function () { d.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
    var body = d.querySelector('#v9-fortune-body');
    body.innerHTML =
      '<div class="fortune-card">' +
        '<div class="fortune-date">📅 ' + f.date + (firstToday ? ' · 刚领取今日 +20 星辉' : ' · 今日已签') + '</div>' +
        '<div class="fortune-grade" style="color:' + f.tier.color + '">' + f.tier.grade + '</div>' +
        '<div class="fortune-buff">✦ ' + f.tier.buff + '</div>' +
        '<div class="fortune-yiji">' +
          '<div class="yiji-good"><strong>宜</strong><span>' + f.do1 + '；' + f.do2 + '</span></div>' +
          '<div class="yiji-bad"><strong>忌</strong><span>' + f.dont1 + '</span></div>' +
        '</div>' +
        (f.art
          ? '<div class="fortune-art">' +
              '<img src="' + imgBase + f.art.file + '" alt="' + f.art.title + '">' +
              '<div><div style="font-size:0.76rem;color:var(--muted)">今日幸运画作</div><strong>[' + f.art.rarity + '] ' + f.art.title + '</strong><p style="margin:0.25rem 0 0;font-size:0.78rem;color:var(--muted)">' + (f.art.note || f.art.desc || '') + '</p></div>' +
            '</div>'
          : '') +
        '<div style="display:flex;justify-content:center;gap:0.6rem;margin-top:1rem;flex-wrap:wrap">' +
          '<button type="button" class="pill-btn primary" id="v9-export-fortune">📸 导出今日签文 PNG</button>' +
        '</div>' +
      '</div>';
    body.querySelector('#v9-export-fortune').addEventListener('click', function () { exportFortunePng(f); });
    d.showModal();
  }

  /* ========================================================================
     3. ⚖️ 画廊「双画并排 / 滑块对比台」
     ======================================================================== */
  function openCompareModal() {
    var arts = DATA.artworks || [];
    if (arts.length < 2) return;
    var d = document.getElementById('v9-compare-modal');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'v9-compare-modal';
      d.className = 'v7-modal';
      d.innerHTML =
        '<div class="v7-modal-head"><h2>⚖️ 双画并排 / 滑块审图对比台</h2><button type="button" class="pill-btn" data-close-cmp>关闭 ×</button></div>' +
        '<div class="v7-modal-body" id="v9-compare-body"></div>';
      document.body.appendChild(d);
      d.querySelector('[data-close-cmp]').addEventListener('click', function () { d.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
    var state = { left: arts[0].id, right: (arts[1] || arts[0]).id, mode: 'side', split: 50 };
    var body = d.querySelector('#v9-compare-body');

    function render() {
      var a = arts.find(function (x) { return x.id === state.left; }) || arts[0];
      var b = arts.find(function (x) { return x.id === state.right; }) || arts[1];
      var opts = function (sel) {
        return arts.map(function (x) {
          return '<option value="' + x.id + '"' + (x.id === sel ? ' selected' : '') + '>[' + x.rarity + '] ' + x.title + '（' + (x.styleTag || '') + '）</option>';
        }).join('');
      };
      body.innerHTML =
        '<div class="cmp-controls">' +
          '<select id="cmp-left">' + opts(a.id) + '</select>' +
          '<div style="display:flex;gap:0.35rem">' +
            '<button type="button" class="mini-chip-btn' + (state.mode === 'side' ? ' active' : '') + '" data-cmode="side">并排对照</button>' +
            '<button type="button" class="mini-chip-btn' + (state.mode === 'slider' ? ' active' : '') + '" data-cmode="slider">滑块拉帘</button>' +
            '<button type="button" class="mini-chip-btn" id="cmp-rand">🎲 随机对比</button>' +
          '</div>' +
          '<select id="cmp-right">' + opts(b.id) + '</select>' +
        '</div>' +
        (state.mode === 'side'
          ? '<div class="cmp-side-grid">' +
              [a, b].map(function (x) {
                return '<div class="cmp-card">' +
                  '<img src="' + imgBase + x.file + '" alt="' + x.title + '">' +
                  '<div class="cmp-meta"><strong>[' + x.rarity + '] ' + x.title + '</strong><span>' + (x.styleTag || '') + ' · ' + x.w + '×' + x.h + '</span><p>' + (x.desc || '') + '</p></div>' +
                '</div>';
              }).join('') +
            '</div>'
          : '<div class="compare-slider-wrap">' +
              '<img class="cmp-base" src="' + imgBase + b.file + '" alt="' + b.title + '">' +
              '<img class="cmp-top" id="cmp-top-img" src="' + imgBase + a.file + '" alt="' + a.title + '" style="clip-path:inset(0 ' + (100 - state.split) + '% 0 0)">' +
              '<div class="cmp-divider" id="cmp-divider" style="left:' + state.split + '%"></div>' +
              '<input type="range" min="0" max="100" value="' + state.split + '" id="cmp-range" aria-label="拖动拉帘对比">' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--muted);margin-top:0.45rem">' +
              '<span>◀ 左：[' + a.rarity + '] ' + a.title + '</span><span>右：[' + b.rarity + '] ' + b.title + ' ▶</span>' +
            '</div>');

      body.querySelector('#cmp-left').addEventListener('change', function (e) { state.left = e.target.value; render(); });
      body.querySelector('#cmp-right').addEventListener('change', function (e) { state.right = e.target.value; render(); });
      body.querySelectorAll('[data-cmode]').forEach(function (btn) {
        btn.addEventListener('click', function () { state.mode = btn.dataset.cmode; render(); });
      });
      body.querySelector('#cmp-rand').addEventListener('click', function () {
        var i1 = Math.floor(Math.random() * arts.length);
        var i2 = (i1 + 1 + Math.floor(Math.random() * (arts.length - 1))) % arts.length;
        state.left = arts[i1].id; state.right = arts[i2].id;
        render();
      });
      var rng = body.querySelector('#cmp-range');
      if (rng) {
        rng.addEventListener('input', function () {
          state.split = +rng.value;
          var topImg = body.querySelector('#cmp-top-img');
          var div = body.querySelector('#cmp-divider');
          if (topImg) topImg.style.clipPath = 'inset(0 ' + (100 - state.split) + '% 0 0)';
          if (div) div.style.left = state.split + '%';
        });
      }
    }
    render();
    d.showModal();
  }

  /* ========================================================================
     4. 💬 《AI 圈长文》行内「热梗词典悬浮卡」
     ======================================================================== */
  var GLOSSARY = {
    '捐款通道': '特指某家 AI 订阅付完 20 美元后秒封号、钱不退的经典地狱笑话。',
    '满命': '二游术语：抽满 6 个命座解锁完全体；在 AI 圈指从轻量版一路氪到最高旗舰模型（C6）。',
    '圣遗物': '二游里的装备词条；在 AI 圈指 Prompt 模板、MCP 工具链与缓存路由配置。',
    '退环境': '新版本旗舰一出，半年前的神级模型瞬间沦为「历史眼泪」的现象。',
    '反重力': 'Google Antigravity 的中文昵称，谷歌官方 AI Agent / IDE 平台。',
    'dsh': 'DeepSeek Harness 的命令行简称，DeepSeek 开源的插件化 Agent 运行框架。',
    '苹果税': '通过 App Store 订阅 AI 会员时被额外抽成、价格比网页端更贵的现象。',
    'Multi-Agent': '多智能体协作：类似二游 4 人配队切人打轴，不同模型各司其职接力完成复杂任务。',
    '数值膨胀': '各家模型跑分与上下文窗口隔几个月翻倍，旧榜单迅速失效的现象。',
    '开源': '把模型权重公开供社区免费本地部署，被玩家誉为「良心策划直接发邮箱」。'
  };

  function initAiGlossary() {
    var prose = document.querySelector('.article-body .prose');
    if (!prose) return;
    var terms = Object.keys(GLOSSARY);
    var seen = {};
    var pop = document.createElement('div');
    pop.className = 'glossary-popover';
    pop.id = 'v9-glossary-pop';
    document.body.appendChild(pop);

    prose.querySelectorAll('p').forEach(function (p) {
      var html = p.innerHTML;
      var changed = false;
      terms.forEach(function (term) {
        if (seen[term]) return;
        var idx = html.indexOf(term);
        if (idx !== -1) {
          seen[term] = true;
          html = html.slice(0, idx) + '<span class="ai-glossary-term" tabindex="0" data-term="' + term + '">' + term + '</span>' + html.slice(idx + term.length);
          changed = true;
        }
      });
      if (changed) p.innerHTML = html;
    });

    function showPop(el) {
      var term = el.dataset.term;
      if (!term || !GLOSSARY[term]) return;
      pop.innerHTML = '<strong>💬 词条 · ' + term + '</strong><p>' + GLOSSARY[term] + '</p>';
      var r = el.getBoundingClientRect();
      pop.style.left = Math.min(window.innerWidth - 290, Math.max(12, r.left)) + 'px';
      pop.style.top = Math.max(16, r.top - 86) + 'px';
      pop.classList.add('show');
    }
    function hidePop() { pop.classList.remove('show'); }

    prose.querySelectorAll('.ai-glossary-term').forEach(function (el) {
      el.addEventListener('mouseenter', function () { showPop(el); });
      el.addEventListener('mouseleave', hidePop);
      el.addEventListener('click', function (e) { e.stopPropagation(); showPop(el); });
    });
    document.addEventListener('click', hidePop);
  }

  /* ========================================================================
     5. 🌧 纯前端「夜航环境音景」（Web Audio 零外链实时合成）
     ======================================================================== */
  var audioCtx = null, ambNodes = [], ambMode = 0; // 0: off, 1: rain, 2: starlight pad
  var ambNames = ['🎧 音景：关', '🌧 深夜细雨', '✨ 星光和弦'];

  function stopAmbient() {
    ambNodes.forEach(function (n) { try { n.stop && n.stop(); n.disconnect && n.disconnect(); } catch (e) {} });
    ambNodes = [];
    if (window._v9ChordTimer) { clearInterval(window._v9ChordTimer); window._v9ChordTimer = null; }
  }

  function startAmbient(mode) {
    stopAmbient();
    if (mode === 0) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { toast('当前浏览器不支持 Web Audio 音景'); return; }
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    if (mode === 1) {
      // 柔和深夜细雨（滤波粉红噪声）
      var bufSize = audioCtx.sampleRate * 2;
      var buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      var out = buf.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < bufSize; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.0990460;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        out[i] = (b0 + b1 + b2 + white * 0.1848) * 0.035;
      }
      var src = audioCtx.createBufferSource();
      src.buffer = buf; src.loop = true;
      var lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1100;
      var gain = audioCtx.createGain(); gain.gain.value = 0.45;
      src.connect(lp); lp.connect(gain); gain.connect(audioCtx.destination);
      src.start();
      ambNodes.push(src, lp, gain);
    } else if (mode === 2) {
      // 轻柔星光五声音阶垫音
      var chords = [[261.63, 329.63, 392.00], [293.66, 349.23, 440.00], [220.00, 261.63, 329.63], [196.00, 246.94, 293.66]];
      var step = 0;
      function playPad() {
        var notes = chords[step % chords.length];
        step++;
        var now = audioCtx.currentTime;
        notes.forEach(function (freq) {
          var osc = audioCtx.createOscillator();
          var g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.022, now + 1.2);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
          osc.connect(g); g.connect(audioCtx.destination);
          osc.start(now); osc.stop(now + 4.5);
          ambNodes.push(osc, g);
        });
      }
      playPad();
      window._v9ChordTimer = setInterval(playPad, 4200);
    }
  }

  /* ========================================================================
     6. 📮 「夜航留言墙（Giscus 自动挂载 / 本地观展手记本降级）」
     ======================================================================== */
  function initGuestbook() {
    var host = document.querySelector('.article-body') || document.querySelector('main.gallery-page') || document.querySelector('main');
    if (!host || document.getElementById('v9-guestbook') || document.getElementById('pedestal-grid')) return;

    var sec = document.createElement('section');
    sec.id = 'v9-guestbook';
    sec.className = 'guestbook-sec';

    var g = CFG.giscus || {};
    if (g.enabled && g.repo && g.repoId) {
      sec.innerHTML = '<h3>📮 夜航留言墙 · 晒欧气与交流</h3><div id="v9-giscus-slot"></div>';
      host.appendChild(sec);
      var sc = document.createElement('script');
      sc.src = 'https://giscus.app/client.js';
      sc.setAttribute('data-repo', g.repo);
      sc.setAttribute('data-repo-id', g.repoId);
      sc.setAttribute('data-category', g.category || 'Announcements');
      sc.setAttribute('data-category-id', g.categoryId || '');
      sc.setAttribute('data-mapping', 'pathname');
      sc.setAttribute('data-reactions-enabled', '1');
      sc.setAttribute('data-theme', document.documentElement.dataset.theme === 'light' ? 'light' : 'dark_dimmed');
      sc.setAttribute('data-lang', 'zh-CN');
      sc.crossOrigin = 'anonymous';
      sc.async = true;
      sec.querySelector('#v9-giscus-slot').appendChild(sc);
      return;
    }

    // 优雅降级为本地「夜航观展随手记本」
    var notes = safeParse(NOTES_KEY, []);
    sec.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem">' +
        '<div><h3 style="margin:0;font-size:1.05rem">📝 夜航观展随手记 / 留言墙</h3>' +
        '<p style="margin:0.2rem 0 0;font-size:0.76rem;color:var(--muted)">当前为本地观展手记模式（站长可在 <code>admin.html</code> 填入 Giscus 参数一键开启全网评论）。</p></div>' +
        '<button type="button" class="pill-btn" id="v9-export-notes">⬇ 导出手记 Markdown</button>' +
      '</div>' +
      '<div class="gb-form">' +
        '<input type="text" id="v9-note-nick" placeholder="署名（选填，如：夜航旅人）" maxlength="20">' +
        '<input type="text" id="v9-note-text" placeholder="写下你的观展感想、最爱画作或今日欧气战报…" maxlength="160">' +
        '<button type="button" class="pill-btn primary" id="v9-note-add">✦ 留痕</button>' +
      '</div>' +
      '<div class="gb-list" id="v9-note-list"></div>';
    host.appendChild(sec);

    function renderNotes() {
      var listEl = sec.querySelector('#v9-note-list');
      if (!notes.length) {
        listEl.innerHTML = '<div style="font-size:0.8rem;color:var(--muted);padding:0.5rem 0">还没有留下观展手记，来写第一条吧 ✦</div>';
        return;
      }
      listEl.innerHTML = notes.map(function (n, idx) {
        return '<div class="gb-item"><div><strong>' + n.nick.replace(/</g, '&lt;') + '</strong> <small>' + n.time + '</small><p>' + n.text.replace(/</g, '&lt;') + '</p></div><button type="button" data-del-note="' + idx + '" title="删除">×</button></div>';
      }).join('');
      listEl.querySelectorAll('[data-del-note]').forEach(function (b) {
        b.addEventListener('click', function () {
          notes.splice(+b.dataset.delNote, 1);
          safeSave(NOTES_KEY, notes);
          renderNotes();
        });
      });
    }
    renderNotes();

    sec.querySelector('#v9-note-add').addEventListener('click', function () {
      var nick = sec.querySelector('#v9-note-nick').value.trim() || '夜航旅人';
      var text = sec.querySelector('#v9-note-text').value.trim();
      if (!text) { toast('先写一句话再留痕吧～'); return; }
      notes.unshift({ nick: nick, text: text, time: new Date().toLocaleString('zh-CN', { hour12: false }) });
      safeSave(NOTES_KEY, notes);
      sec.querySelector('#v9-note-text').value = '';
      renderNotes();
      toast('✦ 已写入本地观展手记本');
    });

    sec.querySelector('#v9-export-notes').addEventListener('click', function () {
      if (!notes.length) { toast('手记本还是空的哦'); return; }
      var md = '# zezeze 夜航观展手记\n\n' + notes.map(function (n) { return '- **' + n.nick + '** (' + n.time + '): ' + n.text; }).join('\n') + '\n';
      var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      var a = document.createElement('a');
      a.download = 'zezeze-notes.md';
      a.href = URL.createObjectURL(blob);
      a.click();
    });
  }

  /* ========================================================================
     7. 挂载底部工具栏入口 + 灯箱轻提示条
     ======================================================================== */
  function mountDockAndLightboxHints() {
    var dock = document.querySelector('.v7-dock');
    if (dock && !document.getElementById('v9-dock-fortune')) {
      var fBtn = document.createElement('button');
      fBtn.type = 'button'; fBtn.id = 'v9-dock-fortune'; fBtn.textContent = '🎋 每日一签';
      fBtn.addEventListener('click', openFortuneModal);
      dock.appendChild(fBtn);

      var cBtn = document.createElement('button');
      cBtn.type = 'button'; cBtn.id = 'v9-dock-compare'; cBtn.textContent = '⚖️ 对比台';
      cBtn.addEventListener('click', openCompareModal);
      dock.appendChild(cBtn);

      var aBtn = document.createElement('button');
      aBtn.type = 'button'; aBtn.id = 'v9-dock-ambient'; aBtn.textContent = ambNames[0];
      aBtn.addEventListener('click', function () {
        ambMode = (ambMode + 1) % 3;
        startAmbient(ambMode);
        aBtn.textContent = ambNames[ambMode];
        toast('🎧 环境音景已切换为：' + ambNames[ambMode].replace('🎧 音景：', ''));
      });
      dock.appendChild(aBtn);
    }

    var lb = document.getElementById('lightbox');
    if (lb && !document.getElementById('v9-lb-hint')) {
      var hint = document.createElement('div');
      hint.id = 'v9-lb-hint';
      hint.className = 'lb-hint-pill';
      hint.textContent = '滚轮/点击缩放 · 放大后拖拽平移 · ←/→ 切图 · Esc 关闭';
      lb.appendChild(hint);
    }
  }


  /* ========================================================================
     8. 📱 移动专属版 / 🖥 电脑完整版 一键切换（手机端自动启用，支持随时互切）
     ======================================================================== */
  var VIEW_KEY = 'zezeze_v9_view_mode';
  function getInitialViewMode() {
    try {
      var saved = localStorage.getItem(VIEW_KEY);
      if (saved === 'mobile' || saved === 'desktop') return saved;
    } catch (e) {}
    return window.innerWidth <= 768 ? 'mobile' : 'desktop';
  }
  function ensureMobileSwitchBar() {
    var bar = document.getElementById('v9-mobile-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'v9-mobile-bar';
      bar.className = 'v9-mobile-bar';
      bar.innerHTML =
        '<span class="v9-mb-label">📱 移动版视图</span>' +
        '<button type="button" class="v9-mb-exit" id="v9-mb-exit-btn">💻 切回电脑版</button>';
      document.body.insertBefore(bar, document.body.firstChild);
      bar.querySelector('#v9-mb-exit-btn').addEventListener('click', function () {
        applyViewMode('desktop', true);
      });
    }
    return bar;
  }
  function applyViewMode(mode, notify) {
    document.documentElement.dataset.viewMode = mode;
    try { localStorage.setItem(VIEW_KEY, mode); } catch (e) {}
    ensureMobileSwitchBar();
    document.querySelectorAll('.nav-view-toggle').forEach(function (btn) {
      btn.textContent = mode === 'mobile' ? '💻 切电脑版' : '📱 切移动版';
      btn.title = mode === 'mobile' ? '当前为移动版排版，点击切回电脑完整版' : '当前为电脑完整版，点击切换移动版排版';
    });
    if (notify) toast(mode === 'mobile' ? '📱 已切换为移动版排版（顶部可随时切回电脑版）' : '💻 已切换为电脑完整版');
  }
  function initViewModeToggle() {
    ensureMobileSwitchBar();
    applyViewMode(getInitialViewMode(), false);
    var nav = document.querySelector('.site-nav');
    if (nav && !nav.querySelector('.nav-view-toggle')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-view-toggle';
      btn.addEventListener('click', function () {
        var next = document.documentElement.dataset.viewMode === 'mobile' ? 'desktop' : 'mobile';
        applyViewMode(next, true);
      });
      nav.appendChild(btn);
      applyViewMode(document.documentElement.dataset.viewMode, false);
    }
  }

  function boot() {
    initViewModeToggle();
    initSiteNotice();
    initAiGlossary();
    initGuestbook();
    mountDockAndLightboxHints();
    setTimeout(function () { mountDockAndLightboxHints(); initViewModeToggle(); }, 500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
