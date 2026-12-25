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
    closeDrawer();
    var sec = 3;
    var uid = 'go_' + Date.now();
    appendBotMsg(
      commentary,
      '<div class="mascot-cta-bar">' +
        '<a class="mascot-cta" href="' + esc(targetUrl) + '">' + esc(label) + '（<span id="' + uid + '">' + sec + '</span>s）</a>' +
        '<button type="button" class="mascot-cancel-btn" data-cancel-go="' + uid + '">先留在这</button>' +
      '</div>'
    );
    var cancelBtn = chatLogEl && chatLogEl.querySelector('[data-cancel-go="' + uid + '"]');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        clearAutoJump();
        var s = document.getElementById(uid);
        if (s) s.parentNode.innerHTML = esc(label);
        cancelBtn.remove();
      });
    }
    jumpTimer = setInterval(function () {
      sec -= 1;
      var s = document.getElementById(uid);
      if (s) s.textContent = String(Math.max(0, sec));
      if (sec <= 0) {
        clearAutoJump();
        location.href = targetUrl;
      }
    }, 1000);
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
    { kw: '画 画廊 赏画 看画 图鉴 插画 放大镜 gallery art', label: '🖼 直达纯享画廊（不抽卡）', run: function () { scheduleJump('gallery.html#view=gallery', '🖼 立刻前往纯享画廊 →', '收到！已为你自动隐藏抽卡区，直接细品 35 幅原创与放大镜～'); } },
    { kw: '动态 放映厅 视频 立绘 live2d 隐藏卡 20帧', label: '🎬 去看 20 帧隐藏动态放映厅', run: function () { scheduleJump('gallery.html#v18-theater', '🎬 直达动态放映厅 →', '识货！站主特意做了会循环动起来的隐藏动态立绘，这就带你去看！'); } },
    { kw: '斗蛐蛐 演武场 pk ai 战斗 模型 打架 arena', label: '🏟 去 AI 电子斗蛐蛐演武场', run: function () { scheduleJump('gallery.html#open=arena', '🏟 立刻进 AI 演武场 →', '9 位 AI 娘全技能 + 6 维面板 + 赛前押注赢券，这就带你前排围观！'); } },
    { kw: '抽卡 祈愿 十连 保底 sp 欧皇 抽', label: '🎴 去抽卡祈愿大厅来发十连', run: function () { scheduleJump('gallery.html', '🎴 进入抽卡祈愿大厅 →', '祝你十连双黄出隐藏动态卡！保底和概率全透明，放心抽～'); } },
    { kw: '游乐场 小游戏 拼图 猜画 赚券 券 arcade', label: '🕹 去夜航游乐场玩小游戏赚券', run: function () { scheduleJump('gallery.html#open=arcade', '🕹 直开夜航游乐场 →', '审美擂台、拼图、猜画和欧皇对决全都能直接白嫖祈愿券！'); } },
    { kw: '收藏册 护照 存档 引继码 album', label: '📖 打开典藏收藏册与馆长护照', run: function () { scheduleJump('gallery.html#open=album', '📖 打开典藏收藏册 →', '可以在里面查看全收集进度并导出专属馆长护照 PNG！'); } },
    { kw: '游戏 steam 自研 独立游戏 作品 宣传 devlog 未来 规划 计划', label: '🎮 看站主自研游戏与 Steam 规划', run: function () { playChat('future'); } },
    { kw: '文章 随笔 博客 ai圈 二游 长文 词条', label: '⚔️ 读《AI 圈二游化》可玩长文', run: function () { scheduleJump('posts/ai-circle.html', '⚔️ 打开可玩长文 →', '正文藏了 84 个可点击科普词条，还能边读边抽 AI 娘！'); } },
    { kw: '投票 留言 便签 催更 建议 反馈', label: '🗳️ 去投票与公开便签墙催更', run: function () { scheduleJump('gallery.html#v18-poll', '🗳️ 直达投票与便签墙 →', '去给下期企划投一票，或在公开便签墙给站主留句狠话！'); } },
    { kw: '笑话 段子 吐槽 插件 搞笑 闲聊', label: '🤣 听吉祥物讲个碎嘴小笑话', run: function () { playChat('joke'); } },
    { kw: '后台 admin 工作台 管理 上新', label: '🔐 进入站长后台工作台', run: function () { if (isOwnerMode()) scheduleJump('admin.html', '🔐 打开站长后台 →', '站长大人请进！'); else playChat('secret'); } },
    { kw: '杂货铺 工具 灵感 老虎机 配色 提取', label: '🧰 打开站长杂货铺（灵感/配色小玩具）', run: function () { var m = document.getElementById('v25-workshop-modal'); if (m) m.classList.add('is-open'); } },
    { kw: '彩蛋 秘密 隐藏 404 暗号 地下室', label: '🔍 扒一个全站隐藏彩蛋', run: function () { playChat('secret'); } },
    { kw: '咖啡 冰美式 投喂 哄 夸 心情 养成', label: '🧋 递一杯冰美式哄她开心', delta: '+14', run: function () { spawnSpark('🧋'); var r = adjustMood(14, 5); appendBotMsg(r === 'sweet_gift' ? '冰美式救我狗命！！💕 心情爆表送你 +3 张祈愿券，已入账！' : '吨吨吨——冰美式注入灵魂，谢谢投喂 ✨'); } },
    { kw: '生气 惹 挑衅 踢 404 差评 破站', label: '😈 故意嘴欠挑衅一下', delta: '-35', cls: 'is-provoke', run: function () { spawnSpark('💢'); var r = adjustMood(-35, 0, '好啊，故意搜关键字来挑衅我是吧？！送你去 404 冷静室！💢'); if (r !== 'kicked') appendBotMsg('喂！！专门打字来挑衅我？再惹一次真把你踹去 404！💢', '', true); } }
  ];

  function handleKeywordFilter(val) {
    var q = String(val || '').trim().toLowerCase();
    if (!q) {
      openDrawer('✦ 快捷提问与全站直达', true);
      switchMode(activeMode || 'guide');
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
    inputEl.addEventListener('focus', function () {
      if (inputEl.value.trim()) handleKeywordFilter(inputEl.value);
      else { openDrawer('✦ 快捷提问与全站直达', true); switchMode(activeMode || 'guide'); }
    });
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
  var FAKE_LLM_REPLIES = [
    { t: '⏳ [Error 429 · 排队中] 当前前方还有 99,999 人正在调戏本机，预计等待 3 个世纪。建议直接点下面快捷选项免排队！', err: true },
    { t: '💤 [离线提示] 站主没给我接真大模型 API，我是纯静态 0 算力假 AI！想逛画廊、斗蛐蛐或看作品请点下方快捷问题～', err: false },
    { t: '🧠 [突发降智] 我深度思考了 0.002 秒，结论是：土豆炖牛肉要先焯水，且今天适合去画廊抽一发十连。', err: false },
    { t: '💸 [额度不足] 本月免费 Token 余额 0 / 0，已自动切换为省电敷衍模式：嗯嗯、有道理、你说的都对！（快点快捷选项吧）', err: true },
    { t: '🌀 [幻觉模式] 经我严肃编造，你刚才问的问题其实记载于《夜航画廊第 404 页》，但我现在拒绝回答。', err: false },
    { t: '🔌 [服务器过热] 警告：别把纯静态向导当免费 GPT 压榨啊！再连续自由提问，我要直接拔你网线踢进 404 了！💢', err: true }
  ];

  if (inputForm && inputEl) {
    inputForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = inputEl.value.trim();
      if (!q) {
        if (drawerEl) drawerEl.classList.add('is-open');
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
        : FAKE_LLM_REPLIES[(freeChatStreak - 1 + Math.floor(Math.random() * 5)) % 5];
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
        sweet: ['嘿嘿，好舒服～你手气今天一定超欧，要不我带你去抽一发十连？💕', '贴贴充电完成！只要你常来逛，站主熬夜写代码都有动力啦 ✨'],
        normal: ['摸头充电 +4% ✨ 点下面快捷问题让我带你逛全站，千万别连续狂戳哦～', '嗯哼～手感不错吧？我可是全站唯一持证上岗的假 LLM 向导！'],
        tsundere: ['……干嘛突然摸头？别以为摸两下我就会原谅你刚才的嘴欠啊。', '哼，勉强让你摸一下好了，手拿开，去选下面的板块逛去！']
      };
      var arr = patPool[tier] || patPool.normal;
      appendBotMsg(arr[state.pats % arr.length]);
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
        { label: '🏟 视察 AI 电子斗蛐蛐演武场', delta: '+4', onClick: function () { adjustMood(4, 2); scheduleJump('gallery.html#open=arena', '🏟 视察 AI 演武场 →', '9 位 AI 娘状态满格，正等着站长大人亲自检阅大招特效呢！'); } },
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
          { url: 'gallery.html#open=arena', cta: '🏟 空投 AI 演武场', msg: '🎲 命运骰子停在了【AI 电子斗蛐蛐】！去看看 9 位 AI 娘谁今天最能演！' },
          { url: 'gallery.html#view=gallery', cta: '🖼 空投纯享画廊', msg: '🎲 命运骰子停在了【纯享画廊】！零打扰直接细品 35 幅原创与隐藏动态卡！' },
          { url: 'gallery.html#open=arcade', cta: '🕹 空投夜航游乐场', msg: '🎲 命运骰子停在了【夜航游乐场】！玩拼图和猜画白嫖祈愿券去！' },
          { url: 'posts/ai-circle.html', cta: '⚔️ 空投 AI 圈长文', msg: '🎲 命运骰子停在了【AI 圈二游化长文】！里面有 84 个梗词条可以点着玩！' }
        ];
        var pick = box[Math.floor(Math.random() * box.length)];
        scheduleJump(pick.url, pick.cta, pick.msg);
      }},
      { label: '😈 就这？还有别的好玩的吗？', delta: '-30', cls: 'is-provoke is-full', onClick: function () {
        var r = adjustMood(-30, 0, '好家伙，嫌弃我是吧？！给你买张单程票，直接去 404 自己玩去吧！💢');
        if (r === 'kicked') return;
        appendBotMsg('喂！！这站塞了 35 张图鉴、3 张隐藏动态卡、游乐场、AI 电子斗蛐蛐还有未来的 Steam 独立游戏展区，你还说「就这」？！再挑衅一次我真踹你去 404！💢', '', true);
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
        { label: '🖼 零打扰纯享画廊', onClick: function () { scheduleJump('gallery.html#view=gallery', '🖼 立刻前往纯享画廊 →', '收到！已为你自动隐藏抽卡区，直接逛 5 大主题画集与细节放大镜～'); } },
        { label: '🎬 看 20 帧隐藏动态放映厅', onClick: function () { scheduleJump('gallery.html#v18-theater', '🎬 直达动态放映厅 →', '识货！站主特意做了会循环动起来的隐藏动态立绘，这就带你去看！'); } },
        { label: '📖 翻 35 张独立全图鉴页', onClick: function () { scheduleJump('posts/comfyui-gallery.html', '📖 打开全图鉴页 →', '35 张作品一字排开，还能按 SP/SSR/SR/R 筛选细看！'); } },
        { label: '↩ 返回上一题', silent: true, onClick: renderGuideStep1 }
      ]);
    } else if (branch === 'play') {
      appendBotMsg(tier === 'sweet' ? '哇，同道中人！今天想先抽卡验血统，还是看 AI 娘互殴？💕' : '乐子板块可多了，你想先从哪个开整？');
      renderChoiceButtons([
        { label: '🏟 看 9 位 AI 娘电子斗蛐蛐', onClick: function () { scheduleJump('gallery.html#open=arena', '🏟 立刻进 AI 演武场 →', '鉴定完毕：纯血乐子人！支持查 6 维面板、看大招演出、赛前押注赢祈愿券！'); } },
        { label: '🎴 先来一发抽卡十连验血统', onClick: function () { scheduleJump('gallery.html', '🎴 进入抽卡祈愿大厅 →', '祝你十连双黄出隐藏动态卡！保底和概率全透明，放心抽～'); } },
        { label: '🕹 去游乐场拼图/猜画赚券', onClick: function () { scheduleJump('gallery.html#open=arcade', '🕹 直开夜航游乐场 →', '白嫖党狂喜！审美擂台、拼图、猜画和欧皇对决全都能直接发祈愿券！'); } },
        { label: '↩ 返回上一题', silent: true, onClick: renderGuideStep1 }
      ]);
    } else {
      appendBotMsg(tier === 'tsundere' ? '哟，难得有人认真关心站主在折腾什么。先看哪一块？' : '站主平时除了画画写字，还在悄悄憋自研独立游戏呢，你想先看哪边？');
      renderChoiceButtons([
        { label: '🎮 看自研游戏与 Steam 展区', onClick: function () {
          var sec = document.getElementById('works');
          appendBotMsg('滑到下方就是【自研作品与 Steam 展区】啦！未来游戏商店页、实机 PV 和开发日志都会首发挂在这～', '<div class="mascot-cta-bar"><a class="mascot-cta" href="gallery.html#view=works">🚀 去画廊作品专区 →</a></div>');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }},
        { label: '⚔️ 读《AI 圈二游化》可玩长文', onClick: function () { scheduleJump('posts/ai-circle.html', '⚔️ 打开可玩长文 →', '这篇超好玩！正文里藏了 84 个可点击科普词条，还能边读边抽 AI 娘！'); } },
        { label: '🗳️ 去投票催更 / 留便签', onClick: function () { scheduleJump('gallery.html#v18-poll', '🗳️ 直达投票与便签墙 →', '去给站主下期企划投一票，或者在公开便签墙留一句狠话催更！'); } },
        { label: '↩ 返回上一题', silent: true, onClick: renderGuideStep1 }
      ]);
    }
  }

  var chatIdx = { future: 0, joke: 0, secret: 0 };
  var CHAT_POOLS = {
    future: {
      sweet: [
        { t: '偷偷告诉你 💕 站主未来最大的计划，是把自己开发的独立游戏正式上架 Steam，到时候这里就是第一手宣传页、愿望单入口和开发日志基地！', url: '#works', cta: '🎮 看看自研展区' },
        { t: '这个站特意做成了「多域名可迁移架构」哦～以后不管挂多少个新域名、换什么服务器，站主的作品和我们的互动记忆都能完整搬家不丢失 ✨', url: 'gallery.html#view=works', cta: '🚀 查看作品进度' }
      ],
      normal: [
        { t: '剧透一下站主的野望：这里不只是画廊，未来会把自研独立游戏的 Steam 商店链接、实机 PV 和 Devlog 全都接进来，做成一个能撑十年的个人基地！', url: '#works', cta: '🎮 看自研作品区' },
        { t: '站主建这个站有个很实在的理由——「有了自己的域名，以后给朋友展示作品就不用老是发一堆零散文件了，发个链接直接开玩！」', url: 'gallery.html', cta: '🎴 去逛主馆' }
      ],
      tsundere: [
        { t: '哼，站主整天念叨着要做独立游戏上 Steam，画的大饼都快比我脸大了……不过他写起代码来倒还挺拼的，你先去作品区盯着他别摸鱼！', url: '#works', cta: '👀 去监工催更' }
      ]
    },
    joke: {
      sweet: [
        { t: '哈哈讲个幕后趣事：之前站主把旧版发给朋友看，朋友认真问了一句「这是某个 IP 的助手插件吗？」把站主笑到连夜做了我这个引导首页 💕', url: 'gallery.html#open=arena', cta: '🏟 去演武场乐一乐' },
        { t: 'AI 演武场里 9 位 AI 娘谁最爱抢戏？Grok 动不动就要发火箭，DeepSeek 每次都在炫耀省钱十连，Claude 大小姐喝着红茶就把人秒了～', url: 'gallery.html#open=arena', cta: '⚔️ 去围观斗蛐蛐' }
      ],
      normal: [
        { t: '碎嘴小笑话：站主每次打包网站都怕本地文件夹堆满垃圾压缩包，专门定下家规「每次发布必须清空旧垃圾」，强迫症晚期实锤了。', url: 'gallery.html', cta: '🎴 逛逛整洁主馆' },
        { t: 'AI 圈其实和二游一模一样：新模型发布叫「新卡池 UP」，降智叫「暗改倍率」，开源模型叫「良心送满命」——站主专门写了篇长文吐槽！', url: 'posts/ai-circle.html', cta: '📝 去看这篇长文' }
      ],
      tsundere: [
        { t: '笑话？最大的笑话就是明明写着我是纯静态假 AI，还真有人对着输入框狂问高数题……抽卡连保底都歪的人，在演武场押注通常也会反买别墅靠海。', url: 'gallery.html#open=arena', cta: '💸 去演武场押注' }
      ]
    },
    secret: {
      sweet: [
        { t: '悄悄告诉你一个隐藏彩蛋 💕 在 404 页面点 AI 娘头像能每天领 +2 券；顺便附赠暗号线索 #1：STAR（凑齐 3 段去输入框敲进去有惊喜）！', url: '404.html', cta: '🧭 去 404 领彩蛋' },
        { t: '全站 35 张画作里藏了 3 张「20 帧循环动态异画」，而且在画廊的典藏收藏册里还能导出专属的「夜航馆长护照 PNG」！', url: 'gallery.html#open=album', cta: '📖 打开典藏收藏册' }
      ],
      normal: [
        { t: '全站隐藏小技巧：没祈愿券抽卡千万别傻等，点进「夜航游乐场」玩拼图、猜画或者去 AI 演武场押注赢一场，立刻发券！', url: 'gallery.html#open=arcade', cta: '🕹 去游乐场赚券' }
      ],
      tsundere: [
        { t: '既然你问了我就勉强透露一个：首页如果把我惹到心情归零，或者对着输入框连问 4 次废话，我会直接把你踹去 404……至于 404 藏了什么，你自己作死试试？', url: '404.html', cta: '👀 先偷看 404' }
      ]
    }
  };

  function playChat(topic) {
    closeDrawer();
    var tier = getMoodTier();
    var pool = (CHAT_POOLS[topic] && CHAT_POOLS[topic][tier]) || CHAT_POOLS[topic].normal;
    var item = pool[chatIdx[topic] % pool.length];
    chatIdx[topic] += 1;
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
          appendBotMsg('现在画廊有 35 张图 + 3 张 20 帧隐藏动态卡，站长下次不如把我也画一张会眨眼挥手的动态立绘塞进卡池，当个隐藏彩蛋？💕',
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
          appendBotMsg('算你有眼光！尤其是那 3 张会动的隐藏动态立绘，站主调帧调了好久呢～', '<div class="mascot-cta-bar"><a class="mascot-cta" href="gallery.html#view=gallery">🖼 去细品画作 →</a></div>');
        }
      }},
      { label: '📢 催更自研独立游戏', delta: '-10', cls: 'is-provoke', onClick: function () { closeDrawer();
        spawnSpark('💦');
        var r = adjustMood(-10, 1, '催催催就知道催更！！你这么急，自己去 404 帮站主找 bug 去吧！💢');
        if (r === 'kicked') return;
        appendBotMsg('已经在做了（新建文件夹.jpg）！别光催我呀，有好点子直接去便签墙砸给站主！', '<div class="mascot-cta-bar"><a class="mascot-cta" href="gallery.html#v18-guestbook">📌 去便签墙催更 →</a></div>');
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
      ['🖼 纯享画廊视图', 'gallery.html#view=gallery'],
      ['🏟 AI 电子斗蛐蛐', 'gallery.html#open=arena'],
      ['🕹 夜航游乐场', 'gallery.html#open=arcade'],
      ['📖 典藏收藏册', 'gallery.html#open=album'],
      ['🎬 动态放映厅', 'gallery.html#v18-theater'],
      ['🎮 自研作品/Steam', 'gallery.html#view=works'],
      ['🗳️ 读者投票墙', 'gallery.html#v18-poll'],
      ['📌 访客便签墙', 'gallery.html#v18-guestbook'],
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
        actionHtml = '<a class="work-btn" href="gallery.html#open=arena">' + esc(w.actionLabel || '进入 AI 演武场') + ' →</a>';
      } else if (w.actionType === 'arcade') {
        actionHtml = '<a class="work-btn" href="gallery.html#open=arcade">' + esc(w.actionLabel || '进入游乐场') + ' →</a>';
      } else if (w.actionType === 'view:gallery') {
        actionHtml = '<a class="work-btn" href="gallery.html#view=gallery">' + esc(w.actionLabel || '前往纯享画廊') + ' →</a>';
      } else {
        actionHtml = '<a class="work-btn" href="gallery.html#v18-guestbook">' + esc(w.actionLabel || '投票催更 / 留建议') + ' →</a>';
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
        '<a class="art-thumb-card" href="gallery.html#view=gallery">' +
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

})();
