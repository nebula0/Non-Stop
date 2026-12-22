/* Non-stop · full records. Each reading's questions, answers and feedback as one Markdown text:
   kept in this browser (IndexedDB), copied to the page's own cloud database (collection "recs", one doc per reading),
   and downloadable. The short list on the start screen lives in history.js. */
const REC='rec:';   // IndexedDB keys; prunePdfs() leaves them alone
let recP=Promise.resolve(),recBad=false;
const inStore=(mode,fn)=>idb().then(db=>new Promise((ok,no)=>{const t=db.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>{db.close();ok(q?.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}}));
const allRecs=()=>recP.then(()=>inStore('readonly',st=>st.getAll(IDBKeyRange.bound(REC,REC+'\uffff')))).then(a=>a.sort((x,y)=>(y.at||0)-(x.at||0)));
// called after each graded answer and when the summary opens; the same reading always writes the same record
function saveRec(o){
  if(!answered(o))return;
  if(!o.sid)o.sid=newId();
  const sk=o.res.filter(r=>r?.skip).length,v={id:String(o.sid),at:sidTime(o.sid),title:o.title||'未命名',unit:o.unit||'',depth:DEPTH[o.depth].name,avg:avgOf(o),n:o.res.filter(r=>r?.rounds?.length).length,total:o.chunks.length-sk,md:recMd(o),done:o.phase==='done'&&nextOpen(o)<0};
  recP=recP.then(()=>inStore('readwrite',st=>st.put(v,REC+v.id))).then(()=>cloudSoon(v)).catch(e=>{console.error(e);if(!recBad){recBad=true;toast('這個瀏覽器存不了紀錄,讀完請下載筆記。')}});
}
async function deleteRec(id){
  id=String(id);cPend.delete(id);cDone.delete(id);
  recP=recP.then(()=>inStore('readwrite',st=>st.delete(REC+id))).then(()=>cRun).then(()=>DBX?.doc('recs/'+id).delete()).catch(e=>console.error(e));
  return recP;
}

/* a copy of each record goes to this page's own database, readable by the owner only; the browser copy stays the original.
   Without the db capability nothing happens. */
let DBX=null,cloudMsg='';const cPend=new Map(),cDone=new Map();let cT=0,cRun=null;
const cKey=v=>v.md+'|'+!!v.done;
const cSay=m=>{cloudMsg=m;const e=$('#cst');if(e)e.textContent=m};
const cErr=e=>{console.error(e);cSay('雲端這次沒有同步,紀錄仍在這個瀏覽器,下次打開會再試。')};
function cloudSoon(v){if(cDone.get(v.id)===cKey(v))return;cPend.set(v.id,v);if(!DBX)return;clearTimeout(cT);cT=setTimeout(cloudFlush,2500)}
function cloudFlush(){
  clearTimeout(cT);if(!DBX||cRun)return cRun;
  return cRun=(async()=>{
    try{
      while(cPend.size){
        const [id,v]=cPend.entries().next().value;cPend.delete(id);
        if(cDone.get(id)===cKey(v))continue;
        try{await DBX.doc('recs/'+id).set({title:v.title,unit:v.unit||'',depth:v.depth,avg:v.avg,n:v.n,total:v.total,done:!!v.done,md:v.md,updated:Date.now()});cDone.set(id,cKey(v))}
        catch(e){if(!cPend.has(id))cPend.set(id,v);throw e}
      }
      cSay('已同步到這個頁面的雲端資料庫,只有你看得到。');
    }catch(e){cErr(e)}finally{cRun=null}
  })();
}
// docs that exist only in the cloud (an older version, another device) are copied into this browser so they show in the list
const cloudReady=(async()=>{
  try{
    DBX=(await window.claude?.use?.('db'))||null;if(!DBX)return;
    const snap=await DBX.collection('recs').get(),have=new Set((await allRecs()).map(x=>String(x.id)));
    for(const d of snap.docs){
      const x=d.data(),id=String(d.id);cDone.set(id,cKey(x));
      if(!have.has(id)&&typeof x.md==='string')await inStore('readwrite',st=>st.put({id,at:/^\d{10,}$/.test(id)?+id:x.updated||0,title:x.title||'未命名',unit:x.unit||'',depth:x.depth||'',avg:x.avg||0,n:x.n||0,total:x.total||0,md:x.md,done:!!x.done},REC+id));
    }
    (await allRecs()).forEach(cloudSoon);
    cPend.size?cloudFlush():cSay(cDone.size?'已同步到這個頁面的雲端資料庫,只有你看得到。':'');
    if($('#log')||$('#lecs'))refreshLog();
  }catch(e){cErr(e)}
})();

/* ---------- the start-screen list: short records (history.js) joined with full records by id ---------- */
// "## 第 N 段(V 分)" sections of a record's Markdown, back to list items; for records that have no short record
function mdItems(md){
  return String(md||'').split(/\n(?=## 第 )/).slice(1).map(sec=>{
    const h=sec.match(/^## 第 (\d+) 段.*?\((\d+) 分\)/),last=sec.split('**Q:**').pop(),one=t=>String(t||'').replace(/\s+/g,' ').trim().slice(0,140);
    return h?{k:+h[1]-1,v:+h[2],q:one((sec.match(/\*\*Q:\*\* (.+)/)||[])[1]),g:one((last.match(/^> 缺口:(.+)$/m)||[])[1])}:null;
  }).filter(Boolean);
}
async function histEntries(){
  const log=loadLog(),recs=await allRecs().catch(()=>[]),by=new Map(recs.map(x=>[String(x.id),x])),seen=new Set();
  const out=log.map(r=>{seen.add(String(r.id));const x=by.get(String(r.id));return {...r,md:x?.md||''}});
  for(const x of recs){
    if(seen.has(String(x.id)))continue;
    const at=x.at||(/^\d{10,}$/.test(x.id)?+x.id:0);
    out.push({id:x.id,at,title:x.title,unit:x.unit,items:mdItems(x.md),md:x.md,line:`${logDay(at)}・${DEPTH[x.depth]?.name||x.depth||''}・${x.n} / ${x.total} 段・理解 ${x.avg}`});
  }
  return out.sort((a,b)=>(b.at||0)-(a.at||0));
}
const pastRecs=async()=>(await histEntries()).map(r=>({id:r.id,title:r.title,unit:r.unit,gaps:r.items.map(x=>x.g).filter(Boolean)}));

/* ---------- download ---------- */
async function downloadRec(r){
  const name=`${new Date(r.at||sidTime(r.id)).toLocaleDateString('sv')} ${r.title||'閱讀筆記'}`.replace(/[\\/:*?"<>|#^\[\]\n]+/g,' ').slice(0,70).trim()+' Non-stop.md';
  const how=await saveFile(name,r.md);
  if(how==='saved')return toast('已下載');
  if(how==='declined')return toast('沒有存檔');
  try{await navigator.clipboard.writeText(r.md);toast('這裡不能下載,已改成複製')}catch{toast('這裡不能下載,也不能自動複製')}
}
