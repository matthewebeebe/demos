/* Host-page helper for the demos. Load it once per site, e.g. in Squarespace's footer Code Injection:
     <script src="https://matthewebeebe.github.io/demos/shared/hx-host.js" defer></script>

   It does three things for embedded demos (iframes with class="hx"):
   1. Height: a demo reports how tall it wants to be; its iframe is set to that height.
   2. Overlay: a demo in preview mode (?mode=preview) asks to open; the full demo opens in an overlay
      on this page. Close with the × button, the Esc key, or a click outside the demo.
   3. Previews with ?go=/page lead to that page on this site instead of opening.
   4. Anything else: any element with data-hx-open="https://…" opens that page in the same overlay
      (optionally titled with data-hx-title). Without this script, a link keeps working as a link. */
(function(){
  if(window.__hxHost)return;window.__hxHost=true;

  var css=''
   +'.hxo{position:fixed;inset:0;z-index:2147483000;background:rgba(24,23,21,.94);opacity:0;transition:opacity .2s ease}'
   +'.hxo.in{opacity:1}'
   +'.hxo-box{position:absolute;top:64px;left:32px;right:32px;bottom:32px}'
   +'.hxo-box iframe{display:block;width:100%;height:100%;border:0;background:transparent}'
   +'.hxo-box.site{max-width:1440px;margin:0 auto;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 24px 60px rgba(0,0,0,.4)}'
   +'.hxo-x{position:absolute;top:14px;right:18px;width:40px;height:40px;border-radius:20px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}'
   +'.hxo-x:hover{border-color:#fff;background:rgba(255,255,255,.08)}'
   +'.hxo-x:focus-visible{outline:2px solid #fff;outline-offset:2px}'
   +'.hxo-x svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}'
   +'html.hxo-lock,html.hxo-lock body{overflow:hidden!important}'
   +'@media (max-width:640px){.hxo-box{top:56px;left:0;right:0;bottom:0}.hxo-box.site{border-radius:0}.hxo-x{top:8px;right:10px}}'
   +'@media (prefers-reduced-motion:reduce){.hxo{transition:none}}';
  var st=document.createElement('style');st.textContent=css;(document.head||document.documentElement).appendChild(st);

  function frames(){return document.querySelectorAll('iframe.hx')}
  function frameOf(win){var fs=frames();for(var i=0;i<fs.length;i++)if(fs[i].contentWindow===win)return fs[i];return null}

  /* the full demo behind a preview: same address without preview mode, on a see-through background */
  function fullUrl(f){
    var u=new URL(f.getAttribute('src'),location.href);
    u.searchParams.delete('mode');u.searchParams.delete('ink');u.searchParams.delete('label');
    u.searchParams.set('bg','none');u.hash='';
    return u.href;
  }

  /* only real web addresses (and a local test server) */
  function ok(u){return /^https:\/\//.test(u||'')||/^http:\/\/localhost[:/]/.test(u||'')}

  var ov=null,back=null;
  function tell(type){var fs=frames();for(var i=0;i<fs.length;i++)try{fs[i].contentWindow.postMessage({type:type},'*')}catch(e){}}
  function close(){
    if(!ov)return;
    tell('hx-release');
    var o=ov;ov=null;
    document.documentElement.classList.remove('hxo-lock');
    removeEventListener('keydown',onKey,true);
    o.classList.remove('in');
    setTimeout(function(){o.remove()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:200);
    if(back&&back.focus)try{back.focus({preventScroll:true})}catch(e){}
  }
  function onKey(e){if(e.key==='Escape'){e.preventDefault();close()}}
  function open(url,title,isSite){
    if(!ok(url))return;
    close();
    back=document.activeElement;
    ov=document.createElement('div');ov.className='hxo';
    ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',title||'Demo');
    var x=document.createElement('button');x.className='hxo-x';x.type='button';x.setAttribute('aria-label','Close');
    x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    var box=document.createElement('div');box.className='hxo-box'+(isSite?' site':'');
    var f=document.createElement('iframe');f.src=url;f.title=title||'Demo';
    f.setAttribute('allow','fullscreen');f.setAttribute('allowfullscreen','');
    box.appendChild(f);ov.appendChild(box);ov.appendChild(x);
    x.onclick=close;
    ov.addEventListener('click',function(e){if(e.target===ov)close()});
    document.body.appendChild(ov);
    tell('hx-hold');
    document.documentElement.classList.add('hxo-lock');
    addEventListener('keydown',onKey,true);
    requestAnimationFrame(function(){ov&&ov.classList.add('in')});
    /* move the keyboard to the overlay (a preview that was just clicked still holds it otherwise) */
    var grab=function(){if(ov&&document.activeElement!==x){try{window.focus();x.focus({preventScroll:true})}catch(e){}}};
    grab();setTimeout(grab,30);setTimeout(grab,250);
    /* after a click inside the demo, Esc there comes back to us as an hx-esc message */
  }

  addEventListener('message',function(e){
    var d=e.data;if(!d||typeof d.type!=='string'||d.type.indexOf('hx-')!==0)return;
    if(d.type==='hx-esc'&&ov){var inOv=ov.querySelector('iframe');if(inOv&&inOv.contentWindow===e.source)close();return}
    var f=frameOf(e.source);if(!f)return;
    if(d.type==='hx-height'&&typeof d.h==='number'){f.style.aspectRatio='auto';f.style.height=Math.round(d.h)+'px'}
    else if(d.type==='hx-hello'){try{e.source.postMessage({type:'hx-host'},'*')}catch(err){}}
    else if(d.type==='hx-open'){open(fullUrl(f),f.getAttribute('title'),false)}
    else if(d.type==='hx-go'){
      /* a preview with ?go=/page leads to that page on this site; the address comes from the frame's own src */
      var g=new URL(f.getAttribute('src'),location.href).searchParams.get('go')||'';
      if(/^\/(?!\/)/.test(g))location.href=g;
    }
  });

  /* tell demos that loaded before this script that the overlay is here */
  function greet(){var fs=frames();for(var i=0;i<fs.length;i++)try{fs[i].contentWindow.postMessage({type:'hx-host'},'*')}catch(e){}}
  greet();document.addEventListener('DOMContentLoaded',greet);addEventListener('load',greet);

  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    /* an ordinary link (a Squarespace button, say) to one of the demos opens in the overlay too */
    var l=e.target&&e.target.closest&&e.target.closest('a[href^="https://matthewebeebe.github.io/demos/"]');
    if(l&&!l.hasAttribute('data-hx-open')&&/\/demos\/[^\/?#]+\/?(?:[?#]|$)/.test(l.href)){
      var u=new URL(l.href);
      u.searchParams.delete('mode');u.searchParams.delete('ink');u.searchParams.delete('label');u.searchParams.delete('pill');
      u.searchParams.set('bg','none');u.hash='';
      e.preventDefault();
      open(u.href,l.getAttribute('aria-label')||l.textContent.trim()||'Demo',false);
      return;
    }
    var a=e.target&&e.target.closest&&e.target.closest('[data-hx-open]');
    if(!a)return;
    var url=a.getAttribute('data-hx-open');
    if(!ok(url))return;
    e.preventDefault();
    open(url,a.getAttribute('data-hx-title')||a.getAttribute('aria-label')||'',!/\/\/matthewebeebe\.github\.io\/demos\//.test(url));
  });
})();
