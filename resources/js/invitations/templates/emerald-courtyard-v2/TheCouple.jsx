import React from 'react';
import { Heart, Sparkles, BookOpen } from 'lucide-react';

export function TheCouple({ data }) {
  return (
    <section id="couple" className="av-section av-couple-section" aria-label="The Bride & Groom">
      <header className="av-section-header">
        <span className="av-kicker">MASHAALLAH · TWO SOULS, ONE UNION</span>
        <h2>The Bride & Groom</h2>
        <div className="av-divider" aria-hidden="true">
          <span>—</span> • ✦ • <span>—</span>
        </div>
        <p className="av-subtitle">
          Two families, two hearts — joined by the will and boundless mercy of Allah.
        </p>
      </header>

      <div className="av-couple-container">
        {/* The Groom Card */}
        <article className="av-person-card av-groom-card">
          <div className="av-person-arch">

            <span className="av-arch-letter">{data.groom[0]}</span>
          </div>

          <div className="av-person-pill">
            <Sparkles size={12} />
            <span>THE GROOM</span>
            <Sparkles size={12} />
          </div>

          <h3 className="av-person-name">{data.groom}</h3>
          <div className="av-gold-line" />

          {/* Parentage & Heritage */}
          {data.groomParents && <div className="av-heritage-box"><p className="av-heritage-text">{data.groomParents}</p></div>}

          {/* Quranic Verse */}
          <div className="av-person-quran">
            <p className="av-arabic-quote" lang="ar" dir="rtl">
              رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ
            </p>
            <p className="av-quote-translation">
              “Our Lord, grant us from among our spouses and offspring comfort to our eyes.”
            </p>
            <span className="av-quote-ref">— SURAH AL-FURQAN [25:74] —</span>
          </div>

          <div className="av-person-footer">
            <span>Joined in sacred love & eternal barakah</span>
            <strong>{data.groom}</strong>
          </div>
        </article>

        {/* Center Floating Medallion */}
        <div className="av-couple-medallion" aria-hidden="true">
          <div className="av-medallion-ring">
            <Heart size={20} className="av-medallion-heart" />
            <span className="av-medallion-initials">K & K</span>
          </div>
        </div>

        {/* The Bride Card */}
        <article className="av-person-card av-bride-card">
          <div className="av-person-arch">

            <span className="av-arch-letter">{data.bride[0]}</span>
          </div>

          <div className="av-person-pill">
            <Sparkles size={12} />
            <span>THE BRIDE</span>
            <Sparkles size={12} />
          </div>

          <h3 className="av-person-name">{data.bride}</h3>
          <div className="av-gold-line" />

          {/* Parentage & Heritage */}
          {data.brideParents && <div className="av-heritage-box"><p className="av-heritage-text">{data.brideParents}</p></div>}

          {/* Quranic Verse */}
          <div className="av-person-quran">
            <p className="av-arabic-quote" lang="ar" dir="rtl">
              وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا
            </p>
            <p className="av-quote-translation">
              “And make us leaders for the righteous, grounded in faith, love & mercy.”
            </p>
            <span className="av-quote-ref">— SURAH AL-FURQAN [25:74] —</span>
          </div>

          <div className="av-person-footer">
            <span>With endless love & prayers from the family</span>
            <strong>{data.bride}</strong>
          </div>
        </article>
      </div>
    </section>
  );
}

export default TheCouple;
