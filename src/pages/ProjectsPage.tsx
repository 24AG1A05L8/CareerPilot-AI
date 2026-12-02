import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ExternalLink,
  FolderGit2,
  Github,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCareerData } from '../context/CareerDataContext';
import { DEMO_IMAGES } from '../data/demoData';
import { callCareerAi } from '../lib/aiClient';
import { storage } from '../lib/firebase';
import type { ProjectItem } from '../types/career';

const CATEGORIES: ProjectItem['category'][] = [
  'Web Development',
  'AI and Machine Learning',
  'Data Science',
  'Mobile Applications',
  'Cybersecurity',
  'Cloud Computing',
  'IoT',
  'Other',
];

interface AiProjectOutput {
  headline: string;
  markdownContent?: string;
  ideas?: {
    title: string;
    problemStatement: string;
    proposedSolution: string;
    features: string[];
    techStack: string[];
    developmentPhases: string[];
    databaseSuggestion: string;
    expectedOutcome: string;
  }[];
  reviewStrengths?: string[];
  reviewImprovements?: string[];
}

export default function ProjectsPage() {
  const { authMode, firebaseUser } = useAuth();
  const {
    profile,
    projects,
    portfolioConfig,
    saveProject,
    deleteProject,
    requestConfirm,
    pushToast,
  } = useCareerData();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProjectItem['category']>('Web Development');
  const [status, setStatus] = useState<ProjectItem['status']>('In Progress');
  const [description, setDescription] = useState('');
  const [techStackText, setTechStackText] = useState('React, TypeScript, Node.js');
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [imageUrl, setImageUrl] = useState(DEMO_IMAGES.projectFintech);
  const [completionDate, setCompletionDate] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  // AI Assistant state
  const [aiTab, setAiTab] = useState<
    'idea_generator' | 'project_mentor' | 'docs_generator' | 'project_review'
  >('idea_generator');
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? '');
  const [techPrefs, setTechPrefs] = useState('TypeScript, React, Python, PostgreSQL');
  const [mentorQuestion, setMentorQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiOutput, setAiOutput] = useState<AiProjectOutput | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Web Development');
    setStatus('In Progress');
    setDescription('');
    setTechStackText('React, TypeScript, Node.js');
    setGithubUrl('');
    setLiveUrl('');
    setImageUrl(DEMO_IMAGES.projectFintech);
    setCompletionDate('');
  };

  const startEdit = (p: ProjectItem) => {
    setEditingId(p.id);
    setTitle(p.title);
    setCategory(p.category);
    setStatus(p.status);
    setDescription(p.description);
    setTechStackText(p.techStack.join(', '));
    setGithubUrl(p.githubUrl);
    setLiveUrl(p.liveUrl);
    setImageUrl(p.imageUrl || DEMO_IMAGES.projectFintech);
    setCompletionDate(p.completionDate);
    setShowForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      pushToast({ title: 'Image must be under 4MB', tone: 'error' });
      return;
    }
    setUploadingImg(true);
    try {
      if (authMode === 'firebase' && firebaseUser) {
        const storageRef = ref(storage, `users/${firebaseUser.uid}/projects/${Date.now()}-${file.name}`);
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        setImageUrl(url);
        pushToast({ title: 'Screenshot uploaded to Firebase Storage', tone: 'success' });
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setImageUrl(reader.result);
            pushToast({ title: 'Screenshot preview loaded', tone: 'success' });
          }
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      pushToast({
        title: 'Screenshot upload failed',
        message: err instanceof Error ? err.message : 'Could not upload file.',
        tone: 'error',
      });
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      pushToast({ title: 'Project title and description are required', tone: 'error' });
      return;
    }
    const item: ProjectItem = {
      id: editingId ?? `proj-${Date.now()}`,
      title: title.trim(),
      category,
      status,
      description: description.trim(),
      techStack: techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      githubUrl: githubUrl.trim(),
      liveUrl: liveUrl.trim(),
      imageUrl,
      completionDate,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const ok = await saveProject(item);
    if (ok) {
      setShowForm(false);
      resetForm();
      pushToast({ title: editingId ? 'Project updated' : 'Project added to portfolio', tone: 'success' });
    }
  };

  const handleDelete = (proj: ProjectItem) => {
    requestConfirm({
      title: `Delete "${proj.title}"?`,
      description: 'This will remove the project from your CareerOS showcase and public portfolio.',
      confirmLabel: 'Delete Project',
      onConfirm: async () => {
        const ok = await deleteProject(proj.id);
        if (ok) {
          pushToast({ title: `Deleted ${proj.title}`, tone: 'info' });
        }
      },
    });
  };

  const handleRunProjectAi = async () => {
    setAiLoading(true);
    setAiError(null);
    const chosenProject = projects.find((p) => p.id === selectedProjectId) ?? projects[0];
    try {
      const data = await callCareerAi<AiProjectOutput>('/api/ai/projects', {
        action: aiTab,
        careerGoal: profile.targetCareer,
        skillLevel: profile.learningPrefs.experienceLevel,
        techPreferences: techPrefs,
        projectDetails: chosenProject,
        question: mentorQuestion.trim() || undefined,
      });
      setAiOutput(data);
      pushToast({ title: 'AI Project Assistant complete', tone: 'success' });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Project AI request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            AI Project Builder & Portfolio Showcase
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Ship documented projects, generate READMEs, get honest architecture feedback, and publish your portfolio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/portfolio/${portfolioConfig.slug}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172238] whitespace-nowrap"
          >
            <Globe className="w-4 h-4 text-[#22D3EE]" />
            <span>Open Public Portfolio</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((s) => !s);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs sm:text-sm font-medium hover:bg-[#6A48F5] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? 'Close Form' : 'Add Project'}</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Project Form */}
      {showForm && (
        <form
          onSubmit={handleSaveProject}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {editingId ? 'Edit Project' : 'Create New Portfolio Project'}
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="proj-title" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Project Title
              </label>
              <input
                id="proj-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Campus Smart Scheduler"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label htmlFor="proj-cat" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Category
              </label>
              <select
                id="proj-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectItem['category'])}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="proj-status" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Status
              </label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectItem['status'])}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="Planned">Planned</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="proj-desc" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Description & Measurable Outcome
            </label>
            <textarea
              id="proj-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem solved, architecture, and key metrics..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="proj-stack" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Tech Stack (comma-separated)
              </label>
              <input
                id="proj-stack"
                value={techStackText}
                onChange={(e) => setTechStackText(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label htmlFor="proj-github" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                GitHub Repository URL
              </label>
              <input
                id="proj-github"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label htmlFor="proj-live" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Live Deployment URL
              </label>
              <input
                id="proj-live"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-[#172238]">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingImg ? 'Uploading...' : 'Upload Screenshot'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              <input
                type="date"
                aria-label="Completion date"
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Project'}
            </button>
          </div>
        </form>
      )}

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
          <FolderGit2 className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No projects added yet. Add your first practical project or generate ideas with AI below.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj) => (
            <article
              key={proj.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <img
                  src={proj.imageUrl || DEMO_IMAGES.projectFintech}
                  alt={proj.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  width={400}
                  height={176}
                  className="w-full h-44 object-cover bg-[#172238]"
                />
                <div className="p-5 space-y-2.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {proj.category} ·{' '}
                    <span
                      className={
                        proj.status === 'Completed'
                          ? 'text-[#22C55E] font-medium'
                          : 'text-[#22D3EE] font-medium'
                      }
                    >
                      {proj.status}
                    </span>
                    {proj.completionDate ? ` · ${proj.completionDate}` : ''}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {proj.description}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {proj.techStack.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs">
                  {proj.githubUrl && (
                    <a
                      href={proj.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-[#22D3EE]"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>Code</span>
                    </a>
                  )}
                  {proj.liveUrl && (
                    <a
                      href={proj.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-[#22D3EE]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Live</span>
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(proj)}
                    aria-label={`Edit ${proj.title}`}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(proj)}
                    aria-label={`Delete ${proj.title}`}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* AI Project Suite */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#7C5CFC]" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              AI Project Workbench
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'idea_generator', label: 'Idea Generator' },
              { id: 'project_mentor', label: 'Project Mentor' },
              { id: 'docs_generator', label: 'README & Docs' },
              { id: 'project_review', label: 'Project Review' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAiTab(tab.id as typeof aiTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                  aiTab === tab.id
                    ? 'bg-[#7C5CFC] text-white'
                    : 'bg-slate-100 dark:bg-[#172238] text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {aiTab === 'idea_generator' ? (
            <div>
              <label htmlFor="ai-tech-prefs" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Preferred Technologies & Interests
              </label>
              <input
                id="ai-tech-prefs"
                value={techPrefs}
                onChange={(e) => setTechPrefs(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="ai-proj-select" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Select Project to Analyze / Document
              </label>
              <select
                id="ai-proj-select"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="ai-proj-q" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Specific Question or Focus (Optional)
            </label>
            <input
              id="ai-proj-q"
              value={mentorQuestion}
              onChange={(e) => setMentorQuestion(e.target.value)}
              placeholder="e.g., How should I structure database indexing or API caching?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            AI Project Review evaluates your submitted descriptions and tech stack only; private repositories are never accessed without authorization.
          </p>
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleRunProjectAi}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer"
          >
            {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{aiLoading ? 'Working...' : 'Run Project AI'}</span>
          </button>
        </div>

        {aiError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500 dark:text-rose-300">
            {aiError}
          </div>
        )}

        {aiOutput && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {aiOutput.headline}
            </h3>

            {aiOutput.markdownContent && (
              <pre className="whitespace-pre-wrap text-xs font-mono text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0B1020] p-4 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                {aiOutput.markdownContent}
              </pre>
            )}

            {aiOutput.ideas && aiOutput.ideas.length > 0 && (
              <div className="grid md:grid-cols-2 gap-4">
                {aiOutput.ideas.map((idea, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4 space-y-2 text-xs"
                  >
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{idea.title}</h4>
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Problem:</strong> {idea.problemStatement}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Solution:</strong> {idea.proposedSolution}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      <strong>Stack:</strong> {idea.techStack?.join(' · ')} · DB: {idea.databaseSuggestion}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      <strong>Phases:</strong> {idea.developmentPhases?.join(' → ')}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {(aiOutput.reviewStrengths || aiOutput.reviewImprovements) && (
              <div className="grid md:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#22C55E] mb-1.5">Strengths</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                    {aiOutput.reviewStrengths?.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#F59E0B] mb-1.5">Suggested Improvements</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                    {aiOutput.reviewImprovements?.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
