/* ---------- biz-access.js: Twister > Logins (Dec 30 2026, v2) ----------
   The overarching login list lives in the Twister section now, not in Yuzu: a "Logins" tab next to Twister Cache and SOP Vault.
   It shows the Omni Admins and, for every client business (table "businesses"), who can sign in to it, with a row to add a login
   (email + a password you choose) or remove one. Those people open that one business only; the database refuses them everything else.
   Saved through the edge function "biz-team" (biz_members table). Omni Admins only, like the rest of the Twister section.
   Yuzu's own people stay in Yuzu > Team. There, "Owner" reads "Omni Admin".
   Needs forge-vault-p.js v=4 (it lets the Twister section open the "logins" page). To remove: take it out of the list in crm-41.js. */
(function(){
  if(window.__bizAccess||typeof setView!=="function"||typeof TAB_NAMES==="undefined")return;window.__bizAccess=2;
  var yt=document.getElementById("v-team");
  if(yt)new MutationObserver(function(){yt.querySelectorAll(".tag.ok").forEach(function(t){if(t.textContent==="Owner")t.textContent="Omni Admin"})}).observe(yt,{childList:true,subtree:true});
  if(!window.__forgeVault)return;
  TAB_NAMES.logins="Logins";
  var $=function(s){return document.querySelector(s)},E=esc,S={biz:null,rows:null,err:"",pw:null},busy=false;
  var main=document.querySelector("main");if(!main)return;
  main.insertAdjacentHTML("beforeend",'<section id="v-logins" class="wz" hidden></section>');
  document.head.insertAdjacentHTML("beforeend",'<style>#v-logins .panel{overflow:hidden}#v-logins .dlrow{cursor:default}#v-logins .dlrow:hover{background:none}#v-logins .rates input,#v-logins .rates select{min-height:40px}#v-logins .lg-pw{flex-basis:100%;display:flex;gap:10px;align-items:end;flex-wrap:wrap;padding-top:10px}#v-logins .lg-pw label{display:grid;gap:4px;font-size:13px;color:var(--mute)}#v-logins .lg-pw input{width:260px;min-height:40px;max-width:100%}</style>');
  async function call(body){
    var s=await db.auth.getSession(),k=s.data.session&&s.data.session.access_token,c=window.YUZU_CONFIG;
    var r=await fetch(c.supabaseUrl+"/functions/v1/biz-team",{method:"POST",headers:{"content-type":"application/json",apikey:c.supabaseAnonKey,authorization:"Bearer "+k},body:JSON.stringify(body)});
    var o=await r.json().catch(function(){return {}});if(!r.ok)throw new Error(o.error||"That didn't work. Try again.");return o;
  }
  async function load(){
    var a=await Promise.all([db.from("businesses").select("id,name,short").order("created_at"),db.from("biz_members").select("email,name,business,role").order("added_at")]);
    if(a[0].error||a[1].error){S.err="Couldn't load the logins. Check your connection.";draw();return}
    S.err="";S.biz=a[0].data;S.rows=a[1].data;draw();
  }
  function draw(){
    var s=$("#v-logins");if(!s||view!=="logins")return;
    var f=document.activeElement,keep={};s.querySelectorAll("input").forEach(function(i){if(i.value)keep[i.id]=i.value});var fid=f&&s.contains(f)?f.id:"";
    var owners=(typeof team!=="undefined"?team:[]).filter(function(t){return t.role==="owner"});
    var h='<div class="wz-hd"><div><h2>Logins</h2><p>Who can sign in to what. Omni Admins open every business. Everyone else opens one business and can\'t see any other. Yuzu\'s own team is managed in Yuzu, under Team.</p></div></div>';
    h+='<div class="panel"><div class="hd"><h2>Omni Admins</h2></div><div class="dl">'+owners.map(function(t){return '<div class="dlrow"><span class="dln">'+E(t.name||t.email.split("@")[0])+'</span><span class="hint">'+E(t.email)+'</span><span class="dlp"><span class="tag ok">Omni Admin</span></span></div>'}).join("")+'</div></div>';
    if(S.err)h+='<div class="panel"><div class="hd"><p>'+E(S.err)+'</p><button class="btn sm" type="button" data-lg-retry>Try again</button></div></div>';
    else if(!S.biz)h+='<div class="panel"><div class="hd"><p>Loading</p></div></div>';
    else h+=S.biz.map(function(b){
      var m=S.rows.filter(function(r){return r.business===b.id}),p="lg-"+b.id+"-";
      return '<div class="panel"><div class="hd"><h2>'+E(b.name)+'</h2><p>Press Set password next to a person to give them a password or change it. Use the boxes at the bottom to add someone new.</p></div><div class="dl">'
        +(m.map(function(r){return '<div class="dlrow"><span class="dln">'+E(r.name||r.email.split("@")[0])+'</span><span class="hint">'+E(r.email)+'</span><span class="dlp"><span class="tag ok">'+E(b.short)+(r.role==="admin"?" Admin":" Team")+'</span> <button class="btn sm primary" type="button" data-lg-pw="'+E(r.email)+'">Set password</button> <button class="btn sm ghost" type="button" data-lg-rm="'+E(r.email)+'" style="color:var(--bad)">Remove</button></span>'+(S.pw===r.email?'<form class="lg-pw" data-lg-form="'+E(r.email)+'"><label for="lg-pw-in">New password for '+E(r.email)+'<input class="select" id="lg-pw-in" type="text" autocomplete="new-password" placeholder="8 or more characters"></label><button class="btn sm primary">Save password</button><button class="btn sm ghost" type="button" data-lg-pwx>Cancel</button></form>':'')+'</div>'}).join("")||'<div class="dlrow"><span class="hint">Nobody yet.</span></div>')
        +'</div><div class="rates"><label for="'+p+'name">Name<input class="select" id="'+p+'name" style="width:150px"></label><label for="'+p+'email">Email<input class="select" id="'+p+'email" type="email" style="width:240px"></label><label for="'+p+'pass">Password<input class="select" id="'+p+'pass" type="text" autocomplete="new-password" placeholder="8+ characters" style="width:160px"></label><label for="'+p+'role">Position<select class="select" id="'+p+'role"><option value="admin">'+E(b.short)+' Admin</option><option value="member">'+E(b.short)+' Team</option></select></label><button class="btn sm primary" type="button" data-lg-add="'+E(b.id)+'">Add login</button></div></div>'}).join("");
    s.innerHTML=h;
    Object.keys(keep).forEach(function(id){var n=document.getElementById(id);if(n)n.value=keep[id]});if(fid){var n=document.getElementById(fid);if(n)n.focus()}
  }
  if(typeof renderAll==="function"){var _ra=renderAll;renderAll=function(){if(view==="logins")return;return _ra.apply(this,arguments)}}
  var _sv=setView;
  setView=function(v){
    _sv(v);
    var s=$("#v-logins");if(s)s.hidden=view!=="logins";
    if(view==="logins"){document.querySelectorAll("main > section").forEach(function(x){if(x.id!=="v-logins")x.hidden=true});draw();load()}
  };
  document.addEventListener("click",async function(e){
    var t=e.target.closest&&e.target.closest("#v-logins [data-lg-add],#v-logins [data-lg-rm],#v-logins [data-lg-retry],#v-logins [data-lg-pw],#v-logins [data-lg-pwx]");if(!t||busy)return;e.preventDefault();e.stopPropagation();
    if(t.dataset.lgPw){S.pw=S.pw===t.dataset.lgPw?null:t.dataset.lgPw;draw();var n=document.getElementById("lg-pw-in");if(n)n.focus();return}
    if(t.hasAttribute("data-lg-pwx")){S.pw=null;draw();return}
    if(t.hasAttribute("data-lg-retry")){load();return}
    try{
      if(t.dataset.lgAdd){
        var p="lg-"+t.dataset.lgAdd+"-",v=function(k){return document.getElementById(p+k).value.trim()},em=v("email").toLowerCase();
        if(!/^\S+@\S+\.\S+$/.test(em)){toast("Add their email");document.getElementById(p+"email").focus();return}
        if(v("pass").length<8){toast("Use a password with 8 or more characters");document.getElementById(p+"pass").focus();return}
        busy=true;t.disabled=true;await call({action:"add",business:t.dataset.lgAdd,email:em,password:v("pass"),name:v("name"),role:v("role")});
        ["name","email","pass"].forEach(function(k){document.getElementById(p+k).value=""});toast("Login ready for "+em);
      }else{
        if(!confirm("Remove "+t.dataset.lgRm+"? They won't be able to sign in."))return;
        busy=true;await call({action:"remove",email:t.dataset.lgRm});toast("Removed");
      }
      await load();
    }catch(x){toast(x.message)}finally{busy=false;t.disabled=false}
  },true);
  document.addEventListener("submit",async function(e){
    var f=e.target.closest&&e.target.closest("#v-logins [data-lg-form]");if(!f)return;e.preventDefault();if(busy)return;
    var em=f.dataset.lgForm,inp=f.querySelector("input"),pw=inp.value.trim(),r=(S.rows||[]).find(function(x){return x.email===em});
    if(pw.length<8){toast("Use a password with 8 or more characters");inp.focus();return}
    if(!r)return;
    busy=true;try{await call({action:"add",business:r.business,email:em,password:pw,name:r.name||"",role:r.role});S.pw=null;toast("Password saved for "+em);await load()}catch(x){toast(x.message)}finally{busy=false}
  },true);
})();
