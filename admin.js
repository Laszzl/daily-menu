import {projectBase,anonKey,make,formatTime} from './ui.js?v=20261203-6';
import {renderHistory} from './history.js?v=20261203-6';
import {renderBilling} from './billing.js?v=20261202-5';
const $=selector=>document.querySelector(selector),account=$('#admin-account'),login=$('#admin-login'),password=$('#admin-password'),message=$('#admin-message'),protectedRoot=$('#admin-protected');
const tabs=[...document.querySelectorAll('.settings-tab')],panels=[...document.querySelectorAll('[data-settings-panel]')];
let token=null,generation=0;const loaded=new Set(),controllers=new Set(),sequences={system:0,billing:0};
function selectPanel(name,load=true){tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.panel===name)));panels.forEach(panel=>{panel.hidden=panel.dataset.settingsPanel!==name;});if(load&&token&&!loaded.has(name)){loaded.add(name);loadPanel(name);}}
function lock(text=''){
  generation++;token=null;for(const controller of controllers)controller.abort();controllers.clear();loaded.clear();
  password.value='';account.hidden=false;login.querySelector('button').disabled=false;login.querySelector('button').textContent='登录';protectedRoot.hidden=true;$('#admin-logout').hidden=true;message.textContent=text;
  for(const id of ['#admin-history','#admin-dishes','#admin-system','#admin-billing'])$(id).replaceChildren();selectPanel('history',false);
}
async function request(path,body){
  if(!token)throw new Error('locked');const current=generation,controller=new AbortController();controllers.add(controller);
  try{
    const response=await fetch(projectBase+path,{method:'POST',headers:{apikey:anonKey,authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(25000)])});
    if(current!==generation)throw new Error('stale');
    if([401,403].includes(response.status)){lock('账号无权管理菜库或登录已过期。');throw new Error('unauthorized');}
    if(!response.ok)throw new Error('unavailable');return await response.json();
  }finally{controllers.delete(controller);}
}
const rpc=(name,body={})=>request('/rest/v1/rpc/'+name,body);
function loadPanel(name){
  const current=generation,isCurrent=()=>current===generation&&!!token;
  if(name==='history'||name==='dishes')return renderHistory({root:$('#admin-'+name),view:name==='dishes'?'dishes':'submissions',rpc,isCurrent});
  loadInfo(name);
}
async function loadInfo(name){
  if(!token)return;const current=generation,sequence=++sequences[name],root=$('#admin-'+name),button=$('#'+name+'-refresh');
  const valid=()=>current===generation&&sequence===sequences[name]&&!!token;button.disabled=true;root.setAttribute('aria-busy','true');root.replaceChildren(make('p','正在读取…','status-message'));
  try{
    const data=name==='system'?await rpc('menu_site_admin_status'):await request('/functions/v1/daily-menu-balance',{});
    if(!valid())return;
    if(name==='billing')renderBilling(root,data);
    else{
      if(!data||typeof data.checked_at!=='string'||Number.isNaN(Date.parse(data.checked_at)))throw new Error();
      const row=(label,value)=>{const el=make('div',null,'detail-row');el.append(make('span',label),make('strong',value));return el;};
      root.replaceChildren(row('连接状态','正常'),row('检查时间',formatTime(data.checked_at)));
    }
  }catch{if(valid()){root.replaceChildren(make('p',name==='system'?'连接失败，请重新检查。':'读取失败，请刷新重试。','status-message'));}}
  finally{if(valid()){button.disabled=false;root.setAttribute('aria-busy','false');}}
}
login.addEventListener('submit',async event=>{
  event.preventDefault();const current=++generation,button=login.querySelector('button');button.disabled=true;button.textContent='登录中…';message.textContent='';
  try{
    const credentials=JSON.stringify({email:$('#admin-email').value.trim(),password:password.value});password.value='';
    const response=await fetch(projectBase+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:anonKey,'content-type':'application/json'},body:credentials,signal:AbortSignal.timeout(20000)});
    if(current!==generation)return;
    if(!response.ok){lock(response.status===429?'尝试次数过多，请稍后重试。':'登录失败，请检查账号和密码。');return;}
    const session=await response.json();if(current!==generation)return;if(typeof session.access_token!=='string')throw new Error();token=session.access_token;
    if(await rpc('menu_site_admin_check')!==true)throw new Error();if(current!==generation)return;
    account.hidden=true;$('#admin-logout').hidden=false;message.textContent='';protectedRoot.hidden=false;selectPanel('history');$('#settings-title').focus({preventScroll:true});
  }catch{if(current===generation)lock('暂时无法解锁，请检查网络后重试。');}
  finally{if(current===generation){password.value='';button.disabled=false;button.textContent='登录';}}
});
tabs.forEach(tab=>tab.addEventListener('click',()=>selectPanel(tab.dataset.panel)));
$('#system-refresh').addEventListener('click',()=>loadInfo('system'));$('#billing-refresh').addEventListener('click',()=>loadInfo('billing'));
$('#admin-logout').addEventListener('click',()=>{lock();$('#admin-email').focus();});$('#settings').addEventListener('settingsleave',()=>lock());
