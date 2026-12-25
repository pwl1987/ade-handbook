(function(){
'use strict';
const C=window.ADECore,CAT=window.ADE_CATALOG,CONCEPT='signal';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const main=$('#main');
const state={
  route:'home',params:new URLSearchParams(''),lastRoute:null,
  answers:C.readStore(CONCEPT,'answers',{})||{},rawGoal:C.readStore(CONCEPT,'rawGoal','')||'',
  briefOpen:!!C.readStore(CONCEPT,'briefOpen',false),overrides:C.readStore(CONCEPT,'overrides',{})||{},
  goalStep:Math.min(2,Math.max(0,Number(C.readStore(CONCEPT,'goalStep',0))||0)),confirmedSteps:C.readStore(CONCEPT,'confirmedSteps',[])||[],
  previewTab:'summary',commandGroup:'all',libraryTab:'chapters'
};
let toastTimer=null,lastOverlayFocus=null;
window.ADE_SIGNAL={state,getBrief:()=>C.computeNeedBrief(state.answers,state.rawGoal),getGoal:goalBy};
function toast(msg){const el=$('#sigToast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300);}
const save=(k,v)=>C.writeStore(CONCEPT,k,v);
function parse(){const raw=location.hash.replace(/^#/,'');const[r,q]=raw.split('?');return{route:C.getRoute(r||'home'),params:new URLSearchParams(q||'')};}
const glyphs={home:'◉',flow:'⇄',commands:'⌘',environment:'▣',library:'▤'};
const shortNames={home:'信号台',flow:'流程',commands:'指令',environment:'环境',library:'百科'};
function updateChrome(){
  const cur=C.ROUTES[state.route].channel;
  $('#mainnav').innerHTML=C.CHANNELS.map(ch=>`<a href="#${ch.routes[0]}"${ch.id===cur?' aria-current="page"':''}>${esc(ch.label)}</a>`).join('');
  $('#mobileTabs').innerHTML=C.CHANNELS.map(ch=>`<a href="#${ch.routes[0]}"${ch.id===cur?' aria-current="page"':''}><span class="g" aria-hidden="true">${glyphs[ch.id]}</span><span>${shortNames[ch.id]}</span></a>`).join('');
  $('#siteFoot').innerHTML=`<strong style="color:var(--ink)">ADE 信号台</strong> · V5.4 R3.1 阶段 A 候选 C · 深色键盘优先方案。设计预览，不联网、不调用 AI、不修改项目。五频道 · 18 个既有入口 · 内容快照 v${esc(CAT.meta.version)}。<a href="#environment">连接与能力边界</a>`;
}
function chips(channel,route){const ch=C.getChannel(channel);return `<nav class="chips-nav" aria-label="${esc(ch.label)}子导航">${ch.routes.map(r=>`<a href="#${r}"${r===route?' aria-current="page"':''}>${esc(C.ROUTES[r].title)}</a>`).join('')}</nav>`;}
function head(kicker,title,lead){return `<header class="page-head"><div class="kicker">${esc(kicker)}</div><h1>${title}</h1>${lead?`<p class="lead">${lead}</p>`:''}</header>`;}

/* 01 signal console */
function homeView(){
  const scns=C.SCENARIOS;
  const rows=[['01','判断现状','先只读核对事实','diagnose','就绪'],['02','发现需求','四条信号收束方向','needs','核心'],['03','形成 Goal','边改边看，结构校验','goal','核心'],['04','产品验证','设计审定后才能实施','ui','待审定']];
  const next=scns.find(s=>s.id==='start');
  return `<div class="wrap console home-pad">
    <div class="console-top">
      <section class="console-lead">
        <div class="eyebrow"><i aria-hidden="true"></i>研发信号台 · 本地基础模式在线</div>
        <h1>不要猜下一站，<br><em>先看信号。</em></h1>
        <p>ADE 把研发里的噪声压成四个可读信号：事实、方向、边界、证据。每屏只亮一个下一步；底部命令台随时用键盘跳转。不需要登录或安装 Skill。</p>
        <div class="act-row"><a class="btn btn-lime" href="#diagnose">先做只读项目诊断 <span aria-hidden="true">→</span></a><a class="btn" href="#goal">已有目标，直接装机 Goal</a></div>
      </section>
      <aside class="status-board" aria-label="研发路线状态">
        <div class="sb-head"><strong>当前研发链路</strong><span>LOCAL / DETERMINISTIC</span></div>
        ${rows.map((r,i)=>`<a class="sb-row${i===0?' now':''}" href="#${r[3]}"><span class="no">${r[0]}</span><span><span class="sb-title">${r[1]}</span><span class="sb-sub">${r[2]}</span></span><span class="sb-state${i>1?' muted':''}">${r[4]} ${i===0?'→':''}</span></a>`).join('')}
      </aside>
    </div>
    <div class="console-grid">
      <section class="panel now-panel">
        <div class="np-copy"><div class="np-label">▶ 建议现在做这一件</div><h2>先拿到事实，再决定要不要开发。</h2><p>${esc(next.desc)}</p></div>
        <a class="btn btn-lime" href="#${next.route}">${esc(next.cta)} <span aria-hidden="true">→</span></a>
      </section>
      <section class="panel">
        <div class="sb-head" style="margin-bottom:6px"><strong>我的研发导航</strong><span>3 个常用入口</span></div>
        <div class="list-rows">${['diagnose','needs','ui'].map(id=>{const r=C.ROUTES[id];return `<a class="row-link" href="#${id}"><span class="rn">→</span><span><strong>${esc(r.title)}</strong><br><small>${r.channel==='home'?'我的研发导航':'完整研发流程'} · 点击进入</small></span></a>`;}).join('')}</div>
      </section>
    </div>
    <section aria-labelledby="sigScns" style="margin-top:24px">
      <div class="sb-head" style="margin-bottom:0"><strong id="sigScns" style="font-size:18px;letter-spacing:-.01em">或者，直接报出你的问题</strong><span>${scns.length} 个常见信号 · 一点直达</span></div>
      <div class="scenario-grid">${scns.map((s,i)=>`<a class="scn-card" href="#${s.route}" data-scenario="${s.id}"><span class="sc-top"><span class="code">SIG ${String(i+1).padStart(2,'0')} · ${esc(s.route).toUpperCase()}</span><span class="tag ${i<2?'tag-cyan':i<4?'tag-lime':'tag-amber'}">${esc(s.cta)}</span></span><strong>${esc(s.title)}</strong><small>${esc(s.desc)}</small></a>`).join('')}</div>
    </section>
    <div class="quick-strip"><span>更深的资料：</span><a href="#commands">95 条可复制指令</a><a href="#library">46 章百科</a><a href="#thinking">14 个困扰指南</a><a href="#environment">连接与失败边界</a><span style="margin-left:auto">阶段 A 候选 C · 待用户审定</span></div>
  </div>`;
}

/* 02 needs cockpit */
const PRESETS=[['new','刚有想法',{baseline:'greenfield',user:'self',outcome:'clarity',constraint:'speed'}],['existing','已有项目增量',{baseline:'brownfield',user:'team',outcome:'quality',constraint:'stability'}],['unsure','还不确定，先诊断',{baseline:'unknown',user:'unknown',outcome:'unknown',constraint:'unknown'}]];
function meterHTML(){return `<div class="meter"><div class="mv" id="sigMeterVal">${C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length}/4</div><div class="ml">信号已选 · <span id="sigMeterState">${state.briefOpen?'已收束':'实时更新'}</span></div><div class="mbar"><span id="sigMeterBar" style="width:${C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length*25}%"></span></div></div>`;}
function verdictBody(){
  const b=C.computeNeedBrief(state.answers,state.rawGoal),answered=C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length;
  const rows=C.NEED_QUESTIONS.map(q=>{const v=state.answers[q.id],pending=!v||v==='unknown';const txt=pending?(v==='unknown'?'请推荐（待确认）':'未回答'):'';return `<li class="${pending?'pending':''}"><span class="k">${esc(q.title.replace(/？/,''))}</span><span class="v">${esc(txt)}</span></li>`;}).join('');
  const status=b.maturity==='confirmed'?'4 项已选':b.maturity==='partial'?`${b.confirmedCount}/4 已确认`:answered?'全部待确认':'尚无信号';
  const headline=b.maturity==='confirmed'?'可以先出草案，<br>但仍需你核对。':b.maturity==='partial'?'草案轮廓出现，<br>还有空白。':answered?'先不下结论，<br>把待确认留白。':'还什么都<br>没选。';
  return `<div class="vh"><strong>研判卡 · 实时</strong><span class="tag ${b.maturity==='confirmed'?'tag-lime':'tag-amber'}" style="font-size:10px">${status}</span></div><h2>${headline}</h2><p>只把你点过的选项算作已确认。“不确定”和未回答不会暗地里变成事实。</p><ul class="sig-list">${rows}</ul><div class="verdict-note${b.unknowns.length?'':' ok'}">${b.unknowns.length?`待确认 ${b.unknowns.length} 项：${esc(b.unknowns[0])}${b.unknowns.length>1?' 等':''}`:'四项已有明确选择；真实项目事实仍要被独立核验。'}</div><div class="verdict-next">建议下一步：<b>${esc(b.nextAction)}</b></div><p class="vfoot">给出草案后仍可修改；不会自动进入 Goal、执行或外发。</p>`;
}
function needsView(){
  if(state.briefOpen)return needsBriefView();
  const b=C.computeNeedBrief(state.answers,state.rawGoal),answered=C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length;
  return `<div class="wrap page">${chips('home','needs')}
    <div class="need-top">${head('我的研发导航 / 选择式需求发现','把想法压成四条信号。','不用写长段需求。先选最接近的，或让系统“推荐但待确认”；右侧研判卡实时变化，所有题都在这一屏。')}${meterHTML()}</div>
    <div class="preset-row" role="group" aria-label="快捷填入并允许继续修改"><span class="pl">没想好？一键预填</span>${PRESETS.map(p=>`<button class="preset-btn" type="button" data-preset="${p[0]}">${esc(p[1])}</button>`).join('')}<span class="small muted" style="margin-left:auto">预填只改你的选择，随时可改</span></div>
    <div class="need-layout">
      <form id="sigNeedsForm" novalidate>
        <div class="raw-card"><label for="sigRawGoal">一句话补充（可选，只留本机）<span>不会被当成已确认事实</span></label><textarea id="sigRawGoal" rows="2" placeholder="例如：让外部用户第一次打开就知道该点哪里">${esc(state.rawGoal)}</textarea></div>
        ${C.NEED_QUESTIONS.map((q,qi)=>{const cur=state.answers[q.id],opt=q.options.find(o=>o.value===cur);return `<fieldset class="signal-q"><legend><span class="qidx">S0${qi+1}</span>${esc(q.title)}</legend><p class="qhelp">${esc(q.help)}</p><div class="seg-options">${q.options.map(o=>`<label class="seg-opt"><input class="seg-input" type="radio" name="sig-${esc(q.id)}" value="${esc(o.value)}"${cur===o.value?' checked':''} data-sq="${esc(q.id)}" data-sdesc="${esc(o.desc)}"><span>${esc(o.label)}</span></label>`).join('')}</div><p class="qdesc" id="sigdesc-${esc(q.id)}">${opt?'已选：'+esc(opt.desc):'还没选。未回答会显示为待确认。'}</p></fieldset>`;}).join('')}
        <div class="need-actions"><button class="btn btn-ghost btn-sm" type="button" id="sigClear">清空选择</button><span class="small muted">已选选项会保存为当前本机草稿</span><span class="grow"></span><button class="btn btn-lime" type="submit" id="sigSubmit"${answered===0?' disabled':''}>生成需求简报 <span aria-hidden="true">→</span></button></div>
      </form>
      <aside class="verdict-card" id="sigVerdict" aria-label="实时研判卡">${verdictBody()}</aside>
    </div>
  </div>`;
}
function needsBriefView(){
  const b=C.computeNeedBrief(state.answers,state.rawGoal);
  const maturity=b.maturity==='confirmed'?'4 项明确选择 · 仍待你核对':b.maturity==='partial'?`已确认 ${b.confirmedCount}/4 · 存在待确认`:'仅有“请推荐”或未回答 · 尚无可确认项';
  return `<div class="wrap page">${chips('home','needs')}<div class="need-top">${head('我的研发导航 / 研判简报','需求信号<br>已收束。',`<span class="tag ${b.maturity==='confirmed'?'tag-lime':'tag-amber'}">${esc(maturity)}</span> <span class="tag tag-cyan">本地确定性 · 非 AI · 未外发</span>`)}${meterHTML()}</div>
    <div id="sigBriefTitle" tabindex="-1" style="outline:none">
      <section class="panel" style="margin-bottom:16px"><h2 style="margin:0 0 4px;font-size:clamp(22px,2.4vw,30px)">这是根据你的选择生成的${b.confirmedCount?'设计草案':'问题清单'}，不是访谈结论。</h2><p class="lead" style="font-size:15px">“已确认”只表示你点了那个选项；具体项目事实仍需独立核验。带入 Goal 后仍可补充或修改。</p></section>
    </div>
    <div class="debrief-grid">${C.NEED_QUESTIONS.map(q=>{const v=state.answers[q.id],pending=!v||v==='unknown';const val=pending?(v==='unknown'?'请推荐（待确认）':'未回答（待确认）'):C.LABELS[q.id][v];return `<div class="debrief-cell${pending?' pending':''}"><div class="k">${esc(q.title)}</div><div class="v">${esc(val)}</div></div>`;}).join('')}</div>
    <section class="panel three-col">
      <div><h3><i style="background:var(--lime)" aria-hidden="true"></i>已确认（你的选择）</h3>${b.confirmedFields.length?`<ul>${b.confirmedFields.map(id=>`<li>${esc(C.LABELS[id][state.answers[id]])}</li>`).join('')}</ul>`:'<p class="muted small" style="margin:0">暂无已确认项。所有未确定内容保持待确认。</p>'}</div>
      <div><h3><i style="background:var(--amber)" aria-hidden="true"></i>仍待确认（不是事实）</h3>${b.unknowns.length?`<ul>${b.unknowns.map(u=>`<li>${esc(u)}</li>`).join('')}</ul>`:'<p class="muted small" style="margin:0">没有待确认项；真实项目事实仍需独立核验。</p>'}</div>
      <div><h3><i style="background:var(--cyan)" aria-hidden="true"></i>建议（非事实）</h3><ul>${(b.assumptions.length?b.assumptions:['核对简报，再形成带具体验收的 Goal 草案。']).map(u=>`<li>${esc(u)}</li>`).join('')}</ul><p class="muted small" style="margin:6px 0 0">原始目标：${state.rawGoal?esc(state.rawGoal):'未填写（待确认）'}</p></div>
    </section>
    <div class="act-row"><button class="btn" type="button" id="sigBackEdit">← 修改选择</button><button class="btn btn-ghost" type="button" id="sigCopyBrief">复制简报</button><span class="grow"></span><a class="btn btn-lime" href="#goal" id="sigToGoal">带入 Goal 工作台 <span aria-hidden="true">→</span></a></div>
  </div>`;
}
function refreshCockpit(){
  const b=C.computeNeedBrief(state.answers,state.rawGoal);
  const v=$('#sigVerdict');if(v)v.innerHTML=verdictBody();
  const answered=C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length;
  const val=$('#sigMeterVal');if(val)val.textContent=`${answered}/4`;
  const bar=$('#sigMeterBar');if(bar)bar.style.width=`${answered*25}%`;
  const sub=$('#sigSubmit');if(sub)sub.disabled=answered===0;
}
function bindNeeds(){
  if(state.briefOpen){
    $('#sigBackEdit').addEventListener('click',()=>{state.briefOpen=false;save('briefOpen',false);render();});
    $('#sigCopyBrief').addEventListener('click',async()=>{const ok=await C.copyText(C.briefMarkdown(C.computeNeedBrief(state.answers,state.rawGoal)));toast(ok?'已复制简报（本地确定性草案，非事实认定）':'复制未成功，请检查浏览器剪贴板权限');});
    return;
  }
  $$('[data-preset]').forEach(btn=>btn.addEventListener('click',()=>{const p=PRESETS.find(x=>x[0]===btn.dataset.preset);if(!p)return;state.answers=Object.assign({},p[2]);save('answers',state.answers);render();$$('input[type="radio"]:checked').forEach(el=>{const d=$('#sigdesc-'+el.dataset.sq);if(d){const o=C.NEED_QUESTIONS.find(q=>q.id===el.dataset.sq).options.find(x=>x.value===el.value);if(o)d.textContent='已选：'+o.desc;}});const first=$('#sigNeedsForm input:checked');if(first)first.focus({preventScroll:true});toast('已预填「'+p[1]+'」；仍可逐项修改');}));
  $('#sigRawGoal').addEventListener('input',e=>{state.rawGoal=e.target.value;save('rawGoal',state.rawGoal);refreshCockpit();});
  $$('input[data-sq]',main).forEach(inp=>inp.addEventListener('change',()=>{if(!inp.checked)return;const qid=inp.dataset.sq;state.answers[qid]=inp.value;save('answers',state.answers);const d=$('#sigdesc-'+qid);if(d)d.textContent='已选：'+inp.dataset.sdesc;refreshCockpit();}));
  $('#sigClear').addEventListener('click',()=>{state.answers={};save('answers',state.answers);render();const el=$('#sigNeedsForm input');if(el)el.focus({preventScroll:true});toast('已清空四题选择');});
  $('#sigNeedsForm').addEventListener('submit',e=>{e.preventDefault();if(C.NEED_QUESTIONS.filter(q=>state.answers[q.id]).length===0)return;state.briefOpen=true;save('briefOpen',true);render();const t=$('#sigBriefTitle');if(t){t.focus({preventScroll:true});t.scrollIntoView({block:'start'});}});
}

/* 03 goal workbench */
function goalInput(){const o=state.overrides,input={answers:state.answers,rawGoal:state.rawGoal};for(const k of ['objective','title','scopeIn','scopeOut','constraints','acceptance']){if(typeof o[k]==='string'&&o[k].trim())input[k]=o[k];}if(o.baseline&&Object.prototype.hasOwnProperty.call(C.LABELS.baseline,o.baseline))input.baseline=o.baseline;return input;}
function goalBy(){return C.buildGoal(goalInput());}
const STEPS=[['goal','定目标与基线','先写你要的可验证结果，并说明从哪里出发。'],['bounds','划边界与约束','说清这次做什么、不做什么、不能牺牲什么。'],['accept','写验收与核对','每条一行；右侧即时生成任务、校验和建议验证方式。']];
function stepContent(g,step){
  const o=state.overrides,tin=(k,fb)=>(o[k]!==undefined?o[k]:fb);
  const confirmed=state.confirmedSteps.includes(step);
  const check=`<label class="goal-locked" style="margin-top:16px"><input type="checkbox" id="sigConfirmStep" data-step="${step}"${confirmed?' checked':''}> 我已核对这部分的草案内容（仅本机标记，不等于签发）</label>`;
  if(step===0)return `<div class="ge-head"><h2>01 / 目标与基线</h2><span class="tag tag-cyan">必需</span></div><p class="ge-help">目标是可被验收的结果，不是愿望。基线决定诊断与验证从哪里开始；改变它只影响草案。</p>
    <div class="ge-field"><label for="sigObjective">目标是什么 <span>右侧实时更新</span></label><textarea id="sigObjective" class="goal-textarea tall" data-field="objective" placeholder="例如：让新用户在 2 分钟内走通首次需求发现">${esc(tin('objective',g.objective))}</textarea><p class="ge-note">留空即回到由需求选择自动生成的草案目标；不会把建议写成已确认。</p></div>
    <div class="ge-field"><label for="sigTitle">草案短标题 <span>自动命名，可覆盖</span></label><input id="sigTitle" class="goal-input" type="text" data-field="title" value="${esc(tin('title',g.title))}"></div>
    <div class="ge-field"><label for="sigBaseline">项目基线 <span>实际事实需另行核验</span></label><select id="sigBaseline" class="goal-select" data-field="baseline">${Object.entries(C.LABELS.baseline).map(([v,l])=>`<option value="${v}"${(o.baseline||g.project.baseline)===v?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
    <p class="small muted" style="margin:0">来自需求发现：已确认 ${g.discovery.confirmedFields.length}/4；使用者 ${g.users.length?esc(g.users.join('、')):'待确认'}。</p>${check}`;
  if(step===1)return `<div class="ge-head"><h2>02 / 边界与约束</h2><span class="tag tag-violet">每行一条</span></div><p class="ge-help">边界让 Agent 知道何时该停。每行是一条独立内容；删除自动内容会回到内核默认，而不是悄悄丢失。</p>
    <div class="ge-field"><label for="sigScopeIn">包含什么 <span>${g.scope.in.length} 条</span></label><textarea id="sigScopeIn" class="goal-textarea" data-field="scopeIn">${esc(tin('scopeIn',g.scope.in.join('\n')))}</textarea></div>
    <div class="ge-field"><label for="sigScopeOut">明确不做什么 <span>非目标 · ${g.scope.out.length} 条</span></label><textarea id="sigScopeOut" class="goal-textarea" data-field="scopeOut">${esc(tin('scopeOut',g.scope.out.join('\n')))}</textarea></div>
    <div class="ge-field"><label for="sigConstraints">不能牺牲的约束 <span>${g.constraints.length?g.constraints.length+' 条':'留空=待确认'}</span></label><textarea id="sigConstraints" class="goal-textarea" data-field="constraints" placeholder="尚未确认硬约束；留空会在草案中显示待确认">${esc(tin('constraints',g.constraints.join('\n')))}</textarea></div>${check}`;
  return `<div class="ge-head"><h2>03 / 验收与核对</h2><span class="tag tag-lime">每行一条</span></div><p class="ge-help">只写能被验证的完成信号。任务、证据和验证方式由确定性内核同步生成；未运行不会被写成通过。</p>
    <div class="ge-field"><label for="sigAcceptance">验收标准 <span>${g.acceptance.length} 条</span></label><textarea id="sigAcceptance" class="goal-textarea tall" data-field="acceptance">${esc(tin('acceptance',g.acceptance.map(a=>a.criterion).join('\n')))}</textarea><p class="ge-note">当前自动核对：${esc(C.validateGoal(g).ok?'结构校验通过':'结构校验未通过：'+(C.validateGoal(g).errors[0]||'请检查'))}。导出仍是 draft，不授予执行或签发权限。</p></div>
    <div class="panel" style="padding:14px;background:var(--field)"><div class="kicker" style="margin-bottom:10px">生成的任务清单 · ${g.tasks.length} 项</div><div class="check-list">${g.tasks.map((t,i)=>`<div class="check-item done"><span class="ci-box" aria-hidden="true"></span><span><strong>${esc(t.id)} · ${esc(t.title)}</strong><small>${esc(t.detail||('doneWhen: '+(t.doneWhen||'见草案')))}</small></span></div>`).join('')}</div><div style="margin-top:12px"><strong class="small">验收与证据方式</strong><div class="check-list" style="margin-top:7px">${g.acceptance.map(a=>`<div class="check-item"><span class="ci-box" aria-hidden="true"></span><span><strong>${esc(a.id)} · ${esc(a.criterion)}</strong><small>${esc(a.method||a.evidence||a.verification||'按草案约定的证据方式验证；待执行')}</small></span></div>`).join('')}</div></div></div>${check}`;
}
function manifestBody(g,v,tab){
  if(tab==='markdown')return `<pre class="mf-pre">${esc(C.goalToMarkdown(g))}</pre>`;
  if(tab==='json')return `<pre class="mf-pre">${esc(C.goalToJSON(g))}</pre>`;
  const chips=g.users.map(u=>`<span class="tag tag-cyan">${esc(u)}</span>`).join('');
  const pending=!g.constraints.length;
  return `<h2 class="mf-obj">${esc(g.title)}</h2><p class="mf-draft">${esc(g.draftId)}<br>${esc(g.$schema)} · status ${esc(g.status||'draft')}</p>
    <div class="mf-pills"><span class="tag tag-lime">结构校验${v.ok?'通过':'未通过'}</span><span class="tag tag-cyan">${esc(C.LABELS.baseline[g.project.baseline])}</span>${chips||'<span class="tag tag-amber">使用者待确认</span>'}<span class="tag tag-violet">人工核对 ${state.confirmedSteps.length}/3 部分</span></div>
    <div class="mf-sec"><h3>目标</h3><p>${esc(g.objective)}</p></div>
    <div class="mf-sec"><h3>范围 · 包含</h3>${g.scope.in.length?`<ul>${g.scope.in.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="pending">待确认</p>'}</div>
    <div class="mf-sec"><h3>非目标</h3>${g.scope.out.length?`<ul>${g.scope.out.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="pending">待确认</p>'}</div>
    <div class="mf-sec"><h3>约束</h3>${pending?'<p class="pending">待确认（尚未选择或填写硬约束）</p>':`<ul>${g.constraints.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`}</div>
    <div class="mf-sec"><h3>验收标准 · ${g.acceptance.length}</h3><ul>${g.acceptance.map(a=>`<li><strong>${esc(a.id)}</strong> ${esc(a.criterion)}</li>`).join('')}</ul></div>
    <div class="mf-sec"><h3>待确认 · ${g.unknowns.length}</h3>${g.unknowns.length?`<ul>${g.unknowns.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p>当前无待确认项；真实事实仍需核验。</p>'}</div>`;
}
function manifestHTML(g,v){
  const tab=state.previewTab;
  return `<div class="manifest-head"><span class="mh-title">MANIFEST · Goal 草案</span><span class="tag ${v.ok?'tag-lime':'tag-coral'}" id="sigValid">${v.ok?'✓ 结构有效':'✕ 结构未通过'}</span></div>
    <div class="manifest-body" id="sigManifestBody">${manifestBody(g,v,tab)}</div>
    <div class="manifest-tabs" role="tablist" aria-label="草案格式"><button class="mf-tab" role="tab" type="button" data-mf-tab="summary" aria-selected="${tab==='summary'}">概览</button><button class="mf-tab" role="tab" type="button" data-mf-tab="markdown" aria-selected="${tab==='markdown'}">Markdown</button><button class="mf-tab" role="tab" type="button" data-mf-tab="json" aria-selected="${tab==='json'}">JSON</button></div>
    <div class="manifest-actions"><button class="btn btn-lime btn-sm" type="button" data-mf-export="md-copy">复制 MD</button><button class="btn btn-lime btn-sm" type="button" data-mf-export="json-copy">复制 JSON</button><button class="btn btn-sm" type="button" data-mf-export="md-download">下载 .md</button><button class="btn btn-sm" type="button" data-mf-export="json-download">下载 .json</button></div>`;
}
function refreshManifest(){
  const host=$('#sigManifest');if(!host)return;const g=goalBy(),v=C.validateGoal(g);host.innerHTML=manifestHTML(g,v);bindManifest();
  const cnt=$('#sigConfirmCount');if(cnt)cnt.textContent=state.confirmedSteps.length;
  const info=$('#sigEditorInfo');if(info)info.innerHTML=`${g.tasks.length} 项任务 · ${g.acceptance.length} 项验收 · 更新于本地草稿`;
}
function bindManifest(){
  const host=$('#sigManifest');if(!host)return;
  $$('[data-mf-tab]',host).forEach(btn=>btn.addEventListener('click',()=>{state.previewTab=btn.dataset.mfTab;refreshManifest();const again=$(`[data-mf-tab="${state.previewTab}"]`);if(again)again.focus();}));
  $$('[data-mf-export]',host).forEach(btn=>btn.addEventListener('click',async()=>{
    const g=goalBy(),kind=btn.dataset.mfExport,md=C.goalToMarkdown(g),json=C.goalToJSON(g),name=C.slug(g.title)+'-'+g.draftId;
    if(kind==='md-copy'){const ok=await C.copyText(md);toast(ok?'已复制 Markdown 草案；仍是未签发草案':'复制未成功，请手动选择文本');}
    if(kind==='json-copy'){const ok=await C.copyText(json);toast(ok?'已复制 JSON 草案；仍是未签发草案':'复制未成功，请手动选择文本');}
    if(kind==='md-download'){toast(C.downloadText(name+'.md',md,'text/markdown;charset=utf-8')?'已开始下载 Markdown；仍是未签发草案':'下载失败，请复制文本');}
    if(kind==='json-download'){toast(C.downloadText(name+'.json',json,'application/json;charset=utf-8')?'已开始下载 JSON；仍是未签发草案':'下载失败，请复制文本');}
  }));
}
function goalView(){
  const g=goalBy(),v=C.validateGoal(g);state.goalStep=Math.min(2,Math.max(0,state.goalStep));const step=state.goalStep;
  return `<div class="wrap page">${chips('flow','goal')}
    ${head('完整研发流程 / Goal 工作台 · Signal Mode','三步装订，<br>右边就是成品草案。','不把二十个字段一次堆给你。按目标 → 边界 → 验收三步推进；每改一个字，右侧草案、校验与任务同步更新，导出始终是未签发草案。')}
    <div class="goal-layout">
      <aside class="step-rail" aria-label="Goal 装配步骤">
        <div class="rail-label">装配顺序</div>
        ${STEPS.map((s,i)=>`<button class="rail-step" type="button" data-step="${i}"${i===step?' aria-current="step"':''}><span class="rn">${i+1}</span><span><strong>${esc(s[0]==='goal'?'目标':s[0]==='bounds'?'边界':'验收')}</strong><small>${esc(s[1])}</small></span></button>`).join('')}
        <div class="rail-progress"><b><span id="sigConfirmCount">${state.confirmedSteps.length}</span>/3</b>部分已由你人工核对。仍不构成签发或执行许可。<button class="btn btn-ghost btn-sm" type="button" id="sigResetGoal" style="margin-top:9px;width:100%">重置为默认草案</button></div>
      </aside>
      <section class="goal-editor" id="sigGoalEditor" aria-label="当前步骤编辑区">${stepContent(g,step)}<div class="ge-nav"><button class="btn btn-sm" type="button" id="sigPrev"${step===0?' disabled':''}>← 上一步</button><button class="btn btn-lime btn-sm" type="button" id="sigNext"${step===2?' disabled':''}>下一步 →</button><span class="ge-keys">⌥← / ⌥→ 切换步骤</span></div></section>
      <aside class="manifest" id="sigManifest" aria-label="实时 Goal 草案">${manifestHTML(g,v)}</aside>
    </div>
    <p class="small muted" id="sigEditorInfo" style="margin-top:12px">${g.tasks.length} 项任务 · ${g.acceptance.length} 项验收 · 更新于本地草稿</p>
  </div>`;
}
function bindGoal(){
  refreshManifest();
  $$('[data-field]',main).forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{
    const k=el.dataset.field;
    if(k==='baseline'){state.overrides.baseline=el.value;}
    else if(el.value.trim()){state.overrides[k]=el.value;}
    else{delete state.overrides[k];}
    save('overrides',state.overrides);refreshManifest();
  }));
  $$('.rail-step',main).forEach(btn=>btn.addEventListener('click',()=>{state.goalStep=Number(btn.dataset.step);save('goalStep',state.goalStep);render();const cur=$('.rail-step[aria-current="step"]');if(cur)cur.focus({preventScroll:true});}));
  const go=d=>{if(d<0||d>2)return;state.goalStep=d;save('goalStep',d);render();const cur=$('.rail-step[aria-current="step"]');if(cur)cur.focus({preventScroll:true});};
  $('#sigPrev').addEventListener('click',()=>go(state.goalStep-1));$('#sigNext').addEventListener('click',()=>go(state.goalStep+1));
  $('#sigConfirmStep').addEventListener('change',e=>{const step=Number(e.target.dataset.step);const set=new Set(state.confirmedSteps);if(e.target.checked)set.add(step);else set.delete(step);state.confirmedSteps=Array.from(set).sort();save('confirmedSteps',state.confirmedSteps);refreshManifest();toast(e.target.checked?'已标记：本部分人工核对过；不是签发':'已取消本部分的人工核对标记');});
  $('#sigResetGoal').addEventListener('click',()=>{state.overrides={};state.goalStep=0;state.confirmedSteps=[];state.previewTab='summary';save('overrides',{});save('goalStep',0);save('confirmedSteps',[]);render();toast('已重置为确定性默认草案');});
}

/* other content routes */
function diagnoseView(){const s=C.findSolution('plan-08');const steps=[['看事实','当前目录、分支与 HEAD、源码、测试、CI；没读到的写未知。'],['判阶段','全新项目 / 已有项目增量 / 旧系统迁移，路径不同。'],['给一步','一个最小可逆动作；只在影响方向、授权或验收时提问。']];return `<div class="wrap page">${chips('home','diagnose')}${head('我的研发导航 / 项目诊断','先只读，再下判断。','不先写文件、不先重构。先把事实、推断与未知分开，再给一个下一步。')}<div class="split"><section class="panel">${steps.map((t,i)=>`<div class="row-link" style="margin-bottom:8px"><span class="rn">0${i+1}</span><span><strong>${t[0]}</strong><br><small>${t[1]}</small></span></div>`).join('')}<div class="act-row"><a class="btn btn-lime" href="#needs">下一步：需求发现 →</a><a class="btn" href="#goal">我目标清楚，去 Goal</a></div></section><aside class="panel"><span class="tag tag-cyan">${esc(s.id)}</span><h3 style="margin:10px 0 6px">${esc(s.title)}</h3><p class="muted small">${esc(s.symptom)}</p><p><span class="tag tag-amber">${esc(s.testedStatus)}</span></p><button class="btn btn-sm" type="button" data-copy-solution="plan-08">复制诊断指令</button> <a class="small" style="margin-left:8px" href="#command?id=plan-08">查看原文 →</a><p class="muted small" style="margin:12px 0 0">原型本身不执行诊断，也不读取真实仓库。</p></aside></div></div>`;}
function feedbackView(){const s=C.findSolution('agent-09');const lanes=[['事实层','报告声称做了什么？有没有 HEAD、文件、CI 证据？'],['验证层','测试真的运行了吗？哪条用户路径？有无 mock / NOT_RUN / BLOCKED？'],['决定层','什么需要你拍板？哪些只是建议？让 Agent 用普通话说明，不替你签字。']];return `<div class="wrap page">${chips('home','feedback')}${head('我的研发导航 / 读懂 Agent 反馈','把报告拆成三层，<br>不被“做完了”吓住。','先核对，再理解。任何无法核对的结论都保留为未知。')}<div class="cards3">${lanes.map((t,i)=>`<article class="info-card"><span class="tag ${['tag-cyan','tag-amber','tag-coral'][i]}">${i+1} 层</span><h3 style="margin-top:10px">${esc(t[0])}</h3><p>${esc(t[1])}</p></article>`).join('')}</div><section class="panel" style="margin-top:16px"><span class="tag tag-cyan">${esc(s.id)}</span> <strong style="margin-left:8px">${esc(s.title)}</strong><p class="muted small">${esc(s.symptom)} <span class="tag tag-amber">${esc(s.testedStatus)}</span></p><button class="btn btn-sm" type="button" data-copy-solution="agent-09">复制反馈解读指令</button> <a class="small" style="margin-left:8px" href="#command?id=agent-09">查看原文 →</a></section></div>`;}
function flowView(){const steps=CAT.meta.workflow.map((w,i)=>`<a class="row-link" href="#command?id=${esc(w.id)}"><span class="rn">${String(i).padStart(2,'0')}</span><span><strong>${esc(w.stage.replace(/^\d+\s*/,''))}</strong><br><small>${esc(w.output)} · ${esc(w.id)}</small></span></a>`).join('');return `<div class="wrap page">${chips('flow','flow')}${head('完整研发流程','八站路牌，<br>按需要出发。','流程是导航，不是强制审批。每一站给出可复制指令与预期输出；不确定才回到前站。')}<section class="panel"><div class="list-rows">${steps}</div></section><div class="act-row"><a class="btn btn-lime" href="#needs">从需求发现出发 →</a><a class="btn" href="#goal">用已确认需求生成 Goal 草案</a><a class="btn btn-ghost" href="#ui">看设计与验收路线</a></div></div>`;}
function uiView(){const ids=['ui-01','ui-02','ui-03','ui-04','ui-05','ui-06','ui-07'].map(C.findSolution).filter(Boolean);const stages=[['候选','2—3 个有实质差异的可点击方案；拒绝、组合、修改都允许。'],['审定','只有用户明确同意才 DESIGN_APPROVED；Agent 不自签。'],['统一权威','正式页面与原型共享变量、组件、交互规范；改真源不改产物。'],['视觉基线','同浏览器、视口、字体、主题、数据比较已审定原型与真实 HTTP 产品。'],['功能与降级','完整旅程、键盘、导出、权限撤销、离线与恢复；未测标 NOT_RUN。']];return `<div class="wrap page">${chips('flow','ui')}${head('完整研发流程 / UI / UX 设计与验收','设计不是画完就算，<br>要让真实产品也对得上。','先用候选让人能决定，再把已审定设计变成唯一权威，最后用真实构建和完整旅程验收。')}<section class="panel"><div class="cards3" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">${stages.map((s,i)=>`<article class="info-card" style="background:var(--field)"><span class="tag tag-cyan">0${i+1} ${esc(s[0])}</span><p style="margin:8px 0 0;color:var(--ink);font-weight:600">${esc(s[1])}</p></article>`).join('')}</div></section><section class="panel" style="margin-top:16px"><h2 style="margin:0 0 10px;font-size:20px">现有方法索引（状态如实保留）</h2><div class="cards2">${ids.map(s=>`<a class="cmd-card" href="#command?id=${esc(s.id)}"><strong>${esc(s.title)}</strong><span class="desc">${esc(s.symptom)}</span><span class="code">${esc(s.id)}</span><span class="tag tag-amber">${esc(s.testedStatus)}</span></a>`).join('')}</div></section></div>`;}
function groupView(channel,route,kicker,title,lead,group){const sols=CAT.solutions.filter(s=>s.group===group);return `<div class="wrap page">${chips(channel,route)}${head(kicker,title,lead)}<div class="cards2">${sols.slice(0,8).map(s=>`<article class="info-card"><div class="kicker">${esc(s.id)} · ${esc(s.groupLabel)}</div><h3>${esc(s.title)}</h3><p>${esc(s.symptom)}</p><a href="#command?id=${esc(s.id)}">打开完整指令 →</a> <span class="tag tag-amber" style="margin-left:7px">${esc(s.testedStatus)}</span></article>`).join('')}</div><p class="small muted" style="margin-top:14px">既有方法状态为“待实测”，原型不宣称已验证。<a href="#commands">查看全部 95 条 →</a></p></div>`;}
function maintView(){return groupView('flow','maint','完整研发流程 / 整理与重构','先减，再加。','让项目、规则与文档回到可解释、可交接的状态。','maint');}
function testView(){return groupView('flow','test','完整研发流程 / 测试与发布','不只看接口 200。','用真实用户旅程、失败路径和证据可信度做验收。','qa');}
function commandsView(){const groups=Array.from(new Set(CAT.solutions.map(s=>s.groupLabel)));const active=state.commandGroup,list=CAT.solutions.filter(s=>active==='all'||s.groupLabel===active);return `<div class="wrap page">${chips('commands','commands')}${head('问题与指令库','95 条解法，<br>拿来就能复制。','通用可复制指令，不依赖安装 Skill。按主题筛选或点开任意一条查看原文、交付物和失败回退。')}<div class="cmd-toolbar" role="group" aria-label="按主题筛选指令"><button type="button" class="chip-btn" data-group="all" aria-pressed="${active==='all'}">全部 ${CAT.solutions.length}</button>${groups.map(g=>`<button type="button" class="chip-btn" data-group="${esc(g)}" aria-pressed="${active===g}">${esc(g)} <span style="font-family:var(--mono);font-size:11px">${CAT.solutions.filter(s=>s.groupLabel===g).length}</span></button>`).join('')}</div><div class="cmd-grid">${list.map(s=>`<a class="cmd-card" href="#command?id=${esc(s.id)}"><strong>${esc(s.title)}</strong><span class="desc">${esc(s.symptom)}</span><span class="code">${esc(s.id)}${s.tier==='advanced'?' · 进阶':''}</span><span class="tag tag-amber">${esc(s.testedStatus)}</span></a>`).join('')}</div></div>`;}
function commandView(){const id=state.params.get('id')||'plan-08',s=C.findSolution(id);if(!s)return `<div class="wrap page">${chips('commands','command')}${head('问题与指令库 / 指令详情','没有找到这条指令','回到指令库重新选择。')}<a class="btn" href="#commands">← 返回指令库</a></div>`;const recent=(C.readStore(CONCEPT,'recent',[])||[]).filter(x=>x!==s.id);recent.unshift(s.id);save('recent',recent.slice(0,8));const favs=C.readStore(CONCEPT,'favorites',[])||[],isFav=favs.includes(s.id);const terms=(s.relatedTerms||[]).map(id=>CAT.glossary.find(g=>String(g.id)===String(id))).filter(Boolean);return `<div class="wrap page">${chips('commands','command')}<div class="act-row" style="margin:0 0 12px"><a class="small" style="font-weight:700" href="#commands">← 返回指令库</a><span class="grow"></span><span class="tag tag-cyan">${esc(s.id)}</span><span class="tag">${esc(s.groupLabel)}</span>${s.tier==='advanced'?'<span class="tag tag-coral">进阶</span>':''}<span class="tag tag-amber">${esc(s.testedStatus)}</span></div><h1 class="detail-title">${esc(s.title)}</h1><p class="detail-sym">${esc(s.symptom)}</p><div class="split"><section class="panel"><div class="act-row" style="margin:0 0 12px"><button class="btn btn-lime btn-sm" type="button" data-copy-solution="${esc(s.id)}">复制完整指令</button><button class="btn btn-sm" type="button" id="sigFav">${isFav?'★ 已收藏':'☆ 收藏'}</button><span class="small muted">纯文本，可粘贴给当前 Agent</span></div><pre class="prompt-box" id="promptText">${esc(s.prompt)}</pre><div class="tag-row">${(s.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div><div class="meta-box"><div><strong>预期交付物</strong>${esc(s.deliverable)}</div><div><strong>失败与回退</strong>${esc(s.fallback)}</div></div></section><aside class="panel"><h3 style="margin-top:0">使用边界</h3><p class="muted small">指令是通用方法，不是原生技能等价物；<strong>${esc(s.testedStatus)}</strong>，需真实宿主实测。复制只写系统剪贴板，不联网、不改文件。</p><h3>关联术语</h3><div class="tag-row">${terms.length?terms.map(g=>`<a class="tag" style="text-decoration:none" href="#library?tab=glossary&term=${g.id}">${esc(g.name)}</a>`).join(''):'<span class="small muted">暂无关联术语</span>'}</div></aside></div></div>`;}
function favoritesView(){const favs=(C.readStore(CONCEPT,'favorites',[])||[]).map(C.findSolution).filter(Boolean),recent=(C.readStore(CONCEPT,'recent',[])||[]).map(C.findSolution).filter(Boolean);const cards=items=>items.length?`<div class="cmd-grid">${items.map(s=>`<a class="cmd-card" href="#command?id=${esc(s.id)}"><strong>${esc(s.title)}</strong><span class="desc">${esc(s.symptom)}</span><span class="code">${esc(s.id)}</span></a>`).join('')}</div>`:'<div class="empty">还没有内容。打开任意一条指令后，它会出现在这里。</div>';return `<div class="wrap page">${chips('commands','favorites')}${head('问题与指令库 / 本机记录','收藏与最近使用。','只存在当前浏览器，不联网、不上传。')}<h2 style="font-size:20px;margin:0 0 10px">最近使用</h2>${cards(recent)}<h2 style="font-size:20px;margin:20px 0 10px">我的收藏</h2>${cards(favs)}<div class="act-row"><a class="btn" href="#commands">去指令库看看 →</a></div></div>`;}
function environmentView(){const modes=CAT.modeCapabilities.modes;const copy={basic:['基础 · 始终可用','规则、可复制指令、需求发现与 Goal 草案全部本地可用；不依赖 AI 或 GitHub。','当前：可用 · 未连接也能走完'],ai:['AI · 未连接','语义追问与建议需要独立出站同意；失败回退规则，不清空输入。','当前：不调用任何模型'],github:['GitHub · 未连接','只读已授权事实；权限撤销或失败显示未知并给可复制指令。','当前：事实未知，不显示假 HEAD/CI'],smart:['综合 · 待连接','规则 + 事实 + 建议；各能力独立降级，推断明确标记。','当前：按基础模式运行']};const rows=CAT.modeCapabilities.capabilities.map(c=>`<tr><td>${esc(c.label)}</td>${modes.map(m=>`<td>${esc(c.cells[m.id].description)}</td>`).join('')}</tr>`).join('');return `<div class="wrap page">${chips('environment','environment')}${head('环境与工具中心','连接可以失败，<br>基础能力不能跟着消失。','四种模式相互独立。这里是设计预览：所有连接均为未连接模拟状态，不请求权限、不联网。')}<section class="panel" style="margin-bottom:16px"><div class="act-row" style="margin:0"><button class="btn btn-lime" type="button" id="envOpenConnect">打开连接与能力边界</button><span class="small muted">模拟状态：AI 未连接 · GitHub 未连接 · 本地基础可用</span></div></section><div class="mode-grid">${modes.map(m=>`<article class="mode-tile"><h3>${esc(copy[m.id][0])}</h3><p>${esc(copy[m.id][1])}</p><span class="tag">${esc(copy[m.id][2])}</span></article>`).join('')}</div><details class="details"><summary>展开四模式能力矩阵（取自 content/mode-capabilities.json）</summary><div class="table-wrap"><table><thead><tr><th>能力</th>${modes.map(m=>`<th>${esc(m.label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></details><div class="cards2" style="margin-top:16px"><article class="info-card"><h3>数据库配置助手</h3><p>既有入口保留。本轮不重做该页，不假装已在本机检测或安装。</p><a href="#database">查看边界 →</a></article><article class="info-card"><h3>Skill 与宿主</h3><p>四宿主差异与 18 个工具框架索引来自真实内容，不自动安装或扩权。</p><a href="#tools">打开工具索引 →</a></article></div></div>`;}
const connHTML=`<h3>当前模拟状态</h3><div class="mode-detail-grid"><div class="mode-detail"><strong><i style="width:8px;height:8px;border-radius:50%;background:var(--lime)"></i>基础 · 可用</strong><p>本地规则、需求选择、Goal 草案、内容库与复制指令。离线、连接失败时保留输入。</p></div><div class="mode-detail"><strong><i style="width:8px;height:8px;border-radius:50%;background:var(--coral)"></i>AI · 未连接</strong><p>不调用模型。正式接入后 AI 建议不可删必填字段，不能替代人工验收。</p></div><div class="mode-detail"><strong><i style="width:8px;height:8px;border-radius:50%;background:var(--coral)"></i>GitHub · 未连接</strong><p>不读取远端事实；不展示虚构的 HEAD、CI、文件与进度。</p></div><div class="mode-detail"><strong><i style="width:8px;height:8px;border-radius:50%;background:var(--amber)"></i>综合 · 独立降级</strong><p>授权撤销时清除对应来源快照与出站同意，保留偏好与 Goal 输入；恢复需重新授权。</p></div></div><h3>设计预览的证据边界</h3><p class="muted small" style="margin:0">本原型不请求真实授权、不连接 GitHub 或 OpenAI 兼容 API、不执行命令。四模式真实行为将在阶段 B 实施、阶段 D 验证；未执行项必须记 NOT_RUN，不能当作通过。</p><h3>来源</h3><p class="muted small" style="margin:0">mode-capabilities.json / connection-policy.json，内容版本 ${esc(CAT.meta.version)}（设计基线 V5.4 R3.1）。</p>`;
function databaseView(){return `<div class="wrap page">${chips('environment','database')}${head('环境与工具中心 / 数据库配置','数据库配置助手。','既有入口保留；本阶段只重做首页、需求发现与 Goal 工作台，这里不假装已经执行数据库检测或安装。')}<section class="panel"><span class="tag tag-amber">本轮未重做 · 功能边界沿用 R3.1</span><h2 style="margin-top:12px">正式能力应遵守的边界</h2><p class="muted">先识别本机环境与现有配置，再给最小安装、连接与回退步骤；不打印密钥，不未经许可改系统，不把推荐命令说成已执行。</p><div class="act-row"><a class="btn" href="#environment">← 返回环境与工具中心</a><a class="btn btn-ghost" href="../../../ui-ux-v5.4-r3.1/ADE-V5.4-R3.1-交互原型.html#database">查看现有 R3.1 原型入口（只读对照）→</a></div></section></div>`;}
function toolsView(){const hosts=CAT.meta.hosts.map(h=>`<article class="host-card"><h3>${esc(h.name)} <span class="tag" style="font-size:11px">${esc(h.testedStatus)}</span></h3><dl><dt>规则文件</dt><dd>${esc(h.rulesFile)}</dd><dt>技能路径</dt><dd>${esc(h.skillsPath)}</dd><dt>斜杠命令</dt><dd>${esc(h.slashCmds)}</dd></dl></article>`).join('');const tools=CAT.meta.toolkit.map(t=>`<span class="tag" title="${esc(t.purpose)}">${esc(t.name)}</span>`).join('');return `<div class="wrap page">${chips('environment','tools')}${head('环境与工具中心 / 宿主与工具','四种宿主，<br>一套通用指令。','差异在规则文件、技能目录、斜杠命令与扩展；普通指令不绑定宿主名。')}<section class="panel"><h2 style="margin-top:0">四宿主差异对照</h2><div class="cards2">${hosts}</div><p class="small muted">目录与特性为公开资料参考（核验 ${esc(CAT.meta.lastReviewed)}），实际以当前本机版本为准。</p><h2>18 个工具与框架索引</h2><div class="tag-row">${tools}</div><p class="small muted">不自动安装任何第三方技能或工具。</p></section></div>`;}
function libraryView(){const tab=state.params.get('tab')||state.libraryTab||'chapters';const active=(tab==='glossary'||tab==='chapters')?tab:'chapters';state.libraryTab=active;const targetChapter=state.params.get('chapter')||'',targetTerm=state.params.get('term')||'';let content='';if(active==='glossary'){content=`<div class="cards3">${CAT.glossary.map(g=>`<article class="term-card" id="term-${g.id}"${String(g.id)===String(targetTerm)?' style="border-color:var(--lime)"':''}><div class="cat">${esc(g.cat)}</div><h3>${esc(g.name)}</h3><p>${esc(g.plain)}</p></article>`).join('')}</div>`;}else{const quads=Array.from(new Set(CAT.chapters.map(c=>c.quadrantLabel)));content=quads.map(q=>`<section style="margin-bottom:18px"><h2 style="font-size:20px;margin:0 0 9px">${esc(q)} <span class="small muted" style="font-weight:500">${CAT.chapters.filter(c=>c.quadrantLabel===q).length} 章</span></h2>${CAT.chapters.filter(c=>c.quadrantLabel===q).map(c=>{const steps=(c.steps||[]).map(st=>`<li>${esc(typeof st==='string'?st:(st.title||st.step||''))}</li>`).join('');return `<details class="chapter" id="chapter-${c.id}"${targetChapter===c.id?' open':''}><summary><span class="cid">${String(c.topicNum).padStart(2,'0')}</span><span>${esc(c.title)}</span></summary><div class="chapter-body"><p><span class="tag tag-cyan">${esc(c.phaseLabel)}</span> <span class="tag tag-amber">${esc(c.testedStatus)}</span></p><p><strong>是什么：</strong>${esc(c.what)}</p><p><strong>为什么：</strong>${esc(c.why)}</p><p><strong>何时用：</strong>${esc(c.whenToUse)}</p><p><strong>何时不用：</strong>${esc(c.whenNotToUse)}</p>${steps?`<strong>操作步骤：</strong><ol>${steps}</ol>`:''}<p><strong>预期结果：</strong>${esc(c.expectedResult)}</p><p><strong>如何验证：</strong>${esc(c.verification)}</p></div></details>`;}).join('')}</section>`).join('');}return `<div class="wrap page">${chips('library','library')}${head('知识百科','内容没有缩水，<br>只是按需展开。','46 章真源问答与 58 个术语完整保留。先看目录，需要时展开一章；顶栏随时可搜。')}<div class="cmd-toolbar" role="tablist" aria-label="知识百科视图"><button class="chip-btn" role="tab" type="button" data-lib-tab="chapters" aria-pressed="${active==='chapters'}">46 章百科</button><button class="chip-btn" role="tab" type="button" data-lib-tab="glossary" aria-pressed="${active==='glossary'}">58 个术语</button><span class="small muted" style="align-self:center">内容版本 ${esc(CAT.meta.version)} · 审阅 ${esc(CAT.meta.lastReviewed)}</span></div>${content}</div>`;}
function thinkingView(){return `<div class="wrap page">${chips('library','thinking')}${head('知识百科 / 思维工具箱','先问对问题，再找方法。','14 个真实研发困扰的入口，各自对应一条可复制通用指令。')}<div class="cards2">${CAT.meta.guidance.map(g=>`<article class="info-card"><h3>${esc(g.title)}</h3><p>${esc(g.desc)}</p><a href="#command?id=${esc(g.id)}">打开指令 ${esc(g.id)} →</a></article>`).join('')}</div></div>`;}
function atlasView(){const skills=CAT.meta.pstackSkills.map(s=>`<a class="cmd-card" href="#command?id=${esc(s[2])}"><strong>${esc(s[0])}</strong><span class="desc">${esc(s[1])}</span><span class="code">${esc(s[2])}</span></a>`).join('');const src=CAT.meta.researchSources.map(s=>`<div class="info-card" style="background:var(--field)"><h3 style="font-size:14px">${esc(s[0])}</h3><p style="margin:0">${esc(s[2])}${/^https?:/.test(s[1]||'')?` <a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer" class="small">原始来源 ↗</a>`:''}</p></div>`).join('');return `<div class="wrap page">${chips('library','atlas')}${head('知识百科 / 工程实践图谱','36 个技能对照，<br>18 份研究来源。','保留全部索引，也明确证据边界：语义映射不是原文转载，更不代表逐技能已实机验证。')}<div class="cards3" style="margin-bottom:16px"><div class="info-card"><span class="kicker">PSTACK MAP</span><h3 style="font-size:28px;margin:0">36</h3><p>个 pstack 技能映射到通用指令</p></div><div class="info-card"><span class="kicker">RESEARCH</span><h3 style="font-size:28px;margin:0">18</h3><p>份公开研究来源与核验备注</p></div><div class="info-card"><span class="kicker">EVIDENCE POLICY</span><h3 style="font-size:28px;margin:0">≠</h3><p>技能对照不等同于已实测或已授权转载</p></div></div><div class="split"><section><h2 style="font-size:20px;margin:0 0 9px">技能对照索引</h2><div class="cmd-grid">${skills}</div></section><aside><h2 style="font-size:20px;margin:0 0 9px">研究来源 <span class="small muted" style="font-weight:500">18 项</span></h2><div class="list-rows">${src}</div></aside></div></div>`;}

/* dispatch + bindings */
function render(){
  const views={home:homeView,diagnose:diagnoseView,needs:needsView,feedback:feedbackView,flow:flowView,goal:goalView,ui:uiView,maint:maintView,test:testView,commands:commandsView,command:commandView,favorites:favoritesView,environment:environmentView,database:databaseView,tools:toolsView,library:libraryView,thinking:thinkingView,atlas:atlasView};
  document.body.dataset.route=state.route;updateChrome();main.innerHTML=(views[state.route]||homeView)();bindView();
}
function bindView(){
  $$('[data-copy-solution]').forEach(btn=>btn.addEventListener('click',async()=>{const id=btn.dataset.copySolution;let text='';if(id==='plan-08'&&state.route==='diagnose')text=C.findSolution(id).prompt;else if(id==='agent-09'&&state.route==='feedback')text=C.findSolution(id).prompt;else{const p=$('#promptText');text=p?p.innerText:'';}const ok=text?await C.copyText(text):false;toast(ok?'已复制指令；粘贴给当前 Agent 前先核对真实基线':'复制未成功，请打开原文手动选择');}));
  if(state.route==='needs')bindNeeds();if(state.route==='goal')bindGoal();
  if(state.route==='commands')$$('[data-group]',main).forEach(b=>b.addEventListener('click',()=>{state.commandGroup=b.dataset.group;render();const again=$(`[data-group="${state.commandGroup}"]`);if(again)again.focus({preventScroll:true});}));
  if(state.route==='command'){$('#sigFav').addEventListener('click',()=>{const favs=C.readStore(CONCEPT,'favorites',[])||[],id=state.params.get('id')||'plan-08',i=favs.indexOf(id);if(i>=0)favs.splice(i,1);else favs.push(id);save('favorites',favs);toast(i>=0?'已取消收藏':'已收藏到本机浏览器');render();});}
  if(state.route==='environment')$('#envOpenConnect').addEventListener('click',openConnectOverlay);
  if(state.route==='library'){$$('[data-lib-tab]',main).forEach(b=>b.addEventListener('click',()=>{location.hash=`#library?tab=${b.dataset.libTab}`;}));const target=new URLSearchParams(location.hash.split('?')[1]||'').get('chapter');if(target){const el=$('#chapter-'+target);if(el){el.open=true;el.scrollIntoView({block:'start'});}}}
}
function renderSearch(q){const host=$('#searchResults'),query=q.trim();if(!query){host.innerHTML=`<p class="search-hint">先输入词，或试一个真实可命中的关键词：</p><div class="search-suggestions">${['真实浏览器','选择','Goal','权限','视觉','回归'].map(s=>`<button class="search-suggestion" type="button" data-search-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;$$('[data-search-q]',host).forEach(b=>b.addEventListener('click',()=>{const input=$('#globalSearchInput');input.value=b.dataset.searchQ;input.focus();renderSearch(input.value);}));return;}const res=C.searchCatalog(query,12);if(!res.length){host.innerHTML=`<p class="search-empty">本机快照里没有与“${esc(query)}”直接匹配的内容。可换更短的关键词，或回到正式 ADE 百科搜索；尚无外发或联网检索。</p>`;return;}const types={solution:'指令',chapter:'百科',glossary:'术语'};host.innerHTML=`<p class="search-hint">找到 ${res.length} 条本机快照结果 · 点击打开对应条目</p><div class="result-list">${res.map(r=>{let href='';if(r.type==='solution')href=`#command?id=${encodeURIComponent(r.id)}`;else if(r.type==='chapter')href=`#library?tab=chapters&chapter=${encodeURIComponent(r.id)}`;else href=`#library?tab=glossary&term=${encodeURIComponent(r.id)}`;return `<a class="search-result" href="${href}" data-search-open><span class="type">${types[r.type]||'内容'}</span><span class="title">${esc(r.title)}</span><span class="meta">${esc(r.meta||'')}${r.snippet?' · '+esc(r.snippet):''}</span></a>`;}).join('')}</div>`;$$('[data-search-open]',host).forEach(a=>a.addEventListener('click',()=>closeSearchOverlay(false)));}
function openSearchOverlay(){lastOverlayFocus=document.activeElement;const ov=$('#searchOverlay');ov.hidden=false;document.body.style.overflow='hidden';const input=$('#globalSearchInput');input.value='';renderSearch('');input.focus();}
function closeSearchOverlay(restore=true){const ov=$('#searchOverlay');if(ov.hidden)return;ov.hidden=true;document.body.style.overflow='';if(restore&&lastOverlayFocus&&document.contains(lastOverlayFocus))lastOverlayFocus.focus({preventScroll:true});}
function openConnectOverlay(){lastOverlayFocus=document.activeElement;const ov=$('#connectOverlay');$('#connectBody').innerHTML=connHTML;ov.hidden=false;document.body.style.overflow='hidden';$('#closeConnect').focus();}
function closeConnectOverlay(){const ov=$('#connectOverlay');if(ov.hidden)return;ov.hidden=true;document.body.style.overflow='';if(lastOverlayFocus&&document.contains(lastOverlayFocus))lastOverlayFocus.focus({preventScroll:true});}
function trapFocus(e,overlay){const list=$$('button,input,select,textarea,a[href]',overlay).filter(el=>!el.disabled&&el.offsetParent!==null);if(!list.length)return;const first=list[0],last=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
$('#openSearch').addEventListener('click',openSearchOverlay);$('#closeSearch').addEventListener('click',()=>closeSearchOverlay());$('#searchOverlay').addEventListener('click',e=>{if(e.target===$('#searchOverlay'))closeSearchOverlay();});$('#globalSearchInput').addEventListener('input',e=>renderSearch(e.target.value));
$('#openConnect').addEventListener('click',openConnectOverlay);$('#closeConnect').addEventListener('click',closeConnectOverlay);$('#closeConnectBottom').addEventListener('click',closeConnectOverlay);$('#connectOverlay').addEventListener('click',e=>{if(e.target===$('#connectOverlay'))closeConnectOverlay();});
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if($('#connectOverlay').hidden)openSearchOverlay();return;}
  if(e.key==='Escape'){if(!$('#searchOverlay').hidden)closeSearchOverlay();else if(!$('#connectOverlay').hidden)closeConnectOverlay();return;}
  if(e.key==='Tab'){if(!$('#searchOverlay').hidden)trapFocus(e,$('#searchOverlay'));else if(!$('#connectOverlay').hidden)trapFocus(e,$('#connectOverlay'));}
  if(state.route==='goal'&&e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();const d=e.key==='ArrowRight'?1:-1,next=state.goalStep+d;if(next<0||next>2)return;state.goalStep=next;save('goalStep',next);render();const cur=$('.rail-step[aria-current="step"]');if(cur)cur.focus({preventScroll:true});}
});
function applyHash(focusMain){const p=parse();state.route=p.route;state.params=p.params;if(state.route!=='goal')state.previewTab=state.previewTab||'summary';if(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&document.activeElement!==$('#globalSearchInput'))document.activeElement.blur();render();if(focusMain){window.scrollTo(0,0);main.focus({preventScroll:true});}}
window.addEventListener('hashchange',()=>applyHash(true));
applyHash(false);
})();
