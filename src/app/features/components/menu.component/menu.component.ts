import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MenuService } from '../../../core/services/menu/menu.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Menu } from '../../../core/models/menu.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-menu',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.css'
})
export class MenuComponent implements OnInit {
  private readonly menuService = inject(MenuService);
  private readonly notificacion = inject(NotificacionService);

  filtroTexto: string = '';
  estadoFiltro: string = '1';

  protected listaMenus = signal<Menu[]>([]);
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
    this.menuService.buscar(this.filtroTexto, this.estadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaMenus.set(resultado.content);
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
    this.menuService.getPorCodigo(codigo).subscribe({
      next: (menu) => {
        this.codigoEditando = menu.codm;
        this.form.reset({ nombre: menu.nombre });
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
      ? '¿Seguro de guardar el menú?'
      : '¿Seguro de modificar el menú?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const datos = {
      nombre: this.form.value.nombre?.trim() ?? ''
    };
    const peticion = this.codigoEditando
      ? this.menuService.actualizar(this.codigoEditando, datos)
      : this.menuService.crear(datos);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(this.codigoEditando ? 'El menú fue modificado.' : 'El menú fue registrado.');
        this.cerrarModal();
        this.listar();
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  eliminarDesdeBoton(menu: Menu) {
    this.pedirConfirmacion('¿Seguro de eliminar el menú ' + menu.nombre + '?', () => {
      this.menuService.darDeBaja(menu.codm).subscribe({
        next: () => {
          this.notificacion.exito('Se dio de baja: ' + menu.nombre);
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  habilitarDesdeBoton(menu: Menu) {
    this.pedirConfirmacion('¿Seguro de habilitar el menú ' + menu.nombre + '?', () => {
      this.menuService.habilitar(menu.codm).subscribe({
        next: () => {
          this.notificacion.exito('Se habilitó: ' + menu.nombre);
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
