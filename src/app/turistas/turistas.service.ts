import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environment.prod';
import { ExpedienteTurista, InformeTurista, RegistroTurista } from './turistas.models';

@Injectable({ providedIn: 'root' })
export class TuristasService {
  private readonly url = `${environment.apiUrl}/turistas`;
  constructor(private http: HttpClient) {}
  listar(filtro: { numeroDeic?: string; numeroMp?: string } = {}) {
    return this.http.get<ExpedienteTurista[]>(this.url, { params: filtro });
  }
  obtener(id: string) { return this.http.get<ExpedienteTurista>(`${this.url}/${encodeURIComponent(id)}`); }
  crear(datos: RegistroTurista, archivo: File) {
    return this.http.post<ExpedienteTurista>(this.url, this.multipart(datos, archivo));
  }
  agregarInforme(id: string, datos: InformeTurista, archivo: File) {
    return this.http.post<ExpedienteTurista>(`${this.url}/${encodeURIComponent(id)}/informes`, this.multipart(datos, archivo));
  }
  private multipart(datos: unknown, archivo: File) {
    const form = new FormData();
    form.append('datos', JSON.stringify(datos));
    form.append('file', archivo);
    return form;
  }
}

export function mensajeErrorTurista(error: any): string {
  const message = error?.error?.message;
  if (error?.status === 413) return 'El archivo supera el tamaño permitido de 15 MB.';
  if (error?.status === 0) return 'No se pudo conectar con el servidor. Tus datos siguen en el formulario; intenta nuevamente.';
  return Array.isArray(message) ? message.join('. ') : message || 'No se pudo completar la operación. Intenta nuevamente.';
}
