'use strict';
// Private, match-specific checklist. Supplemental fields are print-only.
const StartingList=(()=>{
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const input=(v='',cls='',max=80)=>'<input class="'+cls+'" value="'+esc(v)+'" maxlength="'+max+'" aria-label="印刷用補記">';
 const cell=(v)=>'<td>'+v+'</td>';
 const rows=(items,n)=>Array.from({length:n},(_,i)=>items[i]||{});
 function sheet({tournament,team,no,date,time,players=[],starters=[],staff=[],manager='',limit=18}){
  const n=Math.max(1,Number(limit)||18,players.length);const starts=new Set(starters),ps=[...players].sort((a,b)=>a.number-b.number);
  const pRows=rows(ps,n).map(p=>'<tr>'+cell(input(p.dnp===true?'DNP':p.id&&starts.has(p.id)?'×':'','sl-center',3))+cell(p.id?esc(p.number):input('','sl-center',2))+cell(p.id?esc(p.name):input())+cell(p.id?esc([p.captain?'C':'',p.position==='GK'?'GK':''].filter(Boolean).join('/')):input('','sl-center',8))+cell(input(p.kana||''))+cell(input(p.ageGrade||'','sl-center',24))+cell(input('','',40))+'</tr>').join('');
  const roles=r=>staff.filter(s=>s.role===r).map(s=>s.name),others=staff.filter(s=>!['監督','コーチ','手当てする者'].includes(s.role)).map(s=>s.name+(s.roleDetail?'（'+s.roleDetail+'）':''));
  const med=roles('手当てする者'),coaches=roles('コーチ');
  const staffLine=(a,b,c,d)=>'<tr><th>'+a+'</th><td>'+input(b)+'</td><th>'+c+'</th><td>'+input(d)+'</td></tr>';
  const uniform=['FPシャツ','パンツ／スコート','ソックス','GKシャツ'].map(t=>'<tr>'+[0,1].map(()=>'<th>'+t+'</th><td class="sl-mark">'+input('','sl-center',1)+'</td><td>'+input('','',40)+'</td>').join('')+'</tr>').join('');
  return '<article class="starting-sheet" style="--sl-row:'+Math.min(7,136/n)+'mm"><header class="sl-heading"><div class="sl-title">スターティングリスト</div><div class="sl-jha"><img src="starting-list-logo.png" alt="JHA">公益社団法人<br>日本ホッケー協会</div></header><div class="sl-tournament"><b>大会名</b> '+esc(tournament)+'</div><table class="sl-meta"><colgroup><col style="width:12%"><col style="width:23%"><col style="width:20%"><col></colgroup><thead><tr><th>試合番号</th><th>試合日</th><th>試合時間</th><th>チーム名</th></tr></thead><tbody><tr><td>'+esc(no)+'</td><td>'+esc(date)+'</td><td>'+esc(time)+'</td><td>'+esc(team)+'</td></tr></tbody></table><h3 class="sl-section">出　場　選　手</h3><table class="sl-players"><colgroup><col style="width:8%"><col style="width:9%"><col style="width:23%"><col style="width:10%"><col style="width:25%"><col style="width:13%"><col style="width:12%"></colgroup><thead><tr>'+['先発','背番号','氏　名','(C/GK)','ふりがな','年齢・学年','備考'].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+pRows+'</tbody></table><table class="sl-staff"><colgroup><col style="width:18%"><col style="width:32%"><col style="width:18%"><col style="width:32%"></colgroup>'+staffLine('監督',roles('監督')[0]||manager,'コーチ',coaches.join('、'))+staffLine('医療スタッフ',med[0]||'','医療スタッフ',med.slice(1).join('、'))+staffLine('その他の役員',others.slice(0,2).join('、'),'その他の役員',others.slice(2).join('、'))+'</table><table class="sl-uniform"><colgroup><col style="width:21%"><col style="width:5%"><col style="width:24%"><col style="width:21%"><col style="width:5%"><col style="width:24%"></colgroup><thead><tr><th colspan="3">First</th><th colspan="3">Second</th></tr></thead><tbody>'+uniform+'</tbody></table><div class="sl-note">※ 試合に着用するユニフォームに「×」を記入　　先発：×　出場停止：S　出場しない選手：DNP</div><div class="sl-to">TO ：<span></span></div></article>';
 }
 async function print(container,title){
  if(!container)return;let root=document.getElementById('starting-print-root');if(!root){root=document.createElement('div');root.id='starting-print-root';document.body.append(root)}
  if(root.classList.contains('measuring')||document.body.classList.contains('printing-starting'))return;root.innerHTML='';for(const original of container.querySelectorAll('.starting-sheet')){const copy=original.cloneNode(true);const source=original.querySelectorAll('input');copy.querySelectorAll('input').forEach((el,i)=>{const span=document.createElement('span');span.className=el.className;span.textContent=source[i].value;el.replaceWith(span)});const page=document.createElement('div');page.className='starting-print-page';page.append(copy);root.append(page)}
  if(!root.children.length)return;
  root.classList.add('measuring');await Promise.allSettled([...root.querySelectorAll('img')].map(img=>img.decode?img.decode():Promise.resolve()));if(document.fonts?.ready)await document.fonts.ready;for(const page of root.children){const sheet=page.firstElementChild,scale=Math.min(1,(page.clientHeight-8)/Math.max(sheet.scrollHeight,sheet.offsetHeight),(page.clientWidth-1)/Math.max(sheet.scrollWidth,sheet.offsetWidth));sheet.style.setProperty('--sl-fit',String(scale));sheet.style.setProperty('--sl-left',Math.max(0,(page.clientWidth-sheet.offsetWidth*scale)/2)+'px')}root.classList.remove('measuring');
  const prior=document.title;document.title=title;document.body.classList.add('printing-starting');const dialog=document.getElementById('modal'),wasOpen=dialog?.open;if(wasOpen)dialog.close();
  const cleanup=()=>{document.body.classList.remove('printing-starting');root.innerHTML='';document.title=prior;if(wasOpen&&!dialog.open)dialog.showModal();window.removeEventListener('afterprint',cleanup)};
  window.addEventListener('afterprint',cleanup,{once:true});try{window.print()}catch(err){cleanup();throw err}
 }
 return {sheet,print}
})();
if(typeof module!=='undefined')module.exports=StartingList;
function startingListPanel(m){
 if(publicMode)return '';const ids=[m.a,m.b],registered=ids.filter(tid=>hasLineup(m,tid)&&(!LINKED||matchSheet(m,tid)));
 return '<div class="lineup-workspace single-lineup"><div class="lineup-card"><h3>スターティングリスト</h3><p>登録済みの試合名簿を使用し、1チームにつきA4縦1ページを出力します。未登録のチームは先に出場選手・先発を登録してください。</p><div class="signature-toolbar">'+registered.map(tid=>btn(e(team(tid).name)+' のリスト','openStartingList(\''+m.id+'\',\''+tid+'\')','secondary')).join('')+(registered.length===2?btn('両チーム出力','openStartingList(\''+m.id+'\')','primary'):'')+'</div></div></div>';
}
function openStartingList(mid,tid){
 if(publicMode)return;const m=match(mid);if(!m)return;
 const ids=(tid?[tid]:[m.a,m.b]).filter(t=>[m.a,m.b].includes(t)&&hasLineup(m,t)&&(!LINKED||matchSheet(m,t)));if(!ids.length)return toast('試合名簿を登録してください');
 const html=ids.map(t=>{const sh=LINKED?matchSheet(m,t):null;return StartingList.sheet({tournament:tour().name,team:team(t).name,no:m.no,date:dateFull(m.date),time:m.time,players:matchRosterPlayers(m,t),starters:starters(m,t),staff:sh?.staff||[],manager:sh?.manager||team(t).manager,limit:rosterLimit()})}).join('');
 modal('スターティングリスト', '<div class="lineup-workspace single-lineup"><div class="lineup-card"><p>先発欄の「×」と「DNP」は自動反映。年齢・学年、ふりがな、備考、ユニフォーム等は印刷用に補記できます。補記は試合データには保存されません。</p><div class="signature-toolbar"><button class="primary" onclick="StartingList.print(document.getElementById(\'starting-preview\'),\'スターティングリスト_M'+m.no+'\')">PDF保存／印刷</button>'+btn('試合詳細へ戻る','openMatch(\''+m.id+'\',\'lineup\')','secondary')+'</div></div></div><div id="starting-preview">'+html+'</div>');
}
