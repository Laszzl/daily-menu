import {api, headers, make, dishButton, pager, stopSpeech} from './ui.js?v=20261202-1';
import {validMenuPage, lastPage, dateLabels} from './data.mjs?v=20261202-1';
import './admin.js?v=20261202-1';

const menuPage = document.querySelector('#menu-page'), settings = document.querySelector('#settings');
const open = document.querySelector('#open-settings'), close = document.querySelector('#close-settings');
let menuScroll = 0;
function showPage() {
  const isSettings = location.hash === '#settings', wasSettings = !settings.hidden;
  if (isSettings && !wasSettings) menuScroll = window.scrollY;
  settings.hidden = !isSettings; menuPage.hidden = isSettings;
  if (wasSettings && !isSettings) settings.dispatchEvent(new Event('settingsleave'));
  stopSpeech(); window.scrollTo(0, isSettings ? 0 : menuScroll);
  (isSettings ? close : open).focus({preventScroll:true});
}
open.addEventListener('click', () => { history.pushState({page:'settings'}, '', '#settings'); showPage(); });
close.addEventListener('click', () => {
  if (history.state?.page === 'settings') history.back();
  else { history.replaceState(null, '', location.pathname + location.search); showPage(); }
});
window.addEventListener('popstate', showPage);
if (location.hash === '#settings') showPage();
const results = document.querySelector('#menu-results'), status = document.querySelector('#status');
const pagination = document.querySelector('#menu-pagination');
let page = 0, search = '', sequence = 0, controller;
async function load(scroll = false) {
  const current = ++sequence; controller?.abort(); controller = new AbortController();
  stopSpeech(); results.replaceChildren(); results.setAttribute('aria-busy','true');
  status.hidden = false; status.textContent = '正在加载菜单…'; pagination.hidden = true;
  try {
    const url = new URL(api,location.href); url.searchParams.set('page', String(page)); url.searchParams.set('search', search);
    const response = await fetch(url, {headers,cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(20000)])});
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (current !== sequence) return;
    if (!validMenuPage(data)) throw new Error();
    if (page > lastPage(data.total)) { page = lastPage(data.total); return load(scroll); }
    for (const day of data.items) {
      const section = make('section', null, 'menu-day');
      const heading = make('header', null, 'date-heading'), title = make('h2');
      const [label, weekday] = dateLabels(day.date), time = make('time', label); time.dateTime = day.date;
      title.append(time); heading.append(title, make('span', weekday)); section.append(heading);
      for (const [index, submission] of day.submissions.entries()) {
        const meal = make('div', null, 'menu-submission');
        if (day.submissions.length > 1) meal.append(make('p', `第 ${day.submissions.length - index} 次提交`, 'submission-label'));
        const list = make('div', null, 'dish-list'); list.append(...submission.dishes.map(dishButton));
        meal.append(list); section.append(meal);
      }
      results.append(section);
    }
    status.textContent = search ? '没有找到匹配的菜单。' : '还没有菜单记录。'; status.hidden = data.items.length > 0;
    pager(pagination, {page,total:data.total,unit:'个日期',onPage:next => {page=next;load(true);}});
    if (scroll) window.scrollTo({top:0,behavior:'instant'});
  } catch {
    if (current !== sequence) return;
    status.replaceChildren(make('span','菜单暂时无法加载，请稍后重试。 '));
    const retry = make('button','重新加载','text-button'); retry.type='button'; retry.addEventListener('click',()=>load()); status.append(retry);
  } finally { if (current === sequence) results.setAttribute('aria-busy','false'); }
}
 document.querySelector('#menu-search').addEventListener('submit',event => {
  event.preventDefault(); search=document.querySelector('#menu-query').value.trim(); page=0; load();
});
load();
