const CLOUD_URL='https://csnrvuxashsdzlqlwava.supabase.co';
const CLOUD_KEY='sb_publishable_DyVIl2pfVSBr2PNitAlXjQ_AViB9WcP';
'use strict';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const query=new URLSearchParams(location.search),demo=query.get('demo')==='1'&&window.parent!==window&&window.parent.parent!==window.parent;
const adapter=demo?window.parent.parent.TMSBridge:null;
let token=null,catalog=[],scope=null,data=null,dirty=false,busy=false,selectedGame='';
function status(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error)}
async function req(path,body,auth=true){const res=await fetch(CLOUD_URL+path,{method:'POST',headers:{apikey:CLOUD_KEY,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),cache:'no-store'});let r=await res.json();if(!res.ok)throw Error(r.message||r.msg||r.error_description||'接続エラー');return r}
const rpc=(f,b={})=>req('/rest/v1/rpc/'+f,b);
const args=()=>({tournament_id:scope.tournamentId,team_id:scope.teamId});
function render(){
 const ro=data.roster;$('count').textContent='大会登録選手 '+ro.players.length+' 名 ／ 試合出場上限 '+data.playerLimit+' 名';
 $('manager').textContent='大会登録スタッフ '+(ro.staff||[]).length+' 名';$('players').innerHTML=ro.players.map(p=>'<tr><td>'+esc(p.number)+'</td><td>'+esc(p.name)+'</td><td>'+esc(p.position)+'</td><td>'+(p.captain?'C':'')+'</td></tr>').join('')||'<tr><td colspan="4">名簿未取込。管理者にお問い合わせください。</td></tr>';
 $('staff-list').innerHTML=(ro.staff||[]).map(p=>'<tr><td>'+esc(p.role)+'</td><td>'+esc(p.name)+'</td></tr>').join('')||'<tr><td colspan="2">スタッフ未登録</td></tr>';
 const games=data.games;if(!games.some(g=>g.id===selectedGame))selectedGame=games[0]?.id||'';
 $('game').innerHTML=games.map(g=>'<option value="'+esc(g.id)+'">'+esc('試合 '+g.no+'　'+g.date+' '+g.time+'　対 '+g.opponent+'（'+(g.sheet?g.sheet.players.length+'名登録済':'未登録')+'）')+'</option>').join('')||'<option value="">試合なし</option>';
 $('game').value=selectedGame;$('game').disabled=!games.length;renderGame();
}
function renderGame(){
 const g=data.games.find(x=>x.id===selectedGame);if(!g){$('games').innerHTML='<p class="notice">アポイント公開済みの試合がありません。</p>';return}
 if(!data.roster.players.length&&!g.sheet){$('games').innerHTML='<p class="notice">選手名簿が取り込まれるまで試合登録できません。</p>';return}
 $('games').innerHTML='<form id="lineup-form"><h3>'+esc('試合 '+g.no+'　対 '+g.opponent)+'</h3><p>'+esc(g.date+' '+g.time)+'</p>'+MatchSelection.html(data.roster,g,data.playerLimit,g.locked)+'</form>';
 const f=$('lineup-form');MatchSelection.bind(f,data.roster,data.playerLimit,()=>{dirty=true},x=>status(x,true));
 f.onsubmit=async ev=>{ev.preventDefault();if(g.locked||busy)return;const v=MatchSelection.values(f);try{RosterCore.build(data.roster,v.players,v.starts,v.staff,data.playerLimit,v.dnp)}catch(err){return status(err.message,true)}
  await run(async()=>{data=demo?adapter.demoTeamSave(scope.teamId,g.id,g.version,data.version,v.players,v.starts,v.staff,v.dnp):await rpc('hockey_tms_team_save_match_dnp',{...args(),game_id:g.id,expected_version:g.version,expected_roster_version:data.version,selected_players:v.players,selected_starters:v.starts,selected_staff:v.staff,selected_dnp:v.dnp});dirty=false;render();status('試合 '+g.no+'：登録 '+v.players.length+' 名（DNP '+v.dnp.length+' 名）、先発 '+v.starts.length+' 名、スタッフ '+v.staff.length+' 名を登録しました')})}
}
async function run(fn){if(busy)return;busy=true;try{await fn()}catch(err){status('処理できません：'+err.message+'。必要に応じて最新データを取得してください。',true)}finally{busy=false}}
async function load(){if(!scope)return;data=demo?adapter.demoTeamLoad(scope.teamId):await rpc('hockey_tms_team_load',args());dirty=false;render();status('最新データを取得しました')}
$('login-form').onsubmit=async ev=>{ev.preventDefault();await run(async()=>{if(demo)throw Error('デモではログイン不要です');let r=await req('/auth/v1/token?grant_type=password',{email:$('email').value,password:$('password').value},false);token=r.access_token;$('password').value='';catalog=await rpc('hockey_tms_team_catalog');if(!catalog.length){token=null;throw Error('チームへの割当がありません')}$('scope').innerHTML=catalog.map((x,i)=>'<option value="'+i+'">'+esc(x.tournament)+' ／ '+esc(x.team)+'</option>').join('');scope=catalog[0];await load();$('login').hidden=true;$('portal').hidden=false})};
$('scope').onchange=()=>{if(busy||(dirty&&!confirm('未登録の選択を破棄しますか？'))){$('scope').value=catalog.indexOf(scope);return}scope=catalog[+$('scope').value];selectedGame='';run(load)};
$('game').onchange=()=>{if(busy||(dirty&&!confirm('未登録の選択を破棄しますか？'))){$('game').value=selectedGame;return}selectedGame=$('game').value;dirty=false;renderGame()};
$('reload').onclick=()=>{if(!dirty||confirm('未登録の選択を破棄しますか？'))run(load)};
$('logout').onclick=()=>{if(busy||dirty&&!confirm('未登録の選択を破棄しますか？'))return;token=null;catalog=[];scope=null;data=null;dirty=false;selectedGame='';$('players').innerHTML='';$('games').innerHTML='';$('portal').hidden=true;$('login').hidden=false;status('ログアウトしました')};
window.addEventListener('beforeunload',ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}});
window.teamHasUnsaved=()=>dirty||busy;
if(demo){$('login').hidden=true;$('logout').hidden=true;run(async()=>{if(!adapter)throw Error('チーム画面は統合デモから開いてください');scope={teamId:query.get('team')};data=adapter.demoTeamLoad(scope.teamId);$('scope').innerHTML='<option>'+esc(data.tournament+' ／ '+data.team+'（デモ）')+'</option>';$('scope').disabled=true;$('portal').hidden=false;render();status('架空データの試合名簿登録画面です')})}
