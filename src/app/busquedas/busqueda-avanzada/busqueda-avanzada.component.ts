import { BusquedaAvanzadaService } from './busqueda-avanzada.service';
import { Component, inject, ViewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatNativeDateModule, MatOptionModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { ExpedienteComponent } from '../expediente/expediente.component';
import { dato } from '../expediente/expediente.model';

@Component({
  selector: 'app-busqueda-avanzada',
  imports: [
    ReactiveFormsModule, FormsModule,
    MatFormFieldModule, MatOptionModule, MatDatepickerModule,
    MatButtonModule, MatSelectModule, MatInputModule,
    MatNativeDateModule, MatTableModule, MatPaginatorModule,
    MatSortModule, CommonModule, MatIconModule,
    MatProgressSpinnerModule, MatSnackBarModule,
    ExpedienteComponent,
  ],
  templateUrl: './busqueda-avanzada.component.html',
  styleUrl: './busqueda-avanzada.component.css'
})
export default class BusquedaAvanzadaComponent {

  displayedColumns: string[] = ['tipo', 'nombre', 'numeroDeic', 'numeroMp', 'delitos', 'oficios', 'estadoInvestigacion', 'acciones'];
  seleccionado: any = null;
  readonly dato = dato;
  dataSource = new MatTableDataSource<any>([]);
  isLoading = false;
  busquedaRealizada = false;
  filtroRapido = '';

  private _paginator?: MatPaginator;
  @ViewChild(MatPaginator) set paginator(value: MatPaginator | undefined) { this._paginator = value; this.dataSource.paginator = value || null; }
  get paginator() { return this._paginator; }
  @ViewChild(MatSort) set sort(value: MatSort | undefined) { this.dataSource.sort = value || null; }

  estados: string[] = [];
  origenesAlerta = ['Casa hogar', 'Constatacion PGN', 'Desaparicion del hogar', 'Otro'];
  casasHogar = [
    'Diamante I',
    'Diamante II',
    'Diamante III',
    'Diamante IV',
    'Diamante V',
    'Zafiro I',
    'Zafiro II',
    'Zafiro III',
    'Zafiro IV',
    'Zafiro V',
  ];

  private formBuilder = inject(FormBuilder);
  private busquedaAvanzadaService = inject(BusquedaAvanzadaService);
  private snackBar = inject(MatSnackBar);

  filtroForm = this.formBuilder.group({
    tipoCaso:    [''],
    estado:      [''],
    origenAlerta: [''],
    casaHogar: [''],
    fechaInicio: [''],
    fechaFin:    [''],
  });

  onTipoCasoChange() {
    const tipo = this.filtroForm.value.tipoCaso;
    this.filtroForm.get('estado')?.reset();
    this.filtroForm.get('origenAlerta')?.reset();
    this.filtroForm.get('casaHogar')?.reset();

    if (tipo === 'Maltrato') {
      this.estados = ['Informado', 'Desestimado'];
    } else if (tipo === 'Alerta Alba-Keneth') {
      this.estados = ['Informado', 'Remitido', 'Concluido'];
    } else if (tipo === 'Conflicto') {
      this.estados = ['Informado', 'Concluido'];
    } else if (tipo === 'Turistas') {
      this.estados = ['En investigación', 'Informado', 'Concluido', 'Desestimado'];
    } else {
      this.estados = [];
    }
  }

  applyFilter(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.dataSource.filter = value.trim().toLowerCase();
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  buscarCasos() {
    if (this.isLoading) return;
    const filtros = this.filtroForm.value;
    this.isLoading = true;
    this.busquedaRealizada = true;
    this.seleccionado = null;
    this.dataSource.data = [];

    this.busquedaAvanzadaService.buscarCasosFiltrados(filtros).subscribe({
      next: (resultados) => {
        this.dataSource.data = resultados;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.snackBar.open('Error al buscar casos. Intenta nuevamente.', 'Cerrar', {
          duration: 4000, panelClass: ['snack-error']
        });
      }
    });
  }

  resetearFiltros() {
    this.seleccionado = null;
    this.filtroForm.reset();
    this.estados = [];
    this.filtroRapido = '';
    this.dataSource.data = [];
    this.dataSource.filter = '';
    this.busquedaRealizada = false;
    if (this.paginator) this.paginator.firstPage();
  }

  getNombre(row: any): string {
    return row.nombreDesaparecido
      || row.victimas?.[0]?.nombre
      || row.infractores?.[0]?.nombre
      || row.sindicados?.[0]?.nombre
      || 'N/D — No disponible';
  }

  getOrigenAlerta(row: any): string {
    if (!String(row.tipo || '').toLowerCase().includes('alerta')) return '—';
    if (row.origenAlerta === 'Casa hogar' && row.casaHogar) return `${row.origenAlerta} - ${row.casaHogar}`;
    return row.origenAlerta || 'Sin clasificar';
  }

  estadoClass(estado: string): string {
    const e = (estado || '').toLowerCase();
    if (e === 'informado')   return 'estado-informado';
    if (e === 'remitido')    return 'estado-remitido';
    if (e === 'concluido')   return 'estado-concluido';
    if (e === 'desestimado') return 'estado-desestimado';
    return '';
  }

  tipoClass(tipo: string): string {
    const t = (tipo || '').toLowerCase();
    if (t.includes('alerta')) return 'tipo-alerta';
    if (t === 'maltrato')     return 'tipo-maltrato';
    if (t === 'conflicto')    return 'tipo-conflicto';
    return '';
  }

  obtenerGoogleDriveId(fileUrl: string | string[]): string {
    const url = Array.isArray(fileUrl) ? fileUrl[0] : fileUrl;
    if (!url) return '';
    const match = url.match(/id=([^&]+)/);
    return match ? match[1] : '';
  }

  delitos(row: any): string { return dato(row.hecho?.delitos || row.delitos || row.delito); }
  oficios(row: any): string { return dato(row.informes?.map((i: any) => i.numeroOficio)); }
}
