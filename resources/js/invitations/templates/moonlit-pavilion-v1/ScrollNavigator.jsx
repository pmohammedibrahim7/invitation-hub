import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';

export function ScrollNavigator({ sections = [] }) {
  const [scrollPercent, setScrollPercent] = useState(0);
  const [activeSection, setActiveSection] = useState('welcome');
  const [showBackToTop, setShowBackToTop] = useState(false);

  const navItems = [
    { id: 'welcome', label: 'Welcome' },
    { id: 'couple', label: 'The Couple' },
    { id: 'countdown', label: 'Countdown' },
    { id: 'celebrations', label: 'Events' },
  ].filter(item => (item.id !== 'countdown' || sections.some(s => s.type === 'countdown')) &&
    (item.id !== 'celebrations' || sections.some(s => ['event','nikah','walima','reception'].includes(s.type))));

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const percent = docHeight > 0 ? Math.min(100, Math.round((scrollY / docHeight) * 100)) : 0;
      setScrollPercent(percent);
      setShowBackToTop(scrollY > 400);

      // Detect active section
      for (let i = navItems.length - 1; i >= 0; i--) {
        const el = document.getElementById(navItems[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.45) {
            setActiveSection(navItems[i].id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Right-Side Fixed Progress Bar & Section Navigator */}
      <aside
        className="av-scroll-navigator"
        aria-label="Page scroll progress and section navigator"
      >
        <div className="av-nav-track">
          <div
            className="av-nav-fill"
            style={{ height: `${scrollPercent}%` }}
            aria-hidden="true"
          />
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`av-nav-dot ${activeSection === item.id ? 'is-active' : ''}`}
              onClick={() => scrollToSection(item.id)}
              aria-label={`Scroll to ${item.label}`}
              title={item.label}
            >
              <span className="av-nav-tooltip">{item.label}</span>
            </button>
          ))}
        </div>
        <span className="av-scroll-percent">{scrollPercent}%</span>
      </aside>

      {/* Floating Back-to-Top Button */}
      {showBackToTop && (
        <button
          type="button"
          className="av-back-to-top"
          onClick={scrollToTop}
          aria-label="Back to top"
          title="Back to top"
        >
          <ArrowUp size={16} />
        </button>
      )}
    </>
  );
}

export default ScrollNavigator;
