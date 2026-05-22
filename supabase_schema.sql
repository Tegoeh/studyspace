-- ==========================================================================
-- STUDYSPACE SUPABASE DATABASE SCHEMA
-- Copy and paste this script into the Supabase SQL Editor to set up your database.
-- ==========================================================================

-- 1. Create Profiles Table (extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  avatar_url text,
  total_xp integer default 0,
  level integer default 1,
  current_streak integer default 0,
  last_study_date date,
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable RLS on profiles
alter table public.profiles enable row level security;

-- Policies for profiles
create policy "Allow public read access to profiles" on public.profiles
  for select using (true);

create policy "Allow users to update their own profile" on public.profiles
  for update using (auth.uid() = id);

-- 2. Create Study Logs Table
create table public.study_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users on delete cascade not null,
  duration_minutes integer not null,
  category text default 'Lainnya',
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable RLS on study_logs
alter table public.study_logs enable row level security;

-- Policies for study_logs
create policy "Allow users to view their own study logs" on public.study_logs
  for select using (auth.uid() = user_id);

create policy "Allow users to insert their own study logs" on public.study_logs
  for insert with check (auth.uid() = user_id);

create policy "Allow users to delete their own study logs" on public.study_logs
  for delete using (auth.uid() = user_id);

-- 3. Create Todos Table
create table public.todos (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users on delete cascade not null,
  task text not null,
  is_completed boolean default false,
  category text default 'Lainnya',
  due_date date,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable RLS on todos
alter table public.todos enable row level security;

-- Policies for todos
create policy "Allow users to view their own todos" on public.todos
  for select using (auth.uid() = user_id);

create policy "Allow users to insert their own todos" on public.todos
  for insert with check (auth.uid() = user_id);

create policy "Allow users to update their own todos" on public.todos
  for update using (auth.uid() = user_id);

create policy "Allow users to delete their own todos" on public.todos
  for delete using (auth.uid() = user_id);

-- 4. Create Friendships Table
create table public.friendships (
  id bigint generated always as identity primary key,
  sender_id uuid references auth.users on delete cascade not null,
  receiver_id uuid references auth.users on delete cascade not null,
  status text not null check (status in ('pending', 'accepted')),
  created_at timestamp with time zone default timezone('utc'::text, now()),
  unique (sender_id, receiver_id)
);

-- Enable RLS on friendships
alter table public.friendships enable row level security;

-- Policies for friendships
create policy "Allow users to view their own friendships" on public.friendships
  for select using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Allow users to insert friendship requests" on public.friendships
  for insert with check (auth.uid() = sender_id);

create policy "Allow users to update friendship status" on public.friendships
  for update using (auth.uid() = receiver_id);

create policy "Allow users to delete friendships" on public.friendships
  for delete using (auth.uid() = sender_id or auth.uid() = receiver_id);

-- ==========================================================================
-- AUTOMATION & TRIGGERS
-- ==========================================================================

-- Function to handle new user profile generation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar_url, total_xp, level, current_streak)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'avatar_url', 'https://api.dicebear.com/7.x/pixel-art/svg?seed=' || new.id),
    0,
    1,
    0
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to create profile when auth.users is populated
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable Realtime for multiplayer friend updates
alter publication supabase_realtime add table public.profiles;
alter publication supabase_realtime add table public.friendships;
