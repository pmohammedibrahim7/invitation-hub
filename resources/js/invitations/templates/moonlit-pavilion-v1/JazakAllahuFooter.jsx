import React, { useState } from 'react';
import { Share2, Heart, Check } from 'lucide-react';

export function JazakAllahuFooter({ data, monogram }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${data.groom} & ${data.bride} — Wedding Invitation`,
          text: `You are joyfully invited to the wedding of ${data.groom} & ${data.bride}`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    }
  };

  return (
    <footer className="av-footer av-jazakallahu-footer pl-mahal-parallax-section">
      {/* Subtle Moonlit Palace Parallax Background & Dark Overlay */}
      <div className="pl-mahal-parallax-bg" aria-hidden="true" />
      <div className="pl-mahal-overlay" aria-hidden="true" />

      <div className="pl-section-content-wrap">
        

        <div className="av-footer-content">
          {/* Arabic Calligraphy */}
          <p className="av-footer-arabic" lang="ar" dir="rtl">
            جَزَاكَ اللّٰهُ خَيْرًا
          </p>

          {/* Section Label */}
          <span className="av-footer-label">JazakAllahu Khairan</span>

          {/* Blessing Quote */}
          <blockquote className="av-footer-quote">
            “May Allah bless this beautiful union and grant the couple a lifetime of happiness, love, peace, and barakah.”
          </blockquote>

          <p className="av-footer-subline">With gratitude to all our family and friends.</p>

          {/* Gold Ornamental Divider */}
          <div className="av-divider" aria-hidden="true">
            <span>—</span> • ✦ • <span>—</span>
          </div>

          {/* Couple Names */}
          <h2 className="av-footer-couple">
            {data.groom} <i>&amp;</i> {data.bride}
          </h2>

          {/* Date and Venue */}
          <p className="av-footer-date-venue">
            {data.weddingDate} · {data.venue}
          </p>

          {/* Share Button */}
          <button type="button" className="av-footer-share-btn" onClick={handleShare}>
            {copied ? <Check size={15} /> : <Share2 size={15} />}
            <span>{copied ? 'Link Copied to Clipboard!' : 'Share our invitation'}</span>
          </button>

          {/* Thin Gold Separator */}
          <div className="av-footer-sep" />

          {/* Family Credits & Blessings */}
          <p className="av-footer-family-note">
            With love from our families
            <br />
            Made with care for relatives &amp; friends, near and far.
          </p>

          <p className="av-footer-barakah">
            Your presence and duas are the greatest gifts. Barakallahu Feekum.
          </p>

          {/* Monogram Seal */}
          <div className="av-footer-seal-wrap">
            <span className="av-footer-seal-ring">
              <span className="av-footer-seal-text">{monogram}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default JazakAllahuFooter;
