import {useEffect,useState} from 'react';

export type InvitationPhotoFiles=Partial<Record<'couple'|'gallery'|'social',File[]>>;
const placements={couple:{label:'Couple photos',max:4,help:'First photo is the main portrait; additional photos are available to designs that use them.'},gallery:{label:'Gallery photos',max:10,help:'Shown in Captured moments / gallery, when the design and feature flags allow it.'},social:{label:'Social preview image',max:1,help:'Replaces the sharing image. Choose Custom social preview in the next step.'}};

export default function InvitationPhotos({value,onChange,onChecking}:{value:InvitationPhotoFiles;onChange:(value:InvitationPhotoFiles)=>void;onChecking:(value:boolean)=>void}){
 const [error,setError]=useState(''),[checking,setChecking]=useState(false),[previews,setPreviews]=useState<Record<string,string[]>>({});
 useEffect(()=>{const urls=Object.fromEntries(Object.entries(value).map(([slot,files])=>[slot,files.map(file=>URL.createObjectURL(file))]));setPreviews(urls);return()=>Object.values(urls).flat().forEach(url=>URL.revokeObjectURL(url))},[value]);
 async function choose(slot:keyof typeof placements,files:File[]){
  setError('');setChecking(true);onChecking(true);
  try{
   if(files.length>placements[slot].max)throw new Error(`Choose up to ${placements[slot].max} images for ${placements[slot].label.toLowerCase()}.`);
   for(const file of files){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>10*1024*1024)throw new Error('Choose JPG, PNG or WebP images up to 10 MB each.');
    const image=await createImageBitmap(file);const valid=image.width<=8192&&image.height<=8192&&image.width*image.height<=12000000;image.close();if(!valid)throw new Error('Each image must be at most 8192 pixels per side and 12 megapixels.');
   }
   const next={...value,[slot]:files};if(Object.values(next).flat().reduce((sum,file)=>sum+file.size,0)>40*1024*1024)throw new Error('Choose at most 40 MB of images for one submission.');onChange(next);
  }catch(error){setError(error instanceof Error?error.message:'This image could not be decoded. Choose another image.')}finally{setChecking(false);onChecking(false)}
 }
 return <div className="invitation-photos">{error&&<p role="alert" className="message error">{error}</p>}{checking&&<p role="status">Checking images…</p>}<p>JPG, PNG or WebP · 10 MB per image · 40 MB total. All uploads are optional. Files stay on this device until you submit.</p>{(Object.keys(placements) as (keyof typeof placements)[]).map(slot=><section className="selection" key={slot}><label>{placements[slot].label}<input type="file" name={'photos.'+slot} accept="image/jpeg,image/png,image/webp" multiple={placements[slot].max>1} disabled={checking} onChange={event=>{void choose(slot,Array.from(event.target.files??[]));event.target.value=''}}/></label><small>{placements[slot].help} {value[slot]?.length??0} selected.</small><div className="invitation-photo-previews">{(value[slot]??[]).map((file,index)=><figure key={index}><img src={previews[slot]?.[index]} alt={`${placements[slot].label} ${index+1}`}/><figcaption>{file.name}</figcaption><button type="button" className="secondary" onClick={()=>onChange({...value,[slot]:value[slot]!.filter((_,i)=>i!==index)})}>Remove</button></figure>)}</div></section>)}</div>;
}
