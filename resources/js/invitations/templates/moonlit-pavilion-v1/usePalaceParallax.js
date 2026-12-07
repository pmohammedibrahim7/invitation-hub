import { useEffect } from "react";
import "./palace-parallax.css";
export function usePalaceParallax(hero, enabled) {
  useEffect(() => {
    const element = hero.current;
    if (!enabled || !element) return;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const configure = () => {
      element.toggleAttribute("data-parallax-active", !reducedMotion.matches);
    };
    configure();
    reducedMotion.addEventListener("change", configure);
    return () => {
      reducedMotion.removeEventListener("change", configure);
      element.removeAttribute("data-parallax-active");
    };
  }, [hero, enabled]);
}
