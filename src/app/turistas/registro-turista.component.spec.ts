import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { provideRouter, Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';
import RegistroTuristaComponent from './registro-turista.component';
import { TuristasService } from './turistas.service';
import { edadEnFecha } from './turistas.forms';
import { DelitoTuristaComponent } from './delito-turista.component';
import { CATALOGO_DELITOS } from './catalogo-delitos';

describe('Registro de turistas', () => {
  let servicio: jasmine.SpyObj<TuristasService>;
  beforeEach(async () => {
    servicio = jasmine.createSpyObj('TuristasService', ['crear']);
    await TestBed.configureTestingModule({ imports: [RegistroTuristaComponent], providers: [provideRouter([]), provideNoopAnimations(), { provide: TuristasService, useValue: servicio }] }).compileComponents();
  });

  function preparar(component: RegistroTuristaComponent) {
    component.form.patchValue({ numeroDeic: 'T-2025-1', numeroMp: 'MP-2025-1' });
    component.hecho.patchValue({ fecha: '2025-06-14', departamento: 'Guatemala', municipio: 'Guatemala', direccion: 'Lugar de prueba', resena: 'Reseña de prueba' });
    component.delitos.at(0).setValue('Robo a turistas');
    component.victimas.at(0).patchValue({ nombre: 'Víctima 1', nacionalidad: 'Canadiense', fechaNacimiento: '2000-06-15' });
    component.informe.patchValue({ requerimiento: { numero: 'REQ-1', fecha: '2025-06-15' }, numeroOficio: 'OF-1', fechaOficio: '2025-06-20', fechaRecibido: '2025-06-21', diligencias: 'Diligencias informadas', archivo: new File(['%PDF-1.7 prueba'], 'informe.pdf', { type: 'application/pdf' }) });
  }

  it('renderiza el formulario completo sin interacción y conserva opcional el correo', async () => {
    const fixture = TestBed.createComponent(RegistroTuristaComponent);
    fixture.detectChanges(); await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('6. Informe inicial');
    expect(fixture.nativeElement.querySelector('input[type="file"]')).not.toBeNull();
    expect(fixture.componentInstance.victimas.at(0).get('correo')?.valid).toBeTrue();
    expect(fixture.componentInstance.sindicados.length).toBe(0);
  });

  it('calcula la edad con la fecha del hecho y permite cero años', () => {
    expect(edadEnFecha('2000-06-15', '2025-06-14')).toBe(24);
    expect(edadEnFecha('2000-06-15', '2025-06-15')).toBe(25);
    expect(edadEnFecha('2025-06-15', '2025-06-15')).toBe(0);
    expect(edadEnFecha('2025-06-15', '2025-06-14')).toBeNull();
    expect(edadEnFecha('2000-06-15')).toBeNull();
  });

  it('envía múltiples víctimas y un sindicado desconocido descrito, con un único oficio inicial', () => {
    const component = TestBed.createComponent(RegistroTuristaComponent).componentInstance;
    preparar(component); component.agregarVictima();
    component.victimas.at(1).patchValue({ nombre: 'Víctima 2', nacionalidad: 'Francesa' });
    component.agregarSindicado(); component.sindicados.at(0).patchValue({ descripcionFisica: 'Descripción referida' });
    spyOn(TestBed.inject(Router), 'navigate').and.returnValue(Promise.resolve(true));
    const pendiente = new Subject<any>(); servicio.crear.and.returnValue(pendiente);
    component.guardar(); component.guardar();
    expect(servicio.crear).toHaveBeenCalledTimes(1);
    const [datos, archivo] = servicio.crear.calls.mostRecent().args;
    expect(datos.victimas.length).toBe(2);
    expect(datos.sindicados[0].identificacion).toBe('Desconocido');
    expect(datos.informeInicial.numeroOficio).toBe('OF-1');
    expect((datos.informeInicial as any).archivo).toBeUndefined();
    expect((datos.victimas[0] as any).edadAlHecho).toBeUndefined();
    expect(archivo.name).toBe('informe.pdf');
    pendiente.complete();
  });

  it('no registra un caso sin oficio o documento recibido', () => {
    const component = TestBed.createComponent(RegistroTuristaComponent).componentInstance;
    preparar(component); component.informe.patchValue({ numeroOficio: '', archivo: null });
    component.guardar();
    expect(servicio.crear).not.toHaveBeenCalled();
    expect(component.error).toContain('obligatorios');
  });

  it('conserva los datos si el servidor rechaza el registro', () => {
    const component = TestBed.createComponent(RegistroTuristaComponent).componentInstance;
    preparar(component); servicio.crear.and.returnValue(throwError(() => ({ error: { message: 'DEIC duplicado' } })));
    component.guardar();
    expect(component.form.get('numeroDeic')?.value).toBe('T-2025-1');
    expect(component.form.enabled).toBeTrue(); expect(component.error).toBe('DEIC duplicado');
  });

  it('busca denominaciones del catálogo sin exigir tildes y contiene delitos contra turistas', () => {
    const picker = new DelitoTuristaComponent(); picker.control = new FormControl('vehiculos');
    const encontrados = picker.grupos.flatMap(g => g.delitos.map(d => d.nombre));
    expect(encontrados).toContain('Robo de vehículos'); expect(encontrados).toContain('Hurto de vehículos');
    expect(CATALOGO_DELITOS.some(d => d.nombre === 'Asesinato')).toBeTrue();
    expect(CATALOGO_DELITOS.some(d => d.nombre === 'Robo a turistas')).toBeTrue();
  });
});
