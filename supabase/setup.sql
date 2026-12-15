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
-- 코드를 등록한 계정 (코드 하나 = 계정 하나)
create table if not exists public.hw_members (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  code       text not null references public.hw_codes(code) on delete cascade,
  joined_at  timestamptz not null default now()
);
drop index if exists public.hw_members_code_idx;
create unique index if not exists hw_members_code_uidx on public.hw_members(code);
-- 사이트 설정 (입장 제한 켜기/끄기)
create table if not exists public.hw_settings (
  id            integer primary key default 1 check (id = 1),
  require_code  boolean not null default true
);
insert into public.hw_settings (id) values (1) on conflict (id) do nothing;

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
  if exists (select 1 from public.hw_members where code = v_code and user_id is distinct from auth.uid()) then
    return json_build_object('ok', false, 'reason', 'used'); end if;
  return json_build_object('ok', true);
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
  select * into c from public.hw_codes where code = v_code;
  if not found then perform pg_sleep(0.6); return json_build_object('ok', false, 'reason', 'invalid'); end if;
  if c.revoked then return json_build_object('ok', false, 'reason', 'revoked'); end if;
  if c.expires_at is not null and c.expires_at <= now() then return json_build_object('ok', false, 'reason', 'expired'); end if;
  if exists (select 1 from public.hw_members where code = v_code and user_id <> uid) then
    return json_build_object('ok', false, 'reason', 'used'); end if;
  begin
    insert into public.hw_members (user_id, code) values (uid, v_code)
      on conflict (user_id) do update set code = excluded.code, joined_at = now();
  exception when unique_violation then
    return json_build_object('ok', false, 'reason', 'used');
  end;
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
          coalesce(nullif(left(trim(p_nick), 16), ''), (select left(raw_user_meta_data ->> 'nick', 16) from auth.users where id = uid), '플레이어'),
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

-- 4) 실시간 (수정 즉시 반영 · 추방 즉시 적용) ---------------
do $$ begin
  alter publication supabase_realtime add table public.hw_content;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.hw_bans;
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

-- =====================================================
-- 6) 관리자 등록 — Authentication → Users → [Add user] 로 계정을 만든 뒤,
--    아래 이메일을 그 계정 이메일로 바꿔서 이 한 줄만 다시 실행하세요.
-- =====================================================
-- insert into public.hw_admins (user_id) select id from auth.users where email = 'you@example.com' on conflict do nothing;
