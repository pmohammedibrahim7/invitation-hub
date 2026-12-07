import { mapEmbed } from "./eventData";
import { eventRun } from "./eventData";
import { directions } from "./eventData";
import { usePalaceParallax } from "./usePalaceParallax";
import { SectionHeading } from "./SectionHeading";
import { useEffect, useRef, useState } from "react";
import { Flame, Mail, MailOpen, MoonStar, MapPin, CalendarDays, ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";
import { ScratchCountdown } from "./ScratchCountdown";
import { FallingPetals } from "./FallingPetals";
import { FloatingMusic } from "./FloatingMusic";
import { ScrollNavigator } from "./ScrollNavigator";
import { TheCouple } from "./TheCouple";
import { JazakAllahuFooter } from "./JazakAllahuFooter";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/playfair-display";
import "@fontsource/tenor-sans";
import "@fontsource/amiri/arabic-400.css";
import "./style.css";

const colors = {
  midnight: { primary: "#0d1b2a", gold: "#d8ba78", paper: "#f8f5ee" },
  indigo: { primary: "#162536", gold: "#cfae6a", paper: "#f4f1e8" },
  emerald: { primary: "#173f36", gold: "#bdad7d", paper: "#f0eee2" },
  marigold: { primary: "#623520", gold: "#c9a35d", paper: "#f5ecda" },
  wine: { primary: "#522331", gold: "#c6a265", paper: "#f7ece4" },
  rose: { primary: "#784b4a", gold: "#bea080", paper: "#f8eee6" },
  ivory: { primary: "#6e6047", gold: "#b19a68", paper: "#fff9e9" }
};

export default function Palace({ data, faith }) {
  const image = "/images/templates/palace-muslim-v1/palace.jpg";
  // Default Noor Bagh theme is Royal Midnight Starry Night & Celestial Gold
  const [theme, setTheme] = useState(data.themeColor || "midnight");
  const palette = colors[theme] ?? colors.midnight;
  const [lit, setLit] = useState(Boolean(data.embedded));
  const [entered, setEntered] = useState(Boolean(data.embedded));
  const root = useRef(null), dialog = useRef(null), hero = useRef(null);
  const sections = data.sections ?? [];
  const has = (type) => sections.some((s) => s.type === type);
  const events = sections.filter((s) => ["event", "nikah", "walima", "reception"].includes(s.type));

  usePalaceParallax(hero, entered && !data.embedded && has("hero"));

  // Smooth multi-layer scroll parallax listener
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollY = window.scrollY || document.documentElement.scrollTop;
          document.documentElement.style.setProperty('--pl-scroll-y', `${scrollY * 0.35}px`);
          document.documentElement.style.setProperty('--pl-mahal-offset', `${(scrollY % 1000) * 0.12 - 35}px`);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const finish = () => {
    dialog.current?.close();
    setEntered(true);
    (hero.current ?? root.current)?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (entered) {
      dialog.current?.close();
      return;
    }
    dialog.current?.showModal();
    dialog.current?.querySelector("h2")?.focus();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, [entered]);

  useEffect(() => {
    if (!lit || entered) return;
    const timer = setTimeout(finish, matchMedia("(prefers-reduced-motion: reduce)").matches ? 80 : 2200);
    return () => clearTimeout(timer);
  }, [lit, entered]);

  // Calendar sync link with NO timezone
  const calendar = (p, label) => {
    const day = String(p.date ?? "");
    const end = new Date(day + "T12:00:00Z");
    if (!Number.isFinite(end.getTime())) return "#";
    end.setUTCDate(end.getUTCDate() + 1);
    return "https://calendar.google.com/calendar/render?" + new URLSearchParams({
      action: "TEMPLATE",
      text: `${label}: ${data.groom} & ${data.bride}`,
      dates: day.replaceAll("-", "") + "/" + end.toISOString().slice(0,10).replaceAll("-", ""),
      details: `${p.time ?? ""}`,
      location: [p.venue, p.address].filter(Boolean).join(", ")
    }).toString();
  };

  return (
    <div
      className={`palace-v2 pl-${faith}`}
      ref={root}
      tabIndex={-1}
      style={{
        "--pl-primary": palette.primary,
        "--pl-gold": palette.gold,
        "--pl-paper": palette.paper,
        "--pl-image": `url("${image}")`
      }}
    >
      {/* Whole-page falling white lotus, star jasmine, gold leaf & celestial stars */}
      {!data.embedded && <FallingPetals theme={theme} />}

      {/* Floating Section Navigator */}
      {!data.embedded && <ScrollNavigator sections={sections} />}

      {/* Floating Music Player with animated equalizer & nasheed */}
      {!data.embedded && data.musicUrl && <FloatingMusic src={data.musicUrl} isPlayingRequested={entered} />}

      {(data.demo || data.preview) && (
        <aside className="pl-palette" aria-label="Preview color theme">
          <span>Palace colors</span>
          {Object.entries(colors).map(([name, c]) => (
            <button
              key={name}
              type="button"
              title={name}
              aria-label={`${name} color theme`}
              aria-pressed={theme === name}
              style={{ background: c.primary }}
              onClick={() => setTheme(name)}
            />
          ))}
          <small>{data.preview ? "Save your chosen color in Edit invitation → Invitation color theme." : "Try a palace color and share your choice when you inquire."}</small>
        </aside>
      )}

      {/* Entrance Gate Dialog (PRESERVED EXACTLY AS USER REQUESTED: "except that intro") */}
      <dialog
        ref={dialog}
        className={`pl-gate ${lit ? "pl-lit" : ""}`}
        aria-labelledby="pl-entry-title"
        onCancel={(e) => {
          e.preventDefault();
          finish();
        }}
      >
        <div className="pl-gate-scene">
          <img src={image} alt="" />
          <div className="pl-scene-tint" />
          <div className="pl-entry-heading">
            <h2 id="pl-entry-title" tabIndex={-1}>
              {faith === "hindu" ? "Let a little light\nwelcome a lifetime." : "An invitation,\nbeneath the moon."}
            </h2>
            <p className="pl-entry-names">{data.groom} &amp; {data.bride}</p>
          </div>
          {faith === "hindu" ? (
            <button className="pl-candle" disabled={lit} onClick={() => setLit(true)} aria-label="Click to light the candle">
              <span className="pl-candle-glow" />
              <span className="pl-flame" />
              <span className="pl-wick" />
              <span className="pl-wax" />
              <span className="pl-holder" />
              <span className="pl-stem" />
              <span className="pl-foot" />
            </button>
          ) : (
            <>
              <div className="pl-moonwash" aria-hidden="true" />
              <button className="pl-moon-envelope" disabled={lit} onClick={() => setLit(true)} aria-label="Open invitation">
                <span className="pl-rising-moon" aria-hidden="true"><MoonStar size={48} /></span>
                <span className="pl-envelope-icon" aria-hidden="true">{lit ? <MailOpen size={76} /> : <Mail size={76} />}</span>
                <span className="pl-envelope-caption">Open invitation</span>
              </button>
            </>
          )}
          <p className="pl-entry-hint" role="status">
            {faith === "hindu"
              ? lit ? "The palace is coming to life…" : "Click to light the candle"
              : lit ? "Moonlight welcomes you to the palace…" : "Click the envelope to open your invitation"}
          </p>
          <button className="pl-skip" onClick={finish}>Skip intro</button>
        </div>
      </dialog>

      {/* Top Navigation with Monogram K.K */}
      <nav className="pl-nav" aria-label="Invitation navigation">
        <span className="pl-nav-monogram">{[data.groom[0], data.bride[0]].join(' · ')}</span>
        <div>
          
          <a href="#couple">The Couple</a>
          {events.length > 0 && <a href="#celebrations">Celebrations</a>}
          <button onClick={() => {
            setLit(false);
            setEntered(false);
          }}>
            {faith === "hindu" ? <Flame size={14} /> : <MailOpen size={14} />} {faith === "hindu" ? "Light the palace" : "View envelope"}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main>
        {/* 1. Hero Section with Smooth Parallax Depth */}
        {sections.filter((s) => s.type === "hero").map((section) => {
          const p = section.payload;
          return (
            <section ref={hero} tabIndex={-1} key={section.id} id="welcome" className="pl-hero pl-parallax-hero" aria-label="Palace wedding invitation">
              <img src={image} alt={faith === "hindu" ? "A candlelit Rajput palace courtyard" : "A moonlit Mughal palace courtyard"} className="pl-parallax-bg" />
              <div className="pl-scene-tint" />
              <div className="pl-hero-copy">
                <span className="pl-eyebrow">{String(p.intro || (faith === "hindu" ? "A royal wedding celebration" : "The Nikah celebration of"))}</span>
                <h1>{data.groom}<i>&amp;</i>{data.bride}</h1>
                <p>{data.weddingDate}</p>
                <small>{data.venue}</small>
                {p.invocation && <p className="pl-invocation">{String(p.invocation)}</p>}
                {(has("countdown") || events.length > 0) && (
                  <a href="#celebrations">Enter our celebration <ChevronDown size={14} /></a>
                )}
              </div>
              <span className="pl-hero-caption">{faith === "hindu" ? "Carved in stone. Written in love." : "Beneath the moon. Blessed with love."}</span>
            </section>
          );
        })}


        {/* 3. The Bride & Groom Section (#couple - Symmetrical Parentage & Crystal Clear Dua) */}
        <TheCouple data={data} />

        {/* 4. Other Sections: Countdown, Royal Pavilion Events, Prayers, Blessings */}
        {sections.filter((s) => !["hero", "closing"].includes(s.type)).map((section) => {
          const p = section.payload;

          {/* Countdown Section with subtle Mahal Parallax & High Visibility Text */ }
          if (section.type === "countdown") {
            return (
              <section key={section.id} className="pl-section pl-countdown pl-mahal-parallax-section" id="countdown">
                <div className="pl-mahal-parallax-bg" aria-hidden="true" />
                <div className="pl-mahal-overlay" aria-hidden="true" />
                <div className="pl-section-content-wrap">
                  <span className="pl-eyebrow">A little secret, wrapped in gold</span>
                  <h2>{faith === "hindu" ? "A golden moment awaits." : "Until our blessed beginning."}</h2>
                  <p className="pl-subtitle">Brush away the gold leaf to discover the countdown.</p>
                  <ScratchCountdown date={data.countdownAt} foil={palette.gold} label={data.weddingDate} />
                </div>
              </section>
            );
          }

          {/* Distinct Royal Mughal Pavilion Events Grid (NO TIMEZONE, GRAND ARCHED DESIGN) */ }
          if (["event", "nikah", "walima", "reception"].includes(section.type)) {
            const events2 = eventRun(sections, section.id, data.authoringVersion === 2);
            if (!events2.length) return null;
            return (
              <section key={section.id} id="celebrations" className="pl-pavilion-events-section" aria-label="Wedding Celebrations">
                <div className="pl-pavilion-header">
                  <span className="pl-pavilion-kicker">WITH GRATITUDE &amp; BLESSINGS</span>
                  <h2 className="pl-pavilion-title">The Sacred Celebrations</h2>
                  <p className="pl-pavilion-bismillah" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
                  <p className="pl-pavilion-subtitle">
                    We cordially invite you and your family to grace the joyous occasions of our Nikah and Valima.
                  </p>
                </div>

                <div className="pl-pavilion-grid">
                  {events2.map((event, i) => {
                    const e = event.payload;
                    const place = [e.venue, e.address].filter(Boolean).join(", ");
                    const isNikah = event.type === 'nikah' || (e.title && e.title.toLowerCase().includes('nikah'));
                    const eventTitle = e.title || event.label;
                    const eventSubtitle = isNikah ? 'The Sacred Union & Nikah Ceremony' : 'The Joyful Feast & Celebration';
                    const calUrl = calendar(e, eventTitle);
                    const mapDirectionUrl = e.map_url || (place ? 'https://maps.google.com/?q=' + encodeURIComponent(place) : '#');
                    // Completely removed timezone string
                    const timeDisplay = String(e.time || '').replace(/IST|Asia\/Kolkata|·\s*Asia\/Kolkata/gi, '').trim();

                    return (
                      <article className="pl-pavilion-card" key={event.id}>
                        <div className="pl-pavilion-arch-top">
                          <div className="pl-pavilion-badge-icon">
                            {isNikah ? <MoonStar size={26} /> : <Sparkles size={26} />}
                          </div>
                          <span className="pl-pavilion-type-tag">
                            {isNikah ? 'Sacred Nikah Ceremony' : 'Valima Feast'}
                          </span>
                          {event.show_name !== false && <h3 className="pl-pavilion-event-name">{eventTitle}</h3>}
                          <p className="pl-pavilion-event-subtitle">{eventSubtitle}</p>
                        </div>

                        <div className="pl-pavilion-body">
                          <div className="pl-pavilion-datetime-row">
                            <p className="pl-pavilion-date">{e.date || data.weddingDate}</p>
                            <p className="pl-pavilion-hijri">{data.hijriDate}</p>
                            {timeDisplay && (
                              <div className="pl-pavilion-time-pill">
                                <CalendarDays size={14} />
                                <span>{timeDisplay}</span>
                              </div>
                            )}
                          </div>

                          <div className="pl-pavilion-venue-box">
                            <MapPin size={22} className="pl-pavilion-venue-icon" />
                            <div className="pl-pavilion-venue-details">
                              <strong>{String(e.venue ?? '')}</strong>
                              <p>{String(e.address ?? '')}</p>
                            </div>
                          </div>

                          <div className="pl-pavilion-actions">
                            {data.features?.google_maps && place && <a
                              href={mapDirectionUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="pl-pavilion-btn pl-pavilion-btn-directions"
                            >
                              Directions <ArrowUpRight size={13} />
                            </a>}
                            <a
                              href={calUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="pl-pavilion-btn pl-pavilion-btn-calendar"
                            >
                              Add to Calendar <CalendarDays size={13} />
                            </a>
                          </div>

                          {data.features?.google_maps && place && (
                            <iframe
                              className="pl-pavilion-map-frame"
                              title={eventTitle + " location map"}
                              src={mapEmbed(e, place)}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          }

          {/* Sacred Prayers / Du'a with Subtle Mahal Parallax */ }
          if (["bismillah", "dua_1", "dua_2"].includes(section.type)) {
            return (
              <section key={section.id} className="pl-section pl-prayer pl-mahal-parallax-section">
                <div className="pl-mahal-parallax-bg" aria-hidden="true" />
                <div className="pl-mahal-overlay" aria-hidden="true" />
                <div className="pl-section-content-wrap">
                  <span className="pl-ornament" aria-hidden="true">✧</span>
                  <SectionHeading section={section} />
                  {p.arabic && <p lang="ar" dir="rtl" className="pl-arabic">{String(p.arabic)}</p>}
                  {p.meaning && <p className="pl-prayer-meaning">{String(p.meaning)}</p>}
                </div>
              </section>
            );
          }

          {/* Families Section with Subtle Mahal Parallax */}
          if (section.type === "blessings") {
            const bride = String(p.bride_family || data.brideParents || "");
            const groom = String(p.groom_family || data.groomParents || "");
            return (bride || groom) && (
              <section key={section.id} className="pl-section pl-families-royal pl-mahal-parallax-section" id="families">
                <div className="pl-mahal-parallax-bg" aria-hidden="true" />
                <div className="pl-mahal-overlay" aria-hidden="true" />
                <div className="pl-families-container">
                  <header className="pl-families-header">
                    <span className="pl-eyebrow">WITH LOVE AND BLESSINGS</span>
                    <h2 className="pl-families-title">{String(p.title || "The Families Behind Our Forever")}</h2>
                    <div className="av-gold-line" style={{ maxWidth: 160, margin: '14px auto' }} />
                  </header>
                  <div className="pl-families-cards-grid">
                    {groom && (
                      <article className="pl-family-card pl-family-groom">
                        <span className="pl-family-tag">THE GROOM’S FAMILY</span>
                        <h3 className="pl-family-name">{groom}</h3>
                      </article>
                    )}
                    {bride && (
                      <article className="pl-family-card pl-family-bride">
                        <span className="pl-family-tag">THE BRIDE’S FAMILY</span>
                        <h3 className="pl-family-name">{bride}</h3>
                      </article>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "invitation_message") {
            return (
              <section key={section.id} className="pl-section pl-intro">
                <p>{String(p.message || "")}</p>
              </section>
            );
          }

          return (
            <section key={section.id} className="pl-section pl-intro">
              <SectionHeading section={section} className="pl-eyebrow" />
              {["invocation", "intro", "content", "message", "verse", "reference"].map(
                (k) => p[k] && <p key={k} style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{String(p[k])}</p>
              )}
              {Array.isArray(p.names) && p.names.map((name, i) => <p key={i}>{name}</p>)}
            </section>
          );
        })}

        {/* 5. JazakAllahu Khairan Footer Section with K.K Initial Monogram & Mahal Parallax */}
        <JazakAllahuFooter data={data} monogram={[data.groom[0], data.bride[0]].join(' · ')} />
      </main>
    </div>
  );
}

import "./invitation.css";
