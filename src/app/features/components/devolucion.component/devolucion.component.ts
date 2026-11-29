import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PrestamoService } from '../../../core/services/prestamo/prestamo.service';
import { DevolucionService } from '../../../core/services/devolucion/devolucion.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { DetallePrestamo, FiltroPrestamos, Prestamo } from '../../../core/models/prestamo.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-devolucion',
  standalone: true,
  imports: [FormsModule, ConfirmacionComponent],
  templateUrl: './devolucion.component.html',
  styleUrl: './devolucion.component.css'
})
export class DevolucionComponent implements OnInit {
  private readonly prestamoService = inject(PrestamoService);
  private readonly devolucionService = inject(DevolucionService);
  private readonly notificacion = inject(NotificacionService);

  filtro: FiltroPrestamos = { fini: '', ffin: '', estudiante: '', codinv: '', estado: '1', situacion: 'P' };

  protected listaPrestamos = signal<Prestamo[]>([]);
  protected paginaActual = signal(0);
  protected totalPaginas = signal(0);
  protected paginas = computed(() => {
    const total = this.totalPaginas();
    const inicio = Math.max(0, Math.min(this.paginaActual() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  protected prestamoSeleccionado = signal<Prestamo | null>(null);
  protected detalle = signal<DetallePrestamo[]>([]);
  protected marcados = signal<number[]>([]);
  protected confirmacion = signal<Confirmacion | null>(null);

  ngOnInit() {
    this.listar();
  }

  listar(pagina: number = this.paginaActual()) {
    this.prestamoService.buscar(this.filtro, pagina).subscribe({
      next: (resultado) => {
        this.listaPrestamos.set(resultado.content);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  buscar() {
    this.prestamoSeleccionado.set(null);
    this.detalle.set([]);
    this.marcados.set([]);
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
    this.marcados.set([]);
    this.prestamoService.detalle(prestamo.codp).subscribe({
      next: (detalle) => this.detalle.set(detalle),
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  estaMarcado(codinv: number): boolean {
    return this.marcados().includes(codinv);
  }

  alternar(codinv: number) {
    this.marcados.update(lista => lista.includes(codinv) ? lista.filter(c => c !== codinv) : [...lista, codinv]);
  }

  guardarDevolucion() {
    const prestamo = this.prestamoSeleccionado();
    if (!prestamo) {
      this.notificacion.error('Seleccione un préstamo.');
      return;
    }
    if (this.marcados().length === 0) {
      this.notificacion.error('Marque los ejemplares que se están devolviendo.');
      return;
    }
    this.pedirConfirmacion('¿Seguro de guardar la devolución de ' + this.marcados().length + ' ejemplar(es)?', () => {
      this.devolucionService.registrar(prestamo.codp, this.marcados()).subscribe({
        next: (devolucion) => {
          this.notificacion.exito('Devolución ' + devolucion.codd + ' registrada.');
          this.seleccionarPrestamo(prestamo);
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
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
