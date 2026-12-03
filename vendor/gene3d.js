// Nhịp Sống — Mô hình 3D: cấu trúc gen & điều hoà biểu hiện gen.
// Hai mức: "chrom" (nhiễm sắc chất: DNA quấn quanh histone) và "gene" (một gen trải thẳng).
// Mọi hình khối dựng bằng code, không tải mô hình ngoài.
import * as T from "./three.module.min.js";

const PAL={bb:0x5b8def,bb2:0x8fc0ff,rung:0xbdd4f2,his:0xb0a3d8,tail:0xbdb2e0,
 ac:0x3fae7a,me:0xef5da8,enh:0xf0a93a,pro:0xa86ed6,exon:0x4a86e8,intron:0xc3cedb,
 poly:0xf28ab2,tss:0x2f7fd8,pol:0xf5a623,tf1:0x6fc3dd,tf2:0x8e7cc3,mrna:0xff5fa2,
 dmg:0xe5533d,prot:0x7e57c2};

const MAT=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:.05},o||{}));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- nhãn chữ ---------- */
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
const LBC={};
function labelSprite(txt,col,size){
  const key=txt+'|'+col;
  if(!LBC[key]){
    const f=46,pad=20,c=document.createElement('canvas'),g=c.getContext('2d');
    g.font='bold '+f+'px system-ui,-apple-system,sans-serif';
    const w=Math.ceil(g.measureText(txt).width);
    c.width=w+pad*2;c.height=f+pad*1.4;
    const h=c.getContext('2d');h.font='bold '+f+'px system-ui,-apple-system,sans-serif';
    h.fillStyle='rgba(255,255,255,.94)';rr(h,2,2,c.width-4,c.height-4,20);h.fill();
    h.strokeStyle='#'+col.toString(16).padStart(6,'0');h.lineWidth=5;rr(h,3,3,c.width-6,c.height-6,19);h.stroke();
    h.fillStyle='#1d2430';h.textBaseline='middle';h.fillText(txt,pad,c.height/2+1);
    const tex=new T.CanvasTexture(c);tex.anisotropy=4;
    LBC[key]={tex,r:c.width/c.height};
  }
  const L=LBC[key],s=(size||.72)*.056;
  const sp=new T.Sprite(new T.SpriteMaterial({map:L.tex,transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false}));
  sp.scale.set(L.r*s,s,1);sp.renderOrder=20;sp.userData.lbl=1;
  return sp;
}

/* ---------- DNA ---------- */
function helixCurve(len,r,turns,phase){
  const pts=[],n=Math.max(28,Math.round(len*5));
  for(let i=0;i<n;i++){const t=i/(n-1),a=phase+t*turns*Math.PI*2;
    pts.push(new T.Vector3(-len/2+t*len,r*Math.cos(a),r*Math.sin(a)));}
  return new T.CatmullRomCurve3(pts);
}
function dnaStraight(len,r,turns,rad,mA,mB,mR){
  const g=new T.Group();
  [0,Math.PI].forEach((ph,i)=>{
    const c=helixCurve(len,r,turns,ph);
    const m=new T.Mesh(new T.TubeGeometry(c,Math.round(len*7),rad,7,false),i?mB:mA);
    m.userData.pid='dna';g.add(m);
  });
  const n=Math.round(turns*9),rg=new T.CylinderGeometry(rad*.55,rad*.55,1,6);
  for(let i=0;i<=n;i++){const t=i/n,a=t*turns*Math.PI*2,x=-len/2+t*len;
    const c=new T.Mesh(rg,mR);c.position.set(x,0,0);c.scale.set(1,r*2,1);c.rotation.x=a;
    c.userData.pid='dna';g.add(c);}
  return g;
}

/* ---------- nucleosome ---------- */
function nucleosome(){
  const g=new T.Group();
  const core=new T.Mesh(new T.SphereGeometry(1.02,22,16),MAT(PAL.his));
  core.scale.set(1,.82,1);core.userData.pid='histone';g.add(core);
  const pts=[],turns=1.7,n=80;
  for(let i=0;i<n;i++){const t=i/(n-1),a=t*turns*Math.PI*2-Math.PI*.35;
    pts.push(new T.Vector3(1.3*Math.cos(a),-.42+t*.84,1.3*Math.sin(a)));}
  const wrap=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),80,.15,7,false),MAT(PAL.bb));
  wrap.userData.pid='wrap';g.add(wrap);
  g.userData.tails=[];
  const dirs=[[-.9,.85,.3],[.9,.85,-.3],[-.75,-.8,-.5],[.75,-.8,.5]];
  dirs.forEach(d=>{
    const v=new T.Vector3(d[0],d[1],d[2]).normalize();
    const a=v.clone().multiplyScalar(.9),b=v.clone().multiplyScalar(1.75),c=v.clone().multiplyScalar(2.5);
    c.x+=v.y*.35;c.y-=v.x*.35;
    const cur=new T.CatmullRomCurve3([a,b,c]);
    const t=new T.Mesh(new T.TubeGeometry(cur,14,.085,6,false),MAT(PAL.tail));
    t.userData.pid='tail';g.add(t);
    const tip=new T.Mesh(new T.SphereGeometry(.21,12,10),MAT(PAL.ac,{emissive:PAL.ac,emissiveIntensity:.25}));
    tip.position.copy(c);tip.userData.pid='mark';tip.visible=false;g.add(tip);
    g.userData.tails.push(tip);
  });
  return g;
}

/* ---------- khối vùng trên gen ---------- */
function region(x,w,col,h,pid){
  const m=new T.Mesh(new T.BoxGeometry(w,h||1.5,1.5),
    new T.MeshStandardMaterial({color:col,roughness:.4,transparent:true,opacity:.62}));
  m.position.x=x;m.userData.pid=pid;return m;
}

/* ================= MOUNT ================= */
export async function mount(host,opt){
  opt=opt||{};
  const W0=()=>Math.max(220,host.clientWidth||320),H0=()=>Math.max(220,host.clientHeight||360);
  const ren=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  ren.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  ren.setSize(W0(),H0());
  ren.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:none;cursor:grab';
  host.appendChild(ren.domElement);

  const scene=new T.Scene();
  scene.add(new T.HemisphereLight(0xffffff,0x8899aa,1.0));
  const k=new T.DirectionalLight(0xffffff,.85);k.position.set(4,8,9);scene.add(k);
  const k2=new T.DirectionalLight(0xffffff,.35);k2.position.set(-6,-3,-6);scene.add(k2);

  const cam=new T.PerspectiveCamera(42,W0()/H0(),.1,300);
  const root=new T.Group();scene.add(root);

  /* ---- mức 1: nhiễm sắc chất ---- */
  const chrom=new T.Group();root.add(chrom);
  const NN=7,nucs=[];
  for(let i=0;i<NN;i++){const n=nucleosome();chrom.add(n);nucs.push(n);}
  const linkMat=MAT(PAL.bb2);
  let linkMesh=null;
  function layoutChrom(open){
    const sp=lerp(2.25,4.0,open),zig=lerp(1.15,.22,open);
    nucs.forEach((n,i)=>{
      const x=(i-(NN-1)/2)*sp;
      n.position.set(x,(i%2?1:-1)*zig,(i%3-1)*zig*.5);
      n.rotation.set(.3*Math.sin(i*1.7),i*.9,.25*Math.cos(i*1.3));
      n.scale.setScalar(lerp(.92,1,open));
    });
    const pts=[];
    nucs.forEach((n,i)=>{
      const p=n.position;
      if(i>0){const q=nucs[i-1].position;pts.push(new T.Vector3((p.x+q.x)/2,(p.y+q.y)/2+.5*(1-open),(p.z+q.z)/2));}
      pts.push(new T.Vector3(p.x,p.y,p.z));
    });
    pts.unshift(new T.Vector3(nucs[0].position.x-3,nucs[0].position.y,nucs[0].position.z));
    pts.push(new T.Vector3(nucs[NN-1].position.x+3,nucs[NN-1].position.y,nucs[NN-1].position.z));
    const cur=new T.CatmullRomCurve3(pts);
    if(linkMesh){linkMesh.geometry.dispose();linkMesh.geometry=new T.TubeGeometry(cur,140,.14,6,false);}
    else{linkMesh=new T.Mesh(new T.TubeGeometry(cur,140,.14,6,false),linkMat);linkMesh.userData.pid='dna';chrom.add(linkMesh);}
  }
  layoutChrom(1);chrom.scale.setScalar(.85);
  [['Nucleosome (DNA quấn quanh histone)',PAL.bb,-3.2,4.4],
   ['DNA nối (linker DNA)',PAL.bb2,7.4,2.6],
   ['Histone — lõi 8 protein',PAL.his,-7.0,-3.5],
   ['Đuôi histone',PAL.tail,7.2,-3.5]].forEach(d=>{
    const s=labelSprite(d[0],d[1],.6);s.position.set(d[2],d[3],0);chrom.add(s);});

  /* ---- mức 2: một gen ---- */
  const gene=new T.Group();gene.visible=false;gene.scale.setScalar(.72);root.add(gene);
  const GL=30;
  gene.add(dnaStraight(GL,.95,7,.14,MAT(PAL.bb),MAT(PAL.bb2),MAT(PAL.rung)));
  const RG=[
    ['enhancer',-12.2,3.4,PAL.enh,'Enhancer'],
    ['promoter',-7.4,3.6,PAL.pro,'Promoter/CpG'],
    ['exon1',-1.6,3.2,PAL.exon,'Exon 1'],
    ['intron1',1.1,2.2,PAL.intron,'Intron 1'],
    ['exon2',3.8,3.0,PAL.exon,'Exon 2'],
    ['intron2',6.4,2.2,PAL.intron,'Intron 2'],
    ['exon3',9.0,3.0,PAL.exon,'Exon 3'],
    ['polya',12.4,2.6,PAL.poly,'polyA']
  ];
  const regions={},TRK_Y=-2.3;
  RG.forEach((r,i)=>{
    const thin=/^intron/.test(r[0]);
    const m=new T.Mesh(new T.BoxGeometry(r[2],thin?.5:1.25,.7),MAT(r[3]));
    m.position.set(r[1],TRK_Y,0);m.userData.pid=r[0];
    regions[r[0]]=m;gene.add(m);
    const s=labelSprite(r[4],r[3],.62);s.position.set(r[1],i%2?-4.6:-3.4,0);gene.add(s);
  });
  // nối hai đầu dải bằng đường mảnh cho liền mạch
  const trkLine=new T.Mesh(new T.BoxGeometry(27.8,.12,.2),MAT(0xaab6c6));
  trkLine.position.set(-.1,TRK_Y,0);gene.add(trkLine);
  function bracket(x1,x2,col,txt){
    const g=new T.Group(),y=-5.7;
    const bar=new T.Mesh(new T.BoxGeometry(x2-x1,.16,.18),MAT(col));bar.position.set((x1+x2)/2,y,0);g.add(bar);
    [x1,x2].forEach(x=>{const t=new T.Mesh(new T.BoxGeometry(.16,.66,.18),MAT(col));t.position.set(x,y+.33,0);g.add(t)});
    const s=labelSprite(txt,col,.56);s.position.set((x1+x2)/2,y-.95,0);g.add(s);
    return g;
  }
  gene.add(bracket(-14.1,-4.6,PAL.pro,'Vùng điều hoà'));
  gene.add(bracket(-4.6,13.8,PAL.exon,'Vùng mã hoá'));
  // TSS
  const tss=new T.Group();tss.position.x=-4.6;
  const sh=new T.Mesh(new T.CylinderGeometry(.08,.08,2.4,8),MAT(PAL.tss));sh.position.y=1.2;tss.add(sh);
  const ar=new T.Mesh(new T.CylinderGeometry(0,.3,.7,10),MAT(PAL.tss));ar.position.set(.7,2.4,0);ar.rotation.z=-Math.PI/2;tss.add(ar);
  const sh2=new T.Mesh(new T.CylinderGeometry(.08,.08,1.4,8),MAT(PAL.tss));sh2.position.set(.35,2.4,0);sh2.rotation.z=Math.PI/2;tss.add(sh2);
  tss.traverse(o=>{if(o.isMesh)o.userData.pid='tss'});
  gene.add(tss);
  const tssL=labelSprite('TSS — bắt đầu phiên mã',PAL.tss,.58);tssL.position.set(-2.6,3.2,0);gene.add(tssL);
  // nhãn hai vùng

  // dấu methyl trên promoter/CpG
  const meMat=MAT(PAL.me,{emissive:PAL.me,emissiveIntensity:.3});
  const meBalls=[];
  for(let i=0;i<7;i++){
    const b=new T.Mesh(new T.SphereGeometry(.26,12,10),meMat);
    b.position.set(-9.0+i*.62,1.25,.5*Math.sin(i*1.4));b.userData.pid='methyl';b.visible=false;
    gene.add(b);meBalls.push(b);
  }
  // yếu tố phiên mã
  const tfs=[];
  [[-12.2,PAL.tf1],[-11.2,PAL.tf2],[-7.8,PAL.tf1],[-6.6,PAL.tf2]].forEach(d=>{
    const m=new T.Mesh(new T.SphereGeometry(.72,16,12),MAT(d[1]));
    m.scale.set(1,.8,.9);m.position.set(d[0],1.9,.2);m.userData.pid='tf';m.visible=false;
    gene.add(m);tfs.push(m);
  });
  const tfL=labelSprite('Yếu tố phiên mã',PAL.tf1,.58);tfL.position.set(-10.5,5.7,0);tfL.visible=false;gene.add(tfL);
  // RNA polymerase
  const pol=new T.Group();
  const pb=new T.Mesh(new T.SphereGeometry(1.25,20,16),MAT(PAL.pol));pb.scale.set(1.15,1,1);pol.add(pb);
  const pc=new T.Mesh(new T.SphereGeometry(.55,14,12),MAT(0xffd27f));pc.position.set(.2,.85,.55);pol.add(pc);
  pol.traverse(o=>{if(o.isMesh)o.userData.pid='pol'});
  pol.position.set(-4.6,1.3,0);pol.visible=false;gene.add(pol);
  const polL=labelSprite('RNA polymerase',PAL.pol,.58);polL.position.set(0,3.4,0);polL.visible=false;pol.add(polL);
  // mRNA
  const mPts=[];for(let i=0;i<=60;i++){const t=i/60,x=-4.6+t*17;
    mPts.push(new T.Vector3(x,1.6+Math.sin(t*9)*.55,.9+Math.sin(t*6)*.5));}
  const mGeo=new T.TubeGeometry(new T.CatmullRomCurve3(mPts),120,.17,7,false);
  const mrna=new T.Mesh(mGeo,MAT(PAL.mrna,{emissive:PAL.mrna,emissiveIntensity:.15}));
  mrna.userData.pid='mrna';mrna.visible=false;gene.add(mrna);
  const mL=labelSprite('mRNA',PAL.mrna,.58);mL.position.set(7,5.7,1);mL.visible=false;gene.add(mL);
  // tổn thương DNA
  const dmg=new T.Group();dmg.position.set(2.2,0,0);
  [0,1].forEach(i=>{const m=new T.Mesh(new T.TorusGeometry(.85,.12,8,18,Math.PI),MAT(PAL.dmg,{emissive:PAL.dmg,emissiveIntensity:.4}));
    m.rotation.set(Math.PI/2,0,i?Math.PI:0);m.position.x=i?.35:-.35;m.userData.pid='damage';dmg.add(m)});
  dmg.visible=false;gene.add(dmg);

  // microRNA / lncRNA bám mRNA
  const mirs=[];
  for(let i=0;i<4;i++){
    const m=new T.Mesh(new T.SphereGeometry(.34,12,10),MAT(0xe04fb0,{emissive:0xe04fb0,emissiveIntensity:.35}));
    m.userData.pid='mir';m.visible=false;gene.add(m);mirs.push(m);
  }
  const mirL=labelSprite('RNA điều hoà (microRNA)',0xe04fb0,.56);mirL.position.set(1,6.9,1.4);mirL.visible=false;gene.add(mirL);

  /* ---- trạng thái ---- */
  const st={open:1,methyl:0,acetyl:1,tf:1,damage:0,tx:1,mir:0},tg=Object.assign({},st);
  let level='chrom',spin=.0022,t0=performance.now(),raf=0,dead=false;
  let polT=0,proteins=[],hiK='';
  function focus(k){hiK=k||''}
  const protGeo=new T.SphereGeometry(.42,12,10),protMat=MAT(PAL.prot,{emissive:PAL.prot,emissiveIntensity:.25});

  function rate(){return clamp(st.open*.42+st.tf*.42+st.acetyl*.16-st.methyl*.62-st.damage*.3,.04,1)}

  /* ---- camera ---- */
  const camT={d:34,y:3,rx:-.12};let camD=34,camY=3,camRX=-.12;
  function fit(hw,hh){
    const vf=cam.fov*Math.PI/360,dv=hh/Math.tan(vf),hf=Math.atan(Math.tan(vf)*cam.aspect);
    return Math.max(dv,hw/Math.tan(hf))*1.06;
  }
  function setLevel(L){
    level=L;chrom.visible=(L==='chrom');gene.visible=(L==='gene');
    if(L==='gene'){root.rotation.y=0;spin=0;camT.d=fit(11.6,5.0);camT.y=.1}
    else{spin=.0022;camT.d=fit(13.5,4.8);camT.y=1.4}
    if(opt.onLevel)opt.onLevel(L);
  }
  setLevel('chrom');

  /* ---- xoay / zoom bằng tay ---- */
  let drag=null,moved=0;
  const pt=e=>({x:e.clientX,y:e.clientY});
  ren.domElement.addEventListener('pointerdown',e=>{drag={...pt(e),ry:root.rotation.y,rx:camRX};moved=0;
    ren.domElement.setPointerCapture&&ren.domElement.setPointerCapture(e.pointerId);ren.domElement.style.cursor='grabbing'});
  ren.domElement.addEventListener('pointermove',e=>{if(!drag)return;
    const p=pt(e),dx=p.x-drag.x,dy=p.y-drag.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));
    root.rotation.y=drag.ry+dx*.009;camRX=clamp(drag.rx-dy*.006,-.95,.75);});
  function endDrag(e){if(!drag)return;const wasClick=moved<6;drag=null;ren.domElement.style.cursor='grab';
    if(wasClick)pick(e);}
  ren.domElement.addEventListener('pointerup',endDrag);
  ren.domElement.addEventListener('pointercancel',()=>{drag=null;ren.domElement.style.cursor='grab'});
  ren.domElement.addEventListener('wheel',e=>{e.preventDefault();camT.d=clamp(camT.d+e.deltaY*.03,12,60)},{passive:false});
  let pinch=0;
  ren.domElement.addEventListener('touchmove',e=>{
    if(e.touches.length!==2)return;e.preventDefault();
    const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
    if(pinch)camT.d=clamp(camT.d-(d-pinch)*.06,12,60);pinch=d;},{passive:false});
  ren.domElement.addEventListener('touchend',()=>{pinch=0});

  /* ---- chọn chi tiết ---- */
  const ray=new T.Raycaster(),v2=new T.Vector2();
  function pick(e){
    if(!opt.onPick)return;
    const r=ren.domElement.getBoundingClientRect();
    v2.x=((e.clientX-r.left)/r.width)*2-1;v2.y=-((e.clientY-r.top)/r.height)*2+1;
    ray.setFromCamera(v2,cam);
    const hit=ray.intersectObjects([level==='chrom'?chrom:gene],true)
      .filter(h=>h.object.visible&&h.object.userData.pid)[0];
    opt.onPick(hit?hit.object.userData.pid:'');
  }

  /* ---- vòng lặp ---- */
  let lastOpen=-1;
  function frame(){
    if(dead)return;raf=requestAnimationFrame(frame);
    const now=performance.now(),dt=Math.min(.05,(now-t0)/1000);t0=now;
    for(const kk in tg)st[kk]=lerp(st[kk],tg[kk],Math.min(1,dt*3.2));
    if(Math.abs(st.open-lastOpen)>.012){layoutChrom(st.open);lastOpen=st.open;}
    // dấu trên đuôi histone
    nucs.forEach((n,i)=>n.userData.tails.forEach((tp,j)=>{
      const on=(j+1)/4<=st.acetyl*1.05;tp.visible=on;
      if(on){tp.material=acMatOf(st.acetyl);tp.scale.setScalar(1+.12*Math.sin(now/300+i+j));}
    }));
    // methyl
    meBalls.forEach((b,i)=>{b.visible=(i+1)/meBalls.length<=st.methyl*1.02;
      if(b.visible)b.position.y=1.25+.08*Math.sin(now/420+i);});
    // yếu tố phiên mã
    tfs.forEach((m,i)=>{const on=(i+1)/tfs.length<=st.tf*1.02;m.visible=on;
      if(on)m.position.y=1.9+.1*Math.sin(now/500+i*1.3);});
    tfL.visible=st.tf>.1;
    // phiên mã
    const R=rate();
    if(level==='gene'&&st.tx>.3){
      polT+=dt*R*.26;
      if(polT>=1){polT=0;
        if(Math.random()>st.mir*.9){const p=new T.Mesh(protGeo,protMat);p.position.set(12.5,2.2,1);p.userData.pid='protein';gene.add(p);proteins.push({m:p,t:0});}}
      pol.visible=true;mrna.visible=true;mL.visible=polT>.35;polL.visible=polT>.28;
      pol.position.x=-4.6+polT*17;
      pol.position.y=1.3+.12*Math.sin(now/200);
      mGeo.setDrawRange(0,Math.max(6,Math.floor(mGeo.index.count*polT)));
    }else{pol.visible=false;mrna.visible=false;mL.visible=false;polL.visible=false;}
    proteins=proteins.filter(p=>{p.t+=dt;p.m.position.y+=dt*1.5;p.m.position.x+=dt*.7;
      p.m.material.opacity=1;p.m.scale.setScalar(1+p.t*.25);
      if(p.t>2.2){gene.remove(p.m);return false}return true});
    const mOn=level==='gene'&&st.mir>.12&&st.tx>.3;
    mirs.forEach((m,i)=>{const on=mOn&&(i+1)/mirs.length<=st.mir*1.05+.2;m.visible=on;
      if(on){const t=((now/2600)+i*.25)%1,x=-4.6+t*17*Math.min(1,polT+.2);
        m.position.set(x,1.6+Math.sin(t*9)*.55+.45,.9+Math.sin(t*6)*.5+.35);}});
    mirL.visible=mOn&&st.mir>.25;
    RG.forEach(r=>{const m=regions[r[0]],
      on=hiK&&(hiK===r[0]||(hiK==='exon'&&/^exon/.test(r[0]))||(hiK==='intron'&&/^intron/.test(r[0])));
      m.material.emissive.setHex(r[3]);
      m.material.emissiveIntensity=on?.3+.3*Math.sin(now/230):0;
      m.scale.set(1,on?1.3:1,on?1.3:1);});
    dmg.visible=st.damage>.12;
    if(dmg.visible){dmg.scale.setScalar(1+.14*Math.sin(now/180));dmg.rotation.x=now/900;}
    // quay chậm khi không kéo
    if(!drag)root.rotation.y+=spin;
    camD=lerp(camD,camT.d,.08);camY=lerp(camY,camT.y,.08);
    cam.position.set(0,camY+Math.sin(camRX)*camD*.55,Math.cos(camRX)*camD);
    cam.lookAt(0,camY*.25,0);
    ren.render(scene,cam);
    if(opt.onTick)opt.onTick(R,st);
  }
  const acCache={};
  function acMatOf(a){const k=a>.66?'a':a>.33?'b':'c';
    if(!acCache[k])acCache[k]=MAT(k==='a'?PAL.ac:k==='b'?0xd0b05a:PAL.me,{emissive:k==='a'?PAL.ac:k==='b'?0xd0b05a:PAL.me,emissiveIntensity:.25});
    return acCache[k]}
  frame();

  function resize(){const w=W0(),h=H0();ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();setLevel(level)}
  const ro=window.ResizeObserver?new ResizeObserver(resize):null;ro&&ro.observe(host);

  const A={
    setLevel,
    get level(){return level},
    setState(o){Object.keys(o||{}).forEach(k=>{if(k in tg)tg[k]=clamp(o[k],0,1)})},
    getState(){return Object.assign({},st)},
    rate,
    reset(){Object.assign(tg,{open:.8,methyl:.25,acetyl:.7,tf:.85,damage:.05,tx:1,mir:.1})},
    focus,
    spin(v){spin=v?.0022:0},
    resize,
    dispose(){dead=true;cancelAnimationFrame(raf);ro&&ro.disconnect();
      scene.traverse(o=>{if(o.geometry)o.geometry.dispose();
        if(o.material){const m=[].concat(o.material);m.forEach(x=>{x.map&&x.map.dispose&&x.map.dispose();x.dispose&&x.dispose()})}});
      try{ren.dispose();ren.forceContextLoss()}catch(e){}
      if(ren.domElement.parentNode)ren.domElement.parentNode.removeChild(ren.domElement);}
  };
  return A;
}
