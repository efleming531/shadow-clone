/* ---------- Automation flows (Automations tab) ----------
   Every automation as a node graph, n8n style: trigger → steps → outputs.
   Flows live in the automations table (nodes + edges JSON); runs in automation_runs.
   Tap a flow to open its canvas (drag to pan, pinch / wheel / buttons to zoom), tap a node to see what it does,
   its settings, its live numbers and what it did on the last runs. */
(function(){
  if(typeof setView!=="function")return;
  document.head.insertAdjacentHTML("beforeend",`<style>
  #v-auto{max-width:1100px!important}
  #flowsBox{display:grid;gap:10px}
  .fl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
  .fl-card{position:relative;overflow:hidden;text-align:left;cursor:pointer;color:var(--ink);background:radial-gradient(120% 90% at 100% 0%,rgba(251,227,168,.10),transparent 55%),var(--panel);border:1px solid var(--line);border-radius:16px;padding:14px;display:grid;gap:10px}
  .fl-card:hover{border-color:rgba(251,227,168,.45);box-shadow:0 0 0 1px rgba(251,227,168,.15),0 10px 40px rgba(0,0,0,.4)}
  .fl-top{display:flex;gap:10px;align-items:center}
  .fl-ic{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;font-size:18px;background:var(--raise);border:1px solid var(--line);flex:none}
  .fl-nm{font-family:var(--display);font-weight:700;font-size:16px;line-height:1.15}
  .fl-sub{font-size:12px;color:var(--faint)}
  .fl-pill{margin-left:auto;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:3px 8px;display:flex;align-items:center;gap:5px;white-space:nowrap}
  .fl-pill::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor}
  .fl-pill.live{color:#7ddc9a;background:rgba(125,220,154,.1)}.fl-pill.paused{color:#a39d92;background:rgba(163,157,146,.12)}.fl-pill.needs_setup{color:#f0b35a;background:rgba(240,179,90,.12)}.fl-pill.draft{color:#8fb8e8;background:rgba(143,184,232,.12)}
  .fl-pill.live::before{animation:flPulse 1.6s ease-in-out infinite}
  @keyframes flPulse{50%{opacity:.35}}
  .fl-mini{height:44px;width:100%}
  .fl-desc{font-size:12.5px;color:var(--mute);line-height:1.4}
  .fl-foot{display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;color:var(--faint)}
  .fl-foot b{color:var(--ink);font-weight:600}
  /* canvas */
  .fl-x{position:fixed;inset:0;z-index:45;background:#07070a;display:flex;flex-direction:column;color:var(--ink)}
  .fl-bar{display:flex;gap:10px;align-items:center;padding:10px max(14px,env(safe-area-inset-right)) 10px max(14px,env(safe-area-inset-left));padding-top:max(10px,env(safe-area-inset-top));border-bottom:1px solid #1d1b18;background:rgba(10,10,12,.92);backdrop-filter:blur(8px);z-index:3;flex-wrap:wrap}
  .fl-bar h3{margin:0;font-family:var(--display);font-size:18px}
  .fl-bar .sp{flex:1}
  .fl-zb{display:flex;background:#141311;border:1px solid #2a2722;border-radius:10px;overflow:hidden}
  .fl-zb button{border:0;background:none;color:var(--ink);width:38px;height:36px;font-size:16px;cursor:pointer}
  .fl-zb button+button{border-left:1px solid #2a2722}
  .fl-stage{position:relative;flex:1;overflow:hidden;touch-action:none;cursor:grab;
    background-color:#07070a;background-image:radial-gradient(rgba(255,255,255,.075) 1px,transparent 1.2px),radial-gradient(60% 50% at 50% 40%,rgba(251,227,168,.06),transparent 70%);background-size:22px 22px,100% 100%}
  .fl-stage.drag{cursor:grabbing}
  .fl-world{position:absolute;left:0;top:0;transform-origin:0 0}
  .fl-world svg{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
  .fl-edge{fill:none;stroke:#3a352c;stroke-width:2.2}
  .fl-flow{fill:none;stroke:url(#flGold);stroke-width:2.6;stroke-dasharray:6 10;animation:flDash 1.1s linear infinite;filter:drop-shadow(0 0 4px rgba(251,227,168,.55))}
  .fl-x.paused .fl-flow,.fl-x.draft .fl-flow{animation:none;stroke:#4a443a;filter:none}
  .fl-x.needs_setup .fl-flow{stroke:#f0b35a;animation-duration:2.4s;opacity:.7}
  @keyframes flDash{to{stroke-dashoffset:-32}}
  .fl-elab{font:600 11px var(--body);fill:#a39d92}
  .fl-node{position:absolute;width:224px;min-height:78px;background:linear-gradient(180deg,#1a1815,#121110);border:1px solid #2e2a24;border-radius:16px;padding:10px 12px 10px 10px;display:grid;grid-template-columns:42px 1fr;gap:10px;align-items:center;cursor:pointer;color:var(--ink);text-align:left;box-shadow:0 8px 30px rgba(0,0,0,.45);transition:border-color .15s,box-shadow .15s,transform .15s}
  .fl-node:hover{border-color:#5a5244;transform:translateY(-1px)}
  .fl-node.sel{border-color:var(--glow);box-shadow:0 0 0 1px var(--glow),0 0 40px rgba(251,227,168,.25)}
  .fl-node.trigger{border-radius:28px 16px 16px 28px}
  .fl-node.off{opacity:.55}
  .fl-node .ni{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font:800 14px var(--display);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
  .fl-node .nt{font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:#7d766a;font-weight:800}
  .fl-node .nn{font-family:var(--display);font-weight:700;font-size:14.5px;line-height:1.15}
  .fl-node .ns{font-size:11.5px;color:#a39d92;margin-top:2px;line-height:1.3}
  .fl-node .nstat{position:absolute;right:-8px;top:-9px;background:var(--glow);color:#1a1408;font:800 11px var(--display);border-radius:999px;padding:2px 8px;box-shadow:0 0 14px rgba(251,227,168,.5)}
  .fl-node .nstat.warn{background:#f0b35a}.fl-node .nstat.bad{background:#ef7d6b;color:#fff}
  .fl-port{position:absolute;top:50%;width:10px;height:10px;border-radius:50%;background:#07070a;border:2px solid #5a5244;transform:translateY(-50%)}
  .fl-port.in{left:-6px}.fl-port.out{right:-6px}
  .fl-x.live .fl-port.out{border-color:var(--glow);box-shadow:0 0 8px rgba(251,227,168,.6)}
  .fl-panel{position:absolute;top:0;right:0;bottom:0;width:min(400px,100%);background:rgba(16,15,13,.97);border-left:1px solid #2a2722;z-index:4;overflow-y:auto;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:grid;gap:14px;align-content:start;transform:translateX(105%);transition:transform .22s ease;backdrop-filter:blur(10px)}
  .fl-panel.open{transform:none}
  .fl-panel h4{margin:0;font-family:var(--display);font-size:20px}
  .fl-panel .pd{font-size:13.5px;color:#cfc8bb;line-height:1.5}
  .fl-cfg{display:grid;grid-template-columns:minmax(90px,auto) 1fr;gap:6px 12px;font-size:12.5px;background:#141311;border:1px solid #2a2722;border-radius:12px;padding:10px 12px}
  .fl-cfg span{color:#7d766a}.fl-cfg b{font-weight:600;overflow-wrap:anywhere}
  .fl-big{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .fl-big div{background:#141311;border:1px solid #2a2722;border-radius:12px;padding:10px 12px}
  .fl-big b{display:block;font:800 22px var(--display);color:var(--glow);font-variant-numeric:tabular-nums}
  .fl-big span{font-size:11.5px;color:#7d766a}
  .fl-runs{display:grid;gap:6px}
  .fl-run{display:grid;grid-template-columns:10px 1fr auto;gap:8px;align-items:center;font-size:12.5px;background:#141311;border:1px solid #2a2722;border-radius:10px;padding:8px 10px}
  .fl-run i{width:8px;height:8px;border-radius:50%;background:#7ddc9a}.fl-run i.error{background:#ef7d6b}.fl-run i.running{background:var(--glow)}.fl-run i.skipped{background:#6f695f}
  .fl-run small{color:#7d766a}
  .fl-tl{position:absolute;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:3;display:flex;gap:4px;align-items:center;background:rgba(16,15,13,.9);border:1px solid #2a2722;border-radius:12px;padding:8px 10px;font-size:11.5px;color:#a39d92;max-width:calc(100% - 24px);overflow-x:auto}
  .fl-tl i{width:9px;height:20px;border-radius:3px;background:#7ddc9a;flex:none}.fl-tl i.error{background:#ef7d6b}.fl-tl i.skipped{background:#3a352c}.fl-tl i.running{background:var(--glow)}
  @media (max-width:700px){.fl-hint{display:none!important}}
  .fl-hint{position:absolute;display:block;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2;font-size:11.5px;color:#6f695f}
  </style>`);

  const APPS={clock:["⏱","#6d5dfc"],library:["LIB","#0ea5e9"],ai:["AI","#a855f7"],render:["▶","#f97316"],buffer:["B","#231f20"],facebook:["f","#1877f2"],instagram:["IG","linear-gradient(45deg,#f58529,#dd2a7b,#8134af)"],tiktok:["TT","#111"],meta:["∞","#0866ff"],email:["@","#16a34a"],sms:["SMS","#0d9488"],db:["DB","#3ecf8e"],pulse:["P","#e9b85c"],branch:["⑂","#57534e"],star:["★","#eab308"],web:["WWW","#334155"],drive:["D","#1fa463"],calendar:["CAL","#dc2626"],rule:["⚑","#64748b"],learn:["↻","#db2777"]};
  let flows=[],runs=[],stats={},loaded=false,cur=null,selNode=null,T={x:0,y:0,k:1};
  const ago=iso=>{if(!iso)return"never";const s=(Date.now()-new Date(iso))/1e3;if(s<60)return"just now";if(s<3600)return`${Math.floor(s/60)} min ago`;if(s<86400)return`${Math.floor(s/3600)} hr ago`;return`${Math.floor(s/86400)}d ago`};
  const STATUS={live:"Live",paused:"Paused",needs_setup:"Needs setup",draft:"Draft"};

  async function load(){
    try{
      const [a,b]=await Promise.all([db.from("automations").select("*").order("pos"),db.from("automation_runs").select("id,automation_id,started_at,finished_at,status,summary,node_results").order("started_at",{ascending:false}).limit(300)]);
      flows=a.data||[];runs=b.data||[];
    }catch(e){flows=[]}
    loaded=true;loadStats();
  }
  async function loadStats(){
    const since=new Date(Date.now()-30*864e5).toISOString();
    try{
      const [m,l,p,as,rv]=await Promise.all([
        db.from("messages").select("step,status").eq("direction","outbound").gte("created_at",since).limit(5000),
        db.from("leads").select("id,data->>createdAt,data->>source,data->st").limit(3000),
        db.from("content_posts").select("platform,status").limit(3000),
        db.from("content_assets").select("id,kind,source").eq("status","active").limit(3000),
        db.from("review_requests").select("id,status").limit(2000)]);
      const s={};
      for(const x of m.data||[]){const k="msg:"+x.step;s[k]=(s[k]||0)+(x.status!=="scheduled"?1:0)}
      const L=(l.data||[]).filter(x=>x.createdAt&&x.createdAt>=since);
      s["leads:web"]=L.filter(x=>x.source==="Website").length;
      s["leads:booked"]=(l.data||[]).filter(x=>x.createdAt>=since&&x.st&&/sched|won|installed/.test(JSON.stringify(x.st))).length;
      for(const x of p.data||[]){if(x.status==="posted"){s["post:"+x.platform]=(s["post:"+x.platform]||0)+1}if(x.status==="scheduled"||x.status==="queued")s["post:queued"]=(s["post:queued"]||0)+1}
      s["assets"]=(as.data||[]).length;s["assets:yuzu"]=(as.data||[]).filter(x=>x.source==="yuzu").length;
      s["reviews"]=(rv.data||[]).length;
      stats=s;
    }catch(e){}
    if(view==="auto")inject(true);
    if(cur)drawCanvas();
  }
  const statOf=n=>n.stat?stats[n.stat]:undefined;

  /* ---------- cards on the Automations tab ---------- */
  function mini(f){
    const N=f.nodes||[];if(!N.length)return"";
    const xs=N.map(n=>n.x),ys=N.map(n=>n.y),x0=Math.min(...xs),x1=Math.max(...xs)+224,y0=Math.min(...ys),y1=Math.max(...ys)+78;
    const sx=x=>((x-x0)/(x1-x0||1))*230+6,sy=y=>((y-y0)/(y1-y0||1))*30+5,by={};N.forEach(n=>by[n.id]=n);
    return `<svg class="fl-mini" viewBox="0 0 242 44" preserveAspectRatio="none">${(f.edges||[]).map(e=>{const a=by[e.from],b=by[e.to];if(!a||!b)return"";const ax=sx(a.x+224),ay=sy(a.y+39),bx=sx(b.x),bb=sy(b.y+39);return`<path d="M${ax},${ay} C${(ax+bx)/2},${ay} ${(ax+bx)/2},${bb} ${bx},${bb}" stroke="${f.status==="live"?"#e9b85c":"#4a443a"}" stroke-width="1.4" fill="none" opacity=".8"/>`}).join("")}
      ${N.map(n=>`<rect x="${sx(n.x)}" y="${sy(n.y+39)-3.5}" width="${Math.max(10,224/(x1-x0)*230)}" height="7" rx="3.5" fill="${n.type==="trigger"?"#fbe3a8":"#3a352c"}"/>`).join("")}</svg>`;
  }
  function cardsHtml(){
    if(!loaded)return`<div class="au-grp">Automation flows</div><div class="hint">Loading flows…</div>`;
    if(!flows.length)return"";
    return `<div class="au-grp">Automation flows · tap one to open it</div><div class="fl-grid">${flows.map(f=>{
      const R=runs.filter(r=>r.automation_id===f.id),last=R[0];
      return `<button class="fl-card" data-fl-open="${esc(f.id)}">
        <div class="fl-top"><div class="fl-ic">${esc(f.icon||"⚡")}</div><div><div class="fl-nm">${esc(f.name)}</div><div class="fl-sub">${esc(f.schedule||"")}</div></div><span class="fl-pill ${esc(f.status)}">${STATUS[f.status]||f.status}</span></div>
        ${mini(f)}
        <div class="fl-desc">${esc(f.description||"")}</div>
        <div class="fl-foot"><span><b>${(f.nodes||[]).length}</b> steps</span><span>· last run <b>${last?ago(last.started_at):"–"}</b></span>${R.length?`<span>· <b>${R.filter(r=>r.status==="ok").length}/${R.length}</b> ok</span>`:""}</div>
      </button>`}).join("")}</div>`;
  }
  function inject(force){
    const v=$("#v-auto");if(!v||v.hidden)return;
    let box=$("#flowsBox");
    if(box&&!force)return;
    const html=cardsHtml();
    if(!box){const hd=v.querySelector(".au-hd");if(!hd)return;hd.insertAdjacentHTML("afterend",`<div id="flowsBox"></div>`);box=$("#flowsBox")}
    box.innerHTML=html;
  }
  new MutationObserver(()=>{if(!$("#flowsBox"))inject()}).observe(document.querySelector("main"),{childList:true,subtree:true});

  /* ---------- canvas ---------- */
  function openFlow(id){
    cur=flows.find(f=>f.id===id);if(!cur)return;selNode=null;
    document.getElementById("fl-x")?.remove();
    const R=runs.filter(r=>r.automation_id===cur.id).slice(0,40);
    document.body.insertAdjacentHTML("beforeend",`<div class="fl-x ${esc(cur.status)}" id="fl-x">
      <div class="fl-bar"><button class="btn sm ghost" data-fl-close>← Back</button><div class="fl-ic" style="width:34px;height:34px">${esc(cur.icon||"⚡")}</div><div><h3>${esc(cur.name)}</h3><div class="fl-sub">${esc(cur.schedule||"")}</div></div><span class="fl-pill ${esc(cur.status)}" style="margin-left:6px">${STATUS[cur.status]}</span>
        <div class="sp"></div><div class="fl-zb"><button data-fl-z="-1" aria-label="Zoom out">−</button><button data-fl-fit aria-label="Fit">⤢</button><button data-fl-z="1" aria-label="Zoom in">+</button></div></div>
      <div class="fl-stage" id="fl-stage"><div class="fl-world" id="fl-world"></div>
        <div class="fl-tl">${R.length?`<span style="margin-right:6px">Runs</span>${R.slice().reverse().map(r=>`<i class="${esc(r.status)}" title="${esc(new Date(r.started_at).toLocaleString())} · ${esc(r.summary||r.status)}"></i>`).join("")}`:`<span>No runs logged yet</span>`}</div>
        <div class="fl-hint">drag to move · pinch or scroll to zoom · tap a step · ⤢ fits the whole flow</div>
        <aside class="fl-panel" id="fl-panel"></aside></div></div>`);
    drawCanvas();fit();bindStage();
  }
  function drawCanvas(){
    const w=$("#fl-world");if(!w||!cur)return;
    const N=cur.nodes||[],by={};N.forEach(n=>by[n.id]=n);
    const W=Math.max(...N.map(n=>n.x))+400,H=Math.max(...N.map(n=>n.y))+300;
    const path=(a,b)=>{const ax=a.x+224,ay=a.y+39,bx=b.x,by2=b.y+39,dx=Math.max(60,(bx-ax)/2);return`M${ax},${ay} C${ax+dx},${ay} ${bx-dx},${by2} ${bx},${by2}`};
    w.style.width=W+"px";w.style.height=H+"px";
    w.innerHTML=`<svg width="${W}" height="${H}"><defs><linearGradient id="flGold" x1="0" x2="1"><stop offset="0" stop-color="#e9b85c"/><stop offset="1" stop-color="#fbe3a8"/></linearGradient></defs>
      ${(cur.edges||[]).map(e=>{const a=by[e.from],b=by[e.to];if(!a||!b)return"";const d=path(a,b),mx=(a.x+224+b.x)/2,my=(a.y+b.y)/2+33;return`<path class="fl-edge" d="${d}"/><path class="fl-flow" d="${d}" ${e.off?'style="animation:none;stroke:#3a352c;filter:none"':""}/>${e.label?`<text class="fl-elab" x="${mx}" y="${my}" text-anchor="middle">${esc(e.label)}</text>`:""}`}).join("")}</svg>
      ${N.map(n=>{const [g,bg]=APPS[n.app]||["•","#444"],s=statOf(n);return`<button class="fl-node ${esc(n.type||"")} ${n.off?"off":""} ${selNode===n.id?"sel":""}" style="left:${n.x}px;top:${n.y}px" data-fl-node="${esc(n.id)}">
        ${n.type!=="trigger"?'<span class="fl-port in"></span>':""}<span class="fl-port out"></span>
        <div class="ni" style="background:${bg}">${esc(g)}</div>
        <div><div class="nt">${esc(n.kind||n.type||"step")}</div><div class="nn">${esc(n.title)}</div>${n.sub?`<div class="ns">${esc(n.sub)}</div>`:""}</div>
        ${s!=null?`<span class="nstat">${esc(String(s))}</span>`:n.badge?`<span class="nstat ${n.badgeTone||""}">${esc(n.badge)}</span>`:""}</button>`}).join("")}`;
  }
  function apply(){const w=$("#fl-world");if(w)w.style.transform=`translate(${T.x}px,${T.y}px) scale(${T.k})`}
  function fit(){
    const st=$("#fl-stage");if(!st||!cur)return;const N=cur.nodes||[];
    const x0=Math.min(...N.map(n=>n.x))-40,x1=Math.max(...N.map(n=>n.x))+224+40,y0=Math.min(...N.map(n=>n.y))-50,y1=Math.max(...N.map(n=>n.y))+78+60;
    const r=st.getBoundingClientRect(),minK=r.width<700?.62:.72;
    T.k=Math.min(1.15,Math.min(r.width/(x1-x0),(r.height-40)/(y1-y0)));
    if(T.k<minK){T.k=minK;T.x=16-x0*T.k}else T.x=(r.width-(x1-x0)*T.k)/2-x0*T.k;
    T.y=(r.height-(y1-y0)*T.k)/2-y0*T.k;apply();
  }
  function fitAll(){
    const st=$("#fl-stage");if(!st||!cur)return;const N=cur.nodes||[];
    const x0=Math.min(...N.map(n=>n.x))-30,x1=Math.max(...N.map(n=>n.x))+254,y0=Math.min(...N.map(n=>n.y))-40,y1=Math.max(...N.map(n=>n.y))+130,r=st.getBoundingClientRect();
    T.k=Math.min(1.15,r.width/(x1-x0),(r.height-40)/(y1-y0));T.x=(r.width-(x1-x0)*T.k)/2-x0*T.k;T.y=(r.height-(y1-y0)*T.k)/2-y0*T.k;apply();
  }
  function zoomAt(f,cx,cy){const k=Math.max(.25,Math.min(2.5,T.k*f));T.x=cx-(cx-T.x)*(k/T.k);T.y=cy-(cy-T.y)*(k/T.k);T.k=k;apply()}
  function bindStage(){
    const st=$("#fl-stage"),pts=new Map();let last=null,pinch=null,moved=0;
    st.addEventListener("wheel",e=>{e.preventDefault();const r=st.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
    st.addEventListener("pointerdown",e=>{if(e.target.closest(".fl-panel,.fl-tl"))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(pts.size===1){last={x:e.clientX,y:e.clientY};st.classList.add("drag")}else if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)}}});
    st.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pts.size===2&&pinch){const [a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y),r=st.getBoundingClientRect();zoomAt(d/pinch.d,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);pinch.d=d;moved+=10;return}
      if(last){const dx=e.clientX-last.x,dy=e.clientY-last.y;moved+=Math.abs(dx)+Math.abs(dy);if(moved>4){T.x+=dx;T.y+=dy;apply()}last={x:e.clientX,y:e.clientY}}});
    const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(!pts.size){last=null;st.classList.remove("drag")}};
    st.addEventListener("pointerup",e=>{const wasTap=moved<=4;up(e);if(wasTap){const n=e.target.closest("[data-fl-node]");if(n)pick(n.dataset.flNode);else if(!e.target.closest(".fl-panel"))closePanel()}});
    st.addEventListener("pointercancel",up);
    addEventListener("resize",()=>{if($("#fl-x"))fit()});
  }
  function closePanel(){selNode=null;$("#fl-panel")?.classList.remove("open");drawCanvas()}
  function pick(id){
    const n=(cur.nodes||[]).find(x=>x.id===id);if(!n)return;selNode=id;drawCanvas();
    const [g,bg]=APPS[n.app]||["•","#444"],s=statOf(n);
    const R=runs.filter(r=>r.automation_id===cur.id&&r.node_results&&r.node_results[id]).slice(0,8);
    const cfg=Object.entries(n.config||{});
    $("#fl-panel").innerHTML=`<div style="display:flex;gap:10px;align-items:center"><div class="ni" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font:800 15px var(--display);color:#fff;background:${bg}">${esc(g)}</div><div><div class="fl-sub" style="text-transform:uppercase;letter-spacing:.08em;font-weight:800">${esc(n.kind||n.type||"step")}</div><h4>${esc(n.title)}</h4></div><button class="x" data-fl-pclose aria-label="Close">×</button></div>
      ${n.desc?`<div class="pd">${esc(n.desc)}</div>`:""}
      ${s!=null||n.badge?`<div class="fl-big">${s!=null?`<div><b>${esc(String(s))}</b><span>${esc(n.statLabel||"last 30 days")}</span></div>`:""}${n.badge?`<div><b style="color:${n.badgeTone==="warn"?"#f0b35a":n.badgeTone==="bad"?"#ef7d6b":"var(--glow)"}">${esc(n.badge)}</b><span>${esc(n.badgeLabel||"status")}</span></div>`:""}</div>`:""}
      ${cfg.length?`<div><div class="plabel" style="margin-bottom:6px">Settings</div><div class="fl-cfg">${cfg.map(([k,v])=>`<span>${esc(k)}</span><b>${esc(Array.isArray(v)?v.join(", "):typeof v==="object"?JSON.stringify(v):String(v))}</b>`).join("")}</div></div>`:""}
      <div><div class="plabel" style="margin-bottom:6px">Last runs</div>${R.length?`<div class="fl-runs">${R.map(r=>{const o=r.node_results[id];return`<div class="fl-run"><i class="${esc(o.status||r.status)}"></i><div>${esc(o.out||o.summary||r.summary||"")}</div><small>${esc(ago(r.started_at))}</small></div>`}).join("")}</div>`:`<div class="hint">${cur.status==="live"?"This step runs in real time. Its live count is above.":"No runs yet. It shows each run's result here once the flow is live."}</div>`}</div>`;
    $("#fl-panel").classList.add("open");
  }

  document.addEventListener("click",e=>{
    const o=e.target.closest("[data-fl-open]");if(o){openFlow(o.dataset.flOpen);return}
    if(e.target.closest("[data-fl-close]")){$("#fl-x")?.remove();cur=null;return}
    if(e.target.closest("[data-fl-pclose]")){closePanel();return}
    if(e.target.closest("[data-fl-fit]")){fitAll();return}
    const z=e.target.closest("[data-fl-z]");if(z){const st=$("#fl-stage").getBoundingClientRect();zoomAt(z.dataset.flZ==="1"?1.2:1/1.2,st.width/2,st.height/2);return}
  });
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#fl-x")){if($("#fl-panel.open"))closePanel();else{$("#fl-x").remove();cur=null}e.stopImmediatePropagation()}},true);

  const _setView=setView;
  setView=function(v){_setView(v);if(view==="auto"){setTimeout(()=>inject(true),0);load().then(()=>inject(true))}};
  window.YUZU_FLOWS={reload:()=>load().then(()=>inject(true))};
})();
