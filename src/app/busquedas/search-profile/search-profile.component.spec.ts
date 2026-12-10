import { convertToParamMap } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import SearchProfileComponent from './search-profile.component';

describe('Búsqueda única de casos', () => {
  let service: any, c: SearchProfileComponent;
  beforeEach(() => {
    service = jasmine.createSpyObj('BusquedaService', ['buscarPorNumeroDeic', 'buscarPorExpedienteMP', 'buscarPorNombre', 'buscarPorCUI', 'buscarPorOficio', 'buscarPorAlertaAlbaKeneth']);
    c = new SearchProfileComponent(service, { queryParamMap: of(convertToParamMap({})) } as any);
  });
  it('no descarta expedientes cuando el MP corresponde a varios tipos', () => {
    const casos = [{ tipo: 'Maltrato', numeroMp: 'MP-1' }, { tipo: 'Turistas', numeroMp: 'MP-1' }];
    service.buscarPorExpedienteMP.and.returnValue(of(casos)); c.tipoBusqueda = 'numeroMp'; c.termino = ' MP-1 '; c.ejecutarBusqueda();
    expect(c.resultadosBusqueda).toEqual(casos); expect(c.casoPerfil).toBeNull();
  });
  it('presenta el expediente completo que coincide por oficio o documento extranjero', () => {
    const caso = { tipo: 'Turistas', informes: [{ numeroOficio: 'OF-2' }] };
    service.buscarPorOficio.and.returnValue(of([caso])); c.tipoBusqueda = 'numeroOficio'; c.termino = 'OF-2'; c.ejecutarBusqueda();
    expect(c.casoPerfil).toBe(caso);
    service.buscarPorCUI.and.returnValue(of([caso])); c.seleccionarTipo('cui'); c.termino = 'PAS-1'; c.ejecutarBusqueda();
    expect(service.buscarPorCUI).toHaveBeenCalledWith('PAS-1');
  });
  it('ignora respuestas viejas si se cambia el criterio y distingue errores de falta de resultados', () => {
    const pendiente = new Subject<any[]>(); service.buscarPorNumeroDeic.and.returnValue(pendiente);
    c.termino = 'DEIC-1'; c.ejecutarBusqueda(); c.seleccionarTipo('nombre'); pendiente.next([{ tipo: 'Alerta' }]);
    expect(c.resultadosBusqueda).toEqual([]); expect(c.isLoading).toBeFalse();
    service.buscarPorNombre.and.returnValue(throwError(() => new Error())); c.termino = 'Nombre'; c.ejecutarBusqueda();
    expect(c.error).toContain('No se pudo consultar');
  });
});
