const assert=(value,label)=>{if(!value)throw Error(label);};
const title='QA1221 重名清单';
api('edit',{item:{kind:'checklist',category:'QA编辑',title,checks:[{text:'记录温度',done:true},{text:'记录温度',done:false}]}});
api('edit',{item:{kind:'task',category:'QA编辑',title:'报告',endAt:'2026-12-11T15:00',due:Date.parse('2026-12-10T20:00')}});
api('edit',{item:{kind:'event',category:'QA编辑',title:'研讨会',startAt:'2026-12-12T09:00',endAt:'2026-12-12T10:30'}});
api('edit',{item:{kind:'task',category:'QA编辑',title:'还书',planDate:'2026-12-14'}});
refresh();
const record=S.items.find(i=>i.title===title);
editor(record);sheet.querySelector('[name=title]').value=title+'复核';
$('#sheetForm').requestSubmit();
let checks=byId(record.id).checks;
assert(checks.length===2&&checks[0].done&&!checks[1].done&&checks[0].id!==checks[1].id,'duplicate states');
const savedId=checks[0].id;
editor(byId(record.id));
const kind=sheet.querySelector('[name=kind]');
sheet.querySelector('[name=checkText]').value='切换后保留';
for(const value of ['habit','checklist']){kind.value=value;kind.dispatchEvent(new Event('change',{bubbles:true}));
 if(value==='habit')assert(sheet.querySelector('[name=clock]').nextElementSibling.classList.contains('journal-choice'),'custom time picker');}
assert(sheet.querySelector('[name=checkText]').value==='切换后保留','kind draft retention');
closeSheet();
editor(byId(record.id));const first=sheet.querySelector('.check-edit-row');
first.querySelector('textarea').value='读数';first.querySelector('[data-check-action=down]').click();
$('#sheetForm').requestSubmit();
checks=byId(record.id).checks;
assert(!checks[0].done&&checks[1].id===savedId&&checks[1].done&&checks[1].text==='读数','rename and reorder');
detail(record.id);
const form=$('#sheetForm');
form.elements.title.value=title+'再检查';
form.elements.detail.value='保留内容';
form.elements['check-0'].click();
form.elements.hiddenFromAgenda.click();
sheet.querySelector('[data-a=edit]').click();
assert(form.elements.title.value===title+'再检查'&&form.elements.detail.value==='保留内容','quick edit transfer');
goBack();
assert($('#discardChanges').open,'unsaved changes across editors');
$('#keepEditing').click();
assert(sheet.open&&form.elements.detail.value==='保留内容','continue editing');
form.requestSubmit();
const updated=byId(record.id);
assert(!sheet.open&&updated.hiddenFromAgenda&&updated.checks.every(step=>step.done)&&updated.checks[1].id===savedId,'retain checked items, identity and visibility');
detail(record.id);
form.elements.title.value='未保存';
goBack();
$('#discardEdits').click();
assert(!sheet.open&&byId(record.id).title===title+'再检查','discard leaves persisted record intact');
const real=api;
try{
 for(const format of ['md','csv']){
   let text='';
   api=(op,p)=>{if(op==='export'){text=p.text;return true;}return real(op,p);};
   exportDialog(format);
   $('#sheetForm').elements.category.value='QA编辑';
   $('#sheetForm').requestSubmit();
   for(const date of ['2026-12-11','2026-12-10','2026-12-12','2026-12-14','15:00','20:00','09:00','10:30'])
     assert(text.includes(date),format+' missing '+date);
 }
}finally{api=real;}
const target=S.items.find(i=>i.title==='QA1221 测速');
api('edit',{item:{kind:'note',title:'QA1221 并发新增',category:'QA编辑'}});
action('toggle',target.id);
assert(api('exportItems',{category:'QA编辑'}).some(i=>i.title==='QA1221 并发新增')&&S.itemRevision===api('state',{}).itemRevision,'revision mismatch recovery');
return 'duplicate state, rename, reorder, editor transfer, keep and discard, MD/CSV timing, stale revision recovery passed';
