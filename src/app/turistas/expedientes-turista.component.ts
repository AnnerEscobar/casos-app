import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subscription } from 'rxjs';
import { ExpedienteTurista } from './turistas.models';
import { TuristasService, mensajeErrorTurista } from './turistas.service';

@Component({
  selector: 'app-expedientes-turista',
  imports: [FormsModule, RouterLink, DatePipe, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule, MatProgressSpinnerModule],
  styleUrl: './turistas.css',
  template: `
  <div class="tourist-page">
    <header class="tourist-header"><div class="title-icon"><mat-icon>flight</mat-icon></div><div><h2>Mis expedientes de turistas</h2><p>Consulta el caso y los oficios con los que informaste sus diligencias.</p></div><a mat-flat-button routerLink="/casos/turistas/registrar"><mat-icon>add</mat-icon> Registrar caso</a></header>
    <section class="tourist-card"><form class="search-row" (ngSubmit)="cargar()">
      <mat-form-field appearance="outline"><mat-label>Buscar por</mat-label><mat-select name="criterio" [(ngModel)]="criterio"><mat-option value="numeroDeic">DEIC</mat-option><mat-option value="numeroMp">MP</mat-option></mat-select></mat-form-field>
      <mat-form-field appearance="outline"><mat-label>Número completo</mat-label><input matInput name="termino" [(ngModel)]="termino" /></mat-form-field>
      <button mat-flat-button type="submit" [disabled]="cargando">Buscar</button><button mat-button type="button" (click)="termino = ''; cargar()" [disabled]="cargando">Ver todos</button>
    </form></section>
    @if (cargando) { <mat-spinner diameter="30" aria-label="Cargando expedientes" /> }
    @if (error) { <p role="alert" class="error error-box">{{ error }}</p> }
    @if (!cargando && !error && !casos.length) { <p class="hint">No hay expedientes para mostrar.</p> }
    <div class="case-list">
      @for (caso of casos; track caso._id) {
        <article class="tourist-card"><div class="case-line"><h3>{{ caso.numeroDeic }}</h3><span class="badge">{{ caso.estadoInvestigacion }}</span></div>
          <p>MP: {{ caso.numeroMp }}</p><p>{{ caso.hecho.delitos.join(' · ') }}</p>
          <p class="meta">{{ caso.informes.length }} informe(s) · Registrado: {{ caso.createdAt | date:'dd/MM/yyyy' }}</p>
          <p class="meta">Oficios: @for (informe of caso.informes; track $index) { <span>{{ informe.numeroOficio }}{{ $last ? '' : ' · ' }}</span> }</p>
          <a mat-stroked-button [routerLink]="['/casos/turistas', caso._id]">Ver expediente e informes</a>
        </article>
      }
    </div>
  </div>`
})
export default class ExpedientesTuristaComponent implements OnInit, OnDestroy {
  private servicio = inject(TuristasService);
  private consulta?: Subscription;
  criterio: 'numeroDeic' | 'numeroMp' = 'numeroDeic';
  termino = ''; casos: ExpedienteTurista[] = []; cargando = false; error = '';
  ngOnInit() { this.cargar(); }
  cargar() {
    this.consulta?.unsubscribe(); this.cargando = true; this.error = ''; this.casos = [];
    this.consulta = this.servicio.listar(this.termino.trim() ? { [this.criterio]: this.termino.trim() } : {}).subscribe({
      next: casos => { this.casos = casos; this.cargando = false; },
      error: e => { this.error = mensajeErrorTurista(e); this.cargando = false; }
    });
  }
  ngOnDestroy() { this.consulta?.unsubscribe(); }
}
