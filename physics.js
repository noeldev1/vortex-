/* VORTEX / LAPBLITZ – Fahrphysik
 * Ausgelagert aus index.html. Benutzt die im Hauptspiel definierten
 * Strecken-, Fahrzeug-, Karten- und Steuerungsdaten.
 */
function physicsStep(dt){
 // Lapblitz-Fahrphysik v2: stabiles Festzeitschritt-Modell mit Reifenhaftung,
 // Trägheit, lastabhängiger Lenkung, Unter-/Übersteuern und Untergrund-Einfluss.
 if(done){car.v*=Math.exp(-2.2*dt)}else if(keys.g)going=true;
 let near=1e9,n=0;
 for(let i=0;i<T.length;i++){
  const p=T[i],d=Math.hypot(p[0]-car.x,p[1]-car.y);
  if(d<near){near=d;n=i}
 }
 const grass=near>W/2;
 const hat=i=>deck.includes(i),B=boden(n);
 let grip=grass?3.2:B.grip;
 if(hat(5))grip*=1.4;
 if(hat(6)&&(B===BODEN.eis||B===BODEN.schnee))grip*=2.5;
 grip*=AUTOS[autoNr][5];
 const surfaceGrip=Math.max(.12,Math.min(1.25,grip/10));
 const motor=hat(7)?1.2:1;
 // Längere, nachvollziehbare Übersetzung: Gang 1 zieht kräftig an,
 // ab Gang 2 fällt die Zugkraft stufenweise ab. So schießt das Auto
 // nicht innerhalb weniger Sekunden auf Höchstgeschwindigkeit.
 const TOP=[72,132,198,265,335].map(v=>v*1.05*AUTOS[autoNr][3]*(hat(7)?1.06:1)*(hat(4)?1.03:1));
 const ZUG=[118,76,53,37,26].map(v=>v*1.05*AUTOS[autoNr][4]*motor);
 const gas=keys.g&&!done,brake=keys.b&&!done;
 const eis=B===BODEN.eis&&!grass,vorher=car.v;
 // Durchdrehende Reifen laden sich auf Eis auf; auf griffigem Belag gibt das einen kleinen Schub.
 if(eis){if(gas&&car.v>20)car.spin=Math.min(1,(car.spin||0)+dt*.8)}
 else{if(!grass&&car.spin>.25&&gas)car.schubRest=car.spin*40;car.spin=0}
 if(grass)car.schubRest=0;
 const want=.5*(typeof keys.x==='number'?keys.x:(keys.r?1:0)-(keys.l?1:0));
 const steps=Math.max(1,Math.ceil(dt/(1/120))),h=dt/steps;
 for(let j=0;j<steps;j++){
  const speed=Math.abs(car.v),gear=Math.max(0,Math.min(4,car.g));
  car.shift=Math.max(0,car.shift-h);
  const rpm=speed/TOP[gear];
  // Automatik schaltet abhängig von Motordrehzahl und Last.
  if(rpm>.96&&gear<4&&gas){car.g++;car.shift=.22}
  else if(gear>0&&speed<TOP[gear-1]*.68){car.g--;car.shift=.12}
  const currentRpm=speed/TOP[car.g];
  if(gas&&!car.shift&&currentRpm<1.04){
   const torque=(.72+.28*Math.sin(Math.PI*Math.min(1,.12+currentRpm*.82)));
   car.v+=ZUG[car.g]*torque*(eis?.55:1)*h; // auf Eis drehen die Reifen durch
  }
  // Bremse: erst bis zum Stillstand abbremsen, bei weiter gehaltenem Knopf rückwärts fahren.
  if(brake){
   const decel=(hat(8)?430:330)*(.62+.38*surfaceGrip);
   if(car.v>1.5) car.v=Math.max(0,car.v-decel*h);
   else {
    car.v=Math.max(-52,car.v-105*h);
    car.g=0;
   }
  } else if(!gas && car.v<0){
   // Ohne Rückwärts-Taste rollt das Auto nicht endlos rückwärts.
   car.v=Math.min(0,car.v+24*h);
  }
  // Luftwiderstand wächst quadratisch, Rollwiderstand bleibt auch ohne Gas spürbar.
  if(car.schubRest>0){const x=Math.min(car.schubRest,80*h);car.v+=x;car.schubRest-=x}
  const aero=.00042*speed*speed,rolling=eis?(gas?4:5):gas?5:19;
  const coast=aero+rolling+(grass?28:0)+(!hat(9)?B.zug*speed*1.7:0);
  if(!brake&&speed>0.01){
   const drag=Math.min(speed,coast*h);
   car.v-=Math.sign(car.v)*drag;
  }
  if(!gas&&!brake&&speed<1.2)car.v*=Math.exp(-2*h);
  // Spoiler/Anbauteile beeinflussen den Tempoverlust in schnellen Kurven.
  const steeringLoad=Math.abs(car.st)*speed;
  if(speed>45)car.v*=Math.exp(-.000018*steeringLoad*(hat(4)?.45:hat(3)?.7:1)*h);
  car.v=Math.max(-45,Math.min(TOP[4]*1.12,car.v));
  if(grass&&vorher>60&&car.v>vorher)car.v=vorher; // Seitenstreifen beschleunigt nie

  // Lenkung baut sich mit realistischer Trägheit auf und zentriert sich selbst.
  const steerRate=(want*car.st<0?20:!want?10:7);
  car.st+=Math.max(-steerRate*h,Math.min(steerRate*h,want-car.st));
  const forward=Math.max(0,speed);
  // Bei hoher Geschwindigkeit wird der Lenkwinkel kleiner, damit das Auto stabil bleibt.
  // Arcade-nahe, direkte Lenkung: Die vorherige Lastformel hat den Lenkeffekt
  // bei normalem Tempo fast vollständig weggebremst. Jetzt bleibt die Lenkung
  // auch bei hohem Tempo deutlich spürbar und wird nur sanft durch Grip begrenzt.
  // Die Lenkung bleibt auch bei hohem Tempo wirksam. Die alte
  // Geschwindigkeitsdämpfung hat den Lenkeffekt bei Topspeed zu stark reduziert.
  const steeringAuthority=1/(1+forward/2600);
  const yawRate=car.st*(1.05+forward*.0095)*1.16*steeringAuthority*(.82+.18*surfaceGrip)*(grass?1:B===BODEN.asphalt?1.2:1);
  // Erst bei wirklich starkem Querlast-Überschuss sanft begrenzen.
  const gripLimit=(3.7+surfaceGrip*1.25)*(hat(5)?1.12:1);
  const yawDamping=1/(1+Math.max(0,Math.abs(yawRate)-gripLimit)*.07);
  car.a+=yawRate*yawDamping*h*Math.sign(car.v||1);
  // Seitliche Reifenkräfte ziehen die Bewegungsrichtung zur Fahrzeugrichtung.
  // Auf Eis/Schnee dauert das deutlich länger: kontrollierbares Driften entsteht.
  const slip=Math.atan2(Math.sin(car.a-car.va),Math.cos(car.a-car.va));
  // Eis rutscht stark (ohne Gas noch mehr); mit dem Tempo sinkt die Haftung überall
  const lateralResponse=(eis?(gas?1.3:.8):2.2+surfaceGrip*9.5)*(brake?.6:1)/(1+Math.max(0,speed-130)/200);
  const gripStep=1-Math.exp(-lateralResponse*h);
  car.va+=slip*gripStep;
  // Querkräfte und Drift kosten Geschwindigkeit; Gegenlenken kann den Drift stabilisieren.
  const driftAngle=Math.abs(Math.atan2(Math.sin(car.a-car.va),Math.cos(car.a-car.va)));
  const driftLoss=Math.max(0,driftAngle-.035)*speed*(grass?.018:.009);
  if(speed>0.1)car.v=Math.max(-45,car.v-driftLoss*h*Math.sign(car.v));
  // Hangneigung wirkt auf die Längsbeschleunigung und die seitliche Bewegung.
  if(speed>4&&!done)car.v-=190*steigung(car.y)*Math.sin(car.va)*h;
  const crossSlope=steigung(car.y)*Math.cos(car.a);
  const slopeSlide=crossSlope*Math.min(1,speed/60)*Math.min(110,260/Math.max(.5,grip))*h;
  car.x+=Math.sin(car.a)*slopeSlide;
  car.y-=Math.cos(car.a)*slopeSlide;
  car.x+=Math.cos(car.va)*car.v*schub()*h;
  car.y+=Math.sin(car.va)*car.v*schub()*h;
 }
 if(boost>0&&!done)boost=Math.max(0,boost-dt);
 if(going&&!done)time+=dt;
 // Streckenbegrenzung und sanfte Rückführung wie bisher.
 let m=0,md=1e9;
 for(let i=0;i<T.length;i++){
  const p=T[i],d=Math.hypot(p[0]-car.x,p[1]-car.y);
  if(d<md){md=d;m=i}
 }
 if(md>W/2+23){
  const p=T[m],f=(W/2+23)/md;
  car.x=p[0]+(car.x-p[0])*f;car.y=p[1]+(car.y-p[1])*f;
  car.v*=.965;
  // Ein kleiner Richtungsimpuls simuliert den Kontakt mit der Streckenbegrenzung.
  car.va=car.a+(car.va-car.a)*.88;
 }
 // Fortschritt zählt nur auf der Strecke, damit Abkürzen nichts bringt.
 if(!grass&&Math.abs(n-idx)<25){
  idx=n;
  while(stufe<9&&(idx-8)/(END-8)*10>=stufe+1){stufe++;muenzen+=stufe*2;verdient+=stufe*2;sichern()}
  if(idx>=END&&!done){
   done=true;lastLap=time;muenzen+=100;verdient+=100;sichern();setTimeout(zeigeErgebnis,900);
   if(!best||time<best){best=time;try{localStorage.setItem('zeit_'+STRECKEN[kurs].id,best)}catch(e){}}
  }
 }
}
