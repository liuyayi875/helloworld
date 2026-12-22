-- 私密日志：日志正文与插图。owner_sub 对应 Grok Build 身份令牌中的 sub。
create table if not exists diary_entries (
  id uuid primary key default gen_random_uuid(),
  owner_sub text not null,
  title text not null,
  content text not null default '',
  entry_date date not null default current_date,
  tags text[] not null default '{}',
  mood text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists diary_entries_owner_date_idx
  on diary_entries (owner_sub, entry_date desc, created_at desc);

create table if not exists diary_images (
  id uuid primary key default gen_random_uuid(),
  owner_sub text not null,
  content_type text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create index if not exists diary_images_owner_idx
  on diary_images (owner_sub, created_at desc);
