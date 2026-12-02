export type UserRole = 'student' | 'mentor' | 'admin';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface SkillEntry {
  name: string;
  category: 'Programming' | 'Technical' | 'Tools' | 'Soft Skills';
  proficiency: number; // 0-100 self-reported
  level: SkillLevel;
}

export interface StudentProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  college: string;
  degree: string;
  branch: string;
  academicYear: string;
  graduationYear: string;
  location: string;
  careerInterests: string[];
  skills: SkillEntry[];
  careerGoals: {
    desiredJobRole: string;
    dreamCompanies: string[];
    preferredIndustries: string[];
    pathPreference: 'Employment' | 'Higher Studies' | 'Entrepreneurship';
    targetSalaryRange?: string;
  };
  learningPrefs: {
    dailyHours: number;
    learningStyle: 'Hands-on Projects' | 'Video & Visual' | 'Reading & Docs' | 'Interactive Quizzes';
    experienceLevel: SkillLevel;
    learningGoals: string;
  };
  targetCareer: string;
  onboardingCompleted: boolean;
}

export interface RoadmapTask {
  id: string;
  title: string;
  completed: boolean;
  isCustom?: boolean;
  dueDate?: string;
}

export interface RoadmapStage {
  id: string;
  stageNumber: number;
  title: string;
  objective: string;
  skills: string[];
  topics: string[];
  resources: { title: string; type: string; url?: string }[];
  tasks: RoadmapTask[];
  projectSuggestion: string;
  estimatedDuration: string;
  startDate: string;
  endDate: string;
  status: 'Completed' | 'In Progress' | 'Upcoming';
}

export interface ProjectItem {
  id: string;
  title: string;
  category:
    | 'Web Development'
    | 'AI and Machine Learning'
    | 'Data Science'
    | 'Mobile Applications'
    | 'Cybersecurity'
    | 'Cloud Computing'
    | 'IoT'
    | 'Other';
  status: 'Planned' | 'In Progress' | 'Completed';
  description: string;
  techStack: string[];
  githubUrl: string;
  liveUrl: string;
  imageUrl?: string;
  completionDate: string;
  createdAt: string;
}

export type OpportunityCategory =
  | 'Internship'
  | 'Full-time Job'
  | 'Hackathon'
  | 'Coding Competition'
  | 'Workshop'
  | 'Scholarship'
  | 'Fellowship'
  | 'Technical Event'
  | 'Online Challenge'
  | 'Research Opportunity';

export type ApplicationStatus =
  | 'Saved'
  | 'Planning to Apply'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Selected'
  | 'Rejected';

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  category: OpportunityCategory;
  description: string;
  skillsRequired: string[];
  eligibility: string;
  location: string;
  workMode: 'Remote' | 'Onsite' | 'Hybrid';
  experienceLevel: 'Beginner' | 'Intermediate' | 'Final Year / Grad';
  compensation: 'Paid' | 'Unpaid' | 'Prize / Grant';
  deadline: string;
  applicationUrl: string;
  source: string;
  sourceType: 'demo' | 'verified';
  lastVerified: string;
  isDemoData: boolean;
}

export interface BadgeStatus {
  id: string;
  title: string;
  description: string;
  category: 'Builder' | 'Consistency' | 'Mastery' | 'Readiness';
  xpReward: number;
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface WeeklyChallengeItem {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  current: number;
  target: number;
  completed: boolean;
  route: string;
}

export interface GamificationSummary {
  totalXp: number;
  level: number;
  levelTitle: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
  badges: BadgeStatus[];
  unlockedBadgesCount: number;
  weeklyChallenges: WeeklyChallengeItem[];
  completedChallengesCount: number;
}

export interface TrackedApplication {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  organization: string;
  category: OpportunityCategory;
  status: ApplicationStatus;
  deadline: string;
  notes: string;
  alertEnabled: boolean;
  updatedAt: string;
}

export interface ResumeData {
  id: string;
  title: string;
  template: 'Modern Linear' | 'Executive Classic' | 'Technical Compact';
  personal: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    portfolio: string;
  };
  objective: string;
  education: {
    institution: string;
    degree: string;
    period: string;
    gpa: string;
  }[];
  skills: string[];
  projects: {
    name: string;
    tech: string;
    bullets: string[];
  }[];
  experience: {
    role: string;
    organization: string;
    period: string;
    bullets: string[];
  }[];
  certifications: string[];
  achievements: string[];
  responsibilities: string[];
  updatedAt: string;
}

export interface InterviewRecord {
  id: string;
  role: string;
  category: 'Technical' | 'HR' | 'Behavioral' | 'Coding' | 'Aptitude' | 'Company-Specific';
  difficulty: SkillLevel;
  questionsCount: number;
  overallScore: number;
  communicationScore: number;
  technicalScore: number;
  relevanceScore: number;
  structureScore: number;
  strengths: string[];
  improvements: string[];
  practiceTopics: string[];
  createdAt: string;
}

export interface CareerTrack {
  id: string;
  title: string;
  tagline: string;
  description: string;
  difficulty: SkillLevel;
  prepTime: string;
  technicalSkills: string[];
  softSkills: string[];
  responsibilities: string[];
  beginnerPath: string[];
  intermediatePath: string[];
  advancedPath: string[];
  exampleRoles: string[];
  relevantProjects: string[];
  certifications: string[];
  opportunitiesSummary: string;
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  category:
    | 'Programming'
    | 'Web Development'
    | 'Artificial Intelligence'
    | 'Machine Learning'
    | 'Data Science'
    | 'Cybersecurity'
    | 'Cloud Computing'
    | 'Database Management'
    | 'Communication'
    | 'Aptitude'
    | 'Interview Preparation';
  format: 'Course' | 'Tutorial' | 'Documentation' | 'Practice Track';
  difficulty: SkillLevel;
  duration: string;
  url: string;
  description: string;
}

export interface PublicPortfolioConfig {
  slug: string;
  headline: string;
  bio: string;
  achievements: string[];
  certifications: string[];
  githubUrl: string;
  linkedinUrl: string;
  showContact: boolean;
  showEducation: boolean;
  isPublished: boolean;
}

export interface ActivityEvent {
  id: string;
  label: string;
  module: string;
  timestamp: string;
}

export interface DailyProgressPoint {
  day: string;
  hours: number;
  tasks: number;
}

export interface MentorNote {
  id: string;
  studentId: string;
  studentName: string;
  mentorName: string;
  note: string;
  createdAt: string;
}
