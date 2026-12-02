import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { callCareerAi } from '../lib/aiClient';
import type { RoadmapStage, SkillEntry, SkillLevel } from '../types/career';

const INTEREST_OPTIONS = [
  'Software Development',
  'Artificial Intelligence',
  'Data Science',
  'Cybersecurity',
  'Web Development',
  'Cloud Computing',
  'UI/UX Design',
  'Business & Management',
  'Core Engineering',
  'Other',
];

const CAREER_TARGETS = [
  'Full Stack Developer',
  'AI Engineer',
  'Data Scientist',
  'Cybersecurity Analyst',
  'Cloud Engineer',
  'UI/UX Designer',
  'DevOps Engineer',
  'Mobile App Developer',
];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { profile, updateProfile, setRoadmapStages, pushToast } = useCareerData();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 1
  const [fullName, setFullName] = useState(profile.fullName);
  const [college, setCollege] = useState(profile.college);
  const [degree, setDegree] = useState(profile.degree);
  const [branch, setBranch] = useState(profile.branch);
  const [academicYear, setAcademicYear] = useState(profile.academicYear);
  const [graduationYear, setGraduationYear] = useState(profile.graduationYear);
  const [location, setLocation] = useState(profile.location);

  // Step 2
  const [interests, setInterests] = useState<string[]>(profile.careerInterests);

  // Step 3
  const [skillsText, setSkillsText] = useState(
    profile.skills.map((s) => `${s.name}:${s.proficiency}`).join(', ')
  );
  const [experienceLevel, setExperienceLevel] = useState<SkillLevel>(
    profile.learningPrefs.experienceLevel
  );

  // Step 4
  const [targetCareer, setTargetCareer] = useState(profile.targetCareer);
  const [desiredJobRole, setDesiredJobRole] = useState(profile.careerGoals.desiredJobRole);
  const [dreamCompanies, setDreamCompanies] = useState(
    profile.careerGoals.dreamCompanies.join(', ')
  );
  const [preferredIndustries, setPreferredIndustries] = useState(
    profile.careerGoals.preferredIndustries.join(', ')
  );
  const [pathPreference, setPathPreference] = useState<
    'Employment' | 'Higher Studies' | 'Entrepreneurship'
  >(profile.careerGoals.pathPreference);

  // Step 5
  const [dailyHours, setDailyHours] = useState(profile.learningPrefs.dailyHours);
  const [learningStyle, setLearningStyle] = useState(profile.learningPrefs.learningStyle);
  const [learningGoals, setLearningGoals] = useState(profile.learningPrefs.learningGoals);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const parseSkills = (): SkillEntry[] => {
    return skillsText
      .split(',')
      .map((chunk) => chunk.trim())
      .filter(Boolean)
      .map((chunk) => {
        const [rawName, rawPct] = chunk.split(':').map((s) => s.trim());
        const prof = Math.min(100, Math.max(10, Number(rawPct) || 60));
        const level: SkillLevel = prof >= 75 ? 'Advanced' : prof >= 45 ? 'Intermediate' : 'Beginner';
        return {
          name: rawName,
          category: 'Technical',
          proficiency: prof,
          level,
        };
      });
  };

  const handleFinish = async () => {
    if (!fullName.trim()) {
      pushToast({ title: 'Full name is required', tone: 'error' });
      setStep(1);
      return;
    }
    setSaving(true);
    const parsedSkills = parseSkills();
    const updatedProfilePatch = {
      fullName: fullName.trim(),
      college: college.trim(),
      degree: degree.trim(),
      branch: branch.trim(),
      academicYear,
      graduationYear,
      location: location.trim(),
      careerInterests: interests,
      skills: parsedSkills.length > 0 ? parsedSkills : profile.skills,
      targetCareer,
      careerGoals: {
        desiredJobRole: desiredJobRole.trim() || targetCareer,
        dreamCompanies: dreamCompanies.split(',').map((s) => s.trim()).filter(Boolean),
        preferredIndustries: preferredIndustries.split(',').map((s) => s.trim()).filter(Boolean),
        pathPreference,
      },
      learningPrefs: {
        dailyHours,
        learningStyle,
        experienceLevel,
        learningGoals: learningGoals.trim(),
      },
      onboardingCompleted: true,
    };

    try {
      const profileOk = await updateProfile(updatedProfilePatch);
      if (!profileOk) {
        return;
      }

      // Generate initial Gemini personalized roadmap (gracefully keep existing if offline/key missing)
      try {
        const aiResult = await callCareerAi<{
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
          targetCareer,
          profile: updatedProfilePatch,
          dailyHours,
        });

        if (Array.isArray(aiResult.stages) && aiResult.stages.length > 0) {
          const formatted: RoadmapStage[] = aiResult.stages.map((st, idx) => ({
            id: `ai-stage-${Date.now()}-${idx}`,
            stageNumber: st.stageNumber ?? idx + 1,
            title: st.title,
            objective: st.objective,
            skills: st.skills ?? [],
            topics: st.topics ?? [],
            resources: Array.isArray(st.resources)
              ? st.resources
                  .filter((r) => r && r.title)
                  .map((r) => ({ title: r.title, type: r.type || 'Guide', url: r.url }))
              : [],
            tasks: (st.tasks ?? ['Complete core practice exercises']).map((t, ti) => ({
              id: `ai-task-${idx}-${ti}`,
              title: t,
              completed: false,
            })),
            projectSuggestion: st.projectSuggestion ?? '',
            estimatedDuration: st.estimatedDuration ?? '2 weeks',
            startDate: '2026-12-02',
            endDate: '2026-12-16',
            status: idx === 0 ? 'In Progress' : 'Upcoming',
          }));
          await setRoadmapStages(formatted);
        }
      } catch {
        // Keep seeded roadmap if Gemini key is unconfigured; profile is still saved
      }

      pushToast({
        title: 'Career profile & roadmap ready',
        message: `Target track set to ${targetCareer}.`,
        tone: 'success',
      });
      navigate('/dashboard');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Personalize Your CareerOS Journey
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Step {step} of 5 · You can update all answers anytime in Profile & Settings.
        </p>
      </div>

      {/* Progress steps */}
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setStep(n)}
            className={`h-2 rounded-full transition-colors ${
              n <= step ? 'bg-[#7C5CFC]' : 'bg-slate-200 dark:bg-slate-800'
            }`}
            aria-label={`Go to onboarding step ${n}`}
          />
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 sm:p-8 space-y-6">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              01. Personal & Academic Information
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ob-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="ob-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-college" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  College / University
                </label>
                <input
                  id="ob-college"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-degree" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Degree
                </label>
                <input
                  id="ob-degree"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-branch" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Branch / Major
                </label>
                <input
                  id="ob-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-year" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Current Academic Year
                </label>
                <select
                  id="ob-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option>1st Year</option>
                  <option>2nd Year</option>
                  <option>3rd Year</option>
                  <option>4th Year</option>
                  <option>Fresh Graduate</option>
                </select>
              </div>
              <div>
                <label htmlFor="ob-grad" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Graduation Year & Location
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    id="ob-grad"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    placeholder="2027"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                  <input
                    aria-label="Location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              02. Career Interests
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select the domains that excite you most.
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {INTEREST_OPTIONS.map((item) => {
                const active = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium text-left transition-colors ${
                      active
                        ? 'border-[#7C5CFC] bg-[#7C5CFC]/15 text-[#7C5CFC] dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#172238]'
                    }`}
                  >
                    <span>{item}</span>
                    {active && <Check className="w-4 h-4 text-[#22D3EE]" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              03. Current Skills & Experience
            </h2>
            <div>
              <label htmlFor="ob-skills" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Skills with self-assessed proficiency (format: Skill:Score, comma-separated)
              </label>
              <textarea
                id="ob-skills"
                rows={4}
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="ob-exp" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Overall Experience Level
              </label>
              <select
                id="ob-exp"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as SkillLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              04. Career Goals
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ob-target" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Primary Target Career Track
                </label>
                <select
                  id="ob-target"
                  value={targetCareer}
                  onChange={(e) => setTargetCareer(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {CAREER_TARGETS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ob-role" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Desired Job Role
                </label>
                <input
                  id="ob-role"
                  value={desiredJobRole}
                  onChange={(e) => setDesiredJobRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-companies" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Dream Companies
                </label>
                <input
                  id="ob-companies"
                  value={dreamCompanies}
                  onChange={(e) => setDreamCompanies(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-path" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Post-Graduation Path
                </label>
                <select
                  id="ob-path"
                  value={pathPreference}
                  onChange={(e) => setPathPreference(e.target.value as typeof pathPreference)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="Employment">Employment / Internships</option>
                  <option value="Higher Studies">Higher Studies</option>
                  <option value="Entrepreneurship">Entrepreneurship</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="ob-industries" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Preferred Industries
              </label>
              <input
                id="ob-industries"
                value={preferredIndustries}
                onChange={(e) => setPreferredIndustries(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              05. Learning Preferences
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ob-hours" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Daily Available Learning Hours
                </label>
                <input
                  id="ob-hours"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="12"
                  value={dailyHours}
                  onChange={(e) => setDailyHours(Number(e.target.value) || 2)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </div>
              <div>
                <label htmlFor="ob-style" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Preferred Learning Style
                </label>
                <select
                  id="ob-style"
                  value={learningStyle}
                  onChange={(e) => setLearningStyle(e.target.value as typeof learningStyle)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option>Hands-on Projects</option>
                  <option>Video & Visual</option>
                  <option>Reading & Docs</option>
                  <option>Interactive Quizzes</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="ob-goals" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                90-Day Learning Goal
              </label>
              <textarea
                id="ob-goals"
                rows={3}
                value={learningGoals}
                onChange={(e) => setLearningGoals(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5]"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Career Plan...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Save Profile & Build Roadmap</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
