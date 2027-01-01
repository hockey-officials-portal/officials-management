-- Officials Management 3.73 / TMS addition. Run after 3.72.
-- No existing master/assessment records are replaced. TMS data is private.
begin;
create table if not exists hockey_private.tms_settings(
 tournament_id text primary key, player_limit integer not null default 18 check(player_limit between 1 and 40)
);
create table if not exists hockey_private.tms_rosters(
 tournament_id text not null, team_id text not null,
 body jsonb not null, version bigint not null default 1, updated_at timestamptz not null default now(),
 primary key(tournament_id,team_id)
);
create table if not exists hockey_private.tms_games(
 tournament_id text not null, game_id text not null,
 body jsonb not null, version bigint not null default 1, updated_at timestamptz not null default now(),
 primary key(tournament_id,game_id)
);
create table if not exists hockey_private.tms_team_members(
 tournament_id text not null, team_id text not null, user_id uuid not null references auth.users(id) on delete cascade,
 primary key(tournament_id,team_id,user_id)
);
alter table hockey_private.tms_settings enable row level security;
alter table hockey_private.tms_rosters enable row level security;
alter table hockey_private.tms_games enable row level security;
alter table hockey_private.tms_team_members enable row level security;
revoke all on hockey_private.tms_settings,hockey_private.tms_rosters,hockey_private.tms_games,hockey_private.tms_team_members from public,anon,authenticated;

create or replace function hockey_private.tms_limit(tid text)
returns integer language sql stable security definer set search_path='' as $$
 select coalesce((select player_limit from hockey_private.tms_settings where tournament_id=tid),18)
$$;
create or replace function hockey_private.tms_team_valid(tid text,tm text)
returns boolean language sql stable security definer set search_path='' as $$
 select hockey_private.get_record('teams',tm) is not null and
 (coalesce(hockey_private.get_record('tournaments',tid)->'teamIds' ? tm,false)
 or exists(select 1 from hockey_private.records g where g.kind='games' and g.body->>'tid'=tid and tm in (g.body->>'teamA',g.body->>'teamB')))
$$;
create or replace function hockey_private.tms_manager(tid text,p text,r text)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(r='admin' or hockey_private.can_manage_tournament(tid,p,r),false)
$$;
create or replace function hockey_private.tms_game_allowed(g jsonb,p text,r text)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(g->>'status'='published' and (hockey_private.tms_manager(g->>'tid',p,r)
 or (r='official' and p in (g->'slots'->>'to',g->'slots'->>'tjg',g->'slots'->>'sjg',g->'slots'->>'sjg2'))),false)
$$;
-- All TMS writes for a tournament serialize on the existing master record.
create or replace function hockey_private.tms_lock(tid text)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from hockey_private.records where kind='tournaments' and key=tid for update;
 if not found then raise exception 'TMS_TOURNAMENT_NOT_FOUND'; end if;
end $$;
create or replace function hockey_private.tms_roster_locked(tid text,tm text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from hockey_private.tms_games d join hockey_private.records g on g.kind='games' and g.key=d.game_id
 where d.tournament_id=tid and tm in (g.body->>'teamA',g.body->>'teamB')
 and (coalesce(d.body->>'status','wait')<>'wait' or coalesce(d.body->'events','[]'::jsonb)<>'[]'::jsonb
 or coalesce(d.body->'lineups' ? tm,false) or coalesce(d.body->'shootout'->'attempts','[]'::jsonb)<>'[]'::jsonb))
$$;
create or replace function hockey_private.tms_put_roster(tid text,tm text,b jsonb,expected bigint)
returns void language plpgsql security definer set search_path='' as $$
declare v bigint; old jsonb; n integer;
begin
 if not hockey_private.tms_team_valid(tid,tm) then raise exception 'TMS_TEAM_NOT_IN_TOURNAMENT'; end if;
 select body,version into old,v from hockey_private.tms_rosters where tournament_id=tid and team_id=tm;
 if coalesce(v,0) is distinct from expected then raise exception 'VERSION_CONFLICT'; end if;
 if jsonb_typeof(b) is distinct from 'object' or jsonb_typeof(b->'players') is distinct from 'array'
 or jsonb_typeof(b->'manager') is distinct from 'string' or length(b->>'manager')>100 or pg_column_size(b)>150000
 then raise exception 'TMS_INVALID_ROSTER'; end if;
 n:=jsonb_array_length(b->'players');
 if n>hockey_private.tms_limit(tid) then raise exception 'TMS_PLAYER_LIMIT'; end if;
 if exists(select 1 from jsonb_array_elements(b->'players') p(v) where
  jsonb_typeof(p.v) is distinct from 'object' or coalesce(p.v->>'id','') !~ '^[A-Za-z0-9_-]{1,100}$'
  or jsonb_typeof(p.v->'number') is distinct from 'number' or coalesce(p.v->>'number','') !~ '^[1-9][0-9]?$'
  or jsonb_typeof(p.v->'name') is distinct from 'string' or length(btrim(p.v->>'name')) not between 1 and 100
  or coalesce(p.v->>'position','') not in ('GK','DF','MF','FW','FP') or jsonb_typeof(p.v->'captain') is distinct from 'boolean')
 then raise exception 'TMS_INVALID_PLAYER'; end if;
 if (select count(distinct p.v->>'id') from jsonb_array_elements(b->'players') p(v))<>n
 or (select count(distinct p.v->>'number') from jsonb_array_elements(b->'players') p(v))<>n
 or (select count(*) from jsonb_array_elements(b->'players') p(v) where p.v->>'captain'='true')>1
 then raise exception 'TMS_DUPLICATE_PLAYER'; end if;
 if old=b then return; end if;
 if hockey_private.tms_roster_locked(tid,tm) then raise exception 'TMS_ROSTER_LOCKED'; end if;
 insert into hockey_private.tms_rosters(tournament_id,team_id,body,version)
 values(tid,tm,b,coalesce(v,0)+1)
 on conflict(tournament_id,team_id) do update set body=excluded.body,version=excluded.version,updated_at=now();
end $$;
create or replace function hockey_private.tms_check_lineup(tid text,tm text,arr jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
 if jsonb_typeof(arr) is distinct from 'array' then raise exception 'TMS_INVALID_LINEUP'; end if;
 if jsonb_array_length(arr) not between 1 and 11
 or (select count(distinct p.v) from jsonb_array_elements_text(arr) p(v))<>jsonb_array_length(arr)
 or exists(select 1 from jsonb_array_elements_text(arr) p(v)
  where not exists(select 1 from hockey_private.tms_rosters r cross join lateral jsonb_array_elements(r.body->'players') q(v)
  where r.tournament_id=tid and r.team_id=tm and q.v->>'id'=p.v))
 then raise exception 'TMS_INVALID_LINEUP'; end if;
end $$;
create or replace function hockey_private.tms_player_exists(tid text,tm text,pid text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from hockey_private.tms_rosters r cross join lateral jsonb_array_elements(r.body->'players') p(v)
 where r.tournament_id=tid and r.team_id=tm and p.v->>'id'=pid)
$$;
create or replace function hockey_private.tms_game_body(tid text,g jsonb,b jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare x record; tm text; other text;
begin
 if jsonb_typeof(b) is distinct from 'object' or pg_column_size(b)>2500000
 or coalesce(b->>'status','') not in ('wait','live','done')
 or jsonb_typeof(b->'home') is distinct from 'number' or coalesce(b->>'home','') !~ '^[0-9]{1,3}$'
 or jsonb_typeof(b->'away') is distinct from 'number' or coalesce(b->>'away','') !~ '^[0-9]{1,3}$'
 or jsonb_typeof(b->'published') is distinct from 'boolean'
 or (b->>'published'='true' and b->>'status'<>'done')
 or jsonb_typeof(b->'events') is distinct from 'array' or jsonb_array_length(b->'events')>1000
 or jsonb_typeof(b->'lineups') is distinct from 'object'
 or jsonb_typeof(b->'shootout') is distinct from 'object'
 or jsonb_typeof(b->'shootout'->'attempts') is distinct from 'array'
 or jsonb_array_length(b->'shootout'->'attempts')>200 then raise exception 'TMS_INVALID_MATCH'; end if;
 for x in select * from jsonb_each(b->'lineups') loop
  if x.key not in (g->>'teamA',g->>'teamB') then raise exception 'TMS_INVALID_LINEUP_TEAM'; end if;
  perform hockey_private.tms_check_lineup(tid,x.key,x.value);
 end loop;
 for x in select value from jsonb_array_elements(b->'events') loop
  tm:=x.value->>'team';
  if tm is null or tm not in(g->>'teamA',g->>'teamB')
  or coalesce(x.value->>'type','') not in ('FG','PC','PS','GC','YC','RC','SUB')
  or coalesce(x.value->>'minute','') !~ '^[0-9]{1,3}$'
  or not hockey_private.tms_player_exists(tid,tm,x.value->>'player') then raise exception 'TMS_INVALID_EVENT'; end if;
 end loop;
 for x in select value from jsonb_array_elements(b->'shootout'->'attempts') loop
  tm:=x.value->>'team'; other:=case when tm=g->>'teamA' then g->>'teamB' else g->>'teamA' end;
  if tm is null or tm not in(g->>'teamA',g->>'teamB') or not hockey_private.tms_player_exists(tid,tm,x.value->>'attacker')
  or not hockey_private.tms_player_exists(tid,other,x.value->>'defender') then raise exception 'TMS_INVALID_SO'; end if;
 end loop;
end $$;
create or replace function public.hockey_tms_snapshot(tournament_id text,requested_role text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a hockey_private.accounts%rowtype; m boolean; rs jsonb; gs jsonb; gids jsonb; tid text:=tournament_id;
begin
 select * into a from hockey_private.resolve_mode(requested_role);
 if a.role is null then raise exception 'TMS_FORBIDDEN'; end if;
 if hockey_private.get_record('tournaments',tid) is null then raise exception 'TMS_TOURNAMENT_NOT_FOUND'; end if;
 m:=hockey_private.tms_manager(tid,a.official_id,a.role);
 if not m and not exists(select 1 from hockey_private.records g where g.kind='games' and g.body->>'tid'=tid and hockey_private.tms_game_allowed(g.body,a.official_id,a.role))
 then raise exception 'TMS_FORBIDDEN'; end if;
 select coalesce(jsonb_object_agg(r.team_id,jsonb_build_object('body',r.body,'version',r.version)),'{}'::jsonb) into rs
 from hockey_private.tms_rosters r where r.tournament_id=tid and hockey_private.tms_team_valid(tid,r.team_id)
 and (m or exists(select 1 from hockey_private.records g where g.kind='games' and g.body->>'tid'=tid and r.team_id in(g.body->>'teamA',g.body->>'teamB') and hockey_private.tms_game_allowed(g.body,a.official_id,a.role)));
 select coalesce(jsonb_object_agg(d.game_id,jsonb_build_object('body',d.body,'version',d.version)),'{}'::jsonb) into gs
 from hockey_private.tms_games d join hockey_private.records g on g.kind='games' and g.key=d.game_id
 where d.tournament_id=tid and hockey_private.tms_game_allowed(g.body,a.official_id,a.role);
 select coalesce(jsonb_agg(g.key),'[]'::jsonb) into gids from hockey_private.records g where g.kind='games' and g.body->>'tid'=tid and hockey_private.tms_game_allowed(g.body,a.official_id,a.role);
 return jsonb_build_object('playerLimit',hockey_private.tms_limit(tid),'manage',m,'rosters',rs,'games',gs,'gameIds',gids);
end $$;
create or replace function public.hockey_tms_set_limit(tournament_id text,requested_role text,new_limit integer)
returns integer language plpgsql security definer set search_path='' as $$
declare a hockey_private.accounts%rowtype; tid text:=tournament_id;
begin
 select * into a from hockey_private.resolve_mode(requested_role);
 if a.role is null then raise exception 'TMS_FORBIDDEN'; end if;
 perform hockey_private.tms_lock(tid);
 if not hockey_private.tms_manager(tid,a.official_id,a.role) then raise exception 'TMS_FORBIDDEN'; end if;
 if new_limit is null or new_limit not between 1 and 40 then raise exception 'TMS_INVALID_LIMIT'; end if;
 if exists(select 1 from hockey_private.tms_rosters r where r.tournament_id=tid and jsonb_array_length(r.body->'players')>new_limit) then raise exception 'TMS_LIMIT_BELOW_REGISTERED'; end if;
 if new_limit<>hockey_private.tms_limit(tid) then
  insert into hockey_private.tms_settings(tournament_id,player_limit) values(tid,new_limit)
  on conflict on constraint tms_settings_pkey do update set player_limit=excluded.player_limit;
  -- A changed form is not the previously signed form.
  update hockey_private.tms_games d set body=d.body-'signatures',version=d.version+1,updated_at=now() where d.tournament_id=tid;
 end if;
 return new_limit;
end $$;
create or replace function public.hockey_tms_save(tournament_id text,requested_role text,expected_limit integer,roster_changes jsonb,game_changes jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a hockey_private.accounts%rowtype; tid text:=tournament_id; x jsonb; g jsonb; b jsonb; gid text; v bigint;
begin
 select * into a from hockey_private.resolve_mode(requested_role);
 if a.role is null then raise exception 'TMS_FORBIDDEN'; end if;
 perform hockey_private.tms_lock(tid);
 if expected_limit is distinct from hockey_private.tms_limit(tid) then raise exception 'TMS_LIMIT_CHANGED'; end if;
 if jsonb_typeof(roster_changes) is distinct from 'array' or jsonb_typeof(game_changes) is distinct from 'array'
 or jsonb_array_length(roster_changes)>200 or jsonb_array_length(game_changes)>200 then raise exception 'TMS_INVALID_CHANGES'; end if;
 if jsonb_array_length(roster_changes)>0 and not hockey_private.tms_manager(tid,a.official_id,a.role) then raise exception 'TMS_FORBIDDEN'; end if;
 for x in select value from jsonb_array_elements(roster_changes) loop
  perform hockey_private.tms_put_roster(tid,x->>'id',x->'body',(x->>'version')::bigint);
 end loop;
 for x in select value from jsonb_array_elements(game_changes) loop
  gid:=x->>'id'; b:=x->'body';
  select r.body into g from hockey_private.records r where r.kind='games' and r.key=gid for update;
  if g is null or g->>'tid' is distinct from tid or not hockey_private.tms_game_allowed(g,a.official_id,a.role) then raise exception 'TMS_FORBIDDEN_GAME'; end if;
  if g->>'revision' is distinct from x->>'revision' then raise exception 'VERSION_CONFLICT_APPOINTMENT'; end if;
  select d.version into v from hockey_private.tms_games d where d.tournament_id=tid and d.game_id=gid;
  if coalesce(v,0) is distinct from (x->>'version')::bigint then raise exception 'VERSION_CONFLICT'; end if;
  perform hockey_private.tms_game_body(tid,g,b);
  insert into hockey_private.tms_games(tournament_id,game_id,body,version)
  values(tid,gid,b,coalesce(v,0)+1)
  on conflict on constraint tms_games_pkey do update set body=excluded.body,version=excluded.version,updated_at=now();
 end loop;
 return public.hockey_tms_snapshot(tid,requested_role);
end $$;
-- Team reps use existing Supabase Auth identities, linked by administrator.
create or replace function public.hockey_tms_team_member(tournament_id text,team_id text,email_address text,grant_access boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare a hockey_private.accounts%rowtype; tid text:=tournament_id; tm text:=team_id; u uuid;
begin
 select * into a from hockey_private.resolve_mode('admin');
 if a.role is distinct from 'admin' then raise exception 'TMS_FORBIDDEN'; end if;
 perform hockey_private.tms_lock(tid);
 if not hockey_private.tms_team_valid(tid,tm) then raise exception 'TMS_TEAM_NOT_IN_TOURNAMENT'; end if;
 select id into u from auth.users where lower(email)=lower(btrim(email_address));
 if not found then raise exception 'TMS_AUTH_USER_NOT_FOUND'; end if;
 if grant_access then insert into hockey_private.tms_team_members values(tid,tm,u) on conflict do nothing;
 else delete from hockey_private.tms_team_members m where m.tournament_id=tid and m.team_id=tm and m.user_id=u; end if;
 return true;
end $$;
create or replace function public.hockey_tms_team_catalog()
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('tournamentId',m.tournament_id,'teamId',m.team_id,
 'tournament',hockey_private.get_record('tournaments',m.tournament_id)->>'name','team',hockey_private.get_record('teams',m.team_id)->>'name')),'[]'::jsonb)
 from hockey_private.tms_team_members m where m.user_id=auth.uid() and hockey_private.tms_team_valid(m.tournament_id,m.team_id)
$$;
create or replace function hockey_private.tms_check_member(tid text,tm text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not hockey_private.tms_team_valid(tid,tm) or not exists(select 1 from hockey_private.tms_team_members m where m.tournament_id=tid and m.team_id=tm and m.user_id=auth.uid()) then raise exception 'TMS_FORBIDDEN_TEAM'; end if;
end $$;
create or replace function public.hockey_tms_team_load(tournament_id text,team_id text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare tid text:=tournament_id; tm text:=team_id; r hockey_private.tms_rosters%rowtype; games jsonb;
begin
 perform hockey_private.tms_check_member(tid,tm);
 select * into r from hockey_private.tms_rosters d where d.tournament_id=tid and d.team_id=tm;
 select coalesce(jsonb_agg(jsonb_build_object('id',g.key,'no',g.body->>'number','date',g.body->>'date','time',g.body->>'time',
 'opponent',hockey_private.get_record('teams',case when g.body->>'teamA'=tm then g.body->>'teamB' else g.body->>'teamA' end)->>'name',
 'version',coalesce(d.version,0),'lineup',coalesce(d.body->'lineups'->tm,'[]'::jsonb),
 'locked',coalesce(d.body->>'status','wait')<>'wait' or coalesce(d.body->'events','[]'::jsonb)<>'[]'::jsonb) order by g.body->>'date',g.body->>'time'),'[]'::jsonb) into games
 from hockey_private.records g left join hockey_private.tms_games d on d.tournament_id=tid and d.game_id=g.key
 where g.kind='games' and g.body->>'tid'=tid and g.body->>'status'='published' and tm in(g.body->>'teamA',g.body->>'teamB');
 return jsonb_build_object('playerLimit',hockey_private.tms_limit(tid),'roster',coalesce(r.body,'{"manager":"","players":[]}'::jsonb),
 'version',coalesce(r.version,0),'rosterLocked',hockey_private.tms_roster_locked(tid,tm),'games',games);
end $$;
create or replace function public.hockey_tms_team_save_roster(tournament_id text,team_id text,expected_version bigint,roster jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare tid text:=tournament_id; tm text:=team_id;
begin
 perform hockey_private.tms_lock(tid);perform hockey_private.tms_check_member(tid,tm);
 perform hockey_private.tms_put_roster(tid,tm,roster,expected_version);
 return public.hockey_tms_team_load(tid,tm);
end $$;
create or replace function public.hockey_tms_team_save_lineup(tournament_id text,team_id text,game_id text,expected_version bigint,selected jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare tid text:=tournament_id; tm text:=team_id; gid text:=game_id; g jsonb; b jsonb; v bigint;
begin
 perform hockey_private.tms_lock(tid);perform hockey_private.tms_check_member(tid,tm);
 select r.body into g from hockey_private.records r where r.kind='games' and r.key=gid for update;
 if g is null or g->>'tid' is distinct from tid or g->>'status' is distinct from 'published' or tm not in(g->>'teamA',g->>'teamB') then raise exception 'TMS_FORBIDDEN_GAME'; end if;
 select d.body,d.version into b,v from hockey_private.tms_games d where d.tournament_id=tid and d.game_id=gid;
 if coalesce(v,0) is distinct from expected_version then raise exception 'VERSION_CONFLICT'; end if;
 b:=coalesce(b,'{"status":"wait","home":0,"away":0,"events":[],"lineups":{},"shootout":{"firstTeam":"","attempts":[]},"note":"","published":false}'::jsonb);
 if b->>'status'<>'wait' or b->'events'<>'[]'::jsonb then raise exception 'TMS_LINEUP_LOCKED'; end if;
 perform hockey_private.tms_check_lineup(tid,tm,selected);
 b:=jsonb_set(b,array['lineups',tm],selected,true)-'signatures';
 insert into hockey_private.tms_games(tournament_id,game_id,body,version) values(tid,gid,b,coalesce(v,0)+1)
 on conflict on constraint tms_games_pkey do update set body=excluded.body,version=excluded.version,updated_at=now();
 return public.hockey_tms_team_load(tid,tm);
end $$;
-- Prevent deleting common masters with dependent TMS records (leave all other delete behavior unchanged).
create or replace function hockey_private.tms_guard_delete()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (old.kind='tournaments' and (exists(select 1 from hockey_private.tms_rosters r where r.tournament_id=old.key) or exists(select 1 from hockey_private.tms_games d where d.tournament_id=old.key)))
 or (old.kind='teams' and exists(select 1 from hockey_private.tms_rosters r where r.team_id=old.key))
 or (old.kind='games' and exists(select 1 from hockey_private.tms_games d where d.game_id=old.key)) then raise exception 'TMS_MASTER_IN_USE'; end if;
 if old.kind='tournaments' then delete from hockey_private.tms_settings s where s.tournament_id=old.key;delete from hockey_private.tms_team_members m where m.tournament_id=old.key; end if;
 if old.kind='teams' then delete from hockey_private.tms_team_members m where m.team_id=old.key; end if;
 return old;
end $$;
drop trigger if exists tms_guard_delete on hockey_private.records;
create trigger tms_guard_delete before delete on hockey_private.records for each row execute function hockey_private.tms_guard_delete();
-- Only authenticated callers can execute these public RPCs; internal helper functions are not exposed.
do $$ declare f record; begin
 for f in select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) as args from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='hockey_private' and p.proname like 'tms_%') or (n.nspname='public' and p.proname like 'hockey_tms_%') loop
 execute format('revoke all on function %I.%I(%s) from public,anon,authenticated',f.nspname,f.proname,f.args);
 if f.nspname='public' then execute format('grant execute on function %I.%I(%s) to authenticated',f.nspname,f.proname,f.args);end if;
 end loop;
end $$;
commit;
