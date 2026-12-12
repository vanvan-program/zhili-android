// HTML comparison and motion fixtures use ephemeral records supplied by the prototype.
// The transfer-page instrument exercises the real asynchronous SQLite path separately.
const nativeArchiveRequest=requestArchivePage;
requestArchivePage=(request,p)=>{
 const rows=S.items.filter(i=>(!p.category||i.category===p.category)&&(!p.kind||i.kind===p.kind)&&
   (!p.tag||(i.tags||[]).includes(p.tag))&&(!p.query||[i.title,i.detail,i.category,...(i.tags||[]),...(i.checks||[]).map(c=>c.text)].join(' ').toLowerCase().includes(p.query.toLowerCase())));
 const start=p.before==null?0:rows.findIndex(item=>item.id===p.before)+1;
 archiveResult(request,JSON.stringify({items:rows.slice(start,start+40),more:rows.length>start+40}));
};
window.restoreArchiveRequest=()=>{requestArchivePage=nativeArchiveRequest;archiveFilterKey='';};
