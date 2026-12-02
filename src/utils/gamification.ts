import type {
  BadgeStatus,
  GamificationSummary,
  InterviewRecord,
  ProjectItem,
  ResumeData,
  RoadmapStage,
  SkillEntry,
  TrackedApplication,
  WeeklyChallengeItem,
} from '../types/career';

export interface GamificationInput {
  skills: SkillEntry[];
  projects: ProjectItem[];
  roadmapStages: RoadmapStage[];
  interviews: InterviewRecord[];
  applications: TrackedApplication[];
  learningHours: number;
  weeklyStreak: number;
  dailyChallengeCompleted: boolean;
  assessmentCompleted: boolean;
  resume?: ResumeData;
}

const LEVEL_TITLES = [
  'Career Explorer',
  'Skill Apprentice',
  'Active Builder',
  'Roadmap Navigator',
  'Portfolio Crafter',
  'Systems Thinker',
  'Interview Challenger',
  'Placement Contender',
  'Career Architect',
  'Principal Launchpad',
];

const XP_PER_LEVEL = 250;

export function calculateGamification(input: GamificationInput): GamificationSummary {
  const roadmapTasksDone = input.roadmapStages.reduce(
    (sum, s) => sum + s.tasks.filter((t) => t.completed).length,
    0
  );
  const completedProjects = input.projects.filter((p) => p.status === 'Completed').length;
  const activeProjects = input.projects.filter((p) => p.status === 'In Progress').length;
  const projectsWithLinks = input.projects.filter(
    (p) => p.status === 'Completed' && (Boolean(p.githubUrl) || Boolean(p.liveUrl))
  ).length;
  const strongSkillsCount = input.skills.filter((s) => s.proficiency >= 70).length;
  const interviewsCount = input.interviews.length;
  const hasQuantifiedResume = Boolean(
    input.resume &&
      [...input.resume.projects.flatMap((p) => p.bullets), ...input.resume.experience.flatMap((e) => e.bullets)]
        .some((b) => /\d+%|\d+\+|\d+x/i.test(b))
  );

  const badges: BadgeStatus[] = [
    {
      id: 'first-ship',
      title: 'First Project Shipped',
      description: 'Complete at least 1 practical portfolio project.',
      category: 'Builder',
      xpReward: 60,
      unlocked: completedProjects >= 1,
      progress: Math.min(1, completedProjects),
      target: 1,
    },
    {
      id: 'portfolio-pro',
      title: 'Verified Portfolio Builder',
      description: 'Complete 2+ projects with GitHub or live demo links.',
      category: 'Builder',
      xpReward: 90,
      unlocked: projectsWithLinks >= 2,
      progress: Math.min(2, projectsWithLinks),
      target: 2,
    },
    {
      id: 'roadmap-navigator',
      title: 'Roadmap Navigator',
      description: 'Complete at least 5 milestone tasks across your career roadmap.',
      category: 'Consistency',
      xpReward: 60,
      unlocked: roadmapTasksDone >= 5,
      progress: Math.min(5, roadmapTasksDone),
      target: 5,
    },
    {
      id: 'streak-keeper',
      title: '5-Day Learning Streak',
      description: 'Maintain a 5-day or longer active learning streak.',
      category: 'Consistency',
      xpReward: 50,
      unlocked: input.weeklyStreak >= 5,
      progress: Math.min(5, input.weeklyStreak),
      target: 5,
    },
    {
      id: 'deep-learner',
      title: 'Deep Focus Scholar',
      description: 'Log 15+ cumulative hours in CareerOS learning sessions.',
      category: 'Mastery',
      xpReward: 70,
      unlocked: input.learningHours >= 15,
      progress: Math.min(15, Math.floor(input.learningHours)),
      target: 15,
    },
    {
      id: 'skill-sharpener',
      title: 'Core Skill Mastery',
      description: 'Reach 70%+ proficiency in 4 or more career skills.',
      category: 'Mastery',
      xpReward: 75,
      unlocked: strongSkillsCount >= 4,
      progress: Math.min(4, strongSkillsCount),
      target: 4,
    },
    {
      id: 'interview-challenger',
      title: 'Interview Ready',
      description: 'Complete 2+ AI mock interview evaluation sessions.',
      category: 'Readiness',
      xpReward: 80,
      unlocked: interviewsCount >= 2,
      progress: Math.min(2, interviewsCount),
      target: 2,
    },
    {
      id: 'clarity-seeker',
      title: 'Career Clarity Unlocked',
      description: 'Complete an AI Career Assessment and track 3+ opportunities.',
      category: 'Readiness',
      xpReward: 55,
      unlocked: input.assessmentCompleted && input.applications.length >= 3,
      progress: (input.assessmentCompleted ? 1 : 0) + Math.min(3, input.applications.length),
      target: 4,
    },
  ];

  const weeklyChallenges: WeeklyChallengeItem[] = [
    {
      id: 'wc-roadmap',
      title: 'Milestone Momentum',
      description: 'Complete at least 5 roadmap milestone tasks.',
      xpReward: 75,
      current: Math.min(5, roadmapTasksDone),
      target: 5,
      completed: roadmapTasksDone >= 5,
      route: '/roadmap',
    },
    {
      id: 'wc-learning',
      title: 'Focused Study Sprint',
      description: 'Log at least 16 hours of focused learning & quizzes.',
      xpReward: 75,
      current: Math.min(16, Math.round(input.learningHours)),
      target: 16,
      completed: input.learningHours >= 16,
      route: '/learning',
    },
    {
      id: 'wc-resume',
      title: 'Quantified Resume Craft',
      description: 'Include measurable impact metrics in your resume bullets.',
      xpReward: 60,
      current: hasQuantifiedResume ? 1 : 0,
      target: 1,
      completed: hasQuantifiedResume,
      route: '/resume',
    },
    {
      id: 'wc-interview',
      title: 'Mock Interview Practice',
      description: 'Complete at least 2 scored mock interview sessions.',
      xpReward: 90,
      current: Math.min(2, interviewsCount),
      target: 2,
      completed: interviewsCount >= 2,
      route: '/interview',
    },
  ];

  const badgeXp = badges.filter((b) => b.unlocked).reduce((s, b) => s + b.xpReward, 0);
  const challengeXp = weeklyChallenges.filter((c) => c.completed).reduce((s, c) => s + c.xpReward, 0);
  const activityXp =
    roadmapTasksDone * 25 +
    completedProjects * 80 +
    activeProjects * 30 +
    strongSkillsCount * 20 +
    interviewsCount * 50 +
    Math.round(input.learningHours * 15) +
    (input.dailyChallengeCompleted ? 40 : 0) +
    (input.assessmentCompleted ? 45 : 0);

  const totalXp = activityXp + badgeXp + challengeXp;
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const xpIntoLevel = totalXp % XP_PER_LEVEL;
  const levelProgressPct = Math.round((xpIntoLevel / XP_PER_LEVEL) * 100);
  const levelTitle = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)];

  return {
    totalXp,
    level,
    levelTitle,
    xpIntoLevel,
    xpForNextLevel: XP_PER_LEVEL,
    levelProgressPct,
    badges,
    unlockedBadgesCount: badges.filter((b) => b.unlocked).length,
    weeklyChallenges,
    completedChallengesCount: weeklyChallenges.filter((c) => c.completed).length,
  };
}
