'use strict';
// Match-specific starting lineups and first field-entry records.
function hasLineup(m,tid){return Array.isArray(m?.lineups?.[tid])}
function starters(m,tid){return hasLineup(m,tid)?m.lineups[tid]:[]}
function firstEntry(m,tid,pid){
 if(starters(m,tid).includes(pid))return null;
 return sortedEvents(m).find(ev=>ev.type==='SUB'&&ev.team===tid&&ev.player===pid)||null;
}
function matchElapsed(ev){return String(eventMinute(ev))}
function eligibleFirstEntryPlayers(m,tid,editId=null){
 if(!m||![m.a,m.b].includes(tid)||!hasLineup(m,tid))return [];
 const starting=new Set(starters(m,tid)),entered=new Set(m.events.filter(ev=>ev.type==='SUB'&&ev.team===tid&&ev.id!==editId).map(ev=>ev.player));
 return [...matchPlayers(m,tid)].filter(p=>!starting.has(p.id)&&!entered.has(p.id)).sort((a,b)=>a.number-b.number);
}
function entryHint(m,tid,editId=null){
 if(!m)return '';
 if(!hasLineup(m,tid))return '先にこのチームの先発選手を登録してください。 '+btn('先発を登録','openMatch(\''+m.id+'\',\'lineup\')','secondary small-btn').replace('<button ','<button type="button" ');
 const available=eligibleFirstEntryPlayers(m,tid,editId).length;
 return available?'未出場の控え選手 '+available+' 名'+(editId?'（修正対象を含む）':'')+'。':'未出場の控え選手はいません。';
}
function eventPlayerOptions(m,tid,type,selected='',editId=null){
 const eligible=type==='SUB'?eligibleFirstEntryPlayers(m,tid,editId):[...matchPlayers(m,tid)].sort((a,b)=>a.number-b.number);
 return options(eligible.map(p=>({id:p.id,name:'#'+p.number+' '+p.name+' ('+p.position+')'})),selected,eligible.length?'選手を選択':'選択できる選手がいません');
}
function playerRoleText(p){return [p.position==='GK'?'GK':'',p.captain?'C':''].filter(Boolean).join('/')}
function lineupCard(m,tid,teamView=false){
 let t=team(tid),selected=starters(m,tid),roster=[...t.players].sort((a,b)=>a.number-b.number);
 const heading='<div class="lineup-card-head">'+logo(tid)+'<div><h3>'+e(t.name)+'</h3><small>'+roster.length+'名登録 · '+(hasLineup(m,tid)?'先発登録済み':'未登録')+'</small></div><div class="lineup-count"><b id="lineup-count-'+e(tid)+'">'+selected.length+'</b><small> / 11 名</small></div></div>';
 const rows=roster.map(p=>{
  let entry=firstEntry(m,tid,p.id),checked=selected.includes(p.id);
  return '<label class="lineup-player '+(checked?'selected':'')+'"><input type="checkbox" name="starter" value="'+e(p.id)+'" '+(checked?'checked':'')+' onchange="lineupChange(this,\''+tid+'\')"><span class="lineup-num">'+p.number+'</span><span class="lineup-name">'+e(p.name)+'</span><span class="lineup-position">'+e(playerRoleText(p)||p.position)+'</span><span class="lineup-entry">'+(checked?'先発':entry?'初出場 '+e(matchElapsed(entry))+'分':'控え')+'</span></label>'
 }).join('');
 return '<form class="lineup-card" id="lineup-'+e(tid)+'" onsubmit="saveLineup(event,this,\''+m.id+'\',\''+tid+'\','+String(teamView)+');return false">'+heading+'<div class="lineup-player-head"><span>先発</span><span>背番号</span><span>氏名</span><span>区分</span><span>出場状況</span></div><div class="lineup-players">'+(rows||empty('選手名簿が未登録です'))+'</div><div class="lineup-card-foot"><span>チェックした選手が公式試合記録の先発欄に反映されます。</span><button type="submit" class="primary" '+(!roster.length?'disabled':'')+'>先発選手を登録</button></div></form>'
}
function lineupPanel(m,onlyTid=null,teamView=false){
 if(LINKED)return linkedMatchPanel(m,onlyTid,teamView);
 return '<div class="lineup-intro"><strong>試合ごとのスターティングメンバー</strong><span>各チーム11名まで選択できます。登録後、途中出場選手の初出場時刻を記録します。</span></div><div class="lineup-workspace '+(onlyTid?'single-lineup':'')+'">'+(onlyTid?[onlyTid]:[m.a,m.b]).map(tid=>lineupCard(m,tid,teamView)).join('')+'</div>';
}
function lineupChange(el,tid){
 let f=$('#lineup-'+tid),checked=f.querySelectorAll('input[name=starter]:checked');
 if(checked.length>11){el.checked=false;toast('先発は11名までです')}
 for(const label of f.querySelectorAll('.lineup-player')){let ch=label.querySelector('input');label.classList.toggle('selected',ch.checked);const text=label.querySelector('.lineup-entry');if(ch.checked)text.textContent='先発';else{let entry=firstEntry(match(currentMatch),tid,ch.value);text.textContent=entry?'初出場 '+matchElapsed(entry)+'分':'控え'}}
 $('#lineup-count-'+tid).textContent=String(f.querySelectorAll('input[name=starter]:checked').length);
}
function saveLineup(ev,form,mid,tid,teamView=false){
 ev.preventDefault();if(publicMode)return;const m=match(mid);
 const selected=[...form.querySelectorAll('input[name=starter]:checked')].map(x=>x.value);
 if(!m||![m.a,m.b].includes(tid)||selected.length<1||selected.length>11||selected.some(id=>!playerById(tid,id))){toast('先発選手を1〜11名選択してください');return}
 if(selected.some(id=>m.events.some(ev=>ev.type==='SUB'&&ev.team===tid&&ev.player===id))){toast('初出場記録がある選手は先発に変更できません。先に記録を修正してください。');return}
 m.lineups=m.lineups||{};m.lineups[tid]=selected;m.published=false;save();render();
 if(teamView)openTeamLineup(mid,tid);else openMatch(mid,'lineup');
 toast(team(tid).name+' の先発選手を登録しました');
}
function openTeamLineupChooser(tid){
 if(publicMode)return;
 const t=team(tid),ms=sortedMatches().filter(m=>[m.a,m.b].includes(tid));
 modal(t.name+' 先発登録','<p class="modal-info">試合名簿を登録する試合を選んでください。</p><div class="team-match-list">'+(ms.map(m=>'<div class="file-row"><div><b>M'+m.no+'　'+e(team(m.a===tid?m.b:m.a).name)+' 戦</b><small>'+e(dateShort(m.date)+' '+m.time)+'　'+(hasLineup(m,tid)?'先発登録済み':'未登録')+'</small></div>'+btn('先発登録','openTeamLineup(\''+m.id+'\',\''+tid+'\')','primary small-btn')+'</div>').join('')||empty('登録済みの試合がありません'))+'</div>');
}
function openTeamLineup(mid,tid){
 if(publicMode)return;const m=match(mid);if(!m||![m.a,m.b].includes(tid))return;currentMatch=mid;
 modal('チーム試合名簿登録','<p class="modal-info">M'+m.no+'　'+e(team(m.a).name)+' vs '+e(team(m.b).name)+'　'+e(dateShort(m.date)+' '+m.time)+'</p>'+lineupPanel(m,tid,true)+'<div class="dialog-actions">'+btn('試合選択に戻る','openTeamLineupChooser(\''+tid+'\')','secondary')+'</div>');if(LINKED)bindLinkedMatchForms(m);
}

// Match-specific official roles and video official system.
function roleCandidates(m,role){
 const expect=role.replace(/ [12]$/,'');
 return tour().officials.filter(activeOfficial).sort((a,b)=>(b.role===expect?1:0)-(a.role===expect?1:0)||a.name.localeCompare(b.name,'ja')).map(o=>({id:o.id,name:o.name+' ('+o.role+')'}));
}
function assignmentField(m,r){
 return field(roleLabel(r),'<select name="'+e(r)+'">'+options(roleCandidates(m,r),m.assign[r]||'','未配置')+'</select>');
}
function assignmentPanel(m){
 const video=m.videoMode||'none';
 const groups=[['SU',['SU 1','SU 2']],['VU',['VU']]];
 return '<form id="assignment-form" onsubmit="saveAssignments(event,this,\''+m.id+'\');return false"><h3 class="modal-subhead">試合担当役員</h3><div class="field-grid">'+BASE_ROLE.map(r=>assignmentField(m,r)).join('')+'</div><hr class="form-divider"><h3 class="modal-subhead">ビデオ関連役員</h3>'+field('運用方式','<select id="video-mode" name="videoMode" onchange="toggleVideoFields(this.value)">'+options([{id:'none',name:'配置なし'},{id:'SU',name:'SU方式（2名）'},{id:'VU',name:'VU方式（1名）'}],video,null)+'</select>',true)+
 groups.map(([key,rs])=>'<div class="field-grid video-role-fields" id="video-'+key+'" '+(video!==key?'hidden':'')+'>'+rs.map(r=>assignmentField(m,r)).join('')+'</div>').join('')+
 (m.legacyVideo?'<p class="notice">旧様式のSU/VU担当：'+e(official(m.legacyVideo)?.name||'未設定')+'。新しい運用方式と担当者を選び直してください。</p>':'')+
 '<p class="stat-note">SU・VUのいずれか一方を選択してください。同じ役員の重複配置はできません。</p><div class="dialog-actions"><button class="primary" type="submit">配置を保存</button></div></form>';
}
function toggleVideoFields(value){
 for(const k of ['SU','VU']){const g=$('#video-'+k);if(!g)continue;g.hidden=k!==value;for(const el of g.querySelectorAll('select'))el.disabled=g.hidden}
}
function assignedName(m,role){return official(m.assign?.[role])?.name||''}

// Official report, modeled on supplied 2027 quarter-format form. Every record
// is rendered from live data; tables can grow and continue onto later pages.
function reportTable(head,body,cls=''){
 return '<table class="report-table '+cls+'"><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function reportPlayerCard(m,tid,p){
 if(!p)return ['','','','','','',''];
 const starting=starters(m,tid).includes(p.id),entry=firstEntry(m,tid,p.id);
 const cards=type=>sortedEvents(m).filter(x=>x.type===type&&x.team===tid&&x.player===p.id).map(x=>e(matchElapsed(x))).join('<br>');
 return [p.dnp===true?'<span class="report-dnp">DNP</span>':starting?'<span class="report-check">✓</span>':entry?e(matchElapsed(entry)):'',String(p.number),e(p.name),e(playerRoleText(p)),cards('GC'),cards('YC'),cards('RC')];
}
function reportRosterValues(m,tid,p){
 const r=reportPlayerCard(m,tid,p);
 return [r[0],r[1],'<span class="report-player-name">'+r[2]+'</span><span class="report-player-role">'+r[3]+'</span>',r[4],r[5],r[6]];
}
function reportRosters(m,maxRows){
 const ap=[...matchRosterPlayers(m,m.a)].sort((a,b)=>a.number-b.number),bp=[...matchRosterPlayers(m,m.b)].sort((a,b)=>a.number-b.number);
 const widths=[3,3,14,3,3,3],heads=['時間','背番号','氏　　名 (GK/C)','G','Y','R'];
 const cols='<colgroup>'+widths.map(w=>'<col style="width:'+w/59*100+'%">').join('')+'<col style="width:'+100/59+'%">'+widths.map(w=>'<col style="width:'+w/59*100+'%">').join('')+'</colgroup>';
 const head=()=>heads.map((v,i)=>'<th class="'+(i>=3?'report-card-'+['g','y','r'][i-3]:'')+'">'+v+'</th>').join('');
 const cells=(tid,p)=>reportRosterValues(m,tid,p).map((v,i)=>'<td class="'+(i===2?'report-roster-name':'')+'">'+v+'</td>').join('');
 const rows=Array.from({length:maxRows},(_,i)=>'<tr>'+cells(m.a,ap[i])+'<td class="report-roster-index">'+(i+1)+'</td>'+cells(m.b,bp[i])+'</tr>').join('');
 return '<table class="report-table official-rosters">'+cols+'<thead><tr>'+head()+'<th class="report-roster-index"></th>'+head()+'</tr></thead><tbody>'+rows+'</tbody></table>';
}
function reportOfficialBlocks(m,includeSignatures=true){
 const labels=[['監　　督','アンパイア','スコアリング ジャッジ','テクニカルオフィサー'],['監　　督','アンパイア','タイミング ジャッジ','リザーブ アンパイア']];
 const names=[[matchManager(m,m.a),assignedName(m,'UMP 1'),assignedName(m,'JG 1'),assignedName(m,'TO')],[matchManager(m,m.b),assignedName(m,'UMP 2'),assignedName(m,'JG 2'),assignedName(m,'RUMP')]];
 const keys=[['manager-a','ump-1','jg-1','to'],['manager-b','ump-2','jg-2','rump']];
 const signed=includeSignatures?validSignatures(m):{};
 return '<section class="report-official-blocks keep-together">'+labels.map((ls,i)=>'<div class="report-official-side">'+ls.map((label,j)=>'<div class="report-official-box"><span>'+e(label)+'</span><b>'+e(names[i][j])+'</b>'+(signed[keys[i][j]]?signatureImage(signed[keys[i][j]].ink,'report-signature-ink'):'')+'</div>').join('')+'</div>').join('')+'</section>';
}
function videoOfficialRemark(m){
 if(m.videoMode==='SU')return 'SU:'+['SU 1','SU 2'].map(r=>assignedName(m,r)||'未配置').join('、');
 if(m.videoMode==='VU')return 'VU:'+(assignedName(m,'VU')||'未配置');
 return '';
}
function quarterScores(m){
 let a=[0,0,0,0],b=[0,0,0,0];for(const ev of sortedEvents(m)){if(!isGoal(ev.type))continue;const q=eventParts(ev).quarter;if(q>=1&&q<=4){if(ev.team===m.a)a[q-1]++;else if(ev.team===m.b)b[q-1]++}}return {a,b};
}
function goalRows(m){
 let a=0,b=0;return sortedEvents(m).filter(ev=>isGoal(ev.type)).map(ev=>{
 if(ev.team===m.a)a++;else if(ev.team===m.b)b++;
 const p=playerById(ev.team,ev.player,m);return [e(team(ev.team).short),e(matchElapsed(ev)),e(p?.number??''),e(ev.type),a+' − '+b]
 });
}
function reportGoalGrid(m){
 const goals=goalRows(m),blocks=Math.max(1,Math.ceil(goals.length/15)),headers=['チーム','時間','№','種類','得点'],widths=[5,3,3,3,5];let out='';
 for(let block=0;block<blocks;block++){
 const start=block*15,rows=block===0?5:Math.min(5,goals.length-start);
 const gap='<col style="width:'+100/59+'%">',gCols=widths.map(w=>'<col style="width:'+w/59*100+'%">').join('');
 const colgroup='<colgroup>'+[gCols,gCols,gCols].join(gap)+'</colgroup>';
 const head='<thead><tr>'+Array.from({length:3},()=>headers.map(h=>'<th>'+h+'</th>').join('')).join('<th class="report-goal-gap"></th>')+'</tr></thead>';
 const tbody='<tbody>'+Array.from({length:rows},(_,r)=>'<tr>'+Array.from({length:3},(_,g)=>{
   const idx=start+g*5+r,values=goals[idx]||['','','','','－'];return values.map((v,i)=>'<td '+(i===0?'data-goal-slot="'+(idx+1)+'"':'')+'>'+v+'</td>').join('')
 }).join('<td class="report-goal-gap"></td>')+'</tr>').join('')+'</tbody>';
 out+='<table class="report-table report-goal-grid">'+colgroup+head+tbody+'</table>';
 }
 return out;
}
function reportWarnings(m){
 const result=[];if(LINKED){for(const tid of [m.a,m.b])if(!matchSheet(m,tid))result.push(team(tid).name+'の試合名簿が未登録')}if(!hasLineup(m,m.a))result.push(team(m.a).name+'の先発選手が未登録');if(!hasLineup(m,m.b))result.push(team(m.b).name+'の先発選手が未登録');
 if(!assignmentComplete(m))result.push('競技役員に未配置の欄があります');
 const scores=quarterScores(m);if(scores.a.reduce((a,b)=>a+b,0)!==m.home||scores.b.reduce((a,b)=>a+b,0)!==m.away)result.push('得点記録の合計と試合結果が一致していません');
 if(soAttempts(m).length&&m.home!==m.away)result.push('SO戦の通常得点を確認してください');
 if(soAttempts(m).length&&m.status==='done'&&soScores(m).a===soScores(m).b)result.push('SO得点が同点のため結果を確認してください');
 if(m.status!=='done')result.push('試合は終了していません');
 return result;
}
function reportHeadingCell(label,value){return '<div class="report-meta-cell"><small>'+e(label)+'</small><b>'+e(value||'')+'</b></div>'}
function reportTeamBox(t,side){return '<div class="report-team-title report-team-'+side+'"><small>チーム名</small><div class="report-team-name"><strong>'+e(t.name)+'</strong><b>'+e(t.short)+'</b></div></div>'}
function reportScoreBox(m,scores,hasSO,so){
 const playing=m.status!=='wait',qrows=[0,1,2,3].map(i=>'<tr><td>'+(playing?scores.a[i]:'')+'</td><th>'+(i+1)+' Q</th><td>'+(playing?scores.b[i]:'')+'</td></tr>').join('')+(hasSO?'<tr><td>'+so.a+'</td><th>SO</th><td>'+so.b+'</td></tr>':'');
 return '<div class="report-score-box"><strong class="report-total-a">'+(playing?m.home:'')+'</strong><table class="report-qscore"><tbody>'+qrows+'</tbody></table><strong class="report-total-b">'+(playing?m.away:'')+'</strong></div>';
}
function officialReportHTML(m,includeSignatures=true){
 const a=team(m.a),b=team(m.b),scores=quarterScores(m),maxRoster=rosterLimit(),goals=goalRows(m);
 const goalTable=reportGoalGrid(m),so=soScores(m),hasSO=soAttempts(m).length>0;
 // Printed remarks contain video officials and deliberately entered special remarks only.
 const video=videoOfficialRemark(m),manual=String(m.note||'').trim();
 // Center the original-size form on A4; additions consume the otherwise blank
 // top/bottom margin. Long/overflow records continue without shrinking type.
 const extraRows=Math.max(0,maxRoster-22),extraGoals=Math.max(0,goals.length-15);
 const extraGoalPt=Math.ceil(extraGoals/15)*11.55+(Math.floor(extraGoals/15)*5+Math.min(5,extraGoals%15))*11.55+Math.ceil(extraGoals/15)*3;
 const soRounds=hasSO?Math.max(1,Math.ceil(Math.max(soTeamAttempts(m,m.a).length,soTeamAttempts(m,m.b).length)/15)):0;
 const extraNotes=Math.max(0,Math.ceil((manual.length+video.length)/70)-2)*9;
 const additions=extraRows*11.55+extraGoalPt+(hasSO?108:0)+Math.max(0,soRounds-1)*92+extraNotes;
 const topPt=Math.max(0,Math.min(88-additions/2,137-additions));
 const noteLines=[video,manual].filter(Boolean);
 return '<article class="official-report report-jha-layout'+(hasSO?' report-with-so':'')+'" style="--report-top:'+topPt.toFixed(1)+'pt"><header class="report-title"><div class="report-title-center"><h1>公　式　試　合　記　録</h1><div class="report-tournament">'+e(tour().name)+'</div><span>'+e(m.status==='done'?'':STAT[m.status][0]+'（途中記録）')+'</span></div><div class="report-jha-mark"><img src="jha-form-logo.png" alt="JAPAN HOCKEY"><div>公益社団法人<br>日本ホッケー協会</div></div></header>'+
 '<div class="report-meta">'+reportHeadingCell('試合番号',String(m.no))+reportHeadingCell('試合日',dateFull(m.date))+reportHeadingCell('開始時間',m.time)+reportHeadingCell('種別/プール/回戦',tour().category+' '+m.group)+reportHeadingCell('試 合 会 場',LINKED?m.pitch:tour().venue+' '+m.pitch)+'</div>'+
 '<div class="report-score-row">'+reportTeamBox(a,'a')+reportScoreBox(m,scores,hasSO,so)+reportTeamBox(b,'b')+'</div>'+
 reportRosters(m,maxRoster)+reportOfficialBlocks(m,includeSignatures)+reportParticipatingStaff(m)+
 '<section class="report-section report-goals"><h2>得点　<span>【種類： FG＝フィールドゴール　PC＝ペナルティコーナー　PS＝ペナルティストローク】</span></h2>'+goalTable+'</section>'+
 '<section class="report-section report-remarks"><div class="report-note"><span class="report-note-label">特記事項：</span>'+noteLines.map(x=>'<div>'+e(x).replace(/\n/g,'<br>')+'</div>').join('')+'</div></section>'+
 (hasSO?reportShootout(m):'')+'<footer class="report-footer">MATCHREPORT_Q（試作版）</footer></article>';
}
function officialReportPanel(m){
 let warnings=reportWarnings(m);
 return '<div class="report-toolbar">'+btn('PDF保存／印刷','printOfficialReport(\''+m.id+'\')','primary')+btn('署名（'+e(signatureSummary(m))+'）','openMatch(\''+m.id+'\',\'sign\')','secondary')+'<span>A4縦1ページに自動調整します。印刷画面で「PDFに保存」を選択してください。得点・SO戦などで行数が多い場合は全体を縮小します。</span></div>'+
 (warnings.length?'<div class="notice report-preview-notice">'+warnings.map(e).join('　／　')+'</div>':'')+officialReportHTML(m);
}
// Fit the existing report geometry within one A4 print area. If the content
// grows, remove surplus vertical whitespace first, then scale uniformly.
// Measuring the actual rendered content also handles long names, notes,
// signatures and multiple goal/SO tables without editing signed report data.
function fitReportToPage(root){
 const sheet=root.querySelector('.official-report');
 if(!sheet)return {scale:1};
 const pageWidth=root.clientWidth,pageHeight=root.clientHeight;
 const contentWidth=Math.max(sheet.offsetWidth,sheet.scrollWidth);
 const contentHeight=Math.max(sheet.offsetHeight,sheet.scrollHeight);
 if(!pageWidth||!pageHeight||!contentWidth||!contentHeight)return {scale:1};
 const reserve=16; // 4 mm spare inside the printable area for rounding / print rendering.
 const scale=Math.min(1,(pageHeight-reserve)/contentHeight,(pageWidth-reserve)/contentWidth);
 const naturalTop=(parseFloat(getComputedStyle(sheet).getPropertyValue('--report-top'))||0)*4/3;
 const top=Math.max(0,Math.min(naturalTop,(pageHeight-reserve-contentHeight*scale)/2));
 const left=Math.max(0,(pageWidth-contentWidth*scale)/2);
 root.style.setProperty('--report-fit-scale',String(scale));
 root.style.setProperty('--report-fit-top',top+'px');
 root.style.setProperty('--report-fit-left',left+'px');
 return {scale,top,left,contentHeight,contentWidth,pageHeight,pageWidth};
}
async function printOfficialReport(mid){
 if(publicMode)return;const m=match(mid);if(!m)return;
 const root=$('#print-report-root');if(root.classList.contains('fit-report'))return;
 root.innerHTML=officialReportHTML(m);root.classList.add('fit-report');
 // Measure at the final unscaled paper-width layout and wait for the images.
 await Promise.allSettled([...root.querySelectorAll('img')].map(img=>img.decode?img.decode():Promise.resolve()));
 if(document.fonts?.ready)try{await document.fonts.ready}catch{}
 fitReportToPage(root);
 const previous=document.title;document.title='公式試合記録_M'+m.no+'_'+team(m.a).short+'_'+team(m.b).short;
 document.body.classList.add('printing-report');const dialog=$('#modal'),wasOpen=dialog.open;if(wasOpen)dialog.close();
 const refit=()=>fitReportToPage(root);
 const cleanup=()=>{document.body.classList.remove('printing-report');root.classList.remove('fit-report');for(const prop of ['--report-fit-scale','--report-fit-top','--report-fit-left'])root.style.removeProperty(prop);root.innerHTML='';document.title=previous;if(wasOpen&&!dialog.open)dialog.showModal();window.removeEventListener('beforeprint',refit);window.removeEventListener('afterprint',cleanup)};
 window.addEventListener('beforeprint',refit);window.addEventListener('afterprint',cleanup,{once:true});
 try{window.print()}catch(err){cleanup();toast('PDFの印刷画面を開けませんでした')}
}

function reportParticipatingStaff(m){if(!LINKED)return '';const rows=[m.a,m.b].map(tid=>(matchSheet(m,tid)?.staff||[]).filter(s=>s.role!=='監督'));if(!rows.some(x=>x.length))return '';return '<section class="report-participating-staff">'+rows.map((xs,i)=>'<div><b>'+e(team(i?m.b:m.a).name)+' 参加スタッフ：</b>'+xs.map(s=>e(s.role+' '+s.name+(s.roleDetail?'（'+s.roleDetail+'）':''))).join('、')+'</div>').join('')+'</section>'}
function linkedMatchPanel(m,onlyTid=null,teamView=false){return '<div class="lineup-intro"><strong>試合ごとの出場選手・先発・参加スタッフ</strong><span>大会名簿から出場選手 '+rosterLimit()+' 名まで・先発11名までと参加スタッフを指定します。</span></div><div class="lineup-workspace '+(onlyTid?'single-lineup':'')+'">'+(onlyTid?[onlyTid]:[m.a,m.b]).map(tid=>'<form class="lineup-card" data-match-side="'+e(tid)+'"><h3>'+e(team(tid).name)+'</h3>'+MatchSelection.html(team(tid),{sheet:matchSheet(m,tid),lineup:starters(m,tid)},rosterLimit(),RosterCore.started(m))+'</form>').join('')+'</div>'}
function bindLinkedMatchForms(m){document.querySelectorAll('[data-match-side]').forEach(f=>{const tid=f.dataset.matchSide;MatchSelection.bind(f,team(tid),rosterLimit(),()=>{},toast);f.onsubmit=ev=>{ev.preventDefault();if(RosterCore.started(m))return toast('記録開始済みです');try{const v=MatchSelection.values(f),sh=RosterCore.build(team(tid),v.players,v.starts,v.staff,rosterLimit(),v.dnp);m.sheets={...m.sheets,[tid]:sh};m.lineups={...m.lineups,[tid]:v.starts};m.published=false;save();render();openMatch(m.id,'lineup');toast(team(tid).name+' の試合名簿を登録しました。連携データを保存してください。')}catch(err){toast(err.message)}}})}
