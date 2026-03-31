export type Preference = "love" | "like" | "neutral" | "dislike" | "hate";

export interface GiftEntry {
  preference: Preference | null;
  given: boolean;
}

export interface Villager {
  name: string;
  hearts: number;
  gifts: Record<string, GiftEntry>;
}

export interface TrackerData {
  gifts: string[];
  villagers: Villager[];
}

export interface WikiGiftResult {
  gift: string;
  villagerPreferences: Record<string, Preference>;
}
