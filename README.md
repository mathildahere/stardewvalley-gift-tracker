# Stardew Valley Gift Tracker

Track gift preferences and given gifts for every Stardew Valley villager. Built with Next.js, Supabase, and Tailwind CSS.

## Tech Stack

- **Next.js 16** — App Router, API routes
- **Supabase** — PostgreSQL database
- **Tailwind CSS 4** — Styling
- **iron-session** — Encrypted cookie sessions

## Setup

### 1. Clone and install

```bash
git clone https://github.com/mathildahere/stardewvalley-gift-tracker.git
cd stardewvalley-gift-tracker
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Open the **SQL Editor** and run the contents of `supabase/migration.sql`

### 3. Configure environment variables

```bash
cp .env.example .env
```

Fill in your Supabase URL, service role key, and a session secret (see `.env.example` for instructions).

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy

Deploy to [Vercel](https://stardewvalley-gift-tracker.vercel.app):

1. Import the repo
2. Add the environment variables from `.env.example`
3. Deploy

## Credits

- Game data sourced from the [Stardew Valley Wiki](https://stardewvalleywiki.com)
- [Stardew Valley](https://www.stardewvalley.net/) is developed by [ConcernedApe](https://twitter.com/ConcernedApe)

## Author

**mathildahere** — [mathilda.here@gmail.com](mailto:mathilda.here@gmail.com)
