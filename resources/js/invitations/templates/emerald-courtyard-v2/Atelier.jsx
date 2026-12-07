// @ts-nocheck
import React, { useState, useEffect, useRef } from 'react';
import { SectionHeading } from './SectionHeading';
import { FallingPetals } from './FallingPetals';
import { FloatingMusic } from './FloatingMusic';
import { ScrollNavigator } from './ScrollNavigator';
import { TheCouple } from './TheCouple';
import { JazakAllahuFooter } from './JazakAllahuFooter';
import {
  Mail,
  ArrowDown,
  CalendarDays,
  MapPin,
  ArrowUpRight,
  Share2,
} from 'lucide-react';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/amiri/arabic-400.css';
import '@fontsource/amiri/latin-400.css';
import './base.css';
import './envelopes.css';
import './theme.css';
import './invitation.css';

function FlowerSvg({ rose = false }) {
  return rose ? (
    <g fill="none" stroke="#c18c87" strokeWidth="1.6">
      <path d="M-18 0C-27-32 13-39 23-12C43 6 15 35-5 25C-33 26-38-6-18-14C1-35 32-5 12 13C-10 31-29 2-10-10C10-22 24 8 4 12C-11 15-13-5 0-5C9-7 10 6 2 5" />
      <path d="M-18 0C-11-20 22-12 23-12M-5 25C-18 8 0 5 4 12" />
    </g>
  ) : (
    <g>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse
          key={r}
          cx="0"
          cy="-9"
          rx="7"
          ry="11"
          transform={`rotate(${r})`}
          fill="#f5dedc"
          stroke="#bfa5a1"
          strokeWidth=".7"
        />
      ))}
      <circle r="3" fill="#b49c6d" />
    </g>
  );
}

function BotanicalSvg({ design, className }) {
  if (design === 'emerald') {
    return (
      <svg
        viewBox="0 0 260 420"
        className={`av-botanical ${className}`}
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M40 420V170Q40 80 130 26Q220 80 220 170V420"
          stroke="#bc9d62"
          strokeWidth="2"
        />
        <path
          d="M62 420V175Q62 105 130 53Q198 105 198 175V420"
          stroke="#bc9d62"
          opacity=".5"
        />
        <path
          d="M130 0V126M124 125H136L157 159V211L130 232L103 211V159Z"
          stroke="#bc9d62"
        />
        <path
          d="M111 164H149V205L130 220L111 205Z"
          fill="#d9b66d"
          fillOpacity=".24"
        />
        <path
          d="M130 166V215M114 183H146M104 158H156M104 212H156"
          stroke="#bc9d62"
        />
        <path d="M130 12L144 27L130 42L116 27Z" fill="#bc9d62" />
        <path
          d="M5 406Q95 335 75 245M58 345Q19 327 20 295Q64 298 58 345M67 315Q104 298 112 263Q72 270 67 315"
          stroke="#819778"
          fill="#819778"
          fillOpacity=".3"
        />
      </svg>
    );
  }

  if (design === 'midnight') {
    return (
      <svg
        viewBox="0 0 260 420"
        className={`av-botanical ${className}`}
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M192 53A80 80 0 1 0 213 173A69 69 0 0 1 192 53Z"
          fill="#bca577"
          fillOpacity=".18"
          stroke="#c1ac7a"
        />
        <circle
          cx="135"
          cy="120"
          r="109"
          stroke="#bca577"
          strokeDasharray="1 11"
          opacity=".6"
        />
        {[
          [60, 50],
          [220, 15],
          [210, 250],
          [67, 310],
          [130, 370],
          [25, 204],
        ].map(([n, i], l) => (
          <g key={l} transform={`translate(${n} ${i})`} stroke="#d5bd86">
            <path d="M-7 0H7M0-7V7" />
            <circle r="2" fill="#d5bd86" />
          </g>
        ))}
        <path
          d="M60 50L25 204L67 310L130 370L210 250"
          stroke="#bca577"
          opacity=".2"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 260 420"
      className={`av-botanical ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M25 425Q140 320 90 211Q40 105 173 18M90 245Q175 210 210 123M78 191Q20 129 30 63"
        stroke={design === 'burgundy' ? '#9d8b65' : '#aba89d'}
        strokeWidth="1.5"
      />
      {[
        [49, 381, -30],
        [87, 316, 40],
        [97, 247, -30],
        [90, 201, 35],
        [104, 119, -40],
        [136, 74, 25],
        [181, 172, 10],
      ].map(([n, i, l], h) => (
        <g key={h} transform={`translate(${n} ${i}) rotate(${l})`}>
          <path
            d="M0 0Q-37-15-13-53Q18-35 0 0Z"
            fill={design === 'burgundy' ? '#6f7953' : '#aeb9a9'}
            opacity=".7"
          />
          <path d="M0 0L-11-46" stroke="#d4c6aa" strokeWidth=".7" />
        </g>
      ))}
      {[
        [83, 226],
        [169, 41],
        [208, 123],
        [29, 69],
        [87, 315],
      ].map(([n, i], l) => (
        <g
          key={l}
          transform={`translate(${n} ${i}) scale(${l % 2 ? 0.85 : 1.1})`}
        >
          <FlowerSvg rose={design === 'burgundy'} />
        </g>
      ))}
    </svg>
  );
}

function EnvelopeScene({ design, data, monogram }) {
  const paper = (
    <span className="ax-paper">
      <span className="ax-paper-border" />
      <span className="av-kicker">The wedding of</span>
      <span className="ax-names">
        {data.groom}
        <i>&</i>
        {data.bride}
      </span>
      <span className="ax-card-date">{data.weddingDate}</span>
    </span>
  );

  if (design === 'burgundy') {
    return (
      <span className="av-envelope-scene ax-velvet">
        <span className="ax-back" />
        {paper}
        <span className="ax-pocket" />
        <span className="ax-pointed-flap" />
        <span className="ax-clasp">
          <span>{monogram}</span>
        </span>
        <span className="ax-gold-chain" />
      </span>
    );
  }

  if (design === 'pearl') {
    return (
      <span className="av-envelope-scene ax-pearl">
        <span className="ax-translucent-back" />
        <span className="ax-book">
          {paper}
          <span className="ax-book-leaf">
            <span>Our next chapter</span>
            <i>{monogram}</i>
          </span>
        </span>
        <span className="ax-fold-left" />
        <span className="ax-fold-right" />
        <span className="ax-ribbon-band" />
        <span className="ax-bow">
          <span />
          <span />
          <i />
          <b />
        </span>
      </span>
    );
  }

  if (design === 'emerald') {
    return (
      <span className="av-envelope-scene ax-courtyard">
        <span className="ax-arch-back" />
        <span className="ax-scroll">
          <span className="ax-scroll-rod ax-top-rod" />
          {paper}
          <span className="ax-scroll-rod ax-bottom-rod" />
        </span>
        <span className="ax-door ax-door-left">
          <span className="ax-door-pattern" />
          <i />
        </span>
        <span className="ax-door ax-door-right">
          <span className="ax-door-pattern" />
          <i />
        </span>
        <span className="ax-arch-crest">{monogram}</span>
      </span>
    );
  }

  return (
    <span className="av-envelope-scene ax-midnight">
      <span className="ax-night-back" />
      {paper}
      <span className="ax-night-pocket" />
      <span className="ax-round-flap" />
      <span className="ax-moon-seal">
        <span>☾</span>
        <i>{monogram}</i>
      </span>
      <span className="ax-orbit" />
    </span>
  );
}

const getPayload = (data, type, field) => {
  const item = data.sections?.find((s) => s.type === type);
  return typeof item?.payload?.[field] === 'string' ? item.payload[field] : '';
};

function CountdownClock({ date }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const diff = Date.parse(date ?? '') - now;
  if (!Number.isFinite(diff)) return null;
  if (diff <= 0) {
    return <p className="av-arrived">Our celebration has begun.</p>;
  }

  const totalSecs = Math.floor(diff / 1000);
  const days = Math.floor(totalSecs / 86400);
  const hours = Math.floor(totalSecs / 3600) % 24;
  const minutes = Math.floor(totalSecs / 60) % 60;
  const seconds = totalSecs % 60;

  return (
    <div className="av-clock">
      {[days, hours, minutes, seconds].map((val, idx) => (
        <div key={idx}>
          <strong>{String(val).padStart(2, '0')}</strong>
          <span>{['Days', 'Hours', 'Minutes', 'Seconds'][idx]}</span>
        </div>
      ))}
    </div>
  );
}

export function Atelier({ data, design = 'emerald' }) {
  const [gateState, setGateState] = useState(data.embedded ? 'open' : 'sealed');
  const dialogRef = useRef(null);
  const heroRef = useRef(null);

  const sections = data.sections ?? [];
  const eventSections = sections.filter((s) =>
    ['event', 'nikah', 'walima', 'reception'].includes(s.type)
  );

  // Exact Monogram Initials requirement: "make it K.K"
  const monogram = [data.groom[0], data.bride[0]].join(' · ');

  const hasFeature = (name) => data.features?.[name] !== false;

  // Dialog handling
  useEffect(() => {
    if (gateState === 'open') {
      dialogRef.current?.close();
      return;
    }
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
      dialogRef.current.querySelector('#av-gate-title')?.focus();
    }
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = origOverflow;
    };
  }, [gateState]);

  // Opening animation sequence
  useEffect(() => {
    if (gateState !== 'opening') return;
    const dur = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 100
      : 3500;
    const t = setTimeout(() => {
      dialogRef.current?.close();
      setGateState('open');
      heroRef.current?.focus({ preventScroll: true });
    }, dur);
    return () => clearTimeout(t);
  }, [gateState]);

  return (
    <div className={`atelier-v1 av-${design} ${data.embedded ? 'av-embedded' : ''}`}>
      {/* Full-Page Theme-Based Falling Leaves, Petals & Gold Stars Animation */}
      {!data.embedded && <FallingPetals theme={design} />}

      {/* Floating Right-Side Section Navigator & Back to Top */}
      {!data.embedded && <ScrollNavigator sections={sections} />}

      {/* Floating Background Wedding Nasheed Toggle */}
      {!data.embedded && data.musicUrl && !data.embedded && hasFeature('music') && (
        <FloatingMusic
          src={data.musicUrl}
          isPlayingRequested={gateState === 'opening' || gateState === 'open'}
        />
      )}

      {/* Gate Dialog / Sealed Envelope Scene */}
      <dialog
        ref={dialogRef}
        className={`av-gate av-${gateState}`}
        aria-labelledby="av-gate-title"
        onCancel={(e) => {
          e.preventDefault();
          dialogRef.current?.close();
          setGateState('open');
          heroRef.current?.focus({ preventScroll: true });
        }}
      >
        <div className="av-gate-scene">
          <BotanicalSvg design={design} className="av-gate-branch" />
          <BotanicalSvg design={design} className="av-gate-branch av-mirror" />

          <div className="av-gate-heading">
            <span className="av-kicker">
              {design === 'burgundy'
                ? 'An occasion to treasure'
                : design === 'pearl'
                ? 'A love story, softly unfolding'
                : design === 'emerald'
                ? 'Step into our celebration'
                : 'Written beneath the same moon'}
            </span>
            <h2 id="av-gate-title" tabIndex={-1}>
              You are joyfully invited
            </h2>
            <p>
              {data.groom} & {data.bride}
            </p>
          </div>

          <button
            type="button"
            className="av-envelope-button"
            disabled={gateState === 'opening'}
            aria-label="Open the wedding invitation"
            onClick={() => setGateState('opening')}
          >
            <EnvelopeScene design={design} data={data} monogram={monogram} />
          </button>

          <div className="av-opening-note" role="status">
            {gateState === 'opening'
              ? 'Unfolding a beautiful beginning…'
              : 'Open your invitation'}
            <span>
              {gateState === 'opening'
                ? 'Made with love, just for you'
                : data.weddingDate}
            </span>
          </div>

          {gateState === 'opening' && (
            <button
              className="av-skip"
              onClick={() => {
                dialogRef.current?.close();
                setGateState('open');
                heroRef.current?.focus({ preventScroll: true });
              }}
            >
              Skip animation
            </button>
          )}
        </div>
      </dialog>

      {/* Top Navigation */}
      <nav className="av-nav" aria-label="Invitation navigation">
        <span className="av-monogram">{monogram}</span>
        <span className="av-nav-caption">A beautiful beginning</span>
        <button
          type="button"
          onClick={() => setGateState('sealed')}
          title="View Envelope"
        >
          <Mail size={15} />
          <span>Envelope</span>
        </button>
      </nav>

      {/* Welcome / Hero Section (#welcome) */}
      <section
        id="welcome"
        className="av-hero"
        ref={heroRef}
        tabIndex={-1}
        aria-label="Wedding invitation"
      >
        <BotanicalSvg design={design} className="av-hero-left" />
        <BotanicalSvg design={design} className="av-hero-right" />

        <div className="av-hero-paper">
          <span className="av-kicker">
            {design === 'midnight'
              ? 'Under the stars, together forever'
              : 'Together with our families'}
          </span>

          <SectionHeading section={sections.find((s) => s.type === 'bismillah')} />

          {getPayload(data, 'bismillah', 'arabic') && hasFeature('bismillah') && (
            <p className="av-arabic" lang="ar" dir="rtl">
              {getPayload(data, 'bismillah', 'arabic')}
            </p>
          )}

          {getPayload(data, 'bismillah', 'meaning') && hasFeature('bismillah') && (
            <p className="av-bismillah-meaning">
              {getPayload(data, 'bismillah', 'meaning')}
            </p>
          )}

          <span className="av-small-flower" aria-hidden="true">
            ✻
          </span>

          {/* Groom and Bride Name with reduced, elegant font size */}
          <h1 className="av-hero-names">
            <span>{data.groom}</span>
            <i>&</i>
            <span>{data.bride}</span>
          </h1>

          {getPayload(data, 'invitation_message', 'message') &&
            hasFeature('invitation_message') && (
              <p className="av-hero-message">
                {getPayload(data, 'invitation_message', 'message')}
              </p>
            )}

          <div className="av-date">
            <span>Save the date</span>
            <strong>{data.weddingDate}</strong>
            {data.venue && <span>{data.venue}</span>}
          </div>

          <div className="av-hero-ctas">
            
            <a className="av-btn-royal-outline" href="#celebrations">
              Ceremonies <ArrowDown size={14} />
            </a>
          </div>
        </div>

        <span className="av-side-note">
          {design === 'emerald'
            ? 'In faith, in joy, in togetherness'
            : design === 'burgundy'
            ? 'A celebration of enduring love'
            : design === 'pearl'
            ? 'A new chapter, beautifully bound'
            : 'Two hearts. One constellation.'}
        </span>
      </section>


      {/* The Bride & Groom Section (#couple) */}
      <TheCouple data={data} />

      {/* Countdown Section (#countdown) */}
      {sections.some((s) => s.type === 'countdown') && hasFeature('countdown') && (
        <section id="countdown" className="av-countdown av-section">
          <span className="av-kicker">Every moment brings us closer</span>
          <h2>Until our forever begins</h2>
          <CountdownClock date={data.countdownAt} />
        </section>
      )}

      {/* Celebrations / Events Section (#celebrations) */}
      {eventSections.length > 0 && (
        <section id="celebrations" className="av-events av-section">
          <header>
            <span className="av-kicker">The days we’ll remember</span>
            <h2>Come, celebrate with us.</h2>
            <p>Your presence will make our joy complete.</p>
          </header>

          <div className="av-event-grid">
            {eventSections.map((sec, idx) => {
              const payload = sec.payload;
              const locationStr = [payload.venue, payload.address]
                .filter(Boolean)
                .join(', ');
              const dateStr = String(payload.date ?? '');
              const compactDate = dateStr.replaceAll('-', '');
              let nextDayCompact = '';

              if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
                const d = new Date(dateStr + 'T12:00:00Z');
                d.setUTCDate(d.getUTCDate() + 1);
                nextDayCompact = d.toISOString().slice(0, 10).replaceAll('-', '');
              }

              // Event label with "Valima" instead of "Walima"
              const eventTitle =
                payload.title ||
                (sec.type === 'nikah'
                  ? 'Nikah'
                  : sec.type === 'walima'
                  ? 'Valima'
                  : sec.label === 'Walima'
                  ? 'Valima'
                  : sec.label);

              const calUrl =
                'https://calendar.google.com/calendar/render?' +
                new URLSearchParams({
                  action: 'TEMPLATE',
                  text: `${eventTitle}: ${data.groom} & ${data.bride}`,
                  dates: compactDate + '/' + nextDayCompact,
                  details: `${payload.time ?? ''}`,
                  location: locationStr,
                }).toString();

              return (
                <article key={sec.id} className="av-event">
                  <div className="av-event-top">
                    <span className="av-kicker">
                      {String(idx + 1).padStart(2, '0')} /{' '}
                      {sec.type === 'nikah'
                        ? 'The sacred union'
                        : sec.type === 'walima'
                        ? 'The joyful feast'
                        : 'The celebration'}
                    </span>
                    <span aria-hidden="true">✻</span>
                  </div>

                  {sec.show_name !== false && <h3>{eventTitle}</h3>}

                  <div className="av-event-date">
                    <CalendarDays size={17} />
                    <span>
                      {payload.date || data.weddingDate}
                      {payload.time && (
                        <small>
                          {String(payload.time)}
                        </small>
                      )}
                    </span>
                  </div>

                  <div className="av-venue">
                    <MapPin size={18} />
                    <div>
                      <strong>
                        {String(payload.venue ?? 'Venue to be announced')}
                      </strong>
                      <p>{String(payload.address ?? '')}</p>
                    </div>
                  </div>

                  <div className="av-event-links">
                    {compactDate && (
                      <a
                        target="_blank"
                        rel="noopener noreferrer"
                        href={calUrl}
                      >
                        Add to calendar <ArrowUpRight size={14} />
                      </a>
                    )}
                    {hasFeature('google_maps') && locationStr && (
                      <a
                        target="_blank"
                        rel="noopener noreferrer"
                        href={payload.map_url || "https://maps.google.com/?q=" + encodeURIComponent(locationStr)}
                      >
                        Directions <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>

                  {data.features?.google_maps && locationStr && (
                    <iframe
                      title={`${sec.label} location`}
                      src={
                        'https://maps.google.com/maps?q=' +
                        encodeURIComponent(locationStr) +
                        '&z=15&output=embed'
                      }
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      allowFullScreen
                    />
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}


      {/* Extra Sections (e.g. Du'a 2) */}
      {sections
        .filter(
          (s) =>
            ![
              'bismillah',
              'invitation_message',
              'countdown',
              'nikah',
              'walima',
              'reception', 'event',
            ].includes(s.type)
        )
        .map((s) => (
          <section
            key={s.id}
            className={`av-section av-extra ${
              s.type.startsWith('dua') ? 'av-prayer' : ''
            }`}
          >
            <span className="av-small-flower" aria-hidden="true">
              ✻
            </span>
            <SectionHeading section={s} />
            {s.payload.arabic && (
              <p className="av-arabic" lang="ar" dir="rtl">
                {String(s.payload.arabic)}
              </p>
            )}
            {s.payload.meaning && <p>{String(s.payload.meaning)}</p>}
            {s.payload.content && (
              <p
                style={{
                  whiteSpace: 'pre-line',
                  overflowWrap: 'anywhere',
                }}
              >
                {String(s.payload.content)}
              </p>
            )}
            {Array.isArray(s.payload.names) && (
              <ul>
                {s.payload.names.map((name, i) => (
                  <li key={i}>{name}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

      {/* Footer / JazakAllahu Khairan Section with K.K Initial */}
      <JazakAllahuFooter data={data} monogram={monogram} />
    </div>
  );
}

export default Atelier;
