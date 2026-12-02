import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { Check, Copy, ExternalLink, Github, Globe, Linkedin, Mail } from 'lucide-react';
import { useCareerData } from '../context/CareerDataContext';
import { DEMO_IMAGES } from '../data/demoData';
import { db } from '../lib/firebase';

export default function PortfolioPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile, projects, portfolioConfig, updatePortfolioConfig, pushToast } = useCareerData();

  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [draftSlug, setDraftSlug] = useState(portfolioConfig.slug);
  const [headline, setHeadline] = useState(portfolioConfig.headline);
  const [bio, setBio] = useState(portfolioConfig.bio);
  const [githubUrl, setGithubUrl] = useState(portfolioConfig.githubUrl);
  const [linkedinUrl, setLinkedinUrl] = useState(portfolioConfig.linkedinUrl);
  const [achievementsText, setAchievementsText] = useState(
    portfolioConfig.achievements.join('\n')
  );
  const [certificationsText, setCertificationsText] = useState(
    portfolioConfig.certifications.join('\n')
  );
  const [showContact, setShowContact] = useState(portfolioConfig.showContact);
  const [showEducation, setShowEducation] = useState(portfolioConfig.showEducation);
  const [isPublished, setIsPublished] = useState(portfolioConfig.isPublished);

  // Allow viewing published external Firestore portfolio if slug != local user slug
  const [externalData, setExternalData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    setDraftSlug(portfolioConfig.slug);
    setHeadline(portfolioConfig.headline);
    setBio(portfolioConfig.bio);
    setGithubUrl(portfolioConfig.githubUrl);
    setLinkedinUrl(portfolioConfig.linkedinUrl);
    setAchievementsText(portfolioConfig.achievements.join('\n'));
    setCertificationsText(portfolioConfig.certifications.join('\n'));
    setShowContact(portfolioConfig.showContact);
    setShowEducation(portfolioConfig.showEducation);
    setIsPublished(portfolioConfig.isPublished);
  }, [portfolioConfig]);

  useEffect(() => {
    if (!slug || slug === portfolioConfig.slug) {
      setExternalData(null);
      return;
    }
    getDoc(doc(db, 'portfolios', slug))
      .then((snap) => {
        if (!snap.exists()) {
          setExternalData(null);
          return;
        }
        const raw = snap.data() as Record<string, unknown>;
        const vis =
          typeof raw.visibility === 'object' && raw.visibility !== null
            ? (raw.visibility as Record<string, unknown>)
            : null;
        const published = vis ? Boolean(vis.isPublished) : Boolean(raw.isPublished);
        if (published) {
          setExternalData(raw);
        } else {
          setExternalData(null);
        }
      })
      .catch(() => setExternalData(null));
  }, [portfolioConfig.slug, slug]);

  const handleSaveConfig = async () => {
    const cleanSlug =
      draftSlug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'student-portfolio';
    const achievements = achievementsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const certifications = certificationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const ok = await updatePortfolioConfig({
      slug: cleanSlug,
      headline: headline.trim(),
      bio: bio.trim(),
      githubUrl: githubUrl.trim(),
      linkedinUrl: linkedinUrl.trim(),
      achievements,
      certifications,
      showContact,
      showEducation,
      isPublished,
    });
    if (ok) {
      setEditing(false);
      pushToast({ title: 'Public portfolio settings saved', tone: 'success' });
    }
  };

  const handleCopyUrl = () => {
    const url = `${window.location.origin}/portfolio/${portfolioConfig.slug}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const extVis =
    externalData && typeof externalData.visibility === 'object' && externalData.visibility !== null
      ? (externalData.visibility as Record<string, unknown>)
      : null;

  const displayName =
    (externalData?.fullName as string) ||
    (externalData?.displayName as string) ||
    profile.fullName;
  const displayHeadline = (externalData?.headline as string) || portfolioConfig.headline;
  const displayBio = (externalData?.bio as string) || portfolioConfig.bio;
  const displaySkills =
    (externalData?.skills as string[]) || profile.skills.map((s) => s.name);
  const displayGithub = (externalData?.githubUrl as string) ?? portfolioConfig.githubUrl;
  const displayLinkedin = (externalData?.linkedinUrl as string) ?? portfolioConfig.linkedinUrl;
  const displayShowContact =
    extVis && typeof extVis.showContact === 'boolean'
      ? extVis.showContact
      : portfolioConfig.showContact;
  const displayShowEducation =
    extVis && typeof extVis.showEducation === 'boolean'
      ? extVis.showEducation
      : portfolioConfig.showEducation;
  const displayEducationLine =
    (externalData?.education as string) ||
    `${profile.degree} · ${profile.branch} · ${profile.college} (${profile.graduationYear})`;
  const displayContactEmail = (externalData?.contactEmail as string) || profile.email;
  const displayAchievements =
    (externalData?.achievements as string[]) || portfolioConfig.achievements;
  const displayCertifications =
    (externalData?.certifications as string[]) || portfolioConfig.certifications;
  const displayProjects = externalData
    ? ((externalData.projects as {
        id: string;
        title: string;
        category: string;
        status: string;
        description: string;
        techStack: string[];
        liveUrl?: string;
        imageUrl?: string;
      }[]) ?? [])
    : projects;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Portfolio Controls */}
      {!externalData && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs">
            <Globe className="w-4 h-4 text-[#22D3EE]" />
            <span className="font-mono text-slate-600 dark:text-slate-300">
              /portfolio/{portfolioConfig.slug}
            </span>
            <span className="text-slate-400">·</span>
            <span className={portfolioConfig.isPublished ? 'text-[#22C55E]' : 'text-amber-500'}>
              {portfolioConfig.isPublished ? 'Public' : 'Private Draft'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#172238] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Link' : 'Copy Share Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => setEditing((e) => !e)}
              className="px-3.5 py-1.5 rounded-lg bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5] cursor-pointer"
            >
              {editing ? 'Close Settings' : 'Customize Visibility'}
            </button>
          </div>
        </div>
      )}

      {editing && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Portfolio Visibility, Links & Highlights
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="port-slug" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Custom Portfolio Slug
              </label>
              <input
                id="port-slug"
                value={draftSlug}
                onChange={(e) => setDraftSlug(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="port-head" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Headline
              </label>
              <input
                id="port-head"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label htmlFor="port-github" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                GitHub Profile URL
              </label>
              <input
                id="port-github"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label htmlFor="port-linkedin" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                LinkedIn Profile URL
              </label>
              <input
                id="port-linkedin"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="port-bio" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Introduction Bio
            </label>
            <textarea
              id="port-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="port-ach" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Achievements (one per line)
              </label>
              <textarea
                id="port-ach"
                rows={3}
                value={achievementsText}
                onChange={(e) => setAchievementsText(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
            <div>
              <label htmlFor="port-certs" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Certifications (one per line)
              </label>
              <textarea
                id="port-certs"
                rows={3}
                value={certificationsText}
                onChange={(e) => setCertificationsText(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
              <span>Publish Publicly</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={showContact} onChange={(e) => setShowContact(e.target.checked)} />
              <span>Show Contact Email</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={showEducation} onChange={(e) => setShowEducation(e.target.checked)} />
              <span>Show Education Details</span>
            </label>
          </div>
          <button
            type="button"
            onClick={handleSaveConfig}
            className="px-5 py-2 rounded-xl bg-[#7C5CFC] text-white text-sm font-medium hover:bg-[#6A48F5] cursor-pointer"
          >
            Save Portfolio
          </button>
        </div>
      )}

      {/* Public Portfolio Showcase */}
      <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-5">
            <img
              src={profile.avatarUrl || DEMO_IMAGES.avatarLead}
              alt={displayName}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              width={80}
              height={80}
              className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
            />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {displayName}
              </h1>
              <p className="text-sm text-[#7C5CFC] dark:text-[#22D3EE] mt-1">{displayHeadline}</p>
              {displayShowEducation && displayEducationLine && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {displayEducationLine}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {displayGithub && (
              <a
                href={displayGithub}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#22D3EE]"
              >
                <Github className="w-3.5 h-3.5" />
                <span>GitHub</span>
              </a>
            )}
            {displayLinkedin && (
              <a
                href={displayLinkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#22D3EE]"
              >
                <Linkedin className="w-3.5 h-3.5" />
                <span>LinkedIn</span>
              </a>
            )}
            {displayShowContact && displayContactEmail && (
              <a
                href={`mailto:${displayContactEmail}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#7C5CFC] text-white"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Contact</span>
              </a>
            )}
          </div>
        </div>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            About
          </h2>
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed max-w-3xl">
            {displayBio}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Core Skills
          </h2>
          <p className="text-sm text-slate-800 dark:text-slate-200 font-mono">
            {displaySkills.join(' · ')}
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Featured Projects
          </h2>
          <div className="grid md:grid-cols-2 gap-5">
            {displayProjects.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#172238] overflow-hidden"
              >
                <img
                  src={p.imageUrl || DEMO_IMAGES.projectFintech}
                  alt={p.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  width={400}
                  height={160}
                  className="w-full h-40 object-cover"
                />
                <div className="p-5 space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{p.category} · {p.status}</p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{p.description}</p>
                  <div className="pt-2 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-400">{(p.techStack ?? []).slice(0, 4).join(' · ')}</span>
                    {p.liveUrl && (
                      <a href={p.liveUrl} target="_blank" rel="noreferrer" className="text-[#22D3EE] inline-flex items-center gap-1 hover:underline">
                        <span>Demo</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Achievements
            </h2>
            <ul className="list-disc pl-4 space-y-1 text-sm text-slate-700 dark:text-slate-300">
              {displayAchievements.map((a) => <li key={a}>{a}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Certifications
            </h2>
            <ul className="list-disc pl-4 space-y-1 text-sm text-slate-700 dark:text-slate-300">
              {displayCertifications.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
        </div>
      </article>
    </div>
  );
}
