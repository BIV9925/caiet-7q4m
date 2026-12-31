'use strict';
// Fișierele ies din aplicație prin foaia „Partajează” pe iPhone, altfel prin descărcare.
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
// întoarce: saved, cancel, blocked (iOS cere o apăsare nouă) sau fail
async function deliver(file){
 if(IOS&&navigator.canShare&&navigator.canShare({files:[file]})){
  try{await navigator.share({files:[file]});return "saved"}
  catch(e){if(e.name==="AbortError")return "cancel";if(e.name==="NotAllowedError"||e.name==="InvalidStateError")return "blocked"}}
 try{const a=document.createElement("a"),u=URL.createObjectURL(file);a.href=u;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return "saved"}
 catch{return "fail"}}
