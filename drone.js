// ZX-01 • island scout. Model space is Y up, nose along −Z.
// All rigid parts are welded into material batches in the craft's coordinate system.
export function makeDrone(T) {
  const group = new T.Group();
  group.name = 'ZENIX / ZX-01';
  const pi = Math.PI, tau = pi*2, {sin,cos} = Math;
  const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const q = (x=0,y=0,z=0) => new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
  const white=0xf5f8ff, pearl=0xcad8ec, red=0x008b98, darkred=0x03475e, graphite=0x182032, rubber=0x080e1b, metal=0x586c85, silver=0x90a8c2;
  const skin=0, glass=1, light=2, left=3, right=4, sticker=5, prop=6, tandem=7, single=8;
  const batches=Array.from({length:9},()=>({p:[],n:[],c:[],u:[],i:[]}));
  const palette = new Map();
  function vertex(b,pt,normal,col,u=0,w=0) {
    if (!palette.has(col)) palette.set(col,new T.Color(col));
    const c=palette.get(col);
    b.p.push(pt.x,pt.y,pt.z); b.n.push(normal.x,normal.y,normal.z);
    b.c.push(c.r,c.g,c.b); b.u.push(u,w);
  }
  function add(g,position,rotation,col,batch=skin) {
    const {position:p,normal:n,uv}=g.attributes,b=batches[batch],off=b.p.length/3;
    const pt=v(),normal=v();
    for(let j=0;j<p.count;j++){
      pt.fromBufferAttribute(p,j).applyQuaternion(rotation).add(position);
      normal.fromBufferAttribute(n,j).applyQuaternion(rotation);
      vertex(b,pt,normal,col,uv.getX(j),uv.getY(j));
    }
    if(g.index) for(const j of g.index.array)b.i.push(j+off);
    else for(let j=0;j<p.count;j++)b.i.push(j+off);
    g.dispose();
  }
  function box(x,y,z,w,h,d,col,r=0,batch=skin,rot=q()){
    const count=r?3:1;
    const g=new T.BoxGeometry(w,h,d,count,count,count);
    if(r){
      r=Math.min(r,w*.49,h*.49,d*.49);
      const {position:p,normal:n}=g.attributes,pt=v(),dir=v();
      for(let j=0;j<p.count;j++){
        pt.fromBufferAttribute(p,j); dir.set(0,0,0);
        for(const [a,side] of [['x',w],['y',h],['z',d]]){
          if(Math.abs(pt[a])>side*.4) dir[a]=Math.sign(pt[a]);
          pt[a]=Math.sign(pt[a])*(side*.5-r);
        }
        dir.normalize();
        pt.addScaledVector(dir,r);
        p.setXYZ(j,pt.x,pt.y,pt.z);n.setXYZ(j,dir.x,dir.y,dir.z);
      }
    }
    add(g,v(x,y,z),rot,col,batch);
  }
  function strut(a,b,r,col,ends=r,batch=skin,n=10) {
    const dir=b.clone().sub(a);
    add(new T.CylinderGeometry(ends,r,dir.length(),n),a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(v(0,1,0),dir.normalize()),col,batch);
  }
  // Sweep a section around the motor. Section runs clockwise from the inner lip.
  function arc(x,y,z,r0,h0,r1,h1,col,batch=skin,start=0,length=tau) {
    const b=batches[batch],off=b.p.length/3,steps=Math.max(2,Math.ceil(48*length/tau));
    for(let j=0;j<=steps;j++){
      const a=start+length*j/steps,sa=sin(a),ca=cos(a),normal=v((h0-h1)*sa,r1-r0,(h0-h1)*ca).normalize();
      vertex(b,v(x+r0*sa,y+h0,z+r0*ca),normal,col);
      vertex(b,v(x+r1*sa,y+h1,z+r1*ca),normal,col);
      if(j){
        const k=off+2*j;
        b.i.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
  }
  // Longitudinal stations define the taper of the fuselage and wraparound glass.
  function hull(stations,col,batch=skin) {
    const b=batches[batch],off=b.p.length/3;
    const rings=stations.map(([z,hw,lo,hi,r])=>{
      const out=[];
      for(let k=0;k<4;k++){
        const x=k===0||k===3?hw-r:-hw+r, y=k<2?hi-r:lo+r;
        for(let j=0;j<=4;j++){
          const angle=(k+j/4)*pi*.5;
          out.push(v(x+cos(angle)*r,y+sin(angle)*r,z));
        }
      }
      return out;
    });
    const N=rings[0].length;
    rings.forEach((ring,i)=>{
      for(let j=0;j<N;j++){
        const p=ring[j],tangent=ring[(j+1)%N].clone().sub(ring[(j+N-1)%N]);
        const along=rings[Math.min(rings.length-1,i+1)][j].clone().sub(rings[Math.max(0,i-1)][j]);
        vertex(b,p,tangent.cross(along).normalize(),col);
        if(i){
          const k=off+i*N+j,l=off+i*N+(j+1)%N;
          b.i.push(k-N,l-N,k,k,l-N,l);
        }
      }
    });
    for(let j=1;j<N-1;j++){
      const k=off+(rings.length-1)*N;
      b.i.push(off,off+j+1,off+j,k,k+j,k+j+1);
    }
  }
  // Tiny paint markings share one atlas. All primary markings are physical geometry.
  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=512;
  const ctx=atlas.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';
  ['ZENIX','01','EXPLORER','AERO 01'].forEach((word,i)=>{
    ctx.save();ctx.translate(512,64+i*128);ctx.transform(1,-0,-.17,1,0,0);
    ctx.font='900 122px Arial, sans-serif';ctx.scale(940/ctx.measureText(word).width,1);
    ctx.fillText(word,0,6);ctx.restore();
  });
  function label(index,x,y,z,w,h,col,rot=q()){
    const g=new T.PlaneGeometry(w,h),a=g.attributes.uv;
    for(let j=0;j<a.count;j++) a.setY(j,(3-index+a.getY(j))*.25);
    add(g,v(x,y,z),rot,col,sticker);
  }
  const shine=[];
  function flare(x,y,z,w,h,color,mode=0,opacity=1) {shine.push([x,y,z,w,h,color,mode,opacity]);}
  const flat=q(-pi/2);
  hull([[-2.17,.34,-.18,-.047,.057],[-2.125,.433,-.263,.023,.104],[-1.65,.726,-.465,.232,.18],[-1.22,.825,-.536,.275,.235],[-.855,.852,-.57,.47,.225],[-.56,.86,-.57,.62,.21],[-.31,.84,-.57,.645,.2],[1.49,.765,-.50,.645,.18],[1.72,.702,-.437,.58,.16],[1.765,.625,-.385,.52,.13]],white);
  hull([[-2.141,.403,-.249,-.157,.042],[-1.9,.552,-.375,-.167,.092],[-1.52,.758,-.535,-.28,.115],[-.77,.8,-.65,-.32,.15],[1.36,.744,-.614,-.288,.14],[1.74,.595,-.46,-.26,.09]],graphite);
  hull([[-1.695,.486,.191,.223,.015],[-1.607,.698,.102,.331,.109],[-1.184,.815,.139,.533,.154],[-.74,.811,.212,.664,.18],[-.546,.737,.32,.667,.121],[-.475,.627,.514,.66,.07]],0x132640,glass);
  // Forward hatch
  box(0,.132,-1.89,.404,.015,.133,red,0,skin,q(-.414));

  box(0,-.119,-2.166,.58,.105,.054,rubber,.022);
  for(let i=-2;i<=2;i++)box(.1*i,-.12,-2.194,.022,.063,.014,metal);
  box(0,.635,-.48,1.236,.066,.067,graphite,.025);
  box(0,.629,-.395,1.1,.045,.049,red);
  box(0,.652,.32,.8,.02,.84,graphite,.01);
  for(let j=-2;j<=2;j++)box(0,.675,.32+.135*j,.59,.02,.052,red,.007);
  label(0,0,.659,1.006,.865,.194,graphite,flat);
  box(0,.01,1.788,1.205,1.019,.155,graphite,.077);
  box(0,.088,1.86,1.125,.859,.134,white,.066);
  strut(v(0,.088,1.926),v(0,.088,1.98),.417,graphite,.384,skin,40);
  strut(v(0,.088,1.985),v(0,.088,2.025),.332,red,.318,skin,40);
  strut(v(0,.088,2.025),v(0,.088,2.086),.26,0x102538,.228,glass,40);
  strut(v(0,.088,2.086),v(0,.088,2.092),.16,0x16cddd,.142,light,40);
  strut(v(-.042,.13,2.10),v(-.042,.13,2.112),.052,white,.052,light,20);
  label(0,0,-.408,1.876,.77,.14,white);
  box(0,-.523,1.626,1.27,.115,.316,rubber,.052);
  for(let i=-3;i<=3;i++)box(i*.149,-.537,1.704,.055,.133,.246,metal);
  box(0,.676,1.34,1.265,.091,.297,graphite,.044);
  box(0,.747,1.34,1.20,.089,.236,rubber,.043);
  box(0,.792,1.34,.356,.045,.23,metal,.022);
  box(0,.647,1.499,1.08,.007,.014,metal);
  // Vibration-isolated belly pod and stabilized optical gimbal.
  box(0,-.633,.161,.859,.32,1.861,rubber,.14);
  box(0,-.764,.161,.692,.105,1.65,pearl,.044);
  add(new T.SphereGeometry(.243,16,10),v(0,-.483,-1.426),q(),graphite);
  strut(v(0,-.485,-1.593),v(0,-.536,-1.686),.151,metal,.118);
  strut(v(0,-.536,-1.686),v(0,-.54,-1.707),.1,0x123552,.091,glass);
  strut(v(0,-.537,-1.708),v(0,-.54,-1.712),.041,0x4adfff,.041,light);

  // Glass observation bubble and a tandem-control console on the upper deck.
  // The shallow armchair leaves the view through the rear screen open.
  hull([[-1.25,.27,.19,.38,.08],[-.86,.65,.42,.78,.12],[-.1,.72,.54,.84,.1],[.68,.63,.57,.81,.08],[1,.33,.61,.74,.06]],graphite);
  box(.26,.836,.13,.60,.15,.67,0xb86930,.07,tandem);
  box(-.26,.836,-.11,.49,.15,.54,0xb86930,.07,tandem);
  box(-.26,1.004,.101,.45,.31,.095,0x483932,.042,tandem,q(.12));
  box(.26,1.032,.395,.56,.43,.14,0x5a3527,.065,tandem,q(.15));
  box(.26,1.05,.424,.45,.26,.1,graphite,.047,tandem,q(.15));
  box(0,.836,-.06,.64,.15,.66,0xb86930,.07,single);
  box(0,1.032,.21,.58,.43,.14,0x5a3527,.065,single,q(.15));
  box(0,1.05,.239,.46,.26,.1,graphite,.047,single,q(.15));
  hull([[-1.08,.24,.4,.88,.04],[-.81,.59,.56,1.02,.08],[-.66,.55,.55,.95,.055],[-.62,.5,.56,.81,.06]],graphite);
  for(const s of [-1,1]){
    strut(v(.31*s,.77,-.51),v(.29*s,1.028,-.34),.031,metal,.026)
    strut(v(.29*s,1.014,-.349),v(.29*s,1.163,-.35),.045,rubber)
    box(.32*s,1.0,-.76,.27,.029,.133,0x43cbd2,.013,light,q(.32))
    for(let j=0;j<4;j++)box((.197+.068*j)*s,1.011,-.758,.029,.025,.092,j===2?0xffc465:0x195059,0,skin,q(.32))
  }
  const dome=new T.SphereGeometry(1,52,26,0,tau,0,pi*.52);
  dome.scale(.819,1.774,1.37);dome.translate(0,.722,-.194)
  const film=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`varying vec3 ray,nn;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);ray=-p.xyz;nn=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec3 ray,nn;
   void main(){
    vec3 n=normalize(nn),v=normalize(ray),r=reflect(-v,n);
    float edge=pow(1.-max(0.,dot(n,v)),2.8);
    float h=smoothstep(.24,.29,r.y)*(1.-smoothstep(.32,.68,r.y));
    float line=smoothstep(.972,.999,dot(r,normalize(vec3(.88,.42,.12))));
    gl_FragColor=vec4(vec3(.12,.43,.49)+vec3(.46,.48,.53)*h+line, .036+.50*edge+.062*h+.19*line);
   }`
  });
  const bubble=new T.Mesh(dome,film);bubble.renderOrder=2;group.add(bubble);
  for(const side of [-1,1]){
    let p,r;
    for(let i=0;i<=22;i++){
      const a=pi*i/22;
      const b=v(side*.819*sin(a),.715,-.194-1.37*cos(a));
      const d=v(side*.719*cos((a-pi/2)*.73),.73+1.68*sin(a)*.508,-.194-1.06*cos(a));
      if(i){
       strut(p,b,.048,white,.048,skin,8);
       strut(b.clone().add(v(0,.038,0)),p.clone().add(v(0,.038,0)),.021,red,.021,skin,7);
       strut(r,d,.033,graphite,.033,skin,8);
      }
      p=b;r=d;
    }
  }

  const rotors=[];
  for(const s of [-1,1]){
    const side=s<0?left:right, led=s<0?0x39fff0:0x15cfff,mode=s<0?1:2;
    // Rear lift motors and boost apertures integrated into the shoulders.
    const px=.864*s;
    box(px,-.02,.76,.657,.908,1.923,graphite,.186);
    box(px,.071,.819,.672,.934,1.911,white,.156);
    box(px,.15,1.03,.689,.806,1.291,red,.157);
    box(px,.06,1.63,.626,.79,.40,darkred,.127);
    box(px,.049,1.718,.577,.674,.296,metal,.084);
    box(px,.049,1.824,.532,.60,.131,rubber,.061);
    for(let j=-1;j<=1;j++){
      box(px,.048+j*.152,1.894,.406,.11,.014,0x165584);
      box(px,.047+j*.152,1.902,.352,.04,.012,0x58ecff,0,light);
      box(px,.015+j*.152,1.909,.431,.031,.046,graphite,0,skin,q(-.24));
    }
    flare(px,.069,1.948,.665,.652,0x28ccff,3,.38);
    box(px,-.358,1.82,.401,.067,.069,led,.024,side);
    box(s*.608,.646,.511,.078,.009,1.907,red);
    box(s*.526,.646,.516,.018,.01,1.91,red);
    box(px,.552,.967,.212,.035,.676,graphite,.015);
    for(let k=0;k<5;k++)box(px,.582,.747+k*.106,.229,.038,.031,metal,0,skin,q(-.45));
    box(s*.941,.289,-.398,.373,.442,1.354,white,.105);
    box(s*.942,.298,-.830,.385,.463,.513,red,.104);
    label(1,s*.936,.517,-.31,.265,.238,graphite,flat);
    label(2,s*1.211,.213,.968,.87,.168,white,q(0,s*pi/2));
    label(0,s*1.14,.296,-.314,.476,.14,graphite,q(0,s*pi/2));
    box(s*.635,-.064,-1.712,.426,.127,.128,darkred,.041,skin,q(0,-s*.559));
    box(s*.642,-.061,-1.736,.357,.063,.114,0xaffff5,.026,side,q(0,-s*.559));
    flare(s*.669,-.064,-1.79,.99,.544,led,mode,.81);
    box(s*1.192,-.205,.289,.064,.274,.487,rubber,.03);
    for(let i=0;i<4;i++)box(s*1.224,-.21,.138+i*.095,.018,.202,.027,metal,0,skin,q(-.32));
    // Hatch fasteners, split lines, and twin telemetry whips.
    for(const j of [-1,1]){
      strut(v(s*.465,.088+j*.341,1.928),v(s*.465,.088+j*.341,1.939),.021,metal,.017,skin,8);
      strut(v(s*.451,.645,.39+j*.54),v(s*.451,.652,.39+j*.54),.019,metal,.016,skin,8);
    }
    box(s*.496,.647,.412,.009,.005,1.57,metal);
    box(s*.5,.675,1.52,.127,.063,.142,graphite,.027);
    strut(v(s*.5,.692,1.52),v(s*.55,.993,1.592),.025,graphite,.011);
    strut(v(s*.55,.993,1.592),v(s*.552,1.019,1.597),.012,led,.012,side,8);
    // Twin landing runners.
    for(const k of [-1,1]){
      const pt=v(s*.891,-.754,k*.94);
      strut(v(s*.593,-.32,k*.691),pt,.085,metal,.044);
      strut(v(s*.816,-.646,k*.888),pt,.068,graphite);
      strut(pt,v(s*.891,-.822,k*.935),.074,rubber);
    }
    strut(v(s*.891,-.827,-1.12),v(s*.891,-.827,1.281),.063,graphite);
    strut(v(s*.891,-.827,-1.12),v(s*.891,-.696,-1.36),.063,graphite,.04);
    strut(v(s*.891,-.827,1.266),v(s*.891,-.827,1.31),.049,0x1affd9,.049,light);
    // Emergency bar.
    box(s*.38,.757,1.34,.438,.137,.242,led,.047,side);
    box(s*.38,.763,1.463,.368,.055,.022,white,0,side);
    flare(s*.395,.799,1.493,1.744,1.20,led,mode,.96);
    flare(s*.395,.789,1.493,2.42,.121,led,mode,.87);
    for(const end of [-1,1]){
      const x=s*(end<0?1.96:2.006),z=end*1.081,y=end<0?.132:.014;
      rotors.push({x,y:y+.039,z,sign:s*end});
      // Carbon-constrained pylon and a white upper fairing.
      box(s*1.07,y-.114,z,.46,.238,.53,graphite,.072,skin,q(0,-end*s*.16));
      box(s*1.055,y+.054,z,.414,.241,.441,metal,.067,skin,q(0,-end*s*.16));
      box(s*1.027,y+.163,z,.294,.071,.302,graphite,.034);
      box(s*1.068,y+.206,z,.129,.018,.213,red,0,light);
      const rim=(...a)=>arc(x,y,z,...a);
      rim(.642,-.175,.642,.119,graphite);
      rim(.642,.119,.678,.161,metal);
      rim(.678,.161,.718,.178,0x57efff,light);
      rim(.718,.178,.734,.182,0x183754);
      rim(.734,.182,.838,.171,white);
      rim(.838,.171,.89,.112,pearl);
      rim(.89,.112,.89,-.031,white);
      rim(.89,-.031,.861,-.089,rubber);
      rim(.861,-.089,.817,-.168,graphite);
      rim(.817,-.168,.705,-.213,metal);
      rim(.705,-.213,.642,-.175,rubber);
      rim(.64,-.014,.64,.027,0x1cdfff,light);
      rim(.871,-.063,.866,-.086,0x7cddff,light);
      for(let k=0;k<3;k++) {
        const a=k*tau/3-.374;
        for(const [start,len] of [[a,.636],[a+.687,.073]]){
          rim(.734,.185,.84,.174,red,skin,start,len);
          rim(.84,.174,.893,.113,red,skin,start,len);
          rim(.893,.113,.893,-.029,red,skin,start,len);
        }
      }
      // Three lower spokes, hub and rotor cap.
      for(let j=0;j<3;j++){
        const a=tau*j/3+s*pi*.5;
        box(x+.376*sin(a),y-.121,z+.376*cos(a),.093,.056,.582,graphite,0,skin,q(0,a));
      }
      strut(v(x,y-.255,z),v(x,y+.103,z),.122,graphite,.155,skin,20);
      strut(v(x,y+.103,z),v(x,y+.151,z),.158,silver,.126,skin,20);
      strut(v(x,y+.151,z),v(x,y+.159,z),.101,rubber,.101,skin,20);
      strut(v(x,y+.159,z),v(x,y+.168,z),.053,0xadfcff,.053,light,16);
      rim(.897,.10,.897,-.022,rubber,skin,-.322,.644);
      rim(.899,.072,.899,.008,led,side,-.267,.534);
      rim(.902,.055,.902,.03,white,side,-.225,.45);
      flare(x,y+.084,z+.90,1.405,.889,led,mode,.89);
      flare(x,y+.065,z+.90,2.12,.098,led,mode,.91);
      flare(x,y+.154,z,1.59,.955,0x13d3ff,0,.21);
    }
  }
  // Rotor assemblies use one draw each for the blades and the swept disc.
  for(let i=0;i<4;i++){
    const a=i*tau/4;
    box(.364*sin(a),0,.364*cos(a),.121,.024,.473,0x3e526b,0,prop,q(0,a+.12,.055));
    box(.586*sin(a),0,.586*cos(a),.126,.026,.041,0xe4f8ff,0,prop,q(0,a+.12,.055));
  }
  function mesh(g,m,order=0,count=0){
    const o=count?new T.InstancedMesh(g,m,count):new T.Mesh(g,m);
    o.renderOrder=order;group.add(o);return o;
  }
  function geometry(id){
    const {p,n,c,i,u}=batches[id],g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
    g.setIndex(i);
    return g;
  }
  // Thin, cool grazing reflections keep the white lacquer legible at night.
  function paint(isGlass) {
    const m=new T.MeshPhongMaterial({vertexColors:true,shininess:isGlass?65:26,specular:isGlass?0xd7f8ff:0x546384});
    m.customProgramCacheKey=()=>isGlass?'zx-glass':'zx-lacquer';
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye = normalize(vViewPosition);
        vec3 R = reflect(-eye,normal);
        float edge = pow(clamp(1.0-dot(eye,normal),0.,1.),2.5);
        vec3 neon = mix(vec3(1.,.03,.10),vec3(.02,.48,1.),smoothstep(-.7,.6,R.x));
        outgoingLight += diffuseColor.rgb * .28;
        outgoingLight += edge * (neon * .24 + vec3(.095,.12,.18));
        outgoingLight += vec3(.52,.74,1.) * (smoothstep(.34,.54,R.y) - smoothstep(.59,.8,R.y)) * ${isGlass?'.46':'.066'};
        ${isGlass?'outgoingLight += .36*neon*smoothstep(.2,.97,abs(R.x));':''}
        #include <opaque_fragment>
      `);
    };
    return m;
  }
  const lacquer=paint(false);
  mesh(geometry(skin),lacquer);
  const doubleSeat=mesh(geometry(tandem),lacquer),singleSeat=mesh(geometry(single),lacquer);
  singleSeat.visible=false;
  mesh(geometry(glass),paint(true));
  function ledMaterial(id) {
    return mesh(geometry(id),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})).material;
  }
  ledMaterial(light);
  const port=ledMaterial(left),starboard=ledMaterial(right);
  const texture=new T.CanvasTexture(atlas);texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  mesh(geometry(sticker),new T.MeshBasicMaterial({map:texture,vertexColors:true,transparent:true,depthWrite:false,toneMapped:false}),1);
  const blades=mesh(geometry(prop),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.39,depthWrite:false}),2,4);
  const disc=document.createElement('canvas');disc.width=disc.height=256;
  const c=disc.getContext('2d');
  c.translate(128,128);
  for(let j=0;j<126;j++){
    c.beginPath();c.arc(0,0,j,0,tau);
    c.strokeStyle=j>=116?'rgba(132,235,255,.32)':j%15===0?'rgba(117,218,255,.35)':'rgba(22,59,89,.61)';
    c.lineWidth=1.5;c.stroke();
  }
  for(let i=0;i<4;i++){
    for(let j=0;j<28;j++){
      const angle=i*pi*.5+j*.048;
      c.beginPath();c.moveTo(0,0);c.arc(0,0,124,angle,angle+.048);c.closePath();
      c.fillStyle='rgba(130,191,230,'+(.32-j*.011)+')';c.fill();
    }
  }
  const blur=mesh(new T.PlaneGeometry(1.27,1.27).rotateX(-pi/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(disc),side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}),2,4);
  // Lens halation is batched and depth-tested against the body and the level.
  const flareGeo=new T.BufferGeometry(),positions=[],colors=[],params=[],modes=[],indices=[];
  for(const [x,y,z,w,h,color,mode,power] of shine){
    const off=positions.length/3;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      positions.push(x,y,z);
      colors.push((color>>16)/255,(color>>8&255)/255,(color&255)/255);
      params.push(a,b,w,h);modes.push(mode,power);
    }
    indices.push(off,off+1,off+2,off,off+2,off+3);
  }
  const levels={value:new T.Vector4(1,1,1,0)};
  for(const [k,data,n] of [['position',positions,3],['rgb',colors,3],['params',params,4],['mode',modes,2]])flareGeo.setAttribute(k,new T.Float32BufferAttribute(data,n));
  flareGeo.setIndex(indices);
  const glow={transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false};
  mesh(flareGeo,new T.ShaderMaterial({...glow,uniforms:{levels},
    vertexShader:`
      attribute vec4 params;
      attribute vec3 rgb;
      attribute vec2 mode;
      uniform vec4 levels;
      varying vec2 puv;
      varying vec3 tint;
      void main(){
        puv=params.xy;
        float strength=mode.x<.5?1.:(mode.x<1.5?levels.x:(mode.x<2.5?levels.y:levels.z));
        tint=rgb*mode.y*strength;
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xy+=puv*params.zw*.5*length(modelViewMatrix[0].xyz);
        p.z+=.025;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 puv;
      varying vec3 tint;
      void main(){
        float r=length(puv);
        float a=pow(max(0.,1.-r),2.7);
        gl_FragColor=vec4(tint*(a*1.8+.7*exp(-r*r*120.)),1.);
      }`
  }),4);
  const jets=new T.CylinderGeometry(.20,.03,1,14,1,true).rotateX(-pi/2).translate(0,0,.5);
  const exhaust=mesh(jets,new T.ShaderMaterial({...glow,uniforms:{levels},side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform vec4 levels;
      varying float axial;
      void main(){
        vec3 p=position;
        axial=p.z;
        p.z*=1.96*levels.w;
        p.y-=.23*axial;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform vec4 levels;
      varying float axial;
      void main(){
        gl_FragColor=vec4(mix(vec3(.35,1.,1.),vec3(.02,.19,1.),axial),levels.w*pow(1.-axial,1.48)*.67);
      }`
  }),3,2);
  const M=new T.Matrix4();
  for(let i=0;i<2;i++)exhaust.setMatrixAt(i,M.makeTranslation(i?.864:-.864,.048,1.914));
  const pulse=p=>.31+.69*(Math.exp(-p*p*200)+Math.exp(-Math.pow(p-.185,2)*320));
  let spin=0,thrust=0;
  function update(t,dt,boost,speed,solo=false){
    doubleSeat.visible=!solo;singleSeat.visible=solo;
    const a=.55+.13*sin(t*2),b=a;
    port.color.setScalar(.17+.85*a);
    starboard.color.setScalar(.17+.85*b);
    thrust+=((boost?1:0)-thrust)*(1-Math.exp(-dt*12));
    levels.value.set(a,b,.55+speed*.61+thrust*1.04,thrust*(.96+.04*sin(t*47)));
    exhaust.visible=thrust>.02;
    spin=(spin+dt*(39+speed*21+thrust*12))%tau;
    for(let i=0;i<4;i++){
      const {x,y,z,sign}=rotors[i];
      M.makeRotationY(spin*sign+i*.52).setPosition(x,y,z);
      blades.setMatrixAt(i,M);
      blur.setMatrixAt(i,M);
    }
    blades.instanceMatrix.needsUpdate=blur.instanceMatrix.needsUpdate=true;
  }
  update(0,0,false,0);
  return {group,update};
}
