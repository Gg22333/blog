/* ==========================================================================
   zezeze · 夜航祈愿画廊 v6.0 星轨典藏版 — 数据与配置中心 (assets/site-data.js)
   --------------------------------------------------------------------------
   二次开发说明：
   - 新增/修改画作、调整稀有度 (SP/SSR/SR/R)、切换或新增卡池、修改保底与概率、
     修改默认本命展柜或阅读成就，只需修改本文件，无需改动引擎代码！
   ========================================================================== */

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
    pityMax: 10,          // 多少抽触发必出 SP/SSR 保底
    spRate: 0.06,         // SP 彩蛋炫彩卡基础概率 (6%)
    ssrRate: 0.14,        // SSR 鎏金卡基础概率 (14%)
    srRate: 0.34,         // SR 紫晶卡基础概率 (34%)
    upBoost: 0.68,        // 在 UP 池中命中当期 UP 列表的概率
    enableSound: true     // Web Audio 合成星轨音效开关
  },

  /* ---- 多卡池配置（首页顶部可实时切换，二次开发可直接增删）---- */
  banners: [
    {
      id: 'new-chapter',
      tab: '新章 UP',
      badge: '✦ 新章限定卡池 · 织物与像素',
      title: '织进毛巾的画，\n抽一张<span class="prism">炫彩 SP</span>。',
      sub: '全站 35 幅画作已收录！本池为 12 幅全新补充作品（毛巾织物、像素魔女、AI 圈五格漫画、极简海报等）及精修典藏版概率 UP——划开星轨封条，点亮你的收藏图鉴。',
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
      sub: 'zezeze 的个人画廊与随笔站。35 幅 ComfyUI 精选作品全部装进常驻星轨池——支持划封拆包、3D 全息倾角反光与一键生成十连欧气战报图。',
      featuredIds: ['yao-long', 'zhonghua-shenhua', 'haibian-baiqun', 'hongsan', 'yuhou-xiaoxiang', 'yinghua'],
      upIds: null
    },
    {
      id: 'craft',
      tab: '异质特展',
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

  /* ---- 全站 35 幅画作图鉴数据（自动驱动首页抽卡、扇形手牌、本命展柜与作品集图鉴）---- */
  artworks: [
    /* ==== SP · 彩蛋炫彩闪卡 (4张) ==== */
    { id: 'ai-juankuan-manhua', no: '35', title: '捐款通道',   rarity: 'SP',  category: 'craft',    styleTag: 'AI圈五格漫画', file: 'ai-juankuan-manhua.webp', w: 1024, h: 1024, desc: 'DeepSeek大肥鱼、GPT龙娘与Claude大小姐的经典名场面', note: 'SP 番外彩蛋卡 · 右下角还藏着打招呼的 Q 版达里奥' },
    { id: 'maojin-heifa',       no: '33', title: '毛巾·黑发',  rarity: 'SP',  category: 'craft',    styleTag: '纯棉毛圈织物', file: 'maojin-heifa.webp',       w: 831,  h: 1248, desc: '把二次元画作直接染进米色纯棉毛巾的毛圈纤维里',     note: 'SP 材质实验 · 放大镜下能看清每一根毛圈纹理与褶皱' },
    { id: 'maojin-chengfa',     no: '34', title: '毛巾·橙发',  rarity: 'SP',  category: 'craft',    styleTag: '印染绒面毛巾', file: 'maojin-chengfa.webp',     w: 831,  h: 1248, desc: '带锁边走线的整块印染挂毯毛巾，日光下的少年感',     note: 'SP 材质实验 · 绒面反光与自然垂坠感完全融合' },
    { id: 'zilan-pintie',       no: '31', title: '紫蓝拼贴',   rarity: 'SP',  category: 'craft',    styleTag: '拼贴视觉海报', file: 'zilan-pintie.webp',       w: 1152, h: 864,  desc: '十四格情绪切片环绕中央少女的紫蓝色做旧拼贴',       note: 'SP 构图实验 · 胶片噪点与多格视线的电影感张力' },

    /* ==== SSR · 鎏金限定卡 (7张) ==== */
    { id: 'yao-long',           no: '05', title: '崖上与龙',   rarity: 'SSR', category: 'myth',     styleTag: '史诗光影',     file: 'yao-long.webp',           w: 1047, h: 1400, desc: '提灯站在崖上，乌云里盘着一条巨龙',                   note: '限定封面卡 · 光影张力最满意的一张' },
    { id: 'zhonghua-shenhua',   no: '06', title: '中华神话',   rarity: 'SSR', category: 'myth',     styleTag: '东方神性',     file: 'zhonghua-shenhua.webp',   w: 1024, h: 1024, desc: '金月、神女与龙',                                     note: '限定神话卡 · 金月构图与神性氛围' },
    { id: 'haibian-baiqun',     no: '04', title: '海边的白裙', rarity: 'SSR', category: 'scenery',  styleTag: '逆光夏日',     file: 'haibian-baiqun.webp',     w: 1047, h: 1400, desc: '逆光、海风与白裙',                                   note: '夏日限定卡 · 逆光发丝与海浪反光' },
    { id: 'hongsan',            no: '03', title: '红伞',       rarity: 'SSR', category: 'myth',     styleTag: '高反差红白',   file: 'hongsan.webp',            w: 1057, h: 1400, desc: '白发红唇、纸伞与红裙',                               note: '高对比度红白配色 · 视觉冲击力拉满' },
    { id: 'yuhou-xiaoxiang',    no: '21', title: '雨后小巷',   rarity: 'SSR', category: 'scenery',  styleTag: '倒影氛围',     file: 'yuhou-xiaoxiang.webp',    w: 832,  h: 1216, desc: '积水倒影里的背影',                                   note: '氛围感神卡 · 地面倒影藏着另一个世界' },
    { id: 'xiangsu-monv',       no: '25', title: '像素魔女',   rarity: 'SSR', category: 'craft',    styleTag: '复古像素风',   file: 'xiangsu-monv.webp',       w: 831,  h: 1216, desc: '左手托起苍蓝魔焰、右手执橙红炎剑的像素金发魔女',   note: '新章 UP 必抽 · 像素粒子与冰火撞色极具张力' },
    { id: 'guanghuan-haibao',   no: '24', title: '青蓝光环',   rarity: 'SSR', category: 'craft',    styleTag: '极简日系海报', file: 'guanghuan-haibao.webp',   w: 831,  h: 1216, desc: '「きっといつか、また会えるから。」青蓝底色下的白剪影', note: '极简留白美学 · 一句轻声告别撑起整张画面' },

    /* ==== SR · 紫晶精选卡 (11张) ==== */
    { id: 'shengri-wutai',      no: '17', title: '生日舞台',   rarity: 'R',   category: 'stage',    styleTag: '日系演唱会',   file: 'shengri-wutai.webp',      w: 832,  h: 1248, desc: '青蓝与樱粉射灯交织的猫耳双马尾 Live 生日舞台',     note: '初音未来风清透重绘版 · 镭射飘带与演唱会光影' },
    { id: 'dongfang-qunxiang',  no: '01', title: '东方群像',   rarity: 'SR',  category: 'group',    styleTag: '热闹群像',     file: 'dongfang-qunxiang.webp',  w: 832,  h: 1248, desc: '红白配色的东方系群像',                               note: '热热闹闹的大合照，细节超多' },
    { id: 'senlin-lu',          no: '09', title: '森林与鹿',   rarity: 'SR',  category: 'myth',     styleTag: '林间童话',     file: 'senlin-lu.webp',          w: 1024, h: 1024, desc: '橙发精灵少女骑着鹿穿过森林',                         note: '童话感林间光束' },
    { id: 'yinghua',            no: '12', title: '樱花',       rarity: 'SR',  category: 'portrait', styleTag: '春日逆光',     file: 'yinghua.webp',            w: 1400, h: 1050, desc: '樱花树下，逆光里的水手服少女',                       note: '春日必抽常驻五星水准' },
    { id: 'jiuba-qunxiang',     no: '11', title: '酒吧群像',   rarity: 'SR',  category: 'group',    styleTag: '暖调夜景',     file: 'jiuba-qunxiang.webp',     w: 1400, h: 1050, desc: '昏暗灯光下围坐吧台的少女们',                         note: '暖调灯光与微醺夜晚' },
    { id: 'gufeng',             no: '18', title: '古风',       rarity: 'SR',  category: 'myth',     styleTag: '水墨侠客',     file: 'gufeng.webp',             w: 832,  h: 1248, desc: '白衣佩剑，水墨底色',                                 note: '留白水墨，侠气十足' },
    { id: 'wutai-qishou',       no: '16', title: '舞台旗手',   rarity: 'SR',  category: 'stage',    styleTag: '赛博舞台',     file: 'wutai-qishou.webp',       w: 1024, h: 1024, desc: '黄黑涂装的猫耳旗手，背后一面红旗',                   note: '赛博运动风 + 帅气旗帜构图' },
    { id: 'xinnian-heka',       no: '13', title: '新年贺卡',   rarity: 'SR',  category: 'stage',    styleTag: '节庆贺图',     file: 'xinnian-heka.webp',       w: 832,  h: 1248, desc: '粉发旗袍和新春花纹',                                 note: '丙午新年限定贺图' },
    { id: 'hefu-chuidi',        no: '07', title: '和服持伞',   rarity: 'SR',  category: 'myth',     styleTag: '暗底绯红',     file: 'hefu-chuidi.webp',        w: 832,  h: 1248, desc: '白发狐耳，红和服与纸伞',                             note: '黑底绯红，狐耳和服的经典审美' },
    { id: 'xiaoyuan-xiangji',   no: '28', title: '校园与相机', rarity: 'SR',  category: 'group',    styleTag: '青春日常',     file: 'xiaoyuan-xiangji.webp',   w: 831,  h: 1216, desc: '晴空积雨云下，提着单反相机放学同行的三人组',       note: '精修单反镜头与背带细节，满满夏日光影感' },
    { id: 'baifa-biaoqing',     no: '30', title: '白发表情集', rarity: 'SR',  category: 'portrait', styleTag: '七格差分',     file: 'baifa-biaoqing.webp',     w: 1152, h: 864,  desc: '傲娇叉腰、鼓腮捏脸到害羞炸毛的七格表情差分表',     note: '情绪张力拉满的角色设定页，每一格都能截成表情包' },
    { id: 'fenfa-texie',        no: '32', title: '粉发眼眸',   rarity: 'SR',  category: 'portrait', styleTag: '超近景特写',   file: 'fenfa-texie.webp',        w: 1152, h: 864,  desc: '粉紫渐变瞳孔的超近景大特写，眼神清澈透亮',         note: '极近构图的眼神杀，色彩柔和得像草莓慕斯' },

    /* ==== R · 湛蓝日常卡 (12张) ==== */
    { id: 'hanbao',             no: '20', title: '汉堡光环',   rarity: 'R',   category: 'group',    styleTag: '新版替换',     file: 'hanbao.webp',             w: 700,  h: 1024, desc: '粉色光环白发双马尾少女捧着刚出炉的厚切芝士汉堡',   note: '新版萌度翻倍 · 脸颊番茄酱与星星眼太治愈' },
    { id: 'honghei',            no: '19', title: '红黑',       rarity: 'R',   category: 'stage',    styleTag: '酷炫偶像',     file: 'honghei.webp',            w: 832,  h: 1248, desc: '红黑白挑染的元气偶像',                               note: '帅气挑染与偶像打歌服' },
    { id: 'huanghun',           no: '22', title: '黄昏',       rarity: 'R',   category: 'scenery',  styleTag: '粉橙晚霞',     file: 'huanghun.webp',           w: 832,  h: 1216, desc: '粉橙晚霞下的背影',                                   note: '放学路上的粉橙天空' },
    { id: 'youhua-haibian',    no: '14', title: '油画海边',   rarity: 'SR',  category: 'scenery',  file: 'youhua-haibian.webp',    w: 624,  h: 840,  desc: '厚涂笔触下的海边少女',                   note: '刻意保留了油画厚涂肌理' },
    { id: 'jietou-tuya',       no: '07', title: '街头涂鸦',   rarity: 'R',   category: 'group',    file: 'jietou-tuya.webp',       w: 1024, h: 1024, desc: '地铁站前，满墙的贴纸',                   note: '潮流街头与贴纸元素混搭' },
    { id: 'manwu-hou',         no: '08', title: '慢午后',     rarity: 'R',   category: 'group',    file: 'manwu-hou.webp',         w: 1024, h: 1024, desc: '胶片手账风，水手服少女与一朵雏菊',       note: '胶片颗粒感与温柔午后' },
    { id: 'qiuri-changyi',     no: '10', title: '秋日长椅',   rarity: 'R',   category: 'scenery',  file: 'qiuri-changyi.webp',     w: 1024, h: 1024, desc: '枫叶落满地的公园长椅',                   note: '安静的秋日切片' },
    { id: 'yinghua-ban',       no: '13', title: '樱花·半身',  rarity: 'R',   category: 'portrait', file: 'yinghua-ban.webp',       w: 1400, h: 1050, desc: '银发少女与粉色樱花',                     note: '银发配粉樱永不过时' },
    { id: 'xiaoyan',           no: '16', title: '笑颜',       rarity: 'R',   category: 'portrait', file: 'xiaoyan.webp',           w: 832,  h: 1216, desc: '粉发双马尾，笑得最开心的一张',           note: '治愈系表情练习' },
    { id: 'jufa-shuangmawei',   no: '26', title: '午后趴袖',   rarity: 'R',   category: 'portrait', styleTag: '治愈日常',     file: 'jufa-shuangmawei.webp',   w: 1024, h: 1024, desc: '橘发双马尾少女把下巴埋进宽松毛衣袖子里发呆',       note: '慵懒午后光影，眼神里的红橙渐变超好看' },
    { id: 'baifa-xizhuang',     no: '27', title: '白发西装',   rarity: 'R',   category: 'portrait', styleTag: '粗线潮酷',     file: 'baifa-xizhuang.webp',     w: 1024, h: 1024, desc: '蓝圆底色上的粗线条白发红衬西装酷角色',             note: '干脆利落的美漫粗线风格，头像感满分' },
    { id: 'shouhui-shuishou',   no: '29', title: '踢腿水手服', rarity: 'R',   category: 'craft',    styleTag: '手绘 Q 版',    file: 'shouhui-shuishou.webp',   w: 831,  h: 1216, desc: '迈大步开心踢腿的毛衣水手服 Q 版小人',               note: '轻松随性的手绘笔触，元气满满' }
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
};
