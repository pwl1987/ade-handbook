(function(){
'use strict';
const C=window.ADECore,CAT=window.ADE_CATALOG,CONCEPT='wayfinder';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const main=$('#main');
const state={
  answers:C.readStore(CONCEPT,'answers',{})||{},
  rawGoal:C.readStore(CONCEPT,'rawGoal','')||'',
  briefLocked:!!C.readStore(CONCEPT,'briefLocked',false),
  overrides:C.readStore(CONCEPT,'overrides',{})||{},
  previewTab:'summary',commandGroup:'all',libraryTab:'chapters',
  route:'home',params:new URLSearchParams(''),lastRoute:null,pendingFocus:null
};
let toastTimer=null,lastOverlayFocus=null;
window.ADE_WAYFINDER={state,getBrief:()=>C.computeNeedBrief(state.answers,state.rawGoal),getGoal:goalBy};
function toast(msg){const el=$('#bToast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200);}
const save=(k,v)=>C.writeStore(CONCEPT,k,v);
function parse(){const raw=location.hash.replace(/^#/,'');const [r,q]=raw.split('?');return {route:C.getRoute(r||'home'),params:new URLSearchParams(q||'')};}
const glyphs={home:'⌂',flow:'⇄',commands:'⌘',environment:'▣',library:'▤'};
const shortNames={home:'我的导航',flow:'研发流程',commands:'指令库',environment:'环境工具',library:'知识百科'};
function updateChrome(){
  const cur=C.ROUTES[state.route].channel;
  $('#mainnav').innerHTML=C.CHANNELS.map(ch=>`<a href="#${ch.routes[0]}"${ch.id===cur?' aria-current="page"':''}>${esc(ch.label)}</a>`).join('');
  $('#mobileTabs').innerHTML=C.CHANNELS.map(ch=>`<a href="#${ch.routes[0]}"${ch.id===cur?' aria-current="page"':''}><span class="g" aria-hidden="true">${glyphs[ch.id]}</span><span>${shortNames[ch.id]}</span></a>`).join('');
  $('#siteFoot').innerHTML=`<span><strong>ADE 路标</strong> · V5.4 R3.1 阶段 A 候选 B · 设计预览，不联网、不调用 AI。</span><span>五频道 · 18 个既有入口 · 内容快照 v${esc(CAT.meta.version)}</span>`;
}
function chipsNav(channel,route){
  const ch=C.getChannel(channel);
  return `<nav class="chips-nav" aria-label="${esc(ch.label)}子导航">${ch.routes.map(r=>`<a href="#${r}"${r===route?' aria-current="page"':''}>${esc(C.ROUTES[r].title)}</a>`).join('')}</nav>`;
}
function head(kicker,title,lead){return `<header class="page-head"><div class="page-kicker">${esc(kicker)}</div><h1>${title}</h1>${lead?`<p class="lead">${lead}</p>`:''}</header>`;}
function journey(active){
  const stops=[['01','判断现状','diagnose'],['02','发现需求','needs'],['03','形成 Goal','goal'],['04','真实产品验证','ui']];
  return `<ol class="journey" aria-label="研发旅程四站">${stops.map((s,i)=>{const cls=i===active?'active':i<active?'done':'';return `<li class="${cls}"${i===active?' aria-current="step"':''}><a href="#${s[2]}"><span class="n" aria-hidden="true">${i+1}</span><span><small>STOP ${s[0]}</small><strong>${s[1]}</strong></span></a></li>`;}).join('')}</ol>`;
}

/* Home */
function homeView(){
  const colA=['start','needs'].map(id=>C.SCENARIOS.find(s=>s.id===id));
  const colB=['feature','goal'].map(id=>C.SCENARIOS.find(s=>s.id===id));
  const colC=['ui','feedback','test'].map(id=>C.SCENARIOS.find(s=>s.id===id));
  const link=s=>`<a class="scn-link" href="#${s.route}" data-scenario="${s.id}"><strong>${esc(s.title)}</strong><p>${esc(s.desc)}</p><span class="go">${esc(s.cta)} <span aria-hidden="true">→</span></span></a>`;
  const col=(cls,code,title,sub,list)=>`<section class="board-col ${cls}"><div class="board-col-head"><span class="chip">${code}</span><div><h3>${title}</h3><small>${sub}</small></div></div><div class="board-col-list">${list.map(link).join('')}</div></section>`;
  const stop=(n,title,desc,href)=>`<li class="map-stop"><a href="#${href}"><span class="num" aria-hidden="true">${n}</span><span><strong>${title}</strong><small>${desc}</small></span></a></li>`;
  return `<div class="wrap home">
    <section class="b-hero" aria-labelledby="heroTitle">
      <div>
        <div class="b-eyebrow"><span class="pulse" aria-hidden="true"></span>先看地图，再迈一步</div>
        <h1 id="heroTitle">卡住的时候，<br><mark>先找对路。</mark></h1>
        <p class="b-hero-lead">ADE 把研发中的“不知道”拆成清楚的路标：先判断在哪一站，再给下一步。不需要安装 Skill，不需要登录，连接失败也保留基础能力。</p>
        <div class="b-hero-actions"><a class="b-btn b-btn-blue" href="#needs">从需求发现出发 <span class="arr" aria-hidden="true">→</span></a><a class="b-btn" href="#goal">已有目标，直接写 Goal</a></div>
      </div>
      <nav class="route-map" aria-label="四站研发路线概览">
        <div class="route-map-head"><strong>这趟路，会经过四站</strong><span>可点任意一站</span></div>
        <ol class="map-stops">${stop(1,'判断现状','只读核验，不盲目开发','diagnose')}${stop(2,'发现需求','选择式访谈，允许不知道','needs')}${stop(3,'形成 Goal','可审阅的确定性草案','goal')}${stop(4,'产品验证','设计审定 + 真实运行证据','ui')}</ol>
        <div class="route-map-foot"><span class="tagline">当前：基础模式可用</span><span class="tagline">AI / GitHub：未连接</span><span>不阻塞下一步</span></div>
      </nav>
    </section>
    <section class="home-board" aria-labelledby="boardTitle">
      <div class="board-head"><h2 id="boardTitle">你现在卡在哪一站？</h2><p>不用读完百科。点一张离你最近的卡片，直接进对应的下一步；之后随时可以改选。</p></div>
      <div class="board-columns">${col('col-a','01','方向 / 需求','先把问题说清',colA)}${col('col-b','02','取舍 / 方案','想清楚再动手',colB)}${col('col-c','03','验证 / 反馈','做出来要证明',colC)}</div>
    </section>
    <div class="home-utility"><span>想直接取用内容：</span><nav aria-label="内容快捷入口"><a href="#commands">95 条可复制指令</a><a href="#library">46 章知识百科</a><a href="#thinking">14 个困扰指南</a><a href="#environment">连接与能力边界</a></nav></div>
    <p class="home-note">阶段 A 候选 B · 设计预览，不发送数据、不调用 AI。当前 <strong>DESIGN_APPROVED</strong> 为待用户审定，未进入正式实施。</p>
  </div>`;
}

/* Needs: single page with live summary */
function liveAsideHTML(brief){
  const answered=C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length;
  const rows=C.NEED_QUESTIONS.map(q=>{const v=state.answers[q.id],pending=!v||v==='unknown';const txt=pending?(v==='unknown'?'请推荐（待确认）':'尚未回答'):C.LABELS[q.id][v];return `<li class="${pending?'pending':''}"><span class="k">${esc(q.title.replace(/？/,''))}</span><span class="v">${esc(txt)}</span></li>`;}).join('');
  return `<div class="topline"><strong>正在形成</strong><span class="live-dot">LIVE · 本地确定性</span></div>
    <h3>${brief.maturity==='confirmed'?'四项已选，待你审阅':answered?`已回答 ${answered}/4，继续补全`:'还什么都没选'}</h3>
    <p>你的每次选择都会即时反映在这里。未回答或选“不确定”的项目会保留为待确认，不会变成事实。</p>
    <ul class="live-list">${rows}</ul>
    ${brief.unknowns.length?`<div class="live-pending">${esc(brief.unknowns[0])}${brief.unknowns.length>1?` 等 ${brief.unknowns.length} 项`:''}</div>`:'<div class="live-pending ok">选择已齐；真实项目事实仍需独立核验，不等于是已完成需求访谈。</div>'}
    <div class="foot">建议下一步：<strong style="color:#fff">${esc(brief.nextAction)}</strong><br>给出草案后仍可修改；不会自动进入 Goal 或执行。</div>`;
}
function needsFormView(){
  const brief=C.computeNeedBrief(state.answers,state.rawGoal);
  const answered=C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length;
  return `<div class="wrap page">${chipsNav('home','needs')}${journey(1)}
    <div class="needs-head-row">${head('我的研发导航 / 选择式需求发现','四道题，在一页里看清。','不用在一问一答里来回翻。所有选项放在眼前，选一个最接近的；下面的“正在形成”会同步更新。')}<div class="needs-status" id="bNeedsCount"><span class="count">${answered}/4</span><span>已回答</span></div></div>
    <div class="needs-layout">
      <form id="needsForm" novalidate>
        <div class="raw-goal-card"><label for="bRawGoal">用一句话说你想改变什么 <span>可选 · 只留在本机</span></label><textarea id="bRawGoal" rows="2" placeholder="例如：让 ADE 的设计复审更容易下结论">${esc(state.rawGoal)}</textarea></div>
        ${C.NEED_QUESTIONS.map((q,qi)=>{const cur=state.answers[q.id];const hint=cur?q.options.find(o=>o.value===cur).desc:'还没选。跳过也没关系，之后会显示为待确认。';return `<fieldset class="q-card"><legend><span class="qnum">Q${qi+1}</span>${esc(q.title)}</legend><p class="q-help">${esc(q.help)}</p><div class="options">${q.options.map(o=>`<label class="opt"><input type="radio" name="b-${esc(q.id)}" value="${esc(o.value)}"${cur===o.value?' checked':''} data-q="${esc(q.id)}" data-qdesc="${esc(o.desc)}"><span class="face"><span class="tick" aria-hidden="true"></span>${esc(o.label)}</span></label>`).join('')}</div><p class="opt-hint" id="hint-${esc(q.id)}">${esc(hint)}</p></fieldset>`;}).join('')}
        <div class="needs-form-actions"><span class="grow small muted">不要求全部回答；至少选一题，或明确选择“不确定 / 请推荐”。</span><button class="b-btn b-btn-quiet" type="button" id="bNeedsClear">清空选择</button><button class="b-btn b-btn-blue" type="submit" id="bNeedsSubmit"${answered?'':' disabled'}>生成需求简报 <span class="arr" aria-hidden="true">→</span></button></div>
      </form>
      <aside class="live-card" id="bLiveAside" aria-label="实时需求简报预览">${liveAsideHTML(brief)}</aside>
    </div>
  </div>`;
}
function needsBriefView(){
  const brief=C.computeNeedBrief(state.answers,state.rawGoal);
  const maturityLabel=brief.maturity==='confirmed'?'4 项已确认 · 仍待你核对':brief.maturity==='partial'?`已确认 ${brief.confirmedCount}/4 · 部分确认`:'尚无已确认项 · 仅建议';
  return `<div class="wrap page">${chipsNav('home','needs')}${journey(2)}
    <div id="bBriefTitle" tabindex="-1" style="outline:none">
      <div class="brief-hero"><div class="brief-hero-top"><span class="tag tag-yellow">${esc(maturityLabel)}</span><span class="tag tag-sky">本地确定性 · 非 AI · 不外发</span></div><h2>需求简报已生成</h2><p>这是根据你的选择生成的设计草案，不是访谈结论，也不是已签发合同。你可以先改回答，或带入 Goal 工作台继续补充具体验收。</p></div>
    </div>
    <section class="panel">
      <div class="brief-grid">${C.NEED_QUESTIONS.map(q=>{const v=state.answers[q.id];const pending=!v||v==='unknown';const val=pending?(v==='unknown'?'明确选择：请推荐':'未回答（待确认）'):C.LABELS[q.id][v];return `<div class="brief-item${pending?' pending':''}"><div class="k">${esc(q.title)}</div><div class="v">${esc(val)}</div></div>`;}).join('')}</div>
      <p class="small muted" style="margin:0">原始目标：${state.rawGoal?esc(state.rawGoal):'（未填写，保持待确认）'}</p>
      <div class="brief-cols">
        <div class="brief-col"><h3><span class="dot"></span>已确认（来自你的选择）</h3>${brief.confirmedFields.length?`<ul>${brief.confirmedFields.map(id=>`<li>${esc(C.LABELS[id][state.answers[id]])}</li>`).join('')}</ul>`:'<p class="small muted" style="margin:0">暂无。未回答与“不确定”不会被写成事实。</p>'}</div>
        <div class="brief-col"><h3><span class="dot"></span>仍待确认（不当作事实）</h3>${brief.unknowns.length?`<ul>${brief.unknowns.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="small muted" style="margin:0">当前无待确认项；真实项目事实仍需核验。</p>'}</div>
        <div class="brief-col"><h3><span class="dot"></span>建议（非事实）</h3>${brief.assumptions.length?`<ul>${brief.assumptions.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="small muted" style="margin:0">核对简报，再形成可验收的 Goal 草案。</p>'}</div>
      </div>
      <div class="action-row"><button class="b-btn b-btn-quiet" type="button" id="bEditNeeds">← 修改回答</button><button class="b-btn b-btn-quiet" type="button" id="bCopyBrief">复制简报</button><span class="grow"></span><a class="b-btn b-btn-blue" href="#goal" id="bToGoal">带入 Goal 工作台 <span class="arr" aria-hidden="true">→</span></a></div>
    </section>
  </div>`;
}
function needsView(){return state.briefLocked?needsBriefView():needsFormView();}
function updateLiveNeeds(){
  const brief=C.computeNeedBrief(state.answers,state.rawGoal);
  const aside=$('#bLiveAside');if(aside)aside.innerHTML=liveAsideHTML(brief);
  const answered=C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length;
  const count=$('#bNeedsCount');if(count)count.innerHTML=`<span class="count">${answered}/4</span><span>已回答</span>`;
  const submit=$('#bNeedsSubmit');if(submit)submit.disabled=answered===0;
}
function bindNeeds(){
  if(!state.briefLocked){
    const form=$('#needsForm');
    $('#bRawGoal').addEventListener('input',e=>{state.rawGoal=e.target.value;save('rawGoal',state.rawGoal);updateLiveNeeds();});
    $$('input[type="radio"]',form).forEach(inp=>inp.addEventListener('change',()=>{
      if(!inp.checked)return;
      const qid=inp.dataset.q;state.answers[qid]=inp.value;save('answers',state.answers);
      const hint=$('#hint-'+qid);if(hint)hint.textContent=inp.dataset.qdesc;
      updateLiveNeeds();
    }));
    $('#bNeedsClear').addEventListener('click',()=>{state.answers={};save('answers',state.answers);state.briefLocked=false;save('briefLocked',false);render();const first=$('input[type="radio"]',main);if(first)first.focus({preventScroll:true});});
    form.addEventListener('submit',e=>{e.preventDefault();if(!C.NEED_QUESTIONS.some(q=>state.answers[q.id]))return;state.briefLocked=true;save('briefLocked',true);render();const title=$('#bBriefTitle');if(title){title.focus({preventScroll:true});title.scrollIntoView({block:'start',behavior:'auto'});}});
  }else{
    $('#bEditNeeds').addEventListener('click',()=>{state.briefLocked=false;save('briefLocked',false);render();});
    $('#bCopyBrief').addEventListener('click',async()=>{const ok=await C.copyText(C.briefMarkdown(C.computeNeedBrief(state.answers,state.rawGoal)));toast(ok?'已复制需求简报（本地确定性草图）':'复制未成功，请检查浏览器剪贴板权限');});
  }
}

/* Goal: live deterministic canvas */
function baseGoal(){return C.buildGoal({answers:state.answers,rawGoal:state.rawGoal});}
function goalInput(){
  const o=state.overrides,input={answers:state.answers,rawGoal:state.rawGoal};
  for(const k of ['objective','title','scopeIn','scopeOut','constraints','acceptance']){if(typeof o[k]==='string'&&o[k].trim())input[k]=o[k];}
  if(o.baseline&&Object.prototype.hasOwnProperty.call(C.LABELS.baseline,o.baseline))input.baseline=o.baseline;
  return input;
}
function goalBy(){return C.buildGoal(goalInput());}
function pvSummaryHTML(g){
  const list=arr=>arr&&arr.length?`<ul>${arr.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p style="color:#ffd84d">待确认</p>';
  return `<div class="pv-sec"><h3>目标</h3><p>${esc(g.objective)}</p></div>
    <div class="pv-sec"><h3>基线与使用者</h3><div class="pv-chips"><span class="pv-chip">${esc(C.LABELS.baseline[g.project.baseline])}</span>${g.users.length?g.users.map(u=>`<span class="pv-chip">${esc(u)}</span>`).join(''):'<span class="pv-chip warn">使用者待确认</span>'}</div></div>
    <div class="pv-sec"><h3>范围 · 包含</h3>${list(g.scope.in)}</div>
    <div class="pv-sec"><h3>非目标</h3>${list(g.scope.out)}</div>
    <div class="pv-sec"><h3>约束</h3>${list(g.constraints)}</div>
    <div class="pv-sec"><h3>验收标准 · ${g.acceptance.length} 项</h3><ul>${g.acceptance.map(a=>`<li><strong>${esc(a.id)}</strong> ${esc(a.criterion)}</li>`).join('')}</ul></div>
    <div class="pv-sec"><h3>任务 · ${g.tasks.length} 项</h3><ul>${g.tasks.map(t=>`<li><strong>${esc(t.id)}</strong> ${esc(t.title)}</li>`).join('')}</ul></div>
    <div class="pv-sec"><h3>待确认 · ${g.unknowns.length} 项</h3>${g.unknowns.length?`<div class="pv-chips">${g.unknowns.map(u=>`<span class="pv-chip warn">${esc(u)}</span>`).join('')}</div>`:'<p>当前无待确认项；真实事实仍需独立核验。</p>'}</div>`;
}
function goalPreviewHTML(g,v){
  const tab=state.previewTab;let body='';
  if(tab==='markdown')body=`<pre class="pv-pre">${esc(C.goalToMarkdown(g))}</pre>`;
  else if(tab==='json')body=`<pre class="pv-pre">${esc(C.goalToJSON(g))}</pre>`;
  else body=pvSummaryHTML(g);
  return `<div class="pv-card">
    <div class="pv-head"><div class="statusline"><span class="pill-live">LIVE DRAFT · 未签发</span><span class="valid${v.ok?'':' bad'}">${v.ok?'✓ 结构校验通过':'✕ '+esc(v.errors[0]||'校验未通过')}</span></div><h2>${esc(g.title)}</h2><p class="meta">${esc(g.draftId)} · ${esc(g.$schema)}</p></div>
    <div class="pv-tabs" role="tablist" aria-label="Goal 预览格式"><button class="pv-tab" role="tab" type="button" data-pv-tab="summary" aria-selected="${tab==='summary'}">草案概览</button><button class="pv-tab" role="tab" type="button" data-pv-tab="markdown" aria-selected="${tab==='markdown'}">Markdown</button><button class="pv-tab" role="tab" type="button" data-pv-tab="json" aria-selected="${tab==='json'}">JSON</button></div>
    <div class="pv-body" id="bPvBody">${body}</div>
    <div class="pv-foot"><div class="pv-actions"><button class="b-btn b-btn-yellow" type="button" data-b-export="md-copy">复制 Markdown</button><button class="b-btn b-btn-yellow" type="button" data-b-export="json-copy">复制 JSON</button><button class="b-btn" type="button" data-b-export="md-download">下载 .md</button><button class="b-btn" type="button" data-b-export="json-download">下载 .json</button></div><p class="pv-note">相同输入 → 相同 draftId 与内容；无时间戳、无随机数、无隐藏推断。草案不构成执行或签发授权。</p></div>
  </div>`;
}
function goalView(){
  const b=baseGoal(),o=state.overrides;
  const tin=(k,fb)=>(o[k]!==undefined?o[k]:fb);
  return `<div class="wrap page">${chipsNav('flow','goal')}${journey(2)}
    ${head('完整研发流程 / Goal 工作台','边改边看，<br>草案自己证明一致。','右侧不是聊天，而是同一个确定性内核的实时结果。你改任意字段，结构校验、任务与验收同步更新；导出永远是未签发草案。')}
    <div class="goal-layout">
      <div class="goal-form" id="bGoalForm">
        <section class="g-card"><div class="g-card-head"><span class="gnum">1</span><h2>目标与基线</h2><small>必需内容</small></div>
          <div class="g-field"><label for="bObjective">目标是什么 <span>可验证的结果，不是愿望</span></label><textarea id="bObjective" class="tall" data-b-field="objective" placeholder="例如：在不改变静态架构的前提下完成阶段 A 设计审定">${esc(tin('objective',b.objective))}</textarea></div>
          <div class="g-row"><div class="g-field"><label for="bTitle">草案短标题 <span>可自动</span></label><input id="bTitle" type="text" data-b-field="title" value="${esc(tin('title',b.title))}"></div><div class="g-field"><label for="bBaseline">项目基线 <span>可覆盖</span></label><select id="bBaseline" data-b-field="baseline">${Object.entries(C.LABELS.baseline).map(([v,label])=>`<option value="${v}"${(o.baseline||b.project.baseline)===v?' selected':''}>${esc(label)}</option>`).join('')}</select></div></div>
          <p class="g-field note" style="margin:0">来自需求发现：已确认 ${b.discovery.confirmedFields.length}/4；使用者 ${b.users.length?esc(b.users.join('、')):'待确认'}。改基线只影响本草案，不改写需求简报。</p>
        </section>
        <section class="g-card"><div class="g-card-head"><span class="gnum">2</span><h2>范围与约束</h2><small>每行一条</small></div>
          <div class="g-field"><label for="bScopeIn">包含什么 <span>${b.scope.in.length} 条默认</span></label><textarea id="bScopeIn" data-b-field="scopeIn">${esc(tin('scopeIn',b.scope.in.join('\n')))}</textarea></div>
          <div class="g-field"><label for="bScopeOut">明确不做什么 <span>非目标</span></label><textarea id="bScopeOut" data-b-field="scopeOut">${esc(tin('scopeOut',b.scope.out.join('\n')))}</textarea></div>
          <div class="g-field"><label for="bConstraints">不能牺牲的约束 <span>${b.constraints.length?b.constraints.length+' 条':'留空为待确认'}</span></label><textarea id="bConstraints" data-b-field="constraints" placeholder="尚未确认硬约束；留空会保持待确认">${esc(tin('constraints',b.constraints.join('\n')))}</textarea></div>
        </section>
        <section class="g-card"><div class="g-card-head"><span class="gnum">3</span><h2>怎么算完成</h2><small>每行一条验收</small></div>
          <div class="g-field"><label for="bAcceptance">验收标准 <span>附 proposed 与证据方式</span></label><textarea id="bAcceptance" class="tall" data-b-field="acceptance">${esc(tin('acceptance',b.acceptance.map(a=>a.criterion).join('\n')))}</textarea><div class="note">任务与验证方式由确定性内核按基线、首要结果与验收生成，避免手改任务与验收打架。未运行不会被写成通过。</div></div>
        </section>
        <div class="g-live-line"><strong id="bLiveLine">● 预览已同步</strong><span>· 本地确定性</span><span>· 不调用 AI</span><span>· 不自动签发</span><span style="margin-left:auto"></span><button class="b-btn b-btn-quiet" type="button" id="bResetGoal">重置为默认</button></div>
      </div>
      <aside class="goal-preview-wrap" id="bGoalPreview" aria-label="实时 Goal 草案预览"></aside>
    </div>
  </div>`;
}
function refreshPvB(){
  const g=goalBy(),v=C.validateGoal(g);const host=$('#bGoalPreview');if(!host||!$('#bGoalForm'))return;
  host.innerHTML=goalPreviewHTML(g,v);
  const live=$('#bLiveLine');if(live)live.textContent=`● 草案已同步 · ${g.tasks.length} 项任务 · ${g.acceptance.length} 项验收`;
  bindPvB();
}
function bindPvB(){
  const host=$('#bGoalPreview');if(!host)return;
  $$('[data-pv-tab]',host).forEach(btn=>btn.addEventListener('click',()=>{state.previewTab=btn.dataset.pvTab;refreshPvB();const again=$(`[data-pv-tab="${state.previewTab}"]`);if(again)again.focus();}));
  $$('[data-b-export]',host).forEach(btn=>btn.addEventListener('click',async()=>{
    const g=goalBy(),kind=btn.dataset.bExport,md=C.goalToMarkdown(g),json=C.goalToJSON(g),name=C.slug(g.title)+'-'+g.draftId;
    if(kind==='md-copy'){const ok=await C.copyText(md);toast(ok?'已复制 Markdown 草案；仍是未签发草案':'复制未成功，请手动选择预览文本');}
    if(kind==='json-copy'){const ok=await C.copyText(json);toast(ok?'已复制 JSON 草案；仍是未签发草案':'复制未成功，请手动选择预览文本');}
    if(kind==='md-download'){toast(C.downloadText(name+'.md',md,'text/markdown;charset=utf-8')?'已开始下载 Markdown；仍是未签发草案':'下载失败，请复制文本');}
    if(kind==='json-download'){toast(C.downloadText(name+'.json',json,'application/json;charset=utf-8')?'已开始下载 JSON；仍是未签发草案':'下载失败，请复制文本');}
  }));
}
function bindGoal(){
  refreshPvB();
  $$('[data-b-field]',main).forEach(el=>{
    el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{
      const k=el.dataset.bField;
      if(k==='baseline')state.overrides.baseline=el.value;
      else if(el.value.trim())state.overrides[k]=el.value;
      else delete state.overrides[k];
      save('overrides',state.overrides);refreshPvB();
    });
  });
  $('#bResetGoal').addEventListener('click',()=>{state.overrides={};save('overrides',state.overrides);state.previewTab='summary';render();const el=$('#bObjective');if(el)el.focus({preventScroll:true});toast('已重置为确定性默认草案');});
}

/* Other routes */
function diagnoseView(){
  const s=C.findSolution('plan-08');
  const steps=[['看事实','当前目录、分支与 HEAD、源码、测试、CI；没读到的写未知。'],['判阶段','全新项目 / 已有项目增量 / 旧系统迁移，路径不同。'],['给一步','一个最小可逆动作；只在影响方向、授权或验收时提问。']];
  return `<div class="wrap page">${chipsNav('home','diagnose')}${journey(0)}
    ${head('我的研发导航 / 项目诊断','先只读，再下判断。','不先写文件、不先重构。先把事实、推断与未知分开，再给一个下一步。')}
    <div class="l2"><section class="panel"><div class="flow-grid" style="grid-template-columns:1fr">${steps.map((t,i)=>`<div class="flow-step"><span class="fs-num">${i+1}</span><div><strong>${t[0]}</strong><small>${t[1]}</small></div></div>`).join('')}</div><div class="action-row"><a class="b-btn b-btn-blue" href="#needs">下一步：需求发现 <span class="arr" aria-hidden="true">→</span></a><a class="b-btn" href="#goal">我目标清楚，去 Goal</a></div></section>
      <aside class="panel panel-flat"><span class="tag tag-mono">${esc(s.id)}</span><h3 style="margin-top:10px">${esc(s.title)}</h3><p class="small muted">${esc(s.symptom)}</p><p><span class="tag tag-warn">${esc(s.testedStatus)}</span></p><button class="b-btn b-btn-small" type="button" data-copy-solution="plan-08">复制诊断指令</button> <a class="small" href="#command?id=plan-08" style="margin-left:8px">查看原文 →</a><p class="small muted" style="margin-top:12px">原型本身不执行诊断，也不读取真实仓库。</p></aside></div>
  </div>`;
}
function feedbackView(){
  const s=C.findSolution('agent-09');
  const lanes=['事实层：报告声称做了什么？有没有 HEAD、文件、CI 证据？','验证层：测试真的运行了吗？哪条用户路径？有无 mock / NOT_RUN / BLOCKED？','决定层：什么需要你拍板？哪些只是建议？让 Agent 用普通话复述，不替你签字。'];
  return `<div class="wrap page">${chipsNav('home','feedback')}${head('我的研发导航 / 读懂 Agent 反馈','把报告拆成三层，<br>就不容易被“做完了”吓住。','先核对，再理解。任何无法核对的结论都保留为未知。')}
    <div class="cards3">${lanes.map((t,i)=>`<article class="info-card"><span class="tag ${['tag-sky','tag-yellow','tag-coral'][i]}">${i+1} 层</span><h3 style="margin-top:10px">${esc(t.split('：')[0])}</h3><p>${esc(t.split('：')[1])}</p></article>`).join('')}</div>
    <section class="panel" style="margin-top:18px"><span class="tag tag-mono">${esc(s.id)}</span> <strong style="margin-left:8px">${esc(s.title)}</strong><p class="small muted">${esc(s.symptom)} <span class="tag tag-warn">${esc(s.testedStatus)}</span></p><button class="b-btn b-btn-small" type="button" data-copy-solution="agent-09">复制反馈解读指令</button> <a class="small" href="#command?id=agent-09" style="margin-left:8px">查看原文 →</a></section></div>`;
}
function flowView(){
  const steps=CAT.meta.workflow.map((w,i)=>`<a class="flow-step" href="#command?id=${esc(w.id)}"><span class="fs-num">${String(i).padStart(2,'0')}</span><div><strong>${esc(w.stage.replace(/^\d+\s*/,''))}</strong><small>${esc(w.output)} · ${esc(w.id)}</small></div></a>`).join('');
  return `<div class="wrap page">${chipsNav('flow','flow')}${head('完整研发流程','八站路牌，<br>按需要出发。','流程是导航，不是强制审批。每一站给出可复制指令与预期输出；不确定才回到前站。')}
    <section class="panel"><div class="flow-grid">${steps}</div></section>
    <div class="action-row"><a class="b-btn b-btn-blue" href="#needs">从需求发现出发 →</a><a class="b-btn" href="#goal">用已确认需求生成 Goal 草案</a><a class="b-btn b-btn-quiet" href="#ui">看设计与验收路线</a></div></div>`;
}
function uiView(){
  const ids=['ui-01','ui-02','ui-03','ui-04','ui-05','ui-06','ui-07'].map(C.findSolution).filter(Boolean);
  const stages=[['候选','2—3 个有实质差异的可点击方案；拒绝、组合、修改都允许。','tag-sky'],['审定','只有用户明确同意才 DESIGN_APPROVED；Agent 不自签。','tag-yellow'],['统一权威','正式页面与原型共享变量、组件、交互规范；改真源不改产物。','tag-mint'],['视觉基线','同浏览器、视口、字体、主题、数据比较已审定原型与真实 HTTP 产品。','tag-coral'],['功能与降级','完整旅程、键盘、导出、权限撤销、离线与恢复；未测标 NOT_RUN。','tag-sky']];
  return `<div class="wrap page">${chipsNav('flow','ui')}${journey(3)}${head('完整研发流程 / UI / UX 设计与验收','设计不是画完就算，<br>要让真实产品也对得上。','先用候选让人能决定，再把已审定设计变成唯一权威，最后用真实构建和完整旅程验收。')}
    <section class="panel"><div class="cards3" style="grid-template-columns:repeat(5,minmax(0,1fr))">${stages.map((s,i)=>`<article class="info-card" style="box-shadow:none"><span class="tag ${s[2]}">0${i+1} ${esc(s[0])}</span><p style="margin-top:9px;color:var(--ink);font-weight:600">${esc(s[1])}</p></article>`).join('')}</div></section>
    <section class="panel" style="margin-top:18px"><h2>现有方法索引（状态如实保留）</h2><div class="cards2">${ids.map(s=>`<a class="cmd-card" href="#command?id=${esc(s.id)}"><strong>${esc(s.title)}</strong><span class="desc">${esc(s.symptom)}</span><span class="code">${esc(s.id)}</span><span class="tag tag-warn">${esc(s.testedStatus)}</span></a>`).join('')}</div></section></div>`;
}
function groupView(channel,route,kicker,title,lead,group,tagClass){
  const sols=CAT.solutions.filter(s=>s.group===group);
  return `<div class="wrap page">${chipsNav(channel,route)}${head(kicker,title,lead)}<div class="cards2">${sols.slice(0,8).map(s=>`<article class="info-card"><div class="mini-id">${esc(s.id)} · ${esc(s.groupLabel)}</div><h3>${esc(s.title)}</h3><p>${esc(s.symptom)}</p><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><a class="small" href="#command?id=${esc(s.id)}" style="font-weight:700">打开完整指令 →</a><span class="tag ${tagClass}" style="font-size:10.5px">${esc(s.testedStatus)}</span></div></article>`).join('')}</div><p class="small muted" style="margin-top:16px">既有方法状态为“待实测”，原型不宣称已验证。<a href="#commands">查看全部 95 条 →</a></p></div>`;
}
function maintView(){return groupView('flow','maint','完整研发流程 / 整理与重构','先减，再加。','让项目、规则与文档回到可解释、可交接的状态。','maint','tag-mint');}
function testView(){return groupView('flow','test','完整研发流程 / 测试与发布','不只看接口 200。','用真实用户旅程、失败路径和证据可信度做验收。','qa','tag-coral');}
function commandsView(){
  const groups=Array.from(new Set(CAT.solutions.map(s=>s.groupLabel)));
  const active=state.commandGroup;const list=CAT.solutions.filter(s=>active==='all'||s.groupLabel===active);
  return `<div class="wrap page">${chipsNav('commands','commands')}${head('问题与指令库','95 条解法，<br>拿来就能复制。','通用可复制指令，不依赖安装 Skill。按主题筛选或点开任意一条查看原文、交付物和失败回退。')}
    <div class="cmd-toolbar" role="group" aria-label="按主题筛选指令"><button type="button" class="chip-btn" data-group="all" aria-pressed="${active==='all'}">全部 ${CAT.solutions.length}</button>${groups.map(g=>`<button type="button" class="chip-btn" data-group="${esc(g)}" aria-pressed="${active===g}">${esc(g)} <span style="font-family:var(--mono);font-size:11px">${CAT.solutions.filter(s=>s.groupLabel===g).length}</span></button>`).join('')}</div>
    <div class="cmd-grid">${list.map(s=>`<a class="cmd-card" href="#command?id=${esc(s.id)}"><strong>${esc(s.title)}</strong><span class="desc">${esc(s.symptom)}</span><span class="code">${esc(s.id)}${s.tier==='advanced'?' · 进阶':''}</span><span class="tag tag-warn">${esc(s.testedStatus)}</span></a>`).join('')}</div></div>`;
}
function commandView(){
  const id=state.params.get('id')||'plan-08',s=C.findSolution(id);
  if(!s)return `<div class="wrap page">${chipsNav('commands','command')}${head('问题与指令库 / 指令详情','没有找到这条指令','回到指令库重新选择。')}<a class="b-btn" href="#commands">← 返回指令库</a></div>`;
  const recent=(C.readStore(CONCEPT,'recent',[])||[]).filter(x=>x!==s.id);recent.unshift(s.id);save('recent',recent.slice(0,8));
  const favs=C.readStore(CONCEPT,'favorites',[])||[],isFav=favs.includes(s.id);
  const terms=(s.relatedTerms||[]).map(id=>CAT.glossary.find(g=>String(g.id)===String(id))).filter(Boolean);
  return `<div class="wrap page">${chipsNav('commands','command')}
    <div class="action-row" style="margin:0 0 12px"><a class="small" href="#commands" style="font-weight:700">← 返回指令库</a><span class="grow"></span><span class="tag tag-mono">${esc(s.id)}</span><span class="tag tag-sky">${esc(s.groupLabel)}</span>${s.tier==='advanced'?'<span class="tag tag-coral">进阶</span>':''}<span class="tag tag-warn">${esc(s.testedStatus)}</span></div>
    <h1 class="detail-title">${esc(s.title)}</h1><p class="detail-sym">${esc(s.symptom)}</p>
    <div class="l2"><section class="panel"><div class="action-row" style="margin:0 0 12px"><button class="b-btn b-btn-blue b-btn-small" type="button" data-copy-solution="${esc(s.id)}">复制完整指令</button><button class="b-btn b-btn-small" type="button" id="bFav">${isFav?'★ 已收藏':'☆ 收藏'}</button><span class="small muted">纯文本，可粘贴给当前 Agent</span></div><pre class="prompt-box" id="promptText">${esc(s.prompt)}</pre><div class="tag-row">${(s.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div><div class="meta-box"><div><strong>预期交付物</strong>${esc(s.deliverable)}</div><div><strong>失败与回退</strong>${esc(s.fallback)}</div></div></section>
    <aside class="panel panel-flat"><h3>使用边界</h3><p class="small muted">指令是通用方法，不是原生技能等价物；<strong>${esc(s.testedStatus)}</strong>，需真实宿主实测。复制只写系统剪贴板，不联网、不改文件。</p><hr class="b-divider"><h3>关联术语</h3><div class="tag-row">${terms.length?terms.map(g=>`<a class="tag" href="#library?tab=glossary&term=${g.id}" style="text-decoration:none">${esc(g.name)}</a>`).join(''):'<span class="small muted">暂无关联术语</span>'}</div></aside></div></div>`;
}
function favoritesView(){
  const favs=(C.readStore(CONCEPT,'favorites',[])||[]).map(C.findSolution).filter(Boolean);
  const recent=(C.readStore(CONCEPT,'recent',[])||[]).map(C.findSolution).filter(Boolean);
  const cards=items=>items.length?`<div class="cmd-grid">${items.map(s=>`<a class="cmd-card" href="#command?id=${esc(s.id)}"><strong>${esc(s.title)}</strong><span class="desc">${esc(s.symptom)}</span><span class="code">${esc(s.id)}</span></a>`).join('')}</div>`:'<div class="empty">还没有内容。打开任意一条指令后，它会出现在这里。</div>';
  return `<div class="wrap page">${chipsNav('commands','favorites')}${head('问题与指令库 / 本机记录','收藏与最近使用。','只存在当前浏览器，不联网、不上传。')}
    <h2 style="font:800 20px/1.3 var(--sans);margin:0 0 10px">最近使用</h2>${cards(recent)}
    <h2 style="font:800 20px/1.3 var(--sans);margin:20px 0 10px">我的收藏</h2>${cards(favs)}
    <div class="action-row"><a class="b-btn" href="#commands">去指令库看看 →</a></div></div>`;
}
function environmentView(){
  const modes=CAT.modeCapabilities.modes;
  const copy={basic:['基础 · 始终可用','规则、可复制指令、需求发现与 Goal 草案全部离线可用；不依赖 AI 或 GitHub。','当前：可用 · 未连接也可走完'],ai:['AI · 未连接','语义追问与建议需要独立出站同意；失败回退规则，不清空输入。','当前：不调用任何模型'],github:['GitHub · 未连接','只读已授权事实；权限撤销或失败显示未知并给可复制指令。','当前：事实未知，不显示假 HEAD/CI'],smart:['综合 · 待连接','规则 + 事实 + 建议；各能力独立降级，推断明确标记。','当前：按基础模式运行']};
  const tiles=modes.map(m=>`<article class="mode-tile"><h3>${esc(copy[m.id][0])}</h3><p>${esc(copy[m.id][1])}</p><span class="tag">${esc(copy[m.id][2])}</span></article>`).join('');
  const rows=CAT.modeCapabilities.capabilities.map(c=>`<tr><td>${esc(c.label)}</td>${modes.map(m=>`<td>${esc(c.cells[m.id].description)}</td>`).join('')}</tr>`).join('');
  return `<div class="wrap page">${chipsNav('environment','environment')}${head('环境与工具中心','连接可以失败，<br>基础能力不能跟着消失。','四种模式相互独立。这里是设计预览：所有连接均为未连接模拟状态，不请求权限、不联网。')}
    <section class="panel" style="margin-bottom:18px"><div class="action-row" style="margin:0"><button class="b-btn b-btn-blue" type="button" id="envOpenConnect">打开连接与能力边界</button><span class="small muted">模拟状态：AI 未连接 · GitHub 未连接 · 本地基础可用</span></div></section>
    <div class="mode-grid">${tiles}</div>
    <details class="details"><summary>展开四模式能力矩阵（取自 content/mode-capabilities.json）</summary><div class="table-wrap"><table><thead><tr><th>能力</th>${modes.map(m=>`<th>${esc(m.label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></details>
    <div class="cards2" style="margin-top:18px"><article class="info-card"><h3>数据库配置助手</h3><p>既有入口保留。本轮不重做该页，不假装已在本机检测或安装。</p><a href="#database">查看边界 →</a></article><article class="info-card"><h3>Skill 与宿主</h3><p>四宿主差异与 18 个工具框架索引来自真实内容，不自动安装或扩权。</p><a href="#tools">打开工具索引 →</a></article></div></div>`;
}
const connHTML=`<h3>当前模拟状态</h3><div class="mode-detail-grid"><div class="mode-detail"><strong><span class="dot" style="background:#7fe2c2"></span>基础 · 可用</strong><p>本地规则、需求选择、Goal 草案、内容库与复制指令。离线、连接失败时保留输入。</p></div><div class="mode-detail"><strong><span class="dot" style="background:var(--coral)"></span>AI · 未连接</strong><p>不调用模型。正式接入后 AI 建议不可删必填字段，不能替代人工验收。</p></div><div class="mode-detail"><strong><span class="dot" style="background:var(--coral)"></span>GitHub · 未连接</strong><p>不读取远端事实；不展示虚构的 HEAD、CI、文件与进度。</p></div><div class="mode-detail"><strong><span class="dot" style="background:var(--yellow)"></span>综合 · 独立降级</strong><p>授权撤销时清除对应来源快照与出站同意，保留偏好与 Goal 输入；恢复需重新授权。</p></div></div><h3>设计预览的证据边界</h3><p class="small muted" style="margin:0">本原型不请求真实授权、不连接 GitHub 或 OpenAI 兼容 API、不执行命令。四模式真实行为将在阶段 B 实施、阶段 D 验证；未执行项必须记 NOT_RUN，不能当作通过。</p><h3>来源</h3><p class="small muted" style="margin:0">mode-capabilities.json / connection-policy.json，内容版本 ${esc(CAT.meta.version)}（设计基线 V5.4 R3.1）。</p>`;
function databaseView(){return `<div class="wrap page">${chipsNav('environment','database')}${head('环境与工具中心 / 数据库配置','数据库配置助手。','既有入口保留；本阶段只重做首页、需求发现与 Goal 工作台，这里不假装已经执行数据库检测或安装。')}<section class="panel"><span class="tag tag-warn">本轮未重做 · 功能边界沿用 R3.1</span><h2 style="margin-top:13px">正式能力应遵守的边界</h2><p class="muted">先识别本机环境与现有配置，再给最小安装、连接与回退步骤；不打印密钥，不未经许可改系统，不把推荐命令说成已执行。</p><div class="action-row"><a class="b-btn" href="#environment">← 返回环境与工具中心</a><a class="b-btn b-btn-quiet" href="../../../ui-ux-v5.4-r3.1/ADE-V5.4-R3.1-交互原型.html#database">查看现有 R3.1 原型入口（只读对照）→</a></div></section></div>`;}
function toolsView(){
  const hosts=CAT.meta.hosts.map(h=>`<article class="host-card"><h3>${esc(h.name)} <span class="tag" style="font-size:11px;font-weight:600">${esc(h.testedStatus)}</span></h3><dl><dt>规则文件</dt><dd>${esc(h.rulesFile)}</dd><dt>技能路径</dt><dd>${esc(h.skillsPath)}</dd><dt>斜杠命令</dt><dd>${esc(h.slashCmds)}</dd></dl></article>`).join('');
  const tools=CAT.meta.toolkit.map(t=>`<span class="tag" title="${esc(t.purpose)}">${esc(t.name)}</span>`).join('');
  return `<div class="wrap page">${chipsNav('environment','tools')}${head('环境与工具中心 / 宿主与工具','四种宿主，<br>一套通用指令。','差异在规则文件、技能目录、斜杠命令与扩展；普通指令不绑定宿主名。')}
    <section class="panel"><h2>四宿主差异对照</h2><div class="cards2">${hosts}</div><p class="small muted" style="margin-top:12px">目录与特性为公开资料参考（核验 ${esc(CAT.meta.lastReviewed)}），实际以当前本机版本为准。</p><hr class="b-divider"><h2>18 个工具与框架索引</h2><div class="tag-row">${tools}</div><p class="small muted" style="margin-top:12px">不自动安装任何第三方技能或工具。</p></section></div>`;
}
function libraryView(){
  const tab=state.params.get('tab')||state.libraryTab||'chapters';const active=(tab==='glossary'||tab==='chapters')?tab:'chapters';state.libraryTab=active;
  const targetChapter=state.params.get('chapter')||'',targetTerm=state.params.get('term')||'';
  let content='';
  if(active==='glossary'){
    content=`<div class="term-grid">${CAT.glossary.map(g=>`<article class="term-card" id="term-${g.id}"${String(g.id)===String(targetTerm)?' style="background:var(--yellow)"':''}><div class="cat">${esc(g.cat)}</div><h3>${esc(g.name)}</h3><p>${esc(g.plain)}</p></article>`).join('')}</div>`;
  }else{
    const quads=Array.from(new Set(CAT.chapters.map(c=>c.quadrantLabel)));
    content=quads.map(q=>`<section style="margin-bottom:20px"><h2 style="font:800 21px/1.3 var(--sans);margin:0 0 10px">${esc(q)} <span class="small muted" style="font-weight:600">${CAT.chapters.filter(c=>c.quadrantLabel===q).length} 章</span></h2>${CAT.chapters.filter(c=>c.quadrantLabel===q).map(c=>{const steps=(c.steps||[]).map(st=>`<li>${esc(typeof st==='string'?st:(st.title||st.step||''))}</li>`).join('');return `<details class="chapter" id="chapter-${c.id}"${targetChapter===c.id?' open':''}><summary><span class="cid">${String(c.topicNum).padStart(2,'0')}</span><span>${esc(c.title)}</span></summary><div class="chapter-body"><p><span class="tag tag-sky">${esc(c.phaseLabel)}</span> <span class="tag tag-warn">${esc(c.testedStatus)}</span></p><p><strong>是什么：</strong>${esc(c.what)}</p><p><strong>为什么：</strong>${esc(c.why)}</p><p><strong>何时用：</strong>${esc(c.whenToUse)}</p><p><strong>何时不用：</strong>${esc(c.whenNotToUse)}</p>${steps?`<strong>操作步骤：</strong><ol>${steps}</ol>`:''}<p><strong>预期结果：</strong>${esc(c.expectedResult)}</p><p><strong>如何验证：</strong>${esc(c.verification)}</p></div></details>`;}).join('')}</section>`).join('');
  }
  return `<div class="wrap page">${chipsNav('library','library')}${head('知识百科','内容没有缩水，<br>只是按需展开。','46 章真源问答与 58 个术语完整保留。先看目录，需要时展开一章；顶栏随时可搜。')}
    <div class="cmd-toolbar" role="tablist" aria-label="知识百科视图"><button class="chip-btn" role="tab" type="button" data-lib-tab="chapters" aria-pressed="${active==='chapters'}">46 章百科</button><button class="chip-btn" role="tab" type="button" data-lib-tab="glossary" aria-pressed="${active==='glossary'}">58 个术语</button><span class="small muted" style="align-self:center">内容版本 ${esc(CAT.meta.version)} · 审阅 ${esc(CAT.meta.lastReviewed)}</span></div>${content}</div>`;
}
function thinkingView(){
  return `<div class="wrap page">${chipsNav('library','thinking')}${head('知识百科 / 思维工具箱','先问对问题，再找方法。','14 个真实研发困扰的入口，各自对应一条可复制通用指令。')}
    <div class="cards2">${CAT.meta.guidance.map(g=>`<article class="info-card"><h3>${esc(g.title)}</h3><p>${esc(g.desc)}</p><a class="small" style="font-weight:700" href="#command?id=${esc(g.id)}">打开指令 ${esc(g.id)} →</a></article>`).join('')}</div></div>`;
}
function atlasView(){
  const skills=CAT.meta.pstackSkills.map(s=>`<a class="cmd-card" href="#command?id=${esc(s[2])}"><strong>${esc(s[0])}</strong><span class="desc">${esc(s[1])}</span><span class="code">${esc(s[2])}</span></a>`).join('');
  const src=CAT.meta.researchSources.map(s=>`<div class="info-card" style="box-shadow:none"><h3 style="font-size:14px">${esc(s[0])}</h3><p style="margin:0">${esc(s[2])}${/^https?:/.test(s[1]||'')?` <a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer" class="small">原始来源 ↗</a>`:''}</p></div>`).join('');
  return `<div class="wrap page">${chipsNav('library','atlas')}${head('知识百科 / 工程实践图谱','36 个技能对照，<br>18 份研究来源。','保留全部索引，也明确证据边界：语义映射不是原文转载，更不代表逐技能已实机验证。')}
    <div class="cards3" style="margin-bottom:18px"><div class="info-card"><div class="mini-id">PSSTACK MAP</div><h3 style="font-size:28px">36</h3><p>个 pstack 技能映射到通用指令</p></div><div class="info-card"><div class="mini-id">RESEARCH</div><h3 style="font-size:28px">18</h3><p>份公开研究来源与核验备注</p></div><div class="info-card"><div class="mini-id">EVIDENCE POLICY</div><h3 style="font-size:28px">≠</h3><p>技能对照不等同于已实测或已授权转载</p></div></div>
    <div class="l2"><section><h2 style="font:800 21px/1.3 var(--sans);margin:0 0 10px">技能对照索引</h2><div class="cmd-grid" style="grid-template-columns:1fr">${skills}</div></section><aside><h2 style="font:800 21px/1.3 var(--sans);margin:0 0 10px">研究来源 <span class="small muted" style="font-weight:600">18 项</span></h2><div class="stack">${src}</div></aside></div></div>`;
}

/* Shared view dispatch & bindings */
function render(){
  const views={home:homeView,diagnose:diagnoseView,needs:needsView,feedback:feedbackView,flow:flowView,goal:goalView,ui:uiView,maint:maintView,test:testView,commands:commandsView,command:commandView,favorites:favoritesView,environment:environmentView,database:databaseView,tools:toolsView,library:libraryView,thinking:thinkingView,atlas:atlasView};
  document.body.dataset.route=state.route;
  updateChrome();
  main.innerHTML=(views[state.route]||homeView)();
  bindView();
  if(state.pendingFocus){const sel=state.pendingFocus;state.pendingFocus=null;const el=$(sel);if(el){if(el.tagName==='DETAILS')el.open=true;el.scrollIntoView({block:'start',behavior:'auto'});}}
}
function bindCopy(){
  $$('[data-copy-solution]').forEach(btn=>btn.addEventListener('click',async()=>{
    const id=btn.dataset.copySolution;
    if(id==='plan-08'&&state.route==='diagnose'){
      const s=C.findSolution(id);const ok=await C.copyText(s.prompt);toast(ok?'已复制诊断指令；粘贴给当前 Agent 前先核对项目基线':'复制未成功，请打开原文手动选择');
    }else if(id==='agent-09'&&state.route==='feedback'){
      const s=C.findSolution(id);const ok=await C.copyText(s.prompt);toast(ok?'已复制反馈解读指令；不会自动修改项目':'复制未成功，请打开原文手动选择');
    }else{
      const p=$('#promptText');
      if(p){const ok=await C.copyText(p.innerText);toast(ok?'已复制完整指令；通用方法仍需在真实宿主核对':'复制未成功，请手动选择指令文本');}
    }
  }));
}
function bindView(){
  bindCopy();
  if(state.route==='needs')bindNeeds();
  if(state.route==='goal')bindGoal();
  if(state.route==='commands')$$('[data-group]',main).forEach(b=>b.addEventListener('click',()=>{state.commandGroup=b.dataset.group;render();const again=$(`[data-group="${state.commandGroup}"]`);if(again)again.focus({preventScroll:true});}));
  if(state.route==='command'){
    $('#bFav').addEventListener('click',()=>{const favs=(C.readStore(CONCEPT,'favorites',[])||[]);const id=state.params.get('id')||'plan-08';const i=favs.indexOf(id);if(i>=0)favs.splice(i,1);else favs.push(id);save('favorites',favs);toast(i>=0?'已取消收藏':'已收藏到本机浏览器');render();});
  }
  if(state.route==='environment'){$('#envOpenConnect').addEventListener('click',openConnectOverlay);}
  if(state.route==='library'){
    $$('[data-lib-tab]',main).forEach(b=>b.addEventListener('click',()=>{location.hash=`#library?tab=${b.dataset.libTab}`;}));
    const target=new URLSearchParams(location.hash.split('?')[1]||'').get('chapter');
    if(target){const el=$('#chapter-'+target);if(el){el.open=true;el.scrollIntoView({block:'start',behavior:'auto'});}}
  }
}

/* Search & connection overlays */
function renderSearch(query){
  const host=$('#searchResults'),q=query.trim();
  if(!q){host.innerHTML=`<p class="search-hint">试试这些关键词：</p><div class="search-suggestions">${['真实浏览器','选择','视觉','Goal','权限','回归'].map(s=>`<button class="search-suggestion" type="button" data-search-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;$$('[data-search-q]',host).forEach(b=>b.addEventListener('click',()=>{const input=$('#globalSearchInput');input.value=b.dataset.searchQ;input.focus();renderSearch(input.value);}));return;}
  const res=C.searchCatalog(q,12);
  if(!res.length){host.innerHTML=`<p class="search-empty">本页内置快照没有找到与“${esc(q)}”直接匹配的条目。素材与内容尚未外发；可换一个更短的关键词，或回到正式 ADE 百科搜索。</p>`;return;}
  const types={solution:'指令',chapter:'百科',glossary:'术语'};
  host.innerHTML=`<p class="search-hint">找到 ${res.length} 条本机内容结果 · 点击打开对应条目</p><div class="result-list">${res.map(r=>{let href='';if(r.type==='solution')href=`#command?id=${encodeURIComponent(r.id)}`;else if(r.type==='chapter')href=`#library?tab=chapters&chapter=${encodeURIComponent(r.id)}`;else href=`#library?tab=glossary&term=${encodeURIComponent(r.id)}`;return `<a class="search-result" href="${href}" data-search-open><span class="type">${types[r.type]||'内容'}</span><span class="title">${esc(r.title)}</span><span class="meta">${esc(r.meta||'')}${r.snippet?' · '+esc(r.snippet):''}</span></a>`;}).join('')}</div>`;
  $$('[data-search-open]',host).forEach(a=>a.addEventListener('click',()=>closeSearchOverlay(false)));
}
function openSearchOverlay(){
  lastOverlayFocus=document.activeElement;const ov=$('#searchOverlay');ov.hidden=false;document.body.style.overflow='hidden';
  const input=$('#globalSearchInput');input.value='';renderSearch('');input.focus();
}
function closeSearchOverlay(restore=true){
  const ov=$('#searchOverlay');if(ov.hidden)return;ov.hidden=true;document.body.style.overflow='';
  if(restore&&lastOverlayFocus&&document.contains(lastOverlayFocus))lastOverlayFocus.focus({preventScroll:true});
}
function openConnectOverlay(){
  lastOverlayFocus=document.activeElement;const ov=$('#connectOverlay');$('#connectBody').innerHTML=connHTML;ov.hidden=false;document.body.style.overflow='hidden';$('#closeConnect').focus();
}
function closeConnectOverlay(){const ov=$('#connectOverlay');if(ov.hidden)return;ov.hidden=true;document.body.style.overflow='';if(lastOverlayFocus&&document.contains(lastOverlayFocus))lastOverlayFocus.focus({preventScroll:true});}
function trapFocus(e,overlay){
  const list=$$('button,input,select,textarea,a[href]',overlay).filter(el=>!el.disabled&&el.offsetParent!==null);if(!list.length)return;
  const first=list[0],last=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
}
$('#openSearch').addEventListener('click',openSearchOverlay);
$('#closeSearch').addEventListener('click',()=>closeSearchOverlay());
$('#searchOverlay').addEventListener('click',e=>{if(e.target===$('#searchOverlay'))closeSearchOverlay();});
$('#globalSearchInput').addEventListener('input',e=>renderSearch(e.target.value));
$('#openConnect').addEventListener('click',openConnectOverlay);
$('#closeConnect').addEventListener('click',closeConnectOverlay);
$('#closeConnectBottom').addEventListener('click',closeConnectOverlay);
$('#connectOverlay').addEventListener('click',e=>{if(e.target===$('#connectOverlay'))closeConnectOverlay();});
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if($('#connectOverlay').hidden)openSearchOverlay();return;}
  if(e.key==='Escape'){if(!$('#searchOverlay').hidden)closeSearchOverlay();else if(!$('#connectOverlay').hidden)closeConnectOverlay();return;}
  if(e.key==='Tab'){if(!$('#searchOverlay').hidden)trapFocus(e,$('#searchOverlay'));else if(!$('#connectOverlay').hidden)trapFocus(e,$('#connectOverlay'));}
});
function applyHash(focusMain){
  const p=parse();state.route=p.route;state.params=p.params;
  if(state.route==='goal'){/* keep overrides */}
  if(state.route==='needs'&&!['needs'].includes(state.lastRoute)){/* preserve locked state */}
  state.lastRoute=state.route;
  if(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&document.activeElement!==$('#globalSearchInput'))document.activeElement.blur();
  render();
  if(focusMain){window.scrollTo(0,0);main.focus({preventScroll:true});}
}
window.addEventListener('hashchange',()=>applyHash(true));
applyHash(false);
})();
