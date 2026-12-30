/* ---------- bizcrm.js: the Twister CRM for client businesses (Dec 30 2026) ----------
   Page: crm.html. Pipeline, Schedule and Customers from one table (biz_leads), fenced per business by the database.
   One build for every client: the business name, services, areas, lead sources and field names come from that business's
   row in "businesses" (settings). Motion Mobile Detailing is the first. None of the Yuzu CRM's code runs here.
   Omni Admins open a business with crm.html?b=<id>; everyone else gets their own.
   Stages: New, Quoted, Booked, Done (balance due), Paid, plus Lost. */
(function(){
  var C=window.YUZU_CONFIG,db=window.supabase.createClient(C.supabaseUrl,C.supabaseAnonKey);
  var $=function(s,r){return (r||document).querySelector(s)};
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var STAGES=[["new","New"],["quoted","Quoted"],["booked","Booked"],["done","Done"],["paid","Paid"]],SN={lost:"Lost"};STAGES.forEach(function(s){SN[s[0]]=s[1]});
  var SERV=[],AREAS=[],SRC=[],ITEM="Item",HINT="",WORKER="Assigned to";
  var S={biz:"",rows:null,view:"pipe",col:"new",q:"",lost:false,open:null,home:null,email:"",err:""};
  var money=function(n){return "$"+Math.round(+n||0).toLocaleString("en-US")};
  var digits=function(p){var d=String(p||"").replace(/\D/g,"");return d.length===11&&d[0]==="1"?d.slice(1):d};
  var phone=function(p){var d=digits(p);return d.length===10?"("+d.slice(0,3)+") "+d.slice(3,6)+"-"+d.slice(6):String(p||"")};
  var when=function(t,o){return new Date(t).toLocaleString("en-US",o||{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})};
  var dayKey=function(t){var d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  var local=function(t){if(!t)return "";var d=new Date(t);return dayKey(t)+"T"+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
  var days=function(t){return Math.floor((Date.now()-new Date(t))/864e5)};
  var sum=function(a){return a.reduce(function(n,r){return n+(+r.price||0)},0)};
  function toast(m){var t=$("#toast");t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true},2600)}
  function hit(r){var q=S.q.trim().toLowerCase();if(!q)return true;var d=q.replace(/\D/g,"");return [r.name,r.email,r.item,r.address,r.area,(r.services||[]).join(" ")].join(" ").toLowerCase().indexOf(q)>-1||(d.length>2&&digits(r.phone).indexOf(d)>-1)}

  /* ---- Pages ---- */
  function stats(){
    var R=S.rows,now=new Date(),end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+7),mon=function(t){var d=new Date(t);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()};
    var wk=R.filter(function(r){return r.stage==="booked"&&r.scheduled_at&&new Date(r.scheduled_at)<end&&dayKey(r.scheduled_at)>=dayKey(now)});
    var qt=R.filter(function(r){return r.stage==="quoted"}),due=R.filter(function(r){return r.stage==="done"}),pd=R.filter(function(r){return r.stage==="paid"&&r.paid_at&&mon(r.paid_at)});
    return '<section class="stats" aria-label="Right now"><div><b>'+wk.length+'</b><span>Jobs in the next 7 days</span></div><div><b>'+money(sum(qt))+'</b><span>Waiting on '+qt.length+(qt.length===1?" quote":" quotes")+'</span></div><div><b>'+money(sum(due))+'</b><span>Balance due</span></div><div><b>'+money(sum(pd))+'</b><span>Paid in '+now.toLocaleString("en-US",{month:"long"})+'</span></div></section>';
  }
  function sub(r){
    if(r.scheduled_at&&(r.stage==="booked"||r.stage==="new"||r.stage==="quoted")){var late=new Date(r.scheduled_at)<Date.now()-36e5*6;return '<span class="'+(late?"late":"when")+'">'+(late?"Was ":"")+E(when(r.scheduled_at))+'</span>'}
    if(r.stage==="booked")return '<span class="late">No date set</span>';
    var d=days(r.stage_at);if(r.stage==="done")return '<span class="late">Balance due</span>';
    if(r.stage==="paid")return '<span>'+E(when(r.paid_at||r.stage_at,{month:"short",day:"numeric"}))+'</span>';
    return '<span'+(d>=2?' class="late"':'')+'>'+(d<1?"Today":d===1?"1 day waiting":d+" days waiting")+'</span>';
  }
  function card(r){return '<button type="button" class="card" draggable="true" data-id="'+r.id+'"><span class="t"><b>'+E(r.name||phone(r.phone)||"No name")+'</b>'+(r.price?'<i>'+money(r.price)+'</i>':'')+'</span>'+(r.item?'<span>'+E(r.item)+'</span>':'')+((r.services||[]).length?'<span>'+E(r.services.join(", "))+'</span>':'')+'<span class="m">'+sub(r)+(r.area?'<span>'+E(r.area)+'</span>':'')+'</span></button>'}
  function order(k){return function(a,b){return k==="booked"?new Date(a.scheduled_at||0)-new Date(b.scheduled_at||0):new Date(b.stage_at)-new Date(a.stage_at)}}
  function pipe(){
    var L=S.rows.filter(hit),by=function(k){return L.filter(function(r){return r.stage===k&&(k!=="paid"||S.q||days(r.stage_at)<31)}).sort(order(k))},lost=L.filter(function(r){return r.stage==="lost"});
    if(!S.rows.length)return stats()+'<div class="empty"><h2>Add your first lead</h2><p>Name and phone is enough to start. Move it across as you quote, book and finish the job.</p><button class="btn" type="button" data-new>New lead</button></div>';
    return stats()+'<div class="bar"><h1>Pipeline</h1>'+find()+'</div><div class="pick" role="group" aria-label="Stage">'+STAGES.map(function(s){return '<button type="button" data-col="'+s[0]+'" aria-pressed="'+(S.col===s[0])+'">'+s[1]+' '+by(s[0]).length+'</button>'}).join("")+'</div><section class="board">'+STAGES.map(function(s){var a=by(s[0]);return '<div class="col'+(S.col===s[0]?" on":"")+'" data-drop="'+s[0]+'"><h2>'+s[1]+'<span>'+a.length+(sum(a)?" · "+money(sum(a)):"")+'</span></h2>'+(a.map(card).join("")||'<p class="none">'+(S.q?"No matches":s[0]==="paid"?"Paid jobs from the last month show here":"Nothing here")+'</p>')+'</div>'}).join("")+'</section>'+(lost.length?'<div class="lost"><button type="button" data-lost>'+(S.lost?"Hide":"Show")+' '+lost.length+' lost</button></div>'+(S.lost?'<div class="list">'+lost.map(function(r){return row(r,E(when(r.stage_at,{month:"short",day:"numeric"})),E(r.lost_reason||""))}).join("")+'</div>':""):"");
  }
  function find(){return '<input class="in-q" id="q" type="search" placeholder="Search name, phone or area" aria-label="Search" value="'+E(S.q)+'">'}
  function row(r,a,d){return '<button type="button" class="row" data-id="'+r.id+'"><span><b>'+a+'</b></span><span><b>'+E(r.name||"No name")+'</b><small>'+E(phone(r.phone))+'</small></span><span>'+E(r.item||"")+'<small>'+E((r.services||[]).join(", "))+'</small></span><span>'+(d!=null?d:E(r.address||r.area||"")+(r.worker?'<small>'+E(r.worker)+'</small>':''))+'</span><span class="n">'+(r.price?money(r.price):"")+'</span></button>'}
  function sched(){
    var today=dayKey(Date.now()),A=S.rows.filter(function(r){return r.scheduled_at&&r.stage!=="lost"&&r.stage!=="paid"&&r.stage!=="done"&&hit(r)}).sort(function(a,b){return new Date(a.scheduled_at)-new Date(b.scheduled_at)}),no=S.rows.filter(function(r){return r.stage==="booked"&&!r.scheduled_at&&hit(r)}),g={},K=[];
    A.forEach(function(r){var k=dayKey(r.scheduled_at);if(!g[k]){g[k]=[];K.push(k)}g[k].push(r)});
    var nm=function(k){var d=new Date(k+"T12:00"),t=d.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});return k===today?"Today, "+t:k<today?t+" (still open)":t};
    return '<div class="bar"><h1>Schedule</h1>'+find()+'</div>'+(no.length?'<section class="day"><h2>Booked, no date yet</h2><div class="list">'+no.map(function(r){return row(r,"Set a time")}).join("")+'</div></section>':"")+(K.map(function(k){return '<section class="day"><h2>'+nm(k)+'</h2><div class="list">'+g[k].map(function(r){return row(r,E(when(r.scheduled_at,{hour:"numeric",minute:"2-digit"})))}).join("")+'</div></section>'}).join("")||(no.length?"":'<div class="empty"><h2>'+(S.q?"No matches":"Nothing scheduled")+'</h2><p>'+(S.q?"Try a different search.":"Open a lead and set a date and time. It shows up here by day.")+'</p></div>'));
  }
  function people(){
    var m=new Map();S.rows.forEach(function(r){var k=digits(r.phone)||String(r.email||"").toLowerCase()||"id"+r.id;if(!m.has(k))m.set(k,[]);m.get(k).push(r)});
    return Array.from(m.entries()).map(function(x){var a=x[1].sort(function(p,q){return new Date(q.created_at)-new Date(p.created_at)}),pd=a.filter(function(r){return r.stage==="paid"}),dn=a.filter(function(r){return r.stage==="paid"||r.stage==="done"});return {k:x[0],r:a[0],all:a,spent:sum(pd),jobs:dn.length,last:dn.map(function(r){return r.scheduled_at||r.stage_at}).sort().pop()}});
  }
  function cust(){
    var P=people().filter(function(p){return p.all.some(hit)}).sort(function(a,b){return b.spent-a.spent||new Date(b.r.created_at)-new Date(a.r.created_at)});
    return '<div class="bar"><h1>Customers</h1>'+find()+'</div>'+(P.length?'<div class="list"><div class="row head"><span>Last job</span><span>Customer</span><span>'+E(ITEM)+'</span><span>Jobs done</span><span class="n">Paid</span></div>'+P.map(function(p){var v=Array.from(new Set(p.all.map(function(r){return r.item}).filter(Boolean)));return '<button type="button" class="row" data-id="'+p.r.id+'"><span>'+(p.last?E(when(p.last,{month:"short",day:"numeric",year:"numeric"})):"Not yet")+'</span><span><b>'+E(p.r.name||"No name")+'</b><small>'+E(phone(p.r.phone)||p.r.email||"")+'</small></span><span>'+E(v.join(", ")||"")+'</span><span>'+p.jobs+(p.jobs===1?" job":" jobs")+'</span><span class="n">'+money(p.spent)+'</span></button>'}).join("")+'</div>':'<div class="empty"><h2>'+(S.q?"No matches":"No customers yet")+'</h2><p>'+(S.q?"Try a different search.":"Everyone you add as a lead shows up here with their jobs and what they\'ve paid.")+'</p></div>');
  }
  function draw(){
    document.querySelectorAll(".nav button").forEach(function(b){if(b.dataset.view===S.view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
    var m=$("#app"),f=document.activeElement&&document.activeElement.id==="q",pos=f?document.activeElement.selectionStart:0;
    if(!S.rows){m.innerHTML='<div class="boot">'+(S.err?'<div class="empty"><h2>Couldn\'t load your leads</h2><p>'+E(S.err)+'</p><button class="btn" type="button" data-retry>Try again</button></div>':"Loading")+'</div>';return}
    m.innerHTML=S.view==="sched"?sched():S.view==="cust"?cust():pipe();
    if(f){var q=$("#q");if(q){q.focus();q.setSelectionRange(pos,pos)}}
  }

  /* ---- Data ---- */
  async function load(){
    var r=await db.from("biz_leads").select("*").eq("business",S.biz).order("created_at",{ascending:false}).limit(5000);
    if(r.error){S.err="Check your connection.";if(!S.rows)draw();else toast("Couldn't refresh");return}
    S.err="";S.rows=r.data;draw();
  }
  async function save(id,v){
    var r=id?await db.from("biz_leads").update(v).eq("id",id).select():await db.from("biz_leads").insert(Object.assign({business:S.biz},v)).select();
    if(r.error||!r.data.length){toast("That didn't save. Check your connection and try again.");return null}
    var n=r.data[0],i=S.rows.findIndex(function(x){return x.id===n.id});if(i>-1)S.rows[i]=n;else S.rows.unshift(n);draw();return n;
  }
  async function move(id,k){
    var r=S.rows.find(function(x){return x.id===id});if(!r||r.stage===k)return;
    var why=null;if(k==="lost"){why=prompt("Why was it lost? (optional)");if(why===null)return}
    var n=await save(id,k==="lost"?{stage:k,lost_reason:why.trim()||null}:{stage:k});if(n)toast((n.name||"Lead")+" moved to "+SN[k]);return n;
  }

  /* ---- Lead sheet ---- */
  var base="",ret=null;
  function snap(){var f=$("#lf");return f?JSON.stringify(vals()):""}
  function sheet(r){
    ret=ret||document.activeElement;S.open=r;var d=digits(r.phone),tel=d.length===10?"+1"+d:"",i=STAGES.findIndex(function(s){return s[0]===r.stage}),dl=Array.from(new Set(S.rows.map(function(x){return x.worker}).filter(Boolean)));
    var hist=r.id?(people().find(function(p){return p.all.some(function(x){return x.id===r.id})})||{all:[]}).all.filter(function(x){return x.id!==r.id}):[];
    var sel=function(n,l,a,v,none){var o=a.slice();if(v&&o.indexOf(v)<0)o.push(v);return '<label class="f">'+l+'<select name="'+n+'"><option value="">'+none+'</option>'+o.map(function(x){return '<option'+(x===v?" selected":"")+'>'+E(x)+'</option>'}).join("")+'</select></label>'};
    var inp=function(n,l,v,x,w){return '<label class="f'+(w?" w":"")+'">'+l+'<input name="'+n+'" value="'+E(v)+'" '+(x||"")+'></label>'};
    $("#sheet").innerHTML='<div class="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="'+(r.id?"Lead":"New lead")+'"><header><h2>'+E(r.id?r.name||phone(r.phone)||"No name":"New lead")+'</h2><button class="btn line" type="button" data-close>Close</button></header><div class="body">'
      +(r.id?'<div class="act">'+(tel?'<a class="btn" href="tel:'+tel+'">Call</a><a class="btn line" href="sms:'+tel+'">Text</a>':"")+(r.address?'<a class="btn line" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.address+(r.area?", "+r.area:""))+'">Directions</a>':"")+'<button class="btn line" type="button" data-again>Book again</button></div><div class="steps" role="group" aria-label="Stage">'+STAGES.map(function(s,n){return '<button type="button" data-st="'+s[0]+'" class="'+(i>n?"past":"")+'" aria-pressed="'+(r.stage===s[0])+'">'+s[1]+'</button>'}).join("")+'</div>'+(r.stage==="lost"?'<p class="warn">Lost'+(r.lost_reason?": "+E(r.lost_reason):"")+'. Tap a stage to reopen it.</p>':""):"")
      +'<form id="lf" class="g">'+inp("name","Name",r.name,'autocomplete="off" maxlength="120"')+inp("phone","Phone",phone(r.phone),'type="tel" autocomplete="off" maxlength="30"')+inp("itm",E(ITEM),r.item,'placeholder="'+E(HINT)+'" autocomplete="off" maxlength="160"',1)
      +(SERV.length?'<fieldset class="w"><legend>Services</legend><div class="sv">'+SERV.map(function(x,n){return '<input type="checkbox" name="sv" id="sv'+n+'" value="'+E(x)+'"'+((r.services||[]).indexOf(x)>-1?" checked":"")+'><label for="sv'+n+'">'+E(x)+'</label>'}).join("")+'</div></fieldset>':"")
      +inp("price","Price",r.price==null?"":+r.price,'type="number" min="0" step="1" inputmode="decimal" placeholder="$"')+inp("scheduled_at","Date and time",local(r.scheduled_at),'type="datetime-local"')
      +inp("address","Address",r.address,'autocomplete="off" maxlength="240"',1)+(AREAS.length?sel("area","Area",AREAS,r.area,"Pick an area"):inp("area","Area",r.area,'autocomplete="off" maxlength="80"'))+inp("worker",E(WORKER),r.worker,'list="dls" autocomplete="off" maxlength="80"')+'<datalist id="dls">'+dl.map(function(x){return '<option value="'+E(x)+'">'}).join("")+'</datalist>'
      +sel("source","How they found you",SRC,r.source,"Not set")+inp("email","Email",r.email,'type="email" autocomplete="off" maxlength="200"')+'</form>'
      +(r.id?'<section><h3>Notes</h3><form class="note" id="nf"><input id="nt" placeholder="Add a note" aria-label="Add a note" autocomplete="off" maxlength="2000"><button class="btn line">Add</button></form><div class="log" style="margin-top:12px">'+(r.notes||[]).slice().reverse().map(function(n){return '<p>'+E(n.t)+'<small>'+E(n.by||"")+' '+E(when(n.at))+'</small></p>'}).join("")+'</div></section>':"")
      +(hist.length?'<section><h3>Other jobs</h3><div class="list">'+hist.map(function(x){return row(x,E(when(x.scheduled_at||x.created_at,{month:"short",day:"numeric"})),SN[x.stage])}).join("")+'</div></section>':"")
      +'</div><footer>'+(r.id?'<button class="btn bad" type="button" data-del>Delete</button>'+(r.stage!=="lost"&&r.stage!=="paid"?'<button class="btn line" type="button" data-st="lost">Mark lost</button>':""):'<span style="margin-right:auto"></span>')+'<button class="btn" type="button" data-save>'+(r.id?"Save":"Add lead")+'</button></footer></div></div>';
    document.documentElement.style.overflow="hidden";base=snap();
    var n=r.id?$(".sheet [data-close]"):$('#lf [name=name]');if(n)n.focus();
  }
  function vals(){
    var f=$("#lf"),v=function(n){return f.elements[n].value.trim()||null},p=v("price"),t=v("scheduled_at");
    return {name:v("name")||"",phone:v("phone"),email:v("email"),item:v("itm"),address:v("address"),area:v("area"),worker:v("worker"),source:v("source"),price:p===null||!(+p>=0)?null:+p,scheduled_at:t?new Date(t).toISOString():null,services:Array.from(f.querySelectorAll("[name=sv]:checked")).map(function(x){return x.value})};
  }
  function close(force){if(!S.open)return true;if(!force&&snap()!==base&&!confirm("Close without saving your changes?"))return false;S.open=null;$("#sheet").innerHTML="";document.documentElement.style.overflow="";if(ret&&ret.isConnected)ret.focus();ret=null;return true}
  async function commit(extra){
    var r=S.open,v=vals();if(!v.name&&!v.phone){toast("Add a name or a phone number");$("#lf [name=name]").focus();return null}
    if(!r.id){v.stage=v.scheduled_at?"booked":v.price?"quoted":"new"}
    else if(v.scheduled_at&&!r.scheduled_at&&(r.stage==="new"||r.stage==="quoted"))v.stage="booked";
    return save(r.id,Object.assign(v,extra||{}));
  }
  var busy=false;
  async function once(fn){if(busy)return;busy=true;try{await fn()}finally{busy=false}}
  document.addEventListener("click",function(e){
    var t=e.target,b=t.closest("button,a");
    var ac=$(".acct");if(ac&&ac.open&&!t.closest(".acct"))ac.open=false;
    if(t.classList.contains("scrim")){close();return}
    if(!b)return;var d=b.dataset;
    if(d.view){S.view=d.view;S.q="";draw();window.scrollTo(0,0)}
    else if("new" in d)sheet({services:[],stage:"new",notes:[]});
    else if(d.col){S.col=d.col;draw()}
    else if("lost" in d){S.lost=!S.lost;draw()}
    else if("retry" in d)load();
    else if("close" in d)close();
    else if("again" in d){var r=S.open;if(close())sheet({name:r.name,phone:r.phone,email:r.email,address:r.address,area:r.area,item:r.item,source:"Repeat customer",services:[],stage:"new",notes:[]})}
    else if("save" in d)once(async function(){var isNew=!S.open.id,n=await commit();if(n){close(true);toast(isNew?"Lead added":"Saved")}});
    else if(d.st)once(async function(){var k=d.st,ex={stage:k};if(k===S.open.stage)return;if(k==="lost"){var w=prompt("Why was it lost? (optional)");if(w===null)return;ex.lost_reason=w.trim()||null}var n=await commit(ex);if(n){if(k==="lost"){close(true)}else sheet(n);toast("Moved to "+SN[k])}});
    else if("del" in d){var r2=S.open;if(!confirm("Delete "+(r2.name||"this lead")+"? This can't be undone."))return;once(async function(){var x=await db.from("biz_leads").delete().eq("id",r2.id).select("id");if(x.error||!x.data.length)return toast("Couldn't delete it");S.rows=S.rows.filter(function(y){return y.id!==r2.id});close(true);draw();toast("Deleted")})}
    else if(b.id==="out")db.auth.signOut().then(function(){try{sessionStorage.clear()}catch(x){}location.replace("/login.html")});
    else if(b.id==="switch"||"switch" in d)location.href="/login.html";
    else if(d.id){var row_=S.rows.find(function(x){return x.id===d.id});if(row_&&(!S.open||close()))sheet(row_)}
  });
  document.addEventListener("submit",function(e){
    e.preventDefault();
    if(e.target.id==="lf")$("[data-save]").click();
    if(e.target.id==="nf"){var t=$("#nt").value.trim();if(!t)return;once(async function(){var r=S.open,cur=S.rows.find(function(x){return x.id===r.id})||r,n=await commit({notes:(cur.notes||[]).concat([{t:t,at:new Date().toISOString(),by:S.home.name||S.email.split("@")[0]}])});if(n){sheet(n);$("#nt").focus()}})}
    if(e.target.id==="pf"){var p=$("#np");if(p.value.length<8)return toast("Use 8 or more characters");db.auth.updateUser({password:p.value}).then(function(r){if(r.error)return toast("Couldn't change it: "+r.error.message);p.value="";toast("Password changed")})}
  });
  document.addEventListener("input",function(e){if(e.target.id==="q"){S.q=e.target.value;draw()}});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")close();
    if(e.key==="Tab"&&S.open){var a=Array.from(document.querySelectorAll(".sheet button,.sheet a,.sheet input,.sheet select")),f=a[0],l=a[a.length-1];if(e.shiftKey&&document.activeElement===f){e.preventDefault();l.focus()}else if(!e.shiftKey&&document.activeElement===l){e.preventDefault();f.focus()}}});
  var dr=null;
  document.addEventListener("dragstart",function(e){var c=e.target.closest&&e.target.closest(".card");if(c){dr=c.dataset.id;c.classList.add("drag");e.dataTransfer.setData("text/plain",dr)}});
  document.addEventListener("dragend",function(e){dr=null;document.querySelectorAll(".drag,.over").forEach(function(x){x.classList.remove("drag","over")})});
  document.addEventListener("dragover",function(e){var c=dr&&e.target.closest&&e.target.closest("[data-drop]");document.querySelectorAll(".over").forEach(function(x){if(x!==c)x.classList.remove("over")});if(c){e.preventDefault();c.classList.add("over")}});
  document.addEventListener("drop",function(e){var c=dr&&e.target.closest("[data-drop]");if(c){e.preventDefault();move(dr,c.dataset.drop)}});

  /* ---- Start ---- */
  (async function(){
    var s=(await db.auth.getSession()).data.session;
    if(!s){location.replace("/login.html?next="+encodeURIComponent("/crm.html"+location.search));return}
    var h=await db.rpc("my_home");if(h.error){S.err="Check your connection.";draw();return}
    var home=h.data.home,ask=new URLSearchParams(location.search).get("b");
    if(home==="yuzu"||home==="none"||(home==="all"&&!ask)){location.replace("/login.html");return}
    S.biz=home==="all"?ask:home;
    var bz=await db.from("businesses").select("id,name,short,settings").eq("id",S.biz).maybeSingle();
    if(bz.error){S.err="Check your connection.";draw();return}
    if(!bz.data){location.replace("/login.html");return}
    var st=bz.data.settings||{};SERV=st.services||[];AREAS=st.areas||[];SRC=st.sources||["Referral","Website","Other"];ITEM=st.item_label||ITEM;HINT=st.item_hint||"";WORKER=st.worker_label||WORKER;
    document.title=bz.data.name+" \u00b7 Twister";$("#bn").textContent=bz.data.name;
    S.home=h.data;S.email=s.user.email;
    $("#who").innerHTML=E(h.data.label);
    $("#menu").innerHTML='<p>'+E(s.user.email)+'<br>'+E(h.data.label)+'</p>'+(h.data.home==="all"?'<button class="btn line sw" type="button" data-switch>Switch business</button>':'')+'<form id="pf" style="display:grid;gap:8px"><label class="f">New password<input id="np" type="password" autocomplete="new-password"></label><button class="btn line">Change password</button></form><button class="btn line" type="button" id="out">Sign out</button>';
    if(h.data.home==="all")$("#switch").hidden=false;
    $("#hdr").hidden=false;await load();
    var tm;db.channel("biz-"+S.biz).on("postgres_changes",{event:"*",schema:"public",table:"biz_leads",filter:"business=eq."+S.biz},function(){clearTimeout(tm);tm=setTimeout(load,400)}).subscribe();
    document.addEventListener("visibilitychange",function(){if(!document.hidden)load()});
  })();
})();
