import {publicData,mediaUrls,publicComments,submitFeedback} from "./supa";
export function mountPublic(){
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let data,filter="Semua",search="",detailObserver=null,viewer=null,viewerProject=null,viewerIndex=0,viewerSource=null;
function art(){let i=new Image();i.onload=()=>{document.documentElement.style.setProperty("--concept-image","url('/static/concepts.png')");document.body.classList.add("has-art")};i.src="/static/concepts.png"}
function photo(id,alt="Karya desain"){
 if(/^demo:[0-5]$/.test(id??""))return '<div role="img" aria-label="'+esc(alt)+'" class="concept art-'+id.slice(5)+'"><span class="concept-mark">OV.</span></div>';
 const u=mediaUrls.get(id);
 return u?'<img src="'+esc(u)+'" alt="'+esc(alt)+'" loading="lazy">':'<div class="concept"><span class="concept-mark">OV.</span></div>';
}
function socials(s){let a=[];if(/^[1-9]\d{7,14}$/.test(s.whatsapp)&&s.show_whatsapp!==false)a.push({name:"WhatsApp",icon:"WA",link:"https://wa.me/"+s.whatsapp+"?text="+encodeURIComponent(s.wa_message||"")});if(/^https:\/\/instagram\.com\/[A-Za-z0-9_.-]+\/$/.test(s.instagram)&&s.show_instagram!==false)a.push({name:"Instagram",icon:"IG",link:s.instagram});if(/^https:\/\/behance\.net\/[A-Za-z0-9_.-]+\/$/.test(s.behance)&&s.show_behance!==false)a.push({name:"Behance",icon:"Bē",link:s.behance});return a}
function showProjects(){let list=data.projects.filter(p=>(filter==="Semua"||p.category===filter)&&(!search||[p.title,p.category,p.description].join(" ").toLowerCase().includes(search.toLowerCase())));$("#project-count").textContent=list.length+" karya";$("#filters").innerHTML=["Semua",...data.categories].map(c=>'<button type="button" class="filter '+(filter===c?"active":"")+'" data-category="'+esc(c)+'" aria-pressed="'+(filter===c)+'">'+esc(c)+'</button>').join("");$("#projects").innerHTML=list.length?list.map(p=>'<button class="project-card" data-id="'+esc(p.id)+'"><div class="project-cover">'+photo(p.images[0],p.title)+'</div><div class="project-name">'+esc(p.title)+'</div><div class="project-meta">'+esc(p.category)+(p.id.startsWith("sample-")?'<span class="tag">Contoh konsep</span>':"")+'</div></button>').join(""):'<div class="empty">Belum ada karya yang cocok.</div>';$("#filters").querySelectorAll("button").forEach(b=>b.onclick=()=>{filter=b.dataset.category;showProjects()});$("#projects").querySelectorAll("button").forEach(b=>b.onclick=()=>openProject(b.dataset.id))}
// Native branded cursor; use the current uploaded logo, preserve precise click hotspot.
function installBrandCursor(settings){
 if(!window.matchMedia("(hover: hover) and (pointer: fine)").matches)return;
 const root=document.documentElement;
 let loadedLogo=null;
 function renderCursor(interactive){
  const canvas=document.createElement("canvas");canvas.width=36;canvas.height=36;
  const ctx=canvas.getContext("2d");if(!ctx)return "";
  // A small arrow still marks the exact clickable pixel.
  ctx.beginPath();ctx.moveTo(2,2);ctx.lineTo(2,19);ctx.lineTo(7,14);ctx.lineTo(12,16);ctx.closePath();
  ctx.fillStyle=interactive?"#F5F2E9":"#14213D";ctx.fill();ctx.strokeStyle=interactive?"#14213D":"#F5F2E9";ctx.lineWidth=1.5;ctx.lineJoin="round";ctx.stroke();
  ctx.save();ctx.beginPath();ctx.roundRect(10,9,25,25,6);ctx.clip();
  ctx.fillStyle="#14213D";ctx.fillRect(10,9,25,25);
  if(loadedLogo){
   const scale=Math.min(23/loadedLogo.naturalWidth,23/loadedLogo.naturalHeight);
   const w=loadedLogo.naturalWidth*scale,h=loadedLogo.naturalHeight*scale;
   ctx.drawImage(loadedLogo,10+(25-w)/2,9+(25-h)/2,w,h);
  }else{
   ctx.fillStyle="#F5F2E9";ctx.font="bold 12px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("OV.",22.5,22);
  }
  ctx.restore();ctx.beginPath();ctx.roundRect(10.5,9.5,24,24,6);ctx.strokeStyle="#F5F2E9";ctx.lineWidth=1;ctx.stroke();
  return canvas.toDataURL("image/png");
 }
 function setCursors(){
  try{
   const normal=renderCursor(false),action=renderCursor(true);
   if(normal&&action){root.style.setProperty("--ov-cursor",'url("'+normal+'") 2 2, auto');root.style.setProperty("--ov-cursor-action",'url("'+action+'") 2 2, pointer');}
  }catch(e){if(loadedLogo){loadedLogo=null;setCursors()}}
 }
 setCursors();
 const url=mediaUrls.get(settings.logo);
 if(url){
  const img=new Image();img.crossOrigin="anonymous";
  img.onload=()=>{if(img.naturalWidth&&img.naturalHeight){loadedLogo=img;setCursors()}};
  img.onerror=()=>{};img.src=url;
 }
}
function revealDetailImages(dialog){
 detailObserver?.disconnect();
 const tiles=dialog.querySelectorAll(".detail-image");
 if(!("IntersectionObserver" in window)||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   entry.target.classList.add("detail-reveal");observer.unobserve(entry.target);
  }
 },{root:dialog,threshold:0.03});
 detailObserver=observer;tiles.forEach(tile=>observer.observe(tile));
}
function ensureViewer(){
 if(viewer)return viewer;
 viewer=document.createElement("dialog");viewer.className="ov-viewer";
 viewer.setAttribute("aria-label","Pratinjau gambar karya");
 viewer.innerHTML='<div class="ov-viewer-top"><strong id="ov-viewer-title"></strong><button type="button" class="icon-btn" id="ov-viewer-close" aria-label="Tutup pratinjau">×</button></div><div class="ov-viewer-stage" id="ov-viewer-stage"></div><div class="ov-viewer-nav"><button type="button" class="button outline" id="ov-viewer-prev" aria-label="Gambar sebelumnya">←</button><span id="ov-viewer-count" aria-live="polite"></span><button type="button" class="button outline" id="ov-viewer-next" aria-label="Gambar berikutnya">→</button></div>';
 document.body.appendChild(viewer);
 viewer.querySelector("#ov-viewer-close").onclick=()=>viewer.close();
 viewer.querySelector("#ov-viewer-prev").onclick=()=>stepViewer(-1);
 viewer.querySelector("#ov-viewer-next").onclick=()=>stepViewer(1);
 viewer.addEventListener("click",e=>{if(e.target===viewer)viewer.close()});
 viewer.addEventListener("keydown",e=>{
  if(e.key==="ArrowLeft"){e.preventDefault();stepViewer(-1)}
  if(e.key==="ArrowRight"){e.preventDefault();stepViewer(1)}
 });
 viewer.addEventListener("close",()=>{
  viewer.querySelector("#ov-viewer-stage").replaceChildren();
  if(viewerSource?.isConnected)viewerSource.focus({preventScroll:true});
  viewerSource=null;viewerProject=null;
 });
 return viewer;
}
function drawViewer(){
 if(!viewerProject)return;
 const images=viewerProject.images||[],total=images.length;
 viewer.querySelector("#ov-viewer-title").textContent=viewerProject.title;
 viewer.querySelector("#ov-viewer-count").textContent=(viewerIndex+1)+" / "+total;
 const prev=viewer.querySelector("#ov-viewer-prev"),next=viewer.querySelector("#ov-viewer-next");
 prev.hidden=next.hidden=total<2;
 prev.disabled=viewerIndex===0;next.disabled=viewerIndex>=total-1;
 const stage=viewer.querySelector("#ov-viewer-stage");
 stage.innerHTML='<div class="ov-viewer-photo">'+photo(images[viewerIndex],viewerProject.title+" — gambar "+(viewerIndex+1))+'</div>';
 stage.querySelector("img")?.setAttribute("loading","eager");
 stage.scrollTop=0;stage.scrollLeft=0;
}
function stepViewer(amount){
 if(!viewerProject)return;
 const target=viewerIndex+amount;
 if(target<0||target>=viewerProject.images.length)return;
 viewerIndex=target;drawViewer();
}
function openViewer(project,index,source){
 ensureViewer();viewerProject=project;viewerIndex=index;viewerSource=source;drawViewer();
 if(!viewer.open)viewer.showModal();
 viewer.querySelector("#ov-viewer-close").focus();
}
function openProject(id){
 const p=data.projects.find(x=>x.id===id);if(!p)return;
 const dialog=$("#detail");$("#detail-title").textContent=p.title;
 const wa=socials(data.settings).find(x=>x.name==="WhatsApp");
 const others=data.projects.filter(x=>x.id!==p.id).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)).slice(0,3);
 const gallery=(p.images||[]).map((x,i)=>'<button type="button" class="detail-image" data-gallery-index="'+i+'" aria-label="Perbesar gambar '+(i+1)+'">'+photo(x,p.title+" — gambar "+(i+1))+'<span class="detail-zoom" aria-hidden="true">⤢</span></button>').join("");
 const related=others.length?'<section style="border-top:1px solid #ddd;margin-top:32px;padding-top:24px"><h3 style="font-size:23px;margin:0 0 18px">Karya lainnya</h3><div class="project-grid" style="gap:14px">'+others.map(x=>'<button class="project-card" type="button" data-related="'+esc(x.id)+'"><div class="project-cover">'+photo(x.images[0],x.title)+'</div><div class="project-name" style="font-size:15px">'+esc(x.title)+'</div><div class="project-meta">'+esc(x.category)+'</div></button>').join("")+'</div></section>':"";
 $("#detail-body").innerHTML='<div class="detail-content"><p class="eyebrow">'+esc(p.category)+(p.id.startsWith("sample-")?' · CONTOH KONSEP':'')+'</p><h2>'+esc(p.title)+'</h2><p>'+esc(p.description)+'</p>'+((p.images||[]).length>1?'<p style="font-size:14px;color:#666">'+p.images.length+' gambar dalam proyek ini</p>':"")+gallery+(wa?'<a class="button primary" target="_blank" rel="noopener noreferrer" href="'+esc(wa.link)+'">Konsultasi desain via WhatsApp</a>':'')+related+'</div>';
 $("#detail-body").querySelectorAll("[data-related]").forEach(b=>b.onclick=()=>openProject(b.dataset.related));
 dialog.querySelectorAll("[data-gallery-index]").forEach(b=>b.onclick=()=>openViewer(p,Number(b.dataset.galleryIndex),b));
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;revealDetailImages(dialog);
}
// Scroll reveal for dynamically loaded content, including browsers without CSS view timelines.
function revealOnView(elements){
 if(!("IntersectionObserver" in window)||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add("ov-rise");observer.unobserve(entry.target)}
 },{threshold:.08});
 elements.forEach(el=>observer.observe(el));
}
function renderServices(settings){
 const services=String(settings.services||"").split("\n").map(x=>x.trim()).filter(Boolean);
 const descriptions={
  "desain jersey & sportswear":"Konsep visual jersey, kombinasi warna, pola grafis, dan identitas tim.",
  "brand identity & logo":"Eksplorasi logo dan identitas visual yang konsisten dengan karakter brand.",
  "apparel & streetwear":"Desain grafis untuk pakaian, koleksi apparel, dan kebutuhan streetwear.",
  "poster, brosur & media promosi":"Tata letak dan visual untuk materi promosi, acara, serta kampanye."
 };
 const wa=socials(settings).find(x=>x.name==="WhatsApp");
 $("#service-list").innerHTML=services.map((name,i)=>{
  const description=descriptions[name.toLowerCase()];
  const link=wa?"https://wa.me/"+settings.whatsapp+"?text="+encodeURIComponent((settings.wa_message||"Halo ONEVIT STUDIO, saya ingin berkonsultasi.")+"\nLayanan: "+name):"#contact";
  const target=wa?' target="_blank" rel="noopener noreferrer"':"";
  return '<details class="service-line" name="ov-services" style="--ov-delay:'+Math.min(i*45,180)+'ms"><summary><span>'+esc(name)+'</span><span class="service-plus" aria-hidden="true">+</span></summary><div class="service-body">'+(description?'<p>'+esc(description)+'</p>':'')+'<a class="service-inquiry" href="'+esc(link)+'"'+target+'>Konsultasikan layanan ini <span aria-hidden="true">↗</span></a></div></details>';
 }).join("");
 revealOnView([...$("#service-list").querySelectorAll(".service-line")]);
}
function render(){let s=data.settings;installBrandCursor(s);document.title=s.brand+" — Portfolio";$("#brand").innerHTML=(s.logo?photo(s.logo,"Logo"):'<span class="brandmark">O<span>.</span></span>')+'<span>'+esc(s.brand)+'</span>';$("#headline").textContent=s.headline;$("#tagline").textContent=s.tagline;$("#about-text").textContent=s.about;
 const aboutVisual=$("#about .studio-icon");
 const aboutId=s.about_image;
 const aboutUrl=mediaUrls.get(aboutId);
 const fallback=data.projects.find(x=>x.featured)||data.projects[0];
 if(aboutVisual){
   const selected=aboutUrl?aboutId:fallback?.images?.[0];
   if(selected){
     aboutVisual.innerHTML=photo(selected,"Visual studio "+s.brand);
     Object.assign(aboutVisual.style,{background:"#f5f5f5",border:"1px solid #e7e7e7",padding:"0",overflow:"hidden",minHeight:"220px"});
     const content=aboutVisual.firstElementChild;
     if(content){
       if(content.tagName==="IMG")Object.assign(content.style,{width:"100%",height:"auto",maxHeight:"380px",objectFit:"contain",display:"block"});
       else Object.assign(content.style,{width:"100%",minHeight:"0",aspectRatio:"2/1"});
     }
   }else{aboutVisual.hidden=true;$("#about").style.gridTemplateColumns="1fr"}
 }
 $("#footer-brand").textContent="© "+s.brand+" 2025";renderServices(s);let first=data.projects.find(x=>x.featured)||data.projects[0];if(first)$("#hero-image").innerHTML=photo(first.images[0],first.title)+'<span class="hero-caption">KARYA UNGGULAN</span>';else {"use strict";$("#hero-image").innerHTML='<div class="studio-icon" style="width:100%">OV<span>.</span></div>'}let social=socials(s);$("#socials").innerHTML=social.length?social.map(x=>'<a class="social-link" href="'+esc(x.link)+'" target="_blank" rel="noopener noreferrer"><span class="social-icon">'+x.icon+'</span>'+x.name+'</a>').join(""):'<p>Kontak studio akan ditampilkan setelah diatur oleh admin.</p>';let wa=social.find(x=>x.name==="WhatsApp");if(wa){$("#floating-wa").href=wa.link;$("#floating-wa").hidden=false}showProjects()}
function mountFeedback(){
 const form=$("#feedback-form"), list=$("#feedback-comments"), more=$("#feedback-more"), button=$("#feedback-submit"), result=$("#feedback-result");
 let page=0,busy=false;
 const date=v=>new Date(v).toLocaleDateString("id-ID",{dateStyle:"medium",timeZone:"Asia/Jakarta"});
 async function loadMore(){
   if(busy)return;
   busy=true;more.disabled=true;
   try{
     const rows=await publicComments(page);
     const markup=rows.map((r,i)=>{
       const initials=String(r.name||"").trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]||"").join("").toUpperCase();
       return '<article class="ov-comment" style="--ov-delay:'+Math.min(i*45,180)+'ms"><div class="ov-comment-head"><span class="ov-comment-avatar" aria-hidden="true">'+esc(initials||"O")+'</span><div><strong>'+esc(r.name)+'</strong><time class="help" datetime="'+esc(r.created_at)+'">'+esc(date(r.created_at))+'</time></div></div><div class="ov-comment-message">'+esc(r.message)+'</div></article>';
     }).join("");
     if(page===0)list.innerHTML=markup||'<p class="muted">Belum ada komentar. Jadilah yang pertama!</p>';
     else list.insertAdjacentHTML("beforeend",markup);
     revealOnView([...list.querySelectorAll(".ov-comment:not(.ov-rise)")]);
     page++;more.hidden=rows.length<10;
   }catch(e){
     if(page===0)list.textContent="Komentar belum dapat dimuat.";
     else list.insertAdjacentHTML("beforeend",'<p class="help">Komentar tambahan belum dapat dimuat. Coba lagi.</p>');
     more.hidden=false;more.textContent="Coba lagi";
   }finally{busy=false;more.disabled=false}
 }
 more.onclick=()=>{more.textContent="Lihat komentar lainnya";loadMore()};
 const setMode=()=>{const suggestion=form.elements.kind.value==="suggestion";button.textContent=suggestion?"Kirim saran":"Kirim komentar";$("#feedback-note").textContent=suggestion?"Saran hanya dapat dibaca oleh admin studio. Jangan tulis data pribadi.":"Nama dan komentar akan tampil setelah disetujui admin. Jangan tulis data pribadi."};
 form.elements.kind.onchange=setMode;
 form.onsubmit=async e=>{
   e.preventDefault();if(button.disabled)return;
   const fields=Object.fromEntries(new FormData(form));
   if(fields.website)return;
   button.disabled=true;result.hidden=true;
   try{
     await submitFeedback(fields);
     result.style.color="#275a14";result.textContent=fields.kind==="suggestion"?"Terima kasih! Saran kamu sudah diterima studio.":"Terima kasih! Komentar kamu menunggu persetujuan admin.";
     form.reset();setMode();
   }catch(err){result.style.color="#a92828";result.textContent="Pesan belum terkirim. "+(err.message.includes("Pesan yang sama")||err.message.includes("Terlalu banyak pesan")?err.message:"Periksa isian atau coba lagi sebentar.")}
   finally{button.disabled=false;result.hidden=false}
 };
 loadMore();
}
mountFeedback();
$("#detail").addEventListener("close",()=>{detailObserver?.disconnect();detailObserver=null});
art();$("#search").addEventListener("input",e=>{search=e.target.value;if(data)showProjects()});$("#close-detail").onclick=()=>$("#detail").close();$("#detail").onclick=e=>{if(e.target===$("#detail"))$("#detail").close()};publicData().then(d=>{data=d;render();if(d.setup){$("#notice").textContent="Mode contoh — hubungkan Supabase untuk mengelola karya.";$("#notice").hidden=false;}}).catch(e=>{$("#notice").textContent=e.message;$("#notice").hidden=false});

}
