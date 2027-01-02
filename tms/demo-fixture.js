/* Synthetic fixtures. No actual JHA records, identities, credentials or signatures. */
const TMSDemoFixture=(()=>{
 function make(t,teamIds,games,RosterCore){
  const d={playerLimit:18,rosters:{},games:{}};
  if(!t)return d;
  teamIds.forEach((id,i)=>{
   const prefix='demo_'+String(t.id).replace(/[^A-Za-z0-9_-]/g,'_')+'_'+String(id).replace(/[^A-Za-z0-9_-]/g,'_');
   const label=['北','南','東','西','中央','海浜'][i%6]+(i>=6?String(i+1):'');
   const players=Array.from({length:20},(_,j)=>({id:prefix+'_p'+(j+1),number:j+1,name:'架空 '+label+'選手'+String(j+1).padStart(2,'0'),kana:'カクウ '+['キタ','ミナミ','ヒガシ','ニシ','チュウオウ','カイヒン'][i%6]+'センシュ'+String(j+1),ageGrade:String(19+j%12),position:j===0||j===17?'GK':j<5?'FB':j<11?'MF':'FW',captain:j===1}));
   const staff=['監督','コーチ','手当てする者','その他役員'].map((role,j)=>({id:prefix+'_s'+j,name:'架空 '+label+['監督','コーチ','医療','スタッフ'][j],role,roleDetail:j===3?'チームスタッフ':''}));
   const body=RosterCore.validate({manager:staff[0].name,players,staff,jhaTeamId:'DEMO_'+id});
   d.rosters[id]={version:1,body:{...body,source:'JHA'}};
  });
  const published=games.filter(g=>g.tid===t.id&&g.status==='published').sort((a,b)=>(a.date+' '+a.time).localeCompare(b.date+' '+b.time)||String(a.number).localeCompare(String(b.number)));
  // Main tournament: regular final, SO final, in-progress and pre-match.
  published.forEach((g,i)=>{
   if(!d.rosters[g.teamA]||!d.rosters[g.teamB]||g.teamA===g.teamB)return;
   const state=i===0?'done':i===1?'done':i===2?'live':'wait',so=i===1;
   const b={status:state,home:0,away:0,events:[],lineups:{},sheets:{},shootout:{firstTeam:'',attempts:[]},note:'',published:state==='done'};
   for(const tm of [g.teamA,g.teamB]){
    const ro=d.rosters[tm].body,ids=ro.players.slice(0,state==='wait'?16:18).map(p=>p.id),starts=ids.slice(0,11);
    b.sheets[tm]=RosterCore.build(ro,ids,starts,ro.staff.map(s=>s.id),18);b.lineups[tm]=starts;
   }
   const A=g.teamA,B=g.teamB,p=(tm,n)=>b.sheets[tm].players.find(x=>x.number===n).id;
   const ev=(tm,n,type,minute)=>({id:g.id+'_ev'+(b.events.length+1),team:tm,player:p(tm,n),type,minute,quarter:Math.max(1,Math.ceil(minute/15)),qmin:minute-(Math.max(1,Math.ceil(minute/15))-1)*15,second:0,...(type==='YC'?{suspension:5}:{})});
   if(state==='done'&&!so){b.events.push(ev(A,7,'FG',8));b.events.push(ev(B,5,'PC',16));b.events.push(ev(A,12,'SUB',22));b.events.push(ev(A,12,'PC',29));b.events.push(ev(B,6,'YC',37));b.events.push(ev(A,9,'PS',51));b.home=3;b.away=1}
   if(so){b.events.push(ev(A,7,'FG',12));b.events.push(ev(B,9,'PC',39));b.home=1;b.away=1;b.shootout.firstTeam=A;
    const goalsA=[true,false,true,true,false],goalsB=[true,false,false,true,false];
    for(let k=0;k<10;k++){const a=k%2===0,round=Math.floor(k/2),tm=a?A:B,other=a?B:A;b.shootout.attempts.push({id:g.id+'_so'+k,team:tm,attacker:p(tm,round+2),defender:p(other,1),result:(a?goalsA:goalsB)[round]?'goal':'miss',note:''})}
   }
   if(state==='live'){b.events.push(ev(A,7,'FG',7));b.events.push(ev(B,12,'SUB',10));b.events.push(ev(B,4,'GC',13));b.home=1;b.away=0}
   d.games[g.id]={version:1,body:b};
  });
  return d;
 }
 return {make};
})();
if(typeof module!=='undefined')module.exports=TMSDemoFixture;
