import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, Loader2, MessageSquare, Send, X } from 'lucide-react';
import { useCareerData } from '../../context/CareerDataContext';
import { callCareerAi } from '../../lib/aiClient';

interface AgentMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actionableSteps?: string[];
  suggestedModuleRoute?: string;
  suggestedModuleLabel?: string;
}

const QUICK_PROMPTS = [
  'What skills should I learn next?',
  'Give me today’s career task.',
  'Review my resume bullets for ATS',
  'Prep me for a technical mock interview',
  'Suggest three projects for my level.',
];

export function CareerAgentWidget() {
  const navigate = useNavigate();
  const {
    profile,
    roadmapStages,
    projects,
    applications,
    resumes,
    interviews,
    learningHours,
    readiness,
    gamification,
    weakAreas,
  } = useCareerData();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [messages, setMessages] = useState<AgentMsg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi ${profile.fullName.split(' ')[0]} — I’m CareerOS AI, your personal career agent. Your Career Readiness Score is ${readiness.total}/100 for ${profile.targetCareer}. Ask me anything about your next skill, roadmap, projects, resume, or interviews.`,
      actionableSteps: [readiness.nextHighestImpactAction],
    },
  ]);

  const sendPrompt = async (promptText: string, isRetry = false) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: AgentMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextMessages = isRetry ? messages : [...messages, userMsg];
    if (!isRetry) {
      setMessages(nextMessages);
    }
    setLastPrompt(trimmed);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const activeResume = resumes[0];
      const upcomingTasks = roadmapStages
        .flatMap((st) =>
          st.tasks
            .filter((t) => !t.completed)
            .map((t) => `${st.title}: ${t.title}`)
        )
        .slice(0, 5);

      const studentContext = {
        name: profile.fullName,
        college: profile.college,
        academicYear: profile.academicYear,
        targetCareer: profile.targetCareer,
        desiredJobRole: profile.careerGoals.desiredJobRole,
        skills: profile.skills,
        readinessScore: readiness.total,
        readinessFactors: readiness.factors,
        gamification: {
          level: gamification.level,
          levelTitle: gamification.levelTitle,
          totalXp: gamification.totalXp,
          unlockedBadges: gamification.badges.filter((b) => b.unlocked).length,
          completedWeeklyChallenges: gamification.weeklyChallenges.filter((c) => c.completed).length,
        },
        upcomingTasks,
        roadmapProgress: roadmapStages.map((s) => ({
          title: s.title,
          status: s.status,
          completedTasks: s.tasks.filter((t) => t.completed).length,
          totalTasks: s.tasks.length,
        })),
        projects: projects.map((p) => ({ title: p.title, status: p.status, techStack: p.techStack })),
        applicationsCount: applications.length,
        applicationStatuses: applications.map((a) => `${a.opportunityTitle} (${a.status})`),
        resumeSkills: activeResume?.skills ?? [],
        learningHours,
        weakAreas,
        interviewsCompleted: interviews.length,
      };

      const data = await callCareerAi<{
        reply: string;
        actionableSteps?: string[];
        suggestedModuleRoute?: string;
        suggestedModuleLabel?: string;
      }>('/api/ai/agent', {
        message: trimmed,
        conversation: nextMessages.map((m) => ({ role: m.role, text: m.text })),
        studentContext,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          actionableSteps: data.actionableSteps,
          suggestedModuleRoute: data.suggestedModuleRoute,
          suggestedModuleLabel: data.suggestedModuleLabel,
        },
      ]);
      setLastPrompt(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach CareerOS AI Agent.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 no-print">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open CareerOS AI Career Agent"
          className="inline-flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl bg-[#7C5CFC] text-white font-medium text-xs sm:text-sm shadow-xl shadow-[#7C5CFC]/25 hover:bg-[#6B48F5] transition-all cursor-pointer"
        >
          <Bot className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline whitespace-nowrap">CareerOS AI Agent</span>
          <span className="sm:hidden whitespace-nowrap">AI Agent</span>
        </button>
      ) : (
        <section
          aria-label="CareerOS AI Career Agent"
          className="w-[calc(100vw-2rem)] sm:w-[410px] h-[540px] max-h-[82vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#111A2E] shadow-2xl overflow-hidden"
        >
          <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#7C5CFC]/15 text-[#7C5CFC] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  CareerOS AI
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  Personal Career Agent · {profile.targetCareer}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close CareerOS AI Agent"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#7C5CFC] text-white'
                      : 'bg-slate-100 dark:bg-[#172238] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  {msg.actionableSteps && msg.actionableSteps.length > 0 && (
                    <ul className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700/70 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {msg.actionableSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-[#22D3EE] font-mono">0{i + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {msg.suggestedModuleRoute && msg.suggestedModuleRoute.startsWith('/') && (
                    <button
                      type="button"
                      onClick={() => {
                        navigate(msg.suggestedModuleRoute!);
                        setOpen(false);
                      }}
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[#7C5CFC] dark:text-[#22D3EE] hover:underline"
                    >
                      <span>{msg.suggestedModuleLabel || 'Open module'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7C5CFC]" />
                <span>Analyzing your career context...</span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300 flex items-center justify-between gap-2">
                <span>{error}</span>
                {lastPrompt && (
                  <button
                    type="button"
                    onClick={() => sendPrompt(lastPrompt, true)}
                    className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 font-medium shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1020]/50 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendPrompt(q)}
                className="text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#7C5CFC] hover:text-[#7C5CFC] dark:hover:text-[#22D3EE] whitespace-nowrap shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-[#111A2E]"
          >
            <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask CareerOS AI anything..."
              aria-label="Message CareerOS AI Agent"
              className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to CareerOS AI"
              className="p-2 rounded-lg bg-[#7C5CFC] text-white disabled:opacity-40 hover:bg-[#6A48F5] transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
