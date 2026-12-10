import { CommonModule } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin, map, Subscription } from 'rxjs';
import { BusquedaService } from '../../busquedas/search-profile/busqueda.service';
import { TuristasService } from '../../turistas/turistas.service';

interface CasoSeguimiento {
  _id?: string;
  tipo: string;
  numeroDeic?: string;
  numeroMp?: string;
  estadoInvestigacion?: string;
}

@Component({
  selector: 'app-seguimiento-comun',
  imports: [CommonModule, FormsModule, MatButtonModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatSelectModule, MatProgressSpinnerModule],
  templateUrl: './seguimiento-comun.component.html',
  styleUrl: './seguimiento-comun.component.css'
})
export default class SeguimientoComunComponent implements OnDestroy {
  criterio: 'numeroDeic' | 'numeroMp' = 'numeroDeic';
  termino = '';
  buscando = false;
  busquedaRealizada = false;
  error = '';
  resultados: CasoSeguimiento[] = [];
  private busqueda?: Subscription;
  private readonly rutas: Record<string, string> = {
    alerta: 'seguimiento-alerta',
    'alerta alba-keneth': 'seguimiento-alerta',
    maltrato: 'seguimiento-maltrato',
    conflicto: 'seguimiento-conflicto'
  };

  constructor(private servicio: BusquedaService, private router: Router, private turistas: TuristasService) {}

  limpiarResultados() {
    this.resultados = [];
    this.busquedaRealizada = false;
    this.error = '';
  }

  buscar() {
    const termino = this.termino.trim();
    if (!termino || this.buscando) return;
    this.limpiarResultados();
    this.buscando = true;
    const consulta = this.criterio === 'numeroMp'
      ? this.servicio.buscarPorExpedienteMP(termino)
      : this.servicio.buscarPorNumeroDeic(termino);
    this.busqueda = forkJoin([consulta, this.turistas.listar({ [this.criterio]: termino })]).pipe(
      map(([ninez, turistas]) => [...(ninez || []), ...turistas])
    ).subscribe({
      next: casos => {
        this.resultados = casos || [];
        this.busquedaRealizada = true;
        this.buscando = false;
      },
      error: err => {
        this.buscando = false;
        this.busquedaRealizada = true;
        this.error = err.status === 404 ? ''
          : 'No se pudo consultar los expedientes. Intenta nuevamente.';
      }
    });
  }

  rutaSeguimiento(caso: CasoSeguimiento): string | undefined {
    if (caso.tipo?.toLowerCase() === 'turistas') return caso._id ? 'turistas' : undefined;
    return this.rutas[caso.tipo?.trim().toLowerCase()];
  }

  abrirSeguimiento(caso: CasoSeguimiento) {
    if (caso.tipo?.toLowerCase() === 'turistas' && caso._id) {
      this.router.navigate(['/casos/turistas', caso._id, 'seguimiento']);
      return;
    }
    const ruta = this.rutaSeguimiento(caso);
    if (!ruta || !caso.numeroDeic) return;
    this.router.navigate(['/casos', ruta], { state: { numeroDeic: caso.numeroDeic } });
  }

  ngOnDestroy() {
    this.busqueda?.unsubscribe();
  }
}
