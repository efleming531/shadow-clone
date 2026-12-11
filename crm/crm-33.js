/* ---------- Content tab ----------
   Library: every clip, photo and finished ad we own (content_assets), tagged by what it shows,
   its colors, day/night, where it came from, and which concepts it fits (holiday, accent, security...).
   Posted: one column per platform (Facebook · Instagram · TikTok) from content_posts, so nothing gets reposted.
   Queue: what's scheduled next. The daily Content engine automation fills content_posts. */
(function(){
  if(typeof setView!=="function"||typeof renderAll!=="function")return;
  TAB_NAMES.content="Content";
  ["owner"].forEach(r=>{const a=ROLE_TABS[r];if(a&&!a.includes("content")){const i=a.indexOf("auto");a.splice(i>=0?i:a.length,0,"content")}});
  document.querySelector("main").insertAdjacentHTML("beforeend",'<section id="v-content" hidden></section>');

  document.head.insertAdjacentHTML("beforeend",`<style>
  #v-content[hidden]{display:none!important}
  #v-content{display:grid;gap:14px;width:100%}
  .ct-hd{display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap}
  .ct-hd h2{font-family:var(--display);margin:0;font-size:24px}
  .ct-hd p{margin:2px 0 0;color:var(--mute);font-size:13px}
  .ct-seg{margin-left:auto;display:flex;background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:3px;gap:2px}
  .ct-seg button{border:0;background:none;color:var(--mute);font-weight:700;font-size:13px;padding:8px 14px;border-radius:999px;cursor:pointer}
  .ct-seg button[aria-pressed=true]{background:var(--ink);color:var(--night)}
  .ct-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
  .ct-kpi{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:10px 12px}
  .ct-kpi b{display:block;font-family:var(--display);font-size:22px;font-variant-numeric:tabular-nums}
  .ct-kpi span{font-size:12px;color:var(--faint)}
  .ct-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .ct-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
  .ct-chips::-webkit-scrollbar{display:none}
  .ct-chip{flex:none;border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:6px 11px;font-size:12.5px;font-weight:600;color:var(--mute);cursor:pointer;display:flex;gap:6px;align-items:center}
  .ct-chip[aria-pressed=true]{border-color:var(--glow);color:var(--ink);background:var(--glow-soft)}
  .ct-chip i{width:10px;height:10px;border-radius:50%;display:inline-block}
  .ct-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
  .ct-card{position:relative;border-radius:14px;overflow:hidden;background:#111;border:1px solid var(--line);cursor:pointer;aspect-ratio:4/5;padding:0;text-align:left;color:var(--ink)}
  .ct-card:hover{border-color:var(--faint)}
  .ct-card img{width:100%;height:100%;object-fit:cover;display:block}
  .ct-card .tl{position:absolute;top:7px;left:7px;display:flex;gap:4px}
  .ct-card .tr{position:absolute;top:7px;right:7px}
  .ct-b{background:rgba(10,10,10,.75);backdrop-filter:blur(4px);border-radius:7px;padding:2px 7px;font-size:11px;font-weight:700;color:var(--ink)}
  .ct-b.brand{color:#8fb8e8}.ct-b.ad{color:var(--glow)}
  .ct-card .bt{position:absolute;left:0;right:0;bottom:0;padding:22px 8px 7px;background:linear-gradient(transparent,rgba(0,0,0,.85));display:grid;gap:4px}
  .ct-card .nm{font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ct-row{display:flex;gap:4px;align-items:center}
  .ct-dot{width:9px;height:9px;border-radius:50%;border:1px solid rgba(255,255,255,.35)}
  .ct-pf{margin-left:auto;display:flex;gap:3px}
  .ct-pf span{width:18px;height:18px;border-radius:6px;display:grid;place-items:center;font-size:10px;font-weight:800;background:rgba(255,255,255,.08);color:rgba(255,255,255,.3)}
  .ct-pf span.on.fb{background:#1877f2;color:#fff}.ct-pf span.on.ig{background:linear-gradient(45deg,#f58529,#dd2a7b,#8134af);color:#fff}.ct-pf span.on.tt{background:#111;color:#fff;box-shadow:inset 0 0 0 1px #25f4ee}
  .ct-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}
  @media (max-width:900px){.ct-cols{grid-auto-flow:column;grid-template-columns:none;grid-auto-columns:86%;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px}.ct-col{scroll-snap-align:start}}
  .ct-col{background:var(--panel);border:1px solid var(--line);border-radius:16px;overflow:hidden;min-width:0}
  .ct-ch{display:flex;gap:10px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--line)}
  .ct-ch .lg{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;font-weight:900;font-size:13px;color:#fff;flex:none}
  .ct-ch b{font-family:var(--display);font-size:16px}
  .ct-ch small{display:block;color:var(--faint);font-size:12px}
  .ct-ch .n{margin-left:auto;font-family:var(--display);font-size:20px;color:var(--mute)}
  .ct-list{display:grid;gap:8px;padding:10px;max-height:72vh;overflow-y:auto}
  .ct-post{display:grid;grid-template-columns:64px 1fr;gap:10px;background:var(--raise);border:1px solid var(--line);border-radius:12px;padding:8px;cursor:pointer;text-align:left;color:var(--ink)}
  .ct-post img{width:64px;height:80px;object-fit:cover;border-radius:8px;background:#000}
  .ct-post .cap{font-size:13px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .ct-post .meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:11.5px;color:var(--faint);margin-top:4px}
  .ct-st{font-size:10.5px;font-weight:800;border-radius:999px;padding:2px 7px;background:var(--line);color:var(--mute);text-transform:uppercase;letter-spacing:.04em}
  .ct-st.posted{background:rgba(143,209,158,.14);color:var(--ok)}.ct-st.scheduled,.ct-st.queued{background:rgba(251,227,168,.12);color:var(--glow)}.ct-st.failed{background:rgba(239,125,107,.14);color:var(--bad)}.ct-st.draft{background:rgba(143,184,232,.14);color:#b9d3f2}.ct-st.deleted{background:var(--line);color:var(--faint);text-decoration:line-through}
  .ct-conn{display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:var(--raise);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:13px}
  .ct-conn .pill{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-weight:700}
  .ct-conn .pill i{width:8px;height:8px;border-radius:50%;background:var(--faint)}.ct-conn .pill.on i{background:var(--ok);box-shadow:0 0 8px var(--ok)}
  .ct-conn .sp{flex:1}.ct-conn small{color:var(--faint)}
  .ct-appr{display:grid;gap:10px}.ct-appr .ct-post{grid-template-columns:92px 1fr}.ct-appr .ct-post img{width:92px;height:115px}
  .ct-appr .cap{-webkit-line-clamp:4}
  .ct-met{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px;color:var(--mute);margin-top:4px;font-variant-numeric:tabular-nums}
  .ct-empty{padding:26px 16px;text-align:center;color:var(--faint);font-size:13.5px;display:grid;gap:10px;justify-items:center}
  .ct-empty b{color:var(--ink);font-family:var(--display);font-size:16px}
  .ct-modal{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.78);display:flex;align-items:flex-end;justify-content:center}
  @media (min-width:800px){.ct-modal{align-items:center}}
  .ct-mc{width:min(980px,100%);max-height:94vh;max-height:94dvh;background:var(--panel);border:1px solid var(--line);border-radius:18px 18px 0 0;overflow:auto;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}
  @media (min-width:800px){.ct-mc{border-radius:18px}}
  @media (max-width:799px){.ct-mc{grid-template-columns:1fr}}
  .ct-mv{background:#000;display:grid;place-items:center;min-height:300px}
  .ct-mv video,.ct-mv img{width:100%;max-height:80vh;object-fit:contain;display:block}
  .ct-mi{padding:16px;display:grid;gap:12px;align-content:start}
  .ct-mi h3{font-family:var(--display);margin:0;font-size:20px}
  .ct-kv{display:grid;grid-template-columns:92px 1fr;gap:6px 10px;font-size:13px}
  .ct-kv span{color:var(--faint)}
  .ct-tagged{display:flex;gap:6px;flex-wrap:wrap}
  .ct-rv{background:var(--raise);border:1px solid var(--line);border-radius:14px;padding:12px;display:grid;gap:10px}
  .ct-rvh{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .ct-rvg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:12px}@media(max-width:700px){.ct-rvg{grid-template-columns:1fr}}
  .ct-rv textarea{width:100%;font:inherit;font-size:13px}
  .ct-rej{display:grid;gap:8px;border-top:1px solid var(--line);padding-top:8px}
  .ct-st.review{background:rgba(251,227,168,.14);color:var(--glow)}.ct-st.approved{background:rgba(143,209,158,.14);color:var(--ok)}.ct-st.rejected,.ct-st.skipped{background:var(--line);color:var(--faint)}
  .ct-warn{font-size:12.5px;background:rgba(143,184,232,.08);border:1px solid rgba(143,184,232,.3);color:#b9d3f2;border-radius:10px;padding:8px 10px}
  </style>`);

  const CONCEPTS=[["price","Price"],["location","Location"],["holiday","Holiday"],["accent","Everyday accent"],["security","Security"],["game_day","Game day"],["july4","July 4th"],["halloween","Halloween"],["invisible_day","Invisible by day"],["app","App control"],["install","Install / track"],["backyard","Backyard"],["luxury","Big homes"],["commercial","Commercial"]];
  const COLORS={white:"#f4f1ea",red:"#ef4444",orange:"#f97316",yellow:"#facc15",green:"#22c55e",teal:"#14b8a6",blue:"#3b82f6",purple:"#a855f7",pink:"#ec4899"};
  const PLAT=[["facebook","Facebook","fb","#1877f2","f"],["instagram","Instagram","ig","linear-gradient(45deg,#f58529,#dd2a7b,#8134af)","IG"],["tiktok","TikTok","tt","#111","TT"]];
  let assets=[],posts=[],chans=[],lastRun=null,loaded=false,err="",sub="library",openA=null;
  const F={q:"",kind:"",source:"",concept:"",color:"",fresh:false};
  const fmtDur=s=>s?`${Math.round(s)}s`:"";
  const when=iso=>{if(!iso)return"";const d=new Date(iso),now=Date.now(),diff=(d-now)/864e5;const t=d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});if(Math.abs(diff)<1&&d.toDateString()===new Date().toDateString())return`Today ${t}`;return d.toLocaleDateString("en-US",{month:"short",day:"numeric"})+" "+t};
  const postsFor=id=>posts.filter(p=>p.asset_id===id);
  const USED=["posted","scheduled","queued","draft"];
  const postedOn=(id,pf)=>postsFor(id).some(p=>p.platform===pf&&(p.status==="posted"||p.status==="scheduled"));
  const BUF="https://publish.buffer.com/";
  const num=n=>n==null?"–":n>=1000?(n/1000).toFixed(1).replace(/\.0$/,"")+"k":String(n);

  async function load(){
    try{
      const [a,b,c,d]=await Promise.all([
        db.from("content_assets").select("*").eq("status","active").order("created_at",{ascending:false}).limit(2000),
        db.from("content_posts").select("*").order("created_at",{ascending:false}).limit(1000),
        db.from("content_channels").select("*"),
        db.from("automation_runs").select("started_at,finished_at,status,summary").eq("automation_id","content-engine").order("started_at",{ascending:false}).limit(1)]);
      if(a.error)throw a.error;if(b.error)throw b.error;
      assets=a.data||[];posts=b.data||[];chans=(c&&c.data)||[];lastRun=(d&&d.data&&d.data[0])||null;err="";
    }catch(e){err=e.message||String(e)}
    loaded=true;
  }

  function filtered(){
    const q=F.q.toLowerCase();
    return assets.filter(a=>(!F.kind||a.kind===F.kind)&&(!F.source||a.source===F.source)&&(!F.concept||(a.concepts||[]).includes(F.concept))&&(!F.color||(a.colors||[]).includes(F.color))
      &&(!F.fresh||!postsFor(a.id).some(p=>p.platform!=="meta_ads"&&USED.includes(p.status)))
      &&(!q||[a.title,a.scene,a.folder,(a.concepts||[]).join(" "),(a.colors||[]).join(" ")].join(" ").toLowerCase().includes(q)));
  }
  function card(a){
    return `<button class="ct-card" data-ct-open="${esc(a.id)}">
      <img loading="lazy" src="${esc(a.thumb_url||"")}" alt="">
      <div class="tl"><span class="ct-b ${a.kind==="ad"?"ad":""}">${a.kind==="clip"?"▶ "+fmtDur(a.dur):a.kind==="photo"?"Photo":a.dur?"Ad · "+fmtDur(a.dur):"Ad"}</span></div>
      ${a.source==="competitor"?`<div class="tr"><span class="ct-b" style="color:#c4a7ff">Competitor</span></div>`:a.source==="bosso"?`<div class="tr"><span class="ct-b brand">Brand</span></div>`:a.source==="unknown"?`<div class="tr"><span class="ct-b" style="color:#f0b35a">Source?</span></div>`:""}${a.people?`<div class="tr" style="top:30px"><span class="ct-b" style="color:#ef7d6b">Person</span></div>`:""}
      <div class="bt"><div class="nm">${esc(a.scene||a.title)}</div>
        <div class="ct-row">${(a.colors||[]).slice(0,3).map(c=>`<span class="ct-dot" style="background:${COLORS[c]||"#888"}"></span>`).join("")}
        <div class="ct-pf">${PLAT.map(([k,,c,,l])=>`<span class="${c} ${postedOn(a.id,k)?"on":""}" title="${k}">${l==="f"?"f":l==="IG"?"ig":"tt"}</span>`).join("")}</div></div></div>
    </button>`;
  }
  function library(){
    const L=filtered(),admin=isAdmin();
    const count=k=>assets.filter(a=>(a.concepts||[]).includes(k)).length;
    return `<div class="ct-bar">
      <input class="search" id="ct-q" placeholder="Search: farmhouse, purple, security…" value="${esc(F.q)}">
      <select class="select" id="ct-kind"><option value="">All types</option><option value="clip" ${F.kind==="clip"?"selected":""}>Clips</option><option value="photo" ${F.kind==="photo"?"selected":""}>Photos</option><option value="ad" ${F.kind==="ad"?"selected":""}>Finished ads</option></select>
      <select class="select" id="ct-src"><option value="">Every source</option><option value="yuzu" ${F.source==="yuzu"?"selected":""}>Our installs</option><option value="bosso" ${F.source==="bosso"?"selected":""}>Brand (Bosso)</option><option value="unknown" ${F.source==="unknown"?"selected":""}>Source? (confirm)</option><option value="competitor" ${F.source==="competitor"?"selected":""}>Competitors</option></select>
      <button class="ct-chip" data-ct-fresh aria-pressed="${F.fresh}">Not posted yet</button>
    </div>
    <div class="ct-chips">${CONCEPTS.map(([k,l])=>`<button class="ct-chip" data-ct-concept="${k}" aria-pressed="${F.concept===k}">${l} <span style="color:var(--faint)">${count(k)}</span></button>`).join("")}</div>
    <div class="ct-chips">${Object.entries(COLORS).map(([k,c])=>`<button class="ct-chip" data-ct-color="${k}" aria-pressed="${F.color===k}"><i style="background:${c}"></i>${k[0].toUpperCase()+k.slice(1)}</button>`).join("")}</div>
    <div class="hint">${L.length} of ${assets.length} shown${admin?" · tap any card to tag it, see where it's posted, or mark it posted":""}</div>
    ${L.length?`<div class="ct-grid">${L.map(card).join("")}</div>`:`<div class="ct-empty"><b>Nothing matches</b>Clear a filter to see more.</div>`}`;
  }
  function postCard(p){
    const a=assets.find(x=>x.id===p.asset_id)||{},m=p.metrics||{};
    const mets=[["views",m.views],["reach",m.reach??m.impressions],["likes",m.reactions??m.likes],["comments",m.comments],["shares",m.shares],["saves",m.saves]].filter(x=>x[1]!=null);
    return `<button class="ct-post" ${a.id?`data-ct-open="${esc(a.id)}"`:""}>
      ${/\.mp4/i.test(p.media_url||"")?`<video src="${esc(p.media_url)}#t=1" muted playsinline preload="metadata" style="width:100%;height:100%;min-height:80px;object-fit:cover;border-radius:8px;background:#000"></video>`:`<img loading="lazy" src="${esc(p.media_url||a.thumb_url||"")}" alt="">`}
      <div style="min-width:0"><div class="cap">${p.headline?`<b>${esc(p.headline)}</b> `:""}${esc(p.headline?(p.caption||"").replace(p.headline,"").trim():(p.caption||a.title||"Post"))}</div>
        <div class="meta"><span class="ct-st ${esc(p.status)}">${esc(p.status==="draft"?"needs approval":p.status)}</span><span>${esc(when(p.posted_at||p.scheduled_for||p.created_at))}</span>${p.concept?`<span>· ${esc((CONCEPTS.find(c=>c[0]===p.concept)||[,p.concept])[1])}</span>`:""}${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener" style="color:var(--glow)" onclick="event.stopPropagation()">open ↗</a>`:""}</div>
        ${mets.length?`<div class="ct-met">${mets.map(([k,v])=>`<span><b style="color:var(--ink)">${num(v)}</b> ${k}</span>`).join("")}</div>`:""}
        ${p.error?`<div class="meta" style="color:var(--bad)">${esc(p.error)}</div>`:""}</div>
    </button>`;
  }
  function posted(){
    return conn()+`<div class="ct-cols">${PLAT.map(([k,label,,bg,lg])=>{
      const L=posts.filter(p=>p.platform===k&&p.status!=="idea"&&p.status!=="deleted").sort((x,y)=>String(y.posted_at||y.scheduled_for||y.created_at).localeCompare(String(x.posted_at||x.scheduled_for||x.created_at)));
      const live=L.filter(p=>p.status==="posted").length,next=L.filter(p=>p.status==="scheduled"||p.status==="queued").length,dr=L.filter(p=>p.status==="draft").length;
      const empty=k==="tiktok"?`<div class="ct-empty"><b>TikTok isn't connected</b>Make a TikTok business account, then connect it in Buffer. The engine starts posting here the next morning.<a class="btn primary sm" href="https://publish.buffer.com/channels/connect" target="_blank" rel="noopener">Connect TikTok</a></div>`
        :`<div class="ct-empty"><b>No ${label} posts yet</b>${chOn(k)?`Connected through Buffer. The engine posts here 3 times a day, after you approve them.`:`The Content engine posts here twice a day once ${label} is connected in Buffer.`}<a class="btn sm" href="https://publish.buffer.com/channels/connect" target="_blank" rel="noopener">Open Buffer</a></div>`;
      return `<div class="ct-col"><div class="ct-ch"><div class="lg" style="background:${bg}">${lg}</div><div><b>${label}</b><small>${live} posted · ${next} queued${dr?` · ${dr} to approve`:""}</small></div><div class="n">${L.length}</div></div>
        <div class="ct-list">${L.length?L.map(postCard).join(""):empty}</div></div>`}).join("")}</div>`;
  }
  function conn(){
    const pill=(k,l)=>{const c=chans.find(x=>x.platform===k)||{};return `<span class="pill ${c.status==="connected"?"on":""}"><i></i>${l}${c.name?` <small>${esc(c.name)}</small>`:""}</span>`};
    const lr=lastRun?`Last engine run ${esc(when(lastRun.finished_at||lastRun.started_at))} · ${esc(lastRun.status||"")}`:"Engine hasn't run yet";
    return `<div class="ct-conn"><b>Buffer</b>${pill("facebook","Facebook")}${pill("instagram","Instagram")}${pill("tiktok","TikTok")}<span class="sp"></span><small>${lr}</small><a class="btn sm" href="${BUF}" target="_blank" rel="noopener">Open Buffer ↗</a></div>`;
  }
  const chOn=k=>(chans.find(x=>x.platform===k)||{}).status==="connected";
  const SLOTS={am:"9:00 AM",mid:"1:00 PM",pm:"7:00 PM"},SORD={am:0,mid:1,pm:2};
  const REASONS=[["wrong_photo","Wrong photo"],["already_posted","Already posted"],["bad_headline","Bad headline"],["ugly","Looks off"],["too_salesy","Too salesy"],["not_local","Not local enough"],["other","Other"]];
  let rej=null;
  function groups(st){
    const g={};posts.filter(p=>st.includes(p.status)&&p.for_date&&p.slot).forEach(p=>{const k=p.for_date+"|"+p.slot;(g[k]=g[k]||{k,date:p.for_date,slot:p.slot,rows:[]}).rows.push(p)});
    return Object.values(g).sort((a,b)=>a.date.localeCompare(b.date)||(SORD[a.slot]-SORD[b.slot]));
  }
  const dayName=d=>{const t=new Date(d+"T12:00");const td=new Date();td.setHours(12,0,0,0);const diff=Math.round((t-td)/864e5);return diff===0?"Today":diff===1?"Tomorrow":t.toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"})};
  function media(p){const u=p.media_url||"";return /\.mp4/i.test(u)?`<video src="${esc(u)}" controls playsinline preload="metadata" style="width:100%;max-height:420px;background:#000;border-radius:10px"></video>`:`<img src="${esc(u)}" alt="" style="width:100%;max-height:420px;object-fit:contain;background:#000;border-radius:10px">`}
  function reviewCard(g){
    const fb=g.rows.find(r=>r.platform==="facebook"),ig=g.rows.find(r=>r.platform==="instagram"),p=ig||fb;
    const a=assets.find(x=>x.id===p.asset_id)||{};
    const open=rej===g.k;
    return `<div class="ct-rv" data-grp="${esc(g.k)}"><div class="ct-rvh"><b>${esc(dayName(g.date))} · ${SLOTS[g.slot]||g.slot}</b><span class="ct-st review">needs approval</span></div>
      <div class="ct-rvg"><div>${media(p)}</div><div style="display:grid;gap:8px;align-content:start">
        <div style="font-family:var(--display);font-size:17px">${esc(p.headline||"")}</div>
        <div class="hint">${esc([(CONCEPTS.find(c=>c[0]===p.concept)||[,p.concept])[1],p.format&&p.format.replace("_"," "),a.source==="bosso"?"Brand footage":a.source==="yuzu"?"Our install":"",a.title].filter(Boolean).join(" · "))}</div>
        ${ig?`<label class="plabel">Instagram caption</label><textarea class="input" rows="4" data-cap="${esc(ig.id)}">${esc(ig.caption||"")}</textarea>`:""}
        ${fb?`<label class="plabel">Facebook caption</label><textarea class="input" rows="3" data-cap="${esc(fb.id)}">${esc(fb.caption||"")}</textarea>`:""}
        ${open?`<div class="ct-rej"><div class="plabel">What's wrong with it?</div><div class="ct-chips">${REASONS.map(([k,l])=>`<button class="ct-chip" data-rr="${k}">${l}</button>`).join("")}</div>
          <textarea class="input" rows="2" id="rjNote" placeholder="Anything the engine should know (optional)"></textarea>
          <label style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" id="rjRep" checked> Make a replacement for this slot</label>
          <div class="actions"><button class="btn sm danger" data-rj-go="${esc(g.k)}">Reject</button><button class="btn sm ghost" data-rj-x>Cancel</button></div></div>`
        :`<div class="actions"><button class="btn sm primary" data-ap="${esc(g.k)}">✓ Approve</button><button class="btn sm ghost" data-rj="${esc(g.k)}">✕ Reject</button></div>`}
      </div></div></div>`;
  }
  function approve(){
    const R=groups(["review"]),A=groups(["approved"]),S=posts.filter(p=>p.status==="scheduled"||p.status==="queued").sort((a,b)=>String(a.scheduled_for||"").localeCompare(String(b.scheduled_for||"")));
    const X=groups(["rejected","skipped"]).slice(-6).reverse();
    return conn()+`<div class="hint" style="margin-bottom:10px">Every night at 8:47pm the engine builds the next day's 3 posts (9am · 1pm · 7pm). Approve them here. Only approved posts go to Buffer, and anything you reject (with a reason) teaches the engine what not to make. Posts nobody approves never go out.</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0 8px"><h3 style="margin:0;font-size:15px">Needs your approval · ${R.length}</h3>${R.length>1?`<button class="btn sm primary" data-ap-all>✓ Approve all ${R.length}</button>`:""}</div>
      ${R.length?`<div style="display:grid;gap:12px">${R.map(reviewCard).join("")}</div>`:`<div class="ct-empty"><b>Nothing to approve</b>Tomorrow's posts show up here after 8:47pm.</div>`}
      <h3 style="margin:18px 0 8px;font-size:15px">Approved · ${A.length}</h3>
      ${A.length?`<div class="ct-list" style="max-height:none;padding:0">${A.map(g=>`<div style="display:grid;grid-template-columns:110px 1fr;gap:10px;align-items:center"><div style="font-size:12.5px;color:var(--mute)">${esc(dayName(g.date))}<div style="font-weight:700;color:var(--ink)">${SLOTS[g.slot]}</div></div>${postCard(g.rows[0])}</div>`).join("")}</div><div class="hint">These go into Buffer at the next run (7:47am, 11:47am or 5:47pm) before their time.</div>`:`<div class="hint">Nothing approved yet.</div>`}
      <h3 style="margin:18px 0 8px;font-size:15px">Scheduled in Buffer · ${S.length}</h3>
      ${S.length?queueList(S):`<div class="hint">Nothing scheduled right now.</div>`}
      ${X.length?`<h3 style="margin:18px 0 8px;font-size:15px">Recently rejected or skipped</h3><div class="ct-list" style="max-height:none;padding:0">${X.map(g=>{const r=g.rows[0];return `<div><div class="hint">${esc(dayName(g.date))} ${SLOTS[g.slot]} · ${r.status==="skipped"?"not approved in time":esc((REASONS.find(x=>x[0]===r.review_reason)||[,r.review_reason||"rejected"])[1])}${r.review_note?` · “${esc(r.review_note)}”`:""}</div>${postCard(r)}</div>`}).join("")}</div>`:""}`;
  }
  async function saveGroup(k,patch){
    const g=groups(["review"]).find(x=>x.k===k);if(!g)return;
    for(const r of g.rows){
      const ta=document.querySelector(`[data-cap="${r.id}"]`);const cap=ta?ta.value:r.caption;
      const upd={...patch,caption:cap,reviewed_at:new Date().toISOString()};
      const {error}=await db.from("content_posts").update(upd).eq("id",r.id);
      if(error){toast(error.message);return false}
      Object.assign(r,upd);
    }
    return true;
  }
  function insights(){
    const P=posts.filter(p=>p.status==="posted"&&p.platform!=="meta_ads"&&p.metrics&&Object.keys(p.metrics).length);
    const M=(p,k)=>Number((p.metrics||{})[k]||0);
    const eng=p=>M(p,"reactions")+M(p,"comments")+M(p,"shares")+M(p,"saves");
    const sum=(L,k)=>L.reduce((a,p)=>a+(typeof k==="function"?k(p):M(p,k)),0);
    const pct=(a,b)=>b?(100*a/b).toFixed(1)+"%":"–";
    const days=n=>P.filter(p=>Date.now()-new Date(p.posted_at)<n*864e5);
    const L30=days(30),L7=days(7);
    const block=(k,label,bg,lg)=>{const L=P.filter(p=>p.platform===k);if(!L.length)return `<div class="ct-kpi"><b>–</b><span>${label}: no data yet</span></div>`;
      const reach=sum(L,"reach"),views=sum(L,"views")||sum(L,"impressions"),e=sum(L,eng);
      const watch=L.filter(p=>M(p,"averageTimeWatched")).map(p=>M(p,"averageTimeWatched"));
      return `<div class="ct-col" style="padding:12px"><div class="ct-ch" style="padding:0 0 10px"><div class="lg" style="background:${bg}">${lg}</div><div><b>${label}</b><small>${L.length} posts tracked</small></div></div>
        <div class="ct-kv"><span>Reach</span><b>${num(reach)}</b><span>${k==="facebook"?"Impressions":"Views"}</span><b>${num(views)}</b><span>Engagements</span><b>${num(e)} <small style="color:var(--faint)">(${pct(e,reach)} of reach)</small></b>
        <span>Shares · saves</span><b>${num(sum(L,"shares"))} · ${num(sum(L,"saves"))}</b>${watch.length?`<span>Avg watch</span><b>${(watch.reduce((a,b)=>a+b,0)/watch.length).toFixed(1)}s</b>`:""}${k==="facebook"?`<span>Link clicks</span><b>${num(sum(L,"clicks"))}</b>`:""}
        <span>Avg reach/post</span><b>${num(Math.round(reach/L.length))}</b></div></div>`};
    const top=[...P].sort((a,b)=>(M(b,"views")||M(b,"reach"))-(M(a,"views")||M(a,"reach"))).slice(0,6);
    const best=[...P].filter(p=>M(p,"reach")>=100).sort((a,b)=>eng(b)/M(b,"reach")-eng(a)/M(a,"reach")).slice(0,4);
    const hr=new Array(24).fill(0).map(()=>[0,0]);P.forEach(p=>{const h=new Date(p.posted_at).getHours();hr[h][0]+=M(p,"reach");hr[h][1]++});
    const bestH=hr.map((v,h)=>[h,v[1]?v[0]/v[1]:0,v[1]]).filter(x=>x[2]).sort((a,b)=>b[1]-a[1]).slice(0,3);
    const hh=h=>new Date(2000,0,1,h).toLocaleTimeString("en-US",{hour:"numeric"});
    const vid=P.filter(p=>M(p,"views")||/video|reel/i.test(p.kind||"")),reachV=vid.length?sum(vid,"reach")/vid.length:0;
    if(!P.length)return conn()+`<div class="ct-empty"><b>No post data yet</b>Insights fill in after the next engine run syncs Buffer.</div>`;
    return conn()+`<div class="ct-kpis">
        <div class="ct-kpi"><b>${num(sum(P,"reach"))}</b><span>total reach · ${P.length} posts</span></div>
        <div class="ct-kpi"><b>${num(sum(L30,"reach"))}</b><span>reach, last 30 days</span></div>
        <div class="ct-kpi"><b>${num(sum(L7,"reach"))}</b><span>reach, last 7 days</span></div>
        <div class="ct-kpi"><b>${pct(sum(P,eng),sum(P,"reach"))}</b><span>engagement rate</span></div>
        <div class="ct-kpi"><b>${num(sum(P,"shares"))}</b><span>shares</span></div></div>
      <div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))">${block("facebook","Facebook","#1877f2","f")}${block("instagram","Instagram","linear-gradient(45deg,#f58529,#dd2a7b,#8134af)","IG")}</div>
      <h3 style="margin:18px 0 8px;font-size:15px">What the numbers say</h3>
      <div class="ct-warn" style="display:grid;gap:6px">
        <div>• Top post is <b>${esc((top[0].caption||"").split("\n")[0].slice(0,60))}</b> on ${esc(top[0].platform)}, with ${num(M(top[0],"views")||M(top[0],"reach"))} ${M(top[0],"views")?"views":"reach"}. That's ${(((M(top[0],"reach"))/Math.max(1,sum(P,"reach")))*100).toFixed(0)}% of all reach from one post, so make more like it.</div>
        ${bestH.length?`<div>• Best posting hours so far (avg reach): ${bestH.map(([h,r,c])=>`<b>${hh(h)}</b> (${num(Math.round(r))}, ${c} post${c>1?"s":""})`).join(", ")}.</div>`:""}
        <div>• Comments are at <b>${num(sum(P,"comments"))}</b>. Ask a question in the caption ("Which color for your house?") to start some.</div>
        <div>• ${L7.length?`${L7.length} post${L7.length>1?"s":""} in the last 7 days.`:`<b>Nothing posted in the last 7 days.</b> The engine fixes this once you approve drafts.`}</div>
      </div>
      <h3 style="margin:18px 0 8px;font-size:15px">Top posts</h3><div class="ct-appr">${top.map(p=>`<div>${`<div style="font-size:12px;font-weight:800;text-transform:capitalize;color:${p.platform==="facebook"?"#6ea8ff":"#f08cc0"}">${esc(p.platform)}</div>`}${postCard(p)}</div>`).join("")}</div>
      ${best.length?`<h3 style="margin:18px 0 8px;font-size:15px">Most engaging (per person reached)</h3><div class="ct-appr">${best.map(p=>`<div><div style="font-size:12px;color:var(--mute)">${pct(eng(p),M(p,"reach"))} engaged</div>${postCard(p)}</div>`).join("")}</div>`:""}
      <div class="hint" style="margin-top:12px">Pulled from Facebook and Instagram through Buffer. Numbers refresh every engine run (8:43am · 12:43pm · 6:43pm). Follower counts aren't available through Buffer's connection, so check them in Meta Business Suite.</div>`;
  }
  function queueList(L){
    return `<div class="ct-list" style="max-height:none;padding:0">${L.map(p=>`<div style="display:grid;grid-template-columns:110px 1fr;gap:10px;align-items:center"><div style="font-size:12.5px;color:var(--mute)">${esc(when(p.scheduled_for))}<div style="font-weight:700;color:var(--ink);text-transform:capitalize">${esc(p.platform)}</div></div>${postCard(p)}</div>`).join("")}</div>`;
  }
  function queue(){
    const L=posts.filter(p=>p.status==="scheduled"||p.status==="queued").sort((a,b)=>String(a.scheduled_for||"").localeCompare(String(b.scheduled_for||"")));
    return L.length?`<div class="ct-list" style="max-height:none;padding:0">${L.map(p=>`<div style="display:grid;grid-template-columns:110px 1fr;gap:10px;align-items:center"><div style="font-size:12.5px;color:var(--mute)">${esc(when(p.scheduled_for))}<div style="font-weight:700;color:var(--ink);text-transform:capitalize">${esc(p.platform)}</div></div>${postCard(p)}</div>`).join("")}</div>`
      :`<div class="ct-empty"><b>Nothing queued</b>The Content engine queues 2 posts a day once Buffer has your Facebook Page and Instagram.</div>`;
  }
  function render(){
    const v=$("#v-content");if(!v)return;
    if(!loaded){v.innerHTML='<div class="empty"><h3>Loading content…</h3></div>';return}
    const live=posts.filter(p=>p.status==="posted"&&p.platform!=="meta_ads"),q=posts.filter(p=>p.status==="scheduled"||p.status==="queued"),dr=posts.filter(p=>p.status==="draft");
    const fresh=assets.filter(a=>!postsFor(a.id).some(p=>p.platform!=="meta_ads"&&USED.includes(p.status))).length;
    v.innerHTML=`<div class="ct-hd"><div><h2>Content</h2><p>Everything we can post, and everywhere it's been posted. Nothing goes out twice.</p></div>
      <div class="ct-seg">${[["library","Library"],["posted","Posted"],["insights","Insights"],["approve","Approve"+(posts.some(p=>p.status==="review")?` (${groups(["review"]).length})`:"")]].map(([k,l])=>`<button data-ct-sub="${k}" aria-pressed="${sub===k}">${l}</button>`).join("")}</div></div>
      ${err?`<div class="empty" style="color:var(--bad)">${esc(err)}</div>`:""}
      <div class="ct-kpis">
        <div class="ct-kpi"><b>${assets.length}</b><span>in the library</span></div>
        <div class="ct-kpi"><b>${fresh}</b><span>never posted</span></div>
        <div class="ct-kpi"><b>${live.length}</b><span>posted organic</span></div>
        <div class="ct-kpi"><b>${groups(["review"]).length}</b><span>to approve</span></div>
        <div class="ct-kpi"><b>${assets.filter(a=>a.source==="yuzu"&&a.kind!=="ad").length}</b><span>our own installs</span></div>
      </div>
      ${sub==="library"?library():sub==="posted"?posted():sub==="insights"?insights():sub==="approve"?approve():queue()}`;
  }

  /* ---------- asset sheet ---------- */
  function sheet(id){
    const a=assets.find(x=>x.id===id);if(!a)return;openA=id;const admin=isAdmin(),P=postsFor(id);
    document.getElementById("ct-modal")?.remove();
    document.body.insertAdjacentHTML("beforeend",`<div class="ct-modal" id="ct-modal"><div class="ct-mc">
      <div class="ct-mv">${a.kind==="photo"||/\.jpe?g$/i.test(a.url)?`<img src="${esc(a.url)}" alt="">`:`<video src="${esc(a.url)}" controls playsinline muted loop autoplay></video>`}</div>
      <div class="ct-mi">
        <div style="display:flex;gap:8px;align-items:center"><h3>${esc(a.scene||a.title)}</h3><button class="x" data-ct-close aria-label="Close">×</button></div>
        ${a.source==="competitor"?`<div class="ct-warn" style="border-color:rgba(196,167,255,.4);background:rgba(196,167,255,.08);color:#d8c8ff">Competitor photo. For comparison content only (track vs. clips, showroom, product). Never captioned as our work, and the engine never auto-posts it.</div>`:""}
        ${a.source==="unknown"?`<div class="ct-warn" style="border-color:rgba(240,179,90,.4);background:rgba(240,179,90,.08);color:#f0c98a">Not sure if this is one of our installs or Bosso footage. Brand footage is never captioned as local.${admin?`<div class="actions" style="margin-top:8px"><button class="btn sm" data-ct-src="yuzu">It's ours</button><button class="btn sm" data-ct-src="bosso">It's brand footage</button></div>`:""}</div>`:""}
        ${a.people?`<div class="ct-warn" style="border-color:rgba(239,125,107,.4);background:rgba(239,125,107,.08);color:#f3b0a4">Has a person in it. The engine skips it.${admin?` <button class="btn sm ghost" data-ct-people>No person, use it</button>`:""}</div>`:""}
        ${a.source==="bosso"?`<div class="ct-warn">Brand footage from Bosso, not one of our installs. Fine for general posts. Never caption it as a South Jersey job.</div>`:""}
        <div class="ct-kv"><span>File</span><b>${esc(a.title)}</b><span>Type</span><b>${esc(a.kind)}${a.dur?` · ${fmtDur(a.dur)}`:""} · ${esc(a.orient||"")} ${a.w?`${a.w}×${a.h}`:""}</b>
          <span>From</span><b>${esc(a.folder||"")}</b><span>Light</span><b>${esc(a.daynight||"")}</b>
          <span>Colors</span><b>${(a.colors||[]).map(c=>`<span class="ct-dot" style="display:inline-block;background:${COLORS[c]||"#888"};margin-right:4px"></span>${esc(c)}`).join(" · ")||"–"}</b></div>
        <div><div class="plabel" style="margin-bottom:6px">Concepts it fits${admin?" (tap to change)":""}</div>
          <div class="ct-tagged">${CONCEPTS.map(([k,l])=>`<button class="ct-chip" ${admin?`data-ct-tag="${k}"`:"disabled"} aria-pressed="${(a.concepts||[]).includes(k)}">${l}</button>`).join("")}</div></div>
        <div><div class="plabel" style="margin-bottom:6px">Where it's been posted</div>
          ${P.length?`<div class="ct-list" style="padding:0;max-height:none">${P.map(postCard).join("")}</div>`:`<div class="hint">Not posted anywhere yet.</div>`}</div>
        ${admin?`<div class="actions"><button class="btn sm" data-ct-mark="facebook">Mark posted on Facebook</button><button class="btn sm" data-ct-mark="instagram">Mark posted on Instagram</button><button class="btn sm ghost" data-ct-copy>Copy link</button><button class="btn sm danger" data-ct-retire>Retire</button></div>`:""}
      </div></div></div>`);
  }
  async function toggleTag(k){
    const a=assets.find(x=>x.id===openA);if(!a)return;
    const c=new Set(a.concepts||[]);c.has(k)?c.delete(k):c.add(k);
    const {error}=await db.from("content_assets").update({concepts:[...c]}).eq("id",a.id);
    if(error){toast(error.message);return}a.concepts=[...c];sheet(a.id);render();
  }
  async function mark(pf){
    const a=assets.find(x=>x.id===openA);if(!a)return;
    const {data,error}=await db.from("content_posts").insert({asset_id:a.id,platform:pf,status:"posted",posted_at:new Date().toISOString(),caption:"Marked posted by hand",created_by:me}).select().single();
    if(error){toast(error.message);return}posts.unshift(data);toast(`Marked posted on ${pf==="facebook"?"Facebook":"Instagram"}`);sheet(a.id);render();
  }
  async function setField(patch,msg){
    const a=assets.find(x=>x.id===openA);if(!a)return;
    const {error}=await db.from("content_assets").update(patch).eq("id",a.id);
    if(error){toast(error.message);return}Object.assign(a,patch);toast(msg);sheet(a.id);render();
  }
  async function retire(){
    const a=assets.find(x=>x.id===openA);if(!a)return;
    const {error}=await db.from("content_assets").update({status:"retired"}).eq("id",a.id);
    if(error){toast(error.message);return}assets=assets.filter(x=>x.id!==a.id);$("#ct-modal")?.remove();toast("Retired: the engine won't use it");render();
  }

  document.addEventListener("click",e=>{
    const t=e.target;
    if(t.closest("[data-ct-close]")||t.id==="ct-modal"){$("#ct-modal")?.remove();openA=null;return}
    const o=t.closest("[data-ct-open]");if(o){sheet(o.dataset.ctOpen);return}
    const s=t.closest("[data-ct-sub]");if(s){sub=s.dataset.ctSub;render();return}
    const c=t.closest("[data-ct-concept]");if(c){F.concept=F.concept===c.dataset.ctConcept?"":c.dataset.ctConcept;render();return}
    const co=t.closest("[data-ct-color]");if(co){F.color=F.color===co.dataset.ctColor?"":co.dataset.ctColor;render();return}
    if(t.closest("[data-ct-fresh]")){F.fresh=!F.fresh;render();return}
    const tg=t.closest("[data-ct-tag]");if(tg){toggleTag(tg.dataset.ctTag);return}
    const mk=t.closest("[data-ct-mark]");if(mk){mark(mk.dataset.ctMark);return}
    if(t.closest("[data-ct-retire]")){retire();return}
    const sr=t.closest("[data-ct-src]");if(sr){setField({source:sr.dataset.ctSrc},sr.dataset.ctSrc==="yuzu"?"Marked as our install":"Marked as brand footage");return}
    if(t.closest("[data-ct-people]")){setField({people:false},"Cleared: the engine can use it");return}
    const keepCaps=()=>document.querySelectorAll("[data-cap]").forEach(ta=>{const r=posts.find(x=>String(x.id)===ta.dataset.cap);if(r)r.caption=ta.value});
    const ap=t.closest("[data-ap]");if(ap){(async()=>{ap.disabled=true;if(await saveGroup(ap.dataset.ap,{status:"approved",review_reason:null}))toast("Approved \u2713 it goes to Buffer before its time");render()})();return}
    if(t.closest("[data-ap-all]")){(async()=>{for(const g of groups(["review"]))if(!(await saveGroup(g.k,{status:"approved",review_reason:null})))break;toast("All approved \u2713");render()})();return}
    const rj=t.closest("[data-rj]");if(rj){keepCaps();rej=rj.dataset.rj;render();return}
    if(t.closest("[data-rj-x]")){keepCaps();rej=null;render();return}
    const rr=t.closest("[data-rr]");if(rr){document.querySelectorAll("[data-rr]").forEach(b=>b.setAttribute("aria-pressed",b===rr));rr.closest(".ct-rej").dataset.reason=rr.dataset.rr;return}
    const go=t.closest("[data-rj-go]");if(go){const box=go.closest(".ct-rej"),reason=box.dataset.reason;if(!reason){toast("Pick what's wrong so the engine learns");return}
      (async()=>{go.disabled=true;const note=($("#rjNote")?.value||"").trim(),rep=!!$("#rjRep")?.checked;
        if(await saveGroup(go.dataset.rjGo,{status:"rejected",review_reason:reason,review_note:note||null,want_replacement:rep})){
          if(reason==="already_posted"){const g=posts.find(x=>x.for_date+"|"+x.slot===go.dataset.rjGo&&x.asset_id);if(g){const a=assets.find(x=>x.id===g.asset_id);if(a){const meta={...(a.meta||{}),posted_before:true};await db.from("content_assets").update({meta}).eq("id",a.id);a.meta=meta}}}
          toast(rep?"Rejected. A replacement gets built at the next run":"Rejected. The engine will learn from it");rej=null;render()}})();return}
    if(t.closest("[data-ct-copy]")){const a=assets.find(x=>x.id===openA);if(a)navigator.clipboard?.writeText(a.url).then(()=>toast("Link copied"),()=>toast(a.url));return}
  });
  document.addEventListener("input",e=>{if(e.target.id==="ct-q"){F.q=e.target.value;clearTimeout(render.t);render.t=setTimeout(()=>{render();const i=$("#ct-q");if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}});
  document.addEventListener("change",e=>{if(e.target.id==="ct-kind"){F.kind=e.target.value;render()}if(e.target.id==="ct-src"){F.source=e.target.value;render()}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#ct-modal")){$("#ct-modal").remove();e.stopImmediatePropagation()}},true);

  const _setView=setView;
  setView=function(v){
    _setView(v);
    $("#v-content").hidden=view!=="content";
    if(view==="content"){
      document.querySelectorAll("main > section").forEach(s=>{if(s.id!=="v-content")s.hidden=true});
      const k=$("#kpis");if(k)k.hidden=true;
      render();load().then(render);
    }
  };
  const _renderAll=renderAll;
  renderAll=function(){if(view==="content"){const k=$("#kpis");if(k)k.hidden=true;return}_renderAll()};
  window.YUZU_CONTENT={reload:()=>load().then(render),get assets(){return assets},get posts(){return posts}};
  (function first(n){
    if(typeof me!=="undefined"&&me&&db){if(typeof renderTabs==="function"&&document.querySelector(".tabs button"))renderTabs();return}
    if(n<120)setTimeout(()=>first(n+1),250);
  })(0);
})();
