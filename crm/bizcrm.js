/* ---------- bizcrm.js: the Twister CRM for client businesses (Dec 30 2026) ----------
   Page: crm.html. Pipeline, Schedule, Customers, Knowledge graph, Team and Settings, with the tabs down the left side. Leads come from one table (biz_leads), fenced per business by the database.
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
  var S={biz:"",rows:null,view:"pipe",col:"new",q:"",lost:false,open:null,home:null,email:"",err:"",name:"",short:"",team:null};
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
    return stats()+'<div class="bar"><h1>Pipeline</h1>'+find()+'</div><div class="pick" role="group" aria-label="Stage">'+STAGES.map(function(s){return '<button type="button" data-col="'+s[0]+'" aria-pressed="'+(S.col===s[0])+'">'+s[1]+' '+by(s[0]).length+'</button>'}).join("")+'</div><section class="board">'+STAGES.map(function(s){var a=by(s[0]);return '<div class="col'+(S.col===s[0]?" on":"")+'" data-drop="'+s[0]+'"><h2>'+s[1]+'<span>'+a.length+(sum(a)?" · "+money(sum(a)):"")+'</span></h2>'+(a.map(card).join("")||'<p class="none">'+(S.q?"No matches":!S.rows.length&&s[0]==="new"?"No leads yet. Press New lead to add your first one.":s[0]==="paid"?"Paid jobs from the last month show here":"Nothing here yet")+'</p>')+'</div>'}).join("")+'</section>'+(lost.length?'<div class="lost"><button type="button" data-lost>'+(S.lost?"Hide":"Show")+' '+lost.length+' lost</button></div>'+(S.lost?'<div class="list">'+lost.map(function(r){return row(r,E(when(r.stage_at,{month:"short",day:"numeric"})),E(r.lost_reason||""))}).join("")+'</div>':""):"");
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
  function draw(quiet){
    document.querySelectorAll(".nav button").forEach(function(b){if(b.dataset.view===S.view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
    var m=$("#app"),ae=document.activeElement,f=ae&&ae.id==="q";
    if(quiet&&(S.view==="team"||S.view==="settings")&&ae&&m.contains(ae)&&ae.matches("input,select"))return;
    var pos=f?ae.selectionStart:0;
    if(!S.rows){m.innerHTML='<div class="boot">'+(S.err?'<div class="empty"><h2>Couldn\'t load your leads</h2><p>'+E(S.err)+'</p><button class="btn" type="button" data-retry>Try again</button></div>':"Loading")+'</div>';return}
    m.innerHTML=S.view==="sched"?sched():S.view==="cust"?cust():S.view==="graph"?graph():S.view==="team"?team():S.view==="settings"?settings():pipe();
    if(S.view==="graph"&&$("#gc"))gKick();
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
    var root=add("root","root",S.name||"Business",12),uniq=function(a){return Array.from(new Set(a.filter(Boolean)))},R=S.rows||[];
    // Only real data goes on the graph: a stage, service, area, source or person shows up once a lead uses it.
    var cats=[["stage","Pipeline",uniq(STAGES.map(function(s){return s[1]}).concat(["Lost"]).filter(function(n){return R.some(function(r){return SN[r.stage]===n})}))],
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
      +(r?'<p>'+E([SN[r.stage],r.item,r.price?money(r.price):""].filter(Boolean).join(" \u00b7 "))+'</p><button class="btn" type="button" data-id="'+E(r.id)+'">Open lead</button>':'<p>'+(n.type==="val"?kids.length+(kids.length===1?" lead":" leads"):n.type==="cat"?kids.length+" in "+E(n.label.toLowerCase()):(S.rows||[]).length+((S.rows||[]).length===1?" lead":" leads"))+'</p>')
      +(kids.length?'<div class="gk">'+kids.slice(0,40).map(function(k){return '<button type="button" data-gn="'+E(k.id)+'">'+E(k.label)+'</button>'}).join("")+(kids.length>40?'<span>'+(kids.length-40)+' more</span>':"")+'</div>':(n.type==="val"?'<p class="gs">No leads here yet.</p>':""))+'</div>';
  }
  function graph(){
    // Nothing to map yet: the orb alone in the middle, the same as the empty Public graph in the Twister Cache.
    if(!(S.rows||[]).length)return '<div class="bar"><h1>Knowledge graph</h1></div><div class="gwrap gempty"><svg viewBox="257 334 687 687" role="img" aria-label="Twister"><circle cx="600.5" cy="677.5" r="343.5"/><path class="orb-s" fill="none" stroke="#fff" stroke-width="49" stroke-linecap="round" d="M421 678A179.5 179.5 0 0 0 780 678A134.5 134.5 0 0 0 511 678A89.5 89.5 0 0 0 690 678A44.75 44.75 0 0 0 600.5 678"/></svg><b>Nothing to map yet</b><span>Your leads show up here as you add them, each tied to its stage, services, area, source and who it\u2019s assigned to.</span></div>';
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

  /* ---- Team (Dec 30 2026): who has a login for this business. Everyone on the team can see the list. The business's admin
     can add, reset and remove team members; an Omni Admin can do the same for admins too. Saved by the edge function "biz-team". ---- */
  var T={pw:null,busy:false};
  var canRun=function(){return S.home.home==="all"||(S.team||[]).some(function(m){return m.email===S.email.toLowerCase()&&m.role==="admin"})};
  var canTouch=function(m){return m.email!==S.email.toLowerCase()&&(S.home.home==="all"||(canRun()&&m.role==="member"))};
  var roleName=function(r){return (S.short||"Business")+(r==="admin"?" Admin":" Team")};
  async function loadTeam(){var r=await db.from("biz_members").select("email,name,role,added_at").eq("business",S.biz).order("added_at");if(!r.error){S.team=r.data;if(S.view==="team"||S.view==="graph")draw(true)}else if(S.view==="team")toast("Couldn't load the team")}
  async function teamCall(body){
    if(T.busy)return false;T.busy=true;
    try{var s=(await db.auth.getSession()).data.session,r=await fetch(C.supabaseUrl+"/functions/v1/biz-team",{method:"POST",headers:{"content-type":"application/json",apikey:C.supabaseAnonKey,authorization:"Bearer "+(s?s.access_token:"")},body:JSON.stringify(Object.assign({business:S.biz},body))}),j=await r.json().catch(function(){return {}});
      if(!r.ok||j.error){toast(j.error||"That didn't save. Try again.");return false}return true}
    catch(e){toast("Check your connection and try again.");return false}finally{T.busy=false}
  }
  function team(){
    var L=S.team,run=L&&canRun(),omni=S.home.home==="all";
    if(!L)return '<div class="bar"><h1>Team</h1></div><div class="boot">Loading</div>';
    return '<div class="bar"><h1>Team</h1></div>'+(L.length?'<div class="list">'+L.map(function(m){
        var me=m.email===S.email.toLowerCase(),t=canTouch(m);
        return '<div class="trow"><span><b>'+E(m.name||m.email.split("@")[0])+(me?" (you)":"")+'</b><small>'+E(m.email)+'</small></span><span>'+E(roleName(m.role))+'</span><span class="ta">'+(t?'<button class="btn line" type="button" data-tpw="'+E(m.email)+'">Set password</button><button class="btn bad" type="button" data-trm="'+E(m.email)+'">Remove</button>':"")+'</span></div>'
          +(T.pw===m.email?'<form class="tform" id="tpf"><label class="f">New password for '+E(m.email)+'<input id="tpw" type="password" autocomplete="new-password" minlength="8" required></label><button class="btn">Save password</button><button class="btn line" type="button" data-tpw="">Cancel</button></form>':"")}).join("")+'</div>'
      :'<div class="empty"><h2>No one yet</h2><p>'+(run?"Add the first login below.":"Your admin adds people here.")+'</p></div>')
      +(run?'<section class="tadd"><h2>Add a login</h2><form class="g" id="taf"><label class="f">Name<input name="name" autocomplete="off" maxlength="80" required></label><label class="f">Email<input name="email" type="email" autocomplete="off" maxlength="200" required></label>'
        +(omni?'<label class="f">Position<select name="role"><option value="member">'+E(roleName("member"))+'</option><option value="admin">'+E(roleName("admin"))+'</option></select></label>':"")
        +'<label class="f">Password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><div class="w"><button class="btn">Add login</button></div></form><p class="hintp">They sign in at the same sign-in page and land straight in '+E(S.name)+'. '+(omni?"Admins can add and remove team members. ":"")+'Team members can use the CRM and see this list, but can\u2019t change it.</p></section>'
      :'<p class="hintp">Only your admin can add or remove people.</p>');
  }

  /* ---- Settings (Dec 30 2026): the gear at the bottom of the side menu. Two tabs so far.
     Connector: a private, read-only link that lets this person's Claude see this one business's CRM (edge function "twister-mcp").
     The link is shown once when it's made; after that only "on since..." shows, with Make a new link and Turn off.
     Account: who is signed in, change password, sign out. ---- */
  var ST={tab:"conn",c:null,link:"",busy:false};
  var MCP=C.supabaseUrl+"/functions/v1/twister-mcp?key=";
  async function loadConn(){var r=await db.rpc("biz_connector_status",{b:S.biz});ST.c=r.error?{err:true}:r.data;if(S.view==="settings")draw(true)}
  function settings(){
    var tabs='<div class="pick stabs" role="group" aria-label="Settings"><button type="button" data-stab="conn" aria-pressed="'+(ST.tab==="conn")+'">Connector</button><button type="button" data-stab="acct" aria-pressed="'+(ST.tab==="acct")+'">Account</button></div>',body;
    if(ST.tab==="acct")body='<section class="tadd"><h2>Account</h2><p>'+E(S.email)+'<br><span class="hintp">'+E(S.home.label)+' \u00b7 '+E(S.name)+'</span></p><form id="pf" class="g" style="max-width:420px;grid-template-columns:1fr"><label class="f">New password<input id="np" type="password" autocomplete="new-password" minlength="8"></label><div><button class="btn line">Change password</button></div></form><div><button class="btn line" type="button" id="out">Sign out</button></div></section>';
    else{var c=ST.c,dt=function(t){return when(t,{month:"short",day:"numeric",year:"numeric"})};
      body='<section class="tadd"><h2>Claude connector</h2><p class="hintp">Connect Claude to '+E(S.name)+' and ask it about your leads, pipeline, schedule and customers. It can only read. It can\u2019t add, change or delete anything, and it only ever sees '+E(S.name)+'.</p>'
        +(!c?'<p class="hintp">Loading</p>':c.err?'<p class="warn">Couldn\u2019t load the connector. Check your connection.</p><div><button class="btn line" type="button" data-conn="load">Try again</button></div>'
        :ST.link?'<div class="warn"><b>Your connector link</b><p class="hintp" style="margin:4px 0 10px">Copy it now. For safety it\u2019s only shown this once.</p><input class="clink" id="clink" readonly value="'+E(ST.link)+'" aria-label="Connector link"><div class="act" style="margin-top:12px"><button class="btn" type="button" data-conn="copy">Copy link</button><button class="btn line" type="button" data-conn="done">Done</button></div></div>'
          +'<ol class="steps-l"><li>In Claude, open Settings, then Connectors.</li><li>Choose Add custom connector.</li><li>Name it Twister CRM, paste the link, and add it.</li><li>In a chat, ask something like \u201cWhat\u2019s on my schedule this week?\u201d</li></ol><p class="hintp">Treat the link like a password: anyone who has it can read this CRM. If it ever gets out, press Make a new link and the old one stops working.</p>'
        :c.on?'<p><b>Connector is on.</b> <span class="hintp">Link made '+E(dt(c.created_at))+'. '+(c.last_used_at?"Last used "+E(dt(c.last_used_at))+".":"Not used yet.")+'</span></p><div class="act"><button class="btn line" type="button" data-conn="make">Make a new link</button><button class="btn bad" type="button" data-conn="off">Turn off</button></div><p class="hintp">Making a new link turns the old one off.</p>'
        :'<div><button class="btn" type="button" data-conn="make">Get my connector link</button></div>')+'</section>'}
    return '<div class="bar"><h1>Settings</h1></div>'+tabs+body;
  }
  async function connDo(k){
    if(k==="load"){ST.c=null;draw();return loadConn()}
    if(k==="done"){ST.link="";draw();return loadConn()}
    if(k==="copy"){var el=$("#clink");try{await navigator.clipboard.writeText(ST.link);toast("Link copied")}catch(e){el.focus();el.select();toast("Press Cmd+C or Ctrl+C to copy")}return}
    if(ST.busy)return;
    if(k==="make"){if(ST.c&&ST.c.on&&!confirm("Make a new link? The old one stops working right away."))return;ST.busy=true;var r=await db.rpc("biz_connector_create",{b:S.biz});ST.busy=false;if(r.error||!r.data)return toast("Couldn\u2019t make the link. Try again.");ST.link=MCP+r.data;ST.c={on:true,created_at:new Date().toISOString()};draw()}
    if(k==="off"){if(!confirm("Turn the connector off? Claude will stop being able to read this CRM."))return;ST.busy=true;var x=await db.rpc("biz_connector_off",{b:S.biz});ST.busy=false;if(x.error)return toast("Couldn\u2019t turn it off. Try again.");ST.link="";toast("Connector turned off");loadConn()}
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
    if(d.view){S.view=d.view;S.q="";T.pw=null;draw();window.scrollTo(0,0);if(d.view==="team")loadTeam();if(d.view==="settings"){ST.link="";loadConn()}}
    else if(d.stab){ST.tab=d.stab;draw()}
    else if(d.conn)connDo(d.conn);
    else if(d.gn)gSel(d.gn);
    else if("gclose" in d)gSel(null);
    else if(d.gz){var gc=$("#gc"),fz=gFit(gc);G.zoom=d.gz==="fit"?fz:Math.max(fz*.4,Math.min(fz*10,G.zoom*(d.gz==="in"?1.3:1/1.3)));if(d.gz==="fit"){G.yaw=.6;G.pitch=.36;gSel(null)}G.idle=Date.now()}
    else if("tpw" in d){T.pw=d.tpw||null;draw();var tp=$("#tpw");if(tp)tp.focus()}
    else if(d.trm){var em=d.trm,mm=(S.team||[]).find(function(x){return x.email===em});if(!confirm("Remove "+((mm&&mm.name)||em)+"? Their login stops working right away."))return;teamCall({action:"remove",email:em}).then(function(ok){if(ok){toast("Removed");loadTeam()}})}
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
    if(e.target.id==="taf"){var tf=e.target,fd=function(n){return tf.elements[n]?tf.elements[n].value:""},nm=fd("name").trim(),em2=fd("email").trim().toLowerCase();if(fd("password").length<8)return toast("Use a password with 8 or more characters");teamCall({action:"add",email:em2,name:nm,role:fd("role")||"member",password:fd("password")}).then(function(ok){if(ok){tf.reset();toast("Login added for "+em2);loadTeam()}})}
    if(e.target.id==="tpf"){var who=T.pw,cur=(S.team||[]).find(function(x){return x.email===who}),pv=$("#tpw").value;if(!cur)return;if(pv.length<8)return toast("Use a password with 8 or more characters");teamCall({action:"add",email:who,name:cur.name||"",role:cur.role,password:pv}).then(function(ok){if(ok){T.pw=null;toast("Password saved for "+who);draw()}})}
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
    document.title=bz.data.name+" \u00b7 Twister";$("#bn").textContent=bz.data.name;S.name=bz.data.name;S.short=bz.data.short||bz.data.name;
    S.home=h.data;S.email=s.user.email;
    $("#who").innerHTML=E(h.data.label);
    $("#menu").innerHTML='<p>'+E(s.user.email)+'<br>'+E(h.data.label)+'</p>'+(h.data.home==="all"?'<button class="btn line sw" type="button" data-switch>Switch business</button>':'')+'<button class="btn line" type="button" data-view="settings">Settings</button><button class="btn line" type="button" id="out">Sign out</button>';
    if(h.data.home==="all")$("#switch").hidden=false;
    $("#hdr").hidden=false;await load();loadTeam();
    var tm;db.channel("biz-"+S.biz).on("postgres_changes",{event:"*",schema:"public",table:"biz_leads",filter:"business=eq."+S.biz},function(){clearTimeout(tm);tm=setTimeout(load,400)}).subscribe();
    document.addEventListener("visibilitychange",function(){if(!document.hidden)load()});
  })();
})();
