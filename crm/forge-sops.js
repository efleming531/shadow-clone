/* ---------- forge-sops.js: Forge > SOP Vault (Dec 30 2026, v2: live sections) ----------
   Second tab in Forge, next to Twister Cache. Owner logins only, same as the rest of Forge.
   Every SOP is a row in public.sop_docs; its content is rows in public.sop_sections (title + plain-text body, admin only).
   Nothing here is a PDF: sections are read and edited in place, and every save keeps the old copy in sop_section_versions.
   Body format (one block per line):  ## heading   - bullet   1. step   - [ ] checkbox   | a | b | table row   > callout
     >> label | words to say (gets a Copy button)      ::stat 41% | what it means      +++ title ... +++ dropdown
     ::thread <training_threads id> | name | title     (real thread, loaded live)
     ::leads <closer email> | <bucket>                 (that rep's leads in that group, loaded live)
   Needs forge-vault-p.js v=2 (it lets Forge open the "sops" page) and loads after it from crm-41.js.
   To remove: take it out of that list. */
(function(){
  if(!window.__forgeVault||window.__forgeSops||typeof setView!=="function")return;
  window.__forgeSops=2;
  TAB_NAMES.sops="SOP Vault";
  var $=function(s){return document.querySelector(s)};
  var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var say=function(m){try{toast(m)}catch(e){}};
  var S={docs:[],secs:[],loaded:false,err:"",cat:"All",q:"",doc:null,open:{},edit:null,draft:null,busy:false},loading=false;
  var ck={};try{ck=JSON.parse(localStorage.getItem("sv_checks")||"{}")||{}}catch(e){}
  var who=function(){return typeof me!=="undefined"?me:null};

  document.head.insertAdjacentHTML("beforeend",'<style>'
    +'.sv-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
    +'.sv-tools input,.sv-ed input,.sv-ed textarea{min-width:0;background:var(--raise);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:9px 12px;font:16px/1.45 var(--body)}'
    +'.sv-tools input{flex:1 1 220px;min-height:42px}.sv-ed{display:grid;gap:10px;padding:0 16px 16px}.sv-ed input,.sv-ed textarea{width:100%;box-sizing:border-box}.sv-ed textarea{min-height:46vh;resize:vertical}'
    +'.sv-card{cursor:pointer}.sv-card h3{margin:0;font-family:var(--display);font-size:18px;line-height:1.25;overflow-wrap:anywhere}'
    +'.sv-card p{margin:0;color:var(--mute);font-size:13.5px;line-height:1.45}'
    +'#v-sops .btn{min-height:40px}'
    +'.sv-sec{background:var(--panel);border:1px solid var(--line);border-radius:16px;overflow:hidden;min-width:0}'
    +'.sv-sec>summary,.sv-dd>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px}.sv-sec>summary::-webkit-details-marker,.sv-dd>summary::-webkit-details-marker{display:none}'
    +'.sv-sec>summary{padding:16px;font-family:var(--display);font-size:17px;font-weight:600;line-height:1.3}'
    +'.sv-sec>summary:after,.sv-dd>summary:after{content:"";margin-left:auto;flex:none;width:8px;height:8px;border-right:2px solid var(--mute);border-bottom:2px solid var(--mute);transform:rotate(45deg) translate(-2px,-2px);transition:transform .15s}'
    +'.sv-sec[open]>summary:after,.sv-dd[open]>summary:after{transform:rotate(225deg) translate(-2px,-2px)}'
    +'.sv-sec>summary:focus-visible,.sv-dd>summary:focus-visible{outline:2px solid #d4a12a;outline-offset:-2px}'
    +'.sv-foot{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:0 16px 14px;color:var(--mute);font-size:12.5px}'
    +'.sv-md{padding:0 16px 14px;font-size:15.5px;line-height:1.55;overflow-wrap:anywhere;display:grid;gap:10px;min-width:0;grid-template-columns:minmax(0,1fr)}'
    +'.sv-dd .sv-md{padding:0 14px 14px}.sv-md>*{margin:0}.sv-md h4{margin:10px 0 0;font-family:var(--display);font-size:16px}'
    +'.sv-md ul,.sv-md ol{padding-left:22px;display:grid;gap:7px}.sv-md em{color:var(--mute);font-style:normal;font-size:13.5px}'
    +'.sv-call{border-left:3px solid #d4a12a;background:var(--raise);border-radius:0 10px 10px 0;padding:10px 14px}'
    +'.sv-say{background:var(--raise);border:1px solid var(--line);border-radius:14px;padding:10px 12px;display:grid;gap:4px}'
    +'.sv-say div{display:flex;align-items:center;gap:8px;color:var(--mute);font-size:12.5px}.sv-say div button{margin-left:auto}'
    +'.sv-tb{overflow-x:auto;border:1px solid var(--line);border-radius:12px}.sv-tb table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.45}'
    +'.sv-tb th,.sv-tb td{text-align:left;vertical-align:top;padding:9px 11px;border-top:1px solid var(--line);min-width:84px}.sv-tb tr:first-child>*{border-top:0}.sv-tb th{background:var(--raise);font-size:12.5px;color:var(--mute)}.sv-tb td:first-child{font-weight:600}'
    +'.sv-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}.sv-st div{background:var(--raise);border-radius:12px;padding:12px;font-size:13px;line-height:1.4;color:var(--mute)}.sv-st b{display:block;font-family:var(--display);font-size:25px;line-height:1.15;color:var(--ink);margin-bottom:4px}'
    +'.sv-ck{display:grid;gap:2px}.sv-ck label{display:flex;gap:11px;align-items:flex-start;padding:8px 0;cursor:pointer}.sv-ck input{flex:none;width:21px;height:21px;margin:1px 0 0;accent-color:#d4a12a}.sv-ck input:checked+span{color:var(--mute);text-decoration:line-through}.sv-ck>button{justify-self:start}'
    +'.sv-dd{border:1px solid var(--line);border-radius:12px;min-width:0}.sv-dd>summary{padding:12px 14px;font-weight:600}.sv-dd small{display:block;color:var(--mute);font-weight:400;font-size:12.5px}'
    +'.sv-th{display:grid;gap:4px}.sv-th p{max-width:78%;margin:0;padding:8px 12px;border-radius:16px;font-size:15px;line-height:1.4;white-space:pre-wrap;justify-self:end;background:#1f6fe0;color:#fff}.sv-th p.c{justify-self:start;background:var(--raise);color:var(--ink)}.sv-th p.a{background:#4d5d7e}.sv-th i{font-style:normal;color:var(--mute);font-size:11.5px;justify-self:center;margin:8px 0 2px}.sv-th u{text-decoration:none;color:var(--mute);font-size:11.5px;justify-self:end;margin-top:4px}.sv-th u.c{justify-self:start}'
    +'</style>');
  var main=$("main");
  if(main)main.insertAdjacentHTML("beforeend",'<section id="v-sops" class="wz" hidden></section>');

  // ---- text -> page ----
  function inl(t){
    return E(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=$|[\s.,;:)!?])/g,"$1<em>$2</em>")
      .replace(/https:\/\/[^\s<)]+[^\s<).,;:!?]/g,function(u){return '<a href="'+u+'" target="_blank" rel="noopener">'+u.replace(/^https:\/\/(www\.)?/,"")+'</a>'});
  }
  function md(src,key){
    var L=String(src||"").replace(/\r/g,"").split("\n"),o=[],i=0,m;
    var run=function(re){var a=[];while(i<L.length&&(m=re.exec(L[i]))){a.push(m);i++}return a};
    var cells=function(l){return l.trim().replace(/^\|/,"").replace(/\|$/,"").split("|").map(function(x){return x.trim()})};
    var at=-1;
    while(i<L.length){
      var l=L[i];
      if(at===i){o.push('<p>'+inl(l)+'</p>');i++;continue} // a line no rule could read: show it as typed
      at=i;
      if(!l.trim()){i++;continue}
      if(m=/^\+\+\+\s+(.+)/.exec(l)){
        var inr=[];i++;while(i<L.length&&!/^\+\+\+\s*$/.test(L[i])&&!/^\+\+\+\s+\S/.test(L[i]))inr.push(L[i++]);
        if(i<L.length&&/^\+\+\+\s*$/.test(L[i]))i++;
        o.push('<details class="sv-dd"><summary><span>'+inl(m[1])+'</span></summary><div class="sv-md">'+md(inr.join("\n"),key)+'</div></details>');continue}
      if(/^\+\+\+\s*$/.test(l)){i++;continue}
      if(/^::stat\s+[^|]+\|/.test(l)){o.push('<div class="sv-st">'+run(/^::stat\s+([^|]+)\|\s*(.*)/).map(function(x){return '<div><b>'+inl(x[1].trim())+'</b>'+inl(x[2])+'</div>'}).join("")+'</div>');continue}
      if(m=/^::thread\s+([0-9a-f-]{36})\s*\|\s*([^|]*)\|\s*(.*)/.exec(l)){i++;
        o.push('<details class="sv-dd" data-sv-thread="'+m[1]+'" data-sv-name="'+E(m[2].trim())+'"><summary><span>'+inl(m[3])+'<small>Real thread, '+E(m[2].trim())+'</small></span></summary><div class="sv-md"><div class="hint">Loading\u2026</div></div></details>');continue}
      if(m=/^::leads\s+([^|\s]+)\s*\|\s*(.*)/.exec(l)){i++;
        o.push('<details class="sv-dd" data-sv-leads="'+E(m[1])+'" data-sv-bucket="'+E(m[2].trim())+'"><summary><span>Who is on this list<small>Live from the CRM</small></span></summary><div class="sv-md"><div class="hint">Loading\u2026</div></div></details>');continue}
      if(m=/^>>\s*([^|]+)\|\s*(.+)/.exec(l)){i++;o.push('<div class="sv-say"><div>'+inl(m[1].trim())+'<button class="btn sm" type="button" data-sv-copy="'+E(m[2])+'">Copy</button></div>'+inl(m[2])+'</div>');continue}
      if(/^>\s?/.test(l)){o.push('<div class="sv-call">'+run(/^>(?!>)\s?(.*)/).map(function(x){return inl(x[1])}).join("<br>")+'</div>');continue}
      if(m=/^#{1,4}\s+(.+)/.exec(l)){i++;o.push('<h4>'+inl(m[1])+'</h4>');continue}
      if(/^- \[[ xX]\]\s/.test(l)){
        o.push('<div class="sv-ck">'+run(/^- \[[ xX]\]\s+(.*)/).map(function(x){var k=key+"|"+x[1];return '<label><input type="checkbox" data-sv-ck="'+E(k)+'"'+(ck[k]?" checked":"")+'><span>'+inl(x[1])+'</span></label>'}).join("")+'<button class="btn sm ghost" type="button" data-sv-clear>Clear checks</button></div>');continue}
      if(/^[-*]\s+/.test(l)){o.push('<ul>'+run(/^[-*]\s+(?!\[[ xX]\]\s)(.*)/).map(function(x){return '<li>'+inl(x[1])+'</li>'}).join("")+'</ul>');continue}
      if(m=/^(\d+)[.)]\s+/.exec(l)){var st=+m[1];o.push('<ol start="'+st+'">'+run(/^\d+[.)]\s+(.*)/).map(function(x){return '<li>'+inl(x[1])+'</li>'}).join("")+'</ol>');continue}
      if(/^\s*\|/.test(l)){
        var R=run(/^\s*\|(.*)/).map(function(x){return cells(x[0])}).filter(function(r){return !r.every(function(c){return /^:?-{2,}:?$/.test(c)})}),h=R.shift()||[];
        o.push('<div class="sv-tb"><table>'+(h.some(Boolean)?'<tr>'+h.map(function(c){return '<th>'+inl(c)+'</th>'}).join("")+'</tr>':"")+R.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+inl(c)+'</td>'}).join("")+'</tr>'}).join("")+'</table></div>');continue}
      var p=[inl(l)];i++;
      while(i<L.length&&L[i].trim()&&!/^(\+\+\+|::|>|#{1,4}\s|[-*]\s|\d+[.)]\s|\s*\|)/.test(L[i]))p.push(inl(L[i++]));
      o.push('<p>'+p.join("<br>")+'</p>');
    }
    return o.join("");
  }

  // ---- live blocks ----
  function clean(t){ // same details the playbook PDF left out: numbers, emails, addresses, private links
    return String(t||"").replace(/https?:\/\/\S*proposal\S*/g,"[proposal link]").replace(/https?:\/\/yuzulighting\.com\/looks\S*/g,"yuzulighting.com/looks").replace(/https?:\/\/\S+/g,"[link]")
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,"[email]").replace(/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g,"[phone]")
      .replace(/\b\d{1,5}\s+(?:[NSEW]\.?\s+)?[A-Za-z]+(?:\s[A-Za-z]+){0,2}\s(?:Dr|Ln|Ct|Ave|St|Rd|Way|Blvd|Pl|Drive|Lane|Court|Avenue|Street|Road|Place)\b\.?/gi,"[address]").replace(/\ufffc/g,"").trim();
  }
  async function thread(id,name){
    var r=await db.from("training_threads").select("result,lesson,transcript,lead_id,crm_lead_id").eq("id",id).limit(1);
    if(r.error)throw r.error;var t=r.data&&r.data[0];if(!t)return '<div class="hint">This thread isn\'t in the CRM any more.</div>';
    var M=(t.transcript||[]).map(function(m){return {at:m.at,w:m.who==="Customer"?"c":"u",n:m.who==="Customer"?name:m.who,t:m.text}});
    if(!M.length){
      var q=await db.from("messages").select("body,direction,step,created_at").eq("lead_id",t.crm_lead_id||t.lead_id).eq("channel","imessage").order("created_at");
      if(q.error)throw q.error;
      M=(q.data||[]).map(function(m){var s=m.step||"",c=m.direction==="inbound",a=s==="ai"||/^f/.test(s);return {at:m.created_at,w:c?"c":a?"a":"u",n:c?name:s==="ai"?"AI setter":a?"Auto follow-up":"Eric",t:m.body}});
    }
    M=M.filter(function(m){return !/^(Liked|Loved|Emphasized|Laughed at|Disliked|Questioned) [\u201c"]/.test(m.t||"")});
    var last=0,ln="",h=M.map(function(m){
      var d=new Date(m.at),x="";
      if(!last||d-last>36e5){x='<i>'+E(d.toLocaleString("en-US",{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"America/New_York"}))+'</i>';ln=""}
      last=d;if(m.n!==ln){x+='<u class="'+m.w+'">'+E(m.n)+'</u>';ln=m.n}
      return x+'<p class="'+m.w+'">'+E(clean(m.t)||"[photo or attachment]")+'</p>'}).join("");
    return (t.result?'<div class="sv-call"><b>What happened.</b> '+E(clean(t.result))+'</div>':"")+'<div class="sv-th">'+(h||'<div class="hint">No texts found.</div>')+'</div>'+(t.lesson?'<div class="sv-call"><b>Takeaway.</b> '+E(clean(t.lesson))+'</div>':"");
  }
  async function leads(email,bucket){
    var r=await db.from("leads").select("id,data").eq("data->>closerEmail",email).eq("data->>bucket",bucket);
    if(r.error)throw r.error;
    var seen={},R=(r.data||[]).map(function(x){return x.data||{}}).sort(function(a,b){return String(a.name).localeCompare(String(b.name))}).filter(function(d){var k=String(d.phone||"").replace(/\D/g,"")||d.id;if(seen[k])return false;seen[k]=1;return true});
    if(!R.length)return '<div class="hint">Nobody is in this group right now.</div>';
    return '<div class="sv-tb"><table><tr><th>Name</th><th>Phone</th><th>Town</th><th>Note</th></tr>'+R.map(function(d){var p=String(d.phone||"").replace(/[^\d+]/g,"");
      return '<tr><td>'+E(d.name)+'</td><td>'+(p?'<a href="tel:'+p+'">'+E(d.phone)+'</a>':"None")+'</td><td>'+E(d.town||"")+'</td><td>'+E(d.bucketNote||"")+'</td></tr>'}).join("")+'</table></div>';
  }
  document.addEventListener("toggle",async function(e){
    var d=e.target;if(!d||!d.closest||!d.closest("#v-sops"))return;
    if(d.hasAttribute("data-sv-sec")){S.open[d.getAttribute("data-sv-sec")]=d.open;return}
    if(!d.open||d.__sv)return;var t=d.getAttribute("data-sv-thread"),l=d.getAttribute("data-sv-leads");if(!t&&!l)return;
    d.__sv=1;var b=d.querySelector(".sv-md");
    try{b.innerHTML=t?await thread(t,d.getAttribute("data-sv-name")):await leads(l,d.getAttribute("data-sv-bucket"))}
    catch(x){d.__sv=0;b.innerHTML='<div class="hint">Didn\'t load: '+E(x&&x.message||x)+'. Close and open it to try again.</div>'}
  },true);

  // ---- pages ----
  async function load(){
    if(loading||typeof db==="undefined"||!db)return;loading=true;
    try{
      var r=await Promise.all([db.from("sop_docs").select("id,title,summary,category,version,note,sort").order("sort"),db.from("sop_sections").select("id,sop_id,sort,title,body,updated_at,updated_by").order("sort")]);
      var bad=r[0].error||r[1].error;S.err=bad?bad.message:"";if(!bad){S.docs=r[0].data||[];S.secs=r[1].data||[]}
    }catch(e){S.err=String(e&&e.message||e)}
    S.loaded=true;loading=false;if(!S.edit)draw();
  }
  var secs=function(id){return S.secs.filter(function(s){return s.sop_id===id}).sort(function(a,b){return a.sort-b.sort})};
  var ago=function(t){return new Date(t).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})};
  function list(){
    var q=S.q.trim().toLowerCase();
    var rows=S.docs.map(function(d){var ss=secs(d.id);return {d:d,n:ss.length,hit:q?ss.filter(function(s){return (s.title+" "+s.body).toLowerCase().indexOf(q)>-1}):[]}})
      .filter(function(x){return (S.cat==="All"||x.d.category===S.cat)&&(!q||x.hit.length||[x.d.title,x.d.summary,x.d.category].join(" ").toLowerCase().indexOf(q)>-1)});
    return rows.length?'<div class="wz-grid">'+rows.map(function(x){var d=x.d;
      return '<article class="wz-card sv-card" data-sv-doc="'+E(d.id)+'"><h3>'+E(d.title)+'</h3>'+(d.summary?'<p>'+E(d.summary)+'</p>':"")
        +'<div class="wz-meta">'+[d.category,d.version?"Version "+d.version:"",x.n+(x.n===1?" section":" sections")].filter(Boolean).map(function(m){return '<span class="wz-tag">'+E(m)+'</span>'}).join("")+(d.note?'<span class="wz-tag warn">'+E(d.note)+'</span>':"")+'</div>'
        +(x.hit.length?'<p>Found in: '+x.hit.slice(0,4).map(function(s){return E(s.title)}).join(", ")+(x.hit.length>4?" and "+(x.hit.length-4)+" more":"")+'</p>':"")
        +'<div class="wz-row"><button class="btn sm primary" type="button" data-sv-doc="'+E(d.id)+'">Open</button></div></article>'}).join("")+'</div>'
      :'<div class="hint">'+(q?"Nothing matches that search.":"No SOPs yet.")+'</div>';
  }
  function home(){
    var cats=["All"].concat(S.docs.map(function(d){return d.category}).filter(function(c,i,a){return a.indexOf(c)===i}));
    return '<div class="wz-hd"><div><h2>SOP Vault</h2><p>'+S.docs.length+' SOPs, all live. Open one to read or edit it. Only your owner logins can see this.</p></div><div class="sp"><button class="btn primary" type="button" data-sv-new>New SOP</button></div></div>'
      +(S.err?'<div class="wz-why">The vault didn\'t load: '+E(S.err)+' <button class="btn sm" type="button" data-sv-retry>Try again</button></div>':"")
      +'<div class="sv-tools"><input id="svQ" type="search" placeholder="Search every SOP" aria-label="Search SOPs" value="'+E(S.q)+'">'
      +cats.map(function(c){return '<button class="pill" type="button" data-sv-cat="'+E(c)+'" aria-pressed="'+(c===S.cat)+'">'+E(c)+'</button>'}).join("")+'</div><div id="svList" class="wz">'+list()+'</div>';
  }
  function editor(s){
    var isNew=!s,d=S.draft;
    return '<div class="sv-ed"><input id="svT" aria-label="Section title" placeholder="Section title" maxlength="200" value="'+E(d.title)+'"><textarea id="svB" aria-label="Section text" placeholder="Type or paste the section here">'+E(d.body)+'</textarea>'
      +'<div class="wz-row"><button class="btn primary" type="button" data-sv-save'+(S.busy?" disabled":"")+'>'+(S.busy?"Saving\u2026":"Save")+'</button><button class="btn" type="button" data-sv-cancel>Cancel</button><button class="btn" type="button" data-sv-prev>Preview</button>'
      +(isNew?"":'<button class="btn" type="button" data-sv-undo>Last version</button><button class="btn" type="button" data-sv-mv="-1">Move up</button><button class="btn" type="button" data-sv-mv="1">Move down</button><button class="btn ghost" type="button" data-sv-del>Delete</button>')+'</div>'
      +'<div id="svP"></div><details class="sv-dd"><summary><span>How to format it</span></summary><div class="sv-md"><div class="sv-tb"><table><tr><th>Type this</th><th>You get</th></tr>'
      +[["## Heading","A heading"],["- Item","A bullet"],["1. Item","A numbered step"],["- [ ] Item","A checkbox"],["**words**","Bold"],["> Text","A highlighted box"],[">> Text | Hey [name]...","A script with a Copy button"],["::stat 41% | what it means","A big number"],["| Col | Col |","A table row. The first one is the header"],["+++ Title, then lines, then +++","A dropdown"]].map(function(x){return '<tr><td>'+E(x[0])+'</td><td>'+E(x[1])+'</td></tr>'}).join("")+'</table></div></div></details></div>';
  }
  function reader(d){
    var ss=secs(d.id);
    return '<div class="wz-row"><button class="btn" type="button" data-sv-back>All SOPs</button><button class="btn" type="button" data-sv-all="1">Open all</button><button class="btn" type="button" data-sv-all="">Close all</button></div>'
      +'<div class="wz-hd"><div><h2>'+E(d.title)+'</h2><p>'+E(d.summary||"")+'</p></div></div>'
      +ss.map(function(s){var ed=S.edit===s.id;
        return '<details class="sv-sec" data-sv-sec="'+s.id+'"'+(ed||S.open[s.id]?" open":"")+'><summary>'+E(s.title)+'</summary>'
          +(ed?editor(s):'<div class="sv-md">'+(md(s.body,s.id)||'<div class="hint">Empty section.</div>')+'</div><div class="sv-foot"><button class="btn sm" type="button" data-sv-edit="'+s.id+'">Edit</button><span>Updated '+E(ago(s.updated_at))+'</span></div>')+'</details>'}).join("")
      +(S.edit==="new"?'<div class="sv-sec" style="padding-top:16px">'+editor(null)+'</div>':'<div class="wz-row"><button class="btn primary" type="button" data-sv-edit="new">Add section</button></div>');
  }
  function draw(){
    if(view!=="sops")return;var s=$("#v-sops");if(!s)return;
    if(!S.loaded){s.innerHTML='<div class="hint">Loading\u2026</div>';return}
    var d=S.doc&&S.docs.find(function(x){return x.id===S.doc});
    s.innerHTML=d?reader(d):home();
  }
  var dirty=function(){if(!S.edit||!S.draft)return false;var s=S.secs.find(function(x){return x.id===S.edit});return S.draft.title!==(s?s.title:"")||S.draft.body!==(s?s.body:"")};
  var leave=function(){if(dirty()&&!confirm("Leave without saving your changes?"))return false;S.edit=S.draft=null;return true};
  window.addEventListener("beforeunload",function(e){if(dirty()){e.preventDefault();e.returnValue=""}});

  var _sv=setView;
  setView=function(v){
    _sv(v);
    var s=$("#v-sops");if(s)s.hidden=view!=="sops";
    if(view==="sops"){document.querySelectorAll("main > section").forEach(function(x){if(x.id!=="v-sops")x.hidden=true});draw();if(!S.edit)load()}
  };
  if(typeof renderAll==="function"){var _ra=renderAll;renderAll=function(){if(view==="sops")return;return _ra.apply(this,arguments)}}

  async function save(){
    var t=S.draft.title.trim(),b=S.draft.body.replace(/\s+$/,"");if(!t){say("Give the section a title");return}
    S.busy=true;draw();var r;
    try{
      if(S.edit==="new"){var ss=secs(S.doc);r=await db.from("sop_sections").insert({sop_id:S.doc,title:t,body:b,sort:(ss.length?ss[ss.length-1].sort:0)+10,updated_by:who()}).select("id")}
      else{var s=S.secs.find(function(x){return x.id===S.edit});r=await db.from("sop_sections").update({title:t,body:b,updated_by:who()}).eq("id",s.id).eq("updated_at",s.updated_at).select("id")}
      if(r.error)throw r.error;
      if(!r.data||!r.data.length)throw new Error("this section changed somewhere else. Copy your text, cancel, and open it again");
      S.open[r.data[0].id]=true;S.edit=S.draft=null;S.busy=false;await load();say("Saved");
    }catch(e){S.busy=false;draw();say("Didn't save: "+(e&&e.message||e))}
  }
  async function act(fn,msg){try{var r=await fn();if(r&&r.error)throw r.error;await load();draw();if(msg)say(msg)}catch(e){say("Didn't work: "+(e&&e.message||e))}}

  document.addEventListener("input",function(e){
    var t=e.target;if(!t)return;
    if(t.id==="svQ"){S.q=t.value;var l=$("#svList");if(l)l.innerHTML=list()}
    if(S.draft&&t.id==="svT")S.draft.title=t.value;
    if(S.draft&&t.id==="svB")S.draft.body=t.value;
  });
  document.addEventListener("change",function(e){
    var k=e.target&&e.target.getAttribute&&e.target.getAttribute("data-sv-ck");if(!k)return;
    if(e.target.checked)ck[k]=1;else delete ck[k];try{localStorage.setItem("sv_checks",JSON.stringify(ck))}catch(x){}
  });
  document.addEventListener("click",async function(e){
    var t=e.target.closest&&e.target.closest("#v-sops button, #v-sops [data-sv-doc]");if(!t)return;
    var h=function(a){return t.hasAttribute("data-sv-"+a)},g=function(a){return t.getAttribute("data-sv-"+a)};
    if(h("retry"))return load();
    if(h("cat")){S.cat=g("cat");return draw()}
    if(h("doc")){S.doc=g("doc");S.open={};var f=secs(S.doc)[0];if(f)S.open[f.id]=true;draw();window.scrollTo(0,0);return}
    if(h("back")){if(leave()){S.doc=null;draw();window.scrollTo(0,0)}return}
    if(h("all")){if(S.edit)return;secs(S.doc).forEach(function(s){S.open[s.id]=!!g("all")});return draw()}
    if(h("copy")){try{await navigator.clipboard.writeText(g("copy"));t.textContent="Copied";setTimeout(function(){t.textContent="Copy"},1500)}catch(x){say("Couldn't copy it")}return}
    if(h("clear")){t.parentNode.querySelectorAll("input").forEach(function(c){c.checked=false;delete ck[c.getAttribute("data-sv-ck")]});try{localStorage.setItem("sv_checks",JSON.stringify(ck))}catch(x){}return}
    if(h("edit")){if(!leave())return;var id=g("edit"),s=S.secs.find(function(x){return x.id===id});S.edit=id;S.draft={title:s?s.title:"",body:s?s.body:""};draw();var b=$("#svT");if(b)b.scrollIntoView({block:"center"});return}
    if(h("cancel")){if(leave())draw();return}
    if(h("prev")){$("#svP").innerHTML='<div class="sv-sec" style="padding-top:14px"><div class="sv-md">'+md(S.draft.body,"preview")+'</div></div>';return}
    if(h("save")){if(!S.busy)save();return}
    if(h("undo")){var v=await db.from("sop_section_versions").select("title,body,saved_at").eq("section_id",S.edit).order("id",{ascending:false}).limit(1);
      if(v.error||!v.data.length){say(v.error?"Couldn't load it: "+v.error.message:"No earlier version yet");return}
      S.draft={title:v.data[0].title,body:v.data[0].body};draw();say("Last version loaded. Tap Save to keep it");return}
    if(h("del")){if(!confirm("Delete this section?"))return;var di=S.edit;S.edit=S.draft=null;return act(function(){return db.from("sop_sections").delete().eq("id",di)},"Section deleted")}
    if(h("mv")){if(dirty()){say("Save your changes first");return}
      var ss=secs(S.doc),i=ss.findIndex(function(x){return x.id===S.edit}),j=i+(+g("mv"));if(j<0||j>=ss.length)return;
      var o=ss.splice(i,1)[0];ss.splice(j,0,o);S.open[o.id]=true;S.edit=S.draft=null;
      return act(async function(){for(var n=0;n<ss.length;n++)if(ss[n].sort!==(n+1)*10){var r=await db.from("sop_sections").update({sort:(n+1)*10}).eq("id",ss[n].id);if(r.error)return r}})}
    if(h("new")){var name=(prompt("Name of the new SOP")||"").trim().slice(0,120);if(!name)return;
      var nid=(name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48)||"sop")+"-"+Date.now().toString(36);
      return act(async function(){var r=await db.from("sop_docs").insert({id:nid,title:name,category:"General",status:"ready",sort:500}).select("id");if(!r.error){S.doc=nid;S.edit="new";S.draft={title:"",body:""}}return r})}
  });
})();
