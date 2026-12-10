import { ConflictoService } from './../../casos/services/conflicto.service';
import { AlertaService } from './../../casos/services/alerta.service';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MaltratoService } from '../../casos/services/maltrato.service';
import { NgApexchartsModule, ChartComponent } from 'ng-apexcharts';
import { finalize, forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TuristasService } from '../../turistas/turistas.service';
import { ExpedienteTurista } from '../../turistas/turistas.models';
import { Conteo, fechaDashboard, resumenTuristas } from './turistas-estadisticas';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AuthService } from '../../auth/auth-service/auth.service';

type YearOption = number | 'all';

const C = {
  alerta:      '#1976D2',
  maltrato:    '#D81B60',
  conflicto:   '#7E57C2',
  turistas:    '#00897B',
  investigacion: '#64748B',
  informado:   '#42A5F5',
  concluido:   '#43A047',
  remitido:    '#FFB300',
  desestimado: '#EF5350',
  victimas:    '#EF9A9A',
  infractores: '#CE93D8',
  grid:        '#ECEFF4',
};

@Component({
  selector: 'app-estadistics',
  imports: [
    MatCardModule, MatGridListModule, NgApexchartsModule, CommonModule,
    MatProgressSpinnerModule, MatIconModule, MatSelectModule,
    MatOptionModule, FormsModule, MatFormFieldModule
  ],
  templateUrl: './estadistics.component.html',
  styleUrl: './estadistics.component.css',
})
export default class EstadisticsComponent implements OnInit, OnDestroy {

  isLoading = false;
  loadError = '';
  rankingsTuristas: Array<{ key: string; titulo: string; nota: string; opciones: any; vacio: boolean }> = [];
  sessionRemainingLabel = '--:--';
  sessionWarning = false;
  private sessionTimerId: ReturnType<typeof setInterval> | null = null;

  @ViewChild('barChart')      barChart!:      ChartComponent;
  @ViewChild('stackedChart')  stackedChart!:  ChartComponent;
  @ViewChild('radialChart')   radialChart!:   ChartComponent;
  @ViewChild('monthlyTotalChart') monthlyTotalChart!: ChartComponent;

  currentYear = new Date().getFullYear();
  selectedYear: YearOption = 'all';
  yearsDisponibles: YearOption[] = ['all'];

  exps: Array<{
    key: 'alerta' | 'maltrato' | 'conflicto' | 'turistas' | 'remitidas' | 'activas' | 'inactivas';
    tag: string; amount: number; icon: string;
  }> = [
    { key: 'alerta',     tag: 'Alerta Alba-Keneth',   amount: 0, icon: 'notifications_active' },
    { key: 'maltrato',   tag: 'Casos de Maltrato',    amount: 0, icon: 'volunteer_activism'   },
    { key: 'conflicto',  tag: 'Casos de Conflicto',   amount: 0, icon: 'gavel'                },
    { key: 'turistas', tag: 'Casos de Turistas', amount: 0, icon: 'flight' },
    { key: 'remitidas',  tag: 'Alertas Remitidas',    amount: 0, icon: 'outgoing_mail'        },
    { key: 'activas',    tag: 'Alertas Activas',      amount: 0, icon: 'task_alt'             },
    { key: 'inactivas',  tag: 'Alertas Inactivas',    amount: 0, icon: 'remove_circle'        },
  ];

  // ── Chart options (typed as any for flexibility) ──────────────────────────
  barChartOptions:      any;
  stackedChartOptions:  any;
  monthlyTotalChartOptions: any;
  radialChartOptions:   any;

  constructor(
    private alertaService:   AlertaService,
    private maltratoService: MaltratoService,
    private conflictoService: ConflictoService,
    private turistasService: TuristasService,
    private authService: AuthService,
  ) { this.initCharts(); }

  ngOnInit(): void {
    this.cargarDatos();
    this.iniciarContadorSesion();
  }

  ngOnDestroy(): void {
    if (this.sessionTimerId) clearInterval(this.sessionTimerId);
  }

  // ── Inicialización base de cada gráfico ──────────────────────────────────
  private initCharts() {
    const baseBar = {
      chart: { type: 'bar', height: 300, toolbar: { show: false }, redrawOnParentResize: true },
      plotOptions: { bar: { horizontal: false, columnWidth: '50%', borderRadius: 5, borderRadiusApplication: 'end' } },
      dataLabels: { enabled: false },
      grid: { borderColor: C.grid, strokeDashArray: 2 },
      tooltip: { y: { formatter: (v: number) => `${v} casos` } },
    };

    // 1. Barras totales por tipo
    this.barChartOptions = {
      ...baseBar,
      series: [{ name: 'Casos', data: [0, 0, 0, 0] }],
      colors: [C.alerta, C.maltrato, C.conflicto, C.turistas],
      plotOptions: { bar: { distributed: true, horizontal: false, columnWidth: '45%', borderRadius: 6, borderRadiusApplication: 'end', dataLabels: { position: 'top' } } },
      dataLabels: { enabled: true, formatter: (v: number) => `${v}`, offsetY: -14, style: { fontSize: '12px', colors: ['#555'] } },
      xaxis: { categories: ['Alertas', 'Maltratos', 'Conflictos', 'Turistas'] },
      yaxis: { min: 0, tickAmount: 5 },
      legend: { show: false },
      title: { text: 'Total por tipo de caso', style: { fontSize: '13px', fontWeight: '600' } },
    };

    // 3. Stacked bar — estado por tipo
    this.stackedChartOptions = {
      ...baseBar,
      series: [
        { name: 'En investigación', data: [0, 0, 0, 0] },
        { name: 'Informado', data: [0, 0, 0, 0] },
        { name: 'Concluido',   data: [0, 0, 0, 0] },
        { name: 'Remitido',    data: [0, 0, 0, 0] },
        { name: 'Desestimado', data: [0, 0, 0, 0] },
      ],
      chart: { type: 'bar', height: 300, stacked: true, toolbar: { show: false }, redrawOnParentResize: true },
      colors: [C.investigacion, C.informado, C.concluido, C.remitido, C.desestimado],
      xaxis: { categories: ['Alertas', 'Maltratos', 'Conflictos', 'Turistas'] },
      yaxis: { min: 0, tickAmount: 5 },
      legend: { position: 'top', horizontalAlign: 'right', fontSize: '12px' },
      fill: { opacity: 1 },
      title: { text: 'Estado de investigación por tipo', style: { fontSize: '13px', fontWeight: '600' } },
    };

    // 4. Barras mensuales por tipo
    this.monthlyTotalChartOptions = {
      ...baseBar,
      series: [
        { name: 'Alerta', data: new Array(12).fill(0) },
        { name: 'Maltrato', data: new Array(12).fill(0) },
        { name: 'Conflicto', data: new Array(12).fill(0) },
        { name: 'Turistas', data: new Array(12).fill(0) },
      ],
      colors: [C.alerta, C.maltrato, C.conflicto, C.turistas],
      plotOptions: { bar: { horizontal: false, columnWidth: '70%', borderRadius: 4, borderRadiusApplication: 'end' } },
      dataLabels: { enabled: false },
      xaxis: { categories: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'] },
      yaxis: { min: 0, tickAmount: 5 },
      legend: { position: 'top', horizontalAlign: 'right', fontSize: '12px' },
      title: { text: 'Cantidad de casos por mes y tipo', style: { fontSize: '13px', fontWeight: '600' } },
    };

    // 5. Radial bar — tasa de resolución
    this.radialChartOptions = {
      series: [0, 0, 0, 0],
      chart: { type: 'radialBar', height: 300, redrawOnParentResize: true },
      labels: ['Alertas', 'Maltratos', 'Conflictos', 'Turistas'],
      colors: [C.alerta, C.maltrato, C.conflicto, C.turistas],
      plotOptions: {
        radialBar: {
          startAngle: -135,
          endAngle: 135,
          hollow: { size: '25%', background: 'transparent' },
          track: { background: '#f0f0f0', strokeWidth: '97%', margin: 4 },
          dataLabels: {
            name: { fontSize: '12px', offsetY: -10 },
            value: { fontSize: '15px', fontWeight: 700, formatter: (v: number) => `${v.toFixed(0)}%` },
            total: { show: true, label: 'Promedio', fontSize: '12px',
              formatter: (w: any) => {
                const s = w.globals.series as number[];
                const avg = s.length ? Math.round(s.reduce((a: number, b: number) => a + b, 0) / s.length) : 0;
                return `${avg}%`;
              }
            }
          }
        }
      },
      legend: { show: true, position: 'bottom', horizontalAlign: 'center', fontSize: '12px' },
      title: { text: 'Tasa de resolución', style: { fontSize: '13px', fontWeight: '600' } },
    };

  }

  // ── Carga de datos ────────────────────────────────────────────────────────
  cargarDatos(): void {
    this.isLoading = true;
    this.loadError = '';
    forkJoin({
      alertas:   this.alertaService.getAlertas(),
      maltratos: this.maltratoService.getMaltratos(),
      conflictos: this.conflictoService.getConflictos(),
      turistas: this.turistasService.listar(),
    }).pipe(finalize(() => this.isLoading = false))
    .subscribe({ next: ({ alertas, maltratos, conflictos, turistas }) => {

      // Años disponibles
      const allYears = new Set<number>();
      [...alertas, ...maltratos, ...conflictos, ...turistas].forEach(i => {
        const y = this.getYear(i);
        if (y !== null) allYears.add(y);
      });
      this.yearsDisponibles = ['all', ...Array.from(allYears).sort((a, b) => b - a)];

      // Filtrar por año
      const filtra = <T>(arr: T[]) =>
        this.selectedYear === 'all' ? arr : arr.filter(i => this.getYear(i) === this.selectedYear);

      this.actualizarTodo(filtra(alertas), filtra(maltratos), filtra(conflictos), filtra(turistas));
    }, error: () => { this.loadError = 'No se pudieron cargar las estadísticas. Intenta nuevamente.'; } });
  }

  private actualizarTodo(alertas: any[], maltratos: any[], conflictos: any[], turistas: ExpedienteTurista[]) {
    const aInf  = alertas.filter(a => a.estadoInvestigacion === 'Informado').length;
    const aRem  = alertas.filter(a => a.estadoInvestigacion === 'Remitido').length;
    const aCon  = alertas.filter(a => a.estadoInvestigacion === 'Concluido').length;
    const mInf  = maltratos.filter(m => m.estadoInvestigacion === 'Informado').length;
    const mDes  = maltratos.filter(m => m.estadoInvestigacion === 'Desestimado').length;
    const cInf  = conflictos.filter(c => c.estadoInvestigacion === 'Informado').length;
    const cCon  = conflictos.filter(c => c.estadoInvestigacion === 'Concluido').length;

    // KPI cards
    const kpiMap: Record<string, number> = {
      alerta:    alertas.length,
      maltrato:  maltratos.length,
      conflicto: conflictos.length,
      turistas: turistas.length,
      remitidas: aRem,
      activas:   aInf,
      inactivas: aCon + aRem,
    };
    this.exps = this.exps.map(e => ({ ...e, amount: kpiMap[e.key] ?? 0 }));

    const periodo = this.tituloPeriodo;

    // 1. Barras por tipo
    this.barChartOptions = {
      ...this.barChartOptions,
      series: [{ name: 'Casos', data: [alertas.length, maltratos.length, conflictos.length, turistas.length] }],
      title: { text: `Total por tipo — ${periodo}`, style: { fontSize: '13px', fontWeight: '600' } },
    };
    this.barChart?.updateOptions(this.barChartOptions);

    // 3. Stacked estado
    this.stackedChartOptions = {
      ...this.stackedChartOptions,
      series: [
        { name: 'En investigación', data: [alertas, maltratos, conflictos, turistas].map(casos => casos.filter(c => c.estadoInvestigacion === 'En investigación').length) },
        { name: 'Informado', data: [aInf, mInf, cInf, turistas.filter(t => t.estadoInvestigacion === 'Informado').length] },
        { name: 'Concluido',   data: [aCon, 0, cCon, turistas.filter(t => t.estadoInvestigacion === 'Concluido').length]    },
        { name: 'Remitido',    data: [aRem, 0, 0, 0]        },
        { name: 'Desestimado', data: [0, mDes, 0, turistas.filter(t => t.estadoInvestigacion === 'Desestimado').length]        },
      ],
      title: { text: `Estado de investigación — ${periodo}`, style: { fontSize: '13px', fontWeight: '600' } },
    };
    this.stackedChart?.updateOptions(this.stackedChartOptions);

    // 4. Barras mensuales por tipo
    this.actualizarBarrasMensualesPorTipo(alertas, maltratos, conflictos, turistas, periodo);

    this.actualizarRankingsTuristas(turistas);


    // 5. Radial — tasa de resolución
    const pctA = alertas.length   ? Math.round((aCon + aRem) / alertas.length   * 100) : 0;
    const pctM = maltratos.length ? Math.round(mDes           / maltratos.length  * 100) : 0;
    const pctC = conflictos.length? Math.round(cCon           / conflictos.length * 100) : 0;
    this.radialChartOptions = {
      ...this.radialChartOptions,
      series: [pctA, pctM, pctC, turistas.length ? Math.round(turistas.filter(t => ['Concluido', 'Desestimado'].includes(t.estadoInvestigacion)).length / turistas.length * 100) : 0],
      title: { text: `Tasa de resolución — ${periodo}`, style: { fontSize: '13px', fontWeight: '600' } },
    };
    this.radialChart?.updateOptions(this.radialChartOptions);

  }

  private actualizarBarrasMensualesPorTipo(alertas: any[], maltratos: any[], conflictos: any[], turistas: ExpedienteTurista[], periodo: string) {
    const series = {
      Alerta: new Array(12).fill(0),
      Maltrato: new Array(12).fill(0),
      Conflicto: new Array(12).fill(0),
      Turistas: new Array(12).fill(0),
    };
    const getMonth = (v: any) => fechaDashboard(v)?.month ?? -1;

    alertas.forEach(a => { const mes = getMonth(a); if (mes >= 0) series.Alerta[mes]++; });
    maltratos.forEach(m => { const mes = getMonth(m); if (mes >= 0) series.Maltrato[mes]++; });
    conflictos.forEach(c => { const mes = getMonth(c); if (mes >= 0) series.Conflicto[mes]++; });

    turistas.forEach(t => { const mes = getMonth(t); if (mes >= 0) series.Turistas[mes]++; });

    this.monthlyTotalChartOptions = {
      ...this.monthlyTotalChartOptions,
      series: [
        { name: 'Alerta', data: series.Alerta },
        { name: 'Maltrato', data: series.Maltrato },
        { name: 'Conflicto', data: series.Conflicto },
        { name: 'Turistas', data: series.Turistas },
      ],
      title: { text: `Cantidad de casos por mes y tipo - ${periodo}`, style: { fontSize: '13px', fontWeight: '600' } },
    };
    this.monthlyTotalChart?.updateOptions(this.monthlyTotalChartOptions);
  }

  private actualizarRankingsTuristas(turistas: ExpedienteTurista[]): void {
    const resumen = resumenTuristas(turistas);
    const definiciones = [
      { key: 'delitos', titulo: 'Turistas: tipos de delitos', nota: 'Expedientes por delito. Un caso con varios delitos cuenta una vez en cada tipo.', datos: resumen.delitos, unidad: 'casos', color: C.turistas },
      { key: 'nacionalidades', titulo: 'Turistas: las 5 nacionalidades con más víctimas', nota: 'Número de víctimas por nacionalidad; un expediente puede incluir varias víctimas.', datos: resumen.nacionalidades, unidad: 'víctimas', color: '#1976D2' },
      { key: 'departamentos', titulo: 'Turistas: casos por departamento', nota: 'Departamento donde ocurrió el hecho, ordenado por cantidad de expedientes.', datos: resumen.departamentos, unidad: 'casos', color: '#7E57C2' },
    ];
    this.rankingsTuristas = definiciones.map(item => ({
      ...item, vacio: !item.datos.length,
      opciones: this.opcionesRanking(item.datos, item.unidad, item.color),
    }));
  }

  private opcionesRanking(datos: Conteo[], unidad: string, color: string): any {
    return {
      series: [{ name: unidad === 'víctimas' ? 'Víctimas' : 'Casos', data: datos.map(d => d.cantidad) }],
      chart: { type: 'bar', height: Math.max(300, datos.length * 42 + 80), toolbar: { show: false }, redrawOnParentResize: true },
      colors: [color],
      plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '60%' } },
      dataLabels: { enabled: true },
      xaxis: { categories: datos.map(d => d.nombre), min: 0, decimalsInFloat: 0, labels: { formatter: (value: number) => String(Math.round(value)) } },
      yaxis: { labels: { maxWidth: 260 } },
      grid: { borderColor: C.grid, strokeDashArray: 2 },
      tooltip: { y: { formatter: (value: number) => `${value} ${unidad}` } },
      legend: { show: false },
    };
  }

  private iniciarContadorSesion(): void {
    this.actualizarContadorSesion();
    this.sessionTimerId = setInterval(() => this.actualizarContadorSesion(), 1000);
  }

  private actualizarContadorSesion(): void {
    const expiresAt = this.authService.getSessionExpiresAt();
    if (!expiresAt) {
      this.sessionRemainingLabel = '--:--';
      this.sessionWarning = false;
      return;
    }

    const remainingMs = Math.max(0, expiresAt - Date.now());
    this.sessionWarning = remainingMs <= 5 * 60 * 1000;

    if (remainingMs <= 0) {
      this.sessionRemainingLabel = 'Expirada';
      return;
    }

    const totalSeconds = Math.ceil(remainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    this.sessionRemainingLabel = hours > 0
      ? `${hours}:${mm}:${ss}`
      : `${mm}:${ss}`;
  }

  private getYear(v: any): number | null {
    return fechaDashboard(v)?.year ?? null;
  }

  get tituloPeriodo(): string {
    return this.selectedYear === 'all' ? 'General' : `Año ${this.selectedYear}`;
  }

  onYearChange(y: YearOption) {
    this.selectedYear = y;
    this.cargarDatos();
  }
}
