"use client";

import { useState, useEffect, useCallback } from "react";
import GiftTracker from "@/components/GiftTracker";
import AuthPage from "@/components/AuthPage";
import Toast, { ToastMessage } from "@/components/Toast";

interface User {
  id: string;
  username: string;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((text: string, type: ToastMessage["type"] = "success") => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, text, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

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
      <>
        <AuthPage
          onAuth={(username) => {
            setUser({ id: "", username });
            addToast(`Welcome back, ${username}!`);
          }}
          onRegister={(username) => {
            setUser({ id: "", username });
            addToast(`Account created! Welcome, ${username}!`);
          }}
        />
        <Toast messages={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      <GiftTracker
        username={user.username}
        onLogout={() => {
          setUser(null);
          addToast("Signed out successfully");
        }}
        addToast={addToast}
      />
      <Toast messages={toasts} onDismiss={dismissToast} />
    </>
  );
}
