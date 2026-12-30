/* ---------- forge-sops.js: Forge > SOP Vault (Dec 30 2026) ----------
   Second tab in Forge, next to Twister Cache. Owner logins only, same as the rest of Forge.
   Every SOP is a row in public.sop_docs; the PDF is in the private "sop-vault" bucket (owner/admin only, opened through
   one-hour links). A row with status "waiting" is a slot: it says which PDF belongs there and links the chat it came from.
   "Upload PDFs" takes several at once: a file whose name matches a slot fills it, anything else becomes a new SOP.
   Replacing a PDF points the row at the new file; the old file stays in the bucket.
   Needs forge-vault-p.js v=2 (it lets Forge open the "sops" page) and loads after it from crm-41.js.
   To remove: take it out of that list. */
(function(){
  if(!window.__forgeVault||window.__forgeSops||typeof setView!=="function")return;
  window.__forgeSops=1;
  var BUCKET="sop-vault",MAX=50*1024*1024,PDFJS="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/";
  TAB_NAMES.sops="SOP Vault";
  var $=function(s){return document.querySelector(s)};
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var say=function(m){try{toast(m)}catch(e){}};
  var S={rows:[],loaded:false,err:"",busy:"",cat:"All",q:""},slot=null,loading=false;

  document.head.insertAdjacentHTML("beforeend",'<style>'
    +'.sv-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
    +'.sv-tools input{flex:1 1 220px;min-width:0;min-height:42px;background:var(--raise);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:9px 12px;font:16px/1.3 var(--body)}'
    +'.sv-card h3{margin:0;font-family:var(--display);font-size:18px;line-height:1.25;overflow-wrap:anywhere}'
    +'.sv-card p{margin:0;color:var(--mute);font-size:13.5px;line-height:1.45}'
    +'.sv-card.wait{border-style:dashed}'
    +'.sv-card .btn{min-height:40px;display:inline-flex;align-items:center;text-decoration:none}'
    +'.sv-h{margin:8px 0 0;font-size:14px;color:var(--mute);font-weight:600}'
    +'</style>');
  var main=$("main");
  if(main)main.insertAdjacentHTML("beforeend",'<section id="v-sops" class="wz" hidden></section>');
  document.body.insertAdjacentHTML("beforeend",'<input id="svFile" type="file" accept="application/pdf,.pdf" multiple hidden>');

  var norm=function(n){return String(n||"").toLowerCase().replace(/\.pdf$/,"").replace(/\s*\(\d+\)$/,"").replace(/[^a-z0-9]+/g,"")};
  var size=function(b){return !b?"":b<1048576?Math.max(1,Math.round(b/1024))+" KB":(b/1048576).toFixed(1)+" MB"};
  var day=function(t){return t?new Date(t).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):""};
  var find=function(id){return S.rows.find(function(r){return r.id===id})};

  async function load(){
    if(loading||typeof db==="undefined"||!db)return;loading=true;
    try{
      var r=await db.from("sop_docs").select("id,title,summary,category,version,status,note,file_name,file_path,bytes,pages,body,source_url,sort,uploaded_at").order("sort");
      S.err=r.error?r.error.message:"";if(!r.error)S.rows=r.data||[];
    }catch(e){S.err=String(e&&e.message||e)}
    S.loaded=true;loading=false;draw(true);
  }
  function card(d){
    var ok=d.status==="ready"&&d.file_path;
    var meta=[d.category,d.version?"Version "+d.version:"",ok&&d.pages?d.pages+(d.pages===1?" page":" pages"):"",ok?size(d.bytes):"",ok&&d.uploaded_at?"Added "+day(d.uploaded_at):""].filter(Boolean);
    return '<article class="wz-card sv-card'+(ok?"":" wait")+'"><h3>'+E(d.title)+'</h3>'
      +(d.summary?'<p>'+E(d.summary)+'</p>':"")
      +'<div class="wz-meta">'+meta.map(function(m){return '<span class="wz-tag">'+E(m)+'</span>'}).join("")+(d.note?'<span class="wz-tag warn">'+E(d.note)+'</span>':"")+'</div>'
      +'<div class="wz-row">'+(ok
        ?'<button class="btn sm primary" type="button" data-sv-open="'+E(d.id)+'">Open</button><button class="btn sm" type="button" data-sv-down="'+E(d.id)+'">Download</button><button class="btn sm ghost" type="button" data-sv-up="'+E(d.id)+'">Replace</button>'
        :'<button class="btn sm primary" type="button" data-sv-up="'+E(d.id)+'">Upload PDF</button>'+(/^https:\/\/claude\.ai\//.test(d.source_url||"")?'<a class="btn sm" href="'+E(d.source_url)+'" target="_blank" rel="noopener">Get it from the chat</a>':""))
      +'</div></article>';
  }
  function list(){
    var q=S.q.trim().toLowerCase();
    var rows=S.rows.filter(function(d){return (S.cat==="All"||d.category===S.cat)&&(!q||[d.title,d.summary,d.category,d.file_name,d.body].join(" ").toLowerCase().indexOf(q)>-1)});
    var r=rows.filter(function(d){return d.status==="ready"}),w=rows.filter(function(d){return d.status!=="ready"});
    return (r.length?'<div class="wz-grid">'+r.map(card).join("")+'</div>':"")
      +(w.length?'<h3 class="sv-h">Waiting for the PDF ('+w.length+')</h3><div class="wz-grid">'+w.map(card).join("")+'</div>':"")
      +(!rows.length?'<div class="hint">'+(q?"Nothing matches that search.":"No SOPs yet. Upload the first PDF.")+'</div>':"");
  }
  function page(){
    var n=S.rows.filter(function(d){return d.status==="ready"}).length;
    var cats=["All"].concat(S.rows.map(function(d){return d.category}).filter(function(c,i,a){return a.indexOf(c)===i}));
    return '<div class="wz-hd"><div><h2>SOP Vault</h2><p>Every SOP and training PDF in one place. '+n+' of '+S.rows.length+' loaded. Only your owner logins can see this.</p></div>'
      +'<div class="sp"><button class="btn primary" type="button" data-sv-up=""'+(S.busy?" disabled":"")+'>'+(S.busy?E(S.busy):"Upload PDFs")+'</button></div></div>'
      +(S.err?'<div class="wz-why">The vault didn\'t load: '+E(S.err)+' <button class="btn sm" type="button" data-sv-retry>Try again</button></div>':"")
      +'<div class="sv-tools"><input id="svQ" type="search" placeholder="Search titles and the text inside" aria-label="Search SOPs" value="'+E(S.q)+'">'
      +cats.map(function(c){return '<button class="pill" type="button" data-sv-cat="'+E(c)+'" aria-pressed="'+(c===S.cat)+'">'+E(c)+'</button>'}).join("")+'</div>'
      +'<div id="svList" class="wz">'+list()+'</div>';
  }
  function draw(){
    if(view!=="sops")return;var s=$("#v-sops");if(!s)return;
    if(!S.loaded){s.innerHTML='<div class="hint">Loading\u2026</div>';return}
    var q=$("#svQ"),had=q&&document.activeElement===q,at=had?q.selectionStart:0;
    s.innerHTML=page();
    if(had){q=$("#svQ");q.focus();try{q.setSelectionRange(at,at)}catch(e){}}
  }

  var _sv=setView;
  setView=function(v){
    _sv(v);
    var s=$("#v-sops");if(s)s.hidden=view!=="sops";
    if(view==="sops"){document.querySelectorAll("main > section").forEach(function(x){if(x.id!=="v-sops")x.hidden=true});draw();load()}
  };
  if(typeof renderAll==="function"){var _ra=renderAll;renderAll=function(){if(view==="sops")return;return _ra.apply(this,arguments)}}

  async function link(d,down){
    var r=await db.storage.from(BUCKET).createSignedUrl(d.file_path,3600,down?{download:d.file_name||d.title+".pdf"}:undefined);
    if(r.error)throw r.error;return r.data.signedUrl;
  }
  // Reads the text and page count with pdf.js so the vault can be searched and the text used for training. If the reader
  // can't load or the PDF is a scan, the upload still goes through without text.
  async function read(f){
    try{
      var L=await import(PDFJS+"pdf.min.mjs");L.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.mjs";
      var doc=await L.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise,out=[];
      for(var i=1;i<=doc.numPages;i++){
        var c=await (await doc.getPage(i)).getTextContent();
        out.push(c.items.map(function(x){return x.str+(x.hasEOL?"\n":"")}).join(""));
      }
      return {pages:doc.numPages,body:out.join("\n\n").replace(/\u0000/g,"").trim().slice(0,400000)||null};
    }catch(e){console.warn("SOP Vault: couldn't read the text",e);return {pages:null,body:null}}
  }
  async function put(f,target){
    if(!/\.pdf$/i.test(f.name)&&f.type!=="application/pdf")throw new Error("not a PDF");
    if(f.size>MAX)throw new Error("over 50 MB");
    if(new TextDecoder("latin1").decode(await f.slice(0,1024).arrayBuffer()).indexOf("%PDF-")<0)throw new Error("not a PDF");
    var k=norm(f.name),d=target||S.rows.find(function(r){return k&&norm(r.file_name)===k});
    var title=f.name.replace(/\.pdf$/i,"").replace(/\s*\(\d+\)$/,"").slice(0,120)||"Untitled";
    var id=d?d.id:(title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48)||"sop")+"-"+Date.now().toString(36);
    var path=id+"/"+Date.now()+".pdf",now=new Date().toISOString(),got=await read(f);
    var up=await db.storage.from(BUCKET).upload(path,f,{contentType:"application/pdf",upsert:false});
    if(up.error)throw up.error;
    var row={status:"ready",file_path:path,bytes:f.size,pages:got.pages,body:got.body,uploaded_at:now,updated_at:now,uploaded_by:typeof me!=="undefined"?me:null};
    var r;
    if(d)r=await db.from("sop_docs").update(row).eq("id",id).select("id");
    else r=await db.from("sop_docs").insert(Object.assign({id:id,title:title,category:"General",file_name:f.name,sort:500},row)).select("id");
    if(r.error||!r.data||!r.data.length){try{await db.storage.from(BUCKET).remove([path])}catch(e){}throw r.error||new Error("the row wasn't saved")}
    return d?"filled":"new";
  }
  async function putAll(files,target){
    if(S.busy)return;var ok=0,bad=[];
    for(var i=0;i<files.length;i++){
      S.busy="Uploading "+(i+1)+" of "+files.length;draw();
      try{await put(files[i],files.length===1?target:null);ok++}catch(e){bad.push(files[i].name+" ("+(e&&e.message||e)+")")}
    }
    S.busy="";await load();draw();
    say(bad.length?"Didn't upload: "+bad.join(", "):ok===1?"PDF added":ok+" PDFs added");
  }

  document.addEventListener("change",function(e){
    if(!e.target||e.target.id!=="svFile")return;
    var fs=[].slice.call(e.target.files||[]),d=slot&&find(slot);slot=null;e.target.value="";
    if(!fs.length)return;
    if(d&&d.status==="ready"&&fs.length===1&&!confirm('Replace the PDF for "'+d.title+'" with '+fs[0].name+'?'))return;
    putAll(fs,d);
  });
  document.addEventListener("input",function(e){if(e.target&&e.target.id==="svQ"){S.q=e.target.value;var l=$("#svList");if(l)l.innerHTML=list()}});
  document.addEventListener("click",async function(e){
    var t=e.target.closest&&e.target.closest("#v-sops button");if(!t)return;
    if(t.hasAttribute("data-sv-retry")){load();return}
    if(t.hasAttribute("data-sv-cat")){S.cat=t.getAttribute("data-sv-cat");draw();return}
    if(t.hasAttribute("data-sv-up")){slot=t.getAttribute("data-sv-up")||null;var f=$("#svFile");f.multiple=!slot;f.click();return}
    var o=t.getAttribute("data-sv-open"),w=t.getAttribute("data-sv-down"),d=find(o||w);if(!d)return;
    if(o){ // the tab opens inside the tap so phones don't block it, then gets the link
      var win=window.open("","_blank");
      try{var u=await link(d);if(win){win.opener=null;win.location.replace(u)}else location.href=u}catch(err){if(win)win.close();say("Couldn't open it: "+(err&&err.message||err))}
      return;
    }
    try{var a=document.createElement("a");a.href=await link(d,true);a.rel="noopener";document.body.appendChild(a);a.click();a.remove()}catch(err){say("Couldn't download it: "+(err&&err.message||err))}
  });
})();
