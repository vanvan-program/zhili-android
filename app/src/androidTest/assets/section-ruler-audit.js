const ticks=Array.from(document.querySelectorAll('#weekBoard .axis-tick'));
const expect=(v,label)=>{if(!v)throw Error(label)};
expect(ticks.length===11&&ticks.every(t=>t.querySelector('b')&&t.querySelectorAll('time').length===2),'只显示十一组节次');
const board=readOverview(day(weekOffset*7-(day().getDay()+6)%7),7,'',{days:7});
const bands=board.bands.filter(b=>b.number);
for(const [i,t] of ticks.entries()){
 const [num,start,end]=Array.from(t.children),times=[start,end];
 expect(num.textContent===String(i+1)&&start.textContent===weekClock(bands[i].start)&&end.textContent===weekClock(bands[i].end),'实际作息三行 '+(i+1));
 const [n,a,b]=[num,...times].map(e=>e.getBoundingClientRect()),r=t.getBoundingClientRect();
 expect(n.top>=r.top-1&&a.top>=n.bottom-1&&b.top>=a.bottom-1&&b.bottom<=r.bottom+1,'节次标签不重叠 '+(i+1));
 expect(times.every(e=>e.getBoundingClientRect().width<=r.width&&Math.abs((e.getBoundingClientRect().x+e.getBoundingClientRect().width/2)-(r.x+r.width/2))<1),'时间居中且完整');
}
const course=document.querySelector('#weekBoard .week-column .week-course[class*=course-tone]'),item=byId(course.dataset.id);
const top=ticks[item.period-1].getBoundingClientRect().top,bottom=ticks[item.periodEnd-1].getBoundingClientRect().bottom;
expect(Math.abs(course.getBoundingClientRect().top-top-2)<1&&Math.abs(bottom-course.getBoundingClientRect().bottom-2)<1,'跨节课程边缘与节次一致');
expect(!$('#weekBoard').textContent.includes('大学英语')&&!$('#weekBoard').textContent.includes('微信读书打卡'),'截图显示已保存规则');
return '十一节实际作息、三行对齐、跨节课程位置、过滤后的网格通过';
