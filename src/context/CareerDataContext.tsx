import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  INITIAL_APPLICATIONS,
  INITIAL_DEMO_PROFILE,
  INITIAL_INTERVIEWS,
  INITIAL_MENTOR_NOTES,
  INITIAL_PORTFOLIO_CONFIG,
  INITIAL_PROJECTS,
  INITIAL_RECENT_ACTIVITY,
  INITIAL_RESUME,
  INITIAL_ROADMAP_STAGES,
  INITIAL_WEEKLY_PROGRESS,
  SAMPLE_OPPORTUNITIES,
} from '../data/demoData';
import type {
  ActivityEvent,
  ApplicationStatus,
  DailyProgressPoint,
  GamificationSummary,
  InterviewRecord,
  MentorNote,
  OpportunityItem,
  ProjectItem,
  PublicPortfolioConfig,
  ResumeData,
  RoadmapStage,
  SkillEntry,
  StudentProfile,
  TrackedApplication,
  UserRole,
} from '../types/career';
import { calculateCareerReadiness, type CareerReadinessResult } from '../utils/careerScoring';
import { calculateGamification } from '../utils/gamification';
import { useAuth } from './AuthContext';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

interface CareerDataContextValue {
  profile: StudentProfile;
  effectiveRole: UserRole;
  roadmapStages: RoadmapStage[];
  roadmapPaused: boolean;
  projects: ProjectItem[];
  opportunities: OpportunityItem[];
  applications: TrackedApplication[];
  resumes: ResumeData[];
  activeResumeId: string;
  interviews: InterviewRecord[];
  learningHours: number;
  weeklyStreak: number;
  dailyProgress: DailyProgressPoint[];
  bookmarkedResources: string[];
  weakAreas: string[];
  recentActivity: ActivityEvent[];
  portfolioConfig: PublicPortfolioConfig;
  mentorNotes: MentorNote[];
  dailyChallengeCompleted: boolean;
  assessmentCompleted: boolean;
  readiness: CareerReadinessResult;
  gamification: GamificationSummary;
  loadingWorkspace: boolean;
  toasts: ToastItem[];
  confirmState: ConfirmState;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  requestConfirm: (opts: Omit<ConfirmState, 'open'>) => void;
  closeConfirm: () => void;
  updateProfile: (patch: Partial<StudentProfile>) => Promise<boolean>;
  updateSkills: (skills: SkillEntry[]) => Promise<boolean>;
  setRoadmapStages: (stages: RoadmapStage[]) => Promise<boolean>;
  toggleRoadmapTask: (stageId: string, taskId: string) => Promise<boolean>;
  addCustomRoadmapTask: (stageId: string, title: string, dueDate?: string) => Promise<boolean>;
  updateStageDates: (stageId: string, startDate: string, endDate: string) => Promise<boolean>;
  toggleRoadmapPaused: () => Promise<boolean>;
  saveProject: (project: ProjectItem) => Promise<boolean>;
  deleteProject: (projectId: string) => Promise<boolean>;
  upsertApplication: (app: TrackedApplication) => Promise<boolean>;
  updateApplicationStatus: (appId: string, status: ApplicationStatus) => Promise<boolean>;
  deleteApplication: (appId: string) => Promise<boolean>;
  addOpportunityItem: (opp: OpportunityItem) => void;
  saveResume: (resume: ResumeData) => Promise<boolean>;
  setActiveResumeId: (id: string) => void;
  addInterviewRecord: (record: InterviewRecord) => Promise<boolean>;
  logLearningActivity: (hoursDelta: number, label: string, newWeakAreas?: string[]) => Promise<boolean>;
  toggleBookmarkResource: (resourceId: string) => Promise<boolean>;
  updatePortfolioConfig: (patch: Partial<PublicPortfolioConfig>) => Promise<boolean>;
  completeDailyChallenge: () => Promise<boolean>;
  markAssessmentCompleted: () => Promise<boolean>;
  addMentorNote: (studentId: string, studentName: string, note: string) => void;
}

const CareerDataContext = createContext<CareerDataContextValue | null>(null);

const DEMO_STORAGE_KEY = 'careeros-demo-workspace-v1';

interface StoredDemoState {
  profile: StudentProfile;
  roadmapStages: RoadmapStage[];
  roadmapPaused: boolean;
  projects: ProjectItem[];
  applications: TrackedApplication[];
  resumes: ResumeData[];
  activeResumeId: string;
  interviews: InterviewRecord[];
  learningHours: number;
  weeklyStreak: number;
  dailyProgress: DailyProgressPoint[];
  bookmarkedResources: string[];
  weakAreas: string[];
  recentActivity: ActivityEvent[];
  portfolioConfig: PublicPortfolioConfig;
  mentorNotes: MentorNote[];
  dailyChallengeCompleted: boolean;
  assessmentCompleted: boolean;
}

function getDefaultDemoState(): StoredDemoState {
  return {
    profile: INITIAL_DEMO_PROFILE,
    roadmapStages: INITIAL_ROADMAP_STAGES,
    roadmapPaused: false,
    projects: INITIAL_PROJECTS,
    applications: INITIAL_APPLICATIONS,
    resumes: [INITIAL_RESUME],
    activeResumeId: INITIAL_RESUME.id,
    interviews: INITIAL_INTERVIEWS,
    learningHours: 16.4,
    weeklyStreak: 6,
    dailyProgress: INITIAL_WEEKLY_PROGRESS,
    bookmarkedResources: ['res-1', 'res-3'],
    weakAreas: ['SQL Query Optimization', 'Docker Multi-stage Builds'],
    recentActivity: INITIAL_RECENT_ACTIVITY,
    portfolioConfig: INITIAL_PORTFOLIO_CONFIG,
    mentorNotes: INITIAL_MENTOR_NOTES,
    dailyChallengeCompleted: false,
    assessmentCompleted: false,
  };
}

function sanitizeId(raw: string, fallback = 'item'): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return clean.length > 0 ? clean : fallback;
}

function toGoalTrack(path: StudentProfile['careerGoals']['pathPreference']): 'employment' | 'higher_studies' | 'entrepreneurship' {
  if (path === 'Higher Studies') return 'higher_studies';
  if (path === 'Entrepreneurship') return 'entrepreneurship';
  return 'employment';
}

function fromGoalTrack(track?: string): StudentProfile['careerGoals']['pathPreference'] {
  if (track === 'higher_studies') return 'Higher Studies';
  if (track === 'entrepreneurship') return 'Entrepreneurship';
  return 'Employment';
}

function toTemplateId(template: ResumeData['template']): 'modern' | 'executive' | 'technical' {
  if (template === 'Executive Classic') return 'executive';
  if (template === 'Technical Compact') return 'technical';
  return 'modern';
}

function fromTemplateId(templateId?: string): ResumeData['template'] {
  if (templateId === 'executive') return 'Executive Classic';
  if (templateId === 'technical') return 'Technical Compact';
  return 'Modern Linear';
}

export function CareerDataProvider({ children }: { children: React.ReactNode }) {
  const { authMode, firebaseUser, demoRole } = useAuth();

  const initialDemo = useMemo(() => {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        return { ...getDefaultDemoState(), ...JSON.parse(raw) } as StoredDemoState;
      }
    } catch {
      // ignore corrupted local storage
    }
    return getDefaultDemoState();
  }, []);

  const [profile, setProfile] = useState<StudentProfile>(initialDemo.profile);
  const [roadmapStages, setRoadmapStagesState] = useState<RoadmapStage[]>(initialDemo.roadmapStages);
  const [roadmapPaused, setRoadmapPaused] = useState<boolean>(initialDemo.roadmapPaused);
  const [projects, setProjects] = useState<ProjectItem[]>(initialDemo.projects);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>(SAMPLE_OPPORTUNITIES);
  const [applications, setApplications] = useState<TrackedApplication[]>(initialDemo.applications);
  const [resumes, setResumes] = useState<ResumeData[]>(initialDemo.resumes);
  const [activeResumeId, setActiveResumeId] = useState<string>(initialDemo.activeResumeId);
  const [interviews, setInterviews] = useState<InterviewRecord[]>(initialDemo.interviews);
  const [learningHours, setLearningHours] = useState<number>(initialDemo.learningHours);
  const [weeklyStreak, setWeeklyStreak] = useState<number>(initialDemo.weeklyStreak);
  const [dailyProgress, setDailyProgress] = useState<DailyProgressPoint[]>(initialDemo.dailyProgress);
  const [bookmarkedResources, setBookmarkedResources] = useState<string[]>(initialDemo.bookmarkedResources);
  const [weakAreas, setWeakAreas] = useState<string[]>(initialDemo.weakAreas);
  const [recentActivity, setRecentActivity] = useState<ActivityEvent[]>(initialDemo.recentActivity);
  const [portfolioConfig, setPortfolioConfig] = useState<PublicPortfolioConfig>(initialDemo.portfolioConfig);
  const [mentorNotes, setMentorNotes] = useState<MentorNote[]>(initialDemo.mentorNotes);
  const [dailyChallengeCompleted, setDailyChallengeCompleted] = useState<boolean>(initialDemo.dailyChallengeCompleted);
  const [assessmentCompleted, setAssessmentCompleted] = useState<boolean>(initialDemo.assessmentCompleted);
  const [loadingWorkspace, setLoadingWorkspace] = useState<boolean>(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    onConfirm: () => {},
  });

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const requestConfirm = useCallback((opts: Omit<ConfirmState, 'open'>) => {
    setConfirmState({ ...opts, open: true });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState((prev) => ({ ...prev, open: false }));
  }, []);

  // Persist demo workspace to localStorage when in demo mode
  useEffect(() => {
    if (authMode === 'demo') {
      const payload: StoredDemoState = {
        profile,
        roadmapStages,
        roadmapPaused,
        projects,
        applications,
        resumes,
        activeResumeId,
        interviews,
        learningHours,
        weeklyStreak,
        dailyProgress,
        bookmarkedResources,
        weakAreas,
        recentActivity,
        portfolioConfig,
        mentorNotes,
        dailyChallengeCompleted,
        assessmentCompleted,
      };
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
    }
  }, [
    authMode,
    profile,
    roadmapStages,
    roadmapPaused,
    projects,
    applications,
    resumes,
    activeResumeId,
    interviews,
    learningHours,
    weeklyStreak,
    dailyProgress,
    bookmarkedResources,
    weakAreas,
    recentActivity,
    portfolioConfig,
    mentorNotes,
    dailyChallengeCompleted,
    assessmentCompleted,
  ]);

  // Sync with Cloud Firestore when signed into Firebase (paths match firestore.rules exactly)
  useEffect(() => {
    if (authMode !== 'firebase' || !firebaseUser) return;

    let active = true;
    const uid = sanitizeId(firebaseUser.uid);
    setLoadingWorkspace(true);

    const userRef = doc(db, 'users', uid);
    const roadmapRef = doc(db, 'users', uid, 'roadmaps', 'primary');
    const learningWorkspaceRef = doc(db, 'users', uid, 'learning', 'workspace');

    (async () => {
      try {
        const accSnap = await getDoc(userRef);
        if (!accSnap.exists()) {
          const isBootstrappedAdmin =
            firebaseUser.email === 'jagadeeshkocheruvu@gmail.com' && firebaseUser.emailVerified;
          const defaultSlug = sanitizeId(
            `${(firebaseUser.displayName || 'student').toLowerCase().replace(/\s+/g, '-')}-${uid.slice(0, 6)}`,
            uid
          );
          const newProfile: StudentProfile = {
            ...INITIAL_DEMO_PROFILE,
            uid,
            fullName: (firebaseUser.displayName || 'CareerOS Student').slice(0, 120),
            email: (firebaseUser.email || 'student@careeros.app').slice(0, 200),
            role: isBootstrappedAdmin ? 'admin' : 'student',
            avatarUrl: (firebaseUser.photoURL || INITIAL_DEMO_PROFILE.avatarUrl || '').slice(0, 1000),
            onboardingCompleted: false,
          };

          if (firebaseUser.emailVerified) {
            await setDoc(userRef, {
              uid,
              email: newProfile.email,
              fullName: newProfile.fullName,
              role: newProfile.role,
              avatarUrl: newProfile.avatarUrl,
              collegeName: newProfile.college.slice(0, 160),
              degree: newProfile.degree.slice(0, 120),
              branch: newProfile.branch.slice(0, 120),
              academicYear: newProfile.academicYear.slice(0, 40),
              graduationYear: newProfile.graduationYear.slice(0, 10),
              location: newProfile.location.slice(0, 120),
              interests: newProfile.careerInterests.slice(0, 30),
              skills: newProfile.skills.slice(0, 60),
              desiredRole: newProfile.careerGoals.desiredJobRole.slice(0, 120),
              dreamCompanies: newProfile.careerGoals.dreamCompanies.slice(0, 25),
              preferredIndustries: newProfile.careerGoals.preferredIndustries.slice(0, 25),
              goalTrack: toGoalTrack(newProfile.careerGoals.pathPreference),
              targetSalaryRange: (newProfile.careerGoals.targetSalaryRange || '').slice(0, 80),
              dailyLearningMinutes: Math.round(newProfile.learningPrefs.dailyHours * 60),
              learningStyle: newProfile.learningPrefs.learningStyle.slice(0, 60),
              experienceLevel: newProfile.learningPrefs.experienceLevel,
              learningGoals: newProfile.learningPrefs.learningGoals.slice(0, 600),
              onboardingCompleted: false,
              assessmentCompleted: false,
              dailyChallengeCompleted: false,
              xpPoints: 0,
              selectedCareer: newProfile.targetCareer.slice(0, 120),
              learningHours: 0,
              weeklyStreak: 1,
              portfolioSlug: defaultSlug,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            await setDoc(roadmapRef, {
              id: 'primary',
              userId: uid,
              targetCareer: newProfile.targetCareer.slice(0, 120),
              status: 'active',
              stages: INITIAL_ROADMAP_STAGES.slice(0, 20),
              weeklyGoalHours: Math.round(newProfile.learningPrefs.dailyHours * 7),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            await setDoc(learningWorkspaceRef, {
              id: 'workspace',
              userId: uid,
              entryType: 'study_log',
              topic: 'CareerOS Workspace Telemetry',
              payload: {
                dailyProgress: INITIAL_WEEKLY_PROGRESS,
                bookmarkedResources: [],
                weakAreas: [],
                recentActivity: [],
              },
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          if (active) {
            setProfile(newProfile);
            setPortfolioConfig((prev) => ({ ...prev, slug: defaultSlug }));
          }
        }
      } catch (err) {
        console.error('Error initializing Firestore user account:', err);
      } finally {
        if (active) setLoadingWorkspace(false);
      }
    })();

    const unsubUser = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists() && active) {
          const data = snap.data();
          setProfile((prev) => ({
            ...prev,
            uid,
            fullName: typeof data.fullName === 'string' ? data.fullName : prev.fullName,
            email: typeof data.email === 'string' ? data.email : prev.email,
            role: (data.role as UserRole) || prev.role,
            avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : prev.avatarUrl,
            college: typeof data.collegeName === 'string' ? data.collegeName : prev.college,
            degree: typeof data.degree === 'string' ? data.degree : prev.degree,
            branch: typeof data.branch === 'string' ? data.branch : prev.branch,
            academicYear: typeof data.academicYear === 'string' ? data.academicYear : prev.academicYear,
            graduationYear: typeof data.graduationYear === 'string' ? data.graduationYear : prev.graduationYear,
            location: typeof data.location === 'string' ? data.location : prev.location,
            careerInterests: Array.isArray(data.interests) ? data.interests : prev.careerInterests,
            skills: Array.isArray(data.skills) ? data.skills : prev.skills,
            targetCareer: typeof data.selectedCareer === 'string' ? data.selectedCareer : prev.targetCareer,
            onboardingCompleted:
              typeof data.onboardingCompleted === 'boolean' ? data.onboardingCompleted : prev.onboardingCompleted,
            careerGoals: {
              desiredJobRole: typeof data.desiredRole === 'string' ? data.desiredRole : prev.careerGoals.desiredJobRole,
              dreamCompanies: Array.isArray(data.dreamCompanies) ? data.dreamCompanies : prev.careerGoals.dreamCompanies,
              preferredIndustries: Array.isArray(data.preferredIndustries)
                ? data.preferredIndustries
                : prev.careerGoals.preferredIndustries,
              pathPreference: fromGoalTrack(data.goalTrack),
              targetSalaryRange:
                typeof data.targetSalaryRange === 'string' ? data.targetSalaryRange : prev.careerGoals.targetSalaryRange,
            },
            learningPrefs: {
              dailyHours:
                typeof data.dailyLearningMinutes === 'number'
                  ? Number((data.dailyLearningMinutes / 60).toFixed(1))
                  : prev.learningPrefs.dailyHours,
              learningStyle:
                (data.learningStyle as StudentProfile['learningPrefs']['learningStyle']) ||
                prev.learningPrefs.learningStyle,
              experienceLevel:
                (data.experienceLevel as StudentProfile['learningPrefs']['experienceLevel']) ||
                prev.learningPrefs.experienceLevel,
              learningGoals:
                typeof data.learningGoals === 'string' ? data.learningGoals : prev.learningPrefs.learningGoals,
            },
          }));
          if (typeof data.learningHours === 'number') setLearningHours(data.learningHours);
          if (typeof data.weeklyStreak === 'number') setWeeklyStreak(data.weeklyStreak);
          if (typeof data.dailyChallengeCompleted === 'boolean') {
            setDailyChallengeCompleted(data.dailyChallengeCompleted);
          }
          if (typeof data.assessmentCompleted === 'boolean') {
            setAssessmentCompleted(data.assessmentCompleted);
          }
          if (typeof data.portfolioSlug === 'string' || data.publicVisibility) {
            setPortfolioConfig((prev) => ({
              ...prev,
              slug: typeof data.portfolioSlug === 'string' && data.portfolioSlug ? data.portfolioSlug : prev.slug,
              bio: typeof data.bio === 'string' ? data.bio : prev.bio,
              githubUrl: typeof data.githubUrl === 'string' ? data.githubUrl : prev.githubUrl,
              linkedinUrl: typeof data.linkedinUrl === 'string' ? data.linkedinUrl : prev.linkedinUrl,
              achievements: Array.isArray(data.achievements) ? data.achievements : prev.achievements,
              certifications: Array.isArray(data.certifications) ? data.certifications : prev.certifications,
              ...(typeof data.publicVisibility === 'object' && data.publicVisibility !== null
                ? {
                    headline:
                      typeof data.publicVisibility.headline === 'string'
                        ? data.publicVisibility.headline
                        : prev.headline,
                    showContact:
                      typeof data.publicVisibility.showContact === 'boolean'
                        ? data.publicVisibility.showContact
                        : prev.showContact,
                    showEducation:
                      typeof data.publicVisibility.showEducation === 'boolean'
                        ? data.publicVisibility.showEducation
                        : prev.showEducation,
                    isPublished:
                      typeof data.publicVisibility.isPublished === 'boolean'
                        ? data.publicVisibility.isPublished
                        : prev.isPublished,
                  }
                : {}),
            }));
          }
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        } catch {
          // handled safely for listener
        }
      }
    );

    const unsubRoadmap = onSnapshot(
      roadmapRef,
      (snap) => {
        if (snap.exists() && active) {
          const data = snap.data();
          if (Array.isArray(data.stages)) setRoadmapStagesState(data.stages as RoadmapStage[]);
          setRoadmapPaused(data.status === 'paused');
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `users/${uid}/roadmaps/primary`);
        } catch {
          // handled safely
        }
      }
    );

    const unsubLearning = onSnapshot(
      learningWorkspaceRef,
      (snap) => {
        if (snap.exists() && active) {
          const payload = snap.data()?.payload;
          if (payload && typeof payload === 'object') {
            if (Array.isArray(payload.dailyProgress)) setDailyProgress(payload.dailyProgress);
            if (Array.isArray(payload.bookmarkedResources)) setBookmarkedResources(payload.bookmarkedResources);
            if (Array.isArray(payload.weakAreas)) setWeakAreas(payload.weakAreas);
            if (Array.isArray(payload.recentActivity)) setRecentActivity(payload.recentActivity);
          }
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `users/${uid}/learning/workspace`);
        } catch {
          // handled safely
        }
      }
    );

    const unsubProjects = onSnapshot(
      collection(db, 'users', uid, 'projects'),
      (snap) => {
        if (active && !snap.empty) {
          setProjects(snap.docs.map((d) => d.data() as ProjectItem));
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/projects`);
        } catch {
          // handled safely
        }
      }
    );

    const unsubApps = onSnapshot(
      collection(db, 'users', uid, 'applications'),
      (snap) => {
        if (active && !snap.empty) {
          setApplications(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: raw.id,
                opportunityId: raw.opportunityId || raw.id,
                opportunityTitle: raw.title || raw.opportunityTitle || 'Opportunity',
                organization: raw.organization || '',
                category: raw.category || 'Internship',
                status: raw.status || 'Saved',
                deadline: raw.deadline || '',
                notes: raw.notes || '',
                alertEnabled: typeof raw.reminderEnabled === 'boolean' ? raw.reminderEnabled : true,
                updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString().slice(0, 10),
              } as TrackedApplication;
            })
          );
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/applications`);
        } catch {
          // handled safely
        }
      }
    );

    const unsubResumes = onSnapshot(
      collection(db, 'users', uid, 'resumes'),
      (snap) => {
        if (active && !snap.empty) {
          const loaded: ResumeData[] = snap.docs.map((d) => {
            const raw = d.data();
            const sec = (raw.sections || {}) as Partial<ResumeData>;
            return {
              id: raw.id,
              title: raw.versionName || 'Resume',
              template: fromTemplateId(raw.templateId),
              personal: sec.personal || INITIAL_RESUME.personal,
              objective: sec.objective || '',
              education: Array.isArray(sec.education) ? sec.education : INITIAL_RESUME.education,
              skills: Array.isArray(sec.skills) ? sec.skills : [],
              projects: Array.isArray(sec.projects) ? sec.projects : [],
              experience: Array.isArray(sec.experience) ? sec.experience : [],
              certifications: Array.isArray(sec.certifications) ? sec.certifications : [],
              achievements: Array.isArray(sec.achievements) ? sec.achievements : [],
              responsibilities: Array.isArray(sec.responsibilities) ? sec.responsibilities : [],
              updatedAt: new Date().toISOString().slice(0, 10),
            };
          });
          setResumes(loaded);
          setActiveResumeId((curr) => (loaded.some((r) => r.id === curr) ? curr : loaded[0].id));
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/resumes`);
        } catch {
          // handled safely
        }
      }
    );

    const unsubInterviews = onSnapshot(
      collection(db, 'users', uid, 'interviews'),
      (snap) => {
        if (active && !snap.empty) {
          const loaded = snap.docs
            .map((d) => d.data()?.report as InterviewRecord | undefined)
            .filter((x): x is InterviewRecord => Boolean(x));
          if (loaded.length > 0) setInterviews(loaded);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/interviews`);
        } catch {
          // handled safely
        }
      }
    );

    return () => {
      active = false;
      unsubUser();
      unsubRoadmap();
      unsubLearning();
      unsubProjects();
      unsubApps();
      unsubResumes();
      unsubInterviews();
    };
  }, [authMode, firebaseUser]);

  const appendActivity = useCallback((label: string, module: string) => {
    const entry: ActivityEvent = {
      id: `act-${Date.now()}`,
      label,
      module,
      timestamp: 'Just now',
    };
    setRecentActivity((prev) => [entry, ...prev].slice(0, 12));
  }, []);

  const notifyWriteError = useCallback(
    (err: unknown, op: (typeof OperationType)[keyof typeof OperationType], path: string) => {
      try {
        handleFirestoreError(err, op, path);
      } catch {
        // Error info already logged structurally by handleFirestoreError
      }
      const needsVerification = authMode === 'firebase' && firebaseUser && !firebaseUser.emailVerified;
      pushToast({
        title: 'Cloud save did not complete',
        message: needsVerification
          ? 'Verify your email address to sync changes to Cloud Firestore.'
          : 'Database write was rejected or offline. Check connection and try again.',
        tone: 'error',
      });
    },
    [authMode, firebaseUser, pushToast]
  );

  const persistLearningTelemetry = useCallback(
    async (patch: {
      dailyProgress?: DailyProgressPoint[];
      bookmarkedResources?: string[];
      weakAreas?: string[];
      recentActivity?: ActivityEvent[];
    }): Promise<boolean> => {
      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const docRef = doc(db, 'users', uid, 'learning', 'workspace');
      const payload = {
        dailyProgress: patch.dailyProgress ?? dailyProgress,
        bookmarkedResources: patch.bookmarkedResources ?? bookmarkedResources,
        weakAreas: patch.weakAreas ?? weakAreas,
        recentActivity: patch.recentActivity ?? recentActivity,
      };
      try {
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          await updateDoc(docRef, {
            topic: 'CareerOS Workspace Telemetry',
            payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            id: 'workspace',
            userId: uid,
            entryType: 'study_log',
            topic: 'CareerOS Workspace Telemetry',
            payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.WRITE, `users/${uid}/learning/workspace`);
        return false;
      }
    },
    [authMode, bookmarkedResources, dailyProgress, firebaseUser, notifyWriteError, recentActivity, weakAreas]
  );

  const persistRoadmapDoc = useCallback(
    async (stages: RoadmapStage[], paused: boolean, careerTitle: string): Promise<boolean> => {
      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const docRef = doc(db, 'users', uid, 'roadmaps', 'primary');
      const cappedStages = stages.slice(0, 20);
      const status = paused ? 'paused' : 'active';
      try {
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          await updateDoc(docRef, {
            targetCareer: careerTitle.slice(0, 120) || 'Full Stack Developer',
            status,
            stages: cappedStages,
            weeklyGoalHours: Math.min(168, Math.max(0, Math.round(profile.learningPrefs.dailyHours * 7))),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            id: 'primary',
            userId: uid,
            targetCareer: careerTitle.slice(0, 120) || 'Full Stack Developer',
            status,
            stages: cappedStages,
            weeklyGoalHours: Math.min(168, Math.max(0, Math.round(profile.learningPrefs.dailyHours * 7))),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.WRITE, `users/${uid}/roadmaps/primary`);
        return false;
      }
    },
    [authMode, firebaseUser, notifyWriteError, profile.learningPrefs.dailyHours]
  );

  const updateProfile = useCallback(
    async (patch: Partial<StudentProfile>): Promise<boolean> => {
      const next = { ...profile, ...patch };
      setProfile(next);
      if (authMode !== 'firebase' || !firebaseUser) return true;

      const uid = sanitizeId(firebaseUser.uid);
      const userRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(userRef);
        const updatePayload = {
          fullName: (next.fullName || 'CareerOS Student').slice(0, 120),
          avatarUrl: (next.avatarUrl || '').slice(0, 1000),
          collegeName: next.college.slice(0, 160),
          degree: next.degree.slice(0, 120),
          branch: next.branch.slice(0, 120),
          academicYear: next.academicYear.slice(0, 40),
          graduationYear: next.graduationYear.slice(0, 10),
          location: next.location.slice(0, 120),
          interests: next.careerInterests.slice(0, 30),
          skills: next.skills.slice(0, 60),
          desiredRole: next.careerGoals.desiredJobRole.slice(0, 120),
          dreamCompanies: next.careerGoals.dreamCompanies.slice(0, 25),
          preferredIndustries: next.careerGoals.preferredIndustries.slice(0, 25),
          goalTrack: toGoalTrack(next.careerGoals.pathPreference),
          targetSalaryRange: (next.careerGoals.targetSalaryRange || '').slice(0, 80),
          dailyLearningMinutes: Math.min(1440, Math.max(0, Math.round(next.learningPrefs.dailyHours * 60))),
          learningStyle: next.learningPrefs.learningStyle.slice(0, 60),
          experienceLevel: next.learningPrefs.experienceLevel,
          learningGoals: next.learningPrefs.learningGoals.slice(0, 600),
          onboardingCompleted: next.onboardingCompleted,
          selectedCareer: next.targetCareer.slice(0, 120),
          updatedAt: serverTimestamp(),
        };

        if (snap.exists()) {
          await updateDoc(userRef, updatePayload);
        } else {
          await setDoc(userRef, {
            uid,
            email: (next.email || firebaseUser.email || 'student@careeros.app').slice(0, 200),
            role: firebaseUser.email === 'jagadeeshkocheruvu@gmail.com' && firebaseUser.emailVerified ? 'admin' : 'student',
            ...updatePayload,
            createdAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.UPDATE, `users/${uid}`);
        return false;
      }
    },
    [authMode, firebaseUser, notifyWriteError, profile]
  );

  const updateSkills = useCallback(
    async (skills: SkillEntry[]): Promise<boolean> => {
      const ok = await updateProfile({ skills });
      if (ok) appendActivity('Updated technical skill proficiency profile', 'Skill Gap');
      return ok;
    },
    [appendActivity, updateProfile]
  );

  const setRoadmapStages = useCallback(
    async (stages: RoadmapStage[]): Promise<boolean> => {
      setRoadmapStagesState(stages);
      appendActivity(`Updated ${stages.length}-stage career roadmap`, 'Roadmap');
      return persistRoadmapDoc(stages, roadmapPaused, profile.targetCareer);
    },
    [appendActivity, persistRoadmapDoc, profile.targetCareer, roadmapPaused]
  );

  const toggleRoadmapTask = useCallback(
    async (stageId: string, taskId: string): Promise<boolean> => {
      const next = roadmapStages.map((stage) => {
        if (stage.id !== stageId) return stage;
        const nextTasks = stage.tasks.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t
        );
        const doneCount = nextTasks.filter((t) => t.completed).length;
        const status: RoadmapStage['status'] =
          nextTasks.length > 0 && doneCount === nextTasks.length
            ? 'Completed'
            : doneCount > 0
            ? 'In Progress'
            : 'Upcoming';
        return { ...stage, tasks: nextTasks, status };
      });
      setRoadmapStagesState(next);
      appendActivity('Updated roadmap milestone task', 'Roadmap');
      return persistRoadmapDoc(next, roadmapPaused, profile.targetCareer);
    },
    [appendActivity, persistRoadmapDoc, profile.targetCareer, roadmapPaused, roadmapStages]
  );

  const addCustomRoadmapTask = useCallback(
    async (stageId: string, title: string, dueDate?: string): Promise<boolean> => {
      const next = roadmapStages.map((stage) => {
        if (stage.id !== stageId) return stage;
        return {
          ...stage,
          tasks: [
            ...stage.tasks,
            {
              id: `custom-${Date.now()}`,
              title: title.trim(),
              completed: false,
              isCustom: true,
              dueDate,
            },
          ],
        };
      });
      setRoadmapStagesState(next);
      appendActivity(`Added custom task "${title.trim()}"`, 'Roadmap');
      return persistRoadmapDoc(next, roadmapPaused, profile.targetCareer);
    },
    [appendActivity, persistRoadmapDoc, profile.targetCareer, roadmapPaused, roadmapStages]
  );

  const updateStageDates = useCallback(
    async (stageId: string, startDate: string, endDate: string): Promise<boolean> => {
      const next = roadmapStages.map((s) =>
        s.id === stageId ? { ...s, startDate, endDate } : s
      );
      setRoadmapStagesState(next);
      return persistRoadmapDoc(next, roadmapPaused, profile.targetCareer);
    },
    [persistRoadmapDoc, profile.targetCareer, roadmapPaused, roadmapStages]
  );

  const toggleRoadmapPaused = useCallback(async (): Promise<boolean> => {
    const next = !roadmapPaused;
    setRoadmapPaused(next);
    return persistRoadmapDoc(roadmapStages, next, profile.targetCareer);
  }, [persistRoadmapDoc, profile.targetCareer, roadmapPaused, roadmapStages]);

  const saveProject = useCallback(
    async (project: ProjectItem): Promise<boolean> => {
      const exists = projects.some((p) => p.id === project.id);
      const next = exists
        ? projects.map((p) => (p.id === project.id ? project : p))
        : [project, ...projects];
      setProjects(next);
      appendActivity(`${exists ? 'Updated' : 'Added'} project "${project.title}"`, 'Projects');

      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const safeProjId = sanitizeId(project.id, `proj-${Date.now()}`);
      const projRef = doc(db, 'users', uid, 'projects', safeProjId);
      try {
        const snap = await getDoc(projRef);
        const mutableFields = {
          title: project.title.slice(0, 140),
          description: project.description.slice(0, 2000),
          category: project.category.slice(0, 80),
          status: project.status,
          techStack: project.techStack.slice(0, 20),
          githubUrl: project.githubUrl.slice(0, 500),
          liveUrl: project.liveUrl.slice(0, 500),
          imageUrl: (project.imageUrl || '').slice(0, 200000),
          completionDate: project.completionDate.slice(0, 30),
          isPublic: true,
          updatedAt: serverTimestamp(),
        };
        if (snap.exists()) {
          await updateDoc(projRef, mutableFields);
        } else {
          await setDoc(projRef, {
            id: safeProjId,
            userId: uid,
            ...mutableFields,
            createdAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.WRITE, `users/${uid}/projects/${safeProjId}`);
        return false;
      }
    },
    [appendActivity, authMode, firebaseUser, notifyWriteError, projects]
  );

  const deleteProject = useCallback(
    async (projectId: string): Promise<boolean> => {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      appendActivity('Removed a project from portfolio', 'Projects');
      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const safeId = sanitizeId(projectId);
      try {
        await deleteDoc(doc(db, 'users', uid, 'projects', safeId));
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.DELETE, `users/${uid}/projects/${safeId}`);
        return false;
      }
    },
    [appendActivity, authMode, firebaseUser, notifyWriteError]
  );

  const upsertApplication = useCallback(
    async (appItem: TrackedApplication): Promise<boolean> => {
      const exists = applications.some((a) => a.id === appItem.id);
      const next = exists
        ? applications.map((a) => (a.id === appItem.id ? appItem : a))
        : [appItem, ...applications];
      setApplications(next);
      appendActivity(`${appItem.status}: ${appItem.opportunityTitle}`, 'Opportunities');

      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const safeAppId = sanitizeId(appItem.id, `app-${Date.now()}`);
      const appRef = doc(db, 'users', uid, 'applications', safeAppId);
      try {
        const snap = await getDoc(appRef);
        if (snap.exists()) {
          await updateDoc(appRef, {
            status: appItem.status,
            deadline: appItem.deadline.slice(0, 40),
            reminderEnabled: Boolean(appItem.alertEnabled),
            notes: appItem.notes.slice(0, 1000),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(appRef, {
            id: safeAppId,
            userId: uid,
            opportunityId: appItem.opportunityId.slice(0, 128),
            title: appItem.opportunityTitle.slice(0, 160),
            organization: appItem.organization.slice(0, 120),
            category: appItem.category.slice(0, 60),
            status: appItem.status,
            deadline: appItem.deadline.slice(0, 40),
            reminderEnabled: Boolean(appItem.alertEnabled),
            notes: appItem.notes.slice(0, 1000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.WRITE, `users/${uid}/applications/${safeAppId}`);
        return false;
      }
    },
    [appendActivity, applications, authMode, firebaseUser, notifyWriteError]
  );

  const updateApplicationStatus = useCallback(
    async (appId: string, status: ApplicationStatus): Promise<boolean> => {
      const target = applications.find((a) => a.id === appId);
      if (!target) return false;
      return upsertApplication({ ...target, status, updatedAt: new Date().toISOString().slice(0, 10) });
    },
    [applications, upsertApplication]
  );

  const deleteApplication = useCallback(
    async (appId: string): Promise<boolean> => {
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const safeId = sanitizeId(appId);
      try {
        await deleteDoc(doc(db, 'users', uid, 'applications', safeId));
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.DELETE, `users/${uid}/applications/${safeId}`);
        return false;
      }
    },
    [authMode, firebaseUser, notifyWriteError]
  );

  const addOpportunityItem = useCallback((opp: OpportunityItem) => {
    setOpportunities((prev) => [opp, ...prev]);
  }, []);

  const saveResume = useCallback(
    async (resume: ResumeData): Promise<boolean> => {
      const exists = resumes.some((r) => r.id === resume.id);
      const next = exists
        ? resumes.map((r) => (r.id === resume.id ? resume : r))
        : [resume, ...resumes];
      setResumes(next);
      setActiveResumeId(resume.id);
      appendActivity(`Saved resume "${resume.title}"`, 'Resume');

      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const safeResId = sanitizeId(resume.id, `resume-${Date.now()}`);
      const resRef = doc(db, 'users', uid, 'resumes', safeResId);
      try {
        const snap = await getDoc(resRef);
        const mutableFields = {
          versionName: resume.title.slice(0, 100) || 'Resume',
          templateId: toTemplateId(resume.template),
          sections: {
            personal: resume.personal,
            objective: resume.objective,
            education: resume.education,
            skills: resume.skills,
            projects: resume.projects,
            experience: resume.experience,
            certifications: resume.certifications,
            achievements: resume.achievements,
            responsibilities: resume.responsibilities,
          },
          updatedAt: serverTimestamp(),
        };
        if (snap.exists()) {
          await updateDoc(resRef, mutableFields);
        } else {
          await setDoc(resRef, {
            id: safeResId,
            userId: uid,
            ...mutableFields,
            createdAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.WRITE, `users/${uid}/resumes/${safeResId}`);
        return false;
      }
    },
    [appendActivity, authMode, firebaseUser, notifyWriteError, resumes]
  );

  const addInterviewRecord = useCallback(
    async (record: InterviewRecord): Promise<boolean> => {
      const next = [record, ...interviews];
      setInterviews(next);
      appendActivity(`Completed ${record.category} mock interview (${record.overallScore}/100)`, 'Interviews');

      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const safeIntId = sanitizeId(record.id, `int-${Date.now()}`);
      try {
        await setDoc(doc(db, 'users', uid, 'interviews', safeIntId), {
          id: safeIntId,
          userId: uid,
          targetRole: record.role.slice(0, 120) || 'Software Engineer',
          category: record.category.slice(0, 60),
          difficulty: record.difficulty,
          status: 'completed',
          overallScore: Math.min(100, Math.max(0, Math.round(record.overallScore))),
          transcript: [],
          report: record,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.CREATE, `users/${uid}/interviews/${safeIntId}`);
        return false;
      }
    },
    [appendActivity, authMode, firebaseUser, interviews, notifyWriteError]
  );

  const logLearningActivity = useCallback(
    async (hoursDelta: number, label: string, newWeakAreas?: string[]): Promise<boolean> => {
      const nextHours = Number((learningHours + hoursDelta).toFixed(1));
      setLearningHours(nextHours);
      const nextProgress = dailyProgress.map((pt, idx) =>
        idx === dailyProgress.length - 1
          ? { ...pt, hours: Number((pt.hours + hoursDelta).toFixed(1)), tasks: pt.tasks + 1 }
          : pt
      );
      setDailyProgress(nextProgress);
      const mergedWeak = newWeakAreas
        ? Array.from(new Set([...weakAreas, ...newWeakAreas])).slice(0, 12)
        : weakAreas;
      if (newWeakAreas) setWeakAreas(mergedWeak);
      appendActivity(label, 'Learning');

      if (authMode !== 'firebase' || !firebaseUser) return true;
      const uid = sanitizeId(firebaseUser.uid);
      const okLearning = await persistLearningTelemetry({
        dailyProgress: nextProgress,
        weakAreas: mergedWeak,
      });
      try {
        await updateDoc(doc(db, 'users', uid), {
          learningHours: nextHours,
          updatedAt: serverTimestamp(),
        });
        return okLearning;
      } catch (err) {
        notifyWriteError(err, OperationType.UPDATE, `users/${uid}`);
        return false;
      }
    },
    [
      appendActivity,
      authMode,
      dailyProgress,
      firebaseUser,
      learningHours,
      notifyWriteError,
      persistLearningTelemetry,
      weakAreas,
    ]
  );

  const toggleBookmarkResource = useCallback(
    async (resourceId: string): Promise<boolean> => {
      const next = bookmarkedResources.includes(resourceId)
        ? bookmarkedResources.filter((id) => id !== resourceId)
        : [...bookmarkedResources, resourceId];
      setBookmarkedResources(next);
      return persistLearningTelemetry({ bookmarkedResources: next });
    },
    [bookmarkedResources, persistLearningTelemetry]
  );

  const updatePortfolioConfig = useCallback(
    async (patch: Partial<PublicPortfolioConfig>): Promise<boolean> => {
      const next = { ...portfolioConfig, ...patch };
      setPortfolioConfig(next);
      appendActivity('Updated public portfolio configuration', 'Portfolio');
      if (authMode !== 'firebase' || !firebaseUser) return true;

      const uid = sanitizeId(firebaseUser.uid);
      const safeSlug = sanitizeId(next.slug.toLowerCase(), uid);
      const portRef = doc(db, 'portfolios', safeSlug);
      try {
        const snap = await getDoc(portRef);
        const mutablePortfolio = {
          fullName: (profile.fullName || 'CareerOS Student').slice(0, 120),
          headline: next.headline.slice(0, 200),
          bio: next.bio.slice(0, 1000),
          skills: profile.skills.map((s) => s.name).slice(0, 60),
          projects: projects.slice(0, 30),
          achievements: next.achievements.slice(0, 30),
          certifications: next.certifications.slice(0, 30),
          education: next.showEducation
            ? `${profile.degree} ${profile.branch} · ${profile.college}`.slice(0, 240)
            : '',
          contactEmail: next.showContact ? profile.email.slice(0, 200) : '',
          githubUrl: next.githubUrl.slice(0, 400),
          linkedinUrl: next.linkedinUrl.slice(0, 400),
          visibility: {
            showContact: next.showContact,
            showEducation: next.showEducation,
            isPublished: next.isPublished,
          },
          updatedAt: serverTimestamp(),
        };

        if (snap.exists()) {
          await updateDoc(portRef, mutablePortfolio);
        } else {
          await setDoc(portRef, {
            slug: safeSlug,
            userId: uid,
            ...mutablePortfolio,
            createdAt: serverTimestamp(),
          });
        }

        await updateDoc(doc(db, 'users', uid), {
          portfolioSlug: safeSlug,
          bio: next.bio.slice(0, 1000),
          githubUrl: next.githubUrl.slice(0, 400),
          linkedinUrl: next.linkedinUrl.slice(0, 400),
          achievements: next.achievements.slice(0, 30),
          certifications: next.certifications.slice(0, 30),
          publicVisibility: {
            headline: next.headline.slice(0, 200),
            showContact: next.showContact,
            showEducation: next.showEducation,
            isPublished: next.isPublished,
          },
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        notifyWriteError(err, OperationType.WRITE, `portfolios/${safeSlug}`);
        return false;
      }
    },
    [appendActivity, authMode, firebaseUser, notifyWriteError, portfolioConfig, profile, projects]
  );

  const completeDailyChallenge = useCallback(async (): Promise<boolean> => {
    if (dailyChallengeCompleted) return true;
    const nextStreak = weeklyStreak + 1;
    setDailyChallengeCompleted(true);
    setWeeklyStreak(nextStreak);
    const okLog = await logLearningActivity(0.5, 'Completed today’s personalized daily career challenge');
    if (authMode === 'firebase' && firebaseUser) {
      const uid = sanitizeId(firebaseUser.uid);
      try {
        await updateDoc(doc(db, 'users', uid), {
          weeklyStreak: nextStreak,
          dailyChallengeCompleted: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        notifyWriteError(err, OperationType.UPDATE, `users/${uid}`);
        return false;
      }
    }
    return okLog;
  }, [authMode, dailyChallengeCompleted, firebaseUser, logLearningActivity, notifyWriteError, weeklyStreak]);

  const markAssessmentCompleted = useCallback(async (): Promise<boolean> => {
    if (assessmentCompleted) return true;
    setAssessmentCompleted(true);
    appendActivity('Completed interactive AI Career Discovery Assessment', 'Discovery');
    if (authMode !== 'firebase' || !firebaseUser) return true;
    const uid = sanitizeId(firebaseUser.uid);
    try {
      await updateDoc(doc(db, 'users', uid), {
        assessmentCompleted: true,
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (err) {
      notifyWriteError(err, OperationType.UPDATE, `users/${uid}`);
      return false;
    }
  }, [appendActivity, assessmentCompleted, authMode, firebaseUser, notifyWriteError]);

  const addMentorNote = useCallback(
    (studentId: string, studentName: string, note: string) => {
      const newNote: MentorNote = {
        id: `note-${Date.now()}`,
        studentId,
        studentName,
        mentorName: profile.fullName || 'Mentor Advisor',
        note: note.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setMentorNotes((prev) => [newNote, ...prev]);
      appendActivity(`Added mentor note for ${studentName}`, 'Mentor');
    },
    [appendActivity, profile.fullName]
  );

  const activeResume = resumes.find((r) => r.id === activeResumeId) ?? resumes[0];

  const readiness = useMemo(
    () =>
      calculateCareerReadiness({
        skills: profile.skills,
        projects,
        roadmapStages,
        resume: activeResume,
        interviews,
        learningHours,
      }),
    [activeResume, interviews, learningHours, profile.skills, projects, roadmapStages]
  );

  const gamification = useMemo(
    () =>
      calculateGamification({
        skills: profile.skills,
        projects,
        roadmapStages,
        interviews,
        applications,
        learningHours,
        weeklyStreak,
        dailyChallengeCompleted,
        assessmentCompleted,
        resume: activeResume,
      }),
    [
      activeResume,
      applications,
      assessmentCompleted,
      dailyChallengeCompleted,
      interviews,
      learningHours,
      profile.skills,
      projects,
      roadmapStages,
      weeklyStreak,
    ]
  );

  const effectiveRole: UserRole = authMode === 'demo' ? demoRole : profile.role;

  return (
    <CareerDataContext.Provider
      value={{
        profile,
        effectiveRole,
        roadmapStages,
        roadmapPaused,
        projects,
        opportunities,
        applications,
        resumes,
        activeResumeId,
        interviews,
        learningHours,
        weeklyStreak,
        dailyProgress,
        bookmarkedResources,
        weakAreas,
        recentActivity,
        portfolioConfig,
        mentorNotes,
        dailyChallengeCompleted,
        assessmentCompleted,
        readiness,
        gamification,
        loadingWorkspace,
        toasts,
        confirmState,
        pushToast,
        dismissToast,
        requestConfirm,
        closeConfirm,
        updateProfile,
        updateSkills,
        setRoadmapStages,
        toggleRoadmapTask,
        addCustomRoadmapTask,
        updateStageDates,
        toggleRoadmapPaused,
        saveProject,
        deleteProject,
        upsertApplication,
        updateApplicationStatus,
        deleteApplication,
        addOpportunityItem,
        saveResume,
        setActiveResumeId,
        addInterviewRecord,
        logLearningActivity,
        toggleBookmarkResource,
        updatePortfolioConfig,
        completeDailyChallenge,
        markAssessmentCompleted,
        addMentorNote,
      }}
    >
      {children}
    </CareerDataContext.Provider>
  );
}

export function useCareerData() {
  const ctx = useContext(CareerDataContext);
  if (!ctx) throw new Error('useCareerData must be used inside CareerDataProvider');
  return ctx;
}
