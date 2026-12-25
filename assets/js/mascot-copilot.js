/* zezeze V25.0 全站跨页陪玩向导挂件（gallery.html & posts/*.html） */
(function () {
  'use strict';
  if (document.getElementById('mascot-stage')) return; // 首页已有主舞台，不重复挂载

  var HIDE_KEY = 'zezeze_copilot_hidden';
  var rootPrefix = (document.body && document.body.getAttribute('data-root')) || '';

  function isOwner() {
    try { return localStorage.getItem('zezeze_owner_mode') === '1'; } catch (e) { return false; }
  }

  var style = document.createElement('style');
  style.textContent =
    '.ze-copilot{position:fixed;right:14px;bottom:84px;z-index:85;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}' +
    '.ze-copilot-bubble{pointer-events:auto;max-width:225px;padding:.48rem .7rem;border-radius:14px;border:1px solid rgba(251,191,36,.42);background:rgba(13,18,38,.92);color:#f8fafc;font-size:.76rem;line-height:1.45;box-shadow:0 12px 28px rgba(0,0,0,.42);opacity:0;transform:translateY(6px);transition:opacity .25s ease,transform .25s ease}' +
    '.ze-copilot-bubble.is-show{opacity:1;transform:none}' +
    '.ze-copilot-orb{pointer-events:auto;position:relative;width:48px;height:48px;border-radius:50%;border:2px solid rgba(251,191,36,.65);background:#0f172a;padding:0;cursor:pointer;box-shadow:0 10px 26px rgba(0,0,0,.45);overflow:hidden;transition:transform .2s ease}' +
    '.ze-copilot-orb:hover{transform:scale(1.08)}' +
    '.ze-copilot-orb img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.ze-copilot-x{pointer-events:auto;position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:#1e293b;color:#cbd5e1;font-size:10px;line-height:16px;text-align:center;cursor:pointer;padding:0}' +
    'html[data-theme="light"] .ze-copilot-bubble{background:rgba(255,252,245,.96);color:#2c241b;border-color:rgba(180,122,34,.4)}' +
    '@media(max-width:640px){.ze-copilot{right:10px;bottom:76px}.ze-copilot-orb{width:42px;height:42px}}';
  document.head.appendChild(style);

  if (sessionStorage.getItem(HIDE_KEY) === '1') return;

  var box = document.createElement('div');
  box.className = 'ze-copilot';
  box.innerHTML =
    '<div class="ze-copilot-bubble" id="ze-cp-bubble"></div>' +
    '<div style="position:relative">' +
      '<button type="button" class="ze-copilot-orb" id="ze-cp-orb" title="点击向导陪玩气泡 / 返回首页">' +
        '<img src="' + rootPrefix + 'assets/brand/mascot-live.webp" alt="向导陪玩">' +
      '</button>' +
      '<button type="button" class="ze-copilot-x" id="ze-cp-close" title="本次浏览隐藏挂件">×</button>' +
    '</div>';
  document.body.appendChild(box);

  var bub = document.getElementById('ze-cp-bubble');
  var orb = document.getElementById('ze-cp-orb');
  var cls = document.getElementById('ze-cp-close');
  var hideT = null;

  function say(txt, ms) {
    if (!bub) return;
    bub.textContent = txt;
    bub.classList.add('is-show');
    clearTimeout(hideT);
    hideT = setTimeout(function () { bub.classList.remove('is-show'); }, ms || 4600);
  }

  var lines = isOwner()
    ? ['站长巡检辛苦啦 👑 这里的抽卡和演武场我都帮您盯着呢！', '悄悄说：你在演武场里解锁我当隐藏第 10 位 Boss 了吗？', '暗号线索碎片 #3 就藏在全站最显眼的星轨里：BASE ✨']
    : ['我也跟过来陪你逛啦 ✨ 点我可以随机听吐槽，双击回首页！', '没祈愿券的话记得去游乐场玩小游戏或者演武场押注赚券哦～', '隐藏暗号线索 #3：BASE（集齐三段去首页输入框敲进去试试！）', '我在 AI 演武场里也是第 10 位参战选手哦，快去让我暴打 AI 娘！'];

  var idx = 0;
  orb.addEventListener('click', function () {
    say(lines[idx % lines.length]);
    idx++;
  });
  orb.addEventListener('dblclick', function () {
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
})();
