import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { CampoTurista } from './turistas.models';

export function edadEnFecha(nacimiento?: string, hecho?: string): number | null {
  if (!nacimiento || !hecho || nacimiento > hecho) return null;
  const [a, m, d] = nacimiento.split('-').map(Number);
  const [ha, hm, hd] = hecho.split('-').map(Number);
  const edad = ha - a - (hm < m || hm === m && hd < d ? 1 : 0);
  return Number.isFinite(edad) && edad <= 130 ? edad : null;
}

export function grupoCampos(fb: FormBuilder, campos: CampoTurista[]): FormGroup {
  const controls: Record<string, any> = {};
  for (const campo of campos) {
    const validators = campo.required ? [Validators.required] : [];
    if (campo.type === 'email') validators.push(Validators.email);
    if (campo.type !== 'number') validators.push(Validators.maxLength(campo.maxLength || (campo.type === 'textarea' ? 4000 : 250)));
    if (campo.min != null) validators.push(Validators.min(campo.min));
    if (campo.max != null) validators.push(Validators.max(campo.max));
    controls[campo.key] = [campo.type === 'number' ? null : '', validators];
  }
  return fb.group(controls);
}

export function crearInformeForm(fb: FormBuilder): FormGroup {
  return fb.group({
    requerimiento: fb.group({ numero: ['', [Validators.required, Validators.maxLength(150)]], fecha: ['', Validators.required] }),
    numeroOficio: ['', [Validators.required, Validators.maxLength(150)]], fechaOficio: ['', Validators.required], fechaRecibido: ['', Validators.required],
    diligencias: ['', [Validators.required, Validators.maxLength(20000)]], estadoInvestigacion: ['Informado', Validators.required],
    archivo: [null, Validators.required]
  }, { validators: (control: AbstractControl): ValidationErrors | null => {
    const { requerimiento, fechaOficio, fechaRecibido } = control.value;
    return fechaOficio && fechaRecibido && fechaRecibido < fechaOficio || fechaOficio && requerimiento?.fecha && fechaOficio < requerimiento.fecha
      ? { fechasInforme: true } : null;
  } });
}

export const camposVictima: CampoTurista[] = [
  { key: 'nombre', label: 'Nombre completo', required: true },
  { key: 'nacionalidad', label: 'Nacionalidad', required: true, maxLength: 100 },
  { key: 'fechaNacimiento', label: 'Fecha de nacimiento', type: 'date' },
  { key: 'sexo', label: 'Sexo', type: 'select', options: ['Femenino', 'Masculino', 'No consta'] },
  { key: 'paisOrigen', label: 'País de origen', maxLength: 100 },
  { key: 'paisResidencia', label: 'País de residencia habitual', maxLength: 100 },
  { key: 'direccionResidencia', label: 'Dirección de residencia', maxLength: 1000 },
  { key: 'telefono', label: 'Teléfono con código de país', type: 'tel', maxLength: 100 },
  { key: 'tipoDocumento', label: 'Tipo de documento', type: 'select', options: ['Pasaporte', 'Documento de identidad extranjero', 'Otro'] },
  { key: 'numeroDocumento', label: 'Número de documento / pasaporte', maxLength: 150 },
  { key: 'paisEmisor', label: 'País emisor del documento', maxLength: 100 },
  { key: 'correo', label: 'Correo electrónico (opcional)', type: 'email' },
  { key: 'hospedaje', label: 'Lugar de hospedaje y dirección', maxLength: 1000 },
  { key: 'fechaSalida', label: 'Fecha prevista de salida del país', type: 'date' },
  { key: 'idioma', label: 'Idioma', maxLength: 100 }
];
export const camposSindicado: CampoTurista[] = [
  { key: 'identificacion', label: 'Identificación', type: 'select', required: true, options: ['Identificado', 'Parcialmente identificado', 'Desconocido'] },
  { key: 'nombre', label: 'Nombre completo (si se conoce)' }, { key: 'alias', label: 'Alias' },
  { key: 'sexo', label: 'Sexo', type: 'select', options: ['Femenino', 'Masculino', 'No consta'] },
  { key: 'fechaNacimiento', label: 'Fecha de nacimiento', type: 'date' },
  { key: 'edadEstimada', label: 'Edad conocida o estimada', type: 'number', min: 0, max: 130 },
  { key: 'nacionalidad', label: 'Nacionalidad', maxLength: 100 },
  { key: 'tipoDocumento', label: 'Tipo de documento', type: 'select', options: ['DPI', 'Pasaporte', 'Otro'] },
  { key: 'numeroDocumento', label: 'Número de documento', maxLength: 150 },
  { key: 'direccion', label: 'Residencia o lugar de localización', maxLength: 1000 },
  { key: 'ocupacion', label: 'Ocupación', maxLength: 150 },
  { key: 'relacionVictima', label: 'Relación con la víctima', maxLength: 200 },
  { key: 'descripcionFisica', label: 'Descripción física', type: 'textarea' },
  { key: 'senasParticulares', label: 'Señas particulares', type: 'textarea', maxLength: 2000 },
  { key: 'participacion', label: 'Participación señalada en el hecho', type: 'textarea' },
  { key: 'fuenteInformacion', label: 'Fuente y datos pendientes de confirmar', type: 'textarea', maxLength: 1000 }
];
export const camposVehiculo: CampoTurista[] = [
  { key: 'placa', label: 'Placa', maxLength: 50 }, { key: 'tipo', label: 'Tipo de vehículo', maxLength: 100 },
  { key: 'marca', label: 'Marca', maxLength: 100 }, { key: 'linea', label: 'Línea', maxLength: 100 }, { key: 'color', label: 'Color', maxLength: 100 }
];
export const camposHecho: CampoTurista[] = [
  { key: 'fecha', label: 'Fecha del hecho (vacía si se desconoce)', type: 'date' }, { key: 'hora', label: 'Hora del hecho (vacía si se desconoce)', type: 'time' },
  { key: 'departamento', label: 'Departamento', required: true, maxLength: 100 },
  { key: 'municipio', label: 'Municipio', required: true, maxLength: 100 }, { key: 'zona', label: 'Zona', maxLength: 50 },
  { key: 'direccion', label: 'Dirección detallada del hecho', required: true, maxLength: 1500 },
  { key: 'referencia', label: 'Referencia del lugar', maxLength: 1500 },
  { key: 'latitud', label: 'Latitud', type: 'number', min: -90, max: 90 },
  { key: 'longitud', label: 'Longitud', type: 'number', min: -180, max: 180 },
  { key: 'resena', label: 'Reseña de lo ocurrido', type: 'textarea', required: true, maxLength: 20000 },
  { key: 'modusOperandi', label: 'Modus operandi', type: 'textarea', maxLength: 10000 }
];
export const camposBien: CampoTurista[] = [
  { key: 'descripcion', label: 'Descripción del bien', required: true, maxLength: 1000 },
  { key: 'cantidad', label: 'Cantidad', type: 'number', required: true, min: 1, max: 1000000 },
  { key: 'valorEstimado', label: 'Valor estimado', type: 'number', min: 0 },
  { key: 'moneda', label: 'Moneda (GTQ, USD, EUR…)', maxLength: 20 },
  { key: 'recuperacion', label: 'Recuperación', type: 'select', required: true, options: ['No recuperado', 'Recuperación parcial', 'Recuperado'] }
];
