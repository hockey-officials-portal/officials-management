/* Isolated fictional demonstration backend. Never contacts Supabase. */
function createDemoBackend(){
 const S=seedManagement(), now='2026-12-27T07:00:00Z', day='2026-12-19';
 const people=S.officials;
 people.push({id:'director1',name:'競技部長（架空）',type:'TO',grade:'T1',active:true},{id:'um3',name:'UM 丙（架空）',type:'UM',grade:'UM',active:true},{id:'td1',name:'TD 甲（架空）',type:'TD',grade:'T1',active:true},{id:'td2',name:'TD 乙（架空）',type:'TD',grade:'T2',active:true},{id:'pm1',name:'TO 乙（架空）',type:'TO',grade:'T2',active:true},{id:'pm2',name:'TO 丙（架空）',type:'TO',grade:'T2',active:true},{id:'jg3',name:'JG 丙（架空）',type:'JG',grade:'T2',active:true});
 const prefs=['富山県','石川県','福井県','東京都','大阪府','岐阜県','広島県','福岡県'];
 people.forEach((p,i)=>{p.name=p.name.replace('（架空）','')+'（架空）';p.jhaId=String(900000+i);p.kana='かくう '+['こう','おつ','へい','てい'][i%4];p.prefecture=prefs[i%8];p.block=blockForPrefecture(p.prefecture);p.types=[p.type];p.grades={[p.type]:p.grade};p.relatedTeams=p.affiliation?[p.affiliation]:[];p.contactEmail='demo'+(i+1)+'@example.invalid';p.active=true});
 people.find(p=>p.id==='um1').types.push('UMP');people.find(p=>p.id==='um1').grades.UMP='A';
 people.find(p=>p.id==='td1').types.push('TO');people.find(p=>p.id==='td1').grades.TO='T1';
 people.find(p=>p.id==='to1').types.push('JG');people.find(p=>p.id==='to1').grades.JG='T2';
 S.teams.forEach((t,i)=>{t.name='架空 '+['北','南','東','西','中央','海浜'][i]+'クラブ';t.uniforms=[{shirt:['赤','青','白','黄','紺','緑'][i],bottom:'黒',socks:'白',gk:'黄緑'},{shirt:'白',bottom:'紺',socks:'黒',gk:'橙'}]});
 const prior=(year,id)=>({id,name:year+'年度 架空全国大会',year:String(year),category:'全日本',categories:['男子'],start:year+'-10-17',end:year+'-10-18',minGrade:'B',venues:['架空中央コート']});
 S.tournaments.push(prior(2025,'t25'),prior(2024,'t24'),prior(2023,'t23'));
 S.tournaments.forEach(t=>{t.participants=people.filter(p=>p.type==='UMP').map(p=>p.id);t.ums=['t24','t23'].includes(t.id)?['um2','um3']:['um1','um2','um3'];t.tos=['to1','td1','pm1','pm2'];t.jgs=['jg1','jg2','jg3','to1'];t.tdId=['t23','t24'].includes(t.id)?'td2':'td1';t.pmIds=[];t.pmId='';t.teamIds=S.teams.map(x=>x.id);t.associationName='公益社団法人日本ホッケー協会（説明用）';t.courtPMs=t.id==='t1'?[{date:t.start,venue:t.venues[0],pmId:'to1'}]:[]});
 S.games.forEach((g,i)=>{g.category='男子';g.slots={...g.slots,to:'to1',tjg:'jg1',sjg:'jg2',sjg2:i===0?'jg3':'',ru:'u8',su:i===0?'u6':'',su2:i===0?'u7':'',vu:i===1?'u6':''};if(i===2)g.slots.um='um2';g.uniformSelection=Object.fromEntries(['A','B'].map(side=>[side,{teamId:g['team'+side],source:'1',colors:S.teams.find(t=>t.id===g['team'+side]).uniforms[0],partSets:Object.fromEntries(uniformParts.map(([p])=>[p,'1']))}]))});
 for(const t of S.tournaments.filter(t=>Number(t.year)<2026)){
  S.games.push({id:'g'+t.id,tid:t.id,number:'01',date:t.start,time:'10:00',duration:90,teamA:'tm1',teamB:'tm2',stage:'決勝',venue:t.venues[0],category:'男子',slots:{...blankSlots(),ump1:'u3',ump2:'u4',um:t.id==='t25'?'um2':'um3',to:'to1',tjg:'jg1',sjg:'jg2',ru:'u8'},status:'published',revision:1,updated:now});
 }
 migrateMasterData(S);
 const ratings=v=>Object.fromEntries(criteria.map(([k])=>[k,String(v)]));
 const diagram={v:1,view:'full',items:[{t:'a',p:[600,320]},{t:'b',p:[720,390]},{t:'u1',p:[635,330]},{t:'i1',p:[780,400]},{t:'arrow',p:[[580,280],[750,405]]}]};
 const matches=S.games.filter(g=>g.status==='published'&&g.id!=='g4').map((g,i)=>{
  const m=fresh();m.id='m-'+g.id;m.appointmentId=g.id;m.officialIds=[g.slots.ump1,g.slots.ump2];m.status=i===1?'draft':'complete';m.approval=i===1?'draft':i===2?'submitted':'published';m.meta={tournament:S.tournaments.find(t=>t.id===g.tid).name,number:g.number,date:g.date,venue:g.venue,teamA:S.teams.find(t=>t.id===g.teamA).name,teamB:S.teams.find(t=>t.id===g.teamB).name,um:people.find(p=>p.id===g.slots.um).name,umpA:people.find(p=>p.id===g.slots.ump1).name,umpB:people.find(p=>p.id===g.slots.ump2).name};
  for(const p of m.people)Object.assign(p,{ratings:ratings(80),overall:'80',good:'試合の流れを意識した判定と相手アンパイアとの協力。',improve:'サークル付近で深い位置を取る意識を高める。',summary:'架空のゲーム別評価です。',notes:['立ち上がりの判定基準を確認','PCの介入のタイミング','相手アンパイアとの協力','終盤も集中を維持'],selfAssessment:'自分のポジションを振り返った（架空）',umSharedNote:'UM共有用の架空メモ',events:[{id:'e-'+i,q:0,remaining:755,category:'コート図',text:'',kind:'観察事項',courtDiagram:diagram,courtPublic:true,courtComment:'より深い位置からプレーを見る。'},{id:'memo-'+i,q:1,remaining:420,category:'カード',kind:'観察事項',text:'選手への説明が明確だった（架空）。',important:true}]});
  return m;
 });
 S.tournamentGoals=S.tournaments.flatMap(t=>['u1','u3','u4'].map(id=>({id:'goal-'+t.id+id,tid:t.id,official:id,goal:'2028年度までに全国大会の決勝を担当できるアンパイアになる。',challenge:'サークル周辺の深いポジションと、介入タイミングを改善する。',updated:now})));
 S.tournamentReports=[];
 const makeReport=(t,id,um,status,score)=>{
  const games=matches.filter(m=>m.officialIds.includes(id)&&S.games.find(g=>g.id===m.appointmentId)?.tid===t.id).map(m=>{const p=m.people[m.officialIds.indexOf(id)];return {number:m.meta.number,date:m.meta.date,venue:m.meta.venue,teamA:m.meta.teamA,teamB:m.meta.teamB,person:{ratings:p.ratings,overall:p.overall,good:p.good,improve:p.improve,summary:p.summary},courtDiagrams:[{q:0,remaining:755,diagram,comment:'実際と望ましい位置を比較する架空の図'}]}});
  return {id:'tr-'+t.id+id,tid:t.id,official:id,um,evaluationUmIds:[um],ratings:ratings(score),overall:String(score),good:'落ち着いた試合管理と明確なシグナル。',improve:'判定の一貫性とポジショニング。',summary:'説明用の架空大会総合評価です。',status,updated:now,gameReviews:games};
 };
 for(const t of S.tournaments){S.tournamentReports.push(makeReport(t,'u3',t.id==='t25'?'um2':t.id==='t24'?'um3':'um1',t.id==='t1'?'submitted':'published',80));S.tournamentReports.push(makeReport(t,'u1','um1',t.id==='t1'?'draft':'published',80))}
 S.promotions=[{id:'pr1',official:'u3',status:'pending',note:'架空の昇格検討メモ'}];S.acks={};S.notifications=[];S.logs=[];
 const rows=new Map();
 const add=(kind,key,body)=>rows.set(kind+'|'+key,{kind,key,body:clone(body),version:1});
 for(const k of ['officials','teams','tournaments','games'])for(const b of S[k])add(k,b.id,b);
 for(const k of ['tournamentGoals','tournamentReports'])for(const b of S[k])add(k,b.tid+'/'+b.official,b);
 for(const b of S.promotions)add('promotions',b.official,b);
 for(const m of matches)add('matches',m.appointmentId,m);
 const ops=[], training=[{id:'training1',status:'published',title:'サークル内の判断とポジショニング（架空）',comment:'プレーの奥行きを確保して適切な角度から観察する。',category:'ポジショニング',diagram,updated:now},{id:'training2',status:'submitted',title:'相手アンパイアとの連携（架空）',comment:'必要な場面で視線を合わせる。',category:'優れた判定',diagram}];
 const put=(tid,kind,person,slot,body)=>ops.push({tid,kind,person,slot,body,version:1});
 for(const t of S.tournaments){
  put(t.id,'report',t.tdId,'TD',{status:'received',author:people.find(p=>p.id===t.tdId).name,overview:'運営は概ね順調だった。',technical:'TO・JG連携を確認。',issues:'資料の共有を早める。',recommend:'事前会議で役割を確認。',at:now});
  put(t.id,'report',t.ums[0],'UM',{status:t.id==='t1'?'submitted':'received',author:people.find(p=>p.id===t.ums[0]).name,overview:'目標・課題に沿った指導を実施した。',technical:'判定基準とポジションを共有。',issues:'試合後の時間確保。',recommend:'翌大会でも継続確認する。',at:now});
  for(const item of ['roster','goals','briefing','meeting'])put(t.id,'checklist','',item,{checked:true,by:'UM 甲（架空）',at:now});
  put(t.id,'technical','to1','TO',{status:t.id==='t1'?'submitted':'published',score:83.3,ratings:Object.fromEntries(opsCriteria.map(([k])=>[k,80])),good:'迅速な連携。',improve:'記録確認を徹底。',summary:'架空のTO評価。',evaluator:'TD 甲（架空）',at:now});
 }
 const docs=S.tournaments.map(t=>({id:'doc-'+t.id,tournament_id:t.id,title:'架空大会 ブリーフィング資料',category:'ブリーフィング資料',note:'説明用の資料です。',file_name:'briefing-demo.txt',object_path:t.id+'/briefing-demo.txt',created_at:now}));
 const files=new Map(docs.map(d=>[d.object_path,new Blob(['架空大会説明資料\n競技役員集合・ブリーフィング・試合後評価の確認。'],{type:'text/plain'})]));
 const accounts=people.slice(0,-2).map((p,i)=>({id:'acc'+i,officialId:p.id,email:p.contactEmail,role:p.type==='UM'?'um':p.type==='UMP'?'umpire':'official',active:i!==7,confirmed:i!==6}));
 let directorAccounts=[{email:'director@example.invalid',active:true}];
 const surveys=[],closed=new Set([2023,2024]),pubs=[];
 const scores=Array.from({length:16},(_,i)=>3.8+(i%5)/5);
 for(const t of S.tournaments){if(t.id==='t0')continue;const y=Number(t.year);for(const target of ['um1','um2','um3'])for(let i=1;i<=8;i++)surveys.push({tid:t.id,tournament:t.name,year:y,target,name:people.find(p=>p.id===target).name,respondentId:'u'+i,respondent:people.find(p=>p.id==='u'+i).name,answered:i<=(target==='um3'?3:6),formVersion:2,scores:scores.map((v,j)=>Math.min(5,Math.max(1,Math.round(v+(i+j)%3-1))))})}
 for(const year of [2023,2024])pubs.push({target:'um1',year,name:'UM 甲（架空）',count:6,scores:scores.map(x=>Math.round((x-(2024-year)*.3)*100)/100),good:'説明用：明確なブリーフィング、相互学習を促進。',improve:'説明用：個々のニーズを踏まえたフィードバック。',publishedOn:(year+1)+'-04-02',formVersion:2,seen:year===2023});
 const manualFiles=new Map(),manuals=Object.entries(manualAudienceLabels).map(([k,label],i)=>{
  const id='00000000-0000-4000-8000-'+String(100+i).padStart(12,'0'),path=id+'/00000000-0000-4000-8000-000000000001.pdf';
  const body='BT /F1 18 Tf 60 740 Td (DEMONSTRATION - '+(k==='all'?'All roles':k)+' operation manual) Tj ET';
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream'];
  let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((o,j)=>{offsets.push(pdf.length);pdf+=(j+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=pdf.length;pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  manualFiles.set(path,new Blob([pdf],{type:'application/pdf'}));
  return {id,title:label+' 操作説明資料（架空）',note:'デモ用のサンプルPDFです。実際の説明資料は管理者が登録できます。',audiences:[k],object_path:path,file_name:'demo-'+k+'.pdf',external_url:null,version:1,updated_at:now};
 });
 return {rows,ops,training,docs,files,accounts,directorAccounts,surveys,closed,pubs,manuals,manualFiles};
}

let demoBackend, demoRole='admin', demoActor='', demoDirector=false;
const demoJson=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}});
function demoRecord(kind,id){return demoBackend.rows.get(kind+'|'+id)?.body}
function demoList(kind){return [...demoBackend.rows.values()].filter(r=>r.kind===kind).map(r=>r.body)}
function demoSnapshot(role){
 const actor=demoActor,all=[...demoBackend.rows.values()], tournaments=demoList('tournaments');
 const tids=new Set(tournaments.filter(t=>role==='um'?(t.ums||[]).includes(actor):role==='umpire'?(t.participants||[]).includes(actor):role==='official'?(t.tdId===actor||demoList('games').some(g=>g.tid===t.id&&g.status==='published'&&(['to','tjg','sjg','sjg2'].some(k=>g.slots[k]===actor)||(t.courtPMs||[]).some(a=>a.date===g.date&&a.venue===g.venue&&a.pmId===actor)))):true).map(t=>t.id));
 const rows=all.filter(r=>{
  if(['admin','chief'].includes(role))return true;
  if(r.kind==='tournaments')return tids.has(r.key);
  if(r.kind==='officials')return role!=='umpire'||r.key===actor;
  if(r.kind==='teams')return role!=='umpire'&&tournaments.some(t=>tids.has(t.id)&&(t.teamIds||[]).includes(r.key));
  if(r.kind==='games')return role!=='umpire'&&tids.has(r.body.tid)&&(role!=='official'||demoRecord('tournaments',r.body.tid)?.tdId===actor||r.body.status==='published'&&(['to','tjg','sjg','sjg2'].some(k=>r.body.slots[k]===actor)||(demoRecord('tournaments',r.body.tid)?.courtPMs||[]).some(a=>a.date===r.body.date&&a.venue===r.body.venue&&a.pmId===actor)));
  if(r.kind==='matches')return role==='um'&&demoRecord('games',r.key)?.slots.um===actor;
  if(['tournamentGoals','tournamentReports'].includes(r.kind))return tids.has(r.body.tid)&&(role==='um'||role==='umpire'&&r.body.official===actor&&(r.kind==='tournamentGoals'||r.body.status==='published'));
  return false;
 });
 if(['um','official'].includes(role)&&tournaments.some(t=>role==='um'?t.ums.includes(actor):t.tdId===actor)){
  for(const r of all.filter(r=>r.kind==='teams'&&!rows.some(x=>x.kind===r.kind&&x.key===r.key)))rows.push({...r,kind:'teamCandidates',body:{id:r.key,name:r.body.name,gender:r.body.gender,categories:r.body.categories}});
 }
 return {role,official:actor,availableModes:[role],rows:clone(rows)};
}
function demo360Load(b){
 const D=demoBackend,role=b.requested_role,y=b.fiscal_year||2026,closed=D.closed.has(y),all=D.surveys.filter(x=>x.year===y),targetIds=[...new Set(all.map(x=>x.target))];
 if(role==='umpire')return {role,assignments:D.surveys.filter(s=>s.respondentId===demoActor).map(({scores,respondentId,respondent,...s})=>({...s,closed:D.closed.has(s.year)}))};
 if(role==='um')return {role,published:D.pubs.filter(p=>p.target===demoActor).map(({target,...p})=>p).sort((a,b)=>b.year-a.year)};
 const catalog=demoList('tournaments').filter(t=>Number(t.year)===y).map(t=>({id:t.id,name:t.name,opened:all.some(s=>s.tid===t.id),end:t.end}));
 const annual=targetIds.map(id=>{const rows=all.filter(x=>x.target===id),a=rows.filter(x=>x.answered),distinct=new Set(a.map(x=>x.respondentId)).size,p=D.pubs.find(p=>p.year===y&&p.target===id),r={target:id,name:rows[0].name,expected:rows.length,answered:a.length,distinct,published:!!p};if(role==='chief'&&closed&&distinct>=5){r.formVersion=2;r.scores=Array.from({length:16},(_,i)=>{const v=a.map(x=>x.scores[i]).filter(v=>v>0);return v.length>=5?Math.round(v.reduce((x,y)=>x+y,0)/v.length*100)/100:null});r.comments=[{category:'good',comment:'質問を受け付け、具体的な助言が多かった。（架空）'},{category:'improve',comment:'他のアンパイアとの意見交換を増やしてほしい。（架空）'}];r.publication=p}return r});
 return {role,years:[2026,2025,2024,2023],year:y,currentYear:2026,formVersion:2,closed,catalog,status:all.filter(s=>s.tid===b.tournament_id).map(s=>({target:s.target,targetName:s.name,respondent:s.respondent,respondentId:s.respondentId,answered:s.answered})),annual};
}
function demo360Action(b){const D=demoBackend,y=b.fiscal_year,p=b.payload,op=b.operation,role=b.requested_role;
 if(op==='open'){if(D.closed.has(y))throw Error('UM360_CLOSED');const t=demoRecord('tournaments',b.tournament_id);if(D.surveys.some(x=>x.tid===t.id))throw Error('UM360_EXISTS');for(const target of t.ums)for(const id of t.participants)if(id!==target)D.surveys.push({tid:t.id,tournament:t.name,year:y,target,name:demoRecord('officials',target)?.name,respondentId:id,respondent:demoRecord('officials',id)?.name,answered:false,formVersion:2,scores:[]})}
 if(op==='submit'){const r=D.surveys.find(x=>x.tid===b.tournament_id&&x.target===b.target_id&&x.respondentId===demoActor);if(!r||r.answered||D.closed.has(y))throw Error('UM360_DUPLICATE');r.answered=true;r.scores=p.scores}
 if(op==='close'){if(role!=='chief'||y>=2026)throw Error('UM360_YEAR_OPEN');D.closed.add(y)}
 if(op==='publish'){const r=demo360Load({...b,requested_role:'chief'}).annual.find(x=>x.target===b.target_id);if(role!=='chief'||!r?.scores||r.published)throw Error('UM360_FORBIDDEN');D.pubs.push({target:r.target,year:y,name:r.name,count:r.answered,scores:r.scores,good:p.good,improve:p.improve,publishedOn:'2026-12-27',formVersion:2,seen:false})}
 if(op==='seen'){const r=D.pubs.find(x=>x.target===demoActor&&x.year===y);if(r)r.seen=true}
 return {ok:true};
}
function demoOps(b){const D=demoBackend,role=b.requested_role,tid=b.tournament_id,t=demoRecord('tournaments',tid),catalog=demoList('tournaments').map(t=>({id:t.id,name:t.name,start:t.start,end:t.end,category:t.category})),um=role==='um'&&t?.ums.includes(demoActor),td=role==='official'&&t?.tdId===demoActor,admin=role==='admin',director=demoDirector;
 return {catalog,rows:D.ops.filter(x=>x.tid===tid&&(admin||x.kind==='report'&&((role==='chief'||director)&&['submitted','received','returned'].includes(x.body.status)||(um||td)&&(x.person===demoActor||['submitted','received'].includes(x.body.status)))||x.kind==='checklist'&&um||x.kind==='technical'&&(td||director||x.person===demoActor&&x.body.status==='published'))).map(({tid,...x})=>x),roster:t?[...new Set([...t.tos,...t.jgs])].map(id=>({id,name:demoRecord('officials',id)?.name,to:t.tos.includes(id),jg:t.jgs.includes(id)})):[],self:demoActor,canChecklist:admin||um,canReadChecklist:admin||um,canTechnicalEdit:admin||td,canTechnicalReview:director,canTechnicalRead:admin||td||director,director,reportRoles:um?['UM']:td?['TD']:[],archiveRole:admin||role==='chief'||director?'both':role==='um'?'UM':role==='official'&&hasRole(demoRecord('officials',demoActor),'TD')?'TD':null,reportTargets:t?[...t.ums.map(id=>({id,name:demoRecord('officials',id)?.name,role:'UM'})),{id:t.tdId,name:demoRecord('officials',t.tdId)?.name,role:'TD'}]:[]};
}
function demoOpsWrite(b){
 if(b.record_kind==='checklist'){
  const t=demoRecord('tournaments',b.tournament_id),ids=opsChecklistGroups.flatMap(([,items])=>items.map(([id])=>id));
  if(!t||!(b.requested_role==='admin'||b.requested_role==='um'&&t.ums.includes(demoActor))||b.person_id!==''||!ids.includes(b.record_slot)||b.operation!=='save'||typeof b.payload?.checked!=='boolean')throw Error('OPS_FORBIDDEN');
  const current=demoBackend.ops.find(r=>r.tid===b.tournament_id&&r.kind==='checklist'&&r.person===''&&r.slot===b.record_slot);
  if(b.expected_version!==(current?.version||0))throw Error('OPS_CONFLICT');
 }
 let r=demoBackend.ops.find(r=>r.tid===b.tournament_id&&r.kind===b.record_kind&&r.person===b.person_id&&r.slot===b.record_slot);if(!r){r={tid:b.tournament_id,kind:b.record_kind,person:b.person_id,slot:b.record_slot,body:{},version:0};demoBackend.ops.push(r)}
 const op=b.operation,p=b.payload,actor=demoRecord('officials',demoActor)?.name||'管理者（架空）';
 if(b.record_kind==='checklist')r.body={checked:p.checked,by:actor,at:new Date().toISOString()};
 else if(['save','submit'].includes(op))r.body={...p,status:op==='save'?'draft':'submitted',author:demoRecord('officials',b.person_id)?.name,evaluator:actor,score:p.ratings?Object.values(p.ratings).reduce((a,v)=>a+Number(v),0)/6:null,editedByAdmin:demoRole==='admin'};
 else r.body={...r.body,status:{receive:'received',approve:'approved',publish:'published',return:'returned'}[op],returnReason:p.reason||''};
 r.version++;return r;
}
async function demoFetch(url,options={}){
 // Never fall through to network. This demonstration does not read live credentials or data.
 try{
  const u=new URL(String(url),'https://demo.invalid'),path=u.pathname,method=options.method||'GET',D=demoBackend;
  let b={};if(typeof options.body==='string'){try{b=JSON.parse(options.body)}catch{}}
  if(path==='/auth/v1/token')return demoJson({access_token:'DEMO-ONLY',refresh_token:'DEMO-ONLY',expires_in:86400});
  if(path.startsWith('/auth/'))return demoJson({});
  if(path.startsWith('/rest/v1/rpc/')){
   const fn=path.split('/').pop();
   if(fn==='hockey_load_mode')return demoJson(demoSnapshot(b.requested_role||demoRole));
   if(fn==='hockey_ops_flags')return demoJson({director:demoDirector});
   if(fn==='hockey_save_mode'){const out=[];for(const c of b.changes){const old=D.rows.get(c.kind+'|'+c.key),role=b.requested_role;
     if(role==='official'||role==='um'){
      const t=demoRecord('tournaments',c.kind==='tournaments'?c.key:c.kind==='teams'?c.tournament_id:c.body.tid),allowed=role==='official'?t?.tdId===demoActor:t?.ums.includes(demoActor);
      if(['teams','tournaments','games'].includes(c.kind)&&!allowed||role==='official'&&!['teams','tournaments','games'].includes(c.kind))throw Error('FORBIDDEN_MASTER');
     }
     const body=b.requested_role==='official'&&old?{...old.body,...c.body}:c.body,version=(old?.version||0)+1;D.rows.set(c.kind+'|'+c.key,{kind:c.kind,key:c.key,body:clone(body),version});out.push({kind:c.kind,key:c.key,version})}return demoJson(out)}
   if(fn==='hockey_delete_master_mode'){D.rows.delete(b.record_kind+'|'+b.record_id);return demoJson({deleted:true,kind:b.record_kind,key:b.record_id})}
   if(fn==='hockey_set_court_pms'){const r=D.rows.get('tournaments|'+b.tournament_id);r.body.courtPMs=b.assignments;r.version++;return demoJson({key:r.key,assignments:b.assignments,version:r.version})}
   if(fn==='hockey_ops_load')return demoJson(demoOps(b));
   if(fn==='hockey_ops_write')return demoJson(demoOpsWrite(b));
   if(fn==='hockey_um_evaluation_history'){
    if(b.requested_role!=='um')throw Error('OPS_FORBIDDEN');
    return demoJson(demoList('tournamentReports').filter(r=>r.status==='published').map(r=>({...Object.fromEntries(['tid','official','status','ratings','overall','good','improve','summary'].map(k=>[k,r[k]])),officialName:demoRecord('officials',r.official)?.name||r.official,archiveTournament:demoRecord('tournaments',r.tid)})));
   }
   if(fn==='hockey_ops_report_history'){const slot=['chief','admin'].includes(b.requested_role)||demoDirector?'both':b.requested_role==='um'?'UM':'TD',reports=D.ops.filter(x=>x.kind==='report'&&(slot==='both'||x.slot===slot)&&['submitted','received'].includes(x.body.status));return demoJson({role:slot,catalog:demoList('tournaments').filter(t=>reports.some(r=>r.tid===t.id)).map(t=>({id:t.id,name:t.name,start:t.start})),rows:reports.filter(x=>x.tid===b.tournament_id)})}
   if(fn==='hockey_ops_admin_export')return demoJson(D.ops);
   if(fn==='hockey_director_admin'){if(b.operation==='grant')D.directorAccounts.push({email:b.email_address,active:true});if(b.operation==='revoke')D.directorAccounts=D.directorAccounts.filter(x=>x.email!==b.email_address);return demoJson(D.directorAccounts)}
   if(fn==='hockey_training_load')return demoJson({items:['admin','chief','um'].includes(demoRole)?D.training:D.training.filter(x=>x.status==='published'),canReview:['admin','chief'].includes(demoRole),canSubmit:['admin','um'].includes(demoRole)});
   if(fn==='hockey_training_write'){if(b.operation==='submit')D.training.push({id:uid(),...b.payload,status:'submitted'});else{const x=D.training.find(x=>x.id===b.example_id);if(x)x.status=b.operation==='publish'?'published':'withdrawn'}return demoJson({ok:true})}
   if(fn==='hockey_manual_list'){
    const keys=['all'],role=b.requested_role;
    if(role==='official'){const p=demoRecord('officials',demoActor);for(const k of ['TD','TO','JG'])if(hasRole(p,k))keys.push(k)}
    else keys.push(role);
    if(demoDirector)keys.push('director');
    return demoJson({roles:keys,canEdit:role==='admin',items:D.manuals.filter(m=>role==='admin'||m.audiences.some(k=>keys.includes(k)))});
   }
   if(fn==='hockey_manual_write'){
    if(b.requested_role!=='admin')throw Error('MANUAL_FORBIDDEN');
    const old=D.manuals.find(m=>m.id===b.manual_id),v=old?.version||0;if(v!==b.expected_version)throw Error('MANUAL_CONFLICT');
    if(b.operation==='delete'){D.manuals=D.manuals.filter(m=>m.id!==b.manual_id);return demoJson({ok:true,oldPath:old?.object_path})}
    const next={id:b.manual_id,...b.payload,version:v+1,updated_at:new Date().toISOString()};
    D.manuals=D.manuals.filter(m=>m.id!==b.manual_id);D.manuals.unshift(next);return demoJson({ok:true,version:v+1,oldPath:old?.object_path===next.object_path?null:old?.object_path});
   }
   if(fn==='hockey_360_load')return demoJson(demo360Load(b));
   if(fn==='hockey_360_action')return demoJson(demo360Action(b));
   if(fn==='hockey_360_notice')return demoJson(demoRole==='umpire'?D.surveys.filter(s=>s.respondentId===demoActor&&!s.answered&&!D.closed.has(s.year)).length:demoRole==='um'?D.pubs.filter(p=>p.target===demoActor&&!p.seen).length:0);
  }
  if(path==='/rest/v1/hockey_tournament_documents'){
   if(method==='GET')return demoJson(D.docs.filter(x=>x.tournament_id===u.searchParams.get('tournament_id')?.replace('eq.','')));
   if(method==='POST'){D.docs.push({...b,id:b.id||uid(),created_at:new Date().toISOString()});return demoJson({ok:true})}
   const id=u.searchParams.get('id')?.replace('eq.',''),r=D.docs.find(x=>x.id===id);
   if(method==='PATCH'&&r)Object.assign(r,b);
   if(method==='DELETE')D.docs=D.docs.filter(x=>x.id!==id);
   return demoJson({ok:true});
  }
  if(/^\/storage\/v1\/object\/(authenticated\/)?operation-manuals(?:\/|$)/.test(path)){
   const key=decodeURIComponent(path.replace(/^\/storage\/v1\/object\/(authenticated\/)?operation-manuals\/?/,''));
   if(method==='GET')return D.manualFiles.has(key)?new Response(D.manualFiles.get(key),{status:200}):demoJson({message:'資料がありません'},404);
   if(demoRole!=='admin')return demoJson({message:'MANUAL_FORBIDDEN'},403);
   if(method==='POST'||method==='PUT')D.manualFiles.set(key,options.body);
   if(method==='DELETE')for(const k of b.prefixes||[])D.manualFiles.delete(k);
   return demoJson({ok:true});
  }
  if(path.startsWith('/storage/v1/object/')){
   const key=decodeURIComponent(path.replace(/^\/storage\/v1\/object\/(authenticated\/)?tournament-documents\/?/,''));
   if(method==='GET')return new Response(D.files.get(key)||new Blob(['架空資料']),{status:200});
   if(method==='POST'||method==='PUT')D.files.set(key,options.body);
   if(method==='DELETE')for(const k of b.prefixes||[])D.files.delete(k);
   return demoJson({ok:true});
  }
  if(path==='/functions/v1/officials-account-admin'){
   if(b.action==='list')return demoJson({accounts:D.accounts});
   if(b.action==='history')return demoJson({history:[]});
   const a=D.accounts.find(a=>a.id===b.id);
   if(['invite','link_existing'].includes(b.action))D.accounts.push({id:uid(),officialId:b.officialId,email:b.email,role:'umpire',active:true,confirmed:b.action==='link_existing'});
   if(a){if(b.action==='stop')a.active=false;if(b.action==='resume')a.active=true;if(b.action==='unlink')a.officialId=null;if(b.officialId)a.officialId=b.officialId;if(b.role)a.role=b.role}
   return demoJson({message:'架空アカウントの操作を模擬しました。メール送信・実際の認証情報変更は行いません。'});
  }
  return demoJson({message:'デモ用：この外部操作は接続しません。'},400);
 }catch(e){return demoJson({message:String(e.message||e)},400)}
}
async function startDemo(){
 demoBackend=createDemoBackend();window.fetch=demoFetch;
 cloudSession={access_token:'DEMO-ONLY',refresh_token:'DEMO-ONLY',expires:Date.now()+86400000};
 const panel=document.createElement('div');panel.className='panel';panel.innerHTML='<h2>説明・操作練習モード（架空データ）</h2><p>このページではすべての役割を管理者として試せます。本番Supabaseへの接続・メール送信は行いません。再読み込みすると初期データに戻ります。</p><div class="subgrid">'+selectField('demo-mode-pick','確認する役割',[{id:'admin',name:'管理者'},{id:'chief',name:'審判部長'},{id:'director',name:'競技部長'},{id:'um',name:'UM'},{id:'umpire',name:'アンパイア本人'},{id:'official',name:'TD・TO・JG'}],'admin')+'<label>確認する架空役員<select id="demo-actor-pick"></select></label></div><div class="row wrap"><button id="demo-mode-apply" class="primary">役割・本人を切り替える</button><button id="demo-reset-all">操作練習データを初期状態に戻す</button></div>';
 $('#cloud-app').insertBefore(panel,$('.mainnav'));
 function actors(){const m=$('#demo-mode-pick').value,ids=demoList('officials').filter(p=>m==='um'?hasRole(p,'UM'):m==='umpire'?hasRole(p,'UMP'):m==='official'?['TD','TO','JG'].some(r=>hasRole(p,r)):m==='director'?p.id==='director1':false);$('#demo-actor-pick').innerHTML=opt(ids,ids[0]?.id,'—');if(ids.length)$('#demo-actor-pick').value=ids[0].id}
 actors();$('#demo-mode-pick').onchange=actors;
 $('#demo-mode-apply').onclick=async()=>{if(opsBusy||accountBusy)return toast('処理中です');if(!await window.cloudFlush())return; if(!confirm('役割を切り替えます。未登録の入力は破棄されます。'))return;const selected=$('#demo-mode-pick').value;demoDirector=selected==='director';demoRole=demoDirector?'official':selected;demoActor=$('#demo-actor-pick').value;await cloudLoad(demoRole)};
 $('#demo-reset-all').onclick=()=>{if(confirm('すべての架空データ（TMS含む）を初期状態に戻しますか？')){for(let i=localStorage.length-1;i>=0;i--){let k=localStorage.key(i);if(k&&['officials-tms-link-v1:','officials-tms-link-v2:','hockey-public-demo-v376:','hockey-public-demo-v378:','hockey-demo-pub-off:'].some(prefix=>k.startsWith(prefix)))localStorage.removeItem(k)}location.reload()}};
 await cloudLoad('admin');
 $('#cloud-logout').hidden=true;$('#cloud-seed').hidden=true;
}
