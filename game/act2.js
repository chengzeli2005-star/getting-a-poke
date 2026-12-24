"use strict";
/* 第 2 幕：候诊。人物只左右平移、大小不变，空间感放在不动的背景里；只有进门时用 stepIn 稍微变小 */
const walker = (g, make, y, s) => (from, to, k) => { const x = lerp(from,to,k); g.setAttribute("transform",`translate(${x} ${y}) scale(${s})`); g.innerHTML = make(k>0&&k<1 ? k*Math.max(1,Math.round(Math.abs(to-from)/(330*s/.6)*5))*Math.PI+.001 : 0); };
/* 所有进门都用这一套：先走到门的正中间，再往里走，慢慢变小（比门矮），站到门里的地面上，然后渐渐消失。
   who：{ g, make, from:[x, y, 大小], to:[x, y, 大小] }。门宽的话两个人一起进，门窄就一个一个进 */
const stepIn = (ms, ...who) => { const away = who[0].to[2]<who[0].from[2]; // 往门里走，看到的是背影
  return anim(ms, k => who.forEach(({g,make,from,to}) => { const [x,y,s] = from.map((v,i) => lerp(v,to[i],k)), e = $(g);
    e.setAttribute("transform",`translate(${x} ${y}) scale(${s})`); VIEW.back = away; e.innerHTML = make(k<1 ? k*Math.max(2,Math.round(ms/500))*Math.PI+.001 : 0); VIEW.back = false; })); };
const fadeOut = (ms, ...ids) => anim(ms, k => ids.forEach(g => $(g).setAttribute("opacity",1-k)));
/* 门板：木头的边线，加一个圆把手。x 是左边，y 是上边 */
const doorArt = (x,y,w,h,c,pane="") => sh(`M${x} ${y}H${x+w}V${y+h}H${x}Z`,c,{in:ln(`M${x+20} ${y+22}H${x+w-20}V${y+h*.46}H${x+20}ZM${x+20} ${y+h*.53}H${x+w-20}V${y+h-22}H${x+20}Z`,3,INK,.28)})+pane+`<circle cx="${x+w-20}" cy="${y+h*.51}" r="9" fill="#f3c95c" stroke="${INK}" stroke-width="2"/>`;

const act2 = {
  /* 1. 走进诊所 */
  async arrive(){
    await fadeAway("clinic.jpg");
    const glass = d => `<g id="d${d}">${sh(`M${d<0?-128:0} 210H${d<0?0:128}V600H${d<0?-128:0}Z`,"#7fbcb5",{w:2.6})}${sh(`M${d<0?-114:14} 226H${d<0?-14:114}V582H${d<0?-114:14}Z`,"#d3e8ee",{w:2.2,in:ln(`M${d*64-24} 500L${d*64+26} 300M${d*64+4} 520L${d*64+44} 360`,14,"#fff",.4)})}${ln(`M${d*24} 382V448`,10,INK,.85)}</g>`; // 玻璃门往两边滑开，单独画
    draw(`${bg("clinic.jpg")}<svg x="712" y="210" width="256" height="390" viewBox="-128 210 256 390">${glass(-1)}${glass(1)}</svg><g id="A"></g><g id="K"></g>`);
    const wa = walker($("#A"), step => adult({gaze:.8,step}), 676, .8), wk = walker($("#K"), step => child({mood:"okay",gaze:.8,step}), 690, .8);
    fadeBack(); await anim(3600, k => { wa(-450,140,k); wk(-300,290,k); }); // 接着上一幕，从左边走过来
    await wait(300); add(ring("door","Door",840,410,120,[690,190,300,430])); sayAll(ACT2.arrive); await tapped();
    hush(); $("#r-door").remove(); tone(330,440,.35,.04);
    await anim(900, k => [-1,1].forEach(d => $("#d"+d).setAttribute("transform",`translate(${d*112*k} 0)`)));
    await anim(3800, k => { wk(290,912,k); wa(140,762,k); }); // 先走到门前，两人的中间对着门的中间
    await stepIn(2000, { g:"#A", make:step => adult({gaze:.3,step}), from:[762,676,.8], to:[778,582,.6] }, { g:"#K", make:step => child({mood:"okay",gaze:-.3,step}), from:[912,690,.8], to:[902,582,.6] });
    await wait(200); await fadeOut(900,"#A","#K");
  },

  /* 2. 前台签到：挥手可做可不做，对话都会继续 */
  async checkIn(){
    await fadeAway("desk.jpg","counter.webp");
    draw(`${bg("desk.jpg")}<svg width="1200" height="600">${at(855,770,.95,adult({look:"desk",gaze:-.6}))}</svg>${img("counter.webp")}<g id="A"></g><g id="kid"></g>`);
    // 从左边走到柜台前
    const wa = walker($("#A"), step => adult({gaze:.8,step}), 706, .9), wk = walker($("#kid"), step => child({mood:"okay",gaze:.8,step}), 714, .9); fadeBack(); await anim(3000, k => { wa(-330,235,k); wk(-140,425,k); });
    bubbleMax = 270; let waved = false, waving = false;
    const wave = async () => { if(waving) return; waving = true; tone(420,560,.25,.035); await waveHello(wave => { $("#kid").innerHTML = child({mood:"okay",gaze:.8,wave}); }); $("#kid").innerHTML = child({mood:"okay",gaze:.8}); waving = false; };
    await wait(400); add(ring("hand","Wave",485,581,58,[320,350,240,390]));
    (async () => { for(;;){ await tapped(); waved = true; const h = $("#r-hand .hint"); if(h) h.remove(); wave(); } })();
    await sayAll(ACT2.checkIn); await wait(waved ? 900 : 2500); while(waving) await wait(100); // 等手放下来
  },

  /* 候诊室。3、4、5 步都在这里 */
  drawRoom(){
    draw(`${bg("waiting.jpg","pan")}<g id="pan">
      <g transform="translate(1000 0)"><g id="N" opacity="0" transform="translate(6 606) scale(.72)">${adult({look:"nurse",gaze:-.8,folder:true})}</g><g id="ndoor">${doorArt(-90,164,180,422,"#79aaa5",sh("M-26 202H26V322H-26Z","#d8ebee",{w:2.4,in:ln("M-14 300L12 226",8,"#fff",.45)}))}</g></g>
      <g transform="translate(1340 650) scale(.68)">${adult({look:"other1",sit:true,gaze:.6})}</g><g transform="translate(1480 624) scale(.68)">${otherChild("#e9bd95","#b0763c","#e58a72","#4f6d8f")}</g>
      <g transform="translate(1690 624) scale(.68)">${otherChild("#6f4630","#221b19","#9bc27e","#8b9096")}</g><g transform="translate(1830 650) scale(.68)">${adult({look:"other2",sit:true,gaze:-.6})}</g>
      <g id="A" transform="translate(200 705) scale(.9)">${adult({sit:true,gaze:.7})}</g><g id="kid" transform="translate(385 668) scale(.9)">${child({sit:true,gaze:.4})}</g>
      <g id="table"><ellipse cx="660" cy="718" rx="128" ry="8" fill="#5a3a20" fill-opacity=".16"/>${sh("M552 620H569L567 718H555Z","#a9764a",{w:2.4})}${sh("M751 620H768L765 718H753Z","#a9764a",{w:2.4})}${sh("M540 604Q552 590 566 578H754Q768 590 780 604Z","#e6c08c",{in:ln("M580 588H740M566 597H690",1.8,INK,.18)})}<g id="toy"></g><g id="hands" transform="translate(660 710) scale(.9)"></g>${sh("M538 604H782V624H538Z","#cf9c66")}</g></g>`); this.keep = this.toyNow = null;
  },
  openDoor(){ tone(300,380,.3,.03); $("#N").setAttribute("opacity",1); return anim(800, k => $("#ndoor").setAttribute("transform",`translate(${-90*k} 0) scale(${1-.84*k} 1)`)); },

  /* 3. 等待：慢慢左右看一看，再给三个选择 */
  async waiting(){
    await fadeAway("waiting.jpg"); this.drawRoom(); const wa = walker($("#A"), step => adult({gaze:.8,step}), 705, .9), wk = walker($("#kid"), step => child({mood:"okay",gaze:.8,step}), 710, .9);
    wa(-330,-330,0); wk(-160,-160,0); fadeBack(); await anim(3400, k => { wa(-330,200,k); wk(-160,385,k); }); // 走到椅子前面，再坐下
    $("#A").innerHTML = adult({gaze:.3}); $("#kid").innerHTML = child({mood:"okay",gaze:0}); await wait(350); await Promise.all([this.bigSit(true,{gaze:.7}), wait(220).then(() => this.hop(true,{mood:"okay",gaze:.4}))]);
    await wait(500); await sayAll(ACT2.wait); await wait(300);
    const pan = x => { slide("pan",-x); stage.style.transform = x ? `translate3d(${-x*stage.getScreenCTM().a}px,0,0)` : ""; };
    await anim(6500, k => pan(900*k)); await wait(900); await anim(5500, k => pan(900*(1-k))); await wait(300);
    // 先看见表情，旁白再说：先无聊（眼皮半垂，轻轻叹一口气），再有点担心，停一下，旁白才开口
    const look = (mood,gaze) => { $("#kid").innerHTML = child({sit:true,mood,gaze}); };
    look("bored",-.7); await wait(600); await anim(1300, k => $("#kid").setAttribute("transform",`translate(385 ${668+6*Math.sin(k*Math.PI)}) scale(.9)`)); await wait(300);
    look("notsure",.2); await wait(1300);
    await sayAll(ACT2.bored);
    const ids = ["toy","talk","book"], art = { toy:`<g transform="scale(1.15)">${TOYS[kid.toy]}</g>`, book:`<g transform="scale(1.2)">${BOOKS[kid.book]}</g>`,
      talk:`<g transform="translate(-44 6) scale(.72)">${face("okay",.9,ADULT.skin,ADULT.hair)}</g><g transform="translate(48 30) scale(.58)">${face("okay",-.9)}</g>${pt("M12-78Q41-81 70-78Q82-77 82-66V-46Q82-34 70-34H46L30-18V-34H12Q0-34 0-46V-66Q0-78 12-78Z","#fffdf7",3)}<g fill="#2f7f79"><circle cx="22" cy="-56" r="5"/><circle cx="41" cy="-56" r="5"/><circle cx="60" cy="-56" r="5"/></g>` };
    cardsIn(ids.map((id,i)=>card(id,ACT2.ideas[id],540+i*216,350,204,220,art[id])).join(""));
    sayAll(ids.map(id=>[V,ACT2.ideas[id]]), i => ids.forEach((id,k)=>{ const e = $("#c-"+id); if(e) e.classList.toggle("on",k===i); }));
    this.idea = await tapped(); hush(); replayId++; tone(380,500,.2,.04); ids.forEach(id => $("#c-"+id).classList.toggle("on",id===this.idea)); await wait(600); await cardsOut();
  },

  kidSit(o={}){ $("#kid").setAttribute("transform","translate(385 668) scale(.9)"); $("#kid").innerHTML = child({sit:true,mood:"okay",...o}); },
  /* 坐上椅子，或者从椅子上下来 */
  hop(up, o={}){ return (up?sitDown:standUp)(({sit,dip,y}) => { $("#kid").setAttribute("transform",`translate(385 ${lerp(710,668,y)}) scale(.9)`); $("#kid").innerHTML = child({mood:"okay",...o,sit,dip}); }); },
  bigSit(down, o={}){ return (down?sitDown:standUp)(({sit,dip}) => { $("#A").innerHTML = adult({...o,sit,dip}); }, 1200); },
  /* 选好以后，把另一样东西交给旁边的家长拿着；back：玩完再拿回来。
     小人把东西往家长那边递，家长从下面接住，拿到腿上，两只手扶好 */
  A:[200,705], KID:[385,668], keep:null, // keep：家长正替小人拿着什么
  onLap(id){ const h = id==="toy" ? sizeOf("toy").h : 36; return { C:[18,-182-h], E:[id==="toy"?-10:-8, h-(id==="toy"?16:8)] }; }, // C：东西在家长腿上的位置；E：家长的手在东西的下边
  big(o={}){ const id = this.keep; if(id){ const { C, E } = this.onLap(id); o = { gaze:.7, hold:this.thing(id), behind:true, holdAt:minus([0,0],E), hR:plus(C,E), hL:[C[0]-sizeOf(id).w+2,C[1]+8], ...o }; } $("#A").innerHTML = adult({ sit:true, gaze:.7, ...o }); },
  thing:id => at(0,0,id==="toy"?TOY_S:BOOK_S,id==="toy"?TOYS[kid.toy]:BOOKS[kid.book]),
  async give(id, back){
    const toy = id==="toy", { C, E } = this.onLap(id), D = [(this.KID[0]-this.A[0])/.9,(this.KID[1]-this.A[1])/.9], g = grab(id,toy?-1:1,0), g2 = toy?g:[-24,-12], M = toy?[-92,-170]:[-64,-170], gr = t => mix2(g,g2,ramp(t,300,1000)), GOT = plus(plus(M,D),E), LAP = [40,-166], lapK = [toy?-34:34,-116], H = toy?"hL":"hR", no = toy?"noToy":"noBook", ALL = 3900; this.keep = null; // D：小人的位置 → 家长的位置；M：在哪里交接
    await along(ALL, T0 => { const t = back ? ALL-T0 : T0, look = (a,b,c,d) => ramp(t,a,b)*(1-ramp(t,c,d)), mine = t<1720, lean = look(500,1350,1750,2500);
      // 小人
      const o = { gaze:-.85*look(150,650,2500,3300), tilt:-3*lean };
      if(mine) this.kidSit({ [H]:minus(mix2(REST[id],M,ramp(t,420,1400),10),gr(t)), [toy?"gripL":"gripR"]:gr(t), cross:!toy, helper:t>1300 ? wrapArt(minus(handOf("caregiver",1),D),LOOKS.caregiver.skin,ramp(t,1450,1680)) : "", ...o });
      else this.kidSit({ [no]:true, [H]:mix2(minus(M,g2),lapK,ramp(t,1720,2500),-6), ...o });
      // 家长：手从腿上伸过来，从下面托住；接过去以后，另一只手也扶上来
      const a = { gaze:.85*Math.max(.6,look(200,700,2900,3700)), hL:mix2([-40,-166],[C[0]-sizeOf(id).w+2,C[1]+8],ramp(t,2700,3400),8) };
      if(mine) this.big({ hR:mix2(LAP,GOT,ramp(t,560,1420),14), ...a });
      else { $("#kid").after($("#A")); this.big({ hold:this.thing(id), behind:true, holdAt:minus([0,0],E), hR:mix2(GOT,plus(C,E),ramp(t,1780,2850),12), ...a }); }
      if(mine) $("#kid").before($("#A")); });
    this.keep = back ? null : id; $("#kid").before($("#A")); this.big(); this.kidSit({ [no]:!back, gaze:0 });
  },

  /* 4. 做选好的事。到了 PLAY_TIME，书或玩具自动收起来，小人坐回椅子，护士再进来 */
  async doing(){
    const PLAY_TIME = 15000; // 毫秒，15000 = 15 秒
    if(!$("#pan")) this.drawRoom(); this.busy = false; if(!this.idea) this.idea = "toy"; const [act,end] = await this[this.idea+"Time"]();
    let over = false; (async () => { while(!over){ const t = await tapped(); if(!over) act(t); } })();
    await wait(PLAY_TIME); over = true; this.talking = false; while(this.busy) await wait(100); // 等这一下玩完或这一页翻完
    await end(); this.kidSit({mood:"okay",gaze:.8});
    await wait(400); await this.openDoor();
    let gone = false; add(ring("nurse","Nurse",1006,430,118,[870,130,270,500])); bubbleMax = 250; bubbleTap = "nurse";
    (async () => { while(!gone){ await sayAll(ACT2.turn); await wait(7000); } })(); // 没点的话，过一会儿再轻轻说一次
    while(await tapped()!=="nurse");
    gone = true; hush(); replayId++; tone(420,520);
  },
  async toyTime(){
    // 书先交给家长，抱着玩具走到小桌子后面，把玩具放在桌上
    await this.give("book"); await this.hop(false,{noBook:true,gaze:.6}); const T = this.TABLE[0], go = (a,b,g) => anim(1500, k => walker($("#kid"), step => child({mood:"okay",noBook:true,gaze:g,step}), 710, .9)(a,b,k));
    await go(385,T,.8); await this.setDown(); add(ring("toy","Toy",T,540,84,[530,350,260,370]));
    return [async t => { if(t!=="toy" || this.busy) return; this.busy = true; const h = $("#r-toy .hint"); if(h) h.remove(); tone(300,460,.3,.035); await this.play(); this.busy = false; },
      async () => { $("#r-toy").parentNode.remove(); await this.setDown(true); await wait(250); await go(T,385,-.8); await this.hop(true,{noBook:true}); await this.give("book",true); }];
  },

  /* ---------- 在小桌子上玩玩具 ----------
     位置都从小人自己算（脚在 0,0）。玩具永远跟着手走：先定手去哪里，玩具再画在手里。
     table(o)：o.L、o.R 手去哪里；o.front 哪只手画在玩具前面；o.toy 玩具的样子：{ at 位置, r 转多少, flip 朝哪边 } */
  TABLE:[660,710], toyNow:null,
  low(){ return -129-({ bear:58, bunny:49, dino:49, blocks:33, car:29, plane:30 }[kid.toy]||50); }, // 玩具放在桌上时，中心的高度
  table(o={}){
    const { L, R, front=[0,0], toy, art, ...more } = o, [X,Y] = this.TABLE, pose = { mood:"okay", bare:true, gaze:0, ...more, ...(L?{hL:L}:{}), ...(R?{hR:R}:{}) }, box = $("#toy"), look = (art||[TOYS[kid.toy]]).join("|");
    $("#kid").setAttribute("transform",`translate(${X} ${Y}) scale(.9)`); $("#kid").innerHTML = child(pose);
    if(box.look!==look){ box.look = look; box.innerHTML = (art||[TOYS[kid.toy]]).map(a => `<g>${a}</g>`).join(""); }
    this.toyNow = toy; const h = $("#hands"); h.innerHTML = front[0]||front[1] ? child({ ...pose, over:"front", which:front }) : ""; if(!followers.has(this.draw1)) followers.add(this.draw1 = () => this.drawToy()); this.drawToy();
  },
  drawToy(){ const f = this.toyNow, box = $("#toy"); if(!f || !box) return; const list = f().map ? f() : [f()], [X,Y] = this.TABLE; list.forEach(({ at:[x,y], r=0, flip=1 },i) => { const e = box.children[i]; if(e) e.setAttribute("transform",`translate(${(X+x*.9).toFixed(2)} ${(Y+y*.9).toFixed(2)}) rotate(${r.toFixed(2)}) scale(${(.72*flip).toFixed(4)} .72)`); }); },
  clearToy(){ this.toyNow = null; const b = $("#toy"); if(b){ b.innerHTML = ""; b.look = null; $("#hands").innerHTML = ""; } },
  /* 从怀里放到桌上：先抱高一点，越过桌子，再放下。back：拿起来抱好 */
  async setDown(back){
    const g = grab("toy",-1,0), UP = [REST.toy[0]+8,-129-66-20], DOWN = [0,this.low()], side = [-67,-104], face = FACE[kid.toy] ? `<g>${faceOnly(kid.toy)}</g>` : "";
    await along(2100, T0 => { const t = back ? 2100-T0 : T0, gaze = -.15*ramp(t,200,600)*(1-ramp(t,1500,2000));
      if(t<620){ this.clearToy(); $("#kid").innerHTML = child({ mood:"okay", noBook:true, gaze, hL:minus(mix2(REST.toy,UP,ramp(t,60,620)),g) }); $("#kid").setAttribute("transform",`translate(${this.TABLE}) scale(.9)`); }
      else { const held = t<1450, h = held ? minus(mix2(UP,DOWN,ramp(t,620,1400)),g) : through([minus(DOWN,g),[minus(DOWN,g)[0]-30,-160],side],ramp(t,1480,2100)); this.table({ gaze, L:h, front:[t<1700?1:0,0], toy:() => ({ at:held ? plus(handOf("kid",0),g) : DOWN }) }); } });
    if(back){ this.clearToy(); $("#kid").innerHTML = child({mood:"okay",noBook:true,gaze:0}); } else this.table({ toy:() => ({ at:DOWN }) });
  },
  /* 每种玩具自己的玩法。点一下，玩一遍 */
  async play(){
    const id = kid.toy, y0 = this.low(), HOME = [0,y0], restL = [-67,-104], restR = [67,-104], W = sizeOf("toy").w*.8+2, R = i => handOf("kid",i), key = (K,t) => { let i = 0; while(i<K.length-2 && t>=K[i+1][0]) i++; const [a,...p] = K[i], [b,...q] = K[i+1], u = ramp(t,a,b); return p.map((v,n) => lerp(v,q[n],u)); };
    // 手怎么伸过去、怎么收回来：开头 500 毫秒和最后 500 毫秒
    const reach = (rest,on,t,ALL) => mix2(rest,on,ramp(t,0,480)*(1-ramp(t,ALL-480,ALL)),10);
    if(id==="plane"){ // 一只手从下面托着机身，起飞、在空中转弯、再飞回来降落
      const G = [2,20], ALL = 5600, path = through, K = [[-22,y0],[30,-190],[96,-250],[128,-296],[112,-300],[62,-236],[0,-186],[-26,y0],[0,y0]];
      return along(ALL, t => { const u = ramp(t,900,1100)*0+clamp((t-900)/3500,0,1), e = u*u*(3-2*u), fly = t<560 ? HOME : t<900 ? mix2(HOME,K[0],ramp(t,560,900)) : path(K,e), turn = ramp(t,2480,2860), back = ramp(t,4500,4950), flip = Math.cos(Math.PI*turn)*Math.cos(Math.PI*back) || .01, nose = key([[900,0],[1500,-20],[2300,-14],[2700,0],[3100,12],[3900,16],[4350,0]],t);
        this.table({ mood:t>900&&t<4500?"happy":"okay", gaze:clamp(fly[0]/110,-.7,1), turn:.25*Math.sin(Math.PI*clamp((t-900)/3500,0,1)), R:t<560||t>4980 ? mix2(restR,plus(HOME,G),t<560?ramp(t,0,480):1-ramp(t,5080,5560),12) : plus(fly,G), front:[0,t>200&&t<5400?1:0],
          toy:() => ({ at:t<560||t>4980 ? HOME : minus(R(1),G), r:nose[0]*Math.sign(flip), flip:Math.abs(flip)<.08 ? .08*Math.sign(flip) : flip }) }); }); }
    if(id==="car"){ // 一只手扶着车顶，往前推、往后拉，最后翘一下车头
      const G = [6,-24], ALL = 4700, K = [[520,0],[1250,44],[2250,-62],[3050,30],[3700,0],[4200,0]];
      return along(ALL, t => { const x = key(K,t)[0], up = Math.sin(Math.PI*clamp((t-3050)/600,0,1)), p = [x,y0-7*up];
        this.table({ mood:t>600&&t<4100?"happy":"okay", gaze:x/90, outR:ramp(t,100,450)*(1-ramp(t,ALL-450,ALL-100)), R:t<520||t>4200 ? reach(restR,plus(HOME,G),t,ALL) : plus(p,G), front:[0,1], toy:() => ({ at:t<520||t>4200 ? HOME : minus(R(1),G), r:-13*up }) }); }); }
    if(id==="blocks"){ // 左手扶着下面，右手拿起最上面那块，看一看，再放回去
      const G = [18,-14], ALL = 4900, K = [[560,0,0],[1200,8,-46],[1900,54,-62],[2700,54,-62],[3400,6,-44],[4050,0,0],[4300,0,0]], base = fit(.6,BLOCKS.base), top = fit(.6,BLOCKS.top);
      return along(ALL, t => { const [x,y] = key(K,t), on = t>=560&&t<=4250, p = [x,y0+y], bump = Math.sin(Math.PI*clamp((t-4020)/260,0,1));
        this.table({ mood:t>1500&&t<4100?"happy":"okay", gaze:.75*ramp(t,900,1700)*(1-ramp(t,2800,3500)), turn:.2*ramp(t,1500,1900)*(1-ramp(t,2600,3000)), L:reach(restL,[-40,y0+16],t,ALL), R:on ? plus(p,G) : reach(restR,plus(HOME,G),t,ALL+(t>4250?0:0)), front:[1,1], art:[base,top], toy:() => [{ at:[0,y0], r:.9*bump }, { at:on ? minus(R(1),G) : HOME, r:on ? 7*Math.sin(Math.PI*clamp((t-1200)/2400,0,1)) : 0 }] }); }); }
    // 毛绒玩具和恐龙：两只手从后面扶着两边，带着它走、跳
    const both = (ALL,f,more) => along(ALL, t => { const go = t>520&&t<ALL-520, { x=0, y=0, r=0 } = go ? f(t) : {}, a = r*Math.PI/180, p = [x,y0+y], h = d => [p[0]+d*W*Math.cos(a)-10*Math.sin(a),p[1]+d*W*Math.sin(a)+10*Math.cos(a)], q = ramp(t,0,480)*(1-ramp(t,ALL-480,ALL));
      this.table({ mood:go?"happy":"okay", gaze:clamp(x/90,-.6,.6), L:go ? h(-1) : mix2(restL,h(-1),q,8), R:go ? h(1) : mix2(restR,h(1),q,8), toy:() => { if(!go) return { at:HOME }; const A = R(0), B = R(1), b = Math.atan2(B[1]-A[1],B[0]-A[0]); return { at:[(A[0]+B[0])/2+10*Math.sin(b),(A[1]+B[1])/2-10*Math.cos(b)], r:b*180/Math.PI }; }, ...(more?more(t):{}) }); });
    if(id==="bunny"){ const hop = (t,a,b,h) => -h*Math.sin(Math.PI*clamp((t-a)/(b-a),0,1)); // 兔子一下一下往前跳
      return both(5000, t => ({ x:key([[560,0],[1150,-44],[1350,-44],[1950,0],[2150,0],[2750,44],[2950,44],[3650,0],[4400,0]],t)[0], y:hop(t,560,1150,34)+hop(t,1350,1950,34)+hop(t,2150,2750,34)+hop(t,2950,3650,50), r:7*Math.sin((t-560)/3090*Math.PI*4)*(t<3650?1:0) })); }
    if(id==="dino") return both(5000, t => ({ x:key([[560,0],[2100,-52],[2900,-52],[4300,0]],t)[0], y:-9*Math.abs(Math.sin((t-560)/260*Math.PI/2))*(t<2100||t>2900&&t<4300?1:0)-16*Math.sin(Math.PI*clamp((t-2150)/700,0,1)), r:5*Math.sin((t-560)/260*Math.PI/2)*(t<2100||t>2900&&t<4300?1:0)+15*Math.sin(Math.PI*clamp((t-2150)/700,0,1)) })); // 恐龙一步一步踩着走，再抬起头叫一声
    return both(5400, t => ({ x:key([[560,0],[1300,-34],[2100,34],[2800,0],[4800,0]],t)[0], y:-13*Math.abs(Math.sin((t-560)/370*Math.PI/2))*(t<2780?1:0)-key([[2800,0],[3400,40],[4100,40],[4700,0]],t)[0], r:9*Math.sin((t-560)/370*Math.PI/2)*(t<2780?1:0)*(t<2780?1:0) }), t => ({ turn:.45*ramp(t,3200,3600)*(1-ramp(t,4000,4400)) })); // 小熊摇摇摆摆地走，再抱起来贴一贴
  },
  /* 说话：点大人就开始聊；不点的话，过一会儿也会自己开始。之后你一句我一句，一直聊到护士进来。没有台词，用图画表示在聊什么 */
  async talkTime(){
    const sun = `${ln("M0-31V-24M0 24V31M-31 0H-24M24 0H31M-22-22-17-17M17 17 22 22M22-22 17-17M-17 17-22 22",6,"#e8a93a",1)}${sh("M0-18C23-18 23 18 0 18C-23 18-23-18 0-18Z","#f5c451",{w:2.4})}`,
      heart = sh("M0 26C-44-4-24-32 0-12C24-32 44-4 0 26Z","#e58a72",{w:2.6}),
      flower = `${ln("M0 0V32M0 24Q14 22 18 12",6,"#6fa060",1)}${wc(`<g fill="#ec9079">${[0,72,144,216,288].map(a=>`<circle r="9" transform="rotate(${a}) translate(0 -13)"/>`).join("")}</g><circle r="8" fill="#f5c451"/>`,4)}`,
      house = `${sh("M-22-6H22V28H-22Z","#f2d9a6",{w:2.4})}${sh("M-33-3L0-33L33-3Z","#bd6a52",{w:2.4})}${sh("M-7 8H7V28H-7Z","#8f6640",{w:2})}`;
    // 大人说一个，孩子接一个：玩具→喜欢，太阳→花，坐车→回家，书→喜欢
    const TALK = [at(0,0,.42,TOYS[kid.toy]), heart, sun, flower, at(0,0,.5,TOYS.car), house, at(0,4,.42,BOOKS[kid.book]), heart];
    const bubble = (x,y,art,tail) => { const b = hand4(x-48,y-44,96,88,28); return `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="${tail}Z"/><path d="${b}"/></g><g fill="#fffdf7"><path d="${tail}Z"/><path d="${b}"/></g>${grain(b)}<g transform="translate(${x} ${y})">${art}</g>`; };
    const A = "translate(200 705) scale(.9)", K = [385,668];
    add(ring("talk","Your grown-up",200,310,92,[90,210,220,510]));
    this.talking = true; let started = false, next = false;
    const chat = async () => {
      if(started) return; started = true; this.busy = true; const h = $("#r-talk .hint"); if(h) h.remove(); tone(330,420,.25,.03);
      $("#A").setAttribute("transform",A); $("#A").innerHTML = adult({sit:true,gaze:1,mood:"okay"}); $("#kid").innerHTML = child({sit:true,mood:"okay",gaze:-1});
      for(let n = 0; this.talking; n++){
        const big = n%2===0, g = add(big ? bubble(330,215,TALK[n%8],"M290 240 272 268 312 254") : bubble(500,330,TALK[n%8],"M462 352 440 372 474 366")); g.setAttribute("pointer-events","none"); next = false; const said = { plan:mouthPlan("We can play with it later today."), word:0, wordT:0, elapsed:0 }, lipsA = lipsOf("caregiver");
        // 说话的人：大人的嘴在动，孩子轻轻点头
        for(let i=0; i<3 && !next; i++) await anim(500, k => { const m = Math.abs(Math.sin(k*Math.PI*2)); if(big){ said.elapsed = (i+evenly(k))*500; lipsA.chat = mouthAt(said); } else $("#kid").setAttribute("transform",`translate(${K[0]} ${K[1]+4*m}) scale(.9)`); });
        lipsA.chat = null; await wait(350); g.remove(); if(this.talking) await wait(150);
      }
      this.busy = false; };
    wait(2500).then(() => { if(this.talking) chat(); });
    return [t => { if(t!=="talk") return; if(started){ next = true; tone(330,420,.2,.03); } else chat(); }, async () => { const r = $("#r-talk"); if(r) r.parentNode.remove(); $("#A").innerHTML = adult({sit:true,gaze:.7}); }]; // 聊的时候再点大人，就换下一个话题
  },
  /* 坐着把书打开，或者合上 */
  async openBook(on){ await anim(800, k => this.kidSit({ bare:true, read:on?k:1-k, gaze:0 })); if(!on){ await wait(150); this.kidSit({ noToy:true, gaze:0 }); } },
  async bookTime(){
    let i = 0; const P = PAGES[kid.book], L = P.length;
    const half = (n,s) => `<svg x="${s?0:-360}" y="-220" width="360" height="440" viewBox="${s*360} 0 360 440">${P[n%L]}</svg>`;
    // 玩具先交给家长，打开书，大大的书页再慢慢出现
    await this.give("toy"); await this.openBook(true); await wait(500);
    const big = add(`<g data-tap="book" role="button" tabindex="0" aria-label="Turn the page" transform="translate(452 372)">${sh(hand4(-386,-240,772,492,18),"#a8674e",{ew:18})}${[8,4,0].map(i => pt(`M${-370-i} ${-226+i}H${370+i}V${234+i}H${-370-i}Z`,"#f3ead3",1.6)).join("")}<g id="bk">${half(0,0)}${half(0,1)}</g><g id="flip"></g><path d="M0-220V220" stroke="#3b2418" stroke-opacity=".1" stroke-width="34"/><path d="M0-220V220" stroke="#3b2418" stroke-opacity=".5" stroke-width="3"/><g class="hint">${pt("M360 220H276Q330 198 360 136Z","#fffaf0",2.8)}</g></g>`); big.setAttribute("opacity",0); await anim(500, k => big.setAttribute("opacity",k));
    return [async t => { if(t!=="book" || this.busy) return; this.busy = true; const j = i+1; tone(520,430,.18,.02);
      $("#bk").innerHTML = half(i,0)+half(j,1);
      await anim(700, k => { $("#flip").innerHTML = k<.5 ? `<g transform="scale(${1-2*k} 1)">${half(i,1)}</g>` : k<1 ? `<g transform="scale(${2*k-1} 1)">${half(j,0)}</g>` : ""; });
      $("#bk").innerHTML = half(j,0)+half(j,1); i = j%L; this.busy = false; }, async () => { await anim(500, k => big.setAttribute("opacity",1-k)); big.remove(); await wait(200); await this.openBook(false); await wait(200); await this.give("toy",true); }];
  },

  /* 5-6. 站起来，和护士一起走过走廊 */
  async hallway(){
    if(!$("#pan")) this.drawRoom(); $("#N").setAttribute("opacity",1); $("#ndoor").setAttribute("transform","translate(-90 0) scale(.16 1)"); const rn = $("#r-nurse"); if(rn) rn.parentNode.remove();
    await Promise.all([this.bigSit(false,{gaze:.8}), wait(220).then(() => this.hop(false,{gaze:.8}))]); await wait(300); // 站起来
    const wa = walker($("#A"), step => adult({gaze:.8,step}), 705, .9), wk = walker($("#kid"), step => child({mood:"okay",gaze:.8,step}), 710, .9);
    // 候诊室的门窄，一个一个进：护士先往里走，孩子跟着，大人最后
    const nurse = step => adult({look:"nurse",gaze:.3,folder:true,step}), kidIn = step => child({mood:"okay",gaze:0,step}), bigIn = step => adult({gaze:0,step});
    (async () => { await stepIn(1300, { g:"#N", make:nurse, from:[6,606,.72], to:[0,578,.64] }); await fadeOut(700,"#N"); })();
    await anim(3600, k => { wk(385,1000,k); wa(200,800,k); });
    await stepIn(1500, { g:"#kid", make:kidIn, from:[1000,710,.9], to:[1000,576,.66] });
    fadeOut(700,"#kid"); await wait(150); await anim(1100, k => wa(800,1000,k));
    await stepIn(1500, { g:"#A", make:bigIn, from:[1000,705,.9], to:[1000,576,.66] });
    await wait(150); await fadeOut(700,"#A"); await wait(200); await fadeAway("hall.jpg");

    draw(`${bg("hall.jpg")}<g id="A"></g><g id="K"></g><g id="N2"></g>`);
    const n = walker($("#N2"), step => adult({look:"nurse",gaze:step?.8:-.6,folder:true,step}), 700, .85), a2 = walker($("#A"), step => adult({gaze:.8,step}), 700, .85), k2 = walker($("#K"), step => child({mood:"okay",gaze:.8,step}), 710, .85);
    n(440,440,0); a2(110,110,0); k2(265,265,0); fadeBack(); await wait(700); await sayAll(ACT2.walk);
    await anim(4600, k => { n(440,960,k); k2(265,745,k); a2(110,560,k); });
    // 护士先进，小人跟着，大人最后。第 3 幕从门里出来也是这个顺序
    await stepIn(1500, { g:"#N2", make:nurse, from:[960,700,.85], to:[960,580,.64] });
    fadeOut(700,"#N2"); await wait(150); await anim(1300, k => { k2(745,960,k); a2(560,745,k); });
    await stepIn(1500, { g:"#K", make:kidIn, from:[960,710,.85], to:[960,580,.64] });
    fadeOut(700,"#K"); await wait(150); await anim(1200, k => a2(745,960,k));
    await stepIn(1500, { g:"#A", make:bigIn, from:[960,700,.85], to:[960,580,.64] });
    await wait(150); await fadeOut(700,"#A"); await wait(500);
  }
};
