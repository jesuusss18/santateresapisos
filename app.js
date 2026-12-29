// Visor interactivo de Pisos Santa Teresa.
// Aviso de arranque: permanece activo aunque falle la carga del CDN.
window.setTimeout(()=>{if(!window.__viewerReady){document.getElementById('loadText').textContent='No se ha podido iniciar el visor. Comprueba WebGL y la conexión al CDN, y recarga.';}},18000);

// Carga de Three.js y sus módulos vía CDN (mapa de importación en index.html).
const [THREE, {GLTFLoader}, {RoomEnvironment}, {RoundedBoxGeometry}, {Reflector}, {RectAreaLightUniformsLib}] = await Promise.all([
  import('three'),
  import('three/addons/loaders/GLTFLoader.js'),
  import('three/addons/environments/RoomEnvironment.js'),
  import('three/addons/geometries/RoundedBoxGeometry.js'),
  import('three/addons/objects/Reflector.js'),
  import('three/addons/lights/RectAreaLightUniformsLib.js')
]);

/* ============================================================
   CONFIG_PISO — ÚNICO PUNTO DE CALIBRACIÓN PRINCIPAL
   Unidades en metros. Y es vertical; X/Z describen el plano.
   Geometría y relaciones inferidas del vídeo de 171 s.
   NO hay medidas reales, norte geográfico ni inventario contractual.
   Las coordenadas y escala se deberán corregir con un plano medido.
   ============================================================ */
const CONFIG_PISO = {
  nombre:'Pisos Santa Teresa', planta:'baja',
  plantas:[{id:'baja',nombre:'Planta baja',disponible:true},{id:'primera',nombre:'Primera planta',disponible:false}],
  referencia:'VIDEO-2026-12-20-22-06-03.mp4',
  alturaTecho:2.65, alturaOjos:1.64, radioPersona:.21, grosorMuro:.12,
  orientacion:'No determinada. Luz natural a través de ventanas con cortinas.',
  materiales:{pared:'#eeeae3',techo:'#f4f3ef',madera:'#b28c65',sofa:'#c8c0b3',cocina:'#eae7e0',piedra:'#807e79',cortina:'#85a4a0',bano:'#c5b9ab'},
  alquiler:{email:'', endpoint:''}, // Completar email real O endpoint POST propio.
  modelo:{url:'',escala:1,rotacionY:0,posicion:[0,0,0]}, // .glb/.gltf desde servidor
  inicio:{x:1.05,z:4.85,yaw:-.76,pitch:-.025},
  // Rectángulos de navegación. El salón y cocina son una única estancia abierta.
  estancias:[
    {id:'entrada',nombre:'Recibidor',rect:[0,5.9,2.1,7.65],paso:[1.02,6.65]},
    {id:'salon',nombre:'Salón',rect:[0,0,6.7,5.9],paso:[1.02,4.85]},
    {id:'cocina',nombre:'Cocina',rect:[4.35,0,6.7,5.9],paso:[5.05,2.65],zona:true},
    // La zona abierta tras la cocina forma parte del salón, NO un pasillo.
    // Al caminar hacia +X, baño al lado izquierdo (-Z) y dormitorio de frente.
    {id:'salon-ext',nombre:'Salón',rect:[6.7,2.95,9.3,5.9],paso:[7.9,4.6],aux:true,alias:'salon'},
    {id:'bano',nombre:'Baño',rect:[6.7,0,9.3,2.95],paso:[7.75,2.15]},
    {id:'dorm1',nombre:'Dormitorio principal',rect:[9.3,2.95,12.9,6.25],paso:[10.10,5.07]},
    {id:'dorm2',nombre:'Dormitorio 2',rect:[0,-3.45,3.8,0],paso:[2.98,-.84]}
  ],
  // Segmentos de muros entre puntos X/Z; huecos definidos entre distancias
  // locales medidas desde el inicio: tipo, inicio, fin y altura de antepecho.
  muros:[
    {a:[0,-3.45],b:[3.8,-3.45],huecos:[{tipo:'ventana',desde:1.05,hasta:2.75,base:.84,alto:1.32,cortina:true}]},
    {a:[0,-3.45],b:[0,5.9]},{a:[3.8,-3.45],b:[3.8,0]},
    {a:[0,0],b:[6.7,0],huecos:[{tipo:'puerta',desde:2.7,hasta:3.64},{tipo:'ventana',desde:4.08,hasta:5.24,base:1.03,alto:1.12,cortina:true},{tipo:'vidriera',desde:5.55,hasta:6.39,base:.05,alto:2.12,cortina:true}]},
    {a:[0,5.9],b:[6.7,5.9],huecos:[{tipo:'abierto',desde:.25,hasta:1.85}]},
    {a:[0,5.9],b:[0,7.65]},{a:[2.1,5.9],b:[2.1,7.65]},{a:[0,7.65],b:[2.1,7.65],huecos:[{tipo:'cerrada',desde:.55,hasta:1.55}]},
    // Tras el frigorífico se abre el espacio: baño a la izquierda, habitación enfrente.
    {a:[6.7,0],b:[6.7,3.73]},
    {a:[6.7,0],b:[9.3,0],huecos:[{tipo:'ventana',desde:.28,hasta:1.65,base:1.0,alto:1.18,opaca:true}]},
    {a:[9.3,0],b:[9.3,2.95]},
    {a:[6.7,2.95],b:[9.3,2.95],huecos:[{tipo:'puerta',desde:.55,hasta:1.60}]},
    {a:[6.7,5.9],b:[9.3,5.9]},
    {a:[9.3,2.95],b:[9.3,6.25],huecos:[{tipo:'puerta',desde:1.1,hasta:2.15}]},
    {a:[9.3,2.95],b:[12.9,2.95],huecos:[{tipo:'ventana',desde:1.02,hasta:2.67,base:.8,alto:1.4,cortina:true}]},
    {a:[12.9,2.95],b:[12.9,6.25]},{a:[9.3,6.25],b:[12.9,6.25]}
  ],
  // Los datos describen lo visible; modelo, estado y permanencia deben confirmarse.
  hotspots:[
    {id:'tv',nombre:'Televisor',estancia:'salon',pos:[.47,1.34,2.1],dato:'Televisor de pantalla plana sobre mueble de madera, visible en el vídeo.'},
    {id:'sofa',nombre:'Sofá',estancia:'salon',pos:[3.09,1.1,3.6],dato:'Sofá claro con reposacabezas y chaise longue; se aprecia tapizado beige/gris.'},
    {id:'aire',nombre:'Aire acondicionado',estancia:'salon',pos:[5.97,2.36,.19],dato:'Unidad interior tipo split sobre el hueco acristalado. Potencia y funcionamiento no verificados.'},
    {id:'placa',nombre:'Placa y campana',estancia:'cocina',pos:[6.22,1.45,.75],dato:'Placa negra y campana extractora de acero. Tipo exacto de placa pendiente de comprobar.'},
    {id:'fregadero',nombre:'Fregadero',estancia:'cocina',pos:[6.14,1.16,1.72],dato:'Fregadero de acero, grifo alto y encimera de apariencia granítica gris.'},
    {id:'horno',nombre:'Horno y microondas',estancia:'cocina',pos:[6.12,1.5,2.45],dato:'Horno y microondas integrados; en la grabación se aprecia la marca Teka en el microondas.'},
    {id:'frigo',nombre:'Frigorífico',estancia:'cocina',pos:[6.1,1.51,3.23],dato:'Frigorífico combi de acabado metálico, congelador inferior.'},
    {id:'lavavajillas',nombre:'Lavavajillas',estancia:'cocina',pos:[6.1,.69,1.2],dato:'Lavavajillas integrable bajo encimera, mostrado abierto en la grabación.'},
    {id:'ducha',nombre:'Ducha',estancia:'bano',pos:[7.40,1.7,0.75],dato:'Plato blanco, mampara de cristal con perfilería negra y rociador superior.'},
    {id:'lavabo',nombre:'Lavabo',estancia:'bano',pos:[8.79,1.26,1.98],dato:'Mueble de madera, lavabo blanco, grifería negra y espejo redondo.'},
    {id:'armario1',nombre:'Armario con espejo',estancia:'dorm1',pos:[10.97,1.55,5.97],dato:'Armario blanco con hoja central de espejo y tiradores metálicos.'},
    {id:'cama1',nombre:'Cama principal',estancia:'dorm1',pos:[11.60,1,4.40],dato:'Cama doble con cabecero de fibra/madera, colcha blanca y cojines verdes; medidas sin verificar.'},
    {id:'aire1',nombre:'Split dormitorio',estancia:'dorm1',pos:[11.10,2.38,3.14],dato:'Unidad interior de aire acondicionado sobre la ventana del dormitorio principal.'},
    {id:'armario2',nombre:'Armario blanco',estancia:'dorm2',pos:[.73,1.52,-2.36],dato:'Armario blanco de dos puertas con tiradores de tono dorado.'},
    {id:'cama2',nombre:'Cama secundaria',estancia:'dorm2',pos:[1.56,1.0,-1.18],dato:'Cama doble con cabecero beige y colchón a la vista en la grabación.'},
    {id:'ventana',nombre:'Ventana y cortina',estancia:'salon',pos:[4.66,1.65,.17],dato:'Carpintería blanca, cortina clara y entrada de luz natural. No se conoce la orientación.'},
    {id:'cerradura',nombre:'Acceso',estancia:'entrada',pos:[1.48,1.05,7.55],dato:'Acceso representado de forma aproximada; tipo de cerradura y seguridades no visibles con claridad.'}
  ]
};
window.CONFIG_PISO=CONFIG_PISO; // Útil para inspeccionar en DevTools.
const $=id=>document.getElementById(id);
if(new URLSearchParams(location.search).has('editor'))document.body.classList.add('editor');
function progreso(n,t){$('bar').style.width=n+'%';$('percent').textContent=Math.round(n)+'%';if(t)$('loadText').textContent=t;}
const C=CONFIG_PISO; const H=C.alturaTecho, R=C.radioPersona;
let renderer;
try {renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(e){$('loadText').textContent='WebGL no está disponible en este dispositivo.';throw e;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','Visor 3D. Usa WASD o las flechas para moverte.');$('stage').append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#cbc7be');
const camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.055,65);camera.rotation.order='YXZ';
const geometria=new THREE.Group(), modeloGrupo=new THREE.Group(), wayGroup=new THREE.Group();scene.add(geometria,modeloGrupo,wayGroup);
const collider=[], pisos=[], blockers=[], objetos=[], techos=[], wallMeshes=[], lucesTecho=[], contactMeshes=[];let modelActive=null;
let viewMode='intro',reflectionBusy=false;
const ray=new THREE.Raycaster(), pointer=new THREE.Vector2();
const mat=(color,roughness=.7,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
const palette=C.materiales;
const M={wall:mat(palette.pared),ceil:mat(palette.techo),white:mat('#f2f0e9'),wood:mat(palette.madera),lightWood:mat('#c4a27c'),black:mat('#202326',.45),metal:mat('#a3a6a6',.3,.73),darkMetal:mat('#66686a',.35,.75),glass:mat('#d6e5e3',.1,.05,{transparent:true,opacity:.22,depthWrite:false}),opaque:mat('#e4e8e4',.38,0,{transparent:true,opacity:.80}),fabric:mat(palette.sofa,1),linen:mat('#f3f1e8',.97),teal:mat(palette.cortina,.94),bano:mat(palette.bano,.85),stone:mat(palette.piedra,.65),cabinet:mat(palette.cocina,.46),screen:mat('#13181a',.22,.13),green:mat('#477346',.9),mirror:mat('#b4c6c6',.085,.92),gold:mat('#a18452',.28,.72)};
let seed=241;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function texture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
const parquet=texture(1024,1024,(ctx,w,h)=>{
ctx.fillStyle='#b6926e';ctx.fillRect(0,0,w,h);
for(let row=0;row<8;row++){const y=row*128;let x=-((row%3)*137);while(x<w){const l=260+rnd()*280;const tone=137+Math.floor(rnd()*48);ctx.fillStyle='rgb('+ (tone+27)+','+(tone+2)+','+(tone-26)+')';ctx.fillRect(x,y,l-2,126);for(let n=0;n<65;n++){const yy=y+rnd()*126;ctx.strokeStyle=rnd()>.5?'#523d2a17':'#f3d9ac3a';ctx.lineWidth=.4+rnd();ctx.beginPath();ctx.moveTo(x,yy);ctx.bezierCurveTo(x+l*.3,yy+rnd()*8,x+l*.65,yy-rnd()*8,x+l,yy);ctx.stroke();}x+=l;}}});
const granite=texture(256,256,(ctx,w,h)=>{ctx.fillStyle='#9a9691';ctx.fillRect(0,0,w,h);for(let i=0;i<18000;i++){const v=65+Math.floor(rnd()*145);ctx.fillStyle='rgb('+v+','+v+','+(v-4)+')';ctx.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}});
M.stone.map=granite;M.stone.color.set('#ffffff');
const tile=texture(512,512,(ctx,w,h)=>{ctx.fillStyle='#c9bfb2';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#e2d9ce';ctx.lineWidth=3;ctx.strokeRect(0,0,w,h);for(let i=0;i<1500;i++){ctx.fillStyle='#75695f08';ctx.fillRect(rnd()*w,rnd()*h,rnd()*4,1)}});
M.bano.map=tile;M.bano.color.set('#ffffff');
// Mapas de microdetalle: veta de madera, tejido, piedra y metal cepillado.
const grain=texture(512,512,(ctx,w,h)=>{ctx.fillStyle='#e2e2e2';ctx.fillRect(0,0,w,h);for(let n=0;n<460;n++){let y=rnd()*h;ctx.strokeStyle=n%4===0?'#69696935':'#ffffff21';ctx.lineWidth=.25+rnd()*1.1;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(w*.28,y+Math.sin(n)*5,w*.71,y+Math.sin(n+1)*8,w,y);ctx.stroke();}});
const weave=texture(256,256,(ctx,w,h)=>{ctx.fillStyle='#bdbdbd';ctx.fillRect(0,0,w,h);for(let y=0;y<h;y+=4){ctx.fillStyle='#d5d5d5';ctx.fillRect(0,y,w,1);ctx.fillStyle='#969696';ctx.fillRect(0,y+2,w,1);}for(let x=0;x<w;x+=4){ctx.fillStyle='#e2e2e23d';ctx.fillRect(x,0,1,h);ctx.fillStyle='#66666630';ctx.fillRect(x+2,0,1,h);}});
const brushed=texture(256,256,(ctx,w,h)=>{ctx.fillStyle='#bdbdbd';ctx.fillRect(0,0,w,h);for(let y=0;y<h;y++){const c=140+Math.floor(rnd()*90);ctx.fillStyle='rgb('+c+','+c+','+c+')';ctx.fillRect(0,y,w,1);}});
const wicker=texture(256,256,(ctx,w,h)=>{ctx.fillStyle='#b79a71';ctx.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){ctx.fillStyle=(x/8+y/8)%2?'#9d805768':'#e3cda67d';ctx.fillRect(x+1,y+1,6,6);ctx.strokeStyle='#6b503d35';ctx.strokeRect(x,y,8,8);}});
for(const m of [M.wood,M.lightWood]){m.map=grain;m.bumpMap=grain;m.bumpScale=.009;m.roughness=.55;}
for(const m of [M.fabric,M.linen,M.teal]){m.bumpMap=weave;m.bumpScale=.009;m.roughness=.96;}
M.metal.roughnessMap=brushed;M.darkMetal.roughnessMap=brushed;M.stone.bumpMap=granite;M.stone.bumpScale=.009;
M.bano.bumpMap=tile;M.bano.bumpScale=.004;
const cane=mat('#d6b98f',.82,0,{map:wicker,bumpMap:wicker,bumpScale:.007});
const contactTexture=texture(128,128,(ctx,w,h)=>{const g=ctx.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);g.addColorStop(0,'rgba(40,29,18,.48)');g.addColorStop(.58,'rgba(40,29,18,.18)');g.addColorStop(1,'rgba(40,29,18,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
const contactMaterial=new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
function contact(x,z,w,d){let o=mesh(new THREE.PlaneGeometry(w,d),contactMaterial,x,.008,z,0,geometria,false);o.rotation.x=-Math.PI/2;o.receiveShadow=false;o.userData.noPick=true;contactMeshes.push(o);}
// Geometría auxiliar: cajas, objetos redondeados, cilindros, planos y colisión AABB.
const boxCache=new Map();
function cubeGeo(w,h,d){let k=[w,h,d].join('|');if(!boxCache.has(k))boxCache.set(k,new THREE.BoxGeometry(w,h,d));return boxCache.get(k);}
function mesh(g,m,x,y,z,ry=0,parent=geometria,shadow=true){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;}
function box(x,y,z,w,h,d,m,ry=0,parent=geometria,shadow=true){return mesh(cubeGeo(w,h,d),m,x,y,z,ry,parent,shadow);}
function soft(x,y,z,w,h,d,m,r=.06,ry=0){return mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)),m,x,y,z,ry);}
function cyl(x,y,z,rt,rb,h,m,seg=24,ry=0){return mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m,x,y,z,ry);}
function block(x1,z1,x2,z2,tag='mueble'){collider.push({x1:Math.min(x1,x2),z1:Math.min(z1,z2),x2:Math.max(x1,x2),z2:Math.max(z1,z2),tag});}
function pieza(x,z,w,d,tag){block(x-w/2,z-d/2,x+w/2,z+d/2,tag);}
function floor(r){const [x1,z1,x2,z2]=r.rect,w=x2-x1,d=z2-z1;const tx=parquet.clone();tx.needsUpdate=true;tx.repeat.set(w/2.5,d/2.5);tx.offset.set(x1/2.5,z1/2.5);const material=mat('#fff',.72,0,{map:tx,bumpMap:tx,bumpScale:.008});let o=mesh(new THREE.PlaneGeometry(w,d),material,(x1+x2)/2,.002,(z1+z2)/2,0,geometria,false);o.rotation.x=-Math.PI/2;pisos.push(o);const techo=box((x1+x2)/2,H+.055,(z1+z2)/2,w,.11,d,M.ceil,0,geometria,false);techos.push(techo);}
// Segmentos orientados y huecos sin pared invisible en puertas.
function wall(w){const startMeshes=geometria.children.length;const [ax,az]=w.a,[bx,bz]=w.b,len=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/len,uz=(bz-az)/len,rot=-Math.atan2(uz,ux),t=C.grosorMuro;
 const at=(s)=>[ax+ux*s,az+uz*s];
 const boxAt=(s,y,l,h,depth,m,offset=0)=>{const [x,z]=at(s);return box(x-uz*offset,y,z+ux*offset,l,h,depth,m,rot)};
 const segment=(s,e,low=0,high=H,solid=true,material=M.wall)=>{if(e-s<.005||high-low<.005)return;boxAt((s+e)/2,(low+high)/2,e-s,high-low,t,material);if(solid){const p=at(s),q=at(e);block(Math.min(p[0],q[0])-t/2,Math.min(p[1],q[1])-t/2,Math.max(p[0],q[0])+t/2,Math.max(p[1],q[1])+t/2,'muro');boxAt((s+e)/2,.045,e-s,.09,t+.033,M.white);}};
 let cursor=0;
 for(const o of (w.huecos||[]).slice().sort((a,b)=>a.desde-b.desde)){
 segment(cursor,o.desde);const a=o.desde,b=o.hasta,mid=(a+b)/2,wide=b-a,base=o.base??0,top=base+(o.alto??2.12);
 segment(a,b,top,H,false);if(base>0)segment(a,b,0,base,true);
 if(o.tipo==='abierto'){}else{
 for(const s of [a+.023,b-.023])boxAt(s,(base+top)/2,.05,top-base,t+.045,M.white);
 boxAt(mid,top-.026,wide,.052,t+.065,M.white);
 if(['ventana','vidriera'].includes(o.tipo)){
 boxAt(mid,base+.025,wide,.05,t+.08,M.white);boxAt(mid,(base+top)/2,.038,top-base,t+.05,M.white);
 boxAt(mid,(base+top)/2,wide-.08,top-base-.10,.015,o.opaca?M.opaque:M.glass);
 const p=at(a),q=at(b);block(Math.min(p[0],q[0])-t/2,Math.min(p[1],q[1])-t/2,Math.max(p[0],q[0])+t/2,Math.max(p[1],q[1])+t/2,'ventana');
 // Luz exterior difusa, sin inventar vistas ni paisaje de calle.
 const external=mat(o.opaca?'#dce4dd':'#b9d1c7',.96,0,{emissive:'#c4d6ce',emissiveIntensity:.31});boxAt(mid,(base+top)/2,wide-.11,top-base-.12,.015,external,-.14);
 if(o.cortina){const curtainHeight=(o.tipo==='vidriera'?2.08:(az<0||ax>=8.15?2.16:1.08));
 const bottom=o.tipo==='vidriera'?.07:(ax>=8.15||az<0?.12:base+.02);
 const cloth=mat(ax>=8.15||az<0?'#84a4a0':'#b8c5bb',1,0,{transparent:true,opacity:.86,side:THREE.DoubleSide});
 const n=24;const positions=[],idx=[];for(let i=0;i<=n;i++){const s=a-.035+(wide+.07)*i/n;const [px,pz]=at(s);const inset=(Math.abs(uz)<.1)? .19:-.19;const wave=Math.sin(i*1.65)*.038;for(const y of [bottom,bottom+curtainHeight])positions.push(px-uz*(inset+wave),y,pz+ux*(inset+wave));if(i<n){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(idx);g.computeVertexNormals();mesh(g,cloth,0,0,0,0,geometria,false);boxAt(mid,bottom+curtainHeight+.045,wide+.16,.025,.025,M.metal,.18);}
 }else if(o.tipo==='cerrada'){boxAt(mid,top/2,wide-.1,top-.05,.055,M.white);boxAt(b-.13,1.04,.115,.045,.10,M.metal,.06);const p=at(a),q=at(b);block(p[0]-.05,p[1]-.05,q[0]+.05,q[1]+.05,'puerta cerrada');}
 // Marco con junta y tapajuntas, sin reducir el paso libre.
 if(o.tipo==='puerta'){for(const sign of [-1,1]){for(const pos of [a+.006,b-.006])boxAt(pos,top/2,.083,top,.025,M.white,sign*(t/2+.011));boxAt(mid,top,wide+.10,.08,.026,M.white,sign*(t/2+.011));}}
 }
 cursor=b;
 }segment(cursor,len);
 for(const o of geometria.children.slice(startMeshes))wallMeshes.push({o,y:o.position.y,sy:o.scale.y});
}
function foco(x,z,intensity=11){const ring=cyl(x,H-.015,z,.083,.083,.025,M.white,20);ring.castShadow=false;lucesTecho.push(ring);const glow=new THREE.MeshBasicMaterial({color:'#fff4e3'});const disc=cyl(x,H-.029,z,.057,.057,.013,glow,20);disc.castShadow=false;lucesTecho.push(disc);const l=new THREE.PointLight('#fff0dd',intensity,5,2);l.position.set(x,H-.11,z);scene.add(l);}
function fill(x,y,z,intensity,color='#f4f1e7',dist=6){const l=new THREE.PointLight(color,intensity,dist,2);l.position.set(x,y,z);scene.add(l);}
function cuadro(x,y,z,w,h,rot=0,variant=0){const art=texture(256,320,(ctx,W,H)=>{ctx.fillStyle='#e9e5dc';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#a99c8b';ctx.lineWidth=2;ctx.beginPath();for(let j=0;j<20;j++){const xx=25+j*10;ctx.moveTo(xx,65);ctx.bezierCurveTo(xx-12,112,xx+55,145,xx+9,245)}ctx.stroke();ctx.fillStyle=variant%2?'#b7a593':'#b5a7a5';ctx.beginPath();ctx.ellipse(145,95,57,38,.3,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#626e62';ctx.beginPath();ctx.moveTo(132,270);ctx.lineTo(112,146);ctx.stroke();for(let k=0;k<6;k++){ctx.beginPath();ctx.ellipse(120+(k%2?17:-14),158+k*14,22,6,k%2?-.7:.7,0,Math.PI*2);ctx.stroke()}});box(x,y,z,w+.023,h+.023,.023,M.lightWood,rot);const o=mesh(new THREE.PlaneGeometry(w,h),mat('#fff',.94,0,{map:art}),x+Math.sin(rot)*.016,y,z+Math.cos(rot)*.016,rot);o.castShadow=false;}
function plant(x,z,y=.78){cyl(x,y+.12,z,.13,.105,.23,M.white);for(let i=0;i<18;i++){const a=i*2.39,ht=.22+rnd()*.45,dx=Math.cos(a)*(.13+rnd()*.14),dz=Math.sin(a)*(.13+rnd()*.14);const leaf=mesh(new THREE.SphereGeometry(.09,10,7),M.green,x+dx,y+.20+ht,z+dz);leaf.scale.set(.55,1.5,.38);leaf.rotation.z=Math.sin(a)*.75;leaf.rotation.y=a;const stem=mesh(new THREE.CylinderGeometry(.006,.008,ht,5),M.green,x+dx*.5,y+.2+ht/2,z+dz*.5);stem.rotation.z=-dx*.6;}}
function reflective(g,x,y,z,rot=0){const r=new Reflector(g,{color:0xc2c3bd,textureWidth:448,textureHeight:448,clipBias:.003});r.position.set(x,y,z);r.rotation.y=rot;r.castShadow=false;r.receiveShadow=false;r.userData.noPick=true;const original=r.onBeforeRender;r.onBeforeRender=function(renderer,scene,camera){if(reflectionBusy||viewMode==='plan'||camera.position.distanceTo(r.getWorldPosition(new THREE.Vector3()))>5.5)return;reflectionBusy=true;try{original.call(this,renderer,scene,camera);}finally{reflectionBusy=false;}};geometria.add(r);return r;}
function mirror(x,y,z,r,rot=0){const outer=mesh(new THREE.CircleGeometry(r,64),M.black,x,y,z,rot);outer.castShadow=false;reflective(new THREE.CircleGeometry(r-.012,64),x+Math.sin(rot)*.016,y,z+Math.cos(rot)*.016,rot);}
function split(x,y,z,rot=0){soft(x,y,z,.94,.29,.19,M.white,.045,rot);const dx=Math.sin(rot),dz=Math.cos(rot);box(x+dx*.103,y-.075,z+dz*.103,.82,.035,.01,M.black,rot);for(let i=0;i<5;i++)box(x+dx*.113,y-.067-i*.006,z+dz*.113,.78,.003,.009,M.metal,rot);}
function seam(x,y,z,w,d,rot=0){const mm=mat('#b4ab9e',.94);let o=box(x,y,z,w,.008,.009,mm,rot);o.castShadow=false;}
function tube(points,r,material){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),24,r,8,false),material,0,0,0);}

function mesaPata(x,y,z,h=.68){cyl(x,y,z,.025,.04,h,M.lightWood,12);}
function salon(){
 // TV y mueble bajo a la izquierda; sofá y chaise orientados hacia TV.
 box(.30,.34,2.08,.46,.54,1.72,M.lightWood);for(let j=0;j<3;j++){box(.550,.36,1.53+j*.55,.025,.41,.50,M.wood);box(.566,.45,1.53+j*.55,.025,.025,.10,M.black);}
 for(const z of [1.35,2.81])for(const x of [.15,.45])cyl(x,.075,z,.025,.025,.15,M.black,8);
 box(.36,.91,2.08,.09,.69,1.21,M.screen,Math.PI/2); // pantalla corregida a orientación +X
 // Pantalla delgada: ancho longitudinal en Z, con pie discreto.
 geometria.children.at(-1).rotation.y=0;box(.42,.575,2.08,.27,.045,.55,M.black);box(.408,.91,2.08,.012,.68,1.18,mat('#111617',.15,.22));box(.39,.66,1.43,.04,.16,.13,M.white);box(.418,.66,1.43,.005,.12,.10,M.mirror);
 pieza(.30,2.08,.47,1.75,'mueble TV');
 for(let i=0;i<3;i++)cuadro(.075,1.88,1.24+i*.83,.39,.59,Math.PI/2,i);
 // Sofá (frente a x decreciente), tres módulos, reposacabezas y chaise.
 const sx=3.12,sz=3.43;
 soft(sx,.26,sz,.99,.43,2.42,M.fabric,.11);
 soft(sx+.43,.69,sz,.25,.83,2.35,M.fabric,.10);
 for(let i=0;i<3;i++){soft(sx-.04,.48,sz-.76+i*.76,.78,.22,.71,M.fabric,.09);soft(sx+.28,.79,sz-.76+i*.76,.27,.56,.73,M.fabric,.10);soft(sx+.31,1.08,sz-.76+i*.76,.25,.29,.71,M.fabric,.09);}
 for(let i=0;i<3;i++){const z=sz-.76+i*.76;seam(sx-.04,.595,z-.32,.68,.01);seam(sx-.04,.595,z+.32,.68,.01);box(sx-.42,.55,z,.012,.007,.62,M.lightWood); }
 for(const z of [sz-1.13,sz+1.13])soft(sx-.03,.66,z,.92,.28,.22,M.fabric,.09);
 soft(2.42,.27,4.17,1.45,.43,.76,M.fabric,.10);soft(2.42,.48,4.17,1.36,.23,.70,M.fabric,.07);
 for(const z of [sz-1.02,sz+1.02])for(const x of [sx-.35,sx+.35])box(x,.038,z,.10,.075,.09,M.black);
 pieza(sx,sz,1.03,2.45,'sofá');pieza(2.42,4.17,1.48,.78,'chaise');
 const table=mesh(new THREE.CylinderGeometry(.50,.50,.045,44),M.white,1.54,.48,3.41);table.scale.set(.83,1,1.43);for(const [x,z] of [[1.29,3.01],[1.83,3.37],[1.34,3.83]])mesaPata(x,.23,z,.46);pieza(1.54,3.41,.84,1.43,'mesa centro');box(1.55,.515,3.35,.07,.015,.18,M.black);for(let j=0;j<4;j++)box(1.55,.525,3.29+j*.025,.026,.004,.013,M.metal);
 // Comedor: tablero de vidrio redondo y cuatro sillas de tapizado claro.
 const tx=1.67,tz=.83;const top=cyl(tx,.755,tz,.64,.64,.04,mat('#bacdcb',.12,.08,{transparent:true,opacity:.60}),48);top.receiveShadow=true;
 for(let a=0;a<4;a++){const ang=a*Math.PI/2+.4;const leg=box(tx+Math.cos(ang)*.14,.36,tz+Math.sin(ang)*.14,.065,.75,.065,M.lightWood);leg.rotation.z=Math.cos(ang)*.37;leg.rotation.x=-Math.sin(ang)*.37;}
 pieza(tx,tz,1.28,1.28,'mesa comedor');
 for(const [x,z,rot] of [[.72,.84,Math.PI/2],[2.65,.84,-Math.PI/2],[1.67,1.73,Math.PI]]){soft(x,.47,z,.45,.10,.46,M.fabric,.04,rot);const dx=-Math.sin(rot)*.2,dz=-Math.cos(rot)*.2;soft(x+dx,.73,z+dz,.45,.52,.10,M.fabric,.045,rot);for(const xx of [-.16,.16])for(const zz of [-.16,.16])mesaPata(x+xx,.225,z+zz,.45);pieza(x,z,.49,.5,'silla')}
 split(5.97,2.38,.13); // la puerta acristalada se mantiene cerrada
}
function recibidor(){box(1.76,.81,6.7,.53,.06,1.15,M.lightWood);for(const z of [6.22,7.15])box(1.75,.41,z,.035,.79,.035,M.black);pieza(1.82,6.7,.52,1.15,'consola');plant(1.76,6.45,.85);mirror(2.02,1.65,6.62,.38,-Math.PI/2);}
function cocina(){
 // Módulos longitudinales: placa, lavavajillas, fregadero, torre y nevera.
 const x=6.32;const widths=[.66,.52,.62];let start=.35;
 for(let i=0;i<widths.length;i++){let d=widths[i],z=start+d/2;box(x,.45,z,.63,.82,d-.012,M.cabinet);for(let k=0;k<(i===0?2:1);k++)box(5.993,.30+k*.34,z,.025,.31,d-.025,M.white);box(5.97,.70,z,.018,.018,d-.1,M.darkMetal);start+=d;}
 box(x,.88,1.25,.67,.06,1.84,M.stone);pieza(x,1.25,.70,1.85,'encimera');
 box(6.31,.925,.68,.55,.026,.55,M.screen);for(const z of [.53,.84])for(const xx of [6.18,6.43]){const r=mesh(new THREE.RingGeometry(.084,.088,32),mat('#65666a',.4),xx,.942,z);r.rotation.x=-Math.PI/2;}
 // Fregadero con marco metálico, hueco oscuro y grifo de cuello alto.
 box(6.31,.925,1.83,.48,.025,.50,M.metal);box(6.31,.943,1.83,.40,.015,.42,M.darkMetal);box(6.31,.950,1.83,.30,.012,.32,M.metal);
 const faucet=new THREE.CatmullRomCurve3([new THREE.Vector3(6.55,.94,1.83),new THREE.Vector3(6.55,1.22,1.83),new THREE.Vector3(6.4,1.27,1.83),new THREE.Vector3(6.29,1.17,1.83)]);mesh(new THREE.TubeGeometry(faucet,16,.015,10,false),M.metal,0,0,0);
 box(6.36,1.94,.69,.66,.07,.60,M.metal);box(6.52,2.28,.69,.30,.64,.32,M.metal);
 for(const z of [1.29,1.88]){box(6.47,2.05,z,.39,.80,.57,M.cabinet);box(6.26,2.05,z,.035,.79,.55,M.white);}
 // Columna Teka, con horno oscuro y microondas frontal.
 box(6.35,1.25,2.50,.65,2.45,.66,M.cabinet);pieza(6.35,2.50,.70,.68,'torre horno');
 for(const [y,h] of [[1.06,.57],[1.69,.39]]){box(6.01,y,2.50,.035,h,.61,M.metal);box(5.985,y-.025,2.48,.018,h*.77,.46,M.screen);box(5.966,y+h*.32,2.50,.027,.035,.49,M.black);}
 box(6.33,1.04,3.25,.71,2.08,.73,M.darkMetal);pieza(6.33,3.25,.74,.76,'frigorífico');box(5.965,1.37,3.25,.035,1.22,.69,M.metal);box(5.965,.37,3.25,.035,.73,.69,M.metal);box(5.938,.77,3.25,.035,.055,.69,M.black);
 for(const [y,h] of [[1.06,.57],[1.69,.39]]){for(const z of [2.67,2.76]){let dial=cyl(5.95,y+h*.32,z,.024,.024,.026,M.metal,20);dial.rotation.z=Math.PI/2;}box(5.946,y+h*.32,2.45,.006,.028,.12,M.screen);}
 // Detalles de vidrio, controles, rejilla de la campana y juntas de puerta.
 for(let i=0;i<5;i++)box(6.31,.946,.48+i*.09,.016,.005,.012,M.metal);
 for(let i=0;i<10;i++)box(6.28,1.899,.45+i*.05,.43,.005,.014,M.darkMetal);
 for(let j=0;j<2;j++){box(5.942,1.64-j*.89,3.55,.025,.32,.034,M.darkMetal);}
 // Escurreplatos y frente de encimera con junta a la pared.
 box(6.61,.985,1.23,.04,.13,1.83,M.stone);for(let i=0;i<4;i++)box(6.3,.951,1.66+i*.06,.24,.004,.008,M.darkMetal);

 // Aparador bajo ventana en la pared norte.
 box(4.63,.43,.31,1.12,.82,.50,M.cabinet);box(4.63,.87,.31,1.17,.055,.54,M.stone);for(const x2 of [4.35,4.91])box(x2,.43,.573,.54,.79,.025,M.white);pieza(4.63,.31,1.17,.54,'mueble bajo ventana');
}
function cama(cx,cz,w,d,rot,principal){const head=principal?cane:M.fabric;const local=(x,z)=>[cx+x*Math.cos(rot)+z*Math.sin(rot),cz-x*Math.sin(rot)+z*Math.cos(rot)];let p=local(0,-d/2+.07);soft(p[0],.79,p[1],w+.05,1.11,.12,head,.035,rot);soft(cx,.27,cz,w,.39,d,M.fabric,.045,rot);soft(cx,.54,cz,w-.035,.27,d-.06,principal?M.linen:mat('#d9dad9',.85),.055,rot);
 if(principal){p=local(0,.15);soft(p[0],.69,p[1],w+.025,.09,d-.33,M.linen,.04,rot);for(let i=0;i<8;i++){p=local(0,-.62+i*.19);box(p[0],.743,p[1],w-.12,.006,.009,mat('#dcd8ce',1),rot);}for(let a=-2;a<=2;a++){p=local(a*.23,.13);box(p[0],.743,p[1],.008,.005,d-.42,mat('#dedad0',1),rot);}
 for(const s of [-1,1]){p=local(s*w*.24,-d*.29);soft(p[0],.75,p[1],w*.42,.14,.45,M.linen,.065,rot);p=local(s*w*.22,-d*.20);soft(p[0],.86,p[1],.43,.17,.28,M.teal,.06,rot);}}
 else {for(let i=0;i<8;i++){p=local(0,-.75+i*.21);box(p[0],.68,p[1],w-.12,.007,.012,M.darkMetal,rot);} }
 for(const s of [-1,1]){p=local(s*(w/2+.29),-d/2+.35);box(p[0],.39,p[1],.48,.53,.43,M.lightWood,rot);for(let k=0;k<2;k++){const a=local(s*(w/2+.29),-d/2+.57);box(a[0],.30+k*.22,a[1],.43,.19,.027,M.wood,rot);}
 pieza(p[0],p[1],.48,.48,'mesita');if(principal){cyl(p[0],.7,p[1],.105,.12,.19,M.white);}}
 const wide=Math.abs(Math.cos(rot))*w+Math.abs(Math.sin(rot))*d,depth=Math.abs(Math.sin(rot))*w+Math.abs(Math.cos(rot))*d;pieza(cx,cz,wide+.05,depth+.05,'cama');}
function armario(x,z,w,d,rot,mirrored){box(x,1.12,z,w,2.24,d,M.white,rot);const count=mirrored?3:2;for(let i=0;i<count;i++){const lx=-w/2+w/count*(i+.5),xx=x+lx*Math.cos(rot)+Math.sin(rot)*(d/2+.012),zz=z-lx*Math.sin(rot)+Math.cos(rot)*(d/2+.012);box(xx,1.12,zz,w/count-.023,2.18,.025,mirrored&&i===1?M.mirror:M.cabinet,rot);if(mirrored&&i===1)reflective(new THREE.PlaneGeometry(w/count-.052,2.11),xx+Math.sin(rot)*.017,1.12,zz+Math.cos(rot)*.017,rot);for(let j=0;j<3;j++){if(!(mirrored&&i===1))box(xx+Math.sin(rot)*.018,.49+j*.55,zz+Math.cos(rot)*.018,w/count-.12,.017,.02,M.white,rot);}box(xx+Math.cos(rot)*.11+Math.sin(rot)*.032,1.09,zz-Math.sin(rot)*.11+Math.cos(rot)*.032,.025,.16,.03,mirrored?M.metal:M.gold,rot);}
 pieza(x,z,Math.abs(Math.cos(rot))*w+Math.abs(Math.sin(rot))*d,Math.abs(Math.sin(rot))*w+Math.abs(Math.cos(rot))*d,'armario');}
// Transformaciones del mobiliario conservan la referencia original y colocan
// cada habitación en el plano corregido. Las colisiones se transforman juntas.
function recolocar(build,tx,tz,theta=0){const from=geometria.children.length,ci=collider.length;
 const cv=(x,z)=>[x*Math.cos(theta)+z*Math.sin(theta)+tx,-x*Math.sin(theta)+z*Math.cos(theta)+tz];
 build();for(const o of geometria.children.slice(from)){const q=cv(o.position.x,o.position.z);o.position.x=q[0];o.position.z=q[1];o.rotateOnWorldAxis(new THREE.Vector3(0,1,0),theta);}
 for(const c of collider.slice(ci)){const corners=[[c.x1,c.z1],[c.x2,c.z1],[c.x1,c.z2],[c.x2,c.z2]].map(p=>cv(...p));c.x1=Math.min(...corners.map(p=>p[0]));c.x2=Math.max(...corners.map(p=>p[0]));c.z1=Math.min(...corners.map(p=>p[1]));c.z2=Math.max(...corners.map(p=>p[1]));}
}
function dormitorios(){
 recolocar(()=>{cama(10.47,1.37,1.49,1.96,-Math.PI/2,true); // Cabecero hacia pared derecha.
 armario(9.77,3.00,1.72,.51,Math.PI,true);
 split(9.97,2.37,.13);for(let i=0;i<2;i++)cuadro(11.66,1.86,.94+i*.65,.34,.47,-Math.PI/2,i);},1.15,2.95);
 cama(1.42,-1.47,1.40,1.95,Math.PI/2,false);armario(.39,-2.59,1.18,.55,Math.PI/2,false);for(let i=0;i<3;i++)cuadro(.073,1.88,-1.91+i*.49,.27,.42,Math.PI/2,i);
}
function bano(){
 // Baldosa vertical, plato blanco y mampara negra; zona de acceso libre.
 for(const [x,z,w,d] of [[9.62,5.826,2.86,.022],[9.62,3.374,2.86,.022],[11.03,4.88,.022,.36]]){const t=box(x,1.15,z,w,2.3,d,M.bano);wallMeshes.push({o:t,y:t.position.y,sy:t.scale.y});}
 box(10.62,.055,3.85,.88,.11,1.02,M.white);box(10.75,.113,3.65,.095,.006,.095,M.darkMetal);for(let i=0;i<5;i++)box(10.75,.117,3.62+i*.015,.075,.003,.004,M.metal);pieza(10.62,3.85,.91,1.08,'plato ducha');
 box(10.16,1.10,3.85,.025,2.02,1.02,M.glass);for(const z of [3.36,4.34])box(10.16,1.13,z,.045,2.15,.045,M.black);box(10.16,2.20,3.85,.05,.05,1.06,M.black);box(10.125,1.15,4.10,.035,.34,.035,M.black);
 box(10.99,1.17,3.86,.035,.12,.30,M.black);cyl(10.91,1.49,3.86,.018,.018,1.31,M.black);box(10.77,2.14,3.86,.34,.035,.035,M.black);cyl(10.60,2.10,3.86,.16,.16,.035,M.black);
 box(9.13,.46,5.56,1.18,.78,.53,M.lightWood);for(const x of [8.84,9.42]){box(x,.46,5.278,.55,.72,.035,M.wood);box(x,.73,5.25,.19,.024,.035,M.black);}box(9.13,.88,5.55,1.22,.065,.56,M.white);soft(9.09,.93,5.55,.72,.086,.43,M.white,.025);box(9.09,.98,5.55,.51,.008,.27,mat('#d5d9d4',.6));cyl(9.11,.99,5.56,.027,.027,.014,M.metal);cyl(9.43,1.02,5.73,.024,.024,.20,M.black);box(9.43,1.12,5.62,.04,.035,.22,M.black);pieza(9.13,5.56,1.23,.56,'lavabo');
 mirror(9.13,1.65,5.80,.43,Math.PI);cyl(8.68,.99,5.75,.036,.034,.16,M.white);cyl(8.68,1.08,5.75,.022,.022,.025,M.black);
 soft(10.53,.39,5.05,.41,.48,.64,M.white,.12);soft(10.53,.61,5.31,.39,.64,.22,M.white,.04);soft(10.53,.66,4.91,.39,.055,.39,M.white,.03);pieza(10.53,5.05,.48,.73,'inodoro');
}
function build(){
 progreso(12,'Generando acabados y plano…');for(const r of C.estancias.filter(x=>!x.zona))floor(r);for(const w of C.muros)wall(w);
 progreso(36,'Reconstruyendo mobiliario…');recibidor();salon();cocina();dormitorios();recolocar(bano,3.4,11.1,Math.PI/2);
 for(const c of collider.filter(x=>!['muro','ventana','puerta cerrada'].includes(x.tag)))contact((c.x1+c.x2)/2,(c.z1+c.z2)/2,c.x2-c.x1+.50,c.z2-c.z1+.50);
 progreso(63,'Preparando iluminación…');
 const pmrem=new THREE.PMREMGenerator(renderer);const env=new RoomEnvironment();scene.environment=pmrem.fromScene(env,.04).texture;scene.environmentIntensity=.65;env.dispose();pmrem.dispose();
 scene.add(new THREE.HemisphereLight('#ecf3f5','#a6947d',1.10));
 const sun=new THREE.DirectionalLight('#fff1db',2.30);sun.position.set(6,7,-6);sun.target.position.set(5,0,2);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:28});sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;sun.shadow.radius=4;
 // Las fuentes locales representan los huecos luminosos, no la orientación solar real.
 RectAreaLightUniformsLib.init();
 const daylight=(x,y,z,w,h,power)=>{const l=new THREE.RectAreaLight('#e5f0ff',power,w,h);l.position.set(x,y,z);l.lookAt(x,y,z+2);scene.add(l);};
 daylight(4.63,1.67,.17,1.14,1.1,3.2);daylight(5.96,1.13,.14,.8,2,4.2);daylight(11.1,1.55,3.10,1.60,1.36,3.1);daylight(1.8,1.55,-3.28,1.66,1.30,3.0);daylight(7.7,1.6,.15,1.25,1.12,2.7);
 for(const p of [[4.8,2.12,.37,12],[11.05,2.12,3.26,9],[1.7,2.10,-3.12,12],[7.58,1.95,.32,7]])fill(...p,'#e1f3ef',6);
 // Luz suave adicional de los focos del techo, sin añadir nuevas luminarias.
 const spot=new THREE.SpotLight('#fff0dd',26,5,Math.PI/4,.72,2);spot.position.set(2.1,2.48,3.05);spot.target.position.set(2.05,0,3.15);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.0002;spot.shadow.normalBias=.023;scene.add(spot,spot.target);
 for(const p of [[1.0,6.65],[1.8,1.1],[2,3.65],[4.8,2],[5.3,4.4],[7.93,4.6],[7.95,1.4],[10.2,4.6],[11.6,4.4],[1.9,-1.6]])foco(...p,12);
}
/* ============================================================
   NAVEGACIÓN: cuadrícula A*, colisión circular contra AABB,
   simplificación de trayectorias por visibilidad y movimiento continuo.
   ============================================================ */
const roomRects=C.estancias.filter(r=>!r.zona).map(r=>r.rect);
const bounds={minX:Math.min(...roomRects.map(r=>r[0])),maxX:Math.max(...roomRects.map(r=>r[2])),minZ:Math.min(...roomRects.map(r=>r[1])),maxZ:Math.max(...roomRects.map(r=>r[3]))};
function dentro(x,z){return roomRects.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d);}
function libre(x,z){if(!dentro(x,z))return false;
 for(const o of collider){const dx=x-THREE.MathUtils.clamp(x,o.x1,o.x2),dz=z-THREE.MathUtils.clamp(z,o.z1,o.z2);if(dx*dx+dz*dz<R*R)return false;}return true;}
function tramo(a,b){const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.06));for(let i=0;i<=n;i++){const t=i/n;if(!libre(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;}
const STEP=.15;let grid,gw,gh;
function prepararGrid(){gw=Math.ceil((bounds.maxX-bounds.minX)/STEP)+1;gh=Math.ceil((bounds.maxZ-bounds.minZ)/STEP)+1;grid=new Uint8Array(gw*gh);for(let z=0;z<gh;z++)for(let x=0;x<gw;x++){let p=point(z*gw+x);grid[z*gw+x]=libre(p.x,p.z)?1:0;}}
function point(i){return {x:bounds.minX+(i%gw)*STEP,z:bounds.minZ+Math.floor(i/gw)*STEP};}
function cercano(p, max=1.1, from=null){let index=-1,dist=max*max;const ix=Math.round((p.x-bounds.minX)/STEP),iz=Math.round((p.z-bounds.minZ)/STEP),n=Math.ceil(max/STEP);
 for(let z=Math.max(0,iz-n);z<=Math.min(gh-1,iz+n);z++)for(let x=Math.max(0,ix-n);x<=Math.min(gw-1,ix+n);x++){const i=z*gw+x;if(!grid[i])continue;const q=point(i),d=(q.x-p.x)**2+(q.z-p.z)**2;if(d<dist&&(!from||tramo(from,q))){dist=d;index=i;}}
 return index;}
function pathfind(start,target){
 const end=libre(target.x,target.z)?target:null;if(end&&tramo(start,end))return [end];
 const s=cercano(start,.55,start),g=cercano(target,1.05);if(s<0||g<0)return null;
 const n=grid.length,cost=new Float32Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1),closed=new Uint8Array(n),open=[s],goal=point(g);
 cost[s]=0;const h=i=>Math.hypot(point(i).x-goal.x,point(i).z-goal.z);
 while(open.length){let best=0;for(let i=1;i<open.length;i++)if(cost[open[i]]+h(open[i])<cost[open[best]]+h(open[best]))best=i;const cur=open.splice(best,1)[0];if(closed[cur])continue;if(cur===g)break;closed[cur]=1;const x=cur%gw,z=Math.floor(cur/gw);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=x+dx,nz=z+dz;if(nx<0||nx>=gw||nz<0||nz>=gh)continue;const v=nz*gw+nx;if(!grid[v]||closed[v]||!tramo(point(cur),point(v)))continue;const newCost=cost[cur]+STEP*Math.hypot(dx,dz);if(newCost<cost[v]){cost[v]=newCost;prev[v]=cur;open.push(v);}}
 }
 if(s!==g&&prev[g]<0)return null;
 let raw=[point(g)];for(let i=g;i!==s;){i=prev[i];if(i<0)return null;raw.push(point(i));}raw.reverse();if(end&&tramo(raw.at(-1),end))raw.push(end);
 const result=[];let here=start,i=0;while(i<raw.length){let j=raw.length-1;while(j>i&&!tramo(here,raw[j]))j--;if(!tramo(here,raw[j]))return null;result.push(raw[j]);here=raw[j];i=j+1;}return result;
}
const state={x:C.inicio.x,z:C.inicio.z,yaw:C.inicio.yaw,pitch:C.inicio.pitch,route:[],keys:new Set(),speed:0,turn:null,room:'salon'};
function aviso(t){$('notice').textContent=t;$('notice').classList.add('show');clearTimeout(aviso.t);aviso.t=setTimeout(()=>$('notice').classList.remove('show'),2500);}
const markerMaterial=new THREE.MeshBasicMaterial({color:'#e4f2dc',transparent:true,opacity:.76,depthWrite:false,side:THREE.DoubleSide});
const markers=[];
function marker(x,z){let m=mesh(new THREE.RingGeometry(.105,.142,32),markerMaterial,x,.019,z,0,wayGroup,false);m.rotation.x=-Math.PI/2;markers.push(m);return m;}
const targetMarker=mesh(new THREE.RingGeometry(.15,.193,40),new THREE.MeshBasicMaterial({color:'#e3f7de',transparent:true,opacity:.97,depthWrite:false,side:THREE.DoubleSide}),0,.024,0,0,wayGroup,false);targetMarker.rotation.x=-Math.PI/2;targetMarker.visible=false;
function moveTo(x,z,face=true){const route=pathfind({x:state.x,z:state.z},{x,z});if(!route||!route.length){aviso('No hay un paso libre hasta ese punto.');return false;}state.route=route;state.turn=face;state.speed=0;let last=route.at(-1);targetMarker.position.set(last.x,.025,last.z);targetMarker.visible=true;return true;}
function goRoom(id){const r=C.estancias.find(r=>r.id===id);if(!r)return;setView('tour');moveTo(...r.paso);closeDetail();}
function roomAt(x,z){let found=C.estancias.filter(r=>x>=r.rect[0]&&x<=r.rect[2]&&z>=r.rect[1]&&z<=r.rect[3]);const r=found.find(r=>r.zona)||found[0]||C.estancias[0];return r.alias?C.estancias.find(a=>a.id===r.alias):r;}
function normalizeAngle(a){return Math.atan2(Math.sin(a),Math.cos(a));}
function stop(){state.route=[];targetMarker.visible=false;state.speed=0;state.turn=null;}
function stepMove(dx,dz){let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.04));for(let i=0;i<n;i++){let x=state.x+dx/n,z=state.z+dz/n;if(libre(x,z)){state.x=x;state.z=z;}else{if(libre(x,state.z))state.x=x;if(libre(state.x,z))state.z=z;}}}
function update(dt){
 let x=0,z=0;const k=state.keys;
 if(k.has('w')||k.has('arrowup'))z-=1;if(k.has('s')||k.has('arrowdown'))z+=1;if(k.has('a')||k.has('arrowleft'))x-=1;if(k.has('d')||k.has('arrowright'))x+=1;
 if(x||z){stop();const l=Math.hypot(x,z);x/=l;z/=l;const dx=x*Math.cos(state.yaw)+z*Math.sin(state.yaw),dz=-x*Math.sin(state.yaw)+z*Math.cos(state.yaw);stepMove(dx*dt*1.6,dz*dt*1.6);}
 else if(state.route.length){const p=state.route[0],dx=p.x-state.x,dz=p.z-state.z,d=Math.hypot(dx,dz);if(d<.026){state.route.shift();if(!state.route.length)stop();}else{
 if(state.turn){const desired=Math.atan2(-dx,-dz);const diff=normalizeAngle(desired-state.yaw);state.yaw+=diff*(1-Math.exp(-dt*5));state.pitch*=Math.exp(-dt*2);}
 const total=d+state.route.slice(1).reduce((sum,q,i)=>{const prev=state.route[i];return sum+Math.hypot(q.x-prev.x,q.z-prev.z);},0);
 state.speed=THREE.MathUtils.lerp(state.speed,Math.min(1.65,Math.max(.26,total*2.7)),1-Math.exp(-dt*5));const len=Math.min(d,state.speed*dt);const before={x:state.x,z:state.z};stepMove(dx/d*len,dz/d*len);if(Math.hypot(state.x-before.x,state.z-before.z)<.00001){stop();aviso('Paso bloqueado.');}
 }}
 camera.position.set(state.x,C.alturaOjos,state.z);camera.rotation.y=state.yaw;camera.rotation.x=state.pitch;
 let r=roomAt(state.x,state.z);if(r.id!==state.room){state.room=r.id;syncRooms();}
}
function syncRooms(){const r=C.estancias.find(v=>v.id===state.room);$('roomName').textContent=r?.nombre||'Recorrido';for(const b of $('roomList').children){b.classList.toggle('active',b.dataset.room===state.room);b.setAttribute('aria-current',b.dataset.room===state.room?'location':'false');}updateRoomCopy();}
for(const r of C.estancias.filter(r=>!r.aux)){const b=document.createElement('button');b.className='room';b.dataset.room=r.id;b.innerHTML='<span></span><span>↗</span>';b.firstChild.textContent=r.nombre;b.onclick=()=>goRoom(r.id);$('roomList').append(b);}
let drag=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(viewMode==='intro'||e.button!==0&&e.button!==2)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>5)d.moved=true;if(d.moved&&viewMode==='tour'){state.turn=null;state.yaw-= (e.clientX-d.lastX)*.0042;state.pitch=THREE.MathUtils.clamp(state.pitch-(e.clientY-d.lastY)*.0035,-1.23,1.23);}d.lastX=e.clientX;d.lastY=e.clientY;});
renderer.domElement.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const was=drag;drag=null;if(!was.moved&&e.button===0)clickScene(e.clientX,e.clientY);});
renderer.domElement.addEventListener('pointercancel',()=>drag=null);renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
function clickScene(sx,sy){if(viewMode==='intro')return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((sx-rect.left)/rect.width*2-1,-((sy-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,camera);
 if(viewMode==='plan'){const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),q=new THREE.Vector3();if(ray.ray.intersectPlane(floorPlane,q)&&dentro(q.x,q.z)){setView('tour');moveTo(q.x,q.z);}return;}
 // Meshes visibles impiden seleccionar suelos detrás de paredes.
 const active=modelActive?modeloGrupo:geometria;const hits=ray.intersectObjects([active,wayGroup],true).filter(h=>h.object.visible&&!h.object.userData.noPick&&h.object!==targetMarker);
 const first=hits[0];if(first&&markers.includes(first.object)){moveTo(first.point.x,first.point.z);return;}
 if(!modelActive&&first&&pisos.includes(first.object)){moveTo(first.point.x,first.point.z);return;}
 if(modelActive){const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),q=new THREE.Vector3();if(ray.ray.intersectPlane(plane,q)&&(!first||first.distance>=camera.position.distanceTo(q)-.12)){moveTo(q.x,q.z);return;}}
 // Clic sobre una pared/mueble: mirar hacia el punto, sin atravesarlo.
 if(first){const v=first.point.clone().sub(camera.position);state.yaw=Math.atan2(-v.x,-v.z);state.pitch=THREE.MathUtils.clamp(Math.atan2(v.y,Math.hypot(v.x,v.z)),-1.23,1.23);state.turn=false;}
 else aviso('Selecciona el suelo o un punto de paso.');
}
addEventListener('keydown',e=>{if(viewMode!=='tour'||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||!$('visitModal').hidden)return;let k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();state.keys.add(k);}if(k==='escape'){stop();closeDetail();}});
addEventListener('keyup',e=>state.keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>state.keys.clear());
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
/* Plano 2D: coordenadas idénticas a la navegación, sin planos falsamente exactos. */
const map=$('map'),ctx=map.getContext('2d');const pad=17,scale=Math.min((map.width-pad*2)/(bounds.maxX-bounds.minX),(map.height-pad*2)/(bounds.maxZ-bounds.minZ));
const offsetX=(map.width-(bounds.maxX-bounds.minX)*scale)/2,offsetY=(map.height-(bounds.maxZ-bounds.minZ)*scale)/2;
const mapX=x=>offsetX+(x-bounds.minX)*scale,mapY=z=>offsetY+(z-bounds.minZ)*scale;
function drawMap(){ctx.clearRect(0,0,map.width,map.height);for(const r of C.estancias.filter(r=>!r.zona)){const [a,b,c,d]=r.rect;ctx.fillStyle=r.id===state.room?'#92ac91':'#545f5a';ctx.fillRect(mapX(a),mapY(b),(c-a)*scale,(d-b)*scale);}
 ctx.fillStyle='#414a45';for(const o of collider.filter(x=>x.tag!=='muro'&&x.tag!=='ventana'))ctx.fillRect(mapX(o.x1),mapY(o.z1),(o.x2-o.x1)*scale,(o.z2-o.z1)*scale);
 ctx.strokeStyle='#c1cdc4';ctx.lineWidth=2;for(const w of C.muros){const [a,b]=w.a,[c,d]=w.b,len=Math.hypot(c-a,d-b);let start=0;const draw=(s,e)=>{ctx.beginPath();ctx.moveTo(mapX(a+(c-a)*s/len),mapY(b+(d-b)*s/len));ctx.lineTo(mapX(a+(c-a)*e/len),mapY(b+(d-b)*e/len));ctx.stroke();};for(const h of (w.huecos||[]).slice().sort((x,y)=>x.desde-y.desde)){draw(start,h.desde);if(['ventana','vidriera','cerrada'].includes(h.tipo)){ctx.strokeStyle='#82a3aa';draw(h.desde,h.hasta);ctx.strokeStyle='#c1cdc4';}start=h.hasta;}draw(start,len);}
 const labels={entrada:'ENT.',salon:'SALÓN',cocina:'COCINA','salon-ext':'',bano:'BAÑO',dorm1:'DORM. PPAL.',dorm2:'DORM. 2'};ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ecf0e9';for(const r of C.estancias){const [a,b,c,d]=r.rect;let xx=(a+c)/2,zz=(b+d)/2;if(r.id==='salon')xx=2.2;if(r.id==='cocina')xx=5.1;ctx.fillText(labels[r.id],mapX(xx),mapY(zz));}
 if(state.route.length){ctx.strokeStyle='#c6ecc1';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(mapX(state.x),mapY(state.z));for(const p of state.route)ctx.lineTo(mapX(p.x),mapY(p.z));ctx.stroke();ctx.setLineDash([]);}
 ctx.save();ctx.translate(mapX(state.x),mapY(state.z));ctx.rotate(-state.yaw);ctx.fillStyle='#d2edc8';ctx.strokeStyle='#26362c';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(-7,8);ctx.lineTo(0,5);ctx.lineTo(7,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
map.addEventListener('click',e=>{const r=map.getBoundingClientRect(),x=((e.clientX-r.left)*map.width/r.width-offsetX)/scale+bounds.minX,z=((e.clientY-r.top)*map.height/r.height-offsetY)/scale+bounds.minZ;if(dentro(x,z)){setView('tour');moveTo(x,z);}});
/* Puntos de inspección: proyección en pantalla y ocultación por geometría. */
const hotEls=C.hotspots.map(h=>{const b=document.createElement('button');b.className='hotspot';b.innerHTML='<i>i</i><span></span>';b.querySelector('span').textContent=h.nombre;b.setAttribute('aria-label','Inspeccionar '+h.nombre);b.hidden=true;b.onclick=()=>inspect(h);$('hotspots').append(b);return {h,b,v:new THREE.Vector3(...h.pos)};});
const occRay=new THREE.Raycaster();let lastHot=0;
function updateHot(now){if(viewMode!=='tour'){for(const o of hotEls)o.b.hidden=true;return;}if(now-lastHot<110)return;lastHot=now;let count=0;const current=roomAt(state.x,state.z);for(const o of hotEls){const d=o.v.distanceTo(camera.position);const vec=o.v.clone().project(camera);let visible=vec.z>-1&&vec.z<1&&Math.abs(vec.x)<.91&&Math.abs(vec.y)<.82&&d<4.2&&count<4;
 if(visible){let dir=o.v.clone().sub(camera.position);occRay.set(camera.position,dir.normalize());occRay.far=Math.max(.15,d-.21);const hits=occRay.intersectObject(modelActive?modeloGrupo:geometria,true).filter(z=>z.object.visible&&!z.object.userData.noPick&&!z.object.material.transparent);visible=!hits.length; }
 o.b.hidden=!visible;if(visible){count++;o.b.style.left=(vec.x*.5+.5)*100+'%';o.b.style.top=(-vec.y*.5+.5)*100+'%';}
 }}
function closeDetail(){$('detail').classList.remove('open');}
function detailHeader(t){let p=$('detail');p.replaceChildren();let close=document.createElement('button');close.className='close';close.textContent='×';close.setAttribute('aria-label','Cerrar panel');close.onclick=closeDetail;p.append(close);let title=document.createElement('h2');title.textContent=t;p.append(title);p.classList.add('open');return p;}
function para(parent,s,cls=''){let p=document.createElement('p');p.textContent=s;p.className=cls;parent.append(p);return p;}
function inspect(h){let p=detailHeader(h.nombre);para(p,C.estancias.find(r=>r.id===h.estancia)?.nombre||'');para(p,h.dato);para(p,'Referencia visual; confirmar inclusión y estado con el arrendador.','sub');}
$('inv').onclick=()=>{const p=detailHeader('Equipamiento visible');para(p,'Elementos observados en el vídeo, no inventario contractual.','sub');for(const r of C.estancias){const items=C.hotspots.filter(h=>h.estancia===r.id);if(!items.length)continue;let sec=document.createElement('section'),title=document.createElement('h3');title.textContent=r.nombre;sec.append(title);for(const h of items){const button=document.createElement('button');button.textContent=h.nombre;button.style.cssText='display:block;width:100%;margin:4px 0;text-align:left;padding:7px 8px;font-size:12px';button.onclick=()=>inspect(h);sec.append(button);}p.append(sec);}};

/* Presentación comercial, visita y plano 3D de la planta baja.
   El plano utiliza la misma geometría; la planta superior se añadirá con
   su propio CONFIG, sin fabricar una fachada ni estancias no documentadas. */
const roomCopy={
 entrada:['El comienzo de tu hogar','Un recibidor acogedor da paso a la zona de día.'],
 salon:['Un espacio para estar','El salón y comedor se conectan con la cocina en un ambiente abierto.'],
 cocina:['Cocina y vida cotidiana','Frentes claros, encimera gris y electrodomésticos integrados.'],
 bano:['Tu momento de calma','Ducha con mampara de cristal, mueble de lavabo y espejo circular.'],
 dorm1:['Descanso con personalidad','Cabecero de fibra, colores suaves, armario y aire acondicionado.'],
 dorm2:['Espacio para hacer tuyo','Segundo dormitorio con cama y armario, ideal para organizar tu día a día.']
};
function updateRoomCopy(){const a=roomCopy[state.room]||roomCopy.salon;$('roomTitle').textContent=a[0];$('roomDescription').textContent=a[1];}
function cutaway(active){
 for(const o of techos)o.visible=!active;
 for(const o of lucesTecho)o.visible=!active;
 for(const {o,y,sy} of wallMeshes){o.position.y=active?y*.26:y;o.scale.y=active?sy*.26:sy;}
 wayGroup.visible=!active&&viewMode==='tour';
 renderer.shadowMap.needsUpdate=true;
}
function setView(mode){
 if(mode==='plan'&&modelActive){aviso('El plano esquemático usa la maqueta de referencia.');}
 viewMode=mode;document.body.dataset.view=mode;state.keys.clear();
 if(mode!=='tour'){stop();state.keys.clear();closeDetail();}
 if(mode==='intro'){state.x=C.inicio.x;state.z=C.inicio.z;state.yaw=C.inicio.yaw;state.pitch=C.inicio.pitch;state.room=roomAt(state.x,state.z).id;syncRooms();}
 geometria.visible=!modelActive||mode==='plan';modeloGrupo.visible=!!modelActive&&mode!=='plan';
 cutaway(mode==='plan');if(mode==='tour')renderer.domElement.focus({preventScroll:true});$('plan').setAttribute('aria-pressed',mode==='plan'?'true':'false');$('explore').setAttribute('aria-pressed',mode==='tour'?'true':'false');
}
$('explore').onclick=()=>setView('tour');$('enter').onclick=()=>setView('tour');$('home').onclick=()=>setView('intro');$('plan').onclick=()=>setView(viewMode==='plan'?'tour':'plan');$('planHero').onclick=()=>setView('plan');$('backTour').onclick=()=>setView('tour');
function renderCamera(dt){
 if(viewMode==='plan'){
   const cx=(bounds.maxX+bounds.minX)/2,cz=(bounds.maxZ+bounds.minZ)/2;
   // Encuadre adaptable al tamaño de la pantalla, sin esconder habitaciones.
   const span=Math.max(bounds.maxZ-bounds.minZ,(bounds.maxX-bounds.minX)/camera.aspect);
   const target=new THREE.Vector3(cx+span*.07,Math.max(14,span*.98),cz+span*.47);
   camera.position.copy(target);camera.lookAt(cx,0,cz-.15);camera.updateMatrixWorld();
 }else{camera.position.set(state.x,C.alturaOjos,state.z);camera.rotation.set(state.pitch,state.yaw,0,'YXZ');camera.updateMatrixWorld();}
}

/* GLB/GLTF: reemplazo visual, conservando el plano y las colisiones calibrables.
   La ruta de producción sirve modelos externos bajo el mismo servidor.
   El botón local acepta GLB autocontenido (sin texturas externas).
   IMPORTANTE: validar geometría y colisiones manualmente para cada escaneo. */
const loader=new GLTFLoader();
async function loadModel(url){progreso(0,'Cargando modelo 3D…');$('loading').hidden=false;stop();try{
 const gltf=await loader.loadAsync(url,e=>{if(e.total>0)progreso(e.loaded/e.total*82,'Descargando modelo…');else progreso(35,'Descargando geometría…');});
 if(modelActive){modeloGrupo.remove(modelActive);modelActive.traverse(o=>{if(o.isMesh){o.geometry?.dispose();}});}
 const g=gltf.scene;g.scale.setScalar(C.modelo.escala);g.rotation.y=C.modelo.rotacionY;g.position.set(...C.modelo.posicion);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 modeloGrupo.add(g);modelActive=g;setView('tour');renderer.shadowMap.needsUpdate=true;$('sourceLabel').textContent='Modelo importado · calibración pendiente';progreso(100,'Modelo cargado');aviso('Modelo cargado. Comprueba escala, plano y colisiones.');
 }catch(e){console.error(e);aviso('No se pudo cargar el modelo. Se conserva la escena anterior.');}finally{$('loading').hidden=true;}
}
$('model').onclick=()=>$('file').click();$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);await loadModel(u);URL.revokeObjectURL(u);e.target.value='';};
/* Solicitud: sin envío ficticio. Si no existen datos de contacto, se copia
   el texto y no sale ninguna información a un servidor. */
function closeVisit(){$('visitModal').hidden=true;$('visit').focus();}
$('visit').onclick=()=>{state.keys.clear();stop();$('visitModal').hidden=false;$('name').focus();$('submitVisit').textContent=C.alquiler.endpoint?'Enviar solicitud':C.alquiler.email?'Abrir correo':'Copiar solicitud';$('formStatus').textContent=C.alquiler.endpoint||C.alquiler.email?'':'No hay dirección de contacto configurada. Podrás copiar el mensaje.';};
$('cancelVisit').onclick=closeVisit;$('visitModal').addEventListener('click',e=>{if(e.target===$('visitModal'))closeVisit();});addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('visitModal').hidden)closeVisit();});
$('visitForm').addEventListener('submit',async e=>{e.preventDefault();const data={nombre:$('name').value.trim(),email:$('email').value.trim(),mensaje:$('message').value.trim(),piso:C.nombre};const body=data.mensaje+'\n\n'+data.nombre+'\n'+data.email;
 if(C.alquiler.endpoint){try{$('submitVisit').disabled=true;const res=await fetch(C.alquiler.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!res.ok)throw Error('HTTP '+res.status);$('formStatus').textContent='Solicitud enviada correctamente.';}catch{$('formStatus').textContent='No se pudo enviar. Inténtalo de nuevo.';}finally{$('submitVisit').disabled=false;}}else if(C.alquiler.email){location.href='mailto:'+C.alquiler.email+'?subject='+encodeURIComponent('Solicitud de visita · '+C.nombre)+'&body='+encodeURIComponent(body);$('formStatus').textContent='Completa el envío en tu aplicación de correo.';}else{try{await navigator.clipboard.writeText(body);$('formStatus').textContent='Solicitud copiada. Envíala al responsable del alquiler.';}catch{$('formStatus').textContent='Selecciona y copia el texto del formulario manualmente.';}}});
/* Inicio progresivo. El porcentaje de maqueta equivale a etapas de creación;
   para el GLB se usa el progreso real de descarga si hay Content-Length. */
try{
 await new Promise(requestAnimationFrame);build();progreso(74,'Calculando espacios transitables…');prepararGrid();
 // Ajusta a una celda válida si se desplaza el punto inicial al editar el plano.
 const start=cercano(state,.9);if(start<0)throw Error('Punto inicial no transitable');if(!libre(state.x,state.z)){const p=point(start);state.x=p.x;state.z=p.z;}
 for(const r of C.estancias){const p={x:r.paso[0],z:r.paso[1]};if(!libre(p.x,p.z)){const i=cercano(p,1.4);if(i>=0){const q=point(i);r.paso=[q.x,q.z];}}marker(...r.paso);}
 // Waypoints adicionales discretos cerca de pasos interiores.
 for(const p of [[1.05,5.55],[4.75,4.9],[7.9,4.55],[3.1,-.38],[7.8,3.25],[9.65,4.55]])if(libre(...p))marker(...p);
 progreso(92,'Preparando visita interactiva…');setView('intro');camera.position.set(state.x,C.alturaOjos,state.z);camera.rotation.set(state.pitch,state.yaw,0,'YXZ');renderer.render(scene,camera);
 let last=performance.now();function animate(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(viewMode==='tour')update(dt);renderCamera(dt);renderer.render(scene,camera);if(viewMode==='tour')drawMap();updateHot(now);requestAnimationFrame(animate);}requestAnimationFrame(animate);
 progreso(100,'Listo');window.__viewerReady=true;setTimeout(()=>$('loading').hidden=true,250);
 // API de diagnóstico para verificar rutas y calibración desde consola.
 window.PISO_DEBUG={state,collider,libre,pathfind,goRoom,scene,camera,roomAt,CONFIG_PISO:C};
 if(C.modelo.url){await loadModel(C.modelo.url);}
}catch(e){console.error(e);$('loadText').textContent='Error al crear la escena: '+e.message;}
