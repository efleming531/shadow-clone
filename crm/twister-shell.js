/* ---------- twister-shell.js (Dec 30 2026): gives the main CRM (Yuzu, Wisely, Twister, SolarWizard) the same shell as the client CRM ----------
   The look itself is in twister-ui.css (shared with crm.html), loaded from the same folder as this file. This file only adapts the
   main CRM's page to it, on wide screens:
     - the side menu is always open (no pop-out), with the Twister logo and the business name at the top
     - "+ New lead" moves from the top bar into the side menu, under the name; the old top bar empties out
     - a Settings button (gear) and who is signed in sit at the bottom, above Switch (Switch only exists for Omni Admins)
   Settings opens a full page with tabs (Connector, Account, Onboarding): the Claude connector (make, see and turn off your own link), account, change password, sign out, and (Omni Admin, in the Twister section) Manage logins, which opens the Logins page that used to be a tab. On phones and narrow windows the pop-out menu is unchanged.
   Loads from crm-41.js after pro-theme.js. To remove: take it out of that list. */
(function(){
  if(window.__twShell)return;window.__twShell=1;
  var side=document.getElementById("side"),top=document.querySelector("header.top");if(!side||!top)return;
  var base=(document.currentScript&&document.currentScript.src||"").replace(/[^/]*$/,"");
  var l=document.createElement("link");l.rel="stylesheet";l.href=base+"twister-ui.css";document.head.appendChild(l);
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var LOGO='<svg viewBox="250 334 700 766" aria-hidden="true"><path d="M310 862 272 1096 516 1010Z"/><circle cx="600.5" cy="677.5" r="343.5"/><path fill="none" stroke="#fff" stroke-width="49" stroke-linecap="round" d="M421 678A179.5 179.5 0 0 0 780 678A134.5 134.5 0 0 0 511 678A89.5 89.5 0 0 0 690 678A44.75 44.75 0 0 0 600.5 678"/></svg>';
  var GEAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  var home={};try{home=JSON.parse(sessionStorage.getItem("tw_home")||"{}")||{}}catch(e){}
  var NAMES={yuzu:"Yuzu Lighting",wisely:"Wisely Water",forge:"Twister",solarwizard:"SolarWizard"};
  var bizName=function(){var b=document.body.className;return /\bbiz-vault\b/.test(b)?NAMES.forge:/\bbiz-wisely\b/.test(b)?NAMES.wisely:/\bbiz-solar\b/.test(b)?NAMES.solarwizard:NAMES.yuzu};
  document.head.insertAdjacentHTML("beforeend",'<style id="twShellCss">'
   +'#side .tw-brand,#side .tw-set,#side .tw-who{display:none}'
   +'button[data-view="logins"],button[data-nav="logins"]{display:none!important}'
   +'@media(min-width:941px){'
   +'#side .tw-brand,#side .tw-set{display:flex}#side .tw-who{display:block}'
   +'#side .side-hd,#menuBtn,header.top .logo,header.top .sw-brand,header.top .fv-brand,header.top .wz-brand,header.top [data-pulse-top],.side-scrim,#sideScrim{display:none!important}'
   +'header.top{position:static!important;background:none!important;border:0!important;min-height:0}header.top .wrap{padding-block:6px 0!important;min-height:0;justify-content:flex-end}'
   +'#side .forge-sw i{display:none}#side .forge-sw span{display:none}#side .forge-sw small{margin:0!important;font:inherit;color:inherit;opacity:1;letter-spacing:0;text-transform:none}#side .forge-sw small::after{content:" business"}'
   +'}'
   +'.tw-scrim{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;justify-content:flex-end;font-family:Gabarito,system-ui,sans-serif}'
   +'.tw-panel{width:min(520px,100%);height:100%;background:#fff;color:#000;display:flex;flex-direction:column;overflow:hidden}'
   +'.tw-panel header{padding:20px 24px 14px;display:flex;align-items:center;gap:12px;border-bottom:2px solid #000}.tw-panel h2{font:800 32px/1.1 Gabarito,system-ui,sans-serif;letter-spacing:-.035em;margin:0}'
   +'.tw-panel .bd{flex:1;overflow-y:auto;padding:20px 24px;display:grid;gap:18px;align-content:start}'
   +'.tw-panel h3{font:800 22px/1 Gabarito,system-ui,sans-serif;letter-spacing:-.03em;margin:0 0 6px}.tw-panel p{margin:0;color:#595959;font-size:16px;overflow-wrap:anywhere}.tw-panel p b{color:#000}'
   +'.tw-b{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 19px;border:2px solid #000;border-radius:999px;background:#fff;color:#000;font:600 16px/1 Gabarito,system-ui,sans-serif;cursor:pointer}.tw-b:hover,.tw-b.k{background:#000;color:#fff}.tw-b.k:hover{background:#2b2b2b}'
   +'.tw-panel header .tw-b{margin-left:auto}'
   +'.tw-panel label{display:grid;gap:2px;font:600 15px/1.4 Gabarito,system-ui,sans-serif;max-width:380px}.tw-panel input{width:100%;min-height:42px;padding:8px 0;border:0!important;border-bottom:2px solid #767676!important;border-radius:0!important;background:#fff!important;color:#000!important;font:400 17px/1.3 Gabarito,system-ui,sans-serif;outline:0}.tw-panel input:focus{border-bottom-color:#000!important;box-shadow:0 2px 0 #000}'
   +'.tw-panel :focus-visible{outline:3px solid #000;outline-offset:3px}.tw-msg{font-weight:600;color:#000!important}'
   +'#twSet{display:block}.tw-panel.tw-page{width:auto;height:auto;display:grid;gap:18px;overflow:visible;max-width:860px;font-family:Gabarito,system-ui,sans-serif;background:none}.tw-page h1{font:800 44px/1.05 Gabarito,system-ui,sans-serif;letter-spacing:-.04em;margin:0;color:#000}.tw-tabs{display:flex;gap:6px;flex-wrap:wrap}.tw-page .bd{padding:0;overflow:visible}'
   +'body.tw-settings main>:not(#twSet),body.tw-settings #areaTabs{display:none!important}body.tw-settings #side [aria-pressed=true]:not(.tw-set){background:none!important;color:#000!important}'
   +'.tw-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.tw-box{border:2px solid #000;border-radius:14px;padding:12px 14px;margin-top:10px}.tw-box p{margin:4px 0 8px}.tw-ol{margin:12px 0 8px;padding-left:22px;display:grid;gap:4px;color:#000}'
   +'.tw-chat{display:grid;gap:8px;margin-top:14px;border:1px solid #D9D9D9;border-radius:18px;padding:14px}.tw-panel p.tw-bub{max-width:88%;padding:9px 13px;border-radius:16px;font-size:15px;line-height:1.35;color:#000}.tw-panel p.tw-bub.me{justify-self:end;background:#000;color:#fff;border-bottom-right-radius:5px}.tw-panel p.tw-bub.ai{justify-self:start;background:#F3F3F3;border-bottom-left-radius:5px}'
   +'</style>');
  var brand=document.createElement("div");brand.className="tw-brand";
  var set=document.createElement("button");set.type="button";set.className="tw-set";set.innerHTML=GEAR+"<span>Settings</span>";
  var who=document.createElement("div");who.className="tw-who";who.textContent=home.label||(home.home==="all"?"Omni Admin":"");
  side.insertBefore(brand,side.firstChild);side.appendChild(set);side.appendChild(who);
  var paint=function(){var n=bizName();if(brand.dataset.n!==n){brand.dataset.n=n;brand.innerHTML=LOGO+"<span>"+E(n)+"</span>"}};
  // The position name (Omni Admin, Yuzu Admin...) comes from the database, the same answer the sign-in page gets.
  if(!home.label)setTimeout(function(){var c=client();if(c)c.rpc("my_home").then(function(r){if(r&&r.data&&r.data.label){home.label=r.data.label;who.textContent=r.data.label}},function(){})},1500);
  paint();new MutationObserver(paint).observe(document.body,{attributes:true,attributeFilter:["class"]});
  // "+ New lead" lives in the side menu on wide screens and back in the top bar on narrow ones.
  var nb=document.getElementById("newBtn"),wrap=top.querySelector(".wrap")||top,mq=window.matchMedia("(min-width:941px)");
  var place=function(){if(!nb)return;if(mq.matches){if(nb.parentNode!==side)side.insertBefore(nb,brand.nextSibling)}else if(nb.parentNode!==wrap)wrap.appendChild(nb)};
  place();if(mq.addEventListener)mq.addEventListener("change",place);else if(mq.addListener)mq.addListener(place);
  // Settings panel
  var back=null;
  /* Settings is a full page (Dec 30 2026), the same layout as the client CRM's: a heading, tabs, and the tab's content, in the
     main area beside the side menu. Tabs: Connector, Account, Onboarding. Any other page click leaves it. */
  var TAB="conn",main=document.querySelector("main");
  function shut(quiet){var s=document.getElementById("twSet");if(!s)return;s.remove();document.body.classList.remove("tw-settings");set.setAttribute("aria-pressed","false");if(!quiet&&typeof setView==="function"&&typeof view!=="undefined")setView(view)}
  function open(){
    back=document.activeElement;var em=home.email||"",omni=home.home==="all",inTw=/\bbiz-vault\b/.test(document.body.className);
    var tabs=[["conn","Connector"],["acct","Account"],["onb","Onboarding"]];
    var body=TAB==="acct"?'<section><h3>Account</h3><p><b>'+E(em)+'</b><br>'+E(home.label||who.textContent||"")+' \u00b7 '+E(bizName())+'</p></section>'
        +'<form id="twPw" style="display:grid;gap:12px"><label>New password<input id="twNp" type="password" autocomplete="new-password" minlength="8" required></label><div><button class="tw-b">Change password</button></div><p class="tw-msg" id="twMsg" role="status"></p></form>'
        +(omni&&window.__bizAccess&&inTw&&typeof setView==="function"?'<section><h3>Logins</h3><p>Who can sign in to what, across every business.</p><div class="tw-row"><button class="tw-b" type="button" data-tw="logins">Manage logins</button></div></section>':omni?'<section><h3>Logins</h3><p>Logins for every business are managed from the Twister section: Switch business, open Twister, then Settings.</p></section>':"")
        +'<section><button class="tw-b" type="button" data-tw="out">Sign out</button></section>'
      :TAB==="onb"&&bizName()!==NAMES.yuzu?'<section><h3>Onboarding</h3><p>'+E(bizName())+' has no onboarding flow yet. The onboarding link (account, questions, agreement with a signed copy, W-9, then the portal) runs in the client CRMs today.</p></section>'
      :TAB==="onb"?'<section><h3>Onboarding</h3><p>Yuzu brings people on through its recruiting flow: the apply link, then the training portal. That lives under Team, in Recruiting, where you get your link and see each recruit\u2019s progress.</p>'+(typeof setView==="function"&&typeof myTabs==="function"&&myTabs().indexOf("recruit")>-1?'<div class="tw-row"><button class="tw-b k" type="button" data-tw="recruit">Open Recruiting</button></div>':"")+'<p style="margin-top:12px">The newer onboarding link (account, questions, agreement with a signed copy, W-9, then the portal) runs in the client CRMs today. It isn\u2019t wired into Yuzu yet.</p></section>'
      :'<section id="twConn"><h3>Claude connector</h3><p>Loading</p></section>';
    var html='<div class="tw-panel tw-page"><h1>Settings</h1><div class="tw-tabs" role="group" aria-label="Settings">'+tabs.map(function(x){return '<button class="tw-b'+(TAB===x[0]?" k":"")+'" type="button" data-tw="tab-'+x[0]+'" aria-pressed="'+(TAB===x[0])+'">'+x[1]+'</button>'}).join("")+'</div><div class="bd">'+body+'</div></div>';
    var s=document.getElementById("twSet");
    if(!s){s=document.createElement("section");s.id="twSet";(main||document.body).appendChild(s)}
    s.hidden=false;s.innerHTML=html;document.body.classList.add("tw-settings");set.setAttribute("aria-pressed","true");window.scrollTo(0,0);
    if(TAB==="conn")conn();
  }
  /* Claude connector (Dec 30 2026): each Yuzu team member's own link to the Yuzu / Wisely / Twister connector (edge function crm-mcp).
     Read-only, and it follows that person's role. The link is shown once; making a new one turns the old one off. */
  var CK={st:null,link:""},MCPU=(window.YUZU_CONFIG||{}).supabaseUrl+"/functions/v1/crm-mcp?key=";
  function connDraw(){
    var s=document.getElementById("twConn");if(!s)return;var c=CK.st,dt=function(x){return new Date(x).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})},b=function(k,x){return '<p class="tw-bub '+k+'">'+x+'</p>'};
    s.innerHTML='<h3>Claude connector</h3><p>Connect Claude to the CRM and ask about the pipeline, leads, the schedule and the knowledge base. It can only read, and it only shows what your position is allowed to see.</p>'
      +(!c?'<p>Loading</p>':c.err?'<p class="tw-msg">Couldn\u2019t load the connector. Close Settings and open it again.</p>':!c.allowed?'<p>This connector is for the Yuzu team.</p>'
        :CK.link?'<div class="tw-box"><b>Your connector link</b><p>Copy it now. For safety it\u2019s only shown this once.</p><input id="twLink" readonly value="'+E(CK.link)+'" aria-label="Connector link"><div class="tw-row"><button class="tw-b k" type="button" data-tw="ccopy">Copy link</button><button class="tw-b" type="button" data-tw="cdone">Done</button></div></div><ol class="tw-ol"><li>In Claude, open Settings, then Connectors.</li><li>Choose Add custom connector.</li><li>Name it Twister, paste the link, and add it.</li><li>In a chat, ask something like \u201cHow does the pipeline look this week?\u201d</li></ol><p>Treat the link like a password: anyone who has it can read what you can.</p>'
        :c.on?'<p><b>Connector is on.</b> Link made '+E(dt(c.created_at))+'. '+(c.last_used_at?"Last used "+E(dt(c.last_used_at))+".":"Not used yet.")+'</p><div class="tw-row"><button class="tw-b" type="button" data-tw="cmake">Make a new link</button><button class="tw-b" type="button" data-tw="coff">Turn off</button></div>'
        :'<div class="tw-row"><button class="tw-b k" type="button" data-tw="cmake">Get my connector link</button></div>')
      +'<div class="tw-chat">'+b("me","How does the pipeline look this week?")+b("ai","12 new leads in the last 7 days, 5 appointments coming up, 2 jobs sold ...")+b("me","What appointments and installs are coming up?")+b("ai","Thursday 4:00 PM: design appointment in Sewell. Saturday: install in Pennsville ...")+b("me","What does our playbook say about price objections?")+b("ai","From the sales playbook: anchor on the per-foot price, then ...")+'</div>';
  }
  function conn(){var c=client();CK.link="";CK.st=null;connDraw();if(!c){CK.st={err:true};return connDraw()}c.rpc("mcp_my_key").then(function(r){CK.st=r.error?{err:true}:r.data;connDraw()},function(){CK.st={err:true};connDraw()})}
  function connDo(k){
    var c=client();if(!c)return;
    if(k==="ccopy"){var i=document.getElementById("twLink");i.select();(navigator.clipboard?navigator.clipboard.writeText(i.value):Promise.reject()).then(function(){i.blur()},function(){});return}
    if(k==="cdone"){return conn()}
    if(k==="cmake"){if(CK.st&&CK.st.on&&!confirm("Make a new link? Your current link stops working right away, so Claude will need the new one."))return;c.rpc("mcp_my_key_create").then(function(r){if(r.error||!r.data)return alert("That didn\u2019t work. Try again.");CK.link=MCPU+r.data;CK.st={allowed:true,on:true,created_at:new Date().toISOString()};connDraw()});return}
    if(k==="coff"){if(!confirm("Turn the connector off? Your link stops working right away."))return;c.rpc("mcp_my_key_off").then(function(){conn()})}
  }
  var client=function(){try{if(typeof db!=="undefined"&&db&&db.auth)return db}catch(e){}var C=window.YUZU_CONFIG;return window.supabase&&C?window.supabase.createClient(C.supabaseUrl,C.supabaseAnonKey):null};
  set.addEventListener("click",function(){if(document.getElementById("twSet"))shut();else open()});
  // Leaving Settings: any page change in the CRM closes it first, so the page you picked shows.
  if(typeof setView==="function"){var _svS=setView;setView=function(v){shut(true);return _svS.apply(this,arguments)}}
  document.addEventListener("click",function(e){
    var s=document.getElementById("twSet");if(!s)return;
    var b=e.target.closest&&e.target.closest("[data-tw]");if(!b)return;
    if(b.dataset.tw.indexOf("tab-")===0){TAB=b.dataset.tw.slice(4);open()}
    else if(b.dataset.tw==="recruit"){setView("recruit");window.scrollTo(0,0)}
    else if(b.dataset.tw==="close")shut();
    else if(/^c(copy|done|make|off)$/.test(b.dataset.tw))connDo(b.dataset.tw);
    else if(b.dataset.tw==="logins"){setView("logins");window.scrollTo(0,0)}
    else if(b.dataset.tw==="out"){var c=client();var done=function(){try{sessionStorage.clear()}catch(x){}location.replace("/login.html")};if(c)c.auth.signOut().then(done,done);else done()}
  });
  document.addEventListener("submit",function(e){
    if(e.target.id!=="twPw")return;e.preventDefault();var p=document.getElementById("twNp"),m=document.getElementById("twMsg"),c=client();
    if(p.value.length<8){m.textContent="Use 8 or more characters.";return}
    if(!c){m.textContent="Couldn\u2019t change it. Reload the page and try again.";return}
    c.auth.updateUser({password:p.value}).then(function(r){if(r.error)m.textContent="Couldn\u2019t change it: "+r.error.message;else{p.value="";m.textContent="Password changed."}},function(){m.textContent="Check your connection and try again."});
  });

})();
