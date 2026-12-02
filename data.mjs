export function validMenuPage(data) {
  return data && Number.isSafeInteger(data.total) && data.total >= 0 && data.page_size === 20 && Array.isArray(data.items) && data.items.every(day =>
    /^\d{4}-\d{2}-\d{2}$/.test(day.date) && Array.isArray(day.submissions) && day.submissions.every(s =>
      Number.isSafeInteger(s.id) && s.id > 0 && Array.isArray(s.dishes) && s.dishes.length === 4 && s.dishes.every(d =>
        Number.isSafeInteger(d.id) && d.id > 0 && typeof d.name === 'string' && d.name.length > 0)));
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
