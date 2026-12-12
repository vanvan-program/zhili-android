'use strict';

const weekdays = ['周一','周二','周三','周四','周五','周六','周日'];
const navIcons={today:'sun',course:'cal',chat:'chat',archive:'archive',settings:'gear'};
function icon(name){return '<svg class="ic" aria-hidden="true"><use href="#i-'+name+'"></use></svg>';}
let showCompleted=false;
const termStart = () => new Date(S.options.semester+'T00:00');
const clock = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const weekLabel = (d,semester) => {const n=weekOf(d,semester); return n<1?'学期尚未开始':`第 ${n} 周 · ${n%2?'单':'双'}周`};
const courseSlot = i => `第 ${i.period||1}–${i.periodEnd||i.period||1} 节`;
function courseBadge(i, now) {
 if (!i.clock) return courseSlot(i);
 const [hour, minute] = i.clock.split(':').map(Number);
 const start = new Date(now);
 start.setHours(hour, minute, 0, 0);
 const minutes = Math.ceil((start - now) / 60000);
 if (minutes > 0 && minutes <= 60) return minutes+'分钟后';
 if (minutes === 0) return '现在开始';
 return (hour >= 18 ? '今晚 ' : '今日 ') + i.clock;
}
const accentClass = i => 'course-tone-'+(Number.isInteger(i.tone)&&i.tone>=0&&i.tone<=11?i.tone:(Number.isSafeInteger(i.id)?Math.abs(i.id-1)%6:0));
let lastOverview;
let agendaSchedule='';
function readOverview(date,days,scheduleId='',week=null){
 if(!S.nativeTimetable)return null;
 const key=ymd(date);
 if(lastOverview?.state===S && lastOverview.date===key && lastOverview.days===days && lastOverview.scheduleId===scheduleId&&lastOverview.week===JSON.stringify(week))return lastOverview.board;
 const board=api('courseOverview',{date:key,days,scheduleId,week});
 lastOverview=board.ready&&!board.error?{state:S,date:key,days,scheduleId,week:JSON.stringify(week),board}:null;
 return board.ready?board:null;
}
function scheduleOverview(date,days,scheduleId='',week=null){
 const board=readOverview(date,days,scheduleId,week);
 nativeLessons.clear();
 for(const lesson of board?.rows||[]){
   lesson.id='native-'+encodeURIComponent(JSON.stringify([lesson.schedule,lesson.session,lesson.date,lesson.originalDate]));
   nativeLessons.set(lesson.id,lesson);
 }
 return board;
}
const entryButton = (i,body,cls) => `<button type="button" class="${cls}" data-a="detail" data-id="${esc(i.id)}">${body}</button>`;
const sourcePill = i => i.source ? btn('溯源','source',i.source,'source-pill') : '';
const timeLabel = i => {
 if(i.kind==='course')return i.clock||courseSlot(i);
 if(i.planDate&&!plannedTime(i))return i.planDate;
 const t=moment(i);
 if(!t)return '';
 const d=new Date(t);
 return ymd(d)===todayKey()?'今日 '+clock(d):ymd(d)===ymd(day(-1))?'昨日 '+clock(d):stamp(t);
};
function streak(i,asOf=day(),grace=true) {
 const logs=new Set(i.logs||[]), d=new Date(asOf);
 const eligible=()=>i.frequency!=='weekdays'||![0,6].includes(d.getDay());
 if(grace&&!logs.has(ymd(d))&&ymd(d)!==i.streakThrough)d.setDate(d.getDate()-1);
 let count=0;
 while(true){
   if(ymd(d)===i.streakThrough)return count+(Number(i.streakBase)||0);
   if(eligible()){if(!logs.has(ymd(d)))break;count++;}
   d.setDate(d.getDate()-1);
 }
 return count;
}
function eventTimeOn(item,date){
 if(item.kind!=='event'||!item.startAt||!item.endAt)return null;
 const start=Date.parse(item.startAt),end=Date.parse(item.endAt);
 if(!(end>start))return null;
 const from=date.getTime(),until=nextMidnight(date);
 const startClock=clock(new Date(start)),endClock=clock(new Date(end));
 if(start<from && end>=until)return {time:'全天',label:'跨日日程',order:''};
 if(start<from)return {time:endClock,label:'结束',order:''};
 if(end>until)return {time:startClock,label:'开始',order:startClock};
 const finish=end===until?'次日 00:00':endClock;
 return {time:startClock,label:'至 '+finish,order:startClock};
}
function focusTiming(item,date,late){
 if(item.kind==='course')return [item.clock,item.endClock].filter(Boolean).join(' – ')||courseSlot(item);
 if(late)return timeLabel(item);
 const event=eventTimeOn(item,date);
 if(event)return event.time+' '+event.label;
 if(item.planDate&&!plannedTime(item))return '全天';
 const label=!plannedTime(item)?'提醒':item.kind==='task'||item.kind==='checklist'?'截止':'';
 return [label,clock(new Date(moment(item)))].filter(Boolean).join(' ');
}
let todayClockDate='',todayClockUpdate;
function tickToday(){
 if(todayClockDate!==todayKey()||!todayClockUpdate)renderToday();
 else todayClockUpdate();
}
function renderToday(){
 const date=boardDate(), key=ymd(date), isToday=key===todayKey(), tomorrow=nextMidnight(date), today=[], overdue=[];
 for(const item of agendaItems(date)){
   if(['habit','course'].includes(item.kind))continue;
   const span=agendaSpan(item);
   if(overlaps(span,date.getTime(),tomorrow))today.push(item);
   else if(isToday&&span&&!item.done&&span.last<date.getTime())overdue.push(item);
 }
 const byTime=(a,b)=>moment(a)-moment(b);
 const open=today.filter(i=>!i.done).sort(byTime), done=today.filter(i=>i.done).sort(byTime);
 overdue.sort(byTime);
 const habits=S.options.habits===false?[]:S.items.filter(i=>i.kind==='habit'&&!i.done&&(i.frequency!=='weekdays'||![0,6].includes(date.getDay()))&&(isToday||!i.archivedAt||i.archivedAt<tomorrow||(i.logs||[]).includes(key)||i.streakThrough>=key));
 const checked=i=>(i.logs||[]).includes(key);
 const checkedCount=habits.filter(checked).length;
 const taskCount=today.length+overdue.length;
 const total=taskCount+habits.length;
 const completed=done.length+checkedCount;
 const board=S.options.homeCourse?scheduleOverview(date,1):null;
 const courses=!S.options.homeCourse?[]:board?(board.rows||[]):S.items.filter(i=>courseOn(i,date));
 todayClockUpdate=()=>{
   const currentClock=clock(new Date());
   const upcoming=courses.filter(i=>!isToday||i.clock&&(i.endClock?i.endClock>currentClock:i.clock>=currentClock)).sort((a,b)=>(a.clock||'').localeCompare(b.clock||''));
   const next=upcoming[0], active=isToday&&next&&next.clock<=currentClock;
   const focus=next||open[0]||overdue[0], late=!next&&!open.length&&!!focus;
   const label=next?(!isToday?'当日课程':active?'正在上课':'下一节 · '+courseBadge(next,new Date()))
     :late?'逾期未完成':(isToday?'今日':'当日')+(focus?.kind==='event'?'日程':focus?'待办':'安排');
   const title=focus?.title||(total&&completed===total?'已全部完成':habits.length?'习惯打卡':courses.length?'课程已结束':'当天暂无安排');
   const place=focus?.location||(!next&&focus?.category);
   const meta=focus?`<span class="focus-m"><span>${icon('clock')}${esc(focusTiming(focus,date,late))}</span>${place?`<span>${icon(focus.location?'pin':'tag')}${esc(place)}</span>`:''}</span>`:'';
   const body=`<span class="focus-k"><i></i>${esc(label)}</span><span class="focus-t">${esc(title)}</span>${meta}`;
   const heading=focus?entryButton(focus,body+icon('chr'),'bare focus-open'):body;
   const summary=[upcoming.length?(isToday?'剩余 ':'')+upcoming.length+' 节课':'',taskCount?(open.length+overdue.length)+' 件待办':'',habits.length?'习惯 '+checkedCount+'/'+habits.length:''].filter(Boolean).join(' · ');
   const progress=total?`<progress class="focus-progress" aria-label="当日完成进度" max="${total}" value="${completed}"></progress><div class="focus-f"><span>${esc(summary)}</span><span>已完成 ${completed}/${total}</span></div>`:'';
   updateMarkup($('#todayFocus'),heading+progress);
   updateMarkup($('#todayCoursesStrip'),courses.map(i=>entryButton(i,`${isToday&&i===next?`<span class="next-tag">${active?'进行中':'下一节'}</span>`:''}<div class="bar"></div><b>${esc(i.title)}</b><span>${esc([i.clock,i.endClock].filter(Boolean).join('–')||courseSlot(i))}</span><span>${esc(i.location)}</span>`,'cc-card '+accentClass(i)+(i===next?' next':''))).join('')||empty('当天没有课'));
 };
 todayClockDate=todayKey();
 todayClockUpdate();
 $('#todayDate').textContent=`${date.getMonth()+1}月${date.getDate()}日`;
 $('#todayDate').setAttribute('aria-label',key+'，选择日期');
 $('#boardReturn').hidden=isToday;
 $('#view-today .page-subtitle span').textContent=(date.getFullYear()!==day().getFullYear()?date.getFullYear()+'年 · ':'')+weekdays[(date.getDay()+6)%7];
 $('#todayWeekMeta').hidden=!S.options.homeCourse||!!(board&&!board.id);
 $('#todayWeekMeta').textContent=' · '+weekLabel(date,board?.semester);
 updateMarkup($('#todayPending'),isToday&&S.drafts.length?`<button type="button" class="pend-bar" data-a="batchAll"><span class="num">${S.drafts.length}</span><b>条整理卡待确认<small>来自 ${new Set(S.drafts.map(d=>d.session_id)).size} 段对话 · 确认后安排提醒</small></b><span class="go">去确认 ${icon('chr')}</span></button>`:'');
 function row(i,late=false){
   const part=eventTimeOn(i,date), t=new Date(moment(i));
   const time=i.planDate&&!plannedTime(i)?'全天':part?.time||clock(t);
   const small=late?`${t.getMonth()+1}/${t.getDate()}`:part?.label||'';
   return `<div class="today-row ${late?'od':''} ${i.done?'done':''}"><button type="button" class="chk-hit" data-a="toggle" data-id="${esc(i.id)}" aria-label="${esc((i.done?'撤销完成：':'完成：')+i.title)}" aria-pressed="${!!i.done}"><span class="chk-box">${icon('check')}</span></button><div class="time-col">${esc(time)}<small>${esc(small)}</small></div><div class="todo-body">${entryButton(i,esc(i.title),'bare todo-title')}<div class="todo-meta">${esc(i.category)} ${sourcePill(i)}</div></div>${late?btn('顺延','defer',i.id,'defer-btn'):''}</div>`;
 }
 $('#todayTodoCount').textContent=taskCount?done.length+'/'+taskCount:'';
 updateMarkup($('#overdueContainer'),overdue.length?`<div class="overdue-head">${icon('alert')}逾期 ${overdue.length}</div>`+overdue.map(i=>row(i,true)).join(''):'');
 updateMarkup($('#todayTodoList'),open.map(i=>row(i)).join('')+(!overdue.length&&!open.length?empty(done.length?'当天待办已全部完成':'当天暂无待办与日程'):'')+(showCompleted?done.map(i=>row(i)).join(''):'')+(done.length?`<button type="button" class="fold-btn" data-a="completed" aria-expanded="${showCompleted}">${showCompleted?'收起已完成':'已完成 '+done.length+' 项'} ${icon('chd')}</button>`:''));
 $('#boardCourseLabel').textContent=isToday?'今日课程':'当日课程';
 $('#todayCourseSection').hidden=!S.options.homeCourse;
 $('#todayCourseCount').textContent=courses.length||'';
 $('#todayHabitSection').hidden=S.options.habits===false;
 $('[data-a=newHabit]').hidden=!isToday;
 $('#habitProgress').textContent=habits.length?`${checkedCount}/${habits.length}`:'';
 updateMarkup($('#todayHabitGrid'),habits.map(i=>`<button type="button" class="habit-btn ${checked(i)?'on':''}" data-a="${isToday?'toggle':'detail'}" data-id="${esc(i.id)}" aria-pressed="${checked(i)}"><span class="habit-ring">${icon('check')}</span><b>${esc(i.title)}</b><small>${key>todayKey()?'待打卡':streak(i,date)+' 天'}</small></button>`).join('')||`<div class="card empty-habit">${empty('当天没有打卡安排')}</div>`);
}
let selectedWeekday=(day().getDay()+6)%7;
function openAgenda(date,scheduleId){
 const parsed=new Date(date+'T00:00');
 const target=date && ymd(parsed)===date?parsed:day();
 const utc=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
 const weekday=d=>(d.getDay()+6)%7;
 selectedWeekday=weekday(target);
 weekOffset=Math.round(((utc(target)-utc(day()))/86400000-selectedWeekday+weekday(day()))/7);
 agendaSchedule=scheduleId||'';calendarMode='day';nav('course');
}
function agendaRow(item,periodTimes,date){
 const course=item.kind==='course';
 const at=course?(item.clock||periodTimes[(item.period||1)-1]||''):plannedTime(item);
 const onlyDate=!course && !at && !!item.planDate;
 const part=eventTimeOn(item,date);
 const time=course?at:(onlyDate?'全天':part?.time||clock(new Date(moment(item))));
 const task=item.kind==='task'||item.kind==='checklist';
 const label=course?'课程':task&&(at||onlyDate)?'截止':!at&&!onlyDate?'提醒':kinds[item.kind];
 const meta=[label,part?.label,course?item.location:item.category,item.done?'已完成':''];
 if(!course && item.due && (at||onlyDate))meta.push('提醒 '+stamp(item.due));
 if(course && item.endClock)meta.push(time+'–'+item.endClock);
 const body='<div class="tl-title">'+esc(item.title)+'</div><div class="tl-sub">'+meta.filter(Boolean).map(esc).join(' · ')+'</div>';
 return {course,item,range:weekTimeRange(item,date),order:onlyDate?'':part?.order??(time||'99:99'),html:'<div class="timeline-item"><span class="tl-time">'+esc(time||'待定')+'</span>'+entryButton(item,body,'tl-card '+(course?accentClass(item):label==='截止'?'agenda-deadline':'timeline-event')+(item.done?' agenda-done':''))+'</div>'};
}
let lastAgendaWeek;
function agendaBuckets(dates,board,journal,visible){
 const first=dates[0].getTime();
 if(lastAgendaWeek?.state===S && lastAgendaWeek.board===board && lastAgendaWeek.first===first && lastAgendaWeek.schedule===agendaSchedule)return lastAgendaWeek.rows;
 const periodTimes=board?.sections||[];
 const buckets=journal.map(rows=>rows.slice());
 const indices=new Map(dates.map((d,n)=>[ymd(d),n]));
 const courses=board?(board.rows||[]):agendaSchedule?[]:dates.flatMap(d=>S.items.filter(i=>courseOn(i,d)).map(i=>({...i,date:ymd(d)})));
 for(const lesson of courses){const n=indices.get(lesson.date);if(n!==undefined&&visible(lesson))buckets[n].push(agendaRow(lesson,periodTimes,dates[n]));}
 for(const bucket of buckets)bucket.sort((a,b)=>a.order.localeCompare(b.order));
 lastAgendaWeek={state:S,board,first,schedule:agendaSchedule,rows:buckets,journal};
 return buckets;
}
function weekOptions(dates,journal,filters){
 const days=S.options.weekendDisplay==='hide'?5:7;
 return {days,occupied:journal.slice(0,days).flatMap(rows=>rows.map(row=>row.range).filter(Boolean)),courseKeywords:filters.keywords};
}
function renderCalendar(){
 const inWeek=calendarMode==='week',inTasks=calendarMode==='tasks';
 for(const button of document.querySelectorAll('#view-course [data-a=mode]')){
   const active=button.dataset.id===calendarMode;
   button.classList.toggle('active',active);
   button.setAttribute('aria-pressed',String(active));
 }
 $('#calTimetablePane').hidden=!inWeek;
 $('#calTimelinePane').hidden=calendarMode!=='day';
 $('#agendaTasksPane').hidden=!inTasks;
 $('#view-course .week-nav').hidden=inTasks;
 $('#view-course .page-subtitle').hidden=inTasks;
 if(inTasks){
   $('#missingSchedule').hidden=true;
   renderRangeTasks();
   return;
 }
 const monday=weekOffset*7-(day().getDay()+6)%7,dates=weekdays.map((_,d)=>day(monday+d));
 const filters=agendaFilters(),visible=agendaVisibility(filters);
 const journal=lastAgendaWeek?.state===S&&lastAgendaWeek.first===dates[0].getTime()?lastAgendaWeek.journal:weekJournal(dates,visible);
 const visibleDays=S.options.weekendDisplay==='hide'?5:7;
 const board=scheduleOverview(dates[0],7,agendaSchedule,inWeek?weekOptions(dates,journal,filters):null);
 const buckets=agendaBuckets(dates,board,journal,visible);
 $('#missingSchedule').hidden=!board?.missingSchedule;
 $('#view-course .page-subtitle').textContent=board?.error||[board?.name,board?.semester?weekLabel(dates[0],board.semester):''].filter(Boolean).join(' · ');
 const monthDay=d=>(d.getMonth()+1)+'月'+d.getDate()+'日';
 $('#weekLabel').textContent=inWeek
   ? monthDay(dates[0])+' – '+monthDay(dates[6])
   : monthDay(dates[selectedWeekday])+' · '+weekdays[selectedWeekday];
 const returnButton=$('#agendaReturnLabel');
 const today=todayKey();
 returnButton.dataset.today=today;
 returnButton.hidden=inWeek?weekOffset===0:ymd(dates[selectedWeekday])===today;
 returnButton.textContent=inWeek?'回到本周':'回到本日';
 if(inWeek){
   renderWeekGrid($('#weekBoard'),dates,board,buckets,S.options.weekendDisplay);
   const groups=buckets.slice(0,visibleDays).map(rows=>rows.filter(r=>!r.course)).map((rows,n)=>rows.length?'<section class="agenda-group">'+btn(weekdays[n]+' · '+(dates[n].getMonth()+1)+'月'+dates[n].getDate()+'日','agendaDay',n,'agenda-date')+rows.map(r=>r.html).join('')+'</section>':'').join('');
   updateMarkup($('#weekSummary'),groups?'<h2 class="section-title week-heading">本周截止与日程</h2>'+groups:'');
 }else{
   updateMarkup($('#dayStrip'),dates.map((d,n)=>'<button type="button" class="day-pill '+(n===selectedWeekday?'active':'')+'" data-a="day" data-id="'+esc(n)+'" aria-pressed="'+(n===selectedWeekday)+'"><div class="dow">'+weekdays[n]+'</div><div class="dom">'+d.getDate()+'</div><span class="dots">'+('<i></i>'.repeat(Math.min(3,buckets[n].length)))+'</span></button>').join(''));
   updateMarkup($('#timelineList'),buckets[selectedWeekday].map(r=>r.html).join('')||box(empty('当天暂无安排')));
 }
}
function itemTimes(i){
 const times=[];
 const task=i.kind==='task'||i.kind==='checklist';
 const at=plannedTime(i);
 const same=task&&i.due>0&&at&&Date.parse(at)===i.due;
 if(task && (at||i.planDate))times.push([same?'截止并提醒':'截止',at||i.planDate]);
 else if(i.kind==='event' && at){
   if(i.startAt)times.push(['开始',i.startAt]);
   if(i.endAt)times.push(['结束',i.endAt]);
 }else if(i.planDate)times.push(['日期',i.planDate]);
 else if(i.kind==='course')times.push(['上课',i.clock||courseSlot(i)]);
 else if(at)times.push(['计划',at]);
 if(i.kind==='habit'&&i.streakThrough)times.push(['已坚持',i.streakThrough+' 前（含）连续 '+i.streakBase+' 天']);
 if(i.due>0&&!same)times.push(['提醒',local(i.due)]);
 return times.map(([label,value])=>[label,value.replace('T',' ')]);
}
function extraction(i,id,saved){
 if(saved)return entryButton(i,icon('check')+'<span>已存入 · '+esc(i.title)+'</span>'+icon('chr'),'saved-strip');
 const title=`<button type="button" class="bare extract-title" data-a="editDraft" data-id="${esc(id)}" aria-label="微调：${esc(i.title)}">${esc(i.title)}</button>`;
 const timing=itemTimes(i).map(([label,value])=>`<span>${esc(label)} ${esc(value)}</span>`).join('');
 return `<div class="extract-card"><div class="extract-head"><span>待确认 · ${esc(i.category)}</span><span>${esc(kinds[i.kind]||i.kind)}</span></div>${title}<div class="extract-meta">${timing||'随时查看'}</div><div class="extract-actions">${btn(i.id?'确认更新':'存入','saveDraft',id,'extract-btn confirm')}${btn('微调','editDraft',id,'extract-btn secondary')}${btn('忽略','dismiss',id,'extract-btn secondary')}</div></div>`;
}
const messageRows=new Map();
function updateMessageRows(rows){
 const wanted=new Set(rows.map(([id])=>id));
 for(const [id,row] of messageRows){
   if(!wanted.has(id)){row.node.remove();messageRows.delete(id);}
 }
 let cursor=main.firstElementChild;
 for(const [id,html] of rows){
   let row=messageRows.get(id);
   if(!row || row.html!==html){
     if(row){
       row.node.insertAdjacentHTML('beforebegin',html);
       const node=row.node.previousElementSibling;
       if(cursor===row.node)cursor=node;
       row.node.remove();
       row={html,node};
     }else{
       if(cursor)cursor.insertAdjacentHTML('beforebegin',html);
       else main.insertAdjacentHTML('beforeend',html);
       row={html,node:cursor?cursor.previousElementSibling:main.lastElementChild};
     }
     messageRows.set(id,row);
   }
   if(row.node!==cursor && row.node.nextElementSibling!==cursor)main.insertBefore(row.node,cursor);
   cursor=row.node.nextElementSibling;
 }
}
function showEarlier(){
 const anchor=main.querySelector('.msg-row');
 const top=anchor?.getBoundingClientRect().top;
 if(S.earlier && S.messages.length<=chatLimit){
   const page=api('messagePage',{session:S.session,through:S.messages[0].id-1});
   for(const key of ['messages','attachments','links'])S[key]=page[key].concat(S[key]);
   for(const item of page.linkedItems||[])extraItems.set(item.id,item);
   S.earlier=page.earlier;
 }
 chatLimit+=50;
 renderChat();
 if(anchor?.isConnected)main.scrollTop+=anchor.getBoundingClientRect().top-top;
}
function composerSelection(label,action){
 return '<button type="button" class="tool-chip" data-a="'+action+'" aria-label="移除'+esc(label)+'"><span>'+esc(label)+'</span><span aria-hidden="true">×</span></button>';
}
function renderChat(pinToLatest=false){
 const historic=S.session!==S.currentSession;
 $('#chatComposer').hidden=historic;
 $('#historyFooter').hidden=!historic;
 $('#chatTitle').textContent=historic?'历史会话':S.text.active?'AI 对话':'本机速记';
 const localPending=S.drafts.filter(d=>d.session_id===S.session).length;
 updateMarkup($('#chatPending'),!historic&&S.drafts.length?`<div class="chat-pbar">${icon('layers')}<span>${S.drafts.length} 条待确认（本会话 ${localPending}）</span>${btn('批量确认','batchAll')}</div>`:'');
 $('#chatSuggestions').hidden=historic||S.busy||!!$('#input').value;
 const shared=!!S.options.modelSchedule;
 const contextButton=$('#chatSchedule');
 contextButton.hidden=historic;
 contextButton.dataset.shared=String(shared);
 contextButton.textContent=shared?(S.options.modelCalendar && S.calendarGranted?'日程 + 手机日历':'日程 · 已开启'):'日程 · 关闭';
 contextButton.setAttribute('aria-label','对话附上日程和课表，'+contextButton.textContent);
 const top=pinToLatest?0:main.scrollTop;
 const stick=pinToLatest||main.scrollHeight-top-main.clientHeight<70;
 updateMarkup($('#attachment'),(S.file?composerSelection('附件：'+S.file,'unfile'):'')+(replyTarget&&byId(replyTarget)?composerSelection('回复：'+byId(replyTarget).title,'unreply'):''));
 $('#attachment').hidden=!$('#attachment').childElementCount;
 const sendButton=$('.send-btn');
 sendButton.dataset.a=S.busy?'stop':'send';sendButton.dataset.id=String(S.turn||0);
 sendButton.setAttribute('aria-label',S.busy?'停止整理':'发送');updateMarkup(sendButton,icon(S.busy?'stop':'send'));
 const visible=S.messages.slice(-chatLimit);
 const related=new Map(visible.map(m=>[m.id,{drafts:[],links:[],file:null}]));
 for(const file of S.attachments){
   const data=related.get(file.message);
   if(data&&!data.file)data.file=file;
 }
 for(const draft of S.drafts)related.get(draft.reply)?.drafts.push(draft);
 if(S.links.length){

   for(const link of S.links){
     const record=byId(link.item_id);
     if(record)related.get(link.message_id)?.links.push(record);
   }
 }
 const rows=[];
 if(S.earlier||S.messages.length>chatLimit)rows.push(['earlier',btn('查看更早的对话','earlier','','tool-chip')]);
 let previousDay='';
 for(const m of visible){
   const data=related.get(m.id), file=data.file, user=m.role==='user';
   const status=m.state==='pending'?`<div class="stage-status" role="status">${icon('clock')}<span>${esc(S.stage||'正在整理')}…</span>${m.id===S.turn?btn('停止','stop',m.id,'stage-stop'):''}</div>`:m.state!=='ok'?`<small>${esc(m.state)} ${(file?.missing?'':btn('重试','retry',m.id,'tool-chip'))}</small>`:'';
   const date=new Date(m.at), key=ymd(date), separator=m.at&&previousDay!==key?'<time class="message-date">'+esc((key===todayKey()?'今天':key)+' '+clock(date))+'</time>':'';
   previousDay=key;
   const html=`<article class="msg-row ${user?'user':'ai'}" id="msg-${m.id}">${separator}<div class="msg-bubble">${esc(m.body)}</div>${status}${file?(file.missing?btn((m.state==='ok'?'补选附件：':'补选并重试：')+file.name,'replaceFile',m.id,'tool-chip'):btn(file.name,'sourceFile',m.id,'tool-chip')+(user&&m.state!=='ok'&&m.state!=='pending'?btn('重新选文件并重试','replaceFile',m.id,'tool-chip'):'')):''}${data.drafts.map(d=>extraction(d.item,d.id,false)).join('')}${m.archive_turn?archiveSources(data.links):data.links.map(i=>extraction(i,0,true)).join('')}</article>`;
   rows.push([m.id,html]);
 }
 if(!rows.length)rows.push(['empty',`<div class="msg-row ai"><div class="msg-bubble">想整理什么？可以直接告诉我，也可以粘贴一段聊天记录。</div></div>`]);
 if(chatThrough)rows.push(['latest',btn('查看本会话最新消息','latestChat','','tool-chip')]);
 updateMessageRows(rows);
 main.scrollTop=stick?main.scrollHeight:top;
}

let aiSearch=false, searchTurn=0, archiveQuestion='';
function archiveInput(value){
 $('#clearQuery').hidden=!value;
 if(aiSearch){
   if(value!==archiveQuestion){
     archiveQuestion=value;searchTurn=0;
     $('#aiSearchAnswer').hidden=true;
   }
   $('#askArchive').disabled=!value.trim()||S.busy||!S.text.active;
 }else{
   terms=value;
   renderArchiveResults(90);
 }
}
function archiveSources(items){
 if(!items.length)return '';
 return '<div class="archive-sources" aria-label="匹配的归档">'+items.map(i=>btn(i.title,'detail',i.id,'tool-chip')).join('')+'</div>';
}
const archivePageSize=40;
const moreArchive=$('#archiveMore');
let archiveShown=0, archiveFilterKey='', archiveItems=null;
const lastMarkup=new WeakMap();
function updateMarkup(node,html){
 if(lastMarkup.get(node)===html)return;
 if(node.id==='todayHabitGrid'&&node.firstElementChild){
   const template=document.createElement('template');template.innerHTML=html;
   const before=[...node.children],after=[...template.content.children];
   if(before.length===after.length&&before.every((b,n)=>b.dataset.id&&b.dataset.id===after[n].dataset.id)){
     before.forEach((b,n)=>{
       if(b.isEqualNode(after[n]))return;
       b.className=after[n].className;b.dataset.a=after[n].dataset.a;
       b.setAttribute('aria-pressed',after[n].getAttribute('aria-pressed'));
       b.querySelector('b').textContent=after[n].querySelector('b').textContent;
       b.querySelector('small').textContent=after[n].querySelector('small').textContent;
     });
     lastMarkup.set(node,html);return;
   }
 }
 const left=node.scrollLeft;
 if(node.id==='settingsContainer'&&node.querySelector('[role=switch]')){
   const template=document.createElement('template');template.innerHTML=html;
   const before=node.querySelectorAll('[role=switch]'),after=template.content.querySelectorAll('[role=switch]');
   if(before.length===after.length&&[...before].every((b,n)=>b.dataset.id===after[n].dataset.id&&b.dataset.a===after[n].dataset.a)){
     before.forEach((b,n)=>{b.setAttribute('aria-checked',after[n].getAttribute('aria-checked'));b.querySelector('.toggle').className=after[n].querySelector('.toggle').className;});
     if(node.isEqualNode(Object.assign(node.cloneNode(false),{innerHTML:html}))){lastMarkup.set(node,html);return;}
   }
 }
 const focus=node.contains(document.activeElement)?document.activeElement.dataset:null;
 node.innerHTML=html;
 if(left)node.scrollLeft=left;
 if(focus?.a)[...node.querySelectorAll('[data-a]')].find(b=>b.dataset.a===focus.a&&b.dataset.id===focus.id)?.focus({preventScroll:true});
 lastMarkup.set(node,html);
}
function searchPattern(query){
 return query?new RegExp('('+query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','iu'):null;
}
function markedText(text,pattern){
 return pattern?String(text??'').split(pattern).map((part,index)=>index%2?`<mark>${esc(part)}</mark>`:esc(part)).join(''):esc(text);
}
function archiveCard(i,pattern){
 const highlight=text=>markedText(text,pattern);
 const steps=i.kind==='checklist'&&Array.isArray(i.checks)?i.checks:[];
 const hits=pattern&&steps.some(step=>pattern.test(step?.text||''));
 const checks=steps.map((step,index)=>{
   if(!step||hits&&!pattern.test(step.text))return '';
   return `<button type="button" class="checklist-preview-item bare ${step.done?'completed':''}" data-a="subcheck" data-id="${esc(i.id)},${index}" aria-pressed="${!!step.done}"><span class="sub-box">${step.done?icon('check'):''}</span><span>${highlight(step.text)}</span></button>`;
 }).join('');
 const detail=i.detail||'',match=pattern?detail.search(pattern):-1;
 const start=Math.max(0,match-24),end=start+Math.max(88,terms.trim().length+48);
 const preview=detail&&(!checks||match>=0)?`<div class="archive-preview">${start?'…':''}${highlight(detail.slice(start,end))}${detail.length>end?'…':''}</div>`:'';
 const kindIcon={task:'check',event:'cal',course:'book',note:'note',idea:'bulb',checklist:'listc',habit:'repeat'}[i.kind]||'note';
 const startOfWeek=day(-((day().getDay()+6)%7)).getTime();
 const group=!i.archivedAt?'旧版记录':i.archivedAt>=day().getTime()?'今天':i.archivedAt>=startOfWeek?'本周':'更早';
 const tags=(i.tags||[]).map(value=>`<button type="button" class="tag-pill" data-a="tag" data-id="${esc(value)}">#${highlight(value)}</button>`).join('');
 const allSteps=hits&&steps.some(step=>!pattern.test(step?.text||''))?btn('查看全部 '+steps.length+' 项','detail',i.id,'bare all-steps'):'';
 const status=allSteps+(i.done?'<span class="archive-done">已完成</span>':'');
 return `<article class="archive-card" data-group="${group}" data-a="detail" data-id="${esc(i.id)}"><span class="kind-tile type-${esc(i.kind)}">${icon(kindIcon)}</span><div class="archive-body">${entryButton(i,highlight(i.title),'bare archive-title')}${preview}${checks}<div class="archive-meta"><span>${esc(kinds[i.kind])} · ${highlight(i.category)}</span>${status}${tags}${sourcePill(i)}<span class="archive-date">${esc(i.archivedAt?stamp(i.archivedAt):timeLabel(i))}</span></div></div></article>`;
}
let pageRequest=0, loadingPage=false, archiveTimer, morePages=false, retainedCount=0, visibleRecords=[];
function toggleArchiveStep(id,index){
 const position=visibleRecords.findIndex(item=>item.id===id);
 const record=visibleRecords[position];
 if(!record?.checks?.[index])return;
 const change=api('toggle',{id,step:index,version:record.version,revision:S.itemRevision});
 if(change.stale){refresh();notify('清单已更改，请核对后再试');return;}
 const item=change.item;
 if(!item||change.revision!==S.itemRevision+1||loadingPage||archiveItems!==S.items){refresh();return;}
 S={...S,itemRevision:change.revision,items:S.items.map(row=>row.id===id?item:row)};
 archiveItems=S.items;
 visibleRecords[position]=item;
 extraItems.set(id,item);
 const button=$('#results').children[position].querySelector(`[data-a=subcheck][data-id="${id},${index}"]`);
 const done=!!item.checks[index].done;
 button.classList.toggle('completed',done);
 button.setAttribute('aria-pressed',String(done));
 button.querySelector('.sub-box').innerHTML=done?icon('check'):'';
}
function requestArchivePage(id,params){Device.archivePage(id,JSON.stringify(params))}
function archiveStatus(message=''){
 const filters=[cat,kinds[type],tag&&'#'+tag].filter(Boolean);
 const filtered=!!terms.trim()||filters.length>0;
 $('#archiveSummary').hidden=!message&&!filtered;
 $('[data-a=resetArchive]').hidden=!filtered;
 const count=(morePages?'已显示 ':'共 ')+archiveShown+' 条';
 $('#archiveStatus').textContent=[...filters,message||count].join(' · ');
}
function appendArchivePage(){
 if(loadingPage||!morePages)return;
 loadingPage=true;
 moreArchive.disabled=true;
 moreArchive.textContent='正在加载…';
 $('#results').setAttribute('aria-busy','true');
 requestArchivePage(++pageRequest,{query:terms.trim(),category:cat,kind:type,tag,before:visibleRecords[archiveShown-1]?.id,revision:S.itemRevision});
}
function archiveResult(request,raw){
 if(request!==pageRequest)return;
 loadingPage=false;
 moreArchive.disabled=false;
 $('#results').setAttribute('aria-busy','false');
 const page=JSON.parse(raw);
 if(page.stale){archiveFilterKey='';refresh();return;}
 moreArchive.dataset.retry=String(!!page.error);
 moreArchive.textContent=page.error?'重新加载':'查看更多记录';
 if(page.error){archiveStatus(page.error);moreArchive.hidden=false;return;}
 const results=$('#results'), first=archiveShown===0;
 if(first&&(!retainedCount||!visibleRecords.length)){results.innerHTML='';visibleRecords=[];}
 const query=terms.trim();
 const pattern=searchPattern(query);
 let added='';
 for(const [n,item] of page.items.entries()){
   const pos=archiveShown+n,old=visibleRecords[pos];
   if(!old)added+=archiveCard(item,pattern);
   else if(old.id!==item.id || old.version!==item.version || (item.version==null && JSON.stringify(old)!==JSON.stringify(item)))results.children[pos].outerHTML=archiveCard(item,pattern);
   visibleRecords[pos]=item;extraItems.set(item.id,item);
 }
 if(added)results.insertAdjacentHTML('beforeend',added);
 archiveShown+=page.items.length;
 if(!page.more||archiveShown>=retainedCount){
   while(results.children.length>archiveShown)results.lastElementChild.remove();
   visibleRecords.length=archiveShown;
 }
 if(first&&!archiveShown){
   const hasItems=S.totalItems??S.items.length;
   results.innerHTML=`<div class="card archive-empty">${icon(hasItems?'search':'archive')}${empty(hasItems?'没有符合条件的记录':'暂时没有归档记录')}${hasItems?'':btn('新建第一条记录','manual')}</div>`;
 }
 morePages=page.more;moreArchive.hidden=!morePages;
 archiveStatus();
 if(morePages&&archiveShown<retainedCount)appendArchivePage();
}
function renderArchiveResults(delay=0){
 const key=JSON.stringify([cat,type,tag,terms.trim(),todayKey()]);
 if(key===archiveFilterKey&&archiveItems===S.items)return;
 retainedCount=key===archiveFilterKey?archiveShown:0;
 if(key!==archiveFilterKey){
   for(const item of visibleRecords)if(extraItems.get(item.id)===item)extraItems.delete(item.id);
   visibleRecords=[];$('#results').replaceChildren();
   $('#view-archive').scrollTop=0;
   archiveStatus(terms.trim()?'正在搜索…':'正在加载…');
 }
 archiveFilterKey=key;archiveItems=S.items;archiveShown=0;loadingPage=false;morePages=true;
 ++pageRequest;clearTimeout(archiveTimer);moreArchive.hidden=true;
 archiveTimer=null;
 if(delay)archiveTimer=setTimeout(()=>{archiveTimer=null;appendArchivePage()},delay);else appendArchivePage();
}
let observingArchive=false;
const archiveObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{
   if(tab==='archive'&&!aiSearch&&!moreArchive.hidden&&moreArchive.dataset.retry!=='true'&&entries.some(entry=>entry.isIntersecting))appendArchivePage();
 },{root:$('#view-archive'),rootMargin:'320px 0px'}):null;
function renderArchive(){
 const input=$('#search'),query=aiSearch?archiveQuestion:terms;
 if(input.value!==query)input.value=query;
 input.placeholder=aiSearch?'想查归档里的什么？':'搜索标题、正文、标签或清单子项';
 input.setAttribute('aria-label',aiSearch?'向 AI 提问':'搜索归档');
 input.setAttribute('enterkeyhint',aiSearch?'send':'search');
 $('#queryIcon').setAttribute('href',aiSearch?'#i-spark':'#i-search');
 $('#clearQuery').hidden=!query;
 $('#clearQuery').setAttribute('aria-label',aiSearch?'清空问题':'清空搜索');
 $('#askArchive').hidden=!aiSearch;
 $('#askArchive').disabled=!query.trim()||S.busy||!S.text.active;
 $('#archiveAI').hidden=!aiSearch;
 $('#archiveLocal').hidden=aiSearch;
 $('#searchMode').classList.toggle('active',!aiSearch);
 $('#searchMode').setAttribute('aria-pressed',String(!aiSearch));
 $('#aiSearchToggle').setAttribute('aria-pressed',String(aiSearch));
 $('#aiSearchToggle').classList.toggle('active',aiSearch);
 if(aiSearch){
   $('#archiveAI [data-a=profile]').hidden=S.text.active;
   const answer=$('#aiSearchAnswer');
   const sent=S.messages.find(message=>message.id===searchTurn);
   const result=sent&&S.messages.find(message=>message.archive_turn===searchTurn);
   answer.hidden=!sent;
   if(sent){
     const sources=result?S.links.filter(link=>link.message_id===result.id).map(link=>byId(link.item_id)).filter(Boolean):[];
     const body=result?.body||(sent.state==='pending'?(S.stage||'正在检索归档…'):sent.state);
     updateMarkup(answer,esc(body)+archiveSources(sources));
   }
   return;
 }
 const filter=$('.filter-button');
 const filters=[kinds[type],tag&&'#'+tag].filter(Boolean).join(' · ');
 filter.classList.toggle('active',!!filters);
 filter.setAttribute('aria-label',filters?'筛选，'+filters:'筛选');
 filter.lastChild.textContent=filters?'筛选 · '+[type,tag].filter(Boolean).length:'筛选';
 const visibleCategories=categories().filter(name=>!(S.options.hiddenArchiveChips||[]).includes(name));
 updateMarkup($('#categoryChips'),['',...visibleCategories].map(name=>`<button type="button" class="cat-chip${cat===name?' active':''}" data-a="cat" data-id="${esc(name)}" aria-pressed="${cat===name}">${esc(name||'全部')}</button>`).join(''));
 renderArchiveResults();
}
function draw(pinChat=false){
 const dark=S.options.theme==='dark'||(S.options.theme!=='light'&&S.systemDark);
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.documentElement.dataset.motion=S.reduceMotion?'reduce':'normal';
 if(lastTheme!==dark){api('theme',{dark});lastTheme=dark;}
 for(const el of document.querySelectorAll('.view'))el.classList.toggle('active',el.id==='view-'+tab);
 if(tab==='settings'||tab==='archive')$('#view-'+tab+' .record-count').textContent=(S.totalItems??S.items.length)+' 条记录 · 本机保存';
 if(tab==='settings')updateMarkup($('#settingsContainer'),settings());
 else if(tab==='chat')renderChat(pinChat);
 else ({today:renderToday,archive:renderArchive,course:renderCalendar})[tab]();
 if(archiveObserver && observingArchive!==(tab==='archive')){
   observingArchive=tab==='archive';
   if(observingArchive)archiveObserver.observe(moreArchive);
   else archiveObserver.disconnect();
 }
 const nav=$('#bottomNav');
 const navMode=S.options.navSchedule!==false?'with-course':'standard';
 if(nav.dataset.mode!==navMode){
   nav.innerHTML=Object.entries(tabs).filter(([k])=>k!=='course'||S.options.navSchedule!==false).map(([k,label])=>`<button type="button" class="nav-item" data-a="nav" data-id="${esc(k)}" aria-label="${esc(label)}"><span class="nav-icon">${icon(navIcons[k])}</span><span>${esc(label)}</span><span class="nav-indicator" hidden></span></button>`).join('');
   nav.dataset.mode=navMode;
 }
 for(const button of nav.children){
   const selected=button.dataset.id===tab;
   const key=button.dataset.id, badge=button.querySelector('.nav-indicator');
   const pending=key==='chat'?S.drafts.length:0, warning=key==='settings'&&S.exact===false;
   badge.hidden=!pending&&!warning;
   badge.className='nav-indicator '+(warning?'nav-dot':'nav-badge');
   badge.textContent=pending?String(pending):'';
   button.setAttribute('aria-label',tabs[key]+(pending?'，'+pending+' 条待确认':warning?'，准时提醒未授权':''));
   button.classList.toggle('active',selected);
   const current=selected?'page':'false';
   if(button.getAttribute('aria-current')!==current)button.setAttribute('aria-current',current);
 }
}
