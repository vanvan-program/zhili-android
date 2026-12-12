'use strict';

let taskRangeMode='week', customTaskRange=null,taskRangeOffset=0;
const rangeTaskPage=40;
let rangeTaskLimit=rangeTaskPage;

function taskRangeDates(today=day()){
  if(taskRangeMode==='custom')return customTaskRange;
  const start=new Date(today),end=new Date(today);
  if(taskRangeMode==='month'){
    start.setDate(1);start.setMonth(start.getMonth()+taskRangeOffset);
    end.setTime(start.getTime());end.setMonth(end.getMonth()+1,0);
  }else{
    start.setDate(start.getDate()-(start.getDay()+6)%7+7*taskRangeOffset);
    end.setTime(start.getTime());
    end.setDate(end.getDate()+6);
  }
  return {start:ymd(start),end:ymd(end)};
}

function newRangeTaskDate(){
  if(taskRangeMode==='undated')return '';
  const {start,end}=taskRangeDates(), today=todayKey();
  return today<start?start:today>end?end:today;
}

function resetRangeTasks(){
  rangeTaskLimit=rangeTaskPage;
  $('#view-course').scrollTop=0;
  renderRangeTasks();
}

function shiftTaskRange(direction){
  if(taskRangeMode==='undated')return;
  if(taskRangeMode==='custom'){
    const {start,end}=customTaskRange;
    const length=(Date.parse(end+'T00:00Z')-Date.parse(start+'T00:00Z'))/86400000+1;
    const nextStart=movedDate(new Date(start+'T00:00'),length*direction);
    const nextEnd=movedDate(new Date(end+'T00:00'),length*direction);
    if(nextStart.getFullYear()<1||nextEnd.getFullYear()>9999){notify('已到可选日期边界');return;}
    customTaskRange={start:ymd(nextStart),end:ymd(nextEnd)};
  }else taskRangeOffset+=direction;
  resetRangeTasks();
}

function chooseTaskRange(mode){
  if(mode!=='custom'){
    taskRangeMode=mode;taskRangeOffset=0;
    resetRangeTasks();
    return;
  }
  const initial=customTaskRange||taskRangeDates();
  const dates=field('开始日期',input('rangeStart',initial.start,'date','required max="9999-12-31"'))+
    field('结束日期',input('rangeEnd',initial.end,'date','required max="9999-12-31"'));
  modal('自选时段',dates,saveButton('查看待办'),form=>{
    const start=form.get('rangeStart'),end=form.get('rangeEnd');
    if(end<start)throw Error('结束日期须等于或晚于开始日期');
    customTaskRange={start,end};
    taskRangeMode='custom';taskRangeOffset=0;
    closeSheet();
    resetRangeTasks();
  });
}

function renderRangeTasks(){
  const today=day();
  const todayDate=ymd(today);
  const undated=taskRangeMode==='undated';
  const {start,end}=undated?{}:taskRangeDates(today);
  const from=undated?null:new Date(start+'T00:00'),through=undated?null:new Date(end+'T00:00');
  const since=from?.getTime(),until=undated?null:nextMidnight(through);
  const tasks=[];
  for(const item of S.items){
    if(item.done || (item.kind!=='task' && item.kind!=='checklist'))continue;
    const at=moment(item);
    if(undated?!at:at&&at>=since&&at<until)tasks.push({item,at});
  }
  tasks.sort((a,b)=>undated?b.item.id-a.item.id:a.at-b.at || a.item.id-b.item.id);
  for(const chip of document.querySelectorAll('[data-a=taskRange]')){
    const active=chip.dataset.id===taskRangeMode;
    chip.classList.toggle('active',active);
    chip.setAttribute('aria-pressed',String(active));
  }
  function shortDate(date){
    const year=date.getFullYear()===today.getFullYear()?'':date.getFullYear()+'/';
    return year+(date.getMonth()+1)+'/'+date.getDate();
  }
  const relative=taskRangeOffset===-1?'上':taskRangeOffset===1?'下':null;
  for(const [mode,unit] of [['week','周'],['month','月']]){
    const chip=$('[data-a=taskRange][data-id='+mode+']');
    chip.textContent=taskRangeMode===mode&&taskRangeOffset?(relative?relative+unit:'所选'+unit):'本'+unit;
  }
  $('#taskDates').dataset.today=todayDate;
  $('#taskDates').textContent=undated?'未定日期':start===end?shortDate(from):shortDate(from)+' – '+shortDate(through);
  const overdue=undated?0:tasks.filter(row=>row.at<today.getTime()).length;
  $('#taskCount').textContent=tasks.length+' 项待办'+(overdue?' · '+overdue+' 项逾期':'');
  const unit=taskRangeMode==='custom'?'时段':taskRangeMode==='month'?'月':'周';
  for(const [selector,label] of [['#previousTaskRange','上一'],['#nextTaskRange','下一']]){
    const arrow=$(selector);
    arrow.hidden=undated;
    arrow.setAttribute('aria-label',label+unit);
  }
  $('#resetTaskRange').hidden=undated||(!taskRangeOffset&&taskRangeMode!=='custom');
  $('#resetTaskRange').textContent=taskRangeMode==='month'?'回到本月':'回到本周';
  function timeMarkup(item,at){
    if(undated)return '';
    const date=new Date(at),deadline=plannedTime(item);
    const reminder=!deadline && !item.planDate;
    const dateLabel=ymd(date)===todayDate?'今天':shortDate(date);
    const when=(reminder?'提醒 ':'')+dateLabel+(deadline || reminder?' '+clock(date):'');
    return '<time datetime="'+(deadline || reminder?local(at):ymd(date))+'">'+(at<today.getTime()?'逾期 · ':'')+when+'</time>';
  }
  const rows=tasks.slice(0,rangeTaskLimit).map(({item,at})=>{
    const title=esc(item.title);
    const meta=[item.category,item.kind==='checklist'&&Array.isArray(item.checks)?'清单 '+item.checks.filter(step=>step?.done).length+'/'+item.checks.length:''].filter(Boolean).join(' · ');
    const open=entryButton(item,'<span class="range-task-title">'+title+'<small>'+esc(meta)+'</small></span>'+timeMarkup(item,at),'bare range-task-open'+(!undated&&at<today.getTime()?' overdue':''));
    return '<div class="range-task-row"><button type="button" class="bare range-task-check" data-a="toggle" data-id="'+esc(item.id)+'" aria-label="完成：'+title+'"></button>'+open+'</div>';
  });
  const blank=undated?'暂无未定日期的待办':'这个时段没有待办';
  updateMarkup($('#rangeTaskList'),rows.join('')||'<div class="range-empty">'+empty(blank)+btn('添加待办','newAgenda')+'</div>');
  $('#moreRangeTasks').hidden=tasks.length<=rangeTaskLimit;
}
