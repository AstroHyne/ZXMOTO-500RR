// Screen coordinates in, button centres out, in the original fastener order.
// Work in button diameters to keep the same clearances on touch screens.
window.ZXMountLayout=function(anchors,width,height,spacing=36){
 const n=anchors.length;
 if(!n)return [];
 const W=width/spacing,H=height/spacing;
 let cx=0,cy=0;
 const points=anchors.map(({x,y})=>{
   x/=spacing;y/=spacing;cx+=x/n;cy+=y/n;
   return {x,y};
 });
 const bound=p=>{
   p.x=Math.max(.5,Math.min(W-.5,p.x));
   p.y=Math.max(.5,Math.min(H-.5,p.y));
 };
 const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 // Fan away from the group, with more weight on nearby neighbours. A
 // small, deterministic bias breaks ties where two sides project together.
 const buttons=points.map((a,i)=>{
   const scale=Math.sqrt(.25+(a.x-cx)**2+(a.y-cy)**2),angle=i*2.4-.82;
   let u=(a.x-cx)/scale+.12*Math.cos(angle),v=(a.y-cy)/scale+.12*Math.sin(angle);
   for(const b of points){
     const d=.4+dist2(a,b),w=1.5/(d*Math.sqrt(d));
     u+=(a.x-b.x)*w;v+=(a.y-b.y)*w;
   }
   u+=2*(Math.max(0,1.4-a.x)-Math.max(0,1.4-W+a.x));
   v+=2*(Math.max(0,1.4-a.y)-Math.max(0,1.4-H+a.y));
   const k=.89/(Math.sqrt(u*u+v*v)||1);
   return {x:a.x+u*k,y:a.y+v*k};
 });
 // Keep holes visible first, then prioritise separate hit targets if
 // there is very little space. Most frames need only one or two passes.
 for(let pass=0;pass<30;pass++){
   let moved=false;
   for(let i=0;i<n;i++){
     const p=buttons[i];
     if(pass<12)for(const a of points){
       const r=a===points[i] ? .79 : .64,d=dist2(a,p);
       if(d>=r*r)continue;
       if(d<1e-10)p.x+=r;
       else{
         const k=r/Math.sqrt(d)-1;
         p.x+=(p.x-a.x)*k;p.y+=(p.y-a.y)*k;
       }
       moved=true;
     }
     bound(p);
     for(let j=0;j<i;j++){
       const q=buttons[j],d=dist2(p,q);
       if(d>=1.01**2)continue;
       const k=.5*(1.02/Math.sqrt(d||1)-1);
       const dx=d<1e-10 ? .36 : (p.x-q.x)*k,dy=d<1e-10 ? .36 : (p.y-q.y)*k;
       p.x+=dx;p.y+=dy;q.x-=dx;q.y-=dy;
       bound(q);bound(p);moved=true;
     }
   }
   if(!moved)break;
 }
 // Coincident anchors at a corner can trap the relaxation against two
 // edges. A regular grid is a last resort for these dense projections.
 if(buttons.some((p,i)=>buttons.some((q,j)=>j<i&&dist2(p,q)<1))){
   const slots=[];
   for(let y=.5+(H%1)/2;y<H;y++)for(let x=.5+(W%1)/2;x<W;x++){
     const slot={x,y};
     slot.penalty=points.some(a=>dist2(slot,a)<.4)?8:0;
     slots.push(slot);
   }
   for(const p of buttons){
     if(!slots.length)break;
     let best=0,score=Infinity;
     for(let j=0;j<slots.length;j++){
       const s=dist2(p,slots[j])+slots[j].penalty;
       if(s<score){score=s;best=j}
     }
     const [q]=slots.splice(best,1);p.x=q.x;p.y=q.y;
   }
 }
 // If a marker still covers a hole, search for a nearby open spot.
 // Prefer a short leader and keep it on the same side of the bolt.
 for(const [i,p] of buttons.entries()){
   if(!points.some(a=>dist2(a,p)<.58**2))continue;
   const a=points[i],angle=Math.atan2(p.y-a.y,p.x-a.x);
   let best=p,cost=Infinity;
   for(let r=.89;r<4.1&&(r-.89)**2<=cost;r+=.32){
     for(let j=0;j<32;j++){
       const t=angle+j*Math.PI/16;
       const q={x:a.x+r*Math.cos(t),y:a.y+r*Math.sin(t)};
       bound(q);
       if(points.some(b=>dist2(b,q)<.62**2)||buttons.some(b=>p!==b&&dist2(b,q)<1.004**2))continue;
       const d=.5*dist2(p,q)+(r-.89)**2;
       if(d<cost){cost=d;best=q}
     }
   }
   buttons[i]=best;
 }
 // Uncross leader lines without changing the layout of the buttons.
 const side=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);
 for(let pass=0;pass<n;pass++){
   let changed=false;
   for(let i=0;i<n;i++)for(let j=0;j<i;j++){
     const a=points[i],b=points[j],p=buttons[i],q=buttons[j];
     if(side(a,p,b)*side(a,p,q)<0&&side(b,q,a)*side(b,q,p)<0){
       buttons[i]=q;buttons[j]=p;changed=true;
     }
   }
   if(!changed)break;
 }
 return buttons.map(p=>({x:p.x*spacing,y:p.y*spacing}));
};
