/* Compa demo: mounts the prototype inside the demo shell and runs its self-running tour. */
(function(){
  const host=document.getElementById('host');
  const app=mountPrototype(Component,document.getElementById('tpl'),host);
  const FIRST={favs:['c0','c4','c5'],pending:[],page:'home',sel:null,ss:null,hover:null,rh:null,cb:null,hf:'all',offer:null,revise:false,panel:false,done:false,menuOpen:false};

  /* keep the address bar in step with the page */
  const slug=n=>n.toLowerCase().replace(/[^a-z]+/g,'-');
  let shell;
  window.onAppUpdate=s=>{
    if(!shell)return;
    const P=[...host.querySelectorAll('h1')];
    let u='trycompa.com/'+(s.page==='role'?'roles':s.page==='history'?'offers':s.page);
    if(s.sel===null&&s.ss!==null&&P[0])u+='/'+slug(P[0].textContent);
    if(s.sel!==null&&P[0])u='trycompa.com/candidates/'+slug(P[0].textContent);
    shell.setUrl(u);
  };

  const byText=(sel,txt)=>[...host.querySelectorAll(sel)].find(e=>e.textContent.trim().indexOf(txt)===0);
  const navBtn=label=>[...host.querySelectorAll('nav button')].find(b=>b.textContent.trim()===label);
  /* the chart's bars: hovering is driven from the cursor's x position so the tooltip follows it */
  const bars=()=>[...host.querySelectorAll('button[aria-label*="win rate"]')];
  const hoverAtX=x=>{
    const b=bars();if(!b.length)return;
    const a=document.getElementById('app').getBoundingClientRect(),k=shell.scale;
    let i=b.findIndex(el=>{const r=el.getBoundingClientRect();return x>=(r.left-a.left)/k&&x<=(r.right-a.left)/k});
    if(i<0)return;
    if(app.state.hover!==i)app.setState({hover:i});
  };
  const barAt=v=>bars().find(el=>el.getAttribute('aria-label').indexOf('$'+v+'K to')===0);

  shell=DemoShell.start({
    width:1280,height:960,url:'trycompa.com/home',
    reset(){app.setState(Object.assign({},FIRST));host.scrollTop=0},
    async tour(t){
      await t.say('Compa helps recruiters make offers candidates accept.');
      await t.sleep(1800);
      await t.say('Open a candidate.');
      await t.click(navBtn('Candidates'),700);
      await t.sleep(500);
      await t.click(byText('[aria-label^="Open Abby Gazzola"]','Abby Gazzola')||host.querySelector('[aria-label^="Open Abby Gazzola"]'),700);
      await t.sleep(400);
      await t.say('Market pay for the role, right where the offer gets made.');
      await t.sleep(2000);
      await t.say('Hover to see how often offers at each level are accepted.');
      const b=bars();
      await t.move(b[4],700);
      await t.hover(b[b.length-6],2600,hoverAtX);
      await t.sleep(700);
      await t.say('Her expectations and your guidelines, on the same scale.');
      app.setState({hover:null});
      const rows=[...host.querySelectorAll('section')].filter(s=>/Expectations/.test(s.textContent)&&/Guidelines/.test(s.textContent));
      const exp=rows[0]&&byText.call(null,'div','Expectations');
      await t.move(exp||{x:900,y:640},900);
      await t.sleep(900);
      await t.move(byText('div','Guidelines')||{x:900,y:720},700);
      await t.sleep(1200);
      await t.say('Where they overlap is the offer most likely to land.');
      await t.hover(barAt(256)||b[19],1200,hoverAtX);
      await t.sleep(2600);
      app.setState({hover:null});
    },
    onTakeover(){}
  });
  window.onAppUpdate(app.state);
})();
