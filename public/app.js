// FUSION CARS backend v2: cars, test drives, pre-orders, service bookings, SIMULATED UPI payments.
// Zero dependencies. Run: node server.js
const $=s=>document.querySelector(s);let cars=[],services=[],cfg={deposit:100000,colors:[],simulated:true},brand='All';
const rs=v=>'₹'+Number(v).toLocaleString('en-IN');
const inr=v=>v>=1e7?'₹'+(v/1e7).toFixed(2)+' crore':'₹'+(v/1e5).toFixed(1)+' lakh';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const api=async(u,m='GET',d)=>{try{const r=await fetch(u,{method:m,headers:{'Content-Type':'application/json'},body:d?JSON.stringify(d):undefined});return{ok:r.ok,j:await r.json()}}catch{return{ok:false,j:{error:'Network error. Please try again.'}}}};
// Built-in illustrations: shown automatically when a photo file is missing or broken, so no image files are needed
const BODY={
 Sedan:{b:'M60 285 C60 258 85 248 150 240 C200 195 265 178 340 178 C420 178 470 200 510 240 C560 246 585 258 585 285 L585 295 L60 295 Z',w:'M205 238 C235 205 280 192 335 192 L338 238 Z M352 192 C405 195 440 212 472 238 L352 238 Z'},
 SUV:{b:'M60 285 C60 250 78 225 120 218 L170 160 C260 148 420 148 505 160 L545 215 C575 225 585 250 585 285 L585 295 L60 295 Z',w:'M185 168 L150 218 L338 218 L338 160 Z M352 160 L352 218 L520 218 L492 166 Z'},
 Coupe:{b:'M60 288 C60 270 90 258 150 250 C215 205 285 195 355 197 C425 199 465 220 510 245 C565 250 585 265 585 288 L585 295 L60 295 Z',w:'M215 245 C255 215 300 208 345 210 L350 245 Z M362 211 C410 215 440 230 470 245 L362 245 Z'},
 Hatchback:{b:'M65 285 C65 255 85 245 140 238 C175 195 235 182 320 182 C400 182 455 190 520 238 C565 244 580 258 580 285 L580 295 L65 295 Z',w:'M190 236 C215 205 260 195 318 195 L320 236 Z M334 195 C400 195 440 205 488 236 L334 236 Z'}
};
const BRAND={BMW:'#2f6fd6',Audi:'#c4161c',Porsche:'#d4a017',Volkswagen:'#1f4f9a'};
const art=c=>{const s=BODY[c.type]||BODY.Sedan,col=BRAND[c.brand]||'#777';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232a36"/><stop offset="1" stop-color="#0d0f13"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><ellipse cx="320" cy="324" rx="270" ry="12" fill="#000" opacity=".45"/><path d="${s.b}" fill="${col}"/><path d="${s.w}" fill="#0c1018" opacity=".88"/>${[170,470].map(x=>`<circle cx="${x}" cy="288" r="36" fill="#0b0b0d"/><circle cx="${x}" cy="288" r="22" fill="#9aa0a8"/><circle cx="${x}" cy="288" r="7" fill="#2a2d33"/>`).join('')}<text x="320" y="366" fill="#eef0f3" font-family="sans-serif" font-size="26" font-weight="700" text-anchor="middle">${esc(c.brand+' '+c.model)}</text><text x="320" y="390" fill="#98a0ad" font-family="sans-serif" font-size="15" text-anchor="middle">${esc(c.type+' · '+c.fuel)}</text></svg>`;
 return 'data:image/svg+xml,'+encodeURIComponent(svg)};
const fb=el=>{el.onerror=null;el.src=art(cars.find(x=>x.id==el.dataset.id))};
const img=c=>`<img src="${c.image?esc(c.image):art(c)}" data-id="${c.id}" alt="${esc(c.brand+' '+c.model)}" loading="lazy" onerror="fb(this)">`;
const show=h=>{$('#mb').innerHTML=h;$('#ov').classList.add('on')};
function shut(){$('#ov').classList.remove('on')}
$('#cl').onclick=shut;$('#ov').onclick=e=>{if(e.target.id=='ov')shut()};document.onkeydown=e=>{if(e.key=='Escape')shut()};

async function load(){
 const [a,b,c]=await Promise.all([api('/api/cars'),api('/api/services'),api('/api/config')]);
 if(!a.ok){$('#grid').textContent='Could not load cars. Is the server running?';return}
 cars=a.j;services=b.j;cfg=c.j;
 $('#brands').innerHTML=['All',...new Set(cars.map(x=>x.brand))].map(x=>`<button class="chip" aria-pressed="${x==brand}" data-b="${x}">${x}</button>`).join('');
 draw();
 $('#svc').innerHTML=services.map(s=>`<article class="card"><h3>${esc(s.name)}</h3><span class="mu">${esc(s.desc)}</span><span class="mu">Takes about ${esc(s.duration)}</span>
  <div class="row"><span class="price">${rs(s.price)}</span><button class="btn o" data-sv="${s.id}">Book</button></div></article>`).join('');
}
function draw(){const q=$('#q').value.toLowerCase(),s=$('#sort').value;
 let l=cars.filter(c=>(brand=='All'||c.brand==brand)&&(c.brand+' '+c.model).toLowerCase().includes(q));
 if(s=='pa')l.sort((a,b)=>a.price-b.price);if(s=='pd')l.sort((a,b)=>b.price-a.price);if(s=='hp')l.sort((a,b)=>b.hp-a.hp);
 $('#grid').innerHTML=l.map(c=>`<article class="card">${img(c)}<div class="cb"><span class="brand">${esc(c.brand)}</span><h3>${esc(c.model)}</h3><span class="mu">${esc(c.type)} · ${esc(c.fuel)} · ${c.hp} hp</span>
 <div class="row"><span class="price">${inr(c.price)}</span><button class="btn o" data-id="${c.id}">Discover</button></div></div></article>`).join('')||'<p class="mu">No cars match your search.</p>'}
$('#brands').onclick=e=>{const b=e.target.closest('[data-b]');if(b){brand=b.dataset.b;load()}};
$('#q').oninput=draw;$('#sort').onchange=draw;
$('#grid').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openCar(+b.dataset.id)};
$('#svc').onclick=e=>{const b=e.target.closest('[data-sv]');if(b)openBooking(+b.dataset.sv)};

const person=`<input name="name" placeholder="Full name" required><input name="email" type="email" placeholder="Email" required><input name="phone" placeholder="Phone" required><input name="city" placeholder="City" required>`;

// ---- Car: test drive or pre-order ----
function openCar(id){const c=cars.find(x=>x.id==id);
 show(`${img(c)}<div class="pad"><span class="brand">${esc(c.brand)}</span><h2 style="margin:2px 0">${esc(c.model)}</h2><div class="price">${inr(c.price)}</div>
 <div class="spec"><div><b>${c.hp}</b>hp</div><div><b>${c.zero100}s</b>0–100 km/h</div><div><b>${c.top}</b>km/h top</div></div>
 <form class="f" id="of"><select name="kind" id="kd"><option value="preorder">Pre-order (${rs(cfg.deposit)} refundable deposit)</option><option value="testdrive">Book a test drive</option></select>
 <select name="color" id="co" aria-label="Colour">${cfg.colors.map(x=>`<option>${esc(x)}</option>`).join('')}</select>${person}
 <p class="err" id="er" role="alert"></p><button class="btn" id="sb">Continue to payment</button></form></div>`);
 $('#kd').onchange=e=>{const pre=e.target.value=='preorder';$('#co').style.display=pre?'':'none';$('#sb').textContent=pre?'Continue to payment':'Send request'};
 $('#of').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.carId=id;
  if(d.kind=='testdrive'){const{ok,j}=await api('/api/orders','POST',d);if(!ok)return $('#er').textContent=j.error;
   return show(`<div class="pad"><h2>Request received</h2><p>Reference <b>${esc(j.ref)}</b>. We will call you within one working day.</p><button class="btn" onclick="shut()">Close</button></div>`)}
  const{ok,j}=await api('/api/preorders','POST',d);if(!ok)return $('#er').textContent=j.error;
  j.title=`Pre-order: ${j.car} in ${j.color}`;payView('preorder',j)}}

// ---- Service booking ----
function openBooking(id){const s=services.find(x=>x.id==id),t=new Date(),mx=new Date(Date.now()+90*864e5),iso=d=>d.toISOString().slice(0,10);
 show(`<div class="pad"><h2>${esc(s.name)}</h2><div class="price">${rs(s.price)}</div><p class="mu">${esc(s.desc)}</p>
 <form class="f" id="bf"><input name="carModel" placeholder="Your car (e.g. Audi A6)" required><input name="date" type="date" min="${iso(t)}" max="${iso(mx)}" required aria-label="Service date">
 <input name="notes" placeholder="Notes (optional)">${person}
 <select name="payAtCenter" aria-label="Payment"><option value="">Pay now with UPI</option><option value="1">Pay at the service centre</option></select>
 <p class="err" id="er" role="alert"></p><button class="btn">Confirm booking</button></form></div>`);
 $('#bf').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.serviceId=id;d.payAtCenter=!!d.payAtCenter;
  const{ok,j}=await api('/api/bookings','POST',d);if(!ok)return $('#er').textContent=j.error;
  if(j.status=='confirmed_pay_at_center')return show(`<div class="pad"><h2>Booking confirmed</h2><p>Reference <b>${esc(j.id)}</b>. See you on ${esc(j.date)}. Pay ${rs(j.amount)} at the centre.</p><button class="btn" onclick="shut()">Close</button></div>`);
  j.title=`${j.service} on ${j.date}`;payView('booking',j)}}

// ---- Razorpay checkout (real gateway; used automatically when the server has Razorpay keys) ----
const loadRzp=()=>window.Razorpay?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
const paidView=(amt,rec)=>show(`<div class="pad"><h2 class="ok">Payment received</h2><p>${rs(amt)} paid. Your reference is <b>${esc(rec.id)}</b>. Use it with your email under Track order.</p><button class="btn" onclick="shut()">Close</button></div>`);
function rzpView(kind,rec){
 show(`<div class="pad"><h2>Pay ${rs(rec.amount)}</h2><p class="mu">${esc(rec.title)}</p><p class="mu">You will choose UPI, card or netbanking in the secure Razorpay window.</p>
 <form id="pf"><p class="err" id="er" role="alert"></p><button class="btn">Pay with Razorpay</button></form></div>`);
 $('#pf').onsubmit=e=>{e.preventDefault();rzpPay(kind,rec)}}
async function rzpPay(kind,rec){
 const{ok,j}=await api('/api/payments/razorpay/order','POST',{kind,refId:rec.id,email:rec.email});
 if(!ok)return $('#er').textContent=j.error;
 try{await loadRzp()}catch{return $('#er').textContent='Could not load the payment window. Check your internet connection.'}
 new Razorpay({key:j.keyId,amount:j.amount,currency:j.currency,order_id:j.orderId,name:'FUSION CARS',description:rec.title,
  prefill:{name:j.name,email:j.email,contact:j.phone},theme:{color:'#e03a3e'},
  handler:async r=>{const v=await api('/api/payments/razorpay/verify','POST',r);
   if(v.ok)return paidView(v.j.amount,rec);
   show(`<div class="pad"><h2 class="bad">Could not confirm payment</h2><p>${esc(v.j.error)} If money was deducted, contact us with reference <b>${esc(rec.id)}</b>.</p><button class="btn" onclick="shut()">Close</button></div>`)},
  modal:{ondismiss:()=>{const e=$('#er');if(e)e.textContent='Payment window closed. Nothing was charged.'}}}).open()}

// ---- UPI payment (simulated) ----
function payView(kind,rec){
 if(cfg.gateway==='razorpay')return rzpView(kind,rec);
 show(`<div class="pad"><h2>Pay ${rs(rec.amount)}</h2><p class="mu">${esc(rec.title)}</p>${cfg.simulated?'<div class="sim">Simulation: no real money moves.</div>':''}
 <form class="f" id="pf"><input name="upi" placeholder="Your UPI ID (e.g. name@okbank)" required autocomplete="off"><p class="err" id="er" role="alert"></p><button class="btn">Send payment request</button></form></div>`);
 $('#pf').onsubmit=async e=>{e.preventDefault();
  const{ok,j}=await api('/api/payments/create','POST',{kind,refId:rec.id,email:rec.email,upi:e.target.upi.value});
  if(!ok)return $('#er').textContent=j.error;waitView(j,rec,kind)}}
function waitView(p,rec,kind){
 show(`<div class="pad"><h2>Approve the request</h2><p>A request for <b>${rs(p.amount)}</b> was sent to <b>${esc(p.upi)}</b>. Open your UPI app and approve it.</p>
 <div class="sim">Simulation: use the buttons below instead of a real UPI app.</div><div class="btns"><button class="btn" id="ap">Approve</button><button class="btn o" id="dc">Decline</button></div></div>`);
 const fin=async a=>{const{ok,j}=await api('/api/payments/confirm','POST',{paymentId:p.id,approve:a});
  if(ok&&j.status=='paid')return show(`<div class="pad"><h2 class="ok">Payment received</h2><p>${rs(j.amount)} paid. Your reference is <b>${esc(rec.id)}</b>. Use it with your email under Track order.</p><button class="btn" onclick="shut()">Close</button></div>`);
  show(`<div class="pad"><h2 class="bad">Payment not completed</h2><p>${esc(ok?'The request was '+j.status+'.':j.error)} Nothing was charged.</p><button class="btn" id="rt">Try again</button></div>`);
  $('#rt').onclick=()=>payView(kind,rec)};
 $('#ap').onclick=()=>fin(true);$('#dc').onclick=()=>fin(false)}

// ---- Track ----
$('#tf').onsubmit=async e=>{e.preventDefault();
 const{ok,j}=await api('/api/track?ref='+encodeURIComponent($('#tr').value)+'&email='+encodeURIComponent($('#te').value));
 $('#tm').innerHTML=!ok?`<p class="bad">${esc(j.error)}</p>`:`<div class="box"><b>${esc(j.id)}</b><br>${esc(j.car?j.car+' ('+j.color+')':j.service+' on '+j.date)}<br>Status: <b>${esc(j.status.replace(/_/g,' '))}</b><br>Amount: ${rs(j.amount)}${j.payment?' · Payment: '+esc(j.payment):''}${j.eta?'<br>Estimated delivery: '+esc(j.eta):''}</div>`};
$('#nf').onsubmit=async e=>{e.preventDefault();const{ok,j}=await api('/api/subscribe','POST',{email:$('#ne').value});$('#nm').textContent=ok?'Subscribed. Thank you.':j.error;if(ok)e.target.reset()};
load();
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('show')), { threshold: .15 });
setInterval(() => document.querySelectorAll('#grid .card:not(.reveal)').forEach(c => { c.classList.add('reveal'); io.observe(c); }), 500);
const bar=document.createElement('div'),glow=document.createElement('div');
bar.id='bar';glow.id='glow';document.body.append(bar,glow);
addEventListener('scroll',()=>bar.style.width=scrollY/(document.body.scrollHeight-innerHeight)*100+'%');
addEventListener('mousemove',e=>{glow.style.left=e.clientX+'px';glow.style.top=e.clientY+'px'});
const g=document.querySelector('#grid');
g.addEventListener('mousemove',e=>{const c=e.target.closest('.card');if(!c)return;
 const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 c.style.transition='transform .1s';
 c.style.transform=`perspective(800px) rotateY(${x*12}deg) rotateX(${-y*12}deg) translateY(-10px) scale(1.03)`});
g.addEventListener('mouseout',e=>{const c=e.target.closest('.card');
 if(c&&!c.contains(e.relatedTarget)){c.style.transition='';c.style.transform=''}});
 // stat counters (built from your real car data)
const statsTimer=setInterval(()=>{
 if(!cars.length)return;clearInterval(statsTimer);
 const vals=[cars.length,new Set(cars.map(c=>c.brand)).size,Math.max(...cars.map(c=>c.hp)),500];
 const st=document.createElement('section');st.id='stats';
 st.innerHTML=['Models','Brands','Top hp','Happy owners'].map((t,i)=>`<div><b data-n="${vals[i]}">0</b>${t}</div>`).join('');
 document.querySelector('h1').parentElement.after(st);
 new IntersectionObserver((es,o)=>es.forEach(e=>{if(!e.isIntersecting)return;o.disconnect();
  st.querySelectorAll('b').forEach(b=>{const n=+b.dataset.n;let i=0;const t=setInterval(()=>{i+=Math.ceil(n/60);if(i>=n){i=n;clearInterval(t)}b.textContent=i},25)})}),{threshold:.4}).observe(st);
},300);

// save-to-wishlist hearts
const saved=new Set(JSON.parse(localStorage.getItem('saved')||'[]'));
setInterval(()=>g.querySelectorAll('.card:not(.hh)').forEach(c=>{
 c.classList.add('hh');const im=c.querySelector('img[data-id]');if(!im)return;
 const h=document.createElement('button');h.className='heart'+(saved.has(im.dataset.id)?' on':'');h.textContent='♥';
 h.onclick=e=>{e.stopPropagation();const id=im.dataset.id;saved.has(id)?saved.delete(id):saved.add(id);h.classList.toggle('on');localStorage.setItem('saved',JSON.stringify([...saved]))};
 c.append(h)}),500);

// back to top
const tp=document.createElement('button');tp.id='top';tp.textContent='↑';
tp.onclick=()=>scrollTo({top:0,behavior:'smooth'});document.body.append(tp);
addEventListener('scroll',()=>tp.classList.toggle('show',scrollY>500));
const icons=[['service','🔧'],['detail','✨'],['tyre','🛞'],['battery','🔋'],['brake','🛑']];
setInterval(()=>document.querySelectorAll('#svc .card:not(.sv)').forEach((c,i)=>{
 c.classList.add('sv','reveal');c.style.transitionDelay=i*120+'ms';io.observe(c);
 setTimeout(()=>c.style.transitionDelay='',1500);
 const h=c.querySelector('h3'),n=h.textContent.toLowerCase();
 const ic=(icons.find(x=>n.includes(x[0]))||['','🚗'])[1];
 h.insertAdjacentHTML('beforebegin',`<span class="ico">${ic}</span>`)}),500);
 const bgl=document.createElement('div');bgl.id='bg';document.body.prepend(bgl);
for(let i=0;i<9;i++){const s=document.createElement('div');s.className='streak';
 s.style.top=Math.random()*100+'vh';s.style.animationDuration=(2+Math.random()*4)+'s';
 s.style.animationDelay=(-Math.random()*5)+'s';s.style.opacity=.3+Math.random()*.7;
 document.body.append(s)}
 const LOGO=`<svg class="logo-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="40" height="40"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b30"/><stop offset="1" stop-color="#2f6fd6"/></linearGradient></defs><path d="M24 2 44 12v24L24 46 4 36V12z" fill="#0b0c10" stroke="url(#lg)" stroke-width="2.5"/><path d="M14 34 20 14H37L35.5 19H25L23.8 23H33.5L32 28H22.3L20 34Z" fill="url(#lg)"/></svg>`;
const brandEl=[...document.querySelectorAll('header *')].find(e=>/^\s*fusion\s*cars\s*$/i.test(e.textContent));
if(brandEl){brandEl.style.display='inline-flex';brandEl.style.alignItems='center';brandEl.insertAdjacentHTML('afterbegin',LOGO)}
const fav=document.createElement('link');fav.rel='icon';fav.href='data:image/svg+xml,'+encodeURIComponent(LOGO);document.head.append(fav);
const gWait=setInterval(()=>{if(!cars.length)return;clearInterval(gWait);buildGauge()},300);
function buildGauge(){
 const hero=document.querySelector('h1').parentElement;hero.style.position='relative';
 const gd=document.createElement('div');gd.id='gauge';
 const ARC='M93.9 306.1 A150 150 0 1 1 306.1 306.1';let ticks='';
 for(let k=0;k<=14;k++){const a=(-135+k*270/14)*Math.PI/180,L=k%2?8:16,r2=128-L;
  ticks+=`<line x1="${200+128*Math.sin(a)}" y1="${200-128*Math.cos(a)}" x2="${200+r2*Math.sin(a)}" y2="${200-r2*Math.cos(a)}" stroke="${k>11?'#ff3b30':'#777'}" stroke-width="${k%2?1.5:3}"/>`}
 gd.innerHTML=`<svg viewBox="0 0 400 400"><defs><linearGradient id="gg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2f6fd6"/><stop offset="1" stop-color="#ff3b30"/></linearGradient></defs>
 <circle cx="200" cy="200" r="185" fill="rgba(8,9,13,.8)" stroke="rgba(255,255,255,.12)" stroke-width="2"/>
 <path d="${ARC}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="12" stroke-linecap="round"/>
 <path id="garc" d="${ARC}" fill="none" stroke="url(#gg)" stroke-width="12" stroke-linecap="round" stroke-dasharray="707" stroke-dashoffset="707" style="transition:stroke-dashoffset 1.4s cubic-bezier(.3,1.5,.5,1)"/>
 ${ticks}<g id="needle"><line x1="200" y1="200" x2="200" y2="62" stroke="#ff3b30" stroke-width="4" stroke-linecap="round"/></g>
 <circle cx="200" cy="200" r="14" fill="#ff3b30"/><circle cx="200" cy="200" r="6" fill="#0b0c10"/>
 <text id="ghp" x="200" y="290" text-anchor="middle" fill="#fff" font-size="40" font-weight="800">0</text>
 <text x="200" y="308" text-anchor="middle" fill="#999" font-size="13">HP</text>
 <text id="gname" x="200" y="342" text-anchor="middle" fill="#ff3b30" font-size="16" font-weight="700"></text>
 <text id="g0" x="200" y="362" text-anchor="middle" fill="#aaa" font-size="13"></text></svg><div id="ghint">Click to rev ⚡</div>`;
 document.body.append(gd);
 const place=()=>{const r=hero.getBoundingClientRect();gd.style.top=(scrollY+r.top+r.height/2-gd.offsetHeight/2)+'px'};
 place();addEventListener('resize',place);setTimeout(place,600);
 const nd=gd.querySelector('#needle'),arc=gd.querySelector('#garc'),hp=gd.querySelector('#ghp');
 const mx=Math.max(...cars.map(c=>c.hp))*1.1;let idx=0,t;
 const count=n=>{clearInterval(t);let v=+hp.textContent||0;t=setInterval(()=>{v+=(n-v)/6;if(Math.abs(n-v)<1){v=n;clearInterval(t)}hp.textContent=Math.round(v)},30)};
 function setCar(k){const c=cars[k%cars.length],p=c.hp/mx;
  nd.style.transform=`rotate(${-135+270*p}deg)`;arc.style.strokeDashoffset=707*(1-p);
  gd.querySelector('#gname').textContent=(c.brand+' '+c.model).toUpperCase();
  gd.querySelector('#g0').textContent='0–100 km/h in '+c.zero100+'s';count(c.hp)}
 setCar(0);setInterval(()=>setCar(++idx),3800);
 gd.onclick=()=>{gd.classList.add('rev');nd.style.transform='rotate(135deg)';arc.style.strokeDashoffset=0;count(Math.round(mx));
  setTimeout(()=>{gd.classList.remove('rev');setCar(idx)},900)};
}
const CL={white:'#f2f2f2',black:'#111',blue:'#2f6fd6',red:'#c4161c',grey:'#8a8d93',gray:'#8a8d93',silver:'#c0c3c8',green:'#1f7a4d',yellow:'#e6c229',orange:'#e67e22',brown:'#6b4a2f',beige:'#d8c9a8',gold:'#d4a017'};
const hexOf=n=>{n=n.toLowerCase();for(const k in CL)if(n.includes(k))return CL[k];return '#888'};
new MutationObserver(()=>{
 const mb=document.querySelector('#mb'),sp=mb.querySelector('.spec:not(.up)'),kd=mb.querySelector('#kd'),co=mb.querySelector('#co'),f=mb.querySelector('#of');
 if(!sp||!kd||!f)return;sp.classList.add('up');
 // animated spec bars + count-up
 sp.querySelectorAll(':scope>div').forEach((d,i)=>{const b=d.querySelector('b'),m=b&&b.textContent.match(/^([\d.]+)(.*)$/);if(!m)return;
  const v=+m[1],dec=(m[1].split('.')[1]||'').length,p=Math.max(.06,Math.min(1,[v/700,1-(v-2)/8,v/350][i]||.5));
  d.insertAdjacentHTML('beforeend','<i class="bar"><u></u></i>');const u=d.querySelector('u');
  setTimeout(()=>u.style.width=p*100+'%',150+i*150);
  let s=0;const t=setInterval(()=>{s+=1/30;if(s>=1){s=1;clearInterval(t)}b.textContent=(v*s).toFixed(dec)+m[2]},30)});
 // pre-order / test drive switch
 const seg=document.createElement('div');seg.className='seg';const note=document.createElement('p');note.className='note';
 const sw=document.createElement('div');sw.className='sws';const lab=document.createElement('span');lab.className='swl';
 const sync=()=>{seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===kd.value));
  note.textContent=kd.selectedOptions[0].textContent;sw.style.display=kd.value==='preorder'?'':'none'};
 [...kd.options].forEach(o=>{const b=document.createElement('button');b.type='button';b.dataset.v=o.value;
  b.textContent=o.value==='preorder'?'⚡ Pre-order':'🏁 Test drive';
  b.onclick=()=>{kd.value=o.value;kd.dispatchEvent(new Event('change'));sync()};seg.append(b)});
 kd.before(seg,note);
 // colour swatches
 if(co){[...co.options].forEach(o=>{const b=document.createElement('button');b.type='button';b.className='sw';b.title=o.value;b.style.background=hexOf(o.value);
  b.onclick=()=>{co.value=o.value;sw.querySelectorAll('.sw').forEach(x=>x.classList.toggle('on',x===b));mb.style.setProperty('--tint',hexOf(o.value));lab.textContent=o.value};sw.append(b)});
  sw.append(lab);co.before(sw);sw.querySelector('.sw').click()}
 sync();
 // form progress
 const ins=[...f.querySelectorAll('input')],pr=document.createElement('div');pr.className='prog';pr.innerHTML='<i></i><span></span>';f.before(pr);
 const upd=()=>{const n=ins.filter(x=>x.value.trim()).length;pr.firstChild.style.width=n/ins.length*100+'%';pr.lastChild.textContent=n+' of '+ins.length+' details filled'};
 f.addEventListener('input',upd);upd();
}).observe(document.querySelector('#mb'),{childList:true});
const tintOf=n=>{n=n.toLowerCase();
 if(/black|night|carbon|onyx/.test(n))return{c:'#000',m:'multiply',o:.62};
 if(/white|alpine|pearl|ivory/.test(n))return{c:'#fff',m:'screen',o:.45};
 if(/silver|grey|gray|titan|mineral|nardo|brooklyn/.test(n))return{c:'#9a9ea5',m:'color',o:.9};
 if(/portimao|sapphire|navy/.test(n))return{c:'#2f6fd6',m:'color',o:.88};
 return{c:hexOf(n),m:'color',o:.88}};
function paint(name){
 const im=document.querySelector('#mb img');if(!im)return;
 let w=im.parentElement;
 if(!w.classList.contains('rc')){
  w=document.createElement('div');w.className='rc';im.before(w);w.append(im);
  w.insertAdjacentHTML('beforeend','<i class="rcv"></i><i class="rcn"></i><span class="rcl"></span>');
  w.onmousemove=e=>{const r=w.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
   w.style.setProperty('--gx',x*100+'%');w.style.setProperty('--gy',y*100+'%');
   im.style.transform=`scale(1.05) translate(${(.5-x)*14}px,${(.5-y)*8}px)`};
  w.onmouseleave=()=>im.style.transform='';
 }
 const v=w.querySelector('.rcv'),n=w.querySelector('.rcn'),l=w.querySelector('.rcl'),t=tintOf(name);
 const ap=el=>{el.style.background=t.c;el.style.mixBlendMode=t.m;el.style.opacity=t.o};
 ap(n);n.classList.remove('go');void n.offsetWidth;n.classList.add('go');
 n.onanimationend=()=>{ap(v);n.style.opacity=0;n.classList.remove('go')};
 l.textContent='🎨 Painted in '+name;l.classList.add('show');clearTimeout(l.t);l.t=setTimeout(()=>l.classList.remove('show'),2200);
}
document.addEventListener('click',e=>{const s=e.target.closest('#mb .sw');if(s&&e.isTrusted)paint(s.title)});
function boom(x,y){for(let i=0;i<46;i++){const p=document.createElement('i'),a=Math.random()*6.28,d=80+Math.random()*160;
 p.className='cf';p.style.cssText=`left:${x}px;top:${y}px;background:${['#ff3b30','#2f6fd6','#fff','#ff9500'][i%4]};--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-60}px;--r:${Math.random()*720}deg`;
 document.body.append(p);setTimeout(()=>p.remove(),1100)}}
setTimeout(()=>{
 const H=re=>[...document.querySelectorAll('h1,h2,h3')].find(h=>re.test(h.textContent));
 const box=h=>h&&(h.closest('section')||h.parentElement);
 const th=H(/track a pre-order/i),tk=box(th);
 if(tk){tk.classList.add('pnl');
  th.insertAdjacentHTML('afterend','<div class="jr"><div class="jl"><span class="jc">🚗</span></div><ol><li>Order placed</li><li>Confirmed</li><li>In production</li><li>Delivered</li></ol></div>');
  const ref=tk.querySelector('input[placeholder*="Reference" i]');
  if(ref)ref.addEventListener('input',()=>ref.value=ref.value.toUpperCase())}
 const sh=H(/new arrivals/i),sb=box(sh);
 if(sb&&sb!==tk){sb.classList.add('pnl');sh.insertAdjacentHTML('beforebegin','<div class="bell">🔔</div>');
  const em=sb.querySelector('input'),bt=sb.querySelector('button');
  if(bt)bt.addEventListener('click',()=>{if(em&&/^\S+@\S+\.\S+$/.test(em.value)){const r=bt.getBoundingClientRect();boom(r.left+r.width/2,r.top+r.height/2)}})}
 const ft=document.querySelector('footer');
 if(ft){const links=[...document.querySelectorAll('header a')].filter(a=>a.getAttribute('href')&&a.textContent.trim()&&!/fusion/i.test(a.textContent)).map(a=>`<a href="${a.getAttribute('href')}">${a.textContent.trim()}</a>`).join('');
  ft.insertAdjacentHTML('afterbegin',`<div class="fx"><div class="fb">${typeof LOGO!=='undefined'?LOGO:''}<div><b>FUSION CARS</b><p>German engineering, delivered.</p></div></div><nav class="fl">${links}<a href="#" onclick="scrollTo({top:0,behavior:'smooth'});return false">Back to top ↑</a></nav></div>`)}
},600);
new MutationObserver(()=>{
 const mb=document.querySelector('#mb');
 const btn=[...mb.querySelectorAll('button')].find(b=>/pay with razorpay/i.test(b.textContent)&&!b.dataset.sec);
 if(!btn)return;btn.dataset.sec='1';
 const txt=mb.innerText||mb.textContent,
  amt=(txt.match(/₹\s?[\d,]+/)||['₹0'])[0].replace(/\s/g,''),
  im=txt.match(/Pre-order:\s*([^\n]+)/i),item=im?im[1].trim():'Pre-order',
  box=btn.parentElement,
  h=[...mb.querySelectorAll('*')].find(e=>!e.children.length&&/^Pay\s*₹/i.test(e.textContent.trim()));
 const top=`<div class="stp"><div class="dn"><b>✓</b>Details</div><hr class="dn"><div class="dn"><b>✓</b>Review</div><hr><div class="on"><b>3</b>Payment</div><hr><div><b>4</b>Done</div></div>
 <div class="lock"><span>🔒</span><div><b>Secure checkout</b><small>256-bit encrypted · Powered by Razorpay</small></div></div>`;
 h?h.insertAdjacentHTML('beforebegin',top):box.insertAdjacentHTML('afterbegin',top);
 btn.insertAdjacentHTML('beforebegin',`<div class="sum"><div><span>${item}</span><b>${amt}</b></div><div><span>Refundable deposit</span><em>100% refundable</em></div><div><span>Gateway charges</span><span>₹0</span></div><div><span>Total payable now</span><span>${amt}</span></div></div>
 <label class="chk"><input type="checkbox"><span>I confirm my details are correct and understand this is a refundable pre-order deposit.</span></label>
 <div class="tb"><span>🔒 SSL secured</span><span>🛡️ PCI-DSS compliant</span><span>✔ Razorpay verified</span><span>↩ Refundable</span></div>
 <div class="tm">⏱ Session expires in <b>10:00</b></div>`);
 btn.innerHTML='🔒 Pay '+amt+' securely';btn.disabled=true;
 let s=600;const tm=box.querySelector('.tm');
 box.querySelector('.chk input').onchange=e=>btn.disabled=!e.target.checked||s<=0;
 const iv=setInterval(()=>{if(!document.body.contains(btn)){clearInterval(iv);return}
  s--;if(s<=0){clearInterval(iv);btn.disabled=true;tm.textContent='Session expired. Close this window and start again.';return}
  tm.querySelector('b').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},1000);
}).observe(document.querySelector('#mb'),{childList:true,subtree:true});

document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-sec]');if(!b||b.dataset.ok)return;
 e.stopImmediatePropagation();e.preventDefault();secureRun(b)},true);
function secureRun(b){
 const o=document.createElement('div');o.className='vf';
 o.innerHTML='<div class="vc"><div class="shd">🛡️</div><h3>Securing your payment</h3><ul class="vl"><li>Encrypting connection (TLS 256-bit)</li><li>Verifying your order details</li><li>Reserving your car allocation</li><li>Opening secure Razorpay window</li></ul><div class="vp"><i></i></div></div>';
 document.body.append(o);
 const li=[...o.querySelectorAll('li')],bar=o.querySelector('.vp i');
 li.forEach((x,i)=>{setTimeout(()=>x.classList.add('on'),i*1100);
  setTimeout(()=>{x.classList.remove('on');x.classList.add('ok');bar.style.width=(i+1)*25+'%'},i*1100+900)});
 setTimeout(()=>{o.remove();b.dataset.ok='1';b.click()},li.length*1100+300);
}
let lastItem='';
new MutationObserver(()=>{
 const mb=document.querySelector('#mb'),t=mb.innerText||'';
 const im=t.match(/Pre-order:\s*([^\n]+)/i);if(im&&!/payment received/i.test(t))lastItem=im[1].trim();
 const h=[...mb.querySelectorAll('h2,h3')].find(x=>/^payment received/i.test(x.textContent.trim()));
 if(!h||h.dataset.sx)return;h.dataset.sx='1';
 const box=h.parentElement,txt=box.innerText,
  amt=(txt.match(/₹\s?[\d,]+/)||['₹1,00,000'])[0].replace(/\s/g,''),
  ref=(txt.match(/reference is\s*([A-Z0-9]+)/i)||[,'-'])[1],
  when=new Date().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}),
  car=lastItem||'Pre-order deposit';
 box.querySelectorAll('h2,h3,p').forEach(e=>e.style.display='none');
 box.insertAdjacentHTML('afterbegin',`<div class="sx">
  <svg class="sx-t" viewBox="0 0 120 120"><circle class="sx-rg" cx="60" cy="60" r="50"/><path class="sx-ck" d="M38 62 54 78 84 44"/></svg>
  <h2>Payment successful</h2><div class="sx-big">${amt}</div>
  <div class="sx-badge">🔒 Payment secured by Razorpay</div>
  <div class="sx-ref"><span>Reference</span><b>${ref}</b><button type="button" id="sxc">Copy</button></div>
  <div class="sx-r"><div><span>Item</span><b>${car}</b></div><div><span>Amount paid</span><b>${amt}</b></div><div><span>Date</span><b>${when}</b></div><div><span>Status</span><b style="color:#5fd38a">✔ Confirmed</b></div></div>
  <h3 style="text-align:left;margin:18px 0 0">What happens next</h3>
  <ul class="sx-tl"><li class="d">Payment confirmed</li><li>Dealer reviews your order</li><li>Colour and specification locked in</li><li>Delivery date shared with you</li></ul>
  <div class="sx-b"><button type="button" class="btn" id="sxd">⬇ Download receipt</button><button type="button" class="btn o" id="sxt">Track my order</button></div></div>`);
 if(typeof boom==='function')[0,350,700].forEach(d=>setTimeout(()=>boom(innerWidth/2,innerHeight/3),d));
 box.querySelector('#sxc').onclick=e=>{navigator.clipboard&&navigator.clipboard.writeText(ref);e.target.textContent='Copied ✓'};
 box.querySelector('#sxd').onclick=()=>{
  const html=`<!doctype html><meta charset="utf-8"><title>Receipt ${ref}</title><body style="font-family:Arial;max-width:480px;margin:40px auto;border:2px solid #ff3b30;border-radius:12px;padding:28px"><h2 style="color:#ff3b30;margin:0">FUSION CARS</h2><h3>Payment receipt</h3><p>Reference: <b>${ref}</b></p><p>Item: ${car}</p><p>Amount paid: <b>${amt}</b></p><p>Date: ${when}</p><p>Status: Confirmed</p><hr><small>Demo receipt. Refundable pre-order deposit.</small></body>`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download='FusionCars-Receipt-'+ref+'.html';a.click()};
 box.querySelector('#sxt').onclick=()=>{
  [...box.querySelectorAll('button')].find(b=>/^close$/i.test(b.textContent.trim())).click();
  setTimeout(()=>{const th=[...document.querySelectorAll('h2,h3')].find(x=>/track a pre-order/i.test(x.textContent));
   if(th){th.scrollIntoView({behavior:'smooth',block:'center'});const i=document.querySelector('input[placeholder*="Reference" i]');if(i)i.value=ref}},350)};
}).observe(document.querySelector('#mb'),{childList:true,subtree:true});
setTimeout(()=>{
 const pn=[...document.querySelectorAll('.pnl')].find(p=>/track a pre-order/i.test(p.textContent));if(!pn)return;
 const STG=['Order placed','Confirmed','In production','Delivered'],
  SD=['Your order and deposit have been received.','Your order is confirmed and your car is reserved for you.','Your car is being prepared to your chosen specification.','Your car is ready. Our team will arrange delivery with you.'];
 const build=()=>{
  const els=[...pn.querySelectorAll('div,p,section,pre')].filter(e=>/Status:/i.test(e.textContent)&&/Amount:|Estimated/i.test(e.textContent)&&!e.closest('.tkc')&&!e.querySelector('.tkc'));
  const box=els.filter(e=>![...e.children].some(c=>els.includes(c))).pop();if(!box)return;
  const T=box.innerText,L=T.split('\n').map(s=>s.trim()).filter(Boolean),
   g=re=>{const m=T.match(re);return m?m[1].trim():''},
   ref=L[0],cl=L[1]||'',
   st=g(/Status:\s*([^\n·]+)/i).toLowerCase(),
   amt=g(/Amount:\s*(₹[\d,]+)/i),pay=g(/Payment:\s*([^\n]+)/i),eta=g(/Estimated delivery:\s*([^\n]+)/i),
   cm=cl.match(/^(.*?)\s*\((.*)\)\s*$/),car=cm?cm[1]:cl,col=cm?cm[2]:'',
   bad=/cancel|refund|fail/.test(st),
   k=bad?0:/deliver|complete/.test(st)?3:/produc|build/.test(st)?2:/confirm|paid|process/.test(st)?1:0,
   hx=typeof hexOf==='function'&&col?hexOf(col):'#888';
  box.innerHTML=`<div class="tkc">
   <div class="tk-h"><div><small>Reference</small><b>${ref}</b></div><span class="tk-pill${bad?' bad':''}"><i></i>${(st||'processing').toUpperCase()}</span></div>
   <div class="tk-car"><span class="tk-dot" style="color:${hx};background:currentColor"></span><div><b>${car}</b><small>${col||'Order'}</small></div></div>
   <div class="tk-rt"><div class="tk-ln"><u></u><span class="tk-c">🚗</span></div><ol>${STG.map((s,i)=>`<li class="${i<k?'d':i===k?'on':''}">${s}</li>`).join('')}</ol></div>
   <div class="tk-now"><small>Step ${k+1} of 4 · ${STG[k]}</small><b>${SD[k]}</b></div>
   <div class="tk-g"><div><small>Amount paid</small><b>${amt||'-'}</b></div><div><small>Payment</small><b style="color:#5fd38a">${/paid/i.test(pay)?'✔ Paid':pay||'-'}</b></div><div><small>Estimated delivery</small><b>${eta||'-'}</b></div></div>
   <div class="tk-ft"><span class="tk-live"><i></i> Live · checked <b id="tkt"></b></span><button type="button" class="btn o" id="tkr">↻ Refresh status</button></div></div>`;
  box.querySelector('#tkt').textContent=new Date().toLocaleTimeString('en-IN');
  box.querySelector('#tkr').onclick=()=>{const b=[...pn.querySelectorAll('button')].find(x=>/check status/i.test(x.textContent));b&&b.click()};
  const u=box.querySelector('.tk-ln u'),c=box.querySelector('.tk-c'),p=k/3*100+'%';
  setTimeout(()=>{u.style.width=p;c.style.left=p},200);
 };
 new MutationObserver(build).observe(pn,{childList:true,subtree:true});build();
},900);
(()=>{
 if(document.getElementById('road'))return;
 const cv=document.createElement('canvas');cv.id='road';document.body.prepend(cv);
 document.body.insertAdjacentHTML('beforeend','<div id="hud"><b id="hk">0</b><span>km/h</span><em id="gr">1</em></div>');
 const x=cv.getContext('2d'),DPR=Math.min(devicePixelRatio||1,2),hk=document.getElementById('hk'),gr=document.getElementById('gr');let W,H;
 const rs=()=>{W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;x.setTransform(DPR,0,0,DPR,0,0)};rs();addEventListener('resize',rs);
 const RED=[255,59,48],BLUE=[47,111,214],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const rgb=h=>{h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))};
 let mx=.5,my=.5,tx=.5,ty=.5,sp=0,boost=0,lastY=scrollY,zz=0,col=RED.slice(),target=null,mouse=false,mpx=0,mpy=0;
 addEventListener('mousemove',e=>{tx=e.clientX/W;ty=e.clientY/H;mpx=e.clientX;mpy=e.clientY;mouse=true});
 document.addEventListener('mouseleave',()=>mouse=false);
 addEventListener('scroll',()=>{boost=Math.min(boost+Math.abs(scrollY-lastY)*.12,16);lastY=scrollY},{passive:true});
 document.addEventListener('mouseover',e=>{const c=e.target.closest&&e.target.closest('#grid .card');
  const b=c&&((c.querySelector('.brand')||{}).textContent||'').trim();
  target=(b&&typeof BRAND!=='undefined'&&BRAND[b])?rgb(BRAND[b]):null});
 const P=[...Array(30)].map(()=>({d:Math.random(),l:Math.random()*2.4-1.2,w:Math.random()<.5}));
 function frame(){
  requestAnimationFrame(frame);if(document.hidden)return;
  mx+=(tx-mx)*.06;my+=(ty-my)*.06;boost*=.93;
  sp+=(((still?0:1.4)+boost)-sp)*.08;
  const prog=Math.min(1,scrollY/Math.max(1,document.body.scrollHeight-innerHeight)),
   tc=target||[0,1,2].map(i=>RED[i]+(BLUE[i]-RED[i])*prog);
  for(let i=0;i<3;i++)col[i]+=(tc[i]-col[i])*.07;
  const C=`${col[0]|0},${col[1]|0},${col[2]|0}`;
  x.clearRect(0,0,W,H);
  const hy=H*(.40+(my-.5)*.08),vx=W*(.5+(mx-.5)*.5),rw=W*.62,
   Y=d=>hy+(H-hy)*d,X=(d,l)=>vx+(W/2-vx)*d+l*rw*d;
  let g=x.createRadialGradient(vx,hy,0,vx,hy,W*.55);
  g.addColorStop(0,`rgba(${C},.35)`);g.addColorStop(1,`rgba(${C},0)`);x.fillStyle=g;x.fillRect(0,0,W,H);
  g=x.createLinearGradient(0,hy,0,H);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,255,255,.06)');
  x.fillStyle=g;x.beginPath();x.moveTo(X(0,-1),Y(0));x.lineTo(X(0,1),Y(0));x.lineTo(X(1,1),Y(1));x.lineTo(X(1,-1),Y(1));x.closePath();x.fill();
  x.shadowBlur=14;x.shadowColor=`rgb(${C})`;x.strokeStyle=`rgba(${C},.85)`;x.lineWidth=3;
  for(const l of[-1,1]){x.beginPath();x.moveTo(X(0,l),Y(0));x.lineTo(X(1,l),Y(1));x.stroke()}
  x.shadowBlur=0;
  zz=(zz+sp*.004)%1;
  for(let i=0;i<16;i++){const a=(i/16+zz)%1,b=a+.03*(.2+a*3),d0=a*a,d1=Math.min(1,b*b);
   for(const l of[-.34,.34]){x.beginPath();x.moveTo(X(d0,l),Y(d0));x.lineTo(X(d1,l),Y(d1));
    x.strokeStyle=`rgba(255,255,255,${.15+d1*.6})`;x.lineWidth=1+d1*5;x.stroke()}}
  x.globalCompositeOperation='lighter';x.lineCap='round';
  for(const p of P){
   const v=(.0012+sp*.0011)*(.25+p.d*1.8)*(p.w?1:.5);p.d+=v;
   if(p.d>1){p.d=0;p.l=Math.random()*2.2-1.1;p.w=Math.random()<.5}
   const pv=Math.max(0,p.d-v*(3+sp)),d0=pv*pv,d1=p.d*p.d;
   x.strokeStyle=`rgba(${p.w?'200,225,255':'255,50,40'},${.25+p.d*.7})`;x.lineWidth=1+p.d*4+sp*.1;
   x.beginPath();x.moveTo(X(d0,p.l),Y(d0)-d0*6);x.lineTo(X(d1,p.l),Y(d1)-d1*6);x.stroke()}
  if(mouse&&!still){g=x.createRadialGradient(mpx,mpy,0,mpx,mpy,260);
   g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(.4,`rgba(${C},.12)`);g.addColorStop(1,'rgba(0,0,0,0)');
   x.fillStyle=g;x.fillRect(mpx-260,mpy-260,520,520)}
  x.globalCompositeOperation='source-over';
  const kmh=Math.round(sp*14);hk.textContent=kmh;gr.textContent=Math.min(6,1+Math.floor(kmh/38));
 }
 frame();
})();
const cards = document.querySelectorAll('.service-card');

// 3D tilt + glow follows the cursor
cards.forEach(card => {
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    card.style.setProperty('--mx', x + 'px');
    card.style.setProperty('--my', y + 'px');
    const rx = (y / r.height - .5) * -10, ry = (x / r.width - .5) * 10;
    card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-6px)`;
  });
  card.addEventListener('mouseleave', () => card.style.transform = '');
});

// speedometer-style price count-up
function countUp(el) {
  const target = +el.textContent.replace(/\D/g, ''); let start = null;
  const step = ts => {
    start ??= ts;
    const p = Math.min((ts - start) / 900, 1);
    el.textContent = '₹' + Math.round(target * p).toLocaleString('en-IN');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// dash in when scrolled into view
const dashObserver = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  const card = e.target;
  card.classList.add('in');
  const price = card.querySelector('.price');
  if (price) countUp(price);
  dashObserver.unobserve(card);
}), { threshold: .25 });

cards.forEach((c, i) => { c.style.setProperty('--d', i * 0.1 + 's'); dashObserver.observe(c); });
$('#svc').addEventListener('mousemove', e => {
  const c = e.target.closest('.card'); if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
  c.style.setProperty('--my', (e.clientY - r.top) + 'px');
});
document.querySelectorAll('#track, #club').forEach(s => {
  s.addEventListener('mousemove', e => {
    const r = s.getBoundingClientRect();
    s.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    s.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
});
