"use client";

import { useEffect, useRef } from "react";
import { Preference } from "@/types";

const OPTIONS: { value: Preference | null; label: string; colorClass: string }[] = [
  { value: "love", label: "Love", colorClass: "text-pref-love-text bg-pref-love" },
  { value: "like", label: "Like", colorClass: "text-pref-like-text bg-pref-like" },
  { value: "neutral", label: "Neutral", colorClass: "text-pref-neutral-text bg-pref-neutral" },
  { value: "dislike", label: "Dislike", colorClass: "text-pref-dislike-text bg-pref-dislike" },
  { value: "hate", label: "Hate", colorClass: "text-pref-hate-text bg-pref-hate" },
  { value: null, label: "Clear", colorClass: "text-muted" },
];

export default function PreferenceMenu({
  x,
  y,
  currentPref,
  onSelect,
  onClose,
}: {
  x: number;
  y: number;
  currentPref: Preference | null;
  onSelect: (pref: Preference | null) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  useEffect(() => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      ref.current.style.left = `${x - rect.width}px`;
    }
    if (rect.bottom > window.innerHeight) {
      ref.current.style.top = `${y - rect.height}px`;
    }
  }, [x, y]);

  return (
    <div
      ref={ref}
      className="fixed z-50 bg-surface border border-border rounded-xl shadow-lg py-1 animate-scale-in min-w-[140px]"
      style={{ left: x, top: y }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-3 py-1.5 text-[10px] text-muted uppercase tracking-wider border-b border-border">
        Preference
      </div>
      {OPTIONS.map((opt) => (
        <button
          key={opt.label}
          onClick={() => onSelect(opt.value)}
          className={`w-full px-3 py-1.5 text-left text-sm flex items-center gap-2 hover:bg-surface-hover transition-colors cursor-pointer ${
            currentPref === opt.value ? "bg-surface-warm" : ""
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              opt.value ? opt.colorClass : "bg-border"
            }`}
          />
          <span className="text-foreground">{opt.label}</span>
          {currentPref === opt.value && (
            <span className="ml-auto text-accent text-xs">✓</span>
          )}
        </button>
      ))}
    </div>
  );
}
