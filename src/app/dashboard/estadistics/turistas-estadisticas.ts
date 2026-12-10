import { ExpedienteTurista } from '../../turistas/turistas.models';

export interface Conteo { nombre: string; cantidad: number; }

function clave(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
}

function contar(values: string[], limite?: number): Conteo[] {
  const grupos = new Map<string, Conteo>();
  for (const value of values) {
    const nombre = value?.trim().replace(/\s+/g, ' ');
    if (!nombre) continue;
    const key = clave(nombre);
    const entry = grupos.get(key);
    if (entry) entry.cantidad++;
    else grupos.set(key, { nombre, cantidad: 1 });
  }
  const ordenados = [...grupos.values()].sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, 'es'));
  return limite == null ? ordenados : ordenados.slice(0, limite);
}

export function resumenTuristas(casos: ExpedienteTurista[]) {
  return {
    // Un expediente puede contener varios delitos; cada denominación se cuenta una vez por expediente.
    delitos: contar(casos.flatMap(caso => {
      const unicos = new Map<string, string>();
      for (const delito of caso.hecho?.delitos || []) {
        const nombre = delito.trim().replace(/\s+/g, ' ');
        if (nombre) unicos.set(clave(nombre), nombre);
      }
      return [...unicos.values()];
    })),
    nacionalidades: contar(casos.flatMap(caso => (caso.victimas || []).map(v => v.nacionalidad)), 5),
    departamentos: contar(casos.map(caso => caso.hecho?.departamento)),
  };
}

// El tablero cuenta expedientes diligenciados: recibido del primer informe, con respaldo en fecha de registro.
export function fechaDashboard(value: any): { year: number; month: number } | null {
  const turista = value?.tipo === 'Turistas' || !!value?.hecho;
  const raw = turista
    ? value?.informes?.[0]?.fechaRecibido || value?.createdAt
    : value?.fecha || value?.fechaRegistro || value?.createdAt;
  if (!raw) return null;
  // Las fechas sin hora se leen por sus componentes para evitar desplazamientos de zona horaria.
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month] = raw.split('-').map(Number);
    return month >= 1 && month <= 12 ? { year, month: month - 1 } : null;
  }
  const date = new Date(raw);
  if (isNaN(+date)) return null;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala', year: 'numeric', month: 'numeric' }).formatToParts(date);
  return { year: Number(parts.find(p => p.type === 'year')!.value), month: Number(parts.find(p => p.type === 'month')!.value) - 1 };
}
