// Online-Rangliste über Supabase, passt zu den Aufrufen im Spiel
(()=>{
 const cfg=window.RANGLISTE||{};
 if(!cfg.url||!cfg.key)return;
 const basis=cfg.url.replace(/\/+$/,'')+'/rest/v1/zeiten',kopf={apikey:cfg.key,'Content-Type':'application/json'};
 // Nur alte Schlüssel (beginnen mit eyJ) dürfen zusätzlich als Bearer mitgeschickt werden
 if(cfg.key.startsWith('eyJ'))kopf.Authorization='Bearer '+cfg.key;
 let id;try{id=localStorage.getItem('spielerId')}catch(e){}
 if(!id){id=Date.now().toString(36)+Math.random().toString(36).slice(2,10);try{localStorage.setItem('spielerId',id)}catch(e){}}
 const horcher=[],neu=()=>horcher.forEach(f=>f());
 let fehler='';
 const melden=async r=>{fehler='Datenbank-Fehler '+r.status+': '+(await r.text()).slice(0,140);anzeigen()};
 const anzeigen=()=>{const s=document.getElementById('status');if(s&&fehler)s.textContent=fehler};
 const db={
  doc:pfad=>({set:async d=>{
   const[liste,spieler]=pfad.split('/');
   const r=await fetch(basis+'?on_conflict=liste,spieler',{method:'POST',headers:{...kopf,Prefer:'resolution=merge-duplicates'},body:JSON.stringify({liste,spieler,name:d.name,land:d.land,zeit:d.zeit})});
   if(r.ok)neu();else await melden(r);
  }}),
  collection:liste=>({orderBy:()=>({limit:n=>({onSnapshot:zeigen=>{
   const laden=async()=>{try{
    const r=await fetch(basis+'?select=name,land,zeit&liste=eq.'+encodeURIComponent(liste)+'&order=zeit.asc&limit='+n,{headers:kopf,cache:'no-store'});
    if(!r.ok)return melden(r);
    const z=await r.json();fehler='';zeigen({docs:z.map(d=>({data:()=>d}))});
   }catch(e){fehler='Keine Verbindung zur Datenbank.';anzeigen()}};
   horcher.push(laden);laden();setInterval(laden,30000);
  }})})})
 };
 window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>id}:null};
 addEventListener('online',()=>{if(typeof submit==='function')submit();neu()});
 // Beim Öffnen der Rangliste sofort neu laden
 addEventListener('click',e=>{if(e.target.closest?.('#rauf'))setTimeout(neu,50)});
})();
