/* 보험계리학전공 상단 APV 모션 (2026-11-04)
   20세 종신보험(사망 연도 말 지급, 보험금 1): A20 = Σ v^(k+1) · k|q20
   생존모형: SOA 표준생존모형(Makeham) μx = A + B·c^x, A=0.00022, B=2.7e-6, c=1.124 · 이율 5%
   - 오른쪽 그래프: 생존곡선 ₜp₂₀(실선)와 할인계수 vᵗ(점선). 가로축 나이 20–110
   - 해마다의 사망확률 띠(높이 k|q20 = ₖp₂₀ − ₖ₊₁p₂₀)가 지급 시점 k+1에서 t=0으로 이동하고,
     도착하면 폭 v^(k+1)로 왼쪽 단위 사각형(가로 1 = 보험금, 세로 1 = 확률)에 오른쪽 정렬로 쌓인다 → 쌓인 넓이 = A20
   app.js의 bindActuarial이 apvInit / amPlay / amReset을 부른다. 동작 줄이기 설정이면 완성 상태로 정지 */
const APV=(()=>{const A=.00022,B=27e-7,c=1.124,x=20,v=1/1.05,K=90,lc=Math.log(c),bc=B*Math.pow(c,x),S=t=>Math.exp(-A*t-bc*(Math.pow(c,t)-1)/lc),s=[],w=[],q=[];for(let k=0;k<=K;k++){s.push(S(k));w.push(Math.pow(v,k))}let ax=0,part=0;for(let k=0;k<200;k++)ax+=Math.pow(v,k+1)*(S(k)-S(k+1));for(let k=0;k<K;k++){q.push(w[k+1]*(s[k]-s[k+1]));part+=q[k]}return{S,v,K,s,w,q,ax,tail:ax-part}})();
let apvS=null,apvRaf=0,apvRO=null;
const APV_D0=1.9,APV_DK=.09,APV_END=15.2,APV_RE=1.6,
APV_PLAY='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
APV_PAUSE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M9 5.5v13M15 5.5v13"/></svg>';
function apvStop(){cancelAnimationFrame(apvRaf);apvRaf=0;if(apvRO){apvRO.disconnect();apvRO=null}apvS=null}
function apvInit(fig){apvStop();const fr=fig&&fig.querySelector('.apv');if(!fr)return;const $=s=>fr.querySelector(s),cv=$('canvas');
const a=apvS={fr,cv,ctx:cv.getContext('2d'),t:reduceMotion?13:0,last:0,on:false,paused:false,g:null,W:0,H:0,txt:'',font:getComputedStyle(document.body).fontFamily,num:$('.apv-val b'),val:$('.apv-val'),chip:$('.apv-chip'),chipN:$('.apv-chip b'),lp:$('.apv-lp'),lv:$('.apv-lv'),btn:$('.apv-btn')};
cv.setAttribute('aria-label','20세 종신보험의 보험수리적 현재가치를 나타낸 그림. 생존곡선에서 해마다의 사망확률이 현재로 옮겨지며 이율 5%로 할인되어 단위 사각형 안에 쌓이고, 쌓인 넓이 A20은 '+APV.ax.toFixed(4)+'입니다.');
a.btn.onclick=()=>{a.paused=!a.paused;apvBtn();if(a.paused){cancelAnimationFrame(apvRaf);apvRaf=0}else apvRun()};
apvBtn();apvSize();apvDraw();if('ResizeObserver' in window){apvRO=new ResizeObserver(()=>{apvSize();apvDraw()});apvRO.observe(fr)}}
function apvBtn(){const a=apvS;a.btn.innerHTML=a.paused?APV_PLAY:APV_PAUSE;a.btn.setAttribute('aria-label',a.paused?'모션 재생':'모션 일시정지')}
function apvSize(){const a=apvS;if(!a)return;const r=a.fr.getBoundingClientRect(),W=r.width,H=r.height;if(!W||!H)return;const d=Math.min(window.devicePixelRatio||1,2);a.cv.width=Math.round(W*d);a.cv.height=Math.round(H*d);a.ctx.setTransform(d,0,0,d,0,0);
const sm=W<560,y0=Math.max(H*.13,50),yb=H-Math.max(H*.15,sm?40:54),L=W*.07,Wm=W*(sm?.24:.22),P0=L+Wm,R=W*.95,g={sm,y0,yb,L,Wm,P0,R,py:(R-P0)/APV.K};a.W=W;a.H=H;a.g=g;
const X=u=>P0+u*g.py,Y=p=>y0+(1-p)*(yb-y0);
a.lp.style.left=(X(72)+8)+'px';a.lp.style.top=(Y(APV.S(72))-10)+'px';a.lv.style.left=X(12)+'px';a.lv.style.top=(Y(Math.pow(APV.v,12))+6)+'px';a.val.style.left=L+'px';a.val.style.top=(yb+(sm?10:12))+'px'}
function apvDraw(){const a=apvS;if(!a||!a.g)return;const{ctx,W,H,g}=a,t=a.t,{K,s,w,q,S,v}=APV;ctx.clearRect(0,0,W,H);
const X=u=>g.P0+u*g.py,Y=p=>g.y0+(1-p)*(g.yb-g.y0),cl=u=>u<0?0:u>1?1:u,eo=u=>1-Math.pow(1-cl(u),3),eio=u=>(u=cl(u),u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2),rgba=al=>'rgba(255,255,255,'+al+')',px=n=>Math.round(n)+.5,
seg=(x1,y1,x2,y2)=>{ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
ctx.lineWidth=1;
// 모눈: 5년·0.05 간격, 10년·0.25마다 진하게
for(let u=0;u<=K;u+=5){ctx.strokeStyle=rgba(u%10?.05:.11);seg(px(X(u)),g.y0,px(X(u)),g.yb)}
for(let j=0;j<=20;j++){ctx.strokeStyle=rgba(j%5?.05:.11);seg(g.P0,px(Y(j/20)),g.R,px(Y(j/20)))}
// 현재의 단위 사각형(가로 1 = 보험금, 세로 1 = 확률)
ctx.strokeStyle=rgba(.07);for(let j=1;j<4;j++){seg(px(g.L+g.Wm*j/4),g.y0,px(g.L+g.Wm*j/4),g.yb);seg(g.L,px(Y(j/4)),g.P0,px(Y(j/4)))}
ctx.setLineDash([2,3]);ctx.strokeStyle=rgba(.5);ctx.beginPath();ctx.moveTo(g.P0,px(g.y0));ctx.lineTo(px(g.L),px(g.y0));ctx.lineTo(px(g.L),px(g.yb));ctx.lineTo(g.P0,px(g.yb));ctx.stroke();ctx.setLineDash([]);
ctx.strokeStyle=rgba(.6);seg(px(g.P0),g.y0,px(g.P0),g.yb);ctx.strokeStyle=rgba(.35);seg(g.P0,px(g.yb),g.R,px(g.yb));
ctx.font='12px '+a.font;ctx.fillStyle=rgba(.62);ctx.textAlign='center';ctx.textBaseline='top';
(g.sm?[40,80]:[0,20,40,60,80]).forEach(u=>{seg(px(X(u)),g.yb,px(X(u)),g.yb+4);ctx.fillText(String(20+u),X(u),g.yb+8)});
ctx.font='italic 13px Georgia,serif';ctx.textBaseline='bottom';ctx.fillText('t = 0',X(0),g.y0-8);
const pc=eo(t/1.4)*K,ff=1-eio((t-14.4)/.8),dock=[];let val=0,lastG=0;
// 연도별 사망확률 띠: 지급 시점 k+1 → t=0 이동(지나온 자리는 옅은 빗금), 도착하면 폭 v^(k+1)로 쌓임
for(let k=0;k<K;k++){const T=k+1;if(T>pc+1e-6)break;const y1=Y(s[k]),y2=Y(s[k+1]),dep=APV_D0+k*APV_DK,arr=dep+.45+T*.012,xT=X(T);
const rAl=t<dep?.5:.5*(1-ff);if(rAl>.01){ctx.strokeStyle=rgba(rAl);ctx.lineWidth=1;seg(px(xT),y1,px(xT),y2)}
if(t<dep||ff<=0)continue;const f=eio((t-dep)/(arr-dep)),sx=X(T*(1-f));
ctx.fillStyle=rgba(.07*ff);ctx.fillRect(sx,y1,xT-sx,y2-y1);ctx.strokeStyle=rgba(.15*ff);ctx.lineWidth=1;seg(sx,px(y1),xT,px(y1));
if(t<arr){ctx.strokeStyle=rgba(.95);ctx.lineWidth=1.5;seg(sx,y1-1,sx,y2+1)}
else{const gk=eo((t-arr)/.35);dock.push([y1,y2,g.Wm*w[T]*gk]);val+=q[k]*gk;if(k===K-1)lastG=gk}}
val+=APV.tail*lastG;
// 생존곡선(실선)·할인곡선(점선)
if(pc>0){ctx.setLineDash([4,4]);ctx.strokeStyle=rgba(.5);ctx.lineWidth=1;ctx.beginPath();for(let u=0;u<=pc;u+=.25){u?ctx.lineTo(X(u),Y(Math.pow(v,u))):ctx.moveTo(X(u),Y(1))}ctx.lineTo(X(pc),Y(Math.pow(v,pc)));ctx.stroke();ctx.setLineDash([]);
ctx.strokeStyle=rgba(.95);ctx.lineWidth=1.5;ctx.beginPath();for(let u=0;u<=pc;u+=.25){u?ctx.lineTo(X(u),Y(S(u))):ctx.moveTo(X(u),Y(1))}ctx.lineTo(X(pc),Y(S(pc)));ctx.stroke();
if(pc<K-1e-3){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(X(pc),Y(S(pc)),2.5,0,7);ctx.fill()}}
ctx.fillStyle=rgba(.9*ff);dock.forEach(([y1,y2,bw])=>ctx.fillRect(g.P0-bw,y1,bw,y2-y1));
ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1;dock.forEach(([y1,y2,bw])=>{if(y2-y1>3)seg(g.P0-bw,px(y1),g.P0,px(y1))});
// 지급 시점을 따라가는 주사선과 나이 표시
const sc=t>=APV_D0-.2&&t<=APV_D0+(K-1)*APV_DK+.5&&ff>0;
if(sc){const Ts=Math.min(K,Math.max(1,(t-APV_D0)/APV_DK+1)),xs=X(Ts);ctx.strokeStyle=rgba(.35);seg(px(xs),g.y0,px(xs),g.yb);a.chipN.textContent=String(20+Math.round(Ts));const cw=a.chip.offsetWidth;a.chip.style.transform='translate('+Math.round(xs+cw+12>g.R?xs-cw-6:xs+6)+'px,'+Math.round(g.y0+6)+'px)'}
a.chip.style.opacity=sc?1:0;
const txt=val.toFixed(4);if(txt!==a.txt){a.txt=txt;a.num.textContent=txt}
a.val.style.opacity=val>1e-5?ff:0;a.lp.style.opacity=pc>=72?1:0;a.lv.style.opacity=pc>=12?1:0}
function apvRun(){const a=apvS;if(!a||a.paused||!a.on||apvRaf)return;a.last=0;const step=now=>{apvRaf=0;if(apvS!==a||!a.fr.isConnected||a.paused||!a.on)return;if(a.last)a.t+=Math.min(.05,(now-a.last)/1000);a.last=now;if(a.t>APV_END)a.t=APV_RE+(a.t-APV_END);apvDraw();apvRaf=requestAnimationFrame(step)};apvRaf=requestAnimationFrame(step)}
function amPlay(){const a=apvS;if(!a||reduceMotion||a.on)return;a.on=true;a.t=0;apvRun()}
function amReset(){const a=apvS;if(!a||reduceMotion||a.paused)return;a.on=false;cancelAnimationFrame(apvRaf);apvRaf=0;a.t=0;apvDraw()}
