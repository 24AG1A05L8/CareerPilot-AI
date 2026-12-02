import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Send, ShieldCheck, Users } from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { SAMPLE_MENTOR_COHORT } from '../data/demoData';
import type { OpportunityCategory } from '../types/career';

export function MentorWorkspacePage() {
  const { mentorNotes, addMentorNote, pushToast } = useCareerData();
  const [selectedStudent, setSelectedStudent] = useState(SAMPLE_MENTOR_COHORT[0]);
  const [noteText, setNoteText] = useState('');

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    addMentorNote(selectedStudent.uid, selectedStudent.name, noteText);
    setNoteText('');
    pushToast({ title: `Mentor feedback sent to ${selectedStudent.name}`, tone: 'success' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Mentor Guidance Workspace
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Review student cohort readiness, project counts, and send targeted milestone feedback.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#22D3EE]" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Assigned Student Cohort (Sample)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] text-slate-500">
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Target Track</th>
                  <th className="p-3.5">Readiness</th>
                  <th className="p-3.5">Projects</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {SAMPLE_MENTOR_COHORT.map((stu) => (
                  <tr
                    key={stu.uid}
                    onClick={() => setSelectedStudent(stu)}
                    className={`cursor-pointer transition-colors ${
                      selectedStudent.uid === stu.uid
                        ? 'bg-[#7C5CFC]/10'
                        : 'hover:bg-slate-50 dark:hover:bg-[#172238]/60'
                    }`}
                  >
                    <td className="p-3.5">
                      <p className="font-medium text-slate-900 dark:text-white">{stu.name}</p>
                      <p className="text-xs text-slate-400">{stu.branch}</p>
                    </td>
                    <td className="p-3.5 text-xs text-slate-600 dark:text-slate-300">{stu.targetCareer}</td>
                    <td className="p-3.5 font-mono text-xs text-[#22D3EE] tabular-nums">{stu.readiness}/100</td>
                    <td className="p-3.5 font-mono text-xs tabular-nums">{stu.projectsCount}</td>
                    <td className="p-3.5 text-xs text-slate-500 dark:text-slate-300">{stu.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Feedback for {selectedStudent.name}
          </h2>
          <form onSubmit={handleSendNote} className="space-y-3">
            <textarea
              rows={3}
              aria-label="Mentor feedback note"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder={`Write next-step guidance for ${selectedStudent.name}...`}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Feedback Note</span>
            </button>
          </form>

          <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Recent Notes</p>
            {mentorNotes.map((n) => (
              <div key={n.id} className="rounded-xl bg-slate-50 dark:bg-[#172238] p-3 text-xs space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>{n.studentName}</span>
                  <span className="font-mono">{n.createdAt}</span>
                </div>
                <p className="text-slate-700 dark:text-slate-200">{n.note}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function AdminConsolePage() {
  const { opportunities, addOpportunityItem, pushToast } = useCareerData();
  const [title, setTitle] = useState('');
  const [org, setOrg] = useState('');
  const [category, setCategory] = useState<OpportunityCategory>('Internship');
  const [deadline, setDeadline] = useState('2027-01-30');

  const cohortChartData = SAMPLE_MENTOR_COHORT.map((s) => ({
    name: s.name.split(' ')[0],
    readiness: s.readiness,
  }));

  const handleAddOpportunity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !org.trim()) return;
    addOpportunityItem({
      id: `opp-admin-${Date.now()}`,
      title: title.trim(),
      organization: `${org.trim()} (Sample)`,
      category,
      description: 'Campus placement office curated opportunity entry.',
      skillsRequired: ['TypeScript', 'Python', 'SQL'],
      eligibility: 'Enrolled undergraduate students',
      location: 'Remote',
      workMode: 'Remote',
      experienceLevel: 'Intermediate',
      compensation: 'Paid',
      deadline,
      applicationUrl: 'https://example.com/demo-opportunity-only',
      source: 'Placement Cell Catalog',
      sourceType: 'demo',
      lastVerified: new Date().toISOString().slice(0, 10),
      isDemoData: true,
    });
    setTitle('');
    setOrg('');
    pushToast({ title: 'Published opportunity to student catalog', tone: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <ShieldCheck className="w-6 h-6 text-[#22D3EE]" />
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Placement Officer & Admin Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Monitor cohort readiness distribution and publish verified campus opportunities.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Cohort Career Readiness Overview (Sample)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cohortChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#172238',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="readiness" fill="#7C5CFC" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Publish Campus Opportunity ({opportunities.length} active)
          </h2>
          <form onSubmit={handleAddOpportunity} className="space-y-3">
            <input
              type="text"
              aria-label="Opportunity title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Opportunity Title (e.g., Campus Summer Cloud Intern)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
            />
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                aria-label="Organization name"
                value={org}
                onChange={(e) => setOrg(e.target.value)}
                placeholder="Organization"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
              <select
                aria-label="Opportunity category"
                value={category}
                onChange={(e) => setCategory(e.target.value as OpportunityCategory)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="Internship">Internship</option>
                <option value="Full-time Job">Full-time Job</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Workshop">Workshop</option>
              </select>
              <input
                type="date"
                aria-label="Application deadline"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add to Opportunity Catalog</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
