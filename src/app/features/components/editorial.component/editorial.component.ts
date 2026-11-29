import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { EditorialService } from '../../../core/services/editorial/editorial.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Editorial } from '../../../core/models/editorial.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-editorial',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './editorial.component.html',
  styleUrl: './editorial.component.css'
})
export class EditorialComponent implements OnInit {
  private readonly editorialService = inject(EditorialService);
  private readonly notificacion = inject(NotificacionService);

  filtroTexto: string = '';
  estadoFiltro: string = '1';

  protected listaEditoriales = signal<Editorial[]>([]);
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
    this.editorialService.buscar(this.filtroTexto, this.estadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaEditoriales.set(resultado.content);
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
    this.editorialService.getPorCodigo(codigo).subscribe({
      next: (editorial) => {
        this.codigoEditando = editorial.code;
        this.form.reset({ nombre: editorial.nombre });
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
      ? '¿Seguro de guardar la editorial?'
      : '¿Seguro de modificar la editorial?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const datos = {
      nombre: this.form.value.nombre?.trim() ?? ''
    };
    const peticion = this.codigoEditando
      ? this.editorialService.actualizar(this.codigoEditando, datos)
      : this.editorialService.crear(datos);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(this.codigoEditando ? 'La editorial fue modificada.' : 'La editorial fue registrada.');
        this.cerrarModal();
        this.listar();
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  eliminarDesdeBoton(editorial: Editorial) {
    this.pedirConfirmacion('¿Seguro de eliminar la editorial ' + editorial.nombre + '?', () => {
      this.editorialService.darDeBaja(editorial.code).subscribe({
        next: () => {
          this.notificacion.exito('Se dio de baja: ' + editorial.nombre);
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  habilitarDesdeBoton(editorial: Editorial) {
    this.pedirConfirmacion('¿Seguro de habilitar la editorial ' + editorial.nombre + '?', () => {
      this.editorialService.habilitar(editorial.code).subscribe({
        next: () => {
          this.notificacion.exito('Se habilitó: ' + editorial.nombre);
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
