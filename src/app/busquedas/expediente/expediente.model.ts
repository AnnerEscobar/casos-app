import { edadEnFecha } from '../../turistas/turistas.forms';

export const ND = 'N/D — No disponible';
export interface DatoExpediente { etiqueta: string; valor: string; }
export interface PersonaExpediente { nombre: string; rol: string; datos: DatoExpediente[]; }
export interface InformeExpediente { titulo: string; datos: DatoExpediente[]; archivos: { nombre: string; url: string }[]; }
export interface PerfilExpediente {
  original: any; tipo: string; numeroDeic: string; numeroMp: string; estado: string;
  datos: DatoExpediente[]; hecho: DatoExpediente[]; personas: PersonaExpediente[];
  bienes: DatoExpediente[][]; informes: InformeExpediente[]; documentos: number; seguimientos: number;
}
export function dato(valor: unknown): string {
  if (valor == null || typeof valor === 'string' && !valor.trim()) return ND;
  if (Array.isArray(valor)) return valor.length ? valor.map(dato).join(' · ') : ND;
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  return String(valor);
}
export function fecha(valor: unknown, zona = 'UTC'): string {
  if (!valor) return ND;
  const date = new Date(String(valor));
  return Number.isNaN(date.getTime()) ? ND : new Intl.DateTimeFormat('es-GT', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: zona }).format(date);
}
export function direccion(valor: any): string | undefined {
  if (typeof valor === 'string') return valor;
  if (!valor) return undefined;
  return [valor.departamento, valor.municipio, valor.zona && `Zona ${valor.zona}`, valor.direccionDetallada || valor.direccion].filter(Boolean).join(', ');
}
const filas = (pares: [string, unknown][]): DatoExpediente[] => pares.map(([etiqueta, valor]) => ({ etiqueta, valor: dato(valor) }));

export function normalizarExpediente(c: any): PerfilExpediente {
  const tipo = c.tipo || 'N/D';
  const alerta = tipo.toLowerCase().includes('alerta');
  const ficha = c.fichaAlerta || c.fichaMaltrato || c.fichaConflicto || {};
  const h = c.hecho || {};
  const lugar = c.lugarHechos || c.direccion || {};
  const fechaHecho = h.fecha || c.fechaHecho || ficha.fechaHecho || ficha.fechaDesaparicion;
  const coord = h.latitud != null && h.longitud != null ? `${h.latitud}, ${h.longitud}` : c.ubicacionGps;
  const personas: PersonaExpediente[] = [];
  function agregar(p: any, rol: string) {
    const nacimiento = p.fechaNacimiento || p.fecha_Nac;
    const edad = p.edadAlHecho ?? edadEnFecha(nacimiento?.slice(0, 10), fechaHecho?.slice(0, 10));
    const datos = filas([
      ['Nombre', p.nombre], ['Identificación', p.identificacion], ['Alias', p.alias],
      ['Fecha de nacimiento', fecha(nacimiento)], ['Edad a la fecha del hecho', edad == null ? undefined : `${edad} años`],
      ['Edad conocida o estimada', p.edadEstimada], ['Sexo', p.sexo], ['Nacionalidad', p.nacionalidad],
      ['País de origen', p.paisOrigen], ['País de residencia', p.paisResidencia],
      ['Dirección de residencia o localización', direccion(p.direccionResidencia || p.direccion)],
      ['Teléfono', p.telefono], ['Tipo de documento', p.tipoDocumento || (p.cui ? 'CUI / DPI' : undefined)],
      ['Número de documento / pasaporte', p.numeroDocumento || p.cui || p.dpi], ['País emisor', p.paisEmisor],
      ['Correo electrónico', p.correo], ['Hospedaje durante la estancia', p.hospedaje],
      ['Salida prevista del país', fecha(p.fechaSalida)], ['Idioma', p.idioma], ['Requiere intérprete', p.requiereInterprete],
      ['Ocupación', p.ocupacion], ['Relación con la víctima', p.relacionVictima],
      ['Descripción física', p.descripcionFisica], ['Señas particulares', p.senasParticulares],
      ['Participación señalada', p.participacion], ['Fuente de información', p.fuenteInformacion],
      ['Vehículo: placa', p.vehiculo?.placa], ['Vehículo: tipo', p.vehiculo?.tipo], ['Vehículo: marca', p.vehiculo?.marca],
      ['Vehículo: línea', p.vehiculo?.linea], ['Vehículo: color', p.vehiculo?.color]
    ]);
    personas.push({ nombre: dato(p.nombre || (p.identificacion === 'Desconocido' ? 'Persona desconocida' : undefined)), rol, datos });
  }
  if (alerta) agregar({ ...ficha, nombre: c.nombreDesaparecido, fecha_Nac: c.fecha_Nac, direccion: c.direccion }, 'Persona desaparecida');
  for (const p of c.victimas || []) agregar(p, 'Víctima');
  for (const p of c.sindicados || c.infractores || []) agregar(p, tipo.toLowerCase() === 'conflicto' ? 'Adolescente en conflicto' : 'Sindicado');

  const registros = c.informes?.length ? c.informes : [
    { tipo: 'Inicial', estadoInvestigacion: c.estadoInicial, archivos: c.fileUrls || [], numeroOficio: c.numeroOficio, fechaOficio: c.fechaOficio, fechaRecibido: c.fechaRecibido },
    ...(c.seguimientos || []).map((s: any) => ({ ...s, tipo: 'Seguimiento' }))
  ];
  let numeroSeguimiento = 0;
  const informes = registros.map((s: any): InformeExpediente => ({
    titulo: s.tipo === 'Inicial' ? 'Informe inicial / documento principal' : `Seguimiento ${++numeroSeguimiento}`,
    datos: filas([
      ['Número de oficio', s.numeroOficio], ['Fecha del oficio', fecha(s.fechaOficio)], ['Recibido en fiscalía', fecha(s.fechaRecibido)],
      ['Número de requerimiento', s.requerimiento?.numero], ['Fecha del requerimiento', fecha(s.requerimiento?.fecha)],
      ['Fecha de registro', fecha(s.registradoEn || s.fecha || (s.tipo === 'Inicial' ? c.createdAt : undefined), 'America/Guatemala')],
      ['Estado informado', s.estadoInvestigacion || s.estado || s.nuevoEstado],
      ['Diligencias y contenido informado', s.diligencias || s.descripcion],
      ['Dirección de localización', direccion(s.direccionLocalizacion)], ['Acompañante', s.nombreAcompanante], ['Teléfono', s.telefono],
      ['Fecha de localización', fecha(s.fechaLocalizacion)], ['Hora de localización', s.horaLocalizacion]
    ]),
    archivos: (s.archivoUrl ? [s.archivoUrl] : s.archivos || []).filter(Boolean).map((url: string, i: number) => ({ nombre: s.numeroOficio ? `Oficio ${s.numeroOficio} · Archivo ${i + 1}` : `Documento ${i + 1}`, url }))
  }));
  return {
    original: c, tipo, numeroDeic: dato(c.numeroDeic), numeroMp: dato(c.numeroMp), estado: dato(c.estadoInvestigacion), personas,
    datos: filas([['Número DEIC', c.numeroDeic], ['Expediente MP', c.numeroMp], ['Fecha de registro', fecha(c.createdAt, 'America/Guatemala')],
      ['Alerta Alba-Keneth', c.numeroAlerta], ['Origen de la alerta', c.origenAlerta], ['Casa hogar', c.casaHogar],
      ['Lugar de localización', direccion(c.direccionLocalizacion)], ['Fecha de localización', fecha(c.fechaLocalizacion)],
      ['Hora de localización', c.horaLocalizacion], ['Acompañante', c.nombreAcompanante], ['Teléfono de localización', c.telefono]]),
    hecho: filas([['Delitos', h.delitos || c.delitos || c.delito], ['Fecha del hecho', fecha(fechaHecho)],
      ['Fecha aproximada', h.fechaAproximada], ['Hora del hecho', h.hora || ficha.horaHecho], ['Hora aproximada', h.horaAproximada],
      ['Departamento', h.departamento || lugar.departamento], ['Municipio', h.municipio || lugar.municipio], ['Zona', h.zona || lugar.zona],
      [alerta ? 'Dirección de desaparición' : 'Dirección del hecho', h.direccion || direccion(lugar)], ['Referencia del lugar', h.referencia],
      ['Coordenadas', coord], ['Reseña del hecho', h.resena || ficha.resenaHecho || ficha.resenaDesaparicion], ['Modus operandi', h.modusOperandi || ficha.modusOperandi]]),
    bienes: (h.bienes || []).map((b: any) => filas([['Descripción', b.descripcion], ['Cantidad', b.cantidad], ['Valor estimado', b.valorEstimado], ['Moneda', b.moneda], ['Recuperación', b.recuperacion]])),
    informes, documentos: informes.reduce((total: number, i: InformeExpediente) => total + i.archivos.length, 0), seguimientos: numeroSeguimiento
  };
}
