-- Ver.3.77: private starting-list print fields; apply after Ver.3.76.
begin;
create or replace function public.hockey_tms_save_rosters(tournament_id text,expected_limit integer,roster_changes jsonb,source_type text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a hockey_private.accounts%rowtype; tid text:=tournament_id; x jsonb; b jsonb; tm text; n integer;
begin
 select * into a from hockey_private.resolve_mode('admin');
 if a.role is distinct from 'admin' then raise exception 'TMS_ADMIN_REQUIRED'; end if;
 perform hockey_private.tms_lock(tid);
 if expected_limit is distinct from hockey_private.tms_limit(tid) then raise exception 'TMS_LIMIT_CHANGED'; end if;
 if jsonb_typeof(roster_changes) is distinct from 'array' or source_type is null or source_type not in ('JHA','manual') then raise exception 'TMS_INVALID_CHANGES'; end if;
 n:=jsonb_array_length(roster_changes);
 if n not between 1 and 200 or (select count(distinct q.v->>'id') from jsonb_array_elements(roster_changes) q(v))<>n then raise exception 'TMS_INVALID_CHANGES'; end if;
 for x in select value from jsonb_array_elements(roster_changes) loop
  tm:=x->>'id'; b:=x->'body';
  if jsonb_typeof(b) is distinct from 'object' or jsonb_typeof(b->'players') is distinct from 'array' or jsonb_typeof(b->'staff') is distinct from 'array' then raise exception 'TMS_INVALID_ROSTER'; end if;
  b:=jsonb_build_object('manager',b->'manager','players',(select coalesce(jsonb_agg(jsonb_build_object('id',q.v->'id','number',q.v->'number','name',q.v->'name','position',q.v->'position','captain',q.v->'captain') || (case when coalesce(q.v->>'kana','')<>'' then jsonb_build_object('kana',left(q.v->>'kana',100)) else '{}'::jsonb end) || (case when coalesce(q.v->>'ageGrade','')<>'' then jsonb_build_object('ageGrade',left(q.v->>'ageGrade',24)) else '{}'::jsonb end) order by q.ord),'[]'::jsonb) from jsonb_array_elements(b->'players') with ordinality q(v,ord)),
   'staff',(select coalesce(jsonb_agg(jsonb_build_object('id',q.v->'id','name',q.v->'name','role',q.v->'role','roleDetail',q.v->'roleDetail') order by q.ord),'[]'::jsonb) from jsonb_array_elements(b->'staff') with ordinality q(v,ord)),
   'jhaTeamId',left(coalesce(b->>'jhaTeamId',''),100),'source',source_type,'importedAt',now());
  perform hockey_private.tms_put_roster(tid,tm,b,(x->>'version')::bigint);
  -- Pending selections for the edited team must be re-submitted. Completed records keep their snapshots.
  update hockey_private.tms_games d set body=jsonb_set(jsonb_set(d.body-'signatures','{sheets}',coalesce(d.body->'sheets','{}'::jsonb)-tm,true),'{lineups}',coalesce(d.body->'lineups','{}'::jsonb)-tm,true),version=d.version+1,updated_at=now()
  where d.tournament_id=tid and not hockey_private.tms_started(d.body) and (coalesce(d.body->'sheets' ? tm,false) or coalesce(d.body->'lineups' ? tm,false));
 end loop;
 return public.hockey_tms_snapshot(tid,'admin');
end $$;

commit;
