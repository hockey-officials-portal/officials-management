/* v3.0: Browser uses only the publishable API key. Real login required.
   No credentials, tokens or assessment data are written to persistent browser storage. */
const CLOUD_URL='https://csnrvuxashsdzlqlwava.supabase.co';
const CLOUD_KEY='sb_publishable_DyVIl2pfVSBr2PNitAlXjQ_AViB9WcP';
let cloudSession=null, cloudProfile=null, cloudBase=new Map(), cloudVersions=new Map(), cloudTimer=null, cloudSaving=null, cloudError='', cloudReady=false, cloudGeneration=0, cloudSwitching=false, cloudRefreshing=false;
const recordKey=(kind,key)=>kind+'|'+key;
const clone=x=>JSON.parse(JSON.stringify(x));
function stable(x){if(Array.isArray(x))return '['+x.map(stable).join(',')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';return JSON.stringify(x)}
function cloudRecords(){
 const rows=[];
 const push=(kind,key,body)=>{if(key){const copy=clone(body);if(kind==='games')delete copy._hasFeedback;rows.push({kind,key,body:copy})}};
 for(const kind of ['teams','officials','tournaments','games'])for(const b of db()[kind])push(kind,b.id,b);
 for(const b of state.matches)if(b.appointmentId)push('matches',b.appointmentId,b);
 for(const kind of ['tournamentGoals','tournamentReports'])for(const b of db()[kind])push(kind,b.tid+'/'+b.official,b);
 for(const b of db().promotions)push('promotions',b.official,b);
 for(const [key,at] of Object.entries(db().acks)){const [official,game]=key.split('/');push('acks',key,{official,game,at})}
 return rows;
}
function cloudDiff(){
 return cloudRecords().filter(r=>stable(r.body)!==cloudBase.get(recordKey(r.kind,r.key))).map(r=>({...r,version:cloudVersions.get(recordKey(r.kind,r.key))||0}));
}
function cloudStatus(s){$('#cloud-status').textContent=s;$('#storage-status').textContent=s}
function errorText(e){
 const msg=String(e.message||e);
 if(msg.includes('DELETE_ACCOUNT_LINKED'))return 'ログインアカウントに紐付く競技役員は削除できません。登録状態を非アクティブにするか、管理者が紐付けを確認してください。';
 if(msg.includes('DELETE_HAS_REFERENCES'))return '関連する大会・試合・役員・評価等のデータが残っているため削除できません。最新データをご確認ください。';
 if(msg.includes('DELETE_GAME_LOCKED'))return '公開済み・アポイント済みの試合は削除できません。仮登録に戻し、役員の割当を解除してください。';
 if(msg.includes('MASTER_NOT_FOUND'))return '対象データが見つかりません。最新データを取得してください。';
 if(msg.includes('COURT_PM_DUPLICATE'))return '同日に同じPMを複数コートに配置できません。';
 if(msg.includes('COURT_PM_IN_USE'))return '配置済みPMは先にアポイントで配置を解除してください。';
 if(msg.includes('INVALID_COURT_PM'))return 'PM、日付、コートの組み合わせを確認してください。';
 if(msg.includes('FORBIDDEN_UM_TEAM'))return '対象大会の参加チームのみ編集できます。';
 if(msg.includes('INVALID_TEAM_ROSTER'))return '参加チームの大会カテゴリ・種別と登録状況を確認してください。';
 if(msg.includes('INVALID_TEAM_GENDER'))return 'チームマスターでチーム区分（男子・女子・少年男子・少年女子・成年男子・成年女子）を選択してください。';
 if(msg.includes('INVALID_TOURNAMENT_KINDS'))return '大会マスターの種別は指定の6種類から選択してください。';
 if(msg.includes('INVALID_TOURNAMENT_CATEGORY'))return '大会マスターで新しい大会カテゴリを選択してください。';
 if(msg.includes('INVALID_TEAM_CATEGORY'))return 'チームマスターで大会カテゴリを1つ以上選択してください。';
 if(msg.includes('INVALID_GAME_CATEGORY'))return '大会マスターでチーム区分と同じ名称の種別を設定し、先に種別を選択してください。';
 if(msg.includes('TEAM_CATEGORY_MISMATCH'))return '大会カテゴリと種別の両方に該当するチームを選択してください。';
 if(msg.includes('INVALID_TEAM'))return 'チーム名とユニフォーム2セットの入力形式を確認してください。';
 if(msg.includes('EVALUATOR_CLIENT_OUTDATED'))return '大会評価の担当UMを登録するため、Ver.3.30に更新して再読み込みしてください。';
 if(msg.includes('INVALID_REPORT_EVALUATORS'))return '大会総合評価の担当UMを確認してください。提出時は1名以上、大会の担当UMから重複なしで選択してください。';
 if(msg.includes('SJG2_CLIENT_OUTDATED'))return 'S-JG2の割当があるため、Ver.3.49へ更新・再読み込みしてください。';
 if(msg.includes('SU2_CLIENT_OUTDATED'))return '新しいSU2の割当があるため、Ver.3.28へ更新・再読み込みしてください。';
 if(msg.includes('SU_VU_MUTUALLY_EXCLUSIVE'))return 'SUとVUは同一試合に配置できません。';
 if(msg.includes('SU_REQUIRES_TWO'))return 'SUを配置する場合は2名必要です。';
 if(msg.includes('INVALID_SLOT_OFFICIAL'))return 'アポイントの競技役員の資格・重複・登録状況を確認してください。';
 if(msg.includes('INVALID_COURT_DIAGRAM'))return 'コート図のデータが不正または上限を超えています。図を編集してから再保存してください。';
 if(msg.includes('INVALID_SLOT'))return 'Ver.3.49のSupabase更新用SQLとアポイントの役割欄を確認してください。';
 if(msg.includes('INVALID_PM'))return 'PMは重複なしの最大4名です。競技役員マスターの登録区分も確認してください。';
 if(msg.includes('UM_SELF_REMOVAL'))return '自分自身の担当UM登録の解除は管理者へ依頼してください。';
 if(msg.includes('ROSTER_IN_USE'))return 'アポイント・目標課題・評価に使用中の役員は参加登録から外せません。';
 if(msg.includes('INVALID_TOURNAMENT_ROSTER'))return '参加役員の資格・登録状態・重複を確認してください。';
 if(msg.includes('INVALID_TD_UNIFORM'))return 'チームのユニフォーム選択内容を確認してください。';
 if(msg.includes('FORBIDDEN_TD_APPOINTMENT'))return '担当TDの大会では、登録済み試合のアポイントとユニフォームのみ編集できます。';
 if(msg.includes('GAME_MASTER_PUBLISHED'))return '公開済み試合は会場・種別以外の基本情報を変更できません。';
 if(msg.includes('TOURNAMENT_GAME_IN_USE'))return '試合に設定済みの会場・種別・日程を確認してください。';
 if(msg.includes('INVALID_CONTACT_EMAIL'))return '連絡用メールアドレスの形式を確認してください。';
 if(msg.includes('DUPLICATE_GAME_NUMBER'))return '試合番号が重複しています。';
 if(isDuplicateJhaError(e))return 'JHA-IDが重複しています。登録できません。最新データを確認してください。';
 if(msg.includes('VERSION_CONFLICT'))return '別の端末でデータが更新されています。再取得してから入力し直してください。';
 if(msg.includes('ACCOUNT_NOT_LINKED'))return 'ログインできましたが、システム権限が未登録です。管理者に確認してください。';
 if(msg.includes('OFFICIAL_INACTIVE'))return '競技役員マスターが未登録または非アクティブです。';
 if(msg.includes('ROLE_LINKED_ACCOUNT'))return 'ログイン権限に紐付く役員区分は解除できません。先にアカウント設定を変更してください。';
 if(msg.includes('ROLE_IN_USE'))return '大会参加登録済み・アポイント済みの役員区分は解除できません。';
 if(msg.includes('FORBIDDEN_MODE'))return 'このモードを利用する権限がありません。競技役員区分を確認してください。';
 if(msg.includes('PGRST202')||msg.includes('hockey_load_mode')||msg.includes('hockey_save_mode')||msg.includes('hockey_delete_master')||msg.includes('hockey_set_court_pms'))return 'Ver.3.49のSupabase更新用SQLを先に実行してください。';
 if(msg.includes('FORBIDDEN')||msg.includes('LOCKED')||msg.includes('INVALID_APPROVAL'))return 'この操作は許可されていません。権限・評価の提出状態を確認してください。';
 return msg.slice(0,250);
}
async function request(path,body,token=cloudSession?.access_token){
 const headers={'apikey':CLOUD_KEY,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(CLOUD_URL+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store'});
 const raw=await res.text();let data;try{data=raw?JSON.parse(raw):null}catch{data=raw}
 if(!res.ok)throw Error(data?.message||data?.msg||data?.error_description||data?.error||('HTTP '+res.status));
 return data;
}
const SESSION_KEY='officials-management.session.v1';
let sessionRefresh=null;
function forgetSession(){cloudSession=null;try{sessionStorage.removeItem(SESSION_KEY)}catch{}}
function acceptSession(data){if(!data?.access_token||!data?.refresh_token)throw Error('ログイン情報を取得できません');cloudSession={access_token:data.access_token,refresh_token:data.refresh_token,expires:Date.now()+(data.expires_in||3600)*1000};try{sessionStorage.setItem(SESSION_KEY,JSON.stringify(cloudSession))}catch{}}
async function validSession(){if(!cloudSession)throw Error('再ログインしてください');if(Date.now()>cloudSession.expires-60000){if(!sessionRefresh)sessionRefresh=(async()=>{try{acceptSession(await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:cloudSession.refresh_token},null))}finally{sessionRefresh=null}})();await sessionRefresh}}
async function restoreSession(){let saved;try{saved=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null')}catch{}if(!saved?.access_token||!saved?.refresh_token||!Number.isFinite(saved.expires))return;cloudSession=saved;$('#login-submit').disabled=true;$('#login-error').textContent='ログイン状態を復元中…';try{await cloudLoad();$('#login-error').textContent=''}catch(e){forgetSession();cloudReady=false;$('#cloud-login').hidden=false;$('#cloud-app').hidden=true;$('#login-error').textContent='ログイン状態を復元できませんでした。再ログインしてください。'}finally{$('#login-submit').disabled=false}}
async function rpc(name,body={}){await validSession();return request('/rest/v1/rpc/'+name,body)}
const modeLabels={admin:'管理者',chief:'審判部長',um:'UM',umpire:'アンパイア',official:'競技役員'};
function clearModeDom(){
 opsClear();
 if(typeof accountListGeneration!=='undefined'){accountRows=[];csvPreview=[];++accountListGeneration;}
 for(const id of ['dashboard','master','official-master','account-admin','technical-page','appointments','match-picker','tournament-review','approval','analytics','promotion','mypage','tournament-goals','my-game-review','history-list','print-report','active-game-banner','match-fields','match-label','ump-tabs','q-tabs','memo-title','memo-count','event-list','court-list','event-time','review-tabs','review-memos','ratings','summary-fields','score-info','api-preview'])$('#'+id).innerHTML='';
 for(const id of ['quarter-note','event-note','remaining-code','search'])$('#'+id).value='';
 $('#score').textContent='—';$('#important').checked=false;
 clearCourtComposer();$('#court-a-label').textContent='チームA';$('#court-b-label').textContent='チームB';q=0;u=0;editing=null;cat=categories[0];kind=kinds[2];
}
function rehydrate(snapshot){
 if(!snapshot||!['admin','chief','um','umpire','official'].includes(snapshot.role)||!Array.isArray(snapshot.rows))throw Error('データ形式が不正です');
 const changedMode=cloudReady&&snapshot.role!==mode;
 const existing=state.active,oldTid=currentTid,oldView=view,wasReady=cloudReady&&!changedMode;
 if(cloudReady)clearModeDom();
 const m=fresh();state={theme:state.theme||'light',matches:[],management:emptyManagement(),active:m.id};
 cloudVersions.clear();
 for(const r of snapshot.rows){
   if(snapshot.role==='umpire'&&!['officials','tournaments','tournamentGoals','tournamentReports'].includes(r.kind))continue;
   if(snapshot.role==='official'&&!['officials','tournaments','teams','games'].includes(r.kind))continue;
   if(snapshot.role==='umpire'&&r.kind==='officials'&&r.key!==snapshot.official)continue;
   if(snapshot.role==='umpire'&&['tournamentGoals','tournamentReports'].includes(r.kind)&&r.body?.official!==snapshot.official)continue;
   const k=recordKey(r.kind,r.key);cloudVersions.set(k,Number(r.version));
   if(r.kind==='matches')state.matches.push(r.body);
   else if(r.kind==='acks')db().acks[r.key]=r.body.at;
   else if(Array.isArray(db()[r.kind]))db()[r.kind].push(r.body);
 }
 migrateMasterData(db());
 for(const match of state.matches)migrate(match);
 if(!state.matches.length)state.matches.push(m);
 state.active=state.matches.some(x=>x.id===existing)?existing:state.matches[0].id;
 mode=snapshot.role;actor=snapshot.official||'';
 const availableModes=Array.isArray(snapshot.availableModes)?[...new Set(snapshot.availableModes.filter(x=>['um','umpire','official','admin','chief'].includes(x)))]:[mode];
 if(!availableModes.includes(mode))availableModes.push(mode);
 cloudProfile={role:mode,official:actor,availableModes};
 currentTid=tour(oldTid)?oldTid:db().tournaments[0]?.id;
 if(!wasReady||currentTid!==oldTid)setWorkDate(currentTid,'');
 selectedGame='';draftUniforms=null;draftSlots=blankSlots();editMasterId='';
 reportPerson=activeUmp()[0]?.id||'';analyticsPerson=reportPerson;promotionPerson=reportPerson;
 cloudBase=new Map(cloudRecords().map(r=>[recordKey(r.kind,r.key),stable(r.body)]));
 cloudReady=true;cloudError='';
 $('#cloud-login').hidden=true;$('#cloud-app').hidden=false;
 $('#login-role').textContent=modeLabels[mode]+'モード'+(directorAccess?'／競技部長権限あり':'')+(actor?' / '+oname(actor):'');
 $('#mode-switch-wrap').hidden=availableModes.length<2;
 $('#mode-select').innerHTML=opt(availableModes.map(id=>({id,name:modeLabels[id]})),mode);
 $('#mode-select').value=mode;
 $('#cloud-seed').hidden=mode!=='admin'||db().tournaments.length>0||db().officials.length>0||db().teams.length>0;
 $('#demo-role').disabled=true;$('#demo-person').disabled=true;
 theme();refreshPortal();um360Badge();
 // Keep previous view on explicit refresh, but never open a locked or non-linked evaluation.
 const target=wasReady&&['live','review'].includes(oldView)&&roleViews[mode].includes('match-picker')&&(state.active!==existing||!window.allowView(oldView))?'match-picker':wasReady&&roleViews[mode].includes(oldView)&&oldView!=='dashboard'&&window.allowView(oldView)?oldView:mode==='umpire'?'mypage':mode==='official'?'technical-page':'dashboard';
 show(target);
 // Hide old demo/local restore actions throughout authenticated mode.
 $('#new-match').hidden=true;$('#import-json').hidden=true;$('#import-json').onclick=null;$('#import-file').onchange=null;$('#management-restore').hidden=true;$('#management-restore').onclick=null;$('#preview-api').hidden=true;$('#api-preview').hidden=true;
 $('#cloud-retry').hidden=true;cloudStatus('クラウド取得済み');
}
async function cloudLoad(requested=cloudProfile?.role||null){
 if(opsBusy)throw Error('追加機能の保存完了を待ってください');
 const snapshot=await rpc('hockey_load_mode',{requested_role:requested});
 if(requested&&snapshot?.role!==requested)throw Error('FORBIDDEN_MODE');
 const flags=await rpc('hockey_ops_flags',{requested_role:snapshot.role});
 directorAccess=flags.director===true;
 for(const [key,views] of Object.entries(roleViews)){if(key==='guest')continue;for(const v of ['technical-evaluation','tournament-report']){if(directorAccess&&!views.includes(v))views.push(v);else if(!directorAccess&&((key==='umpire')||(v==='technical-evaluation'&&['um','chief'].includes(key)))){const i=views.indexOf(v);if(i>=0)views.splice(i,1)}}}
 rehydrate(snapshot);
}
async function switchMode(next){
 const previous=cloudProfile?.role;
 if(opsBusy)return toast('追加機能の保存完了を待ってください');
 if(!cloudReady||cloudSwitching||cloudRefreshing||next===previous||!cloudProfile?.availableModes.includes(next)){
  $('#mode-select').value=previous||'';return false;
 }
 if(!confirm(modeLabels[next]+'モードに切り替えます。入力中で未登録の項目は破棄されます。よろしいですか？')){
  $('#mode-select').value=previous;return false;
 }
 cloudSwitching=true;$('#cloud-app').inert=true;
 try{
  if(!await window.cloudFlush()||cloudPending())throw Error('未保存のデータがあります。保存完了後に切り替えてください。');
  cloudStatus('利用モードを切替中…');
  await cloudLoad(next);
  return true;
 }catch(e){
  $('#mode-select').value=cloudProfile?.role||previous;
  if(!cloudError)cloudStatus('切替失敗：'+errorText(e));
  toast(errorText(e));return false;
 }finally{cloudSwitching=false;$('#cloud-app').inert=false;}
}
$('#mode-select').onchange=e=>switchMode(e.target.value);
// Refresh scoped role details after the roster has been saved (candidate data is read-only).
window.cloudReloadRoster=async(message='大会マスターを保存しました')=>{
 if(!cloudReady||cloudProfile?.role!=='um'||cloudSwitching||cloudRefreshing)return false;
 cloudRefreshing=true;$('#cloud-app').inert=true;
 try{
  if(!await window.cloudFlush()||window.cloudPending())return false;
  await cloudLoad('um');toast(message);return true;
 }catch(e){cloudStatus('保存後の取得失敗：'+errorText(e));toast('最新データを取得してください');return false}
 finally{cloudRefreshing=false;$('#cloud-app').inert=false}
};
function isDuplicateJhaError(e){const msg=String(e?.message||e);return msg.includes('DUPLICATE_JHA_ID')||msg.includes('hockey_unique_official_jha_id')}
window.cloudSaveOfficial=async(body,existing)=>{
 if(!cloudReady||cloudProfile?.role!=='admin'||mode!=='admin'||cloudSwitching||cloudRefreshing)return false;
 cloudRefreshing=true;$('#cloud-app').inert=true;
 try{
  if(!await window.cloudFlush()||window.cloudPending())throw Error('未保存のデータがあります。保存後に再度実行してください。');
  const duplicate=duplicateJhaOfficial(body.jhaId,body.id);
  if(duplicate)throw Error('DUPLICATE_JHA_ID');
  const key=recordKey('officials',body.id),version=cloudVersions.get(key)||0;
  if(existing?version<1:version!==0)throw Error('VERSION_CONFLICT');
  cloudStatus('競技役員マスターを保存中…');
  const result=await rpc('hockey_save_mode',{changes:[{kind:'officials',key:body.id,body,version}],requested_role:'admin'});
  if(!Array.isArray(result)||result.length!==1||result[0].kind!=='officials'||result[0].key!==body.id||Number(result[0].version)!==version+1)throw Error('保存結果を確認できません。最新データを取得してください。');
  const index=db().officials.findIndex(p=>p.id===body.id);
  if(index<0)db().officials.push(body);else db().officials[index]=body;
  cloudVersions.set(key,version+1);cloudBase.set(key,stable(body));
  cloudStatus('クラウド保存済み');return true;
 }catch(e){
  const message=errorText(e);cloudStatus('登録未完了：'+message);
  if(isDuplicateJhaError(e))showJhaWarning(message);
  toast(message);return false;
 }finally{cloudRefreshing=false;$('#cloud-app').inert=false}
};
// Send the selected tournament as request metadata, never a stored team property.
window.cloudSaveUmTeam=async(tid,record,existing)=>{
 if(!cloudReady||cloudProfile?.role!=='um'||cloudSwitching||cloudRefreshing||tid!==currentTid||!tour(tid)||existing&&!canEditUmTeam(tid,record.id))return false;
 cloudRefreshing=true;$('#cloud-app').inert=true;let saved=false;
 try{
  if(!await window.cloudFlush()||window.cloudPending())throw Error('未保存のデータがあります。保存後に再度実行してください。');
  const t=tour(tid),key=recordKey('teams',record.id),version=cloudVersions.get(key)||0;
  if(existing&&(!canEditUmTeam(tid,record.id)||version<1)||!existing&&version!==0)throw Error('FORBIDDEN_UM_TEAM');
  const body={id:record.id,name:record.name,gender:record.gender,categories:record.categories,uniforms:record.uniforms};
  const changes=[{kind:'teams',key:record.id,body,version,tournament_id:tid}];
  if(!existing){
   const tv=cloudVersions.get(recordKey('tournaments',tid));if(!Number.isSafeInteger(tv)||tv<1||!rosterTeamEligible(record,t))throw Error('INVALID_TEAM_ROSTER');
   changes.push({kind:'tournaments',key:tid,version:tv,body:{...t,teamIds:[...new Set([...explicitTeamIds(t),record.id])]}});
  }
  cloudStatus('チームマスターを保存中…');
  const result=await rpc('hockey_save_mode',{changes,requested_role:'um'});
  if(!Array.isArray(result)||result.length!==changes.length||!changes.every(c=>result.some(x=>x.kind===c.kind&&x.key===c.key&&Number.isSafeInteger(Number(x.version)))))throw Error('保存結果を確認できません。最新データを取得してください。');
  saved=true;await cloudLoad('um');toast('チームを登録しました');return true;
 }catch(e){cloudStatus((saved?'保存済み・再取得失敗：':'チームを保存できません：')+errorText(e));toast(saved?'最新データを再取得してください':errorText(e));return saved}
 finally{cloudRefreshing=false;$('#cloud-app').inert=false}
};
window.cloudSaveCourtPMs=async(tid,assignments)=>{
 if(!cloudReady||!(['admin','um'].includes(cloudProfile?.role)||cloudProfile?.role==='official'&&isTdTournament(tour(tid)))||cloudSwitching||cloudRefreshing)return false;
 cloudRefreshing=true;$('#cloud-app').inert=true;
 try{
  if(!await window.cloudFlush()||window.cloudPending())throw Error('未保存のデータがあります。保存後に再度実行してください。');
  const t=tour(tid),key=recordKey('tournaments',tid),version=cloudVersions.get(key);
  if(!t||!Number.isSafeInteger(version)||version<1)throw Error('大会マスターを確認してください。');
  cloudStatus('PM配置を保存中…');
  const result=await rpc('hockey_set_court_pms',{tournament_id:tid,assignments,expected_version:version,requested_role:cloudProfile.role});
  if(result?.key!==tid||!Array.isArray(result.assignments)||!Number.isSafeInteger(Number(result.version)))throw Error('保存結果を確認できません。最新データを取得してください。');
  t.courtPMs=result.assignments;cloudVersions.set(key,Number(result.version));cloudBase.set(key,stable(t));
  renderAppointments();cloudStatus('クラウド保存済み');toast('PM配置を保存しました');return true;
 }catch(e){const msg=errorText(e);cloudStatus('PM配置を保存できません：'+msg);toast(msg);return false}
 finally{cloudRefreshing=false;$('#cloud-app').inert=false}
};
window.cloudDeleteMaster=async(kind,id)=>{
 if(!cloudReady||cloudSwitching||cloudRefreshing||!canDeleteMaster(kind,id,cloudProfile?.role))return false;
 cloudRefreshing=true;$('#cloud-app').inert=true;
 let deleted=false;
 try{
  if(!await window.cloudFlush()||window.cloudPending())throw Error('未保存のデータがあります。保存完了後に削除してください。');
  if(!canDeleteMaster(kind,id,cloudProfile?.role))throw Error('FORBIDDEN_MASTER');
  const reason=masterDeleteReason(kind,id);if(reason)throw Error(reason);
  const k=recordKey(kind,id),version=cloudVersions.get(k);
  if(!Number.isSafeInteger(version)||version<1)throw Error('保存済みデータを確認できません。最新データを取得してください。');
  cloudStatus('削除中…');
  const result=await rpc('hockey_delete_master_mode',{record_kind:kind,record_id:id,expected_version:version,requested_role:cloudProfile.role});
  if(result?.deleted!==true||result.kind!==kind||result.key!==id)throw Error('削除結果を確認できません。最新データを取得してください。');
  deleted=true;
  db()[kind]=db()[kind].filter(r=>r.id!==id);cloudBase.delete(k);cloudVersions.delete(k);
  if(editMasterId===id)editMasterId='';
  if(selectedGame===id){selectedGame='';draftSlots=blankSlots();draftUniforms=null;}
  refreshPortal();renderMaster();
  try{await cloudLoad();cloudStatus('クラウド削除済み')}catch(e){cloudStatus('削除済み・再取得失敗：'+errorText(e));}
  toast('削除しました');return true;
 }catch(e){
  const msg=errorText(e);cloudStatus((deleted?'削除済み・再取得失敗：':'削除できません：')+msg);toast(msg);return deleted;
 }finally{cloudRefreshing=false;$('#cloud-app').inert=false;}
};
window.cloudPending=()=>cloudReady&&cloudDiff().length>0;
window.cloudQueue=()=>{
 if(!cloudReady)return;
 if(!cloudDiff().length){if(!cloudSaving&&!cloudError)cloudStatus('クラウド保存済み');return}
 cloudStatus(cloudError?'未保存・要確認':'未保存・送信待ち');
 clearTimeout(cloudTimer);
 if(!cloudError)cloudTimer=setTimeout(()=>window.cloudFlush(),700);
};
window.cloudFlush=async()=>{
 clearTimeout(cloudTimer);
 if(!cloudReady)return false;
 if(cloudSaving)return cloudSaving;
 if(cloudError){cloudStatus('未保存・要確認');return false}
 if(!cloudDiff().length){cloudStatus('クラウド保存済み');return true}
 const generation=cloudGeneration,saveRole=cloudProfile.role;
 cloudSaving=(async()=>{
  try{
   let diff;
   while((diff=cloudDiff()).length){
    cloudStatus('クラウド保存中…');
    const batch=diff.slice(0,100);
    // TD sends only appointment fields; the server reconstructs the stored game master.
    const wireBatch=saveRole==='official'?batch.map(r=>{
     if(r.kind!=='games'||!canEditAppointment(game(r.key)))throw Error('FORBIDDEN_TD_APPOINTMENT');
     const b=r.body,body={id:b.id,tid:b.tid,uniformSelection:b.uniformSelection,updated:b.updated};
     if(!gameHasFeedback(game(r.key)))Object.assign(body,{slots:b.slots,status:b.status,revision:b.revision});
     return {...r,body};
    }):batch;
    const result=await rpc('hockey_save_mode',{changes:wireBatch,requested_role:saveRole});
    if(generation!==cloudGeneration)return false;
    if(!Array.isArray(result)||result.length!==batch.length)throw Error('保存結果を確認できません');
    for(const r of result){
     const k=recordKey(r.kind,r.key),sent=batch.find(x=>recordKey(x.kind,x.key)===k);
     if(!sent)throw Error('保存結果が不正です');
     cloudVersions.set(k,Number(r.version));cloudBase.set(k,stable(sent.body));
    }
   }
   cloudStatus('クラウド保存済み');$('#cloud-retry').hidden=true;return true;
  }catch(e){cloudError=errorText(e);cloudStatus('未保存：'+cloudError);$('#cloud-retry').hidden=false;toast('保存できません。画面上部を確認してください');return false}
  finally{cloudSaving=null}
 })();
 return cloudSaving;
};
$('#cloud-login-form').onsubmit=async e=>{
 e.preventDefault();$('#login-error').textContent='';$('#login-submit').disabled=true;
 try{acceptSession(await request('/auth/v1/token?grant_type=password',{email:$('#login-email').value.trim(),password:$('#login-password').value},null));$('#login-password').value='';await cloudLoad()}
 catch(e){cloudReady=false;forgetSession();$('#cloud-login').hidden=false;$('#cloud-app').hidden=true;$('#login-error').textContent=errorText(e)}
 finally{$('#login-submit').disabled=false}
};
$('#cloud-retry').onclick=async()=>{if(cloudSaving)await cloudSaving;cloudError='';await window.cloudFlush()};
$('#cloud-refresh').onclick=async()=>{
 if(cloudSwitching||cloudRefreshing)return;
 cloudRefreshing=true;$('#cloud-app').inert=true;
 try{
 const ok=await window.cloudFlush();
 if(!ok&&cloudDiff().length&&!confirm('未保存の変更を破棄して、クラウドの最新データを取得しますか？'))return;
 if(!cloudError&&!confirm('最新データを取得します。画面で編集中の未登録項目は破棄されます。よろしいですか？'))return;
 try{await cloudLoad()}catch(e){cloudStatus('取得失敗：'+errorText(e))}
 }finally{cloudRefreshing=false;$('#cloud-app').inert=false}
};
$('#cloud-logout').onclick=async()=>{
 if(opsBusy)return toast('保存完了を待ってください');
 if(cloudSwitching||cloudRefreshing)return;
 const ok=await window.cloudFlush();
 if(!ok&&cloudDiff().length&&!confirm('未保存の変更を破棄してログアウトしますか？'))return;
 ++cloudGeneration;clearTimeout(cloudTimer);cloudReady=false;
 try{if(cloudSession)await request('/auth/v1/logout',{},cloudSession.access_token)}catch{}
 forgetSession();cloudProfile=null;cloudBase.clear();cloudVersions.clear();location.reload();
};
$('#cloud-seed').onclick=async()=>{
 if(mode!=='admin'||db().officials.length||db().teams.length||db().tournaments.length)return;
 if(!confirm('架空の大会・役員・試合を登録します。よろしいですか？'))return;
 const demo=seedManagement();
 demo.tournamentReports=[];demo.tournamentGoals=[];demo.notifications=[];demo.logs=[];
 for(const t of demo.tournaments){t.participants=demo.officials.filter(p=>hasRole(p,'UMP')).map(p=>p.id);t.ums=demo.officials.filter(p=>hasRole(p,'UM')).map(p=>p.id)}
 state.management=migrateMasterData(demo);
 $('#cloud-seed').hidden=true;
 if(await window.cloudFlush())await cloudLoad();
};
window.addEventListener('beforeunload',e=>{if(cloudReady&&cloudDiff().length){e.preventDefault();e.returnValue=''}});
// Update-tab migration: remove only earlier app service-worker caches, not user data.
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{})}
