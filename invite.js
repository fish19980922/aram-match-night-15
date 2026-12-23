(() => {
  "use strict";
  const brand = "海克斯集团";
  const lobby = "https://fish19980922.github.io/aram-match-night-15/";
  const sans = '"Microsoft YaHei","PingFang SC",sans-serif';
  const serif = '"Songti SC","STSong","SimSun",Georgia,serif';
  const byId = id => document.getElementById(id);
  const el = (tag, text, className) => {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  };
  function lobbyInfo() {
    return {title:"大乱斗开团邀请", caption:"分队、轮换、实力榜和队友留言", cta:"进入分队大厅", target:new URL("join.html",lobby).href, rows:[], kind:"lobby"};
  }
  function roundInfo(value) {
    const game = typeof parseShared === "function" && parseShared(value || "");
    if (!game) return null;
    const r = game.round, target = new URL(lobby);
    target.searchParams.set("lineup",value);
    const rows = [["A 队",r.a,"#8bded4"],["B 队",r.b,"#eca6b5"],["候场",r.present & ~(r.a|r.b),"#ccb889"]].map(([label,mask,color])=>({
      label, names:members(mask).map(p=>p.name), color
    }));
    return {title:"第 "+game.number+" 局 · "+r.mode,caption:game.date+"　已锁定阵容",cta:"查看本局名单",target:releaseUrl(target),rows,kind:"round"};
  }
  function context(isLockedRound) {
    const url = new URL(location.href);
    if (isLockedRound) {
      if (typeof state==="undefined" || !state.active) return null;
      const link = new URL(shareAddress(state.active,state.date,state.rounds.length+1));
      return roundInfo(link.searchParams.get("lineup"));
    }
    if (url.searchParams.has("lineup")) return roundInfo(url.searchParams.get("lineup")) || lobbyInfo();
    const name = url.pathname.split("/").pop();
    if (name==="matches.html") return window.nightReportShare?.(lobby) || null;
    if (name==="custom.html") return {title:"自定义实力榜",caption:"用群内自定义战绩，看大家的实战表现。",cta:"打开自定义榜",target:releaseUrl(lobby+"custom.html"),rows:[],kind:"board"};
    if (name==="players.html") {
      const tag = url.searchParams.get("player");
      const p = window.rankData?.players.find(p=>p.tag===tag);
      if(p) return {title:p.name,caption:"选手档案 · #"+p.tag,cta:"看介绍，给队友留言",target:releaseUrl(lobby+"players.html?player="+p.tag),rows:[],kind:"player"};
      return {title:"三平台实力榜",caption:"看三家平台的估分，点名字认识队友。",cta:"查看选手实力榜",target:releaseUrl(lobby+"players.html"),rows:[],kind:"board"};
    }
    return lobbyInfo();
  }
  function shareText(info) {
    const lines=[brand+"｜"+info.title,info.caption];
    for(const r of info.rows) lines.push(r.label+"　"+(r.names.join("、")||"无人候场"));
    lines.push(info.target);
    return lines.join("\n");
  }
  function loadArt() {
    return new Promise(resolve=>{
      const art=new Image();
      art.onload=()=>resolve(art);art.onerror=()=>resolve(null);
      art.src="arena-banner.webp";
    });
  }
  function wrapNames(ctx,names,width) {
    const lines=[];let line="";
    for(const name of names.length?names:["无人候场"]) {
      const next=line?line+"、"+name:name;
      if(line && ctx.measureText(next).width>width) {lines.push(line);line=name;} else line=next;
    }
    if(line)lines.push(line);
    return lines;
  }
  function drawQr(ctx,target,x,y,maxSize) {
    const qr=qrcode(0,"M");qr.addData(target,"Byte");qr.make();
    const count=qr.getModuleCount(),cell=Math.floor(maxSize/(count+8));
    const size=(count+8)*cell;
    x+=Math.floor((maxSize-size)/2);y+=Math.floor((maxSize-size)/2);
    ctx.fillStyle="#ffffff";ctx.fillRect(x,y,size,size);
    ctx.fillStyle="#0a151b";
    for(let row=0;row<count;row++)for(let col=0;col<count;col++){
      if(qr.isDark(row,col))ctx.fillRect(x+(col+4)*cell,y+(row+4)*cell,cell,cell);
    }
  }
  async function makePoster(info) {
    const width=920, margin=58, hero=350;
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    ctx.font="500 28px "+sans;
    const sections=info.rows.map(r=>({...r,lines:wrapNames(ctx,r.names,width-2*margin-119)}));
    const rosterHeight=sections.reduce((total,r)=>total+18+r.lines.length*42,0);
    const footer=hero+164+rosterHeight+22;
    canvas.width=width;canvas.height=footer+284;
    ctx.fillStyle="#101d27";ctx.fillRect(0,0,width,canvas.height);
    const art=await loadArt();
    if(art) {
      const ratio=Math.max(width/art.width,hero/art.height),w=art.width*ratio,h=art.height*ratio;
      ctx.drawImage(art,width-w,(hero-h)/2,w,h);
    }
    const shade=ctx.createLinearGradient(0,0,width,0);
    shade.addColorStop(0,"rgba(4,12,18,.78)");shade.addColorStop(.50,"rgba(4,12,18,.36)");shade.addColorStop(1,"rgba(4,12,18,.02)");
    ctx.fillStyle=shade;ctx.fillRect(0,0,width,hero);
    ctx.strokeStyle="#c4a66e";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(25,69);ctx.lineTo(25,23);ctx.lineTo(94,23);ctx.stroke();
    ctx.beginPath();ctx.moveTo(width-25,hero-69);ctx.lineTo(width-25,hero-23);ctx.lineTo(width-94,hero-23);ctx.stroke();
    ctx.fillStyle="#e0c690";ctx.font="600 25px "+sans;ctx.fillText("自定义大乱斗",margin,139);
    ctx.fillStyle="#fff0d3";ctx.font="700 98px "+serif;ctx.fillText(brand,margin-3,259);
    ctx.fillStyle="#b79b65";ctx.fillRect(0,hero,width,3);
    ctx.textBaseline="top";
    let font=info.kind==="player"?58:62;
    while(font>30){ctx.font="700 "+font+"px "+serif;if(ctx.measureText(info.title).width<=width-margin*2)break;font-=2;}
    ctx.fillStyle="#f9e9cc";ctx.fillText(info.title,margin,hero+34);
    ctx.fillStyle="#bbcccf";ctx.font="400 27px "+sans;ctx.fillText(info.caption,margin,hero+117);
    let y=hero+169;
    for(const r of sections) {
      ctx.fillStyle=r.color;ctx.font="700 27px "+sans;ctx.fillText(r.label,margin,y);
      ctx.fillStyle="#e9eeeb";ctx.font="500 28px "+sans;
      for(const line of r.lines){ctx.fillText(line,margin+110,y);y+=42;}
      y+=18;
    }
    ctx.fillStyle="#425054";ctx.fillRect(margin,footer,width-2*margin,1);
    ctx.fillStyle="#e9d4a3";ctx.font="700 38px "+sans;ctx.fillText(info.cta,margin,footer+91);
    ctx.fillStyle="#bacace";ctx.font="400 27px "+sans;ctx.fillText("微信长按识别右侧二维码",margin,footer+155);
    drawQr(ctx,info.target,width-margin-232,footer+22,232);
    return canvas.toDataURL("image/jpeg",0.94);
  }
  let lastTrigger=null,generation=0,current=null;
  const dialog=el("dialog",null,"invite-dialog");dialog.setAttribute("aria-labelledby","invite-heading");
  const heading=el("h2","群分享卡");heading.id="invite-heading";
  const close=el("button","关闭","link-btn");close.type="button";
  const top=el("div",null,"line");top.append(heading,close);
  const imageLink=el("a");imageLink.className="invite-image-link";imageLink.target="_blank";imageLink.rel="noopener";
  const image=el("img");imageLink.append(image);
  const help=el("p","手机长按图片保存或转发；群友打开大图后，长按识别二维码。","hint");
  const actions=el("div",null,"actions");
  const download=el("a","保存邀请图","invite-save");
  const copy=el("button","复制邀请文字","link-btn");copy.type="button";actions.append(download,copy);
  const status=el("p","","hint");status.setAttribute("role","status");
  const field=el("textarea",null,"copy-field");field.readOnly=true;field.hidden=true;field.rows=5;field.setAttribute("aria-label","可复制的群邀请文字");
  dialog.append(top,imageLink,help,actions,field,status);document.body.append(dialog);
  function hide(){
    generation++;
    if(typeof dialog.close==="function"&&dialog.open)dialog.close();else dialog.removeAttribute("open");
    if(lastTrigger)lastTrigger.focus();
  }
  close.onclick=hide;
  dialog.addEventListener("click",event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)hide();}});
  dialog.addEventListener("cancel",event=>{event.preventDefault();hide();});
  copy.onclick=async()=>{
    if(!current)return;
    const value=shareText(current);
    try{await navigator.clipboard.writeText(value);status.textContent="邀请文字已复制，可以粘贴到微信群。";}
    catch{field.value=value;field.hidden=false;field.focus();field.select();status.textContent="长按上方邀请文字复制。";}
  };
  async function openInvite(trigger){
    const info=context(trigger.dataset.invite==="round");if(!info)return;
    current=info;lastTrigger=trigger;const key=++generation;
    const isReport=info.kind==="report";
    heading.textContent=isReport?"群战报卡":"群分享卡";
    download.textContent=isReport?"保存战报图":"保存邀请图";
    copy.textContent=isReport?"复制战报链接和摘要":"复制邀请文字";
    field.hidden=true;imageLink.hidden=true;download.hidden=true;status.textContent=isReport?"正在生成战报卡…":"正在准备邀请卡…";
    if(typeof dialog.showModal==="function"){if(!dialog.open)dialog.showModal();}else dialog.setAttribute("open","");
    close.focus();
    try{
      const poster=info.kind==="lobby"?releaseUrl("group-invite.jpg"):await makePoster(info);
      if(key!==generation)return;
      image.alt=brand+" · "+info.title+"，长按识别二维码"+info.cta;
      image.src=poster;
      if(info.kind==="lobby"){imageLink.href=poster;}else{imageLink.removeAttribute("href");}
      imageLink.hidden=false;download.href=poster;download.download=brand+"-"+info.title+".jpg";download.hidden=false;status.textContent="";
    }catch{if(key===generation)status.textContent="邀请图暂时无法生成，可以先复制邀请文字。";}
  }
  for(const link of document.querySelectorAll("[data-invite]")){
    link.addEventListener("click",e=>{e.preventDefault();openInvite(link);});
  }
})();
