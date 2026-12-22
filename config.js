// =====================================================================
//  PORTAL DEL VOLANTE DE CALIDAD · FROOZZ GROUP, S.L.
//  Archivo de configuración: aquí se cambian textos y listas.
//  Para cambiar una lista, edita las palabras entre comillas.
//  Respeta las comillas y las comas.
// =====================================================================

// 1) Conexión con Supabase (proyecto "volante-calidad").
//    Se copian de Supabase > Project Settings > API (Data API / API Keys).
//    Solo la "publishable key" (es pública). NUNCA la "secret key".
window.SUPABASE_URL = 'https://ffnwihcvtwfqbkwgsnio.supabase.co';
window.SUPABASE_KEY = 'sb_publishable_i0swgQ4eE7YHyFqczPwZ9g_yg42HAtw';

window.VOLANTE = {
  empresa: 'FROOZZ GROUP, S.L.',
  titulo: 'Volante de Calidad',

  // Los volantes entran con un nombre de usuario (p. ej. «maria.lopez»).
  // En Supabase se dan de alta como  nombre@dominioUsuarios  (p. ej. maria.lopez@volante.froozz).
  dominioUsuarios: 'volante.froozz',

  // Cuenta de la responsable (la única que entra al panel).
  responsable: 'celia.peris@itfruit.com',

  turnos: ['Mañana', 'Tarde', 'Noche'],

  // Documento en el que se basa cada registro (trazabilidad de la revisión).
  // Si un registro no tiene código, deja codigo: ''.
  registros: {
    incidencias: { codigo: 'R-2_NC',  rev: '01', fecha: '08/10/2024', titulo: 'Registro de no conformidades internas' },
    rayosx:      { codigo: 'R-?_RX',  rev: '00', fecha: '',           titulo: 'Registro de rechazos de rayos X' },
    limpiezas:   { codigo: '',        rev: '',   fecha: '',           titulo: 'Verificación de limpieza y liberación de línea' },
    pqs:         { codigo: 'R-7_PRO', rev: '',   fecha: '',           titulo: 'Control calidad envasado' },
    muestras:    { codigo: '',        rev: '',   fecha: '',           titulo: 'Muestroteca y degustaciones' },
    muestreos:   { codigo: '',        rev: '',   fecha: '',           titulo: 'Toma de muestras de superficies y producto' },
    banado:      { codigo: '',        rev: '',   fecha: '',           titulo: 'Control calidad bañado (salida del túnel)' },
    liberacion:  { codigo: 'F-1_LIB', rev: '2',  fecha: '19/06/2026', titulo: 'PRODUCT RELEASE REPORT' }
  },

  // ---------------- Incidencias y producto no conforme ----------------
  areas: ['Calidad', 'Producción', 'Trazabilidad', 'Mantenimiento', 'Expediciones', 'Control Temperatura', 'Limpieza', 'Almacén', 'Otra'],

  tipos: [
    'Loteado / marcaje',
    'Etiquetado',
    'Mezcla de producto / lotes',
    'Pesadora / gramaje',
    'Rayos X / cuerpo extraño',
    'Producto dañado / roto (quebradizo)',
    'Avería de máquina / equipo',
    'Error semielaborado / OF',
    'Higiene / limpieza',
    'Control de plagas',
    'Registros / listas de revisión',
    'Alarma temperatura cámara',
    'Otra'
  ],

  magnitudes: ['Leve', 'Media', 'Grave'],

  unidades: ['unidades', 'botes', 'bolsas', 'cajas', 'kg', 'palets'],

  // Decisión de la responsable sobre la mercancía bloqueada.
  liberaciones: ['Liberado', 'Liberado tras selección / revisión', 'Reproceso', 'Destrucción', 'Consumo interno', 'Otro'],

  // ---------------- Rayos X ----------------
  hallazgos: ['Metal', 'Plástico', 'Vidrio', 'Piedra', 'Hueso de fruta', 'Madera', 'Goma / caucho', 'Otro'],

  maxFotos: 4,

  // ---------------- Verificación de limpieza ----------------
  // Grupos del desplegable «Línea / Máquina». Las máquinas de cada grupo se editan en el panel (Ajustes > Listas).
  gruposMaquinas: [
    ['Líneas de bañado', 'lineas_banado'],
    ['Bañadoras', 'banadoras'],
    ['Tanques / fundidoras', 'tanques'],
    ['Túneles', 'tuneles'],
    ['Líneas de envasado', 'lineas_envasado']
  ],
  moldesEnvaseff: ['Moldes 70 g', 'Moldes 150 g'],

  // ---------------- Preoperativos (registros de producción) ----------------
  preoperativos: [
    { area: 'Fundidora', lista: 'tanques', registro: 'R-2 PRO · Registro fundidora de chocolate',
      puntos: ['Orden y limpieza del área de trabajo', 'Limpieza exterior del tanque', 'Uniformidad correcta', 'Estado del tanque al inicio de la OF', 'Tª fundición 50–55 °C', 'Tª almacenamiento 40–50 °C', 'Tapón de la tubería del tanque puesto', 'Verificación de lotes'] },
    { area: 'Bañado', lista: 'lineas_banado', registro: 'R-3 PRO · Registro área bañado',
      puntos: ['Uniformidad correcta', 'Línea libre del producto anterior', 'Fundidoras llenas', 'Limpieza de líneas de producción', 'Limpieza de fundidoras', 'Parámetros de líneas', 'Verificación de lotes'] },
    { area: 'Envasado', lista: 'lineas_envasado', registro: 'R-4 PRO · Registro área envasado',
      puntos: ['Línea libre del producto anterior', 'Orden y limpieza', 'Verificación uniformidad', 'Verificación lotes de materiales', 'Verificación peso (multicabezal)', 'Verificación datos Videojet', 'Verificación datos control de peso', 'Verificación etiqueta caja'] }
  ],

  // ---------------- PQS ----------------
  momentos: ['Inicio', 'Mitad', 'Fin'],
  pqsCadaHoras: 2,
  preoperativoValidoHoras: 12,     // el PQS pide antes un preoperativo de la línea en estas horas
  preparadoPor: 'Celia Peris - Quality Manager',

  // ---------------- Control de bañado ----------------
  banadoPiezas: 30,          // piezas por muestra a la salida del túnel
  banadoLineas: 2,           // líneas a controlar cada vez
  banadoCadaHoras: 2,
  // Resultado del control por % de piezas defectuosas (ámbar + rojo):
  //   hasta verdeMax % → verde · hasta ambarMax % → ámbar · más → rojo
  banadoUmbrales: { verdeMax: 10, ambarMax: 20 },

  // ---------------- Muestroteca y degustaciones ----------------
  degustaciones: ['Inicio', 'Mitad', 'Final'],
  muestrotecaUds: 2
};
