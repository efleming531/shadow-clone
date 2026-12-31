/* ---------- bizcrm.js: the Twister CRM for client businesses (Dec 30 2026) ----------
   Page: crm.html. Marketing, Ops and Retention pipelines, Deals, Contacts, Imported, Schedule, Team (weekly availability), SOP Vault, Knowledge graph and Settings (connector, account and logins, onboarding), with the tabs down the left side. Leads come from one table (biz_leads), fenced per business by the database.
   One build for every client: the business name, services, areas, lead sources and field names come from that business's
   row in "businesses" (settings). Motion Mobile Detailing is the first. None of the Yuzu CRM's code runs here.
   Omni Admins open a business with crm.html?b=<id>; everyone else gets their own.
   Same layout as the Yuzu CRM: the side menu holds the areas (Pipeline, Schedule, Graph, Settings) and the Pipeline area's pages run
   across the top as tabs: Marketing, Ops, Retention, Deals, Contacts, Imported. A lead sits in one stage at a time, and the stage decides which pipeline it shows on:
     Marketing: New lead, Contacted, Quoted, Lost.   Ops: Booked, Done (balance due), Paid.   Retention: Cancelled, Reaching out, Saved, Refunded.
   Imported contacts (imported = true, brought in from a CSV file) stay off the boards, Contacts, Deals, Schedule and the graph until someone moves them into Marketing. */
(function(){
  var C=window.YUZU_CONFIG,db=window.supabase.createClient(C.supabaseUrl,C.supabaseAnonKey);
  var $=function(s,r){return (r||document).querySelector(s)};
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var PIPES={mkt:{n:"Marketing",st:[["new","New lead"],["contacted","Contacted"],["quoted","Quoted"],["lost","Lost"]]},ops:{n:"Ops",st:[["booked","Booked"],["done","Done"],["paid","Paid"]]},ret:{n:"Retention",st:[["cancelled","Cancelled"],["reaching","Reaching out"],["saved","Saved"],["refunded","Refunded"]]}},PK=["mkt","ops","ret"];
  var STAGES=[],SN={},SP={};PK.forEach(function(k){PIPES[k].st.forEach(function(s){STAGES.push(s);SN[s[0]]=s[1];SP[s[0]]=k})});
  var OLD={lost:1,paid:1,refunded:1},OPEN={new:1,contacted:1,quoted:1,booked:1};
  var SERV=[],AREAS=[],SRC=[],ITEM="Item",HINT="",WORKER="Assigned to";
  var S={biz:"",rows:null,view:"mkt",cols:{mkt:"new",ops:"booked",ret:"cancelled"},q:"",lost:false,open:null,home:null,email:"",err:"",name:"",short:"",team:null};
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
  var GROUP=[["mkt","Marketing"],["ops","Ops"],["ret","Retention"],["deals","Deals"],["cust","Contacts"],["imp","Imported"]],inPipe=function(v){return GROUP.some(function(g){return g[0]===v})};
  function subnav(){var n=(S.rows||[]).filter(function(r){return r.imported}).length;return '<nav class="subtabs" aria-label="Pipeline pages">'+GROUP.map(function(g){return '<button type="button" data-view="'+g[0]+'"'+(S.view===g[0]?' aria-current="page"':'')+'>'+g[1]+(g[0]==="imp"&&n?'<span>'+n+'</span>':'')+'</button>'}).join("")+'</nav>'}
  var live=function(){return (S.rows||[]).filter(function(r){return !r.imported})};
  var tile=function(b,s){return '<div><b>'+b+'</b><span>'+s+'</span></div>'},pl=function(n,w){return n+" "+w+(n===1?"":"s")};
  function stats(p){
    var R=live(),now=new Date(),end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+7),mon=function(t){var d=new Date(t);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()};
    var wk=R.filter(function(r){return r.stage==="booked"&&r.scheduled_at&&new Date(r.scheduled_at)<end&&dayKey(r.scheduled_at)>=dayKey(now)});
    var qt=R.filter(function(r){return r.stage==="quoted"}),due=R.filter(function(r){return r.stage==="done"}),pd=R.filter(function(r){return r.stage==="paid"&&r.paid_at&&mon(r.paid_at)});
    var at=function(k){return R.filter(function(r){return r.stage===k})},bk=at("booked"),mo=now.toLocaleString("en-US",{month:"long"}),h;
    if(p==="mkt")h=tile(at("new").length,"New leads to reach")+tile(at("contacted").length,"Contacted, no quote yet")+tile(money(sum(qt)),"Waiting on "+pl(qt.length,"quote"))+tile(at("lost").filter(function(r){return mon(r.stage_at)}).length,"Lost in "+mo);
    else if(p==="ret")h=tile(at("cancelled").length,"Cancelled, not contacted yet")+tile(at("reaching").length,"Being worked")+tile(money(sum(at("saved"))),pl(at("saved").length,"job")+" saved")+tile(money(sum(at("refunded"))),pl(at("refunded").length,"refund"));
    else if(p==="deals")h=tile(money(sum(qt)),pl(qt.length,"open quote"))+tile(money(sum(bk)),pl(bk.length,"job")+" booked")+tile(money(sum(due)),"Balance due")+tile(money(sum(pd)),"Paid in "+mo);
    else h=tile(wk.length,"Jobs in the next 7 days")+tile(money(sum(bk)),pl(bk.length,"job")+" booked")+tile(money(sum(due)),"Balance due")+tile(money(sum(pd)),"Paid in "+mo);
    return '<section class="stats" aria-label="Right now">'+h+'</section>';
  }
  function sub(r){
    if(r.scheduled_at&&OPEN[r.stage]){var late=new Date(r.scheduled_at)<Date.now()-36e5*6;return '<span class="'+(late?"late":"when")+'">'+(late?"Was ":"")+E(when(r.scheduled_at))+'</span>'}
    if(r.stage==="booked")return '<span class="late">No date set</span>';
    var d=days(r.stage_at);if(r.stage==="done")return '<span class="late">Balance due</span>';
    if(OLD[r.stage]||r.stage==="saved")return '<span>'+E(when(r.paid_at||r.stage_at,{month:"short",day:"numeric"}))+'</span>';
    return '<span'+(d>=2?' class="late"':'')+'>'+(d<1?"Today":d===1?"1 day waiting":d+" days waiting")+'</span>';
  }
  function card(r){return '<button type="button" class="card" draggable="true" data-id="'+r.id+'"><span class="t"><b>'+E(r.name||phone(r.phone)||"No name")+'</b>'+(r.price?'<i>'+money(r.price)+'</i>':'')+'</span>'+(r.item?'<span>'+E(r.item)+'</span>':'')+((r.services||[]).length?'<span>'+E(r.services.join(", "))+'</span>':'')+'<span class="m">'+sub(r)+(r.area?'<span>'+E(r.area)+'</span>':'')+'</span></button>'}
  function order(k){return function(a,b){return k==="booked"?new Date(a.scheduled_at||0)-new Date(b.scheduled_at||0):new Date(b.stage_at)-new Date(a.stage_at)}}
  function pipe(p){
    var P=PIPES[p],on=S.cols[p],L=live().filter(hit),by=function(k){return L.filter(function(r){return r.stage===k&&(!OLD[k]||S.q||days(r.stage_at)<31)}).sort(order(k))};
    var none=function(k){return S.q?"No matches":k==="new"&&!live().length?"No leads yet. Press New lead to add your first one.":OLD[k]?SN[k]+" in the last month show here":k==="booked"?"Jobs land here once they have a date":k==="cancelled"?"Cancelled jobs land here":"Nothing here yet"};
    return stats(p)+'<div class="bar"><h1>'+P.n+'</h1>'+find()+'</div><div class="pick" role="group" aria-label="Stage">'+P.st.map(function(s){return '<button type="button" data-col="'+s[0]+'" aria-pressed="'+(on===s[0])+'">'+s[1]+' '+by(s[0]).length+'</button>'}).join("")+'</div><section class="board" style="--n:'+P.st.length+'">'+P.st.map(function(s){var a=by(s[0]);return '<div class="col'+(on===s[0]?" on":"")+'" data-drop="'+s[0]+'"><h2>'+s[1]+'<span>'+a.length+(sum(a)?" \u00b7 "+money(sum(a)):"")+'</span></h2>'+(a.map(card).join("")||'<p class="none">'+none(s[0])+'</p>')+'</div>'}).join("")+'</section>';
  }
  function find(){return '<input class="in-q" id="q" type="search" placeholder="Search name, phone or area" aria-label="Search" value="'+E(S.q)+'">'}
  function row(r,a,d){return '<button type="button" class="row" data-id="'+r.id+'"><span><b>'+a+'</b></span><span><b>'+E(r.name||"No name")+'</b><small>'+E(phone(r.phone))+'</small></span><span>'+E(r.item||"")+'<small>'+E((r.services||[]).join(", "))+'</small></span><span>'+(d!=null?d:E(r.address||r.area||"")+(r.worker?'<small>'+E(r.worker)+'</small>':''))+'</span><span class="n">'+(r.price?money(r.price):"")+'</span></button>'}
  function sched(){
    var today=dayKey(Date.now()),A=live().filter(function(r){return r.scheduled_at&&OPEN[r.stage]&&hit(r)}).sort(function(a,b){return new Date(a.scheduled_at)-new Date(b.scheduled_at)}),no=live().filter(function(r){return r.stage==="booked"&&!r.scheduled_at&&hit(r)}),g={},K=[];
    A.forEach(function(r){var k=dayKey(r.scheduled_at);if(!g[k]){g[k]=[];K.push(k)}g[k].push(r)});
    var nm=function(k){var d=new Date(k+"T12:00"),t=d.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});return k===today?"Today, "+t:k<today?t+" (still open)":t};
    return '<div class="bar"><h1>Schedule</h1>'+find()+'</div>'+(no.length?'<section class="day"><h2>Booked, no date yet</h2><div class="list">'+no.map(function(r){return row(r,"Set a time")}).join("")+'</div></section>':"")+(K.map(function(k){return '<section class="day"><h2>'+nm(k)+'</h2><div class="list">'+g[k].map(function(r){return row(r,E(when(r.scheduled_at,{hour:"numeric",minute:"2-digit"})))}).join("")+'</div></section>'}).join("")||(no.length?"":'<div class="empty"><h2>'+(S.q?"No matches":"Nothing scheduled")+'</h2><p>'+(S.q?"Try a different search.":"Open a lead and set a date and time. It shows up here by day.")+'</p></div>'));
  }
  function people(){
    var m=new Map();live().forEach(function(r){var k=digits(r.phone)||String(r.email||"").toLowerCase()||"id"+r.id;if(!m.has(k))m.set(k,[]);m.get(k).push(r)});
    return Array.from(m.entries()).map(function(x){var a=x[1].sort(function(p,q){return new Date(q.created_at)-new Date(p.created_at)}),pd=a.filter(function(r){return r.stage==="paid"}),dn=a.filter(function(r){return r.stage==="paid"||r.stage==="done"});return {k:x[0],r:a[0],all:a,spent:sum(pd),jobs:dn.length,last:dn.map(function(r){return r.scheduled_at||r.stage_at}).sort().pop()}});
  }
  function cust(){
    var P=people().filter(function(p){return p.all.some(hit)}).sort(function(a,b){return b.spent-a.spent||new Date(b.r.created_at)-new Date(a.r.created_at)});
    return '<div class="bar"><h1>Contacts</h1>'+find()+'</div>'+(P.length?'<div class="list"><div class="row head"><span>Last job</span><span>Contact</span><span>'+E(ITEM)+'</span><span>Jobs done</span><span class="n">Paid</span></div>'+P.map(function(p){var v=Array.from(new Set(p.all.map(function(r){return r.item}).filter(Boolean)));return '<button type="button" class="row" data-id="'+p.r.id+'"><span>'+(p.last?E(when(p.last,{month:"short",day:"numeric",year:"numeric"})):"Not yet")+'</span><span><b>'+E(p.r.name||"No name")+'</b><small>'+E(phone(p.r.phone)||p.r.email||"")+'</small></span><span>'+E(v.join(", ")||"")+'</span><span>'+p.jobs+(p.jobs===1?" job":" jobs")+'</span><span class="n">'+money(p.spent)+'</span></button>'}).join("")+'</div>':'<div class="empty"><h2>'+(S.q?"No matches":"No contacts yet")+'</h2><p>'+(S.q?"Try a different search.":"Everyone you add as a lead shows up here with their jobs and what they\'ve paid.")+'</p></div>');
  }
  /* Deals: the money. What needs attention, where revenue comes from, and every lead with a price on it. */
  function deals(){
    var R=live(),L=R.filter(hit),now=Date.now(),need=[];
    L.forEach(function(r){var w=r.stage==="booked"&&!r.scheduled_at?"Booked, no date set":r.stage==="booked"&&new Date(r.scheduled_at)<now-36e5*6?"Job date passed, still open":r.stage==="done"?"Done, balance due":r.stage==="quoted"&&days(r.stage_at)>=3?"Quote waiting "+days(r.stage_at)+" days":r.stage==="quoted"&&!r.price?"Quoted, no price entered":"";if(w)need.push([r,w])});
    var won=R.filter(function(r){return r.stage==="booked"||r.stage==="done"||r.stage==="paid"}),grp=function(a,val){var m={};a.forEach(function(r){var k=r.source||"Not set";m[k]=(m[k]||0)+val(r)});return Object.keys(m).map(function(k){return [k,m[k]]}).filter(function(x){return x[1]>0}).sort(function(x,y){return y[1]-x[1]})};
    var bars=function(g,f){var mx=g.length?g[0][1]:0;return g.length?'<div class="hb">'+g.map(function(x){return '<div><span>'+E(x[0])+'</span><i><u style="width:'+Math.max(2,Math.round(x[1]/mx*100))+'%"></u></i><b>'+f(x[1])+'</b></div>'}).join("")+'</div>':'<p class="none">Nothing to show yet.</p>'};
    var all=L.filter(function(r){return r.price}).sort(function(a,b){return new Date(b.stage_at)-new Date(a.stage_at)});
    return stats("deals")+'<div class="bar"><h1>Deals</h1>'+find()+'</div>'
      +'<section class="day"><h2>Needs attention</h2>'+(need.length?'<div class="list">'+need.map(function(x){return row(x[0],E(SN[x[0].stage]),E(x[1]))}).join("")+'</div>':'<p class="none">'+(S.q?"No matches.":"Nothing is stuck. Jobs with no date, unpaid balances and quotes waiting 3 or more days show here.")+'</p>')+'</section>'
      +'<section class="two"><div class="day"><h2>Revenue by lead source</h2>'+bars(grp(won,function(r){return +r.price||0}),money)+'<p class="hintp">Booked, done and paid jobs.</p></div><div class="day"><h2>Leads by source</h2>'+bars(grp(R,function(){return 1}),function(n){return n})+'</div></section>'
      +'<section class="day"><h2>All deals</h2>'+(all.length?'<div class="list">'+all.map(function(r){return row(r,E(SN[r.stage]))}).join("")+'</div>':'<p class="none">'+(S.q?"No matches.":"Leads show here once they have a price.")+'</p>')+'</section>';
  }
  /* Imported: contacts brought in from a list. They wait here, off the boards, until someone moves one into Marketing. */
  function imported(){
    var I=(S.rows||[]).filter(function(r){return r.imported}),L=I.filter(hit);
    return '<div class="bar"><h1>Imported</h1>'+find()+'<label class="btn line" for="impf">Import a list</label><input id="impf" type="file" accept=".csv,text/csv" hidden></div>'
      +(I.length?'<p class="hintp">'+pl(I.length,"imported contact")+'. They stay off the boards, Contacts and Deals. Open one and press Move to Marketing to start working it.</p>'+(L.length?'<div class="list"><div class="row head"><span>Added</span><span>Contact</span><span>'+E(ITEM)+'</span><span>Address</span><span class="n"></span></div>'+L.slice(0,500).map(function(r){return row(r,E(when(r.created_at,{month:"short",day:"numeric",year:"numeric"})))}).join("")+'</div>'+(L.length>500?'<p class="hintp">Showing the first 500. Search to find the rest.</p>':""):'<div class="empty"><h2>No matches</h2><p>Try a different search.</p></div>')
        :'<div class="empty"><h2>No imported contacts</h2><p>Bring in a customer list as a CSV file (a spreadsheet saved as CSV). Columns it reads: name, phone, email, address, city, '+E(ITEM.toLowerCase())+'.</p><label class="btn" for="impf">Import a list</label></div>');
  }
  function csv(s){var out=[],row=[],c="",q=false,i=0,ch;s=s.replace(/^\ufeff/,"");for(;i<s.length;i++){ch=s[i];if(q){if(ch==='"'){if(s[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"')q=true;else if(ch===",") {row.push(c);c=""}else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&s[i+1]==="\n")i++;row.push(c);c="";out.push(row);row=[]}else c+=ch}if(c||row.length){row.push(c);out.push(row)}return out.filter(function(r){return r.some(function(x){return x.trim()})})}
  async function importFile(f){
    if(!f)return;if(f.size>5e6)return toast("That file is too big. Keep it under 5 MB.");
    var rows=csv(await f.text());if(rows.length<2)return toast("That file has no rows to import");
    var H=rows[0].map(function(h){return h.trim().toLowerCase()}),col=function(re){return H.findIndex(function(h){return re.test(h)})};
    var c={name:col(/^(full ?name|name|customer|contact)/),first:col(/^first/),last:col(/^last/),phone:col(/phone|mobile|cell/),email:col(/e-?mail/),address:col(/address|street/),area:col(/city|town|area/),item:col(new RegExp("vehicle|item|"+ITEM.toLowerCase().replace(/[^a-z ]/g,"")))};
    if(c.name<0&&c.first<0&&c.phone<0&&c.email<0)return toast("Couldn't find a name, phone or email column in the first row");
    var have=new Set(S.rows.map(function(r){return digits(r.phone)||String(r.email||"").toLowerCase()}).filter(Boolean)),g=function(r,i,n){return i<0?null:(String(r[i]||"").trim().slice(0,n)||null)},add=[],skip=0;
    rows.slice(1).forEach(function(r){var nm=g(r,c.name,120)||[g(r,c.first,60),g(r,c.last,60)].filter(Boolean).join(" "),ph=g(r,c.phone,30),em=g(r,c.email,200),k=digits(ph)||String(em||"").toLowerCase();
      if(!nm&&!ph&&!em)return;if(k&&have.has(k)){skip++;return}if(k)have.add(k);
      add.push({business:S.biz,imported:true,stage:"new",source:"Imported",name:nm||"",phone:ph,email:em,address:g(r,c.address,240),area:g(r,c.area,80),item:g(r,c.item,160)})});
    if(!add.length)return toast(skip?"Everyone in that file is already in the CRM":"No contacts found in that file");
    if(add.length>5000)return toast("That's "+add.length+" contacts. Import 5,000 or fewer at a time.");
    if(!confirm("Import "+pl(add.length,"contact")+" from "+f.name+"?"+(skip?" "+skip+" already in the CRM will be skipped.":"")))return;
    var done=0;for(var i=0;i<add.length;i+=500){var x=await db.from("biz_leads").insert(add.slice(i,i+500)).select("id");if(x.error){toast(done?"Imported "+done+", then it stopped. Check your connection and import the file again; the ones already in are skipped.":"That didn't import. Check your connection and try again.");await load();return}done+=x.data.length}
    await load();toast("Imported "+pl(done,"contact"));
  }
  function draw(quiet){
    document.querySelectorAll(".nav button").forEach(function(b){if(b.dataset.area==="pipe"?inPipe(S.view):b.dataset.view===S.view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
    if(inPipe(S.view))S.lastPipe=S.view;
    var m=$("#app"),ae=document.activeElement,f=ae&&ae.id==="q";
    if(quiet&&S.view==="settings"&&ST.tab==="onb"&&OB.draft)return;
    if(quiet&&S.view==="sops"&&ae&&m.contains(ae)&&ae.matches("input,textarea"))return;
    if(quiet&&S.view==="settings"&&ae&&m.contains(ae)&&ae.matches("input,select"))return;
    var pos=f?ae.selectionStart:0;
    if(!S.rows){m.innerHTML='<div class="boot">'+(S.err?'<div class="empty"><h2>Couldn\'t load your leads</h2><p>'+E(S.err)+'</p><button class="btn" type="button" data-retry>Try again</button></div>':"Loading")+'</div>';return}
    m.innerHTML=(inPipe(S.view)?subnav():"")+(S.view==="sched"?sched():S.view==="cust"?cust():S.view==="deals"?deals():S.view==="imp"?imported():S.view==="graph"?graph():S.view==="team"?board():S.view==="sops"?sops():S.view==="settings"?settings():pipe(PIPES[S.view]?S.view:"mkt"));
    if(S.view==="graph"&&$("#gc"))gKick();
    if(S.view==="settings"&&ST.tab==="onb")grow();
    if(f){var q=$("#q");if(q){q.focus();q.setSelectionRange(pos,pos)}}
  }

  /* ---- Knowledge graph (Dec 30 2026): the business in the middle, then its pipeline stages, services, areas, lead sources and
     team, with every lead tied to the ones it touches. 3D on a canvas, no library. Twister look: white canvas, black ink, the Twister logo in the middle with its swirl turning,
     and the groups laid out along one spiral arm drawn as a hairline.
     Drag spins it, scroll or pinch zooms, tap a dot to see what it connects to. The buttons under it reach everything by keyboard. ---- */
  var G={nodes:[],by:{},sel:null,hov:null,yaw:.6,pitch:.36,zoom:0,pts:{},down:null,moved:false,idle:0,loop:0,last:0,R:300};
  var fib=function(i,n){var y=n>1?1-2*(i+.5)/n:0,r=Math.sqrt(1-y*y),a=i*2.399963;return [Math.cos(a)*r,y,Math.sin(a)*r]};
  var SPIN=6.2832*1.15,spir=function(u){var rad=u<0?200*(1+u/.35):200+150*u,a=u*SPIN+.4;return [Math.cos(a)*rad,0,Math.sin(a)*rad]};
  function twLogo(x,cx,cy,r,ang,a,orb){if(!twLogo.t){twLogo.t=new Path2D("M310 862 272 1096 516 1010Z");twLogo.s=new Path2D("M421 678A179.5 179.5 0 0 0 780 678A134.5 134.5 0 0 0 511 678A89.5 89.5 0 0 0 690 678A44.75 44.75 0 0 0 600.5 678")}var k=r/343.5;x.save();x.globalAlpha=a;x.translate(cx,cy);x.scale(k,k);x.translate(-600.5,-677.5);x.fillStyle="#000";if(!orb)x.fill(twLogo.t);x.beginPath();x.arc(600.5,677.5,343.5,0,6.2832);x.fill();x.translate(600.5,677.5);x.rotate(ang);x.translate(-600.5,-677.5);x.strokeStyle="#fff";x.lineWidth=49;x.lineCap="round";x.stroke(twLogo.s);x.restore()}
  var calm=function(){try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}};
  function gBuild(){
    var nodes=[],by={},add=function(id,type,label,r){var n={id:id,type:type,label:label,r:r,adj:[],x:0,y:0,z:0};nodes.push(n);by[id]=n;return n},tie=function(a,b){a.adj.push(b);b.adj.push(a)};
    var root=add("root","root",S.name||"Business",12),uniq=function(a){return Array.from(new Set(a.filter(Boolean)))},R=live();
    // Only real data goes on the graph: a stage, service, area, source or person shows up once a lead uses it.
    var cats=[["stage","Pipeline",uniq(STAGES.map(function(s){return s[1]}).filter(function(n){return R.some(function(r){return SN[r.stage]===n})}))],
      ["serv","Services",uniq([].concat.apply([],R.map(function(r){return r.services||[]})))],
      ["area","Areas",uniq(R.map(function(r){return r.area}))],
      ["src","Lead sources",uniq(R.map(function(r){return r.source}))],
      ["team","Team",uniq(R.map(function(r){return r.worker}))]].filter(function(c){return c[2].length});
    cats.forEach(function(c,i){
      var sp=spir(cats.length>1?i/(cats.length-1):0),sm=Math.hypot(sp[0],sp[2])||1,d=[sp[0]/sm,0,sp[2]/sm],h=add("c:"+c[0],"cat",c[1],7);h.x=sp[0];h.y=0;h.z=sp[2];tie(root,h);
      var R2=64+c[2].length*4.5;
      c[2].forEach(function(v,j){var e=fib(j,c[2].length),n=add("v:"+c[0]+":"+v,"val",v,3.6);n.cat=c[0];n.x=h.x+(e[0]+d[0]*.9)*R2;n.y=h.y+(e[1]+d[1]*.6)*R2;n.z=h.z+(e[2]+d[2]*.9)*R2;tie(h,n)})});
    R.forEach(function(r,k){
      var n=add("l:"+r.id,"lead",r.name||phone(r.phone)||"No name",2.6),to=[["stage",SN[r.stage]],["area",r.area],["src",r.source],["team",r.worker]].concat((r.services||[]).map(function(s){return ["serv",s]}));
      n.ref=r;to.forEach(function(t){var v=t[1]&&by["v:"+t[0]+":"+t[1]];if(v)tie(n,v)});
      var a=n.adj.length?n.adj:[root],x=0,y=0,z=0;a.forEach(function(p){x+=p.x;y+=p.y;z+=p.z});x/=a.length;y/=a.length;z/=a.length;
      var m=Math.sqrt(x*x+y*y+z*z)||1,e=fib(k,R.length),far=m+110;n.x=x/m*far+e[0]*34;n.y=y/m*far+e[1]*34;n.z=z/m*far+e[2]*34});
    var mx=120;nodes.forEach(function(n){mx=Math.max(mx,Math.sqrt(n.x*n.x+n.y*n.y+n.z*n.z))});
    if(G.sel&&!by[G.sel])G.sel=null;G.hov=null;G.nodes=nodes;G.by=by;G.R=mx;return G;
  }
  function gLeads(n){return n.type==="lead"?[n]:n.type==="val"?n.adj.filter(function(a){return a.type==="lead"}):[]}
  function gPanel(){
    var n=G.sel&&G.by[G.sel];if(!n)return "";
    var kids=n.type==="lead"?n.adj:n.type==="val"?gLeads(n):n.adj.filter(function(a){return a.type!=="root"&&(n.type==="root"||a.type==="val")}),r=n.ref;
    return '<div class="gpop" role="dialog" aria-label="'+E(n.label)+'"><button class="gx" type="button" data-gclose aria-label="Close">\u00d7</button><h3>'+E(n.label)+'</h3>'
      +(r?'<p>'+E([SN[r.stage],r.item,r.price?money(r.price):""].filter(Boolean).join(" \u00b7 "))+'</p><button class="btn" type="button" data-id="'+E(r.id)+'">Open lead</button>':'<p>'+(n.type==="val"?kids.length+(kids.length===1?" lead":" leads"):n.type==="cat"?kids.length+" in "+E(n.label.toLowerCase()):pl(live().length,"lead"))+'</p>')
      +(kids.length?'<div class="gk">'+kids.slice(0,40).map(function(k){return '<button type="button" data-gn="'+E(k.id)+'">'+E(k.label)+'</button>'}).join("")+(kids.length>40?'<span>'+(kids.length-40)+' more</span>':"")+'</div>':(n.type==="val"?'<p class="gs">No leads here yet.</p>':""))+'</div>';
  }
  function graph(){
    // Nothing to map yet: the orb alone in the middle, the same as the empty Public graph in the Twister Cache.
    if(!live().length)return '<div class="bar"><h1>Knowledge graph</h1></div><div class="gwrap gempty"><svg viewBox="257 334 687 687" role="img" aria-label="Twister"><circle cx="600.5" cy="677.5" r="343.5"/><path class="orb-s" fill="none" stroke="#fff" stroke-width="49" stroke-linecap="round" d="M421 678A179.5 179.5 0 0 0 780 678A134.5 134.5 0 0 0 511 678A89.5 89.5 0 0 0 690 678A44.75 44.75 0 0 0 600.5 678"/></svg><b>Nothing to map yet</b><span>Your leads show up here as you add them, each tied to its stage, services, area, source and who it\u2019s assigned to.</span></div>';
    gBuild();
    return '<div class="bar"><h1>Knowledge graph</h1></div><div class="gwrap"><canvas id="gc" tabindex="0" role="img" aria-label="3D map of '+E(S.name)+': pipeline, services, areas, lead sources, team and every lead. Use the buttons below it to open any part."></canvas>'
      +'<div class="gctl"><button type="button" data-gz="in" aria-label="Zoom in">+</button><button type="button" data-gz="out" aria-label="Zoom out">\u2212</button><button type="button" data-gz="fit">Reset</button></div>'
      +(G.sel?"":'<div class="gleg">'+G.by.root.adj.map(function(c){return '<button type="button" data-gn="'+E(c.id)+'">'+E(c.label)+' <span>'+(c.adj.length-1)+'</span></button>'}).join("")+'</div>')+gPanel()+'</div>'
      +'<p class="hintp">Drag to spin it, scroll or pinch to zoom, tap a dot to see what it connects to.</p>';
  }
  function gFit(c){return Math.max(.1,Math.min(c.clientWidth,c.clientHeight)/(2*(G.R+60))*(c.clientWidth>=760?1.45:1.2))}
  function gProj(c){
    var w=c.clientWidth,h=c.clientHeight,cy=Math.cos(G.yaw),sy=Math.sin(G.yaw),cp=Math.cos(G.pitch),sp=Math.sin(G.pitch),F=Math.max(900,G.R*2.4);if(!G.zoom)G.zoom=gFit(c);
    var ox=G.sel&&w>=760?-150:0;
    G.pt=function(px,py,pz){var x1=px*cy+pz*sy,z1=-px*sy+pz*cy,y2=py*cp-z1*sp,z2=py*sp+z1*cp,s=G.zoom*F/Math.max(60,F+z2);return [w/2+ox+x1*s,h/2+y2*s]};
    G.nodes.forEach(function(n){var x1=n.x*cy+n.z*sy,z1=-n.x*sy+n.z*cy,y2=n.y*cp-z1*sp,z2=n.y*sp+z1*cp,s=G.zoom*F/Math.max(60,F+z2);n.sx=w/2+ox+x1*s;n.sy=h/2+y2*s;n.ss=s;n.sz=z2});
    return {w:w,h:h};
  }
  function gRender(){
    var c=$("#gc");if(!c)return false;var o=gProj(c),w=o.w,h=o.h,dpr=Math.min(2,window.devicePixelRatio||1);
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
    var x=c.getContext("2d");if(!x)return true;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);
    var cur=G.sel&&G.by[G.sel],hl={},any=!!cur,R=G.R,fz=gFit(c);if(cur){hl[cur.id]=1;cur.adj.forEach(function(a){hl[a.id]=1})}
    var depth=function(n){return Math.max(.35,Math.min(1,1-(n.sz/(R*1.3))*.5))};
    x.strokeStyle="#000";x.lineWidth=1.8;x.globalAlpha=any?.12:.34;x.beginPath();for(var q=0;q<=135;q++){var sv=spir(-.35+q/100),sq=G.pt(sv[0],sv[1],sv[2]);if(q)x.lineTo(sq[0],sq[1]);else x.moveTo(sq[0],sq[1])}x.stroke();
    G.nodes.forEach(function(n){n.adj.forEach(function(a){if(a.id<n.id||n.type==="root"||a.type==="root")return;var on=cur&&(n===cur||a===cur);x.globalAlpha=any?(on?.9:.05):(n.type==="lead"||a.type==="lead"?.16:.28)*Math.min(depth(n),depth(a));x.lineWidth=on?2.6:1.7;x.beginPath();x.moveTo(n.sx,n.sy);x.lineTo(a.sx,a.sy);x.stroke()})});
    G.nodes.slice().sort(function(a,b){return b.sz-a.sz}).forEach(function(n){
      var r=Math.max(2.8,n.r*n.ss*1.55),a=(any&&!hl[n.id]?.16:1)*depth(n);x.globalAlpha=a;
      if(n.type==="root"){twLogo(x,n.sx,n.sy,r*1.5,-(G.yaw*2+Date.now()/1000*1.5),a,1)}
      else if(n.type==="lead"){x.fillStyle="#fff";x.strokeStyle="#000";x.lineWidth=Math.max(1.2,r*.36);x.beginPath();x.arc(n.sx,n.sy,r,0,6.2832);x.fill();x.stroke()}
      else{x.fillStyle="#000";x.beginPath();x.arc(n.sx,n.sy,r,0,6.2832);x.fill();if(n.type!=="val"){x.globalAlpha=a*.5;x.lineWidth=1;x.strokeStyle="#000";x.beginPath();x.arc(n.sx,n.sy,r+4,0,6.2832);x.stroke()}}
      if(G.sel===n.id||G.hov===n.id){x.globalAlpha=1;x.strokeStyle="#000";x.lineWidth=1.5;x.beginPath();x.arc(n.sx,n.sy,(n.type==="root"?r*1.5:r)+7,0,6.2832);x.stroke()}});
    x.textAlign="center";x.textBaseline="top";x.lineJoin="round";var used=[],rank={root:0,cat:1,val:2,lead:3};
    G.nodes.slice().sort(function(a,b){return (G.sel===a.id||G.hov===a.id?-1:rank[a.type])-(G.sel===b.id||G.hov===b.id?-1:rank[b.type])}).forEach(function(n){
      var hub=n.type==="root"||n.type==="cat",show=hub?(!any||hl[n.id]):any?hl[n.id]:n.type==="val"?G.zoom>fz*1.5:G.zoom>fz*2.6;if(G.hov===n.id)show=true;if(!show)return;
      var r=Math.max(2.8,n.r*n.ss*1.55)*(n.type==="root"?1.6:1)+(hub?4:0),t=n.label.length>26?n.label.slice(0,25)+"\u2026":n.label;x.font=(n.type==="root"?"800 17px ":hub?"700 14px ":"500 12.5px ")+"Gabarito,system-ui,sans-serif";
      var tw=x.measureText(t).width,bx=n.sx-tw/2-4,by=n.sy+r+4,clash=used.some(function(q){return bx<q[0]+q[2]&&bx+tw+8>q[0]&&by<q[1]+18&&by+18>q[1]});
      if(clash&&G.sel!==n.id&&G.hov!==n.id)return;used.push([bx,by,tw+8]);
      x.globalAlpha=(any&&!hl[n.id]?.5:1)*Math.max(.55,depth(n));x.strokeStyle="#fff";x.lineWidth=4;x.strokeText(t,n.sx,by+2);x.fillStyle=hub?"#000":"#595959";x.fillText(t,n.sx,by+2)});
    x.globalAlpha=1;return true;
  }
  function gTick(){G.loop=0;if(S.view!=="graph"||!$("#gc"))return;var now=Date.now(),dt=Math.min(.05,(now-(G.last||now))/1000);G.last=now;
    if(!G.sel&&!Object.keys(G.pts).length&&!calm()&&now-G.idle>1400)G.yaw+=dt*.07;gRender();G.loop=requestAnimationFrame(gTick)}
  function gKick(){if(!G.loop){G.last=0;G.loop=requestAnimationFrame(gTick)}gRender()}
  function gPick(e){var c=$("#gc"),b=c.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,best=null,bd=1e9;gProj(c);
    G.nodes.forEach(function(n){var d=Math.hypot(n.sx-mx,n.sy-my);if(d<=Math.max(n.r*n.ss*1.9,18)&&d<bd){bd=d;best=n}});return best}
  function gSel(id){G.sel=id&&G.by[id]?id:null;G.idle=Date.now();draw()}
  document.addEventListener("pointerdown",function(e){if(!e.target.closest||!e.target.closest("#gc"))return;G.pts[e.pointerId]={x:e.clientX,y:e.clientY};G.down={x:e.clientX,y:e.clientY};G.moved=false;G.idle=Date.now()});
  document.addEventListener("pointermove",function(e){
    var p=G.pts[e.pointerId],c=$("#gc");if(!c)return;
    if(!p){if(e.pointerType==="mouse"&&e.target===c){var n=gPick(e),id=n?n.id:null;if(id!==G.hov){G.hov=id;c.style.cursor=id?"pointer":"grab"}}return}
    var ids=Object.keys(G.pts);G.idle=Date.now();
    if(ids.length===1){if(!G.moved&&Math.abs(e.clientX-G.down.x)+Math.abs(e.clientY-G.down.y)>6)G.moved=true;
      if(G.moved){G.yaw+=(e.clientX-p.x)*.008;G.pitch=Math.max(-1.35,Math.min(1.35,G.pitch+(e.clientY-p.y)*.006))}p.x=e.clientX;p.y=e.clientY}
    else if(ids.length===2){var o=G.pts[ids[0]===String(e.pointerId)?ids[1]:ids[0]],d0=Math.hypot(p.x-o.x,p.y-o.y)||1,fz=gFit(c);p.x=e.clientX;p.y=e.clientY;G.moved=true;
      G.zoom=Math.max(fz*.4,Math.min(fz*10,G.zoom*((Math.hypot(p.x-o.x,p.y-o.y)||1)/d0)))}
  });
  ["pointerup","pointercancel"].forEach(function(k){document.addEventListener(k,function(e){
    var had=G.pts[e.pointerId];delete G.pts[e.pointerId];G.idle=Date.now();
    if(k==="pointerup"&&had&&!G.moved&&e.target.closest&&e.target.closest("#gc")){var n=gPick(e);gSel(n?n.id:null)}})});
  document.addEventListener("wheel",function(e){var c=e.target.closest&&e.target.closest("#gc");if(!c)return;e.preventDefault();G.idle=Date.now();var fz=gFit(c);G.zoom=Math.max(fz*.4,Math.min(fz*10,G.zoom*(e.deltaY<0?1.12:1/1.12)))},{passive:false});
  document.addEventListener("keydown",function(e){
    if(S.view!=="graph"||S.open)return;if(e.key==="Escape"&&G.sel){gSel(null);return}
    if(!e.target||e.target.id!=="gc")return;var m={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key];
    if(m){e.preventDefault();G.idle=Date.now();G.yaw+=m[0];G.pitch=Math.max(-1.35,Math.min(1.35,G.pitch+m[1]))}});

  /* ---- Logins (Dec 30 2026; shown under Settings > Account, it used to be the Team tab): who has a login for this business. Everyone on the team can see the list. The business's admin
     can add, reset and remove team members; an Omni Admin can do the same for admins too. Saved by the edge function "biz-team". ---- */
  var T={pw:null,busy:false};
  var canRun=function(){return S.home.home==="all"||(S.team||[]).some(function(m){return m.email===S.email.toLowerCase()&&m.role==="admin"})};
  var canTouch=function(m){return m.email!==S.email.toLowerCase()&&(S.home.home==="all"||(canRun()&&m.role!=="admin"))};
  var roleName=function(r){return (S.short||"Business")+(r==="admin"?" Admin":r==="partner"?" "+WORKER:" Team")};
  async function loadTeam(){var r=await db.from("biz_members").select("email,name,role,added_at").eq("business",S.biz).order("added_at");if(!r.error){S.team=r.data;if(S.view==="settings"||S.view==="graph")draw(true)}else if(S.view==="settings"&&ST.tab==="acct")toast("Couldn't load the logins")}
  async function teamCall(body){
    if(T.busy)return false;T.busy=true;
    try{var s=(await db.auth.getSession()).data.session,r=await fetch(C.supabaseUrl+"/functions/v1/biz-team",{method:"POST",headers:{"content-type":"application/json",apikey:C.supabaseAnonKey,authorization:"Bearer "+(s?s.access_token:"")},body:JSON.stringify(Object.assign({business:S.biz},body))}),j=await r.json().catch(function(){return {}});
      if(!r.ok||j.error){toast(j.error||"That didn't save. Try again.");return false}return true}
    catch(e){toast("Check your connection and try again.");return false}finally{T.busy=false}
  }
  function team(){
    var L=S.team,run=L&&canRun(),omni=S.home.home==="all";
    if(!L)return '<section class="tadd"><h2>Logins</h2><p class="hintp">Loading</p></section>';
    return '<section class="tadd"><h2>Logins</h2><p class="hintp">Who can sign in to '+E(S.name)+'.</p></section>'+(L.length?'<div class="list">'+L.map(function(m){
        var me=m.email===S.email.toLowerCase(),t=canTouch(m);
        return '<div class="trow"><span><b>'+E(m.name||m.email.split("@")[0])+(me?" (you)":"")+'</b><small>'+E(m.email)+'</small></span><span>'+(t?'<select class="rsel" data-trole="'+E(m.email)+'" aria-label="Position for '+E(m.email)+'">'+["partner","member"].concat(omni||m.role==="admin"?["admin"]:[]).map(function(r){return '<option value="'+r+'"'+(m.role===r?" selected":"")+'>'+E(roleName(r))+'</option>'}).join("")+'</select>':E(roleName(m.role)))+'</span><span class="ta">'+(t?'<button class="btn line" type="button" data-tpw="'+E(m.email)+'">Set password</button><button class="btn bad" type="button" data-trm="'+E(m.email)+'">Remove</button>':"")+'</span></div>'
          +(T.pw===m.email?'<form class="tform" id="tpf"><label class="f">New password for '+E(m.email)+'<input id="tpw" type="password" autocomplete="new-password" minlength="8" required></label><button class="btn">Save password</button><button class="btn line" type="button" data-tpw="">Cancel</button></form>':"")}).join("")+'</div>'
      :'<div class="empty"><h2>No one yet</h2><p>'+(run?"Add the first login below.":"Your admin adds people here.")+'</p></div>')
      +(run&&!omni?'<p class="hintp">To add someone, send them the onboarding link. They make their own account and land in their portal. <button class="lnk" type="button" data-stab="onb">Open onboarding</button></p>':"")
      +(omni?'<section class="tadd"><h2>Add a login</h2><form class="g" id="taf"><label class="f">Name<input name="name" autocomplete="off" maxlength="80" required></label><label class="f">Email<input name="email" type="email" autocomplete="off" maxlength="200" required></label>'
        +(omni?'<label class="f">Position<select name="role"><option value="member">'+E(roleName("member"))+'</option><option value="admin">'+E(roleName("admin"))+'</option></select></label>':"")
        +'<label class="f">Password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><div class="w"><button class="btn">Add login</button></div></form><p class="hintp">They sign in at the same sign-in page and land straight in '+E(S.name)+'. '+(omni?"Admins can add and remove team members. ":"")+'Team members can use the CRM and see this list, but can\u2019t change it. Everyone else joins through the onboarding link.</p></section>'
      :run?"":'<p class="hintp">Only your admin can add or remove people.</p>');
  }

  /* ---- Settings (Dec 30 2026): the gear at the bottom of the side menu. Two tabs so far.
     Connector: a private, read-only link that lets this person's Claude see this one business's CRM (edge function "twister-mcp").
     The link is shown once when it's made; after that only "on since..." shows, with Make a new link and Turn off.
     Account: who is signed in, change password, sign out, then the logins for this business. ---- */
  var ST={tab:"conn",c:null,link:"",busy:false};
  var MCP=C.supabaseUrl+"/functions/v1/twister-mcp?key=";
  async function loadConn(){var r=await db.rpc("biz_connector_status",{b:S.biz});ST.c=r.error?{err:true}:r.data;if(S.view==="settings")draw(true)}
  function settings(){
    var tabs='<div class="pick stabs" role="group" aria-label="Settings"><button type="button" data-stab="conn" aria-pressed="'+(ST.tab==="conn")+'">Connector</button><button type="button" data-stab="acct" aria-pressed="'+(ST.tab==="acct")+'">Account</button>'+(canRun()?'<button type="button" data-stab="onb" aria-pressed="'+(ST.tab==="onb")+'">Onboarding</button>':"")+'</div>',body;
    if(ST.tab==="onb")body=onboard();
    else if(ST.tab==="acct")body='<section class="tadd"><h2>Account</h2><p>'+E(S.email)+'<br><span class="hintp">'+E(S.home.label)+' \u00b7 '+E(S.name)+'</span></p><form id="pf" class="g" style="max-width:420px;grid-template-columns:1fr"><label class="f">New password<input id="np" type="password" autocomplete="new-password" minlength="8"></label><div><button class="btn line">Change password</button></div></form><div><button class="btn line" type="button" id="out">Sign out</button></div></section>'+team();
    else{var c=ST.c,dt=function(t){return when(t,{month:"short",day:"numeric",year:"numeric"})};
      body='<section class="tadd"><h2>Claude connector</h2><p class="hintp">Connect Claude to '+E(S.name)+' and ask it about your leads, pipeline, schedule and customers. It can only read. It can\u2019t add, change or delete anything, and it only ever sees '+E(S.name)+'.</p>'
        +(!c?'<p class="hintp">Loading</p>':c.err?'<p class="warn">Couldn\u2019t load the connector. Check your connection.</p><div><button class="btn line" type="button" data-conn="load">Try again</button></div>'
        :ST.link?'<div class="warn"><b>Your connector link</b><p class="hintp" style="margin:4px 0 10px">Copy it now. For safety it\u2019s only shown this once.</p><input class="clink" id="clink" readonly value="'+E(ST.link)+'" aria-label="Connector link"><div class="act" style="margin-top:12px"><button class="btn" type="button" data-conn="copy">Copy link</button><button class="btn line" type="button" data-conn="done">Done</button></div></div>'
          +'<ol class="steps-l"><li>In Claude, open Settings, then Connectors.</li><li>Choose Add custom connector.</li><li>Name it Twister CRM, paste the link, and add it.</li><li>In a chat, ask something like \u201cWhat\u2019s on my schedule this week?\u201d</li></ol><p class="hintp">Treat the link like a password: anyone who has it can read this CRM. If it ever gets out, press Make a new link and the old one stops working.</p>'
        :c.on?'<p><b>Connector is on.</b> <span class="hintp">Link made '+E(dt(c.created_at))+'. '+(c.last_used_at?"Last used "+E(dt(c.last_used_at))+".":"Not used yet.")+'</span></p><div class="act"><button class="btn line" type="button" data-conn="make">Make a new link</button><button class="btn bad" type="button" data-conn="off">Turn off</button></div><p class="hintp">Making a new link turns the old one off.</p>'
        :'<div><button class="btn" type="button" data-conn="make">Get my connector link</button></div>')+'</section>'+howto()}
    return '<div class="bar"><h1>Settings</h1></div>'+tabs+body;
  }
  /* What the connector can do, shown as example chats. Admin links can also add and delete SOPs; everyone else's link only reads. */
  function howto(){
    var adm=canRun(),me=function(x){return '<p class="bub me">'+x+'</p>'},ai=function(x){return '<p class="bub ai">'+x+'</p>'},chat=function(h,a){return '<div class="chat"><h3>'+h+'</h3>'+a.join("")+'</div>'};
    return '<section class="tadd" style="max-width:none"><h2>What you can do with it</h2><p class="hintp">Once your link is added in Claude, just talk to it. Each link only ever sees '+E(S.name)+'. '+(adm?"Because you\u2019re an admin, your link can also add SOPs to the vault and delete them. Nobody else\u2019s link can change anything.":"Your link can read; it can\u2019t change anything.")+'</p><div class="chats">'
      +chat("Start here",[me("/twister"),ai("Here\u2019s "+E(S.name)+" right now: 4 new leads to reach, $1,240 waiting on 3 quotes, 6 jobs in the next 7 days, $420 balance due. Want the schedule, who\u2019s available, or onboarding?")])
      +chat("Pipeline and schedule",[me("What\u2019s on the schedule this week?"),ai("6 jobs. Tuesday 9:00 AM: ceramic coating, 2024 BMW X3 in Matthews, $595 ..."),me("Which quotes have been waiting more than 3 days?"),ai("Two: a paint correction quoted 5 days ago at $495, and ...")])
      +chat("Team and availability",[me("Who can work Thursday afternoon?"),ai("Two "+E(WORKER.toLowerCase())+"s are available Thursday until 5 PM. One hasn\u2019t sent this week yet."),me("Who still hasn\u2019t finished onboarding?"),ai("One person: the W-9 is saved, the agreement isn\u2019t signed yet.")])
      +chat("Read the SOP vault",[me("What does our interior detail SOP say about pet hair?"),ai("From \u201cInterior detail checklist\u201d: use the rubber brush first, then vacuum ...")])
      +(adm?chat("Add an SOP (admin links only)",[me("Add an SOP called \u201cHeadlight restoration steps\u201d: 1. Tape off the paint. 2. Wet sand 800, 1500, 3000 ..."),ai("Before I save it: who should be able to see this? Admins only, the team, "+E(WORKER.toLowerCase())+"s, or a mix?"),me("Team and "+E(WORKER.toLowerCase())+"s."),ai("Saved \u201cHeadlight restoration steps\u201d to the vault, visible to team and "+E(WORKER.toLowerCase())+"s.")])
        +chat("Delete an SOP (admin links only)",[me("Delete the old wash and wax SOP."),ai("Moved \u201cWash and wax (old)\u201d to the vault\u2019s trash. You can restore it from the SOP Vault page.")]):"")
      +'</div><p class="hintp">Sample texts to try: \u201cGive me a rundown of the business.\u201d \u00b7 \u201cList every lead from Google LSA this month.\u201d \u00b7 \u201cWhat did we get paid this month?\u201d \u00b7 \u201cWho is available next Monday?\u201d'+(adm?' \u00b7 \u201cTurn this into an SOP and ask me who can see it.\u201d':"")+'</p><p class="hintp">Files, videos and pictures are uploaded on the SOP Vault page. Through Claude you add written SOPs and links.</p></section>';
  }

  /* ---- SOP vault (Dec 30 2026): written SOPs, files, videos, pictures and links. The admin picks which positions see each one:
     team in the CRM, trade partners in their portal. The database only returns what a person's position was given.
     Deleting moves an item to the trash, where an admin can restore it. Admin connector links can add and delete here too. ---- */
  var SV={rows:null,open:null,url:"",trash:false};
  var rlab=function(r){return r==="admin"?"Admins":r==="member"?"Team":WORKER+"s"},kname={note:"Written SOP",file:"File",video:"Video",image:"Picture",link:"Link"};
  async function loadSops(){var r=await db.from("biz_sops").select("*").eq("business",S.biz).order("created_at",{ascending:false});SV.rows=r.error?[]:r.data;if(r.error)toast("Couldn\u2019t load the SOP vault");if(S.view==="sops")draw(true)}
  function sopBody(s){
    var u=SV.url,safe=/^https:\/\//i.test(s.url||"")?s.url:"";
    return '<div class="odet">'+(s.body?'<p class="sopt">'+E(s.body)+'</p>':"")+(safe?'<p><a href="'+E(safe)+'" target="_blank" rel="noopener">'+E(safe)+'</a></p>':"")
      +(s.path?(!u?'<p class="hintp">Loading</p>':s.kind==="image"?'<img class="sopm" src="'+E(u)+'" alt="'+E(s.title)+'">':s.kind==="video"?'<video class="sopm" src="'+E(u)+'" controls playsinline></video>':'<div><a class="btn line" href="'+E(u)+'" target="_blank" rel="noopener">Open the file</a></div>'):"")+'</div>';
  }
  function sops(){
    var adm=canRun(),head='<div class="bar"><h1>SOP Vault</h1></div>';
    if(!SV.rows)return head+'<div class="boot">Loading</div>';
    var live=SV.rows.filter(function(s){return !s.deleted_at}),gone=SV.rows.filter(function(s){return s.deleted_at});
    var item=function(s){return '<div class="trow"><span><b>'+E(s.title)+'</b><small>'+kname[s.kind]+' \u00b7 added '+E(when(s.created_at,{month:"short",day:"numeric",year:"numeric"}))+'</small></span><span class="chips">'+(adm?["member","partner"].map(function(r){return '<button type="button" class="chipb" data-sv="role" data-id="'+s.id+'" data-r="'+r+'" aria-pressed="'+(s.roles.indexOf(r)>-1)+'"'+(s.deleted_at?" disabled":"")+'>'+E(rlab(r))+'</button>'}).join("")+(s.roles.length<2?'<small>Admins only</small>':""):"")+'</span><span class="ta"><button class="btn line" type="button" data-sv="open" data-id="'+s.id+'">'+(SV.open===s.id?"Close":"Open")+'</button>'+(adm?(s.deleted_at?'<button class="btn line" type="button" data-sv="restore" data-id="'+s.id+'">Restore</button>':'<button class="btn bad" type="button" data-sv="del" data-id="'+s.id+'">Delete</button>'):"")+'</span></div>'+(SV.open===s.id?sopBody(s):"")};
    return head+(adm?'<p class="hintp">Tap Team or '+E(rlab("partner"))+' on any item to choose who sees it. Team sees it here; '+E(rlab("partner").toLowerCase())+' see it in their portal. Admins always see everything.</p>':"")
      +(live.length?'<div class="list">'+live.map(item).join("")+'</div>':'<div class="empty"><h2>Nothing in the vault yet</h2><p>'+(adm?"Add your first SOP, training video or picture below.":"Your admin adds SOPs and training here.")+'</p></div>')
      +(adm?'<section class="tadd"><h2>Add to the vault</h2><form id="svf" class="g"><label class="f w">Title<input name="title" maxlength="140" required></label><label class="f w">Written steps or notes (optional if you attach something)<textarea name="body" rows="4" maxlength="20000"></textarea></label>'
        +'<label class="f">File, video or picture (optional)<input name="file" type="file"></label><label class="f">Or a link, like a YouTube or Loom video (optional)<input name="url" type="url" placeholder="https://" maxlength="500"></label>'
        +'<fieldset class="w"><legend>Who can see it? Pick at least one.</legend><div class="sv"><input type="checkbox" name="role" id="svr1" value="member"><label for="svr1">Team</label><input type="checkbox" name="role" id="svr2" value="partner"><label for="svr2">'+E(rlab("partner"))+'</label><input type="checkbox" name="role" id="svr3" value="admin"><label for="svr3">Admins only</label></div></fieldset>'
        +'<div class="w"><button class="btn">Add to the vault</button></div></form><p class="hintp">Files up to 50 MB. For longer videos, paste a link.</p></section>'
        +(gone.length?'<div class="lost"><button type="button" data-sv="trash">'+(SV.trash?"Hide":"Show")+' trash ('+gone.length+')</button></div>'+(SV.trash?'<div class="list">'+gone.map(item).join("")+'</div>':""):""):"");
  }
  async function sopAdd(f){
    var v=function(n){return String(f.elements[n].value||"").trim()},file=f.elements.file.files[0],url=v("url"),roles=Array.from(f.querySelectorAll("[name=role]:checked")).map(function(x){return x.value}),btn=$("button",f);
    if(!roles.length)return toast("Pick who can see it");if(!file&&!url&&!v("body"))return toast("Write the steps, attach a file, or paste a link");
    if(url&&!/^https:\/\//i.test(url))return toast("The link has to start with https://");if(file&&file.size>50e6)return toast("That file is over 50 MB. For long videos, paste a link instead.");
    var row={business:S.biz,title:v("title").slice(0,140),body:v("body")||null,url:url||null,kind:url&&!file?"link":"note",roles:roles.indexOf("admin")>-1&&roles.length===1?["admin"]:["admin"].concat(roles.filter(function(r){return r!=="admin"}))};
    btn.disabled=true;
    if(file){var ext=(file.name.split(".").pop()||"bin").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,8),path=S.biz+"/"+(crypto.randomUUID?crypto.randomUUID():Date.now())+"."+ext,u=await db.storage.from("biz-sops").upload(path,file,{contentType:file.type||"application/octet-stream"});
      if(u.error){btn.disabled=false;return toast("That file didn\u2019t upload. Check your connection and try again.")}
      row.path=path;row.mime=file.type||null;row.size=file.size;row.kind=/^image\//.test(file.type)?"image":/^video\//.test(file.type)?"video":"file"}
    var r=await db.from("biz_sops").insert(row).select();btn.disabled=false;
    if(r.error||!r.data.length)return toast("That didn\u2019t save");f.reset();toast("Added to the vault");loadSops();
  }
  async function sopDo(d){
    var s=(SV.rows||[]).find(function(x){return x.id===d.id}),k=d.sv,up=null;
    if(k==="trash"){SV.trash=!SV.trash;return draw()}
    if(!s)return;
    if(k==="open"){SV.open=SV.open===s.id?null:s.id;SV.url="";draw();if(SV.open&&s.path){var u=await db.storage.from("biz-sops").createSignedUrl(s.path,3600);if(SV.open===s.id){SV.url=u.error?"":u.data.signedUrl;if(u.error)toast("Couldn\u2019t open the file");draw()}}return}
    if(k==="role"){var has=s.roles.indexOf(d.r)>-1;up={roles:has?s.roles.filter(function(r){return r!==d.r}):s.roles.concat([d.r])}}
    else if(k==="del"){if(!confirm("Delete \u201c"+s.title+"\u201d? It goes to the trash and can be restored."))return;up={deleted_at:new Date().toISOString()}}
    else if(k==="restore")up={deleted_at:null};
    if(!up)return;up.updated_at=new Date().toISOString();var r=await db.from("biz_sops").update(up).eq("id",s.id).select();if(r.error||!r.data.length)return toast("That didn\u2019t save");Object.assign(s,r.data[0]);toast(k==="del"?"Moved to trash":k==="restore"?"Restored":"Updated");draw();
  }

  async function connDo(k){
    if(k==="load"){ST.c=null;draw();return loadConn()}
    if(k==="done"){ST.link="";draw();return loadConn()}
    if(k==="copy"){var el=$("#clink");try{await navigator.clipboard.writeText(ST.link);toast("Link copied")}catch(e){el.focus();el.select();toast("Press Cmd+C or Ctrl+C to copy")}return}
    if(ST.busy)return;
    if(k==="make"){if(ST.c&&ST.c.on&&!confirm("Make a new link? The old one stops working right away."))return;ST.busy=true;var r=await db.rpc("biz_connector_create",{b:S.biz});ST.busy=false;if(r.error||!r.data)return toast("Couldn\u2019t make the link. Try again.");ST.link=MCP+r.data;ST.c={on:true,created_at:new Date().toISOString()};draw()}
    if(k==="off"){if(!confirm("Turn the connector off? Claude will stop being able to read this CRM."))return;ST.busy=true;var x=await db.rpc("biz_connector_off",{b:S.biz});ST.busy=false;if(x.error)return toast("Couldn\u2019t turn it off. Try again.");ST.link="";toast("Connector turned off");loadConn()}
  }

  /* ---- Onboarding (Dec 30 2026; Settings > Onboarding, admins only): this business's onboarding link and the steps people go
     through after they make their account (partner.html runs them). Steps live in biz_onboard.steps: "questions" steps with
     their own fields, and a "w9" step. Below that, everyone who joined through the link and what they sent in.
     The W-9 tax ID only comes back from the database for this business's admin (function biz_w9_get). ---- */
  /* PDF pages on screen (pdf.js, loaded only when a document is opened). Used to place the signature spot on an agreement. */
  var PDFJS="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/";
  function pdfjs(){return window.pdfjsLib?Promise.resolve(window.pdfjsLib):new Promise(function(ok,no){var s=document.createElement("script");s.src=PDFJS+"pdf.min.js";s.onload=function(){window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.js";ok(window.pdfjsLib)};s.onerror=no;document.head.appendChild(s)})}
  async function pdfPages(url,host){var lib=await pdfjs(),doc=await lib.getDocument(url).promise;host.innerHTML="";for(var i=1;i<=doc.numPages;i++){var pg=await doc.getPage(i),vp=pg.getViewport({scale:1.5}),w=document.createElement("div"),c=document.createElement("canvas");w.className="pdfp";w.dataset.page=i;c.width=vp.width;c.height=vp.height;w.appendChild(c);host.appendChild(w);await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise}return doc.numPages}
  var OB={row:null,draft:null,people:null,open:null,w9:{},err:false,docs:[],signed:[],dv:null,up:null},rid=function(p){return p+Math.random().toString(36).slice(2,8)};
  var obLink=function(){return (/vercel\.app$/.test(location.hostname)?"https://app.gettwisterai.com":location.origin)+"/partner.html?c="+OB.row.code};
  async function loadOnb(){
    var a=await Promise.all([db.from("biz_onboard").select("code,steps").eq("business",S.biz).maybeSingle(),db.from("biz_partners").select("*").eq("business",S.biz).order("created_at",{ascending:false}),db.from("biz_docs").select("*").eq("business",S.biz).order("version",{ascending:false}),db.from("biz_signed").select("email,doc_id,name,signed_at,copy_path").eq("business",S.biz)]);
    OB.err=!!(a[0].error||a[1].error||a[2].error||a[3].error);if(!OB.err){OB.docs=a[2].data;OB.signed=a[3].data;OB.row=a[0].data;OB.people=a[1].data;if(!OB.draft&&OB.row)OB.draft=JSON.parse(JSON.stringify(OB.row.steps||[]))}
    if(S.view==="settings"&&ST.tab==="onb")draw()
  }
  var docsOf=function(k){return OB.docs.filter(function(d){return d.key===k})},docKeys=function(){var seen={};return OB.docs.filter(function(d){if(seen[d.key])return false;seen[d.key]=1;return true})};
  var sigOf=function(e,k){var ids=docsOf(k).map(function(d){return d.id});return OB.signed.find(function(g){return g.email===e&&g.copy_path&&ids.indexOf(g.doc_id)>-1})};
  var obDone=function(p,s){return s.type==="questions"?!!(p.answers||{})[s.id]:s.type==="w9"?!!p.w9_at:s.type==="document"?!!sigOf(p.email,s.doc):true};
  function docsPanel(){
    var K=docKeys(),dt=function(t){return when(t,{month:"short",day:"numeric",year:"numeric"})};
    return '<section class="tadd" style="max-width:none"><h2>Documents</h2><p class="hintp">Agreements people sign during onboarding. Upload a PDF, name it, and click where the signature goes. Upload a new version any time: the old ones are kept, and anyone new signs the latest.</p>'
      +(K.length?'<div class="list">'+K.map(function(d){var V=docsOf(d.key),n=OB.signed.filter(function(g){return V.some(function(v){return v.id===g.doc_id})}).length;
        return '<div class="trow"><span><b>'+E(d.name)+'</b><small>Version '+d.version+' \u00b7 uploaded '+E(dt(d.created_at))+' \u00b7 '+(d.sig?"signature on page "+d.sig.page:"no signature spot yet")+' \u00b7 '+pl(n,"signature")+'</small></span><span>'+(V.length>1?'<button class="lnk" type="button" data-ob="vers" data-k="'+d.key+'">'+(OB.vers===d.key?"Hide":"Show")+' '+pl(V.length-1,"older version")+'</button>':"")+'</span><span class="ta"><button class="btn'+(d.sig?" line":"")+'" type="button" data-ob="place" data-id="'+d.id+'">'+(d.sig?"Move signature":"Place signature")+'</button><button class="btn line" type="button" data-ob="newver" data-k="'+d.key+'">New version</button><button class="btn line" type="button" data-ob="rename" data-k="'+d.key+'">Rename</button>'+(n?"":'<button class="btn bad" type="button" data-ob="rmdoc" data-k="'+d.key+'">Remove</button>')+'</span></div>'
          +(OB.vers===d.key?V.slice(1).map(function(v){return '<div class="trow old"><span>Version '+v.version+'<small>uploaded '+E(dt(v.created_at))+'</small></span><span></span><span class="ta"><button class="btn line" type="button" data-ob="viewdoc" data-id="'+v.id+'">View</button></span></div>'}).join(""):"")}).join("")+'</div>':'<p class="hintp">No documents yet.</p>')
      +'<div class="act"><label class="btn" for="docf">Upload a document</label><input id="docf" type="file" accept="application/pdf,.pdf" hidden></div></section>';
  }
  /* Signatures: every agreement step against every person. Signed only shows once the signed copy is saved. */
  function sigPanel(){
    var A=(OB.row.steps||[]).filter(function(s){return s.type==="document"}),P=OB.people||[],rows=[];
    A.forEach(function(s){var d=docsOf(s.doc)[0];P.forEach(function(p){var m=(S.team||[]).find(function(x){return x.email===p.email})||{},g=sigOf(p.email,s.doc),gd=g&&OB.docs.find(function(x){return x.id===g.doc_id});
      rows.push('<div class="trow"><span><b>'+E(m.name||p.email.split("@")[0])+'</b><small>'+E(p.email)+'</small></span><span>'+E(d?d.name:s.title)+'<small>'+(g?"Signed as "+E(g.name)+" \u00b7 "+E(when(g.signed_at))+(gd?" \u00b7 version "+gd.version:""):"Waiting on their signature")+'</small></span><span class="ta">'+(g?'<span class="tagk">Signed</span><button class="btn line" type="button" data-ob="copy" data-p="'+E(g.copy_path)+'">Signed copy</button>':'<span class="tagw">Waiting</span>')+'</span></div>')})});
    return '<section class="tadd" style="max-width:none"><h2>Signatures</h2><p class="hintp">A signature counts once the signed copy is saved: the document with their name, email, date and time stamped where you placed the signature. Until then that person can\u2019t move on.</p>'+(rows.length?'<div class="list">'+rows.join("")+'</div>':'<p class="hintp">'+(A.length?"No one has joined through the link yet.":"No agreement steps yet. Upload a document and add an agreement step.")+'</p>')+'</section>';
  }
  async function docUpload(f){
    var k=OB.up;OB.up=null;if(!f)return;if(f.type!=="application/pdf"&&!/\.pdf$/i.test(f.name))return toast("Upload a PDF file");if(f.size>15e6)return toast("That file is too big. Keep it under 15 MB.");
    var prev=k?docsOf(k)[0]:null,name=prev?prev.name:prompt("Name this document",f.name.replace(/\.pdf$/i,""));if(!name||!name.trim())return;
    var path=S.biz+"/"+(crypto.randomUUID?crypto.randomUUID():rid("d")+Date.now())+".pdf",u=await db.storage.from("biz-docs").upload(path,f,{contentType:"application/pdf"});
    if(u.error)return toast("That didn\u2019t upload. Check your connection and try again.");
    var row={business:S.biz,name:name.trim().slice(0,120),path:path,version:prev?prev.version+1:1};if(prev){row.key=prev.key;row.sig=prev.sig}
    var r=await db.from("biz_docs").insert(row).select();if(r.error||!r.data.length)return toast("That didn\u2019t save");
    await loadOnb();toast(prev?"Version "+row.version+" uploaded. Check the signature spot still fits.":"Uploaded. Now place the signature.");docView(r.data[0].id,true);
  }
  async function docView(id,place){
    var d=OB.docs.find(function(x){return x.id===id});if(!d)return;var s=await db.storage.from("biz-docs").createSignedUrl(d.path,900);if(s.error)return toast("Couldn\u2019t open the document");
    if(!place){window.open(s.data.signedUrl,"_blank","noopener");return}
    OB.dv={id:id,spot:d.sig?Object.assign({},d.sig):null};var v=document.createElement("div");v.id="docv";v.className="scrim";
    v.innerHTML='<div class="sheet docv" role="dialog" aria-modal="true" aria-label="Place the signature"><header><h2>'+E(d.name)+'</h2><button class="btn" type="button" data-ob="saveplace">Save</button><button class="btn line" type="button" data-ob="closeplace">Close</button></header><p class="hintp" style="padding:10px 24px 0">Click the spot on the page where the Sign here button should go.</p><div class="body pdfh" id="pdfh"><div class="boot">Loading the document</div></div></div>';
    document.body.appendChild(v);document.documentElement.style.overflow="hidden";
    try{await pdfPages(s.data.signedUrl,$("#pdfh"));mark()}catch(e){$("#pdfh").innerHTML='<p class="warn">Couldn\u2019t show this PDF here. <a href="'+E(s.data.signedUrl)+'" target="_blank" rel="noopener">Open it in a new tab</a>.</p>'}
  }
  function mark(){var o=$("#docv .sigm");if(o)o.remove();var sp=OB.dv&&OB.dv.spot,pg=sp&&$('#docv .pdfp[data-page="'+sp.page+'"]');if(!pg)return;var m=document.createElement("span");m.className="sigm";m.textContent="Sign here";m.style.left=sp.x*100+"%";m.style.top=sp.y*100+"%";pg.appendChild(m)}
  function closeView(){var v=$("#docv");if(v)v.remove();OB.dv=null;document.documentElement.style.overflow=""}
  function onboard(){
    if(OB.err)return '<p class="warn">Couldn\u2019t load onboarding. Check your connection.</p><div><button class="btn line" type="button" data-stab="onb">Try again</button></div>';
    if(!OB.row||!OB.draft)return '<p class="hintp">Loading</p>';
    var D=OB.draft,steps=OB.row.steps||[],hasW9=D.some(function(s){return s.type==="w9"}),msg="Here\u2019s your onboarding link for "+S.name+". Make your account, finish the steps, and you\u2019ll land in your portal: "+obLink();
    return '<section class="tadd"><h2>Onboarding link</h2><p class="hintp">Send this to someone you\u2019re bringing on. They make their own account with their email and a password, go through the steps below, then land straight in their portal to set their weekly availability. They never see the CRM.</p>'
      +'<p class="linkbox">'+E(obLink())+'</p><div class="act"><button class="btn" type="button" data-ob="copy">Copy link</button><a class="btn line" href="mailto:?subject='+encodeURIComponent("Your "+S.name+" onboarding link")+'&body='+encodeURIComponent(msg)+'">Email it</a><a class="btn line" href="sms:?&body='+encodeURIComponent(msg)+'">Text it</a><button class="btn line" type="button" data-ob="newlink">Make a new link</button></div></section>'
      +'<section class="tadd"><h2>Steps</h2><p class="hintp">What people do after making their account, in this order. Every step and every question is required: nobody reaches the portal until all of it is done and each signed copy is saved.</p>'
      +(D.map(function(s,i){return '<div class="ostep"><div class="oh"><b>'+(i+1)+'</b><label class="f">Step name<input data-os="'+i+'" data-k="title" maxlength="60" value="'+E(s.title||"")+'"></label><span class="otype">'+(s.type==="w9"?"W-9 form":s.type==="document"?"Agreement":"Questions")+'</span><span class="ta"><button class="btn line" type="button" data-ob="up" data-i="'+i+'" aria-label="Move up"'+(i?"":" disabled")+'>\u2191</button><button class="btn line" type="button" data-ob="down" data-i="'+i+'" aria-label="Move down"'+(i<D.length-1?"":" disabled")+'>\u2193</button><button class="btn bad" type="button" data-ob="rmstep" data-i="'+i+'">Remove</button></span></div>'
        +(s.type==="questions"?(s.fields||[]).map(function(f,j){return '<div class="oq"><label class="f">Question<textarea rows="1" data-os="'+i+'" data-of="'+j+'" data-k="label" maxlength="400">'+E(f.label||"")+'</textarea></label><label class="f">Answer<select data-os="'+i+'" data-of="'+j+'" data-k="type"><option value="text"'+(f.type==="text"?" selected":"")+'>Short answer</option><option value="long"'+(f.type==="long"?" selected":"")+'>Long answer</option><option value="yesno"'+(f.type==="yesno"?" selected":"")+'>Yes or no</option></select></label><button class="btn bad" type="button" data-ob="rmq" data-i="'+i+'" data-j="'+j+'">Remove</button></div>'}).join("")+'<div><button class="btn line" type="button" data-ob="addq" data-i="'+i+'">Add a question</button></div>':s.type==="document"?'<label class="f">Document to sign<select data-os="'+i+'" data-k="doc"><option value="">Pick a document</option>'+docKeys().map(function(d){return '<option value="'+d.key+'"'+(s.doc===d.key?" selected":"")+'>'+E(d.name)+(d.sig?"":" (no signature spot yet)")+'</option>'}).join("")+'</select></label><p class="hintp">They read the document, press Sign here, and type their name. You see who signed, when, and which version.</p>':'<p class="hintp">The on-screen W-9: name, tax classification, address, tax ID and a typed signature. The tax ID is stored encrypted.</p>')+'</div>'}).join("")||'<p class="hintp">No steps. People would land in their portal right after making an account.</p>')
      +'<div class="act"><button class="btn line" type="button" data-ob="addstep">Add a questions step</button>'+(hasW9?"":'<button class="btn line" type="button" data-ob="addw9">Add the W-9 step</button>')+'<button class="btn line" type="button" data-ob="adddoc">Add an agreement step</button><button class="btn" type="button" data-ob="save">Save steps</button></div></section>'+docsPanel()+sigPanel()
      +'<section class="tadd" style="max-width:none"><h2>People</h2>'+((OB.people||[]).length?'<div class="list">'+OB.people.map(function(p){var m=(S.team||[]).find(function(x){return x.email===p.email})||{},n=steps.filter(function(s){return obDone(p,s)}).length,op=OB.open===p.email,w=OB.w9[p.email];
          return '<div class="trow"><span><b>'+E(m.name||p.email.split("@")[0])+'</b><small>'+E(p.email)+(p.phone?" \u00b7 "+E(phone(p.phone)):"")+'</small></span><span>'+(n>=steps.length?"Cleared for the portal":n+" of "+steps.length+" steps done")+'<small>Joined '+E(when(p.created_at,{month:"short",day:"numeric",year:"numeric"}))+'</small></span><span class="ta"><button class="btn line" type="button" data-ob="open" data-e="'+E(p.email)+'">'+(op?"Hide":"View")+'</button></span></div>'
            +(op?'<div class="odet">'+steps.map(function(s){if(s.type==="w9")return '<h3>'+E(s.title)+'</h3>'+(!p.w9_at?'<p class="hintp">Not done yet.</p>':w?'<dl class="ans"><dt>Name</dt><dd>'+E(w.form.name)+'</dd>'+(w.form.business?'<dt>Business name</dt><dd>'+E(w.form.business)+'</dd>':"")+'<dt>Tax classification</dt><dd>'+E(w.form.classification)+'</dd><dt>Address</dt><dd>'+E([w.form.address,w.form.city,w.form.zip].filter(Boolean).join(", "))+'</dd><dt>'+E(w.form.tin_type||"Tax ID")+'</dt><dd>'+E(w.tin)+'</dd><dt>Signed</dt><dd>'+E(w.signed_name)+', '+E(when(w.signed_at))+'</dd></dl>':'<p class="hintp">Signed '+E(when(p.w9_at,{month:"short",day:"numeric",year:"numeric"}))+'.</p><div><button class="btn line" type="button" data-ob="w9" data-e="'+E(p.email)+'">Show the W-9</button></div>');
              if(s.type==="document"){var g=sigOf(p.email,s.doc),gd=g&&OB.docs.find(function(x){return x.id===g.doc_id});return '<h3>'+E(s.title)+'</h3>'+(g?'<p>Signed as <b>'+E(g.name)+'</b>, '+E(when(g.signed_at))+(gd?' \u00b7 '+E(gd.name)+', version '+gd.version+ ' <button class="lnk" type="button" data-ob="copy" data-p="'+E(g.copy_path)+'">Signed copy</button>':"")+'</p>':'<p class="hintp">Not signed yet.</p>')}
              var a=(p.answers||{})[s.id];return '<h3>'+E(s.title)+'</h3>'+(a?'<dl class="ans">'+(s.fields||[]).map(function(f){return '<dt>'+E(f.label)+'</dt><dd>'+E(a[f.id]||"\u2014")+'</dd>'}).join("")+'</dl>':'<p class="hintp">Not done yet.</p>')}).join("")+'</div>':"")}).join("")+'</div>'
        :'<p class="hintp">No one has joined through the link yet.</p>')+'</section>';
  }
  async function obDo(d,b){
    var D=OB.draft,i=+d.i,j=+d.j,k=d.ob;
    if(k==="copy"){try{await navigator.clipboard.writeText(obLink());toast("Link copied")}catch(e){toast("Couldn\u2019t copy. Select the link and copy it.")}return}
    if(k==="newlink"){if(!confirm("Make a new link? The old one stops working for anyone who hasn\u2019t made their account yet."))return;var a=new Uint8Array(9);crypto.getRandomValues(a);var c=Array.from(a).map(function(x){return x.toString(16).padStart(2,"0")}).join("");var r=await db.from("biz_onboard").update({code:c,updated_at:new Date().toISOString()}).eq("business",S.biz).select("code");if(r.error||!r.data.length)return toast("That didn\u2019t save");OB.row.code=c;toast("New link made");return draw()}
    if(k==="open"){OB.open=OB.open===d.e?null:d.e;return draw()}
    if(k==="vers"){OB.vers=OB.vers===d.k?null:d.k;return draw()}
    if(k==="viewdoc")return docView(d.id);
    if(k==="copy"){var cu=await db.storage.from("biz-docs").createSignedUrl(d.p,600);if(cu.error)return toast("Couldn\u2019t open the signed copy");window.open(cu.data.signedUrl,"_blank","noopener");return}
    if(k==="place")return docView(d.id,true);
    if(k==="closeplace")return closeView();
    if(k==="saveplace"){if(!OB.dv.spot)return toast("Click the page where the signature goes first");var sp=await db.from("biz_docs").update({sig:OB.dv.spot}).eq("id",OB.dv.id).select("id");if(sp.error||!sp.data.length)return toast("That didn\u2019t save");closeView();toast("Signature spot saved");return loadOnb()}
    if(k==="newver"){OB.up=d.k;$("#docf").click();return}
    if(k==="rename"){var cur=docsOf(d.k)[0],nn=prompt("Rename this document",cur.name);if(!nn||!nn.trim())return;var rn=await db.from("biz_docs").update({name:nn.trim().slice(0,120)}).eq("key",d.k).select("id");if(rn.error)return toast("That didn\u2019t save");return loadOnb()}
    if(k==="rmdoc"){if(OB.row.steps.concat(D).some(function(s){return s.doc===d.k}))return toast("Take it out of the steps first, then save");if(!confirm("Remove this document and its versions?"))return;var V=docsOf(d.k),rd=await db.from("biz_docs").delete().eq("key",d.k).select("id");if(rd.error||!rd.data.length)return toast("Couldn\u2019t remove it");db.storage.from("biz-docs").remove(V.map(function(v){return v.path}));toast("Removed");return loadOnb()}
    if(k==="w9"){var w=await db.rpc("biz_w9_get",{p_email:d.e});if(w.error||!w.data)return toast("Couldn\u2019t load the W-9");OB.w9[d.e]=w.data;return draw()}
    if(k==="up"||k==="down"){var n=i+(k==="up"?-1:1),x=D[i];D[i]=D[n];D[n]=x}
    else if(k==="rmstep"){if(!confirm("Remove this step?"))return;D.splice(i,1)}
    else if(k==="rmq")D[i].fields.splice(j,1);
    else if(k==="addq"){D[i].fields=D[i].fields||[];D[i].fields.push({id:rid("f"),label:"",type:"text",required:true})}
    else if(k==="addstep")D.push({id:rid("s"),type:"questions",title:"",fields:[{id:rid("f"),label:"",type:"text",required:true}]});
    else if(k==="addw9")D.push({id:"w9",type:"w9",title:"W-9"});
    else if(k==="adddoc"){if(!OB.docs.length)return toast("Upload a document first, below");D.push({id:rid("s"),type:"document",title:"Agreement",doc:docKeys().length===1?docKeys()[0].key:""})}
    else if(k==="save"){
      var bad=D.find(function(s){return !String(s.title||"").trim()||(s.type==="questions"&&(!(s.fields||[]).length||s.fields.some(function(f){return !String(f.label||"").trim()})))});
      if(bad)return toast("Give every step a name and every question its wording");
      var nd=D.find(function(s){return s.type==="document"&&!(s.doc&&docsOf(s.doc)[0]&&docsOf(s.doc)[0].sig)});if(nd)return toast("Each agreement step needs a document with its signature placed");
      var r2=await db.from("biz_onboard").update({steps:D,updated_at:new Date().toISOString()}).eq("business",S.biz).select("steps");
      if(r2.error||!r2.data.length)return toast("That didn\u2019t save. Check your connection.");OB.row.steps=JSON.parse(JSON.stringify(D));toast("Steps saved");
    }
    draw();
  }

  /* ---- Team (Dec 30 2026): everyone's availability for one week, as they set it in their portal. Updates live. ---- */
  var ymd=function(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")},addDays=function(s,n){var d=new Date(s+"T12:00");d.setDate(d.getDate()+n);return d};
  var AV={week:(function(){var d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return ymd(d)})(),rows:null},WD=["mon","tue","wed","thu","fri","sat","sun"];
  async function loadAvail(){var w=AV.week,r=await db.from("biz_avail").select("email,days,note,updated_at").eq("business",S.biz).eq("week",w);if(w!==AV.week)return;AV.rows=r.error?[]:r.data;if(r.error)toast("Couldn\u2019t load availability");if(S.view==="team")draw(true)}
  var hm=function(t){var p=String(t||"").split(":"),h=+p[0],m=p[1]||"00";return (h%12||12)+(m!=="00"?":"+m:"")+(h<12?"a":"p")};
  function board(){
    var w=AV.week,sd=function(o){return addDays(w,0).toLocaleDateString("en-US",o)},L=(S.team||[]).slice().sort(function(a,b){return (a.role==="partner"?0:1)-(b.role==="partner"?0:1)||String(a.name||a.email).localeCompare(String(b.name||b.email))});
    var head='<div class="bar"><h1>Team</h1><div class="wkn"><button class="btn line" type="button" data-aw="-1" aria-label="Earlier week">\u2190</button><b>Week of '+sd({month:"short",day:"numeric"})+'</b><button class="btn line" type="button" data-aw="1" aria-label="Later week">\u2192</button></div></div>';
    if(!AV.rows||!S.team)return head+'<div class="boot">Loading</div>';
    if(!L.length)return head+'<div class="empty"><h2>No one yet</h2><p>Send your onboarding link from Settings. As people join and set their week, it shows here.</p><button class="btn" type="button" data-stab="onb">Open onboarding</button></div>';
    return head+'<p class="hintp">Each person sets their own week in their portal. Changes show here right away.</p><div class="avwrap"><table class="avt"><thead><tr><th scope="col">Who</th>'+WD.map(function(d,i){var x=addDays(w,i);return '<th scope="col">'+x.toLocaleDateString("en-US",{weekday:"short"})+'<small>'+x.toLocaleDateString("en-US",{month:"numeric",day:"numeric"})+'</small></th>'}).join("")+'</tr></thead><tbody>'
      +L.map(function(m){var a=AV.rows.find(function(x){return x.email===m.email});return '<tr><th scope="row">'+E(m.name||m.email.split("@")[0])+'<small>'+E(roleName(m.role))+(a&&a.note?" \u00b7 "+E(a.note):"")+'</small></th>'+WD.map(function(d){var x=a&&a.days&&a.days[d];return !a?'<td class="na">\u2014</td>':x&&x.on?'<td class="on">'+hm(x.from)+"\u2013"+hm(x.to)+'</td>':'<td class="off">Off</td>'}).join("")+'</tr>'}).join("")+'</tbody></table></div><p class="hintp">A dash means they haven\u2019t sent that week yet.</p>';
  }

  /* ---- Data ---- */
  async function load(){
    var r=await db.from("biz_leads").select("*").eq("business",S.biz).order("created_at",{ascending:false}).limit(5000);
    if(r.error){S.err="Check your connection.";if(!S.rows)draw();else toast("Couldn't refresh");return}
    S.err="";S.rows=r.data;draw(true);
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
    ret=ret||document.activeElement;S.open=r;var d=digits(r.phone),tel=d.length===10?"+1"+d:"",cp=SP[r.stage]||"mkt",ci=PIPES[cp].st.findIndex(function(s){return s[0]===r.stage}),dl=Array.from(new Set(S.rows.map(function(x){return x.worker}).filter(Boolean)));
    var hist=r.id?(people().find(function(p){return p.all.some(function(x){return x.id===r.id})})||{all:[]}).all.filter(function(x){return x.id!==r.id}):[];
    var sel=function(n,l,a,v,none){var o=a.slice();if(v&&o.indexOf(v)<0)o.push(v);return '<label class="f">'+l+'<select name="'+n+'"><option value="">'+none+'</option>'+o.map(function(x){return '<option'+(x===v?" selected":"")+'>'+E(x)+'</option>'}).join("")+'</select></label>'};
    var inp=function(n,l,v,x,w){return '<label class="f'+(w?" w":"")+'">'+l+'<input name="'+n+'" value="'+E(v)+'" '+(x||"")+'></label>'};
    $("#sheet").innerHTML='<div class="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="'+(r.id?"Lead":"New lead")+'"><header><h2>'+E(r.id?r.name||phone(r.phone)||"No name":"New lead")+'</h2><button class="btn line" type="button" data-close>Close</button></header><div class="body">'
      +(r.id?'<div class="act">'+(tel?'<a class="btn" href="tel:'+tel+'">Call</a><a class="btn line" href="sms:'+tel+'">Text</a>':"")+(r.address?'<a class="btn line" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.address+(r.area?", "+r.area:""))+'">Directions</a>':"")+'<button class="btn line" type="button" data-again>Book again</button></div><div class="pipes">'+PK.map(function(k){return '<div class="pl"><em>'+PIPES[k].n+'</em><div class="steps" role="group" aria-label="'+PIPES[k].n+' stage" style="--n:'+PIPES[k].st.length+'">'+PIPES[k].st.map(function(s,n){return '<button type="button" data-st="'+s[0]+'" class="'+(k===cp&&ci>n?"past":"")+'" aria-pressed="'+(!r.imported&&r.stage===s[0])+'">'+s[1]+'</button>'}).join("")+'</div></div>'}).join("")+'</div>'+(r.imported?'<p class="warn">Imported contact. It stays off the boards until you move it. <button class="lnk" type="button" data-unimp>Move to Marketing</button></p>':"")+(r.stage==="lost"&&!r.imported?'<p class="warn">Lost'+(r.lost_reason?": "+E(r.lost_reason):"")+'. Tap a stage to reopen it.</p>':""):"")
      +'<form id="lf" class="g">'+inp("name","Name",r.name,'autocomplete="off" maxlength="120"')+inp("phone","Phone",phone(r.phone),'type="tel" autocomplete="off" maxlength="30"')+inp("itm",E(ITEM),r.item,'placeholder="'+E(HINT)+'" autocomplete="off" maxlength="160"',1)
      +(SERV.length?'<fieldset class="w"><legend>Services</legend><div class="sv">'+SERV.map(function(x,n){return '<input type="checkbox" name="sv" id="sv'+n+'" value="'+E(x)+'"'+((r.services||[]).indexOf(x)>-1?" checked":"")+'><label for="sv'+n+'">'+E(x)+'</label>'}).join("")+'</div></fieldset>':"")
      +inp("price","Price",r.price==null?"":+r.price,'type="number" min="0" step="1" inputmode="decimal" placeholder="$"')+inp("scheduled_at","Date and time",local(r.scheduled_at),'type="datetime-local"')
      +inp("address","Address",r.address,'autocomplete="off" maxlength="240"',1)+(AREAS.length?sel("area","Area",AREAS,r.area,"Pick an area"):inp("area","Area",r.area,'autocomplete="off" maxlength="80"'))+inp("worker",E(WORKER),r.worker,'list="dls" autocomplete="off" maxlength="80"')+'<datalist id="dls">'+dl.map(function(x){return '<option value="'+E(x)+'">'}).join("")+'</datalist>'
      +sel("source","How they found you",SRC,r.source,"Not set")+inp("email","Email",r.email,'type="email" autocomplete="off" maxlength="200"')+'</form>'
      +(r.id?'<section><h3>Notes</h3><form class="note" id="nf"><input id="nt" placeholder="Add a note" aria-label="Add a note" autocomplete="off" maxlength="2000"><button class="btn line">Add</button></form><div class="log" style="margin-top:12px">'+(r.notes||[]).slice().reverse().map(function(n){return '<p>'+E(n.t)+'<small>'+E(n.by||"")+' '+E(when(n.at))+'</small></p>'}).join("")+'</div></section>':"")
      +(hist.length?'<section><h3>Other jobs</h3><div class="list">'+hist.map(function(x){return row(x,E(when(x.scheduled_at||x.created_at,{month:"short",day:"numeric"})),SN[x.stage])}).join("")+'</div></section>':"")
      +'</div><footer>'+(r.id?'<button class="btn bad" type="button" data-del>Delete</button>'+(r.imported?"":cp==="mkt"&&r.stage!=="lost"?'<button class="btn line" type="button" data-st="lost">Mark lost</button>':cp==="ops"?'<button class="btn line" type="button" data-st="cancelled">Cancel job</button>':""):'<span style="margin-right:auto"></span>')+'<button class="btn" type="button" data-save>'+(r.id?"Save":"Add lead")+'</button></footer></div></div>';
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
    if(!r.id){v.stage=v.scheduled_at?"booked":v.price?"quoted":"new";if(S.view==="imp")S.view="mkt"}
    else if(!r.imported&&v.scheduled_at&&!r.scheduled_at&&(r.stage==="new"||r.stage==="contacted"||r.stage==="quoted"))v.stage="booked";
    return save(r.id,Object.assign(v,extra||{}));
  }
  var busy=false;
  async function once(fn){if(busy)return;busy=true;try{await fn()}finally{busy=false}}
  document.addEventListener("click",function(e){
    var t=e.target,b=t.closest("button,a");
    var ac=$(".acct");if(ac&&ac.open&&!t.closest(".acct"))ac.open=false;
    if(t.classList.contains("scrim")){close();return}
    if(!b)return;var d=b.dataset;
    if(d.view){S.view=d.area==="pipe"?S.lastPipe||"mkt":d.view;S.q="";T.pw=null;draw();window.scrollTo(0,0);if(S.view==="settings"){ST.link="";loadConn();loadTeam();if(ST.tab==="onb")loadOnb()}if(S.view==="team"){loadTeam();loadAvail()}if(S.view==="sops"){loadTeam();loadSops()}}
    else if(d.stab){ST.tab=d.stab;if(S.view!=="settings"){S.view="settings";loadConn();loadTeam()}draw();if(d.stab==="onb")loadOnb()}
    else if(d.sv)sopDo(d)
    else if(d.ob)obDo(d,b)
    else if(d.aw){AV.week=ymd(addDays(AV.week,7*d.aw));AV.rows=null;draw();loadAvail()}
    else if(d.conn)connDo(d.conn);
    else if(d.gn)gSel(d.gn);
    else if("gclose" in d)gSel(null);
    else if(d.gz){var gc=$("#gc"),fz=gFit(gc);G.zoom=d.gz==="fit"?fz:Math.max(fz*.4,Math.min(fz*10,G.zoom*(d.gz==="in"?1.3:1/1.3)));if(d.gz==="fit"){G.yaw=.6;G.pitch=.36;gSel(null)}G.idle=Date.now()}
    else if("tpw" in d){T.pw=d.tpw||null;draw();var tp=$("#tpw");if(tp)tp.focus()}
    else if(d.trm){var em=d.trm,mm=(S.team||[]).find(function(x){return x.email===em});if(!confirm("Remove "+((mm&&mm.name)||em)+"? Their login stops working right away."))return;teamCall({action:"remove",email:em}).then(function(ok){if(ok){toast("Removed");loadTeam()}})}
    else if("new" in d)sheet({services:[],stage:"new",notes:[]});
    else if(d.col){S.cols[S.view]=d.col;draw()}
    else if("unimp" in d)once(async function(){var n=await commit({imported:false,stage:"new"});if(n){sheet(n);toast("Moved to Marketing")}})
    else if("retry" in d)load();
    else if("close" in d)close();
    else if("again" in d){var r=S.open;if(close())sheet({name:r.name,phone:r.phone,email:r.email,address:r.address,area:r.area,item:r.item,source:"Repeat customer",services:[],stage:"new",notes:[]})}
    else if("save" in d)once(async function(){var isNew=!S.open.id,n=await commit();if(n){close(true);toast(isNew?"Lead added":"Saved")}});
    else if(d.st)once(async function(){var k=d.st,ex={stage:k};if(k===S.open.stage&&!S.open.imported)return;ex.imported=false;if(k==="cancelled"&&!confirm("Cancel this job and send it to Retention?"))return;if(k==="lost"){var w=prompt("Why was it lost? (optional)");if(w===null)return;ex.lost_reason=w.trim()||null}var n=await commit(ex);if(n){if(k==="lost"||k==="cancelled"){close(true)}else sheet(n);toast("Moved to "+SN[k])}});
    else if("del" in d){var r2=S.open;if(!confirm("Delete "+(r2.name||"this lead")+"? This can't be undone."))return;once(async function(){var x=await db.from("biz_leads").delete().eq("id",r2.id).select("id");if(x.error||!x.data.length)return toast("Couldn't delete it");S.rows=S.rows.filter(function(y){return y.id!==r2.id});close(true);draw();toast("Deleted")})}
    else if(b.id==="out")db.auth.signOut().then(function(){try{sessionStorage.clear()}catch(x){}location.replace("/login.html")});
    else if(b.id==="switch"||"switch" in d)location.href="/login.html";
    else if(d.id){var row_=S.rows.find(function(x){return x.id===d.id});if(row_&&(!S.open||close()))sheet(row_)}
  });
  document.addEventListener("submit",function(e){
    e.preventDefault();
    if(e.target.id==="svf"){once(function(){return sopAdd(e.target)});return}
    if(e.target.id==="lf")$("[data-save]").click();
    if(e.target.id==="nf"){var t=$("#nt").value.trim();if(!t)return;once(async function(){var r=S.open,cur=S.rows.find(function(x){return x.id===r.id})||r,n=await commit({notes:(cur.notes||[]).concat([{t:t,at:new Date().toISOString(),by:S.home.name||S.email.split("@")[0]}])});if(n){sheet(n);$("#nt").focus()}})}
    if(e.target.id==="taf"){var tf=e.target,fd=function(n){return tf.elements[n]?tf.elements[n].value:""},nm=fd("name").trim(),em2=fd("email").trim().toLowerCase();if(fd("password").length<8)return toast("Use a password with 8 or more characters");teamCall({action:"add",email:em2,name:nm,role:fd("role")||"member",password:fd("password")}).then(function(ok){if(ok){tf.reset();toast("Login added for "+em2);loadTeam()}})}
    if(e.target.id==="tpf"){var who=T.pw,cur=(S.team||[]).find(function(x){return x.email===who}),pv=$("#tpw").value;if(!cur)return;if(pv.length<8)return toast("Use a password with 8 or more characters");teamCall({action:"add",email:who,name:cur.name||"",role:cur.role,password:pv}).then(function(ok){if(ok){T.pw=null;toast("Password saved for "+who);draw()}})}
    if(e.target.id==="pf"){var p=$("#np");if(p.value.length<8)return toast("Use 8 or more characters");db.auth.updateUser({password:p.value}).then(function(r){if(r.error)return toast("Couldn't change it: "+r.error.message);p.value="";toast("Password changed")})}
  });
  document.addEventListener("input",function(e){if(e.target.id==="q"){S.q=e.target.value;draw()}});
  document.addEventListener("click",function(e){var pg=OB.dv&&e.target.closest&&e.target.closest("#docv .pdfp");if(!pg)return;var b=pg.getBoundingClientRect();OB.dv.spot={page:+pg.dataset.page,x:+((e.clientX-b.left)/b.width).toFixed(4),y:+((e.clientY-b.top)/b.height).toFixed(4)};mark()});
  var grow=function(){document.querySelectorAll(".oq textarea").forEach(function(x){x.style.height="auto";x.style.height=x.scrollHeight+"px"})};
  document.addEventListener("change",function(e){var t=e.target,d=t.dataset;
    if(t.id==="docf"){var df=t.files[0];t.value="";once(function(){return docUpload(df)});return}
    if(d.trole){var em=d.trole,nr=t.value;db.rpc("biz_member_role",{p_email:em,p_role:nr}).then(function(r){toast(r.error?(r.error.message||"That didn\u2019t save"):"Position changed");loadTeam()})}
    else if(d.os!=null&&OB.draft){var s=OB.draft[+d.os],o=d.of!=null?s.fields[+d.of]:s;o[d.k]=t.type==="checkbox"?t.checked:t.value}
    if(e.target.id==="impf"){var f=e.target.files[0];e.target.value="";once(function(){return importFile(f)})}});
  document.addEventListener("input",function(e){var t=e.target,d=t.dataset;if(d.os!=null&&OB.draft&&t.type!=="checkbox"){var s=OB.draft[+d.os],o=d.of!=null?s.fields[+d.of]:s;o[d.k]=t.value;if(t.tagName==="TEXTAREA"){t.style.height="auto";t.style.height=t.scrollHeight+"px"}}});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"){if(OB.dv)return closeView();close()}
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
    if(h.data.portal){location.replace("/partner.html");return}
    S.biz=home==="all"?ask:home;
    var bz=await db.from("businesses").select("id,name,short,settings").eq("id",S.biz).maybeSingle();
    if(bz.error){S.err="Check your connection.";draw();return}
    if(!bz.data){location.replace("/login.html");return}
    var st=bz.data.settings||{};SERV=st.services||[];AREAS=st.areas||[];SRC=st.sources||["Referral","Website","Other"];ITEM=st.item_label||ITEM;HINT=st.item_hint||"";WORKER=st.worker_label||WORKER;
    document.title=bz.data.name+" \u00b7 Twister";$("#bn").textContent=bz.data.name;S.name=bz.data.name;S.short=bz.data.short||bz.data.name;
    S.home=h.data;S.email=s.user.email;
    $("#who").innerHTML=E(h.data.label);
    $("#menu").innerHTML='<p>'+E(s.user.email)+'<br>'+E(h.data.label)+'</p>'+(h.data.home==="all"?'<button class="btn line sw" type="button" data-switch>Switch business</button>':'')+'<button class="btn line" type="button" data-view="settings">Settings</button><button class="btn line" type="button" id="out">Sign out</button>';
    if(h.data.home==="all")$("#switch").hidden=false;
    $("#hdr").hidden=false;await load();loadTeam();
    var tm;db.channel("biz-"+S.biz).on("postgres_changes",{event:"*",schema:"public",table:"biz_leads",filter:"business=eq."+S.biz},function(){clearTimeout(tm);tm=setTimeout(load,400)}).on("postgres_changes",{event:"*",schema:"public",table:"biz_avail",filter:"business=eq."+S.biz},function(){if(S.view==="team")loadAvail()}).subscribe();
    document.addEventListener("visibilitychange",function(){if(!document.hidden)load()});
  })();
})();
