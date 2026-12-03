import { useState } from "react";
import { Download, ExternalLink, Globe, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { NAV_SECTIONS, PROFILE } from "../../constants/portfolioData";
import { GlassCard } from "../ui/GlassCard";
import { StageViewportSpacer } from "../ui/SectionStageCue";
import { GitHubIcon, LinkedInIcon } from "../ui/SocialIcons";

export function ContactSection({ isDayMode, onNavigate, onOpenResume }) {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errorMsg, setErrorMsg] = useState("");
  const [sentUrl, setSentUrl] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const nameTrim = form.name.trim();
    const emailTrim = form.email.trim();
    const msgTrim = form.message.trim();

    if (emailTrim && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setErrorMsg("Please enter a valid email address (or leave it blank).");
      return;
    }
    if (!msgTrim) {
      setErrorMsg("Please write your message before sending.");
      return;
    }

    setErrorMsg("");
    const messageLines = [
      "Hello Ashis! Message from your 3D Portfolio:",
      ...(nameTrim ? [`Name: ${nameTrim}`] : []),
      ...(emailTrim ? [`Email: ${emailTrim}`] : []),
      `Message: ${msgTrim}`,
    ];
    const whatsappUrl = `https://wa.me/${PROFILE.whatsappNumber}?text=${encodeURIComponent(
      messageLines.join("\n")
    )}`;

    const opened = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    if (!opened) {
      window.location.href = whatsappUrl;
    }

    setSentUrl(whatsappUrl);
    setTimeout(() => setSentUrl(""), 8000);
  };

  const underlineInput =
    "w-full border-b border-white/45 bg-transparent py-2.5 text-sm font-medium text-white outline-none transition placeholder:text-slate-200/90 focus:border-amber-300 [text-shadow:0_1px_3px_rgba(2,6,23,0.95)]";

  return (
    <section
      aria-label="Contact Me"
      className="pointer-events-none relative flex h-full w-full select-none flex-col justify-between overflow-y-auto px-4 pt-[74px] pb-16 sm:px-6 sm:pt-20 lg:overflow-visible lg:px-8 lg:pb-5"
    >
      <div className="mx-auto grid w-full max-w-[1560px] flex-1 grid-cols-1 items-start gap-3 sm:gap-5 lg:items-center lg:grid-cols-12 lg:gap-8">
        {/* LEFT: Open Stage for 3D Earth & Communication Portal Mini-World */}
        <div className="lg:col-span-5">
          <StageViewportSpacer isDayMode={isDayMode} label="Drag 3D Communication Portal 360°" />
        </div>

        {/* RIGHT: Zero-Fade Open Contact Links & Form */}
        <div
          data-lenis-prevent
          className="pointer-events-auto max-h-[calc(100dvh-235px)] overflow-y-auto overscroll-contain py-1 pr-1 select-text sm:py-3 lg:col-span-7 lg:max-h-none lg:overflow-visible lg:py-4 lg:pr-0 [text-shadow:0_1px_3px_rgba(2,6,23,0.96),0_3px_14px_rgba(15,23,42,0.85)]"
        >
          <div className="mb-3.5 sm:mb-6">
            <span
              className={`font-mono text-[10px] font-bold tracking-widest uppercase sm:text-[11px] ${
                isDayMode ? "text-amber-300" : "text-sky-400"
              }`}
            >
              08 // Connect With Me
            </span>
            <h2 className="font-display mt-0.5 text-2xl font-extrabold text-white sm:mt-1 sm:text-4xl">
              Let&apos;s Turn Your Ideas Into Reality.
            </h2>
            <p className="mt-1.5 text-xs font-medium text-slate-100 sm:mt-2 sm:text-base">
              &ldquo;Every Great Idea Starts With Imagination. Let&apos;s Build Something Extraordinary.&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:gap-8 md:grid-cols-12">
            {/* Direct Contact Channels */}
            <div className="space-y-3.5 md:col-span-5">
              <GlassCard isDayMode={isDayMode} className="space-y-3 border-l-2 border-white/50 pl-4">
                <a href={`mailto:${PROFILE.email}`} className="flex items-center gap-3 text-xs font-semibold text-white hover:text-amber-300 sm:text-sm">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-950/60 text-sky-300">
                    <Mail size={16} />
                  </span>
                  <span className="truncate">{PROFILE.email}</span>
                </a>

                <a href={PROFILE.phoneHref} className="flex items-center gap-3 text-xs font-semibold text-white hover:text-emerald-300 sm:text-sm">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-950/60 text-emerald-300">
                    <Phone size={16} />
                  </span>
                  <span>{PROFILE.phone}</span>
                </a>

                <a
                  href={PROFILE.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 text-xs font-semibold text-white hover:text-sky-300 sm:text-sm"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-950/60 text-sky-300">
                    <LinkedInIcon size={16} />
                  </span>
                  <span className="inline-flex items-center gap-1">
                    LinkedIn <ExternalLink size={12} className="opacity-75" />
                  </span>
                </a>

                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 text-xs font-semibold text-white hover:text-amber-300 sm:text-sm"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-950/60 text-purple-300">
                    <GitHubIcon size={16} />
                  </span>
                  <span className="inline-flex items-center gap-1">
                    GitHub <ExternalLink size={12} className="opacity-75" />
                  </span>
                </a>

                <a
                  href={PROFILE.portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 text-xs font-semibold text-white hover:text-cyan-300 sm:text-sm"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-950/60 text-cyan-300">
                    <Globe size={16} />
                  </span>
                  <span className="inline-flex items-center gap-1 truncate">
                    myprotfolioashis.netlify.app <ExternalLink size={12} className="shrink-0 opacity-75" />
                  </span>
                </a>
              </GlassCard>
            </div>

            {/* Underline Form */}
            <div className="md:col-span-7">
              <GlassCard isDayMode={isDayMode}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-white">Send Me a Message</h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    <MessageCircle size={12} /> WhatsApp · 9938776630
                  </span>
                </div>
                <form onSubmit={handleSubmit} className="mt-3 space-y-3.5" noValidate>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your Name"
                      className={underlineInput}
                    />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="Your Email (optional)"
                      className={underlineInput}
                    />
                  </div>

                  <textarea
                    rows={3}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Write your message to send on WhatsApp..."
                    className={underlineInput}
                  />

                  {errorMsg && (
                    <div className="text-xs font-semibold text-rose-300">{errorMsg}</div>
                  )}

                  {sentUrl && (
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-300">
                      <span>✓ Opening WhatsApp for +91 9938776630</span>
                      <a
                        href={sentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-white"
                      >
                        Click here if not opened
                      </a>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1 [text-shadow:none]">
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-110 sm:text-sm"
                    >
                      <Send size={14} /> Send via WhatsApp
                    </button>

                    <a
                      href={PROFILE.resumePdf}
                      download={PROFILE.resumeFileName}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:brightness-110 sm:text-sm"
                    >
                      <Download size={14} /> Download Resume
                    </a>
                  </div>
                </form>
              </GlassCard>
            </div>
          </div>
        </div>
      </div>

      {/* Hairline Footer */}
      <footer className="pointer-events-auto mx-auto mt-2 flex w-full max-w-[1560px] select-text flex-wrap items-center justify-between gap-2 border-t border-white/25 pt-2.5 pr-20 sm:mt-4 sm:gap-4 sm:pt-4 sm:pr-24 [text-shadow:0_1px_3px_rgba(2,6,23,0.95)]">
        <div className="flex items-center gap-3">
          <img
            src={PROFILE.photo}
            alt={PROFILE.name}
            className="h-9 w-9 rounded-full object-cover object-[center_18%]"
          />
          <span className="text-xs font-semibold text-slate-100">
            © 2026 {PROFILE.name} · 3D Interactive Portfolio
          </span>
        </div>

        <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-100">
          {NAV_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              onClick={() => onNavigate(sec.id)}
              className="cursor-pointer opacity-85 transition hover:text-amber-300 hover:opacity-100"
            >
              {sec.label}
            </button>
          ))}
          <button onClick={onOpenResume} className="cursor-pointer font-bold text-emerald-300">
            Resume PDF
          </button>
        </div>
      </footer>
    </section>
  );
}
