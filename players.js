"use strict";
const byId=id=>document.getElementById(id);
function element(tag,text,css){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(css)node.className=css;
  return node;
}
const players=window.rankData.players;
const textRank=p=>p.rank===null?"待查":(p.provisional?"暂排第 ":"第 ")+p.rank+" 名";
const tag=new URL(location.href).searchParams.get("player");
function showRanking(){
  byId("rank-link").setAttribute("aria-current","page");
  byId("ranking").hidden=false;
  const verified=players.filter(p=>p.rank!==null).length;
  byId("coverage").textContent=verified+" 人已有估分 · 共 "+players.length+" 人";
  const list=byId("rank-list");
  for(const p of players){
    const card=element("a",undefined,"rank-card");card.href="players.html?player="+p.tag;
    const where=element("span",p.rank===null?"—":String(p.rank),"place");
    const body=element("div"),name=element("strong",p.name);
    name.append(element("span","#"+p.tag,"card-tag"));
    body.append(name,element("small",(p.provisional&&p.rank!==null?"暂排 · ":"")+p.coverage+"/3 家有效估分 · "+p.matches+" 场自定义"));
    card.append(where,summonerAvatar(p.name,p.tag),body);list.append(card);
  }
}
function showPlayer(p){
  const customLink=byId("custom-link");
  if(customLink)customLink.hash="p-"+p.tag;
  document.title="海克斯集团｜"+p.name+"的选手档案";
  byId("page-title").textContent=p.name;
  byId("page-subtitle").textContent="#"+p.tag+"　·　"+textRank(p)+"　·　"+p.coverage+"/3 家有效估分";
  const hero=byId("page-title").closest("header");
  hero.classList.add("player-hero");
  const identity=byId("page-title").parentElement;
  identity.prepend(summonerAvatar(p.name,p.tag));
  if(wegameCareerTags.has(p.tag)){
    const banner=element("figure",undefined,"wegame-career");
    const art=element("img");
    art.alt=p.name+"#"+p.tag+" 的 WeGame 生涯横幅";
    art.width=720;art.height=200;art.src="career-"+p.tag+".webp";
    banner.append(art,element("figcaption","WeGame 个人生涯 · 2026 年 12 月 23 日"));
    hero.classList.add("with-career");hero.append(banner);
  }else{
    const reason=p.tag==="13747"?"本次 WeGame 搜索没有找到该 ID。":"该选手在 WeGame 设置了生涯查询权限。";
    identity.append(element("small",reason,"career-note"));
  }
  byId("profile").hidden=false;byId("player-style").textContent=p.style;
  const facts=[["自定义出场",p.matches+" 场"],["自定义胜负",p.wins+" 胜 "+(p.matches-p.wins)+" 负"],["WeGame 场均评价",p.avg.toFixed(1)],["最佳表现",p.mvp+" 次 MVP · "+p.svp+" 次 SVP"]];
  for(const [label,value] of facts){
    const block=element("div",undefined,"fact");block.append(element("span",label),element("strong",value));byId("profile-facts").append(block);
  }
  for(const s of p.scores){
    const row=element("div",undefined,"rating-row");
    const a=element("a",s.source);a.href=s.url;a.target="_blank";a.rel="noopener noreferrer";
    const scoreText=s.score===null?"暂无分数":String(s.score)+(Number.isFinite(s.uncertainty)?" ± "+s.uncertainty:"");
    row.append(a,element("strong",scoreText));
    const meta=[s.metric,s.region,s.asOf&&"数据或查分日期 "+s.asOf].filter(Boolean);
    if(s.score!==null){meta.push("本组有分选手中第 "+s.sourceRank+" / "+s.sourceCount+" 名");}
    if(s.status)meta.push(s.status);
    if(s.cutoff)meta.push("最近结算 "+s.cutoff);
    if(Number.isFinite(s.games))meta.push("近 30 天 "+s.games+" 场");
    if(s.tier)meta.push("平台档位 "+s.tier);
    if(s.stability)meta.push("估值稳定性"+s.stability);
    row.append(element("small",meta.join(" · ")));byId("ratings").append(row);
  }
  if(p.coverage<3){
    byId("ratings").append(element("small",p.rank===null?"目前没有可用于排名的平台分数。":"综合排名只使用双方都查到的平台。","hint"));
  }
  openThread(p.tag);
}
function showInvalid(){
  byId("page-title").textContent="选手介绍";byId("page-subtitle").textContent="自定义大乱斗";byId("invalid").hidden=false;
}
function localGet(key){try{return localStorage.getItem(key)}catch{return null}}
function localSet(key,value){try{localStorage.setItem(key,value)}catch{}}
async function openThread(tag){
  const ui=byId("comments-ui");
  byId("comment-note").textContent="任何人都可以填昵称留言、回复。昵称由留言者自填，所有访问者可见。";
  const apiRoot=location.hostname==="fish19980922.github.io"?"https://aram-match-night-15.bestcrumb256.chatgpt.site":location.origin;
  const endpoint=apiRoot+"/api/comments/"+tag;
  const form=element("form",undefined,"comment-form");
  const author=element("input");author.name="author";author.maxLength=24;author.required=true;author.autocomplete="nickname";author.value=localGet("match-night-nickname")||"";
  const body=element("textarea");body.name="body";body.required=true;body.maxLength=500;body.rows=3;
  const makeLabel=(title,input)=>{const l=element("label",title);l.append(input);return l;};
  const target=element("div",undefined,"inline-buttons");target.hidden=true;
  const targetLabel=element("span",undefined,"reply-context");const cancel=element("button","取消回复","link-btn");cancel.type="button";target.append(targetLabel,cancel);
  const submit=element("button","发表留言","primary");submit.type="submit";
  const actionStatus=element("p","","thread-status");actionStatus.setAttribute("role","status");
  form.append(makeLabel("留言昵称",author),target,makeLabel("留言内容",body),submit,actionStatus);
  const status=element("p","正在读取留言…","thread-status");status.setAttribute("role","status");
  const list=element("ol",undefined,"thread-list");
  const more=element("button","加载更多","link-btn"),refresh=element("button","刷新留言","link-btn");
  more.type=refresh.type="button";more.hidden=true;
  const controls=element("div",undefined,"inline-buttons");controls.append(refresh,more);
  ui.append(form,status,list,controls);
  let device=localGet("match-night-comment-device");
  const newId=()=>typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),(v,i)=>((i===6?(v&15)|64:i===8?(v&63)|128:v).toString(16).padStart(2,"0"))).join("").replace(/^(........)(....)(....)(....)(............)$/,"$1-$2-$3-$4-$5");
  if(!device){device=newId();localSet("match-night-comment-device",device);}
  const ownKey="match-night-own-"+tag;
  const own=()=>{try{return new Set(JSON.parse(localGet(ownKey)||"[]"));}catch{return new Set();}};
  let replyTo=null,draft=null,cursor=null,busy=false,visible=new Set();
  function setReply(id,name){replyTo=id;target.hidden=!id;targetLabel.textContent=id?"正在回复 "+name:"";submit.textContent=id?"发表回复":"发表留言";}
  cancel.onclick=()=>setReply(null,"");
  async function request(url,opts={}){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{
      const resp=await fetch(url,{...opts,credentials:"omit",cache:"no-store",signal:controller.signal});
      const result=await resp.json().catch(()=>null);
      if(!resp.ok||!result)throw new Error(result?.error||"留言服务暂时无法访问，请稍后重试。");
      return result;
    }catch(err){if(err.name==="AbortError"||err instanceof TypeError)throw new Error("当前网络未能连接留言服务，请稍后重试。");throw err;}
    finally{clearTimeout(timer);}
  }
  function row(comment){
    const li=element("li"),header=element("div");
    header.append(element("span",comment.author,"comment-author"),element("span","　"+new Date(comment.created).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}),"comment-time"));
    li.append(header);
    if(comment.replyTo)li.append(element("p","回复 "+(comment.parentAuthor||"已撤回的留言"),"reply-context"));
    li.append(element("p",comment.body,"comment-text"));
    const actions=element("div",undefined,"inline-buttons"),reply=element("button","回复","link-btn");reply.type="button";
    reply.onclick=()=>{setReply(comment.id,comment.author);body.focus();};actions.append(reply);
    if(own().has(comment.id)){
      const del=element("button","撤回我的留言","link-btn");del.type="button";
      del.onclick=async()=>{del.disabled=true;try{await request(endpoint+"/remove",{method:"POST",body:new URLSearchParams({id:comment.id,device})});const ids=own();ids.delete(comment.id);localSet(ownKey,JSON.stringify([...ids]));if(replyTo===comment.id)setReply(null,"");await load(false);actionStatus.textContent="留言已撤回。";}catch(err){actionStatus.textContent=err.message;del.disabled=false;}};
      actions.append(del);
    }
    li.append(actions);return li;
  }
  let readGeneration=0;
  async function load(append){
    if(append&&busy)return;
    const generation=++readGeneration;busy=true;more.disabled=refresh.disabled=true;
    if(!append)status.textContent="正在读取留言…";
    try{
      const url=new URL(endpoint);url.searchParams.set("updated",String(Date.now()));
      if(append&&cursor)url.searchParams.set("before",cursor);
      const result=await request(url.href);
      if(generation!==readGeneration)return;
      if(!append){visible=new Set();list.replaceChildren();}
      for(const comment of result.items){if(!visible.has(comment.id)){list.append(row(comment));visible.add(comment.id);}}
      cursor=result.next;more.hidden=!cursor;status.textContent=list.children.length?"":"还没有留言。";
    }catch(err){if(generation===readGeneration)status.textContent=err.message;}
    finally{if(generation===readGeneration){busy=false;more.disabled=refresh.disabled=false;}}
  }
  more.onclick=()=>load(true);refresh.onclick=()=>load(false);
  form.onsubmit=async event=>{
    event.preventDefault();if(submit.disabled)return;
    const nickname=author.value.trim(),message=body.value.trim();
    if(!nickname||!message){actionStatus.textContent="请填写昵称和留言。";return;}
    const signature=JSON.stringify([nickname,message,replyTo]);if(!draft||draft.signature!==signature)draft={signature,id:newId()};
    const posting=draft.id;
    submit.disabled=true;author.readOnly=body.readOnly=true;cancel.disabled=true;
    try{
      await request(endpoint,{method:"POST",body:new URLSearchParams({id:posting,device,author:nickname,body:message,replyTo:replyTo||""})});
      localSet("match-night-nickname",nickname);const ids=own();ids.add(posting);localSet(ownKey,JSON.stringify([...ids].slice(-300)));
      body.value="";draft=null;setReply(null,"");actionStatus.textContent="已发表，其他人打开这位选手的介绍页就能看到。";await load(false);
    }catch(err){actionStatus.textContent=err.message;}
    finally{submit.disabled=false;author.readOnly=body.readOnly=false;cancel.disabled=false;}
  };
  await load(false);
}
if(tag===null)showRanking();else{const player=players.find(p=>p.tag===tag);if(player)showPlayer(player);else showInvalid();}

