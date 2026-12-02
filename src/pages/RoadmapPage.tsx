import { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { CAREER_TRACKS } from '../data/demoData';
import { callCareerAi } from '../lib/aiClient';
import type { RoadmapStage } from '../types/career';

export default function RoadmapPage() {
  const {
    profile,
    roadmapStages,
    roadmapPaused,
    toggleRoadmapTask,
    addCustomRoadmapTask,
    updateStageDates,
    toggleRoadmapPaused,
    setRoadmapStages,
    updateProfile,
    pushToast,
  } = useCareerData();

  const [selectedCareer, setSelectedCareer] = useState(profile.targetCareer);
  const [regenerating, setRegenerating] = useState(false);
  const [newTaskTitleByStage, setNewTaskTitleByStage] = useState<Record<string, string>>({});
  const [newTaskDueByStage, setNewTaskDueByStage] = useState<Record<string, string>>({});
  const [expandedStage, setExpandedStage] = useState<string>(roadmapStages[0]?.id ?? '');

  const allTasks = roadmapStages.flatMap((s) => s.tasks);
  const completedCount = allTasks.filter((t) => t.completed).length;
  const progressPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await updateProfile({ targetCareer: selectedCareer });
      const res = await callCareerAi<{
        stages: {
          stageNumber: number;
          title: string;
          objective: string;
          skills: string[];
          topics: string[];
          resources?: { title: string; type: string; url?: string }[];
          tasks: string[];
          projectSuggestion: string;
          estimatedDuration: string;
        }[];
      }>('/api/ai/roadmap', {
        targetCareer: selectedCareer,
        profile,
        dailyHours: profile.learningPrefs.dailyHours,
      });

      if (Array.isArray(res.stages) && res.stages.length > 0) {
        const stages: RoadmapStage[] = res.stages.map((st, idx) => ({
          id: `regen-${Date.now()}-${idx}`,
          stageNumber: st.stageNumber ?? idx + 1,
          title: st.title,
          objective: st.objective,
          skills: st.skills ?? [],
          topics: st.topics ?? [],
          resources: Array.isArray(st.resources) ? st.resources : [],
          tasks: (st.tasks ?? ['Complete stage practice task']).map((t, ti) => ({
            id: `rtask-${idx}-${ti}`,
            title: t,
            completed: false,
          })),
          projectSuggestion: st.projectSuggestion ?? '',
          estimatedDuration: st.estimatedDuration ?? '2 weeks',
          startDate: '2026-12-05',
          endDate: '2026-12-19',
          status: idx === 0 ? 'In Progress' : 'Upcoming',
        }));
        const ok = await setRoadmapStages(stages);
        setExpandedStage(stages[0].id);
        if (ok) {
          pushToast({ title: `AI Roadmap generated for ${selectedCareer}`, tone: 'success' });
        }
      }
    } catch (err) {
      pushToast({
        title: 'AI Roadmap error',
        message: err instanceof Error ? err.message : 'Could not regenerate roadmap.',
        tone: 'error',
      });
    } finally {
      setRegenerating(false);
    }
  };

  const handleAddCustomTask = async (stageId: string) => {
    const title = (newTaskTitleByStage[stageId] || '').trim();
    if (!title) return;
    const ok = await addCustomRoadmapTask(stageId, title, newTaskDueByStage[stageId]);
    setNewTaskTitleByStage((p) => ({ ...p, [stageId]: '' }));
    setNewTaskDueByStage((p) => ({ ...p, [stageId]: '' }));
    if (ok) {
      pushToast({ title: 'Task added to roadmap', tone: 'success' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              AI Career Roadmap
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Goal: Become a {profile.targetCareer} · {completedCount} of {allTasks.length} tasks completed ({progressPct}%)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Target career for roadmap"
              value={selectedCareer}
              onChange={(e) => setSelectedCareer(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            >
              {CAREER_TRACKS.map((c) => (
                <option key={c.id} value={c.title}>
                  {c.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={regenerating}
              onClick={handleRegenerate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs sm:text-sm font-medium hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {regenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>{regenerating ? 'Generating...' : 'Regenerate with AI'}</span>
            </button>

            <button
              type="button"
              onClick={toggleRoadmapPaused}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
                roadmapPaused
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {roadmapPaused ? (
                <>
                  <PlayCircle className="w-4 h-4" />
                  <span>Resume Learning</span>
                </>
              ) : (
                <>
                  <PauseCircle className="w-4 h-4" />
                  <span>Pause Learning</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{roadmapPaused ? 'Roadmap Paused' : 'Active Weekly Pace'}</span>
            <span className="font-mono tabular-nums">{progressPct}% Complete</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-[#0B1020] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#22D3EE] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Interactive Stages Timeline */}
      <div className="space-y-4">
        {roadmapStages.map((stage) => {
          const done = stage.tasks.filter((t) => t.completed).length;
          const isOpen = expandedStage === stage.id;
          return (
            <div
              key={stage.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedStage(isOpen ? '' : stage.id)}
                aria-expanded={isOpen}
                className="w-full px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-[#172238] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">Stage {String(stage.stageNumber).padStart(2, '0')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{stage.estimatedDuration}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        stage.status === 'Completed'
                          ? 'text-[#22C55E] font-medium'
                          : stage.status === 'In Progress'
                          ? 'text-[#22D3EE] font-medium'
                          : 'text-slate-400'
                      }
                    >
                      {stage.status}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
                    {stage.title}
                  </h2>
                </div>
                <div className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                  {done}/{stage.tasks.length} tasks
                </div>
              </button>

              {isOpen && (
                <div className="px-6 pb-6 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-5">
                  <p className="text-sm text-slate-600 dark:text-slate-300">{stage.objective}</p>

                  <div className="grid md:grid-cols-3 gap-4 text-xs">
                    <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-4 border border-slate-200 dark:border-slate-800">
                      <p className="font-semibold text-slate-900 dark:text-white mb-1.5">Required Skills</p>
                      <p className="text-slate-600 dark:text-slate-300">{stage.skills.join(' · ')}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-4 border border-slate-200 dark:border-slate-800">
                      <p className="font-semibold text-slate-900 dark:text-white mb-1.5">Topics Covered</p>
                      <p className="text-slate-600 dark:text-slate-300">{stage.topics.join(' · ')}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-[#172238] p-4 border border-slate-200 dark:border-slate-800">
                      <p className="font-semibold text-slate-900 dark:text-white mb-1.5">Project Suggestion</p>
                      <p className="text-slate-600 dark:text-slate-300">{stage.projectSuggestion || 'Capstone build'}</p>
                    </div>
                  </div>

                  {/* Curated & AI Recommended Resources */}
                  {stage.resources && stage.resources.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Recommended Learning Resources</span>
                      </h3>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {stage.resources.map((res, rIdx) => (
                          <div
                            key={`${res.title}-${rIdx}`}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 dark:text-white truncate">{res.title}</p>
                              <p className="text-slate-500 dark:text-slate-400">{res.type}</p>
                            </div>
                            {res.url && res.url.startsWith('http') && (
                              <a
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[#7C5CFC] dark:text-[#22D3EE] hover:underline shrink-0 whitespace-nowrap"
                              >
                                <span>Open</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Start / End Dates */}
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <label htmlFor={`start-${stage.id}`} className="text-slate-500 dark:text-slate-400">
                        Start:
                      </label>
                      <input
                        id={`start-${stage.id}`}
                        type="date"
                        value={stage.startDate}
                        onChange={(e) => updateStageDates(stage.id, e.target.value, stage.endDate)}
                        className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 font-mono"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor={`end-${stage.id}`} className="text-slate-500 dark:text-slate-400">
                        Deadline:
                      </label>
                      <input
                        id={`end-${stage.id}`}
                        type="date"
                        value={stage.endDate}
                        onChange={(e) => updateStageDates(stage.id, stage.startDate, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 font-mono"
                      />
                    </div>
                  </div>

                  {/* Tasks Checklist */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Practical Tasks
                    </h3>
                    {stage.tasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleRoadmapTask(stage.id, task.id)}
                        className="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] hover:border-[#7C5CFC]/50 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {task.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-sm truncate ${
                              task.completed
                                ? 'line-through text-slate-400'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        {task.dueDate && (
                          <span className="font-mono text-xs text-slate-400 shrink-0">
                            {task.dueDate}
                          </span>
                        )}
                      </button>
                    ))}

                    {/* Add Custom Task */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Add custom milestone task..."
                        aria-label={`Add custom task to ${stage.title}`}
                        value={newTaskTitleByStage[stage.id] ?? ''}
                        onChange={(e) =>
                          setNewTaskTitleByStage((p) => ({ ...p, [stage.id]: e.target.value }))
                        }
                        className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                      />
                      <input
                        type="date"
                        aria-label="Task due date"
                        value={newTaskDueByStage[stage.id] ?? ''}
                        onChange={(e) =>
                          setNewTaskDueByStage((p) => ({ ...p, [stage.id]: e.target.value }))
                        }
                        className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustomTask(stage.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5] whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Task</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
