import { useState } from "react";
import {
  Award,
  Bot,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { PROFILE } from "../../constants/portfolioData";
import { GitHubIcon, LinkedInIcon } from "../ui/SocialIcons";
import { SvgIcon } from "../ui/SvgIcon";

/**
 * Non-Blocking Live Side HUD Chapter Card:
 * Floats cleanly at the right edge (zero full-screen dim/backdrop) so visitors always see
 * the 3D sports car, buildings, living world & 3D info monuments while driving or stopped.
 */
export function DestinationModal({
  destination,
  initialProjectIdx = 0,
  autoTourState,
  onManualInspect,
  onClose,
}) {
  const [projIdx, setProjIdx] = useState(initialProjectIdx);
  const [imgIdx, setImgIdx] = useState(0);
  const [failedImgUrls, setFailedImgUrls] = useState({});
  const [skillCat, setSkillCat] = useState("All");
  const [collapsed, setCollapsed] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [msgForm, setMsgForm] = useState({ name: "", email: "", message: "" });
  const [msgNotice, setMsgNotice] = useState("");

  if (!destination) return null;

  const projects = destination.projects || [];
  const activeProj = projects[Math.min(projIdx, Math.max(0, projects.length - 1))] || projects[0];
  const activeImgs = activeProj?.images?.length
    ? activeProj.images
    : activeProj?.artwork
      ? [activeProj.artwork]
      : [];
  const rawImg = activeImgs[imgIdx % Math.max(1, activeImgs.length)];
  const artworkFallback =
    activeProj?.artwork && !failedImgUrls[activeProj.artwork] ? activeProj.artwork : "";
  const displayImg = rawImg && !failedImgUrls[rawImg] ? rawImg : artworkFallback;

  const sendQuickMessage = (e) => {
    e.preventDefault();
    if (!msgForm.message.trim()) {
      setMsgNotice("Please write a short message first.");
      return;
    }
    const text = [
      "Hello Ashis! Reached your 3D Driving World Finale:",
      msgForm.name.trim() ? `Name: ${msgForm.name.trim()}` : "",
      msgForm.email.trim() ? `Email: ${msgForm.email.trim()}` : "",
      `Message: ${msgForm.message.trim()}`,
    ]
      .filter(Boolean)
      .join("\n");
    const wa = `https://wa.me/${destination.contact?.whatsappNumber || PROFILE.whatsappNumber}?text=${encodeURIComponent(text)}`;
    window.open(wa, "_blank", "noopener,noreferrer");
    setMsgNotice("Opening WhatsApp compose cleanly!");
  };

  return (
    <aside
      aria-label={destination.chapterTitle}
      className="pointer-events-auto fixed top-[108px] right-2.5 z-30 flex w-[min(365px,calc(100vw-20px))] flex-col overflow-hidden rounded-2xl border border-sky-400/45 bg-[#040b1c]/94 text-white shadow-2xl backdrop-blur-xl sm:top-[114px] sm:right-4 xl:top-[76px]"
    >
      {/* Compact Header Strip */}
      <div className="flex items-start justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
        <div className="min-w-0">
          <span
            className="inline-block rounded-full px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase"
            style={{
              backgroundColor: `${destination.accent}26`,
              color: destination.accent,
            }}
          >
            {destination.chapterTitle}
          </span>
          <h2 className="font-display mt-1 truncate text-sm font-extrabold text-white sm:text-base">
            {destination.title}
          </h2>
          <p className="truncate text-[11px] font-medium text-sky-300/90">
            {destination.subtitle}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand Info Panel" : "Collapse Info Panel"}
            className="cursor-pointer rounded-full bg-white/10 p-1.5 text-slate-200 transition hover:bg-white/20"
          >
            {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
          <button
            onClick={onClose}
            aria-label="Hide Destination Panel"
            className="cursor-pointer rounded-full bg-white/10 p-1.5 text-slate-200 transition hover:bg-white/20"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Scrollable Live Details — touching/clicking pauses Auto-Tour timer so you can inspect manually */}
      {!collapsed && (
        <div
          onPointerDown={() => onManualInspect?.()}
          className="max-h-[32dvh] space-y-3 overflow-y-auto px-3.5 py-3 text-xs sm:max-h-[54dvh]"
        >
          {/* 01 ABOUT ME */}
          {destination.id === "about" && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <img
                  src={PROFILE.photo}
                  alt={PROFILE.name}
                  className="h-14 w-14 shrink-0 rounded-xl border border-sky-400/50 object-cover"
                />
                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-sky-300">
                    <User size={11} /> PROFESSIONAL SUMMARY
                  </div>
                  <p className="text-[11px] text-slate-300">{PROFILE.location}</p>
                </div>
              </div>
              <p className="leading-relaxed text-slate-200">{destination.summary}</p>
              <div className="flex flex-wrap gap-1.5">
                {destination.highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 02 EDUCATION */}
          {destination.id === "education" && destination.education && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-amber-400/25 bg-slate-900/75 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-amber-300">
                    <GraduationCap size={14} /> {destination.education.displayDuration}
                  </span>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-amber-200">
                    {destination.education.displayCgpa}
                  </span>
                </div>
                <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-slate-300">
                  <MapPin size={13} className="mt-0.5 shrink-0 text-amber-300" />
                  <span>{destination.education.displayInstitution}</span>
                </p>
              </div>
              <div className="space-y-1.5">
                {destination.education.highlights.map((item) => (
                  <div key={item} className="flex items-center gap-2 text-[11px] text-slate-200">
                    <CheckCircle2 size={13} className="shrink-0 text-amber-300" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 03 INTERNSHIP EXPERIENCE */}
          {destination.id === "internships" && (
            <div className="space-y-2.5">
              {destination.internships.map((exp, idx) => (
                <div key={exp.id} className="rounded-xl border border-white/10 bg-slate-900/75 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold" style={{ color: exp.color }}>
                      Bldg 0{idx + 1} · {exp.company}
                    </span>
                    {exp.duration && (
                      <span className="font-mono text-[9px] text-slate-300">{exp.duration}</span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-sky-300">
                    {exp.location} · {exp.position}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-slate-300">
                    {exp.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-1.5">
                        <Briefcase size={10} className="mt-0.5 shrink-0 text-purple-300" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* 04 TECHNICAL SKILLS */}
          {destination.id === "skills" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1">
                {["All", ...destination.categories.map((c) => c.id)].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSkillCat(cat)}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                      skillCat === cat ? "bg-cyan-500 text-slate-950" : "bg-white/10 text-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {destination.skills
                  .filter((s) => skillCat === "All" || s.group === skillCat)
                  .map((s) => (
                    <div
                      key={s.name}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/75 p-2"
                    >
                      <SvgIcon svg={s.svg} size={18} />
                      <div className="min-w-0">
                        <div className="truncate font-bold text-white">{s.name}</div>
                        <div className="truncate text-[9px] text-cyan-300">{s.group}</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 05 PROJECT SHOWCASE */}
          {destination.id === "projects" && activeProj && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1">
                {projects.map((p, idx) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setProjIdx(idx);
                      setImgIdx(0);
                    }}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      idx === projIdx ? "bg-emerald-500 text-slate-950" : "bg-white/10 text-slate-200"
                    }`}
                  >
                    0{idx + 1}
                  </button>
                ))}
              </div>

              <div className="relative overflow-hidden rounded-xl border border-white/15 bg-slate-950">
                {displayImg ? (
                  <img
                    src={displayImg}
                    alt={activeProj.title}
                    onError={() =>
                      setFailedImgUrls((prev) =>
                        prev[displayImg] ? prev : { ...prev, [displayImg]: true }
                      )
                    }
                    className="h-32 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-32 w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 px-4 text-center">
                    <Sparkles size={18} className="mb-1 text-emerald-400" />
                    <p className="font-display text-xs font-bold text-slate-200">{activeProj.title}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">Preview Unavailable</p>
                  </div>
                )}
                {activeImgs.length > 1 && (
                  <div className="absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
                    <button
                      onClick={() => setImgIdx((v) => (v - 1 + activeImgs.length) % activeImgs.length)}
                      aria-label="Previous Screenshot"
                      className="cursor-pointer rounded-full bg-slate-950/75 p-1 text-white"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      onClick={() => setImgIdx((v) => (v + 1) % activeImgs.length)}
                      aria-label="Next Screenshot"
                      className="cursor-pointer rounded-full bg-slate-950/75 p-1 text-white"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-display text-sm font-extrabold text-white">{activeProj.title}</h3>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                  {activeProj.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-1">
                {activeProj.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300"
                  >
                    <Code2 size={10} /> {tech}
                  </span>
                ))}
              </div>

              <ul className="space-y-1 text-[11px] text-slate-200">
                {activeProj.features?.slice(0, 5).map((f) => (
                  <li key={f} className="flex items-start gap-1.5">
                    <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-emerald-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {(activeProj.liveDemo || activeProj.githubFrontend || activeProj.githubBackend) && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeProj.liveDemo && (
                    <a
                      href={activeProj.liveDemo}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-bold text-slate-950"
                    >
                      <ExternalLink size={12} /> Live Demo
                    </a>
                  )}
                  {activeProj.githubFrontend && (
                    <a
                      href={activeProj.githubFrontend}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold text-white"
                    >
                      <GitHubIcon size={12} /> Frontend
                    </a>
                  )}
                  {activeProj.githubBackend && (
                    <a
                      href={activeProj.githubBackend}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold text-white"
                    >
                      <GitHubIcon size={12} /> Backend
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 06 CERTIFICATIONS */}
          {destination.id === "certifications" && (
            <div className="space-y-2">
              {destination.certifications.map((cert) => (
                <div
                  key={cert.title}
                  className="flex items-start gap-2.5 rounded-xl border border-indigo-400/25 bg-slate-900/80 p-2.5"
                >
                  <span className="text-lg">{cert.icon || <Award size={16} />}</span>
                  <div>
                    <div className="font-mono text-[9px] font-bold uppercase" style={{ color: cert.color }}>
                      {cert.category}
                    </div>
                    <h4 className="font-display font-bold text-white">{cert.title}</h4>
                    <p className="text-[11px] text-slate-300">{cert.issuer}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 07 CONTACT ME */}
          {destination.id === "contact" && destination.contact && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/40 p-2.5 text-center">
                <Sparkles size={14} className="mx-auto text-emerald-300" />
                <p className="mt-1 font-bold text-white">&ldquo;{destination.outroQuote}&rdquo;</p>
                <p className="text-[11px] text-emerald-300">{destination.outroThanks}</p>
              </div>
              <div className="space-y-1.5 rounded-xl border border-white/10 bg-slate-900/75 p-2.5 text-[11px]">
                <a href={`mailto:${destination.contact.email}`} className="flex items-center gap-1.5 hover:text-sky-300">
                  <Mail size={13} className="text-emerald-300" /> {destination.contact.email}
                </a>
                <a href={destination.contact.phoneHref} className="flex items-center gap-1.5 hover:text-sky-300">
                  <Phone size={13} className="text-emerald-300" /> {destination.contact.phone}
                </a>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setContactOpen((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-slate-950"
                >
                  <Send size={12} /> Message
                </button>
                <a
                  href={destination.contact.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <LinkedInIcon size={12} /> LinkedIn
                </a>
                <a
                  href={destination.contact.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <GitHubIcon size={12} /> GitHub
                </a>
              </div>
              {contactOpen && (
                <form onSubmit={sendQuickMessage} className="space-y-2 pt-1">
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={msgForm.name}
                    onChange={(e) => setMsgForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
                  />
                  <textarea
                    rows={2}
                    placeholder="Write your message..."
                    value={msgForm.message}
                    onChange={(e) => setMsgForm((f) => ({ ...f, message: e.target.value }))}
                    className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-emerald-300">{msgNotice}</span>
                    <button
                      type="submit"
                      className="cursor-pointer rounded-full bg-emerald-500 px-3.5 py-1 text-[11px] font-extrabold text-slate-950"
                    >
                      Send
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* Persistent Footer: Shows Auto-Tour Controls OR Key Status */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-slate-950/92 px-3.5 py-2 text-[11px]">
        {autoTourState?.active ? (
          <>
            <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <Bot size={13} className={autoTourState.pausedByUser ? "" : "animate-pulse"} />
              {autoTourState.pausedByUser ? (
                <span>Paused to browse</span>
              ) : (
                <span>
                  Next in <strong className="font-mono text-white">{autoTourState.secondsLeft}s</strong>
                </span>
              )}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={autoTourState.onStopAuto}
                className="cursor-pointer rounded-full bg-white/10 px-2.5 py-1 font-bold text-white hover:bg-white/20"
              >
                Take Wheel
              </button>
              <button
                onClick={autoTourState.onNextNow}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 font-extrabold text-slate-950"
              >
                <span>
                  {autoTourState.currentStep >= autoTourState.totalSteps
                    ? "Drive Home 🏠"
                    : "Next Part"}
                </span>
                <ChevronRight size={12} />
              </button>
            </div>
          </>
        ) : (
          <span className="font-mono text-[10px] font-semibold text-emerald-300">
            🔑 Key Collected · Chapter {destination.number}/07
          </span>
        )}
      </div>
    </aside>
  );
}
