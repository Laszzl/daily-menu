import {make,formatTime,pager} from './ui.js?v=20261202-2';
import {lastPage} from './data.mjs?v=20261202-2';
export function renderHistory({root,rpc,isCurrent}) {
  let view='submissions',page=0,search='',sequence=0;
  const tabs=make('div',null,'view-switch'),submissions=make('button','提交历史','check-button'),dishes=make('button','菜品汇总','check-button');
  submissions.type=dishes.type='button';tabs.append(submissions,dishes);
  const form=make('form',null,'search-form'),label=make('label','搜索菜名或日期');
  const controls=make('div',null,'search-controls'),input=make('input');input.id='history-query';input.type='search';input.maxLength=100;label.htmlFor=input.id;
  const submit=make('button','搜索','check-button');submit.type='submit';controls.append(input,submit);form.append(label,controls);
  const result=make('div');result.setAttribute('aria-live','polite');
  const pagination=make('nav',null,'pagination');pagination.setAttribute('aria-label','历史分页');
  root.replaceChildren(tabs,form,result,pagination);
  async function refresh() {
    const current=++sequence;submissions.setAttribute('aria-pressed',String(view==='submissions'));dishes.setAttribute('aria-pressed',String(view==='dishes'));
    label.textContent=view==='submissions'?'搜索菜名或日期':'搜索菜名';pagination.hidden=true;result.replaceChildren(make('p','正在读取…','hint'));
    try {
      const data=await rpc('menu_site_admin_history',{p_view:view,p_search:search,p_page:page});
      if(!isCurrent()||current!==sequence)return;
      if(!Array.isArray(data.items)||!Number.isSafeInteger(data.total)||data.total<0)throw new Error();
      if(page>lastPage(data.total)){page=lastPage(data.total);return refresh();}
      const rows=data.items.map(row=>{
        const box=make('article',null,'record');
        if(view==='submissions'){
          box.append(make('strong',row.date),make('p',`提交时间：${formatTime(row.created_at)}`,'hint'));
          const list=make('ul',null,'record-dishes');for(const dish of row.dishes)list.append(make('li',dish.name));box.append(list);
        }else box.append(make('strong',row.name),make('p',`出现 ${row.appearances} 次 · 最近菜单 ${row.last_date||'暂无'}`,'hint'));
        return box;
      });
      result.replaceChildren(...(rows.length?rows:[make('p','没有找到记录。','hint')]));
      pager(pagination,{page,total:data.total,onPage:next=>{page=next;refresh();}});
    }catch{if(isCurrent()&&current===sequence){const retry=make('button','重新加载','check-button');retry.type='button';retry.addEventListener('click',refresh);result.replaceChildren(make('p','记录暂时无法读取，请稍后重试。','hint'),retry);}}
  }
  submissions.addEventListener('click',()=>{view='submissions';page=0;refresh();});dishes.addEventListener('click',()=>{view='dishes';page=0;refresh();});
  form.addEventListener('submit',event=>{event.preventDefault();search=input.value.trim();page=0;refresh();});refresh();
}
