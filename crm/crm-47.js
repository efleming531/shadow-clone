/* ---------- crm-47.js v2: Text button (Dec 30 2026) ----------
   One tap opens Messages on that person's own phone (or Mac), in the thread with that homeowner.
   Shows inside the Phone box on the lead sheet, on pipeline cards, and on Contacts rows. Sends nothing by itself.
   v2: the icon is the Twister logo and it's much smaller on cards and rows (the tap area stays finger-sized).
   No button when there's no usable 10-digit number. */
(function(){
  if(typeof leads==="undefined"||!document.getElementById("sheetRoot")||window.__txb)return;window.__txb=1;
  const num=p=>{const d=String(p||"").replace(/\D/g,"");return d.length===10?"+1"+d:d.length===11&&d[0]==="1"?"+"+d:""};
  const ICON='<svg viewBox="250 334 700 766" aria-hidden="true"><path fill="currentColor" d="M310 862 272 1096 516 1010Z"/><circle fill="currentColor" cx="600.5" cy="677.5" r="343.5"/><path fill="none" stroke="var(--txs,#fff)" stroke-width="52" stroke-linecap="round" d="M421 678A179.5 179.5 0 0 0 780 678A134.5 134.5 0 0 0 511 678A89.5 89.5 0 0 0 690 678A44.75 44.75 0 0 0 600.5 678"/></svg>';
  document.head.insertAdjacentHTML("beforeend",`<style>
  .txb{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;text-decoration:none;font:600 13px/1 var(--body,sans-serif);flex:none;-webkit-tap-highlight-color:transparent}
  .txb.ic{position:relative;color:var(--ink);--txs:var(--panel);opacity:.8}
  .txb.ic:hover{opacity:1}
  .txb.ic svg{width:19px;height:21px;display:block}
  .txb.ic::after{content:"";position:absolute;inset:-10px}
  .card .nm .txb.ic{margin:0 0 0 auto;align-self:center;overflow:visible}
  label.txwrap{position:relative}
  label.txwrap #f-phone{padding-right:84px}
  label.txwrap .txb{position:absolute;right:4px;bottom:4px;height:30px;padding:0 10px;background:var(--ink);color:var(--panel)!important;--txs:var(--ink);border-radius:5px}
  label.txwrap .txb svg{width:15px;height:16px}
  .txb:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
  .txb[hidden]{display:none!important}
  </style>`);
  function sheet(){
    const i=document.getElementById("f-phone");if(!i)return;
    const w=i.closest("label");if(!w)return;
    let a=w.querySelector(".txb");
    if(!a){w.classList.add("txwrap");a=document.createElement("a");a.className="txb";a.innerHTML=ICON+"Text";a.setAttribute("aria-label","Text this person");w.appendChild(a);
      i.addEventListener("input",sheet)}
    const n=num(i.value);a.hidden=!n;if(n)a.href="sms:"+n;else a.removeAttribute("href");
  }
  function rows(){
    document.querySelectorAll("#board .card[data-id],#v-contacts .dlrow[data-id]").forEach(c=>{
      if(c.querySelector(".txb"))return;
      const l=leads.find(x=>x.id===c.dataset.id),n=l&&num(l.phone);if(!n)return;
      const s=document.createElement("span");s.className="txb ic";s.dataset.sms=n;s.title="Text "+(l.name||"");s.setAttribute("role","img");s.setAttribute("aria-label","Text "+(l.name||"this person"));s.innerHTML=ICON;
      (c.querySelector(".nm")||c).appendChild(s);
    });
  }
  // Runs before the CRM's own click handler, so tapping the bubble doesn't also open the lead.
  document.addEventListener("click",e=>{
    const s=e.target.closest&&e.target.closest("[data-sms]");if(!s)return;
    e.preventDefault();e.stopImmediatePropagation();
    const a=document.createElement("a");a.href="sms:"+s.dataset.sms;a.hidden=true;document.body.appendChild(a);
    a.addEventListener("click",x=>x.stopPropagation());a.click();a.remove();
  },true);
  const watch=(id,fn)=>{const el=document.getElementById(id);if(el)new MutationObserver(fn).observe(el,{childList:true,subtree:true});fn()};
  watch("sheetRoot",sheet);watch("board",rows);watch("v-contacts",rows);
})();
