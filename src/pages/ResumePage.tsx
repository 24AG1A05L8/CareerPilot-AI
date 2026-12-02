import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  FolderGit2,
  Info,
  Loader2,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { callCareerAi } from '../lib/aiClient';
import type { ResumeData } from '../types/career';
import { evaluateResumeLocal } from '../utils/careerScoring';

interface AiResumeAnalysis {
  qualityScore: number;
  scoreExplanation: string;
  formattingFeedback: string[];
  missingSections: string[];
  missingKeywords: string[];
  skillSuggestions: string[];
  strongerBullets: { original: string; improved: string; reason: string }[];
  customizationTips: string[];
}

export default function ResumePage() {
  const {
    resumes,
    projects: portfolioProjects,
    activeResumeId,
    setActiveResumeId,
    saveResume,
    pushToast,
  } = useCareerData();

  const currentResume = resumes.find((r) => r.id === activeResumeId) ?? resumes[0];
  const [draft, setDraft] = useState<ResumeData>(currentResume);
  const [jobDescription, setJobDescription] = useState('');
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<AiResumeAnalysis | null>(null);

  useEffect(() => {
    const matched = resumes.find((r) => r.id === activeResumeId) ?? resumes[0];
    if (matched && matched.id !== draft.id) {
      setDraft(matched);
    }
  }, [activeResumeId, draft.id, resumes]);

  const localEval = useMemo(
    () => evaluateResumeLocal(draft, jobDescription),
    [draft, jobDescription]
  );

  const handleSelectVersion = (id: string) => {
    setActiveResumeId(id);
    const found = resumes.find((r) => r.id === id);
    if (found) setDraft(found);
  };

  const handleCreateVersion = async () => {
    const newVer: ResumeData = {
      ...draft,
      id: `resume-${Date.now()}`,
      title: `${draft.title.split('(')[0].trim()} (v${resumes.length + 1})`,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const ok = await saveResume(newVer);
    if (ok) {
      setDraft(newVer);
      setActiveResumeId(newVer.id);
      pushToast({ title: 'Created new resume version', tone: 'success' });
    }
  };

  const handleSave = async () => {
    const ok = await saveResume({ ...draft, updatedAt: new Date().toISOString().slice(0, 10) });
    if (ok) {
      pushToast({ title: 'Resume saved', tone: 'success' });
    }
  };

  const handleImportPortfolioProjects = () => {
    const existingNames = new Set(draft.projects.map((p) => p.name.trim().toLowerCase()));
    const incoming = portfolioProjects
      .filter((p) => !existingNames.has(p.title.trim().toLowerCase()))
      .map((p) => ({
        name: p.title,
        tech: p.techStack.join(', '),
        bullets: [p.description],
      }));
    if (incoming.length === 0) {
      pushToast({ title: 'All portfolio projects are already on this resume', tone: 'info' });
      return;
    }
    setDraft((prev) => ({
      ...prev,
      projects: [...prev.projects, ...incoming],
    }));
    pushToast({ title: `Imported ${incoming.length} portfolio project(s)`, tone: 'success' });
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      pushToast({ title: 'Please upload a PDF file', tone: 'error' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      pushToast({ title: 'PDF file must be under 5MB', tone: 'error' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const b64 = res.includes(',') ? res.split(',')[1] : res;
      setPdfBase64(b64);
      setUploadedFileName(file.name);
      pushToast({ title: `Loaded ${file.name} for AI analysis`, tone: 'success' });
    };
    reader.readAsDataURL(file);
  };

  const handleRunAiAnalysis = async () => {
    setAnalyzing(true);
    setAiError(null);
    try {
      const res = await callCareerAi<AiResumeAnalysis>('/api/ai/resume-analyze', {
        resumeData: pdfBase64 ? undefined : draft,
        pdfBase64: pdfBase64 || undefined,
        jobDescription: jobDescription.trim() || undefined,
      });
      setAiAnalysis(res);
      pushToast({ title: 'AI Resume Analysis Complete', tone: 'success' });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Resume analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            AI Resume Builder & Analyzer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Build ATS-clean resumes across multiple versions, export to PDF, or upload a PDF for AI job-match analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select resume version"
            value={draft.id}
            onChange={(e) => handleSelectVersion(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-xs"
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>{r.title}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleCreateVersion}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#172238] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Version</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#172238] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Main Split: Editor + Live Preview */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Editor */}
        <section className="lg:col-span-6 space-y-5 no-print">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-title" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Resume Version Name
                </label>
                <input
                  id="res-title"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label htmlFor="res-tpl" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Template Style
                </label>
                <select
                  id="res-tpl"
                  value={draft.template}
                  onChange={(e) => setDraft({ ...draft, template: e.target.value as ResumeData['template'] })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option>Modern Linear</option>
                  <option>Executive Classic</option>
                  <option>Technical Compact</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                aria-label="Full Name"
                value={draft.personal.fullName}
                onChange={(e) =>
                  setDraft({ ...draft, personal: { ...draft.personal, fullName: e.target.value } })
                }
                placeholder="Full Name"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                aria-label="Email"
                value={draft.personal.email}
                onChange={(e) =>
                  setDraft({ ...draft, personal: { ...draft.personal, email: e.target.value } })
                }
                placeholder="Email"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                aria-label="GitHub URL"
                value={draft.personal.github}
                onChange={(e) =>
                  setDraft({ ...draft, personal: { ...draft.personal, github: e.target.value } })
                }
                placeholder="GitHub URL"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                aria-label="LinkedIn URL"
                value={draft.personal.linkedin}
                onChange={(e) =>
                  setDraft({ ...draft, personal: { ...draft.personal, linkedin: e.target.value } })
                }
                placeholder="LinkedIn URL"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label htmlFor="res-obj" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Career Objective / Summary
              </label>
              <textarea
                id="res-obj"
                rows={3}
                value={draft.objective}
                onChange={(e) => setDraft({ ...draft, objective: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label htmlFor="res-skills" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Technical Skills (comma-separated)
              </label>
              <input
                id="res-skills"
                value={draft.skills.join(', ')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label htmlFor="res-certs" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Certifications (comma-separated)
              </label>
              <input
                id="res-certs"
                value={draft.certifications.join(', ')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    certifications: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label htmlFor="res-ach" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Achievements & Responsibilities (comma-separated)
              </label>
              <input
                id="res-ach"
                value={draft.achievements.join(', ')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    achievements: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
          </div>

          {/* Projects & Experience Bullet Editor */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Projects & Experience Bullets
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleImportPortfolioProjects}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#172238] cursor-pointer"
                >
                  <FolderGit2 className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span>Import from Portfolio</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      projects: [
                        ...prev.projects,
                        { name: 'New Project', tech: 'TypeScript, React', bullets: ['Built key feature...'] },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#7C5CFC]/15 text-[#7C5CFC] dark:text-[#22D3EE] text-xs font-medium hover:bg-[#7C5CFC]/25 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Project</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {draft.projects.map((proj, idx) => (
                <div
                  key={`res-proj-${idx}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-400">PROJECT 0{idx + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove resume project ${proj.name}`}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          projects: prev.projects.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      aria-label={`Project ${idx + 1} name`}
                      value={proj.name}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          projects: prev.projects.map((p, i) =>
                            i === idx ? { ...p, name: e.target.value } : p
                          ),
                        }))
                      }
                      placeholder="Project name"
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700"
                    />
                    <input
                      aria-label={`Project ${idx + 1} tech stack`}
                      value={proj.tech}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          projects: prev.projects.map((p, i) =>
                            i === idx ? { ...p, tech: e.target.value } : p
                          ),
                        }))
                      }
                      placeholder="React, Node.js, PostgreSQL"
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <textarea
                    rows={2}
                    aria-label={`Project ${idx + 1} bullets (one per line)`}
                    value={proj.bullets.join('\n')}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        projects: prev.projects.map((p, i) =>
                          i === idx
                            ? {
                                ...p,
                                bullets: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                              }
                            : p
                        ),
                      }))
                    }
                    placeholder="One bullet per line..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Experience & Leadership Entries
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      experience: [
                        ...prev.experience,
                        { role: 'Role Title', organization: 'Organization', period: '2026', bullets: ['Led technical deliverable...'] },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#172238] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Experience</span>
                </button>
              </div>
              {draft.experience.map((ex, idx) => (
                <div
                  key={`res-exp-${idx}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-400">EXPERIENCE 0{idx + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove resume experience ${ex.role}`}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          experience: prev.experience.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      aria-label={`Experience ${idx + 1} role`}
                      value={ex.role}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          experience: prev.experience.map((item, i) =>
                            i === idx ? { ...item, role: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Role"
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700"
                    />
                    <input
                      aria-label={`Experience ${idx + 1} organization`}
                      value={ex.organization}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          experience: prev.experience.map((item, i) =>
                            i === idx ? { ...item, organization: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Organization"
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700"
                    />
                    <input
                      aria-label={`Experience ${idx + 1} period`}
                      value={ex.period}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          experience: prev.experience.map((item, i) =>
                            i === idx ? { ...item, period: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="May – Aug 2026"
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <textarea
                    rows={2}
                    aria-label={`Experience ${idx + 1} bullets (one per line)`}
                    value={ex.bullets.join('\n')}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        experience: prev.experience.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                bullets: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                              }
                            : item
                        ),
                      }))
                    }
                    placeholder="One achievement bullet per line..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Explainable Local Rubric + AI Resume Analyzer */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#22D3EE]" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Explainable Resume Quality Rubric
                </h2>
              </div>
              <span className="font-mono text-base font-bold text-[#22C55E] tabular-nums">
                {localEval.score}/100
              </span>
            </div>

            <div className="space-y-2 text-xs">
              {localEval.checks.map((c) => (
                <div key={c.label} className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-200">{c.label}</p>
                    <p className="text-slate-400">{c.note}</p>
                  </div>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {c.points}/{c.maxPoints}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-[#172238]">
                  <Upload className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span>{uploadedFileName ? `PDF: ${uploadedFileName}` : 'Upload PDF Resume (Optional)'}</span>
                  <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
                </label>
                {uploadedFileName && (
                  <button
                    type="button"
                    onClick={() => {
                      setPdfBase64(null);
                      setUploadedFileName(null);
                    }}
                    className="text-xs text-slate-400 hover:text-rose-400"
                  >
                    Clear PDF
                  </button>
                )}
              </div>

              <textarea
                rows={3}
                aria-label="Target job description for resume comparison"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Optional: Paste target Job Description to check missing keywords and bullet tailoring..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />

              <button
                type="button"
                disabled={analyzing}
                onClick={handleRunAiAnalysis}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer"
              >
                {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{analyzing ? 'Analyzing Resume...' : 'Run AI Resume & JD Analysis'}</span>
              </button>

              <p className="text-[11px] text-slate-400 flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  Feedback highlights formatting, clarity, and keyword alignment. No analyzer can guarantee ATS filtering outcomes or employment.
                </span>
              </p>

              {aiError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
                  {aiError}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right Live Print-Ready Resume Preview */}
        <section className="lg:col-span-6 space-y-5">
          <div className="print-only-resume rounded-2xl border border-slate-200 bg-white text-slate-900 p-7 sm:p-9 shadow-sm space-y-5">
            <header
              className={`pb-4 border-b border-slate-200 ${
                draft.template === 'Executive Classic' ? 'text-center' : ''
              }`}
            >
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {draft.personal.fullName}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {draft.personal.email} · {draft.personal.phone} · {draft.personal.location}
              </p>
              <p className="text-xs text-indigo-700 mt-0.5">
                {[draft.personal.github, draft.personal.linkedin, draft.personal.portfolio]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </header>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Summary</h3>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{draft.objective}</p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Education</h3>
              {draft.education.map((edu, i) => (
                <div key={i} className="flex justify-between text-xs mt-1">
                  <div>
                    <span className="font-semibold text-slate-900">{edu.institution}</span> — {edu.degree}
                  </div>
                  <span className="font-mono text-slate-500">{edu.period} · {edu.gpa}</span>
                </div>
              ))}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Technical Skills</h3>
              <p className="text-xs text-slate-800 mt-1">{draft.skills.join(' · ')}</p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Projects</h3>
              <div className="space-y-3 mt-1.5">
                {draft.projects.map((p, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-900">{p.name}</span>
                      <span className="font-mono text-slate-500">{p.tech}</span>
                    </div>
                    <ul className="list-disc pl-4 text-xs text-slate-700 mt-1 space-y-0.5">
                      {p.bullets.map((b, bi) => <li key={bi}>{b}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {draft.experience.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Experience & Leadership
                </h3>
                <div className="space-y-2.5 mt-1.5">
                  {draft.experience.map((ex, i) => (
                    <div key={i}>
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-900">
                          {ex.role} · {ex.organization}
                        </span>
                        <span className="font-mono text-slate-500">{ex.period}</span>
                      </div>
                      <ul className="list-disc pl-4 text-xs text-slate-700 mt-1 space-y-0.5">
                        {ex.bullets.map((b, bi) => <li key={bi}>{b}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(draft.certifications.length > 0 || draft.achievements.length > 0) && (
              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 text-xs">
                <div>
                  <h3 className="font-bold uppercase tracking-wider text-slate-500">Certifications</h3>
                  <ul className="list-disc pl-4 mt-1 text-slate-700 space-y-0.5">
                    {draft.certifications.map((c) => <li key={c}>{c}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold uppercase tracking-wider text-slate-500">Achievements</h3>
                  <ul className="list-disc pl-4 mt-1 text-slate-700 space-y-0.5">
                    {draft.achievements.map((a) => <li key={a}>{a}</li>)}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* AI Resume Analysis Output */}
          {aiAnalysis && (
            <div className="no-print rounded-2xl border border-[#7C5CFC]/30 bg-white dark:bg-[#111A2E] p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  AI Resume Review
                </h3>
                <span className="font-mono text-lg font-bold text-[#22D3EE]">
                  {aiAnalysis.qualityScore}/100
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">{aiAnalysis.scoreExplanation}</p>

              {aiAnalysis.missingKeywords?.length > 0 && (
                <div>
                  <p className="font-semibold text-amber-500">Missing Keywords:</p>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5">
                    {aiAnalysis.missingKeywords.join(' · ')}
                  </p>
                </div>
              )}

              {aiAnalysis.strongerBullets?.length > 0 && (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900 dark:text-white">Stronger Bullet Rewrites</p>
                  {aiAnalysis.strongerBullets.map((b, i) => (
                    <div key={i} className="rounded-xl bg-slate-50 dark:bg-[#172238] p-3 space-y-1">
                      <p className="text-slate-400 line-through">{b.original}</p>
                      <p className="text-[#22C55E] font-medium">{b.improved}</p>
                      <p className="text-slate-500 dark:text-slate-400">{b.reason}</p>
                    </div>
                  ))}
                </div>
              )}

              {aiAnalysis.formattingFeedback?.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">Formatting & Clarity</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300 mt-1">
                    {aiAnalysis.formattingFeedback.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
