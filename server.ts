import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import {
  generatePersonalizedRoadmap,
  runApplicationAssistant,
  runCareerAgentChat,
  runCareerDiscovery,
  runInterviewTurn,
  runLearningAssistant,
  runProjectAssistant,
  runResumeAnalyzer,
  runSkillGapPlan,
} from './server/geminiService.ts';
import { checkRateLimit } from './server/rateLimiter.ts';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', true);
app.use(compression());
app.use(express.json({ limit: '12mb' }));

// Security Headers Middleware
app.use((_req: Request, res: Response, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  next();
});

const aiRateLimiter = (req: Request, res: Response, next: () => void) => {
  const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
  const { allowed, retryAfter } = checkRateLimit(ip);
  if (!allowed) {
    res.setHeader('Retry-After', String(retryAfter));
    res.status(429).json({
      error: 'Rate limit exceeded. Please wait a moment before sending another AI request.',
      retryAfter,
    });
    return;
  }
  next();
};

app.use('/api/ai', aiRateLimiter);

app.get('/api/health', (_req: Request, res: Response) => {
  const hasKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.trim() !== '' &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  res.json({
    status: 'ok',
    service: 'CareerOS',
    geminiConfigured: hasKey,
    timestamp: new Date().toISOString(),
  });
});

function handleAiError(res: Response, err: unknown) {
  let status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;
  let message = err instanceof Error ? err.message : 'Unexpected server error calling Gemini AI.';
  if (message.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(message) as { error?: { code?: number; message?: string } };
      if (parsed.error?.message) {
        message = parsed.error.message;
      }
      if (typeof parsed.error?.code === 'number') {
        status = parsed.error.code;
      }
    } catch {
      // keep original message
    }
  }
  res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
}

app.post('/api/ai/career-discovery', async (req: Request, res: Response) => {
  try {
    const { profile, answers } = req.body ?? {};
    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Assessment answers are required.' });
      return;
    }
    const result = await runCareerDiscovery({ profile: profile ?? {}, answers });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/roadmap', async (req: Request, res: Response) => {
  try {
    const { targetCareer, profile, dailyHours } = req.body ?? {};
    if (!targetCareer || typeof targetCareer !== 'string') {
      res.status(400).json({ error: 'targetCareer is required.' });
      return;
    }
    const result = await generatePersonalizedRoadmap({
      targetCareer: targetCareer.slice(0, 120),
      profile: profile ?? {},
      dailyHours: typeof dailyHours === 'number' ? dailyHours : 2,
    });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/learning', async (req: Request, res: Response) => {
  try {
    const { mode, topic, difficulty, inputText, weakAreas, dailyHours } = req.body ?? {};
    if (!mode || !topic) {
      res.status(400).json({ error: 'mode and topic are required.' });
      return;
    }
    const result = await runLearningAssistant({
      mode: String(mode),
      topic: String(topic).slice(0, 200),
      difficulty: String(difficulty || 'Beginner'),
      inputText: inputText ? String(inputText).slice(0, 8000) : undefined,
      weakAreas: Array.isArray(weakAreas) ? weakAreas.slice(0, 20).map(String) : [],
      dailyHours: typeof dailyHours === 'number' ? dailyHours : 2,
    });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/skill-gap', async (req: Request, res: Response) => {
  try {
    const { targetCareer, targetRole, currentSkills, jobDescription, localAnalysis } = req.body ?? {};
    if (!targetCareer) {
      res.status(400).json({ error: 'targetCareer is required.' });
      return;
    }
    const result = await runSkillGapPlan({
      targetCareer: String(targetCareer).slice(0, 120),
      targetRole: String(targetRole || targetCareer).slice(0, 120),
      currentSkills: Array.isArray(currentSkills) ? currentSkills.slice(0, 60) : [],
      jobDescription: jobDescription ? String(jobDescription).slice(0, 6000) : undefined,
      localAnalysis: localAnalysis ?? {},
    });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/projects', async (req: Request, res: Response) => {
  try {
    const { action, careerGoal, skillLevel, techPreferences, projectDetails, question } = req.body ?? {};
    if (!action) {
      res.status(400).json({ error: 'action is required.' });
      return;
    }
    const result = await runProjectAssistant({
      action,
      careerGoal: String(careerGoal || 'Full Stack Developer').slice(0, 120),
      skillLevel: String(skillLevel || 'Intermediate').slice(0, 40),
      techPreferences: String(techPreferences || 'React, TypeScript, Node.js').slice(0, 200),
      projectDetails,
      question: question ? String(question).slice(0, 2000) : undefined,
    });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/opportunities', async (req: Request, res: Response) => {
  try {
    const { opportunity, profile, customQuestion } = req.body ?? {};
    if (!opportunity) {
      res.status(400).json({ error: 'opportunity is required.' });
      return;
    }
    const result = await runApplicationAssistant({
      opportunity,
      profile: profile ?? {},
      customQuestion: customQuestion ? String(customQuestion).slice(0, 1000) : undefined,
    });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/resume-analyze', async (req: Request, res: Response) => {
  try {
    const { resumeText, resumeData, jobDescription, pdfBase64 } = req.body ?? {};
    if (!resumeText && !resumeData && !pdfBase64) {
      res.status(400).json({ error: 'Provide resume text, structured resume data, or a PDF file.' });
      return;
    }
    const result = await runResumeAnalyzer({
      resumeText: resumeText ? String(resumeText).slice(0, 15000) : undefined,
      resumeData,
      jobDescription: jobDescription ? String(jobDescription).slice(0, 8000) : undefined,
      pdfBase64: pdfBase64 ? String(pdfBase64) : undefined,
    });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/interview', async (req: Request, res: Response) => {
  try {
    const {
      action,
      role,
      experienceLevel,
      category,
      difficulty,
      questionIndex,
      totalQuestions,
      history,
      currentQuestion,
      currentAnswer,
    } = req.body ?? {};
    if (!action || !role) {
      res.status(400).json({ error: 'action and role are required.' });
      return;
    }
    const result = await runInterviewTurn({
      action,
      role: String(role).slice(0, 120),
      experienceLevel: String(experienceLevel || 'Student / Fresher'),
      category: String(category || 'Technical'),
      difficulty: String(difficulty || 'Intermediate'),
      questionIndex: Number(questionIndex || 1),
      totalQuestions: Number(totalQuestions || 4),
      history: Array.isArray(history) ? history.slice(0, 15) : [],
      currentQuestion: currentQuestion ? String(currentQuestion).slice(0, 1500) : undefined,
      currentAnswer: currentAnswer ? String(currentAnswer).slice(0, 5000) : undefined,
    });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/agent', async (req: Request, res: Response) => {
  try {
    const { message, conversation, studentContext } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'message is required.' });
      return;
    }
    const result = await runCareerAgentChat({
      message: message.slice(0, 2500),
      conversation: Array.isArray(conversation) ? conversation.slice(-10) : [],
      studentContext: studentContext ?? {},
    });
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          } else if (filePath.match(/\.(js|css|webp|avif|png|jpg|jpeg|woff2|woff|ttf|svg)$/)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
