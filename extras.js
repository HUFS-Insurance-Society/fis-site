/* FIS extras (2026-11) — 한/영 전환, 맨 위로, 일정 캘린더(.ics), 복사 버튼
   app.js 다음에 로드. 번역 사전은 i18n.js(window.FIS_EN)에 둔다. */
(()=>{
const EN=window.FIS_EN||{};
const KO_DAY={'일':'Sun','월':'Mon','화':'Tue','수':'Wed','목':'Thu','금':'Fri','토':'Sat'};
let lang='ko';try{if(localStorage.getItem('fis-lang')==='en')lang='en'}catch(e){}
const HANGUL=/[가-힣]/;
/* 사전에 없는 패턴 문자열 */
function rule(k){
  let m;
  if((m=k.match(/^(\d{2}\.\d{2}) \(([일월화수목금토])\)$/)))return `${m[1]} (${KO_DAY[m[2]]})`;
  if((m=k.match(/^샘플 (\d+)건$/)))return `${m[1]} sample${m[1]==='1'?'':'s'}`;
  if((m=k.match(/^(.+) 더 알아보기$/)))return `Learn more about ${m[1]}`;
  if((m=k.match(/^(.+) 캘린더에 추가$/)))return `Add ${tr(m[1])} to calendar`;
  if((m=k.match(/^샘플 리포트 상세: (.+)$/)))return `Sample report: ${tr(m[1])}`;
  if((m=k.match(/^(.+) 하위 메뉴$/)))return `${tr(m[1])} submenu`;
  if((m=k.match(/^(.+) \| FIS$/)))return `${tr(m[1])} | FIS`;
  return null;
}
function tr(k){return lang==='en'?(EN[k]??rule(k)??k):k}
function translateTree(root){
  if(lang!=='en'||!root)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];
  while(w.nextNode())nodes.push(w.currentNode);
  for(const n of nodes){const v=n.nodeValue;if(!HANGUL.test(v))continue;const k=v.trim();const e=EN[k]??rule(k);if(e!=null)n.nodeValue=v.replace(k,e)}
  root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(el=>{for(const a of ['placeholder','aria-label','title','alt']){const v=el.getAttribute(a);if(v&&HANGUL.test(v)){const e=EN[v.trim()]??rule(v.trim());if(e!=null)el.setAttribute(a,e)}}});
}
const ICON_UP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';

/* ── 헤더 도구: 언어 ───────────────────────── */
const header=document.querySelector('.header');
const tools=document.createElement('div');tools.className='hdr-tools';
tools.innerHTML=`<button type="button" class="hdr-btn lang-btn" data-lang-toggle lang="${lang==='en'?'ko':'en'}" aria-label="${lang==='en'?'한국어로 보기':'View in English'}">${lang==='en'?'KO':'EN'}</button>`;
header.insertBefore(tools,header.querySelector('.header-join'));
const drawerTools=document.createElement('div');drawerTools.className='drawer-tools';
drawerTools.innerHTML=`<button type="button" class="button outline" data-lang-toggle lang="${lang==='en'?'ko':'en'}">${lang==='en'?'한국어':'English'}</button>`;
document.querySelector('#mobile-nav').after(drawerTools);
document.addEventListener('click',e=>{
  if(e.target.closest('[data-lang-toggle]')){try{localStorage.setItem('fis-lang',lang==='en'?'ko':'en')}catch(_){}
    if(lang==='ko'){lang='en';applyLang();render();}else location.reload();return}
});
function applyLang(){document.documentElement.lang=lang;document.body.classList.toggle('is-en',lang==='en');
  const t=document.querySelector('[data-lang-toggle].hdr-btn');if(t){t.textContent=lang==='en'?'KO':'EN';t.setAttribute('aria-label',lang==='en'?'한국어로 보기':'View in English');t.setAttribute('lang',lang==='en'?'ko':'en')}
  document.querySelectorAll('.drawer-tools [data-lang-toggle]').forEach(b=>{b.textContent=lang==='en'?'한국어':'English';b.setAttribute('lang',lang==='en'?'ko':'en')});
  translateTree(document.querySelector('.skip'));translateTree(header);translateTree(document.querySelector('#mobile-drawer'));translateTree(document.querySelector('.footer'));translateTree(document.querySelector('#content-dialog'));
  const md=document.querySelector('meta[name=description]');if(md&&lang==='en')md.content='FIS, the Insurance Society of Hankuk University of Foreign Studies — studying insurance and actuarial science together.';
}

/* ── 렌더 후처리: 번역 · 영어 안내 ───────────────── */
const _render=render;
render=function(){_render();after()};
function after(){
  const main=document.querySelector('main');
  if(lang==='en'){
    if(page==='actuarial'&&!main.querySelector('.en-note')){const c=main.querySelector('.sub-content');if(c)c.insertAdjacentHTML('afterbegin','<p class="en-note">This page compares the HUFS Actuarial Science curriculum with the Korean actuarial exam and SOA syllabi, so course and exam details are shown in Korean.</p>')}
    translateTree(main);document.title=tr(document.title);
  }
}
const _open=openDialog;
openDialog=function(html){_open(html);translateTree(document.querySelector('#dialog-body'))};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── 맨 위로 ───────────────────────── */
const top=document.createElement('button');top.type='button';top.className='to-top';top.setAttribute('aria-label','맨 위로');top.innerHTML=ICON_UP;document.body.appendChild(top);
top.onclick=()=>{window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});document.querySelector('main').focus({preventScroll:true})};
let tRaf=0;const tCheck=()=>{if(tRaf)return;tRaf=requestAnimationFrame(()=>{tRaf=0;top.classList.toggle('is-on',scrollY>700)})};
addEventListener('scroll',tCheck,{passive:true});tCheck();

/* ── 일정 캘린더(.ics) ───────────────────────── */
const icsEsc=s=>String(s).replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
function ics(list){
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const ev=list.map(s=>{const d=s.date.replace(/-/g,'');const n=new Date(Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6)+1)).toISOString().slice(0,10).replace(/-/g,'');
    return ['BEGIN:VEVENT',`UID:fis-${d}-${s.kind}@hufs-fis`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${d}`,`DTEND;VALUE=DATE:${n}`,`SUMMARY:${icsEsc('[FIS] '+tr(s.ko.title))}`,`DESCRIPTION:${icsEsc(tr(s.ko.focus))}`,s.ko.venue?`LOCATION:${icsEsc(tr(s.ko.venue))}`:'','END:VEVENT'].filter(Boolean).join('\r\n')});
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HUFS FIS//Schedule//KO','CALSCALE:GREGORIAN','X-WR-CALNAME:FIS 2026-2','X-WR-TIMEZONE:Asia/Seoul',...ev,'END:VCALENDAR'].join('\r\n')+'\r\n';
}
function download(name,text){const url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ics]');if(!b)return;
  const v=b.dataset.ics,list=v==='all'?D.sessions.filter(s=>s.kind!=='recess'):D.sessions.filter(s=>s.date===v&&s.kind!=='recess');
  if(list.length)download(v==='all'?'FIS-2026-2-schedule.ics':`FIS-${v}.ics`,ics(list));
});

/* ── 복사 버튼 ───────────────────────── */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;
  const label=b.dataset.label||(b.dataset.label=b.textContent);let ok=false;
  try{await navigator.clipboard.writeText(b.dataset.copy);ok=true}catch(_){}
  b.textContent=ok?(lang==='en'?'Copied':'복사했습니다'):(lang==='en'?'Copy failed':b.dataset.copy);b.classList.toggle('is-done',ok);
  clearTimeout(b._t);b._t=setTimeout(()=>{b.textContent=label;b.classList.remove('is-done')},1800)});

/* 시작: 현재 언어 적용(이미 렌더된 첫 화면 포함) */
applyLang();if(lang==='en')after();
})();
