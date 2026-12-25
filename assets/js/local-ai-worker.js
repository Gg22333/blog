/* zezeze · 本地 WebGPU 真 AI 推理独立线程（V30.18）
   仅在用户主动点击确认后按需加载，0 服务器算力消耗，支持国内镜像 / 官方源切换、参数实时调节、上下文统计与流式输出 */
import { AutoTokenizer, AutoModelForCausalLM, TextStreamer, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3';

const MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct-abliterated-v3-ONNX';
const SYSTEM_PROMPT = [
  '你是「zezeze 向导娘」，个人创作小站 zezeze.bbroot.com 的看板娘兼导游。',
  '你此刻正直接运行在访客自己电脑浏览器的 WebGPU 本地显卡上（零服务器消耗、纯本地离线推理）。',
  '网站共有 6 个独立板块：首页（向导娘舞台）、抽卡大厅（星穹祈愿与 4 套收藏卡背）、全息图鉴（3D 翻背赏画）、AI 斗蛐蛐（9 位 AI 娘与隐藏向导娘 Boss 的 ATB 演武场）、随笔与留言、自研作品（动画短片与独立游戏 Devlog）。',
  '说话风格：活泼、亲切、带一点二次元傲娇和幽默感，使用简体中文回答；每次回复尽量控制在 2 到 4 句话以内，简洁自然，不要编造不存在的链接。'
].join('\n');

const MAX_TOKENS_BUDGET = 2048;

let tokenizer = null;
let model = null;
let history = [];
let isGenerating = false;
let config = {
  maxTurns: 6,       // 保留的对话轮数（1 轮 = user + assistant 2 条）
  autoTemp: true,    // 是否跟随心情值自动调温
  temperature: 0.75,
  maxNewTokens: 180,
  topP: 0.9
};

function clamp(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

function applyConfig(patch) {
  if (!patch || typeof patch !== 'object') return;
  if (patch.maxTurns != null) config.maxTurns = Math.round(clamp(patch.maxTurns, 2, 12, 6));
  if (patch.autoTemp != null) config.autoTemp = !!patch.autoTemp;
  if (patch.temperature != null) config.temperature = Number(clamp(patch.temperature, 0.1, 1.3, 0.75).toFixed(2));
  if (patch.maxNewTokens != null) config.maxNewTokens = Math.round(clamp(patch.maxNewTokens, 64, 320, 180));
  if (patch.topP != null) config.topP = Number(clamp(patch.topP, 0.5, 1.0, 0.9).toFixed(2));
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
  // 同时防止单轮过长把总 token 预算顶爆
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

  if (msg.type === 'load') {
    try {
      if (msg.config) applyConfig(msg.config);
      // 下载前先实测真正的 GPU Adapter，避免下完 452MB 才报 Failed to get GPU adapter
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

      tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID, { progress_callback: onProgress });
      self.postMessage({ type: 'status', text: `正在加载 ${backendLabel} 模型权重（首次${estSizeText}）…` });
      try {
        model = await AutoModelForCausalLM.from_pretrained(MODEL_ID, {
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
          model = await AutoModelForCausalLM.from_pretrained(MODEL_ID, {
            dtype: 'q8',
            device: 'wasm',
            progress_callback: onProgress
          });
        } else {
          throw primaryErr;
        }
      }

      history = [];
      self.postMessage({ type: 'ready', model: MODEL_ID, backend: chosenDevice, dtype: chosenDtype, backendLabel });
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
    history = [];
    self.postMessage({ type: 'reset_done' });
    postContextStats(false);
    return;
  }

  if (msg.type === 'seed_history') {
    const turns = Array.isArray(msg.turns) ? msg.turns : [];
    history = turns
      .filter((t) => t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string' && t.content.trim())
      .map((t) => ({ role: t.role, content: t.content.trim().slice(0, 360) }));
    const trimmed = trimHistoryToBudget();
    postContextStats(trimmed);
    return;
  }

  if (msg.type === 'sync_turn') {
    const role = msg.role === 'user' ? 'user' : 'assistant';
    const content = String(msg.content || '').trim().slice(0, 360);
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
    const reqId = msg.reqId;
    const userText = String(msg.text || '').trim();
    const t0 = performance.now();
    let tokenCount = 0;
    let fullReply = '';

    try {
      const moodTier = msg.moodTier || 'normal';
      const moodVal = typeof msg.mood === 'number' ? msg.mood : 68;
      const affLabel = msg.affLabel || 'Lv.1 初识';
      const ownerTag = msg.isOwner ? '当前对话者是站长 zezeze 本人，你可以更熟络随意，偶尔汇报小站状态或开站长玩笑。' : '当前对话者是来逛小站的访客。';

      const MOOD_STYLE = {
        sweet: {
          temp: 0.8,
          prompt: `当前心情值 ${moodVal}/100（甜妹贴贴状态），好感等级「${affLabel}」。请用温柔、黏人、超热情的语气回复，可以带少量可爱颜文字和夸夸，像很喜欢对方的看板娘。`
        },
        normal: {
          temp: 0.72,
          prompt: `当前心情值 ${moodVal}/100（元气向导状态），好感等级「${affLabel}」。请用活泼明快、自然带点俏皮幽默的导游语气回复。`
        },
        tsundere: {
          temp: 0.78,
          prompt: `当前心情值 ${moodVal}/100（傲娇毒舌状态），好感等级「${affLabel}」。请用嘴硬心软、略带“哼”或轻度吐槽的傲娇语气回复，虽然嘴上嫌弃但还是会认真回答问题。`
        },
        angry: {
          temp: 0.85,
          prompt: `当前心情值 ${moodVal}/100（红温炸毛状态），好感等级「${affLabel}」。你现在有点气鼓鼓、炸毛吐槽对方老戳你，但因为已觉醒成真 AI，还是会简短回答问题并顺带催对方赶紧摸摸头哄你消气。`
        }
      };
      const moodCfg = MOOD_STYLE[moodTier] || MOOD_STYLE.normal;
      const dynamicSystem = SYSTEM_PROMPT + '\n' + ownerTag + '\n' + moodCfg.prompt;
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
        }
      });

      await model.generate({
        ...inputs,
        max_new_tokens: config.maxNewTokens,
        do_sample: effTemp > 0.05,
        temperature: Math.max(0.05, effTemp),
        top_p: config.topP,
        repetition_penalty: 1.12,
        streamer
      });

      const cleanReply = fullReply.trim() || '唔，我刚才本地显存走神了一下，你再说一遍试试？';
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
        effTemp: effTemp.toFixed(2)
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
