import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable, Subscription } from 'rxjs';
import { BusquedaService } from './busqueda.service';
import { ExpedienteComponent } from '../expediente/expediente.component';
import { dato } from '../expediente/expediente.model';

@Component({
  selector: 'app-search-profile',
  imports: [CommonModule, FormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule, ExpedienteComponent],
  templateUrl: './search-profile.component.html', styleUrl: './search-profile.component.css'
})
export default class SearchProfileComponent implements OnInit, OnDestroy {
  tipoBusqueda = 'numeroDeic';
  termino = '';
  resultadosBusqueda: any[] = [];
  casoPerfil: any | null = null;
  busquedaRealizada = false;
  isLoading = false;
  error = '';
  private consulta?: Subscription;
  private parametros?: Subscription;
  readonly dato = dato;
  searchTypes = [
    { key: 'numeroDeic', label: 'Número DEIC', icon: 'folder_shared', placeholder: 'Número interno completo', hint: 'Busca el expediente en Turistas y Niñez.' },
    { key: 'numeroMp', label: 'Expediente MP', icon: 'article', placeholder: 'Número MP completo', hint: 'Un mismo número MP puede tener varios expedientes. Podrás elegir cuál consultar.' },
    { key: 'nombre', label: 'Nombre o alias', icon: 'person_search', placeholder: 'Nombre completo, parcial o alias', hint: 'Busca víctimas, personas desaparecidas y sindicados. El alias está disponible en Turistas.' },
    { key: 'cui', label: 'Documento / pasaporte', icon: 'badge', placeholder: 'CUI, DPI o documento extranjero', hint: 'Busca números de documento o pasaporte registrados en cualquier tipo de caso.' },
    { key: 'numeroOficio', label: 'Número de oficio', icon: 'description', placeholder: 'Número completo del oficio', hint: 'Localiza un expediente de Turistas por el oficio de su informe inicial o de un seguimiento.' },
    { key: 'numeroAlerta', label: 'Alerta Alba-Keneth', icon: 'notification_important', placeholder: 'Número de alerta', hint: 'Busca por el número de alerta Alba-Keneth.' }
  ];
  constructor(private servicio: BusquedaService, private route: ActivatedRoute) {}
  get tipoActivo() { return this.searchTypes.find(t => t.key === this.tipoBusqueda)!; }
  ngOnInit() {
    this.parametros = this.route.queryParamMap.subscribe(params => {
      const deic = params.get('numeroDeic');
      if (deic) { this.tipoBusqueda = 'numeroDeic'; this.termino = deic; this.ejecutarBusqueda(); }
    });
  }
  seleccionarTipo(tipo: string) {
    this.consulta?.unsubscribe(); this.isLoading = false;
    this.tipoBusqueda = tipo; this.termino = ''; this.limpiar();
  }
  limpiar() { this.resultadosBusqueda = []; this.casoPerfil = null; this.busquedaRealizada = false; this.error = ''; }
  ejecutarBusqueda() {
    if (!this.termino.trim() || this.isLoading) return;
    this.consulta?.unsubscribe(); this.limpiar();
    const t = this.termino.trim();
    let consulta: Observable<any[]>;
    switch (this.tipoBusqueda) {
      case 'numeroDeic': consulta = this.servicio.buscarPorNumeroDeic(t); break;
      case 'numeroMp': consulta = this.servicio.buscarPorExpedienteMP(t); break;
      case 'nombre': consulta = this.servicio.buscarPorNombre(t); break;
      case 'cui': consulta = this.servicio.buscarPorCUI(t); break;
      case 'numeroOficio': consulta = this.servicio.buscarPorOficio(t); break;
      case 'numeroAlerta': consulta = this.servicio.buscarPorAlertaAlbaKeneth(t); break;
      default: return;
    }
    this.isLoading = true; this.busquedaRealizada = true;
    this.consulta = consulta.subscribe({
      next: casos => { this.resultadosBusqueda = casos || []; this.casoPerfil = casos?.length === 1 ? casos[0] : null; this.isLoading = false; },
      error: () => { this.error = 'No se pudo consultar los expedientes. Intenta nuevamente.'; this.isLoading = false; }
    });
  }
  nombres(caso: any): string {
    const nombres = [caso.nombreDesaparecido, ...(caso.victimas || []).map((p: any) => p.nombre), ...(caso.sindicados || caso.infractores || []).map((p: any) => p.nombre || p.alias || p.identificacion)].filter(Boolean);
    return dato([...new Set(nombres)]);
  }
  oficios(caso: any): string { return dato((caso.informes || []).map((i: any) => i.numeroOficio).filter(Boolean)); }
  ngOnDestroy() { this.consulta?.unsubscribe(); this.parametros?.unsubscribe(); }
}
