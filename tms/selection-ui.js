'use strict';
const MatchSelection=(()=>{
 const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function html(ro,g,limit,locked=false){
  const roster=RosterCore.standard(ro),sh=g.sheet,players=locked?sh?.players||[]:roster.players,staff=locked?sh?.staff||[]:roster.staff;
  const entered=new Set(sh?.players.map(x=>x.id)||[]),starters=new Set(g.lineup||[]),dnps=new Set(sh?.players.filter(x=>x.dnp===true).map(x=>x.id)||[]),staffIds=new Set(sh?.staff.map(x=>x.id)||[]),disable=locked?'disabled':'';
  return '<div class="match-entry-selection"><p class="entry-count" data-count role="status"></p>'+(locked?'<p class="notice">試合記録開始済みのため変更できません。当時の試合名簿を表示しています。</p>':'<p>試合名簿に載せる選手を選び、先発を最大11名選択してください。DNP（出場しない選手）も登録人数に含まれます。</p><div class="entry-actions"><button type="button" class="secondary" data-all '+(players.length>limit?'disabled':'')+'>全選手を登録</button><button type="button" class="secondary" data-clear>選択解除</button></div>')+
  '<div class="match-entry-table"><table><thead><tr><th>登録</th><th>先発</th><th>DNP</th><th>背番号</th><th>氏名</th><th>区分</th></tr></thead><tbody>'+players.map(p=>'<tr><td><input aria-label="'+e(p.number+' '+p.name+' 出場')+'" type="checkbox" name="entry" value="'+e(p.id)+'" '+(entered.has(p.id)?'checked ':'')+disable+'></td><td><input aria-label="'+e(p.number+' '+p.name+' 先発')+'" type="checkbox" name="starter" value="'+e(p.id)+'" '+(starters.has(p.id)?'checked ':'')+disable+'></td><td><input aria-label="'+e(p.number+' '+p.name+' DNP')+'" type="checkbox" name="dnp" value="'+e(p.id)+'" '+(dnps.has(p.id)?'checked ':'')+disable+'></td><td>'+e(p.number)+'</td><td>'+e(p.name)+'</td><td>'+e(p.position)+(p.captain?' / C':'')+'</td></tr>').join('')+'</tbody></table></div><h4>参加スタッフ</h4><div class="entry-staff-list">'+(staff.length?staff.map(s=>'<label><input type="checkbox" name="staff" value="'+e(s.id)+'" '+(staffIds.has(s.id)?'checked ':'')+disable+'><span><b>'+e(s.role)+'</b> '+e(s.name)+(s.roleDetail?'（'+e(s.roleDetail)+'）':'')+'</span></label>').join(''):'<p class="stat-note">登録スタッフなし'+(roster.manager?'（旧名簿の監督：'+e(roster.manager)+'）':'')+'</p>')+'</div><div class="dialog-actions"><button type="submit" class="primary" '+(locked||!players.length?'disabled':'')+'>出場選手・先発・スタッフを登録</button></div></div>'
 }
 function values(form){let xs=n=>[...form.querySelectorAll('input[name="'+n+'"]:checked')].map(x=>x.value);return {players:xs('entry'),starts:xs('starter'),staff:xs('staff'),dnp:xs('dnp')}}
 function bind(form,ro,limit,onChange,notice){
  const update=()=>{const v=values(form);form.querySelector('[data-count]').textContent='登録 '+v.players.length+' / '+limit+' 名　DNP '+v.dnp.length+' 名　先発 '+v.starts.length+' / 11 名　スタッフ '+v.staff.length+' 名';for(const row of form.querySelectorAll('tbody tr'))row.classList.toggle('selected',row.querySelector('[name=entry]').checked)};
  form.onchange=ev=>{const el=ev.target;
   if(el.name==='entry'||el.name==='starter'||el.name==='dnp'){const row=el.closest('tr'),entry=row.querySelector('[name=entry]'),start=row.querySelector('[name=starter]'),dnp=row.querySelector('[name=dnp]');if(el.name==='starter'&&el.checked){if(values(form).starts.length>11){el.checked=false;notice('先発は11名までです')}else if(!entry.checked){if(values(form).players.length>=limit){el.checked=false;notice('出場選手は'+limit+'名までです')}else entry.checked=true}}
    if(el.name==='starter'&&el.checked)dnp.checked=false;
    if(el.name==='dnp'&&el.checked){if(!entry.checked&&values(form).players.length>=limit){el.checked=false;notice('登録選手は'+limit+'名までです')}else{entry.checked=true;start.checked=false}}
    if(el.name==='entry'){if(el.checked&&values(form).players.length>limit){el.checked=false;notice('出場選手は'+limit+'名までです')}if(!el.checked){start.checked=false;dnp.checked=false}}}
   if(el.name==='staff'&&el.checked){let s=ro.staff?.find(x=>x.id===el.value);if(s?.role==='監督'&&values(form).staff.filter(id=>ro.staff.some(x=>x.id===id&&x.role==='監督')).length>1){el.checked=false;notice('参加する監督は1名までです')}}
   update();onChange()
  };
  const all=form.querySelector('[data-all]'),clear=form.querySelector('[data-clear]');
  if(all)all.onclick=()=>{for(const el of form.querySelectorAll('[name=entry]'))el.checked=true;update();onChange()};
  if(clear)clear.onclick=()=>{for(const el of form.querySelectorAll('input[type=checkbox]'))el.checked=false;update();onChange()};
  update()
 }
 return {html,values,bind}
})();
