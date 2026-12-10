import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CamposTuristaComponent } from './campos-turista.component';
import { CampoTurista } from './turistas.models';

@Component({
  selector: 'app-informe-turista', imports: [ReactiveFormsModule, CamposTuristaComponent],
  template: `
    <h3>Requerimiento de investigación</h3>
    <app-campos-turista [form]="requerimiento" [campos]="camposRequerimiento" />
    <h3>Informe recibido en fiscalía</h3>
    <app-campos-turista [form]="form" [campos]="camposInforme" />
    @if (form.hasError('fechasInforme') && form.touched) {
      <p role="alert" class="error">El oficio debe ser posterior o igual al requerimiento y el recibido posterior o igual al oficio.</p>
    }
    <label class="upload">
      <strong>Informe con sello de recibido *</strong>
      <span>Adjunta un PDF, JPG o PNG de hasta 15 MB.</span>
      <input type="file" accept=".pdf,.jpg,.jpeg,.png" (change)="seleccionarArchivo($event)" [disabled]="form.disabled" />
      @if (form.get('archivo')?.value; as archivo) { <span>{{ archivo.name }}</span> }
    </label>
    @if (errorArchivo) { <p class="error" role="alert">{{ errorArchivo }}</p> }
    @if (form.get('archivo')?.invalid && form.get('archivo')?.touched) { <p class="error">Adjunta el informe con sello de recibido.</p> }
  `,
  styles: `h3{font-size:15px;font-weight:600;margin:8px 0 20px}.upload{display:flex;flex-direction:column;gap:10px;padding:20px;border:1px dashed #94a3b8;border-radius:10px}.upload span{font-size:13px;color:#64748b}.error{color:#b42318;font-size:13px}:host-context(.dark-theme){color:#e2e8f0}:host-context(.dark-theme) .upload span{color:#cbd5e1}:host-context(.dark-theme) .error{color:#fca5a5}`
})
export class InformeTuristaComponent {
  @Input({ required: true }) form!: FormGroup;
  errorArchivo = '';
  camposRequerimiento: CampoTurista[] = [
    { key: 'numero', label: 'Número de requerimiento', required: true, maxLength: 150 },
    { key: 'fecha', label: 'Fecha del requerimiento', required: true, type: 'date' }
  ];
  camposInforme: CampoTurista[] = [
    { key: 'numeroOficio', label: 'Número de oficio', required: true, maxLength: 150 },
    { key: 'fechaOficio', label: 'Fecha del oficio', required: true, type: 'date' },
    { key: 'fechaRecibido', label: 'Fecha de recibido en fiscalía', required: true, type: 'date' },
    { key: 'estadoInvestigacion', label: 'Estado de la investigación al informar', required: true, type: 'select', options: ['En investigación', 'Informado', 'Concluido', 'Desestimado'] },
    { key: 'diligencias', label: 'Diligencias realizadas y contenido informado', required: true, type: 'textarea', maxLength: 20000 }
  ];
  get requerimiento(): FormGroup { return this.form.get('requerimiento') as FormGroup; }
  seleccionarArchivo(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.errorArchivo = '';
    if (archivo && (!/\.(pdf|jpe?g|png)$/i.test(archivo.name) || !['application/pdf', 'image/jpeg', 'image/png'].includes(archivo.type) || archivo.size > 15 * 1024 * 1024)) {
      this.errorArchivo = 'Selecciona un PDF, JPG o PNG de hasta 15 MB.';
      this.form.get('archivo')?.setValue(null);
      input.value = '';
    } else {
      this.form.get('archivo')?.setValue(archivo);
    }
    this.form.get('archivo')?.markAsTouched();
  }
}
