/* Operation manuals: separate from tournament-specific documents. */
const manualAudienceLabels={all:'すべての役割',admin:'管理者',chief:'審判部長',director:'競技部長',um:'UM',umpire:'アンパイア',TD:'TD',TO:'TO',JG:'JG'};
let manualEpoch=0,manualEditing=null;
function manualClear(){manualEpoch++;manualEditing=null;const el=$('#manuals-panel');if(el)el.replaceChildren()}
function manualMount(){const el=$('#mypage');if(!el)return;const panel=document.createElement('div');panel.id='manuals-panel';panel.className='panel';
 if(mode==='admin')el.prepend(panel);else el.append(panel);manualRender()}
const manualObject=(path,authenticated=false)=>'/storage/v1/object/'+(authenticated?'authenticated/':'')+'operation-manuals/'+path.split('/').map(encodeURIComponent).join('/');
async function manualRemoveObject(path){if(path)await docsRequest('/storage/v1/object/operation-manuals','DELETE',JSON.stringify({prefixes:[path]}))}
function manualError(e){const s=String(e?.message||e);
 if(s.includes('MANUAL_CONFLICT'))return '別の端末で更新されました。最新情報を取得してください。';
 if(s.includes('MANUAL_FORBIDDEN'))return '管理者のみ登録・編集できます。';
 if(s.includes('MANUAL_FILE_MISSING'))return '添付ファイルを確認してください。';
 if(s.includes('MANUAL_INVALID'))return '資料名・対象役割・ファイルまたはURLを確認してください。';
 if(s.includes('PGRST202')||s.includes('hockey_manual_'))return 'Ver.3.70のSupabase更新SQLを実行してください。';
 return s;
}
function manualForm(r){
 const selected=r?.audiences||[],id=r?.id||'';
 return '<div class="manual-admin-form"><h3>'+ (id?'資料の編集':'資料の新規登録')+'</h3><label>資料名<input id="manual-title" maxlength="200" value="'+esc(r?.title||'')+'" placeholder="例：UM用 操作説明資料"></label>'+
 '<fieldset class="master-fieldset"><legend>閲覧対象の役割（複数選択可）</legend><div class="relation-grid">'+Object.entries(manualAudienceLabels).map(([k,v])=>'<label class="relation-item"><input type="checkbox" data-manual-role value="'+k+'" '+(selected.includes(k)?'checked':'')+'> '+esc(v)+'</label>').join('')+'</div></fieldset>'+
 '<label>ファイル（20MB以下）<input id="manual-file" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx"></label>'+
 (r?.object_path?'<p class="muted">登録済み：'+esc(r.file_name||'資料')+' ／ 新しいファイルを選択すると差し替えます。</p><label class="flag"><input id="manual-file-remove" type="checkbox">既存の添付を外す（URLを登録する場合）</label>':'')+
 '<label>外部資料URL（HTTPS・任意）<input id="manual-url" type="url" maxlength="2000" value="'+esc(r?.external_url||'')+'" placeholder="https://…"></label><label>補足説明（任意）<textarea id="manual-note" rows="3" maxlength="2000">'+esc(r?.note||'')+'</textarea></label>'+
 '<div class="formactions"><button type="button" id="manual-save" class="primary">'+(id?'更新':'登録')+'</button>'+(id?'<button id="manual-cancel" type="button">編集を取り消す</button>':'')+'</div></div>';
}
async function manualRender(){
 const el=$('#manuals-panel');if(!el||!cloudReady)return;
 const token=++manualEpoch,role=mode,person=actor;
 const active=()=>token===manualEpoch&&mode===role&&actor===person&&view==='mypage'&&el.isConnected&&cloudReady;
 el.innerHTML='<h2>操作説明資料</h2><p class="muted">取得中…</p>';
 try{
  const data=await rpc('hockey_manual_list',{requested_role:role});if(!active())return;
  const rows=Array.isArray(data?.items)?data.items:[],edit=role==='admin'&&data.canEdit===true;
  const record=edit?rows.find(r=>r.id===manualEditing):null;
  el.innerHTML='<div class="sectionhead"><h2>操作説明資料</h2><button type="button" id="manual-reload">最新情報を取得</button></div>'+
   '<p class="muted">'+(edit?'管理者はすべての資料を登録・差し替え・編集・削除できます。閲覧対象を選択してください。':'現在の役割で利用できる操作説明資料です。')+'</p>'+
   (edit?manualForm(record):'')+
   '<div class="manual-list">'+rows.map((r,i)=>'<div class="listrow"><h3>'+esc(r.title)+'</h3><small class="muted">'+esc((r.audiences||[]).map(k=>manualAudienceLabels[k]||k).join('・'))+' ／ 更新 '+esc(String(r.updated_at||'').slice(0,10))+'</small>'+
   (r.note?'<p class="manual-note">'+esc(r.note)+'</p>':'')+'<div class="row wrap">'+(r.object_path?'<button type="button" data-manual-download="'+i+'">資料をダウンロード'+(r.file_name?'（'+esc(r.file_name.split('.').pop().toUpperCase())+'）':'')+'</button>' + (/\.pdf$/i.test(r.file_name||'')?' <button type="button" data-manual-preview="'+i+'">PDFを閲覧</button>':''):'')+
   (r.external_url&&/^https:\/\//i.test(r.external_url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.external_url)+'">外部資料を開く</a>':'')+
   (edit?'<button type="button" data-manual-edit="'+i+'">編集</button><button type="button" data-manual-delete="'+i+'">削除</button>':'')+'</div></div>').join('')+
   (rows.length?'':'<p class="muted">現在掲載されている操作説明資料はありません。</p>')+'</div>';
  const changed=()=>[...el.querySelectorAll('input[type=text],input:not([type]),input[type=url],textarea,input[type=checkbox],input[type=file]')].some(x=>x.type==='checkbox'?x.checked!==x.defaultChecked:x.type==='file'?x.files?.length:x.value!==x.defaultValue);
  $('#manual-reload').onclick=()=>{if(edit&&changed()&&!confirm('未保存の変更を破棄しますか？'))return;manualRender()};
  const run=async(fn)=>{if(!active()||opsBusy||cloudSwitching||cloudRefreshing)return;opsBusy=true;el.inert=true;
   try{await fn();if(active()){manualEditing=null;await manualRender()}}
   catch(e){if(active())toast(manualError(e))}
   finally{opsBusy=false;if(el.isConnected)el.inert=false}};
  $$('[data-manual-download]').forEach(b=>b.onclick=async()=>{if(!active())return;const r=rows[Number(b.dataset.manualDownload)];b.disabled=true;
   try{const res=await docsRequest(manualObject(r.object_path,true)),blob=await res.blob();if(!active())return;const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=r.file_name||'manual';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
   catch(e){if(active())toast(manualError(e))}
   finally{if(b.isConnected)b.disabled=false}});
  $$('[data-manual-preview]').forEach(b=>b.onclick=async()=>{if(!active())return;const r=rows[Number(b.dataset.manualPreview)],w=window.open('about:blank','_blank');if(!w)return toast('ポップアップを許可するか、ダウンロードしてください。');
   w.opener=null;b.disabled=true;
   try{const res=await docsRequest(manualObject(r.object_path,true)),bytes=await res.arrayBuffer();if(!active()||w.closed){w.close();return}const u=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));w.location.href=u;setTimeout(()=>URL.revokeObjectURL(u),300000)}
   catch(e){w.close();if(active())toast(manualError(e))}
   finally{if(b.isConnected)b.disabled=false}});
  if(!edit)return;
  const roles=()=>[...el.querySelectorAll('[data-manual-role]:checked')].map(x=>x.value);
  // "All" is exclusive, other role checkboxes can be combined.
  el.querySelectorAll('[data-manual-role]').forEach(x=>x.onchange=()=>{if(!x.checked)return;if(x.value==='all')el.querySelectorAll('[data-manual-role]').forEach(y=>{if(y.value!=='all')y.checked=false});else el.querySelector('[data-manual-role][value="all"]').checked=false});
  if($('#manual-cancel'))$('#manual-cancel').onclick=()=>{if(changed()&&!confirm('編集内容を破棄しますか？'))return;manualEditing=null;manualRender()};
  $$('[data-manual-edit]').forEach(b=>b.onclick=()=>{if(changed()&&!confirm('未保存の変更を破棄しますか？'))return;manualEditing=rows[Number(b.dataset.manualEdit)].id;manualRender().then(()=>$('#manual-title')?.focus())});
  $('#manual-save').onclick=()=>run(async()=>{
   const title=$('#manual-title').value.trim(),note=$('#manual-note').value.trim(),url=$('#manual-url').value.trim(),audiences=roles(),file=$('#manual-file').files[0],remove=$('#manual-file-remove')?.checked;
   if(!title||!audiences.length||(!file&&(!record?.object_path||remove)&&!url)||url&&!/^https:\/\/[^\s]+$/i.test(url))throw Error('資料名・役割・ファイルまたはHTTPS URLを入力してください。');
   if(file&&(file.size>20971520||! /\.(pdf|pptx?|docx?|xlsx?)$/i.test(file.name)||file.name.length>255))throw Error('20MB以下のPDF・PowerPoint・Word・Excelファイルを選択してください。');
   const id=record?.id||crypto.randomUUID(),path=file?id+'/'+crypto.randomUUID()+'.'+file.name.split('.').pop().toLowerCase():remove?null:record?.object_path||null,
    fileName=file?file.name:remove?null:record?.file_name||null;
   if(file)await docsRequest(manualObject(path),'POST',file,file.type||'application/octet-stream');
   // Do not delete the newly uploaded object on an ambiguous save failure: a commit may have succeeded.
   const result=await rpc('hockey_manual_write',{requested_role:role,operation:'save',manual_id:id,expected_version:record?.version||0,payload:{title,note,audiences,external_url:url||null,object_path:path,file_name:fileName}});
   if(result?.ok!==true)throw Error('登録結果を確認できません。最新情報を取得してください。');
   try{await manualRemoveObject(result.oldPath)}catch(e){toast('更新しました。旧ファイルの削除は管理者が確認してください。');return}
   toast('資料を登録・更新しました');
  });
  $$('[data-manual-delete]').forEach(b=>b.onclick=()=>{const r=rows[Number(b.dataset.manualDelete)];if(!confirm('「'+r.title+'」を削除しますか？'))return;run(async()=>{
   const result=await rpc('hockey_manual_write',{requested_role:role,operation:'delete',manual_id:r.id,expected_version:r.version,payload:{}});
   if(result?.ok!==true)throw Error('削除結果を確認できません。最新情報を取得してください。');
   try{await manualRemoveObject(result.oldPath)}catch(e){toast('掲載を削除しました。ファイルの削除は管理者が確認してください。');return}
   toast('資料を削除しました');
  })});
 }catch(e){if(active()){el.innerHTML='<h2>操作説明資料</h2><p class="notice">'+esc(manualError(e))+'</p><button id="manual-retry" type="button">再取得</button>';$('#manual-retry').onclick=manualRender}}
}
