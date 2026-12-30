/* Numenor: the marketing site as delivered (a copy in site/) inside the demo shell.
   The page is fetched and shown in a same-origin frame, so the tour can scroll it, move the site's
   own red dot with the cursor, and show hover states. If the fetch fails, the site is framed
   as-is and the visitor scrolls it themselves. */
(async function(){
  const SRC=new URL('site/',location.href).href;
  const W=1280,H=900;
  const f=document.getElementById('site');
  const HIDE='#edit-toggle,#save-btn,#edit-banner,#toast,.team-editor-overlay,.logo-editor-overlay,.section-bg-btn,.section-bg-input{display:none!important}'
    +'html{scrollbar-width:none;scroll-behavior:auto!important}html::-webkit-scrollbar{display:none}';
  /* frame the window straight away; the tour waits for the site */
  let ready,ok=false;const isReady=new Promise(r=>ready=r);
  const shell=DemoShell.start({
    width:W,height:H,url:'numenor.ai',
    reset(){try{api&&api.reset()}catch(e){}},
    async tour(t){
      await isReady;
      if(!ok){await t.say('Scroll to explore the live site.');for(;;)await t.sleep(60000)}
      await api.tour(t);
    }
  });
  let api=null;

  let html=null;
  try{const r=await fetch(SRC,{cache:'no-cache'});if(r.ok)html=await r.text()}catch(e){}
  const loaded=new Promise(r=>f.addEventListener('load',r,{once:true}));
  if(html){
    html=html.replace(/<head([^>]*)>/i,'<head$1><base href="'+SRC+'"><style>'+HIDE+'</style>');
    /* written in place, not via srcdoc: Safari can show "about:srcdoc" in the address bar after Back */
    const d=f.contentDocument;d.open();d.write(html);d.close();
  }else f.src=SRC;
  await loaded;

  if(!html){ready();return}

  const win=()=>f.contentWindow,doc=()=>f.contentDocument;

  /* hover states: copy every :hover rule to a .hx-hover class the tour can set */
  (function cloneHover(){
    const walk=list=>{
      const add=[];
      for(const r of list){
        if(r.cssRules&&!r.selectorText){try{walk(r.cssRules)}catch(e){}continue}
        if(r.selectorText&&r.selectorText.indexOf(':hover')>=0)add.push(r.cssText.replace(/:hover/g,'.hx-hover'));
      }
      return add;
    };
    for(const ss of doc().styleSheets){
      let rules;try{rules=ss.cssRules}catch(e){continue}
      walk(rules).forEach(t=>{try{ss.insertRule(t,ss.cssRules.length)}catch(e){}});
    }
  })();
  let hovered=[];
  const clearHover=()=>{hovered.forEach(e=>e.classList.remove('hx-hover'));hovered=[]};
  const pointAt=(x,y)=>{
    const d=doc(),el=d.elementFromPoint(x,y);
    clearHover();
    for(let e=el;e&&e!==d.documentElement;e=e.parentElement){e.classList.add('hx-hover');hovered.push(e)}
    const w=win();
    w.dispatchEvent(new w.MouseEvent('mousemove',{clientX:x,clientY:y,bubbles:true}));
    w.dispatchEvent(new w.Event('scroll'));
  };

  const ease=e=>e<.5?2*e*e:1-Math.pow(-2*e+2,2)/2;
  const scrollTo=async(t,y,ms)=>{
    const w=win(),y0=w.scrollY,n=Math.max(1,Math.round(ms/16));
    y=Math.max(0,Math.min(y,doc().documentElement.scrollHeight-H));
    for(let i=1;i<=n;i++){w.scrollTo({top:y0+(y-y0)*ease(i/n),behavior:'instant'});await t.sleep(16)}
  };
  const box=sel=>{const el=doc().querySelector(sel);if(!el)return null;const r=el.getBoundingClientRect();return{top:r.top+win().scrollY,h:r.height,el}};
  const centre=el=>{const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};

  api={
    reset(){clearHover();try{win().scrollTo(0,0)}catch(e){}},
    async tour(t){
      await t.move({x:1110,y:660},10);
      await t.say('Quiet competence, for engineers who already have options.');
      await t.sleep(2800);
      await t.say('A single red dot travels the page as you scroll.');
      await scrollTo(t,260,1600);await t.sleep(500);
      const bp=box('#blueprint-section');
      await scrollTo(t,bp?bp.top:800,2200);
      await t.say('Engineering redlines mark each section, the way engineers flag a change.');
      await t.sleep(1800);
      if(bp)await scrollTo(t,bp.top+Math.max(0,bp.h-H),3000);
      await t.sleep(1000);
      const df=box('#dataflow');
      if(df)await scrollTo(t,df.top,1800);
      await t.say('The approach diagram builds as you scroll.');
      if(df)await scrollTo(t,df.top+Math.max(0,df.h-H),5200);
      await t.sleep(1200);
      const grid=box('#team .team-grid'),team=box('#team');
      if(grid)await scrollTo(t,grid.top+grid.h/2-H/2+100,2400);else if(team)await scrollTo(t,team.top,2400);
      /* the grid's hover mode starts once its centre is ~50px above the middle of the window; settle exactly there */
      const g=doc().querySelector('#team .team-grid');
      if(g){const r=g.getBoundingClientRect();await scrollTo(t,win().scrollY+(r.top+r.height/2)-(H/2-50),500)}
      await t.say('In the team section, the dot follows your cursor.');
      await t.sleep(900);
      const av=[...doc().querySelectorAll('#team .team-avatar-container')];
      for(const i of [0,2,5].filter(v=>av[v])){
        await t.hover(centre(av[i]),1000,pointAt);
        await t.sleep(1600);
      }
      await t.move({x:1110,y:700},700);clearHover();
      const cta=box('#contact');
      if(cta)await scrollTo(t,cta.top,2200);
      await t.say('Every line on the site came from interviews with the team.');
      await t.sleep(3000);
    }
  };
  ok=true;api.reset();ready();

  /* the visitor takes over with any real click, scroll or key inside the site */
  const takeover=e=>{if(e.isTrusted&&document.querySelector('.ds-cursor.on')){shell.stopTour();clearHover()}};
  ['pointerdown','wheel','keydown','touchstart'].forEach(ev=>doc().addEventListener(ev,takeover,{capture:true,passive:true}));
})();
