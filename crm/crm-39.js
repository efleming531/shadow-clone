/* ---------- Knowledge tab (Dec 13 2026) ----------
   What the content engine knows about the business, editable by Eric:
   Business facts · How we sound · Customers · What works (content_kb rows), and the engine's
   weekly proposals to change its own rules (content_proposals) with Approve / Decline.
   The engine reads content_kb before every build and only applies proposals marked approved.
   Owners/admins only (RLS: private.is_admin()). Loaded from config.js YUZU_EXT after crm-38. */
(function(){
  if(typeof setView!=="function"||typeof renderAll!=="function")return;
  TAB_NAMES.kb="Knowledge";
  function fixTabs(){["owner","admin"].forEach(r=>{const a=ROLE_TABS[r];if(!a||a.includes("kb"))return;const i=a.indexOf("content");a.splice(i>=0?i+1:a.length,0,"kb")})}
  fixTabs();setTimeout(fixTabs,1200);
  if(typeof renderTabs==="function"){const _rt=renderTabs;renderTabs=function(){fixTabs();return _rt.apply(this,arguments)}}
  document.querySelector("main").insertAdjacentHTML("beforeend",'<section id="v-kb" hidden></section>');
  document.head.insertAdjacentHTML("beforeend",`<style>
  #v-kb[hidden]{display:none!important}
  #v-kb{display:grid;gap:14px;width:100%}
  .kb-hd h2{font-family:var(--display);margin:0;font-size:24px}.kb-hd p{margin:4px 0 0;color:var(--mute);font-size:13.5px;max-width:760px}
  .kb-card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:14px 16px;display:grid;gap:10px}
  .kb-card h3{margin:0;font-family:var(--display);font-size:18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .kb-card h3 small{font-family:var(--body);font-weight:400;font-size:12px;color:var(--faint)}
  .kb-card textarea{width:100%;min-height:220px;resize:vertical;background:var(--raise);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:12px;font:13.5px/1.5 var(--body)}
  .kb-card .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .kb-card .dirty{color:var(--warn);font-size:12.5px}
  .kb-prop{border-top:1px solid var(--line);padding-top:10px;display:grid;gap:6px}
  .kb-prop:first-of-type{border-top:0;padding-top:0}
  .kb-prop b{font-size:15px}.kb-prop .ev{color:var(--mute);font-size:13px;white-space:pre-wrap}
  .kb-prop .ch{background:var(--raise);border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:13px;white-space:pre-wrap}
  .kb-prop input{background:var(--raise);color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:7px 10px;flex:1;min-width:160px}
  .kb-tag{font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;border:1px solid var(--line);color:var(--mute)}
  .kb-tag.approved,.kb-tag.applied{color:#8fd19e;border-color:rgba(143,209,158,.5)}.kb-tag.declined{color:var(--bad)}
  .kb-tabs{display:flex;gap:6px;flex-wrap:wrap}
  </style>`);
  const $=s=>document.querySelector(s);
  const when=iso=>iso?new Date(iso).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"";
  let rows=null,props=null,drafts={},showDone=false,loading=false;
  const HELP={business:"What we sell, how installs work, warranty, how far we drive.",voice:"How posts should sound, and what they must never say.",customers:"Why people buy, what they love, what they ask. The engine adds new themes from reviews and texts.",playbook:"Your standing direction plus what's working. The engine rewrites the LEARNINGS part every Sunday."};
  async function load(){
    if(loading)return;loading=true;
    const [a,b]=await Promise.all([db.from("content_kb").select("*").order("sort"),db.from("content_proposals").select("*").order("created_at",{ascending:false}).limit(100)]);
    loading=false;
    if(a.error){rows=[];if(typeof toast==="function")toast("Couldn't load the knowledge base: "+a.error.message)}else rows=a.data||[];
    props=b.data||[];render();
  }
  function propHTML(p){
    const open=p.status==="open";
    return `<div class="kb-prop" data-kbp="${p.id}"><div class="row"><b>${esc(p.title)}</b><span class="kb-tag ${esc(p.status)}">${esc(p.status==="open"?"Waiting for you":p.status[0].toUpperCase()+p.status.slice(1))}</span><small style="color:var(--faint)">${esc(when(p.created_at))}</small></div>
      ${p.evidence?`<div class="ev">${esc(p.evidence)}</div>`:""}
      <div class="ch">${esc(p.change)}</div>
      ${open?`<div class="row"><input placeholder="Note for the engine (optional)" data-kbnote="${p.id}"><button class="btn sm primary" data-kbdec="approved" data-id="${p.id}">Approve</button><button class="btn sm ghost" data-kbdec="declined" data-id="${p.id}">Decline</button></div>`
        :p.eric_note?`<div class="ev">Your note: ${esc(p.eric_note)}</div>`:""}
    </div>`;
  }
  function html(){
    if(!rows)return `<div class="hint">Loading…</div>`;
    const open=(props||[]).filter(p=>p.status==="open"),done=(props||[]).filter(p=>p.status!=="open");
    return `<div class="kb-hd"><h2>Knowledge</h2><p>Everything the content engine knows about Yuzu. It reads this before it builds any post. Edit anything here and hit Save; the next run uses it. The hard rules (approval before posting, no discounts, no ad spend) can't be changed from here.</p></div>
      <div class="kb-card"><h3>Engine proposals ${open.length?`<span class="kb-tag">${open.length} waiting</span>`:""}</h3>
        <div class="hint">Every Sunday the engine looks at what you approved, what you rejected and how posts performed, and may propose changes to how it works. Nothing changes until you approve it.</div>
        ${open.length?open.map(propHTML).join(""):'<div class="hint">No proposals waiting.</div>'}
        ${done.length?`<div class="row"><button class="btn sm ghost" data-kbdone>${showDone?"Hide":"Show"} past proposals (${done.length})</button></div>${showDone?done.map(propHTML).join(""):""}`:""}
      </div>
      ${rows.map(r=>{const d=drafts[r.id];const val=d!==undefined?d:r.body;return `<div class="kb-card" data-kbsec="${esc(r.id)}"><h3>${esc(r.title)} <small>Last changed ${esc(when(r.updated_at))}${r.updated_by?" by "+esc(r.updated_by==="engine"?"the engine":r.updated_by.split("@")[0]):""}</small></h3>
        <div class="hint">${esc(HELP[r.id]||"")}</div>
        <textarea data-kbtxt="${esc(r.id)}" spellcheck="true">${esc(val)}</textarea>
        <div class="row"><button class="btn sm primary" data-kbsave="${esc(r.id)}">Save</button>${d!==undefined&&d!==r.body?'<span class="dirty">Not saved yet</span>':""}</div></div>`}).join("")}`;
  }
  function render(){
    const v=$("#v-kb");if(!v||view!=="kb")return;
    const fo=document.activeElement,fid=fo&&fo.dataset&&(fo.dataset.kbtxt||fo.dataset.kbnote),pos=fo&&fo.selectionStart;
    const keep={};v.querySelectorAll("[data-kbnote]").forEach(i=>{keep[i.dataset.kbnote]=i.value});
    v.innerHTML=html();
    v.querySelectorAll("[data-kbnote]").forEach(i=>{if(keep[i.dataset.kbnote])i.value=keep[i.dataset.kbnote]});
    if(fid){const el=v.querySelector(`[data-kbtxt="${fid}"],[data-kbnote="${fid}"]`);if(el){el.focus();try{el.setSelectionRange(pos,pos)}catch(e){}}}
  }
  async function save(id){
    const body=drafts[id];if(body===undefined)return toast("Nothing to save");
    const {error}=await db.from("content_kb").update({body,updated_at:new Date().toISOString(),updated_by:me}).eq("id",id);
    if(error)return toast("Couldn't save: "+error.message);
    const r=rows.find(x=>x.id===id);if(r){r.body=body;r.updated_at=new Date().toISOString();r.updated_by=me}
    delete drafts[id];toast("Saved ✓ the engine uses this on its next run");render();
  }
  async function decide(id,status){
    const note=(($(`[data-kbnote="${id}"]`)||{}).value||"").trim()||null;
    const {error}=await db.from("content_proposals").update({status,eric_note:note,decided_at:new Date().toISOString(),decided_by:me}).eq("id",id).eq("status","open");
    if(error)return toast("Couldn't save: "+error.message);
    toast(status==="approved"?"Approved ✓ the engine applies it on its next run":"Declined");load();
  }
  document.addEventListener("input",e=>{const t=e.target;if(t.dataset&&t.dataset.kbtxt){drafts[t.dataset.kbtxt]=t.value;const c=t.closest(".kb-card");const r=rows&&rows.find(x=>x.id===t.dataset.kbtxt);const row=c&&c.querySelector(".row");if(row){const has=row.querySelector(".dirty");const dirty=r&&t.value!==r.body;if(dirty&&!has)row.insertAdjacentHTML("beforeend",'<span class="dirty">Not saved yet</span>');if(!dirty&&has)has.remove()}}});
  document.addEventListener("click",e=>{
    const s=e.target.closest("[data-kbsave]");if(s){save(s.dataset.kbsave);return}
    const d=e.target.closest("[data-kbdec]");if(d){decide(+d.dataset.id,d.dataset.kbdec);return}
    if(e.target.closest("[data-kbdone]")){showDone=!showDone;render();return}
  });
  window.addEventListener("beforeunload",e=>{if(Object.keys(drafts).some(k=>rows&&rows.find(r=>r.id===k&&r.body!==drafts[k]))){e.preventDefault();e.returnValue=""}});
  const _setView=setView;
  setView=function(v){
    _setView(v);
    const s=$("#v-kb");if(!s)return;s.hidden=view!=="kb";
    if(view==="kb"){document.querySelectorAll("main > section").forEach(x=>{if(x.id!=="v-kb")x.hidden=true});const k=$("#kpis");if(k)k.hidden=true;const nb=$("#newBtn");if(nb)nb.hidden=true;render();load()}
    else{const nb=$("#newBtn");if(nb&&nb.hidden&&!document.body.classList.contains("installer-only"))nb.hidden=false}
  };
  const _renderAll=renderAll;
  renderAll=function(){if(view==="kb"){const k=$("#kpis");if(k)k.hidden=true;return}_renderAll()};
  if(typeof renderTabs==="function")try{renderTabs()}catch(e){}
})();
