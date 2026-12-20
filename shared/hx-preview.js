/* Preview mode for embedded demos.

   Add ?mode=preview to a demo's address and it becomes a quiet, self-running preview:
   no caption, no controls, one "Open the demo" pill. Clicking anywhere on it opens the full demo,
   in an overlay when the host page runs shared/hx-host.js, otherwise in a new tab.
   The preview pauses while it is scrolled out of view, and stays still for visitors who ask for
   reduced motion.

   Load this first, in the demo's <head>, so it sees clicks before the demo does. Then the demo calls
     HXPreview.hook({ start(){...}, stop(){...}, playing(){ return bool } })
   once its tour can run. In preview mode the demo should not start its own tour; the hook does.
   Demos hide their own caption and controls with  html.hx-preview .their-class {display:none}  */
(function(){
  var on=/[?&]mode=preview(?:&|$)/.test(location.search);
  var calm=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  var label=(/[?&]label=([^&]+)/.exec(location.search)||[])[1];
  label=label?decodeURIComponent(label.replace(/\+/g,' ')):'Open the demo';
  /* ?pill=0: no pill (the page has its own button); clicking the preview still opens it */
  var nopill=/[?&]pill=0(?:&|$)/.test(location.search);
  /* ?go=/page: clicking the preview goes to that page on the host site (a case study, say) instead of
     opening the demo; no pill */
  var go=(/[?&]go=([^&#]+)/.exec(location.search)||[])[1];
  go=go?decodeURIComponent(go):'';
  if(!/^\/(?!\/)/.test(go))go='';
  if(go)nopill=true;
  var api=window.HXPreview={on:on,calm:calm,hook:function(){}};
  /* opened in a host page's overlay: Esc inside the demo closes the overlay */
  if(!on&&parent!==window)addEventListener('keydown',function(e){if(e.key==='Escape'&&!document.fullscreenElement)try{parent.postMessage({type:'hx-esc'},'*')}catch(err){}});
  if(!on)return;
  document.documentElement.classList.add('hx-preview');
  /* a preview is for watching: its tour must never pull the keyboard (or the page's scroll) into it */
  var focus0=HTMLElement.prototype.focus;
  HTMLElement.prototype.focus=function(o){if(btn&&this===btn)return focus0.call(this,o)};

  /* does the page around us run hx-host.js? */
  var host=false;
  addEventListener('message',function(e){if(e.source===parent&&e.data&&e.data.type==='hx-host')host=true});
  if(parent!==window)try{parent.postMessage({type:'hx-hello'},'*')}catch(e){}

  function open(){
    if(go){
      if(host){parent.postMessage({type:'hx-go'},'*');return}
      try{top.location.href=new URL(go,document.referrer||location.href).href}catch(e){}
      return;
    }
    if(host){try{btn.blur()}catch(e){}parent.postMessage({type:'hx-open'},'*');return}
    var u=new URL(location.href);
    u.searchParams.delete('mode');u.searchParams.delete('ink');u.searchParams.delete('label');
    u.searchParams.set('bg','2e2c28');u.hash='';
    try{window.open(u.href,'_blank','noopener')}catch(e){}
  }

  /* the whole preview is one button; its events never reach the demo underneath */
  var btn;
  ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','keydown','keyup','click'].forEach(function(t){
    addEventListener(t,function(e){
      if(!btn||(e.target!==btn&&!btn.contains(e.target)))return;
      e.stopImmediatePropagation();
      if(t==='click')open();
    },{capture:true,passive:t.indexOf('touch')<0?undefined:true});
  });

  var css='html.hx-preview,html.hx-preview body{overflow:hidden}'
   +'.hxp{position:fixed;inset:0;z-index:2147483646;margin:0;padding:0;border:0;background:transparent;cursor:pointer;display:block;width:100%;height:100%;-webkit-tap-highlight-color:transparent}'
   +'.hxp:focus{outline:none}.hxp:focus-visible{outline:3px solid #5b4bd6;outline-offset:-3px}'
   +'.hxp-pill{position:absolute;right:14px;bottom:14px;display:inline-flex;align-items:center;gap:8px;padding:9px 15px 9px 13px;border-radius:999px;background:#f4f2ec;color:#22211e;font:600 14px/18px Inter,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:-.005em;box-shadow:0 2px 6px rgba(0,0,0,.18),0 8px 24px rgba(0,0,0,.16);transition:transform .15s,background .15s}'
   +'.hxp-pill svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}'
   +'.hxp:hover .hxp-pill{background:#fff;transform:translateY(-1px)}'
   /* on a light page (?ink=dark) the pill is dark */
   +'.hxp-dark .hxp-pill{background:#22211e;color:#fff}.hxp-dark:hover .hxp-pill{background:#000}'
   +'@media (max-width:480px){.hxp-pill{right:10px;bottom:10px;font-size:13px;padding:8px 13px 8px 11px}}'
   +'@media (prefers-reduced-motion:reduce){.hxp-pill{transition:none}}';
  function mount(){
    var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    btn=document.createElement('button');btn.className='hxp'+(/[?&]ink=dark(?:&|$)/.test(location.search)?' hxp-dark':'');btn.type='button';btn.setAttribute('aria-label',go?'Read the case study':label);
    btn.innerHTML=nopill?'':'<span class="hxp-pill"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H5v4M15 5h4v4M9 19H5v-4M15 19h4v-4"/></svg>'+label.replace(/[<&]/g,'')+'</span>';
    document.body.appendChild(btn);
    /* a preview is a picture: the prototype under it is inert, so keyboards and screen readers never
       land in its buttons, links or (for Numenor) the framed site's navigation */
    var hush=function(el){if(el!==btn&&el.nodeType===1&&el.tagName!=='SCRIPT'&&el.tagName!=='STYLE'){el.inert=true;el.setAttribute('aria-hidden','true')}};
    Array.prototype.forEach.call(document.body.children,hush);
    new MutationObserver(function(ms){ms.forEach(function(m){Array.prototype.forEach.call(m.addedNodes,hush)})}).observe(document.body,{childList:true});
    /* when the page has its own link or button for this demo (pill=0, or go=), the preview is purely
       decorative: no tab stop, nothing announced. Otherwise it is one button, "Open the demo". */
    if(nopill){btn.tabIndex=-1;btn.setAttribute('aria-hidden','true')}
  }
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);

  /* play only while on screen; never for reduced motion */
  api.hook=function(o){
    if(calm||!o)return;
    var vis=true,held=false;
    var sync=function(){try{if(vis&&!held&&!o.playing())o.start();else if((!vis||held)&&o.playing())o.stop()}catch(e){}};
    /* the host page holds previews still while its overlay is open */
    addEventListener('message',function(e){if(e.source!==parent||!e.data)return;if(e.data.type==='hx-hold'){held=true;sync()}else if(e.data.type==='hx-release'){held=false;sync()}});
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){vis=es[es.length-1].isIntersecting;sync()},{threshold:0.2}).observe(document.documentElement);
    }else sync();
  };
})();
