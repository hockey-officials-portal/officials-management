/* Explicit projection used only in the same-browser fictitious demo. Real data is projected in SQL. */
(function(root){
 const arr=v=>Array.isArray(v)?v:[];
 const num=v=>Number.isFinite(+v)?+v:0;
 const safePosition=v=>['GK','FB','DF','MF','FW','FP'].includes(v)?v:'';
 function project(t){
   const matches=arr(t.matches).map(m=>{
     const p=tid=>arr(m.sheets?.[tid]?.players).filter(x=>x.dnp!==true).map(x=>({number:num(x.number),position:safePosition(x.position),starter:arr(m.lineups?.[tid]).includes(x.id)}));
     return {id:m.id,no:m.no,date:m.date,time:m.time,venue:m.pitch,group:m.group||'全体',a:m.a,b:m.b,status:m.status,home:num(m.home),away:num(m.away),confirmed:m.status==='done'&&m.published===true,
       playersA:m.status==='wait'?[]:p(m.a),playersB:m.status==='wait'?[]:p(m.b),events:m.status==='wait'?[]:arr(m.events).filter(x=>['FG','PC','PS','GC','YC','RC','SUB'].includes(x.type)).map(x=>({minute:num(x.minute),quarter:x.quarter,team:x.team,type:x.type,number:arr(m.sheets?.[x.team]?.players).find(y=>y.id===x.player)?.number??null})),so:arr(m.shootout?.attempts).map(x=>({team:x.team,result:x.result==='goal'?'goal':'miss'}))};
   });
   return {id:t.id,name:t.name,category:t.category,start:t.start,end:t.end,teams:arr(t.teams).filter(x=>matches.some(m=>[m.a,m.b].includes(x.id))).map(x=>({id:x.id,name:x.name})),matches};
 }
 function rankings(t,group){
   const matches=t.matches.filter(m=>m.group===group),ids=[...new Set(matches.flatMap(m=>[m.a,m.b]))],rows=ids.map(id=>({id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0})),goals=new Map();
   for(const m of matches.filter(m=>m.confirmed)){
     const a=rows.find(x=>x.id===m.a),b=rows.find(x=>x.id===m.b);if(!a||!b)continue;
     a.p++;b.p++;a.gf+=m.home;a.ga+=m.away;b.gf+=m.away;b.ga+=m.home;
     if(m.home>m.away){a.w++;b.l++;a.pts+=3}else if(m.home<m.away){b.w++;a.l++;b.pts+=3}else{a.d++;b.d++;a.pts++;b.pts++}
     for(const e of m.events.filter(e=>['FG','PC','PS'].includes(e.type)&&e.number!=null)){const k=e.team+':'+e.number,x=goals.get(k)||{team:e.team,number:e.number,FG:0,PC:0,PS:0,total:0};x[e.type]++;x.total++;goals.set(k,x)}
   }
   return {rows:rows.sort((a,b)=>b.pts-a.pts||b.w-a.w||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.id.localeCompare(b.id)),goals:[...goals.values()].sort((a,b)=>b.total-a.total||a.team.localeCompare(b.team)||a.number-b.number)};
 }
 const api={project,rankings};if(typeof module!=='undefined')module.exports=api;else root.LiveProjection=api;
})(globalThis);
