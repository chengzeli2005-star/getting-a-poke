"use strict";
/* 第 5 幕：打针。直接接第 4 幕，用同样的位置。
   左边是护士、小人和大人，右边的大板子是孩子选的方法。针很小，不放大；选了不看，针就不出现，只看到护士的手轻轻放在手臂上 */
const WORK = { z:1, x:-320, y:0 }, PANEL = { x:668, y:96, w:520, h:584 }, MID = [PANEL.x+PANEL.w/2, PANEL.y+PANEL.h/2];
const NEEDLE = tool(`<g stroke-linecap="round"><path d="M28 0H46" stroke="#6d7d85" stroke-width="3"/><path d="M-30-9V9M-28 0H-10" stroke="${INK}" stroke-width="6"/>${sh("M-12-8.500H28V8.500H-12Z","#eef6f8",{w:2.4})}</g>`,[14,-2],[9,0],[60,-2]);
const PATCH = tool(`<g transform="rotate(2)">${BANDAID}</g>`,[23,-6],[4,0],[23,-6]); // 创可贴：手指捏着一头，贴上去的时候和手臂上的一样斜
const BAREHAND = { hold:"", tip:[26,-6] }; // 选了不看：不画针，只看到护士的手

const BESIDE_KID = 818; // 打针时大人站的位置，手够得到小人的肩膀
const SPYCARD = `${sh(hand4(-62,-46,124,92,10),"#fffaf0",{edge:.05})}${sh("M-53-37H53V37H-53Z","#d6eaf1",{w:2,edge:0,in:`<path d="M-54 6Q-20-10 8 4T54 0V38H-54Z" fill="#b9d79b"/>`})}${pt("M-26-28C-11-28-11-4-26-4C-41-4-41-28-26-28Z","#dc5a4a",2)}${pt("M26-29L29-21L37-20L31-14L33-6L26-10L19-6L21-14L15-20L23-21Z","#f5c451",2)}${pt("M6 20C10 8 32 8 37 20C32 32 10 32 6 20Z","#5f93d0",2)}`;

const act5 = {
  /* 孩子做了几次。need：等孩子再做一次；一直没做也没关系，过一会儿照常往下走，屏幕上不显示时间 */
  n:0, wake:null,
  did(){ this.n++; if(this.wake) this.wake(); },
  async prompt(lines, ms=9000){ const goal = this.n+1; await sayAll(lines); if(this.n>=goal) return;
    await guard(new Promise(res => { this.wake = () => { if(this.n>=goal) res(true); }; timers.push({ left:ms, res:() => res(false) }); })); this.wake = null; },
  see:() => kid.look==="look",
  needle(){ return this.see() ? NEEDLE : BAREHAND; },
  hand(gap){ return minus(act4.toN(SPOT),plus(this.needle().tip,[gap,0])); }, // 针尖（或手指）离打针的地方还有多远
  nurse(p){ act4.nurse({ reach:p, ...this.needle() }); },
  move(a,b,ms){ return anim(ms, k => this.nurse(a.map((v,i) => lerp(v,b[i],k)))); },
  ready(){ kid.feel = kid.feel||"scared"; kid.way = kid.way||"ball"; kid.look = kid.look||"look"; const t = this.see() ? -1 : 1; act4.ready({ gaze:t, turn:t*.8 }); },

  shoulder(){ return act4.toA([54,-206]); },
  async comfort(on){ const r = [-72,-234], p = this.shoulder(); await anim(700, k => act4.big({ hL:mix2(r,p,on?k:1-k,16) })); if(!on) act4.big(); },
  /* 大人从口袋里拿出东西，递给小人（或者自己拿着给小人看） */
  async offer(item, to){ const p = this.shoulder(), pocket = [-44,-226]; await anim(550, k => act4.big({ hL:mix2(p,pocket,k), gaze:-.3 })); await wait(200); await anim(850, k => act4.big({ hL:mix2(pocket,to,k,18), itemL:item, gaze:-.8 })); await wait(150); },

  /* 8. 开始的信号 */
  async signal(){
    this.ready(); await wait(300);
    // 大人走近一点，一只手轻轻搭在小人肩上
    await act4.bigGo(BESIDE_KID); await this.comfort(true); await wait(200);
    await act4.fetch(this.see()?NEEDLE:{ hold:"", item:"" }); await act4.near(true,{ reach:[72,-300], ...this.needle() }); await wait(200); await sayAll(ACT5.start); await wait(300);
  },

  /* 9. 孩子做方法，护士同时打针：做完第 1 次，护士的手过来；第 2 次以后打；第 3 次以后打完 */
  async method(){
    this.ready(); if(!act4.ax){ act4.ax = BESIDE_KID; act4.big({ hL:this.shoulder() }); act4.nx = NEAR.nurse+42; this.nurse([72,-300]); } this.n = 0; clearWords(); bubbleLift = 0;
    // 先把要用的东西准备好
    if(kid.way==="ball"){ const hand = act4.toA(BALL.at); await this.offer(ballArt(24),hand); act4.kidNow({ ball:0 }); act4.big({ hL:hand }); await wait(150); await anim(600, k => act4.big({ hL:mix2(hand,this.shoulder(),k,10) })); }
    else if(kid.way==="bubbles") await this.offer(at(-4,-62,.6,wandArt),act4.toA([104,-226]));
    else await this.offer(`<g transform="translate(-6 -44) scale(.5)">${SPYCARD}</g>`,act4.toA([98,-212]));
    if(kid.way!=="ball") act4.kidNow({ gaze:.9 });
    const frame5 = hand4(PANEL.x,PANEL.y,PANEL.w,PANEL.h,38);
    add(`<clipPath id="pc"><path d="${frame5}"/></clipPath><g id="panel"><path d="${frame5}" fill="#fffaf0"/><g id="play" clip-path="url(#pc)"></g><path d="${frame5}" fill="none" stroke="${INK}" stroke-width="3.500" pointer-events="none"/></g>`).id = "board5"; const slide = $("#board5"); slide.setAttribute("transform","translate(900 0)");
    anim(1100, k => { act4.view({ z:1, x:WORK.x*k, y:0 }); slide.setAttribute("transform",`translate(${900*(1-k)} 0)`); }).then(() => slide.removeAttribute("transform")); // 画面平着让开，板子从旁边进来
    await wait(300); const rest = [72,-300]; let chain = Promise.resolve(); const then = f => { chain = chain.then(f); };
    await this[kid.way]({
      near:() => then(() => this.move(rest,this.hand(26),1800)),
      poke:() => then(async () => { await wait(300); await this.move(this.hand(26),this.hand(-6),700); await wait(1500); }),
      out:() => then(async () => { await this.move(this.hand(-6),this.hand(40),700); await this.move(this.hand(40),rest,900); await act4.near(false,{ reach:rest, ...this.needle() }); await act4.putBack(this.see()?NEEDLE:{ hold:"", item:"" }); }) }); // 针打完就放回小推车
    await chain; await wait(900); this.stop();
  },
  stop(){ const a = $("#smallair"); if(a) anim(800, k => a.setAttribute("opacity",1-k)).then(() => a.remove()); /* 诊室里的小泡泡慢慢淡掉 */ tickers.clear(); tapRes = null; stage.onpointerdown = stage.onpointerup = stage.onpointercancel = null; },
  /* 捏球：点到哪里，哪里就凹下去 */
  async ball(go){
    const R = 172, [cx,cy] = [MID[0],MID[1]-6]; let p = null, depth = 0, target = 0, wob = 0, vt = 0, last = -1e9, shown = 0;
    $("#play").innerHTML = `<rect x="600" y="0" width="700" height="800" fill="#ece6f2"/>${grain("M600 0H1300V800H600Z",.45)}<ellipse cx="${cx}" cy="${cy+R+34}" rx="150" ry="17" fill="#4b3f6e" fill-opacity=".2"/><defs><radialGradient id="dg"><stop offset="0" stop-color="#4b3f8e"/><stop offset=".65" stop-color="#5f51a8" stop-opacity=".8"/><stop offset="1" stop-color="#7b6cc4" stop-opacity="0"/></radialGradient></defs><clipPath id="bc"><use href="#bp"/></clipPath>
      <g data-tap="ball" role="button" tabindex="0" aria-label="Ball"><path id="bp" fill="#8a7ccc" stroke="${INK}" stroke-width="4"/><use href="#bp" clip-path="url(#bc)" style="fill:none;stroke:#3b2418;stroke-opacity:.14;stroke-width:44"/><ellipse cx="${cx-58}" cy="${cy-76}" rx="46" ry="25" fill="#bdb2ea" transform="rotate(-28 ${cx-58} ${cy-76})"/><g clip-path="url(#bc)"><ellipse id="dent" fill="url(#dg)"/>${grain("M600 0H1300V800H600Z",.6)}</g></g>${dots(cx,cy,R+36,`id="bh" pointer-events="none"`)}`;
    const shape = () => { let d = ""; const a0 = p ? Math.atan2(p.y,p.x) : 0, edge = p ? Math.hypot(p.x,p.y)/R : 0;
      for(let i=0;i<72;i++){ const a = i/72*Math.PI*2; let da = Math.abs(a-((a0+Math.PI*2)%(Math.PI*2))); da = Math.min(da,Math.PI*2-da);
        const r = R*(1+.05*depth+wob*.03)-depth*72*edge*edge*Math.exp(-da*da*3.4); d += (i?"L":"M")+(cx+Math.cos(a)*r).toFixed(1)+" "+(cy+Math.sin(a)*r*(1-.04*depth)).toFixed(1); }
      $("#bp").setAttribute("d",d+"Z"); const e = $("#dent"); if(p){ e.setAttribute("cx",cx+p.x*.93); e.setAttribute("cy",cy+p.y*.93); } e.setAttribute("rx",76*depth); e.setAttribute("ry",68*depth); };
    shape();
    tickers.add(dt => { depth += (target-depth)*Math.min(1,dt/90); vt = Math.max(0,vt-dt); wob = vt ? Math.sin(vt/45)*vt/420 : 0; shape(); if(Math.abs(depth-shown)>.06){ shown = depth; act4.kidNow({ ball:depth }); } }); // 小人手里的球一起变扁
    const press = q => { const k = Math.min(1,R/(Math.hypot(q.x,q.y)||1)); p = { x:q.x*k, y:q.y*k }; target = 1; const h = $("#bh"); if(h) h.remove(); tone(210,150,.22,.045); };
    const release = () => { if(!target) return; target = 0; vt = 420; tone(150,230,.25,.035); this.did(); };
    stage.onpointerdown = e => { if(paused) return; const q = spot(e); q.x -= cx; q.y -= cy; if(Math.hypot(q.x,q.y)>R+30) return; last = performance.now(); press(q); };
    stage.onpointerup = stage.onpointercancel = () => { if(target) last = performance.now(); release(); };
    if(this.off) this.off.abort();
    addEventListener("pointerup", () => { if(target) release(); }, { once:false, signal:(this.off = new AbortController()).signal });
    (async () => { while(await tapped()==="ball") if(performance.now()-last>700){ press({ x:0, y:20 }); await wait(450); release(); } })(); // 用键盘的时候
    const L = ACT5.ball; await sayAll(L.intro); await this.prompt(L.one); go.near(); await wait(600);
    await this.prompt(L.again); go.poke(); await wait(300); await sayAll(ACT5.still); await this.prompt(L.again); go.out(); await wait(900); target = 0; this.off.abort();
  },

  /* 吹泡泡：大人的手拿着泡泡棒，点一下，泡泡慢慢飘出来，再慢慢淡掉 */
  async bubbles(go){
    const wx = MID[0]-60, wy = MID[1]-70; let list = [], puff = 0;
    let small = []; const sky = document.createElementNS("http://www.w3.org/2000/svg","g"); sky.id = "smallair"; $("#world").append(sky);
    $("#play").innerHTML = `<rect x="600" y="0" width="700" height="800" fill="#dcedf0"/>${grain("M600 0H1300V800H600Z",.45)}<g data-tap="wand" role="button" tabindex="0" aria-label="Bubble wand"><rect x="${wx-150}" y="${wy-150}" width="300" height="470" fill="transparent"/><g transform="translate(${wx} ${wy})">${ln("M0 96V326",31,INK,.95)}${ln("M0 96V326",24,"#e8855c",1)}<circle id="film" r="80" fill="#c4e6f0" fill-opacity=".6"/><circle r="86" fill="none" stroke="${INK}" stroke-width="29" stroke-opacity=".95"/><circle r="86" fill="none" stroke="#e8855c" stroke-width="22"/><path d="M-72-52Q-42-86 4-88" stroke="#fbd3bd" stroke-width="6" fill="none" stroke-linecap="round"/>${armBit(soften([[-330,470],[-170,380],[-44,274]]),104,74,ADULT.shirt,1)}${armBit([[-80,303],[-42,273]],84,78,tone2(ADULT.shirt,-.18),1)}<g transform="translate(-34 266) scale(2.5)">${handArt([0,0],-.62,17,LOOKS.caregiver.skin,0,-1)}</g></g></g>
      ${dots(wx,wy,128,`id="wh" pointer-events="none"`)}`;
    const air = add(""); air.setAttribute("pointer-events","none");
    tickers.add(dt => {
      if(puff>0){ const before = Math.ceil(puff/190); puff -= dt; if(Math.ceil(puff/190)<before && list.length<34) list.push({ x:wx+20+Math.random()*50, y:wy+(Math.random()-.5)*80, r:17+Math.random()*32, age:0, life:5600+Math.random()*2800, vx:(Math.random()-.62)*.14, vy:-.012-Math.random()*.035, ph:Math.random()*6 }); if(puff<=0) act4.kidNow({ mood:kid.feel }); }
      // 诊室里也飘出几个小泡泡
      if(puff>0 && small.length<9 && Math.random()<dt/170) small.push({ x:738, y:384, r:5+Math.random()*7, age:0, vx:-.012+Math.random()*.02, vy:-.04-Math.random()*.045 }); small = small.filter(b => (b.age += dt)<3600); sky.innerHTML = small.map(b => `<g opacity="${Math.min(1,(3600-b.age)/1200).toFixed(2)}">${bub((b.x+b.vx*b.age).toFixed(1),(b.y+b.vy*b.age+Math.sin(b.age/500)*5).toFixed(1),b.r.toFixed(1))}</g>`).join("");
      list = list.filter(b => (b.age += dt)<b.life);
      air.innerHTML = list.map(b => { b.x += b.vx*dt; b.y += b.vy*dt+Math.sin(b.age/600+b.ph)*.35; return `<g opacity="${Math.min(1,(b.life-b.age)/1600).toFixed(2)}">${bub(b.x.toFixed(1),b.y.toFixed(1),(b.r*Math.min(1,.3+b.age/500)).toFixed(1))}</g>`; }).join(""); });
    (async () => { while(await tapped()==="wand"){ const h = $("#wh"); if(h) h.remove(); if(puff<=300){ puff = 1700; act4.kidNow({ mood:"blow" }); tone(320,420,.7,.02); this.did(); } } })();
    const L = ACT5.bubbles; await sayAll(L.intro); await this.prompt(L.one); go.near(); await wait(1800);
    await this.prompt(L.again); go.poke(); await wait(900); await sayAll(ACT5.still); await this.prompt(L.last); go.out(); await wait(2400); act4.kidNow({ mood:kid.feel });
  },

  /* 每次随机：天上 2 样、水里 1 样、草地上 2 样，颜色都不重复；再从里面选 3 样来问，有时问颜色，有时问名字 */
  spyLast:"",
  spyGame(){
    const mix = a => a.map(v => [Math.random(),v]).sort((p,q) => p[0]-q[0]).map(p => p[1]), item = id => SPY.find(x => x.id===id), an = w => (/^[aeiou]/.test(w) ? "an " : "a ")+w;
    for(;;){
      const sky = mix(["balloon","star","bird","butterfly"]).slice(0,2), pond = mix(["fish","duck","frog"])[0], land = mix(["dog","flower","apple","pumpkin"]).slice(0,2), ids = [...sky,pond,...land];
      if(new Set(ids.map(id => item(id).c)).size<5) continue; // 颜色重复就重新选，不然“找红色的”会有两个答案
      const goals = mix(ids).slice(0,3), key = goals.join(); if(goals.some(id => this.spyLast.split(",")[0]===id)) continue; this.spyLast = key; // 上一次的第一题，这次不再问
      const flip = Math.random()<.5, X = x => flip ? 520-x : x, spots = [[118,132],[392,118],[400,462],[262,300],[108,462]], kinds = mix(["color","name",Math.random()<.5?"color":"name"]);
      return { flip, items:ids.map((id,i) => ({ ...item(id), at:[X(spots[i][0]),spots[i][1]] })), goals:goals.map((id,i) => [id, kinds[i]==="color" ? "something "+item(id).c : an(item(id).n)]) };
    }
  },
  /* I Spy：点到别的也没关系，说出它是什么，再继续找 */
  async spy(go){
    const game = this.spyGame(), goals = game.goals;
    $("#play").innerHTML = `<g transform="translate(${PANEL.x} ${PANEL.y})"><rect width="520" height="584" fill="#d6eaf1"/>${grain("M0 0H520V584H0Z",.45)}${pt("M-20 250Q130 180 270 232T540 214V610H-20Z","#bcd99f")}${ln([...Array(26)].map((_,i)=>`M${14+(i*83)%500} ${282+(i*61)%290}l4-12M${22+(i*83)%500} ${282+(i*61)%290}l0-13`).join(""),2,"#6f9a5e",.5)}${at(game.flip?118:402,474,1,pt("M-114 0C-112-88 112-88 114 0C112 88-112 88-114 0Z","#c4e2ee")+ln("M-70-30q12-8 24 0t24 0M20 40q12-8 24 0t24 0M-40 46q10-7 20 0",3,"#fff",.8))}${game.items.map(i => `<g data-tap="${i.id}" role="button" tabindex="0" aria-label="${i.c} ${i.n}" transform="translate(${i.at})"><circle r="94" fill="transparent"/><g id="it-${i.id}">${wc(i.art)}</g><path id="ok-${i.id}" d="${disc(0,0,86)}" fill="none" stroke="#2f7f79" stroke-width="8" opacity="0"/></g>`).join("")}</g>`;
    const L = ACT5.spy, steps = [go.near,go.poke,go.out];
    const wiggle = id => { const e = $("#it-"+id); return anim(900, k => e.setAttribute("transform",`rotate(${Math.sin(k*Math.PI*4)*8}) scale(${1+.08*Math.sin(k*Math.PI)})`)); };
    await sayAll(L.intro);
    for(const [i,[id,what]] of goals.entries()){
      let lines = [[V,L.ask(what)]]; if(i) lines = [[V,L.next(what)]];
      for(let quiet=0;;){
        let over = false; const talk = sayAll(lines);
        const got = await guard(Promise.race([tapped(), (async () => { await talk; await wait(quiet ? 9000 : 11000); return over ? NEVER : null; })()])); over = true;
        if(!got){ if(quiet++ || i===2) break; lines = [[V,L.ask(what)]]; continue; } // 没有点：再问一次，还没点就继续往下走
        replayId++; hush(); const it = SPY.find(x => x.id===got); wiggle(got); tone(440,got===id?590:470,.3,.04);
        if(got===id){ $("#ok-"+id).setAttribute("opacity",1); await sayAll([[V,L.found(it.c,it.n)]]); break; }
        await sayAll([[V,L.other(it.c,it.n)]]); lines = [[V,L.ask(what)]];
      }
      steps[i](); if(i===1){ await wait(300); await sayAll(ACT5.still); }
    }
  },

  /* 10. 打完了：针先离开，护士说完再贴创可贴。小人的反应跟着第 4 幕选的感受 */
  async done(){
    this.ready(); const p = $("#board5"); if(!act4.ax) act4.ax = BESIDE_KID;
    act4.kidNow({ mood:kid.feel, gaze:-.5, turn:0, clean:0 }); act4.nurse();
    if(p){ [...stage.children].slice(1).forEach(e => { if(e!==p) e.remove(); }); await anim(900, k => { act4.view({ z:1, x:WORK.x*(1-k), y:0 }); p.setAttribute("transform",`translate(${900*k} 0)`); }); p.remove(); } act4.view(NEAR); bubbleMax = 205; bubbleLift = 62;
    let crying = kid.feel==="scared"; if(crying){ let t = 0; tickers.add(dt => { t += dt/2600; act4.kidNow({ tears:t }); }); }
    // 大人把球或泡泡棒收好，手放回小人肩上
    (async () => { const pocket = [-44,-226], hand = act4.toA(BALL.at), ball = act4.s.ball!=null, item = ball ? ballArt(24) : kid.way==="bubbles" ? at(-4,-62,.6,wandArt) : `<g transform="translate(-6 -44) scale(.5)">${SPYCARD}</g>`, from = ball ? hand : act4.toA(kid.way==="bubbles"?[104,-226]:[98,-212]);
      if(ball){ await anim(600, k => act4.big({ hL:mix2(this.shoulder(),hand,k,10) })); act4.kidNow({ ball:null }); } await anim(750, k => act4.big({ hL:mix2(from,pocket,k), itemL:item, gaze:-.3 })); await wait(150); await anim(650, k => act4.big({ hL:mix2(pocket,this.shoulder(),k,14) })); })();
    await wait(900); await sayAll(ACT5.done); await wait(200); await this.patch(); await wait(300);
  },
  /* 贴创可贴 */
  async patch(){
    await act4.fetch(PATCH); const rest = [72,-300]; await act4.near(true,{ reach:rest, ...PATCH });
    // 捏着创可贴的一头，对准，贴上去；再用手指轻轻按两下，贴牢；手拿开
    const P = act4.toN(SPOT), on = minus(P,PATCH.tip), press = minus(P,[17,-9]), off = minus(P,[34,-6]);
    await anim(1300, k => act4.nurse({ reach:mix2(rest,on,k), ...PATCH })); await wait(250); act4.kidNow({ band:true }); tone(300,340,.2,.02);
    await anim(300, k => act4.nurse({ reach:mix2(on,off,k), hold:"" })); await anim(1300, k => act4.nurse({ reach:mix2(off,press,Math.abs(Math.sin(k*Math.PI*2))), hold:"" }));
    await anim(800, k => act4.nurse({ reach:mix2(off,[72,-250],k), hold:"" })); await act4.near(false,{ reach:[72,-250], hold:"" }); act4.nurse();
  },

  /* 11. 认可感受 */
  async feelings(){ this.ready(); act4.kidNow({ band:true, turn:0, gaze:-.6 }); act4.nurse({ reach:null }); await wait(300); bubbleMax = 205; await sayAll(ACT5.feelings); await wait(1800); act4.kidNow({ gaze:.7 }); await wait(1500); tickers.clear(); act4.kidNow({ tears:null }); await wait(400); if(act4.ax){ await this.comfort(false); await act4.bigGo(NEAR.right); act4.ax = null; } await wait(300); },
};
