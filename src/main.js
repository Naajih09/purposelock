import * as StellarSdk from '@stellar/stellar-sdk';
import {lockState,refundPlan,aggregate,short,fmt,RESERVE,friendlyError,truncateBytes} from './logic.js';
const server=new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');
const NET=StellarSdk.Networks.TESTNET, $=s=>document.querySelector(s);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
let wallets=store.get('pl_wallets',{}), locks=store.get('pl_locks',[]), proof=store.get('pl_proof',[]);
const kp=role=>StellarSdk.Keypair.fromSecret(wallets[role]);
const explorer=h=>`https://stellar.expert/explorer/testnet/tx/${h}`;
function logProof(label,hash){proof.unshift({label,hash,at:new Date().toISOString()});store.set('pl_proof',proof);renderProof()}
function renderProof(){$('#proof').innerHTML=proof.length?proof.map(p=>`<div>✅ ${p.label}<br><a target="_blank" rel="noopener" href="${explorer(p.hash)}">${p.hash}</a></div>`).join(''):'<p class="muted">Every transaction you make here is listed with its hash and explorer link.</p>'}
async function friendbot(pub){const r=await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(pub)}`);if(!r.ok)throw new Error('Friendbot funding failed');return r.json()}
async function ensureWallets(){for(const role of['creator','releaser','contributor','destination']){
  if(!wallets[role])wallets[role]=StellarSdk.Keypair.random().secret();
  try{await server.loadAccount(kp(role).publicKey())}catch{await friendbot(kp(role).publicKey())}}
  store.set('pl_wallets',wallets);renderWallets()}
async function renderWallets(){const roles=['creator','releaser','contributor','destination'];
  $('#walletList').innerHTML=roles.map(r=>`<div class="wallet"><b>${r}</b><span>${wallets[r]?short(kp(r).publicKey()):'not created'}</span><span data-bal="${r}"></span></div>`).join('');
  for(const r of roles){if(!wallets[r])continue;try{const a=await server.loadAccount(kp(r).publicKey());
    document.querySelector(`[data-bal="${r}"]`).textContent=fmt(a.balances.find(b=>b.asset_type==='native').balance)+' test XLM'}catch{}}}
async function submit(tx,label){const res=await server.submitTransaction(tx);logProof(label,res.hash);return res}
async function txFrom(sourceKp,ops,memo){const acc=await server.loadAccount(sourceKp.publicKey());
  const b=new StellarSdk.TransactionBuilder(acc,{fee:StellarSdk.BASE_FEE,networkPassphrase:NET});
  ops.forEach(o=>b.addOperation(o)); if(memo)b.addMemo(StellarSdk.Memo.text(memo.slice(0,28)));
  return b.setTimeout(120).build()}
$('#makeWallets').onclick=async e=>{e.target.disabled=true;$('#walletMsg').textContent='Funding via Friendbot…';
  try{await ensureWallets();$('#walletMsg').textContent='Wallets ready on testnet.'}catch(err){$('#walletMsg').textContent=err.message} e.target.disabled=false};
$('#createForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),msg=$('#createMsg');
  try{msg.textContent='Creating wallets + lock account on testnet…';await ensureWallets();
  const dest=(f.get('destination')||'').trim(); if(dest&&!StellarSdk.StrKey.isValidEd25519PublicKey(dest))throw new Error('Destination Stellar address is not valid — check it or leave it blank.');
  const lockKp=StellarSdk.Keypair.random();
  let tx=await txFrom(kp('creator'),[StellarSdk.Operation.createAccount({destination:lockKp.publicKey(),startingBalance:String(RESERVE)})],'PurposeLock create');
  tx.sign(kp('creator'));await submit(tx,'Lock account created');
  const purpose=f.get('purpose');
  tx=await txFrom(lockKp,[
    StellarSdk.Operation.manageData({name:'pl_purpose',value:truncateBytes(purpose,64)}),
    StellarSdk.Operation.manageData({name:'pl_category',value:f.get('category')}),
    StellarSdk.Operation.setOptions({signer:{ed25519PublicKey:kp('creator').publicKey(),weight:1}}),
    StellarSdk.Operation.setOptions({signer:{ed25519PublicKey:kp('releaser').publicKey(),weight:1}}),
    StellarSdk.Operation.setOptions({masterWeight:0,lowThreshold:2,medThreshold:2,highThreshold:2}),
  ],'PurposeLock 2-of-2');
  tx.sign(lockKp);await submit(tx,'2-of-2 multisig set (master key disabled)');
  const lock={id:lockKp.publicKey(),purpose,category:f.get('category'),target:+f.get('target'),
    deadline:new Date(f.get('deadline')).getTime(),releaserName:f.get('releaserName'),
    destination:dest||kp('destination').publicKey(),
    creator:kp('creator').publicKey(),releaser:kp('releaser').publicKey(),created:Date.now()};
  locks.unshift(lock);store.set('pl_locks',locks);msg.textContent='Lock live on testnet. Share it and chip in.';renderLocks();
  }catch(err){msg.textContent='Failed: '+friendlyError(err)}};
async function lockData(lock){try{const acc=await server.loadAccount(lock.id);
  const balance=parseFloat(acc.balances.find(b=>b.asset_type==='native').balance);
  const pays=await server.payments().forAccount(lock.id).limit(100).order('desc').call();
  const contribs=aggregate(pays.records,lock.id);
  return{balance,contribs,state:lockState({balance,target:lock.target,deadline:lock.deadline,released:lock.released,refunded:lock.refunded}),gone:false}}
  catch{return{balance:0,contribs:[],state:lock.released?'released':'refunded',gone:true}}}
async function renderLocks(){const el=$('#locks');if(!locks.length)return;
  el.innerHTML='<p class="muted">Reading locks from Horizon…</p>';let html='';
  for(const lock of locks){const d=await lockData(lock);const usable=Math.max(0,d.balance-RESERVE);
    const pct=Math.min(100,usable/lock.target*100);
    const share=location.origin+location.pathname+'#lock='+btoa(unescape(encodeURIComponent(JSON.stringify(lock))));
    html+=`<div class="lock"><span class="badge ${d.state}">${d.state}</span> <span class="badge">${lock.category}</span>
    <h3>${lock.purpose}</h3><div class="muted">Target ${fmt(lock.target)} test XLM · locked ${fmt(usable)} · balance ${fmt(d.balance)} · deadline ${new Date(lock.deadline).toDateString()}<br>
    Lock <a target="_blank" rel="noopener" href="https://stellar.expert/explorer/testnet/account/${lock.id}">${short(lock.id)}</a> → destination ${short(lock.destination)} · releaser ${lock.releaserName} (${short(lock.releaser)})</div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="contrib">${d.contribs.length?d.contribs.map(c=>`👤 ${short(c.from)} — ${fmt(c.amount)} test XLM`).join('<br>'):'No contributions yet.'}</div>
    ${['funding','ready','expired'].includes(d.state)?`<div class="chiprow">
      <label for="amt-${lock.id}">Chip-in amount (test XLM)</label>
      <input id="amt-${lock.id}" type="number" inputmode="decimal" min="0.0000001" step="any" value="25">
      <button class="btn primary" data-act="chip" data-id="${lock.id}">Chip in</button></div><div class="row">
      <button class="btn" data-act="evidence" data-id="${lock.id}">Add evidence checkpoint</button>
      <button class="btn" data-act="release" data-id="${lock.id}">Co-sign release</button>
      <button class="btn warn" data-act="refund" data-id="${lock.id}">Refund contributors</button>
      <a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Chip into this PurposeLock: '+lock.purpose+' '+share)}">Share on WhatsApp</a>
      <button class="btn" data-act="copy" data-share="${share}">Copy lock link</button></div>`:''}
    <p class="muted" id="msg-${lock.id}"></p></div>`}
  el.innerHTML=html;
  el.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>act(b))}
function closeOps(acc,lock,destination){const ops=Object.keys(acc.data_attr||{}).map(name=>StellarSdk.Operation.manageData({name,value:null}));
  ops.push(StellarSdk.Operation.setOptions({signer:{ed25519PublicKey:lock.creator,weight:0}}));
  ops.push(StellarSdk.Operation.setOptions({signer:{ed25519PublicKey:lock.releaser,weight:0}}));
  ops.push(StellarSdk.Operation.accountMerge({destination}));return ops}
async function act(b){const lock=locks.find(l=>l.id===b.dataset.id),msg=document.getElementById('msg-'+lock.id);
  try{b.disabled=true;
  if(b.dataset.act==='copy'){await navigator.clipboard.writeText(b.dataset.share);msg.textContent='Lock link copied.';return}
  await ensureWallets();
  if(b.dataset.act==='chip'){const amt=parseFloat(document.getElementById('amt-'+lock.id)?.value);
    if(!Number.isFinite(amt)||amt<=0){msg.textContent='Enter a chip-in amount above 0 test XLM.';b.disabled=false;return}
    const tx=await txFrom(kp('contributor'),[StellarSdk.Operation.payment({destination:lock.id,asset:StellarSdk.Asset.native(),amount:String(amt)})],'PurposeLock chip-in');
    tx.sign(kp('contributor'));await submit(tx,`Contribution ${amt} test XLM → ${lock.purpose}`)}
  if(b.dataset.act==='evidence'){const note=prompt('Evidence note (invoice / admission letter reference). Its hash goes on-chain:');if(!note)return;
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(note)))].map(x=>x.toString(16).padStart(2,'0')).join('');
    const acc=await server.loadAccount(lock.id);
    const tx=new StellarSdk.TransactionBuilder(acc,{fee:StellarSdk.BASE_FEE,networkPassphrase:NET})
      .addOperation(StellarSdk.Operation.manageData({name:'ev_'+Date.now().toString(36),value:hash.slice(0,64)}))
      .addMemo(StellarSdk.Memo.text('PurposeLock evidence')).setTimeout(120).build();
    tx.sign(kp('creator'));tx.sign(kp('releaser'));await submit(tx,'Evidence checkpoint hash co-signed')}
  if(b.dataset.act==='release'){if(!confirm('Co-sign release of the full lock balance to the named destination?'))return;
    const acc=await server.loadAccount(lock.id);
    const bld=new StellarSdk.TransactionBuilder(acc,{fee:StellarSdk.BASE_FEE,networkPassphrase:NET});
    closeOps(acc,lock,lock.destination).forEach(o=>bld.addOperation(o));
    const tx=bld
      .addMemo(StellarSdk.Memo.text('PurposeLock release')).setTimeout(120).build();
    tx.sign(kp('creator'));tx.sign(kp('releaser'));await submit(tx,`Released to destination — ${lock.purpose}`);
    lock.released=true;store.set('pl_locks',locks)}
  if(b.dataset.act==='refund'){const d=await lockData(lock);const plan=refundPlan(d.contribs,d.balance);
    if(!plan.length){msg.textContent='Nothing to refund yet.';return}
    if(!confirm('Co-sign refunds to '+plan.length+' contributor(s)?'))return;
    const acc=await server.loadAccount(lock.id);const bld=new StellarSdk.TransactionBuilder(acc,{fee:StellarSdk.BASE_FEE,networkPassphrase:NET});
    plan.forEach(p=>bld.addOperation(StellarSdk.Operation.payment({destination:p.to,asset:StellarSdk.Asset.native(),amount:String(p.amount)})));
    closeOps(acc,lock,lock.creator).forEach(o=>bld.addOperation(o));
    const tx=bld.addMemo(StellarSdk.Memo.text('PurposeLock refund')).setTimeout(120).build();
    tx.sign(kp('creator'));tx.sign(kp('releaser'));await submit(tx,`Refunded contributors — ${lock.purpose}`);
    lock.refunded=true;store.set('pl_locks',locks)}
  renderWallets();renderLocks();
  }catch(err){msg.textContent='Failed: '+friendlyError(err);b.disabled=false}}
// import shared lock
if(location.hash.startsWith('#lock=')){try{const lock=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(6)))));
  if(!locks.find(l=>l.id===lock.id)){locks.unshift(lock);store.set('pl_locks',locks)}}catch{}}
document.querySelector('[name=deadline]').value=new Date(Date.now()+14*864e5).toISOString().slice(0,10);
renderWallets();renderProof();renderLocks();
