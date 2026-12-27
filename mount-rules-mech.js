// A drawing's owner is sometimes the support (e.g. the head for the cam
// caps). List only the fasteners that hold a removable group in this model.
// One row can describe several physical sites, kept separate by the caller.
window.ZXMountRulesMech=site=>{
 const {plate,owner,mate,items,callout}=site;
 const [number,kind]=items[0];
 if(site.detached||!['bolt','screw','nut'].includes(kind))return [];
 // For a through bolt, the opposite nut backs off with the bolt in
 // ZXMountModel. The two ends count as one connection, not two steps.
 const at=(...ids)=>[{index:0,ids}];
 const n=Number(callout??number);
 switch(plate){
  // Engine mounts, top end and crank train.
  case '7334':
   if((n===2||n===5)&&mate==='frame')return at(owner);
   break;
  case '7362':
   if(n===10)return at('headCover');
   if(n===12)return at('coils','headCover');
   break;
  case '7363':
   if(n===7)return at('throttle','head');
   if(n===18||n===19)return at('cams');
   if(n===22||n===27)return at('head','block');
   break;
  case '7368':
   if(n===7)return at('rods','crank');
   break;
  case '7379':
   // 14 also labels bolts around the crankcase split. Only the cylinder
   // flange pair attaches the cylinder block. 15 clamps the main bearings.
   if(n===14&&owner==='block')return at('block');
   if(n===15)return at('crank');
   break;
  case '7377':
   if(n===7)return at('coverR');
   break;

  // Intake, exhaust, cooling and lubrication.
  case '7309':
   if(n===6)return at('tank');
   break;
  case '7323':
   if(n===4||n===9)return at('airbox');
   break;
  case '7336':
   if(n===1)return at('headers','head');
   if(n===8)return at('headers');
   break;
  case '7338':
   if(n===1||n===11)return at('radiator');
   if(n===7||n===10)return at('coolant','radiator');
   break;
  case '7365':
   if(n===3)return at('coolant');
   break;
  case '7372':
   // One catalogue row covers both pumps. Only callout 20 holds the
   // water pump housing. Callout 4 belongs to the oil pump.
   if(n===20&&owner==='coolant')return at('coolant');
   break;
  case '7374':
   if(n===1||n===2)return at('sump');
   if(n===3)return at('oilFilter');
   break;

  // Drive, bearing retainers and foot controls.
  case '7371':
   if(n===14)return at('clutch');
   break;
  case '7378':
   if(n===2||n===7)return at('gearbox');
   break;
  case '7370':
   if(n===16)return at('selector');
   break;
  case '7369':
   if(n===1)return at('sprockets');
   break;
  case '7335':
   // The chain guard is part of the chain group. The front sprocket
   // cover is a separate catalogue detail.
   if(n===4)return at('chain');
   break;
  case '7333':
   if(n===10)return at('lever','pegL');
   break;
  case '7329':
   if(n===14)return at('pegR');
   break;
  case '7332':
   if(n===7)return at('stand');
   break;

  // Steering, suspension, axles and brakes. The clamps are shared
  // only with the fork leg on their side.
  case '7337':
   if(n===6||n===11)return at('yokes');
   if(n===13||n===18)return at('yokes',mate);
   break;
  case '7339':
   if(n===8)return at('frontAxle','forkR');
   break;
  case '7326':
   if(n===4)return at('shock');
   if(n===6)return at('shock','swingarm');
   break;
  case 'arm':
   if(n===8)return at('rearAxle');
   break;
  case '7322':
   // Only the six rotor bolts per side. Callout 14 is for the ABS ring.
   if(n===12)return at(owner);
   break;
  case '7355':
   if(n===8)return at(owner,mate);
   if(n===4||n===13||n===16)return at('lines');
   break;
  case '7354':
   if(n===5)return at('abs');
   break;
 }
 return [];
};
