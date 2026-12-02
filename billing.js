import {make,formatTime} from './ui.js?v=20261202-3';
import {money} from './data.mjs?v=20261202-3';
export function renderBilling(root,data){
  const row=(label,value)=>{const el=make('div',null,'detail-row');el.append(make('span',label),make('strong',value));return el;};
  const cards=make('div',null,'billing-balances'),alerts=make('div');
  for(const [key,label,caption] of [['volc','火山引擎','账户可用余额']]){
    const card=make('article',null,'billing-card'),balance=money(data?.[key]);
    card.append(make('h3',label),make('p',caption,'billing-caption'),make('strong',balance,'billing-amount'+(['未接入','暂时无法读取'].includes(balance)?' unavailable':'')),row('本月已出账',money(data?.[key+'_bill']?.current,'amount')),row('上月已出账',money(data?.[key+'_bill']?.previous,'amount')));cards.append(card);
  }
  const scope=make('p','火山：账户内 AIDAP Supabase 账单。账单可能延迟。','billing-scope');
  const checked=make('p',`更新时间：${formatTime(data?.checked_at)}`,'billing-scope');
  const prefs=make('details',null,'billing-preferences');prefs.append(make('summary','余额提醒'));
  const form=make('form'),inputs={};let settings={};try{const parsed=JSON.parse(localStorage.getItem('daily-menu-balance-alerts-v1')||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed)){settings=parsed;if(Object.hasOwn(settings,'ali')){delete settings.ali;localStorage.setItem('daily-menu-balance-alerts-v1',JSON.stringify(settings));}}}catch{}
  for(const [key,label] of [['volc','火山引擎阈值（元）']]){
    const wrap=make('label',label),input=make('input');input.type='number';input.min='0';input.step='0.01';input.placeholder='不提醒';
    input.value=typeof settings[key]==='number'&&Number.isFinite(settings[key])&&settings[key]>=0?String(settings[key]):'';inputs[key]=input;wrap.append(input);form.append(wrap);
  }
  const save=make('button','保存提醒','check-button');save.type='submit';const feedback=make('p','仅保存在当前设备。','hint');feedback.setAttribute('role','status');form.append(save,feedback);prefs.append(form);
  function renderAlerts(){alerts.replaceChildren();for(const [key,label] of [['volc','火山引擎']]){const threshold=settings[key],balance=data?.[key];if(typeof threshold==='number'&&Number.isFinite(threshold)&&threshold>=0&&balance?.status==='ok'&&balance.currency==='CNY'&&typeof balance.available==='string'&&balance.available.trim()!==''&&Number.isFinite(Number(balance.available))&&Number(balance.available)<threshold)alerts.append(make('p',`${label}余额低于提醒金额`,'billing-alert'));}}
  form.addEventListener('submit',event=>{event.preventDefault();const next={};for(const key of ['volc'])if(inputs[key].value!==''){const n=Number(inputs[key].value);if(!Number.isFinite(n)||n<0)return;next[key]=n;}try{localStorage.setItem('daily-menu-balance-alerts-v1',JSON.stringify(next));settings=next;feedback.textContent='已保存到当前设备。';renderAlerts();}catch{feedback.textContent='暂时无法保存，请检查浏览器设置。';}});
  renderAlerts();root.replaceChildren(alerts,cards,scope,checked,prefs);
}
