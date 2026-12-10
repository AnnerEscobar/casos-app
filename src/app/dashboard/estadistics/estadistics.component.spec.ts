import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { AlertaService } from '../../casos/services/alerta.service';
import { MaltratoService } from '../../casos/services/maltrato.service';
import { ConflictoService } from '../../casos/services/conflicto.service';
import { TuristasService } from '../../turistas/turistas.service';
import { AuthService } from '../../auth/auth-service/auth.service';
import { of, throwError } from 'rxjs';
import EstadisticsComponent from './estadistics.component';
import { fechaDashboard, resumenTuristas } from './turistas-estadisticas';

const turista = (delitos: string[] = ['Robo'], nacionalidades: string[] = ['Portuguesa'], departamento = 'Sololá', recibido = '2026-12-09', estado = 'Informado'): any => ({
  tipo: 'Turistas', hecho: { delitos, departamento, fecha: '2026-11-27' },
  victimas: nacionalidades.map(nacionalidad => ({ nacionalidad })),
  informes: [{ fechaRecibido: recibido }], createdAt: '2026-12-10T02:00:00.000Z', estadoInvestigacion: estado,
});

describe('Dashboard con Turistas', () => {
  let component: EstadisticsComponent;
  let turistas: any;
  beforeEach(() => {
    turistas = jasmine.createSpyObj('TuristasService', ['listar']);
    turistas.listar.and.returnValue(of([
      turista(['Robo', 'Lesiones', ' robo '], ['Portuguesa', 'Francesa']),
      turista(['Hurto'], ['Canadiense'], 'Petén', '2025-01-01', 'Concluido'),
    ]));
    component = new EstadisticsComponent(
      { getAlertas: () => of([{ fecha: '2025-02-01', estadoInvestigacion: 'Remitido' }]) } as any,
      { getMaltratos: () => of([{ fecha: '2026-03-01', estadoInvestigacion: 'Desestimado' }]) } as any,
      { getConflictos: () => of([{ fecha: '2026-04-01', estadoInvestigacion: 'Concluido' }]) } as any,
      turistas, { getSessionExpiresAt: () => null } as any,
    );
  });
  afterEach(() => component.ngOnDestroy());

  it('renderiza las nuevas gráficas y retira personas involucradas y tendencia mensual', async () => {
    await TestBed.configureTestingModule({ imports: [EstadisticsComponent], providers: [
      provideNoopAnimations(),
      { provide: AlertaService, useValue: { getAlertas: () => of([]) } },
      { provide: MaltratoService, useValue: { getMaltratos: () => of([]) } },
      { provide: ConflictoService, useValue: { getConflictos: () => of([]) } },
      { provide: TuristasService, useValue: turistas },
      { provide: AuthService, useValue: { getSessionExpiresAt: () => null } },
    ] }).compileComponents();
    const fixture = TestBed.createComponent(EstadisticsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // Esperar el dibujo de ApexCharts, que ocurre fuera de la zona de Angular.
    for (let i = 0; i < 20 && !fixture.nativeElement.querySelector('.apexcharts-svg'); i++) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Casos de Turistas');
    expect(text).toContain('Turistas: tipos de delitos');
    expect(text).toContain('Turistas: las 5 nacionalidades con más víctimas');
    expect(text).toContain('Turistas: casos por departamento');
    expect(text).not.toContain('Personas involucradas');
    expect(text).not.toContain('Tendencia mensual');
    expect(text).not.toContain('Proyección');
    expect(text).not.toContain('Distribución de Alertas');
    expect(fixture.nativeElement.querySelectorAll('apx-chart').length).toBe(7);
    expect(fixture.nativeElement.querySelector('.apexcharts-svg')).not.toBeNull();
    fixture.destroy();
  });

  it('conserva los indicadores de Niñez y agrega Turistas a totales, estados, resolución y meses', () => {
    component.cargarDatos();
    expect(component.exps.find(e => e.key === 'turistas')!.amount).toBe(2);
    expect(component.exps.find(e => e.key === 'remitidas')!.amount).toBe(1);
    expect(component.barChartOptions.series[0].data).toEqual([1, 1, 1, 2]);
    expect(component.stackedChartOptions.series.find((s: any) => s.name === 'Informado').data).toEqual([0, 0, 0, 1]);
    expect(component.radialChartOptions.series).toEqual([100, 100, 100, 50]);
    const mensual = component.monthlyTotalChartOptions.series.find((s: any) => s.name === 'Turistas').data;
    expect(mensual[0]).toBe(1); expect(mensual[11]).toBe(1); expect(mensual[10]).toBe(0);
    expect(component.yearsDisponibles).toEqual(['all', 2026, 2025]);
  });

  it('aplica el año también a las nuevas gráficas y no inventa categorías con cero casos', () => {
    component.onYearChange(2026);
    expect(component.exps.find(e => e.key === 'turistas')!.amount).toBe(1);
    const delitos = component.rankingsTuristas.find(r => r.key === 'delitos')!;
    expect(delitos.opciones.xaxis.categories.length).toBe(2);
    expect(delitos.opciones.xaxis.categories).not.toContain('Hurto');
    expect(delitos.opciones.series[0].data).toEqual([1, 1]);
    expect(component.rankingsTuristas.find(r => r.key === 'departamentos')!.opciones.xaxis.categories).toEqual(['Sololá']);
    expect(component.radialChartOptions.series[3]).toBe(0);
  });

  it('cuenta víctimas por nacionalidad, agrupa tildes y mayúsculas y limita a cinco', () => {
    const resumen = resumenTuristas([
      turista(['Robo', ' robo '], ['Francesa', 'FRANCESA', 'Portuguesa', 'Canadiense', 'Mexicana', 'Alemana', 'Italiana']),
      turista(['Lesiones'], ['francesa', 'Portuguesa'], 'Solola'),
    ]);
    expect(resumen.delitos.find(d => d.nombre.toLowerCase() === 'robo')!.cantidad).toBe(1);
    expect(resumen.nacionalidades.length).toBe(5);
    expect(resumen.nacionalidades[0]).toEqual({ nombre: 'Francesa', cantidad: 3 });
    expect(resumen.nacionalidades[1]).toEqual({ nombre: 'Portuguesa', cantidad: 2 });
    expect(resumen.departamentos).toEqual([{ nombre: 'Sololá', cantidad: 2 }]);
  });

  it('muestra vacío cuando no hay Turistas y distingue una falla de carga', () => {
    turistas.listar.and.returnValue(of([])); component.cargarDatos();
    expect(component.rankingsTuristas.every(r => r.vacio)).toBeTrue();
    expect(component.loadError).toBe('');
    turistas.listar.and.returnValue(throwError(() => new Error('Conexión'))); component.cargarDatos();
    expect(component.isLoading).toBeFalse();
    expect(component.loadError).toContain('No se pudieron cargar');
  });

  it('usa el recibido inicial para Turistas y no desplaza fechas sin hora al mes anterior', () => {
    expect(fechaDashboard(turista([], [], '', '2026-01-01'))).toEqual({ year: 2026, month: 0 });
    expect(fechaDashboard({ fecha: '2025-01-01' })).toEqual({ year: 2025, month: 0 });
    expect(fechaDashboard({ tipo: 'Turistas', createdAt: '2026-01-01T02:00:00Z' })).toEqual({ year: 2025, month: 11 });
    expect(fechaDashboard({ fecha: 'desconocida' })).toBeNull();
    expect(resumenTuristas([turista([], [' ', ''], '')]).nacionalidades).toEqual([]);
  });
});
