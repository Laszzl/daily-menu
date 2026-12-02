import {api, headers, make, dishButton, stopSpeech} from './ui.js?v=20261202-3';
import {validCalendarPage, dateLabels} from './data.mjs?v=20261202-3';
import {todayISO,periodBounds,periodDates,periodTitle,shiftPeriod,addDays,weekdayIndex,shortDate} from './calendar.mjs?v=20261202-3';
import './admin.js?v=20261202-3';

const menuPage = document.querySelector('#menu-page'), settings = document.querySelector('#settings');
const open = document.querySelector('#open-settings'), close = document.querySelector('#close-settings');
let menuScroll = 0;
function showPage() {
  const isSettings = location.hash === '#settings', wasSettings = !settings.hidden;
  if (isSettings && !wasSettings) menuScroll = window.scrollY;
  settings.hidden = !isSettings; menuPage.hidden = isSettings;
  if (wasSettings && !isSettings) settings.dispatchEvent(new Event('settingsleave'));
  stopSpeech(); window.scrollTo(0, isSettings ? 0 : menuScroll);
  (isSettings ? close : open).focus({preventScroll:true});
}
open.addEventListener('click', () => { history.pushState({page:'settings'}, '', '#settings'); showPage(); });
close.addEventListener('click', () => {
  if (history.state?.page === 'settings') history.back();
  else { history.replaceState(null, '', location.pathname + location.search); showPage(); }
});
window.addEventListener('popstate', showPage);
if (location.hash === '#settings') showPage();
const results=document.querySelector('#menu-results'),status=document.querySelector('#status'),title=document.querySelector('#period-title');
const weekButton=document.querySelector('#view-week'),monthButton=document.querySelector('#view-month');
const previous=document.querySelector('#period-previous'),next=document.querySelector('#period-next'),today=document.querySelector('#period-today');
let view='week',anchor=todayISO(),selected=anchor,sequence=0,controller,currentData=null;
function renderSubmissions(day,root){
  if(!day){root.append(make('p','暂无菜单','no-menu'));return;}
  for(const [index,submission] of day.submissions.entries()){
    const meal=make('div',null,'menu-submission');
    if(day.submissions.length>1)meal.append(make('p',`第 ${day.submissions.length-index} 次提交`,'submission-label'));
    const list=make('div',null,'dish-list');list.append(...submission.dishes.map(dishButton));meal.append(list);root.append(meal);
  }
}
function renderWeek(data){
  const days=new Map(data.items.map(day=>[day.date,day])),grid=make('div',null,'week-grid');
  for(const value of periodDates('week',data.start_date)){
    const box=make('section',null,'week-day'+(value===todayISO()?' is-today':'')),heading=make('header',null,'week-day-heading');
    const weekday=make('h3',dateLabels(value)[1]),time=make('time',shortDate(value));time.dateTime=value;
    heading.append(weekday,time);if(value===todayISO())heading.append(make('span','今天','today-badge'));
    box.append(heading);renderSubmissions(days.get(value),box);grid.append(box);
  }
  results.replaceChildren(grid);
}
function selectDay(value,focus=false){
  selected=value;stopSpeech();
  if(value<currentData.start_date||value>currentData.end_date){anchor=value;load(focus);return;}
  renderMonth(currentData,focus);
}
function renderMonth(data,focus=false){
  const days=new Map(data.items.map(day=>[day.date,day])),container=make('div'),grid=make('div',null,'month-grid');grid.setAttribute('aria-label',periodTitle('month',data.start_date));
  for(const text of ['一','二','三','四','五','六','日'])grid.append(make('div',text,'month-weekday'));
  for(let i=0;i<weekdayIndex(data.start_date);i++){const blank=make('span');blank.setAttribute('aria-hidden','true');grid.append(blank);}
  for(const value of periodDates('month',data.start_date)){
    const day=days.get(value),button=make('button',null,'month-day'+(value===todayISO()?' is-today':''));button.type='button';button.dataset.date=value;
    button.setAttribute('aria-pressed',String(value===selected));button.tabIndex=value===selected?0:-1;
    button.setAttribute('aria-label',`${dateLabels(value).join('，')}，${day?day.submissions.length+'份菜单':'暂无菜单'}`);
    if(value===todayISO())button.setAttribute('aria-current','date');
    button.append(make('span',String(Number(value.slice(8))),'month-day-number'));
    const marker=make('span',day?(day.submissions.length>1?`${day.submissions.length}份`:''):'','month-marker'+(day?' has-menu':''));marker.setAttribute('aria-hidden','true');button.append(marker);
    button.addEventListener('click',()=>selectDay(value,true));
    button.addEventListener('keydown',event=>{
      let amount=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7})[event.key];
      if(event.key==='Home')amount=-weekdayIndex(value);if(event.key==='End')amount=6-weekdayIndex(value);
      if(amount===undefined)return;event.preventDefault();try{selectDay(addDays(value,amount),true);}catch{}
    });grid.append(button);
  }
  const detail=make('section',null,'month-detail'),heading=make('header',null,'date-heading'),h=make('h2');
  const [label,weekday]=dateLabels(selected),time=make('time',label);time.dateTime=selected;h.append(time);heading.append(h,make('span',weekday));detail.append(heading);renderSubmissions(days.get(selected),detail);
  container.append(grid,detail);results.replaceChildren(container);
  if(focus)results.querySelector(`[data-date="${selected}"]`)?.focus({preventScroll:true});
}
function setView(value){if(value===view)return;view=value;anchor=selected||anchor;load();}
function move(direction){try{anchor=shiftPeriod(view,anchor,direction);selected=view==='month'?'':anchor;load();}catch{}}
async function load(focus=false){
  const current=++sequence;controller?.abort();controller=new AbortController();currentData=null;stopSpeech();
  weekButton.setAttribute('aria-pressed',String(view==='week'));monthButton.setAttribute('aria-pressed',String(view==='month'));
  const unit=view==='week'?'周':'月';previous.textContent='上一'+unit;next.textContent='下一'+unit;today.textContent='本'+unit;title.textContent=periodTitle(view,anchor);
  previous.disabled=next.disabled=true;results.replaceChildren();results.setAttribute('aria-busy','true');status.hidden=false;status.textContent='正在加载菜单…';
  try{
    const url=new URL(api,location.href);url.searchParams.set('view',view);url.searchParams.set('date',anchor);
    const response=await fetch(url,{headers,cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(20000)])});
    if(!response.ok)throw new Error();const data=await response.json();if(current!==sequence)return;
    const expected=periodBounds(view,anchor);
    if(!validCalendarPage(data)||data.view!==view||data.start_date!==expected.start||data.end_date!==expected.end)throw new Error();currentData=data;
    if(!selected||selected<data.start_date||selected>data.end_date)selected=data.items[0]?.date||data.start_date;
    if(view==='week')renderWeek(data);else renderMonth(data,focus);
    status.textContent=`本${unit}暂无菜单。`;status.hidden=data.items.length>0;
  }catch{if(current===sequence){const retry=make('button','重新加载','text-button');retry.type='button';retry.addEventListener('click',()=>load());status.hidden=false;status.replaceChildren(make('span','菜单暂时无法加载，请稍后重试。 '),retry);}}
  finally{if(current===sequence){results.setAttribute('aria-busy','false');for(const [button,direction] of [[previous,-1],[next,1]]){try{periodBounds(view,shiftPeriod(view,anchor,direction));button.disabled=false;}catch{button.disabled=true;}}}}
}
weekButton.addEventListener('click',()=>setView('week'));monthButton.addEventListener('click',()=>setView('month'));
previous.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));today.addEventListener('click',()=>{anchor=selected=todayISO();load();});
load();
