import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeSkillGapLocal,
  calculateCareerReadiness,
  evaluateResumeLocal,
  matchOpportunities,
} from './careerScoring';
import type { OpportunityItem, ProjectItem, ResumeData, RoadmapStage, SkillEntry } from '../types/career';

const sampleSkills: SkillEntry[] = [
  { name: 'TypeScript', category: 'Programming', proficiency: 85, level: 'Advanced' },
  { name: 'React', category: 'Technical', proficiency: 88, level: 'Advanced' },
  { name: 'Node.js', category: 'Technical', proficiency: 55, level: 'Intermediate' },
  { name: 'SQL / PostgreSQL', category: 'Technical', proficiency: 45, level: 'Intermediate' },
];

const sampleProjects: ProjectItem[] = [
  {
    id: 'p1',
    title: 'Cloud Task Engine',
    category: 'Web Development',
    status: 'Completed',
    description: 'Full-stack task board',
    techStack: ['React', 'TypeScript'],
    githubUrl: 'https://github.com/example/cloud-task',
    liveUrl: 'https://example.com',
    completionDate: '2026-10-01',
    createdAt: '2026-09-01',
  },
];

const sampleRoadmap: RoadmapStage[] = [
  {
    id: 's1',
    stageNumber: 1,
    title: 'Foundations',
    objective: 'Build fundamentals',
    skills: ['TypeScript'],
    topics: ['Types'],
    resources: [],
    tasks: [
      { id: 't1', title: 'Task 1', completed: true },
      { id: 't2', title: 'Task 2', completed: false },
    ],
    projectSuggestion: 'CLI tool',
    estimatedDuration: '2 weeks',
    startDate: '2026-11-01',
    endDate: '2026-11-14',
    status: 'In Progress',
  },
];

const sampleResume: ResumeData = {
  id: 'r1',
  title: 'Primary Resume',
  template: 'Modern Linear',
  personal: {
    fullName: 'Aarav Sharma',
    email: 'aarav@example.edu',
    phone: '+91 98765 00000',
    location: 'Bengaluru, India',
    linkedin: 'https://linkedin.com/in/aarav',
    github: 'https://github.com/aarav',
    portfolio: '',
  },
  objective: 'Computer Science undergraduate building reliable full-stack applications and AI tooling.',
  education: [{ institution: 'NIT Bengaluru', degree: 'B.Tech CSE', period: '2023–2027', gpa: '8.8/10' }],
  skills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Python'],
  projects: [
    {
      name: 'Cloud Task Engine',
      tech: 'React, Node.js',
      bullets: ['Reduced API latency by 42% using indexed PostgreSQL queries', 'Served 350+ student beta testers'],
    },
  ],
  experience: [],
  certifications: [],
  achievements: [],
  responsibilities: [],
  updatedAt: '2026-12-01',
};

test('calculateCareerReadiness produces bounded 0-100 explainable breakdown', () => {
  const result = calculateCareerReadiness({
    skills: sampleSkills,
    projects: sampleProjects,
    roadmapStages: sampleRoadmap,
    resume: sampleResume,
    interviews: [],
    learningHours: 20,
  });

  assert.ok(result.total >= 0 && result.total <= 100);
  assert.equal(result.factors.length, 5);
  const sum = result.factors.reduce((s, f) => s + f.score, 0);
  assert.equal(sum, result.total);
  assert.ok(result.nextHighestImpactAction.length > 10);
});

test('analyzeSkillGapLocal classifies Strong, Developing, and Missing skills accurately', () => {
  const analysis = analyzeSkillGapLocal(sampleSkills, 'Full Stack Developer', ['GraphQL']);
  assert.ok(analysis.strongSkills.some((s) => s.skill === 'TypeScript'));
  assert.ok(analysis.developingSkills.some((s) => s.skill === 'Node.js'));
  assert.ok(analysis.missingSkills.some((s) => s.skill === 'Docker & CI/CD'));
  assert.ok(analysis.missingSkills.some((s) => s.skill === 'GraphQL'));
  assert.ok(analysis.totalEstimatedHours > 0);
});

test('matchOpportunities ranks higher skill overlap first', () => {
  const opps: OpportunityItem[] = [
    {
      id: 'o1',
      title: 'Cybersecurity Intern (Sample)',
      organization: 'DemoSec',
      category: 'Internship',
      description: 'SOC monitoring',
      skillsRequired: ['SIEM', 'Linux', 'OWASP'],
      eligibility: 'B.Tech',
      location: 'Remote',
      workMode: 'Remote',
      experienceLevel: 'Beginner',
      compensation: 'Paid',
      deadline: '2026-12-30',
      applicationUrl: '#demo',
      source: 'Demo Catalog',
      sourceType: 'demo',
      lastVerified: '2026-12-01',
      isDemoData: true,
    },
    {
      id: 'o2',
      title: 'Full Stack Engineering Intern (Sample)',
      organization: 'DemoStack',
      category: 'Internship',
      description: 'Build React & TypeScript dashboards',
      skillsRequired: ['React', 'TypeScript', 'Node.js'],
      eligibility: 'B.Tech',
      location: 'Bengaluru',
      workMode: 'Remote',
      experienceLevel: 'Intermediate',
      compensation: 'Paid',
      deadline: '2026-12-28',
      applicationUrl: '#demo',
      source: 'Demo Catalog',
      sourceType: 'demo',
      lastVerified: '2026-12-01',
      isDemoData: true,
    },
  ];

  const ranked = matchOpportunities(opps, {
    skills: sampleSkills,
    careerInterests: ['Full Stack', 'Web Development'],
    targetCareer: 'Full Stack Developer',
    location: 'Bengaluru',
  });

  assert.equal(ranked[0].opportunity.id, 'o2');
  assert.ok(ranked[0].matchScore > ranked[1].matchScore);
  assert.equal(ranked[0].matchedSkills.length, 3);
});

test('evaluateResumeLocal detects missing JD keywords and quantified bullets', () => {
  const evalResult = evaluateResumeLocal(sampleResume, 'Looking for React, TypeScript, Docker, and Kubernetes skills.');
  assert.ok(evalResult.score >= 60);
  assert.ok(evalResult.missingKeywords.includes('Docker'));
  assert.ok(evalResult.missingKeywords.includes('Kubernetes'));
  assert.ok(!evalResult.missingKeywords.includes('React'));
});
