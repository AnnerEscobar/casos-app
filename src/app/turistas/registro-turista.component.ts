import { Component, inject } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CamposTuristaComponent } from './campos-turista.component';
import { InformeTuristaComponent } from './informe-turista.component';
import { DelitoTuristaComponent } from './delito-turista.component';
import { camposBien, camposHecho, camposSindicado, camposVehiculo, camposVictima, crearInformeForm, edadEnFecha, grupoCampos } from './turistas.forms';
import { TuristasService, mensajeErrorTurista } from './turistas.service';

@Component({
  selector: 'app-registro-turista',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatCheckboxModule, MatIconModule, MatProgressSpinnerModule, CamposTuristaComponent, InformeTuristaComponent, DelitoTuristaComponent],
  templateUrl: './registro-turista.component.html', styleUrl: './turistas.css'
})
export default class RegistroTuristaComponent {
  private fb = inject(FormBuilder);
  private servicio = inject(TuristasService);
  private router = inject(Router);
  guardando = false;
  error = '';
  readonly camposVictima = camposVictima;
  readonly camposSindicado = camposSindicado;
  readonly camposVehiculo = camposVehiculo;
  readonly camposHecho = camposHecho;
  readonly camposBien = camposBien;
  readonly camposCaso = [
    { key: 'numeroDeic', label: 'Número interno del caso (DEIC)', required: true, maxLength: 150 },
    { key: 'numeroMp', label: 'Número de expediente MP', required: true, maxLength: 150 }
  ];

  readonly form = this.fb.group({
    numeroDeic: ['', [Validators.required, Validators.maxLength(150)]], numeroMp: ['', [Validators.required, Validators.maxLength(150)]],
    hecho: grupoCampos(this.fb, camposHecho),
    victimas: this.fb.array<FormGroup>([]), sindicados: this.fb.array<FormGroup>([]),
    informeInicial: crearInformeForm(this.fb)
  });

  constructor() {
    this.hecho.addControl('fechaAproximada', this.fb.control(false));
    this.hecho.addControl('horaAproximada', this.fb.control(false));
    this.hecho.addControl('delitos', this.fb.array([this.fb.control('', [Validators.required, Validators.maxLength(1000)])]));
    this.hecho.addControl('bienes', this.fb.array<FormGroup>([]));
    this.agregarVictima();
  }
  get hecho(): FormGroup { return this.form.get('hecho') as FormGroup; }
  get victimas(): FormArray<FormGroup> { return this.form.controls.victimas; }
  get sindicados(): FormArray<FormGroup> { return this.form.controls.sindicados; }
  get delitos(): FormArray<FormControl> { return this.hecho.get('delitos') as FormArray<FormControl>; }
  get bienes(): FormArray<FormGroup> { return this.hecho.get('bienes') as FormArray<FormGroup>; }
  get informe(): FormGroup { return this.form.controls.informeInicial; }
  vehiculo(sindicado: FormGroup): FormGroup { return sindicado.get('vehiculo') as FormGroup; }

  agregarVictima() {
    const victima = grupoCampos(this.fb, camposVictima);
    victima.addControl('requiereInterprete', this.fb.control(false));
    this.victimas.push(victima);
  }
  agregarSindicado() {
    const persona = grupoCampos(this.fb, camposSindicado);
    persona.get('identificacion')?.setValue('Desconocido');
    persona.addControl('vehiculo', grupoCampos(this.fb, camposVehiculo));
    persona.addValidators(control => {
      const p = control.value;
      return p.identificacion === 'Identificado' ? p.nombre?.trim() ? null : { nombreRequerido: true }
        : p.descripcionFisica?.trim() ? null : { descripcionRequerida: true };
    });
    this.sindicados.push(persona);
  }
  agregarDelito() { this.delitos.push(this.fb.control('', [Validators.required, Validators.maxLength(1000)])); }
  agregarBien() {
    const bien = grupoCampos(this.fb, camposBien);
    bien.patchValue({ cantidad: 1, recuperacion: 'No recuperado' });
    this.bienes.push(bien);
  }
  edad(victima: FormGroup) { return edadEnFecha(victima.get('fechaNacimiento')?.value, this.hecho.get('fecha')?.value); }
  nacimientoInvalido(persona: FormGroup) {
    const nacimiento = persona.get('fechaNacimiento')?.value;
    const fecha = this.hecho.get('fecha')?.value;
    return !!nacimiento && !!fecha && (nacimiento > fecha || edadEnFecha(nacimiento, fecha) === null);
  }

  guardar() {
    if (this.guardando) return;
    this.error = '';
    this.form.markAllAsTouched();
    if (this.form.invalid || this.victimas.controls.some(v => this.nacimientoInvalido(v))) {
      this.error = 'Revisa los campos obligatorios, las fechas y el archivo del informe inicial.';
      return;
    }
    const datos = this.form.getRawValue() as any;
    datos.hecho.delitos = [...new Set(datos.hecho.delitos.map((d: string) => d.trim()).filter(Boolean))];
    if (!datos.hecho.delitos.length) { this.error = 'Agrega al menos un delito.'; return; }
    const archivo: File = datos.informeInicial.archivo;
    delete datos.informeInicial.archivo;
    this.guardando = true;
    this.form.disable();
    this.servicio.crear(datos, archivo).subscribe({
      next: caso => { this.router.navigate(['/casos/Busquedas'], { queryParams: { numeroDeic: caso.numeroDeic } }); },
      error: error => { this.error = mensajeErrorTurista(error); this.guardando = false; this.form.enable(); }
    });
  }
}
