// Local zoom, including macOS precision trackpads (wheel with ctrlKey in
// Chromium/Firefox and cumulative gesture.scale in Safari).
function attachZoom(element,scale,{allowScroll=()=>false}={}){
  let native=false,previous=1,lastGesture=-Infinity;
  const controller=new AbortController();
  const on=(name,handler)=>element.addEventListener(name,handler,{passive:false,signal:controller.signal});
  function at(factor,e) {
    if(!Number.isFinite(factor)||factor<=0)return;
    const r=element.getBoundingClientRect();
    const x=Number.isFinite(e.clientX)&&e.clientX>=r.left&&e.clientX<=r.right?e.clientX-r.left:r.width/2;
    const y=Number.isFinite(e.clientY)&&e.clientY>=r.top&&e.clientY<=r.bottom?e.clientY-r.top:r.height/2;
    scale(factor,x-r.width/2,y-r.height/2);
  }
  on('wheel',e=>{
    const pinch=e.ctrlKey||e.metaKey;
    if(!pinch&&allowScroll())return;
    e.preventDefault();
    if(native||performance.now()-lastGesture<100)return;
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?element.clientHeight:1);
    if(dy)at(Math.exp(Math.max(-.48,Math.min(.48,-dy*(pinch?.010:.0022)))),e);
  });
  on('gesturestart',e=>{e.preventDefault();native=true;previous=e.scale||1});
  on('gesturechange',e=>{
    e.preventDefault();
    if(!native||!e.scale)return;
    at(e.scale/previous,e);previous=e.scale;
  });
  on('gestureend',e=>{e.preventDefault();native=false;lastGesture=performance.now()});
  return {destroy:()=>controller.abort(),inGesture:()=>native};
}
