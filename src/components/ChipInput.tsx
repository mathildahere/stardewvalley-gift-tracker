"use client";

import { useState, useRef, useCallback } from "react";

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export default function ChipInput({
  chips,
  onChange,
  placeholder,
  suggestions,
}: {
  chips: string[];
  onChange: (chips: string[]) => void;
  placeholder: string;
  suggestions: string[];
}) {
  const [input, setInput] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = input.trim()
    ? suggestions.filter(
        (s) =>
          s.toLowerCase().includes(input.toLowerCase()) &&
          !chips.includes(s)
      )
    : [];

  const addChip = useCallback(
    (value: string) => {
      if (!chips.includes(value)) {
        onChange([...chips, value]);
      }
      setInput("");
      setShowSuggestions(false);
      inputRef.current?.focus();
    },
    [chips, onChange]
  );

  const removeChip = useCallback(
    (value: string) => {
      onChange(chips.filter((c) => c !== value));
    },
    [chips, onChange]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && filtered.length > 0) {
      e.preventDefault();
      addChip(filtered[0]);
    } else if (e.key === "Backspace" && input === "" && chips.length > 0) {
      removeChip(chips[chips.length - 1]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  return (
    <div className="relative">
      <div
        className="flex items-center gap-1 flex-wrap px-2 py-1 bg-surface-warm border border-border rounded-lg text-sm min-w-0 sm:min-w-[180px] focus-within:ring-2 focus-within:ring-accent/30 focus-within:border-accent/50 cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        <SearchIcon className="text-muted shrink-0" />
        {chips.map((chip) => (
          <span
            key={chip}
            className="inline-flex items-center gap-0.5 bg-accent/10 text-accent text-xs font-medium px-1.5 py-0.5 rounded-md"
          >
            {chip}
            <button
              onClick={(e) => {
                e.stopPropagation();
                removeChip(chip);
              }}
              className="hover:text-pref-hate-text cursor-pointer leading-none"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          onKeyDown={handleKeyDown}
          placeholder={chips.length === 0 ? placeholder : ""}
          className="flex-1 min-w-[60px] bg-transparent outline-none placeholder:text-muted text-sm py-0.5"
        />
        {chips.length > 0 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onChange([]);
              setInput("");
              inputRef.current?.focus();
            }}
            className="text-muted hover:text-pref-hate-text text-xs cursor-pointer shrink-0 px-0.5"
            title="Clear all"
          >
            ✕
          </button>
        )}
      </div>

      {showSuggestions && filtered.length > 0 && (
        <div className="absolute z-40 top-full left-0 right-0 mt-1 bg-surface border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {filtered.slice(0, 8).map((s) => (
            <button
              key={s}
              onMouseDown={(e) => {
                e.preventDefault();
                addChip(s);
              }}
              className="w-full px-3 py-1.5 text-left text-sm hover:bg-surface-hover transition-colors cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
