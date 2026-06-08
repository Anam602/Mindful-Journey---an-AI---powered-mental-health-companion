-- ============================================================
-- MindScape Database Schema for Supabase
-- Run this entire file in: Supabase Dashboard → SQL Editor
-- ============================================================

-- ============================================================
-- 1. JOURNAL ENTRIES TABLE
-- ============================================================
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check (entry_type in ('text', 'audio', 'video')),
  content text,                    -- raw text (for text entries) or transcript (for audio/video)
  media_url text,                  -- Supabase storage path for audio/video files
  sentiment_label text,            -- e.g. "joy", "sadness", "anger", "fear", "surprise", "disgust", "neutral"
  sentiment_score real,            -- confidence 0..1
  sentiment_scores jsonb,          -- full distribution {joy:0.6, sadness:0.1, ...}
  created_at timestamptz not null default now()
);

create index if not exists idx_journal_user_created
  on public.journal_entries (user_id, created_at desc);

-- Enable Row Level Security: users only see their own entries
alter table public.journal_entries enable row level security;

drop policy if exists "users_select_own_entries" on public.journal_entries;
create policy "users_select_own_entries"
  on public.journal_entries for select
  using (auth.uid() = user_id);

drop policy if exists "users_insert_own_entries" on public.journal_entries;
create policy "users_insert_own_entries"
  on public.journal_entries for insert
  with check (auth.uid() = user_id);

drop policy if exists "users_update_own_entries" on public.journal_entries;
create policy "users_update_own_entries"
  on public.journal_entries for update
  using (auth.uid() = user_id);

drop policy if exists "users_delete_own_entries" on public.journal_entries;
create policy "users_delete_own_entries"
  on public.journal_entries for delete
  using (auth.uid() = user_id);


-- ============================================================
-- 2. CHAT MESSAGES TABLE
-- ============================================================
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_user_created
  on public.chat_messages (user_id, created_at asc);

alter table public.chat_messages enable row level security;

drop policy if exists "users_select_own_messages" on public.chat_messages;
create policy "users_select_own_messages"
  on public.chat_messages for select
  using (auth.uid() = user_id);

drop policy if exists "users_insert_own_messages" on public.chat_messages;
create policy "users_insert_own_messages"
  on public.chat_messages for insert
  with check (auth.uid() = user_id);

drop policy if exists "users_delete_own_messages" on public.chat_messages;
create policy "users_delete_own_messages"
  on public.chat_messages for delete
  using (auth.uid() = user_id);


-- ============================================================
-- 3. PROFILES TABLE (optional metadata that auth.users doesn't store)
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "users_view_own_profile" on public.profiles;
create policy "users_view_own_profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "users_update_own_profile" on public.profiles;
create policy "users_update_own_profile"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "users_insert_own_profile" on public.profiles;
create policy "users_insert_own_profile"
  on public.profiles for insert
  with check (auth.uid() = id);


-- Trigger to auto-create a profile row when a new auth user is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ============================================================
-- 4. STORAGE BUCKET for audio/video journal media
-- ============================================================
-- Create the bucket via the Storage UI (instructions in LAB_MANUAL.md)
-- Then run the following policies:

-- Allow authenticated users to upload to a folder named after their user_id
drop policy if exists "users_upload_own_media" on storage.objects;
create policy "users_upload_own_media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'journal-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow authenticated users to read their own media
drop policy if exists "users_read_own_media" on storage.objects;
create policy "users_read_own_media"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'journal-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow authenticated users to delete their own media
drop policy if exists "users_delete_own_media" on storage.objects;
create policy "users_delete_own_media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'journal-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================
-- DONE. Verify by running: select * from public.journal_entries limit 1;
-- ============================================================
