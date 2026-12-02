import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCareerReadiness,
  evaluateResumeLocal,
  matchOpportunities,
} from './careerScoring';
import type { ResumeData, SkillEntry } from '../types/career';

test('calculateCareerReadiness handles boundary edge cases', () => {
  const zeroState = calculateCareerReadiness({
    skills: [],
    projects: [],
    roadmapStages: [],
    resume: null as unknown as ResumeData,
    interviews: [],
    learningHours: 0,
  });

  assert.equal(zeroState.total, 0, 'Zero state total must be 0');
  assert.equal(zeroState.band, 'Early Explorer');
  assert.ok(zeroState.nextHighestImpactAction.length > 0);

  const maxSkills: SkillEntry[] = Array.from({ length: 15 }, (_, i) => ({
    name: `Skill ${i}`,
    category: 'Technical',
    proficiency: 95,
    level: 'Advanced',
  }));

  const maxProjects = Array.from({ length: 6 }, (_, i) => ({
    id: `proj-${i}`,
    title: `Project ${i}`,
    category: 'Web Development' as const,
    status: 'Completed' as const,
    description: 'High impact project',
    techStack: ['TypeScript', 'React', 'Node.js'],
    githubUrl: 'https://github.com/test',
    liveUrl: 'https://test.com',
    completionDate: '2026-11-01',
    createdAt: '2026-10-01',
  }));

  const maxRoadmap = [
    {
      id: 'st-1',
      stageNumber: 1,
      title: 'Advanced Full Stack',
      objective: 'Mastery',
      skills: ['TypeScript'],
      topics: ['Advanced'],
      resources: [],
      tasks: [
        { id: 't1', title: 'Task 1', completed: true },
        { id: 't2', title: 'Task 2', completed: true },
        { id: 't3', title: 'Task 3', completed: true },
        { id: 't4', title: 'Task 4', completed: true },
      ],
      projectSuggestion: 'App',
      estimatedDuration: '4 weeks',
      startDate: '2026-09-01',
      endDate: '2026-10-01',
      status: 'Completed' as const,
    },
  ];

  const maxResume: ResumeData = {
    id: 'r-max',
    title: 'Senior Profile',
    template: 'Modern Linear',
    personal: {
      fullName: 'Aarav Sharma',
      email: 'aarav@example.edu',
      phone: '+91 99999 88888',
      location: 'Bengaluru',
      linkedin: 'https://linkedin.com',
      github: 'https://github.com',
      portfolio: 'https://aarav.dev',
    },
    objective: 'Motivated software engineer with experience building scalable distributed web platforms.',
    education: [{ institution: 'NIT', degree: 'B.Tech', period: '2023-2027', gpa: '9.2/10' }],
    skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'],
    projects: [
      {
        name: 'Distributed Engine',
        tech: 'TypeScript, Go, Redis',
        bullets: [
          'Decreased p99 response times by 38% across 120,000 monthly active users',
          'Automated CI/CD deployment pipelines saving 14 engineering hours per sprint',
        ],
      },
    ],
    experience: [],
    certifications: [],
    achievements: [],
    responsibilities: [],
    updatedAt: '2026-12-01',
  };

  const maxInterviews = [
    {
      id: 'int-1',
      role: 'Full Stack Engineer',
      category: 'Technical' as const,
      difficulty: 'Advanced' as const,
      questionsCount: 5,
      overallScore: 94,
      communicationScore: 90,
      technicalScore: 95,
      relevanceScore: 92,
      structureScore: 93,
      strengths: ['Deep TS understanding'],
      improvements: [],
      practiceTopics: [],
      createdAt: '2026-11-20',
    },
  ];

  const saturated = calculateCareerReadiness({
    skills: maxSkills,
    projects: maxProjects,
    roadmapStages: maxRoadmap,
    resume: maxResume,
    interviews: maxInterviews,
    learningHours: 50,
  });

  assert.ok(saturated.total <= 100, 'Score must never exceed 100');
  assert.ok(saturated.total >= 85, 'Saturated profile should have top tier score');
  assert.equal(saturated.band, 'Placement Ready');
});

test('evaluateResumeLocal awards points for quantified bullet points', () => {
  const resumeWithNumbers: ResumeData = {
    id: 'r1',
    title: 'Quantified Resume',
    template: 'Modern Linear',
    personal: { fullName: 'Candidate', email: 'c@test.com', phone: '', location: '', linkedin: '', github: '', portfolio: '' },
    objective: 'Engineering student passionate about performant software.',
    education: [{ institution: 'Univ', degree: 'BS', period: '2022-2026', gpa: '9/10' }],
    skills: ['Python', 'Docker', 'Kubernetes'],
    projects: [
      {
        name: 'Telemetry Monitor',
        tech: 'Python, Docker',
        bullets: [
          'Scaled system throughput by 45% handling 10,000 requests per second',
          'Reduced server costs by $1,200 annually via automated container orchestration',
        ],
      },
    ],
    experience: [],
    certifications: [],
    achievements: [],
    responsibilities: [],
    updatedAt: '2026-12-01',
  };

  const resumeWithoutNumbers: ResumeData = {
    ...resumeWithNumbers,
    projects: [
      {
        name: 'Telemetry Monitor',
        tech: 'Python, Docker',
        bullets: [
          'Worked on system throughput and helped with requests',
          'Helped reduce server costs using container orchestration',
        ],
      },
    ],
  };

  const resA = evaluateResumeLocal(resumeWithNumbers, 'Looking for Python and Docker');
  const resB = evaluateResumeLocal(resumeWithoutNumbers, 'Looking for Python and Docker');

  const scoreA = resA.checks.find(c => c.label.includes('Quantified'))?.points ?? 0;
  const scoreB = resB.checks.find(c => c.label.includes('Quantified'))?.points ?? 0;

  assert.ok(scoreA > scoreB, 'Quantified bullets must yield higher score points');
  assert.ok(resA.score >= resB.score);
});
