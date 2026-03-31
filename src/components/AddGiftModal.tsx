"use client";

import { useState, useCallback } from "react";
import { Preference, WikiGiftResult } from "@/types";

const PREF_OPTIONS: { value: Preference; label: string; bg: string; text: string }[] = [
  { value: "love", label: "L", bg: "bg-pref-love", text: "text-pref-love-text" },
  { value: "like", label: "K", bg: "bg-pref-like", text: "text-pref-like-text" },
  { value: "neutral", label: "N", bg: "bg-pref-neutral", text: "text-pref-neutral-text" },
  { value: "dislike", label: "D", bg: "bg-pref-dislike", text: "text-pref-dislike-text" },
  { value: "hate", label: "H", bg: "bg-pref-hate", text: "text-pref-hate-text" },
];

const PREF_FULL: Record<Preference, string> = {
  love: "Love",
  like: "Like",
  neutral: "Neutral",
  dislike: "Dislike",
  hate: "Hate",
};

export default function AddGiftModal({
  existingGifts,
  villagers,
  onAdd,
  onClose,
}: {
  existingGifts: string[];
  villagers: string[];
  onAdd: (gift: string, preferences: Record<string, Preference>) => void;
  onClose: () => void;
}) {
  const [giftName, setGiftName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [preferences, setPreferences] = useState<Record<string, Preference>>({});
  const [fetched, setFetched] = useState(false);

  const titleCase = (s: string) =>
    s
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");

  const fetchFromWiki = useCallback(async () => {
    if (!giftName.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/wiki?gift=${encodeURIComponent(giftName.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to fetch from wiki");
        setFetched(true);
        setLoading(false);
        return;
      }
      const result = data as WikiGiftResult;
      setPreferences(result.villagerPreferences);
      setFetched(true);
    } catch {
      setError("Network error. You can still set preferences manually.");
      setFetched(true);
    }
    setLoading(false);
  }, [giftName]);

  const setPref = (villager: string, pref: Preference) => {
    setPreferences((prev) => ({ ...prev, [villager]: pref }));
  };

  const handleAdd = () => {
    const name = titleCase(giftName.trim());
    if (!name) return;
    if (existingGifts.map((g) => g.toLowerCase()).includes(name.toLowerCase())) {
      setError(`"${name}" already exists in your tracker.`);
      return;
    }
    onAdd(name, preferences);
  };

  return (
    <div
      className="fixed inset-0 bg-black/20 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-base font-semibold">Add New Gift</h2>
          <p className="text-xs text-muted mt-0.5">
            Fetch preferences from the wiki, then adjust as needed
          </p>
        </div>

        <div className="px-5 py-3 border-b border-border">
          <div className="flex gap-2">
            <input
              type="text"
              value={giftName}
              onChange={(e) => {
                setGiftName(e.target.value);
                setFetched(false);
                setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") fetchFromWiki();
              }}
              placeholder="e.g. Pumpkin, Diamond, Coffee..."
              className="flex-1 px-3 py-2 bg-surface-warm border border-border rounded-lg text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50"
              autoFocus
            />
            <button
              onClick={fetchFromWiki}
              disabled={loading || !giftName.trim()}
              className="px-4 py-2 bg-accent text-white text-sm rounded-lg hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? "Fetching..." : "Fetch Wiki"}
            </button>
          </div>
          {error && <p className="text-xs text-pref-dislike-text mt-2">{error}</p>}
        </div>

        {fetched && (
          <div className="flex-1 overflow-y-auto px-5 py-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-muted uppercase tracking-wider">
                Villager preferences
              </span>
              <div className="flex gap-1">
                {PREF_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      const all: Record<string, Preference> = {};
                      villagers.forEach((v) => (all[v] = opt.value));
                      setPreferences(all);
                    }}
                    className={`text-[10px] px-1.5 py-0.5 rounded ${opt.bg} ${opt.text} hover:opacity-80 transition-opacity cursor-pointer`}
                    title={`Set all to ${PREF_FULL[opt.value]}`}
                  >
                    All {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {villagers.map((v) => {
                const pref = preferences[v];
                return (
                  <div
                    key={v}
                    className="flex items-center justify-between bg-surface-warm rounded-lg px-3 py-1.5"
                  >
                    <span className="text-sm">{v}</span>
                    <div className="flex gap-0.5">
                      {PREF_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => setPref(v, opt.value)}
                          className={`w-7 h-6 rounded text-[10px] font-semibold flex items-center justify-center transition-all cursor-pointer border ${
                            pref === opt.value
                              ? `${opt.bg} ${opt.text} border-current`
                              : "bg-surface border-border text-muted hover:bg-surface-hover"
                          }`}
                          title={PREF_FULL[opt.value]}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="px-5 py-3 border-t border-border flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-surface-hover transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleAdd}
            disabled={!giftName.trim()}
            className="px-4 py-2 bg-accent text-white text-sm font-medium rounded-lg hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Add to Tracker
          </button>
        </div>
      </div>
    </div>
  );
}
