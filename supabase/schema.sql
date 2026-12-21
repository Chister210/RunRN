-- StudyDash Supabase Schema
-- Run this SQL in your Supabase SQL Editor to enable cloud sync, user profiles, and leaderboards.

create extension if not exists "pgcrypto";

-- 1. Reviewer profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'StudyDash Reviewer',
  review_center text,
  high_score integer not null default 0,
  total_xp integer not null default 0,
  study_streak integer not null default 0,
  last_played_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2. Run history
create table if not exists public.study_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  score integer not null,
  distance integer not null,
  category text not null,
  difficulty text not null,
  questions_answered integer not null default 0,
  questions_correct integer not null default 0,
  best_streak integer not null default 0,
  xp_earned integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Per-question mastery & spaced repetition tracking
create table if not exists public.question_mastery (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  category text not null,
  times_seen integer not null default 0,
  times_correct integer not null default 0,
  last_answered_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.study_runs enable row level security;
alter table public.question_mastery enable row level security;

-- Policies
create policy "Users can view all profiles for leaderboard"
  on public.profiles for select using (true);

create policy "Users can upsert own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can read own runs"
  on public.study_runs for select using (auth.uid() = user_id);

create policy "Users can insert own runs"
  on public.study_runs for insert with check (auth.uid() = user_id);

create policy "Users can read own mastery"
  on public.question_mastery for select using (auth.uid() = user_id);

create policy "Users can upsert own mastery"
  on public.question_mastery for insert with check (auth.uid() = user_id);

create policy "Users can update own mastery"
  on public.question_mastery for update using (auth.uid() = user_id);
