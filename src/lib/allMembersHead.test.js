import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(join(root,p),'utf8');

describe('All members header (original tiles, batch in Advanced)',()=>{
  const a=read('components/AllMembersPanel.jsx');
  const css=read('styles.css');
  it('keeps the original six stat tiles and two filter chip rows',()=>{
    assert.match(a,/className="am-stats"/);
    assert.match(a,/<span>Members<\/span>/);
    assert.match(a,/<span>Checkable<\/span>/);
    assert.match(a,/<span>Unchecked<\/span>/);
    assert.match(a,/<span>Active<\/span>/);
    assert.match(a,/<span>Cancelled<\/span>/);
    assert.match(a,/<span>Need card<\/span>/);
    assert.match(a,/className="am-filter"/);
    assert.match(a,/\['unchecked',`Unchecked \(\$\{unchecked\}\)`\]/);
    assert.match(a,/\['unlinked',`Unlinked \(\$\{cards\.unlinked\}\)`\]/);
    assert.doesNotMatch(a,/am-hero-n/);
    assert.doesNotMatch(a,/Members on the desk/);
  });
  it('hides batch check behind a simple Advanced toggle, closed by default',()=>{
    assert.match(a,/ADV_KEY='ar-desk-all-members-advanced'/);
    assert.match(a,/useState\(\(\)=>readAdv\(\)\)/);
    assert.match(a,/>Advanced </);
    assert.match(a,/aria-expanded=\{adv\}/);
    assert.match(a,/\(adv\|\|busy\)&&/);
    assert.match(a,/Batch size/);
    assert.match(a,/>Check \{n\}</);
    assert.ok(a.indexOf('className="am-adv"') < a.indexOf('className="batch-card"'));
    assert.ok(a.indexOf('className="am-adv"') < a.indexOf('className="am-filter"'));
    assert.match(a,/localStorage\.getItem\(ADV_KEY\)\)==='1'/);
    assert.match(css,/\.am-adv-toggle\{/);
  });
  it('keeps pagination and has no em dashes',()=>{
    assert.match(a,/>Previous</);
    assert.match(a,/>Next</);
    assert.match(a,/scrollToPageTop\(\)/);
    assert.doesNotMatch(a,/\u2014|&mdash;/);
  });
  it('solid filled tile backgrounds with white text, no grey border',()=>{
    assert.match(a,/className="am-stat checkable"/);
    assert.match(a,/className="am-stat need"/);
    assert.match(css,/\.am-stat\{[^}]*background:#263241/);
    assert.match(css,/\.am-stat\.checkable\{background:#3a4b5c\}/);
    assert.match(css,/\.am-stat\.warn\{background:#a34b00\}/);
    assert.match(css,/\.am-stat\.ok\{background:#17663a\}/);
    assert.match(css,/\.am-stat\.bad\{background:#a11b14\}/);
    assert.match(css,/\.am-stat\.need\{background:#9a3412\}/);
    assert.match(css,/\.am-stat b\{[^}]*color:#fff/);
    assert.match(css,/\.am-stat span\{[^}]*color:rgba\(255,255,255,\.88\)/);
    assert.doesNotMatch(css,/\.am-stat\{[^}]*border:1\.5px solid/);
  });
});
