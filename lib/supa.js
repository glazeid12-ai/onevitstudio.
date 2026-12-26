import {createClient} from "@supabase/supabase-js";
import {DEFAULT_SETTINGS,CATEGORIES,DEMOS,validImage,validMedia,normalizeSettings,normalizeProject} from "./core.mjs";
import {normalizeFeedback} from "./feedback.mjs";
let adminClient,publicClient;
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const configured=!!(url && key && !url.includes("YOUR_PROJECT") && !key.includes("YOUR_PUBLISHABLE"));
export const mediaUrls=new Map();
function getClient(admin=false) {
 if(!configured)throw Error("Supabase belum disambungkan. Isi dua Environment Variables di Vercel dan redeploy.");
 if(admin) return adminClient ||= createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"onevit-studio-auth"}});
 return publicClient ||= createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
function unwrap(result){if(result.error)throw Error(result.error.message||"Terjadi kesalahan.");return result.data}
async function signMedia(client,paths){const unique=[...new Set(paths.filter(validMedia))];if(!unique.length)return;
 const data=unwrap(await client.storage.from("onevit-media").createSignedUrls(unique,3600));
 for(let item of data||[]){if(item.signedUrl)mediaUrls.set(item.path,item.signedUrl);else mediaUrls.delete(item.path)}
}
async function getData(client,admin){
 const req=client.from("ov_projects").select("*").order(admin?"updated_at":"featured",{ascending:false}).order("created_at",{ascending:false});
 const [p,c,s]=await Promise.all([admin?req:req.eq("status","published"),client.from("ov_categories").select("name").order("created_at").order("name"),client.from("ov_settings").select("data").eq("id",1).single()]);
 const projects=unwrap(p)||[], categories=(unwrap(c)||[]).map(x=>x.name),settings={...DEFAULT_SETTINGS,...unwrap(s).data};
 await signMedia(client,[settings.logo,settings.about_image,...projects.flatMap(p=>p.images||[])]);
 return {projects,categories,settings};
}
export async function publicData(){
 if(!configured)return {projects:DEMOS,categories:CATEGORIES,settings:DEFAULT_SETTINGS,setup:true};
 return getData(getClient(),false);
}
export async function publicComments(page=0){
 if(!configured)return [];
 return unwrap(await getClient().from("ov_feedback").select("id,name,message,created_at").eq("kind","comment").eq("status","approved").order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*10,page*10+9))||[];
}
export async function submitFeedback(body){
 const p=normalizeFeedback(body);
 unwrap(await getClient().rpc("ov_submit_feedback",{p_name:p.name,p_kind:p.kind,p_message:p.message}));
}
async function ensureAdmin(client){
 const {data:{session},error}=await client.auth.getSession();
 if(error||!session)throw Error("Silakan masuk terlebih dahulu.");
 if(!unwrap(await client.rpc("ov_is_admin"))){await client.auth.signOut();throw Error("Akun belum diberi izin admin. Jalankan 02-ADMIN.sql setelah membuat user.")}
}
async function removeUnused(client,paths) {
 const list=[...new Set(paths.filter(validMedia))];if(!list.length)return;
 const {projects,settings}=await getData(client,true), used=new Set([settings.logo,settings.about_image,...projects.flatMap(p=>p.images||[])]);
 const unused=list.filter(x=>!used.has(x));if(unused.length) {
  // Database already saved; cleanup failure must not undo the successful save.
  try{await client.storage.from("onevit-media").remove(unused)}catch{}
 }
}
export async function api(path,method="GET",body){
 const client=getClient(true);
 if(path==="/api/login"&&method==="POST"){
   unwrap(await client.auth.signInWithPassword({email:body.email,password:body.password}));
   await ensureAdmin(client);return {ok:true,csrf:"supabase-token"};
 }
 await ensureAdmin(client);
 if(path==="/api/admin/logout"){unwrap(await client.auth.signOut());mediaUrls.clear();return {ok:true}}
 if(path==="/api/admin"&&method==="GET")return {...await getData(client,true),csrf:"supabase-token"};
 if(path==="/api/admin/feedback"&&method==="GET"){
   const page=Math.max(0,Math.trunc(Number(body?.page)||0));
   let query=client.from("ov_feedback").select("*",{count:"exact"});
   if(body?.filter==="pending")query=query.eq("kind","comment").eq("status","pending");
   if(body?.filter==="approved")query=query.eq("kind","comment").eq("status","approved");
   if(body?.filter==="suggestion")query=query.eq("kind","suggestion");
   const res=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*20,page*20+19);
   return {rows:unwrap(res)||[],total:res.count||0};
 }
 if(path.startsWith("/api/admin/feedback/")){
   const id=path.split("/").pop();
   if(method==="PUT"&&["pending","approved"].includes(body?.status)){
     unwrap(await client.from("ov_feedback").update({status:body.status}).eq("kind","comment").eq("id",id).select("id").single());
     return {ok:true};
   }
   if(method==="DELETE"){unwrap(await client.from("ov_feedback").delete().eq("id",id).select("id").single());return {ok:true}}
 }
 if(path==="/api/admin/upload"&&method==="POST"){
   if(!(body instanceof Blob)||body.size===0||body.size>8*1024*1024||!["image/webp","image/jpeg","image/png"].includes(body.type))throw Error("Format/ukuran gambar tidak valid (maks. 8 MB).");
   let ext={"image/webp":"webp","image/jpeg":"jpg","image/png":"png"}[body.type],path="uploads/"+crypto.randomUUID()+"."+ext;
   unwrap(await client.storage.from("onevit-media").upload(path,body,{contentType:body.type,upsert:false,cacheControl:"300"}));
   await signMedia(client,[path]);return {id:path};
 }
 if(path==="/api/admin/projects"&&method==="POST"){
   const p=normalizeProject(body);const row=unwrap(await client.from("ov_projects").insert(p).select("id").single());return {id:row.id};
 }
 if(path.startsWith("/api/admin/projects/")){
   const id=path.split("/").pop();
   const old=unwrap(await client.from("ov_projects").select("images").eq("id",id).single());
   if(method==="PUT"){const p=normalizeProject(body);unwrap(await client.from("ov_projects").update({...p,updated_at:new Date().toISOString()}).eq("id",id).select("id").single());try{await removeUnused(client,old.images||[])}catch{}return {ok:true}}
   if(method==="DELETE"){unwrap(await client.from("ov_projects").delete().eq("id",id).select("id").single());try{await removeUnused(client,old.images||[])}catch{}return {ok:true}}
 }
 if(path==="/api/admin/categories"){
   const name=String(body.name||"").trim();if(!name||name.length>70)throw Error("Nama kategori harus 1–70 karakter.");
   if(method==="POST"){unwrap(await client.from("ov_categories").insert({name}));return {ok:true}}
   if(method==="DELETE"){let r=await client.from("ov_categories").delete().eq("name",name);if(r.error?.code==="23503")throw Error("Kategori masih digunakan. Pindahkan karya terlebih dahulu.");unwrap(r);return {ok:true}}
 }
 if(path==="/api/admin/settings"&&method==="PUT"){
   const p=normalizeSettings(body),old=unwrap(await client.from("ov_settings").select("data").eq("id",1).single()).data;
   unwrap(await client.from("ov_settings").update({data:p}).eq("id",1).select("id").single());try{await removeUnused(client,[old.logo,old.about_image])}catch{}return {ok:true};
 }
 throw Error("Operasi tidak tersedia.");
}
