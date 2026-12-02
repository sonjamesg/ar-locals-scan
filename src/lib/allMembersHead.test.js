import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(join(root,p),'utf8');

describe('All members header v2',()=>{
  const a=read('components/AllMembersPanel.jsx');
  const css=read('styles.css');
  it('uses a hero member count and drops the 6-tile / Checkable strip',()=>{
    assert.match(a,/am-hero-n/);
    assert.match(a,/Members on the desk/);
    assert.doesNotMatch(a,/Checkable/);
    assert.doesNotMatch(a,/am-stats/);
    assert.doesNotMatch(a,/am-filter/);
  });
  it('groups filters as labelled Status and Card controls, with search beside the hero',()=>{
    assert.match(a,/aria-label="Status"/);
    assert.match(a,/aria-label="Card"/);
    assert.match(a,/label="Need card"/);
    assert.match(a,/Members with no fob linked yet/);
    assert.match(a,/className="big-input am-search"/);
    assert.match(a,/setSf\('unchecked'\)|setSf\(sf==='unchecked'\?'all':'unchecked'\)/);
    assert.match(a,/setCf\(cf==='unlinked'\?'all':'unlinked'\)/);
  });
  it('hides batch check behind a closed Advanced toggle (remembered, default closed)',()=>{
    assert.match(a,/ADV_KEY='ar-desk-all-members-advanced'/);
    assert.match(a,/useState\(\(\)=>readAdv\(\)\)/);
    assert.match(a,/>Advanced </);
    assert.match(a,/aria-expanded=\{adv\}/);
    assert.match(a,/\(adv\|\|busy\)&&<div className="am-adv-body">/);
    assert.match(a,/Batch size/);
    assert.match(a,/>Check \{n\}</);
    // Batch controls are not rendered on the default (closed, idle) view
    const body=a.slice(a.indexOf('className="am-adv"'));
    assert.ok(a.indexOf('className="am-adv"') < a.indexOf('className="batch-card"'));
    assert.match(body,/\(adv\|\|busy\)&&<div className="am-adv-body">[\s\S]*batch-card/);
    assert.match(a,/localStorage\.getItem\(ADV_KEY\)\)==='1'/);
  });
  it('styles the header in navy and white, with no em dashes',()=>{
    assert.match(css,/\.am-hero-n\{[^}]*color:var\(--brand\)/);
    assert.match(css,/\.am-seg-btn\.on\{[^}]*background:var\(--brand\)/);
    assert.match(css,/\.am-adv-toggle\{[^}]*font:600 12px/);
    assert.doesNotMatch(a,/\u2014|&mdash;/);
    assert.doesNotMatch(css,/\u2014|&mdash;/);
  });
});
