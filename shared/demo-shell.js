/* Demo shell for desktop web-app demos.
   Usage, in a demo page that has <div id="app"> with the app markup inside:

     DemoShell.start({
       width:1280, height:800,                 // app size in px, without the browser bar
       url:'trycompa.com/candidates',          // shown in the address bar (update with shell.setUrl)
       reset(){...},                           // put the app back in its first state
       async tour(t){ await t.say('…'); await t.click(el); … }   // the self-running walkthrough, loops
     });

   Tour helpers (all awaitable; they stop cleanly when the visitor takes over):
     t.say(text)            caption headline
     t.sleep(ms)
     t.move(target, ms)     glide the cursor to an element (its centre) or {x,y} in app pixels
     t.click(target)        move there, press, and call .click()
     t.drag(fromTarget, toXY, ms, onMove)   press, glide, release; onMove(x,y) called along the way
     t.hover(target, ms, onMove)            glide while calling onMove(x,y), without pressing
     t.pos(target)          {x,y} centre of an element in app pixels
*/
(function(){
  const q=location.search;
  const bg=(/[?&]bg=([0-9a-fA-F]{6}|none|transparent)(?:&|$)/.exec(q)||[])[1];
  if(bg)document.documentElement.style.setProperty('--bg',/^[0-9a-f]{6}$/i.test(bg)?'#'+bg:'transparent');
  if(/[?&]ink=dark(?:&|$)/.test(q))document.documentElement.classList.add('inkdark');

  const ICON={
    replay:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg>',
    stop:'<svg viewBox="0 0 24 24"><rect class="fill" x="7" y="7" width="10" height="10" rx="1.5"/></svg>',
    play:'<svg viewBox="0 0 24 24"><path class="fill" d="M8 5.5v13l11-6.5z"/></svg>',
    fs:'<svg viewBox="0 0 24 24"><path d="M9 5H5v4M15 5h4v4M9 19H5v-4M15 19h4v-4"/></svg>',
    cursor:'<svg viewBox="0 0 24 24"><path d="M5 3l14 8.2-6.3 1.3 3.8 7.1-2.6 1.4-3.8-7.2L5 18z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>'
  };
  const HINT_TOUR='Self-running demo. Click anywhere to try it yourself.';
  const HINT_YOU='Press play to watch the tour again.';

  window.DemoShell={start(cfg){
    const app=document.getElementById('app');
    const W=cfg.width,H=cfg.height,CH=44,FH=H+CH;
    document.body.insertAdjacentHTML('afterbegin',`
      <div class="ds-root"><div class="ds-stagewrap"><div class="ds-stage" style="width:${W}px;height:${FH}px">
        <div class="ds-win"><div class="ds-chrome"><div class="ds-dots"><i></i><i></i><i></i></div><div class="ds-url" id="ds-url"></div></div></div>
      </div></div>
      <div class="ds-bar"><div class="ds-cap"><div class="ds-t" role="status" id="ds-t"></div><div class="ds-h" id="ds-h"></div></div>
        <div class="ds-ctl"><button id="ds-replay" aria-label="Replay the tour">${ICON.replay}</button><button id="ds-toggle" aria-label="Stop the tour">${ICON.stop}</button><button id="ds-fs" aria-label="View full screen">${ICON.fs}</button></div></div></div>`);
    const $=id=>document.getElementById(id);
    const wrap=document.querySelector('.ds-stagewrap'),stage=document.querySelector('.ds-stage'),win=document.querySelector('.ds-win');
    app.classList.add('ds-app');win.appendChild(app);
    const cur=document.createElement('div');cur.className='ds-cursor';cur.innerHTML=ICON.cursor+'<span class="ring"></span>';app.appendChild(cur);
    const setUrl=u=>{const i=u.indexOf('/');$('ds-url').innerHTML='<span>'+(i<0?'<b>'+u+'</b>':'<b>'+u.slice(0,i)+'</b>'+u.slice(i))+'</span>'};
    setUrl(cfg.url||'');

    /* scale the window to fit. Two layouts: caption under the window, or, when the space is wide enough
       that the window comes out larger that way, caption and buttons beside it at the bottom right */
    let k=1;
    const root=document.querySelector('.ds-root'),barEl=document.querySelector('.ds-bar');
    const BARH=72,GAP=28;
    const fit=()=>{
      const preview=document.documentElement.classList.contains('ds-preview');
      const wasSide=root.classList.contains('ds-side');
      const w=wrap.clientWidth,total=wrap.clientHeight+(wasSide||preview?0:barEl.offsetHeight);
      /* a short, wide space (a phone held sideways) also puts the caption beside the window, in a compact size */
      const short=total<440,GAPS=short?16:GAP;
      let barW=Math.round(Math.min(300,Math.max(short?150:190,w*0.17)));
      /* when the window is limited by height, the caption takes the spare width (up to its maximum) */
      if(short)barW=Math.round(Math.min(260,Math.max(barW,w-W*total/FH-GAPS-8)));
      const kStack=Math.min(w/W,(total-(preview?0:BARH))/FH),kSide=Math.min((w-barW-GAPS)/W,total/FH);
      const side=!preview&&(w>=820||(short&&w>=480))&&kSide>kStack;
      if(side!==wasSide){root.classList.toggle('ds-side',side)}
      root.classList.toggle('ds-short',side&&short);
      const h=side||preview?total:wrap.clientHeight;
      k=side?kSide:Math.min(w/W,h/FH);
      let x=(w-W*k)/2;const y=(h-FH*k)/2;
      if(side){
        /* window centred when the caption fits in the margin beside it, otherwise the pair is centred */
        if(x<barW+GAPS)x=(w-barW-GAPS-W*k)/2;
        barEl.style.width=barW+'px';
        barEl.style.left=(wrap.offsetLeft+x+W*k+GAPS)+'px';
        barEl.style.bottom=(root.clientHeight-wrap.offsetTop-h+y+(short?2:Math.round(26*Math.min(1,k*1.4))))+'px';
      }else{barEl.style.width=barEl.style.left=barEl.style.bottom=''}
      stage.style.transform=`translate(${x}px,${y}px) scale(${k})`;
      report();
    };
    /* tell a host page (with the hx-height listener) how tall to be: the window at full width plus the caption bar */
    let lastH=0;
    const report=()=>{
      if(document.fullscreenElement||parent===window)return;
      const bar=document.querySelector('.ds-bar');
      const h=Math.ceil(innerWidth*FH/W+bar.offsetHeight+4);
      if(Math.abs(h-lastH)>1){lastH=h;parent.postMessage({type:'hx-height',h:h},'*')}
    };
    new ResizeObserver(fit).observe(wrap);new ResizeObserver(fit).observe(root);addEventListener('resize',fit);

    /* tour runner */
    let run=0,touring=false,cx=W*0.6,cy=H*0.7;
    const say=(t,h)=>{$('ds-t').textContent=t;$('ds-h').textContent=h};
    const setToggle=()=>{$('ds-toggle').innerHTML=touring?ICON.stop:ICON.play;$('ds-toggle').setAttribute('aria-label',touring?'Stop the tour':'Play the tour')};
    const place=(x,y)=>{cx=x;cy=y;cur.style.transform=`translate(${x-3}px,${y-2}px)`};
    place(cx,cy);
    const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
    function makeT(id){
      const alive=()=>{if(id!==run)throw 'stopped'};
      const sleep=ms=>new Promise(r=>setTimeout(r,ms)).then(alive);
      const pos=t=>{
        if(!t)return{x:cx,y:cy};
        if(typeof t.x==='number')return t;
        const el=typeof t==='string'?app.querySelector(t):t;if(!el)return{x:cx,y:cy};
        const a=app.getBoundingClientRect(),r=el.getBoundingClientRect();
        return{x:(r.left+r.width/2-a.left)/k,y:(r.top+r.height/2-a.top)/k};
      };
      const glide=async(to,ms,onMove)=>{
        const p=pos(to),x0=cx,y0=cy,steps=reduce?1:Math.max(1,Math.round(ms/16));
        for(let i=1;i<=steps;i++){
          const e=i/steps,s=e<.5?2*e*e:1-Math.pow(-2*e+2,2)/2;
          place(x0+(p.x-x0)*s,y0+(p.y-y0)*s);onMove&&onMove(cx,cy);
          await sleep(16);
        }
      };
      return{
        say:async t=>{alive();say(t,HINT_TOUR)},
        sleep,pos,
        move:(t,ms=600)=>glide(t,ms),
        hover:(t,ms=900,onMove)=>glide(t,ms,onMove),
        click:async(t,ms=600)=>{
          const el=typeof t==='string'?app.querySelector(t):t;
          await glide(t,ms);cur.classList.remove('click');void cur.offsetWidth;cur.classList.add('click');
          await sleep(160);alive();el&&el.click&&el.click();await sleep(220);
        },
        drag:async(from,to,ms=900,onMove)=>{
          await glide(from,450);cur.classList.remove('click');void cur.offsetWidth;cur.classList.add('click');
          await sleep(140);await glide(to,ms,onMove);await sleep(120);
        }
      };
    }
    async function tour(){
      const id=++run;touring=true;setToggle();cur.classList.add('on');
      try{
        for(;;){cfg.reset&&cfg.reset();await cfg.tour(makeT(id));await new Promise(r=>setTimeout(r,1400));if(id!==run)return}
      }catch(e){if(e!=='stopped')console.error(e)}
    }
    function stopTour(msg){
      run++;touring=false;setToggle();cur.classList.remove('on');
      say(msg||'You’re driving.',HINT_YOU);
    }
    /* the visitor takes over on any real press or key inside the window */
    win.addEventListener('pointerdown',e=>{if(e.isTrusted&&touring){stopTour();if(cfg.onTakeover)cfg.onTakeover()}},true);
    addEventListener('keydown',e=>{if(e.isTrusted&&touring&&!['Tab','Shift'].includes(e.key))stopTour()},true);
    $('ds-replay').onclick=()=>tour();
    $('ds-toggle').onclick=()=>touring?stopTour('Tour stopped.'):tour();
    $('ds-fs').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};
    document.addEventListener('fullscreenchange',()=>{$('ds-fs').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'View full screen');fit()});

    fit();
    const HX=window.HXPreview;
    if(HX&&HX.on){
      /* preview: no caption or controls; hx-preview.js starts and pauses the tour */
      document.documentElement.classList.add('ds-preview');fit();
      cfg.reset&&cfg.reset();
      HX.hook({start:()=>tour(),stop:()=>{run++;touring=false;cur.classList.remove('on')},playing:()=>touring});
    }
    else if(/#try$/.test(location.hash)){cfg.reset&&cfg.reset();stopTour()}else tour();
    return{setUrl,stopTour,tour,get scale(){return k}};
  }};
})();
