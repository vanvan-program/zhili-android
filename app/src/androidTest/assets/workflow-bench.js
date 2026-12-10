const rows=S.items.filter(i=>i.category==='QA1221'),task=rows.find(i=>i.kind==='task');
const total=S.allCategories?.find(c=>c.name==='QA1221')?.count??rows.length;
if(total!==5000||!task||S.totalItems!=null&&rows.length!==1)throw Error('active snapshot or archive count');
nav('today');
const original=api,times=[],transfers=[];
try{
 for(let n=0;n<7;n++){
   let changed=0;
   api=(op,p)=>{
     const result=original(op,p);
     if(op==='state')changed+=result.items?.length||0;
     if(op==='toggle'&&result.item)changed++;
     return result;
   };
   const start=performance.now();
   action('toggle',task.id);
   void $('#todayFocus progress').getBoundingClientRect();
   times.push(Math.round(performance.now()-start));transfers.push(changed);
   if(S.build>=34&&changed!==1)throw Error('unexpected rows '+changed);
 }
 if(S.build>=34){
   let calls=0;api=(op,p)=>{calls++;return original(op,p);};
   tickToday();if(calls)throw Error('minute tick queried native state');
 }
}finally{api=original;}
return JSON.stringify({rows:total,activeRows:rows.length,toggleMs:times,rowsReturned:transfers});
