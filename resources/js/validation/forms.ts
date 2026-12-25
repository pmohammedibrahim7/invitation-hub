import {eventClock} from './eventDates';
import {validateFields,type FieldRule,type FieldErrors} from './rules';
import './validation.css';
type Control=HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement;
let sequence=0;
let submitting:HTMLFormElement|undefined;
const submitted=new WeakSet<HTMLFormElement>();
const touched=new WeakSet<Control>();
const anonymousKeys=new WeakMap<Control,string>();
const errorsFor=new WeakMap<Control,HTMLElement>();

export function submissionForm(){return submitting?.isConnected?submitting:undefined}
function controls(form:HTMLFormElement):Control[]{return Array.from(form.querySelectorAll<Control>('input,select,textarea')).filter(el=>!el.matches(':disabled')&&!(el instanceof HTMLInputElement&&['hidden','submit','button','reset'].includes(el.type)))}
function key(el:Control){if(el.name)return el.name;if(!anonymousKeys.has(el))anonymousKeys.set(el,'anonymous-'+(++sequence));return anonymousKeys.get(el)!}
function label(el:Control){
 const explicit=el.getAttribute('data-label')||el.getAttribute('aria-label');if(explicit)return explicit;
 const linked=el.labels?.[0];if(!linked)return el.name?.split('.').at(-1)?.replaceAll('_',' ')||'this field';
 const copy=linked.cloneNode(true) as HTMLElement;copy.querySelectorAll('input,select,textarea,button,small,[data-field-error],[data-required-marker]').forEach(node=>node.remove());
 return (copy.textContent?.trim().replace(/\s+/g,' ')||'this field').slice(0,110);
}
function required(el:Control){return el.dataset.required==='true'||el.dataset.required==='1'||el.dataset.required===''}
function descriptor(el:Control):FieldRule{
 const numeric=(attribute:string)=>{const raw=el.getAttribute(attribute);return raw!==null&&raw!==''?Number(raw):undefined};
 const input=el instanceof HTMLInputElement?el:undefined;
 return {key:key(el),label:label(el),value:el.value,type:input?.type??(el instanceof HTMLSelectElement?'select':'text'),required:required(el),checked:input?.checked,
  maxLength:numeric('maxlength'),minLength:numeric('minlength'),min:el.dataset.preserveHistorical==='true'&&el.value===(el.dataset.originalValue??input?.defaultValue)?undefined:el.getAttribute('min')??undefined,max:el.getAttribute('max')??undefined,step:el.getAttribute('step')??undefined,
  pattern:el.dataset.pattern??el.getAttribute('pattern')??undefined,rule:el.dataset.rule,
  files:input?.type==='file'?Array.from(input.files??[]).map(file=>({name:file.name,size:file.size,type:file.type})):undefined,accept:input?.accept};
}
function clear(el:Control){const error=errorsFor.get(el);if(error){const ids=(el.getAttribute('aria-describedby')??'').split(' ').filter(id=>id!==error.id);if(ids.length)el.setAttribute('aria-describedby',ids.join(' '));else el.removeAttribute('aria-describedby');error.remove();errorsFor.delete(el)}el.removeAttribute('aria-invalid')}
function show(el:Control,message:string){
 clear(el);const error=document.createElement('span');error.id='field-error-'+(++sequence);error.className='field-validation-error';error.dataset.fieldError='true';error.setAttribute('role','alert');error.textContent=message;
 el.after(error);el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby',[(el.getAttribute('aria-describedby')??''),error.id].filter(Boolean).join(' '));errorsFor.set(el,error);
}
function summary(form:HTMLFormElement,_count:number){form.querySelector(':scope > [data-form-errors]')?.remove();}
export function validateForm(form:HTMLFormElement,focus=false):boolean{
 const fields=controls(form),rules=fields.map(descriptor),errors=validateFields(rules);
 // Repeated prayer blocks have independent conditional content requirements.
 form.querySelectorAll<HTMLElement>('[data-section-type]').forEach(section=>{
  if(section.matches(':disabled'))return;
  if(section.dataset.sectionEnabled==='false'||!['bismillah','dua_1','dua_2'].includes(section.dataset.sectionType??''))return;
  const arabic=section.querySelector<Control>('[name$=".arabic"]'),meaning=section.querySelector<Control>('[name$=".meaning"]');
  if(arabic&&!arabic.value.trim()&&!meaning?.value.trim())errors[key(arabic)]=['Enter the prayer text or its meaning.'];
 });
 const first=fields.find(el=>errors[key(el)]);
 for(const field of fields){if(errors[key(field)]&&(focus||submitted.has(form)||touched.has(field)))show(field,errors[key(field)][0]);else clear(field)}
 if(focus||submitted.has(form))summary(form,Object.keys(errors).length);
 if(first&&focus){let details=first.closest('details');while(details){details.open=true;details=details.parentElement?.closest('details')??null}first.focus();first.scrollIntoView({block:'center',behavior:'smooth'})}
 return !first;
}
export function showServerErrors(form:HTMLFormElement|undefined,errors:FieldErrors){
 if(!form?.isConnected)return;
 submitted.add(form);const fields=controls(form);let count=0,first:Control|undefined;
 for(const [path,messages] of Object.entries(errors)){
  const matches=fields.filter(el=>path===el.dataset.errorPath||path===el.name||path==='content.'+el.name);
  if(matches.length===1&&messages[0]){show(matches[0],messages[0]);first??=matches[0];count++}
 }
 if(count){summary(form,count);first?.focus()}
}
function refreshEventLimits(form:HTMLFormElement){
 const zone=(form.elements.namedItem('timezone') as HTMLInputElement|null)?.value||form.dataset.eventTimezone||'Asia/Kolkata',clock=eventClock(zone);
 form.querySelectorAll<HTMLInputElement>('input[type=date]').forEach(input=>{
  if(!['wedding_date','final_event_date'].includes(input.name)&&!/^sections\.\d+\.payload\.date$/.test(input.name))return;
  input.min=clock.date;
  const time=form.elements.namedItem(input.name==='wedding_date'?'wedding_time':input.name.replace(/date$/,'time')) as HTMLInputElement|null;
  if(time){if(input.value===clock.date)time.min=clock.time;else time.removeAttribute('min')}
 });
}
function prepare(form:HTMLFormElement){
 form.noValidate=true;refreshEventLimits(form);
 const fields=Array.from(form.querySelectorAll<Control>('input,select,textarea'));
 for(const el of fields){
  const needed=required(el);if(needed)el.setAttribute('aria-required','true');else el.removeAttribute('aria-required');
  const linked=el.labels?.[0];if(!linked)continue;
  let marker=Array.from(linked.querySelectorAll<HTMLElement>(':scope > [data-required-marker]')).find(node=>node.dataset.requiredFor===key(el));
  if(!needed){marker?.remove();linked.classList.toggle('has-required-field',!!linked.querySelector('[data-required-marker]'));continue;}
  linked.classList.add('has-required-field');
  if(!marker){marker=document.createElement('span');marker.dataset.requiredMarker='true';marker.dataset.requiredFor=key(el);marker.className='required-field-marker';marker.textContent=' *';marker.setAttribute('aria-hidden','true');if(linked.firstChild===el)linked.append(marker);else{let anchor:Node=el;while(anchor.parentNode&&anchor.parentNode!==linked)anchor=anchor.parentNode;if(anchor.parentNode===linked)linked.insertBefore(marker,anchor);else linked.append(marker)}}
 }
 if(fields.some(required)&&!form.querySelector(':scope > [data-required-note]')){const note=document.createElement('p');note.dataset.requiredNote='true';note.className='required-fields-note';const star=document.createElement('span');star.className='required-field-marker';star.textContent='*';note.append(star,document.createTextNode(' indicates a required field.'));form.prepend(note)}
}
function recoverUnicodePaste(text:string):string{
 // Some PDF/legacy Windows text sources paste UTF-8 bytes interpreted as
 // Windows-1252. Recover only when the round-trip is valid and yields Tamil;
 // leave all other clipboard text untouched.
 if(!/[ÃÂà][\x80-\xff]/.test(text)||/[\u0b80-\u0bff]/.test(text))return text;
 try{
  const bytes=new Uint8Array(Array.from(text,char=>{const code=char.codePointAt(0)!;if(code>255)throw new Error('not a byte string');return code}));
  const recovered=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  return /[\u0b80-\u0bff]/.test(recovered)?recovered:text;
 }catch{return text}
}
export function mountFormValidation(){
 if(document.documentElement.dataset.customForms==='true')return;document.documentElement.dataset.customForms='true';
 const prepareAll=()=>document.querySelectorAll<HTMLFormElement>('form').forEach(prepare);prepareAll();
 document.addEventListener('paste',event=>{
  const target=event.target;
  if(!(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement)||!target.form||target.readOnly||target.disabled||['date','time','number','email','tel','url','password','file','checkbox','radio','hidden'].includes(target.type))return;
  const pasted=event.clipboardData?.getData('text/plain');if(!pasted)return;
  const recovered=recoverUnicodePaste(pasted);if(recovered===pasted)return;
  event.preventDefault();target.setRangeText(recovered,target.selectionStart??target.value.length,target.selectionEnd??target.value.length,'end');target.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste',data:recovered}));
 },true);
 new MutationObserver(records=>{if(records.some(record=>record.type==='attributes'||Array.from(record.addedNodes).some(node=>node instanceof Element&&(node.matches('form,input,select,textarea')||node.querySelector('form,input,select,textarea')))))prepareAll()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-required']});
 document.addEventListener('submit',event=>{
  const form=event.target;if(!(form instanceof HTMLFormElement))return;
  prepare(form);submitted.add(form);
  if(!validateForm(form,true)){event.preventDefault();event.stopImmediatePropagation();return}
  submitting=form;queueMicrotask(()=>{if(submitting===form)submitting=undefined});
 },true);
 const update=(event:Event)=>{const el=event.target;if(!(el instanceof HTMLInputElement||el instanceof HTMLSelectElement||el instanceof HTMLTextAreaElement)||!el.form)return;refreshEventLimits(el.form);if(event.type==='focusout')touched.add(el);if(submitted.has(el.form)||touched.has(el))validateForm(el.form)};
 window.setInterval(prepareAll,60000);document.addEventListener('input',update);document.addEventListener('change',update);document.addEventListener('focusout',update);
}
if(typeof document!=='undefined')mountFormValidation();
