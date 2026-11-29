import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DevolucionService } from '../../../core/services/devolucion/devolucion.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Devolucion } from '../../../core/models/devolucion.interface';
import { DetallePrestamo, FiltroPrestamos } from '../../../core/models/prestamo.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-anular-devolucion',
  standalone: true,
  imports: [FormsModule, ConfirmacionComponent],
  templateUrl: './anular-devolucion.component.html',
  styleUrl: './anular-devolucion.component.css'
})
export class AnularDevolucionComponent implements OnInit {
  private readonly devolucionService = inject(DevolucionService);
  private readonly notificacion = inject(NotificacionService);

  filtro: FiltroPrestamos = { fini: '', ffin: '', estudiante: '', estado: '1' };

  protected listaDevoluciones = signal<Devolucion[]>([]);
  protected paginaActual = signal(0);
  protected totalPaginas = signal(0);
  protected paginas = computed(() => {
    const total = this.totalPaginas();
    const inicio = Math.max(0, Math.min(this.paginaActual() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  protected devolucionSeleccionada = signal<Devolucion | null>(null);
  protected detalle = signal<DetallePrestamo[]>([]);
  protected confirmacion = signal<Confirmacion | null>(null);

  ngOnInit() {
    this.listar();
  }

  listar(pagina: number = this.paginaActual()) {
    this.devolucionService.buscar(this.filtro, pagina).subscribe({
      next: (resultado) => {
        this.listaDevoluciones.set(resultado.content);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  buscar() {
    this.devolucionSeleccionada.set(null);
    this.detalle.set([]);
    this.listar(0);
  }

  irAPagina(pagina: number) {
    if (pagina < 0 || pagina >= this.totalPaginas()) { return }
    this.listar(pagina);
  }

  seleccionarDevolucion(devolucion: Devolucion) {
    this.devolucionSeleccionada.set(devolucion);
    this.devolucionService.detalle(devolucion.codd).subscribe({
      next: (detalle) => this.detalle.set(detalle),
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  anularDesdeBoton(devolucion: Devolucion) {
    this.pedirConfirmacion('¿Seguro de anular la devolución ' + devolucion.codd + '? Los ejemplares volverán a estar prestados.', () => {
      this.devolucionService.anular(devolucion.codd).subscribe({
        next: () => {
          this.notificacion.exito('Devolución ' + devolucion.codd + ' anulada.');
          this.listar();
          this.seleccionarDevolucion({ ...devolucion, estado: 0 });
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
