import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CampoTurista } from './turistas.models';

@Component({
  selector: 'app-campos-turista',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <div [formGroup]="form" class="fields">
      @for (campo of campos; track campo.key) {
        <mat-form-field appearance="outline" [class.wide]="campo.type === 'textarea'">
          <mat-label>{{ campo.label }}</mat-label>
          @if (campo.type === 'select') {
            <mat-select [formControlName]="campo.key" [required]="!!campo.required">
              @if (!campo.required) { <mat-option value="">No registrado</mat-option> }
              @for (opcion of campo.options; track opcion) { <mat-option [value]="opcion">{{ opcion }}</mat-option> }
            </mat-select>
          } @else if (campo.type === 'textarea') {
            <textarea matInput rows="3" [formControlName]="campo.key" [required]="!!campo.required" [attr.maxlength]="campo.maxLength || 4000"></textarea>
          } @else {
            <input matInput [type]="campo.type || 'text'" [formControlName]="campo.key" [required]="!!campo.required"
                   [attr.min]="campo.min ?? null" [attr.max]="campo.max ?? null" [attr.step]="campo.type === 'number' ? 'any' : null"
                   [attr.maxlength]="campo.maxLength || 250" />
          }
          <mat-error>{{ error(campo.key) }}</mat-error>
        </mat-form-field>
      }
    </div>`,
  styles: `.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 20px}.wide{grid-column:1/-1}mat-form-field{width:100%;min-width:0}@media(max-width:650px){.fields{grid-template-columns:1fr}}`
})
export class CamposTuristaComponent {
  @Input({ required: true }) form!: FormGroup;
  @Input({ required: true }) campos: CampoTurista[] = [];
  error(key: string): string {
    const c = this.form.get(key);
    if (c?.hasError('required')) return 'Este dato es obligatorio.';
    if (c?.hasError('email')) return 'Escribe un correo válido.';
    return 'Revisa el formato o el valor de este dato.';
  }
}
