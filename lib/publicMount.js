import {publicData,mediaUrls} from "./supa";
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
function openProject(id){let p=data.projects.find(x=>x.id===id);if(!p)return;$("#detail-title").textContent=p.title;let wa=socials(data.settings).find(x=>x.name==="WhatsApp");$("#detail-body").innerHTML='<div class="detail-content"><p class="eyebrow">'+esc(p.category)+(p.id.startsWith("sample-")?' · CONTOH KONSEP':'')+'</p><h2>'+esc(p.title)+'</h2><p>'+esc(p.description)+'</p>'+p.images.map(x=>'<div class="detail-image">'+photo(x,p.title)+'</div>').join("")+(wa?'<a class="button primary" target="_blank" rel="noopener noreferrer" href="'+esc(wa.link)+'">Konsultasi desain via WhatsApp</a>':'')+'</div>';$("#detail").showModal()}
function render(){let s=data.settings;document.title=s.brand+" — Portfolio";$("#brand").innerHTML=(s.logo?photo(s.logo,"Logo"):'<span class="brandmark">O<span>.</span></span>')+'<span>'+esc(s.brand)+'</span>';$("#headline").textContent=s.headline;$("#tagline").textContent=s.tagline;$("#about-text").textContent=s.about;
 const aboutVisual=$("#about .studio-icon");
 const logoUrl=mediaUrls.get(s.logo);
 if(aboutVisual&&logoUrl){
   const image=document.createElement("img");
   image.src=logoUrl;image.alt=s.brand+" — logo studio";
   Object.assign(image.style,{width:"100%",height:"240px",objectFit:"contain",display:"block"});
   aboutVisual.replaceChildren(image);
   Object.assign(aboutVisual.style,{background:"#f5f5f5",border:"1px solid #e7e7e7",padding:"18px"});
 }$("#footer-brand").textContent="© "+s.brand+" "+new Date().getFullYear();$("#service-list").innerHTML=s.services.split("\n").filter(Boolean).map(x=>'<div class="service-line">'+esc(x)+'</div>').join("");let first=data.projects.find(x=>x.featured)||data.projects[0];if(first)$("#hero-image").innerHTML=photo(first.images[0],first.title)+'<span class="hero-caption">KARYA UNGGULAN</span>';else {"use strict";$("#hero-image").innerHTML='<div class="studio-icon" style="width:100%">OV<span>.</span></div>'}let social=socials(s);$("#socials").innerHTML=social.length?social.map(x=>'<a class="social-link" href="'+esc(x.link)+'" target="_blank" rel="noopener noreferrer"><span class="social-icon">'+x.icon+'</span>'+x.name+'</a>').join(""):'<p>Kontak studio akan ditampilkan setelah diatur oleh admin.</p>';let wa=social.find(x=>x.name==="WhatsApp");if(wa){$("#floating-wa").href=wa.link;$("#floating-wa").hidden=false}showProjects()}
art();$("#search").addEventListener("input",e=>{search=e.target.value;if(data)showProjects()});$("#close-detail").onclick=()=>$("#detail").close();$("#detail").onclick=e=>{if(e.target===$("#detail"))$("#detail").close()};publicData().then(d=>{data=d;render();if(d.setup){$("#notice").textContent="Mode contoh — hubungkan Supabase untuk mengelola karya.";$("#notice").hidden=false;}}).catch(e=>{$("#notice").textContent=e.message;$("#notice").hidden=false});

}
