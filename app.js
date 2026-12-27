'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='wj-um-feedback-test-v1', uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const criteria=[
['rules','ルール・判定',17.5,'ルールの理解・適用、判断の一貫性、状況に応じた判定'],
['control','マネジメント・コントロール',17.5,'試合・危険な状況・規律の管理、相手アンパイアとの連携'],
['flow','フロー・タイミング',17.5,'技術の保護、試合の流れ、介入のタイミング'],
['presentation','プレゼンテーション',17.5,'判定の提示、シグナル、選手への伝え方、自信'],
['professional','プロ意識・パフォーマンスマインド',7.5,'準備、向上心、助言の受容、集中、信頼性'],
['communication','コミュニケーション・関係構築',7.5,'選手・役員・関係者との効果的な意思疎通'],
['teamwork','チームワーク',7.5,'協力、支援、尊重、リーダーシップ'],
['fitness','フィジカルフィットネス',7.5,'持久力、スピード、パフォーマンスを支える身体状態']];
const categories=['判定','ポジショニング','アドバンテージ','ゲームコントロール','シグナル','相手アンパイアとの協力','フィットネス','カード','故意の反則','その他'], kinds=['良かった点','改善点','観察事項'];
const metadata=[['tournament','大会名'],['number','試合番号'],['date','試合日','date'],['venue','会場'],['teamA','チームA'],['teamB','チームB'],['um','担当UM'],['umpA','アンパイアA'],['umpB','アンパイアB']];
const emptyPerson=()=>({notes:['','','',''],events:[],ratings:{},good:'',improve:'',summary:'',overall:'',overallLegacy:'',delivered:false});
const fresh=()=>({id:uid(),created:new Date().toISOString(),updated:new Date().toISOString(),status:'draft',meta:Object.fromEntries(metadata.map(([k])=>[k,k==='date'?new Date().toLocaleDateString('sv-SE'):''])),people:[emptyPerson(),emptyPerson()]});
let state;
/* Cloud mode: no assessment data is restored from browser storage. */
if(!state||!Array.isArray(state.matches)||!state.matches.length){const m=fresh();state={matches:[m],active:m.id,theme:'light'}}
if(!state.matches.some(m=>m.id===state.active))state.active=state.matches[0].id;
const scoreOptions=Array.from({length:11},(_,i)=>String(100-i*10));
function migrate(m){if(typeof m.meta.venue!=='string')m.meta.venue='';for(const p of m.people){if(p.overall!==''&&!scoreOptions.includes(String(p.overall))){p.overallLegacy=String(p.overall);p.overall='';m.status='draft'}else{p.overall=String(p.overall??'')}p.overallLegacy=p.overallLegacy||''}return m}
state.matches.forEach(migrate);
let q=0,u=0,view='live',cat=categories[0],kind=kinds[2],editing=null,toastTimer;
const match=()=>state.matches.find(m=>m.id===state.active), person=()=>match().people[u], name=i=>match().meta[i?'umpB':'umpA']||'アンパイア '+(i?'B':'A');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2200)}
function persist(touch=true){if(touch&&match())match().updated=new Date().toISOString();if(typeof window.cloudQueue==='function')window.cloudQueue();return false}
function change(){if(match().status==='complete')match().status='draft';match().approval='draft';persist()}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function theme(){document.documentElement.dataset.theme=state.theme;$('#theme').textContent=state.theme==='dark'?'☀':'◐'}
$('#theme').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';theme();persist(false)};
function fields(){const f=$('#match-fields');f.innerHTML=metadata.map(([k,label,type])=>'<label>'+label+'<input data-meta="'+k+'" type="'+(type||'text')+'" value="'+esc(match().meta[k])+'" placeholder="'+esc(label)+'"></label>').join('');$$('[data-meta]').forEach(el=>{el.disabled=!!match().appointmentId;el.oninput=()=>{match().meta[el.dataset.meta]=el.value;change();matchLabel();renderTabs()}});matchLabel()}
function matchLabel(){$('#match-label').textContent=[match().meta.tournament,match().meta.number].filter(Boolean).join(' / ')}
function renderTabs(){['ump-tabs','review-tabs'].forEach(id=>{$('#'+id).innerHTML=[0,1].map(i=>'<button data-ump="'+i+'" class="'+(u===i?'active':'')+'">'+esc(name(i))+'</button>').join('')});$$('[data-ump]').forEach(b=>b.onclick=()=>{u=+b.dataset.ump;clearComposer();renderLive();if(view==='review')renderReview()});$('#q-tabs').innerHTML=[0,1,2,3].map(i=>'<button data-q="'+i+'" class="'+(q===i?'active':'')+'">'+(i+1)+'Q<small>'+((person().notes[i]||person().events.some(e=>e.q===i))?'記録あり':'未記録')+'</small></button>').join('');$$('[data-q]').forEach(b=>b.onclick=()=>{if(q!==+b.dataset.q){q=+b.dataset.q;clearComposer();renderLive()}})}
function clearComposer(){clearCourtComposer();clearMemoComposer()}
function clearMemoComposer(){editing=null;$('#event-note').value='';$('#remaining-code').value='';updateTimePreview();$('#important').checked=false;$('#add-event').textContent='＋ メモを追加';cat=categories[0];kind=kinds[2]}
function renderComposer(){$('#quick-cats').innerHTML=categories.map((c,i)=>'<button data-cat="'+i+'" class="'+(cat===c?'active':'')+'">'+esc(c)+'</button>').join('');$$('[data-cat]').forEach(b=>b.onclick=()=>{cat=categories[+b.dataset.cat];renderComposer()});$('#kinds').innerHTML=kinds.map((c,i)=>'<button data-kind="'+i+'" class="'+(kind===c?'active':'')+'">'+c+'</button>').join('');$$('[data-kind]').forEach(b=>b.onclick=()=>{kind=kinds[+b.dataset.kind];renderComposer()})}
// Court diagrams are structured coordinate data, never user-supplied SVG/HTML.
const courtTypes=['a','b','u1','u2','i1','i2','ball','arrow','pen'],courtMaxItems=60,courtMaxPoints=96;
const courtLabels={a:'チームA',b:'チームB',u1:'UMP1',u2:'UMP2',i1:'望ましいU1',i2:'望ましいU2',ball:'ボール',arrow:'矢印',pen:'フリーハンド',move:'移動',erase:'消去'};
const courtColors={a:'#2563eb',b:'#dc2626',u1:'#facc15',u2:'#facc15',i1:'#fff',i2:'#fff',ball:'#ffffff'};
const courtViews={full:'-16 -16 946 582',left:'-16 -16 489 582',right:'441 -16 489 582',circleLeft:'-16 60 300 430',circleRight:'630 60 300 430'};
let courtView='full',courtEditing=null;
let courtDraft=[],courtTool='a',courtHistory=[],courtGesture=null;
function courtPointOK(p){return Array.isArray(p)&&p.length===2&&p.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=[914,550][i])}
function courtItems(diagram){
 if(diagram?.v!==1||!Array.isArray(diagram.items))return [];
 return diagram.items.slice(0,courtMaxItems).flatMap(o=>{
  if(!o||!courtTypes.includes(o.t))return [];
  if(['arrow','pen'].includes(o.t)){
   if(!Array.isArray(o.p)||o.p.length<2||o.p.length>courtMaxPoints||!o.p.every(courtPointOK)||(o.t==='arrow'&&o.p.length!==2))return [];
   return [{t:o.t,p:o.p.map(p=>p.slice())}];
  }
  return courtPointOK(o.p)?[{t:o.t,p:o.p.slice()}]:[];
 });
}
function courtCopy(items){return courtItems({v:1,items})}
function courtSvg(items,editable=false,preview=null,scope='full'){
 scope=Object.hasOwn(courtViews,scope)?scope:'full';
 const pitch='<rect x="0" y="0" width="914" height="550" rx="2" fill="#207a53"/><g fill="none" stroke="#fff" stroke-width="3" opacity=".95"><rect x="0" y="0" width="914" height="550"/><path d="M228.5 0V550 M457 0V550 M685.5 0V550 M0 110.4 A146.3 146.3 0 0 1 146.3 256.7 V293.3 A146.3 146.3 0 0 1 0 439.6 M914 110.4 A146.3 146.3 0 0 0 767.7 256.7 V293.3 A146.3 146.3 0 0 0 914 439.6"/><path d="M0 60.4 A196.3 196.3 0 0 1 196.3 256.7 V293.3 A196.3 196.3 0 0 1 0 489.6 M914 60.4 A196.3 196.3 0 0 0 717.7 256.7 V293.3 A196.3 196.3 0 0 0 914 489.6" stroke-dasharray="6 10" stroke-width="2"/><path d="M0 256.7H-12V293.3H0 M914 256.7H926V293.3H914"/></g><g fill="#fff"><circle cx="64" cy="275" r="3"/><circle cx="850" cy="275" r="3"/></g>';
 const render=o=>{
  if(o.t==='pen')return '<polyline points="'+o.p.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
  if(o.t==='arrow'){
   const [a,b]=o.p,ang=Math.atan2(b[1]-a[1],b[0]-a[0]),len=23,head=[b,[Math.round(b[0]-len*Math.cos(ang-.52)),Math.round(b[1]-len*Math.sin(ang-.52))],[Math.round(b[0]-len*Math.cos(ang+.52)),Math.round(b[1]-len*Math.sin(ang+.52))]];
   return '<path d="M'+a.join(' ')+' L'+b.join(' ')+'" stroke="#fef08a" stroke-width="7" fill="none" stroke-linecap="round"/><polygon points="'+head.map(p=>p.join(',')).join(' ')+'" fill="#fef08a"/>';
  }
  const [x,y]=o.p,ball=o.t==='ball',label={a:'A',b:'B',u1:'U1',u2:'U2',i1:'U1',i2:'U2'}[o.t]||'';
  if(o.t.startsWith('i'))return '<circle cx="'+x+'" cy="'+y+'" r="24" fill="#172c27" fill-opacity=".55" stroke="#fff" stroke-width="4" stroke-dasharray="6 4"/><text x="'+x+'" y="'+y+'" fill="#fff" font-size="21" text-anchor="middle" dominant-baseline="central" font-weight="700">'+label+'</text>';
  return '<circle cx="'+x+'" cy="'+y+'" r="'+(ball?8:22)+'" fill="'+courtColors[o.t]+'" stroke="#172c27" stroke-width="'+(ball?3:2.5)+'"/>'+(ball?'':'<text x="'+x+'" y="'+y+'" fill="'+(o.t.startsWith('u')?'#172c27':'#fff')+'" font-size="23" text-anchor="middle" dominant-baseline="central" font-weight="700">'+label+'</text>');
 };
 const links=['1','2'].map(n=>{const actual=items.filter(o=>o.t==='u'+n),ideal=items.filter(o=>o.t==='i'+n);return actual.length===1&&ideal.length===1?'<path d="M'+actual[0].p.join(' ')+' L'+ideal[0].p.join(' ')+'" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/>':''}).join('');
 return '<svg class="court-svg'+(editable?' court-edit-svg':'')+'" viewBox="'+courtViews[scope]+'" style="aspect-ratio:'+courtViews[scope].split(' ').slice(2).join('/')+'" role="img" aria-label="ホッケーコート図" xmlns="http://www.w3.org/2000/svg">'+pitch+links+items.map(render).join('')+(preview?render(preview):'')+'</svg>';
}
function courtPreview(diagram){const items=courtItems(diagram);return items.length?'<figure class="court-figure">'+courtSvg(items,false,null,diagram?.view)+'<figcaption>コート図　A/B：チーム　黄色U1/U2：実際の位置　点線U1/U2：望ましい位置　白丸：ボール</figcaption></figure>':''}
function courtRender(){
 const el=$('#court-canvas');if(!el)return;
 const preview=courtGesture&&['pen','arrow'].includes(courtGesture.tool)?{t:courtGesture.tool,p:courtGesture.points}:null;
 el.innerHTML=courtSvg(courtDraft,true,preview,courtView);
 $('#court-count').textContent=courtDraft.length?'図あり（'+courtDraft.length+'要素）':'未作成';
 $('#court-undo').disabled=!courtHistory.length;$('#court-clear').disabled=!courtDraft.length;const publish=$('#court-public');if(publish){publish.disabled=!courtDraft.length;if(!courtDraft.length)publish.checked=false}
 $$('[data-court-tool]').forEach(b=>{b.classList.toggle('active',b.dataset.courtTool===courtTool);b.setAttribute('aria-pressed',String(b.dataset.courtTool===courtTool))});
 $('#court-a-label').textContent=match()?.meta?.teamA||'チームA';$('#court-b-label').textContent=match()?.meta?.teamB||'チームB';
}
function courtReset(diagram=null,open=false,publish=false,comment=''){courtDraft=courtItems(diagram);courtView=Object.hasOwn(courtViews,diagram?.view)?diagram.view:'full';$('#court-scope').value=courtView;$('#court-comment').value=comment||'';const check=$('#court-public');if(check)check.checked=publish===true&&courtDraft.length>0;courtTool='a';courtHistory=[];courtGesture=null;const box=$('#court-editor');if(box)box.open=open&&courtDraft.length>0;courtRender()}
function clearCourtComposer(){courtEditing=null;courtReset();$('#court-time').value='';$('#court-save').textContent='＋ コート図を登録';$('#court-cancel').hidden=true}
function eventHasTime(e){return Number.isInteger(e?.remaining)&&e.remaining>=0&&e.remaining<=900}
function eventTimeLabel(e){return (e.q+1)+'Q'+(eventHasTime(e)?' 残り '+fmt(e.remaining):'')}
function standaloneCourt(e){return e.category==='コート図'&&e.text===''&&courtItems(e.courtDiagram).length>0}
function eventOrder(a,b){return Number(eventHasTime(b))-Number(eventHasTime(a))||(eventHasTime(a)&&eventHasTime(b)?b.remaining-a.remaining:0)||String(a.created||'').localeCompare(String(b.created||''))}
function saveCourt(){
 if(typeof window.allowView==='function'&&!window.allowView('live'))return;
 if(!courtDraft.length)return toast('コート図を描画してください');
 const diagram={v:1,items:courtCopy(courtDraft),view:courtView};
 const fields={courtDiagram:diagram,courtComment:$('#court-comment').value.trim().slice(0,1000),courtPublic:$('#court-public').checked===true};
 const old=person().events.find(e=>e.id===courtEditing);
 if(courtEditing&&!old)return toast('対象のコート図が見つかりません');
 const raw=$('#court-time').value.trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296));
 const parsed=raw?parseTime(raw):null;
 if(raw&&!parsed)return toast('残り時間は1〜4Qと0:00〜15:00の5桁で入力してください');
 const timing={q:parsed?.q??q,remaining:parsed?.remaining??null};
 if(old&&!standaloneCourt(old)){
  if(raw&&parsed.q===old.q&&parsed.remaining===old.remaining)Object.assign(old,fields);
  else {delete old.courtDiagram;delete old.courtComment;delete old.courtPublic;person().events.push({id:uid(),...timing,category:'コート図',kind:'観察事項',important:false,text:'',created:new Date().toISOString(),...fields})}
 }else if(old)Object.assign(old,fields,timing);
 else person().events.push({id:uid(),...timing,category:'コート図',kind:'観察事項',important:false,text:'',created:new Date().toISOString(),...fields});
 q=timing.q;clearCourtComposer();change();renderLive();toast('コート図を送信待ちにしました');
}
function courtRemember(items=courtDraft){courtHistory.push(courtCopy(items));if(courtHistory.length>30)courtHistory.shift()}
function courtCoordinates(e){const svg=$('#court-canvas svg');if(!svg)return null;const m=svg.getScreenCTM();if(!m)return null;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const v=p.matrixTransform(m.inverse());return [Math.max(0,Math.min(914,Math.round(v.x))),Math.max(0,Math.min(550,Math.round(v.y)))]}
function courtDistance(p,a,b=a){const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d)):0;return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)}
function courtHit(p,markersOnly=false){let best=-1,dist=38;courtDraft.forEach((o,i)=>{const path=['arrow','pen'].includes(o.t);if(markersOnly&&path)return;const d=path?Math.min(...o.p.slice(1).map((b,j)=>courtDistance(p,o.p[j],b))):courtDistance(p,o.p);if(d<=dist){best=i;dist=d}});return best}
function courtInit(){
 const canvas=$('#court-canvas');if(!canvas)return;
 $('#court-save').onclick=saveCourt;$('#court-cancel').onclick=()=>clearCourtComposer();
 $('#court-scope').onchange=e=>{courtView=e.target.value;courtRender()};
 $$('[data-court-tool]').forEach(b=>b.onclick=()=>{courtTool=b.dataset.courtTool;courtRender()});
 $('#court-undo').onclick=()=>{if(courtHistory.length){courtDraft=courtHistory.pop();courtGesture=null;courtRender()}};
 $('#court-clear').onclick=()=>{if(courtDraft.length&&confirm('コート図を消去しますか？')){courtRemember();courtDraft=[];courtRender()}};
 canvas.onpointerdown=e=>{
  if(e.button!==0||courtGesture||typeof window.allowView==='function'&&!window.allowView('live'))return;
  const p=courtCoordinates(e);if(!p)return;e.preventDefault();
  if(courtTool==='erase'){const i=courtHit(p);if(i>=0){courtRemember();courtDraft.splice(i,1);courtRender()}return}
  if(courtTool==='move'){const i=courtHit(p,true);if(i<0)return;courtGesture={id:e.pointerId,tool:'move',index:i,before:courtCopy(courtDraft)}}
  else if(courtDraft.length>=courtMaxItems){toast('図は最大'+courtMaxItems+'要素です');return}
  else if(['arrow','pen'].includes(courtTool))courtGesture={id:e.pointerId,tool:courtTool,points:[p,p]};
  else{courtRemember();courtDraft.push({t:courtTool,p});courtRender();return}
  canvas.setPointerCapture(e.pointerId);courtRender();
 };
 canvas.onpointermove=e=>{
  const g=courtGesture;if(!g||e.pointerId!==g.id)return;const p=courtCoordinates(e);if(!p)return;
  if(g.tool==='move')courtDraft[g.index].p=p;
  else if(g.tool==='arrow')g.points[1]=p;
  else if(courtDistance(p,g.points.at(-1))>=5){if(g.points.length<courtMaxPoints)g.points.push(p);else g.points[g.points.length-1]=p}
  courtRender();
 };
 const end=(e,cancel=false)=>{
  const g=courtGesture;if(!g||g.id!==e.pointerId)return;const p=cancel?null:courtCoordinates(e);
  if(g.tool==='move'){if(cancel)courtDraft=g.before;else{if(p)courtDraft[g.index].p=p;courtRemember(g.before)}}
  else if(!cancel){if(p){if(g.tool==='arrow')g.points[1]=p;else if(g.points.length<courtMaxPoints)g.points.push(p);else g.points[g.points.length-1]=p}if(g.points.some(v=>courtDistance(v,g.points[0])>5)){courtRemember();courtDraft.push({t:g.tool,p:g.points})}}
  courtGesture=null;courtRender();
 };
 canvas.onpointerup=e=>end(e);canvas.onpointercancel=e=>end(e,true);canvas.onlostpointercapture=e=>end(e,true);
 courtRender();
}

function eventHTML(e,controls=false,part='all'){
 const hasDiagram=courtItems(e.courtDiagram).length>0,hasTime=eventHasTime(e),isCourt=part==='court'||standaloneCourt(e)||!hasTime,showDiagram=part!=='memo'&&hasDiagram;
 const label=eventTimeLabel(e);
 return '<article class="event"><div class="event-meta"><strong>'+esc(label)+'</strong>'+(isCourt?'<span class="badge">コート図</span>':'<span class="badge">'+esc(e.category)+'</span><span class="badge">'+esc(e.kind)+'</span>')+(!isCourt&&e.important?'<span class="star">★ 重要</span>':'')+'</div>'+(!isCourt?'<p>'+esc(e.text||(hasDiagram?'（コート図は別欄に表示）':'（分類のみ）'))+'</p>':'')+(showDiagram?courtPreview(e.courtDiagram)+'<p class="court-visibility"><span class="badge">'+(e.courtPublic===true?'本人公開予定':'非公開')+'</span></p>'+(e.courtComment?'<p class="court-comment">本人公開用コメント：'+esc(e.courtComment)+'</p>':''):'')+(controls?'<div class="row wrap">'+(isCourt?'<button data-court-edit="'+esc(e.id)+'">図を編集</button><button data-court-delete="'+esc(e.id)+'">図を削除</button>'+(hasDiagram&&['admin','um'].includes(mode)?'<button data-training-source="'+esc(e.id)+'">研修事例にする</button>':''):'<button data-edit="'+esc(e.id)+'">メモを編集</button><button data-delete="'+esc(e.id)+'">メモを削除</button>')+'</div>':'')+'</article>';
}
function renderEvents(){
 const events=person().events.filter(e=>e.q===q).sort(eventOrder);
 $('#event-list').innerHTML=events.filter(e=>eventHasTime(e)&&!standaloneCourt(e)).map(e=>eventHTML(e,true,'memo')).join('')||'<p class="muted">このクォーターの時刻つきメモはありません。</p>';
 $('#court-list').innerHTML=events.filter(e=>courtItems(e.courtDiagram).length).map(e=>eventHTML(e,true,'court')).join('')||'<p class="muted">このクォーターのコート図はありません。</p>';
 $$('[data-training-source]').forEach(b=>b.onclick=()=>trainingFromEvent(person().events.find(e=>e.id===b.dataset.trainingSource)));
 $$('[data-edit]').forEach(b=>b.onclick=()=>{const e=person().events.find(e=>e.id===b.dataset.edit);if(!eventHasTime(e)||standaloneCourt(e))return;editing=e.id;cat=categories.includes(e.category)?e.category:categories[0];kind=kinds.includes(e.kind)?e.kind:kinds[2];$('#event-note').value=e.text;$('#remaining-code').value=String(e.q+1)+String(Math.floor(e.remaining/60)).padStart(2,'0')+String(e.remaining%60).padStart(2,'0');updateTimePreview();$('#important').checked=e.important;$('#add-event').textContent='メモの変更を保存';renderComposer();$('#event-note').focus()});
 $$('[data-delete]').forEach(b=>b.onclick=()=>{const e=person().events.find(e=>e.id===b.dataset.delete);if(!e||!confirm('このメモを削除しますか？'+(courtItems(e.courtDiagram).length?' コート図は残します。':'')))return;if(courtItems(e.courtDiagram).length){Object.assign(e,{remaining:null,category:'コート図',kind:'観察事項',important:false,text:''})}else person().events=person().events.filter(x=>x.id!==e.id);if(editing===e.id)clearMemoComposer();change();renderLive()});
 $$('[data-court-edit]').forEach(b=>b.onclick=()=>{const e=person().events.find(e=>e.id===b.dataset.courtEdit);if(!e)return;courtEditing=e.id;courtReset(e.courtDiagram,true,e.courtPublic===true,e.courtComment);$('#court-time').value=eventHasTime(e)?String(e.q+1)+fmt(e.remaining).replace(':',''):'';$('#court-save').textContent='コート図の変更を保存';$('#court-cancel').hidden=false;$('#court-editor').scrollIntoView({block:'start',behavior:'smooth'})});
 $$('[data-court-delete]').forEach(b=>b.onclick=()=>{const e=person().events.find(e=>e.id===b.dataset.courtDelete);if(!e||!confirm('このコート図を削除しますか？'))return;if(eventHasTime(e)&&!standaloneCourt(e)){delete e.courtDiagram;delete e.courtComment;delete e.courtPublic}else person().events=person().events.filter(x=>x.id!==e.id);if(courtEditing===e.id)clearCourtComposer();change();renderLive()});
}
function renderLive(){renderTabs();$('#memo-title').textContent=(q+1)+'Q / '+name(u);$('#quarter-note').value=person().notes[q];$('#memo-count').textContent=person().notes[q].length+'文字';$('#event-time').textContent=name(u);$('#court-target').textContent=(q+1)+'Q / '+name(u);updateTimePreview();renderComposer();renderEvents();courtRender()}
$('#quarter-note').oninput=e=>{person().notes[q]=e.target.value;$('#memo-count').textContent=e.target.value.length+'文字';change();renderTabs()};
function parseTime(code){const v=String(code).trim();if(!/^[1-4]\d{4}$/.test(v))return null;const min=Number(v.slice(1,3)),sec=Number(v.slice(3,5)),remaining=min*60+sec;if(sec>59||remaining>900)return null;return {q:Number(v[0])-1,remaining}}
function updateTimePreview(){const v=$('#remaining-code').value,parsed=parseTime(v);$('#time-preview').textContent=parsed?(parsed.q+1)+'Q 残り'+Math.floor(parsed.remaining/60)+'分'+String(parsed.remaining%60).padStart(2,'0')+'秒':v.length===5?'入力内容を確認してください（1〜4Q、0:00〜15:00）':'例：11235 → 1Q 残り12分35秒'}
$('#remaining-code').oninput=e=>{e.target.value=e.target.value.replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296)).replace(/[^0-9]/g,'').slice(0,5);updateTimePreview()};
$('#add-event').onclick=()=>{
 if(typeof window.allowView==='function'&&!window.allowView('live'))return;
 const value=$('#event-note').value.trim(),old=person().events.find(e=>e.id===editing);
 if(!value&&!(old&&courtItems(old.courtDiagram).length)){toast('メモを入力してください');return}
 const parsed=parseTime($('#remaining-code').value);if(!parsed)return toast('1〜4Qと残り時間を5桁で入力してください（例：11235）');
 const e={id:old?.id||uid(),q:parsed.q,remaining:parsed.remaining,category:cat,kind,important:$('#important').checked,text:value,created:old?.created||new Date().toISOString()};
 if(old)Object.assign(old,e);else person().events.push(e);
 if(!courtDraft.length&&!courtEditing&&!$('#court-comment').value.trim())q=parsed.q;
 clearMemoComposer();change();renderLive();toast((parsed.q+1)+'Qのメモを送信待ちにしました');
};
function calc(p){if(criteria.some(([k])=>p.ratings[k]===undefined||p.ratings[k]===''))return null;return criteria.reduce((a,[k,,w])=>a+Number(p.ratings[k])*w/100,0)}
function scoreLabel(s){return s>=90?'級の水準を大きく上回る':s>=80?'期待以上':s>=60?'期待水準':s>=40?'期待に届かない':'級の水準を下回る'}
function updateScore(){const s=calc(person()),count=criteria.filter(([k])=>person().ratings[k]!==undefined&&person().ratings[k]!=='').length;$('#score').textContent=s===null?'—':s.toFixed(1);$('#score-info').textContent=s===null?count+' / 8 項目入力済':scoreLabel(s)+' / 100点'}
function renderReview(){renderTabs();$('#review-memos').innerHTML=[0,1,2,3].map(i=>'<div class="review-q"><strong>'+(i+1)+'Q</strong>'+esc(person().notes[i]||'（自由メモなし）')+person().events.filter(e=>e.q===i).sort(eventOrder).map(e=>eventHTML(e)).join('')+'</div>').join('')+(mode==='um'?'<div class="review-q"><label>アンパイアの自己評価（UMが聞き取り・代行入力／本人非公開）<textarea id="self-assessment" rows="4" placeholder="試合後に本人から聞き取った自己評価を入力">'+esc(person().selfAssessment||'')+'</textarea></label><label>UM共有内部メモ（アンパイア非公開）<textarea id="um-shared-note" rows="4" placeholder="同じ大会のUMと共有する申し送り・内部メモ">'+esc(person().umSharedNote||'')+'</textarea></label></div>':'');if(mode==='um'){for(const [id,key] of [['self-assessment','selfAssessment'],['um-shared-note','umSharedNote']])$('#'+id).oninput=e=>{person()[key]=e.target.value;change()}}$('#ratings').innerHTML=criteria.map(([k,label,w,description],i)=>(i===0||i===4?'<h3 style="margin-top:14px">'+(i===0?'コア項目（70%）':'その他の項目（30%）')+'</h3>':'')+'<label class="rating"><div><strong>'+label+' <span class="muted">'+w+'%</span></strong><small>'+description+'</small></div><select data-rating="'+k+'"><option value="">未評価</option>'+Array.from({length:11},(_,j)=>j*10).reverse().map(n=>'<option value="'+n+'" '+(String(person().ratings[k])===String(n)?'selected':'')+'>'+n+'</option>').join('')+'</select></label>').join('');$$('[data-rating]').forEach(s=>s.onchange=()=>{person().ratings[s.dataset.rating]=s.value;change();updateScore()});updateScore();$('#summary-fields').innerHTML='<h2>総合所見</h2>'+[['good','良かった点'],['improve','改善すべき点・次回目標'],['summary','総合コメント']].map(([k,l])=>'<label>'+l+'<textarea data-summary="'+k+'" rows="3">'+esc(person()[k])+'</textarea></label>').join('')+'<label class="rating"><div><strong>総合評価（手動）</strong><small>項目別評価と同じ0〜100点・10点刻み。加重総合点とは別に選択します。</small></div><select id="overall"><option value="">未評価</option>'+scoreOptions.map(x=>'<option value="'+x+'" '+(person().overall===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+(person().overallLegacy?'<p class="muted">旧版の総合評価：'+esc(person().overallLegacy)+'（参考）</p>':'')+'<label class="flag"><input id="delivered" type="checkbox" '+(person().delivered?'checked':'')+'> 本人へのフィードバック実施済</label>';$$('[data-summary]').forEach(el=>el.oninput=()=>{person()[el.dataset.summary]=el.value;change()});$('#overall').onchange=e=>{person().overall=e.target.value;change()};$('#delivered').onchange=e=>{person().delivered=e.target.checked;change()}}
function show(v){if(typeof window.allowView==='function'&&!window.allowView(v)){toast('このモードでは利用できません');return}view=v;$$('.view').forEach(s=>s.hidden=s.id!==v);$$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v||v==='live'&&b.dataset.view==='match-picker'));if(v==='live')renderLive();if(v==='review')renderReview();if(v==='history')renderHistory();if(typeof window.renderManagement==='function')window.renderManagement(v);window.scrollTo({top:0,behavior:'instant'})}
$$('[data-view]').forEach(b=>b.onclick=()=>{const target=b.dataset.view;if(target==='review'&&typeof window.allowView==='function'&&!window.allowView('review')&&window.allowView('match-picker'))show('match-picker');else show(target)});$('#to-review').onclick=()=>{show('review')};$('#back-live').onclick=()=>show('live');$('#back-match-picker').onclick=()=>show('match-picker');$('#save-now').onclick=()=>{persist();window.cloudFlush?.()};$('#complete').onclick=()=>{if(match().people.some(p=>calc(p)===null||!scoreOptions.includes(p.overall))){toast('両アンパイアの全評価項目と総合評価を入力してください');return}match().status='complete';match().approval='submitted';persist();window.cloudFlush?.();show('history')};
function label(m){return [m.meta.tournament,m.meta.number].filter(Boolean).join(' / ')||'名称未入力の試合'}
function renderHistory(){const search=$('#search').value.trim().toLocaleLowerCase();$('#history-list').innerHTML=state.matches.filter(m=>(typeof window.visibleMatch!=='function'||window.visibleMatch(m))&&Object.values(m.meta).join(' ').toLocaleLowerCase().includes(search)).sort((a,b)=>b.updated.localeCompare(a.updated)).map(m=>'<div class="hist"><h3>'+esc(label(m))+' <span class="badge">'+(m.status==='complete'?'評価完了':'入力中')+'</span></h3><small>'+esc([m.meta.date,m.meta.venue,m.meta.teamA,m.meta.teamB,m.meta.umpA,m.meta.umpB].filter(Boolean).join(' / '))+'</small><div class="row wrap"><button data-open="'+esc(m.id)+'">開く</button><button data-print="'+esc(m.id)+'">印刷 / PDF</button>'+(m.people.some(p=>p.events.some(e=>courtItems(e.courtDiagram).length))&&['admin','um'].includes(mode)?'<button data-training-match="'+esc(m.id)+'">研修事例を選ぶ</button>':'')+'<button data-remove="'+esc(m.id)+'">削除</button></div></div>').join('')||'<p class="muted">該当する試合はありません。</p>';$$('[data-open]').forEach(b=>b.onclick=()=>openMatch(b.dataset.open));$$('[data-training-match]').forEach(b=>b.onclick=()=>trainingPickMatch(state.matches.find(m=>m.id===b.dataset.trainingMatch)));$$('[data-print]').forEach(b=>b.onclick=()=>printMatch(state.matches.find(m=>m.id===b.dataset.print)));$$('[data-remove]').forEach(b=>b.onclick=()=>{const target=state.matches.find(m=>m.id===b.dataset.remove);if(target.appointmentId){toast('アポイントと連携した記録は削除できません');return}if(!confirm('この試合を削除しますか？ 元に戻せません。'))return;state.matches=state.matches.filter(m=>m.id!==b.dataset.remove);if(!state.matches.length)state.matches.push(fresh());if(!state.matches.some(m=>m.id===state.active))state.active=state.matches[0].id;persist(false);fields();renderHistory()})}
function openMatch(id,target='live'){const m=state.matches.find(x=>x.id===id);if(typeof window.visibleMatch==='function'&&!window.visibleMatch(m))return;if(['submitted','approved','published'].includes(m.approval)){toast('提出済みです。変更するには審判部長が差し戻してください');return}window.selectMatchTournament?.(m);state.active=id;q=0;u=0;clearComposer();fields();persist(false);show(target==='review'?'review':'live')}
$('#new-match').onclick=()=>toast('アポイントから試合評価を作成してください');$('#search').oninput=renderHistory;
function printMatch(m){if(typeof setPrintFormat==='function')setPrintFormat(false);$('#print-report').innerHTML='<h1>UM GAME FEEDBACK</h1><h2>'+esc(label(m))+'</h2><p>'+esc([m.meta.date,m.meta.venue,m.meta.teamA,m.meta.teamB,'UM: '+m.meta.um].filter(Boolean).join(' / '))+'</p>'+m.people.map((p,i)=>'<h2>'+esc(m.meta[i?'umpB':'umpA']||'アンパイア '+(i?'B':'A'))+'</h2>'+p.notes.map((n,j)=>'<div class="review-q"><strong>'+(j+1)+'Q</strong>'+esc(n)+p.events.filter(e=>e.q===j).sort(eventOrder).map(e=>eventHTML(e)).join('')+'</div>').join('')+criteria.map(([k,l,w])=>'<p>'+l+'（'+w+'%）：'+esc(p.ratings[k]===undefined||p.ratings[k]===''?'未評価':p.ratings[k])+'</p>').join('')+'<p>総合点：'+(calc(p)?.toFixed(1)??'未評価')+' / 総合評価：'+esc(p.overall===''?'未評価':p.overall+'点')+(p.overallLegacy?'（旧版：'+esc(p.overallLegacy)+'）':'')+'</p><p>良かった点：'+esc(p.good)+'</p><p>改善点：'+esc(p.improve)+'</p><p>総合所見：'+esc(p.summary)+'</p>').join('');window.print()}
function download(name,content,mime){const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
const dateStamp=()=>new Date().toISOString().slice(0,10);
function payload(m){return m.people.map((p,i)=>({match_id:m.id,record_key:m.id+'-'+(i+1),...m.meta,umpire:m.meta[i?'umpB':'umpA'],umpire_slot:i+1,status:m.status,q1:p.notes[0],q2:p.notes[1],q3:p.notes[2],q4:p.notes[3],events:p.events,...Object.fromEntries(criteria.map(([k])=>['rating_'+k,p.ratings[k]===''||p.ratings[k]===undefined?null:Number(p.ratings[k])])),weighted_score:calc(p),overall:p.overall===''?null:Number(p.overall),overall_legacy:p.overallLegacy||'',good:p.good,improve:p.improve,summary:p.summary,delivered:p.delivered,updated_at:m.updated}))}
$('#preview-api').onclick=()=>{const el=$('#api-preview');el.hidden=!el.hidden;if(!el.hidden)el.textContent=JSON.stringify({notice:'試作用データ構成。実際のAPIフィールドIDへの対応付けが必要です。',records:payload(match())},null,2)};
function cell(v){let s=String(typeof v==='object'?JSON.stringify(v):v??'');if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
$('#export-csv').onclick=()=>{const rows=state.matches.filter(m=>typeof window.visibleMatch!=='function'||window.visibleMatch(m)).flatMap(payload);if(!rows.length)return toast('出力できるデータがありません');const keys=Object.keys(rows[0]);download('umpire-feedback-'+dateStamp()+'.csv','\uFEFF'+[keys.map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\r\n'),'text/csv;charset=utf-8')};
$('#export-json').onclick=()=>download('umpire-feedback-backup-'+dateStamp()+'.json',JSON.stringify({format:1,matches:state.matches.filter(m=>typeof window.visibleMatch!=='function'||window.visibleMatch(m))},null,2),'application/json');
$('#import-json').onclick=()=>$('#import-file').click();
function valid(m){return m&&typeof m.id==='string'&&typeof m.updated==='string'&&typeof m.created==='string'&&['draft','complete'].includes(m.status)&&m.meta&&metadata.every(([k])=>typeof m.meta[k]==='string'||k==='venue'&&m.meta[k]===undefined)&&Array.isArray(m.people)&&m.people.length===2&&m.people.every(p=>p&&Array.isArray(p.notes)&&p.notes.length===4&&p.notes.every(n=>typeof n==='string')&&Array.isArray(p.events)&&p.events.every(e=>e&&typeof e.id==='string'&&Number.isInteger(e.q)&&e.q>=0&&e.q<4&&(eventHasTime(e)||e.remaining===null&&courtItems(e.courtDiagram).length>0)&&typeof e.text==='string'&&typeof e.category==='string'&&typeof e.kind==='string'&&typeof e.created==='string')&&p.ratings&&criteria.every(([k])=>p.ratings[k]===undefined||p.ratings[k]===''||[0,10,20,30,40,50,60,70,80,90,100].includes(Number(p.ratings[k])))&&['good','improve','summary','overall'].every(k=>typeof p[k]==='string'))}
$('#import-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(data.format!==1||!Array.isArray(data.matches)||!data.matches.length||!data.matches.every(valid))throw Error();if(!confirm(data.matches.length+'件の試合を復元します。同じIDの試合は上書きし、その他の試合は保持します。よろしいですか？'))return;const map=new Map(state.matches.map(m=>[m.id,m]));data.matches.forEach(m=>map.set(m.id,migrate(m)));state.matches=[...map.values()];persist(false);renderHistory();toast('バックアップを復元しました')}catch{toast('復元できません。試作版のJSONファイルを確認してください。')}finally{e.target.value=''}};

courtInit();theme();fields();renderLive();persist(false);
/* No service-worker caching of this authenticated app. */
