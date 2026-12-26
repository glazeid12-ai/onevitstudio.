import {publicData,mediaUrls,publicComments,submitFeedback} from "./supa";
export function mountPublic(){
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let data,filter="Semua",search="";
function art(){let i=new Image();i.onload=()=>{document.documentElement.style.setProperty("--concept-image","url('/static/concepts.png')");document.body.classList.add("has-art")};i.src="/static/concepts.png"}
function photo(id,alt="Karya desain"){
 if(/^demo:[0-5]$/.test(id??""))return '<div role="img" aria-label="'+esc(alt)+'" class="concept art-'+id.slice(5)+'"><span class="concept-mark">OV.</span></div>';
 const u=mediaUrls.get(id);
 return u?'<img src="'+esc(u)+'" alt="'+esc(alt)+'" loading="lazy">':'<div class="concept"><span class="concept-mark">OV.</span></div>';
}
function socials(s){let a=[];if(/^[1-9]\d{7,14}$/.test(s.whatsapp)&&s.show_whatsapp!==false)a.push({name:"WhatsApp",icon:"WA",link:"https://wa.me/"+s.whatsapp+"?text="+encodeURIComponent(s.wa_message||"")});if(/^https:\/\/instagram\.com\/[A-Za-z0-9_.-]+\/$/.test(s.instagram)&&s.show_instagram!==false)a.push({name:"Instagram",icon:"IG",link:s.instagram});if(/^https:\/\/behance\.net\/[A-Za-z0-9_.-]+\/$/.test(s.behance)&&s.show_behance!==false)a.push({name:"Behance",icon:"Bē",link:s.behance});return a}
function showProjects(){let list=data.projects.filter(p=>(filter==="Semua"||p.category===filter)&&(!search||[p.title,p.category,p.description].join(" ").toLowerCase().includes(search.toLowerCase())));$("#project-count").textContent=list.length+" karya";$("#filters").innerHTML=["Semua",...data.categories].map(c=>'<button type="button" class="filter '+(filter===c?"active":"")+'" data-category="'+esc(c)+'" aria-pressed="'+(filter===c)+'">'+esc(c)+'</button>').join("");$("#projects").innerHTML=list.length?list.map(p=>'<button class="project-card" data-id="'+esc(p.id)+'"><div class="project-cover">'+photo(p.images[0],p.title)+'</div><div class="project-name">'+esc(p.title)+'</div><div class="project-meta">'+esc(p.category)+(p.id.startsWith("sample-")?'<span class="tag">Contoh konsep</span>':"")+'</div></button>').join(""):'<div class="empty">Belum ada karya yang cocok.</div>';$("#filters").querySelectorAll("button").forEach(b=>b.onclick=()=>{filter=b.dataset.category;showProjects()});$("#projects").querySelectorAll("button").forEach(b=>b.onclick=()=>openProject(b.dataset.id))}
function openProject(id){
 const p=data.projects.find(x=>x.id===id);if(!p)return;
 const dialog=$("#detail");$("#detail-title").textContent=p.title;
 const wa=socials(data.settings).find(x=>x.name==="WhatsApp");
 const others=data.projects.filter(x=>x.id!==p.id).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)).slice(0,3);
 const gallery=(p.images||[]).map((x,i)=>'<div class="detail-image">'+photo(x,p.title+" — gambar "+(i+1))+'</div>').join("");
 const related=others.length?'<section style="border-top:1px solid #ddd;margin-top:32px;padding-top:24px"><h3 style="font-size:23px;margin:0 0 18px">Karya lainnya</h3><div class="project-grid" style="gap:14px">'+others.map(x=>'<button class="project-card" type="button" data-related="'+esc(x.id)+'"><div class="project-cover">'+photo(x.images[0],x.title)+'</div><div class="project-name" style="font-size:15px">'+esc(x.title)+'</div><div class="project-meta">'+esc(x.category)+'</div></button>').join("")+'</div></section>':"";
 $("#detail-body").innerHTML='<div class="detail-content"><p class="eyebrow">'+esc(p.category)+(p.id.startsWith("sample-")?' · CONTOH KONSEP':'')+'</p><h2>'+esc(p.title)+'</h2><p>'+esc(p.description)+'</p>'+((p.images||[]).length>1?'<p style="font-size:14px;color:#666">'+p.images.length+' gambar dalam proyek ini</p>':"")+gallery+(wa?'<a class="button primary" target="_blank" rel="noopener noreferrer" href="'+esc(wa.link)+'">Konsultasi desain via WhatsApp</a>':'')+related+'</div>';
 $("#detail-body").querySelectorAll("[data-related]").forEach(b=>b.onclick=()=>openProject(b.dataset.related));
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function render(){let s=data.settings;document.title=s.brand+" — Portfolio";$("#brand").innerHTML=(s.logo?photo(s.logo,"Logo"):'<span class="brandmark">O<span>.</span></span>')+'<span>'+esc(s.brand)+'</span>';$("#headline").textContent=s.headline;$("#tagline").textContent=s.tagline;$("#about-text").textContent=s.about;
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
 $("#footer-brand").textContent="© "+s.brand+" 2025";$("#service-list").innerHTML=s.services.split("\n").filter(Boolean).map(x=>'<div class="service-line">'+esc(x)+'</div>').join("");let first=data.projects.find(x=>x.featured)||data.projects[0];if(first)$("#hero-image").innerHTML=photo(first.images[0],first.title)+'<span class="hero-caption">KARYA UNGGULAN</span>';else {"use strict";$("#hero-image").innerHTML='<div class="studio-icon" style="width:100%">OV<span>.</span></div>'}let social=socials(s);$("#socials").innerHTML=social.length?social.map(x=>'<a class="social-link" href="'+esc(x.link)+'" target="_blank" rel="noopener noreferrer"><span class="social-icon">'+x.icon+'</span>'+x.name+'</a>').join(""):'<p>Kontak studio akan ditampilkan setelah diatur oleh admin.</p>';let wa=social.find(x=>x.name==="WhatsApp");if(wa){$("#floating-wa").href=wa.link;$("#floating-wa").hidden=false}showProjects()}
function mountFeedback(){
 const form=$("#feedback-form"), list=$("#feedback-comments"), more=$("#feedback-more"), button=$("#feedback-submit"), result=$("#feedback-result");
 let page=0,busy=false;
 const date=v=>new Date(v).toLocaleDateString("id-ID",{dateStyle:"medium",timeZone:"Asia/Jakarta"});
 async function loadMore(){
   if(busy)return;
   busy=true;more.disabled=true;
   try{
     const rows=await publicComments(page);
     const markup=rows.map(r=>'<article style="padding:17px 0;border-top:1px solid #e7e7e7;overflow-wrap:anywhere"><strong>'+esc(r.name)+'</strong><time class="help" style="display:block;margin-top:5px" datetime="'+esc(r.created_at)+'">'+esc(date(r.created_at))+'</time><div style="white-space:pre-wrap;line-height:1.6;margin-top:10px">'+esc(r.message)+'</div></article>').join("");
     if(page===0)list.innerHTML=markup||'<p class="muted">Belum ada komentar. Jadilah yang pertama!</p>';
     else list.insertAdjacentHTML("beforeend",markup);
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
art();$("#search").addEventListener("input",e=>{search=e.target.value;if(data)showProjects()});$("#close-detail").onclick=()=>$("#detail").close();$("#detail").onclick=e=>{if(e.target===$("#detail"))$("#detail").close()};publicData().then(d=>{data=d;render();if(d.setup){$("#notice").textContent="Mode contoh — hubungkan Supabase untuk mengelola karya.";$("#notice").hidden=false;}}).catch(e=>{$("#notice").textContent=e.message;$("#notice").hidden=false});

}
