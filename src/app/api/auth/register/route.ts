import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSupabase } from "@/lib/supabase";
import { getSession } from "@/lib/session";
import { TrackerData } from "@/types";

const ALL_VILLAGERS = [
  "Abigail","Alex","Caroline","Clint","Demetrius","Dwarf","Elliott",
  "Emily","Evelyn","George","Gus","Haley","Harvey","Jas","Jodi","Kent",
  "Krobus","Leah","Leo","Lewis","Linus","Marnie","Maru","Pam","Penny",
  "Pierre","Robin","Sam","Sandy","Sebastian","Shane","Vincent","Willy","Wizard",
];

function blankData(): TrackerData {
  return {
    gifts: [],
    villagers: ALL_VILLAGERS.map((name) => ({
      name,
      hearts: 0,
      gifts: {},
    })),
  };
}

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    if (username.length < 3 || username.length > 20) {
      return NextResponse.json(
        { error: "Username must be 3-20 characters" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const supabase = getSupabase();

    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("username", username.toLowerCase())
      .single();

    if (existing) {
      return NextResponse.json(
        { error: "Username already taken" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const { data: user, error: insertError } = await supabase
      .from("users")
      .insert({ username: username.toLowerCase(), password_hash: passwordHash })
      .select("id, username")
      .single();

    if (insertError || !user) {
      return NextResponse.json(
        { error: "Failed to create account" },
        { status: 500 }
      );
    }

    await supabase.from("tracker_data").insert({
      user_id: user.id,
      data: blankData(),
    });

    const session = await getSession();
    session.userId = user.id;
    session.username = user.username;
    await session.save();

    return NextResponse.json({ username: user.username });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
