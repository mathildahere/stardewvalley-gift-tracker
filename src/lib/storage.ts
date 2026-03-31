import { TrackerData } from "@/types";

const STORAGE_KEY = "stardew-gift-tracker";

const ALL_VILLAGERS = [
  "Abigail","Alex","Caroline","Clint","Demetrius","Dwarf","Elliott",
  "Emily","Evelyn","George","Gus","Haley","Harvey","Jas","Jodi","Kent",
  "Krobus","Leah","Leo","Lewis","Linus","Marnie","Maru","Pam","Penny",
  "Pierre","Robin","Sam","Sandy","Sebastian","Shane","Vincent","Willy","Wizard",
];

export function blankData(): TrackerData {
  return {
    gifts: [],
    villagers: ALL_VILLAGERS.map((name) => ({ name, hearts: 0, gifts: {} })),
  };
}

export function loadData(): TrackerData {
  if (typeof window === "undefined") return blankData();

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as TrackerData;
    }
  } catch {
    // corrupted data, fall through to default
  }

  const blank = blankData();
  saveData(blank);
  return blank;
}

export function saveData(data: TrackerData): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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
  const blank = blankData();
  saveData(blank);
  await saveDataToAPI(blank);
  return blank;
}
