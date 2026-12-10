import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Subscription, switchMap } from 'rxjs';
import { InformeTuristaComponent } from './informe-turista.component';
import { crearInformeForm } from './turistas.forms';
import { ExpedienteTurista } from './turistas.models';
import { TuristasService, mensajeErrorTurista } from './turistas.service';

@Component({
  selector: 'app-seguimiento-turista', imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatIconModule, InformeTuristaComponent],
  styleUrl: './turistas.css',
  template: `
  <div class="tourist-page">
    <header class="tourist-header"><div class="title-icon"><mat-icon>playlist_add</mat-icon></div><div><h2>Agregar seguimiento de turistas</h2><p>Registra el nuevo requerimiento y el oficio con el que informaste sus diligencias.</p></div></header>
    @if (caso; as c) {
      <section class="tourist-card"><h3>{{ c.numeroDeic }}</h3><p>MP: {{ c.numeroMp }}</p><p class="hint">Oficios registrados: @for (informe of c.informes; track $index) { <span>{{ informe.numeroOficio }}{{ $last ? '' : ' · ' }}</span> }</p></section>
      <form [formGroup]="form" (ngSubmit)="guardar()"><section class="tourist-card"><app-informe-turista [form]="form" /></section>
        @if (error) { <p class="error error-box" role="alert">{{ error }}</p> }
        <div class="actions"><a mat-button routerLink="/casos/Busquedas" [queryParams]="{numeroDeic: c.numeroDeic}">Volver al expediente</a><button mat-flat-button type="submit" [disabled]="guardando">{{ guardando ? 'Guardando informe…' : 'Registrar seguimiento' }}</button></div>
      </form>
    } @else { <p class="hint">{{ error || 'Cargando expediente…' }}</p> }
  </div>`
})
export default class SeguimientoTuristaComponent implements OnInit, OnDestroy {
  private servicio = inject(TuristasService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private consulta?: Subscription;
  form = crearInformeForm(inject(FormBuilder));
  caso: ExpedienteTurista | null = null;
  error = ''; guardando = false;
  ngOnInit() {
    this.consulta = this.route.paramMap.pipe(switchMap(params => this.servicio.obtener(params.get('id')!))).subscribe({
      next: caso => { this.caso = caso; this.form.patchValue({ estadoInvestigacion: caso.estadoInvestigacion }); },
      error: e => { this.error = mensajeErrorTurista(e); }
    });
  }
  guardar() {
    if (!this.caso || this.guardando) return;
    this.form.markAllAsTouched(); this.error = '';
    if (this.form.invalid) { this.error = 'Completa el requerimiento, oficio, fechas, diligencias y archivo recibido.'; return; }
    const datos = this.form.getRawValue();
    if (this.caso.informes.some(i => i.numeroOficio.trim().toUpperCase() === datos.numeroOficio.trim().toUpperCase())) { this.error = 'Ese número de oficio ya está registrado en este expediente.'; return; }
    const archivo: File = datos.archivo; delete datos.archivo;
    this.guardando = true; this.form.disable();
    this.servicio.agregarInforme(this.caso._id, datos, archivo).subscribe({
      next: caso => { this.router.navigate(['/casos/Busquedas'], { queryParams: { numeroDeic: caso.numeroDeic } }); },
      error: e => { this.error = mensajeErrorTurista(e); this.guardando = false; this.form.enable(); }
    });
  }
  ngOnDestroy() { this.consulta?.unsubscribe(); }
}
