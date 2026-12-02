import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGamification } from './gamification';
import type { ProjectItem, RoadmapStage, SkillEntry } from '../types/career';

const skills: SkillEntry[] = [
  { name: 'TypeScript', category: 'Programming', proficiency: 85, level: 'Advanced' },
  { name: 'React', category: 'Technical', proficiency: 82, level: 'Advanced' },
  { name: 'Node.js', category: 'Technical', proficiency: 74, level: 'Intermediate' },
  { name: 'PostgreSQL', category: 'Technical', proficiency: 70, level: 'Intermediate' },
];

const projects: ProjectItem[] = [
  {
    id: 'p1',
    title: 'PulseML',
    category: 'AI and Machine Learning',
    status: 'Completed',
    description: 'Telemetry dashboard',
    techStack: ['React', 'Python'],
    githubUrl: 'https://github.com/example/pulseml',
    liveUrl: 'https://example.com',
    completionDate: '2026-10-01',
    createdAt: '2026-09-01',
  },
  {
    id: 'p2',
    title: 'MeshFlow',
    category: 'Cloud Computing',
    status: 'Completed',
    description: 'Pipeline visualizer',
    techStack: ['Node.js', 'Docker'],
    githubUrl: 'https://github.com/example/meshflow',
    liveUrl: '',
    completionDate: '2026-11-01',
    createdAt: '2026-10-01',
  },
];

const roadmapStages: RoadmapStage[] = [
  {
    id: 's1',
    stageNumber: 1,
    title: 'Stage 1',
    objective: 'Build basics',
    skills: ['TypeScript'],
    topics: ['Types'],
    resources: [],
    tasks: [
      { id: 't1', title: 'Task 1', completed: true },
      { id: 't2', title: 'Task 2', completed: true },
      { id: 't3', title: 'Task 3', completed: true },
      { id: 't4', title: 'Task 4', completed: true },
      { id: 't5', title: 'Task 5', completed: true },
    ],
    projectSuggestion: 'CLI',
    estimatedDuration: '2 weeks',
    startDate: '2026-11-01',
    endDate: '2026-11-15',
    status: 'Completed',
  },
];

test('calculateGamification computes XP, level progression, and earned badges accurately', () => {
  const result = calculateGamification({
    skills,
    projects,
    roadmapStages,
    interviews: [],
    applications: [],
    learningHours: 18,
    weeklyStreak: 6,
    dailyChallengeCompleted: true,
    assessmentCompleted: true,
  });

  assert.ok(result.totalXp > 500);
  assert.ok(result.level >= 3);
  assert.ok(result.levelProgressPct >= 0 && result.levelProgressPct < 100);
  assert.equal(result.badges.length, 8);
  assert.ok(result.badges.find((b) => b.id === 'first-ship')?.unlocked);
  assert.ok(result.badges.find((b) => b.id === 'portfolio-pro')?.unlocked);
  assert.ok(result.badges.find((b) => b.id === 'roadmap-navigator')?.unlocked);
  assert.ok(result.badges.find((b) => b.id === 'streak-keeper')?.unlocked);
  assert.ok(result.badges.find((b) => b.id === 'skill-sharpener')?.unlocked);
  assert.equal(result.badges.find((b) => b.id === 'interview-challenger')?.unlocked, false);
});

test('calculateGamification handles zero-state newcomer profile without errors', () => {
  const empty = calculateGamification({
    skills: [],
    projects: [],
    roadmapStages: [],
    interviews: [],
    applications: [],
    learningHours: 0,
    weeklyStreak: 0,
    dailyChallengeCompleted: false,
    assessmentCompleted: false,
  });

  assert.equal(empty.totalXp, 0);
  assert.equal(empty.level, 1);
  assert.equal(empty.unlockedBadgesCount, 0);
  assert.equal(empty.completedChallengesCount, 0);
});
