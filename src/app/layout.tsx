import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stardew Gift Tracker",
  description:
    "Track gift preferences and given gifts for every Stardew Valley villager",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistMono.variable} h-full`}>
      <body className="h-full flex flex-col">
        <div className="flex-1 flex flex-col">{children}</div>
        <footer className="py-3 px-4 text-center text-[10px] text-muted border-t border-border bg-surface">
          <p>
            © 2026{" "}
            <a href="mailto:mathilda.here@gmail.com" className="text-accent hover:underline">
              mathildahere
            </a>
            {" · "}
            Game data from{" "}
            <a
              href="https://stardewvalleywiki.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              Stardew Valley Wiki
            </a>
            {" · "}
            Stardew Valley © ConcernedApe
          </p>
        </footer>
      </body>
    </html>
  );
}
