// Nhịp Sống — Mô hình 3D: cấu trúc gen & điều hoà biểu hiện gen.
// Hai mức: "chrom" (nhiễm sắc chất: DNA quấn quanh histone) và "gene" (một gen trải thẳng).
// Mọi hình khối dựng bằng code, không tải mô hình ngoài.
import * as T from "./three.module.min.js";

const PAL={bb:0x5b8def,bb2:0x8fc0ff,rung:0xbdd4f2,his:0xb0a3d8,tail:0xbdb2e0,
 ac:0x3fae7a,me:0xef5da8,enh:0xf0a93a,pro:0xa86ed6,exon:0x4a86e8,intron:0xc3cedb,
 poly:0xf28ab2,tss:0x2f7fd8,pol:0xf5a623,tf1:0x6fc3dd,tf2:0x8e7cc3,mrna:0xff5fa2,
 dmg:0xe5533d,prot:0x7e57c2};

const MAT=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.34,metalness:.08},o||{}));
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
  const L=LBC[key],s=(size||.72)*.072;
  const sp=new T.Sprite(new T.SpriteMaterial({map:L.tex,transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false}));
  sp.scale.set(L.r*s,s,1);sp.userData.bx=L.r*s;sp.userData.by=s;sp.renderOrder=20;sp.userData.lbl=1;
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
  /* B-DNA: hai mạch lệch nhau 144 độ nên có rãnh lớn và rãnh nhỏ đúng tỉ lệ, 10,5 cặp base mỗi vòng */
  const g=new T.Group(),GR=2.513,N=Math.max(28,Math.round(turns*36)),sA=[],sB=[];
  for(let i=0;i<=N;i++){const t=i/N,x=-len/2+t*len,a=t*turns*Math.PI*2;
    sA.push(new T.Vector3(x,r*Math.cos(a),r*Math.sin(a)));
    sB.push(new T.Vector3(x,r*Math.cos(a+GR),r*Math.sin(a+GR)));}
  [[sA,mA],[sB,mB]].forEach(pm=>{
    const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pm[0]),N*2,rad,8,false),pm[1]);
    m.userData.pid='dna';m.castShadow=true;g.add(m);});
  const n=Math.max(2,Math.round(turns*10.5));
  const inst=new T.InstancedMesh(new T.CylinderGeometry(rad*.5,rad*.5,1,6),mR,n+1);
  const M=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),d=new T.Vector3(),sc=new T.Vector3();
  for(let i=0;i<=n;i++){const t=i/n,x=-len/2+t*len,a=t*turns*Math.PI*2;
    const p1=new T.Vector3(x,r*Math.cos(a),r*Math.sin(a)),
          p2=new T.Vector3(x,r*Math.cos(a+GR),r*Math.sin(a+GR));
    d.subVectors(p2,p1);const L=d.length();d.normalize();
    Q.setFromUnitVectors(UP,d);sc.set(1,L,1);
    M.compose(p1.clone().addScaledVector(d,L/2),Q,sc);inst.setMatrixAt(i,M);}
  inst.instanceMatrix.needsUpdate=true;inst.userData.pid='dna';inst.castShadow=true;g.add(inst);
  return g;
}

/* ---------- nucleosome ---------- */
function nucleosome(){
  const g=new T.Group();
  const core=new T.Mesh(new T.CylinderGeometry(1.02,1.02,1.05,24),MAT(PAL.his,{roughness:.36}));
  core.userData.pid='histone';core.castShadow=true;g.add(core);
  const pts=[],turns=1.7,n=80;
  for(let i=0;i<n;i++){const t=i/(n-1),a=t*turns*Math.PI*2-Math.PI*.35;
    pts.push(new T.Vector3(1.32*Math.cos(a),-.52+t*1.04,1.32*Math.sin(a)));}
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
  ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
  if(T.SRGBColorSpace)ren.outputColorSpace=T.SRGBColorSpace;
  if(T.ACESFilmicToneMapping){ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.12}
  ren.setSize(W0(),H0());
  ren.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:none;cursor:grab';
  host.appendChild(ren.domElement);

  const scene=new T.Scene();
  scene.add(new T.HemisphereLight(0xf3f7ff,0x8d97aa,.78));
  const k=new T.DirectionalLight(0xffffff,1.45);k.position.set(7,14,11);
  k.castShadow=true;k.shadow.mapSize.set(1024,1024);
  k.shadow.camera.near=2;k.shadow.camera.far=140;
  k.shadow.camera.left=-26;k.shadow.camera.right=26;k.shadow.camera.top=22;k.shadow.camera.bottom=-22;
  k.shadow.bias=-0.0015;k.shadow.radius=3;scene.add(k);
  const k2=new T.DirectionalLight(0xdce6ff,.42);k2.position.set(-9,-2,-7);scene.add(k2);
  const k3=new T.DirectionalLight(0xffffff,.5);k3.position.set(-5,6,-9);scene.add(k3);
  const gnd=new T.Mesh(new T.PlaneGeometry(160,110),new T.ShadowMaterial({opacity:.17}));
  gnd.rotation.x=-Math.PI/2;gnd.position.y=-7.2;gnd.receiveShadow=true;gnd.visible=false;scene.add(gnd);

  const cam=new T.PerspectiveCamera(42,W0()/H0(),.1,300);
  const root=new T.Group();scene.add(root);

  /* ---- mức 1: nhiễm sắc chất ---- */
  const NN=7;
  function makeFiber(){
    const g=new T.Group(),nucs=[];let linkMesh=null,last=-9;
    for(let i=0;i<NN;i++){const n=nucleosome();g.add(n);nucs.push(n);}
    const linkMat=MAT(PAL.bb2);
    const geneM=new T.Mesh(new T.BoxGeometry(3.0,.62,.62),MAT(0x3fae7a,{emissive:0x3fae7a,emissiveIntensity:.3}));
    geneM.userData.pid='dna';g.add(geneM);
    const polM=new T.Group();
    const pb=new T.Mesh(new T.SphereGeometry(1.05,18,14),MAT(PAL.pol));pb.scale.set(1.1,1,1);polM.add(pb);
    const pc=new T.Mesh(new T.SphereGeometry(.5,12,10),MAT(0xffd27f));pc.position.set(.2,.75,.5);polM.add(pc);
    polM.traverse(o=>{if(o.isMesh)o.userData.pid='pol'});g.add(polM);
    const rp=[];for(let i=0;i<=22;i++){const t=i/22;rp.push(new T.Vector3(t*5.2,1.3+Math.sin(t*7)*.5,.8+Math.sin(t*5)*.4));}
    const rnaM=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rp),44,.17,6,false),MAT(PAL.mrna,{emissive:PAL.mrna,emissiveIntensity:.2}));
    rnaM.userData.pid='mrna';g.add(rnaM);
    const IM={me:[],tf:[],dmg:[],mir:[]};
    for(let i=0;i<4;i++){const m=new T.Mesh(new T.SphereGeometry(.44,14,12),MAT(0xef5da8,{emissive:0xef5da8,emissiveIntensity:.5}));
      m.userData.pid='methyl';m.userData.grp='me';m.visible=false;g.add(m);IM.me.push(m);}
    [[-1.6,0x6fc3dd],[1.6,0x8e7cc3]].forEach(d=>{const m=new T.Mesh(new T.SphereGeometry(.84,16,12),MAT(d[1],{emissive:d[1],emissiveIntensity:.25}));
      m.scale.set(1,.82,.9);m.userData.pid='tf';m.userData.grp='tf';m.visible=false;g.add(m);IM.tf.push(m);m.userData.dx=d[0];});
    {const m=new T.Mesh(new T.TorusGeometry(.78,.19,8,16,Math.PI*1.4),MAT(0xe5533d,{emissive:0xe5533d,emissiveIntensity:.55}));
     m.rotation.x=Math.PI/2;m.userData.pid='damage';m.userData.grp='dmg';m.visible=false;g.add(m);IM.dmg.push(m);}
    for(let i=0;i<3;i++){const m=new T.Mesh(new T.SphereGeometry(.4,12,10),MAT(0xe04fb0,{emissive:0xe04fb0,emissiveIntensity:.5}));
      m.userData.pid='mir';m.userData.grp='mir';m.visible=false;g.add(m);IM.mir.push(m);}
    const LS=1.18,CL={
      ao:labelSprite('Đuôi histone còn dấu acetyl · DNA nối dài',0x3fae7a,LS),
      ac:labelSprite('Mất dấu acetyl · nucleosome siết sát',0xe5533d,LS),
      co:labelSprite('Gen đọc được · polymerase chạy · mRNA mọc',0x3fae7a,LS),
      cc:labelSprite('Gen bị vùi · polymerase không bám · không mRNA',0xe5533d,LS)};
    let lblOn=false,impT='',dimOn=false;
    const DIMS=[];
    const GRPOF=o=>o.userData.grp||(o.userData.pid==='tail'||o.userData.pid==='mark'?'tail':
      o.userData.pid==='pol'?'pol':o.userData.pid==='mrna'?'rna':o.userData.pid==='dna'?'link':'nuc');
    const KEEP={histone:['tail'],promoter:['me','gene'],enhancer:['tf','gene'],dna:['dmg','link'],mrna:['mir','rna','pol']};
    function applyDim(){
      if(!DIMS.length)g.traverse(o=>{if(o.isMesh&&o.material&&o.material.color)DIMS.push({o,c:o.material.color.getHex()})});
      const keep=KEEP[impT];
      DIMS.forEach(d=>{
        if(d.o.userData.pid==='mark')return;
        const grp=d.o.userData.grp||GRPOF(d.o),hot=!dimOn||!keep||keep.indexOf(grp)>=0;
        d.o.material.color.setHex(d.c);
        if(!hot){d.o.material.color.lerp(new T.Color(0xb9c1cc),.58);d.o.material.transparent=true;d.o.material.opacity=.62;}
        else{d.o.material.transparent=false;d.o.material.opacity=1;
          if(dimOn&&keep&&d.o.material.emissive){d.o.material.emissive.setHex(d.c);d.o.material.emissiveIntensity=.22}}
      });
    }
    Object.keys(CL).forEach(k=>{CL[k].visible=false;g.add(CL[k])});
    function layout(open){
    const sp=lerp(1.08,5.3,open),zig=lerp(2.2,.08,open);
    nucs.forEach((n,i)=>{
      const x=(i-(NN-1)/2)*sp;
      n.position.set(x,(i%2?1:-1)*zig,(i%3-1)*zig*(open>.5?.5:1.1));
      n.rotation.set(.3*Math.sin(i*1.7),i*.9,.25*Math.cos(i*1.3));
      n.scale.setScalar(lerp(.78,1,open));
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
    else{linkMesh=new T.Mesh(new T.TubeGeometry(cur,140,.14,6,false),linkMat);linkMesh.userData.pid='dna';g.add(linkMesh);}
    }
    function mark(open){
      const on=open>.52,x=0,y=-lerp(3.4,2.4,open);
      const nMe=Math.round(4*(1-open)),nTf=Math.round(2*open);
      IM.me.forEach((m,i)=>{m.visible=impT==='promoter'&&i<nMe;m.position.set(-1.5+i*1.0,y+.72,1.2)});
      IM.tf.forEach((m,i)=>{m.visible=impT==='enhancer'&&i<nTf;m.position.set(m.userData.dx,y+1.5,1.2)});
      IM.dmg.forEach(m=>{m.visible=impT==='dna'&&open<.5;m.position.set(-2.8,y+.5,1.0)});
      IM.mir.forEach((m,i)=>{m.visible=impT==='mrna'&&on;m.position.set(1.8+i*1.4,y+1.4,1.8)});
      applyDim();
      ['ao','ac','co','cc'].forEach(k=>CL[k].visible=false);
      if(lblOn){CL[on?'ao':'ac'].visible=true;CL[on?'co':'cc'].visible=true;
        CL.ao.position.set(1.6,4.0,0);CL.ac.position.copy(CL.ao.position);
        CL.co.position.set(1.2,y-1.5,1.0);CL.cc.position.copy(CL.co.position);}
      geneM.position.set(x,y,.9);
      geneM.material.color.setHex(on?0x3fae7a:0x8a97a6);
      geneM.material.emissiveIntensity=on?.35:0;
      polM.position.set(x+.2,y+1.5,1.5);polM.visible=on;
      rnaM.position.set(x+1.1,y+1.0,1.5);rnaM.visible=on;
    }
    layout(1);mark(1);g.scale.setScalar(.85);
    return {g,nucs,setLbl(v){lblOn=!!v;mark(last<0?1:last)},
      setImpact(t,d){impT=t||'';dimOn=!!d;mark(last<0?1:last)},
      set(v){if(Math.abs(v-last)>.012){last=v;layout(v);mark(v)}}};
  }
  const F1=makeFiber(),F2=makeFiber();
  const chrom=F1.g,nucs=F1.nucs;root.add(chrom);
  F2.g.position.set(0,-420,0);root.add(F2.g);
  function layoutChrom(v){F1.set(v)}
  [['Nucleosome (DNA quấn quanh histone)',PAL.bb,-3.2,4.4],
   ['DNA nối (linker DNA)',PAL.bb2,7.4,2.6],
   ['Histone — lõi 8 protein',PAL.his,-7.0,-3.5],
   ['Đuôi histone',PAL.tail,7.2,-3.5]].forEach(d=>{
    const s=labelSprite(d[0],d[1],.6);s.position.set(d[2],d[3],0);s.userData.clbl=1;chrom.add(s);});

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
  const regions={},regLbl={},TRK_Y=-2.3;
  const SPL_OFF={exon2:-2.2,intron2:-2.2,exon3:-4.4,polya:-4.4};
  RG.forEach((r,i)=>{
    const thin=/^intron/.test(r[0]);
    const m=new T.Mesh(new T.BoxGeometry(r[2],thin?.5:1.25,.7),MAT(r[3]));
    m.position.set(r[1],TRK_Y,0);m.userData.pid=r[0];
    regions[r[0]]=m;gene.add(m);
    const s=labelSprite(r[4],r[3],.62);s.position.set(r[1],i%2?-4.6:-3.4,0);gene.add(s);regLbl[r[0]]=s;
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


  /* ---- mức 3: dịch mã thành protein ---- */
  const tran=new T.Group();tran.visible=false;tran.scale.setScalar(.72);root.add(tran);
  const TX0=-9,TX1=9,NAA=13;
  {const pts=[];for(let i=0;i<=40;i++){const t=i/40;pts.push(new T.Vector3(TX0-1.4+t*(TX1-TX0+2.8),2.6,0));}
   const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),80,.2,8,false),MAT(PAL.mrna));
   m.userData.pid='mrna';tran.add(m);}
  const codons=[],CCOL=[0x4a86e8,0x3fae7a,0xf0a93a,0xa86ed6];
  for(let i=0;i<NAA;i++){const c=new T.Mesh(new T.BoxGeometry(1.0,.64,.64),MAT(CCOL[i%4]));
    c.position.set(TX0+i*1.5,2.6,0);c.userData.pid='codon';tran.add(c);codons.push(c);}
  const mrnaTL=labelSprite('mRNA trưởng thành',PAL.mrna,.64);
  mrnaTL.position.set(-5.5,5.4,0);tran.add(mrnaTL);
  const codL=labelSprite('1 codon = 3 base = 1 axit amin',0x4a86e8,.56);
  codL.position.set(4.5,5.4,0);tran.add(codL);
  const ribo=new T.Group();
  const rb1=new T.Mesh(new T.SphereGeometry(1.75,20,16),MAT(0x8e7cc3));rb1.scale.set(1.1,.78,1);rb1.position.y=.85;ribo.add(rb1);
  const rb2=new T.Mesh(new T.SphereGeometry(1.2,18,14),MAT(0xb9aee0));rb2.scale.set(1.1,.7,1);rb2.position.y=3.0;ribo.add(rb2);
  ribo.traverse(o=>{if(o.isMesh)o.userData.pid='ribo'});
  ribo.position.x=TX0;tran.add(ribo);
  const riboL=labelSprite('Ribosome',0x8e7cc3,.62);riboL.position.set(0,-3.3,0);ribo.add(riboL);
  const trna=new T.Group();
  const tb=new T.Mesh(new T.ConeGeometry(.62,1.7,4),MAT(0x2fa8a0));tb.rotation.x=Math.PI;trna.add(tb);
  const taa=new T.Mesh(new T.SphereGeometry(.46,12,10),MAT(0xe0a63f));taa.position.y=1.15;trna.add(taa);
  trna.traverse(o=>{if(o.isMesh)o.userData.pid='trna'});
  trna.visible=false;tran.add(trna);
  const trnaL=labelSprite('tRNA mang axit amin',0x2fa8a0,.58);trnaL.position.set(6,-6.2,0);trnaL.visible=false;tran.add(trnaL);
  const aas=[],aaGeo=new T.SphereGeometry(.64,14,12);
  const AACOL=[0xe0a63f,0x4a86e8,0x3fae7a,0xd6418c,0xa86ed6];
  function aaHome(i){return new T.Vector3(TX0+i*1.5,-2.5+Math.sin(i*.9)*.8,Math.cos(i*.7)*.6)}
  function aaFold(i){const g=Math.PI*(3-Math.sqrt(5)),y=1-(i/(NAA-1))*2,r=Math.sqrt(Math.max(0,1-y*y)),a=g*i;
    return new T.Vector3(TX1-1.5+1.75*r*Math.cos(a),-1.2+1.75*y,1.75*r*Math.sin(a))}
  for(let i=0;i<NAA;i++){const m=new T.Mesh(aaGeo,MAT(AACOL[i%5]));m.userData.pid='poly';m.visible=false;tran.add(m);aas.push(m);}
  const polyL=labelSprite('Chuỗi polypeptide',0xd6418c,.62);
  polyL.position.set(-6,-6.2,0);polyL.visible=false;tran.add(polyL);
  const protL=labelSprite('Protein đã gấp',PAL.prot,.64);
  protL.position.set(TX1-1.5,-5.6,0);protL.visible=false;tran.add(protL);
  let trT=0,foldT=0,holdT=0;


  /* ---- mức 0: cuộn gói DNA → nhiễm sắc thể (chi tiết) ---- */
  const pack=new T.Group();pack.visible=false;pack.position.y=-2.0;root.add(pack);
  const PK=[],PKA=[],PKANN=[];
  function pkAdd(g,an){g.visible=false;pack.add(g);PK.push(g);PKA.push(an||null);return g}
  const MP={phos:0xef8a3c,sugar:0xb9cf3f,A:0x3fae7a,T:0xe5533d,G:0x4a86e8,C:0xf0a93a,
   hb:0x97a3b2,h3:0x4a86e8,h4:0x3fae7a,h2a:0xe8c547,h2b:0xef8a3c,h1:0xd6418c,
   scaf:0x7d8a99,cen:0x9fb0dd,tel:0xffd166,arm:0x6f86c9};
  function leader(g,a,b,c){const d=new T.Vector3().subVectors(b,a),L=d.length();
    const m=new T.Mesh(new T.CylinderGeometry(.045,.045,L,5),MAT(c,{emissive:c,emissiveIntensity:.2}));
    m.position.copy(a).addScaledVector(d,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());g.add(m)}
  function lb(g,txt,col,x,y,z,sz){const s=labelSprite(txt,col,sz||.56);s.position.set(x,y,z||0);s.userData.txt=txt;s.userData.col=col;g.add(s);return s}

  /* ===== 1. DNA xoắn kép ===== */
  {const g=new T.Group(),N=23,R=2.5,LEN=18.5,TURN=2.0;
   const PA=(i,s,kind)=>{const t=i/(N-1),x=-LEN/2+t*LEN,a=t*TURN*Math.PI*2,aa=a+s*Math.PI;
     if(kind==='base'){const mid=(R*.8+.22)/2;return new T.Vector3(x,mid*Math.cos(aa),mid*Math.sin(aa))}
     if(kind==='hb')return new T.Vector3(x,0,0);
     return new T.Vector3(x,R*Math.cos(aa),R*Math.sin(aa))};
   PKANN[0]=[
    {t:'Gốc phosphate',s:'Quả cầu màu cam',c:'#ef8a3c',p:PA(4,0),d:[
      ['Là gì?','Một nhóm gồm 1 nguyên tử phosphor (P) liên kết với 4 nguyên tử oxy (O), biểu diễn đơn giản là PO₄.'],
      ['Nằm ở đâu?','Nằm ở phía ngoài chuỗi xoắn kép DNA, liên kết xen kẽ với các phân tử đường deoxyribose, tạo thành hai khung xương đường – phosphate của DNA.'],
      ['Điểm đặc biệt','Mang điện tích âm, khiến DNA mang điện âm và có khả năng tương tác với các protein histone mang điện dương, giúp DNA quấn quanh histone và đóng gói trong nhân tế bào.'],
      ['Ứng dụng thực tế','Nhờ mang điện tích âm, DNA di chuyển về phía cực dương trong điện trường. Đây là cơ sở của kỹ thuật điện di gel, giúp phân tách và phân tích các đoạn DNA theo kích thước.']]},
    {t:'Đường deoxyribose',s:'Khối năm cạnh',c:'#8d9e2a',p:PA(5,0),d:[
      ['Là gì?','Một phân tử đường gồm 5 nguyên tử carbon, thường tồn tại dưới dạng vòng năm cạnh, có công thức hoá học C₅H₁₀O₄.'],
      ['Nối với ai?','Liên kết với các gốc phosphate để tạo thành khung xương DNA, đồng thời gắn với một trong bốn base nitơ (A, T, G, C) mang thông tin di truyền.'],
      ['Điểm đặc biệt','Đường trong DNA và RNA gần như giống hệt nhau, chỉ khác tại một vị trí: đường trong RNA có nhóm –OH, còn đường trong DNA chỉ có –H, tức là thiếu một nguyên tử oxy.'],
      ['#fig','sugar'],
      ['Ý nghĩa sinh học','Nhóm –OH trong RNA có thể tham gia phản ứng hoá học làm đứt liên kết giữa các nucleotide liền kề. DNA không có nhóm –OH tại vị trí này nên ít xảy ra phản ứng đó và khó bị phân huỷ hơn.'],
      ['#fig','bond'],
      ['#two',[['DNA — Bền vững hơn','Phù hợp để lưu trữ thông tin di truyền lâu dài.'],['RNA — Kém bền hơn','Phù hợp với nhiều nhiệm vụ truyền tải thông tin tạm thời.']]],
      ['#note','Chỉ vì thiếu một nguyên tử oxy trên mỗi phân tử đường mà DNA có cấu trúc hoá học ổn định hơn RNA. Đây là một trong những lý do DNA phù hợp với vai trò lưu trữ thông tin di truyền lâu dài của tế bào.']]},
    {t:'Khung đường – phosphate',s:'Hai dải chạy dọc phía ngoài',c:'#c07a2c',p:PA(10,1),d:[
      ['Là gì?','Hai mạch khung của DNA, do các phân tử đường deoxyribose và gốc phosphate nối luân phiên nhau bằng liên kết phosphodiester tạo thành.'],
      ['Nằm ở đâu?','Nằm ở mặt ngoài chuỗi xoắn kép, bao lấy các cặp base nằm phía trong. Có thể hình dung như hai sợi dây hai bên của một chiếc thang dây xoắn, còn các cặp base là bậc thang.'],
      ['Điểm đặc biệt','Hai mạch chạy ngược chiều nhau, một mạch theo chiều 5′ → 3′ thì mạch kia 3′ → 5′. Do xoắn không đối xứng nên bề mặt DNA hình thành rãnh lớn và rãnh nhỏ.'],
      ['Ứng dụng thực tế','Rãnh lớn là nơi các yếu tố phiên mã và protein điều hoà nhận diện trình tự rồi bám vào để bật hoặc tắt gen. Nhiều thuốc điều trị ung thư cũng được thiết kế để chèn vào các rãnh này.']]},
    {t:'Base G (guanine)',s:'Trụ màu xanh dương',c:'#4a86e8',p:PA(9,0,'base'),d:[
      ['Là gì?','Một trong bốn base nitơ của DNA, công thức C₅H₅N₅O.'],
      ['Nằm ở đâu?','Gắn vào carbon số 1 của đường deoxyribose và hướng vào phía trong chuỗi xoắn kép.'],
      ['Điểm đặc biệt','Thuộc nhóm purine, khung phân tử gồm hai vòng. Luôn bắt cặp với cytosine (C) bằng 3 liên kết hydro, nhiều hơn cặp A – T một liên kết.'],
      ['Ứng dụng thực tế','Vùng DNA giàu G và C bền nhiệt hơn nên cần nhiệt độ cao hơn mới tách được hai mạch. Khi thiết kế mồi cho phản ứng PCR, người ta phải tính tỉ lệ GC để chọn nhiệt độ bắt cặp phù hợp.']]},
    {t:'Base C (cytosine)',s:'Trụ màu vàng cam',c:'#d08f22',p:PA(9,1,'base'),d:[
      ['Là gì?','Một trong bốn base nitơ của DNA, công thức C₄H₅N₃O.'],
      ['Nằm ở đâu?','Gắn vào đường deoxyribose, nằm phía trong chuỗi xoắn kép, đối diện với guanine ở mạch kia.'],
      ['Điểm đặc biệt','Thuộc nhóm pyrimidine, khung phân tử chỉ có một vòng. Bắt cặp với G bằng 3 liên kết hydro. Enzym DNMT có thể gắn thêm nhóm methyl (–CH₃) vào carbon số 5, tạo thành 5-methylcytosine.'],
      ['Ứng dụng thực tế','Mức methyl hoá cytosine tại các đảo CpG ở vùng promoter quyết định gen được bật hay tắt. Đây là cơ chế chính để dinh dưỡng và lối sống tác động lên biểu hiện gen, đồng thời là cơ sở của các xét nghiệm tuổi sinh học.']]},
    {t:'Base A (adenine)',s:'Trụ màu xanh lục',c:'#2f9e6f',p:PA(15,0,'base'),d:[
      ['Là gì?','Một trong bốn base nitơ của DNA, công thức C₅H₅N₅.'],
      ['Nằm ở đâu?','Gắn vào đường deoxyribose và hướng vào trung tâm chuỗi xoắn kép.'],
      ['Điểm đặc biệt','Thuộc nhóm purine, khung phân tử gồm hai vòng. Luôn bắt cặp với thymine (T) bằng 2 liên kết hydro.'],
      ['Ứng dụng thực tế','Adenine còn là thành phần của ATP, phân tử mang năng lượng chính của tế bào, và của các chất mang điện tử NAD⁺ và FAD. Vùng giàu A – T dễ tách mạch nên thường là điểm khởi đầu sao chép DNA.']]},
    {t:'Base T (thymine)',s:'Trụ màu đỏ',c:'#e5533d',p:PA(15,1,'base'),d:[
      ['Là gì?','Một trong bốn base nitơ của DNA, công thức C₅H₆N₂O₂.'],
      ['Nằm ở đâu?','Gắn vào đường deoxyribose, nằm phía trong chuỗi xoắn kép, đối diện với adenine ở mạch kia.'],
      ['Điểm đặc biệt','Thuộc nhóm pyrimidine, khung phân tử một vòng, có sẵn một nhóm methyl ở carbon số 5. Bắt cặp với A bằng 2 liên kết hydro.'],
      ['Ứng dụng thực tế','RNA không dùng thymine mà thay bằng uracil. Hai thymine nằm cạnh nhau dễ bị tia cực tím làm dính lại thành dimer thymine, dạng tổn thương DNA phổ biến nhất khi phơi nắng và là lý do cần chống nắng.']]},
    {t:'Liên kết hydro',s:'Thanh xám ở giữa',c:'#7a8794',p:PA(9,0,'hb'),d:[
      ['Là gì?','Lực hút yếu giữa nguyên tử hydro của base này với nguyên tử nitơ hoặc oxy của base đối diện.'],
      ['Nằm ở đâu?','Ở trung tâm chuỗi xoắn kép, nối hai base nằm đối diện nhau trên hai mạch.'],
      ['Điểm đặc biệt','Cặp A – T có 2 liên kết, cặp G – C có 3 liên kết. Mỗi liên kết rất yếu so với liên kết cộng hoá trị, nhưng hàng triệu liên kết cộng lại đủ giữ hai mạch ổn định.'],
      ['Ứng dụng thực tế','Nhờ yếu nên enzym helicase tách được hai mạch khi sao chép và phiên mã. Nguyên lý này cũng được dùng trong PCR: nâng nhiệt để tách hai mạch, hạ nhiệt để mồi bắt cặp trở lại.']]}];
   const pg=new T.SphereGeometry(.3,12,10),sg=new T.CylinderGeometry(.36,.36,.26,5),
     bg=new T.CylinderGeometry(.28,.28,1,6),hg=new T.CylinderGeometry(.07,.07,1,5);
   const sp=[[],[]];
   for(let i=0;i<N;i++){
     const t=i/(N-1),x=-LEN/2+t*LEN,a=t*TURN*Math.PI*2,isP=i%2===0;
     for(let s=0;s<2;s++){
       const aa=a+s*Math.PI;
       const P=new T.Vector3(x,R*Math.cos(aa),R*Math.sin(aa));
       const m=new T.Mesh(isP?pg:sg,MAT(isP?MP.phos:MP.sugar));
       m.position.copy(P);
       if(!isP)m.rotation.x=aa;
       m.userData.pid=isP?'phos':'sugar';g.add(m);sp[s].push(P);
     }
     if(i%2===1){
       const gc=(i%4===1),pair=gc?['G','C']:['A','T'],nb=gc?3:2;
       const r1=R*.8,r0=.22,mid=(r1+r0)/2,len=r1-r0;
       for(let s=0;s<2;s++){
         const aa=a+s*Math.PI;
         const b=new T.Mesh(bg,MAT(MP[pair[s]]));
         b.position.set(x,mid*Math.cos(aa),mid*Math.sin(aa));
         b.rotation.x=aa;b.scale.y=len;b.userData.pid='base';g.add(b);
       }
       for(let k=0;k<nb;k++){
         const h=new T.Mesh(hg,MAT(MP.hb));
         h.position.set(x+(k-(nb-1)/2)*.24,0,0);
         h.rotation.x=a;h.scale.y=r0*2.1;h.userData.pid='hbond';g.add(h);
       }
     }
   }
   sp.forEach(arr=>arr.forEach((P,i)=>{if(i)leader(g,arr[i-1],P,0xaab6c6)}));
   lb(g,"Gốc phosphate",MP.phos,-6.4,5.1);
   lb(g,"Đường deoxyribose",MP.sugar,-6.4,-5.1);
   lb(g,"Cặp A–T · 2 liên kết hydro",MP.A,4.6,6.3,0,.52);
   lb(g,"Cặp G–C · 3 liên kết hydro",MP.G,4.6,-6.3,0,.52);
   lb(g,"Khung đường–phosphate luân phiên",MP.phos,-1.5,7.4,0,.5);
   pkAdd(g,null);}

  /* ===== 2. Nucleosome ===== */
  {const g=new T.Group(),CR=1.15,WR=2.45;
   const HK=["h3","h4","h2a","h2b"];
   for(let layer=0;layer<2;layer++)for(let k=0;k<4;k++){
     const kind=HK[k],a=(k/4)*Math.PI*2+(layer?Math.PI/4:0);
     const m=new T.Mesh(new T.SphereGeometry(.98,16,12),MAT(MP[kind]));
     m.position.set(CR*Math.cos(a),layer?.52:-.52,CR*Math.sin(a));
     m.scale.set(1,.9,1);m.userData.pid=kind;g.add(m);
     const tv=new T.Vector3(Math.cos(a)*2.4,(layer?1:-1)*1.5,Math.sin(a)*2.4);
     const tip=new T.Vector3().copy(tv).multiplyScalar(1.55);
     leader(g,new T.Vector3(CR*Math.cos(a),layer?.52:-.52,CR*Math.sin(a)),tv,MP[kind]);
     const tl=new T.Mesh(new T.SphereGeometry(.2,10,8),MAT(0x3fae7a,{emissive:0x3fae7a,emissiveIntensity:.3}));
     tl.position.copy(tip);tl.userData.pid='tail';g.add(tl);
     leader(g,tv,tip,0xc3b9e0);
   }
   const wp=[];for(let i=0;i<110;i++){const t=i/109,a=t*1.72*Math.PI*2-Math.PI*.36;
     wp.push(new T.Vector3(WR*Math.cos(a),-.95+t*1.9,WR*Math.sin(a)));}
   const wrapM=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(wp),110,.26,8,false),MAT(0x5b8def));
   wrapM.userData.pid='wrap';g.add(wrapM);
   const h1=new T.Mesh(new T.SphereGeometry(.72,14,12),MAT(MP.h1));
   h1.position.set(-2.1,-1.5,1.5);h1.userData.pid='h1';g.add(h1);
   [-1,1].forEach(d=>{const t=dnaStraight(4.6,.44,1.3,.17,MAT(0x8fc0ff),MAT(0x8fc0ff),MAT(0xbdd4f2));
     t.position.set(d*5.3,d*1.5,d*1.2);t.rotation.z=d*.2;t.traverse(o=>{if(o.isMesh)o.userData.pid='linker'});g.add(t)});
   [["h3",-4.4,3.0,0],["h4",4.4,3.0,1],["h2a",-4.4,-3.0,2],["h2b",4.4,-3.0,3]].forEach(d=>{
     const a=(d[3]/4)*Math.PI*2;
     leader(g,new T.Vector3(CR*Math.cos(a),0,CR*Math.sin(a)),new T.Vector3(d[1],d[2],0),MP[d[0]]);
     lb(g,d[0].toUpperCase(),MP[d[0]],d[1]*1.22,d[2]*1.22,0,.5);});
   lb(g,"H1 kẹp chỗ DNA ra vào",MP.h1,-4.6,-5.6,0,.5);
   lb(g,"DNA 147 cặp base, quấn 1,7 vòng",0x5b8def,-.5,6.6,0,.52);
   lb(g,"Đuôi histone",0xc3b9e0,5.4,5.3,0,.5);
   pkAdd(g,new T.Vector3(WR,.6,.6));}

  /* ===== 3. Sợi chromatin 30 nm ===== */
  {const g=new T.Group(),NN3=20,SR=3.1,ps=[];
   for(let i=0;i<NN3;i++){
     const t=i/(NN3-1),a=t*3.2*Math.PI*2,x=-6.6+t*13.2,
       y=SR*Math.cos(a),z=SR*Math.sin(a);
     const n=new T.Group();
     const core=new T.Mesh(new T.CylinderGeometry(.62,.62,.7,16),MAT(0x9b8ec4));
     core.rotation.x=Math.PI/2;core.userData.pid='nucleo';n.add(core);
     const wp=[];for(let j=0;j<30;j++){const u=j/29,b=u*1.7*Math.PI*2;
       wp.push(new T.Vector3(.76*Math.cos(b),.76*Math.sin(b),-.38+u*.76));}
     const wm=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(wp),34,.13,6,false),MAT(0x5b8def));
     wm.userData.pid='wrap';n.add(wm);
     n.position.set(x,y,z);
     n.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(0,Math.cos(a),Math.sin(a)));
     g.add(n);ps.push(new T.Vector3(x,y,z));
   }
   const lk=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ps),240,.13,6,false),MAT(0x8fc0ff));
   lk.userData.pid='linker';g.add(lk);
   lb(g,"6 nucleosome mỗi vòng xoắn",0x9b8ec4,-1.2,5.9,0,.52);
   lb(g,"DNA nối giữa hai hạt",0x8fc0ff,-1.2,-5.6,0,.52);
   lb(g,"đường kính ~30 nm",0x7d8a99,8.0,2.0,0,.5);
   pkAdd(g,new T.Vector3(ps[12].x,ps[12].y,ps[12].z));}

  /* ===== 4. Vòng gập quanh khung protein ===== */
  {const g=new T.Group(),K=7;
   const ax=new T.Mesh(new T.CylinderGeometry(.26,.26,13.4,10),MAT(MP.scaf));
   ax.rotation.z=Math.PI/2;ax.userData.pid='scaffold';g.add(ax);
   for(let k=0;k<K;k++){
     const rot=k*1.2,x0=-5.8+k*(11.6/(K-1)),pts=[];
     for(let i=0;i<=170;i++){
       const u=i/170,th=u*Math.PI*2;
       const px=x0+1.35*Math.sin(th),py=1.5*(1-Math.cos(th));
       const co=.4,ca=u*18*Math.PI*2;
       const qx=px+co*Math.cos(ca),qy=py,qz=co*Math.sin(ca);
       const cr=Math.cos(rot),sr=Math.sin(rot);
       pts.push(new T.Vector3(qx,qy*cr-qz*sr,qy*sr+qz*cr));
     }
     const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),220,.13,5,false),MAT(0x9b8ec4));
     m.userData.pid='loop';g.add(m);
     const cd=new T.Mesh(new T.TorusGeometry(.5,.14,8,16),MAT(0xd6418c));
     cd.position.set(x0,0,0);cd.rotation.y=Math.PI/2;cd.userData.pid='condensin';g.add(cd);
   }
   lb(g,"Khung protein (condensin)",MP.scaf,-1,-6.4,0,.52);
   lb(g,"Mỗi vòng là sợi 30 nm cuộn tiếp",0x9b8ec4,-1,6.4,0,.52);
   lb(g,"Vòng neo vào khung",0xd6418c,7.6,-3.4,0,.5);
   pkAdd(g,new T.Vector3(1.5,3.4,0));}

  /* ===== 5. Nhiễm sắc thể ===== */
  {const g=new T.Group();
   function arm(sx,up,len,rad){
     const pts=[];
     for(let i=0;i<=190;i++){
       const u=i/190,y=up*(1.0+u*len),
         bend=sx*(1.0+u*1.5),co=rad*(1-u*.25),ca=u*9*Math.PI*2;
       pts.push(new T.Vector3(bend+co*Math.cos(ca),y,co*Math.sin(ca)));
     }
     const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),260,.26,6,false),MAT(MP.arm));
     m.userData.pid=up>0?'parm':'qarm';g.add(m);
     const tip=new T.Mesh(new T.SphereGeometry(.52,14,12),MAT(MP.tel,{emissive:MP.tel,emissiveIntensity:.35}));
     tip.position.set(sx*(1.0+1.5),up*(1.0+len),0);tip.userData.pid='telomere';g.add(tip);
   }
   [-1,1].forEach(sx=>{arm(sx,1,3.4,.78);arm(sx,-1,4.8,.86);
     const cm=new T.Mesh(new T.TorusGeometry(.78,.2,8,18),MAT(MP.cen));
     cm.position.set(sx*1.0,0,0);cm.rotation.y=Math.PI/2;cm.userData.pid='centromere';g.add(cm);});
   const br=new T.Mesh(new T.CylinderGeometry(.3,.3,2.0,10),MAT(MP.cen));
   br.rotation.z=Math.PI/2;br.userData.pid='centromere';g.add(br);
   lb(g,"Nhiễm sắc tử chị em",MP.arm,-5.6,5.0,0,.52);
   lb(g,"Tâm động",MP.cen,6.0,1.5,0,.5);
   lb(g,"Telomere — mũ bảo vệ hai đầu",MP.tel,-4.6,-6.4,0,.5);
   lb(g,"Cánh ngắn (p)",MP.arm,2.0,6.4,0,.5);
   lb(g,"Cánh dài (q)",MP.arm,2.0,-6.4,0,.5);
   pkAdd(g,new T.Vector3(1.6,3.0,0));}

  let pkI=0,pkPrev=-1,pkMix=1,pkAuto=0,pkHold=0;
  const PKD=[17,16,18,17.5,20],INS=126;
  const insCam=new T.PerspectiveCamera(42,1,.1,400);
  const _av=new T.Vector3();
  function packStep(i,man){pkPrev=pkI;pkI=(i+PK.length)%PK.length;pkMix=0;pkHold=0;insWas=false;
    if(opt.onInset)opt.onInset(-1);if(man)pkAuto=0;if(opt.onPack)opt.onPack(pkI)}

  const CLS=1.16,GCL={
    pro0:labelSprite('Promoter sạch — polymerase bám được',0x3fae7a,CLS),
    pro1:labelSprite('Promoter bị phủ CH₃ — bị niêm phong',0xef5da8,CLS),
    enh1:labelSprite('Yếu tố phiên mã bám enhancer — kéo polymerase tới',0x3fae7a,CLS),
    enh0:labelSprite('Không còn yếu tố phiên mã bám — gen không được gọi',0xe5533d,CLS),
    dna0:labelSprite('DNA nguyên vẹn — phiên mã chạy suốt gen',0x3fae7a,CLS),
    dna1:labelSprite('DNA đứt — phiên mã dừng tại chỗ hỏng',0xe5533d,CLS),
    mir0:labelSprite('mRNA ra protein bình thường',0x3fae7a,CLS),
    mir1:labelSprite('microRNA bám vào mRNA — chặn dịch mã',0xe04fb0,CLS)};
  Object.keys(GCL).forEach(k=>{GCL[k].visible=false;GCL[k].userData.cmpl=1;GCL[k].position.set(1.6,-4.3,0);gene.add(GCL[k])});

  /* ---- cảnh cận cảnh dùng cho so sánh và chạy diễn biến ---- */
  const foc=new T.Group();foc.visible=false;root.add(foc);
  /* ===== Nucleosome dựng theo thông số cấu trúc công bố (1KX5 / Luger 1997, Davey 2002) =====
     siêu xoắn trái 1,65 vòng · bán kính 41,8 Å · bước 25,9 Å · 147 bp · xoắn 10,2 bp/vòng
     đường kính chuỗi đôi 20 Å · lõi 8 histone hình đĩa nêm ~65 Å × 55 Å
     Đơn vị trong cảnh: 1 = 10 Å. Màu histone theo quy ước: H3 lam, H4 lục, H2A vàng, H2B đỏ. */
  const NUC={R:4.18,PITCH:2.59,TURNS:1.65,NBP:147,TWIST:10.2,DR:1.0,GROOVE:2.513};
  function nucFrame(th){
    const R=NUC.R,k=NUC.PITCH/(2*Math.PI);
    const p=new T.Vector3(R*Math.cos(th),R*Math.sin(th),-k*th);
    const tg=new T.Vector3(-R*Math.sin(th),R*Math.cos(th),-k).normalize();
    const n=new T.Vector3(Math.cos(th),Math.sin(th),0);
    n.addScaledVector(tg,-n.dot(tg)).normalize();
    const b=new T.Vector3().crossVectors(tg,n).normalize();
    return {p,n,b};
  }
  /* chuỗi đôi chạy trên siêu xoắn, từ bp a tới bp b (0..1 theo chiều dài 147 bp) */
  function nucDuplex(a,b,mA,mB,mR){
    const g=new T.Group();
    const th0=-NUC.TURNS*Math.PI,th1=NUC.TURNS*Math.PI,N=Math.round((b-a)*NUC.NBP);
    const s1=[],s2=[],mid=[];
    for(let i=0;i<=N;i++){
      const u=a+(b-a)*i/N,th=th0+(th1-th0)*u,F=nucFrame(th);
      const ph=u*NUC.NBP*2*Math.PI/NUC.TWIST;
      s1.push(F.p.clone().addScaledVector(F.n,NUC.DR*Math.cos(ph)).addScaledVector(F.b,NUC.DR*Math.sin(ph)));
      s2.push(F.p.clone().addScaledVector(F.n,NUC.DR*Math.cos(ph+NUC.GROOVE)).addScaledVector(F.b,NUC.DR*Math.sin(ph+NUC.GROOVE)));
      mid.push(F.p.clone());
    }
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(s1),N*2,.3,8,false),mA));
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(s2),N*2,.3,8,false),mB));
    const rg=new T.CylinderGeometry(.11,.11,1,6),inst=new T.InstancedMesh(rg,mR,N+1);
    const M=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),d=new T.Vector3(),sc=new T.Vector3();
    for(let i=0;i<=N;i++){
      d.subVectors(s2[i],s1[i]);const len=d.length();d.normalize();
      Q.setFromUnitVectors(UP,d);sc.set(1,len,1);
      M.compose(s1[i].clone().addScaledVector(d,len/2),Q,sc);inst.setMatrixAt(i,M);
    }
    inst.instanceMatrix.needsUpdate=true;inst.castShadow=true;g.add(inst);
    g.userData.ends=[{p:s1[0],m:mid[0]},{p:s1[N],m:mid[N]}];
    return g;
  }
  /* đoạn DNA bong ra khỏi lõi, nối tiếp đúng hướng tiếp tuyến ở đầu đã tháo */
  function nucPeel(u,dir,mA,mB,mR){
    const th0=-NUC.TURNS*Math.PI,th1=NUC.TURNS*Math.PI,th=th0+(th1-th0)*u,F=nucFrame(th);
    const tg=new T.Vector3(-NUC.R*Math.sin(th),NUC.R*Math.cos(th),-NUC.PITCH/(2*Math.PI)).normalize().multiplyScalar(dir);
    const out=new T.Vector3(Math.cos(th),Math.sin(th),0);
    const pts=[];
    for(let i=0;i<=28;i++){const t=i/28;
      pts.push(F.p.clone().addScaledVector(tg,t*3.4).addScaledVector(out,t*t*2.0))}
    const cur=new T.CatmullRomCurve3(pts),g=new T.Group();
    const s1=[],s2=[],L=34;
    for(let i=0;i<=L;i++){
      const t=i/L,p=cur.getPoint(t),tt=cur.getTangent(t);
      let n=new T.Vector3(0,0,1).cross(tt);if(n.lengthSq()<1e-4)n=new T.Vector3(1,0,0);n.normalize();
      const b=new T.Vector3().crossVectors(tt,n).normalize();
      const ph=t*L*2*Math.PI/NUC.TWIST*1.4;
      s1.push(p.clone().addScaledVector(n,NUC.DR*Math.cos(ph)).addScaledVector(b,NUC.DR*Math.sin(ph)));
      s2.push(p.clone().addScaledVector(n,NUC.DR*Math.cos(ph+NUC.GROOVE)).addScaledVector(b,NUC.DR*Math.sin(ph+NUC.GROOVE)));
    }
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(s1),L*2,.3,8,false),mA));
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(s2),L*2,.3,8,false),mB));
    const inst=new T.InstancedMesh(new T.CylinderGeometry(.11,.11,1,6),mR,L+1);
    const M=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),d=new T.Vector3(),sc=new T.Vector3();
    for(let i=0;i<=L;i++){d.subVectors(s2[i],s1[i]);const len=d.length();d.normalize();
      Q.setFromUnitVectors(UP,d);sc.set(1,len,1);
      M.compose(s1[i].clone().addScaledVector(d,len/2),Q,sc);inst.setMatrixAt(i,M)}
    inst.instanceMatrix.needsUpdate=true;g.add(inst);
    return g;
  }
  const HIS={H3:0x2f5fb8,H4:0x2f9e5e,H2A:0xe3b93a,H2B:0xd1483c};
  /* lõi 8 histone: (H3–H4)x2 ở giữa, hai dimer H2A–H2B kẹp trên dưới */
  const HSUB=[
   ['H3',150,1.25,.45],['H3',330,1.25,-.45],
   ['H4',214,1.50,-.55],['H4', 34,1.50,.55],
   ['H2A', 78,1.45,1.85],['H2A',258,1.45,-1.85],
   ['H2B', 18,1.60,1.80],['H2B',198,1.60,-1.80]];
  function nucCore(){
    const g=new T.Group(),subs=[];
    HSUB.forEach(h=>{
      const a=h[1]*Math.PI/180;
      const m=new T.Mesh(new T.SphereGeometry(.92,30,22),MAT(HIS[h[0]],{roughness:.34}));
      m.scale.set(1.28,1.28,.92);
      m.position.set(h[2]*Math.cos(a),h[2]*Math.sin(a),h[3]);
      m.userData.pid='histone';m.userData.his=h[0];
      m.castShadow=true;m.receiveShadow=true;g.add(m);subs.push(m);
    });
    g.userData.subs=subs;return g;
  }
  /* đuôi N tận cùng luồn ra ngoài giữa hai vòng DNA */
  function nucTails(mat,curl){
    const g=new T.Group(),arr=[];
    HSUB.forEach((h,i)=>{
      const a=h[1]*Math.PI/180,r0=h[2],z0=h[3];
      const out=new T.Vector3(Math.cos(a),Math.sin(a),0);
      const p=[new T.Vector3(r0*Math.cos(a),r0*Math.sin(a),z0)];
      const far=curl?3.2:5.6,lift=curl?-.4:1.1;
      for(let k=1;k<=4;k++){const t=k/4,aa=a+(curl?t*.9:t*.25);
        const rr=r0+(far-r0)*t;
        p.push(new T.Vector3(rr*Math.cos(aa),rr*Math.sin(aa),z0+lift*t+(curl?0:.5*Math.sin(t*Math.PI))))}
      const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),26,.17,6,false),mat);
      m.userData.pid='tail';m.userData.his=h[0];m.castShadow=true;g.add(m);arr.push(m);
      g.userData.tip=g.userData.tip||[];g.userData.tip.push(p[p.length-1].clone());
    });
    g.userData.arr=arr;return g;
  }

  const FOC={};
  let fg=1,fgT=1,focCapS=null,focCapTx='';
  function lbF(t,c,x,y){const sp=labelSprite(t,c,.8);sp.position.set(x,y,1.8);return sp}
  function lbT(t,c,x,y,z,sz){const sp=labelSprite(t,c,sz||.72);sp.position.set(x,y,z||1.5);return sp}
  function scS(sp,k){const b=sp.userData;sp.scale.set((b.bx||1)*k,(b.by||1)*k,1)}
  function lead(g,x0,y0,x1,y1,col){
    const a=new T.Vector3(x0,y0,1.7),b=new T.Vector3(x1,y1,1.3),
      d=new T.Vector3().subVectors(b,a),L=d.length();
    const m=new T.Mesh(new T.CylinderGeometry(.06,.06,L,5),MAT(col,{emissive:col,emissiveIntensity:.4}));
    m.position.copy(a).addScaledVector(d,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());g.add(m);
    const h=new T.Mesh(new T.ConeGeometry(.26,.6,9),MAT(col,{emissive:col,emissiveIntensity:.45}));
    h.position.copy(b);h.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());g.add(h);
    m.userData.lead=1;h.userData.lead=1;return [m,h]}
  function focGrp(k){const g=new T.Group();g.visible=false;foc.add(g);FOC[k]={g,on:[],off:[],up:null};return g}
  function xMark(x,y){const g=new T.Group();
    [1,-1].forEach(d=>{const m=new T.Mesh(new T.BoxGeometry(2.4,.34,.34),MAT(0xe5533d,{emissive:0xe5533d,emissiveIntensity:.45}));
      m.rotation.z=d*Math.PI/4;g.add(m)});
    g.position.set(x,y,1.6);return g}
  function polBall(r){const g=new T.Group();
    const a=new T.Mesh(new T.SphereGeometry(r,20,16),MAT(PAL.pol));a.scale.set(1.12,1,1);g.add(a);
    const b=new T.Mesh(new T.SphereGeometry(r*.42,12,10),MAT(0xffd27f));b.position.set(r*.2,r*.7,r*.55);g.add(b);
    g.traverse(o=>{if(o.isMesh)o.userData.pid='pol'});return g}
  function rnaStrand(x0,y0,len){const pts=[];
    for(let i=0;i<=26;i++){const t=i/26;pts.push(new T.Vector3(x0+t*len,y0+Math.sin(t*6.5)*.5,.8+Math.sin(t*5)*.4))}
    const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts),52,.21,7,false);
    const m=new T.Mesh(geo,MAT(PAL.mrna,{emissive:PAL.mrna,emissiveIntensity:.22}));
    m.userData.pid='mrna';m.userData.full=geo.index.count;return m}
  function enz(x,y,r,col){const m=new T.Mesh(new T.SphereGeometry(r,18,14),MAT(col,{emissive:col,emissiveIntensity:.22}));
    m.scale.set(1.15,.92,1);m.position.set(x,y,1.3);return m}
  function arw(g,x0,y0,x1,y1,col){
    const gg=new T.Group(),a=new T.Vector3(x0,y0,2.0),b=new T.Vector3(x1,y1,2.0),
      d=new T.Vector3().subVectors(b,a),L=d.length(),u=d.clone().normalize();
    const sh=new T.Mesh(new T.CylinderGeometry(.11,.11,L*.72,8),MAT(col,{emissive:col,emissiveIntensity:.3}));
    sh.position.copy(a).addScaledVector(d,.36);
    sh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u);gg.add(sh);
    const hd=new T.Mesh(new T.ConeGeometry(.32,.76,10),MAT(col,{emissive:col,emissiveIntensity:.3}));
    hd.position.copy(a).addScaledVector(d,.86);
    hd.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u);gg.add(hd);
    g.add(gg);return gg}
  // máy phiên mã chạy dọc một đoạn DNA
  function runner(g,x0,len,y,rnaY){
    const pol=polBall(1.45);g.add(pol);
    const rna=rnaStrand(x0+1.3,rnaY,len*.62);g.add(rna);
    return {pol,rna,step(t){pol.position.set(x0+t*len,y,1.0);
      rna.position.set(x0+t*len-(x0+1.3)+.2,0,0);
      rna.geometry.setDrawRange(0,Math.max(8,Math.floor(rna.userData.full*Math.min(1,t*1.1))));}}}

  /* A. methyl hoá promoter */
  {const g=focGrp('promoter'),F=FOC.promoter;
   const d=dnaStraight(21,.9,4,.16,MAT(PAL.bb),MAT(PAL.bb2),MAT(PAL.rung));d.position.y=-1.8;g.add(d);
   const pro=new T.Mesh(new T.BoxGeometry(5.6,1.6,1.6),MAT(PAL.pro));pro.position.set(-5.2,-1.8,0);
   pro.userData.pid='promoter';g.add(pro);
   g.add(lbF('Promoter — đảo CpG',PAL.pro,-8.4,-4.2));lead(g,-7.0,-3.9,-6.2,-2.5,PAL.pro);
   const R=runner(g,-2.6,8.0,.3,.7);
   const polL=lbF('RNA polymerase đang chạy',0x3fae7a,5.2,3.4);g.add(polL);
   const polA=lead(g,4.0,3.1,1.8,.9,0x3fae7a);
   const rnaL=lbF('mRNA tạo ra liên tục',PAL.mrna,6.6,-3.8);g.add(rnaL);
   const rnaA=lead(g,5.6,-3.4,4.6,-.1,PAL.mrna);
   const me=[];for(let i=0;i<6;i++){const m=new T.Mesh(new T.SphereGeometry(.46,14,12),MAT(0xef5da8,{emissive:0xef5da8,emissiveIntensity:.5}));
     m.userData.pid='methyl';g.add(m);me.push(m)}
   const meT=[];[0,3].forEach(i=>{const t=lbT('CH₃',0xef5da8,-7.5+i*.95,1.3,1.3);g.add(t);meT.push(t)});
   const dn=enz(-5.2,2.4,1.5,0xef5da8);dn.userData.pid='methyl';g.add(dn);
   const dnL=lbF('DNMT gắn nhóm CH₃',0xef5da8,-5.2,5.0);g.add(dnL);
   const dnA=lead(g,-5.2,4.6,-5.2,3.6,0xef5da8);
   const dnA2=lead(g,-5.2,1.3,-5.2,.2,0xef5da8);
   const blk=new T.Mesh(new T.BoxGeometry(6.0,.4,2.2),MAT(0xe5533d,{emissive:0xe5533d,emissiveIntensity:.3}));
   blk.position.set(-5.2,-.15,.9);g.add(blk);
   const blkL=lbF('CH₃ bịt kín chỗ bám',0xe5533d,-1.0,-4.2);g.add(blkL);
   const blkA=lead(g,-2.6,-3.9,-3.6,-.5,0xe5533d);
   const polC=polBall(1.5);polC.position.set(1.2,3.0,1.0);g.add(polC);
   const no=xMark(1.2,3.0);no.position.z=2.4;g.add(no);
   const noL=lbF('Polymerase không bám được',0xe5533d,5.4,3.4);g.add(noL);
   const noA=lead(g,3.6,3.1,2.4,3.0,0xe5533d);
   F.on=[R.pol,R.rna,polL,...polA,rnaL,...rnaA];
   F.off=[...me,...meT,dn,dnL,...dnA,...dnA2,polC,no,noL,...noA,blk,blkL,...blkA];
   F.up=(v,now)=>{
     R.step(((now/4200)%1));
     me.forEach((m,i)=>{const k=Math.max(0,Math.min(1,(1-v)*6-i*.6));
       m.position.set(-7.5+i*.95,-.55,.9);m.scale.setScalar(k)});
     meT.forEach(t=>scS(t,Math.max(.001,1-v)));
     dn.position.y=2.4+.25*Math.sin(now/420);
     blk.scale.x=Math.max(.02,1-v);
     polC.position.set(1.2,3.0+.2*Math.sin(now/500),1.0);};}

  /* B. dấu acetyl trên đuôi histone */
  {const g=focGrp('histone'),F=FOC.histone,CX=-4.0;
   const NG=new T.Group();NG.position.set(CX,.2,0);NG.scale.setScalar(.66);
   NG.rotation.set(-.30,.22,0);g.add(NG);NG.updateMatrix();
   const mA=MAT(PAL.bb),mB=MAT(PAL.bb2),mR=MAT(PAL.rung);
   const core=nucCore();NG.add(core);
   const dnaFull=nucDuplex(0,1,mA,mB,mR);NG.add(dnaFull);
   const dnaPart=nucDuplex(.15,.85,mA,mB,mR);NG.add(dnaPart);
   const peelA=nucPeel(.15,-1,mA,mB,mR),peelB=nucPeel(.85,1,mA,mB,mR);NG.add(peelA);NG.add(peelB);
   const tOpen=nucTails(MAT(PAL.tail),false),tCurl=nucTails(MAT(PAL.tail),true);
   NG.add(tOpen);NG.add(tCurl);
   const tO=[tOpen,dnaPart,peelA,peelB],tC=[tCurl,dnaFull],acT=[],plT=[];
   const loc=v=>v.clone().applyMatrix4(NG.matrix);
   [0,2,4,6].forEach((qi,i)=>{
     const to=loc(tOpen.userData.tip[qi]),tc=loc(tCurl.userData.tip[qi]);
     const ac=lbT('Ac',0x3fae7a,to.x,to.y,to.z+.5,.95);g.add(ac);acT.push(ac);
     ac.userData.home=new T.Vector3(to.x,to.y,to.z+.5);
     const pl=lbT('+',0xe5533d,tc.x,tc.y,tc.z+.5,.95);g.add(pl);plT.push(pl);
   });
   const mn1=lbT('−',0x2f7fd8,CX-3.5,-2.2,1.3,.95);g.add(mn1);
   const hat=enz(1.2,3.2,1.2,0x3fae7a);g.add(hat);
   const hatL=lbF('HAT gắn acetyl vào đuôi',0x3fae7a,-1.0,5.2);g.add(hatL);
   const hatA=lead(g,.4,4.8,1.1,4.0,0x3fae7a);
   const hatA2=lead(g,.3,2.9,-1.2,2.6,0x3fae7a);
   const hdac=enz(1.2,3.2,1.2,0xe5533d);g.add(hdac);
   const hdacL=lbF('HDAC và sirtuin gỡ acetyl',0xe5533d,-1.0,5.2);g.add(hdacL);
   const hdacA=lead(g,.4,4.8,1.1,4.0,0xe5533d);
   const hdacA2=lead(g,-1.2,2.6,.3,2.9,0xe5533d);
   const openL=lbF('Hết điện + → DNA nhả lỏng',0x3fae7a,-5.6,-5.2);g.add(openL);
   const openA=lead(g,-5.0,-4.8,-4.4,-2.6,0x3fae7a);
   const tightL=lbF('Đuôi + hút DNA − → cuốn sát lõi',0xe5533d,-4.6,-5.2);g.add(tightL);
   const tightA=lead(g,-4.2,-4.8,-4.0,-1.6,0xe5533d);
   const freeL=dnaStraight(9.0,.75,2,.15,MAT(PAL.bb),MAT(PAL.bb2),MAT(PAL.rung));
   freeL.position.set(4.6,-.6,0);g.add(freeL);
   const R=runner(g,1.6,5.4,1.4,1.8);
   const okL=lbF('Polymerase bám và chạy',0x3fae7a,6.0,-3.4);g.add(okL);
   const okA=lead(g,5.0,-3.0,3.6,.9,0x3fae7a);
   const gapL=lbF('Hở đoạn DNA trống',PAL.bb,7.4,3.6);g.add(gapL);
   const gapA=lead(g,6.4,3.2,5.4,-.1,PAL.bb);
   const polC=polBall(1.4);polC.position.set(5.0,2.6,1.0);g.add(polC);
   const no=xMark(5.0,2.6);no.position.z=2.4;g.add(no);
   const noL=lbF('Không còn chỗ bám',0xe5533d,6.4,-3.4);g.add(noL);
   const noA=lead(g,5.6,-3.0,5.0,1.4,0xe5533d);
   F.on=[...tO,hat,hatL,...hatA,...hatA2,openL,...openA,freeL,R.pol,R.rna,okL,...okA,gapL,...gapA];
   F.off=[...tC,...plT,hdac,hdacL,...hdacA,...hdacA2,tightL,...tightA,polC,no,noL,...noA];
   F.up=(v,now)=>{
     NG.rotation.y=.22+.10*Math.sin(now/2600);
     R.step((now/4200)%1);
     acT.forEach((ac,i)=>{const h=ac.userData.home,k=Math.max(0,Math.min(1,v*4-i*.5));
       scS(ac,k);
       ac.position.set(h.x+(1-v)*(1.2-h.x)*.9,h.y+(1-v)*(3.2-h.y)*.9,h.z)});
     plT.forEach((pl,i)=>scS(pl,Math.max(.001,Math.min(1,(1-v)*4-i*.5))));
     hat.position.y=3.2+.22*Math.sin(now/400);
     hdac.position.y=3.2+.22*Math.sin(now/400);
     polC.position.set(5.0,2.6+.2*Math.sin(now/520),1.0);};}

  /* C. yếu tố phiên mã bám enhancer */
  {const g=focGrp('enhancer'),F=FOC.enhancer;
   const d=dnaStraight(21,.9,4,.16,MAT(PAL.bb),MAT(PAL.bb2),MAT(PAL.rung));d.position.y=-1.8;g.add(d);
   const enh=new T.Mesh(new T.BoxGeometry(4.2,1.6,1.6),MAT(PAL.enh));enh.position.set(-7.2,-1.8,0);
   enh.userData.pid='enhancer';g.add(enh);
   const pro=new T.Mesh(new T.BoxGeometry(3.2,1.6,1.6),MAT(PAL.pro));pro.position.set(0,-1.8,0);
   pro.userData.pid='promoter';g.add(pro);
   g.add(lbF('Enhancer',PAL.enh,-8.6,-4.2));lead(g,-8.0,-3.9,-7.4,-2.5,PAL.enh);
   g.add(lbF('Promoter',PAL.pro,.6,-4.2));lead(g,.4,-3.9,0,-2.5,PAL.pro);
   const tf1=enz(-8.0,.4,1.15,0x6fc3dd),tf2=enz(-6.2,.4,1.15,0x8e7cc3);
   tf1.userData.pid='tf';tf2.userData.pid='tf';g.add(tf1);g.add(tf2);
   const arcP=[];for(let i=0;i<=24;i++){const t=i/24,x=-6.9+t*6.6;arcP.push(new T.Vector3(x,.4+Math.sin(t*Math.PI)*2.0,1.1))}
   const arcG=new T.TubeGeometry(new T.CatmullRomCurve3(arcP),48,.12,6,false);
   const arc=new T.Mesh(arcG,MAT(0x6fc3dd));g.add(arc);arc.userData.full=arcG.index.count;
   const tfL=lbF('Yếu tố phiên mã bám vào',0x3fae7a,-7.4,4.4);g.add(tfL);
   const tfA=lead(g,-7.4,4.0,-7.4,1.6,0x3fae7a);
   const arcL=lbF('DNA gập lại, enhancer chạm promoter',0x6fc3dd,.4,5.2);g.add(arcL);
   const arcA=lead(g,-1.6,4.8,-3.4,2.5,0x6fc3dd);
   const R=runner(g,.2,7.4,.4,.8);
   const polL=lbF('Polymerase chạy',0x3fae7a,6.6,3.0);g.add(polL);
   const polA=lead(g,5.6,2.7,3.4,.9,0x3fae7a);
   const noTfL=lbF('Enhancer trống, không ai bám',0xe5533d,-6.2,4.4);g.add(noTfL);
   const noTfA=lead(g,-7.0,4.0,-7.2,-.6,0xe5533d);
   const no=xMark(0,.4);g.add(no);
   const noL=lbF('Không ai gọi polymerase tới',0xe5533d,5.0,3.6);g.add(noL);
   const noA=lead(g,2.8,3.3,.8,1.1,0xe5533d);
   F.on=[tf1,tf2,arc,tfL,...tfA,arcL,...arcA,R.pol,R.rna,polL,...polA];
   F.off=[noTfL,...noTfA,no,noL,...noA];
   F.up=(v,now)=>{
     R.step((now/4200)%1);
     tf1.position.set(-8.0,.4+.22*Math.sin(now/430),1.3);tf1.scale.setScalar(.9*Math.max(.05,v));
     tf2.position.set(-6.2,.4+.22*Math.sin(now/430+1),1.3);tf2.scale.setScalar(.9*Math.max(.05,v));
     arc.geometry.setDrawRange(0,Math.max(6,Math.floor(arc.userData.full*v)));};}

  /* D. DNA đứt */
  {const g=focGrp('dna'),F=FOC.dna;
   const dL=dnaStraight(8.6,.9,2,.16,MAT(PAL.bb),MAT(PAL.bb2),MAT(PAL.rung));dL.position.set(-6.0,-1.6,0);g.add(dL);
   const dR=dnaStraight(8.6,.9,2,.16,MAT(PAL.bb),MAT(PAL.bb2),MAT(PAL.rung));dR.position.set(6.0,-1.6,0);g.add(dR);
   const dM=dnaStraight(3.4,.9,.8,.16,MAT(PAL.bb),MAT(PAL.bb2),MAT(PAL.rung));dM.position.set(0,-1.6,0);g.add(dM);
   g.add(lbF('Sợi DNA của gen',PAL.bb,-8.0,-4.2));lead(g,-7.0,-3.9,-6.0,-2.4,PAL.bb);
   const R=runner(g,-3.6,7.6,.4,.8);
   const polL=lbF('Phiên mã chạy suốt gen',0x3fae7a,6.0,3.2);g.add(polL);
   const polA=lead(g,4.8,2.9,2.6,.9,0x3fae7a);
   const okL=lbF('DNA nguyên vẹn',0x3fae7a,-6.0,3.4);g.add(okL);
   const okA=lead(g,-5.2,3.0,-3.0,-.9,0x3fae7a);
   const brk=new T.Group();
   [-1,1].forEach(sx=>{const m=new T.Mesh(new T.TorusGeometry(.8,.2,8,16,Math.PI*1.1),MAT(0xe5533d,{emissive:0xe5533d,emissiveIntensity:.5}));
     m.rotation.set(Math.PI/2,0,sx>0?Math.PI:0);m.position.set(sx*.9,-1.6,0);m.userData.pid='damage';brk.add(m)});
   g.add(brk);
   const brkL=lbF('Mạch DNA đứt',0xe5533d,1.6,-4.2);g.add(brkL);
   const brkA=lead(g,.8,-3.9,0,-2.4,0xe5533d);
   const parp=enz(0,2.4,1.4,0xd6418c);parp.userData.pid='damage';g.add(parp);
   const parpL=lbF('PARP1 và bộ máy sửa chữa tới',0xd6418c,.6,5.2);g.add(parpL);
   const parpA=lead(g,0,4.8,0,3.6,0xd6418c);
   const polC=polBall(1.45);polC.position.set(-3.6,2.6,1.0);g.add(polC);
   const no=xMark(-3.6,2.6);no.position.z=2.4;g.add(no);
   const noL=lbF('Phiên mã dừng tại chỗ hỏng',0xe5533d,-5.4,-4.2);g.add(noL);
   const noA=lead(g,-4.6,-3.9,-3.6,1.4,0xe5533d);
   F.on=[dM,R.pol,R.rna,polL,...polA,okL,...okA];
   F.off=[brk,brkL,...brkA,parp,parpL,...parpA,polC,no,noL,...noA];
   F.up=(v,now)=>{
     R.step(v>.5?((now/4200)%1):Math.min(.42,(now/4200)%1));
     dM.scale.x=Math.max(.02,v);
     brk.children.forEach((m,i)=>m.position.x=(i?1:-1)*(.9+(1-v)*.5));
     parp.position.y=2.4+.25*Math.sin(now/430);
     polC.position.set(-3.6,2.6+.2*Math.sin(now/520),1.0);};}

  function focCap(txt,col){
    if(txt===focCapTx)return;focCapTx=txt;
    if(focCapS){foc.remove(focCapS);focCapS=null}
    if(!txt)return;
    focCapS=labelSprite(txt,col||0x2f6fd0,.92);focCapS.position.set(0,6.3,2.4);foc.add(focCapS);
  }
  const V=(x,y,z)=>new T.Vector3(x,y,z||0);
  FOC.promoter.ann=[
   {t:'Promoter — đảo CpG',c:'#a86ed6',p:V(-5.2,-1.8),w:'both'},
   {t:'RNA polymerase đang chạy',c:'#2f9e6f',p:V(1.0,.3,1),w:'on'},
   {t:'mRNA tạo ra liên tục',c:'#ff5fa2',p:V(4.6,.7,1),w:'on'},
   {t:'DNMT gắn nhóm CH₃',c:'#ef5da8',p:V(-5.2,2.4,1.3),w:'off'},
   {t:'CH₃ phủ kín promoter',c:'#ef5da8',p:V(-5.6,-.55,.9),w:'off'},
   {t:'Lớp CH₃ bịt chỗ bám',c:'#e5533d',p:V(-3.0,-.15,.9),w:'off'},
   {t:'Polymerase không bám được',c:'#e5533d',p:V(1.2,3.0,1),w:'off'}];
  FOC.histone.ann=[
   {t:'Lõi 8 histone: H3, H4, H2A, H2B',c:'#2f5fb8',p:V(-4.0,.2),w:'both'},
   {t:'147 cặp base quấn 1,65 vòng',c:'#2f7fd8',p:V(-6.6,-1.6,1),w:'both'},
   {t:'HAT gắn acetyl vào đuôi',c:'#3fae7a',p:V(1.2,3.2,1.3),w:'on'},
   {t:'Nhóm acetyl trên đuôi',c:'#3fae7a',p:V(-1.9,2.7,1.6),w:'on'},
   {t:'Hai đầu DNA bong khỏi lõi',c:'#2f7fd8',p:V(-6.4,1.9,1),w:'on'},
   {t:'Hở đoạn DNA trống',c:'#5b8def',p:V(5.6,-.6),w:'on'},
   {t:'Polymerase bám và chạy',c:'#2f9e6f',p:V(3.4,1.4,1),w:'on'},
   {t:'HDAC và sirtuin gỡ acetyl',c:'#e5533d',p:V(1.2,3.2,1.3),w:'off'},
   {t:'Đuôi tích điện + ôm sát DNA',c:'#e5533d',p:V(-2.3,-1.7,1.3),w:'off'},
   {t:'DNA cuốn kín quanh lõi',c:'#e5533d',p:V(-4.4,-2.6),w:'off'},
   {t:'Không còn chỗ bám',c:'#e5533d',p:V(5.0,2.6,1),w:'off'}];
  FOC.enhancer.ann=[
   {t:'Enhancer',c:'#f0a93a',p:V(-7.2,-1.8),w:'both'},
   {t:'Promoter',c:'#a86ed6',p:V(0,-1.8),w:'both'},
   {t:'Yếu tố phiên mã bám enhancer',c:'#3fae7a',p:V(-7.1,.4,1.3),w:'on'},
   {t:'DNA gập lại, chạm promoter',c:'#6fc3dd',p:V(-3.5,2.3,1.1),w:'on'},
   {t:'Polymerase chạy',c:'#2f9e6f',p:V(3.0,.4,1),w:'on'},
   {t:'Enhancer trống, không ai bám',c:'#e5533d',p:V(-7.2,-.4,1),w:'off'},
   {t:'Không ai gọi polymerase',c:'#e5533d',p:V(0,.4,1.6),w:'off'}];
  FOC.dna.ann=[
   {t:'Sợi DNA của gen',c:'#5b8def',p:V(-6.0,-1.6),w:'both'},
   {t:'DNA nguyên vẹn',c:'#3fae7a',p:V(0,-1.6),w:'on'},
   {t:'Phiên mã chạy suốt gen',c:'#2f9e6f',p:V(2.0,.4,1),w:'on'},
   {t:'Mạch DNA đứt',c:'#e5533d',p:V(0,-1.6),w:'off'},
   {t:'PARP1 và bộ máy sửa chữa tới',c:'#d6418c',p:V(0,2.4,1.3),w:'off'},
   {t:'Phiên mã dừng tại chỗ hỏng',c:'#e5533d',p:V(-3.6,2.6,1),w:'off'}];
  foc.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  let focCur='',annT=0;const annOn=!!opt.onAnnot;const _pv=new T.Vector3();
  /* tầng nào không khai báo sẵn thì lấy luôn các nhãn nổi trong tầng đó làm điểm neo */
  function pkAnn(){
    if(PKANN[pkI])return PKANN[pkI];
    const out=[];PK[pkI].traverse(o=>{if(o.userData.lbl&&o.userData.txt)
      out.push({t:o.userData.txt,c:'#'+(o.userData.col||0x7a8794).toString(16).padStart(6,'0'),p:o.position.clone()})});
    PKANN[pkI]=out;return out}
  function annList(w,h){
    let g,L;
    if(level==='pack'){g=PK[pkI];L=pkAnn()}
    else if(level==='jour'){g=jour;L=JOU.ann}
    else{const F=FOC[focCur];if(!F||!F.ann)return [];g=F.g;L=F.ann}
    const out=[];
    L.forEach(a=>{
      if(a.jg!==undefined&&a.jg!==jouI)return;
      if(a.w==='on'&&fg<=.5)return;if(a.w==='off'&&fg>.5)return;
      _pv.copy(a.p);g.localToWorld(_pv);_pv.project(cam);
      if(_pv.z>1)return;out.push({t:a.t,s:a.s,d:a.d,c:a.c,x:(_pv.x*.5+.5)*w,y:(-_pv.y*.5+.5)*h})});
    return out}
  function focApply(tgt,v,now){
    Object.keys(FOC).forEach(k=>{FOC[k].g.visible=(k===tgt)});
    const F=FOC[tgt];if(!F)return;
    F.on.forEach(o=>o.visible=v>.5);
    F.off.forEach(o=>o.visible=v<=.5);
    if(annOn&&!cmpOn)F.g.traverse(o=>{if(o.userData.lbl||o.userData.lead)o.visible=false});
    if(F.up)F.up(v,now);
  }
  function focSet(tgt,good){focCur=tgt;fg=fgT=good?1:0;focApply(tgt,fg,performance.now())}

  /* ---- cảnh đường đi của tín hiệu: mỗi bước là một thẻ ---- */
  const path=new T.Group();path.visible=false;root.add(path);
  const PSP=9.6;let pathN=[],pathXT=0,pathCur=0;
  const HX=n=>'#'+n.toString(16).padStart(6,'0');
  function wrapTx(x,t,max){const w=[],ws=(t||'').split(' ');let ln='';
    ws.forEach(word=>{const q=ln?ln+' '+word:word;
      if(x.measureText(q).width>max&&ln){w.push(ln);ln=word}else ln=q});
    if(ln)w.push(ln);return w}
  function mkCard(it){
    const W=600,H=400,c=document.createElement('canvas');c.width=W;c.height=H;
    const x=c.getContext('2d');
    x.fillStyle='#fdfdfe';rr(x,8,8,W-16,H-16,36);x.fill();
    x.strokeStyle=HX(it.col);x.lineWidth=7;rr(x,8,8,W-16,H-16,36);x.stroke();
    x.fillStyle=HX(it.col);x.globalAlpha=.10;rr(x,8,8,W-16,112,36);x.fill();x.globalAlpha=1;
    x.textBaseline='middle';
    x.font='76px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui';
    x.fillText(it.ic||'•',40,66);
    x.fillStyle='#1d2430';x.font='bold 40px system-ui,-apple-system,sans-serif';
    x.fillText(it.t,138,52);
    x.fillStyle='#7a8a94';x.font='27px system-ui,-apple-system,sans-serif';
    x.fillText('📍 '+(it.w||''),138,92);
    x.fillStyle='#39414d';x.font='28px system-ui,-apple-system,sans-serif';
    wrapTx(x,it.d,W-84).slice(0,4).forEach((ln,k)=>x.fillText(ln,42,160+k*38));
    let cx=42;const cy=348;
    x.font='26px system-ui,-apple-system,sans-serif';
    (it.c||[]).forEach(ch=>{
      const w=x.measureText(ch.t).width+30;if(cx+w>W-42)return;
      x.fillStyle=ch.bg;rr(x,cx,cy-20,w,40,13);x.fill();
      x.strokeStyle=ch.fg;x.lineWidth=2;rr(x,cx,cy-20,w,40,13);x.stroke();
      x.fillStyle=ch.fg;x.fillText(ch.t,cx+15,cy);cx+=w+9});
    const tex=new T.CanvasTexture(c);tex.anisotropy=4;
    const m=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true}));
    m.scale.set(8.0,5.33,1);return m}
  function pathLoad(items){
    while(path.children.length)path.remove(path.children[0]);
    pathN=[];
    items.forEach((it,i)=>{
      const g=new T.Group();g.position.x=i*PSP;
      g.add(mkCard(it));
      if(i){const col=0xaab6c6;
        const bar=new T.Mesh(new T.CylinderGeometry(.11,.11,PSP-8.4,6),MAT(col));
        bar.rotation.z=Math.PI/2;bar.position.set(-PSP/2,0,0);g.add(bar);
        const hd=new T.Mesh(new T.ConeGeometry(.36,.9,10),MAT(col));
        hd.rotation.z=-Math.PI/2;hd.position.set(-4.4,0,0);g.add(hd)}
      path.add(g);pathN.push(g)});
    path.position.x=0;pathXT=0;pathCur=0}
  function pathAt(i){
    pathCur=i;pathXT=-i*PSP;
    pathN.forEach((g,k)=>{const on=k===i;
      g.scale.setScalar(on?1:.82);
      g.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=on?1:.3}})});
    setLevel('path')}
  /* ---- trạng thái ---- */
  const st={open:1,methyl:0,acetyl:1,tf:1,damage:0,tx:1,mir:0},tg=Object.assign({},st);
  let level='chrom',spin=0,t0=performance.now(),raf=0,dead=false;
  let polT=0,proteins=[],hiK='',spl=0,splT=0,insWas=false;
  let cmpOn=false,cmpLvl='chrom',cmpTgt='';
  const cmpB={open:.5,ac:.5,methyl:0,tf:.8,damage:0,mir:0,tx:1},cmpA={open:.9,ac:.9,methyl:0,tf:.8,damage:0,mir:0,tx:1};
  const CMPLV={histone:'chrom',promoter:'gene',enhancer:'gene',dna:'gene',mrna:'gene'};
  const cmpCam=new T.PerspectiveCamera(42,1,.1,900);
  const GKEEP={promoter:['promoter','methyl'],enhancer:['enhancer','tf'],dna:['dna','damage'],mrna:['mrna','mir','pol']};
  let gDims=null;
  function geneDim(tgt){
    if(!gDims){gDims=[];gene.traverse(o=>{if(o.isMesh&&o.material&&o.material.color)gDims.push({o,c:o.material.color.getHex()})})}
    const keep=GKEEP[tgt];
    gDims.forEach(d=>{
      const pid=d.o.userData.pid||'',hot=!keep||keep.indexOf(pid)>=0;
      d.o.material.color.setHex(d.c);
      if(!hot){d.o.material.color.lerp(new T.Color(0xb9c1cc),.62);d.o.material.transparent=true;d.o.material.opacity=.5;}
      else{d.o.material.transparent=false;d.o.material.opacity=1;}
    });
  }
  function geneVis(S,now){
    const sl=!cmpOn;
    meBalls.forEach((b,i)=>{b.visible=(i+1)/meBalls.length<=(S.methyl||0)*1.02;
      if(b.visible)b.position.y=1.25+.08*Math.sin(now/420+i);});
    tfs.forEach((m,i)=>{const on=(i+1)/tfs.length<=(S.tf||0)*1.02;m.visible=on;
      if(on)m.position.y=1.9+.1*Math.sin(now/500+i*1.3);});
    tfL.visible=sl&&(S.tf||0)>.1;
    const show=(S.tx==null?1:S.tx)>.3;
    pol.visible=show;mrna.visible=show;mL.visible=sl&&show&&polT>.35;polL.visible=sl&&show&&polT>.28;
    if(show){pol.position.x=-4.6+polT*17;pol.position.y=1.3+.12*Math.sin(now/200);
      mGeo.setDrawRange(0,Math.max(6,Math.floor(mGeo.index.count*polT)));}
    const mOn=(S.mir||0)>.12&&show;
    mirs.forEach((m,i)=>{const on=mOn&&(i+1)/mirs.length<=(S.mir||0)*1.05+.2;m.visible=on;
      if(on){const t=((now/2600)+i*.25)%1,x=-4.6+t*17*Math.min(1,polT+.2);
        m.position.set(x,1.6+Math.sin(t*9)*.55+.45,.9+Math.sin(t*6)*.5+.35);}});
    mirL.visible=sl&&mOn&&(S.mir||0)>.25;
    dmg.visible=(S.damage||0)>.12;
    if(cmpOn){Object.keys(GCL).forEach(k=>GCL[k].visible=false);
      const t=cmpTgt;
      if(t==='promoter')GCL[(S.methyl||0)>.5?'pro1':'pro0'].visible=true;
      else if(t==='enhancer')GCL[(S.tf||0)>.5?'enh1':'enh0'].visible=true;
      else if(t==='dna')GCL[(S.damage||0)>.5?'dna1':'dna0'].visible=true;
      else if(t==='mrna')GCL[(S.mir||0)>.5?'mir1':'mir0'].visible=true;}
  }
  function focus(k){hiK=k||''}
  function focSingle(tgt,good,smooth){
    const was=cmpOn;cmpOn=false;cmpTgt='';
    if(was&&opt.onCompare)opt.onCompare(false,0,0,'');
    if(!tgt||!FOC[tgt]){Object.keys(FOC).forEach(k=>FOC[k].g.visible=false);foc.visible=false;focCap('');return}
    focCur=tgt;if(smooth){fgT=good?1:0}else{fg=fgT=good?1:0}
    focApply(tgt,fg,performance.now());setLevel('foc');
  }
  function compare(on,b,a,tgt){
    cmpOn=!!on;cmpTgt=on&&FOC[tgt]?tgt:'';
    if(on&&!cmpTgt)cmpOn=false;
    if(cmpOn){Object.assign(cmpB,b||{});Object.assign(cmpA,a||{});focCur=cmpTgt;setLevel('foc');}
    else{Object.keys(FOC).forEach(k=>FOC[k].g.visible=false);foc.visible=false;}
    if(opt.onCompare)opt.onCompare(cmpOn,cmpB.open,cmpA.open,cmpTgt);
  }
  function fitA(hw,hh,asp){const vf=cam.fov*Math.PI/360,dv=hh/Math.tan(vf),hf=Math.atan(Math.tan(vf)*asp);
    return Math.max(dv,hw/Math.tan(hf))*1.06}
  function splice(v){splT=v?1:0}
  const protGeo=new T.SphereGeometry(.42,12,10),protMat=MAT(PAL.prot,{emissive:PAL.prot,emissiveIntensity:.25});

  function rate(){return clamp(st.open*.42+st.tf*.42+st.acetyl*.16-st.methyl*.62-st.damage*.3,.04,1)}

  /* ---- camera ---- */
  const camT={d:34,y:3,rx:-.12};let camD=34,camY=3,camRX=-.12;
  function fit(hw,hh){
    const vf=cam.fov*Math.PI/360,dv=hh/Math.tan(vf),hf=Math.atan(Math.tan(vf)*cam.aspect);
    return Math.max(dv,hw/Math.tan(hf))*1.06;
  }
  /* ===== Cảnh hành trình: bữa ăn → máu → tế bào → nhân (gộp các bước ngoài nhân) ===== */
  const jour=new T.Group();root.add(jour);jour.visible=false;
  const JOU={st:[],ann:[],part:[]};
  function jm(mesh,op){mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.material.transparent=true;mesh.material.opacity=(op===undefined?1:op);
    mesh.material.depthWrite=(mesh.material.opacity>=.99);
    mesh.userData.op=mesh.material.opacity;return mesh}
  function station(x,label){const g=new T.Group();g.position.x=x;jour.add(g);
    const ring=new T.Mesh(new T.RingGeometry(2.0,2.18,56),
      new T.MeshBasicMaterial({color:0x2f8fd0,transparent:true,opacity:0,side:T.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.position.y=-3.05;g.add(ring);
    const o={g,ring,ms:[],t:label};JOU.st.push(o);return o}

  /* 0 · Bữa ăn */
  {const S=station(-10.4,'Bữa ăn');
   const pl=jm(new T.Mesh(new T.CylinderGeometry(2.5,2.25,.3,56),MAT(0xf7f9fc,{roughness:.22})));
   pl.position.y=-2.6;S.g.add(pl);S.ms.push(pl);
   const rim=jm(new T.Mesh(new T.TorusGeometry(2.46,.13,14,56),MAT(0xe3e9f2,{roughness:.3})));
   rim.rotation.x=-Math.PI/2;rim.position.y=-2.5;S.g.add(rim);S.ms.push(rim);
   const rice=jm(new T.Mesh(new T.SphereGeometry(1.0,36,26),MAT(0xfbfbfd,{roughness:.5})));
   rice.scale.set(1,.62,1);rice.position.set(-.85,-2.15,.25);S.g.add(rice);S.ms.push(rice);
   const meat=jm(new T.Mesh(new T.SphereGeometry(.72,30,22),MAT(0xa9602f,{roughness:.45})));
   meat.scale.set(1.25,.72,.95);meat.position.set(.95,-2.2,-.25);S.g.add(meat);S.ms.push(meat);
   [[.75,-2.1,.75,.42,0x3f9b5c],[1.35,-2.12,.5,.33,0x59b36c],[.35,-2.1,1.0,.3,0x8cc63f]].forEach(v=>{
     const m=jm(new T.Mesh(new T.SphereGeometry(v[3],22,16),MAT(v[4],{roughness:.5})));
     m.scale.set(1,.7,1);m.position.set(v[0],v[1],v[2]);S.g.add(m);S.ms.push(m)});
   const oil=jm(new T.Mesh(new T.SphereGeometry(.34,22,16),MAT(0xf3c64a,{roughness:.2,metalness:.15})));
   oil.position.set(-1.6,-2.1,-.65);S.g.add(oil);S.ms.push(oil);}

  /* 1 · Mạch máu */
  {const S=station(-3.6,'Mạch máu');
   const tub=jm(new T.Mesh(new T.CylinderGeometry(1.35,1.35,6.6,40,1,true),
     new T.MeshStandardMaterial({color:0xe2574f,roughness:.3,transparent:true,side:T.DoubleSide})),.2);
   tub.rotation.z=Math.PI/2;S.g.add(tub);S.ms.push(tub);
   const wall=jm(new T.Mesh(new T.CylinderGeometry(1.5,1.5,6.6,40,1,true),
     new T.MeshStandardMaterial({color:0xc9423c,roughness:.5,transparent:true,side:T.BackSide})),.28);
   wall.rotation.z=Math.PI/2;S.g.add(wall);S.ms.push(wall);
   JOU.rbc=[];
   for(let i=0;i<7;i++){
     const c=jm(new T.Mesh(new T.SphereGeometry(.52,26,18),MAT(0xcf3f36,{roughness:.35})));
     c.scale.set(1,.42,1);c.rotation.x=.5;
     c.position.set(-3+i*1.0,(i%2?.42:-.38),(i%3-1)*.42);
     S.g.add(c);S.ms.push(c);JOU.rbc.push(c)}}

  /* 2 · Tế bào  +  3 · Nhân */
  {const S=station(6.2,'Tế bào');
   const mem=jm(new T.Mesh(new T.SphereGeometry(4.0,56,38),
     new T.MeshStandardMaterial({color:0x6fb0e8,roughness:.12,metalness:.04,transparent:true})),.17);
   S.g.add(mem);S.ms.push(mem);
   const rim=jm(new T.Mesh(new T.SphereGeometry(4.06,56,38),
     new T.MeshStandardMaterial({color:0x3f86c9,roughness:.4,transparent:true,side:T.BackSide})),.3);
   rim.castShadow=false;rim.receiveShadow=false;S.g.add(rim);S.ms.push(rim);
   JOU.mito=[];
   [[-2.1,1.5,.6,.5],[-1.3,-1.9,-.5,-.8],[1.9,1.9,-.6,.3]].forEach(v=>{
     const m=jm(new T.Mesh(new T.CapsuleGeometry(.36,.95,10,20),MAT(0xe8903a,{roughness:.38})));
     m.position.set(v[0],v[1],v[2]);m.rotation.z=v[3];S.g.add(m);S.ms.push(m);JOU.mito.push(m)});
   const N=station(6.9,'Nhân tế bào');
   const env=jm(new T.Mesh(new T.SphereGeometry(1.62,44,30),
     new T.MeshStandardMaterial({color:0xb9a7e4,roughness:.25,transparent:true})),.34);
   N.g.add(env);N.ms.push(env);
   const nuc=jm(new T.Mesh(new T.SphereGeometry(1.42,44,30),
     new T.MeshStandardMaterial({color:0x9b82d4,roughness:.2,metalness:.05,transparent:true})),.3);
   nuc.renderOrder=3;env.renderOrder=4;nuc.castShadow=false;
   N.g.add(nuc);N.ms.push(nuc);
   for(let i=0;i<5;i++){
     const th=new T.Mesh(new T.TorusKnotGeometry(.62,.085,64,8,2,3),MAT(0x5f4a9b,{roughness:.4}));
     th.position.set((i%2?.3:-.3),(i-2)*.1,0);th.rotation.set(i*.9,i*.6,i*.4);
     th.scale.setScalar(.9-i*.08);jm(th);th.renderOrder=1;N.g.add(th);N.ms.push(th)}
   N.g.position.x=6.9;}

  /* dòng dưỡng chất chạy xuyên suốt */
  const JPATH=new T.CatmullRomCurve3([
    new T.Vector3(-10.4,-1.5,.3),new T.Vector3(-8.2,.2,.2),new T.Vector3(-6.4,.0,0),
    new T.Vector3(-3.6,.0,0),new T.Vector3(-.6,.1,0),new T.Vector3(2.3,.3,0),
    new T.Vector3(4.6,.4,0),new T.Vector3(6.3,.2,0),new T.Vector3(6.9,0,0)]);
  const JCUT=[.30,.56,.86,1.0];
  for(let i=0;i<16;i++){
    const b=new T.Mesh(new T.SphereGeometry(.2,18,14),
      new T.MeshStandardMaterial({color:0xf0a93a,emissive:0xc2761a,emissiveIntensity:.5,roughness:.25}));
    b.userData.t=i/16;jour.add(b);JOU.part.push(b)}

  JOU.ann=[
   {t:'Đĩa ăn — nguồn nguyên liệu',c:'#c9821c',p:new T.Vector3(-10.4,-2.3,1.6),jg:0},
   {t:'Tinh bột, đạm, chất béo',c:'#a9602f',p:new T.Vector3(-9.4,-1.9,-.4),jg:0},
   {t:'Mạch máu',c:'#c9423c',p:new T.Vector3(-3.6,1.5,0),jg:1},
   {t:'Hồng cầu',c:'#cf3f36',p:new T.Vector3(-4.6,-.4,.5),jg:1},
   {t:'Dưỡng chất theo máu đi khắp cơ thể',c:'#e2574f',p:new T.Vector3(-1.4,.1,0),jg:1},
   {t:'Màng tế bào',c:'#3f86c9',p:new T.Vector3(2.3,2.0,0),jg:2},
   {t:'Bào tương',c:'#6fb0e8',p:new T.Vector3(4.2,-2.2,0),jg:2},
   {t:'Ty thể — sinh NAD⁺ và acetyl-CoA',c:'#e8903a',p:new T.Vector3(4.1,1.5,.6),jg:2},
   {t:'Nhân tế bào — chứa DNA',c:'#8e74c8',p:new T.Vector3(6.9,1.5,0),jg:3},
   {t:'Chất vào nhân, chạm tới chromatin',c:'#5f4a9b',p:new T.Vector3(6.9,-1.5,0),jg:3}];

  let jouI=0,jouMix=1;
  const JX=[-10.4,-3.6,6.2,6.9],JD=[[4.6,3.2],[4.8,2.8],[5.2,4.6],[3.6,3.1]],JY=[-1.0,.1,.1,.1];
  function jourAt(i){i=clamp(i|0,0,3);if(i!==jouI){jouI=i;jouMix=0}}
  function jourUp(dt,now){
    jouMix=Math.min(1,jouMix+dt*2.2);
    const kk=Math.min(1,dt*2.6);
    jour.position.x=lerp(jour.position.x,-JX[jouI],kk);
    camT.d=lerp(camT.d,fit(JD[jouI][0],JD[jouI][1]),kk);
    camT.y=lerp(camT.y,JY[jouI],kk);
    JOU.st.forEach((S,i)=>{
      const k=(i===jouI)?1:(i<jouI?.3:.16);
      S.ms.forEach(m=>{m.material.opacity=lerp(m.material.opacity,m.userData.op*k,Math.min(1,dt*4))});
      S.ring.material.opacity=lerp(S.ring.material.opacity,(i===jouI)?.16+.06*Math.sin(now/420):0,Math.min(1,dt*4));
      S.g.scale.setScalar(lerp(S.g.scale.x,(i===jouI)?1:.94,Math.min(1,dt*4)));});
    JOU.rbc.forEach((c,i)=>{c.position.x+=dt*1.5;if(c.position.x>3.3)c.position.x=-3.3;
      c.position.y=(i%2?.42:-.38)+.12*Math.sin(now/600+i)});
    JOU.mito.forEach((m,i)=>{m.position.y+=Math.sin(now/900+i*2)*dt*.3});
    const cut=JCUT[jouI];
    JOU.part.forEach(b=>{b.userData.t+=dt*.055;if(b.userData.t>1)b.userData.t-=1;
      const t=b.userData.t;
      if(t>cut){b.visible=false;return}
      b.visible=true;JPATH.getPoint(t,b.position);
      b.position.y+=.22*Math.sin(now/300+t*22);
      const f=Math.min(1,(cut-t)*14);b.scale.setScalar(.75+.25*f)});
  }

  function setLevel(L){
    gnd.visible=(L==='foc'||L==='jour');gnd.position.y=(L==='jour')?-3.5:-7.2;
    level=L;jour.visible=(L==='jour');chrom.visible=(L==='chrom');gene.visible=(L==='gene');tran.visible=(L==='tran');pack.visible=(L==='pack');foc.visible=(L==='foc');path.visible=(L==='path');
    if(L==='path'){root.rotation.y=0;spin=0;camT.d=fit(5.0,3.1);camT.y=0}
    if(L==='jour'){root.rotation.y=0;spin=0;camRX=.1;camT.d=fit(JD[jouI][0],JD[jouI][1]);camT.y=JY[jouI];jour.position.x=-JX[jouI]}
    if(L==='foc'){root.rotation.y=0;spin=0;camT.d=fit(12.6,7.4);camT.y=.4}
    if(L==='pack'){root.rotation.y=0;spin=0;camT.d=fit(10.4,6.4);camT.y=1.9;pkHold=0;
      if(opt.onPack)opt.onPack(pkI)}
    if(annOn)PK.forEach(G=>G.traverse(o=>{if(o.userData.lbl)o.visible=false}));
    if(L!=='gene')splT=0;
    if(L==='gene'){root.rotation.y=0;spin=0;camT.d=fit(11.6,5.0);camT.y=.1}
    else if(L==='tran'){root.rotation.y=0;spin=0;camT.d=fit(9.8,4.8);camT.y=.2;trT=0;foldT=0;holdT=0}
    else if(L==='chrom'){spin=0;camT.d=fit(13.5,4.8);camT.y=1.4}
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
    const hit=ray.intersectObjects([level==='foc'?foc:level==='chrom'?chrom:level==='tran'?tran:level==='pack'?pack:gene],true)
      .filter(h=>h.object.visible&&h.object.userData.pid)[0];
    opt.onPick(hit?hit.object.userData.pid:'');
  }

  /* ---- vòng lặp ---- */
  let lastOpen=-1;
  function frame(){
    if(dead)return;raf=requestAnimationFrame(frame);
    const now=performance.now(),dt=Math.min(.05,(now-t0)/1000);t0=now;
    for(const kk in tg)st[kk]=lerp(st[kk],tg[kk],Math.min(1,dt*3.2));
    if(!cmpOn&&Math.abs(st.open-lastOpen)>.012){layoutChrom(st.open);lastOpen=st.open;}
    // dấu trên đuôi histone
    const doTails=(arr,ac)=>arr.forEach((n,i)=>n.userData.tails.forEach((tp,j)=>{
      const on=(j+1)/4<=ac*1.05;tp.visible=on;
      if(on){tp.material=acMatOf(ac);tp.scale.setScalar(1+.12*Math.sin(now/300+i+j));}
    }));
    if(cmpOn){F1.set(cmpB.open);F2.set(cmpA.open);doTails(F1.nucs,cmpB.ac);doTails(F2.nucs,cmpA.ac);}
    else doTails(nucs,st.acetyl);
    const R=rate();
    if(level==='gene'&&st.tx>.3){
      polT+=dt*R*.26;
      if(polT>=1){polT=0;
        if(!cmpOn&&Math.random()>st.mir*.9){const p=new T.Mesh(protGeo,protMat);p.position.set(12.5,2.2,1);p.userData.pid='protein';gene.add(p);proteins.push({m:p,t:0});}}
    }
    if(level==='gene'&&!cmpOn)geneVis(st,now);
    proteins=proteins.filter(p=>{p.t+=dt;p.m.position.y+=dt*1.5;p.m.position.x+=dt*.7;
      p.m.material.opacity=1;p.m.scale.setScalar(1+p.t*.25);
      if(p.t>2.2){gene.remove(p.m);return false}return true});
    if(level==='jour')jourUp(dt,now);
    const annLv=(level==='jour')||(level==='pack')||(level==='foc'&&!cmpOn);
    if(annLv){if(level==='foc')  {fg=lerp(fg,fgT,Math.min(1,dt*1.6));focApply(focCur,fg,now)}
      if(annOn&&now-annT>150){annT=now;opt.onAnnot(annList(ren.domElement.clientWidth,ren.domElement.clientHeight))}}
    else if(annOn&&annT>-1){annT=-1;opt.onAnnot([])}
    if(annLv&&annT===-1)annT=0;
    if(level==='path'){path.position.x=lerp(path.position.x,pathXT,Math.min(1,dt*3.0));
      if(pathN[pathCur])pathN[pathCur].position.y=.16*Math.sin(now/520)}
    if(level==='pack'){
      pkMix=Math.min(1,pkMix+dt*1.9);
      PK.forEach((g,i)=>{
        if(i===pkI){g.visible=true;g.position.set(0,0,0);g.scale.setScalar(lerp(.18,1,pkMix))}
        else if(i===pkPrev&&pkMix<1){g.visible=true;g.position.set(0,0,0);g.scale.setScalar(lerp(1,.18,pkMix))}
        else g.visible=false;});
      if(pkAuto&&pkMix>=1){pkHold+=dt;if(pkHold>3.4)packStep(pkI+1)}
    }
    if(level==='tran'){
      const sp=.055+ .09*R;
      if(foldT<=0){trT=Math.min(1,trT+dt*sp);}
      ribo.position.x=TX0+trT*(TX1-TX0);
      ribo.position.y=.1*Math.sin(now/260);
      const shown=Math.floor(trT*NAA+.001);
      aas.forEach((m,i)=>{m.visible=i<shown||foldT>0&&i<NAA;
        if(!m.visible)return;
        const h=aaHome(i);
        if(foldT>0){const f=aaFold(i),k=Math.min(1,foldT);m.position.lerpVectors(h,f,k*k*(3-2*k));}
        else m.position.copy(h);});
      polyL.visible=shown>2&&foldT<=0;
      codons.forEach((c,i)=>{const done=i<shown;c.material.emissiveIntensity=i===shown?.4+.3*Math.sin(now/180):0;
        c.material.emissive.setHex(CCOL[i%4]);c.scale.setScalar(i===shown?1.25:1);
        c.material.opacity=1;c.position.y=2.6+(done?0:0);});
      const ph=(trT*NAA)%1;
      trna.visible=foldT<=0&&trT<1;trnaL.visible=trna.visible&&trT<.35;
      if(trna.visible){const u=ph<.5?ph/.5:1-(ph-.5)/.5;
        trna.position.set(ribo.position.x+1.1+(1-u)*2.4,5.4-u*1.5,(1-u)*2.2);
        taa.material.color.setHex(AACOL[Math.floor(trT*NAA)%5]);}
      if(trT>=1){foldT+=dt*.85;protL.visible=foldT>.55;
        if(foldT>=1){holdT+=dt;if(holdT>2.2){trT=0;foldT=0;holdT=0;protL.visible=false;aas.forEach(m=>m.visible=false)}}}
      else protL.visible=false;
    }
    spl=lerp(spl,splT,Math.min(1,dt*2.2));
    RG.forEach(r=>{const off=(SPL_OFF[r[0]]||0)*spl,thin=/^intron/.test(r[0]);
      regions[r[0]].position.x=r[1]+off;regLbl[r[0]].position.x=r[1]+off;
      if(thin){regions[r[0]].scale.x=Math.max(.02,1-spl);regLbl[r[0]].visible=!cmpOn&&spl<.45}
      });
    trkLine.scale.x=1-.16*spl;
    RG.forEach(r=>{const m=regions[r[0]],
      on=hiK&&(hiK===r[0]||(hiK==='exon'&&/^exon/.test(r[0]))||(hiK==='intron'&&/^intron/.test(r[0])));
      m.material.emissive.setHex(r[3]);
      m.material.emissiveIntensity=on?.3+.3*Math.sin(now/230):0;
      m.scale.set(/^intron/.test(r[0])?Math.max(.02,1-spl):1,on?1.3:1,on?1.3:1);});
    if(dmg.visible){dmg.scale.setScalar(1+.14*Math.sin(now/180));dmg.rotation.x=now/900;}
    // quay chậm khi không kéo
    if(!drag)root.rotation.y+=spin;
    camD=lerp(camD,camT.d,.08);camY=lerp(camY,camT.y,.08);
    cam.position.set(0,camY+Math.sin(camRX)*camD*.55,Math.cos(camRX)*camD);
    cam.lookAt(0,camY*.25,0);
    ren.autoClear=false;ren.setScissorTest(false);ren.clear();
    if(cmpOn&&level==='foc'){
      const w=ren.domElement.clientWidth,h=ren.domElement.clientHeight,
        topPad=56,hh=Math.max(60,Math.floor((h-topPad)/2)-1);
      const d=fitA(9.6,5.2,w/hh);
      cmpCam.aspect=w/hh;cmpCam.updateProjectionMatrix();
      [[h-topPad-hh,cmpB],[h-topPad-hh*2-4,cmpA]].forEach(v=>{
        focApply(cmpTgt,(v[1].open||0)>.5?1:0,now);
        cmpCam.position.set(0,.4,d);cmpCam.lookAt(0,-.2,0);
        ren.setViewport(0,v[0],w,hh);ren.setScissor(0,v[0],w,hh);ren.setScissorTest(true);
        ren.clear();ren.render(scene,cmpCam);});
      ren.setScissorTest(false);ren.setViewport(0,0,w,h);ren.setScissor(0,0,w,h);
      if(opt.onTick)opt.onTick(R,st);
      return;
    }
    ren.render(scene,cam);
    const insOK=level==='pack'&&pkI>0&&pkMix>=.55;
    if(insOK){
      const g=PK[pkI-1];g.visible=true;g.position.set(0,-220,0);g.scale.setScalar(1);
      g.traverse(o=>{if(o.userData.lbl){o.userData._v=o.visible;o.visible=false}});
      const w=ren.domElement.clientWidth,h=ren.domElement.clientHeight,x=w-INS-14,y=14;
      insCam.aspect=1;insCam.position.set(0,-220+1.0,PKD[pkI-1]);
      insCam.lookAt(0,-220,0);insCam.updateProjectionMatrix();
      ren.setViewport(x,y,INS,INS);ren.setScissor(x,y,INS,INS);ren.setScissorTest(true);
      ren.clear();ren.render(scene,insCam);
      ren.setScissorTest(false);ren.setViewport(0,0,w,h);ren.setScissor(0,0,w,h);
      g.traverse(o=>{if(o.userData.lbl)o.visible=o.userData._v!==false});
      g.visible=false;g.position.set(0,0,0);
      const an=PKA[pkI];
      if(an&&opt.onAnchor){PK[pkI].localToWorld(_av.copy(an));_av.project(cam);
        opt.onAnchor((_av.x*.5+.5)*w,(-_av.y*.5+.5)*h)}
    }
    if(insOK!==insWas){insWas=insOK;if(opt.onInset)opt.onInset(insOK?pkI-1:-1);if(!insOK&&opt.onAnchor)opt.onAnchor(-1,-1)}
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
    _dbg(){return {jx:jour.position.x,ji:jouI,d:camT.d,y:camT.y,st:JOU.st.map(S=>({x:S.g.position.x,s:S.g.scale.x,n:S.ms.length,o:S.ms.map(m=>+m.material.opacity.toFixed(2)).slice(0,4),v:S.ms.map(m=>m.visible).slice(0,4)}))}},packAuto(v){pkAuto=v?1:0;pkHold=0},focus,splice,compare,focSingle,focCap,focGoal(v){fgT=v?1:0},jourAt,pathLoad,pathAt,packStep,packCount:PK.length,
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
