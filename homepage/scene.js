// The opening scene: a low-res cloud sea with a crisp 3D logo on top.
// Two passes: "world" draws small and gets dithered; "logo" draws at full resolution.
{
const el=i=>document.getElementById('w-'+i),load=el('load');
const TUNE={worldLines:300,   // lower = chunkier background
            speed:2.2,        // flying speed
            colorSteps:22,    // lower = more visible dithering
            flipEvery:9};     // seconds between automatic flips
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const boot=()=>{
const canvas=el('gl'),T=THREE;
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.autoClear=false;R.toneMapping=T.NoToneMapping;step(4);

/* ---------- world: sky, cloud sea, peaks ---------- */
const U={t:{value:0},off:{value:0},sun:{value:new T.Vector2()},asp:{value:1},hor:{value:-.2},snap:{value:new T.Vector2(200,150)},white:{value:0},r:{value:.5}};
const noise=`
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}`;
const pal=`
vec3 DK=vec3(.155,.085,.047),RU=vec3(.47,.205,.09),OR=vec3(.96,.41,.19),CR=vec3(.965,.89,.79);
vec3 ramp(float v){v=clamp(v,0.,1.);return v<.38?mix(DK,RU,v/.38):v<.7?mix(RU,OR,(v-.38)/.32):mix(OR,CR,(v-.7)/.3);}`;
const world=new T.Scene(),wc=new T.PerspectiveCamera(55,1,.1,200);
const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(q,1.,1.);}`,
 fragmentShader:`varying vec2 q;uniform vec2 sun;uniform float asp,hor,t,r;${noise}${pal}
 void main(){
  float up=(q.y-hor)/(1.-hor);
  float v=mix(.66,.04,pow(clamp(up,0.,1.),.62));
  v+=(fbm(vec2(q.x*asp*1.6+t*.02,q.y*7.))-.5)*.2*smoothstep(1.,.1,up);
  vec2 d=(q-sun)*vec2(asp,1.);float l=length(d),a=atan(d.y,d.x)+.18;
  v+=.42*exp(-max(l-r,0.)*3.2);
  float ray=pow(abs(cos(a*2.)),90.)+.55*pow(abs(cos(a*2.+.7854)),160.);
  v+=ray*.5*exp(-l*1.05)*(.85+.15*sin(t*1.3));
  v+=.13*smoothstep(.012,.0,abs(l-r*1.42))+.08*smoothstep(.01,.0,abs(l-r*1.72));
  v=mix(v,1.02-.1*l/r,smoothstep(r+.008,r-.008,l));
  gl_FragColor=vec4(ramp(v),1.);}`}));
sky.frustumCulled=false;sky.renderOrder=-1;world.add(sky);
const S=170,N=innerWidth<700?100:150,cell=S/N,geo=new T.PlaneGeometry(S,S,N,N);geo.rotateX(-Math.PI/2);geo.translate(0,0,-S/2+8);
const field=(height,shade)=>{const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
 vertexShader:`varying vec3 w;varying float far;uniform float off,t;uniform vec2 snap;${noise}
 void main(){vec3 p=position;p.z+=mod(off,${cell.toFixed(5)});vec2 g=vec2(p.x,p.z-off);${height}
  w=p;vec4 c=viewMatrix*vec4(p,1.);far=-c.z;c=projectionMatrix*c;
  c.xy=floor(c.xy/c.w*snap+.5)/snap*c.w;gl_Position=c;}`,
 fragmentShader:`varying vec3 w;varying float far;uniform float t;${noise}${pal}
 void main(){vec3 nn=normalize(cross(dFdx(w),dFdy(w)));if(nn.y<0.)nn=-nn;float v;${shade}
  float f=smoothstep(22.,120.,far);gl_FragColor=vec4(ramp(mix(v,.68,f)),1.);}`}));m.frustumCulled=false;world.add(m)};
// clouds
field(`p.y=(fbm(g*.075+vec2(t*.03,0.))*3.4+n(g*.4+t*.12)*.35)-2.1;`,
 `float back=clamp(dot(nn,normalize(vec3(0.,.45,-1.))),0.,1.);v=.2+back*.95+(w.y+.6)*.12;v+=.16*exp(-w.x*w.x*.006)*smoothstep(10.,70.,far);`);
// dark peaks that poke through
field(`float e=n(g*.045+40.);float pk=pow(max(1.-abs(n(g*.09)*2.-1.),0.),2.2)*smoothstep(.45,.8,e);p.y=-3.4+pk*10.5*smoothstep(5.,26.,abs(p.x))+n(g*.7)*.5;`,
 `v=.02+.2*clamp(dot(nn,normalize(vec3(-.5,.5,-.6))),0.,1.);`);
const rt=new T.WebGLRenderTarget(4,4,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
const post=new T.Scene(),pc=new T.Camera();
const PU={map:{value:rt.texture},res:{value:new T.Vector2()},white:U.white};
const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:PU,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 u;uniform sampler2D map;uniform vec2 res;uniform float white;
 float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
 void main(){vec2 px=floor(u*res);vec3 c=texture2D(map,(px+.5)/res).rgb;
  c=mix(c,vec3(.941,.886,.82),white);
  float d=b2(px*.5)*.25+b2(px)-.5;c+=(d/${TUNE.colorSteps.toFixed(1)})*(1.-white);
  c=mix(floor(c*${TUNE.colorSteps.toFixed(1)}+.5)/${TUNE.colorSteps.toFixed(1)},c,white);gl_FragColor=vec4(c,1.);}`}));
quad.frustumCulled=false;post.add(quad);

/* ---------- logo ---------- */
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.05,60);
{ // soft studio reflections, so the edges get that shiny Y2K highlight
 const s=new T.Scene();s.background=new T.Color(0x3a1207);
 const strip=(x,y,z,w,h,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 strip(0,7,3,12,3,0xfff0dc,5);strip(-8,1,3,2,9,0xffb080,3);strip(8,2,4,1.4,9,0xfff0dc,4);strip(0,-7,2,12,4,0xf56830,1.4);strip(0,1,9,14,1.2,0xffe0c0,1.6);
 const g=new T.PMREMGenerator(R);scene.environment=g.fromScene(s,.03).texture;}
const sunL=new T.DirectionalLight(0xfff1de,2.2);sunL.position.set(-2,4,5);scene.add(sunL,new T.AmbientLight(0xffc9a0,1.1));
const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.28,metalness:.25,envMapIntensity:.9,...o});
const face=mat(0xf4581c),side=mat(0xa93208,{roughness:.35}),cream=mat(0xf0e2d1),dark=mat(0x3a2114,{roughness:.4});
const K=4.313/431.35,X=x=>(x-252)*K,Y=y=>(252-y)*K;
const contours=str=>{const out=[];let c;for(const m of str.matchAll(/([MLCZ])([^MLCZ]*)/g)){const a=(m[2].match(/-?[\d.]+/g)||[]).map(Number),v=a.map((q,i)=>i%2?Y(q):X(q));
 if(m[1]==='M'){if(c&&c.curves.length)out.push(c);c=new T.Path();c.moveTo(...v)}else if(m[1]==='L'){const p=c.currentPoint;if(Math.hypot(p.x-v[0],p.y-v[1])>1e-4)c.lineTo(...v)}else if(m[1]==='C')c.bezierCurveTo(...v)}
 if(c&&c.curves.length)out.push(c);return out};
const shapes=str=>{const cs=contours(str).map(p=>{const pts=p.getPoints(10);return{p,pts,a:Math.abs(T.ShapeUtils.area(pts))}}).filter(c=>c.a>1e-6).sort((a,b)=>b.a-a.a),out=[];
 const inside=(q,P)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i].y>q.y)!==(P[j].y>q.y)&&q.x<(P[j].x-P[i].x)*(q.y-P[i].y)/(P[j].y-P[i].y)+P[i].x)r=!r;return r};
 for(const c of cs){const host=out.find(o=>inside(c.pts[0],o.pts));if(host)host.s.holes.push(c.p);else{const s=new T.Shape();s.curves=c.p.curves;out.push({s,pts:c.pts})}}return out.map(o=>o.s)};
const solid=(s,depth,b,seg=10)=>{const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:b,bevelSize:b*.8,bevelOffset:-b*.8,bevelSegments:4,curveSegments:seg});g.translate(0,0,-depth/2);return g};
const logo=new T.Group(),spin=new T.Group();logo.add(spin);scene.add(logo);
spin.add(new T.Mesh(solid(shapes(LOGO.ring)[0],.26,.055,28),[face,side]));
const glyphs=[],letter=(str,depth,b,z,back)=>shapes(str).forEach(s=>{const g=solid(s,depth,b);g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3());g.translate(-c.x,-c.y,0);
 const m=new T.Mesh(g,[face,side]);const sx=back?-1:1;m.userData.back=back;m.userData.home=new T.Vector3(c.x*sx,c.y,z);if(back)m.rotation.y=Math.PI;m.position.copy(m.userData.home);spin.add(m);glyphs.push(m)});
// front: WSM. back: Work Stuff Media. Only the side facing the viewer is drawn.
letter(LOGO.wsm,.14,.04,.13,false);letter(LOGO.name,.09,.018,-.13,true);letter(LOGO.media,.05,.006,-.13,true);
{const c=contours(LOGO.ring)[1],s=new T.Shape();s.curves=c.curves;const g=new T.ShapeGeometry(s,28);
 const plate=new T.Mesh(g,new T.MeshBasicMaterial({color:0x2a160c,side:T.DoubleSide,transparent:true,opacity:.86}));spin.add(plate);spin.userData.plate=plate}
step(6);

/* ---------- orbiting menu ---------- */
const mesh=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,s=20)=>new T.CylinderGeometry(a,b,h,s),grp=(...a)=>{const g=new T.Group();g.add(...a);return g};
const glow=new T.MeshBasicMaterial({color:0xf0e2d1}),H=Math.PI/2;
const photo=grp(mesh(box(1,.62,.32),face),mesh(box(1.01,.16,.33),cream,0,.24),mesh(box(.34,.14,.24),dark,0,.38),mesh(cyl(.25,.27,.3),dark,0,-.05,.26,H),mesh(cyl(.18,.18,.02),cream,0,-.05,.42,H),mesh(cyl(.07,.07,.08),cream,.34,.36));
const tv=grp(mesh(box(1,.8,.6),face),mesh(box(.68,.58,.04),dark,-.1,0,.3),mesh(box(.58,.46,.04),glow,-.1,0,.32),mesh(cyl(.06,.06,.06),cream,.36,.18,.31,H),mesh(cyl(.06,.06,.06),cream,.36,0,.31,H),mesh(cyl(.015,.015,.6,6),cream,-.16,.64,0,0,0,.5),mesh(cyl(.015,.015,.6,6),cream,.16,.64,0,0,0,-.5));
const pencil=grp(mesh(cyl(.17,.17,.85,6),face),mesh(cyl(.17,.03,.28,6),cream,0,-.565),mesh(cyl(.045,.004,.09,6),dark,0,-.68),mesh(cyl(.175,.175,.1,16),cream,0,.46),mesh(cyl(.165,.165,.14,16),side,0,.57));pencil.rotation.z=-.6;
const disc=(()=>{const s=new T.Shape();s.absarc(0,0,.55,0,Math.PI*2);const h=new T.Path();h.absarc(0,0,.09,0,Math.PI*2,true);s.holes.push(h);
 const g=new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false,curveSegments:36});g.translate(0,0,-.015);return grp(mesh(g,mat(0xf0e2d1,{metalness:.6,roughness:.3,envMapIntensity:.55})),mesh(new T.TorusGeometry(.19,.03,8,30),face),mesh(new T.TorusGeometry(.55,.018,8,48),face))})();
const links=[...document.querySelectorAll('#wsm .orb')],orbs=[photo,tv,grp(pencil),disc].map((o,i)=>{const g=grp(o);scene.add(g);const s={g,o,a:i*H+.55,hot:0,want:0,link:links[i]};
 links[i].onpointerenter=links[i].onfocus=()=>s.want=1;links[i].onpointerleave=links[i].onblur=()=>s.want=0;return s});

/* ---------- layout ---------- */
let W,Hh,asp,dist,vw,vh,y0,wide;
const size=()=>{const st=el('stage');W=st.clientWidth;Hh=st.clientHeight;asp=W/Hh;wide=asp>1.05;
 R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(W,Hh,false);cam.aspect=asp;
 const tn=Math.tan(cam.fov*Math.PI/360);dist=Math.max(4.313/((wide?.5:.74)*2*tn*asp),1.8/(.3*2*tn));
 vh=2*dist*tn;vw=vh*asp;y0=vh*(wide?.05:.06);cam.position.set(0,0,dist);cam.updateProjectionMatrix();
 const h=Math.min(TUNE.worldLines,Hh),w=Math.round(h*asp);rt.setSize(w,h);PU.res.value.set(w,h);U.snap.value.set(w/2.5,h/2.5);
 wc.aspect=asp;wc.updateProjectionMatrix();U.asp.value=asp;U.sun.value.set(0,y0/(vh/2));U.r.value=Math.min(4.313/vh*.72,.66)};
new ResizeObserver(size).observe(el('stage'));size();

/* ---------- input: hover tilts, drag spins, tap flips ---------- */
let mx=0,my=0,rot=0,goal=0,vel=0,down=null,last=0,tilt=0;
canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();mx=(e.clientX-r.left)/W*2-1;my=(e.clientY-r.top)/Hh*2-1;
 if(down){const dx=e.clientX-down.x;down.x=e.clientX;down.m+=Math.abs(dx);rot+=dx*.011;vel=dx*.011*60;last=clock}});
canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,m:0};vel=0;canvas.setPointerCapture(e.pointerId)});
const up=e=>{if(!down)return;if(down.m<6&&e.type==='pointerup')goal=(Math.round(rot/Math.PI)+1)*Math.PI;else goal=Math.round((rot+vel*.28)/Math.PI)*Math.PI;down=null;last=clock};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',()=>{mx*=.3;my=0});

/* ---------- frame ---------- */
let clock=0,off=0;const v3=new T.Vector3(),hero=el('hero'),alt=el('alt'),top_=el('top'),hud=[el('h1'),el('h2')];
const progress=()=>clamp(-hero.getBoundingClientRect().top/(hero.offsetHeight-Hh));
const draw=(dt,p)=>{
 if(!still){clock+=dt;off+=dt*TUNE.speed*(1+p*3)}
 U.t.value=clock;U.off.value=off;
 // descend: 400 ft down to the water
 const q=sm(.1,.66,p),fall=sm(.2,.92,p);
 wc.position.set(0,5.2-fall*5.3,8);const pitch=.13-fall*.1;wc.rotation.set(pitch,Math.sin(clock*.12)*.02+mx*.02,Math.sin(clock*.17)*.012);
 U.hor.value=-Math.tan(pitch)/Math.tan(wc.fov*Math.PI/360);U.white.value=sm(.6,.93,p);
 U.sun.value.y=y0/(vh/2)+fall*.35;
 // logo motion
 if(!down){if(!still&&p<.06&&clock-last>TUNE.flipEvery){goal=(Math.round(goal/Math.PI)+1)*Math.PI;last=clock}
  const k=1-Math.exp(-dt*4.2);rot+=(goal-rot)*k}
 tilt+=(my*.22-tilt)*Math.min(1,dt*5);
 const sway=(still?0:Math.sin(clock*.7)*.13)+mx*.3;
 spin.rotation.set((tilt+(still?0:Math.sin(clock*.9)*.04))*(1-q),rot+sway*(1-q),0);
 logo.position.set(0,(y0+(still?0:Math.sin(clock*1.1)*.045))*(1-q),q*(dist+.5));logo.visible=q<.999;
 const facingBack=Math.cos(spin.rotation.y)<0;
 for(const g of glyphs){g.visible=g.userData.back===facingBack;const h=g.userData.home,s=q*3.4;g.position.set(h.x*(1+s),h.y*(1+s)+(Math.abs(h.x)<.3?s*.42:0),h.z)}
 spin.userData.plate.material.opacity=.86*(1-sm(0,.35,q));spin.userData.plate.visible=q<.35;
 // menu objects
 const fade=sm(.02,.2,p);
 orbs.forEach((s,i)=>{s.hot+=(s.want-s.hot)*Math.min(1,dt*9);
  const base=i*H+.7,a=wide?base+clock*.09:[2.3,.84,3.98,5.44][i]+Math.sin(clock*.35+i)*.09;
  const rx=vw*(wide?.405:.33)*(1+fade*.9),ry=vh*(wide?.315:.33)*(1+fade*.9),z=-Math.sin(a)*.5;
  s.g.position.set(Math.cos(a)*rx,y0*.6+Math.sin(a)*ry,z);
  s.g.scale.setScalar((wide?vh*.105:vw*.16)*(1+s.hot*.28));
  s.o.rotation.y=(still?.5:Math.sin(clock*.6+i*1.7)*.7)+s.hot*Math.sin(clock*3)*.5;s.o.rotation.x=.14+Math.sin(clock*.5+i)*.12;
  s.g.visible=fade<.98;
  v3.copy(s.g.position).project(cam);const px=(v3.x+1)/2*W,py=(1-v3.y)/2*Hh,drop=(wide?.07:.045)*Hh;
  s.link.style.transform=`translate(${px.toFixed(1)}px,${(py+drop-(-12)).toFixed(1)}px) translateX(-50%)`;s.link.style.opacity=1-fade;s.link.style.visibility=fade>.9?'hidden':'visible'});
 alt.textContent=Math.round(400*(1-fall));top_.classList.toggle('past',p>.5);hud.forEach(h=>h.style.opacity=1-sm(.5,.72,p));
 R.setRenderTarget(rt);R.clear();R.render(world,wc);R.setRenderTarget(null);R.clear();R.render(post,pc);R.clearDepth();R.render(scene,cam)};
let prev=0,on=true;
new IntersectionObserver(e=>on=e[0].isIntersecting).observe(el('stage'));
const loop=n=>{requestAnimationFrame(loop);const dt=Math.min(.05,(n-prev)/1000);prev=n;if(on&&!window.__hold)draw(dt,progress())};
window.__draw=(t,p,r,m)=>{clock=t;off=t*TUNE.speed;last=t;if(r!=null)rot=goal=r;if(m!=null)mx=m;draw(0,p)};
draw(.016,progress());step(8);el('flat').style.display='none';
(document.fonts?.ready||Promise.resolve()).then(()=>setTimeout(()=>load.classList.add('off'),250));
requestAnimationFrame(loop)};
try{step(3);boot()}catch(e){console.error(e);el('gl').style.display='none';load.classList.add('off')}
}
