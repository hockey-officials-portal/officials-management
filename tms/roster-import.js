'use strict';
/* JHA export adapter. Files are decoded locally; only confirmed roster fields are saved. */
const JHAImport=(()=>{
 const trim=v=>String(v??'').trim(), norm=v=>trim(v).normalize('NFKC').toLowerCase().replace(/[\s_・･:：()（）\[\]【】]/g,'');
 const aliases={
  team:['チーム名','参加チーム名','所属チーム名','チーム','所属チーム','登録チーム','団体名','team','team name','チーム名称'],
  number:['背番号','ユニフォーム番号','ユニフォームNo','選手番号','背番号No','シャツ番号','no','number','jersey','jersey number'],
  name:['選手氏名','選手名','氏名','姓名','氏名漢字','氏名（漢字）','選手氏名（漢字）','player name','name'],
  last:['姓','姓（漢字）','氏','名字','選手姓','last name','family name'],
  first:['名','名（漢字）','選手名（名）','first name','given name'],
  position:['ポジション','選手区分','position','GK','GK区分','ゴールキーパー','役割'],
  captain:['主将','キャプテン','captain','C','主将区分'],
  manager:['監督','監督氏名','監督名','team manager','manager']
 };
 function auto(headers){return Object.fromEntries(Object.entries(aliases).map(([key,list])=>[key,headers.findIndex(x=>list.some(a=>norm(x)===norm(a)))]))}
 function detectHeader(rows){let best=0,score=-1;rows.slice(0,30).forEach((r,i)=>{let a=auto(r),p=(a.number>=0?4:0)+(a.name>=0||a.last>=0&&a.first>=0?4:0)+(a.team>=0?2:0)+Object.values(a).filter(x=>x>=0).length/10;if(p>score){best=i;score=p}});return best}
 function csvRows(text,delimiter){let rows=[],row=[],value='',quoted=false;for(let i=0;i<text.length;i++){let c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){value+='"';i++}else if(c==='"')quoted=false;else value+=c}else if(c==='"'&&!value){quoted=true}else if(c===delimiter){row.push(value);value=''}else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(value);rows.push(row);row=[];value=''}else value+=c;if(rows.length>20000)throw Error('2万行を超えるファイルは分割してください')}if(quoted)throw Error('CSVの引用符が閉じられていません');if(value||row.length){row.push(value);rows.push(row)}return rows}
 function parseCSV(text){text=text.replace(/^\uFEFF/,'');let best=null;for(const sep of [',','\t',';']){let rows;try{rows=csvRows(text,sep)}catch{continue}let h=detectHeader(rows),a=auto(rows[h]||[]),score=Object.values(a).filter(x=>x>=0).length*100+Math.min(30,rows[h]?.length||0);if(!best||score>best.score)best={rows,score}}if(!best)throw Error('CSVの形式を確認してください');return best.rows}
 function decodeCSV(bytes,encoding='auto'){if(encoding==='auto'){if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes);if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes);try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{return new TextDecoder('shift_jis').decode(bytes)}}return new TextDecoder(encoding,{fatal:true}).decode(bytes)}
 function xml(text){const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.querySelector('parsererror'))throw Error('ExcelのXMLを読み取れません');return doc}
 const tags=(doc,tag)=>[...doc.getElementsByTagNameNS('*',tag)];
 function textNodes(doc){return tags(doc,'t').map(n=>n.textContent||'').join('')}
 function colIndex(ref){let n=0;for(const c of (ref.match(/^[A-Z]+/i)||[''])[0].toUpperCase())n=n*26+c.charCodeAt(0)-64;return n-1}
 async function xlsxSheets(bytes){
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);let end=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break}
  if(end<0)throw Error('Excelファイルの形式を確認してください');let pos=u32(end+16),count=u16(end+10),entries=new Map(),total=0;
  if(count>10000)throw Error('Excelファイルの項目数が多すぎます');
  for(let i=0;i<count;i++){if(u32(pos)!==0x02014b50)throw Error('Excelの構造を読み取れません');let method=u16(pos+10),size=u32(pos+20),raw=u32(pos+24),nameLen=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),offset=u32(pos+42),name=new TextDecoder().decode(bytes.slice(pos+46,pos+46+nameLen));entries.set(name,{method,size,raw,offset});pos+=46+nameLen+extra+comment}
  async function get(name){const info=entries.get(name);if(!info)return null;total+=info.raw;if(info.raw>16000000||total>32000000)throw Error('Excelファイルが大きすぎます');if(u32(info.offset)!==0x04034b50)throw Error('Excelのデータを読み取れません');let start=info.offset+30+u16(info.offset+26)+u16(info.offset+28),data=bytes.slice(start,start+info.size);if(info.method===8){if(!window.DecompressionStream)throw Error('このブラウザではExcelを読めません。CSVに変換してください');const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));const reader=stream.getReader();let pieces=[],len=0;while(true){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>info.raw||len>16000000){await reader.cancel();throw Error('Excel展開サイズが上限を超えています')}pieces.push(value)}data=new Uint8Array(await new Blob(pieces).arrayBuffer())}else if(info.method!==0)throw Error('圧縮方式が未対応です。CSVに変換してください');if(data.length!==info.raw)throw Error('Excelの展開サイズが一致しません');return new TextDecoder('utf-8',{fatal:true}).decode(data)}
  const w=await get('xl/workbook.xml'),rels=await get('xl/_rels/workbook.xml.rels');if(!w||!rels)throw Error('Excelブックを読み取れません');const shared=await get('xl/sharedStrings.xml'),ss=shared?tags(xml(shared),'si').map(textNodes):[];
  const relMap=new Map(tags(xml(rels),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  const sheets=[];for(const sheet of tags(xml(w),'sheet')){let rid=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sheet.getAttribute('r:id');let path=relMap.get(rid);if(!path)continue;path=path.startsWith('/')?path.slice(1):'xl/'+path;const str=await get(path);if(!str)continue;let rows=[],doc=xml(str),nr=0;for(const r of tags(doc,'row')){let n=Number(r.getAttribute('r')||++nr);if(n<1||n>20000)throw Error('2万行を超えるシートは分割してください');let a=[],ci=0;for(const c of tags(r,'c')){let ref=c.getAttribute('r')||'',ix=ref?colIndex(ref):ci;ci=ix+1;if(ix<0||ix>511)throw Error('512列を超えるシートはCSVに整理してください');let t=c.getAttribute('t'),v=tags(c,'v')[0]?.textContent??'';a[ix]=t==='s'?(ss[Number(v)]??''):t==='inlineStr'?textNodes(c):t==='b'?(v==='1'?'true':'false'):v}rows[n-1]=Array.from(a,v=>v??'');nr=n}if(rows.some(r=>r?.some(v=>trim(v))))sheets.push({name:sheet.getAttribute('name')||'シート',rows:Array.from(rows,r=>r||[])})}
  if(!sheets.length)throw Error('選手データのあるシートがありません');return sheets
 }
 function val(row,index){return index>=0?trim(row[index]):''}
 function posValue(raw){const n=norm(raw);if(!n||['fp','フィールド','フィールドプレイヤー','フィールドプレーヤー','一般','選手','0','false','無','いいえ','なし','-'].includes(n))return 'FP';if(['gk','ゴールキーパー','キーパー','1','true','有','はい','〇','○','丸'].includes(n))return 'GK';if(['df','fb','mf','fw'].includes(n))return n.toUpperCase();if(n==='gkc'||n==='gk/c')return 'GK';return null}
 function capValue(raw){const n=norm(raw);if(!n||['0','false','無','いいえ','なし','-','×','その他'].includes(n))return false;if(['1','true','有','はい','c','主将','キャプテン','〇','○','丸','yes'].includes(n))return true;return null}
 function teamNames(teams,key){return teams.filter(t=>[t.name,t.name+'（'+t.group+'）',t.name+' '+t.group].some(s=>norm(s)===norm(key)))}
 function build(rows,header,mapping,teamMap,teams,limit,locked){
  let errors=[],groups=new Map(),count=0;const known=new Map(teams.map(t=>[t.id,t]));
  if(mapping.number<0||mapping.name<0&&(mapping.last<0||mapping.first<0))return {errors:['背番号と氏名（または姓・名）を割り当ててください。'],groups:[]};
  const activeFields=['team','number',...(mapping.name>=0?['name']:['last','first']),'position','captain','manager'].filter(k=>mapping[k]>=0);
  const used=activeFields.map(k=>mapping[k]);if(new Set(used).size!==used.length)return {errors:['同じ列を複数の項目に割り当てないでください。'],groups:[]};
  for(let i=header+1;i<rows.length;i++){
   const row=rows[i]||[];if(!activeFields.some(k=>val(row,mapping[k])))continue;
   let tn=mapping.team>=0?val(row,mapping.team):'（チーム列なし）',tid=teamMap.get(tn),t=known.get(tid);
   if(!t){errors.push((i+1)+'行目：チーム「'+(tn||'空欄')+'」を割り当ててください。');continue}
   let rawNum=val(row,mapping.number).normalize('NFKC'),num=Number(rawNum),name=mapping.name>=0?val(row,mapping.name):[val(row,mapping.last),val(row,mapping.first)].filter(Boolean).join(' ');
   if(!/^\d{1,2}$/.test(rawNum)||!Number.isInteger(num)||num<1||num>99||!name||name.length>100||mapping.name<0&&(!val(row,mapping.last)||!val(row,mapping.first))){errors.push((i+1)+'行目：背番号（1～99）と氏名を確認してください。');continue}
   let p=posValue(val(row,mapping.position)),c=capValue(val(row,mapping.captain));if(p===null||c===null){errors.push((i+1)+'行目：ポジションまたは主将の値を確認してください。');continue}
   let g=groups.get(tid);if(!g){g={id:tid,name:t.name,manager:t.manager||'',managerFromFile:null,players:[],numbers:new Set(),oldCount:t.players.length,sourceNames:new Set()};groups.set(tid,g)}
   g.sourceNames.add(tn);if(g.numbers.has(num)){errors.push(t.name+'：背番号 '+num+' が重複しています（'+(i+1)+'行目）。');continue}
   let manager=val(row,mapping.manager);if(manager){if(manager.length>100||g.managerFromFile!==null&&manager!==g.managerFromFile){errors.push(t.name+'：監督氏名が一致しません。');continue}g.managerFromFile=manager;g.manager=manager}
   g.numbers.add(num);let prior=t.players.find(x=>x.number===num&&norm(x.name)===norm(name));g.players.push({id:prior?.id||('jha_'+num+'_'+Math.random().toString(36).slice(2,10)+'_'+Math.random().toString(36).slice(2,10)),number:num,name,position:p,captain:c});count++;
  }
  for(const g of groups.values()){
   if(g.sourceNames.size>1)errors.push(g.name+'：複数の取込元チームが同じ参加チームに割り当てられています。');
   if(g.players.length>99)errors.push(g.name+'：選手は99名までです。');
   if(g.players.filter(p=>p.captain).length>1)errors.push(g.name+'：主将が2名以上登録されています。');
   
   g.players.sort((a,b)=>a.number-b.number);
  }
  if(!count)errors.push('取り込める選手がいません。');
  if(groups.size>200)errors.push('200チーム以下に分割してください。');
  return {errors,groups:[...groups.values()],count};
 }
 return {parseCSV,decodeCSV,xlsxSheets,detectHeader,auto,build,teamNames,trim};
})();
let importState=null,importSerial=0;
const importFields=[['team','チーム名（省略可）'],['number','背番号（必須）'],['name','氏名（必須 ※姓・名でも可）'],['last','姓'],['first','名'],['position','ポジション'],['captain','主将'],['manager','監督氏名']];
function canImportRoster(){return LINKED&&!!linkedRights.importRoster}
function openRosterImport(){
 if(!canImportRoster())return toast('選手名簿を取り込めるのは管理者のみです');
 if(linkedDirty||linkedSaving)return toast('先に連携データを保存してください');
 importState=null;++importSerial;
 modal('JHA登録システムから選手名簿を取り込む','<div class="jha-import"><p class="modal-info">JHA登録システムから出力したCSVまたはExcel（.xlsx）を選択してください。選手名簿に必要な列だけを取り込みます。</p><div class="notice">大会：'+e(tour().name)+' ／ 試合出場上限：各チーム '+rosterLimit()+'名<br>取込対象チームの名簿を置き換えます。開始前の登録済み試合名簿は再登録が必要です。開始済みの試合記録は保持します。</div><div class="field-grid"><label>登録データファイル<input type="file" id="jha-file" accept=".csv,.tsv,.txt,.xlsx"></label><label>CSV文字コード<select id="jha-encoding"><option value="auto">自動判定</option><option value="utf-8">UTF-8</option><option value="shift_jis">Shift_JIS（Windows）</option></select></label></div><div class="dialog-actions">'+(linkedRights.demo?'<button type="button" class="secondary" id="jha-example">架空サンプルを読み込む</button>':'')+'<button type="button" class="secondary" id="jha-download">取込用CSVひな形</button></div><p id="jha-file-status" role="status" class="stat-note">ファイル選択後、列の割り当てを確認できます。</p><div id="jha-workspace"></div></div>');
 $('#jha-file').onchange=()=>readRosterFile();$('#jha-encoding').onchange=()=>{if($('#jha-file').files.length)readRosterFile()};$('#jha-download').onclick=()=>downloadImportTemplate();if($('#jha-example'))$('#jha-example').onclick=sampleImport;
}
function downloadImportTemplate(){const t=tour().teams[0];if(!t)return toast('参加チームを先に登録してください');download('JHA_選手名簿取込ひな形.csv',csv([['チーム名','背番号','氏名','ポジション','主将','監督氏名'],[t.name,1,'見本 選手','GK','', '見本 監督']]),'text/csv;charset=utf-8')}
function sampleImport(){++importSerial;const n=Math.min(12,rosterLimit()),rows=[['チーム名','背番号','氏名','ポジション','主将','監督氏名']];for(const t of tour().teams.filter(t=>!rosterLocked(t.id)).slice(0,2))for(let i=1;i<=n;i++)rows.push([t.name,i,'架空 '+t.name.replace('架空 ','').replace('クラブ','')+'選手'+String(i).padStart(2,'0'),i===1?'GK':'FP',i===2?'C':'','架空 監督']);setImportSheets([{name:'架空のJHA出力見本',rows}])}
async function readRosterFile(){let f=$('#jha-file')?.files[0],serial=++importSerial;if(!f)return;importState=null;$('#jha-workspace').innerHTML='';$('#jha-file-status').textContent='読込中…';try{if(f.size>10000000)throw Error('ファイルは10MB以下に分割してください');const bytes=new Uint8Array(await f.arrayBuffer());let sheets;if(/\.xlsx$/i.test(f.name))sheets=await JHAImport.xlsxSheets(bytes);else if(/\.(csv|tsv|txt)$/i.test(f.name))sheets=[{name:f.name,rows:JHAImport.parseCSV(JHAImport.decodeCSV(bytes,$('#jha-encoding').value))}];else throw Error('CSVまたは.xlsxを選択してください');if(serial!==importSerial||!$('#jha-workspace'))return;setImportSheets(sheets)}catch(err){if(serial===importSerial&&$('#jha-file-status'))$('#jha-file-status').textContent='読込できません：'+err.message}}
function setImportSheets(sheets){importState={sheets,index:0,header:0,map:{},teamMap:new Map(),result:null};selectImportSheet(0)}
function selectImportSheet(index){const st=importState;st.index=index;st.header=JHAImport.detectHeader(st.sheets[index].rows);setImportHeader(st.header)}
function setImportHeader(index){const st=importState;st.header=index;const rows=st.sheets[st.index].rows;st.map=JHAImport.auto(rows[index]||[]);st.teamMap=new Map();drawImportWorkspace()}
function drawImportWorkspace(){const st=importState,sh=st.sheets[st.index],rows=sh.rows,headers=rows[st.header]||[],choices='<option value="-1">取込しない</option>'+headers.map((x,i)=>'<option value="'+i+'">'+e((x||'（空欄）')+' / '+(i+1)+'列目')+'</option>').join('');$('#jha-file-status').textContent=sh.name+'：'+rows.length+' 行（見出し含む）';
 $('#jha-workspace').innerHTML='<h3>1. 列の割り当て</h3><div class="field-grid"><label>シート<select id="jha-sheet">'+st.sheets.map((x,i)=>'<option value="'+i+'" '+(i===st.index?'selected':'')+'>'+e(x.name)+'</option>').join('')+'</select></label><label>見出し行<select id="jha-header">'+rows.slice(0,Math.min(50,rows.length)).map((r,i)=>'<option value="'+i+'" '+(i===st.header?'selected':'')+'>'+e((i+1)+'行目：'+r.slice(0,4).join(' / ').slice(0,100))+'</option>').join('')+'</select></label></div><div class="field-grid">'+importFields.map(([key,label])=>'<label>'+e(label)+'<select data-import-field="'+key+'">'+choices+'</select></label>').join('')+'</div><p class="stat-note">氏名列がない場合は、姓・名の両方を選択してください。ポジション未指定はFP、主将未指定はなし、監督氏名未指定は既存値を維持します。</p><h3>2. 参加チームとの対応</h3><div id="jha-team-map"></div><h3>3. 取り込み内容の確認</h3><div id="jha-preview"></div><div class="dialog-actions"><button id="jha-apply" class="primary" type="button" disabled>名簿を取り込む</button></div>';
 $('#jha-sheet').onchange=ev=>selectImportSheet(+ev.target.value);$('#jha-header').onchange=ev=>setImportHeader(+ev.target.value);document.querySelectorAll('[data-import-field]').forEach(el=>{el.value=String(st.map[el.dataset.importField]);el.onchange=()=>{const key=el.dataset.importField;st.map[key]=+el.value;if(key==='team')st.teamMap=new Map();drawImportTeams()}});$('#jha-apply').onclick=applyImportedRoster;drawImportTeams();
}
function drawImportTeams(){const st=importState,rows=st.sheets[st.index].rows,sourceNames=st.map.team<0?['（チーム列なし）']:[...new Set(rows.slice(st.header+1).filter(r=>r?.some(x=>JHAImport.trim(x))).map(r=>JHAImport.trim(r[st.map.team])))];let html='';if(sourceNames.length>250){$('#jha-team-map').innerHTML='<p class="notice">取込元チームが250件を超えています。大会単位にファイルを整理してください。</p>';$('#jha-preview').innerHTML='';$('#jha-apply').disabled=true;return}
 for(const [i,n] of sourceNames.entries()){if(!st.teamMap.has(n)){let found=JHAImport.teamNames(tour().teams,n);st.teamMap.set(n,found.length===1?found[0].id:'')}html+='<label class="jha-team-map-row"><span>'+e(n||'（チーム名空欄）')+'</span><select data-import-team="'+i+'"><option value="">参加チームを選択</option>'+tour().teams.map(t=>'<option value="'+e(t.id)+'" '+(st.teamMap.get(n)===t.id?'selected':'')+'>'+e(t.name+'（'+t.group+'）')+'</option>').join('')+'</select></label>'}
 $('#jha-team-map').innerHTML=html||'<p>チームがありません。</p>';document.querySelectorAll('[data-import-team]').forEach(el=>el.onchange=()=>{st.teamMap.set(sourceNames[+el.dataset.importTeam],el.value);drawImportPreview()});drawImportPreview()
}
function drawImportPreview(){const st=importState,res=JHAImport.build(st.sheets[st.index].rows,st.header,st.map,st.teamMap,tour().teams,rosterLimit(),rosterLocked);st.result=res;$('#jha-apply').disabled=!!res.errors.length;$('#jha-preview').innerHTML=(res.errors.length?'<div class="jha-import-errors" role="alert"><strong>取込不可：'+res.errors.length+'件</strong><ul>'+res.errors.slice(0,20).map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>'+(res.errors.length>20?'<p>ほか '+(res.errors.length-20)+' 件</p>':'')+'</div>':'<p class="notice">確認済み：'+res.groups.length+'チーム、'+res.count+'名。既存名簿の置換対象はこの一覧のチームのみです。</p>')+res.groups.map(g=>'<details class="jha-preview-team"><summary>'+e(g.name)+'　'+g.oldCount+'名 → '+g.players.length+'名（大会名簿）</summary><p>監督：'+e(g.manager||'未設定')+'</p>'+table(['背番号','氏名','区分','主将'],g.players.map(p=>[p.number,e(p.name),e(p.position),p.captain?'C':'']))+'</details>').join('')
}
async function applyImportedRoster(){if(!canImportRoster()||linkedDirty||linkedSaving||!importState?.result||importState.result.errors.length)return;const res=importState.result;if(!confirm(res.groups.length+'チームの選手名簿を置き換えます。よろしいですか？'))return;const b=$('#jha-apply');b.disabled=true;linkedSaving=true;document.body.inert=true;linkedStatus('名簿を取り込み中…');try{await window.parent.TMSBridge.importRosters(res.groups.map(g=>({id:g.id,manager:g.manager,players:g.players})));closeModal();toast('名簿を取り込みました');importState=null;linkedSaving=false;document.body.inert=false;const loaded=await linkedInit();if(loaded){go('teams');toast('名簿を取り込みました')}else toast('名簿は保存済みです。最新データを再取得してください')}catch(err){if($('#jha-file-status'))$('#jha-file-status').textContent='取込失敗：'+err.message;toast('名簿を取り込めませんでした');if(b.isConnected)b.disabled=false}finally{linkedSaving=false;document.body.inert=false;linkedStatus()}}
