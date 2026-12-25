/* zezeze · 本地 WebGPU / WASM 真 AI 推理独立线程（V30.20）
   支持下载前实测 GPU 适配器、CPU(WASM) 自动兜底、0.5B 防胡言乱语稳态采样、随时手动中断生成与上下文统计 */
import {
  AutoTokenizer,
  AutoModelForCausalLM,
  TextStreamer,
  InterruptableStoppingCriteria,
  env
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3';

const DEFAULT_activeModelId = 'onnx-community/Qwen2.5-0.5B-Instruct';
let activeModelId = DEFAULT_activeModelId;
// 针对 0.5B 小参数模型精简的系统提示词，防止长指令分散注意力导致胡言乱语
const SYSTEM_PROMPT = [
  '你是「zezeze 向导娘」，个人画廊创作小站 zezeze.bbroot.com 的看板娘。',
  '站内板块：抽卡大厅、全息图鉴、AI 演武场、随笔与留言、自研作品。',
  '规则：只用简体中文直接回答用户问题，简短自然（1到3句话），禁止编造链接、表格、代码或无关故事。'
].join('\n');

const MAX_TOKENS_BUDGET = 1536;
const stoppingCriteria = new InterruptableStoppingCriteria();

let tokenizer = null;
let model = null;
let history = [];
let isGenerating = false;
let config = {
  maxTurns: 5,       // 默认保留 5 轮对话
  autoTemp: true,    // 默认跟随心情值自动调温（0.5B 稳态区间 0.42–0.52）
  temperature: 0.45,
  maxNewTokens: 96,  // 精简默认长度，防 CPU 长时间跑飞
  topP: 0.82
};

function clamp(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

function applyConfig(patch) {
  if (!patch || typeof patch !== 'object') return;
  if (patch.maxTurns != null) config.maxTurns = Math.round(clamp(patch.maxTurns, 2, 12, 5));
  if (patch.autoTemp != null) config.autoTemp = !!patch.autoTemp;
  if (patch.temperature != null) config.temperature = Number(clamp(patch.temperature, 0.1, 1.3, 0.45).toFixed(2));
  if (patch.maxNewTokens != null) config.maxNewTokens = Math.round(clamp(patch.maxNewTokens, 48, 256, 96));
  if (patch.topP != null) config.topP = Number(clamp(patch.topP, 0.5, 1.0, 0.82).toFixed(2));
}

function estimateTokens(messages) {
  const joined = messages.map((m) => String(m.content || '')).join('\n');
  if (tokenizer && typeof tokenizer.encode === 'function') {
    try {
      const ids = tokenizer.encode(joined);
      if (ids && typeof ids.length === 'number') return ids.length + messages.length * 6;
    } catch (_) {}
  }
  return Math.max(0, Math.round(joined.length * 1.15) + messages.length * 6);
}

function trimHistoryToBudget() {
  const maxMsgs = config.maxTurns * 2;
  let trimmed = false;
  if (history.length > maxMsgs) {
    history = history.slice(-maxMsgs);
    trimmed = true;
  }
  const sysEst = estimateTokens([{ role: 'system', content: SYSTEM_PROMPT }]);
  while (history.length > 2 && (sysEst + estimateTokens(history) + config.maxNewTokens) > MAX_TOKENS_BUDGET) {
    history.shift();
    trimmed = true;
  }
  return trimmed;
}

function postContextStats(trimmed) {
  const maxMsgs = config.maxTurns * 2;
  const usedMsgs = history.length;
  const usedTurns = Math.ceil(usedMsgs / 2);
  const sysEst = estimateTokens([{ role: 'system', content: SYSTEM_PROMPT }]);
  const histEst = usedMsgs ? estimateTokens(history) : 0;
  const estTokens = usedMsgs ? (sysEst + histEst) : 0;
  const turnPct = Math.round((usedMsgs / Math.max(1, maxMsgs)) * 100);
  const tokPct = usedMsgs ? Math.round((estTokens / Math.max(1, MAX_TOKENS_BUDGET - config.maxNewTokens)) * 100) : 0;
  const pct = Math.min(100, Math.max(turnPct, tokPct));
  self.postMessage({
    type: 'ctx_stats',
    usedMsgs,
    maxMsgs,
    usedTurns,
    maxTurns: config.maxTurns,
    estTokens,
    maxTokensBudget: MAX_TOKENS_BUDGET,
    pct,
    isNearFull: pct >= 75 && pct < 100,
    isFull: pct >= 100 || !!trimmed,
    trimmed: !!trimmed
  });
}

self.addEventListener('message', async (ev) => {
  const msg = ev.data || {};

  if (msg.type === 'abort') {
    if (isGenerating) {
      stoppingCriteria.interrupt();
    }
    return;
  }

  if (msg.type === 'load') {
    try {
      if (msg.config) applyConfig(msg.config);
      activeModelId = (typeof msg.modelId === 'string' && msg.modelId.trim()) ? msg.modelId.trim() : DEFAULT_activeModelId;
      let adapter = null;
      let hasF16 = false;
      if (typeof navigator !== 'undefined' && navigator.gpu && typeof navigator.gpu.requestAdapter === 'function') {
        try {
          adapter = await navigator.gpu.requestAdapter();
          if (adapter && adapter.features && typeof adapter.features.has === 'function') {
            hasF16 = adapter.features.has('shader-f16');
          }
        } catch (_) {
          adapter = null;
        }
      }

      let chosenDevice = 'wasm';
      let chosenDtype = 'q8';
      let backendLabel = 'CPU (WASM 兼容)';
      let estSizeText = '约 472 MB';
      if (adapter) {
        chosenDevice = 'webgpu';
        if (hasF16) {
          chosenDtype = 'q4f16';
          backendLabel = 'WebGPU (FP16)';
          estSizeText = '约 452 MB';
        } else {
          chosenDtype = 'q8';
          backendLabel = 'WebGPU (标准)';
          estSizeText = '约 472 MB';
        }
      }

      env.allowLocalModels = false;
      env.useBrowserCache = true;
      env.remoteHost = msg.mirror ? 'https://hf-mirror.com/' : 'https://huggingface.co/';

      self.postMessage({
        type: 'status',
        text: adapter
          ? `已检测 ${backendLabel}，正在连接模型仓库读取分词器…`
          : '未获取到 WebGPU 显卡适配器，已自动切换为 CPU (WASM) 兼容模式…'
      });

      const fileProgress = new Map();
      const onProgress = (info) => {
        if (!info || !info.file) return;
        if (info.status === 'progress' && typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
          fileProgress.set(info.file, { loaded: info.loaded, total: info.total });
          let sumLoaded = 0;
          let sumTotal = 0;
          for (const v of fileProgress.values()) {
            sumLoaded += v.loaded;
            sumTotal += v.total;
          }
          const pct = Math.min(99, Math.round((sumLoaded / Math.max(1, sumTotal)) * 100));
          self.postMessage({
            type: 'progress',
            file: info.file,
            pct,
            loadedMB: (sumLoaded / 1048576).toFixed(1),
            totalMB: (sumTotal / 1048576).toFixed(1)
          });
        } else if (info.status === 'done') {
          self.postMessage({ type: 'status', text: '已缓存组件：' + info.file });
        }
      };

      tokenizer = await AutoTokenizer.from_pretrained(activeModelId, { progress_callback: onProgress });
      self.postMessage({ type: 'status', text: `正在加载 ${backendLabel} 模型权重（首次${estSizeText}）…` });
      try {
        model = await AutoModelForCausalLM.from_pretrained(activeModelId, {
          dtype: chosenDtype,
          device: chosenDevice,
          progress_callback: onProgress
        });
      } catch (primaryErr) {
        if (chosenDevice === 'webgpu') {
          chosenDevice = 'wasm';
          chosenDtype = 'q8';
          backendLabel = 'CPU (WASM 兜底)';
          self.postMessage({ type: 'status', text: 'WebGPU 初始化受限，正自动切换 CPU (WASM) 兼容模式…' });
          model = await AutoModelForCausalLM.from_pretrained(activeModelId, {
            dtype: 'q8',
            device: 'wasm',
            progress_callback: onProgress
          });
        } else {
          throw primaryErr;
        }
      }

      history = [];
      self.postMessage({ type: 'ready', model: activeModelId, backend: chosenDevice, dtype: chosenDtype, backendLabel });
      postContextStats(false);
    } catch (err) {
      self.postMessage({
        type: 'error',
        message: '模型加载失败：' + (err && err.message ? err.message : String(err))
      });
    }
    return;
  }

  if (msg.type === 'update_config') {
    applyConfig(msg.config);
    const trimmed = trimHistoryToBudget();
    postContextStats(trimmed);
    return;
  }

  if (msg.type === 'reset') {
    if (isGenerating) stoppingCriteria.interrupt();
    history = [];
    self.postMessage({ type: 'reset_done' });
    postContextStats(false);
    return;
  }

  if (msg.type === 'seed_history') {
    const turns = Array.isArray(msg.turns) ? msg.turns : [];
    history = turns
      .filter((t) => t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string' && t.content.trim())
      .map((t) => ({ role: t.role, content: t.content.trim().slice(0, 240) }));
    const trimmed = trimHistoryToBudget();
    postContextStats(trimmed);
    return;
  }

  if (msg.type === 'sync_turn') {
    const role = msg.role === 'user' ? 'user' : 'assistant';
    const content = String(msg.content || '').trim().slice(0, 240);
    if (!content) return;
    const last = history[history.length - 1];
    if (last && last.role === role && last.content === content) return;
    history.push({ role, content });
    const trimmed = trimHistoryToBudget();
    postContextStats(trimmed);
    return;
  }

  if (msg.type === 'generate') {
    if (!tokenizer || !model) {
      self.postMessage({ type: 'error', message: '本地模型尚未就绪，请先点击加载。' });
      return;
    }
    if (isGenerating) {
      self.postMessage({ type: 'busy' });
      return;
    }
    if (msg.config) applyConfig(msg.config);
    isGenerating = true;
    stoppingCriteria.reset();
    const reqId = msg.reqId;
    const userText = String(msg.text || '').trim();
    const t0 = performance.now();
    let tokenCount = 0;
    let fullReply = '';
    let autoStopped = false;

    try {
      const moodTier = msg.moodTier || 'normal';
      const moodVal = typeof msg.mood === 'number' ? msg.mood : 68;
      const affLabel = msg.affLabel || 'Lv.1 初识';
      const ownerTag = msg.isOwner ? '对方是站长 zezeze。' : '对方是来逛小站的访客。';

      // 针对 0.5B abliterated 模型调校的稳态温度区间（避免高温胡言乱语）
      const MOOD_STYLE = {
        sweet: {
          temp: 0.48,
          prompt: `心情 ${moodVal}/100（甜妹贴贴，${affLabel}）：语气亲切温柔、简短开心。`
        },
        normal: {
          temp: 0.42,
          prompt: `心情 ${moodVal}/100（元气向导，${affLabel}）：语气活泼自然、简短清晰。`
        },
        tsundere: {
          temp: 0.48,
          prompt: `心情 ${moodVal}/100（傲娇，${affLabel}）：语气略带傲娇吐槽但认真简短回答。`
        },
        angry: {
          temp: 0.52,
          prompt: `心情 ${moodVal}/100（气鼓鼓，${affLabel}）：有点炸毛但仍简短回答并提醒对方摸摸头哄你。`
        }
      };
      const moodCfg = MOOD_STYLE[moodTier] || MOOD_STYLE.normal;
      const dynamicSystem = SYSTEM_PROMPT + '\n' + ownerTag + moodCfg.prompt;
      const effTemp = config.autoTemp ? moodCfg.temp : config.temperature;

      const prior = history.slice(-(config.maxTurns * 2));
      if (prior.length && prior[prior.length - 1].role === 'user' && prior[prior.length - 1].content === userText) {
        prior.pop();
      }
      const messages = [
        { role: 'system', content: dynamicSystem },
        ...prior,
        { role: 'user', content: userText }
      ];
      const inputs = tokenizer.apply_chat_template(messages, {
        add_generation_prompt: true,
        return_dict: true
      });

      const streamer = new TextStreamer(tokenizer, {
        skip_prompt: true,
        skip_special_tokens: true,
        callback_function: (chunk) => {
          if (!chunk) return;
          tokenCount += 1;
          fullReply += chunk;
          self.postMessage({ type: 'chunk', reqId, text: chunk });
          // 防 0.5B 跑飞护栏：如果出现胡乱 Markdown 表格/图片链接或严重复读，自动刹停
          if (fullReply.includes('![](') || fullReply.includes('||') || /(.)\1{9,}/.test(fullReply)) {
            autoStopped = true;
            stoppingCriteria.interrupt();
          }
        }
      });

      await model.generate({
        ...inputs,
        max_new_tokens: config.maxNewTokens,
        do_sample: effTemp > 0.08,
        temperature: Math.max(0.08, effTemp),
        top_k: 25,
        top_p: config.topP,
        repetition_penalty: 1.18,
        eos_token_id: [151645, 151643],
        stopping_criteria: stoppingCriteria,
        streamer
      });

      let cleanReply = fullReply.replace(/!\[.*?\]\(.*?\)/g, '').replace(/\|{2,}.*$/s, '').trim();
      if (!cleanReply) cleanReply = '（已停止生成）';
      const prevLast = history[history.length - 1];
      if (!(prevLast && prevLast.role === 'user' && prevLast.content === userText)) {
        history.push({ role: 'user', content: userText });
      }
      history.push({ role: 'assistant', content: cleanReply });
      const trimmed = trimHistoryToBudget();

      const sec = Math.max(0.1, (performance.now() - t0) / 1000);
      self.postMessage({
        type: 'done',
        reqId,
        text: cleanReply,
        tps: (tokenCount / sec).toFixed(1),
        effTemp: effTemp.toFixed(2),
        stopped: !!(stoppingCriteria.interrupted || autoStopped)
      });
      postContextStats(trimmed);
    } catch (err) {
      self.postMessage({
        type: 'gen_error',
        reqId,
        message: '本地推理出错：' + (err && err.message ? err.message : String(err))
      });
    } finally {
      isGenerating = false;
    }
  }
});
