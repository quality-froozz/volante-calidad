// Portal del volante de calidad · FROOZZ GROUP, S.L.
{
const {C,esc,hoy,ahora,fecha,fechaHora,uid,regTxt,toast,K,art,buscar,snap,estadoPill,dondeSeUsa}=VC;
const $=s=>document.querySelector(s), app=$('#app');
const sb=VC.cliente();
const S={user:null,perfil:null,coords:[],L:{},jornada:null,view:'login',d:null,fotos:[],stack:[],q:'',mis:null,maestroOk:false,err:'',menu:null,E:null,EF:{},Epdf:'',tmList:null,mtList:null};
const JKEY=()=>'vc-jornada-'+S.user.id, DKEY=v=>'vc-borrador-'+S.user.id+'-'+(v||S.view);
const opts=(L,v,ph)=>(ph?`<option value="">${esc(ph)}</option>`:'')+L.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
// Botones grandes de elección. name = campo (data-f) o ruta (data-p).
const seg=(name,L,v,cls='',path=false)=>`<div class="seg ${cls}" role="radiogroup">${L.map(([val,txt])=>`<label><input type="radio" name="${esc(name)}" value="${esc(val)}" ${path?'data-p':'data-f'}="${esc(name)}" data-r${String(v)===String(val)?' checked':''}>${esc(txt)}</label>`).join('')}</div>`;
const busy=(on,txt)=>{let b=$('.busy');if(on){if(!b){b=document.createElement('div');b.className='busy';document.body.append(b)}b.textContent=txt||'Guardando…'}else if(b)b.remove()};
const getP=(o,p)=>p.split('.').reduce((x,k)=>x==null?x:x[k],o);
const setP=(o,p,v)=>{const ks=p.split('.');let x=o;ks.slice(0,-1).forEach(k=>{if(x[k]==null||typeof x[k]!=='object')x[k]={};x=x[k]});x[ks[ks.length-1]]=v};
const errHTML=()=>S.err?`<p class="err" role="alert">${esc(S.err)}</p>`:'';
const lista=k=>S.L[k]||[];
const corto=m=>String(m||'').replace(/\s*\([^)]*\)/g,'').split(' · ')[0].trim();
function go(v){S.view=v;S.err='';render();window.scrollTo(0,0)}
function rerender(){const y=window.scrollY;render();window.scrollTo(0,y)}

// ================= Sesión =================
async function init(){
  if(!sb){app.innerHTML=`<h2>Falta configurar el portal</h2><p class="mut">Hay que pegar la dirección y la clave pública de Supabase en <b>config.js</b>.</p>`;return}
  const {data}=await sb.auth.getSession();
  if(data.session){S.user=data.session.user;await despuesDeEntrar()}else render();
}
async function despuesDeEntrar(){
  app.innerHTML='<p class="mut">Cargando…</p>';
  const [p,c,m,l]=await Promise.all([
    sb.from('perfiles').select('*').eq('id',S.user.id).maybeSingle(),
    sb.from('coordinadores').select('nombre').eq('activo',true).order('nombre'),
    sb.from('maestro').select('datos').eq('id',1).maybeSingle(),
    sb.from('listas').select('*')]);
  S.perfil=p.data||null;S.coords=(c.data||[]).map(x=>x.nombre);
  (l.data||[]).forEach(x=>S.L[x.clave]=x.valores||[]);
  if(m.data&&m.data.datos){VC.setMaestro(m.data.datos);S.maestroOk=true;crearListaCodigos()}
  try{const j=JSON.parse(localStorage.getItem(JKEY())||'null');if(j&&Date.now()-j.at<14*3600e3)S.jornada=j}catch(e){}
  S.view=!S.perfil?'nombre':!S.perfil.activo?'baja':!S.perfil.clave_ok?'claveNueva':!S.jornada?'jornada':'menu';
  render();if(S.view==='menu')cargarMenu();
}
async function entrar(f){
  const usuario=f.email.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'').toLowerCase(),password=f.pass.value;S.email=f.email.value.trim();
  const email=usuario.includes('@')?usuario:usuario+'@'+C.dominioUsuarios;
  if(!usuario||!password){S.err='Escribe tu usuario y tu contraseña.';return render()}
  busy(true,'Entrando…');
  const {data,error}=await sb.auth.signInWithPassword({email,password});busy(false);
  if(error){S.err='Usuario o contraseña incorrectos.';return render()}
  S.user=data.user;await despuesDeEntrar();
}
async function salir(){await sb.auth.signOut();Object.assign(S,{user:null,perfil:null,jornada:null,d:null,fotos:[],mis:null,menu:null});go('login')}

// Lo pendiente que se ve en el menú
async function cargarMenu(){
  const desde=new Date(Date.now()-12*3600e3).toISOString();
  const [tm,mt,pq,ba,lo,ot]=await Promise.all([
    sb.from('muestreos').select('*').eq('estado','Pendiente').lte('fecha',hoy()).order('fecha'),
    sb.from('muestras_lote').select('*').eq('cerrado',false).order('creado'),
    sb.from('pqs').select('lote_id,creado').gte('creado',new Date(Date.now()-3*864e5).toISOString()).order('creado',{ascending:false}),
    sb.from('banado').select('linea,creado').gte('creado',desde).order('creado',{ascending:false}),
    sb.from('pqs_lotes').select('*').eq('abierto',true).order('creado'),
    sb.from('tareas').select('*').eq('estado','Pendiente').eq('asignado',S.user.id).order('fecha')]);
  const OT=ot.data||[];S.otList=OT;
  const BA=ba.data||[],ub=BA[0];let bano=null;
  if(ub){const ul={};BA.forEach(r=>{if(!ul[r.linea])ul[r.linea]=r.creado});const prox=new Date(new Date(ub.creado).getTime()+C.banadoCadaHoras*3600e3);
    const ronda=BA.filter(r=>new Date(ub.creado)-new Date(r.creado)<45*60e3).map(r=>corto(r.linea));
    const sug=lista('lineas_banado').map((l,i)=>({l,i,t:ul[l]||''})).sort((a,b)=>a.t.localeCompare(b.t)||a.i-b.i).slice(0,C.banadoLineas).map(x=>corto(x.l));
    bano={ultimo:ahora(new Date(ub.creado)),ronda:[...new Set(ronda)],proximo:ahora(prox),vencido:Date.now()>prox.getTime(),sug}}
  const ult={};(pq.data||[]).forEach(r=>{if(r.lote_id&&!ult[r.lote_id])ult[r.lote_id]=r.creado});
  S.menu={otRows:OT.filter(r=>r.fecha<=hoy()),ot:OT.length,bano,ba:bano&&bano.vencido?'Toca ya':'',tmRows:tm.data||[],mtRows:mt.data||[],tm:(tm.data||[]).length,mt:(mt.data||[]).length,pqs:(lo.data||[]).map(r=>{const u=ult[r.id]||r.creado,prox=new Date(new Date(u).getTime()+C.pqsCadaHoras*3600e3);return {id:r.id,linea:r.linea,molde:r.molde,codigo:r.codigo,desc:(r.producto||{}).descripcion||'',lote:r.lote,ultimo:ahora(new Date(u)),proximo:ahora(prox),vencido:Date.now()>prox.getTime(),t:prox.getTime()}}).sort((a,b)=>a.t-b.t)};
  if(S.view==='menu')rerender();
}

// ================= Pantallas básicas =================
function cabecera(){
  const j=$('#jor');
  if(!S.user||!S.perfil){j.innerHTML='';return}
  j.innerHTML=`<span>${esc(S.perfil.nombre)}</span>${S.jornada?`<span>Turno ${esc(S.jornada.turno)}</span><span>Coord.: ${esc(S.jornada.coordinador)}</span>`:''}<button data-act="salir">Salir</button>`;
}
const V={};
V.login=()=>`<h2>Entrar</h2><p class="mut">Con tu usuario y la contraseña que te ha dado Calidad.</p>
  <form id="flogin" autocomplete="on"><label for="email">Usuario</label><input type="text" id="email" name="email" autocomplete="username" autocapitalize="none" spellcheck="false" required placeholder="Volante.Calidad1" value="${esc(S.email||'')}">
  <label for="pass">Contraseña</label><input type="password" id="pass" name="pass" autocomplete="current-password" required>
  ${errHTML()}<div class="row"><button class="pri" type="submit">Entrar</button></div></form>
  <p class="mut small" style="margin-top:20px">¿Has olvidado la contraseña? Pídele a Calidad que te dé una nueva.</p>`;
V.nombre=()=>`<h2>Bienvenido/a</h2><p class="mut">Es la primera vez que entras. ¿Cómo te llamas? Saldrá en todos tus registros.</p>
  <label for="nom">Nombre y apellido</label><input type="text" id="nom" autocomplete="name" maxlength="80">
  ${errHTML()}<div class="row"><button class="pri" data-act="guardarNombre">Continuar</button></div>`;
V.baja=()=>`<h2>Usuario desactivado</h2><p class="mut">Tu usuario no está activo. Habla con Calidad.</p><div class="row"><button data-act="salir">Salir</button></div>`;
V.jornada=()=>{const j=S.jornada||{};const cs=S.coords;
  return `<p class="kick">Antes de empezar</p><h2>Tu jornada de hoy</h2><p class="mut">Se apuntará en todos los registros que hagas.</p>
  <label>Turno</label><div class="seg" role="radiogroup">${C.turnos.map(t=>`<label><input type="radio" name="turno" value="${esc(t)}"${j.turno===t?' checked':''}>${esc(t)}</label>`).join('')}</div>
  <label for="coord">Coordinador con el que vas hoy</label>
  ${cs.length?`<select id="coord">${opts(cs,j.coordinador,'Elige…')}</select>`:`<input type="text" id="coord" value="${esc(j.coordinador||'')}" placeholder="Nombre del coordinador">`}
  ${errHTML()}
  <div class="row">${S.jornada?'<button data-act="menu">Cancelar</button>':''}<span class="sp"></span><button class="pri" data-act="guardarJornada">Empezar</button></div>`};
V.menu=()=>{const M=S.menu||{};const vencidos=(M.pqs||[]).filter(p=>p.vencido);
  const tile=(act,v,t,sub,main,badge)=>`<button class="tile${main?' main':''}" data-act="${act}" data-v="${v}"><b>${esc(t)}</b><span>${esc(sub)}</span>${badge?`<span class="num">${esc(badge)}</span>`:''}</button>`;
  return `<p class="kick">${esc(fecha(hoy()))}</p><h2>¿Qué vas a registrar?</h2>
  ${S.maestroOk?'':'<p class="warn">Todavía no se ha cargado el maestro de artículos. Puedes registrar igualmente escribiendo el producto a mano.</p>'}
  ${pendientes(M,vencidos)}
  <div class="tiles">
   ${tile('nueva','pqs','Control calidad envasado','Caja de envío cada 2 h según el estándar PQS',true,vencidos.length?'Toca ya':'')}
   ${tile('nueva','ba','Control calidad bañado',`${C.banadoPiezas} piezas a la salida del túnel · ${C.banadoLineas} líneas cada ${C.banadoCadaHoras} h`,true,M.ba)}
   ${tile('nueva','inc','Incidencia / producto no conforme','Algo no está bien en planta o en el producto',true)}
   ${tile('nueva','rx','Rechazo de rayos X','El detector ha rechazado una bolsa',true)}
   ${tile('nueva','po','Verificar preoperativo','Fundidora, bañado o envasado',false)}
   ${tile('nueva','ld','Verificar limpieza','Inspección y liberación de línea o máquina',false)}
   ${tile('ir','mtList','Muestroteca y degustaciones','Unidades de inicio, mitad, final y muestroteca',false,M.mt?M.mt+' lote'+(M.mt>1?'s':'')+' en curso':'')}
   ${tile('ir','tmList','Toma de muestras','Superficies y muestras que pide Calidad',false,M.tm?M.tm+' pendiente'+(M.tm>1?'s':''):'')}
   ${tile('ir','otList','Otras tareas','Lo que te encarga Calidad',false,M.ot?M.ot+' pendiente'+(M.ot>1?'s':''):'')}
   ${tile('ir','art','Consultar artículo','Materiales de cada código de bañado y envasado',false)}
   ${tile('mis','','Registros del equipo','Lo que habéis registrado estos días',false)}
  </div>
  <div class="row" style="margin-top:26px"><button data-act="ir" data-v="jornada">Cambiar turno o coordinador</button><button data-act="ir" data-v="clave">Cambiar mi contraseña</button></div>`};
V.claveNueva=()=>`<p class="kick">Antes de empezar</p><h2>Elige tu contraseña</h2><p class="mut">La contraseña que te ha dado Calidad es provisional. Elige una tuya: solo la sabrás tú.</p>
  <label for="p1">Contraseña nueva (mínimo 8 caracteres)</label><input type="password" id="p1" autocomplete="new-password"><label for="p2">Repítela</label><input type="password" id="p2" autocomplete="new-password">
  ${errHTML()}<div class="row"><span class="sp"></span><button class="pri" data-act="guardarClave">Guardar y continuar</button></div>`;
const lotePQS=p=>`<div class="lotepqs"><button class="seguir" data-act="pqsSeguir" data-id="${esc(p.id)}"><span><b>${esc(corto(p.linea))}</b> · ${esc(p.codigo||'')} · lote <b>${esc(p.lote||'')}</b><br><span class="small">${esc(p.desc)}<br>último ${esc(p.ultimo)} · próximo <b>${esc(p.proximo)}</b>${p.vencido?' · <b>¡toca ya!</b>':''}</span></span><span aria-hidden="true">Continuar →</span></button><button class="cerrar" data-act="cerrarLote" data-id="${esc(p.id)}">Cerrar lote</button></div>`;
function pendientes(M,vencidos){if(!S.menu)return '<p class="mut small">Cargando lo pendiente…</p>';
  const falta=r=>{const g=r.degustacion||{},f=C.degustaciones.filter(m=>!g[K(m)]);if(r.muestroteca==null)f.push('muestroteca');return f};
  const bloques=[];
  if(M.bano)bloques.push(`<div class="pblk${M.bano.vencido?' tarde':''}"><p class="ph">Control calidad bañado · cada ${C.banadoCadaHoras} h, ${C.banadoLineas} líneas</p><button class="seguir" data-act="nueva" data-v="ba"><span>último ${esc(M.bano.ultimo)} (${esc(M.bano.ronda.join(', '))}) · próximo <b>${esc(M.bano.proximo)}</b>${M.bano.vencido?' · <b>¡toca ya!</b>':''}<br><span class="small">Tocan: ${esc(M.bano.sug.join(' y '))}</span></span><span aria-hidden="true">Hacer →</span></button></div>`);
  if((M.pqs||[]).length)bloques.push(`<div class="pblk${vencidos.length?' tarde':''}"><p class="ph">Lotes abiertos · control calidad envasado (cada ${C.pqsCadaHoras} h)</p>${M.pqs.map(lotePQS).join('')}</div>`);
  if((M.mtRows||[]).length)bloques.push(`<div class="pblk"><p class="ph">Muestroteca y degustaciones abiertas</p>${M.mtRows.map(r=>`<button class="seguir" data-act="abrirMTm" data-id="${esc(r.id)}"><span>Lote <b>${esc(r.lote)}</b> · ${esc(r.codigo||'')}<br><span class="small">Falta: ${esc(falta(r).join(', ').toLowerCase()||'cerrar el lote')}</span></span><span aria-hidden="true">Abrir →</span></button>`).join('')}</div>`);
  if((M.otRows||[]).length)bloques.push(`<div class="pblk tarde"><p class="ph">Tareas que te ha encargado Calidad</p>${M.otRows.map(r=>`<button class="seguir" data-act="abrirOT" data-id="${esc(r.id)}"><span><b>${esc(r.titulo)}</b><br><span class="small">${esc(fecha(r.fecha))}${r.turno_previsto?' · turno '+esc(r.turno_previsto):''}${r.fecha<hoy()?' · <b>atrasada</b>':''}</span></span><span aria-hidden="true">Hacer →</span></button>`).join('')}</div>`);
  if((M.tmRows||[]).length)bloques.push(`<div class="pblk tarde"><p class="ph">Tomas de muestras pendientes</p>${M.tmRows.map(m=>`<button class="seguir" data-act="abrirTMm" data-id="${esc(m.id)}"><span>${esc(fecha(m.fecha))}${m.turno_previsto?' · turno '+esc(m.turno_previsto):''}<br><span class="small">${(m.items||[]).map(i=>esc(i.tipo==='superficie'?i.superficie:(i.clase||'muestra'))).join(' · ')}</span></span><span aria-hidden="true">Hacer →</span></button>`).join('')}</div>`);
  return `<div class="pend"><h3>${bloques.length?'Pendiente ahora':'No hay nada pendiente'}</h3>${bloques.join('')}<p class="mut small" style="margin:8px 0 0">Lo ven todos los volantes: si lo empezó una compañera, puedes seguirlo tú.</p></div>`}
V.clave=()=>`<h2>Cambiar mi contraseña</h2><label for="p1">Contraseña nueva (mínimo 8 caracteres)</label><input type="password" id="p1" autocomplete="new-password"><label for="p2">Repítela</label><input type="password" id="p2" autocomplete="new-password">
  ${errHTML()}<div class="row"><button data-act="menu">Cancelar</button><span class="sp"></span><button class="pri" data-act="guardarClave">Guardar</button></div>`;

// ================= Piezas comunes =================
function prodBox(code,man,pre='p'){
  const a=art(code);
  if(!K(code))return '';
  if(a){const extra=[a.t,a.cli,a.fru,a.fmt].filter(Boolean).join(' · ');
    return `<div class="prod"><b>${esc(a.d)}</b><div class="meta">${esc(extra)} ${estadoPill(a.e)}</div>${/OBSOLETO|BAJA/.test(K(a.e))?`<p class="warn" style="margin:8px 0 0">Este código está <b>${esc(a.e)}</b>. Comprueba que es el correcto.</p>`:''}</div>`}
  if(man===false)return `<div class="prod none"><b>Este código no está en el maestro.</b><div class="meta">Revisa el número.</div></div>`;
  return `<div class="prod none"><b>Este código no está en el maestro.</b><div class="meta">Revisa el número o escribe el producto a mano.</div></div>
   <div class="grid2"><div><label for="${pre}nom">Nombre del producto</label><input type="text" id="${pre}nom" data-f="pnom" value="${esc(S.d.pnom||'')}"></div><div><label for="${pre}mar">Marca / cliente</label><input type="text" id="${pre}mar" data-f="pmar" value="${esc(S.d.pmar||'')}"></div></div>`;
}
function crearListaCodigos(){const m=VC.maestro();if(!m||$('#codigos'))return;const dl=document.createElement('datalist');dl.id='codigos';dl.innerHTML=Object.values(m.art).map(a=>`<option value="${esc(a.c)}">${esc(a.d)}</option>`).join('');document.body.append(dl)}
const listaCodigos=()=>'';
const campoCodigo=(d,label='Código del producto',man=true)=>`<label for="codigo">${esc(label)}</label><input type="text" id="codigo" data-f="codigo" list="codigos" autocomplete="off" placeholder="Escribe el código" value="${esc(d.codigo||'')}"><div id="prodbox">${prodBox(d.codigo,man)}</div>`;
const fotosHTML=(min,txt)=>`<div class="fotos">${S.fotos.map((f,i)=>`<figure><img src="${f.url}" alt="Foto ${i+1}"><button type="button" data-act="quitarFoto" data-i="${i}" aria-label="Quitar foto ${i+1}">×</button></figure>`).join('')}</div>
  ${S.fotos.length<C.maxFotos?`<label class="addfoto">📷 ${S.fotos.length?'Añadir otra foto':'Hacer o subir foto'}<input type="file" accept="image/*" capture="environment" multiple data-act="foto"></label>`:''}
  <p class="mut small">${txt||(min?'Obligatoria. ':'Opcional. ')}Máximo ${C.maxFotos} fotos.</p>`;
const maquinasHTML=(d,campo='maquina',label='Línea / Máquina',grupos)=>{
  const G=(grupos||C.gruposMaquinas).map(([g,k])=>`<optgroup label="${esc(g)}">${lista(k).map(x=>`<option${d[campo]===x?' selected':''}>${esc(x)}</option>`).join('')}</optgroup>`).join('');
  return `<label for="${campo}">${esc(label)}</label><select id="${campo}" data-f="${campo}" data-r><option value="">Elige…</option>${G}</select>
   ${/envaseff/i.test(d[campo]||'')?`<label>Transportador de moldes</label>${seg('molde',C.moldesEnvaseff.map(m=>[m,m]),d.molde)}`:''}`};
const grupoDe=m=>{const g=C.gruposMaquinas.find(([,k])=>lista(k).includes(m));return g?g[0]:''};
const okSeg=(name,v,txt=['OK','NO OK'],path=false)=>seg(name,[['si',txt[0]],['no',txt[1]]],v,'yn2',path);
const resumenProd=d=>{const a=art(d.codigo);return a?VC.snap(a):(K(d.codigo)?{codigo:K(d.codigo),descripcion:(d.pnom||'').trim(),cliente:(d.pmar||'').trim(),tipo:'',estado:'',fruta:'',formato:'',maestro:'(escrito a mano)'}:null)};

// ================= Incidencias =================
V.inc=()=>{const d=S.d;
  return `<p class="kick">Nueva</p><h2>Incidencia / producto no conforme</h2><p class="ref">${esc(regTxt('incidencias'))}</p>
  <fieldset><legend>Qué ha pasado</legend>
   <div class="grid2"><div><label for="area">Área</label><select id="area" data-f="area">${opts(C.areas,d.area,'Elige…')}</select></div>
   <div><label for="tipo">Tipo de no conformidad</label><select id="tipo" data-f="tipo">${opts(C.tipos,d.tipo,'Elige…')}</select></div></div>
   <label for="desc">Descripción</label><textarea id="desc" data-f="descripcion" placeholder="Qué has visto, dónde y cuándo">${esc(d.descripcion||'')}</textarea>
   <label for="origen">Origen (causa raíz)</label><textarea id="origen" data-f="origen" placeholder="Por qué crees que ha pasado" style="min-height:70px">${esc(d.origen||'')}</textarea>
   <label>Magnitud</label>${seg('magnitud',C.magnitudes.map(m=>[m,m]),d.magnitud)}
  </fieldset>
  <fieldset><legend>Producto</legend>
   <label>¿Afecta a un producto?</label>${seg('conprod',[['si','Sí'],['no','No']],d.conprod)}
   ${d.conprod==='si'?`${campoCodigo(d)}
    <div class="grid2"><div><label for="lote">Lote</label><input type="text" id="lote" data-f="lote" autocapitalize="characters" value="${esc(d.lote||'')}"></div>
    <div><label for="cant">Cantidad afectada <span class="opt-t">(si se sabe)</span></label><div style="display:flex;gap:6px"><input type="number" id="cant" data-f="cantidad" inputmode="decimal" min="0" step="any" value="${esc(d.cantidad??'')}"><select data-f="unidad" aria-label="Unidad" style="width:auto">${opts(C.unidades,d.unidad||C.unidades[0])}</select></div></div></div>`:''}
  </fieldset>
  <fieldset><legend>Acción correctiva</legend>
   <p class="mut small" style="margin:0 0 8px">¿Has hecho algo para arreglarlo?</p>
   ${seg('accion',[['no','No se ha realizado ninguna acción'],['si','Se ha realizado una acción']],d.accion,'col')}
   ${d.accion==='si'?d.acciones.map((a,i)=>`<div class="accion"><p class="kick" style="margin:12px 0 0">Acción ${i+1}</p>${d.acciones.length>1?`<button type="button" class="del" data-act="quitarAccion" data-i="${i}">Quitar</button>`:''}
     <label for="aq${i}">¿Qué se ha hecho?</label><textarea id="aq${i}" data-p="acciones.${i}.que" style="min-height:70px" placeholder="Ej.: se bloquea el palet y se avisa a mantenimiento">${esc(a.que||'')}</textarea>
     <div class="grid2"><div><label for="ah${i}">Hora</label><input type="time" id="ah${i}" data-p="acciones.${i}.hora" value="${esc(a.hora||'')}"></div><div><label for="aw${i}">¿Quién se ha encargado?</label><input type="text" id="aw${i}" data-p="acciones.${i}.quien" value="${esc(a.quien||'')}"></div></div></div>`).join('')+`<div class="row" style="margin-top:10px"><button type="button" data-act="masAccion">+ Añadir otra acción</button></div>`:''}
   <label>¿Se ha bloqueado mercancía?</label>${seg('bloqueo',[['si','Sí'],['no','No']],d.bloqueo,'yn')}
  </fieldset>
  <fieldset><legend>Fotos</legend>${fotosHTML(true)}</fieldset>
  ${errHTML()}
  <div class="row"><button data-act="cancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="guardar">Guardar incidencia</button></div>`};

// ================= Rayos X =================
V.rx=()=>{const d=S.d;
  return `<p class="kick">Nuevo</p><h2>Rechazo de rayos X</h2><p class="ref">${esc(regTxt('rayosx'))}</p>
  ${campoCodigo(d)}
   <div class="grid2"><div><label for="lote">Lote</label><input type="text" id="lote" data-f="lote" autocapitalize="characters" value="${esc(d.lote||'')}"></div>
   <div><label for="hora">Hora del rechazo</label><input type="time" id="hora" data-f="hora" value="${esc(d.hora||'')}"></div></div>
  <fieldset><legend>Inspección de la bolsa</legend>
   <label>¿Se ha encontrado algo?</label>${seg('encontrado',[['si','Sí'],['no','No']],d.encontrado,'yn')}
   ${d.encontrado==='si'?`<label for="hall">¿Qué se ha encontrado?</label><select id="hall" data-f="hallazgo" data-r>${opts(C.hallazgos,d.hallazgo,'Elige…')}</select>
    <label for="det">Descripción <span class="opt-t">${d.hallazgo==='Otro'?'':'(opcional)'}</span></label><textarea id="det" data-f="detalle" style="min-height:70px" placeholder="Tamaño, color, de dónde puede venir…">${esc(d.detalle||'')}</textarea>
    <label>Foto de lo encontrado</label>${fotosHTML(true)}`:''}
  </fieldset>
  ${errHTML()}
  <div class="row"><button data-act="cancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="guardar">Guardar rechazo</button></div>`};

// ================= Verificación de limpieza =================
V.ld=()=>{const d=S.d,mot=lista('motivos_limpieza');
  return `<p class="kick">Nueva</p><h2>Verificación de limpieza</h2><p class="ref">${esc(regTxt('limpiezas'))} · Nº automático (año_LD_nº)</p>
  <div class="grid2"><div><label for="fecha">Fecha de la limpieza</label><input type="date" id="fecha" data-f="fecha" value="${esc(d.fecha||'')}"></div><div><label for="rpor">Realizado por</label><input type="text" id="rpor" data-f="realizado_por" placeholder="Quién ha limpiado" value="${esc(d.realizado_por||'')}"></div></div>
  ${maquinasHTML(d)}
  <label>Motivo</label>${seg('motivo',mot.map(m=>[m,m]),d.motivo)}
  ${/extraordinaria/i.test(d.motivo||'')?`<label for="mdet">¿Por qué?</label><textarea id="mdet" data-f="motivo_detalle" style="min-height:70px">${esc(d.motivo_detalle||'')}</textarea>`:''}
  <fieldset><legend>Inspección visual</legend>
   ${seg('inspeccion',[['OK','OK'],['NOK','NOK']],d.inspeccion,'yn2')}
   ${d.inspeccion==='NOK'?`<label for="acc">Acción correctiva <span class="opt-t">(obligatoria si NOK)</span></label><textarea id="acc" data-f="accion" style="min-height:70px" placeholder="Qué se ha pedido repetir o corregir">${esc(d.accion||'')}</textarea>`:''}
   <label>¿Línea liberada?</label>${seg('liberada',[['si','Sí'],['no','No']],d.liberada,'yn2')}
   <label for="obs">Observaciones <span class="opt-t">(opcional)</span></label><textarea id="obs" data-f="observaciones" style="min-height:70px">${esc(d.observaciones||'')}</textarea>
  </fieldset>
  <fieldset><legend>Fotos</legend>${fotosHTML(d.inspeccion==='NOK',d.inspeccion==='NOK'?'Obligatoria si es NOK. ':'Opcional. ')}</fieldset>
  ${errHTML()}
  <div class="row"><button data-act="cancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="guardar">Guardar verificación</button></div>`};

// ================= Preoperativos =================
const areaPO=a=>C.preoperativos.find(x=>x.area===a);
V.po=()=>{const d=S.d,A=areaPO(d.area);
  return `<p class="kick">Nueva</p><h2>Verificar preoperativo</h2>
  ${d.paraPQS?'<p class="warn">Antes del primer control de calidad de envasado hay que comprobar el preoperativo de la línea de envasado.</p>':''}
  ${d.paraBA?'<p class="warn">Antes del primer control de calidad de bañado hay que comprobar el preoperativo de la línea de bañado.</p>':''}
  ${d.paraPQS||d.paraBA?`<p style="margin:12px 0 0"><b>Área:</b> ${esc(d.area)}</p>`:`<label>Área</label>${seg('area',C.preoperativos.map(x=>[x.area,x.area]),d.area)}`}
  ${A?`<p class="ref" style="margin-top:8px">${esc(A.registro)}</p>${maquinasHTML(d,'maquina','Línea / máquina',[[A.area,A.lista]])}
   <div class="grid2"><div><label for="of">Orden de fabricación <span class="opt-t">(opcional)</span></label><input type="text" id="of" data-f="orden" value="${esc(d.orden||'')}" placeholder="Ej.: 2026 OF PF563"></div><div></div></div>
   <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600">Puntos del preoperativo de ${esc(A.area.toLowerCase())}</summary><ul class="small">${A.puntos.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></details>
   <fieldset><legend>Comprobación</legend>
    <label>¿Está hecho el preoperativo?</label>${seg('realizado',[['si','Sí'],['no','No']],d.realizado,'yn2')}
    ${d.realizado==='si'?`<label>¿Está bien hecho?</label>${okSeg('correcto',d.correcto)}`:''}
    ${d.realizado==='no'||d.correcto==='no'?`<label>¿Qué punto falla o no se ha revisado?</label><div class="seg col">${A.puntos.map((p,i)=>`<label><input type="checkbox" data-p="puntos.${i}"${(d.puntos||{})[i]?' checked':''}>${esc(p)}</label>`).join('')}</div>
     <label for="det">¿Qué has detectado?</label><textarea id="det" data-f="detalle" placeholder="Ej.: verificación de lotes: C002 lote 26OF C00782 marcado NO OK, corregido con 26OF C00784">${esc(d.detalle||'')}</textarea>
     <label>Fotos</label>${fotosHTML(false)}`:''}
   </fieldset>`:''}
  ${errHTML()}
  <div class="row"><button data-act="cancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="guardar">Guardar</button></div>`};

// ================= PQS =================
async function cargarEstandar(){
  if(S.E)return true;
  const {data}=await sb.from('estandar').select('datos,pdf').eq('id',1).maybeSingle();
  if(!data||!data.datos)return false;
  S.E=data.datos;
  const names=[...new Set(S.E.atributos.flatMap(a=>Object.values(a.fotos||{}).flatMap(o=>Object.values(o).flat())))];
  const paths=names.map(n=>'fotos/'+n+'.jpg');if(data.pdf)paths.push(data.pdf);
  if(paths.length){const {data:u}=await sb.storage.from('estandar').createSignedUrls(paths,8*3600);
    (u||[]).forEach(x=>{if(!x.signedUrl)return;if(x.path===data.pdf)S.Epdf=x.signedUrl;else S.EF[x.path.slice(6,-4)]=x.signedUrl})}
  return true;
}
const gramosDe=a=>{const m=String((a&&a.d)||'').match(/(\d+)\s*G\b/i);return m?+m[1]:null};
const cajaDe=a=>{const m=String((a&&a.d)||'').match(/CJ\s*(\d+)/i);return m?+m[1]:null};
const envaseDe=a=>/DOY/i.test((a&&a.fmt)||'')?'doypack':'bote';
const fk=g=>(S.E.piezas.find(p=>g>=p.desde&&g<=p.hasta)||S.E.piezas[0]).formato;
const attrs=env=>S.E.atributos.filter(a=>a.envase==='ambos'||a.envase===env);
const desc=(a,f)=>a.d[f]||a.d['*']||{};
const fotosA=(a,f)=>(a.fotos||{})[f]||(a.fotos||{})['*']||{};
const pagA=(a,f)=>(a.pag||{})[f]||(a.pag||{})['*'];
function piezasRating(n,g){if(n===''||n==null||isNaN(n))return null;const p=S.E.piezas.find(x=>g>=x.desde&&g<=x.hasta)||S.E.piezas[0];n=+n;return n<=p.rojo_max?1:n<=p.verde_max?3:2}
const COL={3:['g','Verde'],2:['a','Ámbar'],1:['r','Rojo'],0:['n','No aplica']};
function valor(b,a){return a.k==='piezas'?piezasRating(b.piezas,S.d.gramos):b.r[a.k]}
function finales(b){const A=attrs(S.d.envase);const f=g=>{const v=A.filter(a=>a.grupo===g).map(a=>valor(b,a)).filter(x=>x!=null&&x>0);return v.length?Math.min(...v):null};return {prod:f('producto'),pack:f('packaging')}}
const chip=v=>v==null?'<span class="pill">—</span>':`<span class="pill c${COL[v][0]}">${COL[v][1]}</span>`;
function nuevoBote(n){const r={};attrs(S.d.envase).forEach(a=>{if(a.k!=='piezas')r[a.k]=3});return {n,piezas:'',r,com:''}}

const pqsFmt=a=>a?`<p class="mut small" style="margin-top:12px">${envaseDe(a)==='doypack'?'Doypack':'Bote'} de ${gramosDe(a)||'?'} g · Muestra: <b>una caja de envío</b> = ${cajaDe(a)||(gramosDe(a)>=150?12:16)} unidades</p>`:'';
V.pqs=()=>{const d=S.d;
  if(!S.E)return `<h2>Control calidad envasado</h2><p class="warn">Calidad todavía no ha cargado el estándar PQS en el portal.</p><div class="row"><button data-act="cancelar">Volver</button></div>`;
  if(d.paso==='bote')return pqsBote();
  if(d.paso==='res')return pqsResumen();
  const a=art(d.codigo);
  return `<p class="kick">Nuevo control · estándar PQS</p><h2>Control calidad envasado</h2><p class="ref">${esc(regTxt('pqs'))} · ${esc(S.E.version||'')}${S.Epdf?` · <a href="${esc(S.Epdf)}" target="_blank" rel="noopener">Ver estándar (PDF)</a>`:''}</p>
  ${d.lote_id?`<div class="okbox small"><b>Siguiente control del lote en curso.</b> Si ha cambiado el lote, cámbialo abajo y se abrirá uno nuevo.</div>`:(((S.menu||{}).pqs||[]).length?`<div class="okbox"><b>Continuar un lote en curso</b> (se rellenan la línea, el producto y el lote)${S.menu.pqs.map(lotePQS).join('')}</div><p class="mut small" style="margin:12px 0 0">…o empieza un lote nuevo:</p>`:'')}
  ${maquinasHTML(d,'linea','Línea de envasado (Production line)',[['Líneas de envasado','lineas_envasado']])}
  ${campoCodigo(d,'Código del producto',false)}
  <div class="grid2"><div><label for="lote">Lote (Batch number)</label><input type="text" id="lote" data-f="lote" autocapitalize="characters" value="${esc(d.lote||'')}"></div>
  <div><label for="hora">Hora (Hour)</label><input type="time" id="hora" data-f="hora" value="${esc(d.hora||'')}"></div></div>
  <div id="pqsfmt">${pqsFmt(a)}</div>
  ${errHTML()}
  <div class="row"><button data-act="cancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="pqsEmpezar">Empezar a evaluar →</button></div>`};
function pqsBote(){const d=S.d,b=d.botes[d.i],f=fk(d.gramos),A=attrs(d.envase),fin=finales(b);
  const fila=a=>{const v=valor(b,a),abierto=d.open===a.k&&a.k!=='piezas';const D=desc(a,f),F=fotosA(a,f),pg=pagA(a,f);
    const opcion=(val,cls)=>{const t=D[cls];const fs=(F[cls]||[]).map(n=>S.EF[n]).filter(Boolean);
      return `<button type="button" class="opc c${cls}${v===val?' sel':''}" data-act="pqsVal" data-k="${a.k}" data-v="${val}">${fs.length?`<span class="ph">${fs.map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</span>`:''}<b>${COL[val][1]}</b><span>${esc(t||'')}</span></button>`};
    if(a.k==='piezas')return `<div class="attr"><div class="attr-h"><span><b>${esc(a.es)}</b><br><span class="mut small">${esc(a.como)}</span></span>${chip(v)}</div>
      <div style="padding:0 12px 12px"><input type="number" inputmode="numeric" min="0" max="99" data-p="botes.${d.i}.piezas" data-r value="${esc(b.piezas)}" aria-label="Número de piezas" placeholder="Nº de piezas" style="max-width:180px"><p class="small mut" style="margin:8px 0 0">🟢 ${esc(desc(a,f).g)}<br>🟡 ${esc(desc(a,f).a)}<br>🔴 ${esc(desc(a,f).r)}${pg&&S.Epdf?` · <a href="${esc(S.Epdf)}#page=${pg}" target="_blank" rel="noopener">pág. ${pg}</a>`:''}</p></div></div>`;
    return `<div class="attr${abierto?' open':''}"><button type="button" class="attr-h" data-act="pqsOpen" data-k="${a.k}" aria-expanded="${abierto}"><span><b>${esc(a.es)}</b>${a.nota?`<br><span class="mut small">${esc(a.nota)}</span>`:''}</span>${chip(v)}</button>
      ${abierto?`<div class="attr-b">${a.como?`<p class="small mut" style="margin:0 0 8px">${esc(a.como)}</p>`:''}<div class="opcs">${opcion(3,'g')}${a.amber!==false?opcion(2,'a'):''}${opcion(1,'r')}${a.na?`<button type="button" class="opc cn${v===0?' sel':''}" data-act="pqsVal" data-k="${a.k}" data-v="0"><b>No aplica</b><span>Este envase no lo lleva</span></button>`:''}</div>${pg&&S.Epdf?`<p class="small" style="margin:8px 0 0"><a href="${esc(S.Epdf)}#page=${pg}" target="_blank" rel="noopener">Ver estándar · pág. ${pg}</a></p>`:''}</div>`:''}</div>`};
  const malo=A.some(a=>{const v=valor(b,a);return v===1||v===2});
  return `<div class="row" style="margin-top:0"><span class="kick">${esc(corto(d.linea))} · ${esc(d.codigo)} · Lote ${esc(d.lote)}</span></div>
   <h2>Bote ${d.i+1} de ${d.botes.length}</h2>
   <div class="potstrip">${d.botes.map((x,i)=>{const F2=finales(x),m=[F2.prod,F2.pack].filter(v=>v!=null);const c=x.piezas===''?'':COL[Math.min(...(m.length?m:[3]))][0];return `<button type="button" data-act="pqsIr" data-i="${i}" class="${i===d.i?'cur ':''}c${c}" aria-label="Bote ${i+1}">${i+1}</button>`}).join('')}</div>
   <p class="mut small">Todo empieza en <b>verde</b>. Toca solo lo que no esté bien y elige la foto que más se parezca.</p>
   <h3 class="gh">Producto ${chip(fin.prod)}</h3>${A.filter(a=>a.grupo==='producto').map(fila).join('')}
   <h3 class="gh">Envase ${chip(fin.pack)}</h3>${A.filter(a=>a.grupo==='packaging').map(fila).join('')}
   <label for="bcom">Comentario del bote ${malo?'<span class="opt-t">(obligatorio si hay ámbar o rojo)</span>':'<span class="opt-t">(opcional)</span>'}</label><textarea id="bcom" data-p="botes.${d.i}.com" style="min-height:60px" placeholder="Qué defecto has visto">${esc(b.com||'')}</textarea>
   ${errHTML()}
   <div class="row"><button data-act="pqsPrev">${d.i?'← Bote anterior':'← Datos del control'}</button><span class="sp"></span><button class="pri" data-act="pqsNext">${d.i<d.botes.length-1?'Siguiente bote →':'Ver resumen →'}</button></div>`;
}
function statsBotes(B){const r={prod:{3:0,2:0,1:0},pack:{3:0,2:0,1:0},n:B.length};B.forEach(b=>{const f=finales(b);if(f.prod)r.prod[f.prod]++;if(f.pack)r.pack[f.pack]++});return r}
const pct=(x,n)=>n?Math.round(1000*x/n)/10:0;
function pqsResumen(){const d=S.d,st=statsBotes(d.botes),n=st.n;
  const row=(t,o)=>`<tr><td>${t}</td><td class="num">${pct(o[3],n)}%</td><td class="num">${pct(o[2],n)}%</td><td class="num">${pct(o[1],n)}%</td></tr>`;
  return `<p class="kick">${esc(corto(d.linea))} · ${esc(d.codigo)} · Lote ${esc(d.lote)} · ${esc(d.hora)}</p><h2>Resumen del control</h2>
   <div class="potstrip">${d.botes.map((x,i)=>{const F2=finales(x);const m=Math.min(F2.prod||3,F2.pack||3);return `<button type="button" data-act="pqsIr" data-i="${i}" class="c${COL[m][0]}">${i+1}</button>`}).join('')}</div>
   <table style="margin-top:10px"><thead><tr><th></th><th class="num">🟢 Verde</th><th class="num">🟡 Ámbar</th><th class="num">🔴 Rojo</th></tr></thead><tbody>${row('Producto',st.prod)}${row('Envase',st.pack)}</tbody></table>
   ${st.prod[1]||st.pack[1]?`<p class="warn" style="background:#FBDAD6;border-color:#E63A26;color:#7a1a0e">Hay ${st.prod[1]+st.pack[1]>1?'botes':'un bote'} en <b>rojo</b>. Si en el lote se supera el ${S.E.umbrales.rojo}% de rojo hay que <b>parar la línea</b> y bloquear lo producido desde el último control correcto.</p>`:''}
   <label for="pcom">Comentarios generales <span class="opt-t">(opcional)</span></label><textarea id="pcom" data-f="comentarios" style="min-height:70px">${esc(d.comentarios||'')}</textarea>
   <label>Fotos</label>${fotosHTML(false)}
   ${errHTML()}
   <div class="row"><button data-act="pqsIr" data-i="${d.botes.length-1}">← Revisar botes</button><span class="sp"></span><button class="pri" data-act="guardar">Guardar control</button></div>`;
}
async function comprobarPreop(){
  const d=S.d,vista=S.view;if(!d.linea){d.preop=undefined;return}
  d.preop=null;rerender();
  const desde=new Date(Date.now()-C.preoperativoValidoHoras*3600e3).toISOString();
  const {data}=await sb.from('preoperativos').select('creado,volante,realizado,correcto,maquina,molde').eq('area',vista==='ba'?'Bañado':'Envasado').eq('maquina',d.linea).gte('creado',desde).order('creado',{ascending:false}).limit(1);
  if(S.d!==d)return;d.preop=(data&&data[0])||false;if(S.view===vista)rerender();
}
const preopBox=(d,act,txt)=>d.linea?(d.preop===null?'<p class="mut small">Comprobando el preoperativo de la línea…</p>':d.preop?`<p class="okbox small">Preoperativo de la línea verificado a las ${esc(ahora(new Date(d.preop.creado)))} por ${esc(d.preop.volante||'')}${d.preop.correcto===false||d.preop.realizado===false?' (con incidencias)':''}.</p>`:`<div class="warn"><b>${txt}</b><div class="row" style="margin-top:8px"><button class="pri" data-act="${act}">Verificar preoperativo ahora</button></div></div>`):'';

// ================= Control de bañado =================
async function sugerirBanado(){
  const desde=new Date(Date.now()-12*3600e3).toISOString();
  const {data}=await sb.from('banado').select('linea,creado').gte('creado',desde).order('creado',{ascending:false});
  const ult={};(data||[]).forEach(r=>{if(!ult[r.linea])ult[r.linea]=r.creado});
  const L=lista('lineas_banado').map((l,i)=>({l,i,t:ult[l]||''})).sort((a,b)=>a.t.localeCompare(b.t)||a.i-b.i);
  S.baSug=L.slice(0,C.banadoLineas).map(x=>x.l);S.baUlt=ult;if(S.view==='ba')rerender();
}
const baCuenta=d=>{let a=0,r=0;S.E.banado.forEach(x=>{const c=d.def[x.k]||{};a+=+c.a||0;r+=+c.r||0});return {a,r,v:C.banadoPiezas-a-r}};
const baResultado=c=>{const U=C.banadoUmbrales,pr=pct(c.r,C.banadoPiezas),pa=pct(c.a,C.banadoPiezas),pd=pct(c.a+c.r,C.banadoPiezas);return {pr,pa,pd,res:pd>U.ambarMax?'Rojo':pd>U.verdeMax?'Ámbar':'Verde'}};
V.ba=()=>{const d=S.d;
  if(!S.E||!S.E.banado)return `<h2>Control calidad bañado</h2><p class="warn">Calidad todavía no ha cargado el estándar con los criterios del bañado.</p><div class="row"><button data-act="cancelar">Volver</button></div>`;
  const c=baCuenta(d),R=baResultado(c),cls={Verde:'cg',Ámbar:'ca',Rojo:'cr'}[R.res];
  const fila=x=>{const v=d.def[x.k]||{a:0,r:0},ab=d.open===x.k,F=x.fotos||{};const ph=k=>(F[k]||[]).map(n=>S.EF[n]).filter(Boolean).map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join('');
    const cnt=(k,lab)=>`<div class="cnt c${k==='a'?'a':'r'}"><span>${lab}</span><button type="button" data-act="baMenos" data-k="${x.k}" data-c="${k}" aria-label="Quitar una ${lab.toLowerCase()}">−</button><b>${v[k]||0}</b><button type="button" data-act="baMas" data-k="${x.k}" data-c="${k}" aria-label="Sumar una ${lab.toLowerCase()}">+</button></div>`;
    return `<div class="attr${ab?' open':''}"><div class="attr-h" style="cursor:default"><span><b>${esc(x.es)}</b>${Object.keys(F).length?` · <button type="button" class="link" data-act="pqsOpen" data-k="${x.k}">${ab?'ocultar ejemplos':'ver ejemplos'}</button>`:''}</span></div>
     <div class="cnts">${cnt('a','Ámbar')}${cnt('r','Rojo')}</div>
     ${ab?`<div class="attr-b"><p class="small mut" style="margin:0 0 6px">${esc(x.como||'')}</p><div class="opcs">${['g','a','r'].map(k=>`<div class="opc c${k}" style="cursor:default">${ph(k)?`<span class="ph">${ph(k)}</span>`:''}<b>${{g:'Verde',a:'Ámbar',r:'Rojo'}[k]}</b><span>${esc(k==='g'?'Sin defecto (o fisura fina como un pelo).':x[k])}</span></div>`).join('')}</div></div>`:`<p class="small mut" style="margin:0;padding:0 12px 10px">🟡 ${esc(x.a)}<br>🔴 ${esc(x.r)}</p>`}</div>`};
  return `<p class="kick">Nuevo control</p><h2>Control calidad bañado</h2><p class="ref">${esc(regTxt('banado'))} · ${C.banadoPiezas} piezas a la salida del túnel · piezas clasificadas con criterios MICC</p>
  ${S.baSug?`<div class="okbox small">Cada ${C.banadoCadaHoras} h, ${C.banadoLineas} líneas. Te tocan: ${S.baSug.map(l=>`<button type="button" class="link" data-act="baLinea" data-l="${esc(l)}">${esc(corto(l))}</button>${S.baUlt[l]?` <span class="mut">(último ${esc(ahora(new Date(S.baUlt[l])))})</span>`:' <span class="mut">(sin control)</span>'}`).join(' · ')}</div>`:''}
  ${maquinasHTML(d,'linea','Línea de bañado',[['Líneas de bañado','lineas_banado']])}
  ${campoCodigo(d,'Código del semielaborado (S0xx)')}
  <div class="grid2"><div><label for="of">OF / lote <span class="opt-t">(opcional)</span></label><input type="text" id="of" data-f="orden" value="${esc(d.orden||'')}"></div><div><label for="hora">Hora</label><input type="time" id="hora" data-f="hora" value="${esc(d.hora||'')}"></div></div>
  <fieldset><legend>${C.banadoPiezas} piezas</legend>
   <p class="mut small" style="margin:0 0 8px">Cuenta cada pieza <b>una sola vez</b>, por su peor defecto. Las que no tienen defecto son verdes y se cuentan solas.</p>
   ${S.E.banado.map(fila).join('')}
   <div class="bares"><span class="pill cg">${c.v} verde</span><span class="pill ca">${c.a} ámbar · ${R.pa}%</span><span class="pill cr">${c.r} rojo · ${R.pr}%</span><span class="sp"></span><span class="pill ${cls}" style="font-size:15px">${R.pd}% defectuosas · ${R.res}</span></div>
   <p class="mut small" style="margin:0">Resultado según % de piezas defectuosas (ámbar + rojo): verde hasta ${C.banadoUmbrales.verdeMax}% · ámbar hasta ${C.banadoUmbrales.ambarMax}% · rojo más de ${C.banadoUmbrales.ambarMax}%.</p>
   ${R.res!=='Verde'?`<p class="warn small"><b>Avisa al coordinador de bañado</b> para que revise la línea.</p>`:''}
  </fieldset>
  <label for="bcom">Comentarios <span class="opt-t">${(d.def.otros&&(d.def.otros.a||d.def.otros.r))?'(obligatorio: di qué es «Otros»)':'(opcional)'}</span></label><textarea id="bcom" data-f="comentarios" style="min-height:70px">${esc(d.comentarios||'')}</textarea>
  <label>Fotos</label>${fotosHTML(false)}
  ${errHTML()}
  <div class="row"><button data-act="cancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="guardar">Guardar control</button></div>`};

// ================= Muestroteca y degustaciones =================
V.mtList=()=>{const L=S.mtList;
  return `<h2>Muestroteca y degustaciones</h2><p class="mut">Degustación: 1 ud al inicio, 1 a mitad y 1 al final del lote. Muestroteca: ${C.muestrotecaUds} ud en cualquier momento.</p>
  <div class="row"><button class="pri" data-act="nueva" data-v="mtNew">+ Empezar un lote nuevo</button></div>
  <h3 style="font-size:19px;margin-top:22px">Lotes en curso</h3>
  ${L==null?'<p class="mut">Cargando…</p>':L.length?`<ul class="res-list">${L.map(r=>{const g=r.degustacion||{};return `<li><button data-act="abrirMT" data-id="${r.id}"><b>${esc(r.lote)}</b><span style="flex:1">${esc((r.producto&&r.producto.descripcion)||r.codigo)}<br><span class="mut small">${esc(fecha(r.fecha))} · ${C.degustaciones.map(m=>{const x=g[K(m)];return `${m} ${x?(x.ok?'✓':'✗'):'·'}`}).join(' · ')} · Muestroteca ${r.muestroteca??'·'}/${C.muestrotecaUds}</span></span></button></li>`}).join('')}</ul>`:'<p class="mut">No hay ningún lote en curso.</p>'}
  <div class="row"><button data-act="menu">Volver al menú</button></div>`};
V.mtNew=()=>{const d=S.d;return `<p class="kick">Nuevo lote</p><h2>Muestroteca y degustaciones</h2>
  ${campoCodigo(d)}
  <div class="grid2"><div><label for="lote">Lote</label><input type="text" id="lote" data-f="lote" autocapitalize="characters" value="${esc(d.lote||'')}"></div><div><label for="fecha">Fecha en que se guarda</label><input type="date" id="fecha" data-f="fecha" value="${esc(d.fecha||'')}"></div></div>
  ${errHTML()}<div class="row"><button data-act="cancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="guardar">Crear y empezar →</button></div>`};
V.mt=()=>{const r=S.mt,d=S.d,p=r.producto||{};const falt=C.muestrotecaUds-(d.mtq===''||d.mtq==null?C.muestrotecaUds:+d.mtq);
  return `<p class="kick">${esc(r.numero)} · ${esc(fecha(r.fecha))}</p><h2>Lote ${esc(r.lote)}</h2><div class="prod"><b>${esc(p.descripcion||r.codigo)}</b><div class="meta">${esc([r.codigo,p.cliente,p.formato].filter(Boolean).join(' · '))}</div></div>
  <fieldset><legend>Degustación (1 ud en cada momento)</legend>
   ${C.degustaciones.map(m=>{const k=K(m),x=d.deg[k]||{};return `<div class="accion" style="padding-top:12px"><b>${esc(m)}</b> ${x.quien?`<span class="mut small">· ${esc(x.quien)}</span>`:''}
     <div class="grid2" style="grid-template-columns:1fr 130px;align-items:end"><div><label class="sr">¿Cogida?</label>${seg('deg.'+k+'.ok',[['si','Cogida'],['no','No cogida']],x.ok===true?'si':x.ok===false?'no':'','yn2',true)}</div><div><label for="h${k}">Hora</label><input type="time" id="h${k}" data-p="deg.${k}.hora" value="${esc(x.hora||'')}"></div></div></div>`}).join('')}
  </fieldset>
  <fieldset><legend>Muestroteca (${C.muestrotecaUds} ud)</legend>
   <label>Unidades guardadas</label>${seg('mtq',Array.from({length:C.muestrotecaUds+1},(_,i)=>[String(i),String(i)]),d.mtq)}
   ${d.mtq!==''&&d.mtq!=null?`<p class="${falt?'warn':'okbox'} small">No guardadas: <b>${falt}</b></p>`:''}
  </fieldset>
  <label for="mcom">Comentarios <span class="opt-t">(obligatorios si falta alguna unidad al cerrar)</span></label><textarea id="mcom" data-f="com" placeholder="Por qué no se ha podido guardar o qué ha pasado">${esc(d.com||'')}</textarea>
  ${errHTML()}
  <div class="row"><button data-act="ir" data-v="mtList">← Lotes</button><span class="sp"></span><button data-act="mtGuardar">Guardar y seguir</button><button class="pri" data-act="mtCerrar">Lote terminado</button></div>`};

// ================= Toma de muestras =================
const TM_CHECKS=[['verif','La superficie está limpia, desinfectada y seca, y aún no se ha empezado a producir'],['rotulo','Hisopos rotulados con zona/equipo, fecha, hora y tipo de muestra'],['toma','Manos limpias y guantes · frotado de 10 × 10 cm · hisopo cerrado sin apoyarlo'],['desinf','Zona desinfectada después de la toma']];
const modoTxt=m=>m==='operativo'?'Operativo (durante la producción)':'Verificación de limpieza';
V.tmList=()=>{const L=S.tmList;
  return `<h2>Toma de muestras</h2><p class="mut">Las tomas que ha programado Calidad.</p>
  ${L==null?'<p class="mut">Cargando…</p>':L.length?`<ul class="res-list">${L.map(m=>`<li><button data-act="abrirTM" data-id="${m.id}"><b>${esc(fecha(m.fecha))}</b><span style="flex:1">${(m.items||[]).map(i=>esc(i.tipo==='superficie'?i.superficie:(i.clase+(i.codigo?' '+i.codigo:'')))).join(' · ')}<br><span class="mut small">${esc(m.numero)}${m.turno_previsto?' · turno '+esc(m.turno_previsto):''}${m.fecha>hoy()?' · programado':''}</span></span></button></li>`).join('')}</ul>`:'<p class="okbox">No hay tomas pendientes.</p>'}
  <div class="row"><button data-act="menu">Volver al menú</button></div>`};
V.tm=()=>{const m=S.tm,d=S.d;
  const it=i=>{const r=d.res[i.id]||{},P='res.'+i.id;
    if(i.tipo==='superficie'){const ch=TM_CHECKS.filter(([k])=>!(i.modo==='operativo'&&k==='verif'));
      return `<div class="accion" style="padding-top:12px"><p class="kick" style="margin:0">Superficie · ${esc(i.hisopos||2)} hisopos</p><b style="font-size:18px">${esc(i.superficie)}</b>
       <p class="${i.modo==='operativo'?'warn':'mut'} small" style="margin:6px 0">${esc(modoTxt(i.modo))}${i.instrucciones?' · '+esc(i.instrucciones):''}</p>
       <p class="small" style="margin:4px 0">Rotula cada hisopo: <b>${esc(i.superficie)} · ${esc(fecha(hoy()))} · ${esc(r.hora||ahora())} · ${i.modo==='operativo'?'Operativo':'Verificación limpieza'}</b></p>
       <div class="seg col">${ch.map(([k,t])=>`<label><input type="checkbox" data-p="${P}.checks.${k}"${(r.checks||{})[k]?' checked':''}>${esc(t)}</label>`).join('')}</div>
       <div class="grid2" style="grid-template-columns:130px 1fr;align-items:end"><div><label for="h${i.id}">Hora</label><input type="time" id="h${i.id}" data-p="${P}.hora" value="${esc(r.hora||'')}"></div><div><label class="sr">Resultado</label>${okSeg(P+'.ok',r.ok,['OK','NO OK'],true)}</div></div>
       ${r.ok==='no'?`<label for="c${i.id}">¿Qué ha pasado?</label><textarea id="c${i.id}" data-p="${P}.comentario" style="min-height:60px">${esc(r.comentario||'')}</textarea>`:''}</div>`}
    const a=art(r.codigo);
    return `<div class="accion" style="padding-top:12px"><p class="kick" style="margin:0">Muestra · ${esc(i.clase||'')}</p><b style="font-size:18px">${esc([i.codigo,(i.producto&&i.producto.descripcion)||i.descripcion].filter(Boolean).join(' · ')||i.clase)}</b>
      <p class="mut small" style="margin:6px 0">Cantidad: <b>${esc(i.cantidad||'')}</b>${i.instrucciones?' · '+esc(i.instrucciones):''}</p>
      <div class="grid2"><div><label for="cd${i.id}">Código <span class="opt-t">(opcional)</span></label><input type="text" id="cd${i.id}" list="codigos" data-p="${P}.codigo" data-pb="pb${i.id}" autocomplete="off" value="${esc(r.codigo||'')}"></div><div><label for="lt${i.id}">Lote</label><input type="text" id="lt${i.id}" data-p="${P}.lote" autocapitalize="characters" value="${esc(r.lote||'')}"></div></div>
      <div id="pb${i.id}">${a?`<div class="prod"><b>${esc(a.d)}</b><div class="meta">${esc(a.t)}</div></div>`:''}</div>
      <label for="ds${i.id}">Descripción de lo que has cogido <span class="opt-t">(si no tiene código)</span></label><input type="text" id="ds${i.id}" data-p="${P}.descripcion" value="${esc(r.descripcion||'')}">
      <div class="grid2" style="grid-template-columns:130px 1fr;align-items:end"><div><label for="h${i.id}">Hora</label><input type="time" id="h${i.id}" data-p="${P}.hora" value="${esc(r.hora||'')}"></div><div><label class="sr">Resultado</label>${okSeg(P+'.ok',r.ok,['OK','NO OK'],true)}</div></div>
      ${r.ok==='no'?`<label for="c${i.id}">¿Qué ha pasado?</label><textarea id="c${i.id}" data-p="${P}.comentario" style="min-height:60px">${esc(r.comentario||'')}</textarea>`:''}</div>`};
  return `<p class="kick">${esc(m.numero)} · ${esc(fecha(m.fecha))}${m.turno_previsto?' · turno '+esc(m.turno_previsto):''}</p><h2>Toma de muestras</h2>
  ${m.instrucciones?`<p class="warn">${esc(m.instrucciones)}</p>`:''}
  <p class="mut small">OK = toma hecha según el procedimiento. NO OK = no se ha podido hacer o no se ha hecho bien.</p>
  ${listaCodigos()}${(m.items||[]).map(it).join('')}
  <fieldset><legend>Al terminar</legend><label class="seg col" style="display:block"><span style="display:flex;gap:10px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--soft)"><input type="checkbox" data-f="congelador" data-r style="width:24px;height:24px;position:static;opacity:1;pointer-events:auto"${d.congelador?' checked':''}><b>He dejado todas las muestras en el congelador del departamento de Calidad</b></span></label></fieldset>
  ${errHTML()}
  <div class="row"><button data-act="ir" data-v="tmList">← Volver</button><span class="sp"></span><button class="pri" data-act="guardar">Guardar toma de muestras</button></div>`};

// ================= Otras tareas =================
V.otList=()=>{const L=S.otList;
  return `<h2>Otras tareas</h2><p class="mut">Lo que te ha encargado Calidad. Solo las ves tú.</p>
  ${L==null?'<p class="mut">Cargando…</p>':L.length?`<ul class="res-list">${L.map(r=>`<li><button data-act="abrirOT" data-id="${r.id}"><b>${esc(fecha(r.fecha))}</b><span style="flex:1">${esc(r.titulo)}<br><span class="mut small">${esc(r.numero)}${r.turno_previsto?' · turno '+esc(r.turno_previsto):''}${r.fecha>hoy()?' · para más adelante':r.fecha<hoy()?' · atrasada':''}${(r.adjuntos||[]).length?' · '+r.adjuntos.length+' adjunto'+(r.adjuntos.length>1?'s':''):''}</span></span></button></li>`).join('')}</ul>`:'<p class="okbox">No tienes tareas pendientes.</p>'}
  <div class="row"><button data-act="menu">Volver al menú</button></div>`};
V.ot=()=>{const r=S.ot,d=S.d;
  return `<p class="kick">${esc(r.numero)} · ${esc(fecha(r.fecha))}${r.turno_previsto?' · turno '+esc(r.turno_previsto):''}</p><h2>${esc(r.titulo)}</h2>
  ${r.instrucciones?`<div class="blk" style="white-space:pre-wrap">${esc(r.instrucciones)}</div>`:''}
  ${(r.adjuntos||[]).length?`<p class="kick" style="margin:14px 0 6px">Adjuntos</p><div id="otadj">${S.otAdj?otAdjHTML(r):'<p class="mut small">Cargando…</p>'}</div>`:''}
  <fieldset><legend>Resultado</legend>${okSeg('ok',d.ok)}<p class="mut small" style="margin:6px 0 0">OK = hecha y todo bien. NO OK = no se ha podido hacer o se ha encontrado algún problema.</p></fieldset>
  <label for="otres">${d.ok==='no'?'¿Qué ha pasado?':'Comentario <span class="opt-t">(opcional)</span>'}</label><textarea id="otres" data-f="respuesta">${esc(d.respuesta||'')}</textarea>
  <label>Fotos</label>${fotosHTML(r.pide_foto)}
  ${errHTML()}
  <div class="row"><button data-act="ir" data-v="otList">← Volver</button><span class="sp"></span><button class="pri" data-act="guardar">Guardar</button></div>`};
const otAdjHTML=r=>(r.adjuntos||[]).map((a,i)=>{const u=(S.otAdj||[])[i];return a.tipo==='pdf'?`<p style="margin:4px 0">${u?`<a href="${esc(u)}" target="_blank" rel="noopener">📄 ${esc(a.nombre)}</a>`:esc(a.nombre)}</p>`:(u?`<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${esc(a.nombre)}" style="max-width:100%;border-radius:10px;border:1px solid var(--line);margin:4px 0"></a>`:'')}).join('');
async function abrirOT(r){S.ot=r;S.otAdj=null;S.d={cid:uid(),ok:'',respuesta:''};S.fotos=[];S.err='';go('ot');
  if((r.adjuntos||[]).length){const {data}=await sb.storage.from('estandar').createSignedUrls(r.adjuntos.map(a=>a.path),3600);S.otAdj=(data||[]).map(x=>x&&x.signedUrl);const g=$('#otadj');if(g&&S.ot===r)g.innerHTML=otAdjHTML(r)}}
async function cargarOTList(){const {data}=await sb.from('tareas').select('*').eq('estado','Pendiente').eq('asignado',S.user.id).order('fecha');S.otList=data||[];if(S.view==='otList')rerender()}

V.done=()=>`<div class="done"><p class="kick">Guardado</p><h2>${esc(S.ok.titulo)}</h2><div class="big">${esc(S.ok.numero)}</div><p class="mut">${esc(S.ok.nota||'')}</p>
  ${S.ok.alerta?`<div class="warn" style="text-align:left${S.ok.alertaRoja?';background:#FBDAD6;border-color:#E63A26;color:#7a1a0e':''}">${S.ok.alerta}</div>`:''}
  ${S.ok.loteAbierto?`<p class="mut small">El lote <b>${esc(S.ok.loteAbierto.lote)}</b> sigue en curso: el próximo control toca en ${C.pqsCadaHoras} h. Si ya ha terminado, ciérralo.</p>`:''}
  <div class="row" style="justify-content:center">${S.ok.loteAbierto?`<button data-act="cerrarLote" data-id="${esc(S.ok.loteAbierto.id)}">Cerrar lote ${esc(S.ok.loteAbierto.lote)}</button>`:''}${S.ok.incidencia?'<button data-act="incDesdePQS">Abrir incidencia</button>':''}${S.ok.v?`<button data-act="nueva" data-v="${S.ok.v}">Registrar otro</button>`:''}<button class="pri" data-act="menu">Volver al menú</button></div></div>`;

// ================= Consultar artículo =================
V.art=()=>{const cur=S.stack[S.stack.length-1];
  if(!S.maestroOk)return `<h2>Consultar artículo</h2><p class="warn">Todavía no se ha cargado el maestro de artículos. Avisa a Calidad.</p><div class="row"><button data-act="menu">Volver</button></div>`;
  if(cur)return ficha(art(cur));
  const R=buscar(S.q);
  return `<h2>Consultar artículo</h2><p class="mut">Escribe un código o parte del nombre.</p>
   <label for="q" class="sr">Buscar</label><input type="search" id="q" value="${esc(S.q)}" placeholder="Código o parte del nombre" autocomplete="off">
   <ul class="res-list" id="res">${resList(R)}</ul><div class="row"><button data-act="menu">Volver al menú</button></div>`};
const resList=R=>S.q.trim()?(R.length?R.map(a=>`<li><button data-act="ver" data-c="${esc(a.c)}"><b>${esc(a.c)}</b><span style="flex:1">${esc(a.d)}<br><span class="mut small">${esc(a.t)}${a.cli?' · '+esc(a.cli):''}</span></span>${estadoPill(a.e)}</button></li>`).join(''):'<li class="mut">No hay ningún artículo con ese código o nombre.</li>'):'';
function ficha(a){
  if(!a)return `<p class="warn">Ese código no está en el maestro.</p><div class="row"><button data-act="atras">Atrás</button></div>`;
  const kv=[['Tipo',a.t],['Cliente / marca',a.cli],['Fruta',a.fru],['Formato',a.fmt],['EAN-13',a.ean],['DUN-14',a.dun],['Sustituido por',a.sus]].filter(x=>x[1]);
  const L=(a.comp||[]),usos=dondeSeUsa(a.c);
  const item=i=>{const x=art(i.c);return `<li>${x?`<button class="code" data-act="ver" data-c="${esc(i.c)}">${esc(i.c)}</button>`:`<span class="pill">${esc(i.c)}</span>`}<span class="d">${esc((x&&x.d)||i.d)} ${x&&/OBSOLETO|BAJA/.test(K(x.e))?estadoPill(x.e):''}</span><span class="q">${i.q!=null?esc(String(i.q).replace('.',','))+' '+esc(i.u):''}</span></li>`};
  return `<div class="ficha"><div class="row" style="margin-top:0"><button data-act="atras">← Atrás</button>${S.stack.length>1?'<button data-act="buscarDeNuevo">Nueva búsqueda</button>':''}</div>
   <p class="kick" style="margin-top:16px">${esc(a.c)}</p><h3>${esc(a.d)}</h3>${estadoPill(a.e)}
   <dl class="kv">${kv.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
   ${(a.prov||[]).length?`<h4 style="margin:16px 0 4px">Proveedores</h4><ul class="bom">${a.prov.map(p=>`<li><span class="d">${esc(p.p)}</span><span class="q">${esc(p.cp&&p.cp!=='N/A'?'Cód. '+p.cp:'')}</span>${p.e&&K(p.e)!=='ACTIVO'?estadoPill(p.e):''}</li>`).join('')}</ul>`:''}
   ${L.length?`<h4 style="margin:16px 0 4px">${a.t==='Producto final'?'Materiales por unidad de consumo':a.t==='Caja mixta'?'Productos que lleva':'Receta (por 100 kg)'}</h4>
     ${L.length>1?L.map(f=>`<div class="formula"><h4>Fórmula ${esc(f.f)}</h4><ul class="bom">${f.items.map(item).join('')}</ul></div>`).join(''):`<ul class="bom">${L[0].items.map(item).join('')}</ul>`}`:''}
   ${usos.length?`<details style="margin-top:16px"><summary style="cursor:pointer;font-weight:600">Se usa en ${usos.length} artículo${usos.length>1?'s':''}</summary><ul class="res-list">${usos.map(u=>`<li><button data-act="ver" data-c="${esc(u.c)}"><b>${esc(u.c)}</b><span style="flex:1">${esc(u.d)}</span>${estadoPill(u.e)}</button></li>`).join('')}</ul></details>`:''}
   <p class="mut small" style="margin-top:18px">Maestro: ${esc(VC.maestro().archivo)} · cargado el ${esc(fechaHora(VC.maestro().cargado))}</p></div>`;
}

// ================= Mis registros =================
const TIPOS={mt:['muestras_lote','Muestroteca y degustaciones'],ba:['banado','Control calidad bañado'],inc:['incidencias','Incidencia'],rx:['rayosx','Rayos X'],ld:['limpiezas','Limpieza'],po:['preoperativos','Preoperativo'],pqs:['pqs','Control calidad envasado'],ot:['tareas','Otra tarea']};
const resumenReg=r=>({inc:()=>r.tipo||'Incidencia',rx:()=>'Rayos X · '+(r.encontrado?(r.hallazgo||'Encontrado'):'Nada encontrado'),ld:()=>'Limpieza · '+corto(r.maquina)+' · '+(r.inspeccion||''),po:()=>'Preoperativo '+(r.area||'')+' · '+corto(r.maquina)+(r.realizado===false?' · no hecho':r.correcto===false?' · NO OK':' · OK'),pqs:()=>'Calidad envasado · '+corto(r.linea),mt:()=>'Muestroteca · lote '+(r.lote||'')+(r.cerrado?' · terminado':' · abierto'),ba:()=>'Calidad bañado · '+corto(r.linea)+' · '+(r.resultado||''),ot:()=>'Tarea · '+(r.titulo||'')+' · '+(r.estado||'')})[r.t]();
V.mis=()=>{if(!S.mis)return '<h2>Registros del equipo</h2><p class="mut">Cargando…</p>';
  const L=S.misMios?S.mis.filter(r=>r.usuario===S.user.id):S.mis,dias=[...new Set(L.map(r=>r.fecha))];
  return `<h2>Registros del equipo</h2><p class="mut">Lo que habéis registrado todos los volantes en los últimos 7 días.</p>
  <div class="seg" style="margin:10px 0" role="radiogroup"><label><input type="radio" name="mios" data-act="misFiltro" value="0"${S.misMios?'':' checked'}>Todos</label><label><input type="radio" name="mios" data-act="misFiltro" value="1"${S.misMios?' checked':''}>Solo los míos</label></div>
  ${L.length?dias.map(dd=>`<p class="kick" style="margin:18px 0 4px">${esc(fecha(dd))}</p><ul class="res-list" style="margin:0">${L.filter(r=>r.fecha===dd).map(r=>`<li><button data-act="verReg" data-id="${r.id}"><b>${esc(r.numero)}</b><span style="flex:1">${esc(resumenReg(r))}<br><span class="mut small">${esc(r.hora||ahora(new Date(r.creado)))} · <b>${esc(r.volante||'')}</b>${r.turno?' · '+esc(r.turno):''} · ${esc((r.producto&&r.producto.descripcion)||r.codigo||r.lote||corto(r.maquina)||'')}</span></span>${r.t==='inc'?`<span class="pill ${r.estado==='Cerrada'?'ok':'warn'}">${esc(r.estado)}</span>`:(r.revisado?'<span class="pill ok">Revisado</span>':'')}</button></li>`).join('')}</ul>`).join(''):'<p class="mut">No hay registros en estos días.</p>'}
  <div class="row"><button data-act="menu">Volver al menú</button></div>`};
V.reg=()=>{const r=S.reg;const p=r.producto||{},prod=[r.codigo,p.descripcion,p.cliente].filter(Boolean).join(' · ');
  const rows={inc:[['Fecha',fecha(r.fecha)+' '+(r.hora||'')],['Área',r.area],['Tipo',r.tipo],['Producto',prod],['Lote',r.lote],['Cantidad',VC.cantTxt(r)],['Descripción',r.descripcion],['Origen',r.origen],['Magnitud',r.magnitud],['Acción correctiva',VC.accionesTxt(r)],['¿Mercancía bloqueada?',r.bloqueo?'Sí':'No'],['Estado',r.estado],['Decisión de Calidad',r.liberacion||'']],
   rx:[['Fecha',fecha(r.fecha)+' '+(r.hora||'')],['Producto',prod],['Lote',r.lote],['¿Encontrado?',r.encontrado?'Sí':'No'],['Qué',r.hallazgo||''],['Descripción',r.detalle||'']],
   ld:[['Fecha',fecha(r.fecha)],['Línea / Máquina',[r.maquina,r.molde].filter(Boolean).join(' · ')],['Motivo',[r.motivo,r.motivo_detalle].filter(Boolean).join(': ')],['Inspección visual',r.inspeccion],['Acción correctiva',r.accion],['Realizado por',r.realizado_por],['Línea liberada',r.liberada?'Sí':'No'],['Observaciones',r.observaciones]],
   po:[['Fecha',fecha(r.fecha)+' '+(r.hora||'')],['Área',r.area],['Línea / máquina',r.maquina],['OF',r.orden],['¿Hecho?',r.realizado?'Sí':'No'],['¿Bien hecho?',r.realizado?(r.correcto?'OK':'NO OK'):''],['Puntos',(r.puntos||[]).join(', ')],['Detectado',r.detalle]],
   ba:[['Fecha',fecha(r.fecha)+' '+(r.hora||'')],['Línea',r.linea],['Semielaborado',prod],['OF / lote',r.orden],['Piezas',`${r.verde} verde · ${r.ambar} ámbar · ${r.rojo} rojo (de ${r.piezas})`],['Resultado',r.resultado],['Comentarios',r.comentarios]],
   mt:[['Fecha',fecha(r.fecha)],['Producto',prod],['Lote',r.lote],...C.degustaciones.map(m=>{const x=(r.degustacion||{})[K(m)];return ['Degustación '+m.toLowerCase(),x?(x.ok?'Cogida '+(x.hora||'')+' · '+(x.quien||''):'No cogida · '+(x.quien||'')):'Pendiente']}),['Muestroteca',r.muestroteca==null?'Pendiente':`${r.muestroteca} de ${C.muestrotecaUds}`],['Comentarios',r.comentarios],['Estado',r.cerrado?'Terminado por '+(r.cerrado_por||''):'Abierto']],
   ot:[['Tarea',r.titulo],['Instrucciones',r.instrucciones],['Resultado',r.estado],['Qué ha pasado / comentario',r.respuesta],['Hecha',fechaHora(r.completado_en)]],
   pqs:[['Fecha',fecha(r.fecha)+' '+(r.hora||'')],['Línea',r.linea],['Producto',prod],['Lote',r.lote],['Botes',String(r.n_botes||'')],['Resultado producto',r.resumen?`${r.resumen.prod[3]} verde · ${r.resumen.prod[2]} ámbar · ${r.resumen.prod[1]} rojo`:''],['Resultado envase',r.resumen?`${r.resumen.pack[3]} verde · ${r.resumen.pack[2]} ámbar · ${r.resumen.pack[1]} rojo`:''],['Comentarios',r.comentarios]]}[r.t];
  return `<p class="kick">${esc(TIPOS[r.t][1])}</p><h2>${esc(r.numero)}</h2><p class="mut small">Hecho por <b>${esc(r.volante||'')}</b>${r.turno?' · turno '+esc(r.turno):''}${r.coordinador?' · coord. '+esc(r.coordinador):''}</p><dl class="det">${[...rows,['Comentario de Calidad',r.comentario||'']].filter(x=>x[1]).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl><div class="row"><button data-act="mis">← Volver</button></div>`};

function render(){cabecera();app.innerHTML=(V[S.view]||V.menu)();
  const f=$('#flogin');if(f)f.onsubmit=e=>{e.preventDefault();entrar(f)};}

// ================= Borradores =================
function nuevoBorrador(v){const b={cid:uid()};
  if(v==='inc')return {...b,conprod:'',accion:'',acciones:[{que:'',hora:ahora(),quien:''}],bloqueo:'',unidad:C.unidades[0]};
  if(v==='rx')return {...b,hora:ahora(),encontrado:''};
  if(v==='ld')return {...b,fecha:hoy()};
  if(v==='po')return {...b,area:'',puntos:{}};
  if(v==='pqs')return {...b,paso:'cab',hora:ahora(),botes:[],i:0};
  if(v==='mtNew')return {...b,fecha:hoy()};
  if(v==='ba')return {...b,hora:ahora(),def:{}};
  return b;
}
function guardarBorrador(){if(['inc','rx','ld','po','pqs','mtNew','ba'].includes(S.view))try{sessionStorage.setItem(DKEY(),JSON.stringify(S.d))}catch(e){}}
function borrarBorrador(v){try{sessionStorage.removeItem(DKEY(v))}catch(e){}}
async function abrirNuevo(v,pre){
  if(v==='pqs'||v==='ba'){busy(true,'Cargando estándar…');await cargarEstandar();busy(false)}
  if(v==='ba'){S.baSug=null;sugerirBanado()}
  S.view=v;let d=null;try{d=JSON.parse(sessionStorage.getItem(DKEY())||'null')}catch(e){}
  S.d=d||Object.assign(nuevoBorrador(v),pre||{});S.fotos=[];S.err='';render();window.scrollTo(0,0);
  if(d&&!S.silencio)toast('Se ha recuperado lo que estabas escribiendo');S.silencio=false;

}

// ================= Validación =================
function validar(){
  const d=S.d,falta=[];
  const req=(ok,msg,id)=>{if(!ok){falta.push(msg);if(id){const el=document.getElementById(id);if(el)el.classList.add('invalid')}}};
  document.querySelectorAll('.invalid').forEach(e=>e.classList.remove('invalid'));
  const t=x=>(x||'').trim();
  const v=S.view;
  if(v==='inc'){
    req(d.area,'el área','area');req(d.tipo,'el tipo','tipo');req(t(d.descripcion),'la descripción','desc');req(t(d.origen),'el origen','origen');req(d.magnitud,'la magnitud');
    req(d.conprod,'si afecta a un producto');
    if(d.conprod==='si'){req(K(d.codigo),'el código del producto','codigo');if(K(d.codigo)&&!art(d.codigo))req(t(d.pnom),'el nombre del producto','pnom');req(t(d.lote),'el lote','lote')}
    req(d.accion,'la acción correctiva');
    if(d.accion==='si')d.acciones.forEach((a,i)=>{req(t(a.que),`qué se ha hecho (acción ${i+1})`,'aq'+i);req(a.hora,`la hora (acción ${i+1})`,'ah'+i);req(t(a.quien),`quién se ha encargado (acción ${i+1})`,'aw'+i)});
    req(d.bloqueo,'si se ha bloqueado mercancía');req(S.fotos.length,'al menos una foto');
  }else if(v==='rx'){
    req(K(d.codigo),'el código del producto','codigo');if(K(d.codigo)&&!art(d.codigo))req(t(d.pnom),'el nombre del producto','pnom');
    req(t(d.lote),'el lote','lote');req(d.hora,'la hora','hora');req(d.encontrado,'si se ha encontrado algo');
    if(d.encontrado==='si'){req(d.hallazgo,'qué se ha encontrado','hall');if(d.hallazgo==='Otro')req(t(d.detalle),'la descripción de lo encontrado','det');req(S.fotos.length,'la foto de lo encontrado')}
  }else if(v==='ld'){
    req(d.fecha,'la fecha','fecha');req(d.maquina,'la línea o máquina','maquina');if(/envaseff/i.test(d.maquina||''))req(d.molde,'el transportador de moldes');
    req(d.motivo,'el motivo');if(/extraordinaria/i.test(d.motivo||''))req(t(d.motivo_detalle),'por qué es extraordinaria','mdet');
    req(t(d.realizado_por),'quién ha limpiado','rpor');req(d.inspeccion,'la inspección visual');
    if(d.inspeccion==='NOK'){req(t(d.accion),'la acción correctiva','acc');req(S.fotos.length,'una foto')}
    req(d.liberada,'si la línea queda liberada');
  }else if(v==='po'){
    req(d.area,'el área');req(d.maquina,'la línea o máquina','maquina');if(/envaseff/i.test(d.maquina||''))req(d.molde,'el transportador de moldes');
    req(d.realizado,'si está hecho el preoperativo');if(d.realizado==='si')req(d.correcto,'si está bien hecho');
    if(d.realizado==='no'||d.correcto==='no'){if(d.correcto==='no')req(Object.values(d.puntos||{}).some(Boolean),'qué punto falla');req(t(d.detalle),'lo que has detectado','det')}
  }else if(v==='pqs'){
    if(d.paso==='cab'){req(d.linea,'la línea','linea');if(/envaseff/i.test(d.linea||''))req(d.molde,'el transportador de moldes');
      req(art(d.codigo),'un código de producto del maestro','codigo');req(t(d.lote),'el lote','lote');req(d.hora,'la hora','hora')}
    else if(d.paso==='bote'){const b=d.botes[d.i];req(b.piezas!==''&&b.piezas!=null,'el número de piezas');
      const malo=attrs(d.envase).some(a=>{const x=valor(b,a);return x===1||x===2});if(malo)req(t(b.com),'el comentario del bote (hay ámbar o rojo)','bcom')}
  }else if(v==='ba'){
    req(d.linea,'la línea de bañado','linea');req(art(d.codigo)||(K(d.codigo)&&t(d.pnom)),'el código del semielaborado','codigo');req(d.hora,'la hora','hora');
    const c=baCuenta(d);req(c.v>=0,`que no haya más de ${C.banadoPiezas} piezas contadas`);if(d.def.otros&&(d.def.otros.a||d.def.otros.r))req(t(d.comentarios),'qué es «Otros» en los comentarios','bcom');
  }else if(v==='mtNew'){
    req(art(d.codigo)||(K(d.codigo)&&t(d.pnom)),'el código del producto','codigo');req(t(d.lote),'el lote','lote');req(d.fecha,'la fecha','fecha');
  }else if(v==='ot'){
    req(d.ok,'el resultado (OK o NO OK)');if(d.ok==='no')req(t(d.respuesta),'qué ha pasado','otres');if(S.ot.pide_foto)req(S.fotos.length,'la foto');
  }else if(v==='tm'){
    (S.tm.items||[]).forEach((i,n)=>{const r=d.res[i.id]||{},nm=i.tipo==='superficie'?i.superficie:(i.clase||'muestra');
      req(r.ok,`el resultado de «${nm}»`);req(r.hora,`la hora de «${nm}»`,'h'+i.id);
      if(r.ok==='si'&&i.tipo==='superficie'){const ch=TM_CHECKS.filter(([k])=>!(i.modo==='operativo'&&k==='verif'));req(ch.every(([k])=>(r.checks||{})[k]),`marcar las comprobaciones de «${nm}» (si no se han hecho, es NO OK)`)}
      if(i.tipo==='muestra'&&r.ok==='si'){req(t(r.lote),`el lote de «${nm}»`,'lt'+i.id);if(!art(r.codigo))req(t(r.descripcion),`la descripción de «${nm}»`,'ds'+i.id)}
      if(r.ok==='no')req(t(r.comentario),`qué ha pasado en «${nm}»`,'c'+i.id)});
    req(d.congelador,'confirmar que las muestras están en el congelador de Calidad');
  }
  return falta;
}
function mostrarFalta(falta){S.err='Falta: '+falta.join(', ')+'.';const e=$('.err');if(e)e.textContent=S.err;else render();validar();const x=$('.invalid')||$('.err');if(x)x.scrollIntoView({behavior:'smooth',block:'center'})}

// ================= Guardar =================
async function subirFotos(d){const fotos=[];
  for(let i=0;i<S.fotos.length;i++){const path=`${S.user.id}/${d.cid}/${i+1}.jpg`;
    const {error}=await sb.storage.from('fotos').upload(path,S.fotos[i].blob,{contentType:'image/jpeg',upsert:true});
    if(error)throw new Error('No se ha podido subir la foto '+(i+1));fotos.push(path)}
  return fotos}
async function guardar(){
  const falta=validar();if(falta.length)return mostrarFalta(falta);
  S.err='';const d=S.d,v=S.view,J=S.jornada,t=x=>(x||'').trim();
  busy(true,S.fotos.length?'Subiendo fotos…':'Guardando…');
  try{
    if(v==='ot'){
      const fotos=await subirFotos(d);
      const {data,error}=await sb.rpc('completar_tarea',{p_id:S.ot.id,p_ok:d.ok==='si',p_respuesta:t(d.respuesta)||null,p_fotos:fotos,p_turno:J.turno,p_coordinador:J.coordinador});
      if(error)throw error;
      S.fotos=[];S.ok={numero:data,titulo:'Tarea registrada',nota:d.ok==='si'?'Gracias. Calidad ya lo ve en su panel.':'Calidad verá que la tarea ha salido NO OK.'};busy(false);return go('done');
    }
    if(v==='tm'){
      const res={};(S.tm.items||[]).forEach(i=>{const r=d.res[i.id]||{},a=art(r.codigo);res[i.id]={ok:r.ok==='si',hora:r.hora,checks:TM_CHECKS.filter(([k])=>(r.checks||{})[k]).map(([,x])=>x),comentario:t(r.comentario)||null,lote:t(r.lote)||null,codigo:K(r.codigo)||null,descripcion:a?a.d:(t(r.descripcion)||null),volante:S.perfil.nombre}});
      const {data,error}=await sb.rpc('completar_muestreo',{p_id:S.tm.id,p_resultados:res,p_congelador:true,p_turno:J.turno,p_coordinador:J.coordinador});
      if(error)throw error;
      const nok=Object.values(res).some(r=>!r.ok);
      S.ok={numero:data,titulo:'Toma de muestras registrada',nota:nok?'Calidad verá las tomas NO OK.':'Gracias. Calidad ya lo ve en su panel.'};busy(false);return go('done');
    }
    if(v==='mtNew'){
      const {data,error}=await sb.from('muestras_lote').insert({codigo:K(d.codigo),producto:resumenProd(d),lote:t(d.lote),fecha:d.fecha,turno:J.turno,coordinador:J.coordinador,degustacion:{}}).select('*').single();
      if(error)throw error;borrarBorrador('mtNew');busy(false);return abrirMT(data);
    }
    const fotos=await subirFotos(d);busy(true,'Guardando…');
    const base={volante:S.perfil.nombre,turno:J.turno,coordinador:J.coordinador,fotos};
    let rec,tabla,ok={v};
    if(v==='inc'){tabla='incidencias';const p=d.conprod==='si',cant=p&&d.cantidad!==''&&d.cantidad!=null;
      rec={...base,fecha:hoy(),hora:ahora(),area:d.area,tipo:d.tipo,descripcion:t(d.descripcion),origen:t(d.origen),magnitud:d.magnitud,
        codigo:p?K(d.codigo):null,producto:p?resumenProd(d):null,lote:p?t(d.lote):null,cantidad:cant?+d.cantidad:null,unidad:cant?d.unidad:null,
        sin_accion:d.accion==='no',acciones:d.accion==='si'?d.acciones.map(a=>({que:t(a.que),hora:a.hora,quien:t(a.quien)})):[],
        bloqueo:d.bloqueo==='si',registro:regTxt('incidencias')};
      ok.titulo='Incidencia registrada';ok.nota=rec.bloqueo?'Calidad verá que hay mercancía bloqueada pendiente de decisión.':'Calidad ya puede verla en su panel.';
    }else if(v==='rx'){tabla='rayosx';
      rec={...base,fecha:hoy(),hora:d.hora,codigo:K(d.codigo),producto:resumenProd(d),lote:t(d.lote),encontrado:d.encontrado==='si',hallazgo:d.encontrado==='si'?d.hallazgo:null,detalle:d.encontrado==='si'?t(d.detalle):null,fotos:d.encontrado==='si'?fotos:[],registro:regTxt('rayosx')};
      ok.titulo='Rechazo registrado';ok.nota=rec.encontrado?'Calidad recibirá el aviso de lo encontrado.':'';
    }else if(v==='ld'){tabla='limpiezas';
      rec={...base,fecha:d.fecha,maquina:d.maquina,grupo:grupoDe(d.maquina),molde:/envaseff/i.test(d.maquina)?d.molde:null,motivo:d.motivo,motivo_detalle:/extraordinaria/i.test(d.motivo)?t(d.motivo_detalle):null,
        inspeccion:d.inspeccion,accion:d.inspeccion==='NOK'?t(d.accion):null,realizado_por:t(d.realizado_por),liberada:d.liberada==='si',observaciones:t(d.observaciones)||null,registro:regTxt('limpiezas')};
      ok.titulo='Verificación de limpieza registrada';ok.nota=rec.liberada?'Línea liberada.':'Línea NO liberada: Calidad recibirá el aviso.';
    }else if(v==='po'){tabla='preoperativos';const A=areaPO(d.area),mal=d.realizado==='no'||d.correcto==='no';
      rec={...base,fecha:hoy(),hora:ahora(),area:d.area,maquina:d.maquina,molde:/envaseff/i.test(d.maquina)?d.molde:null,orden:t(d.orden)||null,
        realizado:d.realizado==='si',correcto:d.realizado==='si'?d.correcto==='si':null,puntos:mal?A.puntos.filter((p,i)=>(d.puntos||{})[i]):[],detalle:mal?t(d.detalle):null,registro:A.registro};
      ok.titulo='Preoperativo verificado';ok.nota=mal?'Calidad recibirá el aviso.':'Todo correcto.';
    }else if(v==='ba'){tabla='banado';const c=baCuenta(d),R=baResultado(c);
      rec={...base,fecha:hoy(),hora:d.hora,linea:d.linea,orden:t(d.orden)||null,codigo:K(d.codigo),producto:resumenProd(d),lote:t(d.orden)||null,piezas:C.banadoPiezas,
        defectos:Object.fromEntries(S.E.banado.map(x=>[x.k,{a:+(d.def[x.k]||{}).a||0,r:+(d.def[x.k]||{}).r||0}])),verde:c.v,ambar:c.a,rojo:c.r,resultado:R.res,comentarios:t(d.comentarios)||null,registro:regTxt('banado')};
      ok.titulo='Control calidad bañado registrado';ok.nota=`${corto(d.linea)}: ${c.v} verde · ${c.a} ámbar · ${c.r} rojo.`;
      if(R.res!=='Verde'){ok.alertaRoja=R.res==='Rojo';ok.alerta=`<b>⚠ Resultado ${R.res.toLowerCase()}: ${R.pd}% de piezas defectuosas (${c.a} ámbar · ${c.r} rojo de ${C.banadoPiezas}).</b><br>Avisa al coordinador de bañado para que revise la línea. Calidad ya lo ve en su panel.`}
    }else if(v==='pqs'){tabla='pqs';const st=statsBotes(d.botes);
      const {data:abiertos}=await sb.from('pqs_lotes').select('*').eq('abierto',true).eq('linea',d.linea).eq('codigo',K(d.codigo)).eq('lote',t(d.lote));
      let LT=(abiertos||[])[0];
      if(!LT){const {data:nl,error:el}=await sb.from('pqs_lotes').insert({linea:d.linea,molde:/envaseff/i.test(d.linea)?d.molde:null,codigo:K(d.codigo),producto:resumenProd(d),lote:t(d.lote),turno:J.turno}).select('*').single();if(el)throw el;LT=nl}
      ok.loteAbierto={id:LT.id,lote:LT.lote,linea:LT.linea};
      rec={...base,lote_id:LT.id,fecha:hoy(),hora:d.hora,momento:null,linea:d.linea,molde:/envaseff/i.test(d.linea)?d.molde:null,codigo:K(d.codigo),producto:resumenProd(d),lote:t(d.lote),
        envase:d.envase,gramos:d.gramos,n_botes:d.botes.length,botes:d.botes.map(b=>{const f=finales(b);return {n:b.n,piezas:+b.piezas,v:Object.fromEntries(attrs(d.envase).map(a=>[a.k,valor(b,a)])),prod:f.prod,pack:f.pack,com:t(b.com)||null}}),
        resumen:st,comentarios:t(d.comentarios)||null,registro:regTxt('pqs')+' · '+(S.E.version||'')};
      ok.titulo='Control calidad envasado registrado';ok.nota=`Producto: ${st.prod[3]} verde · ${st.prod[2]} ámbar · ${st.prod[1]} rojo. Envase: ${st.pack[3]} · ${st.pack[2]} · ${st.pack[1]}.`;
    }
    const {data,error}=await sb.from(tabla).insert(rec).select('numero').single();
    if(error)throw error;
    ok.numero=data.numero;
    if(v==='pqs')await alertasPQS(rec,ok);
    borrarBorrador(v);S.fotos.forEach(f=>URL.revokeObjectURL(f.url));S.fotos=[];
    S.ok=ok;busy(false);
    if(v==='po'&&(d.paraPQS||d.paraBA)){S.ok=null;toast('Preoperativo guardado ('+data.numero+')');S.silencio=true;return abrirNuevo(d.paraPQS?'pqs':'ba')}
    go('done');
  }catch(e){busy(false);console.error(e);S.err='No se ha podido guardar. Comprueba la conexión y vuelve a pulsar «Guardar». No se ha perdido nada de lo que has escrito.'+(e&&e.message&&/cerrado|hecho|congelador/.test(e.message)?' ('+e.message+')':'');render();const x=$('.err');if(x)x.scrollIntoView({block:'center'})}
}
// Reglas del PQS sobre el lote: rojo > 3% (parar línea) y ámbar > 14% en el turno
async function alertasPQS(rec,ok){
  const {data}=await sb.from('pqs').select('botes,turno,fecha').eq('lote',rec.lote).eq('codigo',rec.codigo);
  const B=(data||[]).flatMap(r=>r.botes||[]),n=B.length;if(!n)return;
  const rojo=B.filter(b=>b.prod===1||b.pack===1).length,BT=(data||[]).filter(r=>r.turno===rec.turno&&r.fecha===rec.fecha).flatMap(r=>r.botes||[]);
  const ambar=BT.filter(b=>(b.prod===2||b.pack===2)&&b.prod!==1&&b.pack!==1).length;
  const pr=pct(rojo,n),pa=pct(ambar,BT.length),U=S.E.umbrales;
  ok.incidencia={codigo:rec.codigo,lote:rec.lote,linea:rec.linea,pr,pa};
  if(pr>U.rojo){ok.alertaRoja=true;ok.alerta=`<b>⚠ Lote ${esc(rec.lote)}: ${pr}% de botes en rojo (máximo ${U.rojo}%).</b><br>Hay que <b>parar la línea</b>, bloquear y seleccionar todo lo producido desde el último control correcto, y avisar al coordinador y a Calidad. Solo se arranca cuando se haya resuelto la causa.`}
  else if(pa>U.ambar){ok.alerta=`<b>⚠ Turno ${esc(rec.turno)}: ${pa}% de botes en ámbar en este lote (máximo ${U.ambar}%).</b><br>Los ámbar pasan a tratarse como rojo: avisa al coordinador y a Calidad.`}
  else ok.incidencia=null;
}
async function abrirMT(r){S.mt=r;const g=r.degustacion||{},deg={};C.degustaciones.forEach(m=>{deg[K(m)]={...(g[K(m)]||{})}});S.d={deg,mtq:r.muestroteca==null?'':String(r.muestroteca),com:r.comentarios||''};S.err='';go('mt')}
async function guardarMT(cerrar){
  const d=S.d,falta=[];
  C.degustaciones.forEach(m=>{const x=d.deg[K(m)];if(x&&x.ok===true&&!x.hora)falta.push('la hora de «'+m+'»')});
  if(cerrar){C.degustaciones.forEach(m=>{const x=d.deg[K(m)];if(!x||x.ok==null)falta.push('si se ha cogido la de «'+m+'»')});if(d.mtq===''||d.mtq==null)falta.push('las unidades de muestroteca');
    const incompleto=C.degustaciones.some(m=>(d.deg[K(m)]||{}).ok===false)||(+d.mtq<C.muestrotecaUds);if(incompleto&&!(d.com||'').trim())falta.push('el comentario de por qué falta alguna unidad')}
  if(falta.length){S.err='Falta: '+falta.join(', ')+'.';return rerender()}
  busy(true);const deg={};Object.entries(d.deg).forEach(([k,x])=>{if(x.ok!=null)deg[k]={ok:x.ok,hora:x.hora||null,quien:x.quien||S.perfil.nombre}});
  const {error}=await sb.rpc('completar_muestras',{p_id:S.mt.id,p_degustacion:deg,p_muestroteca:d.mtq===''?null:+d.mtq,p_comentarios:(d.com||'').trim()||null,p_cerrar:!!cerrar});busy(false);
  if(error){S.err='No se ha podido guardar: '+error.message;return rerender()}
  if(cerrar){S.ok={numero:S.mt.numero,titulo:'Lote '+S.mt.lote+' terminado',nota:'Muestroteca y degustaciones cerradas.'};return go('done')}
  toast('Guardado');S.mtList=null;go('mtList');cargarMTList();
}
async function cargarMTList(){const {data}=await sb.from('muestras_lote').select('*').eq('cerrado',false).order('creado',{ascending:false});S.mtList=data||[];if(S.view==='mtList')rerender()}
async function cargarTMList(){const {data}=await sb.from('muestreos').select('*').eq('estado','Pendiente').order('fecha');S.tmList=data||[];if(S.view==='tmList')rerender()}

// ================= Eventos =================
function limpiarError(){if(S.err){S.err='';const e=app.querySelector('.err');if(e)e.remove()}}
app.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='q'){S.q=t.value;$('#res').innerHTML=resList(buscar(S.q));return}
  if(!S.d||t.type==='radio'||t.type==='checkbox')return;
  if(t.dataset.p){limpiarError();t.classList.remove('invalid');setP(S.d,t.dataset.p,t.value);guardarBorrador();
    if(t.dataset.pb){const a=art(t.value),box=document.getElementById(t.dataset.pb);if(box)box.innerHTML=a?`<div class="prod"><b>${esc(a.d)}</b><div class="meta">${esc(a.t)}</div></div>`:''}
    return}
  const f=t.dataset.f;if(!f)return;
  limpiarError();S.d[f]=t.value;t.classList.remove('invalid');if(['codigo','lote','linea'].includes(f)&&S.d.lote_id)S.d.lote_id=null;guardarBorrador();
  if(f==='codigo'){const pb=$('#prodbox');if(pb)pb.innerHTML=prodBox(S.d.codigo,S.view!=='pqs');const pf=$('#pqsfmt');if(pf)pf.innerHTML=pqsFmt(art(S.d.codigo))}
});
app.addEventListener('change',async e=>{
  const t=e.target;
  if(t.dataset.act==='misFiltro'){S.misMios=t.value==='1';return rerender()}
  if(S.d&&(t.type==='radio'||t.type==='checkbox')&&(t.dataset.f||t.dataset.p)){
    let val=t.type==='checkbox'?t.checked:t.value;
    if(t.dataset.p&&/^deg\.\w+\.ok$/.test(t.dataset.p)){val=t.value==='si';const k=t.dataset.p.split('.')[1];if(val&&!S.d.deg[k].hora)S.d.deg[k].hora=ahora();if(!S.d.deg[k].quien)S.d.deg[k].quien=S.perfil.nombre}
    if(t.dataset.p&&/^res\.[^.]+\.ok$/.test(t.dataset.p)){const k=t.dataset.p.split('.')[1];S.d.res[k]=S.d.res[k]||{};if(!S.d.res[k].hora)S.d.res[k].hora=ahora()}
    S.err='';if(t.dataset.p)setP(S.d,t.dataset.p,val);else S.d[t.dataset.f]=val;if(t.dataset.f==='area'&&S.view==='po'){S.d.maquina='';S.d.molde='';S.d.puntos={}}guardarBorrador();
    if(t.dataset.r!==undefined||t.type==='radio')rerender();return}
  if(t.tagName==='SELECT'&&t.dataset.f&&t.dataset.r!==undefined){S.d[t.dataset.f]=t.value;if(t.dataset.f==='linea')S.d.molde='';if(t.dataset.f==='maquina')S.d.molde='';guardarBorrador();rerender();return}
  if(t.type==='number'&&t.dataset.p&&t.dataset.r!==undefined){setP(S.d,t.dataset.p,t.value);guardarBorrador();rerender();return}
  if(t.dataset.act==='foto'){
    const files=[...t.files].slice(0,C.maxFotos-S.fotos.length);if(!files.length)return;
    busy(true,'Preparando foto…');
    for(const f of files){try{const blob=await VC.reducirFoto(f);S.fotos.push({blob,url:URL.createObjectURL(blob)})}catch(err){toast('No se ha podido leer una foto')}}
    busy(false);rerender();
  }
});
app.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b||b.tagName==='INPUT')return;
  const a=b.dataset.act,d=S.d;
  if(a==='nueva')return abrirNuevo(b.dataset.v);
  if(a==='menu'){S.stack=[];S.d=null;go('menu');return cargarMenu()}
  if(a==='ir'){const v=b.dataset.v;if(v==='art'){S.stack=[];S.q=''}if(v==='mtList'){S.mtList=null;cargarMTList()}if(v==='tmList'){S.tmList=null;cargarTMList()}if(v==='otList'){S.otList=null;cargarOTList()}return go(v)}
  if(a==='cancelar'){if(confirmar())return;borrarBorrador();S.fotos=[];S.d=null;go('menu');return cargarMenu()}
  if(a==='guardar')return guardar();
  if(a==='masAccion'){d.acciones.push({que:'',hora:ahora(),quien:''});guardarBorrador();return rerender()}
  if(a==='quitarAccion'){d.acciones.splice(+b.dataset.i,1);guardarBorrador();return rerender()}
  if(a==='quitarFoto'){const f=S.fotos.splice(+b.dataset.i,1)[0];if(f)URL.revokeObjectURL(f.url);return rerender()}
  // PQS
  if(a==='pqsSeguir'){const p=((S.menu||{}).pqs||[]).find(x=>x.id===b.dataset.id);if(!p)return;
    let dr=null;try{dr=JSON.parse(sessionStorage.getItem(DKEY('pqs'))||'null')}catch(e){}
    if(dr&&dr.paso!=='cab'&&dr.botes&&dr.botes.length){toast('Tienes un control de envasado a medias: termínalo o cancélalo primero');return abrirNuevo('pqs')}
    borrarBorrador('pqs');S.silencio=true;return abrirNuevo('pqs',{lote_id:p.id,linea:p.linea,molde:p.molde||'',codigo:p.codigo||'',lote:p.lote||''})}
  if(a==='cerrarLote'){const p=((S.menu||{}).pqs||[]).find(x=>x.id===b.dataset.id)||(S.ok&&S.ok.loteAbierto&&S.ok.loteAbierto.id===b.dataset.id?S.ok.loteAbierto:null);if(!p)return;
    if(!confirm(`¿Cerrar el lote ${p.lote} (${corto(p.linea)})? Ya no saldrá para continuar ni avisará cada ${C.pqsCadaHoras} h.`))return;
    const com=prompt('Comentario del cierre (opcional):','');if(com===null)return;
    busy(true,'Cerrando lote…');const {error}=await sb.rpc('cerrar_lote_pqs',{p_id:p.id,p_comentario:com.trim()||null});busy(false);
    if(error)return toast('No se ha podido cerrar: '+error.message);toast('Lote '+p.lote+' cerrado');S.ok=null;go('menu');return cargarMenu()}
  if(a==='preopPQS'){guardarBorrador();const pre={area:'Envasado',maquina:d.linea,molde:d.molde,paraPQS:true};S.view='po';borrarBorrador('po');S.d=Object.assign(nuevoBorrador('po'),pre);S.fotos=[];S.err='';render();window.scrollTo(0,0);return}
  if(a==='pqsEmpezar'){const f=validar();if(f.length)return mostrarFalta(f);const ar=art(d.codigo);const nb=cajaDe(ar)||(gramosDe(ar)>=150?12:16);
    if(!d.botes.length||d.botes.length!==nb||d.codigoBotes!==K(d.codigo)){d.envase=envaseDe(ar);d.gramos=gramosDe(ar)||70;d.codigoBotes=K(d.codigo);d.botes=Array.from({length:nb},(_,i)=>nuevoBote(i+1))}
    d.paso='bote';d.i=0;d.open=null;guardarBorrador();return go('pqs')}
  if(a==='baMas'||a==='baMenos'){const k=b.dataset.k,c=b.dataset.c;d.def[k]=d.def[k]||{a:0,r:0};const cu=baCuenta(d);
    if(a==='baMas'){if(cu.v<=0)return toast(`Ya has contado las ${C.banadoPiezas} piezas`);d.def[k][c]=(+d.def[k][c]||0)+1}else d.def[k][c]=Math.max(0,(+d.def[k][c]||0)-1);
    limpiarError();guardarBorrador();return rerender()}
  if(a==='baLinea'){d.linea=b.dataset.l;guardarBorrador();return rerender()}
  if(a==='preopBA'){guardarBorrador();const pre={area:'Bañado',maquina:d.linea,paraBA:true};S.view='po';borrarBorrador('po');S.d=Object.assign(nuevoBorrador('po'),pre);S.fotos=[];S.err='';render();window.scrollTo(0,0);return}
  if(a==='pqsOpen'){d.open=d.open===b.dataset.k?null:b.dataset.k;return rerender()}
  if(a==='pqsVal'){d.botes[d.i].r[b.dataset.k]=+b.dataset.v;d.open=null;limpiarError();guardarBorrador();return rerender()}
  if(a==='pqsIr'){d.paso='bote';d.i=+b.dataset.i;d.open=null;return go('pqs')}
  if(a==='pqsPrev'){if(d.i===0){d.paso='cab';return go('pqs')}d.i--;d.open=null;return go('pqs')}
  if(a==='pqsNext'){const f=validar();if(f.length)return mostrarFalta(f);if(d.i<d.botes.length-1){d.i++;d.open=null}else d.paso='res';guardarBorrador();return go('pqs')}
  if(a==='incDesdePQS'){const x=S.ok.incidencia;await abrirNuevo('inc',{conprod:'si',codigo:x.codigo,lote:x.lote,area:'Calidad',descripcion:`Control calidad envasado ${S.ok.numero} en ${corto(x.linea)}: ${x.pr}% de botes en rojo en el lote; ${x.pa}% en ámbar en el turno.`});return}
  // Muestroteca
  if(a==='abrirMTm'){const r=((S.menu||{}).mtRows||[]).find(x=>x.id===b.dataset.id);if(r)abrirMT(r);return}
  if(a==='abrirTMm'){const m=((S.menu||{}).tmRows||[]).find(x=>x.id===b.dataset.id);if(!m)return;S.tm=m;S.tmList=S.menu.tmRows;S.d={res:{},congelador:false};S.err='';return go('tm')}
  if(a==='abrirMT'){const r=(S.mtList||[]).find(x=>x.id===b.dataset.id);if(r)abrirMT(r);return}
  if(a==='mtGuardar')return guardarMT(false);
  if(a==='mtCerrar')return guardarMT(true);
  // Otras tareas
  if(a==='abrirOT'){const r=[...((S.menu||{}).otRows||[]),...(S.otList||[])].find(x=>x.id===b.dataset.id);if(r)abrirOT(r);return}
  // Toma de muestras
  if(a==='abrirTM'){const m=(S.tmList||[]).find(x=>x.id===b.dataset.id);if(!m)return;S.tm=m;S.d={res:{},congelador:false};S.err='';return go('tm')}
  // Consultar
  if(a==='ver'){S.stack.push(b.dataset.c);render();window.scrollTo(0,0);return}
  if(a==='atras'){S.stack.pop();render();window.scrollTo(0,0);return}
  if(a==='buscarDeNuevo'){S.stack=[];render();return}
  // Cuenta
  if(a==='guardarNombre'){const n=$('#nom').value.trim().replace(/\s+/g,' ');if(n.length<3){S.err='Escribe tu nombre y apellido.';return render()}
    const {data,error}=await sb.from('perfiles').insert({id:S.user.id,nombre:n}).select().single();
    if(error){S.err='No se ha podido guardar. Inténtalo de nuevo.';return render()}S.perfil=data;return go(data.clave_ok?'jornada':'claveNueva')}
  if(a==='guardarJornada'){const tt=(app.querySelector('input[name=turno]:checked')||{}).value,c=($('#coord').value||'').trim();
    if(!tt||!c){S.err='Elige el turno y el coordinador.';return render()}
    S.jornada={turno:tt,coordinador:c,at:Date.now()};localStorage.setItem(JKEY(),JSON.stringify(S.jornada));go('menu');return cargarMenu()}
  if(a==='guardarClave'){const p1=$('#p1').value,p2=$('#p2').value;if(p1.length<8){S.err='Mínimo 8 caracteres.';return render()}if(p1!==p2){S.err='Las dos contraseñas no coinciden.';return render()}
    busy(true);const {error}=await sb.auth.updateUser({password:p1});if(error){busy(false);S.err=/different|same/i.test(error.message)?'Tiene que ser distinta de la anterior.':'No se ha podido cambiar: '+error.message;return render()}
    await sb.from('perfiles').update({clave_ok:true}).eq('id',S.user.id);S.perfil.clave_ok=true;busy(false);toast('Contraseña cambiada');if(!S.jornada)return go('jornada');go('menu');return cargarMenu()}
  if(a==='mis'){S.mis=null;go('mis');const desde=new Date(Date.now()-7*864e5).toISOString().slice(0,10);
    const R=await Promise.all(Object.entries(TIPOS).map(([k,[tb]])=>sb.from(tb).select('*').gte('fecha',desde).order('creado',{ascending:false}).limit(200).then(r=>(r.data||[]).map(x=>({...x,t:k})))));
    S.mis=R.flat().filter(r=>!(r.t==='ot'&&r.estado==='Pendiente')).map(r=>r.t==='ot'?{...r,hora:ahora(new Date(r.completado_en))}:r).sort((x,y)=>String(y.creado).localeCompare(String(x.creado)));if(S.view==='mis')render();return}
  if(a==='verReg'){S.reg=S.mis.find(r=>r.id===b.dataset.id);return go('reg')}
});
document.querySelector('.top').addEventListener('click',e=>{if(e.target.closest('[data-act=salir]')){if(confirmar())return;salir()}});
function confirmar(){return ['inc','rx','ld','po','pqs','mtNew','ba'].includes(S.view)&&S.d&&!confirm('¿Seguro? Se perderá lo que has escrito en este registro.')}
init();
}
