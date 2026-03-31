"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { TrackerData, Preference, GiftEntry, Villager } from "@/types";
import {
  loadData,
  saveData,
  exportData,
  importData,
  loadDataFromAPI,
  saveDataToAPI,
  resetDataToAPI,
} from "@/lib/storage";
import { VILLAGER_PORTRAITS } from "@/data/villager-portraits";
import AddGiftModal from "./AddGiftModal";
import PreferenceMenu from "./PreferenceMenu";
import ChipInput from "./ChipInput";

const PREF_LABEL: Record<string, string> = {
  love: "Love",
  like: "Like",
  neutral: "Neutral",
  dislike: "Dislike",
  hate: "Hate",
};

type VillagerSort = "alpha-asc" | "alpha-desc" | "hearts-desc" | "hearts-asc";
type GiftSort = "default" | "alpha-asc" | "alpha-desc";

const DEBOUNCE_MS = 2000;

interface GiftTrackerProps {
  username: string;
  onLogout: () => void;
}

export default function GiftTracker({ username, onLogout }: GiftTrackerProps) {
  const [data, setData] = useState<TrackerData | null>(null);
  const [giftChips, setGiftChips] = useState<string[]>([]);
  const [villagerChips, setVillagerChips] = useState<string[]>([]);
  const [villagerSort, setVillagerSort] = useState<VillagerSort>("alpha-asc");
  const [giftSort, setGiftSort] = useState<GiftSort>("default");
  const [showAddModal, setShowAddModal] = useState(false);
  const [prefMenu, setPrefMenu] = useState<{
    villager: string;
    gift: string;
    x: number;
    y: number;
  } | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [importError, setImportError] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [giftColWidth, setGiftColWidth] = useState(160);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resizing = useRef(false);
  const startX = useRef(0);
  const startW = useRef(0);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadDataFromAPI()
      .then((apiData) => setData(apiData))
      .catch(() => {
        setData(loadData());
      });
  }, []);

  const persist = useCallback(
    (newData: TrackerData) => {
      setData(newData);
      saveData(newData);

      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      setSaveStatus("saving");
      debounceTimer.current = setTimeout(() => {
        saveDataToAPI(newData)
          .then(() => setSaveStatus("saved"))
          .catch(() => setSaveStatus("error"));
      }, DEBOUNCE_MS);
    },
    []
  );

  const toggleGiven = useCallback(
    (villagerName: string, gift: string) => {
      if (!data) return;
      const newData = structuredClone(data);
      const villager = newData.villagers.find((v) => v.name === villagerName);
      if (!villager) return;
      if (!villager.gifts[gift]) {
        villager.gifts[gift] = { preference: null, given: false };
      }
      villager.gifts[gift].given = !villager.gifts[gift].given;
      persist(newData);
    },
    [data, persist]
  );

  const setPreference = useCallback(
    (villagerName: string, gift: string, pref: Preference | null) => {
      if (!data) return;
      const newData = structuredClone(data);
      const villager = newData.villagers.find((v) => v.name === villagerName);
      if (!villager) return;
      if (!villager.gifts[gift]) {
        villager.gifts[gift] = { preference: null, given: false };
      }
      villager.gifts[gift].preference = pref;
      persist(newData);
      setPrefMenu(null);
    },
    [data, persist]
  );

  const updateHearts = useCallback(
    (villagerName: string, hearts: number) => {
      if (!data) return;
      const newData = structuredClone(data);
      const villager = newData.villagers.find((v) => v.name === villagerName);
      if (!villager) return;
      villager.hearts = Math.max(0, Math.min(14, hearts));
      persist(newData);
    },
    [data, persist]
  );

  const addGift = useCallback(
    (giftName: string, preferences: Record<string, Preference>) => {
      if (!data) return;
      const newData = structuredClone(data);
      if (!newData.gifts.includes(giftName)) {
        newData.gifts.push(giftName);
      }
      for (const villager of newData.villagers) {
        if (preferences[villager.name] && !villager.gifts[giftName]) {
          villager.gifts[giftName] = {
            preference: preferences[villager.name],
            given: false,
          };
        }
      }
      persist(newData);
      setShowAddModal(false);
    },
    [data, persist]
  );

  const removeGift = useCallback(
    (giftName: string) => {
      if (!data) return;
      const newData = structuredClone(data);
      newData.gifts = newData.gifts.filter((g) => g !== giftName);
      for (const villager of newData.villagers) {
        delete villager.gifts[giftName];
      }
      persist(newData);
    },
    [data, persist]
  );

  const handleReset = useCallback(async () => {
    const resetted = await resetDataToAPI();
    setData(resetted);
    setShowResetConfirm(false);
  }, []);

  const handleImport = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImportError("");
      try {
        const imported = await importData(file);
        setData(imported);
        setSaveStatus("saving");
        await saveDataToAPI(imported);
        setSaveStatus("saved");
      } catch (err) {
        setImportError(err instanceof Error ? err.message : "Import failed");
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    []
  );

  const handleLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    onLogout();
  }, [onLogout]);

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      resizing.current = true;
      startX.current = e.clientX;
      startW.current = giftColWidth;
      const onMove = (ev: MouseEvent) => {
        if (!resizing.current) return;
        setGiftColWidth(
          Math.max(100, Math.min(400, startW.current + ev.clientX - startX.current))
        );
      };
      const onUp = () => {
        resizing.current = false;
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    },
    [giftColWidth]
  );

  if (!data) {
    return (
      <div className="flex items-center justify-center h-screen text-muted">
        Loading...
      </div>
    );
  }

  let filteredGifts =
    giftChips.length > 0
      ? data.gifts.filter((g) =>
          giftChips.some((chip) => g.toLowerCase().includes(chip.toLowerCase()))
        )
      : [...data.gifts];

  if (giftSort === "alpha-asc") filteredGifts.sort((a, b) => a.localeCompare(b));
  else if (giftSort === "alpha-desc") filteredGifts.sort((a, b) => b.localeCompare(a));

  const sortedVillagers = [...data.villagers]
    .filter(
      (v) =>
        villagerChips.length === 0 ||
        villagerChips.some((chip) => v.name.toLowerCase().includes(chip.toLowerCase()))
    )
    .sort((a, b) => {
      if (villagerSort === "alpha-asc") return a.name.localeCompare(b.name);
      if (villagerSort === "alpha-desc") return b.name.localeCompare(a.name);
      if (villagerSort === "hearts-desc") return b.hearts - a.hearts;
      return a.hearts - b.hearts;
    });

  const totalGiven = data.villagers.reduce(
    (s, v) => s + Object.values(v.gifts).filter((g: GiftEntry) => g.given).length,
    0
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-surface border-b border-border px-5 py-3">
        <div className="flex items-center gap-4 mb-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-foreground leading-tight">
                Stardew Gift Tracker
              </h1>
              <p className="text-[10px] text-muted leading-tight">
                {data.villagers.length} villagers · {data.gifts.length} gifts · {totalGiven}{" "}
                given
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            <ChipInput
              chips={giftChips}
              onChange={setGiftChips}
              placeholder="Search gifts..."
              suggestions={data.gifts}
            />
            <ChipInput
              chips={villagerChips}
              onChange={setVillagerChips}
              placeholder="Search villagers..."
              suggestions={data.villagers.map((v) => v.name)}
            />
            <select
              value={giftSort}
              onChange={(e) => setGiftSort(e.target.value as GiftSort)}
              className="px-2 py-1.5 bg-surface-warm border border-border rounded-lg text-xs focus:outline-none cursor-pointer shrink-0"
            >
              <option value="default">Gifts: Default</option>
              <option value="alpha-asc">Gifts: A → Z</option>
              <option value="alpha-desc">Gifts: Z → A</option>
            </select>
            <select
              value={villagerSort}
              onChange={(e) => setVillagerSort(e.target.value as VillagerSort)}
              className="px-2 py-1.5 bg-surface-warm border border-border rounded-lg text-xs focus:outline-none cursor-pointer shrink-0"
            >
              <option value="alpha-asc">Villagers: A → Z</option>
              <option value="alpha-desc">Villagers: Z → A</option>
              <option value="hearts-desc">Villagers: Hearts ↓</option>
              <option value="hearts-asc">Villagers: Hearts ↑</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setShowAddModal(true)}
              className="px-3 py-1.5 bg-accent text-white text-xs font-medium rounded-lg hover:bg-accent/90 transition-colors cursor-pointer"
            >
              + Add Gift
            </button>
            <button
              onClick={exportData}
              className="px-3 py-1.5 text-foreground text-xs border border-border rounded-lg hover:bg-surface-hover transition-colors cursor-pointer"
              title="Download your tracker data as a JSON file"
            >
              Export
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 text-foreground text-xs border border-border rounded-lg hover:bg-surface-hover transition-colors cursor-pointer"
              title="Load tracker data from a JSON file"
            >
              Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
            <button
              onClick={() => setShowResetConfirm(true)}
              className="px-3 py-1.5 text-muted text-xs border border-border rounded-lg hover:bg-surface-hover transition-colors cursor-pointer"
            >
              Reset
            </button>
            <div className="w-px h-5 bg-border mx-0.5" />
            <span className="text-xs text-muted">{username}</span>
            <button
              onClick={handleLogout}
              className="px-2.5 py-1.5 text-muted text-xs border border-border rounded-lg hover:bg-surface-hover transition-colors cursor-pointer"
              title="Sign out"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2.5 text-[10px] text-muted">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-pref-love inline-block border border-pref-love-strong" />
            Love
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-pref-like inline-block border border-pref-like-strong" />
            Like
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-pref-neutral inline-block border border-pref-neutral-strong" />
            Neutral
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-pref-dislike inline-block border border-pref-dislike-strong" />
            Dislike
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-pref-hate inline-block border border-pref-hate-strong" />
            Hate
          </span>
          <span className="flex items-center gap-1 pl-1.5 border-l border-border">
            <span className="w-2.5 h-2.5 rounded-sm bg-surface-warm inline-block border-2 border-accent" />
            Given
          </span>
          <span className="text-muted ml-1">
            Click cell = toggle given · Right-click = set preference
          </span>
          {saveStatus === "saving" && (
            <span className="ml-auto text-muted animate-pulse">Saving...</span>
          )}
          {saveStatus === "error" && (
            <span className="ml-auto text-pref-hate-text">Save failed</span>
          )}
          {saveStatus === "saved" && (
            <span className="ml-auto text-accent">Saved</span>
          )}
        </div>
      </header>

      {/* Grid */}
      <main className="flex-1 px-5 py-3">
        <div
          className="tracker-scroll rounded-xl border border-border bg-surface shadow-sm"
          onClick={() => setPrefMenu(null)}
        >
          <table className="border-collapse">
            <thead className="sticky top-0 z-20">
              <tr>
                <th
                  className="sticky left-0 z-30 bg-surface border-b border-r border-border text-left text-[10px] font-semibold text-muted uppercase tracking-wider select-none relative"
                  style={{
                    width: giftColWidth,
                    minWidth: giftColWidth,
                    maxWidth: giftColWidth,
                  }}
                >
                  <span className="px-3 py-3 block">Gift</span>
                  <div
                    onMouseDown={handleResizeStart}
                    className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-accent/30 transition-colors"
                  />
                </th>
                {sortedVillagers.map((v) => (
                  <th
                    key={v.name}
                    className="bg-surface px-1 py-2 text-center border-b border-r border-border w-[72px] min-w-[72px] max-w-[72px]"
                  >
                    <div className="flex flex-col items-center gap-1">
                      {VILLAGER_PORTRAITS[v.name] ? (
                        <Image
                          src={VILLAGER_PORTRAITS[v.name]}
                          alt={v.name}
                          width={32}
                          height={32}
                          className="rounded-full border border-border"
                          unoptimized
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-surface-warm border border-border flex items-center justify-center text-[10px] font-bold text-muted">
                          {v.name[0]}
                        </div>
                      )}
                      <span className="text-[10px] font-semibold text-foreground leading-tight truncate w-full">
                        {v.name}
                      </span>
                      <div className="flex items-center gap-px">
                        <button
                          onClick={() => updateHearts(v.name, v.hearts - 1)}
                          className="text-[10px] text-muted hover:text-foreground leading-none cursor-pointer px-0.5"
                        >
                          −
                        </button>
                        <span className="text-[10px] text-pref-hate-text tabular-nums">
                          {v.hearts}♥
                        </span>
                        <button
                          onClick={() => updateHearts(v.name, v.hearts + 1)}
                          className="text-[10px] text-muted hover:text-foreground leading-none cursor-pointer px-0.5"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredGifts.map((gift) => (
                <GiftRow
                  key={gift}
                  gift={gift}
                  villagers={sortedVillagers}
                  giftColWidth={giftColWidth}
                  onToggleGiven={toggleGiven}
                  onContextMenu={(villager, x, y) =>
                    setPrefMenu({ villager, gift, x, y })
                  }
                  onRemove={(g) => setDeleteConfirm(g)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {prefMenu && (
        <PreferenceMenu
          x={prefMenu.x}
          y={prefMenu.y}
          currentPref={
            data.villagers
              .find((v) => v.name === prefMenu.villager)
              ?.gifts[prefMenu.gift]?.preference ?? null
          }
          onSelect={(pref) => setPreference(prefMenu.villager, prefMenu.gift, pref)}
          onClose={() => setPrefMenu(null)}
        />
      )}

      {showAddModal && (
        <AddGiftModal
          existingGifts={data.gifts}
          villagers={data.villagers.map((v) => v.name)}
          onAdd={addGift}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {deleteConfirm && (
        <div
          className="fixed inset-0 bg-black/20 flex items-center justify-center z-50"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="bg-surface border border-border rounded-xl p-6 max-w-sm shadow-lg animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold mb-2">Remove gift?</h3>
            <p className="text-sm text-muted mb-4">
              Remove <strong className="text-foreground">{deleteConfirm}</strong> from
              the tracker? This will delete all preference and given data for this gift.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-surface-hover transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  removeGift(deleteConfirm);
                  setDeleteConfirm(null);
                }}
                className="px-4 py-2 bg-pref-hate text-pref-hate-text text-sm font-medium rounded-lg hover:bg-[#fecaca] transition-colors cursor-pointer"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {showResetConfirm && (
        <div
          className="fixed inset-0 bg-black/20 flex items-center justify-center z-50"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            className="bg-surface border border-border rounded-xl p-6 max-w-sm shadow-lg animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold mb-2">Reset all data?</h3>
            <p className="text-sm text-muted mb-4">
              This will restore the original data and discard all your changes. This
              cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-surface-hover transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-pref-hate text-pref-hate-text text-sm font-medium rounded-lg hover:bg-[#fecaca] transition-colors cursor-pointer"
              >
                Yes, Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {importError && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 animate-fade-in">
          <div className="bg-pref-hate border border-pref-hate-strong text-pref-hate-text px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-3 text-sm">
            <span>{importError}</span>
            <button
              onClick={() => setImportError("")}
              className="text-pref-hate-text/60 hover:text-pref-hate-text cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function GiftRow({
  gift,
  villagers,
  giftColWidth,
  onToggleGiven,
  onContextMenu,
  onRemove,
}: {
  gift: string;
  villagers: Villager[];
  giftColWidth: number;
  onToggleGiven: (villager: string, gift: string) => void;
  onContextMenu: (villager: string, x: number, y: number) => void;
  onRemove: (gift: string) => void;
}) {
  return (
    <tr className="group/row">
      <td
        className="sticky left-0 z-10 bg-surface group-hover/row:bg-surface-warm px-3 py-2 text-sm border-b border-r border-border transition-colors"
        style={{
          width: giftColWidth,
          minWidth: giftColWidth,
          maxWidth: giftColWidth,
        }}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="font-medium truncate" title={gift}>
            {gift}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(gift);
            }}
            className="opacity-0 group-hover/row:opacity-100 text-[10px] text-muted hover:text-pref-hate-text transition-all cursor-pointer shrink-0"
            title="Remove gift"
          >
            ✕
          </button>
        </div>
      </td>
      {villagers.map((v) => {
        const entry: GiftEntry | undefined = v.gifts[gift];
        const pref = entry?.preference;
        const given = entry?.given ?? false;
        const prefClass = pref ? `pref-${pref}` : "pref-empty";

        return (
          <td
            key={v.name}
            className={`${prefClass} ${given ? "cell-given" : ""} w-[72px] min-w-[72px] max-w-[72px] px-1 py-2 text-center border-b border-r border-border cursor-pointer transition-colors text-[11px] font-medium`}
            onClick={() => onToggleGiven(v.name, gift)}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onContextMenu(v.name, e.clientX, e.clientY);
            }}
            title={`${v.name} × ${gift}\n${pref ? PREF_LABEL[pref] : "Unknown"}${given ? " ✓ Given" : ""}\nClick: toggle given · Right-click: set preference`}
          >
            {given ? "✓" : pref ? PREF_LABEL[pref][0] : "·"}
          </td>
        );
      })}
    </tr>
  );
}
