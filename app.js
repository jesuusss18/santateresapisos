/*
 * PISOS SANTA TERESA — recorrido fotográfico interactivo.
 *
 * Cada vista es un fotograma REAL e independiente, optimizado a WebP.
 * No hay vídeo, reproducción automática, WebGL, modelos 3D ni dependencias.
 * Las conexiones se crean como un pequeño grafo que refleja la vivienda.
 * El visitante decide dónde ir: nunca se reproduce una secuencia automática.
 *
 * Para añadir el piso 1: definir sus habitaciones y nodos, sus fotografías
 * reales y un selector de planta habilitado cuando esté disponible.
 */
'use strict';
const CONFIG_PISO = {
  nombre:'Pisos Santa Teresa',
  planta:'baja',
  plantas:[{id:'baja',nombre:'Planta baja',disponible:true},{id:'primera',nombre:'Primera planta',disponible:false}],
  contacto:{email:'',endpoint:''}, // Completar antes de publicar un formulario de envío real.
  rooms:[
    {id:'entrada',nombre:'Recibidor',short:'Entrada',target:'entrada'},
    {id:'salon',nombre:'Salón y comedor',short:'Salón',target:'salon'},
    {id:'cocina',nombre:'Cocina',short:'Cocina',target:'cocina'},
    {id:'bano',nombre:'Baño',short:'Baño',target:'bano'},
    {id:'principal',nombre:'Dormitorio principal',short:'Dorm. principal',target:'dormitorio-principal'},
    {id:'segundo',nombre:'Segundo dormitorio',short:'Dorm. 2',target:'dormitorio-segundo'}
  ],
  portada:'salon',
  inicio:'entrada'
};
const nodes = {
  entrada:{
    room:'entrada',title:'Bienvenido a casa.',description:'Una primera mirada al salón desde el acceso de la vivienda.',alt:'Entrada real del piso, mirando al salón.',next:'salon',
    links:[{to:'salon',label:'Entrar al salón',x:52,y:78,dir:'↑'}]
  },
  salon:{
    room:'salon',title:'Un hogar para disfrutar.',description:'Salón y comedor conectados en un ambiente abierto, con suelo de tonos madera y mobiliario claro.',alt:'Salón real, con sofá chaise longue, mueble de televisión y comedor al fondo.',next:'sofa',
    links:[{to:'comedor',label:'Ir al comedor',x:58,y:49,dir:'↑'},{to:'sofa',label:'Mirar el salón',x:72,y:75,dir:'↗'}],
    hotspots:[{item:'tv',x:22,y:57}]
  },
  sofa:{
    room:'salon',title:'Tu momento de descanso.',description:'El sofá chaise longue y la mesa de centro conforman una zona de estar cómoda y luminosa.',alt:'Sofá chaise longue real, mesa de centro y comedor tras el sofá.',next:'comedor',
    links:[{to:'comedor',label:'Ir al comedor',x:27,y:51,dir:'↑'},{to:'cocina',label:'Girar a la cocina',x:73,y:42,dir:'→'}],
    hotspots:[{item:'sofa',x:71,y:70},{item:'mesa',x:25,y:74}]
  },
  comedor:{
    room:'salon',title:'Compartir el día a día.',description:'Una mesa de comedor de vidrio con sillas claras junto al salón y la cocina.',alt:'Comedor real, mesa de centro y entrada del segundo dormitorio al fondo.',next:'cocina',
    links:[{to:'entrada-segundo',label:'Segundo dormitorio',x:52,y:43,dir:'↑'},{to:'cocina',label:'Ir a la cocina',x:75,y:65,dir:'→'}],
    hotspots:[{item:'comedor',x:28,y:55}]
  },
  cocina:{
    room:'cocina',title:'Una cocina para vivirla.',description:'Muebles blancos, encimera de apariencia granítica y electrodomésticos integrados, tal y como se aprecian en el piso.',alt:'Cocina real abierta con campana, encimera gris, microondas, horno y frigorífico.',next:'distribuidor',
    links:[{to:'distribuidor',label:'Pasar la cocina',x:74,y:80,dir:'↗'},{to:'cocina-luz',label:'Mirar hacia la ventana',x:29,y:47,dir:'←'}],
    hotspots:[{item:'placa',x:29,y:61},{item:'horno',x:70,y:50},{item:'frigo',x:90,y:38}]
  },
  'cocina-luz':{
    room:'cocina',title:'Luz natural en casa.',description:'La zona de cocina recibe luz a través de la carpintería acristalada junto al salón.',alt:'Cocina real junto a una puerta acristalada con cortina y aire acondicionado.',next:'distribuidor',
    links:[{to:'cocina',label:'Girar a la cocina',x:72,y:63,dir:'→'},{to:'comedor',label:'Volver al comedor',x:34,y:78,dir:'↙'}],
    hotspots:[{item:'aire',x:44,y:14},{item:'fregadero',x:82,y:49}]
  },
  distribuidor:{
    room:'cocina',title:'Elige tu siguiente espacio.',description:'Justo al terminar la cocina, el baño queda a la izquierda y el dormitorio principal enfrente. No hay un pasillo independiente.',alt:'Vista real tras pasar la cocina, con la puerta del dormitorio de frente y el acceso al baño a la izquierda.',next:'bano',
    links:[{to:'bano',label:'Baño',x:25,y:55,dir:'←'},{to:'dormitorio-principal',label:'Dormitorio principal',x:65,y:43,dir:'↑'},{to:'cocina',label:'Volver a la cocina',x:50,y:76,dir:'↓'}]
  },
  bano:{
    room:'bano',title:'Un espacio para cuidarte.',description:'Ducha con mampara de cristal y perfiles negros, lavabo sobre mueble de madera y ventana.',alt:'Baño real con plato de ducha, mampara, inodoro y lavabo.',next:'ducha',
    links:[{to:'ducha',label:'Ver la ducha',x:38,y:36,dir:'↑'},{to:'lavabo',label:'Mirar el lavabo',x:76,y:72,dir:'→'}],
    hotspots:[{item:'ducha',x:39,y:52},{item:'lavabo',x:79,y:43}]
  },
  ducha:{
    room:'bano',title:'Cada detalle cuenta.',description:'Mampara transparente, perfilería negra, ducha superior y ventana con vidrio translúcido.',alt:'Detalle real de la mampara y ducha del cuarto de baño.',next:'lavabo',
    links:[{to:'lavabo',label:'Mirar el lavabo',x:71,y:72,dir:'→'},{to:'bano',label:'Volver a la entrada',x:38,y:82,dir:'↓'}],
    hotspots:[{item:'ducha',x:76,y:45}]
  },
  lavabo:{
    room:'bano',title:'Acabados que marcan la diferencia.',description:'Lavabo blanco con grifería negra y almacenamiento en un mueble de tono madera.',alt:'Detalle real del lavabo, mueble y zona de ducha.',next:'distribuidor',
    links:[{to:'bano',label:'Volver a la vista general',x:36,y:44,dir:'←'},{to:'distribuidor',label:'Salir del baño',x:45,y:79,dir:'↓'}],
    hotspots:[{item:'lavabo',x:73,y:56}]
  },
  'dormitorio-principal':{
    room:'principal',title:'Descansar también es vivir.',description:'Dormitorio principal con cama doble, cortinas verdes, cabecero de fibra y madera y aire acondicionado.',alt:'Dormitorio principal real con cama doble, ventana y cortinas verdes.',next:'cabecero',
    links:[{to:'cabecero',label:'Acercarse a la cama',x:69,y:64,dir:'↑'},{to:'armario-principal',label:'Girar al armario',x:73,y:35,dir:'→'}],
    hotspots:[{item:'camaPrincipal',x:43,y:69},{item:'airePrincipal',x:28,y:13}]
  },
  cabecero:{
    room:'principal',title:'Calma y personalidad.',description:'Los tonos neutros, cojines verdes y cabecero de fibra dan carácter al dormitorio principal.',alt:'Detalle real del cabecero, ropa de cama y cojines.',next:'armario-principal',
    links:[{to:'armario-principal',label:'Ver armario',x:76,y:42,dir:'→'},{to:'dormitorio-principal',label:'Vista general',x:28,y:76,dir:'↓'}],
    hotspots:[{item:'camaPrincipal',x:61,y:56}]
  },
  'armario-principal':{
    room:'principal',title:'Todo en su lugar.',description:'Armario blanco con panel central de espejo y tiradores metálicos.',alt:'Armario real del dormitorio principal con espejo central.',next:'distribuidor',
    links:[{to:'dormitorio-principal',label:'Volver a la cama',x:24,y:61,dir:'←'},{to:'distribuidor',label:'Salir del dormitorio',x:55,y:81,dir:'↓'}],
    hotspots:[{item:'armarioPrincipal',x:55,y:47}]
  },
  'entrada-segundo':{
    room:'segundo',title:'Otro espacio para ti.',description:'Desde la zona de día se accede al segundo dormitorio.',alt:'Puerta abierta del segundo dormitorio visto desde el salón y cocina.',next:'dormitorio-segundo',
    links:[{to:'dormitorio-segundo',label:'Entrar al dormitorio',x:48,y:58,dir:'↑'},{to:'comedor',label:'Volver al salón',x:45,y:82,dir:'↓'}]
  },
  'dormitorio-segundo':{
    room:'segundo',title:'Espacio para hacer tuyo.',description:'Segundo dormitorio con cama, cabecero claro, mesitas y armario blanco.',alt:'Cama y cabecero reales del segundo dormitorio, con colchón a la vista.',next:'armario-segundo',
    links:[{to:'armario-segundo',label:'Mirar al armario',x:75,y:52,dir:'→'},{to:'entrada-segundo',label:'Salir del dormitorio',x:31,y:79,dir:'↓'}],
    hotspots:[{item:'camaSecundaria',x:65,y:68}]
  },
  'armario-segundo':{
    room:'segundo',title:'Espacio y orden.',description:'Armario blanco de dos puertas, con tiradores de tono dorado y ventana con cortinas claras.',alt:'Armario real de dos puertas del segundo dormitorio, junto a la ventana.',next:'entrada-segundo',
    links:[{to:'dormitorio-segundo',label:'Mirar la cama',x:26,y:68,dir:'←'},{to:'entrada-segundo',label:'Volver a la salida',x:69,y:81,dir:'↓'}],
    hotspots:[{item:'armarioSecundario',x:31,y:43}]
  }
};
const inventory = {
  tv:{name:'Televisor y mueble',room:'Salón',photo:'salon',description:'Televisor de pantalla plana sobre mueble de madera. Los cuadros y la decoración se muestran tal como aparecen en la grabación.'},
  sofa:{name:'Sofá chaise longue',room:'Salón',photo:'sofa',description:'Sofá de tapizado claro, con reposacabezas y chaise longue.'},
  mesa:{name:'Mesa de centro',room:'Salón',photo:'comedor',description:'Mesa auxiliar blanca de forma redondeada y patas de madera.'},
  comedor:{name:'Comedor',room:'Salón',photo:'comedor',description:'Mesa de vidrio con estructura de madera y sillas tapizadas en tonos claros.'},
  aire:{name:'Aire acondicionado',room:'Zona de día',photo:'cocina-luz',description:'Unidad interior tipo split visible sobre el hueco acristalado. Potencia y funcionamiento pendientes de confirmar.'},
  placa:{name:'Placa y campana',room:'Cocina',photo:'placa',description:'Placa de superficie negra y campana extractora de acero inoxidable. El tipo exacto de placa no se ha verificado.'},
  fregadero:{name:'Fregadero y encimera',room:'Cocina',photo:'fregadero',description:'Fregadero metálico, grifo alto y encimera de apariencia granítica gris.'},
  horno:{name:'Horno y microondas',room:'Cocina',photo:'electrodomesticos',description:'Horno y microondas integrados en columna. En el vídeo se aprecia la marca Teka en el microondas.'},
  frigo:{name:'Frigorífico combi',room:'Cocina',photo:'frigorifico',description:'Frigorífico con acabado metálico y congelador inferior. La imagen muestra su interior.'},
  lavavajillas:{name:'Lavavajillas integrable',room:'Cocina',photo:'lavavajillas',description:'Lavavajillas bajo la encimera, mostrado abierto en la grabación.'},
  ducha:{name:'Ducha y mampara',room:'Baño',photo:'ducha',description:'Plato de ducha blanco, cristal transparente con perfilería negra y grifería de ducha negra.'},
  lavabo:{name:'Lavabo y mueble',room:'Baño',photo:'lavabo',description:'Lavabo blanco sobre mueble de madera y grifería negra; espejo circular visto en el baño.'},
  camaPrincipal:{name:'Cama y cabecero',room:'Dormitorio principal',photo:'cabecero',description:'Cama doble, cabecero de fibra con tono madera, colcha clara y cojines. Medidas pendientes de confirmar.'},
  airePrincipal:{name:'Aire acondicionado',room:'Dormitorio principal',photo:'dormitorio-principal',description:'Unidad de aire acondicionado sobre la ventana del dormitorio principal.'},
  armarioPrincipal:{name:'Armario con espejo',room:'Dormitorio principal',photo:'armario-principal',description:'Armario blanco con panel central de espejo, molduras y tiradores metálicos.'},
  camaSecundaria:{name:'Cama secundaria',room:'Segundo dormitorio',photo:'dormitorio-segundo',description:'Cama con cabecero beige y colchón a la vista; mesitas laterales en tonos madera y blanco.'},
  armarioSecundario:{name:'Armario de dos puertas',room:'Segundo dormitorio',photo:'armario-segundo',description:'Armario blanco de dos puertas con tiradores de tono dorado.'}
};
const $=id=>document.getElementById(id);
const url=id=>'./assets/'+id+'.webp';
const state={mode:'home',node:CONFIG_PISO.portada,history:[],seen:new Set(),token:0,active:$('photoA'),busy:false};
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
function showRoom(id){const r=roomById(id);if(r){closeDialog();navigate(r.target,{enter:true});}}
function createMaps(){
  for(const id of ['mapSmall','mapLarge']){
    const container=$(id);container.replaceChildren();
    for(const r of CONFIG_PISO.rooms){
      const b=button(r.short,'map-cell',()=>showRoom(r.id));b.dataset.room=r.id;b.setAttribute('aria-label','Ir a '+r.nombre);container.append(b);
    }
  }
  $('roomNav').replaceChildren();
  for(const r of CONFIG_PISO.rooms){
    const b=button(r.nombre,'room-button',()=>showRoom(r.id));b.dataset.room=r.id;const a=document.createElement('span');a.textContent='↗';a.setAttribute('aria-hidden','true');b.append(a);$('roomNav').append(b);
  }
}
function markRoom(room){for(const b of document.querySelectorAll('[data-room]')){const active=b.dataset.room===room;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');}}
function markerLink(l){
  const b=button('','waypoint',()=>navigate(l.to));b.style.left=l.x+'%';b.style.setProperty('--pos-y',l.y+'%');b.setAttribute('aria-label',l.label);
  const arrow=document.createElement('span');arrow.className='arrow';arrow.textContent=l.dir||'↑';arrow.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent=l.label;b.append(arrow,label);return b;
}
function markerInfo(h){const item=inventory[h.item];const b=button('i','hotspot',()=>openDetail(h.item));b.style.left=h.x+'%';b.style.top=h.y+'%';b.dataset.label=item.name;b.setAttribute('aria-label','Ver detalle: '+item.name);return b;}
function nextView(id){
  // La ruta sugerida visita ambas puertas tras la cocina antes de regresar
  // a la zona de día. Las opciones del usuario siguen siendo libres.
  const visited=(room)=>[...state.seen].some(v=>nodes[v].room===room);
  if(id==='distribuidor'){if(!visited('bano'))return 'bano';if(!visited('principal'))return 'dormitorio-principal';return 'cocina';}
  if(id==='cocina'&&visited('bano')&&visited('principal'))return 'cocina-luz';
  if(id==='cocina-luz'&&visited('bano')&&visited('principal'))return 'comedor';
  if(id==='comedor'&&visited('bano')&&visited('principal'))return visited('segundo')?null:'entrada-segundo';
  if(id==='entrada-segundo'&&state.seen.has('dormitorio-segundo'))return 'comedor';
  return nodes[id].next;
}
function renderTour(){
  state.seen.add(state.node);
  const target=nextView(state.node);
  const n=nodes[state.node],room=roomById(n.room),angles=viewsFor(n.room),idx=angles.indexOf(state.node);
  $('roomLabel').textContent=room.nombre;$('viewTitle').textContent=n.title;$('viewDescription').textContent=n.description;
  $('viewCounter').textContent=room.nombre+' · Vista '+(idx+1)+'/'+angles.length;
  $('leftAngle').disabled=angles.length<2;$('rightAngle').disabled=angles.length<2;$('angleText').textContent=angles.length>1?'Cambiar perspectiva · '+(idx+1)+'/'+angles.length:'Vista única';
  $('backButton').disabled=state.history.length===0;$('nextButton').disabled=!target;
  $('nextButton').replaceChildren(document.createTextNode(target?'Ir '+(shortLabel(target).startsWith('el ')?'al '+shortLabel(target).slice(3):'a '+shortLabel(target)):'Recorrido completo'));
  let span=document.createElement('span');span.textContent='→';span.setAttribute('aria-hidden','true');$('nextButton').append(span);
  $('viewInfo').textContent=n===nodes.distribuidor?'Baño a la izquierda · dormitorio enfrente.':'Pulsa un punto de la fotografía o selecciona otra estancia.';
  const markers=$('markers');markers.replaceChildren();
  for(const l of n.links||[])markers.append(markerLink(l));
  for(const h of n.hotspots||[])markers.append(markerInfo(h));
  markRoom(n.room);markers.hidden=state.mode!=='tour';
}
function shortLabel(id){
  const labels={entrada:'la entrada',salon:'el salón',sofa:'el sofá',comedor:'el comedor',cocina:'la cocina','cocina-luz':'la ventana',distribuidor:'el acceso',bano:'el baño',ducha:'la ducha',lavabo:'el lavabo','dormitorio-principal':'el dormitorio',cabecero:'la cama','armario-principal':'el armario','entrada-segundo':'el segundo dormitorio','dormitorio-segundo':'el dormitorio','armario-segundo':'el armario'};
  return labels[id]||roomById(nodes[id].room).short;
}
/* Doble imagen: la vista anterior permanece visible hasta que la nueva está lista.
   Cada clic cambia UNA fotografía; no existe interpolación de fotogramas. */
async function navigate(id,{enter=false,back=false,angle=0,home=false}={}){
  if(!nodes[id])return false;
  const token=++state.token,old=state.node;
  if(enter)switchMode('tour');if(home)switchMode('home');
  if(id===old&&!state.busy){if(state.mode==='tour')renderTour();return true;}
  state.busy=true;$('markers').hidden=true;
  const timer=setTimeout(()=>{if(token===state.token)$('photoLoading').hidden=false;},160);
  try{
    await loadPhoto(id);
    if(token!==state.token)return false;
    const previous=state.active,next=previous===$('photoA')?$('photoB'):$('photoA');
    next.hidden=false;next.classList.remove('active','arrive-left','arrive-right');
    if(angle)next.classList.add(angle<0?'arrive-left':'arrive-right');
    next.src=url(id);next.alt=nodes[id].alt;
    try{if(next.decode)await next.decode();}catch(e){if(!next.complete||!next.naturalWidth)throw e;}
    if(token!==state.token)return false;
    // Espera al siguiente repintado para activar una transición de imagen CSS.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(token!==state.token)return false;
    $('photoFrame').style.backgroundImage='url("'+url(old)+'")';
    state.active=next;next.classList.add('active');previous.classList.remove('active');
    previous.alt='';setTimeout(()=>{if(previous!==state.active){previous.hidden=true;previous.classList.remove('arrive-left','arrive-right');}},370);
    $('backdrop').style.backgroundImage='url("'+url(id)+'")';
    if(back){if(state.history.at(-1)===id)state.history.pop();}
    else if(!home&&old!==id){state.history.push(old);if(state.history.length>100)state.history.shift();}
    if(home)state.history.length=0;
    state.node=id;
    if(state.mode==='tour'){state.seen.add(id);renderTour();}else $('markers').hidden=true;
    preloadNearby(id);return true;
  }catch(e){if(token===state.token){announce('No se pudo cargar esta vista. Inténtalo otra vez.');$('markers').hidden=state.mode!=='tour';}return false;}
  finally{clearTimeout(timer);if(token===state.token){state.busy=false;$('photoLoading').hidden=true;}}
}
function start(){closeDialog();state.history.length=0;state.seen.clear();switchMode('tour');navigate(CONFIG_PISO.inicio,{enter:true}).then(ok=>{if(ok&&state.node===CONFIG_PISO.inicio){state.history.length=0;renderTour();}});}
function goHome(){closeDialog();switchMode('home');navigate(CONFIG_PISO.portada,{home:true});}
function goBack(){if(state.busy)return;const id=state.history.at(-1);if(id)navigate(id,{back:true,angle:-1});}
function goNext(){const target=nextView(state.node);if(!state.busy&&target)navigate(target);}
function changeAngle(direction){
 if(state.mode!=='tour'||state.busy)return;const arr=viewsFor(currentRoom());if(arr.length<2)return;const i=(arr.indexOf(state.node)+direction+arr.length)%arr.length;navigate(arr[i],{angle:direction});
}
/* Ventanas de inspección y solicitud de visita. */
function openDialog(id){if(activeDialog)closeDialog();const dialog=$(id);if(!dialog.open){dialog.showModal();activeDialog=dialog;}}
function closeDialog(){if(activeDialog?.open)activeDialog.close();activeDialog=null;}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('close',()=>{if(activeDialog===dialog)activeDialog=null;});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});
}
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>closeDialog();
function openDetail(id){const item=inventory[id];if(!item)return;$('detailRoom').textContent=item.room;$('detailTitle').textContent=item.name;$('detailText').textContent=item.description;$('detailImage').src=url(item.photo);$('detailImage').alt=item.name+' — imagen real';openDialog('detailDialog');}
function createInventory(){
  const container=$('inventoryGrid');for(const [id,item] of Object.entries(inventory)){
    const b=button('','inventory-item',()=>openDetail(id)),img=document.createElement('img'),label=document.createElement('span'),small=document.createElement('small');
    // La URL se asigna al abrir equipamiento, no durante la carga de inicio.
    img.dataset.src=url(item.photo);img.alt=item.name;img.loading='lazy';img.decoding='async';label.textContent=item.name;small.textContent=item.room;label.append(small);b.append(img,label);container.append(b);
  }
}
function openInventory(){for(const img of $('inventoryGrid').querySelectorAll('img[data-src]'))if(!img.src)img.src=img.dataset.src;openDialog('inventoryDialog');}
function openMap(){markRoom(state.mode==='tour'?currentRoom():'salon');openDialog('mapDialog');}
function askVisit(){const c=CONFIG_PISO.contacto;$('formStatus').textContent=c.email||c.endpoint?'':'El contacto todavía no está configurado. Puedes copiar tu solicitud para enviarla al arrendador.';$('sendVisit').textContent=c.endpoint?'Enviar solicitud ↗':c.email?'Abrir correo ↗':'Copiar solicitud';openDialog('visitDialog');}
$('visitForm').addEventListener('submit',async e=>{
  e.preventDefault();const c=CONFIG_PISO.contacto,data={nombre:$('name').value.trim(),email:$('email').value.trim(),mensaje:$('message').value.trim(),piso:CONFIG_PISO.nombre,planta:'baja'};
  const body=data.mensaje+'\n\n'+data.nombre+'\n'+data.email;
  if(c.endpoint){try{$('sendVisit').disabled=true;const res=await fetch(c.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!res.ok)throw Error();$('formStatus').textContent='Solicitud enviada.';}catch{$('formStatus').textContent='No se pudo enviar. Vuelve a intentarlo.';}finally{$('sendVisit').disabled=false;}}
  else if(c.email){location.href='mailto:'+c.email+'?subject='+encodeURIComponent('Solicitud de visita · Santa Teresa')+'&body='+encodeURIComponent(body);$('formStatus').textContent='Completa el envío en tu aplicación de correo.';}
  else{try{await navigator.clipboard.writeText(body);$('formStatus').textContent='Solicitud copiada. Envíala al responsable del alquiler.';}catch{$('formStatus').textContent='Copia manualmente el texto del formulario.';}}
});
$('startButton').onclick=start;$('groundButton').onclick=start;$('homeButton').onclick=goHome;$('navExplore').onclick=()=>state.mode==='home'?start():closeDialog();$('navMap').onclick=openMap;$('layoutButton').onclick=openMap;$('expandMap').onclick=openMap;$('navInventory').onclick=openInventory;$('visitButton').onclick=askVisit;$('backButton').onclick=goBack;$('nextButton').onclick=goNext;$('leftAngle').onclick=()=>changeAngle(-1);$('rightAngle').onclick=()=>changeAngle(1);
window.addEventListener('keydown',e=>{if(activeDialog||state.mode!=='tour'||['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;const key=e.key.toLowerCase();if(['arrowup','w','arrowdown','s','arrowleft','a','arrowright','d'].includes(key))e.preventDefault();if(key==='arrowup'||key==='w')goNext();if(key==='arrowdown'||key==='s')goBack();if(key==='arrowleft'||key==='a')changeAngle(-1);if(key==='arrowright'||key==='d')changeAngle(1);});
// Gesto de arrastre solo para cambiar ángulo, no simula un giro continuo 360°.
let pointerStart=null;
$('photoFrame').addEventListener('pointerdown',e=>{if(state.mode==='tour'&&!e.target.closest('button'))pointerStart={x:e.clientX,y:e.clientY,id:e.pointerId};});
window.addEventListener('pointerup',e=>{if(!pointerStart||e.pointerId!==pointerStart.id)return;const start=pointerStart;pointerStart=null;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)changeAngle(dx<0?1:-1);});
window.addEventListener('pointercancel',()=>pointerStart=null);
createMaps();createInventory();switchMode('home');
if('requestIdleCallback' in window)requestIdleCallback(()=>loadPhoto(CONFIG_PISO.inicio).catch(()=>{}),{timeout:1200});else setTimeout(()=>loadPhoto(CONFIG_PISO.inicio).catch(()=>{}),150);
window.SANTA_TERESA={config:CONFIG_PISO,nodes,inventory,state,navigate}; // Diagnóstico y futura configuración.
