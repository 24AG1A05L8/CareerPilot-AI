import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Info,
  Loader2,
  Mic,
  MicOff,
  Play,
  Send,
} from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { callCareerAi } from '../lib/aiClient';
import type { InterviewRecord, SkillLevel } from '../types/career';

type InterviewCategory =
  | 'Technical'
  | 'HR'
  | 'Behavioral'
  | 'Coding'
  | 'Aptitude'
  | 'Company-Specific';

interface TurnFeedback {
  question: string;
  answer: string;
  score: number;
  communicationScore: number;
  technicalScore: number;
  relevanceScore: number;
  structureScore: number;
  observableClarityNote: string;
  strengths: string[];
  weaknesses: string[];
  improvedAnswer: string;
  practiceTopics: string[];
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function InterviewPage() {
  const { profile, interviews, addInterviewRecord, pushToast } = useCareerData();

  const [role, setRole] = useState(profile.targetCareer);
  const [experienceLevel, setExperienceLevel] = useState('Student / Fresher');
  const [category, setCategory] = useState<InterviewCategory>('Technical');
  const [difficulty, setDifficulty] = useState<SkillLevel>('Intermediate');
  const [totalQuestions, setTotalQuestions] = useState(3);

  const [sessionActive, setSessionActive] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(1);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [focusArea, setFocusArea] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [history, setHistory] = useState<TurnFeedback[]>([]);
  const [lastFeedback, setLastFeedback] = useState<TurnFeedback | null>(null);
  const [finalReport, setFinalReport] = useState<InterviewRecord | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        parts.push(event.results[i][0].transcript);
      }
      setAnswerText((prev) => `${prev} ${parts.join(' ')}`.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const fetchNextQuestion = async (
    nextIdx: number,
    prevHistory: { question: string; answer: string; score?: number }[]
  ) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await callCareerAi<{ question: string; focusArea?: string }>('/api/ai/interview', {
        action: 'next_question',
        role,
        experienceLevel,
        category,
        difficulty,
        questionIndex: nextIdx,
        totalQuestions,
        history: prevHistory,
      });
      setCurrentQuestion(res.question);
      setFocusArea(res.focusArea || category);
      setCurrentIndex(nextIdx);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load interview question.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartSession = async () => {
    setSessionActive(true);
    setHistory([]);
    setLastFeedback(null);
    setFinalReport(null);
    setAnswerText('');
    await fetchNextQuestion(1, []);
  };

  const handleSubmitAnswer = async () => {
    if (!answerText.trim() || loading) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }
    setLoading(true);
    setErrorMsg(null);

    try {
      const evalRes = await callCareerAi<{
        score: number;
        communicationScore: number;
        technicalScore: number;
        relevanceScore: number;
        structureScore: number;
        observableClarityNote: string;
        strengths: string[];
        weaknesses: string[];
        improvedAnswer: string;
        practiceTopics: string[];
      }>('/api/ai/interview', {
        action: 'evaluate_answer',
        role,
        experienceLevel,
        category,
        difficulty,
        questionIndex: currentIndex,
        totalQuestions,
        history: history.map((h) => ({ question: h.question, answer: h.answer, score: h.score })),
        currentQuestion,
        currentAnswer: answerText.trim(),
      });

      const entry: TurnFeedback = {
        question: currentQuestion,
        answer: answerText.trim(),
        score: evalRes.score ?? 75,
        communicationScore: evalRes.communicationScore ?? 75,
        technicalScore: evalRes.technicalScore ?? 75,
        relevanceScore: evalRes.relevanceScore ?? 75,
        structureScore: evalRes.structureScore ?? 75,
        observableClarityNote: evalRes.observableClarityNote ?? '',
        strengths: evalRes.strengths ?? [],
        weaknesses: evalRes.weaknesses ?? [],
        improvedAnswer: evalRes.improvedAnswer ?? '',
        practiceTopics: evalRes.practiceTopics ?? [],
      };

      const nextHistory = [...history, entry];
      setHistory(nextHistory);
      setLastFeedback(entry);
      setAnswerText('');

      if (currentIndex >= totalQuestions) {
        const avg = (arr: number[]) =>
          Math.round(arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length));
        const report: InterviewRecord = {
          id: `int-${Date.now()}`,
          role,
          category,
          difficulty,
          questionsCount: totalQuestions,
          overallScore: avg(nextHistory.map((x) => x.score)),
          communicationScore: avg(nextHistory.map((x) => x.communicationScore)),
          technicalScore: avg(nextHistory.map((x) => x.technicalScore)),
          relevanceScore: avg(nextHistory.map((x) => x.relevanceScore)),
          structureScore: avg(nextHistory.map((x) => x.structureScore)),
          strengths: Array.from(new Set(nextHistory.flatMap((x) => x.strengths))).slice(0, 4),
          improvements: Array.from(new Set(nextHistory.flatMap((x) => x.weaknesses))).slice(0, 4),
          practiceTopics: Array.from(new Set(nextHistory.flatMap((x) => x.practiceTopics))).slice(0, 5),
          createdAt: new Date().toISOString().slice(0, 10),
        };
        setFinalReport(report);
        setSessionActive(false);
        await addInterviewRecord(report);
        pushToast({ title: `Interview Report Ready (${report.overallScore}/100)`, tone: 'success' });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not evaluate answer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          AI Interview Preparation Studio
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Practice one-question-at-a-time Technical, HR, Behavioral, Coding, and Aptitude interviews with transparent rubric feedback.
        </p>
      </div>

      {/* Transparency note */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111A2E] px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
        <span>
          Evaluations score observable response structure, technical accuracy, and specificity—never claiming to infer hidden personality traits from text alone.
        </span>
      </div>

      {/* Session Configuration */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="int-role" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Target Role
            </label>
            <input
              id="int-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
          <div>
            <label htmlFor="int-exp" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Experience Level
            </label>
            <select
              id="int-exp"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option>Student / Fresher</option>
              <option>Internship Candidate</option>
              <option>Entry-Level (0–1 yr)</option>
            </select>
          </div>
          <div>
            <label htmlFor="int-cat" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Interview Category
            </label>
            <select
              id="int-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as InterviewCategory)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="Technical">Technical</option>
              <option value="HR">HR</option>
              <option value="Behavioral">Behavioral</option>
              <option value="Coding">Coding</option>
              <option value="Aptitude">Aptitude</option>
              <option value="Company-Specific">Company-Specific</option>
            </select>
          </div>
          <div>
            <label htmlFor="int-diff" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Difficulty
            </label>
            <select
              id="int-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as SkillLevel)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label htmlFor="int-count" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Questions
            </label>
            <select
              id="int-count"
              value={totalQuestions}
              onChange={(e) => setTotalQuestions(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs font-mono"
            >
              <option value={3}>3 Questions</option>
              <option value={4}>4 Questions</option>
              <option value={5}>5 Questions</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleStartSession}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer"
        >
          <Play className="w-4 h-4" />
          <span>{sessionActive ? 'Restart Mock Interview' : 'Start AI Mock Interview'}</span>
        </button>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            {errorMsg}
          </div>
        )}
      </section>

      {/* Active Interview Question & Answer Box */}
      {sessionActive && currentQuestion && (
        <section className="rounded-2xl border border-[#7C5CFC]/40 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">
              Question {currentIndex} of {totalQuestions} · {focusArea}
            </span>
            <span>{speechSupported ? 'Voice + Text supported' : 'Text mode'}</span>
          </div>

          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-snug">
            {currentQuestion}
          </h2>

          <textarea
            rows={5}
            aria-label="Your interview answer"
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Type your structured answer here (or use Voice Dictation if supported)..."
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            {speechSupported ? (
              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                  listening
                    ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{listening ? 'Stop Voice Input' : 'Answer with Voice'}</span>
              </button>
            ) : (
              <span className="text-xs text-slate-400">Text input active</span>
            )}

            <div className="flex items-center gap-2">
              {lastFeedback && history.length === currentIndex && currentIndex < totalQuestions && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    fetchNextQuestion(
                      currentIndex + 1,
                      history.map((h) => ({ question: h.question, answer: h.answer, score: h.score }))
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#22D3EE] text-slate-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  Next Question →
                </button>
              )}

              <button
                type="button"
                disabled={loading || !answerText.trim()}
                onClick={handleSubmitAnswer}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs sm:text-sm font-medium hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{loading ? 'Evaluating...' : 'Submit Answer'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Last Question Feedback */}
      {lastFeedback && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Answer Evaluation
            </h3>
            <span className="font-mono text-base font-bold text-[#22C55E] tabular-nums">
              {lastFeedback.score}/100
            </span>
          </div>
          {lastFeedback.observableClarityNote && (
            <p className="text-slate-600 dark:text-slate-300">{lastFeedback.observableClarityNote}</p>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-4 space-y-1">
              <p className="font-semibold text-[#22C55E]">Strengths</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                {lastFeedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-4 space-y-1">
              <p className="font-semibold text-[#F59E0B]">Areas to Improve</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                {lastFeedback.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-4">
            <p className="font-semibold text-[#22D3EE] mb-1">Suggested Improved Answer</p>
            <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
              {lastFeedback.improvedAnswer}
            </p>
          </div>
        </section>
      )}

      {/* Final Interview Report */}
      {finalReport && (
        <section className="rounded-2xl border border-[#22C55E]/40 bg-white dark:bg-[#111A2E] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#22C55E]" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Final Interview Report · {finalReport.role}
              </h2>
            </div>
            <span className="font-mono text-2xl font-bold text-[#22C55E] tabular-nums">
              {finalReport.overallScore}/100
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
            <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-3">
              <p className="text-slate-400">Communication</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{finalReport.communicationScore}%</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-3">
              <p className="text-slate-400">Technical Accuracy</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{finalReport.technicalScore}%</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-3">
              <p className="text-slate-400">Relevance</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{finalReport.relevanceScore}%</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-3">
              <p className="text-slate-400">Answer Structure</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{finalReport.structureScore}%</p>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Suggested Practice Topics: {finalReport.practiceTopics.join(' · ')}
          </p>
        </section>
      )}

      {/* Past Mock Interview History */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Completed Interview Sessions ({interviews.length})
        </h2>
        <div className="space-y-2.5">
          {interviews.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] px-4 py-3 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {item.role} · {item.category} ({item.difficulty})
                </p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                  {item.createdAt} · Focus: {item.practiceTopics.slice(0, 3).join(', ')}
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-[#22D3EE] tabular-nums">
                {item.overallScore}/100
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
