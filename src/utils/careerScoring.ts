import type {
  InterviewRecord,
  OpportunityItem,
  ProjectItem,
  ResumeData,
  RoadmapStage,
  SkillEntry,
  StudentProfile,
} from '../types/career';

export interface ReadinessFactor {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
  detail: string;
}

export interface CareerReadinessResult {
  total: number;
  band: 'Early Explorer' | 'Building Momentum' | 'Internship Ready' | 'Placement Ready';
  factors: ReadinessFactor[];
  nextHighestImpactAction: string;
}

export function calculateCareerReadiness(input: {
  skills: SkillEntry[];
  projects: ProjectItem[];
  roadmapStages: RoadmapStage[];
  resume?: ResumeData;
  interviews: InterviewRecord[];
  learningHours: number;
}): CareerReadinessResult {
  // 1. Skills (max 25): breadth + proficiency
  const skillCount = input.skills.length;
  const avgProf =
    skillCount > 0
      ? input.skills.reduce((acc, s) => acc + Math.min(100, Math.max(0, s.proficiency)), 0) / skillCount
      : 0;
  const breadthRatio = Math.min(1, skillCount / 8);
  const skillsScore = Math.round((breadthRatio * 0.45 + (avgProf / 100) * 0.55) * 25);

  // 2. Projects (max 25): completed projects count + active builds
  const completedProjects = input.projects.filter((p) => p.status === 'Completed').length;
  const activeProjects = input.projects.filter((p) => p.status === 'In Progress').length;
  const projectPoints = Math.min(25, completedProjects * 8 + activeProjects * 4);

  // 3. Learning & Roadmap Progress (max 20)
  const allTasks = input.roadmapStages.flatMap((s) => s.tasks);
  const doneTasks = allTasks.filter((t) => t.completed).length;
  const roadmapRatio = allTasks.length > 0 ? doneTasks / allTasks.length : 0;
  const hoursRatio = Math.min(1, input.learningHours / 40);
  const learningScore = Math.round((roadmapRatio * 0.65 + hoursRatio * 0.35) * 20);

  // 4. Resume Completeness (max 15)
  const resumeEval = input.resume ? evaluateResumeLocal(input.resume) : { score: 0 };
  const resumeScore = Math.round((resumeEval.score / 100) * 15);

  // 5. Interview Preparation (max 15)
  const interviewCount = input.interviews.length;
  const avgInterview =
    interviewCount > 0
      ? input.interviews.reduce((sum, i) => sum + i.overallScore, 0) / interviewCount
      : 0;
  const interviewScore = Math.round(
    (Math.min(1, interviewCount / 3) * 0.45 + (avgInterview / 100) * 0.55) * 15
  );

  const total = Math.min(100, skillsScore + projectPoints + learningScore + resumeScore + interviewScore);

  const factors: ReadinessFactor[] = [
    {
      id: 'skills',
      label: 'Skills Coverage',
      score: skillsScore,
      maxScore: 25,
      percentage: Math.round((skillsScore / 25) * 100),
      detail: `${skillCount} skills logged · ${Math.round(avgProf)}% avg self-reported proficiency`,
    },
    {
      id: 'projects',
      label: 'Practical Projects',
      score: projectPoints,
      maxScore: 25,
      percentage: Math.round((projectPoints / 25) * 100),
      detail: `${completedProjects} completed · ${activeProjects} in progress`,
    },
    {
      id: 'learning',
      label: 'Roadmap & Learning',
      score: learningScore,
      maxScore: 20,
      percentage: Math.round((learningScore / 20) * 100),
      detail: `${doneTasks}/${allTasks.length || 1} roadmap tasks · ${input.learningHours}h logged`,
    },
    {
      id: 'resume',
      label: 'Resume Completeness',
      score: resumeScore,
      maxScore: 15,
      percentage: Math.round((resumeScore / 15) * 100),
      detail: input.resume ? `${resumeEval.score}/100 structure & clarity score` : 'No resume drafted yet',
    },
    {
      id: 'interview',
      label: 'Interview Readiness',
      score: interviewScore,
      maxScore: 15,
      percentage: Math.round((interviewScore / 15) * 100),
      detail: interviewCount > 0 ? `${interviewCount} mock sessions · ${Math.round(avgInterview)}% avg` : 'No mock sessions completed yet',
    },
  ];

  const lowest = [...factors].sort((a, b) => a.percentage - b.percentage)[0];
  const actionMap: Record<string, string> = {
    skills: 'Raise your core technical skills proficiency or add target role skills in the Skill Gap Analyzer.',
    projects: 'Complete and publish one more portfolio project with documentation and a live demo.',
    learning: 'Complete your next active roadmap milestone tasks to advance your weekly learning streak.',
    resume: 'Fill out quantified project bullets and run the AI Resume Analyzer against a target job description.',
    interview: 'Complete a mock interview session in the Interview Prep Studio to build response structure.',
  };

  let band: CareerReadinessResult['band'] = 'Early Explorer';
  if (total >= 80) band = 'Placement Ready';
  else if (total >= 60) band = 'Internship Ready';
  else if (total >= 35) band = 'Building Momentum';

  return {
    total,
    band,
    factors,
    nextHighestImpactAction: actionMap[lowest?.id ?? 'learning'],
  };
}

export interface SkillGapItem {
  skill: string;
  currentProficiency: number;
  targetProficiency: number;
  status: 'Strong' | 'Developing' | 'Missing';
  priority: 'High' | 'Medium' | 'Low';
  estimatedHours: number;
}

export interface LocalSkillGapAnalysis {
  strongSkills: SkillGapItem[];
  developingSkills: SkillGapItem[];
  missingSkills: SkillGapItem[];
  allItems: SkillGapItem[];
  readinessPercentage: number;
  totalEstimatedHours: number;
}

const ROLE_SKILL_BENCHMARKS: Record<string, { skill: string; target: number; priority: 'High' | 'Medium' | 'Low'; hours: number }[]> = {
  'Full Stack Developer': [
    { skill: 'TypeScript', target: 85, priority: 'High', hours: 20 },
    { skill: 'React', target: 85, priority: 'High', hours: 24 },
    { skill: 'Node.js', target: 80, priority: 'High', hours: 22 },
    { skill: 'SQL / PostgreSQL', target: 75, priority: 'High', hours: 18 },
    { skill: 'REST & API Design', target: 80, priority: 'Medium', hours: 14 },
    { skill: 'System Design', target: 70, priority: 'Medium', hours: 25 },
    { skill: 'Docker & CI/CD', target: 65, priority: 'Low', hours: 16 },
    { skill: 'Automated Testing', target: 70, priority: 'Medium', hours: 14 },
  ],
  'AI Engineer': [
    { skill: 'Python', target: 90, priority: 'High', hours: 20 },
    { skill: 'Machine Learning', target: 80, priority: 'High', hours: 32 },
    { skill: 'Deep Learning / PyTorch', target: 75, priority: 'High', hours: 36 },
    { skill: 'LLM & Prompt Engineering', target: 80, priority: 'High', hours: 18 },
    { skill: 'RAG & Vector Databases', target: 75, priority: 'Medium', hours: 16 },
    { skill: 'Data Structures & Algorithms', target: 75, priority: 'Medium', hours: 28 },
    { skill: 'FastAPI / Model Serving', target: 70, priority: 'Medium', hours: 16 },
    { skill: 'MLOps & Evaluation', target: 65, priority: 'Low', hours: 18 },
  ],
  'Data Scientist': [
    { skill: 'Python', target: 85, priority: 'High', hours: 20 },
    { skill: 'Statistics & Probability', target: 85, priority: 'High', hours: 26 },
    { skill: 'Pandas & Data Wrangling', target: 85, priority: 'High', hours: 16 },
    { skill: 'SQL / PostgreSQL', target: 80, priority: 'High', hours: 18 },
    { skill: 'Machine Learning', target: 80, priority: 'High', hours: 30 },
    { skill: 'Data Visualization', target: 75, priority: 'Medium', hours: 14 },
    { skill: 'A/B Testing & Experimentation', target: 70, priority: 'Medium', hours: 16 },
  ],
  'Cybersecurity Analyst': [
    { skill: 'Networking & TCP/IP', target: 85, priority: 'High', hours: 24 },
    { skill: 'Linux Administration', target: 80, priority: 'High', hours: 20 },
    { skill: 'OWASP Top 10 & AppSec', target: 80, priority: 'High', hours: 22 },
    { skill: 'SIEM & Threat Detection', target: 75, priority: 'High', hours: 24 },
    { skill: 'Python Scripting', target: 70, priority: 'Medium', hours: 18 },
    { skill: 'Cloud Security IAM', target: 70, priority: 'Medium', hours: 18 },
  ],
  'Cloud Engineer': [
    { skill: 'Linux & Shell Scripting', target: 80, priority: 'High', hours: 18 },
    { skill: 'Cloud Architecture (GCP/AWS)', target: 85, priority: 'High', hours: 28 },
    { skill: 'Docker & Containers', target: 80, priority: 'High', hours: 18 },
    { skill: 'Kubernetes', target: 75, priority: 'Medium', hours: 28 },
    { skill: 'Terraform / IaC', target: 75, priority: 'Medium', hours: 20 },
    { skill: 'CI/CD Pipelines', target: 75, priority: 'Medium', hours: 16 },
  ],
};

export function analyzeSkillGapLocal(
  currentSkills: SkillEntry[],
  targetCareer: string,
  extraRequiredSkills?: string[]
): LocalSkillGapAnalysis {
  const baseBenchmarks =
    ROLE_SKILL_BENCHMARKS[targetCareer] ?? ROLE_SKILL_BENCHMARKS['Full Stack Developer'];

  const extraItems = (extraRequiredSkills ?? [])
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !baseBenchmarks.some((b) => b.skill.toLowerCase() === s.toLowerCase()))
    .map((skill) => ({ skill, target: 75, priority: 'Medium' as const, hours: 16 }));

  const benchmarks = [...baseBenchmarks, ...extraItems];

  const allItems: SkillGapItem[] = benchmarks.map((req) => {
    const reqLower = req.skill.toLowerCase();
    const matched = currentSkills.find((cs) => {
      const csLower = cs.name.toLowerCase();
      return (
        csLower === reqLower ||
        reqLower.includes(csLower) ||
        csLower.includes(reqLower.split(' ')[0])
      );
    });
    const current = matched ? matched.proficiency : 0;
    let status: SkillGapItem['status'] = 'Missing';
    if (current >= req.target) status = 'Strong';
    else if (current >= 30) status = 'Developing';

    const gapRatio = Math.max(0, req.target - current) / req.target;
    return {
      skill: req.skill,
      currentProficiency: current,
      targetProficiency: req.target,
      status,
      priority: req.priority,
      estimatedHours: status === 'Strong' ? 0 : Math.max(4, Math.round(req.hours * gapRatio)),
    };
  });

  const strongSkills = allItems.filter((i) => i.status === 'Strong');
  const developingSkills = allItems.filter((i) => i.status === 'Developing');
  const missingSkills = allItems.filter((i) => i.status === 'Missing');
  const totalEstimatedHours = allItems.reduce((sum, i) => sum + i.estimatedHours, 0);
  const readinessPercentage =
    allItems.length > 0
      ? Math.round(
          (allItems.reduce((sum, i) => sum + Math.min(1, i.currentProficiency / i.targetProficiency), 0) /
            allItems.length) *
            100
        )
      : 0;

  return {
    strongSkills,
    developingSkills,
    missingSkills,
    allItems,
    readinessPercentage,
    totalEstimatedHours,
  };
}

export interface OpportunityMatch {
  opportunity: OpportunityItem;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export function matchOpportunities(
  opportunities: OpportunityItem[],
  profile: Pick<StudentProfile, 'skills' | 'careerInterests' | 'targetCareer' | 'location'>
): OpportunityMatch[] {
  const userSkillNames = profile.skills.map((s) => s.name.toLowerCase());
  const interestsLower = [
    profile.targetCareer.toLowerCase(),
    ...profile.careerInterests.map((i) => i.toLowerCase()),
  ];

  return opportunities
    .map((opp) => {
      const matchedSkills: string[] = [];
      const missingSkills: string[] = [];

      for (const req of opp.skillsRequired) {
        const r = req.toLowerCase();
        const found = userSkillNames.some(
          (us) => us === r || us.includes(r) || r.includes(us)
        );
        if (found) matchedSkills.push(req);
        else missingSkills.push(req);
      }

      const skillScore =
        opp.skillsRequired.length > 0
          ? (matchedSkills.length / opp.skillsRequired.length) * 65
          : 40;

      const textBlob = `${opp.title} ${opp.description} ${opp.category}`.toLowerCase();
      const interestHits = interestsLower.filter(
        (term) => term.length > 2 && textBlob.includes(term.split(' ')[0])
      ).length;
      const interestScore = Math.min(25, interestHits * 12 + 5);

      const locationScore =
        opp.workMode === 'Remote' ||
        (profile.location &&
          opp.location.toLowerCase().includes(profile.location.split(',')[0].toLowerCase()))
          ? 10
          : 4;

      const matchScore = Math.min(98, Math.round(skillScore + interestScore + locationScore));

      return {
        opportunity: opp,
        matchScore,
        matchedSkills,
        missingSkills,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

export interface ResumeEvaluationResult {
  score: number;
  checks: { label: string; passed: boolean; points: number; maxPoints: number; note: string }[];
  missingKeywords: string[];
}

export function evaluateResumeLocal(
  resume: ResumeData,
  jobDescription?: string
): ResumeEvaluationResult {
  const hasContact = Boolean(resume.personal.fullName && resume.personal.email);
  const hasLinks = Boolean(resume.personal.github || resume.personal.linkedin);
  const hasObjective = resume.objective.trim().length >= 40;
  const hasEducation = resume.education.length > 0;
  const hasSkills = resume.skills.length >= 5;
  const projectBullets = resume.projects.flatMap((p) => p.bullets);
  const expBullets = resume.experience.flatMap((e) => e.bullets);
  const allBullets = [...projectBullets, ...expBullets];
  const quantifiedCount = allBullets.filter((b) => /\d+%|\d+\+|\d+x|\$\d+|\d+ms|\d+ users/i.test(b)).length;

  const checks = [
    {
      label: 'Contact & Professional Links',
      passed: hasContact && hasLinks,
      points: (hasContact ? 10 : 0) + (hasLinks ? 5 : 0),
      maxPoints: 15,
      note: hasLinks ? 'Name, email, and GitHub/LinkedIn present' : 'Add GitHub or LinkedIn URL',
    },
    {
      label: 'Targeted Career Summary',
      passed: hasObjective,
      points: hasObjective ? 15 : 5,
      maxPoints: 15,
      note: hasObjective ? 'Clear summary with role focus' : 'Expand career objective to 2–3 focused lines',
    },
    {
      label: 'Education & Technical Skills',
      passed: hasEducation && hasSkills,
      points: (hasEducation ? 10 : 0) + (hasSkills ? 15 : Math.min(10, resume.skills.length * 2)),
      maxPoints: 25,
      note: `${resume.skills.length} skills listed`,
    },
    {
      label: 'Projects & Experience Depth',
      passed: resume.projects.length >= 2 && allBullets.length >= 4,
      points: Math.min(25, resume.projects.length * 8 + resume.experience.length * 5),
      maxPoints: 25,
      note: `${resume.projects.length} projects · ${resume.experience.length} experience entries`,
    },
    {
      label: 'Quantified Impact Metrics',
      passed: quantifiedCount >= 2,
      points: Math.min(20, quantifiedCount * 7),
      maxPoints: 20,
      note: `${quantifiedCount} bullet points include measurable numbers`,
    },
  ];

  const score = checks.reduce((s, c) => s + c.points, 0);

  let missingKeywords: string[] = [];
  if (jobDescription && jobDescription.trim().length > 10) {
    const resumeText = JSON.stringify(resume).toLowerCase();
    const commonTech = [
      'TypeScript',
      'React',
      'Node.js',
      'Python',
      'SQL',
      'PostgreSQL',
      'Docker',
      'Kubernetes',
      'AWS',
      'GCP',
      'REST',
      'GraphQL',
      'Git',
      'CI/CD',
      'PyTorch',
      'TensorFlow',
      'LLM',
      'Testing',
      'Agile',
    ];
    missingKeywords = commonTech.filter(
      (kw) =>
        jobDescription.toLowerCase().includes(kw.toLowerCase()) &&
        !resumeText.includes(kw.toLowerCase())
    );
  }

  return { score, checks, missingKeywords };
}
