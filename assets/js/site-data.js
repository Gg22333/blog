/* ==========================================================================
   zezeze · 夜航祈愿画廊 V30.86 星轨典藏版 — 数据与配置中心 (assets/js/site-data.js)
   --------------------------------------------------------------------------
   二次开发说明：
   - 新增/修改画作、调整稀有度 (SP/SSR/SR/R)、切换或新增卡池、修改保底与概率、
     修改默认本命展柜或阅读成就，只需修改本文件，无需改动引擎代码！
   ========================================================================== */

window.ZEZEZE_VERSION = '30.86';
window.ZEZEZE_DATA = {
  /* ---- 站点全局自定义配置（可在 admin.html 可视化编辑并一键导出）---- */
  siteConfig: {
    siteTitle: 'zezeze · 夜航祈愿画廊',
    noticeText: '',
    defaultTheme: 'dark',
    giscus: {
      enabled: false,
      repo: '',
      repoId: '',
      category: 'Announcements',
      categoryId: ''
    },
    aiOverrides: {},
    /* 联名客串卡槽位（填内容即自动在「材质 & 年鉴」展示，留空隐藏）
       示例：{ name: '画师名', workTitle: '联名作品', url: 'https://...', note: '一句话互评' } */
    guestCollaborators: [],
    /* 特邀赞助 / 致谢铭牌槽位（留空隐藏）
       示例：{ name: '昵称', tag: '星轨燃料' } */
    supporters: [],
    honorableModels: [
      { id: 'minimax', name: 'MiniMax', badge: '3T 国产新王', model: 'MiniMax M4 · H3 / Speech 2.8', note: '3T 级国产旗舰 + MFlashKV 极致省显存，语音与视频多模态同样能打，差一张常驻立绘就能进主池。' },
      { id: 'meta', name: 'Meta AI', badge: '开源老牌大厂', model: 'Muse Spark Open · Ember 1.1 · Llama 4', note: '从 Llama 4 到新一代 Muse 家族，依然是全球本地部署与企业微调的开源基石。' },
      { id: 'mistral', name: 'Mistral AI', badge: '欧洲开源之光', model: 'Mistral 5 Flash/Nano · Large 4', note: '欧洲主权开源代表，NemoChonks 系列以小搏大，代码与前端评测频频越级单杀。' },
      { id: 'hunyuan', name: '腾讯混元', badge: '3D 赛道真神', model: 'Hy4 · HY3D 3.6 (8K PBR)', note: '文本百万窗稳步追赶，但真正封神的是混元 3D 3.6——做白模与 8K 贴图几乎是独立霸主。' },
      { id: 'stepfun', name: '阶跃星辰', badge: '多模态 / 车端黑马', model: 'Step 5 · StepAudio 3', note: '高智能低 Token 消耗的效率优等生，实时语音与智能座舱端侧生态存在感极强。' },
      { id: 'ernie', name: '百度文心', badge: '中文搜索长窗', model: 'ERNIE 5.5 Flash · ERNIE 5.1', note: '老牌国产选手，百万上下文与中文检索增强稳扎稳打，主打高性价比走量。' },
      { id: 'kling', name: '快手可灵', badge: '视频独立大魔王', model: 'Kling 4.5 Preview', note: '专精视频生成不卷通用文本，45 秒直出与 480p 样片先验模式让影视创作者直呼真香。' }
    ]
  },

  /* ---- 抽卡概率与保底配置 ---- */
  gachaConfig: {
    pityMax: 10,          // 多少抽触发必出 SP/SSR 保底（GPT 加护可缩至 8 抽）
    spRate: 0.025,        // SP 彩蛋炫彩卡基础概率 (2.5%)
    ssrRate: 0.085,       // SSR 鎏金卡基础概率 (8.5%)
    srRate: 0.28,         // SR 紫晶卡基础概率 (28.0%)；剩余 R 常规卡 61.0%
    upBoost: 0.65,        // 在 UP 池中命中当期 UP 列表的概率 (65%)
    pitySpShare: 0.25,    // 保底触发时命中 SP 的占比 (25%，其余 75% 为 SSR)
    initialTickets: 15,   // 新访客初始赠送星轨祈愿券
    hiddenLive2dIds: ['xiangsu-monv', 'baifa-xizhuang', 'shouhui-shuishou'],
    hiddenAwakenRateSSR: 0.20,  // 抽中对应 SSR 卡时触发隐藏动态异画的概率（20%）
    hiddenAwakenRateR: 0.08,    // 抽中对应 R 级伪装卡时触发隐藏动态异画的概率（8%）
    hiddenPitySSR: 5,           // 同一 SSR 隐藏对应卡累计抽满 5 张必觉醒动态
    hiddenPityR: 15,            // 同一 R 级隐藏对应卡累计抽满 15 张必觉醒动态
    enableSound: true     // Web Audio 合成星轨音效开关
  },

  /* ---- 多卡池配置（首页顶部可实时切换，二次开发可直接增删）---- */
  banners: [
    {
      id: 'new-chapter',
      tab: '新章 UP',
      badge: '✦ 新章限定卡池 · 织物与像素',
      title: '织进毛巾的画，\n抽一张<span class="prism">炫彩 SP</span>。',
      sub: '星穹画廊精选画作持续收录中！本池聚焦毛巾织物、像素魔女、AI 圈五格漫画与极简海报等高人气题材概率 UP——划开星轨封条，点亮你的收藏图鉴。',
      featuredIds: ['ai-juankuan-manhua', 'maojin-heifa', 'xiangsu-monv', 'guanghuan-haibao', 'zilan-pintie', 'yuhou-xiaoxiang'],
      upIds: [
        'ai-juankuan-manhua', 'maojin-heifa', 'maojin-chengfa', 'zilan-pintie',
        'xiangsu-monv', 'guanghuan-haibao', 'xiaoyuan-xiangji', 'baifa-biaoqing',
        'fenfa-texie', 'jufa-shuangmawei', 'baifa-xizhuang', 'shouhui-shuishou',
        'shengri-wutai', 'hanbao'
      ]
    },
    {
      id: 'standard',
      tab: '常驻全图鉴',
      badge: '✦ 常驻星轨卡池 · FULL ARCHIVE 35',
      title: '画一些画，\n抽一张<span class="gold">金光</span>。',
      sub: 'zezeze 的个人画廊与随笔站。馆藏 ComfyUI 精选作品全部装进常驻星轨池——支持划封拆包、3D 全息倾角反光与一键生成十连欧气战报图。',
      featuredIds: ['yao-long', 'zhonghua-shenhua', 'haibian-baiqun', 'hongsan', 'yuhou-xiaoxiang', 'yinghua'],
      upIds: null
    },
    {
      id: 'craft',
      tab: '异质特展',
      spRate: 0.055,
      pitySpShare: 0.40,
      badge: '✦ 材质与叙事特展 · EXPERIMENTAL',
      title: '毛巾、像素与漫画，\n收藏<span class="prism">异质灵感</span>。',
      sub: '聚焦最有趣的实验风格：纯棉毛圈印染、复古像素魔法、紫蓝拼贴海报与 AI 圈「捐款通道」五格番外漫画，SP 彩蛋卡出货大幅提升。',
      featuredIds: ['maojin-heifa', 'maojin-chengfa', 'ai-juankuan-manhua', 'xiangsu-monv', 'zilan-pintie', 'guanghuan-haibao'],
      upIds: ['ai-juankuan-manhua', 'maojin-heifa', 'maojin-chengfa', 'zilan-pintie', 'xiangsu-monv', 'guanghuan-haibao', 'baifa-biaoqing', 'shouhui-shuishou']
    }
  ],

  /* ---- 兼容旧引用：默认首页 UP 轮播 ---- */
  featuredBannerIds: [
    'ai-juankuan-manhua',
    'maojin-heifa',
    'xiangsu-monv',
    'yao-long',
    'zhonghua-shenhua',
    'haibian-baiqun'
  ],

  /* ---- 默认「本命三卡展柜」初始展示（访客可在图鉴/灯箱里随时替换）---- */
  defaultShowcaseIds: ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua'],

  /* ---- 全站 精选画作图鉴数据（自动驱动首页抽卡、扇形手牌、本命展柜与作品集图鉴）---- */
  artworks: [
    /* ==== SP · 彩蛋炫彩闪卡 (4张) ==== */
    {
      id: 'ai-juankuan-manhua', behindNote: "画完《AI 圈》那篇长文后意犹未尽的番外五格：把几家大模型“开源与商业化”的日常拉扯塞进了同一张条漫里，算全站最硬核的彩蛋。", no: '35', title: '捐款通道', rarity: 'SP', category: 'craft', styleTag: 'AI圈五格漫画',
      file: 'ai-juankuan-manhua.webp', w: 1024, h: 1024,
      desc: '五格信息量爆表的赛博名场面：GPT 龙娘和 DeepSeek 鲸鱼少女在线围观，Claude 大小姐在「Account disabled」红框前一脸无辜地收下 20 美元。',
      note: '2026 AI 圈含金量最高的地狱笑话。分镜节奏堪比四格漫老手，连右下角探头的 Q 版达里奥都在精准补刀——建议配合封号申诉邮件一起品鉴，血压与笑点齐飞。'
    },
    {
      id: 'maojin-heifa', behindNote: "这张原本只是测雨夜湿发高光与轮廓反光的小样，试到第 14 版时突然有了“刚好躲进檐下避雨”的呼吸感，就直接定成了夜航画廊的头牌。", no: '33', title: '毛巾·黑发', rarity: 'SP', category: 'craft', styleTag: '纯棉毛圈织物',
      file: 'maojin-heifa.webp', w: 831, h: 1248,
      desc: '把清冷黑发少女直接印染进米色纯棉毛巾的纤维里，每一根微卷的毛圈、褶皱阴影和领口线条都咬合得像真能摸到厚度。',
      note: '材质整活里的降维打击。正常人画纸片人都在卷光影透视，这张偏要把她织进浴巾——放大镜看纤维细节极度解压，唯一问题是：真做成周边，谁舍得拿来擦脸？'
    },
    {
      id: 'maojin-chengfa', behindNote: "和黑发雨夜那张是一对双生构图：特意把色温往暖橙与蒸汽白拉满，让白昼美术馆模式下看这张时像刚晒过太阳的棉毛巾。", no: '34', title: '毛巾·橙发', rarity: 'SP', category: 'craft', styleTag: '印染绒面毛巾',
      file: 'maojin-chengfa.webp', w: 831, h: 1248,
      desc: '带完整锁边走线的整块印染绒面挂毯，自然日光斜斜打在垂坠的布面上，橙发少年的明朗感与织物颗粒居然毫不违和。',
      note: '毛巾宇宙的二号实验品，比黑发那张更有「晒在阳台被风吹过」的实拍错觉。光影把布料褶皱的起伏压得很稳，发出去很容易让人怀疑你是不是偷偷开了淘宝定制店。'
    },
    {
      id: 'zilan-pintie', no: '31', title: '紫蓝拼贴', rarity: 'SP', category: 'craft', styleTag: '拼贴视觉海报',
      file: 'zilan-pintie.webp', w: 1152, h: 864,
      desc: '十四格错落的情绪切片将中央少女层层围住，整体浸泡在紫蓝冷调与做旧胶片噪点里，像某部小众独立动画的剧场版主视觉。',
      note: '构成感拉满的炫技之作。多格视线的引导非常克制，没有拼贴画常见的杂乱感，反倒透着一股「看完会陷入三分钟赛博贤者时间」的文艺气质。'
    },

    /* ==== SSR · 鎏金限定卡 (7张) ==== */
    {
      id: 'yao-long', behindNote: "这张龙鳞与霓虹青光的对比调了很久，最初光效太抢主体，后来压暗了背景雾气，反而把“夜航巡游”的压迫感和神性同时留住了。", no: '05', title: '崖上与龙', rarity: 'SSR', category: 'myth', styleTag: '史诗光影',
      file: 'yao-long.webp', w: 1047, h: 1400,
      desc: '孤身提灯立于断崖边缘，翻涌的铅灰雷云深处，一头庞然巨龙正顺着光柱盘旋俯视，冷暖明暗在崖石与龙翼之间拉开巨大的空间尺度。',
      note: '教科书级别的「小人物对大场面」构图，魂系 Boss 战开场 CG 既视感拉满。光影纵深撑得极稳，让人忍不住想替主角问一句：兄弟，你手里那盏灯能加多少韧性？'
    },
    {
      id: 'zhonghua-shenhua', no: '06', title: '中华神话', rarity: 'SSR', category: 'myth', styleTag: '东方神性',
      file: 'zhonghua-shenhua.webp', w: 1024, h: 1024,
      desc: '硕大的金轮满月悬于夜幕正中，神女衣袂翻飞，游龙绕月穿梭，金色辉光与墨蓝夜色把东方神性的庄严感推到顶点。',
      note: '构图对称得像古籍插画的豪华典藏封面，华丽但不俗气。气场强到一打开就自带民乐唢呐 BGM，属于放进任何卡池都能稳稳镇场子的门面级选手。'
    },
    {
      id: 'haibian-baiqun', no: '04', title: '海边的白裙', rarity: 'SSR', category: 'scenery', styleTag: '逆光夏日',
      file: 'haibian-baiqun.webp', w: 1047, h: 1400,
      desc: '盛夏傍晚的海风吹起白色连衣裙摆，夕阳从背后勾出细碎的金边发丝，海面碎光一路铺到脚踝。',
      note: '纯度极高的夏日白月光配方。逆光边缘光处理得很克制，没有过曝成一片白，反倒把海风的湿度和青春期那种说不清的惆怅全留在了画面里。'
    },
    {
      id: 'hongsan', no: '03', title: '红伞', rarity: 'SSR', category: 'myth', styleTag: '高反差红白',
      file: 'hongsan.webp', w: 1057, h: 1400,
      desc: '银白长发、一抹正红唇色，油纸伞与绯红长裙在极简暗调里撞出凌厉的视觉焦点，清冷与妖冶各占一半。',
      note: '红白黑经典三色从来不会出错，但这张把饱和度压得恰到好处——既没有廉价塑料红的刺眼，又自带「这角色在番剧里绝对是最终幕后黑手」的高级压迫感。'
    },
    {
      id: 'yuhou-xiaoxiang', no: '21', title: '雨后小巷', rarity: 'SSR', category: 'scenery', styleTag: '倒影氛围',
      file: 'yuhou-xiaoxiang.webp', w: 832, h: 1216,
      desc: '阵雨刚歇的窄巷还留着微凉水汽，少女独自走远，脚下深浅不一的积水把天空、屋檐与背影完整拓印成上下对称的镜像世界。',
      note: '全站氛围感含金量极高的一张。镜头语言非常老道，不靠炫技特效，光靠地面那一汪水倒影就讲完了一整段「新海诚式放学独白」，越安静越耐看。'
    },
    {
      id: 'xiangsu-monv', behindNote: "像素风其实最怕“太整齐”，这里刻意保留了轻微抖动帧和扫帚尾焰的 20 帧节奏，压缩成轻量化动图后依然能看出星屑闪烁。", no: '25', title: '像素魔女', rarity: 'SSR', category: 'craft', styleTag: '复古像素风',
      file: 'xiangsu-monv.webp', w: 831, h: 1216,
      desc: '金发魔女左手托起幽蓝魔焰、右手紧握炽橙炎剑，蓬松的荷叶裙摆与飞散的像素粒子在黑底上炸开复古 16-bit 的华丽弹幕感。',
      note: '冰火双修的像素风小霸王，点阵颗粒感保留得非常地道，完全没有「高糊假像素」的敷衍味。看到她的瞬间，脑海里已经自动响起 8-bit 芯片音乐的 Boss 战前奏了。'
    },
    {
      id: 'guanghuan-haibao', no: '24', title: '青蓝光环', rarity: 'SSR', category: 'craft', styleTag: '极简日系海报',
      file: 'guanghuan-haibao.webp', w: 831, h: 1216,
      desc: '大片澄澈青蓝底色中只浮现一道纯净白色剪影与光环，配上一句轻描淡写的日文「きっといつか、また会えるから。」',
      note: '少即是多的教科书。全站都在拼命堆细节的时候，这张反手交出一份极简留白海报——看着像什么都没画，实则排版、字距和情绪后劲全是狠活，刀人于无形。'
    },

    /* ==== SR · 紫晶精选卡 (12张) ==== */
    {
      id: 'dongfang-qunxiang', no: '01', title: '东方群像', rarity: 'SR', category: 'group', styleTag: '热闹群像',
      file: 'dongfang-qunxiang.webp', w: 832, h: 1248,
      desc: '满屏红白巫女服与蝴蝶结的热闹大合照，几位角色挤在镜头前各摆各的姿势，衣褶、发饰和神态密密麻麻塞满整个取景框。',
      note: '画师的显存和耐心双重受难记。多人同框最怕画面崩坏或者脸盲，但这张居然把热闹的社团祭典氛围稳稳接住了——放大找细节能当半个「大家来找茬」玩。'
    },
    {
      id: 'senlin-lu', no: '09', title: '森林与鹿', rarity: 'SR', category: 'myth', styleTag: '林间童话',
      file: 'senlin-lu.webp', w: 1024, h: 1024,
      desc: '橙发精灵少女侧身骑在林间牡鹿背上，穿过层叠古木与倾泻而下的丁达尔光束，空气里像漂浮着细碎花粉。',
      note: '童话绘本浓度超标的一张。绿意和暖橙发色的互补非常讨喜，光束打得温柔不抢戏，看着就让人想立刻请假去深山老林里当两天无所事事的德鲁伊。'
    },
    {
      id: 'yinghua', no: '12', title: '樱花', rarity: 'SR', category: 'portrait', styleTag: '春日逆光',
      file: 'yinghua.webp', w: 1400, h: 1050,
      desc: '盛开的樱花枝桠铺满视野上方，水手服少女站在漫天花瓣雨里回眸，春日午后的逆光把发丝和衣领柔化出一层暖白光晕。',
      note: '虽然「樱花 + 水手服 + 逆光」是二次元三大经典套路，但人家能火三十年不是没道理的。这张的空气透视和粉白层次控制得很干净，妥妥的常驻卡池保底尊严。'
    },
    {
      id: 'jiuba-qunxiang', no: '11', title: '酒吧群像', rarity: 'SR', category: 'group', styleTag: '暖调夜景',
      file: 'jiuba-qunxiang.webp', w: 1400, h: 1050,
      desc: '深夜昏黄的吊灯下，几位少女围坐在木质吧台旁举杯闲聊，玻璃杯折射出的琥珀色光斑让整个空间透出懒散的微醺气息。',
      note: '打工人周五晚上十点半的终极精神代餐。暖色调压得很舒服，没有廉价夜店霓虹的浮躁，反而有种「聊到凌晨两点也不用赶末班车」的松弛电影感。'
    },
    {
      id: 'gufeng', no: '18', title: '古风', rarity: 'SR', category: 'myth', styleTag: '水墨侠客',
      file: 'gufeng.webp', w: 832, h: 1248,
      desc: '一袭素白长袍佩剑而立，背后是泼墨晕染开来的远山留白，几缕飞白笔触衬出冷冽孤高的江湖气。',
      note: '把克制写进骨子里的东方审美。没有满屏金龙和五毛特效，靠大面积留白和衣袂线条就把「十步杀一人」的侠气撑起来了，属于越简约越显贵的典范。'
    },
    {
      id: 'wutai-qishou', no: '16', title: '舞台旗手', rarity: 'SR', category: 'stage', styleTag: '赛博舞台',
      file: 'wutai-qishou.webp', w: 1024, h: 1024,
      desc: '黑黄高饱和机能涂装的猫耳少女扛旗登场，身后一面猎猎作响的鲜红大旗拉出极强的对角线张力，赛博街头与热血舞台无缝混搭。',
      note: '黑黄警戒色配大红旗，视觉冲击力直接拉满到 120%。帅气度远大于可爱度，自带「下一秒就要带队冲锋或者开全服电音派对」的狂野气场。'
    },
    {
      id: 'xinnian-heka', no: '13', title: '新年贺卡', rarity: 'SR', category: 'stage', styleTag: '节庆贺图',
      file: 'xinnian-heka.webp?v=30.28', w: 832, h: 1248,
      desc: '粉发少女身着精致改良旗袍，周身点缀传统纹样与喜庆灯彩，把红金节庆氛围和轻盈少女感揉得恰到好处。',
      note: '春节期间发家族群都不会被长辈挑刺的体面贺图。纹样繁复但不糊，配色喜庆但不土气，属于每年除夕拿出来拜年都能稳赚一波红包的实用派 SR。'
    },
    {
      id: 'hefu-chuidi', no: '07', title: '和服持伞', rarity: 'SR', category: 'myth', styleTag: '暗底绯红',
      file: 'hefu-chuidi.webp', w: 832, h: 1248,
      desc: '银白长发与蓬松狐耳在深邃暗底中格外醒目，华丽绯红和服配上油纸伞，举手投足透着百鬼夜行般的神秘优雅。',
      note: '狐耳 + 银发 + 绯红和服，精准踩中东方幻想系观众的全部审美开关。暗背景把高光和花纹衬得像浮雕一样立体，神秘感拿捏得死死的。'
    },
    {
      id: 'xiaoyuan-xiangji', no: '28', title: '校园与相机', rarity: 'SR', category: 'group', styleTag: '青春日常',
      file: 'xiaoyuan-xiangji.webp', w: 831, h: 1216,
      desc: '高耸的盛夏积雨云铺满蓝天，放学路上的三人组拎着单反相机并肩同行，阳光在制服褶皱与镜头玻璃上跳出清脆的高光。',
      note: '轻音少女式放学日常的完美复刻。连单反镜头和背带的物理结构都经得起细看，画面透着一股「明明还没毕业就已经开始怀念这个夏天」的青春滤镜。'
    },
    {
      id: 'baifa-biaoqing', no: '30', title: '白发表情集', rarity: 'SR', category: 'portrait', styleTag: '七格差分',
      file: 'baifa-biaoqing.webp', w: 1152, h: 864,
      desc: '一张浓缩七种性格切面的角色表情差分表：从叉腰傲娇、鼓腮不满、被捏脸委屈到害羞炸毛，情绪转换丝滑得像能直接配音。',
      note: '全站实用价值最高的表情包原料库。七张脸居然保持了极高的一致性没有「每格换一个人」，每一格截下来都能在群聊里精准回怼朋友，性价比拉满。'
    },
    {
      id: 'fenfa-texie', no: '32', title: '粉发眼眸', rarity: 'SR', category: 'portrait', styleTag: '超近景特写',
      file: 'fenfa-texie.webp', w: 1152, h: 864,
      desc: '极具侵略性的超近景大特写，整个画幅几乎被粉紫渐变瞳孔与细腻睫毛占据，高光在眼底折射出通透的糖果光泽。',
      note: '敢把镜头怼这么近，本身就是对画工和配色的绝对自信。粉紫过渡柔和得像刚挖开的一勺草莓慕斯，盯超过三秒容易产生「她在看我」的甜蜜错觉。'
    },
    {
      id: 'youhua-haibian', no: '14', title: '油画海边', rarity: 'SR', category: 'scenery', styleTag: '厚涂油画',
      file: 'youhua-haibian.webp', w: 624, h: 840,
      desc: '大块松弛的油画笔触在海风与浪花间堆叠出厚重肌理，海边少女不再是光滑的赛璐璐平涂，而是带着颜料温度的印象派笔意。',
      note: '反「AI 塑料光滑感」的优秀样本。刻意保留的粗粝笔触让整张画瞬间有了画廊实体框装裱的质感，远看氛围拉满，近看笔触迷人。'
    },

    /* ==== R · 湛蓝日常卡 (12张) ==== */
    {
      id: 'shengri-wutai', no: '17', title: '生日舞台', rarity: 'R', category: 'stage', styleTag: '日系演唱会',
      file: 'shengri-wutai.webp', w: 832, h: 1248,
      desc: '青蓝与樱粉射灯交织的 Live 舞台中央，猫耳双马尾少女在漫天镭射飘带与荧光棒海里全力比心，把虚拟歌姬演唱会的沸腾感浓缩在定格瞬间。',
      note: '魔法未来既视感拉满的清透打光！虽然稀有度定在 R 卡当大家的常驻熟面孔，但舞台空气感和细节诚意完全不输高星，属于抽到也会心情变好的元气保底。'
    },
    {
      id: 'hanbao', no: '20', title: '汉堡光环', rarity: 'R', category: 'group', styleTag: '元气美食',
      file: 'hanbao.webp', w: 700, h: 1024,
      desc: '头顶粉色光环的白发双马尾少女双手捧着刚出炉的厚切芝士汉堡，脸颊沾着一点番茄酱，眼睛亮得像直接装了两颗小星星。',
      note: '深夜刷到最危险的一张卡。萌度与热量双重超标，那股「世界毁灭也拦不住我炫完这口碳水」的纯粹快乐极具感染力，建议减肥人士绕道。'
    },
    {
      id: 'honghei', no: '19', title: '红黑', rarity: 'R', category: 'stage', styleTag: '酷炫偶像',
      file: 'honghei.webp', w: 832, h: 1248,
      desc: '红、黑、白三色挑染搭配利落打歌服，元气偶像在镜头前露出自信张扬的笑容，叛逆与甜美平衡得刚刚好。',
      note: '标准的高人气「酷妹系二番位」长相。挑染的层次分得很清爽，放在女团里绝对是那种舞台直拍播放量最高、私下却很好说话的圈粉担当。'
    },
    {
      id: 'huanghun', no: '22', title: '黄昏', rarity: 'R', category: 'scenery', styleTag: '粉橙晚霞',
      file: 'huanghun.webp', w: 832, h: 1216,
      desc: '放学归途的天空被粉橙晚霞慢慢染透，电线杆与建筑剪影拉出长长的斜影，少女只留给镜头一个慢慢走远的背影。',
      note: '不需要任何台词就能自动脑补片尾曲的构图。粉橙渐变天空像打翻了橘子汽水，温柔得恰到好处，是那种很适合设为聊天背景的耐看日常卡。'
    },
    {
      id: 'jietou-tuya', no: '07', title: '街头涂鸦', rarity: 'R', category: 'group', styleTag: '潮流街头',
      file: 'jietou-tuya.webp', w: 1024, h: 1024,
      desc: '地铁站出口前贴满彩色涂鸦与潮流贴纸的墙面，人物站在凌乱却富有节奏感的街头背景前，自带几分亚文化杂志街拍味。',
      note: '信息密度很高但不显脏，贴纸墙的色彩和人物穿搭呼应得很聪明。看腻了仙气飘飘的幻想风，偶尔来一张接地气的街头潮酷调剂一下非常提神。'
    },
    {
      id: 'manwu-hou', no: '08', title: '慢午后', rarity: 'R', category: 'group', styleTag: '胶片手账',
      file: 'manwu-hou.webp', w: 1024, h: 1024,
      desc: '带着细微胶片颗粒的手账风构图，水手服少女与一朵素白雏菊静静待在暖调午后里，时间仿佛被按下了 0.5 倍速。',
      note: '精神内耗特效药。整张画的对比度降得很柔和，没有一丝锋芒，看着就像周末下午三点阳光晒在被子上的感觉，主打一个「今天什么都不干也行」。'
    },
    {
      id: 'qiuri-changyi', no: '10', title: '秋日长椅', rarity: 'R', category: 'scenery', styleTag: '秋日静景',
      file: 'qiuri-changyi.webp', w: 1024, h: 1024,
      desc: '深秋公园的小径旁，木质长椅周围铺满焦糖色与暗红枫叶，薄阳穿过枝头洒下一地安静的斑驳光影。',
      note: '全站少有的纯氛围小品，克制得像一张随手拍的京都明信片。没有人物抢戏，反而给看画的人留足了代入感——感觉坐上去发呆十分钟就能把烦恼清零。'
    },
    {
      id: 'yinghua-ban', no: '13', title: '樱花·半身', rarity: 'R', category: 'portrait', styleTag: '银发粉樱',
      file: 'yinghua-ban.webp', w: 1400, h: 1050,
      desc: '清冷银发与温柔粉樱同框的半身肖像，细碎花瓣贴着前景飘过，冷暖两股气质在人物眉眼间悄悄中和。',
      note: '「银发配粉樱」堪称二次元界的番茄炒蛋——经典、稳妥、永远不会难吃。半身景别把面部细节交代得很干净，当头像裁剪零废片。'
    },
    {
      id: 'xiaoyan', no: '16', title: '笑颜', rarity: 'R', category: 'portrait', styleTag: '治愈元气',
      file: 'xiaoyan.webp', w: 832, h: 1216,
      desc: '粉发双马尾少女对着镜头绽开毫无保留的大笑，弯弯的眉眼和明亮的高光几乎要把屏幕照亮。',
      note: '情绪价值给到满格的直球治愈系。构图没有任何花里胡哨的技巧，全靠那股扑面而来的真挚开心赢下全场，连抽十连全歪的时候看一眼都能回点血。'
    },
    {
      id: 'jufa-shuangmawei', no: '26', title: '午后趴袖', rarity: 'R', category: 'portrait', styleTag: '慵懒日常',
      file: 'jufa-shuangmawei.webp', w: 1024, h: 1024,
      desc: '橘发双马尾少女把下巴埋进宽松毛衣袖子里放空发呆，午后斜阳把眼底的红橙渐变照得像两颗温热的琥珀糖。',
      note: '「萌袖 + 放空」双倍暴击，精准还原了下午两点开完会只想趴桌上当一只废柴猫的真实状态。暖橘色调太舒服，是那种越看越犯困（褒义）的温柔小品。'
    },
    {
      id: 'baifa-xizhuang', behindNote: "白发礼服配金属微反光本来很容易发灰，最后加了一层极克制的冷银流光呼吸动画，作为全站最耐看的隐藏动态珍藏之一。", no: '27', title: '白发西装', rarity: 'R', category: 'portrait', styleTag: '粗线潮酷',
      file: 'baifa-xizhuang.webp', w: 1024, h: 1024,
      desc: '明快蓝色圆底衬托出干脆利落的粗线条轮廓，白发角色身着红衬黑西装，眼神带着几分漫不经心的痞气与帅气。',
      note: '画风突然切到美漫潮玩频道的惊喜插曲。粗黑外轮廓配高对比蓝红撞色，辨识度极强，天生就是为社交媒体圆形头像量身定做的「酷哥模板」。'
    },
    {
      id: 'shouhui-shuishou', no: '29', title: '踢腿水手服', rarity: 'R', category: 'craft', styleTag: '手绘 Q 版',
      file: 'shouhui-shuishou.webp', w: 831, h: 1216,
      desc: '套着宽松毛衣和水手服的 Q 版小人正迈开大步开心踢腿，随性松弛的手绘铅笔线条把整张画的轻快节奏勾得活灵活现。',
      note: '拒绝过度精致内卷的可爱代表。这种带着呼吸感的手绘歪歪扭扭笔触反而比精修厚涂更有生命力，仿佛下一秒她就会踩着BGM蹦出画框。'
    }
  ],

  /* ---- 题材分类映射（作品集页面自动生成筛选器）---- */
  categories: {
    all: '全部图鉴',
    craft: '异质实验',
    myth: '神话古风',
    scenery: '海边风景',
    portrait: '人物特写',
    group: '群像日常',
    stage: '舞台偶像'
  },

  /* ---- 《AI圈，本质上就是一个大型二游圈》文章互动角色池 ---- */
  aiRoster: [
    { id: 'gpt',      name: 'GPT',      role: '主C · 六边形元老', rarity: 'SSR', file: 'gpt.webp',      quote: '版本开服元老，综合数值拉满，稳坐大C位。' },
    { id: 'claude',   name: 'Claude',   role: '主C · 代码与文风', rarity: 'SSR', file: 'claude.webp',   quote: '代码手感与细腻文笔双修，就是体力条扣得有点快。' },
    { id: 'gemini',   name: 'Gemini',   role: '副C · 原生多模态', rarity: 'SSR', file: 'gemini.webp',   quote: '超长上下文窗口 + 图文音视频全能切人。' },
    { id: 'deepseek', name: 'DeepSeek', role: '良心策划 · 鲸鱼女仆', rarity: 'SSR', file: 'deepseek.webp', quote: '开源福利直接塞进邮箱，性价比拉满的社区之光。' },
    { id: 'grok',     name: 'Grok',     role: '狂战 · 毒舌整活', rarity: 'SR',  file: 'grok.webp',     quote: '自带实时热梗Buff，发言百无禁忌的叛逆新星。' },
    { id: 'kimi',     name: 'Kimi',     role: '辅助 · 长文本专精', rarity: 'SR',  file: 'kimi.webp',     quote: '一口气吞下整本论文，星轨棱镜里藏着海量上下文。' },
    { id: 'qwen',     name: 'Qwen',     role: '全能 · 开源多尺寸', rarity: 'SR',  file: 'qwen.webp',     quote: '从掌机小杯到满血超大杯，全尺寸任你本地部署。' },
    { id: 'glm',      name: 'GLM',      role: '速切 · 工具流干将', rarity: 'SR',  file: 'glm.webp',      quote: '中文办公与函数调用手感顺滑，打工人的好搭档。' },
    { id: 'doubao',   name: '豆包',     role: '奶妈 · 日常陪伴', rarity: 'SR',  file: 'doubao.webp',   quote: '语音自然、响应飞快，随时在线的国民级贴心辅助。' }
  ],

  /* ---- 阅读滚动解锁成就（文章页）---- */
  achievements: [
    { at: 0, title: '初入赛博卡池', desc: '踏入 AI 二游生态观测站，领十连起手！' },
    { at: 1, title: '懂哥觉醒：理解数值膨胀', desc: '看透了算力、参数与「抽卡保底」的底层逻辑。' },
    { at: 2, title: '零氪囤囤鼠 / 氪佬鉴赏家', desc: '摸清了免费额度、月卡与 Token 体力条的门道。' },
    { at: 3, title: '资深配队指挥官', desc: '掌握 Multi-Agent 切人打轴与跨服联机共斗。' },
    { at: 4, title: '社区吃瓜满级观察员', desc: '熟读鉴抄大战、圣光审核与前瞻画饼学。' },
    { at: 5, title: '物理发电终极见证人', desc: '读完全文！无论谁登顶，卖显卡的老黄永远赢。' }
  ]
,
  nowStatus: [
    { icon: '🧱', text: 'Brick-by-Brick v5.2.2 已发布：跨平台零依赖长任务内核 · 44 工具本地 MCP · 181/181 严格单测', href: 'https://github.com/Gg22333/brick-by-brick/releases/tag/v5.2.2', external: true, tip: '前往 Brick-by-Brick v5.2.2 Release（新窗口打开）' },
    { icon: '🎬', text: '2D 蜡笔小短片打磨中 (80%)', href: 'works.html#cap-frame', tip: '前往工坊查看 2D 逐帧检视器与短片企划' },
    { icon: '⚔️', text: 'AI 演武场 45 组双人宿敌互喷已全量上线', href: 'arena.html', tip: '进入 AI 娘演武场围观 45 组宿敌互喷' },
    { icon: '🎨', text: 'ComfyUI 新一组夜航画作节点实验中', href: 'posts/comfyui-gallery.html', tip: '前往全息集换图鉴赏画与 PNG 节点读卡' }
  ],
  posts: [
  {
    "id": "brick-by-brick",
    "title": "我为什么做了 Brick-by-Brick v5.2.2：连肝 30 个版本不炸上下文的真实踩坑实录",
    "category": "ai",
    "categoryLabel": "🤖 AI 观察",
    "date": "2026-12-28",
    "tag": "开源实战 · v5.2.2",
    "status": "published",
    "href": "posts/brick-by-brick.html",
    "cta": "阅读实战复盘",
    "summary": "零依赖长任务执行内核，跨平台支持 Linux / macOS / Windows。记录 Brick-by-Brick 从 v2.2.0 到 v5.2.2 的演进：44 工具本地 MCP Server、181/181 严格单测、物理记忆与任务隔离、完整桌面插件 / 独立纯 Skill 零代码包 / 源码 CLI 三档按需分层安装，以及离线基准 0.9788（成本 -73.0%）与本站 V30 系列真实防漂移案例。",
  },
  {
    "id": "comfyui-gallery",
    "title": "我的 ComfyUI 作品集（SP 典藏集换卡版）",
    "category": "workflow",
    "categoryLabel": "🎨 炼丹与图鉴",
    "date": "2026-12-20",
    "tag": "全息集换图鉴",
    "status": "published",
    "href": "posts/comfyui-gallery.html",
    "cta": "进入 全息集换图鉴",
    "summary": "精选画作化身 SP 炫彩 / SSR 鎏金 / SR 紫晶 / R 湛蓝集换卡：支持 3D 翻背看手记、迷雾收集、钉选本命展柜，灯箱自带 2.4× 放大镜与火漆赠卡。"
  },
  {
    "id": "ai-circle",
    "title": "AI圈，本质上就是一个大型二游圈",
    "category": "ai",
    "categoryLabel": "🤖 AI 观察",
    "date": "2026-12-19",
    "tag": "可玩随笔 + 番外漫画",
    "status": "published",
    "href": "posts/ai-circle.html",
    "cta": "开始阅读并抽卡",
    "summary": "内置 AI 角色命座抽卡机（可抽满 C6、自动组四人深渊配队）、滚动解锁阅读成就，文末收录「捐款通道」五格番外小剧场。"
  },
  {
    "id": "slot-workflow-notes",
    "title": "ComfyUI 炼丹手记：从毛巾湿发高光到像素风节点拆解",
    "category": "workflow",
    "categoryLabel": "🎨 炼丹与图鉴",
    "date": "待落笔",
    "tag": "专栏席位 · 筹备中",
    "status": "draft",
    "href": "",
    "cta": "席位已预留",
    "summary": "预留给后续补充的节点工作流、采样器对比、LoRA 权重配比与修图细节复盘。写完后在 admin.html 填入文章路径即可一键上线。"
  },
  {
    "id": "slot-animation-lab",
    "title": "动态卡与短片实验场：如何把角色做活并压进轻量 WebP",
    "category": "essay",
    "categoryLabel": "✏️ 创作随笔",
    "date": "待落笔",
    "tag": "专栏席位 · 筹备中",
    "status": "draft",
    "href": "",
    "cta": "席位已预留",
    "summary": "预留给动态立绘、Live2D 切片、AI 视频动效与网页性能优化的实战笔记，方便后续边做边记。"
  },
  {
    "id": "slot-side-story",
    "title": "夜航番外与杂谈：做个人小站时顺手埋下的那些彩蛋",
    "category": "special",
    "categoryLabel": "🎬 番外企划",
    "date": "待落笔",
    "tag": "专栏席位 · 筹备中",
    "status": "draft",
    "href": "",
    "cta": "席位已预留",
    "summary": "预留给轻松向的建站复盘、灵感碎片、AI 娘设定集或番外条漫更新。"
  },
  {
    "id": "slot-webgpu-arena",
    "title": "电子斗蛐蛐与本地 WebGPU 折腾手记：零服务器跑 AI 的那些坑",
    "category": "tech",
    "categoryLabel": "⚙️ 技术与实验",
    "date": "待落笔",
    "tag": "专栏席位 · 筹备中",
    "status": "draft",
    "href": "",
    "cta": "席位已预留",
    "summary": "记录把 Qwen3 本地模型、本机 TTS 接口与 9 维属性演武场塞进零构建静态小站的踩坑实录与调优笔记。"
  }
],
  series: [
  {
    "id": "series-rain-towel",
    "vol": "VOL.01",
    "title": "雨夜与暖光 · 双生特写",
    "cover": "assets/media/gallery/maojin-heifa.webp",
    "countText": "已收录 · 人物特写",
    "status": "open",
    "href": "posts/comfyui-gallery.html",
    "desc": "以黑发雨夜与橙发暖光两幅代表作为核心，聚焦湿发高光、织物质感与冷暖氛围对照。"
  },
  {
    "id": "series-craft-live",
    "vol": "VOL.02",
    "title": "异质实验 · 像素与动态隐藏",
    "cover": "assets/media/gallery/xiangsu-monv.webp",
    "countText": "已收录 · 含 3 张动图",
    "status": "open",
    "href": "posts/comfyui-gallery.html",
    "desc": "收录像素魔女、白发西装与手绘水手服等实验风格，探索静态图鉴与轻量动效的结合。"
  },
  {
    "id": "series-ai-girls",
    "vol": "VOL.03",
    "title": "AI 娘角色宇宙 · 蜡笔 Q 版企划",
    "cover": "assets/media/ai/deepseek.webp",
    "countText": "已收录 · 9 位角色",
    "status": "open",
    "href": "posts/ai-circle.html",
    "desc": "为 9 大主流大模型绘制的蜡笔风 Q 版拟人立绘，串联文章抽卡机与首页值班奇遇系统。"
  },
  {
    "id": "series-slot-4",
    "vol": "VOL.04",
    "title": "新画集展位 · 待布展",
    "cover": "",
    "countText": "预留展厅 · 可随时上新",
    "status": "upcoming",
    "href": "",
    "desc": "留给下一组主题画作（例如古风、机能、赛博或节日限定系列），凑齐 4~6 张图即可在 admin.html 直接开馆。"
  },
  {
    "id": "series-slot-5",
    "vol": "VOL.05",
    "title": "短片 / 分镜实验展位 · 待布展",
    "cover": "",
    "countText": "预留展厅 · 视频/动图",
    "status": "upcoming",
    "href": "",
    "desc": "留给后续的动画分镜、动效切片或联动条漫企划，支持随时替换封面并绑定独立页面。"
  }
],
  /* ---------- V25.0 自研作品与创作企划（支持 Steam 链接 / 宣传页 / 互动作品无限扩展） ---------- */
  works: [
    {
      id: 'brick-by-brick-kernel',
      featured: true,
      badge: '🧱 开源内核 · v5.2.2 已上线',
      status: 'live',
      title: 'Brick-by-Brick v5.2.2 · 长任务持久化，一砖一验证',
      summary: '面向长链路 LLM 任务与大输入输出工作流的零依赖长任务执行内核，跨平台支持 Linux / macOS / Windows。Track A 纯 Markdown + Track B 纯标准库 Python，轻核+重插件自动降级；v5.2.2 以物理记忆与任务隔离保护长期记忆，提供完整桌面插件 / 独立纯 Skill 零代码包 / 源码 CLI 三档按需分层安装，内置 44 工具本地 MCP Server、Mode C 双时态记忆、Swarm/PID、Git Merge Driver 与 EVOI/因果二分；离线基准 0.9788（成本 -73.0%，181/181 严格单测）。',
      tags: ['跨平台长任务内核', '44 工具本地 MCP Server', '物理记忆与任务隔离', '181/181 严格单测'],
      metrics: [
        { num: '0', label: '第三方依赖' },
        { num: '44', label: '工具本地 MCP Server' },
        { num: '181/181', label: '严格单测通过' },
        { num: '0.9788', label: '离线基准 · 成本 -73.0%' }
      ],
      quickstart: 'python3 benchmarks/run_suite.py --out-dir ./benchmark_out',
      externalUrl: 'https://github.com/Gg22333/brick-by-brick',
      officialUrl: 'https://gg22333.github.io/brick-by-brick/',
      officialLabel: '🌐 项目官网',
      releaseUrl: 'https://github.com/Gg22333/brick-by-brick/releases/tag/v5.2.2',
      releaseLabel: '🏷️ v5.2.2 Release',
      actionLabel: '🐙 前往 GitHub 仓库',
      secondaryHref: 'posts/brick-by-brick.html',
      secondaryLabel: '📖 阅读本站实战复盘',
      actionType: 'external'
    },
    {
      id: 'indie-game-upcoming',
      badge: '🎮 独立游戏 · 开发中',
      status: 'coming',
      title: '自研独立游戏企划（筹备中）',
      summary: '正在打磨中的个人独立游戏作品。后续将在这里首发 Steam 商店页愿望单入口、实机宣传 PV 与开发日志（Devlog）。',
      tags: ['独立开发', 'Steam 筹备', 'Devlog'],
      steamUrl: '',
      actionLabel: '🗳️ 投票催更 / 留建议',
      actionType: 'guestbook'
    },
    {
      id: 'zezeze-web-hub',
      badge: '🌌 互动 Web · 已上线',
      status: 'live',
      title: 'zezeze · 互动画廊与 AI 电子斗蛐蛐',
      summary: '零构建自研个人互动站：集成 全息集换式画廊、20 帧隐藏动态异画、游乐场小游戏与 9 位 AI 娘完整回合制演武场。',
      tags: ['前端自研', '互动体验', 'AI 斗蛐蛐'],
      steamUrl: '',
      actionLabel: '🏟 进入 AI 演武场',
      actionType: 'arena'
    },
    {
      id: 'art-motion-archive',
      badge: '🎨 视觉企划 · 持续更新',
      status: 'live',
      title: '个人精选画作与动态立绘档案',
      summary: '收录 5 大主题画集、毛巾织物/像素/漫画实验作品与 3 张 20 帧循环动态立绘，支持无裁切灯箱与细节放大镜鉴赏。',
      tags: ['视觉实验', '精选收录', '动态立绘'],
      steamUrl: '',
      actionLabel: '🖼 切至纯享画廊',
      actionType: 'view:gallery'
    }
  ],

  journal: [
  {
    "date": "2026-12-28",
    "mood": "🧱 开源上线",
    "text": "把一直拿来迭代这座小站的防漂移内核 Brick-by-Brick v2.2.0 正式整理成独立项目官网上线，并在作品页与随笔栏补上了真实踩坑复盘。"
  },
  {
    "date": "2026-12-21",
    "mood": "🚀 架构收官",
    "text": "给夜航画廊把静态目录、双主题声景、火漆赠卡和内容预留板块都搭好了。接下来可以专心囤新画、慢慢填文章，不再折腾底层代码啦。"
  },
  {
    "date": "2026-12-20",
    "mood": "🎨 画廊上新",
    "text": "把 馆藏 ComfyUI 作品整理进了集换卡图鉴，给 6 幅最喜欢的代表作偷偷塞了「创作者幕后小纸条」，点开灯箱就能拆。"
  },
  {
    "date": "2026-12-19",
    "mood": "✍️ 长文落笔",
    "text": "第一篇可玩长文《AI圈，本质上就是一个大型二游圈》上线！顺手把 9 位 AI 娘做成了首页值班看板和问答彩蛋。"
  }
],
  creator: {
    name: 'zezeze',
    badge: '独立创作中',
    bio: '喜欢画画、折腾 AI 工作流与憋自研独立游戏的夜航创作者。这个零构建静态小站用来安放所有好玩的作品、吐槽随笔与互动小玩具。',
    tags: ['独立游戏企划', '集换画廊', 'AI 圈观察', '零构建静态站'],
    links: [
      { label: '🐙 GitHub', url: 'https://github.com/Gg22333' },
      { label: '📺 B站主页', url: 'https://space.bilibili.com/1045951359' },
      { label: '🎮 Steam 开发者', url: '' },
      { label: '📕 小红书', url: '' }
    ]
  },
  interactApi: "https://zezeze-blog.pages.dev/api/interact",
  eventBanner: {
  "enabled": true,
  "badge": "限时活动池 · 冬季星穹祭",
  "title": "「织进毛巾的画 × 动态隐藏」双倍感召祈愿",
  "subtitle": "活动期间 SP 与动态隐藏卡感召率同步强化，集齐本命三卡可导出专属夜航馆长护照。",
  "endAt": "2027-01-31T23:59:59+08:00"
},
  theater: [
  {
    "id": "th-xiangsu-monv",
    "title": "像素魔女 · 霓虹动态立绘",
    "type": "webp",
    "orient": "portrait",
    "src": "assets/media/live2d/xiangsu-monv.webp",
    "poster": "assets/media/gallery/xiangsu-monv.webp",
    "duration": "LOOP · 20帧",
    "note": "像素点阵与魔法粒子结合的竖屏动态隐藏卡，保留低噪点清透像素边沿。"
  },
  {
    "id": "th-shouhui-shuishou",
    "title": "踢腿水手服 · 纸感手绘动效",
    "type": "webp",
    "orient": "portrait",
    "src": "assets/media/live2d/shouhui-shuishou.webp",
    "poster": "assets/media/gallery/shouhui-shuishou.webp",
    "duration": "LOOP · 20帧",
    "note": "保留速写纸纹与轻盈踢腿节奏的竖屏动态隐藏卡。"
  },
  {
    "id": "th-baifa-xizhuang",
    "title": "白发西装 · 宽银幕剧场动态",
    "type": "webp",
    "orient": "landscape",
    "src": "assets/media/live2d/baifa-xizhuang.webp",
    "poster": "assets/media/gallery/baifa-xizhuang.webp",
    "duration": "LOOP · 20帧",
    "note": "16:9 宽画幅电影感动态卡，冷调光影与领带微动细节。"
  },
  {
    "id": "th-slot-mp4",
    "title": "2D 动画短片展位 · 筹备中",
    "type": "upcoming",
    "orient": "landscape",
    "src": "",
    "poster": "",
    "duration": "待上映 · MP4/WebM",
    "note": "已原生支持轻量 .mp4 / .webm 动画短片（静音预览 + 点开有声剧场），可随时在 admin.html 上架。"
  }
],
  poll: {
  "id": "poll-2026-winter",
  "eyebrow": "READER POLL · 读者共创",
  "title": "下期你想先看哪一组新企划？",
  "subtitle": "投一票记录你的期待，还可以一键复制催更口令贴到留言板。",
  "options": [
    {
      "id": "opt-a",
      "label": "🎨 新一批 AI 娘 Q 版蜡笔立绘 & 隐藏动图",
      "seedVotes": 18
    },
    {
      "id": "opt-b",
      "label": "🎬 30 秒 2D 手绘蜡笔风动画小短片",
      "seedVotes": 24
    },
    {
      "id": "opt-c",
      "label": "📝 下一篇深度随笔：ComfyUI / 本地生图避坑实录",
      "seedVotes": 15
    },
    {
      "id": "opt-d",
      "label": "✨ 节日限定主题卡池 + 新彩蛋互动",
      "seedVotes": 11
    }
  ]
}
};

/* ======================================================================
   V25.0 全站可迁移与多域名自适应助手（挂载多域名 / 换域名 / 换服务器零改代码）
   ====================================================================== */
window.ZEZEZE_GET_HOST = function () {
  try {
    if (typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && location.host) {
      return location.host;
    }
  } catch (e) {}
  return (window.ZEZEZE_DATA && window.ZEZEZE_DATA.defaultHost) || 'zezeze.bbroot.com';
};
window.ZEZEZE_GET_ORIGIN = function () {
  try {
    if (typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && location.origin && location.origin !== 'null') {
      return location.origin;
    }
  } catch (e) {}
  return 'https://' + window.ZEZEZE_GET_HOST();
};
window.ZEZEZE_GET_API = function () {
  var d = window.ZEZEZE_DATA || {};
  var cfg = d.interactApi ? String(d.interactApi).trim() : '';
  if (cfg === 'auto' || !cfg) {
    return window.ZEZEZE_GET_ORIGIN() + '/api/interact';
  }
  return cfg;
};

/* ==========================================================================
   V30.62 全站自动热更新（无需手动强刷）：绕过 HTTP 缓存检查 sw.js，新版接管即自动刷新一次
   ========================================================================== */
(function initAutoSiteUpdater() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!/^https?:/.test(location.protocol)) return;
  var hadController = !!navigator.serviceWorker.controller;
  var reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController || reloading) return;
    reloading = true;
    try { window.location.reload(); } catch (_) {}
  });
  var rootPrefix = (location.pathname && location.pathname.indexOf('/posts/') !== -1) ? '../' : './';
  var lastCheck = Date.now();
  navigator.serviceWorker.register(rootPrefix + 'sw.js', { updateViaCache: 'none' }).then(function (reg) {
    if (reg && typeof reg.update === 'function') reg.update().catch(function () {});
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck > 60000) {
        lastCheck = Date.now();
        if (reg && typeof reg.update === 'function') reg.update().catch(function () {});
      }
    });
  }).catch(function () {});
})();
