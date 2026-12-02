import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeSkillGapLocal,
  calculateCareerReadiness,
  evaluateResumeLocal,
  matchOpportunities,
} from './careerScoring';
import { calculateGamification } from './gamification';
import type { OpportunityItem, ProjectItem, ResumeData, RoadmapStage, SkillEntry } from '../types/career';

test('Workflow 1: Skill acquisition directly translates to higher Career Readiness and XP progression', () => {
  const initialSkills: SkillEntry[] = [
    { name: 'TypeScript', category: 'Programming', proficiency: 40, level: 'Beginner' },
  ];
  const initialProjects: ProjectItem[] = [];
  const initialRoadmap: RoadmapStage[] = [
    {
      id: 'st-1',
      stageNumber: 1,
      title: 'Foundations',
      objective: 'Core basics',
      skills: ['TypeScript'],
      topics: ['Variables', 'Types'],
      resources: [],
      tasks: [{ id: 't-1', title: 'Install Node & TS', completed: false }],
      projectSuggestion: 'CLI',
      estimatedDuration: '1 week',
      startDate: '2026-11-01',
      endDate: '2026-11-07',
      status: 'In Progress',
    },
  ];

  const initialReadiness = calculateCareerReadiness({
    skills: initialSkills,
    projects: initialProjects,
    roadmapStages: initialRoadmap,
    resume: null as unknown as ResumeData,
    interviews: [],
    learningHours: 2,
  });

  const initialGamification = calculateGamification({
    skills: initialSkills,
    projects: initialProjects,
    roadmapStages: initialRoadmap,
    interviews: [],
    applications: [],
    learningHours: 2,
    weeklyStreak: 1,
    dailyChallengeCompleted: false,
    assessmentCompleted: true,
  });

  // Step 2: Student completes task, ships project, and levels up skill
  const advancedSkills: SkillEntry[] = [
    { name: 'TypeScript', category: 'Programming', proficiency: 85, level: 'Advanced' },
    { name: 'React', category: 'Technical', proficiency: 80, level: 'Advanced' },
    { name: 'PostgreSQL', category: 'Technical', proficiency: 75, level: 'Intermediate' },
  ];
  const shippedProjects: ProjectItem[] = [
    {
      id: 'p-1',
      title: 'Real-time Career Dashboard',
      category: 'Web Development',
      status: 'Completed',
      description: 'Production React application',
      techStack: ['React', 'TypeScript', 'Tailwind'],
      githubUrl: 'https://github.com/student/career-app',
      liveUrl: 'https://career-app.demo',
      completionDate: '2026-11-25',
      createdAt: '2026-11-01',
    },
  ];
  const updatedRoadmap: RoadmapStage[] = [
    {
      ...initialRoadmap[0],
      status: 'Completed',
      tasks: [{ id: 't-1', title: 'Install Node & TS', completed: true }],
    },
  ];

  const updatedReadiness = calculateCareerReadiness({
    skills: advancedSkills,
    projects: shippedProjects,
    roadmapStages: updatedRoadmap,
    resume: null as unknown as ResumeData,
    interviews: [],
    learningHours: 15,
  });

  const updatedGamification = calculateGamification({
    skills: advancedSkills,
    projects: shippedProjects,
    roadmapStages: updatedRoadmap,
    interviews: [],
    applications: [],
    learningHours: 15,
    weeklyStreak: 4,
    dailyChallengeCompleted: true,
    assessmentCompleted: true,
  });

  // Verification: Both readiness and XP must strictly increase
  assert.ok(
    updatedReadiness.total > initialReadiness.total,
    `Readiness must increase from ${initialReadiness.total} to ${updatedReadiness.total}`
  );
  assert.ok(
    updatedGamification.totalXp > initialGamification.totalXp,
    `XP must increase from ${initialGamification.totalXp} to ${updatedGamification.totalXp}`
  );
  assert.ok(updatedGamification.level >= initialGamification.level);
  assert.ok(updatedGamification.badges.some((b) => b.id === 'first-ship' && b.unlocked));
});

test('Workflow 2: Opportunity recommendation filtering strictly respects skill prerequisites', () => {
  const studentSkills: SkillEntry[] = [
    { name: 'Python', category: 'Programming', proficiency: 90, level: 'Advanced' },
    { name: 'TensorFlow', category: 'Technical', proficiency: 85, level: 'Advanced' },
    { name: 'Pandas', category: 'Technical', proficiency: 80, level: 'Advanced' },
  ];

  const opportunities: OpportunityItem[] = [
    {
      id: 'ml-intern',
      title: 'Machine Learning Research Intern (Sample)',
      organization: 'AI Labs',
      category: 'Internship',
      description: 'Train deep learning models',
      skillsRequired: ['Python', 'TensorFlow', 'Pandas'],
      eligibility: 'B.Tech / M.Tech',
      location: 'Remote',
      workMode: 'Remote',
      experienceLevel: 'Intermediate',
      compensation: 'Paid',
      deadline: '2026-12-31',
      applicationUrl: '#sample',
      source: 'Demo Catalog',
      sourceType: 'demo',
      lastVerified: '2026-12-01',
      isDemoData: true,
    },
    {
      id: 'ios-intern',
      title: 'iOS Swift Developer Intern (Sample)',
      organization: 'AppWorks',
      category: 'Internship',
      description: 'Native iOS Swift app development',
      skillsRequired: ['Swift', 'SwiftUI', 'Xcode', 'CoreData'],
      eligibility: 'B.Tech',
      location: 'Remote',
      workMode: 'Remote',
      experienceLevel: 'Beginner',
      compensation: 'Paid',
      deadline: '2026-12-31',
      applicationUrl: '#sample',
      source: 'Demo Catalog',
      sourceType: 'demo',
      lastVerified: '2026-12-01',
      isDemoData: true,
    },
  ];

  const ranked = matchOpportunities(opportunities, {
    skills: studentSkills,
    careerInterests: ['Artificial Intelligence', 'Data Science'],
    targetCareer: 'AI and Machine Learning Engineer',
    location: 'Remote',
  });

  assert.equal(ranked[0].opportunity.id, 'ml-intern', 'ML internship must rank first');
  assert.ok(ranked[0].matchScore >= 80, 'ML match score should be >= 80%');
  assert.equal(ranked[0].matchedSkills.length, 3);
  assert.ok(ranked[0].matchScore > ranked[1].matchScore);
});
