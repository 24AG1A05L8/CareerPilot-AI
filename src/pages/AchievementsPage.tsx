import { Link } from 'react-router-dom';
import {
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
  Award,
  CheckCircle2,
  Flame,
  Lock,
  Target,
  Trophy,
} from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';

export default function AchievementsPage() {
  const {
    gamification,
    weeklyStreak,
    learningHours,
    dailyProgress,
    dailyChallengeCompleted,
    completeDailyChallenge,
    profile,
  } = useCareerData();

  return (
    <div className="space-y-6">
      {/* Header & Level Progress */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#7C5CFC]/15 text-[#7C5CFC] dark:text-[#22D3EE] flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#7C5CFC] dark:text-[#22D3EE]">
                Level {gamification.level} · {gamification.levelTitle}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                XP, Badges & Weekly Challenges
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Every roadmap task, shipped project, study sprint, and scored mock interview advances your career rank.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total XP</p>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {gamification.totalXp} XP
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Streak</p>
              <p className="font-mono text-2xl font-bold text-[#22C55E] tabular-nums flex items-center gap-1.5">
                <Flame className="w-5 h-5" />
                <span>{weeklyStreak}d</span>
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Progress to Level {gamification.level + 1}
            </span>
            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {gamification.xpIntoLevel} / {gamification.xpForNextLevel} XP ({gamification.levelProgressPct}%)
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-200 dark:bg-[#0B1020] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#22D3EE] transition-all duration-500"
              style={{ width: `${gamification.levelProgressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Summary Metrics + Weekly Activity Chart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 flex flex-col justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Badges Unlocked</p>
            <p className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {gamification.unlockedBadgesCount}/{gamification.badges.length}
            </p>
            <p className="text-xs text-[#22D3EE] mt-2">Real milestone verification</p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 flex flex-col justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Weekly Challenges</p>
            <p className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {gamification.completedChallengesCount}/{gamification.weeklyChallenges.length}
            </p>
            <p className="text-xs text-[#22C55E] mt-2">Active sprint targets</p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 flex flex-col justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Cumulative Study</p>
            <p className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {learningHours.toFixed(1)}h
            </p>
            <p className="text-xs text-slate-400 mt-2">Across roadmaps & quizzes</p>
          </div>

          <div className="rounded-2xl border border-[#7C5CFC]/30 bg-gradient-to-br from-[#7C5CFC]/10 to-[#22D3EE]/5 p-5 flex flex-col justify-between space-y-3">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">Daily Focus Bonus</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Complete today&apos;s {profile.targetCareer} challenge for +40 XP & +1d streak.
              </p>
            </div>
            <button
              type="button"
              disabled={dailyChallengeCompleted}
              onClick={completeDailyChallenge}
              className={`w-full py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                dailyChallengeCompleted
                  ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30'
                  : 'bg-[#7C5CFC] text-white hover:bg-[#6A48F5] cursor-pointer'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{dailyChallengeCompleted ? 'Claimed Today' : 'Complete Challenge'}</span>
            </button>
          </div>
        </div>

        <section className="lg:col-span-7 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                7-Day Task & Streak Consistency
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed tasks and study hours recorded daily
              </p>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyProgress} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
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
                <Bar dataKey="tasks" name="Tasks Completed" fill="#7C5CFC" radius={[4, 4, 0, 0]} />
                <Bar dataKey="hours" name="Hours Studied" fill="#22D3EE" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Weekly Challenges */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Target className="w-5 h-5 text-[#22D3EE]" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Weekly Career Challenges
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              High-leverage weekly goals computed directly from your live workspace milestones.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {gamification.weeklyChallenges.map((ch) => {
            const pct = ch.target > 0 ? Math.min(100, Math.round((ch.current / ch.target) * 100)) : 0;
            return (
              <div
                key={ch.id}
                className={`rounded-xl border p-5 space-y-3 ${
                  ch.completed
                    ? 'border-[#22C55E]/40 bg-[#22C55E]/5'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {ch.description}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#7C5CFC] dark:text-[#22D3EE] shrink-0">
                    +{ch.xpReward} XP
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span>{ch.completed ? 'Completed' : 'In Progress'}</span>
                    <span>
                      {ch.current}/{ch.target} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-[#0B1020] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        ch.completed ? 'bg-[#22C55E]' : 'bg-gradient-to-r from-[#7C5CFC] to-[#22D3EE]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Link
                    to={ch.route}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#7C5CFC] dark:text-[#22D3EE] hover:underline"
                  >
                    <span>{ch.completed ? 'Review Progress' : 'Go Complete'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievement Badges */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Award className="w-5 h-5 text-[#7C5CFC]" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Career Milestone Badges
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {gamification.unlockedBadgesCount} of {gamification.badges.length} achievement badges unlocked
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {gamification.badges.map((badge) => {
            const pct = badge.target > 0 ? Math.min(100, Math.round((badge.progress / badge.target) * 100)) : 0;
            return (
              <article
                key={badge.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 ${
                  badge.unlocked
                    ? 'border-[#22C55E]/40 bg-white dark:bg-[#111A2E]'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111A2E]/60 opacity-85'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {badge.category}
                    </span>
                    {badge.unlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {badge.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {badge.description}
                  </p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between text-xs font-mono">
                    <span className={badge.unlocked ? 'text-[#22C55E]' : 'text-slate-400'}>
                      {badge.unlocked ? 'Unlocked' : `${badge.progress}/${badge.target}`}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">+{badge.xpReward} XP</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#0B1020] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${badge.unlocked ? 'bg-[#22C55E]' : 'bg-[#7C5CFC]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
