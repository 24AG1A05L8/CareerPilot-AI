import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ExternalLink,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { LEARNING_RESOURCES } from '../data/demoData';
import { callCareerAi } from '../lib/aiClient';
import type { SkillLevel } from '../types/career';

const CATEGORIES = [
  'All',
  'Programming',
  'Web Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Cloud Computing',
  'Database Management',
  'Communication',
  'Aptitude',
  'Interview Preparation',
] as const;

const AI_MODES = [
  { id: 'tutor', label: 'AI Tutor' },
  { id: 'eli5', label: 'Explain Like Beginner' },
  { id: 'code_explainer', label: 'Code Explainer' },
  { id: 'practice_questions', label: 'Practice Questions' },
  { id: 'quiz', label: 'AI Quiz' },
  { id: 'study_plan', label: 'Study Plan' },
  { id: 'weak_areas', label: 'Weak Area Coach' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'summarizer', label: 'Note Summarizer' },
] as const;

interface LearningAiResponse {
  title: string;
  explanation: string;
  keyPoints?: string[];
  quizQuestions?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  flashcards?: { front: string; back: string }[];
  studyPlanDays?: { day: string; focus: string; task: string; duration: string }[];
}

export default function LearningPage() {
  const {
    profile,
    bookmarkedResources,
    toggleBookmarkResource,
    weakAreas,
    logLearningActivity,
    pushToast,
  } = useCareerData();

  const [category, setCategory] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | SkillLevel>('All');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  // AI Learning Studio state
  const [aiMode, setAiMode] = useState<string>('tutor');
  const [topic, setTopic] = useState('PostgreSQL Indexing & Query Optimization');
  const [difficulty, setDifficulty] = useState<SkillLevel>('Intermediate');
  const [inputText, setInputText] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<LearningAiResponse | null>(null);

  // Quiz & flashcard interaction state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});

  const filteredResources = LEARNING_RESOURCES.filter((res) => {
    if (category !== 'All' && res.category !== category) return false;
    if (difficultyFilter !== 'All' && res.difficulty !== difficultyFilter) return false;
    if (onlyBookmarked && !bookmarkedResources.includes(res.id)) return false;
    return true;
  });

  const handleRunAi = async () => {
    if (!topic.trim()) {
      pushToast({ title: 'Enter a topic or paste notes/code first', tone: 'warning' });
      return;
    }
    setLoadingAi(true);
    setAiError(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setFlippedCards({});

    try {
      const data = await callCareerAi<LearningAiResponse>('/api/ai/learning', {
        mode: aiMode,
        topic: topic.trim(),
        difficulty,
        inputText: inputText.trim() || undefined,
        weakAreas,
        dailyHours: profile.learningPrefs.dailyHours,
      });
      setAiResponse(data);
      await logLearningActivity(0.5, `Studied "${topic.trim()}" via ${aiMode}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Learning AI failed.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleGradeQuiz = async () => {
    if (!aiResponse?.quizQuestions) return;
    setQuizSubmitted(true);
    const wrongCount = aiResponse.quizQuestions.filter(
      (q, i) => selectedAnswers[i] !== q.correctIndex
    ).length;
    const scorePct = Math.round(
      ((aiResponse.quizQuestions.length - wrongCount) / aiResponse.quizQuestions.length) * 100
    );
    const detectedWeak = wrongCount > 0 ? [`${topic.trim()} (${scorePct}% quiz)`] : undefined;
    await logLearningActivity(0.5, `Scored ${scorePct}% on ${topic} quiz`, detectedWeak);
    pushToast({
      title: `Quiz graded: ${scorePct}%`,
      message: wrongCount > 0 ? 'Added topic to Weak Areas for targeted review.' : 'Strong mastery!',
      tone: wrongCount > 0 ? 'info' : 'success',
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          AI Learning & Upskilling Hub
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Interactive AI Tutor, Code Explainer, MCQ Quizzes with weak-area detection, Flashcards, and curated documentation.
        </p>
      </div>

      {/* AI Learning Workbench */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#7C5CFC]" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              AI Learning Studio
            </h2>
          </div>
          {weakAreas.length > 0 && (
            <p className="text-xs text-amber-500">
              Detected Weak Areas: {weakAreas.slice(0, 3).join(' · ')}
            </p>
          )}
        </div>

        {/* Mode Selector */}
        <div className="flex flex-wrap gap-1.5">
          {AI_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setAiMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                aiMode === m.id
                  ? 'bg-[#7C5CFC] text-white'
                  : 'bg-slate-100 dark:bg-[#172238] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-12 gap-4">
          <div className="md:col-span-8">
            <label htmlFor="learn-topic" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Topic or Learning Goal
            </label>
            <input
              id="learn-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., React useEffect cleanup, Binary Search, Docker multi-stage builds"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div className="md:col-span-4">
            <label htmlFor="learn-diff" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Difficulty Level
            </label>
            <select
              id="learn-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as SkillLevel)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        {(aiMode === 'code_explainer' || aiMode === 'summarizer' || aiMode === 'tutor') && (
          <div>
            <label htmlFor="learn-extra" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              {aiMode === 'code_explainer'
                ? 'Paste Code Snippet to Explain Line-by-Line'
                : aiMode === 'summarizer'
                ? 'Paste Study Notes or Documentation Excerpt'
                : 'Optional Specific Question or Context'}
            </label>
            <textarea
              id="learn-extra"
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste code, notes, or your question here..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm font-mono"
            />
          </div>
        )}

        <div className="flex items-center justify-end">
          <button
            type="button"
            disabled={loadingAi}
            onClick={handleRunAi}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer"
          >
            {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{loadingAi ? 'Generating...' : 'Generate Learning Session'}</span>
          </button>
        </div>

        {aiError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500 dark:text-rose-300">
            {aiError}
          </div>
        )}

        {aiResponse && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-5 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {aiResponse.title}
              </h3>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {aiResponse.explanation}
              </p>
            </div>

            {aiResponse.keyPoints && aiResponse.keyPoints.length > 0 && (
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {aiResponse.keyPoints.map((kp, i) => (
                  <li key={i}>{kp}</li>
                ))}
              </ul>
            )}

            {/* Interactive Quiz */}
            {aiResponse.quizQuestions && aiResponse.quizQuestions.length > 0 && (
              <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-700">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Interactive Practice Quiz
                </h4>
                {aiResponse.quizQuestions.map((q, qi) => (
                  <div key={qi} className="space-y-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {qi + 1}. {q.question}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => {
                        const chosen = selectedAnswers[qi] === oi;
                        const isRight = q.correctIndex === oi;
                        let cls =
                          'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300';
                        if (quizSubmitted) {
                          if (isRight) cls = 'border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E]';
                          else if (chosen) cls = 'border-rose-500 bg-rose-500/15 text-rose-400';
                        } else if (chosen) {
                          cls = 'border-[#7C5CFC] bg-[#7C5CFC]/15 text-slate-900 dark:text-white';
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => setSelectedAnswers((p) => ({ ...p, [qi]: oi }))}
                            className={`text-left px-3 py-2 rounded-lg border text-xs ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Explanation: {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
                {!quizSubmitted && (
                  <button
                    type="button"
                    onClick={handleGradeQuiz}
                    className="px-4 py-2 rounded-xl bg-[#22C55E] text-slate-950 font-semibold text-xs hover:opacity-90"
                  >
                    Submit & Grade Quiz
                  </button>
                )}
              </div>
            )}

            {/* Flashcards */}
            {aiResponse.flashcards && aiResponse.flashcards.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                {aiResponse.flashcards.map((fc, idx) => {
                  const flipped = Boolean(flippedCards[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFlippedCards((p) => ({ ...p, [idx]: !flipped }))}
                      className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] hover:border-[#22D3EE] transition-colors min-h-[110px] flex flex-col justify-between cursor-pointer"
                    >
                      <span className="text-[11px] font-mono text-[#22D3EE]">
                        {flipped ? 'Answer' : 'Prompt · Click to flip'}
                      </span>
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 mt-2">
                        {flipped ? fc.back : fc.front}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Study Plan */}
            {aiResponse.studyPlanDays && aiResponse.studyPlanDays.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                {aiResponse.studyPlanDays.map((d, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#22D3EE] mr-2">{d.day}</span>
                      <span className="font-medium text-slate-900 dark:text-white">{d.focus}:</span>{' '}
                      <span className="text-slate-600 dark:text-slate-300">{d.task}</span>
                    </div>
                    <span className="font-mono text-slate-400">{d.duration}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Curated Course & Resource Discovery */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#22D3EE]" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Resource & Documentation Library
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter resources by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-xs"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              aria-label="Filter resources by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-xs"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyBookmarked((b) => !b)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
                onlyBookmarked
                  ? 'border-[#7C5CFC] bg-[#7C5CFC]/15 text-[#7C5CFC] dark:text-white'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Bookmarks ({bookmarkedResources.length})
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredResources.map((res) => {
            const bookmarked = bookmarkedResources.includes(res.id);
            return (
              <div
                key={res.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {res.category} · {res.format} · {res.difficulty} · {res.duration}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-1.5">
                    {res.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {res.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => toggleBookmarkResource(res.id)}
                    aria-label={bookmarked ? `Remove ${res.title} bookmark` : `Bookmark ${res.title}`}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                      bookmarked ? 'text-[#7C5CFC] dark:text-[#22D3EE]' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{bookmarked ? 'Bookmarked' : 'Save'}</span>
                  </button>

                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#7C5CFC] dark:text-[#22D3EE] hover:underline"
                  >
                    <span>Open Resource</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
