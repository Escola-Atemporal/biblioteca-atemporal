"use client";

import { useEffect, useRef, useState } from "react";

type Section = { id: string; label: string };

export default function TrailNavigation({ sections, label, className }: {
  sections: Section[]; label: string; className: string;
}) {
  const [current, setCurrent] = useState("");
  const [enhanced, setEnhanced] = useState(false);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    setEnhanced(true);
    const targets = sections.flatMap(section => {
      const node = document.getElementById(section.id);
      return node ? [node] : [];
    });
    // Cache section positions when layout changes. Scrolling only reads the window offset.
    let starts: { id: string; top: number }[] = [];
    let selected = "";
    function update() {
      const offset = window.scrollY + 2;
      const id = starts.filter(section => section.top <= offset).at(-1)?.id ?? "";
      if (id !== selected) { selected = id; setCurrent(id); }
    }
    function measure() {
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      starts = targets.map(target => {
        const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        const top = target.getBoundingClientRect().top + window.scrollY;
        return { id: target.id, top: top - Math.max(nav.current?.offsetHeight ?? 0, margin + padding) };
      }).sort((a, b) => a.top - b.top);
      update();
    }
    const observer = new ResizeObserver(measure);
    targets.forEach(target => observer.observe(target));
    if (nav.current) {
      observer.observe(nav.current);
      const main = nav.current.closest("main");
      if (main) observer.observe(main);
    }
    measure();
    window.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener("scroll", update); };
  }, [sections]);

  return <nav ref={nav} className={className + " trail-navigation"} aria-label={label} data-enhanced={enhanced}>
    <div className="learning-wrap">
      <label className="trail-section-picker">Nesta trilha
        <select value={current} onChange={event => {
          const id = event.target.value;
          if (id) { setCurrent(id); window.location.hash = id; }
        }}>
          <option value="" disabled>Escolha uma seção</option>
          {sections.map(section => <option key={section.id} value={section.id}>{section.label}</option>)}
        </select>
      </label>
      {sections.map(section => <a key={section.id} href={"#" + section.id}
        aria-current={current === section.id ? "location" : undefined}>{section.label}</a>)}
    </div>
  </nav>;
}
