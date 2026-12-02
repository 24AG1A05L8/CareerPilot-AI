import { useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  Briefcase,
  ExternalLink,
  Info,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { callCareerAi } from '../lib/aiClient';
import type {
  ApplicationStatus,
  OpportunityCategory,
  OpportunityItem,
} from '../types/career';
import { matchOpportunities } from '../utils/careerScoring';

const OPP_CATEGORIES: ('All' | OpportunityCategory)[] = [
  'All',
  'Internship',
  'Full-time Job',
  'Hackathon',
  'Coding Competition',
  'Workshop',
  'Scholarship',
  'Fellowship',
  'Technical Event',
  'Online Challenge',
  'Research Opportunity',
];

const APP_STATUSES: ApplicationStatus[] = [
  'Saved',
  'Planning to Apply',
  'Applied',
  'Assessment',
  'Interview',
  'Selected',
  'Rejected',
];

interface AiApplicationOutput {
  roleBreakdown: string;
  keySkillsNeeded: string[];
  resumeTailoringTips: string[];
  applicationAnswerDraft: string;
  coverLetterDraft: string;
}

export default function OpportunitiesPage() {
  const {
    profile,
    projects,
    opportunities,
    applications,
    upsertApplication,
    updateApplicationStatus,
    deleteApplication,
    pushToast,
  } = useCareerData();

  const [viewTab, setViewTab] = useState<'discover' | 'tracker'>('discover');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'verified' | 'demo'>('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [workModeFilter, setWorkModeFilter] = useState<string>('All');
  const [expFilter, setExpFilter] = useState<string>('All');
  const [compFilter, setCompFilter] = useState<string>('All');

  // AI Application Assistant drawer/panel
  const [assistantOpp, setAssistantOpp] = useState<OpportunityItem | null>(null);
  const [customQuestion, setCustomQuestion] = useState('Why are you interested in this role and what project best demonstrates your readiness?');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiOutput, setAiOutput] = useState<AiApplicationOutput | null>(null);

  const rankedOpportunities = useMemo(() => {
    const matched = matchOpportunities(opportunities, profile);
    return matched.filter(({ opportunity }) => {
      if (sourceFilter === 'verified' && opportunity.sourceType !== 'verified') return false;
      if (sourceFilter === 'demo' && opportunity.sourceType !== 'demo') return false;
      if (categoryFilter !== 'All' && opportunity.category !== categoryFilter) return false;
      if (workModeFilter !== 'All' && opportunity.workMode !== workModeFilter) return false;
      if (expFilter !== 'All' && opportunity.experienceLevel !== expFilter) return false;
      if (compFilter !== 'All' && opportunity.compensation !== compFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const blob = `${opportunity.title} ${opportunity.organization} ${opportunity.location} ${opportunity.skillsRequired.join(' ')}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, compFilter, expFilter, opportunities, profile, search, sourceFilter, workModeFilter]);

  const handleSaveOpportunity = async (opp: OpportunityItem, status: ApplicationStatus = 'Saved') => {
    const existing = applications.find((a) => a.opportunityId === opp.id);
    const ok = await upsertApplication({
      id: existing?.id ?? `app-${opp.id}`,
      opportunityId: opp.id,
      opportunityTitle: opp.title,
      organization: opp.organization,
      category: opp.category,
      status,
      deadline: opp.deadline,
      notes: existing?.notes ?? `Deadline alert active for ${opp.deadline}.`,
      alertEnabled: true,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    if (ok) {
      pushToast({
        title: status === 'Saved' ? 'Saved with deadline alert' : `Moved to ${status}`,
        message: opp.title,
        tone: 'success',
      });
    }
  };

  const handleRunAssistant = async (opp: OpportunityItem) => {
    setAssistantOpp(opp);
    setAiLoading(true);
    setAiError(null);
    setAiOutput(null);
    try {
      const data = await callCareerAi<AiApplicationOutput>('/api/ai/opportunities', {
        opportunity: opp,
        profile: {
          fullName: profile.fullName,
          college: profile.college,
          degree: profile.degree,
          skills: profile.skills,
          projects: projects.map((p) => ({ title: p.title, description: p.description, techStack: p.techStack })),
        },
        customQuestion,
      });
      setAiOutput(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Application assistant failed.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Opportunity Discovery & Application Tracker
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Skill-ranked internships, hackathons, fellowships, and competitions with AI application prep.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setViewTab('discover')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              viewTab === 'discover'
                ? 'bg-[#7C5CFC] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Discover ({rankedOpportunities.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('tracker')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              viewTab === 'tracker'
                ? 'bg-[#7C5CFC] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Application Tracker ({applications.length})
          </button>
        </div>
      </div>

      {/* Verified vs Sample Transparency Notice + Source Filter */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111A2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-start gap-2.5 max-w-2xl">
          <Info className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
          <span>
            <strong>Verified Official Programs</strong> link directly to official portals (GSoC, MLH, LFX, Outreachy).{' '}
            <strong>Sample Demo Data</strong> entries exist strictly for skill-match & AI application practice.
          </span>
        </div>

        {viewTab === 'discover' && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-slate-800">
            {[
              { id: 'all', label: 'All Sources' },
              { id: 'verified', label: 'Verified Portals' },
              { id: 'demo', label: 'Sample Demo' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSourceFilter(item.id as typeof sourceFilter)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                  sourceFilter === item.id
                    ? 'bg-[#7C5CFC] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {viewTab === 'discover' ? (
        <>
          {/* Filters */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search opportunities"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, skill, org..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            >
              {OPP_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
              ))}
            </select>

            <select
              aria-label="Filter by work mode"
              value={workModeFilter}
              onChange={(e) => setWorkModeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="All">Remote / Onsite / Hybrid</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Onsite">Onsite</option>
            </select>

            <select
              aria-label="Filter by experience level"
              value={expFilter}
              onChange={(e) => setExpFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="All">All Experience Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Final Year / Grad">Final Year / Grad</option>
            </select>

            <select
              aria-label="Filter by compensation"
              value={compFilter}
              onChange={(e) => setCompFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="All">Paid / Unpaid / Grant</option>
              <option value="Paid">Paid</option>
              <option value="Prize / Grant">Prize / Grant</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>

          {/* Opportunity Cards */}
          {rankedOpportunities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
              No opportunities match your active filters. Try clearing search or category filters.
            </div>
          ) : (
            <div className="grid lg:grid-cols-2 gap-5">
              {rankedOpportunities.map(({ opportunity, matchScore, matchedSkills, missingSkills }) => {
                const tracked = applications.find((a) => a.opportunityId === opportunity.id);
                const isVerified = opportunity.sourceType === 'verified' && !opportunity.isDemoData;
                return (
                  <article
                    key={opportunity.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {opportunity.category} · {opportunity.workMode} · {opportunity.compensation} ·{' '}
                            <span className={isVerified ? 'text-[#22C55E] font-medium' : 'text-amber-500 font-medium'}>
                              {isVerified ? 'Verified Official Portal' : 'Sample Demo Listing'}
                            </span>
                          </p>
                          <h2 className="text-base font-semibold text-slate-900 dark:text-white mt-1">
                            {opportunity.title}
                          </h2>
                          <p className="text-xs text-[#22D3EE] mt-0.5">
                            {opportunity.organization} · {opportunity.location}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono text-sm font-bold text-[#22C55E] tabular-nums">
                            {matchScore}% Match
                          </span>
                          <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                            Due {opportunity.deadline}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {opportunity.description}
                      </p>

                      <div className="text-xs space-y-1 text-slate-500 dark:text-slate-400">
                        <p>
                          <strong className="text-slate-800 dark:text-slate-200">Matched Skills:</strong>{' '}
                          {matchedSkills.length > 0 ? matchedSkills.join(', ') : 'None yet'}
                        </p>
                        {missingSkills.length > 0 && (
                          <p>
                            <strong className="text-amber-500">Gap Skills:</strong>{' '}
                            {missingSkills.join(', ')}
                          </p>
                        )}
                        <p>
                          <strong className="text-slate-800 dark:text-slate-200">Eligibility:</strong>{' '}
                          {opportunity.eligibility} · Checked {opportunity.lastVerified}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveOpportunity(opportunity, 'Saved')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                            tracked
                              ? 'border-[#22C55E]/40 text-[#22C55E] bg-[#22C55E]/10'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>{tracked ? tracked.status : 'Save & Alert'}</span>
                        </button>
                        {!tracked && (
                          <button
                            type="button"
                            onClick={() => handleSaveOpportunity(opportunity, 'Applied')}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#172238] cursor-pointer"
                          >
                            Mark Applied
                          </button>
                        )}
                        {isVerified && opportunity.applicationUrl && (
                          <a
                            href={opportunity.applicationUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#22D3EE]/40 text-[#22D3EE] text-xs font-medium hover:bg-[#22D3EE]/10"
                          >
                            <span>Official Portal</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRunAssistant(opportunity)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5] cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Application Assistant</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Application Tracker View */
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
          {applications.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-500">
                No tracked applications yet. Save an opportunity from the Discover tab to track deadlines.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] text-slate-500 dark:text-slate-400">
                    <th className="p-4 font-semibold">Opportunity</th>
                    <th className="p-4 font-semibold">Category</th>
                    <th className="p-4 font-semibold">Deadline</th>
                    <th className="p-4 font-semibold">Status</th>
                    <th className="p-4 font-semibold">Alert</th>
                    <th className="p-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/60 dark:hover:bg-[#172238]/60">
                      <td className="p-4">
                        <p className="font-medium text-slate-900 dark:text-white">{app.opportunityTitle}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{app.organization}</p>
                      </td>
                      <td className="p-4 text-xs text-slate-500 dark:text-slate-400">{app.category}</td>
                      <td className="p-4 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {app.deadline}
                      </td>
                      <td className="p-4">
                        <select
                          aria-label={`Application status for ${app.opportunityTitle}`}
                          value={app.status}
                          onChange={(e) =>
                            updateApplicationStatus(app.id, e.target.value as ApplicationStatus)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          {APP_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 text-xs text-[#22D3EE]">
                          <Bell className="w-3.5 h-3.5" />
                          <span>Active</span>
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => deleteApplication(app.id)}
                          aria-label={`Remove ${app.opportunityTitle} from tracker`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* AI Application Assistant Output Panel */}
      {assistantOpp && (
        <section className="rounded-2xl border border-[#7C5CFC]/40 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                AI Application Assistant · {assistantOpp.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tailored to your actual projects and skills
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAssistantOpp(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              aria-label="Custom application prompt"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => handleRunAssistant(assistantOpp)}
              className="px-4 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5]"
            >
              Regenerate Draft
            </button>
          </div>

          {aiLoading && (
            <div className="flex items-center gap-2 text-xs text-slate-400 py-4">
              <Loader2 className="w-4 h-4 animate-spin text-[#7C5CFC]" />
              <span>Preparing JD breakdown and tailored cover letter...</span>
            </div>
          )}

          {aiError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
              {aiError}
            </div>
          )}

          {aiOutput && (
            <div className="grid md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-[#172238] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Role Breakdown & Resume Tailoring
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {aiOutput.roleBreakdown}
                </p>
                <p className="font-medium text-[#22D3EE]">
                  Key Skills: {aiOutput.keySkillsNeeded?.join(', ')}
                </p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {aiOutput.resumeTailoringTips?.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#172238] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                    Application Answer Draft
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {aiOutput.applicationAnswerDraft}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                    Cover Letter Draft
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {aiOutput.coverLetterDraft}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
