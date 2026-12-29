/*
 * PISOS SANTA TERESA — recorrido fotográfico interactivo.
 *
 * Cada vista panorámica es una recreación visual generada desde varias referencias reales.
 * No hay vídeo, WebGL, modelos 3D ni dependencias. La cámara anima planos fotográficos.
 * Las conexiones se crean como un pequeño grafo que refleja la vivienda.
 * El visitante decide dónde ir; los trayectos pasan por las conexiones reales.
 *
 * Para añadir el piso 1: definir sus habitaciones y nodos, sus fotografías
 * reales y un selector de planta habilitado cuando esté disponible.
 */
'use strict';
const CONFIG_PISO = {
  nombre:'Pisos Santa Teresa',
  planta:'baja',
  plantas:[{id:'baja',nombre:'Planta baja',disponible:true},{id:'primera',nombre:'Primera planta',disponible:false}],
  rooms:[
    {id:'entrada',nombre:'Recibidor',short:'Entrada',target:'entrada'},
    {id:'salon',nombre:'Salón y comedor',short:'Salón',target:'salon'},
    {id:'cocina',nombre:'Cocina',short:'Cocina',target:'cocina'},
    {id:'patio',nombre:'Patio',short:'Patio',target:'patio'},
    {id:'bano',nombre:'Baño',short:'Baño',target:'bano'},
    {id:'principal',nombre:'Dormitorio principal',short:'Dorm. principal',target:'dormitorio-principal'},
    {id:'segundo',nombre:'Segundo dormitorio',short:'Dorm. 2',target:'dormitorio-segundo'}
  ],
  portada:'puerta',
  inicio:'entrada'
};
// La distribución y los muros se recuperan de la versión anterior; las medidas son orientativas.
const PLANO = {"estancias":[{"id":"entrada","nombre":"Recibidor","rect":[0,5.9,2.1,7.65],"paso":[1.02,6.65]},{"id":"salon","nombre":"Salón","rect":[0,0,6.7,5.9],"paso":[1.02,4.85]},{"id":"cocina","nombre":"Cocina","rect":[4.35,0,6.7,5.9],"paso":[5.05,2.65],"zona":true},{"id":"salon-ext","nombre":"Salón","rect":[6.7,2.95,9.3,5.9],"paso":[7.9,4.6],"aux":true,"alias":"salon"},{"id":"bano","nombre":"Baño","rect":[6.7,0,9.3,2.95],"paso":[7.75,2.15]},{"id":"dorm1","nombre":"Dormitorio principal","rect":[9.3,2.95,12.9,6.25],"paso":[10.1,5.07]},{"id":"dorm2","nombre":"Dormitorio 2","rect":[0,-3.45,3.8,0],"paso":[2.98,-0.84]},{"id":"patio","nombre":"Patio","rect":[3.8,-3.45,12.9,0],"paso":[5.95,-1.7],"exterior":true},{"id":"patio-ext","nombre":"Patio","rect":[9.3,0,12.9,2.95],"paso":[10.6,1.3],"exterior":true,"aux":true,"alias":"patio"}],"muros":[{"a":[0,-3.45],"b":[3.8,-3.45]},{"a":[0,-3.45],"b":[0,5.9]},{"a":[3.8,-3.45],"b":[3.8,0],"huecos":[{"tipo":"ventana","desde":1.02,"hasta":2.65,"base":0.84,"alto":1.32,"cortina":true}]},{"a":[0,0],"b":[6.7,0],"huecos":[{"tipo":"puerta","desde":2.7,"hasta":3.64},{"tipo":"ventana","desde":4.08,"hasta":5.24,"base":1.03,"alto":1.12,"cortina":true},{"tipo":"vidriera","desde":5.55,"hasta":6.39,"base":0.05,"alto":2.12,"cortina":true}]},{"a":[0,5.9],"b":[6.7,5.9],"huecos":[{"tipo":"abierto","desde":0.25,"hasta":1.85}]},{"a":[0,5.9],"b":[0,7.65]},{"a":[2.1,5.9],"b":[2.1,7.65]},{"a":[0,7.65],"b":[2.1,7.65],"huecos":[{"tipo":"cerrada","desde":0.55,"hasta":1.55}]},{"a":[6.7,0],"b":[6.7,3.73]},{"a":[6.7,0],"b":[9.3,0],"huecos":[{"tipo":"ventana","desde":0.28,"hasta":1.65,"base":1,"alto":1.18,"opaca":true}]},{"a":[9.3,0],"b":[9.3,2.95]},{"a":[6.7,2.95],"b":[9.3,2.95],"huecos":[{"tipo":"puerta","desde":0.55,"hasta":1.6}]},{"a":[6.7,5.9],"b":[9.3,5.9]},{"a":[9.3,2.95],"b":[9.3,6.25],"huecos":[{"tipo":"puerta","desde":1.1,"hasta":2.15}]},{"a":[9.3,2.95],"b":[12.9,2.95],"huecos":[{"tipo":"ventana","desde":1.02,"hasta":2.67,"base":0.8,"alto":1.4,"cortina":true}]},{"a":[12.9,2.95],"b":[12.9,6.25]},{"a":[9.3,6.25],"b":[12.9,6.25]},{"a":[3.8,-3.45],"b":[12.9,-3.45],"exterior":true},{"a":[12.9,-3.45],"b":[12.9,2.95],"exterior":true}]};
const nodes = {
  "puerta": {
    "room": "entrada",
    "title": "La luz viene del patio.",
    "description": "Abre la puerta para empezar el recorrido.",
    "xy": [
      1.05,
      7.65
    ],
    "yaw": 0,
    "next": "puerta-abierta",
    "links": [
      {
        "to": "puerta-abierta",
        "label": "Abrir puerta",
        "x": 50,
        "y": 63,
        "dir": "↑"
      }
    ]
  },
  "puerta-abierta": {
    "room": "entrada",
    "title": "Adelante.",
    "description": "Da un paso más para entrar en el recibidor.",
    "xy": [
      1.05,
      7.5
    ],
    "yaw": 0,
    "next": "entrada",
    "links": [
      {
        "to": "entrada",
        "label": "Entrar",
        "x": 50,
        "y": 64,
        "dir": "↑"
      },
      {
        "to": "puerta",
        "label": "Cerrar puerta",
        "x": 34,
        "y": 79,
        "dir": "↓"
      }
    ]
  },
  "entrada": {
    "room": "entrada",
    "title": "El salón, a la vista.",
    "description": "Desde el recibidor se abre la vista hasta la mesa del comedor.",
    "xy": [
      1.05,
      6.65
    ],
    "yaw": 0,
    "next": "salon",
    "links": [
      {
        "to": "salon",
        "label": "Entrar al salón",
        "x": 51,
        "y": 67,
        "dir": "↑"
      },
      {
        "to": "puerta-abierta",
        "label": "Volver a la entrada",
        "x": 36,
        "y": 80,
        "dir": "↓"
      }
    ]
  },
  "salon": {
    "room": "salon",
    "title": "De la mesa al sofá.",
    "description": "El salón y el comedor comparten un espacio abierto. Los tonos de la madera se repiten en el suelo y en los muebles.",
    "xy": [
      1.15,
      4.85
    ],
    "yaw": 0,
    "next": "sofa",
    "links": [
      {
        "to": "sofa",
        "label": "Ir al sofá",
        "x": 51,
        "y": 66,
        "dir": "↑"
      },
      {
        "to": "entrada",
        "label": "Recibidor",
        "x": 31,
        "y": 79,
        "dir": "↓"
      }
    ],
    "hotspots": [
      {
        "item": "tv",
        "x": 28,
        "y": 49
      },
      {
        "item": "sofa",
        "x": 70,
        "y": 57
      }
    ]
  },
  "sofa": {
    "room": "salon",
    "title": "Un rato para ti.",
    "description": "Estira las piernas en el sofá. Desde aquí puedes seguir la conversación con quien está a la mesa.",
    "xy": [
      2.6,
      3.8
    ],
    "yaw": 25,
    "next": "comedor",
    "links": [
      {
        "to": "comedor",
        "label": "Ir al comedor",
        "x": 51,
        "y": 68,
        "dir": "↑"
      },
      {
        "to": "salon",
        "label": "Volver",
        "x": 29,
        "y": 78,
        "dir": "↓"
      }
    ],
    "hotspots": [
      {
        "item": "sofa",
        "x": 73,
        "y": 52
      },
      {
        "item": "mesa",
        "x": 52,
        "y": 73
      }
    ]
  },
  "comedor": {
    "room": "salon",
    "title": "¿Otro café?",
    "description": "La mesa de vidrio queda junto a la cocina abierta. A unos pasos tienes la puerta del patio.",
    "xy": [
      3.45,
      1.3
    ],
    "yaw": 55,
    "next": "cocina",
    "links": [
      {
        "to": "entrada-segundo",
        "label": "Segundo dormitorio",
        "x": 48,
        "y": 55,
        "dir": "↑"
      },
      {
        "to": "acceso-patio",
        "label": "Acceso al patio",
        "x": 72,
        "y": 57,
        "dir": "↑"
      },
      {
        "to": "cocina",
        "label": "Ir a la cocina",
        "x": 69,
        "y": 63,
        "dir": "→"
      },
      {
        "to": "sofa",
        "label": "Volver al salón",
        "x": 31,
        "y": 79,
        "dir": "↓"
      }
    ],
    "hotspots": [
      {
        "item": "comedor",
        "x": 36,
        "y": 56
      }
    ]
  },
  "cocina": {
    "room": "cocina",
    "title": "Cocinar en compañía.",
    "description": "La cocina se abre al comedor. A la izquierda de la placa, una puerta de cristal da al patio.",
    "xy": [
      5.05,
      2.65
    ],
    "yaw": 90,
    "next": "distribuidor",
    "links": [
      {
        "to": "acceso-patio",
        "label": "Salir al patio",
        "x": 35,
        "y": 67,
        "dir": "←"
      },
      {
        "to": "distribuidor",
        "label": "Ir al distribuidor",
        "x": 83,
        "y": 69,
        "dir": "↑"
      },
      {
        "to": "comedor",
        "label": "Volver al comedor",
        "x": 30,
        "y": 76,
        "dir": "←"
      }
    ],
    "hotspots": [
      {
        "item": "placa",
        "x": 43,
        "y": 56
      },
      {
        "item": "horno",
        "x": 65,
        "y": 45
      },
      {
        "item": "frigo",
        "x": 79,
        "y": 36
      },
      {
        "item": "fregadero",
        "x": 29,
        "y": 51
      }
    ]
  },
  "distribuidor": {
    "room": "salon",
    "title": "Al otro lado de la cocina.",
    "description": "El baño queda a la izquierda y el dormitorio principal, justo enfrente.",
    "xy": [
      7.9,
      4.6
    ],
    "yaw": 90,
    "next": "bano",
    "links": [
      {
        "to": "bano",
        "label": "Baño",
        "x": 31,
        "y": 58,
        "dir": "←"
      },
      {
        "to": "dormitorio-principal",
        "label": "Dormitorio principal",
        "x": 52,
        "y": 54,
        "dir": "↑"
      },
      {
        "to": "cocina",
        "label": "Volver a la cocina",
        "x": 42,
        "y": 80,
        "dir": "↓"
      }
    ]
  },
  "bano": {
    "room": "bano",
    "title": "Una ventana en el baño.",
    "description": "El lavabo blanco contrasta con el mueble de madera. Los perfiles negros de la mampara hacen juego con la grifería.",
    "xy": [
      7.75,
      2.15
    ],
    "yaw": 0,
    "next": "distribuidor",
    "links": [
      {
        "to": "distribuidor",
        "label": "Salir del baño",
        "x": 48,
        "y": 78,
        "dir": "↓"
      }
    ],
    "hotspots": [
      {
        "item": "ducha",
        "x": 43,
        "y": 47
      },
      {
        "item": "lavabo",
        "x": 72,
        "y": 58
      }
    ]
  },
  "dormitorio-principal": {
    "room": "principal",
    "title": "Despertar con luz del patio.",
    "description": "La luz natural llega por la izquierda de la cama doble. Frente al armario queda un paso amplio.",
    "xy": [
      10.1,
      5.07
    ],
    "yaw": 90,
    "next": "distribuidor",
    "links": [
      {
        "to": "distribuidor",
        "label": "Salir del dormitorio",
        "x": 46,
        "y": 79,
        "dir": "↓"
      }
    ],
    "hotspots": [
      {
        "item": "camaPrincipal",
        "x": 32,
        "y": 61
      },
      {
        "item": "armarioPrincipal",
        "x": 87,
        "y": 48
      }
    ]
  },
  "entrada-segundo": {
    "room": "segundo",
    "title": "Junto al comedor.",
    "description": "Desde la zona de día entras directamente en el segundo dormitorio.",
    "xy": [
      3.05,
      0.05
    ],
    "yaw": 0,
    "next": "dormitorio-segundo",
    "links": [
      {
        "to": "dormitorio-segundo",
        "label": "Entrar en el dormitorio",
        "x": 49,
        "y": 64,
        "dir": "↑"
      },
      {
        "to": "comedor",
        "label": "Volver al comedor",
        "x": 32,
        "y": 80,
        "dir": "↓"
      }
    ]
  },
  "dormitorio-segundo": {
    "room": "segundo",
    "title": "Otra ventana al patio.",
    "description": "Aquí también entra luz natural del patio. Las mesitas enmarcan la cama, con su cabecero beige.",
    "xy": [
      2.98,
      -0.84
    ],
    "yaw": 0,
    "next": "entrada-segundo",
    "links": [
      {
        "to": "entrada-segundo",
        "label": "Salir del dormitorio",
        "x": 45,
        "y": 79,
        "dir": "↓"
      }
    ],
    "hotspots": [
      {
        "item": "camaSecundaria",
        "x": 54,
        "y": 63
      },
      {
        "item": "armarioSecundario",
        "x": 75,
        "y": 39
      }
    ]
  },
  "acceso-patio": {
    "room": "cocina",
    "title": "Ya se ve el verde.",
    "description": "La puerta de cristal deja pasar la luz hasta la cocina. Sal a ver el patio.",
    "xy": [
      5.95,
      0.36
    ],
    "yaw": 0,
    "next": "patio",
    "links": [
      {
        "to": "patio",
        "label": "Salir al patio",
        "x": 42,
        "y": 63,
        "dir": "↑"
      },
      {
        "to": "cocina",
        "label": "Volver a la cocina",
        "x": 72,
        "y": 74,
        "dir": "↓"
      },
      {
        "to": "comedor",
        "label": "Volver al comedor",
        "x": 26,
        "y": 76,
        "dir": "←"
      }
    ]
  },
  "patio": {
    "room": "patio",
    "title": "Desayuno al aire libre.",
    "description": "Las plantas crecen junto a las paredes blancas y dejan libre el centro de este amplio patio. ¿Dónde pondrías la mesa?",
    "xy": [
      5.95,
      -1.7
    ],
    "yaw": 0,
    "next": "patio-jardin",
    "links": [
      {
        "to": "patio-jardin",
        "label": "Recorrer el patio",
        "x": 57,
        "y": 65,
        "dir": "↑"
      },
      {
        "to": "acceso-patio",
        "label": "Volver a la cocina",
        "x": 35,
        "y": 80,
        "dir": "↓"
      }
    ]
  },
  "patio-jardin": {
    "room": "patio",
    "title": "Dos dormitorios, un patio.",
    "description": "El patio lleva luz natural a los dos dormitorios. Mira cómo destaca el verde de las plantas sobre la pared blanca.",
    "xy": [
      9.6,
      -2.05
    ],
    "yaw": 270,
    "next": "patio",
    "links": [
      {
        "to": "patio",
        "label": "Volver al patio",
        "x": 47,
        "y": 77,
        "dir": "↓"
      }
    ],
    "hotspots": [
      {
        "item": "ventanaPatio",
        "x": 35,
        "y": 42
      }
    ]
  }
};
const inventory = {
  ventanaPatio:{name:'Ventana al patio',room:'Patio',photo:'patio-ventana',description:'El marco blanco y el alféizar de cerámica se ven desde el patio. A él dan las ventanas de ambos dormitorios.'},
  tv:{name:'Televisor y mueble',room:'Salón',photo:'salon',description:'Televisor de pantalla plana sobre un mueble de madera.'},
  sofa:{name:'Sofá chaise longue',room:'Salón',photo:'sofa',description:'Sofá con chaise longue, tapicería clara y reposacabezas.'},
  mesa:{name:'Mesa de centro',room:'Salón',photo:'comedor',description:'Mesa blanca de líneas redondeadas con patas de madera.'},
  comedor:{name:'Comedor',room:'Salón',photo:'comedor',description:'Mesa de vidrio con estructura de madera y sillas tapizadas en tonos claros.'},
  aire:{name:'Aire acondicionado',room:'Zona de día',photo:'cocina-luz',description:'Unidad interior sobre el hueco acristalado. Quedan por confirmar la potencia y el funcionamiento.'},
  placa:{name:'Placa y campana',room:'Cocina',photo:'placa',description:'Placa negra y campana de acero inoxidable. Falta confirmar el tipo de placa.'},
  fregadero:{name:'Fregadero y encimera',room:'Cocina',photo:'fregadero',description:'Fregadero metálico con grifo alto sobre una encimera gris de aspecto granítico.'},
  horno:{name:'Horno y microondas',room:'Cocina',photo:'electrodomesticos',description:'El horno y el microondas comparten una columna. En el microondas se distingue la marca Teka.'},
  frigo:{name:'Frigorífico combi',room:'Cocina',photo:'frigorifico',description:'Frigorífico de acabado metálico con congelador en la parte inferior.'},
  lavavajillas:{name:'Lavavajillas integrable',room:'Cocina',photo:'lavavajillas',description:'El lavavajillas está bajo la encimera. Aquí puedes ver su interior.'},
  ducha:{name:'Ducha y mampara',room:'Baño',photo:'ducha',description:'La mampara de cristal tiene perfiles negros a juego con la grifería. El plato de ducha es blanco.'},
  lavabo:{name:'Lavabo y mueble',room:'Baño',photo:'lavabo',description:'Un espejo redondo sobre el lavabo blanco, con grifería negra y mueble de madera.'},
  camaPrincipal:{name:'Cama y cabecero',room:'Dormitorio principal',photo:'cabecero',description:'Cama doble con cabecero de fibra en tono madera y colcha clara. Medidas por confirmar.'},
  airePrincipal:{name:'Aire acondicionado',room:'Dormitorio principal',photo:'dormitorio-principal',description:'La unidad interior está sobre la ventana que da al patio.'},
  armarioPrincipal:{name:'Armario con espejo',room:'Dormitorio principal',photo:'armario-principal',description:'El espejo ocupa el centro del armario blanco, con molduras y tiradores metálicos.'},
  camaSecundaria:{name:'Cama y mesitas',room:'Segundo dormitorio',photo:'dormitorio-segundo',description:'La cama tiene un cabecero beige y mesitas a ambos lados en blanco y tonos de madera.'},
  armarioSecundario:{name:'Armario de dos puertas',room:'Segundo dormitorio',photo:'armario-segundo',description:'Armario blanco de dos puertas con tiradores dorados.'}
};
const $=id=>document.getElementById(id);
const realUrl=id=>'./assets/'+id+'.webp';
const url=id=>'./assets/wide/'+id+'.webp';
const state={mode:'home',node:CONFIG_PISO.portada,history:[],seen:new Set(),token:0,active:$('photoA'),busy:false,pan:0,planned:[],stop:false};
const cache=new Map();
let activeDialog=null;
/* Precarga solo la imagen inicial y las vistas adyacentes. El resto se carga bajo demanda. */
function loadPhoto(id){
  if(cache.has(id))return cache.get(id);
  const promise=new Promise((resolve,reject)=>{
    const image=new Image();image.decoding='async';
    image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('No se pudo cargar '+id));
    image.src=url(id);
  }).catch(err=>{cache.delete(id);throw err;});
  cache.set(id,promise);return promise;
}
function preloadNearby(id){
  const n=nodes[id];if(!n)return;
  const ids=new Set([n.next,...(n.links||[]).map(l=>l.to)]);
  const run=()=>{for(const other of ids)if(other&&other!==id)loadPhoto(other).catch(()=>{});};
  if('requestIdleCallback' in window)window.requestIdleCallback(run,{timeout:850});else setTimeout(run,70);
}
let noticeTimer;
function announce(text){$('announce').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('announce').textContent='',2600);}
function button(text,className,handler){const b=document.createElement('button');b.type='button';b.className=className;b.textContent=text;b.addEventListener('click',handler);return b;}
function switchMode(mode){
  state.mode=mode;document.body.dataset.mode=mode;$('intro').hidden=mode!=='home';$('tour').hidden=mode!=='tour';
  $('navExplore').setAttribute('aria-current',mode==='tour'?'page':'false');$('markers').hidden=mode!=='tour';
}
function roomById(id){return CONFIG_PISO.rooms.find(r=>r.id===id);}
function viewsFor(room){return Object.keys(nodes).filter(id=>nodes[id].room===room);}
function currentRoom(){return nodes[state.node].room;}
function showRoom(id){const r=roomById(id);if(r){closeDialog();if(state.mode==='home')switchMode('tour');travelTo(r.target);}}
const mapID={patio:'patio','patio-ext':'patio',entrada:'entrada',salon:'salon',cocina:'cocina',bano:'bano',dorm1:'principal',dorm2:'segundo','salon-ext':'salon'};
const MAP_BOUNDS={xmin:0,xmax:12.9,zmin:-3.45,zmax:7.65};
const mapX=x=>((x-MAP_BOUNDS.xmin)/(MAP_BOUNDS.xmax-MAP_BOUNDS.xmin))*100;
const mapY=z=>((z-MAP_BOUNDS.zmin)/(MAP_BOUNDS.zmax-MAP_BOUNDS.zmin))*100;
function drawPlan(canvas){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,px=x=>mapX(x)*w/100,py=z=>mapY(z)*h/100;
 ctx.clearRect(0,0,w,h);
 for(const r of PLANO.estancias){const [x,z,x2,z2]=r.rect;ctx.fillStyle=r.exterior?'#8fbd8b38':r.zona?'#c2af8240':'#bcb09a26';ctx.fillRect(px(x),py(z),px(x2)-px(x),py(z2)-py(z));}
 ctx.lineWidth=4;ctx.lineCap='square';
 for(const m of PLANO.muros){const [x,z]=m.a,[x2,z2]=m.b,len=Math.hypot(x2-x,z2-z);
  const draw=(a,b,color='#d1c5af')=>{if(b<=a)return;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(px(x+(x2-x)*a/len),py(z+(z2-z)*a/len));ctx.lineTo(px(x+(x2-x)*b/len),py(z+(z2-z)*b/len));ctx.stroke();};
  let pos=0;for(const opening of (m.huecos||[]).slice().sort((a,b)=>a.desde-b.desde)){draw(pos,opening.desde);if(['ventana','vidriera','cerrada'].includes(opening.tipo))draw(opening.desde,opening.hasta,'#7faaa9');pos=opening.hasta;}draw(pos,len);
 }
}
function createMaps(){
 for(const id of ['mapSmall','mapLarge']){
  const container=$(id);container.replaceChildren();const canvas=document.createElement('canvas');canvas.width=645;canvas.height=555;canvas.className='map-canvas';canvas.setAttribute('aria-hidden','true');container.append(canvas);drawPlan(canvas);
  for(const r of PLANO.estancias){
   const room=mapID[r.id],info=roomById(room);let [x,z,x2,z2]=r.rect;
   if(r.id==='salon')x2=4.35; // cocina es una zona abierta incluida dentro del salón
   const b=button(r.aux?'':info.short,'map-cell',()=>showRoom(room));b.dataset.room=room;b.style.cssText='left:'+mapX(x)+'%;top:'+mapY(z)+'%;width:'+(mapX(x2)-mapX(x))+'%;height:'+(mapY(z2)-mapY(z))+'%';b.setAttribute('aria-label','Ir a '+info.nombre);container.append(b);
  }
  const pin=document.createElement('div');pin.className='map-pin';pin.setAttribute('aria-hidden','true');container.append(pin);
 }
 $('roomNav').replaceChildren();
 for(const r of CONFIG_PISO.rooms){const b=button(r.nombre,'room-button',()=>showRoom(r.id));b.dataset.room=r.id;const a=document.createElement('span');a.textContent='↗';a.setAttribute('aria-hidden','true');b.append(a);$('roomNav').append(b);}
}
function markRoom(room,node=state.node){
 for(const b of document.querySelectorAll('[data-room]')){const active=b.dataset.room===room;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');}
 const n=nodes[node];if(n)for(const pin of document.querySelectorAll('.map-pin')){pin.style.left=mapX(n.xy[0])+'%';pin.style.top=mapY(n.xy[1])+'%';pin.style.setProperty('--yaw',n.yaw+'deg');}
}
function markerLink(l){
  const b=button('','waypoint',()=>navigate(l.to));b.dataset.x=l.x;b.dataset.y=l.y;b.style.left=l.x+'%';b.style.setProperty('--pos-y',l.y+'%');b.setAttribute('aria-label',l.label);
  const arrow=document.createElement('span');arrow.className='arrow';arrow.textContent=l.dir||'↑';arrow.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent=l.label;b.append(arrow,label);return b;
}
function markerInfo(h){const item=inventory[h.item];const b=button('i','hotspot',()=>openDetail(h.item));b.dataset.x=h.x;b.dataset.y=h.y;b.style.left=h.x+'%';b.style.top=h.y+'%';b.dataset.label=item.name;b.setAttribute('aria-label','Ver detalle: '+item.name);return b;}
// Recorrido recomendado. El visitante puede elegir otro camino en cualquier cruce.
function nextView(id){
 if(state.planned.length)return state.planned[0];
 const visited=room=>[...state.seen].some(v=>nodes[v].room===room);
 if(id==='cocina'&&!visited('patio'))return 'acceso-patio';
 if(id==='acceso-patio')return visited('patio')?'cocina':'patio';
 if(id==='patio')return state.seen.has('patio-jardin')?'acceso-patio':'patio-jardin';
 if(id==='distribuidor')return !visited('bano')?'bano':!visited('principal')?'dormitorio-principal':'cocina';
 if(id==='cocina'&&visited('bano')&&visited('principal'))return 'comedor';
 if(id==='comedor'&&visited('bano')&&visited('principal'))return !visited('patio')?'acceso-patio':visited('segundo')?null:'entrada-segundo';
 if(id==='entrada-segundo'&&state.seen.has('dormitorio-segundo'))return 'comedor';
 return nodes[id].next;
}
function renderTour(){
 state.seen.add(state.node);const n=nodes[state.node],room=roomById(n.room),target=nextView(state.node);
 $('roomLabel').textContent=room.nombre;$('viewTitle').textContent=n.title;$('viewDescription').textContent=n.description;
 $('viewCounter').textContent=state.node==='distribuidor'?'Distribuidor':room.nombre;
 $('leftAngle').disabled=false;$('rightAngle').disabled=false;$('angleText').textContent='Mirar a los lados';
 $('backButton').disabled=state.history.length===0;$('nextButton').disabled=!target;
 $('nextButton').replaceChildren(document.createTextNode(target?'Seguir · '+roomById(nodes[target].room).short:'Recorrido completo'));
 const span=document.createElement('span');span.textContent='→';span.setAttribute('aria-hidden','true');$('nextButton').append(span);
 $('viewInfo').textContent=room.id==='patio'?'Vuelve a la cocina por la puerta de cristal.':'Elige un punto en la imagen o una estancia en el plano.';
 const markers=$('markers');markers.replaceChildren();
 for(const l of n.links||[])markers.append(markerLink(l));
 for(const h of n.hotspots||[])markers.append(markerInfo(h));
 document.body.dataset.location=room.id;markRoom(n.room);markers.hidden=state.mode!=='tour';positionMarkers();
}
// Búsqueda en el grafo: incluso desde el plano, la cámara atraviesa las estancias adyacentes.
function findPath(from,to){
 if(from===to)return [];
 const q=[[from]],seen=new Set([from]);
 while(q.length){const path=q.shift(),last=path.at(-1);for(const l of nodes[last].links||[]){if(seen.has(l.to))continue;const p=[...path,l.to];if(l.to===to)return p.slice(1);seen.add(l.to);q.push(p);}}
 return [];
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const waitFrame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
function setMoving(m){state.busy=m;document.body.dataset.moving=String(m);$('motionProgress').hidden=!m;$('markers').hidden=m||state.mode!=='tour';$('nextButton').disabled=m;$('backButton').disabled=m||state.history.length===0;}
function motionKind(from,to){
 const link=nodes[from].links.find(l=>l.to===to);
 if(!link)return {type:'forward',x:50,y:55};
 const type=link.dir==='←'?'left':link.dir==='→'?'right':link.dir==='↓'?'back':'forward';
 return {type,x:link.x,y:link.y};
}
// Dos planos fotográficos, movimiento de cámara y transición continua.
// El punto de fuga de salida determina la dirección y el centro de zoom.
// No se usa un vídeo ni se generan geometrías en tiempo real.
async function moveOne(id,{back=false,home=false,through=false}={}){
 if(!nodes[id])return false;
 const old=state.node;if(old===id)return true;
 const previous=state.active,next=previous===$('photoA')?$('photoB'):$('photoA');
 try{
  await loadPhoto(id);
  next.hidden=false;next.classList.remove('active');next.style.cssText='opacity:0;z-index:1;transform:scale(1.035)';
  next.src=url(id);next.alt='Vista recreada · '+roomById(nodes[id].room).nombre;
  try{await next.decode()}catch(e){if(!next.complete||!next.naturalWidth)throw e}
  await waitFrame();
  const moveStart=nodes[old].xy,moveEnd=nodes[id].xy;
  const indicator=raw=>{
   $('motionProgress').style.setProperty('--travel-progress',raw);
   for(const pin of document.querySelectorAll('.map-pin')){
    pin.style.transition='none';pin.style.left=mapX(moveStart[0]+(moveEnd[0]-moveStart[0])*raw)+'%';pin.style.top=mapY(moveStart[1]+(moveEnd[1]-moveStart[1])*raw)+'%';
   }
  };
  const rendered=window.SantaCamera&&await window.SantaCamera.move(old,id,previous,next,{reduced:reduced.matches,pan:state.pan,through,onProgress:indicator});
  // En navegadores sin Canvas o con movimiento reducido, rebajar a una
  // transición breve; preserva accesibilidad sin bloquear el recorrido.
  if(!rendered){next.style.opacity='1';await waitFrame();}
  markRoom(nodes[id].room,id);
  previous.classList.remove('active');previous.style.cssText='opacity:0';previous.hidden=true;previous.alt='';
  next.classList.add('active');next.style.cssText='opacity:1;z-index:0;transform:scale('+(id==='puerta'||id==='puerta-abierta'?1:1.11)+')';state.active=next;state.pan=0;
  window.SantaCamera?.hide();
  if(back){if(state.history.at(-1)===id)state.history.pop();}
  else if(!home){state.history.push(old);if(state.history.length>150)state.history.shift();}
  if(home)state.history.length=0;
  state.node=id;state.seen.add(id);if(state.mode==='tour')renderTour();preloadNearby(id);return true;
 }catch(e){window.SantaCamera?.hide();next.hidden=true;previous.hidden=false;previous.classList.add('active');previous.style.cssText='opacity:1;transform:scale(1.11)';announce('No se pudo cargar esta vista. Inténtalo otra vez.');return false;}
}
async function travelTo(target,{back=false,home=false,enter=false,direct=false}={}){
 if(state.busy||!nodes[target])return false;
 if(enter)switchMode('tour');
 const path=direct?[target]:findPath(state.node,target);
 if(!path.length){if(state.mode==='tour')renderTour();return state.node===target;}
 state.planned=path.slice();setMoving(true);
 try{
  // Prefetch de los próximos pasos, no de todo el inmueble.
  for(const id of path.slice(0,3))loadPhoto(id).catch(()=>{});
  for(const id of path){state.planned.shift();if(!await moveOne(id,{back,home,through:path.length>1}))break;
   setMoving(true);if(state.planned[1])loadPhoto(state.planned[1]).catch(()=>{});
  }
  return state.node===target;
 }finally{state.planned=[];setMoving(false);if(state.mode==='tour')renderTour();}
}
function navigate(id){return travelTo(id);}
async function start(){
 if(state.busy)return;closeDialog();state.history.length=0;state.seen.clear();
 // La visita comienza con la apertura de la puerta, sin interfaz sobre el movimiento.
 document.body.dataset.opening='true';$('openingStatus').hidden=false;
 switchMode('tour');
 try{
   const ok=await travelTo(CONFIG_PISO.inicio,{home:true});
   if(!ok)switchMode('home');
   state.history.length=0;state.seen.clear();
   if(ok)renderTour();
 }finally{document.body.dataset.opening='false';$('openingStatus').hidden=true;}
}
async function goHome(){
 if(state.busy)return;closeDialog();document.body.dataset.opening='true';switchMode('home');
 try{await travelTo(CONFIG_PISO.portada,{direct:true,home:true});}finally{document.body.dataset.opening='false';}
}
function goBack(){if(state.busy)return;const id=state.history.at(-1);if(id)travelTo(id,{back:true});}
function goNext(){if(state.busy)return;const target=nextView(state.node);if(target)travelTo(target);}
function positionMarkers(){
 const w=innerWidth,h=innerHeight,imgW=Math.max(w,h*16/9),imgH=Math.max(h,w*9/16);
 const compact=compactView.matches;
 const placed=[];
 const bottom=compact?$('tour').getBoundingClientRect().bottom-106:$('angleNav').getBoundingClientRect().top-30;
 const top=h<=650&&w>h?122:170;
 for(const mark of $('markers').children){
  const x=w/2+((Number(mark.dataset.x)-50)/100*imgW*1.11)+state.pan/100*imgW,y=h/2+(Number(mark.dataset.y)-50)/100*imgH*1.11;
  const isHot=mark.classList.contains('hotspot'),margin=isHot?20:Math.min(100,w*.27);
  mark.hidden=isHot&&(x<margin||x>w-margin||y<105||y>h-100);
  const cx=Math.max(margin,Math.min(w-margin,x));
  mark.style.left=cx/w*100+'%';
  if(isHot){mark.style.top=y/h*100+'%';continue;}
  let cy=Math.max(145,Math.min(bottom,y));
  if(compact){
    const half=mark.offsetWidth/2;
    const near=placed.filter(p=>Math.abs(p.x-cx)<p.half+half+6);
    // Escalonar los destinos que coinciden al recortar la panorámica.
    const options=[Math.max(top,cy),top,bottom,...near.flatMap(p=>[p.y-48,p.y+48])];
    cy=options.filter(v=>v>=top&&v<=bottom&&near.every(p=>Math.abs(v-p.y)>=48))
      .sort((a,b)=>Math.abs(a-cy)-Math.abs(b-cy))[0]??cy;
    placed.push({x:cx,y:cy,half});
  }
  mark.style.setProperty('--pos-y',cy/h*100+'%');
 }
}
window.addEventListener('resize',()=>{if(state.mode==='tour')positionMarkers()});
function maxPan(){const imgW=Math.max(innerWidth,innerHeight*16/9);return Math.max(4.3,Math.min(48,(imgW*1.11-innerWidth)/2/imgW*100));}
function panTo(v,smooth=true){if(state.mode!=='tour'||state.busy||state.node.startsWith('puerta'))return;const max=maxPan();state.pan=Math.max(-max,Math.min(max,v));state.active.style.transition=smooth?'transform .38s cubic-bezier(.2,.7,.2,1)':'none';state.active.style.transform='translate3d('+state.pan+'%,0,0) scale(1.11)';positionMarkers();}
function changeAngle(direction){panTo(state.pan-direction*Math.max(2.7,maxPan()*.42));}
/* Ventanas de inspección y solicitud de visita. */
function openDialog(id){if(activeDialog)closeDialog();const dialog=$(id);if(!dialog.open){dialog.showModal();activeDialog=dialog;}}
function closeDialog(){if(activeDialog?.open)activeDialog.close();activeDialog=null;}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('close',()=>{if(activeDialog===dialog)activeDialog=null;});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});
}
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>closeDialog();
function openDetail(id){const item=inventory[id];if(!item)return;$('detailRoom').textContent=item.room;$('detailTitle').textContent=item.name;$('detailText').textContent=item.description;$('detailImage').src=realUrl(item.photo);$('detailImage').alt=item.name+' — imagen real';openDialog('detailDialog');}
function createInventory(){
  const container=$('inventoryGrid');for(const [id,item] of Object.entries(inventory)){
    const b=button('','inventory-item',()=>openDetail(id)),img=document.createElement('img'),label=document.createElement('span'),small=document.createElement('small');
    // La URL se asigna al abrir equipamiento, no durante la carga de inicio.
    img.dataset.src=realUrl(item.photo);img.alt=item.name;img.loading='lazy';img.decoding='async';label.textContent=item.name;small.textContent=item.room;label.append(small);b.append(img,label);container.append(b);
  }
}
function openInventory(){for(const img of $('inventoryGrid').querySelectorAll('img[data-src]'))if(!img.src)img.src=img.dataset.src;openDialog('inventoryDialog');}
function openMap(){markRoom(state.mode==='tour'?currentRoom():'salon');openDialog('mapDialog');}
$('startButton').onclick=start;$('doorButton').onclick=start;$('groundButton').onclick=start;$('homeButton').onclick=goHome;$('navExplore').onclick=()=>state.mode==='home'?start():closeDialog();$('navMap').onclick=openMap;$('layoutButton').onclick=openMap;$('expandMap').onclick=openMap;$('navInventory').onclick=openInventory;$('backButton').onclick=goBack;$('nextButton').onclick=goNext;$('leftAngle').onclick=()=>changeAngle(-1);$('rightAngle').onclick=()=>changeAngle(1);
window.addEventListener('keydown',e=>{if(activeDialog||state.mode!=='tour'||['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;const key=e.key.toLowerCase();if(['arrowup','w','arrowdown','s','arrowleft','a','arrowright','d'].includes(key))e.preventDefault();if(key==='arrowup'||key==='w')goNext();if(key==='arrowdown'||key==='s')goBack();if(key==='arrowleft'||key==='a')changeAngle(-1);if(key==='arrowright'||key==='d')changeAngle(1);});
// Desplazamiento horizontal limitado al encuadre; gesto vertical para avanzar.
let pointerStart=null;
$('photoFrame').addEventListener('pointerdown',e=>{if(state.mode==='tour'&&!state.busy&&!e.target.closest('button')){pointerStart={x:e.clientX,y:e.clientY,id:e.pointerId,pan:state.pan};$('photoFrame').setPointerCapture(e.pointerId);}});
$('photoFrame').addEventListener('pointermove',e=>{if(pointerStart&&e.pointerId===pointerStart.id){const dx=e.clientX-pointerStart.x,dy=e.clientY-pointerStart.y;if(Math.abs(dx)>Math.abs(dy))panTo(pointerStart.pan+dx/Math.max(innerWidth,innerHeight*16/9)*100,false);}});
window.addEventListener('pointerup',e=>{if(!pointerStart||e.pointerId!==pointerStart.id)return;const start=pointerStart;pointerStart=null;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.abs(dy)>58&&Math.abs(dy)>Math.abs(dx)*1.3){if(dy<0)goNext();else goBack();}});
window.addEventListener('pointercancel',()=>pointerStart=null);
let wheelSum=0,wheelTimer;
window.addEventListener('wheel',e=>{if(activeDialog||state.mode!=='tour')return;e.preventDefault();if(state.busy)return;wheelSum+=e.deltaY;clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>wheelSum=0,170);if(Math.abs(wheelSum)>55){const n=wheelSum;wheelSum=0;if(n>0)goNext();else goBack();}},{passive:false});
createMaps();createInventory();switchMode('home');
const compactView=matchMedia('(max-width: 1024px), (max-height: 650px), (pointer: coarse) and (max-width: 1400px)');
function adaptRoomMenu(){
  if(activeDialog===$('roomsDialog'))closeDialog();
  const host=compactView.matches?$('roomsDialog'):document.querySelector('.tour-left');
  host.append($('roomNav'));
}
$('roomsButton').onclick=()=>{
  $('roomSummary').textContent=nodes[state.node].description;
  openDialog('roomsDialog');
};
compactView.addEventListener('change',adaptRoomMenu);
adaptRoomMenu();
if('requestIdleCallback' in window)requestIdleCallback(()=>Promise.all([loadPhoto('puerta-abierta'),loadPhoto(CONFIG_PISO.inicio)]).catch(()=>{}),{timeout:1200});else setTimeout(()=>Promise.all([loadPhoto('puerta-abierta'),loadPhoto(CONFIG_PISO.inicio)]).catch(()=>{}),150);
window.SANTA_TERESA={config:CONFIG_PISO,nodes,inventory,state,navigate,findPath,plano:PLANO}; // Diagnóstico y futura configuración.
