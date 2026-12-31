/* ---------- partner.js: onboarding link + trade partner portal for client businesses (Dec 30 2026) ----------
   Page: partner.html. One page, three states:
     1. Opened from a business's onboarding link (?c=<code>) with no account: make an account (email + password), which adds
        the person to that business as a trade partner (edge function "biz-onboard").
     2. Signed in, onboarding not finished: the business's own steps, one at a time. Step types: "questions", "w9", and "document" (an agreement the business uploaded: read it, press Sign here, type your name).
        The steps come from that business's row in biz_onboard, so each business sets its own in the CRM (Settings > Onboarding).
     3. Finished: the portal. Weekly availability (saves as they change it) and their own info.
   A trade partner never sees CRM data: the database only lets them read their own rows. The W-9 tax ID is encrypted by the
   database function biz_w9_save; this page never stores it anywhere else. */
(function(){
  var C=window.YUZU_CONFIG,db=window.supabase.createClient(C.supabaseUrl,C.supabaseAnonKey);
  var $=function(s,r){return (r||document).querySelector(s)};
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var code=(new URLSearchParams(location.search).get("c")||"").toLowerCase();
  var S={info:null,me:null,email:"",tab:"avail",week:null,av:null,last:null,busy:false,w9:null,edit:null};
  var DAYS=[["mon","Monday"],["tue","Tuesday"],["wed","Wednesday"],["thu","Thursday"],["fri","Friday"],["sat","Saturday"],["sun","Sunday"]];
  var LOGO='<svg viewBox="250 334 700 766" aria-hidden="true"><path d="M310 862 272 1096 516 1010Z"/><circle cx="600.5" cy="677.5" r="343.5"/><path fill="none" stroke="#fff" stroke-width="49" stroke-linecap="round" d="M421 678A179.5 179.5 0 0 0 780 678A134.5 134.5 0 0 0 511 678A89.5 89.5 0 0 0 690 678A44.75 44.75 0 0 0 600.5 678"/></svg>';
  function toast(m){var t=$("#toast");t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true},2600)}
  function shell(name,sub,body,out){$("#app").innerHTML='<header class="ptop"><div class="mark">'+LOGO+'<span>'+E(name||"Twister")+'</span></div>'+(sub?'<span class="psub">'+E(sub)+'</span>':'')+(out?'<button class="btn line" type="button" data-out>Sign out</button>':'')+'</header><main class="pmain">'+body+'</main>'}
  var ymd=function(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  var monday=function(d){d=new Date(d.getFullYear(),d.getMonth(),d.getDate());d.setDate(d.getDate()-((d.getDay()+6)%7));return d};
  var addDays=function(s,n){var d=new Date(s+"T12:00");d.setDate(d.getDate()+n);return d};
  var nice=function(d,o){return d.toLocaleDateString("en-US",o||{month:"short",day:"numeric"})};

  /* ---- 1. Make an account ---- */
  function join(){
    var i=S.info;
    if(!i||!i.ok)return shell("Twister","",'<div class="empty"><h2>This link isn\u2019t valid</h2><p>Ask for a new onboarding link, or sign in if you already have an account.</p><a class="btn" href="/login.html?next=%2Fpartner.html">Sign in</a></div>');
    shell(i.business,i.label+" onboarding",'<section class="pcard"><h1>Join '+E(i.business)+'</h1><p class="hintp">Make your account first. Then '+(i.steps.length?'you\u2019ll go through '+i.steps.length+(i.steps.length===1?" step":" steps")+': '+E(i.steps.join(", "))+'.':'you\u2019re in.')+' After that you land in your portal, where you set your weekly availability.</p>'
      +'<form id="jf" class="g"><label class="f">Full name<input name="name" autocomplete="name" maxlength="80" required></label><label class="f">Mobile number<input name="phone" type="tel" autocomplete="tel" maxlength="30" required></label>'
      +'<label class="f w">Email<input name="email" type="email" autocomplete="email" maxlength="200" required></label><label class="f w">Password<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="72" required><small>8 or more characters. You\u2019ll use this email and password to sign in from now on.</small></label>'
      +'<input name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true"><p class="err w" id="err" role="alert" hidden></p><div class="w"><button class="btn">Make my account</button></div></form>'
      +'<p class="hintp">Already have an account? <a href="/login.html?next=%2Fpartner.html">Sign in</a></p></section>');
  }
  async function doJoin(f){
    var v=function(n){return f.elements[n].value},err=$("#err"),btn=$("button",f);err.hidden=true;btn.disabled=true;
    try{
      var r=await fetch(C.supabaseUrl+"/functions/v1/biz-onboard",{method:"POST",headers:{"content-type":"application/json",apikey:C.supabaseAnonKey},body:JSON.stringify({code:code,name:v("name").trim(),phone:v("phone").trim(),email:v("email").trim(),password:v("password"),website:v("website")})}),j=await r.json().catch(function(){return {}});
      if(!r.ok||j.error){err.textContent=j.error||"That didn\u2019t work. Try again.";err.hidden=false;return}
      var s=await db.auth.signInWithPassword({email:v("email").trim(),password:v("password")});
      if(s.error){location.replace("/login.html?next=%2Fpartner.html");return}
      history.replaceState(null,"","/partner.html");await start();
    }catch(e){err.textContent="Check your connection and try again.";err.hidden=false}finally{btn.disabled=false}
  }

  /* ---- 2. Steps ---- */
  var done=function(st){var r=S.me.row||{};return st.type==="questions"?!!(r.answers||{})[st.id]:st.type==="w9"?!!r.w9_at:st.type==="document"?(S.me.signed||[]).indexOf(st.doc)>-1||!docFor(st):true};
  var docFor=function(st){return (S.me.docs||[]).find(function(d){return d.key===st.doc&&d.sig})};
  var PDFJS="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/";
  function pdfjs(){return window.pdfjsLib?Promise.resolve(window.pdfjsLib):new Promise(function(ok,no){var s=document.createElement("script");s.src=PDFJS+"pdf.min.js";s.onload=function(){window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.js";ok(window.pdfjsLib)};s.onerror=no;document.head.appendChild(s)})}
  async function showDoc(d){
    var s=await db.storage.from("biz-docs").createSignedUrl(d.path,900),h=$("#pdfh");if(!h)return;
    if(s.error){h.innerHTML='<p class="warn">Couldn\u2019t load the document. Reload the page.</p>';return}
    $("#dopen").href=s.data.signedUrl;
    try{var lib=await pdfjs(),doc=await lib.getDocument(s.data.signedUrl).promise;h.innerHTML="";
      for(var i=1;i<=doc.numPages;i++){var pg=await doc.getPage(i),vp=pg.getViewport({scale:1.5}),w=document.createElement("div"),c=document.createElement("canvas");w.className="pdfp";c.width=vp.width;c.height=vp.height;w.appendChild(c);h.appendChild(w);await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;
        if(i===d.sig.page){var b=document.createElement("button");b.type="button";b.className="sigm";b.dataset.signhere="1";b.textContent="Sign here";b.style.left=d.sig.x*100+"%";b.style.top=d.sig.y*100+"%";w.appendChild(b)}}
    }catch(e){h.innerHTML='<p class="hintp">The document couldn\u2019t be shown on this page. Open it with the link above, read it, then sign below.</p>'}
  }
  function docform(st,last){var d=docFor(st);
    return '<p class="hintp">Read <b>'+E(d.name)+'</b>, then press Sign here on the document, or sign at the bottom. <a id="dopen" href="#" target="_blank" rel="noopener">Open it in a new tab</a></p><div class="pdfh" id="pdfh"><div class="boot">Loading the document</div></div>'
      +'<form id="sf" class="g" data-doc="'+E(d.id)+'" data-key="'+E(d.key)+'"><label class="chk w"><input type="checkbox" name="agree" required><span>I have read this document and I agree to it.</span></label><label class="f w">Type your full name to sign<input name="sig" maxlength="120" required></label><p class="err w" id="err" role="alert" hidden></p><div class="w"><button class="btn">'+(last?"Sign and finish":"Sign and continue")+'</button></div><p class="hintp w">Signing saves a signed copy of this document for you and for '+E(S.me.name)+'.</p></form>'}
  /* Signing saves a signed copy first: the original PDF with the typed name stamped at the signature spot, plus who signed and when.
     Only after that copy is in storage does the database record the signature (function biz_doc_sign), and only then does the step count. */
  var PDFLIB="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js";
  function pdflib(){return window.PDFLib?Promise.resolve(window.PDFLib):new Promise(function(ok,no){var s=document.createElement("script");s.src=PDFLIB;s.onload=function(){ok(window.PDFLib)};s.onerror=no;document.head.appendChild(s)})}
  async function saveSig(f){
    var e=$("#err"),btn=$("button",f),lab=btn.textContent,name=f.elements.sig.value.trim(),d=(S.me.docs||[]).find(function(x){return x.id===f.dataset.doc}),path=S.me.business+"/signed/"+S.email+"/"+d.id+".pdf";
    var fail=function(m){e.textContent=m;e.hidden=false;btn.disabled=false;btn.textContent=lab},ok=function(s){return String(s).replace(/[^\x20-\x7E\xA0-\xFF]/g,"?")};
    e.hidden=true;btn.disabled=true;btn.textContent="Saving your signed copy";
    try{
      var L=await pdflib(),u=await db.storage.from("biz-docs").createSignedUrl(d.path,300);if(u.error)throw u.error;
      var pdf=await L.PDFDocument.load(await (await fetch(u.data.signedUrl)).arrayBuffer()),pg=pdf.getPage(Math.min(pdf.getPageCount(),d.sig.page)-1),sz=pg.getSize();
      var it=await pdf.embedFont(L.StandardFonts.TimesRomanItalic),rg=await pdf.embedFont(L.StandardFonts.Helvetica);
      var x=Math.max(20,Math.min(sz.width-240,d.sig.x*sz.width-100)),y=Math.max(34,sz.height-d.sig.y*sz.height-6);
      pg.drawText(ok(name),{x:x,y:y,size:20,font:it,color:L.rgb(0,0,.45)});pg.drawLine({start:{x:x,y:y-4},end:{x:x+220,y:y-4},thickness:.8,color:L.rgb(0,0,0)});
      pg.drawText(ok("Signed electronically by "+name+" ("+S.email+")"),{x:x,y:y-13,size:6.5,font:rg});pg.drawText(ok(new Date().toLocaleString("en-US",{dateStyle:"long",timeStyle:"short"})+" - "+d.name+", version "+d.version),{x:x,y:y-21,size:6.5,font:rg});
      var up=await db.storage.from("biz-docs").upload(path,new Blob([await pdf.save()],{type:"application/pdf"}),{contentType:"application/pdf"});
      if(up.error&&!/exist|duplicate/i.test(up.error.message||""))throw up.error;
    }catch(x){return fail("Your signed copy couldn\u2019t be saved, so the signature wasn\u2019t recorded. Check your connection and try again.")}
    var r=await db.rpc("biz_doc_sign",{p_doc:d.id,p_name:name,p_path:path});
    if(r.error)return fail(r.error.message||"That didn\u2019t save. Try again.");
    S.me.signed=(S.me.signed||[]).concat([d.key]);S.me.copies=(S.me.copies||[]).concat([{key:d.key,name:d.name,version:d.version,path:path,signed_at:new Date().toISOString()}]);draw();window.scrollTo(0,0)}
  var todo=function(){return (S.me.steps||[]).filter(function(s){return !done(s)})};
  function field(st,f,val){
    var id="q_"+f.id,req=" required",lab=E(f.label);
    if(f.type==="yesno")return '<fieldset class="w"><legend>'+lab+'</legend><div class="sv">'+["Yes","No"].map(function(o){return '<input type="radio" name="'+id+'" id="'+id+o+'" value="'+o+'"'+(val===o?" checked":"")+req+'><label for="'+id+o+'">'+o+'</label>'}).join("")+'</div></fieldset>';
    if(f.type==="long")return '<label class="f w">'+lab+'<textarea name="'+id+'" rows="3" maxlength="2000"'+req+'>'+E(val||"")+'</textarea></label>';
    return '<label class="f w">'+lab+'<input name="'+id+'" maxlength="300" value="'+E(val||"")+'"'+req+'></label>';
  }
  function w9form(){
    return '<p class="hintp">This is the information from IRS Form W-9. '+E(S.me.name)+' needs it to report what it pays you. Your tax ID is encrypted when it\u2019s saved, and only '+E(S.me.name)+'\u2019s admin can see it.</p><form id="wf" class="g">'
      +'<label class="f w">Name as shown on your income tax return<input name="name" maxlength="120" required></label><label class="f w">Business name, if different (optional)<input name="business" maxlength="120"></label>'
      +'<label class="f w">Federal tax classification<select name="cls" required><option value="">Pick one</option><option>Individual / sole proprietor</option><option>Single-member LLC</option><option>LLC taxed as C corporation</option><option>LLC taxed as S corporation</option><option>LLC taxed as partnership</option><option>C corporation</option><option>S corporation</option><option>Partnership</option><option>Trust / estate</option></select></label>'
      +'<label class="f w">Address<input name="address" autocomplete="street-address" maxlength="200" required></label><label class="f">City<input name="city" maxlength="80" required></label><label class="f">State and ZIP<input name="zip" maxlength="40" required></label>'
      +'<fieldset class="w"><legend>Tax ID type</legend><div class="sv"><input type="radio" name="kind" id="kS" value="SSN" checked><label for="kS">Social Security number</label><input type="radio" name="kind" id="kE" value="EIN"><label for="kE">Employer ID number</label></div></fieldset>'
      +'<label class="f w">Tax ID (9 digits)<input name="tin" inputmode="numeric" autocomplete="off" maxlength="11" required></label>'
      +'<label class="chk w"><input type="checkbox" name="cert" required><span>Under penalties of perjury, I certify that the number shown is my correct taxpayer identification number, I am not subject to backup withholding, and I am a U.S. citizen or other U.S. person.</span></label>'
      +'<label class="f w">Type your full name to sign<input name="sig" maxlength="120" required></label><p class="err w" id="err" role="alert" hidden></p><div class="w"><button class="btn">Sign and save</button></div></form>';
  }
  function steps(){
    var all=S.me.steps||[],left=todo(),st=left[0],n=all.indexOf(st)+1,old=((S.me.row||{}).answers||{})[st.id]||{};
    shell(S.me.name,S.me.label+" onboarding",'<section class="pcard"><p class="pstep">Step '+n+' of '+all.length+'</p><h1>'+E(st.title||"Step "+n)+'</h1>'
      +(st.type==="document"?docform(st,left.length<2):st.type==="w9"?w9form():'<form id="qf" class="g" data-step="'+E(st.id)+'">'+(st.fields||[]).map(function(f){return field(st,f,old[f.id])}).join("")+'<p class="err w" id="err" role="alert" hidden></p><div class="w"><button class="btn">'+(left.length>1?"Save and continue":"Save and finish")+'</button></div></form>')+'</section>',true);
    if(st.type==="document")showDoc(docFor(st));
  }
  async function saveQ(f){
    var st=(S.me.steps||[]).find(function(s){return s.id===f.dataset.step}),a={},btn=$("button",f);
    (st.fields||[]).forEach(function(q){var el=f.elements["q_"+q.id];a[q.id]=el?String(el.value||"").trim():""});
    var ans=Object.assign({},(S.me.row||{}).answers||{});ans[st.id]=a;btn.disabled=true;
    var up={answers:ans,updated_at:new Date().toISOString()};if(a.phone)up.phone=a.phone;
    var r=await db.from("biz_partners").update(up).eq("email",S.email).select();btn.disabled=false;
    if(r.error||!r.data.length){var e=$("#err");e.textContent="That didn\u2019t save. Check your connection and try again.";e.hidden=false;return}
    S.me.row=r.data[0];draw();window.scrollTo(0,0);
  }
  async function saveW9(f){
    var v=function(n){return String(f.elements[n].value||"").trim()},e=$("#err"),btn=$("button",f),tin=v("tin").replace(/\D/g,"");e.hidden=true;
    if(tin.length!==9){e.textContent="The tax ID needs 9 digits.";e.hidden=false;return}
    btn.disabled=true;
    var r=await db.rpc("biz_w9_save",{p_form:{name:v("name"),business:v("business"),classification:v("cls"),address:v("address"),city:v("city"),zip:v("zip"),tin_type:v("kind")},p_tin:tin,p_name:v("sig")});btn.disabled=false;
    if(r.error){e.textContent=r.error.message||"That didn\u2019t save. Try again.";e.hidden=false;return}
    f.reset();await load();draw();window.scrollTo(0,0);
  }

  /* ---- 3. Portal ---- */
  var blank=function(){var d={};DAYS.forEach(function(x,i){d[x[0]]={on:i<5,from:"08:00",to:"17:00"}});return d};
  async function loadWeek(){
    S.av=null;draw();
    var r=await db.from("biz_avail").select("week,days,note,updated_at").eq("email",S.email).lte("week",S.week).order("week",{ascending:false}).limit(2);
    if(r.error){toast("Couldn\u2019t load your availability");S.av={days:blank(),note:"",saved:false};draw();return}
    var cur=r.data.find(function(x){return x.week===S.week}),prev=r.data.find(function(x){return x.week!==S.week});
    S.av=cur?{days:Object.assign(blank(),cur.days),note:cur.note||"",saved:true,at:cur.updated_at}:{days:prev?Object.assign(blank(),prev.days):blank(),note:"",saved:false,from:prev?prev.week:null};draw();
  }
  async function saveWeek(quiet){
    var r=await db.from("biz_avail").upsert({email:S.email,business:S.me.business,week:S.week,days:S.av.days,note:S.av.note||null,updated_at:new Date().toISOString()}).select("updated_at");
    if(r.error||!r.data.length){toast("That didn\u2019t save. Check your connection.");return}
    S.av.saved=true;S.av.at=r.data[0].updated_at;if(!quiet)toast("Saved");var st=$("#avst");if(st)st.textContent=status();
  }
  var status=function(){return S.av.saved?"Saved. Change anything and it updates right away.":"Not sent yet for this week"+(S.av.from?". Filled in from your last week.":".")};
  function avail(){
    var a=S.av,w=S.week,now=ymd(monday(new Date()));
    if(!a)return '<div class="boot">Loading</div>';
    return '<div class="wk"><button class="btn line" type="button" data-wk="-1" aria-label="Earlier week"'+(w<=now?" disabled":"")+'>\u2190</button><h2>'+(w===now?"This week":"Week of "+nice(addDays(w,0)))+'<small>'+nice(addDays(w,0))+' to '+nice(addDays(w,6))+'</small></h2><button class="btn line" type="button" data-wk="1" aria-label="Later week">\u2192</button></div>'
      +'<p class="hintp" id="avst" role="status">'+status()+'</p><div class="days">'+DAYS.map(function(d,i){var x=a.days[d[0]];return '<div class="dayrow'+(x.on?"":" off")+'"><label class="chk"><input type="checkbox" data-day="'+d[0]+'"'+(x.on?" checked":"")+'><span><b>'+d[1]+'</b><small>'+nice(addDays(w,i))+'</small></span></label>'
        +(x.on?'<span class="tm"><input type="time" data-from="'+d[0]+'" value="'+E(x.from)+'" aria-label="'+d[1]+' from"><i>to</i><input type="time" data-to="'+d[0]+'" value="'+E(x.to)+'" aria-label="'+d[1]+' to"></span>':'<span class="tm no">Not available</span>')+'</div>'}).join("")+'</div>'
      +'<label class="f">Anything else for this week (optional)<input id="avn" maxlength="300" value="'+E(a.note)+'" placeholder="Out Thursday after 2, can do early Saturday..."></label>'
      +(a.saved?"":'<div><button class="btn" type="button" data-send>Send this week\u2019s availability</button></div>');
  }
  function mine(){
    var r=S.me.row||{},st=S.me.steps||[],w=S.w9;
    return st.map(function(s){
      if(s.type==="document"){var dd=(S.me.docs||[]).find(function(x){return x.key===s.doc});var cp=(S.me.copies||[]).find(function(x){return x.key===s.doc});return '<section class="tadd"><h2>'+E(s.title)+'</h2><p class="hintp">'+(cp?"Signed "+E(nice(new Date(cp.signed_at),{month:"short",day:"numeric",year:"numeric"}))+": "+E(cp.name)+", version "+cp.version:"Not signed yet"+(dd?": "+E(dd.name):""))+'.</p>'+(cp?'<div><button class="btn line" type="button" data-copy="'+E(cp.path)+'">View your signed copy</button></div>':"")+'</section>'}
      if(s.type==="w9")return '<section class="tadd"><h2>W-9</h2>'+(w?'<p>'+E(w.form.name)+(w.form.business?" \u00b7 "+E(w.form.business):"")+'<br><span class="hintp">'+E(w.form.classification)+' \u00b7 '+E(w.form.tin_type||"Tax ID")+' '+E(w.tin)+' \u00b7 signed '+E(nice(new Date(w.signed_at),{month:"short",day:"numeric",year:"numeric"}))+'</span></p>':'<p class="hintp">On file.</p>')+'</section>';
      var a=(r.answers||{})[s.id]||{};return '<section class="tadd"><h2>'+E(s.title)+'</h2><dl class="ans">'+(s.fields||[]).map(function(f){return '<dt>'+E(f.label)+'</dt><dd>'+E(a[f.id]||"\u2014")+'</dd>'}).join("")+'</dl><div><button class="btn line" type="button" data-redo="'+E(s.id)+'">Change these</button></div></section>'}).join("")
      +'<section class="tadd"><h2>Account</h2><p>'+E(S.email)+'</p><form id="pf" class="g" style="max-width:420px;grid-template-columns:1fr"><label class="f">New password<input id="np" type="password" autocomplete="new-password" minlength="8"></label><div><button class="btn line">Change password</button></div></form></section>';
  }
  var KN={note:"Written SOP",file:"File",video:"Video",image:"Picture",link:"Link"};
  function sopList(){
    var L=S.sops;if(!L)return '<div class="boot">Loading</div>';
    if(!L.length)return '<div class="empty"><h2>Nothing here yet</h2><p>SOPs and training from '+E(S.me.name)+' show up here.</p></div>';
    return '<div class="list">'+L.map(function(s){var op=S.sop===s.id,u=S.sopUrl,safe=/^https:\/\//i.test(s.url||"")?s.url:"";
      return '<div class="trow"><span><b>'+E(s.title)+'</b><small>'+KN[s.kind]+'</small></span><span></span><span class="ta"><button class="btn line" type="button" data-sop="'+E(s.id)+'">'+(op?"Close":"Open")+'</button></span></div>'
        +(op?'<div class="odet">'+(s.body?'<p class="sopt">'+E(s.body)+'</p>':"")+(safe?'<p><a href="'+E(safe)+'" target="_blank" rel="noopener">'+E(safe)+'</a></p>':"")+(s.path?(!u?'<p class="hintp">Loading</p>':s.kind==="image"?'<img class="sopm" src="'+E(u)+'" alt="'+E(s.title)+'">':s.kind==="video"?'<video class="sopm" src="'+E(u)+'" controls playsinline></video>':'<div><a class="btn line" href="'+E(u)+'" target="_blank" rel="noopener">Open the file</a></div>'):"")+'</div>':"")}).join("")+'</div>';
  }
  function portal(){
    shell(S.me.name,S.me.label+" portal",'<div class="bar"><h1>'+(S.me.me?"Hi, "+E(S.me.me.split(" ")[0]):"Your portal")+'</h1></div><nav class="subtabs" aria-label="Portal pages"><button type="button" data-tab="avail"'+(S.tab==="avail"?' aria-current="page"':"")+'>Availability</button><button type="button" data-tab="sops"'+(S.tab==="sops"?' aria-current="page"':"")+'>SOPs and training</button><button type="button" data-tab="mine"'+(S.tab==="mine"?' aria-current="page"':"")+'>My info</button></nav>'+(S.tab==="mine"?mine():S.tab==="sops"?sopList():avail()),true);
  }
  function draw(){
    if(!S.me)return join();
    if(S.edit){var st=(S.me.steps||[]).find(function(s){return s.id===S.edit}),old=((S.me.row||{}).answers||{})[st.id]||{};
      return shell(S.me.name,S.me.label+" portal",'<section class="pcard"><h1>'+E(st.title)+'</h1><form id="qf" class="g" data-step="'+E(st.id)+'">'+(st.fields||[]).map(function(f){return field(st,f,old[f.id])}).join("")+'<p class="err w" id="err" role="alert" hidden></p><div class="w"><button class="btn">Save</button> <button class="btn line" type="button" data-cancel>Cancel</button></div></form></section>',true)}
    if(todo().length)return steps();
    portal();
  }
  async function load(){var r=await db.rpc("biz_onboard_mine");if(!r.error)S.me=r.data;return !r.error}

  document.addEventListener("submit",function(e){
    e.preventDefault();var f=e.target;if(S.busy)return;S.busy=true;
    var p=f.id==="jf"?doJoin(f):f.id==="qf"?saveQ(f).then(function(){S.edit=null;if(S.me&&!todo().length)draw()}):f.id==="wf"?saveW9(f):f.id==="sf"?saveSig(f):f.id==="pf"?(function(){var np=$("#np");if(np.value.length<8){toast("Use 8 or more characters");return Promise.resolve()}return db.auth.updateUser({password:np.value}).then(function(r){if(r.error)toast("Couldn\u2019t change it: "+r.error.message);else{np.value="";toast("Password changed")}})})():Promise.resolve();
    Promise.resolve(p).finally(function(){S.busy=false});
  });
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button");if(!b)return;var d=b.dataset;
    if(d.signhere){var sf=$("#sf");sf.scrollIntoView({behavior:"smooth",block:"center"});sf.elements.sig.focus({preventScroll:true})}
    else if("out" in d)db.auth.signOut().then(function(){try{sessionStorage.clear()}catch(x){}location.replace("/login.html")});
    else if(d.sop){var sid=d.sop,so=(S.sops||[]).find(function(x){return x.id===sid});S.sop=S.sop===sid?null:sid;S.sopUrl="";draw();if(S.sop&&so&&so.path)db.storage.from("biz-sops").createSignedUrl(so.path,3600).then(function(r){if(S.sop===sid){S.sopUrl=r.error?"":r.data.signedUrl;draw()}})}
    else if(d.tab){S.tab=d.tab;draw();if(d.tab==="sops")db.from("biz_sops").select("id,title,body,kind,path,url").eq("business",S.me.business).order("created_at",{ascending:false}).then(function(r){S.sops=r.error?[]:r.data;if(S.tab==="sops")draw()});if(d.tab==="mine"&&!S.w9&&(S.me.row||{}).w9_at)db.rpc("biz_w9_get",{p_email:S.email}).then(function(r){if(r.data){S.w9=r.data;if(S.tab==="mine")draw()}})}
    else if(d.wk){S.week=ymd(addDays(S.week,7*d.wk));loadWeek()}
    else if("send" in d)saveWeek().then(draw);
    else if(d.copy)db.storage.from("biz-docs").createSignedUrl(d.copy,600).then(function(r){if(r.error)toast("Couldn\u2019t open it");else window.open(r.data.signedUrl,"_blank","noopener")});
    else if(d.redo){S.edit=d.redo;draw();window.scrollTo(0,0)}
    else if("cancel" in d){S.edit=null;draw()}
  });
  var tm;
  document.addEventListener("change",function(e){
    var t=e.target,d=t.dataset,a=S.av;if(!a)return;
    if(d.day){a.days[d.day].on=t.checked;draw()}else if(d.from)a.days[d.from].from=t.value;else if(d.to)a.days[d.to].to=t.value;else if(t.id==="avn")a.note=t.value.trim();else return;
    if(a.saved){clearTimeout(tm);tm=setTimeout(function(){saveWeek()},500)}
  });

  async function start(){
    var s=(await db.auth.getSession()).data.session;
    if(!s){
      if(!code){location.replace("/login.html?next=%2Fpartner.html");return}
      var i=await db.rpc("biz_onboard_info",{p_code:code});S.info=i.error?null:i.data;document.title=(S.info&&S.info.ok?S.info.business+" onboarding":"Onboarding")+" \u00b7 Twister";return join();
    }
    S.email=String(s.user.email).toLowerCase();
    if(!(await load())){shell("Twister","",'<div class="empty"><h2>Couldn\u2019t load</h2><p>Check your connection.</p><button class="btn" type="button" onclick="location.reload()">Try again</button></div>',true);return}
    if(!S.me){location.replace("/login.html");return}
    if(S.me.role!=="partner"){location.replace("/crm.html");return}
    document.title=S.me.name+" \u00b7 Twister";S.week=ymd(monday(new Date()));draw();
  }
  var _draw=draw;draw=function(){var had=S.me&&!todo().length&&!S.av&&S.week&&!draw.l;_draw();if(had){draw.l=1;loadWeek()}};
  start();
})();
