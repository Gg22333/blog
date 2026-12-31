/* ==========================================================================
   zezeze · 个人创作基地 · 全站动态知识库与按需检索模块 (home-kb.js · V30.62)
   独立零构建模块：从 window.ZEZEZE_DATA 动态编译 8 大主题，按模型档位按需注入
   ========================================================================== */
(function () {
  'use strict';
    // ── V30.62: 全站动态知识库与按模型档位自适应按需检索（轻量本地 RAG，不一次性塞满上下文） ──
    var _kbCache = null;
    function buildSiteKnowledgeBase() {
      if (_kbCache) return _kbCache;
      var D = window.ZEZEZE_DATA || {};
      var arts = Array.isArray(D.artworks) ? D.artworks : [];
      var rarCnt = { SP: 0, SSR: 0, SR: 0, R: 0 };
      arts.forEach(function (a) { if (a && rarCnt[a.rarity] !== undefined) rarCnt[a.rarity] += 1; });
      var sampleArts = arts.slice(0, 6).map(function (a) { return a.title + '(' + a.rarity + ')'; }).join('、');
      var seriesList = Array.isArray(D.series) ? D.series.map(function (s) { return s.title + (s.countText ? '(' + s.countText + ')' : ''); }).join('、') : '';
      var gc = D.gachaConfig || {};
      var banners = Array.isArray(D.banners) ? D.banners.map(function (b) { return b.title; }).join(' / ') : '';
      var roster = Array.isArray(D.aiRoster) ? D.aiRoster : [];
      var rosterNames = roster.map(function (r) { return r.name + (r.role ? '(' + r.role + ')' : ''); }).join('、');
      var works = Array.isArray(D.works) ? D.works : [];
      var worksFull = works.map(function (w) { return w.title + (w.status ? '[' + w.status + ']' : '') + '：' + (w.summary || '').slice(0, 38); }).join('；');
      var theater = Array.isArray(D.theater) ? D.theater.map(function (t) { return t.title; }).join('、') : '';
      var posts = Array.isArray(D.posts) ? D.posts : [];
      var postsFull = posts.map(function (p) { return '《' + p.title + '》(' + (p.categoryLabel || p.tag || '') + ')'; }).join('、');
      var journal = Array.isArray(D.journal) ? D.journal.slice(0, 2).map(function (j) { return j.date + ' ' + (j.text || '').slice(0, 32); }).join('；') : '';
      var creator = D.creator || {};
      var achs = Array.isArray(D.achievements) ? D.achievements.map(function (a) { return a.title; }).join('、') : '';
      var poll = D.poll || {};
      var pollOpts = Array.isArray(poll.options) ? poll.options.map(function (o) { return o.label || o; }).join('/') : '';

      _kbCache = [
        {
          id: 'nav',
          label: '全站导航与板块',
          keywords: ['导航', '板块', '页面', '功能', '怎么逛', '怎么玩', '入口', '链接', '网址', '域名', '菜单', '有什么', '介绍', '干嘛', '能干嘛', '逛', '全站', '站点', '首页', '哪里', '这是哪', '这里是', '什么地方', '什么网站', '干什么的', '做什么的', '推荐', '好玩', '玩什么', '逛什么', '去哪'],
          short: '全站共6大板块：首页(向导娘与本地AI)、抽卡大厅(gallery.html)、全息图鉴(posts/comfyui-gallery.html)、AI演武场(arena.html)、随笔留言(blog.html)、自研作品与剧情工坊(works.html)。',
          mid: 'zezeze 个人创作基地（主站 zezeze.bbroot.com / 镜像 zezeze-blog.pages.dev）含：首页(向导娘+本地AI+动态放映厅)、抽卡大厅(gallery.html 免费星轨祈愿)、全息图鉴(posts/comfyui-gallery.html)、AI演武场(arena.html)、随笔留言(blog.html)、自研作品与AI自由剧情工坊(works.html)。',
          full: 'zezeze 个人创作基地（主站 zezeze.bbroot.com，Cloudflare 镜像 zezeze-blog.pages.dev，零氪纯静态架构）共含：1) 首页 index.html（向导娘互动、摸头调心情、本地AI双引擎、放映厅、全站AI联动专区）；2) 抽卡大厅 gallery.html；3) 全息图鉴 posts/comfyui-gallery.html；4) AI 演武场 arena.html；5) 随笔与留言 blog.html；6) 自研作品与 AI 自由剧情工坊 works.html；7) 站长管理台 admin.html。'
        },
        {
          id: 'gallery',
          label: '精选画作与图鉴',
          keywords: ['画', '画作', '图鉴', '画廊', '精选', '馆藏', '稀有', '系列', '合集', '壁纸', '风格', '美术', '看图', '策展', '几张', '多少张', '全息'],
          entities: arts.map(function (a) { return a.title; }).filter(Boolean),
          short: '星穹画廊共收录 ' + arts.length + ' 幅精选馆藏画作（SP ' + rarCnt.SP + ' / SSR ' + rarCnt.SSR + ' / SR ' + rarCnt.SR + '），灯箱支持 AI 策展点评与本机视觉看图锐评。',
          mid: '星穹画廊与全息图鉴共收录 ' + arts.length + ' 幅精选画作（SP ' + rarCnt.SP + ' / SSR ' + rarCnt.SSR + ' / SR ' + rarCnt.SR + '），代表作：' + sampleArts + '。点击画作打开灯箱可调用 AI 策展点评。',
          full: '星穹画廊与全息图鉴共收录 ' + arts.length + ' 幅精选馆藏画作（SP ' + rarCnt.SP + ' / SSR ' + rarCnt.SSR + ' / SR ' + rarCnt.SR + ' / R ' + rarCnt.R + '），含 5 大主题系列（' + seriesList + '），代表馆藏：' + sampleArts + '。画廊灯箱内置 AI 策展点评并支持本机多模态视觉模型看图锐评（严禁将画作称为“原创”）。'
        },
        {
          id: 'gacha',
          label: '星轨祈愿抽卡规则',
          keywords: ['抽卡', '祈愿', '卡池', '保底', '概率', '掉率', '充值', '氪金', '免费', '十连', '几抽', '票', 'live2d', '隐藏', 'sp', 'ssr'],
          short: '抽卡大厅完全免费零充值：新访客赠 ' + (gc.initialTickets || 15) + ' 抽，每 ' + (gc.pityMax || 10) + ' 抽必出 SP/SSR 保底，卡池含：' + (banners || '星穹常驻池') + '。',
          mid: '抽卡大厅(gallery.html)为 100% 免费星轨祈愿（绝无充值入口）：初始赠 ' + (gc.initialTickets || 15) + ' 抽，' + (gc.pityMax || 10) + ' 抽保底 SP/SSR（SP 率 ' + Math.round((gc.spRate || 0.04) * 100) + '%、SSR 率 ' + Math.round((gc.ssrRate || 0.14) * 100) + '%），当前卡池：' + banners + '。',
          full: '星轨祈愿抽卡大厅(gallery.html)全程免费零氪金：新访客初始赠 ' + (gc.initialTickets || 15) + ' 抽，' + (gc.pityMax || 10) + ' 抽必出 SP/SSR 保底（基础概率 SP ' + Math.round((gc.spRate || 0.04) * 100) + '% / SSR ' + Math.round((gc.ssrRate || 0.14) * 100) + '% / SR ' + Math.round((gc.srRate || 0.35) * 100) + '%），开放 3 大卡池：' + banners + '；部分典藏卡还带有隐藏觉醒特效。'
        },
        {
          id: 'arena',
          label: 'AI演武场与四位AI娘',
          keywords: ['演武场', '斗蛐蛐', '对战', '押注', 'ai娘', '角色', 'deepseek', 'claude', 'gemini', '选手', '阵容', '解说', '客串', '模型娘'],
          entities: roster.map(function (r) { return r.name; }).filter(Boolean),
          short: 'AI 演武场(arena.html)收录 ' + roster.length + ' 位 AI 角色可进行电子斗蛐蛐对战，赛后支持本地 AI 毒舌解说与 TTS 播报。',
          mid: 'AI 演武场(arena.html)收录 ' + roster.length + ' 位 AI 角色（' + rosterNames.slice(0, 80) + '…），支持电子斗蛐蛐、遗物押注与赛后 AI 毒舌解说；首页与全站还可随时切换向导娘/DeepSeek娘/Claude娘/Gemini娘四位客串角色。',
          full: 'AI 演武场(arena.html)共收录 ' + roster.length + ' 位 AI 角色：' + rosterNames + '。支持回合制电子斗蛐蛐、遗物加成与赛后本地 AI 自动毒舌解说；全站聊天支持实时切换 4 位客串角色（zezeze 向导娘、DeepSeek 娘、Claude 娘、Gemini 娘），各自拥有独立语气与 TTS 专属音色。'
        },
        {
          id: 'brick_by_brick',
          label: '自研开源项目 Brick-by-Brick v5.2.2',
          keywords: ['b2b', 'brick', 'brick-by-brick', '长任务', '持久化', '漂移', '哈希链', 'mcp', 'hook', '内核', '开源项目', '一砖一验证', 'v5.2.2', '44 工具', '181/181', '记忆隔离', '跨平台', '分层安装', 'evoi', '因果二分', 'swarm', 'pid', 'merge driver', 'mode c', '轻核', '插件'],
          entities: ['Brick-by-Brick', 'v5.2.2', '44 工具本地 MCP Server', '181/181 严格单测', '物理记忆与任务隔离', 'Linux / macOS / Windows'],
          short: 'Brick-by-Brick v5.2.2 是站长开源的零依赖长任务执行内核（「长任务持久化，一砖一验证」）：跨平台支持 Linux / macOS / Windows，44 工具本地 MCP Server、181/181 严格单测、物理记忆与任务隔离，完整桌面插件 / 独立纯 Skill 零代码包 / 源码 CLI 三档按需分层安装；离线基准 0.9788（成本 -73.0%）。官网：https://gg22333.github.io/brick-by-brick/ ，GitHub：https://github.com/Gg22333/brick-by-brick 。',
          mid: 'Brick-by-Brick v5.2.2（官网：https://gg22333.github.io/brick-by-brick/ ，Release：https://github.com/Gg22333/brick-by-brick/releases/tag/v5.2.2 ）是面向长链路 LLM 任务与大输入输出工作流的零依赖长任务执行内核，跨平台支持 Linux / macOS / Windows。Track A 规则留在 Markdown，Track B 状态写入哈希链账本；引入物理记忆与任务隔离（GlobalMemoryStore、MemoryGateway、隔离 TaskWorkspace 与验证后晋升），提供完整桌面插件 / 独立纯 Skill 零代码包 / 源码 CLI 三档安装，内置 44 工具本地 MCP Server、Mode C 双时态记忆、Swarm/PID 与 Git Merge Driver；离线基准 0.9788（成本 -73.0%）。本站 V30 系列迭代就是它的真实产线，随笔页 posts/brick-by-brick.html 有完整复盘。',
          full: 'Brick-by-Brick v5.2.2 是站长开源自研的零依赖长任务执行内核，跨平台支持 Linux / macOS / Windows；官网 https://gg22333.github.io/brick-by-brick/ ，GitHub 仓库 https://github.com/Gg22333/brick-by-brick ，Release https://github.com/Gg22333/brick-by-brick/releases/tag/v5.2.2 。核心亮点：纯标准库（Python 3.10+ 零 pip 安装）、44 工具本地 MCP Server、181/181 严格单测、物理记忆与任务隔离（GlobalMemoryStore / MemoryGateway / 隔离 TaskWorkspace，验证后的证据才可晋升为共享事实）、按需分层安装（完整桌面插件 brick-by-brick-v5.2.2-plugin.zip / 独立纯 Skill 零代码包 brick-by-brick-v5.2.2-skill.zip / 源码 CLI brick-by-brick-v5.2.2-runtime.zip）；采用双轨架构（纯 Markdown 网页对话 + 本地哈希链运行时），支持 ORIGIN_SHA256 锁定规则、按砖时间旅行检查点与人工闸门；v3.1.0 补齐 Goal-Horizon 目标闭环，v3.5 引入 Swarm 推测执行与 6 通道 PID 稳态调控，v4.0 加入 events.jsonl 三路 Git Merge Driver 与抗体库，EVOI 认知假设门控与 O(log N) 因果二分反事实回放持续保留，v5.2.2 强化跨平台分层交付与物理记忆任务隔离；离线 4 维基准综合得分 0.9663（Lite）/ 0.9788（Pro），成本降低 73.0%。在 works.html 置顶展卡与 posts/brick-by-brick.html 实战随笔页均可直达。',
        },
        {
          id: 'works',
          label: '自研作品与自由剧情工坊',
          keywords: ['作品', '项目', 'steam', '游戏', '剧情', '工坊', '王权', '冒险', '文字冒险', '剧本', '放映厅', '视频', '动画', '短片', '工具', '自定义'],
          entities: works.map(function (w) { return w.title; }).filter(Boolean),
          short: '作品页(works.html)展示 ' + works.length + ' 个自研项目，并内置「AI 自由剧情工坊」（可自定义世界观/主角/开局并自由输入行动续写）。',
          mid: '自研作品页(works.html)收录 ' + works.length + ' 个项目：' + worksFull.slice(0, 120) + '。同页内置「📖 AI 自由剧情工坊」，支持自定义世界观/主角/开局/文风、连续多幕卷轴、自由输入行动、单幕朗读与 .txt 导出。',
          full: '自研作品页(works.html)展示 ' + works.length + ' 个项目：' + worksFull + '。首页动态放映厅含 ' + (Array.isArray(D.theater) ? D.theater.length : 0) + ' 部短片（' + theater + '）。作品页内置「📖 AI 自由剧情工坊 · 自定义互动冒险」，提供赛博侦探/异世界/校园怪谈/创作基地 4 套预设并支持完全自由填写设定、3 分支+自由行动输入、回溯上一幕、大结局生成与 .txt 导出。'
        },
        {
          id: 'blog',
          label: '随笔专栏与动态投票',
          keywords: ['博客', '随笔', '文章', '日志', '留言', '评论', '投票', '专栏', '写了什么', '动态', '圆桌', '速览'],
          entities: posts.map(function (p) { return p.title; }).filter(Boolean),
          short: '随笔页(blog.html)含 ' + posts.length + ' 篇专栏文章与访客留言墙，支持本地 AI 一键伴读速览与四娘圆桌短评。',
          mid: '随笔与留言页(blog.html)收录 ' + posts.length + ' 篇文章：' + postsFull.slice(0, 110) + '；支持 AI 伴读速览与四娘圆桌短评。近期动态：' + journal.slice(0, 70) + '。',
          full: '随笔与留言页(blog.html)共收录 ' + posts.length + ' 篇文章：' + postsFull + '，内置 AI 伴读速览、四娘圆桌短评与 Cloudflare KV 留言墙。近期站长动态：' + journal + (poll.title ? ('；当前站内投票「' + poll.title + '」选项：' + pollOpts + '。') : '。')
        },
        {
          id: 'local_ai',
          label: '本地AI双引擎与清亮TTS',
          keywords: ['本地ai', '模型', 'webgpu', 'ollama', 'lm studio', 'tts', '语音', '音色', 'edge-tts', 'kokoro', 'sovits', '缓存', '离线', '体检', 'failed to fetch', '镜像', '记忆', 'api', 'key', '静默', '复读'],
          short: '本地 AI 支持浏览器 WebGPU（hf-mirror/HF 双源容灾）和本机 Ollama/LM Studio（100% 离线免 Key），TTS 支持 Edge-TTS/Kokoro/GPT-SoVITS 三档与四娘分音色。',
          mid: '本地 AI 分两种模式：① 浏览器内置模型(WebGPU，首次需经 hf-mirror.com/huggingface.co 双源容灾下载缓存)；② 本机引擎(Ollama/LM Studio/Rust，直连 127.0.0.1 真正 100% 离线免外网)。TTS 支持 Edge-TTS(5050)/Kokoro-82M(8880)/GPT-SoVITS(9880) 三档免密直连与四娘自动分音色；导航栏有「🩺 AI 体检」。',
          full: '全站严格零 API Key 隐私安全：1) 浏览器内置 WebGPU 模型（Qwen3-1.7B/Qwen2.5-1.5B/Qwen3-0.6B/Qwen2.5-0.5B/自定义 HF 仓库）支持 hf-mirror.com 与 huggingface.co 双源自动容灾、记住上次模型与全心情防复读；2) 本机引擎直连 localhost/127.0.0.1（Ollama/LM Studio/llama.cpp），100% 离线零外网；3) 本机清亮 TTS 零模型打包，内置 Edge-TTS(5050)/Kokoro-82M(8880)/GPT-SoVITS(9880) 三档预设与四位 AI 娘自动分音色；4) 顶栏「💾 存档码」支持纯前端零服务器跨设备导出/导入进度（ZEZ1 校验码与 .zez 文件，自动剔除站长敏感凭据）；5) 顶栏「🩺 AI 体检」可测 WebGPU、本机延迟、缓存大小与记忆本。'
        },
        {
          id: 'creator',
          label: '站长档案与成就公告',
          keywords: ['站长', 'zezeze', '作者', '简介', '联系', '公告', '成就', '里程碑', '致谢', '合作', '谁做的', '关于', '主人', '你是谁', '你叫什么', '名字', '向导娘', '自我介绍', 'github', 'b站', 'bilibili', '主页', '社交'],
          short: '你是「zezeze 向导娘」（小写 zezeze，绝不拼错），负责带领大家逛 zezeze 个人创作空间。站长：' + (creator.name || 'zezeze') + '（' + (creator.badge || '个人独立创作者') + '），GitHub：https://github.com/Gg22333 ，B站主页：https://space.bilibili.com/1045951359 。',
          mid: '站长 ' + (creator.name || 'zezeze') + '（' + (creator.badge || '独立创作者') + '）：' + (creator.bio || '') + '。官方主页：GitHub https://github.com/Gg22333 · B站 https://space.bilibili.com/1045951359 。站内公告：' + ((D.siteConfig && D.siteConfig.noticeText) || '').slice(0, 60),
          full: '站长档案：' + (creator.name || 'zezeze') + '（' + (creator.badge || '独立创作者') + '）— ' + (creator.bio || '') + (Array.isArray(creator.tags) ? ('；标签：' + creator.tags.join(' / ')) : '') + '。官方主页：GitHub https://github.com/Gg22333 ，B站主页 https://space.bilibili.com/1045951359 。站内里程碑成就：' + achs + '。站内公告：' + ((D.siteConfig && D.siteConfig.noticeText) || '无') + '。'
        }
      ];
      return _kbCache;
    }

    function listCatalog() {
      var kb = buildSiteKnowledgeBase();
      return kb.map(function (it) { return it.id + '(' + it.label + ')'; }).join(' / ');
    }

    function getTopic(topicId, tier) {
      var id = String(topicId || '').trim().toLowerCase();
      if (!id) return { id: '', label: '', text: '' };
      var kb = buildSiteKnowledgeBase();
      var item = null;
      for (var i = 0; i < kb.length; i++) {
        if (kb[i].id === id) { item = kb[i]; break; }
      }
      if (!item) return { id: '', label: '', text: '' };
      var field = tier === 'compact' ? 'short' : (tier === 'rich' ? 'full' : 'mid');
      return { id: item.id, label: item.label, text: '[' + item.label + '] ' + (item[field] || item.short || '') };
    }

    function retrieveSiteKnowledge(userText, tier) {
      var q = String(userText || '').trim().toLowerCase();
      if (!q || q.length < 2) return { used: [], text: '' };
      var kb = buildSiteKnowledgeBase();
      var scored = [];
      kb.forEach(function (item) {
        var score = 0;
        (item.keywords || []).forEach(function (kw) {
          if (kw && q.indexOf(kw.toLowerCase()) !== -1) {
            score += (kw.length >= 3 ? 3 : 2);
          }
        });
        (item.entities || []).forEach(function (ent) {
          var eLow = String(ent || '').toLowerCase();
          if (eLow.length >= 2 && q.indexOf(eLow) !== -1) score += 5;
        });
        if (score > 0) scored.push({ item: item, score: score });
      });
      if (!scored.length) return { used: [], text: '' };
      scored.sort(function (a, b) { return b.score - a.score; });

      var maxChunks = tier === 'compact' ? 1 : (tier === 'rich' ? 3 : 2);
      var maxChars = tier === 'compact' ? 120 : (tier === 'rich' ? 560 : 280);
      var field = tier === 'compact' ? 'short' : (tier === 'rich' ? 'full' : 'mid');
      var picked = scored.slice(0, maxChunks);
      var used = [];
      var parts = [];
      var totalLen = 0;
      for (var i = 0; i < picked.length; i++) {
        var it = picked[i].item;
        var snippet = '[' + it.label + '] ' + (it[field] || it.short || '');
        if (totalLen + snippet.length > maxChars) {
          var remain = maxChars - totalLen;
          if (remain >= 40) {
            parts.push(snippet.slice(0, remain));
            used.push(it.label);
          }
          break;
        }
        parts.push(snippet);
        used.push(it.label);
        totalLen += snippet.length;
      }
      return { used: used, text: parts.join('\n') };
    }


  window.ZEZEZE_SITE_KB = {
    build: buildSiteKnowledgeBase,
    listCatalog: listCatalog,
    getTopic: getTopic,
    retrieve: retrieveSiteKnowledge,
    invalidate: function () { _kbCache = null; }
  };
})();
