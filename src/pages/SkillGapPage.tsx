import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, ExternalLink, Info, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { CAREER_TRACKS, LEARNING_RESOURCES } from '../data/demoData';
import { callCareerAi } from '../lib/aiClient';
import type { SkillEntry, SkillLevel } from '../types/career';
import { analyzeSkillGapLocal } from '../utils/careerScoring';

interface AiSkillGapResponse {
  executiveSummary: string;
  extractedJobSkills: string[];
  priorityPlan: {
    skill: string;
    priority: string;
    estimatedHours: string;
    practiceTask: string;
    resourceSuggestion: string;
  }[];
  recommendedProjects: {
    title: string;
    skillsCovered: string[];
    outcome: string;
  }[];
}

export default function SkillGapPage() {
  const { profile, updateSkills, logLearningActivity, pushToast } = useCareerData();

  const [targetCareer, setTargetCareer] = useState(profile.targetCareer);
  const [targetRole, setTargetRole] = useState(profile.careerGoals.desiredJobRole);
  const [jobDescription, setJobDescription] = useState('');
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProf, setNewSkillProf] = useState(50);

  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<AiSkillGapResponse | null>(null);

  const extractedFromJd = useMemo(() => {
    if (!jobDescription.trim()) return [];
    const keywords = [
      'TypeScript',
      'React',
      'Node.js',
      'Python',
      'SQL',
      'Docker',
      'Kubernetes',
      'GraphQL',
      'PyTorch',
      'Terraform',
      'OWASP',
      'AWS',
      'GCP',
    ];
    return keywords.filter((kw) => jobDescription.toLowerCase().includes(kw.toLowerCase()));
  }, [jobDescription]);

  const gapAnalysis = useMemo(
    () => analyzeSkillGapLocal(profile.skills, targetCareer, extractedFromJd),
    [extractedFromJd, profile.skills, targetCareer]
  );

  const matchedResources = useMemo(() => {
    const gapTerms = [
      ...gapAnalysis.missingSkills.map((item) => item.skill),
      ...gapAnalysis.developingSkills.map((item) => item.skill),
      targetCareer,
    ].map((t) => t.toLowerCase());

    const scored = LEARNING_RESOURCES.map((res) => {
      const hay = `${res.title} ${res.category} ${res.description}`.toLowerCase();
      let score = 0;
      for (const term of gapTerms) {
        const tokens = term.split(/[\s/&]+/).filter((w) => w.length > 2);
        if (tokens.some((tok) => hay.includes(tok))) score += 1;
      }
      return { res, score };
    }).sort((a, b) => b.score - a.score);

    return scored.slice(0, 4).map((x) => x.res);
  }, [gapAnalysis.developingSkills, gapAnalysis.missingSkills, targetCareer]);

  const chartData = useMemo(
    () =>
      gapAnalysis.allItems.map((item) => ({
        skill: item.skill.length > 14 ? `${item.skill.slice(0, 13)}…` : item.skill,
        Current: item.currentProficiency,
        Target: item.targetProficiency,
      })),
    [gapAnalysis.allItems]
  );

  const handleSkillProfChange = async (name: string, nextVal: number) => {
    const level: SkillLevel = nextVal >= 75 ? 'Advanced' : nextVal >= 45 ? 'Intermediate' : 'Beginner';
    const next = profile.skills.map((s) =>
      s.name === name ? { ...s, proficiency: nextVal, level } : s
    );
    await updateSkills(next);
  };

  const handleQuickAddGapSkill = async (skillName: string) => {
    const existing = profile.skills.find(
      (s) => s.name.toLowerCase() === skillName.toLowerCase()
    );
    if (existing) {
      const boosted = Math.min(100, existing.proficiency + 15);
      const ok = await updateSkills(
        profile.skills.map((s) =>
          s.name.toLowerCase() === skillName.toLowerCase()
            ? {
                ...s,
                proficiency: boosted,
                level: boosted >= 75 ? 'Advanced' : boosted >= 45 ? 'Intermediate' : 'Beginner',
              }
            : s
        )
      );
      if (ok) {
        pushToast({ title: `Updated ${skillName} to ${boosted}%`, tone: 'success' });
      }
      return;
    }

    const ok = await updateSkills([
      ...profile.skills,
      { name: skillName, category: 'Technical', proficiency: 35, level: 'Beginner' },
    ]);
    if (ok) {
      pushToast({ title: `Added ${skillName} at 35%`, tone: 'success' });
    }
  };

  const handleAddSkill = async () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (profile.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      pushToast({ title: 'Skill already in your profile', tone: 'info' });
      return;
    }
    const clampedProf = Math.min(100, Math.max(0, Number(newSkillProf) || 0));
    const level: SkillLevel =
      clampedProf >= 75 ? 'Advanced' : clampedProf >= 45 ? 'Intermediate' : 'Beginner';
    const next: SkillEntry[] = [
      ...profile.skills,
      { name: trimmed, category: 'Technical', proficiency: clampedProf, level },
    ];
    const ok = await updateSkills(next);
    if (ok) {
      setNewSkillName('');
      pushToast({ title: `Added ${trimmed}`, tone: 'success' });
    }
  };

  const handleRemoveSkill = async (name: string) => {
    const ok = await updateSkills(profile.skills.filter((s) => s.name !== name));
    if (ok) {
      pushToast({ title: `Removed ${name}`, tone: 'info' });
    }
  };

  const handleRunAiPlan = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const data = await callCareerAi<AiSkillGapResponse>('/api/ai/skill-gap', {
        targetCareer,
        targetRole,
        currentSkills: profile.skills,
        jobDescription: jobDescription.trim() || undefined,
        localAnalysis: gapAnalysis,
      });
      setAiPlan(data);
      pushToast({ title: 'AI Skill Gap Action Plan Ready', tone: 'success' });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate AI action plan.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            AI Skill Gap Analyzer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compare your self-reported skills against industry role benchmarks or a specific job description.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500 dark:text-slate-400">Role Benchmark Match</p>
          <p className="font-mono text-2xl font-bold text-[#22D3EE] tabular-nums">
            {gapAnalysis.readinessPercentage}%
          </p>
        </div>
      </div>

      {/* Transparency disclaimer */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111A2E] px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
        <span>
          Skill proficiencies below are self-reported by you and are not independently verified by an external certification authority.
        </span>
      </div>

      {/* Controls & JD Input */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sg-career" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Target Career Benchmark
            </label>
            <select
              id="sg-career"
              value={targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            >
              {CAREER_TRACKS.map((c) => (
                <option key={c.id} value={c.title}>{c.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sg-role" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Target Job Role
            </label>
            <input
              id="sg-role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="sg-jd" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            Optional Job Description (paste to extract extra required skills)
          </label>
          <textarea
            id="sg-jd"
            rows={3}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste internship or job requirements here..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Estimated time to close gaps: <strong className="font-mono text-slate-900 dark:text-white">{gapAnalysis.totalEstimatedHours} hrs</strong>
          </div>
          <button
            type="button"
            disabled={loadingAi}
            onClick={handleRunAiPlan}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer"
          >
            {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{loadingAi ? 'Analyzing...' : 'Generate AI Remediation Plan'}</span>
          </button>
        </div>

        {aiError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500 dark:text-rose-300">
            {aiError}
          </div>
        )}
      </section>

      {/* Summary Triad & Before vs Target Chart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-4">
              <p className="text-xs text-[#22C55E] font-medium">Strong</p>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {gapAnalysis.strongSkills.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-4">
              <p className="text-xs text-[#F59E0B] font-medium">Developing</p>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {gapAnalysis.developingSkills.length}
              </p>
            </div>
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
              <p className="text-xs text-rose-400 font-medium">Missing</p>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {gapAnalysis.missingSkills.length}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Priority Gap Breakdown
            </h2>
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {gapAnalysis.allItems.map((item) => (
                <div
                  key={item.skill}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">{item.skill}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {item.priority} priority · {item.estimatedHours}h est.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right font-mono tabular-nums">
                      <span
                        className={
                          item.status === 'Strong'
                            ? 'text-[#22C55E]'
                            : item.status === 'Developing'
                            ? 'text-[#F59E0B]'
                            : 'text-rose-400'
                        }
                      >
                        {item.status}
                      </span>
                      <p className="text-slate-400">
                        {item.currentProficiency}% / {item.targetProficiency}%
                      </p>
                    </div>
                    {item.status !== 'Strong' && (
                      <button
                        type="button"
                        onClick={() => handleQuickAddGapSkill(item.skill)}
                        className="px-2 py-1 rounded-md border border-[#7C5CFC]/40 text-[#7C5CFC] dark:text-[#22D3EE] hover:bg-[#7C5CFC]/10 font-medium whitespace-nowrap cursor-pointer"
                      >
                        {item.currentProficiency === 0 ? '+ Add' : '+15%'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            Before vs Target Skill Benchmark
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Adjust your skill sliders below to see real-time gap updates.
          </p>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="skill" stroke="#94A3B8" fontSize={11} angle={-18} textAnchor="end" />
                <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#172238',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend />
                <Bar dataKey="Current" fill="#7C5CFC" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Target" fill="#22D3EE" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Interactive Skill Editor */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Update Your Self-Reported Skill Proficiencies
          </h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Add skill (e.g. Docker)"
              aria-label="New skill name"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="number"
              min="0"
              max="100"
              aria-label="New skill proficiency percentage"
              value={newSkillProf}
              onChange={(e) => setNewSkillProf(Number(e.target.value))}
              className="w-16 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profile.skills.map((s) => (
            <div
              key={s.name}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-900 dark:text-white">{s.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#22D3EE] tabular-nums">
                    {s.proficiency}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(s.name)}
                    aria-label={`Remove ${s.name}`}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={s.proficiency}
                aria-label={`${s.name} proficiency`}
                onChange={(e) => handleSkillProfChange(s.name, Number(e.target.value))}
                className="w-full accent-[#7C5CFC]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Recommended Next Resources matched to current Skill Gaps */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#22D3EE]" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recommended Next Resources
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Matched to your Missing & Developing skills for {targetCareer}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {matchedResources.map((res) => (
            <div
              key={res.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-4 flex flex-col justify-between gap-3 text-xs"
            >
              <div className="space-y-1.5">
                <p className="text-[11px] font-mono text-[#22D3EE]">
                  {res.format} · {res.duration}
                </p>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                  {res.title}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 line-clamp-2">{res.description}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700/70">
                <a
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#7C5CFC] dark:text-[#22D3EE] font-medium hover:underline"
                >
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await logLearningActivity(0.5, `Studied "${res.title}"`);
                    if (ok) {
                      pushToast({ title: 'Logged +0.5h study session', tone: 'success' });
                    }
                  }}
                  className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:border-[#7C5CFC] text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Log +0.5h
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* AI Action Plan */}
      {aiPlan && (
        <section className="rounded-2xl border border-[#7C5CFC]/30 bg-white dark:bg-[#111A2E] p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Personalized Skill Gap Action Plan
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{aiPlan.executiveSummary}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {aiPlan.priorityPlan?.map((step, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-4 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{step.skill}</span>
                  <span className="font-mono text-[#22D3EE]">
                    {step.priority} · {step.estimatedHours}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  <strong>Practice Task:</strong> {step.practiceTask}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  <strong>Resource:</strong> {step.resourceSuggestion}
                </p>
              </div>
            ))}
          </div>

          {aiPlan.recommendedProjects && aiPlan.recommendedProjects.length > 0 && (
            <div className="grid md:grid-cols-2 gap-4 pt-2">
              {aiPlan.recommendedProjects.map((proj, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-1"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{proj.title}</p>
                  <p className="text-slate-500 dark:text-slate-400">Skills: {proj.skillsCovered?.join(', ')}</p>
                  <p className="text-slate-600 dark:text-slate-300">{proj.outcome}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
