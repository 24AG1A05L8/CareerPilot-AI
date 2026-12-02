import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileText,
  FolderGit2,
  Map,
  Mic,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_IMAGES, SAMPLE_TESTIMONIALS } from '../data/demoData';

const FAQS = [
  {
    q: 'How does CareerOS calculate my Career Readiness Score?',
    a: 'Your 0–100 score is calculated transparently from five observable factors: logged skill coverage & proficiency (25 pts), completed projects (25 pts), roadmap & learning progress (20 pts), resume completeness (15 pts), and mock interview scores (15 pts).',
  },
  {
    q: 'Do I need a Firebase account or API keys to test the platform?',
    a: 'No. You can launch the full interactive Demo Workspace immediately with realistic sample data, or sign in with your account to sync your progress to Cloud Firestore.',
  },
  {
    q: 'Are the internships and testimonials on CareerOS live scraped listings?',
    a: 'Sample opportunities and student stories included in the catalog are clearly marked as Sample / Demo Data so you can explore matching, cover letter drafting, and application tracking safely without misleading claims.',
  },
  {
    q: 'Can mentors and college placement advisors use CareerOS?',
    a: 'Yes. CareerOS includes role-based workspaces for Students, Mentors (cohort readiness tracking and feedback notes), and Administrators (platform analytics and catalog management).',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { enterDemoMode, isAuthenticated } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [previewTab, setPreviewTab] = useState<'readiness' | 'roadmap' | 'skills'>('readiness');

  const handleStartJourney = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/auth');
    }
  };

  const handleLaunchDemo = () => {
    enterDemoMode('student');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F8FAFC] overflow-x-hidden">
      {/* Skip to Content for Keyboard Navigation */}
      <a
        href="#main-landing"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#7C5CFC] focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none font-medium text-sm transition-all"
      >
        Skip to main content
      </a>

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B1020]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            CareerOS
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#roadmap-preview" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Roadmaps
            </a>
            <a href="#opportunities-preview" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Opportunities
            </a>
            <a href="#faq" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleStartJourney}
              className="px-4 py-2 rounded-lg bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Your Career Journey
            </button>
          </div>
        </div>
      </header>

      <main id="main-landing" tabIndex={-1} className="focus:outline-none">
        {/* 1. Hero Section */}
        <section className="relative pt-14 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#22D3EE] mb-4">
              CareerOS · From Career Confusion to Career Clarity
            </p>
            <h1 className="font-display font-bold tracking-tight text-white leading-[1.08] text-[clamp(2.25rem,4vw,3.65rem)] [text-wrap:balance]">
              Your Future Doesn&apos;t Have to Be Uncertain.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Meet CareerOS — Your AI-powered career companion that transforms confusion into clarity,
              skills into opportunities, and ambition into achievement.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleLaunchDemo}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#7C5CFC] text-white font-medium text-sm hover:bg-[#6A48F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Start Your Career Journey</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-700 text-slate-200 font-medium text-sm hover:bg-[#172238] transition-colors whitespace-nowrap shrink-0"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-800/80 grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums">8</p>
                <p className="text-xs text-slate-400 mt-0.5">Connected AI Modules</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums">0–100</p>
                <p className="text-xs text-slate-400 mt-0.5">Explainable Readiness</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums">3</p>
                <p className="text-xs text-slate-400 mt-0.5">Student · Mentor · Admin</p>
              </div>
            </div>
          </div>

          {/* Interactive Dashboard Preview Card */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#111A2E] p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div>
                  <p className="text-xs text-slate-400">Live Workspace Preview · Sample Student</p>
                  <h2 className="text-base font-semibold text-white mt-0.5">
                    Aarav Sharma · Full Stack Developer Track
                  </h2>
                </div>
                <div
                  role="tablist"
                  aria-label="Workspace preview tabs"
                  className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1020] border border-slate-800"
                >
                  {(['readiness', 'roadmap', 'skills'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      id={`tab-${tab}`}
                      aria-controls={`tabpanel-${tab}`}
                      aria-selected={previewTab === tab}
                      onClick={() => setPreviewTab(tab)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                        previewTab === tab
                          ? 'bg-[#7C5CFC] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {previewTab === 'readiness' && (
                <div
                  role="tabpanel"
                  id="tabpanel-readiness"
                  aria-labelledby="tab-readiness"
                  className="mt-5 space-y-4"
                >
                  <div className="flex items-center justify-between rounded-xl bg-[#172238] border border-slate-800 p-4">
                    <div>
                      <p className="text-xs text-slate-400">Explainable Readiness Score</p>
                      <p className="font-mono text-3xl font-bold text-white tabular-nums mt-1">
                        72 <span className="text-sm font-normal text-slate-400">/ 100</span>
                      </p>
                      <p className="text-xs text-[#22D3EE] mt-1">Internship Ready · +8 pts this month</p>
                    </div>
                    <div className="text-right space-y-1 text-xs text-slate-300 font-mono tabular-nums">
                      <div>Skills: 19/25</div>
                      <div>Projects: 20/25</div>
                      <div>Roadmap: 13/20</div>
                      <div>Resume: 12/15</div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#172238] border border-slate-800 p-4">
                    <p className="text-xs font-medium text-[#22D3EE]">
                      CareerOS AI Recommendation
                    </p>
                    <p className="text-sm text-slate-200 mt-1.5 leading-relaxed">
                      Focus next on Docker containerization and SQL indexing to raise your Summer 2027
                      Full Stack internship match from 78% to 91%.
                    </p>
                  </div>
                </div>
              )}

              {previewTab === 'roadmap' && (
                <div
                  role="tabpanel"
                  id="tabpanel-roadmap"
                  aria-labelledby="tab-roadmap"
                  className="mt-5 space-y-3"
                >
                  {[
                    { stage: '01. TypeScript & Git Foundations', status: 'Completed · 100%' },
                    { stage: '02. Modern React & Accessibility', status: 'Completed · 100%' },
                    { stage: '03. Node.js APIs & PostgreSQL', status: 'In Progress · 1/3 tasks' },
                    { stage: '04. Applied Gemini AI Workflows', status: 'Upcoming · 2 weeks' },
                  ].map((item) => (
                    <div
                      key={item.stage}
                      className="flex items-center justify-between rounded-xl bg-[#172238] border border-slate-800 px-4 py-3 text-sm"
                    >
                      <span className="text-slate-100 font-medium">{item.stage}</span>
                      <span className="text-xs text-slate-400 font-mono">{item.status}</span>
                    </div>
                  ))}
                </div>
              )}

              {previewTab === 'skills' && (
                <div
                  role="tabpanel"
                  id="tabpanel-skills"
                  aria-labelledby="tab-skills"
                  className="mt-5 space-y-3"
                >
                  {[
                    { name: 'React & TypeScript', pct: 86, state: 'Strong' },
                    { name: 'Node.js & REST APIs', pct: 68, state: 'Developing' },
                    { name: 'SQL & Indexing', pct: 58, state: 'Developing' },
                    { name: 'Docker & CI/CD', pct: 38, state: 'Gap Priority' },
                  ].map((sk) => (
                    <div key={sk.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-200 font-medium">{sk.name}</span>
                        <span className="text-slate-400 font-mono tabular-nums">
                          {sk.pct}% · {sk.state}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#0B1020] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#22D3EE]"
                          style={{ width: `${sk.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-400">
                Try every module live with realistic sample data
              </span>
              <button
                type="button"
                onClick={handleLaunchDemo}
                className="text-xs font-medium text-[#22D3EE] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Launch Interactive Demo →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Trusted Student Ecosystem Section */}
      <section className="border-y border-slate-800/80 bg-[#111A2E]/50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-sm text-slate-400 max-w-md">
            Designed for the complete campus career ecosystem — connecting students, faculty mentors, and placement cells on one unified operating system.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm font-medium text-slate-300">
            <div>Engineering Colleges</div>
            <div>Fresh Graduates</div>
            <div>Faculty Mentors</div>
            <div>Placement Offices</div>
          </div>
        </div>
      </section>

      {/* 3. CareerOS Features (Asymmetric Bento) */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
            Eight Integrated Modules. One Connected Career System.
          </h2>
          <p className="mt-3 text-slate-400 text-base">
            Every skill you learn, project you ship, and mock interview you complete updates your readiness score and informs your AI Career Agent.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: Compass, title: '01. AI Career Discovery', desc: 'Aptitude, interest, and work-style assessment with side-by-side comparison of up to 3 careers.' },
            { icon: Map, title: '02. Personalized Roadmaps', desc: 'Stage-by-stage milestones, custom tasks, deadlines, and AI regeneration tailored to daily hours.' },
            { icon: BookOpen, title: '03. AI Learning Hub', desc: 'AI Tutor, ELI5 mode, Code Explainer, Quizzes with weak-area detection, Flashcards, and Study Plans.' },
            { icon: BarChart3, title: '04. Skill Gap Analyzer', desc: 'Compare current proficiency against role benchmarks or pasted job descriptions with before/after charts.' },
            { icon: FolderGit2, title: '05. Project Builder & Portfolio', desc: 'Full project CRUD, AI idea & README generator, honest project reviews, and shareable public portfolio.' },
            { icon: Briefcase, title: '06. Opportunity Discovery', desc: 'Skill-matched internships, hackathons, fellowships, and a 7-stage application tracker.' },
            { icon: FileText, title: '07. AI Resume Studio', desc: 'Multi-version templates, PDF export, PDF upload analyzer, and job-description keyword checks.' },
            { icon: Mic, title: '08. Mock Interview Studio', desc: 'One-question-at-a-time technical, HR, and behavioral practice with optional voice input and reports.' },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-800 bg-[#111A2E] p-6 hover:border-slate-700 transition-colors"
              >
                <Icon className="w-5 h-5 text-[#22D3EE]" />
                <h3 className="mt-4 text-base font-semibold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. How CareerOS Works + 5. AI-Powered Career Journey */}
      <section id="how-it-works" className="py-20 border-y border-slate-800/80 bg-[#111A2E]/40 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-800 bg-[#172238]">
            <picture>
              <source
                type="image/webp"
                srcSet={`${DEMO_IMAGES.heroStudioSm} 480w, ${DEMO_IMAGES.heroStudio} 800w`}
                sizes="(max-width: 768px) 100vw, 500px"
              />
              <img
                src={DEMO_IMAGES.heroStudio}
                alt="Students collaborating in a modern technology career studio"
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                width={600}
                height={500}
                className="w-full h-72 lg:h-full object-cover"
              />
            </picture>
          </div>
          <div className="lg:col-span-7 flex flex-col justify-center space-y-8">
            <div>
              <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                How CareerOS Turns Confusion into Execution
              </h2>
              <p className="mt-2 text-slate-400">
                A structured feedback loop built around measurable skill evidence rather than guesswork.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-6">
              {[
                { step: 'Step 01', title: 'Onboard & Discover', body: 'Capture your academic background, current skills, and daily study budget in a 5-step wizard.' },
                { step: 'Step 02', title: 'Generate Your Roadmap', body: 'Receive a staged timeline with objectives, tasks, deadlines, and curated learning tracks.' },
                { step: 'Step 03', title: 'Close Skill Gaps & Build', body: 'Use AI quizzes, flashcards, and the Project Builder to turn weak areas into portfolio proof.' },
                { step: 'Step 04', title: 'Apply & Practice Interviews', body: 'Track applications, tailor resumes against real job descriptions, and rehearse mock interviews.' },
              ].map((s) => (
                <div key={s.step} className="space-y-1.5 border-t border-slate-800 pt-4">
                  <p className="font-mono text-xs text-[#22D3EE]">{s.step}</p>
                  <h3 className="text-base font-semibold text-white">{s.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Career Roadmap Preview & 7. Skills and Learning */}
      <section id="roadmap-preview" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-10">
          <div className="rounded-2xl border border-slate-800 bg-[#111A2E] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-bold text-white">
              Structured 10-Stage AI Career Roadmaps
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Whether targeting AI Engineering or Full Stack Development, every stage breaks down learning objectives, core topics, practical tasks, and suggested capstone projects.
            </p>
            <div className="space-y-2.5 text-sm">
              {[
                'Stage 01 · Programming & TypeScript Foundations',
                'Stage 02 · Modern UI Architecture & Accessibility',
                'Stage 03 · Backend APIs, PostgreSQL & Security',
                'Stage 04 · Applied Generative AI & Evaluations',
                'Stage 05 · Cloud Run Deployment & CI/CD',
              ].map((line, i) => (
                <div
                  key={line}
                  className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-[#172238] border border-slate-800"
                >
                  <span className="text-slate-200">{line}</span>
                  <span className="font-mono text-xs text-slate-400">
                    {i < 2 ? 'Done' : i === 2 ? 'Active' : 'Queued'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111A2E] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-bold text-white">
              AI Tutor, Code Explainer & Skill Gap Closing
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Switch seamlessly between Beginner, Intermediate, and Advanced explanations. Detect weak areas from quiz performance and generate focused study plans.
            </p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                'Line-by-Line Code Explainer',
                'Explain Like I’m a Beginner',
                'Interactive MCQ Quiz Engine',
                'Revision Flashcard Deck',
                'Notes & Document Summarizer',
                'JD-to-Skill Gap Comparison',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 p-3 rounded-lg bg-[#172238] border border-slate-800 text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                  <span className="text-xs sm:text-sm">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Project Portfolio Showcase */}
      <section className="py-16 border-y border-slate-800/80 bg-[#111A2E]/30 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-3xl font-bold text-white">
                Turn Practical Builds into a Public Portfolio
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Document architectures, generate clean READMEs, and publish a customizable portfolio link.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLaunchDemo}
              className="text-sm font-medium text-[#22D3EE] hover:underline whitespace-nowrap cursor-pointer"
            >
              View Portfolio Builder →
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                img: DEMO_IMAGES.projectAi,
                title: 'PulseML — Training Telemetry',
                meta: 'AI and Machine Learning · React · FastAPI',
              },
              {
                img: DEMO_IMAGES.projectCloud,
                title: 'MeshFlow — Microservice Monitor',
                meta: 'Cloud Computing · Docker · Cloud Run',
              },
              {
                img: DEMO_IMAGES.projectFintech,
                title: 'LedgerFlow — Campus SaaS Analytics',
                meta: 'Web Development · TypeScript · Firestore',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-800 bg-[#172238] overflow-hidden"
              >
                <img
                  src={card.img}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  width={400}
                  height={200}
                  className="w-full h-48 object-cover"
                />
                <div className="p-5">
                  <p className="text-xs text-slate-400">{card.meta}</p>
                  <h3 className="text-base font-semibold text-white mt-1">{card.title}</h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Internship Discovery + 10. Student Success Analytics */}
      <section id="opportunities-preview" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#111A2E] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-white">
                Opportunity Matching & Application Tracker
              </h2>
              <span className="text-xs text-slate-400 font-mono">Sample Demo Catalog</span>
            </div>
            <p className="text-sm text-slate-400">
              Filter internships, hackathons, fellowships, and research tracks by required skills and work mode. Draft tailored cover letters grounded in your actual projects.
            </p>
            <div className="divide-y divide-slate-800 border-t border-slate-800">
              {[
                { role: 'Full Stack Software Engineering Intern (Sample)', meta: 'Northstar DevTools · Hybrid · Paid', match: '89% Match' },
                { role: 'Applied AI & LLM Engineering Intern (Sample)', meta: 'Vektor AI Labs · Remote · Paid', match: '81% Match' },
                { role: 'National Cloud & AI Campus Hackathon (Sample)', meta: 'CloudBuilders Alliance · Prize Grant', match: '84% Match' },
              ].map((row) => (
                <div key={row.role} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-white">{row.role}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{row.meta}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#22C55E] whitespace-nowrap">
                    {row.match}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#111A2E] p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Transparent Readiness Analytics
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                No black-box vanity numbers. Every point in your Career Readiness Score maps to a concrete skill, project, or interview artifact.
              </p>
            </div>
            <div className="space-y-3 font-mono text-xs tabular-nums">
              {[
                { label: 'Technical Skills Coverage', val: '25 pts max' },
                { label: 'Practical Projects Shipped', val: '25 pts max' },
                { label: 'Roadmap & Learning Streak', val: '20 pts max' },
                { label: 'Resume Rubric & Clarity', val: '15 pts max' },
                { label: 'Mock Interview Performance', val: '15 pts max' },
              ].map((m) => (
                <div key={m.label} className="flex items-center justify-between py-2 border-b border-slate-800/80 text-slate-300">
                  <span>{m.label}</span>
                  <span className="text-[#22D3EE]">{m.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 11. Sample Testimonials (Clearly Identified Demo Content) */}
      <section className="py-16 border-y border-slate-800/80 bg-[#111A2E]/40 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-10">
            <p className="text-xs font-mono text-[#22D3EE]">Sample Student & Mentor Stories (Demo Content)</p>
            <h2 className="font-display text-3xl font-bold text-white mt-1">
              Built for Measurable Progression
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <article
                key={t.id}
                className="rounded-2xl border border-slate-800 bg-[#172238] p-6 space-y-4"
              >
                <div className="space-y-2 text-sm text-slate-300 leading-relaxed">
                  <p><strong className="text-slate-100">Before:</strong> {t.before}</p>
                  <p><strong className="text-slate-100">Change:</strong> {t.change}</p>
                  <p><strong className="text-[#22C55E]">Outcome:</strong> {t.outcome}</p>
                </div>
                <div className="pt-4 border-t border-slate-800">
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{t.role} · {t.institution}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 12. FAQ */}
      <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <h2 className="font-display text-3xl font-bold text-white text-center mb-10">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-xl border border-slate-800 bg-[#111A2E] overflow-hidden"
              >
                <button
                  type="button"
                  id={`faq-btn-${idx}`}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${idx}`}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-medium text-white hover:bg-[#172238] transition-colors cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div
                    id={`faq-answer-${idx}`}
                    role="region"
                    aria-labelledby={`faq-btn-${idx}`}
                    className="px-5 pb-4 text-sm text-slate-300 leading-relaxed border-t border-slate-800/80 pt-3"
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 13. Final CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
        <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#172238] to-[#111A2E] p-8 sm:p-12 space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white [text-wrap:balance]">
            Turn Career Confusion into a Clear Weekly Plan.
          </h2>
          <p className="text-slate-300 max-w-2xl mx-auto">
            Launch your personalized CareerOS workspace now or sign in to sync your roadmap, projects, and interview progress.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleLaunchDemo}
              className="px-6 py-3 rounded-xl bg-[#7C5CFC] text-white font-medium text-sm hover:bg-[#6A48F5] transition-colors cursor-pointer"
            >
              Launch Interactive Demo
            </button>
            <button
              type="button"
              onClick={handleStartJourney}
              className="px-6 py-3 rounded-xl border border-slate-700 text-slate-200 font-medium text-sm hover:bg-[#172238] transition-colors cursor-pointer"
            >
              Sign In / Create Account
            </button>
          </div>
        </div>
      </section>
      </main>

      {/* 14. Quiet Footer */}
      <footer className="border-t border-slate-800/80 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-slate-200 text-sm">CareerOS</span>
            <span>·</span>
            <span>From Career Confusion to Career Clarity</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how-it-works" className="hover:text-white">Workflow</a>
            <a href="#faq" className="hover:text-white">FAQ</a>
            <Link to="/auth" className="hover:text-white">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
