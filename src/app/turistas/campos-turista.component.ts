import { Component, Input, OnChanges } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { normalizarBusqueda, opcionesCampo } from './turistas.forms';
import { CampoTurista } from './turistas.models';

@Component({
  selector: 'app-campos-turista',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatAutocompleteModule],
  template: `
    <div [formGroup]="form" class="fields">
      @for (campo of campos; track campo.key) {
        <mat-form-field appearance="outline" subscriptSizing="dynamic" [class.wide]="campo.type === 'textarea'">
          <mat-label>{{ campo.label }}</mat-label>
          @if (campo.options || campo.dependentOptions) {
            <input matInput type="text" [formControlName]="campo.key" [matAutocomplete]="lista" [attr.data-campo]="campo.key"
                   [required]="!!campo.required" [readonly]="!!campo.dependsOn && !opciones(campo).length"
                   [attr.maxlength]="campo.maxLength || 250" autocomplete="off" />
            <mat-autocomplete #lista="matAutocomplete" autoActiveFirstOption>
              @for (opcion of resultados(campo); track opcion) { <mat-option [value]="opcion">{{ etiqueta(campo, opcion) }}</mat-option> }
              @if (!resultados(campo).length) {
                <mat-option disabled>{{ campo.dependsOn && !opciones(campo).length ? 'Selecciona primero el departamento' : campo.allowCustom ? 'Sin coincidencias; puedes escribir este dato' : 'Sin coincidencias' }}</mat-option>
              }
            </mat-autocomplete>
          } @else if (campo.type === 'textarea') {
            <textarea matInput rows="3" [formControlName]="campo.key" [required]="!!campo.required" [attr.maxlength]="campo.maxLength || 4000"></textarea>
          } @else if (campo.type === 'number') {
            <input matInput type="number" [formControlName]="campo.key" [required]="!!campo.required"
                   [attr.min]="campo.min ?? null" [attr.max]="campo.max ?? null" step="any" />
          } @else {
            <input matInput [type]="campo.type || 'text'" [formControlName]="campo.key" [required]="!!campo.required"
                   [attr.maxlength]="campo.maxLength || 250" />
          }
          @if (campo.options || campo.dependentOptions) {
            <mat-hint>{{ campo.dependsOn && !opciones(campo).length ? 'Selecciona primero el departamento.' : campo.allowCustom ? 'Busca o escribe otro valor si no aparece.' : 'Escribe para buscar y selecciona una opción.' }}</mat-hint>
          }
          <mat-error>{{ error(campo.key) }}</mat-error>
        </mat-form-field>
      }
    </div>`,
  styles: `.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 20px}.wide{grid-column:1/-1}mat-form-field{width:100%;min-width:0}@media(max-width:650px){.fields{grid-template-columns:1fr}}`
})
export class CamposTuristaComponent implements OnChanges {
  @Input({ required: true }) form!: FormGroup;
  @Input({ required: true }) campos: CampoTurista[] = [];
  ngOnChanges(): void {
    for (const campo of this.campos) {
      if ((campo.options || campo.dependentOptions) && !campo.allowCustom) {
        const control = this.form.get(campo.key)!;
        control.addValidators(c => !c.value || this.opciones(campo).includes(c.value) ? null : { catalogo: true });
        control.updateValueAndValidity({ emitEvent: false });
      }
    }
  }
  etiqueta(campo: CampoTurista, value: string): string { return campo.optionLabel?.(value) || value; }
  opciones(campo: CampoTurista): string[] { return opcionesCampo(campo, this.form); }
  resultados(campo: CampoTurista): string[] {
    const busqueda = normalizarBusqueda(String(this.form.get(campo.key)?.value || ''));
    const opciones = this.opciones(campo);
    return opciones.filter(opcion => {
      const texto = normalizarBusqueda(this.etiqueta(campo, opcion));
      return texto.startsWith(busqueda) || texto.includes(' ' + busqueda);
    })
      .sort((a, b) => Number(normalizarBusqueda(b).startsWith(busqueda)) - Number(normalizarBusqueda(a).startsWith(busqueda)) || a.localeCompare(b, 'es'));
  }
  error(key: string): string {
    const c = this.form.get(key);
    if (c?.hasError('required')) return 'Este dato es obligatorio.';
    if (c?.hasError('catalogo')) return 'Selecciona una opción válida de la lista.';
    if (c?.hasError('email')) return 'Escribe un correo válido.';
    return 'Revisa el formato o el valor de este dato.';
  }
}
