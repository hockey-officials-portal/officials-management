/* Same-origin bridge between Officials Management and TMS. No auth token is passed to the iframe. */
(()=>{
const DEMO=location.pathname.endsWith('/demo.html')||document.documentElement.dataset.tmsDemo==='true';
const copy=x=>JSON.parse(JSON.stringify(x));
const stableTms=x=>JSON.stringify(x);
let activeTid='',base=null,rights=null;
const storeKey=t=>'officials-tms-link-v2:'+t;
const limitOf=x=>Number(x?.playerLimit??18);
function demoData(tid){try{const x=JSON.parse(localStorage.getItem(storeKey(tid)));if(x){for(const g of db().games.filter(g=>g.tid===tid)){let b=x.games?.[g.id]?.body;if(b&&!b.sheets){b.sheets={};for(const tm of [g.teamA,g.teamB]){let sh=RosterCore.fromGame(b,tm,x.rosters?.[tm]?.body);if(sh)b.sheets[tm]=sh}}}return x}}catch{}const t=tour(tid),data=typeof TMSDemoFixture!=='undefined'?TMSDemoFixture.make(t,t?participants(t):[],db().games,RosterCore):{playerLimit:18,rosters:{},games:{}};if(DEMO)try{localStorage.setItem(storeKey(tid),JSON.stringify(data))}catch{}return data}
function publishDemo(tid,d){if(!DEMO||!window.LiveProjection)return;const key='hockey-public-demo-v378:'+tid;if(localStorage.getItem('hockey-demo-pub-off:'+tid)==='1'){localStorage.removeItem(key);return}const t=tour(tid);if(t)localStorage.setItem(key,JSON.stringify(LiveProjection.project(makeTournament(t,{...d,manage:true,publicDemo:true}))));}
function persistDemo(tid,d){localStorage.setItem(storeKey(tid),JSON.stringify(d));publishDemo(tid,d)}
function manages(tid){return mode==='admin'||mode==='um'&&!!tour(tid)||mode==='official'&&isTdTournament(tour(tid))}
function demoCanGame(g){return manages(g.tid)||mode==='official'&&g.status==='published'&&['to','tjg','sjg','sjg2'].some(k=>g.slots?.[k]===actor)}
function participants(t){return [...new Set([...(t.teamIds||[]),...db().games.filter(g=>g.tid===t.id).flatMap(g=>[g.teamA,g.teamB])])]}
function demoSnapshot(tid){const t=tour(tid);if(!t||(!manages(tid)&&!db().games.some(g=>g.tid===tid&&demoCanGame(g))))throw Error('担当大会・試合がありません');const d=demoData(tid);return {...d,manage:manages(tid)}}
function makeTournament(t,s){
 const gs=db().games.filter(g=>g.tid===t.id&&g.status==='published'&&(DEMO?(s.publicDemo||demoCanGame(g)):(s.gameIds||[]).includes(g.id)));
 const ids=s.manage?participants(t):[...new Set(gs.flatMap(g=>[g.teamA,g.teamB]))];
 const color=['#2e6b9b','#aa4b47','#357d59','#b2842b','#75589c','#526e80','#b36631','#267c81'];
 const teams=ids.map((id,i)=>{const p=team(id),r=s.rosters[id]?.body||{};return {id,name:p?.name||'チーム未設定',short:(p?.name||'チーム').slice(0,5),group:p?.gender||'全体',color:color[i%color.length],...RosterCore.standard(r)}});
 const os=new Map();
 const roleMap={'TO':'to','JG 1':'sjg','JG 2':'tjg','UMP 1':'ump1','UMP 2':'ump2','RUMP':'ru','SU 1':'su','SU 2':'su2','VU':'vu'};
 const matches=gs.map(g=>{
  const assign={};for(const [role,key] of Object.entries(roleMap)){const id=g.slots?.[key];if(!id)continue;assign[role]=id;let o=official(id);if(o)os.set(id,{id,name:o.name,role:role.replace(/ [12]$/,'')});}
  const stored=s.games[g.id]?.body||{};
  return {status:'wait',home:0,away:0,events:[],lineups:{},sheets:{},shootout:{firstTeam:'',attempts:[]},note:'',published:false,...copy(stored),id:g.id,no:g.number,date:g.date,time:g.time,pitch:g.venue||'',a:g.teamA,b:g.teamB,group:g.category||g.stage||'全体',assign,videoMode:assign.VU?'VU':assign['SU 1']||assign['SU 2']?'SU':'none'};
 });
 return {id:t.id,name:t.name,category:t.category,start:t.start,end:t.end,venue:(t.venues||[]).join('／'),format:'競技役員管理連携',win:3,draw:1,loss:0,playerLimit:limitOf(s),teams,officials:[...os.values()],matches};
}
function rosterBody(t){return RosterCore.standard(t)}
function gameBody(m){const keys=['status','home','away','events','lineups','sheets','shootout','note','published','signatures','resultRecorder'];return Object.fromEntries(keys.filter(k=>m[k]!==undefined).map(k=>[k,copy(m[k])]))}

function demoTeamData(tid,tm){const t=tour(tid);if(!t||!participants(t).includes(tm))throw Error('対象チームではありません');const d=demoData(tid),r=d.rosters[tm];return {tournament:t.name,team:team(tm)?.name||tm,playerLimit:d.playerLimit,roster:RosterCore.standard(r?.body),version:r?.version||0,games:db().games.filter(g=>g.tid===tid&&g.status==='published'&&[g.teamA,g.teamB].includes(tm)).map(g=>{const saved=d.games[g.id],b=saved?.body;return {id:g.id,no:g.number,date:g.date,time:g.time,opponent:team(g.teamA===tm?g.teamB:g.teamA)?.name||'',version:saved?.version||0,lineup:b?.lineups?.[tm]||[],sheet:b?.sheets?.[tm]||null,locked:RosterCore.started(b)}})}}
function validateDemoGame(g,b,old,d){
 for(const tm of [g.teamA,g.teamB]){
  const sh=b.sheets?.[tm],past=old?.sheets?.[tm],line=b.lineups?.[tm];
  if(RosterCore.started(old)&&(JSON.stringify(sh)!==JSON.stringify(past)||JSON.stringify(line)!==JSON.stringify(old?.lineups?.[tm])))throw Error('試合開始後は選手・スタッフを変更できません');
  if(sh&&(!past||JSON.stringify(sh)!==JSON.stringify(past)||JSON.stringify(line)!==JSON.stringify(old?.lineups?.[tm]))){
   const built=RosterCore.build(d.rosters[tm]?.body,sh.players.map(p=>p.id),line,sh.staff.map(p=>p.id),d.playerLimit,sh.players.filter(p=>p.dnp===true).map(p=>p.id));
   if(JSON.stringify(built)!==JSON.stringify(sh))throw Error('大会名簿の最新版から選択してください')
  }
  if(RosterCore.started(b)&&!sh)throw Error('両チームの試合名簿・先発を登録してください')
 }
 for(const ev of b.events||[])if(!b.sheets?.[ev.team]?.players.some(p=>p.id===ev.player&&p.dnp!==true))throw Error('試合出場選手ではありません');
 for(const x of b.shootout?.attempts||[]){let other=x.team===g.teamA?g.teamB:g.teamA;if(!b.sheets?.[x.team]?.players.some(p=>p.id===x.attacker&&p.dnp!==true)||!b.sheets?.[other]?.players.some(p=>p.id===x.defender&&p.dnp!==true))throw Error('SOの出場選手を確認してください')}
}

window.TMSBridge={
 async load(){if(!activeTid||!tour(activeTid))throw Error('大会を選択してください');if(!DEMO){if(!await window.cloudFlush()||window.cloudPending())throw Error('競技役員管理の未保存データがあります');await cloudLoad(mode);if(!tour(activeTid))throw Error('大会が変更されました')}
 const s=DEMO?demoSnapshot(activeTid):await rpc('hockey_tms_snapshot',{tournament_id:activeTid,requested_role:mode});
 if(DEMO)publishDemo(activeTid,s);const t=makeTournament(tour(activeTid),s);rights={manage:s.manage,importRoster:mode==='admin',demo:DEMO};base={snapshot:copy(s),tournament:copy(t)};return {tournament:t,rights,demo:DEMO};},
 async save(t){if(!base||t.id!==activeTid||!Number.isInteger(t.playerLimit))throw Error('大会情報が変更されました');const old=base.tournament,s=base.snapshot;
 const rosters=t.teams.filter(x=>stableTms(rosterBody(x))!==stableTms(rosterBody(old.teams.find(y=>y.id===x.id)||{}))).map(x=>({id:x.id,version:s.rosters[x.id]?.version||0,body:rosterBody(x)}));
 const games=t.matches.filter(x=>stableTms(gameBody(x))!==stableTms(gameBody(old.matches.find(y=>y.id===x.id)||{}))).map(x=>({id:x.id,version:s.games[x.id]?.version||0,body:gameBody(x),revision:db().games.find(g=>g.id===x.id)?.revision??null}));
 if(rosters.length)throw Error('大会名簿の変更は管理者の名簿編集・取込画面から行ってください');
 if(!games.length)return;
 let next;
 if(DEMO){next=demoData(activeTid);if(next.playerLimit!==s.playerLimit)throw Error('人数上限が変更されました。再取得してください');
 for(const g of games){if(!demoCanGame(db().games.find(x=>x.id===g.id)))throw Error('担当試合ではありません');if((next.games[g.id]?.version||0)!==g.version)throw Error('別の画面で更新されました');validateDemoGame(db().games.find(x=>x.id===g.id),g.body,next.games[g.id]?.body,next);next.games[g.id]={version:g.version+1,body:g.body}}
 persistDemo(activeTid,next);next.manage=rights.manage;
 }else next=await rpc('hockey_tms_save',{tournament_id:activeTid,requested_role:mode,expected_limit:s.playerLimit,roster_changes:[],game_changes:games});
 base={tournament:copy(t),snapshot:copy(next)};
 },
 async importRosters(items,source='JHA'){
  if(mode!=='admin'||!base||!activeTid||!Array.isArray(items)||!items.length)throw Error('管理者権限または大会を確認してください');
  const s=base.snapshot,validIds=new Set(participants(tour(activeTid)));
  if(items.length>200||new Set(items.map(x=>x.id)).size!==items.length)throw Error('取込対象チームが重複しています。または200チーム以下に分割してください');
  const changes=items.map(x=>{if(!validIds.has(x.id)||!Array.isArray(x.players))throw Error('参加チームを確認してください');let old=s.rosters[x.id]?.body||{};return {id:x.id,version:s.rosters[x.id]?.version||0,body:RosterCore.validate({...old,...x,staff:x.staff??old.staff??[]})}});
  if(DEMO){const d=demoData(activeTid);if(d.playerLimit!==s.playerLimit)throw Error('上限が変更されました。再取得してください');for(const r of changes){if((d.rosters[r.id]?.version||0)!==r.version)throw Error('名簿が更新されています。再取得してください');for(const g of db().games.filter(g=>g.tid===activeTid&&[g.teamA,g.teamB].includes(r.id))){let saved=d.games[g.id];if(saved&&RosterCore.invalidate(saved.body,r.id))saved.version++}d.rosters[r.id]={version:r.version+1,body:{...r.body,source,importedAt:new Date().toISOString()}}}persistDemo(activeTid,d)}
  else await rpc('hockey_tms_save_rosters',{tournament_id:activeTid,expected_limit:s.playerLimit,roster_changes:changes,source_type:source});
 },
 demoTeamLoad(tid){if(!DEMO||mode!=='admin'||!activeTid||!participants(tour(activeTid)).includes(tid))throw Error('デモチームがありません');return demoTeamData(activeTid,tid)},
 demoTeamSave(tid,gid,version,rosterVersion,ids,selected,staffIds,dnp=[]){if(!DEMO||mode!=='admin'||!activeTid)throw Error('デモ専用です');const d=demoData(activeTid),info=demoTeamData(activeTid,tid),g=info.games.find(x=>x.id===gid);if(!g||g.locked||g.version!==version||info.version!==rosterVersion)throw Error('試合・名簿が更新済み、または記録開始済みです');const sh=RosterCore.build(info.roster,ids,selected,staffIds,d.playerLimit,dnp);const old=d.games[gid]?.body||{status:'wait',home:0,away:0,events:[],lineups:{},sheets:{},shootout:{firstTeam:'',attempts:[]},note:'',published:false};const body={...old,lineups:{...old.lineups,[tid]:selected},sheets:{...old.sheets,[tid]:sh}};delete body.signatures;d.games[gid]={version:g.version+1,body};persistDemo(activeTid,d);return demoTeamData(activeTid,tid)}

};
let dialog=null;
function open(){if(!currentTid||!tour(currentTid))return toast('対象大会を選択してください');if(!['admin','um','official'].includes(mode))return toast('利用権限がありません');activeTid=currentTid;
 if(!dialog){dialog=document.createElement('dialog');dialog.id='tms-dialog';dialog.style.cssText='padding:0;border:0;border-radius:10px;width:min(1500px,98vw);height:96vh;max-width:98vw;max-height:96vh;overflow:hidden';dialog.innerHTML='<div style="display:flex;align-items:center;gap:12px;padding:8px 12px;background:#193955;color:white"><strong>大会運営・試合記録（TMS）</strong><span style="flex:1"></span><button id="tms-close" type="button">競技役員管理へ戻る</button></div><iframe title="TMS連携画面" style="border:0;width:100%;height:calc(100% - 52px);background:white"></iframe>';document.body.append(dialog);document.getElementById('tms-close').onclick=close;dialog.addEventListener('cancel',ev=>{ev.preventDefault();close()});}
 dialog.querySelector('iframe').src='tms/index.html?linked=1&v=379';dialog.showModal();
}
function close(){if(dialog.querySelector('iframe').contentWindow?.tmsHasUnsaved?.()&&!confirm('未保存の記録があります。保存せずに閉じますか？'))return;dialog.close();dialog.querySelector('iframe').src='about:blank';base=null;activeTid=''}
const nav=document.querySelector('[data-view="appointments"]');if(nav){const b=document.createElement('button');b.type='button';b.id='open-tms-link';b.textContent='大会運営・試合記録（TMS）';b.onclick=open;nav.after(b);const a=document.createElement('button');a.type='button';a.textContent='一般公開・ライブスコア';a.onclick=()=>window.open('live/index.html'+(DEMO?'?demo=1':''),'_blank','noopener');b.after(a);}
const oldRefresh=refreshPortal;refreshPortal=function(){oldRefresh();if(DEMO&&mode==='admin'&&window.LiveProjection){try{for(const t of db().tournaments)publishDemo(t.id,demoData(t.id))}catch(err){console.warn('デモ速報準備',err.message)}}const b=document.getElementById('open-tms-link');if(b)b.hidden=!['admin','um','official'].includes(mode)||!currentTid};
window.tmsMasterFields=record=>record.id?'<fieldset class="master-fieldset"><legend>TMS：試合出場選手人数の上限</legend><p class="muted">1試合・1チーム当たりの出場選手数。JHA大会名簿の取込人数とは別です。公式試合記録の選手行数にも反映します（初期値18名）。</p><div class="row wrap"><label>上限人数（1～40名）<input type="number" min="1" max="40" step="1" id="tms-cap" disabled></label><button type="button" id="tms-cap-save" disabled>人数上限を保存</button><span id="tms-cap-status" aria-live="polite">取得中…</span></div>'+(mode==='admin'?'<div id="tms-member-tool"><p class="muted">チーム専用アカウント：Supabase認証で作成済みのメールアドレスを参加チームに割り当てます。</p><div class="row wrap"><label>チーム<select id="tms-member-team">'+participants(record).map(id=>'<option value="'+esc(id)+'">'+esc(team(id)?.name||id)+'</option>').join('')+'</select></label><label>メール<input type="email" id="tms-member-email"></label><button type="button" id="tms-member-add">割当</button><button type="button" id="tms-member-remove">解除</button></div><p id="tms-member-status" aria-live="polite"></p>'+(DEMO?'架空データのデモです（認証アカウントの割当は行いません）。':'<a href="tms/team.html" target="_blank" rel="noopener">チーム専用試合名簿登録ページ</a>')+'</div>':'')+'</fieldset>':'<p class="muted">大会の登録後にTMSの試合出場上限（初期値18名）を設定できます。</p>';
window.tmsBindMaster=async record=>{if(!record.id)return;let input=document.getElementById('tms-cap'),status=document.getElementById('tms-cap-status'),button=document.getElementById('tms-cap-save');if(!input)return;
 try{let s=DEMO?demoSnapshot(record.id):await rpc('hockey_tms_snapshot',{tournament_id:record.id,requested_role:mode});if(!input.isConnected)return;input.value=s.playerLimit;input.disabled=button.disabled=!s.manage;status.textContent='現在 '+s.playerLimit+' 名／チーム';
 button.onclick=async()=>{let n=Number(input.value);if(!Number.isInteger(n)||n<1||n>40){status.textContent='1～40の整数を入力してください';return}button.disabled=true;try{if(DEMO){const d=demoData(record.id);if(Object.values(d.games).some(x=>Object.values(x.body.sheets||{}).some(sh=>sh.players.length>n)))throw Error('登録済み試合出場選手数より少ない上限に変更できません');if(d.playerLimit!==n){d.playerLimit=n;for(const g of Object.values(d.games)){delete g.body.signatures;g.version++}persistDemo(record.id,d)}}else await rpc('hockey_tms_set_limit',{tournament_id:record.id,requested_role:mode,new_limit:n});status.textContent='保存済み：'+n+' 名／チーム';}catch(err){status.textContent='保存失敗：'+err.message}finally{button.disabled=false}};
 const add=document.getElementById('tms-member-add'),remove=document.getElementById('tms-member-remove');if(add)for(const [b,grant] of [[add,true],[remove,false]])b.onclick=async()=>{const st=document.getElementById('tms-member-status'),email=document.getElementById('tms-member-email').value.trim(),tid=document.getElementById('tms-member-team').value;if(DEMO){st.textContent='デモのため実際のアカウントは変更しません';return}if(!email||!tid)return st.textContent='チーム・メールを入力してください';try{await rpc('hockey_tms_team_member',{tournament_id:record.id,team_id:tid,email_address:email,grant_access:grant});st.textContent=grant?'割当済み':'解除済み'}catch(err){st.textContent=err.message}};
 }catch(err){status.textContent='取得できません：'+err.message}};

const originalMasterFields=window.tmsMasterFields,originalBindMaster=window.tmsBindMaster;
window.tmsMasterFields=record=>originalMasterFields(record)+(record.id&&mode==='admin'?'<fieldset class="master-fieldset"><legend>一般公開・ライブ速報</legend><p class="muted">大会公開を有効にすると、公開済み試合の日程・得点・カード・SO・背番号を匿名公開します。選手氏名・登録ID・署名・内部評価は公開しません。</p><div class="row wrap"><label><input id="live-publish" type="checkbox" disabled> 一般公開する</label><button id="live-publish-save" type="button" disabled>公開設定を保存</button><span id="live-publish-status" role="status">取得中…</span></div><a href="live/index.html'+(DEMO?'?demo=1':'')+'" target="_blank" rel="noopener">公開ページを開く</a></fieldset>':'');
window.tmsBindMaster=async record=>{
 await originalBindMaster(record);const box=document.getElementById('live-publish'),button=document.getElementById('live-publish-save'),status=document.getElementById('live-publish-status');if(!box||!button||!record.id||mode!=='admin')return;
 try{box.checked=DEMO?localStorage.getItem('hockey-demo-pub-off:'+record.id)!=='1':await rpc('hockey_tms_live_setting',{tournament_id:record.id});box.disabled=button.disabled=false;status.textContent=box.checked?'公開中':'非公開';button.onclick=async()=>{button.disabled=true;try{if(DEMO){localStorage.setItem('hockey-demo-pub-off:'+record.id,box.checked?'0':'1');publishDemo(record.id,demoData(record.id))}else await rpc('hockey_tms_live_setting',{tournament_id:record.id,enabled:box.checked});status.textContent=box.checked?'公開中':'非公開'}catch(err){status.textContent='設定失敗：'+err.message}finally{button.disabled=false}}}catch(err){status.textContent='取得失敗：'+err.message}
};
})();
