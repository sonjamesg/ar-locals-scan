import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeChatBody,normalizeDeviceName,newDeviceId,mergeMessages,unreadCount,latestStamp,badgeText,formatChatTime,showSender,previewText,isMine,CHAT_BODY_MAX,CHAT_NAME_MAX} from './deskChat.js';

const m=(id,dev,iso,body='x')=>({id,device_id:dev,device_name:dev,body,created_at:iso});

describe('deskChat helpers',()=>{
  it('body: trims, rejects blank and over limit',()=>{
    assert.deepEqual(normalizeChatBody('  hi  '),{ok:true,value:'hi'});
    assert.equal(normalizeChatBody('   ').ok,false);
    assert.equal(normalizeChatBody(null).ok,false);
    assert.equal(normalizeChatBody('a'.repeat(CHAT_BODY_MAX)).ok,true);
    assert.equal(normalizeChatBody('a'.repeat(CHAT_BODY_MAX+1)).ok,false);
  });
  it('device name: collapses spaces, limits length',()=>{
    assert.deepEqual(normalizeDeviceName('  Front   desk '),{ok:true,value:'Front desk'});
    assert.equal(normalizeDeviceName('').ok,false);
    assert.equal(normalizeDeviceName('n'.repeat(CHAT_NAME_MAX+1)).ok,false);
  });
  it('device id is long enough and varies',()=>{
    const a=newDeviceId();const b=newDeviceId();
    assert.ok(a.length>=8&&a.length<=64);assert.notEqual(a,b);
  });
  it('merge: dedupes by id, sorts oldest first, caps',()=>{
    const a=[m('1','a','2026-12-02T10:00:00Z'),m('2','b','2026-12-02T10:01:00Z')];
    const out=mergeMessages(a,[m('2','b','2026-12-02T10:01:00Z'),m('0','c','2026-12-02T09:00:00Z')]);
    assert.deepEqual(out.map(x=>x.id),['0','1','2']);
    assert.deepEqual(mergeMessages(out,[],2).map(x=>x.id),['1','2']);
    assert.deepEqual(mergeMessages(null,null),[]);
  });
  it('unread counts only other devices after last seen',()=>{
    const list=[m('1','me','2026-12-02T10:00:00Z'),m('2','x','2026-12-02T10:01:00Z'),m('3','y','2026-12-02T10:05:00Z')];
    assert.equal(unreadCount(list,'me',null),2);
    assert.equal(unreadCount(list,'me','2026-12-02T10:01:00Z'),1);
    assert.equal(unreadCount(list,'me','2026-12-02T10:05:00Z'),0);
    assert.equal(unreadCount([],'me',null),0);
  });
  it('latestStamp and badgeText',()=>{
    assert.equal(latestStamp([]),null);
    assert.equal(latestStamp([m('1','a','2026-12-02T10:00:00Z')]),'2026-12-02T10:00:00Z');
    assert.equal(badgeText(3),'3');assert.equal(badgeText(12),'9+');
  });
  it('isMine',()=>{assert.equal(isMine(m('1','me','2026-12-02T10:00:00Z'),'me'),true);assert.equal(isMine(m('1','x','2026-12-02T10:00:00Z'),'me'),false);assert.equal(isMine(null,'me'),false);});
  it('time is Europe/London (summer is UTC+1)',()=>{
    const now=new Date('2026-07-01T12:00:00Z');
    assert.equal(formatChatTime('2026-07-01T10:30:00Z',now),'11:30');
    assert.equal(formatChatTime('2026-12-02T10:30:00Z',new Date('2026-12-02T12:00:00Z')),'10:30');
    assert.equal(formatChatTime('2026-12-01T10:30:00Z',new Date('2026-12-02T12:00:00Z')),'1 Dec 10:30');
    assert.equal(formatChatTime('nope'),'');
  });
  it('showSender groups consecutive messages',()=>{
    const l=[m('1','a','2026-12-02T10:00:00Z'),m('2','a','2026-12-02T10:01:00Z'),m('3','b','2026-12-02T10:02:00Z'),m('4','b','2026-12-02T10:30:00Z')];
    assert.deepEqual(l.map((_,i)=>showSender(l,i)),[true,false,true,true]);
  });
  it('previewText flattens and shortens, no em dash introduced',()=>{
    assert.equal(previewText({body:'a\n b'}),'a b');
    assert.ok(previewText({body:'x'.repeat(200)}).length<=80);
    assert.ok(!/\u2014/.test(previewText({body:'x'.repeat(200)})));
  });
});
