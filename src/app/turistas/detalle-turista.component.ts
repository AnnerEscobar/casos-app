import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subscription, switchMap } from 'rxjs';
import { ExpedienteTurista, CampoTurista } from './turistas.models';
import { camposVictima, camposSindicado, camposVehiculo } from './turistas.forms';
import { TuristasService, mensajeErrorTurista } from './turistas.service';

@Component({
  selector: 'app-detalle-turista', imports: [RouterLink, DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './detalle-turista.component.html', styleUrl: './turistas.css'
})
export default class DetalleTuristaComponent implements OnInit, OnDestroy {
  private servicio = inject(TuristasService);
  private route = inject(ActivatedRoute);
  private consulta?: Subscription;
  caso: ExpedienteTurista | null = null;
  error = ''; cargando = true;
  camposVictima = camposVictima; camposSindicado = camposSindicado; camposVehiculo = camposVehiculo;
  ngOnInit() {
    this.consulta = this.route.paramMap.pipe(switchMap(params => this.servicio.obtener(params.get('id')!))).subscribe({
      next: caso => { this.caso = caso; this.cargando = false; },
      error: e => { this.error = mensajeErrorTurista(e); this.cargando = false; }
    });
  }
  valor(persona: object, campo: CampoTurista): string {
    const value = (persona as Record<string, unknown>)[campo.key];
    if (value == null || value === '') return 'No registrado';
    if (campo.type === 'date') return String(value).split('-').reverse().join('/');
    return String(value);
  }
  ngOnDestroy() { this.consulta?.unsubscribe(); }
}
