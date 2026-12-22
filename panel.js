// Panel de Calidad · Volante de Calidad · FROOZZ GROUP, S.L.
{
const {C,esc,hoy,ahora,fecha,fechaHora,toast,K,regTxt,accionesTxt,cantTxt}=VC;
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dlg'),dc=$('#dlgc');
const sb=VC.cliente();
const hace=d=>{const x=new Date(Date.now()-d*864e5);return x.toISOString().slice(0,10)};
const TB={ba:'banado',inc:'incidencias',rx:'rayosx',ld:'limpiezas',po:'preoperativos',pqs:'pqs',mt:'muestras_lote',tm:'muestreos',ot:'tareas'};
const S={user:null,tab:'avisos',sub:'equipo',R:{},old:{},perfiles:[],coords:[],L:{},maestro:null,E:null,Emeta:null,lib:{},f:{desde:hace(60),hasta:hoy(),q:'',estado:'',turno:'',volante:''},inf:{tipo:'lib',lote:'',codigo:'',linea:'',turno:''},prog:null,tarea:null,err:'',nuevoMaestro:null};
const opts=(L,v,ph)=>(ph!=null?`<option value="">${esc(ph)}</option>`:'')+L.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const prod=r=>{const p=r.producto||{};return [r.codigo,p.descripcion].filter(Boolean).join(' · ')};
const pend=r=>r.bloqueo&&!r.liberacion;
const corto=m=>String(m||'').replace(/\s*\([^)]*\)/g,'').split(' · ')[0].trim();
const lineaEN=m=>corto(m).replace(/^Línea\s+/i,'').toUpperCase();
const pct=(x,n)=>n?Math.round(1000*x/n)/10:0;
const all=t=>[...(S.R[t]||[]),...(S.old[t]||[]).filter(o=>!(S.R[t]||[]).some(r=>r.id===o.id))];
const COLV={3:'Verde',2:'Ámbar',1:'Rojo',0:'N/A'},CL={3:'cg',2:'ca',1:'cr',0:'cn'};
const chip=v=>v==null?'':`<span class="pill ${CL[v]}">${COLV[v]}</span>`;
const mtIncompleto=r=>C.degustaciones.some(m=>((r.degustacion||{})[K(m)]||{}).ok!==true)||(r.muestroteca??0)<C.muestrotecaUds;

async function init(){
  if(!sb){app.innerHTML='<h2>Falta configurar</h2><p class="mut">Pega la dirección y la clave pública de Supabase en <b>config.js</b>.</p>';return}
  const {data}=await sb.auth.getSession();S.user=data.session&&data.session.user;
  if(S.user)await cargar();else render();
}
const esResp=()=>S.user&&K(S.user.email)===K(C.responsable);
async function cargar(){
  if(!esResp()){render();return}
  app.innerHTML='<p class="mut">Cargando registros…</p>';
  const f=S.f,q=t=>sb.from(TB[t]).select('*').gte('fecha',f.desde).lte('fecha',f.hasta).order('creado',{ascending:false});
  const keys=Object.keys(TB);
  const res=await Promise.all(keys.map(q));
  const err=res.find(r=>r.error);
  if(err){app.innerHTML=`<h2>No se han podido cargar los datos</h2><p class="mut">${esc(err.error.message)}</p><p class="mut">¿Has ejecutado el archivo <b>supabase.sql</b> completo en Supabase?</p>`;return}
  keys.forEach((k,i)=>S.R[k]=res[i].data||[]);
  // Lo pendiente aunque sea anterior al filtro de fechas
  const [ip,rp,lp,pp,mp,tp,bp,pe,co,ma,li,es,lb,lo,ul,ot]=await Promise.all([
    sb.from('incidencias').select('*').eq('bloqueo',true).is('liberacion',null).lt('fecha',f.desde),
    sb.from('rayosx').select('*').eq('encontrado',true).is('revisado',null).lt('fecha',f.desde),
    sb.from('limpiezas').select('*').eq('liberada',false).is('revisado',null).lt('fecha',f.desde),
    sb.from('preoperativos').select('*').is('revisado',null).lt('fecha',f.desde),
    sb.from('muestras_lote').select('*').eq('cerrado',false).lt('fecha',f.desde),
    sb.from('muestreos').select('*').in('estado',['Pendiente','Con incidencias']).lt('fecha',f.desde),
    sb.from('banado').select('*').neq('resultado','Verde').is('revisado',null).lt('fecha',f.desde),
    sb.rpc('listar_usuarios'),
    sb.from('coordinadores').select('*').order('nombre'),
    sb.from('maestro').select('archivo,cargado,datos').eq('id',1).maybeSingle(),
    sb.from('listas').select('*'),
    sb.from('estandar').select('datos,pdf,cargado').eq('id',1).maybeSingle(),
    sb.from('liberaciones').select('*'),
    sb.from('pqs_lotes').select('*').eq('abierto',true).order('creado'),
    sb.from('pqs').select('lote_id,creado').gte('creado',new Date(Date.now()-3*864e5).toISOString()).order('creado',{ascending:false}),
    sb.from('tareas').select('*').in('estado',['Pendiente','NO OK']).lt('fecha',f.desde)]);
  S.old={inc:ip.data||[],rx:rp.data||[],ld:lp.data||[],po:(pp.data||[]).filter(r=>r.realizado===false||r.correcto===false),mt:mp.data||[],tm:tp.data||[],ba:bp.data||[],ot:ot.data||[]};
  S.perfiles=pe.data||[];S.coords=co.data||[];S.claveNueva=S.claveNueva||null;
  S.maestro=ma.data||null;if(ma.data)VC.setMaestro(ma.data.datos);
  S.L={};(li.data||[]).forEach(x=>S.L[x.clave]=x.valores||[]);
  S.Emeta=es.data||null;S.E=(es.data&&es.data.datos)||null;
  S.lib={};(lb.data||[]).forEach(x=>S.lib[x.lote]=x);
  const U={};(ul.data||[]).forEach(r=>{if(r.lote_id&&!U[r.lote_id])U[r.lote_id]=r.creado});
  S.lotes=(lo.data||[]).map(l=>({...l,ultimo:U[l.id]||l.creado}));
  render();
}

// ================= Pestañas =================
const TABS=[['avisos','Avisos'],['pqs','Calidad envasado'],['ba','Calidad bañado'],['inc','Incidencias'],['rx','Rayos X'],['ld','Limpieza'],['po','Preoperativos'],['mt','Muestroteca'],['tm','Toma de muestras'],['ot','Otras tareas'],['informes','Informes'],['ajustes','Ajustes']];
function render(){
  $('#out').hidden=!S.user;
  if(!S.user){app.innerHTML=`<h2>Entrar</h2><p class="mut">Solo para la responsable de Calidad.</p><form id="fl"><label for="em">Email</label><input type="email" id="em" autocomplete="username" value="${esc(C.responsable)}"><label for="pw">Contraseña</label><input type="password" id="pw" autocomplete="current-password">${S.err?`<p class="err">${esc(S.err)}</p>`:''}<div class="row"><button class="pri">Entrar</button></div></form>`;
    $('#fl').onsubmit=async e=>{e.preventDefault();const {data,error}=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});if(error){S.err='Email o contraseña incorrectos.';return render()}S.err='';S.user=data.user;cargar()};return}
  if(!esResp()){app.innerHTML='<h2>Sin acceso</h2><p class="mut">Este panel es solo para la responsable de Calidad. Los volantes registran desde la página principal.</p><div class="row"><a href="./">Ir al portal del volante</a></div>';return}
  const n={avisos:avisosL().filter(x=>x.r).length};Object.keys(TB).forEach(k=>n[k]=(S.R[k]||[]).length);
  app.innerHTML=`<div class="tabs" role="tablist">${TABS.map(([k,t])=>`<button data-tab="${k}" aria-pressed="${S.tab===k}">${esc(t)}${n[k]?`<span class="n">${n[k]}</span>`:''}</button>`).join('')}</div><div id="tab">${VT[S.tab]()}</div>`;
}
const filtros=(extra='',sinVol)=>`<div class="filters"><div><label for="fd">Desde</label><input type="date" id="fd" value="${S.f.desde}"></div><div><label for="fh">Hasta</label><input type="date" id="fh" value="${S.f.hasta}"></div>
  ${sinVol?'':`<div><label for="fv">Volante</label><select id="fv">${opts([...new Set(Object.values(S.R).flat().map(r=>r.volante).filter(Boolean))].sort(),S.f.volante,'Todos')}</select></div>`}
  <div><label for="ft">Turno</label><select id="ft">${opts(C.turnos,S.f.turno,'Todos')}</select></div>${extra}
  <div style="flex:2 1 220px"><label for="fq">Buscar</label><input type="search" id="fq" value="${esc(S.f.q)}" placeholder="Nº, producto, lote, máquina, texto…"></div></div>`;
const estadoSel=(L)=>`<div><label for="fe">Ver</label><select id="fe"><option value="">Todos</option>${L.map(([v,t])=>`<option value="${v}"${S.f.estado===v?' selected':''}>${esc(t)}</option>`).join('')}</select></div>`;
const pasa=r=>{const f=S.f,q=K(f.q);if(f.volante&&r.volante!==f.volante)return false;if(f.turno&&r.turno!==f.turno&&r.turno_previsto!==f.turno)return false;
  if(q&&!K(JSON.stringify(r)).includes(q))return false;return true};
const tabla=(t,L,cols,vacio)=>L.length?`<div class="tscroll"><table class="stack"><thead><tr>${cols.map(c=>`<th>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${L.map(r=>`<tr data-open="${t}:${r.id}">${cols.map(c=>`<td${c[2]?` class="${c[2]}"`:''}>${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<p class="mut">${vacio||'No hay registros con estos filtros.'}</p>`;
const barra=(L,btns)=>`<div class="row" style="margin:0 0 12px"><span class="mut small">${L.length} registro${L.length===1?'':'s'}</span><span class="sp"></span>${btns}</div>`;
const fh=r=>`${esc(fecha(r.fecha))} ${esc(r.hora||'')}`;
const volT=r=>`${esc(r.volante||'')}<br><span class="mut small">${esc(r.turno||'')}${r.coordinador?' · '+esc(r.coordinador):''}</span>`;
const revPill=r=>r.revisado?'<span class="pill ok">Revisado</span>':'';

// ---------- Avisos ----------
function avisosL(){
  const L=[],add=(t,r,txt,roja)=>L.push({t,r,txt,roja});
  all('inc').forEach(r=>{if(pend(r))add('inc',r,'Mercancía bloqueada · pendiente de decisión',true);else if(r.estado!=='Cerrada'&&!r.revisado)add('inc',r,'Incidencia nueva sin revisar')});
  all('rx').forEach(r=>{if(r.encontrado&&!r.revisado)add('rx',r,'Rayos X · se ha encontrado: '+(r.hallazgo||''),true)});
  all('ld').forEach(r=>{if(r.liberada===false&&!r.revisado)add('ld',r,'Limpieza · línea NO liberada: '+corto(r.maquina),true)});
  all('po').forEach(r=>{if((r.realizado===false||r.correcto===false)&&!r.revisado)add('po',r,'Preoperativo '+(r.realizado===false?'sin hacer':'NO OK')+' · '+(r.area||'')+' · '+corto(r.maquina))});
  (S.R.pqs||[]).forEach(r=>{if(!r.revisado&&r.resumen&&(r.resumen.prod[1]||r.resumen.pack[1]))add('pqs',r,`Calidad envasado con ${r.resumen.prod[1]+r.resumen.pack[1]} bote(s) en rojo · ${corto(r.linea)}`,true)});
  all('ba').forEach(r=>{if(r.resultado&&r.resultado!=='Verde'&&!r.revisado)add('ba',r,`Calidad bañado ${r.resultado.toLowerCase()} · ${corto(r.linea)} · ${r.ambar+r.rojo} de ${r.piezas} piezas con defecto`,r.resultado==='Rojo')});
  all('mt').forEach(r=>{if(r.cerrado&&!r.revisado&&mtIncompleto(r))add('mt',r,'Muestroteca / degustación incompleta · lote '+r.lote)});
  all('tm').forEach(r=>{if(r.estado==='Con incidencias'&&!r.revisado)add('tm',r,'Toma de muestras con tomas NO OK',true);else if(r.estado==='Pendiente'&&r.fecha<hoy())add('tm',r,'Toma de muestras sin hacer (programada para el '+fecha(r.fecha)+')')});
  all('ot').forEach(r=>{if(r.estado==='NO OK'&&!r.revisado)add('ot',r,'Otra tarea NO OK · '+r.titulo,true);else if(r.estado==='Pendiente'&&r.fecha<hoy())add('ot',r,'Tarea sin hacer · '+r.titulo+' ('+(r.asignado_nombre||'')+', '+fecha(r.fecha)+')')});
  // Lotes en curso sin control de envasado en más de 2 h
  (S.lotes||[]).forEach(l=>{const t=Date.now()-new Date(l.ultimo).getTime();if(t>C.pqsCadaHoras*3600e3+15*60e3)L.push({txt:`Lote ${l.lote} · ${corto(l.linea)}: sin control de envasado desde ${fechaHora(l.ultimo)}`,info:true})});
  return L.sort((a,b)=>String((b.r||{}).creado||'z').localeCompare(String((a.r||{}).creado||'z')));
}
function vAvisos(){const L=avisosL();
  return `<p class="mut">Un aviso desaparece cuando lo abres y lo das por revisado (o decides la mercancía bloqueada).</p>
  ${L.length?`<div class="tscroll"><table class="stack"><thead><tr><th>Nº</th><th>Fecha</th><th>Aviso</th><th>Producto / máquina</th><th>Volante</th></tr></thead><tbody>${L.map(x=>x.r?`<tr data-open="${x.t}:${x.r.id}"><td class="num">${esc(x.r.numero)}</td><td>${fh(x.r)}</td><td>${x.roja?'<span class="pill no">!</span> ':''}${esc(x.txt)}</td><td>${esc(prod(x.r)||corto(x.r.maquina||x.r.linea||''))}</td><td>${esc(x.r.volante||'')}</td></tr>`:`<tr><td class="num">Envasado</td><td>${esc(fecha(hoy()))}</td><td><span class="pill warn">⏱</span> ${esc(x.txt)}</td><td></td><td></td></tr>`).join('')}</tbody></table></div>`:'<p class="okbox">No hay nada pendiente.</p>'}`}

// ---------- Tablas por tipo ----------
const resumenPQS=r=>r.resumen?`<span class="pill cg">${r.resumen.prod[3]}</span> <span class="pill ca">${r.resumen.prod[2]}</span> <span class="pill cr">${r.resumen.prod[1]}</span>`:'';
const resumenPack=r=>r.resumen?`<span class="pill cg">${r.resumen.pack[3]}</span> <span class="pill ca">${r.resumen.pack[2]}</span> <span class="pill cr">${r.resumen.pack[1]}</span>`:'';
const F={
  inc:()=>S.R.inc.filter(r=>pasa(r)&&(!S.f.estado||(S.f.estado==='bloq'?pend(r):r.estado===S.f.estado))),
  rx:()=>S.R.rx.filter(r=>pasa(r)&&(!S.f.estado||(S.f.estado==='si'?r.encontrado:S.f.estado==='no'?!r.encontrado:r.encontrado&&!r.revisado))),
  ld:()=>S.R.ld.filter(r=>pasa(r)&&(!S.f.estado||(S.f.estado==='nok'?r.inspeccion==='NOK':S.f.estado==='nolib'?r.liberada===false:true))),
  po:()=>S.R.po.filter(r=>pasa(r)&&(!S.f.estado||(S.f.estado==='mal'?(r.realizado===false||r.correcto===false):r.area===S.f.estado))),
  pqs:()=>S.R.pqs.filter(r=>pasa(r)&&(!S.f.estado||(S.f.estado==='rojo'?r.resumen&&(r.resumen.prod[1]||r.resumen.pack[1]):lineaEN(r.linea)===S.f.estado))),
  mt:()=>S.R.mt.filter(r=>pasa(r)&&(!S.f.estado||(S.f.estado==='abierto'?!r.cerrado:S.f.estado==='inc'?r.cerrado&&mtIncompleto(r):r.cerrado))),
  ba:()=>S.R.ba.filter(r=>pasa(r)&&(!S.f.estado||r.resultado===S.f.estado||corto(r.linea)===S.f.estado)),
  tm:()=>S.R.tm.filter(r=>pasa(r)&&(!S.f.estado||r.estado===S.f.estado)),
  ot:()=>S.R.ot.filter(r=>pasa(r)&&(!S.f.estado||r.estado===S.f.estado))
};
const VT={avisos:vAvisos,
 inc:()=>{const L=F.inc();return filtros(estadoSel([['Abierta','Abiertas'],['Cerrada','Cerradas'],['bloq','Bloqueo pendiente']]))+barra(L,`<button data-act="xls" data-x="r2" ${L.length?'':'disabled'}>Excel formato R-2_NC</button><button data-act="xls" data-x="inc" ${L.length?'':'disabled'}>Excel completo</button>`)+
   tabla('inc',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',fh],['Volante · turno',volT],['Área / tipo',r=>`${esc(r.area||'')}<br><span class="mut small">${esc(r.tipo||'')}</span>`],['Producto',r=>esc(prod(r))],['Lote',r=>esc(r.lote||'')],['Magnitud',r=>esc(r.magnitud||'')],['Bloqueo',r=>r.bloqueo?(r.liberacion?`<span class="pill ok">${esc(r.liberacion)}</span>`:'<span class="pill no">Pendiente</span>'):'No'],['Estado',r=>`<span class="pill ${r.estado==='Cerrada'?'ok':'warn'}">${esc(r.estado)}</span>`]])},
 rx:()=>{const L=F.rx(),si=L.filter(r=>r.encontrado).length;return filtros(estadoSel([['si','Con hallazgo'],['no','Sin hallazgo'],['pend','Hallazgo sin revisar']]))+
   `<div class="stats"><div class="stat"><b>${L.length}</b><span>rechazos inspeccionados</span></div><div class="stat"><b style="color:var(--acc)">${si}</b><span>con algo encontrado</span></div><div class="stat"><b>${L.length?Math.round(100*(L.length-si)/L.length):0}%</b><span>falsos rechazos</span></div></div>`+barra(L,`<button data-act="xls" data-x="rx" ${L.length?'':'disabled'}>Excel</button>`)+
   tabla('rx',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',fh],['Volante · turno',volT],['Producto',r=>esc(prod(r))],['Lote',r=>esc(r.lote||'')],['¿Encontrado?',r=>r.encontrado?'<span class="pill no">Sí</span>':'No'],['Qué',r=>esc([r.hallazgo,r.detalle].filter(Boolean).join(' · '))],['Revisado',revPill]])},
 ld:()=>{const L=F.ld();return filtros(estadoSel([['nok','Inspección NOK'],['nolib','No liberadas']]))+barra(L,`<button data-act="xls" data-x="ld" ${L.length?'':'disabled'}>Excel (columnas de tu registro)</button>`)+
   tabla('ld',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',r=>esc(fecha(r.fecha))],['Línea / Máquina',r=>esc([r.maquina,r.molde].filter(Boolean).join(' · '))],['Turno',r=>esc(r.turno||'')],['Motivo',r=>esc([r.motivo,r.motivo_detalle].filter(Boolean).join(': '))],['Inspección',r=>`<span class="pill ${r.inspeccion==='OK'?'ok':'no'}">${esc(r.inspeccion||'')}</span>`],['Realizado por',r=>esc(r.realizado_por||'')],['Verificado por',r=>esc(r.volante||'')],['Liberada',r=>r.liberada?'Sí':'<span class="pill no">No</span>'],['',revPill]])},
 po:()=>{const L=F.po();return filtros(estadoSel([['mal','Sin hacer o NO OK'],...C.preoperativos.map(p=>[p.area,p.area])]))+barra(L,`<button data-act="xls" data-x="po" ${L.length?'':'disabled'}>Excel</button>`)+
   tabla('po',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',fh],['Volante · turno',volT],['Área',r=>esc(r.area||'')],['Línea / máquina',r=>esc([corto(r.maquina),r.molde].filter(Boolean).join(' · '))],['OF',r=>esc(r.orden||'')],['Resultado',r=>r.realizado===false?'<span class="pill no">Sin hacer</span>':r.correcto===false?'<span class="pill no">NO OK</span>':'<span class="pill ok">OK</span>'],['Detectado',r=>esc([(r.puntos||[]).join(', '),r.detalle].filter(Boolean).join(' · '))],['',revPill]])},
 pqs:()=>{const L=F.pqs();const lineas=[...new Set(S.R.pqs.map(r=>lineaEN(r.linea)))];return vLotes()+filtros(estadoSel([['rojo','Con botes en rojo'],...lineas.map(l=>[l,'Línea '+l])]))+barra(L,`<button data-act="xls" data-x="pqs" ${L.length?'':'disabled'}>Excel (formato R-7_PRO)</button>`)+
   tabla('pqs',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',fh],['Volante · turno',volT],['Línea',r=>esc(corto(r.linea))+(r.molde?`<br><span class="mut small">${esc(r.molde)}</span>`:'')],['Producto',r=>esc(prod(r))],['Lote',r=>esc(r.lote||'')],['Producto V/A/R',resumenPQS],['Envase V/A/R',resumenPack],['',revPill]])},
 mt:()=>{const L=F.mt();return filtros(estadoSel([['abierto','En curso'],['cerrado','Terminados'],['inc','Terminados incompletos']]))+barra(L,`<button data-act="xls" data-x="mt" ${L.length?'':'disabled'}>Excel</button>`)+
   tabla('mt',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',r=>esc(fecha(r.fecha))],['Producto',r=>esc(prod(r))],['Lote',r=>esc(r.lote||'')],...C.degustaciones.map(m=>[m,r=>{const x=(r.degustacion||{})[K(m)];return x?(x.ok?`✓ ${esc(x.hora||'')}`:'<span class="pill no">✗</span>'):'·'}]),['Muestroteca',r=>`${r.muestroteca??'·'}/${C.muestrotecaUds}`],['Estado',r=>r.cerrado?(mtIncompleto(r)?'<span class="pill warn">Incompleto</span>':'<span class="pill ok">Completo</span>'):'<span class="pill">En curso</span>'],['Comentarios',r=>esc(r.comentarios||'')]])},
 tm:()=>{const L=F.tm();return `<div class="blk"><div class="row" style="margin:0"><h3>Programar una toma de muestras</h3><span class="sp"></span>${S.prog?'':'<button class="pri" data-act="progNuevo">+ Programar</button>'}</div>${S.prog?vProg():''}</div>`+
   filtros(estadoSel([['Pendiente','Pendientes'],['Hecho','Hechas'],['Con incidencias','Con incidencias']]),true)+barra(L,`<button data-act="xls" data-x="tm" ${L.length?'':'disabled'}>Excel</button>`)+
   tabla('tm',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',r=>esc(fecha(r.fecha))+(r.turno_previsto?`<br><span class="mut small">${esc(r.turno_previsto)}</span>`:'')],['Tomas',r=>esc((r.items||[]).map(i=>i.tipo==='superficie'?i.superficie+' ('+(i.hisopos||2)+' hisopos)':(i.clase+(i.codigo?' '+i.codigo:'')+' · '+(i.cantidad||''))).join(' · '))],['Estado',r=>`<span class="pill ${r.estado==='Hecho'?'ok':r.estado==='Pendiente'?'warn':'no'}">${esc(r.estado)}</span>`],['Hecho por',r=>r.completado_en?esc(r.volante||'')+`<br><span class="mut small">${esc(fechaHora(r.completado_en))}</span>`:''],['Laboratorio',r=>{const n=(r.items||[]).filter(i=>i.lab).length;return n?`${n}/${(r.items||[]).length}`:''}]],'No hay tomas de muestras en estas fechas.')},
 ba:()=>{const L=F.ba();const lin=[...new Set(S.R.ba.map(r=>corto(r.linea)))].sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));
   const G={};L.forEach(r=>{const k=corto(r.linea);const g=G[k]=G[k]||{c:0,p:0,a:0,r:0,R:0};g.c++;g.p+=r.piezas||0;g.a+=r.ambar||0;g.r+=r.rojo||0;if(r.resultado==='Rojo')g.R++});
   const res=r=>`<span class="pill ${{Verde:'cg',Ámbar:'ca',Rojo:'cr'}[r.resultado]||''}">${esc(r.resultado||'')}</span>`;
   return filtros(estadoSel([['Rojo','Resultado rojo'],['Ámbar','Resultado ámbar'],['Verde','Resultado verde'],...lin.map(l=>[l,l])]))+
   (Object.keys(G).length?`<div class="tscroll"><table style="margin-bottom:16px"><thead><tr><th>Línea</th><th class="num">Controles</th><th class="num">Piezas</th><th class="num">% ámbar</th><th class="num">% rojo</th><th class="num">% defectuosas</th><th class="num">Controles en rojo</th><th style="width:28%"></th></tr></thead><tbody>${Object.entries(G).sort((a,b)=>a[0].localeCompare(b[0],'es',{numeric:true})).map(([k,g])=>`<tr><td>${esc(k)}</td><td class="num">${g.c}</td><td class="num">${g.p}</td><td class="num">${pct(g.a,g.p)}%</td><td class="num">${pct(g.r,g.p)}%</td><td class="num">${pct(g.a+g.r,g.p)}%</td><td class="num">${g.R}</td><td><span class="bar"><i class="cr" style="width:${pct(g.r,g.p)}%"></i><i class="ca" style="width:${pct(g.a,g.p)}%"></i></span></td></tr>`).join('')}</tbody></table></div>`:'')+
   barra(L,`<button data-act="xls" data-x="ba" ${L.length?'':'disabled'}>Excel</button>`)+
   tabla('ba',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',fh],['Volante · turno',volT],['Línea',r=>esc(corto(r.linea))],['Semielaborado',r=>esc(prod(r))],['OF / lote',r=>esc(r.orden||'')],['Piezas V/A/R',r=>`<span class="pill cg">${r.verde}</span> <span class="pill ca">${r.ambar}</span> <span class="pill cr">${r.rojo}</span>`],['Resultado',res],['',revPill]])},
 ot:()=>{const L=F.ot();return `<div class="blk"><div class="row" style="margin:0"><h3>Nueva tarea para un volante</h3><span class="sp"></span>${S.tarea?'':'<button class="pri" data-act="taNueva">+ Nueva tarea</button>'}</div>${S.tarea?vTarea():''}</div>`+
   filtros(estadoSel([['Pendiente','Pendientes'],['OK','OK'],['NO OK','NO OK']]),true)+barra(L,`<button data-act="xls" data-x="ot" ${L.length?'':'disabled'}>Excel</button>`)+
   tabla('ot',L,[['Nº',r=>esc(r.numero),'num'],['Fecha',r=>esc(fecha(r.fecha))+(r.turno_previsto?`<br><span class="mut small">${esc(r.turno_previsto)}</span>`:'')],['Tarea',r=>esc(r.titulo)+((r.adjuntos||[]).length?` <span class="mut small">· ${r.adjuntos.length} adjunto${r.adjuntos.length>1?'s':''}</span>`:'')],['Asignada a',r=>esc(r.asignado_nombre||'')],['Resultado',r=>`<span class="pill ${r.estado==='OK'?'ok':r.estado==='Pendiente'?'warn':'no'}">${esc(r.estado)}</span>`],['Hecha por',r=>r.completado_en?esc(r.volante||'')+`<br><span class="mut small">${esc(fechaHora(r.completado_en))}</span>`:''],['',revPill]],'No hay tareas en estas fechas.')},
 informes:vInformes,ajustes:vAjustes};

// ---------- Otras tareas ----------
const nomUsuario=u=>String(u||'').split('.').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join('.');
function vTarea(){const p=S.tarea,U=S.perfiles.filter(x=>x.activo!==false);
  return `<label for="tat">Tarea</label><input type="text" id="tat" data-tg="titulo" maxlength="200" value="${esc(p.titulo)}" placeholder="Ej.: Revisar la calibración de los termómetros">
   <div class="grid2"><div><label for="taa">Para</label><select id="taa" data-tg="asignado"><option value="">Elige…</option>${U.map(u=>`<option value="${u.id}"${u.id===p.asignado?' selected':''}>${esc(nomUsuario(u.usuario))}${u.nombre?' · '+esc(u.nombre):''}</option>`).join('')}</select></div>
   <div class="grid2" style="gap:0 12px"><div><label for="taf">Fecha</label><input type="date" id="taf" data-tg="fecha" value="${esc(p.fecha)}"></div><div><label for="tatu">Turno <span class="opt-t">(opcional)</span></label><select id="tatu" data-tg="turno">${opts(C.turnos,p.turno,'Cualquiera')}</select></div></div></div>
   <label for="tai">Instrucciones</label><textarea id="tai" data-tg="instrucciones" placeholder="Qué tiene que hacer y cómo">${esc(p.instrucciones)}</textarea>
   <label>Adjuntos para que lo vea <span class="opt-t">(opcional · fotos de ejemplo o PDF)</span></label>
   ${p.adj.length?`<div class="list-ed">${p.adj.map((a,i)=>`<div><span>${a.tipo==='pdf'?'📄':'🖼'} ${esc(a.nombre)}</span><button data-act="taQuitarAdj" data-i="${i}">Quitar</button></div>`).join('')}</div>`:''}
   <label class="addfoto" style="display:inline-flex;align-items:center;padding:12px 18px;min-height:0">+ Añadir foto o PDF<input type="file" id="taadj" accept="image/*,application/pdf" multiple style="display:none"></label>
   <label class="seg col" style="display:block;margin-top:12px"><span style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="tapf" data-tg="pide_foto"${p.pide_foto?' checked':''} style="width:22px;height:22px;position:static;opacity:1;pointer-events:auto">Foto obligatoria al terminarla</span></label>
   <p class="mut small">El volante la marcará como OK o NO OK. Si es NO OK tendrá que explicar qué ha pasado.</p>
   ${S.err?`<p class="err">${esc(S.err)}</p>`:''}
   <div class="row"><button data-act="taCancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="taGuardar">Guardar y enviar</button></div>`}
async function guardarTarea(b){const p=S.tarea,f=[];if(p.titulo.trim().length<2)f.push('la tarea');if(!p.asignado)f.push('a quién va');if(!p.fecha)f.push('la fecha');if(!p.instrucciones.trim()&&!p.adj.length)f.push('las instrucciones o un adjunto');
  if(f.length){S.err='Falta: '+f.join(', ')+'.';return render()}
  b.disabled=true;b.textContent='Guardando…';const id=crypto.randomUUID(),adjuntos=[];
  for(const [i,a] of p.adj.entries()){const ext=a.tipo==='pdf'?'pdf':'jpg',path=`tareas/${id}/${i+1}.${ext}`;
    const {error}=await sb.storage.from('estandar').upload(path,a.blob,{contentType:a.tipo==='pdf'?'application/pdf':'image/jpeg',upsert:true});
    if(error){b.disabled=false;b.textContent='Guardar y enviar';return toast('No se ha podido subir «'+a.nombre+'»: '+error.message)}adjuntos.push({path,nombre:a.nombre,tipo:a.tipo})}
  const u=S.perfiles.find(x=>x.id===p.asignado)||{};
  const {error}=await sb.from('tareas').insert({id,titulo:p.titulo.trim(),instrucciones:p.instrucciones.trim()||null,fecha:p.fecha,turno_previsto:p.turno||null,asignado:p.asignado,asignado_nombre:nomUsuario(u.usuario)+(u.nombre?' · '+u.nombre:''),pide_foto:!!p.pide_foto,adjuntos});
  if(error){if(adjuntos.length)await sb.storage.from('estandar').remove(adjuntos.map(a=>a.path));b.disabled=false;b.textContent='Guardar y enviar';return toast('No se ha podido guardar: '+error.message)}
  S.tarea=null;S.err='';toast('Tarea enviada');return cargar()}

// ---------- Lotes de envasado en curso ----------
function vLotes(){const L=S.lotes||[];
  return `<div class="blk"><h3>Lotes en curso (${L.length})</h3>${L.length?`<div class="tscroll"><table class="small"><thead><tr><th>Línea</th><th>Producto</th><th>Lote</th><th>Abierto</th><th>Último control</th><th></th></tr></thead><tbody>${L.map(l=>{const venc=Date.now()-new Date(l.ultimo).getTime()>C.pqsCadaHoras*3600e3+15*60e3;return `<tr><td>${esc(corto(l.linea))}</td><td>${esc([l.codigo,(l.producto||{}).descripcion].filter(Boolean).join(' · '))}</td><td><b>${esc(l.lote)}</b></td><td>${esc(fechaHora(l.creado))} · ${esc(l.volante||'')}</td><td>${venc?'<span class="pill warn">':''}${esc(fechaHora(l.ultimo))}${venc?'</span>':''}</td><td><button data-act="cerrarLotePanel" data-id="${l.id}">Cerrar lote</button></td></tr>`}).join('')}</tbody></table></div>`:'<p class="mut small" style="margin:6px 0 0">No hay ningún lote en curso.</p>'}
  <p class="mut small" style="margin:8px 0 0">Los volantes cierran el lote cuando termina. Si alguno se queda abierto, puedes cerrarlo aquí.</p></div>`}

// ---------- Programar toma de muestras ----------
const supAnteriores=()=>[...new Set([...(S.R.tm||[])].flatMap(m=>(m.items||[]).filter(i=>i.tipo==='superficie').map(i=>i.superficie)))].sort();
function vProg(){const p=S.prog;
  return `<div class="grid2"><div><label for="pf">Fecha</label><input type="date" id="pf" data-g="fecha" value="${esc(p.fecha)}"></div><div><label for="pt">Turno <span class="opt-t">(opcional)</span></label><select id="pt" data-g="turno">${opts(C.turnos,p.turno,'Cualquiera')}</select></div></div>
   <label for="pi">Instrucciones generales <span class="opt-t">(opcional)</span></label><input type="text" id="pi" data-g="instrucciones" value="${esc(p.instrucciones||'')}">
   <datalist id="supAnt">${supAnteriores().map(s=>`<option value="${esc(s)}">`).join('')}</datalist>
   ${p.items.map((i,n)=>`<div class="accion" style="padding-top:12px"><button type="button" class="del" data-act="progQuitar" data-i="${n}">Quitar</button><p class="kick" style="margin:0">${n+1} · ${i.tipo==='superficie'?'Toma de superficie':'Toma de muestra'}</p>
     ${i.tipo==='superficie'?`<div class="grid2" style="grid-template-columns:1fr 110px"><div><label>Superficie / zona / equipo</label><input type="text" list="supAnt" data-i="${n}" data-k="superficie" value="${esc(i.superficie||'')}" placeholder="Ej.: Cinta de salida Schur"></div><div><label>Hisopos</label><input type="number" min="1" data-i="${n}" data-k="hisopos" value="${esc(i.hisopos)}"></div></div>
       <label>Tipo</label><div class="seg">${[['verificacion','Verificación de limpieza'],['operativo','Operativo (en producción)']].map(([v,t])=>`<label><input type="radio" name="modo${n}" data-i="${n}" data-k="modo" value="${v}"${i.modo===v?' checked':''}>${t}</label>`).join('')}</div>`
     :`<div class="grid2"><div><label>Qué muestra</label><select data-i="${n}" data-k="clase">${opts(S.L.clases_muestra||[],i.clase,'Elige…')}</select></div><div><label>Cantidad</label><input type="text" data-i="${n}" data-k="cantidad" value="${esc(i.cantidad||'')}" placeholder="Ej.: 2 ud · 200 g"></div></div>
       <div class="grid2"><div><label>Código <span class="opt-t">(opcional)</span></label><input type="text" list="codigos" data-i="${n}" data-k="codigo" value="${esc(i.codigo||'')}" autocomplete="off"><span class="small mut" id="pc${n}">${esc((VC.art(i.codigo)||{}).d||'')}</span></div><div><label>Descripción <span class="opt-t">(si no hay código)</span></label><input type="text" data-i="${n}" data-k="descripcion" value="${esc(i.descripcion||'')}" placeholder="Ej.: agua de red"></div></div>`}
     <label>Instrucciones <span class="opt-t">(opcional)</span></label><input type="text" data-i="${n}" data-k="instrucciones" value="${esc(i.instrucciones||'')}"></div>`).join('')}
   <div class="row"><button data-act="progAdd" data-t="superficie">+ Toma de superficie</button><button data-act="progAdd" data-t="muestra">+ Toma de muestra</button></div>
   ${S.err?`<p class="err">${esc(S.err)}</p>`:''}
   <div class="row"><button data-act="progCancelar">Cancelar</button><span class="sp"></span><button class="pri" data-act="progGuardar">Guardar y enviar a los volantes</button></div>`}

// ---------- Ajustes ----------
const LISTAS=[['lineas_banado','Líneas de bañado'],['banadoras','Bañadoras'],['tanques','Tanques / fundidoras'],['tuneles','Túneles'],['lineas_envasado','Líneas de envasado'],['motivos_limpieza','Motivos de limpieza'],['clases_muestra','Tipos de muestra']];
function vAjustes(){const sub=[['equipo','Volantes y coordinadores'],['listas','Listas de máquinas'],['maestro','Maestro de artículos'],['estandar','Estándar PQS']];
  return `<div class="tabs">${sub.map(([k,t])=>`<button data-sub="${k}" aria-pressed="${S.sub===k}">${esc(t)}</button>`).join('')}</div>`+({equipo:vEquipo,listas:vListas,maestro:vMaestro,estandar:vEstandar})[S.sub]()}
const SECC=[['ba','Calidad bañado'],['pqs','Calidad envasado'],['po','Preoperativos'],['ld','Limpieza'],['mt','Muestroteca'],['tm','Toma de muestras'],['ot','Otras tareas'],['inc','Incidencias'],['rx','Rayos X']];
function actividad(){const V={};SECC.forEach(([k])=>(S.R[k]||[]).forEach(r=>{if(!r.volante)return;const v=V[r.volante]=V[r.volante]||{t:0,ult:''};if((k==='tm'||k==='ot')&&!r.completado_en)return;v[k]=(v[k]||0)+1;v.t++;const c=r.completado_en||r.creado;if(c>v.ult)v.ult=c}));
  const L=Object.entries(V).sort((a,b)=>b[1].t-a[1].t);
  return `<h3 style="font-size:21px">Actividad de cada volante</h3><p class="mut small">Registros de cada volante entre el ${esc(fecha(S.f.desde))} y el ${esc(fecha(S.f.hasta))}. Pulsa un nombre para ver solo sus registros (filtro «Volante» en cada pestaña).</p>
  ${L.length?`<div class="tscroll"><table><thead><tr><th>Volante</th>${SECC.map(([,t])=>`<th class="num">${esc(t)}</th>`).join('')}<th class="num">Total</th><th>Último registro</th></tr></thead><tbody>${L.map(([n,v])=>`<tr><td><button class="link" data-act="verVol" data-v="${esc(n)}">${esc(n)}</button></td>${SECC.map(([k])=>`<td class="num">${v[k]||''}</td>`).join('')}<td class="num"><b>${v.t}</b></td><td>${esc(fechaHora(v.ult))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="mut">Todavía no hay registros en estas fechas.</p>'}`}
function vEquipo(){
  return actividad()+`<div style="height:26px"></div>`+`<div class="grid2" style="gap:0 28px;align-items:start"><div><h3 style="font-size:21px">Coordinadores</h3><p class="mut small">Los volantes los eligen al empezar la jornada.</p>
   <div class="row" style="margin-top:8px"><input type="text" id="nc" placeholder="Nombre del coordinador" style="flex:1"><button class="pri" data-act="addCoord">Añadir</button></div>
   <div class="list-ed">${S.coords.map(c=>`<div class="${c.activo?'':'off'}"><span>${esc(c.nombre)}${c.activo?'':' (desactivado)'}</span><button data-act="togCoord" data-id="${c.id}">${c.activo?'Desactivar':'Activar'}</button><button data-act="delCoord" data-id="${c.id}">Borrar</button></div>`).join('')||'<p class="mut">Todavía no hay ninguno.</p>'}</div></div>
  <div><h3 style="font-size:21px">Usuarios de los volantes</h3><p class="mut small">Las contraseñas no se pueden ver (se guardan cifradas). Si alguien la olvida, ponle una nueva: tendrá que cambiarla al entrar.</p>
   ${S.claveNueva?`<div class="okbox"><b>Contraseña nueva de ${esc(S.claveNueva.u)}:</b> <code style="font-size:17px">${esc(S.claveNueva.c)}</code><br><span class="small">Apúntala y dásela. Solo se muestra ahora; al entrar tendrá que cambiarla por una suya.</span> <button class="link" data-act="ocultarClave">Ocultar</button></div>`:''}
   <div class="list-ed">${S.perfiles.map(p=>`<div class="${p.activo===false?'off':''}"><span><b>${esc(p.usuario)}</b>${p.nombre?' · '+esc(p.nombre):''}<br><span class="small mut">${p.ultimo_acceso?'Último acceso '+esc(fechaHora(p.ultimo_acceso)):'Todavía no ha entrado'} · ${p.clave_ok?'contraseña personal':'<b>contraseña provisional</b>'}${p.activo===false?' · desactivado':''}</span></span>${p.nombre?`<button data-act="renPerf" data-id="${p.id}">Nombre</button><button data-act="togPerf" data-id="${p.id}">${p.activo?'Desactivar':'Activar'}</button>`:''}<button data-act="resetClave" data-id="${p.id}">Contraseña nueva</button></div>`).join('')||'<p class="mut">Todavía no has creado ningún usuario en Supabase.</p>'}</div>
   <details class="blk"><summary style="cursor:pointer;font-weight:600">Cómo dar de alta a un volante nuevo</summary><ol class="small" style="padding-left:20px;margin:10px 0 0">
    <li>Entra en Supabase → proyecto <b>volante-calidad</b> → <b>Authentication</b> → <b>Users</b>.</li><li>Pulsa <b>Add user → Create new user</b>.</li>
    <li>En <b>Email</b> escribe el usuario seguido de <b>@${esc(C.dominioUsuarios)}</b>, por ejemplo <i>volante.calidad4@${esc(C.dominioUsuarios)}</i>, y una contraseña provisional.</li><li>Deja marcada <b>Auto Confirm User</b> y pulsa <b>Create user</b>.</li>
    <li>Dale el usuario (<i>Volante.Calidad4</i>) y la contraseña provisional. La primera vez que entre escribirá su nombre y elegirá su propia contraseña.</li></ol></details></div></div>`}
function vListas(){return `<p class="mut">Una línea por máquina. Lo que pongas detrás de « · » (por ejemplo la matrícula) se ve en el desplegable pero no cuenta como nombre.</p>
  <div class="grid2" style="gap:0 24px">${LISTAS.map(([k,t])=>`<div><label for="l_${k}">${esc(t)}</label><textarea id="l_${k}" data-lista="${k}" style="min-height:${Math.min(320,60+(S.L[k]||[]).length*24)}px">${esc((S.L[k]||[]).join('\n'))}</textarea></div>`).join('')}</div>
  <div class="row"><span class="sp"></span><button class="pri" data-act="saveListas">Guardar listas</button></div>`}
function vMaestro(){const m=S.maestro,N=S.nuevoMaestro;
  const cnt=d=>Object.entries((d&&d.n)||{}).map(([k,v])=>`<div class="stat"><b>${v}</b><span>${esc(k)}</span></div>`).join('');
  return `<h3 style="font-size:21px">Maestro de artículos (F-1_TRA)</h3>
  ${m?`<p class="mut">Cargado: <b>${esc(m.archivo||'')}</b> · ${esc(fechaHora(m.cargado))}</p><div class="stats">${cnt(m.datos)}</div>`:'<p class="warn">Todavía no se ha cargado ningún maestro.</p>'}
  <div class="blk"><h3>Actualizar el maestro</h3><p class="small mut">Elige el Excel del maestro de artículos. Se guarda solo en Supabase (no en GitHub). Los registros ya guardados no cambian: cada uno conserva los datos del producto que tenía cuando se hizo.</p>
   <input type="file" id="fmae" accept=".xlsx,.xlsm,.xls">
   ${N?`<div class="okbox" style="margin-top:14px">Leído <b>${esc(N.archivo)}</b>. Revisa los números y pulsa «Guardar maestro».</div><div class="stats">${cnt(N)}</div>${N.faltan.length?`<p class="warn">No se han encontrado estas hojas: ${esc(N.faltan.join(', '))}.</p>`:''}<div class="row"><button data-act="cancelMaestro">Cancelar</button><button class="pri" data-act="saveMaestro" ${N.n['Producto final']?'':'disabled'}>Guardar maestro</button></div>`:''}</div>`}
function vEstandar(){const E=S.E,M=S.Emeta;const nf=E?[...new Set(E.atributos.flatMap(a=>Object.values(a.fotos||{}).flatMap(o=>Object.values(o).flat())))].length:0;
  return `<h3 style="font-size:21px">Estándar PQS</h3><p class="mut">El PDF, los textos y las fotos se guardan solo en Supabase (no en GitHub) y solo los ven los usuarios con acceso.</p>
  <div class="stats"><div class="stat"><b>${E?E.atributos.length:0}</b><span>características</span></div><div class="stat"><b>${nf}</b><span>fotos de ejemplo</span></div><div class="stat"><b>${M&&M.pdf?'Sí':'No'}</b><span>PDF cargado</span></div></div>
  ${E?`<p class="mut small">Versión: ${esc(E.version||'')}${M&&M.cargado?' · cargado el '+esc(fechaHora(M.cargado)):''}</p>`:''}
  <div class="blk"><h3>1. PDF del estándar</h3><p class="small mut">El PDF del cliente (por ejemplo «Fruit Bon Bon PQS V4.3»). Los volantes lo abren desde el control PQS.</p><input type="file" id="fpdf" accept="application/pdf"></div>
  <div class="blk"><h3>2. Criterios y fotos</h3><p class="small mut">Abre la carpeta «Estándar PQS – NO SUBIR A GITHUB», selecciona <b>todos los archivos</b> (el .json y las fotos .jpg) y pulsa Abrir.</p><input type="file" id="fcrit" accept=".json,image/jpeg" multiple><p id="estprog" class="small"></p></div>`}

// ---------- Informes ----------
const loteKey=r=>r.codigo+'|'+r.lote;
function vInformes(){const I=S.inf;
  return `<div class="tabs"><button data-inf="lib" aria-pressed="${I.tipo==='lib'}">Informe de liberación por lote</button><button data-inf="per" aria-pressed="${I.tipo==='per'}">Resultados PQS por periodo</button></div>`+(I.tipo==='lib'?vLib():vPer())}
function lotesPQS(){const m={};S.R.pqs.forEach(r=>{const k=loteKey(r);(m[k]=m[k]||[]).push(r)});return m}
function statsLote(L){const A=S.E?S.E.atributos:[];const B=L.flatMap(r=>(r.botes||[]).map(b=>({...b,env:r.envase})));const n=B.length;
  const per=k=>{const o={3:0,2:0,1:0,n:0};B.forEach(b=>{const v=(b.v||{})[k];if(v>0){o[v]++;o.n++}});return o};
  const fin=g=>{const o={3:0,2:0,1:0,n:0};B.forEach(b=>{const v=b[g];if(v){o[v]++;o.n++}});return o};
  return {n,attrs:A.filter(a=>B.some(b=>(b.v||{})[a.k]>0)).map(a=>({a,o:per(a.k)})),prod:fin('prod'),pack:fin('pack'),B}}
const P=(o,v)=>o.n?pct(o[v],o.n):0;
function estadoLib(st){const U=(S.E&&S.E.umbrales)||{rojo:3,ambar:14};const r=Math.max(P(st.prod,1),P(st.pack,1)),a=Math.max(P(st.prod,2),P(st.pack,2));return {ok:!(r>U.rojo||a>U.ambar),r,a,U}}
// ---------- Informe de liberación por lote (pantalla y PDF) ----------
const LR_CSS=`.lr{--g:#0aac23;--a:#fbb315;--r:#dc3c3d;--ink:#2B2523;--mut:#5F6368;--line:#E2E4E8;--soft:#F6F7F9;color:var(--ink);font-family:"DM Sans",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.lr *{box-sizing:border-box}.lr h4{font:700 13px Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);margin:0 0 10px}
.lr .hd{display:grid;grid-template-columns:130px 1fr 150px;border:1px solid var(--ink);margin-bottom:14px}.lr .hd>div{padding:8px 10px;display:flex;align-items:center;justify-content:center}.lr .hd>div+div{border-left:1px solid var(--ink)}
.lr .hd img{width:100px;filter:brightness(0)}.lr .hd .t{flex-direction:column;font:700 17px Georgia,serif;text-align:center}.lr .hd .t span{font:12px Arial,sans-serif;margin-top:2px}.lr .hd .m{flex-direction:column;align-items:flex-start;font-size:11px;line-height:1.5}
.lr .hero{display:grid;grid-template-columns:minmax(200px,1fr) 2fr;gap:14px;margin-bottom:14px}
.lr .badge{border-radius:12px;padding:16px;color:#fff;display:flex;flex-direction:column;justify-content:center;gap:4px}.lr .badge.ok{background:#0a7d1c}.lr .badge.no{background:var(--r)}
.lr .badge b{font:800 26px Georgia,serif;display:flex;align-items:center;gap:10px}.lr .badge b i{font-style:normal;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.25);font:800 20px Arial}.lr .badge span{font-size:13px;opacity:.95}
.lr .gauges{border:1px solid var(--line);border-radius:12px;padding:12px 14px 16px;display:grid;gap:16px}
.lr .gauge .lbl{display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px}.lr .gauge .lbl b{font-variant-numeric:tabular-nums}
.lr .track{position:relative;height:12px;border-radius:6px;background:var(--soft);border:1px solid var(--line);overflow:visible}.lr .track i{position:absolute;left:0;top:0;bottom:0;border-radius:6px}
.lr .track .lim{position:absolute;top:-5px;bottom:-5px;width:2px;background:var(--ink)}.lr .track .lim span{position:absolute;top:19px;left:50%;transform:translateX(-50%);font-size:10px;white-space:nowrap;color:var(--mut)}
.lr .kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:14px}.lr .kpi{background:var(--soft);border-radius:10px;padding:10px 12px}.lr .kpi b{display:block;font:800 22px Georgia,serif}.lr .kpi span{font-size:11px;color:var(--mut)}
.lr table.info{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:14px}.lr table.info th,.lr table.info td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}.lr table.info th{background:var(--soft);font-size:11px;color:var(--mut)}
.lr .two{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;align-items:start}.lr .stack{display:grid;gap:14px;align-content:start}.lr .box{border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.lr .leg{display:flex;gap:14px;font-size:11px;color:var(--mut);margin:-4px 0 10px}.lr .leg span{display:flex;align-items:center;gap:5px}.lr .leg i{width:10px;height:10px;border-radius:3px;display:inline-block}
.lr .row{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:2px 10px;align-items:center;margin:5px 0}.lr .row .n{font-size:11.5px;display:flex;flex-direction:column;line-height:1.25}.lr .row .n em{font-style:normal;color:var(--mut);font-variant-numeric:tabular-nums;font-size:10px}
.lr .bar{display:flex;gap:2px;height:12px}.lr .bar i{display:block;height:100%}.lr .bar i:first-child{border-radius:4px 0 0 4px}.lr .bar i:last-child{border-radius:0 4px 4px 0}.lr .bar i:only-child{border-radius:4px}
.lr .row.tot{border-top:1px solid var(--line);padding-top:8px;margin-top:10px}.lr .row.tot .n{font-weight:700}.lr .row.tot .bar{height:16px}
.lr .g{background:var(--g)}.lr .a{background:var(--a)}.lr .r{background:var(--r)}
.lr .evo{display:flex;align-items:flex-end;gap:10px;height:110px;padding:18px 4px 0;border-bottom:1px solid #c2c2c2;overflow-x:auto}.lr .evo .col{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:34px;height:100%;justify-content:flex-end}
.lr .evo .stk{display:flex;flex-direction:column-reverse;gap:2px;width:24px}.lr .evo .stk i{display:block;width:100%}.lr .evo .stk i:first-child{border-radius:0 0 4px 4px}.lr .evo .stk i:last-child{border-radius:4px 4px 0 0}.lr .evo .stk i:only-child{border-radius:4px}
.lr .evo .v{font-size:10px;color:var(--mut);font-variant-numeric:tabular-nums}.lr .evo-x{display:flex;gap:10px;padding:4px 4px 0;overflow-x:hidden}.lr .evo-x span{min-width:34px;text-align:center;font-size:10px;color:var(--mut)}
.lr .pots{display:grid;gap:5px;font-size:11px}.lr .pots div{display:flex;align-items:center;gap:3px;flex-wrap:wrap}.lr .pots div>span{width:118px;color:var(--mut);flex:none}.lr .pots b{width:20px;height:20px;border-radius:4px;display:grid;place-items:center;color:#fff;font:700 9px Arial}.lr .pots b.a{color:#0b0b0b}
.lr .coms{font-size:12px;margin:0;padding-left:18px}.lr .coms li{margin:3px 0}.lr .coms span{color:var(--mut)}
.lr .foot{font-size:10px;color:var(--mut);margin-top:10px}
@media screen and (max-width:800px){.lr .hero,.lr .two{grid-template-columns:1fr}.lr .kpis{grid-template-columns:repeat(2,1fr)}}
@media print{.lr .kpi b{font-size:17px}.lr .badge b{font-size:21px}.lr .box{padding:8px 10px}.lr .two,.lr .stack{gap:8px}.lr .two,.lr .hero,.lr .kpis,.lr table.info,.lr .hd{margin-bottom:8px}.lr .evo{height:80px}.lr .row{margin:2px 0}.lr .kpi{padding:7px 10px}.lr .gauges{padding:8px 12px 14px;gap:14px}.lr h4{margin-bottom:6px}}`;
const pctTxt=v=>(Math.round(v*10)/10).toString().replace(/\.0$/,'')+'%';
function libData(){const m=lotesPQS(),L=m[S.inf.lote];if(!L)return null;
  const asc=L.slice().sort((a,b)=>String(a.creado).localeCompare(String(b.creado)));const r0=L[0],st=statsLote(L),e=estadoLib(st),p=r0.producto||{},lib=S.lib[r0.lote]||{};
  return {L:asc,r0,st,e,p,lib,cajas:lib.cajas,cus:lib.cajas!=null&&r0.n_botes?lib.cajas*r0.n_botes:''}}
function libHTML(D,print){const {L,r0,st,e,p,cajas,cus}=D,R=C.registros.liberacion,base=location.href.replace(/[^/]*$/,'');
  const barra=o=>{const n=o.n||1,seg=[['g',o[3]],['a',o[2]],['r',o[1]]].filter(x=>x[1]>0);return `<div class="bar" role="img" aria-label="Green ${pctTxt(100*o[3]/n)}, amber ${pctTxt(100*o[2]/n)}, red ${pctTxt(100*o[1]/n)}">${seg.map(([c,v])=>`<i class="${c}" style="flex:${v}" title="${({g:'Green',a:'Amber',r:'Red'})[c]}: ${v} of ${o.n} pots (${pctTxt(100*v/n)})"></i>`).join('')}</div>`};
  const fila=(nombre,o,tot)=>`<div class="row${tot?' tot':''}"><div class="n"><span>${esc(nombre)}</span><em>G ${pctTxt(P(o,3))} · A ${pctTxt(P(o,2))} · R ${pctTxt(P(o,1))}</em></div>${barra(o)}</div>`;
  const panel=(tit,grp,fin)=>`<div class="box"><h4>${tit}</h4><div class="leg"><span><i class="g"></i>Green</span><span><i class="a"></i>Amber</span><span><i class="r"></i>Red</span></div>${st.attrs.filter(x=>x.a.grupo===grp).map(x=>fila(x.a.en,x.o)).join('')}${fila(tit,fin,true)}</div>`;
  const gauge=(lbl,v,lim,cls)=>{const max=Math.max(lim*2.5,v*1.15,1);return `<div class="gauge"><div class="lbl"><span>${lbl}</span><b>${pctTxt(v)} <span style="font-weight:400;color:var(--mut)">· limit ${lim}%</span></b></div><div class="track"><i class="${v>lim?'r':cls}" style="width:${Math.min(100,100*v/max)}%"></i><div class="lim" style="left:${100*lim/max}%"><span>${lim}%</span></div></div></div>`};
  const worst=b=>Math.min(b.prod||3,b.pack||3);
  const cols=L.map(r=>{const B=r.botes||[],c={3:0,2:0,1:0};B.forEach(b=>c[worst(b)]++);return {r,c,n:B.length}});const maxN=Math.max(1,...cols.map(x=>x.n));
  const evo=`<div class="evo">${cols.map(({r,c,n})=>`<div class="col" title="${esc(r.hora||'')} · ${esc(lineaEN(r.linea))}: ${c[3]} green, ${c[2]} amber, ${c[1]} red"><span class="v">${c[1]||c[2]?`${c[2]+c[1]}✕`:''}</span><div class="stk" style="height:${100*n/maxN}%">${[['g',c[3]],['a',c[2]],['r',c[1]]].filter(x=>x[1]).map(([k,v])=>`<i class="${k}" style="flex:${v}"></i>`).join('')}</div></div>`).join('')}</div><div class="evo-x">${cols.map(({r})=>`<span>${esc(r.hora||'')}</span>`).join('')}</div>`;
  const pots=`<div class="pots">${L.map(r=>`<div><span>${esc(fecha(r.fecha).slice(0,5))} ${esc(r.hora||'')} · ${esc(lineaEN(r.linea))}</span>${(r.botes||[]).map(b=>{const w=worst(b);return `<b class="${{3:'g',2:'a',1:'r'}[w]}" title="Pot ${b.n}: ${({3:'green',2:'amber',1:'red'})[w]}${b.com?' · '+esc(b.com):''}">${b.n}</b>`}).join('')}</div>`).join('')}</div>`;
  const peores=st.attrs.map(x=>({...x,mal:x.o[1]+x.o[2]})).filter(x=>x.mal).sort((a,b)=>b.o[1]-a.o[1]||b.mal-a.mal).slice(0,5);
  const coms=L.flatMap(r=>(r.botes||[]).filter(b=>b.com).map(b=>`<li><span>${esc(r.hora||'')} · ${esc(lineaEN(r.linea))} · pot ${b.n}:</span> ${esc(b.com)}</li>`));
  const lines=[...new Set(L.map(r=>lineaEN(r.linea)))].join(', ');
  return `<div class="lr">
   ${print?`<div class="hd"><div><img src="${base}img/logo.png" alt="Froozz"></div><div class="t">${esc(R.titulo)}<span>${esc(C.empresa)}</span></div><div class="m">Code: ${esc(R.codigo)}<br>Rev: ${esc(R.rev)}<br>Date: ${esc(R.fecha)}</div></div>`:''}
   <div class="hero"><div class="badge ${e.ok?'ok':'no'}"><b><i>${e.ok?'✓':'✕'}</i>${e.ok?'Released':'No released'}</b><span>Batch ${esc(r0.lote)} · ${esc(p.descripcion||r0.codigo)}</span></div>
    <div class="gauges">${gauge('Red pots (worst of in-pack / on-pack)',e.r,e.U.rojo,'r')}${gauge('Amber pots',e.a,e.U.ambar,'a')}</div></div>
   <div class="kpis"><div class="kpi"><b>${L.length}</b><span>PQS checks</span></div><div class="kpi"><b>${st.n}</b><span>Pots assessed</span></div><div class="kpi"><b>${pctTxt(P(st.prod,3))}</b><span>In-pack green</span></div><div class="kpi"><b>${pctTxt(P(st.pack,3))}</b><span>On-pack green</span></div><div class="kpi"><b style="font-size:16px">${esc(lines)}</b><span>Line(s)</span></div></div>
   <table class="info"><tr><th>Product</th><th>Format</th><th>Batch</th><th>Produced TUs</th><th>Produced CUs</th><th>Period</th><th>Prepared by</th></tr>
   <tr><td>${esc(p.descripcion||r0.codigo)}<br><small>${esc(r0.codigo)} · ${esc(p.cliente||'')}</small></td><td>${esc((r0.gramos||'')+' g')} ${r0.envase==='doypack'?'doypack':'pot'}</td><td><b>${esc(r0.lote)}</b></td><td>${cajas!=null?esc(cajas):'—'}</td><td>${cus!==''?esc(cus):'—'}</td><td>${esc(fecha(L[0].fecha))} ${esc(L[0].hora||'')} – ${esc(fecha(L[L.length-1].fecha))} ${esc(L[L.length-1].hora||'')}</td><td>${esc(C.preparadoPor)}</td></tr></table>
   <div class="two"><div class="stack">${panel('IN-PACKS PQS','producto',st.prod)}
     <div class="box"><h4>Evolution through the batch</h4><div class="leg"><span><i class="g"></i>Green</span><span><i class="a"></i>Amber</span><span><i class="r"></i>Red</span><span>pots per check (worst result)</span></div>${evo}</div>
     <div class="box"><h4>Main defects</h4>${peores.length?peores.map(x=>fila(x.a.en,x.o)).join(''):'<p style="font-size:12px;margin:0">No defects.</p>'}</div></div>
    <div class="stack">${panel('ON-PACKS PQS','packaging',st.pack)}
     <div class="box"><h4>Pot map</h4>${pots}</div>
     <div class="box"><h4>Quality patrol comments</h4>${coms.length?`<ul class="coms">${coms.slice(0,30).join('')}</ul>`:'<p style="font-size:12px;margin:0">No comments.</p>'}</div></div></div>
   <p class="foot">Release criteria (${esc((S.E&&S.E.version)||'PQS')}): red ≤ ${e.U.rojo}% and amber ≤ ${e.U.ambar}% of pots assessed. Each pot takes its worst characteristic. Comments are recorded in Spanish by the quality patrol.</p></div>`}
function vLib(){const m=lotesPQS(),keys=Object.keys(m).sort((a,b)=>m[b][0].creado.localeCompare(m[a][0].creado));const I=S.inf;
  if(!keys.length)return '<p class="mut">No hay controles de calidad de envasado en las fechas del filtro. Cambia las fechas en la pestaña Calidad envasado.</p>';
  if(!I.lote||!m[I.lote])I.lote=keys[0];
  if(!document.getElementById('lrcss')){const st=document.createElement('style');st.id='lrcss';st.textContent=LR_CSS;document.head.append(st)}
  const D=libData();const lt=(S.lotes||[]).some(l=>l.lote===D.r0.lote&&l.codigo===D.r0.codigo);
  return `<div class="filters"><div style="flex:2 1 320px"><label for="ilote">Lote</label><select id="ilote">${keys.map(k=>{const x=m[k][0];return `<option value="${esc(k)}"${k===I.lote?' selected':''}>${esc(x.lote)} · ${esc(prod(x))} (${m[k].length} controles)</option>`}).join('')}</select></div>
   <div><label for="icajas">Cajas producidas (TUs)</label><input type="number" id="icajas" min="0" value="${esc(D.lib.cajas??'')}"></div><div style="flex:none"><label>&nbsp;</label><button data-act="saveCajas">Guardar</button></div>
   <div style="flex:none"><label>&nbsp;</label><button class="pri" data-act="printLib">Imprimir / PDF</button></div></div>
   ${lt?'<p class="warn small">Este lote todavía está <b>en curso</b>: el informe puede cambiar con los próximos controles.</p>':''}
   <div class="blk" style="background:#fff;border:1px solid var(--line)">${libHTML(D,false)}</div>`}
function imprimirLib(){const D=libData();if(!D)return;
  const w=window.open('','_blank');if(!w){toast('Permite las ventanas emergentes para imprimir');return}
  w.document.write(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(C.registros.liberacion.codigo)} ${esc(D.r0.lote)}</title><style>body{margin:10mm}@page{size:A4;margin:0}${LR_CSS}.lr .box,.lr .hero,.lr .kpis{break-inside:avoid}</style></head><body>${libHTML(D,true)}<script>window.onload=()=>setTimeout(()=>print(),500)<\/script></body></html>`);w.document.close();
}
function datosPer(){const I=S.inf;return S.R.pqs.filter(r=>(!I.codigo||r.codigo===I.codigo)&&(!I.linea||lineaEN(r.linea)===I.linea)&&(!I.turno||r.turno===I.turno))}
const semana=d=>{const x=new Date(d+'T12:00:00');const t=new Date(Date.UTC(x.getFullYear(),x.getMonth(),x.getDate()));const dn=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-dn);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return t.getUTCFullYear()+'-S'+String(Math.ceil(((t-y)/864e5+1)/7)).padStart(2,'0')};
function perCalc(){const L=datosPer(),st=statsLote(L);
  const grupo=fn=>{const m={};L.forEach(r=>{const k=fn(r);(m[k]=m[k]||[]).push(r)});return Object.entries(m).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,rs])=>{const s=statsLote(rs);return {k,c:rs.length,n:s.n,pr:P(s.prod,1),pa:P(s.prod,2),kr:P(s.pack,1),ka:P(s.pack,2)}})};
  const peores=st.attrs.map(x=>({...x,mal:P(x.o,1)+P(x.o,2)})).sort((a,b)=>b.mal-a.mal);
  return {L,st,peores,lin:grupo(r=>lineaEN(r.linea)),tur:grupo(r=>r.turno||''),sem:grupo(r=>semana(r.fecha)),prodG:grupo(r=>r.codigo+' · '+((r.producto||{}).descripcion||''))}}
function vPer(){const I=S.inf,X=perCalc();const prods=[...new Set(S.R.pqs.map(r=>r.codigo))].sort();
  const bar=(r,a)=>`<span class="bar"><i class="cr" style="width:${Math.min(100,r)}%"></i><i class="ca" style="width:${Math.min(100-r,a)}%"></i></span>`;
  const tg=(t,G)=>`<h3 style="font-size:19px;margin-top:20px">${t}</h3><div class="tscroll"><table><thead><tr><th></th><th class="num">Controles</th><th class="num">Botes</th><th class="num">Producto rojo</th><th class="num">Producto ámbar</th><th class="num">Envase rojo</th><th class="num">Envase ámbar</th><th style="width:30%"></th></tr></thead><tbody>${G.map(g=>`<tr><td>${esc(g.k)}</td><td class="num">${g.c}</td><td class="num">${g.n}</td><td class="num">${g.pr}%</td><td class="num">${g.pa}%</td><td class="num">${g.kr}%</td><td class="num">${g.ka}%</td><td>${bar(Math.max(g.pr,g.kr),Math.max(g.pa,g.ka))}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="filters"><div><label for="pcod">Producto</label><select id="pcod">${opts(prods,I.codigo,'Todos')}</select></div><div><label for="plin">Línea</label><select id="plin">${opts([...new Set(S.R.pqs.map(r=>lineaEN(r.linea)))],I.linea,'Todas')}</select></div><div><label for="ptur">Turno</label><select id="ptur">${opts(C.turnos,I.turno,'Todos')}</select></div><div style="flex:2"><p class="mut small" style="margin:0">Fechas: ${esc(fecha(S.f.desde))} – ${esc(fecha(S.f.hasta))} (se cambian en la pestaña Calidad envasado).</p></div></div>
  ${X.L.length?`<div class="stats"><div class="stat"><b>${X.L.length}</b><span>controles</span></div><div class="stat"><b>${X.st.n}</b><span>botes</span></div><div class="stat"><b>${P(X.st.prod,3)}%</b><span>producto verde</span></div><div class="stat"><b style="color:var(--acc)">${P(X.st.prod,1)}%</b><span>producto rojo</span></div><div class="stat"><b>${P(X.st.pack,3)}%</b><span>envase verde</span></div><div class="stat"><b style="color:var(--acc)">${P(X.st.pack,1)}%</b><span>envase rojo</span></div></div>
   <div class="row" style="margin:0"><span class="sp"></span><button data-act="xls" data-x="per">Excel del informe</button></div>
   <h3 style="font-size:19px">Características que más fallan</h3><div class="tscroll"><table><thead><tr><th>Característica</th><th class="num">Verde</th><th class="num">Ámbar</th><th class="num">Rojo</th><th style="width:30%"></th></tr></thead><tbody>${X.peores.map(x=>`<tr><td>${esc(x.a.es)} <span class="mut small">· ${esc(x.a.en)}</span></td><td class="num">${P(x.o,3)}%</td><td class="num">${P(x.o,2)}%</td><td class="num">${P(x.o,1)}%</td><td>${bar(P(x.o,1),P(x.o,2))}</td></tr>`).join('')}</tbody></table></div>
   ${tg('Por línea',X.lin)}${tg('Por turno',X.tur)}${tg('Evolución por semana',X.sem)}${tg('Por producto',X.prodG)}`:'<p class="mut">No hay controles PQS con estos filtros.</p>'}`}

// ================= Detalle =================
const fotosG=urls=>urls.length?urls.map((u,i)=>`<figure><a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Foto ${i+1}"></a></figure>`).join(''):'<p class="mut small">Sin fotos.</p>';
const TIT={ba:'Control calidad bañado',inc:'Incidencia / producto no conforme',rx:'Rechazo de rayos X',ld:'Verificación de limpieza',po:'Verificación de preoperativo',pqs:'Control calidad envasado',mt:'Muestroteca y degustaciones',tm:'Toma de muestras',ot:'Otra tarea'};
function campos(t,r){const p=r.producto||{},pt=[r.codigo,p.descripcion,p.cliente].filter(Boolean).join(' · ')+(p.estado&&K(p.estado)!=='ACTIVO'?` (${p.estado})`:'');
  const base=[['Fecha y hora',fecha(r.fecha)+' '+(r.hora||'')],['Volante',r.volante],['Turno',r.turno],['Coordinador',r.coordinador]];
  return ({
   inc:[...base,['Producto',pt],['Lote',r.lote],['Cantidad afectada',cantTxt(r)],['Área',r.area],['Tipo',r.tipo],['Descripción',r.descripcion],['Origen (causa raíz)',r.origen],['Magnitud',r.magnitud],['Acción correctiva',accionesTxt(r)],['¿Mercancía bloqueada?',r.bloqueo?'Sí':'No']],
   rx:[...base,['Producto',pt],['Lote',r.lote],['¿Se ha encontrado algo?',r.encontrado?'Sí':'No'],['Qué',r.hallazgo],['Descripción',r.detalle]],
   ld:[['Fecha',fecha(r.fecha)],['Línea / Máquina',[r.maquina,r.molde].filter(Boolean).join(' · ')],['Turno',r.turno],['Motivo',[r.motivo,r.motivo_detalle].filter(Boolean).join(': ')],['Inspección visual',r.inspeccion],['Acción correctiva',r.accion],['Realizado por',r.realizado_por],['Verificado por (Calidad)',r.volante],['Fecha verificación',fechaHora(r.creado)],['Línea liberada',r.liberada?'Sí':'No'],['Observaciones',r.observaciones],['Coordinador',r.coordinador]],
   po:[...base,['Área',r.area],['Línea / máquina',[r.maquina,r.molde].filter(Boolean).join(' · ')],['OF',r.orden],['¿Está hecho?',r.realizado?'Sí':'No'],['¿Bien hecho?',r.realizado?(r.correcto?'OK':'NO OK'):''],['Puntos con fallo',(r.puntos||[]).join('\n')],['Detectado',r.detalle]],
   pqs:[...base,['Momento',r.momento],['Línea',[r.linea,r.molde].filter(Boolean).join(' · ')],['Producto',pt],['Lote',r.lote],['Envase',`${r.envase||''} ${r.gramos||''} g · ${r.n_botes||''} botes`],['Comentarios',r.comentarios]],
   mt:[['Fecha',fecha(r.fecha)],['Producto',pt],['Lote',r.lote],...C.degustaciones.map(m=>{const x=(r.degustacion||{})[K(m)];return ['Degustación '+m.toLowerCase(),x?(x.ok?'Cogida '+(x.hora||'')+' · '+(x.quien||''):'No cogida · '+(x.quien||'')):'Sin registrar']}),['Muestroteca',`${r.muestroteca??'—'} de ${C.muestrotecaUds} guardadas`],['Comentarios',r.comentarios],['Estado',r.cerrado?'Terminado '+fechaHora(r.cerrado_en)+' · '+(r.cerrado_por||''):'En curso'],['Empezado por',r.volante+' · '+(r.turno||'')]],
   ba:[...base,['Línea',r.linea],['Semielaborado',pt],['OF / lote',r.orden],...((S.E&&S.E.banado)||[]).map(x=>{const d=(r.defectos||{})[x.k]||{};return [x.es,`${d.a||0} ámbar · ${d.r||0} rojo`]}),['Total',`${r.verde} verde · ${r.ambar} ámbar · ${r.rojo} rojo de ${r.piezas} piezas (${pct(r.ambar+r.rojo,r.piezas)}% defectuosas)`],['Resultado',r.resultado],['Comentarios',r.comentarios]],
   tm:[['Fecha prevista',fecha(r.fecha)+(r.turno_previsto?' · turno '+r.turno_previsto:'')],['Instrucciones',r.instrucciones],['Estado',r.estado],['Hecho por',r.completado_en?(r.volante||'')+' · '+fechaHora(r.completado_en)+' · '+(r.turno||'')+' · '+(r.coordinador||''):''],['En el congelador',r.completado_en?(r.congelador?'Sí':'No'):'']],
   ot:[['Tarea',r.titulo],['Para',r.asignado_nombre],['Fecha prevista',fecha(r.fecha)+(r.turno_previsto?' · turno '+r.turno_previsto:'')],['Instrucciones',r.instrucciones],['Foto obligatoria',r.pide_foto?'Sí':'No'],['Resultado',r.estado],['Qué ha pasado / comentario',r.respuesta],['Hecha por',r.completado_en?(r.volante||'')+' · '+fechaHora(r.completado_en)+' · '+(r.turno||'')+' · '+(r.coordinador||''):'']]
  })[t]}
function find(t,id){return all(t).find(x=>x.id===id)}
async function abrir(t,id){const r=find(t,id);if(!r)return;
  dc.dataset.t=t;dc.dataset.id=id;dc.innerHTML=detalle(t,r);dlg.showModal();
  if((r.fotos||[]).length){const {data}=await sb.storage.from('fotos').createSignedUrls(r.fotos,3600);
    if(dlg.open&&dc.dataset.id===id){r._urls=(data||[]).map(x=>x.signedUrl).filter(Boolean);const g=$('#dfotos');if(g)g.innerHTML=fotosG(r._urls)}}
  if(t==='ot'&&(r.adjuntos||[]).length){const {data}=await sb.storage.from('estandar').createSignedUrls(r.adjuntos.map(a=>a.path),3600);const g=$('#dadj');
    if(g&&dc.dataset.id===id)g.innerHTML=r.adjuntos.map((a,i)=>{const u=((data||[])[i]||{}).signedUrl;return u?`<a href="${esc(u)}" target="_blank" rel="noopener">${a.tipo==='pdf'?'📄':'🖼'} ${esc(a.nombre)}</a>`:esc(a.nombre)}).join('<br>')}
  if(t==='inc'&&!r.revisado&&!pend(r)&&r.estado!=='Cerrada'){const now=new Date().toISOString();const {error}=await sb.from('incidencias').update({revisado:now}).eq('id',id);if(!error)r.revisado=now}
}
function botesHTML(r){const A=(S.E?S.E.atributos:[]).filter(a=>(r.botes||[]).some(b=>(b.v||{})[a.k]!=null));
  return `<div class="tscroll"><table class="small"><thead><tr><th>Bote</th><th>Piezas</th>${A.map(a=>`<th title="${esc(a.en)}">${esc(a.es)}</th>`).join('')}<th>Producto</th><th>Envase</th><th>Comentario</th></tr></thead><tbody>${(r.botes||[]).map(b=>`<tr><td class="num">${b.n}</td><td class="num">${b.piezas??''}</td>${A.map(a=>`<td>${chip((b.v||{})[a.k])}</td>`).join('')}<td>${chip(b.prod)}</td><td>${chip(b.pack)}</td><td>${esc(b.com||'')}</td></tr>`).join('')}</tbody></table></div>`}
function tmItemsHTML(r){return (r.items||[]).map(i=>{const x=i.resultado||{};return `<div class="blk" style="background:var(--panel);border:1px solid var(--line)"><b>${i.tipo==='superficie'?'Superficie: '+esc(i.superficie)+' · '+esc(i.hisopos||2)+' hisopos · '+(i.modo==='operativo'?'Operativo':'Verificación de limpieza'):'Muestra: '+esc(i.clase||'')+' · '+esc([i.codigo,(i.producto&&i.producto.descripcion)||i.descripcion].filter(Boolean).join(' · '))+' · '+esc(i.cantidad||'')}</b>
   ${i.resultado?`<p class="small" style="margin:6px 0">${x.ok?'<span class="pill ok">OK</span>':'<span class="pill no">NO OK</span>'} ${esc(x.hora||'')} · ${esc(x.volante||'')}${x.lote?' · lote '+esc(x.lote):''}${x.descripcion?' · '+esc(x.descripcion):''}${x.comentario?'<br>'+esc(x.comentario):''}${(x.checks||[]).length?'<br><span class="mut">Comprobaciones: '+esc(x.checks.join(', '))+'</span>':''}</p>`:'<p class="mut small">Pendiente</p>'}
   <label class="small" style="margin:6px 0 4px">Resultado del laboratorio <span class="opt-t">(opcional)</span></label><input type="text" data-lab="${esc(i.id)}" value="${esc(i.lab||'')}" placeholder="Ej.: < 10 ufc · conforme"></div>`}).join('')}
function detalle(t,r){
  const D=campos(t,r);
  const rev=`<label for="dCom">Comentario de Calidad</label><textarea id="dCom">${esc(r.comentario||'')}</textarea>`;
  const dec=t==='inc'?`<div class="blk"><h3>Decisión de Calidad</h3>
    <div class="grid2"><div><label for="dEst">Estado</label><select id="dEst">${opts(['Abierta','Cerrada'],r.estado)}</select></div>
    ${r.bloqueo?`<div><label for="dLib">Mercancía bloqueada: decisión</label><select id="dLib">${opts(C.liberaciones,C.liberaciones.includes(r.liberacion)?r.liberacion:(r.liberacion?'Otro':''),'Pendiente de decisión')}</select></div>`:'<div></div>'}</div>
    ${r.bloqueo?`<label for="dLibO">Si es «Otro», ¿cuál?</label><input type="text" id="dLibO" value="${esc(r.liberacion&&!C.liberaciones.includes(r.liberacion)?r.liberacion:'')}">`:''}
    ${rev}${r.liberacion_fecha?`<p class="mut small">Decisión registrada el ${esc(fechaHora(r.liberacion_fecha))}</p>`:''}
    <div class="row"><button class="pri" data-act="saveInc">Guardar</button></div></div>`
   :`<div class="blk"><h3>Revisión de Calidad</h3>${rev}<div class="row"><button class="pri" data-act="saveRev">${r.revisado?'Guardar':'Guardar y marcar como revisado'}</button>${r.revisado?`<span class="mut small">Revisado el ${esc(fechaHora(r.revisado))}</span>`:''}</div></div>`;
  return `<header><div><p class="kick">${esc(TIT[t])}</p><h2>${esc(r.numero)}</h2></div><button data-act="close" aria-label="Cerrar">✕</button></header>
   <dl class="det">${D.filter(x=>x[1]).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}${r.registro?`<dt>Registro</dt><dd>${esc(r.registro)}</dd>`:''}<dt>Guardado</dt><dd>${esc(fechaHora(r.creado))}</dd></dl>
   ${t==='pqs'?botesHTML(r):''}${t==='tm'?tmItemsHTML(r):''}${t==='ot'&&(r.adjuntos||[]).length?`<h3 style="font-size:18px;margin-top:14px">Adjuntos</h3><p id="dadj" class="small">Cargando…</p>`:''}
   ${['inc','rx','ld','po','pqs','ba','ot'].includes(t)?`<h3 style="font-size:18px;margin-top:14px">Fotos</h3><div class="fotos big" id="dfotos">${(r.fotos||[]).length?'<p class="mut small">Cargando fotos…</p>':'<p class="mut small">Sin fotos.</p>'}</div>`:''}
   ${dec}<div class="row">${['inc','rx'].includes(t)?'<button data-act="print">Imprimir</button>':''}<span class="sp"></span><button data-act="delReg">${t==='tm'&&r.estado==='Pendiente'?'Anular toma':t==='ot'&&r.estado==='Pendiente'?'Anular tarea':'Borrar registro'}</button></div>`;
}
function cur(){const t=dc.dataset.t;return {t,r:find(t,dc.dataset.id)}}

// Registro imprimible con cabecera de documento controlado (incidencias y rayos X)
function imprimir(t,r){
  const R=C.registros[t==='inc'?'incidencias':'rayosx'],p=r.producto||{},base=location.href.replace(/[^/]*$/,'');
  const D=t==='inc'?[['Nº',r.numero],['Fecha / hora',fecha(r.fecha)+' '+(r.hora||'')],['Volante',r.volante],['Turno / coordinador',(r.turno||'')+' · '+(r.coordinador||'')],['Área',r.area],['Tipo de no conformidad',r.tipo],['Producto',[r.codigo,p.descripcion].filter(Boolean).join(' · ')],['Marca / cliente',p.cliente],['Lote',r.lote],['Cantidad afectada',cantTxt(r)],['Descripción',r.descripcion],['Origen (causa raíz)',r.origen],['Magnitud',r.magnitud],['Acción correctiva',accionesTxt(r)],['¿Mercancía bloqueada?',r.bloqueo?'Sí':'No'],['Decisión mercancía',r.liberacion],['Estado',r.estado],['Comentario de Calidad',r.comentario]]
   :[['Nº',r.numero],['Fecha / hora',fecha(r.fecha)+' '+(r.hora||'')],['Volante',r.volante],['Turno / coordinador',(r.turno||'')+' · '+(r.coordinador||'')],['Producto',[r.codigo,p.descripcion].filter(Boolean).join(' · ')],['Marca / cliente',p.cliente],['Lote',r.lote],['¿Se ha encontrado algo?',r.encontrado?'Sí':'No'],['Qué',r.hallazgo],['Descripción',r.detalle],['Revisado por Calidad',r.revisado?fechaHora(r.revisado):'No'],['Comentario de Calidad',r.comentario]];
  const w=window.open('','_blank');if(!w){toast('Permite las ventanas emergentes para imprimir');return}
  w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(r.numero)}</title><style>
  body{font:12px/1.45 Arial,sans-serif;color:#3B2625;margin:18mm 14mm}table{border-collapse:collapse;width:100%}td,th{border:1px solid #3B2625;padding:6px 8px;vertical-align:top;text-align:left}
  .h td{text-align:center;vertical-align:middle}.h img{width:110px;filter:brightness(0)}.h .t{font:700 16px Georgia,serif}.h .m{text-align:left;font-size:11px;width:150px}
  .d th{width:30%;background:#F3F4F6;font-weight:700}.d td{white-space:pre-wrap}.f{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.f img{width:31%;border:1px solid #3B2625}
  h3{font:700 14px Georgia,serif;margin:16px 0 6px}@page{size:A4;margin:0}</style></head><body>
  <table class="h"><tr><td style="width:150px"><img src="${base}img/logo.png" alt="Froozz"></td><td class="t">${esc(R.titulo.toUpperCase())}<br><span style="font:12px Arial">${esc(C.empresa)}</span></td>
  <td class="m">Código: ${esc(R.codigo)}<br>Revisión: ${esc(R.rev)}<br>Fecha rev: ${esc(R.fecha)}<br>Página 1 de 1</td></tr></table>
  <table class="d" style="margin-top:14px">${D.filter(x=>x[1]).map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
  ${(r._urls||[]).length?`<h3>Fotos</h3><div class="f">${r._urls.map(u=>`<img src="${esc(u)}">`).join('')}</div>`:''}
  <p style="margin-top:14px;font-size:10px;color:#6B5250">Registro hecho con: ${esc(r.registro||'')} · Guardado: ${esc(fechaHora(r.creado))}</p>
  <script>window.onload=()=>setTimeout(()=>print(),400)<\/script></body></html>`);w.document.close();
}

// ================= Excel =================
const dt=VC.dateCell;
const PQS_COLS=['Production date','Batch number','Production line','Hour','Production shift','Pot number','Pieces per pot','Top coating coverage','Bottom coating coverage','Coating Cracks/lost chocolate coating','Leakage/Pot Fouling','Final result\nProduct','Comments - Products','Design/Artwork Colour','Integrity – Assembly','Artwork – Print','Appearance – BBD Coding','Appearance – Dented Pints','Lid Fit - Looseness','Appearance – Cleanliness','Appearance – Scuffing','Appearance – Lid Assembly','Integrity – Closure','Appearance – Product Fill','Final result\nPackaging','Comments','Doypack – Sealing','Doypack – Zip','Doypack – Bag integrity','Doypack – Shape','Pieces count','Product code','Product','Customer','Nº control','Quality patrol','Coordinator'];
const PQS_K1=['piezas','top','bottom','cracks','fouling'],PQS_K2=['colour','assembly','print','bbd','dented','lidfit','clean','scuff','lidassembly','closure','fill'],PQS_K3=['sellado','zip','bolsa','forma'];
const xv=v=>v==null?'':v===0?'N/A':v;
function xls(x){const nombre=n=>`${n} ${S.f.desde} a ${S.f.hasta}.xlsx`,rev=L=>L.slice().reverse();
  if(x==='r2')return VC.descargarExcel(nombre('R-2_NC volante'),[{name:'INFORME',rows:[VC.R2_COLS,...rev(F.inc()).map(VC.filaR2)],widths:[12,12,9,16,22,30,12,10,12,12,50,40,10,50,10,10,16,22,18,12,14,30,10,10,16,16,12,16]}]);
  if(x==='inc')return VC.descargarExcel(nombre('Incidencias volante'),[{name:'Incidencias',rows:[['Nº','Fecha','Hora','Volante','Turno','Coordinador','Área','Tipo','Código','Producto','Tipo artículo','Estado artículo','Marca / cliente','Lote','Cantidad','Unidad','Descripción','Origen (causa raíz)','Magnitud','Acción correctiva','Responsables','¿Mercancía bloqueada?','Decisión mercancía','Fecha decisión','Estado','Comentario Calidad','Nº fotos','Registro','Guardado'],...rev(F.inc()).map(r=>{const p=r.producto||{};return [r.numero,dt(r.fecha),r.hora,r.volante,r.turno,r.coordinador,r.area,r.tipo,r.codigo,p.descripcion||'',p.tipo||'',p.estado||'',p.cliente||'',r.lote,r.cantidad??'',r.unidad||'',r.descripcion,r.origen,r.magnitud,accionesTxt(r),VC.responsablesTxt(r),r.bloqueo?'Sí':'No',r.liberacion||'',r.liberacion_fecha?fechaHora(r.liberacion_fecha):'',r.estado,r.comentario||'',(r.fotos||[]).length,r.registro||'',fechaHora(r.creado)]})],widths:[12,11,7,18,8,16,14,22,9,34,16,10,14,12,9,9,50,40,10,50,20,10,18,16,10,30,7,26,16]}]);
  if(x==='rx')return VC.descargarExcel(nombre('Rayos X volante'),[{name:'Rayos X',rows:[['Nº','Fecha','Hora','Volante','Turno','Coordinador','Código','Producto','Marca / cliente','Lote','¿Encontrado?','Qué','Descripción','Nº fotos','Revisado','Comentario Calidad','Registro','Guardado'],...rev(F.rx()).map(r=>{const p=r.producto||{};return [r.numero,dt(r.fecha),r.hora,r.volante,r.turno,r.coordinador,r.codigo,p.descripcion||'',p.cliente||'',r.lote,r.encontrado?'Sí':'No',r.hallazgo||'',r.detalle||'',(r.fotos||[]).length,r.revisado?fechaHora(r.revisado):'',r.comentario||'',r.registro||'',fechaHora(r.creado)]})],widths:[12,11,7,18,8,16,9,34,14,12,10,14,40,7,16,30,26,16]}]);
  if(x==='ld')return VC.descargarExcel(nombre('Verificacion limpieza'),[{name:'Limpieza',rows:[['Nº','Fecha','Línea / Máquina','Turno','Motivo','Inspección visual','Acción correctiva \n(obligatoria si NOK)','Realizado por','Verificado por (Calidad)','Fecha verificación','Línea liberada','Observaciones'],...rev(F.ld()).map(r=>[r.numero,dt(r.fecha),[r.maquina,r.molde].filter(Boolean).join(' · '),r.turno,[r.motivo,r.motivo_detalle].filter(Boolean).join(': '),r.inspeccion,r.accion||'',r.realizado_por,r.volante,fechaHora(r.creado),r.liberada?'Sí':'No',r.observaciones||''])],widths:[12,11,34,8,26,10,40,18,18,16,8,40]}]);
  if(x==='po')return VC.descargarExcel(nombre('Preoperativos'),[{name:'Preoperativos',rows:[['Nº','Fecha','Hora','Volante','Turno','Coordinador','Área','Línea / máquina','OF','¿Hecho?','¿Bien hecho?','Puntos con fallo','Detectado','Comentario Calidad','Registro'],...rev(F.po()).map(r=>[r.numero,dt(r.fecha),r.hora,r.volante,r.turno,r.coordinador,r.area,[r.maquina,r.molde].filter(Boolean).join(' · '),r.orden||'',r.realizado?'Sí':'No',r.realizado?(r.correcto?'OK':'NO OK'):'',(r.puntos||[]).join(', '),r.detalle||'',r.comentario||'',r.registro||''])],widths:[12,11,7,18,8,16,10,34,14,7,9,40,50,30,30]}]);
  if(x==='pqs'){const rows=[PQS_COLS];rev(F.pqs()).forEach(r=>{const p=r.producto||{};(r.botes||[]).forEach((b,i)=>{const v=b.v||{};rows.push([dt(r.fecha),r.lote,lineaEN(r.linea),r.hora,r.momento?`${r.momento} - ${r.turno||''}`:(r.turno||''),b.n,...PQS_K1.map(k=>xv(v[k])),xv(b.prod),b.com||'',...PQS_K2.map(k=>xv(v[k])),xv(b.pack),i===0?(r.comentarios||''):'',...PQS_K3.map(k=>xv(v[k])),b.piezas??'',r.codigo,p.descripcion||'',p.cliente||'',r.numero,r.volante,r.coordinador])})});
    return VC.descargarExcel(nombre('Control calidad envasado'),[{name:'Control PQS',rows,widths:[11,11,10,7,16,6,8,8,8,8,8,8,30,8,8,8,8,8,8,8,8,8,8,8,8,30,8,8,8,8,7,8,34,12,12,16,16]}])}
  if(x==='ba'){const D=(S.E&&S.E.banado)||[];return VC.descargarExcel(nombre('Control calidad bañado'),[{name:'Bañado',rows:[['Nº','Fecha','Hora','Volante','Turno','Coordinador','Línea','OF / lote','Código','Semielaborado','Piezas',...D.flatMap(x=>[x.es+' · ámbar',x.es+' · rojo']),'Verde','Ámbar','Rojo','% defectuosas','Resultado','Comentarios','Comentario Calidad'],...rev(F.ba()).map(r=>[r.numero,dt(r.fecha),r.hora,r.volante,r.turno,r.coordinador,corto(r.linea),r.orden||'',r.codigo,(r.producto||{}).descripcion||'',r.piezas,...D.flatMap(x=>{const d=(r.defectos||{})[x.k]||{};return [d.a||0,d.r||0]}),r.verde,r.ambar,r.rojo,pct(r.ambar+r.rojo,r.piezas),r.resultado,r.comentarios||'',r.comentario||''])],widths:[12,11,7,18,8,16,10,14,8,30,7,...D.flatMap(()=>[10,10]),7,7,7,10,10,40,30]}])}
  if(x==='mt')return VC.descargarExcel(nombre('Muestroteca y degustaciones'),[{name:'Muestroteca',rows:[['Nº','Fecha guardado','Código','Producto','Cliente','Lote',...C.degustaciones.map(m=>'Degustación '+m.toLowerCase()),'Muestroteca guardadas','No guardadas','Comentarios','Estado','Terminado por','Empezado por'],...rev(F.mt()).map(r=>{const p=r.producto||{};return [r.numero,dt(r.fecha),r.codigo,p.descripcion||'',p.cliente||'',r.lote,...C.degustaciones.map(m=>{const g=(r.degustacion||{})[K(m)];return g?(g.ok?'Sí '+(g.hora||''):'No'):''}),r.muestroteca??'',r.muestroteca==null?'':C.muestrotecaUds-r.muestroteca,r.comentarios||'',r.cerrado?(mtIncompleto(r)?'Terminado incompleto':'Completo'):'En curso',r.cerrado_por||'',r.volante||'']})],widths:[12,11,8,34,12,12,12,12,12,10,10,40,18,18,18]}]);
  if(x==='tm'){const rows=[['Nº','Fecha prevista','Turno previsto','Tipo','Superficie / muestra','Hisopos / cantidad','Modo','Resultado','Hora','Lote','Descripción','Comprobaciones','Comentario','Volante','Congelador','Resultado laboratorio','Estado']];
    rev(F.tm()).forEach(m=>(m.items||[]).forEach(i=>{const x=i.resultado||{};rows.push([m.numero,dt(m.fecha),m.turno_previsto||'',i.tipo==='superficie'?'Superficie':'Muestra',i.tipo==='superficie'?i.superficie:[i.clase,i.codigo,(i.producto&&i.producto.descripcion)||i.descripcion].filter(Boolean).join(' · '),i.tipo==='superficie'?(i.hisopos||2)+' hisopos':(i.cantidad||''),i.tipo==='superficie'?(i.modo==='operativo'?'Operativo':'Verificación de limpieza'):'',i.resultado?(x.ok?'OK':'NO OK'):'',x.hora||'',x.lote||'',x.descripcion||'',(x.checks||[]).join(', '),x.comentario||'',x.volante||'',m.completado_en?(m.congelador?'Sí':'No'):'',i.lab||'',m.estado])}));
    return VC.descargarExcel(nombre('Toma de muestras'),[{name:'Toma de muestras',rows,widths:[12,11,9,10,40,12,18,9,7,12,30,30,30,16,9,26,14]}])}
  if(x==='ot')return VC.descargarExcel(nombre('Otras tareas'),[{name:'Otras tareas',rows:[['Nº','Fecha prevista','Turno previsto','Tarea','Instrucciones','Para','Adjuntos','Foto obligatoria','Resultado','Qué ha pasado / comentario','Hecha por','Fecha y hora','Turno','Coordinador','Nº fotos','Comentario Calidad'],...rev(F.ot()).map(r=>[r.numero,dt(r.fecha),r.turno_previsto||'',r.titulo,r.instrucciones||'',r.asignado_nombre||'',(r.adjuntos||[]).map(a=>a.nombre).join(', '),r.pide_foto?'Sí':'No',r.estado,r.respuesta||'',r.volante||'',r.completado_en?fechaHora(r.completado_en):'',r.turno||'',r.coordinador||'',(r.fotos||[]).length,r.comentario||''])],widths:[12,11,9,36,50,24,24,8,10,40,18,16,9,16,7,30]}]);
  if(x==='per'){const X=perCalc(),G=g=>[['','Controles','Botes','Producto rojo %','Producto ámbar %','Envase rojo %','Envase ámbar %'],...g.map(r=>[r.k,r.c,r.n,r.pr,r.pa,r.kr,r.ka])];
    return VC.descargarExcel(nombre('Resultados PQS'),[{name:'Características',rows:[['Característica','Characteristic','Verde %','Ámbar %','Rojo %'],...X.peores.map(x=>[x.a.es,x.a.en,P(x.o,3),P(x.o,2),P(x.o,1)])],widths:[34,34,10,10,10]},{name:'Por línea',rows:G(X.lin),widths:[20,10,10,14,14,14,14]},{name:'Por turno',rows:G(X.tur),widths:[20,10,10,14,14,14,14]},{name:'Por semana',rows:G(X.sem),widths:[20,10,10,14,14,14,14]},{name:'Por producto',rows:G(X.prodG),widths:[50,10,10,14,14,14,14]}])}
}

// ================= Eventos =================
$('#out').onclick=async()=>{await sb.auth.signOut();S.user=null;render()};
app.addEventListener('click',async e=>{
  const tab=e.target.closest('[data-tab]');if(tab){S.tab=tab.dataset.tab;S.f.estado='';return render()}
  const sub=e.target.closest('[data-sub]');if(sub){S.sub=sub.dataset.sub;return render()}
  const inf=e.target.closest('[data-inf]');if(inf){S.inf.tipo=inf.dataset.inf;return render()}
  const tr=e.target.closest('tr[data-open]');if(tr){const [t,id]=tr.dataset.open.split(':');return abrir(t,id)}
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='xls')return xls(b.dataset.x);
  if(a==='verVol'){S.f.volante=b.dataset.v;S.tab='pqs';toast('Mostrando solo los registros de '+b.dataset.v+' (filtro «Volante»)');return render()}
  if(a==='addCoord'){const n=$('#nc').value.trim().replace(/\s+/g,' ');if(n.length<2)return toast('Escribe el nombre');const {error}=await sb.from('coordinadores').insert({nombre:n});if(error)return toast(/duplicate|unique/.test(error.message)?'Ese coordinador ya está':'No se ha podido añadir');toast('Coordinador añadido');return cargar()}
  if(a==='togCoord'){const c=S.coords.find(x=>String(x.id)===b.dataset.id);await sb.from('coordinadores').update({activo:!c.activo}).eq('id',c.id);return cargar()}
  if(a==='delCoord'){const c=S.coords.find(x=>String(x.id)===b.dataset.id);if(!confirm(`¿Borrar a ${c.nombre} de la lista? Los registros ya hechos lo conservan.`))return;await sb.from('coordinadores').delete().eq('id',c.id);return cargar()}
  if(a==='togPerf'){const p=S.perfiles.find(x=>x.id===b.dataset.id);await sb.from('perfiles').update({activo:!p.activo}).eq('id',p.id);return cargar()}
  if(a==='ocultarClave'){S.claveNueva=null;return render()}
  if(a==='resetClave'){const p=S.perfiles.find(x=>x.id===b.dataset.id);const A='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint32Array(10));const sug=Array.from(r,x=>A[x%A.length]).join('');
    const c=prompt(`Contraseña nueva para ${p.usuario} (mínimo 8 caracteres). Te propongo una al azar:`,sug);if(!c)return;if(c.length<8)return toast('Mínimo 8 caracteres');
    const {error}=await sb.rpc('restablecer_clave',{p_id:p.id,p_clave:c});if(error)return toast('No se ha podido cambiar: '+error.message);S.claveNueva={u:p.usuario,c};toast('Contraseña cambiada');return cargar()}
  if(a==='renPerf'){const p=S.perfiles.find(x=>x.id===b.dataset.id);const n=prompt('Nombre del volante',p.nombre);if(!n||n.trim().length<2)return;await sb.from('perfiles').update({nombre:n.trim()}).eq('id',p.id);toast('Nombre cambiado. Los registros nuevos saldrán con este nombre.');return cargar()}
  if(a==='cancelMaestro'){S.nuevoMaestro=null;return render()}
  if(a==='saveMaestro'){const N=S.nuevoMaestro;b.disabled=true;b.textContent='Guardando…';
    const {error}=await sb.from('maestro').upsert({id:1,datos:N,archivo:N.archivo,cargado:new Date().toISOString()});
    if(error){b.disabled=false;b.textContent='Guardar maestro';return toast('No se ha podido guardar: '+error.message)}
    S.nuevoMaestro=null;toast('Maestro actualizado');return cargar()}
  if(a==='saveListas'){const rows=LISTAS.map(([k])=>({clave:k,valores:$('#l_'+k).value.split('\n').map(x=>x.trim()).filter(Boolean)}));const {error}=await sb.from('listas').upsert(rows);if(error)return toast('No se han podido guardar');toast('Listas guardadas');return cargar()}
  if(a==='saveCajas'){const r0=lotesPQS()[S.inf.lote][0],v=$('#icajas').value;const {error}=await sb.from('liberaciones').upsert({lote:r0.lote,cajas:v===''?null:+v,actualizado:new Date().toISOString()});if(error)return toast('No se ha podido guardar');S.lib[r0.lote]={lote:r0.lote,cajas:v===''?null:+v};toast('Guardado');return render()}
  if(a==='printLib')return imprimirLib();
  if(a==='cerrarLotePanel'){const l=(S.lotes||[]).find(x=>x.id===b.dataset.id);if(!l||!confirm(`¿Cerrar el lote ${l.lote} (${corto(l.linea)})?`))return;
    const {error}=await sb.rpc('cerrar_lote_pqs',{p_id:l.id,p_comentario:'Cerrado desde el panel de Calidad'});if(error)return toast('No se ha podido cerrar: '+error.message);toast('Lote cerrado');return cargar()}
  // Otras tareas
  if(a==='taNueva'){S.tarea={titulo:'',asignado:'',fecha:hoy(),turno:'',instrucciones:'',pide_foto:false,adj:[]};S.err='';return render()}
  if(a==='taCancelar'){S.tarea=null;S.err='';return render()}
  if(a==='taQuitarAdj'){S.tarea.adj.splice(+b.dataset.i,1);return render()}
  if(a==='taGuardar')return guardarTarea(b);
  // Programar toma de muestras
  if(a==='progNuevo'){S.prog={fecha:hoy(),turno:'',instrucciones:'',items:[]};S.err='';return render()}
  if(a==='progCancelar'){S.prog=null;S.err='';return render()}
  if(a==='progAdd'){S.prog.items.push(b.dataset.t==='superficie'?{tipo:'superficie',superficie:'',hisopos:2,modo:'verificacion'}:{tipo:'muestra',clase:'',cantidad:'',codigo:'',descripcion:''});return render()}
  if(a==='progQuitar'){S.prog.items.splice(+b.dataset.i,1);return render()}
  if(a==='progGuardar'){const p=S.prog,f=[];if(!p.fecha)f.push('la fecha');if(!p.items.length)f.push('al menos una toma');
    p.items.forEach((i,n)=>{if(i.tipo==='superficie'&&!i.superficie.trim())f.push(`la superficie de la toma ${n+1}`);if(i.tipo==='muestra'){if(!i.clase)f.push(`qué muestra es (toma ${n+1})`);if(!String(i.cantidad||'').trim())f.push(`la cantidad (toma ${n+1})`)}});
    if(f.length){S.err='Falta: '+f.join(', ')+'.';return render()}
    const items=p.items.map((i,n)=>{const o={id:'t'+(n+1),...i};if(i.tipo==='superficie'){o.superficie=i.superficie.trim();o.hisopos=+i.hisopos||2}else{o.codigo=K(i.codigo)||null;const ar=VC.art(i.codigo);o.producto=ar?VC.snap(ar):null}return o});
    const {error}=await sb.from('muestreos').insert({fecha:p.fecha,turno_previsto:p.turno||null,instrucciones:(p.instrucciones||'').trim()||null,items});
    if(error)return toast('No se ha podido guardar: '+error.message);S.prog=null;S.err='';toast('Toma de muestras programada');return cargar()}
});
app.addEventListener('input',e=>{const t=e.target;
  if(t.id==='fq'){S.f.q=t.value;clearTimeout(t._q);t._q=setTimeout(()=>{const pos=t.selectionStart;render();const q=$('#fq');if(q){q.focus();q.setSelectionRange(pos,pos)}},300);return}
  if(S.tarea&&t.dataset.tg&&t.type!=='checkbox'){S.tarea[t.dataset.tg]=t.value;if(S.err){S.err='';const er=app.querySelector('.err');if(er)er.remove()}return}
  if(S.prog&&t.dataset.g){S.prog[t.dataset.g]=t.value;return}
  if(S.prog&&t.dataset.i!==undefined&&t.dataset.k){const it=S.prog.items[+t.dataset.i];it[t.dataset.k]=t.value;if(t.dataset.k==='codigo'){const s=$('#pc'+t.dataset.i);if(s)s.textContent=(VC.art(t.value)||{}).d||''}}
});
app.addEventListener('change',async e=>{
  const t=e.target,f=S.f;
  if(t.id==='fd'||t.id==='fh'){f.desde=$('#fd').value||hace(60);f.hasta=$('#fh').value||hoy();return cargar()}
  if(t.id==='fv'){f.volante=t.value;return render()}if(t.id==='ft'){f.turno=t.value;return render()}if(t.id==='fe'){f.estado=t.value;return render()}
  if(t.id==='ilote'){S.inf.lote=t.value;return render()}
  if(t.id==='pcod'){S.inf.codigo=t.value;return render()}if(t.id==='plin'){S.inf.linea=t.value;return render()}if(t.id==='ptur'){S.inf.turno=t.value;return render()}
  if(S.tarea&&t.dataset.tg){S.tarea[t.dataset.tg]=t.type==='checkbox'?t.checked:t.value;return}
  if(t.id==='taadj'&&S.tarea){const files=[...t.files];for(const f of files){const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name);
      if(pdf){if(f.size>20*1048576){toast('«'+f.name+'» pesa más de 20 MB');continue}S.tarea.adj.push({nombre:f.name,tipo:'pdf',blob:f})}
      else{try{S.tarea.adj.push({nombre:f.name.replace(/\.[^.]+$/,'')+'.jpg',tipo:'img',blob:await VC.reducirFoto(f)})}catch(err){toast('No se ha podido leer «'+f.name+'»')}}}
    return render()}
  if(S.prog&&t.dataset.g){S.prog[t.dataset.g]=t.value;return}
  if(S.prog&&t.dataset.i!==undefined&&t.dataset.k){S.prog.items[+t.dataset.i][t.dataset.k]=t.value;return}
  if(t.id==='fmae'){const file=t.files[0];if(!file)return;
    try{const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});S.nuevoMaestro=VC.leerMaestro(wb,file.name)}catch(err){console.error(err);toast('No se ha podido leer ese Excel')}render()}
  if(t.id==='fpdf'){const file=t.files[0];if(!file)return;toast('Subiendo PDF…');
    const {error}=await sb.storage.from('estandar').upload('pqs.pdf',file,{contentType:'application/pdf',upsert:true});if(error)return toast('No se ha podido subir el PDF: '+error.message);
    const {error:e2}=await sb.from('estandar').upsert({id:1,pdf:'pqs.pdf',cargado:new Date().toISOString()});if(e2)return toast('No se ha podido guardar');toast('PDF del estándar cargado');return cargar()}
  if(t.id==='fcrit'){const files=[...t.files];if(!files.length)return;const pr=$('#estprog');let ok=0,ko=0;
    const js=files.find(f=>/\.json$/i.test(f.name));
    if(js){try{const datos=JSON.parse(await js.text());if(!datos.atributos)throw new Error('json');const {error}=await sb.from('estandar').upsert({id:1,datos,cargado:new Date().toISOString()});if(error)throw error;pr.textContent='Criterios cargados. Subiendo fotos…'}catch(err){pr.textContent='El archivo de criterios no es válido.';return}}
    const imgs=files.filter(f=>/\.jpe?g$/i.test(f.name));
    for(const f of imgs){const {error}=await sb.storage.from('estandar').upload('fotos/'+f.name.replace(/\.jpeg$/i,'.jpg'),f,{contentType:'image/jpeg',upsert:true});if(error)ko++;else ok++;pr.textContent=`Subiendo fotos… ${ok+ko} de ${imgs.length}`}
    pr.textContent=`${js?'Criterios cargados. ':''}${ok} foto${ok===1?'':'s'} subida${ok===1?'':'s'}${ko?` · ${ko} con error (vuelve a intentarlo)`:''}.`;toast('Estándar actualizado');const {data}=await sb.from('estandar').select('datos,pdf,cargado').eq('id',1).maybeSingle();S.Emeta=data;S.E=data&&data.datos;const keep=pr.textContent;render();const p2=$('#estprog');if(p2)p2.textContent=keep}
});
dlg.addEventListener('click',async e=>{
  if(e.target===dlg)return dlg.close();
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,{t,r}=cur();
  if(a==='close')return dlg.close();
  if(a==='print')return imprimir(t,r);
  if(a==='saveInc'){const lib=$('#dLib')?($('#dLib').value==='Otro'?($('#dLibO').value.trim()||'Otro'):$('#dLib').value):null;
    const upd={estado:$('#dEst').value,comentario:$('#dCom').value.trim()||null,revisado:r.revisado||new Date().toISOString()};
    if(r.bloqueo){upd.liberacion=lib||null;upd.liberacion_fecha=lib?(lib===r.liberacion&&r.liberacion_fecha?r.liberacion_fecha:new Date().toISOString()):null}
    const {error}=await sb.from('incidencias').update(upd).eq('id',r.id);if(error)return toast('No se ha podido guardar');Object.assign(r,upd);toast('Guardado');dlg.close();return}
  if(a==='saveRev'){const upd={comentario:$('#dCom').value.trim()||null,revisado:r.revisado||new Date().toISOString()};
    if(t==='tm'){upd.items=(r.items||[]).map(i=>{const el=dc.querySelector(`[data-lab="${CSS.escape(i.id)}"]`);const v=el?el.value.trim():'';return v?{...i,lab:v}:(({lab,...x})=>x)(i)})}
    const {error}=await sb.from(TB[t]).update(upd).eq('id',r.id);if(error)return toast('No se ha podido guardar');Object.assign(r,upd);toast('Guardado');dlg.close();return}
  if(a==='delReg'){if(!confirm(`¿Borrar el registro ${r.numero}? No se puede deshacer.`))return;
    if((r.fotos||[]).length)await sb.storage.from('fotos').remove(r.fotos);
    if((r.adjuntos||[]).length)await sb.storage.from('estandar').remove(r.adjuntos.map(a=>a.path));
    const {error}=await sb.from(TB[t]).delete().eq('id',r.id);if(error)return toast('No se ha podido borrar');
    S.R[t]=(S.R[t]||[]).filter(x=>x.id!==r.id);S.old[t]=(S.old[t]||[]).filter(x=>x.id!==r.id);dlg.close();toast('Registro borrado');return}
});
dlg.addEventListener('close',()=>render());
init();
}
