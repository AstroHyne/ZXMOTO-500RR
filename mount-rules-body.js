// Only the joints separating whole workshop groups belong here. Each entry
// selects a catalogue callout; its occurrences keep their own site identities.
window.ZXMountRulesBody=(()=>{
 // Attachments released with the panel or accessory that carries them.
 // Leave the internal skin screws (7342/12, 7344/7), backing clips and the
 // inner stay bolts in place when taking the corresponding panel off.
 const own={
   7342:[7,9], 7344:[3,5,10],  // upper edge, right front tab and side boss
   7343:[1], 7345:[12],        // wing roots at the nose
   7359:[5,7], 7360:[10],      // lower panels to their stays
   7312:[2], 7346:[1], 7325:[1], 7349:[5], // mirrors, lamp, instruments, carrier
   7307:[2], 7316:[4,5], 7358:[6],         // tank front, seat trim and rider seat
   7319:[4], 7320:[4,5], 7348:[8],         // rear panels, centre bridge and light
   7310:[2], 7330:[9], 7331:[9],           // rider and passenger peg brackets
   7356:[4], 7375:[14,17], 7376:[4,7]      // harness ear, left cover, stator and rotor
 };
 // A shared fixing must be released only once, whichever part comes off first.
 const shared={
   7342:[11], 7344:[6],       // side panel to tank-side trim
   7343:[3], 7345:[5],        // outer wing feet to side panels
   7359:[1], 7360:[7],        // overlapping side and lower panels
   7313:[2], 7314:[3],        // nose to its carrier
   7307:[4], 7348:[6,12],     // front cover to trim, lamp supports to tail
   7324:[6], 7315:[4],        // handlebar clamp and mudguard to fork leg
   7331:[13]                  // silencer hanger to right passenger peg bracket
 };
 return ({plate,owner,mate,items,detached})=>{
   if(detached)return [];
   // Body stacks put the screw or push pin first. The washers, elastomers
   // and captive nuts in the same stack are not additional prerequisites.
   const [num,kind]=items[0];
   if(!['screw','bolt','rivet'].includes(kind))return [];
   if(plate==='7313'&&num===9)return [{index:0,ids:['screen']}];
   if(own[plate]?.includes(num))return [{index:0,ids:[owner]}];
   if(!shared[plate]?.includes(num))return [];
   // 7360/7 is also used on a rear stay. Only its two seam locations
   // have a side panel as the mating part.
   const ids=mate&&mate!=='frame'?[owner,mate]:[owner];
   return [{index:0,ids}];
 };
})();
