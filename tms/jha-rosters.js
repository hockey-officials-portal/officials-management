'use strict';
// JHA exact export adapter (Shift_JIS / UTF-8, Excel-style ="..." cells).
const JHAExport=(()=>{
 const unwrap=x=>{let s=String(x??'').trim();return /^="([\s\S]*)"$/.test(s)?s.slice(2,-1).replace(/""/g,'"'):s};
 const key=(x)=>unwrap(x).normalize('NFKC').trim();
 const id=(prefix,member,fallback)=>prefix+(member&&/^[A-Za-z0-9_-]+$/.test(member)?member:fallback);
 function parse(rows,kind){
  const header=rows.findIndex(r=>r.map(key).includes('大会番号')&&r.map(key).includes('チームID')&&r.map(key).includes('氏名'));
  if(header<0)throw Error('JHA出力の見出し（大会番号・チームID・氏名）がありません');
  const headers=rows[header].map(key),required=['大会番号','チームID','チーム名','チーム男女別','氏名','メンバーID',...(kind==='players'?['背番号','ポジション']:['スタッフ区分'])];
  if(required.some(k=>!headers.includes(k)))throw Error('JHAの'+(kind==='players'?'選手':'スタッフ')+'CSVではありません。不足項目：'+required.filter(k=>!headers.includes(k)).join('、'));
  const groups=new Map(),tournaments=new Set(),errors=[];
  rows.slice(header+1).forEach((row,i)=>{
   if(!row?.some(v=>key(v)))return;
   const v=k=>key(row[headers.indexOf(key(k))]),code=v('チームID'),name=v('申込チーム名')||v('チーム名'),gender=v('チーム男女別'),person=v('氏名'),member=v('メンバーID'),tn=v('大会番号');
   if(!code||!name||!person||!tn){errors.push((i+header+2)+'行目：大会・チーム・氏名を確認してください');return}
   tournaments.add(tn);
   if(!groups.has(code))groups.set(code,{code,name,gender,items:[]});
   const g=groups.get(code);
   if(g.name!==name||g.gender!==gender){errors.push((i+header+2)+'行目：チームIDと名称・男女区分が一致しません');return}
   if(kind==='players'){
    const n=Number(v('背番号')),pos=v('ポジション').toUpperCase()||'FP';
    if(!/^\d{1,2}$/.test(v('背番号'))||n<1||n>99||!RosterCore.positions.includes(pos)){errors.push((i+header+2)+'行目：背番号・ポジションを確認してください');return}
    g.items.push({id:id('jp_',member,'n'+n),number:n,name:person,position:pos,captain:false,kana:v('氏名カナ'),ageGrade:v('年齢（年齢基準日現在）')});
   }else{
    const role=v('スタッフ区分'),roleDetail=v('スタッフ区分（自由入力）');
    if(!RosterCore.staffRoles.includes(role)){errors.push((i+header+2)+'行目：スタッフ区分を確認してください');return}
    // Some staff have no JHA member ID; use deterministic row order within this team.
    g.items.push({id:id('js_',member,'missing_'+(g.items.length+1)),name:person,role,roleDetail})
   }
  });
  if(tournaments.size!==1)errors.push('1大会分のファイルを選択してください');
  if(!groups.size)errors.push('対象のデータがありません');
  if(errors.length)throw Error(errors.slice(0,12).join(' ／ '));
  return {tournament:[...tournaments][0],groups}
 }
 function combine(a,b){if(a&&b&&a.tournament!==b.tournament)throw Error('選手CSVとスタッフCSVの大会番号が異なります');let groups=new Map();
  for(const [kind,src] of [['players',a],['staff',b]])if(src)for(const g of src.groups.values()){
   let old=groups.get(g.code);if(old&&(old.name!==g.name||old.gender!==g.gender))throw Error('選手とスタッフでチーム名称が一致しません');
   if(!old){old={code:g.code,name:g.name,gender:g.gender};groups.set(g.code,old)}old[kind]=g.items
  }return [...groups.values()]
 }
 return {unwrap,parse,combine,key}
})();
let exactState=null;
function openJhaImport(){
 if(!canImportRoster()||linkedDirty||linkedSaving)return toast('管理者権限と未保存データを確認してください');
 exactState={players:null,staff:null,mapping:new Map(),groups:[],serial:{players:0,staff:0},loading:{},errors:{}};
 modal('JHA大会参加選手・スタッフCSV取込','<div class="jha-import"><p>JHA登録システムの大会選手一覧・大会スタッフ一覧のCSVを選択してください。両方のファイルをチームIDで照合し、選手・スタッフの名簿を作成します。</p><p class="notice">大会名簿は全員を登録します。試合ごとの出場選手上限は '+rosterLimit()+' 名。再取込時は対象の名簿だけ置換し、開始前の当該チームの試合登録を解除します。開始済みの試合記録は保持します。</p><div class="field-grid"><label>大会選手CSV<input id="jha-players" type="file" accept=".csv,.tsv"></label><label>大会スタッフCSV<input id="jha-staff" type="file" accept=".csv,.tsv"></label></div><p id="jha-exact-status" role="status">どちらか一方のみの取込も可能です。</p>'+(linkedRights.demo?'<button id="jha-exact-example" class="secondary" type="button">架空のJHA形式サンプルを読み込む</button>':'')+' <button type="button" class="secondary" onclick="openRosterImport()">汎用選手ファイル取込</button><div id="jha-exact-work"></div></div>');
 for(const kind of ['players','staff'])$('#jha-'+kind).onchange=()=>readExact(kind);
 if($('#jha-exact-example'))$('#jha-exact-example').onclick=sampleExact;
}
async function readExact(kind){
 const st=exactState,serial=++st.serial[kind],f=$('#jha-'+kind).files[0],active=()=>st===exactState&&serial===st.serial[kind]&&!!$('#jha-exact-work');
 st[kind]=null;delete st.errors[kind];st.loading[kind]=!!f;drawExact();
 if(!f)return;
 try{if(f.size>10000000)throw Error('10MB以下に分割してください');const rows=JHAImport.parseCSV(JHAImport.decodeCSV(new Uint8Array(await f.arrayBuffer())));if(!active())return;st[kind]=JHAExport.parse(rows,kind);st.mapping=new Map()}
 catch(err){if(!active())return;st.errors[kind]=err.message}
 finally{if(active()){st.loading[kind]=false;drawExact()}}
}
function sampleExact(){if(!tour().teams.length)return;for(const kind of ['players','staff']){++exactState.serial[kind];exactState.loading[kind]=false;delete exactState.errors[kind];$('#jha-'+kind).value=''}const base=['大会番号','チームID','チーム名','チーム男女別','氏名','メンバーID'],p=[base.concat(['背番号','ポジション'])],s=[base.concat(['スタッフ区分','スタッフ区分（自由入力）'])],q=v=>'="'+v+'"';tour().teams.slice(0,2).forEach((t,j)=>{for(let i=1;i<=(j?12:Math.min(30,Math.max(22,rosterLimit()+2)));i++)p.push(['DEMO','DEMO'+j,t.name,t.group,'架空 選手'+(j+1)+'-'+i,'P'+j+'_'+i,i,i===1?'GK':i%3===0?'FB':'FW'].map(q));['監督','コーチ','手当てする者','その他役員'].forEach((role,i)=>s.push(['DEMO','DEMO'+j,t.name,t.group,'架空 '+role+(j+1),'S'+j+'_'+i,role,''].map(q)))});exactState.players=JHAExport.parse(p,'players');exactState.staff=JHAExport.parse(s,'staff');exactState.mapping=new Map();drawExact()}
function drawExact(){const st=exactState,work=$('#jha-exact-work'),status=$('#jha-exact-status');if(Object.values(st.loading).some(Boolean)){work.innerHTML='';status.textContent='CSVを読み込み中…';return}if(Object.keys(st.errors).length){work.innerHTML='';status.textContent='読込エラー：'+Object.values(st.errors).join('／');return}try{st.groups=JHAExport.combine(st.players,st.staff);if(!st.groups.length){work.innerHTML='';status.textContent='どちらか一方のみの取込も可能です。';return}const teams=tour().teams;
 for(const g of st.groups){if(st.mapping.has(g.code))continue;let candidates=teams.filter(t=>t.jhaTeamId===g.code);if(!candidates.length)candidates=teams.filter(t=>JHAExport.key(t.name)===JHAExport.key(g.name)&&(!g.gender||g.gender===t.group));if(candidates.length!==1)candidates=teams.filter(t=>JHAExport.key(t.name)===JHAExport.key(g.name));st.mapping.set(g.code,candidates.length===1?candidates[0].id:'')}
 $('#jha-exact-status').textContent='読込済み：選手 '+(st.players?[...st.players.groups.values()].reduce((n,g)=>n+g.items.length,0):'未選択')+' ／ スタッフ '+(st.staff?[...st.staff.groups.values()].reduce((n,g)=>n+g.items.length,0):'未選択');
 work.innerHTML='<h3>大会参加チームとの対応</h3>'+st.groups.map((g,i)=>'<label class="jha-team-map-row"><span>'+e(g.name)+'（'+e(g.gender)+'）<small>　選手 '+(g.players?.length??'維持')+' ／ スタッフ '+(g.staff?.length??'維持')+'</small></span><select data-exact-team="'+i+'"><option value="">選択してください</option>'+teams.map(t=>'<option value="'+e(t.id)+'" '+(st.mapping.get(g.code)===t.id?'selected':'')+'>'+e(t.name+'（'+t.group+'）')+'</option>').join('')+'</select></label>').join('')+'<div id="jha-exact-preview"></div><div class="dialog-actions"><button id="jha-exact-save" type="button" class="primary">確認した名簿を取り込む</button></div>';
 work.querySelectorAll('[data-exact-team]').forEach(el=>el.onchange=()=>{st.mapping.set(st.groups[+el.dataset.exactTeam].code,el.value);previewExact()});$('#jha-exact-save').onclick=()=>saveExact();previewExact()
 }catch(err){work.innerHTML='';$('#jha-exact-status').textContent=err.message}}
function previewExact(){let items=[],errors=[],ids=new Set();for(const g of exactState.groups){const tid=exactState.mapping.get(g.code);if(!tid||ids.has(tid)){errors.push(g.name+'：取込先の対応を確認してください');continue}ids.add(tid);const t=team(tid);try{let players=g.players??t.players,staff=g.staff??t.staff??[];if(g.players)players=players.map(p=>{let old=t.players.find(x=>x.id===p.id||x.number===p.number&&x.name===p.name);return old?{...p,id:old.id,captain:old.captain}:p});let r=RosterCore.validate({players,staff,manager:staff.find(s=>s.role==='監督')?.name||(g.staff?'':t.manager),jhaTeamId:g.code});items.push({id:tid,...r})}catch(err){errors.push(g.name+'：'+err.message)}}exactState.items=items;$('#jha-exact-save').disabled=!!errors.length||!items.length;$('#jha-exact-preview').innerHTML=(errors.length?'<div class="jha-import-errors">'+errors.map(e).join('<br>')+'</div>':'<p class="notice">'+items.length+'チームの名簿を取り込めます。</p>')+items.map(t=>'<details><summary>'+e(team(t.id).name)+'　選手 '+t.players.length+' 名／スタッフ '+t.staff.length+' 名</summary>'+table(['背番号','氏名','区分'],t.players.map(p=>[p.number,e(p.name),e(p.position)]))+table(['役割','氏名'],t.staff.map(s=>[e(s.role),e(s.name)]))+'</details>').join('')}
async function saveExact(){if(!exactState?.items?.length||$('#jha-exact-save').disabled)return;if(!confirm('確認済みの名簿を保存します。開始前に登録済みの当該チームの試合名簿は再登録が必要になります。よろしいですか？'))return;await commitAdminRosters(exactState.items,'JHA')}
async function commitAdminRosters(items,source='manual',reopen=''){if(!canImportRoster()||linkedDirty||linkedSaving)return toast('未保存の試合記録を先に保存してください');linkedSaving=true;document.body.inert=true;linkedStatus('名簿を保存中…');try{await window.parent.TMSBridge.importRosters(items,source);closeModal();linkedSaving=false;document.body.inert=false;let ok=await linkedInit();if(ok){go('teams');if(reopen)openRoster(reopen)}toast('大会名簿を保存しました')}catch(err){toast('名簿を保存できません：'+err.message);if($('#jha-exact-status'))$('#jha-exact-status').textContent=err.message}finally{linkedSaving=false;document.body.inert=false;linkedStatus()}}
function linkedRosterHTML(t){const admin=canImportRoster()&&!publicMode,buttons=(kind,id)=>admin?'<button class="secondary small-btn" onclick="editLinkedPerson(\''+t.id+'\',\''+kind+'\',\''+id+'\')">編集</button>':'';
 return '<p class="modal-info">大会登録選手 '+t.players.length+' 名 ／ スタッフ '+(t.staff||[]).length+' 名　試合出場上限 '+rosterLimit()+' 名</p><p class="notice">'+(admin?'管理者は選手・スタッフの追加・訂正・削除ができます。開始済み試合の記録は保持し、開始前の登録済み試合は該当チームの再登録が必要です。':'大会名簿の閲覧のみ可能です。')+'</p><h3>大会参加選手</h3>'+table(['背番号','氏名','区分','主将',...(admin?['操作']:[])],t.players.map(p=>[p.number,e(p.name),e(p.position),p.captain?'C':'',...(admin?[buttons('players',p.id)]:[])]))+(admin?'<div class="dialog-actions"><button onclick="editLinkedPerson(\''+t.id+'\',\'players\',\'\')">＋ 選手追加</button></div>':'')+'<h3>大会参加スタッフ</h3>'+table(['役割','氏名','自由入力',...(admin?['操作']:[])],(t.staff||[]).map(s=>[e(s.role),e(s.name),e(s.roleDetail),...(admin?[buttons('staff',s.id)]:[])]))+(admin?'<div class="dialog-actions"><button onclick="editLinkedPerson(\''+t.id+'\',\'staff\',\'\')">＋ スタッフ追加</button></div>':'')
}
function editLinkedPerson(tid,kind,id){if(!canImportRoster()||linkedDirty||linkedSaving)return toast('管理者権限または未保存データを確認してください');const t=team(tid),p=(t[kind]||[]).find(x=>x.id===id);const fields=field('氏名',inp('name',p?.name||'','text','required maxlength="100"'),true)+(kind==='players'?field('背番号',inp('number',p?.number||1,'number','required min="1" max="99"'))+field('ポジション',select('position',RosterCore.positions.map(x=>({id:x,name:x})),p?.position||'FP'))+field('主将',select('captain',[{id:'false',name:'いいえ'},{id:'true',name:'はい'}],String(!!p?.captain)))+field('ふりがな',inp('kana',p?.kana||'','text','maxlength="100"'))+field('年齢・学年',inp('ageGrade',p?.ageGrade||'','text','maxlength="24"')):field('スタッフ区分',select('role',RosterCore.staffRoles.map(x=>({id:x,name:x})),p?.role||'その他役員'))+field('自由入力',inp('roleDetail',p?.roleDetail||'','text','maxlength="100"')));
 modalForm((p?'編集':'追加')+'：'+(kind==='players'?'選手':'スタッフ'),t.name,fields,"saveLinkedPerson(event,this,'"+tid+"','"+kind+"','"+id+"')",p?'<button type="button" class="danger" onclick="deleteLinkedPerson(\''+tid+'\',\''+kind+'\',\''+id+'\')">削除</button>':'')
}
async function saveLinkedPerson(ev,form,tid,kind,id){ev.preventDefault();if(!canImportRoster())return;let r=RosterCore.standard(team(tid)),v=fd(form);const p=kind==='players'?{id:id||uid(),name:v.name,number:+v.number,position:v.position,captain:v.captain==='true',kana:v.kana,ageGrade:v.ageGrade}:{id:id||uid(),name:v.name,role:v.role,roleDetail:v.roleDetail};if(p.captain)r.players.forEach(x=>x.captain=false);if(id)r[kind]=r[kind].map(x=>x.id===id?p:x);else r[kind].push(p);if(kind==='staff')r.manager=r.staff.find(x=>x.role==='監督')?.name||'';try{r=RosterCore.validate(r);if(confirm('大会名簿を更新します。開始前の該当チームの試合名簿は再登録が必要です。よろしいですか？'))await commitAdminRosters([{id:tid,...r}],'manual',tid)}catch(err){toast(err.message)}}
async function deleteLinkedPerson(tid,kind,id){if(!canImportRoster()||!confirm('大会名簿から削除します。開始済み試合の記録は保持されます。よろしいですか？'))return;let r=RosterCore.standard(team(tid));r[kind]=r[kind].filter(x=>x.id!==id);if(kind==='staff')r.manager=r.staff.find(x=>x.role==='監督')?.name||'';await commitAdminRosters([{id:tid,...r}],'manual',tid)}
