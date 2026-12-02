import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Flame,
  FolderGit2,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { matchOpportunities } from '../utils/careerScoring';

function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let frame = 0;
    const steps = 16;
    const timer = setInterval(() => {
      frame += 1;
      setDisplay(Math.round((value * frame) / steps));
      if (frame >= steps) clearInterval(timer);
    }, 18);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <span className="font-mono tabular-nums">
      {display}
      {suffix}
    </span>
  );
}

export default function DashboardPage() {
  const {
    profile,
    roadmapStages,
    projects,
    opportunities,
    applications,
    learningHours,
    weeklyStreak,
    dailyProgress,
    recentActivity,
    dailyChallengeCompleted,
    completeDailyChallenge,
    toggleRoadmapTask,
    readiness,
    gamification,
  } = useCareerData();

  const totalTasks = roadmapStages.reduce((sum, s) => sum + s.tasks.length, 0);
  const completedTasks = roadmapStages.reduce(
    (sum, s) => sum + s.tasks.filter((t) => t.completed).length,
    0
  );
  const roadmapPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const completedSkillsCount = profile.skills.filter((s) => s.proficiency >= 60).length;
  const completedProjectsCount = projects.filter((p) => p.status === 'Completed').length;
  const inProgressProjectsCount = projects.filter((p) => p.status === 'In Progress').length;
  const upcomingDeadlinesCount = applications.filter(
    (a) => a.status !== 'Rejected' && a.status !== 'Selected'
  ).length;

  const upcomingTasks = useMemo(() => {
    const items: { stageId: string; stageTitle: string; taskId: string; title: string; dueDate?: string }[] = [];
    for (const stage of roadmapStages) {
      for (const task of stage.tasks) {
        if (!task.completed) {
          items.push({
            stageId: stage.id,
            stageTitle: stage.title,
            taskId: task.id,
            title: task.title,
            dueDate: task.dueDate || stage.endDate,
          });
        }
      }
    }
    return items
      .sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'))
      .slice(0, 5);
  }, [roadmapStages]);

  const matchedOpps = useMemo(
    () => matchOpportunities(opportunities, profile).slice(0, 3),
    [opportunities, profile]
  );

  const skillChartData = useMemo(
    () =>
      profile.skills.slice(0, 6).map((s) => ({
        name: s.name.length > 12 ? `${s.name.slice(0, 11)}…` : s.name,
        proficiency: s.proficiency,
      })),
    [profile.skills]
  );

  const firstName = profile.fullName.split(' ')[0] || 'Student';
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (readiness.total / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Welcome back, {firstName}!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Your career journey is progressing. Let&apos;s build your future · Target: {profile.targetCareer}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/onboarding"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172238] whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Edit Onboarding</span>
          </Link>
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5] whitespace-nowrap"
          >
            <span>Continue Roadmap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 8 KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Readiness Score', val: readiness.total, suffix: '/100' },
          { label: 'Skills Completed', val: completedSkillsCount, suffix: '' },
          { label: 'Projects Built', val: projects.length, suffix: '' },
          { label: 'Learning Hours', val: Math.round(learningHours), suffix: 'h' },
          { label: 'Applications', val: applications.length, suffix: '' },
          { label: 'Roadmap Done', val: roadmapPct, suffix: '%' },
          { label: 'Deadlines Active', val: upcomingDeadlinesCount, suffix: '' },
          { label: 'Weekly Streak', val: weeklyStreak, suffix: 'd' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172238] p-4 min-w-0"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-1.5">
              <AnimatedCounter value={kpi.val} suffix={kpi.suffix} />
            </p>
          </div>
        ))}
      </div>

      {/* Explainable Readiness + Weekly Progress */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Explainable Career Readiness
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Transparent 5-factor rubric · {readiness.band}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-slate-200 dark:text-slate-800"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#7C5CFC"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {readiness.total}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">of 100</span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 min-w-0">
              {readiness.factors.map((f) => (
                <div key={f.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-300 truncate">{f.label}</span>
                    <span className="font-mono text-slate-900 dark:text-white tabular-nums shrink-0 ml-2">
                      {f.score}/{f.maxScore}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#22D3EE]"
                      style={{ width: `${f.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#172238] border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-[#7C5CFC] dark:text-[#22D3EE]">Highest-Impact Next Step: </span>
            {readiness.nextHighestImpactAction}
          </div>
        </section>

        <section className="lg:col-span-7 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Weekly Learning Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily study hours & completed tasks over the past 7 days
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-[#22C55E]">
              <Flame className="w-4 h-4" />
              <span>{weeklyStreak}-day streak</span>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyProgress} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="careerosHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C5CFC" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#7C5CFC" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#172238',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="Hours"
                  stroke="#7C5CFC"
                  strokeWidth={2.5}
                  fill="url(#careerosHours)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Skill Growth + Roadmap Timeline */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Skill Proficiency Snapshot
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Self-reported proficiency across core tracked skills
              </p>
            </div>
            <Link to="/skill-gap" className="text-xs font-medium text-[#7C5CFC] dark:text-[#22D3EE] hover:underline">
              Analyze Gaps →
            </Link>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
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
                <Bar dataKey="proficiency" name="Proficiency %" fill="#22D3EE" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-6 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Career Roadmap Timeline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {completedTasks} of {totalTasks} milestone tasks completed
              </p>
            </div>
            <Link to="/roadmap" className="text-xs font-medium text-[#7C5CFC] dark:text-[#22D3EE] hover:underline">
              Open Timeline →
            </Link>
          </div>

          <div className="space-y-2.5">
            {roadmapStages.slice(0, 5).map((st) => {
              const done = st.tasks.filter((t) => t.completed).length;
              return (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {String(st.stageNumber).padStart(2, '0')}. {st.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {st.estimatedDuration} · {done}/{st.tasks.length} tasks
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      st.status === 'Completed'
                        ? 'text-[#22C55E]'
                        : st.status === 'In Progress'
                        ? 'text-[#22D3EE]'
                        : 'text-slate-400'
                    }`}
                  >
                    {st.status}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Upcoming Tasks, Gamification & Projects Progress */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Tasks
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check off roadmap tasks directly to advance XP
              </p>
            </div>
            <Link to="/roadmap" className="text-xs text-[#7C5CFC] dark:text-[#22D3EE] hover:underline whitespace-nowrap">
              Full Plan →
            </Link>
          </div>
          {upcomingTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              All roadmap tasks complete! Add new milestones in your Career Roadmap.
            </div>
          ) : (
            <div className="space-y-2">
              {upcomingTasks.map((t) => (
                <button
                  key={t.taskId}
                  type="button"
                  onClick={() => toggleRoadmapTask(t.stageId, t.taskId)}
                  className="w-full flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] px-3.5 py-2.5 text-left hover:border-[#7C5CFC]/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-white line-clamp-1">
                        {t.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {t.stageTitle}
                      </p>
                    </div>
                  </div>
                  {t.dueDate && (
                    <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {t.dueDate}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-4 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#7C5CFC]" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                XP & Weekly Challenges
              </h2>
            </div>
            <Link to="/achievements" className="text-xs text-[#7C5CFC] dark:text-[#22D3EE] hover:underline whitespace-nowrap">
              View Badges →
            </Link>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#172238] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Lv.{gamification.level} · {gamification.levelTitle}
              </span>
              <span className="font-mono text-xs font-bold text-[#22D3EE] tabular-nums">
                {gamification.totalXp} XP
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-[#0B1020] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#22D3EE]"
                style={{ width: `${gamification.levelProgressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {gamification.unlockedBadgesCount}/{gamification.badges.length} badges unlocked · {gamification.xpIntoLevel}/{gamification.xpForNextLevel} XP to next rank
            </p>
          </div>

          <div className="space-y-2">
            {gamification.weeklyChallenges.slice(0, 2).map((ch) => (
              <Link
                key={ch.id}
                to={ch.route}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] px-3.5 py-2.5 text-xs hover:border-[#7C5CFC]/50"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-white truncate">{ch.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{ch.description}</p>
                </div>
                <span className={`font-mono shrink-0 ${ch.completed ? 'text-[#22C55E]' : 'text-[#22D3EE]'}`}>
                  {ch.current}/{ch.target}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Matched Opportunities
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Projects: {completedProjectsCount} completed · {inProgressProjectsCount} in progress
              </p>
            </div>
            <Link to="/opportunities" className="text-xs text-[#7C5CFC] dark:text-[#22D3EE] hover:underline whitespace-nowrap">
              Explore All →
            </Link>
          </div>
          <div className="space-y-2.5">
            {matchedOpps.map(({ opportunity, matchScore }) => (
              <Link
                key={opportunity.id}
                to="/opportunities"
                className="block rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-3.5 hover:border-[#22D3EE]/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900 dark:text-white line-clamp-1">
                    {opportunity.title}
                  </p>
                  <span className="font-mono text-xs font-semibold text-[#22C55E] shrink-0">
                    {matchScore}%
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {opportunity.organization} · {opportunity.sourceType === 'verified' ? 'Verified Portal' : 'Demo Sample'} · Due {opportunity.deadline}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Recommended Actions, Daily Challenge & Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Recommended Actions
          </h2>
          <div className="space-y-2.5 text-sm">
            {[
              { title: 'Close Docker & SQL Gaps', to: '/skill-gap', note: 'Skill Gap Analyzer' },
              { title: 'Ship & Document Active Projects', to: '/projects', note: `${completedProjectsCount} Completed · ${projects.length} Total` },
              { title: 'Run Resume Check vs Internship JD', to: '/resume', note: 'Resume Studio' },
              { title: 'Complete Technical Mock Interview', to: '/interview', note: 'Interview Prep' },
            ].map((act) => (
              <Link
                key={act.title}
                to={act.to}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] px-4 py-3 hover:border-[#7C5CFC] transition-colors"
              >
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{act.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{act.note}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 min-w-0 rounded-2xl border border-[#7C5CFC]/30 bg-gradient-to-br from-[#7C5CFC]/10 to-[#22D3EE]/5 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Personalized Daily Challenge
              </h2>
              <CalendarClock className="w-4 h-4 text-[#7C5CFC] dark:text-[#22D3EE]" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Write 2 SQL indexing benchmarks or complete 1 AI practice quiz on {profile.targetCareer} system design (+40 XP & +1d streak).
            </p>
          </div>
          <button
            type="button"
            disabled={dailyChallengeCompleted}
            onClick={completeDailyChallenge}
            className={`w-full py-2.5 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
              dailyChallengeCompleted
                ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30'
                : 'bg-[#7C5CFC] text-white hover:bg-[#6A48F5] cursor-pointer'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {dailyChallengeCompleted ? 'Daily Challenge Completed (+0.5h logged)' : 'Mark Today’s Challenge Complete'}
            </span>
          </button>
        </section>

        <section className="lg:col-span-4 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h2>
            <FolderGit2 className="w-4 h-4 text-slate-400" />
          </div>
          <ul className="space-y-2.5">
            {recentActivity.slice(0, 4).map((ev) => (
              <li key={ev.id} className="text-xs border-b border-slate-100 dark:border-slate-800/80 pb-2 last:border-0 last:pb-0">
                <p className="text-slate-800 dark:text-slate-200">{ev.label}</p>
                <p className="text-slate-400 mt-0.5">{ev.module} · {ev.timestamp}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
