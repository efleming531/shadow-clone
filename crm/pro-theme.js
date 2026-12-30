/* ---------- pro-theme.js (Dec 30 2026) ----------
   The sharper, more serious look for the whole CRM. Loads last, over yuzu-theme.js and forge-theme.js, and changes looks only.
   Every account: the Twister theme (white, black type, Gabarito, round buttons), with underlined page tabs, one joined KPI strip
   and tighter cards and tables. (Before Dec 30 2026 Yuzu was navy and gold and Wisely teal, in Geist with 6px corners.)
   Twister section (body.biz-vault): white with black type in Gabarito and round buttons, the same look as the client CRM (crm.html).
   Its 3D graph is white too. (The section was black all over until Dec 30 2026; Eric asked for the white.)
   Corners: every "border-radius" over 6px in the CRM's styles becomes min(var(--rmax),...), so --rmax sets them all.
   To go back to the old look, take this file out of the list in crm-41.js. */
(function(){
  if(window.__pro)return;window.__pro=1;
  var h=document.head,l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Gabarito:wght@400..800&family=Geist:wght@400..700&display=swap";h.appendChild(l);
  var B="body:not(.biz-vault)",V="html body:not(#_)",VV="body.biz-vault",PAL="--night:#fff!important;--panel:#fff!important;--raise:#F3F3F3!important;--line:#D9D9D9!important;--ink:#000!important;--mute:#595959!important;--faint:#767676!important;--glow:#000!important;--glow-deep:#000!important;--glow-soft:#F3F3F3!important;";
  var css=`
  body{--rmax:999px}
  /* Dec 30 2026 (later): every account wears the Twister theme (Eric's call): white, black type, Gabarito, round buttons.
     The palette is forced on the page, the top bar and the side menu, over yuzu-theme.js (navy and gold) and forge-theme.js (teal). */
  ${V},${V} header.top,${V} .side{${PAL}--display:"Gabarito",system-ui,sans-serif!important;--body:"Gabarito",system-ui,sans-serif!important}
  ${B}{font-size:15px;letter-spacing:0}
  html{background:#fff!important}
  ${V} ::selection{background:#000;color:#fff}
  /* Logos in the top bar were drawn for dark or colored bars: shown as solid black on the white bar. */
  ${V} header.top img.logo,${V} header.top .wz-brand svg{filter:brightness(0)!important;mix-blend-mode:normal!important}
  ${V} header.top .wz-brand,${V} header.top .sw-brand{color:#000!important}
  ${V} header.top .sw-brand i{background:#000!important}
  /* Page tabs stay underlined (not filled) in every account. */
  ${V} #areaTabs .pill,${V} #areaTabs .pill[aria-pressed=true]{background:none!important;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;color:#595959!important}
  ${V} #areaTabs .pill[aria-pressed=true]{color:#000!important;border-bottom-color:#000!important}
  ${V} #areaTabs .pill:hover{background:none!important;color:#000!important}
  ${V} .btn.ghost{color:#000;border-color:#000}
  ${V} header.top .btn.primary,${V} header.top button.primary{background:#000!important;color:#fff!important;border-color:#000!important}
  ${B} header.top .wrap{padding-block:7px;gap:12px}
  ${B} header.top .logo{height:38px}
  ${B} .menuBtn{width:34px;height:34px}
  ${B} main{padding-block:16px 48px;gap:16px}
  ${B} .btn{padding:7px 12px;font-size:13px;font-weight:600;line-height:1.35}
  ${B} .btn.sm{padding:5px 9px;font-size:12.5px}
  ${B} .btn.primary,${B} button.primary{box-shadow:none!important}
  ${B} .search,${B} .select{padding:7px 10px;font-size:13.5px}

  ${B} #areaTabs{gap:22px;border-bottom:1px solid var(--line);padding:0}
  ${B} #areaTabs .pill{background:none!important;border:0!important;border-bottom:2px solid transparent!important;border-radius:0;padding:8px 0 9px;margin-bottom:0;font-size:13.5px;font-weight:500;color:var(--mute)!important}
  ${B} #areaTabs .pill:hover{color:var(--ink)!important}
  ${B} #areaTabs .pill[aria-pressed=true]{color:var(--ink)!important;font-weight:600;border-bottom-color:var(--ink)!important}
  ${B} #areaTabs .pill .n,${B} #areaTabs .pill[aria-pressed=true] .n{color:var(--faint)!important}

  ${B} .kpis{gap:0;background:var(--panel);border:1px solid var(--line);border-radius:6px;overflow:hidden}
  ${B} .kpis .kpi,${B} .kpis .kpi.lit{border:0;border-radius:0;background:var(--panel);padding:12px 16px 13px;box-shadow:-1px 0 0 var(--line),0 -1px 0 var(--line)}
  ${B} .kpi .lab{font-size:12.5px;letter-spacing:0;text-transform:none;font-weight:500}
  ${B} .kpi .val,${B} .kpi.lit .val{font-size:24px;font-weight:600;letter-spacing:-.03em;color:var(--ink);line-height:1.25}
  @media(min-width:700px){${B} .kpis{grid-template-columns:repeat(4,minmax(0,1fr))}}

  ${B} .chip{padding:5px 10px;font-size:12.5px;font-weight:500}
  ${B} .chip[aria-pressed=true]{background:var(--panel);border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink);font-weight:600}
  ${B} .col{background:var(--raise)}
  ${B} .col h3{font-size:13px;font-weight:600;padding:9px 12px}
  ${B} .cards{padding:8px;gap:6px}
  ${B} .card{background:var(--panel);padding:9px 11px;gap:3px;box-shadow:0 1px 1px rgba(16,25,42,.04)}
  ${B} .card:hover{border-color:var(--faint);box-shadow:0 2px 6px rgba(16,25,42,.08)}
  ${B} .card .nm{font-size:13.5px;letter-spacing:-.01em;align-items:center}
  ${B} .card .addr{font-size:12.5px}
  ${B} .card .price{font-size:13px}
  ${B} .tag{letter-spacing:0;text-transform:none;font-size:11.5px;font-weight:600;padding:1px 6px}
  ${B} .track i.on{box-shadow:none}
  ${B} .qcard.sel,${B} .aq.sel{box-shadow:0 0 0 1px var(--ink)}

  ${B} .panel .hd{padding:12px 16px}
  ${B} .panel h2{font-size:15px;font-weight:600;letter-spacing:-.01em}
  ${B} th{font-size:12px;letter-spacing:0;text-transform:none;font-weight:500;background:var(--raise)}
  ${B} th,${B} td{padding:8px 16px}
  ${B} .dlrow{padding:9px 16px}
  ${B} legend,${B} .plabel,${B} .sub-legend,${B} .eyebrow{letter-spacing:0;text-transform:none;font-size:12.5px;font-weight:600;color:var(--ink)}
  ${B} .wz-hd h2{font-size:20px;font-weight:600;letter-spacing:-.02em}
  body.biz-wisely .wz-hd h2::after{display:none}
  ${B} .wz-stat b{font-size:22px;font-weight:600;letter-spacing:-.02em}
  ${B} .sheet{box-shadow:-12px 0 40px rgba(16,25,42,.14)}
  ${B} .sheet .sh h2{font-size:17px;font-weight:600;letter-spacing:-.02em}
  ${B} .sheet .x{width:30px;height:30px;font-size:16px}
  ${B} .scrim{background:rgba(16,25,42,.42)}
  ${B} .toast{font-size:13px;box-shadow:0 6px 24px rgba(16,25,42,.25)}

  ${B} .f input,${B} .f select,${B} .f textarea,${B} .notebar input,${B} .biz .f input{background:var(--panel)}
  ${B} #v-calendar .day.lock{background:repeating-linear-gradient(135deg,var(--panel),var(--panel) 6px,var(--raise) 6px,var(--raise) 12px)}

  ${B} .side{width:220px;padding-inline:10px}
  @media(min-width:901px){${B}.side-open{padding-left:220px}}
  .side .side-hd b{letter-spacing:0;text-transform:none;font-size:13px}
  ${B} .side .tabs{gap:1px}
  ${B} .side .tabs button{padding:8px 10px;font-size:13.5px;font-weight:500;gap:10px}
  ${B} .side .tabs button[aria-pressed=true]{font-weight:600}
  ${B} .forge-sw{padding:8px 10px;font-size:13px;font-weight:600;width:calc(100% - 22px)}

  ${V}{background:#fff;color:#000}
  ${VV}{font-size:16px}
  ${V} header.top{background:#fff!important;border-bottom:2px solid #000}
  ${V} .side{background:#fff;border-right-color:#D9D9D9}
  ${V} .btn,${V} .pill{border:2px solid #000;border-radius:999px;background:#fff;color:#000;font-weight:600}
  ${V} .btn:hover,${V} .pill:hover{background:#000;color:#fff}
  ${V} .btn.primary,${V} button.primary,${V} .pill[aria-pressed=true]{background:#000!important;color:#fff!important;border-color:#000!important;box-shadow:none!important}
  ${V} .pill .n{color:inherit!important;opacity:.7}
  ${V} .side .tabs button{border-radius:999px;font-weight:600;color:#000}
  ${VV} .side .tabs button{padding:10px 16px;font-size:16px}
  ${V} .side .tabs button[aria-pressed=true]{background:#000!important;color:#fff!important}
  ${V} .wz-hd h2{font-weight:800;letter-spacing:-.035em;line-height:1;color:#000}
  ${VV} .wz-hd h2{font-size:34px}
  ${VV} .wz-hd p{font-size:16px}
  ${B} .wz-hd h2{font-size:26px}
  ${V} .wz-card{background:#fff;border-color:#D9D9D9}
  ${VV} input,${VV} select,${VV} textarea{background:#fff!important;color:#000!important;border-color:#767676!important}
  ${V} input::placeholder,${V} textarea::placeholder{color:#595959;opacity:1}
  ${V} .menuBtn{color:#000}
  ${V} .fv-brand{font:700 22px/1 "Gabarito",system-ui,sans-serif!important;letter-spacing:-.02em;color:#000!important}
  ${V} .fv-brand i{display:none}
  ${V} .fv-brand::before{content:"";width:27px;height:30px;margin-right:2px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='250 334 700 766'%3E%3Cg fill='%23000'%3E%3Cpath d='M310 862 272 1096 516 1010Z'/%3E%3Ccircle cx='600.5' cy='677.5' r='343.5'/%3E%3C/g%3E%3Cpath fill='none' stroke='%23fff' stroke-width='49' stroke-linecap='round' d='M421 678A179.5 179.5 0 0 0 780 678A134.5 134.5 0 0 0 511 678A89.5 89.5 0 0 0 690 678A44.75 44.75 0 0 0 600.5 678'/%3E%3C/svg%3E") center/contain no-repeat}
  ${V} .forge-sw{border:2px solid #000;border-radius:999px;background:#fff;color:#000;font-weight:600}
  ${VV} .forge-sw{padding:9px 16px;width:calc(100% - 36px)}
  ${V} .forge-sw i{background:#000!important}
  ${V} :focus-visible{outline:3px solid #000}
  /* The 3D graph: white canvas, black ink (drawn by forge-vault.js through forge-vault-p.js). These are the pieces around it. */
  ${V} .fv-gwrap{border:2px solid #000;border-radius:20px;background:#fff}
  ${V} #fvC:focus-visible{box-shadow:inset 0 0 0 3px #000}
  ${V} .fv-gctl .btn{background:#fff;color:#000;border:2px solid #000;backdrop-filter:none}
  ${V} .fv-gctl .btn:hover{background:#000;color:#fff}
  ${V} .fv-leg button{background:#fff;color:#000;border:2px solid #000;font:600 14px/1 "Gabarito",system-ui,sans-serif;letter-spacing:0;text-transform:none;padding:9px 13px;backdrop-filter:none}
  ${V} .fv-leg button:hover{background:#000;color:#fff}
  ${V} .fv-leg i{display:none}${V} .fv-leg .n{color:inherit;opacity:.65}
  ${V} .fv-pop{background:#fff;color:#000;border:2px solid #000;box-shadow:none;backdrop-filter:none}
  ${V} .fv-x{background:#fff;color:#000;border:2px solid #000}
  ${V} .fv-x:hover{background:#000;color:#fff}
  #tw,#twGo,#tw button,#tw input,#tw select{font-family:"Gabarito",system-ui,sans-serif!important}
  `;
  var st=document.createElement("style");st.id="proTheme";st.textContent=css;h.appendChild(st);
  // Corner cap for every style block the CRM has, including ones added later.
  var R=/^\s*(\d+(?:\.\d+)?)px\s*$/,P=["border-top-left-radius","border-top-right-radius","border-bottom-right-radius","border-bottom-left-radius"],seen=new WeakSet();
  function walk(rules){for(var i=0;i<rules.length;i++){var r=rules[i];if(r.cssRules&&r.cssRules.length)walk(r.cssRules);var s=r.style;if(!s||/leaflet|#tw/.test(r.selectorText||""))continue;
    for(var k=0;k<4;k++){var v=s.getPropertyValue(P[k]),m=R.exec(v);if(m&&+m[1]>6)s.setProperty(P[k],"min(var(--rmax,999px),"+m[1]+"px)",s.getPropertyPriority(P[k]))}}}
  function cap(){for(var i=0;i<document.styleSheets.length;i++){var s=document.styleSheets[i],n=s.ownerNode;if(!n||n===st||n.tagName!=="STYLE"||seen.has(n))continue;try{walk(s.cssRules);seen.add(n)}catch(e){}}}
  var added=function(m){if(m.some(function(x){return [].some.call(x.addedNodes,function(n){return n.tagName==="STYLE"&&n!==st})}))cap()};
  cap();new MutationObserver(added).observe(h,{childList:true});new MutationObserver(added).observe(document.body,{childList:true});
  function keep(){if([].some.call(h.children,function(n){return n.tagName==="STYLE"&&(st.compareDocumentPosition(n)&4)}))h.appendChild(st)}
  setTimeout(keep,1500);setTimeout(keep,5000);
})();
