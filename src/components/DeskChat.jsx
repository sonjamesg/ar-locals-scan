import {useCallback,useEffect,useRef,useState} from 'react';
import {noDash} from '../lib/noDash.js';
import {sb} from '../lib.js';
import {
  CHAT_BODY_MAX,CHAT_NAME_MAX,CHAT_KEEP,CHAT_KEY_ID,CHAT_KEY_NAME,CHAT_KEY_SOUND,
  normalizeChatBody,normalizeDeviceName,newDeviceId,mergeMessages,unreadCount,latestStamp,
  badgeText,formatChatTime,showSender,previewText,isMine
} from '../lib/deskChat.js';

const SEEN_KEY='ar_chat_seen';
const POLL_MS=20000;
const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
const write=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};

function IconChat(){return <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.7 8.7 0 0 1-3.6-.8L3 21l1.9-5A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4z"/></svg>;}
function IconSend(){return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;}

function beep(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C();const o=c.createOscillator();const g=c.createGain();o.type='sine';o.frequency.value=880;g.gain.value=.06;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.15);setTimeout(()=>c.close(),400);}catch{}}

/** Quick internal chat between desk devices. Bubble bottom right, never takes focus from the scan box on its own. */
export default function DeskChat({onClosed}){
  const[deviceId]=useState(()=>{let id=read(CHAT_KEY_ID);if(!id||id.length<8){id=newDeviceId();write(CHAT_KEY_ID,id);}return id;});
  const[name,setName]=useState(()=>read(CHAT_KEY_NAME)||'');
  const[open,setOpen]=useState(false);
  const[msgs,setMsgs]=useState([]);
  const[seen,setSeen]=useState(()=>read(SEEN_KEY)||null);
  const[draft,setDraft]=useState('');
  const[nameDraft,setNameDraft]=useState('');
  const[editing,setEditing]=useState(false);
  const[err,setErr]=useState('');
  const[busy,setBusy]=useState(false);
  const[pop,setPop]=useState(null);
  const[sound,setSound]=useState(()=>read(CHAT_KEY_SOUND)==='1');
  const loaded=useRef(false);
  const openRef=useRef(false);openRef.current=open;
  const soundRef=useRef(sound);soundRef.current=sound;
  const msgsRef=useRef([]);msgsRef.current=msgs;
  const listEl=useRef(null);const inputEl=useRef(null);const nameEl=useRef(null);const popTimer=useRef(null);

  const markSeen=useCallback(list=>{const s=latestStamp(list);if(s){setSeen(s);write(SEEN_KEY,s);}},[]);

  const ingest=useCallback((incoming,{notify=true}={})=>{
    if(!incoming||!incoming.length)return;
    const known=new Set(msgsRef.current.map(m=>m.id));
    const fresh=incoming.filter(m=>m&&!known.has(m.id));
    const merged=mergeMessages(msgsRef.current,incoming,CHAT_KEEP);
    msgsRef.current=merged;setMsgs(merged);
    if(openRef.current){markSeen(merged);return;}
    if(!notify)return;
    const theirs=fresh.filter(m=>!isMine(m,deviceId));
    if(theirs.length){
      const last=theirs[theirs.length-1];
      setPop({id:last.id,name:last.device_name,text:previewText(last)});
      clearTimeout(popTimer.current);popTimer.current=setTimeout(()=>setPop(null),7000);
      if(soundRef.current)beep();
    }
  },[deviceId,markSeen]);

  const load=useCallback(async()=>{
    try{
      const{data,error}=await sb.rpc('list_desk_chat',{p_limit:CHAT_KEEP});
      if(error||!Array.isArray(data))return;
      const first=!loaded.current;loaded.current=true;
      if(first){
        // first load: nothing is a pop up. A brand new device starts with everything read.
        const merged=mergeMessages(msgsRef.current,data,CHAT_KEEP);msgsRef.current=merged;setMsgs(merged);
        if(!read(SEEN_KEY))markSeen(merged);
      }else ingest(data);
    }catch{}
  },[ingest,markSeen]);

  // load + realtime broadcast + slow poll as a safety net
  useEffect(()=>{
    load();
    let ch=null;
    try{
      ch=sb.channel('desk-chat').on('broadcast',{event:'msg'},p=>{const m=p&&p.payload;if(m&&m.id)ingest([m]);}).subscribe(st=>{if(st==='SUBSCRIBED')load();});
    }catch{}
    const poll=setInterval(()=>{if(document.visibilityState==='visible')load();},POLL_MS);
    const vis=()=>{if(document.visibilityState==='visible')load();};
    document.addEventListener('visibilitychange',vis);
    return()=>{clearInterval(poll);document.removeEventListener('visibilitychange',vis);clearTimeout(popTimer.current);try{ch&&sb.removeChannel(ch);}catch{}};
  },[load,ingest]);

  // opening: mark read, focus the chat box (user clicked, so this is intended)
  useEffect(()=>{
    if(!open)return;
    markSeen(msgsRef.current);setPop(null);
    const t=setTimeout(()=>{(name?inputEl.current:nameEl.current)?.focus();},30);
    return()=>clearTimeout(t);
  },[open]); // eslint-disable-line
  useEffect(()=>{if(open)markSeen(msgs);},[msgs,open,markSeen]);
  useEffect(()=>{const el=listEl.current;if(el)el.scrollTop=el.scrollHeight;},[msgs,open,editing,name]);

  const close=()=>{setOpen(false);setEditing(false);setErr('');onClosed&&onClosed();};
  const unread=unreadCount(msgs,deviceId,seen);

  async function send(){
    if(busy)return;
    const b=normalizeChatBody(draft);if(!b.ok){setErr(b.error);return;}
    setBusy(true);setErr('');const text=draft;setDraft('');
    try{
      const{data,error}=await sb.rpc('send_desk_chat',{p_device_id:deviceId,p_device_name:name,p_body:b.value});
      if(error){setDraft(text);setErr(noDash(error.message||'Could not send'));}
      else{const row=Array.isArray(data)?data[0]:data;if(row)ingest([row],{notify:false});}
    }catch(e){setDraft(text);setErr('Could not send. Check the connection.');}
    setBusy(false);setTimeout(()=>inputEl.current?.focus(),0);
  }

  function saveName(e){
    e&&e.preventDefault();
    const n=normalizeDeviceName(nameDraft);if(!n.ok){setErr(n.error);return;}
    setName(n.value);write(CHAT_KEY_NAME,n.value);setEditing(false);setErr('');
    setTimeout(()=>inputEl.current?.focus(),30);
  }
  const needName=!name||editing;
  const toggleSound=()=>{const v=!sound;setSound(v);write(CHAT_KEY_SOUND,v?'1':'0');if(v)beep();};

  return <div className="dchat" data-open={open?'1':'0'}>
    {open&&<section className="dchat-panel" role="dialog" aria-label="Desk chat" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}}}>
      <header className="dchat-head">
        <div className="dchat-title"><strong>Desk chat</strong>{name&&<span className="dchat-me">You are {name}</span>}</div>
        <button type="button" className="dchat-x" onClick={close} aria-label="Close chat">&times;</button>
      </header>
      {needName?
        <form className="dchat-name" onSubmit={saveName}>
          <p className="dchat-name-t">{name?'Rename this device':'What should we call this device?'}</p>
          <p className="dchat-name-s">For example Front desk or James&apos;s Mac. Others will see this name on your messages.</p>
          <input ref={nameEl} className="dchat-in" value={nameDraft} onChange={e=>setNameDraft(e.target.value)} maxLength={CHAT_NAME_MAX} placeholder="Device name" aria-label="Device name" autoComplete="off"/>
          {err&&<div className="dchat-err" role="alert">{err}</div>}
          <div className="dchat-name-row"><button type="submit" className="btn primary">{name?'Save':'Start chatting'}</button>{name&&<button type="button" className="btn ghost" onClick={()=>{setEditing(false);setErr('');}}>Cancel</button>}</div>
        </form>
      :<>
        <div className="dchat-list" ref={listEl} aria-live="polite">
          {msgs.length===0&&<div className="dchat-empty">No messages yet. Say hello to the other desks.</div>}
          {msgs.map((m,i)=>{const mine=isMine(m,deviceId);const head=showSender(msgs,i);
            return <div key={m.id} className={`dchat-row ${mine?'mine':'theirs'}`}>
              {head&&<div className="dchat-meta">{!mine&&<b>{m.device_name}</b>}<span>{formatChatTime(m.created_at)}</span></div>}
              <div className="dchat-msg">{m.body}</div>
            </div>;})}
        </div>
        {err&&<div className="dchat-err" role="alert">{err}</div>}
        <div className="dchat-compose">
          <input ref={inputEl} className="dchat-in" value={draft} maxLength={CHAT_BODY_MAX} placeholder="Type a message" aria-label="Chat message" autoComplete="off"
            onChange={e=>{setDraft(e.target.value);if(err)setErr('');}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send();}}}/>
          <button type="button" className="dchat-send" onClick={send} disabled={busy||!draft.trim()} aria-label="Send message"><IconSend/></button>
        </div>
        <div className="dchat-foot">
          <button type="button" className="dchat-link" onClick={()=>{setNameDraft(name);setEditing(true);setErr('');}}>Change name</button>
          <label className="dchat-snd"><input type="checkbox" checked={sound} onChange={toggleSound}/> Sound</label>
        </div>
      </>}
    </section>}
    {!open&&pop&&<button type="button" className="dchat-pop" onMouseDown={e=>e.preventDefault()} onClick={()=>setOpen(true)}><b>{pop.name}</b><span>{pop.text}</span></button>}
    <button type="button" className={`dchat-bubble ${unread>0&&!open?'has-unread':''}`} aria-label={unread>0?`Open desk chat, ${unread} unread`:'Open desk chat'} aria-expanded={open}
      onMouseDown={e=>e.preventDefault()} onClick={()=>open?close():setOpen(true)}>
      <IconChat/>
      {unread>0&&!open&&<span className="dchat-badge" aria-hidden="true">{badgeText(unread)}</span>}
    </button>
  </div>;
}
