-- Vâris: bütün tablolar yalnızca "varis" fonksiyonundan (sunucu yetkisiyle) erişilir.
-- RLS açık, politika yok: uygulamadaki herkese açık anahtar bu tabloları okuyamaz.
create table public.varis_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_hash text not null unique,
  name text not null default '',
  email text,
  email_new text,
  code_hash text,
  code_exp timestamptz,
  code_try int not null default 0,
  lang text not null default 'tr' check (lang in ('tr','en')),
  days int not null default 30 check (days between 7 and 365),
  last_seen timestamptz not null default now(),
  state text not null default 'active' check (state in ('active','paused','released')),
  stage int not null default 0,
  stage_at timestamptz,
  released_at timestamptz,
  vault text,
  created_at timestamptz not null default now()
);
create index varis_accounts_state on public.varis_accounts (state, last_seen);
create table public.varis_contacts (
  id uuid primary key,
  account_id uuid not null references public.varis_accounts(id) on delete cascade,
  name text not null,
  email text not null,
  package text not null,
  is_test boolean not null default false,
  released_at timestamptz,
  mails int not null default 0,
  mail_at timestamptz,
  opened_at timestamptz
);
create index varis_contacts_account on public.varis_contacts (account_id);
create table public.varis_events (id bigint generated always as identity primary key, k text not null, ok boolean not null default true, at timestamptz not null default now());
create index varis_events_k on public.varis_events (k, at);
create table public.varis_config (k text primary key, v text not null);
insert into public.varis_config values ('secret', encode(gen_random_bytes(32),'hex')), ('cron', encode(gen_random_bytes(32),'hex'));
alter table public.varis_accounts enable row level security;
alter table public.varis_contacts enable row level security;
alter table public.varis_events enable row level security;
alter table public.varis_config enable row level security;
revoke all on public.varis_accounts, public.varis_contacts, public.varis_events, public.varis_config from anon, authenticated;
-- Gmail yolu: gönderilecek ileti kısa süre burada durur, Apps Script tek kullanımlık numarayla alır ve satır silinir
create table public.varis_posta (id uuid primary key default gen_random_uuid(), ileti jsonb not null, at timestamptz not null default now());
alter table public.varis_posta enable row level security;
revoke all on public.varis_posta from anon, authenticated;
