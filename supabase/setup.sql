-- =====================================================
-- HELLO WORLD — Supabase 설정
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여넣고 [Run]
-- 여러 번 실행해도 안전합니다.
-- =====================================================

-- 1) 테이블 ------------------------------------------------
-- 사이트 콘텐츠 (텍스트·메뉴·상점·스토리·이미지/mp3 목록 등) — 한 줄(id='main')에 JSON으로 저장
create table if not exists public.hw_content (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
-- 관리자 명단 (여기 등록된 계정만 수정 가능)
create table if not exists public.hw_admins (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);
-- 플레이어 (이메일로 가입한 계정)
create table if not exists public.hw_players (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  nick        text,
  last_seen   timestamptz default now(),
  created_at  timestamptz not null default now()
);
alter table public.hw_players add column if not exists email text;
-- 추방·차단 (until 이 비어 있으면 영구 차단)
create table if not exists public.hw_bans (
  user_id     uuid primary key,
  reason      text,
  until       timestamptz,
  created_by  uuid,
  created_at  timestamptz not null default now()
);

-- 접속코드 (사람마다 다른 코드 · 한 코드는 한 계정에만 연결)
create table if not exists public.hw_codes (
  code          text primary key,            -- 대문자·숫자 8자리 (화면에는 XXXX-XXXX로 표시)
  label         text,                        -- 메모 (받는 사람 이름 등)
  expires_at    timestamptz,                 -- 비어 있으면 무기한
  revoked       boolean not null default false,
  uses          integer not null default 0,
  last_used_at  timestamptz,
  created_by    uuid,
  created_at    timestamptz not null default now()
);
-- 코드를 등록한 계정 (코드마다 정원 max_uses만큼 · 기본 1명)
create table if not exists public.hw_members (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  code       text not null references public.hw_codes(code) on delete cascade,
  joined_at  timestamptz not null default now()
);
-- 코드 하나를 여러 명이 쓸 수 있도록 (정원은 hw_codes.max_uses · 비우면 무제한)
alter table public.hw_codes add column if not exists max_uses integer default 1 check (max_uses is null or max_uses >= 1);
drop index if exists public.hw_members_code_uidx;
create index if not exists hw_members_code_idx on public.hw_members(code);
-- 사이트 설정 (입장 제한 켜기/끄기)
create table if not exists public.hw_settings (
  id            integer primary key default 1 check (id = 1),
  require_code  boolean not null default true
);
insert into public.hw_settings (id) values (1) on conflict (id) do nothing;

-- 플레이어 진행 저장 (글라디·가방·장비·스토리·생활·하우징 등 — 계정마다 한 줄)
create table if not exists public.hw_saves (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- 광장: 플레이어 프로필(랭킹·구경) · 하트 · 방명록 · 라운지 · 쿠폰 · 주간 보스
create table if not exists public.hw_profiles (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  nick        text, title text, look jsonb,
  ach_pts     integer not null default 0, ach_n integer not null default 0,
  gold        bigint  not null default 0, wins  integer not null default 0,
  story       integer not null default 0, streak integer not null default 0,
  house       text,
  hearts      integer not null default 0,      -- 하트 수 (hw_heart 함수로만 증가)
  updated_at  timestamptz not null default now()
);
create table if not exists public.hw_hearts (
  from_id uuid not null references auth.users(id) on delete cascade,
  to_id   uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  primary key (from_id, to_id, day)
);
create table if not exists public.hw_guestbook (
  id bigserial primary key,
  to_id   uuid not null references auth.users(id) on delete cascade,
  from_id uuid references auth.users(id) on delete set null,
  nick text, title text,
  body text not null check (char_length(body) between 1 and 150),
  created_at timestamptz not null default now()
);
create index if not exists hw_guestbook_to_idx on public.hw_guestbook(to_id, created_at desc);
create table if not exists public.hw_lounge (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null,
  nick text, title text,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists hw_lounge_time_idx on public.hw_lounge(created_at desc);
create table if not exists public.hw_coupons (
  code text primary key,
  reward jsonb not null default '{}'::jsonb,   -- {"gold":500,"items":[{"n":"회복 물약","q":3}]}
  max_uses integer,                              -- 비우면 무제한 (계정마다 1번)
  uses integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  memo text,
  created_at timestamptz not null default now()
);
create table if not exists public.hw_coupon_uses (
  code    text not null references public.hw_coupons(code) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  used_at timestamptz not null default now(),
  primary key (code, user_id)
);
create table if not exists public.hw_boss_hits (
  id bigserial primary key,
  week text not null, day date not null,
  user_id uuid references auth.users(id) on delete cascade,
  nick text,
  dmg integer not null check (dmg between 0 and 3000),
  created_at timestamptz not null default now()
);
create index if not exists hw_boss_week_idx on public.hw_boss_hits(week);
-- 선물 (받는 사람 우편함으로 도착)
create table if not exists public.hw_gifts (
  id bigserial primary key,
  to_id   uuid not null references auth.users(id) on delete cascade,
  from_id uuid references auth.users(id) on delete set null,
  nick text, title text,
  gold integer not null default 0 check (gold between 0 and 100000),
  items jsonb not null default '{}'::jsonb,
  msg text check (msg is null or char_length(msg) <= 80),
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index if not exists hw_gifts_to_idx on public.hw_gifts(to_id, claimed_at);

-- 2) 관리자 판별 함수 --------------------------------------
create or replace function public.hw_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.hw_admins where user_id = auth.uid());
$$;

-- 유효한 접속코드로 입장한 계정인지
create or replace function public.hw_is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.hw_members m join public.hw_codes c on c.code = m.code
    where m.user_id = auth.uid() and not c.revoked and (c.expires_at is null or c.expires_at > now())
  );
$$;
-- 게임 콘텐츠를 볼 수 있는지 (입장 제한이 꺼져 있거나, 코드 입장자이거나, 관리자)
create or replace function public.hw_can_play()
returns boolean language sql stable security definer set search_path = public as $$
  select not coalesce((select require_code from public.hw_settings where id = 1), false)
         or public.hw_is_member() or public.hw_is_admin();
$$;
-- 사이트가 부팅할 때 묻는 상태
create or replace function public.hw_access()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'gate',   coalesce((select require_code from public.hw_settings where id = 1), false),
    'member', public.hw_is_member(),
    'admin',  public.hw_is_admin());
$$;
-- 로그인한 실제 계정인지 (익명 계정 제외)
create or replace function public.hw_is_user()
returns boolean language sql stable as $$
  select auth.uid() is not null and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;
-- 코드 상태 확인 (가입 화면에서 미리 검사)
create or replace function public.hw_check_code(p_code text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  v_code text := regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
  c public.hw_codes;
begin
  select * into c from public.hw_codes where code = v_code;
  if not found then perform pg_sleep(0.6); return json_build_object('ok', false, 'reason', 'invalid'); end if;
  if c.revoked then return json_build_object('ok', false, 'reason', 'revoked'); end if;
  if c.expires_at is not null and c.expires_at <= now() then return json_build_object('ok', false, 'reason', 'expired'); end if;
  if exists (select 1 from public.hw_members where code = v_code and user_id = auth.uid()) then return json_build_object('ok', true); end if;
  if c.max_uses is not null and (select count(*) from public.hw_members where code = v_code) >= c.max_uses then
    return json_build_object('ok', false, 'reason', case when c.max_uses = 1 then 'used' else 'full' end); end if;
  return json_build_object('ok', true, 'left', case when c.max_uses is null then null else c.max_uses - (select count(*) from public.hw_members where code = v_code) end);
end;
$$;
-- 접속코드를 내 계정에 등록 (코드 하나는 계정 하나에만)
create or replace function public.hw_redeem(p_code text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  v_code text := regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
  c public.hw_codes;
  uid uuid := auth.uid();
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into c from public.hw_codes where code = v_code for update;   -- 동시에 여러 명이 넣어도 정원을 넘지 않게 잠금
  if not found then perform pg_sleep(0.6); return json_build_object('ok', false, 'reason', 'invalid'); end if;
  if c.revoked then return json_build_object('ok', false, 'reason', 'revoked'); end if;
  if c.expires_at is not null and c.expires_at <= now() then return json_build_object('ok', false, 'reason', 'expired'); end if;
  if c.max_uses is not null and not exists (select 1 from public.hw_members where code = v_code and user_id = uid)
     and (select count(*) from public.hw_members where code = v_code) >= c.max_uses then
    return json_build_object('ok', false, 'reason', case when c.max_uses = 1 then 'used' else 'full' end); end if;
  insert into public.hw_members (user_id, code) values (uid, v_code)
    on conflict (user_id) do update set code = excluded.code, joined_at = now();
  update public.hw_codes set uses = uses + 1, last_used_at = now() where code = v_code;
  return json_build_object('ok', true, 'label', c.label);
end;
$$;
-- 접속 기록 (닉네임·이메일·마지막 접속)
create or replace function public.hw_touch(p_nick text default null)
returns void language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if not public.hw_is_user() then return; end if;
  insert into public.hw_players (user_id, nick, email, last_seen)
  values (uid,
          coalesce(nullif(left(trim(p_nick), 16), ''), (select left(raw_user_meta_data ->> 'nick', 16) from auth.users where id = uid), '기록자'),
          (select email from auth.users where id = uid), now())
  on conflict (user_id) do update
    set nick = coalesce(nullif(left(trim(p_nick), 16), ''), public.hw_players.nick),
        email = excluded.email, last_seen = now();
end;
$$;
-- 회원 탈퇴 (본인 계정 삭제 · 관리자 계정은 제외)
create or replace function public.hw_delete_me()
returns void language sql volatile security definer set search_path = public, auth as $$
  delete from auth.users where id = auth.uid() and not public.hw_is_admin();
$$;
-- ===== 광장 함수 =====
create or replace function public.hw_kst_day() returns date language sql stable as $$ select (now() at time zone 'Asia/Seoul')::date $$;
create or replace function public.hw_week() returns text language sql stable as $$ select to_char(now() at time zone 'Asia/Seoul', 'IYYY-"W"IW') $$;
create or replace function public.hw_banned() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.hw_bans where user_id = auth.uid() and (until is null or until > now()));
$$;
create or replace function public.hw_my_name(out nick text, out title text) language sql stable security definer set search_path = public as $$
  select coalesce((select p.nick from public.hw_profiles p where p.user_id = auth.uid()), (select pl.nick from public.hw_players pl where pl.user_id = auth.uid()), '기록자'),
         (select p.title from public.hw_profiles p where p.user_id = auth.uid());
$$;
-- 하트 (같은 사람에게 하루 1번)
create or replace function public.hw_heart(p_to uuid) returns json language plpgsql volatile security definer set search_path = public as $$
declare n integer;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_to = auth.uid() then return json_build_object('ok', false, 'reason', 'self'); end if;
  insert into public.hw_hearts (from_id, to_id, day) values (auth.uid(), p_to, public.hw_kst_day()) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return json_build_object('ok', false, 'reason', 'today'); end if;
  update public.hw_profiles set hearts = hearts + 1 where user_id = p_to;
  return json_build_object('ok', true);
end; $$;
-- 라운지 글 (5초에 1번)
create or replace function public.hw_lounge_post(p_body text) returns json language plpgsql volatile security definer set search_path = public as $$
declare b text := btrim(coalesce(p_body, '')); me record; nid bigint;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if char_length(b) < 1 or char_length(b) > 300 then return json_build_object('ok', false, 'reason', 'length'); end if;
  if exists (select 1 from public.hw_lounge where user_id = auth.uid() and created_at > now() - interval '5 seconds') then return json_build_object('ok', false, 'reason', 'slow'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_lounge (user_id, nick, title, body) values (auth.uid(), me.nick, me.title, b) returning id into nid;
  return json_build_object('ok', true, 'id', nid);
end; $$;
-- 방명록 (5초에 1번)
create or replace function public.hw_guest_post(p_to uuid, p_body text) returns json language plpgsql volatile security definer set search_path = public as $$
declare b text := btrim(coalesce(p_body, '')); me record;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if char_length(b) < 1 or char_length(b) > 150 then return json_build_object('ok', false, 'reason', 'length'); end if;
  if not exists (select 1 from auth.users where id = p_to) then return json_build_object('ok', false, 'reason', 'nouser'); end if;
  if exists (select 1 from public.hw_guestbook where from_id = auth.uid() and created_at > now() - interval '5 seconds') then return json_build_object('ok', false, 'reason', 'slow'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_guestbook (to_id, from_id, nick, title, body) values (p_to, auth.uid(), me.nick, me.title, b);
  return json_build_object('ok', true);
end; $$;
-- 쿠폰 (계정마다 1번)
create or replace function public.hw_redeem_coupon(p_code text) returns json language plpgsql volatile security definer set search_path = public as $$
declare v text := upper(btrim(coalesce(p_code, ''))); c public.hw_coupons;
begin
  if not public.hw_is_user() or not public.hw_can_play() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into c from public.hw_coupons where code = v for update;
  if not found or not c.active then perform pg_sleep(0.5); return json_build_object('ok', false, 'reason', 'invalid'); end if;
  if c.expires_at is not null and c.expires_at <= now() then return json_build_object('ok', false, 'reason', 'expired'); end if;
  if c.max_uses is not null and c.uses >= c.max_uses then return json_build_object('ok', false, 'reason', 'soldout'); end if;
  begin
    insert into public.hw_coupon_uses (code, user_id) values (v, auth.uid());
  exception when unique_violation then return json_build_object('ok', false, 'reason', 'used'); end;
  update public.hw_coupons set uses = uses + 1 where code = v;
  return json_build_object('ok', true, 'reward', c.reward);
end; $$;
-- 주간 보스 (하루 도전 횟수는 관리자 설정 data.weekly.tries, 기본 3)
create or replace function public.hw_boss_tries() returns integer language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(data #>> '{weekly,tries}', '')::integer from public.hw_content where id = 'main'), 3);
$$;
create or replace function public.hw_boss_hit(p_dmg integer) returns json language plpgsql volatile security definer set search_path = public as $$
declare used integer; me record; d integer := least(greatest(coalesce(p_dmg, 0), 0), 3000);
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select count(*) into used from public.hw_boss_hits where user_id = auth.uid() and day = public.hw_kst_day();
  if used >= public.hw_boss_tries() then return json_build_object('ok', false, 'reason', 'tries'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_boss_hits (week, day, user_id, nick, dmg) values (public.hw_week(), public.hw_kst_day(), auth.uid(), me.nick, d);
  return json_build_object('ok', true, 'dmg', d, 'tries_left', public.hw_boss_tries() - used - 1);
end; $$;
create or replace function public.hw_boss_state() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'week', public.hw_week(),
    'total', coalesce((select sum(dmg) from public.hw_boss_hits where week = public.hw_week()), 0),
    'my', coalesce((select sum(dmg) from public.hw_boss_hits where week = public.hw_week() and user_id = auth.uid()), 0),
    'tries_left', greatest(public.hw_boss_tries() - (select count(*) from public.hw_boss_hits where user_id = auth.uid() and day = public.hw_kst_day()), 0),
    'tries', public.hw_boss_tries(),
    'players', (select count(distinct user_id) from public.hw_boss_hits where week = public.hw_week()),
    'top', coalesce((select json_agg(t) from (select user_id, max(nick) as nick, sum(dmg) as dmg from public.hw_boss_hits where week = public.hw_week() group by user_id order by sum(dmg) desc limit 10) t), '[]'::json));
$$;
-- 선물 보내기 (하루 20번까지) · 받기 (한 번만)
create or replace function public.hw_gift_send(p_to uuid, p_gold integer, p_items jsonb, p_msg text) returns json language plpgsql volatile security definer set search_path = public as $$
declare me record; g integer := coalesce(p_gold, 0); it jsonb := coalesce(p_items, '{}'::jsonb); n integer; bad integer; m text := nullif(btrim(coalesce(p_msg, '')), '');
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_to = auth.uid() then return json_build_object('ok', false, 'reason', 'self'); end if;
  if not exists (select 1 from public.hw_profiles where user_id = p_to) then return json_build_object('ok', false, 'reason', 'nouser'); end if;
  if jsonb_typeof(it) <> 'object' or g < 0 or g > 100000 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  select count(*), count(*) filter (where jsonb_typeof(value) <> 'number' or (value)::text::numeric < 1 or (value)::text::numeric > 999 or (value)::text::numeric <> floor((value)::text::numeric)) into n, bad from jsonb_each(it);
  if bad > 0 or n > 10 or (n = 0 and g = 0) then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if m is not null and char_length(m) > 80 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if (select count(*) from public.hw_gifts where from_id = auth.uid() and created_at >= (public.hw_kst_day()::timestamp at time zone 'Asia/Seoul')) >= 20 then return json_build_object('ok', false, 'reason', 'limit'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_gifts (to_id, from_id, nick, title, gold, items, msg) values (p_to, auth.uid(), me.nick, me.title, g, it, m);
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_gift_claim(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare r record;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  update public.hw_gifts set claimed_at = now() where id = p_id and to_id = auth.uid() and claimed_at is null returning gold, items into r;
  if not found then return json_build_object('ok', false, 'reason', 'claimed'); end if;
  return json_build_object('ok', true, 'gold', r.gold, 'items', r.items);
end; $$;
grant execute on function public.hw_gift_send(uuid, integer, jsonb, text), public.hw_gift_claim(bigint) to authenticated;
grant execute on function public.hw_kst_day(), public.hw_week() to anon, authenticated;
grant execute on function public.hw_banned(), public.hw_my_name(), public.hw_boss_tries() to authenticated;
grant execute on function public.hw_heart(uuid), public.hw_lounge_post(text), public.hw_guest_post(uuid, text), public.hw_redeem_coupon(text), public.hw_boss_hit(integer), public.hw_boss_state() to authenticated;

grant execute on function public.hw_access() to anon, authenticated;
grant execute on function public.hw_check_code(text) to anon, authenticated;
grant execute on function public.hw_redeem(text) to authenticated;
grant execute on function public.hw_touch(text) to authenticated;

revoke execute on function public.hw_delete_me() from public, anon;
grant execute on function public.hw_delete_me() to authenticated;

-- 3) 보안 규칙 (RLS) ----------------------------------------
alter table public.hw_content enable row level security;
alter table public.hw_admins  enable row level security;
alter table public.hw_players enable row level security;
alter table public.hw_bans    enable row level security;
alter table public.hw_codes    enable row level security;
alter table public.hw_members  enable row level security;
alter table public.hw_settings enable row level security;
alter table public.hw_saves    enable row level security;
alter table public.hw_profiles    enable row level security;
alter table public.hw_hearts      enable row level security;
alter table public.hw_guestbook   enable row level security;
alter table public.hw_lounge      enable row level security;
alter table public.hw_coupons     enable row level security;
alter table public.hw_coupon_uses enable row level security;
alter table public.hw_boss_hits   enable row level security;
alter table public.hw_gifts       enable row level security;

drop policy if exists "content read"         on public.hw_content;
drop policy if exists "content admin insert" on public.hw_content;
drop policy if exists "content admin update" on public.hw_content;
create policy "content read"         on public.hw_content for select using (public.hw_can_play());
create policy "content admin insert" on public.hw_content for insert to authenticated with check (public.hw_is_admin());
create policy "content admin update" on public.hw_content for update to authenticated using (public.hw_is_admin()) with check (public.hw_is_admin());

drop policy if exists "admins self read" on public.hw_admins;
create policy "admins self read" on public.hw_admins for select to authenticated using (user_id = auth.uid());

drop policy if exists "players read"        on public.hw_players;
drop policy if exists "players self insert" on public.hw_players;
drop policy if exists "players self update" on public.hw_players;
create policy "players read"        on public.hw_players for select to authenticated using (user_id = auth.uid() or public.hw_is_admin());
create policy "players self insert" on public.hw_players for insert to authenticated with check (user_id = auth.uid() and public.hw_can_play());
create policy "players self update" on public.hw_players for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.hw_can_play());

drop policy if exists "bans read"        on public.hw_bans;
drop policy if exists "bans admin write" on public.hw_bans;
create policy "bans read"        on public.hw_bans for select to authenticated using (user_id = auth.uid() or public.hw_is_admin());
create policy "bans admin write" on public.hw_bans for all    to authenticated using (public.hw_is_admin()) with check (public.hw_is_admin());

drop policy if exists "codes admin"           on public.hw_codes;
drop policy if exists "members read"          on public.hw_members;
drop policy if exists "members admin delete"  on public.hw_members;
drop policy if exists "settings read"         on public.hw_settings;
drop policy if exists "settings admin write"  on public.hw_settings;
create policy "codes admin"          on public.hw_codes    for all    to authenticated using (public.hw_is_admin()) with check (public.hw_is_admin());
create policy "members read"         on public.hw_members  for select to authenticated using (user_id = auth.uid() or public.hw_is_admin());
create policy "members admin delete" on public.hw_members  for delete to authenticated using (public.hw_is_admin());
create policy "settings read"        on public.hw_settings for select using (true);
create policy "settings admin write" on public.hw_settings for all    to authenticated using (public.hw_is_admin()) with check (public.hw_is_admin());

drop policy if exists "saves read"         on public.hw_saves;
drop policy if exists "saves self insert"  on public.hw_saves;
drop policy if exists "saves self update"  on public.hw_saves;
drop policy if exists "saves admin delete" on public.hw_saves;
create policy "saves read"         on public.hw_saves for select to authenticated using (user_id = auth.uid() or public.hw_is_admin());
create policy "saves self insert"  on public.hw_saves for insert to authenticated with check (user_id = auth.uid());
create policy "saves self update"  on public.hw_saves for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "saves admin delete" on public.hw_saves for delete to authenticated using (public.hw_is_admin());

drop policy if exists "profiles read"   on public.hw_profiles;
drop policy if exists "profiles insert" on public.hw_profiles;
drop policy if exists "profiles update" on public.hw_profiles;
create policy "profiles read"   on public.hw_profiles for select using (public.hw_can_play());
create policy "profiles insert" on public.hw_profiles for insert to authenticated with check (user_id = auth.uid());
create policy "profiles update" on public.hw_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "hearts read" on public.hw_hearts;
create policy "hearts read" on public.hw_hearts for select to authenticated using (from_id = auth.uid() or to_id = auth.uid() or public.hw_is_admin());
drop policy if exists "guestbook read"   on public.hw_guestbook;
drop policy if exists "guestbook delete" on public.hw_guestbook;
create policy "guestbook read"   on public.hw_guestbook for select using (public.hw_can_play());
create policy "guestbook delete" on public.hw_guestbook for delete to authenticated using (from_id = auth.uid() or to_id = auth.uid() or public.hw_is_admin());
drop policy if exists "lounge read"   on public.hw_lounge;
drop policy if exists "lounge delete" on public.hw_lounge;
create policy "lounge read"   on public.hw_lounge for select using (public.hw_can_play());
create policy "lounge delete" on public.hw_lounge for delete to authenticated using (user_id = auth.uid() or public.hw_is_admin());
drop policy if exists "coupons admin" on public.hw_coupons;
create policy "coupons admin" on public.hw_coupons for all to authenticated using (public.hw_is_admin()) with check (public.hw_is_admin());
drop policy if exists "coupon uses read" on public.hw_coupon_uses;
create policy "coupon uses read" on public.hw_coupon_uses for select to authenticated using (user_id = auth.uid() or public.hw_is_admin());
drop policy if exists "boss read"   on public.hw_boss_hits;
drop policy if exists "boss delete" on public.hw_boss_hits;
create policy "boss read"   on public.hw_boss_hits for select to authenticated using (user_id = auth.uid() or public.hw_is_admin());
create policy "boss delete" on public.hw_boss_hits for delete to authenticated using (public.hw_is_admin());
drop policy if exists "gifts read" on public.hw_gifts;
create policy "gifts read" on public.hw_gifts for select to authenticated using (to_id = auth.uid() or from_id = auth.uid() or public.hw_is_admin());

-- 권한 (최근 Supabase 프로젝트는 SQL로 만든 테이블에 자동으로 권한을 주지 않으므로 직접 부여 · 실제 접근은 위 RLS 규칙이 제한)
grant usage on schema public to anon, authenticated;
grant select on public.hw_content, public.hw_settings to anon, authenticated;
grant insert, update on public.hw_content to authenticated;
grant select on public.hw_admins to authenticated;
grant select, insert, update on public.hw_players to authenticated;
grant select, insert, update, delete on public.hw_bans to authenticated;
grant select, insert, update, delete on public.hw_codes to authenticated;
grant select, delete on public.hw_members to authenticated;
grant insert, update on public.hw_settings to authenticated;
grant select, insert, update, delete on public.hw_saves to authenticated;
grant select on public.hw_profiles, public.hw_guestbook, public.hw_lounge to anon, authenticated;
grant insert (user_id, nick, title, look, ach_pts, ach_n, gold, wins, story, streak, house, updated_at) on public.hw_profiles to authenticated;
grant update (user_id, nick, title, look, ach_pts, ach_n, gold, wins, story, streak, house, updated_at) on public.hw_profiles to authenticated;
grant select on public.hw_hearts, public.hw_coupon_uses, public.hw_boss_hits, public.hw_gifts to authenticated;
grant delete on public.hw_guestbook, public.hw_lounge, public.hw_boss_hits to authenticated;
grant select, insert, update, delete on public.hw_coupons to authenticated;
grant execute on function public.hw_is_admin(), public.hw_is_member(), public.hw_can_play(), public.hw_is_user() to anon, authenticated;

-- 4) 실시간 (수정 즉시 반영 · 추방 즉시 적용) ---------------
do $$ begin
  alter publication supabase_realtime add table public.hw_content;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.hw_bans;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.hw_lounge;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.hw_gifts;
exception when duplicate_object then null; end $$;

-- 5) 이미지·mp3 저장소 (공개 읽기, 관리자만 올리기/삭제) -----
insert into storage.buckets (id, name, public)
values ('hw-media', 'hw-media', true)
on conflict (id) do update set public = true;

drop policy if exists "hw media read"         on storage.objects;
drop policy if exists "hw media admin insert" on storage.objects;
drop policy if exists "hw media admin update" on storage.objects;
drop policy if exists "hw media admin delete" on storage.objects;
create policy "hw media read"         on storage.objects for select using (bucket_id = 'hw-media');
create policy "hw media admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'hw-media' and public.hw_is_admin());
create policy "hw media admin update" on storage.objects for update to authenticated using (bucket_id = 'hw-media' and public.hw_is_admin());
create policy "hw media admin delete" on storage.objects for delete to authenticated using (bucket_id = 'hw-media' and public.hw_is_admin());

-- 7) 피드 (캐릭터 SNS) — 게시글 · 댓글 · 좋아요 ---------------
create table if not exists public.hw_posts (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete cascade,
  nick text, title text,
  body text not null check (char_length(body) between 1 and 280),
  likes integer not null default 0,
  comments integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists hw_posts_user_idx on public.hw_posts(user_id, id desc);
create table if not exists public.hw_comments (
  id bigserial primary key,
  post_id bigint not null references public.hw_posts(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  nick text, title text,
  body text not null check (char_length(body) between 1 and 150),
  created_at timestamptz not null default now()
);
create index if not exists hw_comments_post_idx on public.hw_comments(post_id, id);
create table if not exists public.hw_post_likes (
  post_id bigint not null references public.hw_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
-- 댓글 삭제(본인·관리자) 시 댓글 수 자동 감소
create or replace function public.hw_comment_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.hw_posts set comments = greatest(comments - 1, 0) where id = old.post_id;
  return old;
end; $$;
drop trigger if exists hw_comment_count_del on public.hw_comments;
create trigger hw_comment_count_del after delete on public.hw_comments for each row execute function public.hw_comment_count();
-- 글 올리기 (10초에 1번)
create or replace function public.hw_post_create(p_body text) returns json language plpgsql volatile security definer set search_path = public as $$
declare b text := btrim(coalesce(p_body, '')); me record; nid bigint;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if char_length(b) < 1 or char_length(b) > 280 then return json_build_object('ok', false, 'reason', 'length'); end if;
  if exists (select 1 from public.hw_posts where user_id = auth.uid() and created_at > now() - interval '10 seconds') then return json_build_object('ok', false, 'reason', 'slow'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_posts (user_id, nick, title, body) values (auth.uid(), me.nick, me.title, b) returning id into nid;
  return json_build_object('ok', true, 'id', nid);
end; $$;
-- 좋아요 (누르면 켜고, 다시 누르면 끔)
create or replace function public.hw_post_like(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare n integer; liked boolean; c integer;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  perform 1 from public.hw_posts where id = p_id for update;
  if not found then return json_build_object('ok', false, 'reason', 'nopost'); end if;
  delete from public.hw_post_likes where post_id = p_id and user_id = auth.uid();
  get diagnostics n = row_count;
  if n > 0 then liked := false;
  else insert into public.hw_post_likes (post_id, user_id) values (p_id, auth.uid()); liked := true; end if;
  update public.hw_posts set likes = (select count(*) from public.hw_post_likes where post_id = p_id) where id = p_id returning likes into c;
  return json_build_object('ok', true, 'liked', liked, 'likes', c);
end; $$;
-- 댓글 달기 (5초에 1번)
create or replace function public.hw_comment_add(p_post bigint, p_body text) returns json language plpgsql volatile security definer set search_path = public as $$
declare b text := btrim(coalesce(p_body, '')); me record; nid bigint; c integer;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if char_length(b) < 1 or char_length(b) > 150 then return json_build_object('ok', false, 'reason', 'length'); end if;
  if not exists (select 1 from public.hw_posts where id = p_post) then return json_build_object('ok', false, 'reason', 'nopost'); end if;
  if exists (select 1 from public.hw_comments where user_id = auth.uid() and created_at > now() - interval '5 seconds') then return json_build_object('ok', false, 'reason', 'slow'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_comments (post_id, user_id, nick, title, body) values (p_post, auth.uid(), me.nick, me.title, b) returning id into nid;
  update public.hw_posts set comments = comments + 1 where id = p_post returning comments into c;
  return json_build_object('ok', true, 'id', nid, 'comments', c);
end; $$;
revoke execute on function public.hw_comment_count() from public, anon, authenticated;
grant execute on function public.hw_post_create(text), public.hw_post_like(bigint), public.hw_comment_add(bigint, text) to authenticated;

alter table public.hw_posts      enable row level security;
alter table public.hw_comments   enable row level security;
alter table public.hw_post_likes enable row level security;
drop policy if exists "posts read"      on public.hw_posts;
drop policy if exists "posts delete"    on public.hw_posts;
drop policy if exists "comments read"   on public.hw_comments;
drop policy if exists "comments delete" on public.hw_comments;
drop policy if exists "likes read"      on public.hw_post_likes;
create policy "posts read"      on public.hw_posts      for select using (public.hw_can_play());
create policy "posts delete"    on public.hw_posts      for delete to authenticated using (user_id = auth.uid() or public.hw_is_admin());
create policy "comments read"   on public.hw_comments   for select using (public.hw_can_play());
create policy "comments delete" on public.hw_comments   for delete to authenticated using (user_id = auth.uid() or public.hw_is_admin());
create policy "likes read"      on public.hw_post_likes for select to authenticated using (user_id = auth.uid() or public.hw_is_admin());
grant select on public.hw_posts, public.hw_comments to anon, authenticated;
grant delete on public.hw_posts, public.hw_comments to authenticated;
grant select on public.hw_post_likes to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.hw_posts;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.hw_comments;
exception when duplicate_object then null; end $$;
-- 댓글 삭제 이벤트가 실시간으로 어느 글의 것인지 알 수 있게
alter table public.hw_comments replica identity full;

-- 8) 채팅 (월드 · 1:1 귓속말) — 실시간 ---------------------------
create table if not exists public.hw_chat (
  id bigserial primary key,
  ch text not null check (ch in ('world','whisper')),
  user_id uuid references auth.users(id) on delete cascade,
  nick text, title text,
  to_id uuid references auth.users(id) on delete cascade,
  to_nick text,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists hw_chat_world_idx on public.hw_chat(ch, id desc);
create index if not exists hw_chat_to_idx on public.hw_chat(to_id, id desc);
create index if not exists hw_chat_from_idx on public.hw_chat(user_id, id desc);
-- 보내기 (1초에 1번 · 귓속말은 명단에 있는 다른 시드에게만)
create or replace function public.hw_chat_send(p_ch text, p_body text, p_to uuid default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare b text := btrim(coalesce(p_body, '')); me record; nid bigint; tn text;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_ch not in ('world','whisper') then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if char_length(b) < 1 or char_length(b) > 200 then return json_build_object('ok', false, 'reason', 'length'); end if;
  if exists (select 1 from public.hw_chat where user_id = auth.uid() and created_at > now() - interval '1 second') then return json_build_object('ok', false, 'reason', 'slow'); end if;
  if p_ch = 'whisper' then
    if p_to is null or p_to = auth.uid() then return json_build_object('ok', false, 'reason', 'self'); end if;
    select coalesce(p.nick, pl.nick) into tn from auth.users u left join public.hw_profiles p on p.user_id = u.id left join public.hw_players pl on pl.user_id = u.id where u.id = p_to;
    if not found then return json_build_object('ok', false, 'reason', 'nouser'); end if;
  end if;
  select * into me from public.hw_my_name();
  insert into public.hw_chat (ch, user_id, nick, title, to_id, to_nick, body)
    values (p_ch, auth.uid(), me.nick, me.title, case when p_ch = 'whisper' then p_to end, case when p_ch = 'whisper' then tn end, b)
    returning id into nid;
  return json_build_object('ok', true, 'id', nid);
end; $$;
grant execute on function public.hw_chat_send(text, text, uuid) to authenticated;
alter table public.hw_chat enable row level security;
drop policy if exists "chat read"   on public.hw_chat;
drop policy if exists "chat delete" on public.hw_chat;
create policy "chat read"   on public.hw_chat for select to authenticated using ((ch = 'world' and public.hw_can_play()) or user_id = auth.uid() or to_id = auth.uid() or public.hw_is_admin());
create policy "chat delete" on public.hw_chat for delete to authenticated using (user_id = auth.uid() or public.hw_is_admin());
grant select, delete on public.hw_chat to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.hw_chat;
exception when duplicate_object then null; end $$;

-- 9) 친구 · 협동 전투 초대 — 실시간 --------------------------------
-- 친구 한 쌍은 (a < b) 한 줄로 저장. status: wait(신청 중) / ok(친구)
create table if not exists public.hw_friends (
  a uuid not null references auth.users(id) on delete cascade,
  b uuid not null references auth.users(id) on delete cascade,
  from_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'wait' check (status in ('wait','ok')),
  created_at timestamptz not null default now(),
  primary key (a, b), check (a < b)
);
create index if not exists hw_friends_b_idx on public.hw_friends(b);
-- 친구 신청 (상대가 먼저 신청해 둔 상태면 바로 친구가 됨 · 친구는 200명까지)
create or replace function public.hw_friend_req(p_to uuid) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid; y uuid; r record;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_to is null or p_to = auth.uid() then return json_build_object('ok', false, 'reason', 'self'); end if;
  if not exists (select 1 from auth.users where id = p_to) then return json_build_object('ok', false, 'reason', 'nouser'); end if;
  x := least(auth.uid(), p_to); y := greatest(auth.uid(), p_to);
  select * into r from public.hw_friends where a = x and b = y for update;
  if found then
    if r.status = 'ok' then return json_build_object('ok', true, 'state', 'friend'); end if;
    if r.from_id = auth.uid() then return json_build_object('ok', true, 'state', 'sent'); end if;
    update public.hw_friends set status = 'ok' where a = x and b = y;
    return json_build_object('ok', true, 'state', 'friend');
  end if;
  if (select count(*) from public.hw_friends where (a = auth.uid() or b = auth.uid())) >= 200 then return json_build_object('ok', false, 'reason', 'limit'); end if;
  insert into public.hw_friends (a, b, from_id) values (x, y, auth.uid());
  return json_build_object('ok', true, 'state', 'sent');
end; $$;
-- 신청 수락 · 거절
create or replace function public.hw_friend_ans(p_from uuid, p_ok boolean) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_from); y uuid := greatest(auth.uid(), p_from);
begin
  if not public.hw_is_user() or not public.hw_can_play() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_ok then update public.hw_friends set status = 'ok' where a = x and b = y and status = 'wait' and from_id = p_from;
  else delete from public.hw_friends where a = x and b = y and status = 'wait' and from_id = p_from; end if;
  if not found then return json_build_object('ok', false, 'reason', 'gone'); end if;
  return json_build_object('ok', true);
end; $$;
-- 친구 삭제 · 보낸 신청 취소
create or replace function public.hw_friend_del(p_other uuid) returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  delete from public.hw_friends where a = least(auth.uid(), p_other) and b = greatest(auth.uid(), p_other);
  return json_build_object('ok', true);
end; $$;
-- 협동 전투 초대: 친구에게만 · 같은 친구에게 5초에 1번 · 응답은 2분 안에
create table if not exists public.hw_coop_inv (
  id bigserial primary key,
  from_id uuid not null references auth.users(id) on delete cascade,
  from_nick text, from_title text, from_role text, from_lv integer,
  to_id uuid not null references auth.users(id) on delete cascade,
  to_nick text, to_role text, to_lv integer,
  co integer not null default 0,
  status text not null default 'wait' check (status in ('wait','ok','no')),
  created_at timestamptz not null default now()
);
create index if not exists hw_coop_inv_to_idx on public.hw_coop_inv(to_id, id desc);
create index if not exists hw_coop_inv_from_idx on public.hw_coop_inv(from_id, id desc);
create or replace function public.hw_coop_invite(p_to uuid, p_co integer, p_role text default null, p_lv integer default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare me record; nid bigint;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if not exists (select 1 from public.hw_friends where a = least(auth.uid(), p_to) and b = greatest(auth.uid(), p_to) and status = 'ok') then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  if exists (select 1 from public.hw_coop_inv where from_id = auth.uid() and to_id = p_to and created_at > now() - interval '5 seconds') then return json_build_object('ok', false, 'reason', 'slow'); end if;
  delete from public.hw_coop_inv where created_at < now() - interval '1 day';
  update public.hw_coop_inv set status = 'no' where from_id = auth.uid() and to_id = p_to and status = 'wait';
  select * into me from public.hw_my_name();
  insert into public.hw_coop_inv (from_id, from_nick, from_title, from_role, from_lv, to_id, to_nick, co)
    values (auth.uid(), me.nick, me.title, left(p_role, 12), p_lv, p_to, (select nick from public.hw_profiles where user_id = p_to), greatest(0, coalesce(p_co, 0)))
    returning id into nid;
  return json_build_object('ok', true, 'id', nid);
end; $$;
create or replace function public.hw_coop_answer(p_id bigint, p_ok boolean, p_role text default null, p_lv integer default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare me record;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into me from public.hw_my_name();
  update public.hw_coop_inv set status = case when p_ok then 'ok' else 'no' end, to_nick = coalesce(me.nick, to_nick), to_role = left(p_role, 12), to_lv = p_lv
    where id = p_id and to_id = auth.uid() and status = 'wait' and created_at > now() - interval '2 minutes';
  if not found then return json_build_object('ok', false, 'reason', 'gone'); end if;
  return json_build_object('ok', true);
end; $$;
grant execute on function public.hw_friend_req(uuid) to authenticated;
grant execute on function public.hw_friend_ans(uuid, boolean) to authenticated;
grant execute on function public.hw_friend_del(uuid) to authenticated;
grant execute on function public.hw_coop_invite(uuid, integer, text, integer) to authenticated;
grant execute on function public.hw_coop_answer(bigint, boolean, text, integer) to authenticated;
alter table public.hw_friends enable row level security;
alter table public.hw_coop_inv enable row level security;
drop policy if exists "friends read" on public.hw_friends;
drop policy if exists "coop inv read" on public.hw_coop_inv;
create policy "friends read"  on public.hw_friends  for select to authenticated using (a = auth.uid() or b = auth.uid());
create policy "coop inv read" on public.hw_coop_inv for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());
grant select on public.hw_friends, public.hw_coop_inv to authenticated;
alter table public.hw_friends replica identity full;   -- 친구 삭제도 실시간으로 양쪽에 전달
do $$ begin
  alter publication supabase_realtime add table public.hw_friends;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.hw_coop_inv;
exception when duplicate_object then null; end $$;

-- 10) 채팅 확장: 파티 · 1:1(귓속말) · 그룹 ----------------------------
alter table public.hw_chat add column if not exists to_ids uuid[];
alter table public.hw_chat add column if not exists grp bigint;
alter table public.hw_chat drop constraint if exists hw_chat_ch_check;
alter table public.hw_chat add constraint hw_chat_ch_check check (ch in ('world','whisper','party','group'));
create index if not exists hw_chat_grp_idx on public.hw_chat(grp, id desc);
create table if not exists public.hw_groups (
  id bigserial primary key,
  name text not null check (char_length(name) between 1 and 20),
  owner uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.hw_group_members (
  grp bigint not null references public.hw_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (grp, user_id)
);
create index if not exists hw_group_members_user_idx on public.hw_group_members(user_id);
create or replace function public.hw_in_group(p_grp bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.hw_group_members where grp = p_grp and user_id = auth.uid())
$$;
create or replace function public.hw_is_friend(p_other uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.hw_friends where a = least(auth.uid(), p_other) and b = greatest(auth.uid(), p_other) and status = 'ok')
$$;
-- 그룹 만들기 (친구만 초대 · 나 포함 20명까지)
create or replace function public.hw_group_create(p_name text, p_members uuid[]) returns json language plpgsql volatile security definer set search_path = public as $$
declare n text := btrim(coalesce(p_name, '')); gid bigint; u uuid;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if char_length(n) < 1 or char_length(n) > 20 then return json_build_object('ok', false, 'reason', 'name'); end if;
  if p_members is null or cardinality(p_members) < 1 then return json_build_object('ok', false, 'reason', 'empty'); end if;
  if cardinality(p_members) > 19 then return json_build_object('ok', false, 'reason', 'many'); end if;
  if (select count(*) from public.hw_group_members where user_id = auth.uid()) >= 30 then return json_build_object('ok', false, 'reason', 'limit'); end if;
  foreach u in array p_members loop
    if u = auth.uid() or not public.hw_is_friend(u) then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  end loop;
  insert into public.hw_groups (name, owner) values (n, auth.uid()) returning id into gid;
  insert into public.hw_group_members (grp, user_id) values (gid, auth.uid());
  insert into public.hw_group_members (grp, user_id) select gid, x from unnest(p_members) x on conflict do nothing;
  return json_build_object('ok', true, 'id', gid);
end; $$;
-- 그룹에 친구 초대 (그룹 멤버만)
create or replace function public.hw_group_add(p_grp bigint, p_user uuid) returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hw_is_user() or not public.hw_in_group(p_grp) then return json_build_object('ok', false, 'reason', 'login'); end if;
  if not public.hw_is_friend(p_user) then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  if (select count(*) from public.hw_group_members where grp = p_grp) >= 20 then return json_build_object('ok', false, 'reason', 'many'); end if;
  insert into public.hw_group_members (grp, user_id) values (p_grp, p_user) on conflict do nothing;
  return json_build_object('ok', true);
end; $$;
-- 그룹 나가기 (마지막 사람이 나가면 그룹 삭제)
create or replace function public.hw_group_leave(p_grp bigint) returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  delete from public.hw_group_members where grp = p_grp and user_id = auth.uid();
  if not exists (select 1 from public.hw_group_members where grp = p_grp) then delete from public.hw_groups where id = p_grp; end if;
  return json_build_object('ok', true);
end; $$;
-- 보내기: world(전체) · whisper(1:1) · party(파티원 목록 · 친구만) · group(그룹 멤버만) · 1초에 1번
drop function if exists public.hw_chat_send(text, text, uuid);
create or replace function public.hw_chat_send(p_ch text, p_body text, p_to uuid default null, p_tos uuid[] default null, p_grp bigint default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare b text := btrim(coalesce(p_body, '')); me record; nid bigint; tn text; u uuid;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_ch not in ('world','whisper','party','group') then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if char_length(b) < 1 or char_length(b) > 200 then return json_build_object('ok', false, 'reason', 'length'); end if;
  if exists (select 1 from public.hw_chat where user_id = auth.uid() and created_at > now() - interval '1 second') then return json_build_object('ok', false, 'reason', 'slow'); end if;
  if p_ch = 'whisper' then
    if p_to is null or p_to = auth.uid() then return json_build_object('ok', false, 'reason', 'self'); end if;
    select coalesce(p.nick, pl.nick) into tn from auth.users au left join public.hw_profiles p on p.user_id = au.id left join public.hw_players pl on pl.user_id = au.id where au.id = p_to;
    if not found then return json_build_object('ok', false, 'reason', 'nouser'); end if;
  elsif p_ch = 'party' then
    if p_tos is null or cardinality(p_tos) < 1 then return json_build_object('ok', false, 'reason', 'noparty'); end if;
    if cardinality(p_tos) > 3 then return json_build_object('ok', false, 'reason', 'bad'); end if;
    foreach u in array p_tos loop
      if u = auth.uid() or not public.hw_is_friend(u) then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
    end loop;
  elsif p_ch = 'group' then
    if p_grp is null or not public.hw_in_group(p_grp) then return json_build_object('ok', false, 'reason', 'nogroup'); end if;
  end if;
  select * into me from public.hw_my_name();
  insert into public.hw_chat (ch, user_id, nick, title, to_id, to_nick, to_ids, grp, body)
    values (p_ch, auth.uid(), me.nick, me.title,
            case when p_ch = 'whisper' then p_to end, case when p_ch = 'whisper' then tn end,
            case when p_ch = 'party' then p_tos end, case when p_ch = 'group' then p_grp end, b)
    returning id into nid;
  return json_build_object('ok', true, 'id', nid);
end; $$;
grant execute on function public.hw_chat_send(text, text, uuid, uuid[], bigint) to authenticated;
grant execute on function public.hw_group_create(text, uuid[]) to authenticated;
grant execute on function public.hw_group_add(bigint, uuid) to authenticated;
grant execute on function public.hw_group_leave(bigint) to authenticated;
grant execute on function public.hw_in_group(bigint) to authenticated;
grant execute on function public.hw_is_friend(uuid) to authenticated;
drop policy if exists "chat read" on public.hw_chat;
create policy "chat read" on public.hw_chat for select to authenticated using (
  (ch = 'world' and public.hw_can_play()) or user_id = auth.uid() or to_id = auth.uid()
  or auth.uid() = any(to_ids) or (ch = 'group' and public.hw_in_group(grp)) or public.hw_is_admin());
alter table public.hw_groups enable row level security;
alter table public.hw_group_members enable row level security;
drop policy if exists "groups read" on public.hw_groups;
drop policy if exists "group members read" on public.hw_group_members;
create policy "groups read" on public.hw_groups for select to authenticated using (public.hw_in_group(id));
create policy "group members read" on public.hw_group_members for select to authenticated using (public.hw_in_group(grp) or user_id = auth.uid());
grant select on public.hw_groups, public.hw_group_members to authenticated;
alter table public.hw_group_members replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.hw_group_members;
exception when duplicate_object then null; end $$;

-- 11) 피드 대댓글 (댓글에 답글 · 한 단계) ---------------------------
alter table public.hw_comments add column if not exists parent_id bigint references public.hw_comments(id) on delete cascade;
create index if not exists hw_comments_parent_idx on public.hw_comments(parent_id);
drop function if exists public.hw_comment_add(bigint, text);
create or replace function public.hw_comment_add(p_post bigint, p_body text, p_parent bigint default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare b text := btrim(coalesce(p_body, '')); me record; nid bigint; c integer; par record;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if char_length(b) < 1 or char_length(b) > 150 then return json_build_object('ok', false, 'reason', 'length'); end if;
  if not exists (select 1 from public.hw_posts where id = p_post) then return json_build_object('ok', false, 'reason', 'nopost'); end if;
  if p_parent is not null then
    select id, post_id, parent_id into par from public.hw_comments where id = p_parent;
    if not found or par.post_id <> p_post then return json_build_object('ok', false, 'reason', 'noparent'); end if;
    if par.parent_id is not null then p_parent := par.parent_id; end if;   -- 답글의 답글은 같은 댓글 아래로
  end if;
  if exists (select 1 from public.hw_comments where user_id = auth.uid() and created_at > now() - interval '5 seconds') then return json_build_object('ok', false, 'reason', 'slow'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_comments (post_id, user_id, nick, title, body, parent_id) values (p_post, auth.uid(), me.nick, me.title, b, p_parent) returning id into nid;
  update public.hw_posts set comments = comments + 1 where id = p_post returning comments into c;
  return json_build_object('ok', true, 'id', nid, 'comments', c, 'parent', p_parent);
end; $$;
grant execute on function public.hw_comment_add(bigint, text, bigint) to authenticated;

-- 12) 거래소 (실제 판매·구매 — 판매 대금은 판매자 우편함으로) -------------------
create table if not exists public.hw_market (
  id bigserial primary key,
  seller uuid not null references auth.users(id) on delete cascade,
  seller_nick text,
  item text not null check (char_length(item) between 1 and 30),
  qty integer not null check (qty between 1 and 999),
  price integer not null check (price between 1 and 100000),
  status text not null default 'open' check (status in ('open','sold','cancel')),
  buyer uuid references auth.users(id) on delete set null,
  buyer_nick text,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists hw_market_open_idx on public.hw_market(status, id desc);
create index if not exists hw_market_seller_idx on public.hw_market(seller, id desc);
-- 판매 등록 (한 사람당 20건까지 · 총액 100,000 글라디까지 · 10초에 3건)
create or replace function public.hw_market_list(p_item text, p_qty integer, p_price integer) returns json language plpgsql volatile security definer set search_path = public as $$
declare me record; nid bigint;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_item is null or char_length(btrim(p_item)) < 1 or char_length(p_item) > 30 or p_item = '글라디' then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if p_qty is null or p_qty < 1 or p_qty > 999 or p_price is null or p_price < 1 or p_price::bigint * p_qty > 100000 then return json_build_object('ok', false, 'reason', 'price'); end if;
  if (select count(*) from public.hw_market where seller = auth.uid() and status = 'open') >= 20 then return json_build_object('ok', false, 'reason', 'limit'); end if;
  if (select count(*) from public.hw_market where seller = auth.uid() and created_at > now() - interval '10 seconds') >= 3 then return json_build_object('ok', false, 'reason', 'slow'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_market (seller, seller_nick, item, qty, price) values (auth.uid(), me.nick, btrim(p_item), p_qty, p_price) returning id into nid;
  return json_build_object('ok', true, 'id', nid);
end; $$;
-- 등록 취소 (판매자만 · 아직 안 팔린 것만) → 물건은 브라우저가 돌려받음
create or replace function public.hw_market_cancel(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare r record;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  update public.hw_market set status = 'cancel', done_at = now() where id = p_id and seller = auth.uid() and status = 'open' returning item, qty into r;
  if not found then return json_build_object('ok', false, 'reason', 'gone'); end if;
  return json_build_object('ok', true, 'item', r.item, 'qty', r.qty);
end; $$;
-- 구매: 판매 완료 처리 + 판매 대금(수수료 5% 제외)을 판매자 우편함으로
create or replace function public.hw_market_buy(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare r record; me record; tot integer; got integer;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_market where id = p_id for update;
  if not found or r.status <> 'open' then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if r.seller = auth.uid() then return json_build_object('ok', false, 'reason', 'self'); end if;
  select * into me from public.hw_my_name();
  tot := r.price * r.qty; got := floor(tot * 0.95);
  update public.hw_market set status = 'sold', buyer = auth.uid(), buyer_nick = me.nick, done_at = now() where id = p_id;
  insert into public.hw_gifts (to_id, from_id, nick, title, gold, items, msg)
    values (r.seller, auth.uid(), '거래소', null, got, '{}'::jsonb, left(format('%s ×%s 판매 대금 (구매자 %s)', r.item, r.qty, coalesce(me.nick, '시드')), 80));
  return json_build_object('ok', true, 'item', r.item, 'qty', r.qty, 'total', tot);
end; $$;
grant execute on function public.hw_market_list(text, integer, integer) to authenticated;
grant execute on function public.hw_market_cancel(bigint) to authenticated;
grant execute on function public.hw_market_buy(bigint) to authenticated;
alter table public.hw_market enable row level security;
drop policy if exists "market read" on public.hw_market;
create policy "market read" on public.hw_market for select to authenticated using ((status = 'open' and public.hw_can_play()) or seller = auth.uid() or buyer = auth.uid() or public.hw_is_admin());
grant select on public.hw_market to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.hw_market;
exception when duplicate_object then null; end $$;

-- 13) 관계 (친구 사이에 단짝 · 연인 · 가족) · 친밀도 ------------------------------
alter table public.hw_friends add column if not exists rel text check (rel is null or rel in ('단짝','연인','가족'));
alter table public.hw_friends add column if not exists rel_req text check (rel_req is null or rel_req in ('단짝','연인','가족'));
alter table public.hw_friends add column if not exists rel_from uuid;
alter table public.hw_friends add column if not exists aff integer not null default 0;
alter table public.hw_friends add column if not exists raids integer not null default 0;
alter table public.hw_friends add column if not exists last_raid timestamptz;
create table if not exists public.hw_rel_greets (
  a uuid not null, b uuid not null, user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default (now() at time zone 'Asia/Seoul')::date,
  primary key (a, b, user_id, day)
);
-- 친밀도 레벨 = 100점마다 1 (Lv.1부터) · 단짝 Lv.3 · 연인/가족 Lv.5
create or replace function public.hw_rel_need(p_type text) returns integer language sql immutable as $$
  select case p_type when '단짝' then 3 when '연인' then 5 when '가족' then 5 else 1 end
$$;
create or replace function public.hw_rel_request(p_other uuid, p_type text) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); r record;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_friends where a = x and b = y and status = 'ok' for update;
  if not found then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  if p_type = '친구' then
    update public.hw_friends set rel = null, rel_req = null, rel_from = null where a = x and b = y;
    return json_build_object('ok', true, 'state', 'set');
  end if;
  if p_type not in ('단짝','연인','가족') then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if r.rel = p_type then return json_build_object('ok', false, 'reason', 'same'); end if;
  if floor(r.aff / 100) + 1 < public.hw_rel_need(p_type) then return json_build_object('ok', false, 'reason', 'level'); end if;
  if p_type = '연인' and exists (select 1 from public.hw_friends where (a = auth.uid() or b = auth.uid()) and rel = '연인' and not (a = x and b = y)) then return json_build_object('ok', false, 'reason', 'lover'); end if;
  if r.rel_req is not null and r.rel_from = p_other and r.rel_req = p_type then   -- 상대가 같은 신청을 해 둔 상태면 바로 성립
    update public.hw_friends set rel = p_type, rel_req = null, rel_from = null where a = x and b = y;
    return json_build_object('ok', true, 'state', 'set');
  end if;
  update public.hw_friends set rel_req = p_type, rel_from = auth.uid() where a = x and b = y;
  return json_build_object('ok', true, 'state', 'sent');
end; $$;
create or replace function public.hw_rel_answer(p_other uuid, p_ok boolean) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); r record;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_friends where a = x and b = y and status = 'ok' for update;
  if not found or r.rel_req is null or r.rel_from <> p_other then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if p_ok then
    if r.rel_req = '연인' and exists (select 1 from public.hw_friends where (a = auth.uid() or b = auth.uid()) and rel = '연인' and not (a = x and b = y)) then return json_build_object('ok', false, 'reason', 'lover'); end if;
    update public.hw_friends set rel = r.rel_req, rel_req = null, rel_from = null where a = x and b = y;
  else
    update public.hw_friends set rel_req = null, rel_from = null where a = x and b = y;
  end if;
  return json_build_object('ok', true, 'rel', case when p_ok then r.rel_req end);
end; $$;
-- 인사하기: 친구마다 하루 1번 (한국 시간) · 친밀도 +10
create or replace function public.hw_rel_greet(p_other uuid) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); n integer;
begin
  if not public.hw_is_user() or not public.hw_can_play() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if not exists (select 1 from public.hw_friends where a = x and b = y and status = 'ok') then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  insert into public.hw_rel_greets (a, b, user_id) values (x, y, auth.uid()) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return json_build_object('ok', false, 'reason', 'done'); end if;
  update public.hw_friends set aff = aff + 10 where a = x and b = y returning aff into n;
  return json_build_object('ok', true, 'aff', n);
end; $$;
-- 함께 협동 전투 승리: 친구마다 1분에 1번 · 친밀도 +15 · 함께한 전투 +1
create or replace function public.hw_rel_raid(p_others uuid[]) returns json language plpgsql volatile security definer set search_path = public as $$
declare u uuid; c integer := 0;
begin
  if not public.hw_is_user() or p_others is null then return json_build_object('ok', false, 'reason', 'login'); end if;
  foreach u in array p_others[1:3] loop
    update public.hw_friends set aff = aff + 15, raids = raids + 1, last_raid = now()
      where a = least(auth.uid(), u) and b = greatest(auth.uid(), u) and status = 'ok' and (last_raid is null or last_raid < now() - interval '60 seconds');
    if found then c := c + 1; end if;
  end loop;
  return json_build_object('ok', true, 'n', c);
end; $$;
grant execute on function public.hw_rel_request(uuid, text) to authenticated;
grant execute on function public.hw_rel_answer(uuid, boolean) to authenticated;
grant execute on function public.hw_rel_greet(uuid) to authenticated;
grant execute on function public.hw_rel_raid(uuid[]) to authenticated;
alter table public.hw_rel_greets enable row level security;
drop policy if exists "rel greets read" on public.hw_rel_greets;
create policy "rel greets read" on public.hw_rel_greets for select to authenticated using (user_id = auth.uid());
grant select on public.hw_rel_greets to authenticated;

-- 14) 캐릭터 소개 · 청혼(약혼) · 결혼식 ------------------------------------------
alter table public.hw_profiles add column if not exists bio text;
do $$ begin
  alter table public.hw_profiles add constraint hw_profiles_bio_len check (bio is null or char_length(bio) <= 200);
exception when duplicate_object then null; end $$;
create or replace function public.hw_set_bio(p_bio text) returns json language plpgsql volatile security definer set search_path = public as $$
declare b text := nullif(left(btrim(coalesce(p_bio, '')), 200), '');
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  insert into public.hw_profiles (user_id, nick, bio) values (auth.uid(), (select nick from public.hw_my_name()), b)
    on conflict (user_id) do update set bio = excluded.bio;
  return json_build_object('ok', true);
end; $$;
grant execute on function public.hw_set_bio(text) to authenticated;
-- 관계 종류에 약혼 · 부부 추가 (+ 청혼 메시지)
alter table public.hw_friends add column if not exists rel_msg text;
do $$ declare c record; begin
  for c in select conname from pg_constraint where conrelid = 'public.hw_friends'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ '단짝' loop
    execute format('alter table public.hw_friends drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.hw_friends add constraint hw_friends_rel_ck check (rel is null or rel in ('단짝','연인','가족','약혼','부부'));
alter table public.hw_friends add constraint hw_friends_relreq_ck check (rel_req is null or rel_req in ('단짝','연인','가족','약혼','이혼'));
create or replace function public.hw_rel_need(p_type text) returns integer language sql immutable as $$
  select case p_type when '단짝' then 3 when '연인' then 5 when '가족' then 5 when '약혼' then 7 else 1 end
$$;
drop function if exists public.hw_rel_request(uuid, text);
create or replace function public.hw_rel_request(p_other uuid, p_type text, p_msg text default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); r record;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_friends where a = x and b = y and status = 'ok' for update;
  if not found then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  if p_type = '친구' then
    update public.hw_friends set rel = null, rel_req = null, rel_from = null, rel_msg = null where a = x and b = y;
    update public.hw_weddings set status = 'cancel' where a = x and b = y and status = 'plan';
    return json_build_object('ok', true, 'state', 'set');
  end if;
  if p_type not in ('단짝','연인','가족','약혼') then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if r.rel in ('약혼','부부') then return json_build_object('ok', false, 'reason', 'married'); end if;
  if p_type = '약혼' and coalesce(r.rel, '') <> '연인' then return json_build_object('ok', false, 'reason', 'notlover'); end if;
  if r.rel = p_type then return json_build_object('ok', false, 'reason', 'same'); end if;
  if floor(r.aff / 100) + 1 < public.hw_rel_need(p_type) then return json_build_object('ok', false, 'reason', 'level'); end if;
  if p_type in ('연인','약혼') and exists (select 1 from public.hw_friends where (a = auth.uid() or b = auth.uid()) and rel in ('연인','약혼','부부') and not (a = x and b = y)) then return json_build_object('ok', false, 'reason', 'lover'); end if;
  if r.rel_req is not null and r.rel_from = p_other and r.rel_req = p_type then
    update public.hw_friends set rel = p_type, rel_req = null, rel_from = null, rel_msg = null where a = x and b = y;
    return json_build_object('ok', true, 'state', 'set');
  end if;
  update public.hw_friends set rel_req = p_type, rel_from = auth.uid(), rel_msg = left(nullif(btrim(coalesce(p_msg, '')), ''), 120) where a = x and b = y;
  return json_build_object('ok', true, 'state', 'sent');
end; $$;
create or replace function public.hw_rel_answer(p_other uuid, p_ok boolean) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); r record;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_friends where a = x and b = y and status = 'ok' for update;
  if not found or r.rel_req is null or r.rel_from <> p_other then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if p_ok then
    if r.rel_req in ('연인','약혼') and exists (select 1 from public.hw_friends where (a = auth.uid() or b = auth.uid()) and rel in ('연인','약혼','부부') and not (a = x and b = y)) then return json_build_object('ok', false, 'reason', 'lover'); end if;
    update public.hw_friends set rel = r.rel_req, rel_req = null, rel_from = null, rel_msg = null where a = x and b = y;
  else
    update public.hw_friends set rel_req = null, rel_from = null, rel_msg = null where a = x and b = y;
  end if;
  return json_build_object('ok', true, 'rel', case when p_ok then r.rel_req end);
end; $$;
grant execute on function public.hw_rel_request(uuid, text, text) to authenticated;
grant execute on function public.hw_rel_answer(uuid, boolean) to authenticated;
-- 결혼식 일정 (모든 시드가 볼 수 있음) · 청첩장 · 식 완료
create table if not exists public.hw_weddings (
  id bigserial primary key,
  a uuid not null references auth.users(id) on delete cascade,
  b uuid not null references auth.users(id) on delete cascade,
  nick_a text, nick_b text,
  at timestamptz not null,
  msg text check (msg is null or char_length(msg) <= 120),
  status text not null default 'plan' check (status in ('plan','done','cancel')),
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists hw_weddings_status_idx on public.hw_weddings(status, at);
create or replace function public.hw_wed_plan(p_other uuid, p_at timestamptz, p_msg text default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); wid bigint; na text; nb text;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if not exists (select 1 from public.hw_friends where a = x and b = y and status = 'ok' and rel = '약혼') then return json_build_object('ok', false, 'reason', 'notengaged'); end if;
  if p_at is null or p_at < now() - interval '1 hour' or p_at > now() + interval '30 days' then return json_build_object('ok', false, 'reason', 'time'); end if;
  select nick into na from public.hw_profiles where user_id = x; select nick into nb from public.hw_profiles where user_id = y;
  select id into wid from public.hw_weddings where a = x and b = y and status = 'plan';
  if found then update public.hw_weddings set at = p_at, msg = left(nullif(btrim(coalesce(p_msg, '')), ''), 120), nick_a = coalesce(na, nick_a), nick_b = coalesce(nb, nick_b) where id = wid;
  else insert into public.hw_weddings (a, b, nick_a, nick_b, at, msg) values (x, y, na, nb, p_at, left(nullif(btrim(coalesce(p_msg, '')), ''), 120)) returning id into wid; end if;
  return json_build_object('ok', true, 'id', wid);
end; $$;
create or replace function public.hw_wed_invite(p_id bigint, p_to uuid[]) returns json language plpgsql volatile security definer set search_path = public as $$
declare w record; me record; u uuid; n integer := 0; m text;
begin
  if not public.hw_is_user() or p_to is null then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into w from public.hw_weddings where id = p_id and status = 'plan' and (a = auth.uid() or b = auth.uid());
  if not found then return json_build_object('ok', false, 'reason', 'gone'); end if;
  select * into me from public.hw_my_name();
  m := left(format('%s ♥ %s 결혼식 초대 · %s · 별빛 예배당', coalesce(w.nick_a, '시드'), coalesce(w.nick_b, '시드'), to_char(w.at at time zone 'Asia/Seoul', 'MM/DD HH24:MI')), 80);
  foreach u in array p_to[1:30] loop
    if u is null or u = w.a or u = w.b or not public.hw_is_friend(u) then continue; end if;
    if exists (select 1 from public.hw_gifts where to_id = u and msg = m) then continue; end if;
    insert into public.hw_gifts (to_id, from_id, nick, title, gold, items, msg) values (u, auth.uid(), me.nick, me.title, 0, '{"청첩장":1}'::jsonb, m);
    n := n + 1;
  end loop;
  return json_build_object('ok', true, 'n', n);
end; $$;
create or replace function public.hw_wed_complete(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare w record;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into w from public.hw_weddings where id = p_id and (a = auth.uid() or b = auth.uid()) for update;
  if not found then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if w.status = 'done' then return json_build_object('ok', true, 'already', true); end if;
  if w.status <> 'plan' then return json_build_object('ok', false, 'reason', 'gone'); end if;
  update public.hw_friends set rel = '부부', rel_req = null, rel_from = null, rel_msg = null where a = w.a and b = w.b and status = 'ok' and rel in ('약혼','부부');
  if not found then return json_build_object('ok', false, 'reason', 'notengaged'); end if;
  update public.hw_weddings set status = 'done', done_at = now() where id = p_id;
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_wed_cancel(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  update public.hw_weddings set status = 'cancel' where id = p_id and status = 'plan' and (a = auth.uid() or b = auth.uid());
  if not found then return json_build_object('ok', false, 'reason', 'gone'); end if;
  return json_build_object('ok', true);
end; $$;
grant execute on function public.hw_wed_plan(uuid, timestamptz, text) to authenticated;
grant execute on function public.hw_wed_invite(bigint, uuid[]) to authenticated;
grant execute on function public.hw_wed_complete(bigint) to authenticated;
grant execute on function public.hw_wed_cancel(bigint) to authenticated;
alter table public.hw_weddings enable row level security;
drop policy if exists "weddings read" on public.hw_weddings;
create policy "weddings read" on public.hw_weddings for select to authenticated using (public.hw_can_play() or a = auth.uid() or b = auth.uid());
grant select on public.hw_weddings to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.hw_weddings;
exception when duplicate_object then null; end $$;
-- 결혼 반지 · 청첩장은 거래소에 올릴 수 없음
create or replace function public.hw_market_list(p_item text, p_qty integer, p_price integer) returns json language plpgsql volatile security definer set search_path = public as $$
declare me record; nid bigint;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_item is null or char_length(btrim(p_item)) < 1 or char_length(p_item) > 30 or p_item in ('글라디','결혼 반지','청첩장') then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if p_qty is null or p_qty < 1 or p_qty > 999 or p_price is null or p_price < 1 or p_price::bigint * p_qty > 100000 then return json_build_object('ok', false, 'reason', 'price'); end if;
  if (select count(*) from public.hw_market where seller = auth.uid() and status = 'open') >= 20 then return json_build_object('ok', false, 'reason', 'limit'); end if;
  if (select count(*) from public.hw_market where seller = auth.uid() and created_at > now() - interval '10 seconds') >= 3 then return json_build_object('ok', false, 'reason', 'slow'); end if;
  select * into me from public.hw_my_name();
  insert into public.hw_market (seller, seller_nick, item, qty, price) values (auth.uid(), me.nick, btrim(p_item), p_qty, p_price) returning id into nid;
  return json_build_object('ok', true, 'id', nid);
end; $$;

-- =====================================================
-- 15) 캐릭터 이미지 공유 — 캐릭터 화면에서 넣은 이미지를 작게 줄여 프로필에 저장 (다른 사람이 프로필 · 전투 카드에서 봄)
-- =====================================================
alter table public.hw_profiles add column if not exists img text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'hw_profiles_img_ck') then
    alter table public.hw_profiles add constraint hw_profiles_img_ck check (img is null or (char_length(img) <= 200000 and img ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$'));
  end if;
end $$;
create or replace function public.hw_set_img(p_img text) returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_img is not null and (char_length(p_img) > 200000 or p_img !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$') then return json_build_object('ok', false, 'reason', 'bad'); end if;
  update public.hw_profiles set img = p_img where user_id = auth.uid();
  if not found then return json_build_object('ok', false, 'reason', 'noprofile'); end if;
  return json_build_object('ok', true);
end; $$;
grant execute on function public.hw_set_img(text) to authenticated;

-- =====================================================
-- 16) 캐릭터 레벨 — 프로필 · 시드 명단에 같은 레벨이 보이게
-- =====================================================
alter table public.hw_profiles add column if not exists lv integer not null default 1;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'hw_profiles_lv_ck') then
    alter table public.hw_profiles add constraint hw_profiles_lv_ck check (lv between 1 and 30);
  end if;
end $$;
grant insert (lv) on public.hw_profiles to authenticated;
grant update (lv) on public.hw_profiles to authenticated;

-- =====================================================
-- 17) 2인 콘텐츠 — 단짝 퀘스트(주간) · 공동의 방 · 교환 일기
--     (대결 · 요리 · 낚시 · 세공 · 농사 · 2인 스토리는 실시간 연결만 쓰므로 표가 필요 없음)
-- =====================================================
create table if not exists public.hw_duo (
  a uuid not null references auth.users(id) on delete cascade,
  b uuid not null references auth.users(id) on delete cascade,
  week text not null default '',
  prog jsonb not null default '{}'::jsonb,
  claimed jsonb not null default '{}'::jsonb,
  room jsonb not null default '{"items":[],"ret":{}}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (a, b), check (a < b)
);
alter table public.hw_duo enable row level security;
drop policy if exists "duo read" on public.hw_duo;
create policy "duo read" on public.hw_duo for select to authenticated using (auth.uid() in (a, b));
grant select on public.hw_duo to authenticated;
create table if not exists public.hw_duo_letters (
  id bigint generated always as identity primary key,
  a uuid not null references auth.users(id) on delete cascade,
  b uuid not null references auth.users(id) on delete cascade,
  from_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists hw_duo_letters_ab on public.hw_duo_letters(a, b, created_at desc);
alter table public.hw_duo_letters enable row level security;
drop policy if exists "duo letters read" on public.hw_duo_letters;
create policy "duo letters read" on public.hw_duo_letters for select to authenticated using (auth.uid() in (a, b));
grant select on public.hw_duo_letters to authenticated;
create or replace function public.hw_duo_week() returns text language sql stable as $$ select to_char((now() at time zone 'Asia/Seoul'), 'IYYY-IW') $$;
create or replace function public.hw_duo_row(p_other uuid) returns public.hw_duo language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); r public.hw_duo;
begin
  if not exists (select 1 from public.hw_friends where a = x and b = y and status = 'ok') then return null; end if;
  insert into public.hw_duo (a, b, week) values (x, y, public.hw_duo_week()) on conflict (a, b) do nothing;
  update public.hw_duo set week = public.hw_duo_week(), prog = '{}'::jsonb, claimed = '{}'::jsonb where a = x and b = y and week <> public.hw_duo_week();
  select * into r from public.hw_duo where a = x and b = y;
  return r;
end; $$;
create or replace function public.hw_duo_get(p_other uuid) returns json language plpgsql volatile security definer set search_path = public as $$
declare r public.hw_duo;
begin
  if not public.hw_is_user() or p_other is null or p_other = auth.uid() then return json_build_object('ok', false, 'reason', 'login'); end if;
  r := public.hw_duo_row(p_other);
  if r.a is null then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  return json_build_object('ok', true, 'week', r.week, 'prog', r.prog, 'claimed', r.claimed, 'room', r.room, 'at', r.updated_at);
end; $$;
-- 퀘스트 진행 (같이 한 일 · 한 번에 1씩 · 항목당 최대 99)
create or replace function public.hw_duo_bump(p_other uuid, p_key text) returns json language plpgsql volatile security definer set search_path = public as $$
declare r public.hw_duo; n integer;
begin
  if not public.hw_is_user() or p_key not in ('duel','play','raid','letter') then return json_build_object('ok', false, 'reason', 'bad'); end if;
  r := public.hw_duo_row(p_other);
  if r.a is null then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  n := least(99, coalesce((r.prog ->> p_key)::int, 0) + 1);
  update public.hw_duo set prog = jsonb_set(prog, array[p_key], to_jsonb(n)), updated_at = now() where a = r.a and b = r.b;
  return json_build_object('ok', true, 'n', n);
end; $$;
-- 보상 받기 (목표를 채웠고 이번 주에 내가 아직 안 받았을 때만 ok)
create or replace function public.hw_duo_claim(p_other uuid, p_key text, p_need integer) returns json language plpgsql volatile security definer set search_path = public as $$
declare r public.hw_duo; k text := p_key || ':' || auth.uid()::text;
begin
  if not public.hw_is_user() or p_key not in ('duel','play','raid','letter','all') or p_need not between 1 and 20 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  r := public.hw_duo_row(p_other);
  if r.a is null then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  if r.claimed ? k then return json_build_object('ok', false, 'reason', 'done'); end if;
  if p_key = 'all' then
    if (select count(*) from jsonb_object_keys(r.claimed) j where j like '%:' || auth.uid()::text) < 4 then return json_build_object('ok', false, 'reason', 'need'); end if;
  elsif coalesce((r.prog ->> p_key)::int, 0) < p_need then return json_build_object('ok', false, 'reason', 'need'); end if;
  update public.hw_duo set claimed = claimed || jsonb_build_object(k, true) where a = r.a and b = r.b;
  return json_build_object('ok', true);
end; $$;
-- 공동의 방 (연인 · 가족 · 약혼 · 부부만 · 내용 2만 자 이하)
create or replace function public.hw_duo_room_set(p_other uuid, p_room jsonb) returns json language plpgsql volatile security definer set search_path = public as $$
declare r public.hw_duo; rel text;
begin
  if not public.hw_is_user() or p_room is null or length(p_room::text) > 20000 or jsonb_typeof(p_room -> 'items') <> 'array' then return json_build_object('ok', false, 'reason', 'bad'); end if;
  select f.rel into rel from public.hw_friends f where f.a = least(auth.uid(), p_other) and f.b = greatest(auth.uid(), p_other) and f.status = 'ok';
  if rel is null or rel not in ('연인','가족','약혼','부부') then return json_build_object('ok', false, 'reason', 'rel'); end if;
  r := public.hw_duo_row(p_other);
  update public.hw_duo set room = p_room, updated_at = now() where a = r.a and b = r.b;
  return json_build_object('ok', true);
end; $$;
-- 교환 일기 (300자 · 하루에 친구마다 처음 쓴 일기는 친밀도 +15)
create table if not exists public.hw_duo_letter_days (a uuid not null, b uuid not null, user_id uuid not null references auth.users(id) on delete cascade, day date not null, primary key (a, b, user_id, day));
alter table public.hw_duo_letter_days enable row level security;
create or replace function public.hw_duo_letter(p_to uuid, p_body text) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_to); y uuid := greatest(auth.uid(), p_to); t text := left(btrim(coalesce(p_body, '')), 300); n integer; recent integer;
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if t = '' then return json_build_object('ok', false, 'reason', 'empty'); end if;
  if not exists (select 1 from public.hw_friends where a = x and b = y and status = 'ok') then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  select count(*) into recent from public.hw_duo_letters where a = x and b = y and from_id = auth.uid() and created_at > now() - interval '1 day';
  if recent >= 20 then return json_build_object('ok', false, 'reason', 'slow'); end if;
  insert into public.hw_duo_letters (a, b, from_id, body) values (x, y, auth.uid(), t);
  insert into public.hw_duo_letter_days (a, b, user_id, day) values (x, y, auth.uid(), (now() at time zone 'Asia/Seoul')::date) on conflict do nothing;
  get diagnostics n = row_count;
  if n > 0 then update public.hw_friends set aff = aff + 15 where a = x and b = y; end if;
  return json_build_object('ok', true, 'aff', n > 0);
end; $$;
grant execute on function public.hw_duo_get(uuid) to authenticated;
grant execute on function public.hw_duo_bump(uuid, text) to authenticated;
grant execute on function public.hw_duo_claim(uuid, text, integer) to authenticated;
grant execute on function public.hw_duo_room_set(uuid, jsonb) to authenticated;
grant execute on function public.hw_duo_letter(uuid, text) to authenticated;
revoke execute on function public.hw_duo_row(uuid) from public, anon, authenticated;

-- =====================================================
-- 18) 건의 · 버그 제보 — 유저가 보내고, 관리자 패널 「건의·제보」 탭에서 모아 보고 답변
-- =====================================================
create table if not exists public.hw_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  nick text,
  kind text not null default 'bug' check (kind in ('bug','idea','etc')),
  title text not null check (char_length(title) between 1 and 60),
  body text not null check (char_length(body) between 1 and 2000),
  page text, ua text, ver text,
  status text not null default 'new' check (status in ('new','check','done','hold')),
  reply text check (reply is null or char_length(reply) <= 1000),
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists hw_reports_created on public.hw_reports(created_at desc);
create index if not exists hw_reports_user on public.hw_reports(user_id, created_at desc);
alter table public.hw_reports enable row level security;
drop policy if exists "reports read own or admin" on public.hw_reports;
create policy "reports read own or admin" on public.hw_reports for select to authenticated using (user_id = auth.uid() or public.hw_is_admin());
drop policy if exists "reports admin update" on public.hw_reports;
create policy "reports admin update" on public.hw_reports for update to authenticated using (public.hw_is_admin()) with check (public.hw_is_admin());
drop policy if exists "reports admin delete" on public.hw_reports;
create policy "reports admin delete" on public.hw_reports for delete to authenticated using (public.hw_is_admin());
grant select, delete on public.hw_reports to authenticated;
grant update (status, reply, replied_at) on public.hw_reports to authenticated;
-- 보내기 (하루 10건까지)
create or replace function public.hw_report(p_kind text, p_title text, p_body text, p_page text, p_ua text, p_ver text) returns json language plpgsql volatile security definer set search_path = public as $$
declare t text := left(btrim(coalesce(p_title, '')), 60); b text := left(btrim(coalesce(p_body, '')), 2000); n integer; i bigint;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if t = '' or b = '' then return json_build_object('ok', false, 'reason', 'empty'); end if;
  select count(*) into n from public.hw_reports where user_id = auth.uid() and created_at > now() - interval '1 day';
  if n >= 10 then return json_build_object('ok', false, 'reason', 'slow'); end if;
  insert into public.hw_reports (user_id, nick, kind, title, body, page, ua, ver)
    values (auth.uid(), (select nick from public.hw_my_name()), case when p_kind in ('bug','idea','etc') then p_kind else 'etc' end, t, b, left(p_page, 80), left(p_ua, 200), left(p_ver, 20))
    returning id into i;
  return json_build_object('ok', true, 'id', i);
end; $$;
grant execute on function public.hw_report(text, text, text, text, text, text) to authenticated;

-- =====================================================
-- 19) 선물 친밀도 — 친구에게 선물을 보내면 친밀도 +20~30 (같은 친구에게 하루 3번까지 오름)
-- =====================================================
create or replace function public.hw_gift_aff() returns trigger language plpgsql security definer set search_path = public as $$
declare x uuid := least(new.from_id, new.to_id); y uuid := greatest(new.from_id, new.to_id); n integer; v integer;
begin
  if new.from_id is null or new.from_id = new.to_id then return new; end if;
  select count(*) into n from public.hw_gifts where from_id = new.from_id and to_id = new.to_id and created_at >= (public.hw_kst_day()::timestamp at time zone 'Asia/Seoul');
  if n > 3 then return new; end if;
  v := 20 + floor(random() * 11)::int;
  update public.hw_friends set aff = aff + v where a = x and b = y and status = 'ok';
  return new;
end; $$;
drop trigger if exists hw_gift_aff on public.hw_gifts;
create trigger hw_gift_aff after insert on public.hw_gifts for each row execute function public.hw_gift_aff();
revoke execute on function public.hw_gift_aff() from public, anon, authenticated;

-- =====================================================
-- 20) 크리스마스 비밀 산타 — 무작위 시드에게 이름을 숨긴 편지(+선물)를 보냄 (2026-12-31 한국 날짜까지 · 하루 3통)
--     받는 사람 우편함에는 「비밀 산타」로만 보이고, 보낸 사람 정보는 남기지 않아요(from_id 비움)
-- =====================================================
create table if not exists public.hw_xmas_santa_log (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists hw_xmas_santa_log_idx on public.hw_xmas_santa_log(user_id, created_at);
alter table public.hw_xmas_santa_log enable row level security;
revoke all on public.hw_xmas_santa_log from anon, authenticated;
create or replace function public.hw_xmas_santa(p_msg text, p_gold integer, p_items jsonb) returns json language plpgsql volatile security definer set search_path = public as $$
declare g integer := coalesce(p_gold, 0); it jsonb := coalesce(p_items, '{}'::jsonb); n integer; bad integer; m text := nullif(btrim(coalesce(p_msg, '')), ''); to_u uuid; sent integer;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if public.hw_kst_day() > date '2026-12-31' then return json_build_object('ok', false, 'reason', 'over'); end if;
  if m is null or char_length(m) > 80 then return json_build_object('ok', false, 'reason', 'msg'); end if;
  if jsonb_typeof(it) <> 'object' or g < 0 or g > 100000 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  select count(*), count(*) filter (where jsonb_typeof(value) <> 'number' or (value)::text::numeric < 1 or (value)::text::numeric > 999 or (value)::text::numeric <> floor((value)::text::numeric)) into n, bad from jsonb_each(it);
  if bad > 0 or n > 3 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  select count(*) into sent from public.hw_xmas_santa_log where user_id = auth.uid() and created_at >= (public.hw_kst_day()::timestamp at time zone 'Asia/Seoul');
  if sent >= 3 then return json_build_object('ok', false, 'reason', 'limit'); end if;
  select user_id into to_u from public.hw_profiles where user_id <> auth.uid()
    order by (updated_at > now() - interval '14 days') desc, random() limit 1;
  if to_u is null then return json_build_object('ok', false, 'reason', 'nobody'); end if;
  insert into public.hw_gifts (to_id, from_id, nick, title, gold, items, msg) values (to_u, null, '비밀 산타', null, g, it, m);
  insert into public.hw_xmas_santa_log (user_id) values (auth.uid());
  return json_build_object('ok', true, 'left', 2 - sent);
end; $$;
create or replace function public.hw_xmas_santa_count() returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.hw_xmas_santa_log where user_id = auth.uid() and created_at >= (public.hw_kst_day()::timestamp at time zone 'Asia/Seoul');
$$;
revoke execute on function public.hw_xmas_santa(text, integer, jsonb), public.hw_xmas_santa_count() from public, anon;
grant execute on function public.hw_xmas_santa(text, integer, jsonb), public.hw_xmas_santa_count() to authenticated;

-- =====================================================
-- 21) 누적 데미지 · 조난 구조(SOS) · 단체 원정
--     · 누적 데미지: 보스를 잡을 때마다 내 피해가 더해짐 (20초에 1번 · 한 번에 최대 20만) · 관리자만 전체 초기화
--     · SOS: 탐사 중 조난되면 친구 목록에 구조 요청이 뜸 · 친구만 구할 수 있음
--     · 단체 원정: 2~4명이 함께 떠나는 원정 · 도중 한 명이 조난될 수 있고 다른 대원이 구해야 보상을 다 받음
-- =====================================================
create table if not exists public.hw_dmg (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nick text, total bigint not null default 0, kills integer not null default 0, best integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.hw_dmg enable row level security;
revoke all on public.hw_dmg from anon, authenticated;
create or replace function public.hw_dmg_add(p_d integer, p_boss text) returns json language plpgsql volatile security definer set search_path = public as $$
declare d integer := greatest(0, least(coalesce(p_d, 0), 200000)); last timestamptz; nk text;
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if d <= 0 then return json_build_object('ok', false, 'reason', 'zero'); end if;
  select updated_at into last from public.hw_dmg where user_id = auth.uid();
  if last is not null and last > now() - interval '20 seconds' then return json_build_object('ok', false, 'reason', 'fast'); end if;
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  insert into public.hw_dmg (user_id, nick, total, kills, best, updated_at) values (auth.uid(), nk, d, 1, d, now())
  on conflict (user_id) do update set nick = excluded.nick, total = public.hw_dmg.total + d, kills = public.hw_dmg.kills + 1,
    best = greatest(public.hw_dmg.best, d), updated_at = now();
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_dmg_top() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(r), '[]'::json) from (
    select nick, total, kills, best, (user_id = auth.uid()) as me from public.hw_dmg order by total desc limit 30) r;
$$;
create or replace function public.hw_dmg_mine() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('total', coalesce(total, 0), 'kills', coalesce(kills, 0), 'best', coalesce(best, 0),
    'rank', (select count(*) + 1 from public.hw_dmg x where x.total > coalesce(d.total, 0)))
  from (select 1) one left join public.hw_dmg d on d.user_id = auth.uid();
$$;
create or replace function public.hw_dmg_reset() returns json language plpgsql volatile security definer set search_path = public as $$
declare n integer;
begin
  if not public.hw_is_admin() then return json_build_object('ok', false, 'reason', 'admin'); end if;
  delete from public.hw_dmg where true; get diagnostics n = row_count;
  return json_build_object('ok', true, 'n', n);
end; $$;

create table if not exists public.hw_sos (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  nick text, place text, created_at timestamptz not null default now(),
  rescued_by uuid, rescuer text, rescued_at timestamptz
);
create index if not exists hw_sos_user_idx on public.hw_sos(user_id, created_at);
alter table public.hw_sos enable row level security;
revoke all on public.hw_sos from anon, authenticated;
create or replace function public.hw_is_friend(x uuid, y uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.hw_friends where a = least(x, y) and b = greatest(x, y) and status = 'ok');
$$;
create or replace function public.hw_sos_post(p_place text) returns json language plpgsql volatile security definer set search_path = public as $$
declare nk text; i bigint;
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  delete from public.hw_sos where user_id = auth.uid() and rescued_at is null;
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  insert into public.hw_sos (user_id, nick, place) values (auth.uid(), nk, left(coalesce(p_place, ''), 40)) returning id into i;
  return json_build_object('ok', true, 'id', i);
end; $$;
create or replace function public.hw_sos_mine() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(r), '[]'::json) from (select id, rescuer, rescued_at from public.hw_sos
    where user_id = auth.uid() and created_at > now() - interval '6 hours' order by id desc limit 5) r;
$$;
create or replace function public.hw_sos_list() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(r), '[]'::json) from (select s.id, s.nick, s.place, s.created_at from public.hw_sos s
    where s.rescued_at is null and s.created_at > now() - interval '3 hours' and s.user_id <> auth.uid()
      and public.hw_is_friend(s.user_id, auth.uid()) order by s.id desc limit 20) r;
$$;
create or replace function public.hw_sos_rescue(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare s public.hw_sos; nk text; today integer;
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into s from public.hw_sos where id = p_id for update;
  if s.id is null or s.rescued_at is not null then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if s.user_id = auth.uid() or not public.hw_is_friend(s.user_id, auth.uid()) then return json_build_object('ok', false, 'reason', 'friend'); end if;
  select count(*) into today from public.hw_sos where rescued_by = auth.uid() and rescued_at >= (public.hw_kst_day()::timestamp at time zone 'Asia/Seoul');
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  update public.hw_sos set rescued_by = auth.uid(), rescuer = nk, rescued_at = now() where id = p_id;
  update public.hw_friends set aff = aff + 15 where a = least(s.user_id, auth.uid()) and b = greatest(s.user_id, auth.uid());
  return json_build_object('ok', true, 'nick', s.nick, 'reward', today < 5);
end; $$;

create table if not exists public.hw_exped (
  id bigserial primary key,
  host uuid not null references auth.users(id) on delete cascade,
  zone text not null, mins integer not null default 30,
  state text not null default 'open' check (state in ('open','run')),
  ends_at timestamptz, trap_at timestamptz, trap_uid uuid, rescued_by text,
  created_at timestamptz not null default now()
);
create table if not exists public.hw_exped_mem (
  exped_id bigint not null references public.hw_exped(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nick text, job text, claimed boolean not null default false, joined_at timestamptz not null default now(),
  primary key (exped_id, user_id)
);
create index if not exists hw_exped_mem_user_idx on public.hw_exped_mem(user_id);
alter table public.hw_exped enable row level security;
alter table public.hw_exped_mem enable row level security;
revoke all on public.hw_exped, public.hw_exped_mem from anon, authenticated;
create or replace function public.hw_exped_list() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(r order by r.mine desc, r.id desc), '[]'::json) from (
    select e.id, e.zone, e.mins, e.state, e.ends_at, e.trap_at, e.rescued_by, (e.host = auth.uid()) as host,
      exists (select 1 from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = auth.uid()) as mine,
      (e.trap_uid = auth.uid()) as trapped_me,
      (select m.nick from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = e.trap_uid) as trap_nick,
      (select json_agg(json_build_object('nick', m.nick, 'job', m.job, 'me', m.user_id = auth.uid(), 'claimed', m.claimed) order by m.joined_at)
         from public.hw_exped_mem m where m.exped_id = e.id) as mem
    from public.hw_exped e
    where e.created_at > now() - interval '1 day'
      and (exists (select 1 from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = auth.uid() and not m.claimed)
           or (e.state = 'open' and e.created_at > now() - interval '3 hours'))
    limit 30) r;
$$;
create or replace function public.hw_exped_create(p_zone text, p_mins integer, p_job text) returns json language plpgsql volatile security definer set search_path = public as $$
declare i bigint; nk text;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if exists (select 1 from public.hw_exped_mem where user_id = auth.uid() and not claimed) then return json_build_object('ok', false, 'reason', 'busy'); end if;
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  insert into public.hw_exped (host, zone, mins) values (auth.uid(), left(coalesce(p_zone, '원정'), 30), greatest(10, least(coalesce(p_mins, 30), 120))) returning id into i;
  insert into public.hw_exped_mem (exped_id, user_id, nick, job) values (i, auth.uid(), nk, left(coalesce(p_job, ''), 12));
  return json_build_object('ok', true, 'id', i);
end; $$;
create or replace function public.hw_exped_join(p_id bigint, p_job text) returns json language plpgsql volatile security definer set search_path = public as $$
declare e public.hw_exped; n integer; nk text;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into e from public.hw_exped where id = p_id for update;
  if e.id is null or e.state <> 'open' then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if exists (select 1 from public.hw_exped_mem where user_id = auth.uid() and not claimed) then return json_build_object('ok', false, 'reason', 'busy'); end if;
  select count(*) into n from public.hw_exped_mem where exped_id = p_id;
  if n >= 4 then return json_build_object('ok', false, 'reason', 'full'); end if;
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  insert into public.hw_exped_mem (exped_id, user_id, nick, job) values (p_id, auth.uid(), nk, left(coalesce(p_job, ''), 12));
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_exped_leave(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare e public.hw_exped;
begin
  select * into e from public.hw_exped where id = p_id for update;
  if e.id is null then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if e.state <> 'open' then return json_build_object('ok', false, 'reason', 'running'); end if;
  if e.host = auth.uid() then delete from public.hw_exped where id = p_id; return json_build_object('ok', true, 'closed', true); end if;
  delete from public.hw_exped_mem where exped_id = p_id and user_id = auth.uid();
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_exped_start(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare e public.hw_exped; n integer; t uuid;
begin
  select * into e from public.hw_exped where id = p_id for update;
  if e.id is null or e.host <> auth.uid() or e.state <> 'open' then return json_build_object('ok', false, 'reason', 'host'); end if;
  select count(*) into n from public.hw_exped_mem where exped_id = p_id;
  if n < 2 then return json_build_object('ok', false, 'reason', 'few'); end if;
  if random() < 0.6 then select user_id into t from public.hw_exped_mem where exped_id = p_id order by random() limit 1; end if;
  update public.hw_exped set state = 'run', ends_at = now() + make_interval(mins => e.mins),
    trap_at = case when t is null then null else now() + make_interval(secs => e.mins * 60 * (0.3 + random() * 0.3)) end, trap_uid = t
  where id = p_id;
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_exped_rescue(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare e public.hw_exped; nk text;
begin
  select * into e from public.hw_exped where id = p_id for update;
  if e.id is null or e.trap_uid is null or e.rescued_by is not null or e.trap_at > now() then return json_build_object('ok', false, 'reason', 'none'); end if;
  if e.trap_uid = auth.uid() or not exists (select 1 from public.hw_exped_mem where exped_id = p_id and user_id = auth.uid()) then return json_build_object('ok', false, 'reason', 'member'); end if;
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  update public.hw_exped set rescued_by = coalesce(nk, '대원') where id = p_id;
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_exped_claim(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare e public.hw_exped; m public.hw_exped_mem; n integer;
begin
  select * into e from public.hw_exped where id = p_id;
  if e.id is null or e.state <> 'run' or e.ends_at > now() then return json_build_object('ok', false, 'reason', 'wait'); end if;
  select * into m from public.hw_exped_mem where exped_id = p_id and user_id = auth.uid() for update;
  if m.user_id is null or m.claimed then return json_build_object('ok', false, 'reason', 'done'); end if;
  update public.hw_exped_mem set claimed = true where exped_id = p_id and user_id = auth.uid();
  select count(*) into n from public.hw_exped_mem where exped_id = p_id;
  if not exists (select 1 from public.hw_exped_mem where exped_id = p_id and not claimed) then delete from public.hw_exped where id = p_id; end if;
  return json_build_object('ok', true, 'zone', e.zone, 'mins', e.mins, 'n', n,
    'trapped', e.trap_uid = auth.uid() and e.rescued_by is null, 'rescued', e.trap_uid is not null and e.rescued_by is not null);
end; $$;
revoke execute on function public.hw_dmg_add(integer, text), public.hw_dmg_top(), public.hw_dmg_mine(), public.hw_dmg_reset(),
  public.hw_is_friend(uuid, uuid), public.hw_sos_post(text), public.hw_sos_mine(), public.hw_sos_list(), public.hw_sos_rescue(bigint),
  public.hw_exped_list(), public.hw_exped_create(text, integer, text), public.hw_exped_join(bigint, text), public.hw_exped_leave(bigint),
  public.hw_exped_start(bigint), public.hw_exped_rescue(bigint), public.hw_exped_claim(bigint) from public, anon;
grant execute on function public.hw_dmg_add(integer, text), public.hw_dmg_top(), public.hw_dmg_mine(), public.hw_dmg_reset(),
  public.hw_sos_post(text), public.hw_sos_mine(), public.hw_sos_list(), public.hw_sos_rescue(bigint),
  public.hw_exped_list(), public.hw_exped_create(text, integer, text), public.hw_exped_join(bigint, text), public.hw_exped_leave(bigint),
  public.hw_exped_start(bigint), public.hw_exped_rescue(bigint), public.hw_exped_claim(bigint) to authenticated;

-- =====================================================
-- 22) 단체 원정 시간 단축 — 대원 중 시간 단축(탐사용 랜턴 · 개척탐사대원 직업 · 감각 포인트)이 가장 큰 1명 기준으로 원정 시간이 줄어듦
--     (최대 60%까지만 줄어듦 · 21번을 먼저 실행해야 해요)
-- =====================================================
alter table public.hw_exped_mem add column if not exists cut real not null default 1;
alter table public.hw_exped add column if not exists eff_mins integer;
create or replace function public.hw_exped_create(p_zone text, p_mins integer, p_job text, p_cut real) returns json language plpgsql volatile security definer set search_path = public as $$
declare r json;
begin
  r := public.hw_exped_create(p_zone, p_mins, p_job);
  if (r->>'ok')::boolean then update public.hw_exped_mem set cut = greatest(0.4, least(1, coalesce(p_cut, 1))) where exped_id = (r->>'id')::bigint and user_id = auth.uid(); end if;
  return r;
end; $$;
create or replace function public.hw_exped_join(p_id bigint, p_job text, p_cut real) returns json language plpgsql volatile security definer set search_path = public as $$
declare r json;
begin
  r := public.hw_exped_join(p_id, p_job);
  if (r->>'ok')::boolean then update public.hw_exped_mem set cut = greatest(0.4, least(1, coalesce(p_cut, 1))) where exped_id = p_id and user_id = auth.uid(); end if;
  return r;
end; $$;
create or replace function public.hw_exped_start(p_id bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare e public.hw_exped; n integer; t uuid; c real; m integer;
begin
  select * into e from public.hw_exped where id = p_id for update;
  if e.id is null or e.host <> auth.uid() or e.state <> 'open' then return json_build_object('ok', false, 'reason', 'host'); end if;
  select count(*), min(cut) into n, c from public.hw_exped_mem where exped_id = p_id;
  if n < 2 then return json_build_object('ok', false, 'reason', 'few'); end if;
  m := greatest(1, ceil(e.mins * greatest(0.4, least(1, coalesce(c, 1)))))::int;
  if random() < 0.6 then select user_id into t from public.hw_exped_mem where exped_id = p_id order by random() limit 1; end if;
  update public.hw_exped set state = 'run', eff_mins = m, ends_at = now() + make_interval(mins => m),
    trap_at = case when t is null then null else now() + make_interval(secs => m * 60 * (0.3 + random() * 0.3)) end, trap_uid = t
  where id = p_id;
  return json_build_object('ok', true, 'mins', m);
end; $$;
create or replace function public.hw_exped_list() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(r order by r.mine desc, r.id desc), '[]'::json) from (
    select e.id, e.zone, e.mins, coalesce(e.eff_mins, e.mins) as eff, e.state, e.ends_at, e.trap_at, e.rescued_by, (e.host = auth.uid()) as host,
      exists (select 1 from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = auth.uid()) as mine,
      (e.trap_uid = auth.uid()) as trapped_me,
      (select m.nick from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = e.trap_uid) as trap_nick,
      (select min(m.cut) from public.hw_exped_mem m where m.exped_id = e.id) as cut,
      (select json_agg(json_build_object('nick', m.nick, 'job', m.job, 'me', m.user_id = auth.uid(), 'claimed', m.claimed, 'cut', m.cut) order by m.joined_at)
         from public.hw_exped_mem m where m.exped_id = e.id) as mem
    from public.hw_exped e
    where e.created_at > now() - interval '1 day'
      and (exists (select 1 from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = auth.uid() and not m.claimed)
           or (e.state = 'open' and e.created_at > now() - interval '3 hours'))
    limit 30) r;
$$;
revoke execute on function public.hw_exped_create(text, integer, text, real), public.hw_exped_join(bigint, text, real) from public, anon;
grant execute on function public.hw_exped_create(text, integer, text, real), public.hw_exped_join(bigint, text, real) to authenticated;

-- =====================================================
-- 23) 동거 — 단짝 · 연인 · 가족 · 약혼 · 부부인 친구를 내 집(대표 집)에 초대 · 수락하면 같이 사는 사이
--     · 한 집에 집주인 포함 4명까지 · 한 사람은 한 집에만 같이 살 수 있음
--     · 집주인의 대표 집 모습(가구 배치)을 동거인이 볼 수 있게 서버에 올려 둠 (hw_house_pub)
-- =====================================================
create table if not exists public.hw_cohab (
  owner uuid not null references auth.users(id) on delete cascade,
  member uuid not null references auth.users(id) on delete cascade,
  status text not null default 'wait' check (status in ('wait','ok')),
  created_at timestamptz not null default now(),
  primary key (owner, member), check (owner <> member)
);
create index if not exists hw_cohab_member_idx on public.hw_cohab(member);
create table if not exists public.hw_house_pub (
  owner uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.hw_cohab enable row level security;
alter table public.hw_house_pub enable row level security;
revoke all on public.hw_cohab, public.hw_house_pub from anon, authenticated;
create or replace function public.hw_cohab_rel_ok(x uuid, y uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.hw_friends where a = least(x, y) and b = greatest(x, y) and status = 'ok' and rel in ('단짝','연인','가족','약혼','부부'));
$$;
create or replace function public.hw_cohab_invite(p_to uuid) returns json language plpgsql volatile security definer set search_path = public as $$
declare n integer;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_to is null or p_to = auth.uid() then return json_build_object('ok', false, 'reason', 'self'); end if;
  if not public.hw_cohab_rel_ok(auth.uid(), p_to) then return json_build_object('ok', false, 'reason', 'rel'); end if;
  if exists (select 1 from public.hw_cohab where member = auth.uid() and status = 'ok') then return json_build_object('ok', false, 'reason', 'guest'); end if;
  if exists (select 1 from public.hw_cohab where owner = auth.uid() and member = p_to) then return json_build_object('ok', false, 'reason', 'dup'); end if;
  if exists (select 1 from public.hw_cohab where (member = p_to and status = 'ok') or (owner = p_to and status = 'ok')) then return json_build_object('ok', false, 'reason', 'busy'); end if;
  select count(*) into n from public.hw_cohab where owner = auth.uid();
  if n >= 3 then return json_build_object('ok', false, 'reason', 'full'); end if;
  insert into public.hw_cohab (owner, member) values (auth.uid(), p_to);
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_cohab_answer(p_owner uuid, p_ok boolean) returns json language plpgsql volatile security definer set search_path = public as $$
declare n integer;
begin
  if not exists (select 1 from public.hw_cohab where owner = p_owner and member = auth.uid() and status = 'wait') then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if not coalesce(p_ok, false) then delete from public.hw_cohab where owner = p_owner and member = auth.uid(); return json_build_object('ok', true, 'joined', false); end if;
  if exists (select 1 from public.hw_cohab where member = auth.uid() and status = 'ok') or exists (select 1 from public.hw_cohab where owner = auth.uid() and status = 'ok') then return json_build_object('ok', false, 'reason', 'busy'); end if;
  if not public.hw_cohab_rel_ok(auth.uid(), p_owner) then return json_build_object('ok', false, 'reason', 'rel'); end if;
  select count(*) into n from public.hw_cohab where owner = p_owner and status = 'ok';
  if n >= 3 then return json_build_object('ok', false, 'reason', 'full'); end if;
  update public.hw_cohab set status = 'ok' where owner = p_owner and member = auth.uid();
  delete from public.hw_cohab where member = auth.uid() and status = 'wait';
  delete from public.hw_cohab where owner = auth.uid() and status = 'wait';
  return json_build_object('ok', true, 'joined', true);
end; $$;
create or replace function public.hw_cohab_leave(p_other uuid) returns json language plpgsql volatile security definer set search_path = public as $$
declare n integer;
begin
  delete from public.hw_cohab where (owner = auth.uid() and member = p_other) or (owner = p_other and member = auth.uid());
  get diagnostics n = row_count;
  return json_build_object('ok', n > 0);
end; $$;
create or replace function public.hw_cohab_mine() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'home', (select json_build_object('owner', c.owner, 'nick', p.nick) from public.hw_cohab c left join public.hw_profiles p on p.user_id = c.owner where c.member = auth.uid() and c.status = 'ok' limit 1),
    'house', coalesce((select json_agg(json_build_object('uid', c.member, 'nick', p.nick, 'status', c.status) order by c.created_at) from public.hw_cohab c left join public.hw_profiles p on p.user_id = c.member where c.owner = auth.uid()), '[]'::json),
    'mates', coalesce((select json_agg(json_build_object('uid', c2.member, 'nick', p.nick) order by c2.created_at) from public.hw_cohab c join public.hw_cohab c2 on c2.owner = c.owner and c2.status = 'ok' and c2.member <> auth.uid() left join public.hw_profiles p on p.user_id = c2.member where c.member = auth.uid() and c.status = 'ok'), '[]'::json),
    'invites', coalesce((select json_agg(json_build_object('owner', c.owner, 'nick', p.nick) order by c.created_at desc) from public.hw_cohab c left join public.hw_profiles p on p.user_id = c.owner where c.member = auth.uid() and c.status = 'wait'), '[]'::json));
$$;
create or replace function public.hw_house_put(p_data jsonb) returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 200000 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  insert into public.hw_house_pub (owner, data, updated_at) values (auth.uid(), p_data, now())
  on conflict (owner) do update set data = excluded.data, updated_at = now();
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_house_get(p_owner uuid) returns json language sql stable security definer set search_path = public as $$
  select case when p_owner = auth.uid() or exists (select 1 from public.hw_cohab where owner = p_owner and member = auth.uid() and status = 'ok')
    then (select json_build_object('data', data, 'at', updated_at) from public.hw_house_pub where owner = p_owner) else null end;
$$;
revoke execute on function public.hw_cohab_rel_ok(uuid, uuid), public.hw_cohab_invite(uuid), public.hw_cohab_answer(uuid, boolean), public.hw_cohab_leave(uuid),
  public.hw_cohab_mine(), public.hw_house_put(jsonb), public.hw_house_get(uuid) from public, anon;
grant execute on function public.hw_cohab_invite(uuid), public.hw_cohab_answer(uuid, boolean), public.hw_cohab_leave(uuid),
  public.hw_cohab_mine(), public.hw_house_put(jsonb), public.hw_house_get(uuid) to authenticated;

-- =====================================================
-- 24) v21 — 전투 누적 데미지 확실히 기록 · 동거인도 집 꾸미기
--     · hw_dmg_rec: 한 전투 상한 20만 → 500만, 이어서 싸워도 거절하지 않음, 진 전투도 피해는 더함(처치 수는 이긴 전투만)
--     · hw_house_edit: 집주인이 허용하면 동거인이 가구 배치 · 벽지 · 바닥을 저장 (집주인 데이터의 다른 부분은 못 바꿈)
--     (21번 · 23번을 먼저 실행해야 해요. 여러 번 실행해도 괜찮아요)
-- =====================================================
alter table public.hw_dmg add column if not exists day_n integer not null default 0;
alter table public.hw_dmg add column if not exists day_d date;
create or replace function public.hw_dmg_rec(p_d integer, p_boss text, p_win boolean) returns json language plpgsql volatile security definer set search_path = public as $$
declare d integer := greatest(0, least(coalesce(p_d, 0), 5000000)); w integer := case when coalesce(p_win, true) then 1 else 0 end;
  nk text; today date := (now() at time zone 'Asia/Seoul')::date; n integer;
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if d <= 0 then return json_build_object('ok', false, 'reason', 'zero'); end if;
  select case when day_d = today then day_n else 0 end into n from public.hw_dmg where user_id = auth.uid();
  if coalesce(n, 0) >= 500 then return json_build_object('ok', false, 'reason', 'zero'); end if;   -- 하루 500전투까지 (자동 반복 방지)
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  insert into public.hw_dmg (user_id, nick, total, kills, best, updated_at, day_n, day_d) values (auth.uid(), nk, d, w, d, now(), 1, today)
  on conflict (user_id) do update set nick = excluded.nick, total = public.hw_dmg.total + d, kills = public.hw_dmg.kills + w,
    best = greatest(public.hw_dmg.best, d), updated_at = now(), day_n = coalesce(n, 0) + 1, day_d = today;
  return json_build_object('ok', true);
end; $$;

alter table public.hw_house_pub add column if not exists edit_n bigint not null default 0;
alter table public.hw_house_pub add column if not exists edit_by uuid references auth.users(id) on delete set null;
-- 집주인이 올리기: 아직 받지 않은 동거인 수정이 있으면 stale → 먼저 받아 옴
create or replace function public.hw_house_put2(p_data jsonb, p_seen bigint) returns json language plpgsql volatile security definer set search_path = public as $$
declare n bigint;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 200000 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  select edit_n into n from public.hw_house_pub where owner = auth.uid() for update;
  if coalesce(n, 0) > coalesce(p_seen, 0) then return json_build_object('ok', false, 'reason', 'stale'); end if;
  insert into public.hw_house_pub (owner, data, updated_at) values (auth.uid(), p_data, now())
  on conflict (owner) do update set data = excluded.data, updated_at = now();
  return json_build_object('ok', true);
end; $$;
-- 동거인이 꾸미기: 배치(layout)와 벽지 · 바닥(deco)만 바뀜
create or replace function public.hw_house_edit(p_owner uuid, p_data jsonb, p_at timestamptz) returns json language plpgsql volatile security definer set search_path = public as $$
declare h public.hw_house_pub; t timestamptz := clock_timestamp();
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if not exists (select 1 from public.hw_cohab where owner = p_owner and member = auth.uid() and status = 'ok') then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if p_data is null or jsonb_typeof(p_data->'layout') is distinct from 'object' or jsonb_typeof(p_data->'deco') is distinct from 'object' or pg_column_size(p_data) > 150000 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  select * into h from public.hw_house_pub where owner = p_owner for update;
  if not found or (h.data->>'house') is distinct from (p_data->>'house') then return json_build_object('ok', false, 'reason', 'stale'); end if;
  if coalesce(h.data->>'can', 'false') <> 'true' then return json_build_object('ok', false, 'reason', 'off'); end if;
  if p_at is null or h.updated_at <> p_at then return json_build_object('ok', false, 'reason', 'stale'); end if;
  update public.hw_house_pub set data = data || jsonb_build_object('layout', p_data->'layout', 'deco', p_data->'deco'), edit_n = edit_n + 1, edit_by = auth.uid(), updated_at = t where owner = p_owner;
  return json_build_object('ok', true, 'at', t);
end; $$;
create or replace function public.hw_house_get(p_owner uuid) returns json language sql stable security definer set search_path = public as $$
  select case when p_owner = auth.uid() or exists (select 1 from public.hw_cohab where owner = p_owner and member = auth.uid() and status = 'ok')
    then (select json_build_object('data', h.data, 'at', h.updated_at, 'edit_n', h.edit_n, 'edit_nick', (select nick from public.hw_profiles where user_id = h.edit_by)) from public.hw_house_pub h where h.owner = p_owner) else null end;
$$;
revoke execute on function public.hw_dmg_rec(integer, text, boolean), public.hw_house_put2(jsonb, bigint), public.hw_house_edit(uuid, jsonb, timestamptz), public.hw_house_get(uuid) from public, anon;
grant execute on function public.hw_dmg_rec(integer, text, boolean), public.hw_house_put2(jsonb, bigint), public.hw_house_edit(uuid, jsonb, timestamptz), public.hw_house_get(uuid) to authenticated;

-- =====================================================
-- 25) v22 — 도트 캐릭터를 함께 사는 집에 배치
--     · 각자 자기 캐릭터만 올림 (모습 · 자리 · 자세) · 같은 집에 사는 사람만 볼 수 있음
--     (23번을 먼저 실행해야 해요. 여러 번 실행해도 괜찮아요)
-- =====================================================
create table if not exists public.hw_house_char (
  user_id uuid primary key references auth.users(id) on delete cascade,
  owner uuid not null references auth.users(id) on delete cascade,
  data jsonb not null, updated_at timestamptz not null default now()
);
create index if not exists hw_house_char_owner_idx on public.hw_house_char(owner);
alter table public.hw_house_char enable row level security;
revoke all on public.hw_house_char from anon, authenticated;
create or replace function public.hw_house_char_put(p_owner uuid, p_data jsonb) returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hw_is_user() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if p_owner is null or p_data is null then delete from public.hw_house_char where user_id = auth.uid(); return json_build_object('ok', true); end if;
  if jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 3000 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if p_owner <> auth.uid() and not exists (select 1 from public.hw_cohab where owner = p_owner and member = auth.uid() and status = 'ok') then
    delete from public.hw_house_char where user_id = auth.uid(); return json_build_object('ok', false, 'reason', 'gone'); end if;
  insert into public.hw_house_char (user_id, owner, data, updated_at) values (auth.uid(), p_owner, p_data, now())
  on conflict (user_id) do update set owner = excluded.owner, data = excluded.data, updated_at = now();
  return json_build_object('ok', true);
end; $$;
create or replace function public.hw_house_chars(p_owner uuid) returns json language sql stable security definer set search_path = public as $$
  select case when p_owner = auth.uid() or exists (select 1 from public.hw_cohab where owner = p_owner and member = auth.uid() and status = 'ok') then
    coalesce((select json_agg(json_build_object('uid', c.user_id, 'nick', p.nick, 'data', c.data) order by c.user_id)
      from public.hw_house_char c left join public.hw_profiles p on p.user_id = c.user_id
      where c.owner = p_owner and (c.user_id = p_owner or exists (select 1 from public.hw_cohab h where h.owner = p_owner and h.member = c.user_id and h.status = 'ok'))), '[]'::json)
  else '[]'::json end;
$$;
revoke execute on function public.hw_house_char_put(uuid, jsonb), public.hw_house_chars(uuid) from public, anon;
grant execute on function public.hw_house_char_put(uuid, jsonb), public.hw_house_chars(uuid) to authenticated;

-- =====================================================
-- 26) v27 — 부부의 결혼식 다시 올리기(리마인드 웨딩) · 이혼
--     · 부부도 결혼식 날짜를 잡을 수 있음 (다시 올린 뒤에는 3일 쉬고 또 가능)
--     · 이혼: 신청 → 상대가 동의하면 바로, 답이 없으면 3일 뒤 신청한 사람이 확정 가능 · 그 전에는 취소 가능
--     · 이혼하면 친구 사이로 돌아가고, 두 사람 사이의 동거 · 예정된 결혼식이 정리됨 (친밀도는 그대로 → 다시 사귀고 결혼할 수 있음)
--     · 부부 사이에서는 「관계 해제」 · 「친구 삭제」로 바로 끊을 수 없음 (이혼 절차로만)
--     (14 · 23 · 25번을 먼저 실행해야 해요. 여러 번 실행해도 괜찮아요)
-- =====================================================
alter table public.hw_weddings add column if not exists again boolean not null default false;
alter table public.hw_weddings add column if not exists ended_at timestamptz;
alter table public.hw_friends add column if not exists rel_at timestamptz;
alter table public.hw_friends drop constraint if exists hw_friends_relreq_ck;
alter table public.hw_friends add constraint hw_friends_relreq_ck check (rel_req is null or rel_req in ('단짝','연인','가족','약혼','이혼'));

create or replace function public.hw_wed_plan(p_other uuid, p_at timestamptz, p_msg text default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); wid bigint; na text; nb text; r record; last timestamptz;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_friends where a = x and b = y and status = 'ok' and rel in ('약혼','부부') for update;
  if not found then return json_build_object('ok', false, 'reason', 'notengaged'); end if;
  if r.rel_req = '이혼' then return json_build_object('ok', false, 'reason', 'divorcing'); end if;
  if p_at is null or p_at < now() - interval '1 hour' or p_at > now() + interval '30 days' then return json_build_object('ok', false, 'reason', 'time'); end if;
  if r.rel = '부부' then
    select max(done_at) into last from public.hw_weddings where a = x and b = y and status = 'done' and again;
    if last > now() - interval '3 days' then return json_build_object('ok', false, 'reason', 'cool', 'until', last + interval '3 days'); end if;
  end if;
  select nick into na from public.hw_profiles where user_id = x; select nick into nb from public.hw_profiles where user_id = y;
  select id into wid from public.hw_weddings where a = x and b = y and status = 'plan' order by id desc limit 1;
  if found then update public.hw_weddings set at = p_at, msg = left(nullif(btrim(coalesce(p_msg, '')), ''), 120), nick_a = coalesce(na, nick_a), nick_b = coalesce(nb, nick_b), again = (r.rel = '부부') where id = wid;
  else insert into public.hw_weddings (a, b, nick_a, nick_b, at, msg, again) values (x, y, na, nb, p_at, left(nullif(btrim(coalesce(p_msg, '')), ''), 120), r.rel = '부부') returning id into wid; end if;
  return json_build_object('ok', true, 'id', wid, 'again', r.rel = '부부');
end; $$;

create or replace function public.hw_rel_request(p_other uuid, p_type text, p_msg text default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); r record;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_friends where a = x and b = y and status = 'ok' for update;
  if not found then return json_build_object('ok', false, 'reason', 'notfriend'); end if;
  if p_type = '친구' then
    if r.rel = '부부' then return json_build_object('ok', false, 'reason', 'divorce'); end if;
    update public.hw_friends set rel = null, rel_req = null, rel_from = null, rel_msg = null where a = x and b = y;
    update public.hw_weddings set status = 'cancel' where a = x and b = y and status = 'plan';
    return json_build_object('ok', true, 'state', 'set');
  end if;
  if p_type not in ('단짝','연인','가족','약혼') then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if r.rel in ('약혼','부부') then return json_build_object('ok', false, 'reason', 'married'); end if;
  if p_type = '약혼' and coalesce(r.rel, '') <> '연인' then return json_build_object('ok', false, 'reason', 'notlover'); end if;
  if r.rel = p_type then return json_build_object('ok', false, 'reason', 'same'); end if;
  if floor(r.aff / 100) + 1 < public.hw_rel_need(p_type) then return json_build_object('ok', false, 'reason', 'level'); end if;
  if p_type in ('연인','약혼') and exists (select 1 from public.hw_friends where (a = auth.uid() or b = auth.uid()) and rel in ('연인','약혼','부부') and not (a = x and b = y)) then return json_build_object('ok', false, 'reason', 'lover'); end if;
  if r.rel_req is not null and r.rel_from = p_other and r.rel_req = p_type then
    update public.hw_friends set rel = p_type, rel_req = null, rel_from = null, rel_msg = null where a = x and b = y;
    return json_build_object('ok', true, 'state', 'set');
  end if;
  update public.hw_friends set rel_req = p_type, rel_from = auth.uid(), rel_msg = left(nullif(btrim(coalesce(p_msg, '')), ''), 120) where a = x and b = y;
  return json_build_object('ok', true, 'state', 'sent');
end; $$;

create or replace function public.hw_rel_answer(p_other uuid, p_ok boolean) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); r record;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_friends where a = x and b = y and status = 'ok' for update;
  if not found or r.rel_req is null or r.rel_from <> p_other or r.rel_req = '이혼' then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if p_ok then
    if r.rel_req in ('연인','약혼') and exists (select 1 from public.hw_friends where (a = auth.uid() or b = auth.uid()) and rel in ('연인','약혼','부부') and not (a = x and b = y)) then return json_build_object('ok', false, 'reason', 'lover'); end if;
    update public.hw_friends set rel = r.rel_req, rel_req = null, rel_from = null, rel_msg = null where a = x and b = y;
  else
    update public.hw_friends set rel_req = null, rel_from = null, rel_msg = null where a = x and b = y;
  end if;
  return json_build_object('ok', true, 'rel', case when p_ok then r.rel_req end);
end; $$;

create or replace function public.hw_friend_del(p_other uuid) returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  if exists (select 1 from public.hw_friends where a = least(auth.uid(), p_other) and b = greatest(auth.uid(), p_other) and rel = '부부') then return json_build_object('ok', false, 'reason', 'divorce'); end if;
  delete from public.hw_friends where a = least(auth.uid(), p_other) and b = greatest(auth.uid(), p_other);
  return json_build_object('ok', true);
end; $$;

-- p_act: ask(신청) · cancel(신청한 사람이 취소) · ok(상대가 동의) · final(3일이 지나 신청한 사람이 확정)
create or replace function public.hw_divorce(p_other uuid, p_act text, p_msg text default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other); r record; mine boolean; fin boolean := false;
begin
  if not public.hw_is_user() then return json_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.hw_friends where a = x and b = y and status = 'ok' for update;
  if not found or r.rel is distinct from '부부' then return json_build_object('ok', false, 'reason', 'notmarried'); end if;
  mine := r.rel_req = '이혼' and r.rel_from = auth.uid();
  if p_act = 'ask' then
    if coalesce(mine, false) then return json_build_object('ok', true, 'state', 'sent'); end if;
    if r.rel_req = '이혼' then fin := true;                              -- 상대도 이미 신청해 둠
    else
      update public.hw_friends set rel_req = '이혼', rel_from = auth.uid(), rel_at = now(), rel_msg = left(nullif(btrim(coalesce(p_msg, '')), ''), 120) where a = x and b = y;
      return json_build_object('ok', true, 'state', 'sent');
    end if;
  elsif p_act = 'cancel' then
    if not coalesce(mine, false) then return json_build_object('ok', false, 'reason', 'gone'); end if;
    update public.hw_friends set rel_req = null, rel_from = null, rel_msg = null, rel_at = null where a = x and b = y;
    return json_build_object('ok', true, 'state', 'cancel');
  elsif p_act = 'ok' then
    if r.rel_req is distinct from '이혼' or coalesce(mine, false) then return json_build_object('ok', false, 'reason', 'gone'); end if;
    fin := true;
  elsif p_act = 'final' then
    if not coalesce(mine, false) then return json_build_object('ok', false, 'reason', 'gone'); end if;
    if r.rel_at is null or r.rel_at > now() - interval '3 days' then return json_build_object('ok', false, 'reason', 'wait'); end if;
    fin := true;
  end if;
  if not fin then return json_build_object('ok', false, 'reason', 'bad'); end if;
  update public.hw_friends set rel = null, rel_req = null, rel_from = null, rel_msg = null, rel_at = null where a = x and b = y;
  update public.hw_weddings set status = 'cancel' where a = x and b = y and status = 'plan';
  update public.hw_weddings set ended_at = now() where a = x and b = y and status = 'done' and ended_at is null;
  delete from public.hw_house_char where (user_id = x and owner = y) or (user_id = y and owner = x);
  delete from public.hw_cohab where (owner = x and member = y) or (owner = y and member = x);
  return json_build_object('ok', true, 'state', 'done');
end; $$;
revoke execute on function public.hw_divorce(uuid, text, text), public.hw_wed_plan(uuid, timestamptz, text), public.hw_rel_request(uuid, text, text), public.hw_rel_answer(uuid, boolean), public.hw_friend_del(uuid) from public, anon;
grant execute on function public.hw_divorce(uuid, text, text), public.hw_wed_plan(uuid, timestamptz, text), public.hw_rel_request(uuid, text, text), public.hw_rel_answer(uuid, boolean), public.hw_friend_del(uuid) to authenticated;

-- =====================================================
-- 27) 단체 원정 — 안 나갔는데 "이미 다른 원정에 참여 중"이라고 나오던 문제
--     끝난 지 하루가 지난 원정도 보상을 받을 때까지 목록에 보이고, 하루 넘게 출발하지 않은 모집은 자동 해산
--     (표 · 권한 · 기존 기록은 그대로 · 여러 번 실행해도 괜찮음)
-- =====================================================
create or replace function public.hw_exped_list() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(r order by r.mine desc, r.id desc), '[]'::json) from (
    select e.id, e.zone, e.mins, coalesce(e.eff_mins, e.mins) as eff, e.state, e.ends_at, e.trap_at, e.rescued_by, (e.host = auth.uid()) as host,
      exists (select 1 from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = auth.uid()) as mine,
      (e.trap_uid = auth.uid()) as trapped_me,
      (select m.nick from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = e.trap_uid) as trap_nick,
      (select min(m.cut) from public.hw_exped_mem m where m.exped_id = e.id) as cut,
      (select json_agg(json_build_object('nick', m.nick, 'job', m.job, 'me', m.user_id = auth.uid(), 'claimed', m.claimed, 'cut', m.cut) order by m.joined_at)
         from public.hw_exped_mem m where m.exped_id = e.id) as mem
    from public.hw_exped e
    where (e.state = 'run' or e.created_at > now() - interval '1 day')   /* 끝난 원정은 며칠이 지나도 보상을 받을 때까지 보임 */
      and (exists (select 1 from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = auth.uid() and not m.claimed)
           or (e.state = 'open' and e.created_at > now() - interval '3 hours'))
    order by exists (select 1 from public.hw_exped_mem m where m.exped_id = e.id and m.user_id = auth.uid() and not m.claimed) desc, e.id desc
    limit 30) r;
$$;
create or replace function public.hw_exped_create(p_zone text, p_mins integer, p_job text) returns json language plpgsql volatile security definer set search_path = public as $$
declare i bigint; nk text;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  delete from public.hw_exped where state = 'open' and created_at <= now() - interval '1 day';   /* 하루 넘게 출발하지 않은 모집은 해산 */
  if exists (select 1 from public.hw_exped_mem where user_id = auth.uid() and not claimed) then return json_build_object('ok', false, 'reason', 'busy'); end if;
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  insert into public.hw_exped (host, zone, mins) values (auth.uid(), left(coalesce(p_zone, '원정'), 30), greatest(10, least(coalesce(p_mins, 30), 120))) returning id into i;
  insert into public.hw_exped_mem (exped_id, user_id, nick, job) values (i, auth.uid(), nk, left(coalesce(p_job, ''), 12));
  return json_build_object('ok', true, 'id', i);
end; $$;
create or replace function public.hw_exped_join(p_id bigint, p_job text) returns json language plpgsql volatile security definer set search_path = public as $$
declare e public.hw_exped; n integer; nk text;
begin
  if not public.hw_is_user() or not public.hw_can_play() or public.hw_banned() then return json_build_object('ok', false, 'reason', 'login'); end if;
  delete from public.hw_exped where state = 'open' and created_at <= now() - interval '1 day';   /* 하루 넘게 출발하지 않은 모집은 해산 */
  select * into e from public.hw_exped where id = p_id for update;
  if e.id is null or e.state <> 'open' then return json_build_object('ok', false, 'reason', 'gone'); end if;
  if exists (select 1 from public.hw_exped_mem where user_id = auth.uid() and not claimed) then return json_build_object('ok', false, 'reason', 'busy'); end if;
  select count(*) into n from public.hw_exped_mem where exped_id = p_id;
  if n >= 4 then return json_build_object('ok', false, 'reason', 'full'); end if;
  select nick into nk from public.hw_profiles where user_id = auth.uid();
  insert into public.hw_exped_mem (exped_id, user_id, nick, job) values (p_id, auth.uid(), nk, left(coalesce(p_job, ''), 12));
  return json_build_object('ok', true);
end; $$;

-- =====================================================
-- 6) 관리자 등록 — Authentication → Users → [Add user] 로 계정을 만든 뒤,
--    아래 이메일을 그 계정 이메일로 바꿔서 이 한 줄만 다시 실행하세요.
-- =====================================================
-- insert into public.hw_admins (user_id) select id from auth.users where email = 'you@example.com' on conflict do nothing;
