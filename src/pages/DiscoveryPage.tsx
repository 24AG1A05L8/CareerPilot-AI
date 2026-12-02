import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Compass,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { CAREER_TRACKS } from '../data/demoData';
import { callCareerAi } from '../lib/aiClient';
import type { CareerTrack, RoadmapStage } from '../types/career';

interface AiDiscoveryResult {
  summary: string;
  strengthsIdentified: string[];
  workStyleProfile: string;
  recommendations: {
    title: string;
    compatibilityScore: number;
    whyItMatches: string;
    requiredTechnicalSkills: string[];
    requiredSoftSkills: string[];
    beginnerFocus: string;
    intermediateFocus: string;
    advancedFocus: string;
    exampleRoles: string[];
    suggestedProject: string;
    estimatedPrepTime: string;
    industryOutlook: string;
  }[];
}

const QUESTIONS = [
  {
    id: 'problemType',
    label: 'Which type of technical challenge energizes you most?',
    options: [
      'Building end-to-end products users interact with daily',
      'Designing intelligent models, prompts, and data pipelines',
      'Securing infrastructure, automating cloud systems, and preventing failures',
      'Crafting visual interfaces, user flows, and product experiences',
    ],
  },
  {
    id: 'workStyle',
    label: 'What work environment and collaboration rhythm fits you best?',
    options: [
      'Fast-paced product squads shipping features weekly',
      'Research & experimentation with metrics and iterative tuning',
      'Structured systems engineering with reliability playbooks',
      'Cross-functional design & user discovery workshops',
    ],
  },
  {
    id: 'aptitude',
    label: 'Where do your strongest current technical foundations lie?',
    options: [
      'JavaScript / TypeScript, React, and web APIs',
      'Python, math/statistics, and data modeling',
      'Networking, Linux CLI, containers, or security tools',
      'Visual layout, prototyping, and mobile/frontend polish',
    ],
  },
  {
    id: 'ambition',
    label: 'What is your primary 12-month career milestone?',
    options: [
      'Land a Software / Full Stack Engineering internship or role',
      'Transition into Applied AI, ML, or Data Science roles',
      'Break into Cloud, DevOps, or Cybersecurity engineering',
      'Build a standout Product Design or Mobile portfolio',
    ],
  },
];

const INTEREST_CHOICES = [
  'Software Development',
  'Artificial Intelligence',
  'Data Science',
  'Cybersecurity',
  'Cloud Computing',
  'Web Development',
  'UI/UX Design',
  'Mobile Applications',
];

export default function DiscoveryPage() {
  const navigate = useNavigate();
  const {
    profile,
    updateProfile,
    setRoadmapStages,
    markAssessmentCompleted,
    pushToast,
  } = useCareerData();

  // Interactive Profile & Background Assessment inputs
  const [degree, setDegree] = useState(profile.degree);
  const [branch, setBranch] = useState(profile.branch);
  const [academicYear, setAcademicYear] = useState(profile.academicYear);
  const [experienceLevel, setExperienceLevel] = useState<CareerTrack['difficulty']>(
    profile.learningPrefs.experienceLevel
  );
  const [selectedInterests, setSelectedInterests] = useState<string[]>(profile.careerInterests);
  const [skillsCsv, setSkillsCsv] = useState(profile.skills.map((s) => s.name).join(', '));
  const [desiredJobRole, setDesiredJobRole] = useState(profile.careerGoals.desiredJobRole);
  const [careerGoalSummary, setCareerGoalSummary] = useState(profile.learningPrefs.learningGoals);

  const [answers, setAnswers] = useState<Record<string, string>>({
    problemType: QUESTIONS[0].options[0],
    workStyle: QUESTIONS[1].options[0],
    aptitude: QUESTIONS[2].options[0],
    ambition: QUESTIONS[3].options[0],
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingRoadmap, setGeneratingRoadmap] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiDiscoveryResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([
    'full-stack-developer',
    'ai-engineer',
    'cloud-engineer',
  ]);

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((x) => x !== interest) : [...prev, interest]
    );
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const syncAssessmentProfile = async () => {
    const existingMap = new Map(profile.skills.map((s) => [s.name.toLowerCase(), s]));
    const parsedSkills = skillsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => {
        const existing = existingMap.get(name.toLowerCase());
        if (existing) return existing;
        const defaultProf = experienceLevel === 'Advanced' ? 75 : experienceLevel === 'Intermediate' ? 60 : 40;
        return {
          name,
          category: 'Technical' as const,
          proficiency: defaultProf,
          level: experienceLevel,
        };
      });

    await updateProfile({
      degree: degree.trim() || profile.degree,
      branch: branch.trim() || profile.branch,
      academicYear,
      careerInterests: selectedInterests,
      skills: parsedSkills.length > 0 ? parsedSkills : profile.skills,
      careerGoals: {
        ...profile.careerGoals,
        desiredJobRole: desiredJobRole.trim() || profile.careerGoals.desiredJobRole,
      },
      learningPrefs: {
        ...profile.learningPrefs,
        experienceLevel,
        learningGoals: careerGoalSummary.trim() || profile.learningPrefs.learningGoals,
      },
    });
    return parsedSkills.length > 0 ? parsedSkills : profile.skills;
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setAiError(null);
    try {
      const latestSkills = await syncAssessmentProfile();
      const res = await callCareerAi<AiDiscoveryResult>('/api/ai/career-discovery', {
        profile: {
          name: profile.fullName,
          degree,
          branch,
          academicYear,
          experienceLevel,
          skills: latestSkills,
          interests: selectedInterests,
          goals: {
            ...profile.careerGoals,
            desiredJobRole,
            learningGoals: careerGoalSummary,
          },
        },
        answers,
      });
      setAiResult(res);
      await markAssessmentCompleted();
      pushToast({ title: 'AI Career Compatibility Analysis Ready (+45 XP)', tone: 'success' });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to run AI discovery.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateRoadmap = async (careerTitle: string) => {
    setGeneratingRoadmap(careerTitle);
    let usedAi = false;
    try {
      await updateProfile({ targetCareer: careerTitle });
      try {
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
          targetCareer: careerTitle,
          profile: {
            ...profile,
            degree,
            branch,
            academicYear,
            careerInterests: selectedInterests,
          },
          dailyHours: profile.learningPrefs.dailyHours,
        });
        if (Array.isArray(res.stages) && res.stages.length > 0) {
          const stages: RoadmapStage[] = res.stages.map((st, idx) => ({
            id: `gen-${Date.now()}-${idx}`,
            stageNumber: st.stageNumber ?? idx + 1,
            title: st.title,
            objective: st.objective,
            skills: st.skills ?? [],
            topics: st.topics ?? [],
            resources: Array.isArray(st.resources) ? st.resources : [],
            tasks: (st.tasks ?? ['Practice core fundamentals']).map((t, ti) => ({
              id: `task-${idx}-${ti}`,
              title: t,
              completed: false,
            })),
            projectSuggestion: st.projectSuggestion ?? '',
            estimatedDuration: st.estimatedDuration ?? '2 weeks',
            startDate: '2026-12-05',
            endDate: '2026-12-20',
            status: idx === 0 ? 'In Progress' : 'Upcoming',
          }));
          const ok = await setRoadmapStages(stages);
          if (!ok) return;
          usedAi = true;
        }
      } catch {
        // Fallback: generate clean roadmap stages from curated track definition
        const track = CAREER_TRACKS.find((t) => t.title === careerTitle) ?? CAREER_TRACKS[0];
        const fallbackStages: RoadmapStage[] = [
          ...track.beginnerPath.map((topic, i) => ({
            id: `fb-b-${i}`,
            stageNumber: i + 1,
            title: topic,
            objective: `Master ${topic} foundations for ${track.title}`,
            skills: track.technicalSkills.slice(0, 3),
            topics: [topic],
            resources: [],
            tasks: [{ id: `fb-bt-${i}`, title: `Complete core exercises on ${topic}`, completed: false }],
            projectSuggestion: track.relevantProjects[0] ?? 'Mini foundation project',
            estimatedDuration: '2 weeks',
            startDate: '2026-12-05',
            endDate: '2026-12-19',
            status: (i === 0 ? 'In Progress' : 'Upcoming') as RoadmapStage['status'],
          })),
          ...track.intermediatePath.slice(0, 3).map((topic, i) => ({
            id: `fb-i-${i}`,
            stageNumber: track.beginnerPath.length + i + 1,
            title: topic,
            objective: `Apply ${topic} in practical ${track.title} systems`,
            skills: track.technicalSkills.slice(2, 6),
            topics: [topic],
            resources: [],
            tasks: [{ id: `fb-it-${i}`, title: `Build a feature module using ${topic}`, completed: false }],
            projectSuggestion: track.relevantProjects[1] ?? 'Applied capstone project',
            estimatedDuration: '3 weeks',
            startDate: '2027-01-01',
            endDate: '2027-01-21',
            status: 'Upcoming' as RoadmapStage['status'],
          })),
        ];
        const ok = await setRoadmapStages(fallbackStages);
        if (!ok) return;
      }
      pushToast({
        title: usedAi
          ? `AI personalized roadmap generated for ${careerTitle}`
          : `Curated track roadmap loaded for ${careerTitle}`,
        message: usedAi
          ? undefined
          : 'Live AI was unavailable, so a curated blueprint was applied.',
        tone: usedAi ? 'success' : 'info',
      });
      navigate('/roadmap');
    } finally {
      setGeneratingRoadmap(null);
    }
  };

  const comparedTracks: CareerTrack[] = compareIds
    .map((id) => CAREER_TRACKS.find((c) => c.id === id))
    .filter((x): x is CareerTrack => Boolean(x));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          AI Career Discovery & Assessment
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Share your education, interests, skills, experience, and goals to receive Gemini AI career recommendations and compare paths side by side.
        </p>
      </div>

      {/* Interactive Education, Interests, Skills & Goals Assessment */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#7C5CFC]" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Comprehensive Career Assessment
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Profile + Aptitude
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="ass-degree" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Education Degree
            </label>
            <input
              id="ass-degree"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="e.g., B.Tech / B.Sc"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="ass-branch" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Branch / Major
            </label>
            <input
              id="ass-branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="e.g., Computer Science"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="ass-year" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Academic Year
            </label>
            <select
              id="ass-year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            >
              <option>1st Year</option>
              <option>2nd Year</option>
              <option>3rd Year</option>
              <option>4th Year</option>
              <option>Fresh Graduate</option>
            </select>
          </div>
          <div>
            <label htmlFor="ass-exp" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Experience Level
            </label>
            <select
              id="ass-exp"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as CareerTrack['difficulty'])}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            >
              <option value="Beginner">Beginner (0–1 projects)</option>
              <option value="Intermediate">Intermediate (2+ projects)</option>
              <option value="Advanced">Advanced (Internship / Prod)</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Career Interests (Select all domains that interest you)
          </p>
          <div className="flex flex-wrap gap-2">
            {INTEREST_CHOICES.map((interest) => {
              const active = selectedInterests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#7C5CFC] bg-[#7C5CFC]/15 text-[#7C5CFC] dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#172238]'
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ass-skills" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Current Skills (comma-separated)
            </label>
            <input
              id="ass-skills"
              value={skillsCsv}
              onChange={(e) => setSkillsCsv(e.target.value)}
              placeholder="TypeScript, React, Python, SQL..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="ass-role" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Target Job Role & Career Goal
            </label>
            <input
              id="ass-role"
              value={desiredJobRole}
              onChange={(e) => setDesiredJobRole(e.target.value)}
              placeholder="e.g., Full Stack AI Engineer"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ass-goal-desc" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Short-Term Career Goal (next 6–12 months)
          </label>
          <textarea
            id="ass-goal-desc"
            rows={2}
            value={careerGoalSummary}
            onChange={(e) => setCareerGoalSummary(e.target.value)}
            placeholder="Describe what internships, roles, or projects you are aiming for..."
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
          {QUESTIONS.map((q) => (
            <div key={q.id} className="space-y-2.5">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{q.label}</p>
              <div className="space-y-2">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        selected
                          ? 'border-[#7C5CFC] bg-[#7C5CFC]/15 text-slate-900 dark:text-white font-medium'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#172238]'
                      }`}
                    >
                      <span>{opt}</span>
                      {selected && <Check className="w-4 h-4 text-[#22D3EE] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {aiError && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
            {aiError} — You can still explore all 8 career tracks and side-by-side comparison below.
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Powered by Gemini AI grounded in your education, skills, interests, and career goals.
          </p>
          <button
            type="button"
            disabled={analyzing}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing Compatibility...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Run AI Career Compatibility Analysis</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* AI Results */}
      {aiResult && (
        <section className="rounded-2xl border border-[#7C5CFC]/30 bg-white dark:bg-[#111A2E] p-6 space-y-6">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Personalized AI Career Recommendations
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{aiResult.summary}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Work Style: {aiResult.workStyleProfile} · Key Strengths: {aiResult.strengthsIdentified?.join(', ')}
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            {aiResult.recommendations?.map((rec) => (
              <div
                key={rec.title}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {rec.title}
                    </h3>
                    <span className="font-mono text-sm font-bold text-[#22C55E]">
                      {rec.compatibilityScore}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rec.whyItMatches}
                  </p>
                  <div className="text-xs space-y-1 text-slate-500 dark:text-slate-400">
                    <p><strong className="text-slate-800 dark:text-slate-200">Tech Skills:</strong> {rec.requiredTechnicalSkills?.join(', ')}</p>
                    <p><strong className="text-slate-800 dark:text-slate-200">Soft Skills:</strong> {rec.requiredSoftSkills?.join(', ')}</p>
                    <p><strong className="text-slate-800 dark:text-slate-200">Beginner:</strong> {rec.beginnerFocus}</p>
                    <p><strong className="text-slate-800 dark:text-slate-200">Intermediate:</strong> {rec.intermediateFocus}</p>
                    <p><strong className="text-slate-800 dark:text-slate-200">Advanced:</strong> {rec.advancedFocus}</p>
                    <p><strong className="text-slate-800 dark:text-slate-200">Prep Time:</strong> {rec.estimatedPrepTime}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={generatingRoadmap === rec.title}
                  onClick={() => handleGenerateRoadmap(rec.title)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {generatingRoadmap === rec.title
                      ? 'Building Roadmap...'
                      : 'Generate My Personalized Career Roadmap'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Career Catalog & Side-by-Side Comparison */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Explore & Compare Career Tracks (Select up to 3)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Currently comparing: {comparedTracks.map((t) => t.title).join(' · ')}
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CAREER_TRACKS.map((track) => {
            const isCompared = compareIds.includes(track.id);
            return (
              <div
                key={track.id}
                className={`rounded-xl border p-4 flex flex-col justify-between space-y-3 transition-colors ${
                  isCompared
                    ? 'border-[#22D3EE] bg-white dark:bg-[#172238]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E]'
                }`}
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {track.difficulty} · {track.prepTime}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
                    {track.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2">
                    {track.tagline}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(track.id)}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                      isCompared
                        ? 'border-[#22D3EE] text-[#0891B2] dark:text-[#22D3EE] bg-[#22D3EE]/10'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isCompared ? 'In Comparison' : 'Compare'}
                  </button>
                  <button
                    type="button"
                    disabled={generatingRoadmap === track.title}
                    onClick={() => handleGenerateRoadmap(track.title)}
                    className="py-1.5 px-2.5 rounded-lg bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5]"
                  >
                    Roadmap
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Comparison Matrix */}
        {comparedTracks.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238]">
                  <th className="p-4 font-semibold text-slate-500 dark:text-slate-400 w-44">Dimension</th>
                  {comparedTracks.map((t) => (
                    <th key={t.id} className="p-4 font-semibold text-slate-900 dark:text-white min-w-[220px]">
                      {t.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                <tr>
                  <td className="p-4 font-medium text-slate-500 dark:text-slate-400">Learning Difficulty</td>
                  {comparedTracks.map((t) => (
                    <td key={t.id} className="p-4 text-slate-800 dark:text-slate-200">
                      {t.difficulty} · {t.prepTime}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-500 dark:text-slate-400">Core Skills Required</td>
                  {comparedTracks.map((t) => (
                    <td key={t.id} className="p-4 text-slate-700 dark:text-slate-300">
                      {t.technicalSkills.slice(0, 6).join(', ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-500 dark:text-slate-400">Job Responsibilities</td>
                  {comparedTracks.map((t) => (
                    <td key={t.id} className="p-4 text-slate-700 dark:text-slate-300">
                      <ul className="list-disc pl-4 space-y-1">
                        {t.responsibilities.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-500 dark:text-slate-400">Learning Roadmap</td>
                  {comparedTracks.map((t) => (
                    <td key={t.id} className="p-4 text-slate-700 dark:text-slate-300">
                      {t.beginnerPath[0]} → {t.intermediatePath[0]} → {t.advancedPath[0]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-500 dark:text-slate-400">Career Opportunities</td>
                  {comparedTracks.map((t) => (
                    <td key={t.id} className="p-4 text-slate-700 dark:text-slate-300">
                      <p className="font-medium text-slate-900 dark:text-white">{t.exampleRoles.join(', ')}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.opportunitiesSummary}</p>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-500 dark:text-slate-400">Action</td>
                  {comparedTracks.map((t) => (
                    <td key={t.id} className="p-4">
                      <button
                        type="button"
                        disabled={generatingRoadmap === t.title}
                        onClick={() => handleGenerateRoadmap(t.title)}
                        className="px-3.5 py-2 rounded-lg bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5] whitespace-nowrap"
                      >
                        Generate My Personalized Career Roadmap
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
