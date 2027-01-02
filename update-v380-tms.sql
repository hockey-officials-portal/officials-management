-- Ver.3.80: apply after Ver.3.77; existing records are unchanged.
begin;
create or replace function hockey_private.tms_build_sheet_dnp(tid text,tm text,ids jsonb,starts jsonb,staff_ids jsonb,dnp jsonb)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare sh jsonb; ps jsonb;
begin
 sh:=hockey_private.tms_build_sheet(tid,tm,ids,starts,staff_ids);
 if jsonb_typeof(dnp) is distinct from 'array' then raise exception 'TMS_INVALID_DNP'; end if;
 if exists(select 1 from jsonb_array_elements(dnp) q(v) where jsonb_typeof(q.v) is distinct from 'string')
 or (select count(distinct q.v) from jsonb_array_elements_text(dnp) q(v))<>jsonb_array_length(dnp)
 or exists(select 1 from jsonb_array_elements_text(dnp) q(v) where not (ids ? q.v) or starts ? q.v)
 then raise exception 'TMS_INVALID_DNP'; end if;
 select coalesce(jsonb_agg(case when dnp ? (q.v->>'id') then q.v||'{"dnp":true}'::jsonb else q.v end order by q.ord),'[]'::jsonb)
 into ps from jsonb_array_elements(sh->'players') with ordinality q(v,ord);
 return jsonb_set(sh,'{players}',ps,true);
end $$;

create or replace function hockey_private.tms_validate_sheets(tid text,g jsonb,b jsonb,prior jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare tm text; sh jsonb; old_sh jsonb; ls jsonb; old_ls jsonb; ids jsonb; staff_ids jsonb; dnp jsonb; x record;
begin
 if jsonb_typeof(b->'sheets') is distinct from 'object' or jsonb_typeof(b->'lineups') is distinct from 'object' then raise exception 'TMS_INVALID_SHEETS'; end if;
 if hockey_private.tms_started(prior) and not hockey_private.tms_started(b) then raise exception 'TMS_MATCH_STARTED'; end if;
 for x in select * from jsonb_each(b->'sheets') loop
  if x.key not in(g->>'teamA',g->>'teamB') then raise exception 'TMS_INVALID_SHEET_TEAM'; end if;
 end loop;
 for x in select * from jsonb_each(b->'lineups') loop
  if x.key not in(g->>'teamA',g->>'teamB') then raise exception 'TMS_INVALID_LINEUP_TEAM'; end if;
 end loop;
 foreach tm in array array[g->>'teamA',g->>'teamB'] loop
  sh:=b->'sheets'->tm;old_sh:=prior->'sheets'->tm;ls:=b->'lineups'->tm;old_ls:=prior->'lineups'->tm;
  if hockey_private.tms_started(prior) then
   if sh is distinct from old_sh or ls is distinct from old_ls then raise exception 'TMS_MATCH_ROSTER_LOCKED'; end if;
  elsif sh is distinct from old_sh or ls is distinct from old_ls then
   if sh is null or ls is null or jsonb_typeof(sh->'players') is distinct from 'array' or jsonb_typeof(sh->'staff') is distinct from 'array' then raise exception 'TMS_INVALID_SELECTION';end if;
   select coalesce(jsonb_agg(q.v->>'id'),'[]'::jsonb) into ids from jsonb_array_elements(sh->'players') q(v);
   select coalesce(jsonb_agg(q.v->>'id'),'[]'::jsonb) into staff_ids from jsonb_array_elements(sh->'staff') q(v);
   select coalesce(jsonb_agg(q.v->>'id'),'[]'::jsonb) into dnp from jsonb_array_elements(sh->'players') q(v) where q.v->'dnp'='true'::jsonb;
   if sh is distinct from hockey_private.tms_build_sheet_dnp(tid,tm,ids,ls,staff_ids,dnp) then raise exception 'TMS_STALE_MATCH_ROSTER';end if;
  end if;
  if hockey_private.tms_started(b) and not hockey_private.tms_started(prior) and (sh is null or ls is null or jsonb_array_length(ls)<1) then raise exception 'TMS_MATCH_ROSTER_REQUIRED';end if;
 end loop;
end $$;

create or replace function hockey_private.tms_match_player_exists(b jsonb,tm text,pid text)
returns boolean language sql immutable set search_path='' as $$
 select exists(select 1 from jsonb_array_elements(coalesce(b->'sheets'->tm->'players','[]'::jsonb)) q(v) where q.v->>'id'=pid and q.v->'dnp' is distinct from 'true'::jsonb)
$$;

create or replace function public.hockey_tms_team_save_match_dnp(tournament_id text,team_id text,game_id text,expected_version bigint,expected_roster_version bigint,selected_players jsonb,selected_starters jsonb,selected_staff jsonb,selected_dnp jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare tid text:=tournament_id; tm text:=team_id; gid text:=game_id; g jsonb; b jsonb; sh jsonb; v bigint; rv bigint;
begin
 perform hockey_private.tms_lock(tid);perform hockey_private.tms_check_member(tid,tm);
 select r.body into g from hockey_private.records r where r.kind='games' and r.key=gid for update;
 if g is null or g->>'tid' is distinct from tid or g->>'status' is distinct from 'published' or tm not in(g->>'teamA',g->>'teamB') then raise exception 'TMS_FORBIDDEN_GAME'; end if;
 select d.body,d.version into b,v from hockey_private.tms_games d where d.tournament_id=tid and d.game_id=gid;
 select r.version into rv from hockey_private.tms_rosters r where r.tournament_id=tid and r.team_id=tm;
 if coalesce(v,0) is distinct from expected_version or coalesce(rv,0) is distinct from expected_roster_version then raise exception 'VERSION_CONFLICT'; end if;
 b:=coalesce(b,'{"status":"wait","home":0,"away":0,"events":[],"lineups":{},"sheets":{},"shootout":{"firstTeam":"","attempts":[]},"note":"","published":false}'::jsonb);
 if hockey_private.tms_started(b) then raise exception 'TMS_LINEUP_LOCKED'; end if;
 sh:=hockey_private.tms_build_sheet_dnp(tid,tm,selected_players,selected_starters,selected_staff,selected_dnp);
 b:=jsonb_set(jsonb_set(b,array['lineups',tm],selected_starters,true),array['sheets',tm],sh,true)-'signatures';
 insert into hockey_private.tms_games(tournament_id,game_id,body,version) values(tid,gid,b,coalesce(v,0)+1)
 on conflict on constraint tms_games_pkey do update set body=excluded.body,version=excluded.version,updated_at=now();
 return public.hockey_tms_team_load(tid,tm);
end $$;

create or replace function hockey_private.tms_live_players(b jsonb, tm text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('number',p->'number','position',case when p->>'position' in ('GK','FB','DF','MF','FW','FP') then p->>'position' else '' end,
 'starter',coalesce(b->'lineups'->tm ? (p->>'id'),false)) order by (p->>'number')::int),'[]'::jsonb)
 from jsonb_array_elements(coalesce(b->'sheets'->tm->'players','[]'::jsonb)) p where p->'dnp' is distinct from 'true'::jsonb
$$;
revoke all on function hockey_private.tms_build_sheet_dnp(text,text,jsonb,jsonb,jsonb,jsonb) from public,anon,authenticated;
revoke all on function public.hockey_tms_team_save_match_dnp(text,text,text,bigint,bigint,jsonb,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.hockey_tms_team_save_match_dnp(text,text,text,bigint,bigint,jsonb,jsonb,jsonb,jsonb) to authenticated;
commit;
