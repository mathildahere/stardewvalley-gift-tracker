import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import { Preference } from "@/types";

const ALL_VILLAGERS = [
  "Alex", "Elliott", "Harvey", "Sam", "Sebastian", "Shane",
  "Abigail", "Emily", "Haley", "Leah", "Maru", "Penny",
  "Caroline", "Clint", "Demetrius", "Dwarf", "Evelyn", "George",
  "Gus", "Jas", "Jodi", "Kent", "Krobus", "Leo", "Lewis",
  "Linus", "Marnie", "Pam", "Pierre", "Robin", "Sandy",
  "Vincent", "Willy", "Wizard",
];

const WIKI_ALIASES: Record<string, string> = {
  "White Egg": "Egg",
  "Brown Egg": "Egg",
  "Large White Egg": "Large_Egg",
  "Large Brown Egg": "Large_Egg",
  "Large Egg": "Large_Egg",
  "Void Egg": "Void_Egg",
  "Dinosaur Egg": "Dinosaur_Egg",
  "Golden Egg": "Golden_Egg",
  "Large Goat Milk": "Large_Goat_Milk",
  "Goat Milk": "Goat_Milk",
  "Large Milk": "Large_Milk",
  "Duck Egg": "Duck_Egg",
  "Ostrich Egg": "Ostrich_Egg",
};

export async function GET(request: NextRequest) {
  const gift = request.nextUrl.searchParams.get("gift");
  if (!gift) {
    return NextResponse.json({ error: "Missing gift parameter" }, { status: 400 });
  }

  const titleCased = gift
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

  const wikiName = WIKI_ALIASES[titleCased]
    ?? titleCased.replace(/ /g, "_");

  try {
    const res = await fetch(`https://stardewvalleywiki.com/${encodeURIComponent(wikiName)}`, {
      headers: { "User-Agent": "StardewTracker/1.0" },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Wiki page not found for "${gift}"` },
        { status: 404 }
      );
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    const preferences: Record<string, Preference> = {};

    const giftTasteHeader = $("h2")
      .filter((_, el) => $(el).text().includes("Gifting"))
      .first();

    if (giftTasteHeader.length === 0) {
      return NextResponse.json(
        { error: `No gifting data found for "${gift}"` },
        { status: 404 }
      );
    }

    const tasteMap: Record<string, Preference> = {
      Love: "love",
      Like: "like",
      Neutral: "neutral",
      Dislike: "dislike",
      Hate: "hate",
    };

    const giftTable = giftTasteHeader.nextAll("table").first();
    if (giftTable.length > 0) {
      giftTable.find("tr").each((_, row) => {
        const cells = $(row).find("td");
        if (cells.length >= 2) {
          const tasteLabel = $(cells[0]).text().trim();
          const taste = tasteMap[tasteLabel];
          if (taste) {
            $(cells[1])
              .find("a")
              .each((_, link) => {
                const villagerName = $(link).attr("title")?.trim();
                if (villagerName && ALL_VILLAGERS.includes(villagerName)) {
                  preferences[villagerName] = taste;
                }
              });
          }
        }
      });
    }

    if (Object.keys(preferences).length === 0) {
      const section = giftTasteHeader.nextUntil("h2");
      section.find("tr, li").each((_, el) => {
        const text = $(el).text();
        for (const [label, taste] of Object.entries(tasteMap)) {
          if (text.includes(label)) {
            $(el)
              .find("a")
              .each((_, link) => {
                const name = $(link).attr("title")?.trim();
                if (name && ALL_VILLAGERS.includes(name)) {
                  preferences[name] = taste;
                }
              });
          }
        }
      });
    }

    const universalLikes = ALL_VILLAGERS.filter((v) => !preferences[v]);
    for (const v of universalLikes) {
      preferences[v] = "neutral";
    }

    return NextResponse.json({ gift, villagerPreferences: preferences });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to fetch wiki data: ${e instanceof Error ? e.message : "unknown"}` },
      { status: 500 }
    );
  }
}
