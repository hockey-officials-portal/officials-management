/* Officials management demo: all records are local, no authentication or server. */
const appointmentRoles=['to','tjg','sjg','sjg2','ump1','ump2','ru','su','su2','vu'];
const mgRoles=[...appointmentRoles,'um'];
const rolesText={to:'TO',tjg:'T-JG',sjg:'S-JG1',sjg2:'S-JG2',ump1:'UMP1',ump2:'UMP2',ru:'RU',su:'SU1',su2:'SU2',vu:'VU',um:'担当UM（評価）'};
const slotType=k=>k==='to'?'TO':['tjg','sjg','sjg2'].includes(k)?'JG':k==='um'?'UM':'UMP';
const rank={D:1,C:2,B:3,A:4};
const techGrades=['T1','T2','T3','T4'];
const uniformParts=[['shirt','シャツ'],['bottom','パンツ／スコート'],['socks','ソックス'],['gk','GKシャツ']];
const emptyUniform=()=>Object.fromEntries(uniformParts.map(([k])=>[k,'']));
const uniformSides=['A','B'];
function normalizeGameUniforms(g){return Object.fromEntries(uniformSides.map(side=>{
 const tid=g['team'+side],old=g.uniformSelection?.[side],same=old?.teamId===tid&&!!old;
 const source=same&&['1','2','custom'].includes(old.source)?old.source:'';
 return [side,{teamId:tid,source,colors:same?Object.fromEntries(uniformParts.map(([k])=>[k,String(old.colors?.[k]??'')])):emptyUniform(),
 partSets:Object.fromEntries(uniformParts.map(([k])=>[k,source==='1'||source==='2'?source:same&&['1','2'].includes(old.partSets?.[k])?old.partSets[k]:'']))}];
}))}

const stageList=['予選','1回戦','2回戦','準々決勝','準決勝','3位決定戦','決勝','順位決定戦','その他'];
const memberGroups=[['participants','参加アンパイア','UMP'],['ums','担当UM','UM'],['tos','参加TO','TO'],['jgs','参加JG','JG']];
const memberKey=type=>memberGroups.find(x=>x[2]===type)?.[0];
const prefectures='北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');
// JHA prefectural association blocks: https://hockey.or.jp/pref
const blockPrefectures={
 '北海道':'北海道',
 '東北':'青森県 岩手県 宮城県 秋田県 山形県 福島県',
 '関東':'茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 山梨県',
 '北信越':'新潟県 富山県 石川県 福井県 長野県',
 '東海':'岐阜県 静岡県 愛知県 三重県',
 '関西':'滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県',
 '中国':'鳥取県 島根県 岡山県 広島県 山口県',
 '四国':'徳島県 香川県 愛媛県 高知県',
 '九州':'福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'
};
const blocks=Object.keys(blockPrefectures);
const prefectureBlock=Object.fromEntries(Object.entries(blockPrefectures).flatMap(([block,prefs])=>prefs.split(' ').map(pref=>[pref,block])));
const blockForPrefecture=pref=>Object.hasOwn(prefectureBlock,pref)?prefectureBlock[pref]:'';
function officialBlock(p){
 const derived=blockForPrefecture(p?.prefecture);
 if(derived)return derived;
 const old=p?.block==='近畿'?'関西':p?.block;
 return blocks.includes(old)?old:'';
}
const toOptions=a=>a.map(id=>({id,name:id}));
const officialRoles=['UMP','UM','TO','JG','TD'];
const roleLabel=type=>type==='UMP'?'アンパイア（UMP）':type;
function officialTypes(p){if(!p)return [];return Array.isArray(p.types)?officialRoles.filter(type=>p.types.includes(type)):officialRoles.includes(p.type)?[p.type]:[]}
const hasRole=(p,type)=>officialTypes(p).includes(type);
function roleGrade(p,type){if(!hasRole(p,type))return '';return String(p.grades?.[type]??(p.type===type?p.grade:'')??'')}
const gradeValues=type=>({UMP:['A','B','C','D'],UM:['UM','A','B'],TO:techGrades,JG:techGrades,TD:['T1','T2','T3']}[type]||[]);
const gradeText=(type,grade)=>!grade?'資格未登録':/^[A-D]$/.test(grade)?grade+'級':grade;
const gradeOptions=type=>gradeValues(type).map(id=>({id,name:gradeText(type,id)}));
function officialRoleSummary(p){return officialTypes(p).map(type=>type+' '+gradeText(type,roleGrade(p,type))).join(' ／ ')||'区分未登録'}
function roleFields(record){
 const types=record.id?officialTypes(record):['UMP'];
 return '<fieldset class="master-fieldset"><legend>競技役員区分・資格（複数選択可）</legend><div class="subgrid">'+officialRoles.map(type=>'<div class="official-role-item"><label class="relation-item"><input type="checkbox" id="mt-role-'+type+'" '+(types.includes(type)?'checked':'')+'> '+roleLabel(type)+'</label>'+selectField('mt-grade-'+type,'資格',gradeOptions(type),roleGrade(record,type),'選択')+'</div>').join('')+'</div></fieldset>';
}
function tournamentPMs(record){return [...new Set(tournamentCourtPMs(record).map(x=>x.pmId))]}
function tournamentCourtPMs(t){return Array.isArray(t?.courtPMs)?t.courtPMs.filter(x=>x&&typeof x.date==='string'&&typeof x.venue==='string'&&typeof x.pmId==='string'&&x.pmId):[]}
function courtPMId(t,date,venue){return tournamentCourtPMs(t).find(x=>x.date===date&&x.venue===venue)?.pmId||''}
function gamePM(g){return courtPMId(tour(g.tid),g.date,g.venue||'')}
function gamePMName(g){const id=gamePM(g);return id?apptName(id):'未設定'}
function tournamentMasterPeople(){return [...db().officials,...(scopedMaster()?(db().officialCandidates||[]).filter(p=>!db().officials.some(x=>x.id===p.id)):[])];}
function tournamentMasterPerson(id){return tournamentMasterPeople().find(p=>p.id===id)}
function tournamentStaffCandidates(record,type){const saved=[record?.tdId];return tournamentMasterPeople().filter(p=>(p.active&&hasRole(p,type))||saved.includes(p.id))}
const normalizeVenues=value=>[...new Set(String(value||'').split(/\r?\n/).map(v=>v.trim()).filter(Boolean))];
// Keep the general tournament category separate from the game-specific event kind.
function legacyKinds(t){
 const v=String(t?.category||'');
 if(/混合/.test(v))return ['混合'];
 if(/男女|男子.*女子|女子.*男子/.test(v))return ['男子','女子'];
 if(v.includes('男子'))return ['男子'];
 if(v.includes('女子'))return ['女子'];
 return [];
}
const tournamentCategories=['HJLさくら','HJLサムライD1','HJLサムライD2','全日本','国スポ','社会人','大学生','高校生'];
const teamGenders=['男子','女子','少年男子','少年女子','成年男子','成年女子'];
const legacyTeamCategory=t=>Array.isArray(t?.categories)&&t.categories.includes('全日本・HJL');
const teamGender=t=>teamGenders.includes(t?.gender)?t.gender:'';
const teamLabel=t=>t?.name?t.name+'（'+(teamGender(t)||(t.gender?'旧区分：'+t.gender:'区分未設定'))+'）':'未定';
const teamDisplayOptions=teams=>teams.map(t=>({...t,name:teamLabel(t)}));
const teamCategories=t=>Array.isArray(t?.categories)?tournamentCategories.filter(c=>t.categories.includes(c)):[];
// Match the tournament category AND the exact event kind (team division).
const validGameKind=(tournament,kind)=>teamGenders.includes(kind)&&eventKinds(tournament).includes(kind);
const isTeamEligible=(t,tournament,kind)=>validGameKind(tournament,kind)&&tournamentCategories.includes(tournament?.category)&&teamCategories(t).includes(tournament.category)&&teamGender(t)===kind;
function gameTeamOptions(tournament,kind,existing){
 const options=teamDisplayOptions(teamDirectory().filter(t=>isTeamEligible(t,tournament,kind)));
 const saved=team(existing);
 if(saved&&!options.some(t=>t.id===existing))options.push({...saved,name:teamLabel(saved)+'（登録済み・対象外）'});
 return options;
}
function bindGameTeamFields(record,locked){
 const t=tour(currentTid),kindField=$('#mt-game-category'),priorKind=record.id?gameKind(record,t):'';
 const refresh=()=>{
  const kind=kindField.value,valid=validGameKind(t,kind),same=!!record.id&&kind===priorKind;
  if(!locked)for(const side of uniformSides){
   const field=$('#mt-team'+side),prior=field.value,options=gameTeamOptions(t,kind,same?record['team'+side]:'');
   const keep=options.some(x=>x.id===prior)?prior:'';
   field.innerHTML=opt(options,keep,valid?'選択':'種別を先に選択');
   field.disabled=!valid;
  }
  const count=gameTeamOptions(t,kind,'').length;
  const oldMismatch=record.id&&[record.teamA,record.teamB].some(id=>!isTeamEligible(team(id),t,kind));
  $('#mt-team-kind-status').textContent=!kind?(eventKinds(t).some(k=>teamGenders.includes(k))?'先に種別を選択してください。':'大会マスターで種別（男子・女子・少年男子・少年女子・成年男子・成年女子）を登録してください。'):!valid?'大会マスターの種別に、チーム区分と同じ名称を設定してください。':count?'該当チーム：'+count+'件':'該当するチームがありません。チームマスターのカテゴリ・区分を確認してください。';
  $('#mt-team-legacy-status').textContent=oldMismatch&&same?'既存の対象外チームは、種別と登録済みチームを変更しない場合に限り維持できます。':oldMismatch&&locked?'公開済み・評価作成済みの試合の種別を変更するには、登録済みの両チームが変更後の種別に該当する必要があります。':'';
 };
 kindField.onchange=refresh;refresh();
}
function teamCategoryFields(record){
 return (legacyTeamCategory(record)?'<p class="notice">旧カテゴリ「全日本・HJL」が登録されています。該当する新カテゴリを選び直してください。</p>':'')+'<fieldset class="master-fieldset"><legend>大会カテゴリ（複数選択可）</legend><div class="relation-grid">'+tournamentCategories.map(c=>'<label class="relation-item"><input type="checkbox" data-team-category value="'+esc(c)+'" '+(teamCategories(record).includes(c)?'checked':'')+'> '+esc(c)+'</label>').join('')+'</div></fieldset>';
}
function eventKinds(t){return Array.isArray(t?.categories)?normalizeVenues(t.categories.join('\n')):legacyKinds(t)}
const legacyTournamentKinds=t=>eventKinds(t).filter(k=>!teamGenders.includes(k));
function tournamentKindFields(record){
 const selected=eventKinds(record),legacy=legacyTournamentKinds(record);
 return '<fieldset class="master-fieldset"><legend>種別（任意・複数選択可）</legend><div class="relation-grid">'+teamGenders.map(k=>'<label class="relation-item"><input type="checkbox" data-tournament-kind value="'+esc(k)+'" '+(selected.includes(k)?'checked':'')+'> '+esc(k)+'</label>').join('')+'</div>'+(legacy.length?'<p class="muted">旧種別（既存データ保持・新規試合では選択不可）：'+esc(legacy.join('、'))+'</p>':'')+'</fieldset>';
}
function selectedTournamentKinds(old){
 const selected=new Set($$('[data-tournament-kind]:checked').map(el=>el.value));
 return [...teamGenders.filter(k=>selected.has(k)),...legacyTournamentKinds(old)];
}
function gameKind(g,t=tour(g.tid)){const kinds=eventKinds(t);return typeof g.category==='string'?g.category.trim():(kinds.length===1?kinds[0]:'')}
function migrateMasterData(m){
 if(!Array.isArray(m.tournamentGoals))m.tournamentGoals=[];
 if(!Array.isArray(m.umSharedNotes))m.umSharedNotes=[];
 for(const t of m.tournaments){if(!Array.isArray(t.venues))t.venues=normalizeVenues(t.venue);else t.venues=normalizeVenues(t.venues.join('\n'))}
 for(const t of m.teams){t.uniforms=[0,1].map(i=>({...emptyUniform(),...(t.uniforms?.[i]||{})}))}
 for(const p of m.officials){p.relatedTeams=[...new Set((Array.isArray(p.relatedTeams)?p.relatedTeams:(p.affiliation?[p.affiliation]:[])).filter(Boolean))]}
 for(const g of m.games){g.uniformSelection=normalizeGameUniforms(g);g.slots={...Object.fromEntries(mgRoles.map(k=>[k,''])),...g.slots};if(typeof g.venue!=='string')g.venue='';const venues=m.tournaments.find(t=>t.id===g.tid)?.venues||[];if(!g.venue&&venues.length===1)g.venue=venues[0]}
 for(const p of m.officials)for(const key of ['jhaId','kana','prefecture','block'])if(typeof p[key]!=='string')p[key]='';
 for(const t of m.tournaments){
  for(const [key,label,type] of memberGroups){
   if(!Array.isArray(t[key]))t[key]=m.officials.filter(p=>hasRole(p,type)&&p.active).map(p=>p.id);
   const assigned=m.games.filter(g=>g.tid===t.id).flatMap(g=>mgRoles.filter(k=>slotType(k)===type).map(k=>g.slots[k])).filter(Boolean);
   t[key]=[...new Set([...t[key],...assigned])];
  }
  t.categories=[...new Set([...eventKinds(t),...m.games.filter(g=>g.tid===t.id).map(g=>String(g.category||'').trim()).filter(Boolean)])];
  for(const k of ['pmId','tdId'])if(typeof t[k]!=='string')t[k]='';
 }
 return m;
}
const blankSlots=()=>Object.fromEntries(mgRoles.map(k=>[k,'']));
const seedManagement=()=>{
 const officials=Array.from({length:8},(_,i)=>({id:'u'+(i+1),name:'アンパイア '+String.fromCharCode(65+i),type:'UMP',grade:['A','A','B','B','A','B','C','B'][i],affiliation:i===4?'tm1':'',unavailable:i===7?'2026-12-20':'',active:true}));
 officials.push({id:'um1',name:'UM 甲',type:'UM',grade:'A',affiliation:'',unavailable:'',active:true},{id:'um2',name:'UM 乙',type:'UM',grade:'A',affiliation:'',unavailable:'',active:true});
 officials.push({id:'to1',name:'TO 甲',type:'TO',grade:'T2',relatedTeams:[],unavailable:'',active:true},{id:'jg1',name:'JG 甲',type:'JG',grade:'T3',relatedTeams:[],unavailable:'',active:true},{id:'jg2',name:'JG 乙',type:'JG',grade:'T4',relatedTeams:[],unavailable:'',active:true});
 const teams=Array.from({length:6},(_,i)=>({id:'tm'+(i+1),name:'チーム '+String.fromCharCode(65+i),gender:'男子',categories:['全日本','社会人']}));
 const tournaments=[{id:'t1',name:'2026 全国大会（架空）',year:'2026',category:'社会人',categories:['男子'],start:'2026-12-19',end:'2026-12-21',minGrade:'B',venues:['第1会場（架空）','第2会場（架空）']},{id:'t0',name:'2026 秋季大会（架空）',year:'2026',category:'社会人',categories:['男子'],start:'2026-10-17',end:'2026-10-18',minGrade:'B',venues:['秋季大会会場（架空）']}];
 const make=(id,tid,num,date,time,a,b,p1,p2,status,stage='予選')=>({id,tid,number:num,date,time,duration:90,teamA:a,teamB:b,stage,venue:tid==='t1'?'第1会場（架空）':'秋季大会会場（架空）',slots:{...blankSlots(),ump1:p1,ump2:p2,um:'um1'},status,revision:status==='published'?1:0,updated:new Date().toISOString()});
 const games=[make('g1','t1','01','2026-12-19','09:00','tm1','tm2','u1','u2','published'),make('g2','t1','02','2026-12-19','11:00','tm3','tm4','u3','u4','published'),make('g3','t1','03','2026-12-19','14:00','tm1','tm3','u1','u2','published'),make('g4','t1','04','2026-12-20','09:00','tm2','tm4','u3','u5','published'),make('g5','t1','05','2026-12-20','11:00','tm1','tm4','u1','u2','draft'),make('g6','t1','06','2026-12-20','13:00','tm5','tm6','','','draft'),make('g7','t1','07','2026-12-21','10:00','tm1','tm5','','','draft','決勝'),make('g0','t0','01','2026-10-17','10:00','tm1','tm3','u1','u4','published')];
 const ratings=Object.fromEntries(criteria.map(([k])=>[k,'80']));
 return {officials,teams,tournaments,games,tournamentGoals:[],umSharedNotes:[],tournamentReports:[{id:'tr0',tid:'t0',official:'u1',um:'um1',ratings,overall:'80',good:'安定した判定と相手アンパイアとの協力。',improve:'次回は介入のタイミングを意識する。',summary:'架空の既公開評価です。',status:'published',updated:new Date().toISOString()}],promotions:[],acks:{},notifications:[],logs:[]};
};
const emptyManagement=()=>({officialCandidates:[],teamCandidates:[],officials:[],teams:[],tournaments:[],games:[],tournamentGoals:[],umSharedNotes:[],tournamentReports:[],promotions:[],acks:{},notifications:[],logs:[]});
if(!state.management)state.management=emptyManagement();
migrateMasterData(state.management);
const db=()=>state.management, official=id=>db().officials.find(x=>x.id===id), team=id=>db().teams.find(x=>x.id===id)||(db().teamCandidates||[]).find(x=>x.id===id), tour=id=>db().tournaments.find(x=>x.id===id), game=id=>db().games.find(x=>x.id===id);
function teamDirectory(){const full=db().teams;return [...full,...(db().teamCandidates||[]).filter(t=>!full.some(x=>x.id===t.id))]}
function gameTeamIds(tid){return [...new Set(db().games.filter(g=>g.tid===tid).flatMap(g=>[g.teamA,g.teamB]).filter(Boolean))]}
function explicitTeamIds(t){return Array.isArray(t?.teamIds)?[...new Set(t.teamIds.filter(id=>typeof id==='string'&&id))]:[]}
function tournamentTeamIds(tid){return [...new Set([...explicitTeamIds(tour(tid)),...gameTeamIds(tid)])]}
function umTeamRows(tid=currentTid){if(!tour(tid))return [];const ids=new Set(tournamentTeamIds(tid));return db().teams.filter(t=>ids.has(t.id))}
function scopedMaster(){return mode==='um'||mode==='official'&&isTdTournament(tour(currentTid))}
function canEditUmTeam(tid,id){return scopedMaster()&&umTeamRows(tid).some(t=>t.id===id)}
function rosterTeamEligible(t,tournament){return !!tournament&&isTeamEligible(t,tournament,teamGender(t))}
function tournamentTeamRosterHtml(record,selected=explicitTeamIds(record),category=record.category,kinds=eventKinds(record)){
 const used=new Set(gameTeamIds(record.id)),prior=new Set(explicitTeamIds(record)),wanted=new Set(selected);
 const draft={category,categories:kinds};
 const rows=teamDirectory().filter(t=>used.has(t.id)||prior.has(t.id)||rosterTeamEligible(t,draft));
 return rows.length?rows.map(t=>'<label class="relation-item"><input type="checkbox" data-tournament-team value="'+esc(t.id)+'" '+(used.has(t.id)||wanted.has(t.id)?'checked':'')+' '+(used.has(t.id)?'disabled':'')+'> '+esc(teamLabel(t))+(used.has(t.id)?'（試合登録済み）':'')+'</label>').join(''):'<span class="muted">カテゴリ・種別に該当するチームはありません。先にチームを登録してください。</span>';
}
function bindTournamentTeamRoster(record){
 const selected=()=>$$('[data-tournament-team]:checked').map(el=>el.value);
 const refresh=()=>{$('#mt-team-roster').innerHTML=tournamentTeamRosterHtml(record,selected(),fieldValue('mt-cat'),selectedTournamentKinds(record))};
 $('#mt-cat').onchange=refresh;$$('[data-tournament-kind]').forEach(el=>el.onchange=refresh);
 refresh();
}
function syncLinkedVenues(){/* Cloud match metadata is a saved snapshot; current venue shown from game master separately. */}
syncLinkedVenues();
const oname=id=>official(id)?.name||'未定', tname=id=>teamLabel(team(id)), teamPrintName=id=>team(id)?.name||'未定', tourname=id=>tour(id)?.name||'不明';
let workDateTid='',selectedWorkDate='',selectedWorkVenue=null;
let analysisYear='',analysisCategory='';
let mode='guest', actor='', currentTid=db().tournaments[0]?.id, selectedGame='', scope='tournament', masterTab='tournaments', editMasterId='', draftSlots=blankSlots(), draftUniforms=null, reportPerson='u1', promotionPerson='u1', analyticsPerson='u1';
const opt=(arr,sel,empty='')=>(empty?'<option value="">'+esc(empty)+'</option>':'')+arr.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===sel?'selected':'')+'>'+esc(x.name)+'</option>').join('');
const tournamentCandidates=(tid,type)=>db().officials.filter(p=>p.active&&hasRole(p,type)&&(tour(tid)?.[memberKey(type)]||[]).includes(p.id));
const slotCandidates=(g,k)=>[...tournamentCandidates(g.tid,slotType(k)),...db().officials.filter(p=>p.id===g.slots[k]&&hasRole(p,slotType(k))&&!tournamentCandidates(g.tid,slotType(k)).some(x=>x.id===p.id))];
const personLabel=p=>p?.name||'';
const apptName=id=>personLabel(official(id))||'未定';
const allUmp=()=>db().officials.filter(x=>hasRole(x,'UMP')), activeUmp=()=>allUmp().filter(x=>x.active);
const badge=(text,kind='')=>'<span class="inline-status '+kind+'">'+esc(text)+'</span>';
const stat=(title,value)=>'<div class="stat"><small>'+esc(title)+'</small><strong>'+esc(value)+'</strong></div>';
const stateLabel=s=>({draft:'仮登録',published:'公開済み',submitted:'承認待ち',returned:'差戻し',approved:'承認済み'}[s]||s);
const gameTitle=g=>'Game '+g.number+'　'+tname(g.teamA)+' vs '+tname(g.teamB);
function mgSave(){persist(false)}
function mgNotice(s){if(/保存しました|登録しました|公開しました|提出しました|承認しました|差戻ししました/.test(s)&&window.cloudPending?.())toast('送信待ちです。画面上部で保存完了を確認してください');else toast(s)}
let directorAccess=false;
const roleViews={guest:[],admin:['dashboard','master','official-master','account-admin','um-checklist','technical-evaluation','tournament-report','training-library','appointments','match-picker','live','review','history','tournament-review','analytics','promotion','approval','mypage'],um:['dashboard','master','um-checklist','tournament-report','training-library','appointments','match-picker','live','review','history','tournament-review','analytics'],official:['master','technical-page','technical-evaluation','tournament-report','training-library','appointments'],chief:['dashboard','approval','analytics','promotion','tournament-report','training-library'],umpire:['tournament-goals','mypage','training-library']};
for(const r of ['admin','um','official','umpire'])roleViews[r].push('tournament-documents');
for(const r of ['admin','chief','um','umpire'])roleViews[r].push('um360');
for(const r of ['um','chief','official'])roleViews[r].push('mypage');

window.visibleMatch=m=>!!m?.appointmentId&&(mode==='admin'||mode==='um'&&game(m.appointmentId)?.slots.um===actor);
const feedbackLocked=m=>['submitted','approved','published'].includes(m?.approval);
const isAssignedForFeedback=g=>!!g&&(mode==='admin'||mode==='um'&&g.slots?.um===actor);
const canEditFeedback=g=>isAssignedForFeedback(g)&&g.status==='published'&&!!g.slots?.um&&!!g.slots?.ump1&&!!g.slots?.ump2&&!feedbackLocked(getLinked(g));
// TO/JG use the technical official mode, but do not need the TD management menus.
function officialManagementMenuAllowed(v){
 if(mode!=='official'||!['technical-evaluation','tournament-report'].includes(v))return true;
 const p=official(actor);
 return directorAccess||!!p?.active&&hasRole(p,'TD');
}
window.allowView=v=>roleViews[mode].includes(v)&&officialManagementMenuAllowed(v)&&(mode!=='official'||!['appointments','master'].includes(v)||isTdTournament(tour(currentTid)))&&(mode!=='um'||db().tournaments.length>0||v==='dashboard'||v==='training-library'||v==='tournament-report'||v==='um360'||v==='mypage'||directorAccess&&['technical-evaluation','tournament-report'].includes(v))&&(!['live','review'].includes(v)||window.visibleMatch(match())&&game(match()?.appointmentId)?.tid===currentTid&&canEditFeedback(game(match()?.appointmentId)));
window.selectMatchTournament=m=>{const g=game(m?.appointmentId);if(g){currentTid=g.tid;setWorkDate(g.tid,g.date,g.venue||'');$('#current-tournament').value=g.tid}};
function setRole(){mgNotice('権限はログインアカウントにより決まります')}
function refreshPortal(){$('#demo-role').value=mode;$('#demo-person-wrap').hidden=true;$('#demo-person').innerHTML=opt(db().officials.filter(x=>x.active&&hasRole(x,mode==='umpire'?'UMP':'UM')),actor);if(!tour(currentTid))currentTid=db().tournaments[0]?.id;$('#current-tournament').innerHTML=opt(db().tournaments,currentTid,db().tournaments.length?'':'対象大会なし');$('#current-tournament').disabled=!db().tournaments.length;$$('[data-view]').forEach(x=>x.hidden=!roleViews[mode].includes(x.dataset.view)||!officialManagementMenuAllowed(x.dataset.view)||(mode==='official'&&['appointments','master'].includes(x.dataset.view)&&!isTdTournament(tour(currentTid)))||(mode==='um'&&!db().tournaments.length&&!['dashboard','training-library','tournament-report','um360','mypage'].includes(x.dataset.view)&&!(directorAccess&&['technical-evaluation','tournament-report'].includes(x.dataset.view))))}
$('#demo-role').onchange=e=>setRole(e.target.value);
$('#demo-person').onchange=()=>{};
$('#current-tournament').onchange=e=>{currentTid=e.target.value;opsSelected={};setWorkDate(currentTid,'');resetAppointmentDraft();editMasterId='';if(mode==='official'){refreshPortal();show(window.allowView(view)?view:'technical-page');return}show(['live','review'].includes(view)&&roleViews[mode].includes('match-picker')?'match-picker':roleViews[mode].includes(view)?view:'dashboard')};
function gamesFor(tid=currentTid){return db().games.filter(g=>g.tid===tid).sort((a,b)=>(a.date+a.time+a.number).localeCompare(b.date+b.time+b.number))}
function workDateOptions(tid=currentTid){
 return [...new Set([...gamesFor(tid).map(g=>g.date),...tournamentCourtPMs(tour(tid)).map(a=>a.date)].filter(Boolean))].sort();
}
function workVenueOptions(tid=currentTid,date=workDate()){
 if(!date)return [];
 return [...new Set([...gamesFor(tid).filter(g=>g.date===date).map(g=>g.venue||''),...tournamentCourtPMs(tour(tid)).filter(a=>a.date===date).map(a=>a.venue)])].sort((a,b)=>!a?1:!b?-1:a.localeCompare(b,'ja'));
}
function setWorkDate(tid,date,venue=null){
 workDateTid=tid||'';selectedWorkDate=date||'';selectedWorkVenue=venue;
}
function workDate(){
 if(workDateTid!==currentTid)setWorkDate(currentTid,'');
 if(selectedWorkDate&&!workDateOptions().includes(selectedWorkDate))setWorkDate(currentTid,'');
 return selectedWorkDate;
}
function workVenue(){
 const date=workDate();
 if(!date||!workVenueOptions(currentTid,date).includes(selectedWorkVenue))selectedWorkVenue=null;
 return selectedWorkVenue;
}
function workGames(){
 const date=workDate(),venue=workVenue();
 return date&&venue!==null?gamesFor().filter(g=>g.date===date&&(g.venue||'')===venue):[];
}
function venueSelectValue(venues,venue){return venue===null?'':'v'+venues.indexOf(venue)}
function dateSelectionPanel(id){
 const dates=workDateOptions(),date=workDate(),venues=workVenueOptions(currentTid,date),venue=workVenue();
 return '<div class="panel"><h2>日付・会場を選択</h2><p class="muted">'+esc(tourname(currentTid))+'</p><div class="subgrid">'+selectField(id,'試合日',dates.map(d=>({id:d,name:apptDateLabel(d)})),date,dates.length?'日付を選択':'試合日がありません')+
 '<label>会場<select id="'+id+'-venue" '+(!date||!venues.length?'disabled':'')+'>'+opt(venues.map((v,i)=>({id:'v'+i,name:v||'会場未設定'})),venueSelectValue(venues,venue),date?'会場を選択':'先に日付を選択')+'</select></label></div>'+
 (date&&venue!==null?'<p class="muted">'+esc(apptDateLabel(date)+' ／ '+(venue||'会場未設定'))+'</p>':'<p class="muted">'+(dates.length?'日付を選び、次に会場を選ぶと、該当するデータを表示します。':'試合マスターで試合を登録してください。')+'</p>')+'</div>';
}
function resetAppointmentDraft(){
 selectedGame='';draftSlots=blankSlots();draftUniforms=null;
}
function unsavedAppointmentDate(t,date,venue){
 const g=game(selectedGame);
 if(g&&g.date===date&&(g.venue||'')===venue&&g.tid===t?.id){
  if(mgRoles.some(k=>(draftSlots[k]||'')!==(g.slots[k]||'')))return true;
  if(draftUniforms&&JSON.stringify(draftUniforms)!==JSON.stringify(normalizeGameUniforms(g)))return true;
 }
 if(!date||venue===null)return false;
 const groups=courtPMGroups(t,gamesFor(t?.id).filter(g=>g.date===date&&(g.venue||'')===venue),date,venue);
 return groups.some((x,i)=>{const el=$('#court-pm-'+i);return !!el&&(el.value||'')!==courtPMId(t,x.date,x.venue)});
}
function bindWorkDate(id,renderer,checkDraft=false){
 const dateEl=$('#'+id),venueEl=$('#'+id+'-venue');if(!dateEl||!venueEl)return;
 const canSwitch=()=>!checkDraft||!unsavedAppointmentDate(tour(currentTid),workDate(),workVenue())||confirm('未保存のアポイント・PM配置があります。日付・会場を変更すると入力内容が失われます。よろしいですか？');
 dateEl.onchange=()=>{
  if(!canSwitch()){dateEl.value=workDate();return}
  setWorkDate(currentTid,dateEl.value);resetAppointmentDraft();renderer();
 };
 venueEl.onchange=()=>{
  const venues=workVenueOptions();
  if(!canSwitch()){venueEl.value=venueSelectValue(venues,workVenue());return}
  const v=venueEl.value,m=/^v([0-9]+)$/.exec(v),venue=m&&Number(m[1])<venues.length?venues[Number(m[1])]:null;
  setWorkDate(currentTid,workDate(),venue);resetAppointmentDraft();renderer();
 };
}
function analyticsTournaments(s=scope,tid=currentTid,year=analysisYear,category=analysisCategory){
 return db().tournaments.filter(t=>s==='all'||s==='year'&&String(t.year??'')===String(tour(tid)?.year??'')||s==='tournament'&&t.id===tid||s==='filter'&&(!year||String(t.year??'')===year)&&(!category||String(t.category??'')===category));
}
function scopedGames(s=scope,tid=currentTid){const ids=new Set(analyticsTournaments(s,tid).map(t=>t.id));return db().games.filter(g=>g.status==='published'&&ids.has(g.tid))}

// Pairing and team assignments are on-field umpiring only. RU/SU/VU are separate roles.
const onFieldIds=g=>[g.slots?.ump1,g.slots?.ump2].filter(Boolean);
const onField=(g,id)=>!!id&&onFieldIds(g).includes(id);
const isPair=(g,a,b)=>!!a&&!!b&&a!==b&&onField(g,a)&&onField(g,b);
function countPair(a,b,list,exclude=''){return list.filter(g=>g.id!==exclude&&isPair(g,a,b)).length}
function countTeam(id,tid,list,exclude=''){return list.filter(g=>g.id!==exclude&&onField(g,id)&&(g.teamA===tid||g.teamB===tid)).length}
const startOf=g=>new Date(g.date+'T'+g.time+':00').getTime();
function adjacentAssignments(g,id){
 const day=gamesFor(g.tid).filter(x=>x.date===g.date),times=[...new Set(day.map(x=>x.time))].sort(),i=times.indexOf(g.time);
 const adjacent=new Set([times[i-1],times[i+1]].filter(Boolean));
 return day.filter(x=>x.id!==g.id&&adjacent.has(x.time)&&mgRoles.some(k=>x.slots[k]===id));
}
function optionalUmpireIssues(slots,strict=false){
 const suCount=Number(!!slots?.su)+Number(!!slots?.su2),vu=!!slots?.vu,errors=[],warnings=[];
 if(suCount&&vu)errors.push('SUとVUは同一試合に配置できません');
 if(suCount===1)(strict?errors:warnings).push('SUを配置する場合は2名必要です');
 return {errors,warnings};
}
function checks(g,slots,strict=false){const errors=[],warnings=[],t=tour(g.tid),others=db().games.filter(x=>x.id!==g.id&&['published','draft'].includes(x.status)), used=new Set();
 if(!opsCache.get(g.tid)?.canManageAvailability)warnings.push('参加可否データ未取得（最新回答を確認してください）');
 const optional=optionalUmpireIssues(slots,strict);errors.push(...optional.errors);warnings.push(...optional.warnings);
 if(strict){for(const k of ['ump1','ump2','um'])if(!slots[k])errors.push(rolesText[k]+' は必須です')}
 for(const k of mgRoles){const id=slots[k];if(!id)continue;const p=official(id);if(used.has(id))errors.push(oname(id)+' の役割が重複しています');used.add(id);
 if(!p||!p.active){errors.push(oname(id)+' は非アクティブです');continue}
 if(!hasRole(p,slotType(k)))errors.push(oname(id)+' の役割区分が一致しません');
 if(!(t?.[memberKey(slotType(k))]||[]).includes(id)&&g.slots[k]!==id)errors.push(oname(id)+' は大会の参加役員に登録されていません');
 if((p.unavailable||'').split(/[,、\s]+/).includes(g.date))errors.push(oname(id)+' は活動不可日です');
 
 if(k.startsWith('ump')&&(rank[roleGrade(p,'UMP')]||0)<(rank[t?.minGrade]||0))errors.push(oname(id)+' の資格が大会要件を満たしません');
 if(k!=='um'&&p.relatedTeams?.some(tid=>[g.teamA,g.teamB].includes(tid)))warnings.push(oname(id)+'：関係チームを担当');
 for(const x of others.filter(x=>Object.values(x.slots).includes(id))){const gap=Math.max(startOf(x)-(startOf(g)+g.duration*60000),startOf(g)-(startOf(x)+x.duration*60000))/60000;if(gap<0)errors.push(oname(id)+'：Game '+x.number+' と時間重複');}
 for(const x of adjacentAssignments(g,id)){const previousRoles=mgRoles.filter(r=>x.slots[r]===id).map(r=>rolesText[r]).join('・');warnings.push(oname(id)+'：連続担当（Game '+x.number+' '+previousRoles+' ↔ Game '+g.number+' '+rolesText[k]+'）')}
 if(k.startsWith('ump')){for(const tid of [g.teamA,g.teamB]){const c=countTeam(id,tid,scopedGames('tournament',g.tid),g.id);if(c>=2)warnings.push(oname(id)+'：'+tname(tid)+' を今回で'+(c+1)+'試合担当')}}
 }
 if(slots.ump1&&slots.ump2&&countPair(slots.ump1,slots.ump2,scopedGames('tournament',g.tid),g.id)>=2)warnings.push('同じペアで今回3回以上のアポイント');
 return {errors:[...new Set(errors)],warnings:[...new Set(warnings)]}}
function getLinked(g){return state.matches.find(m=>m.appointmentId===g.id)}
function newFeedback(g, target='live'){if(!g||!isAssignedForFeedback(g)){mgNotice('担当UMの試合のみ入力できます');return}if(g.status!=='published'){mgNotice('アポイントを公開してから評価を入力してください');return}if(!canEditFeedback(g)){mgNotice(feedbackLocked(getLinked(g))?'提出済みです。修正は差戻し後に行えます':'担当UMと両アンパイアを設定してください');return}
 let m=getLinked(g);if(!m){m=fresh();m.appointmentId=g.id;m.officialIds=[g.slots.ump1,g.slots.ump2];m.approval='draft';m.meta={tournament:tourname(g.tid),number:g.number,date:g.date,venue:g.venue||'',teamA:tname(g.teamA),teamB:tname(g.teamB),um:oname(g.slots.um),umpA:oname(g.slots.ump1),umpB:oname(g.slots.ump2)};state.matches.push(m);mgSave('試合評価作成',gameTitle(g))}
 openMatch(m.id,target)}
function feedbackStatus(g,m){
 if(g.status!=='published')return ['アポイント未公開','warn'];
 if(!g.slots?.um||!g.slots?.ump1||!g.slots?.ump2)return ['役員未設定','warn'];
 if(!m)return ['未入力',''];
 if(m.approval==='submitted')return ['提出済み・承認待ち','warn'];
 if(m.approval==='approved')return ['承認済み','ok'];
 if(m.approval==='published')return ['評価公開済み','ok'];
 if(m.approval==='returned')return ['差戻し・再入力可','warn'];
 return ['入力中',''];
}
function sharedNotesFor(tid,id=null,filterGames=null){
 if(mode!=='um')return [];
 const allowed=filterGames?new Set(filterGames.map(g=>g.id)):null;
 const rows=new Map((db().umSharedNotes||[]).map(r=>[r.game,r]));
 for(const m of state.matches){if(!m.appointmentId)continue;const g=game(m.appointmentId);if(g?.slots?.um===actor)rows.set(g.id,{game:g.id,notes:(m.officialIds||[]).map((pid,i)=>({official:pid,text:m.people[i]?.umSharedNote||''}))});}
 return [...rows.values()].flatMap(r=>{
  const g=game(r.game);if(!g||g.tid!==tid||(allowed&&!allowed.has(g.id)))return [];
  return (r.notes||[]).filter(n=>(!id||n.official===id)&&String(n.text||'').trim()).map(n=>({game:g,official:n.official,text:n.text}));
 }).sort((a,b)=>(a.game.date+a.game.time+a.game.number).localeCompare(b.game.date+b.game.time+b.game.number));
}
function sharedNotesPanel(tid,id=null,filterGames=null){
 if(mode!=='um')return '';
 const notes=sharedNotesFor(tid,id,filterGames);
 return '<div class="panel"><h2>UM共有内部メモ</h2><p class="muted">担当UMが記録したメモを同じ大会のUMで共有します。アンパイアには公開しません。最新データを取得すると他のUMの入力を確認できます。</p>'+notes.map(n=>'<div class="listrow"><strong>'+esc(gameTitle(n.game))+' / '+esc(oname(n.official))+'</strong><small>'+esc(n.game.date+' '+n.game.time+' / 担当UM：'+oname(n.game.slots.um))+'</small><p class="goal-text">'+esc(n.text)+'</p></div>').join('')+(notes.length?'':'<p class="muted">共有メモはまだありません。</p>')+'</div>';
}
function renderMatchPicker(){
 const date=workDate(),venue=workVenue(),picker=dateSelectionPanel('match-picker-date');
 if(!date||venue===null){$('#match-picker').innerHTML=picker;bindWorkDate('match-picker-date',renderMatchPicker);return}
 const list=workGames().filter(isAssignedForFeedback);
 const open=list.filter(canEditFeedback);
 $('#match-picker').innerHTML=picker+'<div class="panel"><div class="sectionhead"><h2>'+ (mode==='um'?'担当試合一覧':'試合一覧')+'</h2>'+badge('入力可能 '+open.length+'件')+'</div><h3>'+esc(tourname(currentTid))+'</h3><p class="muted">対象大会：画面上部で切替できます。公開済みのアポイントから入力・再開してください。</p>'+
 (list.length?list.map(g=>{const m=getLinked(g),[status,tone]=feedbackStatus(g,m),allowed=canEditFeedback(g);return '<article class="feedback-match"><div class="sectionhead"><strong>'+esc('Game '+g.number)+'</strong>'+badge(status,tone)+'</div><h3>'+esc(tname(g.teamA)+' vs '+tname(g.teamB))+'</h3><p class="muted">'+esc([g.date,g.time,g.venue||'会場未設定'].filter(Boolean).join(' / '))+'</p><dl class="feedback-people"><div><dt>UMP1</dt><dd>'+esc(apptName(g.slots?.ump1))+'</dd></div><div><dt>UMP2</dt><dd>'+esc(apptName(g.slots?.ump2))+'</dd></div><div><dt>担当UM</dt><dd>'+esc(apptName(g.slots?.um))+'</dd></div></dl>'+(mode==='um'&&m&&g.slots.um===actor&&m.people.some(p=>p.selfAssessment)?'<details><summary>アンパイア本人の自己評価（UMのみ）</summary>'+m.people.map((p,i)=>'<div class="review-q"><strong>'+esc(m.meta[i?'umpB':'umpA'])+'</strong><p class="goal-text">'+esc(p.selfAssessment||'未入力')+'</p></div>').join('')+'</details>':'')+(allowed?'<div class="row wrap"><button class="primary" data-input-game="'+esc(g.id)+'">'+(m?'入力を再開':'入力開始')+'</button>'+(m?'<button data-review-game="'+esc(g.id)+'">試合後評価</button>':'')+'</div>':'<p class="muted">'+(feedbackLocked(m)?'評価の修正には差戻しが必要です。':'アポイント公開・必要な役員設定後に入力できます。')+'</p>')+'</article>'}).join(''):'<div class="notice">'+(mode==='um'?'選択した日付・会場にあなたが担当する試合はありません。担当UMのアポイントを確認してください。':'選択した日付・会場に試合が登録されていません。')+'</div>')+'</div>';
 if(mode==='um')$('#match-picker').innerHTML+=sharedNotesPanel(currentTid,null,workGames());
 bindWorkDate('match-picker-date',renderMatchPicker);
 $$('[data-input-game]').forEach(b=>b.onclick=()=>newFeedback(game(b.dataset.inputGame)));
 $$('[data-review-game]').forEach(b=>b.onclick=()=>newFeedback(game(b.dataset.reviewGame),'review'));
}
function mgDashboard(){if(mode==='um'&&!db().tournaments.length){$('#dashboard').innerHTML='<div class="panel"><h2>担当大会はありません</h2><p>大会マスターで担当UMとして登録された大会のみ表示されます。担当大会がある場合は管理者に登録を依頼してください。</p></div>';return}const list=gamesFor(), published=list.filter(g=>g.status==='published'), done=published.filter(g=>getLinked(g)?.status==='complete'), sub=state.matches.filter(m=>m.approval==='submitted').length+db().tournamentReports.filter(r=>r.status==='submitted').length;
 $('#dashboard').innerHTML='<div class="panel"><h2>'+esc(tourname(currentTid))+'</h2><div class="stats">'+stat('試合',list.length)+stat('アポ公開済',published.length)+stat('ゲーム評価提出',done.length)+stat('承認待ち',sub)+'</div><div class="dashboard-links">'+roleViews[mode].filter(x=>!['dashboard','live'].includes(x)).map(v=>'<button data-jump="'+v+'">'+esc($('[data-view="'+v+'"]').textContent)+' →</button>').join('')+'</div></div><div class="panel"><h2>今大会の試合・アポイント</h2>'+list.map(g=>'<div class="listrow"><h3>'+esc(gameTitle(g))+' '+badge(stateLabel(g.status),g.status==='published'?'ok':'warn')+'</h3><small>'+esc(g.date+' '+g.time+' / '+oname(g.slots.ump1)+'・'+oname(g.slots.ump2))+'</small><div class="row">'+(roleViews[mode].includes('appointments')?'<button data-appt="'+g.id+'">アポイント</button>':'')+(g.status==='published'&&['admin','um'].includes(mode)&&(mode!=='um'||g.slots.um===actor)?'<button data-feedback="'+g.id+'">ゲーム評価</button>':'')+'</div></div>').join('')+'</div>';bindCommon()}
function bindCommon(){$$('[data-jump]').forEach(el=>el.onclick=()=>show(el.dataset.jump));$$('[data-appt]').forEach(el=>el.onclick=()=>{const g=game(el.dataset.appt);if(!g)return;currentTid=g.tid;$('#current-tournament').value=g.tid;setWorkDate(g.tid,g.date,g.venue||'');selectedGame=g.id;draftSlots={...g.slots};draftUniforms=normalizeGameUniforms(g);show('appointments')});$$('[data-feedback]').forEach(el=>el.onclick=()=>newFeedback(game(el.dataset.feedback)))}
function inputField(id,label,value='',type='text'){return '<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+esc(value)+'"></label>'}
function selectField(id,label,options,value,empty=''){return '<label>'+label+'<select id="'+id+'">'+opt(options,value,empty)+'</select></label>'}
const fieldValue=id=>$('#'+id).value.trim();
// Keep IDs as strings (including leading zeroes); match full-width numerals and surrounding whitespace.
const normalizeJhaId=value=>String(value??'').replace(/^[\x09-\x0d \u3000]+|[\x09-\x0d \u3000]+$/g,'').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0));
function duplicateJhaOfficial(value,excludeId=''){
 const key=normalizeJhaId(value);
 return key?db().officials.find(p=>p.id!==excludeId&&normalizeJhaId(p.jhaId)===key):undefined;
}
function showJhaWarning(message=''){
 const field=$('#mt-jhaId'),warning=$('#mt-jha-warning');
 if(!field||!warning)return;
 warning.textContent=message;warning.hidden=!message;
 field.setAttribute('aria-invalid',message?'true':'false');
}
function checkJhaField(){
 const field=$('#mt-jhaId'),duplicate=duplicateJhaOfficial(field.value,editMasterId);
 showJhaWarning(duplicate?'JHA-IDが重複しています。登録済み：'+duplicate.name+(duplicate.active===false?'（非アクティブ）':'')+'。登録できません。':'');
 return duplicate;
}
const masterNames={tournaments:'大会',teams:'チーム',officials:'競技役員',games:'試合'};
function uniformFields(record){
 return [0,1].map(i=>'<fieldset class="master-fieldset"><legend>ユニフォーム 第'+(i+1)+'セット</legend><div class="subgrid">'+uniformParts.map(([k,label])=>inputField('mt-uniform-'+i+'-'+k,label,record.uniforms?.[i]?.[k]||'')).join('')+'</div></fieldset>').join('');
}
function relationshipFields(record){
 const selected=new Set(record.relatedTeams||[]);
 return '<fieldset class="master-fieldset"><legend>関係チーム（複数選択可）</legend><div class="relation-grid">'+db().teams.map(t=>'<label class="relation-item"><input type="checkbox" data-related-team="'+esc(t.id)+'" '+(selected.has(t.id)?'checked':'')+'> '+esc(teamLabel(t))+'</label>').join('')+(db().teams.length?'':'<span class="muted">チームマスターを先に登録してください。</span>')+'</div></fieldset>';
}
function masterRowDetail(r){
 if(masterTab==='officials')return '<div class="muted">JHA-ID：'+esc(r.jhaId||'未登録')+'</div><div class="muted">所属：'+esc([r.prefecture,officialBlock(r)].filter(Boolean).join(' ／ ')||'未登録')+'</div><div class="muted">システム役員ID：'+esc(r.id)+'</div>'+esc(officialRoleSummary(r)+' / '+(r.active?'活動中':'非アクティブ'))+'<div class="muted">関係チーム：'+esc((r.relatedTeams||[]).map(tname).join('、')||'なし')+'</div>';
 if(masterTab==='tournaments')return esc(r.start+' ～ '+r.end+' / '+r.category)+'<div class="muted">会場：'+esc((r.venues||[]).join('、')||'未登録')+'</div><div class="muted">種別：'+esc(eventKinds(r).join('、')||'未登録')+'</div><div class="muted">コート責任者PM（配置済）：'+esc(tournamentPMs(r).map(oname).join('、')||'未設定')+' ／ TD：'+esc(oname(r.tdId))+'</div><div class="muted">'+memberGroups.map(([k,l])=>esc(l)+' '+(r[k]||[]).length+'人').join(' ／ ')+'</div>';
 if(masterTab==='games')return esc([r.date+' '+r.time,gameKind(r)||'種別未設定',r.stage].join(' / '))+'<div class="muted">会場：'+esc(r.venue||'未設定')+'</div>';
 if(masterTab==='teams')return '<div class="muted">カテゴリ：'+esc(teamCategories(r).join('、')||'未設定（要登録）')+(legacyTeamCategory(r)?' ／ 旧カテゴリ：全日本・HJL（要再設定）':'')+'</div>'+[0,1].map(i=>'<div class="muted"><strong>第'+(i+1)+'セット</strong>　'+uniformParts.map(([k,l])=>esc(l+'：'+(r.uniforms?.[i]?.[k]||'未入力'))).join('　')+'</div>').join('');
 return '';
}
function sortOfficialsByPrefecture(rows){
 const order=p=>{const n=prefectures.indexOf(p.prefecture);return n<0?prefectures.length:n};
 return [...rows].sort((a,b)=>order(a)-order(b)||(a.kana||a.name||'').localeCompare(b.kana||b.name||'','ja')||(a.name||'').localeCompare(b.name||'','ja')||String(a.id).localeCompare(String(b.id)));
}
function officialQualificationGroups(rows){
 const groups=[];
 for(const type of officialRoles){
  const people=rows.filter(p=>hasRole(p,type));if(!people.length)continue;
  const grades=gradeValues(type);
  const subgroups=grades.map(grade=>({grade,label:gradeText(type,grade),people:sortOfficialsByPrefecture(people.filter(p=>roleGrade(p,type)===grade))})).filter(x=>x.people.length);
  const missing=people.filter(p=>!grades.includes(roleGrade(p,type)));if(missing.length)subgroups.push({grade:'',label:'資格未登録・旧資格（要確認）',people:sortOfficialsByPrefecture(missing)});
  groups.push({type,label:roleLabel(type),count:people.length,subgroups});
 }
 const missing=rows.filter(p=>!officialTypes(p).length);if(missing.length)groups.push({type:'',label:'区分未登録',count:missing.length,subgroups:[{label:'',people:sortOfficialsByPrefecture(missing)}]});
 return groups;
}
function masterListRow(r){
 return '<div class="listrow"><h3>'+esc(masterTab==='games'?gameTitle(r):masterTab==='teams'?teamLabel(r):r.name)+'</h3><small>'+masterRowDetail(r)+'</small><div class="row"><button data-masteredit="'+esc(r.id)+'">編集</button>'+(canDeleteMaster(masterTab,r.id)?'<button class="danger-outline" data-masterdelete="'+esc(r.id)+'">削除</button>':'')+(masterTab==='games'?'<button data-appt="'+esc(r.id)+'">アポイント</button>':'')+'</div></div>';
}
let officialListType='all';
function officialListResults(rows){
 const groups=officialQualificationGroups(rows).filter(group=>officialListType==='all'||group.type===officialListType);
 return '<p class="muted">表示人数：'+(officialListType==='all'?rows.length:groups.reduce((n,g)=>n+g.count,0))+'人。資格級ごとに北海道から沖縄県の順に表示します。</p>'+ (groups.length?groups.map(group=>'<section class="official-qualification-group"><h3 class="official-group-heading">'+esc(group.label)+' <small>'+group.count+'人</small></h3>'+group.subgroups.map(sub=>'<div class="official-grade-group">'+(sub.label?'<h4 class="official-grade-heading">'+esc(sub.label)+' <small>'+sub.people.length+'人</small></h4>':'')+sub.people.map(masterListRow).join('')+'</div>').join('')+'</section>').join(''):'<p class="muted">該当する競技役員は登録されていません。</p>');
}
let teamListCategory='all';
function teamListResults(rows){
 const filtered=rows.filter(t=>teamListCategory==='all'||(teamListCategory==='unassigned'?!teamCategories(t).length:teamListCategory==='legacy'?legacyTeamCategory(t):teamCategories(t).includes(teamListCategory)));
 return '<p class="muted">表示件数：'+filtered.length+'件 ／ 登録 '+rows.length+'件</p>'+(filtered.length?filtered.map(masterListRow).join(''):'<p class="muted">該当するチームは登録されていません。</p>');
}
function masterListHtml(rows){
 if(masterTab==='teams'){
  const options=[{id:'all',name:'すべて'},...toOptions(tournamentCategories),{id:'unassigned',name:'新カテゴリ未設定'}];
  if(rows.some(legacyTeamCategory))options.push({id:'legacy',name:'旧カテゴリ：全日本・HJL'});
  if(!options.some(o=>o.id===teamListCategory))teamListCategory='all';
  return selectField('team-list-category','大会カテゴリ',options,teamListCategory)+'<div id="team-list-results">'+teamListResults(rows)+'</div>';
 }
 if(masterTab!=='officials')return rows.map(masterListRow).join('');
 const types=[{id:'all',name:'すべて'},...officialRoles.map(id=>({id,name:roleLabel(id)})),{id:'',name:'区分未登録'}];
 return '<p class="muted">登録人数：'+rows.length+'人。兼務者は該当する各区分に表示されます。</p>'+selectField('official-list-type','競技役員種別',types,officialListType)+'<div id="official-list-results">'+officialListResults(rows)+'</div>';
}
function bindMasterRows(){
 $$('[data-masteredit]').forEach(b=>b.onclick=()=>{editMasterId=b.dataset.masteredit;renderMaster();window.scrollTo({top:0})});
 $$('[data-masterdelete]').forEach(b=>b.onclick=()=>requestMasterDelete(masterTab,b.dataset.masterdelete));
}
const deletableMasterKinds=['tournaments','teams','officials','games'];
function canDeleteMaster(kind,id,role=mode){
 if(!deletableMasterKinds.includes(kind))return false;
 if(role==='admin')return true;
 if(!['um','official'].includes(role)||role==='official'&&!isTdTournament(tour(currentTid))||kind!=='games')return false;
 const g=game(id);
 return !!g&&!!currentTid&&g.tid===currentTid&&!!tour(g.tid);
}
function masterDeleteReason(kind,id){
 const data=db(),record=data[kind]?.find(r=>r.id===id);
 if(!record)return '対象データが見つかりません。最新データを取得してください。';
 if(kind==='tournaments'){
  if(data.games.some(g=>g.tid===id))return '登録済みの試合があるため削除できません。先に試合を確認してください。';
  if([...data.tournamentGoals,...data.tournamentReports].some(r=>r.tid===id))return '大会の課題・目標または評価が残っているため削除できません。';
 }
 if(kind==='teams'){
  if(data.games.some(g=>g.teamA===id||g.teamB===id))return '試合で使用されているチームは削除できません。';
  if(data.tournaments.some(t=>explicitTeamIds(t).includes(id)))return '大会の参加チームとして登録されているため削除できません。';
  if(data.officials.some(p=>(p.relatedTeams||[]).includes(id)||p.affiliation===id))return '競技役員の関係チームに設定されています。先に関係チームから外してください。';
 }
 if(kind==='officials'){
  if(data.tournaments.some(t=>tournamentPMs(t).includes(id)||t.tdId===id||memberGroups.some(([k])=>(t[k]||[]).includes(id))))return '大会の参加役員・PM・TDとして登録されているため削除できません。';
  if(data.games.some(g=>Object.values(g.slots||{}).includes(id)))return 'アポイントに登録されている競技役員は削除できません。';
  if(state.matches.some(m=>(m.officialIds||[]).includes(id))||[...data.tournamentGoals,...data.tournamentReports,...data.promotions].some(r=>r.official===id||r.um===id||reportEvaluatorIds(r).includes(id))||Object.keys(data.acks).some(k=>k.startsWith(id+'/')))return '評価・活動履歴等がある競技役員は削除できません。';
 }
 if(kind==='games'){
  if(gameHasFeedback(record)||Object.keys(data.acks).some(k=>k.split('/')[1]===id))return '評価・アポイント確認履歴がある試合は削除できません。';
  if(record.status!=='draft')return '公開済み試合は削除できません。先に仮登録に戻してください。';
  if(Object.values(record.slots||{}).some(Boolean))return 'アポイントが登録されています。先に役員の割当を解除してください。';
 }
 return '';
}
async function requestMasterDelete(kind,id){
 if(!canDeleteMaster(kind,id))return mgNotice('UMは担当大会の試合のみ削除できます。その他の削除は管理者へ依頼してください。');
 const reason=masterDeleteReason(kind,id);
 if(reason)return mgNotice(reason);
 const record=db()[kind].find(r=>r.id===id),name=kind==='games'?gameTitle(record):record.name;
 if(!confirm(masterNames[kind]+'「'+name+'」を削除しますか？\n削除したデータは元に戻せません。'))return false;
 return window.cloudDeleteMaster?.(kind,id);
}
function renderMaster(){
 if(scopedMaster()){
  if(!['tournaments','teams','games'].includes(masterTab))masterTab='tournaments';
  if(masterTab==='tournaments')editMasterId=currentTid||'';
 }
 const rows=masterTab==='games'?gamesFor():masterTab==='tournaments'&&scopedMaster()?db().tournaments.filter(t=>t.id===currentTid):masterTab==='teams'&&scopedMaster()?umTeamRows():db()[masterTab],record=rows.find(x=>x.id===editMasterId)||{},f=[];let extra='';
 const locked=masterTab==='games'&&record.id&&(gameHasFeedback(record)||record.status==='published');
 if(masterTab==='tournaments'){
  f.push(inputField('mt-name','大会名',record.name),inputField('mt-year','年度',record.year||'2026','number'),selectField('mt-cat','カテゴリ',toOptions(tournamentCategories),record.category,record.category&&!tournamentCategories.includes(record.category)?'選択してください（旧カテゴリ：'+record.category+'）':'選択してください'),inputField('mt-start','開始日',record.start,'date'),inputField('mt-end','終了日',record.end,'date'),selectField('mt-grade','最低UMP資格',Object.keys(rank).map(id=>({id,name:id+'級'})),record.minGrade||'B'));
  if(mode==='official')f.push('<p class="muted">TDの担当者変更は管理者に依頼してください。</p>');
  f.push(selectField('mt-tdId','TD（競技役員マスター）',tournamentStaffCandidates(record,'TD'),record.tdId,'未設定'));
  extra='<label class="venue-field">会場（複数登録可・1行に1会場）<textarea id="mt-venues" rows="3" placeholder="第1会場&#10;第2会場">'+esc((record.venues||[]).join('\n'))+'</textarea></label>'+tournamentKindFields(record)+'<fieldset class="master-fieldset"><legend>参加チーム（複数選択可）</legend><p class="muted">試合登録前のチームを選択できます。試合に登録済みのチームは自動的に参加チームとなります。</p><div class="relation-grid" id="mt-team-roster">'+tournamentTeamRosterHtml(record)+'</div></fieldset>'+(scopedMaster()?'<p class="muted">担当大会の参加役員・大会情報を編集できます。PMはアポイントでTOから選出します。担当UMを追加すると、そのUMも大会の管理権限を持ちます。</p>':'')+(memberGroups.map(([key,label,type])=>'<fieldset class="master-fieldset"><legend>'+label+'</legend><div class="relation-grid">'+tournamentMasterPeople().filter(p=>hasRole(p,type)&&(p.active||(record[key]||[]).includes(p.id))).map(p=>'<label class="relation-item"><input type="checkbox" data-member="'+key+'" value="'+esc(p.id)+'" '+((record[key]||[]).includes(p.id)?'checked':'')+'> '+esc(personLabel(p)+(p.active?'':'（非アクティブ）'))+'</label>').join('')+'</div></fieldset>').join(''));
 }
 if(masterTab==='teams'){f.push(inputField('mt-name','チーム名（アポシート印刷用）',record.name),selectField('mt-team-gender','チーム区分',toOptions(teamGenders),teamGender(record),record.gender&&!teamGender(record)?'選択してください（旧区分：'+record.gender+'）':'選択してください'));extra='<p class="muted">チーム名は男女共通で登録できます。選択画面では「チーム名（区分）」、アポシート印刷ではチーム名のみ表示します。</p>'+(scopedMaster()?'<p class="notice">対象大会：'+esc(tourname(currentTid))+'。参加チームのみ表示します。新規登録は対象大会の参加チームに追加されます。チーム情報の変更は他大会にも反映されます。</p>':'')+teamCategoryFields(record)+uniformFields(record)}
 if(masterTab==='officials'){
  f.push(inputField('mt-name','氏名',record.name),inputField('mt-kana','ふりがな',record.kana),inputField('mt-contactEmail','連絡用メール（管理者専用）',record.contactEmail,'email'),'<label>JHA-ID<input id="mt-jhaId" type="text" value="'+esc(record.jhaId||'')+'" aria-describedby="mt-jha-warning" autocomplete="off"><span id="mt-jha-warning" class="jha-warning" role="alert" hidden></span></label>',selectField('mt-prefecture','所属都道府県',toOptions(prefectures),record.prefecture,'未設定'),selectField('mt-block','所属ブロック（都道府県から自動設定）',toOptions(blocks),officialBlock(record),'未設定'),inputField('mt-unavail','活動不可日（YYYY-MM-DD、複数はカンマ）',record.unavailable),selectField('mt-active','登録状態',[{id:'yes',name:'活動中'},{id:'no',name:'非アクティブ'}],record.active===false?'no':'yes'));
  extra=roleFields(record)+relationshipFields(record);
 }
 if(masterTab==='games'){
  const selectedTournament=tour(currentTid),kinds=eventKinds(selectedTournament),selectedKind=record.id?gameKind(record,selectedTournament):'',kindOptions=toOptions([...new Set([...kinds.filter(k=>teamGenders.includes(k)),...(selectedKind?[selectedKind]:[])])]);
  const venues=selectedTournament?.venues||[],venueOptions=[...new Set([...venues,...(record.venue?[record.venue]:[])])].map(id=>({id,name:id}));
  f.push(inputField('mt-number','試合番号',record.number),inputField('mt-date','試合日',record.date||tour(currentTid)?.start,'date'),inputField('mt-time','開始時間',record.time||'10:00','time'),inputField('mt-duration','予定所要時間（分）',record.duration||90,'number'),selectField('mt-game-category','種別（大会マスターから先に選択）',kindOptions,selectedKind,'選択してください'),selectField('mt-teamA','チームA',gameTeamOptions(selectedTournament,selectedKind,record.teamA),record.teamA,'選択'),selectField('mt-teamB','チームB',gameTeamOptions(selectedTournament,selectedKind,record.teamB),record.teamB,'選択'),selectField('mt-stage','大会ステージ',stageList.map(id=>({id,name:id})),record.stage??'予選','未設定'),selectField('mt-venue','会場（大会マスターから選択）',venueOptions,record.venue||(venues.length===1?venues[0]:''),'未設定'));
  if(!venues.length)extra='<p class="muted">大会マスターで会場を登録すると、ここで選択できます。</p>';
  extra+='<p class="muted">大会カテゴリ：'+esc(selectedTournament?.category||'未設定')+'。種別を先に選択すると、大会カテゴリ・種別の両方に一致するチームが表示されます。</p><p class="muted" id="mt-team-kind-status" aria-live="polite"></p><p class="muted" id="mt-team-legacy-status" aria-live="polite"></p>';
  if(locked)extra+='<p class="muted">公開済み・評価作成済みの試合は、会場と種別のみ修正できます。</p>';
 }
 if(masterTab==='tournaments'&&window.tmsMasterFields)extra+=window.tmsMasterFields(record);
 const standalone=masterTab==='officials';
 $(standalone?'#master':'#official-master').innerHTML='';
 $(standalone?'#official-master':'#master').innerHTML='<div class="panel"><h2>'+(standalone?'競技役員マスター':'大会・チーム・試合マスター')+'</h2>'+(standalone?'<p class="muted">全大会共通の役員情報です。大会マスターで参加役員を選択します。</p>':'<div class="chips">'+Object.keys(masterNames).filter(k=>k!=='officials'&&(!scopedMaster()||['tournaments','teams','games'].includes(k))).map(k=>'<button data-mastertab="'+k+'" class="'+(k===masterTab?'active':'')+'">'+masterNames[k]+'</button>').join('')+'</div>')+'<h3>'+(editMasterId?'編集':'新規登録')+'：'+masterNames[masterTab]+'</h3><div class="subgrid">'+f.join('')+'</div>'+extra+'<div class="formactions">'+(scopedMaster()&&masterTab==='tournaments'?'':'<button id="master-clear">新規</button>')+'<button id="master-save" class="primary">保存</button></div></div><div class="panel"><h2>登録済み'+masterNames[masterTab]+'</h2><p class="muted">'+(scopedMaster()?(masterTab==='teams'?'対象大会の参加チームのみ編集できます。既存チームの追加は大会マスターから行ってください。削除は管理者に依頼してください。':(masterTab==='games'?'担当大会の仮登録・アポイント未割当・評価未作成の試合のみ削除できます。':'担当大会のみ編集できます。大会の削除は管理者に依頼してください。')):'未使用のデータのみ削除できます。関連するデータがある場合は削除できません。')+'</p>'+masterListHtml(rows)+'</div>';
 if(masterTab==='officials'){
  const pref=$('#mt-prefecture'),block=$('#mt-block');
  block.disabled=true;
  const jhaField=$('#mt-jhaId');
  jhaField.oninput=()=>checkJhaField();
  jhaField.onblur=()=>{jhaField.value=normalizeJhaId(jhaField.value);checkJhaField()};
  checkJhaField();
  pref.onchange=()=>{block.value=blockForPrefecture(pref.value)};
 }
 if(masterTab==='officials')for(const type of officialRoles){
  const cb=$('#mt-role-'+type);
  {const grade=$('#mt-grade-'+type);const sync=()=>{grade.disabled=!cb.checked};cb.onchange=sync;sync()}
 }
 if(masterTab==='tournaments'){window.tmsBindMaster?.(record);bindTournamentTeamRoster(record);if(mode==='official')$('#mt-tdId').disabled=true;}
 if(masterTab==='games')bindGameTeamFields(record,locked);
 if(locked)for(const id of ['number','date','time','duration','teamA','teamB','stage'])$('#mt-'+id).disabled=true;
 $$('[data-mastertab]').forEach(b=>b.onclick=()=>{masterTab=b.dataset.mastertab;editMasterId='';renderMaster()});bindMasterRows();if(masterTab==='teams')$('#team-list-category').onchange=e=>{teamListCategory=e.target.value;$('#team-list-results').innerHTML=teamListResults(rows);bindMasterRows()};if(standalone)$('#official-list-type').onchange=e=>{officialListType=e.target.value;$('#official-list-results').innerHTML=officialListResults(rows);bindMasterRows()};if($('#master-clear'))$('#master-clear').onclick=()=>{editMasterId='';renderMaster()};$('#master-save').onclick=saveMaster;bindCommon();
}
async function saveMaster(){
 const old=db()[masterTab].find(x=>x.id===editMasterId),id=old?.id||uid();let r;
 if(scopedMaster()&&(!tour(currentTid)||!['tournaments','teams','games'].includes(masterTab)||masterTab==='tournaments'&&old?.id!==currentTid||masterTab==='games'&&old&&old.tid!==currentTid))return mgNotice('担当大会のみ編集できます');
 if(mode!=='admin'&&!scopedMaster())return mgNotice('編集権限がありません');
 if(masterTab==='tournaments'){
  const pmIds=old?.pmIds||[];
  r={id,name:fieldValue('mt-name'),year:fieldValue('mt-year'),category:fieldValue('mt-cat'),start:fieldValue('mt-start'),end:fieldValue('mt-end'),minGrade:fieldValue('mt-grade'),venues:normalizeVenues($('#mt-venues').value),categories:selectedTournamentKinds(old),teamIds:$$('[data-tournament-team]:checked').filter(el=>!el.disabled).map(el=>el.value),pmIds,pmId:old?.pmId||'',tdId:mode==='official'?old.tdId:fieldValue('mt-tdId'),...Object.fromEntries(memberGroups.map(([key])=>[key,$$('[data-member='+key+']:checked').map(e=>e.value)]))};
  r.teamIds=[...new Set([...r.teamIds,...explicitTeamIds(old).filter(id=>gameTeamIds(r.id).includes(id))])];
  if(r.teamIds.some(id=>!explicitTeamIds(old).includes(id)&&!rosterTeamEligible(team(id),r)))return mgNotice('参加チームは大会カテゴリ・種別に一致するチームから選択してください');
  if(tournamentCourtPMs(old).some(x=>!r.tos.includes(x.pmId)))return mgNotice('PM配置済みのTOは先にアポイントでPM配置を解除してください。');
  if(r.tdId&&r.tdId!==old?.tdId&&(!tournamentMasterPerson(r.tdId)?.active||!hasRole(tournamentMasterPerson(r.tdId),'TD')))return mgNotice('TD区分を持つ競技役員を選択してください');
  if(old&&db().games.some(g=>g.tid===id&&mgRoles.some(k=>g.slots[k]&&!r[memberKey(slotType(k))].includes(g.slots[k]))))return mgNotice('アポイント済みの役員は参加登録から外せません');
  if(!r.name||!r.year||!r.start||!r.end||r.start>r.end)return mgNotice('大会名・年度・日程を確認してください');
  if(!tournamentCategories.includes(r.category))return mgNotice('大会のカテゴリを選択してください');
  if(old&&db().games.some(g=>g.tid===id&&g.category&&!r.categories.includes(g.category)))return mgNotice('試合に選択済みの種別は削除できません。先に試合マスターで種別を変更してください。');
  if(old&&db().games.some(g=>g.tid===id&&g.venue&&!r.venues.includes(g.venue)))return mgNotice('試合に設定済みの会場は削除できません。先に試合の会場を変更してください。');
  if(scopedMaster()){
   if(db().games.some(g=>g.tid===id&&(g.date<r.start||g.date>r.end)))return mgNotice('登録済み試合を含む大会期間を設定してください');
   if(mode==='um'&&(old.ums||[]).includes(actor)&&!r.ums.includes(actor))return mgNotice('自分自身の担当UM登録の解除は管理者へ依頼してください');
   if(tournamentCourtPMs(old).some(x=>!r.venues.includes(x.venue)||x.date<r.start||x.date>r.end))return mgNotice('コートPM配置の日付・会場を先に変更してください');
   if([...db().tournamentGoals,...db().tournamentReports].some(x=>x.tid===id&&((old.participants||[]).includes(x.official)&&!r.participants.includes(x.official)||[x.um,...reportEvaluatorIds(x)].some(uid=>(old.ums||[]).includes(uid)&&!r.ums.includes(uid)))))return mgNotice('目標・課題または評価の登録済み役員は参加登録から外せません');
   if(r.ums.some(x=>!(old.ums||[]).includes(x))&&!confirm('追加するUMにも担当大会の管理権限が付与されます。保存しますか？'))return;
  }
 }
 if(masterTab==='teams'){
  if(scopedMaster()&&old&&!canEditUmTeam(currentTid,old.id))return mgNotice('対象大会の参加チームのみ編集できます');
  if(scopedMaster()&&editMasterId&&!old)return mgNotice('対象大会の参加チームを選択してください');
  r={id,name:fieldValue('mt-name'),gender:fieldValue('mt-team-gender'),categories:$$('[data-team-category]:checked').map(el=>el.value),uniforms:[0,1].map(i=>Object.fromEntries(uniformParts.map(([k])=>[k,fieldValue('mt-uniform-'+i+'-'+k)])))};
  if(!r.name)return mgNotice('チーム名を入力してください');
  if(!teamGenders.includes(r.gender))return mgNotice('チーム区分を選択してください');
  if(!r.categories.length)return mgNotice('大会カテゴリを1つ以上選択してください');
  if(scopedMaster()&&old&&(old.name!==r.name||teamGender(old)!==r.gender||legacyTeamCategory(old)||JSON.stringify(teamCategories(old))!==JSON.stringify(r.categories)||JSON.stringify(old.uniforms)!==JSON.stringify(r.uniforms))&&!confirm('チームマスターの変更は全大会に反映されます。保存しますか？'))return;
  if(scopedMaster()){if(!old&&!rosterTeamEligible(r,tour(currentTid)))return mgNotice('対象大会のカテゴリ・種別に該当するチームを登録してください');return window.cloudSaveUmTeam?.(currentTid,r,!!old);}
 }
 if(masterTab==='officials'){
  const prefecture=fieldValue('mt-prefecture'),types=officialRoles.filter(type=>$('#mt-role-'+type).checked),grades=Object.fromEntries(types.map(type=>[type,fieldValue('mt-grade-'+type)])),type=types.includes(old?.type)?old.type:types[0];
  r={id,name:fieldValue('mt-name'),kana:fieldValue('mt-kana'),contactEmail:fieldValue('mt-contactEmail'),jhaId:normalizeJhaId($('#mt-jhaId').value),prefecture,block:blockForPrefecture(prefecture)||(!prefecture&&old&&!old.prefecture&&fieldValue('mt-block')===officialBlock(old)?officialBlock(old):''),types,grades,type,grade:grades[type]||'',relatedTeams:$$('[data-related-team]').filter(el=>el.checked).map(el=>el.dataset.relatedTeam),unavailable:fieldValue('mt-unavail'),active:fieldValue('mt-active')==='yes'};
  if(!validContactEmail(r.contactEmail))return mgNotice('メールアドレスの形式を確認してください');
  if(checkJhaField()){$('#mt-jhaId').focus();return mgNotice('JHA-IDが重複しています。登録できません。')}
  if(!r.name||!types.length||types.some(type=>!gradeOptions(type).some(o=>o.id===grades[type])))return mgNotice('氏名・選択したすべての区分の資格を確認してください');
  const removed=officialTypes(old).filter(type=>!types.includes(type));
  if(removed.some(type=>db().games.some(g=>mgRoles.some(k=>slotType(k)===type&&g.slots[k]===id))||db().tournaments.some(t=>memberGroups.some(([k,,rType])=>rType===type&&(t[k]||[]).includes(id))||(type==='TO'&&tournamentPMs(t).includes(id))||(type==='TD'&&t.tdId===id))))return mgNotice('大会参加登録済み・アポイント済みの役員区分は解除できません');
 }
 if(masterTab==='games'){
  if(!tour(currentTid))return mgNotice('大会を先に登録してください');const venues=tour(currentTid)?.venues||[],venue=fieldValue('mt-venue'),category=fieldValue('mt-game-category');
  const selectedTournament=tour(currentTid),kindChanged=!old||category!==gameKind(old,selectedTournament);
  if(kindChanged&&!validGameKind(selectedTournament,category))return mgNotice('大会マスターに登録された種別（チーム区分と同じ名称）を選択してください');
  if(venues.length&&!venues.includes(venue))return mgNotice('大会マスターの会場を選択してください');
  if(old&&(gameHasFeedback(old)||old.status==='published'))r={...old,venue,category};
  else{
   r={...old,id,tid:currentTid,number:fieldValue('mt-number'),date:fieldValue('mt-date'),time:fieldValue('mt-time'),duration:Number(fieldValue('mt-duration')),teamA:fieldValue('mt-teamA'),teamB:fieldValue('mt-teamB'),stage:fieldValue('mt-stage'),venue,category,slots:old?.slots||blankSlots(),status:'draft',revision:old?.revision||0};
   if(!r.number||!r.date||!r.time||!r.teamA||!r.teamB||r.teamA===r.teamB||!Number.isInteger(r.duration)||r.duration<1||r.date<tour(currentTid).start||r.date>tour(currentTid).end||(r.stage&&!stageList.includes(r.stage)))return mgNotice('試合情報・大会期間・チームを確認してください');
   if(db().games.some(g=>g.id!==id&&g.tid===currentTid&&g.number===r.number))return mgNotice('試合番号が重複しています');
  }
  const teamChanged=!old||['teamA','teamB'].some(k=>r[k]!==old[k]);
  // Validate both teams on any new assignment or kind change. Preserve unchanged legacy games,
  // including records where the original kind was only implicitly displayed.
  if(kindChanged||teamChanged){
   if(!validGameKind(selectedTournament,category))return mgNotice('先に大会の種別を選択してください');
   if(['teamA','teamB'].some(k=>!isTeamEligible(team(r[k]),selectedTournament,category)))return mgNotice('大会カテゴリと種別の両方に該当するチームを選択してください');
  }else if(old){
   if(Object.hasOwn(old,'category'))r.category=old.category;else delete r.category;
  }
 }
 if(masterTab==='officials'){
  // Do not add an unconfirmed record to the local list, especially on a duplicate rejected by the server.
  const body={...old,...r};delete body.affiliation;
  if(!await window.cloudSaveOfficial(body,!!old))return;
  editMasterId='';refreshPortal();renderMaster();mgNotice('登録しました');return;
 }
 if(masterTab==='games')r.uniformSelection=normalizeGameUniforms(r);
 if(old)Object.assign(old,r);else db()[masterTab].push(r);
 if(mode==='admin'&&masterTab==='tournaments'&&r.venues.length===1)for(const g of db().games.filter(g=>g.tid===id&&!g.venue))g.venue=r.venues[0];
 mgSave('マスター保存',masterNames[masterTab]);editMasterId='';refreshPortal();renderMaster();if(scopedMaster()&&['tournaments','games'].includes(masterTab)&&window.cloudReloadRoster){await window.cloudReloadRoster(masterTab==='games'?'試合マスターを保存しました':'大会マスターを保存しました');return}mgNotice('登録しました');
}
const canEditAppointment=g=>!!g&&(mode==='admin'||mode==='um'&&!!tour(g.tid)||mode==='official'&&isTdTournament(tour(g.tid)));
const gameHasFeedback=g=>!!g&&(!!g._hasFeedback||!!getLinked(g));
function chooseGame(id){if(!canEditAppointment(game(id)))return mgNotice('担当外の試合は閲覧のみ可能です');selectedGame=id;draftSlots={...game(id).slots};draftUniforms=normalizeGameUniforms(game(id));renderAppointments()}
function recommendation(g){const list=tournamentCandidates(g.tid,'UMP').filter(x=>(rank[roleGrade(x,'UMP')]||0)>=(rank[tour(g.tid).minGrade]||0));let best=null;for(const a of list)for(const b of list){if(a.id===b.id)continue;const slots={...draftSlots,ump1:a.id,ump2:b.id};const c=checks(g,slots);if(c.errors.length)continue;const records=scopedGames('tournament',g.tid);const score=c.warnings.length*20+countPair(a.id,b.id,records,g.id)*5+[a.id,b.id].reduce((n,id)=>n+records.filter(x=>x.id!==g.id&&onField(x,id)).length+countTeam(id,g.teamA,records,g.id)*2+countTeam(id,g.teamB,records,g.id)*2,0);if(!best||score<best.score)best={slots,score}}return best}
function teamUniformOptions(t,source){return ['<option value="">未選択</option>',...['1','2'].map((v,i)=>'<option value="'+v+'" '+(source===v?'selected':'')+'>第'+v+'セット（'+esc(t?.uniforms?.[i]?.shirt||'シャツ色未入力')+'）</option>'),'<option value="custom" '+(source==='custom'?'selected':'')+'>個別入力</option>'].join('')}
function uniformPartOptions(u,t,k){
 const selected=u.partSets[k],saved=u.colors[k];
 return '<option value="" disabled '+(!selected?'selected':'')+'>'+esc(saved?'旧登録色：'+saved:'セットを選択')+'</option>'+['1','2'].map(v=>{
  const color=t?.uniforms?.[Number(v)-1]?.[k]||'',isSelected=selected===v;
  const label='第'+v+'セット：'+(isSelected&&saved!==color?(saved||'カラー未登録')+'（保存時）':color||'カラー未登録');
  return '<option value="'+v+'" '+(isSelected?'selected':'')+'>'+esc(label)+'</option>';
 }).join('');
}
function uniformPartFields(u,t,side){return uniformParts.map(([k,l])=>'<label>'+l+'<select id="uniform-'+side+'-'+k+'" '+(u.source==='custom'?'':'disabled')+'>'+uniformPartOptions(u,t,k)+'</select></label>').join('')}
function apptUniformEditor(g){return '<div class="divider"></div><h3>チームユニフォーム</h3><p class="muted">第1・第2セットを一括選択、または個別入力で各部位のセットを選択してください。</p><div class="uniform-grid">'+uniformSides.map(side=>{const u=draftUniforms[side],t=team(g['team'+side]);return '<fieldset class="master-fieldset uniform-card"><legend>'+esc(tname(g['team'+side]))+'</legend><label>使用セット<select id="uniform-set-'+side+'">'+teamUniformOptions(t,u.source)+'</select></label><div class="subgrid" id="uniform-parts-'+side+'">'+uniformPartFields(u,t,side)+'</div></fieldset>'}).join('')+'</div>'+(gameHasFeedback(g)?'<p class="muted">評価作成済みの試合は、役員の割当てを変更せずにユニフォームのみ保存できます。</p><div class="formactions"><button id="save-uniform-only" class="primary">ユニフォームのみ保存</button></div>':'')}
function bindUniformEditor(g){
 for(const side of uniformSides){
  const sel=$('#uniform-set-'+side),t=team(g['team'+side]),u=draftUniforms[side];
  const bindParts=()=>{for(const [k] of uniformParts){const input=$('#uniform-'+side+'-'+k);input.onchange=()=>{if(u.source!=='custom'||!['1','2'].includes(input.value))return;u.partSets[k]=input.value;u.colors[k]=t?.uniforms?.[Number(input.value)-1]?.[k]||'';$('#uniform-parts-'+side).innerHTML=uniformPartFields(u,t,side);bindParts()}}};
  sel.onchange=()=>{const value=sel.value;u.source=value;if(value==='1'||value==='2'){u.colors={...emptyUniform(),...(t?.uniforms?.[Number(value)-1]||{})};u.partSets=Object.fromEntries(uniformParts.map(([k])=>[k,value]))}else if(value===''){u.colors=emptyUniform();u.partSets=emptyUniform()}$('#uniform-parts-'+side).innerHTML=uniformPartFields(u,t,side);bindParts()};
  bindParts();
 }
 if(gameHasFeedback(g))$('#save-uniform-only').onclick=()=>saveUniformOnly(g);
}
function committedUniforms(g){return normalizeGameUniforms({...g,uniformSelection:draftUniforms||g.uniformSelection})}
function saveUniformOnly(g){if(!canEditAppointment(g))return mgNotice('担当外の試合は変更できません');g.uniformSelection=committedUniforms(g);g.updated=new Date().toISOString();mgSave('ユニフォーム保存',gameTitle(g));draftUniforms=normalizeGameUniforms(g);renderAppointments();mgNotice('ユニフォームを保存しました')}
function uniformDescription(g,side){const u=normalizeGameUniforms(g)[side];return uniformParts.map(([k,l])=>l+'：'+(u.colors[k]||'未設定')).join(' / ')}
function hasUniform(g){return uniformSides.some(side=>Object.values(normalizeGameUniforms(g)[side].colors).some(Boolean))}
function uniformPublicHtml(g){return hasUniform(g)?'<div class="uniform-summary">'+uniformSides.map(side=>'<div><strong>'+esc(tname(g['team'+side]))+'</strong>：'+esc(uniformDescription(g,side))+'</div>').join('')+'</div>':''}
function courtPMGroups(t,list,date=null,venue=null){
 const groups=apptPrintGroups(list,{includeDraft:true}).filter(g=>g.date&&g.venue&&(!date||g.date===date)&&(venue===null||g.venue===venue));
 for(const a of tournamentCourtPMs(t))if((!date||a.date===date)&&(venue===null||a.venue===venue)&&!groups.some(g=>g.date===a.date&&g.venue===a.venue))groups.push({date:a.date,venue:a.venue,games:[],key:JSON.stringify([a.date,a.venue])});
 return groups.sort((a,b)=>a.date.localeCompare(b.date)||a.venue.localeCompare(b.venue,'ja'));
}
function courtPMPanel(t,list,date=null,venue=null){
 if(!t)return '';
 const groups=courtPMGroups(t,list,date,venue),ids=t.tos||[];
 if(!ids.length&&!tournamentCourtPMs(t).length)return '<div class="panel"><h2>PM配置（日付・コート別）</h2><p class="muted">大会TOが未登録です。PMは任意のコート責任者です。</p></div>';
 const candidates=ids.map(official).filter(p=>p&&p.active);
 const rows=groups.map((g,i)=>{
  const saved=courtPMId(t,g.date,g.venue);
  const opts=[...candidates.filter(p=>g.games.some(x=>x.slots?.to===p.id)||p.id===saved),...(!candidates.some(p=>p.id===saved)&&saved&&official(saved)?[official(saved)]:[])];
  return '<div class="listrow"><div class="sectionhead"><strong>'+esc(apptDateLabel(g.date)+' ／ '+g.venue)+'</strong><small>'+esc(g.games.length?g.games.length+'試合':'試合なし・解除のみ')+'</small></div>'+selectField('court-pm-'+i,'コート責任者 PM（TOから選択・任意）',opts,saved,'未設定')+'</div>';
 }).join('');
 return '<div class="panel"><h2>PM配置（日付・コート別）</h2><p class="muted">各日・各コートのアポイントに登録されたTOから、コート責任者（PM）を任意で1名選出します。同じ日の他コートとの重複はできません。</p>'+
 (!ids.length?'<p class="notice">大会マスターでTOを登録してください。</p>':'')+
 (list.some(g=>!g.venue)?'<p class="notice">会場未設定の試合があります。試合マスターでコートを設定してください。</p>':'')+
 (rows||'<p class="muted">会場が設定された試合がありません。</p>')+
 (groups.length?'<div class="formactions"><button id="save-court-pms" class="primary">PM配置を保存</button></div>':'')+'</div>';
}
function validateCourtPMs(t,assignments,groups){
 const courts=new Set(),persons=new Set();
 for(const a of assignments){
  const ck=JSON.stringify([a.date,a.venue]),pk=JSON.stringify([a.date,a.pmId]);
  if(courts.has(ck)||persons.has(pk))return '同じ日に同一PMを複数コートに配置できません。';
  courts.add(ck);persons.add(pk);
  const g=groups.find(x=>x.date===a.date&&x.venue===a.venue),saved=courtPMId(t,a.date,a.venue);
  if(!(t.tos||[]).includes(a.pmId)||(!g?.games.some(x=>x.slots?.to===a.pmId)&&saved!==a.pmId)||(!official(a.pmId)?.active&&saved!==a.pmId))return '会場のアポイントに登録されたTOからPMを選択してください。';
 }
 return '';
}
async function saveCourtPMs(t,list,date=null,venue=null){
 if(!t)return;
 const groups=courtPMGroups(t,list,date,venue),dayAssignments=groups.map((g,i)=>({date:g.date,venue:g.venue,pmId:fieldValue('court-pm-'+i)})).filter(x=>x.pmId);
 const assignments=date?[...tournamentCourtPMs(t).filter(a=>a.date!==date||(venue!==null&&a.venue!==venue)),...dayAssignments]:dayAssignments;
 const err=validateCourtPMs(t,assignments,date?courtPMGroups(t,gamesFor(t.id)):groups);if(err)return mgNotice(err);
 return window.cloudSaveCourtPMs?.(t.id,assignments);
}
function renderAppointments(){
 if(mode==='official'&&!isTdTournament(tour(currentTid))){$('#appointments').innerHTML='<div class="panel">担当TDの大会のみアポイントを編集できます。</div>';return}
 const date=workDate(),venue=workVenue(),picker=dateSelectionPanel('appointment-date');
 if(!date||venue===null){resetAppointmentDraft();$('#appointments').innerHTML=picker;bindWorkDate('appointment-date',renderAppointments,true);return}
 const list=workGames();if(!list.some(g=>g.id===selectedGame)){selectedGame=list.find(g=>g.status==='draft'&&canEditAppointment(g))?.id||list.find(canEditAppointment)?.id||'';draftSlots=selectedGame?{...game(selectedGame).slots}:blankSlots();draftUniforms=selectedGame?normalizeGameUniforms(game(selectedGame)):null}const picked=game(selectedGame),g=canEditAppointment(picked)?picked:null;if(g&&(!draftUniforms||uniformSides.some(side=>draftUniforms[side].teamId!==g['team'+side])))draftUniforms=normalizeGameUniforms(g);
 $('#appointments').innerHTML=picker+courtPMPanel(tour(currentTid),list,date,venue)+'<div class="panel"><div class="sectionhead"><h2>アポイント一覧</h2><div class="row wrap"><button id="appt-export">CSV</button><button id="appt-print">印刷 / PDF</button></div></div><div id="appt-print-options" hidden></div>'+list.map(x=>'<div class="appcard '+(x.id===selectedGame?'selected':'')+'"><div><strong>'+esc(gameTitle(x))+'</strong> '+badge(stateLabel(x.status),x.status==='published'?'ok':'warn')+'<div class="muted">'+esc([x.date+' '+x.time,x.venue||'会場未設定',gameKind(x)||'種別未設定',x.stage].join(' / '))+'</div><div class="muted">PM：'+esc(gamePMName(x))+'</div><div>'+appointmentRoles.map(k=>'<span class="rolechip">'+rolesText[k]+'：'+esc(apptName(x.slots[k]))+'</span>').join('')+'<span class="muted">担当UM：'+esc(apptName(x.slots.um))+'</span></div>'+uniformPublicHtml(x)+'</div>'+(canEditAppointment(x)?'<button data-select-game="'+x.id+'">選択</button>':'<small>閲覧のみ</small>')+'</div>').join('')+(list.length?'':'<p class="muted">選択した日付・会場に試合はありません。</p>')+'</div>'+(g?'<div class="panel" id="appt-editor"><div class="sectionhead"><h2>'+esc(gameTitle(g))+'</h2>'+badge(stateLabel(g.status),g.status==='published'?'ok':'warn')+'</div><div class="muted">'+esc(g.date+' '+g.time+' / '+g.duration+'分 / '+(gameKind(g)||'種別未設定')+' / '+g.stage+(g.venue?' / '+g.venue:''))+'</div><p class="muted">コート担当PM：'+esc(gamePMName(g))+'</p>'+apptUniformEditor(g)+'<div class="divider"></div><h3>競技役員</h3><div class="subgrid">'+appointmentRoles.map(k=>selectField('slot-'+k,rolesText[k],slotCandidates(g,k),draftSlots[k],'未定')).join('')+'</div><div class="divider"></div>'+selectField('slot-um',rolesText.um,slotCandidates(g,'um'),draftSlots.um,'未定')+'<div id="appt-warning"></div><div id="appt-comparison"></div><div class="formactions"><button id="suggest-pair">ペア候補提案</button><button id="save-appt">仮登録</button><button id="publish-appt" class="primary">確定・公開</button>'+(g.status==='published'&&isAssignedForFeedback(g)?'<button id="open-linked-feedback" class="secondary">ゲーム評価へ</button>':'')+'</div><small>ドラッグした候補を各役割の欄にドロップすることもできます（PC）。スマートフォンは選択欄を利用してください。</small><div class="chips">'+db().officials.filter(p=>memberGroups.some(([,,type])=>tournamentCandidates(g.tid,type).some(o=>o.id===p.id))).map(p=>'<button draggable="true" data-drag-official="'+esc(p.id)+'">'+esc(personLabel(p))+'　'+esc(officialRoleSummary(p))+'</button>').join('')+'</div></div>':'');
 bindWorkDate('appointment-date',renderAppointments,true);
 if($('#save-court-pms'))$('#save-court-pms').onclick=()=>saveCourtPMs(tour(currentTid),list,date,venue);
 $$('[data-select-game]').forEach(b=>b.onclick=()=>chooseGame(b.dataset.selectGame));$('#appt-export').onclick=()=>{const rows=[['大会','試合番号','日付','開始','会場','PM','チームA','チームB','種別','ステージ',...uniformSides.flatMap(side=>uniformParts.map(([k,l])=>'チーム'+side+' '+l)),...mgRoles.map(k=>rolesText[k]),'状態'],...list.map(g=>[tourname(g.tid),g.number,g.date,g.time,g.venue||'',gamePMName(g),tname(g.teamA),tname(g.teamB),gameKind(g),g.stage,...uniformSides.flatMap(side=>uniformParts.map(([k])=>normalizeGameUniforms(g)[side].colors[k])),...mgRoles.map(k=>oname(g.slots[k])),stateLabel(g.status)])];download('appointment-'+date+'.csv','\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8')};$('#appt-print').onclick=()=>openAppointmentPrint(list);if(!g)return;bindUniformEditor(g);
 if(gameHasFeedback(g)){for(const k of mgRoles)$('#slot-'+k).disabled=true;for(const id of ['save-appt','publish-appt','suggest-pair'])$('#'+id).disabled=true;}
 for(const k of mgRoles){const el=$('#slot-'+k);el.onchange=()=>{draftSlots[k]=el.value;renderApptStats(g)};el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(slotCandidates(g,k).some(p=>p.id===id)){el.value=id;draftSlots[k]=id;renderApptStats(g)}}}
 $$('[data-drag-official]').forEach(b=>b.ondragstart=e=>e.dataTransfer.setData('text/plain',b.dataset.dragOfficial));
 $('#suggest-pair').onclick=()=>{const best=recommendation(g);if(!best)return mgNotice('条件を満たすペアが見つかりません');draftSlots=best.slots;renderAppointments();mgNotice('候補を提案しました。確定前に確認してください')};$('#save-appt').onclick=()=>saveAppt(g,'draft');$('#publish-appt').onclick=()=>saveAppt(g,'published');if($('#open-linked-feedback'))$('#open-linked-feedback').onclick=()=>newFeedback(g);renderApptStats(g)}
function renderApptStats(g){const c=checks(g,draftSlots);$('#appt-warning').innerHTML='<div class="row wrap" style="margin:10px 0">'+(c.errors.length||c.warnings.length?[...c.errors.map(x=>badge(x,'err')),...c.warnings.map(x=>badge(x,'warn'))].join(''):badge('重複・警告なし','ok'))+'</div>';
 const list=scopedGames('tournament',g.tid),a=draftSlots.ump1,b=draftSlots.ump2, pair=a&&b&&a!==b?countPair(a,b,list,g.id):null;
 $('#appt-comparison').innerHTML='<div class="stats">'+stat('今大会のペア（今回含む）',pair===null?'—':(pair+1)+'回目')+stat('UMP 1 担当（今回含む）',a?list.filter(x=>x.id!==g.id&&onField(x,a)).length+1:'—')+stat('UMP 2 担当（今回含む）',b?list.filter(x=>x.id!==g.id&&onField(x,b)).length+1:'—')+'</div><div class="scrolltable"><table class="matrix"><tr><th>担当数（既公開→今回）</th><th>'+esc(tname(g.teamA))+'</th><th>'+esc(tname(g.teamB))+'</th><th>当日</th></tr>'+[a,b].filter(Boolean).map(id=>'<tr><th>'+esc(oname(id))+'</th>'+[g.teamA,g.teamB].map(tid=>{const n=countTeam(id,tid,list,g.id);return '<td class="'+(n>=2?'high':'')+'">'+n+' → '+(n+1)+'</td>'}).join('')+'<td>'+list.filter(x=>x.id!==g.id&&x.date===g.date&&onField(x,id)).length+' → '+(list.filter(x=>x.id!==g.id&&x.date===g.date&&onField(x,id)).length+1)+'</td></tr>').join('')+'</table></div><small>集計：確定・公開済みのアポイント。編集中の試合を除いて計算し、今回分を加算表示。連続担当は同じ大会・同じ日の前後の開始時間枠を、仮登録・公開済みを含めて判定します（担当UMを含む全役割）。</small>'}
function saveAppt(g,status){const pm=gamePM(g);if(pm&&g.slots?.to===pm&&draftSlots.to!==pm&&!gamesFor(g.tid).some(x=>x.id!==g.id&&x.date===g.date&&x.venue===g.venue&&x.slots?.to===pm))return mgNotice('コート責任者（PM）のTO配置を変更する前に、PM配置を解除してください。');if(!canEditAppointment(g))return mgNotice('担当大会のみ編集できます');if(gameHasFeedback(g))return mgNotice('ゲーム評価が作成済みのためアポイント変更はできません');const c=checks(g,draftSlots,status==='published');if(c.errors.length)return mgNotice('エラーを解消してください');if(status==='published'&&c.warnings.length&&!confirm('警告があります。確認のうえ公開しますか？'))return;if(g.status==='published'&&status==='draft'&&!confirm('公開を取り消し、仮登録に戻しますか？'))return;
 g.slots={...draftSlots};g.uniformSelection=committedUniforms(g);g.status=status;g.updated=new Date().toISOString();g.revision=(g.revision||0)+1;if(status==='published'){for(const id of new Set(Object.values(g.slots).filter(Boolean)))db().notifications.unshift({id:uid(),official:id,game:g.id,revision:g.revision,text:'アポイント公開：'+gameTitle(g),at:g.updated})}mgSave('アポイント '+stateLabel(status),gameTitle(g));renderAppointments();mgNotice(stateLabel(status)+'しました')}
// Appointment sheets: up to six games per date/venue page; original JHA logo embedded.
const appointmentJhaLogo="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJEAAABaCAYAAAC497RUAAAAAXNSR0IArs4c6QAAAAlwSFlzAAALHQAACx0BpBPQ5gAAJWNJREFUeAHtfQmcFMX1f1X33LO7XAYMKCEmoARPMEa8gnLsQTCYiMZc/0SjQRP1J+yCaPS30T/37qKJR/7+YoyaxCv6U6PsLiKiJmJiEEUxIl6o8UC5dtk5u7v+31c9PcfuTE/v9OyCxPp8Zqq66tXRVa9evffqVTVn/0EuVNd0LWP8NFevLNiuyDudZ7BNjYlC5fimLB3r8Xl+WyjdabwQYkW0tf7PdvChmuYbmMKOsYMpmibYtkjrs2cydp9eFDYPgCdP3H4Z5atZfiRjygLOmOrmBQ0hLrVDICrb4/Veh3pOcFMPEOjd6C7lUbsyAtXNp3KF/8wOxkmaYOK8UhGIylecVLI/wHgVhQbWFQIxJl6NxjpvsusPUIbTOWfT7GCcpAnDqGfr5kQLw85SVYVfVzjdWQqQdUOktfP3zqDzQ/1HIFGwtgmkmp+avwt6Eavzy9jaRq1gjnGNPlCGpoLpDhOEYH+Ltjfcawceqpn4U8YZqKs7Zxj6pYw1Gm5K2f+Xs9qL/ZzzZW46ifJiYP8SaZ/TZldOeGTFfyF9tB1MsTQsLQbTsWTauUmNA7kifomJYQdVPE2wu2Pt854uDmgPsd8jUYiNqueMf9G+G+xTgUBJnYt6W6hpy4eCO7jSFsZJosF+F1lVv94ONByqJAQ6wA6mWBqQNSqSyfnF4Jyk79fLWah64efR2Zc76Qg7GM7E9fGVc1+zgwmpymIQhio7mKJpgnVEkrFf2MH5pjUdBqS+yA7GUZrBlkZXX/6OI9giQPs1JeJqgJaxiiJ9YJ8s2MddyeT/tQMKVS8bDwT6kR2MszRxLXv8yo/sYD0evgKU1dW4AQnfi3zcudyunt6kuWpMbyrqb9hgdctx6KzvQVJy5VDGArb68t12hXDVQ1KSK6oOKel16J9+ZVdPqHb5DCBQjR2MkzS8UwNb3xhxAusExtWLO6lgL8FwMJ7XA4FcoZBg7IVIW8dtdu8QrGn5DtJPtoNxlMbZZbb6pwkXeDlT3Et+TDwTbZtzt6M2OQTaLylRuLb5B4zz4x32QUEwQzPsxd+JLUGusKUFC3CaIMRjkda5j9iBh4ceeineaYwdTLE0UCDBuGYv+RUrJE/6/keJpi0Pg4IszvOuvYsS4p7Yqvqn7DKFBon5IHUj7WCKpWEZ05JMkGqgsJOSH7NluAtnzk4Rt0VWzv9ndkw5wvsdJQopypXQCw130zkY2JjBha34G6xdehAkvwY39VBeLLk3JVbWv2JXTsijLALkADuY4mmik0d19yqIPBXtV0gUqFk8ClzQZXnes5dRYllsZf1Wu0wK85J0E7KDKZom2PauzkSjHVx46rKjQVl/bAfjKM3g13atnfehI9heAjlFIr7lqNqjhaKcxLk4FAvrENQDTTDTsM7qWGo1zH4dKy7tAmvms8CzgmdDYxy+MCQseAjpK0gzFENTkAc6d03hKAdxHHDWMzY7dQWLOKiC6RvwVTzDN5BPURnC8AXTdFXoUxlfuovzQC/7IAccbf93ZNseWz4nWLvsRCArMdSuHOq6iv11wU7bQrzq9ZAPXLEdoKxvRN7tvN62HheJttLLpnHVg31+9WLQ3HNRh6u130UbHWV9zjuQnT94giNYO6CFu1+OTY99GMfsNycFJgrgKYzJYE6Sf6uhkVGuBHUZgUjMJitsIA4zipGPyYCwIn2ZngXnF8aOabEP78OOMCadzIJJBJ8mpcLhC/3vviFjn/UPOpvKys5P5WY/U9igGS3rzLRHwiH+2Pj2K87rfOdJFRNNF1xTMQl1lWHecQ0RumpwTfOQH9M0LaB7AhEtngjrwaih7x6wTRuwe6i+4fVW7SyqNo8rhER88/i6i0AdFrpfi/PUWuYo6qzvDD6OveatdFXykYnd7Pad/8RQfOZseoCQXc4bUNKkLoyzeixnrx56YqVSMeAukNDpNgXtU0n3B0e4RiDaYZ3XudlEINB/QQQFMw8BEBaBJRuzUHB9h+obnGRctSiBpDwpSiApTyos0xG2qFQ2Nakykv8+NrHzryRvy7KpDqoL9XCEMTj63/wHHLvFU3Ei5U9Tnm7lWRTPbAsYB0q3fjIf17/V9e6lJ2i73pasAco2FDRJaGADPGAD4KumTxTJ4/HqmpHQPLpPT/rimkcz9ITONZ9f14ky+RK7tD0VMT0Yj2mbNm3SLcqUg0Qbjp40UFXDjwNDxpcNSwRbZzCxIdNZGBBukut0J1Jngnxj4HQgL3imVGdSp6aeiWdCZ5o8FPgqyUuB/P/LWxFYWjnmNrTXlfSiMuOOg7UtPxm9fj0tX8CZni5Y17RMYYoriQy4GteZ9vV467w3etZgxpDkx7l3s1uKiH686eE1S24sVE+54tNI9ASb5AkroYdQcPkQiFrJ2SGJuHb2ES+verdcjc4uJ1zbch3qcIVAGNg9elTMP3b9+mR22dlhf+2yLwGhL82OKyWMibIivrIwAlGZCvfQnp9LyU/siBi8kcrra5dGooOOCV0DBvqUPqhwWMDvXbl5Qt0jktpYJNyiPkTKQWJRrwA9TghQGclcEpOJeEhhaaqj0DNRI0hkBqS0ewLDhy9jAuah7uYsFoyi4q/KPNj4ZD43/YNl6sPobg06n8IuWLN8It7nnMIQzlKArFez9jk7nEG7g5K9v+mo6nFej/oCZloaqdwV2z+5fzbwKAbewVVlI7Qo+9/t65hPCOCrIEqUlsKkygK8UZIpno8V/+dIAsrlOUzg7vEWjOSXTN5E5hutdT5ziB7ZIstN1wMVSJYq5O7giB90KL7hUtLC6FhlkZ9PApPpqXYR70QzD5Lf1kW7XpmtsmRCIT6IVCVSNWKpQ4pLZmn+J5bL/+TrbIlEWyZMvxeJs/IB7KtxT/mGsEsGHe26eSt2vchOjX/iupz/hAKw7CeAy6vHrH80R+jyvDKhGoZb7Fufpk6AdMSaK11ZocrXPS6+IxuBLNGV9DaQYKC/AeGJccXXwb1VJiXIogxZVKk7xclIZCZlIApxRLJj9VAjtg2z1lS6ksCQJY3Fucr/HBpxboyrFZKiEOXBzyorl+JkdFFmvNkugq8S+rNX73zpWkspK5W1CigRUSRS1sInxWxaR+SFjogkM+iKkl5D9xqKlkgYui+uaJGQrociqjb69VY6HpVX2KCO9KhC+Tbqhs6r7x0w+X2sGr9VFGiroZnOp7VO80Do7EIS2ewhx87c6glf4KbFhChv8vBXN6x/dKMlqvYor7plcFgRW2iDy5UT4o9drXO/b1dGsLZ5qcK5KwM6LMcJXec/+OMLy1+3q6vcaR7wQZPKXWih8iDmh8c839qI9IJYXShvOr520efCzH9X+rnUgCF+s3X1gg1AoIIuxAUJG4MLAjhIwItGQNRsTXQDUxYfUhbJT0Dya5/TrwhEXeDBJDvCQV+UCYQPeG1C3U3cYDshhZlLBmk/aT8tR1qjfbbUPppFiokyAfZbunb+m56AK5EeNtO7ZsTebVpw5LTwjo6Ezt5m2qlsLemH0s5XvWQcZO3Z6YhSAwZbHG2b/55ddsXnbwGt89vBOEj7KNqhYYeh/x1/bfz0TiCSKzLaX83e7KmQ2xtQVrqqcn7HZnZONM+4Qskg+RTGk8QLJSCVZfMi+cIW/2Jqls39KyuMXdPIcYmda7CpnJC8ELE4xGthQuAVSAuuvamGP/+sf8g3Zdk5PBAxZiZfZIqLGemMYLtLakcmd99wTuc7q4kXAoujqUIlJbSmYBLipWgCSl6IeKJ8/JDUTPuEHtUUrTeSGQ0Eh2RGM7BfeCJXI4/M5w0az9b7Brkq5hBtD7t3+z+Yx8WK6qoB+3pmc8sHOwUkAECHB+YfEsDksc8/WvAYk4fWbGRwt3PZDx2zyj/UNQJRM+s7t1gIBGnMNGEBQwoFJ5cmLZjk2ifQCUkqlEUJLF1QRn+DNVhShPwSW0jo205OfNIGYcLcuklLYhkq9Ixv8FEvewfUZJejwd6fqFs+qSwfJaS4qdGPLj098t5GMo3JlsI0D9c8kMhgS6N5sEufhJ+9Ux/B/kswmtR3dBnagAEd+rhNm0hPBpToncOEFO+BeRzbu2ylQ0M6WwjzmF25dkMmv4POg64ss3cmJTXwTh8xL796wFduQa0Hll4zthOEeCS47s6ZUA7kNWmgsmGfPR/9scRNPUBKbBeyGthNbyhYzkmLB4Ur/ZD8CkI4SxDiT6sfX/grWzNMJyXlWd2dZCMYSGdsI/x+QSKg+HZIZ79w2jgLLlTbfBWM3lwhEIm/CYNfVlCcR2XhScsOxKC6NyEV7FZbBEJdoUofJD9Gxn0lO1pFYPpnK/mVXHgvMmI542uASGf3Ik/JoJCKklvGT/81Xh58GCSw7N18MH5SSpPkP7Uew/LxeXVg5fmMXVmQdDhszVAtftuj29ckPEedNoKYSI/GtK4w14IxTd/Whfa8zbTpIXUxRG13S7sQuyO6YTtRfLVNX0Gz3Ut+AqdYV83tk41th90qwfi/Dps8RA37P0DneXuTsb9gr6gax1YGXREhNliPs4exP1aBaVvMSX4EJEJKRFk8kRMehUSuoXr8jRF6dCu03ZgoHPtiVCkxqCSVCamtfsr/uVNhlzSiu0Rm8kYQ23LqpxlH+hAzXkqDCKuwz76s47X6kEjGTK00JiEYYcuMhjaos+2GdI/JL0lLRpLQoKkmHskLEU5OKlgzWjyS7tkVB39EWmpHTq7Ir02Y/nsE/o+jHP0ItNFbxX446FiMgWxmyTU37n6FzYx9UHL+/TKjKYVlDO+Aq4T46GkyBX549POPOt4RMHftE+wabGNjSXNn5F7OzsaSx5ZVjnGNQIclO9jphECkA0JH0YSWvtTXkHRG+2Me73buHUKzXe6DgRJYM7+QRCSpRQreCh+e6Fg90ujaSrogDEZGHySfMfM5N+4Mj7ywi6tDTGqTK4lRY+R+GVEiahh82Z5UmJ6pXQFD37hix8YLyTKRKIwK0xicbjD1P5DCFJLG8Ouu+7GksPs2bdIayRCyTC49xbdMqAODxheXqdycYoD0zyLiAdmx1A+0+Ugdm32ygwaYyDGUY+TPHXjkpDWBoXNzCirhISi0SZ+0zqNDiISXPd2ExlBoaNVmjM1BPROdx2CpaousnFtrlyNc2zQPkqntSRK7/JQmJT9d/2qkfd7zxWD7K92kRKht9PqVS18bX3cipKBvlLNyINDbgkdmHLp+rXN7i0mNFSF/1S1pDC+1QbjECQj0pF320NCK+a4RCPomqIntz7tNXjisbPcX7UMIRH2bRiKERQf/6OwB7MBHEZ6EX3kc59u4CC0HpZNMpaRGclkB1ZEkHzTJEInM/hnTfqYkqp/hjExUSnawoozVd75663fHTx9LxudE4mHnII/HxEk6w69+8OEHPseMBmqIXDqATaU45Lohsar+Vbu8IV9gEVYj9/cXGYZ7FYRdQ0tI69FrW75c62cDOBR7/IcllOc6y3tqgJ0xZCJLAqvcuNl73mSzu97qdRFS+iHeAz+LL5E7xHimNItXsiQmzD3tEC2y0SMEnVVDFpLAOJZs+PKZadu5r+I536DJyIu9Z5QLacsq2yrTKk/yPXnqofgxyc77z4y832oo2BPDko+8clMaJzgkK2A+Z53oAAztmRFstvaazpnRaQ7pJw2d1B33vPr4zsYS+aQeSGT1+ubxtWfjKpMWTM7hVlx/+JcNOII9ERjqqqpheow9+Mk6Fiwf7+iqPftE5rQ0Zq4AZMcOvIxjEmApYFo8rp1Q6mGKgkhEL/7EqEmBg4aEzwUz9xMww8f0dWf8wzuIXTDY/WGTJbteZjXxj4gLlXbTRAAkVcCsJF0NEYMd3D+EduotyiIpAGaMSQkyVChHOkqlW/ocbHrvPDX28UPQ0ySleIyBoXosRSot0+sDQ76C9zrTojzd66H6pU4KjbJ25vPBTIjvmHdh5K2n6ASrlMqg31G9TINcLpfqbMtEayeepLFV762LN5ZIYZyOty0SZRfy0uHTDvZ5lRMVrhyKpe4AdJYP7w1FGtn+QLGFziNzUvJNcwdSdiFO2g2Z5+tN6SuVntJM014Z7RHGcTB/6oFfv26P4h2VXW9vw4ow1j2x7a6v2x3/wc36mBTK//S27O7wUNydFmuf+0T3+PQz7i8KDRSQ/PjB6bgSAiAVqyKtc6pLyNovWbIZa9sKU6TublsgF4mhmpaLwAaNclGEFH91nV1sh0CstrEKyIxNYDc1EZFjD9giEIo37y9yi0CQ/FgRyc/dq7jO7Y57dV19qgDsaIOqX1OG4m4ren0vq7gaGnBXTBcoQ9zQ9Hq79ganNRP1mWcH4yQN/XJTotX+/iIn5fQljGNK1JeNCFf5GlG+qx1t0IbOSDxmK/76py4bjU3fi10SIeqK5tiqhrcoUMjBwpBOsQYLpTuKd3B/kaNy+hioKBLRxVEq952C3f5REF+T4OX/FelMPln0Xh2HDacv8mBmX4QZ587hEqdi1/eqHhW2zNznpiK8//uRaKetZr9f7y9y8zJlylsQifw1Sw9VFVytK3g1+IfUGFOAs1CVP8Jqm2+NdGhXsr/N73TTFvlFHp6j9Ox1cRjY14td4hSuacJ7uNfGA9cX4Pseewo3shEnf9TrC6c7TBHiJXw+igzx9nmXlycKVS+fDgTaAJSpAc70oBGICAGZLg5VeTYEpi3/YqlvKe9lLsMXeSAhzrG9vndSo4cpyopS22nlg3rgHzg/dqf1nM8P1VT9GF02IV9ab+J0ZuAy0NK+P9abesoB2wOJ5O3wqoLNUl50PQcifUlRlVXsxKW9N+SiL/JwtdntS5jib8Nf7MoJBiovQvpYO5hiaaiHtHJ0KwgEswKOJD+FLgZz51DR/8ZaG9a4K6X/cndDIpBixXMHEMgx3wBE+nJ4gPeXvW1yeGTlJcgDc+fSHTob4q9RZONz0RDcJtJYei1mTujA/hBtnUvWCAVdkFeQRSM2Wkt3QNS4kUzYSn6ll943OXOQKFBbcQ4Wr3G9rQovfj7D/dGO88l7mflVjuELA95cTPwN+fzXQjk6qHARxVOArF08mYSpTGHnr275MiYfUSpXDsi6IrZ6wZuuCunnzDlIBDJU0gwA31SB+6O/7rTt8l5m1zvaxS9x8tW1HAFm2rGFnk37F0cem/++TTpTFVYGyY99EI10uF4O7drZF2lpJApNa5oAhrnku1rAMmA7pLiTPFcZ7mXGjC16iZNXMNef7ASVfRsivS3v5q9rmoqJNKP429tDwEiviORnn39vpWZEfA+b6aoREGyd5C/HF3nA274cWfnsb+zqw4dbzsDSfJodjJM0HKuuh0gfKwgLyc8j8C1WR29fsBTi2p+LtNXfURhi303JIBHj01w1U4h3iuXH9Sl0NOnkYnDF0nHnnr34Kz/ZyZqKlVM0XbC1YKbvt4MLBisuxJJJR4BKdqB2wCH6GI2N5Fdy6X2fMYVEs1Q0/8hSZxNJSdFE/Gnb5tIXeTijrQBXDnU9GGub+7hdIQEx6iS8y0uQxV+ygyuWpgn9ansYSLOMHYN6HrKHK5ZqvBhta1hXDGpfTZdEmCQLj8q2lN5IcVfXyrnftcsfqm25Gkj0SzuYYmkk/uL4+Di763uLlfFZevl7QDLWCtc/56ZoWAvZqvnlF3k4m++mDsoLqn/dZwjkthfLn18uZwoXlaUWDVKuR1d1PWeXvxz3MgOBPtxblzjZvdtnaanTHjDH1NRSe0PA6nwSLu5ey/JuSsKu5gQo+1zfywwL9wV2m72B6uVTsAUToNeAuenWxMo5tvxQoK7pCzBrPcJ67cjWzlW2+28EiK2a0BcqewggMMvXhJr8JKIp/2KrGrqsMgv54ermo4TKyN6I4StJ0WI8HsEFpywZyX3eIyksna6/n+/sWaim6au44c3UmheAsYool29SIp3vLnUfHXwOD4eqZqHnbuvZqFkqbsb+Vc/43sWAF/pnpG3u7Xa5FEXFdo15zAgnL25OMPvPfuMExHXYskmrNYIHV3w3uondZVcHGxEeiNftuU+HGciZl4U8OPpU1/IgDIbrC1+00KgAgR5COV+gusCZC39d82HFPpnOfZ5pyJMx6VXVzuBpLWOja+b8O6fN9NFAxr4p41T1Pvi4CKVvneSJImqiqHhu2wzBltPH3XJhGpVw3fGkxZ2QG9/7J3z1o6ziL81qiOU5ykEgFG3SunJ4Vx8KOAsTZx2b1HRAvsJCNZXfsBCI0mkSQs9UQt28kvvZdT3qgK6gR1wfR0gkYq1XfIx6cDyiRId7doTH82yotul3MIKfTRdFheqq1qOLaJPVncMlTpjVz7grJDc3jt7PxmzNWcGBRCfJbZJc0Nwnna5ezDgS7XEPfyO0PE0Iv2ClAC9GhIJK/o1hzn9mwaV9jss0cJw7/ewwAAQ8M1zdUtMNfC8hEVqBTrDdoe7W0B6PeCF8iVH5MU5R3IzptQS93Y0y9chSNAJtiuCeAtdSXU5FUhHJf5KJE+nj3bg2rucAZwCBdj40KeNwEOlBLLO/hI1RQ+SjV48DMqX5MLz/8RlIM4RlawxCU+kJBenwdlEYbmBoWIWtisQE6/mPpfFGNqlR8oKUinHYe0iEG+JW9mziXo6hS5xa7a/v7W0LoYicBQZGqjTAa30gDJ7ZnRf8e3QapGCZ3ShRDtz6W3DRP89Qc2KSujlatjDIJjXDMSAoTv+QBunFkoZ8MbQ9SXlR2CGhUMWVmXL2IhJFdPGg1bB0g/ZiADP1ncgutrzcTVAU/nOrTPC0f4S9+L1QH0QpDgNcEWRVP7TSe/jdKBGOLw+mUx20DOJKwGvQf5OtPAhvssLSl6Yy4kdWHOq8HZcDp5EIy+kx5heGLAg7n+9E/pYMBJ9H5szyea9SolUN22CI/+dMw/ZuCF8pbWDr5sjBLVdLUpYKX7PKS+rG7aQ2wDm09LYFpCXHTC5UBM2Kh78DkrMRSHCVRWWAQHFcInGDVQ/5MJX5PrB0gIzDlXzRaOdD0VUNf8fzFhmHP3yuwlHdqEeJbuu8Boi0lfKCuPk83HtTqhxaJvvVmYy1VaXOlqJh/b6mWtVn+U9H2xvuzXouT9CToUIY6OcTqxpepoKxPNyZVcHYQHXzqVnPvQqirPdh0vHNRPvlOZQIA5/mt0Bl77UsA7LrxkniWQyfnSheITih9Y0RDNXFaVhYLARqm76H9+r38ZN6IqshXe1zXwRZ/gNQuzBJt4D7yEenargExr1U1719kxcNATf7nRRHgukrNPocJ4FJKRuzx6IkWPKIIjzRvQhGPJEnmI5GW58FT/IGsiaQ+0OU+Y9IdE+bhSAWYKB62cmgQmnFJuKHpesWbIQFh/r9YcN3XhdjS6y4vD4peOEirQ1/wXg9CCo4k55VrjSjTf2+kZuDRLJhUTE3HMIxIZe2wlRWKQ6Dcl3XY/PS4rLTMkhnR+hADuFI93xhb+BcJGSkGMaPA/IcZ8FhALOcmBmaunR4D2vGbjwR7hr4f11tc3+flTFvUFU9aT6MADDop1v8darJ6XyCKz9lrBHI3ViYokAMtjLgWtFLcAsojOJ4GHHDULqpaLQA+sFPNyZd19r6TyB8/mhvLGuo88WuaOdV6bbkC0B6Clc3/QAz8C/hmpYGAqHvs2Jk0l8Dwk0e7+VmhZZYERfmxhV+woB4mNdzQWEI5ymh6oWfxxJzhtMcQOZRobrKOlv4FCUiGNKMA/8bLXjkz5kOVnxf+j2RCLV1tc9pw4DO6cuKe5QtxA49qc/qvhR0hwvyqhtg0HwHBvobMJFdGq5recrDPX/LgdONHJJOg4K+/WIGRlxhGMbJ3X94561pGDp8QOfV3Do18FMMbFrcR53f7l4vJm1tSm9k1Zbmn6yIbB+wOeOGiYdDphkdVTZsf4QLdlJ0Zf310DwHMMPt1+cytBKDFwVZnhF/bF5aUilUrGEkF4JQfIvId2rWnZwLK55IST3Z0ZlBEayjaxfMWdfN7SH5gbrdinl8DWVE+cNhtTgTQKVLrBMu8IJXusCiDcRDRdvqH8humBVG3Y+i0tPlM04dE3UtaPYC6czKJ/21jZoxrXk2V9lf9xlKZDUQmtiluKjpxySyWnFl9zGo2LCscbq1EW+bvxmDUZNDNdKNEk90RcRZ6UcEyOBOHgVPRSLvvYVUByLOf5dNERSmZJAvu1CH4eABo8/AoGbunuTi9oJZDeMWK40QwcPU2dZzD1/kbtlQuuw/IW7tAdsPEY7WTzqhgUONt2FGHVnWNgnxGnQ137ZE7V6VjVnuHzZmkmooo8FmgpJpL+YzjWBEDYYOz4hU296PMtIuF3K4uRZ3eZgzvSMoupmfcGi0K9NZi5cVQFm0KWu6VjKXKcgwdysbFi0kxlsu+z16tsuEouU3CLMcy+2qShaaMBZIOXxHSCQrwksEhx52CQzYsE3A8+5QO20QqAgkD/GbyG798m6D5LSIz+D2oR5wjkRWo3HuPlylXkiiKDIfYkU78bEs4oYa9jDuf78mL9VwUgjB0IyLV5nM6roOLLU5s5uziS2mKN/RoRcyNJNGaYJ9BcqhEJbsj6K7lfXOZm2jEqoOHQ31MpmTaBAGNvfg5ezaRxTFd1iGF7W08jjIUPD1B75lsNZf4z1xoGLixAxls/JmZ6TN2HiVOa7r1sGsqu8vheg9EmUazAO1LaeozJgBhJoM9BiHtTwthVhgxE9hO+Xv4EXaDZH8U6xtwdtWWql+sK5lMdYbuXEKvJyBm+wfscqiW0pwD9Gb9Iw6H8Eno2ZYaeSHa5dNE1xdBLYjx84JsDEg+O2RePxK9vgV27PzmOFZarj2eDLvaADyDM1Jxz4ZzqddbrUDR6OW4BjefIIBv3eixe+RrTmEAigouVQwos5r0b6raVLAsK/gEgu4NwD3ZdJmh7n/FWslQPx5iP+d1ZZgTdNJ2Dp52nwWO4UeGxdpv/IDK72v/MyM6H0NItY650lko580HfUPD31B8bChwlB9UMTFhZJ4P9b2/Lv9MRtkG4r8QUt8KT5QvAIzp8fkgTRG1OunIX+gVkxZcnJ09eXvpIsD9QgNPewh5KpNx2UHcH8B9t/+yCYvHFPwoi3otxTmWYmqLQT6tUSg7HKKhWH3ZdQ0XQKN+p8IFG1ehBtZ7jNZAhxf4sr1VhE4m3dJrB8QiOpzg0RWe01/U2MivkluJm7JTdg3nkAdjsdAr7BEYMzidhg43wyk+pgp4msYmCtohgO7RjKv7260+gSr5UCgRuSTCGQuyeIWfI3zAXygDZtYbCYXyvdh91RXEIGAhGFW+QBGXW59gCG8E4ciyVqzh4N0+IIwDGisMw437HZaT1AR3IXjV+egPURhhwWrPL+AGmK+vBeJM3l/M97tYdht/8HK09d++ZCor1vqsnwgxwILgbDO3QMqcA6KxJhJ9ww+ZNfu4Ywu9sK9SWxioHb5afKOIDLh4HR7a4p4CfZz5L0plY+8x7DMNKasQ7OiU0FV58Fhh5HoPZliUOFDuLThXDNIMd0cbJwIUbrF5jyKOLuQ+8UpQMoBaOt/Qcd0N/yFJpDYyYxYYfVATknlefh0IhG2u9GBqT5jP8fMTPM94L8q83QNwU+x4vE1F9pasRBIRtMVNZ665tvwgL0rWirUqfDWhFR+CjJLphdU6O1I25ybKT3HmebFOVHWg8LU/0aYyqIa10TYW2eztb/Ghen5HV5rVLCmOWcDGhvzG2NtDWutHGScDzPkerTrf/DDfeLiSaTJ9+7PZcxqz6cTiYAp1guAL6i2wqafQq7syJMW45SGqT9BxkgPaSoNK/4J9JFIhCjJu8A/OJ3M2fMIp+tOx9sFODcRiDIaWgNrJynL1o3F0prmbQhSGMqN8NZS2HKRlfW/DWNZA4E8DW2WCNTfy5jVFsUKfKp8okSWg8ISo/r3zE+8aCWlfU8cbEPa+en8WPopKwDtVZqKAU1lHsz0WBpECNop75WD9PiMlQE3otzNqlvSG8VWfLYParcHy+0rOT/OPsiGscJ6Mn4+EEdSNfhd/b2MWe341FMioNPcyMo5eUV86yVpU1fUNr8BqvUlYJ8aHFl5Bs6Y3ZNOTwVAAWZYcVhCXqawMPSXMfhW9En0xequtfM+tCKK+YbgV6hc/DeoxamAHR1W2P1dEy6YZqM1fxrbTfa7+KlK6Ua1cF0zITsh/47+EOdTVed4n05KlPMKjh+kWEzQ4Dua6WL07Jx0zCk10CAC0G1p+v2UDqXoBqDSqxQGEoZFUL0152pBfA1AGpgVOPLDdZGk/Tzip6gMLD+TQkMP/Y0M7yd/6Sm2n7xPwdeIJJPNIZ/ve6BEh2CJGqF6PC9BqmnHoH6MuK9hdA/PyrwoyyANK5J+KRSUrcgHXQyvC6vKm6yu+XHkwZU8Ygr8wfgE6AmRKUums9WX784qxwzCRotXN88UKse3AOX1zefCFurVrrY5y7vDIv04mLc81j0eSstzyXaoe/y+8PyfQ4kwuHpSqwFbvJk6HtQI5+SkheF53RBoBb7oc2324HS1zlsFHiljzSA11vJ+gbNQkORxYE05KOg1GdzsvFaYTI/Bt5xrPcNIbgkOe0qzVitO+jgICh+ImfvDJ6J7zY/llNuHD59KSqToxitC4Q/KfuFaDn8S0xORkBow05h4LrvvSCqLT2w5JjjQwKeq+FlAosNBZrDrzT8EEjyFj6LdWOiaYfApdwSmLP6r4vVdBmoxDYz8SJSRQP7N2BC8B6c3brQM6hRDbMInumQbMPg7rDag7HuCtS0Hoa6TKA75z4RVwBrWuqlL1B6farMFneurmpJWOOamsEeAnEFMjk+6xffb4/8HdbDfw6I/5h4AAAAASUVORK5CYII=";
function apptUniformCell(value){return '<span class="apo-colour">'+esc(value||'—')+'</span>'}
function apptDateLabel(date){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return date||'日程未設定';
 const d=new Date(date+'T12:00:00+09:00');
 return Number.isNaN(d.getTime())?date:new Intl.DateTimeFormat('ja-JP-u-ca-japanese',{era:'long',year:'numeric',month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Tokyo'}).format(d);
}
function apptPrintGroups(list,filters={}){
 const out=new Map();
 for(const g of list){
  const date=g.date||'',venue=g.venue||'';
  if(filters.date&&date!==filters.date||filters.venue!==undefined&&filters.venue!==null&&venue!==filters.venue||!filters.includeDraft&&g.status!=='published')continue;
  const key=JSON.stringify([date,venue]);
  if(!out.has(key))out.set(key,{key,date,venue,games:[]});
  out.get(key).games.push(g);
 }
 return [...out.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.venue.localeCompare(b.venue,'ja')).map(x=>({...x,games:x.games.sort((a,b)=>(a.time||'').localeCompare(b.time||'')||String(a.number).localeCompare(String(b.number),'ja',{numeric:true}))}));
}
function apptRole(g,k,prefix=''){
 const p=official(g.slots?.[k]);
 return '<div class="apo-role">'+(p?.kana?'<span class="apo-kana">'+esc(p.kana)+'</span>':'')+'<span class="apo-name-line">'+(prefix?'<span class="apo-role-tag">'+esc(prefix)+'</span>':'')+'<span class="apo-name">'+esc(p?.name||'—')+'</span></span></div>';
}
// Optional print roles: omit unused page columns, slash unassigned rows. The original su field is SU1.
function apptOptionalRole(g,k){return g.slots?.[k]?apptRole(g,k):''}
function apptJudgeCell(g,three){
 return '<td class="apo-stack apo-jg'+(three?' apo-jg-three':'')+'"><div>'+apptRole(g,'sjg')+'</div>'+(three?'<div>'+apptOptionalRole(g,'sjg2')+'</div>':'')+'<div>'+apptRole(g,'tjg')+'</div></td>';
}
function apptJudgeHeader(three){
 return three?'<th class="apo-split-head apo-jg-head-three"><span>スコアリングJG</span><span>スコアリングJG</span><span>タイミングJG</span></th>':'<th class="apo-split-head"><span>スコアリング<br>ジャッジ</span><span>タイミング<br>ジャッジ</span></th>';
}
const apptHasSU=g=>!!(g.slots?.su||g.slots?.su2);
const apptHasVU=g=>!!g.slots?.vu;
function apptSlash(tag){
 return '<'+tag+' class="apo-unused" aria-label="該当なし"><svg class="apo-slash-line" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="100" x2="100" y2="0" stroke="#333" stroke-width="0.8" vector-effect="non-scaling-stroke"/></svg></'+tag+'>';
}
function apptOptionalHeader(hasSU,hasVU){
 if(!hasSU&&!hasVU)return '';
 if(hasSU&&hasVU)return '<th class="apo-split-head"><span>サジェスション<br>アンパイア</span><span>ビデオアンパイア</span></th>';
 return '<th class="apo-optional-heading">'+(hasSU?'サジェスション<br>アンパイア':'ビデオアンパイア')+'</th>';
}
function apptOptionalCell(g,pageSU,pageVU){
 const su=apptHasSU(g),vu=apptHasVU(g);
 if(!pageSU&&!pageVU)return '';
 if(!su&&!vu)return apptSlash('td');
 const suPeople=['su','su2'].filter(k=>g.slots?.[k]).map(k=>apptOptionalRole(g,k)).join('');
 const vuPerson=apptOptionalRole(g,'vu');
 if(su&&vu)return '<td class="apo-stack apo-optional-both"><div class="apo-su-people">'+suPeople+'</div><div class="apo-vu-person">'+vuPerson+'</div></td>';
 // Single role consumes the whole cell. A short role label disambiguates mixed-role pages.
 const label=pageSU&&pageVU?'<span class="apo-optional-tag">'+(su?'SU':'VU')+'</span>':'';
 return '<td class="apo-optional-single">'+label+'<div class="'+(su?'apo-su-people':'apo-vu-person')+'">'+(su?suPeople:vuPerson)+'</div></td>';
}
function apptPrintTeams(g,tournament){
 const a=normalizeGameUniforms(g).A.colors,b=normalizeGameUniforms(g).B.colors;
 const kind=gameKind(g,tournament),bottom=kind.includes('女子')&&!kind.includes('男子')?'スコート':kind.includes('男子')&&!kind.includes('女子')?'パンツ':'パンツ等';
 return '<div class="apo-team-grid"><strong>'+esc(teamPrintName(g.teamA))+'</strong><span class="apo-part">－</span><strong>'+esc(teamPrintName(g.teamB))+'</strong>'+[['shirt','シャツ'],['bottom',bottom],['socks','ソックス'],['gk','GK']].map(([k,label])=>apptUniformCell(a[k])+'<span class="apo-part">'+label+'</span>'+apptUniformCell(b[k])).join('')+'</div>';
}
function apptDefaultUM(group){return [...new Set(group.games.map(g=>g.slots?.um).filter(Boolean))].map(apptName).join('、')}
function apptDefaultStaff(group){const t=tour(group.games[0]?.tid||currentTid);return {pm:(()=>{const id=courtPMId(t,group.date,group.venue);return id?personLabel(official(id)):''})(),td:personLabel(official(t?.tdId)),um:apptDefaultUM(group)}}
function apptKindStage(g,t){
 const rawKind=String(gameKind(g,t)??'').trim(),kind=/^[-－ー—―−]+$/.test(rawKind)?'':rawKind,stage=String(g.stage??'').trim();
 return {kind,stage};
}
function apptKindStageHeader(games,t){
 const values=games.map(g=>apptKindStage(g,t)),hasKind=values.some(v=>v.kind),hasStage=values.some(v=>v.stage);
 return hasKind&&hasStage?'種別・ステージ':hasKind?'種別':hasStage?'ステージ':'';
}
function apptKindStageCell(g,t){
 const {kind,stage}=apptKindStage(g,t);
 return '<td class="apo-kind">'+(kind?'<span class="apo-kind-label">'+esc(kind)+'</span>':'')+(stage?'<span class="'+(kind?'apo-stage':'apo-kind-label')+'">'+esc(stage)+'</span>':'')+'</td>';
}
function buildAppointmentPrint(groups,options={}){
 const t=tour(currentTid),sheets=[];
 for(const group of groups){
  const chunks=[];for(let i=0;i<group.games.length;i+=6)chunks.push(group.games.slice(i,i+6));
  const defaults=apptDefaultStaff(group),staff={...defaults,...options.staff?.[group.key],pm:defaults.pm};
  const um=staff.um??apptDefaultUM(group);
  const multipleUM=new Set(group.games.map(g=>g.slots?.um).filter(Boolean)).size>1;
  for(const [i,games] of chunks.entries()){
   const draft=games.some(g=>g.status!=='published'),threeJudges=games.some(g=>!!g.slots?.sjg2),pageSU=games.some(apptHasSU),pageVU=games.some(apptHasVU);
   const rows=games.map(g=>'<tr class="apo-game"><td class="apo-number">'+esc(g.number)+(g.status==='published'?'':'<span class="apo-draft-cell">仮</span>')+'</td><td>'+esc(g.time||'—')+'</td>'+apptKindStageCell(g,t)+'<td class="apo-teams">'+apptPrintTeams(g,t)+'</td><td>'+apptRole(g,'to')+'</td>'+apptJudgeCell(g,threeJudges)+'<td class="apo-stack"><div>'+apptRole(g,'ump1')+'</div><div>'+apptRole(g,'ump2')+'</div></td><td class="apo-ru">'+apptRole(g,'ru')+(multipleUM?'<aside class="apo-um-line">UM：'+esc(oname(g.slots?.um))+'</aside>':'')+'</td>'+apptOptionalCell(g,pageSU,pageVU)+'</tr>').join('');
   sheets.push('<section class="appointment-sheet'+(games.length>4?' apo-compact':'')+'"><div class="apo-sheet-content"><div class="apo-header"><div class="apo-header-info"><div class="apo-heading"><h1>TO／ジャッジ／アンパイア／アポイントメントシート</h1>'+(draft?'<span class="apo-issue">（案）</span>':'')+'</div><div class="apo-tournament">大会名：'+esc(t?.name||'')+'</div></div><div class="apo-brand"><img class="apo-logo" src="'+appointmentJhaLogo+'" width="145" height="90" alt="JAPAN HOCKEY"></div><div class="apo-meta'+(String(options.organizer??'').trim()?' apo-meta-has-organizer':'')+'"><span class="apo-date">日　時：'+esc(apptDateLabel(group.date))+'</span><strong class="apo-venue-name">会　場：'+esc(group.venue||'会場未設定')+'</strong>'+(String(options.organizer??'').trim()?'<span class="apo-organizer">'+esc(String(options.organizer).trim())+'</span>':'')+'</div></div><table class="apo-table"><colgroup>'+(pageSU||pageVU?[3.5,5,6.5,29,10.5,12,12,9.5,12]:[4,5.5,7,33,12,14,14,10.5]).map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup><thead><tr><th>試合<br>No.</th><th>時間</th><th>'+esc(apptKindStageHeader(games,t))+'</th><th><div class="apo-team-head"><span>チーム名</span><span></span><span>チーム名</span></div></th><th>テクニカル<br>オフィサー</th>'+apptJudgeHeader(threeJudges)+'<th>アンパイア</th><th>リザーブ<br>アンパイア</th>'+apptOptionalHeader(pageSU,pageVU)+'</tr></thead><tbody>'+rows+'</tbody></table><div class="apo-footer'+(staff.pm?' apo-has-pm':'')+'">'+(staff.pm?'<div class="apo-signline apo-pm"><i>PM：</i><span>'+esc(staff.pm)+'</span></div>':'')+'<div class="apo-signline apo-um"><i>UM：</i>'+esc(um)+'</div><div class="apo-signline apo-td"><i>TD：</i>'+esc(staff.td||'')+'</div></div><div class="apo-page">'+(i+1)+' / '+chunks.length+'</div></div></section>');
  }
 }
 return sheets.join('');
}
function appointmentPdfName(groups,tournament=tour(currentTid)){
 const dates=[...new Set(groups.map(g=>g.date).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')).map(d=>d.replace(/-/g,'')))].sort();
 const date=dates.length?(dates.length===1?dates[0]:dates[0]+'-'+dates[dates.length-1]):'日付未設定';
 const name=String(tournament?.name||'大会名未設定').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().replace(/[. ]+$/g,'')||'大会名未設定';
 return date+'_'+name+'_アポシート';
}
function openAppointmentPrint(list){
 const box=$('#appt-print-options');box.hidden=!box.hidden;if(box.hidden)return;
 if(!list.length){box.innerHTML='<p class="notice">印刷できる試合がありません。</p>';return}
 const dates=[...new Set(list.map(g=>g.date).filter(Boolean))].sort(),venues=[...new Set(list.map(g=>g.venue||''))].sort();
 const edits=new Map();
 box.innerHTML='<fieldset class="master-fieldset"><legend>アポイントメントシート 印刷設定</legend><div class="subgrid"><label>日程<select id="apo-date"><option value="">全日程</option>'+dates.map(d=>'<option value="'+esc(d)+'">'+esc(apptDateLabel(d))+'</option>').join('')+'</select></label><label>会場<select id="apo-venue"><option value="*">全会場</option>'+venues.map((v,i)=>'<option value="'+i+'">'+esc(v||'会場未設定')+'</option>').join('')+'</select></label></div><label>協会名（任意・印刷のみ）<input id="apo-organizer" value="公益社団法人日本ホッケー協会" placeholder="〇〇ホッケー協会"></label><label class="flag"><input id="apo-draft" type="checkbox"> 仮登録を含める（案として印刷）</label><p class="muted">A4横・JHAロゴ入り・日付と会場別・1ページ最大6試合。PMは保存済みコート配置、TDは大会マスター、UMは担当試合から引用します。PMの変更はアポイントのPM配置で行ってください。UM・TDは印刷用に編集できます。</p><div id="apo-footer-fields"></div><p class="muted" id="apo-pdf-name" aria-live="polite"></p><div class="formactions"><button id="apo-cancel">閉じる</button><button class="primary" id="apo-run-print">印刷／PDFへ</button></div></fieldset>';
 const filtered=()=>apptPrintGroups(list,{date:$('#apo-date').value,venue:$('#apo-venue').value==='*'?null:venues[Number($('#apo-venue').value)],includeDraft:$('#apo-draft').checked});
 let prior=[];
 const remember=()=>{prior.forEach((g,i)=>{const um=$('#apo-um-'+i),td=$('#apo-td-'+i);if(um&&td)edits.set(g.key,{um:um.value,td:td.value})})};
 const render=()=>{remember();prior=filtered();$('#apo-footer-fields').innerHTML=prior.length?prior.map((g,i)=>{const v={...apptDefaultStaff(g),...edits.get(g.key)};return '<div class="listrow"><strong>'+esc(apptDateLabel(g.date)+' ／ '+(g.venue||'会場未設定'))+'（'+g.games.length+'試合）</strong><div class="subgrid">'+'<label>コート担当PM（保存済み）<div class="court-pm-readonly">'+esc(v.pm||'未設定')+'</div></label>'+inputField('apo-um-'+i,'UM',v.um??'')+inputField('apo-td-'+i,'TD',v.td||'')+'</div></div>'}).join(''):'<p class="notice">条件に合う試合がありません。</p>';$('#apo-run-print').disabled=!prior.length;$('#apo-pdf-name').textContent=prior.length?'PDFファイル名：'+appointmentPdfName(prior)+'.pdf':''};
 for(const id of ['apo-date','apo-venue','apo-draft'])$('#'+id).onchange=render;
 $('#apo-cancel').onclick=()=>{box.hidden=true};
 $('#apo-run-print').onclick=()=>{if(window.cloudPending?.())return mgNotice('クラウド保存済みを確認してから印刷してください');remember();const groups=filtered();if(!groups.length)return mgNotice('印刷対象の試合がありません');printContent(buildAppointmentPrint(groups,{organizer:$('#apo-organizer').value,staff:Object.fromEntries(edits)}),true,appointmentPdfName(groups))};
 render();
}
let appointmentPrintRestore=null;
function setPrintFormat(appointment){if(appointmentPrintRestore)appointmentPrintRestore();const el=$('#print-report');el.classList.toggle('appointment-print',appointment);$('#print-page-style').textContent=appointment?'@page { size: A4 landscape; margin: 0; }':''}

// Replicate print-only rules in an off-screen frame at the physical paper width,
// so long names can be fitted before the browser opens its own print preview.
function appointmentFitScale(height,width,availableHeight,availableWidth){
 if(!(height>0&&width>0&&availableHeight>0&&availableWidth>0))return null;
 return Math.floor(Math.min(1,availableHeight/height,availableWidth/width)*1000)/1000;
}
function fitAppointmentSheets(report){
 const sheets=[...report.querySelectorAll('.appointment-sheet')];
 if(!sheets.length||!document.createElement)return;
 let frame;
 try{
  const rules=[];
  for(const sheet of Array.from(document.styleSheets)){
   let list;try{list=sheet.cssRules}catch(_){continue}
   for(const rule of Array.from(list||[])){
    if(rule.media&&/^print$/i.test(rule.media.mediaText.trim())){
     for(const child of Array.from(rule.cssRules||[]))rules.push(child.cssText);
    }else if(!/^@page\b/i.test(rule.cssText))rules.push(rule.cssText);
   }
  }
  if(!rules.length)return;
  frame=document.createElement('iframe');frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
  frame.style.cssText='position:fixed;left:-10000px;top:0;width:297mm;height:210mm;border:0;visibility:hidden;pointer-events:none';
  document.body.appendChild(frame);
  const doc=frame.contentDocument;if(!doc)return;
  doc.open();doc.write('<!doctype html><html lang="ja"><head><meta charset="utf-8"></head><body></body></html>');doc.close();
  const style=doc.createElement('style');style.textContent=rules.join('\n')+'\nhtml,body{overflow:hidden!important;width:100%!important;margin:0!important;padding:0!important}';doc.head.appendChild(style);
  const main=doc.createElement('main');main.id='cloud-app';const clone=doc.importNode(report,true);
  clone.style.display='block';main.appendChild(clone);doc.body.appendChild(main);
  const pxPerMm=96/25.4;
  [...clone.querySelectorAll('.appointment-sheet')].forEach((sheet,i)=>{
   const inner=sheet.querySelector('.apo-sheet-content');if(!inner)return;
   sheet.style.setProperty('--apo-print-scale','1');
   const computed=doc.defaultView.getComputedStyle(sheet),availableHeight=sheet.clientHeight-parseFloat(computed.paddingTop)-parseFloat(computed.paddingBottom)-2*pxPerMm;
   const availableWidth=sheet.clientWidth-parseFloat(computed.paddingLeft)-parseFloat(computed.paddingRight);
   const rect=inner.getBoundingClientRect(),scale=appointmentFitScale(Math.max(rect.height,inner.scrollHeight),Math.max(rect.width,inner.scrollWidth),availableHeight,availableWidth);
   if(scale!==null&&scale>0)sheets[i].style.setProperty('--apo-print-scale',String(scale));
  });
 }catch(error){console.warn('Appointment fit fallback:',error)}
 finally{frame?.remove()}
}
function printContent(content,appointment=false,pdfName=''){
 setPrintFormat(appointment);const report=$('#print-report');report.innerHTML=content;
 const startPrint=()=>{
  if(appointment)fitAppointmentSheets(report);
  if(appointment&&pdfName){
   const priorTitle=document.title;
   const restore=()=>{document.title=priorTitle;window.removeEventListener('afterprint',restore);if(appointmentPrintRestore===restore)appointmentPrintRestore=null};
   appointmentPrintRestore=restore;document.title=pdfName;window.addEventListener('afterprint',restore,{once:true});
   try{window.print()}catch(error){restore();throw error}
  }else window.print();
 };
 if(appointment){const logos=[...report.querySelectorAll('.apo-logo')];if(logos.some(img=>!img.complete||!img.naturalWidth)&&logos.every(img=>typeof img.decode==='function')){Promise.allSettled(logos.map(img=>img.decode())).then(startPrint);return}}
 startPrint();
}
function reportFor(tid,id){return db().tournamentReports.find(r=>r.tid===tid&&r.official===id)}
function goalFor(tid,id){return db().tournamentGoals.find(r=>r.tid===tid&&r.official===id)}
function previousTournamentGoal(tid,id){
 const current=tour(tid);if(!current)return null;
 return db().tournamentGoals.filter(r=>r.official===id&&r.tid!==tid&&String(r.goal||'').trim()&&tour(r.tid)?.start&&tour(r.tid).start<=current.start)
 .sort((a,b)=>String(tour(b.tid).start).localeCompare(String(tour(a.tid).start))||String(b.updated||'').localeCompare(String(a.updated||'')))[0]||null;
}
function goalLocked(tid,id){return ['submitted','approved','published'].includes(reportFor(tid,id)?.status)}
function goalContent(tid,id){const r=goalFor(tid,id);return r?'<div class="goal-detail"><strong>目標</strong><p class="goal-text">'+esc(r.goal||'未入力')+'</p><strong>課題</strong><p class="goal-text">'+esc(r.challenge||'未入力')+'</p><small class="muted">本人登録：'+esc((r.updated||'').slice(0,10))+'</small></div>':'<p class="muted">本人による課題・目標はまだ登録されていません。</p>'}
function goalReviewPanel(tid,id){return '<div class="panel"><div class="sectionhead"><h2>大会前の課題・目標（本人入力）</h2>'+badge(goalFor(tid,id)?'登録済み':'未登録',goalFor(tid,id)?'ok':'warn')+'</div><p class="muted">本人が入力した内容を自動表示しています。UMによる入力・転記は不要です。</p>'+goalContent(tid,id)+'</div>'}
function storeTournamentGoal(tid,id,challenge,goal){
 if(mode!=='umpire'||actor!==id||!official(id)?.active||!hasRole(official(id),'UMP')||!tour(tid)||tour(tid).canSubmitGoal===false||goalLocked(tid,id))return false;
 challenge=challenge.trim();goal=goal.trim();if(!challenge||!goal)return false;
 let r=goalFor(tid,id);const value={tid,official:id,challenge,goal,updated:new Date().toISOString()};if(r)Object.assign(r,value);else db().tournamentGoals.push({id:uid(),...value});mgSave('大会前の課題・目標を登録',tourname(tid));return true;
}
function renderTournamentGoals(){
 const el=$('#tournament-goals'),p=official(actor),t=tour(currentTid);
 if(mode!=='umpire'||!p||!hasRole(p,'UMP')||!p.active||!t){el.innerHTML='<div class="panel">アンパイア本人モードで大会を選択してください。</div>';return}
 const r=goalFor(t.id,p.id),locked=goalLocked(t.id,p.id)||t.canSubmitGoal===false,previous=!r&&!locked?previousTournamentGoal(t.id,p.id):null;
 el.innerHTML='<div class="panel"><div class="sectionhead"><h2>大会前の課題・目標</h2>'+badge(r?'登録済み':'未登録',r?'ok':'warn')+'</div><h3>'+esc(t.name)+'</h3><p class="muted">'+esc(t.start+' ～ '+t.end)+' / '+esc(p.name)+'</p><p>大会前に将来の目標と今大会で取り組む課題を登録してください。登録内容はUMの大会総合評価画面に自動反映されます。</p>'+(locked?goalContent(t.id,p.id)+'<p class="notice">この大会の課題・目標は閲覧のみ可能です（大会評価の提出済み、または参加登録の終了）。</p>':'<label>目標<textarea id="goal-target" rows="6" placeholder="将来的にどのようなアンパイアになりたいかを記入してください。その姿を実現したい時期も明示してください。（長期目標でも中期目標でも可）">'+esc(r?.goal??previous?.goal??'')+'</textarea></label>'+(previous?'<p class="muted">前回の目標（'+esc(tourname(previous.tid))+'）を引き継いでいます。必要に応じて修正してください。</p>':'')+'<label>課題<textarea id="goal-challenge" rows="6" placeholder="目標とするアンパイアに至るために、今大会で取り組みたい課題を記入してください。なるべく具体的に、２つ以内に絞ってください。">'+esc(r?.challenge||'')+'</textarea></label><div class="formactions"><button id="goal-save" class="primary">'+(r?'更新して保存':'登録する')+'</button></div>'+(r?'<p class="muted">最終登録：'+esc((r.updated||'').slice(0,10))+'</p>':''))+'</div>';
 if(!locked)$('#goal-save').onclick=()=>{if(!storeTournamentGoal(t.id,p.id,$('#goal-challenge').value,$('#goal-target').value))return mgNotice('課題・目標の両方を入力してください。');renderTournamentGoals();mgNotice('課題・目標を登録しました')};
}
function linkedFor(tid,id){return state.matches.filter(m=>m.appointmentId&&game(m.appointmentId)?.tid===tid&&m.officialIds?.includes(id)&&m.status==='complete')}
function reportPersonData(m,id){return m.people[m.officialIds.indexOf(id)]}
function scoreFor(p){return calc(p)}
function avg(nums){return nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:null}
function repScoreOptions(value){return '<option value="">未評価</option>'+scoreOptions.map(s=>'<option value="'+s+'" '+(String(value)===s?'selected':'')+'>'+s+'点</option>').join('')}
function mayReview(p){if(p===actor)return false;return gamesFor().some(g=>g.slots.um===actor&&onField(g,p))||((tour(currentTid)?.ums||[]).includes(actor)&&((tour(currentTid)?.participants||[]).includes(p)||gamesFor().some(g=>g.status==='published'&&Object.values(g.slots).includes(p))))}
// Evaluators are the actual jointly responsible UMs; the legacy um field
// remains the server-assigned report writer. Do not infer evaluators from all game UMs.
function reportEvaluatorIds(r){
 const ids=Array.isArray(r?.evaluationUmIds)?r.evaluationUmIds:r?.um?[r.um]:[];
 return [...new Set(ids.filter(id=>typeof id==='string'&&id))];
}
function reportEvaluatorLabel(id){return tournamentMasterPerson(id)?.name||'氏名不明（競技役員マスター未登録）'}
function reportEvaluatorChoices(tid,personId,r){
 const saved=reportEvaluatorIds(r);
 const ids=[...new Set([...(tour(tid)?.ums||[]),...gamesFor(tid).map(g=>g.slots?.um).filter(Boolean),...saved])];
 return ids.filter(id=>id!==personId&&(saved.includes(id)||(tournamentMasterPerson(id)?.active&&hasRole(tournamentMasterPerson(id),'UM'))));
}
function reportEvaluatorField(tid,personId,r,canEdit){
 if(!canEdit)return '<p><strong>担当UM：</strong>'+esc(promotionEvaluatorName(r))+'</p>';
 const ids=reportEvaluatorChoices(tid,personId,r);
 const selected=r?reportEvaluatorIds(r):ids.includes(actor)?[actor]:[];
 return '<fieldset class="master-fieldset"><legend>大会総合評価の担当UM（複数選択可）</legend><p class="muted">実際に総合評価を担当したUMを選択してください。提出時は1名以上必須です。</p><div class="relation-grid">'+ids.map(id=>'<label class="relation-item"><input type="checkbox" data-report-evaluator value="'+esc(id)+'" '+(selected.includes(id)?'checked':'')+'> '+esc(reportEvaluatorLabel(id))+'</label>').join('')+'</div>'+(ids.length?'':'<p class="muted">大会に担当UMを登録してください。</p>')+'</fieldset>';
}
function renderTournamentReview(){const people=allUmp().filter(p=>mode!=='um'||mayReview(p.id));if(!people.length){$('#tournament-review').innerHTML='<div class="panel"><h2>大会総合フィードバック</h2><p>担当アンパイアがいません。</p></div>';return}if(!people.some(p=>p.id===reportPerson))reportPerson=people[0].id;let r=reportFor(currentTid,reportPerson);const linked=linkedFor(currentTid,reportPerson).filter(m=>mode!=='um'||window.visibleMatch(m)), values=linked.map(m=>reportPersonData(m,reportPerson)), canEdit=!r||!['submitted','approved','published'].includes(r.status);
 const p=r||emptyPerson();$('#tournament-review').innerHTML='<div class="panel"><h2>大会総合フィードバック</h2>'+selectField('report-person','対象アンパイア',people,reportPerson)+reportEvaluatorField(currentTid,reportPerson,r,canEdit)+'<div class="stats" style="margin-top:12px">'+stat('評価済み試合',linked.length)+stat('ゲーム総合評価平均',avg(values.map(x=>Number(x.overall)))?.toFixed(1)??'—')+stat('状態',r?stateLabel(r.status):'未作成')+'</div></div>'+goalReviewPanel(currentTid,reportPerson)+sharedNotesPanel(currentTid,reportPerson)+'<div class="panel"><h2>ゲーム別フィードバックを参照</h2>'+linked.map(m=>{const p=reportPersonData(m,reportPerson);return '<details class="review-q"><summary>'+esc(label(m))+' / '+esc(p.overall)+'点</summary><p>良かった点：'+esc(p.good)+'</p><p>改善点：'+esc(p.improve)+'</p><p>所見：'+esc(p.summary)+'</p>'+p.events.map(e=>eventHTML(e)).join('')+'</details>'}).join('')+(linked.length?'':'<p class="muted">提出済みゲーム評価がありません。</p>')+'</div><div class="panel"><h2>大会評価（8項目）</h2>'+criteria.map(([k,l,w])=>'<label class="rating"><div><strong>'+l+' '+w+'%</strong><small>ゲーム平均：'+(avg(values.filter(p=>p.ratings[k]!==undefined&&p.ratings[k]!=='').map(p=>Number(p.ratings[k])))?.toFixed(1)??'—')+'</small></div><select data-trrating="'+k+'" '+(!canEdit?'disabled':'')+'>'+repScoreOptions(p.ratings[k])+'</select></label>').join('')+'<div class="scorebox"><span>加重総合点</span><strong class="score" id="tr-score">—</strong></div><label class="rating"><strong>総合評価（手動）</strong><select id="tr-overall" '+(!canEdit?'disabled':'')+'>'+repScoreOptions(p.overall)+'</select></label>'+[['good','良かった点'],['improve','改善点・次の目標'],['summary','総合所見']].map(([k,l])=>'<label>'+l+'<textarea id="tr-'+k+'" rows="3" '+(!canEdit?'disabled':'')+'>'+esc(p[k])+'</textarea></label>').join('')+(r?.returnReason?'<p class="notice">差戻し理由：'+esc(r.returnReason)+'</p>':'')+(canEdit?'<div class="formactions"><button id="tr-save">下書き保存</button><button id="tr-submit" class="primary">審判部長へ提出</button></div>':'<p class="notice">提出済みまたは公開済みです。修正は差戻し後に行えます。</p>')+'</div>';
 $('#report-person').onchange=e=>{reportPerson=e.target.value;renderTournamentReview()};const ratings=()=>Object.fromEntries($$('[data-trrating]').map(el=>[el.dataset.trrating,el.value]));const display=()=>{$('#tr-score').textContent=calc({ratings:ratings()})?.toFixed(1)??'—'};$$('[data-trrating]').forEach(el=>el.onchange=display);display();
 if(canEdit){const save=status=>{const evaluationUmIds=$$('[data-report-evaluator]:checked').map(el=>el.value);if(status==='submitted'&&!evaluationUmIds.length)return mgNotice('大会総合評価の担当UMを1名以上選択してください');if(evaluationUmIds.some(id=>!reportEvaluatorChoices(currentTid,reportPerson,r).includes(id)))return mgNotice('大会総合評価の担当UMを確認してください');const p={id:r?.id||uid(),tid:currentTid,official:reportPerson,um:actor||null,evaluationUmIds,ratings:ratings(),overall:$('#tr-overall').value,good:$('#tr-good').value,improve:$('#tr-improve').value,summary:$('#tr-summary').value,status,updated:new Date().toISOString()};if(status==='submitted'&&(calc(p)===null||!scoreOptions.includes(p.overall)))return mgNotice('全評価項目と総合評価を入力してください');if(mode==='um'&&!mayReview(reportPerson))return mgNotice('担当したアンパイアのみ大会評価を作成できます');if(r)Object.assign(r,p);else db().tournamentReports.push(p);mgSave('大会評価 '+stateLabel(status),oname(reportPerson));renderTournamentReview();mgNotice('保存しました')};$('#tr-save').onclick=()=>save('draft');$('#tr-submit').onclick=()=>save('submitted')}}
function personSummary(p){return '<div class="review-q"><strong>総合評価：'+esc(p.overall===''?'未評価':p.overall+'点')+'</strong><p>加重総合点：'+(calc(p)?.toFixed(1)??'—')+'</p>'+criteria.map(([k,l])=>'<div class="muted">'+esc(l)+'：'+esc(p.ratings[k]??'—')+'</div>').join('')+'<p>良かった点：'+esc(p.good)+'</p><p>改善点：'+esc(p.improve)+'</p><p>総合所見：'+esc(p.summary)+'</p></div>'}
// Only selected diagrams and their match time are projected; private memo text stays private.
function selectedCourtDiagrams(p){
 return (Array.isArray(p?.events)?p.events:[]).flatMap(e=>{
  const items=e.courtPublic===true?courtItems(e.courtDiagram):[];
  return items.length&&Number.isInteger(e.q)&&e.q>=0&&e.q<4&&(eventHasTime(e)||e.remaining===null&&e.category==='コート図')?[{q:e.q,remaining:e.remaining,diagram:{v:1,items,view:e.courtDiagram.view||'full'},comment:String(e.courtComment||'').slice(0,1000)}]:[];
 }).sort((a,b)=>a.q-b.q||eventOrder(a,b));
}
function publicCourtDiagramsHtml(diagrams){
 const list=(Array.isArray(diagrams)?diagrams:[]).filter(d=>Number.isInteger(d?.q)&&d.q>=0&&d.q<4&&(eventHasTime(d)||d.remaining===null)&&courtItems(d.diagram).length);
 return list.length?'<div class="published-court-diagrams"><h4>UMからのコート図</h4>'+list.map(d=>'<div class="court-public-item"><strong>'+esc(eventTimeLabel(d))+'</strong>'+courtPreview(d.diagram)+(d.comment?'<p class="court-comment">'+esc(d.comment)+'</p>':'')+'</div>').join('')+'</div>':'';
}
function gameReviewItems(tid,id){
 return linkedFor(tid,id).filter(m=>['submitted','approved','published'].includes(m.approval)).map(m=>{const g=game(m.appointmentId),p=reportPersonData(m,id);return {number:g?.number||m.meta.number,date:g?.date||m.meta.date,venue:g?.venue||m.meta.venue,teamA:m.meta.teamA,teamB:m.meta.teamB,person:{ratings:{...p.ratings},overall:p.overall,good:p.good,improve:p.improve,summary:p.summary},courtDiagrams:selectedCourtDiagrams(p)}});
}
function tournamentGameReviewsHtml(reviews){
 const list=Array.isArray(reviews)?reviews:[];
 return '<h3>ゲーム別評価</h3>'+list.map(x=>'<details class="review-q"><summary>'+esc('Game '+(x.number||'')+' / '+(x.person?.overall||'未評価')+(x.person?.overall?'点':''))+'</summary><p class="muted">'+esc([x.date,x.venue,[x.teamA,x.teamB].filter(Boolean).join(' vs ')].filter(Boolean).join(' / '))+'</p>'+personSummary(x.person||emptyPerson())+publicCourtDiagramsHtml(x.courtDiagrams)+'</details>').join('')+(list.length?'':'<p class="muted">対象のゲーム別評価はありません。</p>');
}
function renderApproval(){const items=[...state.matches.filter(m=>['submitted','approved','published'].includes(m.approval)).map(m=>({kind:'game',id:m.id,label:'試合：'+label(m),status:m.approval,body:m.people.map((p,i)=>'<h3>'+esc(m.meta[i?'umpB':'umpA'])+'</h3>'+personSummary(p)).join('')})),...db().tournamentReports.filter(r=>['submitted','approved','published'].includes(r.status)).map(r=>({kind:'tournament',id:r.id,label:'大会：'+tourname(r.tid)+' / '+oname(r.official),status:r.status,body:'<p><strong>担当UM：</strong>'+esc(promotionEvaluatorName(r))+'</p><h3>大会前の課題・目標（本人入力）</h3>'+goalContent(r.tid,r.official)+personSummary(r)+tournamentGameReviewsHtml(Array.isArray(r.gameReviews)?r.gameReviews:gameReviewItems(r.tid,r.official))}))];$('#approval').innerHTML='<div class="panel"><h2>承認・公開管理</h2><p class="muted">提出 → 承認 → 公開。本人には大会総合評価の公開後、承認時点のゲーム別評価もまとめて表示されます。大会評価の承認前にゲーム別評価も確認してください。</p>'+items.map(x=>'<div class="listrow"><h3>'+esc(x.label)+' '+badge(stateLabel(x.status),x.status==='published'?'ok':'warn')+'</h3><details><summary>評価内容を確認</summary>'+x.body+'</details>'+(mode==='chief'?'<div class="row wrap">'+(x.status==='submitted'?'<button data-approve="'+x.kind+'/'+x.id+'">承認</button>':'')+(x.status==='approved'?'<button data-publish-report="'+x.kind+'/'+x.id+'" class="primary">本人に公開</button>':'')+'<button data-return="'+x.kind+'/'+x.id+'">差戻し</button></div>':'')+'</div>').join('')+(items.length?'':'<p class="muted">提出された評価がありません。</p>')+'</div>';
 for(const [selector,status] of [['[data-approve]','approved'],['[data-publish-report]','published'],['[data-return]','returned']])$$(selector).forEach(b=>b.onclick=()=>{if(mode!=='chief')return;const [kind,id]=(b.getAttribute(selector.slice(1,-1))).split('/');const r=kind==='game'?state.matches.find(m=>m.id===id):db().tournamentReports.find(r=>r.id===id);if(!r)return;if(status==='returned'){const reason=prompt('差戻し理由を入力してください');if(reason===null)return;r.returnReason=reason;if(kind==='game')r.status='draft'}if(kind==='game')r.approval=status;else{if(status==='approved'||status==='published'&&!Array.isArray(r.gameReviews))r.gameReviews=gameReviewItems(r.tid,r.official);if(status==='returned')delete r.gameReviews;r.status=status}mgSave('評価 '+stateLabel(status),id);renderApproval();mgNotice(stateLabel(status)+'しました')})}
// Compare only this person's previously published tournament reports.
// Use unweighted 0–100 item scores; incomplete evaluations are never treated as zero.
const radarAxisLabels={
 rules:['ルール・判定'],control:['マネジメント','コントロール'],
 flow:['フロー・','タイミング'],presentation:['プレゼン','テーション'],
 professional:['プロ意識・','パフォーマンス','マインド'],
 communication:['コミュニケーション','関係構築'],teamwork:['チームワーク'],
 fitness:['フィジカル','フィットネス']
};
function radarScores(report){
 const values=criteria.map(([key])=>{
  const raw=report?.ratings?.[key];
  if(raw===null||raw===undefined||typeof raw!=='number'&&typeof raw!=='string'||String(raw).trim()==='')return null;
  const n=Number(raw);return Number.isFinite(n)&&n>=0&&n<=100?n:null;
 });
 return values.every(v=>v!==null)?values:null;
}
function radarHistory(report,reports){
 const start=(report.archiveTournament||tour(report.tid))?.start;
 if(!start)return [];
 return reports.filter(r=>r.status==='published'&&r.official===report.official&&r.tid!==report.tid&&(r.archiveTournament||tour(r.tid))?.end&&(r.archiveTournament||tour(r.tid)).end<start&&radarScores(r))
  .sort((a,b)=>String((b.archiveTournament||tour(b.tid)).end).localeCompare(String((a.archiveTournament||tour(a.tid)).end))||String((b.archiveTournament||tour(b.tid)).start||'').localeCompare(String((a.archiveTournament||tour(a.tid)).start||''))||String(b.tid).localeCompare(String(a.tid)));
}
function radarComparison(history,kind){
 if(!history.length)return null;
 if(kind==='average'){
  const scoreRows=history.map(radarScores);
  return {label:'過去平均（'+history.length+'大会）',values:criteria.map((_,i)=>scoreRows.reduce((sum,values)=>sum+values[i],0)/scoreRows.length)};
 }
 return {label:'前回：'+(history[0].archiveTournament?.name||tourname(history[0].tid)),values:radarScores(history[0])};
}
function radarChartSvg(current,comparison){
 const cx=260,cy=212,radius=125,n=criteria.length;
 const point=(i,value)=>{const a=-Math.PI/2+2*Math.PI*i/n;return [cx+radius*value/100*Math.cos(a),cy+radius*value/100*Math.sin(a)]};
 const points=values=>values.map((v,i)=>point(i,v).map(x=>x.toFixed(2)).join(',')).join(' ');
 const axes=criteria.map(([key,label],i)=>{
  const [x,y]=point(i,100),[lx,ly]=point(i,122);
  const anchor=lx>cx+8?'start':lx<cx-8?'end':'middle';
  const lines=radarAxisLabels[key]||[label];
  return '<line class="radar-axis" x1="'+cx+'" y1="'+cy+'" x2="'+x+'" y2="'+y+'"/>'+
   '<text class="radar-label" x="'+lx+'" y="'+(ly-(lines.length-1)*8)+'" text-anchor="'+anchor+'">'+lines.map((line,j)=>'<tspan x="'+lx+'" dy="'+(j?16:0)+'">'+esc(line)+'</tspan>').join('')+'</text>';
 }).join('');
 const rings=[20,40,60,80,100].map(v=>'<polygon class="radar-grid" points="'+points(Array(n).fill(v))+'"/><text class="radar-tick" x="'+(cx+5)+'" y="'+(cy-radius*v/100+13)+'">'+v+'</text>').join('');
 return '<svg class="radar-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 424" role="img" aria-label="大会総合評価の8項目レーダーチャート">'+rings+axes+
  (comparison?'<polygon class="radar-previous" points="'+points(comparison.values)+'"/>':'')+
  '<polygon class="radar-current" points="'+points(current)+'"/>'+
  current.map((v,i)=>{const [x,y]=point(i,v);return '<circle class="radar-dot" cx="'+x+'" cy="'+y+'" r="3.2"><title>'+esc(criteria[i][1]+' '+v+'点')+'</title></circle>'}).join('')+'</svg>';
}
function radarContents(report,history,kind){
 const values=radarScores(report);
 if(!values)return '<p class="muted">8項目の評価点がそろっていないため、グラフは表示できません。</p>';
 const comparison=radarComparison(history,kind);
 const num=v=>Number.isInteger(v)?String(v):v.toFixed(1);
 const delta=v=>Math.abs(v)<0.05?'0':(v>0?'+':'')+num(v);
 return '<div class="radar-legend"><span><i class="radar-line current"></i>今回</span>'+
  (comparison?'<span><i class="radar-line previous"></i>'+esc(comparison.label)+'</span>':'')+'</div>'+
  radarChartSvg(values,comparison)+
  (!comparison?'<p class="muted">比較できる過去の公開評価はありません。今回の評価のみ表示します。</p>':'')+
  '<div class="scrolltable"><table class="radar-table"><thead><tr><th scope="col">評価項目</th><th scope="col">今回</th>'+(comparison?'<th scope="col">比較</th><th scope="col">差</th>':'')+'</tr></thead><tbody>'+
  criteria.map(([key,label],i)=>{const base=comparison?.values[i],d=base===undefined?null:values[i]-base;return '<tr><th scope="row">'+esc(label)+'</th><td>'+num(values[i])+'</td>'+(comparison?'<td>'+num(base)+'</td><td class="'+(d>0.05?'radar-gain':d< -0.05?'radar-loss':'')+'">'+delta(d)+'</td>':'')+'</tr>'}).join('')+
  '</tbody></table></div><p class="muted">各項目0〜100点（配点による重み付け前）。比較対象は当該大会の開始前に終了した、8項目がそろった本人の公開済み大会評価です。過去平均は各大会を同じ比重で集計します。</p>';
}
function tournamentRadarHtml(report,reports,index){
 const history=radarHistory(report,reports),valid=!!radarScores(report);
 return '<section class="radar-panel"><h4>評価項目別の成長</h4>'+
  (valid&&history.length?'<label class="radar-select">比較対象<select data-radar-compare="'+index+'"><option value="previous">前回の大会</option><option value="average">これまでの平均（'+history.length+'大会）</option></select></label>':'')+
  '<div id="radar-result-'+index+'">'+radarContents(report,history,'previous')+'</div></section>';
}
function renderMyPage(){
 if(!['umpire','admin'].includes(mode)){
  const p=official(actor),label=mode==='chief'?'審判部長':mode==='um'?'UM':directorAccess?'競技部長・競技役員':'競技役員';
  $('#mypage').innerHTML='<div class="panel"><h2>マイページ</h2><h3>'+esc(p?.name||label)+'</h3><p class="muted">'+esc(label)+'</p></div>';
  if(mode==='um'){const mount=document.createElement('div');mount.id='um-evaluation-archive';$('#mypage').append(mount);renderUmEvaluationArchive()}
  manualMount();return;
 }
 // Admin may preview the same restricted view; umpire mode can only select their own record.
 const p=mode==='umpire'?official(actor):allUmp().find(x=>x.id===analyticsPerson)||allUmp()[0];
 if(!p){$('#mypage').innerHTML='<div class="panel"><h2>マイページ</h2><p>アンパイアが登録されていません。</p></div>';manualMount();return}
 const goals=db().tournamentGoals.filter(r=>r.official===p.id).sort((a,b)=>String(tour(b.tid)?.start||'').localeCompare(String(tour(a.tid)?.start||'')));
 const reports=db().tournamentReports.filter(r=>r.official===p.id&&r.status==='published').sort((a,b)=>String(tour(b.tid)?.start||'').localeCompare(String(tour(a.tid)?.start||'')));
 const current=mode==='umpire'?tour(currentTid):null;
 const info=mode==='umpire'&&current?'<div class="formactions"><button id="mypage-goals" class="primary">目標・課題を入力・確認</button></div><p class="muted">'+esc(current.name)+'：'+(goalFor(current.id,p.id)?'登録済み':'未登録')+'</p>':'';
 $('#mypage').innerHTML='<div class="panel"><h2>マイページ</h2>'+(mode!=='umpire'?selectField('mypage-person','閲覧対象',allUmp(),p.id):'')+'<h3>'+esc(p.name)+' / '+esc(roleGrade(p,'UMP'))+'級</h3></div>'
 +'<div class="panel"><h2>公開済み大会総合評価</h2><p class="muted">審判部長が公開した大会総合評価と、承認時点のゲーム別評価を確認できます。</p>'+reports.map((r,i)=>'<details class="review-q"'+(i===0?' open':'')+'><summary>'+esc(tourname(r.tid))+' / '+esc(r.overall)+'点</summary><h3>大会総合評価</h3>'+tournamentRadarHtml(r,reports,i)+personSummary(r)+tournamentGameReviewsHtml(r.gameReviews)+'<h3>大会前の目標・課題</h3>'+goalContent(r.tid,p.id)+'</details>').join('')+(reports.length?'':'<p class="muted">公開済み大会評価はありません。</p>')+'</div>'
 +'<div class="panel"><h2>提出した目標・課題</h2>'+info+goals.map(r=>'<details class="review-q"><summary>'+esc(tourname(r.tid))+'</summary>'+goalContent(r.tid,p.id)+'</details>').join('')+(goals.length?'':'<p class="muted">登録済みの目標・課題はありません。</p>')+'</div>';
 $$('[data-radar-compare]').forEach(el=>el.onchange=()=>{
  const i=Number(el.dataset.radarCompare),r=reports[i];if(!r)return;
  $('#radar-result-'+i).innerHTML=radarContents(r,radarHistory(r,reports),el.value);
 });
 if(mode==='umpire'&&current){const b=document.createElement('button');b.textContent='大会配付資料';b.onclick=()=>show('tournament-documents');$('#mypage').prepend(b)}
 if(mode==='umpire'&&current)$('#mypage-goals').onclick=()=>show('tournament-goals');
 if(mode!=='umpire')$('#mypage-person').onchange=e=>{analyticsPerson=e.target.value;renderMyPage()};
 manualMount();
}
function matrixHtml(title,rows,cols,fn,diagonal=false,options={}){
 const compact=!!options.compact,firstWidth=options.firstWidth||112,columnWidth=56;
 const colgroup=compact?'<colgroup><col style="width:'+firstWidth+'px"><col span="'+cols.length+'" style="width:'+columnWidth+'px"></colgroup>':'';
 const width=compact?' style="width:'+(firstWidth+cols.length*columnWidth)+'px"':'';
 return '<h3>'+esc(title)+'</h3><div class="scrolltable"><table class="matrix'+(compact?' matrix-compact':'')+'"'+width+'>'+colgroup+'<thead><tr><th scope="col">'+esc(options.rowLabel||'競技役員')+'</th>'+cols.map(c=>'<th scope="col">'+(compact?String(c.name??'').trim().split(/[\s\u3000]+/).map(esc).join('<br>'):esc(c.name))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+esc(r.name)+'</th>'+cols.map(c=>{const n=fn(r,c);return '<td class="'+(diagonal&&r.id===c.id?'zero':n>=3?'high':n===2?'mid':n===1?'low':'zero')+'">'+(diagonal&&r.id===c.id?'—':n)+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>';
}
// Tournament and filtered analyses include participants and teams even if their published count is zero.
function analyticsMembers(s=scope,tid=currentTid){
 const people=allUmp(),officials=db().officials,teams=db().teams;
 if(s!=='tournament'&&s!=='filter')return {people,officials,teams};
 const tournaments=analyticsTournaments(s,tid),ids=new Set(tournaments.map(t=>t.id)),games=db().games.filter(g=>ids.has(g.tid));
 const umpIds=new Set(tournaments.flatMap(t=>t.participants||[]));
 const officialIds=new Set([...umpIds,...tournaments.flatMap(t=>[...(t.ums||[]),...(t.tos||[]),...(t.jgs||[]),...tournamentPMs(t),t.tdId])].filter(Boolean));
 const teamIds=new Set([...games.flatMap(g=>[g.teamA,g.teamB]).filter(Boolean),...tournaments.flatMap(explicitTeamIds)]);
 return {people:people.filter(p=>umpIds.has(p.id)),officials:officials.filter(p=>officialIds.has(p.id)),teams:teams.filter(t=>teamIds.has(t.id))};
}
function analyticsFilterControls(){
 const years=[...new Set(db().tournaments.map(t=>String(t.year??'')).filter(Boolean))].sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
 const legacy=[...new Set(db().tournaments.map(t=>String(t.category??'')).filter(c=>c&&!tournamentCategories.includes(c)))].sort((a,b)=>a.localeCompare(b,'ja'));
 const categories=[...toOptions(tournamentCategories),...legacy.map(id=>({id,name:'旧カテゴリ：'+id}))];
 // A role change or data refresh can remove previously selectable values.
 if(analysisYear&&!years.includes(analysisYear))analysisYear='';
 if(analysisCategory&&!categories.some(c=>c.id===analysisCategory))analysisCategory='';
 return '<div class="subgrid">'+selectField('analysis-year','年度',toOptions(years),analysisYear,'全年度')+selectField('analysis-category','大会カテゴリ',categories,analysisCategory,'全カテゴリ')+'</div>';
}
const analyticsRoles=mgRoles.filter(k=>!['ump2','su2','sjg2'].includes(k)).map(k=>k==='ump1'?{id:'ump',name:'UMP'}:k==='su'?{id:'su',name:'SU'}:k==='sjg'?{id:'sjg',name:'S-JG'}:{id:k,name:rolesText[k]});
function countActivity(id,role,list){
 return list.filter(g=>role==='ump'?onField(g,id):role==='su'?(g.slots?.su===id||g.slots?.su2===id):role==='sjg'?(g.slots?.sjg===id||g.slots?.sjg2===id):g.slots?.[role]===id).length;
}
function renderAnalytics(){
 const filters=scope==='filter'?analyticsFilterControls():'';
 const list=scopedGames(),{people,officials,teams}=analyticsMembers(),filteredIds=new Set(analyticsTournaments().map(t=>t.id));
 const p=people.find(x=>x.id===analyticsPerson)||people[0];
 const reports=p?db().tournamentReports.filter(r=>r.official===p.id&&r.status==='published'&&(scope!=='filter'||filteredIds.has(r.tid))).sort((a,b)=>(tour(a.tid)?.start||'').localeCompare(tour(b.tid)?.start||'')):[];
 const scopeOpts=[{id:'tournament',name:'選択中の大会'},{id:'year',name:'同年度'},{id:'filter',name:'年度・大会カテゴリ指定'},{id:'all',name:'全期間'}];
 const pairing=people.length?matrixHtml('ペアリング回数（UMP1・UMP2）',people,people,(p,c)=>countPair(p.id,c.id,list),true,{compact:true,rowLabel:'アンパイア'}):'<h3>ペアリング回数</h3><p class="muted">対象アンパイアが登録されていません。</p>';
 const teamCounts=people.length&&teams.length?matrixHtml('チーム別担当回数（UMP1・UMP2）',teamDisplayOptions(teams),people,(t,p)=>countTeam(p.id,t.id,list),false,{compact:true,rowLabel:'チーム',firstWidth:124}):'<h3>チーム別担当回数</h3><p class="muted">対象アンパイアまたはチームが登録されていません。</p>';
 $('#analytics').innerHTML='<div class="panel"><h2>活動実績・アポイント分析</h2>'+selectField('analysis-scope','集計範囲',scopeOpts,scope)+filters
 +'<p class="muted">公開済みアポイントを集計。ペアリング・チーム別担当はUMP1・UMP2のみ（RU・SU・VUは含めません）。色は0回／1回／2回／3回以上。</p>'
 +(scope==='tournament'||scope==='filter'?'<p class="muted">対象大会 '+filteredIds.size+'件 ／ 公開済み試合 '+list.length+'試合。対象大会の参加アンパイア・登録チームのみ表示します（0回も表示）。</p>':'')
 +pairing+teamCounts+'</div><div class="panel"><h2>競技役員別・役割別活動実績</h2><p class="muted">UMPはUMP1・UMP2を合算した担当試合数です。SUはSU1・SU2を合算し、RU・SU・VUはUMPとは別集計です。</p>'
 +(officials.length?matrixHtml('役割別回数',officials,analyticsRoles,(p,r)=>countActivity(p.id,r.id,list)):'<p class="muted">対象競技役員が登録されていません。</p>')+'</div><div class="panel"><h2>評価推移</h2>'
 +selectField('analysis-person','アンパイア',people,p?.id,people.length?'':'対象アンパイアなし')+'<div style="margin-top:12px">'
 +reports.map(r=>'<div class="listrow"><div class="row between"><strong>'+esc(tourname(r.tid))+'</strong><strong>'+esc(r.overall)+'点</strong></div><div class="bartrack"><div class="barfill" style="width:'+Math.max(0,Math.min(100,Number(r.overall)))+'%"></div></div></div>').join('')
 +(reports.length?'':'<p class="muted">公開済み大会評価なし</p>')+'</div></div>';
 $('#analysis-scope').onchange=e=>{scope=e.target.value;renderAnalytics()};
 if(scope==='filter'){ $('#analysis-year').onchange=e=>{analysisYear=e.target.value;renderAnalytics()};$('#analysis-category').onchange=e=>{analysisCategory=e.target.value;renderAnalytics()}; }
 $('#analysis-person').disabled=!people.length;
 $('#analysis-person').onchange=e=>{analyticsPerson=e.target.value;renderAnalytics()};
}
const promotionCutoff=80;
const isPromotionUmp=p=>hasRole(p,'UMP')&&roleGrade(p,'UMP')==='B';
// Japanese fiscal year: roll forward on April 1 in JST, independent of the device zone.
function currentFiscalYear(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone:'Asia/Tokyo',year:'numeric',month:'numeric'}).formatToParts(now).map(p=>[p.type,p.value]));
 return Number(parts.year)-(Number(parts.month)<4?1:0);
}
function promotionTournamentYear(tid){
 const year=String(tour(tid)?.year??'').trim();
 return /^[0-9]{4}$/.test(year)?Number(year):null;
}
function eligiblePromotionReports(id,year=currentFiscalYear()){
 return db().tournamentReports.filter(r=>{
  const y=promotionTournamentYear(r.tid);
  return y!==null&&y>=year-2&&y<=year&&isPromotionUmp(official(r.official))&&(!id||r.official===id)&&r.status==='published'&&r.overall!==''&&Number(r.overall)>=promotionCutoff;
 });
}
// The evaluator recorded on the report, not every UM assigned to the tournament.
function promotionEvaluatorName(r){
 const ids=reportEvaluatorIds(r);
 return ids.length?ids.map(reportEvaluatorLabel).join('、'):'未記録';
}
// One tournament report can be paired with only one evaluator for the
// distinct-three-reports / distinct-three-UMs criterion, even when co-authored.
// Maximum bipartite matching avoids a false negative caused by greedy selection.
function promotionSummary(reports){
 const sorted=[...reports].sort((a,b)=>promotionTournamentYear(b.tid)-promotionTournamentYear(a.tid)||String(tour(b.tid)?.start||'').localeCompare(String(tour(a.tid)?.start||''))||tourname(a.tid).localeCompare(tourname(b.tid),'ja'));
 const idsByReport=sorted.map(r=>reportEvaluatorIds(r));
 const evaluatorCounts=new Map();
 for(const ids of idsByReport)for(const id of ids)evaluatorCounts.set(id,(evaluatorCounts.get(id)||0)+1);
 const verified=idsByReport.map((ids,i)=>ids.filter(id=>id!==sorted[i].official&&!!official(id)));
 const matched=new Map();
 function assign(i,visited){
  for(const id of verified[i]){
   if(visited.has(id))continue;
   visited.add(id);
   if(!matched.has(id)||assign(matched.get(id),visited)){matched.set(id,i);return true}
  }
  return false;
 }
 for(let i=0;i<verified.length;i++)assign(i,new Set());
 const knownIds=[...new Set(verified.flat())];
 return {reports:sorted,evaluatorCounts,knownIds,matchedCount:matched.size,meets:matched.size>=3};
}
function promotionCriterionBadge(summary){
 return badge(summary.meets?'昇格基準を満たす':'昇格基準未達',summary.meets?'ok':'warn');
}
function promotionGroups(year=currentFiscalYear()){
 const byPerson=new Map();
 for(const r of eligiblePromotionReports(null,year)){
  if(!byPerson.has(r.official))byPerson.set(r.official,[]);
  byPerson.get(r.official).push(r);
 }
 return [...byPerson].map(([id,reports])=>({id,...promotionSummary(reports)}))
  .sort((a,b)=>Number(b.meets)-Number(a.meets)||b.matchedCount-a.matchedCount||b.reports.length-a.reports.length||oname(a.id).localeCompare(oname(b.id),'ja'));
}
function promotionCandidateHtml(group){
 const count=group.reports.length,known=group.knownIds.length,matched=group.matchedCount;
 const evaluatorText=[...group.evaluatorCounts].map(([id,n])=>reportEvaluatorLabel(id)+'（'+n+'件）').join('、')||'未記録';
 return '<article class="listrow"><div class="row between wrap"><h3>'+esc(oname(group.id))+' '+esc(roleGrade(official(group.id),'UMP'))+'級</h3>'+promotionCriterionBadge(group)+'</div><div class="stats">'+stat('80点以上の大会評価',count+'件')+stat('異なる担当UM',known+'名')+stat('異なるUMによる評価',matched+'件')+'</div><p><strong>担当UM：</strong>'+esc(evaluatorText)+'</p>'+(group.evaluatorCounts.size>known?'<p class="muted">氏名不明等の担当UMは昇格基準の判定に含めません。</p>':'')+'<details><summary>対象大会評価（'+count+'件）</summary>'+group.reports.map(r=>'<div class="listrow"><div class="row between"><div><strong>'+esc(promotionTournamentYear(r.tid)+'年度 ／ '+tourname(r.tid))+'</strong><div class="muted">担当UM：'+esc(promotionEvaluatorName(r))+'</div></div><strong class="score">'+esc(r.overall)+'<small>点</small></strong></div><button class="secondary" data-promotion-report-tid="'+esc(r.tid)+'" data-promotion-report-person="'+esc(r.official)+'">大会総合評価を開く</button></div>').join('')+'</details><div class="row wrap">'+badge(db().promotions.find(p=>p.official===group.id)?.status||'未検討')+'<button data-promotion-edit="'+esc(group.id)+'">検討する</button></div></article>';
}
function openPromotionReport(tid,personId,trigger){
 // Chief and admin already receive these reports from the scoped load RPC.
 if(!['admin','chief'].includes(mode)||!window.allowView('promotion'))return;
 const r=eligiblePromotionReports(personId).find(x=>x.tid===tid);
 if(!r)return mgNotice('対象の公開済み大会評価が見つかりません。最新データを取得してください');
 const panel=$('#promotion-report-detail'),list=$('#promotion-list');if(!panel||!list)return;
 const scrollY=window.scrollY;
 const reviews=Array.isArray(r.gameReviews)?r.gameReviews:gameReviewItems(r.tid,r.official);
 panel.innerHTML='<div class="panel"><div class="sectionhead"><h2>大会総合評価</h2><button id="promotion-report-back">昇格検討候補に戻る</button></div><h3>'+esc(tourname(r.tid))+'</h3><p>'+esc(oname(r.official))+' ／ '+esc(roleGrade(official(r.official),'UMP'))+'級</p><p><strong>担当UM：</strong>'+esc(promotionEvaluatorName(r))+'</p>'+badge('公開済み','ok')+' <small>閲覧専用</small></div>'+goalReviewPanel(r.tid,r.official)+'<div class="panel"><h2>大会評価（8項目・総合所見）</h2>'+personSummary(r)+'</div><div class="panel">'+tournamentGameReviewsHtml(reviews)+'</div>';
 list.hidden=true;panel.hidden=false;
 $('#promotion-report-back').onclick=()=>{panel.hidden=true;panel.innerHTML='';list.hidden=false;trigger?.focus?.({preventScroll:true});window.scrollTo({top:scrollY,behavior:'instant'})};
 window.scrollTo({top:0,behavior:'instant'});$('#promotion-report-back').focus?.({preventScroll:true});
}
function renderPromotion(){
 const year=currentFiscalYear(),list=allUmp().filter(isPromotionUmp),p=list.find(x=>x.id===promotionPerson)||list[0],summary=promotionSummary(p?eligiblePromotionReports(p.id,year):[]),reports=summary.reports,record=db().promotions.find(r=>r.official===p?.id),qualified=promotionGroups(year);
 $('#promotion').innerHTML='<div id="promotion-list"><div class="panel"><h2>昇格検討候補（大会評価80点以上）</h2><p class="muted">対象年度：'+(year-2)+'～'+year+'年度（現在年度を含む直近3年度）。B級アンパイアの公開済み大会総合評価のうち80点以上を本人ごとに集計します。昇格基準は異なる3大会以上で、それぞれ異なる3名以上のUMによる評価を確認できることです。共同評価は1大会1件として数え、昇格の最終判断は別途行います。</p><div class="stats">'+stat('昇格検討候補',qualified.length+'人')+stat('昇格基準を満たす',qualified.filter(g=>g.meets).length+'人')+'</div>'+qualified.map(promotionCandidateHtml).join('')+(qualified.length?'':'<p class="muted">対象となる公開済み大会評価はありません。</p>')+'</div><div class="panel"><h2>昇格検討記録</h2>'+selectField('promotion-person','B級アンパイア',list,p?.id,list.length?'':'対象者なし')+'<div class="stats" style="margin-top:10px">'+stat('現資格',p?'B級':'—')+stat('直近3年度の80点以上の大会',reports.length)+stat('異なる担当UM',summary.knownIds.length+'名')+stat('異なるUMによる評価',summary.matchedCount+'件')+'</div>'+(p?'<p>'+promotionCriterionBadge(summary)+'</p>':'')+selectField('promotion-status','検討状況',['未検討','候補','継続検討','昇格決定','見送り'].map(id=>({id,name:id})),record?.status||'未検討')+'<label>備考<textarea id="promotion-note" rows="3">'+esc(record?.note||'')+'</textarea></label><div class="formactions"><button id="promotion-save" class="primary">記録する</button></div></div><div class="panel"><h2>保存済み検討記録</h2>'+db().promotions.map(r=>'<div class="listrow"><strong>'+esc(oname(r.official))+'</strong> '+badge(r.status)+'<p>'+esc(r.note||'')+'</p>'+(isPromotionUmp(official(r.official))?'<button data-promotion-edit="'+esc(r.official)+'">編集</button>':'<small class="muted">現在B級ではないため閲覧のみ</small>')+'</div>').join('')+(db().promotions.length?'':'<p class="muted">検討記録はありません。</p>')+'</div></div><div id="promotion-report-detail" hidden></div>';
 $$('[data-promotion-report-tid]').forEach(b=>b.onclick=()=>openPromotionReport(b.dataset.promotionReportTid,b.dataset.promotionReportPerson,b));
 $$('[data-promotion-edit]').forEach(b=>b.onclick=()=>{promotionPerson=b.dataset.promotionEdit;renderPromotion();$('#promotion-person').scrollIntoView?.({block:'center'})});
 for(const id of ['promotion-person','promotion-status','promotion-note','promotion-save'])$('#'+id).disabled=!p;
 $('#promotion-person').onchange=e=>{promotionPerson=e.target.value;renderPromotion()};
 $('#promotion-save').onclick=()=>{if(!isPromotionUmp(p))return;const r={official:p.id,status:$('#promotion-status').value,note:$('#promotion-note').value,updated:new Date().toISOString()};if(record)Object.assign(record,r);else db().promotions.push(r);mgSave('昇格検討',p.name);renderPromotion();mgNotice('保存しました')};
}
function activeBanner(){fields();const m=match(),g=m.appointmentId?game(m.appointmentId):null;$('#active-game-banner').innerHTML=g?'<div class="panel"><strong>アポイント連携：'+esc(gameTitle(g))+'</strong><div class="muted">試合情報・アンパイア・担当UMを自動取得しました。</div>'+(m.returnReason?'<p class="notice">差戻し理由：'+esc(m.returnReason)+'</p>':'')+'<div class="row wrap"><button data-jump="match-picker">担当試合一覧に戻る</button><button data-appt="'+g.id+'">アポイントに戻る</button></div></div>':'<div class="notice">単独のゲーム評価です。アポイントから開くと試合情報が自動入力されます。</div>';bindCommon()}
// Tournament operations extensions: separate authenticated RPCs, no local persistence.
const opsChecklistGroups=[['大会前',[['roster','大会参加役員の確認'],['schedule_materials','日程・会場等の確認、資料配付'],['goals','アンパイアの目標・課題の提出確認'],['briefing','ブリーフィング資料の準備・配布'],['meeting','アンパイアミーティングの実施'],['master_registration','大会マスター・試合マスター・チームマスターの登録'],['appointment','アポイントの作成・確認']]],['大会期間中',[['feedback','試合観察・フィードバックの実施'],['share','他のUMとの情報共有'],['during_match_master','試合マスターの登録'],['during_appointment','アポイントの作成・確認']]],['大会終了後',[['report','大会総合評価の入力'],['tournament_report','大会報告書の入力'],['submit','審判部長への提出']]]];
const opsCriteria=[['rules','競技規則・大会規程の理解と適用'],['accuracy','試合記録・時間・手続の正確性'],['management','試合運営・状況対応'],['communication','コミュニケーション'],['teamwork','チームワーク・連携'],['professional','プロ意識・準備・態度']];

const opsReviewStatus={draft:'下書き',submitted:'承認待ち',approved:'承認済み',published:'本人公開済み',returned:'差戻し',received:'受領済み'};
let opsEpoch=0,opsCatalog=[],opsCache=new Map(),opsSelected={},opsViewToken=0,opsBusy=false;
function opsClear(){manualClear();um360Clear();docsEpoch++;const docsEl=$('#tournament-documents');if(docsEl)docsEl.innerHTML='';trainingCandidate=null;trainingChoices=[];trainingToken++;opsEpoch++;opsViewToken++;opsCatalog=[];opsCache.clear();opsSelected={};opsReportSelection={};opsTechTarget='';opsBusy=false;for(const id of ['um-checklist','technical-evaluation','tournament-report','training-library'])if($('#'+id))$('#'+id).innerHTML=''}
function opsError(e){const m=String(e?.message||e);return m.includes('OPS_ACCOUNT_NOT_FOUND')?'対象の有効なログインアカウントが見つかりません。メールアドレスを確認してください。':m.includes('OPS_CONFLICT')?'他の端末で更新されました。最新情報を再取得してください。':m.includes('OPS_REPORT_INCOMPLETE')?'大会終了日以降に総括を入力して提出してください。':m.includes('OPS_INCOMPLETE')?'すべての評価項目を選択してください。':m.includes('OPS_LOCKED')?'評価が確定または提出済みです。差戻し後に修正してください。':m.includes('OPS_FORBIDDEN')?'この操作の権限がありません。':m.includes('OPS_INVALID')?'入力内容を確認してください。':m.includes('PGRST202')||m.includes('hockey_ops_')?'Ver.3.66のSupabase更新SQLを実行してください。':typeof errorText==='function'?errorText(e):m}
async function opsFetch(tid){
 const epoch=opsEpoch,role=mode;
 const data=await rpc('hockey_ops_load',{requested_role:role,tournament_id:tid||''});
 if(epoch!==opsEpoch||role!==mode||!cloudReady)return null;
 opsCatalog=Array.isArray(data.catalog)?data.catalog:[];
 opsCache.set(tid||'',data);return data;
}
function opsRows(data,kind){return (data?.rows||[]).filter(r=>r.kind===kind)}
function opsFind(data,kind,person,slot){return opsRows(data,kind).find(r=>r.person===person&&r.slot===slot)}
function opsName(data,id){return data.roster?.find(p=>p.id===id)?.name||oname(id)||id}
function opsChoice(id,items,value,empty){return selectField(id,'',items,value,empty)}
function opsPageTitle(page){return {'um-checklist':'UM業務チェックリスト','technical-evaluation':'TO・JG大会評価','tournament-report':'大会報告'}[page]}
function opsSelector(page,tid){
 const list=opsCatalog;
 return '<div class="panel"><h2>'+opsPageTitle(page)+'</h2>'+selectField('ops-tournament','大会',list.map(t=>({id:t.id,name:t.name+'（'+t.start+'）'})),tid,'大会を選択')+'<button type="button" id="ops-refresh">最新情報を取得</button></div>';
}
async function opsScreen(page,chosen){
 const token=++opsViewToken,el=$('#'+page);if(!el)return;
 let tid=chosen!==undefined?chosen:(opsSelected[page]??currentTid??'');
 opsSelected[page]=tid;
 el.innerHTML='<div class="panel"><h2>'+opsPageTitle(page)+'</h2><p class="muted">取得中…</p></div>';
 try{
  const data=await opsFetch(tid);
  if(!data||token!==opsViewToken||view!==page)return;
  const t=opsCatalog.find(x=>x.id===tid);
  el.innerHTML=opsSelector(page,tid)+(page==='tournament-report'&&data.archiveRole?'<div class="panel"><button type="button" id="report-history-open">過去の'+esc(data.archiveRole==='both'?'TD・UM':data.archiveRole)+'大会報告を閲覧</button><p class="muted">担当外の終了済み大会の報告も閲覧できます。</p></div>':'')+(page==='tournament-report'&&mode==='admin'?directorSettingsHtml():'')+(t?(page==='um-checklist'?opsChecklistHtml(data):page==='tournament-report'?opsReportHtml(data,t):opsTechnicalHtml(data,t)):'<div class="panel">大会を選択してください。</div>');
  $('#ops-tournament').onchange=e=>opsScreen(page,e.target.value);
  $('#ops-refresh').onclick=()=>opsScreen(page,tid);
  if($('#report-history-open'))$('#report-history-open').onclick=()=>{
   if([...el.querySelectorAll('textarea')].some(x=>x.value!==x.defaultValue)&&!confirm('未保存の入力があります。過去の大会報告へ移動しますか？'))return;
   opsReportHistory();
  };
  if(page==='tournament-report'&&mode==='admin')directorBind();
  if(!t)return;
  if(page==='um-checklist')opsBindChecklist(data,tid,page);
  if(page==='tournament-report')opsBindReport(data,tid,page);
  if(page==='technical-evaluation')opsBindTechnical(data,tid,page);
 }catch(e){if(token!==opsViewToken||view!==page)return;el.innerHTML='<div class="panel"><h2>'+opsPageTitle(page)+'</h2><p class="notice">'+esc(opsError(e))+'</p><button id="ops-retry">再取得</button></div>';$('#ops-retry').onclick=()=>opsScreen(page,tid)}
}
async function opsWrite(page,tid,kind,person,slot,version,payload,operation='save'){
 if(opsBusy||!cloudReady||cloudSwitching||cloudRefreshing)return false;
 const epoch=opsEpoch,role=mode,token=opsViewToken;
 opsBusy=true;const el=$('#'+page);if(el)el.inert=true;
 try{
  await rpc('hockey_ops_write',{requested_role:role,tournament_id:tid,record_kind:kind,person_id:person,record_slot:slot,expected_version:version,payload,operation});
  if(epoch===opsEpoch&&mode===role&&token===opsViewToken&&view===page){toast('保存しました');await opsScreen(page,tid)}
  else if(epoch===opsEpoch)opsCache.delete(tid);
  return true;
 }catch(e){
  if(epoch===opsEpoch&&mode===role){toast(opsError(e));if(String(e?.message).includes('OPS_CONFLICT')&&view===page)await opsScreen(page,tid)}
  return false;
 }finally{if(epoch===opsEpoch){opsBusy=false;if(el)el.inert=false}}
}
function opsChecklistHtml(data){
 if(!data.canReadChecklist)return '<div class="panel">担当大会のUM・管理者のみ閲覧できます。</div>';
 const rows=opsRows(data,'checklist'),ids=opsChecklistGroups.flatMap(([,items])=>items.map(([id])=>id)),total=ids.length,completed=new Set(rows.filter(r=>r.person===''&&ids.includes(r.slot)&&r.body.checked===true).map(r=>r.slot)).size;
 return '<div class="panel"><h3>大会共通の進捗</h3><div class="scorebox"><strong>'+completed+' / '+total+' 項目</strong><progress max="'+total+'" value="'+completed+'"></progress></div><p class="muted">担当UM間で共有されます。チェックした人と更新日時を記録します。</p>'+opsChecklistGroups.map(([title,items])=>'<h3>'+esc(title)+'</h3>'+items.map(([id,label])=>{const r=opsFind(data,'checklist','',id);return '<div class="ops-item"><label class="flag"><input type="checkbox" data-ops-check="'+id+'" '+(r?.body.checked?'checked ':'')+(data.canChecklist?'':'disabled')+'>'+esc(label)+'</label>'+(r?'<small class="muted">'+esc(r.body.by||'')+' / '+esc(opsLocalTime(r.body.at))+'</small>':'')+'</div>'}).join('')).join('')+'</div>';
}
function opsLocalTime(s){if(!s||!Number.isFinite(Date.parse(s)))return '';return new Date(s).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}
function opsBindChecklist(data,tid,page){$$('[data-ops-check]').forEach(el=>el.onchange=async()=>{const id=el.dataset.opsCheck,r=opsFind(data,'checklist','',id),next=el.checked;if(!await opsWrite(page,tid,'checklist','',id,r?.version||0,{checked:next})&&el.isConnected)el.checked=!next})}
function opsTechSummary(r){
 const b=r.body||{};
 return '<div class="ops-item"><strong>総合評価：'+esc(b.score??'未評価')+(b.score==null?'':'点')+'</strong> '+badge(opsReviewStatus[b.status]||b.status)+ '<p class="muted">評価者：'+esc(b.evaluator||'')+'</p>'+opsCriteria.map(([k,l])=>'<div>'+esc(l)+'：'+esc(b.ratings?.[k]??'未評価')+'</div>').join('')+'<p>良かった点：'+esc(b.good||'')+'</p><p>改善点：'+esc(b.improve||'')+'</p><p>総合所見：'+esc(b.summary||'')+'</p>'+(b.returnReason?'<p class="notice">差戻し理由：'+esc(b.returnReason)+'</p>':'')+'</div>';
}
let opsTechTarget='';
function opsTechnicalHtml(data,t){
 const rows=opsRows(data,'technical'),candidates=(data.roster||[]).flatMap(p=>[['TO',p.to],['JG',p.jg]].filter(x=>x[1]&&p.id!==data.self).map(([r])=>({id:p.id+'|'+r,name:p.name+'（'+r+'）'})));
 let editor='';
 if(data.canTechnicalEdit){
  if(!candidates.some(p=>p.id===opsTechTarget))opsTechTarget=candidates[0]?.id||'';
  const [id,role]=opsTechTarget.split('|'),r=opsFind(data,'technical',id,role),b=r?.body||{},locked=r&&!['draft','returned'].includes(b.status);
  editor='<div class="panel"><h3>大会評価を入力</h3><p class="muted">TO・JG共通の6項目（各100点、10点刻み）。総合点は単純平均。国内運用向け試案です。</p>'+selectField('ops-tech-target','対象役員・役割',candidates,opsTechTarget,'対象者なし')+(id?(locked?opsTechSummary(r)+ '<p class="muted">提出済みの評価は差戻し後に編集できます。</p>':(b.returnReason?'<p class="notice">差戻し理由：'+esc(b.returnReason)+'</p>':'')+opsCriteria.map(([k,l])=>selectField('ops-rating-'+k,l,Array.from({length:11},(_,i)=>({id:String(i*10),name:String(i*10)+'点'})),b.ratings?.[k]===undefined?'':String(b.ratings[k]),'未評価')).join('')+['good','improve','summary'].map((k,i)=>'<label>'+['良かった点','改善点','総合所見'][i]+'<textarea id="ops-tech-'+k+'" maxlength="2000" rows="3">'+esc(b[k]||'')+'</textarea></label>').join('')+'<div class="formactions"><button id="ops-tech-save">下書き保存</button><button class="primary" id="ops-tech-submit">競技部長へ提出</button></div>'):'<p class="muted">大会にTO・JGを登録してください。</p>')+'</div>';
 }
 const visible=data.canTechnicalRead?rows:rows.filter(r=>r.person===data.self&&r.body.status==='published');
 const list='<div class="panel"><h3>'+(data.canTechnicalRead?'大会評価一覧':'本人公開済み大会評価')+'</h3>'+visible.map((r,i)=>'<details class="review-q"><summary>'+esc((data.canTechnicalRead?opsName(data,r.person)+' / ':'')+r.slot+' / '+(r.body.score??'未評価'))+' '+badge(opsReviewStatus[r.body.status]||r.body.status)+'</summary>'+opsTechSummary(r)+(data.canTechnicalReview?'<div class="row wrap">'+(r.body.status==='submitted'?'<button data-ops-review="'+i+'" data-op="approve">承認</button>':'')+(r.body.status==='approved'?'<button class="primary" data-ops-review="'+i+'" data-op="publish">本人に公開</button>':'')+(['submitted','approved','published'].includes(r.body.status)?'<button data-ops-review="'+i+'" data-op="return">差戻し</button>':'')+'</div>':'')+'</details>').join('')+(visible.length?'':'<p class="muted">対象となる評価はありません。</p>')+'</div>';
 return editor+list;
}
function opsBindTechnical(data,tid,page){
 const sel=$('#ops-tech-target');
 if(sel)sel.onchange=()=>{opsTechTarget=sel.value;opsScreen(page,tid)};
 const [person,role]=opsTechTarget.split('|'),r=opsFind(data,'technical',person,role);
 for(const [id,operation] of [['ops-tech-save','save'],['ops-tech-submit','submit']]){
  const b=$('#'+id);if(!b)continue;b.onclick=()=>{const ratings={};for(const [k] of opsCriteria){const val=$('#ops-rating-'+k).value;if(val!=='')ratings[k]=Number(val)}
   if(operation==='submit'&&Object.keys(ratings).length!==opsCriteria.length)return toast('全6項目を評価してください');
   const payload={ratings,...Object.fromEntries(['good','improve','summary'].map(k=>[k,$('#ops-tech-'+k).value.trim()]))};
   if(operation==='submit'&&!confirm('競技部長に提出しますか？'))return;
   opsWrite(page,tid,'technical',person,role,r?.version||0,payload,operation)};
 }
 const rows=opsRows(data,'technical');
 $$('[data-ops-review]').forEach(b=>b.onclick=()=>{const r=rows[Number(b.dataset.opsReview)],operation=b.dataset.op;if(!r)return;let reason='';if(operation==='return'){reason=prompt('差戻し理由を入力してください');if(reason===null)return}else if(!confirm(operation==='publish'?'この評価を対象者本人に公開しますか？':'この評価を承認しますか？'))return;opsWrite(page,tid,'technical',r.person,r.slot,r.version,{reason},operation)});
}
const reportFields={TD:[['overview','大会運営の総括'],['technical','TO・JGの活動状況'],['issues','大会運営上の課題・対応'],['recommend','次回大会への提言']],UM:[['overview','アンパイア活動の総括'],['technical','判定・ポジショニング・育成の状況'],['issues','課題・対応・特記事項'],['recommend','今後の育成・改善提言']]};
let opsReportSelection={};
function opsReportTargets(data,role){
 if(mode!=='admin')return (data.reportRoles||[]).includes(role)&&data.self?[{id:data.self,name:''}]:[];
 return (Array.isArray(data.reportTargets)?data.reportTargets:[]).filter(x=>x.role===role);
}
function opsReportPerson(data,role){
 const list=opsReportTargets(data,role);
 return list.some(x=>x.id===opsReportSelection[role])?opsReportSelection[role]:list[0]?.id||'';
}
function opsReportHtml(data,t){
 const r=opsRows(data,'report'),adminRole=['TD','UM'].includes(opsReportSelection.role)?opsReportSelection.role:opsReportTargets(data,'TD').length?'TD':'UM',roles=mode==='admin'?[adminRole]:(data.reportRoles||[]);
 const rolePicker=mode==='admin'?'<div class="panel">'+selectField('report-admin-role','報告種別',[{id:'TD',name:'TD大会報告'},{id:'UM',name:'UM大会報告'}],adminRole)+'</div>':'';
 const editor=roles.map(role=>{
  const targets=opsReportTargets(data,role),id=opsReportPerson(data,role),x=opsFind(data,'report',id,role),b=x?.body||{},submitted=['submitted','received'].includes(b.status),locked=submitted&&mode!=='admin';
  const selector=mode==='admin'?selectField('report-target-'+role,'報告者',targets,id,'担当者なし'):'';
  return '<div class="panel"><h3>'+role+'大会報告（'+(role==='TD'?'競技部長':'審判部長')+'宛）</h3>'+selector+(id?badge(b.status==='submitted'?'受領待ち':opsReviewStatus[b.status]||'未提出')+(b.editedByAdmin?'<p class="muted">最終更新：管理者による代理入力・編集</p>':'')+(b.returnReason?'<p class="notice">差戻し理由：'+esc(b.returnReason)+'</p>':'')+(locked?'<p>提出済みです。</p>':(submitted?'<p class="notice">提出・受領済みの報告です。修正後は下書きに戻すか、改めて提出してください。</p>':'')+reportFields[role].map(([k,l])=>'<label>'+esc(l)+'<textarea id="report-'+role+'-'+k+'" rows="4" maxlength="2000">'+esc(b[k]||'')+'</textarea></label>').join('')+'<div class="formactions"><button data-report-save="'+role+'" data-operation="save">'+(submitted?'下書きに戻して保存':'下書き保存')+'</button><button class="primary" data-report-save="'+role+'" data-operation="submit">'+(submitted?'修正して再提出':'提出')+'</button></div>'):'<p class="muted">大会マスターに'+role+'を登録してください。</p>')+'</div>';
 }).join('');
 return (roles.length?'<div class="panel muted">'+(mode==='admin'?'管理者は担当者を選択して代理入力・編集できます。':'大会期間中も下書きできます。')+' 提出は大会終了日（試合終了後）以降に行ってください。</div>':'')+rolePicker+editor+'<div class="panel"><h3>大会報告一覧</h3><p class="muted">担当TD・担当UMは双方の提出・受領済み報告を閲覧できます。</p>'+r.map((x,i)=>'<details class="review-q"><summary>'+esc(x.slot+' / '+(x.body.author||'')+' / '+(x.body.status==='submitted'?'受領待ち':opsReviewStatus[x.body.status]||x.body.status))+'</summary>'+(x.body.editedByAdmin?'<p class="muted">最終更新：管理者による代理入力・編集</p>':'')+reportFields[x.slot].map(([k,l])=>'<h4>'+esc(l)+'</h4><p style="white-space:pre-wrap">'+esc(x.body[k]||'')+'</p>').join('')+(x.body.returnReason?'<p>差戻し理由：'+esc(x.body.returnReason)+'</p>':'')+(mode==='admin'?'<button data-report-edit="'+i+'">この報告を編集</button>':'')+((data.director&&x.slot==='TD'||mode==='chief'&&x.slot==='UM')&&['submitted','received'].includes(x.body.status)?'<button data-report-review="'+i+'" data-operation="return">差戻し</button>'+(x.body.status==='submitted'?'<button data-report-review="'+i+'" data-operation="receive">受領</button>':''):'')+'</details>').join('')+(r.length?'':'<p class="muted">報告はありません。</p>')+'</div>';
}
async function opsReportHistory(chosen=''){
 const token=++opsViewToken,epoch=opsEpoch,role=mode,el=$('#tournament-report');
 if(!el||opsBusy||!cloudReady)return;
 const back='<button type="button" id="report-history-back">担当大会の報告に戻る</button>';
 el.innerHTML='<div class="panel"><h2>過去の大会報告</h2><p class="muted">取得中…</p>'+back+'</div>';
 $('#report-history-back').onclick=()=>opsScreen('tournament-report');
 const active=()=>token===opsViewToken&&epoch===opsEpoch&&role===mode&&view==='tournament-report'&&cloudReady;
 try{
  const data=await rpc('hockey_ops_report_history',{requested_role:role,tournament_id:chosen});
  if(!active())return;
  const list=Array.isArray(data.catalog)?data.catalog:[], t=list.find(x=>x.id===chosen);
  const rows=t?(data.rows||[]).filter(x=>(data.role==='both'||x.slot===data.role)&&(['submitted','received'].includes(x.body?.status)||data.role==='both'&&x.body?.status==='returned')):[];
  const title=data.role==='both'?'TD・UM大会報告':data.role==='TD'?'TD大会報告':'UM大会報告';
  el.innerHTML='<div class="panel"><h2>過去の'+title+'</h2><p class="muted">大会終了日を過ぎた大会の提出・受領済み報告のみ閲覧できます。編集はできません。</p>'+back+
   selectField('report-history-tournament','大会',list.map(x=>({id:x.id,name:x.name+'（'+x.start+'）'})),t?.id||'','大会を選択')+'<button type="button" id="report-history-refresh">最新情報を取得</button></div>'+
   '<div class="panel"><h3>'+esc(t?.name||title)+'</h3>'+
   (rows.length?rows.map(x=>'<details class="review-q"><summary>'+esc(x.slot+' / '+(x.body.author||'')+' / '+(x.body.status==='submitted'?'受領待ち':x.body.status==='returned'?'差戻し':'受領済み'))+'</summary>'+
    '<p class="muted">提出日時：'+esc(opsLocalTime(x.body.at))+'</p>'+reportFields[x.slot].map(([k,l])=>'<h4>'+esc(l)+'</h4><p style="white-space:pre-wrap">'+esc(x.body[k]||'')+'</p>').join('')+'</details>').join(''):
    '<p class="muted">'+(list.length?(t?'閲覧できる報告はありません。':'大会を選択してください。'):'閲覧できる過去の大会報告はありません。')+'</p>')+'</div>';
  $('#report-history-tournament').onchange=e=>opsReportHistory(e.target.value);
  $('#report-history-refresh').onclick=()=>opsReportHistory(t?.id||'');
  $('#report-history-back').onclick=()=>opsScreen('tournament-report');
 }catch(e){
  if(!active())return;
  el.innerHTML='<div class="panel"><h2>過去の大会報告</h2><p class="notice">'+esc(opsError(e))+'</p>'+back+'<button type="button" id="report-history-retry">再取得</button></div>';
  $('#report-history-back').onclick=()=>opsScreen('tournament-report');
  $('#report-history-retry').onclick=()=>opsReportHistory(chosen);
 }
}
function opsBindReport(data,tid,page){
 const roleEl=$('#report-admin-role');if(roleEl)roleEl.onchange=()=>{opsReportSelection.role=roleEl.value;opsScreen(page,tid)};
 for(const role of ['TD','UM']){const el=$('#report-target-'+role);if(el)el.onchange=()=>{opsReportSelection[role]=el.value;opsScreen(page,tid)}}
 $$('[data-report-save]').forEach(b=>b.onclick=()=>{const role=b.dataset.reportSave,op=b.dataset.operation,id=opsReportPerson(data,role),r=opsFind(data,'report',id,role),payload=Object.fromEntries(reportFields[role].map(([k])=>[k,$('#report-'+role+'-'+k).value.trim()]));if(!id)return toast('報告者を選択してください');if(op==='submit'&&!payload.overview)return toast('総括を入力してください');if(['submitted','received'].includes(r?.body?.status)&&op==='save'&&!confirm('提出・受領済みの報告を下書きに戻しますか？'))return;if(op==='submit'&&!confirm(mode==='admin'?'選択した担当者の報告を代理提出しますか？':'大会報告を提出しますか？'))return;opsWrite(page,tid,'report',id,role,r?.version||0,payload,op)});
 const rows=opsRows(data,'report');
 $$('[data-report-edit]').forEach(b=>b.onclick=()=>{const r=rows[Number(b.dataset.reportEdit)];if(!r)return;opsReportSelection[r.slot]=r.person;opsReportSelection.role=r.slot;opsScreen(page,tid)});
 $$('[data-report-review]').forEach(b=>b.onclick=()=>{const r=rows[Number(b.dataset.reportReview)],op=b.dataset.operation;const reason=op==='return'?prompt('差戻し理由'):'';if(reason===null)return;opsWrite(page,tid,'report',r.person,r.slot,r.version,{reason},op)});
}
function directorSettingsHtml(){return '<div class="panel"><h3>競技部長の権限設定（管理者）</h3><p class="muted">既存の有効なログインアカウントに競技部長権限だけを追加・削除します。通常の役割は変わりません。</p><div id="director-list">取得中…</div><label>ログインメールアドレス<input id="director-email" type="email"></label><div class="row wrap"><button id="director-add">権限付与</button><button id="director-remove">権限解除</button></div></div>'}
async function directorBind(){
 const token=opsViewToken,epoch=opsEpoch;const list=$('#director-list');
 try{const data=await rpc('hockey_director_admin',{requested_role:mode,operation:'list',email_address:''});if(epoch===opsEpoch&&token===opsViewToken&&list.isConnected)list.innerHTML=data.length?data.map(x=>'<p>'+esc(x.email)+' '+(x.active?'（有効）':'（停止中）')+'</p>').join(''):'<p class="muted">未設定</p>'}catch(e){if(list.isConnected)list.textContent=opsError(e)}
 if(epoch!==opsEpoch||token!==opsViewToken||!list.isConnected)return;
 for(const [id,operation] of [['director-add','grant'],['director-remove','revoke']])$('#'+id).onclick=async()=>{const email=$('#director-email').value.trim();if(!email||!confirm(email+' の競技部長権限を'+(operation==='grant'?'付与':'解除')+'しますか？'))return;if(opsBusy)return;opsBusy=true;try{await rpc('hockey_director_admin',{requested_role:mode,operation,email_address:email});if(epoch===opsEpoch){toast('設定を保存しました。反映には対象者の再ログインが必要です');if(token===opsViewToken&&view==='tournament-report')await opsScreen('tournament-report')}}catch(e){toast(opsError(e))}finally{if(epoch===opsEpoch)opsBusy=false}};
}
let trainingCandidate=null,trainingToken=0,trainingChoices=[];
function trainingPickMatch(m){if(!m||!window.visibleMatch(m))return;trainingChoices=m.people.flatMap((p,i)=>p.events.filter(e=>courtItems(e.courtDiagram).length).map(e=>({e,label:'UMP'+(i+1)+' / '+eventTimeLabel(e)})));trainingCandidate=null;show('training-library')}

function trainingFromEvent(e){trainingChoices=[];if(!e||!courtItems(e.courtDiagram).length)return;trainingCandidate={v:1,items:courtItems(e.courtDiagram),view:e.courtDiagram.view||'full'};show('training-library')}
async function trainingScreen(){
 const token=++trainingToken,el=$('#training-library'),epoch=opsEpoch;el.innerHTML='<div class="panel">事例取得中…</div>';
 try{const data=await rpc('hockey_training_load',{requested_role:mode});if(view!=='training-library'||token!==trainingToken||epoch!==opsEpoch)return;
 const candidate=trainingCandidate,items=data.items||[];
 const choices=trainingChoices.length?'<div class="panel"><h3>研修に使用するコート図を選択</h3>'+trainingChoices.map((x,i)=>'<div class="ops-item">'+esc(x.label)+courtPreview(x.e.courtDiagram)+'<button data-training-pick="'+i+'">この図を使用</button></div>').join('')+'</div>':'';
 el.innerHTML=choices+'<div class="panel"><h2>匿名研修事例集</h2><p>大会名・日時・氏名・チーム名は登録されません。コメントにも個人を特定できる情報を含めないでください。</p>'+(candidate&&['admin','um'].includes(mode)?courtPreview(candidate)+'<label>分類<select id="training-kind"><option>判定</option><option>ポジショニング</option></select></label><label>研修用タイトル<input id="training-title" maxlength="100"></label><label>研修用解説（匿名）<textarea id="training-text" rows="4" maxlength="2000"></textarea></label><label class="flag"><input id="training-anon" type="checkbox">図と解説に個人・大会を特定できる情報がないことを確認した</label><button id="training-submit" class="primary">研修事例として提出</button> <button id="training-cancel">取消</button>':'')+'</div>'+items.map((x,i)=>'<div class="panel"><h3>'+esc(x.title)+' '+badge(x.category)+'</h3>'+badge(x.status==='published'?'公開済み':'承認待ち')+courtPreview(x.diagram)+'<p style="white-space:pre-wrap">'+esc(x.comment)+'</p>'+(x.status==='published'?'<button data-training-download="'+i+'">コート図をSVGで保存</button>':'')+(data.canReview?'<div class="row">'+(x.status==='submitted'?'<button data-training-review="'+i+'" data-operation="publish">匿名事例を公開</button>':'')+'<button data-training-review="'+i+'" data-operation="withdraw">取り下げ</button></div>':'')+'</div>').join('')+(items.length?'':'<div class="panel muted">公開された事例はまだありません。</div>');
 $$('[data-training-pick]').forEach(b=>b.onclick=()=>trainingFromEvent(trainingChoices[Number(b.dataset.trainingPick)]?.e));
 $$('[data-training-download]').forEach(b=>b.onclick=()=>{const x=items[Number(b.dataset.trainingDownload)];if(x&&x.status==='published')download('training-court-'+x.id+'.svg',courtSvg(courtItems(x.diagram),false,null,x.diagram.view),'image/svg+xml')});
 const submit=$('#training-submit');if(submit)submit.onclick=async()=>{if(!$('#training-anon').checked||!$('#training-title').value.trim()||!$('#training-text').value.trim())return toast('タイトル・解説・匿名化の確認が必要です');await trainingWrite('submit','',{diagram:candidate,title:$('#training-title').value.trim(),comment:$('#training-text').value.trim(),category:$('#training-kind').value,anonymous:true});};
 if($('#training-cancel'))$('#training-cancel').onclick=()=>{trainingCandidate=null;trainingScreen()};
 $$('[data-training-review]').forEach(b=>b.onclick=()=>{const x=items[Number(b.dataset.trainingReview)],op=b.dataset.operation;if(confirm(op==='publish'?'匿名化を確認し全競技役員に公開しますか？':'この事例を取り下げますか？'))trainingWrite(op,x.id,{})});
 }catch(e){if(view==='training-library'&&token===trainingToken)el.innerHTML='<div class="panel">'+esc(opsError(e))+'</div>'}
}
async function trainingWrite(operation,id,payload){if(opsBusy||!cloudReady)return;const epoch=opsEpoch;opsBusy=true;try{await rpc('hockey_training_write',{requested_role:mode,operation,example_id:id,payload});if(epoch===opsEpoch){trainingCandidate=null;trainingChoices=[];toast('保存しました');if(view==='training-library')await trainingScreen()}}catch(e){if(epoch===opsEpoch)toast(opsError(e))}finally{if(epoch===opsEpoch)opsBusy=false}}

let docsEpoch=0;
async function docsRequest(path,method='GET',body,contentType='application/json'){
 await validSession();const headers={apikey:CLOUD_KEY,Authorization:'Bearer '+cloudSession.access_token};if(body!==undefined)headers['Content-Type']=contentType;
 const r=await fetch(CLOUD_URL+path,{method,headers,body,cache:'no-store'});if(!r.ok)throw Error((await r.text()).slice(0,300));return r;
}
const docsTable='/rest/v1/hockey_tournament_documents';
const docsObject=p=>'/storage/v1/object/tournament-documents/'+p.split('/').map(encodeURIComponent).join('/');
async function documentsScreen(){
 const token=++docsEpoch,tid=currentTid,el=$('#tournament-documents'),t=tour(tid);if(!t){el.innerHTML='<div class="panel">対象大会がありません。</div>';return}
 const edit=mode==='admin'||(t.ums||[]).includes(actor)||t.tdId===actor;
 el.innerHTML='<div class="panel"><h2>大会配付資料</h2><p>'+esc(t.name)+'</p><p>読み込み中…</p></div>';
 const active=()=>token===docsEpoch&&view==='tournament-documents'&&currentTid===tid;
 try{const rows=await (await docsRequest(docsTable+'?tournament_id=eq.'+encodeURIComponent(tid)+'&order=created_at.desc')).json();if(!active())return;
 el.innerHTML='<div class="panel"><h2>大会配付資料</h2><p>'+esc(t.name)+'</p></div>'+(edit?'<div class="panel"><h3>資料登録</h3><label>資料名<input id="doc-title" maxlength="200"></label><label>区分<select id="doc-category">'+['大会要項','競技規程','ブリーフィング資料','日程・会場等','アポシート','その他'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>ファイル（10MB以下）<input id="doc-file" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp"></label><label>外部URL（HTTPS）<input id="doc-url" type="url" maxlength="2000"></label><label>補足説明<textarea id="doc-note" maxlength="2000"></textarea></label><button id="doc-add" class="primary">登録</button></div>':'')+'<div class="panel"><h3>登録資料</h3>'+rows.map((r,i)=>'<div class="listrow"><h3>'+esc(r.title)+'</h3><small>'+esc(r.category+' ／ '+r.created_at.slice(0,10))+'</small><p style="white-space:pre-wrap">'+esc(r.note||'')+'</p>'+(r.object_path?'<button data-doc-download="'+i+'">ファイルを開く・保存</button> ':'')+(r.external_url&&/^https:\/\//i.test(r.external_url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.external_url)+'">外部資料を開く</a> ':'')+(edit?'<button data-doc-edit="'+i+'">編集</button> <button data-doc-delete="'+i+'">削除</button>':'')+'</div>').join('')+(rows.length?'':'<p>登録資料はありません。</p>')+'</div>';
 const run=async(fn)=>{if(opsBusy)return;opsBusy=true;try{await fn();if(active())await documentsScreen()}catch(e){toast(String(e.message||e))}finally{opsBusy=false}};
 if(edit)$('#doc-add').onclick=()=>run(async()=>{const title=$('#doc-title').value.trim(),category=$('#doc-category').value,note=$('#doc-note').value.trim(),url=$('#doc-url').value.trim(),f=$('#doc-file').files[0];if(!title||(!f&&!url)||url&&!/^https:\/\//i.test(url))throw Error('資料名とファイル又はHTTPS URLを入力してください');if(f&&(f.size>10485760||! /\.(pdf|docx?|xlsx?|pptx?|png|jpe?g|webp)$/i.test(f.name)))throw Error('ファイル形式又は容量を確認してください');const id=crypto.randomUUID(),path=f?tid+'/'+id+'/'+f.name.replace(/[^a-zA-Z0-9.]/g,'_'):null;await docsRequest(docsTable,'POST',JSON.stringify({id,tournament_id:tid,title,category,note,external_url:url||null,object_path:path,file_name:f?.name||null}));if(f)try{await docsRequest(docsObject(path),'POST',f,f.type||'application/octet-stream')}catch(e){await docsRequest(docsTable+'?id=eq.'+id,'DELETE');throw e}toast('登録しました')});
 $$('[data-doc-download]').forEach(b=>b.onclick=async()=>{try{const r=rows[+b.dataset.docDownload],res=await docsRequest(docsObject(r.object_path).replace('/object/','/object/authenticated/')),blob=await res.blob();if(!active())return;const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=r.file_name||'document';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}catch(e){toast(e.message)}});
 $$('[data-doc-edit]').forEach(b=>b.onclick=()=>run(async()=>{const r=rows[+b.dataset.docEdit],title=prompt('資料名',r.title);if(title===null||!title.trim())return;const note=prompt('補足説明',r.note||'');if(note===null)return;const category=prompt('資料区分（大会要項、競技規程、ブリーフィング資料、日程・会場等、アポシート、その他）',r.category);if(category===null)return;const url=prompt('外部URL（HTTPS）',r.external_url||'');if(url===null)return;await docsRequest(docsTable+'?id=eq.'+r.id,'PATCH',JSON.stringify({title:title.trim(),note,category,external_url:url.trim()||null}));}));
 $$('[data-doc-delete]').forEach(b=>b.onclick=()=>run(async()=>{const r=rows[+b.dataset.docDelete];if(!confirm('資料を削除しますか？'))return;if(r.object_path)await docsRequest('/storage/v1/object/tournament-documents','DELETE',JSON.stringify({prefixes:[r.object_path]}));await docsRequest(docsTable+'?id=eq.'+r.id,'DELETE');}));
 }catch(e){if(active())el.innerHTML='<div class="panel">資料を取得できません。Ver.3.64のSQLと権限を確認してください。<p>'+esc(e.message)+'</p></div>'}
}

const managementViews={'um360':um360Screen,'tournament-documents':documentsScreen,'um-checklist':()=>opsScreen('um-checklist'),'technical-evaluation':()=>opsScreen('technical-evaluation'),'tournament-report':()=>opsScreen('tournament-report'),'training-library':trainingScreen,'account-admin':()=>renderAccountAdmin(),'technical-page':()=>renderTechPage(),dashboard:mgDashboard,master:()=>{if(masterTab==='officials'){masterTab='tournaments';editMasterId=''}renderMaster()},'official-master':()=>{if(masterTab!=='officials'){masterTab='officials';editMasterId=''}renderMaster()},appointments:renderAppointments,'match-picker':renderMatchPicker,'tournament-review':renderTournamentReview,'tournament-goals':renderTournamentGoals,approval:renderApproval,analytics:renderAnalytics,promotion:renderPromotion,mypage:renderMyPage};
window.renderManagement=v=>{if(v==='dashboard'&&mode==='umpire'){show('mypage');return}if(managementViews[v])managementViews[v]();else if(v==='live')activeBanner();if(v==='history')$('#mg-backup-panel').hidden=mode!=='admin'};
// Complete backup includes management tables, preserving original v1 game backup import.
const fullBackupButton=document.createElement('button');fullBackupButton.textContent='システムJSON出力（360度評価を除く）';fullBackupButton.id='management-backup';fullBackupButton.onclick=async()=>{if(mode!=='admin')return;const epoch=opsEpoch;try{const operations=await rpc('hockey_ops_admin_export',{requested_role:mode});if(epoch!==opsEpoch||mode!=='admin')return;download('officials-management-'+dateStamp()+'.json',JSON.stringify({format:2,state,operations},null,2),'application/json')}catch(e){toast('全システムバックアップを作成できません：'+opsError(e))}};
const restoreButton=document.createElement('button');restoreButton.textContent='全システムJSON復元';restoreButton.id='management-restore';const restoreFile=document.createElement('input');restoreFile.type='file';restoreFile.accept='.json,application/json';restoreFile.hidden=true;
restoreButton.onclick=()=>restoreFile.click();restoreFile.onchange=async()=>{try{const data=JSON.parse(await restoreFile.files[0].text()),s=data.state;if(data.format!==2||!s||!s.matches?.length||!s.matches.every(valid)||!s.management||!['officials','teams','tournaments','games','tournamentReports','promotions','notifications','logs'].every(k=>Array.isArray(s.management[k]))||!s.management.acks||!s.management.tournaments.length)throw Error();if(!confirm('現在の試作データをバックアップで置き換えますか？'))return;state=s;state.matches.forEach(migrate);migrateMasterData(state.management);if(!state.matches.some(m=>m.id===state.active))state.active=state.matches[0].id;mgSave('全データ復元');location.reload()}catch{mgNotice('全システムJSONファイルを確認してください')}finally{restoreFile.value=''}};
const backupPanel=document.createElement('div');backupPanel.className='panel';backupPanel.id='mg-backup-panel';backupPanel.innerHTML='<h2>全システムバックアップ</h2><p class="muted">大会・アポイント・ゲーム評価・大会評価等の全データを保存します。</p>';backupPanel.append(fullBackupButton,restoreButton,restoreFile);$('#history').append(backupPanel);
refreshPortal();$('#startup-warning').hidden=true;

async function renderUmEvaluationArchive(){
 const el=$('#um-evaluation-archive');if(!el||mode!=='um')return;
 const epoch=opsEpoch,who=actor;el.innerHTML='<div class="panel"><h2>全大会の公開済み総合評価</h2><p>取得中…</p></div>';
 try{
  const data=await rpc('hockey_um_evaluation_history',{requested_role:'um'});
  if(!el.isConnected||mode!=='um'||actor!==who||epoch!==opsEpoch)return;
  const rows=Array.isArray(data)?data:[],people=[...new Map(rows.map(r=>[r.official,{id:r.official,name:r.officialName}])).values()].sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  el.innerHTML='<div class="panel"><h2>全大会の公開済み総合評価</h2><p class="muted">担当外を含む公開済み評価を閲覧できます。編集は担当大会のみです。</p>'+selectField('um-archive-person','アンパイア',people,'','選択してください')+'<div id="um-archive-list"></div></div>';
  const render=()=>{const reports=rows.filter(r=>r.official===$('#um-archive-person').value).sort((a,b)=>b.archiveTournament.start.localeCompare(a.archiveTournament.start));$('#um-archive-list').innerHTML=reports.map((r,i)=>'<details class="review-q"'+(i===0?' open':'')+'><summary>'+esc(r.archiveTournament.name)+' / '+esc(r.overall)+'点</summary>'+tournamentRadarHtml(r,reports,i)+personSummary(r)+'</details>').join('')||'<p class="muted">アンパイアを選択してください。</p>';el.querySelectorAll('[data-radar-compare]').forEach(x=>x.onchange=()=>{const i=Number(x.dataset.radarCompare);$('#radar-result-'+i).innerHTML=radarContents(reports[i],radarHistory(reports[i],reports),x.value)})};
  $('#um-archive-person').onchange=render;render();
 }catch(e){if(el.isConnected)el.innerHTML='<div class="panel"><h2>全大会の公開済み総合評価</h2><p class="notice">'+esc(opsError(e))+'</p><button id="um-archive-retry">再取得</button></div>';if($('#um-archive-retry'))$('#um-archive-retry').onclick=renderUmEvaluationArchive}
}
