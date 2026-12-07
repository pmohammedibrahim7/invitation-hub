import {SectionHeading} from '../../SectionHeading';
import { useInvitation, sectionText } from './context';
import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, Heart, Sparkles, Share2 } from 'lucide-react';

interface HeroSectionProps {
  onReopenEnvelope: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onReopenEnvelope }) => {
  const data = useInvitation();
  const targetDate = new Date(data.countdownAt ?? '');

  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date().getTime();
      const difference = targetDate.getTime() - now;

      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((difference % (1000 * 60)) / 1000),
        });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [data.countdownAt]);

  const [shareNotice, setShareNotice] = useState('');
  const handleShare = async () => {
    try {
      if (navigator.share) await navigator.share({title: data.groom + ' & ' + data.bride, url: location.href});
      else { await navigator.clipboard.writeText(location.href); setShareNotice('Invitation link copied.'); }
    } catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) setShareNotice('Please copy the invitation link from your address bar.'); }
  };

  return (
    <section className="relative pt-24 md:pt-32 pb-16 px-4 max-w-5xl mx-auto text-center z-10 transition-all duration-700 ease-out">
      {/* Re-open envelope mini link */}
      <div className="flex justify-center mb-6">
        <button
          onClick={onReopenEnvelope}
          className="text-xs px-4 py-1.5 rounded-full bg-white/90 border border-[#d4af37]/60 text-[#542d38] hover:text-[#2d1720] hover:bg-[#fff0f2] hover:border-[#b8860b] transition-all flex items-center gap-1.5 shadow-sm hover:scale-105"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#b8860b]" />
          <span className="font-serif-elegant font-semibold">View Envelope &amp; Seal</span>
        </button>
      </div>

      <SectionHeading section={data.sections?.find(s=>s.type==='bismillah')}/>
      {sectionText(data, 'bismillah', 'arabic') && <div className="mb-4"><p className="font-arabic text-3xl md:text-5xl gold-text-shimmer leading-relaxed" lang="ar" dir="rtl">{sectionText(data, 'bismillah', 'arabic')}</p><p className="text-xs mt-2">{sectionText(data, 'bismillah', 'meaning')}</p></div>}
      {data.sections?.some(s => s.type === 'dua_1') && <div className="max-w-2xl mx-auto my-8 p-6 rounded-3xl bg-white border-2 border-[#d4af37]/45"><SectionHeading section={data.sections?.find(s=>s.type==='dua_1')}/><p className="font-arabic text-2xl leading-loose" lang="ar" dir="rtl">{sectionText(data, 'dua_1', 'arabic')}</p><p className="font-subserif italic mt-2">{sectionText(data, 'dua_1', 'meaning')}</p></div>}
      {sectionText(data, 'invitation_message', 'message') && <p className="font-subserif max-w-lg mx-auto my-6">{sectionText(data, 'invitation_message', 'message')}</p>}
      {/* Names of Groom & Bride */}
      <div className="py-4 relative">
        <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-6 my-2">
          {/* Groom */}
          <div className="flex flex-col items-center">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-serif-elegant font-bold tracking-wider gold-text-shimmer">
              {data.groom}
            </h1>
            <span className="text-[11px] tracking-[0.2em] uppercase text-[#8c5808] font-subserif font-bold mt-1">
              Groom
            </span>
          </div>

          {/* Heart Connector */}
          <div className="flex items-center gap-3 text-[#d4af37] my-1 md:my-0">
            <div className="w-10 h-[1px] bg-gradient-to-r from-transparent to-[#d4af37]" />
            <div className="relative p-2 rounded-full border border-[#d4af37]/60 bg-white/95 shadow-[0_4px_15px_rgba(212,175,55,0.3)]">
              <Heart className="w-4 h-4 text-[#d4af37] fill-[#ffd700] animate-pulse" />
            </div>
            <div className="w-10 h-[1px] bg-gradient-to-l from-transparent to-[#d4af37]" />
          </div>

          {/* Bride */}
          <div className="flex flex-col items-center">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-serif-elegant font-bold tracking-wider gold-text-shimmer">
              {data.bride}
            </h1>
            <span className="text-xs tracking-[0.2em] uppercase text-[#8c5808] font-subserif font-bold mt-1">
              Bride
            </span>
          </div>
        </div>

        {/* Date and City Highlight */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm md:text-base font-subserif text-[#2d1720] font-bold">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#9a6a15]" />
            <span>{data.weddingDate}</span>
          </div>
          <span className="text-[#d4af37]">•</span>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#9a6a15]" />
            <span>{data.weddingTime}</span>
          </div>
          <span className="text-[#d4af37]">•</span>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#9a6a15]" />
            <span>{data.venue}</span>
          </div>
        </div>
      </div>

      {/* Live Countdown Timer */}
      {data.sections?.some(s => s.type === 'countdown') && <div className="my-10 max-w-2xl mx-auto">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#8c5808] font-serif-elegant font-bold mb-4">
          Countdown to the Auspicious Union
        </p>
        <div className="grid grid-cols-4 gap-2 md:gap-4">
          {[
            { label: 'DAYS', val: timeLeft.days },
            { label: 'HOURS', val: timeLeft.hours },
            { label: 'MINUTES', val: timeLeft.minutes },
            { label: 'SECONDS', val: timeLeft.seconds },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-3 md:p-5 rounded-2xl bg-gradient-to-b from-white/95 to-[#fff5f6]/95 border-2 border-[#d4af37]/50 shadow-[0_8px_25px_rgba(180,90,110,0.12)] flex flex-col items-center justify-center transform hover:scale-105 transition-transform"
            >
              <span className="text-2xl md:text-4xl font-serif-elegant font-bold gold-text-shimmer">
                {String(item.val).padStart(2, '0')}
              </span>
              <span className="text-[9px] md:text-[11px] font-mono tracking-widest text-[#7a4856] font-bold mt-1">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      }
      {/* Action Buttons */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <a
          href="#fv-events"
          className="px-8 py-3.5 rounded-full bg-gradient-to-r from-[#d4af37] via-[#ffd700] to-[#b8860b] text-[#2d1720] font-serif-elegant font-bold text-sm tracking-wider shadow-[0_4px_25px_rgba(212,175,55,0.45)] hover:shadow-[0_4px_30px_rgba(212,175,55,0.65)] hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
        >
          <Calendar className="w-4 h-4 text-[#2d1720]" />
          View Wedding Details
        </a>

        {!data.embedded && <button
          onClick={handleShare}
          className="px-6 py-3.5 rounded-full bg-white/95 border border-[#d4af37]/60 text-[#542d38] font-serif-elegant font-semibold text-sm tracking-wider hover:bg-[#fff0f2] hover:border-[#b8860b] hover:text-[#2d1720] transition-all flex items-center gap-2 shadow-sm hover:scale-105 active:scale-95"
        >
          <Share2 className="w-4 h-4 text-[#9a6a15]" />
          Share Invitation
        </button>}
        <p role="status">{shareNotice}</p>
      </div>
    </section>
  );
};
