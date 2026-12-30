/* RAINBOW_FILE_INTELLIGENCE_V1 — shared local format detection and extraction. */
(function(){
 "use strict";
 const textExt=new Set("txt md markdown csv tsv json jsonl xml html htm log yaml yml toml py js ts css sql sh ipynb rtf".split(" "));
 const extOf=n=>(String(n||"").split(".").pop()||"").toLowerCase();
 const limit=t=>String(t||"").slice(0,180000);
 async function extract(file){
  if(!file)throw new Error("No file selected.");
  if(file.size>25*1024*1024)throw new Error("File exceeds Rainbow's 25 MB local extraction limit.");
  const ext=extOf(file.name),type=(file.type||"").toLowerCase(),meta={name:file.name,type:type||"unknown",size:file.size,extension:ext||"none",lastModified:file.lastModified||null};
  if(textExt.has(ext)||type.startsWith("text/")||type==="application/json"){const raw=await file.text();return{text:limit(raw),meta,status:"extracted",note:raw.length>180000?"Text limited to 180,000 characters.":""};}
  if(ext==="pdf"||type==="application/pdf"){
   if(!window.pdfjsLib)throw new Error("PDF parser unavailable; check your connection.");
   pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
   const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer(),maxImageSize:1024*1024}).promise,parts=[];
   let extractedChars=0,pagesRead=0;
   for(let n=1;n<=Math.min(pdf.numPages,120)&&extractedChars<180000;n++){
    const page=await pdf.getPage(n),data=await page.getTextContent();
    const pageText="[Page "+n+"] "+data.items.map(x=>x.str).join(" ");
    const remaining=180000-extractedChars,chunk=pageText.slice(0,remaining);
    parts.push(chunk);extractedChars+=chunk.length;pagesRead=n;
    if(chunk.length<pageText.length)break;
   }
   return{text:parts.join("\n\n"),meta,status:"extracted",note:pdf.numPages>pagesRead?"Extracted the first "+pagesRead+" pages, up to the 180,000-character safety limit.":""};
  }
  if(ext==="docx"||type.includes("wordprocessingml")){
   if(!window.mammoth)throw new Error("DOCX parser unavailable; check your connection.");
   const out=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});return{text:limit(out.value),meta,status:"extracted",note:out.messages?.map(x=>x.message).join("; ")||""};
  }
  if(["xlsx","xlsm"].includes(ext)){
   if(!window.XLSX)throw new Error("Spreadsheet parser unavailable; check your connection.");
   const wb=XLSX.read(await file.arrayBuffer(),{type:"array"}),parts=wb.SheetNames.slice(0,30).map(n=>"[Sheet: "+n+"]\n"+XLSX.utils.sheet_to_csv(wb.Sheets[n]));
   return{text:limit(parts.join("\n\n")),meta,status:"extracted",note:wb.SheetNames.length>30?"First 30 sheets extracted.":""};
  }
  if(["png","jpg","jpeg","webp","bmp","tif","tiff"].includes(ext)){
   let dimensions="";if(type.startsWith("image/")&&"createImageBitmap"in window){try{const b=await createImageBitmap(file);dimensions=b.width+" × "+b.height;b.close();}catch(e){}}
   return{text:"",meta:{...meta,dimensions},status:"metadata-only",note:"Image accepted. The Rainbow gateway extracts visible text with OCR; the text-only model does not understand visual image details."};
  }
  if(["mp3","wav","m4a","aac","ogg","flac","mp4","mov","webm","mkv"].includes(ext)||type.startsWith("audio/")||type.startsWith("video/"))
   return{text:"",meta,status:"unsupported",note:"Audio and video attachments are not supported yet. Transcription and video analysis are not connected."};
  return{text:"",meta,status:"unsupported",note:"This file format is not supported by the connected Rainbow gateway yet."};
 }
 window.RainbowFileIntelligence={extract,version:1};
})();
