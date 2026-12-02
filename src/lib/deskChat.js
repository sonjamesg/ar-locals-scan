/** Pure helpers for the quick internal desk chat. */
export const CHAT_BODY_MAX=1000;
export const CHAT_NAME_MAX=40;
export const CHAT_KEEP=100;
export const CHAT_KEY_ID='ar_chat_device_id';
export const CHAT_KEY_NAME='ar_chat_device_name';
export const CHAT_KEY_SOUND='ar_chat_sound';

export function normalizeChatBody(raw){
  const t=String(raw??'').replace(/\r\n/g,'\n').trim();
  if(!t) return {ok:false,error:'Message cannot be blank'};
  if(t.length>CHAT_BODY_MAX) return {ok:false,error:`Message is too long (max ${CHAT_BODY_MAX} characters)`};
  return {ok:true,value:t};
}

export function normalizeDeviceName(raw){
  const t=String(raw??'').replace(/\s+/g,' ').trim();
  if(!t) return {ok:false,error:'Please enter a name for this device'};
  if(t.length>CHAT_NAME_MAX) return {ok:false,error:`Name is too long (max ${CHAT_NAME_MAX} characters)`};
  return {ok:true,value:t};
}

/** Random id, at least 8 chars to satisfy the DB check. */
export function newDeviceId(rand=Math.random){
  let s='';const a='abcdefghijklmnopqrstuvwxyz0123456789';
  for(let i=0;i<16;i++) s+=a[Math.floor(rand()*a.length)];
  return 'dev-'+s;
}

/** Merge messages by id, oldest first, keep the newest `keep`. */
export function mergeMessages(existing,incoming,keep=CHAT_KEEP){
  const map=new Map();
  for(const m of [...(existing||[]),...(incoming||[])]){if(m&&m.id) map.set(m.id,m);}
  const all=[...map.values()].sort((a,b)=>{const d=new Date(a.created_at)-new Date(b.created_at);return d||String(a.id).localeCompare(String(b.id));});
  return all.length>keep?all.slice(all.length-keep):all;
}

export const isMine=(m,deviceId)=>!!m&&!!deviceId&&m.device_id===deviceId;

/** Messages from other devices newer than the last one seen (ISO string or null). */
export function unreadCount(messages,deviceId,lastSeenIso){
  const seen=lastSeenIso?new Date(lastSeenIso).getTime():0;
  return (messages||[]).filter(m=>!isMine(m,deviceId)&&new Date(m.created_at).getTime()>seen).length;
}

export const latestStamp=messages=>{const l=(messages||[])[(messages||[]).length-1];return l?l.created_at:null;};

export function badgeText(n){return n>9?'9+':String(n);}

const TZ='Europe/London';
/** Time for today, short date plus time for older messages. All in Europe/London. */
export function formatChatTime(iso,now=new Date()){
  const d=new Date(iso);
  if(Number.isNaN(d.getTime())) return '';
  const day=x=>x.toLocaleDateString('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
  const time=d.toLocaleTimeString('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit'});
  if(day(d)===day(now)) return time;
  return d.toLocaleDateString('en-GB',{timeZone:TZ,day:'numeric',month:'short'})+' '+time;
}

/** Group flag: show the sender name only when the previous message is from someone else. */
export function showSender(messages,i){
  const m=messages[i];if(!m) return false;
  const p=messages[i-1];
  return !p||p.device_id!==m.device_id||(new Date(m.created_at)-new Date(p.created_at))>5*60*1000;
}

/** Short preview for the pop up toast. */
export function previewText(m,max=80){
  const t=String(m?.body||'').replace(/\s+/g,' ').trim();
  return t.length>max?t.slice(0,max-3).trimEnd()+'...':t;
}
