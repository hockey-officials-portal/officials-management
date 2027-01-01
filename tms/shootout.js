'use strict';
// Shoot-out attempts are independent of the regulation-time goal score.
function soAttempts(m){return Array.isArray(m?.shootout?.attempts)?m.shootout.attempts:[]}
function soTeamAttempts(m,tid){return soAttempts(m).filter(x=>x.team===tid)}
function otherTeam(m,tid){return tid===m.a?m.b:m.a}
function soScores(m){return {a:soTeamAttempts(m,m.a).filter(x=>x.result==='goal').length,b:soTeamAttempts(m,m.b).filter(x=>x.result==='goal').length}}
function soResultText(result){return result==='goal'?'○':result==='miss'?'×':''}
function soFirst(m){return [m.a,m.b].includes(m.shootout?.firstTeam)?m.shootout.firstTeam:(soAttempts(m)[0]?.team||'')}
// Derive the completion status from the recorded chronological attempts.
function soOutcome(m){
 const attempts=soAttempts(m),counts={a:0,b:0},score={a:0,b:0};
 let phase='regular',winner='',decidedAt=0;
 for(let i=0;i<attempts.length;i++){
  const x=attempts[i],side=x.team===m.a?'a':x.team===m.b?'b':null;
  if(!side||!['goal','miss'].includes(x.result))continue;
  counts[side]++; if(x.result==='goal')score[side]++;
  if(!winner){
   if(phase==='regular'&&counts.a<=5&&counts.b<=5){
    if(score.a-score.b>5-counts.b)winner=m.a;
    else if(score.b-score.a>5-counts.a)winner=m.b;
    else if(counts.a===5&&counts.b===5)phase='sudden';
   }else if(phase==='sudden'&&counts.a===counts.b&&score.a!==score.b){
    winner=score.a>score.b?m.a:m.b;
   }
   if(winner)decidedAt=i+1;
  }
 }
 return {winner,decidedAt,phase,counts,score,extra:!!winner&&attempts.length>decidedAt};
}
function soScoreBadge(m){
 if(!soAttempts(m).length)return '';
 const s=soScores(m),state=soOutcome(m);
 return '<small class="so-score-badge">SO '+s.a+' – '+s.b+(state.winner?' · 終了':state.phase==='sudden'?' · SD':'')+'</small>';
}
let soEditId=null;
function soNextTeam(m){
 const attempts=soAttempts(m),a=soTeamAttempts(m,m.a).length,b=soTeamAttempts(m,m.b).length;
 if(a!==b)return a<b?m.a:m.b;
 if(!attempts.length)return soFirst(m)||m.a;
 // Reverse the starting team at each five-attempt series.
 if(a%5===0)return otherTeam(m,attempts[attempts.length-10]?.team||soFirst(m)||m.a);
 const start=attempts[Math.floor(a/5)*10];
 return start?.team||otherTeam(m,attempts.at(-1).team);
}
function soStatusPanel(m,state){
 const {winner,phase,counts,score,extra}=state;
 if(winner)return '<div class="so-final-banner" role="status"><div class="so-final-icon" aria-hidden="true">✓</div><div><strong>SO戦終了</strong><b>'+e(team(winner).name)+' の勝利</b><span>'+(extra?'記録上のSO得点':'最終SO得点')+'　'+score.a+' : '+score.b+'</span>'+(extra?'<span class="so-extra-warning">決着後の記録が残っています。記録を確認・修正してください。</span>':'')+'</div></div>';
 if(!soAttempts(m).length)return '';
 if(phase==='sudden')return '<div class="so-phase-banner sudden" role="status"><b>サドンデス</b><span>同じ回数を実施して得点差がついた時点で終了します。</span></div>';
 return '<div class="so-phase-banner" role="status"><b>SO戦進行中</b><span>残り：'+e(team(m.a).name)+' '+Math.max(0,5-counts.a)+'本 ／ '+e(team(m.b).name)+' '+Math.max(0,5-counts.b)+'本</span></div>';
}
// Pick the previous defender for the defending team; if not yet recorded,
// suggest the sole registered GK. A suggestion is always editable.
function soDefaultDefender(m,attackTid,excludeId=null){
 const defTid=otherTeam(m,attackTid);
 const prior=[...soAttempts(m)].reverse().find(x=>x.id!==excludeId&&x.team===attackTid&&playerById(defTid,x.defender,m));
 if(prior)return playerById(defTid,prior.defender,m).number;
 const keepers=matchPlayers(m,defTid).filter(p=>p.position==='GK');
 return keepers.length===1?keepers[0].number:'';
}
function soNumberField(id,name,label,tid,value){
 const feedback=eventNumberFeedback(tid,value);
 return '<div class="field so-number-field"><label for="'+id+'">'+e(label)+'</label><input id="'+id+'" name="'+name+'" '+numericAttrs(1,99)+' placeholder="背番号" value="'+e(value)+'" required oninput="updateSONumberFeedback()"><small id="'+id+'-feedback" class="event-player-feedback'+(feedback.invalid?' invalid':'')+'" aria-live="polite">'+e(feedback.text)+'</small></div>';
}
function shootoutPanel(m,rec){
 const attempts=soAttempts(m),s=soScores(m),edit=rec&&attempts.find(x=>x.id===soEditId),first=soFirst(m),outcome=soOutcome(m),phaseBanner=soStatusPanel(m,outcome);
 const tid=edit?.team||soNextTeam(m),def=otherTeam(m,tid);
 const count=edit?attempts.slice(0,attempts.indexOf(edit)+1).filter(x=>x.team===tid).length:soTeamAttempts(m,tid).length+1;
 const attacker=edit?playerById(tid,edit.attacker)?.number??'':'',defender=edit?playerById(def,edit.defender)?.number??'':soDefaultDefender(m,tid);
 const note=(!rec?'':m.home!==m.away?'<p class="notice">通常の得点が同点ではありません。大会方式・試合結果を確認してください。</p>':'');
 const rows=attempts.map((x,i)=>{
  const at=playerById(x.team,x.attacker,m),de=playerById(otherTeam(m,x.team),x.defender,m);
  const round=attempts.slice(0,i+1).filter(a=>a.team===x.team).length;
  return [String(i+1),e(team(x.team).short)+'<small class="so-round">'+round+'回目</small>',e(at?'#'+at.number+' '+at.name:'未記録'),'<b class="so-mark '+(x.result==='goal'?'so-success':'so-miss')+'">'+soResultText(x.result)+'</b>',e(de?'#'+de.number+' '+de.name:'未記録'),e(x.note||''),...(rec?[btn('修正','editSO(\''+m.id+'\',\''+x.id+'\')','secondary small-btn')+' '+btn('削除','deleteSO(\''+m.id+'\',\''+x.id+'\')','danger small-btn')]:[])];
 });
 const scoreboard='<div class="so-scoreboard"><div>'+logo(m.a)+'<b>'+e(team(m.a).name)+'</b><small>'+soTeamAttempts(m,m.a).length+' 回</small></div><strong>'+s.a+' : '+s.b+'<small>SO得点</small></strong><div>'+logo(m.b)+'<b>'+e(team(m.b).name)+'</b><small>'+soTeamAttempts(m,m.b).length+' 回</small></div></div>';
 const history='<div class="so-history"><h3>SO戦の記録</h3>'+(rows.length?table(['順','攻撃チーム','攻撃者','結果','守備者','備考',...(rec?['操作']:[])],rows,'so-history-table'):empty('SO戦の記録はありません'))+'</div>';
 if(!rec)return scoreboard+phaseBanner+history;
 if(outcome.winner&&!edit)return '<div class="so-workspace">'+scoreboard+phaseBanner+note+'<p class="stat-note">SO戦の新規入力は終了しました。誤りがあれば記録一覧から修正・削除できます。試合結果の確定・公開は「試合記録」で行います。</p>'+history+'</div>';
 const title=edit?'SO記録を修正':'SOを記録';
 const firstLabel=attempts.length&&first?'<span class="so-first-label">先攻：'+e(team(first).name)+'</span>':'';
 const heading='<div class="so-entry-context"><div><span id="so-attempt-label">'+(edit?'記録の修正':'次の攻撃')+'</span><strong id="so-next-label">'+e(team(tid).name)+'　'+count+'回目</strong></div>'+firstLabel+'</div>';
 const form='<div class="live-entry so-quick-entry"><div class="live-section-title"><h3>'+title+'</h3>'+(edit?btn('取消','cancelSOEdit(\''+m.id+'\')','secondary small-btn'):'')+'</div>'+heading+'<form id="so-form" onsubmit="saveSO(event,this,\''+m.id+'\');return false"><div class="field-grid">'+
 teamRadioField(m,tid,{id:'so-team',label:attempts.length?'攻撃チーム':'最初の先攻チーム',change:'refreshSOPlayers(this.value)'})+
 soNumberField('so-attacker','attackerNumber','攻撃者の背番号',tid,attacker)+
 soNumberField('so-defender','defenderNumber','守備者の背番号',def,defender)+
 '<small id="so-defender-hint" class="so-defender-hint full">守備：'+e(team(def).name)+'（前回の守備者または登録GKを初期表示）</small>'+
 '<details class="so-optional-note full" '+(edit?.note?'open':'')+'><summary>備考（PS等・任意）</summary><textarea name="note" aria-label="備考（PS等）" rows="2" maxlength="200" placeholder="PSがあった場合など">'+e(edit?.note||'')+'</textarea></details>'+
 '</div><input type="hidden" name="result" value=""><div class="so-result-actions"><button type="button" class="so-result-button so-goal-button'+(edit?.result==='goal'?' old-result':'')+'" onclick="commitSOResult(this.form,\'goal\')"><b>○</b><span>ゴールイン</span></button><button type="button" class="so-result-button so-miss-button'+(edit?.result==='miss'?' old-result':'')+'" onclick="commitSOResult(this.form,\'miss\')"><b>×</b><span>ノーゴール</span></button></div><p class="stat-note live-footnote">結果ボタンを押すと'+(edit?'修正内容を保存します。':'記録し、次の攻撃チームに切り替わります。攻撃順は必要に応じて変更できます。')+'</p></form></div>';
 return '<div class="so-workspace">'+scoreboard+phaseBanner+note+'<div class="so-content">'+form+history+'</div></div>';
}
function currentSOTeam(){return $('#so-form')?.elements.namedItem('team')?.value||''}
function updateSONumberFeedback(){
 const m=match(currentMatch),tid=currentSOTeam();
 if(!m||![m.a,m.b].includes(tid))return;
 for(const [id,owner] of [['so-attacker',tid],['so-defender',otherTeam(m,tid)]]){
  const input=$('#'+id),hint=$('#'+id+'-feedback'),feedback=eventNumberFeedback(owner,input.value);
  hint.textContent=feedback.text;hint.classList.toggle('invalid',feedback.invalid);input.setAttribute('aria-invalid',String(feedback.invalid));
 }
}
function refreshSOPlayers(tid){
 const m=match(currentMatch);if(!m||![m.a,m.b].includes(tid))return;
 const edit=soAttempts(m).find(x=>x.id===soEditId),def=otherTeam(m,tid);
 $('#so-attacker').value='';$('#so-defender').value=soDefaultDefender(m,tid,edit?.id);
 const n=edit?soAttempts(m).slice(0,soAttempts(m).indexOf(edit)).filter(x=>x.team===tid).length+1:soTeamAttempts(m,tid).length+1;
 $('#so-next-label').textContent=team(tid).name+'　'+n+'回目';
 $('#so-defender-hint').textContent='守備：'+team(def).name+'（前回の守備者または登録GKを初期表示）';
 updateSONumberFeedback();
}
function commitSOResult(form,result){
 if(!form||!['goal','miss'].includes(result)||!form.reportValidity())return;
 form.elements.namedItem('result').value=result;
 form.requestSubmit();
 // Validation may reject a roster number. Never leave a result armed for Enter.
 form.elements.namedItem('result').value='';
}
function saveSO(ev,form,mid){
 ev.preventDefault();if(publicMode)return;const m=match(mid),v=fd(form);
 if(!m||![m.a,m.b].includes(v.team))return;if(!matchReady(m))return toast('先に両チームの試合名簿を登録してください');
 const attacker=playerByNumber(v.team,v.attackerNumber),defender=playerByNumber(otherTeam(m,v.team),v.defenderNumber);
 if(!attacker||!defender){toast('攻撃者と守備者の登録済み背番号を入力してください');return}
 if(!['goal','miss'].includes(v.result)){toast('ゴールインまたはノーゴールの結果ボタンを押してください');return}
 const attempts=soAttempts(m),old=attempts.find(x=>x.id===soEditId);
 if(!old){
  if(soOutcome(m).winner){toast('SO戦は終了しています。修正は記録一覧から行ってください');return}
  const a=soTeamAttempts(m,m.a).length,b=soTeamAttempts(m,m.b).length;
  if(a!==b&&v.team!==(a<b?m.a:m.b)){toast('攻撃回数を確認してください。次は相手チームの攻撃です');return}
 }
 const recorder=old?Object.fromEntries(['recorderId','recorderName','recorderRole'].filter(k=>old[k]!==undefined).map(k=>[k,old[k]])):{};
 const data={id:old?.id||uid(),team:v.team,attacker:attacker.id,defender:defender.id,result:v.result,note:String(v.note||'').trim(),...recorder,recordedAt:old?.recordedAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
 m.shootout=m.shootout||{attempts:[]};
 if(!attempts.length||old&&attempts[0]?.id===old.id)m.shootout.firstTeam=v.team;
 if(old)m.shootout.attempts=attempts.map(x=>x.id===old.id?data:x);else m.shootout.attempts.push(data);
 if(m.status==='wait')m.status='live';m.published=false;soEditId=null;save();render();openMatch(mid,'so');const outcome=soOutcome(m);if(!old&&!outcome.winner)$('#so-attacker')?.focus();toast(old?'SO記録を修正しました':outcome.winner?'SO戦終了：'+team(outcome.winner).name+'の勝利':'SOを記録しました');
}
function editSO(mid,id){soEditId=id;openMatch(mid,'so');$('#so-form')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
function cancelSOEdit(mid){soEditId=null;openMatch(mid,'so')}
function deleteSO(mid,id){if(publicMode)return;const m=match(mid);if(!m||!confirm('このSO記録を削除しますか？'))return;const attempts=soAttempts(m);m.shootout.attempts=attempts.filter(x=>x.id!==id);if(attempts[0]?.id===id&&m.shootout.attempts.length)m.shootout.firstTeam=m.shootout.attempts[0].team;if(soEditId===id)soEditId=null;m.published=false;save();render();openMatch(mid,'so');toast('SO記録を削除しました')}

// The official form uses each team's attempts across columns, with opponent
// defender numbers under that team's attackers. Start with 15 attempt columns.
function reportShootout(m){
 const byTeam=[soTeamAttempts(m,m.a),soTeamAttempts(m,m.b)],has=soAttempts(m).length>0,first=soFirst(m),score=soScores(m),max=Math.max(15,...byTeam.map(x=>x.length));let html='';
 const psNotes=soAttempts(m).map((x,i)=>({x,i})).filter(({x})=>x.note).map(({x,i})=>e(team(x.team).short)+' '+(soAttempts(m).slice(0,i+1).filter(y=>y.team===x.team).length)+'回目：'+e(x.note));
 for(let start=0;start<max;start+=15){
 const len=start===0?15:Math.min(15,max-start),cols=Array.from({length:len},(_,i)=>start+i);
 const body=[m.a,m.b].map((tid,i)=>{
 const aa=byTeam[i],op=otherTeam(m,tid);
 const player=(x,teamId,id)=>x?e(playerById(teamId,x[id],m)?.number??''):'';
 const cells=f=>cols.map(j=>'<td>'+f(aa[j])+'</td>').join('');
 return '<tr><td class="so-team-cell" rowspan="2">'+(has?e(team(tid).short):'')+'</td><td rowspan="2">'+(first?first===tid?'先':'後':'')+'</td><th>攻撃者No.</th>'+cells(x=>player(x,tid,'attacker'))+'<td></td></tr>'+
 '<tr><th>結果</th>'+cells(x=>x?soResultText(x.result):'')+'<td class="so-total">'+(has?(start===0?(i===0?score.a:score.b):aa.slice(start,start+len).filter(x=>x.result==='goal').length):'')+'</td></tr>'+
 '<tr><td class="so-team-cell">'+(has?e(team(op).short):'')+'</td><td></td><th>守備者No.</th>'+cells(x=>player(x,op,'defender'))+'<td></td></tr>'
 }).join('');
 html+='<table class="report-table report-so-table"><thead><tr><th>チーム</th><th>攻守</th><th>回数</th>'+cols.map(j=>'<th>'+String(j+1)+'</th>').join('')+'<th>'+(start===0?'計':'小計')+'</th></tr></thead><tbody>'+body+'</tbody></table>';
 }
 return '<section class="report-section report-so-section"><h2>SO戦　<span>結果：○＝ゴールイン　×＝ノーゴール　※PSは備考欄に記入</span></h2>'+html+'<div class="report-so-notes"><b>SO備考</b> '+psNotes.join(' ／ ')+'</div></section>'
}
