/* crm-35.js - Lead sources + revenue breakdown on the Deals tab.
   - Adds lead sources: Family, Stratus (window cleaning), Other business.
   - Deals tab gets a "Where the money comes from" panel on top:
       Revenue by lead source (donut + total, deals per source)
       Revenue by channel (website leads split by the ad/visit channel that brought them: Meta Ads, Google Ads, Search, Direct...)
       Leads by source (how many leads each source generated, how many closed, close rate, revenue per lead)
   Revenue = price on Closed won / Installed deals. Collected = deposits paid. */
(function(){
  const ADD=["Family","Stratus","Other business"];
  try{ADD.forEach(s=>{if(!SOURCES.includes(s))SOURCES.splice(SOURCES.indexOf("Other")>-1?SOURCES.indexOf("Other"):SOURCES.length,0,s)})}catch(e){}
  const LABEL={Stratus:"Stratus (window cleaning)"};
  const lab=s=>LABEL[s]||s;
  function fixSrcSelect(){
    const sel=document.getElementById("src");if(!sel)return;
    ADD.forEach(s=>{if(![...sel.options].some(o=>o.value===s)){const o=document.createElement("option");o.value=s;o.textContent=lab(s);const other=[...sel.options].find(o=>o.value==="Other");sel.insertBefore(o,other||null)}});
  }
  const PAL=["#fbe3a8","#8fb8e8","#8fd19e","#c9a3ff","#f0b35a","#ef7d6b","#6fd6d0","#f08cc0","#b8c27a","#a39d92","#e9b85c","#7aa2f7"];
  const css=document.createElement("style");css.textContent=`
  .rv-wrap{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))}
  .rv-card{background:var(--raise,#141414);border:1px solid var(--line,#262626);border-radius:14px;padding:14px;display:grid;gap:10px}
  .rv-card h3{margin:0;font-size:15px}.rv-card p{margin:0;color:var(--faint,#8a857c);font-size:12.5px}
  .rv-pie{display:grid;grid-template-columns:150px 1fr;gap:14px;align-items:center}
  @media(max-width:420px){.rv-pie{grid-template-columns:120px 1fr}}
  .rv-pie svg{width:100%;height:auto;display:block}
  .rv-leg{display:grid;gap:6px;font-size:13px}
  .rv-leg div{display:grid;grid-template-columns:10px 1fr auto;gap:8px;align-items:center}
  .rv-leg i{width:10px;height:10px;border-radius:3px}
  .rv-leg b{font-variant-numeric:tabular-nums}.rv-leg small{color:var(--faint,#8a857c);display:block;font-size:11.5px}
  .rv-kpis{display:flex;gap:10px;flex-wrap:wrap}
  .rv-kpi{flex:1 1 120px;background:var(--raise,#141414);border:1px solid var(--line,#262626);border-radius:12px;padding:10px 12px}
  .rv-kpi b{display:block;font-size:22px;font-family:var(--display,inherit)}.rv-kpi span{font-size:12px;color:var(--faint,#8a857c)}
  .rv-tbl{width:100%;border-collapse:collapse;font-size:13px}.rv-tbl th,.rv-tbl td{padding:7px 6px;border-bottom:1px solid var(--line,#262626);text-align:right;font-variant-numeric:tabular-nums}
  .rv-tbl th:first-child,.rv-tbl td:first-child{text-align:left}.rv-tbl th{color:var(--faint,#8a857c);font-weight:600;font-size:11.5px}
  .rv-bar{height:6px;border-radius:3px;background:var(--line,#262626);overflow:hidden;margin-top:4px}.rv-bar i{display:block;height:100%}
  [data-rv-leg][hidden],.rv-det[hidden]{display:none!important}
  .rv-dg{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;margin:10px 0}.rv-dg b{display:block;font-size:17px;font-variant-numeric:tabular-nums}.rv-dg span{font-size:11.5px;color:var(--faint,#8a857c)}
  .rv-dl{display:grid;border-top:1px solid var(--line,#262626);margin-bottom:6px}.rv-dl .dlrow{display:flex;justify-content:space-between;background:none;border:0;border-bottom:1px solid var(--line,#262626);color:inherit;font:inherit;font-size:13px;cursor:pointer;text-align:left}
  .rv-seg{display:inline-flex;border:1px solid var(--line,#262626);border-radius:999px;padding:2px}.rv-seg button{background:none;border:0;color:var(--mute,#bbb);padding:4px 10px;border-radius:999px;font:inherit;font-size:12.5px;cursor:pointer}
  .rv-seg button[aria-pressed=true]{background:var(--ink,#f4f1ea);color:#000}`;
  document.head.appendChild(css);

  let chan={},chanLoaded=false,range="all";
  async function loadChannels(){
    if(chanLoaded)return;chanLoaded=true;
    try{const {data}=await db.from("site_events").select("lead_id,channel,ts").not("lead_id","is",null).order("ts",{ascending:true}).limit(5000);
      (data||[]).forEach(e=>{if(e.lead_id&&!chan[e.lead_id])chan[e.lead_id]=e.channel||"Direct"});}catch(e){}
    paint();
  }
  const m=n=>"$"+Math.round(+n||0).toLocaleString("en-US");
  const won=l=>{try{return WON.has(l.st.sales)}catch(e){return ["s_won","s_installed"].includes(l.st&&l.st.sales)}};
  const paid=l=>+(l.depositPaid&&l.depositPaid.amount)||0;
  const inRange=l=>{if(range==="all")return true;const d=new Date(l.dates?.s_won||l.createdAt||l.updatedAt||0),n=new Date();
    if(range==="month")return d.getFullYear()===n.getFullYear()&&d.getMonth()===n.getMonth();
    if(range==="30")return Date.now()-d<30*864e5;return true};
  const isTest=l=>/^test\b/i.test(l.name||"")||l.example;
  function srcOf(l){return (l.source||"").trim()||"Not set"}
  function chOf(l){const s=srcOf(l);if(s==="Website"||s==="Quiz funnel")return chan[l.id]||"Website (no visit data)";return s}

  function donut(rows,total){
    let a=-Math.PI/2;const R=60,r=38,c=70;
    const arcs=rows.filter(x=>x.v>0).map((x,i)=>{const f=x.v/total,b=a+f*Math.PI*2;
      const big=f>.5?1:0,p=(t,rr)=>[c+rr*Math.cos(t),c+rr*Math.sin(t)];
      const [x1,y1]=p(a,R),[x2,y2]=p(b-1e-4,R),[x3,y3]=p(b-1e-4,r),[x4,y4]=p(a,r);
      const d=f>=.9999?`M${c-R},${c}a${R},${R} 0 1,0 ${2*R},0a${R},${R} 0 1,0 -${2*R},0M${c-r},${c}a${r},${r} 0 1,1 ${2*r},0a${r},${r} 0 1,1 -${2*r},0`
        :`M${x1},${y1}A${R},${R} 0 ${big} 1 ${x2},${y2}L${x3},${y3}A${r},${r} 0 ${big} 0 ${x4},${y4}Z`;
      a=b;return `<path d="${d}" data-k="${esc(x.k)}" fill="${x.c}" fill-rule="evenodd" style="cursor:pointer;transition:opacity .15s"><title>${esc(x.k)}: ${m(x.v)}</title></path>`}).join("");
    return `<svg viewBox="0 0 140 140" role="img" aria-label="Revenue split">${arcs||`<circle cx="70" cy="70" r="49" fill="none" stroke="#333" stroke-width="22"/>`}
      <text x="70" y="66" text-anchor="middle" fill="currentColor" font-size="15" font-weight="800">${total>=1e4?"$"+(total/1e3).toFixed(1).replace(/\.0$/,"")+"K":m(total)}</text>
      <text x="70" y="82" text-anchor="middle" fill="#8a857c" font-size="9">revenue</text></svg>`;
  }
  function group(list,keyFn){
    const g={};list.forEach(l=>{const k=keyFn(l);(g[k]=g[k]||{k,v:0,n:0,col:0,leads:[]});g[k].v+=+l.price||0;g[k].n++;g[k].col+=paid(l);g[k].leads.push(l)});
    return Object.values(g).sort((a,b)=>b.v-a.v||b.n-a.n);
  }
  const colorMap={};let ci=0;const colFor=k=>colorMap[k]||(colorMap[k]=PAL[ci++%PAL.length]);
  function pieCard(title,sub,rows){
    const total=rows.reduce((s,x)=>s+x.v,0),deals=rows.reduce((s,x)=>s+x.n,0);
    rows.forEach(x=>x.c=colFor(x.k));
    return `<div class="rv-card"><div><h3>${title}</h3><p>${sub}</p></div>
      <div class="rv-pie">${donut(rows,total||1)}<div class="rv-leg">${rows.length?rows.map(x=>`<div><i style="background:${x.c}"></i><span>${esc(lab(x.k))}<small>${x.n} deal${x.n==1?"":"s"} \u00b7 ${total?Math.round(x.v/total*100):0}%</small></span><b>${m(x.v)}</b></div>`).join(""):`<span class="hint">No closed deals yet.</span>`}</div></div>
      <div class="hint">${deals} deal${deals==1?"":"s"} \u00b7 ${m(total)} sold</div></div>`;
  }
  let pick=null;
  function chanCard(rows,scope){
    const total=rows.reduce((t,x)=>t+x.v,0),deals=rows.reduce((t,x)=>t+x.n,0);
    rows.forEach(x=>x.c=colFor(x.k));
    const L={};scope.forEach(l=>{const k=chOf(l);(L[k]=L[k]||[]).push(l)});
    const leg=rows.length?rows.map(x=>`<div data-rv-k="${esc(x.k)}" style="cursor:pointer"><i style="background:${x.c}"></i><span>${esc(lab(x.k))}<small>${x.n} deal${x.n==1?"":"s"} \u00b7 ${total?Math.round(x.v/total*100):0}%</small></span><b>${m(x.v)}</b></div>`).join(""):`<span class="hint">No closed deals yet.</span>`;
    const det=rows.map(x=>{const ls=L[x.k]||[],wn=x.leads;
      return `<div class="rv-det" data-rv-det="${esc(x.k)}" hidden><div style="display:flex;align-items:center;gap:8px"><i style="width:12px;height:12px;border-radius:3px;background:${x.c}"></i><b style="font-size:15px">${esc(lab(x.k))}</b></div>
        <div class="rv-dg"><div><b>${m(x.v)}</b><span>revenue \u00b7 ${total?Math.round(x.v/total*100):0}%</span></div><div><b>${x.n}</b><span>deal${x.n==1?"":"s"} closed</span></div>
        <div><b>${m(x.col)}</b><span>collected</span></div><div><b>${x.n?m(x.v/x.n):"\u2013"}</b><span>avg deal</span></div>
        <div><b>${ls.length}</b><span>leads generated</span></div><div><b>${ls.length?Math.round(x.n/ls.length*100)+"%":"\u2013"}</b><span>close rate</span></div></div>
        <div class="rv-dl">${wn.map(l=>`<button class="dlrow" data-id="${esc(l.id)}" style="padding:6px 0"><span class="dln">${esc(l.name||"Unnamed")}</span><span class="dlp">${m(l.price)}</span></button>`).join("")}</div>
        <div class="hint">Tap the slice again or anywhere outside to go back.</div></div>`}).join("");
    return `<div class="rv-card" id="rvChan"><div><h3>Revenue by channel</h3><p>Where each closed deal came from. Website leads are split by the channel that brought them (Meta ads, Google, search, direct). Hover or tap a slice for that channel's numbers.</p></div>
      <div class="rv-pie">${donut(rows,total||1)}<div><div class="rv-leg" data-rv-leg>${leg}</div>${det}</div></div>
      <div class="hint">${deals} deal${deals==1?"":"s"} \u00b7 ${m(total)} sold</div></div>`;
  }
  function show(k){
    const card=document.getElementById("rvChan");if(!card)return;
    const leg=card.querySelector("[data-rv-leg]");
    card.querySelectorAll("[data-rv-det]").forEach(d=>d.hidden=d.dataset.rvDet!==k);
    if(leg)leg.hidden=!!k;
    card.querySelectorAll("path[data-k]").forEach(p=>p.style.opacity=!k||p.dataset.k===k?"1":".28");
  }
  function render(){
    const v=document.getElementById("v-deals");if(!v)return null;
    const all=(typeof leads!=="undefined"?leads:[]).filter(l=>!isTest(l));
    const scope=all.filter(inRange);
    // imported contacts (e.g. from Stratus OS) aren't new leads; they only count once they close
    const gen=scope.filter(l=>!l.imported||won(l)),imp=scope.length-gen.length;
    const W=scope.filter(won);
    const bySrc=group(W,srcOf), byCh=group(W,chOf);
    const sold=W.reduce((s,l)=>s+(+l.price||0),0),col=W.reduce((s,l)=>s+paid(l),0);
    const lsrc={};gen.forEach(l=>{const k=srcOf(l);(lsrc[k]=lsrc[k]||{k,leads:0,won:0,rev:0});lsrc[k].leads++;if(won(l)){lsrc[k].won++;lsrc[k].rev+=+l.price||0}});
    const lrows=Object.values(lsrc).sort((a,b)=>b.leads-a.leads),maxL=Math.max(1,...lrows.map(x=>x.leads));
    lrows.forEach(x=>x.c=colFor(x.k));
    const el=document.createElement("div");el.className="panel";el.id="rvPanel";
    el.innerHTML=`<div class="hd" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-end"><div><h2>Where the money comes from</h2><p>Revenue and deals by lead source, by channel, and how many leads each source brings in.</p></div>
      <div class="rv-seg">${[["all","All time"],["30","30 days"],["month","This month"]].map(([k,t])=>`<button data-rv-range="${k}" aria-pressed="${range===k}">${t}</button>`).join("")}</div></div>
      <div class="rv-kpis" style="margin-bottom:12px">
        <div class="rv-kpi"><b>${m(sold)}</b><span>revenue sold</span></div>
        <div class="rv-kpi"><b>${W.length}</b><span>deals closed</span></div>
        <div class="rv-kpi"><b>${m(col)}</b><span>cash collected</span></div>
        <div class="rv-kpi"><b>${W.length?m(sold/W.length):"\u2013"}</b><span>avg deal</span></div>
        <div class="rv-kpi"><b>${gen.length}</b><span>leads generated${imp?` <span style="opacity:.7">(+${imp} imported)</span>`:""}</span></div></div>
      <div class="rv-wrap">
        ${chanCard(byCh,gen)}
        <div class="rv-card"><div><h3>Leads by source</h3><p>How many leads each source generated, and how many closed.</p></div>
          <table class="rv-tbl"><thead><tr><th>Source</th><th>Leads</th><th>Closed</th><th>Close rate</th><th>Revenue</th><th>Per lead</th></tr></thead><tbody>
          ${lrows.map(x=>`<tr><td>${esc(lab(x.k))}<div class="rv-bar"><i style="width:${x.leads/maxL*100}%;background:${x.c}"></i></div></td><td>${x.leads}</td><td>${x.won}</td><td>${x.leads?Math.round(x.won/x.leads*100)+"%":"\u2013"}</td><td>${m(x.rev)}</td><td>${x.leads?m(x.rev/x.leads):"\u2013"}</td></tr>`).join("")}
          </tbody></table></div>
      </div>`;
    return el;
  }
  function paint(){
    const v=document.getElementById("v-deals");if(!v||!v.firstChild)return;
    const old=document.getElementById("rvPanel");const el=render();if(!el)return;
    obs.disconnect();
    if(old)old.replaceWith(el);else v.insertBefore(el,v.firstChild);
    obs.observe(v,{childList:true});
  }
  const obs=new MutationObserver(()=>{if(!document.getElementById("rvPanel"))paint()});
  function boot(){
    fixSrcSelect();
    const v=document.getElementById("v-deals");
    if(!v||typeof db==="undefined"||!db){return setTimeout(boot,400)}
    obs.observe(v,{childList:true});paint();loadChannels();
  }
  document.addEventListener("click",e=>{const b=e.target.closest("[data-rv-range]");if(b){range=b.dataset.rvRange;pick=null;paint();return}
    const sl=e.target.closest("#rvChan path[data-k],#rvChan [data-rv-k]");
    if(sl){const k=sl.dataset.k||sl.dataset.rvK;pick=pick===k?null:k;show(pick);return}
    if(pick&&!e.target.closest("#rvChan .rv-det")){pick=null;show(null)}});
  document.addEventListener("mouseover",e=>{if(pick)return;const sl=e.target.closest&&e.target.closest("#rvChan path[data-k]");if(sl)show(sl.dataset.k)});
  document.addEventListener("mouseout",e=>{if(pick)return;const sl=e.target.closest&&e.target.closest("#rvChan path[data-k]");if(sl&&!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest("#rvChan path[data-k]")))show(null)});
  boot();
  setInterval(fixSrcSelect,3000);
})();
