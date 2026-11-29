import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TipoService } from '../../../core/services/tipo/tipo.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Tipo } from '../../../core/models/tipo.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-tipo',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './tipo.component.html',
  styleUrl: './tipo.component.css'
})
export class TipoComponent implements OnInit {
  private readonly tipoService = inject(TipoService);
  private readonly notificacion = inject(NotificacionService);

  filtroTexto: string = '';
  estadoFiltro: string = '1';

  protected listaTipos = signal<Tipo[]>([]);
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
    sw: new FormControl(false)
  });

  ngOnInit() {
    this.listar();
  }

  listar(pagina: number = this.paginaActual()) {
    this.tipoService.buscar(this.filtroTexto, this.estadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaTipos.set(resultado.content);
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
    this.form.reset({ nombre: '', sw: false });
    this.modoModal.set('nuevo');
  }

  abrirModalModificar(codigo: number) {
    this.tipoService.getPorCodigo(codigo).subscribe({
      next: (tipo) => {
        this.codigoEditando = tipo.codtipo;
        this.form.reset({ nombre: tipo.nombre, sw: tipo.sw === 1 });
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
      ? '¿Seguro de guardar el tipo?'
      : '¿Seguro de modificar el tipo?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const datos = {
      nombre: this.form.value.nombre?.trim() ?? '',
      sw: this.form.value.sw ? 1 : 0
    };
    const peticion = this.codigoEditando
      ? this.tipoService.actualizar(this.codigoEditando, datos)
      : this.tipoService.crear(datos);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(this.codigoEditando ? 'El tipo fue modificado.' : 'El tipo fue registrado.');
        this.cerrarModal();
        this.listar();
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  eliminarDesdeBoton(tipo: Tipo) {
    this.pedirConfirmacion('¿Seguro de eliminar el tipo ' + tipo.nombre + '?', () => {
      this.tipoService.darDeBaja(tipo.codtipo).subscribe({
        next: () => {
          this.notificacion.exito('Se dio de baja: ' + tipo.nombre);
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  habilitarDesdeBoton(tipo: Tipo) {
    this.pedirConfirmacion('¿Seguro de habilitar el tipo ' + tipo.nombre + '?', () => {
      this.tipoService.habilitar(tipo.codtipo).subscribe({
        next: () => {
          this.notificacion.exito('Se habilitó: ' + tipo.nombre);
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
