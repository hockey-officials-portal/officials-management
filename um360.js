/* Annual anonymous UM 360 evaluation. All access and writes use authenticated RPCs. */
const um360LegacyItems=[
 ['準備・運営','大会前の準備が十分であった'],
 ['準備・運営','ブリーフィングの内容が明確で実践的であった'],
 ['準備・運営','アポイントが公平で適切であった'],
 ['準備・運営','大会期間中の業務管理・調整が適切であった'],
 ['観察・指導','競技規則と判定基準について十分な知識を有していた'],
 ['観察・指導','試合観察に基づく的確な評価が行われた'],
 ['観察・指導','フィードバックが具体的で理解しやすかった'],
 ['観察・指導','良かった点と改善点をバランスよく伝えた'],
 ['観察・指導','アンパイア個々の課題に応じた実践的な助言があった'],
 ['コミュニケーション','アンパイアの意見や自己評価を尊重した'],
 ['コミュニケーション','相談しやすい雰囲気をつくっていた'],
 ['コミュニケーション','コミュニケーションが明確で建設的であった'],
 ['公平性・育成','公平性・一貫性を保ち、個人を尊重した'],
 ['公平性・育成','アンパイアの成長と自信の向上を支援した'],
 ['公平性・育成','他の競技役員との連携が適切であった'],
 ['公平性・育成','模範となるプロフェッショナルな態度を示した']
];
// FIH 360 Degree Feedback Form – UM Sample, 16 UM-specific items.
// Japanese domestic paraphrase, excluding FIH/host and internal team questions.
const um360Items=[
 ['大会前のコミュニケーション','大会前の連絡・情報共有は、メールやメッセージ等を通じて効果的に行われた'],
 ['大会前のコミュニケーション','大会で求められることや期待する水準が明確に伝えられた'],
 ['大会前のコミュニケーション','大会前から質問や意見交換を促していた'],
 ['大会前のコミュニケーション','移動・交通、日当等の実務面について適切な連絡があった'],
 ['大会前のコミュニケーション','映像等の技術を活用して情報や重要な論点を効果的に共有した'],
 ['大会前のコミュニケーション','ブリーフィングによって大会への準備ができたと感じた'],
 ['大会中のフィードバック','試合後のフィードバックが適切なタイミングで行われた'],
 ['大会中のフィードバック','大会中のフィードバックは明確で実践に活かせる内容だった'],
 ['大会中のフィードバック','UMの助言には一貫性があり、相互に矛盾していなかった'],
 ['大会中のフィードバック','理解できなかった点について質問し確認する機会があった'],
 ['大会中のフィードバック','大会中、映像等の技術を効果的に活用し重要な論点を共有した'],
 ['大会中のフィードバック','アポイントの管理と伝達が公平に行われた'],
 ['大会中のフィードバック','大会総合評価の内容は大会中に受けたフィードバックと一致していた'],
 ['アンパイアチームの育成・支援','アンパイア同士が互いに学ぶことを促していた'],
 ['アンパイアチームの育成・支援','アンパイアチーム内のそれぞれ異なるニーズに応じた支援があった'],
 ['大会全体','UMは大会での自分のパフォーマンス向上に貢献した']
];
const um360FormItems=v=>v===1?um360LegacyItems:um360Items;
let um360Epoch=0,um360Token=0,um360Year=null,um360Tid='',um360Pick='',um360PubYear=null;
function um360Clear(){
 ++um360Epoch;++um360Token;um360Year=null;um360Tid='';um360Pick='';um360PubYear=null;
 const el=$('#um360');if(el)el.innerHTML='';
 const nav=$('[data-view="um360"]');if(nav)nav.textContent='UM 360度評価';
}
function um360Error(e){
 const s=String(e?.message||e);
 const errors={UM360_INVALID:'入力内容・大会の日程を確認してください。',UM360_FORBIDDEN:'この操作の権限がありません。',UM360_CLOSED:'年度の回答受付は終了しています。',UM360_EXISTS:'既に登録・公開されています。',UM360_NO_ROSTER:'対象UMと参加アンパイアを大会マスタに登録してください（自己評価は対象外）。',UM360_DUPLICATE:'この大会・UMに対する回答はすでに提出済みです。',UM360_YEAR_OPEN:'年度終了（翌年度4月1日）以降に締め切ってください。',UM360_NOT_CLOSED:'年度の回答受付を終了してください。',UM360_TOO_FEW:'異なる回答者が5名未満、または集計件数が一致しないため公開できません。'};
 for(const [k,v] of Object.entries(errors))if(s.includes(k))return v;
 return s.includes('PGRST202')||s.includes('hockey_360_')?'Ver.3.70のSupabase更新SQLを実行してください。':s;
}
async function um360Badge(){
 const nav=$('[data-view="um360"]'),epoch=um360Epoch,role=mode;
 if(!nav)return;nav.textContent='UM 360度評価';
 if(!cloudReady||!['umpire','um'].includes(role))return;
 try{
  const n=Number(await rpc('hockey_360_notice',{requested_role:role}));
  if(epoch===um360Epoch&&mode===role&&cloudReady)nav.textContent='UM 360度評価'+(n>0?'（'+n+'）':'');
 }catch{}
}
function um360Score(v){return v!==null&&v!==undefined&&Number.isFinite(Number(v))?Number(v).toFixed(2):'—'}
function um360Average(scores,version=2){
 if(!Array.isArray(scores)||scores.length!==16)return null;
 const groups=version===1?[scores]:[scores.slice(0,6),scores.slice(6,13),scores.slice(13,15),scores.slice(15,16)];
 const avg=groups.map(g=>{const vals=g.filter(v=>v!==null&&v!==undefined&&Number.isFinite(Number(v)));return vals.length?vals.reduce((a,b)=>a+Number(b),0)/vals.length:null}).filter(v=>v!==null);
 return avg.length?avg.reduce((a,b)=>a+b,0)/avg.length:null;
}
function um360Chart(scores,previous,version=2){
 const items=um360FormItems(version);
 if(!Array.isArray(scores)||scores.length!==16)return '';
 const centers=[170,170],radius=116,ang=i=>-Math.PI/2+2*Math.PI*i/16;
 const pt=(i,v)=>[centers[0]+Math.cos(ang(i))*radius*v/5,centers[1]+Math.sin(ang(i))*radius*v/5];
 const poly=xs=>xs.map((v,i)=>pt(i,v).map(n=>n.toFixed(1)).join(',')).join(' ');
 const rings=[1,2,3,4,5].map(v=>'<polygon points="'+poly(Array(16).fill(v))+'" fill="none" stroke="#9aa5b1" stroke-opacity=".55"/>').join('');
 const axes=items.map((x,i)=>{const p=pt(i,5),l=pt(i,5.65);return '<line x1="170" y1="170" x2="'+p[0]+'" y2="'+p[1]+'" stroke="#9aa5b1" stroke-opacity=".45"/><text x="'+l[0]+'" y="'+(l[1]+4)+'" fill="currentColor" font-size="11" text-anchor="middle">'+(i+1)+'</text>'}).join('');
 const prev=Array.isArray(previous)&&previous.length===16;
 const plot=(values,color,op,dash='')=>{
  const valid=v=>v!==null&&v!==undefined&&Number.isFinite(Number(v));
  if(values.every(valid))return '<polygon points="'+poly(values)+'" stroke="'+color+'" fill="'+color+'" fill-opacity="'+op+'" stroke-width="2" '+dash+'/>';
  return values.map((v,i)=>{if(!valid(v))return '';const a=pt(i,v),j=(i+1)%16,b=valid(values[j])?pt(j,values[j]):null;return '<circle cx="'+a[0]+'" cy="'+a[1]+'" r="3" fill="'+color+'"/>'+(b?'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" '+dash+'/>':'')}).join('');
 };
 const groups=version===2?[[0,6],[6,13],[13,15],[15,16]]:[];
 const section=groups.length?'<div class="subgrid">'+groups.map(([a,b])=>{const vs=scores.slice(a,b).filter(v=>v!==null&&v!==undefined);return '<div><strong>'+esc(items[a][0])+'</strong><p>'+um360Score(vs.length?vs.reduce((n,v)=>n+Number(v),0)/vs.length:null)+' / 5</p></div>'}).join('')+'</div>':'';
 return section+'<div class="row wrap" style="align-items:flex-start"><div style="max-width:340px;width:100%"><svg role="img" aria-label="16項目のレーダーチャート（1～5点）" viewBox="0 0 340 340" width="100%">'+rings+axes+(prev?plot(previous,'#8795a1','.12','stroke-dasharray="5 4"'):'')+plot(scores,'#16806b','.22')+'</svg><p class="muted">実線：選択年度'+(prev?' ／ 破線：直近公開年度':'')+'（外周5点・集計対象外の項目は空欄）</p></div><div style="flex:1;min-width:220px"><table class="um360-table"><thead><tr><th>評価項目</th><th>点数</th>'+(prev?'<th>前回</th>':'')+'</tr></thead><tbody>'+items.map(([g,label],i)=>'<tr><td>'+(i+1)+'. '+esc(label)+'</td><td>'+um360Score(scores[i])+'</td>'+(prev?'<td>'+um360Score(previous[i])+'</td>':'')+'</tr>').join('')+'</tbody></table></div></div>';
}
function um360PublishedHtml(r,previous){
 return '<h3>'+esc(r.year)+'年度　UM 360度評価'+((r.formVersion||1)===1?'（旧設問）':'（FIH準拠設問）')+'</h3><p>'+esc(r.name)+'　／　回答 '+esc(r.count)+'件　／　総合平均 '+um360Score(um360Average(r.scores,r.formVersion||1))+' / 5</p>'+um360Chart(r.scores,previous?.scores,r.formVersion||1)+'<h4>良かった点</h4><p class="um360-text">'+esc(r.good||'記載なし')+'</p><h4>今後の改善点</h4><p class="um360-text">'+esc(r.improve||'記載なし')+'</p><p class="muted">審判部長承認・公開日：'+esc(r.publishedOn)+'</p>';
}
function um360Print(r,previous){
 const w=window.open('','_blank','width=820,height=950');
 if(!w)return toast('ポップアップを許可してください');
 w.document.open();
 w.document.write('<!doctype html><html lang="ja"><meta charset="utf-8"><title>'+esc(r.year)+'年度_UM360度評価</title><style>@page{size:A4;margin:15mm}body{font-family:sans-serif;font-size:11pt;color:#18312e}table{border-collapse:collapse;width:100%;font-size:9pt}th,td{border:1px solid #aaa;padding:5px;text-align:left}.um360-text{white-space:pre-wrap;overflow-wrap:anywhere}.muted{font-size:9pt;color:#555}svg{max-width:65mm;display:block;margin:auto}h3,h4{break-after:avoid}tr{break-inside:avoid}</style><body>'+um360PublishedHtml(r,previous)+'</body></html>');
 w.document.close();w.opener=null;setTimeout(()=>{w.focus();w.print()},250);
}
async function um360Action(operation,year,tid,target,payload){
 if(!cloudReady||opsBusy||cloudSwitching||cloudRefreshing)return false;
 const epoch=um360Epoch,role=mode,el=$('#um360');opsBusy=true;if(el)el.inert=true;
 try{
  await rpc('hockey_360_action',{requested_role:role,operation,fiscal_year:Number(year),tournament_id:tid||'',target_id:target||'',payload:payload||{}});
  if(epoch===um360Epoch&&mode===role&&cloudReady){toast(operation==='publish'?'承認・公開しました':operation==='submit'?'匿名回答を提出しました':'更新しました');um360Badge();if(view==='um360')await um360Screen()}
  return true;
 }catch(e){if(epoch===um360Epoch&&mode===role)toast(um360Error(e));return false}
 finally{if(epoch===um360Epoch){opsBusy=false;if(el)el.inert=false}}
}
function um360Admin(data){
 const year=data.year,chief=data.role==='chief',y=String(year),catalog=data.catalog||[],t=catalog.find(x=>x.id===um360Tid),status=data.status||[],annual=data.annual||[],closed=data.closed;
 const header='<div class="panel"><h2>UM 360度評価管理</h2>'+selectField('um360-year','年度',(data.years||[]).map(v=>({id:String(v),name:v+'年度'})),y)+'<p>'+badge(closed?'年度締切済み':'回答受付中')+'</p><p class="muted">設問：'+(data.formVersion===1?'旧設問（既存回答の年度を維持）':'FIH公式UM様式に基づく新16項目')+'。大会終了日の翌日以降に回答受付を開始します。開始時の参加アンパイア・担当UMを固定し、年度終了後に審判部長が締め切ります。</p>'+
 (chief&&!closed&&annual.length?'<button id="um360-close" '+(year>=data.currentYear?'disabled':'')+'>年度の回答受付を終了する</button>':'')+(chief&&!closed&&year>=data.currentYear?'<p class="muted">翌年度の4月1日以降に締切・集計できます。</p>':'')+'</div>';
 const byTarget=[...new Set(status.map(s=>s.target))];
 const attendance='<div class="panel"><h3>大会別 回答状況</h3>'+selectField('um360-tid','大会',catalog.map(x=>({id:x.id,name:x.name+(x.opened?'（受付開始済み）':'（未開始）')})),t?.id||'','大会を選択')+
 (t?(t.opened?byTarget.map(id=>{const rows=status.filter(s=>s.target===id),n=rows.filter(s=>s.answered).length;
 return '<details class="review-q" open><summary>'+esc(rows[0].targetName)+'　'+n+'/'+rows.length+'名回答済み</summary><progress max="'+rows.length+'" value="'+n+'"></progress><table class="um360-table"><thead><tr><th>回答対象者</th><th>状況</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.respondent)+'</td><td>'+badge(r.answered?'回答済':'未回答')+'</td></tr>').join('')+'</tbody></table>'+(!closed&&n<rows.length?'<button type="button" data-um360-copy="'+esc(id)+'">未回答者の一覧をコピー</button>':'')+'</details>'}).join(''):(closed?'<p>年度締切済みのため受付を開始できません。</p>':'<button id="um360-open" class="primary">回答受付を開始</button><p class="muted">開始後に回答対象者を増減することはできません。大会マスターの登録内容をご確認ください。</p>')):'<p class="muted">大会を選択すると回答状況を確認できます。</p>')+'</div>';
 const annualHtml='<div class="panel"><h3>年度別集計・公開状況</h3><p class="muted">採点結果は審判部長のみ、締切後かつ異なる回答者5名以上の場合に取得できます。管理者は回答状況のみ確認できます。</p>'+
 (annual.length?annual.map((r,i)=>{
  const ready=chief&&Array.isArray(r.scores);
  return '<details class="review-q"><summary>'+esc(r.name)+'　回答 '+r.answered+'/'+r.expected+'件（'+r.distinct+'名）　'+badge(r.published?'公開済み':closed?(r.distinct<5?'公開保留':'未公開'):'受付中')+'</summary>'+
  (ready?um360Chart(r.scores,null,r.formVersion||data.formVersion||2)+(r.published?'<h4>本人公開済み所見</h4><p class="um360-text">'+esc(r.publication?.good||'')+'</p><p class="um360-text">'+esc(r.publication?.improve||'')+'</p>':
  '<h4>匿名自由記述（審判部長のみ）</h4>'+['good','improve'].map(k=>'<h5>'+(k==='good'?'良かった点':'改善点')+'</h5>'+((r.comments||[]).filter(c=>c.category===k).map(c=>'<p class="um360-text um360-comment">'+esc(c.comment)+'</p>').join('')||'<p class="muted">記載なし</p>')).join('')+
  '<p class="muted">個人や大会が特定される表現を除き、年度全体の所見をまとめてください。匿名自由記述そのものは本人に公開されません。</p><label>本人公開用・良かった点<textarea id="um360-good-'+i+'" rows="4" maxlength="2000"></textarea></label><label>本人公開用・今後の改善点<textarea id="um360-improve-'+i+'" rows="4" maxlength="2000"></textarea></label><label class="flag"><input type="checkbox" id="um360-check-'+i+'">内容と匿名性を確認しました</label><button class="primary" data-um360-publish="'+i+'">承認して本人へ公開</button>'):'<p class="muted">'+(closed&&r.distinct<5?'異なる回答者5名未満のため公開できません。':'採点結果はここでは表示されません。')+'</p>')+'</details>';
 }).join(''):'<p class="muted">この年度の受付を開始した大会はありません。</p>')+'</div>';
 $('#um360').innerHTML=header+attendance+annualHtml;
 $('#um360-year').onchange=e=>{if(um360HasEdits()&&!confirm('未保存の所見を破棄しますか？')){e.target.value=y;return}um360Year=Number(e.target.value);um360Tid='';um360Screen()};
 $('#um360-tid').onchange=e=>{if(um360HasEdits()&&!confirm('未保存の所見を破棄しますか？')){e.target.value=t?.id||'';return}um360Tid=e.target.value;um360Screen()};
 if($('#um360-open'))$('#um360-open').onclick=()=>{if(confirm('大会マスターの参加者で回答受付を開始しますか？'))um360Action('open',year,t.id,'',{})};
 if($('#um360-close'))$('#um360-close').onclick=()=>{if(confirm(year+'年度の全大会の回答受付を終了します。以降の回答・大会追加はできません。よろしいですか？'))um360Action('close',year,'','',{})};
 $$('[data-um360-copy]').forEach(b=>b.onclick=async()=>{const list=status.filter(s=>s.target===b.dataset.um360Copy&&!s.answered).map(s=>s.respondent).join('\n');try{await navigator.clipboard.writeText(list);toast('未回答者をコピーしました')}catch{prompt('未回答者一覧',list)}});
 $$('[data-um360-publish]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.um360Publish),r=annual[i],checked=$('#um360-check-'+i).checked;if(!checked)return toast('匿名性を確認してください');if(!confirm(r.name+'の'+year+'年度結果を承認し、本人に公開しますか？（公開後の修正はできません）'))return;um360Action('publish',year,'',r.target,{good:$('#um360-good-'+i).value.trim(),improve:$('#um360-improve-'+i).value.trim(),checked,formVersion:r.formVersion||data.formVersion||2})});
}
function um360HasEdits(){return [...$('#um360').querySelectorAll('textarea,input[type=radio]:checked')].some(x=>x.type==='radio'||x.value!==x.defaultValue)}
function um360Answer(data){
 const list=data.assignments||[],pending=list.filter(x=>!x.answered&&!x.closed),key=x=>x.tid+'|'+x.target,active=pending.find(x=>key(x)===um360Pick),version=active?.formVersion||1,items=um360FormItems(version);
 $('#um360').innerHTML='<div class="panel"><h2>UM 360度評価・回答</h2><p class="muted">回答した事実は管理者と審判部長が確認できますが、個別の採点内容は年度集計に加算され、回答者と紐付けて保存されません。記述に自分や他人を特定できる情報を含めないでください。</p><p>未回答：'+pending.length+'件</p>'+selectField('um360-pick','回答する大会・対象UM',pending.map(x=>({id:key(x),name:x.year+'年度 '+x.tournament+' ／ '+x.name})),active?key(active):'','選択してください')+'</div>'+
 (active?'<div class="panel"><h3>'+esc(active.tournament)+' ／ '+esc(active.name)+'</h3><p class="muted">'+(version===1?'旧設問（既存回答の年度）／ ':'FIH公式UM様式に基づく設問／ ')+'1：そう思わない　2：あまりそう思わない　3：どちらともいえない　4：概ねそう思う　5：強くそう思う'+(version===2?' ／ 該当なし：集計対象外':'')+'（全16項目選択）</p><form id="um360-form">'+items.map(([g,label],i)=>(i===0||items[i-1][0]!==g?'<h4>'+esc(g)+'</h4>':'')+'<fieldset class="um360-question"><legend>'+(i+1)+'. '+esc(label)+'</legend><div class="row wrap">'+(version===2?[1,2,3,4,5,0]:[1,2,3,4,5]).map(v=>'<label class="flag"><input required type="radio" name="um360-q'+i+'" value="'+v+'">'+(v===0?'該当なし':v)+'</label>').join('')+'</div></fieldset>').join('')+'<label>良かった点（任意）<textarea id="um360-good" maxlength="2000" rows="4"></textarea></label><label>改善点（任意）<textarea id="um360-improve" maxlength="2000" rows="4"></textarea></label><button class="primary" type="submit">匿名回答を提出</button></form></div>':'')+
 '<div class="panel"><h3>回答状況</h3>'+ (list.length?list.map(x=>'<p>'+esc(x.year)+'年度 '+esc(x.tournament)+' ／ '+esc(x.name)+' '+badge(x.answered?'回答済':x.closed?'受付終了':'未回答')+'</p>').join(''):'<p class="muted">回答対象の大会はありません。</p>')+'</div>';
 $('#um360-pick').onchange=e=>{if(um360HasEdits()&&!confirm('入力中の回答を破棄しますか？')){e.target.value=um360Pick;return}um360Pick=e.target.value;um360Answer(data)};
 const form=$('#um360-form');if(form)form.onsubmit=e=>{e.preventDefault();const scores=items.map((_,i)=>Number(form.querySelector('[name="um360-q'+i+'"]:checked')?.value));if(scores.some(v=>!Number.isInteger(v)||v<(version===2?0:1)||v>5)||!scores.some(v=>v>0))return toast('全16項目を選択し、少なくとも1項目は1～5点で評価してください');if(!confirm('回答を提出します。提出後の変更はできません。よろしいですか？'))return;um360Action('submit',active.year,active.tid,active.target,{scores,formVersion:version,good:$('#um360-good').value.trim(),improve:$('#um360-improve').value.trim()})};
}
function um360Personal(data){
 const list=data.published||[],r=list.find(x=>Number(x.year)===um360PubYear)||list[0],previous=r?list.filter(x=>Number(x.year)<Number(r.year)&&(x.formVersion||1)===(r.formVersion||1)).sort((a,b)=>b.year-a.year)[0]:null;
 $('#um360').innerHTML='<div class="panel"><h2>UM 360度評価・公開結果</h2><p class="muted">審判部長が承認した年度別集計結果のみ表示されます。</p>'+(list.length?selectField('um360-pub-year','年度',list.map(x=>({id:String(x.year),name:x.year+'年度'+(x.seen?'':'（未読）')})),String(r.year)):'<p>まだ公開された評価はありません。</p>')+'</div>'+
 (r?'<div class="panel">'+um360PublishedHtml(r,previous)+'<div class="row wrap"><button id="um360-print">印刷・PDF保存</button>'+(!r.seen?'<button class="primary" id="um360-seen">確認済みにする</button>':'')+'</div></div>':'');
 if(r){$('#um360-pub-year').onchange=e=>{um360PubYear=Number(e.target.value);um360Personal(data)};$('#um360-print').onclick=()=>um360Print(r,previous);if($('#um360-seen'))$('#um360-seen').onclick=()=>um360Action('seen',r.year,'','',{})}
}
async function um360Screen(){
 const token=++um360Token,epoch=um360Epoch,role=mode,el=$('#um360');if(!el||!cloudReady)return;
 el.innerHTML='<div class="panel"><h2>UM 360度評価</h2><p class="muted">取得中…</p></div>';
 const active=()=>token===um360Token&&epoch===um360Epoch&&mode===role&&view==='um360'&&cloudReady;
 try{const data=await rpc('hockey_360_load',{requested_role:role,fiscal_year:um360Year,tournament_id:um360Tid});if(!active()||data.role!==role)return;
 if(role==='admin'||role==='chief'){um360Year=data.year;um360Admin(data)}else if(role==='umpire')um360Answer(data);else if(role==='um')um360Personal(data);
 }catch(e){if(active()){el.innerHTML='<div class="panel"><h2>UM 360度評価</h2><p class="notice">'+esc(um360Error(e))+'</p><button id="um360-retry">再取得</button></div>';$('#um360-retry').onclick=um360Screen}}
}
