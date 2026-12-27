// Both side views use the twin-arm rear assembly and a separate red bodywork layer.
window.motorView = (side, xray=false) => {
  const left=side==='left';
  const cut = left ? 'M0 0H840V249L695 225L643 197L581 209L527 227L481 251L462 272L453 294L458 343L455 357L460 384L548 425V449L416 461V560H0Z'
    : 'M0 0H840V560H425V457L283 440V435L306 420L358 392L386 369L383 342L391 322L409 305L389 273L337 241L284 223L205 199L108 160H0Z';
  const rear = left ? 'M470 200L565 215L663 182L840 216V560H416V460L496 417L446 389L441 365L452 314L430 270Z'
    : 'M413 284L395 311L388 370L307 423L425 457V560H0V148L130 171L232 201L325 208Z';
  const onlyMech = left ? 'M0 0H241L270 188L191 365L273 415L236 505H0Z M459 302L505 242L609 202L840 180V560H500L475 401Z'
    : 'M0 185L230 195L346 244L386 335L366 415L311 490H0Z M592 0H840V560H577L585 332L550 204Z';
  return `<svg class="machine" width="840" height="560" viewBox="0 0 840 560" aria-label="熔岩红 500RR 双摇臂版${left?'左':'右'}侧组合示意" role="img">
   <defs><clipPath id="paint"><path d="${cut}"/></clipPath><clipPath id="metal"><path d="${rear}"/></clipPath>
   <clipPath id="hardware"><path d="${onlyMech}"/></clipPath></defs>
   <g id="outerShell">
    <image href="${media('assets/bike/body-'+side+'.png')}"  width="840" height="560" clip-path="url(#metal)"/>
    <image href="${media('assets/bike/panels-'+side+'.png')}"  width="840" height="560" clip-path="url(#paint)"/>
   </g>
   ${xray?`<g clip-path="url(#hardware)" opacity=".42"><use href="#outerShell"/></g>
   <g transform="${left?'':'translate(840 0) scale(-1 1)'}">${insideMachine()}</g>`:''}
  </svg>`;
};
function insideMachine() {
  const rep=(n,f)=> Array.from({length:n},(_,i)=>f(i)).join('');
  const bolt=(x,y,r=3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#cfd4d6" stroke="#444b54" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${r/2.3}" fill="#48525b"/>`;
  function gear(x,y,r,teeth) {
    return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="url(#alloy)" stroke="#393f48" stroke-width="3" />
     ${rep(teeth,i=>`<path d="M-2 ${r-1}v4h4v-4" fill="#424953" transform="rotate(${360*i/teeth})"/>`)}
     <circle r="${r*.77}" fill="#454d57" stroke="#272e34"/>${rep(6,i=>`<rect x="-2" width="4" height="${r*.8}" fill="#b3b8be" transform="rotate(${60*i})"/>`)}
     ${bolt(0,0,r*.34)}</g>`;
  }
  return `<defs>
   <linearGradient id="alloy" x1="0" y1=".2" x2=".9" y2=".6"><stop stop-color="#59616a"/><stop offset=".22" stop-color="#e4e8eb"/><stop offset=".56" stop-color="#808a93"/><stop offset=".73" stop-color="#d3d8df"/><stop offset="1" stop-color="#636b77"/></linearGradient>
   <linearGradient id="block" x1="0" y1="0" x2=".4" y2="1"><stop stop-color="#7d8891"/><stop offset=".4" stop-color="#414751"/><stop offset=".56" stop-color="#626b75"/><stop offset="1" stop-color="#22282f"/></linearGradient>
   <linearGradient id="bronze"><stop stop-color="#5e3829"/><stop offset=".36" stop-color="#c77f4e"/><stop offset=".6" stop-color="#e6c5a2"/><stop offset=".94" stop-color="#775039"/></linearGradient>
   <pattern id="fins" patternUnits="userSpaceOnUse" width="5" height="4"><rect width="5" height="4" fill="#45505b"/><path d="M0 1h5M2 0v4" stroke="#afbbc4" stroke-width=".65"/></pattern></defs>
   <g stroke-linejoin="round" stroke-linecap="round">
   <path d="M250 171L425 245L462 350L484 260L672 141M473 291L594 202L612 170L684 137M260 177L396 198L474 259" fill="none" stroke="#2f363d" stroke-width="12"/>
   <path d="M250 169L425 242L462 347L484 257L672 138M473 288L594 199L612 167L684 134" fill="none" stroke="#707981" stroke-width="3"/>
   <g transform="translate(267 225) rotate(-16)"><rect x="-14" width="31" height="124" rx="3" fill="url(#alloy)" stroke="#424952" stroke-width="2"/><rect x="-13" y="10" width="28" height="100" fill="url(#fins)"/><path d="M7 4 Q29 -2 43 32M10 118Q35 127 42 106" stroke="#305c7a" stroke-width="9" fill="none"/></g>
   <path d="M320 268 Q270 264 296 335 T359 399 L526 418" stroke="#513f36" stroke-width="19" fill="none"/>
   <path d="M320 268 Q270 264 296 335 T359 399 L526 418" stroke="url(#bronze)" stroke-width="15" fill="none"/>
   <path d="M329 310Q327 287 362 286L440 285Q469 289 468 342L459 375L420 384L412 404H351L345 380Q312 365 329 310Z" fill="url(#block)" stroke="#29313a" stroke-width="3"/>
   <g transform="rotate(-22 376 337)">
     <path d="M337 228H412V311H337Z" fill="url(#alloy)" stroke="#333943" stroke-width="3"/>
     <rect x="347" y="230" width="54" height="83" fill="#303843" stroke="#ccc" stroke-width="1.5"/>
     <rect x="347" y="233" width="54" height="24" fill="#b2432d"/>
     <rect x="348" y="257" width="52" height="29" rx="2" fill="url(#alloy)" stroke="#212631"/>
     <path d="M349 261H399M349 265H399M349 269H399" stroke="#353e45" stroke-width="2"/>
     <path d="M374 277L387 324" stroke="#272f37" stroke-width="15"/><path d="M374 277L387 324" stroke="url(#alloy)" stroke-width="11"/>
     ${bolt(374,277,7)}
     <rect x="327" y="202" width="95" height="36" rx="6" fill="url(#block)" stroke="#2a3039" stroke-width="2"/>
     ${gear(350,213,14,17)}${gear(398,213,14,17)}
     <path d="M349 218l11 22m-7 4 14-7m32-19-11 22m-7-3 14 7" fill="none" stroke="#bec8d2" stroke-width="5"/>
     <path d="M374 213V236" stroke="#f6ebd4" stroke-width="7"/>
     ${rep(7,i=>`<path d="M334 ${244+i*8}h10 M405 ${244+i*8}h11" stroke="#383f48" stroke-width="3"/>`)}
     <ellipse cx="374" cy="338" rx="40" ry="40" fill="url(#alloy)" stroke="#322b28" stroke-width="3"/>
     <circle cx="374" cy="338" r="32" fill="url(#block)"/>
     <path d="M356 364Q344 347 357 338L379 318Q395 309 399 325L387 355Q379 368 356 364Z" fill="url(#bronze)"/>
     ${bolt(387,324,8)}${bolt(374,338,9)}
     ${rep(8,i=>bolt(374+36*Math.sin(i*Math.PI/4),338+36*Math.cos(i*Math.PI/4),2.2))}
   </g>
   <path d="M380 160H459L450 193H402L380 189Z" fill="url(#block)" stroke="#202427" stroke-width="3"/>
   <path d="M429 193L396 248" stroke="#343b43" stroke-width="21"/><path d="M429 193L396 248" stroke="url(#alloy)" stroke-width="14"/>
   <path d="M403 225L417 232M408 218L421 225" stroke="#252b31" stroke-width="3"/>
   <path d="M361 161Q401 122 444 163L427 174L374 172Z" fill="#d34d42" opacity=".68"/>
   ${gear(426,312,22,23)}${gear(450,350,18,19)}
   <g transform="translate(518 210) rotate(-8)"><rect width="53" height="38" fill="url(#block)" stroke="#333c48" stroke-width="2" rx="2"/><path d="M-1 8H54M9 1H17" stroke="#e35046" stroke-width="4"/><path d="M44 1H49" stroke="#293037" stroke-width="3"/><path d="M12 17V27M7 22H17M36 22H45" stroke="white" stroke-width="2"/></g>
   <g transform="translate(482 256) rotate(-53)"><rect width="15" height="80" rx="5" fill="url(#alloy)" stroke="#2e3743" stroke-width="2"/>${rep(8,i=>`<path d="M-6 ${i*7+6}l27 4" stroke="#3b2425" stroke-width="6"/><path d="M-6 ${i*7+5}l27 4" stroke="#d83d37" stroke-width="3.5"/>`)}</g>
   <path d="M474 349L679 382" stroke="#262d34" stroke-width="23"/><path d="M474 345L679 378" stroke="#717982" stroke-width="4"/>
   ${bolt(475,349,11)}${bolt(679,382,12)}</g>`;
}
