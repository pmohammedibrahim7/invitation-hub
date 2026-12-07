export function pageItems(current:number,last:number):(number|'gap')[]{
 const pages=new Set([1,last]);for(let page=Math.max(1,current-2);page<=Math.min(last,current+2);page++)pages.add(page);
 const result:(number|'gap')[]=[];for(const page of [...pages].sort((a,b)=>a-b)){const previous=result.at(-1);if(typeof previous==='number'&&page>previous+1){if(page===previous+2)result.push(previous+1);else result.push('gap')}result.push(page)}return result;
}
export default function PublicPagination({current,last,total}:{current:number;last:number;total:number}){
 const href=(page:number)=>{const query=new URLSearchParams(location.search);query.set('page',String(page));return location.pathname+'?'+query};
 return <nav className="sp-pagination sp-numbered-pagination" aria-label="Template pages"><div className="sp-page-links">{current>1?<a className="sp-page-direction" href={href(current-1)} rel="prev">Previous</a>:<span className="sp-page-direction" aria-disabled="true">Previous</span>}{pageItems(current,last).map((page,index)=>page==='gap'?<span className="sp-page-gap" key={'gap'+index}>…</span>:page===current?<span className="sp-page-number is-current" key={page} aria-current="page" aria-label={'Page '+page}>{page}</span>:<a className="sp-page-number" key={page} href={href(page)} aria-label={'Go to page '+page}>{page}</a>)}{current<last?<a className="sp-page-direction" href={href(current+1)} rel="next">Next</a>:<span className="sp-page-direction" aria-disabled="true">Next</span>}</div><p>Page {current} of {last} · {total} designs</p></nav>;
}
