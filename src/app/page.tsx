"use client";

import { useState, useEffect } from "react";
import GiftTracker from "@/components/GiftTracker";
import AuthPage from "@/components/AuthPage";

interface User {
  id: string;
  username: string;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) setUser(data.user);
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="flex items-center justify-center h-screen text-muted">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        onAuth={(username) => setUser({ id: "", username })}
      />
    );
  }

  return <GiftTracker username={user.username} onLogout={() => setUser(null)} />;
}
