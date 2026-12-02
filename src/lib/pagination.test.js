import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  PAGE_SIZES,DEFAULT_PAGE_SIZE,PAGE_SIZE_KEY,
  readPageSize,writePageSize,pageCount,clampPage,pageSlice,showingLabel,pageItems,scrollToPageTop
} from './pagination.js';

describe('all-members pagination',()=>{
  it('offers 10, 20, 50, 100, 200 and defaults to 50',()=>{
    assert.deepEqual(PAGE_SIZES,[10,20,50,100,200]);
    assert.equal(DEFAULT_PAGE_SIZE,50);
  });
  it('reads a remembered page size and falls back to 50',()=>{
    const mem={getItem:k=>k===PAGE_SIZE_KEY?'20':null,setItem(){}};
    assert.equal(readPageSize(mem),20);
    assert.equal(readPageSize({getItem:()=> '7'}),50);
    assert.equal(readPageSize({getItem:()=>{throw new Error('blocked');}}),50);
  });
  it('remembers only allowed page sizes',()=>{
    const saved={};
    const mem={getItem:k=>saved[k],setItem:(k,v)=>{saved[k]=String(v);}};
    assert.equal(writePageSize(100,mem),100);
    assert.equal(saved[PAGE_SIZE_KEY],'100');
    assert.equal(writePageSize(12,mem),50);
    assert.equal(saved[PAGE_SIZE_KEY],'50');
  });
  it('counts pages and clamps when the list shrinks',()=>{
    assert.equal(pageCount(968,50),20);
    assert.equal(pageCount(0,50),1);
    assert.equal(pageCount(50,50),1);
    assert.equal(pageCount(51,50),2);
    assert.equal(clampPage(20,968,50),20);
    assert.equal(clampPage(20,40,50),1);
    assert.equal(clampPage(0,968,50),1);
    assert.equal(clampPage('x',968,50),1);
    assert.equal(clampPage(3,200,200),1);
  });
  it('slices the current page and labels the range',()=>{
    const list=Array.from({length:968},(_,i)=>i+1);
    assert.deepEqual(pageSlice(list,1,50),[...Array(50)].map((_,i)=>i+1));
    assert.deepEqual(pageSlice(list,20,50),Array.from({length:18},(_,i)=>951+i));
    assert.deepEqual(pageSlice(list,99,50),Array.from({length:18},(_,i)=>951+i));
    assert.equal(showingLabel(1,50,968),'Showing 1-50 of 968');
    assert.equal(showingLabel(20,50,968),'Showing 951-968 of 968');
    assert.equal(showingLabel(1,50,0),'Showing 0 of 0');
  });
  it('builds a compact page list (1 2 3 ... 10)',()=>{
    assert.deepEqual(pageItems(1,1),[1]);
    assert.deepEqual(pageItems(3,7),[1,2,3,4,5,6,7]);
    assert.deepEqual(pageItems(1,10),[1,2,3,4,'...',10]);
    assert.deepEqual(pageItems(5,10),[1,'...',4,5,6,'...',10]);
    assert.deepEqual(pageItems(10,10),[1,'...',7,8,9,10]);
  });
  it('scrolls to the very top of the page, not the first list row',()=>{
    assert.equal(typeof scrollToPageTop,'function');
    assert.doesNotThrow(()=>scrollToPageTop());
    const src=readFileSync(join(dirname(fileURLToPath(import.meta.url)),'pagination.js'),'utf8');
    assert.match(src,/window\.scrollTo\(opts\)/);
    assert.match(src,/opts=\{top:0/);
    assert.match(src,/documentElement/);
    assert.match(src,/getElementById\('root'\)/);
    assert.match(src,/\.app, \.main/);
  });
  it('All members list is paged, not capped at 300',()=>{
    const src=readFileSync(join(dirname(fileURLToPath(import.meta.url)),'../components/AllMembersPanel.jsx'),'utf8');
    assert.doesNotMatch(src,/slice\(0,\s*300\)/);
    assert.doesNotMatch(src,/Showing 300 of/);
    assert.doesNotMatch(src,/Filter to narrow/);
    assert.match(src,/pageSlice\(/);
    assert.match(src,/showingLabel\(/);
    assert.match(src,/>Previous</);
    assert.match(src,/>Next</);
    assert.match(src,/PAGE_SIZES/);
    assert.match(src,/writePageSize/);
    assert.match(src,/setPage\(1\)/);
    assert.match(src,/scrollToPageTop\(\)/);
    assert.doesNotMatch(src,/scrollIntoView/);
    assert.doesNotMatch(src,/\u2014|&mdash;/);
  });
});
