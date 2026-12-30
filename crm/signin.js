/* ---------- signin.js: the one sign-in page for every business (Dec 30 2026) ----------
   Used by login.html. Looks like gettwisterai.com. After sign-in, my_home() in the database says where the person belongs:
     one business  -> straight into it, with nothing to choose
     Omni Admin    -> the business selector on this same page
     nobody's      -> "no access"
   config.js sends anyone without a session here, and ?next= brings them back to the link they opened. */
(function(){
  var C=window.YUZU_CONFIG,db=window.supabase.createClient(C.supabaseUrl,C.supabaseAnonKey),box=document.getElementById("box"),H=document.getElementById("h"),SUB=document.getElementById("sub");
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var next=new URLSearchParams(location.search).get("next")||"";if(!/^\/(?![\/\\])/.test(next)||/^\/login/.test(next))next="";
  var B0=[["yuzu","Yuzu Lighting","Permanent lighting"],["wisely","Wisely Water","Home water filtration"],["forge","Twister","Talk, training data and SOPs"],["solarwizard","SolarWizard","Door-to-door solar"]];
  function put(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}
  function open(b){if(b.indexOf("crm:")===0){location.href="/crm.html?b="+encodeURIComponent(b.slice(4));return}put("forge_biz",b);location.href="/"}
  async function selector(email){
    var cl=[];try{var q=await db.from("businesses").select("id,name").order("created_at");cl=(q.data||[]).map(function(x){return ["crm:"+x.id,x.name,"Client CRM"]})}catch(e){}
    var BIZ=B0.slice(0,1).concat(cl,B0.slice(1));
    H.textContent="Pick a business.";SUB.textContent="Signed in as "+email+", Omni Admin.";document.title="Twister";
    box.innerHTML='<div class="biz">'+BIZ.map(function(b){return '<button type="button" data-b="'+E(b[0])+'"><span><b>'+E(b[1])+'</b><small>'+b[2]+'</small></span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'}).join("")+'</div><p class="note"><button type="button" class="lnk" id="out">Sign out</button></p>';
  }
  async function route(s){
    var email=String(s.user.email||"").toLowerCase(),r=await db.rpc("my_home");
    if(r.error){form("Couldn't check your access. Check your connection and try again.");return}
    var home=r.data&&r.data.home;put("tw_home",JSON.stringify({email:email,home:home}));
    if(home==="yuzu"){location.replace(next&&next.indexOf("/crm")!==0?next:"/");return}
    if(home==="all"){if(next.length>1&&next!=="/index.html"){if(next.indexOf("/crm")!==0&&!sessionStorage.getItem("forge_biz"))put("forge_biz","yuzu");location.replace(next)}else selector(email);return}
    if(home&&home!=="none"){location.replace("/crm.html");return}
    H.textContent="No access yet.";SUB.textContent=email+" isn't on a team. Ask your admin to add you, then sign in again.";
    box.innerHTML='<button class="go" type="button" id="out">Use a different email</button>';
  }
  function form(msg){
    H.textContent="Sign in.";SUB.textContent="Your business opens as soon as you're in.";
    box.innerHTML='<form id="f" novalidate><label class="f">Email<input name="email" type="email" autocomplete="username" inputmode="email" required></label><label class="f">Password<input name="password" type="password" autocomplete="current-password" required></label><button class="go" id="go">Sign in</button><p class="err" id="err" role="alert"'+(msg?'':' hidden')+'>'+E(msg||"")+'</p><p class="note">Forgot your password? Ask your admin to reset it.</p></form>';
    document.getElementById("f").addEventListener("submit",async function(e){
      e.preventDefault();var f=e.target,err=document.getElementById("err"),go=document.getElementById("go"),em=f.elements.email,pw=f.elements.password;err.hidden=true;
      var bad=function(m,el){err.textContent=m;err.hidden=false;el.focus()};
      if(!/^\S+@\S+\.\S+$/.test(em.value.trim()))return bad("Check your email address.",em);
      if(!pw.value)return bad("Add your password.",pw);
      go.disabled=true;go.textContent="Signing in";
      var r;try{r=await db.auth.signInWithPassword({email:em.value.trim(),password:pw.value})}catch(x){r={error:{status:0}}}
      if(r.error){go.disabled=false;go.textContent="Sign in";return bad(r.error.status===400?"That email and password don't match. Try again, or ask your admin to reset it.":"Couldn't reach the server. Try again in a minute.",pw)}
      await route(r.data.session);
    });
  }
  document.addEventListener("click",async function(e){
    var b=e.target.closest("[data-b]");if(b){open(b.dataset.b);return}
    if(e.target.closest("#out")){try{sessionStorage.removeItem("tw_home");sessionStorage.removeItem("forge_biz")}catch(x){}await db.auth.signOut();form()}
  });
  db.auth.getSession().then(function(r){var s=r.data&&r.data.session;if(s)route(s);else form()});
  if(matchMedia("(prefers-reduced-motion:reduce)").matches)document.documentElement.classList.add("calm");
})();
