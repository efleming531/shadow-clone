/* ---------- twister-app.js (Dec 30 2026) ----------
   The CRM app is called Twister: the browser tab, the Dock / home screen button and its icon.
   Only runs on the CRM page (loaded from crm-41.js), so proposals, signing, portal and hiring pages keep the Yuzu logo. */
(function(){
  if(window.__twApp)return;window.__twApp=1;
  var me=document.querySelector('script[src*="twister-app.js"]'),B=me?me.src.replace(/twister-app\.js.*$/,"icons/"):"icons/",h=document.head;
  function link(rel,href,x){var l=document.createElement("link");l.rel=rel;l.href=href;for(var k in x||{})l.setAttribute(k,x[k]);h.appendChild(l)}
  function meta(n,c){var m=document.querySelector('meta[name="'+n+'"]')||h.appendChild(Object.assign(document.createElement("meta"),{name:n}));m.content=c}
  document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"],link[rel="manifest"]').forEach(function(l){l.remove()});
  link("icon",B+"twister.svg",{type:"image/svg+xml"});link("icon",B+"twister-192.png",{type:"image/png",sizes:"192x192"});link("apple-touch-icon",B+"twister-180.png",{sizes:"180x180"});link("manifest","twister.webmanifest?v=1");
  meta("apple-mobile-web-app-title","Twister");meta("application-name","Twister");
  function fix(){var t=document.title,n=t==="Yuzu Lighting CRM"?"Twister":t.replace(/^Forge \u00b7 /,"Twister \u00b7 ").replace(/^Twister \u00b7 Twister/,"Twister");if(n!==t)document.title=n}
  fix();var el=document.querySelector("title");if(el)new MutationObserver(fix).observe(el,{childList:true,characterData:true,subtree:true});
})();
