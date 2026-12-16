
/* Shared visual interactions for GO Ride, GO Eat, GO Shop and GO Trip.
   Does not alter booking, cart, map or calculator logic. */
document.addEventListener("DOMContentLoaded",()=>{
 const progress=document.createElement("div");
 progress.id="dogo-scroll-progress";
 document.body.appendChild(progress);
 const header=document.querySelector("header");
 const update=()=>{
   const max=document.documentElement.scrollHeight-window.innerHeight;
   progress.style.width=(max>0?(window.scrollY/max)*100:0)+"%";
   if(header) header.classList.toggle("scrolled",window.scrollY>35);
 };
 window.addEventListener("scroll",update,{passive:true});update();

 const candidates=document.querySelectorAll(
  "main section, .card, .panel, .service-card, .product, .trip-section, .restaurant-card, .food-card, .destination-card, .booking-card"
 );
 candidates.forEach(el=>{
  if(!el.classList.contains("dogo-reveal")) el.classList.add("dogo-reveal");
 });
 if("IntersectionObserver" in window){
  const observer=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add("dogo-visible");observer.unobserve(entry.target);}
   });
  },{threshold:.08});
  candidates.forEach(el=>observer.observe(el));
 }else candidates.forEach(el=>el.classList.add("dogo-visible"));

 if(window.matchMedia("(hover:hover) and (pointer:fine)").matches){
  document.querySelectorAll(".card,.panel,.service-card,.product,.destination-card,.restaurant-card,.food-card").forEach(card=>{
   card.addEventListener("mousemove",e=>{
    const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    card.style.transform=`perspective(900px) rotateX(${(0.5-y)*3}deg) rotateY(${(x-0.5)*3}deg) translateY(-4px)`;
   });
   card.addEventListener("mouseleave",()=>{card.style.transform="";});
  });
 }
});
