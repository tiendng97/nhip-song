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
  const L=LBC[key],s=(size||.72)*.072;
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


  /* ---- mức 0: cuộn gói DNA → nhiễm sắc thể ---- */
  const pack=new T.Group();pack.visible=false;root.add(pack);
  const PK=[];
  function pkAdd(g){g.visible=false;pack.add(g);PK.push(g);return g}
  // 1. DNA xoắn kép
  {const g=new T.Group();
   g.add(dnaStraight(15,1.7,4,.28,MAT(PAL.bb),MAT(PAL.bb2),MAT(PAL.rung)));
   const l=labelSprite('Cặp base A–T, G–C',PAL.rung,.58);l.position.set(-2.0,-3.4,0);g.add(l);
   pkAdd(g);}
  // 2. Nucleosome
  {const g=new T.Group();const n=nucleosome();n.scale.setScalar(2.2);g.add(n);
   [-1,1].forEach(d=>{const t=dnaStraight(5,.42,1.4,.16,MAT(PAL.bb2),MAT(PAL.bb2),MAT(PAL.rung));
     t.position.set(d*5.4,d*.5,0);g.add(t)});
   const a=labelSprite('Lõi 8 histone',PAL.his,.58);a.position.set(-.2,3.5,0);g.add(a);
   const b=labelSprite('DNA quấn 1,7 vòng',PAL.bb,.58);b.position.set(-1.8,-3.6,0);g.add(b);
   pkAdd(g);}
  // 3. Sợi chromatin 30 nm
  {const g=new T.Group(),N3=18,ps=[];
   for(let i=0;i<N3;i++){const t=i/(N3-1),a=t*3*Math.PI*2,x=-6.2+t*12.4,
     y=2.5*Math.cos(a),z=2.5*Math.sin(a);
     const n=nucleosome();n.scale.setScalar(.62);n.position.set(x,y,z);
     n.rotation.set(a,i*.8,.3*Math.sin(i));g.add(n);ps.push(new T.Vector3(x,y,z));}
   const tb=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ps),160,.16,6,false),MAT(PAL.bb2));
   g.add(tb);
   const l=labelSprite('Chuỗi nucleosome cuộn thành sợi',PAL.his,.58);l.position.set(-2.2,-4.2,0);g.add(l);
   pkAdd(g);}
  // 4. Vòng gập quanh khung protein
  {const g=new T.Group(),K=8;
   const ax=new T.Mesh(new T.CylinderGeometry(.3,.3,13,10),MAT(0x7d8a99));
   ax.rotation.z=Math.PI/2;g.add(ax);
   const lg=new T.TorusGeometry(2.5,.3,8,38);
   for(let k=0;k<K;k++){const a=k*1.17,x0=-5.8+k*(11.6/(K-1));
     const w=new T.Group();w.rotation.x=a;
     const m=new T.Mesh(lg,MAT(PAL.his));m.position.set(x0,2.5,0);m.userData.pid='loop';w.add(m);
     g.add(w);}
   const l=labelSprite('Khung protein giữ các vòng',0x7d8a99,.58);l.position.set(-2.4,-5.8,0);g.add(l);
   pkAdd(g);}
  // 5. Nhiễm sắc thể co xoắn
  {const g=new T.Group(),cm=MAT(0x6f86c9);
   [-1,1].forEach(sx=>{
     [[1,3.6],[-1,5.0]].forEach(d=>{
       const arm=new T.Mesh(new T.CapsuleGeometry(.85,d[1],6,14),cm);
       const h=d[0]*(d[1]/2+.9);
       arm.position.set(sx*(1.0+Math.abs(h)*.26),h,0);arm.rotation.z=-sx*d[0]*.26;
       arm.userData.pid='nst';g.add(arm);});
     const nk=new T.Mesh(new T.SphereGeometry(.7,14,12),MAT(0x9fb0dd));
     nk.position.set(sx*.95,0,0);g.add(nk);});
   const l=labelSprite('Tâm động (centromere)',0x9fb0dd,.56);l.position.set(5.4,.2,0);g.add(l);
   const l2=labelSprite('2 nhiễm sắc tử chị em',0x6f86c9,.56);l2.position.set(-4.6,3.6,0);g.add(l2);
   pkAdd(g);}
  let pkI=0,pkPrev=-1,pkMix=1,pkAuto=1,pkHold=0;
  const PKD=[17,15.5,18,17.5,21],INS=126;
  const insCam=new T.PerspectiveCamera(42,1,.1,400);
  function packStep(i,man){pkPrev=pkI;pkI=(i+PK.length)%PK.length;pkMix=0;pkHold=0;insWas=false;if(opt.onInset)opt.onInset(-1);
    if(man)pkAuto=0;if(opt.onPack)opt.onPack(pkI)}

  /* ---- trạng thái ---- */
  const st={open:1,methyl:0,acetyl:1,tf:1,damage:0,tx:1,mir:0},tg=Object.assign({},st);
  let level='chrom',spin=.0022,t0=performance.now(),raf=0,dead=false;
  let polT=0,proteins=[],hiK='',spl=0,splT=0,insWas=false;
  function focus(k){hiK=k||''}
  function splice(v){splT=v?1:0}
  const protGeo=new T.SphereGeometry(.42,12,10),protMat=MAT(PAL.prot,{emissive:PAL.prot,emissiveIntensity:.25});

  function rate(){return clamp(st.open*.42+st.tf*.42+st.acetyl*.16-st.methyl*.62-st.damage*.3,.04,1)}

  /* ---- camera ---- */
  const camT={d:34,y:3,rx:-.12};let camD=34,camY=3,camRX=-.12;
  function fit(hw,hh){
    const vf=cam.fov*Math.PI/360,dv=hh/Math.tan(vf),hf=Math.atan(Math.tan(vf)*cam.aspect);
    return Math.max(dv,hw/Math.tan(hf))*1.06;
  }
  function setLevel(L){
    level=L;chrom.visible=(L==='chrom');gene.visible=(L==='gene');tran.visible=(L==='tran');pack.visible=(L==='pack');
    if(L==='pack'){root.rotation.y=0;spin=.0016;camT.d=fit(10.4,6.4);camT.y=1.9;pkAuto=1;pkHold=0;
      if(opt.onPack)opt.onPack(pkI)}
    if(L!=='gene')splT=0;
    if(L==='pack'){}else
    if(L==='gene'){root.rotation.y=0;spin=0;camT.d=fit(11.6,5.0);camT.y=.1}
    else if(L==='tran'){root.rotation.y=0;spin=0;camT.d=fit(9.8,4.8);camT.y=.2;trT=0;foldT=0;holdT=0}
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
    const hit=ray.intersectObjects([level==='chrom'?chrom:level==='tran'?tran:level==='pack'?pack:gene],true)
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
    const mOn=level==='gene'&&st.mir>.12&&st.tx>.3;
    mirs.forEach((m,i)=>{const on=mOn&&(i+1)/mirs.length<=st.mir*1.05+.2;m.visible=on;
      if(on){const t=((now/2600)+i*.25)%1,x=-4.6+t*17*Math.min(1,polT+.2);
        m.position.set(x,1.6+Math.sin(t*9)*.55+.45,.9+Math.sin(t*6)*.5+.35);}});
    mirL.visible=mOn&&st.mir>.25;
    spl=lerp(spl,splT,Math.min(1,dt*2.2));
    RG.forEach(r=>{const off=(SPL_OFF[r[0]]||0)*spl,thin=/^intron/.test(r[0]);
      regions[r[0]].position.x=r[1]+off;regLbl[r[0]].position.x=r[1]+off;
      if(thin){regions[r[0]].scale.x=Math.max(.02,1-spl);regLbl[r[0]].visible=spl<.45}
      });
    trkLine.scale.x=1-.16*spl;
    RG.forEach(r=>{const m=regions[r[0]],
      on=hiK&&(hiK===r[0]||(hiK==='exon'&&/^exon/.test(r[0]))||(hiK==='intron'&&/^intron/.test(r[0])));
      m.material.emissive.setHex(r[3]);
      m.material.emissiveIntensity=on?.3+.3*Math.sin(now/230):0;
      m.scale.set(/^intron/.test(r[0])?Math.max(.02,1-spl):1,on?1.3:1,on?1.3:1);});
    dmg.visible=st.damage>.12;
    if(dmg.visible){dmg.scale.setScalar(1+.14*Math.sin(now/180));dmg.rotation.x=now/900;}
    // quay chậm khi không kéo
    if(!drag)root.rotation.y+=spin;
    camD=lerp(camD,camT.d,.08);camY=lerp(camY,camT.y,.08);
    cam.position.set(0,camY+Math.sin(camRX)*camD*.55,Math.cos(camRX)*camD);
    cam.lookAt(0,camY*.25,0);
    ren.autoClear=false;ren.setScissorTest(false);ren.clear();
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
    }
    if(insOK!==insWas){insWas=insOK;if(opt.onInset)opt.onInset(insOK?pkI-1:-1)}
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
    focus,splice,packStep,packCount:PK.length,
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
