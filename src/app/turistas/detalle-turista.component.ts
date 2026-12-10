import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subscription, switchMap } from 'rxjs';
import { ExpedienteTurista } from './turistas.models';
import { ExpedienteComponent } from '../busquedas/expediente/expediente.component';
import { TuristasService, mensajeErrorTurista } from './turistas.service';

@Component({
  selector: 'app-detalle-turista', imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, ExpedienteComponent],
  templateUrl: './detalle-turista.component.html', styleUrl: './turistas.css'
})
export default class DetalleTuristaComponent implements OnInit, OnDestroy {
  private servicio = inject(TuristasService);
  private route = inject(ActivatedRoute);
  private consulta?: Subscription;
  caso: ExpedienteTurista | null = null;
  error = ''; cargando = true;
  ngOnInit() {
    this.consulta = this.route.paramMap.pipe(switchMap(params => this.servicio.obtener(params.get('id')!))).subscribe({
      next: caso => { this.caso = caso; this.cargando = false; },
      error: e => { this.error = mensajeErrorTurista(e); this.cargando = false; }
    });
  }
  ngOnDestroy() { this.consulta?.unsubscribe(); }
}
