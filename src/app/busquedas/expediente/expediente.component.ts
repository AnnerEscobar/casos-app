import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { normalizarExpediente, PerfilExpediente } from './expediente.model';

@Component({
  selector: 'app-expediente', imports: [MatIconModule, MatButtonModule],
  templateUrl: './expediente.component.html', styleUrl: './expediente.component.css'
})
export class ExpedienteComponent {
  perfil!: PerfilExpediente;
  @Input({ required: true }) set caso(caso: any) { this.perfil = normalizarExpediente(caso); }
  constructor(private router: Router) {}
  get puedeAgregarSeguimiento(): boolean {
    const c = this.perfil.original;
    return c.tipo?.toLowerCase() === 'turistas' ? !!c._id : !!c.numeroDeic && ['alerta', 'alerta alba-keneth', 'maltrato', 'conflicto'].includes(c.tipo?.toLowerCase());
  }
  agregarSeguimiento() {
    const c = this.perfil.original;
    if (!this.puedeAgregarSeguimiento) return;
    if (c.tipo.toLowerCase() === 'turistas') { this.router.navigate(['/casos/turistas', c._id, 'seguimiento']); return; }
    const tipo = c.tipo.toLowerCase().includes('alerta') ? 'alerta' : c.tipo.toLowerCase();
    this.router.navigate([`/casos/seguimiento-${tipo}`], { state: { numeroDeic: c.numeroDeic } });
  }
}
