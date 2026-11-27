// FUSION CARS backend v2: cars, test drives, pre-orders, service bookings, SIMULATED UPI payments.
// Zero dependencies. Run: node server.js
// FUSION CARS backend v2: cars, test drives, pre-orders, service bookings, SIMULATED UPI payments.
// Zero dependencies. Run: node server.js
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000, ADMIN_KEY=process.env.ADMIN_KEY||'change-me';
const RZP_ID=process.env.RAZORPAY_KEY_ID||'',RZP_SECRET=process.env.RAZORPAY_KEY_SECRET||'',RZP_WEBHOOK=process.env.RAZORPAY_WEBHOOK_SECRET||'';
const RZP_API=process.env.RAZORPAY_API_BASE||'https://api.razorpay.com';
const GATEWAY=RZP_ID&&RZP_SECRET?'razorpay':'simulated';
const SIMULATE=GATEWAY==='simulated'&&process.env.SIMULATE_PAYMENTS!=='false';   // fake Approve/Decline only when no real gateway is set
const DEPOSIT=+process.env.DEPOSIT||100000;                  // pre-order deposit in rupees
const MERCHANT_VPA=process.env.MERCHANT_VPA||'fusioncars@upi';
const COLORS=['Alpine White','Jet Black','Racing Red','Midnight Blue','Silver Metallic'];
const DATA=path.join(__dirname,'data'),PUB=path.join(__dirname,'public');
const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const read=f=>JSON.parse(fs.readFileSync(path.join(DATA,f),'utf8'));
const write=(f,d)=>{const t=path.join(DATA,f+'.tmp');fs.writeFileSync(t,JSON.stringify(d,null,2));fs.renameSync(t,path.join(DATA,f))};
const send=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
const body=req=>new Promise((ok,no)=>{let s='';req.on('data',c=>{s+=c;if(s.length>1e5){req.destroy();no()}});req.on('end',()=>{try{ok(JSON.parse(s||'{}'))}catch{no()}})});
const clean=v=>String(v||'').trim().slice(0,200);
const emailOk=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const uid=p=>p+crypto.randomBytes(3).toString('hex').toUpperCase();
const day=ms=>new Date(Date.now()+ms).toISOString().slice(0,10);
const person=b=>({name:clean(b.name),email:clean(b.email).toLowerCase(),phone:clean(b.phone),city:clean(b.city)});
const personOk=o=>o.name&&o.phone&&o.city&&emailOk(o.email);

const rawBody=req=>new Promise((ok,no)=>{let s='';req.on('data',c=>{s+=c;if(s.length>1e6){req.destroy();no()}});req.on('end',()=>ok(s))});
const sameSig=(a,b)=>a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
const hmac=(secret,text)=>crypto.createHmac('sha256',secret).update(text).digest('hex');
const rzpOrder=async(rupees,receipt)=>{
 const r=await fetch(RZP_API+'/v1/orders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(RZP_ID+':'+RZP_SECRET).toString('base64')},body:JSON.stringify({amount:Math.round(rupees*100),currency:'INR',receipt})});
 const j=await r.json();if(!r.ok) throw new Error((j.error&&j.error.description)||'Gateway error');return j};
const settle=(pays,pay)=>{pay.status='paid';const coll=pay.kind==='preorder'?'preorders.json':'bookings.json',list=read(coll),it=list.find(x=>x.id===pay.refId);
 if(it){it.status='confirmed';it.paidAt=new Date().toISOString();write(coll,list)}write('payments.json',pays)};

http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://x'),p=url.pathname,M=req.method;
 try{
  if(p==='/api/cars'&&M==='GET') return send(res,200,read('cars.json'));
  if(p==='/api/services'&&M==='GET') return send(res,200,read('services.json'));
  if(p==='/api/config'&&M==='GET') return send(res,200,{deposit:DEPOSIT,colors:COLORS,simulated:SIMULATE,gateway:GATEWAY});

  // Test drive request
  if(p==='/api/orders'&&M==='POST'){
   const b=await body(req),car=read('cars.json').find(c=>c.id===+b.carId),o=person(b);
   if(!car) return send(res,400,{error:'Unknown car.'});
   if(!personOk(o)) return send(res,400,{error:'Please fill all fields with a valid email.'});
   const list=read('orders.json'),rec={id:uid('TD'),...o,kind:'testdrive',car:car.brand+' '+car.model,at:new Date().toISOString()};
   list.push(rec);write('orders.json',list);return send(res,201,{ok:true,ref:rec.id});
  }
  // Pre-order (deposit amount is fixed by the server, never taken from the browser)
  if(p==='/api/preorders'&&M==='POST'){
   const b=await body(req),car=read('cars.json').find(c=>c.id===+b.carId),o=person(b);
   if(!car) return send(res,400,{error:'Unknown car.'});
   if(!COLORS.includes(b.color)) return send(res,400,{error:'Choose a valid colour.'});
   if(!personOk(o)) return send(res,400,{error:'Please fill all fields with a valid email.'});
   const list=read('preorders.json'),rec={id:uid('PRE'),...o,carId:car.id,car:car.brand+' '+car.model,color:b.color,amount:DEPOSIT,status:'awaiting_payment',eta:'12-16 weeks',at:new Date().toISOString()};
   list.push(rec);write('preorders.json',list);return send(res,201,rec);
  }
  // Service booking
  if(p==='/api/bookings'&&M==='POST'){
   const b=await body(req),sv=read('services.json').find(s=>s.id===+b.serviceId),o=person(b),date=clean(b.date);
   if(!sv) return send(res,400,{error:'Unknown service.'});
   if(!personOk(o)||!clean(b.carModel)) return send(res,400,{error:'Please fill all fields with a valid email.'});
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<day(0)||date>day(90*864e5)) return send(res,400,{error:'Pick a date within the next 90 days.'});
   const list=read('bookings.json');
   if(list.filter(x=>x.date===date).length>=5) return send(res,409,{error:'That day is fully booked. Choose another date.'});
   const rec={id:uid('SVC'),...o,serviceId:sv.id,service:sv.name,carModel:clean(b.carModel),date,notes:clean(b.notes),amount:sv.price,
    status:b.payAtCenter?'confirmed_pay_at_center':'awaiting_payment',at:new Date().toISOString()};
   list.push(rec);write('bookings.json',list);return send(res,201,rec);
  }
  // Payment step 1: create a payment request
  if(p==='/api/payments/create'&&M==='POST'){
   const b=await body(req),upi=clean(b.upi).toLowerCase(),coll={preorder:'preorders.json',booking:'bookings.json'}[b.kind];
   if(!/^[a-z0-9._-]{2,}@[a-z]{2,}$/.test(upi)) return send(res,400,{error:'Enter a valid UPI ID, like name@bank.'});
   if(!coll) return send(res,400,{error:'Unknown payment type.'});
   const item=read(coll).find(x=>x.id===clean(b.refId)&&x.email===clean(b.email).toLowerCase());
   if(!item) return send(res,404,{error:'Order not found.'});
   if(item.status!=='awaiting_payment') return send(res,409,{error:'This order does not need payment.'});
   const pays=read('payments.json'),pay={id:uid('PAY'),kind:b.kind,refId:item.id,amount:item.amount,upi,status:'pending',at:new Date().toISOString()};
   pays.push(pay);write('payments.json',pays);
   const link=`upi://pay?pa=${MERCHANT_VPA}&pn=FUSION%20CARS&am=${item.amount}&cu=INR&tn=${item.id}`;
   return send(res,201,{...pay,link});
  }
  // Payment step 2 (SIMULATION ONLY): approve or decline. A real gateway confirms via a signed webhook instead.
  if(p==='/api/payments/confirm'&&M==='POST'){
   if(!SIMULATE) return send(res,501,{error:'Simulation is turned off.'});
   const b=await body(req),pays=read('payments.json'),pay=pays.find(x=>x.id===clean(b.paymentId));
   if(!pay) return send(res,404,{error:'Payment not found.'});
   if(pay.status!=='pending') return send(res,409,{error:'Payment already '+pay.status+'.'});
   pay.status=Date.now()-new Date(pay.at)>10*60e3?'expired':(b.approve?'paid':'failed');
   if(pay.status==='paid'){
    const coll=pay.kind==='preorder'?'preorders.json':'bookings.json',list=read(coll),it=list.find(x=>x.id===pay.refId);
    it.status='confirmed';it.paidAt=new Date().toISOString();write(coll,list);
   }
   write('payments.json',pays);return send(res,200,pay);
  }
  // ---- Razorpay (real gateway; test keys rzp_test_... move no real money) ----
  // Step 1: create a Razorpay order. The amount comes from our saved order, never from the browser.
  if(p==='/api/payments/razorpay/order'&&M==='POST'){
   if(GATEWAY!=='razorpay') return send(res,501,{error:'Razorpay is not configured on the server.'});
   const b=await body(req),coll={preorder:'preorders.json',booking:'bookings.json'}[b.kind];
   if(!coll) return send(res,400,{error:'Unknown payment type.'});
   const item=read(coll).find(x=>x.id===clean(b.refId)&&x.email===clean(b.email).toLowerCase());
   if(!item) return send(res,404,{error:'Order not found.'});
   if(item.status!=='awaiting_payment') return send(res,409,{error:'This order does not need payment.'});
   let o;try{o=await rzpOrder(item.amount,item.id)}catch(e){return send(res,502,{error:'Payment gateway error: '+e.message})}
   const pays=read('payments.json'),pay={id:uid('PAY'),kind:b.kind,refId:item.id,amount:item.amount,gateway:'razorpay',rzpOrderId:o.id,status:'pending',at:new Date().toISOString()};
   pays.push(pay);write('payments.json',pays);
   return send(res,201,{paymentId:pay.id,keyId:RZP_ID,orderId:o.id,amount:o.amount,currency:o.currency,name:item.name,email:item.email,phone:item.phone});
  }
  // Step 2: after checkout, verify Razorpay's signature using the secret key
  if(p==='/api/payments/razorpay/verify'&&M==='POST'){
   if(GATEWAY!=='razorpay') return send(res,501,{error:'Razorpay is not configured on the server.'});
   const b=await body(req),pays=read('payments.json'),pay=pays.find(x=>x.rzpOrderId===clean(b.razorpay_order_id));
   if(!pay) return send(res,404,{error:'Payment not found.'});
   if(!sameSig(clean(b.razorpay_signature),hmac(RZP_SECRET,pay.rzpOrderId+'|'+clean(b.razorpay_payment_id)))) return send(res,400,{error:'Payment signature check failed.'});
   if(pay.status!=='paid'){pay.rzpPaymentId=clean(b.razorpay_payment_id);settle(pays,pay)}
   return send(res,200,pay);
  }
  // Webhook: Razorpay calls this itself, so orders are confirmed even if the customer closes the tab (needs a public URL)
  if(p==='/api/payments/razorpay/webhook'&&M==='POST'){
   const raw=await rawBody(req);
   if(!RZP_WEBHOOK||!sameSig(String(req.headers['x-razorpay-signature']||''),hmac(RZP_WEBHOOK,raw))) return send(res,400,{error:'Bad signature'});
   const ev=JSON.parse(raw),ent=(ev.payload&&ev.payload.payment&&ev.payload.payment.entity)||{};
   if(ev.event==='payment.captured'||ev.event==='order.paid'){
    const pays=read('payments.json'),pay=pays.find(x=>x.rzpOrderId===ent.order_id);
    if(pay&&pay.status!=='paid'&&ent.amount===pay.amount*100){pay.rzpPaymentId=ent.id;settle(pays,pay)}
   }
   return send(res,200,{ok:true});
  }
  // Customer tracking: needs reference AND the email used to order
  if(p==='/api/track'&&M==='GET'){
   const ref=clean(url.searchParams.get('ref')).toUpperCase(),email=clean(url.searchParams.get('email')).toLowerCase();
   const item=[...read('preorders.json'),...read('bookings.json')].find(x=>x.id===ref&&x.email===email);
   if(!item) return send(res,404,{error:'No match. Check your reference and email.'});
   const pay=read('payments.json').filter(x=>x.refId===ref).pop(),{phone,...safe}=item;
   return send(res,200,{...safe,payment:pay?pay.status:null});
  }
  // Newsletter
  if(p==='/api/subscribe'&&M==='POST'){
   const e=clean((await body(req)).email).toLowerCase();if(!emailOk(e)) return send(res,400,{error:'Enter a valid email.'});
   const s=read('subscribers.json');if(!s.includes(e)){s.push(e);write('subscribers.json',s)}return send(res,201,{ok:true});
  }
  // Admin view of everything
  if((p==='/api/admin'||p==='/api/orders')&&M==='GET'){
   if(req.headers['x-admin-key']!==ADMIN_KEY) return send(res,401,{error:'Unauthorized'});
   return send(res,200,p==='/api/orders'?read('orders.json'):{testDrives:read('orders.json'),preorders:read('preorders.json'),bookings:read('bookings.json'),payments:read('payments.json')});
  }
  if(p.startsWith('/api/')) return send(res,404,{error:'Not found'});
  const f=path.normalize(path.join(PUB,p==='/'?'index.html':p));
  if(!f.startsWith(PUB)){res.writeHead(403);return res.end()}
  fs.readFile(f,(err,d)=>{if(err){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)});
 }catch{send(res,400,{error:'Bad request'})}
}).listen(PORT,()=>console.log('FUSION CARS running on http://localhost:'+PORT+('  (payments: '+(GATEWAY==='razorpay'?'Razorpay '+(RZP_ID.startsWith('rzp_live')?'LIVE':'TEST'):'SIMULATED')+')')));
