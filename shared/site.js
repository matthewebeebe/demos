/* Scripts for bepragmattic.com's own Code blocks, kept here so the blocks themselves hold no <script>
   (Squarespace's editor disables any block with a script and won't preview it).
   Load once in the footer Code Injection, next to hx-host.js:
     <script src="https://matthewebeebe.github.io/demos/shared/site.js" defer></script>
   Each part does nothing on a page without its block. */
(function(){
  if(window.__pmSite)return;window.__pmSite=true;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Home hero: fade the scroll cue out once the visitor scrolls past 100px; bring it back at the top */
  (function(){
    var cue=document.querySelector('.pg-hero__scroll-cue');
    if(!cue)return;
    var threshold=100,ticking=false;
    function update(){
      cue.classList.toggle('pg-hero__scroll-cue--hidden',window.scrollY>threshold);
      ticking=false;
    }
    addEventListener('scroll',function(){if(!ticking){requestAnimationFrame(update);ticking=true}},{passive:true});
    update();
  })();

  /* Rotating quote: the cycling word lifts and fades; the period glides with its right edge.
     Without this script the block shows "product" as plain text, which is how the editor shows it. */
  document.querySelectorAll('.pm-quote').forEach(function(quoteEl){
    var WORDS=['product','usability','design','engagement','retention','brand'];
    var HOLD_MS=1900;  /* how long each word sits before swapping (bigger = slower) */
    var OUT_MS=400;    /* swap-motion speed; matches the CSS durations on .pm-rot__inner */
    var rot=quoteEl.querySelector('.pm-rot'),inner=quoteEl.querySelector('.pm-rot__inner');
    if(!rot||!inner)return;
    var i=0,timer=null,running=false;
    quoteEl.classList.add('pm-quote--js');
    function widthOf(text){
      var prev=inner.textContent,prevT=inner.style.transition;
      inner.style.transition='none';inner.textContent=text;
      var w=Math.ceil(inner.getBoundingClientRect().width);
      inner.textContent=prev;inner.style.transition=prevT;
      return w;
    }
    function setInitialWidth(){rot.style.width=widthOf(WORDS[i])+'px'}
    function step(){
      var next=(i+1)%WORDS.length;
      inner.classList.add('is-out');
      setTimeout(function(){
        inner.textContent=WORDS[next];
        rot.style.width=widthOf(WORDS[next])+'px';
        inner.classList.remove('is-out');inner.classList.add('is-pre');
        requestAnimationFrame(function(){requestAnimationFrame(function(){inner.classList.remove('is-pre')})});
        i=next;
      },reduce?200:OUT_MS);
      timer=setTimeout(step,HOLD_MS);
    }
    function start(){if(running)return;running=true;setInitialWidth();timer=setTimeout(step,HOLD_MS)}
    function stop(){running=false;clearTimeout(timer)}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(setInitialWidth);
    addEventListener('resize',function(){if(!inner.classList.contains('is-out'))setInitialWidth()});
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?start():stop()})},{threshold:0.4}).observe(quoteEl);
    }else start();
  });
})();
