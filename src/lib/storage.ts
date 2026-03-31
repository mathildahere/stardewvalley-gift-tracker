import { TrackerData } from "@/types";
import { INITIAL_DATA } from "@/data/initial-data";

const STORAGE_KEY = "stardew-gift-tracker";

export function loadData(): TrackerData {
  if (typeof window === "undefined") return INITIAL_DATA;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as TrackerData;
    }
  } catch {
    // corrupted data, fall through to default
  }

  saveData(INITIAL_DATA);
  return INITIAL_DATA;
}

export function saveData(data: TrackerData): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetData(): TrackerData {
  saveData(INITIAL_DATA);
  return INITIAL_DATA;
}

export function exportData(): void {
  const data = loadData();
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `stardew-tracker-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importData(file: File): Promise<TrackerData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as TrackerData;
        if (!parsed.gifts || !parsed.villagers || !Array.isArray(parsed.gifts)) {
          reject(new Error("Invalid file format"));
          return;
        }
        saveData(parsed);
        resolve(parsed);
      } catch {
        reject(new Error("Could not parse file"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

// --- API-backed persistence ---

export async function loadDataFromAPI(): Promise<TrackerData> {
  const res = await fetch("/api/tracker");
  if (!res.ok) throw new Error("Failed to load data");
  const data = await res.json();
  saveData(data);
  return data;
}

export async function saveDataToAPI(data: TrackerData): Promise<void> {
  const res = await fetch("/api/tracker", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save data");
}

export async function resetDataToAPI(): Promise<TrackerData> {
  saveData(INITIAL_DATA);
  await saveDataToAPI(INITIAL_DATA);
  return INITIAL_DATA;
}
