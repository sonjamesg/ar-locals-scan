export const PAGE_SIZES=[10,20,50,100,200];
export const DEFAULT_PAGE_SIZE=50;
export const PAGE_SIZE_KEY='ar-desk-all-members-page-size';

export function readPageSize(store){
  try{
    const s=store??(typeof localStorage!=='undefined'?localStorage:null);
    const n=Number(s?.getItem(PAGE_SIZE_KEY));
    return PAGE_SIZES.includes(n)?n:DEFAULT_PAGE_SIZE;
  }catch{return DEFAULT_PAGE_SIZE;}
}

export function writePageSize(n,store){
  const size=PAGE_SIZES.includes(Number(n))?Number(n):DEFAULT_PAGE_SIZE;
  try{(store??(typeof localStorage!=='undefined'?localStorage:null))?.setItem(PAGE_SIZE_KEY,String(size));}catch{}
  return size;
}

export function pageCount(total,pageSize){
  const size=Math.max(1,Number(pageSize)||DEFAULT_PAGE_SIZE);
  const n=Math.max(0,Number(total)||0);
  return Math.max(1,Math.ceil(n/size)||1);
}

export function clampPage(page,total,pageSize){
  const pages=pageCount(total,pageSize);
  const p=Math.max(1,Math.floor(Number(page)||1));
  return Math.min(p,pages);
}

export function pageSlice(list,page,pageSize){
  const rows=Array.isArray(list)?list:[];
  const size=Math.max(1,Number(pageSize)||DEFAULT_PAGE_SIZE);
  const p=clampPage(page,rows.length,size);
  const start=(p-1)*size;
  return rows.slice(start,start+size);
}

export function showingLabel(page,pageSize,total){
  const n=Math.max(0,Number(total)||0);
  if(!n) return 'Showing 0 of 0';
  const size=Math.max(1,Number(pageSize)||DEFAULT_PAGE_SIZE);
  const p=clampPage(page,n,size);
  const start=(p-1)*size+1;
  const end=Math.min(p*size,n);
  return `Showing ${start}-${end} of ${n}`;
}

/** Compact page list, e.g. 1 2 3 ... 10 or 1 ... 4 5 6 ... 10. */
export function pageItems(page,pages){
  const last=Math.max(0,Number(pages)||0);
  if(last<=0) return [];
  const p=Math.min(Math.max(1,Math.floor(Number(page)||1)),last);
  if(last<=7) return Array.from({length:last},(_,i)=>i+1);
  const keep=new Set([1,last,p,p-1,p+1]);
  if(p<=3){keep.add(2);keep.add(3);keep.add(4);}
  if(p>=last-2){keep.add(last-1);keep.add(last-2);keep.add(last-3);}
  const nums=[...keep].filter(n=>n>=1&&n<=last).sort((a,b)=>a-b);
  const out=[];
  let prev=0;
  for(const n of nums){
    if(prev&&n-prev>1){
      if(n-prev===2) out.push(prev+1);
      else out.push('...');
    }
    out.push(n);
    prev=n;
  }
  return out;
}

/** Jump to the very top of the desk (header and nav visible), not the first list row. */
export function scrollToPageTop(){
  if(typeof window==='undefined'||typeof document==='undefined') return;
  try{
    const opts={top:0,left:0,behavior:'auto'};
    window.scrollTo(opts);
    const seen=new Set();
    const add=el=>{
      if(!el||seen.has(el)) return;
      seen.add(el);
      try{
        if(typeof el.scrollTo==='function') el.scrollTo(opts);
        else{el.scrollTop=0;el.scrollLeft=0;}
      }catch{}
    };
    add(document.scrollingElement);
    add(document.documentElement);
    add(document.body);
    add(document.getElementById('root'));
    document.querySelectorAll('.app, .main').forEach(add);
  }catch{}
}
