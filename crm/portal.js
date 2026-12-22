(function(){
  var C=window.YUZU_CONFIG||{},parts=location.pathname.split("/").filter(Boolean),token=parts[1]||"",preview=token==="preview";
  var qp=new URLSearchParams(location.search),pv={track:qp.get("track")||"sales",stage:qp.get("stage")||"training"};
  var db=supabase.createClient(C.supabaseUrl,C.supabaseAnonKey,preview?{}:{auth:{persistSession:false}});
  var $=function(s){return document.querySelector(s)},app=$("#app"),D=null,open={},quiz={},qres={},busy=false,msg="";
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var safe=function(u){u=String(u||"").trim();return /^https:\/\//i.test(u)?u:""};
  var STEPS=[["applied","Apply"],["approved","Paperwork"],["training","Training"],["certified","Certified"]];
  var ORDER={applied:0,ready:0,approved:1,training:2,certified:3,active:3};
  function embed(u){
    u=safe(u);if(!u)return "";var m;
    if((m=u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/)))return '<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/'+E(m[1])+'?rel=0" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Lesson video"></iframe></div>';
    if((m=u.match(/vimeo\.com\/(?:video\/)?(\d+)/)))return '<div class="vid"><iframe src="https://player.vimeo.com/video/'+E(m[1])+'" allow="fullscreen; picture-in-picture" allowfullscreen title="Lesson video"></iframe></div>';
    if((m=u.match(/loom\.com\/(?:share|embed)\/([\w-]+)/)))return '<div class="vid"><iframe src="https://www.loom.com/embed/'+E(m[1])+'" allowfullscreen title="Lesson video"></iframe></div>';
    if(/\.(mp4|mov|webm)(\?|$)/i.test(u))return '<div class="vid"><video src="'+E(u)+'" controls playsinline preload="metadata"></video></div>';
    return '<a class="btn ghost" href="'+E(u)+'" target="_blank" rel="noopener">Open the video</a>';
  }
  function load(){
    var p=preview?db.rpc("rec_preview",{p_track:pv.track,p_stage:pv.stage}):db.rpc("rec_portal",{p_token:token});
    return p.then(function(r){D=r.data&&r.data.ok?r.data:null;if(!D&&r.error)msg=r.error.message;render()});
  }
  function pct(){var t=0,d=0;(D.modules||[]).forEach(function(m){if(m.phase!=="core")return;m.lessons.forEach(function(l){t++;if(l.done)d++})});return t?Math.round(d*100/t):null}
  function lessonHtml(l){
    var o=open[l.id],b="";
    if(o){
      if(l.kind==="video")b+=embed(l.url);
      if(l.body)b+='<div class="txt">'+E(l.body)+'</div>';
      if(l.kind==="link"&&safe(l.url))b+='<a class="btn ghost" href="'+E(safe(l.url))+'" target="_blank" rel="noopener">Open the link</a>';
      b+=l.done?'<span class="tag ok">Completed</span>':'<button class="btn" type="button" data-done="'+E(l.id)+'"'+(busy?" disabled":"")+'>Mark complete</button>';
    }
    return '<div class="lesson'+(l.done?" done":"")+'"><button type="button" aria-expanded="'+!!o+'" data-open="'+E(l.id)+'"><span class="ck">'+(l.done?"✓":"")+'</span><span>'+E(l.title)+'</span>'+(l.minutes?'<span class="min">'+E(l.minutes)+' min</span>':"")+'</button>'+(o?'<div class="body">'+b+'</div>':"")+'</div>';
  }
  function quizHtml(m){
    if(!m.quiz.length)return "";
    var all=m.lessons.every(function(l){return l.done});
    if(m.passed)return '<div class="row"><span class="tag ok">Quiz passed</span></div>';
    if(!all)return '<p class="mute">Finish every lesson to unlock the quiz.</p>';
    var a=quiz[m.id]=quiz[m.id]||{},res=qres[m.id],h='<h3>Quiz</h3><p class="mute">You need '+E(D.pass_pct)+'% to pass. You can retake it.</p>';
    m.quiz.forEach(function(q,i){
      var wrong=res&&res.wrong.indexOf(q.id)>-1;
      h+='<div class="q"><b>'+(i+1)+". "+E(q.prompt)+'</b>'+(q.options||[]).map(function(o,j){return '<label'+(wrong&&a[q.id]===j?' class="bad"':"")+'><input type="radio" name="q-'+E(q.id)+'" data-q="'+E(m.id)+":"+E(q.id)+":"+j+'"'+(a[q.id]===j?" checked":"")+'><span>'+E(o)+'</span></label>'}).join("")+'</div>';
    });
    if(res&&!res.passed)h+='<p class="err">'+res.score+" of "+res.total+" right. Review the ones marked and try again.</p>";
    h+='<button class="btn" type="button" data-quiz="'+E(m.id)+'"'+(busy?" disabled":"")+'>Submit quiz</button>';
    return h;
  }
  function modulesHtml(phase,title,blurb){
    var ms=(D.modules||[]).filter(function(m){return m.phase===phase});if(!ms.length)return "";
    var h='<h2>'+E(title)+'</h2>'+(blurb?'<p class="mute">'+E(blurb)+'</p>':"");
    ms.forEach(function(m){
      var d=m.lessons.filter(function(l){return l.done}).length,ok=m.lessons.length&&d===m.lessons.length&&(!m.quiz.length||m.passed);
      h+='<section class="card"><div class="row"><h3 class="grow">'+E(m.title)+'</h3><span class="tag'+(ok?" ok":"")+'">'+(ok?"Done":d+" of "+m.lessons.length)+'</span></div>'+(m.blurb?'<p class="mute">'+E(m.blurb)+'</p>':"")+m.lessons.map(lessonHtml).join("")+quizHtml(m)+'</section>';
    });
    return h;
  }
  function docsHtml(){
    var r=D.recruit,d=D.docs||{},rd=r.docs||{},items=d.items||[];
    if(rd.done)return "";
    if(rd.submitted)return '<section class="card now"><h2>Paperwork sent</h2><p>Signed as '+E(rd.signed_name)+'. Your manager is checking it now, and training unlocks as soon as it\'s verified.</p></section>';
    var h='<section class="card now"><h2>Your paperwork</h2>';
    if(d.agreement)h+='<div class="agree" tabindex="0">'+E(d.agreement)+'</div>';
    else h+='<p class="mute">Your manager will send your agreement separately. Confirm the items below once you\'ve handled them.</p>';
    items.forEach(function(it,i){
      var u=safe(it.url);
      h+='<label class="chk"><input type="checkbox" data-item="'+i+'"><span><b>'+E(it.label||"Document")+'</b>'+(u?' · <a href="'+E(u)+'" target="_blank" rel="noopener">Open</a>':"")+'<br><span class="mute">I\'ve completed this.</span></span></label>';
    });
    h+='<label class="chk"><input type="checkbox" id="agreeBox"><span>'+(d.agreement?"I've read and agree to the agreement above.":"I'm ready for my paperwork to be reviewed.")+'</span></label>';
    h+='<input class="field" id="signName" placeholder="Type your full legal name to sign" autocomplete="name" maxlength="120">';
    h+='<p class="err" id="signErr" hidden></p><button class="btn" type="button" data-sign="1"'+(busy?" disabled":"")+'>Sign and submit</button></section>';
    return h;
  }
  function guidesHtml(){
    return (D.guides||[]).map(function(g){
      return '<section class="card guide"><h2>'+E(g.title)+'</h2>'+(g.blocks||[]).map(function(b){
        if(b.type==="image"&&safe(b.url))return '<img src="'+E(safe(b.url))+'" alt="'+E(b.alt||"")+'" loading="lazy">';
        if(b.type==="link"&&safe(b.url))return '<a class="btn ghost" href="'+E(safe(b.url))+'" target="_blank" rel="noopener">'+E(b.text||"Open link")+'</a>';
        return '<div class="txt">'+E(b.text)+'</div>';
      }).join("")+'</section>';
    }).join("");
  }
  var LG=null;
  function loginHtml(){
    var h='<section class="card"><h2>Your CRM login</h2>';
    if(!LG)h+='<p>You\'re certified, so you get a login to the Yuzu CRM.</p><button class="btn" type="button" data-login="1"'+(busy?" disabled":"")+'>Get my sign-in details</button>';
    else if(!LG.ok)h+='<p class="err">'+E(LG.error||"That didn\'t work. Try again in a minute.")+'</p><button class="btn ghost" type="button" data-login="1">Try again</button>';
    else h+='<p><b>Email:</b> '+E(LG.email)+'</p>'+(LG.password?'<p><b>Starting password:</b> '+E(LG.password)+'</p><p class="mute">The first time you sign in you\'ll be asked to set your own password.</p>':'<p class="mute">Use the password you set. If you forgot it, ask your manager to reset it.</p>')+'<a class="btn" href="/">Sign in to the CRM</a>';
    return h+'</section>';
  }
  function render(){

    if(preview){
      var p=$("#prev");p.hidden=false;
      p.innerHTML='Preview: what a rep sees. Nothing here is saved. <select id="pvT" aria-label="Track"><option value="sales">Sales</option><option value="installer">Installer</option></select><select id="pvS" aria-label="Stage">'+[["applied","Just applied"],["approved","Paperwork"],["training","In training"],["certified","Certified"]].map(function(x){return '<option value="'+x[0]+'">'+x[1]+'</option>'}).join("")+'</select>';
      $("#pvT").value=pv.track;$("#pvS").value=pv.stage;
    }
    if(!D){app.innerHTML='<h1>'+(preview?"Sign in to the CRM first":"This link isn't working")+'</h1><p class="mute">'+(preview?"The preview only opens for signed-in team members.":"Check that you opened the full link from your text or email, or ask your manager to resend it.")+'</p>'+(msg?'<p class="mute">'+E(msg)+'</p>':"");return}
    var r=D.recruit,st=r.stage,n=ORDER[st],t=D.text||{},mg=D.manager,pc=pct(),h="";
    $("#pct").textContent=pc!=null&&n>=2?pc+"% trained":"";
    if(st==="notfit"||st==="ghosted"){app.innerHTML='<h1>Thanks for applying, '+E(r.first)+'</h1><p class="mute">Your application isn\'t active right now. If that\'s a mistake, reach out to the person who invited you.</p>';return}
    h+='<h1>'+(st==="certified"||st==="active"?"You're certified, "+E(r.first):"Welcome, "+E(r.first))+'</h1>';
    h+='<div class="steps" aria-label="Your progress">'+STEPS.map(function(s,i){return '<div class="'+(i<n?"on":i===n?"on now":"")+'"><i></i>'+s[1]+'</div>'}).join("")+'</div>';
    if(st==="applied")h+='<section class="card now"><h2>Start here</h2><p>'+E(t.welcome||"Work through the intro below.")+' Finish the intro and your paperwork opens.</p></section>';
    if(st==="ready")h+='<section class="card now"><h2>Next: your paperwork</h2><p>You\'ve finished the intro. Refresh this page to open your paperwork.</p></section>';
    if(st==="approved")h+=docsHtml();
    if(st==="training")h+='<section class="card now"><h2>Finish your training</h2><p>Complete every lesson and pass each quiz to get certified.</p>'+(pc!=null?'<div class="bar"><i style="width:'+pc+'%"></i></div>':"")+'</section>';
    if(st==="certified"||st==="active")h+='<section class="card now"><h2>You\'re cleared to work</h2><p>'+(r.track==="installer"?"Your manager will get you on the install calendar.":"Your manager will get you set up in the CRM and out on the doors.")+' Keep going with the advanced training below.</p></section>';
    if(st==="certified"||st==="active")h+=loginHtml();
    if(n>=2)h+=modulesHtml("core","Core training","Required to get certified.");
    if(n>=3)h+=modulesHtml("advanced","Advanced training","Keep sharpening after you're certified.");
    h+=guidesHtml();
    h+=modulesHtml("pre",n>0?"Intro (review any time)":"Intro","");
    if(n>=2&&!(D.modules||[]).some(function(m){return m.phase==="core"}))h+='<section class="card"><p class="mute">Your training lessons are being loaded. Check back shortly.</p></section>';
    if(mg)h+='<section class="card"><h3>Your manager</h3><div class="row"><span class="grow">'+E(mg.name)+'</span>'+(mg.phone?'<a class="btn ghost" href="sms:'+E(String(mg.phone).replace(/[^\d+]/g,""))+'">Text</a>':"")+'</div></section>';
    app.innerHTML=h;
  }
  function act(p){if(preview){busy=false;render();return Promise.resolve(null)}busy=true;render();return p().then(function(r){busy=false;return r&&r.data},function(){busy=false;return null})}
  document.addEventListener("click",function(e){
    var t=e.target.closest("[data-open],[data-done],[data-quiz],[data-sign],[data-login]");if(!t)return;
    if(t.dataset.login){if(preview){alert("Logins are only created for real reps. This is a preview.");return}
      busy=true;render();
      fetch(C.supabaseUrl+"/functions/v1/recruit-mail",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey},body:JSON.stringify({kind:"crm_login",token:token})}).then(function(r){return r.json()}).then(function(d){LG=d||{ok:false};busy=false;render()},function(){LG={ok:false};busy=false;render()});return}
    if(t.dataset.open){open[t.dataset.open]=!open[t.dataset.open];render();return}
    if(t.dataset.done){var id=t.dataset.done;if(preview){D.modules.forEach(function(m){m.lessons.forEach(function(l){if(l.id===id)l.done=true})});render();return}
      act(function(){return db.rpc("rec_done",{p_token:token,p_lesson:id})}).then(function(){open[id]=false;load()});return}
    if(t.dataset.quiz){var mid=t.dataset.quiz,m=D.modules.filter(function(x){return x.id===mid})[0],a=quiz[mid]||{};
      if(m.quiz.some(function(q){return a[q.id]==null})){alert("Answer every question first.");return}
      if(preview){alert("Quizzes are graded for real reps. This is only a preview.");return}
      act(function(){return db.rpc("rec_quiz",{p_token:token,p_module:mid,p_answers:a})}).then(function(d){if(d&&d.ok){qres[mid]=d;if(d.passed)delete quiz[mid]}else if(d&&d.error)alert(d.error);load()});return}
    if(t.dataset.sign){var nm=$("#signName").value.trim(),er=$("#signErr"),boxes=[].slice.call(document.querySelectorAll("[data-item]")),ck=boxes.map(function(b){return b.checked});
      if(!$("#agreeBox").checked||ck.indexOf(false)>-1||nm.length<2){er.textContent="Tick every box and type your full name to sign.";er.hidden=false;return}
      if(preview){alert("Signing is off in the preview.");return}
      act(function(){return db.rpc("rec_sign",{p_token:token,p_name:nm,p_checked:ck})}).then(function(d){if(d&&!d.ok&&d.error)alert(d.error);load()})}
  });
  document.addEventListener("change",function(e){
    var t=e.target;
    if(t.dataset&&t.dataset.q){var p=t.dataset.q.split(":");(quiz[p[0]]=quiz[p[0]]||{})[p[1]]=+p[2];return}
    if(t.id==="pvT"||t.id==="pvS"){pv.track=$("#pvT").value;pv.stage=$("#pvS").value;history.replaceState(null,"","?track="+pv.track+"&stage="+pv.stage);open={};load()}
  });
  load();
})();
