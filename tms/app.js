'use strict';
const $=s=>document.querySelector(s);
const e=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const STORE='hockey-tm-lab-v1';
const LINKED=new URLSearchParams(location.search).get('linked')==='1'&&window.parent!==window;
let linkedRights={manage:true},linkedDirty=false,linkedSaving=false,linkedLoading=false,autoSaveTimer=null;
const rosterLimit=()=>Number(tour()?.playerLimit??18);
const canRoster=()=>!LINKED;
function rosterLocked(tid){return LINKED&&tour().matches.some(m=>[m.a,m.b].includes(tid)&&(m.status!=='wait'||m.events.length||Array.isArray(m.lineups?.[tid])||soAttempts(m).length))}
const COLORS=['#2e6b9b','#aa4b47','#357d59','#b2842b','#75589c','#526e80','#b36631','#267c81'];
const BASE_ROLE=['TO','JG 1','JG 2','UMP 1','UMP 2','RUMP'];
const ROLE=[...BASE_ROLE,'SU 1','SU 2','VU'];
const MASTER_ROLE=['TO','JG','UMP','RUMP','SU','VU'];
const activeRoles=m=>[...BASE_ROLE,...(m.videoMode==='SU'?['SU 1','SU 2']:m.videoMode==='VU'?['VU']:[])];
const roleLabel=r=>({'JG 1':'JG 1（スコアリング）','JG 2':'JG 2（タイミング）','RUMP':'RUMP（リザーブ）'}[r]||r);
const activeOfficial=o=>o&&o.role!=='TD'&&o.role!=='UM';
const assignmentComplete=m=>activeRoles(m).every(r=>m.assign?.[r]);

const STAT={done:['終了','done'],live:['試合中','live'],wait:['予定','wait']};
const EVENT_TYPE={'FG':'フィールドゴール (FG)','PC':'ペナルティコーナー (PC)','PS':'ペナルティストローク (PS)','GC':'グリーンカード','YC':'イエローカード','RC':'レッドカード','SUB':'初出場'};
const isGoal=t=>['FG','PC','PS'].includes(t);
const isCard=t=>['GC','YC','RC'].includes(t);
function sample(){
 const teams=[['t1','北陸ホッケークラブ','HOK'],['t2','信州フィールド','SHI'],['t3','関西ホッケー選抜','KAN'],['t4','東海ホッケークラブ','TOK'],['t5','関東フィールド','KTO'],['t6','西日本ホッケー選抜','NIS']].map((a,i)=>({id:a[0],name:a[1],short:a[2],group:i<3?'A':'B',manager:'監督 '+a[2]+'（架空）',color:COLORS[i],players:Array.from({length:16},(_,j)=>({id:'p'+i+'_'+j,number:j+1,name:'選手 '+String(j+1).padStart(2,'0'),position:j===0?'GK':j<6?'DF':j<11?'MF':'FW',captain:j===1}))}));
 const officials=[['o1','役員 田中（架空）','RUMP'],['o2','役員 佐藤','TO'],['o3','役員 鈴木','JG'],['o4','役員 高橋','RUMP'],['o5','役員 山本','UMP'],['o6','役員 伊藤','UMP'],['o7','役員 渡辺','UMP'],['o8','役員 小林','UMP'],['o9','役員 加藤','TO'],['o10','役員 吉田','JG'],['o11','役員 山田','SU'],['o12','役員 松本','SU'],['o13','役員 井上','VU']].map(([id,name,role])=>({id,name,role}));
 const make=(id,day,time,a,b,group,status,h=0,away=0,pitch='Aコート')=>({id:'m'+id,no:id,date:'2027-06-'+day,time,pitch,a,b,group,status,home:h,away,events:[],assign:{},videoMode:'none',lineups:{},note:'',published:status==='done'});
 const matches=[make(1,'12','09:00','t1','t2','A','done',3,1),make(2,'12','10:45','t4','t5','B','done',2,2),make(3,'12','12:30','t2','t3','A','done',1,2),make(4,'12','14:15','t5','t6','B','live',1,0),make(5,'12','16:00','t1','t3','A','wait'),make(6,'13','09:00','t4','t6','B','wait')];
 matches[0].events=[{id:'ev1',minute:8,team:'t1',player:'p0_6',type:'FG'},{id:'ev2',minute:16,team:'t2',player:'p1_7',type:'PC'},{id:'ev3',minute:28,team:'t1',player:'p0_11',type:'PC'},{id:'ev4',minute:40,team:'t2',player:'p1_3',type:'YC'},{id:'ev5',minute:52,team:'t1',player:'p0_9',type:'FG'}];
 matches[1].events=[{id:'ev7',minute:5,team:'t4',player:'p3_7',type:'FG'},{id:'ev8',minute:19,team:'t5',player:'p4_6',type:'PC'},{id:'ev9',minute:31,team:'t4',player:'p3_11',type:'PC'},{id:'ev10',minute:56,team:'t5',player:'p4_12',type:'FG'}];
 matches[2].events=[{id:'ev11',minute:12,team:'t2',player:'p1_10',type:'FG'},{id:'ev12',minute:26,team:'t3',player:'p2_8',type:'PC'},{id:'ev13',minute:53,team:'t3',player:'p2_12',type:'FG'}];
 matches[3].events=[{id:'ev6',minute:11,team:'t5',player:'p4_7',type:'FG'}];
 matches.slice(0,4).forEach((m,i)=>{
 m.videoMode=i===0?'SU':i===3?'VU':'none';m.assign={'TO':i%2?'o9':'o2','JG 1':i%2?'o10':'o3','JG 2':i%2?'o3':'o10','UMP 1':i%2?'o7':'o5','UMP 2':i%2?'o8':'o6','RUMP':i%2?'o4':'o1',...(m.videoMode==='SU'?{'SU 1':'o11','SU 2':'o12'}:m.videoMode==='VU'?{'VU':'o13'}:{})};
 [m.a,m.b].forEach(tid=>{m.lineups[tid]=teams.find(t=>t.id===tid).players.slice(0,11).map(p=>p.id)});
 });
 matches[4].assign={'TO':'o2','JG 1':'o3','UMP 1':'o5'};
 matches[1].shootout={firstTeam:'t4',attempts:Array.from({length:10},(_,i)=>{const a=i%2===0,r=Math.floor(i/2),tid=a?'t4':'t5',goals=a?[true,false,true,true,false]:[true,false,false,true,false];return {id:'demo_so_'+i,team:tid,attacker:'p'+(a?3:4)+'_'+(r+1),defender:'p'+(a?4:3)+'_0',result:goals[r]?'goal':'miss',note:'',recorderId:'o10',recorderName:'役員 吉田',recorderRole:'JG 1'}})};
 matches[3].events.push({id:'ev14',minute:13,quarter:1,qmin:13,second:20,team:'t5',player:'p4_13',type:'SUB'},{id:'ev15',minute:14,quarter:1,qmin:14,second:10,team:'t6',player:'p5_4',type:'GC'});
 matches.slice(0,4).forEach(m=>{const existing=new Set(m.events.filter(ev=>ev.type==='SUB').map(ev=>ev.player));for(const ev of [...m.events])if(ev.player&&!m.lineups[ev.team]?.includes(ev.player)&&!existing.has(ev.player)){m.events.push({id:'entry_'+ev.id,type:'SUB',team:ev.team,player:ev.player,minute:Math.max(1,ev.minute-1)});existing.add(ev.player)}});
 matches.forEach(m=>m.events.forEach(ev=>{let id=m.assign['JG 1'],o=officials.find(x=>x.id===id);if(o){ev.recorderId=id;ev.recorderName=o.name;ev.recorderRole='JG 1'}}));
 return {active:'demo',tournaments:[{id:'demo',name:'2027 ホッケー・チャレンジカップ',category:'一般・男女混合（デモ）',start:'2027-06-12',end:'2027-06-13',venue:'北陸ホッケーフィールド（架空）',format:'予選リーグ',win:3,draw:1,loss:0,teams,officials,matches}]};
}
let db;try{db=JSON.parse(localStorage.getItem(STORE))||sample();if(!Array.isArray(db.tournaments)||!db.tournaments.length)db=sample()}catch{db=sample()}
function normalizeTournamentData(data){
 // Preserve user-entered manager names; supply fictional names for original demo teams only.
 for(const t of data.tournaments||[])if(t.id==='demo')for(const tm of t.teams||[])if(/^t[1-6]$/.test(tm.id)&&tm.manager===undefined)tm.manager='監督 '+tm.short+'（架空）';
 for(const t of data.tournaments||[])for(const m of t.matches||[]){
  m.lineups=m.lineups||{};m.assign=m.assign||{};m.shootout=m.shootout||{firstTeam:'',attempts:[]};if(!Array.isArray(m.shootout.attempts))m.shootout.attempts=[];
  if(m.assign.JG||m.assign.TD||m.assign.UM||m.assign['SU / VU']){
   m.legacyAssign={...(m.legacyAssign||{}),...m.assign};
   if(m.assign.JG&&!m.assign['JG 1'])m.assign['JG 1']=m.assign.JG;
   if(m.assign['SU / VU'])m.legacyVideo=m.assign['SU / VU'];
   for(const k of ['JG','TD','UM','SU / VU'])delete m.assign[k];
  }
  m.videoMode=m.videoMode||'none';
 }
 return data;
}
normalizeTournamentData(db);
let page='dashboard',publicMode=false,matchFilter='all',matchDay='all',matchSearch='',standGroup='all',officialSearch='',teamSearch='',matchTab='record',currentMatch=null,toastTimer,eventEditId=null,eventFilter='all';
const tour=()=>db.tournaments.find(x=>x.id===db.active)||db.tournaments[0];const team=id=>tour().teams.find(x=>x.id===id)||{id:'',name:'未定',short:'—',color:'#abb8b1',players:[],group:''};const official=id=>tour().officials.find(x=>x.id===id);const match=id=>tour().matches.find(x=>x.id===id);
function save(){try{pruneStaleSignatures();if(LINKED){linkedDirty=true;linkedStatus();clearTimeout(autoSaveTimer);autoSaveTimer=setTimeout(()=>linkedCommit(true),220);return true}localStorage.setItem(STORE,JSON.stringify(db));return true}catch{toast('保存できませんでした。ブラウザの保存容量を確認してください');return false}}
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
function dateFull(s){if(!s)return '未定';let d=new Date(s+'T12:00:00');return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日'}
function dateShort(s){if(!s)return '未定';let d=new Date(s+'T12:00:00');return (d.getMonth()+1)+'/'+d.getDate()+'（'+'日月火水木金土'[d.getDay()]+'）'}
function range(t){return dateFull(t.start)+(t.end&&t.start!==t.end?' – '+dateFull(t.end):'')}
function sortedMatches(){return [...tour().matches].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)||a.no-b.no)}
function visibleMatches(){return sortedMatches().filter(m=>!publicMode||m.status==='wait'||m.published)}
function logo(id){const t=team(id);return '<span class="team-dot" style="background:'+e(t.color)+'">'+e(t.short.slice(0,2))+'</span>'}
function tn(id){return '<div class="table-team">'+logo(id)+'<span>'+e(team(id).name)+'</span></div>'}
function status(m){const [label,cl]=STAT[m.status]||STAT.wait;return '<span class="status '+cl+'">'+label+'</span>'}
function options(items,value,empty='選択してください'){return (empty===null?'':'<option value="">'+e(empty)+'</option>')+items.map(x=>'<option value="'+e(x.id)+'" '+(x.id===value?'selected':'')+'>'+e(x.name)+'</option>').join('')}
const NAV=[['dashboard','▦','ダッシュボード'],['matches','▤','試合日程・結果'],['standings','▥','順位・成績'],['teams','♙','チーム・選手'],['officials','◎','競技役員'],['appointments','✓','アポイント']];
const ADMIN=[['tournaments','◇','大会設定'],['exports','⇩','データ出力']];
const names=Object.fromEntries([...NAV,...ADMIN].map(([k,_,n])=>[k,n]));
function navHtml(items){return items.map(([k,i,n])=>'<button class="nav-item '+(page===k?'active':'')+'" onclick="go(\''+k+'\')"><span class="nav-icon">'+i+'</span>'+n+'</button>').join('')}
function toggleSidebar(){$('#sidebar').classList.toggle('open')}
function go(p){page=p;$('#sidebar').classList.remove('open');render();window.scrollTo({top:0,behavior:'smooth'})}
function togglePublic(){publicMode=!publicMode;page='matches';matchFilter='all';matchDay='all';matchSearch='';render()}
function heading(title,sub='',actions=''){return '<div class="page-heading"><div class="heading-group"><h1>'+e(title)+'</h1>'+(sub?'<p>'+e(sub)+'</p>':'')+'</div><div class="actions">'+actions+'</div></div>'}
function panel(title,body,action='',sub=''){return '<div class="panel"><div class="panel-head"><div><h2>'+e(title)+'</h2>'+(sub?'<p>'+e(sub)+'</p>':'')+'</div>'+action+'</div>'+body+'</div>'}
function empty(title='データがありません',detail=''){return '<div class="empty"><b>'+e(title)+'</b>'+e(detail)+'</div>'}
function btn(label,action,style='primary'){if(LINKED&&(/^(editMatch|editOfficial|editTournament|selectTournament|resetDemo|downloadBackup)\(/.test(action)||action==='editTeam()'||(!canRoster()&&/^(editTeam|editPlayer)\(/.test(action))))return '';return '<button class="'+style+'" onclick="'+action+'">'+label+'</button>'}
function link(label,action){return '<button class="link-btn" onclick="'+action+'">'+label+'</button>'}
function table(headers,rows,cl=''){return '<div class="table-wrap"><table class="'+cl+'"><thead><tr>'+headers.map(x=>'<th>'+e(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function render(){
 const t=tour();document.body.classList.toggle('public-view',publicMode);$('#crumb').textContent=publicMode?'公開用成績ページ':names[page];$('#nav').innerHTML=navHtml(NAV);$('#admin-nav').innerHTML=navHtml(LINKED?ADMIN.filter(x=>x[0]==='exports'):ADMIN);
 $('#view-toggle').textContent=publicMode?'☰ 管理画面に戻る':'◎ 公開画面プレビュー';
 $('#tournamentTitle').textContent=t.name;$('.demo-tag').textContent=LINKED?'競技役員管理と連携':t.id==='demo'?'サンプル大会':'ローカル大会';$('#tournamentMeta').textContent=range(t)+'　｜　'+t.venue+'　｜　'+t.category+'　｜　試合出場上限 '+rosterLimit()+' 名／チーム';
 const funcs={dashboard:dashboard,matches:matchesPage,standings:standingsPage,teams:teamsPage,officials:officialsPage,appointments:appointmentsPage,tournaments:tournamentsPage,exports:exportsPage};
 const pubnav=publicMode?'<div class="notice">公開画面のプレビューです。試合記録は確定・公開済みの試合のみ表示します。</div><div class="public-nav">'+[['matches','日程・結果'],['standings','順位・成績'],['teams','チーム・選手']].map(([k,n])=>btn(n,"go('"+k+"')",page===k?'primary':'secondary')).join('')+'</div>':'';
 $('#page').innerHTML=pubnav+funcs[page]();
}
function stats(){
 const ms=visibleMatches(),done=ms.filter(m=>m.status==='done'),live=ms.filter(m=>m.status==='live'),total=ms.length,assign=ms.filter(m=>assignmentComplete(m)).length;
 return {ms,done,live,total,assign,goals:done.reduce((s,m)=>s+m.home+m.away,0)}
}
function metric(label,icon,value,foot,progress){return '<div class="metric"><div class="metric-top"><span>'+label+'</span><span class="metric-icon">'+icon+'</span></div><div class="metric-number">'+value+'</div>'+(progress!==undefined?'<div class="progress"><span style="width:'+progress+'%"></span></div>':'')+'<div class="metric-foot">'+foot+'</div></div>'}
function matchLine(m){const playing=m.status!=='wait';return '<div class="match-line" role="button" tabindex="0" onclick="openMatch(\''+m.id+'\')" onkeydown="if(event.key===\'Enter\')openMatch(\''+m.id+'\')"><div class="match-date">'+e(m.time)+'<small>'+e(m.pitch)+'</small><small>試合 '+m.no+'</small></div><div class="match-teams"><div class="team-line">'+logo(m.a)+'<span class="team-name">'+e(team(m.a).name)+'</span></div><div class="team-line">'+logo(m.b)+'<span class="team-name">'+e(team(m.b).name)+'</span></div></div><div class="match-score"><span>'+(playing?m.home:'–')+'</span><span>'+(playing?m.away:'–')+'</span>'+soScoreBadge(m)+'</div><div class="match-state">'+status(m)+'</div></div>'}
function standings(group){
 const t=tour();const ms=visibleMatches().filter(x=>x.status==='done'&&x.published&&x.group===group);
 const rows=t.teams.filter(x=>x.group===group).map(t=>({team:t.id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}));
 for(const m of ms){const a=rows.find(x=>x.team===m.a),b=rows.find(x=>x.team===m.b);if(!a||!b)continue;a.p++;b.p++;a.gf+=m.home;a.ga+=m.away;b.gf+=m.away;b.ga+=m.home;if(m.home>m.away){a.w++;b.l++;a.pts+=t.win;b.pts+=t.loss}else if(m.home<m.away){a.l++;b.w++;a.pts+=t.loss;b.pts+=t.win}else{a.d++;b.d++;a.pts+=t.draw;b.pts+=t.draw}}
 return rows.sort((a,b)=>b.pts-a.pts||b.w-a.w||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||team(a.team).name.localeCompare(team(b.team).name,'ja'));
}
const groups=()=>[...new Set(tour().teams.map(t=>t.group))].sort();
function rankTable(g,mini=false){let rs=standings(g);if(!rs.length)return empty('チーム未登録');return table(mini?['位','チーム','試','差','点']:['順位','チーム','試合','勝','分','負','得点','失点','得失差','勝点'],rs.map((r,i)=>{let base=['<span class="rank '+(i===0?'rank-top':'')+'">'+(i+1)+'</span>',tn(r.team),r.p];let diff=r.gf-r.ga;return [...base,...(mini?[]:[r.w,r.d,r.l,r.gf,r.ga]),(diff>0?'+':'')+diff,'<span class="pts">'+r.pts+'</span>']}),mini?'standings-mini':'')}
function dashboard(){
 const {ms,done,live,total,assign,goals}=stats();const t=tour(),d=ms.find(m=>m.status==='live')?.date||ms.find(m=>m.status==='wait')?.date||ms[0]?.date;const day=ms.filter(m=>m.date===d);
 const incomplete=ms.filter(m=>!assignmentComplete(m)).slice(0,3);
 return heading('ダッシュボード','大会の進行状況と直近の試合を管理します。',btn('＋ 試合を登録',"editMatch()"))+
 '<div class="metrics">'+metric('試合進捗','▤',done.length+'<small>/ '+total+'</small>','終了 '+done.length+' 試合 · 試合中 '+live.length+' 試合',total?100*done.length/total:0)+metric('参加チーム','♙',t.teams.length+'<small> チーム</small>',t.teams.reduce((a,b)=>a+b.players.length,0)+' 名の登録選手')+metric('競技役員','◎',t.officials.filter(activeOfficial).length+'<small> 名</small>','全役割確定 '+assign+' / '+total+' 試合')+metric('総得点','◉',goals+'<small> ゴール</small>','終了試合の合計')+'</div>'+
 '<div class="dashboard-grid"><div>'+panel('直近の試合', '<div class="filter-row"><span class="pill active">'+(d?e(dateShort(d)):'日程未定')+'</span><span style="font-size:13px;color:var(--muted)">'+day.length+' 試合</span></div><div class="match-list">'+(day.map(matchLine).join('')||empty('試合がまだ登録されていません','試合を登録して大会を開始できます。'))+'</div>',link('全試合を表示',"go('matches')"),'試合を選択して記録・結果を入力')+
 '<div class="section-gap">'+panel('大会記録の管理', '<div class="file-row"><div><b>未確定の終了試合</b><small>結果の公開または修正を行います</small></div><strong>'+ms.filter(m=>m.status==='done'&&!m.published).length+' 件</strong></div><div class="file-row"><div><b>アポイント未確定</b><small>各試合の役員を配置します</small></div><strong>'+ (total-assign)+' 件</strong></div>',link('アポイント',"go('appointments')"))+'</div></div><div class="right-panels">'+panel('予選順位',groups().slice(0,2).map(g=>'<div style="padding:11px 17px 6px;font-weight:750;font-size:13px">グループ '+e(g)+'</div>'+rankTable(g,true)).join('')||empty(),link('順位表',"go('standings')"),'公開済みの終了試合で集計')+'<div class="section-gap">'+panel('アポイント要確認','<div class="assignment-list">'+(incomplete.map(m=>'<div class="assignment-item"><div class="assignment-icon">M'+m.no+'</div><div class="assignment-info"><b>'+e(dateShort(m.date)+' '+m.time)+'</b><small>'+e(team(m.a).short+' vs '+team(m.b).short)+'</small></div>'+btn('配置','openMatch(\''+m.id+'\',\'assign\')','ghost small-btn')+'</div>').join('')||empty('全試合の配置が完了しています'))+'</div>',link('一覧',"go('appointments')"))+'</div></div></div>';
}
function setFilter(k,v){if(k==='status')matchFilter=v;else if(k==='day')matchDay=v;else if(k==='search')matchSearch=v;else if(k==='group')standGroup=v;else if(k==='official')officialSearch=v;else if(k==='team')teamSearch=v;render();if(k==='search'||k==='official'||k==='team'){let id=k==='search'?'match-search':k==='official'?'official-search':'team-search';let elem=document.getElementById(id);if(elem){elem.focus();elem.setSelectionRange(elem.value.length,elem.value.length)}}}
function matchesPage(){
 const ms=visibleMatches(),dates=[...new Set(ms.map(m=>m.date))];const q=matchSearch.toLowerCase();
 const filtered=ms.filter(m=>(matchFilter==='all'||m.status===matchFilter||(matchFilter==='unpublished'&&m.status==='done'&&!m.published))&&(matchDay==='all'||m.date===matchDay)&&(!q||[m.no,team(m.a).name,team(m.b).name,team(m.a).short,team(m.b).short,m.pitch].join(' ').toLowerCase().includes(q)));
 return heading('試合日程・結果',publicMode?'試合の日程と公開済み結果':'試合の登録、進行状況、結果の確定・公開を管理します。',publicMode?'':btn('＋ 試合を登録',"editMatch()"))+
 '<div class="toolbar"><input id="match-search" placeholder="試合番号・チーム名で検索" value="'+e(matchSearch)+'" oninput="setFilter(\'search\',this.value)"><select aria-label="開催日" onchange="setFilter(\'day\',this.value)"><option value="all">全日程</option>'+dates.map(d=>'<option value="'+e(d)+'" '+(matchDay===d?'selected':'')+'>'+e(dateShort(d))+'</option>').join('')+'</select><div class="spacer"></div><span class="stat-note">'+filtered.length+' / '+ms.length+' 試合</span></div><div class="panel"><div class="filter-row">'+[['all','すべて'],['wait','予定'],['live','試合中'],['done','終了'],...(publicMode?[]:[['unpublished','未公開']])].map(([k,n])=>'<button class="pill '+(matchFilter===k?'active':'')+'" onclick="setFilter(\'status\',\''+k+'\')">'+n+'</button>').join('')+'</div>'+
 (filtered.length?table(['試合','日時・会場','区分','ホーム','スコア','アウェイ','状況',...(publicMode?[]:['公開']), ''],filtered.map(m=>['<b>M'+m.no+'</b>',e(dateShort(m.date)+' '+m.time)+'<br><small style="color:var(--muted)">'+e(m.pitch)+'</small>',e(m.group),tn(m.a),'<b style="font-size:16px;font-variant-numeric:tabular-nums">'+(m.status==='wait'?'—':m.home+' – '+m.away)+'</b>'+soScoreBadge(m),tn(m.b),status(m)+(publicMode||m.status!=='done'?'':'<small class="match-signature-status">'+e(signatureSummary(m))+'</small>'),...(publicMode?[]:[m.published?'<span class="status done">公開済</span>':'<span class="status wait">未公開</span>']),btn(publicMode?'詳細':m.status==='live'?'ライブ記録':'記録','openMatch(\''+m.id+'\')','secondary small-btn')])):empty('該当する試合がありません','検索条件を変更してください。'))+'</div>';
}
function standingsPage(){
 const gs=groups(),selected=standGroup==='all'?gs:gs.filter(g=>g===standGroup);
 const players={};visibleMatches().filter(m=>m.status==='done'&&m.published).forEach(m=>m.events.forEach(ev=>{if(!ev.player||(!isGoal(ev.type)&&!isCard(ev.type)))return;let p=playerById(ev.team,ev.player,m);if(!p)return;let v=players[ev.player]??={name:p.name,number:p.number,team:ev.team,fg:0,pc:0,ps:0,gc:0,yc:0,rc:0};v[ev.type.toLowerCase()]++}));
 const scorers=Object.values(players).filter(p=>p.fg+p.pc+p.ps).sort((a,b)=>(b.fg+b.pc+b.ps)-(a.fg+a.pc+a.ps));const cards=Object.values(players).filter(p=>p.gc+p.yc+p.rc);
 return heading('順位・成績','公開済みの終了試合から自動集計します。',btn('印刷','window.print()','secondary'))+'<div class="toolbar">'+[['all','全グループ'],...gs.map(x=>[x,'グループ '+x])].map(([k,n])=>'<button class="pill '+(standGroup===k?'active':'')+'" onclick="setFilter(\'group\',\''+e(k)+'\')">'+e(n)+'</button>').join('')+'</div>'+
 (selected.map(g=>'<div class="section-gap">'+panel('グループ '+g,rankTable(g))+'</div>').join('')||empty('チーム未登録'))+'<p class="stat-note">勝 '+tour().win+'点、分 '+tour().draw+'点、負 '+tour().loss+'点。SO得点は通常の得点・勝点に加算しません。勝点 → 勝数 → 得失点差 → 総得点の順で表示（試作の簡易順位。公式規程による同順位の決定は別途必要）。</p>'+
 '<div class="dashboard-grid section-gap">'+panel('得点ランキング',scorers.length?table(['順位','選手','チーム','FG','PC','PS','合計'],scorers.map((p,i)=>[i+1,e('#'+p.number+' '+p.name),e(team(p.team).short),p.fg,p.pc,p.ps,p.fg+p.pc+p.ps])):empty('得点イベントがありません'))+panel('カード集計',cards.length?table(['選手','チーム','緑','黄','赤'],cards.map(p=>[e('#'+p.number+' '+p.name),e(team(p.team).short),p.gc,p.yc,p.rc])):empty('カード記録がありません'))+'</div>';
}
function teamsPage(){
 const q=teamSearch.toLowerCase(),ts=tour().teams.filter(t=>(t.name+t.short+t.group).toLowerCase().includes(q));
 return heading('チーム・選手',LINKED?'JHAから取り込んだ大会参加選手・スタッフの名簿を管理します。':'チーム情報と選手名簿を管理します。',publicMode?'':LINKED?(canImportRoster()?btn('JHA選手・スタッフCSVを取り込む','openJhaImport()'):''):btn('＋ チームを登録',"editTeam()"))+'<div class="toolbar"><input id="team-search" value="'+e(teamSearch)+'" placeholder="チーム名で検索" oninput="setFilter(\'team\',this.value)"><div class="spacer"></div><span class="stat-note">'+ts.length+' チーム</span></div><div class="cards-grid">'+(ts.map(t=>'<div class="panel team-card"><div class="row-inline">'+logo(t.id)+'<div><h3>'+e(t.name)+'</h3><p>'+e(t.short)+' · グループ '+e(t.group)+'</p></div></div><div class="card-foot"><span><b>'+t.players.length+'</b> 名の選手 / '+(t.staff||[]).length+' 名のスタッフ</span><div class="actions">'+(publicMode?'':btn('編集','editTeam(\''+t.id+'\')','secondary small-btn'))+(publicMode?'':LINKED&&linkedRights.demo&&linkedRights.importRoster?btn('チーム画面（デモ）','openTeamPreview(\''+t.id+'\')','secondary small-btn'):btn('試合名簿登録','openTeamLineupChooser(\''+t.id+'\')','secondary small-btn'))+btn('大会名簿','openRoster(\''+t.id+'\')','ghost small-btn')+'</div></div></div>').join('')||empty('チームが登録されていません'))+'</div>';
}
function officialsPage(){const q=officialSearch.toLowerCase(),os=tour().officials.filter(o=>activeOfficial(o)&&(o.name+o.role).toLowerCase().includes(q));return heading('競技役員','大会に参加する競技役員と役割を登録します。',btn('＋ 競技役員を登録','editOfficial()'))+'<div class="toolbar"><input id="official-search" placeholder="役員名・役割で検索" value="'+e(officialSearch)+'" oninput="setFilter(\'official\',this.value)"></div><div class="panel">'+(os.length?table(['氏名','役割','配置試合数',''],os.map(o=>['<b>'+e(o.name)+'</b>',e(o.role),tour().matches.filter(m=>Object.values(m.assign).includes(o.id)).length,btn('編集','editOfficial(\''+o.id+'\')','secondary small-btn')])):empty('該当する競技役員がいません'))+'</div>'}
function appointmentsPage(){const ms=sortedMatches();return heading('アポイント','TO、JG（2名）、UMP（2名）、RUMP、SUまたはVUを配置します。',btn('印刷','window.print()','secondary')+btn('CSV出力',"exportCSV('appointments')",'secondary'))+'<div class="panel">'+(ms.length?table(['試合','対戦','日時',...ROLE,'確認',''],ms.map(m=>['M'+m.no,e(team(m.a).short+' vs '+team(m.b).short),e(dateShort(m.date)+' '+m.time),...ROLE.map(r=>!activeRoles(m).includes(r)?'<span style="color:var(--muted)">—</span>':official(m.assign[r])?e(official(m.assign[r]).name):'<span style="color:#a26311;font-weight:700">未配置</span>'),assignmentComplete(m)?'<span class="status done">完了</span>':'<span class="status live">要確認</span>',btn('配置','openMatch(\''+m.id+'\',\'assign\')','secondary small-btn')])):empty('試合が登録されていません'))+'</div><p class="stat-note">同じ試合内での役員重複、および同時刻・別試合の重複配置を保存時に確認します。</p>'}
function tournamentsPage(){return heading('大会設定','大会ごとのデータを独立して管理します。',btn('＋ 大会を作成','editTournament()'))+'<div class="cards-grid">'+db.tournaments.map(t=>'<div class="panel tournament-card"><div class="row-inline"><div class="tournament-icon">🏑</div><div><h3>'+e(t.name)+'</h3><p>'+e(t.category)+'</p></div></div><p>'+e(range(t))+'<br>'+e(t.venue)+'</p><p>'+t.teams.length+' チーム · '+t.matches.length+' 試合</p><div class="card-foot">'+(db.active===t.id?'<span class="status done">管理中</span>':btn('この大会を開く','selectTournament(\''+t.id+'\')','primary small-btn'))+btn('設定','editTournament(\''+t.id+'\')','secondary small-btn')+'</div></div>').join('')+'</div>'}
function exportsPage(){return heading('データ出力','大会記録をCSV形式でダウンロードできます。')+'<div class="panel">'+[['matches','試合日程・結果','試合番号、開催日時、会場、対戦、得点、状態、公開状況'],['standings','順位表','グループごとの順位、勝敗、得失点、勝点'],['players','選手名簿','チーム、背番号、氏名、ポジション、キャプテン'],['appointments','アポイント表','試合ごとの競技役員配置'],['events','試合イベント','得点・カード・初出場、経過分、記録担当役員'],['lineups','先発・初出場','試合ごとの先発選手、初出場時間（分）'],['shootout','SO戦','攻撃者、守備者、結果、記録担当役員']].map(([k,n,d])=>'<div class="file-row"><div><b>'+n+'</b><small>'+d+'</small></div>'+btn('CSV出力','exportCSV(\''+k+'\')','secondary')+'</div>').join('')+'<div class="file-row"><div><b>全データのバックアップ</b><small>大会、選手、試合、役員をJSONで保存</small></div>'+btn('JSON出力','downloadBackup()','secondary')+'</div><div class="file-row"><div><b>デモデータの初期化</b><small>追加・変更した全大会のローカルデータを削除</small></div>'+btn('初期化','resetDemo()','danger')+'</div></div>'}
function modal(title,body){if(!body.includes('signature-pad-workspace'))endSignaturePad();$('#modal').classList.toggle('live-dialog',body.includes('live-workspace')||body.includes('lineup-workspace')||body.includes('official-report')||body.includes('so-workspace')||body.includes('signature-workspace'));$('#modal-content').innerHTML='<div class="modal-header"><h2>'+e(title)+'</h2>'+(LINKED?'<button type="button" class="secondary small-btn linked-modal-save" onclick="linkedCommit()" '+(!linkedDirty||linkedSaving?'disabled':'')+'>連携データを保存</button>':'')+'<button type="button" aria-label="閉じる" onclick="closeModal()">×</button></div>'+body;if(!$('#modal').open)$('#modal').showModal()}
function closeModal(){endSignaturePad();const teamPreview=!!$('#team-preview-frame');if(teamPreview&&$('#team-preview-frame').contentWindow?.teamHasUnsaved?.()&&!confirm('未登録の試合名簿選択を破棄しますか？'))return;$('#modal').close();if(teamPreview){$('#modal-content').innerHTML='';linkedInit().then(ok=>{if(ok)go('teams')})}currentMatch=null;eventEditId=null;soEditId=null;eventFilter='all'}
function field(label,inner,full=false){return '<div class="field '+(full?'full':'')+'"><label>'+e(label)+'</label>'+inner+'</div>'}
// Numeric fields use ASCII digits, even if the user's Japanese IME is active.
// inputmode is a keyboard hint; the browser/OS ultimately controls its IME.
function numericAttrs(min=0,max=null){
 const body=max===null?(min===0?'[0-9]+':'0*[1-9][0-9]*'):'0*(?:'+Array.from({length:max-min+1},(_,i)=>min+i).join('|')+')';
 return 'type="text" inputmode="numeric" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-ascii-digits pattern="'+body+'" title="'+(max===null?min+'以上':min+'〜'+max)+'の半角整数"';
}
function asciiDigits(value){return String(value??'').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))}
function isAsciiInteger(value){return /^[0-9]+$/.test(String(value??''))}
function numericField(target){return target?.matches?.('input[data-ascii-digits]')}
const lastNumericValue=new WeakMap();
function normalizeNumericField(input){
 const raw=input.value,normalized=asciiDigits(raw);
 if(/^[0-9]*$/.test(normalized)){if(raw!==normalized)input.value=normalized;lastNumericValue.set(input,normalized)}
 else input.value=lastNumericValue.get(input)||'';
}
document.addEventListener('focusin',ev=>{if(numericField(ev.target))normalizeNumericField(ev.target)});
document.addEventListener('beforeinput',ev=>{
 const el=ev.target;if(!numericField(el))return;
 if(/^[0-9]*$/.test(el.value))lastNumericValue.set(el,el.value);
 if(!ev.isComposing&&ev.inputType?.startsWith('insert')&&ev.data!=null&&!/^[0-9０-９]*$/.test(ev.data)&&ev.cancelable)ev.preventDefault();
},true);
document.addEventListener('paste',ev=>{
 if(!numericField(ev.target))return;
 const value=ev.clipboardData?.getData('text');
 if(value!=null&&!/^[0-9０-９]*$/.test(value))ev.preventDefault();
},true);
document.addEventListener('input',ev=>{
 if(numericField(ev.target)&&!ev.isComposing)normalizeNumericField(ev.target);
},true);
document.addEventListener('compositionend',ev=>{
 if(!numericField(ev.target))return;
 normalizeNumericField(ev.target);ev.target.dispatchEvent(new Event('input',{bubbles:true}));
},true);
function inp(name,value='',type='text',extra=''){
 if(type==='number'){
  const min=Number(extra.match(/min="(\d+)"/)?.[1]??0),max=extra.match(/max="(\d+)"/);
  const rest=extra.replace(/(?:min|max|step)="[^"]*"/g,'');
  return '<input name="'+name+'" '+numericAttrs(min,max?Number(max[1]):null)+' value="'+e(value)+'" '+rest+'>';
 }
 return '<input name="'+name+'" type="'+type+'" value="'+e(value)+'" '+extra+'>';
}
function select(name,items,value,empty=null){return '<select name="'+name+'">'+options(items,value,empty)+'</select>'}
function modalForm(title,description,body,handler,extra=''){
 modal(title,(description?'<p class="modal-info">'+e(description)+'</p>':'')+'<form onsubmit="'+handler+';return false"><div class="field-grid">'+body+'</div><div class="dialog-actions">'+extra+'<button type="button" class="secondary" onclick="closeModal()">キャンセル</button><button type="submit" class="primary">保存</button></div></form>');
}
function fd(form){return Object.fromEntries(new FormData(form))}
function finish(msg){save();closeModal();render();toast(msg)}
function editMatch(id){if(publicMode)return;const t=tour(),m=id?match(id):null;const opts=t.teams.map(x=>({id:x.id,name:x.name+' ('+x.short+')'}));if(opts.length<2){toast('先にチームを2つ以上登録してください');go('teams');return}
 modalForm(m?'試合設定を編集':'新規試合登録','予選は対戦チームが同一グループの場合に順位へ集計されます。',field('試合番号',inp('no',m?.no??Math.max(0,...t.matches.map(m=>m.no))+1,'number','min="1" required'))+field('区分',inp('group',m?.group??groups()[0]??'A','text','required maxlength="15"'))+field('日付',inp('date',m?.date??t.start,'date','required'))+field('開始時刻',inp('time',m?.time??'09:00','time','required'))+field('会場・コート',inp('pitch',m?.pitch??'Aコート','text','required maxlength="40"'),true)+field('ホームチーム',select('a',opts,m?.a??'', '選択してください'))+field('アウェイチーム',select('b',opts,m?.b??'', '選択してください')),"saveMatch(event,this,'"+(id||'')+"')",m?'<button class="danger" type="button" onclick="deleteMatch(\''+m.id+'\')">削除</button>':'')
}
function saveMatch(ev,form,id){ev.preventDefault();let v=fd(form),t=tour(),m=id?match(id):null;if(!v.a||!v.b||v.a===v.b){toast('異なる2チームを選択してください');return}if(t.matches.some(x=>x.no===+v.no&&x.id!==id)){toast('試合番号が重複しています');return}if(v.date<t.start||v.date>t.end){toast('大会期間内の日付を指定してください');return}if(m&&(m.a!==v.a||m.b!==v.b)&&(m.status!=='wait'||m.events.length||soAttempts(m).length||Object.values(m.lineups||{}).some(x=>x.length))){toast('記録開始後の対戦チームは変更できません');return}
 const data={...v,no:+v.no,group:v.group.trim()};if(m)Object.assign(m,data);else t.matches.push({...data,id:uid(),status:'wait',home:0,away:0,events:[],assign:{},videoMode:'none',lineups:{},note:'',published:false});finish('試合を保存しました')
}
function deleteMatch(id){if(!confirm('この試合と記録を削除しますか？'))return;tour().matches=tour().matches.filter(m=>m.id!==id);finish('試合を削除しました')}
function openMatch(id,tab){const m=match(id);if(!m)return;if(currentMatch!==id){eventEditId=null;soEditId=null;eventFilter='all'}if(!tab)tab=(!publicMode&&m.status==='live')?'events':'record';currentMatch=id;matchTab=tab;
 const t=tour(),rec=!publicMode,playing=m.status!=='wait';const summary='<p class="modal-info">M'+m.no+' · '+e(dateFull(m.date)+' '+m.time+'　'+m.pitch+'　グループ '+m.group)+'</p><div class="score-board"><div>'+logo(m.a)+'<strong>'+e(team(m.a).name)+'</strong></div><div><div class="score-big">'+(playing?m.home+' : '+m.away:'– : –')+'</div>'+soScoreBadge(m)+status(m)+'</div><div>'+logo(m.b)+'<strong>'+e(team(m.b).name)+'</strong></div></div>';
 const tabs='<div class="tabs">'+[['record','試合記録'],['events',rec?'ライブ記録':'試合経過'],...(rec||soAttempts(m).length?[['so','SO戦']]:[]),...(rec?[['lineup',LINKED?'出場選手・スタッフ':'先発選手'],['assign','役員配置'],['starting','スターティングリスト'],['sheet','公式試合記録'],['sign','署名']]:[])].map(([k,n])=>'<button class="tab '+(tab===k?'active':'')+'" onclick="openMatch(\''+id+'\',\''+k+'\')">'+n+'</button>').join('')+'</div>';
 let body='';
 if(tab==='record'){
 if(rec){body='<form onsubmit="saveResult(event,this,\''+id+'\');return false"><div class="field-grid">'+field('試合状態',select('status',[{id:'wait',name:'予定'},{id:'live',name:'試合中'},{id:'done',name:'終了'}],m.status))+field('公開状態',select('published',[{id:'false',name:'未公開（内部記録）'},{id:'true',name:'確定・公開'}],String(m.published)))+field(team(m.a).name+' 得点',inp('home',m.home,'number','min="0" max="99" required'))+field(team(m.b).name+' 得点',inp('away',m.away,'number','min="0" max="99" required'))+recordResultField(m)+field('大会記録・備考','<textarea name="note" rows="3" placeholder="中断、特記事項、確認事項など">'+e(m.note)+'</textarea>',true)+'</div><p class="stat-note">公開済み・終了試合のみ順位表に反映します。得点イベントを登録すると得点が自動更新されます。結果記録担当も登録できます。</p><div class="dialog-actions">'+btn('試合設定','editMatch(\''+id+'\')','secondary').replace('<button ','<button type="button" ')+(m.status==='done'?btn('署名する','openMatch(\''+id+'\',\'sign\')','secondary').replace('<button ','<button type="button" '):'')+'<button class="primary" type="submit">結果を保存</button></div></form>'}
 else body='<div class="modal-subhead">試合情報</div><p>'+e(m.status==='wait'?'開始前の試合です。':'確定済みの試合結果です。得点・カード・選手交代の詳細は試合経過タブをご覧ください。')+'</p>';
 }else if(tab==='events'){
 body=liveEvents(m,rec);
 }else if(tab==='so'){
 body=shootoutPanel(m,rec);
 }else if(tab==='lineup'&&rec){
 body=lineupPanel(m)+startingListPanel(m);
 }else if(tab==='assign'&&rec){
 body=LINKED?linkedAssignmentPanel(m):assignmentPanel(m);
 }
 if(tab==='starting'&&rec){body=startingListPanel(m)}
 if(tab==='sheet'&&rec){body=officialReportPanel(m)}
 if(tab==='sign'&&rec){body=signaturePanel(m)}

 modal('試合詳細',summary+tabs+body);if(LINKED&&tab==='lineup')bindLinkedMatchForms(m)
}
function eventParts(ev){
 const total=Number(ev?.minute)||0;
 const quarter=Number(ev?.quarter)||Math.min(4,Math.max(1,Math.ceil(total/15)));
 const qmin=ev?.qmin!==undefined?Number(ev.qmin):Math.max(0,total-(quarter-1)*15);
 return {quarter,qmin,second:Number(ev?.second)||0};
}
function eventSeconds(ev){const p=eventParts(ev);return ((p.quarter-1)*15+p.qmin)*60+p.second}
function sortedEvents(m){return [...m.events].sort((a,b)=>eventSeconds(a)-eventSeconds(b)||(eventParts(a).quarter-eventParts(b).quarter))}
function eventMinute(ev){return Math.floor(eventSeconds(ev)/60)}
function minuteQuarter(minute){return Math.min(4,Math.max(1,Math.ceil(minute/15)))}
function eventTime(ev){return eventMinute(ev)+'分'}
function matchSheet(m,tid){return LINKED&&m?m.sheets?.[tid]||null:null}
function matchRosterPlayers(m,tid){return LINKED&&m?(matchSheet(m,tid)?.players||[]):team(tid).players}
function matchPlayers(m,tid){return matchRosterPlayers(m,tid).filter(p=>p.dnp!==true)}
function matchManager(m,tid){return LINKED&&m?matchSheet(m,tid)?.manager||'':team(tid).manager||''}
function matchReady(m){return !LINKED||[m.a,m.b].every(tid=>matchSheet(m,tid)&&hasLineup(m,tid)&&starters(m,tid).length)}
function playerById(tid,pid,m=match(currentMatch)){return matchPlayers(m,tid).find(p=>p.id===pid)}
function playerLabel(tid,pid,m=match(currentMatch)){const p=playerById(tid,pid,m);return p?'#'+p.number+' '+p.name:'選手未記録'}
function eventPlayerText(ev){return playerLabel(ev.team,ev.player)}
function eventTypeText(ev){return (EVENT_TYPE[ev.type]||ev.type)+(ev.suspension?'（'+ev.suspension+'分）':'')}
function recorderText(ev){if(!ev)return '未記録';let o=official(ev.recorderId),name=ev.recorderName||o?.name||'';return name?(ev.recorderRole||o?.role?(ev.recorderRole||o?.role)+' · ':'')+name:'未記録'}
function recorderOptions(m,value,optional=false){
 const assigned=activeRoles(m).map(role=>[role,m.assign?.[role]]).filter(([role,id])=>id&&activeOfficial(official(id)));const known=new Set(assigned.map(([r,id])=>id));
 const group=(label,items)=>items.length?'<optgroup label="'+e(label)+'">'+options(items,value,null)+'</optgroup>':'';
 return '<option value="">'+(optional?'未指定':'担当役員を選択')+'</option>'+group('この試合のアポイント',assigned.map(([role,id])=>({id,name:role+' · '+official(id).name})))+group('その他の大会役員',tour().officials.filter(o=>activeOfficial(o)&&!known.has(o.id)).map(o=>({id:o.id,name:o.role+' · '+o.name})))+'<option value="manual" '+(value==='manual'?'selected':'')+'>その他（直接入力）</option>';
}
function recorderFields(m,prefix,record,optional=false){
 const r=record||{},selected=r.recorderId&&activeOfficial(official(r.recorderId))?r.recorderId:r.recorderName?'manual':'';
 return '<div class="field full"><label for="'+prefix+'-recorder">'+(optional?'結果記録担当（任意）':'記録担当競技役員')+'</label><select id="'+prefix+'-recorder" name="recorder" '+(optional?'':'required')+' onchange="toggleManualRecorder(\''+prefix+'\',this.value)">'+recorderOptions(m,selected,optional)+'</select></div><div id="'+prefix+'-recorder-manual" class="full recorder-manual" '+(selected==='manual'?'':'hidden')+'><div class="field"><label for="'+prefix+'-recorder-role">担当役割</label><input id="'+prefix+'-recorder-role" name="recorderRole" placeholder="TO、JG など" maxlength="30" value="'+e(selected==='manual'?r.recorderRole:'')+'" '+(selected==='manual'?'required':'disabled')+'></div><div class="field"><label for="'+prefix+'-recorder-name">担当者氏名</label><input id="'+prefix+'-recorder-name" name="recorderName" placeholder="氏名" maxlength="60" value="'+e(selected==='manual'?r.recorderName:'')+'" '+(selected==='manual'?'required':'disabled')+'></div></div>';
}
function recordResultField(m){return recorderFields(m,'result',m.resultRecorder,true)}
function toggleManualRecorder(prefix,value){let wrapper=$('#'+prefix+'-recorder-manual');wrapper.hidden=value!=='manual';for(const input of wrapper.querySelectorAll('input')){input.disabled=wrapper.hidden;input.required=!wrapper.hidden}}
function readRecorder(m,v,required){
 if(!v.recorder){if(required)return null;return {}}
 if(v.recorder==='manual'){
   let name=String(v.recorderName||'').trim(),role=String(v.recorderRole||'').trim();return name&&role?{recorderId:'',recorderName:name,recorderRole:role}:null;
 }
 const o=official(v.recorder);if(!activeOfficial(o))return null;
 return {recorderId:o.id,recorderName:o.name,recorderRole:Object.keys(m.assign||{}).find(key=>m.assign[key]===o.id)||o.role};
}
function playerOpts(tid,selected='',label='選手を選択'){return options([...matchPlayers(match(currentMatch),tid)].sort((a,b)=>a.number-b.number).map(p=>({id:p.id,name:'#'+p.number+' '+p.name+' ('+p.position+')'})),selected,label)}
function eventPanelField(label,id,inner,full=false){return '<div class="field '+(full?'full':'')+'"><label for="'+id+'">'+e(label)+'</label>'+inner+'</div>'}
const EVENT_CATEGORIES=[['goal','得点'],['card','カード'],['sub','初出場']];
const EVENT_SUBTYPES={goal:[['FG','FG'],['PC','PC'],['PS','PS']],card:[['GC','緑（GC）'],['YC','黄（YC）'],['RC','赤（RC）']]};
function eventCategory(type){return isGoal(type)?'goal':isCard(type)?'card':'sub'}
function playerByNumber(tid,value,m=match(currentMatch)){
 const str=String(value??'').trim(),num=Number(str);
 if(!isAsciiInteger(str)||!Number.isInteger(num)||num<1||num>99)return null;
 const matches=matchPlayers(m,tid).filter(p=>Number(p.number)===num);
 return matches.length===1?matches[0]:null;
}
function teamRadioField(m,selected,{id='event-team',label='チーム',name='team',change='refreshPlayerOptions(this.value)',hint=''}={}){
 return '<fieldset id="'+e(id)+'" class="team-radio-field full"><legend>'+e(label)+'</legend><div class="event-radio-options team-radio-options">'+[m.a,m.b].map(tid=>'<label class="event-radio-option team-radio-option"><input type="radio" name="'+e(name)+'" value="'+e(tid)+'" '+(selected===tid?'checked':'')+' required onchange="'+e(change)+'"><span class="team-radio-name">'+e(team(tid).name)+'</span></label>').join('')+'</div>'+(hint?'<small class="team-radio-hint">'+e(hint)+'</small>':'')+'</fieldset>';
}
function currentEventTeam(){return $('#event-form')?.elements.namedItem('team')?.value||''}
function eventCategoryButtons(type){
 return EVENT_CATEGORIES.map(([group,label])=>'<button type="button" class="event-type-btn '+(group==='card'?'card-category':group)+(eventCategory(type)===group?' selected':'')+'" data-category="'+group+'" aria-pressed="'+String(eventCategory(type)===group)+'" onclick="setEventCategory(\''+group+'\')">'+label+'</button>').join('');
}
function eventSubtypeHTML(type){
 const group=eventCategory(type);
 if(group==='sub')return '<input type="hidden" name="type" value="SUB">';
 return '<fieldset class="event-subtypes"><legend>'+(group==='goal'?'得点種類':'カード種類')+'</legend><div class="event-radio-options">'+EVENT_SUBTYPES[group].map(([code,label])=>'<label class="event-radio-option '+code.toLowerCase()+'" title="'+e(EVENT_TYPE[code])+'"><input type="radio" name="type" value="'+code+'" '+(type===code?'checked':'')+' required onchange="onEventSubtypeChanged(this.value)"><span>'+label+'</span></label>').join('')+'</div></fieldset>';
}
function currentEventType(){return $('#event-form')?.elements.namedItem('type')?.value||'FG'}
function eventNumberFeedback(tid,value){
 if(String(value??'').trim()==='')return {text:'背番号を入力してください。',invalid:false};
 const p=playerByNumber(tid,value);
 return p?{text:p.name,invalid:false}:{text:'試合出場選手に該当する背番号がありません。',invalid:true};
}
function liveEvents(m,rec){
 const timeline=sortedEvents(m),edit=rec&&m.events.find(ev=>ev.id===eventEditId),latest=timeline[timeline.length-1];
 const minute=eventMinute(edit||latest||{}),type=edit?.type||m.lastEventType||'FG',tid=edit?.team||m.lastEventTeam||m.a;
 const number=edit&&edit.type!=='SUB'?playerById(tid,edit.player)?.number??'':'';
 const category=eventCategory(type),isSub=category==='sub',eligible=eligibleFirstEntryPlayers(m,tid,edit?.id),feedback=eventNumberFeedback(tid,number);
 const editControls=rec?'<div class="timeline-actions">'+btn('修正','editEvent(\''+m.id+'\',\'EVENT_ID\')','secondary small-btn')+'<button class="event-remove" onclick="deleteEvent(\''+m.id+'\',\'EVENT_ID\')">削除</button></div>':'';
 const eventHtml=ev=>{const cl={GC:'card-green',YC:'card-yellow',RC:'card-red',SUB:'sub-tag',FG:'goal-tag',PC:'goal-tag',PS:'goal-tag'}[ev.type]||'';
 return '<article class="timeline-event"><div class="timeline-time">'+e(eventTime(ev))+'</div><div class="event-detail"><div class="event-head">'+logo(ev.team)+'<b>'+e(team(ev.team).short)+'</b><span class="event-tag '+cl+'">'+e(ev.type==='SUB'?'初出場':ev.type)+'</span></div>'+
 ('<div class="event-person">'+e(playerLabel(ev.team,ev.player,m))+(ev.suspension?' <small> · '+e(ev.suspension)+'分</small>':'')+'</div>')+
 (rec&&recorderText(ev)!=='未記録'?'<div class="event-recorder">記録：'+e(recorderText(ev))+'</div>':'')+(rec&&ev.eventNote?'<div class="event-recorder">'+e(ev.eventNote)+'</div>':'')+'</div>'+(rec?editControls.replaceAll('EVENT_ID',ev.id):'')+'</article>'};
 const displayed=timeline.filter(ev=>eventFilter==='all'||(eventFilter==='goal'&&isGoal(ev.type))||(eventFilter==='card'&&isCard(ev.type))||(eventFilter==='sub'&&ev.type==='SUB')).reverse();
 const timelineView='<div class="live-timeline"><div class="live-section-title"><h3>試合経過</h3><span>'+timeline.length+' 件</span></div><div class="event-filters">'+[['all','すべて'],['goal','得点'],['card','カード'],['sub','初出場']].map(([k,n])=>'<button class="pill '+(eventFilter===k?'active':'')+'" type="button" onclick="setEventFilter(\''+m.id+'\',\''+k+'\')">'+n+'</button>').join('')+'</div><div class="timeline-list">'+(displayed.length?displayed.map(eventHtml).join(''):empty('記録がありません'))+'</div></div>';
 if(!rec)return timelineView;
 const form='<div class="live-entry"><div class="live-section-title"><h3>'+(edit?'記録を修正':'イベントを記録')+'</h3>'+(edit?btn('取消','cancelEditEvent(\''+m.id+'\')','secondary small-btn'):'')+'</div><form id="event-form" onsubmit="addEvent(event,this,\''+m.id+'\');return false">'+
 '<div class="event-type-buttons event-category-buttons" aria-label="記録する項目">'+eventCategoryButtons(type)+'</div><div id="event-subtype">'+eventSubtypeHTML(type)+'</div>'+
 '<div class="field-grid live-fields">'+eventPanelField('時間（試合開始からの経過分）','event-minute','<div class="event-time-fields"><input id="event-minute" name="minute" '+numericAttrs(0,60)+' required value="'+e(minute)+'"><span>分</span></div>',true)+
 teamRadioField(m,tid)+
 '<div class="field" id="event-number-field" '+(isSub?'hidden':'')+'><label id="event-number-label" for="event-number">'+(category==='card'?'カード対象選手の背番号':'得点者の背番号')+'</label><input id="event-number" name="number" '+numericAttrs(1,99)+' placeholder="背番号" value="'+e(number)+'" '+(isSub?'disabled':'required')+' oninput="updateEventNumberFeedback()"><small id="event-player-feedback" class="event-player-feedback'+(feedback.invalid?' invalid':'')+'" aria-live="polite">'+e(feedback.text)+'</small></div>'+
 '<div class="field full" id="event-entry-field" '+(isSub?'':'hidden')+'><label for="event-player">初出場する選手</label><select id="event-player" name="player" '+(isSub&&eligible.length?'required':'disabled')+'>'+eventPlayerOptions(m,tid,'SUB',edit?.type==='SUB'?edit.player:'',edit?.id)+'</select></div>'+
 '<div class="full entry-hint" id="entry-hint" '+(isSub?'':'hidden')+'>'+entryHint(m,tid,edit?.type==='SUB'?edit.id:null)+'</div>'+
 '<div class="field full" id="event-suspension-field" '+(type==='YC'||type==='GC'?'':'hidden')+'><label for="event-suspension">退場時間（分・任意）</label><input id="event-suspension" name="suspension" '+numericAttrs(1,60)+' value="'+e(edit?.suspension||'')+'" '+(type==='YC'||type==='GC'?'':'disabled')+' placeholder="任意"></div>'+
 '</div><div class="dialog-actions"><button class="primary event-save" type="submit" '+(isSub&&!eligible.length?'disabled':'')+'>'+(edit?'修正を保存':'記録する')+'</button></div><p class="stat-note live-footnote">経過分（0〜60）を直接入力します。得点・カードは登録済みの背番号を入力し、初出場は未出場の控え選手のみ選択します。</p></form></div>';

 return '<div class="live-workspace">'+form+timelineView+'</div>';
}
function updateEventNumberFeedback(){
 const f=$('#event-form');if(!f)return;const feedback=eventNumberFeedback(currentEventTeam(),$('#event-number').value),hint=$('#event-player-feedback');
 hint.textContent=feedback.text;hint.classList.toggle('invalid',feedback.invalid);
 $('#event-number').setAttribute('aria-invalid',String(feedback.invalid));
}
function refreshFirstEntryOptions(m,tid,selected=''){
 const edit=m.events.find(x=>x.id===eventEditId),editId=edit?.type==='SUB'?edit.id:null;
 const select=$('#event-player'),eligible=eligibleFirstEntryPlayers(m,tid,editId);
 select.innerHTML=eventPlayerOptions(m,tid,'SUB',selected,editId);select.disabled=!eligible.length||currentEventType()!=='SUB';select.required=!select.disabled;
 $('#entry-hint').innerHTML=entryHint(m,tid,editId);
 $('#event-form .event-save').disabled=currentEventType()==='SUB'&&!eligible.length;
}
function onEventSubtypeChanged(type){
 const sub=type==='SUB',card=isCard(type),m=match(currentMatch),tid=currentEventTeam();
 $('#event-number-field').hidden=sub;$('#event-number').disabled=sub;$('#event-number').required=!sub;
 $('#event-number-label').textContent=card?'カード対象選手の背番号':'得点者の背番号';
 $('#event-entry-field').hidden=!sub;$('#entry-hint').hidden=!sub;
 refreshFirstEntryOptions(m,tid,$('#event-player').value);
 const suspension=$('#event-suspension');$('#event-suspension-field').hidden=!(type==='YC'||type==='GC');suspension.disabled=$('#event-suspension-field').hidden;
 updateEventNumberFeedback();
}
function setEventType(type){
 if(!EVENT_TYPE[type])return;
 const old=currentEventType(),group=eventCategory(type),oldGroup=eventCategory(old);
 if(group!==oldGroup){$('#event-number').value='';$('#event-player').value='';$('#event-suspension').value=''}
 $('#event-subtype').innerHTML=eventSubtypeHTML(type);
 for(const b of document.querySelectorAll('.event-category-buttons .event-type-btn')){const active=b.dataset.category===group;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))}
 onEventSubtypeChanged(type);
}
function setEventCategory(group){
 if(!EVENT_CATEGORIES.some(([key])=>key===group)||eventCategory(currentEventType())===group)return;
 const m=match(currentMatch),last=m?.lastEventType;
 setEventType(group==='sub'?'SUB':eventCategory(last)===group?last:group==='goal'?'FG':'GC');
}
function refreshPlayerOptions(tid){
 const m=match(currentMatch);$('#event-number').value='';refreshFirstEntryOptions(m,tid);updateEventNumberFeedback();
}
function setEventFilter(mid,filter){eventFilter=filter;const form=$('#event-form');let values=form?fd(form):null;openMatch(mid,'events');if(values)restoreEventDraft(values)}
function restoreEventDraft(v){
 const f=$('#event-form');if(!f)return;const set=(name,value)=>{const el=f.elements.namedItem(name);if(el&&value!==undefined)el.value=value};
 set('team',v.team);refreshPlayerOptions(v.team);setEventType(v.type);
 ['minute','number','player','suspension'].forEach(k=>set(k,v[k]));updateEventNumberFeedback();
}
function editEvent(mid,eid){eventEditId=eid;openMatch(mid,'events');$('#event-form')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
function cancelEditEvent(mid){eventEditId=null;openMatch(mid,'events')}
function saveResult(ev,form,id){ev.preventDefault();let v=fd(form),m=match(id);if(v.status!=='wait'&&!matchReady(m))return toast('両チームの出場選手・先発・スタッフを登録してください');if(LINKED&&RosterCore.started(m)&&v.status==='wait')return toast('開始済みの試合は予定に戻せません');if(v.published==='true'&&v.status!=='done'){toast('終了した試合のみ公開できます');return}if(v.status==='wait'&&(+v.home||+v.away||m.events.length||soAttempts(m).length)){toast('得点やイベントがある試合は予定に戻せません');return}const reporter=readRecorder(m,v,false);if(reporter===null){toast('結果記録担当の役割と氏名を入力してください');return}Object.assign(m,{status:v.status,home:+v.home,away:+v.away,published:v.published==='true',note:v.note,resultRecorder:reporter});save();render();openMatch(id);toast('試合結果を保存しました')}
function changeGoalScore(m,ev,direction){if(!isGoal(ev.type))return;let k=ev.team===m.a?'home':'away';m[k]=Math.max(0,m[k]+direction)}
function addEvent(ev,form,id){
 ev.preventDefault();if(publicMode)return;
 const v=fd(form),m=match(id);if(!m||![m.a,m.b].includes(v.team)||!EVENT_TYPE[v.type])return;if(!matchReady(m))return toast('先に両チームの試合名簿を登録してください');
 const minute=Number(v.minute);
 if(!isAsciiInteger(v.minute)||!Number.isInteger(minute)||minute<0||minute>60){toast('試合開始からの経過分を0〜60の整数で入力してください');return}
 const quarter=minuteQuarter(minute),qmin=minute-(quarter-1)*15,second=0;
 const prior=m.events.find(x=>x.id===eventEditId);
 const player=v.type==='SUB'?playerById(v.team,v.player):playerByNumber(v.team,v.number);
 if(!player){toast(v.type==='SUB'?'選手を選択してください':'登録選手の背番号を入力してください');return}
 if(v.type==='SUB'){
 if(!hasLineup(m,v.team)){toast('先に該当チームの先発選手を登録してください');return}
 if(starters(m,v.team).includes(player.id)){toast('先発選手の初出場記録は不要です');return}
 if(m.events.some(x=>x.id!==eventEditId&&x.type==='SUB'&&x.team===v.team&&x.player===player.id)){toast('この選手の初出場は既に記録済みです');return}
 }
 const recorder=prior?Object.fromEntries(['recorderId','recorderName','recorderRole'].filter(k=>prior[k]!==undefined).map(k=>[k,prior[k]])):{};
 const suspension=(v.type==='GC'||v.type==='YC')&&v.suspension?Number(v.suspension):null;
 if(suspension!==null&&(!isAsciiInteger(v.suspension)||!Number.isInteger(suspension)||suspension<1||suspension>60)){toast('退場時間を確認してください');return}
 const data={id:prior?.id||uid(),minute,quarter,qmin,second,team:v.team,type:v.type,player:player.id,suspension,eventNote:prior?.eventNote||'',...recorder,recordedAt:prior?.recordedAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
 if(prior){if(!(isGoal(prior.type)&&isGoal(data.type)&&prior.team===data.team)){changeGoalScore(m,prior,-1);changeGoalScore(m,data,1)}m.events=m.events.map(x=>x.id===prior.id?data:x)}else {m.events.push(data);changeGoalScore(m,data,1)};if(m.status==='wait')m.status='live';m.lastEventTeam=v.team;m.lastEventType=v.type;m.published=false;eventEditId=null;eventFilter='all';save();render();openMatch(id,'events');toast(prior?'記録を修正しました':'試合経過に記録しました');
}
function deleteEvent(mid,eid){if(publicMode)return;let m=match(mid),ev=m.events.find(x=>x.id===eid);if(!ev)return;if(!confirm('このイベントを削除しますか？'))return;changeGoalScore(m,ev,-1);m.events=m.events.filter(x=>x.id!==eid);m.published=false;if(eventEditId===eid)eventEditId=null;save();render();openMatch(mid,'events');toast('イベントを削除しました')}
function saveAssignments(ev,form,id){if(LINKED){ev.preventDefault();return toast('アポイントは競技役員管理で変更してください');}
 ev.preventDefault();let v=fd(form),m=match(id),videoMode=['none','SU','VU'].includes(v.videoMode)?v.videoMode:'none';
 const wanted=activeRoles({videoMode}),chosen=Object.fromEntries(wanted.map(r=>[r,v[r]||''])),ids=Object.values(chosen).filter(Boolean);
 if(ids.some(i=>!activeOfficial(official(i)))){toast('利用できる競技役員を選択してください');return}
 if(new Set(ids).size!==ids.length){toast('同一試合内に重複配置があります');return}
 if(tour().matches.some(x=>x.id!==id&&x.date===m.date&&x.time===m.time&&Object.values(x.assign).some(r=>ids.includes(r)))){toast('同時刻の別試合と役員が重複しています');return}
 m.assign=chosen;m.videoMode=videoMode;delete m.legacyVideo;save();render();openMatch(id,'assign');toast('競技役員の配置を保存しました');
}

function editTeam(id){if(publicMode)return;if(LINKED){if(!id||!canRoster()||rosterLocked(id))return toast('名簿編集は試合記録・先発登録前のみ可能です');let t=team(id);modalForm('監督氏名編集',t.name,field('監督氏名',inp('manager',t.manager||'','text','maxlength="50"'),true),"saveLinkedManager(event,this,'"+id+"')");return;}const t=id?team(id):null;
 modalForm(t?'チーム情報編集':'チーム登録','大会の選手名簿をチーム単位で管理できます。',field('チーム名',inp('name',t?.name??'','text','required maxlength="50"'),true)+field('監督氏名（任意）',inp('manager',t?.manager??'','text','maxlength="50"'),true)+field('略称（3〜5文字）',inp('short',t?.short??'','text','required maxlength="5"'))+field('グループ',inp('group',t?.group??'A','text','required pattern="[A-Za-z0-9]+" maxlength="10"'))+field('チームカラー','<input type="color" name="color" value="'+e(t?.color??COLORS[tour().teams.length%COLORS.length])+'">'),"saveTeam(event,this,'"+(id||'')+"')",t?'<button class="danger" type="button" onclick="deleteTeam(\''+id+'\')">削除</button>':'')
}
function saveTeam(ev,form,id){ev.preventDefault();let v=fd(form);v.group=v.group.toUpperCase();if(id)Object.assign(team(id),v);else tour().teams.push({...v,id:uid(),players:[]});finish('チーム情報を保存しました')}
function deleteTeam(id){if(tour().matches.some(m=>m.a===id||m.b===id)){toast('試合に登録済みのチームは削除できません');return}if(!confirm('チームと選手を削除しますか？'))return;tour().teams=tour().teams.filter(t=>t.id!==id);finish('チームを削除しました')}
function openRoster(id){let t=team(id);if(LINKED)return modal(t.name+' 大会選手・スタッフ名簿',linkedRosterHTML(t));modal(t.name+' 選手名簿','<p class="modal-info">グループ '+e(t.group)+'　登録 '+t.players.length+' / '+rosterLimit()+' 名</p>'+(LINKED?'<p class="stat-note">監督：'+e(t.manager||'未設定')+' ／ JHA登録システム取込名簿（閲覧専用）</p>':'')+(rosterLocked(id)?'<p class="notice">自チームの先発または試合記録が登録済みのため、選手名簿は変更できません。</p>':'')+(t.players.length?table(['背番号','氏名','ポジション','主将',...(publicMode||!canRoster()||rosterLocked(id)?[]:[''])],[...t.players].sort((a,b)=>a.number-b.number).map(p=>['<b>'+p.number+'</b>',e(p.name),e(p.position),p.captain?'C':'—',...(publicMode||!canRoster()||rosterLocked(id)?[]:[btn('編集','editPlayer(\''+id+'\',\''+p.id+'\')','secondary small-btn')])])):empty('選手未登録'))+(publicMode||!canRoster()||rosterLocked(id)?'':'<div class="dialog-actions">'+(t.players.length>=rosterLimit()?'<span class="status live">登録上限に達しました</span>':btn('＋ 選手追加','editPlayer(\''+id+'\')'))+'</div>'))}
function editPlayer(tid,pid){if(!canRoster()||rosterLocked(tid)||(!pid&&team(tid).players.length>=rosterLimit()))return toast('選手登録上限または編集制限を確認してください');let t=team(tid),p=t.players.find(p=>p.id===pid);modalForm(p?'選手情報編集':'選手追加',t.name,field('背番号',inp('number',p?.number??1,'number','required min="1" max="99"'))+field('氏名',inp('name',p?.name??'','text','required maxlength="50"'))+field('ポジション',select('position',['GK','DF','MF','FW','FP'].map(id=>({id,name:id})),p?.position??'FP'))+field('キャプテン',select('captain',[{id:'false',name:'いいえ'},{id:'true',name:'はい'}],String(p?.captain??false))),"savePlayer(event,this,'"+tid+"','"+(pid||'')+"')",p?'<button class="danger" type="button" onclick="deletePlayer(\''+tid+'\',\''+pid+'\')">削除</button>':'')}
function savePlayer(ev,form,tid,pid){ev.preventDefault();let v=fd(form),t=team(tid);if(!canRoster()||rosterLocked(tid)||(!pid&&t.players.length>=rosterLimit()))return toast('選手登録上限または編集制限を確認してください');if(t.players.some(p=>p.id!==pid&&p.number===+v.number)){toast('背番号が重複しています');return}let data={...v,number:+v.number,captain:v.captain==='true'};if(data.captain)t.players.forEach(p=>p.captain=false);if(pid)Object.assign(t.players.find(p=>p.id===pid),data);else t.players.push({...data,id:uid()});save();render();openRoster(tid);toast('選手情報を保存しました')}
function deletePlayer(tid,pid){if(!canRoster()||rosterLocked(tid))return toast('この名簿は編集できません');if(tour().matches.some(m=>m.events.some(ev=>ev.player===pid||ev.outPlayer===pid)||Object.values(m.lineups||{}).some(list=>list.includes(pid))||soAttempts(m).some(x=>x.attacker===pid||x.defender===pid))){toast('試合記録のある選手は削除できません');return}if(!confirm('選手を削除しますか？'))return;team(tid).players=team(tid).players.filter(p=>p.id!==pid);save();render();openRoster(tid);toast('選手を削除しました')}
function editOfficial(id){let o=id?official(id):null;modalForm(o?'競技役員情報編集':'競技役員登録','',field('氏名',inp('name',o?.name??'','text','required maxlength="50"'),true)+field('主な役割',select('role',MASTER_ROLE.map(id=>({id,name:id})),o?.role??'UMP'),true),"saveOfficial(event,this,'"+(id||'')+"')",o?'<button class="danger" type="button" onclick="deleteOfficial(\''+id+'\')">削除</button>':'')}
function saveOfficial(ev,form,id){ev.preventDefault();let v=fd(form);if(id)Object.assign(official(id),v);else tour().officials.push({...v,id:uid()});finish('競技役員を保存しました')}
function deleteOfficial(id){if(tour().matches.some(m=>Object.values(m.assign).includes(id)||m.events.some(ev=>ev.recorderId===id)||m.resultRecorder?.recorderId===id||soAttempts(m).some(x=>x.recorderId===id))){toast('配置済み・記録担当の競技役員は削除できません');return}if(!confirm('競技役員を削除しますか？'))return;tour().officials=tour().officials.filter(o=>o.id!==id);finish('競技役員を削除しました')}
function selectTournament(id){db.active=id;save();matchFilter='all';matchDay='all';standGroup='all';go('dashboard');toast('大会を切り替えました')}
function editTournament(id){const t=db.tournaments.find(t=>t.id===id);modalForm(t?'大会設定編集':'大会作成','大会ごとに試合、チーム、競技役員を管理します。',field('大会名',inp('name',t?.name??'','text','required maxlength="80"'),true)+field('大会区分',inp('category',t?.category??'一般','text','required maxlength="40"'),true)+field('開催開始日',inp('start',t?.start??'2027-06-12','date','required'))+field('開催終了日',inp('end',t?.end??'2027-06-13','date','required'))+field('会場',inp('venue',t?.venue??'','text','required maxlength="80"'),true)+field('大会方式',inp('format',t?.format??'予選リーグ','text','required maxlength="40"'),true)+field('選手登録上限（1チーム）',inp('playerLimit',t?.playerLimit??18,'number','min="1" max="40" required'))+field('勝利の勝点',inp('win',t?.win??3,'number','min="0" max="10" required'))+field('引分の勝点',inp('draw',t?.draw??1,'number','min="0" max="10" required'))+field('敗戦の勝点',inp('loss',t?.loss??0,'number','min="0" max="10" required')),"saveTournament(event,this,'"+(id||'')+"')",t&&db.tournaments.length>1?'<button class="danger" type="button" onclick="deleteTournament(\''+id+'\')">大会削除</button>':'')}
function saveTournament(ev,form,id){ev.preventDefault();let v=fd(form);if(v.start>v.end){toast('終了日は開始日以降にしてください');return}let t=db.tournaments.find(t=>t.id===id);if(t?.matches.some(m=>m.date<v.start||m.date>v.end)){toast('登録済み試合を含む開催期間にしてください');return}if(!Number.isInteger(+v.playerLimit)||+v.playerLimit<1||+v.playerLimit>40||t?.teams.some(x=>x.players.length>+v.playerLimit))return toast('登録済み人数以上、1〜40名で設定してください');let data={...v,playerLimit:+v.playerLimit,win:+v.win,draw:+v.draw,loss:+v.loss};if(t)Object.assign(t,data);else {let newId=uid();db.tournaments.push({...data,id:newId,teams:[],matches:[],officials:[]});db.active=newId}finish('大会情報を保存しました')}
function deleteTournament(id){if(db.tournaments.length<2)return;if(!confirm('この大会とすべての関連データを削除しますか？'))return;db.tournaments=db.tournaments.filter(t=>t.id!==id);if(db.active===id)db.active=db.tournaments[0].id;finish('大会を削除しました')}
function download(name,content,type){const blob=new Blob([content],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function csv(rows){return '\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""').replace(/^[=+@-](?=[^0-9])/,"'$&")+'"').join(',')).join('\r\n')}
function exportCSV(kind){let rows=[],ms=sortedMatches(),t=tour();if(kind==='matches')rows=[['試合番号','日付','時刻','会場','グループ','ホーム','ホーム得点','アウェイ','アウェイ得点','ホームSO得点','アウェイSO得点','状況','公開','結果記録担当役割','結果記録担当氏名'],...ms.map(m=>[m.no,m.date,m.time,m.pitch,m.group,team(m.a).name,m.status==='wait'?'':m.home,team(m.b).name,m.status==='wait'?'':m.away,soAttempts(m).length?soScores(m).a:'',soAttempts(m).length?soScores(m).b:'',STAT[m.status][0],m.published?'公開済':'未公開',m.resultRecorder?.recorderRole||'',m.resultRecorder?.recorderName||''])];if(kind==='standings')rows=[['グループ','順位','チーム','試合','勝','分','負','得点','失点','得失差','勝点'],...groups().flatMap(g=>standings(g).map((r,i)=>[g,i+1,team(r.team).name,r.p,r.w,r.d,r.l,r.gf,r.ga,r.gf-r.ga,r.pts]))];if(kind==='players')rows=[['チーム','背番号','氏名','ポジション','主将'],...t.teams.flatMap(t=>t.players.map(p=>[t.name,p.number,p.name,p.position,p.captain?'C':'']))];if(kind==='appointments')rows=[['試合','開催日','時刻','ホーム','アウェイ','映像役員方式',...ROLE],...ms.map(m=>[m.no,m.date,m.time,team(m.a).name,team(m.b).name,m.videoMode,...ROLE.map(r=>activeRoles(m).includes(r)?official(m.assign[r])?.name||'':'')])];if(kind==='lineups')rows=[['試合','チーム','背番号','氏名','先発','初出場時間'],...ms.flatMap(m=>[m.a,m.b].flatMap(tid=>matchRosterPlayers(m,tid).map(p=>[m.no,team(tid).name,p.number,p.name,starters(m,tid).includes(p.id)?'✓':'',p.dnp===true?'DNP':firstEntry(m,tid,p.id)?matchElapsed(firstEntry(m,tid,p.id)):''])))];if(kind==='events')rows=[['試合','クォーター','時間（分）','チーム','種別','選手背番号','選手氏名','退場時間（分）','記録担当役割','記録担当氏名','備考','記録日時','更新日時'],...ms.flatMap(m=>sortedEvents(m).map(ev=>{let p=playerById(ev.team,ev.player,m),out=playerById(ev.team,ev.outPlayer,m),time=eventParts(ev);return [m.no,time.quarter,eventMinute(ev),team(ev.team).name,EVENT_TYPE[ev.type],p?.number,p?.name,ev.suspension,ev.recorderRole||'',ev.recorderName||official(ev.recorderId)?.name||'',ev.eventNote||'',ev.recordedAt||'',ev.updatedAt||'']}))];if(kind==='shootout')rows=[['試合','順','攻撃チーム','回数','攻撃者背番号','攻撃者氏名','結果','守備者背番号','守備者氏名','備考','記録担当役割','記録担当氏名'],...ms.flatMap(m=>soAttempts(m).map((x,i)=>{const a=playerById(x.team,x.attacker,m),d=playerById(otherTeam(m,x.team),x.defender,m);return [m.no,i+1,team(x.team).name,soAttempts(m).slice(0,i+1).filter(y=>y.team===x.team).length,a?.number,a?.name,soResultText(x.result),d?.number,d?.name,x.note,x.recorderRole,x.recorderName]}))];download(t.name.replace(/[\\/:*?"<>|]/g,'_')+'_'+kind+'.csv',csv(rows),'text/csv;charset=utf-8');toast('CSVを出力しました')}
function downloadBackup(){download('hockey-tm-backup.json',JSON.stringify(db,null,2),'application/json');toast('バックアップを出力しました')}
function resetDemo(){if(LINKED)return;if(confirm('全大会の変更を消去してデモ初期状態に戻しますか？')){db=sample();save();go('dashboard');toast('デモを初期化しました')}}

// Demo only: signatures are saved with the match in browser-local storage.
// The signed content is revision-bound. No remote identity verification or
// tamper-resistant electronic-signature service is implied.
const SIGNING_ROLES=[
 ['manager-a','Aチーム監督',''],
 ['manager-b','Bチーム監督',''],
 ['ump-1','アンパイア 1','UMP 1'],
 ['ump-2','アンパイア 2','UMP 2'],
 ['jg-1','スコアリングジャッジ','JG 1'],
 ['jg-2','タイミングジャッジ','JG 2'],
 ['rump','リザーブアンパイア','RUMP'],
 ['to','テクニカルオフィサー','TO']
];
function signaturePeople(m){
 return SIGNING_ROLES.map(([key,label,role])=>{
  const tid=key==='manager-a'?m.a:key==='manager-b'?m.b:'';
  const id=tid||m.assign?.[role]||'';
  return {key,label,role,id,name:String(tid?matchManager(m,tid):official(id)?.name||'').trim(),detail:tid?team(tid).name:role};
 });
}
function signatureRevision(m){
 // Use the exact unsigned report and IDs/record content. This is a local
 // change detector, not a cryptographic digital signature.
 const value=officialReportHTML(m,false)+'|'+JSON.stringify([
  m.id,m.a,m.b,m.status,m.assign,m.videoMode,m.lineups,
  m.events.map(x=>[x.id,x.team,x.player,x.type,eventMinute(x),x.suspension??null]),
  soAttempts(m).map(x=>[x.id,x.team,x.attacker,x.defender,x.result,x.note||''])
 ]);
 let a=2166136261,b=5381;
 for(let i=0;i<value.length;i++){const n=value.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b,33)^n}
 return value.length+'-'+(a>>>0).toString(16)+'-'+(b>>>0).toString(16);
}
function signatureDataValid(data){return typeof data==='string'&&data.length<250000&&/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(data)}
function signatureCanStart(m){
 if(!matchReady(m))return '試合名簿・先発が未登録です。';
 if(m.status!=='done')return '試合終了後に署名できます。試合記録タブで試合状態を「終了」にしてください。';
 if(soAttempts(m).length&&(!soOutcome(m).winner||soOutcome(m).extra||m.home!==m.away))return 'SO戦の記録が確定していません。SO戦と試合結果を確認してください。';
 return '';
}
function validSignatures(m){
 const list=m.signatures;
 if(!list||!Object.keys(list).length||signatureCanStart(m))return {};
 const revision=signatureRevision(m),result={};
 for(const person of signaturePeople(m)){
  const s=list[person.key];
  if(person.name&&s&&s.revision===revision&&s.id===person.id&&s.name===person.name&&signatureDataValid(s.ink))result[person.key]=s;
 }
 return result;
}
function pruneStaleSignatures(){
 // Every normal app mutation calls save(). Remove old approvals when content changes.
 let changed=false;
 for(const m of tour().matches){
  if(!m.signatures||!Object.keys(m.signatures).length)continue;
  const valid=validSignatures(m);
  if(Object.keys(valid).length!==Object.keys(m.signatures).length){
   m.signatures=valid;m.signatureInvalidatedAt=new Date().toISOString();changed=true;
  }
 }
 return changed;
}
function signatureState(m){
 const people=signaturePeople(m),signed=validSignatures(m),count=Object.keys(signed).length;
 return {people,signed,count,total:people.length,complete:count===people.length};
}
function nextSignaturePerson(people,signed,key){
 const i=people.findIndex(p=>p.key===key);
 return [...people.slice(i+1),...people.slice(0,i+1)].find(p=>p.name&&!signed[p.key])||null;
}
function signatureSummary(m){
 const state=signatureState(m);
 return state.complete?'全員署名済み':state.count+' / '+state.total+' 名署名済み';
}
function signatureImage(ink,cls=''){
 return signatureDataValid(ink)?'<img class="'+cls+'" src="'+ink+'" alt="手書き署名">':'';
}
function signatureDate(iso){
 const date=new Date(iso);
 return Number.isNaN(date.getTime())?'':date.toLocaleString('ja-JP',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
}
function signaturePanel(m){
 const {people,signed,count,total,complete}=signatureState(m),reason=signatureCanStart(m),next=people.find(p=>p.name&&!signed[p.key]);
 const review=reportWarnings(m);
 const rows=people.map(person=>{
  const s=signed[person.key];
  const action=s?'<button class="secondary" onclick="openSignaturePad(\''+m.id+'\',\''+person.key+'\')">書き直す</button><button class="ghost signature-delete" onclick="removeSignature(\''+m.id+'\',\''+person.key+'\')">取消</button>':person.name?'<button class="primary" '+(reason?'disabled':'')+' onclick="openSignaturePad(\''+m.id+'\',\''+person.key+'\')">署名する</button>':'<span class="signature-missing">'+(person.role?'役員未配置':'監督名未登録')+'</span>';
  return '<div class="signature-row"><div class="signature-person"><b>'+e(person.label)+'</b><small>'+e(person.detail)+'</small><strong>'+e(person.name||'未登録')+'</strong></div><div class="signature-row-preview">'+(s?signatureImage(s.ink,'signature-thumb')+'<span class="status done">署名済</span><small>'+e(signatureDate(s.at))+'</small>':'<span class="status wait">未署名</span>')+'</div><div class="signature-row-actions">'+action+'</div></div>';
 }).join('');
 return '<section class="signature-workspace"><div class="signature-overview"><div><h3>公式試合記録の署名</h3><p>記録を確認した本人が、共用端末の画面に手書きで署名します。</p></div><span class="signature-count '+(complete?'complete':'')+'">'+(complete?'✓ 全員署名済み':count+' / '+total+' 名署名済み')+'</span><div class="signature-progress" role="progressbar" aria-label="署名進捗" aria-valuenow="'+count+'" aria-valuemin="0" aria-valuemax="'+total+'"><span style="width:'+(100*count/total)+'%"></span></div></div>'+
 (reason?'<div class="notice">'+e(reason)+'</div>':'')+
 (m.signatureInvalidatedAt&&!complete?'<div class="notice">公式記録の変更により以前の署名が無効になりました。必要な方の再署名を行ってください。</div>':'')+
 (review.length?'<div class="notice">'+review.map(e).join(' ／ ')+'</div>':'')+
 '<div class="signature-toolbar">'+btn('公式試合記録を確認','openMatch(\''+m.id+'\',\'sheet\')','secondary')+(next&&!reason?btn('次の未署名者：'+e(next.label),'openSignaturePad(\''+m.id+'\',\''+next.key+'\')'):'')+(complete?btn('署名済みPDFを保存／印刷','printOfficialReport(\''+m.id+'\')'):'')+'</div>'+
 '<div class="signature-rows">'+rows+'</div><p class="stat-note">デモ：署名はこのブラウザのみに保存されます。別端末との同期・本人認証はありません。バックアップにも署名が含まれます。実際の署名ではなく試用の筆跡でお試しください。</p></section>';
}
let activeSignaturePad=null,signatureLayoutCleanup=null;
function endSignaturePad(){
 if(signatureLayoutCleanup){signatureLayoutCleanup();signatureLayoutCleanup=null}
 activeSignaturePad=null;
}
function beginSignatureLayout(){
 const dialog=$('#modal');document.body.classList.add('signature-pad-active');dialog.classList.add('signature-pad-dialog');
 let outer=null,header=null,frame=null,old=[];
 const mobile=()=>matchMedia('(max-width: 1000px), (pointer: coarse)').matches;
 try{if(LINKED&&window.parent!==window){outer=window.parent.document.getElementById('tms-dialog');if(outer){header=outer.firstElementChild;frame=outer.querySelector('iframe');old=[outer.getAttribute('style'),header.getAttribute('style'),frame.getAttribute('style')]}}}catch{}
 function restoreOuter(){if(!outer)return;[outer,header,frame].forEach((el,i)=>old[i]===null?el.removeAttribute('style'):el.setAttribute('style',old[i]))}
 function layout(){const on=mobile();dialog.classList.toggle('signature-fullscreen',on);if(on&&outer){outer.style.cssText='position:fixed;inset:0;margin:0;padding:0;border:0;border-radius:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;overflow:hidden';header.style.display='none';frame.style.cssText='display:block;border:0;width:100%;height:100%;background:white'}else restoreOuter()}
 layout();window.addEventListener('resize',layout);
 const close=()=>endSignaturePad();dialog.addEventListener('close',close,{once:true});
 signatureLayoutCleanup=()=>{window.removeEventListener('resize',layout);dialog.removeEventListener('close',close);document.body.classList.remove('signature-pad-active');dialog.classList.remove('signature-pad-dialog','signature-fullscreen');restoreOuter();};
}

function openSignaturePad(mid,key){
 if(publicMode)return;
 const m=match(mid),person=m&&signaturePeople(m).find(x=>x.key===key);
 if(!m||!person||!person.name||signatureCanStart(m)){toast('試合状態と署名者の登録を確認してください');return}
 const {people,signed,count,total}=signatureState(m),old=signed[key];
 const options=people.map(p=>'<option value="'+e(p.key)+'"'+(p.key===key?' selected':'')+(!p.name?' disabled':'')+'>'+e(p.label+'：'+(p.name||'未登録')+'（'+(!p.name?'未登録':signed[p.key]?'署名済':'未署名')+'）')+'</option>').join('');
 const body='<section class="signature-workspace signature-pad-workspace"><div class="signature-pad-heading"><p class="modal-info">M'+m.no+'　'+e(team(m.a).name)+' '+m.home+' − '+m.away+' '+e(team(m.b).name)+(soAttempts(m).length?'　SO '+soScores(m).a+' − '+soScores(m).b:'')+'</p><div class="signature-signer"><label class="signature-picker" for="signature-person-select"><span>署名者</span><select id="signature-person-select" aria-label="署名者">'+options+'</select></label><span class="signature-pad-progress" aria-live="polite">'+count+' / '+total+' 名署名済み</span></div></div>'+
 '<p class="signature-guidance">公式試合記録を確認のうえ署名してください。<span class="signature-rotate-hint">スマホは横向きにすると広く署名できます。</span></p><div class="signature-canvas-frame"><canvas id="signature-canvas" width="800" height="280" tabindex="0" aria-label="手書き署名欄"></canvas><span class="signature-canvas-hint" id="signature-canvas-hint">ここに署名</span></div><div class="signature-pad-actions"><button class="secondary" id="signature-clear" type="button">書き直す</button><button class="secondary" id="signature-undo" type="button" disabled>1画戻す</button><div class="spacer"></div><button class="primary" id="signature-save" type="button" disabled>確認して署名を保存</button></div><div class="signature-bottom">'+btn('署名一覧へ戻る','openMatch(\''+mid+'\',\'sign\')','secondary')+btn('公式試合記録を確認','openMatch(\''+mid+'\',\'sheet\')','secondary')+'</div><p class="stat-note">試用版のため架空の署名を入力してください。保存するまでは以前の署名を変更しません。</p></section>';
 endSignaturePad();modal('手書き署名',body);beginSignatureLayout();
 currentMatch=mid;matchTab='sign';
 const canvas=$('#signature-canvas');const ctx=canvas.getContext('2d');
 if(!ctx){toast('このブラウザでは手書き入力が利用できません');return}
 const strokes=[];let pointer=null,savingSignature=false;
 activeSignaturePad={mid,key,revision:signatureRevision(m),canvas,strokes};
 function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#111827';ctx.fillStyle='#111827';ctx.lineWidth=3.5;ctx.lineCap='round';ctx.lineJoin='round';
  for(const stroke of strokes){if(!stroke.length)continue;ctx.beginPath();ctx.moveTo(stroke[0].x,stroke[0].y);for(const p of stroke.slice(1))ctx.lineTo(p.x,p.y);if(stroke.length===1){ctx.arc(stroke[0].x,stroke[0].y,1.7,0,2*Math.PI);ctx.fill()}else ctx.stroke()}
  const ink=strokes.some(s=>s.length>1&&s.some(p=>Math.hypot(p.x-s[0].x,p.y-s[0].y)>3));
  $('#signature-save').disabled=!ink;$('#signature-undo').disabled=!strokes.length;$('#signature-canvas-hint').hidden=strokes.length>0;
 }
 function resizePad(){if(!canvas.isConnected)return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const w=1000,h=Math.max(1,Math.round(w*r.height/r.width));if(w===canvas.width&&h===canvas.height)return;if(pointer!==null)pointer=null;const sx=w/canvas.width,sy=h/canvas.height;for(const stroke of strokes)for(const p of stroke){p.x*=sx;p.y*=sy}canvas.width=w;canvas.height=h;draw()}
 const observer=new ResizeObserver(resizePad);observer.observe(canvas);const oldCleanup=signatureLayoutCleanup;signatureLayoutCleanup=()=>{observer.disconnect();oldCleanup?.()};resizePad();
 function point(ev){const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(canvas.width,(ev.clientX-r.left)*canvas.width/r.width)),y:Math.max(0,Math.min(canvas.height,(ev.clientY-r.top)*canvas.height/r.height))}}
 canvas.addEventListener('pointerdown',ev=>{if(pointer!==null||(ev.pointerType==='mouse'&&ev.button!==0))return;ev.preventDefault();pointer=ev.pointerId;canvas.setPointerCapture(pointer);strokes.push([point(ev)]);draw()});
 canvas.addEventListener('pointermove',ev=>{if(ev.pointerId!==pointer)return;ev.preventDefault();const batch=ev.getCoalescedEvents?.()||[];for(const p of batch.length?batch:[ev])strokes.at(-1).push(point(p));draw()});
 function end(ev){if(ev.pointerId===pointer){if(ev.type==='pointerup')strokes.at(-1).push(point(ev));pointer=null;draw()}}
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
 $('#signature-person-select').onchange=ev=>{
  const select=ev.currentTarget,next=select.value;
  if(savingSignature||pointer!==null){select.value=key;return}
  if(strokes.length&&!confirm('未保存の筆跡を破棄して署名者を切り替えますか？')){select.value=key;return}
  openSignaturePad(mid,next);
 };
 $('#signature-clear').onclick=()=>{pointer=null;strokes.length=0;draw()};
 $('#signature-undo').onclick=()=>{if(pointer===null){strokes.pop();draw()}};
 $('#signature-save').onclick=async()=>{
  if(pointer!==null||savingSignature)return;
  const cur=match(mid),p=cur&&signaturePeople(cur).find(x=>x.key===key);
  if(!cur||!p?.name||signatureRevision(cur)!==activeSignaturePad?.revision||signatureCanStart(cur)){toast('記録が変更されました。再度確認して署名してください');openMatch(mid,'sign');return}
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const stroke of strokes)for(const point of stroke){minX=Math.min(minX,point.x);minY=Math.min(minY,point.y);maxX=Math.max(maxX,point.x);maxY=Math.max(maxY,point.y)}if(!Number.isFinite(minX))return;
  const x=Math.max(0,Math.floor(minX-12)),y=Math.max(0,Math.floor(minY-12));
  const right=Math.min(canvas.width,Math.ceil(maxX+12)),bottom=Math.min(canvas.height,Math.ceil(maxY+12));
  const w=right-x,h=bottom-y;if(w<1||h<1)return;
  const output=document.createElement('canvas');const scale=Math.min(1,600/w,210/h);output.width=Math.max(1,Math.ceil(w*scale));output.height=Math.max(1,Math.ceil(h*scale));
  output.getContext('2d').drawImage(canvas,x,y,w,h,0,0,output.width,output.height);
  const ink=output.toDataURL('image/png');if(!signatureDataValid(ink)){toast('署名画像の保存に失敗しました');return}
  const before=cur.signatures,invalidated=cur.signatureInvalidatedAt;
  cur.signatures={...validSignatures(cur),[key]:{ink,at:new Date().toISOString(),id:p.id,name:p.name,revision:signatureRevision(cur)}};
  if(Object.keys(cur.signatures).length===SIGNING_ROLES.length)delete cur.signatureInvalidatedAt;
  if(!save()){cur.signatures=before;cur.signatureInvalidatedAt=invalidated;return}
  if(LINKED){
   savingSignature=true;const select=$('#signature-person-select'),saveButton=$('#signature-save');select.disabled=saveButton.disabled=true;
   const ok=await linkedCommit(true);savingSignature=false;
   if(!ok){cur.signatures=before;cur.signatureInvalidatedAt=invalidated;linkedDirty=true;linkedStatus('署名保存に失敗。再度保存してください');if(select.isConnected){select.disabled=false;draw()}return}
  }
  const state=signatureState(cur),next=nextSignaturePerson(state.people,state.signed,key);
  render();
  if(next){openSignaturePad(mid,next.key);toast(p.name+' の署名を保存しました。次の署名者に切り替えました')}
  else {openMatch(mid,'sign');toast(state.complete?'全員の署名が完了しました':p.name+' の署名を保存しました。未登録の署名者を確認してください')}
 };
}
function removeSignature(mid,key){
 if(publicMode)return;const m=match(mid);if(!m||!validSignatures(m)[key]||!confirm('この署名を取り消しますか？'))return;
 const before=m.signatures;m.signatures={...before};delete m.signatures[key];
 if(!save()){m.signatures=before;return}render();openMatch(mid,'sign');toast('署名を取り消しました');
}

function openTeamPreview(id){if(!LINKED||!linkedRights.demo||!linkedRights.importRoster)return;if(linkedDirty||linkedSaving)return toast('先に連携データを保存してください');modal('チーム専用試合名簿登録：'+team(id).name,'<iframe id="team-preview-frame" title="チーム専用試合名簿登録画面" src="team.html?v=376&demo=1&team='+encodeURIComponent(id)+'" style="width:100%;height:68vh;border:0;border-radius:9px"></iframe>');}
function saveLinkedManager(ev,form,id){ev.preventDefault();if(!canRoster()||rosterLocked(id))return;team(id).manager=fd(form).manager;finish('監督氏名を保存しました')}
function linkedAssignmentPanel(m){return panel('競技役員管理から取得したアポイント',table(['役割','氏名'],activeRoles(m).map(r=>[e(roleLabel(r)),e(official(m.assign[r])?.name||'未配置')])),'','変更は競技役員管理のアポイント画面で行ってください')}
function linkedStatus(message){if(!LINKED)return;const el=$('#linked-status');if(el)el.textContent=message||(linkedSaving?'保存中…':linkedDirty?'自動保存待ち…':'保存済み');$('#linked-save').disabled=linkedSaving||!linkedDirty;$('#linked-reload').disabled=linkedSaving;document.querySelectorAll('.linked-modal-save').forEach(b=>b.disabled=linkedSaving||!linkedDirty);}
async function linkedCommit(automatic=false){clearTimeout(autoSaveTimer);if(linkedSaving)return false;if(!linkedDirty)return true;linkedSaving=true;document.body.inert=true;linkedStatus();try{await window.parent.TMSBridge.save(tour());linkedDirty=false;linkedStatus('保存完了（速報反映）');if(!automatic)toast('連携データを保存しました');return true}catch(err){linkedStatus('保存できません：'+err.message);toast('保存失敗。再取得前に未保存内容をご確認ください');return false}finally{linkedSaving=false;document.body.inert=false;$('#linked-save').disabled=!linkedDirty;$('#linked-reload').disabled=false;document.querySelectorAll('.linked-modal-save').forEach(b=>b.disabled=!linkedDirty)}}
async function linkedInit(reload=false){if(linkedSaving||linkedLoading)return;if(reload&&linkedDirty&&!confirm('未保存の変更を破棄して最新データを取得しますか？'))return;clearTimeout(autoSaveTimer);linkedLoading=true;try{let ctx=await window.parent.TMSBridge.load();linkedRights=ctx.rights;db={active:ctx.tournament.id,tournaments:[ctx.tournament]};normalizeTournamentData(db);linkedDirty=false;$('#linked-toolbar').hidden=false;$('#view-toggle').hidden=true;document.querySelector('.tournament-actions button').hidden=true;document.querySelector('.sidebar-foot strong').textContent='連携版';document.querySelector('.sidebar-foot small').textContent=ctx.demo?'架空データ・端末内保存':'競技役員管理 / Supabase';document.querySelector('.user-label small').textContent=ctx.demo?'連携デモ':'連携アカウント';page='dashboard';render();linkedStatus(ctx.demo?'デモデータ取得済み':'クラウド取得済み');return true}catch(err){$('#page').innerHTML='<div class="notice">取得できません：'+e(err.message)+'</div>';$('#linked-toolbar').hidden=false;linkedStatus('取得失敗');return false}finally{linkedLoading=false}}
$('#modal').addEventListener('cancel',ev=>{if($('#team-preview-frame')){ev.preventDefault();closeModal()}});
window.tmsHasUnsaved=()=>linkedDirty||linkedSaving||!!$('#team-preview-frame')?.contentWindow?.teamHasUnsaved?.();
if(LINKED)linkedInit();else render();

