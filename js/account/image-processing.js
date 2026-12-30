/* Profile image processing, isolated from account state and storage. */
(() => {
async function compressProfileImage(file){
          const imageUrl=URL.createObjectURL(file);
          try{
            const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("This image format could not be opened by the browser."));img.src=imageUrl;});
            const scale=Math.min(1,320/Math.max(image.naturalWidth,image.naturalHeight));
            const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
            const context=canvas.getContext("2d");if(!context)throw new Error("Image processing is unavailable.");
            context.imageSmoothingEnabled=true;context.imageSmoothingQuality="high";context.drawImage(image,0,0,canvas.width,canvas.height);
            let data=canvas.toDataURL("image/webp",.78);
            if(!data.startsWith("data:image/webp"))data=canvas.toDataURL("image/jpeg",.76);
            if(data.length>220000)data=canvas.toDataURL("image/jpeg",.62);
            return data;
          }finally{URL.revokeObjectURL(imageUrl);}
        }
  window.RainbowImageProcessing = Object.freeze({ compressProfileImage });
})();
