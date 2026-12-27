/* Account administration. The browser holds only the public key and its own user session. */
let accountRows=[], csvPreview=[], accountBusy=false, accountListGeneration=0;
const accountRoleNames={um:'UM',umpire:'アンパイア',official:'競技役員'};
const accountHeaders=['JHA-ID','氏名','ふりがな','所属都道府県','区分','UMP級','UM級','TO級','JG級','TD級','登録状態','メールアドレス'];
function parseOfficialCSV(raw){
 const str=raw.replace(/^\uFEFF/,''),rows=[];let row=[],field='',quoted=false,closed=false;
 for(let i=0;i<str.length;i++){
  const c=str[i];if(quoted){if(c==='"'){if(str[i+1]==='"'){field+='"';i++}else {quoted=false;closed=true}}else field+=c;continue}
  if(closed&&c!==','&&c!=='\r'&&c!=='\n')throw Error('CSVの引用符を確認してください');
  if(c==='"'){if(field||closed)throw Error('CSVの引用符を確認してください');quoted=true;continue}
  if(c===','){row.push(field);field='';closed=false;continue}
  if(c==='\n'||c==='\r'){if(c==='\r'&&str[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field='';closed=false;continue}
  field+=c;
 }
 if(quoted)throw Error('CSVの引用符が閉じられていません');
 if(field||row.length||closed){row.push(field);rows.push(row)}
 return rows.filter(r=>r.some(v=>v.trim()));
}
// JHA export is often Windows-31J (Shift_JIS), with Excel text literals like ="000001".
function decodeOfficialCSV(bytes){
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
 catch{return new TextDecoder('shift_jis',{fatal:true}).decode(bytes)}
}
function unwrapJhaCSVCell(value){
 const text=String(value??'').trim(),literal=text.match(/^="([\s\S]*)"$/);
 return literal?literal[1].replace(/""/g,'"').trim():text;
}
const jhaRequiredHeaders=['メンバーID','氏名','氏名カナ','保有資格','資格状態','都道府県'];
const jhaQualification=value=>String(value??'').normalize('NFKC').trim();
const jhaList=value=>jhaQualification(value).split(/[、,\r\n]+/).map(x=>x.trim()).filter(Boolean);
function jhaRole(qualification){
 const q=jhaQualification(qualification);
 const ump=q.match(/^([ABCD])級公認審判員$/i),to=q.match(/^テクニカルオフィシャル([1-4])級$/);
 if(ump)return ['UMP',ump[1].toUpperCase()];
 if(q==='アンパイアマネージャー')return ['UM','UM'];
 if(to)return ['TO','T'+to[1]];
 return null;
}
function parseJhaOfficialRow(v,errors,notes){
 const quals=[...new Set(jhaList(v('保有資格')))],statuses=new Map(),grades={},validQuals=[];
 for(const value of jhaList(v('資格状態'))){
  const m=value.match(/^([^()]+)\(([^()]+)\)$/);
  if(!m)continue;
  const q=jhaQualification(m[2]),status=m[1].trim();
  if(statuses.has(q)&&statuses.get(q)!==status&&jhaRole(q))errors.push('資格状態が矛盾：'+q);
  statuses.set(q,status);
 }
 for(const qualification of quals){
  const mapping=jhaRole(qualification);
  if(!mapping){notes.push('未対応資格（登録対象外）：'+qualification);continue}
  const [role,grade]=mapping,status=statuses.get(qualification);
  if(!status){errors.push('資格状態を確認できません：'+qualification);continue}
  if(status!=='有効'){notes.push('有効でない資格（登録対象外）：'+qualification);continue}
  if(grades[role]&&grades[role]!==grade){errors.push('同じ資格区分に複数の級：'+role);continue}
  grades[role]=grade;validQuals.push(qualification);
 }
 const types=officialRoles.filter(role=>Object.hasOwn(grades,role));
 if(!types.length)errors.push('有効な対応資格がありません');
 // A master record has just one prefecture. Compare the prefecture of each valid qualification.
 const prefByQualification=new Map(),plain=[];
 for(const entry of jhaList(v('都道府県'))){
  const m=entry.match(/^([^()]+)\(([^()]+)\)$/);
  if(m){
   const q=jhaQualification(m[2]),pref=m[1].trim();
   if(!prefByQualification.has(q))prefByQualification.set(q,new Set());
   prefByQualification.get(q).add(pref);
  }else plain.push(entry);
 }
 const prefValues=new Set(plain);
 for(const q of validQuals){
  const values=prefByQualification.get(q);
  if(values)for(const pref of values)prefValues.add(pref);
  else if(!plain.length)errors.push('資格に対応する都道府県を確認できません：'+q);
 }
 if([...prefValues].some(pref=>!prefectures.includes(pref)))errors.push('都道府県が不正');
 if(prefValues.size>1)errors.push('資格ごとの所属都道府県が異なるため個別登録してください');
 const prefecture=prefValues.size===1?[...prefValues][0]:'';
 return {jhaId:normalizeJhaId(v('メンバーID')),name:v('氏名'),kana:v('氏名カナ'),prefecture,types,grades,active:true};
}
// Convert readings only; keep original ID, name and internal spaces.
function csvKanaToHiragana(value){
 return String(value??'').replace(/[\uFF65-\uFF9F]+/g,s=>s.normalize('NFKC')).normalize('NFC')
  .replace(/[\u30A1-\u30F6\u30FD\u30FE]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60))
  .replace(/[\u30F7-\u30FA]/g,c=>'わゐゑを'[c.charCodeAt(0)-0x30F7]+'\u3099');
}
function normalizePersonSpaces(value){return String(value??'').trim().replace(/[\s\u3000]+/g,' ')}
function validContactEmail(value){return !value||(value.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))}
function csvOfficialDiff(before,after){
 const values=p=>({name:p.name||'',kana:p.kana||'',prefecture:p.prefecture||'',block:officialBlock(p)||'',roles:officialRoleSummary(p),contactEmail:p.contactEmail||'',active:p.active===false?'非アクティブ':'活動中'});
 const x=values(before),y=values(after),labels={name:'氏名',kana:'ふりがな',prefecture:'所属都道府県',block:'所属ブロック',roles:'資格・区分',contactEmail:'連絡用メール',active:'登録状態'};
 return Object.keys(labels).filter(k=>x[k]!==y[k]).map(k=>({label:labels[k],before:x[k],after:y[k]}));
}
function validateOfficialCSV(raw,existing=db().officials){
 const rows=parseOfficialCSV(raw);if(rows.length<2)throw Error('CSVにデータ行がありません');
 if(rows.length>101)throw Error('1回に登録できるのは100人までです');
 const headers=rows.shift().map(x=>x.trim());
 const jhaFormat=jhaRequiredHeaders.every(h=>headers.includes(h));
 if(new Set(headers).size!==headers.length||(!jhaFormat&&accountHeaders.filter(h=>!['PM級','TD級','メールアドレス'].includes(h)).some(h=>!headers.includes(h))))throw Error('JHAイベント申込者CSVまたはポータル用テンプレートの列見出しを確認してください');
 const idx=h=>headers.indexOf(h),seen=new Set();
 return rows.map((row,i)=>{
  const v=h=>jhaFormat?unwrapJhaCSVCell(row[idx(h)]):String(row[idx(h)]??'').trim(),errors=[],notes=[];
  let parsed;
  if(row.length!==headers.length)errors.push('列数が違います');
  if(jhaFormat)parsed=parseJhaOfficialRow(v,errors,notes);
  else{
   let types=v('区分').split(/[\/／;；|・、]+/).map(x=>x.trim().toUpperCase()).filter(Boolean);
   const grades=Object.fromEntries(types.map(t=>[t,v(t+'級').replace(/級$/,'').toUpperCase()]));
   if(types.includes('PM')){if(!types.includes('TO')){types.push('TO');grades.TO=grades.PM;}types=types.filter(t=>t!=='PM');delete grades.PM;notes.push('旧PM区分をTOに統合');}
   const status=v('登録状態');
   for(const t of officialRoles)if(v(t+'級')&&!types.includes(t))errors.push(t+'級は区分と不一致');
   if(status&&!['活動中','非アクティブ'].includes(status))errors.push('登録状態が不正');
   parsed={jhaId:normalizeJhaId(v('JHA-ID')),name:v('氏名'),kana:v('ふりがな'),prefecture:v('所属都道府県'),types,grades,active:status!=='非アクティブ'};
  }
  const {jhaId,prefecture,types,grades,active}=parsed;
  const name=normalizePersonSpaces(parsed.name),kana=normalizePersonSpaces(csvKanaToHiragana(parsed.kana)),contactEmail=v('メールアドレス');
  if(!jhaId)errors.push('JHA-ID未入力');if(seen.has(jhaId)&&jhaId)errors.push('CSV内でJHA-ID重複');if(jhaId)seen.add(jhaId);
  const matches=jhaId?existing.filter(p=>normalizeJhaId(p.jhaId)===jhaId):[],old=matches[0];
  if(matches.length>1)errors.push('マスター内のJHA-IDが重複しています');
  if(!validContactEmail(contactEmail))errors.push('メールアドレスの形式が不正');
  if(!name)errors.push('氏名未入力');
  if(prefecture&&!prefectures.includes(prefecture))errors.push('都道府県が不正');
  if(!types.length||types.some(t=>!officialRoles.includes(t))||new Set(types).size!==types.length)errors.push('区分が不正');
  if(types.some(t=>officialRoles.includes(t)&&!gradeOptions(t).some(o=>o.id===grades[t])))errors.push('資格が不正');
  if([jhaId,name,kana].some(x=>x.length>150))errors.push('入力が長すぎます');
  const type=types[0]||'';
  let body={id:uid(),jhaId,name,kana,prefecture,block:blockForPrefecture(prefecture),types,grades,type,grade:grades[type]||'',relatedTeams:[],unavailable:'',active};
  if(contactEmail)body.contactEmail=contactEmail;
  if(old){
   // Do not remove existing roles, erase blank contact details, or reactivate an inactive official on import.
   const retained=officialTypes(old).filter(t=>!types.includes(t));
   const mergedTypes=officialRoles.filter(t=>types.includes(t)||retained.includes(t));
   const mergedGrades=Object.fromEntries(mergedTypes.map(t=>[t,types.includes(t)?grades[t]:roleGrade(old,t)]));
   if(retained.length)notes.push('CSV未掲載の既存資格は保持（個別確認）：'+retained.join('、'));
   const primary=mergedTypes.includes(old.type)?old.type:mergedTypes[0];
   body={...old,name,kana,prefecture,block:blockForPrefecture(prefecture),types:mergedTypes,grades:mergedGrades,type:primary,grade:mergedGrades[primary]||'',active:old.active};
   if(contactEmail)body.contactEmail=contactEmail;
  }
  const differences=old?csvOfficialDiff(old,body):[];
  const action=old?(differences.length?'update':'same'):'new';
  return {row:i+2,errors:[...new Set(errors)],notes,format:jhaFormat?'JHAイベント申込者CSV':'ポータル形式CSV',body,action,differences,selected:action==='new',oldId:old?.id||'',csvEmail:contactEmail};
 });
}
async function accountRequest(data){
 if(mode!=='admin'||cloudProfile?.role!=='admin')throw Error('管理者のみ利用できます');
 await validSession();
 const res=await fetch(CLOUD_URL+'/functions/v1/officials-account-admin',{method:'POST',headers:{apikey:CLOUD_KEY,Authorization:'Bearer '+cloudSession.access_token,'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'});
 let output;try{output=await res.json()}catch{throw Error('アカウント管理機能に接続できません。Edge Functionを確認してください。')}
 if(!res.ok)throw Error(output?.message||'アカウント操作に失敗しました。Edge Functionを確認してください。');
 return output;
}
function accountNotice(s){$('#account-message').textContent=s}
async function accountTask(work){
 if(accountBusy||cloudSwitching||cloudRefreshing||mode!=='admin')return;
 accountBusy=true;cloudRefreshing=true;$('#cloud-app').inert=true;
 try{if(!await window.cloudFlush()||window.cloudPending())throw Error('未保存のデータがあります。保存後に再試行してください。');await work()}
 catch(e){accountNotice(errorText(e))}
 finally{accountBusy=false;cloudRefreshing=false;$('#cloud-app').inert=false}
}
function csvLoginWarnings(r){
 if(!r.csvEmail||!r.oldId)return [];
 if(typeof accountListLoaded==='undefined'||!accountListLoaded)return ['ログインメールは未確認（変更しません）'];
 return accountRows.filter(a=>a.officialId===r.oldId&&a.email&&a.email.toLowerCase()!==r.csvEmail.toLowerCase()).map(a=>'ログインメールと不一致：'+a.email+'（変更しません）');
}
function renderCSVPreview(){
 const box=$('#csv-preview'),bad=csvPreview.filter(r=>r.errors.length).length;
 const counts=action=>csvPreview.filter(r=>r.action===action).length;
 const diffHtml=r=>r.differences.map(d=>'<div><strong>'+esc(d.label)+'</strong>：'+esc(d.before||'未設定')+' → '+esc(d.after||'未設定')+'</div>').join('');
 box.innerHTML=csvPreview.length?'<p>'+esc(csvPreview[0].format)+' ／ 新規 '+counts('new')+'件 ／ 変更候補 '+counts('update')+'件 ／ 変更なし '+counts('same')+'件 ／ エラー '+bad+'件</p><p class="muted">変更候補は内容を確認し、更新する行だけチェックしてください。既存のログインメール・アカウントは変更しません。</p><div class="account-table"><table><thead><tr><th>選択</th><th>JHA-ID・氏名</th><th>資格・所属</th><th>連絡用メール</th><th>確認結果・変更内容</th></tr></thead><tbody>'+csvPreview.map((r,i)=>'<tr><td>'+(!r.errors.length&&r.action!=='same'?'<input type="checkbox" aria-label="'+esc('行 '+r.row+' を登録・更新')+'" data-csv-choice="'+i+'" '+(r.selected?'checked':'')+'>':'—')+'</td><td>'+esc(r.body.jhaId)+'<br>'+esc(r.body.name)+'<div class="muted">'+esc(r.body.kana||'')+'</div></td><td>'+esc(officialRoleSummary(r.body))+'<div class="muted">'+esc([r.body.prefecture,r.body.block].filter(Boolean).join(' / '))+'</div></td><td>'+esc(r.body.contactEmail||'未設定')+'</td><td>'+esc(r.errors.join('、')||(r.action==='new'?'新規登録':r.action==='update'?'要確認・更新候補':'変更なし'))+diffHtml(r)+[...r.notes,...csvLoginWarnings(r)].map(n=>'<div class="muted">'+esc(n)+'</div>').join('')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted">まだ確認するCSVはありません。</p>';
 const sync=()=>{$('#csv-register').disabled=!!bad||!csvPreview.some(r=>r.selected&&r.action!=='same'&&!r.errors.length)};
 $$('[data-csv-choice]').forEach(el=>el.onchange=()=>{csvPreview[Number(el.dataset.csvChoice)].selected=el.checked;sync()});
 sync();
}

function renderAccountRows(){
 const p=official($('#account-person').value),linked=accountRows.filter(a=>a.officialId===p?.id);
 const target=$('#account-detail');
 target.innerHTML=p?(linked.length?linked.map(a=>'<div class="listrow"><strong>'+esc(a.email||'メール未登録')+'</strong> '+badge(!a.active?'利用停止':a.confirmed?'利用可能':'招待中',!a.active||!a.confirmed?'warn':'ok')+'<div class="muted">'+esc(accountRoleNames[a.role]||a.role)+'</div><div class="row wrap">'+(a.active?'<button data-account-action="'+(a.confirmed?'reset':'resend')+'" data-account-id="'+esc(a.id)+'">'+(a.confirmed?'再設定メール':'招待を再送')+'</button><button data-account-action="stop" data-account-id="'+esc(a.id)+'">利用停止</button>':'<button data-account-action="resume" data-account-id="'+esc(a.id)+'">利用再開</button>')+'<button data-account-password="'+esc(a.id)+'">パスワード指定</button></div></div>').join(''):'<label>本人のメールアドレス<input id="account-email" type="email" autocomplete="off" placeholder="name@example.com" value="'+esc(p.contactEmail||'')+'"></label><div class="row wrap"><button id="account-invite" class="primary" '+(!p.active?'disabled':'')+'>発行・招待メール送信</button><button id="account-link" '+(!p.active?'disabled':'')+'>既存アカウントを紐付け</button></div>'):'<p class="muted">登録済み競技役員を選択してください。</p>';
 if(p&&linked.length&&p.contactEmail){target.insertAdjacentHTML('afterbegin','<p class="muted">マスター連絡用メール：'+esc(p.contactEmail)+(linked.some(a=>a.email&&a.email.toLowerCase()!==p.contactEmail.toLowerCase())?' ／ ログインメールと不一致（自動変更なし）':'')+'</p>')}
 if(p&&!linked.length){
  const issue=action=>{const email=$('#account-email').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return accountNotice('メールアドレスを確認してください');
   if(!confirm(p.name+' と '+email+' を紐付け'+(action==='invite'?'、招待メールを送信しますか？':'ますか？ 本人の既存アカウントであることを確認してください。')))return;
   accountTask(async()=>{const result=await accountRequest({action,officialId:p.id,email});try{await loadAccountRows()}catch{}accountNotice(result.message)});
  };
  $('#account-invite').onclick=()=>issue('invite');$('#account-link').onclick=()=>issue('link_existing');
 }
 $$('[data-account-password]').forEach(b=>b.onclick=()=>{
  accountEditId=b.dataset.accountPassword;renderLinkEditor();
  $('#account-password-section')?.scrollIntoView?.({block:'start'});
 });
 $$('[data-account-action]').forEach(b=>b.onclick=()=>{
  const a=accountRows.find(x=>x.id===b.dataset.accountId),action=b.dataset.accountAction;if(!a)return;
  const labels={stop:'ポータルの利用を停止',resume:'ポータルの利用を再開',reset:'パスワード再設定メールを送信',resend:'招待メールを再送'};
  if(!confirm(a.email+'：'+labels[action]+'しますか？'))return;
  accountTask(async()=>{const r=await accountRequest({action,id:a.id});try{await loadAccountRows()}catch{}accountNotice(r.message)});
 });
}
async function loadAccountRows(){
 const result=await accountRequest({action:'list'});if(!Array.isArray(result.accounts))throw Error('一覧取得に失敗しました');
 accountRows=result.accounts;accountListLoaded=true;
 if(view!=='account-admin'||mode!=='admin')return;
 const select=$('#account-person'),selected=select.value;
 select.innerHTML=opt(db().officials.slice().sort((a,b)=>(a.kana||a.name).localeCompare(b.kana||b.name,'ja')).map(p=>({id:p.id,name:personLabel(p)+' '+(p.jhaId||'')+' ['+(accountRows.some(a=>a.officialId===p.id)?'発行済み':'未発行')+']'})),selected,'役員を選択');
 select.value=db().officials.some(p=>p.id===selected)?selected:'';
 select.disabled=false;renderAccountRows();
 $('#account-summary').textContent='登録役員 '+db().officials.length+'人 ／ 発行済み '+new Set(accountRows.map(a=>a.officialId).filter(Boolean)).size+'人 ／ 利用停止 '+accountRows.filter(a=>a.officialId&&!a.active).length+'アカウント';
 accountTable();renderLinkEditor();if(csvPreview.length)renderCSVPreview();
}
function renderAccountAdmin(){
 if(mode!=='admin')return;
 csvPreview=[];accountRows=[];accountListLoaded=false;const generation=++accountListGeneration;
 $('#account-admin').innerHTML='<div class="panel"><h2>競技役員・アカウント管理</h2><p class="muted">マスター登録とログイン発行は別管理です。招待後に本人が設定するか、発行済みアカウントのパスワードを管理者が直接指定できます。</p><div class="row wrap"><button id="account-individual" class="primary">競技役員を個別登録</button><button id="account-reload">アカウント一覧を取得</button></div><p id="account-message" role="status" class="notice" aria-live="polite"></p></div>'+
 '<div class="panel"><h2>CSV一括登録</h2><p class="muted">JHAイベント申込者CSV（ダウンロードしたファイルをそのまま使用可）と従来のポータル形式に対応。UTF-8・Shift-JISを自動判定し、氏名カナをひらがなに変換します。新規登録・既存情報の更新候補をJHA-IDで判定（1回最大100人）。既存情報は差分を確認し選択した場合のみ更新します。有効な審判員・UM・TO資格を読み込み、JG・PM・TDの役割は必要に応じ個別設定してください。メールアドレスは管理者専用の連絡用メールとして保存し、発行画面に反映。ログイン用メールを自動変更せず、電話番号等は保存しません。</p><div class="row wrap"><button id="csv-template">ポータル形式テンプレート</button><label>CSVファイル<input id="csv-file" type="file" accept=".csv,text/csv"></label></div><div id="csv-preview"></div><button id="csv-register" class="primary" disabled>選択した役員を登録・更新</button></div>'+
 '<div class="panel"><h2>ログインアカウント</h2><p id="account-summary" class="muted">一覧未取得</p><label>競技役員<select id="account-person" disabled><option>一覧取得中</option></select></label><div id="account-detail"></div><p class="muted">管理者・審判部長のアカウントは対象外です。利用停止はポータルへのアクセスを停止し、評価・アポイント履歴は削除しません。</p></div>'+
 '<div class="panel"><h2>アカウント紐付け一覧</h2><div class="subgrid"><label>検索<input id="account-search" placeholder="氏名・JHA-ID・メールアドレス"></label>'+selectField('account-filter','状態',toOptions(['利用中','招待中','利用停止','未紐付け','未発行']),'','すべて')+'</div><div id="account-table-results"></div><div id="account-link-editor"></div></div><div class="panel"><h2>紐付け変更履歴</h2><button id="account-history-load">最新200件を取得</button><div id="account-history-results"></div></div>';
 $('#account-individual').onclick=()=>{editMasterId='';show('official-master')};
 $('#account-reload').onclick=()=>accountTask(loadAccountRows);
 $('#account-person').onchange=renderAccountRows;
 $('#csv-template').onclick=()=>download('officials-template.csv','\uFEFF'+accountHeaders.map(cell).join(',')+'\r\n'+['000001','架空 太郎','かくう たろう','富山県','UM/UMP','A','UM','','','','','活動中',''].map(cell).join(',')+'\r\n','text/csv;charset=utf-8');
 $('#csv-file').onchange=async()=>{csvPreview=[];try{const file=$('#csv-file').files[0];if(file){if(file.size>2000000)throw Error('CSVが大きすぎます');const raw=decodeOfficialCSV(await file.arrayBuffer());if(view!=='account-admin'||mode!=='admin'||generation!==accountListGeneration)return;csvPreview=validateOfficialCSV(raw);for(const r of csvPreview)r.version=r.oldId?(cloudVersions.get(recordKey('officials',r.oldId))||0):0;accountNotice('確認結果を表示しました。必要に応じてCSVを修正してください。')}}catch(e){accountNotice('CSVを読み込めません：'+e.message)}renderCSVPreview()};
 $('#csv-register').onclick=()=>{
  if(!csvPreview.length||csvPreview.some(r=>r.errors.length))return;
  const selected=csvPreview.filter(r=>r.selected&&r.action!=='same');
  if(!selected.length)return;
  const added=selected.filter(r=>r.action==='new').length,updated=selected.length-added;
  if(!confirm('新規登録 '+added+'人、確認済みの既存役員更新 '+updated+'人を実行します。ログインメール・アカウントは変更しません。よろしいですか？'))return;
  accountTask(async()=>{
   for(const r of selected){
    const current=duplicateJhaOfficial(r.body.jhaId);
    if(r.action==='new'&&current||r.action==='update'&&(!current||current.id!==r.oldId||r.version<1||cloudVersions.get(recordKey('officials',r.oldId))!==r.version))throw Error('VERSION_CONFLICT');
   }
   const batch=selected.map(r=>({kind:'officials',key:r.body.id,body:r.body,version:r.version}));
   const result=await rpc('hockey_save_mode',{changes:batch,requested_role:'admin'});
   if(!Array.isArray(result)||result.length!==batch.length)throw Error('登録結果を確認できません。最新データを取得してください。');
   csvPreview=[];await cloudLoad('admin');try{await loadAccountRows()}catch{}accountNotice('新規 '+added+'人・更新 '+updated+'人を保存しました。');
  });
 };

 renderCSVPreview();bindLinkManagement();
 if(!cloudRefreshing&&!cloudSwitching)accountTask(loadAccountRows);else {$('#account-person').innerHTML='<option>一覧取得ボタンを押してください</option>';}
}
// TD uses the existing official mode. Scope is determined server-side by tdId.
function isTdTournament(t,p=official(actor)){return !!t&&!!p?.active&&hasRole(p,'TD')&&t.tdId===p.id}
function techGameReadOnly(g,withStatus=false){
 const t=tour(g.tid),myRoles=['to','tjg','sjg','sjg2'].filter(k=>g.slots?.[k]===actor).map(k=>rolesText[k]);
 if(gamePM(g)===actor)myRoles.push('PM');if(isTdTournament(t))myRoles.push('TD');
 return '<div class="listrow"><div class="row wrap between"><strong>'+esc(gameTitle(g))+'</strong>'+(withStatus?badge(stateLabel(g.status),g.status==='published'?'ok':'warn'):badge(myRoles.join(' / '),'ok'))+'</div><div class="muted">'+esc([g.date+' '+g.time,g.venue||'会場未設定',gameKind(g),g.stage,g.duration?g.duration+'分':''].filter(Boolean).join(' / '))+'</div><div>PM：'+esc(gamePMName(g))+' ／ TD：'+esc(apptName(t?.tdId))+'</div><div>'+appointmentRoles.map(k=>'<span class="rolechip">'+rolesText[k]+'：'+esc(apptName(g.slots?.[k]))+'</span>').join('')+'</div><div class="muted">担当UM：'+esc(apptName(g.slots?.um))+'</div>'+uniformPublicHtml(g)+'</div>';
}
function tdRosterHtml(t){
 const group=(label,ids,type)=>'<div class="listrow"><strong>'+esc(label)+'（'+ids.length+'人）</strong><div class="chips">'+ids.map(id=>'<span class="rolechip">'+esc(apptName(id))+(type&&official(id)?' '+esc(gradeText(type,roleGrade(official(id),type))):'')+'</span>').join('')+(ids.length?'':'<span class="muted">未登録</span>')+'</div></div>';
 return '<details class="panel"><summary>大会参加競技役員</summary>'+group('TD',[t.tdId].filter(Boolean),'TD')+group('PM',tournamentPMs(t),'PM')+memberGroups.map(([key,label,type])=>group(label,t[key]||[],type)).join('')+'</details>';
}
function tdTeamsHtml(list){
 const ids=[...new Set(list.flatMap(g=>[g.teamA,g.teamB]).filter(Boolean))];
 return '<details class="panel"><summary>参加チーム・ユニフォーム（試合登録済み）</summary>'+ids.map(id=>{const t=team(id);return '<div class="listrow"><strong>'+esc(tname(id))+'</strong>'+[0,1].map(i=>'<p class="muted">セット'+(i+1)+'：'+esc(uniformParts.map(([k,l])=>l+' '+(t?.uniforms?.[i]?.[k]||'未設定')).join(' ／ '))+'</p>').join('')+'</div>'}).join('')+(ids.length?'':'<p class="muted">試合に登録されたチームはありません。</p>')+'</details>';
}
function tdActivityHtml(t,list){
 const published=list.filter(g=>g.status==='published'),people=(t.participants||[]).map(official).filter(Boolean),teams=[...new Set(list.flatMap(g=>[g.teamA,g.teamB]))].map(team).filter(Boolean);
 return '<details class="panel"><summary>活動実績・アポイント分析（公開済み試合）</summary>'+(people.length?matrixHtml('ペアリング回数（UMP1・UMP2）',people,people,(a,b)=>countPair(a.id,b.id,published),true,{compact:true,rowLabel:'アンパイア'}):'<p class="muted">対象アンパイアなし</p>')+(people.length&&teams.length?matrixHtml('チーム別担当回数（UMP1・UMP2）',teamDisplayOptions(teams),people,(t,p)=>countTeam(p.id,t.id,published),false,{compact:true,rowLabel:'チーム',firstWidth:124}):'')+'</details>';
}
function tdTournamentHtml(t){
 const all=gamesFor(t.id),date=workDate(),venue=workVenue(),list=workGames();
 const courts=tournamentCourtPMs(t);
 return '<div class="panel"><div class="sectionhead"><h2>TD担当大会</h2>'+badge('大会・試合・チーム・アポイント編集可','ok')+'</div><h3>'+esc(t.name)+'</h3><p>'+esc([t.year,t.category,t.start+' ～ '+t.end].filter(Boolean).join(' ／ '))+'</p><p>会場：'+esc((t.venues||[]).join('、')||'未設定')+'</p><p>種別：'+esc(eventKinds(t).join('、')||'未設定')+'</p><p>TD：'+esc(apptName(t.tdId))+'</p><div class="stats">'+stat('登録試合',all.length)+stat('アポ公開済',all.filter(g=>g.status==='published').length)+stat('仮登録',all.filter(g=>g.status==='draft').length)+'</div><div class="formactions"><button id="td-edit-appointments" class="primary">アポイントを編集する</button></div></div>'+tdRosterHtml(t)+tdTeamsHtml(all)+tdActivityHtml(t,all)+dateSelectionPanel('td-work-date')+(date&&venue!==null?'<div class="panel"><div class="sectionhead"><h2>試合・アポイント一覧</h2><button id="td-print">印刷 / PDF</button></div><div id="appt-print-options" hidden></div><p>コート担当PM：'+esc(courtPMId(t,date,venue)?apptName(courtPMId(t,date,venue)):'未設定')+'</p>'+list.map(g=>techGameReadOnly(g,true)).join('')+(list.length?'':'<p class="muted">該当する試合はありません。</p>')+'</div>':'');
}
function renderTechPage(){
 if(mode!=='official')return;
 const p=official(actor),tds=db().tournaments.filter(t=>isTdTournament(t,p)),t=tour(currentTid);
 const tdView=isTdTournament(t,p);
 const games=db().games.filter(g=>g.status==='published'&&!isTdTournament(tour(g.tid),p)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 $('#technical-page').innerHTML=(tdView?tdTournamentHtml(t):tds.length?'<div class="panel"><h2>TD担当大会</h2><p>上部の対象大会から担当大会を選択してください。</p>'+tds.map(x=>'<button class="secondary" data-td-tour="'+esc(x.id)+'">'+esc(x.name)+'</button>').join('')+'</div>':'')+'<div class="panel"><h2>'+esc(p?.name||'競技役員')+' の'+(tds.length?'その他の':'')+'公開アポイント</h2><p class="muted">TO・JG・PM等として担当する公開済みの試合のみ表示します。</p>'+games.map(g=>'<h3>'+esc(tourname(g.tid))+'</h3>'+techGameReadOnly(g)).join('')+(games.length?'':'<p>担当する公開済み試合はありません。</p>')+'</div>';
 $$('[data-td-tour]').forEach(b=>b.onclick=()=>{const chosen=tour(b.dataset.tdTour);if(!isTdTournament(chosen))return;currentTid=chosen.id;$('#current-tournament').value=currentTid;setWorkDate(currentTid,'');refreshPortal();renderTechPage()});
 if(tdView){$('#td-edit-appointments').onclick=()=>show('appointments');bindWorkDate('td-work-date',renderTechPage);if($('#td-print'))$('#td-print').onclick=()=>openAppointmentPrint(workGames());}
}
const passwordRedirect='https://hockey-officials-portal.github.io/officials-management/?password=1';
async function sendSelfReset(){
 const email=$('#login-email').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ $('#login-error').textContent='メールアドレスを入力してください';return; }
 if(!confirm(email+' に再設定メールを送信しますか？'))return;
 $('#forgot-password').disabled=true;
 try{await request('/auth/v1/recover?redirect_to='+encodeURIComponent(passwordRedirect),{email},null);$('#login-error').textContent='登録済みのメールであれば、再設定メールが送られます。'}
 catch{ $('#login-error').textContent='メール送信を受け付けられませんでした。時間をおいて再試行してください。' }
 finally{$('#forgot-password').disabled=false}
}
function passwordFlow(){
 const params=new URLSearchParams(location.hash?.slice(1)||''),type=params.get('type');
 const access=params.get('access_token'),refresh=params.get('refresh_token');
 if(!access&&!params.get('error')&&!(new URLSearchParams(location.search||'').has('password')))return;
 // Remove sensitive fragments before showing the password form. Never store tokens.
 history.replaceState(null,'',location.pathname);
 if(!access||!refresh||!['invite','recovery'].includes(type)){ $('#login-error').textContent='リンクが無効または期限切れです。管理者に再送を依頼してください。';return; }
 acceptSession({access_token:access,refresh_token:refresh,expires_in:Number(params.get('expires_in'))||3600});
 $('#cloud-login-form').hidden=true;$('#forgot-password').hidden=true;$('#password-setup').hidden=false;
 $('#login-error').textContent='初回または再設定用のパスワードを登録してください。';
 $('#password-setup').onsubmit=async e=>{
  e.preventDefault();const a=$('#new-password').value,b=$('#confirm-password').value;
  if(a.length<12||a!==b){$('#login-error').textContent='12文字以上の同じパスワードを2回入力してください。';return;}
  $('#password-submit').disabled=true;
  try{
   await validSession();const res=await fetch(CLOUD_URL+'/auth/v1/user',{method:'PUT',headers:{apikey:CLOUD_KEY,Authorization:'Bearer '+cloudSession.access_token,'Content-Type':'application/json'},body:JSON.stringify({password:a}),cache:'no-store'});
   if(!res.ok)throw Error('パスワードを設定できません。条件またはリンクの期限をご確認ください。');
   $('#new-password').value='';$('#confirm-password').value='';try{await request('/auth/v1/logout',{},cloudSession.access_token)}catch{}cloudSession=null;
   $('#password-setup').hidden=true;$('#cloud-login-form').hidden=false;$('#forgot-password').hidden=false;$('#login-error').textContent='パスワードを設定しました。メールアドレスと新しいパスワードでログインしてください。';
  }catch(e){$('#login-error').textContent=errorText(e)}finally{$('#password-submit').disabled=false;}
 };
}
$('#forgot-password').onclick=sendSelfReset;
passwordFlow();

let accountEditId='',accountListLoaded=false;
const accountStatus=a=>!a?'未発行':!a.officialId?'未紐付け':!a.active?'利用停止':a.confirmed?'利用中':'招待中';
function matchingAccountRole(p,role){return role==='umpire'?hasRole(p,'UMP'):role==='um'?hasRole(p,'UM'):role==='official'?['TO','JG','TD'].some(r=>hasRole(p,r)):false}
function accountTable(){
 if(mode!=='admin'||view!=='account-admin')return;
 if(!accountListLoaded)return;
 const keyword=$('#account-search').value.trim().toLowerCase(),filter=$('#account-filter').value;
 const entries=[...db().officials.flatMap(p=>{
  const links=accountRows.filter(a=>a.officialId===p.id);return links.length?links.map(a=>({p,a})): [{p,a:null}];
 }),...accountRows.filter(a=>!a.officialId||!official(a.officialId)).map(a=>({p:null,a}))];
 const matches=entries.filter(({p,a})=>{
  const status=accountStatus(a);
  return (!filter||status===filter)&&[p?.name,p?.kana,p?.jhaId,p?.contactEmail,a?.email,a?.officialId].join(' ').toLowerCase().includes(keyword);
 });
 $('#account-table-results').innerHTML='<p class="muted">'+matches.length+'件</p><div class="account-table"><table><thead><tr><th>競技役員</th><th>メールアドレス</th><th>ログイン区分</th><th>状態</th><th>操作</th></tr></thead><tbody>'+matches.map(({p,a})=>'<tr><td>'+esc(p?.name||'(未紐付け)')+'<br><small>'+esc(p?.jhaId||'')+'</small></td><td>'+esc(a?.email||'—')+'</td><td>'+esc(a?accountRoleNames[a.role]||'未設定':officialRoleSummary(p))+'</td><td>'+badge(accountStatus(a),a?.active&&a?.confirmed?'ok':'warn')+'</td><td>'+(a?'<button data-edit-account="'+esc(a.id)+'">編集</button>':'<button data-issue-official="'+esc(p.id)+'">発行</button>')+'</td></tr>').join('')+'</tbody></table></div>';
 $$('[data-edit-account]').forEach(b=>b.onclick=()=>{accountEditId=b.dataset.editAccount;renderLinkEditor();$('#account-link-editor').scrollIntoView?.({block:'start'})});
 $$('[data-issue-official]').forEach(b=>b.onclick=()=>{$('#account-person').value=b.dataset.issueOfficial;renderAccountRows();$('#account-person').scrollIntoView?.({block:'center'})});
}
function validAdminPassword(password){return typeof password==='string'&&Array.from(password).length>=12&&new TextEncoder().encode(password).length<=72&&!!password.trim()}
function accountPasswordForm(a){
 if(!a.officialId||!Object.hasOwn(accountRoleNames,a.role))return '';
 return '<section id="account-password-section"><div class="divider"></div><h3>ログインパスワードの直接指定</h3><p class="muted">現在のパスワードは確認できません。新しいパスワードで上書きします。12文字以上、UTF-8で72バイト以内。既存パスワードは再利用しないでください。</p>'+
 (!a.confirmed?'<p class="notice">メール未確認のアカウントです。パスワードを変更してもメール確認は行われません。</p>':'')+
 (!a.active?'<p class="notice">利用停止中です。パスワードを変更しても利用停止は解除されません。</p>':'')+
 '<label>新しいパスワード<input id="account-new-password" type="password" autocomplete="new-password" maxlength="72"></label><label>確認入力<input id="account-confirm-password" type="password" autocomplete="new-password" maxlength="72"></label><div class="formactions"><button id="account-set-password" class="primary">パスワードを変更</button></div><p class="muted">本人確認のうえ、安全な方法で伝え、本人に変更を依頼してください。メールは送信しません。</p></section>';
}
function renderLinkEditor(){
 const a=accountRows.find(x=>x.id===accountEditId),box=$('#account-link-editor');if(!a){box.innerHTML='';return}
 const old=official(a.officialId);
 const options=db().officials.filter(p=>p.active||p.id===a.officialId).sort((p,q)=>(p.kana||p.name).localeCompare(q.kana||q.name,'ja')).map(p=>({id:p.id,name:personLabel(p)+' / '+officialRoleSummary(p)+(p.jhaId?' / '+p.jhaId:'')}));
 box.innerHTML='<div class="listrow"><div class="sectionhead"><h3>紐付け・ログイン情報の編集</h3><button id="account-edit-close">閉じる</button></div><p><strong>'+esc(a.email)+'</strong> '+badge(accountStatus(a))+'</p><p class="muted">現在：'+esc(old?personLabel(old):'未紐付け')+' ／ '+esc(accountRoleNames[a.role]||'未設定')+'</p>'+selectField('account-edit-person','変更後の競技役員',options,a.officialId,'選択')+selectField('account-edit-role','ログイン時の区分',Object.entries(accountRoleNames).map(([id,name])=>({id,name})),a.role,'選択')+'<p class="notice">本人が同一であることを確認してください。紐付け・区分の変更後は利用停止となります。確認後に利用再開してください。過去の評価・アポイントは移行しません。</p><div class="row wrap"><button id="save-link-edit" class="primary">紐付け・区分を変更</button>'+(a.officialId?'<button id="unlink-account" class="danger-outline">紐付け解除</button>':'')+'</div>'+ (a.officialId?'<div class="divider"></div><h3>ログイン用メールアドレス</h3><label>新しいメールアドレス<input type="email" id="edit-account-email" value="'+esc(a.email)+'"></label><button id="change-account-email" '+(a.active?'disabled':'')+'>メールアドレス変更</button><p class="muted">メール変更前に利用停止してください。本人から新しいメールアドレスを確認し、変更後に利用再開してください。</p><div class="row wrap">'+(a.active?'<button id="edit-stop">利用停止</button><button id="edit-reset">'+(a.confirmed?'再設定メール':'招待を再送')+'</button>':'<button id="edit-resume">利用再開</button>')+'</div>':'')+accountPasswordForm(a)+'</div>';
 const base={id:a.id,previousPerson:a.officialId||null,previousRole:a.role||null,previousEmail:a.email};
 const perform=(action,extra={})=>accountTask(async()=>{const r=await accountRequest({action,...base,...extra});try{await loadAccountRows()}catch{}accountNotice(r.message)});
 $('#account-edit-close').onclick=()=>{accountEditId='';renderLinkEditor()};
 const changePassword=$('#account-set-password');
 if(changePassword)changePassword.onclick=()=>{
  const field=$('#account-new-password'),confirmField=$('#account-confirm-password');
  let password=field.value;
  if(!validAdminPassword(password))return accountNotice('パスワードは12文字以上・UTF-8で72バイト以内で入力してください。');
  if(password!==confirmField.value)return accountNotice('確認入力と一致しません。');
  if(!confirm((old?.name||a.officialId)+' / '+a.email+' のログインパスワードを変更しますか？\n対象者本人を確認してください。現在のパスワードは使用できなくなります。')){field.value='';confirmField.value='';password='';return;}
  field.value='';confirmField.value='';
  accountTask(async()=>{
   try{const r=await accountRequest({action:'set_password',...base,password});try{await loadAccountRows()}catch{}accountNotice(r.message)}
   finally{password=''}
  });
 };

 $('#save-link-edit').onclick=()=>{
  const id=$('#account-edit-person').value,role=$('#account-edit-role').value,p=official(id);
  if(!p?.active||!matchingAccountRole(p,role))return accountNotice('活動中の競技役員と対応するログイン区分を選択してください。');
  if(id===a.officialId&&role===a.role)return accountNotice('変更する項目がありません。');
  if(!confirm(a.email+'\n現在：'+(old?.name||'未紐付け')+' / '+(accountRoleNames[a.role]||'未設定')+'\n変更後：'+p.name+' / '+accountRoleNames[role]+'\n本人の同一性を確認し、変更後に利用停止しますか？'))return;
  perform('assign',{officialId:id,role});
 };
 if(a.officialId){
  $('#unlink-account').onclick=()=>{if(confirm(a.email+' と '+(old?.name||a.officialId)+' の紐付けを解除しますか？ ポータルへのアクセスを失います。'))perform('unlink')};
  $('#change-account-email').onclick=()=>{const email=$('#edit-account-email').value.trim();if(a.active||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return accountNotice('利用停止し、新しいメールアドレスを確認してください。');if(email.toLowerCase()===a.email.toLowerCase())return accountNotice('同じメールアドレスです。');if(confirm(a.email+' → '+email+'\n本人確認済みのメールアドレスに変更します。よろしいですか？'))perform('email_change',{email})};
  if(a.active){
   $('#edit-stop').onclick=()=>{if(confirm(a.email+' の利用を停止しますか？'))perform('stop')};
   $('#edit-reset').onclick=()=>{if(confirm(a.email+' にメールを送信しますか？'))perform(a.confirmed?'reset':'resend')};
  }else $('#edit-resume').onclick=()=>{if(confirm(a.email+' の本人確認が完了し、利用を再開しますか？'))perform('resume')};
 }
}
async function loadAccountHistory(){
 const r=await accountRequest({action:'history'});if(!Array.isArray(r.history))throw Error('履歴を取得できません');
 const personLabel=id=>official(id)?.name||id||'未紐付け', labels={assign:'紐付け・区分変更',unlink:'紐付け解除',email_request:'メール変更要求',email_done:'メール変更完了',password_request:'パスワード変更要求',password_done:'パスワード変更完了'};
 $('#account-history-results').innerHTML=r.history.length?r.history.map(h=>'<div class="listrow"><strong>'+esc(labels[h.action]||h.action)+'</strong><div class="muted">'+esc(new Date(h.at).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}))+' ／ '+esc(h.target)+'</div><div>'+esc(personLabel(h.before_state?.officialId))+' / '+esc(accountRoleNames[h.before_state?.role]||'—')+' → '+esc(personLabel(h.after_state?.officialId))+' / '+esc(accountRoleNames[h.after_state?.role]||'—')+'</div><small>'+esc(h.before_state?.email||'—')+' → '+esc(h.after_state?.email||'—')+'</small></div>').join(''):'<p class="muted">変更履歴はありません。</p>';
}
function bindLinkManagement(){
 $('#account-search').oninput=accountTable;$('#account-filter').onchange=accountTable;
 $('#account-history-load').onclick=()=>accountTask(loadAccountHistory);
 accountEditId='';$('#account-table-results').innerHTML='<p class="muted">アカウント一覧の取得後に表示します。</p>';renderLinkEditor();
}
