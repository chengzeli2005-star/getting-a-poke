"use strict";
/* 所有的画：衣服、玩具、书、家具、卡片。画笔在 ink.js。 */
/* 小人现在的样子和带的东西，后面几幕会继续用 */
const kid = {};
const freshKid = () => Object.assign(kid, { skin:"#c58a62", hair:"#35231c", shirt:"pajama", pants:"pajama", shoes:null, toy:null, book:null, feel:null, way:null, look:null, after:null, next:null, fly:null });
const SHIRTS = { pajama:"#9fc3dc", sun:"#edb23e", stripe:"#6aa877", heart:"#e3917a" };
const PANTS  = { pajama:"#9fc3dc", blue:"#56769b", gray:"#8f949b", brown:"#9a7450" };
const SHOES  = { red:"#d9634c", teal:"#2f9490", purple:"#7b6cc4" };
const ADULT = { skin:"#a8734e", hair:"#2f211c", shirt:"#b9593f" };

/* 一个头（卡片上的表情、小图里的人） */
const face = (mood="neutral", gaze=0, skin=kid.skin, hair=kid.hair) => headDraw({ mood, gaze, skin, hair, style:hair===kid.hair?"curly":hair===ADULT.hair?"crop":"soft", yaw:gaze*8 });
const limb = (x1,y1,x2,y2,c,w=32) => paintTube([[x1,y1],[(x1+x2)/2,(y1+y2)/2],[x2,y2]],w,w*.86,c,Math.abs(x1|0)%40,.35);
const at = (x,y,s,art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;

/* 衣服胸前的图案，中心在 0,0 */
const badge = id => ({
  pajama:[[-28,-26],[18,-34],[-6,2],[32,8],[-34,30],[8,38]].map(([x,y]) => ln(`M${x-5} ${y}h10M${x} ${y-5}v10`,3.4,"#fff",.9)).join(""),
  sun:`<circle r="16" fill="#fff4cf"/>${ln("M0-31V-24M0 24V31M-31 0H-24M24 0H31M-22-22l5 5M17 17l5 5M22-22l-5 5M-17 17l-5 5",5,"#fff4cf",1)}`,
  stripe:ln("M-70-32Q0-25 70-32M-70-5Q0 4 70-5M-70 24Q0 34 70 24",9,"#e3f0db",.85),
  heart:`<path d="M0 26C-44-4-24-32 0-12C24-32 44-4 0 26Z" fill="#fde5db"/>` }[id]);
const TORSO = "M-22-53Q-42-48-49-36C-55 0-56 38-60 72Q0 86 60 72C56 38 55 0 49-36Q42-48 22-53Q0-44-22-53Z";
const torsoOnly = id => sh(TORSO,SHIRTS[id],{ in:dark("M46-4Q46 40 38 90H80V-4Z",.09) })+ln("M-48 58Q-38 66-28 62M42-14Q36 26 43 54",2,INK,.35), torso = id => torsoOnly(id)+onShirt(id);
/* 衣服上的图案剪在衣服的形状里：转身时，条纹不会伸到衣服外面。dx：图案跟着身体转过去多少（条纹绕着身体一圈，不用挪） */
const onShirt = (id,dx=0) => `<g clip-path="url(#${clipOf(TORSO)})">${dx&&id!=="stripe"?`<g transform="translate(${dx.toFixed(1)} 0)">${badge(id)}</g>`:badge(id)}</g>`;
const collar = c => sh("M-24-52Q0-36 24-52L27-43Q0-22-27-43Z",tone2(c,-.35),{w:2.4});
/* 鞋：脚底在 0，鞋尖朝右 */
/* 脚转到哪个角度就画哪个样子：t=1 鞋尖朝右，0 正对着我们，-1 朝左。中间是连着变的，转身时脚不会一下子翻过去 */
const TOE = { up:[[-20,-25,-12,-28],[-25,-2,-21,-9],[-21,1,-17,1],[31,1,17,1],[35,-9,19.4,-5],[19,-13,17.1,-14.2],[8,-17,15.6,-20.4],[6,-29,12,-28]], sole:[[-22,-1,-19,-1],[33,-1,19,-1],[35,8,21,8],[28,8,15,8],[-17,8,-15,8],[-23,7,-21,8]], lace:[[8,-10,-6,-19],[15,-15,6,-19],[15,-6,-7,-13],[23,-10,7,-13]],
  bare:[[-18,2,-14,2],[-22,-20,-16,-21],[-6,-22,0,-23],[6,-16,8,-22],[20,-12,11.5,-15.8],[32,-8,15,-9.5],[28,2,14,2]], toes:[[20,-3,5,-2],[20,-7,5,-7],[14,-3,-5,-2],[14,-8,-5,-7]] };
const turnFoot = (t,draw) => { const q = Math.round(clamp(t,-1,1)*25)/25, k = Math.abs(q), P = L => L.map(([a,b,c,d]) => lerp(c,a,k).toFixed(1)+" "+lerp(d,b,k).toFixed(1)); return `<g transform="scale(${q<0?-1:1} 1)">${draw(P)}</g>`; };
const shoe = (c,t=1) => turnFoot(t, P => { const u = P(TOE.up), b = P(TOE.sole), l = P(TOE.lace); return sh(`M${u[0]}Q${u[1]} ${u[2]}L${u[3]}Q${u[4]} ${u[5]}Q${u[6]} ${u[7]}Z`,c,{w:2.6})+sh(`M${b[0]}L${b[1]}Q${b[2]} ${b[3]}L${b[4]}Q${b[5]} ${b[0]}Z`,"#fbf4e6",{w:2.4,edge:.06})+ln(`M${l[0]}L${l[1]}M${l[2]}L${l[3]}`,2.4,"#fffaf0",1); });

/* What hangs in the closet */
const shirtArt = id => torso(id)+[-1,1].map(d => { const P = [[d*44,-36],[d*56,-14],[d*70,24]]; return sleeve(P,31,29,SHIRTS[id],d,[d*30,-49],.45,d+9)+paintTube([[d*67,17],[d*72,29]],33,33,tone2(SHIRTS[id],-.25)); }).join("")+collar(SHIRTS[id]);
const pantsArt = id => sh("M-47-66Q0-61 47-66C52-20 54 30 56 70Q34 76 11 70L0-10-11 70Q-34 76-56 70C-54 30-52-20-47-66Z",PANTS[id])+ln("M-47-50Q0-45 47-50",3,"#fff",.55)+ln("M-54 58Q-34 63-13 58M54 58Q34 63 13 58",2,INK,.4);
const shoesArt = id => at(-46,30,1.35,shoe(SHOES[id]))+at(40,30,1.35,shoe(SHOES[id]));

/* 玩具的大小：抱起来要能放进臂弯里，所以宽的玩具小一点。fit：缩小多少，线条粗细不变 */
const fit = (k,art) => `<g transform="scale(${k})">${wc(art,6/k)}</g>`;
const BLOCKS = { base:`<g><rect x="-64" y="6" width="62" height="62" rx="9" fill="#4f86c6"/><rect x="2" y="6" width="62" height="62" rx="9" fill="#5fa777"/></g><circle cx="-33" cy="37" r="15" fill="#fff3c4"/><path d="M33 21 49 50H17Z" fill="#fff3c4" stroke="#fff3c4" stroke-width="4" stroke-linejoin="round"/>`, top:`<g><rect x="-31" y="-60" width="62" height="62" rx="9" fill="#d9634c"/></g><rect x="-13" y="-42" width="26" height="26" rx="4" fill="#fff3c4"/>` }; // 上面那块可以单独拿起来
const TOYS = {
  bear:`${[-1,1].map(d=>sh(`M${d*14}-58C${d*20}-80 ${d*46}-66 ${d*32}-46Z`,"#a9713f",{ in:`<circle cx="${d*27}" cy="-58" r="7" fill="#e0b98c"/>` })).join("")}${sh("M-30 4C-40 40-22 66 0 66C22 66 40 40 30 4Z","#a9713f",{ in:`<ellipse cy="36" rx="17" ry="20" fill="#e3bf93"/>` })}${sh("M-36-32C-36-64 36-64 36-32C36-6 20 4 0 4C-20 4-36-6-36-32Z","#b57b47",{ in:`<ellipse cy="-14" rx="16" ry="12.500" fill="#e8c89e"/>` })}${[-1,1].map(d=>sh(`M${d*24} 8C${d*48} 6 ${d*52} 32 ${d*34} 32Z`,"#b57b47")+sh(`M${d*8} 54C${d*10} 38 ${d*40} 42 ${d*36} 60C${d*32} 75 ${d*8} 74 ${d*8} 54Z`,"#b57b47",{ in:`<ellipse cx="${d*24}" cy="60" rx="7" ry="6" fill="#e3bf93"/>` })).join("")}<g fill="#33221b"><circle cx="-13" cy="-33" r="4"/><circle cx="13" cy="-33" r="4"/><path d="M-6-22Q0-26 6-22Q3-15 0-15Q-3-15-6-22Z"/></g>${ln("M0-15V-9M-7-7Q0-3 7-7",2.2)}${ln("M-26-48l4 6M-18-54l3 6M20-52l-4 6M-24 18l6 5M22 20l-6 5",2,"#6e4522",.7)}${sh("M-22 2Q0 12 22 2L20 12Q0 20-20 12Z","#4f8fa3",{w:2.4})}`,
  bunny:fit(0.82,`<g fill="#e6dff0"><ellipse cx="-14" cy="-72" rx="11" ry="32"/><ellipse cx="14" cy="-72" rx="11" ry="32"/><ellipse cy="28" rx="31" ry="35"/><circle cy="-24" r="32"/><circle cx="-31" cy="16" r="13"/><circle cx="31" cy="16" r="13"/><circle cx="-18" cy="60" r="15"/><circle cx="18" cy="60" r="15"/></g><g fill="#efb7c4"><ellipse cx="-14" cy="-70" rx="5" ry="21"/><ellipse cx="14" cy="-70" rx="5" ry="21"/><ellipse cy="-16" rx="5.500" ry="4"/></g><g fill="#2a2523"><circle cx="-12" cy="-29" r="4.500"/><circle cx="12" cy="-29" r="4.500"/></g>`),
  dino:fit(0.82,`<g fill="#5b9fcf"><path d="M30 40Q74 44 80 10Q58 26 28 6Z"/><ellipse cx="4" cy="26" rx="37" ry="36"/><path d="M-34 30Q-32-10-22-34L18-30Q18 0 34 14Z"/><ellipse cx="-14" cy="-40" rx="36" ry="27"/><circle cx="-14" cy="60" r="15"/><circle cx="24" cy="60" r="15"/></g><g fill="#f2b134"><circle cx="20" cy="-52" r="9"/><circle cx="28" cy="-30" r="9"/><circle cx="33" cy="-6" r="9"/></g><ellipse cx="-4" cy="32" rx="20" ry="23" fill="#cfe5f3"/><circle cx="-20" cy="-47" r="5" fill="#2a2523"/><path d="M-42-32Q-32-24-20-28" fill="none" stroke="#2a2523" stroke-width="4" stroke-linecap="round"/>`),
  blocks:fit(.6,BLOCKS.base+BLOCKS.top),
  car:fit(.64,`<path d="M-40-2-26-34Q-23-41-14-41H16Q24-41 29-35L48-2Z" fill="#d9634c"/><path d="M-27-4-17-29H-2V-4ZM6-4V-29H16L32-4Z" fill="#e4f3f8"/><rect x="-68" y="-6" width="136" height="42" rx="18" fill="#d9634c"/><circle cx="60" cy="10" r="7" fill="#fff3c4"/><g fill="#39424a"><circle cx="-36" cy="36" r="20"/><circle cx="36" cy="36" r="20"/></g><g fill="#dfe5e8"><circle cx="-36" cy="36" r="9"/><circle cx="36" cy="36" r="9"/></g>`),
  plane:fit(.66,`<g transform="rotate(-12)"><path d="M-52-6-68-44H-48L-26-10Z" fill="#7b6cc4"/><rect x="-62" y="-20" width="128" height="42" rx="21" fill="#f4ecd9"/><path d="M38-19Q64-17 66 0H36Z" fill="#cfe8f2"/><g fill="#7fb8d6"><circle cx="-26" cy="-3" r="7"/><circle cx="-4" cy="-3" r="7"/><circle cx="18" cy="-3" r="7"/></g><path d="M16 10H-14L-36 52H-14Z" fill="#7b6cc4" stroke="#7b6cc4" stroke-width="6" stroke-linejoin="round"/></g>`)
};
const cover = (c, art) => sh("M-46-58H46V60H-46Z","#fffaf0")+sh("M-50-62Q0-59 42-62Q40 0 42 58Q0 56-50 58Q-48 0-50-62Z",c,{ in:dark("M-52-66H-36V62H-52Z",.13) })+`<g transform="translate(4 -2)">${art}</g>`;
const COVER = {}; // 每本书封面的颜色和图
const BOOKS = {
  moon:(COVER.moon = ["#4b5a94",`<path d="M8-32A32 32 0 1 0 30 18A27 27 0 0 1 8-32Z" fill="#f8e6a0"/><circle cx="22" cy="-20" r="5" fill="#f8e6a0"/>`], cover(...COVER.moon)),
  boat:(COVER.boat = ["#64b1c4",`<path d="M-30 14H30L20 34H-20Z" fill="#d9634c"/><path d="M0 8V-36L26 4Z" fill="#fffaf0"/><path d="M-5 8V-22L-24 4Z" fill="#fff0c9"/>`], cover(...COVER.boat)),
  cat:(COVER.cat = ["#e8a33c",`<path d="M-26-30-10-20H10L26-30V8A26 24 0 0 1-26 8Z" fill="#5c4a45"/><g fill="#fff3c4"><circle cx="-10" cy="-2" r="5"/><circle cx="10" cy="-2" r="5"/></g><path d="M-6 12Q0 18 6 12" stroke="#fff3c4" stroke-width="4" fill="none" stroke-linecap="round"/>`], cover(...COVER.cat))
};

/* People stand with their feet on 0,0. step: 0 = still, otherwise walking phase.
   sit: 坐着；wave: 挥手（{ up, sw }，见 rig.js）；bare: 手里不拿东西 */
/* 坐着的裤子：胯、两条大腿、小腿连成一整条。F：两只脚踝的位置；k：坐下去多少（0 站，1 坐） */
const SEAT = { kid:[{ T:-112, hw:47, hy:-96, kx:26, kw:20, ky:-62, cy:-111, b:19.5 },{ T:-126, hw:58, hy:-108, kx:31, kw:23, ky:-86, cy:-95, b:18 }], big:[{ T:-232, hw:52, hy:-206, kx:30, kw:22, ky:-120, cy:-231, b:21 },{ T:-176, hw:72, hy:-156, kx:37, kw:27, ky:-126, cy:-139, b:20 }] };
const LIFT = -48; // 脚抬得比这里高（弯腰脱鞋时），膝盖也跟着抬一点
const seatPants = (F,c,kind,k=1,cuffs=true) => { const [a,b] = SEAT[kind], m = {}, f = v => v.toFixed(1); for(const q in a) m[q] = lerp(a[q],b[q],k);
  const one = (d,[fx,fy]) => { const X = v => f(d*v), up = Math.max(0,LIFT-fy)*.4, y = m.ky-up; return `M0 ${f(m.T)}H${X(m.hw*.8)}Q${X(m.hw+1)} ${f(m.T+3)} ${X(m.hw)} ${f(m.hy)}C${X(m.hw-1)} ${f(m.hy+13)} ${X(m.kx+m.kw+3)} ${f(y-8)} ${X(m.kx+m.kw)} ${f(y+6)}C${X(m.kx+m.kw)} ${f(y+17)} ${f(fx+d*(m.b+3))} ${f(y+14)} ${f(fx+d*(m.b+2))} ${f(Math.min(y+27,fy-2))}L${f(fx+d*m.b)} ${f(fy)}L${f(fx-d*m.b)} ${f(fy)}L${f(fx-d*(m.b+1))} ${f(Math.min(y+27,fy-2))}C${f(fx-d*(m.b+2))} ${f(y+15)} ${X(m.kx-m.kw)} ${f(y+16)} ${X(m.kx-m.kw)} ${f(y+4)}C${X(m.kx-m.kw-1)} ${f(y-7)} ${X(4)} ${f(m.cy+3)} 0 ${f(m.cy)}Z`; };
  const D = one(-1,F[0])+one(1,F[1]), sides = fn => fn(-1,F[0])+fn(1,F[1]);
  return `<path d="${D}" fill="${c}" stroke="${INK}" stroke-width="${(3+2.6*clamp(k*2.5,0,1)).toFixed(2)}" stroke-linejoin="round"/><path d="${D}" fill="${c}"/>${sides((d,[fx,fy]) => { const y = m.ky-Math.max(0,LIFT-fy)*.4; return `<path d="M${f(d*(m.kx+m.kw-1))} ${f(y+8)}Q${f(d*m.kx)} ${f(y+19)} ${f(d*(m.kx-m.kw+1))} ${f(y+7)}L${f(fx-d*m.b)} ${f(Math.min(y+22,fy))}V${f(fy)}H${f(fx+d*m.b)}V${f(Math.min(y+24,fy))}Z" fill="#3b2418" fill-opacity="${.17*k}"/><ellipse cx="${f(d*m.kx)}" cy="${f(y-7)}" rx="${f(m.kw*.72)}" ry="8" fill="#fff" fill-opacity="${.13*k}"/>`; })}<path d="${D}" fill="url(#wash)"/>${ln(sides((d,[fx,fy]) => { const y = m.ky-Math.max(0,LIFT-fy)*.4; return `M${f(d*(m.kx-m.kw*.55))} ${f(y+10)}Q${f(d*m.kx)} ${f(y+16)} ${f(d*(m.kx+m.kw*.6))} ${f(y+9)}M${f(d*4)} ${f(m.cy-1)}Q${f(d*m.kx*.75)} ${f(m.cy-5)} ${f(d*(m.hw-14))} ${f(m.cy-15)}`; })+`M0 ${f(m.cy)}V${f(m.cy-14)}`,2.1,INK,.42*k)}${cuffs?F.map(([fx,fy],i) => paintTube([[fx,fy-11],[fx,fy]],m.b*2+3,m.b*2+3,tone2(c,-.25),i*5)).join(""):""}`; };
/* 要打针的手臂：放松垂在身边。SPOT 是擦的地方（也是第 5 幕打针的地方） */
const armAt = t => [lerp(-51,-104,t), lerp(-212,-98,t)], SPOT = armAt(.42), CUFF = k => armAt(lerp(.9,.22,k)); // CUFF：袖口在哪里
const BANDAID = `<g transform="rotate(23)"><rect x="-12" y="-6" width="24" height="12" rx="4.500" fill="#8fd0d3" stroke="#4b352b" stroke-opacity=".8" stroke-width="1.800"/><rect x="-5" y="-4.500" width="10" height="9" rx="1.500" fill="#d5eff0"/></g>`; // 和手臂一样宽
/* 打开的书，从背面看：右边是封面，左边是封底 */
const openBook = id => { const [c,art] = COVER[id]; return `${sh("M0-40Q-30-46-54-52V38Q-26 42 0 50Q26 42 54 38V-52Q30-46 0-40Z","#fffaf0")}${sh("M0-34Q-26-40-50-46V34Q-26 38 0 46Z",c)}${sh("M0-34Q26-40 50-46V34Q26 38 0 46Z",c)}<g transform="translate(26 0) skewY(-13) scale(.52)">${art}</g>`; };
/* 正在打开的书：k=0 合着（和手里拿的一样），k=1 打开。封底从封面后面翻出来 */
const openingBook = (id,k) => { if(k<.004) return at(0,0,BOOK_S,BOOKS[id]); if(k>.996) return at(0,0,.95,openBook(id));
  const [c,art] = COVER[id], L = (a,b) => a+(b-a)*k, x = L(-31,0), t = L(-38.4,-32.3), b = L(36,43.7), T = L(-38.4,-43.7), B = L(36,32.3), X = x+L(57,47.5), Z = x+(X-x)*Math.cos(Math.PI*k), W = L(1.7,2.6), h = 3.8*k, u = 5.7*k;
  const f = (A,top,bot,C,Top,Bot) => "M"+[[A,top],[C,Top],[C,Bot],[A,bot]].map(p => p[0].toFixed(1)+" "+p[1].toFixed(1)).join("L")+"Z", side = (C,col,u=0,m=0,g=0) => { const d = Math.sign(C-x)||1, e = Math.min(L(4,6.2),Math.abs(C-x)/2-.1), all = f(x,t-u,b+m,C+d*g,T-u,B+m); return `<path d="${all}" fill="${tone2(col,.12)}"/>${e>0?`<path d="${f(x+d*e,t+e-u,b-e+m,C-d*e,T+e-u,B-e+m)}" fill="${col}"/>`:""}<path d="${all}" fill="url(#wash)" stroke="${INK}" stroke-width="${W.toFixed(2)}" stroke-opacity=".9" stroke-linejoin="round"/>`; };
  return side(Z,"#fffaf0",u,h,h)+side(Z,c)+side(X,"#fffaf0",u,L(1,3.8),L(2.5,3.8))+side(X,c)+`<path d="${f(x,t,b,x+9,t,b)}" fill="#3b2418" fill-opacity="${(.13*(1-k)).toFixed(3)}"/><g transform="translate(${L(2.5,24.7).toFixed(1)} ${L(-1.2,0).toFixed(1)}) skewY(${(-13*k).toFixed(1)}) scale(${L(.62,.494).toFixed(3)})">${art}</g>`; };
/* 脖子和领子：脖子往下变宽，接到肩膀上，再伸进领口里，中间没有横线。
   s、side：转身时一起往前移；neck：领子的样子（crew 圆领，v 护士服，coat 白大褂） */
function neckArt(K, skin, shirt, s=0, side=0, back=false, neck="crew"){ const w = 1-.17*side, X = x => (x*w+s*7).toFixed(1), p = (s*(K?10:14)).toFixed(1), trim = tone2(shirt,neck==="v"?.2:neck==="coat"?-.1:-.3);
  const T = K ? { n:15, top:-252, a:-233, c:-226, e:22, ey:-221, d:-203, bi:20, by:-225.5, bd:-205, bo:30, boy:-219, bod:-192 } : { n:18.5, top:-470, a:-434, c:-424, e:26, ey:-415, d:-394, bi:24, by:-419.5, bd:-398, bo:33, boy:-411, bod:-383 };
  if(back) return pt(`M${-T.bi} ${T.by}Q0 ${T.by+8} ${T.bi} ${T.by}L${T.bo} ${T.boy}Q0 ${T.boy+12} ${-T.bo} ${T.boy}Z`,trim);
  const side1 = `M${X(-T.n)} ${T.top}V${T.a}C${X(-T.n)} ${T.c} ${X(-T.n-3)} ${T.c+4} ${X(-T.e)} ${T.ey}`, side2 = `${X(T.e)} ${T.ey}C${X(T.n+3)} ${T.c+4} ${X(T.n)} ${T.c} ${X(T.n)} ${T.a}V${T.top}Z`, tip = neck==="v" ? -364 : 0;
  const skinArt = pt(side1+(tip?`L${p} ${tip}L`:`Q${p} ${T.d} `)+side2,skin)+`<path d="M${X(-T.n+1)} ${T.a-10}V${T.a+(K?4:8)}Q${X(0)} ${T.a+(K?11:20)} ${X(T.n-1)} ${T.a+(K?4:8)}V${T.a-10}Z" fill="#3b2418" fill-opacity=".15"/>`;
  if(neck==="v") return skinArt+ln(`M${X(-13)} -405q6 4 11 2M${X(13)} -405q-6 4-11 2`,1.8,INK,.28)+pt(`M${X(-T.bi)} ${T.by}L${p} -371L${X(T.bi)} ${T.by}L${X(T.bo+1)} ${T.boy}L${p} -354L${X(-T.bo-1)} ${T.boy}Z`,trim,2.4);
  if(neck==="coat"){ const lap = d => pt(`M${X(d*26)} ${T.by+3}L${X(d*39)} -388L${X(d*28)} -381L${X(d*33)} -372L${p} -322L${p} -338Z`,"#fffdf6",2.4), wing = d => pt(`M${X(d*T.bi)} ${T.by-1}L${p} -399L${X(d*15)} -379L${X(d*31)} -409Z`,"#93b8d4",2.4); return skinArt+pt(`M${X(-26)} -413Q${p} -396 ${X(26)} -413L${p} -336Z`,"#7fa8c9",2.4)+lap(-1)+lap(1)+wing(-1)+wing(1); }
  return skinArt+pt(`M${X(-T.bi)} ${T.by}Q${p} ${T.bd} ${X(T.bi)} ${T.by}L${X(T.bo)} ${T.boy}Q${p} ${T.bod} ${X(-T.bo)} ${T.boy}Z`,trim,2.4); }
/* 大人的样子。id 决定嘴巴和气泡跟着谁 */
const waves2 = c => ln([...Array(7)].map((_,i)=>`M-62 ${-376+i*24}q10-8 20 0t20 0t20 0t20 0t20 0t20 0`).join(""),3,c,.5);
const LOOKS = {
  caregiver:{ id:"caregiver", ...ADULT, pants:"#59617a", shoes:"#7a5138", style:"crop", inside:waves2("#e39a7d"), rib:true },
  nurse:{ id:"nurse", skin:"#f0c6a2", hair:"#9a5a30", shirt:"#4b9f9c", pants:"#3a8582", shoes:"#f3efe4", style:"bun", sleeve:.4, blush:.28, freckles:true,
    inside:[[-34,-352],[-8,-326],[-40,-300],[10,-284],[-20,-258],[42,-262],[-46,-232],[20,-228]].map(([x,y])=>`<path d="M${x} ${y+5}C${x-9} ${y-3} ${x-3} ${y-8} ${x} ${y-3}C${x+3} ${y-8} ${x+9} ${y-3} ${x} ${y+5}Z" fill="#a9dcd3"/>`).join(""),
    neck:"v", on:`${sh("M12-340H46V-302Q29-294 12-302Z","#5fb0ac",{w:2.4})}<g transform="translate(30 -348) rotate(4)">${sh("M-13-14H13V20H-13Z","#fffaf0",{w:2.2})}<circle cy="-3" r="6" fill="#f0c6a2"/>${ln("M-7 12H7",3,"#7fa9a6",1)}</g>` },
  doctor:{ id:"doctor", skin:"#d9a877", hair:"#a8a29a", shirt:"#fbf8ef", pants:"#6a6076", shoes:"#5a4438", style:"short", neck:"coat",
    on:`${sh("M-60-268Q0-256 60-268L70-152Q40-142 8-150L0-204-8-150Q-40-142-70-152Z","#fbf8ef")}${ln("M-52-265Q0-255 52-265",8,"#fbf8ef",1)}${ln("M0-324V-204",2.4,INK,.7)}${sh("M-52-246H-20V-216Q-36-210-52-216Z","#fffdf6",{w:2})}${sh("M20-246H52V-216Q36-210 20-216Z","#fffdf6",{w:2})}${ln("M-46-300Q-38-280-44-262M48-320Q42-296 48-276",2,INK,.3)}<circle cx="5" cy="-300" r="3" fill="#8a7a6a"/><circle cx="5" cy="-270" r="3" fill="#8a7a6a"/>` },
  desk:{ id:"desk", skin:"#8a5a3c", hair:"#6b6460", shirt:"#8a7bc0", pants:"#59617a", shoes:"#5a4438", style:"soft",
    face:`<g fill="none" stroke="#8a4a3a" stroke-width="4"><circle cx="-21.500" cy="0" r="17"/><circle cx="21.500" cy="0" r="17"/><path d="M-4.500-1Q0-4 4.500-1"/></g>` },
  other1:{ id:"o1", skin:"#ecc09a", hair:"#c08a48", shirt:"#7f9cc4", pants:"#6a6076", shoes:"#5a4438", style:"soft" },
  other2:{ id:"o2", skin:"#7a4e36", hair:"#2a1f1b", shirt:"#d0a848", pants:"#5f6e5f", shoes:"#5a4438", style:"crop" }
};
/* 手画的圆角方框：四条边有一点点弯 */
const hand4 = (x,y,w,h,r=26) => { const b = Math.min(3,w*.012+1), f = (...p) => p.map(v => +v.toFixed(1)).join(" "); return `M${f(x+r,y+1)}Q${f(x+w*.5,y-b,x+w-r,y+.5)}Q${f(x+w-1,y,x+w,y+r)}Q${f(x+w+b,y+h*.5,x+w-1,y+h-r*1.1)}Q${f(x+w-1,y+h,x+w-r*1.1,y+h)}Q${f(x+w*.5,y+h+b,x+r*.9,y+h-1)}Q${f(x,y+h,x+.5,y+h-r)}Q${f(x-b,y+h*.5,x,y+r*1.1)}Q${f(x+1,y+1,x+r,y+1)}Z`; };
const disc = (x,y,r) => { const k = r*.56, f = (...p) => p.map(v => +v.toFixed(1)).join(" "); return `M${f(x,y-r)}C${f(x+k,y-r-1,x+r+1,y-k,x+r,y+1)}C${f(x+r,y+k,x+k+1,y+r,x+1,y+r)}C${f(x-k,y+r+1,x-r-1,y+k,x-r,y)}C${f(x-r,y-k,x-k-1,y-r,x,y-r)}Z`; }; // 手画的圆
/* 纸纹：米白色的纸用暖色的；有颜色的底（tint）用和人物一样的，淡一点 */
const grain = (d,tint) => `<path class="grain" d="${d}" fill="url(#${tint?"wash":"paper"})" ${tint?`opacity="${tint}"`:""} pointer-events="none"/>`;

/* ---------- 提前画好的水彩背景（原稿在 art-source）----------
   名字 → 在画面里的位置 [x, y, 宽, 高]，后面两个颜色是图片上面和下面再往外的地方用的 */
const PLACE = {
  "home.jpg":[-700,-300,2600,1450,"#fbf3e2","#d9b080"], "closet.jpg":[-700,-300,2600,1450,"#f6f8f6","#d9b080"], "shelf.jpg":[-700,-300,2600,1450,"#f8f8ee","#d9b080"],
  "sky.jpg":[-700,-460,2600,1100,"#c4e0ea","#f1f3e6"], "far.webp":[-700,340,2700,260], "hills.webp":[-700,420,3200,200], "street.webp":[-700,20,4500,742], "verge.webp":[-700,732,4500,460,null,"#93c07c"],
  "car-top.webp":[-262,-296,524,170], "car-body.webp":[-262,-172,524,186], "wheel.webp":[-50,-50,100,100],
  "clinic.jpg":[-700,-300,2600,1450,"#cfe6ee","#e6dbc3"], "desk.jpg":[-700,-300,2600,1450,"#fbf6ea","#dcae74"], "counter.webp":[540,240,680,490], "waiting.jpg":[-700,-300,3500,1450,"#fbf6ea","#cfc3a2"], "hall.jpg":[-700,-300,2600,1450,"#fbf6ea","#dcae74"],
  "exam.jpg":[-700,-300,2600,1450,"#d6e9df","#d3aa74"], "corner.jpg":[-700,-300,3000,1450,"#d6e9df","#d3aa74"], "exam-door.png":[-100,154,200,442] };
for(const b of ["moon","boat","cat"]) for(const i of [0,1,2]) PLACE[`page-${b}${i}.jpg`] = [0,0,720,440];
const img = n => { const [x,y,w,h,up,low] = PLACE[n]; return `${up?`<rect x="${x-1500}" y="${y-1500}" width="${w+3000}" height="1504" fill="${up}"/><rect x="${x-1500}" y="${y+h-4}" width="${w+3000}" height="1504" fill="${low}"/>`:""}<image href="art/${n}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`; };
/* 先载入；换画面时等图片准备好再显示，就不会空一下 */
const ART = {}; for(const n of ["wash.png","wash-big.webp","paper.webp",...Object.keys(PLACE)]) (ART[n] = new Image()).src = "art/"+n;
for(let i=0;i<220;i++) newDye(); // 先准备好一批水彩纹理
const need = names => guard(Promise.race([Promise.all(names.map(n => ART[n].decode ? ART[n].decode().catch(() => {}) : 0)), new Promise(ok => setTimeout(ok,2500))]));

/* Tap cards and the "go on" arrow */
const card = (id,label,x,y,w,h,art,cls="") => `<g class="${cls}" id="c-${id}" data-tap="${id}" data-drag role="button" tabindex="0" aria-label="${label}"><path class="frame" data-mid="${x+w/2}" d="${hand4(x,y,w,h)}"/>${grain(hand4(x,y,w,h))}<g transform="translate(${x+w/2} ${y+h/2})" pointer-events="none">${art}</g></g>`;
const button = (x,y,r) => { const d = disc(x,y,r); return `<path class="frame" d="${d}" style="fill:#3f8d86;stroke:${INK};stroke-width:3.5"/>${grain(d,.7)}`; }; // 圆按钮
const arrow = (x,y,r=60) => `<g class="hint" data-tap="next" role="button" tabindex="0" aria-label="Go on">${button(x,y,r)}<path transform="translate(${x} ${y}) scale(${r/68})" d="M-27 1Q0-3 25 0M4-25Q14-10 28 0Q15 10 3 25" stroke="#fffaf0" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`;

/* 其他小朋友（坐着），只是背景 */
const otherChild = (skin,hair,shirt,pants) => `${at(-27,-13,.9,`<g transform="scale(-1 1)">${shoe("#d9634c")}</g>`)}${at(27,-13,.9,shoe("#d9634c"))}${seatPants([[-27,-31.5],[27,-31.5]],pants,"kid")}${at(0,-222,1,`<g transform="scale(1 .885) translate(0 52)">${sh(TORSO,shirt)}</g>`)}${[-1,1].map(d=>sleeve(soften([[d*44,-208],[d*72,-164],[d*46,-120]]),31,26,shirt,d,[d*30,-221],.4)).join("")}${at(-42,-114,.9,HAND(skin))}${at(42,-114,.9,HAND(skin))}${neckArt(true,skin,shirt)}<g transform="translate(0 -290)">${face("okay",-.5,skin,hair)}</g>`;
const HAND = c => sh("M-13-10C-17 6-11 19 0 19C11 19 17 8 13-10Z",c,{w:2.4})+ln("M-4 9v8M4 9v8",1.8,INK,.5);
/* 一圈小点，下面垫一点点白，在哪种背景上都看得清 */
const dots = (x,y,r,o="") => `<g class="hint" ${o}><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fffaf0" stroke-opacity=".85" stroke-width="15" stroke-dasharray=".1 24" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#2f7f79" stroke-width="9" stroke-dasharray=".1 24" stroke-linecap="round"/></g>`;
/* 点这里的提示圈。area 是真正能点的范围（整个人、整扇门），比圈大，点哪里都算 */
const ring = (id,label,x,y,r,area) => `<g id="r-${id}" data-tap="${id}" role="button" tabindex="0" aria-label="${label}">${area?`<rect x="${area[0]}" y="${area[1]}" width="${area[2]}" height="${area[3]}" rx="30" fill="transparent"/>`:""}<circle cx="${x}" cy="${y}" r="${r+14}" fill="transparent"/>${dots(x,y,r)}</g>`;
/* 三本图画书：没有字，每本三个画面，720 x 440，图片在 art 文件夹 */
const PAGES = Object.fromEntries(["moon","boat","cat"].map(b => [b,[0,1,2].map(i => img(`page-${b}${i}.jpg`))]));

/* ---------- 三个缓解方法的图：第 4 幕选，第 5 幕用 ---------- */
const ballArt = r => wc(`<circle r="${r}" fill="#7b6cc4"/><ellipse cx="${-r*.3}" cy="${-r*.38}" rx="${r*.3}" ry="${r*.18}" fill="#a99ce3" transform="rotate(-25)"/>`);
const wandArt = `${ln("M0 34V118",18,INK,.95)}${ln("M0 34V118",12.5,"#e8855c",1)}<circle r="32" fill="#cfeaf5" fill-opacity=".6"/><circle r="32" fill="none" stroke="${INK}" stroke-width="16" stroke-opacity=".95"/><circle r="32" fill="none" stroke="#e8855c" stroke-width="10.500"/><path d="M-26-20Q-14-34 4-33" stroke="#fbd3bd" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const bub = (x,y,r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#e2f3f8" fill-opacity=".6" stroke="#5f93a8" stroke-width="2.400" stroke-opacity=".85"/><path d="M${r*.62} ${r*.2}Q${r*.5} ${r*.62} ${r*.05} ${r*.7}" stroke="#f0b7c4" stroke-width="${r*.12}" stroke-opacity=".7" fill="none" stroke-linecap="round"/><path d="M${-r*.55} ${-r*.2}Q${-r*.42} ${-r*.6} ${-r*.02} ${-r*.66}" stroke="#fff" stroke-width="${Math.max(2,r*.15)}" fill="none" stroke-linecap="round"/></g>`;
/* I Spy 的图，900 x 520 */
const SPY = [
  { id:"balloon", c:"red", n:"balloon", x:170, y:125, r:84, art:`<path d="M0 56Q14 84-4 116" stroke="#7b7b7b" stroke-width="4" fill="none"/><ellipse rx="47" ry="57" cy="-4" fill="#d8433b"/><path d="M-9 60 0 48 9 60Z" fill="#d8433b"/>` },
  { id:"star", c:"yellow", n:"star", x:690, y:105, r:78, art:`<path d="M0-56 16-19 56-17 25 9 35 49 0 27-35 49-25 9-56-17-16-19Z" fill="#f5c52c" stroke="#f5c52c" stroke-width="8" stroke-linejoin="round"/>` },
  { id:"fish", c:"blue", n:"fish", x:710, y:400, r:84, art:`<path d="M36 0 74-30V30Z" fill="#1f5fae"/><ellipse rx="53" ry="33" fill="#2f78d0"/><circle cx="-28" cy="-8" r="6" fill="#fff"/><circle cx="-29" cy="-8" r="3" fill="#222"/>` },
  { id:"dog", c:"brown", n:"dog", x:425, y:335, r:92, art:`<path d="M52 8Q82-10 76-38" stroke="#8a5a34" stroke-width="13" stroke-linecap="round" fill="none"/><rect x="-42" y="-10" width="100" height="50" rx="24" fill="#a06b40"/><path d="M-26 34V64M-6 36V64M28 36V64M46 34V64" stroke="#8a5a34" stroke-width="14" stroke-linecap="round"/><circle cx="-46" cy="-26" r="33" fill="#a06b40"/><ellipse cx="-22" cy="-24" rx="11" ry="25" fill="#704524"/><circle cx="-56" cy="-32" r="5" fill="#222"/><circle cx="-77" cy="-20" r="7" fill="#222"/>` },
  { id:"flower", c:"purple", n:"flower", x:150, y:390, r:84, art:`<path d="M0 10V74M0 50Q24 34 34 44" stroke="#4d8f4b" stroke-width="9" stroke-linecap="round" fill="none"/><g fill="#9458b8"><circle cy="-46" r="22"/><circle cx="25" cy="-26" r="22"/><circle cx="16" cy="4" r="22"/><circle cx="-16" cy="4" r="22"/><circle cx="-25" cy="-26" r="22"/></g><circle cy="-20" r="16" fill="#f6e3a1"/>` },
  /* 下面这些没有 x、y：不在卡片的小图里，只在玩的时候随机出现 */
  { id:"bird", c:"blue", n:"bird", art:`<path d="M34 4 74-14 68 18Z" fill="#1f5fae"/><ellipse rx="44" ry="34" fill="#2f78d0"/><circle cx="-34" cy="-26" r="25" fill="#2f78d0"/><path d="M-56-30-80-22-56-14Z" fill="#f2a33a"/><path d="M-4-8Q34-14 30 18Q4 26-4-8Z" fill="#1f5fae"/><circle cx="-40" cy="-32" r="5" fill="#222"/><path d="M-8 32V50M10 32V50" stroke="#f2a33a" stroke-width="6" stroke-linecap="round"/>` },
  { id:"butterfly", c:"purple", n:"butterfly", art:`<g fill="#9458b8"><ellipse cx="-32" cy="-20" rx="32" ry="28" transform="rotate(25 -32 -20)"/><ellipse cx="32" cy="-20" rx="32" ry="28" transform="rotate(-25 32 -20)"/><ellipse cx="-24" cy="26" rx="22" ry="24"/><ellipse cx="24" cy="26" rx="22" ry="24"/></g><g fill="#d9b8ea"><circle cx="-34" cy="-22" r="11"/><circle cx="34" cy="-22" r="11"/></g><path d="M0-28V38" stroke="#4b3a5a" stroke-width="13" stroke-linecap="round"/><path d="M-2-34Q-8-54-20-58M2-34Q8-54 20-58" stroke="#4b3a5a" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  { id:"duck", c:"yellow", n:"duck", art:`<path d="M-44 4Q-40 44 6 44Q56 44 66-10Q40 8 10-2Z" fill="#f5c52c"/><circle cx="-28" cy="-24" r="28" fill="#f5c52c"/><path d="M-52-24-80-14-52-8Z" fill="#e8784f"/><path d="M4 12Q30 32 46 6" stroke="#d99f16" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="-36" cy="-30" r="5" fill="#222"/>` },
  { id:"frog", c:"green", n:"frog", art:`<ellipse cx="-42" cy="26" rx="22" ry="16" fill="#2f7d3c"/><ellipse cx="42" cy="26" rx="22" ry="16" fill="#2f7d3c"/><ellipse cy="12" rx="48" ry="36" fill="#3f9a4d"/><circle cx="-24" cy="-26" r="17" fill="#3f9a4d"/><circle cx="24" cy="-26" r="17" fill="#3f9a4d"/><circle cx="-24" cy="-28" r="10" fill="#fff"/><circle cx="24" cy="-28" r="10" fill="#fff"/><circle cx="-24" cy="-28" r="5" fill="#222"/><circle cx="24" cy="-28" r="5" fill="#222"/><path d="M-22 10Q0 28 22 10" stroke="#1f5a2a" stroke-width="5" fill="none" stroke-linecap="round"/>` },
  { id:"apple", c:"red", n:"apple", art:`<path d="M0-26C-26-48-62-30-54 10C-48 42-22 58 0 46C22 58 48 42 54 10C62-30 26-48 0-26Z" fill="#d8433b"/><path d="M0-26Q-2-46 8-58" stroke="#7a4f2c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M8-42Q30-64 46-50Q34-32 8-42Z" fill="#4d8f4b"/><ellipse cx="-28" cy="-6" rx="8" ry="14" fill="#fff" opacity=".45" transform="rotate(20 -28 -6)"/>` },
  { id:"pumpkin", c:"orange", n:"pumpkin", art:`<path d="M0-34Q-4-54 12-60" stroke="#4d7a3a" stroke-width="12" fill="none" stroke-linecap="round"/><g fill="#ec8a2c" stroke="#c96a16" stroke-width="4"><ellipse cx="-34" cy="8" rx="28" ry="38"/><ellipse cx="34" cy="8" rx="28" ry="38"/><ellipse cy="8" rx="28" ry="42"/></g>` }
];
const spyBack = `${sh("M22 0H878Q900 0 900 22V498Q900 520 878 520H22Q0 520 0 498V22Q0 0 22 0Z","#dcedf3",{w:11,edge:0})}${pt("M2 290Q210 195 440 262T898 236V498Q898 518 878 518H22Q2 518 2 498Z","#b9d79b",9)}${pt("M550 412C552 306 878 306 880 412C878 518 552 518 550 412Z","#c4e2ee",9)}`;
const WAYS = {
  ball:ballArt(66),
  bubbles:`<g transform="translate(-34 -30) scale(.95)">${wandArt}</g>${bub(34,-46,23)}${bub(58,16,16)}${bub(8,-84,12)}`,
  spy:`<g transform="translate(-104 -66) scale(.232)">${spyBack}${SPY.filter(i=>i.x).map(i=>at(i.x,i.y,1,wc(i.art))).join("")}</g>${ln("M60 48L90 82",20,INK,.95)}${ln("M62 50L89 80",13.5,"#c0905f",1)}<circle cx="26" cy="12" r="44" fill="#fff" fill-opacity=".4"/><circle cx="26" cy="12" r="44" fill="none" stroke="${INK}" stroke-width="14"/><circle cx="26" cy="12" r="44" fill="none" stroke="#8fa9b0" stroke-width="8.500"/><path d="M-2-6Q6-20 22-22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`
};
