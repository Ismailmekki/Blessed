import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Audio TTS requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Charon', 'Fenrir', 'Kore', 'Puck', 'Zephyr']);

interface CachedAudio {
  buffer: Buffer;
  mimeType: string;
}

const ttsCache = new Map<string, CachedAudio>();
const MAX_CACHE_ENTRIES = 80;

function setCachedAudio(key: string, value: CachedAudio): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, value);
}

const app = express();
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const body = req.body as { text?: unknown; voice?: unknown; cacheKey?: unknown };
    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
    const requestedVoice = typeof body?.voice === 'string' ? body.voice : 'Charon';
    const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Charon';
    const clientKey = typeof body?.cacheKey === 'string' ? body.cacheKey.slice(0, 120) : '';

    if (!rawText) {
      res.status(400).json({ error: 'النص المطلوب قراءته فارغ.' });
      return;
    }

    if (rawText.length > 3200) {
      res.status(400).json({ error: 'النص أطول من الحد المسموح للقراءة دفعة واحدة.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'خدمة القراءة الصوتية للأدعية غير مفعلة حالياً.' });
      return;
    }

    const cacheKey = clientKey ? `${voice}:${clientKey}` : `${voice}:${rawText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', cached.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached.buffer);
      return;
    }

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: rawText,
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Calm, reverent, measured Classical Arabic recitation suitable for Islamic supplications and prayers, with clear articulation of diacritics and gentle pauses.',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'ar-EG',
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'لم يتم إرجاع ملف صوتي من خدمة التوليد.' });
      return;
    }

    const mimeType = audio.mime_type || 'audio/wav';
    const wavBuffer = Buffer.from(audio.data, 'base64');
    setCachedAudio(cacheKey, { buffer: wavBuffer, mimeType });

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(wavBuffer);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[TTS error]', message);
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({ error: 'تم تجاوز حد الطلبات الصوتية مؤقتاً. يرجى المحاولة بعد قليل.' });
      return;
    }
    res.status(500).json({ error: 'تعذر توليد القراءة الصوتية للدعاء في الوقت الحالي.' });
  }
});

async function startServer(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Vite 8 still emits transport.connect(...) inside /@vite/client even when
    // hmr: false and ws: false. Neutralize only that connection call so all
    // client exports (updateStyle, removeStyle, createHotContext, etc.) stay
    // intact with zero failing WebSocket errors behind the preview proxy.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled */',
        );
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
