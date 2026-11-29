import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AreaService } from '../../../core/services/area/area.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Area } from '../../../core/models/area.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-area',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './area.component.html',
  styleUrl: './area.component.css'
})
export class AreaComponent implements OnInit {
  private readonly areaService = inject(AreaService);
  private readonly notificacion = inject(NotificacionService);

  filtroTexto: string = '';
  estadoFiltro: string = '1';

  protected listaAreas = signal<Area[]>([]);
  protected paginaActual = signal(0);
  protected totalPaginas = signal(0);
  protected totalElementos = signal(0);

  protected paginas = computed(() => {
    const total = this.totalPaginas();
    const inicio = Math.max(0, Math.min(this.paginaActual() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  protected modoModal = signal<'nuevo' | 'modificar' | null>(null);
  protected confirmacion = signal<Confirmacion | null>(null);
  private codigoEditando: number | null = null;

  form = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.maxLength(40)]),
  });

  ngOnInit() {
    this.listar();
  }

  listar(pagina: number = this.paginaActual()) {
    this.areaService.buscar(this.filtroTexto, this.estadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaAreas.set(resultado.content);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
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

  abrirModalNuevo() {
    this.codigoEditando = null;
    this.form.reset({ nombre: ''});
    this.modoModal.set('nuevo');
  }

  abrirModalModificar(codigo: number) {
    this.areaService.getPorCodigo(codigo).subscribe({
      next: (area) => {
        this.codigoEditando = area.coda;
        this.form.reset({ nombre: area.nombre });
        this.modoModal.set('modificar');
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  cerrarModal() {
    this.modoModal.set(null);
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const mensaje = this.modoModal() === 'nuevo'
      ? '¿Seguro de guardar el área?'
      : '¿Seguro de modificar el área?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const datos = {
      nombre: this.form.value.nombre?.trim() ?? ''
    };
    const peticion = this.codigoEditando
      ? this.areaService.actualizar(this.codigoEditando, datos)
      : this.areaService.crear(datos);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(this.codigoEditando ? 'El área fue modificada.' : 'El área fue registrada.');
        this.cerrarModal();
        this.listar();
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  eliminarDesdeBoton(area: Area) {
    this.pedirConfirmacion('¿Seguro de eliminar el área ' + area.nombre + '?', () => {
      this.areaService.darDeBaja(area.coda).subscribe({
        next: () => {
          this.notificacion.exito('Se dio de baja: ' + area.nombre);
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  habilitarDesdeBoton(area: Area) {
    this.pedirConfirmacion('¿Seguro de habilitar el área ' + area.nombre + '?', () => {
      this.areaService.habilitar(area.coda).subscribe({
        next: () => {
          this.notificacion.exito('Se habilitó: ' + area.nombre);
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
