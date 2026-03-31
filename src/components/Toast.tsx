"use client";

import { useEffect, useState } from "react";

export interface ToastMessage {
  id: string;
  text: string;
  type: "success" | "error" | "info";
}

const ICONS: Record<ToastMessage["type"], string> = {
  success: "✓",
  error: "✕",
  info: "i",
};

export default function Toast({
  messages,
  onDismiss,
}: {
  messages: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center pointer-events-none">
      {messages.map((msg) => (
        <ToastItem key={msg.id} msg={msg} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  msg,
  onDismiss,
}: {
  msg: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(msg.id), 200);
    }, 3000);
    return () => clearTimeout(timer);
  }, [msg.id, onDismiss]);

  const colorMap: Record<ToastMessage["type"], string> = {
    success: "bg-accent text-white",
    error: "bg-pref-hate border border-pref-hate-strong text-pref-hate-text",
    info: "bg-surface border border-border text-foreground",
  };

  return (
    <div
      className={`pointer-events-auto px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2.5 text-sm font-medium transition-all duration-200 ${colorMap[msg.type]} ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold shrink-0">
        {ICONS[msg.type]}
      </span>
      {msg.text}
    </div>
  );
}
