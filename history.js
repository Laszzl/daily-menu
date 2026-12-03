import {make,pager} from './ui.js?v=20261203-6';
import {lastPage,dateLabels} from './data.mjs?v=20261202-5';
export function renderHistory({root,view='submissions',rpc,isCurrent}) {
  let page=0,sequence=0;
  const result=make('div');result.setAttribute('aria-live','polite');
  const pagination=make('nav',null,'pagination');pagination.hidden=true;pagination.setAttribute('aria-label','历史分页');
  root.replaceChildren(result,pagination);
  async function refresh() {
    const current=++sequence;root.setAttribute('aria-busy','true');
    if(!result.hasChildNodes())result.append(make('p','正在读取…','status-message'));
    try {
      const data=await rpc('menu_site_admin_records',{p_view:view,p_page:page});
      if(!isCurrent()||current!==sequence)return;
      if(!Array.isArray(data.items)||!Number.isSafeInteger(data.total)||data.total<0)throw new Error();
      if(page>lastPage(data.total)){page=lastPage(data.total);return refresh();}
      const rows=data.items.map(row=>{
        const box=make('article',null,'record');
        if(view==='submissions'){
          box.append(make('strong',dateLabels(row.date)[0]));
          const list=make('ul',null,'record-dishes');for(const dish of row.dishes)list.append(make('li',dish.name));box.append(list);
        }else{box.classList.add('dish-record');box.append(make('strong',row.name),make('span',`出现 ${row.appearances} 次`,'record-count'));}
        return box;
      });
      result.replaceChildren(...(rows.length?rows:[make('p',view==='dishes'?'暂无菜品。':'暂无菜单记录。','status-message')]));
      pager(pagination,{page,total:data.total,onPage:next=>{page=next;refresh();}});
    }catch{if(isCurrent()&&current===sequence){const retry=make('button','重试','check-button');retry.type='button';retry.addEventListener('click',refresh);result.replaceChildren(make('p','记录读取失败。','status-message'),retry);}}
    finally{if(isCurrent()&&current===sequence)root.setAttribute('aria-busy','false');}
  }
  refresh();
}
