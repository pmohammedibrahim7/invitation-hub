import React, { useEffect, useRef } from 'react';

/**
 * Noor Bagh Celestial Night Garden Falling Animation:
 * Translucent pearl-white Night Lotus petals, star jasmine florets,
 * shimmering 24K gold leaf flakes, and glowing 8-point celestial Islamic stars.
 * Includes multi-layer 3D parallax depth for smooth cinematic movement.
 */
export function FallingPetals({ theme = 'midnight' }) {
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

    // Particle types tailored for Noor Bagh (Garden of Light beneath the moon)
    const particleTypes = ['night-lotus', 'night-jasmine', 'gold-leaf', 'celestial-star', 'moon-stardust'];
    const count = width < 768 ? 26 : width < 1200 ? 40 : 54;

    const particles = Array.from({ length: count }, (_, i) => {
      const type =
        i % 5 === 0
          ? 'celestial-star'
          : i % 4 === 0
          ? 'night-jasmine'
          : i % 3 === 0
          ? 'night-lotus'
          : i % 2 === 0
          ? 'gold-leaf'
          : 'moon-stardust';

      // 3D Parallax layers: 0 (distant/slow), 1 (mid), 2 (foreground/fast)
      const depthLayer = i % 3;
      const speedMult = depthLayer === 0 ? 0.6 : depthLayer === 1 ? 1.0 : 1.45;
      const sizeMult = depthLayer === 0 ? 0.75 : depthLayer === 1 ? 1.0 : 1.3;

      return {
        type,
        depthLayer,
        x: Math.random() * width,
        y: Math.random() * height - height,
        size: (type === 'celestial-star' ? 3.5 + Math.random() * 4.5 : 12 + Math.random() * 15) * sizeMult,
        vy: (0.55 + Math.random() * 0.85) * speedMult,
        vx: (Math.random() - 0.5) * 0.3 * speedMult,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.012 + Math.random() * 0.018,
        swayAmp: (0.7 + Math.random() * 1.5) * speedMult,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.024,
        flip: Math.random() * Math.PI,
        flipSpeed: 0.018 + Math.random() * 0.025,
        opacity: (0.35 + Math.random() * 0.45) * (depthLayer === 0 ? 0.7 : depthLayer === 1 ? 0.9 : 1.0),
        pulse: Math.random() * Math.PI * 2,
      };
    });

    // Helper: White Night Lotus Petal (curved, translucent with gold gradient tip)
    const drawNightLotus = (size, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size * 0.65, -size * 0.5, size * 0.75, size * 0.55, 0, size * 0.9);
      ctx.bezierCurveTo(-size * 0.75, size * 0.55, -size * 0.65, -size * 0.5, 0, -size);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, -size, 0, size);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#faf6eb');
      grad.addColorStop(0.75, '#f0e4c6');
      grad.addColorStop(1, '#d8ba78');
      ctx.fillStyle = grad;
      ctx.fill();

      // Soft moonlight border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // Central delicate translucent spine
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.8);
      ctx.lineTo(0, size * 0.75);
      ctx.strokeStyle = 'rgba(216, 186, 120, 0.5)';
      ctx.lineWidth = 0.5;
      ctx.stroke();

      ctx.restore();
    };

    // Helper: Royal 24K Gold Leaf / Flake
    const drawGoldLeaf = (size, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size * 0.55, -size * 0.4, size * 0.5, size * 0.45, 0, size * 0.85);
      ctx.bezierCurveTo(-size * 0.5, size * 0.45, -size * 0.55, -size * 0.4, 0, -size);
      ctx.closePath();

      const grad = ctx.createLinearGradient(-size * 0.4, -size, size * 0.4, size);
      grad.addColorStop(0, '#fff4d4');
      grad.addColorStop(0.4, '#dfba73');
      grad.addColorStop(0.8, '#b89243');
      grad.addColorStop(1, '#8e6b24');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 245, 215, 0.85)';
      ctx.lineWidth = 0.7;
      ctx.stroke();

      ctx.restore();
    };

    // Helper: Star-shaped Night Jasmine Blossom
    const drawNightJasmine = (size, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      const petals = 5;
      for (let i = 0; i < petals; i++) {
        ctx.rotate((Math.PI * 2) / petals);
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.45, size * 0.2, size * 0.45, 0, 0, Math.PI * 2);
        const grad = ctx.createLinearGradient(0, -size, 0, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.65, '#fdfaf2');
        grad.addColorStop(1, '#dfba73');
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Golden center pip
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = '#dfba73';
      ctx.fill();

      ctx.restore();
    };

    // Helper: Glowing 8-pointed Celestial Islamic Star
    const drawCelestialStar = (size, opacity, pulseVal) => {
      ctx.save();
      const currentSize = size * (0.85 + Math.sin(pulseVal) * 0.25);
      ctx.globalAlpha = Math.min(1, opacity * (0.8 + Math.sin(pulseVal) * 0.3));

      // Ambient radial halo
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, currentSize * 2.2);
      halo.addColorStop(0, 'rgba(250, 238, 209, 0.7)');
      halo.addColorStop(0.4, 'rgba(223, 186, 115, 0.3)');
      halo.addColorStop(1, 'rgba(223, 186, 115, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, currentSize * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // 8-point geometric star
      ctx.beginPath();
      const points = 8;
      for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 === 0 ? currentSize : currentSize * 0.38;
        const angle = (i * Math.PI) / points;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const starGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, currentSize);
      starGrad.addColorStop(0, '#ffffff');
      starGrad.addColorStop(0.5, '#faeed1');
      starGrad.addColorStop(1, '#dfba73');
      ctx.fillStyle = starGrad;
      ctx.fill();

      ctx.restore();
    };

    // Helper: Crescent Moon Stardust
    const drawMoonStardust = (size, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity * 0.85;

      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, '#faeed1');
      grad.addColorStop(1, 'rgba(223, 186, 115, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    // Main animation loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        // Update positions with sway and flutter
        p.swayPhase += p.swaySpeed;
        p.pulse += 0.035;
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
        p.rot += p.rotSpeed;
        p.flip += p.flipSpeed;

        // Wrap around screen edges
        if (p.y > height + 40) {
          p.y = -30;
          p.x = Math.random() * width;
        }
        if (p.x < -40) p.x = width + 30;
        if (p.x > width + 40) p.x = -30;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(Math.cos(p.flip), 1);

        if (p.type === 'night-lotus') {
          drawNightLotus(p.size, p.opacity);
        } else if (p.type === 'gold-leaf') {
          drawGoldLeaf(p.size, p.opacity);
        } else if (p.type === 'night-jasmine') {
          drawNightJasmine(p.size, p.opacity);
        } else if (p.type === 'celestial-star') {
          drawCelestialStar(p.size, p.opacity, p.pulse);
        } else {
          drawMoonStardust(p.size * 0.45, p.opacity);
        }

        ctx.restore();
      });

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
        zIndex: 4,
      }}
    />
  );
}

export default FallingPetals;
