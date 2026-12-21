/* ==========================================================================
   zezeze · 夜航祈愿画廊 v7.0 — 星辉生态、游乐场、3D展厅、灯箱工作室与彩蛋引擎
   (assets/v7-arcade.js)
   有机整合：#4 像素CRT/织物手电、#6/#10 星辉兑换屋与定向井、#7 套装羁绊、
   #8 每日星象签、#9 欧非统计仪、#11 审美PK擂台、#12 滑块拼图、#13 色卡提取、
   #14 精修对比滑杆、#15 漫画逐格、#18 快捷键手势、#19 进度条目录、#20 黑话词典、
   #21/#32 角色暴言与配队羁绊、#22 勋章墙、#23 单卡拍立得、#24 存档码、
   #25 Ctrl+K聚光灯、#27 3D环形展厅、#28 星座图、#29 拼贴壁纸墙、#30 Q版桌宠、
   #31 Konami炸服补偿、#33 刮刮乐、#34 头像裁切、#35 艺术滤镜、#36 卡背便签、
   #39 URL直达、#40 进化时间轴、#41 年度巡礼长图、#43 SP粒子入场、
   #45 ~极客终端、#47 物理卡牌桌、#48 AI节奏榜、#49 放映厅、#50 馆员证签名、
   #53 双人欧皇对决、#54 马赛克猜画名
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA;
  if (!DATA) return;

  var rootPrefix = document.body.dataset.root || '';
  var imgBase = rootPrefix + 'assets/gallery/';
  var aiBase = rootPrefix + 'assets/ai/';
  var META_KEY = 'zezeze_v7_meta';
  var GACHA_KEY = 'zezeze_gacha_state_v1';
  var NOTES_KEY = 'zezeze_v7_notes';

  function loadMeta() {
    var def = { stardust: 120, pedestalTheme: 'default', ownedThemes: ['default'], title: '夜航见习生', ownedTitles: ['夜航见习生'], medals: [], puzzleBest: {}, mascotIdx: 0, scratchMode: false };
    try { return Object.assign(def, JSON.parse(localStorage.getItem(META_KEY) || '{}')); } catch (e) { return def; }
  }
  function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} }
  function loadGacha() {
    try { return JSON.parse(localStorage.getItem(GACHA_KEY) || '{"unlocked":[],"pity":0,"pulls":0}'); }
    catch (e) { return { unlocked: [], pity: 0, pulls: 0 }; }
  }
  function saveGacha(st) { try { localStorage.setItem(GACHA_KEY, JSON.stringify(st)); } catch (e) {} }

  var meta = loadMeta();

  function toast(title, desc) {
    var t = document.getElementById('achieve-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'achieve-toast';
      t.className = 'achieve-toast';
      t.innerHTML = '<div class="achieve-icon">✦</div><div class="achieve-body"><small class="achieve-badge">星穹系统</small><strong class="achieve-title"></strong><span class="achieve-desc"></span></div>';
      document.body.appendChild(t);
    }
    t.querySelector('.achieve-title').textContent = title;
    t.querySelector('.achieve-desc').textContent = desc || '';
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }

  function earnMedal(id, label) {
    if (meta.medals.indexOf(id) === -1) {
      meta.medals.push(id);
      meta.stardust += 50;
      saveMeta();
      syncNavBadges();
      toast('🏆 勋章解锁：' + label, '奖励 +50 星辉');
    }
  }

  /* ---------- 导航栏星辉 + 称号徽章 ---------- */
  function syncNavBadges() {
    var nav = document.querySelector('.site-nav');
    if (!nav) return;
    var pill = nav.querySelector('.nav-stardust-pill');
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'nav-stardust-pill';
      pill.title = '打开星辉兑换屋与收藏中心';
      pill.addEventListener('click', function () { openHubModal('shop'); });
      nav.insertBefore(pill, nav.querySelector('#theme-toggle'));
    }
    pill.innerHTML = '✧ ' + meta.stardust + ' <span class="nav-title-badge">' + meta.title + '</span>';

    var ped = document.getElementById('pedestal-grid');
    if (ped) {
      ped.classList.remove('theme-gold', 'theme-sakura', 'theme-neon');
      if (meta.pedestalTheme && meta.pedestalTheme !== 'default') ped.classList.add('theme-' + meta.pedestalTheme);
    }
  }
  syncNavBadges();

  // 监听抽卡增加星辉（重复卡转化）
  document.addEventListener('click', function (e) {
    if (e.target.closest('#wish-btn-1, #wish-btn-10, #dex-wish-10, #wish-again')) {
      setTimeout(function () {
        var cards = document.querySelectorAll('#wish-grid .pull-card');
        if (!cards.length) return;
        var gained = 0;
        cards.forEach(function (c) {
          var isNew = !!c.querySelector('.pull-new');
          var rar = (c.querySelector('.rarity-badge') || {}).textContent || 'R';
          gained += isNew ? 10 : (rar === 'SP' ? 80 : (rar === 'SSR' ? 40 : (rar === 'SR' ? 20 : 12)));
        });
        meta.stardust += gained;
        saveMeta();
        syncNavBadges();
        if (window.zezezeMascotReact) window.zezezeMascotReact(cards.length >= 10 ? '十连出货啦！转化 +' + gained + ' 星辉✧' : '单抽入袋 +' + gained + ' 星辉！');
        if (meta.scratchMode) mountScratchOverlay();
      }, 90);
    }
  });

  /* ---------- #33 银粉刮刮乐开卡模式 ---------- */
  function mountScratchOverlay() {
    var stage = document.getElementById('pack-tear-stage');
    if (!stage) return;
    var env = stage.querySelector('#pack-envelope');
    if (!env || env.querySelector('.scratch-canvas')) return;
    var sc = document.createElement('canvas');
    sc.className = 'scratch-canvas';
    sc.width = 270; sc.height = 110;
    var g = sc.getContext('2d');
    var grd = g.createLinearGradient(0, 0, 270, 110);
    grd.addColorStop(0, '#94a3b8'); grd.addColorStop(0.5, '#e2e8f0'); grd.addColorStop(1, '#64748b');
    g.fillStyle = grd; g.fillRect(0, 0, 270, 110);
    g.fillStyle = '#1e293b'; g.font = 'bold 16px sans-serif'; g.fillText('✦ 刮开银粉涂层揭晓结果 ✦', 30, 62);
    var track = env.querySelector('#tear-track');
    if (track) track.style.display = 'none';
    env.appendChild(sc);
    var strokes = 0, down = false;
    function scratch(ev) {
      var r = sc.getBoundingClientRect();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.arc(ev.clientX - r.left, ev.clientY - r.top, 20, 0, Math.PI * 2);
      g.fill();
      strokes++;
      if (strokes > 26) {
        sc.remove();
        if (track) track.style.display = '';
        var modal = document.getElementById('gacha-modal');
        if (modal && modal._triggerReveal) modal._triggerReveal(false);
      }
    }
    sc.addEventListener('pointerdown', function (e) { down = true; scratch(e); });
    sc.addEventListener('pointermove', function (e) { if (down) scratch(e); });
    window.addEventListener('pointerup', function () { down = false; });
  }

  /* ---------- 通用悬浮星穹工具坞 ---------- */
  var dock = document.createElement('div');
  dock.className = 'v7-dock';
  dock.innerHTML =
    '<button type="button" class="dock-btn" data-hub="shop">✧ 星辉屋</button>' +
    '<button type="button" class="dock-btn" data-arcade="pk">⚔ 游乐场</button>' +
    '<button type="button" class="dock-btn" data-open-cinema>🎞 放映厅</button>' +
    '<button type="button" class="dock-btn" data-open-spotlight>⌘K</button>' +
    '<button type="button" class="dock-btn" data-open-term>~_</button>';
  document.body.appendChild(dock);
  dock.querySelector('[data-hub]').addEventListener('click', function () { openHubModal('shop'); });
  dock.querySelector('[data-arcade]').addEventListener('click', function () { openArcadeModal('pk'); });
  dock.querySelector('[data-open-cinema]').addEventListener('click', openCinema);
  dock.querySelector('[data-open-spotlight]').addEventListener('click', openSpotlight);
  dock.querySelector('[data-open-term]').addEventListener('click', toggleTerminal);

  /* ---------- #30 右下角 Q 版桌宠看板娘 ---------- */
  var mascots = [
    { name: 'DeepSeek 鲸鱼女仆', file: 'deepseek.webp', lines: ['开源免费五星，今天抽到我了吗？', '听说隔壁又有 20 刀捐款通道啦…', '在深渊带上 DeepSeek Harness (dsh) 卡面试试看！', '按 Ctrl+K 可以像极客一样瞬间搜全站！'] },
    { name: 'GPT 龙娘', file: 'gpt.webp', lines: ['开服元老在此，抽卡保底不迷路～', 'GPT-6.3 Astra 满命坐镇 1 号位，稳得很！', '按波浪键 ~ 可以呼出隐藏命令行终端哦。'] },
    { name: 'Claude 大小姐', file: 'claude.webp', lines: ['您的对话额度即将耗尽…开玩笑的♡', '写代码手感还得看 Claude Code 卡面加持～', '连点左上角 Logo 7 次，听说有神秘补偿邮件？'] },
    { name: 'Gemini 异瞳猫娘', file: 'gemini.webp', lines: ['1M 统一上下文，长文和多模态都交给我兜底喵～', '反重力（Antigravity）平台卡面抽到了吗？', 'Nano Banana 3 异格生图超顺手，快去试试！'] },
    { name: '豆包 / Seed 看板娘', file: 'doubao.webp', lines: ['Seedance 2.6 + Seedream 5.5 双异格待命中✨', '3 号位全模态黄金辅助，速度拉满不卡顿！', '首页本命展柜可以把 3 张最爱画作一键拼壁纸哦！'] },
    { name: 'Grok 大斧娘', file: 'grok.webp', lines: ['实时吃瓜第一线，全网热梗绝不迟到！', 'Grok Build 终端卡面配大斧，狂战士气场拉满！', '去游乐场的双人欧皇对决试试手气吧，一张一张翻超刺激！'] },
    { name: 'Kimi 星空大小姐', file: 'kimi.webp', lines: ['Kimi K3.1 Pro 走纯本体长文专精路线，优雅且能打～', '点开任意画作灯箱，可以「以画换肤」把整站染成它的主色哦。', '长夜漫漫，记得点开顶部「🏆 成就」看看收集进度。'] },
    { name: 'Qwen 国风谋士', file: 'qwen.webp', lines: ['Qwen4-Max 领衔，还有 HappyWan 视频异格助阵！', '本地私服与 Qwen Code 开源生态，随时听候调遣。', '点开《AI 圈长文》角色卡，还能直达各家官方入口哦。'] },
    { name: 'GLM 狼耳女仆', file: 'glm.webp', lines: ['GLM-5.4 Loop Transformer 稳步进化中～', 'ZCode 专属绿色荧光卡面超酷，抽到了吗？', '别忘了去文末「赛博哭丧纪念碑」给旧神献朵电子白花 🕯'] }
  ];
  var mascotEl = document.createElement('div');
  mascotEl.className = 'mascot-widget';
  mascotEl.innerHTML =
    '<div class="mascot-bubble" id="mascot-bubble"></div>' +
    '<div class="mascot-avatar-wrap" id="mascot-btn" title="戳戳我切换台词"><img id="mascot-img" alt="桌宠"></div>' +
    '<div class="mascot-controls">' +
      '<button type="button" class="mascot-mini" id="mascot-swap" title="切换值班角色（共 9 位）">⇄</button>' +
      '<button type="button" class="mascot-mini" id="mascot-hide" title="收起/展开桌宠">−</button>' +
    '</div>';
  document.body.appendChild(mascotEl);

  function renderMascot() {
    var m = mascots[meta.mascotIdx % mascots.length];
    document.getElementById('mascot-img').src = aiBase + m.file;
  }
  renderMascot();

  function mascotSpeak(text) {
    var b = document.getElementById('mascot-bubble');
    var av = document.getElementById('mascot-btn');
    if (!b || mascotEl.classList.contains('collapsed')) return;
    b.textContent = text;
    b.classList.add('show');
    av.classList.remove('bounce');
    void av.offsetWidth;
    av.classList.add('bounce');
    clearTimeout(b._t);
    b._t = setTimeout(function () { b.classList.remove('show'); }, 4200);
  }
  window.zezezeMascotReact = mascotSpeak;

  document.getElementById('mascot-btn').addEventListener('click', function () {
    var m = mascots[meta.mascotIdx % mascots.length];
    mascotSpeak('【' + m.name + '】' + m.lines[Math.floor(Math.random() * m.lines.length)]);
  });
  document.getElementById('mascot-swap').addEventListener('click', function () {
    meta.mascotIdx = (meta.mascotIdx + 1) % mascots.length;
    saveMeta();
    renderMascot();
    mascotSpeak('切换为 ' + mascots[meta.mascotIdx].name + ' 值班中（' + (meta.mascotIdx + 1) + '/' + mascots.length + '）');
  });
  document.getElementById('mascot-hide').addEventListener('click', function (e) {
    var col = mascotEl.classList.toggle('collapsed');
    e.target.textContent = col ? '+' : '−';
  });

  /* ---------- #31 Konami 秘籍 + 连点 Logo 7 次：炸服补偿彩蛋 ---------- */
  var konamiSeq = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  var kPos = 0, logoClicks = 0, logoTimer = null;
  function triggerCompensation() {
    meta.stardust += 500;
    saveMeta();
    syncNavBadges();
    earnMedal('konami', '炸服补偿领取人');
    var d = ensureV7Modal('v7-comp-modal', '📩 紧急维护补偿邮件 · 全服发放');
    d.querySelector('.v7-modal-body').innerHTML =
      '<div class="v7-box">' +
        '<h3 style="margin-top:0;color:#fbbf24">关于「服务器娘熬夜跑 ComfyUI 烧显存」的致歉与补偿</h3>' +
        '<p>亲爱的夜航收藏家：由于昨晚炼丹批次过多导致 503 炸服，现向您的星轨邮箱发放全服补偿：</p>' +
        '<ul><li>✧ 星辉 × <strong>500</strong>（已自动入账）</li><li>🏆 隐藏勋章「炸服补偿领取人」</li></ul>' +
        '<p style="color:#94a3b8;font-size:.84rem">（附注：老黄对本次显存消耗表示高度赞赏）</p>' +
      '</div>';
    d.showModal();
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === konamiSeq[kPos] || e.key.toLowerCase() === konamiSeq[kPos]) {
      kPos++;
      if (kPos === konamiSeq.length) { kPos = 0; triggerCompensation(); }
    } else kPos = 0;
  });
  var brandEl = document.querySelector('.brand');
  if (brandEl) {
    brandEl.addEventListener('click', function (e) {
      logoClicks++;
      clearTimeout(logoTimer);
      logoTimer = setTimeout(function () { logoClicks = 0; }, 1800);
      if (logoClicks >= 7) { e.preventDefault(); logoClicks = 0; triggerCompensation(); }
    });
  }

  /* ---------- 通用弹窗工厂 ---------- */
  function ensureV7Modal(id, title) {
    var d = document.getElementById(id);
    if (!d) {
      d = document.createElement('dialog');
      d.id = id;
      d.className = 'v7-modal';
      d.innerHTML =
        '<div class="v7-modal-head"><h2></h2><button type="button" class="pill-btn" data-close-v7>关闭 ×</button></div>' +
        '<div class="v7-modal-body"></div>';
      document.body.appendChild(d);
      d.querySelector('[data-close-v7]').addEventListener('click', function () { d.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
    d.querySelector('.v7-modal-head h2').textContent = title;
    return d;
  }

  /* ---------- 星辉收藏中心弹窗（#6/#10 兑换屋、#7 羁绊、#8 日签、#9 统计、#22 勋章、#24 存档码、#41 年度巡礼、#50 馆员证）---------- */
  var bondSets = [
    { name: '织物双子', ids: ['maojin-heifa', 'maojin-chengfa'], note: '两幅毛巾织物实验全部集齐！每一根棉圈都在发光。' },
    { name: '红白东方美学', ids: ['hongsan', 'dongfang-qunxiang', 'hefu-chuidi'], note: '高反差红白视觉三连击，经典永不过时。' },
    { name: '新章异质实验', ids: ['ai-juankuan-manhua', 'xiangsu-monv', 'guanghuan-haibao', 'zilan-pintie'], note: '像素、极简、拼贴与五格漫画的跨次元集合！' }
  ];

  function openHubModal(activeTab) {
    var d = ensureV7Modal('v7-hub-modal', '✧ 星辉收藏中心 · 兑换 / 羁绊 / 统计 / 证书');
    var body = d.querySelector('.v7-modal-body');
    var st = loadGacha();
    body.innerHTML =
      '<div class="v7-tabs">' +
        '<button type="button" class="pill-btn' + (activeTab === 'shop' ? ' active' : '') + '" data-htab="shop">✧ 星辉兑换与定向井</button>' +
        '<button type="button" class="pill-btn' + (activeTab === 'bonds' ? ' active' : '') + '" data-htab="bonds">🏆 羁绊与勋章墙</button>' +
        '<button type="button" class="pill-btn' + (activeTab === 'stats' ? ' active' : '') + '" data-htab="stats">📊 欧非统计与存档码</button>' +
        '<button type="button" class="pill-btn' + (activeTab === 'daily' ? ' active' : '') + '" data-htab="daily">☀ 日签 / 馆员证 / 年度巡礼</button>' +
      '</div><div id="hub-content"></div>';

    body.querySelectorAll('[data-htab]').forEach(function (b) {
      b.addEventListener('click', function () { openHubModal(b.dataset.htab); });
    });

    var box = body.querySelector('#hub-content');
    if (activeTab === 'shop') {
      var themes = [
        { id: 'gold', name: '鎏金星环底座', cost: 80 },
        { id: 'sakura', name: '樱吹雪底座', cost: 80 },
        { id: 'neon', name: '赛博霓虹底座', cost: 100 }
      ];
      var titles = [
        { name: '织物鉴赏家', cost: 60 },
        { name: '天选欧皇', cost: 120 },
        { name: '夜航馆长', cost: 180 }
      ];
      var lockedHigh = DATA.artworks.filter(function (a) { return (a.rarity === 'SP' || a.rarity === 'SSR') && st.unlocked.indexOf(a.id) === -1; });
      box.innerHTML =
        '<p style="margin-top:0">当前可用星辉：<strong style="color:#fbbf24">✧ ' + meta.stardust + '</strong>（抽到重复画作自动转化） · ' +
        '<label style="cursor:pointer;margin-left:.6rem"><input type="checkbox" id="toggle-scratch"' + (meta.scratchMode ? ' checked' : '') + '> 启用「银粉刮刮乐」开卡模式</label></p>' +
        '<div class="v7-grid-2">' +
          '<div class="v7-box"><h3 style="margin-top:0">本命展柜底座特效</h3>' +
            themes.map(function (t) {
              var owned = meta.ownedThemes.indexOf(t.id) !== -1;
              var act = meta.pedestalTheme === t.id;
              return '<div style="display:flex;justify-content:space-between;align-items:center;margin:.45rem 0"><span>' + t.name + '</span><button type="button" class="mini-chip-btn' + (act ? ' active' : '') + '" data-buy-theme="' + t.id + '" data-cost="' + t.cost + '">' + (act ? '装备中' : (owned ? '装备' : '✧ ' + t.cost)) + '</button></div>';
            }).join('') +
          '</div>' +
          '<div class="v7-box"><h3 style="margin-top:0">导航栏收藏家称号</h3>' +
            titles.map(function (t) {
              var owned = meta.ownedTitles.indexOf(t.name) !== -1;
              var act = meta.title === t.name;
              return '<div style="display:flex;justify-content:space-between;align-items:center;margin:.45rem 0"><span>' + t.name + '</span><button type="button" class="mini-chip-btn' + (act ? ' active' : '') + '" data-buy-title="' + t.name + '" data-cost="' + t.cost + '">' + (act ? '佩戴中' : (owned ? '佩戴' : '✧ ' + t.cost)) + '</button></div>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="v7-box" style="margin-top:1rem"><h3 style="margin-top:0">星辉定向井（✧ 200 直接解锁指定未拥有 SP/SSR）</h3>' +
          (lockedHigh.length ? '<div style="display:flex;flex-wrap:wrap;gap:.5rem">' + lockedHigh.map(function (a) {
            return '<button type="button" class="mini-chip-btn" data-well-id="' + a.id + '">[' + a.rarity + '] ' + a.title + ' · ✧200</button>';
          }).join('') + '</div>' : '<p style="color:#4ade80;margin:0">✦ 所有 SP 与 SSR 高稀有画作已全部点亮！</p>') +
        '</div>';

      box.querySelector('#toggle-scratch').addEventListener('change', function (e) {
        meta.scratchMode = e.target.checked; saveMeta();
        toast(meta.scratchMode ? '已切换为银粉刮刮乐开卡' : '已切回划开星轨封条开卡', '');
      });
      box.querySelectorAll('[data-buy-theme]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.dataset.buyTheme, cost = +btn.dataset.cost;
          if (meta.ownedThemes.indexOf(id) === -1) {
            if (meta.stardust < cost) { toast('星辉不足', '多抽几发转化重复卡即可获得星辉'); return; }
            meta.stardust -= cost; meta.ownedThemes.push(id);
          }
          meta.pedestalTheme = id; saveMeta(); syncNavBadges(); openHubModal('shop');
        });
      });
      box.querySelectorAll('[data-buy-title]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nm = btn.dataset.buyTitle, cost = +btn.dataset.cost;
          if (meta.ownedTitles.indexOf(nm) === -1) {
            if (meta.stardust < cost) { toast('星辉不足', ''); return; }
            meta.stardust -= cost; meta.ownedTitles.push(nm);
          }
          meta.title = nm; saveMeta(); syncNavBadges(); openHubModal('shop');
        });
      });
      box.querySelectorAll('[data-well-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (meta.stardust < 200) { toast('星辉不足 200', '当前星辉：' + meta.stardust); return; }
          meta.stardust -= 200;
          var cur = loadGacha();
          if (cur.unlocked.indexOf(btn.dataset.wellId) === -1) cur.unlocked.push(btn.dataset.wellId);
          saveGacha(cur); saveMeta(); syncNavBadges();
          toast('✦ 定向井兑换成功', '该画作已永久点亮至图鉴');
          openHubModal('shop');
        });
      });
    } else if (activeTab === 'bonds') {
      box.innerHTML =
        '<div class="v7-grid-3">' + bondSets.map(function (b) {
          var got = b.ids.filter(function (id) { return st.unlocked.indexOf(id) !== -1; }).length;
          var ok = got === b.ids.length;
          return '<div class="v7-box" style="border-color:' + (ok ? '#fbbf24' : 'var(--border)') + '">' +
            '<strong style="color:' + (ok ? '#fbbf24' : '#e2e8f0') + '">' + (ok ? '✦ ' : '') + b.name + ' (' + got + '/' + b.ids.length + ')</strong>' +
            '<p style="font-size:.82rem;color:#94a3b8;margin:.45rem 0 0">' + (ok ? b.note : '集齐对应画作解锁隐藏画师评语') + '</p></div>';
        }).join('') + '</div>' +
        '<div class="v7-box" style="margin-top:1rem"><h3 style="margin-top:0">全站统一星轨勋章墙 (' + meta.medals.length + ' 枚)</h3>' +
          (meta.medals.length ? meta.medals.map(function (m) { return '<span class="mini-chip-btn active" style="margin:.25rem">🏆 ' + m + '</span>'; }).join('') : '<p style="color:#94a3b8;margin:0">通过拼图通关、审美擂台、猜画挑战或触发隐藏彩蛋即可点亮勋章。</p>') +
        '</div>';
    } else if (activeTab === 'stats') {
      var hist = [];
      try { hist = JSON.parse(localStorage.getItem('zezeze_gacha_history_v1') || '[]'); } catch (e) {}
      var counts = { SP: 0, SSR: 0, SR: 0, R: 0 };
      hist.forEach(function (h) { if (counts[h.rarity] != null) counts[h.rarity]++; });
      var totalH = hist.length || 1;
      box.innerHTML =
        '<div class="v7-grid-2">' +
          '<div class="v7-box"><h3 style="margin-top:0">欧非稀有度分布</h3>' +
            ['SP','SSR','SR','R'].map(function (r) {
              var pct = Math.round((counts[r] / totalH) * 100);
              return '<div style="margin:.4rem 0"><div style="display:flex;justify-content:space-between;font-size:.82rem"><span>' + r + '</span><span>' + counts[r] + ' 次 (' + pct + '%)</span></div>' +
                '<div style="height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden"><div style="height:100%;width:' + pct + '%;background:' + (r==='SP'?'#f472b6':r==='SSR'?'#fbbf24':r==='SR'?'#c084fc':'#60a5fa') + '"></div></div></div>';
            }).join('') +
          '</div>' +
          '<div class="v7-box"><h3 style="margin-top:0">跨设备星轨存档码</h3>' +
            '<textarea id="save-code-box" rows="3" style="width:100%;border-radius:10px;background:rgba(0,0,0,.35);color:#fff;border:1px solid var(--border);padding:.5rem;font-size:.78rem" placeholder="点击下方导出存档码，或粘贴存档码导入"></textarea>' +
            '<div style="display:flex;gap:.5rem;margin-top:.55rem">' +
              '<button type="button" class="mini-chip-btn active" id="btn-export-code">生成并复制存档码</button>' +
              '<button type="button" class="mini-chip-btn" id="btn-import-code">导入存档码</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      box.querySelector('#btn-export-code').addEventListener('click', function () {
        var payload = btoa(unescape(encodeURIComponent(JSON.stringify({ g: loadGacha(), m: meta }))));
        box.querySelector('#save-code-box').value = payload;
        if (navigator.clipboard) navigator.clipboard.writeText(payload).catch(function () {});
        toast('存档码已生成并复制', '换设备粘贴即可还原全部进度');
      });
      box.querySelector('#btn-import-code').addEventListener('click', function () {
        try {
          var raw = box.querySelector('#save-code-box').value.trim();
          var parsed = JSON.parse(decodeURIComponent(escape(atob(raw))));
          if (parsed.g) saveGacha(parsed.g);
          if (parsed.m) { meta = Object.assign(meta, parsed.m); saveMeta(); }
          toast('✦ 存档还原成功', '即将刷新同步状态');
          setTimeout(function () { location.reload(); }, 700);
        } catch (err) { toast('存档码格式无效', '请检查是否复制完整'); }
      });
    } else {
      // 每日星象签 + 荣誉馆员证手写签名 + 2026 年度巡礼长图
      var daySeed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''));
      var dailyArt = DATA.artworks[daySeed % DATA.artworks.length];
      var fortunes = ['大吉 · 灵感如流星倾泻', '中吉 · 宜摸鱼赏画配冰美式', '上上签 · 今日十连必有惊喜', '星轨吉 · 适合尝试全新配色'];
      var fortune = fortunes[daySeed % fortunes.length];
      box.innerHTML =
        '<div class="v7-grid-2">' +
          '<div class="v7-box">' +
            '<h3 style="margin-top:0">☀ 今日星象签 · ' + fortune + '</h3>' +
            '<img src="' + imgBase + dailyArt.file + '" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px" alt="">' +
            '<p style="font-size:.86rem;margin:.55rem 0"><strong>' + dailyArt.title + '</strong> — ' + dailyArt.note + '</p>' +
            '<div style="display:flex;gap:.5rem;flex-wrap:wrap">' +
              '<button type="button" class="mini-chip-btn active" id="btn-dl-daily">📸 导出日签壁纸</button>' +
              '<button type="button" class="mini-chip-btn" id="btn-dl-annual">📜 生成 2026 画廊年度巡礼</button>' +
            '</div>' +
          '</div>' +
          '<div class="v7-box">' +
            '<h3 style="margin-top:0">🖋 夜航荣誉馆员证（手写签名）</h3>' +
            '<p style="font-size:.82rem;color:#94a3b8;margin-top:0">在下方黑色签绘区写下你的签名，导出专属编号证书 PNG：</p>' +
            '<canvas id="sig-pad" width="320" height="120" style="width:100%;background:#0b1022;border:1px dashed rgba(251,191,36,.45);border-radius:10px;touch-action:none"></canvas>' +
            '<div style="display:flex;gap:.5rem;margin-top:.55rem">' +
              '<button type="button" class="mini-chip-btn" id="sig-clear">重写</button>' +
              '<button type="button" class="mini-chip-btn active" id="sig-export">⬇ 导出荣誉馆员证 PNG</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      var sig = box.querySelector('#sig-pad'), sg = sig.getContext('2d'), drawing = false;
      sg.strokeStyle = '#fbbf24'; sg.lineWidth = 3; sg.lineCap = 'round';
      sig.addEventListener('pointerdown', function (e) { drawing = true; var r = sig.getBoundingClientRect(); sg.beginPath(); sg.moveTo((e.clientX-r.left)*(sig.width/r.width), (e.clientY-r.top)*(sig.height/r.height)); });
      sig.addEventListener('pointermove', function (e) { if (!drawing) return; var r = sig.getBoundingClientRect(); sg.lineTo((e.clientX-r.left)*(sig.width/r.width), (e.clientY-r.top)*(sig.height/r.height)); sg.stroke(); });
      window.addEventListener('pointerup', function () { drawing = false; });
      box.querySelector('#sig-clear').addEventListener('click', function () { sg.clearRect(0, 0, sig.width, sig.height); });

      box.querySelector('#sig-export').addEventListener('click', function () {
        var c = document.createElement('canvas'); c.width = 900; c.height = 540;
        var g = c.getContext('2d');
        g.fillStyle = '#090d1c'; g.fillRect(0, 0, 900, 540);
        g.strokeStyle = '#fbbf24'; g.lineWidth = 4; g.strokeRect(20, 20, 860, 500);
        g.fillStyle = '#fbbf24'; g.font = 'bold 22px sans-serif'; g.fillText('ZEZEZE · 夜航祈愿画廊 荣誉馆员证', 54, 82);
        g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.fillText('称号：' + meta.title, 54, 146);
        g.fillStyle = '#94a3b8'; g.font = '20px sans-serif';
        g.fillText('图鉴点亮：' + st.unlocked.length + ' / ' + DATA.artworks.length + '   ·   持有星辉：✧ ' + meta.stardust, 54, 194);
        g.fillText('专属编号：NO.' + String(daySeed).slice(-6), 54, 232);
        g.fillText('馆员手写签绘：', 54, 290);
        g.drawImage(sig, 54, 310, 420, 158);
        g.fillStyle = '#64748b'; g.font = '16px sans-serif'; g.fillText('zezeze.bbroot.com', 680, 488);
        var a = document.createElement('a'); a.download = 'zezeze-curator-cert.png'; a.href = c.toDataURL('image/png'); a.click();
        earnMedal('curator', '荣誉馆员');
      });

      box.querySelector('#btn-dl-daily').addEventListener('click', function () { exportSingleCardPNG(dailyArt, fortune); });
      box.querySelector('#btn-dl-annual').addEventListener('click', exportAnnualPoster);
    }

    if (!d.open) d.showModal();
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-daily]')) openHubModal('daily');
  });

  /* ---------- #23 单卡拍立得分享图 & #41 年度巡礼长图 ---------- */
  function exportSingleCardPNG(art, subtitle) {
    var c = document.createElement('canvas'); c.width = 760; c.height = 1080;
    var g = c.getContext('2d');
    g.fillStyle = '#090d1b'; g.fillRect(0, 0, 760, 1080);
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () {
      g.fillStyle = '#fffdf8'; g.fillRect(46, 46, 668, 860);
      var scale = Math.max(628 / im.naturalWidth, 740 / im.naturalHeight);
      var dw = im.naturalWidth * scale, dh = im.naturalHeight * scale;
      g.save(); g.beginPath(); g.rect(66, 66, 628, 740); g.clip();
      g.drawImage(im, 66 + (628 - dw) / 2, 66 + (740 - dh) / 2, dw, dh);
      g.restore();
      g.fillStyle = '#1e293b'; g.font = 'bold 30px sans-serif'; g.fillText('[' + art.rarity + '] ' + art.title + '  #' + art.no, 72, 860);
      g.fillStyle = '#fbbf24'; g.font = 'bold 22px sans-serif'; g.fillText(subtitle || (art.styleTag || '夜航典藏'), 52, 965);
      g.fillStyle = '#cbd5e1'; g.font = '18px sans-serif'; g.fillText(art.note.slice(0, 34), 52, 1005);
      g.fillStyle = '#64748b'; g.font = '16px sans-serif'; g.fillText('zezeze.bbroot.com', 52, 1044);
      try { var a = document.createElement('a'); a.download = 'zezeze-' + art.id + '.png'; a.href = c.toDataURL('image/png'); a.click(); } catch (e) {}
    };
    im.src = imgBase + art.file;
  }

  function exportAnnualPoster() {
    var c = document.createElement('canvas'); c.width = 900; c.height = 1200;
    var g = c.getContext('2d');
    var bg = g.createLinearGradient(0, 0, 900, 1200);
    bg.addColorStop(0, '#070a18'); bg.addColorStop(1, '#1a1130');
    g.fillStyle = bg; g.fillRect(0, 0, 900, 1200);
    g.fillStyle = '#fbbf24'; g.font = 'bold 26px sans-serif'; g.fillText('ZEZEZE · 2026 画廊年度巡礼', 56, 86);
    g.fillStyle = '#fff'; g.font = 'bold 44px sans-serif'; g.fillText('共收录 ' + DATA.artworks.length + ' 幅 ComfyUI 作品', 56, 152);
    var cats = {};
    DATA.artworks.forEach(function (a) { cats[a.category] = (cats[a.category] || 0) + 1; });
    var y = 225;
    Object.keys(cats).forEach(function (k) {
      g.fillStyle = '#cbd5e1'; g.font = '22px sans-serif';
      g.fillText((DATA.categories[k] || k) + '：' + cats[k] + ' 幅', 56, y);
      g.fillStyle = '#f472b6'; g.fillRect(280, y - 18, cats[k] * 42, 18);
      y += 46;
    });
    g.fillStyle = '#94a3b8'; g.font = '20px sans-serif';
    g.fillText('SP 炫彩 4 幅 · SSR 鎏金 7 幅 · SR 紫晶 12 幅 · R 湛蓝 12 幅', 56, y + 36);
    g.fillText('zezeze.bbroot.com · 夜航祈愿画廊 v7.0', 56, 1140);
    var a = document.createElement('a'); a.download = 'zezeze-2026-annual.png'; a.href = c.toDataURL('image/png'); a.click();
    toast('📜 年度巡礼长图已生成', '');
  }

  /* ---------- 游乐场中心弹窗（#11 PK、#12 拼图、#54 猜画、#53 双人对决、#29 拼贴墙、#14 对比滑杆）---------- */
  function openArcadeModal(tab, targetArtId) {
    var d = ensureV7Modal('v7-arcade-modal', '⚔ 夜航游乐场 · PK / 拼图 / 猜画 / 对决 / 拼贴墙');
    var body = d.querySelector('.v7-modal-body');
    body.innerHTML =
      '<div class="v7-tabs">' +
        '<button type="button" class="pill-btn' + (tab==='pk'?' active':'') + '" data-atab="pk">⚔ 审美擂台</button>' +
        '<button type="button" class="pill-btn' + (tab==='puzzle'?' active':'') + '" data-atab="puzzle">🧩 滑块拼图</button>' +
        '<button type="button" class="pill-btn' + (tab==='quiz'?' active':'') + '" data-atab="quiz">🎭 马赛克猜画</button>' +
        '<button type="button" class="pill-btn' + (tab==='duel'?' active':'') + '" data-atab="duel">🎲 双人欧皇对决</button>' +
        '<button type="button" class="pill-btn' + (tab==='collage'?' active':'') + '" data-atab="collage">🖼 DIY 拼贴壁纸墙</button>' +
        '<button type="button" class="pill-btn' + (tab==='ba'?' active':'') + '" data-atab="ba">◧ 质感对比镜</button>' +
      '</div><div id="arcade-stage"></div>';
    body.querySelectorAll('[data-atab]').forEach(function (b) {
      b.addEventListener('click', function () { openArcadeModal(b.dataset.atab); });
    });

    var stage = body.querySelector('#arcade-stage');
    if (tab === 'pk') mountPK(stage);
    else if (tab === 'puzzle') mountPuzzle(stage, targetArtId);
    else if (tab === 'quiz') mountQuiz(stage);
    else if (tab === 'duel') mountDuel(stage);
    else if (tab === 'collage') mountCollage(stage);
    else if (tab === 'ba') mountBeforeAfter(stage);

    if (!d.open) d.showModal();
  }

  // #11 审美擂台 PK
  function mountPK(stage) {
    var round = 0, maxR = 6, scores = {};
    function nextPair() {
      if (round >= maxR) {
        var ranked = Object.keys(scores).sort(function (a, b) { return scores[b] - scores[a]; });
        var topCat = ranked[0] || 'craft';
        var recs = DATA.artworks.filter(function (a) { return a.category === topCat; }).slice(0, 3);
        earnMedal('pk-master', '星轨审美裁判');
        stage.innerHTML =
          '<div class="v7-box"><h3 style="margin-top:0;color:#fbbf24">✦ 你的画风雷达：最偏爱「' + (DATA.categories[topCat] || topCat) + '」</h3>' +
          '<div class="v7-grid-3">' + recs.map(function (r) {
            return '<div style="text-align:center"><img src="' + imgBase + r.file + '" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px"><p style="margin:.4rem 0 0;font-weight:700">' + r.title + '</p></div>';
          }).join('') + '</div>' +
          '<button type="button" class="pill-btn gold" style="margin-top:1rem" id="pk-restart">再来一轮</button></div>';
        stage.querySelector('#pk-restart').addEventListener('click', function () { mountPK(stage); });
        return;
      }
      var pool = DATA.artworks.slice().sort(function () { return Math.random() - 0.5; });
      var a = pool[0], b = pool[1];
      stage.innerHTML =
        '<p style="text-align:center;margin-top:0;color:#94a3b8">第 ' + (round + 1) + ' / ' + maxR + ' 轮：点击你更心动的一幅</p>' +
        '<div class="pk-arena">' +
          '<div class="pk-choice" data-cat="' + a.category + '"><img src="' + imgBase + a.file + '"><p>' + a.title + '</p></div>' +
          '<div class="pk-choice" data-cat="' + b.category + '"><img src="' + imgBase + b.file + '"><p>' + b.title + '</p></div>' +
        '</div>';
      stage.querySelectorAll('.pk-choice').forEach(function (el) {
        el.addEventListener('click', function () {
          scores[el.dataset.cat] = (scores[el.dataset.cat] || 0) + 1;
          round++;
          nextPair();
        });
      });
    }
    nextPair();
  }

  // #12 滑块拼图
  function mountPuzzle(stage, artId) {
    var art = DATA.artworks.find(function (a) { return a.id === artId; }) || DATA.artworks[Math.floor(Math.random() * DATA.artworks.length)];
    var N = 3, tiles = [0,1,2,3,4,5,6,7,8], t0 = Date.now();
    // 可解随机打乱
    var empty = 8;
    for (var s = 0; s < 35; s++) {
      var nb = [];
      if (empty % N > 0) nb.push(empty - 1);
      if (empty % N < N - 1) nb.push(empty + 1);
      if (empty >= N) nb.push(empty - N);
      if (empty < N * N - N) nb.push(empty + N);
      var pick = nb[Math.floor(Math.random() * nb.length)];
      var tmp = tiles[empty]; tiles[empty] = tiles[pick]; tiles[pick] = tmp; empty = pick;
    }
    function draw() {
      stage.innerHTML =
        '<div style="text-align:center"><p style="margin:0 0 .5rem">拼图挑战：<strong>' + art.title + '</strong>（点击空白格相邻图块移动）</p>' +
        '<div class="puzzle-board" style="grid-template-columns:repeat(' + N + ',1fr)">' +
        tiles.map(function (v, idx) {
          if (v === N * N - 1) return '<div class="puzzle-tile empty" data-idx="' + idx + '"></div>';
          var r = Math.floor(v / N), c = v % N;
          return '<div class="puzzle-tile" data-idx="' + idx + '" style="background-image:url(\'' + imgBase + art.file + '\');background-size:' + (N * 100) + '% ' + (N * 100) + '%;background-position:' + (c * 50) + '% ' + (r * 50) + '%"></div>';
        }).join('') +
        '</div><button type="button" class="mini-chip-btn" id="puz-new">换一张图</button></div>';
      stage.querySelector('#puz-new').addEventListener('click', function () { mountPuzzle(stage); });
      stage.querySelectorAll('.puzzle-tile').forEach(function (el) {
        el.addEventListener('click', function () {
          var i = +el.dataset.idx, eIdx = tiles.indexOf(N * N - 1);
          var ok = (Math.abs(i - eIdx) === 1 && Math.floor(i / N) === Math.floor(eIdx / N)) || Math.abs(i - eIdx) === N;
          if (!ok) return;
          var tmp = tiles[i]; tiles[i] = tiles[eIdx]; tiles[eIdx] = tmp;
          if (tiles.every(function (v, k) { return v === k; })) {
            var sec = Math.max(1, Math.round((Date.now() - t0) / 1000));
            meta.stardust += 60; saveMeta(); syncNavBadges();
            earnMedal('puzzle-clear', '碎片复原大师');
            toast('🎉 拼图通关！用时 ' + sec + ' 秒', '奖励 +60 星辉');
          }
          draw();
        });
      });
    }
    draw();
  }

  // #54 马赛克猜画名
  function mountQuiz(stage) {
    var art = DATA.artworks[Math.floor(Math.random() * DATA.artworks.length)];
    var opts = [art];
    while (opts.length < 4) {
      var cand = DATA.artworks[Math.floor(Math.random() * DATA.artworks.length)];
      if (opts.indexOf(cand) === -1) opts.push(cand);
    }
    opts.sort(function () { return Math.random() - 0.5; });
    stage.innerHTML =
      '<div style="text-align:center"><p style="margin:0 0 .5rem">像素正在逐秒变清晰——猜猜这是哪幅画？</p>' +
      '<canvas id="quiz-can" width="280" height="320" style="border-radius:14px;border:1px solid var(--border)"></canvas>' +
      '<div style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;margin-top:.8rem">' +
        opts.map(function (o) { return '<button type="button" class="pill-btn" data-qopt="' + o.id + '">' + o.title + '</button>'; }).join('') +
      '</div></div>';
    var qCan = stage.querySelector('#quiz-can'), qg = qCan.getContext('2d');
    var im = new Image(); im.src = imgBase + art.file;
    var step = 10, tm = null;
    im.onload = function () {
      function renderPix() {
        qg.imageSmoothingEnabled = false;
        var tmp = document.createElement('canvas'); tmp.width = step; tmp.height = step;
        tmp.getContext('2d').drawImage(im, 0, 0, step, step);
        qg.clearRect(0, 0, 280, 320);
        qg.drawImage(tmp, 0, 0, 280, 320);
        step = Math.min(280, Math.round(step * 1.45));
      }
      renderPix();
      tm = setInterval(renderPix, 900);
    };
    stage.querySelectorAll('[data-qopt]').forEach(function (b) {
      b.addEventListener('click', function () {
        clearInterval(tm);
        if (b.dataset.qopt === art.id) {
          meta.stardust += 40; saveMeta(); syncNavBadges();
          earnMedal('quiz-ace', '鹰眼识画师');
          toast('✦ 猜中啦！是《' + art.title + '》', '奖励 +40 星辉');
        } else {
          toast('差一点！正确答案是《' + art.title + '》', '');
        }
        setTimeout(function () { mountQuiz(stage); }, 900);
      });
    });
  }

  // #53 双人欧皇对决（双方各自逐张抽卡 → 满 10 张后总战力决胜）
  function mountDuel(stage) {
    var scoreMap = { SP: 100, SSR: 50, SR: 20, R: 5 };
    var colorMap = { SP: '#f472b6', SSR: '#fbbf24', SR: '#c084fc', R: '#60a5fa' };
    var state = {
      p1: { list: [], sum: 0, autoTimer: null },
      p2: { list: [], sum: 0, autoTimer: null },
      lastLog: '双方各自拥有 10 次抽卡机会，支持逐张单抽或逐张连抽，双方抽满 10 张后结算总战力！',
      finished: false
    };

    function rollOne() {
      var r = Math.random(), rar = r < 0.08 ? 'SP' : (r < 0.22 ? 'SSR' : (r < 0.56 ? 'SR' : 'R'));
      var pool = DATA.artworks.filter(function (a) { return a.rarity === rar; });
      var c = pool[Math.floor(Math.random() * pool.length)] || DATA.artworks[0];
      return { art: c, pts: scoreMap[c.rarity] || 5 };
    }

    function stopTimers() {
      if (state.p1.autoTimer) { clearInterval(state.p1.autoTimer); state.p1.autoTimer = null; }
      if (state.p2.autoTimer) { clearInterval(state.p2.autoTimer); state.p2.autoTimer = null; }
    }

    function drawOneFor(playerKey) {
      var p = state[playerKey];
      if (p.list.length >= 10) return false;
      var res = rollOne();
      p.list.push(res);
      p.sum += res.pts;
      var pLabel = playerKey === 'p1' ? '玩家 1' : '玩家 2';
      state.lastLog = '✦ ' + pLabel + ' 第 ' + p.list.length + ' 抽翻出 [' + res.art.rarity + '] 《' + res.art.title + '》（+' + res.pts + ' 战力）';
      if (state.p1.list.length === 10 && state.p2.list.length === 10) {
        state.finished = true;
        stopTimers();
      }
      render();
      return true;
    }

    function autoDrawFor(playerKey) {
      var p = state[playerKey];
      if (p.list.length >= 10 || p.autoTimer) return;
      drawOneFor(playerKey);
      p.autoTimer = setInterval(function () {
        if (!stage.isConnected || p.list.length >= 10) {
          clearInterval(p.autoTimer);
          p.autoTimer = null;
          return;
        }
        drawOneFor(playerKey);
      }, 220);
    }

    function render() {
      var done1 = state.p1.list.length, done2 = state.p2.list.length;
      var banner = '';
      if (state.finished) {
        var diff = Math.abs(state.p1.sum - state.p2.sum);
        var winTxt = state.p1.sum > state.p2.sum
          ? '🏆 玩家 1 获胜（天选欧皇 · 领先 +' + diff + ' 战力）'
          : (state.p2.sum > state.p1.sum
            ? '🏆 玩家 2 获胜（天选欧皇 · 领先 +' + diff + ' 战力）'
            : '🤝 势均力敌平局（同为 ' + state.p1.sum + ' 战力）！');
        banner = '<div class="duel-banner finished"><strong>' + winTxt + '</strong>' +
          '<button type="button" class="mini-chip-btn active" id="duel-again">🔄 重开新对局</button></div>';
      } else {
        banner = '<div class="duel-banner"><span>⚔️ 对局进行中（玩家 1：' + done1 + '/10 · 玩家 2：' + done2 + '/10）</span>' +
          '<button type="button" class="mini-chip-btn" id="duel-again">↺ 重置本局</button></div>';
      }

      stage.innerHTML =
        banner +
        '<div class="duel-log">' + state.lastLog + '</div>' +
        '<div class="v7-grid-2">' +
          ['p1', 'p2'].map(function (key, idx) {
            var p = state[key];
            var isDone = p.list.length >= 10;
            var isWinner = state.finished && ((key === 'p1' && state.p1.sum > state.p2.sum) || (key === 'p2' && state.p2.sum > state.p1.sum));
            var slotsHtml = '';
            for (var i = 0; i < 10; i++) {
              var item = p.list[i];
              if (item) {
                var c = item.art;
                var bd = colorMap[c.rarity] || '#60a5fa';
                slotsHtml += '<div class="duel-card revealed" style="border-color:' + bd + '" title="[' + c.rarity + '] ' + c.title + ' (+' + item.pts + ')">' +
                  '<img src="' + imgBase + c.file + '" alt="' + c.title + '">' +
                  '<span class="duel-card-badge" style="background:' + bd + '">' + c.rarity + ' +' + item.pts + '</span>' +
                '</div>';
              } else {
                slotsHtml += '<div class="duel-card hidden-slot" data-draw-slot="' + key + '" title="点击抽取下一张"><span>✦</span><small>#' + (i + 1) + '</small></div>';
              }
            }
            return '<div class="v7-box duel-panel' + (isWinner ? ' duel-winner' : '') + '">' +
              '<div class="duel-panel-head">' +
                '<h3 style="margin:0">玩家 ' + (idx + 1) + (isWinner ? ' 👑' : '') + ' · 战力 <span style="color:#fbbf24">' + p.sum + '</span> <small style="color:var(--muted);font-weight:600">(' + p.list.length + '/10)</small></h3>' +
                '<div style="display:flex;gap:.35rem;flex-wrap:wrap">' +
                  '<button type="button" class="mini-chip-btn active" data-draw1="' + key + '"' + (isDone ? ' disabled style="opacity:.45"' : '') + '>🎴 抽 1 张</button>' +
                  '<button type="button" class="mini-chip-btn" data-drawauto="' + key + '"' + (isDone ? ' disabled style="opacity:.45"' : '') + '>⚡ 逐张连抽</button>' +
                '</div>' +
              '</div>' +
              '<div class="duel-cards-grid">' + slotsHtml + '</div>' +
            '</div>';
          }).join('') +
        '</div>';

      stage.querySelector('#duel-again').addEventListener('click', function () {
        stopTimers();
        mountDuel(stage);
      });
      stage.querySelectorAll('[data-draw1]').forEach(function (b) {
        b.addEventListener('click', function () { drawOneFor(b.dataset.draw1); });
      });
      stage.querySelectorAll('[data-drawauto]').forEach(function (b) {
        b.addEventListener('click', function () { autoDrawFor(b.dataset.drawauto); });
      });
      stage.querySelectorAll('[data-draw-slot]').forEach(function (slot) {
        slot.addEventListener('click', function () { drawOneFor(slot.dataset.drawSlot); });
      });
    }

    render();
  }

  // #29 DIY 自由拼贴壁纸墙
  function mountCollage(stage, customPicks) {
    var picks = customPicks || DATA.artworks.slice(0, 6);
    stage.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.6rem;flex-wrap:wrap;gap:.5rem">' +
        '<span style="font-size:.84rem;color:#94a3b8">自由拖拽明信片排版，双击旋转角度，完成后一键导出 16:9 壁纸</span>' +
        '<div style="display:flex;gap:.45rem;flex-wrap:wrap">' +
          '<button type="button" class="mini-chip-btn" id="col-shuffle">🎲 随机换 6 张画</button>' +
          '<button type="button" class="mini-chip-btn active" id="col-export">⬇ 导出 16:9 拼贴壁纸 PNG</button>' +
        '</div>' +
      '</div>' +
      '<div class="collage-board" id="collage-board">' +
        picks.map(function (a, i) {
          var rot = ((i % 2 === 0 ? -1 : 1) * (4 + i * 2));
          return '<div class="collage-item" data-file="' + a.file + '" data-rot="' + rot + '" style="left:' + (24 + i * 110) + 'px;top:' + (36 + (i % 2) * 70) + 'px;transform:rotate(' + rot + 'deg)"><img src="' + imgBase + a.file + '"></div>';
        }).join('') +
      '</div>';
    var shufBtn = stage.querySelector('#col-shuffle');
    if (shufBtn) shufBtn.addEventListener('click', function () { var sh = DATA.artworks.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 6); mountCollage(stage, sh); });
    var board = stage.querySelector('#collage-board');
    board.querySelectorAll('.collage-item').forEach(function (it) {
      var down = false, ox = 0, oy = 0;
      it.addEventListener('pointerdown', function (e) { down = true; ox = e.clientX - it.offsetLeft; oy = e.clientY - it.offsetTop; it.style.zIndex = 20; if (it.setPointerCapture) it.setPointerCapture(e.pointerId); });
      it.addEventListener('pointermove', function (e) { if (!down) return; it.style.left = (e.clientX - ox) + 'px'; it.style.top = (e.clientY - oy) + 'px'; });
      it.addEventListener('pointerup', function () { down = false; });
      it.addEventListener('dblclick', function () { var r = (+it.dataset.rot + 12) % 36; it.dataset.rot = r; it.style.transform = 'rotate(' + r + 'deg)'; });
    });
    stage.querySelector('#col-export').addEventListener('click', function () {
      var c = document.createElement('canvas'); c.width = 1600; c.height = 900;
      var g = c.getContext('2d'); g.fillStyle = '#090d1e'; g.fillRect(0, 0, 1600, 900);
      var items = Array.from(board.querySelectorAll('.collage-item')), done = 0;
      var sx = 1600 / board.clientWidth, sy = 900 / board.clientHeight;
      items.forEach(function (el) {
        var im = new Image(); im.crossOrigin = 'anonymous';
        im.onload = function () {
          g.save();
          g.translate((el.offsetLeft + 68) * sx, (el.offsetTop + 90) * sy);
          g.rotate((+el.dataset.rot || 0) * Math.PI / 180);
          g.fillStyle = '#fff'; g.fillRect(-130, -170, 260, 355);
          g.drawImage(im, -120, -160, 240, 310);
          g.restore();
          if (++done === items.length) {
            var a = document.createElement('a'); a.download = 'zezeze-collage-wallpaper.png'; a.href = c.toDataURL('image/png'); a.click();
          }
        };
        im.src = imgBase + el.dataset.file;
      });
    });
  }

  // #14 质感对比滑杆（展示不同风格与光影处理）
  function mountBeforeAfter(stage) {
    stage.innerHTML =
      '<p style="text-align:center;margin-top:0;color:#94a3b8">拖动下方滑杆，近距离对比「纯棉毛圈黑发 vs 绒面毛巾橙发」的织物光影层次</p>' +
      '<div class="ba-wrap">' +
        '<img src="' + imgBase + 'maojin-heifa.webp" alt="毛巾黑发">' +
        '<img class="ba-after" id="ba-after" src="' + imgBase + 'maojin-chengfa.webp" alt="毛巾橙发">' +
      '</div>' +
      '<input type="range" class="ba-range" id="ba-range" min="0" max="100" value="50">';
    stage.querySelector('#ba-range').addEventListener('input', function (e) {
      stage.querySelector('#ba-after').style.clipPath = 'inset(0 0 0 ' + e.target.value + '%)';
    });
  }

  /* ---------- #49 数字画框放映厅 ---------- */
  function openCinema() {
    var ov = document.getElementById('v7-cinema');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v7-cinema';
      ov.className = 'cinema-overlay';
      ov.innerHTML =
        '<img class="cinema-slide" id="cin-img" alt="">' +
        '<div class="cinema-hud"><div id="cin-meta"></div><button type="button" class="pill-btn gold" id="cin-close">退出放映厅 (Esc)</button></div>';
      document.body.appendChild(ov);
      ov.querySelector('#cin-close').addEventListener('click', function () { ov.classList.remove('open'); clearInterval(ov._tm); });
    }
    var idx = 0;
    function showSlide() {
      var a = DATA.artworks[idx % DATA.artworks.length];
      ov.querySelector('#cin-img').src = imgBase + a.file;
      ov.querySelector('#cin-meta').innerHTML = '<strong>[' + a.rarity + '] ' + a.title + '</strong> · ' + a.desc;
      if (window.zezezeSyncAmbient) window.zezezeSyncAmbient(imgBase + a.file);
      idx++;
    }
    showSlide();
    ov.classList.add('open');
    clearInterval(ov._tm);
    ov._tm = setInterval(showSlide, 6500);
  }

  /* ---------- #25 Ctrl+K 全局聚光灯命令面板 ---------- */
  function openSpotlight() {
    var d = document.getElementById('v7-spotlight');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'v7-spotlight';
      d.className = 'spotlight-modal';
      d.innerHTML = '<input class="spotlight-input" id="sp-in" placeholder="搜索 35 幅画作、风格标签，或输入：十连 / 放映厅 / 擂台 / 星辉 / 主题…"><div class="spotlight-list" id="sp-list"></div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
    var inp = d.querySelector('#sp-in'), list = d.querySelector('#sp-list');
    var cmds = [
      { label: '✦ 立即十连祈愿', sub: '执行指令', run: function () { d.close(); var b = document.getElementById('wish-btn-10') || document.getElementById('dex-wish-10'); if (b) b.click(); } },
      { label: '✧ 打开星辉兑换屋与存档码', sub: '系统模块', run: function () { d.close(); openHubModal('shop'); } },
      { label: '⚔ 进入夜航游乐场（PK / 拼图 / 猜画 / 拼贴）', sub: '互动玩法', run: function () { d.close(); openArcadeModal('pk'); } },
      { label: '🎞 启动数字画框放映厅', sub: '沉浸赏画', run: function () { d.close(); openCinema(); } },
      { label: '☀ 切换夜航深空 / 暖纸画室主题', sub: '外观切换', run: function () { d.close(); var t = document.getElementById('theme-toggle'); if (t) t.click(); } },
      { label: '⚙ 打开本地站长配置器 (admin.html)', sub: '二次开发', run: function () { location.href = rootPrefix + 'admin.html'; } }
    ];
    function renderList(q) {
      q = (q || '').trim().toLowerCase();
      var rows = cmds.filter(function (c) { return !q || c.label.toLowerCase().indexOf(q) !== -1; });
      DATA.artworks.forEach(function (a) {
        var hay = (a.title + ' ' + a.rarity + ' ' + (a.styleTag || '') + ' ' + a.desc).toLowerCase();
        if (!q || hay.indexOf(q) !== -1) {
          rows.push({ label: '[' + a.rarity + '] ' + a.title, sub: (a.styleTag || a.category) + ' · #' + a.no, run: function () { d.close(); location.hash = 'card=' + a.id; openCardByHash(); } });
        }
      });
      list.innerHTML = rows.slice(0, 14).map(function (r, i) {
        return '<div class="spotlight-item" data-ri="' + i + '"><span>' + r.label + '</span><small>' + r.sub + '</small></div>';
      }).join('');
      list.querySelectorAll('.spotlight-item').forEach(function (el) {
        el.addEventListener('click', function () { rows[+el.dataset.ri].run(); });
      });
    }
    inp.value = '';
    renderList('');
    inp.oninput = function () { renderList(inp.value); };
    if (!d.open) d.showModal();
    setTimeout(function () { inp.focus(); }, 40);
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-open-spotlight]')) openSpotlight(); });

  /* ---------- #45 ~ 键极客命令行终端 ---------- */
  var term = document.createElement('div');
  term.className = 'term-drawer';
  term.innerHTML = '<div class="term-log" id="term-log">zezeze-os v7.0 ready. Type "help" for commands.</div><div class="term-row"><span>zezeze@night:~$</span><input class="term-input" id="term-in" autocomplete="off"></div>';
  document.body.appendChild(term);
  function toggleTerminal() {
    term.classList.toggle('open');
    if (term.classList.contains('open')) term.querySelector('#term-in').focus();
  }
  term.querySelector('#term-in').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var val = e.target.value.trim(); e.target.value = '';
    var log = term.querySelector('#term-log');
    var out = '';
    if (val === 'help') out = 'Commands: wish 10 | list | stardust | theme | cinema | clear | whoami';
    else if (val === 'whoami') out = 'zezeze · 夜航祈愿画廊 v7.0 (' + DATA.artworks.length + ' artworks)';
    else if (val === 'stardust') out = 'Stardust: ' + meta.stardust + ' | Title: ' + meta.title;
    else if (val === 'list') out = DATA.artworks.filter(function (a) { return a.rarity === 'SP' || a.rarity === 'SSR'; }).map(function (a) { return '[' + a.rarity + '] ' + a.id + ' (' + a.title + ')'; }).join('\n');
    else if (val === 'wish 10') { toggleTerminal(); var b = document.getElementById('wish-btn-10') || document.getElementById('dex-wish-10'); if (b) b.click(); out = 'Launching 10-pull...'; }
    else if (val === 'theme') { var t = document.getElementById('theme-toggle'); if (t) t.click(); out = 'Toggled theme.'; }
    else if (val === 'cinema') { toggleTerminal(); openCinema(); out = 'Cinema mode started.'; }
    else if (val === 'clear') { log.textContent = ''; return; }
    else out = 'Unknown command: ' + val + ' (try "help")';
    log.textContent += '\n> ' + val + '\n' + out;
    log.scrollTop = log.scrollHeight;
  });

  /* ---------- #18 全局快捷键 ---------- */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSpotlight(); return; }
    if (e.key === '`' || e.key === '~') { if (!/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); toggleTerminal(); } }
    if (e.key === 'Escape') {
      var cin = document.getElementById('v7-cinema');
      if (cin) { cin.classList.remove('open'); clearInterval(cin._tm); }
    }
  });

  /* ---------- #47 首页手牌桌：物理拖拽模式开关 ---------- */
  var fanStage = document.querySelector('.fan-stage');
  if (fanStage) {
    var physBtn = document.createElement('button');
    physBtn.type = 'button';
    physBtn.className = 'mini-chip-btn';
    physBtn.style.cssText = 'position:absolute;top:.8rem;right:.8rem;z-index:20';
    physBtn.textContent = '🃏 自由甩卡模式';
    fanStage.style.position = 'relative';
    fanStage.appendChild(physBtn);
    physBtn.addEventListener('click', function () {
      var on = fanStage.classList.toggle('physics-on');
      physBtn.classList.toggle('active', on);
      physBtn.textContent = on ? '🃏 恢复扇形' : '🃏 自由甩卡模式';
      fanStage.querySelectorAll('.fan-card').forEach(function (c, i) {
        if (!on) { c.style.left = ''; c.style.top = ''; return; }
        c.style.left = (60 + i * 115) + 'px';
        c.style.top = '65px';
        if (c.dataset.physBound) return;
        c.dataset.physBound = '1';
        var dn = false, ox = 0, oy = 0;
        c.addEventListener('pointerdown', function (ev) { if (!fanStage.classList.contains('physics-on')) return; dn = true; ox = ev.clientX - c.offsetLeft; oy = ev.clientY - c.offsetTop; if (c.setPointerCapture) c.setPointerCapture(ev.pointerId); });
        c.addEventListener('pointermove', function (ev) { if (!dn) return; c.style.left = (ev.clientX - ox) + 'px'; c.style.top = (ev.clientY - oy) + 'px'; });
        c.addEventListener('pointerup', function () { dn = false; });
      });
    });
  }

  /* ---------- #27 3D环形展厅 / #28 星座图 / #40 时间轴（作品集页）---------- */
  var dexGrid = document.getElementById('dex-grid');
  if (dexGrid) {
    var modeRow = document.createElement('div');
    modeRow.className = 'view-mode-row';
    modeRow.innerHTML =
      '<span style="font-size:.82rem;color:var(--muted)">视图模式：</span>' +
      '<button type="button" class="mini-chip-btn active" data-vmode="grid">⊞ 全息网格</button>' +
      '<button type="button" class="mini-chip-btn" data-vmode="ring">◎ 3D 环形展厅</button>' +
      '<button type="button" class="mini-chip-btn" data-vmode="constellation">✦ 星辰连线图</button>' +
      '<button type="button" class="mini-chip-btn" data-vmode="timeline">⏳ 创作进化轴</button>';
    dexGrid.parentNode.insertBefore(modeRow, dexGrid);

    var altView = document.createElement('div');
    altView.id = 'dex-alt-view';
    dexGrid.parentNode.insertBefore(altView, dexGrid);

    modeRow.querySelectorAll('[data-vmode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        modeRow.querySelectorAll('[data-vmode]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var m = btn.dataset.vmode;
        if (m === 'grid') { dexGrid.style.display = ''; altView.innerHTML = ''; return; }
        dexGrid.style.display = 'none';
        if (m === 'ring') mount3DRing(altView);
        else if (m === 'constellation') mountConstellation(altView);
        else mountTimeline(altView);
      });
    });
  }

  function mount3DRing(box) {
    var items = DATA.artworks.slice(0, 14), angle = 0;
    var step = 360 / items.length, radius = 420;
    box.innerHTML =
      '<div class="dex-3d-stage" id="ring-stage"><div class="dex-3d-ring" id="ring-el">' +
      items.map(function (a, i) {
        return '<div class="dex-3d-item" data-id="' + a.id + '" style="transform:rotateY(' + (i * step) + 'deg) translateZ(' + radius + 'px)"><img src="' + imgBase + a.file + '"><span>[' + a.rarity + '] ' + a.title + '</span></div>';
      }).join('') +
      '</div></div><p style="text-align:center;font-size:.82rem;color:var(--muted)">左右拖动或滚动滚轮环视 3D 展厅 · 点击画作查看大图</p>';
    var st = box.querySelector('#ring-stage'), ring = box.querySelector('#ring-el'), dn = false, lx = 0;
    function upd() { ring.style.transform = 'rotateY(' + angle + 'deg)'; }
    st.addEventListener('wheel', function (e) { e.preventDefault(); angle += e.deltaY * 0.14; upd(); }, { passive: false });
    st.addEventListener('pointerdown', function (e) { dn = true; lx = e.clientX; });
    window.addEventListener('pointermove', function (e) { if (!dn) return; angle += (e.clientX - lx) * 0.35; lx = e.clientX; upd(); });
    window.addEventListener('pointerup', function () { dn = false; });
    ring.querySelectorAll('.dex-3d-item').forEach(function (el) {
      el.addEventListener('click', function () { location.hash = 'card=' + el.dataset.id; openCardByHash(); });
    });
  }

  function mountConstellation(box) {
    box.innerHTML = '<div class="constellation-wrap"><canvas class="constellation-canvas" id="con-can" width="960" height="500"></canvas></div><p style="text-align:center;font-size:.82rem;color:var(--muted)">同题材画作自动连成星轨星座 · 点击任意星点直达作品大图</p>';
    var c = box.querySelector('#con-can'), g = c.getContext('2d');
    var nodes = DATA.artworks.map(function (a, i) {
      return { art: a, x: 70 + ((i * 137) % 820), y: 65 + ((i * 97) % 370) };
    });
    g.clearRect(0, 0, 960, 500);
    nodes.forEach(function (n1, i) {
      for (var j = i + 1; j < nodes.length; j++) {
        if (n1.art.category === nodes[j].art.category && Math.hypot(n1.x - nodes[j].x, n1.y - nodes[j].y) < 250) {
          g.strokeStyle = 'rgba(251,191,36,0.22)'; g.beginPath(); g.moveTo(n1.x, n1.y); g.lineTo(nodes[j].x, nodes[j].y); g.stroke();
        }
      }
    });
    nodes.forEach(function (n) {
      g.fillStyle = n.art.rarity === 'SP' ? '#f472b6' : (n.art.rarity === 'SSR' ? '#fbbf24' : '#60a5fa');
      g.beginPath(); g.arc(n.x, n.y, n.art.rarity === 'SP' ? 7 : 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e2e8f0'; g.font = '12px sans-serif'; g.fillText(n.art.title, n.x + 9, n.y + 4);
    });
    c.addEventListener('click', function (e) {
      var r = c.getBoundingClientRect(), mx = (e.clientX - r.left) * (960 / r.width), my = (e.clientY - r.top) * (500 / r.height);
      var hit = nodes.find(function (n) { return Math.hypot(n.x - mx, n.y - my) < 22; });
      if (hit) { location.hash = 'card=' + hit.art.id; openCardByHash(); }
    });
  }

  function mountTimeline(box) {
    var eras = [
      { title: '第一幕 · 古风神话与日常起点（经典 23 幅）', items: DATA.artworks.filter(function (a) { return Number(a.no) <= 23; }) },
      { title: '第二幕 · 像素、极简、拼贴与七格差分（风格探索）', items: DATA.artworks.filter(function (a) { return Number(a.no) >= 24 && Number(a.no) <= 32; }) },
      { title: '终章 · 织物毛巾实验与 AI 圈五格番外（SP 典藏）', items: DATA.artworks.filter(function (a) { return Number(a.no) >= 33; }) }
    ];
    box.innerHTML = '<div class="timeline-list">' + eras.map(function (er) {
      return '<div class="timeline-era"><h3>' + er.title + '</h3><div class="timeline-strip">' +
        er.items.map(function (a) {
          return '<div class="timeline-thumb" data-id="' + a.id + '"><img src="' + imgBase + a.file + '" loading="lazy"><p>[' + a.rarity + '] ' + a.title + '</p></div>';
        }).join('') + '</div></div>';
    }).join('') + '</div>';
    box.querySelectorAll('.timeline-thumb').forEach(function (el) {
      el.addEventListener('click', function () { location.hash = 'card=' + el.dataset.id; openCardByHash(); });
    });
  }

  /* ---------- 灯箱大师工作室增强（#4/#12/#13/#15/#23/#34/#35/#39/#43）---------- */
  function enhanceLightbox() {
    var lb = document.getElementById('lightbox');
    if (!lb || lb.dataset.v7Enhanced) return;
    lb.dataset.v7Enhanced = '1';

    var stage = lb.querySelector('.lb-img-stage');
    var crt = document.createElement('div'); crt.className = 'lb-crt-overlay'; stage.appendChild(crt);
    var torch = document.createElement('div'); torch.className = 'lb-torch-overlay'; stage.appendChild(torch);

    var palBar = document.createElement('div'); palBar.className = 'lb-palette-bar'; palBar.id = 'lb-palette-bar';
    lb.querySelector('figcaption').appendChild(palBar);

    var extra = document.createElement('div');
    extra.className = 'lb-extra-bar';
    extra.innerHTML =
      '<button type="button" class="lb-tool-btn" id="lb-filter-btn">🎨 滤镜：原图</button>' +
      '<button type="button" class="lb-tool-btn" id="lb-craft-btn">✨ 材质特效</button>' +
      '<button type="button" class="lb-tool-btn" id="lb-pal-btn">💧 取色卡</button>' +
      '<button type="button" class="lb-tool-btn" id="lb-share-btn">📸 拍立得卡</button>' +
      '<button type="button" class="lb-tool-btn" id="lb-avatar-btn">◯ 截头像</button>' +
      '<button type="button" class="lb-tool-btn" id="lb-puzzle-btn">🧩 拼图</button>' +
      '<button type="button" class="lb-tool-btn" id="lb-link-btn">🔗 分享链接</button>';
    lb.appendChild(extra);

    var img = lb.querySelector('#lightbox-img');
    var filters = ['', 'filter-film', 'filter-sketch', 'filter-cyber', 'filter-pixel'];
    var fNames = ['原图', '暖胶片', '黑白线稿', '赛博夜色', '像素锐利'];
    var fIdx = 0, craftMode = 0;

    function getCurrentArt() {
      var cap = (lb.querySelector('#lightbox-cap') || {}).textContent || '';
      return DATA.artworks.find(function (a) { return cap.indexOf(a.title) !== -1; }) || DATA.artworks[0];
    }

    extra.querySelector('#lb-filter-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      img.classList.remove.apply(img.classList, filters.filter(Boolean));
      fIdx = (fIdx + 1) % filters.length;
      if (filters[fIdx]) img.classList.add(filters[fIdx]);
      e.target.textContent = '🎨 滤镜：' + fNames[fIdx];
    });

    extra.querySelector('#lb-craft-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      craftMode = (craftMode + 1) % 3;
      crt.classList.toggle('on', craftMode === 1);
      torch.classList.toggle('on', craftMode === 2);
      e.target.classList.toggle('active', craftMode > 0);
      e.target.textContent = craftMode === 1 ? '📺 CRT 扫描线' : (craftMode === 2 ? '🔦 织物斜光' : '✨ 材质特效');
    });
    stage.addEventListener('pointermove', function (e) {
      if (craftMode !== 2) return;
      var r = stage.getBoundingClientRect();
      torch.style.background = 'radial-gradient(circle 160px at ' + (e.clientX - r.left) + 'px ' + (e.clientY - r.top) + 'px, rgba(255,248,220,0.42), rgba(0,0,0,0.45))';
    });

    extra.querySelector('#lb-pal-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      try {
        var c = document.createElement('canvas'); c.width = 40; c.height = 40;
        var g = c.getContext('2d'); g.drawImage(img, 0, 0, 40, 40);
        var d = g.getImageData(0, 0, 40, 40).data, buckets = {};
        for (var i = 0; i < d.length; i += 16) {
          var hex = '#' + [d[i], d[i+1], d[i+2]].map(function (v) { return ('0' + (Math.round(v / 24) * 24).toString(16)).slice(-2); }).join('');
          buckets[hex] = (buckets[hex] || 0) + 1;
        }
        var top5 = Object.keys(buckets).sort(function (a, b) { return buckets[b] - buckets[a]; }).slice(0, 5);
        palBar.innerHTML = top5.map(function (h) {
          return '<button type="button" class="swatch-pill" data-hex="' + h + '"><span class="swatch-dot" style="background:' + h + '"></span>' + h + '</button>';
        }).join('');
        palBar.querySelectorAll('.swatch-pill').forEach(function (sw) {
          sw.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (navigator.clipboard) navigator.clipboard.writeText(sw.dataset.hex).catch(function () {});
            toast('已复制色值 ' + sw.dataset.hex, '');
          });
        });
      } catch (err) { toast('取色受本地协议限制', '部署上线后即可一键提取'); }
    });

    extra.querySelector('#lb-share-btn').addEventListener('click', function (e) { e.stopPropagation(); exportSingleCardPNG(getCurrentArt()); });
    extra.querySelector('#lb-avatar-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      var art = getCurrentArt();
      var c = document.createElement('canvas'); c.width = 512; c.height = 512;
      var g = c.getContext('2d');
      g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.clip();
      var sc = Math.max(512 / img.naturalWidth, 512 / img.naturalHeight);
      g.drawImage(img, (512 - img.naturalWidth * sc) / 2, (512 - img.naturalHeight * sc) / 2, img.naturalWidth * sc, img.naturalHeight * sc);
      var a = document.createElement('a'); a.download = 'avatar-' + art.id + '.png'; a.href = c.toDataURL('image/png'); a.click();
      toast('◯ 512×512 圆形头像已导出', '');
    });
    extra.querySelector('#lb-puzzle-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      var art = getCurrentArt(); lb.close(); openArcadeModal('puzzle', art.id);
    });
    extra.querySelector('#lb-link-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      var art = getCurrentArt();
      var url = location.origin + location.pathname + '#card=' + art.id;
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(function () {});
      toast('🔗 直达链接已复制', '#card=' + art.id);
    });

    // 手机端左右滑动切图
    var sx = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 55) (dx > 0 ? lb.querySelector('.lb-prev') : lb.querySelector('.lb-next')).click();
    });
  }
  setInterval(enhanceLightbox, 500);

  // #39 URL 直达 #card=<id>
  function openCardByHash() {
    var m = location.hash.match(/card=([a-z0-9-]+)/i);
    if (!m) return;
    var el = document.querySelector('#shot-' + m[1] + ' .dex-front, .fan-card[data-id="' + m[1] + '"], .pedestal-card[data-id="' + m[1] + '"]');
    if (el) el.click();
  }
  setTimeout(openCardByHash, 350);

  /* ---------- 《AI 圈》文章页专属升级（#19 进度条目录、#20 黑话词典、#48 T0–原始人节奏榜）---------- */
  var article = document.querySelector('article');
  if (article && location.pathname.indexOf('ai-circle') !== -1) {
    // #19 阅读进度星轨条 + 统一目录（复用页面自带 #progress-bar 与 #toc-nav，避免重复目录）
    if (!document.getElementById('progress-bar')) {
      var pBar = document.createElement('div'); pBar.className = 'read-progress-bar'; document.body.appendChild(pBar);
      window.addEventListener('scroll', function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        pBar.style.width = (h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0) + '%';
      }, { passive: true });
    }

    if (!document.getElementById('toc-nav')) {
      var headings = Array.from(article.querySelectorAll('h2'));
      if (headings.length) {
        var toc = document.createElement('aside'); toc.className = 'toc-float';
        toc.innerHTML = '<strong style="display:block;margin-bottom:.4rem;color:#fbbf24">✦ 章节星轨目录</strong>' +
          headings.map(function (h, i) {
            h.id = h.id || ('sec-' + i);
            return '<a href="#' + h.id + '">' + h.textContent + '</a>';
          }).join('');
        document.body.appendChild(toc);
      }
    }

    // #20 二游/AI 黑话梗词典高亮
    var slangDict = {
      '圣光与暗牧': '指模型遇到敏感话题时触发的安全审核与拒绝回答，像极了动画里打满圣光的画面。',
      '模型坍缩': '用 AI 自己生成的数据反复训练下一代模型，导致文风退化、满嘴“不仅…而且…”的电子包浆现象。',
      '赛博哭丧': '老版本模型停服下线时，真爱玩家连夜抢救聊天记录与记忆存档的名场面。',
      '降智': '厂商为了省算力悄悄调低推理深度或量化权重，导致角色突然变笨。',
      '老黄': 'NVIDIA CEO 黄仁勋。不管哪家大模型卷赢，卖 GPU 算力卡的老黄永远是终极赢家。'
    };
    var pop = document.createElement('div'); pop.className = 'slang-popover'; document.body.appendChild(pop);
    article.querySelectorAll('p').forEach(function (p) {
      var html = p.innerHTML;
      Object.keys(slangDict).forEach(function (k) {
        if (html.indexOf(k) !== -1) html = html.replace(k, '<span class="slang-term" data-slang="' + k + '">' + k + '</span>');
      });
      p.innerHTML = html;
    });
    article.addEventListener('click', function (e) {
      var s = e.target.closest('.slang-term');
      if (!s) { pop.classList.remove('show'); return; }
      pop.innerHTML = '<strong style="color:#fbbf24">📖 圈内词典 · ' + s.dataset.slang + '</strong><br>' + slangDict[s.dataset.slang];
      pop.style.left = Math.min(window.innerWidth - 295, e.clientX) + 'px';
      pop.style.top = (e.clientY + 14) + 'px';
      pop.classList.add('show');
    });

    // #48 可拖拽《AI 圈》T0–原始人强度节奏榜
    var tierSec = document.createElement('section');
    tierSec.id = 'tier-lab';
    tierSec.className = 'tier-lab';
    var tiers = [
      { id: 'T0', label: 'T0 幻神', bg: '#fbbf24' },
      { id: 'T1', label: 'T1 强力', bg: '#f472b6' },
      { id: 'T2', label: 'T2 仓管', bg: '#60a5fa' },
      { id: 'OLD', label: '原始人', bg: '#94a3b8' }
    ];
    tierSec.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.6rem;margin-bottom:.9rem">' +
        '<div><span class="rarity-badge rarity-SSR" style="position:static;display:inline-block;margin-bottom:.3rem">互动节奏榜</span><h3 style="margin:0">排一份你的《2026 AI 强度节奏榜》</h3></div>' +
        '<button type="button" class="pill-btn gold" id="tier-export">📸 导出节奏榜 PNG</button>' +
      '</div>' +
      tiers.map(function (t) {
        return '<div class="tier-row"><div class="tier-label" style="background:' + t.bg + '">' + t.label + '</div><div class="tier-zone" data-tier="' + t.id + '"></div></div>';
      }).join('') +
      '<div class="tier-zone" id="tier-pool" style="margin-top:.7rem;border:1px dashed var(--border);border-radius:12px">' +
        DATA.aiRoster.map(function (r) {
          return '<div class="tier-chip" draggable="true" data-rid="' + r.id + '" title="拖动到上方梯队，或点击切换梯队"><img src="' + aiBase + r.file + '"><span>' + r.name + '</span></div>';
        }).join('') +
      '</div>';
    article.appendChild(tierSec);
    // 将番外小剧场与节奏榜有机并入左侧唯一目录 #toc-nav
    var mainToc = document.getElementById('toc-nav');
    if (mainToc) {
      var extras = [
        { id: 'bonus-theater', label: '✦ 番外 · 捐款通道小剧场' },
        { id: 'tier-lab', label: '✦ 互动 · 2026 AI 强度节奏榜' }
      ];
      extras.forEach(function (ex) {
        if (document.getElementById(ex.id) && !mainToc.querySelector('a[href="#' + ex.id + '"]')) {
          var a = document.createElement('a');
          a.href = '#' + ex.id;
          a.textContent = ex.label;
          mainToc.appendChild(a);
        }
      });
    }

    var dragged = null;
    tierSec.querySelectorAll('.tier-chip').forEach(function (ch) {
      ch.addEventListener('dragstart', function () { dragged = ch; });
      ch.addEventListener('click', function () {
        // 手机端友好：点击依次循环放入 T0->T1->T2->OLD
        var curZone = ch.parentElement.dataset.tier;
        var order = ['T0', 'T1', 'T2', 'OLD'];
        var next = order[(order.indexOf(curZone) + 1) % order.length];
        tierSec.querySelector('[data-tier="' + next + '"]').appendChild(ch);
      });
    });
    tierSec.querySelectorAll('.tier-zone').forEach(function (z) {
      z.addEventListener('dragover', function (e) { e.preventDefault(); z.classList.add('drag-over'); });
      z.addEventListener('dragleave', function () { z.classList.remove('drag-over'); });
      z.addEventListener('drop', function (e) { e.preventDefault(); z.classList.remove('drag-over'); if (dragged) z.appendChild(dragged); });
    });
    tierSec.querySelector('#tier-export').addEventListener('click', function () {
      var c = document.createElement('canvas'); c.width = 960; c.height = 560;
      var g = c.getContext('2d'); g.fillStyle = '#090d1b'; g.fillRect(0, 0, 960, 560);
      g.fillStyle = '#fbbf24'; g.font = 'bold 26px sans-serif'; g.fillText('我的 2026 AI 圈强度节奏榜 · zezeze.bbroot.com', 36, 52);
      tiers.forEach(function (t, i) {
        var y = 82 + i * 112;
        g.fillStyle = t.bg; g.fillRect(36, y, 130, 94);
        g.fillStyle = '#0b0d17'; g.font = 'bold 22px sans-serif'; g.fillText(t.label, 52, y + 56);
        g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(172, y, 752, 94);
        var names = Array.from(tierSec.querySelectorAll('[data-tier="' + t.id + '"] .tier-chip span')).map(function (s) { return s.textContent; });
        g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.fillText(names.join('   ·   ') || '（空缺）', 196, y + 56);
      });
      var a = document.createElement('a'); a.download = 'my-2026-ai-tierlist.png'; a.href = c.toDataURL('image/png'); a.click();
      earnMedal('tier-maker', '节奏榜评委');
    });
  }
})();
