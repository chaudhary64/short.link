import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function useLandingMotion(page) {
  useGSAP(() => {
    const root = page.current;
    const find = gsap.utils.selector(root);
    const seen = new Set();
    const media = gsap.matchMedia();

    media.add({
      desktop: "(min-width: 960px)",
      mobile: "(max-width: 959px)",
      reduce: "(prefers-reduced-motion: reduce)",
    }, ({ conditions: { mobile, reduce } }) => {
      if (reduce) {
        seen.add(root);
        return;
      }

      const defaults = {
        ease: "power3.out", duration: mobile ? 0.38 : 0.55,
        clearProps: "opacity,transform",
      };
      const rise = { opacity: 0, y: mobile ? 8 : 16 };
      // Let Chrome rasterize desktop artwork as it nears the viewport.
      // Fully transparent panels defer that work until the first moving frame.
      const panel = mobile
        ? { opacity: 0, y: 10, duration: 0.48 }
        : { y: 20, duration: 0.75 };
      const stagger = mobile ? 0.05 : 0.08;
      const animations = new Map();
      const deadlines = new Set();
      let entryFrame;

      // GSAP smooths long frame gaps by slowing its clock. Don't let a
      // throttled tab stretch a one-shot reveal over several seconds.
      function limitDuration(tl) {
        const timer = setTimeout(() => {
          deadlines.delete(timer);
          if (tl.progress() < 1) tl.progress(1);
        }, tl.duration() * 1000 + 100);
        deadlines.add(timer);
      }

      function heading(tl, element, duration = 0.6) {
        if (mobile) {
          tl.from(element, rise, 0);
          return;
        }
        const words = Array.from(element.querySelectorAll(".l-word"));
        // Words sharing a baseline rise together, regardless of line wrapping.
        const rows = words.map(word => word.offsetTop);
        const lines = [...new Set(rows)];
        tl.from(words.map(word => word.firstElementChild), {
          yPercent: 115, duration, ease: "expo.out",
          stagger: i => lines.indexOf(rows[i]) * stagger,
        }, 0);
      }

      if (!seen.has(root) && !window.location.hash && window.scrollY < 2) {
        const entry = gsap.timeline({ defaults, paused: true });
        animations.set(find("#shorten")[0], entry);
        const nav = root.closest(".l-home")?.querySelector(".m-nav");
        if (nav) entry.from(nav, { y: -6, opacity: 0.55, duration: 0.4 }, 0);
        heading(entry, find(".l-h1")[0], 0.75);
        entry.from(find(".l-hero .l-lead"), { ...rise, y: mobile ? 8 : 14 }, 0.1)
          .from(find(".l-shorten-card, .l-hero-actions"), { y: 5, duration: 0.5 }, 0.16);
        const note = find(".l-shorten-note");
        if (note.length) entry.from(note, { opacity: 0, duration: 0.4 }, 0.22);
        // Individual translate leaves the ticket's CSS rotation and hover intact.
        entry.from(find(".l-samples > *"), {
          translate: mobile ? "0px 8px" : "0px 18px", opacity: 0,
          stagger: mobile ? 0 : 0.09, duration: mobile ? 0.45 : 0.8,
          clearProps: "translate,opacity",
        }, 0.24).from(find(".l-strip"), { ...rise, duration: 0.45 }, mobile ? 0.28 : 0.4);
        // Don't count time spent mounting React and measuring the page as
        // elapsed animation time on a cold load.
        limitDuration(entry);
        entryFrame = requestAnimationFrame(() => {
          if (entry.progress() < 1) entry.play();
        });
      }
      seen.add(root);

      // Separate illustrations from copy so stacked layouts don't finish
      // their demos below the viewport.
      function reveal(selector, build, start = 85) {
        const trigger = find(selector)[0];
        if (!trigger || seen.has(trigger)) return;
        if (trigger.getBoundingClientRect().top < innerHeight * 0.65) {
          seen.add(trigger);
          return;
        }
        const tl = gsap.timeline({ defaults, paused: true });
        build(tl, gsap.utils.selector(trigger));
        animations.set(trigger, tl);
        ScrollTrigger.create({
          trigger, animation: tl, start: "clamp(top " + (mobile ? 90 : start) + "%)",
          once: true,
          onEnter: self => {
            seen.add(trigger);
            if (self.getVelocity() > 3000) tl.progress(1);
            else limitDuration(tl);
          },
          // fastScrollEnd can rewind a one-shot reveal on a fast upward exit.
          onLeave: () => tl.progress(1),
          onLeaveBack: () => tl.progress(1),
        });
      }

      function copy(tl, select) {
        heading(tl, select("h2")[0]);
        tl.from(select(".l-lead, .l-head-side, .l-text-link"), { ...rise, stagger }, stagger);
      }

      reveal(".l-gap-copy", (tl, select) => {
        heading(tl, select("h2")[0]);
        tl.from(select(".l-gap-picker, .l-gap-description"), { ...rise, stagger }, 0.09);
      });
      reveal(".l-scene", tl => tl.from(find(".l-scene"), panel), 98);
      reveal(".l-steps-copy", copy);
      reveal(".l-guest", (tl, select) => {
        const [guest, saved] = select(".l-guest-card");
        tl.from(guest, { ...rise, duration: 0.5 });
        if (!mobile) {
          const [curve, tip] = select(".l-guest-arrow path");
          const length = curve.getTotalLength();
          tl.fromTo(curve, { strokeDasharray: length, strokeDashoffset: length }, {
            strokeDashoffset: 0, duration: 0.45, ease: "power2.inOut",
            clearProps: "strokeDasharray,strokeDashoffset",
          }, 0.28).from(tip, { opacity: 0, duration: 0.15 }, 0.62);
        }
        tl.from(saved, { ...rise, duration: 0.5 }, mobile ? 0.1 : 0.58)
          .from(find(".l-steps-actions"), { opacity: 0.5 }, mobile ? 0.15 : 0.68);
      }, 80);

      reveal("#hop .l-head", copy);
      reveal(".l-flight", (tl, select) => {
        tl.from(select(".l-flight-link"), { opacity: 0, duration: 0.35 });
        if (!mobile) {
          tl.from(select(".flight-wide .l-flight-plane"), {
            offsetDistance: "0%", duration: 1.1, ease: "power2.inOut",
            clearProps: "offsetDistance",
          }, 0.12);
        }
        tl.from(select(".l-flight-page"), { opacity: 0, duration: 0.45 }, mobile ? 0.1 : 0.82);
      }, 75);

      reveal("#analytics .l-head", copy);
      reveal(".l-report", (tl, select) => {
        tl.from(find(".l-report"), { ...panel, duration: mobile ? 0.48 : 0.65 })
          .from(select(".l-report-stats > div"), { ...rise, stagger: 0.06 }, 0.12);
        if (mobile) return;
        tl.fromTo(select(".l-trend-plot svg"), { clipPath: "inset(0% 100% 0% 0%)" }, {
          clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, clearProps: "clipPath",
        }, 0.22)
          .from(select(".l-geo svg g"), { opacity: 0, stagger: 0.06 }, 0.36)
          .from(select(".l-report-rows > *"), { opacity: 0, stagger: 0.06 }, 0.42);
      }, 98);

      reveal(".l-dev-cols", (tl, select) => {
        copy(tl, select);
        tl.from(select(".l-dev-console"), { ...rise, duration: mobile ? 0.42 : 0.6 }, 0.16)
          .from(select(".l-dev-toolbar"), { opacity: 0.5 }, 0.24);
      });
      reveal(".l-faq-aside", copy, 88);
      reveal(".l-faq-list", (tl, select) => {
        tl.from(select(".l-faq-item"), {
          opacity: 0, y: 8, ease: "power2.out", duration: 0.4, stagger: 0.05,
        });
      }, 88);
      reveal(".l-close", (tl, select) => {
        heading(tl, select("h2")[0], 0.75);
        tl.from(select(".l-close-note, .l-btn, .l-close-points"), { ...rise, stagger }, 0.1);
        // Keep the full-width masked landscape static on desktop. Only the
        // foreground pin needs to move, leaving the photograph in the page layer.
        if (mobile) tl.from(select(".l-close-scene"), panel, 0.15);
        tl.from(select(".l-close-pin"), { opacity: 0, duration: 0.4 }, mobile ? 0.3 : 0.56);
      });

      // Finish keyboard jumps immediately. Pointer focus precedes click, so
      // moving a control then can put the release outside its hit area.
      const finish = event => {
        if (event.type === "focusin" && !event.target.matches(":focus-visible")) return;
        for (const [trigger, tl] of animations) {
          if (trigger.contains(event.target) && tl.progress() < 1) {
            seen.add(trigger);
            tl.progress(1);
          }
        }
      };
      root.addEventListener("focusin", finish);
      root.addEventListener("click", finish);
      // FAQ and trace expansion can move later sections. Refresh after the
      // layout settles, rather than measuring every frame of the accordion.
      let refreshTimer;
      let height = root.offsetHeight;
      const resize = new ResizeObserver(() => {
        if (root.offsetHeight === height) return;
        height = root.offsetHeight;
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          // A global refresh resets scroll position mid-anchor navigation.
          for (const [trigger, tl] of animations) {
            if (!seen.has(trigger)) tl.scrollTrigger?.refresh();
          }
        }, 120);
      });
      resize.observe(root);
      return () => {
        cancelAnimationFrame(entryFrame);
        deadlines.forEach(timer => clearTimeout(timer));
        root.removeEventListener("focusin", finish);
        root.removeEventListener("click", finish);
        resize.disconnect();
        clearTimeout(refreshTimer);
      };
    });
    return () => media.revert();
  }, { scope: page });
}
