import {isISODate,periodBounds} from './calendar.mjs?v=20261202-5';
export function validCalendarPage(data){
  if(!data||!['week','month'].includes(data.view)||!isISODate(data.start_date)||!isISODate(data.end_date)||!Array.isArray(data.items))return false;
  const bounds=periodBounds(data.view,data.start_date);
  if(bounds.start!==data.start_date||bounds.end!==data.end_date||new Set(data.items.map(day=>day.date)).size!==data.items.length)return false;
  return data.items.every(day=>isISODate(day.date)&&day.date>=data.start_date&&day.date<=data.end_date&&Array.isArray(day.submissions)&&day.submissions.length>0&&day.submissions.every(s=>Number.isSafeInteger(s.id)&&s.id>0&&Array.isArray(s.dishes)&&s.dishes.length===4&&s.dishes.every(d=>Number.isSafeInteger(d.id)&&d.id>0&&typeof d.name==='string'&&d.name.length>0)));
}
export function lastPage(total, pageSize = 20) { return Math.max(0, Math.ceil(total / pageSize) - 1); }
export function dateLabels(value) {
  const date = new Date(`${value}T12:00:00+08:00`);
  return [new Intl.DateTimeFormat('zh-CN', {timeZone:'Asia/Shanghai',year:'numeric',month:'long',day:'numeric'}).format(date),
    new Intl.DateTimeFormat('zh-CN', {timeZone:'Asia/Shanghai',weekday:'long'}).format(date)];
}
export function money(value, field = 'available') {
  if (value?.status === 'not_configured') return '未接入';
  if (value?.status !== 'ok') return '暂时无法读取';
  if (field === 'amount' && value.amount === null) return '暂无账单';
  const amount = value[field];
  if (typeof amount !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(amount) || !Number.isFinite(Number(amount)) || !['CNY','USD','JPY'].includes(value.currency)) return '暂时无法读取';
  return new Intl.NumberFormat('zh-CN', {style:'currency',currency:value.currency,minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(amount));
}
