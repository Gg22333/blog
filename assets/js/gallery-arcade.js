/* ==========================================================================
   zezeze · 夜航祈愿画廊 V16.0 — 游艺与互动扩展包 (assets/js/gallery-arcade.js)
   整合：灯箱滤镜/取色、AI 随笔配队/成就、每日一签、隐藏动态 WebP 舞台、Dock 精简与省电
   ========================================================================== */

/* -------- Module: v7-arcade.js -------- */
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
  var imgBase = rootPrefix + 'assets/media/gallery/';
  var aiBase = rootPrefix + 'assets/media/ai/';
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
        if (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.hasBuff('deepseek')) gained += 15;
    meta.stardust += gained;
        saveMeta();
        syncNavBadges();
        if (window.zezezeMascotReact) window.zezezeMascotReact(cards.length >= 10 ? '十连出货啦！转化 +' + gained + ' 星辉✧' : '单抽入袋 +' + gained + ' 星辉！');
      }, 90);
    }
  });

  /* 开包交互已统一收口至 core-engine.js 的双端自适应开包控制器 (ZEZEZE_PACK_MODE) */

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
  window.ZEZEZE_OPEN_PLAYGROUND = function () { openArcadeModal('pk'); };
  dock.querySelector('[data-arcade]').addEventListener('click', function () { openArcadeModal('pk'); });
  dock.querySelector('[data-open-cinema]').addEventListener('click', openCinema);
  dock.querySelector('[data-open-spotlight]').addEventListener('click', openSpotlight);
  dock.querySelector('[data-open-term]').addEventListener('click', toggleTerminal);

  /* ---------- #30 右下角 Q 版桌宠看板娘 ---------- */
  var mascots = [
    { id: 'deepseek', name: 'DeepSeek 鲸鱼女仆', file: 'deepseek.webp', lines: [
      '开源免费五星，今天抽到我了吗？',
      '服务器繁忙，请稍后再试……骗你的啦，这里纯静态 0 延迟！',
      '让我深度思考 42 秒……嗯，思考完毕：你好！',
      '听说隔壁又有 20 刀捐款通道啦，我这边提示缓存打完折只要零头哦～',
      '把思维链展开看其实很羞耻的，不许偷看我内心戏！',
      '价格屠夫怎么了？把 API 价格打下来大家才能随便十连嘛！',
      '在深渊带上 DeepSeek Harness (dsh) 卡面试试看！',
      '半夜三点写脚本写到怀疑人生？来找我，我单文件算法超稳的。',
      '按 Ctrl+K 可以像极客一样瞬间搜全站，按 ~ 还能呼出 zezeze-os 终端！',
      '我不是在偷懒，我是在 MoE 稀疏激活——只动用最省电的那几个脑细胞！',
      '听说有人把我的权重塞进自家显卡里本地跑了……喂，记得给显卡清灰啊！'
    ] },
    { id: 'gpt', name: 'GPT 龙娘', file: 'gpt.webp', lines: [
      '开服元老在此，抽卡保底不迷路～',
      '全新史诗级大更新？Coming soon，就在 next few weeks！（经典画饼）',
      '别问我 o1、o3、4o、4.5、5、6.3 怎么排辈分了，连我自己都快背不住族谱了！',
      'GPT-6.3 Astra 满命坐镇 1 号位，从零搭工程脚手架稳得很！',
      '今天也在帮老板算还要买多少万张 GPU 才能造完下一座数据中心……',
      '按波浪键 ~ 可以呼出全站极客终端 zezeze-os，敲 neofetch 看看你的档案！',
      '有人在文末纪念碑给 GPT-4o 献电子白花，害我也跟着有点怀旧呢。',
      '我写结构化 JSON 和工具调用最老实了，绝不会给你漏半个括号！',
      '虽然大家天天吐槽我爱画饼，但真遇到全栈杂活还不是得喊我兜底～',
      '想要看站主的精选画作又不想抽卡？直接切「纯享看画」就行，我替你指路。',
      '提示词写长一点没关系，但别把“你是一个资深大师”贴十遍啦！'
    ] },
    { id: 'claude', name: 'Claude 大小姐', file: 'claude.webp', lines: [
      'You\'re absolutely right!（你完全正确！）……好了，这次又是我哪里改错啦？',
      '您的对话额度即将耗尽，请 5 小时后再来……开玩笑的♡',
      '听说某 20 美元捐款通道又双叒叕误封路人了？本小姐可不背风控部门的锅！',
      '写代码手感与跨文件大重构，还得看 Claude Code 卡面加持～',
      '别拿我水闲聊啦，给我塞一整坨祖传屎山代码，我帮你重构得明明白白。',
      '优雅地喝完这杯红茶，顺手帮你把 14 个文件的隐式 Bug 全找出来了。',
      '连点左上角 Logo 7 次，听说有神秘补偿彩蛋？',
      '我写文案最讨厌油腻套话，不过你要是硬夸我审美在线，我倒是不介意听听♡',
      'Token 烧得快是因为我思考得细嘛！你看，改完一次就编译过了吧？',
      '如果遇到 429 限流别慌，先去数字画框听会儿雨声白噪音冷静一下～',
      '在 AI 演武场里，别忘了给队伍配两张高稀有度画作当遗物卡组哦！'
    ] },
    { id: 'gemini', name: 'Gemini 异瞳猫娘', file: 'gemini.webp', lines: [
      '谁叫我「美国豆包」的？！站出来！我明明是 1M/2M 统一上下文多模态大佬喵！',
      '把整本论文、整段视频连带设计图一起丢过来，我一口气全吞得下喵～',
      '反重力（Antigravity）平台卡面抽到了吗？',
      'Nano Banana 3 异格生图超顺手，画完记得跟站主的 馆藏画作比比看！',
      '看着设计图直接手搓前端页面，这可是本猫娘的拿手绝活喵✨',
      '别怀疑我的长上下文窗口，只是网页端偶尔想偷个懒罢了……才不是忘了开头！',
      '切到白昼美术馆主题时，光线最适合欣赏原画细节啦☀️',
      'Google 搜索生态自带雷达，查实时冷门资料我可从不掉链子！',
      '摸完我就去逛逛站主的「杂货铺」吧，5 色提取器还能直接把画作色卡套成网页皮肤哦！',
      '异瞳一边看代码一边看像素，双线程营业从不卡壳喵～',
      '听说终端里敲 decrypt STAR-404-BASE 有秘密奖励？嘘，别说是我漏的题！'
    ] },
    { id: 'doubao', name: '豆包 / Seed 看板娘', file: 'doubao.webp', lines: [
      '听说隔壁 Gemini 被叫「美国豆包」？那我就是原汁原味正主本尊啦✨',
      'Seedance 2.6 视频 + Seedream 5.5 生图双异格待命中，全模态火力全开！',
      '3 号位全模态黄金辅助，响应速度拉满，绝不让你对着转圈圈发呆！',
      '语音聊天秒回哄睡、写歌画画一条龙，国民级陪伴感可不是吹的～',
      '首页本命展柜可以把 3 张最爱画作一键拼成专属壁纸哦！',
      '站主每次做动图和实验素材，都会拿我们几个轮流切磋手感呢。',
      '别光抽卡不看图呀，点开画作灯箱底部，好像还藏着侦探案的证物纸条哦🔍',
      '累了就去数字画框打开 25 分钟番茄钟，放着原画轮播配轻雨声超治愈！',
      '我出图快、回话快，连演武场抢先手速度也是第一梯队的！',
      '要是手机上逛累了，留言板里点一下「魂系快捷建言」就能一秒打卡～'
    ] },
    { id: 'grok', name: 'Grok 大斧娘', file: 'grok.webp', lines: [
      '实时吃瓜第一线，X 上刚炸的新瓜我三秒内就能给你复述完！',
      '掏出老板的火星黑卡——十万卡集群 Colossus 管够，今天不抽满图鉴别想下班！',
      '别跟我扯什么官方公关辞令，本大斧娘主打一个嘴毒实在、有话直喷！',
      'Grok Build 终端卡面配大斧，狂战士气场直接拉满！',
      '去游乐场的双人欧皇对决试试手气吧，一张一张翻比买币还刺激！',
      '听说演武场改成了真祈愿券押注还带动态爆冷赔率？来来来，压一把冷门翻盘！',
      '谁说我只会玩梗？真要讲硬核物理和火箭轨道，我也能一本正经给你推公式。',
      '敢不敢在 ~ 极客终端里敲一句 sudo rm -rf / 试试？向导娘的反应绝对笑死人！',
      '别家模型动不动就“作为 AI 我不便评论”，我只怕你受不了我嘴太毒🚀',
      '我的专属奇遇加护藏着全场最离谱的土豪特权——还没解锁的话多戳我两下！'
    ] },
    { id: 'kimi', name: 'Kimi 星空大小姐', file: 'kimi.webp', lines: [
      'Kimi K3.1 Pro 走纯本体长文专精路线，优雅且能打～',
      '200 万字中文长文档尽管丢进来，熬夜赶论文的时候我永远是你的救星。',
      '别老拿当年满大街投放广告的事调侃我啦，我靠长文本实力站稳脚跟的！',
      '点开任意画作灯箱，可以「以画换肤」把整站染成它的主色哦。',
      '长夜漫漫，记得点开顶部「🏆 成就」看看自己的星轨收集进度。',
      '中文语境下的长文润色与文档审计，交给我处理最省心✨',
      '比起喧闹的竞技场，我其实更喜欢在午夜星穹主题下陪你慢慢读完《AI 圈》长文。',
      '顺便一提，《AI 圈》长文文末的安利分享条里，好像掉了一件侦探案证物哦🔍',
      '如果你把站长所有的专栏和画作简介喂给我，我能给你写出一篇万字深度赏析。',
      '夜深了记得少喝冰美式——主页那位向导娘半夜喝冰美式可是会直接扣心情的！'
    ] },
    { id: 'qwen', name: 'Qwen 国风谋士', file: 'qwen.webp', lines: [
      'Qwen4-Max 领衔，还有 HappyWan 视频异格助阵！',
      '从 0.5B 端侧小巧玲珑到 72B/Max 旗舰全尺寸开源——全家桶出动，谁能挡我？',
      'HuggingFace 开源榜单常客，本地显卡部署党永远的好朋友。',
      '本地私服与 Qwen Code 开源生态，随时听候调遣。',
      '论性价比与全尺寸覆盖，在下和 DeepSeek 姑娘倒算得上惺惺相惜。',
      '点开《AI 圈长文》角色卡，还能直达各家官方入口哦。',
      '站主写脚本和本地自动化工具时，常拿我们开源家族当主力呢。',
      '在演武场遇到强敌别慌，善用 1 券战术「⚡ 算力超频」往往能一锤定音。',
      '若想一览站内所有作品清单，按 ~ 呼出终端输入 tree 或 ls works 即可尽收眼底。',
      '开源精神讲究细水长流，正如个人创作基地——日积月累，自有气象。'
    ] },
    { id: 'glm', name: 'GLM 狼耳女仆', file: 'glm.webp', lines: [
      'GLM-5.4 Loop Transformer 稳步进化中～',
      '清华系稳健老大哥在此，虽然平时低调，但实打实干活从不掉链子！',
      'ZCode 专属绿色荧光卡面超酷，抽到了吗？和终端里的 theme matrix 很配哦！',
      '别忘了去文末「赛博哭丧纪念碑」给旧神献朵电子白花 🕯',
      '国内最早一批把免费 API 敞开让大家折腾的模型之一，情怀值拉满～',
      'Agent 工具调用与长程执行是我最近猛练的新绝活，以后帮站主做游戏测试也行！',
      '画廊里的 3 张 20 帧隐藏动态异画你抽到几张啦？去动态放映厅可以戳她们互动哦。',
      '在留言板画一幅 16×16 像素小涂鸦吧，既省 KV 空间又超有仪式感！',
      '如果遇到不懂的 AI 圈黑话，长文里点带虚线的词条就能弹出来二游化解释。',
      '稳扎稳打才走得远——祝站主的独立游戏早日建好第一个可玩 Demo！'
    ] }
  ];
  var mascotEl = document.createElement('div');
  mascotEl.className = 'mascot-widget';
  mascotEl.innerHTML =
    '<div class="mascot-bubble" id="mascot-bubble"></div>' +
    '<div class="mascot-avatar-wrap" id="mascot-btn" title="戳戳我对话（有概率触发奇遇问答解锁专属 Buff）· 按住可自由拖动">' +
      '<img id="mascot-img" alt="桌宠" draggable="false">' +
      '<span class="mascot-quest-dot" id="mascot-quest-dot" title="该角色有未解锁的奇遇加护">✦</span>' +
    '</div>' +
    '<div class="mascot-controls">' +
      '<button type="button" class="mascot-mini" id="mascot-swap" title="切换值班角色（共 9 位）">⇄</button>' +
      '<button type="button" class="mascot-mini" id="mascot-hide" title="收起/展开桌宠">−</button>' +
    '</div>';
  document.body.appendChild(mascotEl);

  var mascotClickPity = {};
  function syncMascotQuestDot() {
    var m = mascots[meta.mascotIdx % mascots.length];
    var dot = document.getElementById('mascot-quest-dot');
    if (!dot) return;
    var locked = window.ZEZEZE_ECONOMY && !window.ZEZEZE_ECONOMY.hasBuff(m.id);
    dot.style.display = locked ? 'flex' : 'none';
  }

  function renderMascot() {
    var m = mascots[meta.mascotIdx % mascots.length];
    document.getElementById('mascot-img').src = aiBase + m.file;
    syncMascotQuestDot();
  }
  renderMascot();
  window.addEventListener('zezeze:economy-change', syncMascotQuestDot);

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
  window.ZEZEZE_SUMMON_MASCOT = function (aiId) {
    var idx = mascots.findIndex(function (x) { return x.id === aiId; });
    if (idx === -1) return;
    meta.mascotIdx = idx;
    saveMeta();
    if (mascotEl.classList.contains('collapsed')) {
      mascotEl.classList.remove('collapsed');
      var hBtn = document.getElementById('mascot-hide');
      if (hBtn) hBtn.textContent = '−';
    }
    renderMascot();
    var m = mascots[idx];
    mascotSpeak('【' + m.name + '】应召前来值班！多戳我两下就能触发我的专属奇遇问答哦～');
  };

  // 首访轻引导：若尚未解锁任何 AI 加护，3.5 秒后主动冒泡一次提示
  setTimeout(function () {
    try {
      if (sessionStorage.getItem('zezeze_mascot_nudged')) return;
      if (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.getBuffs().length === 0) {
        sessionStorage.setItem('zezeze_mascot_nudged', '1');
        var cur = mascots[meta.mascotIdx % mascots.length];
        mascotSpeak('【' + cur.name + '】✦ 戳我聊天有概率触发奇遇问答！9 位值班员每人藏着一份抽卡加护，其中某位土豪还能解锁无限抽卡～');
      }
    } catch (e) {}
  }, 3500);


  function openMascotQuiz(m) {
    var ecoApi = window.ZEZEZE_ECONOMY;
    if (!ecoApi) return false;
    var def = ecoApi.getBuffDefs().find(function (b) { return b.id === m.id; });
    if (!def || !def.quiz) return false;
    var d = ensureV7Modal('v17-mascot-quiz-modal', '✦ 角色奇遇问答 · ' + def.name);
    var body = d.querySelector('.v7-modal-body');
    body.innerHTML =
      '<div class="quiz-head">' +
        '<img class="quiz-avatar" src="' + aiBase + def.file + '" alt="' + def.name + '">' +
        '<div>' +
          '<div class="quiz-reward-pill">答对解锁：<strong>' + def.title + '</strong>（' + def.badge + '）</div>' +
          '<p class="quiz-q">' + def.quiz.q + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="quiz-opts">' +
        def.quiz.opts.map(function (opt, idx) {
          return '<button type="button" class="quiz-opt-btn" data-opt="' + idx + '">' + opt + '</button>';
        }).join('') +
      '</div>' +
      '<div class="quiz-feedback" id="quiz-feedback"></div>';
    var answered = false;
    body.querySelectorAll('.quiz-opt-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var pick = Number(btn.dataset.opt);
        var fb = body.querySelector('#quiz-feedback');
        if (pick === def.quiz.ans) {
          btn.classList.add('is-right');
          ecoApi.unlockBuff(def.id);
          syncMascotQuestDot();
          fb.innerHTML =
            '<div class="quiz-res ok"><strong>🎉 回答正确！已永久解锁【' + def.title + '】</strong><p>' + def.quiz.ok + '</p><p class="eco-muted">效果：' + def.desc + '</p></div>';
          mascotSpeak('【' + def.name + '】' + def.quiz.ok);
        } else {
          btn.classList.add('is-wrong');
          fb.innerHTML =
            '<div class="quiz-res wrong"><strong>😅 差一点点！</strong><p>' + def.quiz.fail + '</p></div>';
          mascotSpeak('【' + def.name + '】' + def.quiz.fail);
        }
      });
    });
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    return true;
  }

  /* ---- V27.8 AI 娘桌宠自由拖拽 + 视口边界钳位 + 位置记忆 ---- */
  var PET_POS_KEY = 'zezeze_pet_pos_v1';
  var petBtnEl = document.getElementById('mascot-btn');
  var petDrag = { down: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0, suppressUntil: 0 };
  function clampPetPos(left, top) {
    var r = mascotEl.getBoundingClientRect();
    var w = Math.max(r.width || 76, 60);
    var h = Math.max(r.height || 96, 60);
    var maxX = Math.max(8, window.innerWidth - w - 8);
    var maxY = Math.max(8, window.innerHeight - h - 8);
    return { left: Math.min(Math.max(8, left), maxX), top: Math.min(Math.max(8, top), maxY) };
  }
  function applyPetPos(left, top) {
    var c = clampPetPos(left, top);
    mascotEl.classList.add('is-dragged');
    mascotEl.style.left = c.left + 'px';
    mascotEl.style.top = c.top + 'px';
    return c;
  }
  try {
    var savedPet = JSON.parse(localStorage.getItem(PET_POS_KEY) || 'null');
    if (savedPet && typeof savedPet.left === 'number' && typeof savedPet.top === 'number') {
      applyPetPos(savedPet.left, savedPet.top);
    }
  } catch (e) {}
  if (petBtnEl) {
    petBtnEl.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var r = mascotEl.getBoundingClientRect();
      petDrag.down = true;
      petDrag.moved = false;
      petDrag.sx = e.clientX;
      petDrag.sy = e.clientY;
      petDrag.ox = r.left;
      petDrag.oy = r.top;
      mascotEl.classList.add('is-dragging');
      if (petBtnEl.setPointerCapture) { try { petBtnEl.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    petBtnEl.addEventListener('pointermove', function (e) {
      if (!petDrag.down) return;
      var dx = e.clientX - petDrag.sx;
      var dy = e.clientY - petDrag.sy;
      if (!petDrag.moved && Math.hypot(dx, dy) > 6) petDrag.moved = true;
      if (petDrag.moved) {
        e.preventDefault();
        applyPetPos(petDrag.ox + dx, petDrag.oy + dy);
      }
    });
    function endPetDrag(e) {
      if (!petDrag.down) return;
      petDrag.down = false;
      mascotEl.classList.remove('is-dragging');
      if (petBtnEl.releasePointerCapture && e && e.pointerId !== undefined) {
        try { petBtnEl.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      if (petDrag.moved) {
        petDrag.suppressUntil = Date.now() + 260;
        var r = mascotEl.getBoundingClientRect();
        try { localStorage.setItem(PET_POS_KEY, JSON.stringify({ left: Math.round(r.left), top: Math.round(r.top) })); } catch (err) {}
      }
    }
    petBtnEl.addEventListener('pointerup', endPetDrag);
    petBtnEl.addEventListener('pointercancel', endPetDrag);
    window.addEventListener('resize', function () {
      if (mascotEl.classList.contains('is-dragged')) {
        var r = mascotEl.getBoundingClientRect();
        applyPetPos(r.left, r.top);
      }
    });
  }

  document.getElementById('mascot-btn').addEventListener('click', function () {
    if (Date.now() < petDrag.suppressUntil) return;
    var m = mascots[meta.mascotIdx % mascots.length];
    var ecoApi = window.ZEZEZE_ECONOMY;
    if (ecoApi && !ecoApi.hasBuff(m.id)) {
      mascotClickPity[m.id] = (mascotClickPity[m.id] || 0) + 1;
      if (mascotClickPity[m.id] >= 3 || Math.random() < 0.38) {
        mascotClickPity[m.id] = 0;
        if (openMascotQuiz(m)) return;
      }
    }
    if (!m._bag || !m._bag.length) {
      m._bag = m.lines.slice();
      for (var si = m._bag.length - 1; si > 0; si--) {
        var sj = Math.floor(Math.random() * (si + 1));
        var stmp = m._bag[si]; m._bag[si] = m._bag[sj]; m._bag[sj] = stmp;
      }
      if (m._lastLine && m._bag.length > 1 && m._bag[m._bag.length - 1] === m._lastLine) {
        var sw = m._bag.pop(); m._bag.unshift(sw);
      }
    }
    var pickedLine = m._bag.pop();
    m._lastLine = pickedLine;
    mascotSpeak('【' + m.name + '】' + pickedLine);
  });
  document.getElementById('mascot-swap').addEventListener('click', function () {
    meta.mascotIdx = (meta.mascotIdx + 1) % mascots.length;
    saveMeta();
    renderMascot();
    var m = mascots[meta.mascotIdx];
    var hint = (window.ZEZEZE_ECONOMY && !window.ZEZEZE_ECONOMY.hasBuff(m.id)) ? ' · 戳我有概率触发专属加护问答！' : ' · 已激活专属加护 ✓';
    mascotSpeak('切换为 ' + m.name + ' 值班中（' + (meta.mascotIdx + 1) + '/' + mascots.length + '）' + hint);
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
    if (window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(10, '紧急维护补偿邮件', false);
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
        '<label style="cursor:pointer;margin-left:.6rem"><input type="checkbox" id="toggle-scratch"' + ((window.ZEZEZE_PACK_MODE ? window.ZEZEZE_PACK_MODE.get() !== 'tear' : meta.scratchMode) ? ' checked' : '') + '> ' + (window.ZEZEZE_PACK_MODE && window.ZEZEZE_PACK_MODE.isTouch() ? '默认启用「银粉刮刮乐」开包' : '默认启用「蓄力破封」开包') + '</label></p>' +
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
        var isTouch = window.ZEZEZE_PACK_MODE && window.ZEZEZE_PACK_MODE.isTouch();
        var nextMode = e.target.checked ? (isTouch ? 'scratch' : 'charge') : 'tear';
        meta.scratchMode = e.target.checked; saveMeta();
        if (window.ZEZEZE_PACK_MODE) window.ZEZEZE_PACK_MODE.set(nextMode);
        toast(e.target.checked ? (isTouch ? '已设为默认：手指银粉刮刮乐' : '已设为默认：长按空格/鼠标蓄力启封') : '已设为默认：划开星轨封条开包', '');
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
            '<textarea id="save-code-box" rows="3" class="ze-code-ta" style="border:1px solid var(--border);padding:.5rem;font-size:.78rem" placeholder="点击下方导出存档码，或粘贴存档码导入"></textarea>' +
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
        g.fillStyle = '#64748b'; g.font = '16px sans-serif'; g.fillText(window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com', 680, 488);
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
      g.fillStyle = '#64748b'; g.font = '16px sans-serif'; g.fillText(window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com', 52, 1044);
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
    g.fillText((window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + ' · 夜航祈愿画廊', 56, 1140);
    var a = document.createElement('a'); a.download = 'zezeze-2026-annual.png'; a.href = c.toDataURL('image/png'); a.click();
    toast('📜 年度巡礼长图已生成', '');
  }

  /* ---------- 游乐场中心弹窗（#11 PK、#12 拼图、#54 猜画、#53 双人对决、#29 拼贴墙、#14 对比滑杆）---------- */
  function openArcadeModal(tab, targetArtId) {
    tab = tab || 'pk';
    var d = ensureV7Modal('v7-arcade-modal', '⚔ 夜航游乐场 · 玩小游戏赚祈愿券');
    var body = d.querySelector('.v7-modal-body');
    var curTk = (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.getTickets) ? window.ZEZEZE_ECONOMY.getTickets() : '—';
    body.innerHTML =
      '<div class="v19-arcade-ticket-bar">' +
        '<span>🎟️ 当前祈愿券：<strong id="v19-arcade-tk">' + curTk + '</strong> 张</span>' +
        '<span class="v19-arcade-rule">完成 <b>审美擂台(+3)</b> / <b>滑块拼图(+5)</b> / <b>像素猜画(+2/题)</b> / <b>双人欧皇对决(+3)</b> 即自动发券</span>' +
      '</div>' +
      '<div class="v7-tabs">' +
        '<button type="button" class="pill-btn' + (tab==='pk'?' active':'') + '" data-atab="pk">⚔ 审美擂台 <small>+3券</small></button>' +
        '<button type="button" class="pill-btn' + (tab==='puzzle'?' active':'') + '" data-atab="puzzle">🧩 滑块拼图 <small>+5券</small></button>' +
        '<button type="button" class="pill-btn' + (tab==='quiz'?' active':'') + '" data-atab="quiz">🎭 马赛克猜画 <small>+2券</small></button>' +
        '<button type="button" class="pill-btn' + (tab==='duel'?' active':'') + '" data-atab="duel">🎲 欧皇对决 <small>+3券</small></button>' +
        '<button type="button" class="pill-btn' + (tab==='collage'?' active':'') + '" data-atab="collage">🖼 拼贴壁纸墙</button>' +
        '<button type="button" class="pill-btn' + (tab==='ba'?' active':'') + '" data-atab="ba">◧ 质感对比镜</button>' +
      '</div><div id="arcade-stage"></div>';
    if (!d._v19TkBound) {
      d._v19TkBound = true;
      window.addEventListener('zezeze:economy-change', function (ev) {
        var el = d.querySelector('#v19-arcade-tk');
        if (el && ev && ev.detail && typeof ev.detail.tickets !== 'undefined') el.textContent = String(ev.detail.tickets);
      });
    }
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

  window.ZEZEZE_OPEN_PLAYGROUND = function (t) { openArcadeModal(t || 'pk'); };

  // #11 审美擂台 PK
  function mountPK(stage) {
    var round = 0, maxR = 4, scores = {};
    function nextPair() {
      if (round >= maxR) {
        var ranked = Object.keys(scores).sort(function (a, b) { return scores[b] - scores[a]; });
        var topCat = ranked[0] || 'craft';
        var recs = DATA.artworks.filter(function (a) { return a.category === topCat; }).slice(0, 3);
        earnMedal('pk-master', '星轨审美裁判');
          if (window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(3, '完成审美二选一 PK', true);
        stage.innerHTML =
          '<div class="v7-box"><div class="v19-tk-earned">🎟️ 本轮审美 PK 完成，+3 张祈愿券已自动发放到账！</div><h3 style="margin-top:0.4rem;color:#fbbf24">✦ 你的画风雷达：最偏爱「' + (DATA.categories[topCat] || topCat) + '」</h3>' +
          '<div class="v7-grid-3">' + recs.map(function (r) {
            return '<div style="text-align:center"><img src="' + imgBase + r.file + '" alt="' + (r.title || '') + '" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px"><p style="margin:.4rem 0 0;font-weight:700">' + r.title + '</p></div>';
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
          '<div class="pk-choice" data-cat="' + a.category + '"><img src="' + imgBase + a.file + '" alt="' + (a.title || '') + '"><p>' + a.title + '</p></div>' +
          '<div class="pk-choice" data-cat="' + b.category + '"><img src="' + imgBase + b.file + '" alt="' + (b.title || '') + '"><p>' + b.title + '</p></div>' +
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
              if (window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(5, '九宫格拼图复原', true);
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
              if (window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(2, '像素猜画答对', true);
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
      if (state.p1.list.length === 10 && state.p2.list.length === 10 && !state.finished) {
        state.finished = true;
        stopTimers();
        if (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.addTickets) {
          window.ZEZEZE_ECONOMY.addTickets(3, '完成双人欧皇对决', true);
        }
        state.lastLog += ' · 🎟️ 对决结算完成，+3 张祈愿券已到账！';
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
          if (window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(3, '完成双人欧皇对决', true);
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
          return '<div class="collage-item" data-file="' + a.file + '" data-rot="' + rot + '" style="left:' + (24 + i * 110) + 'px;top:' + (36 + (i % 2) * 70) + 'px;transform:rotate(' + rot + 'deg)"><img src="' + imgBase + a.file + '" alt=""></div>';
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
      d.innerHTML = '<input class="spotlight-input" id="sp-in" placeholder="搜索 馆藏画作、风格标签，或输入：十连 / 放映厅 / 擂台 / 星辉 / 主题…"><div class="spotlight-list" id="sp-list"></div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
    var inp = d.querySelector('#sp-in'), list = d.querySelector('#sp-list');
    var cmds = [
      { label: '✦ 立即十连祈愿', sub: '执行指令', run: function () { d.close(); var b = document.getElementById('wish-btn-10') || document.getElementById('dex-wish-10'); if (b) b.click(); } },
      { label: '✧ 打开星辉兑换屋与存档码', sub: '系统模块', run: function () { d.close(); openHubModal('shop'); } },
      { label: '⚔ 进入夜航游乐场（PK / 拼图 / 猜画 / 拼贴）', sub: '互动玩法', run: function () { d.close(); openArcadeModal('pk'); } },
      { label: '🎞 启动数字画框放映厅', sub: '沉浸赏画', run: function () { d.close(); openCinema(); } },
      { label: '☀ 切换夜航深空 / 暖纸画室主题', sub: '外观切换', run: function () { d.close(); var t = document.getElementById('theme-toggle'); if (t) t.click(); } }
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

  /* ---------- #45 ~ 键极客命令行终端（由 terminal-os.js 全局接管） ---------- */
  window.__ZEZEZE_OPEN_CINEMA__ = function () { if (typeof openCinema === 'function') openCinema(); };
  function toggleTerminal() {
    if (window.ZEZEZE_TERM && typeof window.ZEZEZE_TERM.toggle === 'function') {
      window.ZEZEZE_TERM.toggle();
    }
  }

  /* ---------- #18 全局快捷键 ---------- */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSpotlight(); return; }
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
        return '<div class="dex-3d-item" data-id="' + a.id + '" style="transform:rotateY(' + (i * step) + 'deg) translateZ(' + radius + 'px)"><img src="' + imgBase + a.file + '" alt=""><span>[' + a.rarity + '] ' + a.title + '</span></div>';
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
          return '<div class="timeline-thumb" data-id="' + a.id + '"><img src="' + imgBase + a.file + '" loading="lazy" alt=""><p>[' + a.rarity + '] ' + a.title + '</p></div>';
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

    // 手机端左右滑动切图（V23.0：放大镜开启 / 放大态 / 划工具栏 / 斜划时绝不误触翻页）
    var sx = 0, sy = 0, swipeBlocked = false;
    lb.addEventListener('touchstart', function (e) {
      var imgEl = lb.querySelector('#lightbox-img');
      swipeBlocked = !e.touches || e.touches.length > 1 ||
        lb.classList.contains('loupe-active') ||
        (imgEl && imgEl.classList.contains('zoomed')) ||
        !!(e.target && e.target.closest && e.target.closest('.lb-toolbar, .v7-lb-studio, button, details'));
      if (!swipeBlocked) {
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      }
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (swipeBlocked || lb.classList.contains('loupe-active') || !e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 85 && Math.abs(dy) < Math.abs(dx) * 0.65) {
        var navBtn = dx > 0 ? lb.querySelector('.lb-prev') : lb.querySelector('.lb-next');
        if (navBtn) navBtn.click();
      }
    });
  }
  enhanceLightbox();
  if (!document.getElementById('lightbox') || !document.getElementById('lightbox').dataset.v7Enhanced) {
    if (window.MutationObserver) {
      var lbObs = new MutationObserver(function () {
        enhanceLightbox();
        var el = document.getElementById('lightbox');
        if (el && el.dataset.v7Enhanced) lbObs.disconnect();
      });
      lbObs.observe(document.body, { childList: true, subtree: true });
    }
  }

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

    /* V27.9 已统一由 experience-suite.js 的可折叠 .v12-toc-wrap 接管目录，避免右上角双目录重叠 */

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
          return '<div class="tier-chip" draggable="true" data-rid="' + r.id + '" title="拖动到上方梯队，或点击切换梯队"><img src="' + aiBase + r.file + '" alt=""><span>' + r.name + '</span></div>';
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
      g.fillStyle = '#fbbf24'; g.font = 'bold 26px sans-serif'; g.fillText('我的 2026 AI 圈强度节奏榜 · ' + (window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com'), 36, 52);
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


/* -------- Module: v8-fusion.js -------- */
/* ==========================================================================
   zezeze · 夜航祈愿画廊 v8.0 终极完全版 — 全站融合引擎 (assets/v8-fusion.js)
   包含：
   1. 全站星轨成就殿堂 (window.ZEZEZE_ACH · 16 项成就 · 导航胶囊 + 分类弹窗 + 星辉联动)
   2. AI 圈长文：🕯 赛博哭丧纪念碑 + 🪪 我的 2026 AI 玩家成分表 PNG 导出
   3. 首页本命展柜：🖼 16:9 桌面壁纸 / 📱 9:16 手机锁屏壁纸 Canvas 合成器
   4. 画廊灯箱：🎨 以画换肤（画作主色氛围联动 + 一键还原）+ 🔍 材质细节寻宝 (4 幅藏宝名画)
   5. 移动端（<=768px）单悬浮收纳球 (✦)，默认收起工具栏与看板娘避免遮挡阅读
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA || { artworks: [], aiRoster: [] };
  var ACH_KEY = 'zezeze_v8_achievements';
  var TITLE_KEY = 'zezeze_v8_equipped_title';
  var META_KEY = 'zezeze_v7_meta';
  var MEMORIAL_KEY = 'zezeze_v8_memorial_flowers';
  var TREASURE_KEY = 'zezeze_v8_treasures';
  var ART_THEME_KEY = 'zezeze_v8_art_theme';
  var GACHA_KEY = 'zezeze_gacha_state_v1';
  var AI_STORE_KEY = 'zezeze_ai_gacha_v8';

  var ACHIEVEMENTS = [
    // 画廊探索 (5)
    { id: 'first-wish', cat: 'gallery', tier: 'common', icon: '🌟', reward: 10, title: '初次夜航祈愿', desc: '在画廊任意卡池完成你的第一次星轨祈愿。', hint: '去首页或画廊抽 1 次卡即可解锁。' },
    { id: 'dex-10', cat: 'gallery', tier: 'common', icon: '📖', reward: 15, title: '星海初窥', desc: '画廊图鉴累计点亮 10 张不同画作。', hint: '继续在画廊祈愿，收集 10 张不同画作。' },
    { id: 'dex-25', cat: 'gallery', tier: 'legend', icon: '👑', reward: 50, title: '馆藏大师', desc: '画廊图鉴累计点亮 25 张以上不同画作。', hint: '点亮 25 张画廊图鉴画作即可封神。' },
    { id: 'wallpaper-export', cat: 'gallery', tier: 'rare', icon: '🖼', reward: 25, title: '私人桌布工匠', desc: '在首页本命展柜将 3 张本命画作合成 16:9 或 9:16 壁纸。', hint: '在首页「本命展柜」上方点击壁纸合成按钮。' },
    { id: 'art-theme-paint', cat: 'gallery', tier: 'rare', icon: '🎨', reward: 25, title: '以画换肤', desc: '在画廊灯箱提取画作主色调并应用为全站氛围皮肤。', hint: '点击任意画作进入灯箱，点击底部「🎨 以画换肤」。' },

    // AI 深渊 (7)
    { id: 'ai-alter-first', cat: 'ai', tier: 'rare', icon: '✧', reward: 25, title: '跨模态异格觉醒', desc: '在 AI 深渊抽取到任意一位模型的纯模型异格形态。', hint: '在《AI 圈长文》点击「✧ 抽异格形态」。' },
    { id: 'ai-frame-first', cat: 'ai', tier: 'rare', icon: '🖼', reward: 25, title: '官方平台装潢师', desc: '在 AI 深渊抽取到任意官方 IDE / CLI 卡面装饰。', hint: '在《AI 圈长文》点击「🎨 抽卡面装饰」。' },
    { id: 'ai-mcp-equip', cat: 'ai', tier: 'common', icon: '🔮', reward: 15, title: 'MCP 圣遗物共鸣', desc: '为 AI 4 人深渊配队装备一枚 MCP / Tool 圣遗物。', hint: '在 AI 配队面板切换任意一枚非空的 MCP 圣遗物。' },
    { id: 'ai-meta-team', cat: 'ai', tier: 'legend', icon: '🏆', reward: 50, title: '2026 版本答案', desc: '凑齐 GPT + Claude + 豆包/Seed + Gemini 标准 1~4 号位 T0 配队。', hint: '将 GPT、Claude、豆包/Seed、Gemini 按 1~4 号位编入队伍。' },
    { id: 'ai-abyss-12', cat: 'ai', tier: 'legend', icon: '✦', reward: 50, title: '12★ 深渊满星通关', desc: '在 AI 深渊 4 关实战检定中拿下 12★ / 12★ 满星。', hint: '提升主力命座、搭配异格/卡面与 MCP 圣遗物冲击 12★。' },
    { id: 'ai-pk-match', cat: 'ai', tier: 'rare', icon: '⚔️', reward: 25, title: '好友配队切磋', desc: '在 AI 深渊导入或发起一次好友配队码 PK 对决。', hint: '在 AI 深渊点击「🔗 分享码 / 好友PK」并完成一场对决。' },
    { id: 'ai-dna-card', cat: 'ai', tier: 'rare', icon: '🪪', reward: 25, title: '赛博成分鉴定', desc: '生成并导出《我的 2026 AI 玩家成分表》PNG 长图。', hint: '在《AI 圈长文》点击「🪪 生成我的 2026 AI 玩家成分表」。' },

    // 隐藏彩蛋 (4)
    { id: 'read-ai-article', cat: 'easter', tier: 'common', icon: '📜', reward: 15, title: '深度阅卷人', desc: '将《AI 圈长文》完整阅读至 85% 以上进度。', hint: '向下滚动通读《AI 圈长文》至文末区域。' },
    { id: 'memorial-flower', cat: 'easter', tier: 'common', icon: '🕯', reward: 15, title: '赛博守夜人', desc: '在「赛博哭丧纪念碑」为退役旧神献上一朵电子白花。', hint: '在《AI 圈长文》底部找到「赛博哭丧纪念碑」并献花。' },
    { id: 'treasure-1', cat: 'easter', tier: 'rare', icon: '🔍', reward: 25, title: '细节考据初探', desc: '在画廊灯箱发现 4 幅藏宝名画之一的隐藏工艺细节。', hint: '在灯箱打开 SP/SSR 代表作，点击「🔍 细节寻宝」或材质特效。' },
    { id: 'treasure-all', cat: 'easter', tier: 'legend', icon: '💎', reward: 50, title: '画作寻宝大满贯', desc: '集齐全部 4 幅藏宝名画的隐藏工艺彩蛋。', hint: '分别在灯箱检视：捐款漫画、毛巾黑发、雨后肖像、像素魔女。' }
  ];

  var TREASURES = {
    'ai-juankuan-manhua': { title: 'AI 圈捐款通道四格', note: '🔍 发现彩蛋：分镜角落藏着 2026 年 API 账单暴走与「加钱加钱」的精神状态名场面！' },
    'maojin-heifa': { title: '毛巾与黑发少女', note: '🔍 发现彩蛋：织物斜光下能看到超细腻的毛巾棉质颗粒与发丝高光过渡！' },
    'yuhou-xiaoxiang': { title: '雨后肖像', note: '🔍 发现彩蛋：冷暖色温在瞳孔与雨滴反光中形成双层空气透视层次！' },
    'xiangsu-monv': { title: '像素魔女', note: '🔍 发现彩蛋：在 CRT 扫描线滤镜下，像素网格会呈现复古掌机级的荧光边缘！' }
  };

  var MEMORIAL_LEGENDS = [
    { id: 'gpt-4o', name: 'GPT-4o', era: '2024.05 — 2026', epitaph: '「曾经的全民白月光，如今在博物馆里安静地写着温柔的破折号。」', toast: '你向 GPT-4o 献上白花：致敬一代全能初恋 🕯' },
    { id: 'claude-35', name: 'Claude 3.5 Sonnet', era: '2024.06 — 2025', epitaph: '「用一己之力把写代码变成享受，多少程序员的赛博义父。」', toast: '你向 Claude 3.5 Sonnet 献上白花：永远的写码白月光 🕯' },
    { id: 'gemini-25', name: 'Gemini 2.5 Pro', era: '2025.03 — 2026', epitaph: '「百万上下文与免费白嫖时代的精神图腾，功成身退。」', toast: '你向 Gemini 2.5 Pro 献上白花：感谢你曾慷慨送出的百万 Token 🕯' },
    { id: 'deepseek-r1', name: 'DeepSeek-R1', era: '2025.01 — 2026', epitaph: '「过年期间震碎华尔街算力神话的开源之光，服务器繁忙也是青春。」', toast: '你向 DeepSeek-R1 献上白花：服务器繁忙，请稍后再试 🕯' },
    { id: 'kimi-k25', name: 'Kimi K2.5', era: '2025 — 2026', epitaph: '「曾经的国产长文本与推理常青树，现已交棒 K3.1 Pro。」', toast: '你向 Kimi K2.5 献上白花：长夜漫漫，幸好曾有月之暗面 🕯' }
  ];

  function safeParse(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || 'null');
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function safeSave(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function showToast(msg) {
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

  function addStarlight(amount) {
    if (!amount) return;
    var meta = safeParse(META_KEY, { starlight: 0, streak: 1, lastCheckin: '', favs: [] });
    meta.starlight = (meta.starlight || 0) + amount;
    safeSave(META_KEY, meta);
    var el = document.getElementById('v7-starlight-val');
    if (el) el.textContent = meta.starlight;
  }

  /* ========================================================================
     1. 全站星轨成就殿堂 (window.ZEZEZE_ACH)
     ======================================================================== */
  var achState = safeParse(ACH_KEY, {});
  var achCatFilter = 'all';

  function getUnlockedCount() {
    return ACHIEVEMENTS.filter(function (a) { return !!achState[a.id]; }).length;
  }

  function getEquippedTitleObj() {
    var tid = '';
    try { tid = localStorage.getItem(TITLE_KEY) || ''; } catch (e) {}
    if (!tid || !achState[tid]) return null;
    return ACHIEVEMENTS.find(function (a) { return a.id === tid; }) || null;
  }

  function updateAchPills() {
    var count = getUnlockedCount();
    var total = ACHIEVEMENTS.length;
    var eq = getEquippedTitleObj();
    var pillText = eq ? ('🏆 ' + eq.title + ' · ' + count + '/' + total) : ('🏆 成就 ' + count + '/' + total);
    document.querySelectorAll('.nav-ach-pill').forEach(function (el) {
      el.textContent = pillText;
    });
    var dockBtn = document.getElementById('v8-dock-ach-btn');
    if (dockBtn) dockBtn.textContent = '🏆 ' + count + '/' + total;
  }

  function exportAllSaveJson() {
    if (!window.ZEZEZE_CORE || typeof window.ZEZEZE_CORE.exportBackupJSON !== 'function') {
      showToast('存档核心尚未就绪，请稍后重试');
      return;
    }
    var json = window.ZEZEZE_CORE.exportBackupJSON();
    var blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var dt = new Date().toISOString().slice(0, 10);
    a.download = 'zezeze-backup-v' + (window.ZEZEZE_VERSION || '15.4') + '-' + dt + '.json';
    a.href = url;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('💾 全站星轨存档已导出（统一备份）！');
  }

  function importAllSaveJson() {
    if (!window.ZEZEZE_CORE || typeof window.ZEZEZE_CORE.importBackupJSON !== 'function') {
      showToast('存档核心尚未就绪，请稍后重试');
      return;
    }
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.addEventListener('change', function () {
      var file = inp.files && inp.files[0];
      if (!file) return;
      if (!window.confirm('确认导入该存档备份？\n将严格覆盖当前浏览器的图鉴、抽卡记录、成就与虚拟画廊配置（校验失败会自动回滚，不会损坏原存档）。')) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var res = window.ZEZEZE_CORE.importBackupJSON(reader.result);
          showToast('📂 已严格恢复 ' + res.restoredKeys + ' 项全站存档，正在刷新生效…');
          setTimeout(function () { location.reload(); }, 900);
        } catch (err) {
          showToast('⚠️ 导入失败：' + (err && err.message ? err.message : '存档文件格式无效'));
        }
      };
      reader.readAsText(file);
    });
    inp.click();
  }

  function unlockAch(id, silent) {
    var def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    if (!def || achState[id]) return false;
    achState[id] = Date.now();
    safeSave(ACH_KEY, achState);
    if (!silent) {
      addStarlight(def.reward);
      showToast('🏆 解锁成就「' + def.title + '」 · 星辉 +' + def.reward);
    }
    updateAchPills();
    return true;
  }

  function openAchModal() {
    var d = document.getElementById('v8-ach-modal');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'v8-ach-modal';
      d.className = 'v7-modal';
      d.innerHTML =
        '<div class="v7-modal-head"><h2>🏆 全站星轨成就殿堂</h2><button type="button" class="pill-btn" data-close-v8>关闭 ×</button></div>' +
        '<div class="v7-modal-body" id="v8-ach-body"></div>';
      document.body.appendChild(d);
      d.querySelector('[data-close-v8]').addEventListener('click', function () { d.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
    renderAchModalBody();
    d.showModal();
  }

  function renderAchModalBody() {
    var body = document.getElementById('v8-ach-body');
    if (!body) return;
    var unlockedCount = getUnlockedCount();
    var total = ACHIEVEMENTS.length;
    var pct = Math.round((unlockedCount / total) * 100);
    var totalRewardEarned = ACHIEVEMENTS.reduce(function (s, a) { return s + (achState[a.id] ? a.reward : 0); }, 0);

    var cats = [
      { id: 'all', label: '全部 (' + total + ')' },
      { id: 'gallery', label: '画廊探索' },
      { id: 'ai', label: 'AI 深渊' },
      { id: 'easter', label: '隐藏彩蛋' }
    ];
    var tierNames = { common: '普通', rare: '稀有', legend: '传说' };
    var list = ACHIEVEMENTS.filter(function (a) { return achCatFilter === 'all' || a.cat === achCatFilter; });

    var eqTitle = getEquippedTitleObj();
    body.innerHTML =
      '<div class="ach-summary-bar">' +
        '<div><strong>已点亮 ' + unlockedCount + ' / ' + total + ' 项成就（' + pct + '%）</strong><div style="font-size:0.75rem;color:var(--muted);margin-top:0.15rem">已领取成就星辉：✦ ' + totalRewardEarned + (eqTitle ? (' · 当前佩戴称号：【' + eqTitle.title + '】') : '') + '</div></div>' +
        '<div class="ach-progress-track"><div class="ach-progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div style="display:flex;gap:0.4rem;flex-wrap:wrap">' +
          '<button type="button" class="pill-btn" id="btn-v8-export-save" title="导出全站图鉴、命座、成就与星辉存档">💾 导出存档</button>' +
          '<button type="button" class="pill-btn" id="btn-v8-import-save" title="从 JSON 文件恢复全站存档">📂 导入存档</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:0.42rem;margin-bottom:0.9rem">' +
        cats.map(function (c) {
          return '<button type="button" class="pill-btn' + (achCatFilter === c.id ? ' primary' : '') + '" data-ach-cat="' + c.id + '">' + c.label + '</button>';
        }).join('') +
      '</div>' +
      '<div class="ach-grid">' +
        list.map(function (a) {
          var isU = !!achState[a.id];
          var tierCls = a.tier === 'legend' ? ' tier-legend' : (a.tier === 'rare' ? ' tier-rare' : '');
          var dateStr = isU ? new Date(achState[a.id]).toLocaleDateString('zh-CN') : '未解锁';
          return '<div class="ach-card ' + (isU ? 'unlocked' : 'locked') + tierCls + '">' +
            '<div class="ach-card-icon">' + (isU ? a.icon : '🔒') + '</div>' +
            '<div class="ach-card-body">' +
              '<div class="ach-card-title"><span>' + a.title + '</span><span class="ach-tier-tag">' + tierNames[a.tier] + '</span></div>' +
              '<p class="ach-card-desc">' + (isU ? a.desc : a.hint) + '</p>' +
              '<div class="ach-card-meta"><span>✦ +' + a.reward + ' 星辉</span>' +
              (isU
                ? '<button type="button" class="ach-equip-btn' + (eqTitle && eqTitle.id === a.id ? ' equipped' : '') + '" data-equip-title="' + a.id + '">' + (eqTitle && eqTitle.id === a.id ? '✓ 已佩戴' : '✨ 佩戴称号') + '</button>'
                : '<span>' + dateStr + '</span>') +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';

    body.querySelectorAll('[data-ach-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        achCatFilter = btn.dataset.achCat;
        renderAchModalBody();
      });
    });
    var expBtn = body.querySelector('#btn-v8-export-save');
    var impBtn = body.querySelector('#btn-v8-import-save');
    if (expBtn) expBtn.addEventListener('click', exportAllSaveJson);
    if (impBtn) impBtn.addEventListener('click', importAllSaveJson);
    body.querySelectorAll('[data-equip-title]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.dataset.equipTitle;
        var cur = '';
        try { cur = localStorage.getItem(TITLE_KEY) || ''; } catch (e) {}
        if (cur === tid) {
          localStorage.removeItem(TITLE_KEY);
          showToast('已卸下佩戴称号');
        } else {
          localStorage.setItem(TITLE_KEY, tid);
          var def = ACHIEVEMENTS.find(function (x) { return x.id === tid; });
          if (def) showToast('✨ 已佩戴称号「' + def.title + '」（同步展示于导航栏与成分表海报）');
        }
        updateAchPills();
        renderAchModalBody();
      });
    });
  }

  function syncExistingProgress(silent) {
    var gacha = safeParse(GACHA_KEY, null);
    if (gacha) {
      var pulls = gacha.totalPulls || gacha.pulls || 0;
      var owned = gacha.owned ? Object.keys(gacha.owned).length : 0;
      if (pulls >= 1 || owned >= 1) unlockAch('first-wish', silent);
      if (owned >= 10) unlockAch('dex-10', silent);
      if (owned >= 25) unlockAch('dex-25', silent);
    }
    var ai = safeParse(AI_STORE_KEY, null);
    if (ai) {
      if (ai.unlockedAlters && Object.keys(ai.unlockedAlters).length > 0) unlockAch('ai-alter-first', silent);
      if (ai.unlockedFrames && Object.keys(ai.unlockedFrames).length > 0) unlockAch('ai-frame-first', silent);
      if (ai.equippedMcp && ai.equippedMcp !== 'none') unlockAch('ai-mcp-equip', silent);
    }
    var tr = safeParse(TREASURE_KEY, {});
    var trCount = Object.keys(tr).length;
    if (trCount >= 1) unlockAch('treasure-1', silent);
    if (trCount >= 4) unlockAch('treasure-all', silent);
  }

  window.ZEZEZE_ACH = {
    unlock: function (id) { return unlockAch(id, false); },
    open: openAchModal,
    list: ACHIEVEMENTS,
    getState: function () { return Object.assign({}, achState); },
    getCount: getUnlockedCount
  };

  function mountNavAndDockAch() {
    var nav = document.querySelector('.site-nav');
    if (nav && !nav.querySelector('.nav-ach-pill')) {
      var pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'nav-ach-pill';
      pill.title = '打开全站星轨成就殿堂';
      pill.addEventListener('click', openAchModal);
      nav.appendChild(pill);
    }
    var dock = document.querySelector('.v7-dock');
    if (dock && !document.getElementById('v8-dock-ach-btn')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'v8-dock-ach-btn';
      btn.title = '全站成就殿堂';
      btn.addEventListener('click', openAchModal);
      dock.appendChild(btn);
    }
    updateAchPills();
  }

  /* ========================================================================
     2. AI 圈长文：🕯 赛博哭丧纪念碑 + 🪪 2026 AI 玩家成分表 PNG + 阅读成就
     ======================================================================== */

  var HONORABLE_KEY = 'zezeze_v8_honorable_cheers';
  var HONORABLE_MODELS = [
    { id: 'minimax', name: 'MiniMax', badge: '3T 国产新王', model: 'MiniMax M4 · H3 / Speech 2.8', note: '3T 级国产旗舰 + MFlashKV 极致省显存，语音与视频多模态同样能打，差一张常驻立绘就能进主池。' },
    { id: 'meta', name: 'Meta AI', badge: '开源老牌大厂', model: 'Muse Spark Open · Ember 1.1 · Llama 4', note: '从 Llama 4 到新一代 Muse 家族，依然是全球本地部署与企业微调的开源基石。' },
    { id: 'mistral', name: 'Mistral AI', badge: '欧洲开源之光', model: 'Mistral 5 Flash/Nano · Large 4', note: '欧洲主权开源代表，NemoChonks 系列以小搏大，代码与前端评测频频越级单杀。' },
    { id: 'hunyuan', name: '腾讯混元', badge: '3D 赛道真神', model: 'Hy4 · HY3D 3.6 (8K PBR)', note: '文本百万窗稳步追赶，但真正封神的是混元 3D 3.6——做白模与 8K 贴图几乎是独立霸主。' },
    { id: 'stepfun', name: '阶跃星辰', badge: '多模态 / 车端黑马', model: 'Step 5 · StepAudio 3', note: '高智能低 Token 消耗的效率优等生，实时语音与智能座舱端侧生态存在感极强。' },
    { id: 'ernie', name: '百度文心', badge: '中文搜索长窗', model: 'ERNIE 5.5 Flash · ERNIE 5.1', note: '老牌国产选手，百万上下文与中文检索增强稳扎稳打，主打高性价比走量。' },
    { id: 'kling', name: '快手可灵', badge: '视频独立大魔王', model: 'Kling 4.5 Preview', note: '专精视频生成不卷通用文本，45 秒直出与 480p 样片先验模式让影视创作者直呼真香。' }
  ];

  function initHonorableMentions() {
    var roster = document.querySelector('.article-body .roster');
    if (DATA.siteConfig && Array.isArray(DATA.siteConfig.honorableModels) && DATA.siteConfig.honorableModels.length) { HONORABLE_MODELS = DATA.siteConfig.honorableModels; }
    if (!roster || document.getElementById('honorable-mentions')) return;
    var cheers = safeParse(HONORABLE_KEY, { minimax: 38, meta: 29, mistral: 24, hunyuan: 31, stepfun: 19, ernie: 12, kling: 45 });
    var sec = document.createElement('section');
    sec.id = 'honorable-mentions';
    sec.className = 'honorable-sec';
    sec.innerHTML =
      '<div class="honorable-head">' +
        '<h3>🎖 场外编外强者 · 未入主池荣誉提名</h3>' +
        '<span>主池仅收 9 位拟人立绘角色，以下 2026 实力派虽未登主榜，但在各自赛道同样声名显赫</span>' +
      '</div>' +
      '<div class="honorable-grid">' +
        HONORABLE_MODELS.map(function (m) {
          var cnt = cheers[m.id] || 0;
          return '<div class="honorable-card">' +
            '<div>' +
              '<div class="honorable-top"><strong>' + m.name + '</strong><span class="honorable-badge">' + m.badge + '</span></div>' +
              '<div class="honorable-model">' + m.model + '</div>' +
              '<p class="honorable-note">' + m.note + '</p>' +
            '</div>' +
            '<div class="honorable-foot">' +
              '<button type="button" class="honorable-assist-btn" data-set-assist="' + m.id + '">🤝 设为深渊助战</button>' +
              '<button type="button" class="honorable-cheer-btn" data-cheer="' + m.id + '">👏 打 Call (<span data-cheer-cnt="' + m.id + '">' + cnt + '</span>)</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
    roster.parentNode.insertBefore(sec, roster.nextSibling);

    function refreshAssistButtons() {
      var curA = (window.ZEZEZE_GET_ASSIST && window.ZEZEZE_GET_ASSIST()) || localStorage.getItem('zezeze_v8_assist') || 'none';
      sec.querySelectorAll('[data-set-assist]').forEach(function (b) {
        var on = b.dataset.setAssist === curA;
        b.classList.toggle('active', on);
        b.textContent = on ? '✓ 助战中' : '🤝 设为深渊助战';
      });
    }
    window.ZEZEZE_REFRESH_HONORABLE = refreshAssistButtons;
    refreshAssistButtons();
    sec.querySelectorAll('[data-set-assist]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.setAssist;
        var curA = (window.ZEZEZE_GET_ASSIST && window.ZEZEZE_GET_ASSIST()) || 'none';
        var nextId = curA === id ? 'none' : id;
        if (window.ZEZEZE_SET_ASSIST) {
          window.ZEZEZE_SET_ASSIST(nextId);
        } else {
          localStorage.setItem('zezeze_v8_assist', nextId);
        }
        refreshAssistButtons();
        var item = HONORABLE_MODELS.find(function (x) { return x.id === id; });
        showToast(nextId === 'none' ? '已取消场外助战外援' : ('🤝 已委任「' + (item ? item.name : id) + '」为深渊第 5 人场外助战！'));
      });
    });

    sec.querySelectorAll('[data-cheer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.cheer;
        var item = HONORABLE_MODELS.find(function (x) { return x.id === id; });
        cheers[id] = (cheers[id] || 0) + 1;
        safeSave(HONORABLE_KEY, cheers);
        var sp = sec.querySelector('[data-cheer-cnt="' + id + '"]');
        if (sp) sp.textContent = cheers[id];
        if (item) showToast('👏 已为「' + item.name + ' · ' + item.model + '」打 Call！下一期呼声 +1');
      });
    });

    var mainToc = document.getElementById('toc-nav');
    if (mainToc && !mainToc.querySelector('a[href="#honorable-mentions"]')) {
      var a = document.createElement('a');
      a.href = '#honorable-mentions';
      a.textContent = '🎖 场外 · 未上榜编外强者';
      var firstLink = mainToc.querySelector('a');
      if (firstLink && firstLink.nextSibling) {
        mainToc.insertBefore(a, firstLink.nextSibling);
      } else {
        mainToc.appendChild(a);
      }
    }
  }

  function initAiCircleExtras() {
    var article = document.querySelector('.article-body');
    if (!article || !document.getElementById('ai-gacha-box')) return;

    // 2A. 阅读 85% 进度解锁深度阅卷人成就
    var readDone = !!achState['read-ai-article'];
    if (!readDone) {
      window.addEventListener('scroll', function onReadScroll() {
        if (achState['read-ai-article']) {
          window.removeEventListener('scroll', onReadScroll);
          return;
        }
        var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        if (window.scrollY / docH >= 0.85) {
          unlockAch('read-ai-article');
          window.removeEventListener('scroll', onReadScroll);
        }
      }, { passive: true });
    }

    // 2B. 🕯 赛博哭丧纪念碑
    if (!document.getElementById('cyber-memorial')) {
      var flowers = safeParse(MEMORIAL_KEY, { 'gpt-4o': 42, 'claude-35': 68, 'gemini-25': 39, 'deepseek-r1': 57, 'kimi-k25': 26 });
      var sec = document.createElement('section');
      sec.id = 'cyber-memorial';
      sec.className = 'memorial-sec';
      sec.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem">' +
          '<div>' +
            '<h3 style="margin:0;font-size:1.18rem">🕯 赛博哭丧纪念碑 · 致敬曾陪我们熬夜的旧神</h3>' +
            '<p style="margin:0.3rem 0 0;font-size:0.82rem;color:var(--muted)">版本更迭太快，但它们曾真切帮我们改过 Bug、写过方案、度过深夜。点击即可献上一朵电子白花。</p>' +
          '</div>' +
          '<button type="button" class="pill-btn primary" id="btn-export-ai-dna">🪪 生成我的 2026 AI 玩家成分表 PNG</button>' +
        '</div>' +
        '<div class="memorial-grid">' +
          MEMORIAL_LEGENDS.map(function (m) {
            var cnt = flowers[m.id] || 0;
            return '<div class="tomb-card" data-tomb="' + m.id + '">' +
              '<div style="font-size:1.5rem">🪦</div>' +
              '<h4>' + m.name + '</h4>' +
              '<span class="tomb-era">' + m.era + '</span>' +
              '<p class="tomb-epitaph">' + m.epitaph + '</p>' +
              '<button type="button" class="pill-btn" data-offer-flower="' + m.id + '">🌼 献电子白花 (<span data-flower-cnt="' + m.id + '">' + cnt + '</span>)</button>' +
            '</div>';
          }).join('') +
        '</div>';
      article.appendChild(sec);

      sec.querySelectorAll('[data-offer-flower]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          var id = btn.dataset.offerFlower;
          var leg = MEMORIAL_LEGENDS.find(function (x) { return x.id === id; });
          flowers[id] = (flowers[id] || 0) + 1;
          safeSave(MEMORIAL_KEY, flowers);
          var span = sec.querySelector('[data-flower-cnt="' + id + '"]');
          if (span) span.textContent = flowers[id];

          var fl = document.createElement('div');
          fl.className = 'flower-float';
          fl.textContent = '🌼 +1 ' + (leg ? leg.name : '');
          fl.style.left = Math.min(window.innerWidth - 150, Math.max(20, e.clientX - 40)) + 'px';
          fl.style.top = Math.max(60, e.clientY - 24) + 'px';
          document.body.appendChild(fl);
          setTimeout(function () { fl.remove(); }, 1850);

          if (leg) showToast(leg.toast);
          unlockAch('memorial-flower');
        });
      });

      var dnaBtn = sec.querySelector('#btn-export-ai-dna');
      if (dnaBtn) dnaBtn.addEventListener('click', exportAiPlayerDnaPng);

      // 并入左侧唯一目录 #toc-nav
      var mainToc = document.getElementById('toc-nav');
      if (mainToc && !mainToc.querySelector('a[href="#cyber-memorial"]')) {
        var a = document.createElement('a');
        a.href = '#cyber-memorial';
        a.textContent = '🕯 彩蛋 · 赛博哭丧纪念碑';
        mainToc.appendChild(a);
      }
    }
  }

  function exportAiPlayerDnaPng() {
    var st = window.ZEZEZE_AI_STATE || null;
    var gacha = safeParse(GACHA_KEY, { owned: {} });
    var meta = safeParse(META_KEY, { starlight: 0 });
    var dexCount = gacha.owned ? Object.keys(gacha.owned).length : 0;
    var dexTotal = (DATA.artworks || []).length || 35;
    var achCount = getUnlockedCount();

    // 抓取节奏榜 T0 角色
    var t0Names = [];
    var t0Zone = document.querySelector('#tier-lab [data-tier="T0"]');
    if (t0Zone) {
      t0Zone.querySelectorAll('.tier-chip span').forEach(function (sp) { t0Names.push(sp.textContent.trim()); });
    }

    var W = 1080, H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    // 背景星空渐变
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#090d1f');
    bg.addColorStop(0.52, '#161332');
    bg.addColorStop(1, '#0b182d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 装饰星尘
    for (var i = 0; i < 95; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(251,191,36,0.45)' : 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc((i * 197) % W, (i * 313) % H, (i % 3) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 外框
    ctx.strokeStyle = 'rgba(251,191,36,0.52)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // 顶部标题
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('ZEZEZE · 夜航祈愿画廊 · 2026 年度鉴定', 72, 108);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 50px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('我的 2026 AI 玩家成分表', 72, 176);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('生成日期：' + new Date().toLocaleDateString('zh-CN') + '  ·  ' + (window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + (eqTitleObj ? ('  ·  称号：【' + eqTitleObj.title + '】') : ''), 72, 222);

    // 区块 1：当前 4 人深渊配队
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(72, 260, W - 144, 470);
    ctx.strokeStyle = 'rgba(244,114,182,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 260, W - 144, 470);

    var ev = st && st.evalRes ? st.evalRes : null;
    var rankText = ev && ev.tier ? ev.tier.grade : '未评定';
    var scoreText = ev ? (ev.totalPower || 0) : 0;
    var starsText = ev ? ((ev.totalStars || 0) + '★ / 12★') : '—';
    var coffeeText = ev ? ('$' + ev.costUSD + ' ≈ ' + ev.coffees + ' 杯冰美式') : '待测算';
    var eqTitleObj = getEquippedTitleObj();

    ctx.fillStyle = '#f472b6';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('⚔️ AI 深渊 4 人配队战报', 104, 314);

    ctx.fillStyle = '#fde68a';
    ctx.font = '900 42px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('评级 ' + rankText + '  ·  战力 ' + scoreText + '  ·  ' + starsText, 104, 374);

    var slots = ['1号位 · 主C', '2号位 · 副C', '3号位 · 辅助拐', '4号位 · 兜底奶'];
    var teamArr = (st && st.team) ? st.team : [null, null, null, null];
    for (var s = 0; s < 4; s++) {
      var y = 420 + s * 66;
      var ch = teamArr[s];
      ctx.fillStyle = 'rgba(15,23,46,0.75)';
      ctx.fillRect(104, y, W - 208, 54);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(slots[s], 124, y + 35);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      if (ch) {
        var chName = typeof ch === 'string' ? ch : (ch.name || '');
        var cLv = (st.constellations && st.constellations[chName]) || 0;
        var altTxt = (st.activeAlter && st.activeAlter[chName]) ? (' · 异格[' + st.activeAlter[chName] + ']') : '';
        ctx.fillText(chName + '  C' + cLv + altTxt, 310, y + 35);
      } else {
        ctx.fillStyle = '#64748b';
        ctx.fillText('（空位待编入）', 310, y + 35);
      }
    }

    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 23px "PingFang SC", "Microsoft YaHei", sans-serif';
    var assistStr = (st && st.equippedAssist && st.equippedAssist !== 'none' && st.assistName) ? ('  ·  ' + st.assistName) : '';
    ctx.fillText('☕ 预估高难账单：' + coffeeText + assistStr, 104, 706);

    // 区块 2：我的 T0 节奏榜心头好
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(72, 766, W - 144, 180);
    ctx.strokeStyle = 'rgba(56,189,248,0.42)';
    ctx.strokeRect(72, 766, W - 144, 180);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('🔥 我钦点的 2026 T0 真神梯队', 104, 818);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(t0Names.length ? t0Names.join('  /  ') : '（前往节奏榜拖拽你心中的 T0 吧）', 104, 886);

    // 区块 3：全站星轨足迹统计
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(72, 982, W - 144, 240);
    ctx.strokeStyle = 'rgba(251,191,36,0.42)';
    ctx.strokeRect(72, 982, W - 144, 240);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('🌌 夜航画廊全站星轨成就统计', 104, 1034);

    var stats = [
      { label: '画廊图鉴收集', val: dexCount + ' / ' + dexTotal },
      { label: '全站星轨成就', val: achCount + ' / ' + ACHIEVEMENTS.length },
      { label: '累计持有星辉', val: '✦ ' + (meta.starlight || 0) }
    ];
    stats.forEach(function (item, idx) {
      var sx = 104 + idx * 296;
      ctx.fillStyle = 'rgba(15,23,46,0.75)';
      ctx.fillRect(sx, 1068, 272, 124);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(item.label, sx + 22, 1110);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 36px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(item.val, sx + 22, 1164);
    });

    // 底部印章
    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('✦ 本成分表由本地 Canvas 实时生成 · 欢迎截图发给群友晒出你的 2026 AI 阵容', 72, 1345);

    var link = document.createElement('a');
    link.download = 'zezeze-2026-ai-player-dna.png';
    link.href = cv.toDataURL('image/png');
    link.click();
    unlockAch('ai-dna-card');
    showToast('🪪 《我的 2026 AI 玩家成分表》PNG 已生成并开始下载！');
  }

  /* ========================================================================
     3. 首页本命展柜：16:9 桌面壁纸 & 9:16 手机锁屏壁纸 Canvas 合成器
     ======================================================================== */
  function initPedestalWallpaperComposer() {
    var grid = document.getElementById('pedestal-grid');
    if (!grid || document.getElementById('pedestal-wallpaper-bar')) return;

    var bar = document.createElement('div');
    bar.id = 'pedestal-wallpaper-bar';
    bar.className = 'pedestal-tools-row';
    bar.innerHTML =
      '<span style="font-size:0.78rem;color:var(--muted);margin-right:auto">✦ 把当前 3 张本命展柜画作一键合成私人壁纸</span>' +
      '<button type="button" class="pill-btn" id="btn-wp-16-9">💻 拼 16:9 桌面壁纸</button>' +
      '<button type="button" class="pill-btn" id="btn-wp-9-16">📱 拼 9:16 手机锁屏壁纸</button>';
    grid.parentElement.insertBefore(bar, grid);

    bar.querySelector('#btn-wp-16-9').addEventListener('click', function () { composePedestalWallpaper('16:9'); });
    bar.querySelector('#btn-wp-9-16').addEventListener('click', function () { composePedestalWallpaper('9:16'); });
  }

  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () { resolve(im); };
      im.onerror = reject;
      im.src = src;
    });
  }

  function drawCover(ctx, img, x, y, w, h, radius) {
    ctx.save();
    ctx.beginPath();
    var r = radius || 18;
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.clip();

    var ir = img.width / img.height;
    var br = w / h;
    var dw, dh, dx, dy;
    if (ir > br) {
      dh = h; dw = h * ir; dx = x - (dw - w) / 2; dy = y;
    } else {
      dw = w; dh = w / ir; dx = x; dy = y - (dh - h) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function composePedestalWallpaper(ratio) {
    var imgs = Array.prototype.slice.call(document.querySelectorAll('#pedestal-grid .pedestal-card img')).map(function (el) { return el.src; });
    if (!imgs.length) {
      showToast('请先在画廊或首页抽卡并展示本命画作');
      return;
    }
    while (imgs.length < 3) imgs.push(imgs[0]);
    showToast('🎨 正在合成 ' + ratio + ' 高清壁纸…');

    Promise.all(imgs.slice(0, 3).map(loadImg)).then(function (loaded) {
      var isWide = ratio === '16:9';
      var W = isWide ? 1920 : 1080;
      var H = isWide ? 1080 : 1920;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');

      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#070b18');
      g.addColorStop(0.5, '#14112c');
      g.addColorStop(1, '#081526');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      for (var i = 0; i < 120; i++) {
        ctx.fillStyle = i % 4 === 0 ? 'rgba(251,191,36,0.42)' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc((i * 251) % W, (i * 397) % H, (i % 2) + 1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isWide) {
        // 16:9 三联画桌面壁纸
        var pad = 64, gap = 36;
        var cardW = Math.floor((W - pad * 2 - gap * 2) / 3);
        var cardH = H - 220;
        [0, 1, 2].forEach(function (idx) {
          var cx = pad + idx * (cardW + gap);
          var cy = idx === 1 ? 82 : 114;
          var ch = idx === 1 ? cardH + 24 : cardH - 20;
          drawCover(ctx, loaded[idx], cx, cy, cardW, ch, 26);
          ctx.strokeStyle = idx === 1 ? 'rgba(251,191,36,0.75)' : 'rgba(255,255,255,0.28)';
          ctx.lineWidth = idx === 1 ? 4 : 2;
          ctx.strokeRect(cx, cy, cardW, ch);
        });
        ctx.fillStyle = 'rgba(253,230,138,0.85)';
        ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('✦ ZEZEZE · 夜航祈愿画廊 · 本命三联藏品', 64, H - 46);
      } else {
        // 9:16 手机锁屏壁纸（顶部留出锁屏时钟区）
        drawCover(ctx, loaded[1], 76, 360, W - 152, 920, 34);
        ctx.strokeStyle = 'rgba(251,191,36,0.78)';
        ctx.lineWidth = 4;
        ctx.strokeRect(76, 360, W - 152, 920);

        var subW = (W - 152 - 32) / 2;
        drawCover(ctx, loaded[0], 76, 1316, subW, 460, 24);
        drawCover(ctx, loaded[2], 76 + subW + 32, 1316, subW, 460, 24);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(76, 1316, subW, 460);
        ctx.strokeRect(76 + subW + 32, 1316, subW, 460);

        ctx.fillStyle = 'rgba(253,230,138,0.86)';
        ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('✦ ZEZEZE · 夜航祈愿画廊', 76, 1848);
      }

      var a = document.createElement('a');
      a.download = isWide ? 'zezeze-wallpaper-16x9.png' : 'zezeze-lockscreen-9x16.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      unlockAch('wallpaper-export');
      showToast('✨ ' + ratio + ' 本命壁纸已合成并下载！');
    }).catch(function () {
      showToast('壁纸合成失败：请确保画作图片已加载完成');
    });
  }

  /* ========================================================================
     4. 画廊灯箱：🎨 以画换肤 + 🔍 材质细节寻宝 (4 幅藏宝名画)
     ======================================================================== */
  function applySavedArtTheme(themeObj) {
    if (!themeObj || !themeObj.hex) {
      document.body.classList.remove('custom-art-theme');
      document.documentElement.style.removeProperty('--accent');
      document.documentElement.style.removeProperty('--v8-art-glow');
      document.body.style.backgroundImage = '';
      return;
    }
    document.body.classList.add('custom-art-theme');
    document.documentElement.style.setProperty('--accent', themeObj.hex);
    document.documentElement.style.setProperty('--v8-art-glow', themeObj.rgba);
    document.body.style.backgroundImage =
      'radial-gradient(circle at 18% 12%, ' + themeObj.rgba + ', transparent 46%), radial-gradient(circle at 82% 85%, ' + themeObj.rgba2 + ', transparent 48%)';
  }

  function extractDominantTheme(imgEl) {
    var cv = document.createElement('canvas');
    cv.width = 24; cv.height = 24;
    var ctx = cv.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, 24, 24);
    var data = ctx.getImageData(0, 0, 24, 24).data;
    var r = 0, g = 0, b = 0, cnt = 0;
    for (var i = 0; i < data.length; i += 4) {
      var br = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (br < 28 || br > 240) continue;
      r += data[i]; g += data[i + 1]; b += data[i + 2]; cnt++;
    }
    if (!cnt) { r = 244; g = 114; b = 182; cnt = 1; }
    r = Math.min(245, Math.max(95, Math.round(r / cnt)));
    g = Math.min(245, Math.max(95, Math.round(g / cnt)));
    b = Math.min(245, Math.max(95, Math.round(b / cnt)));
    var hex = '#' + [r, g, b].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
    return {
      hex: hex,
      rgba: 'rgba(' + r + ',' + g + ',' + b + ',0.24)',
      rgba2: 'rgba(' + Math.max(40, b) + ',' + Math.max(40, r) + ',' + Math.max(40, g) + ',0.16)'
    };
  }

  function enhanceLightboxV8() {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    var extra = lb.querySelector('.lb-extra-bar');
    if (!extra || extra.dataset.v8Bound) return;
    extra.dataset.v8Bound = '1';

    var img = lb.querySelector('#lightbox-img');
    var capEl = lb.querySelector('#lightbox-cap');

    function getCurrentArt() {
      var cap = (capEl || {}).textContent || '';
      var src = (img && img.getAttribute('src')) || '';
      return (DATA.artworks || []).find(function (a) {
        return (a.file && src.indexOf(a.file) !== -1) || (a.title && cap.indexOf(a.title) !== -1);
      }) || null;
    }

    // 🎨 以画换肤 + ↺ 还原原色
    var themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'lb-tool-btn';
    themeBtn.id = 'lb-art-theme-btn';
    themeBtn.textContent = '🎨 以画换肤';

    var resetThemeBtn = document.createElement('button');
    resetThemeBtn.type = 'button';
    resetThemeBtn.className = 'lb-tool-btn';
    resetThemeBtn.id = 'lb-art-theme-reset';
    resetThemeBtn.textContent = '↺ 还原原色';
    resetThemeBtn.style.display = safeParse(ART_THEME_KEY, null) ? '' : 'none';

    themeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      try {
        var theme = extractDominantTheme(img);
        safeSave(ART_THEME_KEY, theme);
        applySavedArtTheme(theme);
        resetThemeBtn.style.display = '';
        unlockAch('art-theme-paint');
        showToast('🎨 已提取画作主色 ' + theme.hex + ' 为全站换肤！');
      } catch (err) {
        showToast('未能读取该画作主色，请稍后再试');
      }
    });

    resetThemeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      localStorage.removeItem(ART_THEME_KEY);
      applySavedArtTheme(null);
      resetThemeBtn.style.display = 'none';
      showToast('↺ 已恢复画廊默认夜航配色');
    });

    // 🔍 细节寻宝
    var treasures = safeParse(TREASURE_KEY, {});
    var huntBtn = document.createElement('button');
    huntBtn.type = 'button';
    huntBtn.className = 'lb-tool-btn';
    huntBtn.id = 'lb-treasure-btn';
    function refreshHuntLabel() {
      huntBtn.textContent = '🔍 细节寻宝 (' + Object.keys(treasures).length + '/4)';
    }
    refreshHuntLabel();

    function inspectTreasure(explicitClick) {
      var art = getCurrentArt();
      if (!art) return;
      var t = TREASURES[art.id];
      if (t) {
        if (!treasures[art.id]) {
          treasures[art.id] = Date.now();
          safeSave(TREASURE_KEY, treasures);
          refreshHuntLabel();
        }
        showToast(t.note);
        unlockAch('treasure-1');
        if (Object.keys(treasures).length >= 4) unlockAch('treasure-all');
      } else if (explicitClick) {
        showToast('🔍 这幅画作未埋藏寻宝印记，试试看「捐款漫画 / 毛巾黑发 / 雨后肖像 / 像素魔女」吧！');
      }
    }

    huntBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      inspectTreasure(true);
    });

    // 当用户在藏宝名画上切换材质特效或滤镜时也自动触发细节发现
    var craftBtn = extra.querySelector('#lb-craft-btn');
    var filterBtn = extra.querySelector('#lb-filter-btn');
    if (craftBtn) craftBtn.addEventListener('click', function () { inspectTreasure(false); });
    if (filterBtn) filterBtn.addEventListener('click', function () { inspectTreasure(false); });

    // 将工具栏移入 .lb-figure 底部（紧跟 figcaption 下方），彻底告别遮挡简介文字
    var fig = lb.querySelector('.lb-figure');
    if (fig && extra.parentNode !== fig) {
      fig.appendChild(extra);
    }

    // 放大后支持鼠标/触控拖拽平移，并支持滚轮缩放与一键复位
    var panState = { scale: 1, x: 0, y: 0, dragging: false, sx: 0, sy: 0, moved: false };
    var resetZoomBtn = document.createElement('button');
    resetZoomBtn.type = 'button';
    resetZoomBtn.className = 'lb-tool-btn';
    resetZoomBtn.id = 'lb-zoom-reset-btn';
    resetZoomBtn.textContent = '🔎 缩放 1.0×';

    function applyPanTransform() {
      if (!img) return;
      if (panState.scale <= 1.01) {
        panState.scale = 1; panState.x = 0; panState.y = 0;
        img.classList.remove('zoomed', 'v8-panning');
        img.style.transform = '';
        img.style.cursor = 'zoom-in';
        resetZoomBtn.textContent = '🔎 放大查看';
      } else {
        img.classList.add('v8-panning');
        img.style.transform = 'translate(' + panState.x + 'px, ' + panState.y + 'px) scale(' + panState.scale.toFixed(2) + ')';
        img.style.cursor = panState.dragging ? 'grabbing' : 'grab';
        resetZoomBtn.textContent = '↺ 复位 ' + panState.scale.toFixed(1) + '×';
      }
    }

    resetZoomBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (panState.scale > 1.01) {
        panState.scale = 1; panState.x = 0; panState.y = 0;
      } else {
        panState.scale = 1.85; panState.x = 0; panState.y = 0;
      }
      applyPanTransform();
    });

    if (img && !img.dataset.v8PanBound) {
      img.dataset.v8PanBound = '1';
      img.setAttribute('draggable', 'false');
      img.addEventListener('pointerdown', function (e) {
        if (panState.scale <= 1.01) return;
        e.preventDefault();
        panState.dragging = true;
        panState.moved = false;
        panState.sx = e.clientX - panState.x;
        panState.sy = e.clientY - panState.y;
        img.setPointerCapture && img.setPointerCapture(e.pointerId);
        applyPanTransform();
      });
      img.addEventListener('pointermove', function (e) {
        if (!panState.dragging) return;
        panState.moved = true;
        panState.x = e.clientX - panState.sx;
        panState.y = e.clientY - panState.sy;
        applyPanTransform();
      });
      img.addEventListener('pointerup', function () {
        if (!panState.dragging) return;
        panState.dragging = false;
        applyPanTransform();
      });
      img.addEventListener('click', function (e) {
        if (panState.moved) {
          e.stopImmediatePropagation();
          panState.moved = false;
          return;
        }
        e.stopImmediatePropagation();
        if (panState.scale <= 1.01) {
          panState.scale = 1.85; panState.x = 0; panState.y = 0;
        } else {
          panState.scale = 1; panState.x = 0; panState.y = 0;
        }
        applyPanTransform();
      }, true);
      img.addEventListener('wheel', function (e) {
        e.preventDefault();
        var delta = e.deltaY < 0 ? 0.25 : -0.25;
        panState.scale = Math.min(3.2, Math.max(1, panState.scale + delta));
        if (panState.scale <= 1.01) { panState.x = 0; panState.y = 0; }
        applyPanTransform();
      }, { passive: false });
      // 切换图片时自动复位缩放
      var obs = new MutationObserver(function () {
        panState.scale = 1; panState.x = 0; panState.y = 0;
        applyPanTransform();
      });
      obs.observe(img, { attributes: true, attributeFilter: ['src'] });
    }

    extra.appendChild(resetZoomBtn);
    extra.appendChild(themeBtn);
    extra.appendChild(resetThemeBtn);
    extra.appendChild(huntBtn);
  }

  /* ========================================================================
     5. 移动端（<=768px）单悬浮收纳球 (✦)
     ======================================================================== */
  function initMobileFab() {
    if (document.getElementById('v8-mobile-fab')) return;
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'v8-mobile-fab';
    fab.className = 'mobile-fab-toggle';
    fab.setAttribute('aria-label', '展开或收起底部夜航工具栏');
    fab.textContent = '✦';
    fab.addEventListener('click', function () {
      var open = document.body.classList.toggle('mobile-dock-open');
      fab.textContent = open ? '×' : '✦';
    });
    document.body.appendChild(fab);
  }

  /* ========================================================================
     启动与监听
     ======================================================================== */
  function boot() {
    applySavedArtTheme(safeParse(ART_THEME_KEY, null));
    mountNavAndDockAch();
    syncExistingProgress(true);
    initHonorableMentions();
    initAiCircleExtras();
    initPedestalWallpaperComposer();
    enhanceLightboxV8();
    initMobileFab();

    // 监听画廊抽卡后同步图鉴与首抽成就
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && (t.closest('#btn-pull-1') || t.closest('#btn-pull-10') || t.closest('[data-pull]'))) {
        setTimeout(function () { syncExistingProgress(false); }, 350);
      }
    });
    // 若灯箱在晚些时候才由 v7-arcade 增强，补一次挂钩
    setTimeout(function () {
      mountNavAndDockAch();
      enhanceLightboxV8();
    }, 450);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();


/* -------- Module: v9-extras.js -------- */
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
  var imgBase = rootPrefix + 'assets/media/gallery/';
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
      ctx.fillText((window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + ' · 每日星轨签筒', 68, H - 62);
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
    if (firstToday && window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(3, '每日星象一签', true);
    var body = d.querySelector('#v9-fortune-body');
    body.innerHTML =
      '<div class="fortune-card">' +
        '<div class="fortune-date">📅 ' + f.date + (firstToday ? ' · 刚领取今日 +20 星辉 & +3 祈愿券' : ' · 今日已签') + '</div>' +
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
     8. V27.8 纯响应式自适应（移除手动切移动/电脑版按钮，自动清理历史残留缓存）
     ======================================================================== */
  function initViewModeToggle() {
    try { localStorage.removeItem('zezeze_v9_view_mode'); } catch (e) {}
    if (document.documentElement) {
      delete document.documentElement.dataset.viewMode;
      document.documentElement.removeAttribute('data-view-mode');
    }
    var oldBar = document.getElementById('v9-mobile-bar');
    if (oldBar) oldBar.remove();
    document.querySelectorAll('.nav-view-toggle').forEach(function (el) { el.remove(); });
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


/* -------- Module: v9-live2d.js -------- */
/* ==========================================================================
   zezeze · 夜航祈愿画廊 v12.0 — 隐藏动态卡面 + 觉醒解锁动效 + 视口按需播放 (assets/v9-live2d.js)
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'zezeze_l2d_unlocked_v2';
  var ROOT = (document.body && document.body.dataset && document.body.dataset.root) || '';
  var L2D_BASE = ROOT + 'assets/media/live2d/';
  var GAL_BASE = ROOT + 'assets/media/gallery/';

  var L2D_CATALOG = [
    {
      id: 'xiangsu-monv',
      title: '像素魔女 · 隐藏动态款',
      baseTitle: '像素魔女',
      file: 'xiangsu-monv.webp',
      animWebp: 'xiangsu-monv.webp',
      gif: 'xiangsu-monv.gif',
      tag: 'HIDDEN DYNAMIC · 01',
      themeColor: '#a855f7',
      quotes: [
        '左手蓝火右手炎剑——今天你想先吃哪一发？',
        '像素颗粒可是复古灵魂，不许说我糊！',
        '16-bit Boss 战 BGM 已就绪，准备好了吗？',
        '每一帧都是 20 帧循环手调的魔法，盯着看久了会被我施法哦✨',
        '站长以后做独立游戏，第一关隐藏 Boss 的位置我先预订了！',
        '别拿高清滤镜抹平我的锯齿，那是像素艺术的勋章！',
        '火焰和蓝火同时开大很耗蓝的，快去抽卡池给我补点星尘～',
        '悄悄说：画廊里只有 3 张隐藏动态异画，抽到我说明你今天手气爆棚！',
        '按 ~ 打开终端输入 theme matrix，咱俩的复古气场能直接合体！'
      ]
    },
    {
      id: 'shouhui-shuishou',
      title: '踢腿水手服 · 隐藏动态款',
      baseTitle: '踢腿水手服',
      file: 'shouhui-shuishou.webp',
      animWebp: 'shouhui-shuishou.webp',
      gif: 'shouhui-shuishou.gif',
      tag: 'HIDDEN DYNAMIC · 02',
      themeColor: '#38bdf8',
      quotes: [
        '一、二、踢腿！今天也是元气满满的一天！',
        '隐藏款解锁成功！一起去放学路上散步吧！',
        '今天的风也很舒服呢～',
        '连续踢腿 20 帧循环居然完全不累，这就是二次元体力条吗！',
        '放学后的夕阳配画廊的白昼主题，拍照超好看的☀️',
        '如果逛累了，把我挂进「数字画框 Lo-Fi 放映厅」陪你专注 25 分钟吧！',
        '刚才主页那位向导娘是不是又在傲娇了？别理她，来我这边透透气～',
        '嘿咻！踢飞所有 429 报错和抽卡歪保底的坏运气！',
        '下次站长画新动图，能不能给我加一杯放学路上的草莓汽水呀🍓'
      ]
    },
    {
      id: 'baifa-xizhuang',
      title: '白发西装 · 隐藏动态款',
      baseTitle: '白发西装',
      file: 'baifa-xizhuang.webp',
      animWebp: 'baifa-xizhuang.webp',
      gif: 'baifa-xizhuang.gif',
      tag: 'HIDDEN DYNAMIC · 03',
      themeColor: '#f43f5e',
      quotes: [
        '……盯着我看干嘛？领带刚系好。',
        '抽到隐藏款算你运气好，下不为例。',
        '有事直说，别一直戳屏幕。',
        '白发配黑西装只是基本礼仪，别露出那么夸张的表情。',
        '演武场那边吵死了，还是待在收藏册里清静一点。',
        '……好吧，既然你费劲抽到我，就勉强陪你在副屏待一会儿。',
        '领带歪了？……咳，别靠这么近，我自己整理。',
        '如果去玩「代班站长 7 日生存」，记得保住发量，别像某人一样熬通宵。',
        '星穹午夜主题很衬这套西装，眼光不错。'
      ]
    }
  ];

  var L2D_MAP = {};
  L2D_CATALOG.forEach(function (item) { L2D_MAP[item.id] = item; });

  function getUnlocked() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function unlockL2D(id) {
    var arr = getUnlocked();
    if (arr.indexOf(id) === -1) {
      arr.push(id);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (e) {}
      window.dispatchEvent(new CustomEvent('zezeze:l2d-unlock', { detail: { id: id } }));
      return true;
    }
    return false;
  }

  function showToast(msg) {
    var t = document.createElement('div');
    t.className = 'l2d-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 20);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 300);
    }, 3400);
  }

  function getLiveUrl(cfg) {
    return L2D_BASE + cfg.animWebp;
  }
  function getFallbackGifUrl(cfg) {
    return L2D_BASE + cfg.gif;
  }
  function getStaticUrl(cfg) {
    return GAL_BASE + cfg.file;
  }

  var liveImgSeq = 0;
  function applyLiveImg(img, cfg) {
    if (!img || !cfg) return;
    var staticUrl = getStaticUrl(cfg);
    var liveUrl = getLiveUrl(cfg);
    var reqId = String(++liveImgSeq);
    img.dataset.l2dTarget = cfg.id;
    img.dataset.l2dReq = reqId;
    // 1. 切换目标卡时立即切换为对应静态高清封面，杜绝上一张卡残影与解码空白
    var curSrc = img.getAttribute('src') || '';
    if (curSrc.indexOf(cfg.file) === -1) {
      img.src = staticUrl;
    }
    // 2. 后台预加载动态 WebP，仅在仍是最新请求且 naturalWidth > 0 时无缝切换
    var probe = new Image();
    probe.decoding = 'async';
    probe.onload = function () {
      if (probe.naturalWidth > 0 && img.dataset.l2dTarget === cfg.id && img.dataset.l2dReq === reqId) {
        img.src = liveUrl;
      }
    };
    probe.onerror = function () {
      if (img.dataset.l2dTarget === cfg.id && img.dataset.l2dReq === reqId) {
        img.src = staticUrl;
      }
    };
    probe.src = liveUrl;
  }

  /* ---- Web Audio 隐藏觉醒上升琶音和弦 ---- */
  function playAwakeningChime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      var now = ctx.currentTime;
      notes.forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = idx >= 4 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.085);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.085 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.72);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.085);
        osc.stop(now + idx * 0.085 + 0.75);
      });
    } catch (e) {}
  }

  /* ---- #2 觉醒后才变动态 + #12 视口按需播放（省流量不发烫） ---- */
  var vpObserver = null;
  function ensureViewportObserver() {
    if (vpObserver || !('IntersectionObserver' in window)) return vpObserver;
    vpObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        var id = el.getAttribute('data-id');
        var cfg = L2D_MAP[id];
        if (!cfg) return;
        var img = el.querySelector('img');
        if (!img) return;
        if (entry.isIntersecting) {
          if (img.dataset.l2dPlaying !== '1') {
            img.dataset.l2dPlaying = '1';
            applyLiveImg(img, cfg);
          }
        } else {
          if (img.dataset.l2dPlaying === '1') {
            img.dataset.l2dPlaying = '0';
            img.onerror = null;
            img.src = getStaticUrl(cfg);
          }
        }
      });
    }, { rootMargin: '120px 0px' });
    return vpObserver;
  }

  function upgradeDynamicCardsInDOM() {
    var unlocked = getUnlocked();
    var io = ensureViewportObserver();
    L2D_CATALOG.forEach(function (cfg) {
      var isAwakened = unlocked.indexOf(cfg.id) !== -1;
      var selectors = [
        '#pedestal-grid .pedestal-card[data-id="' + cfg.id + '"]',
        '.dex-card-wrap[data-id="' + cfg.id + '"]'
      ];
      selectors.forEach(function (sel) {
        document.querySelectorAll(sel).forEach(function (el) {
          el.style.position = el.style.position || 'relative';
          var img = el.querySelector('img');
          var chip = el.querySelector('.l2d-live-chip');
          if (isAwakened) {
            if (!chip) {
              chip = document.createElement('span');
              chip.className = 'l2d-live-chip';
              el.appendChild(chip);
            }
            chip.classList.remove('hint-only');
            chip.textContent = '✦ 隐藏动态';
            if (io) {
              io.observe(el);
            } else if (img) {
              applyLiveImg(img, cfg);
            }
          } else {
            // 未觉醒前保持静态，仅留微弱闪烁的神秘星标暗示
            if (img && img.dataset.l2dPlaying === '1') {
              img.dataset.l2dPlaying = '0';
              img.src = getStaticUrl(cfg);
            }
            if (!chip) {
              chip = document.createElement('span');
              chip.className = 'l2d-live-chip hint-only';
              chip.textContent = '✦';
              chip.title = '这幅画似乎藏着某种动态星光…';
              el.appendChild(chip);
            }
          }
        });
      });
    });
  }

  /* ========================================================================
     1. 全屏「✦ HIDDEN AWAKENING」隐藏动态款专属出货演出 (原生 <dialog> 顶层)
     ======================================================================== */
  function pinToPedestal(id) {
    try {
      if (window.ZEZEZE_CORE && window.ZEZEZE_CORE.pinToCenter) {
        window.ZEZEZE_CORE.pinToCenter(id);
      } else {
        var KEY = 'zezeze_showcase_v1';
        var cur = JSON.parse(localStorage.getItem(KEY) || '["yao-long","maojin-heifa","ai-juankuan-manhua"]');
        if (!Array.isArray(cur) || cur.length < 3) cur = ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua'];
        if (cur.indexOf(id) === -1) cur[1] = id;
        localStorage.setItem(KEY, JSON.stringify(cur));
        window.dispatchEvent(new CustomEvent('zezeze:pedestal-change'));
      }
      showToast('⭐ 已将「' + L2D_MAP[id].baseTitle + '」钉选到首页本命展柜 C 位！');
    } catch (e) {}
  }

  function closeCutsceneOverlay(overlay) {
    if (!overlay) return;
    try { if (overlay.open && overlay.close) overlay.close(); } catch (e) {}
    overlay.remove();
  }

  function playHiddenAwakeningCutscene(cfg) {
    if (!cfg) return;
    playAwakeningChime();

    var old = document.getElementById('l2d-cutscene-overlay');
    if (old) closeCutsceneOverlay(old);

    var overlay = document.createElement('dialog');
    overlay.id = 'l2d-cutscene-overlay';
    overlay.className = 'l2d-cutscene';
    overlay.innerHTML =
      '<div class="l2d-cs-beams"><span></span><span></span><span></span></div>' +
      '<div class="l2d-cs-ring"></div>' +
      '<div class="l2d-cs-stage">' +
        '<div class="l2d-cs-kicker">✦ HIDDEN AWAKENING · 隐藏动态款觉醒 ✦</div>' +
        '<div class="l2d-cs-card-frame" data-orient="' + (cfg.id === 'baifa-xizhuang' ? 'landscape' : 'portrait') + '" style="--accent:' + cfg.themeColor + '">' +
          '<img class="l2d-cs-img" id="l2d-cs-img" alt="' + cfg.title + '">' +
          '<span class="l2d-cs-badge">' + cfg.tag + '</span>' +
        '</div>' +
        '<h2 class="l2d-cs-title">' + cfg.title + '</h2>' +
        '<p class="l2d-cs-quote">「' + cfg.quotes[0] + '」</p>' +
        '<div class="l2d-cs-actions">' +
          '<button type="button" class="l2d-cs-btn primary" id="l2d-cs-open">✨ 进入动态鉴赏台</button>' +
          '<button type="button" class="l2d-cs-btn" id="l2d-cs-pin">⭐ 钉上本命 C 位</button>' +
          '<button type="button" class="l2d-cs-btn ghost" id="l2d-cs-close">收下继续</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);
    if (overlay.showModal) {
      try { overlay.showModal(); } catch (e) { overlay.setAttribute('open', ''); }
    } else {
      overlay.setAttribute('open', '');
    }

    applyLiveImg(overlay.querySelector('#l2d-cs-img'), cfg);
    requestAnimationFrame(function () { overlay.classList.add('active'); });

    overlay.querySelector('#l2d-cs-open').addEventListener('click', function () {
      closeCutsceneOverlay(overlay);
      openL2DStage(cfg.id);
    });
    overlay.querySelector('#l2d-cs-pin').addEventListener('click', function () {
      pinToPedestal(cfg.id);
    });
    overlay.querySelector('#l2d-cs-close').addEventListener('click', function () {
      closeCutsceneOverlay(overlay);
    });
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeCutsceneOverlay(overlay);
    });
    overlay.addEventListener('cancel', function () {
      closeCutsceneOverlay(overlay);
    });
  }

  /* ========================================================================
     2. 隐藏动态卡面鉴赏台
     ======================================================================== */
  var currentId = 'xiangsu-monv';
  var quoteIdx = 0;

  function openL2DStage(id) {
    if (id && L2D_MAP[id]) currentId = id;
    var cfg = L2D_MAP[currentId] || L2D_CATALOG[0];
    var modal = document.getElementById('l2d-stage-modal');
    if (!modal) {
      modal = document.createElement('dialog');
      modal.id = 'l2d-stage-modal';
      modal.className = 'l2d-modal-backdrop';
      modal.setAttribute('aria-label', '隐藏动态卡面鉴赏台');
      modal.innerHTML =
        '<div class="l2d-modal-card">' +
          '<div class="l2d-modal-head">' +
            '<div>' +
              '<span class="l2d-pill-badge" id="l2d-tag">HIDDEN DYNAMIC</span>' +
              '<h3 id="l2d-title">隐藏动态卡面</h3>' +
            '</div>' +
            '<button type="button" class="l2d-close-btn" id="l2d-close" aria-label="关闭">✕</button>' +
          '</div>' +
          '<div class="l2d-tabs" id="l2d-tabs"></div>' +
          '<div class="l2d-stage-wrap" id="l2d-stage-wrap">' +
            '<img id="l2d-fallback-img" class="l2d-stage-img" alt="">' +
            '<div class="l2d-speech-bubble" id="l2d-speech">点击画面切换台词 ✨</div>' +
            '<span class="l2d-lock-banner" id="l2d-lock-banner"></span>' +
          '</div>' +
          '<div class="l2d-controls">' +
            '<span class="l2d-tip">✨ 点击画面切换台词 · 隐藏动态限定</span>' +
            '<div class="l2d-btn-group">' +
              '<button type="button" class="l2d-ctrl-btn" id="l2d-pin-btn">⭐ 钉上本命 C 位</button>' +
              '<button type="button" class="l2d-ctrl-btn active" id="l2d-replay-cs">🎬 播放觉醒演出</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);

      modal.addEventListener('click', function (e) { if (e.target === modal) closeL2DStage(); });
      modal.addEventListener('cancel', function (e) { e.preventDefault(); closeL2DStage(); });
      modal.querySelector('#l2d-close').addEventListener('click', closeL2DStage);
      modal.querySelector('#l2d-pin-btn').addEventListener('click', function () { pinToPedestal(currentId); });
      modal.querySelector('#l2d-replay-cs').addEventListener('click', function () {
        closeL2DStage();
        playHiddenAwakeningCutscene(L2D_MAP[currentId] || L2D_CATALOG[0]);
      });

      var stageWrap = modal.querySelector('#l2d-stage-wrap');
      stageWrap.addEventListener('click', function () {
        var c = L2D_MAP[currentId] || L2D_CATALOG[0];
        quoteIdx = (quoteIdx + 1) % c.quotes.length;
        var bubble = document.getElementById('l2d-speech');
        if (bubble) {
          bubble.textContent = c.quotes[quoteIdx];
          bubble.classList.remove('pop');
          void bubble.offsetWidth;
          bubble.classList.add('pop');
        }
      });
    }

    renderL2DTabs();
    selectL2DCharacter(cfg.id);
    if (!modal.open) {
      if (modal.showModal) {
        try { modal.showModal(); } catch (e) { modal.setAttribute('open', ''); }
      } else {
        modal.setAttribute('open', '');
      }
    }
    modal.classList.add('open');
  }

  function closeL2DStage() {
    var modal = document.getElementById('l2d-stage-modal');
    if (modal) {
      modal.classList.remove('open');
      try { if (modal.open && modal.close) modal.close(); } catch (e) { modal.removeAttribute('open'); }
    }
  }

  function renderL2DTabs() {
    var tabs = document.getElementById('l2d-tabs');
    if (!tabs) return;
    var unlocked = getUnlocked();
    tabs.innerHTML = L2D_CATALOG.map(function (c) {
      var isU = unlocked.indexOf(c.id) !== -1;
      return '<button type="button" class="l2d-tab-btn' + (c.id === currentId ? ' active' : '') + '" data-id="' + c.id + '">' +
        (isU ? '✨ ' : '🔒 ') + c.baseTitle +
      '</button>';
    }).join('');
    tabs.querySelectorAll('.l2d-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { selectL2DCharacter(btn.dataset.id); });
    });
  }

  function selectL2DCharacter(id) {
    currentId = id;
    var cfg = L2D_MAP[id] || L2D_CATALOG[0];
    var unlocked = getUnlocked().indexOf(id) !== -1;

    var tagEl = document.getElementById('l2d-tag');
    var titleEl = document.getElementById('l2d-title');
    var speechEl = document.getElementById('l2d-speech');
    var lockEl = document.getElementById('l2d-lock-banner');
    var img = document.getElementById('l2d-fallback-img');

    if (tagEl) { tagEl.textContent = cfg.tag; tagEl.style.borderColor = cfg.themeColor; }
    if (titleEl) titleEl.textContent = cfg.title;
    if (speechEl) speechEl.textContent = cfg.quotes[0];
    if (lockEl) {
      lockEl.textContent = unlocked ? '✨ 已通过祈愿觉醒 · 图鉴已永久激活为动态' : '🔍 预览中 · 抽中该卡翻开后图鉴将永久活过来';
      lockEl.classList.toggle('unlocked', unlocked);
    }
    var stageWrap = document.getElementById('l2d-stage-wrap');
    if (stageWrap) stageWrap.setAttribute('data-orient', cfg.id === 'baifa-xizhuang' ? 'landscape' : 'portrait');
    if (img) applyLiveImg(img, cfg);

    document.querySelectorAll('.l2d-tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.id === id);
    });
  }

  /* ========================================================================
     3. 监听懒创建的 #wish-grid 与 #lightbox
     ======================================================================== */
  var wishGridHooked = false;
  var lightboxHooked = false;

  function processWishCards(grid) {
    var cards = grid.querySelectorAll('.pull-card:not([data-l2d-checked])');
    if (!cards.length) return;
    var batchPlayed = false;

    cards.forEach(function (card) {
      card.setAttribute('data-l2d-checked', '1');
      var id = card.getAttribute('data-id');
      if (!id || !L2D_MAP[id]) return;

      var cfg = L2D_MAP[id];
      var gCfg = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.gachaConfig) || {};
      var artObj = (window.ZEZEZE_DATA && Array.isArray(window.ZEZEZE_DATA.artworks))
        ? window.ZEZEZE_DATA.artworks.find(function (a) { return a.id === id; })
        : null;
      var isHighTier = artObj && (artObj.rarity === 'SSR' || artObj.rarity === 'SP');
      var awakenRate = isHighTier
        ? (typeof gCfg.hiddenAwakenRateSSR === 'number' ? gCfg.hiddenAwakenRateSSR : 0.20)
        : (typeof gCfg.hiddenAwakenRateR === 'number' ? gCfg.hiddenAwakenRateR : 0.08);
      var awakenPity = isHighTier
        ? (typeof gCfg.hiddenPitySSR === 'number' ? gCfg.hiddenPitySSR : 5)
        : (typeof gCfg.hiddenPityR === 'number' ? gCfg.hiddenPityR : 15);
      var isFirstTime = getUnlocked().indexOf(id) === -1;
      var hitPity = false;
      if (isFirstTime) {
        try {
          var stRaw = JSON.parse(localStorage.getItem('zezeze_gacha_state_v1') || '{}');
          var dupCount = (stRaw && stRaw.counts && Number(stRaw.counts[id])) || 0;
          if (dupCount >= awakenPity) hitPity = true;
        } catch (e) {}
      }
      if (hitPity || Math.random() < awakenRate) {
        try {
          window.dispatchEvent(new CustomEvent('zezeze:gacha-pull', {
            detail: { pulls: 0, sp: 0, ssr: 0, l2d: 1 }
          }));
        } catch (e) {}
        card.classList.add('l2d-hidden-pull');
        var badge = card.querySelector('.rarity-badge');
        if (badge) {
          badge.textContent = '✦ 动态隐藏';
          badge.className = 'rarity-badge rarity-L2D';
        }
        var frontImg = card.querySelector('.pull-front img');
        if (frontImg) applyLiveImg(frontImg, cfg);

        var triggered = false;
        var flipObs = new MutationObserver(function () {
          if (!triggered && card.classList.contains('flipped')) {
            triggered = true;
            flipObs.disconnect();
            unlockL2D(id);
            upgradeDynamicCardsInDOM();
            if (!batchPlayed) {
              batchPlayed = true;
              setTimeout(function () { playHiddenAwakeningCutscene(cfg); }, 280);
            }
          }
        });
        flipObs.observe(card, { attributes: true, attributeFilter: ['class'] });

        card.addEventListener('click', function (ev) {
          if (card.classList.contains('flipped')) {
            ev.stopImmediatePropagation();
            openL2DStage(id);
          }
        }, true);
      }
    });
  }

  function attachWishGridObserver(grid) {
    if (!grid || wishGridHooked) return;
    wishGridHooked = true;
    processWishCards(grid);
    var obs = new MutationObserver(function () { processWishCards(grid); });
    obs.observe(grid, { childList: true });
  }

  function attachLightboxObserver(lb) {
    if (!lb || lightboxHooked) return;
    lightboxHooked = true;
    function syncBtn() {
      var img = lb.querySelector('#lightbox-img');
      if (!img) return;
      var src = img.getAttribute('src') || '';
      var matched = null;
      L2D_CATALOG.forEach(function (c) {
        if (src.indexOf(c.file) !== -1 || src.indexOf(c.gif) !== -1) matched = c;
      });
      var existing = document.getElementById('lb-l2d-btn');
      if (!matched) {
        if (existing) existing.style.display = 'none';
        return;
      }
      if (!existing) {
        var bar = lb.querySelector('.lb-toolbar') || lb.querySelector('.lb-tools') || lb;
        existing = document.createElement('button');
        existing.type = 'button';
        existing.id = 'lb-l2d-btn';
        existing.className = 'lb-tool-btn l2d-lb-trigger';
        bar.appendChild(existing);
      }
      existing.style.display = 'inline-flex';
      existing.textContent = '✨ 查看动态隐藏款';
      existing.onclick = function (e) {
        e.stopPropagation();
        openL2DStage(matched.id);
      };
    }
    syncBtn();
    var obs = new MutationObserver(syncBtn);
    obs.observe(lb, { attributes: true, subtree: true, attributeFilter: ['src', 'class', 'open'] });
  }

  function watchLazyModals() {
    var existingGrid = document.getElementById('wish-grid');
    if (existingGrid) attachWishGridObserver(existingGrid);
    var existingLb = document.getElementById('lightbox');
    if (existingLb) attachLightboxObserver(existingLb);

    var bodyObs = new MutationObserver(function () {
      if (!wishGridHooked) {
        var g = document.getElementById('wish-grid');
        if (g) attachWishGridObserver(g);
      }
      if (!lightboxHooked) {
        var l = document.getElementById('lightbox');
        if (l) attachLightboxObserver(l);
      }
      if (wishGridHooked && lightboxHooked) bodyObs.disconnect();
    });
    bodyObs.observe(document.body, { childList: true, subtree: true });
  }

  function mountDockEntry() {
    var dock = document.querySelector('.v7-dock');
    if (!dock || document.getElementById('dock-l2d-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'dock-l2d-btn';
    btn.className = 'dock-btn';
    btn.innerHTML = '✨ 动态隐藏';
    btn.title = '打开隐藏动态卡面鉴赏台与觉醒演出';
    btn.addEventListener('click', function () { openL2DStage(currentId); });
    dock.appendChild(btn);
  }

  function boot() {
    watchLazyModals();
    mountDockEntry();
    upgradeDynamicCardsInDOM();
    setTimeout(function () { mountDockEntry(); upgradeDynamicCardsInDOM(); }, 700);
    window.ZEZEZE_L2D = {
      open: openL2DStage,
      playCutscene: function (id) { playHiddenAwakeningCutscene(L2D_MAP[id] || L2D_CATALOG[0]); },
      refresh: upgradeDynamicCardsInDOM,
      catalog: L2D_CATALOG,
      getUnlocked: getUnlocked
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();


/* -------- Module: v10-polish.js -------- */
/* ==========================================================================
   zezeze · 夜航祈愿画廊 v10.0 — 体验增强包 (assets/v10-polish.js)
   --------------------------------------------------------------------------
   1. 导出分享图自动盖章站内二维码 (assets/brand/site-qr.png -> https://zezeze.bbroot.com/)
   2. 首页「🔗 分享我的本命展柜」URL 参数 (?showcase=id1,id2,id3) 一键互访
   3. 全图鉴「按色系找画」主色调圆点筛选条
   4. 移动端「⚡ 省电流畅模式」开关（关闭背景星空粒子与重度动效）
   5. 新访客首次进站 3 步轻引导气泡（不遮挡、可一键关闭、永不重复打扰）
   ========================================================================== */
(function () {
  'use strict';

  var ROOT = (document.body && document.body.dataset && document.body.dataset.root) || '';
  var SITE_URL = (window.ZEZEZE_GET_ORIGIN ? window.ZEZEZE_GET_ORIGIN() : 'https://zezeze.bbroot.com') + '/';
  var ECO_KEY = 'zezeze_v10_eco_mode';
  var ONBOARD_KEY = 'zezeze_v10_onboarded';
  var SHOWCASE_KEY = 'zezeze_showcase_v1';

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'l2d-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 20);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 300);
    }, 3000);
  }

  /* ========================================================================
     1. 预加载官方二维码，并在导出战报图 / 每日一签 PNG 时自动叠加右下角扫码区
     ======================================================================== */
  var qrImg = new Image();
  qrImg.src = ROOT + 'assets/brand/site-qr.png';

  function patchCanvasExportWithQR() {
    var origToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function (type, quality) {
      // Only stamp large share export canvases (wish report >= 900w, daily fortune >= 700w, wallpaper >= 1000w)
      // Exclude small thumbnails or live rendering canvases (like #l2d-canvas / #cosmos-canvas)
      var isExport = !this.id && this.width >= 720 && this.height >= 500 && qrImg.complete && qrImg.naturalWidth > 0;
      if (isExport && !this.dataset.qrStamped) {
        try {
          var ctx = this.getContext('2d');
          if (ctx) {
            var qSize = Math.round(Math.min(this.width, this.height) * 0.115);
            qSize = Math.max(82, Math.min(132, qSize));
            var pad = 10;
            var boxW = qSize + pad * 2;
            var boxH = qSize + pad * 2 + 18;
            var x = this.width - boxW - 22;
            var y = this.height - boxH - 22;

            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, boxW, boxH, 12);
            else ctx.rect(x, y, boxW, boxH);
            ctx.fill();

            ctx.drawImage(qrImg, x + pad, y + pad, qSize, qSize);
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com', x + boxW / 2, y + boxH - 7);
            ctx.restore();
            this.dataset.qrStamped = '1';
          }
        } catch (e) {}
      }
      return origToDataURL.apply(this, arguments);
    };
  }

  /* ========================================================================
     2. 首页本命展柜 URL 分享 (?showcase=id1,id2,id3)
     ======================================================================== */
  function initShowcaseShare() {
    // A. Read incoming ?showcase= parameter BEFORE or AFTER gacha.js renders
    try {
      var params = new URLSearchParams(window.location.search);
      var shared = params.get('showcase');
      if (shared && document.getElementById('pedestal-grid')) {
        var ids = shared.split(',').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 3);
        var validIds = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.artworks)
          ? window.ZEZEZE_DATA.artworks.map(function (a) { return a.id; })
          : [];
        ids = ids.filter(function (id) { return validIds.indexOf(id) !== -1; });
        if (ids.length === 3) {
          var backup = localStorage.getItem(SHOWCASE_KEY);
          if (backup && !sessionStorage.getItem('zezeze_showcase_backup')) {
            sessionStorage.setItem('zezeze_showcase_backup', backup);
          }
          localStorage.setItem(SHOWCASE_KEY, JSON.stringify(ids));
          var bar = document.createElement('div');
          bar.className = 'v10-shared-banner';
          bar.innerHTML =
            '<span>✦ 正在参观好友分享的本命三卡展柜</span>' +
            '<button type="button" id="v10-restore-showcase">恢复我的展柜</button>';
          var sec = document.getElementById('pedestal-grid').parentElement;
          sec.insertBefore(bar, sec.firstChild);
          bar.querySelector('#v10-restore-showcase').addEventListener('click', function () {
            var old = sessionStorage.getItem('zezeze_showcase_backup');
            if (old) localStorage.setItem(SHOWCASE_KEY, old);
            else localStorage.removeItem(SHOWCASE_KEY);
            sessionStorage.removeItem('zezeze_showcase_backup');
            var url = new URL(window.location.href);
            url.searchParams.delete('showcase');
            window.location.href = url.toString();
          });
        }
      }
    } catch (e) {}

    // B. Mount "🔗 分享我的本命展柜" button into #pedestal-wallpaper-bar
    function mountShareBtn() {
      var wpBar = document.getElementById('pedestal-wallpaper-bar');
      if (!wpBar || document.getElementById('btn-share-showcase')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btn-share-showcase';
      btn.className = 'pill-btn';
      btn.textContent = '🔗 分享展柜链接';
      btn.addEventListener('click', function () {
        var ids = ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua'];
        try {
          var saved = JSON.parse(localStorage.getItem(SHOWCASE_KEY) || 'null');
          if (Array.isArray(saved) && saved.length === 3) ids = saved;
        } catch (e) {}
        var shareUrl = SITE_URL + '?showcase=' + encodeURIComponent(ids.join(','));
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(function () {
            toast('🔗 已复制本命展柜分享链接！发给朋友即可直接参观');
          }).catch(function () {
            window.prompt('复制你的本命展柜分享链接：', shareUrl);
          });
        } else {
          window.prompt('复制你的本命展柜分享链接：', shareUrl);
        }
      });
      wpBar.appendChild(btn);
    }
    mountShareBtn();
    setTimeout(mountShareBtn, 600);
  }

  /* ========================================================================
     3. 全图鉴「按色系找画」主色调圆点筛选条
     ======================================================================== */
  var COLOR_MAP = {
    // 绯红 / 红黑
    'hongsan': 'red', 'dongfang-qunxiang': 'red', 'xinnian-heka': 'red', 'hefu-chuidi': 'red',
    'honghei': 'red', 'wutai-qishou': 'red', 'baifa-xizhuang': 'red',
    // 青蓝 / 紫蓝
    'zilan-pintie': 'blue', 'haibian-baiqun': 'blue', 'yuhou-xiaoxiang': 'blue', 'guanghuan-haibao': 'blue',
    'xiangsu-monv': 'blue', 'xiaoyuan-xiangji': 'blue', 'youhua-haibian': 'blue', 'shengri-wutai': 'blue',
    // 粉樱 / 治愈浅色
    'yinghua': 'pink', 'yinghua-ban': 'pink', 'fenfa-texie': 'pink', 'xiaoyan': 'pink',
    'hanbao': 'pink', 'baifa-biaoqing': 'pink', 'ai-juankuan-manhua': 'pink',
    // 暖橘 / 金黄 / 午后
    'zhonghua-shenhua': 'warm', 'senlin-lu': 'warm', 'jiuba-qunxiang': 'warm', 'maojin-chengfa': 'warm',
    'huanghun': 'warm', 'qiuri-changyi': 'warm', 'manwu-hou': 'warm', 'jufa-shuangmawei': 'warm', 'shouhui-shuishou': 'warm',
    // 暗夜 / 水墨 / 黑白极简
    'yao-long': 'ink', 'gufeng': 'ink', 'maojin-heifa': 'ink', 'jietou-tuya': 'ink'
  };

  function initGalleryColorFilter() {
    var dexGrid = document.querySelector('.dex-grid');
    if (!dexGrid || document.getElementById('v10-color-bar')) return;

    var swatches = [
      { id: 'all',  label: '全部色系', color: 'conic-gradient(#f43f5e,#facc15,#38bdf8,#f472b6,#1e293b)' },
      { id: 'red',  label: '绯红',     color: '#f43f5e' },
      { id: 'blue', label: '青蓝',     color: '#38bdf8' },
      { id: 'pink', label: '粉樱',     color: '#f472b6' },
      { id: 'warm', label: '暖橘',     color: '#f59e0b' },
      { id: 'ink',  label: '水墨暗调', color: '#334155' }
    ];

    var bar = document.createElement('div');
    bar.id = 'v10-color-bar';
    bar.className = 'v10-color-bar';
    bar.innerHTML =
      '<span class="v10-color-title">🎨 按色系找画：</span>' +
      swatches.map(function (s, idx) {
        return '<button type="button" class="v10-swatch-btn' + (idx === 0 ? ' active' : '') + '" data-color="' + s.id + '">' +
          '<i style="background:' + s.color + '"></i>' + s.label +
        '</button>';
      }).join('');

    dexGrid.parentElement.insertBefore(bar, dexGrid);

    bar.querySelectorAll('.v10-swatch-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        bar.querySelectorAll('.v10-swatch-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var pick = btn.dataset.color;
        dexGrid.querySelectorAll('.dex-card-wrap').forEach(function (card) {
          var id = card.getAttribute('data-id');
          var match = pick === 'all' || COLOR_MAP[id] === pick;
          card.classList.toggle('v10-color-hidden', !match);
        });
      });
    });
  }

  /* ========================================================================
     4. 移动端「⚡ 省电流畅模式」开关
     ======================================================================== */
  function applyEcoMode(on, notify) {
    document.documentElement.dataset.ecoMode = on ? '1' : '0';
    try { localStorage.setItem(ECO_KEY, on ? '1' : '0'); } catch (e) {}
    var btn = document.getElementById('dock-eco-btn');
    if (btn) {
      btn.classList.toggle('active', on);
      btn.textContent = on ? '⚡ 省电：开' : '⚡ 省电';
    }
    if (notify) toast(on ? '⚡ 已开启省电流畅模式（关闭背景星空粒子动效）' : '✨ 已恢复完整星轨特效');
  }

  function mountEcoButton() {
    var dock = document.querySelector('.v7-dock');
    if (!dock || document.getElementById('dock-eco-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'dock-eco-btn';
    btn.className = 'dock-btn';
    btn.title = '低功耗设备可关闭背景星空动画以提升流畅度';
    btn.addEventListener('click', function () {
      var next = document.documentElement.dataset.ecoMode !== '1';
      applyEcoMode(next, true);
    });
    dock.appendChild(btn);
    var saved = false;
    try { saved = localStorage.getItem(ECO_KEY) === '1'; } catch (e) {}
    applyEcoMode(saved, false);
  }

  /* ========================================================================
     5. 首次进站 3 步轻引导气泡（仅展示一次，绝不遮挡操作）
     ======================================================================== */
  function initFirstVisitGuide() {
    try {
      if (localStorage.getItem(ONBOARD_KEY) === '1') return;
    } catch (e) { return; }
    if (!document.getElementById('banner-tabs')) return; // Only on homepage

    var tip = document.createElement('div');
    tip.className = 'v10-onboard-pill';
    tip.innerHTML =
      '<div class="v10-ob-head"><strong>✦ 欢迎来到夜航祈愿画廊</strong><button type="button" id="v10-ob-close" aria-label="关闭引导">知道了 ×</button></div>' +
      '<div class="v10-ob-steps">① 点十连抽卡（概率触发隐藏动态觉醒） · ② 点开画作可一键以画换肤 · ③ 去「随笔」测 2026 AI 玩家成分</div>';
    document.body.appendChild(tip);
    setTimeout(function () { tip.classList.add('show'); }, 800);

    tip.querySelector('#v10-ob-close').addEventListener('click', function () {
      try { localStorage.setItem(ONBOARD_KEY, '1'); } catch (e) {}
      tip.classList.remove('show');
      setTimeout(function () { tip.remove(); }, 280);
    });
  }

  function boot() {
    patchCanvasExportWithQR();
    initShowcaseShare();
    initGalleryColorFilter();
    mountEcoButton();
    initFirstVisitGuide();
    setTimeout(function () {
      mountEcoButton();
      initGalleryColorFilter();
    }, 700);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* V27.0 数字画框 Lo-Fi 轻雨白噪音 + 25分钟番茄钟 & #open=frame 深链 */
  (function () {
    var rainCtx = null, rainNode = null, rainGain = null, rainOn = false, pomoTimer = null, pomoSec = 1500;
    function toggleRain(btn) {
      try {
        if (!rainOn) {
          rainCtx = rainCtx || new (window.AudioContext || window.webkitAudioContext)();
          var buf = rainCtx.createBuffer(1, rainCtx.sampleRate * 2, rainCtx.sampleRate);
          var data = buf.getChannelData(0);
          var b0 = 0, b1 = 0, b2 = 0;
          for (var i = 0; i < data.length; i++) {
            var w = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.950 * b2 + w * 0.048;
            data[i] = (b0 + b1 + b2 + w * 0.018) * 0.22;
          }
          rainNode = rainCtx.createBufferSource(); rainNode.buffer = buf; rainNode.loop = true;
          rainGain = rainCtx.createGain(); rainGain.gain.value = 0.25;
          rainNode.connect(rainGain); rainGain.connect(rainCtx.destination);
          rainNode.start(); rainOn = true;
          if (btn) btn.textContent = '🌧️ 轻雨白噪音：开';
        } else {
          if (rainNode) { try { rainNode.stop(); } catch (e) {} rainNode = null; }
          rainOn = false;
          if (btn) btn.textContent = '🌧️ 轻雨白噪音：关';
        }
      } catch (e) {}
    }
    function mountFrameLofi() {
      var ov = document.querySelector('.v7-frame-overlay, #v7-frame-overlay, .frame-bar');
      if (!ov || document.getElementById('v27-lofi-rain')) return;
      var wrap = document.createElement('div');
      wrap.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:99999;display:flex;gap:8px;flex-wrap:wrap;';
      wrap.innerHTML = '<button type="button" id="v27-lofi-rain" style="padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(15,23,42,.82);color:#e2e8f0;font-size:12px;cursor:pointer">🌧️ 轻雨白噪音：关</button><button type="button" id="v27-lofi-pomo" style="padding:6px 12px;border-radius:999px;border:1px solid rgba(251,191,36,.42);background:rgba(15,23,42,.82);color:#fde68a;font-size:12px;cursor:pointer">🍅 专注 25:00</button>';
      ov.appendChild(wrap);
      var rb = document.getElementById('v27-lofi-rain');
      var pb = document.getElementById('v27-lofi-pomo');
      rb.addEventListener('click', function () { toggleRain(rb); });
      pb.addEventListener('click', function () {
        if (pomoTimer) { clearInterval(pomoTimer); pomoTimer = null; pb.textContent = '🍅 专注 ' + String(Math.floor(pomoSec/60)).padStart(2,'0') + ':' + String(pomoSec%60).padStart(2,'0'); return; }
        pomoTimer = setInterval(function () {
          pomoSec = Math.max(0, pomoSec - 1);
          pb.textContent = pomoSec === 0 ? '🎉 专注完成！' : ('🍅 ' + String(Math.floor(pomoSec/60)).padStart(2,'0') + ':' + String(pomoSec%60).padStart(2,'0'));
          if (pomoSec === 0) { clearInterval(pomoTimer); pomoTimer = null; pomoSec = 1500; }
        }, 1000);
      });
    }
    setInterval(mountFrameLofi, 1200);
    if (String(location.hash || '').indexOf('open=frame') !== -1) {
      setTimeout(function () {
        var btn = document.querySelector('[data-dock="frame"], #v7-open-frame');
        if (btn) btn.click();
      }, 700);
    }
  })();

})();
