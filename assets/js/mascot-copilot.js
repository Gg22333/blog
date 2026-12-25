/* zezeze V27.8 全站跨页陪玩向导挂件（gallery.html & posts/*.html）— 防重叠 + 自由拖拽 */
(function () {
  'use strict';
  if (document.getElementById('mascot-stage')) return; // 首页已有主舞台，不重复挂载

  var HIDE_KEY = 'zezeze_copilot_hidden';
  var POS_KEY = 'zezeze_copilot_pos_v1';
  var rootPrefix = (document.body && document.body.getAttribute('data-root')) || '';

  function isOwner() {
    try { return localStorage.getItem('zezeze_owner_mode') === '1'; } catch (e) { return false; }
  }

  var style = document.createElement('style');
  style.textContent =
    '.ze-copilot{position:fixed;right:22px;bottom:204px;z-index:85;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;user-select:none;-webkit-user-select:none}' +
    '.ze-copilot.is-dragged{right:auto!important;bottom:auto!important}' +
    '.ze-copilot-bubble{pointer-events:auto;max-width:225px;padding:.48rem .7rem;border-radius:14px;border:1px solid rgba(251,191,36,.42);background:rgba(13,18,38,.92);color:#f8fafc;font-size:.76rem;line-height:1.45;box-shadow:0 12px 28px rgba(0,0,0,.42);opacity:0;transform:translateY(6px);transition:opacity .25s ease,transform .25s ease}' +
    '.ze-copilot-bubble.is-show{opacity:1;transform:none}' +
    '.ze-copilot-orb{pointer-events:auto;position:relative;width:48px;height:48px;border-radius:50%;border:2px solid rgba(251,191,36,.65);background:#0f172a;padding:0;cursor:grab;touch-action:none;box-shadow:0 10px 26px rgba(0,0,0,.45);overflow:hidden;transition:transform .2s ease}' +
    '.ze-copilot-orb:hover{transform:scale(1.08)}' +
    '.ze-copilot-orb.is-dragging{cursor:grabbing;transform:scale(1.04);transition:none}' +
    '.ze-copilot-orb img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}' +
    '.ze-copilot-x{pointer-events:auto;position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:#1e293b;color:#cbd5e1;font-size:10px;line-height:16px;text-align:center;cursor:pointer;padding:0}' +
    'html[data-theme="light"] .ze-copilot-bubble{background:rgba(255,252,245,.96);color:#2c241b;border-color:rgba(180,122,34,.4)}' +
    'html[data-theme="light"] #v27-ev-post-btn{color:#047857!important;border-color:rgba(4,120,87,.45)!important;background:rgba(16,185,129,.12)!important}' +
    '@media(max-width:640px){.ze-copilot{right:12px;bottom:168px}.ze-copilot-orb{width:42px;height:42px}}';
  document.head.appendChild(style);

  if (sessionStorage.getItem(HIDE_KEY) === '1') return;

  var box = document.createElement('div');
  box.className = 'ze-copilot';
  box.innerHTML =
    '<div class="ze-copilot-bubble" id="ze-cp-bubble"></div>' +
    '<div style="position:relative">' +
      '<button type="button" class="ze-copilot-orb" id="ze-cp-orb" title="点击随机吐槽 · 双击回首页 · 拖动可自由移动">' +
        '<img src="' + rootPrefix + 'assets/brand/mascot-live.webp" alt="向导陪玩" draggable="false">' +
      '</button>' +
      '<button type="button" class="ze-copilot-x" id="ze-cp-close" title="本次浏览隐藏挂件">×</button>' +
    '</div>';
  document.body.appendChild(box);

  var bub = document.getElementById('ze-cp-bubble');
  var orb = document.getElementById('ze-cp-orb');
  var cls = document.getElementById('ze-cp-close');
  var hideT = null;

  /* ---- 自由拖拽 + 视口边界钳位 + 位置记忆 ---- */
  function clampBoxPos(left, top) {
    var r = box.getBoundingClientRect();
    var w = Math.max(r.width || 56, 48);
    var h = Math.max(r.height || 56, 48);
    var maxX = Math.max(8, window.innerWidth - w - 8);
    var maxY = Math.max(8, window.innerHeight - h - 8);
    return {
      left: Math.min(Math.max(8, left), maxX),
      top: Math.min(Math.max(8, top), maxY)
    };
  }
  function applyBoxPos(left, top) {
    var c = clampBoxPos(left, top);
    box.classList.add('is-dragged');
    box.style.left = c.left + 'px';
    box.style.top = c.top + 'px';
    return c;
  }
  try {
    var savedPos = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
      applyBoxPos(savedPos.left, savedPos.top);
    }
  } catch (e) {}

  var dragState = { down: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0, suppressUntil: 0 };
  orb.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    var r = box.getBoundingClientRect();
    dragState.down = true;
    dragState.moved = false;
    dragState.sx = e.clientX;
    dragState.sy = e.clientY;
    dragState.ox = r.left;
    dragState.oy = r.top;
    orb.classList.add('is-dragging');
    if (orb.setPointerCapture) { try { orb.setPointerCapture(e.pointerId); } catch (err) {} }
  });
  orb.addEventListener('pointermove', function (e) {
    if (!dragState.down) return;
    var dx = e.clientX - dragState.sx;
    var dy = e.clientY - dragState.sy;
    if (!dragState.moved && Math.hypot(dx, dy) > 6) dragState.moved = true;
    if (dragState.moved) {
      e.preventDefault();
      applyBoxPos(dragState.ox + dx, dragState.oy + dy);
    }
  });
  function endDrag(e) {
    if (!dragState.down) return;
    dragState.down = false;
    orb.classList.remove('is-dragging');
    if (orb.releasePointerCapture && e && e.pointerId !== undefined) {
      try { orb.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    if (dragState.moved) {
      dragState.suppressUntil = Date.now() + 260;
      var r = box.getBoundingClientRect();
      try { localStorage.setItem(POS_KEY, JSON.stringify({ left: Math.round(r.left), top: Math.round(r.top) })); } catch (err) {}
    }
  }
  orb.addEventListener('pointerup', endDrag);
  orb.addEventListener('pointercancel', endDrag);
  window.addEventListener('resize', function () {
    if (box.classList.contains('is-dragged')) {
      var r = box.getBoundingClientRect();
      applyBoxPos(r.left, r.top);
    }
  });

  function say(txt, ms) {
    if (!bub) return;
    bub.textContent = txt;
    bub.classList.add('is-show');
    clearTimeout(hideT);
    hideT = setTimeout(function () { bub.classList.remove('is-show'); }, ms || 4600);
  }

  var lines = isOwner()
    ? ['站长巡检辛苦啦 👑 这里的抽卡和演武场我都帮您盯着呢！', '悄悄说：你在演武场里解锁我当隐藏第 10 位 Boss 了吗？', '暗号线索碎片 #3 就藏在全站最显眼的星轨里：BASE ✨']
    : [
        '我也跟过来陪你逛啦 ✨ 点我随机听吐槽，双击回首页，按住还能随便拖走！',
        '站长刚把 AI 斗蛐蛐、随笔留言和自研作品全拆成独立极速页，加载丝滑到飞起！',
        '听说隔壁大肥鱼又干了三碗白米饭，克劳德大小姐又一边喊 You\u2019re absolutely right 一边封号啦～',
        '没祈愿券先去游乐场攒本钱，再去独立演武场 arena.html 压注搏翻倍（余额全站互通哦）～',
        '隐藏暗号线索 #3：BASE（集齐三段去首页输入框敲进去试试！）',
        '纯手搓活人感、零 KV 写入不烧心——我在 AI 演武场里可是第 10 位隐藏 Boss！',
        '按 Ctrl+K 可以一键打开全站速览面板，还能翻 10 位角色的最新热梗语录墙！'
      ];

  var idx = 0;
  orb.addEventListener('click', function () {
    if (Date.now() < dragState.suppressUntil) return;
    say(lines[idx % lines.length]);
    idx++;
  });
  orb.addEventListener('dblclick', function () {
    if (Date.now() < dragState.suppressUntil) return;
    location.href = rootPrefix + 'index.html';
  });
  cls.addEventListener('click', function () {
    sessionStorage.setItem(HIDE_KEY, '1');
    box.remove();
  });

  // React to gacha pulls if on gallery.html
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#btn-pull-10, #btn-pull-1') : null;
    if (b) {
      setTimeout(function () {
        say(isOwner() ? '站长大人亲自验概率中～保佑出隐藏动态卡！✨' : '祈愿星轨启动中……祝你这发出 SP 或隐藏动态卡！✨', 3800);
      }, 600);
    }
  });

  setTimeout(function () {
    if (location.pathname.indexOf('ai-circle') !== -1) {
      say('这篇《AI 圈》正文里的蓝色梗词条全都能点开看科普哦！', 4200);
    }
  }, 1800);

  /* V26.0 文章页自动挂载「复制本文安利卡」按钮 */
  var proseEl = document.querySelector('.prose') || document.querySelector('article');
  if (proseEl && !document.getElementById('v26-post-share-btn')) {
    var bar = document.createElement('div');
    bar.style.cssText = 'margin:1.6rem 0 0.6rem;padding:.85rem 1rem;border-radius:14px;border:1px solid rgba(251,191,36,.32);background:rgba(251,191,36,.07);display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap;';
    bar.innerHTML = '<span style="font-size:.84rem;">✨ 觉得这篇写得有意思？一键复制带链接的安利文案发给朋友：</span><button type="button" id="v26-post-share-btn" style="padding:.42rem .9rem;border-radius:999px;border:1px solid rgba(244,114,182,.55);background:linear-gradient(135deg,rgba(139,92,246,.38),rgba(236,72,153,.38));color:#fff;font-size:.8rem;font-weight:700;cursor:pointer;">🔗 复制本文安利卡</button>';
    proseEl.appendChild(bar);
    var ev2Btn = document.createElement('button');
    ev2Btn.type = 'button'; ev2Btn.id = 'v27-ev-post-btn';
    ev2Btn.style.cssText = 'padding:.42rem .85rem;border-radius:999px;border:1px solid rgba(52,211,153,.55);background:rgba(52,211,153,.14);color:#6ee7b7;font-size:.78rem;font-weight:700;cursor:pointer;';
    ev2Btn.textContent = '🔍 收集证物 #2';
    ev2Btn.addEventListener('click', function () {
      try {
        var cf = JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}') || {};
        cf.evidence = Array.isArray(cf.evidence) ? cf.evidence : [];
        if (cf.evidence.indexOf('ev_post') === -1) cf.evidence.push('ev_post');
        localStorage.setItem('zezeze_cross_flags', JSON.stringify(cf));
        ev2Btn.textContent = '✅ 证物 #2 已收入 (' + cf.evidence.length + '/3)';
      } catch (e) {}
    });
    bar.appendChild(ev2Btn);
    var pBtn = document.getElementById('v26-post-share-btn');
    pBtn.addEventListener('click', function () {
      var ttl = (document.querySelector('h1') && document.querySelector('h1').textContent.trim()) || document.title;
      var txt = '安利一篇超有意思的文章《' + ttl + '》（来自 zezeze 个人创作基地）：' + location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          pBtn.textContent = '✅ 已复制安利卡！';
          setTimeout(function () { pBtn.textContent = '🔗 复制本文安利卡'; }, 2200);
        }).catch(function () { window.prompt('复制安利文案：', txt); });
      } else {
        window.prompt('复制安利文案：', txt);
      }
    });
  }
})();
