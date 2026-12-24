"use strict";
/* 水彩画风的“画笔”：线条、颜色、纸纹。人物和小东西都用它画；背景是提前画好的图片，在 art 文件夹里 */
const INK = "#4b352b", TAU = Math.PI*2;
/* 固定的“随机数”：每次画出来都一样，不会抖 */
const rnd = s => () => (s = (s*16807)%2147483647)/2147483647;
const mixHex = (a,b,t) => "#"+[1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
const TONE = {}, tone2 = (c,k=.14) => TONE[c+k] || (TONE[c+k] = mixHex(c,k<0?"#fffaf0":"#3b2418",Math.abs(k))); // 深一点；负数是浅一点
/* 固定形状的裁剪范围，只建一次，放在页面里 */
const CLIPS = {}; let clipN = 0;
function clipOf(d){ if(CLIPS[d]) return CLIPS[d]; const id = CLIPS[d] = "k"+(++clipN), c = document.createElementNS("http://www.w3.org/2000/svg","clipPath"), p = document.createElementNS("http://www.w3.org/2000/svg","path"); c.id = id; p.setAttribute("d",d); c.append(p); document.getElementById("inkdefs").append(c); return id; }
const ln = (d,w=2.6,c=INK,op=.88) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${op}" stroke-linecap="round" stroke-linejoin="round"/>`;
/* 一块颜色：底色 → 边上颜料深一点 → 里面的花纹 → 水彩纹理 → 细线 */
const sh = (d,c,o={}) => `<path d="${d}" fill="${c}"/><g clip-path="url(#${clipOf(d)})"><path d="${d}" fill="none" stroke="#3b2418" stroke-opacity="${o.edge??.12}" stroke-width="${o.ew||13}"/>${o.in||""}</g><path d="${d}" fill="url(#wash)" stroke="${INK}" stroke-width="${o.w||2.8}" stroke-opacity=".9" stroke-linejoin="round"/>`;
const dark = (d,op=.13) => `<path d="${d}" fill="#3b2418" fill-opacity="${op}"/>`;
/* 手臂和腿：沿着几个点画，两头粗细不一样，边线有一点点不直，像手画的 */
const WOB = Array.from({length:64},(r => () => r()*2-1)(rnd(9)));
function soften(P, r=.42){ if(P.length<3) return P; const [a,b,c] = P, m = (p,q,k) => [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k], u = m(b,a,r), v = m(b,c,r), q = k => m(m(u,b,k),m(b,v,k),k); return [a,m(a,u,.5),u,q(.25),q(.5),q(.75),v,m(v,c,.5),c]; }
const long = P => P.slice(1).reduce((s,p,i) => s+Math.hypot(p[0]-P[i][0],p[1]-P[i][1]),0);
function sub(P,f,g=0){ const L = long(P), out = []; let s = 0; const at = t => { let q = 0; for(let i=1;i<P.length;i++){ const l = Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); if(q+l>=t-.001 || i===P.length-1){ const k = l?Math.min(1,(t-q)/l):0; return [P[i-1][0]+(P[i][0]-P[i-1][0])*k,P[i-1][1]+(P[i][1]-P[i-1][1])*k]; } q += l; } };
  out.push(at(g*L)); for(let i=1;i<P.length-1;i++){ s += Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); if(s>g*L+2 && s<f*L-2) out.push(P[i]); } out.push(at(f*L)); return out; }
function tube(P,w1,w2,seed=0,cap=0){ const n = P.length-1, l = [], r = []; let q = [0,1];
  const N = P.map((p,i) => { const a = P[Math.max(0,i-1)], b = P[Math.min(n,i+1)], dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx,dy); if(d>.01) q = [-dy/d,dx/d]; return q; });
  P.forEach((p,i) => { const w = (w1+(w2-w1)*i/n)/2; l.push([p[0]+N[i][0]*(w+WOB[(seed+i*3)%64]*.7),p[1]+N[i][1]*(w+WOB[(seed+i*3)%64]*.7)]); r.push([p[0]-N[i][0]*(w+WOB[(seed+i*3+1)%64]*.7),p[1]-N[i][1]*(w+WOB[(seed+i*3+1)%64]*.7)]); });
  const f = p => p[0].toFixed(1)+" "+p[1].toFixed(1), curve = A => A.map((p,i) => i===0?"":i===A.length-1?"L"+f(p):"Q"+f(p)+" "+f([(p[0]+A[i+1][0])/2,(p[1]+A[i+1][1])/2])).join("");
  const top = [P[0][0]+N[0][1]*-w1*cap+0, P[0][1]+N[0][0]*w1*cap]; r.reverse(); return `M${f(l[0])}${curve(l)}L${f(r[0])}${curve(r)}${cap?`Q${f(top)} ${f(l[0])}`:""}Z`; }
/* 手臂弯得很急的时候，里面那条边会打一个小结。把打结的那几个点并到一起，线就干净了 */
function smoothBend(u,P){ for(let i=1;i<u.length;i++){ if((u[i][0]-u[i-1][0])*(P[i][0]-P[i-1][0])+(u[i][1]-u[i-1][1])*(P[i][1]-P[i-1][1])>=0) continue; let j = i; while(j+1<u.length && (u[j+1][0]-u[j][0])*(P[j+1][0]-P[j][0])+(u[j+1][1]-u[j][1])*(P[j+1][1]-P[j][1])<0) j++;
    const m = [0,1].map(q => { let s = 0; for(let n=i-1;n<=j;n++) s += u[n][q]; return s/(j-i+2); }); for(let n=i-1;n<=j;n++) if(n>0 && n<u.length-1) u[n] = m; i = j; } return u; }
/* 并到一起的点只留一个：这样手肘里侧是圆的，不会有尖角 */
const single = A => A.filter((p,i) => !i || Math.abs(p[0]-A[i-1][0])+Math.abs(p[1]-A[i-1][1])>.05);
/* 袖子：和衣服是同一块布，肩膀那里不画线。N 是靠近脖子的肩膀点（没有就从肩膀开始），d 是左右；
   外侧的线从肩膀一直画到袖口，内侧的线只从腋下开始画。from：从上臂的第几个点开始画，用来在玩具前面再画一次。out(点)：这个点在不在衣服外面。袖子一离开衣服就要有线，不然腋下会像裂开一样 */
function sleeve(P,w1,w2,c,d,N,open,seed=0,out,from=0){ const n = P.length-1, f = p => p[0].toFixed(1)+" "+p[1].toFixed(1), o = [], u = []; let q = [0,1];
  P.forEach((p,i) => { const a = P[Math.max(0,i-1)], b = P[Math.min(n,i+1)], dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx,dy); if(l>.01) q = [dy/l*d,-dx/l*d]; const w = (w1+(w2-w1)*i/n)/2+WOB[(seed+i*3)%64]*.6; o.push([p[0]+q[0]*w,p[1]+q[1]*w]); u.push([p[0]-q[0]*w,p[1]-q[1]*w]); }); smoothBend(u,P); smoothBend(o,P);
  const curve = B => { const A = single(B); return A.map((p,i) => i===0?"":i===A.length-1?"L"+f(p):"Q"+f(p)+" "+f([(p[0]+A[i+1][0])/2,(p[1]+A[i+1][1])/2])).join(""); }, L = long(P); let s = 0, k = n, st = u[0], hit = false; for(let i=1;i<=n;i++){ const l = Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); if(s+l>=L*open){ const t = l?(L*open-s)/l:0; k = i; st = [u[i-1][0]+(u[i][0]-u[i-1][0])*t,u[i-1][1]+(u[i][1]-u[i-1][1])*t]; break; } s += l; }
  if(out) find: for(let i=1;i<=k;i++){ const a = u[i-1], b = i===k ? st : u[i], l = Math.hypot(b[0]-a[0],b[1]-a[1]), m = Math.ceil(l/1.5); for(let j=0;j<=m;j++){ const p = [a[0]+(b[0]-a[0])*j/(m||1),a[1]+(b[1]-a[1])*j/(m||1)]; if(out(p)){ k = i; st = p; hit = true; break find; } } }
  // 手肘弯得很急、又贴着衣服的时候，里侧那条线从弯的地方开始画，不多出一小截尖角
  const inner = single([st,...u.slice(k)]); if(!hit && inner.length>2){ const [a,b,e] = inner, x = b[0]-a[0], y = b[1]-a[1], z = e[0]-b[0], v = e[1]-b[1], t = Math.min(1,Math.max(0,(.5-(x*z+y*v)/(Math.hypot(x,y)*Math.hypot(z,v)||1))/.7)); inner[0] = [a[0]+x*t,a[1]+y*t]; }
  if(from){ const F = Math.min(from,n), cut = A => [[(A[F-1][0]+A[F][0])/2,(A[F-1][1]+A[F][1])/2],...A.slice(F)], o1 = cut(o), u1 = cut(u), r = [...u1].reverse(), all = `M${f(o1[0])}${curve(o1)}L${f(r[0])}${curve(r)}Z`, I = k<F ? u1 : inner;
    return `<path d="${all}" fill="${c}"/><path d="${all}" fill="url(#wash)"/>${ln(`M${f(o1[0])}${curve(o1)}M${f(I[0])}${curve(I)}`,2.8,INK,.9)}`; }
  const back = [P[0][0]-(P[1][0]-P[0][0])*.35,P[0][1]-(P[1][1]-P[0][1])*.35], top = N ? `M${f(N)}Q${f([N[0]+(o[0][0]-N[0])*.75,N[1]+(o[0][1]-N[1])*.12])} ${f(o[1])}` : "", O = N ? top+curve(o.slice(1)) : `M${f(back)}Q${f([o[0][0]+(back[0]-P[0][0]),o[0][1]+(back[1]-P[0][1])])} ${f(o[0])}`+curve(o), I = `M${f(inner[0])}`+curve(inner), u2 = [...u].reverse();
  const all = N ? `${O}L${f(u2[0])}${curve(u2)}L${f(N)}Z` : `M${f(o[0])}${curve(o)}L${f(u2[0])}${curve(u2)}Q${f(back)} ${f(o[0])}Z`;
  return `<path d="${all}" fill="${c}"/><path d="${all}" fill="url(#wash)"/>${ln(O+I,2.8,INK,.9)}`; }
/* 会随着转身变化的小块（脖子、领子）：不用裁剪 */
const pt = (d,c,w=2.6) => `<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#wash)" stroke="${INK}" stroke-width="${w}" stroke-opacity=".9" stroke-linejoin="round"/>`;
/* 手臂的一段，从第 j 个点画到末尾，起点那头不画线，所以能和前一段接成一条 */
function armBit(P,w1,w2,c,d,j=0,seed=0,rim=0){ const n = P.length-1, f = p => p[0].toFixed(1)+" "+p[1].toFixed(1), mid = (a,b,k=.5) => [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]; let q = [0,1];
  const side = (m,wob) => { const o = [], u = []; P.forEach((p,i) => { const a = P[Math.max(0,i-1)], b = P[Math.min(n,i+1)], dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx,dy); if(l>.01) q = [dy/l*d,-dx/l*d]; const w = (w1+(w2-w1)*i/n)/2*m+WOB[(seed+i*3)%64]*wob; o.push([p[0]+q[0]*w,p[1]+q[1]*w]); u.push([p[0]-q[0]*w,p[1]-q[1]*w]); }); smoothBend(u,P); smoothBend(o,P);
    const cut = A => j>0 ? [mid(A[j-1],A[j]),...A.slice(j)] : A; return [cut(o),cut(u)]; };
  const curve = B => { const A = single(B); return A.map((p,i) => i===0?"":i===A.length-1?"L"+f(p):"Q"+f(p)+" "+f(mid(p,A[i+1]))).join(""); }, poly = ([o,u]) => { const r = [...u].reverse(); return `M${f(o[0])}${curve(o)}L${f(r[0])}${curve(r)}Z`; }, E = side(1,.6), [o,u] = E, d1 = poly(E), v = [...u];
  while(v.length>2){ const [a,b,c] = v, x = b[0]-a[0], y = b[1]-a[1], z = c[0]-b[0], w = c[1]-b[1]; if(x*z+y*w>.6*Math.hypot(x,y)*Math.hypot(z,w) && Math.hypot(x,y)>.1) break; v.shift(); } // 手肘里侧急转弯的那一小截不画线
  return `<path d="${d1}" fill="${rim?tone2(c,.1):c}"/>${rim?`<path d="${poly(side(.74,0))}" fill="${c}"/>`:""}<path d="${d1}" fill="url(#wash)"/>${ln(`M${f(o[0])}${curve(o)}M${f(v[0])}${curve(v)}`,2.8,INK,.9)}`; }
/* 会动的形状：不用裁剪，画得快 */
const paintTube = (P,w1,w2,c,seed=0,cap=0) => { const d = tube(P,w1,w2,seed,cap); return `<path d="${d}" fill="${tone2(c,.1)}" stroke="${INK}" stroke-width="2.800" stroke-opacity=".9" stroke-linejoin="round"/><path d="${tube(P,w1*.74,w2*.74,seed+7,cap*.8)}" fill="${c}"/><path d="${d}" fill="url(#wash)"/>`; };
/* 把平涂的小图变成水彩：外面一圈线，上面一层纹理 */
const WC = {}; const wc = (art,w=6) => WC[art] || (WC[art] = `<g stroke="${INK}" stroke-width="${w}" stroke-linejoin="round">${art}</g>${art}<g>${art.replace(/ stroke="#[^"]*"/g,"").replace(/fill="(#[^"]*)"/g,'fill="url(#wash)"')}</g>`);

/* 会动的东西，纹理换一种铺法：不用“花纹填色”，而是把一大张纹理图剪成那块形状盖上去。看起来一样，但画得快很多，
   没有显卡帮忙的电脑也不会卡。人物每次重画都经过这里：fast 留出空位，dye 把准备好的纹理图放进去。
   纹理图要反复用同一批：每次都新建的话，来不及显示，人物会变成平涂 */
let washN = 0; const DYES = [];
const fast = (html, key="") => { let n = 0; return html.replace(/<g([^>]*) fill="url\(#wash\)"([^>]*)>((?:(?!<\/?g[ >]).)*)<\/g>/g, (m,a,b,inner) => `<g${a}${b}>${inner.replace(/\/>/g,' fill="url(#wash)"/>')}</g>`)
  .replace(/<(path|circle|ellipse|rect)([^>]*?) fill="url\(#wash\)"([^>]*)\/>/g, (m,t,shape,rest) => { const id = key ? `w${key}_${++n}` : "w"+(++washN), turn = (rest.match(/ transform="[^"]*"/)||[""])[0];
    return `<clipPath id="${id}"><${t}${shape}${turn}/></clipPath><g class="dye" clip-path="url(#${id})"></g>${/ stroke="/.test(rest)?`<${t}${shape} fill="none"${rest}/>`:""}`; }); };
/* 人物每动一格，大部分线条的“结构”没变，只是位置变了。所以不把整个人拆掉重建，只改有变化的那几条，省很多时间。
   结构真的变了（例如手里多了一样东西），才整个重画一次 */
const ATTR = /([\w:-]+)="([^"]*)"/g, kindOf = t => t.match(/^<\/?[\w]+/)[0]+(t.endsWith("/>")?"/":"");
function redraw(e, html){ const T = html.match(/<[^>]+>/g)||[], O = e.tags, N = e.nodes;
  if(O && O.length===T.length && T.every((t,i) => t===O[i] || kindOf(t)===kindOf(O[i]))){ let k = -1; T.forEach((t,i) => { if(t[1]==="/") return; k++; if(t===O[i]) return; const was = Object.fromEntries([...O[i].matchAll(ATTR)].map(m => [m[1],m[2]])), g = N[k];
      for(const m of t.matchAll(ATTR)){ if(was[m[1]]!==m[2]) g.setAttribute(m[1],m[2]); delete was[m[1]]; } for(const a in was) g.removeAttribute(a); }); e.tags = T; if(e.dyes.some(g => !g.firstChild)) dye(e); return; }
  e.innerHTML = html; e.tags = T; e.nodes = [...e.getElementsByTagName("*")]; e.dyes = [...e.querySelectorAll(".dye")]; dye(e); }
function newDye(){ const e = document.createElementNS("http://www.w3.org/2000/svg","image"); for(const [k,v] of Object.entries({ href:"art/wash-big.webp", x:-420, y:-840, width:840, height:1260 })) e.setAttribute(k,v); document.getElementById("dyes").append(e); DYES.push(e); return e; }
function dye(e){ let i = 0; e.querySelectorAll(".dye").forEach(g => { while(i<DYES.length && DYES[i].isConnected && DYES[i].parentNode.id!=="dyes") i++; g.replaceChildren(DYES[i]||newDye()); i++; }); }

/* ---------- 头 ----------
   头发是头上的一团一团，长在圆圆的头上，所以转头、背过身时会跟着转。
   line：发际线（前面、旁边、后面）；r：每一团多大；curl：画小圈圈还是画一根一根 */
const HAIR = {
  curly:{ n:150, r:12, line:[-.62,-.3,.42], curl:true, puff:4 }, crop:{ n:170, r:8.500, line:[-.66,-.34,.36], curl:true, puff:1 },
  bun:{ n:420, r:8, line:[-.52,-.06,.5], bun:true, puff:0 }, soft:{ n:420, r:9, line:[-.56,-.12,.5], puff:2 }, short:{ n:420, r:8, line:[-.68,-.2,.34], puff:1 } };
for(const h of Object.values(HAIR)){ const r = rnd(77), g = Math.PI*(3-Math.sqrt(5)); h.p = [];
  for(let i=0;i<h.n;i++){ const y = -1+1.6*i/h.n, q = Math.sqrt(1-y*y), a = i*g, x = Math.cos(a)*q, z = Math.sin(a)*q, l = h.line, m = z>.25 ? l[0]+Math.min(1,Math.max(0,(Math.abs(x)-.55)/.35))*(l[1]-l[0]) : z>-.3 ? l[1] : l[2]; if(y<m+(r()-.5)*.05) h.p.push([x,y,z,r()*TAU]); }
  h.s = h.curl ? [] : Array.from({length:15},(_,i) => { const a = i/15*TAU+.2; return Array.from({length:7},(_,j) => { const t = .14+j*.17, x = Math.sin(t)*Math.cos(a), y = -Math.cos(t), z = Math.sin(t)*Math.sin(a), m = z>.25?l0(h,x):z>-.3?h.line[1]:h.line[2]; return y<m+.04 ? [x,y,z] : null; }).filter(Boolean); }); }
function l0(h,x){ return h.line[0]+Math.min(1,Math.max(0,(Math.abs(x)-.55)/.35))*(h.line[1]-h.line[0]); }
const SKULL = "M-57-8C-60-72 60-72 57-8C58 10 54 27 43 40C31 55 14 61 0 61C-14 61-31 55-43 40C-54 27-58 10-57-8Z";
function headDraw({ mood="neutral", gaze=0, skin, hair, style="curly", yaw=0, shut, blush=.22, extra="", id, live }){
  const h = HAIR[style], hy = yaw*(.45+.55*Math.abs(yaw)/180)*Math.PI/180, s = Math.sin(hy), c = Math.cos(hy), R = 53+h.puff, f = v => v.toFixed(1), hi = tone2(hair,-.3), lo = tone2(hair,.45);
  const at3 = ([x,y,z]) => [(x*c+z*s)*R, y*R-6, -x*s+z*c], front = [[],[]]; let curls = "", back = "";
  h.p.forEach(p => { const [x,y,z] = at3(p), k = z<-.02?0:1; front[k].push(`M${f(x)} ${f(y)}h.01`); if(h.curl && z>-.02){ const q = h.r*.62, a = p[3]; curls += `M${f(x+q*Math.cos(a))} ${f(y+q*Math.sin(a))}A${f(q)} ${f(q)} 0 1 1 ${f(x+q*Math.cos(a+4.4))} ${f(y+q*Math.sin(a+4.4))}`; } });
  if(!h.curl) h.s.forEach(S => { let on = false; S.forEach(p => { const [x,y,z] = at3(p); if(z<.02){ on = false; return; } curls += `${on?"L":"M"}${f(x)} ${f(y)}`; on = true; }); });
  const blob = (k,w,col) => ln(front[k].join(""),w,col,1), hairs = k => front[k].length ? blob(k,h.r*2+5,INK)+blob(k,h.r*2,hair) : "", ear = (d,show=1) => { const z = -d*s, x = d*56*c-(d*s<0?s*4:0); return [z, `<g transform="translate(${f(x)} 4) scale(${d<0?1:-1} 1)" opacity="${show.toFixed(3)}">`+sh("M-12-6C-13-16 13-16 12-2C12 10 4 17-3 15C-10 13-12 4-12-6Z",skin,{w:2.6})+ln("M-5-4q6 0 4 9",2,INK,.5)+"</g>"]; };
  const bunAt = at3([0,-1.42,-.32]), bun = h.bun ? `<g transform="translate(${f(bunAt[0])} ${f(bunAt[1])})">${sh("M-27 4C-30-32 30-34 28 2C26 24-24 26-27 4Z",hair,{ in:ln("M-20 6Q-10-22 12-16M-14 12Q0-12 20-6M-4 15Q10 2 20 6",2.4,lo,.6) })}</g>` : "", ears = [ear(-1),ear(1)], bk = c<-.15, out = z => { const t = clamp((z-.1)/.4,0,1); return t*t*(3-2*t); }; // 转头时，耳朵的位置一直连着走：后面的那只一直画着，前面的那只慢慢显出来，不会突然跳到脸上
  const strands = curls ? ln(curls,2.2,h.curl?lo:lo,h.curl?.8:.55)+(h.curl?ln(curls.replace(/A[^M]*/g,m=>m),1,hi,.45):"") : "";
  if(bk) return `${bun&&bunAt[2]<0?bun:""}${ears[0][1]}${ears[1][1]}${sh(SKULL,skin)}${hairs(0)}${hairs(1)}${strands}${bunAt[2]>=0?bun:""}`;
  const wisp = h.bun && c>.7 ? ln("M-54 4q-7 12-3 21q4 7-1 12M54 4q8 10 4 21",3,hair,1) : "";
  return `${bunAt[2]<.4?bun:""}${ears.map(e=>e[1]).join("")}${hairs(0)}${sh(SKULL,skin,{ in:`<g transform="translate(${f(s*32)} 0)" fill="#d9583f" fill-opacity="${blush}"><ellipse cx="-35" cy="20" rx="13" ry="9"/><ellipse cx="35" cy="20" rx="13" ry="9"/></g>`+dark("M18 66Q50 42 54-14H76V76H8Z",.07) })}<g transform="translate(${f(s*32)} 0) scale(${f(1-.2*Math.abs(s))} 1)">${features(mood,gaze,skin,hair,shut,id&&MOUTH[mood])}${extra}</g>${hairs(1)}${strands}${ears.map((e,i)=>ear(i?1:-1,out(e[0]))[1]).join("")}${wisp}${id?`<g id="mouth-${id}" transform="translate(${f(s*32)} 0) scale(${f(1-.2*Math.abs(s))} 1)" data-mood="${mood}">${lipsNow(id,mood,live)}</g>`:""}`;
}
/* 五官。眉毛和嘴巴决定表情 */
const BROW = { neutral:["M-32-22Q-23-27-14-24","M14-24Q23-27 32-22"], okay:["M-32-24Q-23-30-13-26","M13-26Q23-30 32-24"], scared:["M-33-19Q-24-27-13-31","M13-31Q24-27 33-19"], mad:["M-33-29Q-22-27-11-18","M11-18Q22-27 33-29"], notsure:["M-32-21Q-23-24-13-21","M13-31Q23-36 33-29"], bored:["M-32-22Q-23-24-13-22","M13-22Q23-24 32-22"], ahh:["M-32-28Q-23-34-13-31","M13-31Q23-34 32-28"], blow:["M-32-24Q-23-30-13-26","M13-26Q23-30 32-24"], happy:["M-32-26Q-23-35-13-31","M13-31Q23-35 32-26"] };
const MOUTH = { neutral:"M-10 30Q0 32 10 30", okay:"M-14 27Q0 39 15 26", scared:"M-12 34Q-4 27 2 32T13 32", mad:"M-12 34Q0 26 12 34", notsure:"M-11 33Q0 29 12 29", bored:"M-11 32Q0 29 11 32" };
/* 会说话的嘴。k：张开多少，r：多圆。整个嘴巴一起张开：嘴角往里收一点，上嘴唇抬起来，下嘴唇落下去；k=0 时和平时的那条线完全一样 */
const LIPLINE = { neutral:[-10,30,10,30,32], okay:[-14,27,15,26,39], scared:[-12,34,13,32,31], mad:[-12,34,12,34,26], notsure:[-11,33,12,29,29], bored:[-11,32,11,32,29] }; // 两个嘴角，和中间往下弯多少
function lipsNow(id,mood,live){ const s = lipsOf(id); s.mood = MOUTH[mood] ? mood : ""; return s.mood && !live ? lips(mood,s.k,s.r) : ""; } // live：会动的人物，嘴单独画（redrawLips）
function lips(mood,k,r){
  if(k<.03) return ln(MOUTH[mood],3.2);
  const [x0,y0,x1,y1,c] = LIPLINE[mood], f = v => v.toFixed(1), w = lerp(1,lerp(.96,.6,r),k), A = [x0*w,y0+r*k*5], B = [x1*w,y1+r*k*5], mid = (A[1]+B[1])/2, up = lerp(c,mid+2-19*r,k), low = (y0+y1)/4+c/2+(15+r)*k, cy = (low-mid/4)/.75, cx = lerp(1/3,.8,k), C = [(A[0]+B[0])/2*k,up];
  const shape = `M${f(A[0])} ${f(A[1])}Q${f(C[0])} ${f(up)} ${f(B[0])} ${f(B[1])}C${f(B[0]*cx)} ${f(cy)} ${f(A[0]*cx)} ${f(cy)} ${f(A[0])} ${f(A[1])}Z`, gap = low-(mid+up)/2;
  // 上牙：贴着上嘴唇的一条；舌头：在下面，嘴张得够大才看得到
  const on = (s,t) => [0,1].map(i => (1-s)*(1-t)*A[i]+((1-s)*t+s*(1-t))*C[i]+s*t*B[i]), a = on(.16,.16), m = on(.16,.84), b = on(.84,.84), h = Math.min(4.6,gap*.34)*(1-.3*r), ry = 4.4*k;
  const teeth = gap>5 ? `<path d="M${a.map(f)}Q${m.map(f)} ${b.map(f)}L${f(b[0]-1.2)} ${f(b[1]+h)}Q${f(m[0])} ${f(m[1]+h*1.15)} ${f(a[0]+1.2)} ${f(a[1]+h)}Z" fill="#fffaf0" opacity="${(ramp(gap,5,8)*(1-ramp(r,.35,.7))).toFixed(2)}"/>` : "";
  const tongue = k>.4 ? `<ellipse cx="${f(C[0])}" cy="${f(low-ry*.8)}" rx="${f((B[0]-A[0])*.24)}" ry="${f(ry)}" fill="#e08a7c" opacity="${ramp(k,.4,.6).toFixed(2)}"/>` : "";
  return `<path d="${shape}" fill="#8d3f38"/>${tongue}${teeth}<path d="${shape}" fill="none" stroke="${INK}" stroke-width="${f(lerp(3.2,2.7,k))}" stroke-opacity=".9" stroke-linejoin="round"/>`;
}
function features(mood,gaze,skin,hair,shut,talks){
  const E = 21.5, eye = x => shut ? ln(`M${x-10} 0Q${x} 7 ${x+10} 0`,3.2) : `<ellipse cx="${x}" cy="-1" rx="10" ry="11.500" fill="#fffdf7"/><ellipse cx="${(x+gaze*4.2).toFixed(1)}" cy="0" rx="6.500" ry="8" fill="#33221b"/><circle cx="${(x+gaze*4.2+2.3).toFixed(1)}" cy="-3.500" r="2.200" fill="#fff"/>${mood==="bored"?`<path d="M${x-12} -1V-15H${x+12}V-1Z" fill="${skin}"/>${ln(`M${x-11} -1H${x+11}`,3.2)}`:ln(`M${x-10.5} -5Q${x} -16 ${x+10.5} -5`,3)}`;
  const open = mood==="ahh" ? `<ellipse cy="35" rx="16" ry="17" fill="#8d3f38" stroke="${INK}" stroke-width="2.400"/><path d="M-12 25Q0 18 12 25L10 29H-10Z" fill="#fff"/><ellipse cy="45" rx="9" ry="5.500" fill="#e08a7c"/>` : mood==="happy" ? `<path d="M-18 24Q0 30 18 24Q15 47 0 47Q-15 47-18 24Z" fill="#8d3f38" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/><path d="M-14 27Q0 32 14 27L12 32Q0 35-12 32Z" fill="#fff"/><path d="M-8 43Q0 36 9 43Q0 48-8 43Z" fill="#e08a7c"/>` : mood==="blow" ? `<ellipse cy="32" rx="7" ry="7.500" fill="#8d3f38" stroke="${INK}" stroke-width="2.400"/>` : talks ? "" : ln(MOUTH[mood]||MOUTH.neutral,3.2);
  return `${eye(-E)}${eye(E)}${ln(BROW[mood][0]+BROW[mood][1],4.6,tone2(hair,.25),.95)}${ln("M-1 9Q7 15-2 18",2.8,INK,.75)}${open}`;
}
