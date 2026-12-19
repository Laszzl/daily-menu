// Public client identifier; administrative credentials remain on the server.
export const api = 'https://glnkkvnnelzcetvnkpvn.supabase.co/functions/v1/daily-menu-site';
export const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdsbmtrdm5uZWx6Y2V0dm5rcHZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NjAwMDgsImV4cCI6MjExMzIzNjAwOH0.XFg_IeQmYJFE1pCOKv9gY8tGN-ipdKVEM1iDdmOLIwo';
export const projectBase = api.replace('/functions/v1/daily-menu-site','');
export const headers = {authorization:`Bearer ${anonKey}`,apikey:anonKey};
export const make = (tag,text,cls) => {const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
export const formatTime = value => value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}) : '暂无记录';
let noticeTimer, playback=0;
export function announce(message) {const root=document.querySelector('#notice');root.textContent=message;root.classList.add('visible');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>root.classList.remove('visible'),3000);}
export function stopSpeech() {playback++;try{window.speechSynthesis?.cancel();}catch{}}
export function dishButton(dish) {
  const button=make('button',null,'dish-button');button.type='button';button.setAttribute('aria-label',`朗读菜名：${dish.name}`);
  const icon=make('span',null,'play');icon.setAttribute('aria-hidden','true');
  icon.innerHTML='<svg viewBox="0 0 24 24" fill="none"><path d="M4 10v4h3l4 3V7l-4 3H4ZM15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  button.append(make('span',dish.name,'dish-name'),icon);
  button.addEventListener('click',()=>{
    if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window))return announce('当前浏览器不支持系统语音');
    stopSpeech();const request=playback;
    try {const utterance=new SpeechSynthesisUtterance(dish.name);utterance.lang='zh-CN';utterance.onerror=event=>{if(request===playback&&!['canceled','interrupted'].includes(event.error))announce('语音播放失败，请检查设备声音并重试');};window.speechSynthesis.speak(utterance);}
    catch{announce('语音播放失败，请检查设备声音并重试');}
  });return button;
}
export function pager(root,{page,total,unit='条',onPage}) {
  root.hidden=total<=20;if(total<=20)return;
  if(!root.firstElementChild){const previous=make('button','上一页','check-button'),label=make('span'),next=make('button','下一页','check-button');previous.type=next.type='button';root.append(previous,label,next);}
  const [previous,label,next]=root.children;
  previous.disabled=page===0;next.disabled=(page+1)*20>=total;
  previous.onclick=()=>onPage(page-1);next.onclick=()=>onPage(page+1);
  label.textContent=`第 ${page+1} 页 · 共 ${total} ${unit}`;
}
