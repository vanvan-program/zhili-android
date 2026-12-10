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
   const filters=agendaFilters(), journal=weekJournal(dates,agendaVisibility(filters));
   const board=readOverview(monday,7,agendaSchedule,weekOptions(dates,journal,filters));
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
const reducedSwipeMotion=matchMedia('(prefers-reduced-motion: reduce)');
const swipeMotionEnabled=()=>!reducedSwipeMotion.matches&&document.documentElement.dataset.motion!=='reduce';
const swipeSurface=area=>area==='modes'||area==='view-course'?$('#agendaContent'):$('.view.active');
const swipeTransform=x=>'translateX('+x+'px)';
let touch=null,swipeAnimation=null;

function settleSwipe(surface,from,arriving=false){
 swipeAnimation?.cancel();
 if(!from||!swipeMotionEnabled()||!surface.animate)return;
 swipeAnimation=surface.animate([
   {transform:swipeTransform(from),opacity:arriving ? 0.88 : 1},
   {transform:'none',opacity:1}
 ],{duration:arriving?185:145,easing:'cubic-bezier(.2,.75,.25,1)'});
}
function releaseTouch(){
 const start=touch;
 if(start){
   clearTimeout(start.timer);
   if(start.dragging){
     start.surface.classList.remove('swipe-dragging');
     start.surface.style.removeProperty('transform');
     if(start.group){
       start.group.classList.remove('swipe-tracking');
       start.group.style.removeProperty('--swipe-selection-x');
     }
   }
   touch=null;
 }
 return start;
}
function cancelTouch(){
 const start=releaseTouch();
 if(start?.dragging)settleSwipe(start.surface,start.offset);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){releaseTouch();swipeAnimation?.cancel();}
});
reducedSwipeMotion.addEventListener?.('change',()=>{
 if(reducedSwipeMotion.matches){releaseTouch();swipeAnimation?.cancel();}
});
document.addEventListener('contextmenu',e=>{
 if(e.target.closest('#todayHabitGrid .habit-btn'))e.preventDefault();
});
document.addEventListener('touchstart',e=>{
 cancelTouch();
 if(e.touches.length!==1)return;
 const target=e.target,area=swipeArea(target);
 if(!area)return;
 const p=e.touches[0];
 if(p.clientX<24||p.clientX>innerWidth-24)return;
 const group=target.closest('#bottomNav,#view-course .segmented');
 touch={area,x:p.clientX,y:p.clientY,tab,surface:swipeSurface(area),group,selected:group?.querySelector('.active'),offset:0,dragging:false,held:false};
 const habit=target.closest('#todayHabitGrid .habit-btn');
 if(habit)touch.timer=setTimeout(()=>{
   const item=byId(habit.dataset.id);if(!item)return;
   touch.held=true;editor(item);
 },550);
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!touch)return;
 if(e.touches.length!==1){cancelTouch();return;}
 const dx=e.touches[0].clientX-touch.x,ax=Math.abs(dx),dy=Math.abs(e.touches[0].clientY-touch.y);
 if(ax>8||dy>8)clearTimeout(touch.timer);
 if(touch.held)return;
 if(tab!==touch.tab||sheet.open||dy>18&&dy>ax){cancelTouch();return;}
 if(!touch.dragging){
   if(ax<9||ax<dy*1.5)return;
   touch.dragging=true;
   // Pick up an unfinished arrival at its displayed position on a quick second swipe.
   touch.origin=0;
   if(swipeAnimation?.playState==='running'&&swipeAnimation.effect.target===touch.surface){
     const transform=getComputedStyle(touch.surface).transform;
     if(transform!=='none')touch.origin=new DOMMatrixReadOnly(transform).m41;
     swipeAnimation.cancel();
   }
   touch.surface.classList.add('swipe-dragging');
 }
 if(e.cancelable)e.preventDefault();
 if(!swipeMotionEnabled())return;
 const reach=Math.min(96,innerWidth*.23);
 touch.offset=touch.origin+reach*dx/(reach+ax);
 touch.surface.style.transform=swipeTransform(touch.offset);
 if(touch.selected){
   const neighbor=dx<0?touch.selected.nextElementSibling:touch.selected.previousElementSibling;
   const progress=neighbor?-Math.sign(dx)*Math.min(100,100*ax/(innerWidth*.35)):0;
   touch.group.classList.add('swipe-tracking');
   touch.group.style.setProperty('--swipe-selection-x',progress+'%');
 }
},{passive:false});
document.addEventListener('touchcancel',cancelTouch,{passive:true});
document.addEventListener('touchend',e=>{
 if(!touch)return;
 const start=releaseTouch();
 if(start.held){if(e.cancelable)e.preventDefault();return;}
 if(start.tab!==tab||sheet.open||e.touches.length)return;
 const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;
 if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.5){
   if(start.dragging){
     if(e.cancelable)e.preventDefault();
     settleSwipe(start.surface,start.offset);
   }
   return;
 }
 if(e.cancelable)e.preventDefault();
 const direction=dx<0?1:-1;
 if(start.area==='navigation'){
   const pages=Array.from($('#bottomNav').children,b=>b.dataset.id);
   const next=pages[pages.indexOf(tab)+direction];
   if(!next){settleSwipe(start.surface,start.offset);return;}
   navigateTab(next);
 }else if(start.area==='view-today')selectBoardDate(movedDate(boardDate(),direction));
 else if(start.area==='modes'){
   const modes=['week','day','tasks'];
   const next=modes[modes.indexOf(calendarMode)+direction];
   if(!next){settleSwipe(start.surface,start.offset);return;}
   action('mode',next);
 }else shiftAgenda(direction);
 settleSwipe(swipeSurface(start.area),direction*Math.min(64,innerWidth*.15),true);
},{passive:false});
