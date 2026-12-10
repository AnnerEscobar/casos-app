import { of, Subject, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { BusquedaService } from '../../busquedas/search-profile/busqueda.service';
import SeguimientoComunComponent from './seguimiento-comun.component';
import { TuristasService } from '../../turistas/turistas.service';

describe('Acceso común a seguimientos', () => {
  let servicio: jasmine.SpyObj<BusquedaService>;
  let router: jasmine.SpyObj<Router>;
  let component: SeguimientoComunComponent;
  let turistas: jasmine.SpyObj<TuristasService>;

  beforeEach(() => {
    servicio = jasmine.createSpyObj('BusquedaService', ['buscarPorNumeroDeic', 'buscarPorExpedienteMP']);
    router = jasmine.createSpyObj('Router', ['navigate']);
    turistas = jasmine.createSpyObj('TuristasService', ['listar']);
    turistas.listar.and.returnValue(of([]));
    component = new SeguimientoComunComponent(servicio, router, turistas);
  });

  it('busca sin exigir tipo y conserva todos los expedientes del mismo MP', () => {
    const casos = [
      { tipo: 'Alerta', numeroDeic: 'DEIC-1' },
      { tipo: 'Maltrato', numeroDeic: 'DEIC-2' }
    ];
    servicio.buscarPorExpedienteMP.and.returnValue(of(casos));
    component.criterio = 'numeroMp';
    component.termino = '  MP-2026-1  ';
    component.buscar();
    expect(servicio.buscarPorExpedienteMP).toHaveBeenCalledOnceWith('MP-2026-1');
    expect(component.resultados).toEqual(casos);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  for (const [tipo, ruta] of [
    ['Alerta', 'seguimiento-alerta'],
    ['Maltrato', 'seguimiento-maltrato'],
    ['Conflicto', 'seguimiento-conflicto']
  ]) {
    it(`abre el formulario existente de ${tipo} con el DEIC seleccionado`, () => {
      component.abrirSeguimiento({ tipo, numeroDeic: 'DEIC-2026-1' });
      expect(router.navigate).toHaveBeenCalledOnceWith(['/casos', ruta], {
        state: { numeroDeic: 'DEIC-2026-1' }
      });
    });
  }

  it('no envía tipos pendientes o expedientes sin DEIC a un formulario incorrecto', () => {
    component.abrirSeguimiento({ tipo: 'Turistas', numeroDeic: 'DEIC-1' });
    component.abrirSeguimiento({ tipo: 'Alerta' });
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('descarta resultados anteriores y distingue errores del servidor de búsqueda vacía', () => {
    component.resultados = [{ tipo: 'Alerta', numeroDeic: 'ANTERIOR' }];
    component.termino = 'DEIC-1';
    servicio.buscarPorNumeroDeic.and.returnValue(throwError(() => ({ status: 500 })));
    component.buscar();
    expect(component.resultados).toEqual([]);
    expect(component.error).toContain('No se pudo consultar');
    expect(component.buscando).toBeFalse();
    servicio.buscarPorNumeroDeic.and.returnValue(of([]));
    component.buscar();
    expect(component.error).toBe('');
    expect(component.busquedaRealizada).toBeTrue();
  });

  it('evita consultas duplicadas y cancela la consulta al abandonar la pantalla', () => {
    const respuesta = new Subject<any[]>();
    servicio.buscarPorNumeroDeic.and.returnValue(respuesta);
    component.termino = 'DEIC-1';
    component.buscar();
    component.buscar();
    expect(servicio.buscarPorNumeroDeic).toHaveBeenCalledTimes(1);
    component.ngOnDestroy();
    respuesta.next([{ tipo: 'Alerta', numeroDeic: 'DEIC-1' }]);
    expect(component.resultados).toEqual([]);
  });

  it('incluye turistas en la búsqueda y abre su seguimiento por el ID del expediente', () => {
    const caso = { _id: 'turista-1', tipo: 'Turistas', numeroDeic: 'DEIC-T-1' };
    servicio.buscarPorNumeroDeic.and.returnValue(of([]));
    turistas.listar.and.returnValue(of([caso as any]));
    component.termino = 'DEIC-T-1';
    component.buscar();
    expect(component.resultados).toEqual([caso]);
    component.abrirSeguimiento(caso);
    expect(router.navigate).toHaveBeenCalledOnceWith(['/casos/turistas', 'turista-1', 'seguimiento']);
  });
});
