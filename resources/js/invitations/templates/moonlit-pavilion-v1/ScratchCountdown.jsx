import { useEffect, useRef, useState } from "react";
import { countdownParts, markCoverage } from "./scratch-logic";
export function ScratchCountdown({ date, foil, label }) {
  const canvas = useRef(null), box = useRef(null);
  const strokes = useRef([]);
  const covered = useRef(/* @__PURE__ */ new Set()), drawing = useRef(false), previous = useRef(null);
  const [revealed, setRevealed] = useState(false), [now, setNow] = useState(Date.now());
  const reveal = () => {
    drawing.current = false;
    setRevealed(true);
  };
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1e3);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    setRevealed(false);
    strokes.current = [];
    covered.current.clear();
  }, [date]);
  useEffect(() => {
    const c = canvas.current, container = box.current;
    if (!c || !container) return;
    const paint = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(rect.width * dpr);
      c.height = Math.round(rect.height * dpr);
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      gradient.addColorStop(0, "#ead7a4");
      gradient.addColorStop(0.33, foil);
      gradient.addColorStop(0.58, "#f2e4bd");
      gradient.addColorStop(1, foil);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, rect.width, rect.height);
      ctx.strokeStyle = "#fff5d955";
      ctx.lineWidth = 1;
      for (let i = -rect.height; i < rect.width; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + rect.height, rect.height);
        ctx.stroke();
      }
      ctx.strokeStyle = "#55401d77";
      ctx.strokeRect(12, 12, rect.width - 24, rect.height - 24);
      ctx.strokeRect(17, 17, rect.width - 34, rect.height - 34);
      ctx.fillStyle = "#49371f";
      ctx.textAlign = "center";
      ctx.font = "26px Georgia";
      ctx.fillText("✧", rect.width / 2, rect.height / 2 - 30);
      ctx.font = "11px Georgia";
      ctx.fillText("SCRATCH TO REVEAL", rect.width / 2, rect.height / 2 + 4);
      ctx.font = "italic 15px Georgia";
      ctx.fillText("a moment worth waiting for", rect.width / 2, rect.height / 2 + 32);
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "#000";
      ctx.fillStyle = "#000";
      ctx.lineWidth = 46;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (const point of strokes.current) {
        const x = point.x * rect.width, y = point.y * rect.height;
        if (point.start) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(container);
    return () => observer.disconnect();
  }, [foil, date]);
  const draw = (e, start = false) => {
    if (revealed || !start && !drawing.current) return;
    const c = canvas.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const point = { x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)), start };
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "#000";
    ctx.fillStyle = "#000";
    ctx.lineWidth = 46;
    ctx.lineCap = "round";
    ctx.beginPath();
    const before = start ? point : previous.current ?? point;
    ctx.moveTo(before.x * rect.width, before.y * rect.height);
    ctx.lineTo(point.x * rect.width, point.y * rect.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(point.x * rect.width, point.y * rect.height, 23, 0, Math.PI * 2);
    ctx.fill();
    strokes.current.push(point);
    markCoverage(covered.current, before, point, rect.width, rect.height);
    previous.current = point;
    if (covered.current.size / (30 * 14) > 0.42) reveal();
  };
  const values = countdownParts(date, now);
  return <div className={`pl-scratch ${revealed ? "is-revealed" : ""}`}><div ref={box} className="pl-scratch-box"><div className="pl-countdown-content" aria-hidden={!revealed}><span className="pl-eyebrow">{values.expired ? "The celebration has begun" : "The palace awaits you"}</span><div className="pl-digits" role="timer" aria-label="Wedding countdown">{values.parts.map((n, i) => <div key={i}><strong>{String(n).padStart(2, "0")}</strong><span>{["Days", "Hours", "Minutes", "Seconds"][i]}</span></div>)}</div><p>{label || "Our wedding day"}</p></div><canvas ref={canvas} role="img" aria-label="Scratch the gold leaf to reveal the wedding countdown" onPointerDown={(e) => {
    if (!e.isPrimary) return;
    drawing.current = true;
    previous.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    draw(e, true);
  }} onPointerMove={(e) => draw(e)} onPointerUp={() => {
    drawing.current = false;
    previous.current = null;
  }} onPointerCancel={() => {
    drawing.current = false;
    previous.current = null;
  }} /></div><button type="button" className="pl-link" onClick={reveal} disabled={revealed}>{revealed ? "Countdown revealed" : "Reveal countdown without scratching"}</button><span className="pl-sr-only" role="status">{revealed ? "Your wedding countdown is revealed." : ""}</span></div>;
}
