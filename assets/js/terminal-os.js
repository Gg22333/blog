/* ==========================================================================
   zezeze-os — 全站极客虚拟终端（版本号动态读取 window.ZEZEZE_VERSION） & 创作档案交互中枢
   - 支持全站呼出（主页 / 画廊 / 专栏文章 / 404）：按 ` / ~ 键，或点击入口按钮
   - 虚拟文件系统（ls / cd / pwd / cat / tree）：实时映射精选画作、专栏与向导娘值班日志
   - 跨模块联动（neofetch / open / search / evidence / court / reigns / mascot / theme / decrypt）
   - 100% 纯前端运行，零额外 Cloudflare KV 写入，完全兼容旧版 8 条指令
   ========================================================================== */
(function () {
  if (window.__ZEZEZE_TERM_OS_LOADED__) return;
  window.__ZEZEZE_TERM_OS_LOADED__ = true;

  var IS_POST_SUBDIR = /\/posts\//i.test(location.pathname);
  var BASE = IS_POST_SUBDIR ? '../' : '';
  var IS_HOME = /(?:^|\/)(?:index\.html)?$/i.test(location.pathname) && !IS_POST_SUBDIR;
  var IS_GALLERY = /gallery\.html$/i.test(location.pathname);

  /* ---------- 1. 注入自包含终端样式（不依赖具体页面 CSS） ---------- */
  if (!document.getElementById('zezeze-term-os-style')) {
    var st = document.createElement('style');
    st.id = 'zezeze-term-os-style';
    st.textContent =
      '.zt-drawer{position:fixed;left:0;right:0;top:0;z-index:10050;background:rgba(10,14,26,0.96);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(56,189,248,0.35);box-shadow:0 16px 48px rgba(0,0,0,0.55);color:#e2e8f0;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono",monospace;transform:translateY(-108%);transition:transform .24s cubic-bezier(.22,1,.36,1);display:flex;flex-direction:column;height:min(440px,68dvh);}' +
      '.zt-drawer.open{transform:translateY(0);}' +
      '.zt-drawer.is-max{height:92dvh;}' +
      '.zt-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;background:rgba(15,23,42,0.92);border-bottom:1px solid rgba(148,163,184,0.18);font-size:12px;user-select:none;}' +
      '.zt-title{display:flex;align-items:center;gap:8px;color:#38bdf8;font-weight:700;letter-spacing:.02em;}' +
      '.zt-dots{display:inline-flex;gap:5px;}' +
      '.zt-dots i{width:9px;height:9px;border-radius:50%;display:inline-block;}' +
      '.zt-dots i:nth-child(1){background:#f87171;}' +
      '.zt-dots i:nth-child(2){background:#fbbf24;}' +
      '.zt-dots i:nth-child(3){background:#34d399;}' +
      '.zt-actions{display:flex;align-items:center;gap:6px;}' +
      '.zt-btn{background:rgba(30,41,59,0.9);color:#cbd5e1;border:1px solid rgba(148,163,184,0.28);border-radius:6px;padding:3px 9px;font-size:12px;cursor:pointer;font-family:inherit;transition:background .15s,border-color .15s;}' +
      '.zt-btn:hover{background:rgba(56,189,248,0.2);border-color:#38bdf8;color:#fff;}' +
      '.zt-chips{display:flex;align-items:center;gap:6px;padding:6px 14px;overflow-x:auto;background:rgba(15,23,42,0.65);border-bottom:1px solid rgba(148,163,184,0.12);scrollbar-width:none;}' +
      '.zt-chips::-webkit-scrollbar{display:none;}' +
      '.zt-chip{flex:0 0 auto;background:rgba(30,41,59,0.85);color:#7dd3fc;border:1px solid rgba(56,189,248,0.25);border-radius:999px;padding:3px 10px;font-size:11.5px;cursor:pointer;font-family:inherit;white-space:nowrap;}' +
      '.zt-chip:hover{background:rgba(56,189,248,0.22);color:#fff;}' +
      '.zt-log{flex:1;overflow-y:auto;padding:12px 16px;font-size:13px;line-height:1.62;white-space:pre-wrap;word-break:break-word;}' +
      '.zt-line{margin:2px 0;}' +
      '.zt-cmd{color:#38bdf8;font-weight:700;}' +
      '.zt-ok{color:#34d399;}' +
      '.zt-warn{color:#fbbf24;}' +
      '.zt-err{color:#f87171;}' +
      '.zt-mascot{color:#f472b6;}' +
      '.zt-dim{color:#94a3b8;}' +
      '.zt-link{color:#7dd3fc;text-decoration:underline;cursor:pointer;background:none;border:none;padding:0;font:inherit;}' +
      '.zt-link:hover{color:#fff;}' +
      '.zt-row{display:flex;align-items:center;gap:8px;padding:9px 14px;background:rgba(2,6,23,0.92);border-top:1px solid rgba(56,189,248,0.22);}' +
      '.zt-prompt{color:#34d399;font-size:13px;white-space:nowrap;font-weight:700;}' +
      '.zt-input{flex:1;background:transparent;border:none;outline:none;color:#f8fafc;font-family:inherit;font-size:16px;min-width:0;}' +
      'html.zt-matrix-mode{filter:hue-rotate(85deg) saturate(1.55) contrast(1.08);}' +
      '@media(max-width:640px){.zt-drawer{height:76dvh;}.zt-log{font-size:12px;padding:10px 12px;}.zt-prompt{font-size:12px;}}';
    document.head.appendChild(st);
  }

  /* ---------- 2. 数据与状态读取助手 ---------- */
  function getSiteData() {
    return window.SITE_DATA || { artworks: [], posts: [], creator: {} };
  }
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function getUnlockedIds() {
    var st = readJSON('zezeze_gacha_state_v1', {});
    if (Array.isArray(st)) return st;
    if (st && Array.isArray(st.unlocked)) return st.unlocked;
    if (st && st.collection && typeof st.collection === 'object') return Object.keys(st.collection);
    return [];
  }
  function getTickets() {
    var eco = readJSON('zezeze_v17_economy', null);
    if (eco && typeof eco.tickets === 'number') return eco.tickets;
    var gs = readJSON('zezeze_gacha_state_v1', null);
    if (gs && typeof gs.tickets === 'number') return gs.tickets;
    return 0;
  }
  function addTickets(n) {
    var eco = readJSON('zezeze_v17_economy', { tickets: 0 });
    if (typeof eco.tickets !== 'number') eco.tickets = 0;
    eco.tickets += n;
    saveJSON('zezeze_v17_economy', eco);
    return eco.tickets;
  }
  function getStardustInfo() {
    var meta = readJSON('zezeze_v7_meta', null) || readJSON('zezeze_meta_v7', null) || {};
    return {
      stardust: typeof meta.stardust === 'number' ? meta.stardust : 0,
      title: meta.title || '夜航见习馆员'
    };
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- 3. 虚拟文件系统（VFS） ---------- */
  var cwd = '/home/zezeze';

  function getVFS() {
    var D = getSiteData();
    var arts = Array.isArray(D.artworks) ? D.artworks : [];
    var posts = Array.isArray(D.posts) ? D.posts : [];
    var cr = D.creator || {};
    var worksDir = {};
    arts.forEach(function (a) {
      worksDir[a.id + '.txt'] =
        '【画作档案】' + (a.title || a.id) + '\n' +
        'ID      : ' + a.id + '\n' +
        '稀有度  : ' + (a.rarity || 'R') + (a.animated ? ' (20帧动态卡)' : '') + '\n' +
        '系列    : ' + (a.series || '精选') + '\n' +
        '简介    : ' + (a.desc || a.note || '收录于 zezeze 集换画廊') + '\n' +
        '快捷指令: 输入 "open ' + a.id + '" 可直达灯箱大图欣赏';
    });

    var postsDir = {};
    posts.forEach(function (p, idx) {
      var slug = (p.url || p.slug || ('post-' + (idx + 1))).replace(/^posts\//, '').replace(/\.html$/, '');
      postsDir[slug + '.md'] =
        '# ' + (p.title || slug) + '\n' +
        '日期: ' + (p.date || '2026') + ' | 分类: ' + (p.category || '随笔') + '\n' +
        '摘要: ' + (p.summary || p.desc || '点击阅读全文') + '\n' +
        '直达: 输入 "open post ' + slug + '" 跳转阅读';
    });

    return {
      '/home/zezeze': {
        type: 'dir',
        children: ['README.md', 'about.txt', 'works', 'posts', 'games', 'diary']
      },
      '/home/zezeze/README.md': {
        type: 'file',
        content:
          '# zezeze · 个人创作基地 (' + ('zezeze-os v' + (window.ZEZEZE_VERSION || '30.64')) + ')\n' +
          '这里不是纯文字博客，而是围绕「精选画作 / 20 帧动图 / AI 专栏 / 独立游戏蓝图」构建的交互式展示馆。\n' +
          '- 收录内容: 精选画廊 / 动态立绘 / AI 专栏 / 独立游戏蓝图\n' +
          '- 架构原则: 零构建静态站 + 纯前端本地交互（0 额外 KV 消耗）\n' +
          '提示: 试试 "ls works"、"cat diary/secret_clue.txt" 或 "neofetch"。'
      },
      '/home/zezeze/about.txt': {
        type: 'file',
        content:
          '站长    : ' + (cr.name || 'zezeze') + '\n' +
          '定位    : ' + (cr.role || '独立创作者 / AI 绘图与动效实验 / 未来独立游戏开发者') + '\n' +
          '主站    : https://zezeze.bbroot.com/\n' +
          '镜像    : https://zezeze-blog.pages.dev/\n' +
          '简介    : ' + (cr.bio || '用画作、动图、文章和奇思妙想搭建自己的网络小窝。')
      },
      '/home/zezeze/works': { type: 'dir', children: Object.keys(worksDir), files: worksDir },
      '/home/zezeze/posts': { type: 'dir', children: Object.keys(postsDir), files: postsDir },
      '/home/zezeze/games': {
        type: 'dir',
        children: ['steam_roadmap.txt', 'arcade_games.txt'],
        files: {
          'steam_roadmap.txt':
            '【独立游戏 / Steam 蓝图】\n' +
            '- 状态: 筹备与原型探索中（拒绝画空饼，持续在站内做机制微实验）\n' +
            '- 当前站内机制试验田:\n' +
            '  1. 代班站长 7 日生存（数值平衡卡牌抉择） -> 输入 "reigns"\n' +
            '  2. 全站网页侦探案（跨页面搜证与拍桌指证） -> 输入 "evidence"\n' +
            '  3. AI 演武场（画作遗物卡组 + 动态赔率 + 战中战术） -> 输入 "open arena"',
          'arcade_games.txt':
            '【夜航游乐场】\n' +
            '包含画作 PK 锦标赛、拼图、猜画、拼贴墙与 Lo-Fi 数字画框放映厅。\n' +
            '输入 "open arcade" 或 "open frame" 即可直达。'
        }
      },
      '/home/zezeze/diary': {
        type: 'dir',
        children: ['day01.log', 'night_shift.log', 'secret_clue.txt'],
        files: {
          'day01.log':
            '[09:00] 向导娘上线值班！今天的主要任务是把来访的客人带去逛画廊、看专栏，绝对不让任何一个板块吃灰。\n' +
            '[14:30] 站长强调：严禁搞什么假充值弹窗，咱们的灵魂是展示真正的精选作品！',
          'night_shift.log':
            '[23:45] 深夜提醒：22:00 之后别再给我灌冰美式了，会失眠扣心情的！递一杯热可可我会超开心 (+20) ☕\n' +
            '[01:12] 如果有人在 404 页面反复嘴硬，我就把整个 404 的 CSS 拆掉让他自己拼回来 哼。',
          'secret_clue.txt':
            '[机密备忘 · 侦探案 & ARG 线索]\n' +
            '1. 全站失踪原画案的 3 件证物藏在：\n' +
            '   - 证物 #1：画廊任意画作的【大图灯箱】底部\n' +
            '   - 证物 #2：专栏文章的【分享功能条】\n' +
            '   - 证物 #3：AI 竞技场任意角色的【详情档案】\n' +
            '2. 极客暗号：试试在终端直接输入 "decrypt STAR-404-BASE"'
        }
      }
    };
  }

  function resolvePath(target) {
    if (!target || target === '~') return '/home/zezeze';
    var baseParts = target.charAt(0) === '/' ? [] : cwd.split('/').filter(Boolean);
    var parts = target.split('/');
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p || p === '.') continue;
      if (p === '..') { if (baseParts.length > 2) baseParts.pop(); }
      else baseParts.push(p);
    }
    return '/' + baseParts.join('/');
  }

  function lookupNode(path) {
    var vfs = getVFS();
    if (vfs[path]) return vfs[path];
    var slash = path.lastIndexOf('/');
    var dirPath = path.slice(0, slash) || '/';
    var fileName = path.slice(slash + 1);
    var parent = vfs[dirPath];
    if (parent && parent.files && parent.files[fileName]) {
      return { type: 'file', content: parent.files[fileName] };
    }
    return null;
  }

  /* ---------- 4. 构建 DOM ---------- */
  var drawer = document.createElement('div');
  drawer.className = 'zt-drawer';
  drawer.id = 'zezeze-term-drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-label', 'zezeze-os 极客终端');
  drawer.innerHTML =
    '<div class="zt-bar">' +
      '<div class="zt-title"><span class="zt-dots"><i></i><i></i><i></i></span><span>' + ('zezeze-os v' + (window.ZEZEZE_VERSION || '30.64')) + ' · 创作者交互终端</span></div>' +
      '<div class="zt-actions">' +
        '<button type="button" class="zt-btn" data-zt-act="max" title="放大/还原">⛶</button>' +
        '<button type="button" class="zt-btn" data-zt-act="clear" title="清屏">清屏</button>' +
        '<button type="button" class="zt-btn" data-zt-act="close" title="关闭 (Esc / ~)">✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="zt-chips">' +
      '<button type="button" class="zt-chip" data-zt-cmd="help">help</button>' +
      '<button type="button" class="zt-chip" data-zt-cmd="neofetch">neofetch</button>' +
      '<button type="button" class="zt-chip" data-zt-cmd="ls">ls</button>' +
      '<button type="button" class="zt-chip" data-zt-cmd="cat diary/secret_clue.txt">🔍 隐藏线索</button>' +
      '<button type="button" class="zt-chip" data-zt-cmd="evidence">⚖️ 证物进度</button>' +
      '<button type="button" class="zt-chip" data-zt-cmd="mascot pet">💕 云撸向导娘</button>' +
      '<button type="button" class="zt-chip" data-zt-cmd="reigns">👑 代班站长</button>' +
      '<button type="button" class="zt-chip" data-zt-cmd="sudo rm -rf /">💣 整活 sudo</button>' +
    '</div>' +
    '<div class="zt-log" id="zt-log"></div>' +
    '<div class="zt-row">' +
      '<span class="zt-prompt" id="zt-prompt">zezeze@base:~$</span>' +
      '<input class="zt-input" id="zt-in" type="text" autocomplete="off" spellcheck="false" placeholder="输入命令（如 help / neofetch / ls works / Tab 补全）">' +
    '</div>';
  document.body.appendChild(drawer);

  var logEl = drawer.querySelector('#zt-log');
  var inputEl = drawer.querySelector('#zt-in');
  var promptEl = drawer.querySelector('#zt-prompt');
  var cmdHistory = [];
  var histIdx = -1;

  function updatePrompt() {
    var shortCwd = cwd === '/home/zezeze' ? '~' : cwd.replace('/home/zezeze', '~');
    promptEl.textContent = 'zezeze@base:' + shortCwd + '$';
  }

  function printLine(text, cls, isHtml) {
    var div = document.createElement('div');
    div.className = 'zt-line' + (cls ? ' ' + cls : '');
    if (isHtml) div.innerHTML = text;
    else div.textContent = text;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
  }

  printLine('' + ('zezeze-os v' + (window.ZEZEZE_VERSION || '30.64')) + ' ready. 输入 "help" 查看全部指令，支持 Tab 补全与 ↑/↓ 历史记录。', 'zt-dim');
  printLine('提示：试试 "neofetch" 查看全站档案，或 "ls" / "cat diary/secret_clue.txt" 探索隐藏线索。', 'zt-ok');

  function openTerm() {
    drawer.classList.add('open');
    setTimeout(function () { inputEl.focus(); }, 40);
  }
  function closeTerm() {
    drawer.classList.remove('open');
  }
  function toggleTerm() {
    if (drawer.classList.contains('open')) closeTerm();
    else openTerm();
  }

  /* ---------- 5. 核心指令解析器 ---------- */
  var ALL_CMDS = [
    'help', 'neofetch', 'whoami', 'pwd', 'ls', 'cd', 'cat', 'tree',
    'search', 'grep', 'list', 'open', 'evidence', 'case', 'court',
    'reigns', 'mascot', 'theme', 'stardust', 'wish 10', 'cinema',
    'decrypt', 'ping', 'sudo', 'history', 'clear', 'exit'
  ];

  function runCommand(raw) {
    var val = (raw || '').trim();
    if (!val) return;
    cmdHistory.push(val);
    histIdx = cmdHistory.length;
    printLine(promptEl.textContent + ' ' + val, 'zt-cmd');

    var parts = val.split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var argStr = val.slice(parts[0].length).trim();
    var D = getSiteData();
    var arts = Array.isArray(D.artworks) ? D.artworks : [];
    var posts = Array.isArray(D.posts) ? D.posts : [];

    if (cmd === 'clear') {
      logEl.innerHTML = '';
      return;
    }
    if (cmd === 'exit' || cmd === 'quit') {
      closeTerm();
      return;
    }
    if (cmd === 'help' || cmd === '?') {
      printLine(
        '=== ' + ('zezeze-os v' + (window.ZEZEZE_VERSION || '30.64')) + ' 指令速查 ===\n' +
        '[档案与文件]  ls [目录] | cd <目录> | pwd | cat <文件> | tree | search <关键词>\n' +
        '[作品与跳转]  open <画作ID | gallery | arena | frame | arcade | home | post <slug>>\n' +
        '[全站联动]    neofetch | evidence (查侦探案进度) | court (拍桌指证) | reigns (代班站长)\n' +
        '[向导娘交互]  mascot status | mascot pet | mascot say <台词>\n' +
        '[视觉与经典]  theme [dark|light|matrix|reset] | wish 10 | list | stardust | cinema\n' +
        '[极客彩蛋]    decrypt STAR-404-BASE | ping | sudo <任意命令> | history | clear | exit',
        'zt-ok'
      );
      return;
    }

    if (cmd === 'whoami') {
      printLine('zezeze · 个人创作基地 (' + arts.length + ' 精选画作 / ' + posts.length + ' 专栏文章)', 'zt-ok');
      return;
    }

    if (cmd === 'pwd') {
      printLine(cwd, 'zt-dim');
      return;
    }

    if (cmd === 'history') {
      printLine(cmdHistory.map(function (c, i) { return (i + 1) + '  ' + c; }).join('\n'), 'zt-dim');
      return;
    }

    if (cmd === 'tree') {
      printLine(
        '/home/zezeze\n' +
        '├── README.md\n' +
        '├── about.txt\n' +
        '├── works/     (' + arts.length + ' 张精选画作档案)\n' +
        '├── posts/     (' + posts.length + ' 篇专栏文章)\n' +
        '├── games/     (steam_roadmap.txt, arcade_games.txt)\n' +
        '└── diary/     (day01.log, night_shift.log, secret_clue.txt)',
        'zt-ok'
      );
      return;
    }

    if (cmd === 'ls') {
      var targetDir = resolvePath(argStr || cwd);
      var node = lookupNode(targetDir);
      if (!node) { printLine('ls: 找不到路径 "' + argStr + '"', 'zt-err'); return; }
      if (node.type === 'file') { printLine(argStr, 'zt-ok'); return; }
      var items = node.children || [];
      if (items.length > 24) {
        printLine(items.slice(0, 24).join('   ') + '\n... 共 ' + items.length + ' 项（可用 "search <关键词>" 精准检索）', 'zt-ok');
      } else {
        printLine(items.join('   '), 'zt-ok');
      }
      return;
    }

    if (cmd === 'cd') {
      var nextPath = resolvePath(argStr || '~');
      var nd = lookupNode(nextPath);
      if (!nd || nd.type !== 'dir') {
        printLine('cd: "' + (argStr || '') + '" 不是有效目录（可用 ls 查看）', 'zt-err');
        return;
      }
      cwd = nextPath;
      updatePrompt();
      return;
    }

    if (cmd === 'cat') {
      if (!argStr) { printLine('用法: cat <文件名>（例如 cat README.md 或 cat diary/secret_clue.txt）', 'zt-warn'); return; }
      var fp = resolvePath(argStr);
      var fnode = lookupNode(fp);
      if (!fnode && !/\.txt$|\.md$|\.log$/.test(argStr)) {
        fnode = lookupNode(resolvePath(argStr + '.txt')) || lookupNode(resolvePath(argStr + '.md'));
      }
      if (!fnode || fnode.type !== 'file') {
        printLine('cat: 找不到文件 "' + argStr + '"', 'zt-err');
        return;
      }
      printLine(fnode.content, '');
      return;
    }

    if (cmd === 'neofetch') {
      var unlocked = getUnlockedIds().length;
      var cf = readJSON('zezeze_cross_flags', {});
      var ms = readJSON('zezeze_mascot_v22', { mood: 75, affection: 15 });
      var evArr = Array.isArray(cf.evidence) ? cf.evidence : []; var evCount = evArr.length;
      var now = new Date();
      var hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      printLine(
        '  ███████╗███████╗███████╗   zezeze@base\n' +
        '  ╚══███╔╝██╔════╝╚══███╔╝   -----------------------\n' +
        '    ███╔╝ █████╗    ███╔╝    OS     : ' + ('zezeze-os v' + (window.ZEZEZE_VERSION || '30.64')) + ' (Zero-Build)\n' +
        '   ███╔╝  ██╔══╝   ███╔╝     Time   : ' + hhmm + ' (Local)\n' +
        '  ███████╗███████╗███████╗   Works  : ' + unlocked + ' / ' + arts.length + ' 已解锁 | ' + posts.length + ' 专栏\n' +
        '  ╚══════╝╚══════╝╚══════╝   Wallet : ' + getTickets() + ' 祈愿券 | ' + getStardustInfo().stardust + ' 星尘\n' +
        '                             Mascot : 心情 ' + (ms.mood || 75) + ' / 好感 ' + (ms.affection || 0) + (cf.goldenSkin ? ' [★星穹金装]' : '') + '\n' +
        '                             Case   : 侦探案证物 ' + evCount + ' / 3',
        'zt-ok'
      );
      return;
    }

    if (cmd === 'stardust') {
      var si = getStardustInfo();
      printLine('Stardust: ' + si.stardust + ' | Tickets: ' + getTickets() + ' | Title: ' + si.title, 'zt-ok');
      return;
    }

    if (cmd === 'list') {
      var topArts = arts.filter(function (a) { return a.rarity === 'SP' || a.rarity === 'SSR'; });
      if (!topArts.length) { printLine('当前页面未载入画作数据。', 'zt-warn'); return; }
      printLine(topArts.map(function (a) { return '[' + a.rarity + '] ' + a.id + ' — ' + a.title; }).join('\n'), 'zt-ok');
      printLine('提示：输入 "open <id>" 可直接看大图。', 'zt-dim');
      return;
    }

    if (cmd === 'search' || cmd === 'grep') {
      if (!argStr) { printLine('用法: search <关键词>（支持搜画作标题、标签、ID 或文章）', 'zt-warn'); return; }
      var q = argStr.toLowerCase();
      var hitArts = arts.filter(function (a) {
        return (a.id + ' ' + (a.title || '') + ' ' + (a.series || '') + ' ' + (a.desc || '')).toLowerCase().indexOf(q) !== -1;
      });
      var hitPosts = posts.filter(function (p) {
        return ((p.title || '') + ' ' + (p.summary || '') + ' ' + (p.category || '')).toLowerCase().indexOf(q) !== -1;
      });
      if (!hitArts.length && !hitPosts.length) {
        printLine('未找到包含 "' + argStr + '" 的画作或文章。', 'zt-warn');
        return;
      }
      hitArts.slice(0, 8).forEach(function (a) {
        printLine(
          '🎨 [' + esc(a.rarity || 'R') + '] ' + esc(a.title) + ' (' + esc(a.id) + ') — ' +
          '<button type="button" class="zt-link" data-zt-open-art="' + esc(a.id) + '">打开灯箱 ↗</button>',
          'zt-ok', true
        );
      });
      hitPosts.slice(0, 5).forEach(function (p) {
        var href = BASE + (p.url || 'blog.html');
        printLine(
          '📝 [专栏] ' + esc(p.title) + ' — <a class="zt-link" href="' + esc(href) + '">阅读全文 ↗</a>',
          'zt-ok', true
        );
      });
      return;
    }

    if (cmd === 'open') {
      if (!argStr) { printLine('用法: open <画作ID | gallery | arena | frame | arcade | home | post <slug>>', 'zt-warn'); return; }
      var sub = parts[1].toLowerCase();
      if (sub === 'home' || sub === 'index') { location.href = BASE + 'index.html'; return; }
      if (sub === 'gallery') { location.href = BASE + 'gallery.html'; return; }
      if (sub === 'arena') { location.href = BASE + 'arena.html'; return; }
      if (sub === 'frame') { location.href = BASE + 'gallery.html#open=frame'; return; }
      if (sub === 'arcade') { location.href = BASE + 'gallery.html#open=arcade'; return; }
      if (sub === 'post' && parts[2]) {
        var slug = parts[2].replace(/\.html$|\.md$/, '');
        location.href = (IS_POST_SUBDIR ? '' : 'posts/') + slug + '.html';
        return;
      }
      var artMatch = arts.find(function (a) { return a.id.toLowerCase() === sub; });
      if (artMatch) {
        closeTerm();
        if (IS_GALLERY) {
          location.hash = 'art=' + encodeURIComponent(artMatch.id);
          window.dispatchEvent(new HashChangeEvent('hashchange'));
        } else {
          location.href = BASE + 'gallery.html#art=' + encodeURIComponent(artMatch.id);
        }
        return;
      }
      printLine('未找到目标 "' + argStr + '"，试试 "list" 或 "search <关键词>"。', 'zt-err');
      return;
    }

    if (cmd === 'evidence' || cmd === 'case') {
      var cf2 = readJSON('zezeze_cross_flags', {});
      var evList = Array.isArray(cf2.evidence) ? cf2.evidence : [];
      var e1 = evList.indexOf('ev_art') !== -1 ? '✅ 已收集（匿名纸条）' : '⬜ 未收集（去画廊点开任意画作灯箱底部查找）';
      var e2 = evList.indexOf('ev_post') !== -1 ? '✅ 已收集（可疑封号记录）' : '⬜ 未收集（去专栏文章页的分享功能条查找）';
      var e3 = evList.indexOf('ev_arena') !== -1 ? '✅ 已收集（红温飞踢鞋印）' : '⬜ 未收集（去 AI 竞技场点开角色详情档案查找）';
      printLine(
        '=== ⚖️ 全站网页侦探案 · 证物清单 ===\n' +
        '证物 #1（画廊灯箱） : ' + e1 + '\n' +
        '证物 #2（文章分享条）: ' + e2 + '\n' +
        '证物 #3（竞技场档案）: ' + e3 + '\n' +
        (cf2.goldenSkin ? '🎉 本案已破！已永久解锁【向导娘 · 星穹金装皮肤】。' : '提示：集齐证物后输入 "court" 即可开庭拍桌指证！'),
        'zt-warn'
      );
      return;
    }

    if (cmd === 'court') {
      if (window.ZEZEZE_HOME && typeof window.ZEZEZE_HOME.openCourt === 'function') {
        closeTerm();
        window.ZEZEZE_HOME.openCourt();
      } else {
        printLine('正在传送回主页法庭……', 'zt-ok');
        location.href = BASE + 'index.html#open=court';
      }
      return;
    }

    if (cmd === 'reigns') {
      if (window.ZEZEZE_HOME && typeof window.ZEZEZE_HOME.openReigns === 'function') {
        closeTerm();
        window.ZEZEZE_HOME.openReigns();
      } else {
        printLine('正在传送回主页启动「👑 代班站长 7 日生存」……', 'zt-ok');
        location.href = BASE + 'index.html#open=reigns';
      }
      return;
    }

    if (cmd === 'mascot') {
      var act = (parts[1] || 'status').toLowerCase();
      var ms2 = readJSON('zezeze_mascot_v22', { mood: 75, affection: 15, angryTrips: 0 });
      var cf3 = readJSON('zezeze_cross_flags', {});
      if (act === 'status') {
        printLine(
          '[向导娘状态] 心情: ' + (ms2.mood || 75) + ' | 好感: ' + (ms2.affection || 0) +
          ' | 404 冷静次数: ' + (ms2.angryTrips || 0) +
          ' | 皮肤: ' + (cf3.goldenSkin ? '★ 星穹金装' : '默认星轨'),
          'zt-mascot'
        );
      } else if (act === 'pet') {
        ms2.mood = Math.min(100, (ms2.mood || 75) + 5);
        ms2.affection = (ms2.affection || 0) + 3;
        saveJSON('zezeze_mascot_v22', ms2);
        if (window.ZEZEZE_HOME && typeof window.ZEZEZE_HOME.adjustMood === 'function') {
          window.ZEZEZE_HOME.adjustMood(5, 3);
        }
        printLine('💕 [向导娘] 诶？！你怎么从命令行里伸手摸我头啊！！好感 +3、心情 +5（当前好感 ' + ms2.affection + '）', 'zt-mascot');
      } else if (act === 'say') {
        var line = parts.slice(2).join(' ').trim();
        if (!line) { printLine('用法: mascot say <想让向导娘念的台词>', 'zt-warn'); return; }
        if (window.ZEZEZE_HOME && typeof window.ZEZEZE_HOME.mascotSay === 'function') {
          window.ZEZEZE_HOME.mascotSay('📣 [终端传话] ' + line);
          printLine('已通过主页向导娘播报！', 'zt-mascot');
        } else {
          printLine('💕 [向导娘远程复读] 「' + line + '」', 'zt-mascot');
        }
      } else {
        printLine('用法: mascot status | mascot pet | mascot say <台词>', 'zt-warn');
      }
      return;
    }

    if (cmd === 'theme') {
      var mode = (parts[1] || '').toLowerCase();
      if (mode === 'matrix') {
        document.documentElement.classList.add('zt-matrix-mode');
        printLine('🟢 已开启 Matrix 极客荧光模式！输入 "theme reset" 可随时还原。', 'zt-ok');
        return;
      }
      if (mode === 'reset') {
        document.documentElement.classList.remove('zt-matrix-mode');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--accent-2');
        printLine('♻️ 已还原默认配色与滤镜。', 'zt-ok');
        return;
      }
      if (mode === 'dark' || mode === 'light') {
        document.documentElement.setAttribute('data-theme', mode);
        try { localStorage.setItem('theme', mode); } catch (e) {}
        printLine('主题已切换为: ' + mode, 'zt-ok');
        return;
      }
      var tbtn = document.getElementById('theme-toggle');
      if (tbtn) tbtn.click();
      else {
        var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', cur);
        try { localStorage.setItem('theme', cur); } catch (e) {}
      }
      printLine('已切换明暗主题。', 'zt-ok');
      return;
    }

    if (val.toLowerCase() === 'wish 10') {
      var wb = document.getElementById('wish-btn-10') || document.getElementById('dex-wish-10');
      if (wb) {
        closeTerm();
        wb.click();
        printLine('Launching 10-pull...', 'zt-ok');
      } else {
        printLine('正在跳转画廊执行十连祈愿……', 'zt-ok');
        location.href = BASE + 'gallery.html';
      }
      return;
    }

    if (cmd === 'cinema') {
      if (typeof window.__ZEZEZE_OPEN_CINEMA__ === 'function') {
        closeTerm();
        window.__ZEZEZE_OPEN_CINEMA__();
      } else {
        printLine('正在跳转画廊开启 Lo-Fi 数字画框放映厅……', 'zt-ok');
        location.href = BASE + 'gallery.html#open=frame';
      }
      return;
    }

    if (cmd === 'sudo') {
      var cf4 = readJSON('zezeze_cross_flags', {});
      cf4.terminalHacker = true;
      cf4.terminalHackerAck = false;
      saveJSON('zezeze_cross_flags', cf4);
      printLine('[SECURITY ALERT] 权限被拦截！', 'zt-err');
      printLine('💢 [向导娘] 一巴掌拍开了你的键盘：「想敲 sudo 删库跑路？先去 "reigns" 当 7 天代班站长活下来再说！」', 'zt-mascot');
      return;
    }

    if (cmd === 'decrypt' || val.toUpperCase() === 'STAR-404-BASE') {
      var code = (cmd === 'decrypt' ? argStr : val).toUpperCase();
      if (code === 'STAR-404-BASE') {
        var cf5 = readJSON('zezeze_cross_flags', {});
        printLine('🔓 Decrypting STAR-404-BASE ... [OK] 欢迎抵达星轨隐藏频道！', 'zt-ok');
        if (!cf5.terminalArgClaimed) {
          cf5.terminalArgClaimed = true;
          saveJSON('zezeze_cross_flags', cf5);
          var nt = addTickets(2);
          printLine('🎁 极客暗号首次认证奖励：+2 张祈愿券（当前 ' + nt + ' 张）！', 'zt-warn');
        } else {
          printLine('你已领取过本暗号的首次奖励，欢迎常回终端串门～', 'zt-dim');
        }
        printLine('✨ [向导娘] 居然真被你翻出隐藏暗号了！顺带提示：去主页找我聊「侦探」或敲 "evidence" 可以开庭破案拿金装皮肤哦。', 'zt-mascot');
      } else {
        printLine('解密失败：未知密文 "' + (code || '') + '"（提示：翻翻 diary/secret_clue.txt）', 'zt-err');
      }
      return;
    }

    if (cmd === 'ping') {
      var host = argStr || 'zezeze.bbroot.com';
      printLine(
        'PING ' + host + ' (127.0.0.1): 56 data bytes\n' +
        '64 bytes from ' + host + ': icmp_seq=0 ttl=64 time=0.42 ms (零构建静态直出)\n' +
        '64 bytes from ' + host + ': icmp_seq=1 ttl=64 time=0.38 ms (KV 零冗余写入)\n' +
        '--- ' + host + ' ping statistics: 0% packet loss ---',
        'zt-ok'
      );
      return;
    }

    printLine('未知指令: "' + val + '"（输入 "help" 查看全部指令，或直接点上方快捷标签）', 'zt-err');
  }

  /* ---------- 6. 事件绑定（点击、Tab 补全、上下键历史、全局 ~ 键） ---------- */
  drawer.addEventListener('click', function (e) {
    var actBtn = e.target.closest('[data-zt-act]');
    if (actBtn) {
      var act = actBtn.dataset.ztAct;
      if (act === 'close') closeTerm();
      else if (act === 'clear') logEl.innerHTML = '';
      else if (act === 'max') drawer.classList.toggle('is-max');
      return;
    }
    var chip = e.target.closest('[data-zt-cmd]');
    if (chip) {
      runCommand(chip.dataset.ztCmd);
      inputEl.focus();
      return;
    }
    var artBtn = e.target.closest('[data-zt-open-art]');
    if (artBtn) {
      runCommand('open ' + artBtn.dataset.ztOpenArt);
    }
  });

  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var v = inputEl.value;
      inputEl.value = '';
      runCommand(v);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length && histIdx > 0) {
        histIdx--;
        inputEl.value = cmdHistory[histIdx];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx < cmdHistory.length - 1) {
        histIdx++;
        inputEl.value = cmdHistory[histIdx];
      } else {
        histIdx = cmdHistory.length;
        inputEl.value = '';
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      var cur = inputEl.value.trim().toLowerCase();
      if (!cur) return;
      var hit = ALL_CMDS.find(function (c) { return c.indexOf(cur) === 0; });
      if (hit) inputEl.value = hit + (hit.indexOf(' ') === -1 ? ' ' : '');
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeTerm();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '`' || e.key === '~') {
      var tag = document.activeElement && document.activeElement.tagName;
      if (document.activeElement === inputEl) {
        e.preventDefault();
        closeTerm();
        return;
      }
      if (!/INPUT|TEXTAREA/.test(tag || '') && !(document.activeElement && document.activeElement.isContentEditable)) {
        e.preventDefault();
        toggleTerm();
      }
    } else if (e.key === 'Escape' && drawer.classList.contains('open')) {
      closeTerm();
    }
  });

  window.ZEZEZE_TERM = {
    open: openTerm,
    close: closeTerm,
    toggle: toggleTerm,
    run: function (cmd) { openTerm(); runCommand(cmd); }
  };
})();
