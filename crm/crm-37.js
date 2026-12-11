/* ---------- Lead source filter: tick boxes instead of one dropdown (crm-37.js) ----------
   Replaces the "All sources" select in the pipeline toolbar with a button that opens a checklist of
   every lead source (plus "No source"). Tick or untick as many as you want; "All" / "None" / "Only"
   shortcuts. Imported contacts (data.imported, e.g. the Stratus OS customer list) are their own
   toggle so they can be hidden or shown on their own. Choice is remembered per browser.
   Works by replacing the global filtered() that the board and Contacts use. */
(function(){
  if(typeof filtered!=="function"||!document.getElementById("src"))return;
  const KEY="yuzuSrcFilter";
  let off=new Set(),hideImp=false,open=false;
  try{const s=JSON.parse(localStorage.getItem(KEY)||"{}");off=new Set(s.off||[]);hideImp=!!s.hideImp}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({off:[...off],hideImp}))}catch(e){}};
  const NONE="(No source)";
  const srcOf=l=>(l.source||"").trim()||NONE;
  function allSources(){
    const set=new Set([...(typeof SOURCES!=="undefined"?SOURCES:[]),...(leads||[]).map(srcOf)]);
    const n={};(leads||[]).forEach(l=>{const k=srcOf(l);n[k]=(n[k]||0)+1});
    return [...set].sort((a,b)=>(n[b]||0)-(n[a]||0)||a.localeCompare(b)).map(k=>({k,n:n[k]||0}));
  }
  document.head.insertAdjacentHTML("beforeend",`<style>
  #src{display:none!important}
  .sf-wrap{position:relative}
  .sf-btn{display:flex;align-items:center;gap:6px}
  .sf-btn b{color:var(--glow);font-weight:600}
  .sf-pop{position:absolute;right:0;top:calc(100% + 6px);z-index:12;width:min(300px,86vw);max-height:min(70vh,520px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.55);padding:8px}
  .sf-top{display:flex;gap:6px;padding:4px 4px 8px;border-bottom:1px solid var(--line);margin-bottom:6px}
  .sf-row{display:flex;align-items:center;gap:10px;padding:8px 8px;border-radius:8px;cursor:pointer;font-size:14px}
  .sf-row:hover{background:var(--raise)}
  .sf-row input{width:18px;height:18px;accent-color:var(--glow);margin:0;flex:none}
  .sf-row .n{margin-left:auto;color:var(--faint);font-size:12px;font-variant-numeric:tabular-nums}
  .sf-row .only{border:0;background:none;color:var(--mute);font-size:12px;cursor:pointer;padding:2px 4px;visibility:hidden}
  .sf-row:hover .only{visibility:visible}
  .sf-sep{border-top:1px solid var(--line);margin:6px 0}
  @media (hover:none){.sf-row .only{visibility:visible}}
  </style>`);
  const sel=$("#src");
  sel.insertAdjacentHTML("afterend",'<div class="sf-wrap" id="sfWrap"><button class="select sf-btn" id="sfBtn" type="button" aria-haspopup="true" aria-expanded="false"></button><div class="sf-pop" id="sfPop" hidden></div></div>');
  sel.value="";
  function label(){
    const all=allSources(),on=all.filter(s=>!off.has(s.k));
    let t=on.length===all.length?"All sources":on.length===0?"No sources":on.length===1?on[0].k:`${on.length} of ${all.length} sources`;
    if(hideImp)t+=" · no imported";
    $("#sfBtn").innerHTML=`${esc(t)} <span aria-hidden="true">▾</span>`;
  }
  function pop(){
    const p=$("#sfPop");p.hidden=!open;$("#sfBtn").setAttribute("aria-expanded",open);
    if(!open)return;
    const all=allSources(),imp=(leads||[]).filter(l=>l.imported).length;
    p.innerHTML=`<div class="sf-top"><button class="btn sm" data-sf="all" type="button">All</button><button class="btn sm ghost" data-sf="none" type="button">Clear all</button></div>
      ${all.map(s=>`<label class="sf-row"><input type="checkbox" data-sfk="${esc(s.k)}" ${off.has(s.k)?"":"checked"}><span>${esc(s.k)}</span><button class="only" data-sf-only="${esc(s.k)}" type="button">only</button><span class="n">${s.n}</span></label>`).join("")}
      ${imp?`<div class="sf-sep"></div><label class="sf-row"><input type="checkbox" data-sf-imp ${hideImp?"":"checked"}><span>Show imported contacts</span><span class="n">${imp}</span></label>`:""}`;
  }
  function apply(){save();label();pop();renderAll()}
  document.addEventListener("click",e=>{
    const t=e.target;
    if(t.closest("#sfBtn")){open=!open;pop();return}
    const o=t.closest("[data-sf-only]");if(o){e.preventDefault();off=new Set(allSources().map(s=>s.k).filter(k=>k!==o.dataset.sfOnly));apply();return}
    const b=t.closest("[data-sf]");if(b){off=b.dataset.sf==="all"?new Set():new Set(allSources().map(s=>s.k));apply();return}
    if(open&&!t.closest("#sfWrap")){open=false;pop()}
  });
  document.addEventListener("change",e=>{
    const t=e.target;
    if(t.dataset&&t.dataset.sfk!=null){if(t.checked)off.delete(t.dataset.sfk);else off.add(t.dataset.sfk);apply();return}
    if(t.matches&&t.matches("[data-sf-imp]")){hideImp=!t.checked;apply()}
  });
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&open){open=false;pop()}});

  // same rules as crm-1's filtered(), with the multi-source pick
  filtered=function(){
    const q=$("#q").value.trim().toLowerCase(),m=$("#mkt").value;
    return leads.filter(l=>{
      if(m&&l.market!==m)return false;
      if(off.size&&off.has(srcOf(l)))return false;
      if(hideImp&&l.imported)return false;
      if(q){const hay=[l.name,l.phone,l.address,l.town,l.email].join(" ").toLowerCase();const qd=q.replace(/\D/g,"");if(!hay.includes(q)&&!(qd.length>=3&&String(l.phone||"").replace(/\D/g,"").includes(qd)))return false}
      return true;
    });
  };
  // "Imported" tag on cards so they read differently from fresh leads
  if(typeof cardHTML==="function"){const _c=cardHTML;cardHTML=function(l,p){const h=_c(l,p);return l.imported?h.replace('<div class="meta">',`<div class="meta"><span class="tag" title="Imported from ${esc(l.importedFrom||"another business")}">Imported</span>`):h}}
  label();
  // refresh the label once leads have loaded / change
  const _ra=renderAll;renderAll=function(){const r=_ra.apply(this,arguments);try{label();if(open)pop()}catch(e){}return r};
})();

/* ---------- Marketing pipeline: "Not interested" stage (Dec 11 2026) ----------
   Added between Unqualified and Lost. Counts as dead in the setter's "My leads" view.
   After registering the stage, leads are reloaded so any lead already in it isn't reset by the first load. */
(function(){
  if(typeof PIPES==="undefined"||!PIPES.marketing||typeof ST==="undefined"||ST.m_notint)return;
  const s={k:"m_notint",n:"Not interested",c:"#c9776a",p:"marketing"};
  const arr=PIPES.marketing.stages,i=arr.findIndex(x=>x.k==="m_lost");
  arr.splice(i<0?arr.length:i,0,{k:s.k,n:s.n,c:s.c});
  ALL.push(s);ST[s.k]=s;
  if(typeof OUTCOMES!=="undefined"&&!OUTCOMES.some(o=>o[0]==="notint"))OUTCOMES.splice(OUTCOMES.length-1,0,["notint","Not interested","m_notint"]);
  if(typeof outcome==="function"){const _o=outcome;outcome=function(l,o){if(o==="notint"){put(l,"m_notint");if(l.st.sales&&!WON.has(l.st.sales))put(l,"s_lost","not interested");return}return _o(l,o)}}
  if(typeof mineStage==="function"){const _m=mineStage;mineStage=function(l){const r=_m(l);return l.st&&l.st.marketing==="m_notint"&&(r==="x_new"||r==="x_sched"||r==="x_noshow")?"x_dead":r}}
  if(typeof loadAll==="function"&&typeof me!=="undefined"&&me)loadAll();
})();

/* ---------- Ops manager never sees job prices (Dec 11 2026) ----------
   The install calendar (crm-13) prints each install's price. For the Ops manager role, rows read from the
   installs table come back with price blanked before any page sees them. (Wraps the shared db client.) */
(function(){
  const strip=r=>{try{if(typeof myRole!=="undefined"&&myRole==="ops"&&r&&r.data){const f=x=>{if(x&&typeof x==="object"&&"price" in x)x.price=null};Array.isArray(r.data)?r.data.forEach(f):f(r.data)}}catch(e){}return r};
  const wrapQ=q=>new Proxy(q,{get(o,k){
    if(k==="then")return (res,rej)=>o.then(strip).then(res,rej);
    const v=o[k];if(typeof v!=="function")return v;
    return (...a)=>{const out=v.apply(o,a);return out&&typeof out.then==="function"&&out!==o?wrapQ(out):out===o?wrapQ(o):out};
  }});
  function wrap(d){if(!d||d.__yzNP)return d;return new Proxy(d,{get(o,k){if(k==="__yzNP")return true;
    if(k==="from")return t=>{const q=o.from(t);return t==="installs"?wrapQ(q):q};
    const v=o[k];return typeof v==="function"?v.bind(o):v}})}
  (function w(n){if(typeof db!=="undefined"&&db){if(!db.__yzNP)db=wrap(db);return}if(n<240)setTimeout(()=>w(n+1),250)})(0);
})();
