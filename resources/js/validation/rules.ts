export type FieldRule={key:string;label:string;value:string;type?:string;required?:boolean;checked?:boolean;minLength?:number;maxLength?:number;min?:string;max?:string;step?:string;pattern?:string;rule?:string;files?:{name:string;size:number;type:string}[];accept?:string};
export type FieldErrors=Record<string,string[]>;
const size=(value:string)=>Array.from(value).length;
export function publicHttps(value:string):boolean{
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!/^https:\/\/[^/?#]*:[0-9]+/i.test(value)&&u.hostname.includes('.')&&!/^[\d.]+$/.test(u.hostname)&&!u.hostname.includes(':')&&!/(?:^|\.)(?:localhost|local|internal|test|invalid|example|onion)\.?$/i.test(u.hostname)&&!/[\x00-\x20\\]/.test(value)}catch{return false}
}
export function googleMaps(value:string):boolean{
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(['maps.google.com','maps.app.goo.gl'].includes(u.hostname)||['google.com','www.google.com'].includes(u.hostname)&&/^\/maps(?:\/|$)/.test(u.pathname))}catch{return false}
}
export function validDate(value:string):boolean{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T00:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
export function validateField(f:FieldRule):string|undefined{
 const value=f.type==='password'?f.value:f.value.trim(),label=f.label||'This field';
 if(f.type==='checkbox')return f.required&&!f.checked?'Please confirm '+label.toLowerCase()+'.':undefined;
 if(f.type==='file'){
  if(!f.files?.length)return f.required?'Choose a file.':undefined;
  for(const file of f.files){
   const ext='.'+(file.name.split('.').pop()??'').toLowerCase();
   const kind=['.jpg','.jpeg','.png','.webp'].includes(ext)?'image':['.mp3','.wav','.m4a','.ogg'].includes(ext)?'audio':['.mp4','.mov','.webm'].includes(ext)?'video':null;
   if(!kind)return 'Choose a supported JPG, PNG, WebP, audio or video file.';
   const accepted=f.accept?.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)??[];
   if(accepted.length&&!accepted.some(a=>a===ext||a===file.type.toLowerCase()||a.endsWith('/*')&&file.type.toLowerCase().startsWith(a.slice(0,-1))))return 'This file type is not accepted.';
   const limit={image:10,audio:24,video:48}[kind]*1024*1024;
   if(file.size<1||file.size>limit)return `${kind[0].toUpperCase()+kind.slice(1)} files must be nonempty and no larger than ${limit/1024/1024} MB.`;
  }return;
 }
 if(!value)return f.required?'Enter '+label.toLowerCase()+'.':undefined;
 if(f.maxLength!==undefined&&size(value)>f.maxLength)return `${label} must be ${f.maxLength} characters or fewer.`;
 if(f.minLength!==undefined&&size(value)<f.minLength)return `${label} must be at least ${f.minLength} characters.`;
 if(f.type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value))return 'Enter a valid email address.';
 if(f.type==='date'){
  if(!validDate(value))return 'Enter a valid calendar date.';
  if(f.min&&value<f.min||f.max&&value>f.max)return `Choose a date${f.min?' on or after '+f.min:''}${f.max?' and on or before '+f.max:''}.`;
 }
 if(f.type==='time'&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))return 'Enter a valid time in hours and minutes.';
 if(f.type==='time'&&f.min&&value<f.min)return 'Choose a time that has not passed in the event time zone.';
 if(f.type==='number'){
  const n=Number(value);if(!Number.isFinite(n))return 'Enter a valid number.';
  if(f.step!=='any'&&!Number.isInteger(n))return 'Enter a whole number.';
  if(f.min&&n<Number(f.min)||f.max&&n>Number(f.max))return `${label} is outside the allowed range${f.min?' (minimum '+f.min:''}${f.max?(f.min?', maximum ':' (maximum ')+f.max:''}${f.min||f.max?')':''}.`;
 }
 const leaf=f.key.split('.').at(-1);
 if(f.rule==='callback-phone'&&!/^\d{7,15}$/.test(value.replace(/\D/g,'')))return 'Enter a mobile number with 7 to 15 digits.';
 if(f.type==='tel'&&!/^\+?[0-9][0-9 .()-]*[0-9]$/.test(value))return 'Enter a phone number using digits and an optional country code.';
 if(f.rule==='e164'&&!/^\+[1-9][0-9]{6,14}$/.test(value))return 'Use international format, such as +919876543210.';
 if(leaf==='timezone'){try{new Intl.DateTimeFormat('en',{timeZone:value})}catch{return 'Enter a valid IANA time zone, such as Asia/Kolkata.'}}
 if((leaf==='map_url'||f.rule==='maps')&&!googleMaps(value))return 'Use an HTTPS Google Maps link.';
 if(f.rule==='instagram-dm'&&!/^https:\/\/(?:ig\.me\/m\/|(?:www\.)?instagram\.com\/)[A-Za-z0-9_][A-Za-z0-9_.]{0,29}\/?$/.test(value))return 'Use https://www.instagram.com/yourusername/ or https://ig.me/m/yourusername.';
 if(f.rule==='meta-pixel-id'&&!/^\d{5,20}$/.test(value)&&!/fbq\s*\(\s*(['"])init\1\s*,\s*(['"])(\d{5,20})\2\s*\)/i.test(value))return 'Enter a 5–20 digit Meta Pixel ID or paste Meta’s standard Pixel code.';
 if(f.type==='url'||f.rule==='https'){
  if(!publicHttps(value))return 'Use an HTTPS link to a public website without credentials or a custom port.';
 }
 if(f.rule==='share-image'&&!(/^\/(?:images|template-art)\/[a-zA-Z0-9/_\-.]+$/.test(value)&&!value.includes('..'))&&!publicHttps(value))return 'Use a public /images/ or /template-art/ path, or a public HTTPS image URL.';
 if(f.rule==='public-path'&&!/^\/(?:|(?:cards|templates)(?:\/[a-z0-9-]{1,120})?|categories(?:\/[a-z0-9-]{1,120})?|about|contact|privacy-policy|terms-and-conditions|sitemap)$/.test(value))return 'Choose a public marketing path. Private invitations, demos and admin paths cannot be configured here.';
 if(f.rule==='reset-password'&&!/^[\x20-\x7e]{12,72}$/.test(value))return 'Use 12 to 72 printable ASCII characters.';
 if(f.type==='password'&&new TextEncoder().encode(value).length>72)return 'Password must not exceed 72 bytes.';
 if(f.pattern){try{if(!new RegExp('^(?:'+f.pattern+')$','u').test(value))return f.rule==='auth-code'?'Enter the six-digit authenticator code.':`${label} has an invalid format.`}catch{return `${label} has an invalid format.`}}
 return;
}
export function validateFields(fields:FieldRule[]):FieldErrors{
 const errors:FieldErrors={};for(const field of fields){const ignoredGuest=field.key==='guest_count'&&fields.some(f=>f.key==='attending'&&f.value==='0');const error=ignoredGuest?undefined:validateField(field);if(error)errors[field.key]=[error]}
 const named=(key:string)=>fields.find(f=>f.key===key),text=(key:string)=>named(key)?.value.trim()??'';
 if(named('name')&&named('email')&&(named('mobile')||named('whatsapp'))&&!['email','mobile','whatsapp'].some(k=>text(k)))errors.email=['Provide an email address, mobile number or WhatsApp number.'];
 if(named('password_confirmation')&&named('password')?.value!==named('password_confirmation')?.value)errors.password_confirmation=['The passwords do not match.'];
 if(named('guest_count')&&text('attending')!=='0'){
  const n=Number(text('guest_count'));if(!text('guest_count')||!Number.isInteger(n)||n<1||n>20)errors.guest_count=['Enter 1 to 20 guests, including yourself, when attending.'];
 }
 if(named('from')&&named('to')&&validDate(text('from'))&&validDate(text('to'))){const days=(Date.parse(text('to'))-Date.parse(text('from')))/86400000;if(days<0)errors.to=['The end date must be on or after the start date.'];else if(days>365)errors.to=['Choose a date range of at most 366 days.'];}
 if(named('retention_hold')?.checked&&!text('retention_hold_reason'))errors.retention_hold_reason=['Explain the legal retention requirement.'];
 return errors;
}
