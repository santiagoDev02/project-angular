import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { PrestamoService } from '../../../core/services/prestamo/prestamo.service';
import { EjemplarService } from '../../../core/services/ejemplar/ejemplar.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { DetallePrestamo, Estudiante, FiltroPrestamos, Prestamo, PrestamoRequest } from '../../../core/models/prestamo.interface';
import { EjemplarLibre } from '../../../core/models/ejemplar.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

function hoy(): string {
  const fecha = new Date();
  fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
  return fecha.toISOString().substring(0, 10);
}

@Component({
  selector: 'app-prestamo',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './prestamo.component.html',
  styleUrl: './prestamo.component.css'
})
export class PrestamoComponent implements OnInit {
  private readonly prestamoService = inject(PrestamoService);
  private readonly ejemplarService = inject(EjemplarService);
  private readonly notificacion = inject(NotificacionService);

  filtro: FiltroPrestamos = { fini: '', ffin: '', estudiante: '', estado: '1' };

  protected listaPrestamos = signal<Prestamo[]>([]);
  protected paginaActual = signal(0);
  protected totalPaginas = signal(0);
  protected totalElementos = signal(0);
  protected paginas = computed(() => {
    const total = this.totalPaginas();
    const inicio = Math.max(0, Math.min(this.paginaActual() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  protected prestamoSeleccionado = signal<Prestamo | null>(null);
  protected detalle = signal<DetallePrestamo[]>([]);

  protected modalNuevo = signal(false);
  protected comprobante = signal<Prestamo | null>(null);
  protected confirmacion = signal<Confirmacion | null>(null);

  protected estudiantes = signal<Estudiante[]>([]);
  protected ejemplaresLibres = signal<EjemplarLibre[]>([]);
  filtroEstudiante: string = '';

  form = new FormGroup({
    fecha: new FormControl(hoy(), [Validators.required]),
    fini: new FormControl(hoy(), [Validators.required]),
    ffin: new FormControl('', [Validators.required]),
    tipopres: new FormControl<number>(1, [Validators.required]),
    ci: new FormControl<number | null>(null, [Validators.required]),
    ejemplares: new FormArray<FormControl<number | null>>([])
  });

  get ejemplaresArray(): FormArray<FormControl<number | null>> {
    return this.form.controls.ejemplares;
  }

  ngOnInit() {
    this.listar();
  }

  listar(pagina: number = this.paginaActual()) {
    this.prestamoService.buscar(this.filtro, pagina).subscribe({
      next: (resultado) => {
        this.listaPrestamos.set(resultado.content);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        const seleccionado = this.prestamoSeleccionado();
        if (seleccionado && !resultado.content.some(p => p.codp === seleccionado.codp)) {
          this.prestamoSeleccionado.set(null);
          this.detalle.set([]);
        }
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  buscar() {
    this.listar(0);
  }

  irAPagina(pagina: number) {
    if (pagina < 0 || pagina >= this.totalPaginas()) { return }
    this.listar(pagina);
  }

  textoTipo(tipopres: number): string {
    return tipopres === 1 ? 'Domicilio' : 'En Sala';
  }

  seleccionarPrestamo(prestamo: Prestamo) {
    this.prestamoSeleccionado.set(prestamo);
    this.prestamoService.detalle(prestamo.codp).subscribe({
      next: (detalle) => this.detalle.set(detalle),
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  abrirModalNuevo() {
    this.form.reset({ fecha: hoy(), fini: hoy(), ffin: '', tipopres: 1, ci: null });
    this.ejemplaresArray.clear();
    this.agregarEjemplar();
    this.filtroEstudiante = '';
    this.buscarEstudiantes();
    this.ejemplarService.buscarLibres().subscribe({
      next: (libres) => this.ejemplaresLibres.set(libres),
      error: (err) => this.notificacion.errorHttp(err)
    });
    this.modalNuevo.set(true);
  }

  cerrarModal() {
    this.modalNuevo.set(false);
  }

  buscarEstudiantes() {
    this.prestamoService.estudiantes(this.filtroEstudiante).subscribe({
      next: (estudiantes) => this.estudiantes.set(estudiantes),
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  agregarEjemplar() {
    this.ejemplaresArray.push(new FormControl<number | null>(null, [Validators.required]));
  }

  quitarEjemplar(indice: number) {
    this.ejemplaresArray.removeAt(indice);
  }

  libresParaFila(indice: number): EjemplarLibre[] {
    const elegidos = this.ejemplaresArray.controls
      .filter((_, i) => i !== indice)
      .map(control => control.value);
    return this.ejemplaresLibres().filter(e => !elegidos.includes(e.codinv));
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notificacion.error('Complete las fechas, el tipo de préstamo, el estudiante y los ejemplares.');
      return;
    }
    if (this.ejemplaresArray.length === 0) {
      this.notificacion.error('Agregue al menos un ejemplar al préstamo.');
      return;
    }
    this.pedirConfirmacion('¿Seguro de guardar el préstamo?', () => this.enviarDatos());
  }

  private enviarDatos() {
    const valor = this.form.getRawValue();
    const datos: PrestamoRequest = {
      fecha: valor.fecha ?? '',
      fini: valor.fini ?? '',
      ffin: valor.ffin ?? '',
      tipopres: Number(valor.tipopres),
      ci: Number(valor.ci),
      ejemplares: valor.ejemplares.filter((codigo): codigo is number => codigo !== null).map(Number)
    };
    this.prestamoService.crear(datos).subscribe({
      next: (prestamo) => {
        this.notificacion.exito('Préstamo ' + prestamo.codp + ' registrado.');
        this.cerrarModal();
        this.listar(0);
        this.seleccionarPrestamo(prestamo);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  eliminarDesdeBoton(prestamo: Prestamo) {
    this.pedirConfirmacion('¿Seguro de eliminar el préstamo?', () => {
      this.prestamoService.darDeBaja(prestamo.codp).subscribe({
        next: () => {
          this.notificacion.exito('Se eliminó el préstamo ' + prestamo.codp + ' y se liberaron sus ejemplares.');
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  verComprobante(codp: number) {
    this.prestamoService.getPorCodigo(codp).subscribe({
      next: (prestamo) => this.comprobante.set(prestamo),
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  cerrarComprobante() {
    this.comprobante.set(null);
  }

  imprimir() {
    const contenido = document.getElementById('areaImpresionPrestamo')?.innerHTML;
    const ventana = window.open('', '_blank', 'width=800,height=600');
    if (!contenido || !ventana) { return }
    ventana.document.write(`
      <html>
        <head>
          <title>Comprobante de Préstamo</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            table { border-collapse: collapse; width: 100%; margin-top: 16px; }
            th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; }
            th { background: #f2f2f2; }
          </style>
        </head>
        <body>${contenido}</body>
      </html>`);
    ventana.document.close();
    ventana.onload = () => ventana.print();
  }

  pedirConfirmacion(mensaje: string, accion: () => void) {
    this.confirmacion.set({ mensaje, accion });
  }

  aceptarConfirmacion() {
    const confirmacion = this.confirmacion();
    this.confirmacion.set(null);
    confirmacion?.accion();
  }

  cancelarConfirmacion() {
    this.confirmacion.set(null);
  }
}
