import { useCallback, useEffect, useRef, useState } from "react";

const TOP_OFFSET = 80;

export const useScrollSpy = (initialSection = "") => {
  const [activeSection, setActiveSection] = useState(initialSection);
  const sectionRefs = useRef({});
  const bottomTarget = useRef(null);

  useEffect(() => {
    const update = () => {
      const sections = Object.values(sectionRefs.current).filter(Boolean);
      const atBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 1;
      // Several short sections can share the same final scroll position.
      if (atBottom) {
        setActiveSection(
          bottomTarget.current ?? sections.at(-1)?.id ?? initialSection,
        );
        return;
      }
      bottomTarget.current = null;
      const current = sections.findLast(
        (el) => el.getBoundingClientRect().top <= TOP_OFFSET + 1,
      );
      setActiveSection(current?.id ?? initialSection);
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    Object.values(sectionRefs.current).forEach(
      (el) => el && observer.observe(el),
    );
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [initialSection]);

  const scrollToSection = useCallback((id) => {
    const el = sectionRefs.current[id];
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - TOP_OFFSET;
    bottomTarget.current =
      top >= document.documentElement.scrollHeight - window.innerHeight - 1
        ? id
        : null;
    setActiveSection(id);
    window.scrollTo({ top, behavior: "instant" });
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }, []);

  const registerSection = useCallback(
    (id) => (el) => {
      sectionRefs.current[id] = el;
    },
    [],
  );

  return { activeSection, scrollToSection, registerSection };
};
