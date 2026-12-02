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
  const d=date(value);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+direction);return iso(d);
}
export function shortDate(value){const d=date(value);return `${d.getUTCMonth()+1}月${d.getUTCDate()}日`;}
export function periodTitle(view,value){
  const {start,end}=periodBounds(view,value),[y,m,d]=start.split('-').map(Number),[ey,em,ed]=end.split('-').map(Number);
  if(view==='month')return `${y}年${m}月`;
  return `${y}年${m}月${d}日 — ${ey!==y?ey+'年':''}${em!==m||ey!==y?em+'月':''}${ed}日`;
}
