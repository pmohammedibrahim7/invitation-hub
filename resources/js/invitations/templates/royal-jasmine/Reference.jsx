import React, { Fragment } from 'react';
import { Sparkles, Cross, Flower2, Calendar, Heart, GraduationCap, CalendarPlus, ExternalLink, ArrowUp, Clock, MapPin, Navigation, ChevronDown } from 'lucide-react';
import { InvitationContext, calendarLink, downloadEvent, scrollToSection, flowerSprites } from './bindings';
function FloralCorner({
  position: p,
  size: S = "w-36 sm:w-48",
  opacity: T = "opacity-100"
}) {
  const f = {
    "top-left": "top-0 left-0",
    "top-right": "top-0 right-0 -scale-x-100",
    "bottom-left": "bottom-0 left-0 -scale-y-100",
    "bottom-right": "bottom-0 right-0 rotate-180"
  };
  return <img src="/images/templates/royal-jasmine/floral-corner.webp" alt="" aria-hidden="true" className={`pointer-events-none absolute z-[1] select-none ${f[p]} ${S} ${T}`} />;
}
function Diamond({
  className: p = "h-3.5 w-3.5"
}) {
  return <svg viewBox="0 0 24 24" className={p} aria-hidden="true"><path d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z" fill="#C5A059" /><circle cx="12" cy="12" r="1.5" fill="#122B22" /></svg>;
}
function GoldDivider({
  className: p = ""
}) {
  return <div className={`flex items-center justify-center gap-2 sm:gap-3 ${p}`} aria-hidden="true"><span className="h-[1px] w-8 sm:w-16 bg-gradient-to-r from-transparent to-gold/70" /><span className="h-1 w-1 rounded-full bg-gold/80" /><Diamond className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" /><span className="h-1 w-1 rounded-full bg-gold/80" /><span className="h-[1px] w-8 sm:w-16 bg-gradient-to-l from-transparent to-gold/70" /></div>;
}
function FineDivider({
  className: p = ""
}) {
  return <div className={`flex items-center justify-center gap-2 ${p}`} aria-hidden="true"><span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-gold" /><span className="h-1.5 w-1.5 rotate-45 border border-gold" /><span className="h-1.5 w-1.5 rotate-45 bg-gold" /><span className="h-1.5 w-1.5 rotate-45 border border-gold" /><span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-gold" /></div>;
}
function CeremonyMotif({
  className: p = "h-6 w-6"
}) {
  const { faith } = React.useContext(InvitationContext);
  if(faith==="christian") return <Cross className={p}/>;
  if(faith==="hindu") return <Flower2 className={p}/>;
  return <svg viewBox="0 0 48 48" className={p} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M24 6c2.5 4 7 6.5 7 11H17c0-4.5 4.5-7 7-11Z" /><path d="M24 3v3" /><path d="M13 21h22M13 21v17M35 21v17M9 38h30" /><path d="M20 38v-7a4 4 0 0 1 8 0v7" /><path d="M7 38V20M41 38V20M4.5 20a2.5 2.5 0 0 1 5 0M38.5 20a2.5 2.5 0 0 1 5 0M7 17V13M41 17V13" /></svg>;
}
function SectionTitle({
  eyebrow: p,
  title: S,
  subtitle: T
}) {
  return <div className="reveal mx-auto max-w-xl px-4 text-center"><p className="font-display text-[0.6rem] sm:text-[0.66rem] font-bold tracking-[0.3em] text-gold-champagne uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">{p}</p><h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-medium tracking-wide text-[#FFFDF9] drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">{S}</h2><GoldDivider className="mt-2.5 sm:mt-3 opacity-90" />{T && <p className="mt-2 text-xs sm:text-[0.84rem] text-[#F5E3B8]/90 leading-relaxed italic max-w-lg mx-auto">{T}</p>}</div>;
}
function Welcome() {
  const {
    data,
    muslim,
    blessing,
    prayers,
    events,
    navigation,
    family,
    faith
  } = React.useContext(InvitationContext);
  return <section id="home" className="paper-texture relative flex min-h-[94vh] items-center justify-center overflow-hidden bg-transparent px-3.5 py-8 sm:px-6 sm:py-14"><div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(197,160,89,0.22)_0%,rgba(105,44,44,0.45)_55%,transparent_85%)]" aria-hidden="true" /><FloralCorner position="top-left" size="w-32 sm:w-44 md:w-56" opacity="opacity-75" /><FloralCorner position="bottom-right" size="w-32 sm:w-44 md:w-56" opacity="opacity-75" /><div className="reveal relative z-10 w-full max-w-[380px] sm:max-w-[460px] md:max-w-[490px] rounded-3xl border-2 border-gold/75 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5ECE0] p-2 sm:p-2.5 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5),0_10px_30px_-10px_rgba(197,160,89,0.35)]"><div className="relative overflow-hidden rounded-2xl border border-gold-light/90 bg-gradient-to-b from-white via-[#FAF7F0] to-[#F6EFE2] px-4 py-6 sm:px-8 sm:py-9 text-center"><svg className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute top-3 right-3 h-4 w-4 -scale-x-100 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 -scale-y-100 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 rotate-180 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><div className="mx-auto flex flex-col items-center justify-center" aria-hidden="true"><span className="h-4 w-px bg-gradient-to-b from-transparent via-gold to-gold" /><Diamond className="my-0.5 h-3.5 w-3.5 text-gold" /></div><p className="font-arabic mt-1 text-2xl sm:text-3xl text-gold-dark font-medium leading-relaxed drop-shadow-[0_1px_2px_rgba(197,160,89,0.25)]" lang={muslim ? "ar" : undefined} dir={muslim ? "rtl" : undefined}>{blessing.title}</p><p className="font-display mt-0.5 text-[0.52rem] sm:text-[0.6rem] font-bold tracking-[0.28em] text-gold uppercase">{blessing.text}</p><GoldDivider className="my-3 opacity-85" /><div className="mt-1 text-center"><h1 className="font-serif text-2xl sm:text-3xl md:text-[2.45rem] font-medium tracking-wide text-emerald-deep leading-tight">{data.bride}</h1><span className="font-serif my-0.5 block text-lg sm:text-xl italic text-gold font-normal">{"&"}</span><h2 className="font-serif text-2xl sm:text-3xl md:text-[2.45rem] font-medium tracking-wide text-emerald-deep leading-tight">{data.groom}</h2><div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gradient-to-r from-gold/10 via-gold/25 to-gold/10 px-3 py-0.5 shadow-2xs"><Sparkles className="h-2.5 w-2.5 text-gold-dark" /><span className="font-display text-[0.52rem] sm:text-[0.58rem] font-bold tracking-[0.26em] text-gold-dark uppercase">{"ROYAL WEDDING INVITATION"}</span><Sparkles className="h-2.5 w-2.5 text-gold-dark" /></div></div><p className="mx-auto mt-3 max-w-[290px] sm:max-w-[320px] font-body text-[0.74rem] sm:text-[0.82rem] text-brown-soft leading-relaxed italic">{muslim ? "With the blessings of Allah, we joyfully invite you to celebrate the marriage of our beloved children." : "Together with our families, we joyfully invite you to celebrate our marriage."}</p><div className="mt-4 inline-block rounded-xl border border-gold/70 bg-gradient-to-r from-gold/10 via-gold/20 to-gold/10 px-4 py-2 sm:px-6 sm:py-2.5 shadow-2xs"><p className="font-display text-[0.52rem] sm:text-[0.56rem] font-bold tracking-[0.26em] text-gold uppercase">{data.weddingDate.split(",")[0]}</p><p className="font-display mt-0.5 text-xs sm:text-sm font-semibold tracking-[0.16em] text-emerald-deep uppercase">{data.weddingDate.split(",").slice(1).join(",").trim() || data.weddingDate}</p><p className="font-body mt-0.5 text-[0.68rem] text-gold-dark italic">{""}{data.venue}</p></div><div className="mt-5 sm:mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3.5 w-full max-w-[360px] sm:max-w-md mx-auto"><button type="button" onClick={() => scrollToSection("events")} className="btn-royal-outline group/btn h-11 sm:h-12 w-full min-w-0 sm:flex-1 !px-2.5 sm:!px-4 font-display text-[0.66rem] sm:text-[0.7rem] font-semibold tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer shadow-sm" aria-label="View ceremonies and events schedule"><Calendar className="h-4 w-4 text-gold shrink-0 transition-transform duration-200 group-hover/btn:scale-110" /><span className="truncate sm:whitespace-normal">{"CEREMONIES"}</span></button></div></div></div></section>;
}
function Couple() {
  const {
    data,
    muslim,
    blessing,
    prayers,
    events,
    navigation,
    family,
    faith
  } = React.useContext(InvitationContext);
  return <section id="couple" className="paper-texture scroll-mt-24 border-y border-gold/30 bg-gradient-to-b from-[#562222]/80 via-[#692C2C] to-[#562222]/80 px-3.5 py-12 sm:px-6 sm:py-16"><div className="mx-auto max-w-5xl"><SectionTitle eyebrow={muslim ? "MASHAALLAH · TWO SOULS, ONE UNION" : "TWO SOULS, ONE UNION"} title="The Bride & Groom" subtitle={muslim ? "Two families, two hearts — joined by the will and boundless mercy of Allah." : "Two families, two hearts, joined together in marriage."} /><div className="relative mx-auto mt-8 sm:mt-10 max-w-4xl"><div className="pointer-events-none absolute top-1/2 left-1/2 z-20 hidden h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-gold bg-gradient-to-br from-[#692C2C] via-[#853737] to-[#431616] shadow-[0_10px_25px_rgba(0,0,0,0.5)] ring-4 ring-[#FAF6EE] md:flex" aria-hidden="true"><Heart className="h-5 w-5 fill-gold text-gold animate-pulse" /></div><div className="grid items-stretch gap-6 md:grid-cols-2 md:gap-8"><article className="reveal group relative flex h-full flex-col justify-between rounded-2xl sm:rounded-3xl border-2 border-gold/75 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5ECE0] p-2 sm:p-2.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45),0_8px_25px_-8px_rgba(197,160,89,0.25)] transition-all duration-300 hover:border-gold hover:shadow-[0_24px_55px_-10px_rgba(0,0,0,0.55)]"><div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-gold-light/80 bg-paper/95 p-4 sm:p-6 text-center"><svg className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute top-2.5 right-2.5 h-4 w-4 -scale-x-100 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute bottom-2.5 left-2.5 h-4 w-4 -scale-y-100 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute bottom-2.5 right-2.5 h-4 w-4 rotate-180 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><div className="flex flex-col gap-3 sm:gap-3.5"><div><div className="mx-auto flex h-20 w-16 sm:h-22 sm:w-18 items-center justify-center rounded-t-[4rem] border-2 border-gold bg-gradient-to-b from-[#692C2C] via-[#853737] to-[#431616] shadow-[0_8px_20px_rgba(0,0,0,0.4)] ring-2 ring-gold/40 transition-transform duration-300 group-hover:scale-105"><div className="text-center"><span className="font-arabic text-base sm:text-lg text-gold-light/90 block leading-none" lang={muslim ? "ar" : undefined} dir={muslim ? "rtl" : undefined}>{""}</span><span className="font-display text-xl sm:text-2xl font-bold text-gold-foil drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] block mt-0.5">{data.bride[0]}</span></div></div><div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-0.5"><Sparkles className="h-2.5 w-2.5 text-gold-dark" /><p className="font-display text-[0.58rem] sm:text-[0.62rem] font-bold tracking-[0.28em] text-gold uppercase">{"THE BRIDE"}</p><Sparkles className="h-2.5 w-2.5 text-gold-dark" /></div></div><div><h3 className="font-display text-lg sm:text-2xl font-semibold tracking-wide text-emerald-deep">{data.bride}</h3></div><GoldDivider className="my-0.5 opacity-80" />{family.bride && <div className="rounded-xl border border-gold/35 bg-[#0F2E23]/[0.03] p-2.5 sm:p-3 text-center transition-all hover:bg-[#0F2E23]/[0.06]"><p className="font-display text-[0.55rem] sm:text-[0.58rem] font-bold tracking-[0.22em] text-gold uppercase mb-1">{"FAMILY"}</p><p className="font-display text-xs sm:text-sm font-semibold text-emerald-deep">{family.bride ? "Daughter of " : ""}<span className="text-gold-dark">{family.bride}</span></p><p className="text-[0.68rem] sm:text-[0.72rem] text-brown-soft italic mt-0.5">{""}</p><div className="mt-1.5 border-t border-gold/20 pt-1"><p className="text-[0.68rem] sm:text-[0.72rem] text-brown-soft italic">{""}</p></div></div>}{prayers[0] && <div className="rounded-xl border border-gold/45 bg-gradient-to-r from-gold/10 via-gold/20 to-gold/10 p-2.5 sm:p-3 text-center shadow-2xs"><p className="font-arabic text-xs sm:text-sm text-gold-dark font-medium leading-relaxed" lang={muslim ? "ar" : undefined} dir={muslim ? "rtl" : undefined}>{prayers[0]?.arabic}</p><p className="mt-1 font-body text-[0.66rem] sm:text-[0.72rem] text-brown-soft italic leading-snug">{prayers[0]?.text}</p><p className="mt-0.5 font-display text-[0.5rem] sm:text-[0.54rem] font-bold tracking-widest text-gold uppercase">{prayers[0]?.reference}</p></div>}</div><div className="mt-3 border-t border-gold/25 pt-2 text-center"><p className="font-body text-[0.68rem] sm:text-[0.72rem] text-brown-soft italic">{"With endless love & prayers from the family"}</p><p className="font-display text-[0.62rem] sm:text-[0.66rem] font-semibold text-emerald-deep uppercase tracking-wider mt-0.5">{data.bride}</p></div></div></article><div className="my-1 flex items-center justify-center md:hidden" aria-hidden="true"><span className="h-[1px] w-14 bg-gold/50" /><span className="mx-3 flex h-9 w-9 items-center justify-center rounded-full border-2 border-gold bg-gradient-to-br from-[#692C2C] via-[#853737] to-[#431616] shadow-md"><Heart className="h-4 w-4 fill-gold text-gold" /></span><span className="h-[1px] w-14 bg-gold/50" /></div><article className="reveal group relative flex h-full flex-col justify-between rounded-2xl sm:rounded-3xl border-2 border-gold/75 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5ECE0] p-2 sm:p-2.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45),0_8px_25px_-8px_rgba(197,160,89,0.25)] transition-all duration-300 hover:border-gold hover:shadow-[0_24px_55px_-10px_rgba(0,0,0,0.55)]"><div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-gold-light/80 bg-paper/95 p-4 sm:p-6 text-center"><svg className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute top-2.5 right-2.5 h-4 w-4 -scale-x-100 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute bottom-2.5 left-2.5 h-4 w-4 -scale-y-100 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute bottom-2.5 right-2.5 h-4 w-4 rotate-180 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><div className="flex flex-col gap-3 sm:gap-3.5"><div><div className="mx-auto flex h-20 w-16 sm:h-22 sm:w-18 items-center justify-center rounded-t-[4rem] border-2 border-gold bg-gradient-to-b from-[#692C2C] via-[#853737] to-[#431616] shadow-[0_8px_20px_rgba(0,0,0,0.4)] ring-2 ring-gold/40 transition-transform duration-300 group-hover:scale-105"><div className="text-center"><span className="font-arabic text-base sm:text-lg text-gold-light/90 block leading-none" lang={muslim ? "ar" : undefined} dir={muslim ? "rtl" : undefined}>{""}</span><span className="font-display text-xl sm:text-2xl font-bold text-gold-foil drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] block mt-0.5">{data.groom[0]}</span></div></div><div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-0.5"><Sparkles className="h-2.5 w-2.5 text-gold-dark" /><p className="font-display text-[0.58rem] sm:text-[0.62rem] font-bold tracking-[0.28em] text-gold uppercase">{"THE GROOM"}</p><Sparkles className="h-2.5 w-2.5 text-gold-dark" /></div></div><div><h3 className="font-display text-lg sm:text-2xl font-semibold tracking-wide text-emerald-deep">{data.groom}</h3></div><GoldDivider className="my-0.5 opacity-80" />{family.groom && <div className="rounded-xl border border-gold/35 bg-[#0F2E23]/[0.03] p-2.5 sm:p-3 text-center transition-all hover:bg-[#0F2E23]/[0.06]"><p className="font-display text-[0.55rem] sm:text-[0.58rem] font-bold tracking-[0.22em] text-gold uppercase mb-1">{"FAMILY"}</p><p className="font-display text-xs sm:text-sm font-semibold text-emerald-deep">{family.groom ? "Son of " : ""}<span className="text-gold-dark">{family.groom}</span></p><p className="text-[0.68rem] sm:text-[0.72rem] text-brown-soft italic mt-0.5">{""}</p><div className="mt-1.5 border-t border-gold/20 pt-1"><p className="text-[0.68rem] sm:text-[0.72rem] text-gold-dark font-medium italic">{""}</p></div></div>}{prayers[1] && <div className="rounded-xl border border-gold/45 bg-gradient-to-r from-gold/10 via-gold/20 to-gold/10 p-2.5 sm:p-3 text-center shadow-2xs"><p className="font-arabic text-xs sm:text-sm text-gold-dark font-medium leading-relaxed" lang={muslim ? "ar" : undefined} dir={muslim ? "rtl" : undefined}>{prayers[1]?.arabic}</p><p className="mt-1 font-body text-[0.66rem] sm:text-[0.72rem] text-brown-soft italic leading-snug">{prayers[1]?.text}</p><p className="mt-0.5 font-display text-[0.5rem] sm:text-[0.54rem] font-bold tracking-widest text-gold uppercase">{prayers[1]?.reference}</p></div>}</div><div className="mt-3 border-t border-gold/25 pt-2 text-center"><p className="font-body text-[0.68rem] sm:text-[0.72rem] text-brown-soft italic">{muslim ? "Joined in sacred love & eternal barakah" : "Joined in love and faith"}</p><p className="font-display text-[0.62rem] sm:text-[0.66rem] font-semibold text-emerald-deep uppercase tracking-wider mt-0.5">{data.groom}</p></div></div></article></div></div></div></section>;
}
function remainingTime(target) {
  const S = new Date(target).getTime() - Date.now();
  return S <= 0 ? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    done: !0
  } : {
    days: Math.floor(S / 864e5),
    hours: Math.floor(S / 36e5) % 24,
    minutes: Math.floor(S / 6e4) % 60,
    seconds: Math.floor(S / 1e3) % 60,
    done: !1
  };
}
function Countdown() {
  const {
    data,
    muslim,
    blessing,
    prayers,
    events,
    navigation,
    family,
    faith
  } = React.useContext(InvitationContext);
  const event = events[0];
  const [p, S] = React.useState(() => remainingTime(data.countdownAt));
  React.useEffect(() => {
    const f = setInterval(() => S(remainingTime(data.countdownAt)), 1e3);
    return () => clearInterval(f);
  }, []);
  const T = [{
    value: p.days,
    label: "Days"
  }, {
    value: p.hours,
    label: "Hours"
  }, {
    value: p.minutes,
    label: "Minutes"
  }, {
    value: p.seconds,
    label: "Seconds"
  }];
  return <section id="countdown" className="paper-texture scroll-mt-24 px-3.5 py-12 sm:px-6 sm:py-16" aria-label="Wedding countdown"><div className="mx-auto max-w-4xl text-center"><SectionTitle eyebrow="COUNTING THE BLESSED DAYS" title={muslim ? "Until the Nikah" : "Until the Wedding"} subtitle={[data.weddingDate, events[0]?.time, data.venue].filter(Boolean).join(" · ")} />{p.done ? <div className="reveal mx-auto mt-7 sm:mt-9 max-w-md rounded-2xl sm:rounded-3xl border-2 border-gold/75 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5ECE0] p-6 sm:p-8 shadow-xl"><Heart className="mx-auto h-7 w-7 fill-gold text-gold" /><p className="font-display mt-3 text-xl font-semibold text-emerald-deep sm:text-2xl">{muslim ? "Alhamdulillah" : "With gratitude"}</p><p className="mt-1 text-sm text-gold-dark italic">{"A Beautiful New Beginning."}</p><p className="mt-2 text-xs sm:text-sm text-brown-soft">{data.bride + " & " + data.groom}</p></div> : <div className="reveal relative mx-auto mt-7 sm:mt-9 max-w-xl rounded-2xl sm:rounded-3xl border-2 border-gold/75 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5ECE0] p-2 sm:p-2.5 shadow-[0_22px_55px_-12px_rgba(0,0,0,0.45),0_8px_25px_-8px_rgba(197,160,89,0.25)]"><div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-gold-light/85 bg-paper/95 px-4 py-6 sm:px-8 sm:py-8 text-center"><svg className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute top-2.5 right-2.5 h-4 w-4 -scale-x-100 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute bottom-2.5 left-2.5 h-4 w-4 -scale-y-100 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><svg className="pointer-events-none absolute bottom-2.5 right-2.5 h-4 w-4 rotate-180 text-gold/45" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12C2 6.47715 6.47715 2 12 2H2V12Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.5" fill="currentColor" /></svg><div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-gradient-to-r from-gold/10 via-gold/25 to-gold/10 px-3.5 py-1 shadow-2xs"><Sparkles className="h-3 w-3 text-gold-dark" /><span className="font-display text-[0.55rem] sm:text-[0.62rem] font-bold tracking-[0.24em] text-emerald-deep uppercase">{muslim ? "INSHA’ ALLAH · SACRED MOMENT APPROACHES" : "THE WEDDING DAY APPROACHES"}</span><Sparkles className="h-3 w-3 text-gold-dark" /></div><div className="mx-auto mt-5 sm:mt-6 grid grid-cols-4 gap-1.5 sm:gap-3.5 max-w-md" role="timer" aria-live="off">{T.map(f => <div className="group relative flex flex-col items-center justify-center rounded-xl sm:rounded-2xl border border-gold/50 bg-gradient-to-b from-white via-[#FAF7F0] to-[#F5ECE0] p-2 sm:p-4 text-center shadow-2xs transition-all duration-300 hover:border-gold hover:-translate-y-1 hover:shadow-md" key={f.label}><span className="font-display block text-xl sm:text-3xl md:text-4xl font-semibold text-emerald-deep tabular-nums leading-none tracking-tight drop-shadow-[0_1px_1px_rgba(197,160,89,0.2)]">{String(f.value).padStart(2, "0")}</span><span className="font-display mt-1 sm:mt-2 block text-[0.48rem] sm:text-[0.62rem] font-bold tracking-[0.16em] sm:tracking-[0.22em] text-gold-dark uppercase truncate w-full">{f.label}</span></div>)}</div><p className="mx-auto mt-4 max-w-md font-body text-[0.74rem] sm:text-[0.82rem] text-brown-soft italic leading-relaxed">{p.days}{" days until our wedding day."}</p><GoldDivider className="my-4 opacity-75" /><div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 max-w-sm sm:max-w-md mx-auto"><button type="button" onClick={() => downloadEvent(event)} className="btn-royal-emerald group/btn h-11 sm:h-12 w-full min-w-0 !px-2.5 sm:!px-3 font-display text-[0.62rem] sm:text-[0.68rem] font-semibold tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer shadow-sm" aria-label="Download wedding calendar event"><CalendarPlus className="h-3.5 w-3.5 text-gold-foil shrink-0 transition-transform duration-200 group-hover/btn:scale-110" /><span className="truncate sm:whitespace-normal">{"ADD TO CALENDAR"}</span></button><a href={calendarLink(event)} target="_blank" rel="noreferrer" className="btn-royal-outline group/btn h-11 sm:h-12 w-full min-w-0 !px-2.5 sm:!px-3 font-display text-[0.62rem] sm:text-[0.68rem] font-semibold tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer shadow-2xs" aria-label="Add to Google Calendar"><ExternalLink className="h-3.5 w-3.5 text-gold shrink-0 transition-transform duration-200 group-hover/btn:scale-110" /><span className="truncate sm:whitespace-normal">{"GOOGLE CALENDAR"}</span></a></div></div></div>}</div></section>;
}
function Celebrations() {
  const {
    data,
    muslim,
    blessing,
    prayers,
    events,
    navigation,
    family,
    faith
  } = React.useContext(InvitationContext);
  const [p, S] = React.useState(false);
  const T = events.map((event, index) => ({
    num: String(index + 1).padStart(2, '0'),
    time: event.time,
    title: event.title,
    venue: event.venue,
    text: event.address,
    icon: <ArrowUp className="h-4 w-4" />
  }));
  return <section id="events" className="paper-texture scroll-mt-24 border-y border-gold/30 bg-gradient-to-b from-[#562222]/80 via-[#692C2C] to-[#562222]/80 px-3.5 py-12 sm:px-6 sm:py-16"><div className="mx-auto max-w-5xl"><SectionTitle eyebrow="THE CELEBRATIONS" title="Wedding Events" subtitle={data.venue} /><div className="mt-8 sm:mt-10 grid items-stretch gap-6 md:grid-cols-2 max-w-4xl mx-auto">{events.map(event => <article className="reveal group relative flex flex-col justify-between rounded-2xl sm:rounded-3xl border-2 border-gold/75 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5ECE0] p-4 sm:p-6 md:p-6 lg:p-7 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45),0_8px_25px_-8px_rgba(197,160,89,0.25)] transition-all duration-300 hover:border-gold hover:shadow-[0_24px_55px_-10px_rgba(0,0,0,0.55)]" key={event.id}><div><div className="flex items-center justify-between border-b border-gold/25 pb-3"><span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-0.5 font-display text-[0.58rem] sm:text-[0.62rem] font-bold tracking-[0.24em] text-gold-dark uppercase">{"EVENT " + event.number}</span><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F2E23] font-display text-xs font-bold text-gold-foil">{event.number}</span></div><div className="mt-4 flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-gold/50 bg-[#0F2E23] text-gold-foil shadow-sm"><CeremonyMotif className="h-5 w-5" /></span><div><h3 className="font-display text-xl sm:text-2xl font-semibold text-emerald-deep">{event.title}</h3><p className="font-body text-xs sm:text-[0.82rem] text-gold-dark italic">{event.subtitle}</p></div></div><div className="my-4 h-px w-full bg-gold/25" /><div className="space-y-3"><div className="flex items-start gap-3"><span className="mt-0.5 text-xs text-gold" aria-hidden="true">{"🗓️"}</span><div><p className="font-body text-xs sm:text-sm font-semibold text-emerald-deep">{event.date}</p><p className="text-[0.7rem] text-brown-soft italic">{""}</p></div></div><div className="flex items-start gap-3"><Clock className="h-4 w-4 shrink-0 text-gold-dark mt-0.5" /><div><p className="font-body text-xs sm:text-sm font-semibold text-emerald-deep">{event.time}{" "}<span className="font-normal text-[0.72rem] text-brown-soft">{data.timezone || ""}</span></p></div></div><div className="flex items-start gap-3"><MapPin className="h-4 w-4 shrink-0 text-gold-dark mt-0.5" /><div><p className="font-body text-xs sm:text-sm font-semibold text-emerald-deep">{event.venue}</p><p className="text-[0.72rem] text-brown-soft leading-snug">{event.address}</p></div></div></div></div><div className="mt-6 flex flex-col gap-2.5 sm:flex-row md:flex-col lg:flex-row"><a href={event.directions} target="_blank" rel="noreferrer" className="btn-royal-emerald flex-1 w-full min-w-0 text-[0.62rem] sm:text-[0.66rem] !px-2.5 sm:!px-3 !py-2.5 justify-center tracking-wider"><Navigation className="h-3 w-3 shrink-0 text-gold-foil" /><span className="truncate sm:whitespace-normal">{"Get Directions"}</span></a><button type="button" onClick={() => downloadEvent(event)} className="btn-royal-outline flex-1 w-full min-w-0 text-[0.62rem] sm:text-[0.66rem] !px-2.5 sm:!px-3 !py-2.5 justify-center tracking-wider cursor-pointer"><CalendarPlus className="h-3 w-3 shrink-0 text-gold" /><span className="truncate sm:whitespace-normal">{"Add to Calendar"}</span></button></div></article>)}</div><div className="reveal mx-auto mt-8 sm:mt-10 max-w-2xl text-center"><button type="button" onClick={() => S(!p)} className="btn-royal-outline !text-[0.62rem] sm:!text-[0.68rem] !py-2 !px-4 cursor-pointer"><span>{p ? "Hide Detailed Schedule" : "View Order of the Day"}</span><ChevronDown className={`h-3 w-3 text-gold transition-transform duration-300 ${p ? "rotate-180" : ""}`} /></button>{p && <div className="mt-5 rounded-2xl sm:rounded-3xl border-2 border-gold/75 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5ECE0] p-5 sm:p-6 shadow-xl text-left animate-in fade-in duration-300"><h4 className="font-display text-center text-xs sm:text-sm font-semibold tracking-[0.24em] text-emerald-deep uppercase">{"ORDER OF THE DAY"}</h4><GoldDivider className="mt-2 mb-4" /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{T.map(f => <div className="flex flex-col justify-between rounded-xl border border-gold/40 bg-white/70 p-3 shadow-2xs" key={f.num}><div><div className="flex items-center justify-between border-b border-gold/25 pb-1.5"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F2E23] font-display text-[0.55rem] font-bold text-gold-foil">{f.num}</span><span className="font-display text-[0.58rem] font-bold text-gold-dark uppercase tracking-wider">{f.time}</span></div><h5 className="font-display mt-2 text-xs sm:text-sm font-semibold text-emerald-deep">{f.title}</h5><p className="font-display text-[0.58rem] font-bold tracking-wider text-gold-dark uppercase mt-0.5">{f.venue}</p><p className="mt-1 text-[0.7rem] leading-relaxed text-brown-soft">{f.text}</p></div></div>)}</div></div>}</div></div></section>;
}
function Gratitude() {
  const {
    data,
    muslim,
    blessing,
    prayers,
    events,
    navigation,
    family,
    faith
  } = React.useContext(InvitationContext);
  const [p, S] = React.useState(!1);
  return React.useEffect(() => {
    const T = () => S(window.scrollY > 700);
    return window.addEventListener("scroll", T, {
      passive: !0
    }), () => window.removeEventListener("scroll", T);
  }, []), <Fragment>{p && <button onClick={() => window.scrollTo({
      top: 0,
      behavior: "smooth"
    })} className="no-print fixed bottom-5 right-4 z-50 flex h-10 w-10 items-center justify-center rounded-full border-2 border-gold/70 bg-[#692C2C] text-gold-foil shadow-lg backdrop-blur-md sm:right-6 sm:bottom-6 cursor-pointer hover:bg-[#853737] hover:border-gold transition-all" aria-label="Back to top"><ArrowUp className="h-4 w-4 text-gold-foil" /></button>}<footer className="no-print relative overflow-hidden bg-gradient-to-b from-[#4A1C1C] via-[#2F0F0F] to-[#1A0707] px-3.5 pt-12 pb-9 text-[#FAF7F0] sm:px-6 sm:pt-14"><span className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-gold to-transparent" aria-hidden="true" /><div className="mx-auto max-w-2xl text-center"><p className="font-arabic text-3xl sm:text-4xl text-gold-foil tracking-wide font-medium drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" lang={muslim ? "ar" : undefined} dir={muslim ? "rtl" : undefined}>{muslim ? "جَزَاكَ اللّٰهُ خَيْرًا" : ""}</p><p className="font-display mt-1 text-[0.65rem] sm:text-xs font-semibold tracking-[0.28em] text-gold uppercase">{muslim ? "JazakAllahu Khairan" : "With heartfelt thanks"}</p><p className="mx-auto mt-4 max-w-lg text-sm sm:text-base leading-relaxed text-[#FAF7F0]/90 italic font-body">{muslim ? "May Allah bless this union with happiness, love, peace, and barakah." : "May this union be blessed with a lifetime of happiness, love, and peace."}</p><p className="mt-2 text-xs sm:text-sm text-gold-light/90 italic font-body">{"With gratitude to all our family and friends."}</p><GoldDivider className="mt-5 opacity-85" /><h2 className="font-serif mt-5 text-2xl sm:text-3xl font-light tracking-widest text-gold-foil">{data.bride + " "}<span className="font-serif text-gold italic font-normal">{"&"}</span>{" " + data.groom}</h2><p className="font-display mt-2 text-[0.6rem] sm:text-[0.66rem] font-semibold tracking-[0.3em] text-gold-light/75 uppercase">{data.weddingDate}{data.venue}</p><div className="mt-8 border-t border-white/10 pt-4"><p className="text-xs text-gold-light/75 italic font-body">{"With love from our families"}</p><p className="mt-1 text-[0.68rem] text-[#FAF7F0]/40 font-body">{muslim ? "Your presence and duas are the greatest gifts. Barakallahu Feekum." : "Your presence and blessings are the greatest gifts."}</p></div></div></footer></Fragment>;
}
function ScrollRail() {
  const {
    data,
    muslim,
    blessing,
    prayers,
    events,
    navigation,
    family,
    faith
  } = React.useContext(InvitationContext);
  const [p, S] = React.useState(0),
    [T, f] = React.useState("home"),
    [O, C] = React.useState(null);
  React.useEffect(() => {
    let G;
    const I = () => {
      cancelAnimationFrame(G), G = requestAnimationFrame(() => {
        const A = window.scrollY,
          b = document.documentElement.scrollHeight - window.innerHeight,
          R = b > 0 ? Math.min(Math.max(A / b, 0), 1) : 0;
        S(R);
        const bt = A + window.innerHeight * .35;
        for (let Gt = navigation.length - 1; Gt >= 0; Gt--) {
          const Ct = document.getElementById(navigation[Gt].id);
          if (Ct && Ct.offsetTop <= bt) {
            f(navigation[Gt].id);
            break;
          }
        }
      });
    };
    return window.addEventListener("scroll", I, {
      passive: !0
    }), I(), () => {
      cancelAnimationFrame(G), window.removeEventListener("scroll", I);
    };
  }, []);
  const et = Math.round(p * 100),
    $ = 240;
  return <Fragment><div className="no-print fixed top-0 left-0 z-50 h-[2.5px] bg-gradient-to-r from-gold via-gold-champagne to-gold shadow-[0_0_8px_rgba(245,227,184,0.6)] transition-all duration-100 ease-out pointer-events-none" style={{
      width: `${et}%`
    }} aria-hidden="true" /><aside className="no-print fixed right-2.5 sm:right-5 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center select-none" aria-label="Page scroll progress and section navigator"><div className="relative flex items-center justify-center" style={{
        height: `${$}px`,
        width: "24px"
      }}><div className="absolute top-0 bottom-0 w-[2px] rounded-full bg-white/20" /><div className="absolute top-0 w-[2px] rounded-full bg-gradient-to-b from-[#C5A059] via-[#F5E3B8] to-[#C5A059] shadow-[0_0_6px_rgba(245,227,184,0.7)] transition-all duration-100 ease-out" style={{
          height: `${p * $}px`
        }} />{navigation.map((G, I) => {
          const A = I / (navigation.length - 1) * $,
            b = p >= I / (navigation.length - 1),
            R = T === G.id,
            bt = O === G.id;
          return <div className="absolute flex items-center justify-center -translate-x-1/2 left-1/2 group" style={{
            top: `${A}px`
          }} key={G.id}><button type="button" onClick={() => scrollToSection(G.id)} onMouseEnter={() => C(G.id)} onMouseLeave={() => C(null)} aria-label={`Scroll to ${G.label}`} title={G.label} className={`relative flex items-center justify-center rounded-full transition-all duration-300 cursor-pointer ${R ? "h-4 w-4 bg-transparent" : "h-3 w-3 hover:scale-125"}`}><span className={`block rounded-full transition-all duration-300 ${R ? "h-2 w-2 bg-[#F5E3B8] ring-2 ring-gold" : b ? "h-2 w-2 bg-gold shadow-2xs" : "h-1.5 w-1.5 border border-white/40 bg-[#4A1C1C]/80"}`} /></button>{bt && <div className="pointer-events-none absolute right-7 flex items-center rounded-full border border-gold/70 bg-[#3B1414]/95 px-3 py-1 text-gold-foil font-display text-[0.62rem] font-semibold tracking-wider uppercase shadow-lg backdrop-blur-md whitespace-nowrap animate-in fade-in zoom-in-95 duration-150" role="tooltip"><span>{"✦ "}{G.label}</span></div>}</div>;
        })}<div className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-100 ease-out flex items-center justify-center" style={{
          top: `${p * $}px`
        }} aria-hidden="true"><div className="absolute h-7 w-7 rounded-full bg-gold/25 blur-xs animate-ping opacity-60" /><div className="relative flex h-6 w-6 items-center justify-center rounded-full border border-gold/80 bg-gradient-to-br from-[#853737] via-[#692C2C] to-[#431616] shadow-[0_0_12px_rgba(245,227,184,0.85)] ring-1 ring-gold-champagne/60"><span className="absolute -top-1 h-1 w-[1.5px] bg-gold" /><span className="absolute -bottom-1 h-1 w-[1.5px] bg-gold" /><span className="absolute -left-1 h-[1.5px] w-1 bg-gold" /><span className="absolute -right-1 h-[1.5px] w-1 bg-gold" /><span className="h-2 w-2 rounded-full bg-gradient-to-br from-white via-[#F5E3B8] to-gold shadow-sm" /></div></div></div><div className="mt-3.5 flex flex-col items-center"><span className="font-display text-[0.65rem] sm:text-[0.7rem] font-semibold text-gold-champagne tracking-wider tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">{et}{"%"}</span></div></aside></Fragment>;
}
function FallingFlowers() {
  const p = React.useRef(null),
    [S, T] = React.useState(!0),
    f = React.useRef({
      x: -1e3,
      y: -1e3,
      active: !1
    });
  return React.useEffect(() => {
    const O = p.current;
    if (!O) return;
    const C = O.getContext("2d", {
      alpha: !0
    });
    if (!C) return;
    let et,
      $ = 0,
      G = 0,
      I = [],
      A = !0,
      b = !1;
    const R = [];
    let bt = 0;
    if (flowerSprites.forEach(z => {
      const L = new Image();
      L.src = z, L.onload = () => {
        bt++, bt === flowerSprites.length && (b = !0);
      }, R.push(L);
    }), window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      T(!1);
      return;
    }
    function Ct() {
      if (!O) return;
      const z = Math.min(window.devicePixelRatio || 1, 2);
      $ = window.innerWidth, G = window.innerHeight, O.width = Math.floor($ * z), O.height = Math.floor(G * z), O.style.width = `${$}px`, O.style.height = `${G}px`, C?.scale(z, z), se();
    }
    function yt(z) {
      const L = Math.random();
      let H,
        ht = 0,
        it = 24;
      L < .35 ? (H = "jasmine", ht = 0, it = Math.random() * 14 + 22) : L < .6 ? (H = "floret", ht = 2, it = Math.random() * 10 + 16) : L < .8 ? (H = "petal", ht = 3, it = Math.random() * 8 + 14) : L < .92 ? (H = "rose", ht = 1, it = Math.random() * 16 + 28) : (H = "star", it = Math.random() * 3 + 2.5);
      const wt = it / 30;
      return {
        type: H,
        imgIndex: ht,
        x: Math.random() * $,
        y: z !== void 0 ? z : Math.random() * G,
        size: it,
        vy: (Math.random() * .45 + .35) * wt,
        vx: (Math.random() - .5) * .35,
        swaySpeed: Math.random() * .018 + .008,
        swayAmp: Math.random() * .9 + .5,
        swayPhase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - .5) * .016,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: Math.random() * .02 + .01,
        alpha: Math.random() * .3 + .55,
        scaleY: 1
      };
    }
    function se() {
      const z = $ < 768,
        L = $ < 1024,
        H = z ? 22 : L ? 34 : 48;
      I = [];
      for (let ht = 0; ht < H; ht++) I.push(yt());
    }
    function ae(z, L, H, ht, it) {
      z.save(), z.beginPath(), z.translate(L, H);
      const wt = 4,
        Ht = ht * .3;
      let Kt = -Math.PI / 2;
      const Dt = Math.PI / wt;
      z.moveTo(0, -ht);
      for (let w = 0; w < wt; w++) z.lineTo(Math.cos(Kt) * ht, Math.sin(Kt) * ht), Kt += Dt, z.lineTo(Math.cos(Kt) * Ht, Math.sin(Kt) * Ht), Kt += Dt;
      z.closePath(), z.shadowColor = "rgba(216, 189, 138, 0.7)", z.shadowBlur = ht * 2.5, z.fillStyle = `rgba(181, 138, 69, ${it})`, z.fill(), z.restore();
    }
    function Be() {
      if (!C || !A) {
        et = requestAnimationFrame(Be);
        return;
      }
      C.clearRect(0, 0, $, G);
      const z = f.current;
      for (let L = 0; L < I.length; L++) {
        const H = I[L];
        H.swayPhase += H.swaySpeed;
        const ht = Math.sin(H.swayPhase) * H.swayAmp;
        if (H.y += H.vy, H.x += H.vx + ht, H.rot += H.rotSpeed, H.flip += H.flipSpeed, H.scaleY = Math.sin(H.flip), z.active) {
          const it = H.x - z.x,
            wt = H.y - z.y,
            Ht = Math.hypot(it, wt);
          if (Ht < 130 && Ht > 0) {
            const Kt = (130 - Ht) / 130;
            H.x += it / Ht * Kt * 1.5, H.y += wt / Ht * Kt * 1;
          }
        }
        if (H.y > G + 40 && (H.y = -35, H.x = Math.random() * $), H.x < -35 && (H.x = $ + 35), H.x > $ + 35 && (H.x = -35), H.type === "star") {
          const it = .5 + .5 * Math.sin(H.swayPhase * 2);
          ae(C, H.x, H.y, H.size, H.alpha * it);
        } else if (b && H.imgIndex !== void 0) {
          const it = R[H.imgIndex];
          if (it && it.complete && it.naturalWidth > 0) {
            C.save(), C.translate(H.x, H.y), C.rotate(H.rot);
            const wt = Math.max(.15, Math.abs(H.scaleY));
            C.scale(1, wt), C.globalAlpha = H.alpha;
            const Ht = H.size / 2;
            C.drawImage(it, -Ht, -Ht, H.size, H.size), C.restore();
          }
        }
      }
      et = requestAnimationFrame(Be);
    }
    Ct(), window.addEventListener("resize", Ct, {
      passive: !0
    });
    function xe(z) {
      f.current = {
        x: z.clientX,
        y: z.clientY,
        active: !0
      };
    }
    function ge() {
      f.current.active = !1;
    }
    window.addEventListener("mousemove", xe, {
      passive: !0
    }), document.addEventListener("mouseleave", ge);
    function ee() {
      A = !document.hidden;
    }
    return document.addEventListener("visibilitychange", ee), et = requestAnimationFrame(Be), () => {
      cancelAnimationFrame(et), window.removeEventListener("resize", Ct), window.removeEventListener("mousemove", xe), document.removeEventListener("mouseleave", ge), document.removeEventListener("visibilitychange", ee);
    };
  }, [S]), <Fragment><div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true"><div className="absolute -top-[15%] left-[10%] h-[550px] w-[550px] rounded-full bg-gradient-to-br from-gold/18 via-[#853737]/20 to-transparent blur-[90px] will-change-transform" style={{
        animation: "orb-float-1 16s ease-in-out infinite alternate"
      }} /><div className="absolute top-[45%] -right-[10%] h-[600px] w-[600px] rounded-full bg-gradient-to-bl from-[#692C2C]/25 via-gold/14 to-transparent blur-[100px] will-change-transform" style={{
        animation: "orb-float-2 20s ease-in-out infinite alternate"
      }} /><div className="absolute -bottom-[10%] left-[25%] h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-gold/14 via-[#853737]/15 to-transparent blur-[85px] will-change-transform" style={{
        animation: "orb-float-1 18s ease-in-out infinite alternate-reverse"
      }} /></div><canvas ref={p} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 select-none" style={{
      display: S ? "block" : "none"
    }} /></Fragment>;
}
function useReveal() {
  React.useEffect(() => {
    const p = document.querySelectorAll(".royal-jasmine .reveal"),
      S = new IntersectionObserver(T => {
        T.forEach(f => {
          f.isIntersecting && (f.target.classList.add("is-visible"), S.unobserve(f.target));
        });
      }, {
        threshold: .1,
        rootMargin: "0px 0px -40px 0px"
      });
    return p.forEach(T => S.observe(T)), () => S.disconnect();
  }, []);
}
export {Welcome, Couple, Countdown, Celebrations, Gratitude, ScrollRail, FallingFlowers, useReveal};
