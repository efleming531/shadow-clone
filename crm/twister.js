/* ---------- twister.js: Talk to Twister (Dec 30 2026) ----------
   A full-screen voice page on top of the Twister Cache (owner logins only, same rule as the rest of the section).
   Talk: ask about leads, customers, playbooks and past conversations; Twister answers out loud (edge function "twister", read-only).
   Test calls: Twister plays a homeowner, then scores the call. Saved in public.twister_tests, never with real customer data.
   Human mode (Dec 30 2026): Twister is the closer on a practice Zoom call and you play the homeowner. Say "human mode" to start it and "end the call" to stop.
   Each score is kept, and what it was told to fix goes into its next calls.
   Ears: the browser's speech recognition. Voice: the device's built-in voice for now; speak() is the one place to swap in a cloned voice.
   Loads after forge-vault-p.js from crm-41.js. To remove: take it out of that list. */
(function(){
  if(!window.__forgeVault||window.__twister)return;window.__twister=1;
  var CFG=window.YUZU_CONFIG||{},SR=window.SpeechRecognition||window.webkitSpeechRecognition,syn=window.speechSynthesis;
  var $=function(s){return document.querySelector(s)};
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var SCN=[["curious","New lead, asks the price"],["price","\"That's too expensive\""],["spouse","\"I need to ask my wife\""],["trackless","Cheaper quote, no track"],["past","Past window customer"],["skeptic","Thinks it's a scam"]];
  var S={open:false,mode:"talk",state:"idle",log:{talk:[],test:[],close:[]},scn:"curious",live:false,on:false,score:null,past:null,err:"",turn:0},rec=null,raf=0,amp=0,want=0,t0=0;

  document.head.insertAdjacentHTML("beforeend",'<style>'
   +'#twGo{display:none;position:fixed;z-index:60;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));align-items:center;gap:9px;min-height:48px;padding:0 18px;border-radius:999px;border:1px solid #fff;background:#fff;color:#000;font:700 15px/1 var(--body,system-ui);cursor:pointer;box-shadow:0 0 34px rgba(255,255,255,.28)}'
   +'body.biz-vault:has(#v-fdata:not([hidden])) #twGo{display:inline-flex}#twGo i{width:9px;height:9px;border-radius:50%;background:#000}'
   +'#tw{position:fixed;inset:0;z-index:9000;background:#000;color:#fff;display:flex;flex-direction:column;font-family:var(--body,system-ui);--a:255,255,255;padding:calc(12px + env(safe-area-inset-top)) 16px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box}'
   +'#tw[hidden]{display:none}#tw.test{--a:255,178,64}#tw.close{--a:126,214,255}'
   +'#tw .tw-top{display:flex;align-items:center;gap:10px}#tw .tw-top b{font:800 19px/1 var(--display,system-ui)}#tw .tw-top button:last-child{margin-left:auto}'
   +'#tw button,#tw select,#tw input{font:600 15px/1.2 var(--body,system-ui);color:#fff;background:#111;border:1px solid #333;border-radius:999px;min-height:44px;padding:0 16px;box-sizing:border-box}#tw button{cursor:pointer}#tw button:disabled{opacity:.45}'
   +'#tw button[aria-pressed=true],#tw .tw-main{background:rgb(var(--a))!important;color:#000!important;border-color:rgb(var(--a))!important}#tw :focus-visible{outline:2px solid rgb(var(--a));outline-offset:2px}'
   +'#tw .tw-modes{display:flex;gap:8px;margin-top:12px}#tw .tw-modes button{flex:1;padding:0 6px}'
   +'#tw canvas{flex:1 1 0;min-height:150px;width:100%;display:block}'
   +'#tw .tw-st{text-align:center;color:rgb(var(--a));font-weight:600;font-size:14px;min-height:20px}'
   +'#tw .tw-cap{text-align:center;font-size:19px;line-height:1.4;font-weight:600;max-width:680px;width:100%;margin:8px auto 14px;max-height:30vh;overflow:auto;overflow-wrap:anywhere}#tw .tw-cap small{display:block;color:#a5a5a5;font-size:14px;font-weight:500;margin-bottom:6px}'
   +'#tw .tw-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;max-width:680px;width:100%;margin:0 auto 10px}#tw form{display:flex;gap:8px;max-width:680px;width:100%;margin:0 auto}#tw form input{flex:1;min-width:0;font-size:16px;font-weight:500}#tw select{max-width:100%}'
   +'#tw .tw-score{max-width:680px;width:100%;margin:0 auto 12px;max-height:46vh;overflow:auto;text-align:left;font-size:15px;line-height:1.5}#tw .tw-score strong{font:800 44px/1 var(--display,system-ui);color:rgb(var(--a))}#tw .tw-score h4{margin:12px 0 2px;font-size:15px}#tw .tw-score p{margin:4px 0;color:#d2d2d2}'
   +'@media(max-height:560px){#tw .tw-modes{position:absolute;top:calc(12px + env(safe-area-inset-top));left:120px;right:110px;margin:0}#tw canvas{min-height:0}#tw .tw-cap{font-size:16px;margin:4px auto 8px;max-height:24vh}#tw .tw-score{max-height:34vh}#tw .tw-row{margin-bottom:8px}}'
   +'</style>');
  document.body.insertAdjacentHTML("beforeend",'<button id="twGo" type="button"><i></i>Talk to Twister</button><div id="tw" role="dialog" aria-modal="true" aria-label="Twister" hidden></div>');

  var ST={idle:"Tap the mic and talk",listening:"Listening",thinking:"Thinking",speaking:"Talking"};
  function log(){return S.log[S.mode]}
  function draw(){
    var w=$("#tw");if(!S.open)return;var L=log(),last=L[L.length-1],mine=null,i;for(i=L.length-1;i>=0;i--)if(L[i].role==="user"){mine=L[i];break}
    var typed=$("#twT")?$("#twT").value:"",test=S.mode!=="talk",hum=S.mode==="close",foc=document.activeElement&&document.activeElement.id==="twT";w.className=hum?"close":test?"test":"";
    if(!$("#twC"))w.innerHTML='<div class="tw-top"><b>Twister</b><button type="button" data-tw="close">Close</button></div><div class="tw-modes"><button type="button" data-tw="talk">Talk</button><button type="button" data-tw="test">Test calls</button><button type="button" data-tw="close-m">Human</button></div><canvas id="twC" aria-hidden="true"></canvas><div id="twB"></div>';
    w.querySelector('[data-tw=talk]').setAttribute("aria-pressed",String(!test));w.querySelector('[data-tw=test]').setAttribute("aria-pressed",String(test&&!hum));w.querySelector('[data-tw=close-m]').setAttribute("aria-pressed",String(hum));
    var h='<div class="tw-st" role="status">'+E(S.err||(test&&!S.live?(hum?"Practice Zoom call. Twister closes, you play the homeowner.":"Practice only. Nothing here reaches a customer."):test&&S.state==="idle"?hum?"Tap the mic and answer like a homeowner":"Tap the mic and talk to the homeowner":ST[S.state]))+'</div>';
    if(test&&S.score){var c=S.score;h+='<div class="tw-score"><strong>'+c.score+'</strong> out of 100'+(c.good.length?'<h4>What worked</h4>'+c.good.map(function(x){return '<p>'+E(x)+'</p>'}).join(""):"")+(c.fix.length?'<h4>Fix next time</h4>'+c.fix.map(function(x){return '<p>'+E(x)+'</p>'}).join(""):"")+(c.line?'<h4>'+(hum?"A better line":"Try saying")+'</h4><p>'+E(c.line)+'</p>':"")+'</div>'}
    else h+='<div class="tw-cap" aria-live="polite">'+(S.heard?'<small>You</small>'+E(S.heard):last?(last.role==="assistant"?(mine?'<small>You: '+E(mine.text)+'</small>':"")+E(last.text):'<small>You</small>'+E(last.text)):test?"":"Ask about your leads, a customer, or what a playbook says. Or say \"human mode.\"")+'</div>';
    if(test&&!S.live)h+='<div class="tw-row">'+(hum?"":'<select id="twS" aria-label="Pick the homeowner">'+SCN.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===S.scn?" selected":"")+'>'+E(x[1])+'</option>'}).join("")+'</select>')+'<button type="button" class="tw-main" data-tw="start">'+(S.score?"Call again":"Start call")+'</button></div>'+(S.past&&S.past.length?'<div class="tw-st" style="color:#a5a5a5">Scores, oldest to newest: '+S.past.map(function(x){return x.score}).join(", ")+'</div>':"");
    else h+='<div class="tw-row">'+(SR?'<button type="button" class="tw-main" data-tw="mic"'+(S.state==="thinking"?" disabled":"")+'>'+(S.state==="listening"?"Stop listening":S.state==="speaking"?"Interrupt":"Tap to talk")+'</button>':"")+(test?'<button type="button" data-tw="end"'+(S.state==="thinking"?" disabled":"")+'>End and score</button>':L.length?'<button type="button" data-tw="clear">Start over</button>':"")+'</div><form id="twF"><input id="twT" autocomplete="off" placeholder="'+(SR?"Or type it":"Type what you'd say")+'" aria-label="Type to Twister"><button type="submit">Send</button></form>';
    $("#twB").innerHTML=h;var n=$("#twT");if(n){n.value=typed;if(foc)n.focus()}
  }
  function set(s){S.state=s;want=s==="speaking"?.75:s==="listening"?.45:s==="thinking"?.25:.06;draw()}

  // ---- voice ----
  function voice(){var v=(syn&&syn.getVoices()||[]).filter(function(x){return /^en/i.test(x.lang)});return v.find(function(x){return /(premium|enhanced)/i.test(x.name)})||v.find(function(x){return /Google US|Samantha|Aaron|Daniel/i.test(x.name)})||v[0]||null}
  function speak(text,done){ // swap this out for a cloned voice later: play the audio, then call done()
    if(!syn){done();return}
    syn.cancel();var u=new SpeechSynthesisUtterance(text),v=voice(),end=false,fin=function(){if(end)return;end=true;clearTimeout(g);done()};if(v)u.voice=v;u.rate=S.mode==="close"?.98:1.04;u.onend=fin;u.onerror=fin;
    var g=setTimeout(fin,4000+text.length*110);window.__twU=u;syn.speak(u);
  }
  function unlock(){if(syn&&!S.unl){S.unl=1;try{syn.speak(new SpeechSynthesisUtterance(" "))}catch(e){}}}
  function hush(){S.turn++;if(rec){var r=rec;rec=null;try{r.abort()}catch(e){}}if(syn)syn.cancel();S.heard=""}
  function listen(){
    if(!SR||!S.open)return;hush();S.err="";var my=S.turn,r=new SR(),got="";rec=r;r.lang="en-US";r.interimResults=true;r.continuous=false;
    r.onresult=function(e){if(my!==S.turn)return;got=Array.prototype.map.call(e.results,function(x){return x[0].transcript}).join(" ").trim();S.heard=got;draw()};
    r.onerror=function(e){if(my!==S.turn)return;S.on=false;if(e.error==="not-allowed"||e.error==="service-not-allowed")S.err="Twister can't hear you. Allow the microphone for this site, or type below.";else if(e.error!=="no-speech"&&e.error!=="aborted")S.err="The mic had a problem. Try again, or type below."};
    r.onend=function(){if(my!==S.turn)return;rec=null;S.heard="";if(got)send(got);else set("idle")};
    try{r.start();set("listening")}catch(e){rec=null;S.err="The mic didn't start. Try again, or type below.";set("idle")}
  }

  // ---- brain ----
  async function ask(body){
    var s=await db.auth.getSession(),k=s.data&&s.data.session&&s.data.session.access_token;if(!k)throw new Error("Sign in again");
    var c=new AbortController(),t=setTimeout(function(){c.abort()},60000);
    try{var r=await fetch(CFG.supabaseUrl+"/functions/v1/twister",{method:"POST",signal:c.signal,headers:{"content-type":"application/json",apikey:CFG.supabaseAnonKey,authorization:"Bearer "+k},body:JSON.stringify(body)});var o=await r.json().catch(function(){return {}});if(!r.ok)throw new Error(o.error||"no answer");return o}
    finally{clearTimeout(t)}
  }
  async function send(text){
    if(text&&S.mode==="talk"&&/\b(human mode|closer mode|(be|turn (in)?to|switch to|go)( an?| the)? (human|closer))\b/i.test(text)){start("close");return}
    if(text&&S.mode==="close"&&/^\W*(hey )?(twister\W+)?(end (the )?call|hang up|twister mode|(go )?back to twister|(stop|exit|end) human mode)\W*$/i.test(text)){finish();return}
    hush();S.err="";var my=S.turn,mode=S.mode,L=log();if(text)L.push({role:"user",text:text});set("thinking");
    try{
      var o=await ask({mode:mode,scenario:S.scn,messages:L});if(my!==S.turn)return;
      L.push({role:"assistant",text:o.text||"..."});set("speaking");
      speak(o.text||"",function(){if(my!==S.turn)return;if(S.on)listen();else set("idle")});
    }catch(e){if(my!==S.turn)return;S.on=false;S.err="Twister didn't answer: "+(e&&e.name==="AbortError"?"it took too long":e&&e.message||e);set("idle")}
  }
  async function finish(){
    hush();S.on=false;var my=S.turn,md=S.mode,kd=md==="close"?"closer":"rep",sc=md==="close"?"closer":S.scn,L=S.log[md].slice();
    if(!L.some(function(m){return m.role==="user"})){S.live=false;S.log[md]=[];set("idle");return}
    set("thinking");
    try{
      var o=await ask({mode:"score",kind:kd,scenario:S.scn,messages:L});if(my!==S.turn)return;S.score=o;S.live=false;set("idle");
      var r=await db.from("twister_tests").insert({kind:kd,scenario:sc,transcript:L,score:o.score,feedback:{good:o.good,fix:o.fix,line:o.line},created_by:typeof me!=="undefined"?me:null});
      if(r.error){S.err="Scored, but it wasn't saved: "+r.error.message;draw()}else past();
    }catch(e){if(my!==S.turn)return;S.err="Couldn't score it: "+(e&&e.message||e)+". Tap End and score to try again.";set("idle")}
  }
  function start(m){hush();S.mode=m;S.err="";S.log[m]=[];S.score=null;S.live=true;S.on=!!SR;past();send("")}
  async function past(){var md=S.mode;if(md==="talk")return;try{var r=await db.from("twister_tests").select("score").eq("kind",md==="close"?"closer":"rep").order("created_at",{ascending:false}).limit(8);if(md!==S.mode)return;S.past=(r.data||[]).filter(function(x){return x.score!=null}).reverse();if(S.open)draw()}catch(e){}}

  // ---- the core ----
  var P=[],i,g=Math.PI*(3-Math.sqrt(5));for(i=0;i<620;i++){var y=1-i/619*2,q=Math.sqrt(1-y*y);P.push([Math.cos(g*i)*q,y,Math.sin(g*i)*q,Math.random()*6.28])}
  var calm=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  function paint(t){
    raf=0;var c=$("#twC");if(!c||!S.open)return;var d=Math.min(2,window.devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
    var x=c.getContext("2d"),A=S.mode==="test"?"255,178,64":S.mode==="close"?"126,214,255":"255,255,255",tt=calm?0:(t-t0)/1000,pulse=S.state==="speaking"?(.55+.45*Math.sin(tt*9)*Math.sin(tt*5.3)):S.state==="listening"?(.8+.2*Math.sin(tt*4)):1;
    amp+=(want*(calm?1:pulse)-amp)*.12;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);var R=Math.min(w,h)*.29,cx=w/2,cy=h/2,k;
    var gr=x.createRadialGradient(cx,cy,0,cx,cy,R*1.5);gr.addColorStop(0,"rgba("+A+","+(.18+amp*.6)+")");gr.addColorStop(.35,"rgba("+A+","+(.05+amp*.16)+")");gr.addColorStop(1,"rgba("+A+",0)");x.fillStyle=gr;x.fillRect(0,0,w,h);
    var a=tt*(S.state==="thinking"?1.5:.35),ca=Math.cos(a),sa=Math.sin(a);
    P.forEach(function(p){var X=p[0]*ca+p[2]*sa,Z=p[2]*ca-p[0]*sa,r=R*(1+amp*.22*Math.sin(p[3]+tt*7)),z=(Z+1)/2;x.fillStyle="rgba("+A+","+(.12+z*.75)+")";var s=.7+z*1.5;x.fillRect(cx+X*r-s/2,cy+p[1]*r-s/2,s,s)});
    x.strokeStyle="rgba("+A+",.55)";x.lineWidth=1.5;[[1.28,.2,0,5.2],[1.4,-.13,1,2.1],[1.4,-.13,3.9,1.5]].forEach(function(r){x.beginPath();x.arc(cx,cy,R*r[0],r[2]+tt*r[1],r[2]+tt*r[1]+r[3]);x.stroke()});
    x.lineWidth=1;for(k=0;k<72;k++){var an=k/72*6.2832,l=R*(1.5+(k%6?.03:.07)+(S.state==="speaking"||S.state==="listening"?amp*.14*Math.abs(Math.sin(k*1.7+tt*6)):0));x.strokeStyle="rgba("+A+","+(k%6?.28:.6)+")";x.beginPath();x.moveTo(cx+Math.cos(an)*R*1.5,cy+Math.sin(an)*R*1.5);x.lineTo(cx+Math.cos(an)*l,cy+Math.sin(an)*l);x.stroke()}
    raf=requestAnimationFrame(paint);
  }
  function open(){S.open=true;S.err="";$("#tw").hidden=false;document.documentElement.style.overflow="hidden";t0=performance.now();set("idle");if(!raf)raf=requestAnimationFrame(paint);past();var b=$('#tw [data-tw=mic]')||$('#tw [data-tw=close]');if(b)b.focus()}
  function close(){hush();S.on=false;S.open=false;$("#tw").hidden=true;document.documentElement.style.overflow="";$("#twGo").focus()}

  $("#twGo").addEventListener("click",open);
  $("#tw").addEventListener("submit",function(e){e.preventDefault();var n=$("#twT"),v=n.value.trim();if(!v||S.state==="thinking")return;n.value="";unlock();S.on=false;send(v)});
  $("#tw").addEventListener("change",function(e){if(e.target.id==="twS")S.scn=e.target.value});
  $("#tw").addEventListener("click",function(e){
    var b=e.target.closest("[data-tw]");if(!b)return;e.stopPropagation();var a=b.getAttribute("data-tw");unlock();
    if(a==="close")close();
    else if(a==="talk"||a==="test"||a==="close-m"){a=a==="close-m"?"close":a;if(a===S.mode)return;hush();S.on=false;S.err="";S.live=false;S.score=null;S.past=null;S.mode=a;set("idle");past()}
    else if(a==="mic"){if(S.state==="listening"){S.on=false;if(rec)try{rec.stop()}catch(x){}}else{S.on=true;listen()}}
    else if(a==="clear"){hush();S.on=false;S.log.talk=[];S.err="";set("idle")}
    else if(a==="start")start(S.mode)
    else if(a==="end")finish();
  });
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&S.open)close()});
  document.addEventListener("visibilitychange",function(){if(document.hidden&&S.open){hush();S.on=false;set("idle")}});
})();
