import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, SlidersHorizontal } from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { CAREER_TRACKS } from '../data/demoData';

export default function ProfilePage() {
  const { profile, updateProfile, pushToast } = useCareerData();

  const [fullName, setFullName] = useState(profile.fullName);
  const [college, setCollege] = useState(profile.college);
  const [degree, setDegree] = useState(profile.degree);
  const [branch, setBranch] = useState(profile.branch);
  const [location, setLocation] = useState(profile.location);
  const [targetCareer, setTargetCareer] = useState(profile.targetCareer);
  const [desiredJobRole, setDesiredJobRole] = useState(profile.careerGoals.desiredJobRole);
  const [dailyHours, setDailyHours] = useState(profile.learningPrefs.dailyHours);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      pushToast({ title: 'Full name cannot be empty', tone: 'error' });
      return;
    }
    const ok = await updateProfile({
      fullName: fullName.trim(),
      college: college.trim(),
      degree: degree.trim(),
      branch: branch.trim(),
      location: location.trim(),
      targetCareer,
      careerGoals: { ...profile.careerGoals, desiredJobRole: desiredJobRole.trim() },
      learningPrefs: { ...profile.learningPrefs, dailyHours },
    });
    if (ok) {
      pushToast({ title: 'Profile settings saved', tone: 'success' });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Profile & Career Preferences
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Edit your academic background, target role, and daily study commitment anytime.
          </p>
        </div>
        <Link
          to="/onboarding"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#172238]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Re-open Full 5-Step Wizard</span>
        </Link>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Email Address
            </label>
            <input
              id="prof-email"
              value={profile.email}
              disabled
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#0B1020]/50 border border-slate-200 dark:border-slate-800 text-sm text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="prof-college" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              College / University
            </label>
            <input
              id="prof-college"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-loc" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Location
            </label>
            <input
              id="prof-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-deg" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Degree
            </label>
            <input
              id="prof-deg"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-branch" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Branch / Major
            </label>
            <input
              id="prof-branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-career" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Target Career Track
            </label>
            <select
              id="prof-career"
              value={targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            >
              {CAREER_TRACKS.map((c) => (
                <option key={c.id} value={c.title}>{c.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prof-role" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Desired Job Role & Daily Hours
            </label>
            <div className="grid grid-cols-3 gap-2">
              <input
                id="prof-role"
                value={desiredJobRole}
                onChange={(e) => setDesiredJobRole(e.target.value)}
                className="col-span-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="12"
                aria-label="Daily learning hours"
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value) || 2)}
                className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Profile Changes</span>
        </button>
      </form>
    </div>
  );
}
