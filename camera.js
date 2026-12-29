/*
 * Santa Teresa — cámara fotográfica, sin motor 3D.
 *
 * Las vistas panorámicas se dibujan como planos 2D. Para las conexiones con
 * geometría común, se interpolan el tamaño y el desplazamiento de la cámara;
 * para los giros se desplaza el encuadre por una banda de imágenes solapadas;
 * para los umbrales, el recorte de la puerta crece hasta ocupar la pantalla.
 * El sentido inverso utiliza el mismo movimiento en orden inverso.
 *
 * No hay vídeo, vídeo generado, secuencia de metraje ni librerías externas.
 * Se renderiza únicamente durante la navegación y se vuelve al WebP estático.
 */
(() => {
  'use strict';
  const connections = {
    // Correspondencias aproximadas entre encuadres generados. No son mediciones.
    'puerta|puerta-abierta': {type:'door',rect:[.36,.084,.279,.899],ms:2000},
    'puerta-abierta|entrada': {type:'portal',rect:[.361,.091,.277,.88],doorApproach:true,ms:1700},
    'entrada|salon': {type:'dolly', scale:1.10, x:-.04, y:-.045, focus:[.52,.55], ms:1250},
    'salon|sofa': {type:'dolly', scale:1.22, x:-.17, y:-.07, focus:[.48,.56], ms:1250},
    'sofa|comedor': {type:'dolly', scale:1.24, x:-.14, y:-.06, focus:[.46,.48], ms:1250},
    'comedor|acceso-patio': {type:'turn',shift:.32,ms:1500},
    'cocina|acceso-patio': {type:'turn',shift:.24,direction:'left',ms:1350},
    'acceso-patio|patio': {type:'portal',rect:[.341,.177,.176,.663],ms:1750},
    'patio|patio-jardin': {type:'turn',shift:.53,direction:'left',ms:1500},
    'comedor|cocina': {type:'turn',shift:.59,ms:1450},
    'cocina|distribuidor': {type:'turn',shift:.71,ms:1550},
    'distribuidor|bano': {type:'portal',rect:[.247,.018,.105,.94],ms:1650},
    'distribuidor|dormitorio-principal': {type:'portal',rect:[.438,.085,.195,.84],ms:1650},
    'comedor|entrada-segundo': {type:'portal',rect:[.318,.16,.15,.69],ms:1550},
    'entrada-segundo|dormitorio-segundo': {type:'portal',rect:[.31,.012,.37,.98],ms:1450},
  };
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  const ramp=(t,a,b)=>smooth(clamp((t-a)/(b-a)));
  // Velocidad continua con aceleración/desaceleración corta, sin detenerse en el centro.
  function pace(t){
    const l=.14,normal=1/(1-l);
    if(t<l)return normal*t*t/(2*l);
    if(t>1-l)return 1-normal*(1-t)*(1-t)/(2*l);
    return normal*(t-l/2);
  }
  let layer,mask,ctx,mctx,W,H;
  function prepare(){
    layer=document.getElementById('travelCanvas');
    if(!layer)return false;
    const pixelBudget=matchMedia('(max-width:700px)').matches?960:1280;
    W=pixelBudget;H=Math.round(W*9/16);
    if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H;}
    ctx=layer.getContext('2d',{alpha:false,desynchronized:true});
    if(!ctx)return false;
    if(!mask){mask=document.createElement('canvas');}
    if(mask.width!==W||mask.height!==H){mask.width=W;mask.height=H;}
    mctx=mask.getContext('2d');return !!mctx;
  }
  function full(image,x=0,y=0,s=1,c=ctx){
    c.drawImage(image,x*W,y*H,W*s,H*s);
  }
  function cover(image,dx=0,dy=0,s=1){
    // Solo se usa cuando se necesita fondo: nunca aparecen bordes negros.
    const z=Math.max(s,1+2*Math.max(Math.abs(dx),Math.abs(dy)));
    full(image,(1-z)/2+dx,(1-z)/2+dy,z);
  }
  function dolly(a,b,t,c){
    if(t<.001){full(a);return;}
    if(t>.999){full(b);return;}
    const sc=lerp(1,c.scale,t),tx=c.x*t,ty=c.y*t;
    const ax=clamp(tx,1-sc,0),ay=clamp(ty,1-sc,0);
    // Las dos vistas se proyectan al mismo encuadre intermedio:
    // B se alinea con A mediante escala/traslación de los objetos comunes.
    cover(a);full(a,ax,ay,sc);
    const bs=sc/c.scale,bx=ax-c.x*bs,by=ay-c.y*bs;
    mctx.clearRect(0,0,W,H);full(b,bx,by,bs,mctx);
    // La nueva perspectiva se revela desde el punto de fuga, acompañando el avance.
    // Una banda de 40–90 px suaviza las oclusiones; no se disuelven las fotos completas.
    const [fx,fy]=c.focus,progress=ramp(t,.23,.90),radius=progress*Math.hypot(W,H)*1.05;
    const gradient=mctx.createRadialGradient(fx*W,fy*H,Math.max(0,radius-W*.07),fx*W,fy*H,Math.max(1,radius+W*.045));
    gradient.addColorStop(0,'rgba(0,0,0,1)');gradient.addColorStop(1,'rgba(0,0,0,0)');
    mctx.globalCompositeOperation='destination-in';mctx.fillStyle=gradient;mctx.fillRect(0,0,W,H);mctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=ramp(t,.10,.26);ctx.drawImage(mask,0,0);ctx.globalAlpha=1;
    // Evita una última discontinuidad si el segundo plano tiene áreas fuera
    // de la correspondencia, únicamente en el extremo final.
    if(t>.91){ctx.globalAlpha=ramp(t,.91,1);full(b);ctx.globalAlpha=1;}
  }
  function turn(a,b,t,c){
    if(t<.001){full(a);return;}
    if(t>.999){full(b);return;}
    const d=c.shift,left=c.direction==='left',ax=(left?1:-1)*d*t,bx=(left?-1:1)*d*(1-t);
    // El giro también puede ser hacia la izquierda, conservando el solapamiento.
    full(a,ax,0,1);
    const seam=(left?t:1-t)*W,feather=W*.065;
    mctx.clearRect(0,0,W,H);full(b,bx,0,1,mctx);
    const g=mctx.createLinearGradient(seam-feather,0,seam+feather,0);
    g.addColorStop(0,left?'rgba(0,0,0,1)':'rgba(0,0,0,0)');g.addColorStop(1,left?'rgba(0,0,0,0)':'rgba(0,0,0,1)');
    mctx.globalCompositeOperation='destination-in';mctx.fillStyle=g;mctx.fillRect(0,0,W,H);mctx.globalCompositeOperation='source-over';
    ctx.drawImage(mask,0,0);
    if(left&&ax>0){ctx.save();ctx.beginPath();ctx.rect(0,0,ax*W,H);ctx.clip();full(b,bx,0,1);ctx.restore();}
    if(!left&&ax+1<1){const edge=(ax+1)*W;ctx.save();ctx.beginPath();ctx.rect(edge,0,W-edge,H);ctx.clip();full(b,bx,0,1);ctx.restore();}
    if(t>.94){ctx.globalAlpha=ramp(t,.94,1);full(b);ctx.globalAlpha=1;}
  }
  function portal(a,b,t,c){
    if(t<.001){full(a);return;}
    if(t>.999){full(b);return;}
    const [rx,ry,rw,rh]=c.rect,cx=rx+rw/2,cy=ry+rh/2;
    const zoomMax=Math.max(1/rw,1/rh)*1.12;
    const zoom=Math.exp(Math.log(zoomMax)*t),centerX=lerp(.5,cx,ramp(t,0,.76)),centerY=lerp(.5,cy,ramp(t,0,.76));
    const dx=.5-centerX*zoom,dy=.5-centerY*zoom;
    // Al acercarse, el hueco de la puerta crece físicamente en la pantalla.
    // El nuevo plano se ve a través de ese hueco, no como una foto superpuesta.
    full(b);full(a,dx,dy,zoom);
    const x=(dx+rx*zoom)*W,y=(dy+ry*zoom)*H,w=rw*zoom*W,h=rh*zoom*H;
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.globalAlpha=ramp(t,.09,.38);
    const innerZoom=lerp(1.16,1,t);
    full(b,(1-innerZoom)/2,(1-innerZoom)/2,innerZoom);
    ctx.restore();ctx.globalAlpha=1;
    if(t>.89){ctx.globalAlpha=ramp(t,.89,1);full(b);ctx.globalAlpha=1;}
  }
  // Apertura de una hoja blanca realista mediante proyección 2D por tiras.
  // El marco permanece fijo; detrás aparece la vista abierta de la vivienda.
  function door(a,b,t,c){
    if(t<.001){full(a);return;}
    if(t>.999){full(b);return;}
    const [rx,ry,rw,rh]=c.rect;
    const left=rx*W,top=ry*H,width=rw*W,height=rh*H,hinge=left+width;
    const angle=Math.PI/2*smooth(t),sin=Math.sin(angle),cos=Math.cos(angle);
    const focal=W*.98,centerX=W*.5,centerY=H*.5;
    // Foto fija de fondo. Durante los primeros grados la pared conserva los
    // mismos píxeles que la portada; después, la vista abierta toma el relevo.
    full(b);ctx.globalAlpha=1-ramp(t,.12,.48);full(a);ctx.globalAlpha=1;
    ctx.save();ctx.beginPath();ctx.rect(left-1,top-1,width+2,height+2);ctx.clip();full(b);
    // Sombra suave de la hoja conforme se abre hacia dentro.
    const shade=ctx.createLinearGradient(hinge,0,hinge-width*.42,0);
    shade.addColorStop(0,'rgba(24,16,10,'+(0.20*Math.sin(Math.PI*t))+')');
    shade.addColorStop(1,'rgba(24,16,10,0)');
    ctx.fillStyle=shade;ctx.fillRect(hinge-width*.42,top,width*.42,height);
    const sourceW=a.naturalWidth||a.width,sourceH=a.naturalHeight||a.height;
    const point=(u,y)=>{const d=(1-u)*width,z=d*sin,x=hinge-d*cos,k=focal/(focal+z);return [centerX+(x-centerX)*k,centerY+(y-centerY)*k];};
    const slices=56;
    for(let i=0;i<slices;i++){
      const u0=i/slices,u1=(i+1)/slices,upper0=point(u0,top),upper1=point(u1,top),lower0=point(u0,top+height),lower1=point(u1,top+height);
      // Las tiras verticales comparten un píxel para eliminar líneas de unión.
      const x0=upper0[0],x1=upper1[0],y0=(upper0[1]+upper1[1])/2,y1=(lower0[1]+lower1[1])/2;
      if(x1-x0<=0.05)continue;
      ctx.drawImage(a,(rx+rw*u0)*sourceW,ry*sourceH,rw*sourceW/slices,rh*sourceH,x0,y0,x1-x0+.8,y1-y0);
    }
    ctx.restore();
    // En los últimos grados la hoja ya descansa junto a la pared derecha.
    if(t>.86){ctx.globalAlpha=ramp(t,.86,1);full(b);ctx.globalAlpha=1;}
  }
  function resolve(from,to){
    const forward=connections[from+'|'+to];if(forward)return {config:forward,reverse:false};
    const backward=connections[to+'|'+from];if(backward)return {config:backward,reverse:true};
    return {config:{type:'dolly',scale:1.12,x:-.06,y:-.04,focus:[.5,.5],ms:1000},reverse:false};
  }
  async function move(from,to,source,destination,{reduced=false,onProgress=()=>{},pan=0,through=false}={}){
    if(reduced||!prepare())return false;
    const {config,reverse}=resolve(from,to),a=reverse?destination:source,b=reverse?source:destination;
    const duration=config.ms*(through&&config.type!=='door'?.92:1);
    layer.hidden=false;
    const paint=raw=>{
      const t=reverse?1-raw:raw;
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#ded9d1';ctx.fillRect(0,0,W,H);
      // Si el usuario miraba de lado, la cámara vuelve progresivamente al eje.
      const offset=pan/100*(1-ramp(raw,0,.27));
      if(offset!==0){ctx.save();ctx.translate(offset*W,0);}
      layer.style.transform='scale('+(config.type==='door'?1:config.doorApproach?lerp(1,1.11,t):1.11)+')';
      if(config.type==='door')door(a,b,t,config);
      else if(config.type==='portal')portal(a,b,t,config);
      else if(config.type==='turn')turn(a,b,t,config);
      else dolly(a,b,t,config);
      if(offset!==0)ctx.restore();
      onProgress(raw);
    };
    paint(0);
    await new Promise(resolve=>{let start;function frame(now){if(start===undefined)start=now;const p=clamp((now-start)/duration);paint(pace(p));if(p<1)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});
    return true;
  }
  function hide(){if(layer)layer.hidden=true;}
  window.SantaCamera={move,hide,connections};
})();
