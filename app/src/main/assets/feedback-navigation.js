'use strict';

const boardDate=()=>boardDateKey?new Date(boardDateKey+'T00:00'):day();
function movedDate(date,days){
 const next=new Date(date);next.setDate(next.getDate()+days);return next;
}
function selectBoardDate(date){
 const key=ymd(date);
 boardDateKey=key===todayKey()?'':key;
 showCompleted=false;renderToday();$('#view-today').scrollTop=0;
}
function pickBoardDate(){
 modal('选择日期',field('看板日期',input('boardDate',ymd(boardDate()),'date','required min="0001-01-01" max="9999-12-31"')),
   btn('回到今天','boardToday','','secondary')+saveButton('查看'),f=>{
     const selected=new Date(f.get('boardDate')+'T00:00');
     closeSheet();selectBoardDate(selected);
   });
}
function editArchiveChips(){
 const hidden=new Set(S.options.hiddenArchiveChips||[]),names=categories();
 modal('归档分类栏','<p class="hint">勾选要显示在归档顶部的分类。</p>'+names.map(c=>'<label class="selectline"><input type="checkbox" name="shown" value="'+esc(c)+'" '+(hidden.has(c)?'':'checked')+'>'+esc(c)+'</label>').join(''),
   btn('编辑分类名称与顺序','categories','','secondary')+saveButton('保存显示项'),f=>{
     const shown=new Set(f.getAll('shown'));
     if(cat&&!shown.has(cat))cat='';
     prefs({hiddenArchiveChips:names.filter(c=>!shown.has(c))});closeSheet();
   });
}
function remainingThisWeek(now,dates,board){
 const through=nextMidnight(dates[6]), today=ymd(now),visible=agendaVisibility();
 if(S.items.some(i=>{
   if(i.done||i.kind==='course'||!visible(i))return false;
   const span=agendaSpan(i);
   return overlaps(span,now.getTime(),through)||(i.planDate===today&&!plannedTime(i));
 }))return true;
 const lessons=board?.rows||dates.flatMap(d=>S.items.filter(i=>courseOn(i,d)).map(i=>({...i,date:ymd(d)})));
 return lessons.some(i=>visible(i)&&(i.date>today||i.date===today&&(!i.endClock||new Date(today+'T'+i.endClock)>now)));
}
function navigateTab(id){
 if(id==='course'&&tab!=='course'&&calendarMode==='week'){
   const monday=day(-(day().getDay()+6)%7);
   const dates=weekdays.map((_,d)=>movedDate(monday,d));
   const board=readOverview(monday,7);
   weekOffset=(S.nativeTimetable&&!board)||board?.error||remainingThisWeek(new Date(),dates,board)?0:1;
 }
 nav(id);
}
function shiftAgenda(direction){
 if(calendarMode==='day'){
   const index=selectedWeekday+direction;
   selectedWeekday=(index+7)%7;weekOffset+=Math.floor(index/7);
 }else if(calendarMode==='tasks'){
   if(taskRangeMode==='custom'){
     const {start,end}=customTaskRange;
     const length=(Date.parse(end+'T00:00Z')-Date.parse(start+'T00:00Z'))/86400000+1;
     customTaskRange={start:ymd(movedDate(new Date(start+'T00:00'),length*direction)),end:ymd(movedDate(new Date(end+'T00:00'),length*direction))};
   }else taskRangeOffset+=direction;
   rangeTaskLimit=rangeTaskPage;
 }else weekOffset+=direction;
 renderCalendar();
}
function swipeArea(target){
 if(sheet.open||target.closest('input,textarea,select,[contenteditable]'))return null;
 if(target.closest('#bottomNav'))return 'navigation';
 const page=target.closest('#view-today,#view-course');
 if(!page)return null;
 for(let node=target;node&&node!==page;node=node.parentElement){
   if(node.scrollWidth>node.clientWidth+2&&/auto|scroll/.test(getComputedStyle(node).overflowX))return null;
 }
 return target.closest('#view-course .segmented')?'modes':page.id;
}
let touch=null;
document.addEventListener('contextmenu',e=>{
 if(e.target.closest('#todayHabitGrid .habit-btn'))e.preventDefault();
});
function cancelTouch(){if(touch)clearTimeout(touch.timer);touch=null;}
document.addEventListener('touchstart',e=>{
 cancelTouch();
 if(e.touches.length!==1)return;
 const target=e.target,area=swipeArea(target);
 if(!area)return;
 const p=e.touches[0];
 touch={area,x:p.clientX,y:p.clientY,tab,held:false};
 const habit=target.closest('#todayHabitGrid .habit-btn');
 if(habit)touch.timer=setTimeout(()=>{
   touch.held=true;editor(byId(habit.dataset.id));
 },550);
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!touch)return;
 if(e.touches.length!==1){cancelTouch();return;}
 const dx=Math.abs(e.touches[0].clientX-touch.x),dy=Math.abs(e.touches[0].clientY-touch.y);
 if(dx>8||dy>8)clearTimeout(touch.timer);
 if(!touch.held&&dy>18&&dy>dx)cancelTouch();
},{passive:true});
document.addEventListener('touchcancel',cancelTouch,{passive:true});
document.addEventListener('touchend',e=>{
 if(!touch)return;
 const start=touch;cancelTouch();
 if(start.held){if(e.cancelable)e.preventDefault();return;}
 if(start.tab!==tab||sheet.open||e.touches.length)return;
 const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;
 if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.5)return;
 if(e.cancelable)e.preventDefault();
 const direction=dx<0?1:-1;
 if(start.area==='navigation'){
   const pages=Array.from($('#bottomNav').children,b=>b.dataset.id);
   const next=pages[pages.indexOf(tab)+direction];if(next)navigateTab(next);
 }else if(start.area==='view-today')selectBoardDate(movedDate(boardDate(),direction));
 else if(start.area==='modes'){
   const modes=['week','day','tasks'];
   const next=modes[modes.indexOf(calendarMode)+direction];if(next)action('mode',next);
 }else shiftAgenda(direction);
},{passive:false});
