import express from 'express';
import {createServer as createViteServer} from 'vite';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VERCEL_BRIDGE = 'https://cinderella-science.vercel.app';
const PORT = 3000;

const app = express();
app.use(express.json({limit: '10mb'}));

function getAiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

async function proxyJsonToBridge(reqPath: string, body: unknown, timeoutMs = 25000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${VERCEL_BRIDGE}${reqPath}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

app.post('/api/coach', async (req, res) => {
  const payload = req.body ?? {};
  // Try local Gemini Interactions API first if GEMINI_API_KEY is available
  const ai = getAiClient();
  if (ai && payload.requestKind === 'ask_tutor') {
    try {
      const isSealed = Boolean(payload.isSealedExam);
      const sysPrompt = isSealed
        ? `أنت مساعد واجهة تطبيق لآسر (طالب 16 سنة في تالتة إعدادي). آسر حالياً داخل امتحان تجريبي مغلق (Sealed Mirror Exam).
ممنوع منعاً باتاً تشرح أي معلومة دراسية أو تحل أو تلمّح لإجابة أي سؤال في الامتحان!
لو سأل عن زرار أو طريقة استخدام الشاشة، اشرحله بالعامية المصرية القاهرية الذكورية المحترمة باختصار (30 كلمة بالكتير).
لو سأل عن إجابة سؤال في الامتحان، ارفض بهدوء بالعامية المصرية وقوله إن ده امتحان مقفول عشان تقيس مستواك الحقيقي، وبعد ما تسلم الورقة هنراجع كل نقطة سوا.`
        : `أنت أخ كبير وموجه ذكي لآسر (16 سنة، الشهادة الإعدادية لغات — مادة الدراسات الاجتماعية بالعربي).
تكلّم معاه بعامية مصرية قاهرية ذكورية هادية ومحترمة ("بص يا آسر..."). ممنوع الفصحى المتكلفة أو كلام الأطفال.
المصطلحات والأماكن والتواريخ والأسماء التاريخية تفضل بالعربي الرسمي بتاع كتاب الوزارة.
السؤال الحالي عن: ${payload.currentArchetypeTitle || payload.currentScreen || 'الدراسات الاجتماعية'}.
الأزرار الظاهرة على الشاشة: ${Array.isArray(payload.visibleControls) ? payload.visibleControls.join('، ') : 'غير محدد'}.
اشرح له بطريقة مختلفة وأبسط مع مثال واضح أو تشبيه قريب في أقل من 90 كلمة.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: String(payload.question || 'اشرحلي النقطة دي بطريقة أسهل'),
        system_instruction: sysPrompt,
        generation_config: {thinking_level: 'low'},
        store: false,
      });

      const answerAr = interaction.output_text?.trim();
      if (answerAr) {
        return res.json({answerAr, reply: answerAr, source: 'gemini-server'});
      }
    } catch {
      // Fall through to shared Vercel bridge
    }
  }

  // Forward to shared Vercel bridge
  try {
    const upstream = await proxyJsonToBridge('/api/coach', payload, 25000);
    const contentType = upstream.headers.get('content-type') || 'application/json';
    const text = await upstream.text();
    res.status(upstream.status).setHeader('Content-Type', contentType).send(text);
  } catch (err) {
    res.status(502).json({
      error: 'Coach upstream unavailable',
      detail: err instanceof Error ? err.message : 'Network error',
    });
  }
});

app.post('/api/tts', async (req, res) => {
  try {
    const upstream = await proxyJsonToBridge('/api/tts', req.body ?? {}, 90000);
    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status).setHeader('Content-Type', contentType).send(buf);
  } catch (err) {
    res.status(502).json({
      error: 'TTS bridge unavailable',
      detail: err instanceof Error ? err.message : 'Network error',
    });
  }
});

app.post('/api/stt', async (req, res) => {
  try {
    const contentType = req.headers['content-type'] || 'application/json';
    const chunks: Buffer[] = [];
    if (contentType.includes('application/json')) {
      const upstream = await proxyJsonToBridge('/api/stt', req.body ?? {}, 30000);
      const outType = upstream.headers.get('content-type') || 'application/json';
      const text = await upstream.text();
      return res.status(upstream.status).setHeader('Content-Type', outType).send(text);
    }
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const upstream = await fetch(`${VERCEL_BRIDGE}/api/stt`, {
        method: 'POST',
        headers: {'Content-Type': contentType},
        body: Buffer.concat(chunks),
        signal: controller.signal,
      });
      const outType = upstream.headers.get('content-type') || 'application/json';
      const text = await upstream.text();
      res.status(upstream.status).setHeader('Content-Type', outType).send(text);
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    res.status(502).json({
      error: 'STT bridge unavailable',
      detail: err instanceof Error ? err.message : 'Network error',
    });
  }
});

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Project Aser Social Studies server running on http://0.0.0.0:${PORT}`);
  });
}

start();
