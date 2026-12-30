/* ---------- biz-access.js: who gets into which business (Dec 30 2026) ----------
   Team page, Omni Admins only: a "Business logins" panel. Add a person to Motion Mobile Detailing with an email and a password you
   choose; they sign in and land in that business only (biz_members table + edge function "biz-team"; the database refuses them everything else).
   Position names: owner shows as "Omni Admin", admin as "Yuzu Admin", Motion's admin as "MMD Admin". */
(function(){
  if(window.__bizAccess||typeof ROLES==="undefined")return;window.__bizAccess=1;
  var a=ROLES.find(function(r){return r[0]==="admin"});if(a)a[1]="Yuzu Admin";
  var rows=null,busy=false,E=esc,host=document.getElementById("v-team");if(!host)return;
  var omni=function(){return myRole==="owner"&&team.some(function(t){return t.email===me&&t.role==="owner"})};
  async function call(body){
    var s=await db.auth.getSession(),k=s.data.session&&s.data.session.access_token,c=window.YUZU_CONFIG;
    var r=await fetch(c.supabaseUrl+"/functions/v1/biz-team",{method:"POST",headers:{"content-type":"application/json",apikey:c.supabaseAnonKey,authorization:"Bearer "+k},body:JSON.stringify(body)});
    var o=await r.json().catch(function(){return {}});if(!r.ok)throw new Error(o.error||"That didn't work. Try again.");return o;
  }
  async function load(){var r=await db.from("biz_members").select("email,name,business,role").order("added_at");rows=r.data||[];draw()}
  function draw(){
    var p=document.getElementById("bizLogins");if(!p||!rows)return;
    p.querySelector(".dl").innerHTML=rows.length?rows.map(function(m){return '<div class="dlrow" style="cursor:default"><span class="dln">'+E(m.name||m.email.split("@")[0])+'</span><span class="hint">'+E(m.email)+'</span><span class="dlp"><span class="tag ok">'+(m.role==="admin"?"MMD Admin":"MMD Team")+'</span> <button class="btn sm ghost" type="button" data-bz-rm="'+E(m.email)+'" style="color:var(--bad)">Remove</button></span></div>'}).join(""):'<div class="dlrow" style="cursor:default"><span class="hint">Nobody yet. Add Tilden below to give him his login.</span></div>';
  }
  function mount(){
    host.querySelectorAll(".tag.ok").forEach(function(t){if(t.textContent==="Owner")t.textContent="Omni Admin"});
    if(!omni()||document.getElementById("bizLogins"))return;
    var after=host.querySelector("#addTeam"),panel=after&&after.closest(".panel");if(!panel)return;
    panel.insertAdjacentHTML("afterend",'<div class="panel" id="bizLogins"><div class="hd"><h2>Motion Mobile Detailing logins</h2><p>People here open Motion Mobile Detailing and can\'t see any other business. Set a password and give it to them. To reset a password, add them again with a new one.</p></div><div class="dl"></div><div class="rates"><label for="bz-name">Name<input class="select" id="bz-name" style="width:150px"></label><label for="bz-email">Email<input class="select" id="bz-email" type="email" style="width:220px"></label><label for="bz-pass">Password<input class="select" id="bz-pass" type="text" autocomplete="new-password" placeholder="8+ characters" style="width:150px"></label><label for="bz-role">Position<select class="select" id="bz-role"><option value="admin">MMD Admin</option><option value="member">MMD Team</option></select></label><button class="btn sm primary" id="bz-add" type="button">Add login</button></div></div>');
    if(rows)draw();else load();
  }
  new MutationObserver(mount).observe(host,{childList:true,subtree:true});mount();
  document.addEventListener("click",async function(e){
    var t=e.target.closest&&e.target.closest("#bz-add,[data-bz-rm]");if(!t||busy)return;e.preventDefault();e.stopPropagation();
    var v=function(i){return document.getElementById(i).value.trim()};
    try{
      if(t.id==="bz-add"){
        var em=v("bz-email").toLowerCase();if(!/^\S+@\S+\.\S+$/.test(em))return toast("Add their email");if(v("bz-pass").length<8)return toast("Use a password with 8 or more characters");
        busy=true;t.disabled=true;await call({action:"add",business:"motion",email:em,password:v("bz-pass"),name:v("bz-name"),role:v("bz-role")});
        ["bz-name","bz-email","bz-pass"].forEach(function(i){var n=document.getElementById(i);if(n)n.value=""});toast("Login ready");
      }else{
        if(!confirm("Remove "+t.dataset.bzRm+"? They won't be able to sign in."))return;
        busy=true;await call({action:"remove",email:t.dataset.bzRm});toast("Removed");
      }
      await load();
    }catch(x){toast(x.message)}finally{busy=false;t.disabled=false}
  },true);
})();
