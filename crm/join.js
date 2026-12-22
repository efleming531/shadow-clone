(function(){
  var C=window.YUZU_CONFIG||{},db=supabase.createClient(C.supabaseUrl,C.supabaseAnonKey,{auth:{persistSession:false}});
  var $=function(s){return document.querySelector(s)};
  var parts=location.pathname.split("/").filter(Boolean),code=(parts[1]||"").toLowerCase(),
      track=/^install/.test(parts[2]||"")?"installer":"sales",locked=!!parts[2],info={text:{},questions:{}};
  function paint(){
    var t=info.text||{};
    $("#h").textContent=t[track+"_headline"]||(track==="installer"?"Install permanent lighting with Yuzu":"Sell permanent lighting with Yuzu");
    $("#s").textContent=t[track+"_sub"]||"Apply in two minutes.";
    document.querySelectorAll("#pick button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.track===track)});
    $("#pick").hidden=locked;
    var qs=(info.questions||{})[track]||[],old={};
    document.querySelectorAll("#qs textarea").forEach(function(x){old[x.dataset.q]=x.value});
    $("#qs").innerHTML="";
    qs.forEach(function(q,i){var l=document.createElement("label");l.textContent=q;var ta=document.createElement("textarea");ta.dataset.q=q;ta.maxLength=1200;ta.value=old[q]||"";l.appendChild(ta);$("#qs").appendChild(l)});
  }
  $("#pick").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;track=b.dataset.track;paint()});
  db.rpc("rec_link_info",{p_code:code}).then(function(r){
    if(r.data){info=r.data;if(r.data.ok&&r.data.recruiter){$("#by").textContent="Invited by "+r.data.recruiter;$("#by").hidden=false}}
    paint();
  },paint);
  paint();
  $("#f").addEventListener("submit",function(e){
    e.preventDefault();
    var err=$("#err"),go=$("#go");err.hidden=true;
    if($("#hp").value)return;
    var answers={};document.querySelectorAll("#qs textarea").forEach(function(x){if(x.value.trim())answers[x.dataset.q]=x.value.trim()});
    var form={name:$("#name").value,phone:$("#phone").value,email:$("#email").value,town:$("#town").value,state:$("#state").value,answers:answers};
    go.disabled=true;go.textContent="Sending…";
    db.rpc("rec_apply",{p_code:code,p_track:track,p_form:form}).then(function(r){
      var d=r.data||{};
      if(r.error||!d.ok){err.textContent=(d&&d.error)||"That didn't go through. Check your connection and try again.";err.hidden=false;go.disabled=false;go.textContent="Apply now";return}
      try{fetch(C.supabaseUrl+"/functions/v1/recruit-mail",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey},body:JSON.stringify({kind:"welcome",token:d.token}),keepalive:true})}catch(_){}
      location.href="/portal/"+d.token;
    });
  });
})();
