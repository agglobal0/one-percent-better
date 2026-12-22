# 1% BETTER — Personal Growth & Habit Tracker

> **"Become better than yesterday."**
> Improve yourself by 1% every day across discipline, consistency, health, knowledge, skills, and mindset.

---

## Technology Stack

- **Frontend:** React 18, Vite, JavaScript, Tailwind CSS, Lucide React, React Router
- **Backend & Database:** Supabase (PostgreSQL, Supabase Auth, Row Level Security)
- **Hosting:** Vercel (SPA routing configured in `vercel.json`)

---

## Setup & Installation

### 1. Install Dependencies
```bash
npm install
```

### 2. Create Supabase Project & Run SQL Migration
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**.
3. Copy and run the entire contents of `supabase/migrations/001_initial_schema.sql`.
4. Verify all 11 tables (`profiles`, `user_settings`, `categories`, `habits`, `habit_completions`, `daily_priorities`, `journal_entries`, `goals`, `focus_sessions`, `bad_habits`, `bad_habit_logs`) appear with RLS enabled.

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-publishable-key
```
> **Security:** Never expose your Supabase `service_role` key in frontend code or commit `.env`.

### 4. Configure Supabase Auth Redirect URLs
In **Supabase → Authentication → URL Configuration**:
- **Site URL:** `http://localhost:5173` (or your Vercel production URL)
- **Redirect URLs:**
  - `http://localhost:5173/**`
  - `https://your-vercel-domain.vercel.app/**`

### 5. Run Development Server & Production Build
```bash
# Development server
npm run dev

# Production build
npm run build
```

---

## Deploying to Vercel

1. Push the repository to GitHub.
2. Import the repository in Vercel.
3. Configure build settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Vercel → Project Settings → Environment Variables**.
5. Deploy and update your Supabase **Site URL** and **Redirect URLs** to match the live Vercel domain.
