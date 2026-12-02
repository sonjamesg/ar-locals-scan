/** Hash routes for the Locals Card Desk (GitHub Pages has no server rewrites). */
export const DESK_VIEWS=['scan','lost','pending','queue','all','visits','sessions','feedback'];

const VIEW_TO_PATH={
  scan:'scan',
  lost:'search',
  pending:'pending',
  queue:'lost',
  all:'members',
  visits:'visits',
  sessions:'sessions',
  feedback:'feedback',
};

const PATH_TO_VIEW={
  scan:'scan',
  search:'lost',
  users:'lost',
  pending:'pending',
  lost:'queue',
  'lost-cards':'queue',
  queue:'queue',
  members:'all',
  all:'all',
  visits:'visits',
  sessions:'sessions',
  feedback:'feedback',
};

function decodePart(s){
  try{return decodeURIComponent(s);}catch{return s;}
}

export function parseDeskHash(hash){
  const raw=String(hash||'').replace(/^#/,'').trim();
  const path=raw.replace(/^\/+/,'').replace(/\/+$/,'');
  const parts=path?path.split('/').filter(Boolean):[];
  const first=(parts[0]||'scan').toLowerCase();
  const view=PATH_TO_VIEW[first]||'scan';
  const id=parts[1]?decodePart(parts[1]):null;
  return {
    view,
    memberId:view==='all'?id:null,
    visitMemberId:view==='visits'?id:null,
  };
}

export function formatDeskHash({view='scan',memberId=null,visitMemberId=null}={}){
  const v=DESK_VIEWS.includes(view)?view:'scan';
  const path=VIEW_TO_PATH[v]||'scan';
  if(v==='all'&&memberId) return `#/members/${encodeURIComponent(memberId)}`;
  if(v==='visits'&&visitMemberId) return `#/visits/${encodeURIComponent(visitMemberId)}`;
  return `#/${path}`;
}
