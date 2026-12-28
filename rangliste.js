// Konten, Bestenlisten und Weltrangliste über Supabase
(()=>{
 const cfg=window.RANGLISTE||{};
 if(!cfg.url||!cfg.key)return;
 const url=cfg.url.replace(/\/+$/,'')+'/rest/v1/',kopf={apikey:cfg.key,'Content-Type':'application/json'};
 if(cfg.key.startsWith('eyJ'))kopf.Authorization='Bearer '+cfg.key;
 let konto=null;try{konto=JSON.parse(localStorage.getItem('konto'))}catch(e){}
 const rpc=async(f,d)=>{const r=await fetch(url+'rpc/'+f,{method:'POST',headers:kopf,body:JSON.stringify(d||{})}),t=await r.text();if(!r.ok)throw new Error(JSON.parse(t).message||r.status);return t?JSON.parse(t):null};
 const horcher=[],neu=()=>horcher.forEach(f=>f());
 window.melden=async(liste,land,zeit,geist)=>{if(!konto)return;await rpc('melden',{p_token:konto.token,p_liste:liste,p_land:land,p_zeit:zeit,p_geist:geist||null});neu()};
 const db={
  doc:pfad=>({set:d=>window.melden(pfad.split('/')[0],d.land,d.zeit)}),
  collection:liste=>({orderBy:()=>({limit:n=>({onSnapshot:zeigen=>{
   const laden=async()=>{try{const r=await fetch(url+'zeiten?select=name,land,zeit&liste=eq.'+liste+'&order=zeit.asc&limit='+n,{headers:kopf,cache:'no-store'});
    if(r.ok){const z=await r.json();zeigen({docs:z.map(d=>({data:()=>d}))})}}catch(e){}};
   horcher.push(laden);laden();setInterval(laden,30000);
  }})})})
 };
 window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>konto?konto.id:null}:null};
 addEventListener('click',e=>{if(e.target.closest?.('#rauf'))setTimeout(neu,50)});
 addEventListener('DOMContentLoaded',()=>{
  const $=i=>document.getElementById(i),feld='display:block;width:100%;margin:8px 0;padding:12px;font-size:18px;border:0;border-radius:10px';
  const name=$('name');
  if(konto){name.value=konto.name;try{localStorage.setItem('name',konto.name)}catch(e){}}
  name.readOnly=true;
  const ab=document.createElement('button');ab.textContent=konto?'Abmelden ('+konto.name+')':'Anmelden';
  ab.onclick=()=>{try{localStorage.removeItem('konto')}catch(e){}konto=null;location.hash='login';location.reload()};
  $('menu').append(ab);
  const welt=document.createElement('button');welt.textContent='Weltrangliste';
  welt.onclick=async()=>{const l=$('liste');l.textContent='';$('status').textContent='Lädt …';
   try{const z=await rpc('weltrangliste');$('status').textContent=z.length?'Punkte aus beendeten Wochen':'Die erste Woche läuft noch.';
    for(const r of z){const li=document.createElement('li');li.textContent=r.name+': '+r.punkte+' Punkte (Gold '+r.gold+', Silber '+r.silber+', Bronze '+r.bronze+')';l.append(li)}
   }catch(e){$('status').textContent=e.message}};
  $('tabs').after(welt);
  if(konto||(sessionStorage.getItem('gast')&&location.hash!=='#login'))return;
  const box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:50;background:#0e1626;color:#fff;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  box.innerHTML=`<div style="width:min(340px,100%);text-align:center"><h2>Konto</h2><input id="kn" placeholder="Name" maxlength="16" autocomplete="username" style="${feld}"><input id="kp" type="password" placeholder="Passwort" autocomplete="current-password" style="${feld}"><p id="kf">Neuer Name = neues Konto</p><button id="kl" style="${feld};background:#ffc83d;color:#17233b">Anmelden / Erstellen</button><button id="kg" style="${feld}">Ohne Konto spielen</button></div>`;
  document.body.append(box);
  $('kg').onclick=()=>{sessionStorage.setItem('gast','1');box.remove()};
  $('kl').onclick=async()=>{$('kf').textContent='…';
   try{konto=await rpc('anmelden',{p_name:$('kn').value,p_pw:$('kp').value});localStorage.setItem('konto',JSON.stringify(konto));localStorage.setItem('name',konto.name);location.hash='';location.reload()}
   catch(e){$('kf').textContent=e.message}};
 });
})();