-- Requires Ver.3.75 migration first. Public read-only projection; no private rows are exposed.
begin;
create table if not exists hockey_private.tms_live_settings(
 tournament_id text primary key, enabled boolean not null default false
);
alter table hockey_private.tms_live_settings enable row level security;
revoke all on hockey_private.tms_live_settings from public,anon,authenticated;
create table if not exists public.hockey_live_tournaments(
 tournament_id text primary key, payload jsonb not null, updated_at timestamptz not null default now()
);
alter table public.hockey_live_tournaments enable row level security;
revoke all on public.hockey_live_tournaments from public,anon,authenticated;
grant select on public.hockey_live_tournaments to anon,authenticated;
drop policy if exists hockey_live_read on public.hockey_live_tournaments;
create policy hockey_live_read on public.hockey_live_tournaments for select to anon,authenticated using (true);

-- Explicit allowlist: player numbers, positions and starter flags only (no names or player IDs).
create or replace function hockey_private.tms_live_players(b jsonb, tm text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('number',p->'number','position',case when p->>'position' in ('GK','FB','DF','MF','FW','FP') then p->>'position' else '' end,
 'starter',coalesce(b->'lineups'->tm ? (p->>'id'),false)) order by (p->>'number')::int),'[]'::jsonb)
 from jsonb_array_elements(coalesce(b->'sheets'->tm->'players','[]'::jsonb)) p
$$;
create or replace function hockey_private.tms_live_number(b jsonb, tm text, pid text)
returns jsonb language sql stable security definer set search_path='' as $$
 select p->'number' from jsonb_array_elements(coalesce(b->'sheets'->tm->'players','[]'::jsonb)) p where p->>'id'=pid limit 1
$$;
create or replace function hockey_private.tms_live_match(g jsonb, b jsonb, gid text)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',gid,'no',g->'number','date',g->>'date','time',g->>'time','venue',g->>'venue',
 'group',coalesce(nullif(g->>'category',''),nullif(g->>'stage',''),'全体'),
 'a',g->>'teamA','b',g->>'teamB','status',coalesce(b->>'status','wait'),
 'home',coalesce(b->'home','0'::jsonb),'away',coalesce(b->'away','0'::jsonb),
 'confirmed',coalesce(b->>'status'='done' and b->>'published'='true',false),
 'playersA',case when coalesce(b->>'status','wait')='wait' then '[]'::jsonb else hockey_private.tms_live_players(b,g->>'teamA') end,
 'playersB',case when coalesce(b->>'status','wait')='wait' then '[]'::jsonb else hockey_private.tms_live_players(b,g->>'teamB') end,
 'events',case when coalesce(b->>'status','wait')='wait' then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('minute',ev->'minute','quarter',ev->'quarter','team',ev->>'team','type',ev->>'type','number',hockey_private.tms_live_number(b,ev->>'team',ev->>'player')) order by ord)
 from jsonb_array_elements(coalesce(b->'events','[]'::jsonb)) with ordinality e(ev,ord)
 where ev->>'type' in ('FG','PC','PS','GC','YC','RC','SUB') and ev->>'team' in (g->>'teamA',g->>'teamB')),'[]'::jsonb) end,
 'so',coalesce((select jsonb_agg(jsonb_build_object('team',x->>'team','result',case when x->>'result'='goal' then 'goal' else 'miss' end) order by ord)
 from jsonb_array_elements(coalesce(b->'shootout'->'attempts','[]'::jsonb)) with ordinality z(x,ord)
 where x->>'team' in(g->>'teamA',g->>'teamB')),'[]'::jsonb))
$$;
create or replace function hockey_private.tms_live_refresh(tid text)
returns void language plpgsql security definer set search_path='' as $$
declare t jsonb; ms jsonb; ts jsonb; p jsonb;
begin
 if not coalesce((select enabled from hockey_private.tms_live_settings where tournament_id=tid),false) then
  delete from public.hockey_live_tournaments where tournament_id=tid; return;
 end if;
 t:=hockey_private.get_record('tournaments',tid);
 if t is null then delete from public.hockey_live_tournaments where tournament_id=tid; return; end if;
 select coalesce(jsonb_agg(hockey_private.tms_live_match(g.body,d.body,g.key) order by g.body->>'date',g.body->>'time',g.key),'[]'::jsonb)
 into ms from hockey_private.records g left join hockey_private.tms_games d on d.tournament_id=tid and d.game_id=g.key
 where g.kind='games' and g.body->>'tid'=tid and g.body->>'status'='published';
 select coalesce(jsonb_agg(jsonb_build_object('id',r.key,'name',r.body->>'name') order by r.key),'[]'::jsonb)
 into ts from hockey_private.records r where r.kind='teams' and exists(select 1 from jsonb_array_elements(ms) m where r.key in(m->>'a',m->>'b'));
 p:=jsonb_build_object('id',tid,'name',t->>'name','category',t->>'category','start',t->>'start','end',t->>'end','teams',ts,'matches',ms);
 insert into public.hockey_live_tournaments(tournament_id,payload) values(tid,p)
 on conflict(tournament_id) do update set payload=excluded.payload,updated_at=now()
 where hockey_live_tournaments.payload is distinct from excluded.payload;
end $$;
create or replace function hockey_private.tms_live_game_trigger()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform hockey_private.tms_live_refresh(case when tg_op='DELETE' then old.tournament_id else new.tournament_id end);
 return null;
end $$;
drop trigger if exists tms_live_game_refresh on hockey_private.tms_games;
create trigger tms_live_game_refresh after insert or update or delete on hockey_private.tms_games for each row execute function hockey_private.tms_live_game_trigger();
create or replace function hockey_private.tms_live_master_trigger()
returns trigger language plpgsql security definer set search_path='' as $$
declare k text; id text; tid text;
begin
 k:=case when tg_op='DELETE' then old.kind else new.kind end;
 id:=case when tg_op='DELETE' then old.key else new.key end;
 if k='games' then
  if tg_op<>'INSERT' then perform hockey_private.tms_live_refresh(old.body->>'tid'); end if;
  if tg_op<>'DELETE' then perform hockey_private.tms_live_refresh(new.body->>'tid'); end if;
 elsif k='tournaments' then
  if tg_op='DELETE' then delete from hockey_private.tms_live_settings where tournament_id=id; end if;
  perform hockey_private.tms_live_refresh(id);
 elsif k='teams' then
  for tid in select distinct g.body->>'tid' from hockey_private.records g where g.kind='games' and id in(g.body->>'teamA',g.body->>'teamB') loop
   perform hockey_private.tms_live_refresh(tid);
  end loop;
 end if;
 return null;
end $$;
drop trigger if exists tms_live_master_refresh on hockey_private.records;
create trigger tms_live_master_refresh after insert or update or delete on hockey_private.records for each row execute function hockey_private.tms_live_master_trigger();

create or replace function public.hockey_tms_live_setting(tournament_id text, enabled boolean default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare a hockey_private.accounts%rowtype; tid text:=tournament_id;
begin
 select * into a from hockey_private.resolve_mode('admin');
 if a.role is distinct from 'admin' then raise exception 'TMS_FORBIDDEN'; end if;
 if enabled is not null then
  perform hockey_private.tms_lock(tid);
  insert into hockey_private.tms_live_settings(tournament_id,enabled) values(tid,$2)
  on conflict on constraint tms_live_settings_pkey do update set enabled=excluded.enabled;
  perform hockey_private.tms_live_refresh(tid);
 end if;
 return coalesce((select s.enabled from hockey_private.tms_live_settings s where s.tournament_id=tid),false);
end $$;
revoke all on function public.hockey_tms_live_setting(text,boolean) from public,anon,authenticated;
grant execute on function public.hockey_tms_live_setting(text,boolean) to authenticated;
do $$ declare f record; begin
 for f in select p.proname,pg_get_function_identity_arguments(p.oid) args from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='hockey_private' and p.proname like 'tms_live_%' loop
 execute format('revoke all on function hockey_private.%I(%s) from public,anon,authenticated',f.proname,f.args);
 end loop;
 if not exists(select 1 from pg_publication where pubname='supabase_realtime') then raise exception 'SUPABASE_REALTIME_PUBLICATION_MISSING'; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='hockey_live_tournaments') then
 alter publication supabase_realtime add table public.hockey_live_tournaments;
 end if;
end $$;
commit;
