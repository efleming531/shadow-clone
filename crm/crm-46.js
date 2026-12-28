/* ---------- crm-46.js: D2D door log, recordings, numbers, daily doors (Dec 27 2026) ----------
   Loads last (from NAV_PAGES in crm-41o.js), after crm-45.js. Everything here is additive: remove it from NAV_PAGES to turn it off
   and the map goes back to the four plain buttons.

   1. Door log (Map page, the card that opens when you hold a house). Replaces the four buttons with staged outcomes:
        No answer            1 tap, saved
        No conversation      they answered and shut it down, 1 tap, saved
        Conversation         opens four qualified checks (all on; tap off the ones that failed) and the result:
                             Not interested (pick a reason) · Come back · Set appointment · Sat now (ran the session on the visit)
      Definitions (Eric, Dec 27): answer = someone came to the door. Qualified conversation = owns the home + a decision-maker at
      the door + we can install it + they heard what we do. Set = a dated appointment or a same-visit sit. Sit = presented through
      price. Close = signed and deposit paid. Install = job done. Close and install are read from the lead, never typed in here.
      Each door still goes through setPin (pin + knocks row from crm-9); this file then stamps the knocks row with the stage fields,
      the live playbook version and today's turf.
   2. Record: "Record" on the door card records the conversation on the phone (or attach an audio file). Saving the door uploads
      it to the private "d2d-recordings" bucket under the rep's email and adds a d2d_recordings row tied to that knock.
   3. Today's doors: a strip on the Map page shows today's neighborhood from d2d_turfs (picked each morning by the scheduled task,
      or with "Pick 100 doors here"). The app fills the door list from OpenStreetMap building outlines and draws them as small rings;
      rings disappear as doors get pins. If the building lookup fails the ring and the counter still work.
   4. Door lab page (D2D area): Numbers (the ladder doors > answers > conversations > qualified > sets > sits > closes > installs,
      rates, revenue per door and per hour, reasons, time of day, by rep), Recordings (play, notes, review) and Playbook (versions).
   Tables: knocks (new columns), d2d_recordings, d2d_turfs, d2d_playbook. Reps see their own doors and recordings; owners/admins see all. */
(function(){
  if(typeof renderMap!=="function"||typeof setPin!=="function"||typeof renderPinPanel!=="function"||typeof setView!=="function"||window.__doorlab)return;
  const DL=window.__doorlab={};

  /* ---------- constants ---------- */
  const CHECKS=[["q_owner","Owns the home"],["q_dm","Decision-maker"],["q_install","Can install"],["q_pitch","Heard the pitch"]];
  const REASONS=["Price","Timing","Not for us","Has lights","Needs spouse","Other"];
  const OUT={no_answer:"No answer",no_convo:"No conversation",not_interested:"Not interested",come_back:"Come back",set:"Set",sat:"Sat"};
  const PIN_FOR={no_answer:"not_home",no_convo:"not_int",not_interested:"not_int",come_back:"come_back",set:"lead",sat:"lead"};
  const LEGACY={not_home:"no_answer",not_int:"not_interested",come_back:"come_back",lead:"set"};
  const OVERPASS=["https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter"];
  const SKIP_BUILDING=new Set(["garage","garages","shed","carport","roof","commercial","retail","industrial","school","church","warehouse","barn","greenhouse","hut","service","kiosk","office","apartments","hospital","hotel","supermarket","university","college","public","civic","farm_auxiliary","stable","construction"]);
  const MIN_M2=70, MAX_M2=900, DOOR_HIT_M=18;

  const admin=()=>typeof isAdmin==="function"&&isAdmin();
  const h=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const say=t=>{try{toast(t)}catch(e){}};
  const repName=email=>{const t=(typeof team!=="undefined"?team:[]).find(x=>x.email===email);return (t&&t.name)||String(email||"").split("@")[0]||"Unknown"};
  const localDay=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  const dist=(a,b)=>{const R=6371000,t=x=>x*Math.PI/180,dLa=t(b.lat-a.lat),dLo=t(b.lng-a.lng);const q=Math.sin(dLa/2)**2+Math.cos(t(a.lat))*Math.cos(t(b.lat))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(q))};
  const rate=(a,b)=>b?Math.round(a/b*100)+"%":"–";
  const usd=n=>"$"+Math.round(+n||0).toLocaleString("en-US");
  const mmss=s=>{s=Math.max(0,Math.round(+s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
  DL.dist=dist;

  document.head.insertAdjacentHTML("beforeend",`<style>
  .dl{display:grid;gap:10px;margin:4px 0 2px}
  .dl-row{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}
  .dl-row.four{grid-template-columns:repeat(2,minmax(0,1fr))}
  .dl-row .pill,.dl-checks .pill,.dl-reasons .pill{justify-content:center;text-align:center;border-radius:14px;padding:13px 6px;font-size:13.5px;line-height:1.15;min-height:52px}
  .dl-row .pill.big{min-height:64px;font-size:14.5px;color:var(--ink)}
  .dl-row .pill:active,.dl-checks .pill:active,.dl-reasons .pill:active{transform:scale(.97)}
  .dl-checks{display:grid;gap:8px;grid-template-columns:repeat(2,minmax(0,1fr))}
  .dl-checks .pill[aria-pressed="true"]{border-color:var(--ok);color:var(--ink);background:rgba(143,209,158,.14)}
  .dl-checks .pill[aria-pressed="false"]{text-decoration:line-through;opacity:.75}
  .dl-reasons{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}
  .dl-cap{font-size:12px;color:var(--mute);text-align:center}
  .dl-cap b{color:var(--ink)}
  .dl-rec{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}
  .dl-rec .btn.on{background:var(--bad);border-color:var(--bad);color:#1a0b08}
  .dl-rec label.btn{cursor:pointer}
  .dl-rec input[type=file]{display:none}
  .dl-back{background:none;border:0;color:var(--mute);font-size:13px;cursor:pointer;justify-self:center;padding:4px 8px}
  .dlturf{display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin-bottom:10px}
  .dlturf b{font-size:15px}
  .dlturf .n{font-variant-numeric:tabular-nums;font-weight:700}
  .dlturf .why{flex-basis:100%;font-size:12.5px;color:var(--mute);line-height:1.4}
  .dlturf .sp{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
  #v-doorlab{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
  #v-doorlab[hidden]{display:none}
  #v-doorlab .bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  #v-doorlab .tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
  #v-doorlab .tile{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 14px;min-width:0}
  #v-doorlab .tile b{display:block;font-size:24px;font-variant-numeric:tabular-nums}
  #v-doorlab .tile span{font-size:12px;color:var(--mute)}
  #v-doorlab table{width:100%;border-collapse:collapse;font-size:14px}
  #v-doorlab th,#v-doorlab td{padding:9px 12px;text-align:right;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}
  #v-doorlab th{font-size:12px;font-weight:600;color:var(--mute)}
  #v-doorlab th:first-child,#v-doorlab td:first-child{text-align:left}
  #v-doorlab tr:last-child td{border-bottom:0}
  #v-doorlab .tw{overflow-x:auto}
  #v-doorlab .note{padding:10px 16px;font-size:12.5px;color:var(--mute);line-height:1.5}
  #v-doorlab .rec{padding:12px 16px;border-bottom:1px solid var(--line);display:grid;gap:8px}
  #v-doorlab .rec:last-child{border-bottom:0}
  #v-doorlab .rec .top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:14px}
  #v-doorlab .rec .top time{color:var(--mute);font-size:12.5px}
  #v-doorlab .rec .top .who{margin-left:auto;color:var(--mute);font-size:12.5px}
  #v-doorlab .rec audio{width:100%}
  #v-doorlab .rec textarea,#v-doorlab .pb textarea,#v-doorlab .pb input{width:100%;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:9px 12px;font:inherit;color:inherit}
  #v-doorlab .pb{padding:12px 16px;display:grid;gap:8px}
  @media (max-width:800px){#v-doorlab .tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
  </style>`);

  /* ================= 1. Door log on the pin card ================= */
  let st=null;                       // {key, step:"start"|"convo"|"reason", checks:{...}}
  let playbook="", playbooks=[];
  const draftKey=()=>pinDraft?pinDraft.lat+","+pinDraft.lng:"";
  function state(){
    const k=draftKey();
    if(!st||st.key!==k)st={key:k,step:"start",checks:{q_owner:true,q_dm:true,q_install:true,q_pitch:true}};
    return st;
  }
  const allOn=s=>CHECKS.every(([k])=>s.checks[k]);

  function recHTML(){
    const on=rec.mr&&rec.mr.state==="recording"&&rec.key===draftKey();
    const have=!on&&rec.blob&&rec.key===draftKey();
    if(!canRecord()&&!have)return `<div class="dl-rec"><label class="btn sm">Attach audio<input type="file" accept="audio/*" data-dl-file></label></div>`;
    return `<div class="dl-rec"><button type="button" class="btn sm${on?" on":""}" data-dl-rec="1">${on?"■ Stop":"● Record"}</button>`
      +`<span class="hint" id="dlRecT">${on?"Recording "+mmss((Date.now()-rec.start)/1000):have?"Recording ready ("+mmss(rec.dur)+"). It uploads when you save the door.":"Hit Record before you knock."}</span>`
      +(on||have?"":`<label class="btn sm ghost">Attach audio<input type="file" accept="audio/*" data-dl-file></label>`)
      +(have?`<button type="button" class="btn sm ghost" data-dl-recx="1">Discard</button>`:"")+`</div>`;
  }
  function doorHTML(){
    const s=state();
    let body="";
    if(s.step==="start")body=`<div class="dl-row"><button type="button" class="pill big" data-dl-out="no_answer">No answer</button><button type="button" class="pill big" data-dl-out="no_convo">No conversation</button><button type="button" class="pill big" data-dl-step="convo" style="border-color:var(--glow)">Conversation</button></div>`;
    else if(s.step==="convo")body=`<div class="dl-cap">Tap off anything that wasn't true. This door counts as <b>${allOn(s)?"a qualified conversation":"not qualified"}</b>.</div>`
      +`<div class="dl-checks">${CHECKS.map(([k,n])=>`<button type="button" class="pill" data-dl-check="${k}" aria-pressed="${!!s.checks[k]}">${n}</button>`).join("")}</div>`
      +`<div class="dl-row four"><button type="button" class="pill big" data-dl-step="reason">Not interested</button><button type="button" class="pill big" data-dl-out="come_back">Come back</button><button type="button" class="pill big" data-dl-out="set" style="border-color:var(--glow)">Set appointment</button><button type="button" class="pill big" data-dl-out="sat" style="border-color:var(--glow)">Sat now</button></div>`
      +`<button type="button" class="dl-back" data-dl-step="start">Back</button>`;
    else body=`<div class="dl-cap">Why not?</div><div class="dl-reasons">${REASONS.map(r=>`<button type="button" class="pill" data-dl-out="not_interested" data-dl-reason="${h(r)}">${h(r)}</button>`).join("")}</div><button type="button" class="dl-back" data-dl-step="convo">Back</button>`;
    return `<div class="dl" id="dlDoor">${recHTML()}${body}</div>`;
  }
  function decorate(){
    const card=document.querySelector("#pinPanel .pinpanel"); if(!card||!pinDraft)return;
    const old=card.querySelector(".pins-st"); if(!old)return;         // pins that belong to a lead keep "Open lead"
    if(card.querySelector("#dlDoor"))card.querySelector("#dlDoor").remove();
    old.style.setProperty("display","none","important");
    old.insertAdjacentHTML("beforebegin",doorHTML());
  }
  const _rpp=renderPinPanel;
  renderPinPanel=function(){
    const r=_rpp.apply(this,arguments);
    try{decorate()}catch(e){const o=document.querySelector("#pinPanel .pins-st");if(o)o.style.removeProperty("display")}
    return r;
  };

  let saving=false;
  async function saveDoor(outcome,reason){
    if(saving||!pinDraft)return; saving=true;
    const p={...pinDraft}, s=state(), convo=["not_interested","come_back","set","sat"].includes(outcome);
    const extras={outcome,answered:outcome!=="no_answer",convo,reason:reason||null,playbook:playbook||null,revisit:!!p.existing,
      q_owner:convo?!!s.checks.q_owner:null,q_dm:convo?!!s.checks.q_dm:null,q_install:convo?!!s.checks.q_install:null,q_pitch:convo?!!s.checks.q_pitch:null,
      note:((document.querySelector("#pinNote")||{}).value||"").trim()||null,
      turf_id:turf&&dist(p,turf)<=turf.radius_m*1.4?turf.id:null};
    const qualified=convo&&allOn(s);
    try{
      const audio=await takeAudio(draftKey());
      const prev=await lastKnockId();
      await setPin(PIN_FOR[outcome]);                               // pin + knocks row (crm-9), or the new-lead sheet for set / sat
      let id=await lastKnockId(), row=null;
      if(id&&id!==prev){const r=await db.from("knocks").update(extras).eq("id",id).select("*").maybeSingle();row=r.data}
      else{const r=await db.from("knocks").insert({...extras,status:PIN_FOR[outcome],lat:p.lat,lng:p.lng,address:[p.address,p.town].filter(Boolean).join(", ")||null,pin_id:p.existing?p.id:null}).select("*").maybeSingle();row=r.data}
      if(!row)say("Door saved, but the details didn't stick. Check your signal.");
      else{myKnocks.unshift(row);drawTurfStrip()}
      if(audio)uploadAudio(audio,row,p,outcome,qualified);
      st=null;
    }catch(e){say("Couldn't save that door. Try again.")}
    finally{saving=false}
  }
  async function lastKnockId(){
    try{const {data}=await db.from("knocks").select("id").eq("rep",me).order("created_at",{ascending:false}).limit(1);return data&&data[0]?data[0].id:null}catch(e){return null}
  }

  /* ================= 2. Recording ================= */
  const rec={mr:null,chunks:[],start:0,blob:null,mime:"",dur:0,key:"",stream:null,tick:null};
  const canRecord=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
  function pickMime(){for(const m of ["audio/mp4","audio/webm;codecs=opus","audio/webm","audio/ogg"]){try{if(MediaRecorder.isTypeSupported(m))return m}catch(e){}}return ""}
  async function startRec(){
    if(!canRecord()){say("This browser can't record. Use Attach audio.");return}
    try{
      rec.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
      const mime=pickMime(); rec.mr=mime?new MediaRecorder(rec.stream,{mimeType:mime,audioBitsPerSecond:48000}):new MediaRecorder(rec.stream);
      rec.mime=rec.mr.mimeType||mime||"audio/webm"; rec.chunks=[]; rec.blob=null; rec.start=Date.now(); rec.key=draftKey();
      rec.mr.ondataavailable=e=>{if(e.data&&e.data.size)rec.chunks.push(e.data)};
      rec.mr.start(1000);
      clearInterval(rec.tick); rec.tick=setInterval(()=>{const t=document.querySelector("#dlRecT");if(t&&rec.mr&&rec.mr.state==="recording")t.textContent="Recording "+mmss((Date.now()-rec.start)/1000)},1000);
      decorate();
    }catch(e){say("Allow the microphone to record doors.")}
  }
  function stopRec(){
    return new Promise(res=>{
      if(!rec.mr||rec.mr.state==="inactive"){res(rec.blob);return}
      rec.mr.onstop=()=>{
        rec.dur=(Date.now()-rec.start)/1000; rec.blob=new Blob(rec.chunks,{type:rec.mime});
        try{rec.stream.getTracks().forEach(t=>t.stop())}catch(e){}
        clearInterval(rec.tick); res(rec.blob);
      };
      try{rec.mr.stop()}catch(e){res(null)}
    });
  }
  function clearRec(){rec.blob=null;rec.chunks=[];rec.key="";rec.dur=0;rec.mr=null}
  async function takeAudio(key){
    if(rec.key!==key)return null;
    const blob=await stopRec(); if(!blob||!blob.size){clearRec();return null}
    const a={blob,mime:rec.mime,dur:rec.dur}; clearRec(); return a;
  }
  const extFor=m=>/mp4|m4a|aac/.test(m)?"m4a":/webm/.test(m)?"webm":/ogg/.test(m)?"ogg":/mpeg|mp3/.test(m)?"mp3":/wav/.test(m)?"wav":"audio";
  async function uploadAudio(a,knock,p,outcome,qualified,tries){
    tries=tries||0;
    const id=(knock&&knock.id)||(crypto.randomUUID?crypto.randomUUID():String(Date.now()));
    const path=`${me}/${localDay()}/${id}.${extFor(a.mime||"")}`;
    try{
      const up=await db.storage.from("d2d-recordings").upload(path,a.blob,{contentType:a.mime||"application/octet-stream",upsert:true});
      if(up.error)throw up.error;
      const ins=await db.from("d2d_recordings").insert({knock_id:knock?knock.id:null,file_path:path,mime:a.mime,bytes:a.blob.size,duration_sec:a.dur?Math.round(a.dur):null,
        address:[p.address,p.town].filter(Boolean).join(", ")||(knock&&knock.address)||null,outcome,qualified:!!qualified,playbook:playbook||null});
      if(ins.error)throw ins.error;
      say("Door saved with its recording");
    }catch(e){
      if(tries<2){setTimeout(()=>uploadAudio(a,knock,p,outcome,qualified,tries+1),4000*(tries+1));return}
      say("The recording didn't upload. Check your signal.");
    }
  }
  function fileDur(file){return new Promise(res=>{try{const a=document.createElement("audio");a.preload="metadata";a.onloadedmetadata=()=>res(isFinite(a.duration)?a.duration:0);a.onerror=()=>res(0);a.src=URL.createObjectURL(file)}catch(e){res(0)}})}

  /* ================= 3. Today's doors ================= */
  let turf=null, turfTried=false, myKnocks=[], filling=false, turfMsg="";
  async function loadTurf(){
    try{
      const [t,k,pb]=await Promise.all([
        db.from("d2d_turfs").select("*").eq("day",localDay()).order("created_at",{ascending:false}).limit(5),
        db.from("knocks").select("id,lat,lng,turf_id,outcome,created_at").eq("rep",me).gte("created_at",new Date(new Date().setHours(0,0,0,0)).toISOString()).limit(1000),
        db.from("d2d_playbook").select("*").order("started_at",{ascending:false})]);
      turf=(t.data||[]).find(x=>!x.rep||x.rep===me)||null;
      myKnocks=k.data||[]; playbooks=pb.data||[]; playbook=((playbooks.find(x=>x.active)||{}).version)||"";
    }catch(e){}
    turfTried=true; drawTurfStrip(); try{drawPins()}catch(e){}
    if(turf&&!turf.doors&&view==="map")fillDoors();
  }
  function areaM2(g){
    if(!g||g.length<4)return 0;
    const la0=g[0].lat*Math.PI/180,kx=111320*Math.cos(la0),ky=110540;let a=0;
    for(let i=0;i<g.length-1;i++){const x1=(g[i].lon-g[0].lon)*kx,y1=(g[i].lat-g[0].lat)*ky,x2=(g[i+1].lon-g[0].lon)*kx,y2=(g[i+1].lat-g[0].lat)*ky;a+=x1*y2-x2*y1}
    return Math.abs(a)/2;
  }
  function toDoors(elements,center,target){
    const out=[];
    (elements||[]).forEach(e=>{
      const t=e.tags||{},g=e.geometry; if(!g||!g.length)return;
      if(SKIP_BUILDING.has(t.building)||t.amenity||t.shop||t.office)return;
      const a=areaM2(g); if(a<MIN_M2||a>MAX_M2)return;
      const n=g.length-1||1;let la=0,lo=0;for(let i=0;i<n;i++){la+=g[i].lat;lo+=g[i].lon}
      const d={lat:+(la/n).toFixed(6),lng:+(lo/n).toFixed(6)};
      if(t["addr:housenumber"]&&t["addr:street"])d.address=t["addr:housenumber"]+" "+t["addr:street"];
      d._d=dist(center,d); out.push(d);
    });
    out.sort((a,b)=>a._d-b._d);
    const pick=out.slice(0,target), route=[];
    if(!pick.length)return [];
    let cur=pick.reduce((m,d)=>(d.lng<m.lng?d:m),pick[0]);            // start at the west edge and walk house to house
    const left=new Set(pick);
    while(cur){route.push(cur);left.delete(cur);let best=null,bd=Infinity;left.forEach(d=>{const x=dist(cur,d);if(x<bd){bd=x;best=d}});cur=best}
    return route.map((d,i)=>{const o={n:i+1,lat:d.lat,lng:d.lng};if(d.address)o.address=d.address;return o});
  }
  DL.toDoors=toDoors; DL.areaM2=areaM2;
  async function overpass(lat,lng,r){
    const q=`[out:json][timeout:25];way["building"](around:${Math.round(r)},${lat},${lng});out tags geom qt;`;
    let last=null;
    for(const url of OVERPASS){
      try{
        const res=await fetch(url,{method:"POST",body:"data="+encodeURIComponent(q),headers:{"Content-Type":"application/x-www-form-urlencoded"},signal:AbortSignal.timeout?AbortSignal.timeout(30000):undefined});
        if(!res.ok)throw new Error("HTTP "+res.status);
        const j=await res.json(); return j.elements||[];
      }catch(e){last=e}
    }
    throw last||new Error("lookup failed");
  }
  async function fillDoors(){
    if(!turf||filling)return; filling=true; turfMsg="Finding the houses…"; drawTurfStrip();
    try{
      let doors=[],r=turf.radius_m||450;
      for(let i=0;i<3&&doors.length<(turf.target||100);i++){doors=toDoors(await overpass(turf.lat,turf.lng,r),turf,turf.target||100);if(doors.length<(turf.target||100))r=Math.round(r*1.45)}
      if(!doors.length)throw new Error("none");
      const up=await db.from("d2d_turfs").update({doors,status:"filled",radius_m:r,filled_at:new Date().toISOString()}).eq("id",turf.id).select("*").maybeSingle();
      turf=up.data||{...turf,doors,radius_m:r}; turfMsg="";
    }catch(e){turfMsg="Couldn't load the house outlines. The ring and the count still work; hold each house to log it."}
    filling=false; drawTurfStrip(); try{drawPins()}catch(e){}
  }
  async function newTurfHere(){
    if(typeof mapObj==="undefined"||!mapObj)return;
    const c=mapObj.getCenter(); let town="",name="Picked on the map";
    try{const g=await reverseGeo(c.lat,c.lng);town=g.town||"";if(g.address)name="Around "+g.address.replace(/^\d+\s*/,"")}catch(e){}
    const {data,error}=await db.from("d2d_turfs").insert({day:localDay(),rep:admin()?null:me,name,town,lat:c.lat,lng:c.lng,reason:"Picked by hand on the map."}).select("*").single();
    if(error){say("Couldn't save that area");return}
    turf=data; drawTurfStrip(); fillDoors();
  }
  function doorsLeft(){
    if(!turf||!turf.doors)return [];
    const near=(pins||[]).filter(p=>Math.abs(p.lat-turf.lat)<.02&&Math.abs(p.lng-turf.lng)<.03);
    return turf.doors.filter(d=>!near.some(p=>dist(p,d)<DOOR_HIT_M));
  }
  function drawTurfStrip(){
    const v=document.querySelector("#v-map"); if(!v||!v.dataset.built||!turfTried)return;
    let el=document.querySelector("#dlTurf");
    if(!el){v.insertAdjacentHTML("afterbegin",'<div id="dlTurf" class="dlturf"></div>');el=document.querySelector("#dlTurf")}
    if(!turf){el.innerHTML=`<b>Today's doors</b><span class="hint">No neighborhood picked for today yet.</span><span class="sp"><button type="button" class="btn sm" data-dl-turf="new">Pick 100 doors here</button></span>`;return}
    const done=myKnocks.filter(k=>k.turf_id===turf.id).length, total=turf.target||100;
    el.innerHTML=`<b>Today's doors</b><span>${h(turf.name)}${turf.town?", "+h(turf.town):""}</span><span class="n">${done} / ${total}</span>`
      +`<span class="sp"><button type="button" class="btn sm primary" data-dl-turf="go">Go there</button>${turf.doors?"":`<button type="button" class="btn sm" data-dl-turf="fill">Load houses</button>`}<button type="button" class="btn sm ghost" data-dl-turf="new">Pick 100 doors here</button></span>`
      +(turf.reason||turfMsg?`<span class="why">${h(turfMsg||turf.reason)}</span>`:"");
  }
  function drawTurfLayer(){
    if(!turf||typeof mapObj==="undefined"||!mapObj||!window.L||typeof pinLayer==="undefined"||!pinLayer)return;
    const ring=L.circle([turf.lat,turf.lng],{radius:turf.radius_m||450,interactive:false,color:"#ffffff",weight:1.5,dashArray:"6 8",fill:false,opacity:.8}).addTo(pinLayer);
    if(ring.bringToBack)ring.bringToBack();
    doorsLeft().forEach(d=>{
      L.circleMarker([d.lat,d.lng],{radius:6,color:"#ffffff",weight:2,fillColor:"#ffffff",fillOpacity:.12})
        .on("click",ev=>{if(window.L&&L.DomEvent)L.DomEvent.stopPropagation(ev);dropPin(d.lat,d.lng)}).addTo(pinLayer);
    });
  }
  const _dp=drawPins;
  drawPins=function(){const r=_dp.apply(this,arguments);try{drawTurfLayer()}catch(e){}return r};
  const _rm=renderMap;
  let autoFilled=false;
  renderMap=function(){
    const r=_rm.apply(this,arguments);
    try{
      if(!turfTried&&typeof me!=="undefined"&&me&&db)loadTurf();
      else{drawTurfStrip();if(turf&&!turf.doors&&!filling&&!autoFilled){autoFilled=true;fillDoors()}}
    }catch(e){}
    return r;
  };

  /* ================= 4. Door lab page ================= */
  TAB_NAMES.doorlab="Door lab";
  function addTab(a){if(Array.isArray(a)&&a.includes("map")&&!a.includes("doorlab"))a.splice((a.includes("field")?a.indexOf("field"):a.indexOf("map"))+1,0,"doorlab")}
  try{Object.values(ROLE_TABS).forEach(addTab)}catch(e){}
  const _rt=renderTabs;
  renderTabs=function(){try{addTab(myTabs())}catch(e){}return _rt.apply(this,arguments)};
  document.querySelector("main").insertAdjacentHTML("beforeend",'<section id="v-doorlab" hidden></section>');

  let sub="numbers", range="7", repF="", verF="", data=null, loading=false, recs=null;
  function bounds(){const e=new Date(),s=new Date();s.setHours(0,0,0,0);if(range==="7")s.setDate(s.getDate()-6);else if(range==="30")s.setDate(s.getDate()-29);else if(range==="all")return [new Date(0),e];return [s,e]}
  async function loadLab(){
    if(loading)return; loading=true;
    const [s,e]=bounds();
    try{
      const [k,sh,pb]=await Promise.all([
        db.from("knocks").select("*").gte("created_at",s.toISOString()).lte("created_at",e.toISOString()).order("created_at",{ascending:false}).limit(10000),
        db.from("shifts").select("*").lte("started_at",e.toISOString()).or(`ended_at.is.null,ended_at.gte.${s.toISOString()}`).limit(3000),
        db.from("d2d_playbook").select("*").order("started_at",{ascending:false})]);
      data={knocks:k.data||[],shifts:sh.data||[]}; playbooks=pb.data||playbooks; playbook=((playbooks.find(x=>x.active)||{}).version)||playbook;
    }catch(err){data={knocks:[],shifts:[]}}
    loading=false; renderLab();
  }
  async function loadRecs(){
    try{const {data:d}=await db.from("d2d_recordings").select("*").order("created_at",{ascending:false}).limit(200);recs=d||[]}catch(e){recs=[]}
    renderLab();
  }
  /* the lead a knock turned into: the pin's lead, or the lead saved at the same spot */
  function leadFor(k,L,P){
    if(k.pin_id){const p=P.find(x=>x.id===k.pin_id);if(p&&p.lead_id){const l=L.find(x=>x.id===p.lead_id);if(l)return l}}
    return L.find(l=>l.lat!=null&&Math.abs(+l.lat-k.lat)<1e-6&&Math.abs(+l.lng-k.lng)<1e-6)||null;
  }
  const SAT_SALES=new Set(["s_follow","s_won","s_installed","s_lost"]), WONSET=new Set(["s_won","s_installed"]);
  function stageOf(k,L,P){
    const oc=k.outcome||LEGACY[k.status]||null;
    const o={door:1,answer:k.answered!=null?!!k.answered:(k.status&&k.status!=="not_home"),convo:k.convo!=null?!!k.convo:(k.outcome?false:["not_int","come_back","lead"].includes(k.status)),
      qual:!!k.qualified,set:oc==="set"||oc==="sat",sit:oc==="sat",close:false,install:false,sold:0,installed:0,cancel:false};
    if(o.set){
      const l=leadFor(k,L,P),s=(l&&l.st)||{};
      if(l){
        if(SAT_SALES.has(s.sales)||s.ops||s.marketing==="m_qual")o.sit=true;
        if(WONSET.has(s.sales)||s.ops){o.close=true;o.sit=true;o.sold=+l.price||0}
        if(s.ops==="o_installed"||s.sales==="s_installed"){o.install=true;o.installed=+l.price||0}
        if(s.retention&&s.retention!=="r_saved")o.cancel=true;
      }
    }
    return o;
  }
  function ladder(knocks,shifts,L,P,from,to){
    const t={door:0,answer:0,convo:0,qual:0,set:0,sit:0,close:0,install:0,sold:0,installed:0,cancel:0,ms:0};
    knocks.forEach(k=>{const s=stageOf(k,L,P);["door","answer","convo","qual","set","sit","close","install","cancel"].forEach(x=>{if(s[x])t[x]++});t.sold+=s.sold;t.installed+=s.installed});
    (shifts||[]).forEach(x=>{const a=Math.max(+new Date(x.started_at),+from),b=Math.min(x.ended_at?+new Date(x.ended_at):(x.last_at?+new Date(x.last_at):Date.now()),+to);t.ms+=Math.max(0,b-a)});
    return t;
  }
  DL.ladder=ladder; DL.stageOf=stageOf;
  const tile=(n,v,sub2)=>`<div class="tile"><b>${v}</b><span>${n}${sub2?" · "+sub2:""}</span></div>`;
  function numbersHTML(){
    if(!data)return `<div class="panel"><div class="note">Loading…</div></div>`;
    const [from,to]=bounds(),L=typeof leads!=="undefined"?leads:[],P=typeof pins!=="undefined"?pins:[];
    const rep=admin()?repF:me;
    const kn=data.knocks.filter(k=>(!rep||k.rep===rep)&&(!verF||k.playbook===verF)), sh=data.shifts.filter(x=>!rep||x.rep===rep);
    const t=ladder(kn,sh,L,P,from,to), hrs=t.ms/36e5;
    const rows=[["Doors knocked",t.door,""],["Answers",t.answer,rate(t.answer,t.door)+" of doors"],["Conversations",t.convo,rate(t.convo,t.answer)+" of answers"],
      ["Qualified conversations",t.qual,rate(t.qual,t.convo)+" of conversations"],["Sets",t.set,rate(t.set,t.qual)+" of qualified"],["Sits",t.sit,rate(t.sit,t.set)+" of sets"],
      ["Closes",t.close,rate(t.close,t.sit)+" of sits"],["Installs",t.install,rate(t.install,t.close)+" of closes"]];
    const reasons={},failed={};
    kn.forEach(k=>{if(k.outcome==="not_interested")reasons[k.reason||"No reason"]=(reasons[k.reason||"No reason"]||0)+1;
      if(k.convo&&!k.qualified)CHECKS.forEach(([c,n])=>{if(k[c]===false)failed[n]=(failed[n]||0)+1})});
    const blocks=[[0,12,"Before noon"],[12,14,"12 to 2"],[14,16,"2 to 4"],[16,18,"4 to 6"],[18,24,"After 6"]].map(([a,b,n])=>{const list=kn.filter(k=>{const hr=new Date(k.created_at).getHours();return hr>=a&&hr<b});return [n,ladder(list,[],L,P,from,to)]}).filter(x=>x[1].door);
    const reps=[...new Set(data.knocks.map(k=>k.rep))];
    const list=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([n,c])=>`${h(n)} ${c}`).join(" · ");
    return `<div class="tiles">${tile("Doors",t.door,hrs>.2?(t.door/hrs).toFixed(1)+" an hour":"")}${tile("Qualified conversations",t.qual,rate(t.qual,t.door)+" of doors")}${tile("Sets",t.set,rate(t.set,t.qual)+" of qualified")}${tile("Closes",t.close,usd(t.sold)+" sold")}
      ${tile("Sold per door",t.door?usd(t.sold/t.door):"–","")}${tile("Sold per hour",hrs>.2?usd(t.sold/hrs):"–",hrs>.2?hrs.toFixed(1)+" hours on shift":"start a shift to track hours")}${tile("Installed per door",t.door?usd(t.installed/t.door):"–","")}${tile("Installed per hour",hrs>.2?usd(t.installed/hrs):"–","the number to max out")}</div>
    <div class="panel"><div class="hd"><h2>The ladder</h2><p>Each rate is measured against the step above it. Doors are grouped by the day they were knocked, so closes and installs fill in later.</p></div>
      <div class="tw"><table><thead><tr><th>Step</th><th>Count</th><th>Rate</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div>
      ${t.cancel?`<div class="note">${t.cancel} sold job${t.cancel===1?"":"s"} from these doors cancelled.</div>`:""}</div>
    ${blocks.length?`<div class="panel"><div class="hd"><h2>Time of day</h2></div><div class="tw"><table><thead><tr><th>When</th><th>Doors</th><th>Answer rate</th><th>Qualified</th><th>Sets</th></tr></thead><tbody>${blocks.map(([n,b])=>`<tr><td>${n}</td><td>${b.door}</td><td>${rate(b.answer,b.door)}</td><td>${b.qual}</td><td>${b.set}</td></tr>`).join("")}</tbody></table></div></div>`:""}
    ${Object.keys(reasons).length||Object.keys(failed).length?`<div class="panel"><div class="hd"><h2>Why doors didn't move</h2></div><div class="note">${Object.keys(reasons).length?`<b>Not interested:</b> ${list(reasons)}<br>`:""}${Object.keys(failed).length?`<b>Not qualified because:</b> ${list(failed)}`:""}</div></div>`:""}
    ${admin()&&!repF&&reps.length>1?`<div class="panel"><div class="hd"><h2>By rep</h2></div><div class="tw"><table><thead><tr><th>Rep</th><th>Doors</th><th>Answers</th><th>Qualified</th><th>Sets</th><th>Sits</th><th>Closes</th><th>Sold</th></tr></thead><tbody>${reps.map(r=>[r,ladder(data.knocks.filter(k=>k.rep===r&&(!verF||k.playbook===verF)),[],L,P,from,to)]).sort((a,b)=>b[1].door-a[1].door).map(([r,x])=>`<tr><td>${h(repName(r))}</td><td>${x.door}</td><td>${x.answer}</td><td>${x.qual}</td><td>${x.set}</td><td>${x.sit}</td><td>${x.close}</td><td>${usd(x.sold)}</td></tr>`).join("")}</tbody></table></div></div>`:""}
    ${t.door?"":`<div class="panel"><div class="empty"><h3>No doors in this range</h3>Open the Map, start knocking, and log each house.</div></div>`}`;
  }
  function recsHTML(){
    if(recs===null){loadRecs();return `<div class="panel"><div class="note">Loading…</div></div>`}
    const mine=(myKnocks||[]).slice(0,40);
    const up=`<div class="panel"><div class="hd"><h2>Add a recording</h2><p>For audio recorded outside the app (Voice Memos). Pick the file, then the door it belongs to.</p></div><div class="pb"><div class="bar"><label class="btn sm">Choose audio<input type="file" accept="audio/*" data-dl-upfile style="display:none"></label><span class="hint" id="dlUpName">No file chosen</span></div></div></div>`;
    if(!recs.length)return up+`<div class="panel"><div class="empty"><h3>No recordings yet</h3>On the Map, hold a house, hit Record, knock, then log the door.</div></div>`;
    return up+`<div class="panel"><div class="hd"><h2>Recordings</h2><p>${admin()?"Every rep's doors.":"Your doors."} Transcripts and step scores show here once a recording has been reviewed.</p></div>
      ${recs.map(r=>`<div class="rec" data-rec="${h(r.id)}"><div class="top"><time>${typeof fmtWhen==="function"?h(fmtWhen(r.created_at)):""}</time><b>${h(r.address||"Address not found")}</b>
        <span class="tag">${h(OUT[r.outcome]||r.outcome||"")}</span>${r.qualified?'<span class="tag ok">Qualified</span>':""}${r.playbook?`<span class="tag">${h(r.playbook)}</span>`:""}${r.reviewed_at?'<span class="tag ok">Reviewed</span>':""}
        <span class="who">${admin()?h(repName(r.rep))+" · ":""}${r.duration_sec?mmss(r.duration_sec):""}</span></div>
        <div class="bar"><button type="button" class="btn sm" data-dl-play="${h(r.id)}">▶ Play</button><span class="hint">${r.status==="uploaded"?"Waiting for review":h(r.status)}</span></div>
        ${r.summary?`<div class="note" style="padding:0">${h(r.summary)}</div>`:""}
        ${r.scores&&typeof r.scores==="object"?`<div class="note" style="padding:0">${Object.entries(r.scores).map(([k,v])=>`${h(k)}: <b>${h(typeof v==="object"?JSON.stringify(v):v)}</b>`).join(" · ")}</div>`:""}
        ${admin()?`<textarea rows="2" placeholder="Coaching note for this door" data-dl-coach="${h(r.id)}">${h(r.coach||"")}</textarea><div class="bar"><button type="button" class="btn sm" data-dl-savecoach="${h(r.id)}">Save note</button>${r.reviewed_at?"":`<button type="button" class="btn sm ghost" data-dl-reviewed="${h(r.id)}">Mark reviewed</button>`}</div>`:r.coach?`<div class="note" style="padding:0"><b>Coach:</b> ${h(r.coach)}</div>`:""}
      </div>`).join("")}</div>`;
  }
  function playbookHTML(){
    const L=typeof leads!=="undefined"?leads:[],P=typeof pins!=="undefined"?pins:[],[from,to]=bounds();
    const stat=v=>{if(!data)return null;return ladder(data.knocks.filter(k=>k.playbook===v),[],L,P,from,to)};
    return `<div class="panel"><div class="hd"><h2>Playbook versions</h2><p>Every door is stamped with the version that was live when it was knocked, so a change shows up as before and after on the same numbers. Change one thing per version.</p></div>
      <div class="tw"><table><thead><tr><th>Version</th><th>Started</th><th>Doors</th><th>Qualified</th><th>Set rate</th><th>Close rate</th></tr></thead><tbody>
      ${playbooks.map(p=>{const s=stat(p.version)||{door:0,qual:0,set:0,sit:0,close:0};return `<tr><td><b>${h(p.version)}</b>${p.active?' <span class="tag ok">Live</span>':""}<div class="hint" style="white-space:normal;max-width:520px">${h(p.changes||"")}</div></td><td>${typeof fmtDate==="function"?h(fmtDate(p.started_at)):""}</td><td>${s.door}</td><td>${s.qual}</td><td>${rate(s.set,s.qual)}</td><td>${rate(s.close,s.sit)}</td></tr>`}).join("")||`<tr><td colspan="6">No versions yet.</td></tr>`}
      </tbody></table></div><div class="note">Doors, qualified and rates follow the date range picked above.</div></div>
    ${admin()?`<div class="panel"><div class="hd"><h2>Start a new version</h2><p>Do this when the script changes. New doors get the new label from that moment.</p></div><div class="pb"><input id="dlPbV" placeholder="Version name, for example D2D 0.2" maxlength="40"><textarea id="dlPbC" rows="3" placeholder="What changed, in one or two lines"></textarea><div class="bar"><button type="button" class="btn primary" data-dl-newpb="1">Make it live</button></div></div></div>`:""}`;
  }
  function renderLab(){
    const v=document.querySelector("#v-doorlab"); if(!v||view!=="doorlab")return;
    const reps=data?[...new Set(data.knocks.map(k=>k.rep))]:[];
    const SUBS=[["numbers","Numbers"],["recordings","Recordings"],["playbook","Playbook"]], R=[["1","Today"],["7","7 days"],["30","30 days"],["all","All time"]];
    v.innerHTML=`<div class="bar">${SUBS.map(([k,n])=>`<button type="button" class="pill" data-dl-sub="${k}" aria-pressed="${sub===k}">${n}</button>`).join("")}</div>`
      +(sub==="recordings"?"":`<div class="bar">${R.map(([k,n])=>`<button type="button" class="pill" data-dl-range="${k}" aria-pressed="${range===k}">${n}</button>`).join("")}
        ${sub==="numbers"&&admin()?`<select class="select" id="dlRep" aria-label="Rep"><option value="">All reps</option>${reps.map(r=>`<option value="${h(r)}"${r===repF?" selected":""}>${h(repName(r))}</option>`).join("")}</select>`:""}
        ${sub==="numbers"&&playbooks.length>1?`<select class="select" id="dlVer" aria-label="Playbook version"><option value="">All versions</option>${playbooks.map(p=>`<option value="${h(p.version)}"${p.version===verF?" selected":""}>${h(p.version)}</option>`).join("")}</select>`:""}
        <span class="hint">${playbook?"Live playbook: "+h(playbook):""}</span></div>`)
      +(sub==="numbers"?numbersHTML():sub==="recordings"?recsHTML():playbookHTML());
  }
  DL.render=renderLab;

  const _sv=setView;
  setView=function(v){
    const r=_sv.apply(this,arguments);
    try{const s=document.querySelector("#v-doorlab");s.hidden=view!=="doorlab";if(view==="doorlab"){const p=document.querySelector("#v-pipe"),k=document.querySelector("#kpis");if(p)p.hidden=true;if(k)k.hidden=true}}catch(e){}
    return r;
  };
  const _ra=renderAll;
  renderAll=function(){
    if(view==="doorlab"){try{const k=document.querySelector("#kpis");if(k)k.hidden=true;if(!data)loadLab();renderLab()}catch(e){}return}
    return _ra.apply(this,arguments);
  };

  /* ================= wiring ================= */
  let upFile=null;
  document.addEventListener("click",async e=>{
    const t=e.target.closest&&e.target.closest("button"); if(!t)return;
    const d=t.dataset;
    if(d.dlStep){state().step=d.dlStep;decorate();return}
    if(d.dlCheck){const s=state();s.checks[d.dlCheck]=!s.checks[d.dlCheck];decorate();return}
    if(d.dlOut){saveDoor(d.dlOut,d.dlReason||null);return}
    if(d.dlRec){if(rec.mr&&rec.mr.state==="recording"){await stopRec();decorate()}else startRec();return}
    if(d.dlRecx){clearRec();decorate();return}
    if(d.dlTurf==="go"&&turf&&mapObj){mapObj.setView([turf.lat,turf.lng],17);return}
    if(d.dlTurf==="fill"){fillDoors();return}
    if(d.dlTurf==="new"){if(turf&&!confirm("Replace today's doors with 100 around the middle of the map?"))return;newTurfHere();return}
    if(d.dlSub){sub=d.dlSub;renderLab();return}
    if(d.dlRange){range=d.dlRange;data=null;loadLab();renderLab();return}
    if(d.dlPlay){
      const row=(recs||[]).find(r=>r.id===d.dlPlay); if(!row)return;
      const {data:s,error}=await db.storage.from("d2d-recordings").createSignedUrl(row.file_path,3600);
      if(error||!s){say("Couldn't open that recording");return}
      t.insertAdjacentHTML("afterend",`<audio controls autoplay src="${h(s.signedUrl)}"></audio>`);t.remove();return;
    }
    if(d.dlSavecoach||d.dlReviewed){
      const id=d.dlSavecoach||d.dlReviewed, ta=document.querySelector(`[data-dl-coach="${id}"]`), patch={coach:ta?ta.value.trim()||null:null};
      if(d.dlReviewed){patch.reviewed_at=new Date().toISOString();patch.reviewed_by=me}
      const {error}=await db.from("d2d_recordings").update(patch).eq("id",id);
      if(error){say("Couldn't save");return}
      say("Saved");const row=(recs||[]).find(r=>r.id===id);if(row)Object.assign(row,patch);renderLab();return;
    }
    if(d.dlNewpb){
      const v=(document.querySelector("#dlPbV").value||"").trim(), c=(document.querySelector("#dlPbC").value||"").trim();
      if(!v||!c){say("Add a version name and what changed");return}
      if(playbooks.some(p=>p.version===v)){say("That version name is taken");return}
      const off=await db.from("d2d_playbook").update({active:false}).eq("active",true);
      const ins=off.error?off:await db.from("d2d_playbook").insert({version:v,changes:c,active:true});
      if(ins.error){say("Couldn't start the version");return}
      say(v+" is live");data=null;loadLab();return;
    }
    if(d.dlAttach&&upFile){
      const k=(myKnocks||[]).find(x=>x.id===d.dlAttach)||{id:d.dlAttach};
      const dur=await fileDur(upFile);
      await uploadAudio({blob:upFile,mime:upFile.type||"audio/mp4",dur},k,{address:k.address||""},k.outcome||null,!!k.qualified);
      upFile=null;recs=null;setTimeout(renderLab,1500);return;
    }
  });
  document.addEventListener("change",async e=>{
    const t=e.target; if(!t)return;
    if(t.id==="dlRep"){repF=t.value;renderLab();return}
    if(t.id==="dlVer"){verF=t.value;renderLab();return}
    if(t.matches&&t.matches("[data-dl-file]")&&t.files&&t.files[0]){
      const f=t.files[0]; clearRec(); rec.blob=f; rec.mime=f.type||"audio/mp4"; rec.key=draftKey(); rec.dur=await fileDur(f); decorate(); return;
    }
    if(t.matches&&t.matches("[data-dl-upfile]")&&t.files&&t.files[0]){
      upFile=t.files[0];
      const {data:mine}=await db.from("knocks").select("id,address,outcome,qualified,created_at").eq("rep",me).order("created_at",{ascending:false}).limit(25);
      const box=document.querySelector("#dlUpName"); if(!box)return;
      box.innerHTML=h(upFile.name)+". Which door? "+((mine||[]).map(k=>`<button type="button" class="btn sm ghost" data-dl-attach="${h(k.id)}" style="margin:3px">${typeof fmtWhen==="function"?h(fmtWhen(k.created_at)):""} · ${h(k.address||"No address")} · ${h(OUT[k.outcome]||"")}</button>`).join("")||"Log the door on the map first.");
      myKnocks=(mine||[]).concat(myKnocks.filter(x=>!(mine||[]).some(m=>m.id===x.id)));
    }
  });

  (function first(n){
    if(typeof me!=="undefined"&&me&&typeof db!=="undefined"&&db){loadTurf();try{renderTabs()}catch(e){}return}
    if(n<160)setTimeout(()=>first(n+1),250);
  })(0);
})();
