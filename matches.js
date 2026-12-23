(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const players = window.rankData.players, names = new Map(players.map(p=>[p.tag,p.name]));
  const params = new URLSearchParams(location.search);
  const endpoint = (location.hostname === "fish19980922.github.io" ? "https://aram-match-night-15.bestcrumb256.chatgpt.site" : location.origin) + "/api/matches";
  const chinaDay = () => new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  const el = (type, value, cls) => {
    const node=document.createElement(type);
    if(value !== undefined) node.textContent=value;
    if(cls) node.className=cls;
    return node;
  };
  const side = (g,value) => g.rows.filter(row=>row.side===value);
  const format = g => [side(g,"win").length,side(g,"loss").length].sort((a,b)=>a-b).join(" 打 ");
  const dayInput=$("day");
  dayInput.value = /^20\d\d-\d\d-\d\d$/.test(params.get("day") || "") ? params.get("day") : chinaDay();
  let report=null, archiveNext=null, archiveReady=false, archiveBusy=false, reportVersion=0;
  let fallbackData=null;
  async function api(query, options={}) {
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),18000);
    try {
      const result=await fetch(endpoint+query,{...options,signal:controller.signal});
      const data=await result.json();
      if(!result.ok) throw Error(data.error || "共享库暂时无法连接。");
      return data;
    } finally {clearTimeout(timer);}
  }
  async function read(day,before) {
    const query=new URLSearchParams(); if(day)query.set("day",day); if(before)query.set("before",before);
    try {return await api("?"+query);}
    catch {
      if(!fallbackData) {
        const response=await fetch(releaseUrl("history.json"));
        if(!response.ok) throw Error("共享库和历史备份均未加载，请刷新重试。");
        fallbackData=(await response.json()).map(game=>({...game,source:"archive",
          id:game.time.replace(/[-:T]/g,"")+"-"+game.rows.map(r=>r.tag).sort().join("-")
        })).sort((a,b)=>b.id.localeCompare(a.id));
      }
      const list=fallbackData.filter(g=>(!day || g.time.startsWith(day+"T")) && (!before || g.id<before));
      const items=day ? list : list.slice(0,15);
      return {items, backup:true,next:!day && list.length>15 ? items.at(-1).id : null,
        totals:{games:fallbackData.length,appearances:fallbackData.reduce((sum,g)=>sum+g.rows.length,0)}};
    }
  }
  function entry(g) {
    const item=el("details",undefined,"match-entry");
    const summary=el("summary",g.time.replace("T","　")+"　"+format(g));
    const mvp=g.rows.find(r=>r.badge==="MVP");
    if(mvp) summary.append(el("span","MVP　"+names.get(mvp.tag)));
    item.append(summary);
    for(const [team,title] of [["win","胜方"],["loss","败方"]]) {
      const roster=side(g,team);
      item.append(el("h3",title+" · "+roster.length+" 人",team==="loss"?"lost":""));
      const heading=el("div",undefined,"score-line score-note");
      for(const label of ["选手","K / D / A","评价","称号"]) heading.append(el("span",label));
      item.append(heading);
      for(const row of roster) {
        const line=el("div",undefined,"score-line"), link=el("a",names.get(row.tag)+" #"+row.tag);
        link.href=releaseUrl("players.html?player="+row.tag);
        line.append(link,el("span",[row.k,row.d,row.a].map(n=>n??"—").join(" / ")),el("span",row.rating??"—"),el("span",row.badge || "—"));item.append(line);
      }
    }
    item.append(el("small",g.source==="archive"?"来源 · WeGame 历史结算":"来源 · 群友确认的 WeGame 结算图","score-note"));return item;
  }
  function reportStats(games) {
    const attended=new Set(), awards=new Map(), upsets=[];
    for(const game of games) {
      for(const row of game.rows) {
        attended.add(row.tag);
        if(row.badge==="MVP") awards.set(row.tag,(awards.get(row.tag)||0)+1);
      }
      if(side(game,"win").length < side(game,"loss").length) upsets.push(game);
    }
    const best=Math.max(0,...awards.values());
    const leaders=[...awards].filter(([,n])=>n===best).map(([tag])=>names.get(tag));
    return {best,leaders,upsets,players:attended.size,games:games.length};
  }
  function metric(label,value) {
    const box=el("div",undefined,"metric");box.append(el("strong",value),el("small",label));return box;
  }
  async function loadReport() {
    const version=++reportVersion,day=dayInput.value || chinaDay();
    report=null;$("share-report").disabled=true;
    $("report-summary").replaceChildren();$("highlights").replaceChildren();$("day-games").replaceChildren();
    $("report-title").textContent=day===chinaDay()?"今晚战报":"当日战报 · "+day;
    $("report-status").textContent="正在读取群战绩…";
    try {
      const data=await read(day);
      if(version!==reportVersion)return;
      const s=reportStats(data.items);
      const notice=data.backup?"暂时连不上共享库，当前仅显示 65 场历史备份。":"";
      $("report-status").textContent=notice || (s.games?"按北京时间统计已确认入库的自定义对局。":"这一天还没有群战绩。打完一局，贴张结算图就能生成战报。");
      if(!s.games) return;
      $("report-summary").append(metric("已完成对局",s.games),metric("出场选手",s.players),metric("少打多获胜",s.upsets.length));
      if(s.leaders.length) $("highlights").append(el("p","当日 MVP 次数最多　"+s.leaders.join("、")+"（各 "+s.best+" 次）"));
      for(const g of s.upsets) $("highlights").append(el("p",g.time.slice(-5)+"　"+format(g)+" 少人方胜　"+side(g,"win").map(r=>names.get(r.tag)).join("、"),"hint"));
      $("day-games").replaceChildren(...data.items.map(entry));
      report={...s,day};
      $("share-report").disabled=!!data.backup;
    } catch {if(version===reportVersion)$("report-status").textContent="加载失败，请点「刷新战绩」重试。";}
  }
  window.nightReportShare = function(lobby) {
    if(!report || $("share-report").disabled)return null;
    const rows=[];
    if(report.leaders.length) rows.push({label:"MVP",names:report.leaders.map(name=>name+" ×"+report.best),color:"#ddc28b"});
    if(report.upsets.length) rows.push({label:"少打多",names:report.upsets.slice(0,3).map(g=>g.time.slice(-5)+"　"+format(g)+" 胜"),color:"#8bded4"});
    return {title:report.day.slice(5).replace("-"," / ")+" 群战报",caption:"共 "+report.games+" 场 · "+report.players+" 人出战 · 少打多赢了 "+report.upsets.length+" 场",
      cta:"查看双方名单和战绩",target:releaseUrl(lobby+"matches.html?day="+report.day+"#report"),rows,kind:"report"};
  };
  async function loadArchive(reset) {
    if(archiveBusy)return;
    archiveBusy=true;$("older").disabled=true;$("reload-archive").disabled=true;
    if(reset){archiveNext=null;$("archive-games").replaceChildren();$("older").hidden=true;}
    $("archive-status").textContent="正在读取群战绩…";
    try {
      const page=await read(null,archiveNext);archiveNext=page.next;
      $("archive-games").append(...page.items.map(entry));
      $("archive-status").textContent=(page.backup?"暂时连不上共享库，历史备份共 ":"全群共 ")+page.totals.games+" 场 · "+page.totals.appearances+" 次出场";
      $("older").hidden=!archiveNext;archiveReady=true;
    } catch {$("archive-status").textContent="加载失败，请点「刷新」重试。";}
    finally {archiveBusy=false;$("older").disabled=false;$("reload-archive").disabled=false;}
  }
  function tab() {
    const current=["report","archive","import"].includes(location.hash.slice(1))?location.hash.slice(1):"report";
    for(const id of ["report","archive","import"]) {
      $(id).hidden=id!==current;
      const link=document.querySelector('.ledger-tabs a[href="#'+id+'"]');
      if(id===current)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
    }
    if(current==="report")loadReport();
    if(current==="archive"&&!archiveReady)loadArchive(true);
  }
  function changeDay(day) {
    dayInput.value=day || chinaDay();const url=new URL(location.href);
    url.searchParams.set("day",dayInput.value);url.hash="report";history.replaceState(null,"",url);tab();
  }
  dayInput.onchange=()=>changeDay(dayInput.value);
  $("today").onclick=()=>changeDay(chinaDay());$("refresh").onclick=loadReport;
  $("older").onclick=()=>loadArchive(false);$("reload-archive").onclick=()=>loadArchive(true);
  window.addEventListener("hashchange",tab);
  window.addEventListener("pageshow",event=>{if(event.persisted){archiveReady=false;tab();}});
  let lastHidden=0;
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden) {lastHidden=Date.now();return;}
    if(lastHidden && Date.now()-lastHidden>30000) {archiveReady=false;tab();}
  });
  tab();

  const queryTeam=key=>(params.get(key)||"").split(",").filter(tag=>names.has(tag)).sort().join(",");
  const lockedA=queryTeam("a"),lockedB=queryTeam("b");
  const hasLock=lockedA && lockedB;
  let imageHash="", pictureURL="", generation=0, saving=false, ocrLoader=null;
  function select(options,value) {
    const input=el("select");
    for(const [v,label] of options) {const opt=el("option",label);opt.value=v;input.append(opt);}
    input.value=value||"";return input;
  }
  function addRow(row={}) {
    const box=el("div",undefined,"review-row");
    for(const [key,label] of Object.entries({tag:"召唤师 ID",side:"胜负",k:"击杀",d:"死亡",a:"助攻",rating:"评价",badge:"称号"})) {
      const field=el("label",label);let input;
      if(key==="tag")input=select([["","选玩家"],...players.map(p=>[p.tag,p.name+" #"+p.tag])],row.tag);
      else if(key==="side")input=select([["","选胜负"],["win","胜方"],["loss","败方"]],row.side);
      else if(key==="badge")input=select([["","无"],["MVP","MVP"],["SVP","SVP"]],row.badge);
      else {input=el("input");input.type="number";input.min="0";input.max=key==="rating"?"100":"999";input.step=key==="rating"?"0.1":"1";input.value=row[key]??"";}
      if(key==="tag"||key==="side")input.required=true;
      input.dataset.field=key;field.append(input);box.append(field);
    }
    const remove=el("button","删除");remove.type="button";remove.onclick=()=>{box.remove();onEdit();};
    box.append(remove);$("review-rows").append(box);
  }
  function rows() {
    return Array.from($("review-rows").children,box=>Object.fromEntries(Array.from(box.querySelectorAll("[data-field]"),f=>
      [f.dataset.field,f.type==="number" ? (f.value===""?null:Number(f.value)) : f.value])));
  }
  function onEdit() {
    $("confirmed").checked=false;
    $("add-row").disabled=$("review-rows").children.length>=10;
    if(!hasLock)return;
    const r=rows(),ids=team=>r.filter(p=>p.side===team).map(p=>p.tag).sort().join(",");
    const winner=ids("win")===lockedA && ids("loss")===lockedB ? "A" : ids("win")===lockedB && ids("loss")===lockedA ? "B":"";
    $("lineup-check").textContent=winner?"与大厅锁定的双方阵容相符 · "+winner+" 队胜。":"当前名单和大厅锁定的阵容不同。请对照原图，确认后将按实际双方入库。";
  }
  $("add-row").onclick=()=>{addRow();onEdit();};
  $("review").addEventListener("input",e=>{if(e.target!==$("confirmed"))onEdit();});
  function loadOCR() {
    if(typeof window.readWeGameScoreboard==="function")return Promise.resolve();
    if(!ocrLoader)ocrLoader=new Promise((resolve,reject)=>{
      const script=el("script");script.src=releaseUrl("wegame-ocr.js");
      script.onload=resolve;script.onerror=()=>{ocrLoader=null;reject(Error());};document.head.append(script);
    });
    return ocrLoader;
  }
  async function accept(file) {
    if(saving || !file)return;
    const gen=++generation;
    $("review").hidden=true;$("saved-report").hidden=true;$("post-status").textContent="";
    $("file-name").textContent=file.name || "粘贴的图片";
    if(pictureURL)URL.revokeObjectURL(pictureURL);
    if(!file.type.startsWith("image/") || file.size>25*1024*1024){$("ocr-status").textContent="请选择小于 25 MB 的结算图片。";return;}
    $("ocr-status").textContent="正在读取图片…";imageHash="";
    pictureURL=URL.createObjectURL(file);const preview=$("preview");preview.src=pictureURL;
    let detected={rows:[],time:"",warnings:[]};
    try {
      await preview.decode();
      const digest=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());
      if(gen!==generation)return;
      imageHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
    } catch {if(gen===generation)$("ocr-status").textContent="无法读取图片，请选择 PNG 或 JPG 格式的截屏。";return;}
    try {
      await loadOCR();if(gen!==generation)return;
      detected=await window.readWeGameScoreboard(preview,players,msg=>{if(gen===generation && typeof msg==="string")$("ocr-status").textContent=msg;});
    } catch {}
    if(gen!==generation)return;
    const list=Array.isArray(detected?.rows)?detected.rows.slice(0,10):[];
    $("review-rows").replaceChildren();
    if(list.length)list.forEach(addRow);
    else {for(let i=0;i<6;i++)addRow({});}
    $("played-at").value=detected?.time || "";
    $("ocr-status").textContent=(list.length?"已提取 "+list.length+" 行，请对照原图核对。":"这张图未能识别，请按原图补全时间和名单。")+
      (detected?.warnings?.length ? " "+detected.warnings.join(" ") : "");
    $("review").hidden=false;onEdit();
  }
  $("file").onchange=e=>{accept(e.target.files[0]);e.target.value="";};
  document.addEventListener("paste",e=>{
    const entry=Array.from(e.clipboardData?.items || []).find(i=>i.kind==="file" && i.type.startsWith("image/"));
    if(entry){e.preventDefault();location.hash="import";accept(entry.getAsFile());}
  });
  const drop=$("drop");
  drop.ondragover=e=>{e.preventDefault();drop.classList.add("drag");};drop.ondragleave=()=>drop.classList.remove("drag");
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove("drag");accept(e.dataTransfer.files[0]);};
  $("review").onsubmit=async e=>{
    e.preventDefault();if(saving || !imageHash || !$("confirmed").checked)return;
    const game={time:$("played-at").value,rows:rows()};
    const teams=["win","loss"].map(s=>side(game,s).length);
    if(teams.some(n=>n<2 || n>5) || new Set(game.rows.map(r=>r.tag)).size!==game.rows.length){$("post-status").textContent="请检查重复选手和双方人数，每队 2 至 5 人。";return;}
    saving=true;$("submit").disabled=true;$("file").disabled=true;
    $("post-status").textContent="正在发布到群战绩库…";
    try {
      const data=await api("",{method:"POST",body:new URLSearchParams({record:JSON.stringify(game),confirmed:"yes",hash:imageHash})});
      archiveReady=false;dayInput.value=data.time.slice(0,10);
      $("post-status").textContent=data.duplicate?"这场已经在群战绩库里了，本次没有重复计数。":"已发布，群友打开同一天的战报就能看到。";
      $("saved-report").href=releaseUrl("matches.html?day="+dayInput.value+"#report");$("saved-report").hidden=false;$("review").hidden=true;
    } catch(error) {$("post-status").textContent=(error.name==="TypeError" || error.name==="AbortError" || error instanceof SyntaxError?"连接共享库失败。":error.message)+" 核对内容已留在当前页面，可再次提交。";}
    finally {saving=false;$("submit").disabled=false;$("file").disabled=false;}
  };
})();
