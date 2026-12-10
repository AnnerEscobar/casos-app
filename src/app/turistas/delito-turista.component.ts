import { Component, Input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatOptionModule } from '@angular/material/core';
import { CATALOGO_DELITOS, DelitoCatalogo } from './catalogo-delitos';

@Component({
  selector: 'app-delito-turista', imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatAutocompleteModule, MatOptionModule],
  template: `
    <mat-form-field appearance="outline">
      <mat-label>Delito {{ indice + 1 }}</mat-label>
      <input matInput [formControl]="control" [matAutocomplete]="catalogo" maxlength="1000" required />
      <mat-autocomplete #catalogo="matAutocomplete">
        @for (grupo of grupos; track grupo.categoria) {
          <mat-optgroup [label]="grupo.categoria">
            @for (delito of grupo.delitos; track delito.nombre) { <mat-option [value]="delito.nombre">{{ delito.nombre }}</mat-option> }
          </mat-optgroup>
        }
      </mat-autocomplete>
      <mat-hint>Busca en el catálogo o escribe la denominación del requerimiento.</mat-hint>
      <mat-error>Indica el delito.</mat-error>
    </mat-form-field>`,
  styles: `:host{display:block;flex:1;min-width:180px}mat-form-field{width:100%}`
})
export class DelitoTuristaComponent {
  @Input({ required: true }) control!: FormControl;
  @Input() indice = 0;
  private normalizar(value: string): string { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  get grupos(): { categoria: string; delitos: DelitoCatalogo[] }[] {
    const term = this.normalizar(String(this.control.value || ''));
    const grupos = new Map<string, DelitoCatalogo[]>();
    const coincidencias = CATALOGO_DELITOS.filter(d => this.normalizar(d.nombre + ' ' + d.categoria).includes(term));
    for (const delito of coincidencias.slice(0, term ? 80 : 35)) {
      if (!grupos.has(delito.categoria)) grupos.set(delito.categoria, []);
      grupos.get(delito.categoria)!.push(delito);
    }
    return Array.from(grupos, ([categoria, delitos]) => ({ categoria, delitos }));
  }
}
