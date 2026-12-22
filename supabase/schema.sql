-- ============================================================
-- 私密日志站 数据库结构 + RLS + Storage
-- 在 Supabase 控制台 -> SQL Editor 中整体粘贴并执行（可重复执行）
-- ============================================================

-- 1. 日志表
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  content text not null default '',
  entry_date date not null default current_date,
  tags text[] not null default '{}',
  mood text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. 自动更新 updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_entries_updated_at on public.entries;
create trigger set_entries_updated_at
  before update on public.entries
  for each row
  execute function public.set_updated_at();

-- 3. 索引（按用户 + 日期倒序）
create index if not exists entries_user_date_idx
  on public.entries (user_id, entry_date desc, created_at desc);

-- 4. 行级安全（RLS）：每个用户只能访问自己的日志
alter table public.entries enable row level security;

drop policy if exists "entries_select_own" on public.entries;
create policy "entries_select_own"
  on public.entries for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "entries_insert_own" on public.entries;
create policy "entries_insert_own"
  on public.entries for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "entries_update_own" on public.entries;
create policy "entries_update_own"
  on public.entries for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "entries_delete_own" on public.entries;
create policy "entries_delete_own"
  on public.entries for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. 私有图片存储桶
insert into storage.buckets (id, name, public)
values ('diary-images', 'diary-images', false)
on conflict (id) do update set public = false;

-- 6. Storage 策略：只能访问 diary-images/<自己的 uid>/... 下的文件
drop policy if exists "diary_images_select_own" on storage.objects;
create policy "diary_images_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'diary-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "diary_images_insert_own" on storage.objects;
create policy "diary_images_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'diary-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "diary_images_update_own" on storage.objects;
create policy "diary_images_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'diary-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'diary-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "diary_images_delete_own" on storage.objects;
create policy "diary_images_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'diary-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
