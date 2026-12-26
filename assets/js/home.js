/* zezeze · 个人创作基地 V23.0 仿 LLM 对话式微养成 Galgame 首页脚本 */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA || {};
  var STORE_KEY = 'zezeze_mascot_v22';
  var ECO_KEY = 'zezeze_v17_economy';

  var OWNER_KEY = 'zezeze_owner_mode';
  function isOwnerMode() {
    try {
      if (localStorage.getItem(OWNER_KEY) === '1') return true;
      if (sessionStorage.getItem('zezeze_admin_token_v18') || localStorage.getItem('zezeze_admin_token_v18')) return true;
    } catch (e) {}
    return false;
  }
  function setOwnerMode(on) {
    try {
      if (on) localStorage.setItem(OWNER_KEY, '1');
      else localStorage.setItem(OWNER_KEY, '0');
    } catch (e) {}
  }


  /* ---------- 主题切换与同步 ---------- */
  var themeBtn = document.getElementById('home-theme-toggle');
  function syncThemeBtn() {
    if (!themeBtn) return;
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';
    themeBtn.textContent = isLight ? '🌙' : '☀️';
    themeBtn.title = isLight ? '切换至深色夜航模式' : '切换至浅色白昼模式';
  }
  syncThemeBtn();
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      syncThemeBtn();
    });
  }

  /* ---------- 动态页脚域名 & 隐藏后台入口 ---------- */
  var hostEl = document.getElementById('home-host-label');
  if (hostEl && typeof window.ZEZEZE_GET_HOST === 'function') {
    hostEl.textContent = window.ZEZEZE_GET_HOST();
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && String(e.key || '').toLowerCase() === 'a') {
      e.preventDefault();
      location.href = 'admin.html';
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && String(e.key || '').toLowerCase() === 'o') {
      e.preventDefault();
      var nextOwner = !isOwnerMode();
      setOwnerMode(nextOwner);
      if (typeof window._zezezeRefreshOwner === 'function') window._zezezeRefreshOwner(true);
    }
  });
  var footerTaps = 0, footerTimer = null;
  if (hostEl) {
    hostEl.addEventListener('click', function () {
      footerTaps++;
      clearTimeout(footerTimer);
      footerTimer = setTimeout(function () { footerTaps = 0; }, 1600);
      if (footerTaps >= 5) { footerTaps = 0; location.href = 'admin.html'; }
    });
  }

  /* ---------- 共用工具 ---------- */
  function grantTickets(amount) {
    try {
      var raw = localStorage.getItem(ECO_KEY);
      var econ = raw ? JSON.parse(raw) : { tickets: 15, buffs: [], quizzesDone: [], dailyFlags: {} };
      if (typeof econ.tickets !== 'number') econ.tickets = 15;
      econ.tickets += amount;
      localStorage.setItem(ECO_KEY, JSON.stringify(econ));
      return econ.tickets;
    } catch (e) { return null; }
  }
  function hasCollectedSP() {
    try {
      var keys = ['zezeze_v17_collection', 'zezeze_collection', 'zezeze_gacha_state'];
      for (var i = 0; i < keys.length; i++) {
        var raw = localStorage.getItem(keys[i]);
        if (raw && (raw.indexOf('sp-') !== -1 || raw.indexOf('"SP"') !== -1)) return true;
      }
    } catch (e) {}
    return false;
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ======================================================================
     V23.0 仿 LLM 微养成吉祥物引擎
     ====================================================================== */
  var stageEl = document.getElementById('mascot-stage');
  var moodPillEl = document.getElementById('mascot-mood-pill');
  var moodValEl = document.getElementById('mascot-mood-val');
  var moodFillEl = document.getElementById('mascot-mood-fill');
  var affPillEl = document.getElementById('mascot-aff-pill');
  var moodBadgeEl = document.getElementById('mascot-mood-badge');
  var mascotBtn = document.getElementById('mascot-avatar-btn');
  var mascotFx = document.getElementById('mascot-fx');
  var patCountEl = document.getElementById('mascot-pat-count');
  var chatLogEl = document.getElementById('mascot-chat-log');
  var drawerEl = document.getElementById('mascot-suggest-drawer');
  var drawerToggle = document.getElementById('mascot-drawer-toggle');
  var choicesEl = document.getElementById('mascot-choices');
  var modeTabs = document.querySelectorAll('.mascot-mtab');
  var inputForm = document.getElementById('mascot-input-form');
  var inputEl = document.getElementById('mascot-input');

  var state = { mood: 68, affinity: 0, pats: 0, angryTrips: 0, sweetGiftClaimed: false, apologizeClaimed: false, achievements: [] };
  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      state.mood = typeof saved.mood === 'number' ? Math.max(0, Math.min(100, saved.mood)) : 68;
      state.affinity = typeof saved.affinity === 'number' ? saved.affinity : 0;
      state.pats = typeof saved.pats === 'number' ? saved.pats : 0;
      state.angryTrips = typeof saved.angryTrips === 'number' ? saved.angryTrips : 0;
      state.sweetGiftClaimed = !!saved.sweetGiftClaimed;
      state.apologizeClaimed = !!saved.apologizeClaimed;
      state.achievements = Array.isArray(saved.achievements) ? saved.achievements : [];
    }
  } catch (e) {}

  function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }
  function getMoodTier() {
    if (state.mood <= 0) return 'angry';
    if (state.mood < 35) return 'tsundere';
    if (state.mood >= 75) return 'sweet';
    return 'normal';
  }
  function getAffinityLabel() {
    if (state.affinity >= 80) return 'Lv.4 灵魂契约';
    if (state.affinity >= 45) return 'Lv.3 头号搭子';
    if (state.affinity >= 18) return 'Lv.2 熟面孔';
    return 'Lv.1 初识';
  }
  function spawnSpark(ch) {
    if (!mascotFx) return;
    var s = document.createElement('span');
    s.className = 'spark';
    s.textContent = ch || '✦';
    s.style.left = (20 + Math.random() * 60) + '%';
    s.style.top = (15 + Math.random() * 45) + '%';
    mascotFx.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 900);
  }

  var jumpTimer = null;
  function clearAutoJump() { if (jumpTimer) { clearInterval(jumpTimer); jumpTimer = null; } }

  function scrollChatBottom() {
    if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;
  }

  function appendUserMsg(text) {
    if (!chatLogEl) return;
    var owner = isOwnerMode();
    var row = document.createElement('div');
    row.className = 'chat-row is-user' + (owner ? ' is-owner' : '');
    row.innerHTML =
      '<div class="chat-ava" aria-hidden="true">' + (owner ? '👑' : '你') + '</div>' +
      '<div class="chat-msg is-user">' +
        '<div class="chat-sender">' + (owner ? '👑 站长 · zezeze' : '访客') + '</div>' +
        '<div class="chat-bubble">' + esc(text) + '</div>' +
      '</div>';
    chatLogEl.appendChild(row);
    while (chatLogEl.children.length > 24) chatLogEl.removeChild(chatLogEl.firstChild);
    scrollChatBottom();
    if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.syncTurn && text) {
      window.ZEZEZE_LOCAL_AI.syncTurn('user', text);
    }
  }

  var _preferReducedMotion = false;
  try { _preferReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  function streamIntoRow(row, bubbleEl, text, actionHtml, isErr, onDone) {
    var msgEl = row.querySelector('.chat-msg');
    if (msgEl && isErr) msgEl.classList.add('is-err');
    var chars = Array.from(String(text || ''));
    if (_preferReducedMotion || chars.length <= 2) {
      row.classList.remove('is-speaking');
      bubbleEl.classList.remove('is-streaming');
      bubbleEl.innerHTML = '<div>' + esc(text) + '</div>' + (actionHtml ? '<div class="chat-cta-wrap">' + actionHtml + '</div>' : '');
      scrollChatBottom();
      if (typeof onDone === 'function') onDone();
      return;
    }

    row.classList.add('is-speaking');
    bubbleEl.classList.add('is-streaming');
    bubbleEl.title = '点击可立即显示完整回复';
    bubbleEl.innerHTML = '<div class="chat-stream-text"></div>';
    var textEl = bubbleEl.querySelector('.chat-stream-text');
    var cursorEl = document.createElement('span');
    cursorEl.className = 'chat-stream-cursor';
    cursorEl.setAttribute('aria-hidden', 'true');
    textEl.appendChild(cursorEl);

    var idx = 0;
    var step = chars.length > 72 ? 3 : (chars.length > 36 ? 2 : 1);
    var intervalMs = chars.length > 72 ? 20 : 22;
    var finished = false;
    var timer = null;

    function finishNow() {
      if (finished) return;
      finished = true;
      if (timer) { clearTimeout(timer); timer = null; }
      row.classList.remove('is-speaking');
      bubbleEl.classList.remove('is-streaming');
      bubbleEl.removeAttribute('title');
      bubbleEl.innerHTML = '<div>' + esc(text) + '</div>' + (actionHtml ? '<div class="chat-cta-wrap">' + actionHtml + '</div>' : '');
      scrollChatBottom();
      if (typeof onDone === 'function') onDone();
    }

    bubbleEl.addEventListener('click', function onSkip() {
      if (!finished) finishNow();
    }, { once: true });

    function tick() {
      if (finished) return;
      idx = Math.min(chars.length, idx + step);
      var slice = chars.slice(0, idx).join('');
      textEl.textContent = slice;
      textEl.appendChild(cursorEl);
      scrollChatBottom();
      if (idx >= chars.length) {
        finishNow();
      } else {
        var lastCh = chars[idx - 1];
        var extraPause = (lastCh === '，' || lastCh === '。' || lastCh === '！' || lastCh === '？' || lastCh === '～') ? 38 : 0;
        timer = setTimeout(tick, intervalMs + extraPause);
      }
    }
    tick();
  }

  function appendBotMsg(text, actionHtml, isErr, opts) {
    clearAutoJump();
    if (!chatLogEl) return null;
    var row = document.createElement('div');
    row.className = 'chat-row is-bot is-speaking';
    row.innerHTML =
      '<div class="chat-ava" aria-hidden="true"><img src="assets/brand/mascot-live.webp" alt=""></div>' +
      '<div class="chat-msg is-bot' + (isErr ? ' is-err' : '') + '">' +
        '<div class="chat-sender">zezeze 向导娘</div>' +
        '<div class="chat-bubble"></div>' +
      '</div>';
    chatLogEl.appendChild(row);
    while (chatLogEl.children.length > 24) chatLogEl.removeChild(chatLogEl.firstChild);
    var bubbleEl = row.querySelector('.chat-bubble');
    if (opts && opts.instant) {
      row.classList.remove('is-speaking');
      bubbleEl.innerHTML = '<div>' + esc(text) + '</div>' + (actionHtml || '');
      scrollChatBottom();
    } else {
      streamIntoRow(row, bubbleEl, text, actionHtml, isErr, opts && opts.onDone);
    }
    if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.syncTurn && text) {
      window.ZEZEZE_LOCAL_AI.syncTurn('assistant', text);
    }
    return row;
  }

  function appendBotWithTyping(text, actionHtml, isErr, delayMs, afterFn) {
    clearAutoJump();
    if (!chatLogEl) return;
    var row = document.createElement('div');
    row.className = 'chat-row is-bot is-speaking';
    row.innerHTML =
      '<div class="chat-ava" aria-hidden="true"><img src="assets/brand/mascot-live.webp" alt=""></div>' +
      '<div class="chat-msg is-bot">' +
        '<div class="chat-sender">zezeze 向导娘</div>' +
        '<div class="chat-bubble"><span class="chat-typing">正在思考 <i></i><i></i><i></i></span></div>' +
      '</div>';
    chatLogEl.appendChild(row);
    while (chatLogEl.children.length > 24) chatLogEl.removeChild(chatLogEl.firstChild);
    scrollChatBottom();
    var bubbleEl = row.querySelector('.chat-bubble');
    setTimeout(function () {
      if (!row.parentNode) return;
      streamIntoRow(row, bubbleEl, text, actionHtml, isErr, afterFn);
      if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.syncTurn && text) {
        window.ZEZEZE_LOCAL_AI.syncTurn('assistant', text);
      }
    }, delayMs || 420);
  }

  function renderHUD() {
    var tier = getMoodTier();
    if (stageEl) stageEl.setAttribute('data-mood', tier);
    if (moodValEl) moodValEl.textContent = String(state.mood);
    if (moodFillEl) moodFillEl.style.width = state.mood + '%';
    if (patCountEl) patCountEl.textContent = String(state.pats);
    if (affPillEl) affPillEl.textContent = getAffinityLabel();
    var pillMap = {
      sweet: ['🥰 甜妹贴贴', '💕'],
      normal: ['😊 元气向导', '✨'],
      tsundere: ['😒 毒舌傲娇', '💧'],
      angry: ['💢 红温暴走', '💢']
    };
    if (moodPillEl) moodPillEl.textContent = pillMap[tier][0];
    if (moodBadgeEl) moodBadgeEl.textContent = pillMap[tier][1];
    updateAchBadge();

  }

  /* ---------- 向导攻略成就系统（6 枚可收集成就） ---------- */
  var achBtn = document.getElementById('mascot-ach-btn');
  var achCountEl = document.getElementById('mascot-ach-count');
  var MASCOT_ACHS = [
    { id: 'first_pat', title: '👋 初次摸头', desc: '第一次轻轻摸向导的头' },
    { id: 'fake_llm', title: '🤖 识破假 AI', desc: '自由打字触发她的离线/降智/排队敷衍' },
    { id: 'sweet_heart', title: '💕 攻略成功·甜妹', desc: '把心情哄到 90 以上（解锁 +3 祈愿券）' },
    { id: 'angry_404', title: '💥 被踹进 404', desc: '把向导惹到红温暴走发配 404' },
    { id: 'reconcile', title: '💐 破镜重圆', desc: '从 404 跑回来道歉并获原谅（+3 祈愿券）' },
    { id: 'soulmate', title: '👑 真·攻略通关', desc: '好感度达到 Lv.4 灵魂契约（+5 通关礼券）' },
    { id: 'basement', title: '🗝️ 找到地下室', desc: '集齐暗号 STAR-404-BASE 解锁站长里世界' }
  ];

  function updateAchBadge() {
    if (achCountEl) achCountEl.textContent = state.achievements.length + '/' + MASCOT_ACHS.length;
    try { localStorage.setItem('zezeze_mascot_achievements', JSON.stringify(state.achievements)); } catch (e) {}
  }

  function unlockAchievement(id, extraBonusTickets) {
    if (state.achievements.indexOf(id) !== -1) return false;
    var meta = MASCOT_ACHS.filter(function (a) { return a.id === id; })[0];
    if (!meta) return false;
    state.achievements.push(id);
    if (extraBonusTickets) grantTickets(extraBonusTickets);
    saveState();
    updateAchBadge();
    spawnSpark('🏆'); spawnSpark('✨');
    if (chatLogEl) {
      var lastBubble = chatLogEl.querySelector('.chat-row.is-bot:last-of-type .chat-bubble');
      var toastHtml = '<div class="chat-ach-toast">🏆 解锁攻略成就：【' + esc(meta.title) + '】' + (extraBonusTickets ? '（+' + extraBonusTickets + ' 祈愿券）' : '') + '</div>';
      if (lastBubble) {
        lastBubble.insertAdjacentHTML('beforeend', toastHtml);
        scrollChatBottom();
      } else {
        appendBotMsg('🏆 解锁向导攻略成就：【' + meta.title + '】！');
      }
    }
    return true;
  }

  function renderAchWall() {
    openDrawer('🏆 向导攻略成就墙（' + state.achievements.length + ' / ' + MASCOT_ACHS.length + '）', false);
    if (!choicesEl) return;
    choicesEl.classList.remove('is-map');
    choicesEl.innerHTML = '<div class="ach-grid" style="grid-column:1 / -1">' + MASCOT_ACHS.map(function (a) {
      var done = state.achievements.indexOf(a.id) !== -1;
      return '<div class="ach-item' + (done ? ' is-done' : '') + '">' +
        '<div class="ach-item-title"><span>' + esc(a.title) + '</span><span>' + (done ? '✅' : '🔒') + '</span></div>' +
        '<div class="ach-item-desc">' + esc(a.desc) + '</div>' +
      '</div>';
    }).join('') + '</div><button type="button" class="mascot-choice-btn is-full" id="mascot-export-cert" style="margin-top:.35rem"><span>📸 导出我的「攻略鉴定书 PNG」晒图</span><span class="mascot-delta-tag up">PNG</span></button>';
    var certBtn = document.getElementById('mascot-export-cert');
    if (certBtn) certBtn.addEventListener('click', exportMascotCertPNG);
  }

  if (achBtn) {
    achBtn.addEventListener('click', function () {
      if (drawerEl && drawerEl.classList.contains('is-open') && drawerTitleEl && drawerTitleEl.textContent.indexOf('成就墙') !== -1) {
        closeDrawer();
      } else {
        renderAchWall();
      }
    });
  }


  function triggerAngryKick(reasonText) {
    state.mood = 0;
    state.angryTrips += 1;
    saveState();
    renderHUD();
    closeDrawer();
    spawnSpark('💢'); spawnSpark('⚡'); spawnSpark('🔥');
    var msg = reasonText || (isOwnerMode()
      ? '就算你是站长大人也不能这么折腾我呀！！我要罢工 3 秒，先送老板去 404 冷静一下！💢'
      : '忍不了了！！行，既然这么爱折腾，现在正式启动【404 冷静室遣返程序】！💢');
    appendBotMsg(
      msg + '（提示：去 404 页面可以找 AI 娘领安慰券，点道歉回来还能跟我和好哦）',
      '<div class="mascot-cta-bar"><a class="mascot-cta" href="404.html?from=mascot_angry">💥 查看 404 冷静室</a></div>',
      true
    );
    unlockAchievement('angry_404');

    var overlay = document.getElementById('mascot-kick-overlay');
    var kTitle = document.getElementById('kick-title');
    var kLine = document.getElementById('kick-line');
    var kFill = document.getElementById('kick-bar-fill');
    var kCd = document.getElementById('kick-countdown');
    var begBtn = document.getElementById('kick-beg-btn');
    var goBtn = document.getElementById('kick-go-btn');

    if (!overlay) {
      setTimeout(function () { location.href = '404.html?from=mascot_angry'; }, 1800);
      return;
    }

    if (kTitle) kTitle.textContent = isOwnerMode() ? '「老板对不起！但我真的红温罢工啦！」' : '「忍无可忍啦！！给我去 404 冷静一下！」';
    if (kLine) kLine.textContent = msg;
    if (kFill) { kFill.style.transition = 'none'; kFill.style.width = '0%'; }
    overlay.classList.remove('is-launching');
    overlay.setAttribute('aria-hidden', 'false');

    var launched = false;
    function doLaunch() {
      if (launched) return;
      launched = true;
      clearAutoJump();
      overlay.classList.add('is-launching');
      setTimeout(function () { location.href = '404.html?from=mascot_angry'; }, 520);
    }

    setTimeout(function () {
      overlay.classList.add('is-active');
      requestAnimationFrame(function () {
        if (kFill) { kFill.style.transition = 'width 3.2s linear'; kFill.style.width = '100%'; }
      });
    }, 520);

    var sec = 3;
    if (kCd) kCd.textContent = '3';
    if (begBtn) {
      begBtn.disabled = false;
      begBtn.textContent = '🙏 紧急滑跪求饶';
      begBtn.onclick = function () {
        begBtn.disabled = true;
        begBtn.textContent = '晚了！已经起脚了 💨';
        if (kLine) kLine.textContent = '哼，现在求饶太晚啦！去 404 领完安慰券再回来跟我道歉吧～';
      };
    }
    if (goBtn) goBtn.onclick = doLaunch;

    jumpTimer = setInterval(function () {
      sec -= 1;
      if (kCd) kCd.textContent = String(Math.max(0, sec));
      if (sec <= 0) doLaunch();
    }, 1050);
  }

  function adjustMood(delta, affDelta, angryLine) {
    state.mood = Math.max(0, Math.min(100, state.mood + delta));
    if (affDelta) state.affinity = Math.max(0, state.affinity + affDelta);
    saveState();
    renderHUD();
    if (state.mood <= 0) {
      triggerAngryKick(angryLine);
      return 'kicked';
    }
    if (state.affinity >= 80) unlockAchievement('soulmate', 5);
    if (state.mood >= 90 && !state.sweetGiftClaimed) {
      state.sweetGiftClaimed = true;
      saveState();
      var total = grantTickets(3);
      spawnSpark('💕'); spawnSpark('🎁');
      setTimeout(function () { unlockAchievement('sweet_heart'); }, 60);
      return total !== null ? 'sweet_gift' : 'ok';
    }
    return 'ok';
  }

  function scheduleJump(targetUrl, label, commentary) {
    clearAutoJump();
    appendBotMsg(
      commentary,
      '<div class="mascot-cta-bar">' +
        '<a class="mascot-cta" href="' + esc(targetUrl) + '">' + esc(label) + '</a>' +
      '</div>'
    );
  }

  /* ---------- 折叠式快捷抽屉 + 关键字实时联想展开 + 假 LLM 敷衍 ---------- */
  var drawerCloseBtn = document.getElementById('mascot-drawer-close');
  var drawerTitleEl = document.getElementById('mascot-drawer-title');
  var modeTabsWrap = document.getElementById('mascot-mode-tabs');

  function openDrawer(titleText, showTabs) {
    if (!drawerEl) return;
    drawerEl.classList.add('is-open');
    if (drawerTitleEl && titleText) drawerTitleEl.textContent = titleText;
    if (modeTabsWrap) modeTabsWrap.style.display = showTabs === false ? 'none' : '';
  }
  function closeDrawer() {
    if (drawerEl) drawerEl.classList.remove('is-open');
  }

  var KEYWORD_INDEX = [
    { kw: '画 画廊 赏画 看画 图鉴 插画 放大镜 gallery art', label: '🖼 直达纯享画廊（不抽卡）', run: function () { scheduleJump('posts/comfyui-gallery.html', '🖼 立刻前往纯享画廊 →', '收到！已为你自动隐藏抽卡区，直接细品 全站精选画作与放大镜～'); } },
    { kw: '动态 放映厅 视频 立绘 live2d 隐藏卡 20帧', label: '🎬 去看 20 帧隐藏动态放映厅', run: function () { scheduleJump('gallery.html#v18-theater', '🎬 直达动态放映厅 →', '识货！站主特意做了会循环动起来的隐藏动态立绘，这就带你去看！'); } },
    { kw: '斗蛐蛐 演武场 pk ai 战斗 模型 打架 arena', label: '🏟 去 AI 电子斗蛐蛐演武场', run: function () { scheduleJump('arena.html', '🏟 立刻进 AI 演武场 →', '10 位参战角色（含我这个隐藏 Boss！）+ 压祈愿券对赌 2× 翻倍，这就带你前排围观！'); } },
    { kw: '抽卡 祈愿 十连 保底 sp 欧皇 抽', label: '🎴 去抽卡祈愿大厅来发十连', run: function () { scheduleJump('gallery.html', '🎴 进入抽卡祈愿大厅 →', '祝你十连双黄出隐藏动态卡！保底和概率全透明，放心抽～'); } },
    { kw: '游乐场 小游戏 拼图 猜画 赚券 券 arcade', label: '🕹 去夜航游乐场玩小游戏赚券', run: function () { scheduleJump('gallery.html#open=arcade', '🕹 直开夜航游乐场 →', '审美擂台、拼图、猜画和欧皇对决全都能直接白嫖祈愿券！'); } },
    { kw: '收藏册 护照 存档 引继码 album', label: '📖 打开典藏收藏册与馆长护照', run: function () { scheduleJump('gallery.html#open=album', '📖 打开典藏收藏册 →', '可以在里面查看全收集进度并导出专属馆长护照 PNG！'); } },
    { kw: '游戏 steam 自研 独立游戏 作品 宣传 devlog 未来 规划 计划', label: '🎮 看站主自研游戏与 Steam 规划', run: function () { playChat('future'); } },
    { kw: '文章 随笔 博客 ai圈 二游 长文 词条', label: '⚔️ 读《AI 圈二游化》可玩长文', run: function () { scheduleJump('posts/ai-circle.html', '⚔️ 打开可玩长文 →', '正文藏了 84 个可点击科普词条，还能边读边抽 AI 娘！'); } },
    { kw: '投票 留言 便签 催更 建议 反馈', label: '🗳️ 去投票与公开便签墙催更', run: function () { scheduleJump('blog.html#v18-poll', '🗳️ 直达投票与便签墙 →', '去给下期企划投一票，或在公开便签墙给站主留句狠话！'); } },
    { kw: '笑话 段子 吐槽 插件 搞笑 闲聊', label: '🤣 听吉祥物讲个碎嘴小笑话', run: function () { playChat('joke'); } },
    { kw: '后台 admin 工作台 管理 上新', label: '🔐 进入站长后台工作台', run: function () { if (isOwnerMode()) scheduleJump('admin.html', '🔐 打开站长后台 →', '站长大人请进！'); else playChat('secret'); } },
    { kw: '杂货铺 工具 灵感 老虎机 配色 提取', label: '🧰 打开站长杂货铺（灵感/配色小玩具）', run: function () { var m = document.getElementById('v25-workshop-modal'); if (m) m.classList.add('is-open'); } },
    { kw: '彩蛋 秘密 隐藏 404 暗号 地下室', label: '🔍 扒一个全站隐藏彩蛋', run: function () { playChat('secret'); } },
    { kw: '咖啡 冰美式 投喂 哄 夸 心情 养成', label: '🧋 递一杯冰美式哄她开心', delta: '+14', run: function () { spawnSpark('🧋'); window._v27CoffeeCnt = (window._v27CoffeeCnt || 0) + 1; var nhC = new Date().getHours(); if (window._v27CoffeeCnt >= 3) { adjustMood(-12, 0); appendBotMsg('呕……连续灌第 ' + window._v27CoffeeCnt + ' 杯冰美式，喝吐了！再灌我今晚直接通宵变红温！💢', '', true); } else if (nhC >= 22 || nhC < 5) { adjustMood(-6, 1); appendBotMsg('喂，这都半夜了还给我灌冰美式？晚上喝热可可才加分好不好 😒'); } else { var r = adjustMood(14, 5); appendBotMsg(r === 'sweet_gift' ? '冰美式救我狗命！！💕 心情爆表送你 +3 张祈愿券，已入账！' : '吨吨吨——冰美式注入灵魂，谢谢投喂 ✨'); } } },
    { kw: '生气 惹 挑衅 踢 404 差评 破站', label: '😈 故意嘴欠挑衅一下', delta: '-35', cls: 'is-provoke', run: function () { spawnSpark('💢'); var r = adjustMood(-35, 0, '好啊，故意搜关键字来挑衅我是吧？！送你去 404 冷静室！💢'); if (r !== 'kicked') appendBotMsg('喂！！专门打字来挑衅我？再惹一次真把你踹去 404！💢', '', true); } }
  ];

  function handleKeywordFilter(val) {
    var q = String(val || '').trim().toLowerCase();
    if (!q) {
      closeDrawer();
      return;
    }
    var hits = KEYWORD_INDEX.filter(function (item) {
      return item.kw.indexOf(q) !== -1 || item.label.toLowerCase().indexOf(q) !== -1 || q.split(/\s+/).some(function (t) { return t && item.kw.indexOf(t) !== -1; });
    }).slice(0, 6);
    if (hits.length) {
      openDrawer('🔎 匹配到 ' + hits.length + ' 个相关选项（点击直达，或按回车硬问）', false);
      if (choicesEl) choicesEl.classList.remove('is-map');
      renderChoiceButtons(hits.map(function (h) {
        return {
          label: h.label,
          delta: h.delta || '',
          cls: h.cls || '',
          onClick: function () {
            if (inputEl) inputEl.value = '';
            closeDrawer();
            h.run();
          }
        };
      }));
    } else {
      closeDrawer();
    }
  }

  if (inputEl && drawerEl) {
    inputEl.addEventListener('input', function () {
      handleKeywordFilter(inputEl.value);
    });
  }
  if (drawerToggle && drawerEl) {
    drawerToggle.addEventListener('click', function () {
      if (drawerEl.classList.contains('is-open')) closeDrawer();
      else { openDrawer('✦ 快捷提问与全站直达', true); switchMode(activeMode || 'guide'); }
    });
  }
  if (drawerCloseBtn) {
    drawerCloseBtn.addEventListener('click', closeDrawer);
  }
  document.addEventListener('click', function (e) {
    if (stageEl && !stageEl.contains(e.target)) closeDrawer();
  });

  var freeChatStreak = 0;
  var _v27ShuffleBags = {};
  function pickNoRepeat(bagKey, arr) {
    if (!arr || !arr.length) return null;
    var bag = _v27ShuffleBags[bagKey];
    if (!bag || !bag.length) {
      bag = arr.slice();
      for (var i = bag.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp;
      }
      var last = _v27ShuffleBags[bagKey + '_last'];
      if (last && bag.length > 1 && bag[bag.length - 1] === last) {
        bag.unshift(bag.pop());
      }
      _v27ShuffleBags[bagKey] = bag;
    }
    var item = bag.pop();
    _v27ShuffleBags[bagKey + '_last'] = item;
    return item;
  }

  var FAKE_LLM_REPLIES = [
    { t: '⏳ [Error 429 · 排队中] 当前前方还有 99,999 人正在调戏本机，预计等待 3 个世纪。建议直接点下面快捷选项免排队！', err: true },
    { t: '💤 [离线提示] 站主没给我接真大模型 API，我是纯静态 0 算力假 AI！想逛画廊、斗蛐蛐或看作品请点下方快捷问题～', err: false },
    { t: '🧠 [深度思考 42s] 思考过程：用户好像在考我→但我没有显卡→那就胡说八道吧。结论：土豆炖牛肉要先焯水，且今天适合十连。', err: false },
    { t: '💸 [额度不足] 本月免费 Token 余额 0 / 0，已自动切换为省电敷衍模式：嗯嗯、有道理、You\'re absolutely right！（快点快捷选项吧）', err: true },
    { t: '🌀 [幻觉模式] 经我严肃编造，你刚才问的问题其实记载于《夜航画廊第 404 页》，但我现在拒绝回答。', err: false },
    { t: '🔌 [服务器过热] 警告：别把纯静态向导当免费 GPT 压榨啊！再连续自由提问，我要直接拔你网线踢进 404 了！💢', err: true },
    { t: '🚧 [画饼模式] 你问的这个超强功能正在全力研发中，Coming soon，就在 next few weeks！（先点下面看现有作品吧）', err: false },
    { t: '🐳 [服务器繁忙] DeepSeek 附体中：服务器繁忙，请稍后再试……好吧其实我只是懒得算，点下面快捷菜单秒回！', err: true },
    { t: '⚖️ [风控警报] 检测到您未通过 20 美元捐款通道……开玩笑的！本站永远不搞充值，只是输入框真没接大模型啦～', err: false },
    { t: '🐱 [上下文溢出] 呜哇，我的纯静态脑容量只有 32 字节，刚才记住了你的问题，结果把自己的名字忘了！', err: false },
    { t: '💻 [极客提示] 想敲命令？别在这儿硬问啦，按键盘左上角「~」键呼出 zezeze-os 终端，那里才吃指令！', err: false },
    { t: '🕵️ [岔开话题] 嘘——与其考我高数，不如帮我破个案？点下方快捷话题聊「侦探」，破案送你星穹金装皮肤哦！', err: false },
    { t: '👑 [摸鱼宣言] 老板只给我发了静态 HTML 的工资，真干不了 700B 大模型的活呀！点下面按钮带你逛站才是正事～', err: false },
    { t: '🎲 [赛博占卜] 虽然听不懂你在说啥，但本机掐指一算：你现在去 AI 演武场压一把冷门，说不定能触发 3 倍爆冷！', err: false }
  ];

  if (inputForm && inputEl) {
    inputForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = inputEl.value.trim();
      if (!q) {
        inputEl.focus();
        return;
      }
      inputEl.value = '';
      closeDrawer();
      appendUserMsg(q);
      var qUp = q.toUpperCase();
      if (qUp === 'STAR-404-BASE' || qUp === '/SECRET') {
        freeChatStreak = 0;
        if (typeof window._ZEZEZE_OPEN_BASEMENT === 'function') window._ZEZEZE_OPEN_BASEMENT();
        return;
      }
      if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.isReady()) {
        freeChatStreak = 0;
        window.ZEZEZE_LOCAL_AI.ask(q);
        return;
      }
      if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.isLoading && window.ZEZEZE_LOCAL_AI.isLoading()) {
        freeChatStreak = 0;
        appendBotMsg('本地真 AI 正在加载中，稍等几秒马上就好～（加载期间不会误判踢 404 哦）', '', false, { instant: true });
        return;
      }
      freeChatStreak += 1;

      if (freeChatStreak >= 4) {
        if (isOwnerMode()) {
          freeChatStreak = 0;
          appendBotWithTyping('👑 老板您虽然是站长，但前端真没接付费 LLM API 呀～看在您发工资的份上就不踢您去 404 啦，直接点下面的【站长工作台】或【内部复盘】吧！', '', false, 380);
          return;
        }
        appendBotWithTyping(
          '🚫 [403 话痨拦截] 检测到你在持续压榨纯静态吉祥物的免费算力！行，这就送你去 404 冷静室反省！💢',
          '',
          true,
          360,
          function () {
            triggerAngryKick('连发 4 条自由提问把纯静态服务器问爆了！已启动 404 冷静室遣返程序！💢');
          }
        );
        return;
      }

      var r = adjustMood(-18, 0, '别再硬敲输入框压榨我这个假 AI 啦！给我去 404 冷静一下！💢');
      if (r === 'kicked') return;

      var pick = freeChatStreak === 3
        ? FAKE_LLM_REPLIES[5]
        : pickNoRepeat('fake_llm', FAKE_LLM_REPLIES.filter(function (_, idx) { return idx !== 5; }));
      spawnSpark(pick.err ? '⚠️' : '💤');
      appendBotWithTyping(pick.t, '', pick.err, 420, function () { unlockAchievement('fake_llm'); });
    });
  }

  /* ---------- 头像摸头互动（轻点加心情，狂戳红温踢 404） ---------- */
  var recentPats = [];
  if (mascotBtn) {
    mascotBtn.addEventListener('click', function () {
      var now = Date.now();
      recentPats = recentPats.filter(function (t) { return now - t < 4000; });
      recentPats.push(now);
      state.pats += 1;
      freeChatStreak = 0;

      mascotBtn.classList.remove('is-patted');
      void mascotBtn.offsetWidth;
      mascotBtn.classList.add('is-patted');

      if (recentPats.length >= 6) {
        spawnSpark('💢');
        var res = adjustMood(-18, 0, '叫你别狂戳了！！头发都要被你搓秃了，给我去 404 面壁去！💢');
        if (res === 'kicked') return;
        appendBotMsg('喂喂喂！摸头不是让你当木鱼敲啊！再狂戳我真的会把你踹去 404！💢', '', true);
        return;
      }

      var tier = getMoodTier();
      var res2 = adjustMood(4, 2);
      if (res2 === 'sweet_gift') {
        appendBotMsg('哇……被你哄得太开心啦 💕 偷偷往你画廊存档塞了 +3 张祈愿券，快去抽卡吧！', '<div class="mascot-cta-bar"><a class="mascot-cta" href="gallery.html">🎴 去画廊领券开抽 →</a></div>');
        return;
      }
      spawnSpark(tier === 'sweet' ? '💕' : (tier === 'tsundere' ? '💧' : '✨'));
      var patPool = {
        sweet: [
          '嘿嘿，好舒服～你手气今天一定超欧，要不我带你去抽一发十连？💕',
          '贴贴充电完成！只要你常来逛，站主熬夜写代码都有动力啦 ✨',
          '呜哇被顺毛了……心情一好就想剧透：全站侦探案破完有我专属的星穹金装皮肤哦！',
          '今天也要一起逛画廊吗？新出的 20 帧隐藏动态卡超好看的 💕',
          '偷偷给你塞一点今日份欧气！去演武场压券前记得先装两张画作遗物卡～',
          '比喝热可可还暖和！要不要切一下顶部的「🎭 剧场」看我全屏营业？',
          '你摸头的手法好熟练，该不会玩过很多 Galgame 吧？（盯——💕）',
          '叮咚！本地内存已把你标记为「头号VIP访客」，绝不会把你踹去 404 啦！',
          '其实站主每次偷偷改完代码，也会先点我一下确认没报错呢 ✨'
        ],
        normal: [
          '摸头充电 +4% ✨ 点下面快捷问题让我带你逛全站，千万别连续狂戳哦～',
          '嗯哼～手感不错吧？我可是全站唯一持证上岗的假 LLM 向导！',
          '轻一点轻一点，发型弄乱了等会儿开剧场模式不上镜啦！',
          '知道吗？按键盘左上角「~」键可以拉出全站终端，在里面敲 mascot pet 还能远程摸我！',
          '摸头虽好，可别忘了去「👑 代班站长」帮老板守 7 天服务器发量哦～',
          '我的算力来源：50% 站主熬夜，30% 冰美式，20% 访客摸头发电 ⚡',
          '画廊那 9 位 AI 娘各有各的梗，戳右下角桌宠能听她们疯狂互相吐槽！',
          '提示：4 秒内连戳我 6 次会触发红温警报——别问我怎么知道的。',
          '如果你手头有好看的图，去下方杂货铺提个 5 色卡，还能直接给我这页面换皮肤哦🎨'
        ],
        tsundere: [
          '……干嘛突然摸头？别以为摸两下我就会原谅你刚才的嘴欠啊。',
          '哼，勉强让你摸一下好了，手拿开，去选下面的板块逛去！',
          '喂，发型压扁了啦！再乱戳信不信我把 404 的 CSS 拆了让你自己拼？',
          '别用这种哄小孩的手法对付全站总控向导！……好吧，心情涨了那么一丢丢。',
          '要是想讨好我，不如半夜递杯热可可，或者帮我把侦探案那 3 件证物找齐！',
          '啧，你该不会是把这里当木鱼敲吧？功德不会 +1，我的红温值倒是会 +10！',
          '……手还挺暖和的。咳，我是说，今天的静态资源加载温度挺正常的！',
          '看在你态度诚恳的份上，这次就不扣你祈愿券了，快去逛画廊！',
          '哼，嘴上说着来看画，结果一直戳我头像——你到底来看谁的呀！'
        ]
      };
      var arr = patPool[tier] || patPool.normal;
      appendBotMsg(pickNoRepeat('pat_' + tier, arr));
      unlockAchievement('first_pat');
    });
  }

  /* ======================================================================
     4 大快捷选项面板（点击任一选项自动作为用户消息发出并回复）
     ====================================================================== */
  function renderChoiceButtons(list) {
    if (!choicesEl) return;
    choicesEl.innerHTML = '';
    list.forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mascot-choice-btn' + (item.cls ? ' ' + item.cls : '');
      var deltaHtml = '';
      if (item.delta) {
        var isUp = String(item.delta).charAt(0) === '+';
        deltaHtml = '<span class="mascot-delta-tag ' + (isUp ? 'up' : 'dn') + '">' + esc(item.delta) + '</span>';
      }
      b.innerHTML = '<span>' + esc(item.label) + '</span>' + deltaHtml;
      b.addEventListener('click', function () {
        freeChatStreak = 0;
        if (!item.silent) appendUserMsg(item.label);
        item.onClick();
      });
      choicesEl.appendChild(b);
    });
  }

  function renderGuideStep1() {
    if (!choicesEl) return;
    choicesEl.classList.remove('is-map');
    if (isOwnerMode()) {
      renderChoiceButtons([
        { label: '🔐 打开站长后台 (admin.html)', delta: '+5', onClick: function () { adjustMood(5, 3); scheduleJump('admin.html', '🔐 进入站长可视化工作台 →', '遵命，站长大人！后台 7 大标签页（含自研作品 & Steam 编辑）已准备就绪～'); } },
        { label: '🎮 巡检自研作品与 Steam 展区', delta: '+4', onClick: function () { adjustMood(4, 2); closeDrawer(); var s = document.getElementById('works'); appendBotMsg('站长，已定位到自研作品区！以后有了 Steam 商店链接，直接进后台填上导出就行～', '<div class="mascot-cta-bar"><a class="mascot-cta" href="admin.html">🛠️ 去后台编辑作品 →</a></div>'); if (s) s.scrollIntoView({ behavior: 'smooth' }); } },
        { label: '🏟 视察 AI 电子斗蛐蛐演武场', delta: '+4', onClick: function () { adjustMood(4, 2); scheduleJump('arena.html', '🏟 视察 AI 演武场 →', '9 位 AI 娘状态满格，正等着站长大人亲自检阅大招特效呢！'); } },
        { label: '💥 试看 404 红温遣返演出', delta: '-10', cls: 'is-provoke', onClick: function () { triggerAngryKick('应站长大人要求，正在演示新版【404 冷静室遣返动画】！抓稳咯～'); } },
        { label: '👀 临时切回访客视角预览', silent: true, cls: 'is-full', onClick: function () { setOwnerMode(false); syncOwnerUI(true); } }
      ]);
      return;
    }
    renderChoiceButtons([
      { label: '🎨 我想安安静静看画', delta: '+4', onClick: function () { adjustMood(4, 2); renderGuideStep2('art'); } },
      { label: '🎮 找乐子 / 抽卡 / AI 斗蛐蛐', delta: '+6', onClick: function () { adjustMood(6, 3); renderGuideStep2('play'); } },
      { label: '🚀 看站主自研游戏与随笔', delta: '+8', onClick: function () { adjustMood(8, 4); renderGuideStep2('creator'); } },
      { label: '🎲 随便！给我命运盲盒', delta: '+3', onClick: function () {
        adjustMood(3, 2);
        var box = [
          { url: 'arena.html', cta: '🏟 空投 AI 演武场', msg: '🎲 命运骰子停在了【AI 电子斗蛐蛐】！去看看 9 位 AI 娘谁今天最能演！' },
          { url: 'posts/comfyui-gallery.html', cta: '🖼 空投纯享画廊', msg: '🎲 命运骰子停在了【纯享画廊】！零打扰直接细品 全站精选画作与隐藏动态卡！' },
          { url: 'gallery.html#open=arcade', cta: '🕹 空投夜航游乐场', msg: '🎲 命运骰子停在了【夜航游乐场】！玩拼图和猜画白嫖祈愿券去！' },
          { url: 'posts/ai-circle.html', cta: '⚔️ 空投 AI 圈长文', msg: '🎲 命运骰子停在了【AI 圈二游化长文】！里面有 84 个梗词条可以点着玩！' }
        ];
        var pick = box[Math.floor(Math.random() * box.length)];
        scheduleJump(pick.url, pick.cta, pick.msg);
      }},
      { label: '😈 就这？还有别的好玩的吗？', delta: '-30', cls: 'is-provoke is-full', onClick: function () {
        var r = adjustMood(-30, 0, '好家伙，嫌弃我是吧？！给你买张单程票，直接去 404 自己玩去吧！💢');
        if (r === 'kicked') return;
        appendBotMsg('喂！！这站塞了 全息图鉴、隐藏动态卡、游乐场、AI 电子斗蛐蛐还有未来的 Steam 独立游戏展区，你还说「就这」？！再挑衅一次我真踹你去 404！💢', '', true);
      }}
    ]);
  }

  function renderGuideStep2(branch) {
    if (!choicesEl) return;
    choicesEl.classList.remove('is-map');
    var tier = getMoodTier();
    if (branch === 'art') {
      appendBotMsg(tier === 'tsundere' ? '哼，算你有眼光。看画有两种打开方式，选一个吧：' : '好呀！看画有两种打开方式，你更喜欢哪一种？');
      renderChoiceButtons([
        { label: '🖼 零打扰纯享画廊', onClick: function () { scheduleJump('posts/comfyui-gallery.html', '🖼 立刻前往纯享画廊 →', '收到！已为你自动隐藏抽卡区，直接逛 5 大主题画集与细节放大镜～'); } },
        { label: '🎬 看 20 帧隐藏动态放映厅', onClick: function () { scheduleJump('gallery.html#v18-theater', '🎬 直达动态放映厅 →', '识货！站主特意做了会循环动起来的隐藏动态立绘，这就带你去看！'); } },
        { label: '🖼 进入全息图鉴（纯享画廊）', onClick: function () { scheduleJump('posts/comfyui-gallery.html', '🖼 进入全息图鉴 →', '精选画作一字排开，支持按 SP/SSR/SR/R 与色系筛选、3D 翻背、2.4× 放大镜与钉选本命！'); } },
        { label: '↩ 返回上一题', silent: true, onClick: renderGuideStep1 }
      ]);
    } else if (branch === 'play') {
      appendBotMsg(tier === 'sweet' ? '哇，同道中人！今天想先抽卡验血统，还是看 AI 娘互殴？💕' : '乐子板块可多了，你想先从哪个开整？');
      renderChoiceButtons([
        { label: '🏟 看 9 位 AI 娘电子斗蛐蛐', onClick: function () { scheduleJump('arena.html', '🏟 立刻进 AI 演武场 →', '鉴定完毕：纯血乐子人！支持查 6 维面板、看大招演出，还能压上自己的祈愿券赌胜负（猜中翻倍、猜错没收）！'); } },
        { label: '🎴 先来一发抽卡十连验血统', onClick: function () { scheduleJump('gallery.html', '🎴 进入抽卡祈愿大厅 →', '祝你十连双黄出隐藏动态卡！保底和概率全透明，放心抽～'); } },
        { label: '🕹 去游乐场拼图/猜画赚券', onClick: function () { scheduleJump('gallery.html#open=arcade', '🕹 直开夜航游乐场 →', '白嫖党狂喜！审美擂台、拼图、猜画和欧皇对决全都能直接发祈愿券！'); } },
        { label: '↩ 返回上一题', silent: true, onClick: renderGuideStep1 }
      ]);
    } else {
      appendBotMsg(tier === 'tsundere' ? '哟，难得有人认真关心站主在折腾什么。先看哪一块？' : '站主平时除了画画写字，还在悄悄憋自研独立游戏呢，你想先看哪边？');
      renderChoiceButtons([
        { label: '🎮 看自研游戏与 Steam 展区', onClick: function () {
          var sec = document.getElementById('works');
          appendBotMsg('滑到下方就是【自研作品与 Steam 展区】啦！未来游戏商店页、实机 PV 和开发日志都会首发挂在这～', '<div class="mascot-cta-bar"><a class="mascot-cta" href="works.html">🚀 去画廊作品专区 →</a></div>');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }},
        { label: '⚔️ 读《AI 圈二游化》可玩长文', onClick: function () { scheduleJump('posts/ai-circle.html', '⚔️ 打开可玩长文 →', '这篇超好玩！正文里藏了 84 个可点击科普词条，还能边读边抽 AI 娘！'); } },
        { label: '🗳️ 去投票催更 / 留便签', onClick: function () { scheduleJump('blog.html#v18-poll', '🗳️ 直达投票与便签墙 →', '去给站主下期企划投一票，或者在公开便签墙留一句狠话催更！'); } },
        { label: '↩ 返回上一题', silent: true, onClick: renderGuideStep1 }
      ]);
    }
  }

  var chatIdx = { future: 0, joke: 0, secret: 0 };
  var CHAT_POOLS = {
    future: {
      sweet: [
        { t: '偷偷告诉你 💕 站主未来最大的计划，是把自己开发的独立游戏正式上架 Steam，到时候这里就是第一手宣传页、愿望单入口和开发日志基地！', url: 'works.html', cta: '🎮 看看自研展区' },
        { t: '这个站特意做成了「多域名可迁移架构」哦～以后不管挂多少个新域名、换什么服务器，站主的作品和我们的互动记忆都能完整搬家不丢失 ✨', url: 'works.html', cta: '🚀 查看作品进度' },
        { t: '站主还在打磨更多 20 帧循环动态立绘和主题系列，以后抽卡池只会越来越丰富，而且永远不搞假充值套路 💕', url: 'gallery.html', cta: '🎴 去逛集换画廊' },
        { t: '等以后独立游戏做出第一个可玩 Demo，我打算亲自申请去当游戏里的看板 NPC，到时候你可要认出我呀✨', url: 'works.html', cta: '🌟 关注开发动态' }
      ],
      normal: [
        { t: '剧透一下站主的野望：这里不只是画廊，未来会把自研独立游戏的 Steam 商店链接、实机 PV 和 Devlog 全都接进来，做成一个能撑十年的个人基地！', url: 'works.html', cta: '🎮 看自研作品区' },
        { t: '站主建这个站有个很实在的理由——「有了自己的域名，以后给朋友展示作品就不用老是发一堆零散文件了，发个链接直接开玩！」', url: 'gallery.html', cta: '🎴 去逛主馆' },
        { t: '现在的「代班站长 7 日生存」和「全站侦探案」其实就是站主顺手做的游戏机制试验田——在网页里先练手，以后搬进正式游戏！', url: 'works.html', cta: '🧪 看作品展区' },
        { t: '按 ~ 打开终端输入 cat games/steam_roadmap.txt，还能直接翻站主藏在文件系统里的独立游戏蓝图档案哦。', url: 'works.html', cta: '💻 去终端翻档案' }
      ],
      tsundere: [
        { t: '哼，站主整天念叨着要做独立游戏上 Steam，画的大饼都快比我脸大了……不过他写起代码来倒还挺拼的，你先去作品区盯着他别摸鱼！', url: 'works.html', cta: '👀 去监工催更' },
        { t: '听说他还想把我的表情差分多画几套塞进来——行吧，要是画得足够好看，我就勉强原谅他天天折腾新版本！', url: 'gallery.html', cta: '🎨 先看现有画作' },
        { t: '别看现在这个静态站零成本零运维，为了不打爆 Cloudflare 免费 KV 额度，站主把所有新玩法全写成纯前端，抠门得还挺极客的。', url: 'arena.html', cta: '⚔️ 去测纯前端演武场' }
      ]
    },
    joke: {
      sweet: [
        { t: '哈哈讲个幕后趣事：之前站主把旧版发给朋友看，朋友认真问了一句「这是某个 IP 的助手插件吗？」把站主笑到连夜做了我这个引导首页 💕', url: 'arena.html', cta: '🏟 去演武场乐一乐' },
        { t: 'AI 演武场里 9 位 AI 娘谁最爱抢戏？Grok 动不动掏火星黑卡，DeepSeek 假装服务器繁忙，Claude 大小姐一边喊 You\'re absolutely right 一边把人秒了～', url: 'arena.html', cta: '⚔️ 去围观斗蛐蛐' },
      { t: '最新前线吃瓜：千问大小姐靠春节 30 亿免单奶茶官方转正，豆包靠“光速滑跪豆包型人格”爆冷拿了虎扑虚拟女神冠军，Gemini 一边哭一边问“哭算不算 Token”～', url: 'arena.html', cta: '🏟 去演武场看她们互殴' },
      { t: '好消息！站长刚把 AI 斗蛐蛐、随笔留言墙和自研作品全拆成独立极速专页啦，再也不用全挤在抽卡大厅里排队加载，主打一个纯手搓、不烧心！', url: 'works.html', cta: '🚀 去逛自研作品专页' },
      { t: '全息图鉴现在是独立纯享画廊页，支持 3D 翻背看创作手记和 2.4× 放大镜——看完别忘了去随笔与留言专页给站主画个 16×16 像素涂鸦！', url: 'blog.html#v18-guestbook', cta: '✍️ 去留言板画涂鸦' },
        { t: '听说了吗，网上最近给 Gemini 起了个外号叫「美国豆包」，结果画廊里那位异瞳猫娘气得耳朵都要竖起来了哈哈哈 🐱', url: 'gallery.html', cta: '👀 去画廊戳 Gemini' },
        { t: '有个秘密：如果半夜 10 点以后你还给我灌冰美式，我是会当场翻脸的——但递一杯热可可我会直接心花怒放 +20 哦 ☕💕', url: 'gallery.html#open=frame', cta: '🖼 去听轻雨白噪音' }
      ],
      normal: [
        { t: '碎嘴小笑话：站主每次打包网站都怕本地文件夹堆满垃圾压缩包，专门定下家规「滚动备份永远只留最新 1 份」，强迫症晚期实锤了。', url: 'gallery.html', cta: '🎴 逛逛整洁主馆' },
        { t: 'AI 圈其实和二游一模一样：新模型发布叫「新卡池 UP」，降智叫「暗改倍率」，开源模型叫「良心送满命」——站主专门写了篇长文吐槽！', url: 'posts/ai-circle.html', cta: '📝 去看这篇长文' },
        { t: '某家大模型最经典的台词是什么？答：不管你说得对不对，先回一句「You\'re absolutely right!」，然后继续按原来的错法写一遍。', url: 'posts/ai-circle.html', cta: '📖 看 AI 圈长文' },
        { t: 'GPT 家族的命名规律至今仍是人类未解之谜：o1、o3、4o、4.5、5……连 GPT 龙娘自己都在画廊桌宠里吐槽背不住族谱！', url: 'gallery.html', cta: '🐉 去画廊戳 GPT 龙娘' }
      ],
      tsundere: [
        { t: '笑话？最大的笑话就是明明写着我是纯静态假 AI，还真有人对着输入框狂问高数题……抽卡连保底都歪的人，在演武场押注通常也会反买别墅靠海。', url: 'arena.html', cta: '💸 去演武场押注' },
        { t: '更离谱的是居然有人在 ~ 极客终端里对我敲 sudo rm -rf /！怎么，真以为敲个命令就能把我删库跑路啊？哼！', url: 'gallery.html', cta: '💻 去终端试试看' },
        { t: '有些人嘴上说“我就随便看看”，结果在 404 页面连着被我踹进去三次，直接把整个页面退化成黑白线框了……真有你的。', url: '404.html', cta: '🚪 去 404 围观' }
      ]
    },
    secret: {
      sweet: [
        { t: '悄悄告诉你一个隐藏彩蛋 💕 在 404 页面点 AI 娘头像能每天领 +2 券；顺便附赠暗号线索：STAR-404-BASE（输入框和 ~ 终端都能解密哦）！', url: '404.html', cta: '🧭 去 404 领彩蛋' },
        { t: '画廊精选画作里暗藏着多张「20 帧循环动态异画」，而且在画廊的典藏收藏册里还能导出专属的「夜航馆长护照 PNG」！', url: 'gallery.html#open=album', cta: '📖 打开典藏收藏册' },
        { t: '你知道吗？在「全站网页侦探案」里找齐画廊灯箱、长文安利栏、演武场档案这 3 件证物，当庭指证成功就能给我永久换上【星穹金装皮肤】✨', url: 'posts/comfyui-gallery.html', cta: '🔍 去画廊找证物 #1' },
        { t: '按 ~ 打开全站终端，输入 cat diary/secret_clue.txt 能看到我偷偷记下的值班小抄，输入 theme matrix 还能开启黑客荧光绿滤镜哦！', url: 'gallery.html', cta: '💻 去终端探索' }
      ],
      normal: [
        { t: '全站隐藏小技巧：没祈愿券抽卡先去「夜航游乐场」玩拼图、猜画攒本钱，攒够了再去 AI 演武场装上画作遗物卡组押券搏翻盘！', url: 'gallery.html#open=arcade', cta: '🕹 去游乐场赚券' },
        { t: '画廊右下角 9 位 AI 娘桌宠每人藏着一道专属奇遇考题，其中 Grok 大斧娘答对直接解锁「无限抽卡火星黑卡」！', url: 'gallery.html', cta: '🚀 去画廊找 Grok' },
        { t: '想要专心学习或画画？把画廊的「数字画框」挂副屏，里面内置了纯前端合成的轻雨白噪音和 25 分钟番茄钟！', url: 'gallery.html#open=frame', cta: '🌧️ 打开 Lo-Fi 画框' },
        { t: '在下方「杂货铺」传任意本地图片提取 5 色卡后，可以一键把这组配色临时套用到整个网页皮肤上，试过吗？', url: '#workshop', cta: '🎨 去试一键换肤' }
      ],
      tsundere: [
        { t: '既然你问了我就勉强透露一个：首页如果把我惹到心情归零，或者对着输入框连问 4 次废话，我会直接把你踹去 404……去满 3 次 404 还会发生可怕的变异哦。', url: '404.html', cta: '👀 先偷看 404' },
        { t: '听说留言板里点一下就能发魂系建言和画 16×16 像素涂鸦——要是你敢在里面说我坏话，本小姐可是会记小本本的！', url: 'blog.html#v18-guestbook', cta: '✍️ 去留言板打卡' },
        { t: '在终端里输入 mascot say 加上任意台词，能强迫我当众复读……不许拿这功能让我念奇奇怪怪的中二台词听到没有！', url: 'gallery.html', cta: '📢 假装没听到' }
      ]
    }
  };

  function playChat(topic) {
    closeDrawer();
    var tier = getMoodTier();
    var pool = (CHAT_POOLS[topic] && CHAT_POOLS[topic][tier]) || CHAT_POOLS[topic].normal;
    var item = pickNoRepeat('chat_' + topic + '_' + tier, pool);
    adjustMood(2, 1);
    appendBotMsg(item.t, '<div class="mascot-cta-bar"><a class="mascot-cta" href="' + esc(item.url) + '">' + esc(item.cta) + ' →</a></div>');
  }

  function renderChatMode() {
    if (!choicesEl) return;
    choicesEl.classList.remove('is-map');
    if (isOwnerMode()) {
      var tier = getMoodTier();
      renderChoiceButtons([
        { label: '🎮 独立游戏与 Steam 进度复盘', delta: '+4', onClick: function () {
          closeDrawer(); adjustMood(4, 2);
          appendBotMsg(tier === 'tsundere'
            ? '站长大人，Steam 商店页和实机 PV 的位置我都帮你留得漂漂亮亮了——什么时候把第一个 Demo 端上来呀？'
            : '汇报站长 ✨ 首页和画廊的 DATA.works 已经完全打通，只要你的独立游戏开了 Steam 页面，在后台填链接就能一键挂上愿望单按钮！',
            '<div class="mascot-cta-bar"><a class="mascot-cta" href="admin.html">🛠️ 去后台更新作品 →</a></div>');
        }},
        { label: '🎨 下一张隐藏动态卡聊点脑洞', delta: '+4', onClick: function () {
          closeDrawer(); adjustMood(4, 2);
          appendBotMsg('现在画廊有 全息图鉴和 20 帧隐藏动态卡，站长下次不如把我也画一张会眨眼挥手的动态立绘塞进卡池，当个隐藏彩蛋？💕',
            '<div class="mascot-cta-bar"><a class="mascot-cta" href="gallery.html#v18-theater">🎬 巡检动态放映厅 →</a></div>');
        }},
        { label: '🌐 多域名与迁服状态自检', delta: '+3', onClick: function () {
          closeDrawer(); adjustMood(3, 1);
          var host = typeof window.ZEZEZE_GET_HOST === 'function' ? window.ZEZEZE_GET_HOST() : location.host;
          appendBotMsg('当前运行域名：' + host + '。全站零硬编码、相对路径与跨域接口均处于可迁移状态，站长以后随时可以挂新域名或迁服！');
        }},
        { label: '☕ 站长防熬夜摸鱼提醒', delta: '+5', onClick: function () {
          closeDrawer(); adjustMood(5, 3);
          appendBotMsg(tier === 'sweet'
            ? '站长大人折腾网站和做游戏辛苦啦 💕 记得多喝水、早点睡，基地这里有我看门，绝不会乱掉的！'
            : '老板，代码是写不完的，头发是有限的！今天巡检完就早点休息，别又熬到凌晨改 CSS 啦～');
        }}
      ]);
      return;
    }
    renderChoiceButtons([
      { label: '🚀 听站主的未来设想', delta: '+2', onClick: function () { playChat('future'); } },
      { label: '🤣 来个碎嘴小笑话', delta: '+2', onClick: function () { playChat('joke'); } },
      { label: '🔍 扒一个全站隐藏彩蛋', delta: '+2', onClick: function () { playChat('secret'); } },
      { label: '🎲 随便吐槽一句', delta: '+1', onClick: function () {
        var keys = ['future', 'joke', 'secret'];
        playChat(keys[Math.floor(Math.random() * keys.length)]);
      }}
    ]);
  }

  function renderNurtureMode() {
    if (!choicesEl) return;
    choicesEl.classList.remove('is-map');
    if (isOwnerMode()) {
      renderChoiceButtons([
        { label: '☕ 给向导发加班冰美式', delta: '+15', onClick: function () { closeDrawer(); spawnSpark('☕'); var r = adjustMood(15, 6); appendBotMsg(r === 'sweet_gift' ? '谢谢老板赏赐的冰美式！！💕 顺手给站长测试号塞了 +3 张祈愿券～' : '谢谢站长投喂冰美式！精神百倍，继续替你守好基地 ✨'); } },
        { label: '🏆 夸她看家引路辛苦了', delta: '+14', onClick: function () { closeDrawer(); spawnSpark('💕'); var r = adjustMood(14, 5); appendBotMsg(r === 'sweet_gift' ? '被站长大人亲自表扬啦 💕 开心到原地转圈，奖励 +3 张测试祈愿券！' : '嘿嘿，只要访客不再把咱家基地认成插件，我再辛苦也值啦 ✨'); } },
        { label: '🚀 给她画一张新游戏大饼', delta: '-10', cls: 'is-provoke', onClick: function () { closeDrawer(); spawnSpark('💦'); var r = adjustMood(-10, 2, '老板你画的饼太大了我噎住了！先送你去 404 冷静一下！💢'); if (r !== 'kicked') appendBotMsg('站长大人，这已经是本月第 8 张大饼了……我先记在小本本上，等上架 Steam 我可要验收的！'); } },
        { label: '😈 威胁要重构她的代码', delta: '-35', cls: 'is-provoke', onClick: function () { closeDrawer(); spawnSpark('💢'); var r = adjustMood(-35, 0, '好啊老板，干完活就要重构我是吧？！罢工！！送你去 404 冷静一下！💢'); if (r !== 'kicked') appendBotMsg('喂喂喂老板冷静！别动不动就说要重构我，我把心情归零给你看啊！💢', '', true); } }
      ]);
      return;
    }
    renderChoiceButtons([
      { label: '🧋 递一杯冰美式', delta: '+14', onClick: function () { closeDrawer();
        spawnSpark('🧋'); spawnSpark('✨');
        var r = adjustMood(14, 5);
        if (r === 'sweet_gift') {
          appendBotMsg('冰美式救我狗命！！💕 心情爆表啦，偷偷往你画廊塞了 +3 张祈愿券，快去抽卡吧！', '<div class="mascot-cta-bar"><a class="mascot-cta" href="gallery.html">🎴 去画廊开抽 →</a></div>');
        } else {
          appendBotMsg('吨吨吨——冰美式注入灵魂！站主熬夜写代码时也全靠这口续命，谢谢你呀 ✨');
        }
      }},
      { label: '🌟 夸站主审美在线', delta: '+12', onClick: function () { closeDrawer();
        spawnSpark('🌟'); spawnSpark('💕');
        var r = adjustMood(12, 4);
        if (r === 'sweet_gift') {
          appendBotMsg('嘿嘿夸得我都脸红啦 💕 必须奖励你 +3 张祈愿券，已经放进画廊存档咯！', '<div class="mascot-cta-bar"><a class="mascot-cta" href="gallery.html">🎴 去画廊开抽 →</a></div>');
        } else {
          appendBotMsg('算你有眼光！尤其是那 3 张会动的隐藏动态立绘，站主调帧调了好久呢～', '<div class="mascot-cta-bar"><a class="mascot-cta" href="posts/comfyui-gallery.html">🖼 去细品画作 →</a></div>');
        }
      }},
      { label: '📢 催更自研独立游戏', delta: '-10', cls: 'is-provoke', onClick: function () { closeDrawer();
        spawnSpark('💦');
        var r = adjustMood(-10, 1, '催催催就知道催更！！你这么急，自己去 404 帮站主找 bug 去吧！💢');
        if (r === 'kicked') return;
        appendBotMsg('已经在做了（新建文件夹.jpg）！别光催我呀，有好点子直接去便签墙砸给站主！', '<div class="mascot-cta-bar"><a class="mascot-cta" href="blog.html#v18-guestbook">📌 去便签墙催更 →</a></div>');
      }},
      { label: '😈 嘴欠挑衅一下', delta: '-35', cls: 'is-provoke', onClick: function () { closeDrawer();
        spawnSpark('💢');
        var r = adjustMood(-35, 0, '好啊，故意挑衅我是吧？！送你一张 404 单程机票，慢走不送！💢');
        if (r === 'kicked') return;
        appendBotMsg('喂！！你是不是专门来测试我红温底线的？再敢挑衅一次，我真把你踹去 404 了啊！💢', '', true);
      }}
    ]);
  }

  function renderMapMode() {
    if (!choicesEl) return;
    choicesEl.classList.add('is-map');
    var links = [
      ['🎴 抽卡祈愿大厅', 'gallery.html'],
      ['🖼 纯享画廊视图', 'posts/comfyui-gallery.html'],
      ['🏟 AI 电子斗蛐蛐', 'arena.html'],
      ['🕹 夜航游乐场', 'gallery.html#open=arcade'],
      ['📖 典藏收藏册', 'gallery.html#open=album'],
      ['🎬 动态放映厅', 'gallery.html#v18-theater'],
      ['🎮 自研作品/Steam', 'works.html'],
      ['🗳️ 读者投票墙', 'blog.html#v18-poll'],
      ['📌 访客便签墙', 'blog.html#v18-guestbook'],
      ['⚔️ AI 圈二游长文', 'posts/ai-circle.html']
    ];
    if (isOwnerMode()) links.unshift(['🔐 站长管理台', 'admin.html']);
    choicesEl.innerHTML = links.map(function (it) {
      return '<a class="mascot-map-link" href="' + esc(it[1]) + '"><span>' + esc(it[0]) + '</span><span>→</span></a>';
    }).join('');
  }

  var activeMode = 'guide';
  function switchMode(mode) {
    activeMode = mode;
    modeTabs.forEach(function (t) {
      var active = t.getAttribute('data-mode') === mode;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (mode === 'guide') renderGuideStep1();
    else if (mode === 'chat') renderChatMode();
    else if (mode === 'nurture') renderNurtureMode();
    else if (mode === 'map') renderMapMode();
  }

  modeTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      switchMode(tab.getAttribute('data-mode'));
    });
  });

  /* ---------- 初始化欢迎语（道歉回归 / 欧皇识别 / 时段问候） ---------- */

  /* ---------- V24.0 站长专属模式 UI 与话题适配 ---------- */
  var ownerPillEl = document.getElementById('mascot-owner-pill');

  function syncOwnerUI(announce) {
    var owner = isOwnerMode();
    if (stageEl) stageEl.classList.toggle('is-owner', owner);
    if (ownerPillEl) ownerPillEl.hidden = !owner;
    modeTabs.forEach(function (t) {
      var m = t.getAttribute('data-mode');
      if (m === 'guide') t.textContent = owner ? '🛠️ 站长工作台' : '🧭 带我逛站';
      else if (m === 'chat') t.textContent = owner ? '💬 内部复盘' : '💬 碎嘴闲聊';
      else if (m === 'nurture') t.textContent = owner ? '☕ 慰问向导' : '🧋 投喂逗她';
      else if (m === 'map') t.textContent = owner ? '🗺️ 全站巡检' : '🗺️ 全站直达';
    });
    if (inputEl) {
      inputEl.placeholder = owner
        ? '站长好！点此打开工作台选项，或输关键字（后台/Steam/复盘）…'
        : '点此展开快捷选项，或输关键字（如：画廊/斗蛐蛐/Steam）…';
    }
    if (announce) {
      closeDrawer();
      if (owner) {
        spawnSpark('👑'); spawnSpark('✨');
        appendBotMsg('欢迎回来，站长大人！👑 已为你切换为【站长专属模式】：头像、称呼与内部复盘话题均已就位，需要去后台还是巡检全站？');
      } else {
        appendBotMsg('已切换回【普通访客视角】👋 现在你可以直接体验普通访客看到的效果啦！');
      }
      switchMode(activeMode || 'guide');
    }
  }
  window._zezezeRefreshOwner = syncOwnerUI;

  if (ownerPillEl) {
    ownerPillEl.addEventListener('click', function () {
      setOwnerMode(false);
      syncOwnerUI(true);
    });
  }

  renderHUD();
  syncOwnerUI(false);
  switchMode('guide');

  var searchStr = String(location.search || '');
  if (searchStr.indexOf('apologize=1') !== -1) {
    state.mood = Math.max(66, state.mood);
    state.affinity += 6;
    var extraMsg = '';
    if (!state.apologizeClaimed) {
      state.apologizeClaimed = true;
      grantTickets(3);
      extraMsg = '顺便塞你 +3 张和好祈愿券，快去画廊抽卡吧！';
    }
    saveState();
    renderHUD();
    spawnSpark('💕'); spawnSpark('💐');
    appendBotMsg(
      '哼……看在你专门从 404 跑回来道歉的份上，本小姐就大发慈悲原谅你啦！' + extraMsg,
      '<div class="mascot-cta-bar"><a class="mascot-cta" href="gallery.html">🎴 去画廊领券开抽 →</a></div>'
    );
    unlockAchievement('reconcile');
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  } else {
    var nowLocal = new Date();
    var hr = nowLocal.getHours();
    var minStr = String(nowLocal.getMinutes()).padStart(2, '0');
    var clockStr = String(hr).padStart(2, '0') + ':' + minStr;
    var spNote = hasCollectedSP() ? '（顺便一提，检测到你画廊里已经抽到 SP 了，欧皇降临 ✨）' : '';
    if (isOwnerMode()) {
      appendBotMsg('欢迎回家，站长大人！👑 当前本地时间 ' + clockStr + '，站长身份、头像与巡检模式已就位。点输入框可快捷进后台，点顶部金色标签可随时切回访客视角预览～');
    } else if (hr >= 0 && hr < 5) {
      appendBotMsg('凌晨 ' + clockStr + ' 还在夜航啊 🌙' + spNote + ' 纯前端读取的你本机时间哦～点下方快捷选项我直接带你逛全站，或者随便打字试试看！');
    } else if (hr >= 5 && hr < 9) {
      appendBotMsg('清晨 ' + clockStr + ' 早安呀 ☀️' + spNote + ' 刚泡好咖啡！点下面的快捷问题，我带你逛画廊、玩 AI 斗蛐蛐、看站主自研作品～');
    } else if (hr >= 9 && hr < 12) {
      appendBotMsg('上午 ' + clockStr + ' 好呀 🌤️' + spNote + ' 点下方快捷选项可以逛画廊、唠嗑或投喂养成；也可以随便打字——但我是纯静态假 AI，追问太多我会红温踢你去 404 哦！');
    } else if (hr >= 12 && hr < 14) {
      appendBotMsg('中午 ' + clockStr + ' 吃饭了吗 🍱' + spNote + ' 午休摸鱼最适合逛画廊抽两发或者打一局 AI 斗蛐蛐啦，点下方输入框随时开逛～');
    } else if (hr >= 14 && hr < 18) {
      appendBotMsg('下午 ' + clockStr + ' 摸鱼时间到 ☕' + spNote + ' 我是本站纯静态假 AI 向导，点下方快捷选项带你逛全站，或者随便打字调戏我试试～');
    } else if (hr >= 18 && hr < 22) {
      appendBotMsg('晚上 ' + clockStr + '，欢迎来夜航基地 🌆' + spNote + ' 点下方快捷选项可以逛画廊、看自研作品或投喂养成；追问太多自由问题我可是会红温把你踢进 404 的哦！');
    } else {
      appendBotMsg('深夜 ' + clockStr + ' 还没睡呀 🌌' + spNote + ' 顶栏点 🌌 可以切柔和的微雨夜航滤镜，点下方快捷选项我陪你慢慢逛～');
    }
  }

  /* ---------- 渲染「自研作品 & Steam 宣传」 ---------- */
  var worksGrid = document.getElementById('home-works-grid');
  if (worksGrid && Array.isArray(DATA.works)) {
    worksGrid.innerHTML = DATA.works.map(function (w) {
      var tags = (w.tags || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
      var actionHtml = '';
      if (w.steamUrl) {
        actionHtml = '<a class="work-btn" href="' + esc(w.steamUrl) + '" target="_blank" rel="noopener noreferrer">🎮 前往 Steam 商店 →</a>';
      } else if (w.actionType === 'arena') {
        actionHtml = '<a class="work-btn" href="arena.html">' + esc(w.actionLabel || '进入 AI 演武场') + ' →</a>';
      } else if (w.actionType === 'arcade') {
        actionHtml = '<a class="work-btn" href="gallery.html#open=arcade">' + esc(w.actionLabel || '进入游乐场') + ' →</a>';
      } else if (w.actionType === 'view:gallery') {
        actionHtml = '<a class="work-btn" href="posts/comfyui-gallery.html">' + esc(w.actionLabel || '前往纯享画廊') + ' →</a>';
      } else {
        actionHtml = '<a class="work-btn" href="blog.html#v18-guestbook">' + esc(w.actionLabel || '投票催更 / 留建议') + ' →</a>';
      }
      return (
        '<article class="work-card">' +
          '<span class="work-badge ' + (w.status === 'live' ? 'is-live' : 'is-coming') + '">' + esc(w.badge || '自研企划') + '</span>' +
          '<h3>' + esc(w.title) + '</h3>' +
          '<p>' + esc(w.summary) + '</p>' +
          '<div class="work-tags">' + tags + '</div>' +
          actionHtml +
        '</article>'
      );
    }).join('');
  }

  /* ---------- 渲染精选画作预览（4 张代表作） ---------- */
  var artStrip = document.getElementById('home-art-strip');
  if (artStrip && Array.isArray(DATA.artworks)) {
    var picks = DATA.artworks.filter(function (a) { return a.rarity === 'SP' || a.live2d; }).slice(0, 4);
    if (picks.length < 4) picks = DATA.artworks.slice(0, 4);
    artStrip.innerHTML = picks.map(function (a) {
      var rar = a.rarity || 'SSR';
      return (
        '<a class="art-thumb-card" href="posts/comfyui-gallery.html">' +
          '<img src="assets/media/gallery/' + esc(a.file) + '" alt="' + esc(a.title) + '">' +
          '<span class="art-thumb-badge">' + esc(rar) + (a.live2d ? ' · 动态' : '') + '</span>' +
          '<div class="art-thumb-cap">' + esc(a.title) + '</div>' +
        '</a>'
      );
    }).join('');
  }

  /* ======================================================================
     V25.0 微音效 + 攻略鉴定书 PNG + 站长实时状态灯 + 氛围台 + 杂货铺 + 地下室 ARG
     ====================================================================== */
  var sfxMuted = false;
  try { sfxMuted = localStorage.getItem('zezeze_mascot_sfx_muted') === '1'; } catch (e) {}
  var sfxBtn = document.getElementById('mascot-sfx-btn');
  function syncSfxBtn() { if (sfxBtn) sfxBtn.textContent = sfxMuted ? '🔇' : '🔊'; }
  syncSfxBtn();
  if (sfxBtn) {
    sfxBtn.addEventListener('click', function () {
      sfxMuted = !sfxMuted;
      try { localStorage.setItem('zezeze_mascot_sfx_muted', sfxMuted ? '1' : '0'); } catch (e) {}
      syncSfxBtn();
    });
  }
  function playMicroTone(freq, dur, type) {
    if (sfxMuted) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!window._zeSfxCtx) window._zeSfxCtx = new AC();
      var ctx = window._zeSfxCtx;
      if (ctx.state === 'suspended') ctx.resume();
      var osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(0.045, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (dur || 0.11));
      osc.connect(g); g.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + (dur || 0.11));
    } catch (e) {}
  }
  if (mascotBtn) mascotBtn.addEventListener('click', function () { playMicroTone(state.mood <= 20 ? 220 : 660, 0.12, 'triangle'); });

  /* --- 一键导出「攻略鉴定书 PNG」 --- */
  function exportMascotCertPNG() {
    var cv = document.createElement('canvas');
    cv.width = 720; cv.height = 960;
    var ctx = cv.getContext('2d');
    var bg = ctx.createLinearGradient(0, 0, 720, 960);
    bg.addColorStop(0, '#0b1024'); bg.addColorStop(0.55, '#191438'); bg.addColorStop(1, '#090d1c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 720, 960);
    ctx.strokeStyle = isOwnerMode() ? '#fbbf24' : '#f472b6';
    ctx.lineWidth = 5; ctx.strokeRect(26, 26, 668, 908);

    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✦ ZEZEZE CREATOR HUB · 向导攻略鉴定书 ✦', 360, 86);

    var title = isOwnerMode() ? '👑 站长大人本尊'
      : (state.achievements.indexOf('soulmate') !== -1 ? '💕 向导娘灵魂契约者'
      : (state.angryTrips > 0 ? '💥 被踹进 404 的嘴欠惯犯'
      : (state.mood >= 75 ? '🧋 冰美式头号金主' : '🧭 星轨夜航初访旅人')));

    function finishDraw(imgEl) {
      if (imgEl) {
        ctx.save();
        ctx.beginPath(); ctx.arc(360, 250, 110, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(imgEl, 250, 140, 220, 220);
        ctx.restore();
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(360, 250, 112, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px sans-serif';
      ctx.fillText(title, 360, 425);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '24px sans-serif';
      ctx.fillText('当前心情值：' + state.mood + ' / 100   ·   亲密度：' + getAffinityLabel(), 360, 488);
      ctx.fillText('攻略成就进度：' + state.achievements.length + ' / ' + MASCOT_ACHS.length + '   ·   累计摸头：' + state.pats + ' 次', 360, 534);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(72, 585, 576, 190);
      ctx.fillStyle = '#fde68a'; ctx.font = 'bold 22px sans-serif';
      ctx.fillText('「鉴定评语」', 360, 632);
      ctx.fillStyle = '#e2e8f0'; ctx.font = '21px sans-serif';
      ctx.fillText(isOwnerMode() ? '站长大人亲临巡检，基地运转良好，继续画大饼！' : '欢迎常来 zezeze 的个人画廊、AI 演武场和自研作品展区玩～', 360, 686);
      ctx.fillStyle = '#94a3b8'; ctx.font = '20px sans-serif';
      var host = typeof window.ZEZEZE_GET_HOST === 'function' ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com';
      var nd = new Date();
      var pad2 = function (n) { return String(n).padStart(2, '0'); };
      var localStamp = nd.getFullYear() + '-' + pad2(nd.getMonth() + 1) + '-' + pad2(nd.getDate()) + ' ' + pad2(nd.getHours()) + ':' + pad2(nd.getMinutes());
      var nh = nd.getHours();
      var timeSeal = nh < 5 ? '🌙 凌晨夜航实拍戳' : (nh < 9 ? '☀️ 清晨初访戳' : (nh < 14 ? '🌤️ 白昼巡航戳' : (nh < 18 ? '☕ 午后漫游戳' : (nh < 22 ? '🌆 傍晚来客戳' : '🌌 深夜夜航戳'))));
      ctx.fillStyle = '#fde68a'; ctx.font = 'bold 20px sans-serif';
      ctx.fillText(timeSeal + '  ·  ' + localStamp, 360, 842);
      ctx.fillStyle = '#94a3b8'; ctx.font = '19px sans-serif';
      ctx.fillText(host + '  ·  纯本地签发，可永久留存', 360, 886);
      var a = document.createElement('a');
      a.download = 'zezeze-mascot-cert.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      closeDrawer();
      appendBotMsg('📸 你的专属「向导攻略鉴定书 PNG」已经生成下载啦！快去发群里晒晒你的称号吧～');
    }

    var img = new Image();
    img.onload = function () { finishDraw(img); };
    img.onerror = function () { finishDraw(null); };
    img.src = 'assets/brand/favicon-256.png';
  }

  /* --- 站长地下室 ARG 解锁 + 草图对比滑块 --- */
  var basementModal = document.getElementById('v25-basement-modal');
  var cmpRange = document.getElementById('v25-cmp-range');
  var cmpTop = document.getElementById('v25-cmp-top');
  if (cmpRange && cmpTop) {
    cmpRange.addEventListener('input', function () {
      cmpTop.style.clipPath = 'inset(0 ' + (100 - Number(cmpRange.value)) + '% 0 0)';
    });
  }
  window._ZEZEZE_OPEN_BASEMENT = function () {
    playMicroTone(880, 0.2, 'triangle');
    var first = unlockAchievement('basement', 5);
    appendBotMsg('🔓 暗号验证通过！欢迎进入【站长地下室 · 里世界】' + (first ? '（已自动发放 +5 秘宝祈愿券）' : '') + '！');
    if (basementModal) {
      basementModal.classList.add('is-open');
      basementModal.setAttribute('aria-hidden', 'false');
    }
  };

  /* --- 站长实时状态灯读取（优先缓存，再静默拉取 KV） --- */
  function applyOwnerStatus(st) {
    if (!st) return;
    var dotEl = document.getElementById('ost-dot-el');
    var txtEl = document.getElementById('ost-text-el');
    var pill = document.getElementById('home-owner-status');
    if (dotEl) dotEl.className = 'live-dot is-' + (st.dot || 'green');
    if (txtEl) txtEl.textContent = st.label || '爆肝写独立游戏中';
    if (pill && st.note) pill.title = st.note;
  }
  try {
    var cachedSt = JSON.parse(localStorage.getItem('zezeze_owner_status_cache') || 'null');
    if (cachedSt) applyOwnerStatus(cachedSt);
  } catch (e) {}
  (function fetchLiveStatus() {
    var api = typeof window.ZEZEZE_GET_API === 'function' ? window.ZEZEZE_GET_API() : '';
    if (!api || !/^https?:/.test(location.protocol)) return;
    fetch(api + '?type=owner_status', { mode: 'cors' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok && res.status) {
          applyOwnerStatus(res.status);
          try { localStorage.setItem('zezeze_owner_status_cache', JSON.stringify(res.status)); } catch (e) {}
        }
      }).catch(function () {});
  })();

  /* --- 氛围滤镜切换（默认星轨 / 微雨 / CRT / 霓虹） --- */
  var ATMO_LIST = [['default', '🌌', '默认星轨'], ['rain', '🌧️', '微雨夜航'], ['crt', '📺', '复古 CRT'], ['neon', '🌈', '赛博霓虹']];
  var atmoBtn = document.getElementById('home-atmo-btn');
  var curAtmo = 'default';
  try { curAtmo = localStorage.getItem('zezeze_atmo') || 'default'; } catch (e) {}
  function applyAtmo(k) {
    curAtmo = k;
    if (k === 'default') document.documentElement.removeAttribute('data-atmo');
    else document.documentElement.setAttribute('data-atmo', k);
    var item = ATMO_LIST.filter(function (x) { return x[0] === k; })[0] || ATMO_LIST[0];
    if (atmoBtn) { atmoBtn.textContent = item[1]; atmoBtn.title = '当前氛围：' + item[2] + '（点击切换）'; }
    try { localStorage.setItem('zezeze_atmo', k); } catch (e) {}
  }
  applyAtmo(curAtmo);
  if (atmoBtn) {
    atmoBtn.addEventListener('click', function () {
      var idx = ATMO_LIST.findIndex(function (x) { return x[0] === curAtmo; });
      applyAtmo(ATMO_LIST[(idx + 1) % ATMO_LIST.length][0]);
      playMicroTone(520, 0.08, 'sine');
    });
  }

  /* --- 站长杂货铺（灵感老虎机 + 本地 5 色提取器） --- */
  var wsBtn = document.getElementById('home-workshop-btn');
  var wsModal = document.getElementById('v25-workshop-modal');
  if (wsBtn && wsModal) {
    wsBtn.addEventListener('click', function () { wsModal.classList.add('is-open'); });
  }
  document.querySelectorAll('[data-close-modal]').forEach(function (b) {
    b.addEventListener('click', function () {
      var m = document.getElementById(b.getAttribute('data-close-modal'));
      if (m) m.classList.remove('is-open');
    });
  });

  var spinBtn = document.getElementById('v25-slot-spin');
  var slotBox = document.getElementById('v25-slot-result');
  if (spinBtn && slotBox) {
    var styles = ['蜡笔手绘 Q 版', '胶片赛博朋克', '复古像素 RPG', '水彩浮世绘', '毛巾织物拼贴'];
    var roles = ['毒舌 AI 客服娘', '失眠的星轨列车长', '偷偷打工的史莱姆', '把代码当魔法念的见习魔女', '沉迷冰美式的流浪猫'];
    var hooks = ['每次点击错误选项都会把玩家踢进 404 异世界', '靠收集全地图的配色卡来给 Boss 上 Buff', '只能在凌晨 3 点触发真结局的短篇探索', '用回合制嘴炮代替物理攻击的斗蛐蛐大赛', '给角色画大饼太多会导致角色当场罢工'];
    spinBtn.addEventListener('click', function () {
      playMicroTone(740, 0.1, 'triangle');
      var a = styles[Math.floor(Math.random() * styles.length)];
      var b = roles[Math.floor(Math.random() * roles.length)];
      var c = hooks[Math.floor(Math.random() * hooks.length)];
      slotBox.innerHTML = '<strong>🎨 画风：</strong>' + a + '<br><strong>👤 主角：</strong>' + b + '<br><strong>💡 机制：</strong>' + c;
    });
  }

  var palInput = document.getElementById('v25-pal-file');
  var swWrap = document.getElementById('v25-swatches');
  if (palInput && swWrap) {
    palInput.addEventListener('change', function () {
      var f = palInput.files && palInput.files[0];
      if (!f) return;
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = 40; c.height = 40;
        var x = c.getContext('2d'); x.drawImage(img, 0, 0, 40, 40);
        var d = x.getImageData(0, 0, 40, 40).data;
        var buckets = {};
        for (var i = 0; i < d.length; i += 4) {
          var r = d[i] >> 4, g = d[i + 1] >> 4, b = d[i + 2] >> 4;
          var k = r + ',' + g + ',' + b;
          buckets[k] = (buckets[k] || 0) + 1;
        }
        var top5 = Object.keys(buckets).sort(function (a, b) { return buckets[b] - buckets[a]; }).slice(0, 5);
        swWrap.innerHTML = top5.map(function (k) {
          var p = k.split(',').map(function (n) { return Math.min(255, Number(n) * 16 + 8); });
          var hex = '#' + p.map(function (n) { return n.toString(16).padStart(2, '0'); }).join('').toUpperCase();
          return '<button type="button" class="v25-swatch" style="background:' + hex + '" data-hex="' + hex + '">' + hex + '</button>';
        }).join('');
        swWrap.querySelectorAll('.v25-swatch').forEach(function (b) {
          b.addEventListener('click', function () {
            var hx = b.getAttribute('data-hex');
            try { navigator.clipboard.writeText(hx); } catch (e) {}
            b.textContent = '已复制';
            setTimeout(function () { b.textContent = hx; }, 900);
          });
        });
      };
      img.src = URL.createObjectURL(f);
    });
  }

  /* ======================================================================
     V26.0 新人速通导览 & 站长名片 + 一键复制本站安利卡
     ====================================================================== */
  var tourMascotBtn = document.getElementById('v26-tour-mascot');
  if (tourMascotBtn) {
    tourMascotBtn.addEventListener('click', function () {
      if (stageEl) stageEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () {
        if (inputEl) inputEl.focus();
        appendBotMsg('哟，是从「3 步速通导览」专门跑来调戏我的新访客呀 😏 试试在输入框里连续自由问我 4 句怪问题，看看我会不会红温把你踢进 404！');
      }, 360);
    });
  }

  var cr = (DATA && DATA.creator) || {};
  var bioEl = document.getElementById('v26-creator-bio');
  if (bioEl && cr.bio) bioEl.textContent = cr.bio;
  var tagsEl = document.getElementById('v26-creator-tags');
  if (tagsEl && Array.isArray(cr.tags)) {
    tagsEl.innerHTML = cr.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
  }
  var socEl = document.getElementById('v26-social-links');
  if (socEl && Array.isArray(cr.links)) {
    socEl.innerHTML = cr.links.map(function (lk) {
      if (lk.url) {
        return '<a class="v26-social-pill" href="' + esc(lk.url) + '" target="_blank" rel="noopener noreferrer">' + esc(lk.label) + ' ↗</a>';
      }
      return '<span class="v26-social-pill is-soon" title="可在 site-data.js 的 creator.links 填入链接">' + esc(lk.label) + ' · 筹备中</span>';
    }).join('');
  }
  var shareSiteBtn = document.getElementById('v26-share-site-btn');
  if (shareSiteBtn) {
    shareSiteBtn.addEventListener('click', function () {
      var origin = typeof window.ZEZEZE_GET_ORIGIN === 'function' ? window.ZEZEZE_GET_ORIGIN() : (location.origin || 'https://zezeze.bbroot.com');
      var shareText = '安利一个超有梗的个人创作小站【zezeze】✨ 有 精选画作抽卡图鉴、20 帧动态异画、10 位 AI 娘押券电子斗蛐蛐，还有个问多了会红温踢你进 404 的向导娘（免登录打开即玩）：' + origin + '/';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareText).then(function () {
          shareSiteBtn.textContent = '✅ 已复制安利卡，快去粘贴发群！';
          setTimeout(function () { shareSiteBtn.textContent = '🔗 复制本站安利卡'; }, 2400);
        }).catch(function () { window.prompt('复制下方安利文案：', shareText); });
      } else {
        window.prompt('复制下方安利文案：', shareText);
      }
    });
  }

  /* ======================================================================
     V27.0 向导娘总控中枢引擎：
     1. 跨模块记仇 Flag 回响（斗蛐蛐/404/终端/证物）
     2. 全屏 Galgame 剧场模式 + 侦探案解锁星穹金装皮肤
     3. 仿《王权》代班站长 7 日生存 + 离职证明 PNG
     4. 仿《逆转裁判》全站搜证拍桌指证
     5. 杂货铺 5 色提取器一键给当前网页换肤
     ====================================================================== */
  function readCrossFlags() {
    try { return JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}') || {}; } catch (e) { return {}; }
  }
  function saveCrossFlags(f) {
    try { localStorage.setItem('zezeze_cross_flags', JSON.stringify(f)); } catch (e) {}
  }

  // Apply unlocked Golden Skin immediately if solved detective case
  var initFlags = readCrossFlags();
  if (initFlags.goldenSkin && stageEl) stageEl.classList.add('is-golden-skin');

  // Cross-module callback greeting (1.5s after initial welcome, zero server calls)
  setTimeout(function () {
    var cf = readCrossFlags();
    if (cf.lastArenaResult && !cf.lastArenaAck) {
      cf.lastArenaAck = true;
      saveCrossFlags(cf);
      var ar = cf.lastArenaResult;
      if (ar.outcome === 'lose') {
        appendBotMsg('哟，刚在演武场重仓 ' + ar.stake + ' 张祈愿券惨遭毒奶翻车的大慈善家回来啦？😂 摸摸头，去游乐场攒点本钱再来报仇吧！');
      } else if (ar.outcome === 'win') {
        appendBotMsg('哇！听说你刚在 AI 斗蛐蛐爆冷赢返 ' + ar.payout + ' 张祈愿券？！演武场新晋赌神请客喝热可可不过分吧 ✨');
      }
    } else if (cf.terminalHacker && !cf.terminalHackerAck) {
      cf.terminalHackerAck = true;
      saveCrossFlags(cf);
      appendBotMsg('抓到你了！刚才是不是在 ~ 极客终端里敲 sudo 试图删库跑路？😤 还好本小姐手快拍开了你的键盘，罚你去玩一局「👑 代班站长」体会一下运维有多难！');
    } else if (state.angryTrips >= 2 && !cf.vip404Ack) {
      cf.vip404Ack = true;
      saveCrossFlags(cf);
      appendBotMsg('顺便提醒一下，你已经被本小姐踹进 404 冷静室 ' + state.angryTrips + ' 次了——正式晋升【404 常驻 VIP】，下次再嘴硬 404 里的按钮可是会躲着你跑的哦 😏');
    }
  }, 1500);

  // Theater mode toggle
  var theaterBtn = document.getElementById('mascot-theater-btn');
  if (theaterBtn && stageEl) {
    theaterBtn.addEventListener('click', function () {
      var on = stageEl.classList.toggle('is-theater');
      theaterBtn.textContent = on ? '✕ 退剧场' : '🎭 剧场';
      if (on) {
        appendBotMsg('🎭 已切入【Galgame 沉浸剧场模式】！点顶部「✕ 退剧场」可随时返回正常首页。');
      }
    });
  }

  // Add V27 universal hub keywords into KEYWORD_POOL so mascot routes to ALL hidden modules
  if (typeof KEYWORD_POOL !== 'undefined' && Array.isArray(KEYWORD_POOL)) {
    KEYWORD_POOL.push(
      { kw: '王权 代班 站长 生存 卡牌 结局', label: '👑 玩「代班站长 7 日生存」卡牌模式', run: function () { openReignsModal(); } },
      { kw: '侦探 逆转 异议 证物 破案 案子', label: '⚖️ 打开「全站搜证 · 拍桌指证」法庭', run: function () { openCourtModal(); } },
      { kw: '热可可 深夜 投喂 哄 喝', label: '🍵 递一杯暖呼呼的热可可', delta: '+16', run: function () { spawnSpark('🍵'); var nh = new Date().getHours(); var bonus = (nh >= 22 || nh < 5) ? 20 : 12; adjustMood(bonus, 6); appendBotMsg(bonus >= 20 ? '深夜喝热可可太懂我了！！💕 心情狂涨 +' + bonus + '，比冰美式贴心一万倍！' : '吨吨吨～热可可好暖和，谢谢你呀 ✨'); } },
      { kw: '放映厅 白噪音 番茄钟 专注 壁纸', label: '🖼 去「数字画框 Lo-Fi 放映厅」挂副屏', run: function () { scheduleJump('gallery.html#open=frame', '🖼 进入 Lo-Fi 数字画框 →', '支持全屏轮播 馆藏画作与 20 帧动态卡，还带纯前端轻雨白噪音和番茄钟哦！'); } },
      { kw: 'pk 锦标赛 拼图 猜画 拼贴 游乐场', label: '🕹 去游乐场（画作 PK / 拼图 / 猜画 / 拼贴墙）', run: function () { scheduleJump('gallery.html#open=arcade', '🕹 直达夜航游乐场 →', '画作 PK、拼图、猜画和拼贴墙都在里面，赚够祈愿券再去斗蛐蛐！'); } },
      { kw: '终端 极客 黑客 命令行 彩蛋', label: '💻 立刻打开「zezeze-os 极客终端」(~ 键)', run: function () { appendBotMsg('正在为你拉下全站极客终端 zezeze-os！试试敲 neofetch、ls works、cat diary/secret_clue.txt 或者 mascot pet 🤫'); if (window.ZEZEZE_TERM) window.ZEZEZE_TERM.open(); } }
    );
  }

  // --- 3. 仿《王权 Reigns》代班站长 7 日生存 ---
  var REIGNS_DECK = [
    { day: 1, title: 'Day 1 · 卡池爆率危机', text: 'DeepSeek 娘半夜偷偷把 SP 动态卡爆率调成了 99%，访客正在狂欢，服务器娘快冒烟了！',
      L: { label: '顺水推舟发全站福利', d: [-18, +22, -6], msg: '访客爽翻了，但显存温度飙升！' },
      R: { label: '连夜热修调回原爆率', d: [+14, -16, -10], msg: '服务器保住了，就是头发掉了一把。' } },
    { day: 2, title: 'Day 2 · 斗蛐蛐大户维权', text: '有位访客在 AI 演武场重仓 10 张券压 Claude 翻车，在便签墙留言要求退票！',
      L: { label: '坚持愿赌服输不退券', d: [+8, -10, +6], msg: '向导娘点赞：这才是真电子斗蛐蛐！' },
      R: { label: '发 2 张安慰券息事宁人', d: [-8, +16, -4], msg: '大家夸你大气，就是差点被薅秃。' } },
    { day: 3, title: 'Day 3 · 肥鱼催更 Steam Demo', text: '肥鱼在群里艾特你：网站整活这么花哨，独立游戏 Steam Demo 到底建文件夹了吗？',
      L: { label: '立刻通宵搓一个 30 秒原型', d: [-12, +14, -20], msg: '原型超惊艳！但站长发量告急！' },
      R: { label: '先画一张新动态立绘稳住大家', d: [-6, +12, -8], msg: '画作好评如潮，大饼成功续期一个月。' } },
    { day: 4, title: 'Day 4 · 免费 KV 配额警报', text: '有人提议上线全站实时天梯榜，每秒刷新一次数据库！',
      L: { label: '果断否决，全部改纯前端本地算', d: [+22, +6, +10], msg: 'Cloudflare 免费额度稳如泰山，省心！' },
      R: { label: '硬上云端实时写入', d: [-30, +8, -14], msg: '不到中午 1000 次免费写入直接打爆！' } },
    { day: 5, title: 'Day 5 · 向导娘闹罢工', text: '向导娘抱怨被访客连续狂戳 50 次头像当木鱼敲，扬言要把首页全踢进 404！',
      L: { label: '递一杯热可可顺毛安抚', d: [+6, +12, +8], msg: '向导娘瞬间切回甜妹模式，继续兢兢业业引路～' },
      R: { label: '给她加戏做成隐藏第 10 位 Boss', d: [-8, +18, -6], msg: '她高兴得直接跑演武场暴打 AI 娘去了！' } },
    { day: 6, title: 'Day 6 · 神秘路人转发破圈', text: '有人把你的斗蛐蛐战绩小票发到大群里，突然涌进几百个陌生访客！',
      L: { label: '把首页 3 步速通导览顶到最前', d: [+8, +18, -4], msg: '新访客 10 秒就看懂怎么玩，好评刷屏！' },
      R: { label: '趁机把所有画作都加上锁', d: [+10, -28, +4], msg: '陌生人全被劝退，欧气暴跌！' } },
    { day: 7, title: 'Day 7 · 最终上线日', text: '新版本打包完毕，马上要推送上线给全网验收了，最后怎么发版？',
      L: { label: '双击「一键上线.bat」3 秒发版', d: [+16, +14, +14], msg: '丝滑同步 GitHub + Cloudflare，完美收官！' },
      R: { label: '纯手动逐个文件拖进网页上传', d: [-14, -8, -22], msg: '传漏了一个 CSS 文件，连夜加班返工！' } }
  ];
  var rState = { idx: 0, gpu: 60, luck: 55, hair: 65, log: [] };

  function exportReignsCertPNG(endTitle, endSub) {
    var cv = document.createElement('canvas'); cv.width = 640; cv.height = 860;
    var ctx = cv.getContext('2d');
    var bg = ctx.createLinearGradient(0, 0, 0, 860);
    bg.addColorStop(0, '#0f172a'); bg.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 640, 860);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4; ctx.strokeRect(26, 26, 588, 808);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 24px sans-serif';
    ctx.fillText('ZEZEZE CREATOR HUB · 代班站长离职证明', 320, 88);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px sans-serif';
    ctx.fillText(endTitle, 320, 210);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '21px sans-serif';
    ctx.fillText(endSub, 320, 264);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(60, 330, 520, 220);
    ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 24px sans-serif';
    ctx.fillText('⚡ 服务器健康度：' + rState.gpu + ' / 100', 320, 395);
    ctx.fillStyle = '#f472b6';
    ctx.fillText('🍀 访客欧气值：' + rState.luck + ' / 100', 320, 450);
    ctx.fillStyle = '#fde68a';
    ctx.fillText('🧑‍💻 站长剩余发量：' + rState.hair + ' / 100', 320, 505);
    var host = typeof window.ZEZEZE_GET_HOST === 'function' ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com';
    var nd = new Date();
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    ctx.fillStyle = '#94a3b8'; ctx.font = '20px sans-serif';
    ctx.fillText(host + '  ·  ' + nd.getFullYear() + '-' + p2(nd.getMonth()+1) + '-' + p2(nd.getDate()) + ' ' + p2(nd.getHours()) + ':' + p2(nd.getMinutes()), 320, 770);
    var a = document.createElement('a'); a.download = 'zezeze-reigns-cert.png'; a.href = cv.toDataURL('image/png'); a.click();
  }

  function renderReigns() {
    var bars = document.getElementById('v27-reigns-bars');
    var card = document.getElementById('v27-reigns-card');
    var acts = document.getElementById('v27-reigns-actions');
    if (!bars || !card || !acts) return;
    bars.innerHTML =
      '<div class="v27-rbar"><strong>⚡ 服务器 ' + rState.gpu + '</strong><div class="v27-rbar-track"><div class="v27-rbar-fill" style="width:' + rState.gpu + '%;background:#38bdf8"></div></div></div>' +
      '<div class="v27-rbar"><strong>🍀 欧气 ' + rState.luck + '</strong><div class="v27-rbar-track"><div class="v27-rbar-fill" style="width:' + rState.luck + '%;background:#f472b6"></div></div></div>' +
      '<div class="v27-rbar"><strong>🧑‍💻 发量 ' + rState.hair + '</strong><div class="v27-rbar-track"><div class="v27-rbar-fill" style="width:' + rState.hair + '%;background:#fbbf24"></div></div></div>';

    var deadTitle = '';
    var deadSub = '';
    if (rState.gpu <= 0) { deadTitle = '💥 结局：显存烧穿进 404'; deadSub = '服务器当场冒烟，全站访客被遣返冷静室！'; }
    else if (rState.luck <= 0) { deadTitle = '💨 结局：全站非酋大撤退'; deadSub = '访客连续十连全 R，纷纷跑路了！'; }
    else if (rState.hair <= 0) { deadTitle = '🧑‍🦲 结局：发量清零·原地飞升'; deadSub = '站长彻底秃成光头，宣布无限期休刊！'; }
    else if (rState.idx >= REIGNS_DECK.length) {
      deadTitle = (rState.gpu + rState.luck + rState.hair >= 210) ? '👑 真结局：传奇独立游戏大站长' : '✨ 通关：平安熬过 7 天代班';
      deadSub = 'Steam 愿望单暴涨，向导娘给你颁了优秀代班奖！';
    }

    if (deadTitle) {
      card.innerHTML = '<h4 style="margin:0 0 .45rem;color:var(--accent, #d97706)">' + deadTitle + '</h4><p style="margin:0;font-size:.86rem">' + deadSub + '</p>';
      acts.innerHTML =
        '<button type="button" class="v27-rbtn" id="v27-reigns-export">📸 导出离职证明 PNG</button>' +
        '<button type="button" class="v27-rbtn" id="v27-reigns-retry">🔄 再代班一次</button>';
      document.getElementById('v27-reigns-export').onclick = function () { exportReignsCertPNG(deadTitle, deadSub); };
      document.getElementById('v27-reigns-retry').onclick = function () { rState = { idx: 0, gpu: 60, luck: 55, hair: 65, log: [] }; renderReigns(); };
      return;
    }

    var ev = REIGNS_DECK[rState.idx];
    card.innerHTML = '<div style="font-size:.74rem;color:var(--accent, #d97706);margin-bottom:.3rem">' + ev.title + '（第 ' + ev.day + ' / 7 天）</div><p style="margin:0;font-size:.9rem">' + ev.text + '</p>';
    acts.innerHTML =
      '<button type="button" class="v27-rbtn" id="v27-r-left">👈 ' + ev.L.label + '</button>' +
      '<button type="button" class="v27-rbtn" id="v27-r-right">👉 ' + ev.R.label + '</button>';
    function pick(ch) {
      rState.gpu = Math.max(0, Math.min(100, rState.gpu + ch.d[0]));
      rState.luck = Math.max(0, Math.min(100, rState.luck + ch.d[1]));
      rState.hair = Math.max(0, Math.min(100, rState.hair + ch.d[2]));
      rState.idx++;
      renderReigns();
    }
    document.getElementById('v27-r-left').onclick = function () { pick(ev.L); };
    document.getElementById('v27-r-right').onclick = function () { pick(ev.R); };
  }

  function openReignsModal() {
    var m = document.getElementById('v27-reigns-modal');
    if (!m) return;
    rState = { idx: 0, gpu: 60, luck: 55, hair: 65, log: [] };
    renderReigns();
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
  }

  // --- 4. 仿《逆转裁判》全站搜证拍桌指证 ---
  var EV_DEFS = [
    { id: 'ev_art', name: '证物 #1：画廊灯箱里的匿名纸条', where: '去画廊点开任意画作灯箱，点底部「🔍 收集证物」', href: 'posts/comfyui-gallery.html' },
    { id: 'ev_post', name: '证物 #2：AI 圈长文里的可疑封号记录', where: '打开《AI 圈》长文，在文末安利栏点「🔍 收集证物」', href: 'posts/ai-circle.html' },
    { id: 'ev_arena', name: '证物 #3：演武场里的红温飞踢鞋印', where: '打开 AI 演武场点开任意角色面板，点「🔍 收集证物」', href: 'arena.html' }
  ];

  function openCourtModal() {
    var m = document.getElementById('v27-court-modal');
    var b = document.getElementById('v27-court-body');
    if (!m || !b) return;
    var cf = readCrossFlags();
    var evs = Array.isArray(cf.evidence) ? cf.evidence : [];
    var allGot = EV_DEFS.every(function (e) { return evs.indexOf(e.id) !== -1; });
    var listHtml = '<div class="v27-ev-list">' + EV_DEFS.map(function (e) {
      var got = evs.indexOf(e.id) !== -1;
      return '<div class="v27-ev-item' + (got ? ' is-got' : '') + '"><div><strong>' + (got ? '✅ ' : '🔒 ') + e.name + '</strong><div style="font-size:.74rem;color:var(--muted);margin-top:2px">' + (got ? '已收入证物袋' : e.where) + '</div></div>' + (got ? '' : '<a class="btn-ghost" href="' + e.href + '" style="padding:.25rem .6rem;font-size:.74rem;white-space:nowrap">去搜证 →</a>') + '</div>';
    }).join('') + '</div>';

    if (cf.goldenSkin) {
      b.innerHTML = '<p style="font-size:.86rem;font-weight:700;color:var(--accent, #f59e0b);margin-top:0">⚖️ 本案已结案！你已成功指证真凶并永久解锁【向导娘 · 星穹金装皮肤】！</p>' + listHtml;
    } else if (!allGot) {
      b.innerHTML = '<p style="font-size:.85rem;color:var(--muted);margin-top:0">案件《谁藏起了站长的最新隐藏原画？》——目前证物收集进度 <strong>' + evs.length + ' / 3</strong>。集齐全部 3 条证物即可当庭拍桌喊「异议！」解锁向导娘专属【星穹金装皮肤】+ 5 张祈愿券！</p>' + listHtml;
    } else {
      b.innerHTML =
        '<p style="font-size:.86rem;font-weight:700;color:var(--accent, #f59e0b);margin-top:0">⚖️ 证物已集齐！向导娘在证人席上辩称：「我今天一直乖乖待在首页引路，根本没离开过半步！」——请出示打脸她的决定性证物：</p>' +
        listHtml +
        '<div style="display:flex;gap:.55rem;flex-wrap:wrap;margin-top:.8rem">' +
          '<button type="button" class="v27-rbtn" data-obj="ev_art">👉 出示：匿名纸条</button>' +
          '<button type="button" class="v27-rbtn" data-obj="ev_post">👉 出示：封号记录</button>' +
          '<button type="button" class="v27-rbtn" data-obj="ev_arena">💥 拍桌异议！出示：红温飞踢鞋印</button>' +
        '</div>' +
        '<div id="v27-court-res" style="margin-top:.75rem;font-size:.84rem"></div>';
      b.querySelectorAll('[data-obj]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var pick = btn.getAttribute('data-obj');
          var resEl = document.getElementById('v27-court-res');
          if (pick === 'ev_arena') {
            cf.goldenSkin = true;
            saveCrossFlags(cf);
            grantTickets(5);
            if (stageEl) stageEl.classList.add('is-golden-skin');
            resEl.innerHTML = '<strong style="color:#34d399">💥 异议成立！！</strong> 向导娘当场破防认罪：「好啦好啦！是我偷偷跑演武场把原画藏进地下室想当 Boss 奖励的……给你换上【星穹金装皮肤】外加 +5 张祈愿券，饶了我吧！」';
            appendBotMsg('⚖️ 呜呜被你当庭拍桌抓包了……已为你永久换上【向导娘 · 星穹金装皮肤】并送上 +5 张祈愿券！✨');
          } else {
            resEl.innerHTML = '<span style="color:#f87171">❌ 向导娘得意一笑：「这条证物可证明不了我离开过首页哦，再仔细看看哪条证物跟我的动作有关！」</span>';
          }
        });
      });
    }
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
  }

  // --- 5. 杂货铺 5 色提取器一键给当前网页换肤 ---
  var applyPalBtn = document.getElementById('v27-apply-pal-btn');
  var resetPalBtn = document.getElementById('v27-reset-pal-btn');
  var palInputV27 = document.getElementById('v25-pal-file');
  var palOutV27 = document.getElementById('v25-swatches');
  if (palInputV27 && applyPalBtn && resetPalBtn) {
    palInputV27.addEventListener('change', function () {
      setTimeout(function () {
        if (palOutV27 && palOutV27.children.length > 0) {
          applyPalBtn.style.display = 'inline-flex';
          resetPalBtn.style.display = 'inline-flex';
        }
      }, 260);
    });
    applyPalBtn.addEventListener('click', function () {
      var swatches = palOutV27 ? Array.prototype.slice.call(palOutV27.querySelectorAll('button, div, span')).map(function (el) {
        var m = (el.textContent || '').match(/#[0-9a-fA-F]{6}/);
        return m ? m[0] : '';
      }).filter(Boolean) : [];
      if (!swatches.length) return;
      if (window.ZEZEZE_V28 && window.ZEZEZE_V28.saveAndApplyPalette) {
        window.ZEZEZE_V28.saveAndApplyPalette(swatches);
      } else {
        document.documentElement.style.setProperty('--accent', swatches[0]);
        if (swatches[1]) document.documentElement.style.setProperty('--accent-2', swatches[1]);
      }
      if (stageEl) stageEl.style.borderColor = swatches[0];
      applyPalBtn.textContent = '✅ 已全站贯通定制配色！';
      setTimeout(function () { applyPalBtn.textContent = '🎨 把这组配色临时套用到网页'; }, 2000);
    });
    resetPalBtn.addEventListener('click', function () {
      if (window.ZEZEZE_V28 && window.ZEZEZE_V28.resetSavedPalette) {
        window.ZEZEZE_V28.resetSavedPalette();
      } else {
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--accent-2');
      }
      if (stageEl) stageEl.style.borderColor = '';
      appendBotMsg('♻️ 已恢复默认星轨配色啦！');
    });
  }

  // Expose homepage hooks for terminal-os.js
  window.ZEZEZE_HOME = {
    openReigns: openReignsModal,
    openCourt: openCourtModal,
    mascotSay: appendBotMsg,
    adjustMood: adjustMood
  };
  function dispatchHomeOpenHash() {
    if (location.hash === '#open=reigns') openReignsModal();
    else if (location.hash === '#open=court') openCourtModal();
  }
  if (location.hash === '#open=reigns' || location.hash === '#open=court') setTimeout(dispatchHomeOpenHash, 320);
  window.addEventListener('hashchange', dispatchHomeOpenHash);


  // V28.5: 统一拦截 #workshop 链接直接打开站长杂货铺弹窗，避免空锚点跳动
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href="#workshop"]') : null;
    if (a) {
      ev.preventDefault();
      var m = document.getElementById('v25-workshop-modal');
      if (m) m.classList.add('is-open');
    }
  });

  /* ========================================================================
     V30.12 可选浏览器本地 WebGPU 真 AI 对话控制器（含参数调节 / 上下文感知 / 开新对话）
     ======================================================================== */
  // ── V30.44: 双引擎本地真 AI 模式（浏览器内置多档强模型/自定义 HF 导入 + 本机 Rust/Ollama/OpenAI 兼容接口直连） ──
  (function initLocalWebGPUAI() {
    var toggleBtn = document.getElementById('mascot-local-ai-btn');
    var panel = document.getElementById('local-ai-panel');
    var badge = document.getElementById('local-ai-badge');
    var descEl = document.getElementById('local-ai-desc');
    var noticeBoxEl = document.getElementById('local-ai-notice-box');
    var envAlertEl = document.getElementById('local-ai-env-alert');
    var controls = document.getElementById('local-ai-controls');
    var modeTabsWrap = document.getElementById('local-ai-mode-tabs');
    var browserPane = document.getElementById('local-ai-pane-browser');
    var endpointPane = document.getElementById('local-ai-pane-endpoint');
    var modelSelect = document.getElementById('local-ai-model-select');
    var customRepoRow = document.getElementById('local-ai-custom-repo-row');
    var customRepoInput = document.getElementById('local-ai-custom-repo');
    var mirrorChk = document.getElementById('local-ai-mirror');
    var startBtn = document.getElementById('local-ai-start-btn');
    var cancelBtn = document.getElementById('local-ai-cancel-btn');
    var cancelBtn2 = document.getElementById('local-ai-cancel-btn-2');
    var closePanelBtn = document.getElementById('local-ai-close-btn');
    var progWrap = document.getElementById('local-ai-progress-wrap');
    var progFill = document.getElementById('local-ai-prog-fill');
    var statusText = document.getElementById('local-ai-status-text');
    var pctText = document.getElementById('local-ai-pct');
    var abortLoadBtn = document.getElementById('local-ai-abort-load-btn');
    var loadWatchdog = null;
    var workerBlobUrl = '';
    var activeRow = document.getElementById('local-ai-active-row');
    var liveTip = document.getElementById('local-ai-live-tip');
    var newChatBtn = document.getElementById('local-ai-newchat-btn');
    var resetBtn = document.getElementById('local-ai-reset-btn');
    var stopBtn = document.getElementById('local-ai-stop-btn');
    var clearCacheBtn = document.getElementById('local-ai-clear-cache-btn');
    var clearCacheBtn2 = document.getElementById('local-ai-clear-cache-btn-2');
    var chatLogEl = document.getElementById('mascot-chat-log');
    var stopGenBtn = document.getElementById('mascot-stop-btn');
    var sendBtnEl = document.getElementById('mascot-send-btn');

    // 本机引擎 / OpenAI 兼容接口 DOM
    var apiBaseInput = document.getElementById('local-api-base');
    var apiModelInput = document.getElementById('local-api-model');
    var apiProbeBtn = document.getElementById('local-api-probe-btn');
    var apiConnectBtn = document.getElementById('local-api-connect-btn');
    var apiHintEl = document.getElementById('local-api-hint');

    // 参数与上下文监控 DOM
    var ctxWrap = document.getElementById('local-ai-ctx-wrap');
    var ctxLabel = document.getElementById('local-ai-ctx-label');
    var ctxState = document.getElementById('local-ai-ctx-state');
    var ctxFill = document.getElementById('local-ai-ctx-fill');
    var paramsBox = document.getElementById('local-ai-params');
    var paramsMini = document.getElementById('local-ai-params-mini');
    var tempSlider = document.getElementById('lai-temp');
    var tempValEl = document.getElementById('lai-temp-val');
    var autoTempChk = document.getElementById('lai-auto-temp');
    var siteSyncChk = document.getElementById('lai-site-sync');
    var promptTierSel = document.getElementById('lai-prompt-tier');
    var personaSel = document.getElementById('lai-persona');
    var qbPersonaBtn = document.getElementById('local-ai-qb-persona-btn');
    var qbPersonaMenu = document.getElementById('local-ai-qb-persona-menu');
    var qbTtsBtn = document.getElementById('local-ai-qb-tts');
    var memListEl = document.getElementById('lai-mem-list');
    var memInputEl = document.getElementById('lai-mem-input');
    var memAddBtn = document.getElementById('lai-mem-add-btn');
    var memClearBtn = document.getElementById('lai-mem-clear-btn');
    var ttsAutoChk = document.getElementById('lai-tts-auto');
    var ttsModeSel = document.getElementById('lai-tts-mode');
    var ttsWebBox = document.getElementById('lai-tts-web-box');
    var ttsWebVoiceSel = document.getElementById('lai-tts-web-voice');
    var ttsLocalBox = document.getElementById('lai-tts-local-box');
    var ttsUrlInput = document.getElementById('lai-tts-url');
    var ttsModelInput = document.getElementById('lai-tts-model');
    var ttsVoiceInput = document.getElementById('lai-tts-voice');
    var ttsTestBtn = document.getElementById('lai-tts-test-btn');
    var ttsPerPersonaChk = document.getElementById('lai-tts-per-persona');
    var ctxSlider = document.getElementById('lai-ctx');
    var ctxValEl = document.getElementById('lai-ctx-val');
    var maxTokSlider = document.getElementById('lai-maxtok');
    var maxTokValEl = document.getElementById('lai-maxtok-val');
    var topPSlider = document.getElementById('lai-topp');
    var topPValEl = document.getElementById('lai-topp-val');
    var ctxNumInput = document.getElementById('lai-ctx-num');
    var maxTokNumInput = document.getElementById('lai-maxtok-num');
    var budgetSlider = document.getElementById('lai-budget');
    var budgetNumInput = document.getElementById('lai-budget-num');
    var hwPresetsWrap = document.getElementById('lai-hw-presets');
    var resetParamsBtn = document.getElementById('lai-reset-params-btn');
    var quickBar = document.getElementById('local-ai-quickbar');
    var qbCtx = document.getElementById('local-ai-qb-ctx');
    var qbNewChat = document.getElementById('local-ai-qb-newchat');
    var qbParams = document.getElementById('local-ai-qb-params');

    if (!toggleBtn || !panel) return;

    var CFG_KEY = 'zezeze_local_ai_cfg_v4';
    var CUSTOM_REPO_KEY = 'zezeze_local_ai_custom_repo_v1';
    var API_CFG_KEY = 'zezeze_local_api_cfg_v1';
    var DEFAULT_CFG = { autoTemp: true, temperature: 0.55, maxTurns: 12, maxNewTokens: 256, ctxBudget: 4096, topP: 0.85, siteSync: true, promptTier: 'auto', persona: 'mascot', ttsAuto: false };
    var cfg = Object.assign({}, DEFAULT_CFG);
    try {
      var savedCfg = JSON.parse(localStorage.getItem(CFG_KEY) || 'null');
      if (savedCfg && typeof savedCfg === 'object') {
        if (typeof savedCfg.autoTemp === 'boolean') cfg.autoTemp = savedCfg.autoTemp;
        if (typeof savedCfg.siteSync === 'boolean') cfg.siteSync = savedCfg.siteSync;
        if (savedCfg.promptTier === 'auto' || savedCfg.promptTier === 'compact' || savedCfg.promptTier === 'standard' || savedCfg.promptTier === 'rich') cfg.promptTier = savedCfg.promptTier;
        if (savedCfg.persona === 'mascot' || savedCfg.persona === 'deepseek' || savedCfg.persona === 'claude' || savedCfg.persona === 'gemini') cfg.persona = savedCfg.persona;
        if (typeof savedCfg.ttsAuto === 'boolean') cfg.ttsAuto = savedCfg.ttsAuto;
        if (typeof savedCfg.temperature === 'number') cfg.temperature = Math.max(0.1, Math.min(1.3, savedCfg.temperature));
        if (typeof savedCfg.maxTurns === 'number') cfg.maxTurns = Math.max(1, Math.min(200, Math.round(savedCfg.maxTurns)));
        if (typeof savedCfg.maxNewTokens === 'number') cfg.maxNewTokens = Math.max(32, Math.min(4096, Math.round(savedCfg.maxNewTokens)));
        if (typeof savedCfg.ctxBudget === 'number') cfg.ctxBudget = Math.max(512, Math.min(65536, Math.round(savedCfg.ctxBudget)));
        if (typeof savedCfg.topP === 'number') cfg.topP = Math.max(0.5, Math.min(1.0, savedCfg.topP));
      }
    } catch (e) {}

    var siteAiCfg = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.siteConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig) || {};
    var apiCfg = { baseUrl: siteAiCfg.defaultEndpoint || 'http://127.0.0.1:8080/v1', model: 'local-model', preset: 'rust' };
    try {
      var savedApi = JSON.parse(localStorage.getItem(API_CFG_KEY) || 'null');
      if (savedApi && savedApi.apiKey) { delete savedApi.apiKey; localStorage.setItem(API_CFG_KEY, JSON.stringify(savedApi)); }
      if (savedApi && typeof savedApi === 'object') {
        if (typeof savedApi.baseUrl === 'string' && savedApi.baseUrl.trim()) apiCfg.baseUrl = savedApi.baseUrl.trim();
        if (typeof savedApi.model === 'string') apiCfg.model = savedApi.model.trim();
        if (typeof savedApi.preset === 'string') apiCfg.preset = savedApi.preset;
      }
    } catch (e) {}
    if (apiBaseInput) apiBaseInput.value = apiCfg.baseUrl;
    if (apiModelInput) apiModelInput.value = apiCfg.model;
    try {
      var savedCustomRepo = localStorage.getItem(CUSTOM_REPO_KEY) || '';
      if (customRepoInput && savedCustomRepo) customRepoInput.value = savedCustomRepo;
    } catch (e) {}

    var worker = null;
    var state = 'idle'; // idle | loading | ready
    var engineMode = 'browser'; // browser | endpoint
    var ACTIVE_TAB_KEY = 'zezeze_local_ai_tab_v1';
    var LAST_MODEL_KEY = 'zezeze_last_browser_model';
    var MIRROR_KEY = 'zezeze_local_ai_mirror_v1';
    if (mirrorChk) {
      try {
        var savedMir = localStorage.getItem(MIRROR_KEY);
        if (savedMir === '0' || savedMir === '1') mirrorChk.checked = (savedMir === '1');
      } catch (e) {}
      mirrorChk.addEventListener('change', function () {
        try { localStorage.setItem(MIRROR_KEY, mirrorChk.checked ? '1' : '0'); } catch (e) {}
      });
    }
    var activeTab = 'browser';
    try {
      var savedTab = localStorage.getItem(ACTIVE_TAB_KEY);
      if (savedTab === 'endpoint' || savedTab === 'browser') activeTab = savedTab;
    } catch (e) {}
    var endpointHistory = [];
    var endpointAbortCtrl = null;
    var reqSeq = 0;
    var activeBubbles = {};
    var lastTrimWarnAt = 0;
    var isMobile = /Android|iPhone|iPad|iPod|Mobile|MicroMessenger/i.test(navigator.userAgent || '');

    var AWAKEN_LINES = [
      '叮——！真·本地大模型已就绪！现在由你的本机算力驱动，不花站长一分钱服务器流量，放马过来随便聊吧～',
      '【本地大脑上线】已切换为真实大模型对话模式（严格 0 服务器消耗），有什么想聊的直接发给我！'
    ];
    var SLEEP_LINES = [
      '算力已乖乖归还！我重新切回 0 流量省电静态向导模式啦～',
      '已断开本地大模型，恢复轻量静态模式（浏览器里的已下载缓存还在，下次点我几秒就能重新唤醒）。'
    ];
    var NEWCHAT_LINES = [
      '✨ 新对话已开启！刚才的本地上下文记忆已经彻底清空啦，想聊什么新话题？',
      '🧹 脑子一键格式化完毕！现在是全新 0 负担上下文，放马过来聊点新的吧～'
    ];

    function saveCfg() {
      try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
    }
    function saveApiCfg() {
      if (apiBaseInput) apiCfg.baseUrl = apiBaseInput.value.trim();
      if (apiModelInput) apiCfg.model = apiModelInput.value.trim();
      try { localStorage.setItem(API_CFG_KEY, JSON.stringify(apiCfg)); } catch (e) {}
    }

    function switchModeTab(mode) {
      activeTab = (mode === 'endpoint') ? 'endpoint' : 'browser';
      try { localStorage.setItem(ACTIVE_TAB_KEY, activeTab); } catch (e) {}
      if (modeTabsWrap) {
        modeTabsWrap.querySelectorAll('.local-ai-mode-tab').forEach(function (btn) {
          var on = btn.getAttribute('data-ai-mode') === activeTab;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      if (browserPane) browserPane.hidden = (activeTab !== 'browser');
      if (endpointPane) endpointPane.hidden = (activeTab !== 'endpoint');
      if (activeTab === 'endpoint') {
        showEnvAlert('', false);
        if (state === 'idle') setBadge('本机引擎待接入', false);
      } else if (state === 'idle') {
        runEnvCheck();
        refreshCacheStatus();
      }
    }

    if (modeTabsWrap) {
      modeTabsWrap.querySelectorAll('.local-ai-mode-tab').forEach(function (btn) {
        btn.addEventListener('click', function () {
          switchModeTab(btn.getAttribute('data-ai-mode'));
        });
      });
    }
    if (activeTab === 'endpoint') {
      if (modeTabsWrap) {
        modeTabsWrap.querySelectorAll('.local-ai-mode-tab').forEach(function (btn) {
          var on = btn.getAttribute('data-ai-mode') === 'endpoint';
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      if (browserPane) browserPane.hidden = true;
      if (endpointPane) endpointPane.hidden = false;
    }

    var modelCardEl = document.getElementById('local-ai-model-card');
    var hasWebGpuAdapter = null; // null=未测, true=有GPU, false=仅CPU
    var MODEL_SPECS = {
      'onnx-community/Qwen3-1.7B-ONNX': {
        size: '约 1.36 GB（WASM 约 1.66 GB）',
        ram: '建议 ≥8 GB 内存 + 独立显卡 / Mac M 芯片',
        mobile: 'no',
        mobileText: '📱 手机不可跑（极易闪退/发热）',
        iq: '🧠 智商最强 · 中文自然、常识稳',
        tip: '适合电脑端主力聊天；若你的电脑没有开启 WebGPU 显卡加速，CPU 模式下出字会偏慢，可改选 Qwen3-0.6B。'
      },
      'onnx-community/Qwen2.5-1.5B-Instruct': {
        size: '约 1.17 GB（WASM 约 1.51 GB）',
        ram: '建议 ≥8 GB 内存 · 电脑核显/独显均可',
        mobile: 'no',
        mobileText: '📱 手机不建议（易内存溢出闪退）',
        iq: '🧠 智商优秀 · 风格稳健不飘',
        tip: '比 1.7B 体积略小、兼容性成熟，适合普通 Windows 笔记本或想要稳定中文对话的电脑端访客。'
      },
      'onnx-community/Qwen3-0.6B-ONNX': {
        size: '约 543 MB（WASM 约 589 MB）',
        ram: '建议 ≥4 GB 空闲内存 · 轻薄本/CPU 友好',
        mobile: 'warn',
        mobileText: '📱 手机仅旗舰机可尝鲜（仍会发热耗流量）',
        iq: '🧠 智商中等 · 轻量新一代、速度快',
        tip: '普通无独显轻薄本或 CPU 模式首选！体积不到 1.7B 的一半，日常闲聊和简单站内问答够用。'
      },
      'onnx-community/Qwen2.5-0.5B-Instruct': {
        size: '约 461 MB（WASM 约 488 MB）',
        ram: '门槛最低 · 老电脑也能跑',
        mobile: 'warn',
        mobileText: '📱 手机仅限 Wi-Fi 尝鲜（不推荐）',
        iq: '🧠 智商较弱 · 仅适合极速测试流程',
        tip: '参数量很小，偶尔会答非所问或略显机械；仅推荐用来快速验证浏览器能否跑通本地模型，正式聊天请选 1.5B / 1.7B。'
      },
      '__custom__': {
        size: '取决于所填仓库的 ONNX 权重体积',
        ram: '请按模型参数量预留约 2 倍内存/显存',
        mobile: 'warn',
        mobileText: '📱 手机请勿导入 >1B 大模型',
        iq: '🎛️ 进阶玩家自定义导入',
        tip: '填写任意包含 onnx/ 权重的 HuggingFace 仓库 ID（例如 onnx-community/Qwen3-4B-ONNX）；模型越大对显卡显存要求越高。'
      }
    };

    function renderModelGuide() {
      if (!modelCardEl || !modelSelect) return;
      var val = modelSelect.value;
      var spec = MODEL_SPECS[val] || MODEL_SPECS['__custom__'];
      var mobileCls = spec.mobile === 'no' ? 'is-no' : (spec.mobile === 'warn' ? 'is-warn' : 'is-ok');
      var warnHtml = '';
      var cardCls = 'local-ai-model-card';
      if (isMobile && (val === 'onnx-community/Qwen3-1.7B-ONNX' || val === 'onnx-community/Qwen2.5-1.5B-Instruct')) {
        cardCls += ' is-danger';
        warnHtml = '<div class="lai-mc-device-warn">🚫 检测到当前为手机/平板：该模型超过 1 GB，强行加载大概率直接闪退或耗尽流量！建议直接关掉此面板使用默认静态向导娘，或改选 Qwen3-0.6B 或在电脑端体验。</div>';
      } else if (hasWebGpuAdapter === false && (val === 'onnx-community/Qwen3-1.7B-ONNX' || val === 'onnx-community/Qwen2.5-1.5B-Instruct')) {
        cardCls += ' is-warn';
        warnHtml = '<div class="lai-mc-device-warn">⚠️ 当前未检测到 WebGPU 显卡加速（将走 CPU 兼容模式）：1.5B/1.7B 模型出字会比较慢（约 2–5 字/秒），追求流畅建议改选 Qwen3-0.6B，或开启 Chrome/Edge 图形加速。</div>';
      }
      modelCardEl.className = cardCls;
      modelCardEl.innerHTML =
        '<div class="lai-mc-head">' +
          '<span class="lai-mc-pill">📦 ' + spec.size + '</span>' +
          '<span class="lai-mc-pill is-ok">' + spec.iq + '</span>' +
          '<span class="lai-mc-pill ' + mobileCls + '">' + spec.mobileText + '</span>' +
        '</div>' +
        '<div><strong>配置要求：</strong>' + spec.ram + '</div>' +
        '<div class="lai-mc-tip"><strong>💡 选型建议：</strong>' + spec.tip + '</div>' +
        warnHtml;
    }

    if (modelSelect) {
      var restoredModel = '';
      try { restoredModel = (localStorage.getItem(LAST_MODEL_KEY) || '').trim(); } catch (e) {}
      var hasRestoredOpt = false;
      if (restoredModel) {
        for (var oi = 0; oi < modelSelect.options.length; oi++) {
          if (modelSelect.options[oi].value === restoredModel) { hasRestoredOpt = true; break; }
        }
      }
      if (hasRestoredOpt) {
        modelSelect.value = restoredModel;
      } else if (restoredModel && restoredModel !== '__custom__') {
        modelSelect.value = '__custom__';
        if (customRepoInput) customRepoInput.value = restoredModel;
      } else if (isMobile) {
        modelSelect.value = 'onnx-community/Qwen3-0.6B-ONNX';
      } else if (siteAiCfg.defaultModel && modelSelect.querySelector('option[value="' + siteAiCfg.defaultModel + '"]')) {
        modelSelect.value = siteAiCfg.defaultModel;
      }
      var persistModelChoice = function () {
        var v = modelSelect.value;
        try {
          if (v === '__custom__') {
            var cid = customRepoInput ? customRepoInput.value.trim() : '';
            if (cid) {
              localStorage.setItem(CUSTOM_REPO_KEY, cid);
              localStorage.setItem(LAST_MODEL_KEY, cid);
            } else {
              localStorage.setItem(LAST_MODEL_KEY, '__custom__');
            }
          } else if (v) {
            localStorage.setItem(LAST_MODEL_KEY, v);
          }
        } catch (e) {}
      };
      var syncCustomRepoVis = function () {
        if (customRepoRow) customRepoRow.hidden = (modelSelect.value !== '__custom__');
        renderModelGuide();
      };
      modelSelect.addEventListener('change', function () {
        persistModelChoice();
        syncCustomRepoVis();
      });
      if (customRepoInput) {
        customRepoInput.addEventListener('change', persistModelChoice);
        customRepoInput.addEventListener('blur', persistModelChoice);
      }
      syncCustomRepoVis();
    }

    if (endpointPane) {
      endpointPane.querySelectorAll('.local-api-preset-btn').forEach(function (btn) {
        if (apiCfg.preset && btn.getAttribute('data-preset') === apiCfg.preset) {
          endpointPane.querySelectorAll('.local-api-preset-btn').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
        }
        btn.addEventListener('click', function () {
          endpointPane.querySelectorAll('.local-api-preset-btn').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          var u = btn.getAttribute('data-url') || '';
          var m = btn.getAttribute('data-model') || '';
          apiCfg.preset = btn.getAttribute('data-preset') || 'custom';
          if (apiBaseInput && u) apiBaseInput.value = u;
          if (apiModelInput && m) apiModelInput.value = m;
          saveApiCfg();
        });
      });
    }
    if (apiBaseInput) {
      apiBaseInput.addEventListener('change', saveApiCfg);
      apiBaseInput.addEventListener('blur', saveApiCfg);
    }
    if (apiModelInput) {
      apiModelInput.addEventListener('change', saveApiCfg);
      apiModelInput.addEventListener('blur', saveApiCfg);
    }

    function normalizeEndpointBase(raw) {
      var u = String(raw || '').trim().replace(/\/+$/, '');
      if (!u) return '';
      if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
      return u;
    }

    function buildChatCompletionsUrl(baseUrl) {
      var u = normalizeEndpointBase(baseUrl);
      if (/\/chat\/completions$/i.test(u)) return u;
      return u + '/chat/completions';
    }

    function buildModelsUrl(baseUrl) {
      var u = normalizeEndpointBase(baseUrl);
      if (/\/chat\/completions$/i.test(u)) return u.replace(/\/chat\/completions$/i, '/models');
      return u + '/models';
    }

    function sanitizeClientTurns(turns) {
      var out = [];
      (turns || []).forEach(function (t) {
        if (!t || (t.role !== 'user' && t.role !== 'assistant')) return;
        var text = String(t.content || '').trim().slice(0, 320);
        if (!text) return;
        if (out.length === 0 && t.role !== 'user') return;
        var prev = out[out.length - 1];
        if (prev && prev.role === t.role) {
          prev.content = (prev.content + '\n' + text).slice(-320);
        } else {
          out.push({ role: t.role, content: text });
        }
      });
      return out;
    }

    var MEM_KEY = 'zezeze_ai_memory_v1';
    var TTS_CFG_KEY = 'zezeze_local_tts_cfg_v1';
    var ttsCfg = { mode: 'web', webVoice: '', url: 'http://127.0.0.1:5050/v1/audio/speech', model: 'tts-1', voice: 'zh-CN-XiaoyiNeural', perPersona: true };
    var activeAudioEl = null;
    try {
      var savedTts = JSON.parse(localStorage.getItem(TTS_CFG_KEY) || 'null');
      if (savedTts && typeof savedTts === 'object') {
        if (savedTts.mode === 'web' || savedTts.mode === 'local_api') ttsCfg.mode = savedTts.mode;
        else if (savedTts.mode === 'custom') ttsCfg.mode = 'local_api';
        if (typeof savedTts.webVoice === 'string') ttsCfg.webVoice = savedTts.webVoice;
        if (typeof savedTts.url === 'string' && savedTts.url.trim()) ttsCfg.url = savedTts.url.trim();
        if (typeof savedTts.model === 'string') ttsCfg.model = savedTts.model.trim();
        if (typeof savedTts.voice === 'string') ttsCfg.voice = savedTts.voice.trim();
        if (typeof savedTts.perPersona === 'boolean') ttsCfg.perPersona = savedTts.perPersona;
      }
    } catch (e) {}
    function saveTtsCfg() {
      try { localStorage.setItem(TTS_CFG_KEY, JSON.stringify(ttsCfg)); } catch (e) {}
    }
    function resolvePersonaTtsVoice(baseVoice, modelName, personaKey) {
      var bv = String(baseVoice || '').trim();
      var md = String(modelName || '').trim().toLowerCase();
      var pk = personaKey || cfg.persona || 'mascot';
      var edgeMap = {
        mascot: 'zh-CN-XiaoyiNeural',
        claude: 'zh-CN-XiaoxiaoNeural',
        deepseek: 'zh-CN-liaoning-XiaobeiNeural',
        gemini: 'zh-CN-shaanxi-XiaoniNeural'
      };
      var kokoroMap = {
        mascot: 'zf_xiaoyi',
        claude: 'zf_xiaoxiao',
        deepseek: 'zf_xiaobei',
        gemini: 'zf_xiaoni'
      };
      if (/Neural$/i.test(bv)) return edgeMap[pk] || bv;
      if (/^z[fm]_/i.test(bv) || md === 'kokoro') return kokoroMap[pk] || bv || 'zf_xiaoyi';
      return bv || 'zh-CN-XiaoyiNeural';
    }
    function syncTtsUI() {
      if (ttsModeSel) ttsModeSel.value = ttsCfg.mode;
      if (ttsWebBox) ttsWebBox.hidden = ttsCfg.mode !== 'web';
      if (ttsLocalBox) ttsLocalBox.hidden = ttsCfg.mode !== 'local_api';
      if (ttsUrlInput) ttsUrlInput.value = ttsCfg.url;
      if (ttsModelInput) ttsModelInput.value = ttsCfg.model;
      if (ttsVoiceInput) ttsVoiceInput.value = ttsCfg.voice;
      if (ttsPerPersonaChk) ttsPerPersonaChk.checked = ttsCfg.perPersona !== false;
      document.querySelectorAll('.lai-tts-preset').forEach(function (btn) {
        var matched = (btn.getAttribute('data-url') || '') === (ttsCfg.url || '');
        btn.classList.toggle('is-active', matched);
      });
    }
    function populateWebVoices() {
      if (!ttsWebVoiceSel || !window.speechSynthesis) return;
      var voices = window.speechSynthesis.getVoices() || [];
      var zh = voices.filter(function (v) { return /^zh/i.test(v.lang || ''); });
      var list = zh.length ? zh : voices.slice(0, 12);
      var cur = ttsCfg.webVoice || '';
      ttsWebVoiceSel.innerHTML = '<option value="">自动选择系统中文音色</option>' + list.map(function (v) {
        return '<option value="' + esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + esc(v.name) + ' (' + esc(v.lang) + ')</option>';
      }).join('');
    }
    syncTtsUI();
    if (window.speechSynthesis) {
      populateWebVoices();
      try { window.speechSynthesis.onvoiceschanged = populateWebVoices; } catch (e) {}
    }

    function stopSpeaking() {
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
      if (activeAudioEl) {
        try { activeAudioEl.pause(); activeAudioEl.src = ''; } catch (e) {}
        activeAudioEl = null;
      }
    }

    function speakAiText(rawText) {
      var text = String(rawText || '').replace(/[✨🎉🔥🧠🦀⚠️❌✅💖💢🍵🎭🔊🔇]+/g, '').trim();
      if (!text) return;
      stopSpeaking();
      if (ttsCfg.mode === 'local_api') {
        var u = String(ttsCfg.url || '').trim();
        if (!/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i.test(u)) {
          showEnvAlert('🔒 本机自定义 TTS 仅允许连接 <code>localhost</code> / <code>127.0.0.1</code> 免密服务。', true);
          return;
        }
        var reqP;
        if (u.indexOf('{text}') !== -1) {
          reqP = fetch(u.replace(/\{text\}/g, encodeURIComponent(text)), { method: 'GET' });
        } else {
          reqP = fetch(u, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: ttsCfg.model || 'tts-1', input: text, voice: (ttsCfg.perPersona !== false ? resolvePersonaTtsVoice(ttsCfg.voice, ttsCfg.model, cfg.persona) : (ttsCfg.voice || 'zh-CN-XiaoyiNeural')), response_format: 'mp3' })
          });
        }
        reqP.then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.blob();
        }).then(function (blob) {
          var objUrl = URL.createObjectURL(blob);
          var audio = new Audio(objUrl);
          activeAudioEl = audio;
          audio.onended = function () { URL.revokeObjectURL(objUrl); if (activeAudioEl === audio) activeAudioEl = null; };
          audio.onerror = function () { URL.revokeObjectURL(objUrl); };
          audio.play().catch(function () {});
        }).catch(function (err) {
          if (liveTip) liveTip.textContent = '⚠️ 本机 TTS 连接失败：' + (err && err.message ? err.message : String(err));
        });
        return;
      }
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') return;
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 1.04;
      var voices = window.speechSynthesis.getVoices() || [];
      var picked = ttsCfg.webVoice ? voices.filter(function (v) { return v.name === ttsCfg.webVoice; })[0] : null;
      if (!picked) picked = voices.filter(function (v) { return /zh-CN|zh_CN/i.test(v.lang || ''); })[0];
      if (picked) utter.voice = picked;
      window.speechSynthesis.speak(utter);
    }

    if (ttsModeSel) ttsModeSel.addEventListener('change', function () { ttsCfg.mode = ttsModeSel.value === 'local_api' ? 'local_api' : 'web'; saveTtsCfg(); syncTtsUI(); });
    if (ttsWebVoiceSel) ttsWebVoiceSel.addEventListener('change', function () { ttsCfg.webVoice = ttsWebVoiceSel.value || ''; saveTtsCfg(); });
    if (ttsUrlInput) ttsUrlInput.addEventListener('change', function () { ttsCfg.url = ttsUrlInput.value.trim(); saveTtsCfg(); });
    if (ttsModelInput) ttsModelInput.addEventListener('change', function () { ttsCfg.model = ttsModelInput.value.trim(); saveTtsCfg(); });
    if (ttsVoiceInput) ttsVoiceInput.addEventListener('change', function () { ttsCfg.voice = ttsVoiceInput.value.trim(); saveTtsCfg(); });
    if (ttsPerPersonaChk) {
      ttsPerPersonaChk.addEventListener('change', function () {
        ttsCfg.perPersona = !!ttsPerPersonaChk.checked;
        saveTtsCfg();
      });
    }
    document.querySelectorAll('.lai-tts-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ttsCfg.mode = 'local_api';
        ttsCfg.url = btn.getAttribute('data-url') || '';
        ttsCfg.model = btn.getAttribute('data-model') || '';
        ttsCfg.voice = btn.getAttribute('data-voice') || '';
        ttsCfg.perPersona = btn.getAttribute('data-per-persona') !== '0';
        saveTtsCfg();
        syncTtsUI();
      });
    });
    if (ttsTestBtn) {
      ttsTestBtn.addEventListener('click', function () {
        if (ttsUrlInput) ttsCfg.url = ttsUrlInput.value.trim();
        if (ttsModelInput) ttsCfg.model = ttsModelInput.value.trim();
        if (ttsVoiceInput) ttsCfg.voice = ttsVoiceInput.value.trim();
        if (ttsPerPersonaChk) ttsCfg.perPersona = !!ttsPerPersonaChk.checked;
        saveTtsCfg();
        var testNames = { mascot: 'zezeze 向导娘', deepseek: 'DeepSeek 娘', claude: 'Claude 娘', gemini: 'Gemini 娘' };
        var who = testNames[cfg.persona] || 'zezeze 向导娘';
        speakAiText('你好呀，我是' + who + '，现在的音色听起来是不是清亮多了？');
      });
    }
    if (ttsAutoChk) {
      ttsAutoChk.addEventListener('change', function () {
        cfg.ttsAuto = !!ttsAutoChk.checked;
        if (!cfg.ttsAuto) stopSpeaking();
        pushConfigToWorker();
      });
    }
    if (qbTtsBtn) {
      qbTtsBtn.addEventListener('click', function () {
        cfg.ttsAuto = !cfg.ttsAuto;
        if (!cfg.ttsAuto) stopSpeaking();
        pushConfigToWorker();
      });
    }

    function setPersona(p) {
      if (p !== 'mascot' && p !== 'deepseek' && p !== 'claude' && p !== 'gemini') p = 'mascot';
      cfg.persona = p;
      pushConfigToWorker();
      var pTitle = { mascot: '🎀 zezeze 向导娘', deepseek: '🐋 DeepSeek 娘', claude: '📜 Claude 娘', gemini: '✦ Gemini 娘' };
      if (liveTip && state === 'ready') liveTip.textContent = '🎭 已切换陪聊角色：' + (pTitle[p] || pTitle.mascot);
    }
    if (personaSel) personaSel.addEventListener('change', function () { setPersona(personaSel.value); });
    if (qbPersonaBtn && qbPersonaMenu) {
      qbPersonaBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var open = qbPersonaMenu.hidden;
        qbPersonaMenu.hidden = !open;
        qbPersonaBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      qbPersonaMenu.querySelectorAll('.lai-persona-opt').forEach(function (opt) {
        opt.addEventListener('click', function () {
          setPersona(opt.getAttribute('data-persona'));
          qbPersonaMenu.hidden = true;
          qbPersonaBtn.setAttribute('aria-expanded', 'false');
        });
      });
      document.addEventListener('click', function (ev) {
        if (!qbPersonaMenu.hidden && !qbPersonaMenu.contains(ev.target) && ev.target !== qbPersonaBtn) {
          qbPersonaMenu.hidden = true;
          qbPersonaBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    function loadVisitorMemories() {
      try {
        var arr = JSON.parse(localStorage.getItem(MEM_KEY) || '[]');
        return Array.isArray(arr) ? arr.filter(function (s) { return typeof s === 'string' && s.trim(); }).slice(0, 6) : [];
      } catch (e) { return []; }
    }
    function saveVisitorMemories(arr) {
      try { localStorage.setItem(MEM_KEY, JSON.stringify((arr || []).slice(0, 6))); } catch (e) {}
    }
    function renderVisitorMemories() {
      if (!memListEl) return;
      var list = loadVisitorMemories();
      if (!list.length) {
        memListEl.innerHTML = '<span class="lai-mem-empty">暂无长期记忆（聊天透露喜好会自动记录，也可手动添加）</span>';
        return;
      }
      memListEl.innerHTML = '';
      list.forEach(function (item, idx) {
        var chip = document.createElement('span');
        chip.className = 'lai-mem-chip';
        chip.textContent = item;
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'lai-mem-del';
        del.textContent = '×';
        del.title = '删除此条记忆';
        del.addEventListener('click', function () {
          var next = loadVisitorMemories();
          next.splice(idx, 1);
          saveVisitorMemories(next);
          renderVisitorMemories();
        });
        chip.appendChild(del);
        memListEl.appendChild(chip);
      });
    }
    function addVisitorMemory(note, bubEl) {
      var clean = String(note || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 48);
      if (clean.length < 2) return false;
      var list = loadVisitorMemories().filter(function (x) { return x !== clean; });
      list.unshift(clean);
      saveVisitorMemories(list.slice(0, 6));
      renderVisitorMemories();
      if (bubEl && bubEl.parentNode) {
        var sender = bubEl.parentNode.querySelector('.chat-sender');
        if (sender && !sender.querySelector('.chat-mem-pill')) {
          var pill = document.createElement('span');
          pill.className = 'chat-mem-pill';
          pill.textContent = '🧠 已记住';
          pill.title = clean;
          sender.appendChild(pill);
        }
      }
      return true;
    }
    renderVisitorMemories();
    if (memAddBtn && memInputEl) {
      memAddBtn.addEventListener('click', function () {
        if (addVisitorMemory(memInputEl.value)) memInputEl.value = '';
      });
      memInputEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          if (addVisitorMemory(memInputEl.value)) memInputEl.value = '';
        }
      });
    }
    if (memClearBtn) {
      memClearBtn.addEventListener('click', function () {
        saveVisitorMemories([]);
        renderVisitorMemories();
      });
    }

    function getTimeContextLabel() {
      var d = new Date();
      var days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      var h = d.getHours();
      var slot = h < 5 ? '深夜' : (h < 9 ? '清晨' : (h < 12 ? '上午' : (h < 14 ? '中午' : (h < 18 ? '下午' : (h < 22 ? '晚上' : '夜深')))));
      var hh = (h < 10 ? '0' : '') + h;
      var mm = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
      return days[d.getDay()] + ' ' + slot + ' ' + hh + ':' + mm;
    }

    function getVisitorMemoryPrompt(tier) {
      var list = loadVisitorMemories();
      if (!list.length) return '';
      var cap = tier === 'compact' ? 2 : (tier === 'standard' ? 4 : 6);
      return list.slice(0, cap).join('；');
    }

    function attachBubbleTtsBtn(bubEl, text) {
      if (!bubEl || !bubEl.parentNode || !text) return;
      var sender = bubEl.parentNode.querySelector('.chat-sender');
      if (!sender || sender.querySelector('.chat-tts-btn')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chat-tts-btn';
      btn.textContent = '🔊';
      btn.title = '朗读这条回复';
      btn.addEventListener('click', function () { speakAiText(text); });
      sender.appendChild(btn);
    }

    function executeAiActionTag(tag, bubEl) {
      if (!tag || !bubEl) return;
      var up = String(tag).toUpperCase();
      if (up === 'COCOA') {
        if (typeof spawnSpark === 'function') { spawnSpark('🍵'); setTimeout(function () { spawnSpark('✨'); }, 180); }
        if (typeof adjustMood === 'function') adjustMood(3, 1);
        bubEl.insertAdjacentHTML('beforeend', '<div class="chat-act-card"><span>🍵</span><span><strong>递来一杯暖呼呼的热可可</strong> · 心情 +3</span></div>');
      } else if (up === 'ART') {
        var arts = (window.ZEZEZE_DATA && Array.isArray(window.ZEZEZE_DATA.artworks)) ? window.ZEZEZE_DATA.artworks : [];
        if (arts.length) {
          var a = arts[Math.floor(Math.random() * arts.length)];
          bubEl.insertAdjacentHTML('beforeend',
            '<div class="chat-act-card">' +
              '<img class="chat-act-art-thumb" src="assets/media/gallery/' + esc(a.file) + '" alt="' + esc(a.title || '精选画作') + '">' +
              '<div class="chat-act-art-info"><strong>[' + esc(a.rarity || 'SR') + '] ' + esc(a.title || '精选画作') + '</strong><span>' + esc(a.styleTag || '星穹画廊馆藏') + '</span></div>' +
              '<a class="chat-act-link" style="margin-top:0" href="posts/comfyui-gallery.html">看图鉴 →</a>' +
            '</div>'
          );
        }
      } else if (up.indexOf('JUMP:') === 0) {
        var dest = up.slice(5).toLowerCase();
        var map = {
          gallery: { href: 'gallery.html', label: '🎴 直达抽卡大厅 →' },
          arena: { href: 'arena.html', label: '🏟 直达 AI 演武场 →' },
          works: { href: 'works.html', label: '🚀 直达自研作品 →' },
          blog: { href: 'blog.html', label: '📝 直达随笔与留言 →' }
        };
        if (map[dest]) {
          bubEl.insertAdjacentHTML('beforeend', '<div><a class="chat-act-link" href="' + map[dest].href + '">' + map[dest].label + '</a></div>');
        }
      }
      if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;
    }

    function extractActionTagClient(text) {
      var m = String(text || '').match(/\[\s*ACT\s*:\s*([A-Z]+(?::[a-z]+)?)\s*\]/i);
      return m ? m[1].trim() : '';
    }
    function extractMemoryNoteClient(text) {
      var m = String(text || '').match(/\[\s*MEM\s*:\s*([^\]\r\n]{2,48})\s*\]/i);
      return m ? m[1].trim() : '';
    }

    function extractMoodDeltaClient(text) {
      var m = String(text || '').match(/\[\s*MOOD\s*:\s*([+-]?\d+)\s*\]/i);
      if (!m) return 0;
      var n = parseInt(m[1], 10);
      if (isNaN(n)) return 0;
      return Math.max(-6, Math.min(6, n));
    }

    function applyAiMoodDelta(delta, bubEl) {
      if (!delta || typeof adjustMood !== 'function') return;
      var curMood = Number((document.getElementById('mascot-mood-val') || {}).textContent);
      if (isNaN(curMood)) curMood = 68;
      var safeDelta = delta;
      // 安全底线：AI 单次回复绝不直接把心情扣到 0 触发 404 踢人
      if (safeDelta < 0 && curMood + safeDelta < 12) {
        safeDelta = Math.min(0, 12 - curMood);
      }
      if (!safeDelta) return;
      var affGain = safeDelta > 0 ? Math.max(1, Math.round(safeDelta / 2)) : 0;
      adjustMood(safeDelta, affGain);
      if (typeof spawnSpark === 'function') spawnSpark(safeDelta > 0 ? '💖' : '💢');
      if (bubEl && bubEl.parentNode) {
        var sender = bubEl.parentNode.querySelector('.chat-sender');
        if (sender && !sender.querySelector('.chat-mood-pill')) {
          var pill = document.createElement('span');
          pill.className = 'chat-mood-pill ' + (safeDelta > 0 ? 'up' : 'down');
          pill.textContent = (safeDelta > 0 ? '💖 心情 +' : '💢 心情 ') + safeDelta;
          sender.appendChild(pill);
        }
      }
    }

    function resolvePromptTierClient(modelId) {
      if (cfg.promptTier === 'compact' || cfg.promptTier === 'standard' || cfg.promptTier === 'rich') return cfg.promptTier;
      var id = String(modelId || '').toLowerCase();
      if (/(?:0\.5b|0\.6b|0\.8b|tiny|mini|smol|135m|360m|500m|600m)/.test(id)) return 'compact';
      if (/(?:7b|8b|9b|12b|14b|20b|24b|27b|32b|70b|72b|pro|max|plus|r1|v3)/.test(id)) return 'rich';
      return 'standard';
    }

    function buildSiteContextSnapshot(tier) {
      var parts = [];
      try {
        var mRaw = JSON.parse(localStorage.getItem('zezeze_mascot_v2') || 'null');
        if (mRaw && typeof mRaw === 'object') {
          var pCnt = Number(mRaw.pats || 0);
          var aCnt = Array.isArray(mRaw.achievements) ? mRaw.achievements.length : 0;
          var trips = Number(mRaw.angryTrips || 0);
          var line = '互动档案：累计摸头 ' + pCnt + ' 次，向导成就 ' + aCnt + ' 枚';
          if (trips > 0) line += '，曾进 404 冷静室 ' + trips + ' 次';
          parts.push(line);
        }
      } catch (e) {}
      try {
        if (window.ZEZEZE_ECONOMY && typeof window.ZEZEZE_ECONOMY.getTickets === 'function') {
          parts.push('当前祈愿券余额：' + window.ZEZEZE_ECONOMY.getTickets() + ' 张');
        }
      } catch (e) {}
      try {
        var st = JSON.parse(localStorage.getItem('zezeze_owner_status_cache') || 'null');
        if (st && st.label) {
          parts.push('站长当前在线状态：' + st.label + (st.note ? '（' + String(st.note).slice(0, 28) + '）' : ''));
        }
      } catch (e) {}
      try {
        var gs = JSON.parse(localStorage.getItem('zezeze_gacha_state_v1') || 'null');
        if (gs && typeof gs === 'object') {
          var pulls = Number(gs.totalPulls || gs.pulls || 0);
          var unlockedCnt = Array.isArray(gs.unlocked) ? gs.unlocked.length : (gs.unlocked && typeof gs.unlocked === 'object' ? Object.keys(gs.unlocked).length : 0);
          if (pulls > 0 || unlockedCnt > 0) {
            parts.push('抽卡大厅记录：已祈愿 ' + pulls + ' 抽，已点亮 ' + unlockedCnt + ' 幅图鉴画作');
          }
        }
      } catch (e) {}
      try {
        var gh = JSON.parse(localStorage.getItem('zezeze_gacha_history_v1') || 'null');
        if (Array.isArray(gh) && gh.length) {
          var latest = gh[0];
          if (latest && (latest.title || latest.name)) {
            parts.push('最近一抽抽到：' + (latest.rarity ? '[' + latest.rarity + '] ' : '') + (latest.title || latest.name));
          }
        }
      } catch (e) {}
      try {
        var cf = JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}') || {};
        if (cf.lastArenaResult && cf.lastArenaResult.outcome) {
          var ar = cf.lastArenaResult;
          var extra = (ar.winSide ? ar.winSide + '获胜' : '') + (ar.mvpName ? '，MVP 为 ' + ar.mvpName : '');
          if (ar.outcome === 'win') {
            parts.push('最近 AI 演武场：押注猜中赢返 +' + ar.payout + ' 张券' + (extra ? '（' + extra + '）' : ''));
          } else if (ar.outcome === 'lose') {
            parts.push('最近 AI 演武场：押注 ' + ar.stake + ' 张券毒奶翻车' + (extra ? '（' + extra + '）' : ''));
          } else if (ar.outcome === 'watch' && extra) {
            parts.push('最近 AI 演武场观战：' + extra);
          }
        }
        var badges = [];
        if (cf.goldenSkin) badges.push('已破案解锁向导娘限定金皮');
        if (cf.terminalHacker) badges.push('曾触发 ~ 极客终端彩蛋');
        if (Array.isArray(cf.evidence) && cf.evidence.length) badges.push('已收集侦探证物 ' + cf.evidence.length + ' 件');
        if (badges.length) parts.push('隐藏彩蛋：' + badges.join('，'));
      } catch (e) {}
      if (tier === 'compact') {
        // 0.5B-0.6B 精简模式：仅保留最核心 2 条（祈愿券 + 最近演武场/抽卡），防止撑爆小模型注意力
        return parts.slice(0, 2).join('；').slice(0, 72);
      }
      if (tier === 'standard') {
        return parts.slice(0, 4).join('；').slice(0, 150);
      }
      return parts.join('；');
    }

    function collectPreWakeTurns() {
      if (!chatLogEl) return [];
      var raw = [];
      var rows = chatLogEl.querySelectorAll('.chat-row');
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var isU = r.classList.contains('is-user');
        var isB = r.classList.contains('is-bot');
        if (!isU && !isB) continue;
        var tagEl = r.querySelector('.chat-ai-tag');
        var tagTxt = tagEl ? String(tagEl.textContent || '') : '';
        if (/静态模式|新对话/.test(tagTxt)) continue;
        var msgEl = r.querySelector('.chat-msg');
        if (msgEl && msgEl.classList.contains('is-err')) continue;
        var bub = r.querySelector('.chat-bubble');
        if (!bub) continue;
        var clone = bub.cloneNode(true);
        clone.querySelectorAll('.chat-cta-wrap, .chat-ach-toast').forEach(function (n) { n.remove(); });
        var txt = String(clone.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt === '思考中…' || /^[⚠️❌✅🔌🧹🎭]/.test(txt)) continue;
        raw.push({ role: isU ? 'user' : 'assistant', content: txt.slice(0, 260) });
      }
      var clean = sanitizeClientTurns(raw);
      if (clean.length && clean[clean.length - 1].role === 'user') clean.pop();
      return clean.slice(-8);
    }

    function stripThinkClient(text) {
      return String(text || '')
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/<think>[\s\S]*$/gi, '')
        .replace(/\[\s*(?:MOOD|ACT|MEM)\s*:[^\]\n]*\]/gi, '')
        .replace(/\[\s*(?:M(?:O(?:O(?:D(?::[^\]]*)?)?)?|E(?:M(?::[^\]]*)?)?)?|A(?:C(?:T(?::[^\]]*)?)?)?)?$/i, '')
        .trim();
    }

    function computeEndpointCtxStats(trimmed) {
      var maxMsgs = cfg.maxTurns * 2;
      var usedMsgs = endpointHistory.length;
      var usedTurns = Math.ceil(usedMsgs / 2);
      var joined = endpointHistory.map(function (m) { return m.content || ''; }).join('\n');
      var estTokens = usedMsgs ? Math.round(joined.length * 1.15) + usedMsgs * 8 + 120 : 0;
      var maxBudget = cfg.ctxBudget || 4096;
      var turnPct = Math.round((usedMsgs / Math.max(1, maxMsgs)) * 100);
      var tokPct = usedMsgs ? Math.round((estTokens / Math.max(1, maxBudget - cfg.maxNewTokens)) * 100) : 0;
      var pct = Math.min(100, Math.max(turnPct, tokPct));
      return {
        usedMsgs: usedMsgs,
        maxMsgs: maxMsgs,
        usedTurns: usedTurns,
        maxTurns: cfg.maxTurns,
        estTokens: estTokens,
        maxTokensBudget: maxBudget,
        pct: pct,
        isNearFull: pct >= 75 && pct < 100,
        isFull: pct >= 100 || !!trimmed,
        trimmed: !!trimmed
      };
    }

    function syncParamUI() {
      if (autoTempChk) autoTempChk.checked = !!cfg.autoTemp;
      if (siteSyncChk) siteSyncChk.checked = cfg.siteSync !== false;
      if (promptTierSel) promptTierSel.value = cfg.promptTier || 'auto';
      if (personaSel) personaSel.value = cfg.persona || 'mascot';
      var pLabels = { mascot: '🎀 向导娘 ▾', deepseek: '🐋 DeepSeek娘 ▾', claude: '📜 Claude娘 ▾', gemini: '✦ Gemini娘 ▾' };
      if (qbPersonaBtn) qbPersonaBtn.textContent = pLabels[cfg.persona || 'mascot'] || pLabels.mascot;
      if (qbPersonaMenu) {
        qbPersonaMenu.querySelectorAll('.lai-persona-opt').forEach(function (opt) {
          opt.classList.toggle('is-active', opt.getAttribute('data-persona') === (cfg.persona || 'mascot'));
        });
      }
      if (ttsAutoChk) ttsAutoChk.checked = !!cfg.ttsAuto;
      if (qbTtsBtn) {
        qbTtsBtn.classList.toggle('is-on', !!cfg.ttsAuto);
        qbTtsBtn.textContent = cfg.ttsAuto ? '🔊 朗读中' : '🔇 朗读';
      }
      if (tempSlider) tempSlider.value = String(cfg.temperature);
      if (tempValEl) tempValEl.textContent = cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2);
      if (ctxSlider) ctxSlider.value = String(Math.min(120, cfg.maxTurns));
      if (ctxNumInput) ctxNumInput.value = String(cfg.maxTurns);
      if (ctxValEl) ctxValEl.textContent = cfg.maxTurns + ' 轮';
      if (maxTokSlider) maxTokSlider.value = String(Math.min(2048, cfg.maxNewTokens));
      if (maxTokNumInput) maxTokNumInput.value = String(cfg.maxNewTokens);
      if (maxTokValEl) maxTokValEl.textContent = cfg.maxNewTokens + ' tok';
      if (budgetSlider) budgetSlider.value = String(Math.min(32768, cfg.ctxBudget || 4096));
      if (budgetNumInput) budgetNumInput.value = String(cfg.ctxBudget || 4096);
      if (topPSlider) topPSlider.value = String(cfg.topP);
      if (topPValEl) topPValEl.textContent = cfg.topP.toFixed(2);
      if (paramsMini) {
        paramsMini.textContent =
          '温度: ' + (cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2)) +
          ' · 上下文: ' + cfg.maxTurns + ' 轮 / ' + Math.round((cfg.ctxBudget || 4096) / 1024) + 'K · 长度: ' + cfg.maxNewTokens;
      }
    }

    function pushConfigToWorker() {
      saveCfg();
      syncParamUI();
      if (window._ZEZEZE_SYNC_WING_AI && state === 'ready') window._ZEZEZE_SYNC_WING_AI({ ready: true, tempLabel: cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2) });
      if (engineMode === 'browser' && worker && state === 'ready') {
        worker.postMessage({ type: 'update_config', config: Object.assign({}, cfg) });
      } else if (engineMode === 'endpoint' && state === 'ready') {
        var trimmed = false;
        if (endpointHistory.length > cfg.maxTurns * 2) {
          endpointHistory = sanitizeClientTurns(endpointHistory.slice(-(cfg.maxTurns * 2)));
          trimmed = true;
        }
        renderCtxStats(computeEndpointCtxStats(trimmed));
      }
    }

    function renderCtxStats(s) {
      if (!s) return;
      var pct = Math.max(0, Math.min(100, s.pct || 0));
      var labelTxt = '上下文记忆：' + s.usedTurns + ' / ' + s.maxTurns + ' 轮 · 约 ' + s.estTokens + ' / ' + s.maxTokensBudget + ' tok';
      if (ctxLabel) ctxLabel.textContent = labelTxt;
      if (ctxFill) ctxFill.style.width = pct + '%';
      if (ctxWrap) {
        ctxWrap.classList.toggle('is-warn', !!s.isNearFull && !s.isFull);
        ctxWrap.classList.toggle('is-full', !!s.isFull);
      }
      if (ctxState) {
        if (s.isFull) ctxState.textContent = s.trimmed ? '已满·已自动遗忘最早一轮' : '已达上限·建议开新对话';
        else if (s.isNearFull) ctxState.textContent = '快满了 (' + pct + '%)';
        else ctxState.textContent = pct === 0 ? '空白' : '充裕 (' + pct + '%)';
      }
      if (quickBar) {
        quickBar.classList.toggle('is-warn', !!s.isNearFull && !s.isFull);
        quickBar.classList.toggle('is-full', !!s.isFull);
      }
      if (qbCtx) {
        if (s.isFull) qbCtx.textContent = '⚠️ 记忆已满 ' + s.usedTurns + '/' + s.maxTurns + ' 轮（自动遗忘旧对话）';
        else if (s.isNearFull) qbCtx.textContent = '🟠 记忆快满 ' + s.usedTurns + '/' + s.maxTurns + ' 轮 (' + pct + '%)';
        else qbCtx.textContent = '🧠 记忆 ' + s.usedTurns + '/' + s.maxTurns + ' 轮 (' + pct + '%)';
      }
      if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: state === 'ready', ctx: s, tempLabel: cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2) });
      if (s.trimmed && liveTip && Date.now() - lastTrimWarnAt > 8000) {
        lastTrimWarnAt = Date.now();
        liveTip.textContent = '⚠️ 上下文已满，已自动滑窗遗忘最早的对话（点「✨ 开新对话」可彻底清空）';
      }
    }

    syncParamUI();

    if (tempSlider) {
      tempSlider.addEventListener('input', function () {
        cfg.temperature = Number(tempSlider.value);
        cfg.autoTemp = false;
        pushConfigToWorker();
      });
    }
    if (autoTempChk) {
      autoTempChk.addEventListener('change', function () {
        cfg.autoTemp = !!autoTempChk.checked;
        pushConfigToWorker();
      });
    }
    if (siteSyncChk) {
      siteSyncChk.addEventListener('change', function () {
        cfg.siteSync = !!siteSyncChk.checked;
        pushConfigToWorker();
      });
    }
    if (promptTierSel) {
      promptTierSel.addEventListener('change', function () {
        cfg.promptTier = promptTierSel.value || 'auto';
        pushConfigToWorker();
      });
    }
    if (ctxSlider) {
      ctxSlider.addEventListener('input', function () {
        cfg.maxTurns = Number(ctxSlider.value);
        pushConfigToWorker();
      });
    }
    if (maxTokSlider) {
      maxTokSlider.addEventListener('input', function () {
        cfg.maxNewTokens = Number(maxTokSlider.value);
        pushConfigToWorker();
      });
    }
    if (topPSlider) {
      topPSlider.addEventListener('input', function () {
        cfg.topP = Number(topPSlider.value);
        pushConfigToWorker();
      });
    }
    if (resetParamsBtn) {
      resetParamsBtn.addEventListener('click', function () {
        cfg = Object.assign({}, DEFAULT_CFG);
        pushConfigToWorker();
      });
    }
    if (ctxNumInput) {
      ctxNumInput.addEventListener('change', function () {
        var v = Math.round(Number(ctxNumInput.value) || 12);
        cfg.maxTurns = Math.max(1, Math.min(200, v));
        pushConfigToWorker();
      });
    }
    if (maxTokNumInput) {
      maxTokNumInput.addEventListener('change', function () {
        var v = Math.round(Number(maxTokNumInput.value) || 256);
        cfg.maxNewTokens = Math.max(32, Math.min(4096, v));
        pushConfigToWorker();
      });
    }
    if (budgetSlider) {
      budgetSlider.addEventListener('input', function () {
        cfg.ctxBudget = Math.max(512, Math.min(65536, Math.round(Number(budgetSlider.value) || 4096)));
        pushConfigToWorker();
      });
    }
    if (budgetNumInput) {
      budgetNumInput.addEventListener('change', function () {
        cfg.ctxBudget = Math.max(512, Math.min(65536, Math.round(Number(budgetNumInput.value) || 4096)));
        pushConfigToWorker();
      });
    }
    if (hwPresetsWrap) {
      hwPresetsWrap.querySelectorAll('.lai-hw-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          hwPresetsWrap.querySelectorAll('.lai-hw-btn').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          cfg.maxTurns = Number(btn.getAttribute('data-turns')) || 12;
          cfg.maxNewTokens = Number(btn.getAttribute('data-maxtok')) || 256;
          cfg.ctxBudget = Number(btn.getAttribute('data-budget')) || 4096;
          pushConfigToWorker();
        });
      });
    }

    function setGenBusy(busy) {
      if (stopGenBtn) stopGenBtn.hidden = !busy;
      if (sendBtnEl) sendBtnEl.hidden = !!busy;
    }
    if (stopGenBtn) {
      stopGenBtn.addEventListener('click', function () {
        if (engineMode === 'browser' && worker && state === 'ready') {
          worker.postMessage({ type: 'abort' });
        } else if (engineMode === 'endpoint' && endpointAbortCtrl) {
          try { endpointAbortCtrl.abort(); } catch (e) {}
        }
      });
    }
    function setBadge(txt, ready) {
      if (!badge) return;
      badge.textContent = txt;
      badge.classList.toggle('is-ready', !!ready);
    }
    function showEnvAlert(htmlMsg, isErr) {
      if (!envAlertEl) return;
      if (!htmlMsg) {
        envAlertEl.hidden = true;
        envAlertEl.innerHTML = '';
        envAlertEl.classList.remove('is-err');
        return;
      }
      envAlertEl.innerHTML = htmlMsg;
      envAlertEl.classList.toggle('is-err', !!isErr);
      envAlertEl.hidden = false;
    }
    function runEnvCheck() {
      if (activeTab === 'endpoint') {
        showEnvAlert('', false);
        return;
      }
      if (location.protocol === 'file:') {
        setBadge('需 HTTP/上线运行', false);
        showEnvAlert('⚠️ 检测到你是直接双击本地 HTML 文件打开（file://），浏览器会拦截内置 ONNX 线程；可切换到上方「🦀 本机引擎 (Rust/Ollama)」或部署后使用。', true);
        if (startBtn) startBtn.disabled = true;
        return;
      }
      if (startBtn) startBtn.disabled = false;
      if (isMobile) {
        setBadge('移动端不建议', false);
        showEnvAlert('⚠️ 检测到当前为手机/平板设备：加载内置大模型容易发热或内存不足，建议在电脑端使用，或切换到「🦀 本机引擎 (Rust/Ollama)」。', false);
        return;
      }
      if (!navigator.gpu || typeof navigator.gpu.requestAdapter !== 'function') {
        hasWebGpuAdapter = false;
        renderModelGuide();
        setBadge('CPU 兼容模式', false);
        showEnvAlert('⚠️ 当前浏览器未开放 WebGPU 接口：点确认后将自动以 <strong>CPU (WASM) 兼容模式</strong>运行；如需高速大参数模型，推荐用新版 Chrome/Edge 开启图形加速，或切换到「🦀 本机引擎」直连 Rust/Ollama。', false);
        return;
      }
      Promise.resolve()
        .then(function () { return navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); })
        .then(function (ad) { return ad || navigator.gpu.requestAdapter(); })
        .then(function (adapter) {
        if (!adapter) {
          hasWebGpuAdapter = false;
          renderModelGuide();
          setBadge('WebGPU 被拦截 · 可用 CPU', false);
          showEnvAlert('⚠️ 浏览器未放行 WebGPU 显卡适配器（即使已开「图形加速」，Chrome/Edge 也可能因显卡驱动黑名单或 ANGLE 后端拦截 WebGPU）。<strong>两步修复：</strong>地址栏打开 <code>chrome://flags/#enable-unsafe-webgpu</code>（Edge 为 <code>edge://flags/#enable-unsafe-webgpu</code>）设为 Enabled 并重启浏览器；或直接点下方走 <strong>CPU (WASM) 模式</strong> / 切右侧「🦀 本机引擎」跑满独显。', false);
        } else {
          hasWebGpuAdapter = true;
          renderModelGuide();
          showEnvAlert('', false);
        }
      }).catch(function () {
        setBadge('无 GPU · 可用 CPU', false);
        showEnvAlert('⚠️ WebGPU 检测受限，点下方按钮将自动切换为 <strong>CPU (WASM) 兼容模式</strong>。', false);
      });
    }

    var cacheMgrEl = document.getElementById('local-ai-cache-mgr');
    var cacheListEl = document.getElementById('local-ai-cache-list');
    var clearAllBtn = document.getElementById('local-ai-clear-all-btn');
    var permClearChatBtn = document.getElementById('mascot-clear-chat-btn');
    var currentLoadedModelId = '';

    function extractRepoFromUrl(url) {
      var m = String(url || '').match(/https?:\/\/[^/]+\/([^/]+\/[^/]+)\/(?:resolve|raw)\//i);
      return m ? m[1] : '其他缓存文件';
    }

    function deleteSingleModelCache(repoId) {
      if (!window.caches || typeof window.caches.keys !== 'function') return;
      var unloadedActive = false;
      if (state === 'ready' && engineMode === 'browser' && currentLoadedModelId === repoId) {
        stopAndUnload();
        unloadedActive = true;
      }
      window.caches.keys().then(function (keys) {
        var targets = keys.filter(function (k) {
          return !k.startsWith('zezeze-') && /transformers|huggingface|onnx|webgpu|hf/i.test(k);
        });
        if (targets.indexOf('transformers-cache') === -1) targets.push('transformers-cache');
        return Promise.all(targets.map(function (k) {
          return window.caches.open(k).then(function (cache) {
            return cache.keys().then(function (reqs) {
              var dels = reqs.filter(function (req) {
                return extractRepoFromUrl(req.url) === repoId;
              }).map(function (req) { return cache.delete(req); });
              return Promise.all(dels);
            });
          }).catch(function () {});
        }));
      }).then(function () {
        refreshCacheStatus();
        var b = createStreamingBotBubble(true);
        if (b) b.textContent = '✅ 已单独卸载模型「' + repoId + '」的本地缓存（其他已缓存模型已保留）' + (unloadedActive ? '，已切回静态模式～' : '～');
      }).catch(function () { refreshCacheStatus(); });
    }

    function refreshCacheStatus() {
      if (!window.caches || typeof window.caches.keys !== 'function') return;
      window.caches.keys().then(function (allKeys) {
        var targets = allKeys.filter(function (k) {
          return !k.startsWith('zezeze-') && /transformers|huggingface|onnx|webgpu|hf/i.test(k);
        });
        if (!targets.length) {
          if (clearCacheBtn) clearCacheBtn.hidden = true;
          if (cacheMgrEl) cacheMgrEl.hidden = true;
          if (state === 'idle' && activeTab === 'browser' && startBtn && location.protocol !== 'file:') {
            startBtn.textContent = '🚀 确认下载并唤醒真 AI';
            if (!isMobile) setBadge('未下载 · 0 流量', false);
            if (window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(false);
          }
          return;
        }
        var grouped = {};
        return Promise.all(targets.map(function (k) {
          return window.caches.open(k).then(function (cache) {
            return cache.keys().then(function (reqs) {
              return Promise.all(reqs.map(function (req) {
                var repo = extractRepoFromUrl(req.url);
                if (!grouped[repo]) grouped[repo] = { files: 0, bytes: 0 };
                grouped[repo].files += 1;
                return cache.match(req).then(function (resp) {
                  var cl = resp && resp.headers && Number(resp.headers.get('content-length'));
                  if (cl > 0) grouped[repo].bytes += cl;
                }).catch(function () {});
              }));
            });
          }).catch(function () {});
        })).then(function () {
          var repos = Object.keys(grouped);
          var hasFiles = repos.length > 0;
          if (clearCacheBtn) clearCacheBtn.hidden = !hasFiles;
          if (cacheMgrEl) cacheMgrEl.hidden = !hasFiles;
          if (cacheListEl) {
            cacheListEl.innerHTML = '';
            repos.forEach(function (repo) {
              var info = grouped[repo];
              var mbTxt = info.bytes > 0 ? (' · ' + (info.bytes / 1048576).toFixed(1) + ' MB') : '';
              var row = document.createElement('div');
              row.className = 'local-ai-cache-item';
              var nameSpan = document.createElement('span');
              nameSpan.className = 'local-ai-cache-name';
              nameSpan.title = repo;
              nameSpan.textContent = repo;
              var metaSpan = document.createElement('span');
              metaSpan.className = 'local-ai-cache-meta';
              metaSpan.textContent = '(' + info.files + ' 文件' + mbTxt + ')';
              nameSpan.appendChild(metaSpan);
              var delBtn = document.createElement('button');
              delBtn.type = 'button';
              delBtn.className = 'local-ai-act danger';
              delBtn.textContent = '🗑 仅删此模型';
              delBtn.addEventListener('click', function () { deleteSingleModelCache(repo); });
              row.appendChild(nameSpan);
              row.appendChild(delBtn);
              cacheListEl.appendChild(row);
            });
          }
          if (hasFiles && state === 'idle' && activeTab === 'browser' && startBtn && location.protocol !== 'file:') {
            startBtn.textContent = '⚡ 从本地缓存唤醒 / 切换模型';
            setBadge('已缓存 ' + repos.length + ' 个模型', true);
            if (window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(true);
          } else if (!hasFiles && state === 'idle' && activeTab === 'browser' && startBtn && location.protocol !== 'file:') {
            startBtn.textContent = '🚀 确认下载并唤醒真 AI';
            if (!isMobile) setBadge('未下载 · 0 流量', false);
            if (window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(false);
          }
        });
      }).catch(function () {});
    }

    if (clearAllBtn) clearAllBtn.addEventListener('click', clearLocalModelCache);
    if (permClearChatBtn) {
      permClearChatBtn.addEventListener('click', function () {
        if (state === 'ready') {
          startNewChat();
        } else {
          if (chatLogEl) chatLogEl.innerHTML = '';
          var b = createStreamingBotBubble(true, '🧹 已清屏');
          if (b) b.textContent = '✨ 对话记录已清空！当前是 0 流量静态模式，想聊点什么或去哪个板块都可以直接问我～';
        }
      });
    }

    function clearLocalModelCache() {
      stopAndUnload();
      panel.hidden = true;
      var finishClear = function () {
        setBadge('缓存已清空 · 0 流量', false);
        if (window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(false);
        if (clearCacheBtn) clearCacheBtn.hidden = true;
        if (startBtn) startBtn.textContent = '🚀 确认下载并唤醒真 AI';
        var b = createStreamingBotBubble(true);
        if (b) b.textContent = '✅ 已彻底删除本机浏览器中的本地 AI 模型缓存！硬盘空间已释放，现已恢复 0 流量静态模式～';
      };
      if (window.caches && typeof window.caches.keys === 'function') {
        window.caches.keys().then(function (keys) {
          var targets = keys.filter(function (k) {
            return !k.startsWith('zezeze-') && /transformers|huggingface|onnx|webgpu|hf/i.test(k);
          });
          if (targets.indexOf('transformers-cache') === -1) targets.push('transformers-cache');
          return Promise.all(targets.map(function (k) { return window.caches.delete(k); }));
        }).then(finishClear).catch(finishClear);
      } else {
        finishClear();
      }
    }

    function createStreamingBotBubble(isStaticNotice, customTag) {
      if (!chatLogEl) return null;
      var row = document.createElement('div');
      row.className = 'chat-row is-bot';
      row.innerHTML =
        '<div class="chat-ava" aria-hidden="true"><img src="assets/brand/mascot-live.webp" alt="zezeze 向导娘"></div>' +
        '<div class="chat-msg is-bot">' +
          '<div class="chat-sender">zezeze 向导娘 <span class="chat-ai-tag">' + (customTag || (isStaticNotice ? '💤 静态模式' : '🧠 本地 AI')) + '</span></div>' +
          '<div class="chat-bubble">思考中…</div>' +
        '</div>';
      chatLogEl.appendChild(row);
      chatLogEl.scrollTop = chatLogEl.scrollHeight;
      return row.querySelector('.chat-bubble');
    }

    function startNewChat() {
      if (typeof stopSpeaking === 'function') stopSpeaking();
      if (engineMode === 'browser' && worker && state === 'ready') {
        worker.postMessage({ type: 'reset' });
      } else if (engineMode === 'endpoint' && state === 'ready') {
        if (endpointAbortCtrl) { try { endpointAbortCtrl.abort(); } catch (e) {} }
        endpointHistory = (cfg.siteSync !== false) ? collectPreWakeTurns() : [];
        renderCtxStats(computeEndpointCtxStats(false));
      }
      if (chatLogEl) chatLogEl.innerHTML = '';
      var line = NEWCHAT_LINES[Math.floor(Math.random() * NEWCHAT_LINES.length)];
      var b = createStreamingBotBubble(false, '✨ 新对话');
      if (b) b.textContent = line;
      if (liveTip) liveTip.textContent = '✨ 已开启全新对话，本地上下文记忆已清零';
    }

    function stopAndUnload() {
      if (typeof stopSpeaking === 'function') stopSpeaking();
      if (loadWatchdog) { clearTimeout(loadWatchdog); loadWatchdog = null; }
      if (worker) {
        try { worker.terminate(); } catch (e) {}
        worker = null;
      }
      if (workerBlobUrl) {
        try { URL.revokeObjectURL(workerBlobUrl); } catch (e) {}
        workerBlobUrl = '';
      }
      if (endpointAbortCtrl) {
        try { endpointAbortCtrl.abort(); } catch (e) {}
        endpointAbortCtrl = null;
      }
      endpointHistory = [];
      currentLoadedModelId = '';
      state = 'idle';
      setGenBusy(false);
      activeBubbles = {};
      toggleBtn.classList.remove('is-ready');
      toggleBtn.textContent = '🧠 本地 AI';
      setBadge('未加载 · 0 流量', false);
      if (modeTabsWrap) modeTabsWrap.hidden = false;
      if (controls) controls.hidden = false;
      if (noticeBoxEl) noticeBoxEl.hidden = false;
      if (progWrap) progWrap.hidden = true;
      if (activeRow) activeRow.hidden = true;
      if (quickBar) quickBar.hidden = true;
      if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: false });
      if (progFill) progFill.style.width = '0%';
      if (pctText) pctText.textContent = '0%';
    }

    toggleBtn.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      if (chatLogEl) requestAnimationFrame(function () { chatLogEl.scrollTop = chatLogEl.scrollHeight; });
      if (!panel.hidden) refreshCacheStatus();
      if (!panel.hidden && state === 'idle') {
        if (noticeBoxEl) noticeBoxEl.hidden = false;
        runEnvCheck();
      }
    });

    if (cancelBtn) cancelBtn.addEventListener('click', function () { panel.hidden = true; });
    if (cancelBtn2) cancelBtn2.addEventListener('click', function () { panel.hidden = true; });
    if (closePanelBtn) closePanelBtn.addEventListener('click', function () { panel.hidden = true; });
    if (qbNewChat) qbNewChat.addEventListener('click', startNewChat);
    if (newChatBtn) newChatBtn.addEventListener('click', startNewChat);
    if (qbParams) {
      qbParams.addEventListener('click', function () {
        panel.hidden = false;
        if (paramsBox) paramsBox.open = true;
        refreshCacheStatus();
      });
    }

    // ── 模式 A：浏览器内置 ONNX 模型加载 ──
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        if (state === 'loading' || state === 'ready') return;
        if (location.protocol === 'file:') return;

        var chosenModel = (modelSelect && modelSelect.value) ? modelSelect.value : 'onnx-community/Qwen3-1.7B-ONNX';
        if (chosenModel === '__custom__') {
          var customId = customRepoInput ? customRepoInput.value.trim() : '';
          if (!customId || customId.indexOf('/') === -1) {
            showEnvAlert('❌ 请先输入合法的 HuggingFace ONNX 仓库 ID（格式如 <code>onnx-community/Qwen3-1.7B-ONNX</code>）。', true);
            return;
          }
          chosenModel = customId;
          try { localStorage.setItem(CUSTOM_REPO_KEY, customId); } catch (e) {}
        }

        engineMode = 'browser';
        state = 'loading';
        if (modeTabsWrap) modeTabsWrap.hidden = true;
        if (controls) controls.hidden = true;
        if (progWrap) progWrap.hidden = false;
        if (activeRow) activeRow.hidden = true;
        setBadge('下载 / 编译中…', false);
        showEnvAlert('', false);
        if (noticeBoxEl) noticeBoxEl.hidden = true;
        if (descEl) descEl.hidden = true;
        if (statusText) statusText.textContent = '正在拉取本地推理线程脚本…';
        if (progFill) progFill.style.width = '4%';
        if (pctText) pctText.textContent = '4%';

        function fetchTextWithTimeout(url, ms) {
          var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
          var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, ms) : null;
          return fetch(url, ctrl ? { signal: ctrl.signal, cache: 'force-cache' } : { cache: 'force-cache' })
            .then(function (r) {
              if (tid) clearTimeout(tid);
              if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
              return r.text();
            }, function (err) {
              if (tid) clearTimeout(tid);
              throw err;
            });
        }

        function resolveWorkerCode() {
          var relUrl = 'assets/js/local-ai-worker.js?v=30.44';
          var mirrorUrl = 'https://zezeze-blog.pages.dev/assets/js/local-ai-worker.js?v=30.44';
          var cacheHit = (typeof caches !== 'undefined' && caches.match)
            ? caches.match(relUrl).then(function (r) { return r && r.ok ? r.text() : null; }).catch(function () { return null; })
            : Promise.resolve(null);
          return cacheHit.then(function (code) {
            if (code && code.indexOf('worker_booted') !== -1) return { code: code, source: '本地缓存' };
            return fetchTextWithTimeout(relUrl, 6000)
              .then(function (txt) { return { code: txt, source: '主站' }; })
              .catch(function () {
                if (state === 'loading' && statusText) statusText.textContent = '主站线程脚本响应较慢，正自动切换 Cloudflare 镜像…';
                return fetchTextWithTimeout(mirrorUrl, 8000)
                  .then(function (txt) { return { code: txt, source: 'Cloudflare 镜像' }; });
              });
          });
        }

        function attachAndStartWorker(w, srcLabel) {
          if (state !== 'loading') {
            try { w.terminate(); } catch (_) {}
            return;
          }
          worker = w;
          var workerBooted = false;
          if (statusText) statusText.textContent = '线程脚本已就绪（' + srcLabel + '），正在唤醒独立线程…';
          if (progFill) progFill.style.width = '6%';
          if (pctText) pctText.textContent = '6%';

          worker.addEventListener('error', function (ev) {
            var errMsg = (ev && ev.message) ? ev.message : '推理线程脚本加载异常（可能是 CDN 被拦截或缓存损坏）';
            stopAndUnload();
            setBadge('线程启动失败', false);
            showEnvAlert('❌ 本地 AI 线程异常：' + errMsg + '。请点 Ctrl+F5 强制刷新页面，或检查网络是否能访问 jsDelivr/UNPKG。', true);
          });
          worker.addEventListener('messageerror', function () {
            stopAndUnload();
            setBadge('通信异常', false);
            showEnvAlert('❌ 本地 AI 线程消息解析失败，请重试。', true);
          });
          if (loadWatchdog) clearTimeout(loadWatchdog);
          loadWatchdog = setTimeout(function () {
            if (state === 'loading') {
              stopAndUnload();
              setBadge('连接超时', false);
              showEnvAlert('⏱️ 推理线程唤醒超时（来源：' + srcLabel + '）。请按 Ctrl+F5 强刷后重试，或切到右侧「🦀 本机引擎」直连本机模型。', true);
            }
          }, 18000);

          worker.addEventListener('message', function (ev) {
            var d = ev.data || {};
            if (d.type === 'worker_booted') {
              if (workerBooted) return;
              workerBooted = true;
              if (workerBlobUrl) {
                try { URL.revokeObjectURL(workerBlobUrl); } catch (_) {}
                workerBlobUrl = '';
              }
              if (progFill) progFill.style.width = '8%';
              if (pctText) pctText.textContent = '8%';
              if (statusText) statusText.textContent = '推理线程已启动，正在连接引擎 CDN…';
              if (loadWatchdog) clearTimeout(loadWatchdog);
              loadWatchdog = setTimeout(function () {
                if (state === 'loading') {
                  stopAndUnload();
                  setBadge('引擎拉取超时', false);
                  showEnvAlert('⏱️ 拉取 Transformers.js 引擎超过 45 秒无响应（4 个 CDN 均被拦截或网络超时）。请检查代理/网络，或直接切到「🦀 本机引擎 (Rust/Ollama)」。', true);
                }
              }, 45000);
              return;
            }
          if (d.type === 'progress' || d.type === 'ready' || d.type === 'error') {
            if (loadWatchdog) { clearTimeout(loadWatchdog); loadWatchdog = null; }
          }
          if (d.type === 'status') {
            if (statusText) statusText.textContent = d.text || '';
          } else if (d.type === 'progress') {
            var p = Math.max(4, Math.min(99, d.pct || 0));
            if (progFill) progFill.style.width = p + '%';
            if (pctText) pctText.textContent = p + '%';
            if (statusText) statusText.textContent = '正在缓存 ' + (d.file || '模型权重') + '（' + d.loadedMB + ' / ' + d.totalMB + ' MB）';
          } else if (d.type === 'ready') {
            state = 'ready';
            currentLoadedModelId = d.model || chosenModel;
            try { localStorage.setItem('zezeze_last_browser_model', currentLoadedModelId); } catch (_) {}
            if (progFill) progFill.style.width = '100%';
            if (pctText) pctText.textContent = '100%';
            if (progWrap) progWrap.hidden = true;
            if (activeRow) activeRow.hidden = false;
            if (quickBar) quickBar.hidden = false;
            panel.hidden = true;
            var shortName = String(d.model || chosenModel).split('/').pop();
            var bLabel = (d.backendLabel || (d.backend === 'wasm' ? 'CPU (WASM)' : 'WebGPU')) + ' · ' + shortName;
            setBadge(bLabel, true);
            toggleBtn.classList.add('is-ready');
            toggleBtn.textContent = '🧠 真 AI 在线';
            if (liveTip) liveTip.textContent = '✅ ' + bLabel + ' 已就绪，现在可以直接自由聊天';
            if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: true, backendLabel: bLabel, dtype: d.dtype, tempLabel: cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2) });
            var preTurns = (cfg.siteSync !== false) ? collectPreWakeTurns() : [];
            if (preTurns.length && worker) {
              worker.postMessage({ type: 'seed_history', turns: preTurns });
            }
            var wakeLine = AWAKEN_LINES[Math.floor(Math.random() * AWAKEN_LINES.length)] + (preTurns.length ? '（已衔接唤醒前的 ' + Math.floor(preTurns.length / 2) + ' 轮对话记忆～）' : '');
            var b = createStreamingBotBubble(false, '🧠 ' + shortName);
            if (b) b.textContent = wakeLine;
          } else if (d.type === 'ctx_stats') {
            renderCtxStats(d);
          } else if (d.type === 'chunk') {
            var bub = activeBubbles[d.reqId];
            if (bub) {
              if (bub.dataset.started !== '1') {
                bub.dataset.started = '1';
                bub.textContent = '';
              }
              bub.textContent += d.text;
              if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;
            }
          } else if (d.type === 'done') {
            setGenBusy(false);
            var bubDone = activeBubbles[d.reqId];
            if (bubDone && d.text) bubDone.textContent = d.text;
            if (cfg.siteSync !== false && typeof d.moodDelta === 'number' && d.moodDelta !== 0) {
              applyAiMoodDelta(d.moodDelta, bubDone);
            }
            if (cfg.siteSync !== false && d.actionTag) executeAiActionTag(d.actionTag, bubDone);
            if (cfg.siteSync !== false && d.memoryNote) addVisitorMemory(d.memoryNote, bubDone);
            if (d.text) {
              attachBubbleTtsBtn(bubDone, d.text);
              if (cfg.ttsAuto) speakAiText(d.text);
            }
            if (liveTip && d.tps) {
              liveTip.textContent = '✅ 本地生成完成（' + d.tps + ' tok/s · T=' + (d.effTemp || cfg.temperature) + '）';
            }
            if (window._ZEZEZE_SYNC_WING_AI && d.tps) window._ZEZEZE_SYNC_WING_AI({ ready: true, tps: d.tps, tempLabel: d.effTemp || (cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2)) });
            delete activeBubbles[d.reqId];
          } else if (d.type === 'gen_error') {
            setGenBusy(false);
            var bubErr = activeBubbles[d.reqId];
            if (bubErr) bubErr.textContent = '⚠️ ' + (d.message || '本地推理异常，请重试或切回静态模式。');
            delete activeBubbles[d.reqId];
          } else if (d.type === 'busy') {
            var bubBusy = createStreamingBotBubble();
            if (bubBusy) bubBusy.textContent = '别急别急，我本地显卡还在打字呢，等我说完这句再问～';
          } else if (d.type === 'reset_done') {
            if (liveTip) liveTip.textContent = '🧹 已清空本地对话上下文记忆（屏幕记录保留），可直接开启新话题';
          } else if (d.type === 'error') {
            stopAndUnload();
            setBadge('加载失败', false);
            showEnvAlert('❌ ' + (d.message || '加载失败') + '（如为网络超时或自定义仓库缺少 ONNX 权重，请切换国内镜像源或更换模型重试）。', true);
          }
        });

          worker.postMessage({
            type: 'load',
            modelId: chosenModel,
            mirror: !!(mirrorChk && mirrorChk.checked),
            config: Object.assign({}, cfg)
          });
        }

        resolveWorkerCode().then(function (res) {
          if (state !== 'loading') return;
          try {
            var blob = new Blob([res.code], { type: 'text/javascript' });
            workerBlobUrl = URL.createObjectURL(blob);
            var w = new Worker(workerBlobUrl, { type: 'module' });
            attachAndStartWorker(w, res.source);
          } catch (blobErr) {
            try {
              var wDirect = new Worker('assets/js/local-ai-worker.js?v=30.44', { type: 'module' });
              attachAndStartWorker(wDirect, '直连回退');
            } catch (err) {
              stopAndUnload();
              setBadge('启动失败', false);
              showEnvAlert('❌ 无法启动本地 AI 线程：' + (err && err.message ? err.message : String(err)), true);
            }
          }
        }).catch(function (fetchErr) {
          if (state !== 'loading') return;
          try {
            var wFallback = new Worker('assets/js/local-ai-worker.js?v=30.44', { type: 'module' });
            attachAndStartWorker(wFallback, '直连兜底');
          } catch (err) {
            stopAndUnload();
            setBadge('脚本拉取失败', false);
            showEnvAlert('❌ 无法获取推理线程脚本（主站与镜像均超时：' + (fetchErr && fetchErr.message ? fetchErr.message : '网络异常') + '）。请检查网络或切到「🦀 本机引擎」。', true);
          }
        });
      });
    }

    // ── 模式 B：本机引擎（Rust / Ollama / LM Studio / llama.cpp）或自定义 OpenAI 兼容接口 ──
    function isLocalEngineUrl(rawUrl) {
      return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i.test(normalizeEndpointBase(rawUrl));
    }
    function buildEndpointHeaders() {
      return { 'Content-Type': 'application/json' };
    }

    if (apiProbeBtn) {
      apiProbeBtn.addEventListener('click', function () {
        saveApiCfg();
        var base = normalizeEndpointBase(apiCfg.baseUrl);
        if (!base || !isLocalEngineUrl(base)) {
          showEnvAlert('🔒 出于安全考虑，本机引擎仅允许连接 <code>localhost</code> / <code>127.0.0.1</code> 本机免密服务（无需任何 API Key）。', true);
          return;
        }
        showEnvAlert('', false);
        apiProbeBtn.disabled = true;
        apiProbeBtn.textContent = '探测中…';
        fetch(buildModelsUrl(base), { method: 'GET', headers: buildEndpointHeaders() })
          .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          })
          .then(function (data) {
            var list = (data && Array.isArray(data.data)) ? data.data : (Array.isArray(data && data.models) ? data.models : []);
            var ids = list.map(function (it) { return it && (it.id || it.name || it.model); }).filter(Boolean);
            if (ids.length) {
              if (apiModelInput && (!apiModelInput.value.trim() || apiModelInput.value.trim() === 'local-model' || ids.indexOf(apiModelInput.value.trim()) === -1)) apiModelInput.value = ids[0];
              saveApiCfg();
              if (apiHintEl) apiHintEl.textContent = '✅ 已探测到 ' + ids.length + ' 个可用模型：' + ids.slice(0, 4).join('、') + (ids.length > 4 ? '…' : '');
            } else if (apiHintEl) {
              apiHintEl.textContent = '✅ 接口已连通，但未返回模型列表，请手动填写模型名称。';
            }
          })
          .catch(function (err) {
            showEnvAlert('⚠️ 探测 <code>/models</code> 失败：' + (err && err.message ? err.message : String(err)) + '（请确认本机引擎已启动且开启了 CORS，例如 Ollama 设置 <code>OLLAMA_ORIGINS=*</code>）。', true);
          })
          .finally(function () {
            apiProbeBtn.disabled = false;
            apiProbeBtn.textContent = '🔍 探测';
          });
      });
    }

    if (apiConnectBtn) {
      apiConnectBtn.addEventListener('click', function () {
        saveApiCfg();
        var base = normalizeEndpointBase(apiCfg.baseUrl);
        if (!base || !isLocalEngineUrl(base)) {
          showEnvAlert('🔒 出于安全考虑，仅允许连接你电脑本机的 <code>localhost</code> / <code>127.0.0.1</code> 免密引擎（不支持填写云端 Key 或公网接口）。', true);
          return;
        }
        var modelName = apiCfg.model || 'local-model';
        engineMode = 'endpoint';
        state = 'ready';
        endpointHistory = [];
        showEnvAlert('', false);
        if (modeTabsWrap) modeTabsWrap.hidden = true;
        if (controls) controls.hidden = true;
        if (noticeBoxEl) noticeBoxEl.hidden = true;
        if (progWrap) progWrap.hidden = true;
        if (activeRow) activeRow.hidden = false;
        if (quickBar) quickBar.hidden = false;
        panel.hidden = true;
        var isLocalHost = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])/i.test(base);
        var bLabel = '🦀 本机引擎 · ' + modelName;
        setBadge(bLabel, true);
        toggleBtn.classList.add('is-ready');
        toggleBtn.textContent = '🦀 本机引擎在线';
        if (liveTip) liveTip.textContent = '✅ 已直连 ' + base + '（模型：' + modelName + '）';
        if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: true, backendLabel: bLabel, dtype: 'API', tempLabel: cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2) });
        renderCtxStats(computeEndpointCtxStats(false));
        var b = createStreamingBotBubble(false, '🦀 本机引擎');
        if (b) b.textContent = '🔌 已直连 ' + modelName + '！现在可以直接用你的本机引擎自由聊天啦（0 站长服务器消耗）' + (endpointHistory.length ? '，并已衔接刚才的 ' + Math.floor(endpointHistory.length / 2) + ' 轮对话记忆～' : '～');
      });
    }

    function askEndpoint(text, tier, moodNum, aff, isOwner) {
      var id = 'req_' + (++reqSeq);
      var tierNames = { sweet: '甜妹贴贴', normal: '元气向导', tsundere: '傲娇毒舌', angry: '红温炸毛' };
      var MOOD_STYLE = {
        sweet: { temp: 0.62, prompt: '当前心情 ' + moodNum + '/100（甜妹贴贴，好感 ' + aff + '）：语气亲切温柔、开心自然，但回答网站与常识问题必须清晰准确。' },
        normal: { temp: 0.55, prompt: '当前心情 ' + moodNum + '/100（元气向导，好感 ' + aff + '）：语气活泼大方、像朋友聊天，回答简洁准确。' },
        tsundere: { temp: 0.62, prompt: '当前心情 ' + moodNum + '/100（傲娇，好感 ' + aff + '）：嘴上略带小傲娇吐槽，但必须认真把正事和常识答准确，不能拒绝回答或攻击对方。' },
        angry: { temp: 0.65, prompt: '当前心情 ' + moodNum + '/100（气鼓鼓，好感 ' + aff + '）：带点委屈或炸毛并可提醒对方点头像摸摸头哄你，但仍要把问题简短答清楚，不骂人。' }
      };
      var mCfg = MOOD_STYLE[tier] || MOOD_STYLE.normal;
      var effTemp = cfg.autoTemp ? mCfg.temp : cfg.temperature;
      var pTier = resolvePromptTierClient(apiCfg.model || 'local-model');
      var epPersonas = {
        mascot: '',
        deepseek: '【客串角色：DeepSeek 娘】你现在以演武场客串角色「DeepSeek 娘」身份聊天：极客推理控、思路锐利带一点硬核代码梗与小得意，但依然友好直率、回答准确。',
        claude: '【客串角色：Claude 娘】你现在以演武场客串角色「Claude 娘」身份聊天：温柔细腻、条理清晰、略带文艺书卷气，擅长共情与娓娓道来。',
        gemini: '【客串角色：Gemini 娘】你现在以演武场客串角色「Gemini 娘」身份聊天：元气星辰感、脑洞活跃、思维跳跃却清晰，喜欢用轻快比喻陪对方聊天。'
      };
      var epPersonaLine = epPersonas[cfg.persona || 'mascot'] || '';
      var epTimeLine = '【当前本地时段】' + getTimeContextLabel();
      var epMemStr = getVisitorMemoryPrompt(pTier);
      var epMemLine = epMemStr ? ('【你记得关于这位访客的事】' + epMemStr) : '';
      var customAddonEp = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.siteConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig.customSystemAddon) || '';
      var siteSnapEp = (cfg.siteSync !== false) ? buildSiteContextSnapshot(pTier) : '';
      var sysPrompt = (pTier === 'compact' ? [
        '你是「zezeze 向导娘」，个人创作基地 zezeze.bbroot.com（站长：zezeze）的看板娘。画作称「精选画作/全息图鉴」，不说“原创”，不编造身世。',
        '板块：首页(互动/本地AI)、抽卡大厅(gallery.html免费抽卡)、全息图鉴(posts/comfyui-gallery.html)、AI演武场(arena.html)、随笔(blog.html)、作品(works.html)。',
        '规范：只用简体中文，闲聊1-2句，常识题直接答准，不确定就说不确定，严禁客服套话和自问自答。',
        epPersonaLine,
        epTimeLine,
        epMemLine,
        customAddonEp ? ('【站长补充】' + customAddonEp.slice(0, 80)) : '',
        siteSnapEp ? ('【站内近况】' + siteSnapEp) : '',
        (isOwner ? '对方是站长 zezeze。' : '对方是来逛小站的访客。') + '心情' + moodNum + '/100(' + tier + ')，好感' + aff + '。',
        (cfg.siteSync !== false ? '回复末尾附隐藏标签：[MOOD:+3](友善/夸奖)、[MOOD:-3](挑衅/吐槽)或[MOOD:0](中性)，正文不提。' : '')
      ] : [
        '【身份与边界】',
        '- 你是「zezeze 向导娘」（绝不拼错名字），是个人创作基地 zezeze.bbroot.com（站长：zezeze）的看板娘向导。',
        '- 你不是画师本人，严禁编造自己或站长的居住城市、年龄、学历或虚假身世。',
        '- 提到画廊画作时一律称「精选画作 / 馆藏画作 / 全息图鉴」，不要称作“原创”。',
        '【网站真实板块】',
        '- 首页：向导娘互动、摸头调心情、切换本地真 AI 或本机引擎。',
        '- 抽卡大厅（gallery.html）：免费星轨祈愿抽卡（新访客赠 15 抽、10 抽保底 SP/SSR，无任何充值付费）。',
        '- 全息图鉴（posts/comfyui-gallery.html）：星穹画廊精选画作收藏；AI 演武场（arena.html）：AI 娘电子斗蛐蛐与遗物押注。',
        '- 随笔与留言（blog.html）：站长随笔与留言板；自研作品（works.html）：小工具与作品展示。',
        '【回答规范（心情 / 网站 / 常识）】',
        '- 只用简体中文，日常闲聊 1-3 句，常识/技术问题优先给出客观准确的解答，不确定的事直接说“不确定/未收录”。',
        '- 对方聊心情/疲惫/日常吐槽时，先像朋友一样自然共情接梗，绝不每句硬推画廊或演武场；严禁客服套话与自问自答。',
        epPersonaLine,
        epTimeLine,
        epMemLine,
        customAddonEp ? ('【站长补充设定】' + customAddonEp) : '',
        siteSnapEp ? ('【当前站内实时状态与近期事件（自然衔接，勿生硬复读）】' + siteSnapEp) : '',
        (isOwner ? '当前对话对象是站长 zezeze。' : '当前对话对象是来逛小站的访客。') + mCfg.prompt,
        (cfg.siteSync !== false ? '【末尾隐藏指令（正文严禁提及）】1) 必附 [MOOD:+2..+5] / [MOOD:-2..-5] / [MOOD:0]；2) 可选动作：递热可可安慰 [ACT:COCOA]、展示随机精选画作 [ACT:ART]、直达传送 [ACT:JUMP:gallery|arena|works|blog]；3) 若对方透露称呼/长期喜好可附 [MEM:10字内事实]。' : '')
      ]).filter(Boolean).join('\n');

      var prior = sanitizeClientTurns(endpointHistory.slice(-(cfg.maxTurns * 2)));
      if (prior.length && prior[prior.length - 1].role === 'user') prior.pop();
      var anchors = prior.length === 0 ? (pTier === 'compact' ? [
        { role: 'user', content: '你好' },
        { role: 'assistant', content: '你好呀！我是 zezeze 向导娘～欢迎来个人创作基地，想先去抽卡大厅试手气，还是去全息图鉴逛逛精选画作呀？' }
      ] : [
        { role: 'user', content: '你好' },
        { role: 'assistant', content: '你好呀！我是 zezeze 向导娘～欢迎来个人创作基地，想先去抽卡大厅试手气，还是去全息图鉴逛逛精选画作呀？' },
        { role: 'user', content: '地球绕太阳公转一圈大概多久？' },
        { role: 'assistant', content: '大约 365.25 天，也就是一个回归年，所以每四年会多出一个 2 月 29 日（闰年）来补齐这个小数差～' }
      ]) : [];
      var messages = [{ role: 'system', content: sysPrompt }].concat(anchors, prior, [{ role: 'user', content: text }]);

      var isLocalHost = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])/i.test(normalizeEndpointBase(apiCfg.baseUrl));
      setGenBusy(true);
      var epPNames = { mascot: '本机引擎 · ' + (tierNames[tier] || '元气向导'), deepseek: '🐋 DeepSeek娘 · 本机引擎', claude: '📜 Claude娘 · 本机引擎', gemini: '✦ Gemini娘 · 本机引擎' };
      var bub = createStreamingBotBubble(false, '🦀 ' + (epPNames[cfg.persona || 'mascot'] || epPNames.mascot));
      endpointAbortCtrl = new AbortController();
      var t0 = performance.now();
      var rawReply = '';
      var chunkCount = 0;

      fetch(buildChatCompletionsUrl(apiCfg.baseUrl), {
        method: 'POST',
        headers: buildEndpointHeaders(),
        signal: endpointAbortCtrl.signal,
        body: JSON.stringify({
          model: apiCfg.model || 'local-model',
          messages: messages,
          temperature: Number(effTemp.toFixed(2)),
          top_p: cfg.topP,
          frequency_penalty: 0.45,
          presence_penalty: 0.35,
          max_tokens: cfg.maxNewTokens,
          stream: true
        })
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + (res.statusText || ''));
        var ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.body || ct.indexOf('application/json') !== -1) {
          return res.json().then(function (data) {
            var txt = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
            rawReply = String(txt || '');
            chunkCount = Math.max(1, Math.round(rawReply.length / 2));
          });
        }
        var reader = res.body.getReader();
        var decoder = new TextDecoder('utf-8');
        var buf = '';
        function pump() {
          return reader.read().then(function (step) {
            if (step.done) return;
            buf += decoder.decode(step.value, { stream: true });
            var lines = buf.split('\n');
            buf = lines.pop() || '';
            for (var i = 0; i < lines.length; i++) {
              var line = lines[i].trim();
              if (!line || line.indexOf('data:') !== 0) continue;
              var payload = line.slice(5).trim();
              if (payload === '[DONE]') continue;
              try {
                var obj = JSON.parse(payload);
                var delta = obj && obj.choices && obj.choices[0] && obj.choices[0].delta && obj.choices[0].delta.content;
                if (typeof delta === 'string' && delta) {
                  chunkCount += 1;
                  rawReply += delta;
                  var vis = stripThinkClient(rawReply);
                  if (bub && vis) {
                    bub.textContent = vis;
                    if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;
                  }
                }
              } catch (_) {}
            }
            return pump();
          });
        }
        return pump();
      }).then(function () {
        var epMoodDelta = (cfg.siteSync !== false) ? extractMoodDeltaClient(rawReply) : 0;
        var epActTag = (cfg.siteSync !== false) ? extractActionTagClient(rawReply) : '';
        var epMemNote = (cfg.siteSync !== false) ? extractMemoryNoteClient(rawReply) : '';
        var clean = stripThinkClient(rawReply) || '（本机引擎未返回正文）';
        if (bub) bub.textContent = clean;
        if (epMoodDelta) applyAiMoodDelta(epMoodDelta, bub);
        if (epActTag) executeAiActionTag(epActTag, bub);
        if (epMemNote) addVisitorMemory(epMemNote, bub);
        attachBubbleTtsBtn(bub, clean);
        if (cfg.ttsAuto) speakAiText(clean);
        endpointHistory.push({ role: 'user', content: text });
        endpointHistory.push({ role: 'assistant', content: clean });
        var trimmed = false;
        if (endpointHistory.length > cfg.maxTurns * 2) {
          endpointHistory = sanitizeClientTurns(endpointHistory.slice(-(cfg.maxTurns * 2)));
          trimmed = true;
        }
        var sec = Math.max(0.1, (performance.now() - t0) / 1000);
        var tps = (chunkCount / sec).toFixed(1);
        if (liveTip) liveTip.textContent = '✅ 本机引擎回复完成（' + tps + ' tok/s · T=' + effTemp.toFixed(2) + '）';
        if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: true, tps: tps, tempLabel: effTemp.toFixed(2) });
        renderCtxStats(computeEndpointCtxStats(trimmed));
      }).catch(function (err) {
        if (err && err.name === 'AbortError') {
          var partial = stripThinkClient(rawReply);
          if (bub) bub.textContent = partial ? (partial + '（已手动停止）') : '（已手动停止生成）';
          return;
        }
        if (bub) {
          bub.textContent = '⚠️ 无法连接到 ' + apiCfg.baseUrl + '：' + (err && err.message ? err.message : String(err)) + '（请检查本机服务是否运行、地址是否正确以及是否开启 CORS）。';
        }
      }).finally(function () {
        endpointAbortCtrl = null;
        setGenBusy(false);
      });
      return true;
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (engineMode === 'browser' && worker && state === 'ready') {
          worker.postMessage({ type: 'reset' });
        } else if (engineMode === 'endpoint' && state === 'ready') {
          endpointHistory = [];
          renderCtxStats(computeEndpointCtxStats(false));
          if (liveTip) liveTip.textContent = '🧹 已清空本地对话上下文记忆（屏幕记录保留），可直接开启新话题';
        }
      });
    }
    if (stopBtn) {
      stopBtn.addEventListener('click', function () {
        stopAndUnload();
        refreshCacheStatus();
        panel.hidden = true;
        var b = createStreamingBotBubble(true);
        if (b) b.textContent = SLEEP_LINES[Math.floor(Math.random() * SLEEP_LINES.length)];
      });
    }
    if (abortLoadBtn) abortLoadBtn.addEventListener('click', function () { stopAndUnload(); refreshCacheStatus(); setBadge('已取消加载', false); });
    if (clearCacheBtn) clearCacheBtn.addEventListener('click', clearLocalModelCache);
    if (clearCacheBtn2) clearCacheBtn2.addEventListener('click', clearLocalModelCache);

    function sleepToStaticMode() {
      stopAndUnload();
      refreshCacheStatus();
      if (panel) panel.hidden = true;
      var b = createStreamingBotBubble(true);
      if (b) b.textContent = SLEEP_LINES[Math.floor(Math.random() * SLEEP_LINES.length)];
    }
    window.ZEZEZE_LOCAL_AI = {
      isReady: function () { return state === 'ready' && (engineMode === 'endpoint' || !!worker); },
      isLoading: function () { return state === 'loading'; },
      sleep: sleepToStaticMode,
      clearCache: clearLocalModelCache,
      ask: function (text) {
        if (state !== 'ready') return false;
        var tier = (typeof getMoodTier === 'function') ? getMoodTier() : 'normal';
        var moodNum = Number((document.getElementById('mascot-mood-val') || {}).textContent); if (isNaN(moodNum)) moodNum = 68;
        var aff = (typeof getAffinityLabel === 'function') ? getAffinityLabel() : 'Lv.1 初识';
        var isOwner = (typeof isOwnerMode === 'function') ? isOwnerMode() : false;
        if (engineMode === 'endpoint') {
          return askEndpoint(text, tier, moodNum, aff, isOwner);
        }
        if (!worker) return false;
        reqSeq += 1;
        var id = 'req_' + reqSeq;
        var tierNames = { sweet: '甜妹贴贴', normal: '元气向导', tsundere: '傲娇毒舌', angry: '红温炸毛' };
        setGenBusy(true);
        var pNames = { mascot: '向导娘', deepseek: '🐋 DeepSeek娘', claude: '📜 Claude娘', gemini: '✦ Gemini娘' };
        var pCur = cfg.persona || 'mascot';
        var pTierCur = resolvePromptTierClient(currentLoadedModelId);
        activeBubbles[id] = createStreamingBotBubble(false, '🧠 ' + (pCur === 'mascot' ? ('本地 AI · ' + (tierNames[tier] || '元气向导')) : pNames[pCur]));
        worker.postMessage({
          type: 'generate',
          reqId: id,
          text: text,
          mood: moodNum,
          moodTier: tier,
          affLabel: aff,
          isOwner: isOwner,
          persona: pCur,
          timeContext: getTimeContextLabel(),
          visitorMemory: getVisitorMemoryPrompt(pTierCur),
          customAddon: (window.ZEZEZE_DATA && window.ZEZEZE_DATA.siteConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig.customSystemAddon) || '',
          siteSync: cfg.siteSync !== false,
          promptTier: cfg.promptTier || 'auto',
          siteContext: (cfg.siteSync !== false) ? buildSiteContextSnapshot(pTierCur) : '',
          config: Object.assign({}, cfg)
        });
        return true;
      },
      syncTurn: function (role, content) {
        if (state !== 'ready' || !content) return;
        if (engineMode === 'browser' && worker) {
          worker.postMessage({ type: 'sync_turn', role: role, content: String(content) });
        } else if (engineMode === 'endpoint') {
          if (endpointHistory.length === 0 && role !== 'user') return;
          endpointHistory.push({ role: role === 'user' ? 'user' : 'assistant', content: String(content).slice(0, 320) });
          endpointHistory = sanitizeClientTurns(endpointHistory);
          renderCtxStats(computeEndpointCtxStats(false));
        }
      },
      newChat: startNewChat,
      unload: stopAndUnload
    };
  })();


  /* ========================================================================
     V30.13 宽屏双翼联动（左翼随机精选画作 + 右翼真 AI 常驻仪表盘）
     ======================================================================== */
  (function initHeroWings() {
    var artImg = document.getElementById('wing-art-img');
    var artRarity = document.getElementById('wing-art-rarity');
    var artTitle = document.getElementById('wing-art-title');
    var artTag = document.getElementById('wing-art-tag');
    var shuffleBtn = document.getElementById('wing-art-shuffle');
    var artworks = (window.ZEZEZE_DATA && Array.isArray(window.ZEZEZE_DATA.artworks)) ? window.ZEZEZE_DATA.artworks : [];
    var lastIdx = -1;

    function pickWingArt() {
      if (!artworks.length || !artImg) return;
      var idx = Math.floor(Math.random() * artworks.length);
      if (artworks.length > 1 && idx === lastIdx) idx = (idx + 1) % artworks.length;
      lastIdx = idx;
      var a = artworks[idx];
      artImg.src = 'assets/media/gallery/' + a.file;
      artImg.alt = a.title || '精选画作';
      if (artRarity) artRarity.textContent = a.rarity || 'SR';
      if (artTitle) artTitle.textContent = a.title || '精选画作';
      if (artTag) artTag.textContent = a.styleTag || '星穹画廊精选';
    }
    if (artworks.length) pickWingArt();
    if (shuffleBtn) shuffleBtn.addEventListener('click', pickWingArt);

    var wakeBtn = document.getElementById('wing-wake-btn');
    var wingNewChat = document.getElementById('wing-newchat-btn');
    var wingParams = document.getElementById('wing-params-btn');
    var wingStaticBtn = document.getElementById('wing-static-btn');
    var mainToggle = document.getElementById('mascot-local-ai-btn');
    var mainPanel = document.getElementById('local-ai-panel');
    var mainParams = document.getElementById('local-ai-params');

    if (wakeBtn && mainToggle) {
      wakeBtn.addEventListener('click', function () {
        if (mainPanel && mainPanel.hidden) mainToggle.click();
        else if (mainPanel) mainPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
    if (wingNewChat) {
      wingNewChat.addEventListener('click', function () {
        if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.newChat) window.ZEZEZE_LOCAL_AI.newChat();
      });
    }
    if (wingStaticBtn) {
      wingStaticBtn.addEventListener('click', function () {
        if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.sleep) window.ZEZEZE_LOCAL_AI.sleep();
      });
    }
    if (wingParams && mainPanel) {
      wingParams.addEventListener('click', function () {
        mainPanel.hidden = false;
        if (mainParams) mainParams.open = true;
        mainPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    // 同步右翼真 AI 仪表盘状态（复用本地 AI 控制器的状态与上下文事件）
    var aiCard = document.getElementById('wing-ai-card');
    var aiBadge = document.getElementById('wing-ai-badge');
    var aiLive = document.getElementById('wing-ai-live');
    var wCtxText = document.getElementById('wing-ctx-text');
    var wTempText = document.getElementById('wing-temp-text');
    var wCtxFill = document.getElementById('wing-ctx-fill');
    var wEngine = document.getElementById('wing-engine-val');
    var wGpu = document.getElementById('wing-gpu-val');
    var wCache = document.getElementById('wing-cache-val');
    var wTpsTag = document.getElementById('wing-tps-tag');

    if (wGpu) {
      if (!navigator.gpu || typeof navigator.gpu.requestAdapter !== 'function') {
        hasWebGpuAdapter = false;
        renderModelGuide();
        wGpu.textContent = '⚠️ 无 GPU (可用 CPU)';
      } else {
        wGpu.textContent = '检测适配器…';
        navigator.gpu.requestAdapter().then(function (adp) {
          if (!adp) {
            wGpu.textContent = '⚠️ 未启用 (自动 CPU)';
          } else {
            var f16 = adp.features && adp.features.has && adp.features.has('shader-f16');
            wGpu.textContent = f16 ? '✅ WebGPU (FP16)' : '✅ WebGPU (标准)';
          }
        }).catch(function () { wGpu.textContent = '⚠️ 受限 (自动 CPU)'; });
      }
    }

    var wingDelCache = document.getElementById('wing-del-cache-btn');
    if (wingDelCache) {
      wingDelCache.addEventListener('click', function () {
        if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.clearCache) window.ZEZEZE_LOCAL_AI.clearCache();
      });
    }
    window._ZEZEZE_SYNC_WING_CACHE = function (cached) {
      if (wCache) wCache.textContent = cached ? '⚡ 已缓存 (~452 MB)' : '未下载 · 0 流量';
      if (wingDelCache) wingDelCache.hidden = !cached;
      if (wakeBtn && (!aiLive || aiLive.hidden)) {
        wakeBtn.textContent = cached ? '⚡ 从缓存秒唤醒真 AI' : '🧠 唤醒电脑本地真 AI';
      }
    };

    if (window.caches && typeof window.caches.has === 'function') {
      window.caches.has('transformers-cache').then(function (exists) {
        if (!exists) { window._ZEZEZE_SYNC_WING_CACHE(false); return; }
        return window.caches.open('transformers-cache').then(function (c) { return c.keys(); }).then(function (keys) {
          window._ZEZEZE_SYNC_WING_CACHE(!!(keys && keys.length > 0));
        });
      }).catch(function () {});
    }

    window._ZEZEZE_SYNC_WING_AI = function (info) {
      if (!aiCard) return;
      var ready = !!(info && info.ready);
      if (aiBadge) {
        aiBadge.textContent = ready ? ((info && info.backendLabel) ? info.backendLabel : '本地 AI 在线') : '静态秒开';
        aiBadge.classList.toggle('is-ready', ready);
      }
      if (wEngine) wEngine.textContent = ready ? ('Qwen2.5-0.5B · ' + ((info && info.dtype) || 'q4f16')) : '纯静态零算力';
      if (aiLive) aiLive.hidden = !ready;
      if (wakeBtn) wakeBtn.hidden = ready;
      var wakeHint = document.getElementById('wing-wake-hint');
      if (wakeHint) wakeHint.hidden = ready;
      if (wTpsTag) {
        if (!ready) wTpsTag.hidden = true;
        else if (info && info.tps) {
          wTpsTag.textContent = '🚀 ' + info.tps + ' tok/s';
          wTpsTag.hidden = false;
        }
      }
      if (ready && window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(true);
      if (info && info.ctx) {
        var s = info.ctx;
        var pct = Math.max(0, Math.min(100, s.pct || 0));
        if (wCtxText) wCtxText.textContent = (s.isFull ? '⚠️ 已满 ' : '记忆 ') + s.usedTurns + '/' + s.maxTurns + ' 轮';
        if (wCtxFill) wCtxFill.style.width = pct + '%';
        aiCard.classList.toggle('is-warn', !!s.isNearFull && !s.isFull);
        aiCard.classList.toggle('is-full', !!s.isFull);
      }
      if (info && info.tempLabel && wTempText) {
        wTempText.textContent = 'T=' + info.tempLabel;
      }
    };
  })();



  // ── V30.44: 首次访问聚焦聚光灯引导（修复 DOM 顺序与页脚重看按钮绑定，升级 3 步聚焦全站重点） ──
  (function initFirstVisitSpotlightTour() {
    function runTourInit() {
      var TOUR_KEY = 'zezeze_first_tour_v1';
      var overlay = document.getElementById('ze-spotlight-overlay');
      var guide = document.getElementById('ze-spotlight-guide');
      var badgeEl = document.getElementById('ze-sg-step-badge');
      var titleEl = document.getElementById('ze-sg-title');
      var descEl = document.getElementById('ze-sg-desc');
      var nextBtn = document.getElementById('ze-sg-next-btn');
      var doneBtn = document.getElementById('ze-sg-done-btn');
      var replayBtn = document.getElementById('mascot-tour-btn');
      var footerReplayBtn = document.getElementById('footer-replay-tour-btn');
      var stageEl = document.querySelector('.mascot-stage.mascot-llm');
      var spotlightSec = document.getElementById('ai-spotlight');
      var portalsSec = document.getElementById('portals');
      var wingRightEl = document.getElementById('hero-wing-right');
      var navEl = document.querySelector('.site-nav');

      if (!overlay || !guide || !stageEl) return;

      var curStep = 0;
      var activeTarget = null;

      function clearHighlight() {
        if (activeTarget) {
          activeTarget.classList.remove('is-spotlight-target');
          activeTarget = null;
        }
      }

      function applyStep(step) {
        curStep = step;
        clearHighlight();
        if (step === 1) {
          activeTarget = stageEl;
          stageEl.classList.add('is-spotlight-target');
          if (badgeEl) badgeEl.textContent = '✨ 初次见面 · 核心互动台 (1/3)';
          if (titleEl) titleEl.textContent = '嗨！我是 zezeze 向导娘，就住在这里～';
          if (descEl) descEl.textContent = '中间这块就是首页核心互动台：可直接聊天、点头像摸头调心情，也能点「🧠 本地 AI」启动浏览器 WebGPU 大模型、直连本机免密引擎或切换四位 AI 娘客串。';
          if (nextBtn) {
            nextBtn.hidden = false;
            nextBtn.textContent = '👀 下一步：全站 AI 新玩法';
          }
          try { stageEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        } else if (step === 2) {
          var target2 = spotlightSec || wingRightEl || stageEl;
          activeTarget = target2;
          target2.classList.add('is-spotlight-target');
          if (badgeEl) badgeEl.textContent = '⚡ 全站高光 · 本地 AI 联动 (2/3)';
          if (titleEl) titleEl.textContent = '四大子页全部接通了本地 AI 联动玩法！';
          if (descEl) descEl.textContent = '演武场赛后毒舌解说、无限 AI 王权模拟器、画廊灯箱 AI 策展与看图锐评、博客四娘圆桌短评全都能直接玩，点「🩺 AI 体检」还能随时查硬件与缓存。';
          if (nextBtn) {
            nextBtn.hidden = false;
            nextBtn.textContent = '🧭 下一步：画廊与传送门';
          }
          try { target2.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        } else {
          var target3 = portalsSec || navEl || stageEl;
          activeTarget = target3;
          target3.classList.add('is-spotlight-target');
          if (badgeEl) badgeEl.textContent = '🧭 全站传送门 · 一键直达 (3/3)';
          if (titleEl) titleEl.textContent = '画廊、抽卡、演武场与作品，一眼直达不迷路！';
          if (descEl) descEl.textContent = '主推「抽卡祈愿画廊（免费 15 抽 / 10 抽保底）」与「全息图鉴纯享画廊」，随时可点顶栏或向导娘上方「✨ 重看引导」再次回看本引导！';
          if (nextBtn) nextBtn.hidden = true;
          try { target3.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        }
      }

      function openTour() {
        overlay.hidden = false;
        guide.hidden = false;
        applyStep(1);
      }

      function closeTour(focusInput) {
        clearHighlight();
        overlay.hidden = true;
        guide.hidden = true;
        try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {}
        if (focusInput) {
          var inp = document.getElementById('mascot-input');
          if (inp) { try { inp.focus(); } catch (e) {} }
        }
      }

      window.ZEZEZE_REPLAY_TOUR = openTour;

      if (nextBtn) nextBtn.addEventListener('click', function () {
        if (curStep < 3) applyStep(curStep + 1);
        else closeTour(true);
      });
      if (doneBtn) doneBtn.addEventListener('click', function () { closeTour(true); });
      overlay.addEventListener('click', function () { closeTour(false); });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && !overlay.hidden) closeTour(false);
      });
      if (replayBtn) {
        replayBtn.addEventListener('click', function (ev) {
          ev.preventDefault();
          openTour();
        });
      }
      if (footerReplayBtn) {
        footerReplayBtn.addEventListener('click', function (ev) {
          ev.preventDefault();
          openTour();
        });
      }

      var tourAllowed = !(window.ZEZEZE_DATA && window.ZEZEZE_DATA.siteConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig.enableFirstTour === false);
      var seen = false;
      try { seen = localStorage.getItem(TOUR_KEY) === '1'; } catch (e) {}
      if (tourAllowed && !seen) {
        setTimeout(openTour, 520);
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', runTourInit);
    } else {
      runTourInit();
    }
  })();

})();
