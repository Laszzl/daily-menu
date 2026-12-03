export function isISODate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000'))return false;
  const date=new Date(value+'T00:00:00Z');return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
function date(value){if(!isISODate(value))throw new RangeError('Invalid date');return new Date(value+'T00:00:00Z');}
function iso(value){if(value.getUTCFullYear()<1||value.getUTCFullYear()>9999)throw new RangeError('Date out of range');return value.toISOString().slice(0,10);}
export function todayISO(now=new Date()){
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const get=type=>parts.find(part=>part.type===type).value;return `${get('year')}-${get('month')}-${get('day')}`;
}
export function addDays(value,amount){const d=date(value);d.setUTCDate(d.getUTCDate()+amount);return iso(d);}
export function weekdayIndex(value){return (date(value).getUTCDay()+6)%7;}
export function periodBounds(view,value){
  const d=date(value);
  if(view==='week'){const start=addDays(value,-weekdayIndex(value));return {start,end:addDays(start,6)};}
  if(view!=='month')throw new RangeError('Invalid view');
  d.setUTCDate(1);const start=iso(d);d.setUTCMonth(d.getUTCMonth()+1);d.setUTCDate(0);return {start,end:iso(d)};
}
export function periodDates(view,value){const {start,end}=periodBounds(view,value),items=[];let current=start;while(current<=end){items.push(current);if(current===end)break;current=addDays(current,1);}return items;}
export function shiftPeriod(view,value,direction){
  if(view==='week')return addDays(value,direction*7);
  const d=date(value),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+direction);
  const last=new Date(d);last.setUTCMonth(last.getUTCMonth()+1);last.setUTCDate(0);d.setUTCDate(Math.min(day,last.getUTCDate()));return iso(d);
}
export function shortDate(value){const d=date(value);return `${d.getUTCMonth()+1}月${d.getUTCDate()}日`;}
export function periodTitle(view,value){
  if(view==='month'){const d=date(value);return `${d.getUTCFullYear()}年${d.getUTCMonth()+1}月`;}
  const thursday=date(addDays(value,3-weekdayIndex(value))),year=thursday.getUTCFullYear();
  const first=date(`${String(year).padStart(4,'0')}-01-01`),week=Math.ceil(((thursday-first)/86400000+1)/7);
  return `${year}年第${week}周`;
}
export function weekLabel(value,current=todayISO()){
  const distance=(date(periodBounds('week',value).start)-date(periodBounds('week',current).start))/604800000;
  return ({[-1]:'上周',0:'本周',1:'下周'})[distance]||periodTitle('week',value);
}
export function monthWeeks(value){
  const {start,end}=periodBounds('month',value),weeks=[];
  for(let monday=periodBounds('week',start).start;monday<=end;monday=addDays(monday,7))weeks.push(periodDates('week',monday));
  return weeks;
}
