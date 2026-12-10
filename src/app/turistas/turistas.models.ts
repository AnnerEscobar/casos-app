export interface RequerimientoTurista { numero: string; fecha: string; }
export interface InformeTurista {
  _id?: string; tipo?: 'Inicial' | 'Seguimiento'; requerimiento: RequerimientoTurista;
  numeroOficio: string; fechaOficio: string; fechaRecibido: string; diligencias: string;
  estadoInvestigacion: string; archivoUrl?: string; registradoEn?: string;
}
export interface VictimaTurista {
  nombre: string; nacionalidad: string; fechaNacimiento?: string; edadAlHecho?: number | null;
  sexo?: string; paisOrigen?: string; paisResidencia?: string; direccionResidencia?: string;
  telefono?: string; tipoDocumento?: string; numeroDocumento?: string; paisEmisor?: string;
  correo?: string; hospedaje?: string; fechaSalida?: string; idioma?: string; requiereInterprete?: boolean;
}
export interface SindicadoTurista {
  identificacion: string; nombre?: string; alias?: string; sexo?: string; fechaNacimiento?: string;
  edadEstimada?: number; nacionalidad?: string; tipoDocumento?: string; numeroDocumento?: string;
  direccion?: string; ocupacion?: string; relacionVictima?: string; descripcionFisica?: string;
  senasParticulares?: string; participacion?: string; fuenteInformacion?: string;
  vehiculo?: { placa?: string; tipo?: string; marca?: string; linea?: string; color?: string };
}
export interface BienTurista { descripcion: string; cantidad: number; valorEstimado?: number; moneda?: string; recuperacion: string; }
export interface HechoTurista {
  delitos: string[]; fecha?: string; fechaAproximada: boolean; hora?: string; horaAproximada: boolean;
  departamento: string; municipio: string; zona?: string; direccion: string; referencia?: string;
  latitud?: number; longitud?: number; resena: string; modusOperandi?: string; bienes: BienTurista[];
}
export interface RegistroTurista {
  numeroDeic: string; numeroMp: string; victimas: VictimaTurista[]; hecho: HechoTurista;
  sindicados: SindicadoTurista[]; informeInicial: InformeTurista;
}
export interface ExpedienteTurista extends Omit<RegistroTurista, 'informeInicial'> {
  _id: string; tipo: 'Turistas'; estadoInvestigacion: string; informes: InformeTurista[]; createdAt: string;
}
export interface CampoTurista {
  key: string; label: string; type?: 'text' | 'date' | 'email' | 'tel' | 'number' | 'time' | 'textarea' | 'select';
  required?: boolean; options?: string[]; max?: number; min?: number; maxLength?: number;
  allowCustom?: boolean;
  dependsOn?: string;
  dependentOptions?: (value: string) => string[];
  optionLabel?: (value: string) => string;
}
