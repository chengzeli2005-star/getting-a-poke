"use strict";
/* 第 6 幕：打完以后。前面还在诊室，位置和第 5 幕最后一样；然后回家；最后是给家长的小卡片。
   kid.after：打完以后的感受；kid.next：下次真的打针想试的方法 */
const act6 = {
  /* 如果是单独打开某一步，先把诊室摆好 */
  ready(){ if($("#things")) return; kid.feel = kid.feel||"okay"; act4.s = { mood:kid.after||kid.feel, gaze:.7, sleeve:1, band:true }; act4.set(); act4.nurse({ reach:null }); act4.kidNow(); },
  /* 一连串动作：每一步是 [多久, 做到多少(0 到 1)]。back：从最后一步倒着做回来 */
  async inOrder(steps, back){ for(const [ms,f] of back?[...steps].reverse():steps){ await anim(ms, k => f(back?1-k:k)); await wait(200); } },
  /* 书放在玩具的另一边，小人够不到：大人拿起来，走近一步，在胸前的高度递过去；小人接住，大人再松手。back：小人递给大人，大人放回床上 */
  async passBook(back){
    const S = ROOM.s, FAR = NEAR.right, CLOSE = 872, B = act4.spots().book, M = [74,-178], OUT = [186,-168], EDGE = [36,6], lap = [34,-116], g = grab("book",1,0), who = LOOKS.caregiver.id; // M：在哪里交接；OUT：书靠在玩具后面，先往外抽出来；EDGE：大人的手在书的边上
    const mine = ([x,y],at) => [(at+x*S-ROOM.bed)/S,(ROOM.y+y*S-ROOM.sitY)/S], rest = at => mine([-72,-234],at); // 大人身上的位置 → 从小人那边看
    const big = (hand,at,walk) => { act4.ax = at; act4.big({ hL:act4.toA(hand), ...(walk>0&&walk<1 ? { step:walk*Math.PI+.001, yaw:-24 } : {}) }); };
    const held = () => { const v = NOW[who].v; return minus(mine([v[6],v[7]],act4.ax||FAR),EDGE); }; // 书跟着大人的手
    $("#K").before($("#A"));
    await this.inOrder([
      [750, k => { act4.things(["toy","book"]); big(mix2(rest(FAR),plus(B,EDGE),k,6),FAR); act4.kidNow({ bare:true, noToy:false, bookAt:null, gripR:null, hR:lap, gaze:.8*Math.min(1,k*2) }); }],
      [1300, k => { const w = clamp(k/.6,0,1), free = k>.27; big(plus(through([B,OUT,[146,-200],[108,-194],M],k),EDGE),lerp(FAR,CLOSE,w),w); act4.things(free?["toy"]:["toy","book"],free?null:held()); act4.kidNow({ bare:true, noToy:false, gripR:null, bookAt:free?held:null, gaze:.8, hR:mix2(lap,minus(M,g),ramp(k,.4,.95),4) }); }],
      [1100, k => { const w = ramp(k,.3,1), out = ramp(k,.08,.8); act4.things(["toy"]); act4.kidNow({ bookAt:null, bare:false, noToy:true, noBook:false, gripR:g, hR:minus(mix2(M,REST.book,ramp(k,.12,1),6),g), gaze:.8*(1-ramp(k,.3,1)) }); big(mix2(plus(M,EDGE),rest(lerp(CLOSE,FAR,w)),out,-8),lerp(CLOSE,FAR,w),w); }] ], back);
    act4.ax = null; act4.big(); $("#K").after($("#A")); act4.kidNow({ hR:null, gripR:null });
  },
  /* 从床上拿玩具，从玩具后面搂，一口气做完：眼睛先看过去，上身跟着倾一点，手臂从玩具后面绕过去，手指搭在它外侧；
     搂着它提起来，收到胸口；另一只手从前面托住以后，这只手再换到前面，一起抱好。放回去的时候反过来 */
  toyMoves(){
    const P = act4.spots().toy, lap = [34,-116], far = outer("toy",1), two = minus(CHEST,grab("toy",1,TWO)), H = plus(P,far), y = CHEST[1];
    const out = [lap,[66,-126],[106,H[1]+10],H], way = [P,[P[0]-6,P[1]-12],[74,(P[1]+y)/2+6],[28,y+5],CHEST];
    return { far,
      // 手从腿上绕到玩具后面；k：手指弯过来多少
      reach:(u,k,o) => act4.kidNow({ bare:true, noToy:false, noBook:false, swap:null, gripR:null, hug:null, toyAt:P, swing:0, hR:through(out,u), wrapR:{ k }, ...o }),
      // 搂着玩具走；k：另一只手抱过来多少
      carry:(u,k,o) => { const at = through(way,u); act4.kidNow({ bare:false, noToy:false, noBook:true, swap:"toy", toyAt:at, gripR:minus([0,0],far), hR:plus(at,far), hug:k, wrapR:{ k:1 }, ...o }); },
      // 玩具已经在胸口，这只手从侧面换到前面
      settle:(u,o) => act4.kidNow({ bare:true, noToy:false, noBook:false, swap:null, gripR:null, toyAt:null, swing:0, hug:1, hR:mix2(plus(CHEST,far),two,ramp(u,.15,1),-5), wrapR:{ k:1-ramp(u,0,.45), over:true }, ...o }) };
  },
  async grabToy(){
    const M = this.toyMoves(), T = 3300; act4.things(["book"]);
    await anim(T, q => { const t = evenly(q)*T, o = { gaze:.8*ramp(t,0,320)*(1-ramp(t,1850,2600)), tilt:2.5*ramp(t,160,1000)*(1-ramp(t,1450,2300)), lowR:ramp(t,260,800)*(1-ramp(t,1700,2350)) };
      if(t<1330) M.reach(ramp(t,280,1130),ramp(t,1050,1300),o); else if(t<2750) M.carry(ramp(t,1330,2400),ramp(t,1950,2700),{ ...o, swing:4*ramp(t,1400,1800)*(1-ramp(t,1850,2400)) }); else M.settle(ramp(t,2750,3250),o); });
    this.hugged();
  },
  async putToy(){
    const M = this.toyMoves(), T = 3300; act4.things(["book"]);
    await anim(T, q => { const t = evenly(q)*T, o = { gaze:.8*ramp(t,250,700)*(1-ramp(t,2450,3150)), tilt:2.5*ramp(t,900,1850)*(1-ramp(t,2350,3150)), lowR:ramp(t,950,1650)*(1-ramp(t,2500,3100)) };
      if(t<500) M.settle(1-ramp(t,0,480),o); else if(t<2150) M.carry(1-ramp(t,850,1980),1-ramp(t,500,1200),{ ...o, swing:-3*ramp(t,950,1300)*(1-ramp(t,1400,1900)) }); else M.reach(1-ramp(t,2280,3200),1-ramp(t,2150,2400),o); });
    act4.things(["toy","book"]); act4.kidNow({ hR:null, toyAt:null, wrapR:null, tilt:0, lowR:0 });
  },
  hugged(){ act4.kidNow({ wrapR:null, bare:true, noToy:false, noBook:false, swap:null, toyAt:null, gripR:null, hR:null, tuck:null, hug:1, tilt:0, lowR:0, swing:0, gaze:0 }); },
  /* 1. 休息：抱玩具，或者看书 */
  async rest(){
    this.ready(); act4.kidNow({ gaze:.7 }); await wait(500); bubbleMax = 150; await sayAll(ACT6.rest); bubbleMax = 280; act4.kidNow({ gaze:-.6 }); await sayAll(ACT6.sore); act4.kidNow({ gaze:.7 });
    const L = ["toy","book"]; bubbleMax = 215;
    cardsIn(card("toy","Hug your toy",330,500,250,226,`<g transform="scale(1.25)">${TOYS[kid.toy]||""}</g>`) + card("book","Read your book",620,500,250,226,`<g transform="scale(1.35)">${BOOKS[kid.book]||""}</g>`));
    const id = await choose(L,ACT6.pick); await keepOnly(L,id); await wait(300); await cardsOut();
    await this.take(id);
    // 安静地待一会儿：抱着玩具轻轻摇一摇，或者慢慢看书
    await anim(4200, k => { const t = Math.sin(k*Math.PI*4)*(id==="toy"?1:.35); act4.kidNow({ turn:t*.5, gaze:id==="toy"?0:t*2 }); }); act4.kidNow({ turn:0, gaze:0 }); await wait(500);
  },
  /* 玩具自己伸手拿，书由大人递过来；再抱住或打开。另一样还留在床上 */
  async take(id){
    this.held = id; if(id==="toy"){ await this.grabToy(); return wait(400); }
    await this.passBook(); await anim(900, k => act4.kidNow({ bare:true, noToy:false, noBook:false, swap:null, gripR:null, hR:null, tuck:null, read:k, gaze:0 })); await wait(400); // 把书打开
  },

  /* 2. 问感受：故事外的弹框 */
  async feelings(){
    this.ready(); const F = Object.keys(ACT6.feelings); await popIn(POP.cards);
    popCards(F.map((f,i) => card(f,ACT6.feelings[f],82+i*264,484,244,230,`<g transform="translate(0 8) scale(1.36)">${face(f)}</g>`)).join(""));
    kid.after = await choose(F,ACT6.feel,ACT6.feelings); act4.kidNow({ mood:kid.after, gaze:0 }); const seen = popPick(F,kid.after);
    await sayAll([[V,ACT6.felt[kid.after]]]); await seen; await wait(500); await popOut(); await wait(300);
  },

  /* 3. 夸做到的事。护士举起手，点一下就击掌；不点也会继续 */
  async praise(){
    this.ready(); act4.kidNow({ gaze:-.6 }); bubbleMax = 280; const S = ROOM.s, up = [112,-404], down = [72,-240], go = (a,b,ms) => anim(ms, k => act4.nurse({ reach:a.map((v,i) => lerp(v,b[i],k)), hold:"" }));
    await wait(300); const said = sayAll(ACT6.praise); await go(down,up,900);
    const x = NEAR.nurse+up[0]*S, y = ROOM.y+up[1]*S; add(ring("five","High five",x,y,52,[x-85,y-90,170,190]));
    let state = ""; (async () => { while(await tapped()!=="five"); state = "on"; $("#r-five").remove();
      await anim(600, k => act4.kidNow({ up:k })); tone(620,520,.09,.05); await anim(350, k => { const q = Math.sin(k*Math.PI)*7; act4.nurse({ reach:[up[0]-q,up[1]], hold:"" }); }); await wait(500); await anim(600, k => act4.kidNow({ up:1-k })); act4.kidNow({ up:0 }); state = "done"; })();
    await said; for(let i=0; i<45 && !state; i++) await wait(100); // 等一等
    while(state==="on") await wait(100);
    tapRes = null; const r = $("#r-five"); if(r) r.remove(); await go(up,down,700); act4.nurse({ reach:null }); await wait(300);
  },

  /* 4. 回家：小人自己放下袖子，拿好东西，护士去开门，挥手说再见 */
  async leave(){
    this.ready(); const S = ROOM.s, mood = kid.after||kid.feel;
    if(this.held==="book"){ // 看完了：合上书，交给大人放回床上
      await anim(800, k => act4.kidNow({ read:1-k, gaze:.4*k })); await wait(200); act4.kidNow({ read:null, bare:false, noToy:true });
      await this.passBook(true); }
    if(this.held==="toy") await this.putToy(); // 先把玩具放在旁边，两只手才能放袖子
    this.held = null; act4.kidNow({ bare:false, noToy:true, noBook:true, swap:null, gripR:null, hR:null }); await act4.roll(0);
    // 手臂放松，再收好玩具和书
    delete act4.s.sleeve; await anim(600, k => act4.kidNow({ armDown:1-k })); delete act4.s.armDown;
    await act4.putAway(true);
    this.held = null; act4.things([]); act3.sitting({ mood, gaze:-.6 }); await wait(400);
    const nurse = step => adult({ look:"nurse", gaze:step?-.8:.8, step }); await act3.walk("#N",nurse,NEAR.nurse,58,1900); await act3.door(true);
    bubbleMax = 230; const bye = sayAll(ACT6.bye);
    await waveHello(wave => act3.pose("#N",adult({ look:"nurse", gaze:.8, wave }),58)); act3.pose("#N",nurse(0),58); await bye;
    bubbleSide = { kid:"left" }; act3.sitting({ mood:mood==="happy"?"okay":mood, gaze:-.8 }); act3.pose("#A",adult({ gaze:-.8 }),NEAR.right); await wait(250); await sayAll(ACT6.thanks); bubbleSide = {}; act3.sitting({ mood, gaze:-.6 }); await wait(300); // 开心的脸本来就张着嘴，说话时先换成会动的嘴
    // 下床：先踩小台阶，再站到地上
    const small = step => child({ mood, gaze:-.8, step }), big = step => adult({ gaze:-.8, step });
    await standUp(({sit,dip,y}) => act3.pose("#K",child({ mood, gaze:-.4, sit, dip }),ROOM.bed,lerp(668,ROOM.sitY,y))); await anim(600, k => act3.pose("#K",child({ mood, gaze:-.6, step:k<1?k*2*Math.PI+.001:0 }),ROOM.bed,lerp(668,ROOM.y,k)));
    $("#world").append($("#K"));
    const out = async (g,make,from,ms) => { await act3.walk(g,make,from,ROOM.door,ms); await stepIn(1300,act3.spot(g,make)); await fadeOut(600,g); };
    await Promise.all([out("#K",small,ROOM.bed,2300), (async () => { await wait(900); await act3.walk("#A",big,NEAR.right,440,2600); await wait(700); await out("#A",big,440,1300); })()]); await wait(400);
  },

  /* 走出诊所，上车，往家的方向开 */
  async home(){
    await fadeAway(); clearWords(); lastPrompt = []; await need(["sky.jpg","far.webp","hills.webp","street.webp","verge.webp"]); const { CX, DRIVE, show, wa, wc, put, seat, walk, go } = act1.street(), mood = kid.after||"okay", HERE = CX+DRIVE-430, view = cam => { go("#L1",cam*.04); go("#L2",cam*.12); go("#world",cam); };
    view(HERE); show(430,0,true); fadeBack(); await wait(700);
    const small = (x,p) => put(wc,HERE+x,child({ mood, gaze:-.8, step:p }),1), big = (x,p) => put(wa,HERE+x,adult({ gaze:-.8, step:p }),1);
    // 从门里出来：和进门反过来，先慢慢出现，再往外走，变回原来的大小
    const come = async (g,make) => { const pose = (k,step) => { g.setAttribute("transform",`translate(${HERE+950} ${lerp(580,610,k)}) scale(${lerp(.47,.6,k)})`); g.innerHTML = make(step); };
      g.setAttribute("opacity",0); await anim(400, k => { pose(0,0); g.setAttribute("opacity",k); }); await anim(900, k => pose(k,k<1?k*2*Math.PI+.001:0)); };
    const go2car = (move,from,to,ms) => anim(ms, k => { const [x,p] = walk(from,to,k); move(x,k<1?p:0); });
    // 诊所的门往两边滑开，人出来以后再关上
    const doors = open => { tone(open?330:400,open?420:320,.3,.03); return anim(800, k => [-1,1].forEach(d => $("#cd"+d).setAttribute("transform",`translate(${d*70*(open?k:1-k)} 0)`))); };
    await doors(true); await wait(200);
    await Promise.all([(async () => { await come(wc,step => child({ mood, gaze:-.8, step })); await go2car(small,950,520,2800); })(), (async () => { await wait(1900); await come(wa,step => adult({ gaze:-.8, step })); await Promise.all([go2car(big,950,650,2000), (async () => { await wait(900); await doors(false); })()]); })()]);
    await wait(200); tone(220,180,.2,.03); await seat(wc,HERE+520,child({ mood, gaze:-.8 }),70,"#inC"); wc.setAttribute("opacity",0);
    await go2car(big,650,380,1700); tone(220,180,.2,.03); await seat(wa,HERE+380,adult({ gaze:-.8 }),150,"#inA"); wa.setAttribute("opacity",0); await wait(400);
    await anim(6000, k => { const sx = lerp(430,CX,clamp(k*3,0,1)); view(CX+(1-k)*DRIVE-sx); show(sx,k*DRIVE,true); }); await wait(500);
    // 到家了：下车，开门，走进家里
    const A = (x,p,gz=-.8) => put(wa,x,adult({ gaze:gz, step:p }),1), C = (x,p,gz=-.8) => put(wc,x,child({ mood, gaze:gz, step:p }),1);
    tone(220,180,.2,.03); await seat(wa,840,adult({ gaze:-.8 }),150,"#inA",true); await anim(1500, k => { const [x,p] = walk(840,660,k); A(x,k<1?p:0); });
    tone(220,180,.2,.03); await seat(wc,975,child({ mood, gaze:-.8 }),70,"#inC",true); await wait(200);
    await Promise.all([ anim(3000, k => { const [x,p] = walk(975,520,k); C(x,k<1?p:0); }), anim(2000, k => { const [x,p] = walk(660,440,k); A(x,k<1?p:0); }) ]);
    tone(260,330,.3,.03); await anim(700, k => $("#door").setAttribute("transform",`translate(${25*k} 0) scale(${1-.82*k} 1)`));
    const into = async (g,from,make) => { await anim(700, k => { const [x,p] = walk(from,385,k); g.setAttribute("transform",`translate(${x} 610) scale(.6)`); g.innerHTML = make(k<1?p:0); }); await wait(100); VIEW.back = true;
      await anim(900, k => { VIEW.back = true; g.setAttribute("transform",`translate(385 ${lerp(610,582,k)}) scale(${lerp(.6,.5,k)})`); g.innerHTML = make(k<1?k*2*Math.PI+.001:0); VIEW.back = false; }); VIEW.back = false; await anim(400, k => g.setAttribute("opacity",1-k)); };
    await into(wa,440,step => adult({ gaze:-.8, step })); await into(wc,520,step => child({ mood, gaze:-.8, step })); await wait(300);
    await fadeAway("home.jpg"); this.sofa(); fadeBack(); await wait(1600);
  },
  /* 回到第 1 幕的客厅，坐在沙发上 */
  sofa(){ act1.livingRoom(`<g transform="translate(1036 700)">${adult({ sit:true, gaze:-.6 })}</g><g transform="translate(908 630)">${child({ sit:true, bare:true, hug:true, mood:kid.after||"okay", gaze:.3 })}</g>${at(976,556,.6,BOOKS[kid.book]||"")}`); },

  /* 5. 最后的问题：故事外的弹框 */
  async question(){
    if(!$("#sofa")) this.sofa();
    await popIn(POP.wide); await sayAll(ACT6.real); const W = Object.keys(ACT4.ways);
    popCards(W.map((w,i) => card(w,ACT4.ways[w],138+i*317,484,290,230,WAYS[w])).join(""));
    kid.next = await choose(W,ACT6.choose,ACT4.ways); const seen = popPick(W,kid.next); await sayAll([[V,ACT6.picked[kid.next]]]); await seen; await wait(700); await popOut();
  },

  /* 6. 给家长的小卡片：可以截图。点小房子从头再玩 */
  async card(){
    const w = kid.next = kid.next||kid.way||"ball", c = CARD[w];
    const back = "M-1500-900H2700V1700H-1500Z", page = hand4(30,14,1140,722,38), side = hand4(56,40,304,670,26); await fadeAway();
    draw(`<path d="${back}" fill="#f0e2c4"/>${grain(back)}<g id="grown" opacity="0"><path d="${page}" fill="#fffaf0" stroke="${INK}" stroke-width="3.500"/>${grain(page)}<path d="${side}" fill="#d5e8dd" stroke="${INK}" stroke-width="2.800"/>${grain(side,.4)}
      <g transform="translate(208 300) scale(1.12)">${WAYS[w]}</g><g id="words"></g>
      <g data-tap="again" role="button" tabindex="0" aria-label="Play again">${button(208,600,66)}<path d="M173 602Q190 586 208 569Q226 586 243 602M184 594V632H232V594" stroke="#fffaf0" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`);
    const g = $("#grown"), words = $("#words"); let y = 90;
    // 一段一段排字，太长就换行
    const block = (text,{ x=396, w=744, size=29, weight=500, fill=INK, gap=16, lh=1.36 }={}) => { let line = null; const el = () => { const t = document.createElementNS("http://www.w3.org/2000/svg","text"); for(const [k,v] of Object.entries({ x, y, "font-size":size, "font-weight":weight, fill })) t.setAttribute(k,v); words.append(t); y += size*lh; return t; };
      line = el(); for(const word of text.split(" ")){ const old = line.textContent; line.textContent = old ? old+" "+word : word; if(old && line.getComputedTextLength()>w){ line.textContent = old; line = el(); line.textContent = word; } } y += gap; };
    block(CARD.title,{ size:29, weight:600, gap:6, fill:"#2f7f79" }); y += 10; block(c.name,{ size:50, weight:700, gap:6, lh:1.2 }); for(const t of c.how) block(t);
    const top = y-24; y += 14; block(CARD.you,{ x:420, w:700, size:27, weight:600, gap:0, fill:"#2f7f79" }); block("“"+c.say+"”",{ x:420, w:700, size:33, weight:700, gap:0 }); const r = document.createElementNS("http://www.w3.org/2000/svg","g"); const q = hand4(396,top,744,y-top-10,18); r.innerHTML = `<path d="${q}" fill="#e3efe4" stroke="${INK}" stroke-width="2.400"/>${grain(q,.25)}`; words.prepend(r);
    y += 36; block(CARD.every,{ size:27 });
    fadeBack(); await anim(700, k => g.setAttribute("opacity",k)); sayAll(ACT6.card);
    while(await tapped()!=="again"); tone(420,520); play();
  }
};
