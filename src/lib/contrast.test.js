import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
function lum(hex){const h=hex.replace('#','');const[r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);const f=c=>c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)}
function ratio(a,b){const[L1,L2]=[lum(a),lum(b)].sort((x,y)=>y-x);return (L1+0.05)/(L2+0.05)}
const brand='#263241';
describe('brand contrast WCAG AA',()=>{
  it('white on brand header >=4.5',()=>assert.ok(ratio('#FFFFFF',brand)>=4.5));
  it('body text on page bg >=4.5',()=>assert.ok(ratio('#1a232b','#f5f7f9')>=4.5));
  it('muted text on page bg >=4.5',()=>assert.ok(ratio('#3f4f5a','#f5f7f9')>=4.5));
  it('brand on white >=3',()=>assert.ok(ratio(brand,'#FFFFFF')>=3));
  it('success/error on soft bgs >=4.5',()=>{assert.ok(ratio('#17663a','#e6f5ec')>=4.5);assert.ok(ratio('#a11b14','#fceceb')>=4.5);});
});

describe('NEW badge contrast',()=>{
  it('white on brand navy meets AA',()=>assert.ok(ratio('#FFFFFF',brand)>=4.5));
});
describe('status colour contrast',()=>{
  it('warn orange on warn bg meets large-text AA',()=>assert.ok(ratio('#c05600','#fff4e8')>=3));
  it('ok green on ok bg meets large-text AA',()=>assert.ok(ratio('#17663a','#e6f5ec')>=3));
  it('bad red on bad bg meets large-text AA',()=>assert.ok(ratio('#a11b14','#fceceb')>=3));
});
describe('scan Clear button',()=>{
  it('white on success green meets AA',()=>assert.ok(ratio('#FFFFFF','#17663a')>=4.5));
});

describe('solid All members stat tiles',()=>{
  it('white numbers meet AA on each solid tile',()=>{
    assert.ok(ratio('#FFFFFF','#263241')>=4.5);
    assert.ok(ratio('#FFFFFF','#3a4b5c')>=4.5);
    assert.ok(ratio('#FFFFFF','#a34b00')>=4.5);
    assert.ok(ratio('#FFFFFF','#17663a')>=4.5);
    assert.ok(ratio('#FFFFFF','#a11b14')>=4.5);
    assert.ok(ratio('#FFFFFF','#9a3412')>=4.5);
  });
  it('slightly transparent labels still meet AA',()=>{
    // rgba(255,255,255,.88) composited on each tile
    assert.ok(ratio('#e5e6e8','#263241')>=4.5);
    assert.ok(ratio('#e7e9eb','#3a4b5c')>=4.5);
    assert.ok(ratio('#f4e9e0','#a34b00')>=4.5);
    assert.ok(ratio('#e3ede7','#17663a')>=4.5);
    assert.ok(ratio('#f4e4e3','#a11b14')>=4.5);
    assert.ok(ratio('#f3e7e3','#9a3412')>=4.5);
  });
});
