/* Homepage-only interactions */
document.addEventListener("DOMContentLoaded",()=>{
 const track=document.getElementById("reviewTrack");
 const dots=[...document.querySelectorAll("#reviewDots button")];
 if(track&&dots.length){
  let index=0;
  const visible=()=>window.innerWidth<=700?1:window.innerWidth<=900?2:3;
  const max=()=>Math.max(0,track.children.length-visible());
  const go=n=>{index=Math.max(0,Math.min(n,max()));track.style.transform=`translateX(-${index*(100/visible())}%)`;dots.forEach((d,i)=>d.classList.toggle("selected",i===index));};
  document.getElementById("nextReview")?.addEventListener("click",()=>go(index>=max()?0:index+1));
  document.getElementById("prevReview")?.addEventListener("click",()=>go(index<=0?max():index-1));
  dots.forEach((d,i)=>d.addEventListener("click",()=>go(Math.min(i,max()))));
  window.addEventListener("resize",()=>go(index));go(0);
  let startX=0;track.addEventListener("touchstart",e=>startX=e.touches[0].clientX,{passive:true});
  track.addEventListener("touchend",e=>{const delta=e.changedTouches[0].clientX-startX;if(Math.abs(delta)>45)go(index+(delta<0?1:-1));},{passive:true});
 }
 document.querySelectorAll(".faq-list details").forEach(detail=>detail.addEventListener("toggle",()=>{
  if(detail.open)document.querySelectorAll(".faq-list details").forEach(other=>{if(other!==detail)other.open=false});
 }));
 // Add a subtle pointer-responsive tilt to the central 3D illustration on fine-pointer devices.
 const orb=document.querySelector(".main-orb");
 if(orb&&matchMedia("(pointer:fine)").matches){
  const art=orb.closest(".hero-art");
  art.addEventListener("pointermove",e=>{const r=art.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5;const y=(e.clientY-r.top)/r.height-.5;orb.style.transform=`translateY(-5px) rotateX(${-y*12}deg) rotateY(${x*15}deg)`});
  art.addEventListener("pointerleave",()=>orb.style.transform="");
 }
});
