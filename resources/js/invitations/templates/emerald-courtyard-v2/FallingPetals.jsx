import React, { useEffect, useRef } from 'react';

/**
 * Full-page falling leaves, petals, and golden stars animation on fixed HTML5 canvas.
 * Perfectly themed to emerald green and gold palette, raining across the entire page.
 */
export function FallingPetals({ theme = 'emerald' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isReduced) return;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Particle types: 'emerald-leaf', 'gold-leaf', 'jasmine-floret', 'rose-petal', 'gold-star'
    const particleTypes = ['emerald-leaf', 'gold-leaf', 'jasmine-floret', 'rose-petal', 'gold-star'];
    const count = width < 768 ? 24 : width < 1200 ? 38 : 50;

    const particles = Array.from({ length: count }, (_, i) => {
      const type =
        i % 5 === 0
          ? 'gold-star'
          : i % 4 === 0
          ? 'jasmine-floret'
          : i % 3 === 0
          ? 'rose-petal'
          : i % 2 === 0
          ? 'gold-leaf'
          : 'emerald-leaf';

      return {
        type,
        x: Math.random() * width,
        y: Math.random() * height - height,
        size: type === 'gold-star' ? 3 + Math.random() * 4 : 14 + Math.random() * 16,
        vy: 0.6 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.35,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.015 + Math.random() * 0.02,
        swayAmp: 0.8 + Math.random() * 1.4,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        flip: Math.random() * Math.PI,
        flipSpeed: 0.02 + Math.random() * 0.03,
        opacity: 0.35 + Math.random() * 0.45,
      };
    });

    // Helper drawing functions
    const drawLeaf = (size, isGold, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      // Curved leaf path
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size * 0.6, -size * 0.5, size * 0.6, size * 0.4, 0, size);
      ctx.bezierCurveTo(-size * 0.6, size * 0.4, -size * 0.6, -size * 0.5, 0, -size);
      ctx.closePath();

      if (isGold) {
        const grad = ctx.createLinearGradient(-size * 0.5, -size, size * 0.5, size);
        grad.addColorStop(0, '#f9e7b9');
        grad.addColorStop(0.5, '#c5a059');
        grad.addColorStop(1, '#9b7634');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = '#fff0c7';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      } else {
        const grad = ctx.createLinearGradient(-size * 0.5, -size, size * 0.5, size);
        grad.addColorStop(0, '#295f4e');
        grad.addColorStop(0.5, '#1b493a');
        grad.addColorStop(1, '#113529');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = '#c5a059';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // Center leaf vein
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.85);
      ctx.lineTo(0, size * 0.85);
      ctx.strokeStyle = isGold ? '#ffe49e' : '#c5a05988';
      ctx.lineWidth = 0.7;
      ctx.stroke();

      ctx.restore();
    };

    const drawPetal = (size, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size * 0.7, -size * 0.6, size * 0.8, size * 0.5, 0, size * 0.8);
      ctx.bezierCurveTo(-size * 0.8, size * 0.5, -size * 0.7, -size * 0.6, 0, -size);
      ctx.closePath();

      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, size);
      grad.addColorStop(0, '#fffbf0');
      grad.addColorStop(0.6, '#f3dfb2');
      grad.addColorStop(1, '#c5a059');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    };

    const drawJasmine = (size, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      const petals = 5;
      for (let i = 0; i < petals; i++) {
        ctx.rotate((Math.PI * 2) / petals);
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.45, size * 0.22, size * 0.45, 0, 0, Math.PI * 2);
        const grad = ctx.createLinearGradient(0, -size, 0, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.7, '#f7edd2');
        grad.addColorStop(1, '#dfbf7b');
        ctx.fillStyle = grad;
        ctx.fill();
      }
      // Yellow-gold pistil center
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = '#dfaf4e';
      ctx.fill();
      ctx.restore();
    };

    const drawStar = (size, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = '#ffeaaf';
      ctx.shadowColor = '#c5a059';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.lineTo(size, 0);
        ctx.lineTo(size * 0.2, size * 0.2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.swayPhase += p.swaySpeed;
        p.rot += p.rotSpeed;
        p.flip += p.flipSpeed;

        const sway = Math.sin(p.swayPhase) * p.swayAmp;
        p.x += p.vx + sway * 0.3;
        p.y += p.vy;

        // Wrap around horizontally & vertically
        if (p.y > height + 40) {
          p.y = -35;
          p.x = Math.random() * width;
        }
        if (p.x < -40) p.x = width + 30;
        if (p.x > width + 40) p.x = -30;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        // 3D tumbling effect
        const scaleY = Math.max(0.2, Math.abs(Math.sin(p.flip)));
        ctx.scale(1, scaleY);

        if (p.type === 'emerald-leaf') {
          drawLeaf(p.size, false, p.opacity);
        } else if (p.type === 'gold-leaf') {
          drawLeaf(p.size, true, p.opacity);
        } else if (p.type === 'jasmine-floret') {
          drawJasmine(p.size, p.opacity);
        } else if (p.type === 'rose-petal') {
          drawPetal(p.size, p.opacity);
        } else if (p.type === 'gold-star') {
          drawStar(p.size, p.opacity);
        }

        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="av-falling-canvas"
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 12,
      }}
    />
  );
}

export default FallingPetals;
