/* Shared match-entry rules. Only the confirmed match roster is used for match records. */
const RosterCore=(()=>{
 const clone=x=>JSON.parse(JSON.stringify(x)), arr=x=>Array.isArray(x)?x:[], trim=x=>String(x??'').trim(), uniq=x=>new Set(x).size===x.length;
 const safeId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
 const positions=['GK','FB','DF','MF','FW','FP'];
 const staffRoles=['監督','部長','コーチ','手当てする者','その他役員'];
 const player=p=>({id:p.id,number:p.number,name:trim(p.name),position:p.position,captain:!!p.captain,...(trim(p.kana)?{kana:trim(p.kana).slice(0,100)}:{}),...(trim(p.ageGrade)?{ageGrade:trim(p.ageGrade).slice(0,24)}:{})});
 const staff=s=>({id:s.id,name:trim(s.name),role:trim(s.role),roleDetail:trim(s.roleDetail)});
 function standard(ro){return {manager:trim(ro?.manager),players:arr(ro?.players).map(player),staff:arr(ro?.staff).map(staff),jhaTeamId:trim(ro?.jhaTeamId)}}
 function validate(ro){const r=standard(ro),p=r.players,s=r.staff;
  if(p.length>99||s.length>100||r.manager.length>100||!uniq(p.map(x=>x.id))||!uniq(p.map(x=>x.number))||!uniq(s.map(x=>x.id))||p.filter(x=>x.captain).length>1||
   p.some(x=>!safeId(x.id)||!Number.isInteger(x.number)||x.number<1||x.number>99||!x.name||x.name.length>100||!positions.includes(x.position))||
   s.some(x=>!safeId(x.id)||!x.name||x.name.length>100||!staffRoles.includes(x.role)||x.roleDetail.length>100))throw Error('選手・スタッフの氏名、背番号、区分、重複を確認してください');
  return r
 }
 function build(ro,ids,starts,staffIds,limit,dnp=[]){
  const r=validate(ro);
  if(!Array.isArray(ids)||!Array.isArray(starts)||!Array.isArray(staffIds)||ids.length<1||ids.length>limit||starts.length<1||starts.length>11||!uniq(ids)||!uniq(starts)||!uniq(staffIds)||ids.some(id=>!r.players.some(p=>p.id===id))||starts.some(id=>!ids.includes(id))||staffIds.some(id=>!r.staff.some(s=>s.id===id)))throw Error('出場選手の上限、先発1～11名、参加スタッフを確認してください');
  if(!Array.isArray(dnp)||!uniq(dnp)||dnp.some(id=>!ids.includes(id)||starts.includes(id)))throw Error("DNPは登録選手のうち先発以外を選択してください");
  const players=r.players.filter(p=>ids.includes(p.id)).map(p=>dnp.includes(p.id)?{...p,dnp:true}:p).sort((a,b)=>a.number-b.number), selectedStaff=r.staff.filter(s=>staffIds.includes(s.id)), managers=selectedStaff.filter(s=>s.role==='監督');
  if(managers.length>1)throw Error('参加する監督は1名まで選択してください');
  return {players,staff:selectedStaff,manager:managers[0]?.name||(r.staff.length?'':r.manager)}
 }
 function legacy(ro){const r=standard(ro);return {players:r.players,staff:r.staff,manager:r.manager}}
 const started=b=>!!b&&(b.status!=='wait'||arr(b.events).length>0||arr(b.shootout?.attempts).length>0);
 function fromGame(b,tid,ro){return b?.sheets?.[tid]||(started(b)||Array.isArray(b?.lineups?.[tid])?legacy(ro):null)}
 function invalidate(b,tid){if(!b||started(b)||(!b.sheets?.[tid]&&!b.lineups?.[tid]))return false;
  b.sheets={...b.sheets};delete b.sheets[tid];b.lineups={...b.lineups};delete b.lineups[tid];delete b.signatures;b.published=false;return true
 }
 return {clone,arr,positions,staffRoles,standard,validate,build,legacy,started,fromGame,invalidate}
})();
if(typeof module!=='undefined')module.exports=RosterCore;
