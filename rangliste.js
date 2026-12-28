// Konten, Bestenlisten und Weltrangliste über Supabase
(()=>{
 const cfg=window.RANGLISTE||{};
 if(!cfg.url||!cfg.key)return;
 const url=cfg.url.replace(/\/+$/,'')+'/rest/v1/',kopf={apikey:cfg.key,'Content-Type':'application/json'};
 if(cfg.key.startsWith('eyJ'))kopf.Authorization='Bearer '+cfg.key;
 let konto=null;try{konto=JSON.parse(localStorage.getItem('konto'))}catch(e){}
 const rpc=async(f,d)=>{const r=await fetch(url+'rpc/'+f,{method:'POST',headers:kopf,body:JSON.stringify(d||{})}),t=await r.text();if(!r.ok)throw new Error(JSON.parse(t).message||r.status);return t?JSON.parse(t):null};
 const horcher=[],neu=()=>horcher.forEach(f=>f());
 // Spielstand: alles aus dem Speicher außer der Anmeldung selbst
 const EIGEN=['konto','spielerId','stand'];
 const sammeln=()=>{const d={};Object.keys(localStorage).sort().forEach(k=>{if(!EIGEN.includes(k))d[k]=localStorage.getItem(k)});return d};
 const leeren=()=>Object.keys(sammeln()).forEach(k=>{if(k!=='lang')localStorage.removeItem(k)});
 let gleich='',bereit=false,laeuft=false;
 async function abgleich(){
  if(!konto||laeuft)return;laeuft=true;
  try{
   if(!bereit){
    const z=await rpc('stand_laden',{p_token:konto.token});
    if(z.daten&&String(z.stand)!==localStorage.getItem('stand')){
     leeren();for(const[k,v]of Object.entries(z.daten))localStorage.setItem(k,v);
     localStorage.setItem('stand',z.stand);location.reload();return;
    }
    localStorage.setItem('stand',z.stand);gleich='';bereit=true;
   }
   const d=sammeln(),t=JSON.stringify(d);
   if(t!==gleich){
    const n=await rpc('stand_speichern',{p_token:konto.token,p_daten:d,p_stand:+localStorage.getItem('stand')});
    if(n===null)bereit=false;else{localStorage.setItem('stand',n);gleich=t}
   }
  }catch(e){}finally{laeuft=false}
 }
 setInterval(abgleich,4000);addEventListener('load',abgleich);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)abgleich();else{bereit=false;abgleich()}});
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
  ab.onclick=async()=>{if(konto){await abgleich();if(!bereit||JSON.stringify(sammeln())!==gleich){alert('Speichern hat nicht geklappt. Bitte mit Internet nochmal versuchen.');return}leeren();localStorage.removeItem('stand')}try{localStorage.removeItem('konto')}catch(e){}konto=null;location.hash='login';location.reload()};
  $('menu').append(ab);
  // Hinweis für Gäste: im Menü und im Ergebnisfenster
  const WARNUNG='Nicht angemeldet: Deine Zeiten kommen nicht in die Rangliste!';
  if(!konto)for(const[id,vor]of[['menu','los'],['emuenzen',null]]){
   const p=document.createElement('p');p.textContent=WARNUNG;p.style.cssText='color:#ff8a80;font-size:18px;text-align:center';
   if(vor)$(vor).before(p);else $(id)?.after(p);
  }
  // Rangliste: Diese Woche, Alte Strecken und Weltrangliste getrennt
  const rang=$('rang'),leiste=document.createElement('div'),wl=document.createElement('div');leiste.className='reihe';
  const stil=document.createElement('style');
  stil.textContent='#rang[data-m=woche] #tabs button:nth-child(n+4),#rang[data-m=alt] #tabs button:nth-child(-n+3),#rang[data-m=welt] :is(#tabs,#status,#liste),#rang:not([data-m=welt]) #wl{display:none!important}#wl div{display:flex;gap:10px;background:var(--card);border-radius:12px;padding:10px 14px;margin-bottom:6px;text-align:left}#wl b{margin-left:auto;white-space:nowrap}';
  document.head.append(stil);wl.id='wl';
  async function welt(){
   wl.textContent='Lädt …';
   try{const z=await rpc('weltrangliste');wl.textContent=z.length?'':'Noch keine Punkte.';
    z.forEach((r,i)=>{const d=document.createElement('div'),n=document.createElement('span'),p=document.createElement('b');n.textContent=(i+1)+'. '+flag(r.land)+' '+r.name+(r.gold+r.silber+r.bronze?'  (Gold '+r.gold+', Silber '+r.silber+', Bronze '+r.bronze+')':'');p.textContent=r.punkte+' Punkte';d.append(n,p);wl.append(d)});
   }catch(e){wl.textContent=e.message}
  }
  const knoepfe=[['woche','Diese Woche',0],['alt','Alte Strecken',3],['welt','Weltrangliste',-1]].map(([m,text,erste])=>{
   const k=document.createElement('button');k.textContent=text;
   k.onclick=()=>{rang.dataset.m=m;knoepfe.forEach(x=>x.setAttribute('aria-pressed',x===k));k.style.outline='3px solid #ffc83d';knoepfe.forEach(x=>{if(x!==k)x.style.outline=''});
    if(erste<0)welt();else $('tabs').children[erste]?.click()};
   leiste.append(k);if(m==='alt'&&STRECKEN.length<4)k.hidden=true;return k;
  });
  $('tabs').before(leiste);$('liste').after(wl);
  $('rauf').addEventListener('click',()=>setTimeout(()=>knoepfe[0].click(),60));
  if(konto||(sessionStorage.getItem('gast')&&location.hash!=='#login'))return;
  const box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:50;width:100%;max-width:none;background:#0e1626;color:#fff;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  box.innerHTML=`<div style="width:min(340px,100%);text-align:center"><h2>Konto</h2><input id="kn" placeholder="Name" maxlength="16" autocomplete="username" style="${feld}"><input id="kp" type="password" placeholder="Passwort" autocomplete="current-password" style="${feld}"><p id="kf">Neuer Name = neues Konto</p><p style="color:#ff8a80">Ohne Anmeldung kommen deine Zeiten nicht in die Rangliste.</p><button id="kl" style="${feld};background:#ffc83d;color:#17233b">Anmelden / Erstellen</button><button id="kg" style="${feld}">Ohne Konto spielen</button></div>`;
  document.body.append(box);
  $('kg').onclick=()=>{sessionStorage.setItem('gast','1');box.remove()};
  $('kl').onclick=async()=>{$('kf').textContent='…';
   try{konto=await rpc('anmelden',{p_name:$('kn').value,p_pw:$('kp').value});localStorage.setItem('konto',JSON.stringify(konto));localStorage.removeItem('stand');localStorage.setItem('name',konto.name);location.hash='';location.reload()}
   catch(e){$('kf').textContent=e.message}};
 });
})();
