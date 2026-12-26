export function normalizeFeedback(p){
 const name=String(p.name??"").trim(),kind=p.kind,message=String(p.message??"").trim();
 if(!name||[...name].length>70||![ "comment","suggestion"].includes(kind)||[...message].length<3||[...message].length>1500)throw Error("Isi nama, jenis pesan, dan pesan (3–1500 karakter).");
 return {name,kind,message};
}
