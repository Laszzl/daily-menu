import {make} from './ui.js?v=20261202-5';
import {todayISO,periodBounds,periodTitle,shiftPeriod,addDays,monthWeeks} from './calendar.mjs?v=20261203-1';

export function initWeekPicker({trigger,getDate,onSelect}){
  const dialog=document.querySelector('#week-picker'),rows=document.querySelector('#week-picker-rows');
  const title=document.querySelector('#week-picker-month'),previous=document.querySelector('#week-picker-previous'),next=document.querySelector('#week-picker-next');
  let month;
  function choose(value){dialog.close();onSelect(value);}
  function render(focusDate){
    const current=todayISO(),selected=periodBounds('week',getDate()).start;
    title.textContent=periodTitle('month',month);rows.replaceChildren();
    for(const dates of monthWeeks(month)){
      const monday=dates[0],button=make('button',null,'week-picker-row');button.type='button';button.dataset.week=monday;
      button.setAttribute('aria-pressed',String(monday===selected));
      button.setAttribute('aria-label',`${periodTitle('week',monday)}，${Number(monday.slice(5,7))}月${Number(monday.slice(8))}日周一`);
      for(const value of dates){
        const day=make('span',String(Number(value.slice(8))),(value.slice(0,7)!==month.slice(0,7)?'outside-month ':'')+(value===current?'picker-today':''));
        day.setAttribute('aria-hidden','true');button.append(day);
      }
      button.addEventListener('click',()=>choose(monday===selected?getDate():monday));
      button.addEventListener('keydown',event=>{
        if(!['ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();
        try{
          const target=addDays(monday,event.key==='ArrowUp'?-7:7);
          if(!rows.querySelector(`[data-week="${target}"]`))month=target;
          render(target);
        }catch{}
      });rows.append(button);
    }
    for(const [button,direction] of [[previous,-1],[next,1]]){
      try{monthWeeks(shiftPeriod('month',month,direction));button.disabled=false;}catch{button.disabled=true;}
    }
    if(focusDate)rows.querySelector(`[data-week="${periodBounds('week',focusDate).start}"]`)?.focus({preventScroll:true});
  }
  trigger.addEventListener('click',()=>{
    month=getDate();render();dialog.showModal();trigger.setAttribute('aria-expanded','true');
    rows.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  });
  for(const [button,direction] of [[previous,-1],[next,1]])button.addEventListener('click',()=>{month=shiftPeriod('month',month,direction);render();});
  document.querySelector('#week-picker-today').addEventListener('click',()=>choose(todayISO()));
  document.querySelector('#week-picker-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{trigger.setAttribute('aria-expanded','false');trigger.focus({preventScroll:true});});
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
}
