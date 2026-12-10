import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ExpedienteComponent } from './expediente.component';
import { dato, ND, normalizarExpediente } from './expediente.model';

describe('Ficha común de expedientes', () => {
  const legacy = () => ({ tipo: 'Alerta', numeroDeic: 'DEIC52-1', numeroMp: 'MP-1', nombreDesaparecido: 'Persona de prueba', fecha_Nac: '2010-05-01', numeroAlerta: '123-2025', direccion: { departamento: 'Guatemala', municipio: 'Guatemala', direccionDetallada: 'Dirección conocida' }, fileUrls: ['https://drive.google.com/inicial'], seguimientos: [{ estado: 'Remitido', nombreAcompanante: 'Acompañante', archivos: ['https://drive.google.com/seg'] }] });
  it('conserva datos de niñez y muestra N/D en lo que no fue registrado, sin inventar oficios ni edad actual', () => {
    const c = legacy(); const antes = JSON.stringify(c); const p = normalizarExpediente(c);
    expect(p.datos.find(d => d.etiqueta === 'Alerta Alba-Keneth')?.valor).toBe('123-2025');
    expect(p.hecho.find(d => d.etiqueta === 'Dirección de desaparición')?.valor).toContain('Dirección conocida');
    expect(p.informes[0].datos.find(d => d.etiqueta === 'Número de oficio')?.valor).toBe(ND);
    expect(p.personas[0].datos.find(d => d.etiqueta === 'Edad a la fecha del hecho')?.valor).toBe(ND);
    expect(p.informes[1].datos.find(d => d.etiqueta === 'Acompañante')?.valor).toBe('Acompañante');
    expect(p.documentos).toBe(2); expect(p.seguimientos).toBe(1);
    expect(JSON.stringify(c)).toBe(antes);
  });
  it('muestra el oficio inicial, seguimientos, documentos y descripción de un sindicado desconocido de turistas', () => {
    const p = normalizarExpediente({ tipo: 'Turistas', hecho: { latitud: 0, longitud: 0, fechaAproximada: false, bienes: [{ descripcion: 'Bien', valorEstimado: 0 }] }, victimas: [{ nombre: 'Víctima', edadAlHecho: 0 }], sindicados: [{ identificacion: 'Desconocido', descripcionFisica: 'Descripción conocida' }], informes: [
      { tipo: 'Inicial', numeroOficio: 'OF-1', archivoUrl: 'https://drive.google.com/1' }, { tipo: 'Seguimiento', numeroOficio: 'OF-2', requerimiento: { numero: 'REQ-2' }, archivoUrl: 'https://drive.google.com/2' }
    ] });
    expect(p.informes[0].datos.find(d => d.etiqueta === 'Número de oficio')?.valor).toBe('OF-1');
    expect(p.informes[1].datos.find(d => d.etiqueta === 'Número de requerimiento')?.valor).toBe('REQ-2');
    expect(p.personas[1].nombre).toBe('Persona desconocida');
    expect(p.personas[1].datos.find(d => d.etiqueta === 'Descripción física')?.valor).toBe('Descripción conocida');
    expect(p.personas[0].datos.find(d => d.etiqueta === 'Edad a la fecha del hecho')?.valor).toBe('0 años');
    expect(p.hecho.find(d => d.etiqueta === 'Coordenadas')?.valor).toBe('0, 0');
    expect(dato(false)).toBe('No'); expect(dato(0)).toBe('0');
  });
  it('renderiza N/D y mantiene la acción de seguimiento original para niñez', async () => {
    await TestBed.configureTestingModule({ imports: [ExpedienteComponent], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(ExpedienteComponent); fixture.componentRef.setInput('caso', legacy()); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(ND);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.returnValue(Promise.resolve(true));
    fixture.componentInstance.agregarSeguimiento();
    expect(navigate).toHaveBeenCalledWith(['/casos/seguimiento-alerta'], { state: { numeroDeic: 'DEIC52-1' } });
  });
});
