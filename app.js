(() => {
  'use strict';
  const LETTERS=['A','B','C','D'], main=document.getElementById('main'), back=document.getElementById('back');
  const parts=[
    {id:1,name:'Tả ảnh',hint:'Nhìn ảnh, nghe các câu mô tả rồi chọn một đáp án.'},
    {id:2,name:'Hỏi–đáp',hint:'Nghe câu hỏi, rồi chọn câu đáp phù hợp.'},
    {id:3,name:'Hội thoại',hint:'Đọc câu hỏi và lựa chọn, sau đó nghe đoạn hội thoại.'},
    {id:4,name:'Bài nói dài',hint:'Nghe một đoạn và trả lời các câu hỏi liên quan.'},
    {id:5,name:'Đọc · Chọn đáp án',hint:'Đọc câu tiếng Nhật rồi chọn phương án phù hợp nhất.'},
    {id:6,name:'Đọc · Tìm chỗ sai',hint:'Chọn phần gạch chân có lỗi trong câu tiếng Nhật.'},
    {id:7,name:'Đọc · Chọn từ phù hợp',hint:'Đọc câu tiếng Nhật rồi chọn phương án phù hợp với chỗ trống.'},
    {id:8,name:'Đọc · Đọc hiểu',hint:'Đọc đoạn văn tiếng Nhật và trả lời câu hỏi.'}
  ];
  let storageWarn=false, state={};
  const key='jpt-de4-practice-v1';
  try {state=JSON.parse(localStorage.getItem(key)||'{}');} catch {storageWarn=true;}
  const validObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
  if(!validObj(state))state={};
  if(!validObj(state.a))state.a={};
  if(!validObj(state.r))state.r={};
  const save=()=>{try {localStorage.setItem(key,JSON.stringify(state));}catch{storageWarn=true;}};
  const path=x=>typeof x==='string'&&/^(?:\.\/)?assets\/[\w /.+()\-]+$/i.test(x)&&!x.includes('..') ? x:null;
  const map=new Map(), idsByPart=new Map();
  for(const incoming of (Array.isArray(window.JPT_DE4_PARTS)?window.JPT_DE4_PARTS:[])) {
    for(const q of (Array.isArray(incoming?.questions)?incoming.questions:[])) {
      const id=Number(q?.id), group=Number(q?.part??incoming?.id);
      if(!Number.isSafeInteger(id)||id<1||!parts.some(p=>p.id===group))continue;
      if(map.has(id)){
        const previous=map.get(id);
        map.set(id,{id,part:previous.part,issue:'Dữ liệu câu này bị trùng.'});
        continue;
      }
      map.set(id,{...q,id,part:group});
      if(!idsByPart.has(group))idsByPart.set(group,[]);
      idsByPart.get(group).push(id);
    }
  }
  for(const group of idsByPart.values()) group.sort((a,b)=>a-b);
  const activeParts=parts.filter(p=>idsByPart.has(p.id)),total=map.size;
  const part=id=>parts.find(p=>p.id===map.get(id)?.part), ids=p=>idsByPart.get(p.id)??[];
  const record=id=>map.get(id), getAnswer=id=>LETTERS.includes(state.a[id])?state.a[id]:null;
  const displayId=id=>{
    const source=record(id)?.sourceNumber;
    return ((typeof source==='string'&&source.trim())||Number.isSafeInteger(source))?String(source):String(id);
  };
  const ungraded=q=>Boolean(q&&(q.ungraded===true||q.gradeable===false||q.graded===false||q.uncertain===true));
  const isGraded=q=>Boolean(q&&LETTERS.includes(q.answer)&&!ungraded(q));
  const optionsOk=q=>Array.isArray(q.options)&&q.options.length===4&&q.options.every(v=>typeof v==='string'&&v.trim());
  const ready=q=>{
    if (!q)return false;
    const p=part(q.id);
    if(p&&p.id<=4&&!path(q.audio))return false;
    if(!p||(!ungraded(q)&&(!isGraded(q)||q.verified===false||q.issue)))return false;
    if(p.id===1&&!path(q.testImage))return false;
    if(p.id>=3&&(typeof q.prompt!=='string'||!q.prompt.trim()||(p.id!==6&&!optionsOk(q))))return false;
    return true;
  };
  const playable=p=>ids(p).filter(id=>ready(record(id)));
  const counts=p=>{
    const r=playable(p), answered=r.filter(getAnswer);
    return {expected:ids(p).length,ready:r.length,done:answered.length,correct:answered.filter(id=>isGraded(record(id))&&getAnswer(id)===record(id).answer).length,
      scored:answered.filter(id=>isGraded(record(id))).length};
  };
  const route=()=>{const m=location.hash.match(/^#cau-(\d+)$/);return m&&part(+m[1])?+m[1]:null;};
  function renderAt(id, replace) {
    history[replace?'replaceState':'pushState']({jpt:true,id,fromParts:Boolean(id&&history.state?.fromParts)},'',location.pathname+location.search+(id?'#cau-'+id:''));
    render();main.focus({preventScroll:true});window.scrollTo(0,0);
  }
  const open=id=>{state.r[part(id).id]=id;save();renderAt(id,Boolean(route()));};
  const home=()=>{if(route()) {if(history.state?.fromParts)history.back();else renderAt(null,true);}};
  const enter=id=>{
    if(route()){open(id);return;}
    state.r[part(id).id]=id;save();
    history.pushState({jpt:true,id,fromParts:true},'','#cau-'+id);
    render();main.focus({preventScroll:true});window.scrollTo(0,0);
  };
  const el=(tag,t,c)=>{const n=document.createElement(tag);if(t!=null)n.textContent=String(t);if(c)n.className=c;return n;};
  const button=(label,fn,cls)=>{const n=el('button',label,cls);n.type='button';n.addEventListener('click',fn);return n;};
  const bar=(value,max)=>{
    const n=el('div',null,'meter'),span=el('span');span.style.width=100*value/max+'%';
    n.setAttribute('role','progressbar');n.setAttribute('aria-label','Tiến độ');n.setAttribute('aria-valuenow',String(value));
    n.setAttribute('aria-valuemin','0');n.setAttribute('aria-valuemax',String(max));n.append(span);return n;
  };
  const stat=c=>'Đã làm '+c.done+' · Đúng '+c.correct+'/'+c.scored+' câu được chấm';
  const renderHome=()=>{
    const rows=activeParts.map(counts),sum=n=>rows.reduce((a,c)=>a+c[n],0);
    main.append(el('p','Đề 4 · JPT','kicker'),el('h1','Luyện đề tiếng Nhật'),
      el('p',total?sum('done')+' / '+total+' đã làm · '+sum('correct')+' / '+sum('scored')+' câu đã chấm đúng':'Chưa có dữ liệu câu hỏi.','muted'));
    if(!total)return;
    main.append(bar(sum('done'),total));
    if(sum('ready')<total)main.append(el('p','Có '+sum('ready')+'/'+total+' câu sẵn sàng. Câu còn thiếu không tính vào điểm.','note'));
    const grid=el('section',null,'grid');
    for(const p of activeParts){
      const c=counts(p),box=el('article',null,'box'),row=el('div',null,'row');
      box.append(el('p','Part '+p.id,'kicker'),el('h2',p.name),el('p',p.hint,'muted'),
        el('p',c.ready+'/'+c.expected+' câu có thể luyện · '+stat(c)),bar(c.done,c.expected));
      const start=button(c.done||state.r[p.id]?'Luyện tiếp':'Bắt đầu luyện',()=>{
        const r=playable(p),last=Number(state.r[p.id]);
        const id=r.includes(last)&&!getAnswer(last)?last:r.find(id=>!getAnswer(id))??r[0];if(id)enter(id);
      },'primary');
      start.disabled=!c.ready;
      const reset=button('Làm lại từ đầu',()=>{
        if(!window.confirm('Đặt lại tiến độ Part '+p.id+'?'))return;
        ids(p).forEach(id=>delete state.a[id]);delete state.r[p.id];save();
        const start=playable(p)[0];if(start)enter(start);else render();
      });
      reset.disabled=!c.done&&!state.r[p.id];row.append(start,reset);box.append(row);grid.append(box);
    }
    main.append(grid);
  };
  const mediaImg=(src,alt)=>{
    if(!path(src))return null;const n=el('img');n.src=(window.JPT_ASSETS&&window.JPT_ASSETS[src])||src;n.alt=alt;
    n.addEventListener('error',()=>n.replaceWith(el('p','Không mở được ảnh.','note')));return n;
  };
  const yt=q=>{
    try{
      const u=new URL(q.youtube);
      if(u.protocol!=='https:'||!['www.youtube.com','youtube.com','youtu.be'].includes(u.hostname))return null;
      const video=u.hostname==='youtu.be'?u.pathname.slice(1):u.pathname==='/watch'?u.searchParams.get('v'):'';
      if(!/^[\w-]{11}$/.test(video||''))return null;
      const clean=new URL('https://www.youtube.com/watch');clean.searchParams.set('v',video);
      if(Number.isFinite(Number(q.startSeconds))&&Number(q.startSeconds)>=0)clean.searchParams.set('t',Math.floor(Number(q.startSeconds))+'s');
      const a=el('a','Xem đoạn trên YouTube ↗');a.href=clean.href;a.target='_blank';a.rel='noopener noreferrer';return a;
    }catch{return null;}
  };
  const addField=(n,label,value,lang)=>{
    if(typeof value!=='string'||!value.trim())return;
    const p=el('p',value);if(lang)p.lang=lang;n.append(el('h3',label),p);
  };
  const translations=q=>{
    const fields=[];
    if(typeof q.translation==='string'&&q.translation.trim())fields.push(['Bản dịch câu hỏi và lựa chọn',q.translation]);
    if(typeof q.passageTranslation==='string'&&q.passageTranslation.trim()&&!fields.some(([,value])=>value.trim()===q.passageTranslation.trim()))fields.push(['Bản dịch đoạn văn',q.passageTranslation]);
    if(!fields.length)return null;
    const box=el('div',null,'passage-translation'),id='passage-translation-'+q.id;
    const text=el('div',null,'passage-text');text.id=id;text.lang='vi';text.hidden=true;
    const toggle=button('Hiện bản dịch',()=>{
      text.hidden=!text.hidden;
      text.replaceChildren();
      if(!text.hidden)for(const [label,value] of fields)addField(text,label,value,'vi');
      toggle.textContent=text.hidden?'Hiện bản dịch':'Ẩn bản dịch';
      toggle.setAttribute('aria-expanded',String(!text.hidden));
    },'small-action');
    toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',id);
    box.append(toggle,text);return box;
  };
  const result=(q,pick)=>{
    const fb=el('section',null,'feedback');
    const msg=el('p',isGraded(q)?(pick===q.answer?'Đúng! ':'Chưa đúng. ')+'Đáp án: '+q.answer:
      'Đã lưu lựa chọn. Câu này không tính điểm vì đáp án chưa được xác minh.');
    msg.setAttribute('role','status');msg.tabIndex=-1;fb.append(msg);
    if(part(q.id).id<=2&&optionsOk(q))addField(fb,'Các lựa chọn',q.options.map((v,i)=>LETTERS[i]+'. '+v).join('\n'),'ja');
    addField(fb,'Bản chép tiếng Nhật',q.transcript,'ja');
    const reveal=translations(q);if(reveal)fb.append(reveal);
    addField(fb,'Giải thích',q.explanation,'vi');
    if(part(q.id).id>=6)addField(fb,'Giải thích tiếng Nhật',q.explanationJa??q.explanationJP??q.explanation_ja,'ja');
    const im=mediaImg(q.image,'Ảnh slide câu '+displayId(q.id));
    if(im){const d=el('details');d.append(el('summary','Xem slide đối chiếu'),im);fb.append(d);}
    const link=yt(q);if(link){const line=el('p');line.append(link);fb.append(line);}
    return fb;
  };
  const markup=(node,text,marked)=>{
    const terms=Array.isArray(marked)?marked:[marked];
    const chars=Array.from(text);
    const spans=terms.flatMap(t=>{
      if(typeof t==='string'&&t&&text.indexOf(t)>=0&&text.indexOf(t)===text.lastIndexOf(t)){
        const start=Array.from(text.slice(0,text.indexOf(t))).length;
        return [[start,start+Array.from(t).length,t]];
      }
      if(t&&typeof t.text==='string'&&Number.isInteger(t.start)&&Number.isInteger(t.end)&&t.start>=0&&t.end>t.start&&t.end<=chars.length&&chars.slice(t.start,t.end).join('')===t.text)return [[t.start,t.end,t.text]];
      return [];
    }).sort((a,b)=>a[0]-b[0]);
    if(!spans.length)return;
    node.textContent='';let pos=0;
    for(const [a,b,t] of spans){if(a<pos)continue;node.append(el('span',chars.slice(pos,a).join('')),el('u',t,'source-underline'));pos=b;}
    node.append(el('span',chars.slice(pos).join('')));
  };
  // Part 6 offsets are Unicode code-point indices, with an exclusive end.
  // A span is shown only if its supplied text exactly matches the source.
  const sourceSegments=q=>{
    const chars=Array.from(q.prompt);
    const raw=Array.isArray(q.segments)?q.segments:[];
    const entries=raw.filter(s=>s&&LETTERS.includes(s.label)&&typeof s.text==='string'
      && Number.isInteger(s.start)&&Number.isInteger(s.end)&&s.start>=0&&s.end>s.start
      && s.end<=chars.length&&chars.slice(s.start,s.end).join('')===s.text);
    const accepted=entries.filter(s=>raw.filter(other=>other?.label===s.label).length===1
      && !entries.some(other=>other!==s&&s.start<other.end&&other.start<s.end));
    return {chars,segments:accepted.sort((a,b)=>a.start-b.start)};
  };
  const markedPrompt=(q,segments,chars)=>{
    const node=el('p',null,'prompt marked');node.lang='ja';let at=0;
    for(const s of segments) {
      if(at<s.start)node.append(document.createTextNode(chars.slice(at,s.start).join('')));
      const u=el('u',s.text,'segment');u.id='seg-'+q.id+'-'+s.label;
      u.dataset.label=s.label;node.append(u);at=s.end;
    }
    if(at<chars.length)node.append(document.createTextNode(chars.slice(at).join('')));
    return node;
  };
  const choices=(q,p)=>{
    const wrap=el('section',null,'question');wrap.id='question-'+q.id;
    const marked=p.id===6?sourceSegments(q):null;
    if(p.id>=3){
      const label=marked?markedPrompt(q,marked.segments,marked.chars):el('p',q.prompt,p.id>=7?'prompt reading':'prompt');
      label.lang='ja';if(p.id===5||p.id>=7)markup(label,q.prompt,q.underlined);
      if(p.id>=7&&typeof q.passage==='string'&&q.passage.trim()) {
        const passage=el('section',null,'passage');
        const body=el('p',q.passage,'passage-text');body.lang='ja';
        markup(body,q.passage,q.passageUnderlined);
        passage.setAttribute('aria-label','Đoạn văn tiếng Nhật');
        passage.append(el('h2','Đoạn văn'),body);wrap.append(passage);
      }
      wrap.append(el('h2','Câu '+displayId(q.id)),label);
      if(marked&&marked.segments.length<4)wrap.append(el('p','Chỉ hiện các đoạn gạch chân đã xác minh.','muted'));
    }
    if(ungraded(q))wrap.append(el('p',p.id>=5?'Câu này dùng để luyện nhưng không tính điểm.':'Câu này luyện nghe được nhưng không tính điểm.','note'));
    const row=el('div',null,'choices'+(p.id<=2?' labels':''));row.setAttribute('role','group');row.setAttribute('aria-label','Chọn đáp án câu '+displayId(q.id));
    const a=getAnswer(q.id);
    for(const [i,L] of LETTERS.entries()){
      const b=button(L,()=>{
        if(getAnswer(q.id))return;
        state.a[q.id]=L;state.r[p.id]=q.id;save();
        const player=main.querySelector('audio'),at=player?.currentTime,y=window.scrollY;player?.pause();
        render();
        if(Number.isFinite(at)&&at>0){try{main.querySelector('audio').currentTime=at;}catch{}}
        window.scrollTo(0,y);document.querySelector('#question-'+q.id+' [role=status]')?.focus({preventScroll:true});
      },'choice');
      if(p.id>=3&&typeof q.options?.[i]==='string'&&q.options[i].trim()){
        const t=q.options[i],text=el('span',t);text.lang='ja';
        if(p.id===5||p.id>=7)markup(text,t,q.optionUnderlined?.[i]);b.append(document.createTextNode(' · '),text);
      }
      if(marked?.segments.some(s=>s.label===L)) b.setAttribute('aria-describedby','seg-'+q.id+'-'+L);
      b.setAttribute('data-choice',L);b.setAttribute('aria-pressed',String(a===L));b.disabled=Boolean(a);
      if(a===L)b.classList.add('selected');
      if(a&&isGraded(q)&&L===q.answer)b.classList.add('correct');
      else if(a===L&&isGraded(q))b.classList.add('wrong');
      row.append(b);
    }
    wrap.append(row);if(a)wrap.append(result(q,a));return wrap;
  };
  const renderQuestion=id=>{
    const p=part(id),q=record(id),r=playable(p),c=counts(p);
    main.append(el('p','Part '+p.id+' · '+p.name,'kicker'),el('h1','Câu '+displayId(id)),el('p',p.hint,'muted'));
    const layout=el('div',null,'layout'),left=el('article',null,'box'),right=el('aside',null,'box');
    if(ready(q)){
      if(p.id===1){const im=mediaImg(q.testImage,'Ảnh đề bài câu '+displayId(q.id));if(im)left.append(im);}
      if(p.id<=4){
        const player=el('audio');player.controls=true;player.preload='none';player.src=(window.JPT_ASSETS&&window.JPT_ASSETS[q.audio])||q.audio;player.setAttribute('aria-label','Audio câu '+displayId(q.id));
        player.addEventListener('error',()=>player.replaceWith(el('p','Không mở được audio.','note')));left.append(player);
      }
      const g=p.id===4?r.filter(i=>record(i).audio===q.audio):[id];
      if(g.length>1)left.append(el('p','Cùng đoạn nghe: câu '+g.map(displayId).join(', '),'muted'));
      for(const i of g)left.append(choices(record(i),p));
    }else left.append(el('p',typeof q?.issue==='string'?q.issue:'Câu này chưa có dữ liệu được xác minh.','note'));
    const prev=r.filter(i=>i<id).at(-1),next=r.find(i=>i>id),row=el('div',null,'row next');
    const prior=button('← Câu trước',()=>prev&&open(prev));prior.disabled=!prev;
    row.append(prior,next?button('Câu sau →',()=>open(next),'primary'):button('Về danh sách',home,'primary'));left.append(row);
    right.append(el('h2','Danh sách câu'),el('p',stat(c),'muted'),bar(c.done,c.expected));const seq=el('div',null,'seq');
    for(const i of ids(p)){
      const b=button(displayId(i),()=>open(i),'jump');
      b.disabled=!ready(record(i));b.setAttribute('aria-label','Câu '+displayId(i)+(b.disabled?', chưa có dữ liệu':''));
      if(i===id){b.classList.add('current');b.setAttribute('aria-current','step');}
      const a=getAnswer(i);
      if(a&&isGraded(record(i)))b.classList.add(a===record(i).answer?'correct':'wrong');
      seq.append(b);
    }
    right.append(seq);layout.append(left,right);main.append(layout);
  };
  function render(){
    const id=route();main.replaceChildren();back.hidden=!id;
    if(id)renderQuestion(id);else renderHome();
    if(storageWarn)main.append(el('p','Không lưu được tiến độ vào trình duyệt này.','note'));
  }
  // Keep a Part-list entry before direct query routes and preserve it while moving between questions.
  if(route()&&!history.state?.jpt){
    const id=route();history.replaceState({jpt:true,id:null},'',location.pathname+location.search);
    history.pushState({jpt:true,id,fromParts:true},'','#cau-'+id);
  }
  back.addEventListener('click',home);
  window.addEventListener('popstate',()=>{render();main.focus({preventScroll:true});window.scrollTo(0,0);});
  render();
})();
