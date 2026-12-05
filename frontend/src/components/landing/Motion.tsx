"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Semua gerak landing ada di sini; tidak dijalankan bila pengguna memilih reduced motion.
export function Motion({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(scope);
      gsap.timeline()
        .from(q("[data-char]"), { opacity: 0, duration: 0.01, stagger: 0.028 })
        .from(q("[data-hero]"), { opacity: 0, y: 28, duration: 0.9, ease: "elastic.out(1, 0.75)", stagger: 0.08 }, "-=0.35");

      gsap.set(q("[data-reveal]"), { opacity: 0, y: 48, scale: 0.97 });
      ScrollTrigger.batch(q("[data-reveal]"), {
        start: "top 88%",
        once: true,
        onEnter: (items) => gsap.to(items, { opacity: 1, y: 0, scale: 1, duration: 1, ease: "back.out(1.5)", stagger: 0.09, overwrite: true }),
      });

      const loop = gsap.to(q("[data-marquee]"), { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
      const band = q("[data-band]")[0];
      const pause = () => loop.pause();
      const play = () => loop.paused(stopped);
      const toggle = q("[data-pause]")[0] as HTMLButtonElement | undefined;
      let stopped = false;
      const onToggle = () => {
        stopped = !stopped;
        if (toggle) toggle.textContent = stopped ? "Jalankan animasi" : "Jeda animasi";
        loop.paused(stopped);
      };
      if (toggle) toggle.hidden = false;
      toggle?.addEventListener("click", onToggle);
      band?.addEventListener("pointerenter", pause);
      band?.addEventListener("pointerleave", play);

      gsap.from(q("[data-wordmark]"), { yPercent: 60, ease: "none", scrollTrigger: { trigger: q("footer")[0], start: "top bottom", end: "clamp(bottom bottom)", scrub: 0.6 } });

      return () => {
        if (toggle) toggle.hidden = true;
        toggle?.removeEventListener("click", onToggle);
        band?.removeEventListener("pointerenter", pause);
        band?.removeEventListener("pointerleave", play);
      };
    });
  }, { scope });
  return <div ref={scope}>{children}</div>;
}

// Teks dipecah per huruf untuk efek ketik; kata tetap utuh saat melipat baris.
export function Typed({ text }: { text: string }) {
  return (
    <span aria-hidden>
      {text.split(" ").map((word, i) => (
        <span key={i}>
          {i > 0 && " "}
          <span className="inline-block whitespace-nowrap">{[...word].map((c, j) => <span key={j} data-char>{c}</span>)}</span>
        </span>
      ))}
    </span>
  );
}
