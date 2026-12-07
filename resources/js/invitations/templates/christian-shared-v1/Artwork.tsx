import {useId} from 'react';

export function Cross({className=''}:{className?:string}) {return <svg className={className} viewBox="0 0 60 80" fill="none" aria-hidden="true"><path d="M25 4h10v23h20v10H35v39H25V37H5V27h20z" stroke="currentColor" strokeWidth="1.5"/><path d="M30 10v60M11 32h38" stroke="currentColor" strokeWidth=".6"/><circle cx="30" cy="32" r="5" fill="currentColor"/></svg>}

export function Botanical({className=''}:{className?:string}) {return <svg className={className} width="360" height="520" viewBox="0 0 360 520" fill="none" aria-hidden="true"><g stroke="currentColor" strokeWidth="1"><path d="M41 505C164 396 125 218 302 25M72 458C40 367 54 309 77 252M110 383C204 367 236 300 271 244M145 291C99 225 119 154 122 125M201 172C262 176 296 126 323 92"/>{[[67,430,-30],[77,370,20],[111,327,-25],[143,286,40],[158,236,-35],[198,176,30],[236,125,-20],[274,74,25],[224,335,20],[255,277,10],[61,303,-15]].map(([x,y,r],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M0 0C-46-10-51-43-48-66C-18-62 6-38 0 0Z" fill="currentColor" fillOpacity=".12"/><path d="M0 0L-44-58M-20-26l-16-2M-27-36l0-15" opacity=".5"/></g>)}{[[150,355],[120,186],[293,31],[295,175]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${i*23})`}><path d="M0 0C-15-16-29-20-31-46C-12-45-4-27 0-14C4-33 14-51 31-51C31-23 15-8 0 0Z" fill="var(--cx-paper)"/><path d="M0 0C-28-6-43-17-43-35C-20-37-8-16 0 0ZM0 0C25-5 41-23 39-39C19-35 5-18 0 0ZM0 0L3-29M0 0L14-25M0 0L-11-22"/><circle cx="0" cy="-3" r="3" fill="var(--cx-gold)"/></g>)}</g></svg>}

export function Sanctuary({variant,className=''}:{variant:'lily'|'rose'|'cathedral'|'cloister';className?:string}) {
 const uid=useId().replaceAll(':','');
 return <svg className={className} viewBox="0 0 1000 1050" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true">
 <defs><linearGradient id={uid+'sky'} x2="0" y2="1"><stop stopColor="var(--cx-paper)"/><stop offset="1" stopColor="var(--cx-gold)" stopOpacity=".4"/></linearGradient><linearGradient id={uid+'glass'} x2="1" y2="1"><stop stopColor="var(--cx-primary)"/><stop offset="1" stopColor="var(--cx-gold)"/></linearGradient><radialGradient id={uid+'sun'}><stop stopColor="#fff9d9" stopOpacity=".9"/><stop offset="1" stopColor="#fff9d9" stopOpacity="0"/></radialGradient></defs>
 <rect width="1000" height="1050" fill={variant==='cathedral'?'var(--cx-primary)':`url(#${uid}sky)`}/>{variant!=='cathedral'&&<circle cx="590" cy="310" r="310" fill={`url(#${uid}sun)`}/>}
 {variant==='cathedral'?<g>
 <path d="M112 1050V485Q112 192 500 35Q888 192 888 485V1050Z" fill="var(--cx-primary)"/>
 <path d="M145 1050V490Q145 221 500 76Q855 221 855 490V1050Z" stroke="var(--cx-gold)" strokeWidth="3"/>
 <path d="M182 1050V495Q182 249 500 115Q818 249 818 495V1050Z" fill={`url(#${uid}glass)`}/>
 <g stroke="var(--cx-gold)" strokeWidth="2" opacity=".8"><circle cx="500" cy="397" r="174"/><circle cx="500" cy="397" r="145"/>{Array.from({length:12},(_,i)=><g key={i} transform={`rotate(${i*30} 500 397)`}><ellipse cx="500" cy="302" rx="28" ry="68"/><path d="M500 223V251M500 542v29"/></g>)}<circle cx="500" cy="397" r="31"/><path d="M500 352v90M477 382h46M182 674h636M182 927h636M295 1050V682q0-88 65-127q65 39 65 127v368M575 1050V682q0-88 65-127q65 39 65 127v368M500 580v470"/>{[295,425,575,705].map(x=><path key={x} d={`M${x} 690l65 84-65 84 65 69`}/>)}</g>
 </g>:variant==='cloister'?<g stroke="var(--cx-primary)" strokeWidth="1.5">
 <path d="M0 320L500 475L1000 320V1050H0Z" fill="var(--cx-paper)"/><path d="M0 320L500 475L1000 320M0 365L500 509L1000 365"/>
 {[0,1,2,3].map(i=><g key={i}><path d={`M${-25+i*130} ${430+i*34}v${550-i*20}h102V${430+i*34}q-51-130-102 0Z`} fill="var(--cx-primary)" fillOpacity=".6"/><path d={`M${923-i*130} ${430+i*34}v${550-i*20}h102V${430+i*34}q-51-130-102 0Z`} fill="var(--cx-primary)" fillOpacity=".6"/></g>)}
 <path d="M385 667V292L500 190L615 292V667Z" fill="var(--cx-paper)"/><path d="M364 297L500 170L637 297M500 147v-75M475 96h50" strokeWidth="4"/><circle cx="500" cy="331" r="38"/><path d="M458 645V476q42-90 84 0v169Z" fill="var(--cx-primary)"/><path d="M500 293v76M462 331h76M475 304l50 54M475 358l50-54"/>
 <path d="M0 1050L458 645h84l458 405" fill="var(--cx-gold)" fillOpacity=".35"/><path d="M500 700v350M460 715L350 1050M540 715l110 335M435 785h130M380 900h240" strokeOpacity=".25"/>
 {[130,285,715,870].map(x=><g key={x}><ellipse cx={x} cy="942" rx="57" ry="18" fill="var(--cx-primary)" fillOpacity=".5"/><path d={`M${x-35} 933l10 80h50l10-80`} fill="var(--cx-gold)"/><path d={`M${x} 925v-190m0 130q-75-80-40-110q65 25 40 110m0 30q75-80 40-110q-65 25-40 110`} fill="var(--cx-primary)" fillOpacity=".65"/></g>)}
 </g>:<g stroke="var(--cx-primary)" strokeWidth="1.5">
 <path d="M197 879V454h108V879M695 879V454h108V879" fill="var(--cx-paper)"/><path d="M180 454L251 323L322 454ZM678 454l71-131 71 131Z" fill="var(--cx-primary)" fillOpacity=".35"/>
 <path d="M310 880V480L500 291L690 480V880Z" fill="var(--cx-paper)"/><path d="M291 485L500 270L709 485M500 268v-66M478 221h44" strokeWidth="3"/><path d="M350 849V503L500 352L650 503V849Z" strokeOpacity=".3"/>
 <circle cx="500" cy="510" r="70" fill={`url(#${uid}glass)`}/><circle cx="500" cy="510" r="58" stroke="var(--cx-gold)"/>{Array.from({length:8},(_,i)=><ellipse key={i} cx="500" cy="477" rx="12" ry="24" transform={`rotate(${i*45} 500 510)`} stroke="var(--cx-gold)"/>)}
 <path d="M438 879V710q62-132 124 0v169Z" fill="var(--cx-primary)" fillOpacity=".8"/><path d="M453 879V714q47-101 94 0v165ZM500 660v219" stroke="var(--cx-gold)"/>
 {[251,749].map(x=><g key={x}><path d={`M${x-24} 570v-65q24-47 48 0v65Z`} fill="var(--cx-primary)" fillOpacity=".4"/><path d={`M${x-28} 685h56m-56 45h56m-56 45h56m-56 45h56`} opacity=".4"/></g>)}
 <path d="M145 879h710l40 28H105ZM105 907h790l35 25H70ZM70 932h860l35 27H35" fill="var(--cx-paper)"/><path d="M0 1050L438 879h124l438 171" fill="var(--cx-gold)" fillOpacity=".18"/><path d="M0 876q100-100 200-8M800 866q120-100 200 10"/>
 </g>}
 {variant!=='cathedral'&&<g opacity=".8"><g transform="translate(0 530)"><Botanical/></g><g transform="translate(1000 530) scale(-1 1)"><Botanical/></g></g>}
 </svg>
}
