import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RolService } from '../../../core/services/rol/rol.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Rol } from '../../../core/models/rol.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-rol',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './rol.component.html',
  styleUrl: './rol.component.css'
})
export class RolComponent implements OnInit {
  private readonly rolService = inject(RolService);
  private readonly notificacion = inject(NotificacionService);

  filtroTexto: string = '';
  estadoFiltro: string = '1';

  protected listaRoles = signal<Rol[]>([]);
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
    nombre: new FormControl('', [Validators.required, Validators.maxLength(40)])
  });

  ngOnInit() {
    this.listar();
  }

  listar(pagina: number = this.paginaActual()) {
    this.rolService.buscar(this.filtroTexto, this.estadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaRoles.set(resultado.content);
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
    this.form.reset({ nombre: '' });
    this.modoModal.set('nuevo');
  }

  abrirModalModificar(codigo: number) {
    this.rolService.getPorCodigo(codigo).subscribe({
      next: (rol) => {
        this.codigoEditando = rol.codr;
        this.form.reset({ nombre: rol.nombre });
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
      ? '¿Seguro de guardar el rol?'
      : '¿Seguro de modificar el rol?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const datos = {
      nombre: this.form.value.nombre?.trim() ?? ''
    };
    const peticion = this.codigoEditando
      ? this.rolService.actualizar(this.codigoEditando, datos)
      : this.rolService.crear(datos);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(this.codigoEditando ? 'El rol fue modificado.' : 'El rol fue registrado.');
        this.cerrarModal();
        this.listar();
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  eliminarDesdeBoton(rol: Rol) {
    this.pedirConfirmacion('¿Seguro de eliminar el rol ' + rol.nombre + '?', () => {
      this.rolService.darDeBaja(rol.codr).subscribe({
        next: () => {
          this.notificacion.exito('Se dio de baja: ' + rol.nombre);
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  habilitarDesdeBoton(rol: Rol) {
    this.pedirConfirmacion('¿Seguro de habilitar el rol ' + rol.nombre + '?', () => {
      this.rolService.habilitar(rol.codr).subscribe({
        next: () => {
          this.notificacion.exito('Se habilitó: ' + rol.nombre);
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
