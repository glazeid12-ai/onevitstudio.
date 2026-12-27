import {api as cloudApi,mediaUrls} from "./supa";
export function mountAdmin(){
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let state=null,csrf="",page="works",editing=null,images=[],logo="",aboutImage="",pending=false;
let settingsTab="profile",settingsDirty=false,editorDirty=false,workSearch="",workStatus="all";
function art(){let i=new Image();i.onload=()=>{document.documentElement.style.setProperty("--concept-image","url('/static/concepts.png')");document.body.classList.add("has-art")};i.src="/static/concepts.png"}
function photo(id){
 if(/^demo:[0-5]$/.test(id??""))return '<div class="concept art-'+id.slice(5)+'"><span class="concept-mark">OV.</span></div>';
 const u=mediaUrls.get(id);
 return u?'<img alt="Preview gambar" src="'+esc(u)+'">':'<div class="concept"><span class="concept-mark">OV.</span></div>';
}
async function api(path,method="GET",body){
 try{return await cloudApi(path,method,body)}catch(e){
  if(e.message.includes("Silakan masuk")&&path.startsWith("/api/admin")){state=null;$("#login").hidden=false;$("#admin").hidden=true}
  throw e
 }
}
let toastTimer;
function toast(msg,error=false){
 const t=$("#toast");clearTimeout(toastTimer);
 t.textContent=msg;t.hidden=false;t.classList.toggle("error-state",error);
 toastTimer=setTimeout(()=>{t.hidden=true},error?10000:5000);
}
// Use the saved studio branding on the authenticated admin sidebar, just like the public site.
function renderAdminBrand(settings){
 const brand=$("#admin .sidebar .brand");if(!brand)return;
 const name=settings?.brand||"ONEVIT STUDIO";
 const url=mediaUrls.get(settings?.logo);
 const fallback='<span class="brandmark" style="flex:0 0 auto" aria-hidden="true">O<span>.</span></span>';
 brand.innerHTML=(url?'<img src="'+esc(url)+'" alt="" style="flex:0 0 auto;object-fit:contain">':fallback)+'<span style="min-width:0;overflow:hidden;text-overflow:ellipsis">'+esc(name)+'</span>';
 brand.title=name;
 const img=brand.querySelector("img");
 if(img)img.addEventListener("error",()=>{img.outerHTML=fallback},{once:true});
 document.title="Admin — "+name;
}
async function load(){state=await api("/api/admin");csrf=state.csrf;renderAdminBrand(state.settings);$("#login").hidden=true;$("#admin").hidden=false;show(page)}
function show(p){
 page=p;settingsDirty=false;editorDirty=false;
 $("#toast").hidden=true;
 $("#admin-nav").querySelectorAll("button").forEach(b=>{
  const active=b.dataset.page===p;b.classList.toggle("active",active);
  if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 });
 $("#admin-title").textContent={works:"Kelola karya",editor:editing?"Edit karya":"Tambah karya",categories:"Kategori",feedback:"Komentar & saran",settings:"Pengaturan website"}[p];
 ({works,editor,categories,feedback,settings})[p]();
 if(typeof window.scrollTo==="function")window.scrollTo({top:0,behavior:"instant"});
}
function canLeave(){
 if(pending){toast("Tunggu sampai proses selesai.",true);return false}
 if((page==="settings"&&settingsDirty)||(page==="editor"&&editorDirty))return confirm("Perubahan belum disimpan. Tinggalkan halaman ini?");
 return true;
}
function navigate(p){
 if(p===page&&p!=="editor")return;
 if(!canLeave())return;
 if(p==="editor")newWork();else show(p);
}
window.addEventListener("beforeunload",e=>{
 if(settingsDirty||editorDirty||pending){e.preventDefault();e.returnValue=""}
});
let feedbackFilter="all",feedbackPage=0,feedbackRequest=0;
async function feedback(){
 const ticket=++feedbackRequest;
 const screen=$("#screen");
 screen.innerHTML='<div class="panel"><div class="panel-title"><h2>Pesan pengunjung</h2><button id="feedback-refresh" class="small-btn">Muat ulang</button></div><div class="filters" id="feedback-filters">'+[["all","Semua"],["pending","Menunggu"],["approved","Tayang"],["suggestion","Saran privat"]].map(([id,label])=>'<button class="filter '+(id===feedbackFilter?'active':'')+'" data-filter="'+id+'">'+label+'</button>').join("")+'</div><p id="feedback-list" class="muted" role="status">Memuat pesan…</p><div id="feedback-pages" class="editor-footer"></div></div>';
 $("#feedback-refresh").onclick=()=>feedback();
 screen.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{feedbackFilter=b.dataset.filter;feedbackPage=0;feedback()});
 const current=()=>page==="feedback"&&ticket===feedbackRequest;
 try{
   const {rows,total}=await api("/api/admin/feedback","GET",{filter:feedbackFilter,page:feedbackPage});
   if(!current())return;
   if(!rows.length&&feedbackPage>0){feedbackPage--;return feedback()}
   const list=$("#feedback-list");
   list.outerHTML='<div id="feedback-list" style="margin-top:20px">'+(rows.length?rows.map(r=>{
     const approved=r.status==="approved",suggestion=r.kind==="suggestion";
     return '<article style="border-top:1px solid #e7e7e7;padding:18px 0;overflow-wrap:anywhere"><div class="project-meta" style="flex-wrap:wrap"><span class="status '+(approved?"published":"")+'">'+(suggestion?"Saran privat":approved?"Komentar tayang":"Menunggu persetujuan")+'</span><span>'+esc(new Date(r.created_at).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}))+'</span></div><h3 style="margin:10px 0;font-size:17px">'+esc(r.name)+'</h3><p style="white-space:pre-wrap;line-height:1.6;margin:0 0 14px">'+esc(r.message)+'</p><div class="work-actions">'+(suggestion?'':'<button type="button" class="small-btn" data-moderate="'+esc(r.id)+'" data-status="'+(approved?"pending":"approved")+'">'+(approved?"Sembunyikan":"Setujui &amp; tampilkan")+'</button>')+'<button type="button" class="small-btn danger" data-delete-feedback="'+esc(r.id)+'">Hapus</button></div></article>';
   }).join(""):'<p class="empty">Belum ada pesan di sini.</p>')+'</div>';
   const change=async(b,method,id,payload)=>{
     if(b.disabled)return;
     screen.querySelectorAll("[data-moderate],[data-delete-feedback]").forEach(x=>x.disabled=true);
     try{await api("/api/admin/feedback/"+id,method,payload);if(current()){await feedback();toast(method==="DELETE"?"Pesan dihapus.":payload.status==="approved"?"Komentar ditampilkan di website.":"Komentar disembunyikan.")}}
     catch(e){if(current()){toast(e.message,true);screen.querySelectorAll("[data-moderate],[data-delete-feedback]").forEach(x=>x.disabled=false)}}
   };
   screen.querySelectorAll("[data-moderate]").forEach(b=>b.onclick=()=>change(b,"PUT",b.dataset.moderate,{status:b.dataset.status}));
   screen.querySelectorAll("[data-delete-feedback]").forEach(b=>b.onclick=()=>{if(confirm("Hapus pesan ini secara permanen?"))change(b,"DELETE",b.dataset.deleteFeedback)});
   if(total>20){$("#feedback-pages").innerHTML='<button class="small-btn" id="feedback-prev" '+(feedbackPage===0?"disabled":"")+'>Sebelumnya</button><span class="help">Halaman '+(feedbackPage+1)+' dari '+Math.ceil(total/20)+'</span><button class="small-btn" id="feedback-next" '+((feedbackPage+1)*20>=total?"disabled":"")+'>Berikutnya</button>';$("#feedback-prev").onclick=()=>{feedbackPage--;feedback()};$("#feedback-next").onclick=()=>{feedbackPage++;feedback()}}
 }catch(e){if(current())$("#feedback-list").textContent="Pesan belum dapat dimuat. Pastikan SQL update sudah dijalankan, lalu klik Muat ulang."}
}
function newWork(){editing=null;images=[];show("editor")}
function works(){
 const ps=state.projects;
 const counts=[["Total karya",ps.length],["Tayang",ps.filter(p=>p.status==="published").length],["Draft",ps.filter(p=>p.status==="draft").length]];
 $("#screen").innerHTML='<div class="stats ov-admin-stats">'+counts.map(([label,count])=>'<div class="stat"><span>'+label+'</span><strong>'+count+'</strong></div>').join("")+'</div><div class="panel ov-work-panel"><div class="ov-work-toolbar"><label class="ov-admin-search"><span aria-hidden="true">⌕</span><input id="work-search" type="search" placeholder="Cari karya..." aria-label="Cari karya" value="'+esc(workSearch)+'"></label><select id="work-status" class="ov-admin-select" aria-label="Filter status"><option value="all">Semua status</option><option value="published">Tayang</option><option value="draft">Draft</option></select><button id="new" class="button primary">＋ Tambah karya</button></div><div id="work-results"></div></div>';
 const search=$("#work-search"),status=$("#work-status");
 status.value=workStatus;
 function renderRows(){
  const term=workSearch.trim().toLowerCase();
  const list=ps.filter(p=>(workStatus==="all"||p.status===workStatus)&&(!term||[p.title,p.category].join(" ").toLowerCase().includes(term)));
  const results=$("#work-results");
  results.innerHTML=list.length?list.map(p=>'<article class="work-row"><button type="button" class="work-thumb" data-edit="'+esc(p.id)+'" aria-label="Edit '+esc(p.title)+'">'+photo(p.images?.[0])+'</button><div class="ov-work-info"><button class="work-title ov-work-title" data-edit="'+esc(p.id)+'">'+esc(p.title)+'</button><div class="project-meta">'+esc(p.category)+' <span class="status '+esc(p.status)+'">'+(p.status==="published"?"Tayang":"Draft")+'</span>'+(p.featured?' <span class="tag">Unggulan</span>':'')+(p.id.startsWith("sample-")?' <span class="tag">Contoh konsep</span>':'')+'</div></div><div class="work-actions"><button class="small-btn ov-edit-btn" data-edit="'+esc(p.id)+'">Edit</button><button class="small-btn danger" data-delete="'+esc(p.id)+'">Hapus</button></div></article>').join(""):'<p class="empty">'+(ps.length?'Tidak ada karya yang cocok.':'Belum ada karya. Tambahkan proyek pertamamu.')+'</p>';
  results.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{if(pending)return;editing=state.projects.find(x=>x.id===b.dataset.edit);images=[...editing.images];show("editor")});
  results.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{
   if(pending||!confirm("Hapus karya ini dari portofolio?"))return;
   pending=true;b.disabled=true;
   try{await api("/api/admin/projects/"+b.dataset.delete,"DELETE");await load();toast("Karya dihapus.")}
   catch(e){toast(e.message,true)}finally{pending=false;if(b.isConnected)b.disabled=false}
  });
 }
 $("#new").onclick=()=>navigate("editor");
 search.oninput=()=>{workSearch=search.value;renderRows()};
 status.onchange=()=>{workStatus=status.value;renderRows()};
 renderRows();
}
function imageList(){
 const el=$("#image-list");if(!el)return;
 const counter=$("#upload-count");if(counter)counter.textContent=images.length+" / 12 gambar";
 el.innerHTML=images.map((id,i)=>'<div class="image-tile"><div class="ov-image-preview">'+photo(id)+'</div><div class="image-actions"><button type="button" class="ov-cover-action" data-cover="'+i+'" '+(i===0?'disabled':'')+'>'+(i===0?'✓ Cover':'Jadikan cover')+'</button><button type="button" data-shift="'+i+'" data-direction="-1" aria-label="Geser gambar ke kiri" '+(i===0?'disabled':'')+'>←</button><button type="button" data-shift="'+i+'" data-direction="1" aria-label="Geser gambar ke kanan" '+(i===images.length-1?'disabled':'')+'>→</button><button type="button" data-remove="'+i+'" aria-label="Hapus gambar">×</button></div></div>').join("");
 el.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{if(pending)return;images.splice(+b.dataset.remove,1);editorDirty=true;imageList()});
 el.querySelectorAll("[data-cover]").forEach(b=>b.onclick=()=>{if(pending)return;images.unshift(images.splice(+b.dataset.cover,1)[0]);editorDirty=true;imageList()});
 el.querySelectorAll("[data-shift]").forEach(b=>b.onclick=()=>{
  if(pending)return;const from=Number(b.dataset.shift),to=from+Number(b.dataset.direction);
  if(to<0||to>=images.length)return;
  [images[from],images[to]]=[images[to],images[from]];editorDirty=true;imageList();
 });
}
async function compress(file){if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw Error("Format gambar harus JPG, PNG, atau WEBP.");if(file.size>40*1024*1024)throw Error("File terlalu besar (maksimum 40 MB sebelum kompresi).");let i=new Image(),url=URL.createObjectURL(file);try{await new Promise((ok,fail)=>{i.onload=ok;i.onerror=()=>fail(Error("Gambar tidak dapat dibaca."));i.src=url});let scale=Math.min(1,2000/Math.max(i.naturalWidth,i.naturalHeight));let c=document.createElement("canvas");c.width=Math.max(1,Math.round(i.naturalWidth*scale));c.height=Math.max(1,Math.round(i.naturalHeight*scale));c.getContext("2d").drawImage(i,0,0,c.width,c.height);let b=await new Promise(ok=>c.toBlob(ok,"image/webp",.9));if(!b||b.size>8*1024*1024)throw Error("Gambar gagal dikompresi. Coba ukuran lebih kecil.");return b}finally{URL.revokeObjectURL(url)}}
async function upload(file){return (await api("/api/admin/upload","POST",await compress(file))).id}
function editor(){
 const p=editing||{title:"",category:state.categories[0]||"",description:"",featured:false};
 $("#screen").innerHTML='<form id="edit-form" class="ov-admin-form"><div class="editor-grid ov-editor-grid"><div class="panel ov-editor-info"><div class="panel-title"><h2>Detail karya</h2></div><label class="form-label">Judul karya<input name="title" required maxlength="120" value="'+esc(p.title)+'" placeholder="Masukkan judul karya"></label><label class="form-label">Kategori<select name="category" required>'+state.categories.map(c=>'<option '+(c===p.category?'selected':'')+' value="'+esc(c)+'">'+esc(c)+'</option>').join("")+'</select></label><label class="form-label">Deskripsi<textarea name="description" rows="6" maxlength="8000" placeholder="Ceritakan karya ini">'+esc(p.description)+'</textarea></label><label class="ov-switch-row"><span><strong>Karya unggulan</strong><span class="help">Diprioritaskan dalam slideshow website.</span></span><input type="checkbox" class="ov-toggle" name="featured" '+(p.featured?'checked':'')+'></label></div><div class="panel ov-editor-media"><div class="panel-title"><h2>Gambar karya</h2><span id="upload-count" class="help"></span></div><div id="upload-drop" class="upload-label ov-upload-drop"><strong>Tarik gambar ke sini</strong><span class="help">JPG, PNG, WEBP · maksimal 12 gambar</span><button type="button" class="button outline" id="choose-images">＋ Pilih gambar</button><input id="upload" type="file" multiple accept="image/jpeg,image/png,image/webp" hidden></div><div id="image-list" class="image-grid"></div><p class="help ov-gallery-help">Gambar pertama adalah cover. Gunakan panah untuk mengatur urutan.</p></div></div><div class="ov-admin-savebar"><button type="button" class="button outline" id="cancel">Kembali</button><div class="ov-save-actions"><button type="submit" class="button outline" value="draft">Simpan draft</button><button type="submit" class="button primary" value="published">'+(p.status==="published"?"Simpan karya":"Publikasikan")+'</button></div></div></form>';
 const form=$("#edit-form"),fileInput=$("#upload"),choose=$("#choose-images"),drop=$("#upload-drop");
 imageList();
 form.addEventListener("input",e=>{if(e.target!==fileInput)editorDirty=true});
 form.addEventListener("change",e=>{if(e.target!==fileInput)editorDirty=true});
 $("#cancel").onclick=()=>{if(canLeave())show("works")};
 async function addFiles(input){
  const files=[...input];if(pending||!files.length)return;
  if(files.length+images.length>12){toast("Maksimum 12 gambar.",true);fileInput.value="";return}
  pending=true;choose.disabled=true;
  form.querySelectorAll('[type="submit"]').forEach(b=>b.disabled=true);
  try{
   for(const file of files){toast("Mengunggah "+file.name+"…");images.push(await upload(file));editorDirty=true;imageList()}
   toast("Gambar berhasil diunggah. Simpan karya untuk menerapkannya.");
  }catch(err){toast(err.message,true)}
  finally{pending=false;fileInput.value="";choose.disabled=false;form.querySelectorAll('[type="submit"]').forEach(b=>b.disabled=false)}
 }
 choose.onclick=()=>fileInput.click();
 fileInput.onchange=()=>addFiles(fileInput.files);
 drop.addEventListener("dragover",e=>{e.preventDefault();if(!pending)drop.classList.add("is-dragging")});
 drop.addEventListener("dragleave",()=>drop.classList.remove("is-dragging"));
 drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("is-dragging");addFiles(e.dataTransfer.files)});
 form.onsubmit=async e=>{
  e.preventDefault();if(pending){toast("Tunggu sampai upload selesai.",true);return}
  const f=new FormData(form),status=e.submitter?.value||"draft";
  const payload={title:f.get("title"),category:f.get("category"),description:f.get("description"),featured:f.has("featured"),images:[...images],status};
  pending=true;const controls=[...form.querySelectorAll("button,input,textarea,select")].filter(b=>!b.disabled);controls.forEach(b=>b.disabled=true);
  try{
   const path="/api/admin/projects"+(editing?"/"+editing.id:"");
   await api(path,editing?"PUT":"POST",payload);editorDirty=false;page="works";editing=null;await load();
   toast(status==="published"?"Karya berhasil disimpan dan ditampilkan.":"Draft berhasil disimpan.");
  }catch(err){toast(err.message,true)}
  finally{pending=false;controls.forEach(b=>b.disabled=false)}
 };
}
function categories(){$("#screen").innerHTML='<div class="panel"><div class="panel-title"><h2>Kategori karya</h2></div><form id="category-add" class="inline-form"><input required name="name" maxlength="70" placeholder="Nama kategori baru"><button class="button primary">Tambah</button></form>'+state.categories.map(c=>'<div class="category-row"><strong>'+esc(c)+'</strong><button class="small-btn danger" data-category="'+esc(c)+'">Hapus</button></div>').join("")+'</div>';$("#category-add").onsubmit=async e=>{e.preventDefault();try{await api("/api/admin/categories","POST",{name:new FormData(e.target).get("name")});await load();toast("Kategori ditambahkan.")}catch(err){toast(err.message,true)}};document.querySelectorAll("[data-category]").forEach(b=>b.onclick=async()=>{if(!confirm("Hapus kategori ini?"))return;try{await api("/api/admin/categories","DELETE",{name:b.dataset.category});await load();toast("Kategori dihapus.")}catch(e){toast(e.message,true)}})}
function input(name,label,value,limit,required=false){
 return '<label class="form-label">'+label+'<input name="'+name+'" maxlength="'+limit+'" value="'+esc(value)+'" '+(required?'required':'')+'></label>';
}
function area(name,label,value,limit,rows=3){
 return '<label class="form-label">'+label+'<textarea name="'+name+'" rows="'+rows+'" maxlength="'+limit+'">'+esc(value)+'</textarea></label>';
}
function settings(){
 const s=state.settings;logo=s.logo||"";aboutImage=s.about_image||"";settingsDirty=false;
 const tabs=[["profile","Profil studio"],["content","Konten website"],["contact","Kontak & sosial media"]];
 const toggle=(name,label,checked)=>'<label class="ov-switch-row"><strong>'+label+'</strong><input type="checkbox" class="ov-toggle" name="'+name+'" '+(checked?'checked':'')+'></label>';
 const panel=(id,html)=>'<section class="ov-settings-pane" id="settings-panel-'+id+'" data-settings-panel="'+id+'" role="tabpanel" aria-labelledby="settings-tab-'+id+'" '+(settingsTab===id?'':'hidden')+'>'+html+'</section>';
 const uploadControl=(id,preview,heading,help,replaceLabel,removeLabel)=>'<div class="ov-setting-media"><div id="'+preview+'" class="ov-setting-preview"></div><div class="ov-setting-media-info"><strong>'+heading+'</strong><p class="help">'+help+'</p><div class="ov-setting-media-actions"><button type="button" class="button outline ov-file-button" id="choose-'+id+'">'+replaceLabel+'</button><button type="button" class="small-btn danger" id="remove-'+id+'">'+removeLabel+'</button><input type="file" id="'+id+'-file" accept="image/jpeg,image/png,image/webp" hidden></div></div></div>';
 const profile=uploadControl("logo","logo-preview","Logo studio","Logo untuk header website dan dashboard admin.","Ganti logo","Hapus")+
  input("brand","Nama studio",s.brand,50,true)+input("headline","Judul utama website",s.headline,130,true)+area("tagline","Deskripsi singkat",s.tagline,350,3);
 const content=area("about","Tentang studio",s.about,4000,5)+uploadControl("about-image","about-image-preview","Gambar Tentang Studio","Upload mockup atau foto terpisah dari logo.","Ganti gambar","Hapus")+
  area("services","Layanan (satu layanan per baris)",s.services,1500,5);
 const contact='<div class="ov-contact-group">'+toggle("show_whatsapp","Tampilkan WhatsApp",s.show_whatsapp!==false)+input("whatsapp","Nomor WhatsApp",s.whatsapp,50)+'<p class="help ov-input-help">Gunakan 08… atau kode negara 628…</p>'+area("wa_message","Pesan pembuka otomatis",s.wa_message,1000,3)+'</div><div class="ov-contact-group">'+toggle("show_instagram","Tampilkan Instagram",s.show_instagram!==false)+input("instagram","ID / URL Instagram",s.instagram,300)+'</div><div class="ov-contact-group">'+toggle("show_behance","Tampilkan Behance",s.show_behance!==false)+input("behance","ID / URL Behance",s.behance,300)+'</div>';
 $("#screen").innerHTML='<form id="settings-form" class="ov-admin-form ov-settings-form" novalidate><div class="ov-settings-tabs" role="tablist" aria-label="Pengaturan website">'+tabs.map(([id,label])=>'<button type="button" id="settings-tab-'+id+'" class="ov-settings-tab" role="tab" data-settings-tab="'+id+'" aria-controls="settings-panel-'+id+'" aria-selected="'+(settingsTab===id)+'" tabindex="'+(settingsTab===id?0:-1)+'">'+label+'</button>').join("")+'</div><div class="panel ov-settings-panel">'+panel("profile",profile)+panel("content",content)+panel("contact",contact)+'</div><div class="ov-admin-savebar"><span id="settings-save-status" class="ov-save-status" role="status">Semua perubahan tersimpan</span><div class="ov-save-actions"><button type="button" class="button outline" id="settings-reset">Batalkan</button><button type="submit" class="button primary" id="settings-save">Simpan pengaturan</button></div></div></form>';
 const form=$("#settings-form"),save=$("#settings-save"),reset=$("#settings-reset"),status=$("#settings-save-status");
 const tabButtons=[...form.querySelectorAll("[data-settings-tab]")],panes=[...form.querySelectorAll("[data-settings-panel]")];
 function selectTab(id,focus=false){
  settingsTab=id;
  tabButtons.forEach(b=>{const active=b.dataset.settingsTab===id;b.setAttribute("aria-selected",String(active));b.tabIndex=active?0:-1;if(active&&focus)b.focus()});
  panes.forEach(p=>p.hidden=p.dataset.settingsPanel!==id);
 }
 tabButtons.forEach((b,i)=>{
  b.onclick=()=>selectTab(b.dataset.settingsTab);
  b.onkeydown=e=>{
   let next;
   if(e.key==="ArrowRight")next=(i+1)%tabButtons.length;
   else if(e.key==="ArrowLeft")next=(i-1+tabButtons.length)%tabButtons.length;
   else if(e.key==="Home")next=0;else if(e.key==="End")next=tabButtons.length-1;else return;
   e.preventDefault();selectTab(tabButtons[next].dataset.settingsTab,true);
  };
 });
 function syncDirty(){
  status.textContent=settingsDirty?"Ada perubahan belum disimpan":"Semua perubahan tersimpan";
  status.classList.toggle("is-dirty",settingsDirty);
  save.disabled=pending;reset.disabled=pending||!settingsDirty;
 }
 function markDirty(){settingsDirty=true;syncDirty()}
 function drawPreviews(){
  const l=mediaUrls.get(logo),a=mediaUrls.get(aboutImage);
  $("#logo-preview").innerHTML=l?'<img src="'+esc(l)+'" alt="Logo studio">':'<span class="brandmark">O<span>.</span></span>';
  $("#about-image-preview").innerHTML=a?'<img src="'+esc(a)+'" alt="Gambar Tentang Studio">':'<span class="ov-preview-empty">Belum ada gambar</span>';
  $("#remove-logo").disabled=!logo||pending;$("#remove-about-image").disabled=!aboutImage||pending;
 }
 function bindImage(id){
  const input=$("#"+id+"-file"),choose=$("#choose-"+id),remove=$("#remove-"+id);
  choose.onclick=()=>input.click();
  input.onchange=async()=>{
   const file=input.files[0];if(!file||pending)return;
   pending=true;choose.disabled=true;drawPreviews();syncDirty();
   try{const path=await upload(file);if(id==="logo")logo=path;else aboutImage=path;markDirty();toast("Gambar diunggah. Klik Simpan pengaturan.")}
   catch(err){toast(err.message,true)}
   finally{pending=false;input.value="";choose.disabled=false;drawPreviews();syncDirty()}
  };
  remove.onclick=()=>{if(pending)return;if(id==="logo")logo="";else aboutImage="";drawPreviews();markDirty()};
 }
 bindImage("logo");bindImage("about-image");drawPreviews();syncDirty();
 form.addEventListener("input",e=>{if(e.target.type!=="file")markDirty()});
 form.addEventListener("change",e=>{if(e.target.type!=="file")markDirty()});
 reset.onclick=()=>{if(settingsDirty&&confirm("Batalkan semua perubahan yang belum disimpan?")){settings();toast("Perubahan dibatalkan.")}};
 form.onsubmit=async e=>{
  e.preventDefault();if(pending)return;
  const invalid=[...form.querySelectorAll("input,textarea")].find(el=>!el.checkValidity());
  if(invalid){const pane=invalid.closest("[data-settings-panel]");if(pane)selectTab(pane.dataset.settingsPanel);invalid.reportValidity();return}
  const fd=new FormData(form),payload=Object.fromEntries(fd);
  for(const k of ["show_whatsapp","show_instagram","show_behance"])payload[k]=fd.has(k);
  payload.logo=logo;payload.about_image=aboutImage;
  pending=true;const controls=[...form.querySelectorAll("button,input,textarea")].filter(b=>!b.disabled);controls.forEach(b=>b.disabled=true);save.textContent="Menyimpan…";
  try{
   await api("/api/admin/settings","PUT",payload);settingsDirty=false;pending=false;await load();toast("Pengaturan berhasil disimpan.")
  }catch(err){toast(err.message,true)}
  finally{pending=false;if(form.isConnected){controls.forEach(b=>b.disabled=false);save.textContent="Simpan pengaturan";drawPreviews();syncDirty()}}
 };
}
$("#login-form").onsubmit=async e=>{e.preventDefault();let b=e.target.querySelector("button");b.disabled=true;$("#login-error").textContent="";try{let d=await api("/api/login","POST",Object.fromEntries(new FormData(e.target)));csrf=d.csrf;await load();e.target.reset()}catch(err){$("#login-error").textContent=err.message}finally{b.disabled=false}};$("#admin-nav").querySelectorAll("button").forEach(b=>b.onclick=()=>navigate(b.dataset.page));$("#logout").onclick=async()=>{if(!canLeave())return;try{await api("/api/admin/logout","POST",{});csrf="";state=null;$("#login").hidden=false;$("#admin").hidden=true;page="works";settingsDirty=false;editorDirty=false}catch(e){toast(e.message,true)}};art();load().catch(e=>{$("#login").hidden=false;$("#admin").hidden=true;if(e.message.includes("Supabase belum"))$("#login-error").textContent=e.message;});

}
