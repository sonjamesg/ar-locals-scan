import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DESK_VIEWS,parseDeskHash,formatDeskHash} from './deskHash.js';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(join(root,p),'utf8');

describe('desk hash routes',()=>{
  it('maps each section to a hash path and back',()=>{
    const pairs={
      scan:'#/scan',
      lost:'#/search',
      pending:'#/pending',
      queue:'#/lost',
      all:'#/members',
      visits:'#/visits',
      sessions:'#/sessions',
      feedback:'#/feedback',
    };
    assert.deepEqual(DESK_VIEWS,Object.keys(pairs));
    for(const [view,hash] of Object.entries(pairs)){
      assert.equal(formatDeskHash({view}),hash);
      assert.equal(parseDeskHash(hash).view,view);
    }
  });
  it('treats an empty or unknown hash as Scan',()=>{
    assert.deepEqual(parseDeskHash(''),{view:'scan',memberId:null,visitMemberId:null});
    assert.deepEqual(parseDeskHash('#'),{view:'scan',memberId:null,visitMemberId:null});
    assert.equal(parseDeskHash('#/nope').view,'scan');
    assert.equal(formatDeskHash({view:'add'}),'#/scan');
  });
  it('round-trips a member profile as #/members/:id',()=>{
    const id='11111111-2222-4333-8444-555555555555';
    assert.equal(formatDeskHash({view:'all',memberId:id}),`#/members/${id}`);
    assert.deepEqual(parseDeskHash(`#/members/${id}`),{view:'all',memberId:id,visitMemberId:null});
    assert.equal(parseDeskHash('#/visits/'+id).visitMemberId,id);
    assert.equal(parseDeskHash('#/members/a%20b').memberId,'a b');
  });
  it('accepts aliases so old or typed paths still work',()=>{
    assert.equal(parseDeskHash('#/search').view,'lost');
    assert.equal(parseDeskHash('#/users').view,'lost');
    assert.equal(parseDeskHash('#/lost-cards').view,'queue');
    assert.equal(parseDeskHash('#/queue').view,'queue');
    assert.equal(parseDeskHash('#/all').view,'all');
  });
  it('main uses hash routing, highlights the active tab, and keeps Scan focus',()=>{
    const m=read('main.jsx');
    assert.match(m,/parseDeskHash/);
    assert.match(m,/formatDeskHash/);
    assert.match(m,/hashchange/);
    assert.match(m,/view==='sessions'/);
    assert.match(m,/>Sessions</);
    assert.match(m,/go\('all',\{memberId:/);
    assert.match(m,/id="scan"/);
    assert.match(m,/autoFocus/);
    assert.match(m,/if\(view==='scan'\) focus\(\)/);
    assert.match(m,/onDone=\{\(\)=>go\('queue'\)\}/);
    assert.doesNotMatch(m,/\u2014|&mdash;/);
  });
});
