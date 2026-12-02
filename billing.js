import {make} from './ui.js?v=20261202-5';
import {money} from './data.mjs?v=20261202-5';
export function renderBilling(root,data){
  const balance=money(data?.volc),summary=make('div',null,'balance-summary'),alerts=make('div');
  summary.append(make('p','可用余额'),make('strong',balance,'billing-amount'+(['未接入','暂时无法读取'].includes(balance)?' unavailable':'')));
  const bills=make('div',null,'bill-summary'),heading=make('h3','AIDAP Supabase 账单');
  for(const [key,label] of [['current','本月已出账'],['previous','上月已出账']]){
    const item=make('div');item.append(make('span',label),make('strong',money(data?.volc_bill?.[key],'amount')));bills.append(item);
  }
  const prefs=make('details',null,'billing-preferences');prefs.append(make('summary','本机余额提醒'));
  const form=make('form'),inputs={};let settings={};try{const parsed=JSON.parse(localStorage.getItem('daily-menu-balance-alerts-v1')||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed)){settings=parsed;if(Object.hasOwn(settings,'ali')){delete settings.ali;localStorage.setItem('daily-menu-balance-alerts-v1',JSON.stringify(settings));}}}catch{}
  for(const [key,label] of [['volc','提醒阈值（元）']]){
    const wrap=make('label',label),input=make('input');input.type='number';input.min='0';input.step='0.01';input.placeholder='留空关闭提醒';
    input.value=typeof settings[key]==='number'&&Number.isFinite(settings[key])&&settings[key]>=0?String(settings[key]):'';inputs[key]=input;wrap.append(input);form.append(wrap);
  }
  const save=make('button','保存','check-button');save.type='submit';const feedback=make('p',null,'status-message');feedback.setAttribute('role','status');form.append(save,feedback);prefs.append(form);
  function renderAlerts(){alerts.replaceChildren();for(const [key,label] of [['volc','火山引擎']]){const threshold=settings[key],balance=data?.[key];if(typeof threshold==='number'&&Number.isFinite(threshold)&&threshold>=0&&balance?.status==='ok'&&balance.currency==='CNY'&&typeof balance.available==='string'&&balance.available.trim()!==''&&Number.isFinite(Number(balance.available))&&Number(balance.available)<threshold)alerts.append(make('p',`${label}余额低于提醒金额`,'billing-alert'));}}
  form.addEventListener('submit',event=>{event.preventDefault();const next={};for(const key of ['volc'])if(inputs[key].value!==''){const n=Number(inputs[key].value);if(!Number.isFinite(n)||n<0)return;next[key]=n;}try{localStorage.setItem('daily-menu-balance-alerts-v1',JSON.stringify(next));settings=next;feedback.textContent='已保存';renderAlerts();}catch{feedback.textContent='保存失败，请重试。';}});
  renderAlerts();root.replaceChildren(alerts,summary,heading,bills,prefs);
}
