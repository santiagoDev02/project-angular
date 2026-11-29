import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { TextoService } from '../../../core/services/texto/texto.service';
import { EjemplarService } from '../../../core/services/ejemplar/ejemplar.service';
import { AreaService } from '../../../core/services/area/area.service';
import { EditorialService } from '../../../core/services/editorial/editorial.service';
import { TipoService } from '../../../core/services/tipo/tipo.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Texto } from '../../../core/models/texto.interface';
import { Ejemplar } from '../../../core/models/ejemplar.interface';
import { Area } from '../../../core/models/area.interface';
import { Editorial } from '../../../core/models/editorial.interface';
import { Tipo } from '../../../core/models/tipo.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

function rangoPaginas(actual: number, total: number): number[] {
  const inicio = Math.max(0, Math.min(actual - 2, total - 5));
  const fin = Math.min(total, inicio + 5);
  return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
}

@Component({
  selector: 'app-ejemplar',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './ejemplar.component.html',
  styleUrl: './ejemplar.component.css'
})
export class EjemplarComponent implements OnInit {
  private readonly textoService = inject(TextoService);
  private readonly ejemplarService = inject(EjemplarService);
  private readonly areaService = inject(AreaService);
  private readonly editorialService = inject(EditorialService);
  private readonly tipoService = inject(TipoService);
  private readonly notificacion = inject(NotificacionService);

  filtroTexto: string = '';
  editorialFiltro: number = 0;
  areaFiltro: number = 0;
  tipoFiltro: number = 0;
  estadoTextoFiltro: string = '1';
  estadoEjemplarFiltro: string = '1';

  protected areas = signal<Area[]>([]);
  protected editoriales = signal<Editorial[]>([]);
  protected tipos = signal<Tipo[]>([]);

  protected listaTextos = signal<Texto[]>([]);
  protected paginaTextos = signal(0);
  protected totalPaginasTextos = signal(0);
  protected paginasTextos = computed(() => rangoPaginas(this.paginaTextos(), this.totalPaginasTextos()));

  protected textoSeleccionado = signal<Texto | null>(null);
  protected listaEjemplares = signal<Ejemplar[]>([]);
  protected paginaEjemplares = signal(0);
  protected totalPaginasEjemplares = signal(0);
  protected paginasEjemplares = computed(() => rangoPaginas(this.paginaEjemplares(), this.totalPaginasEjemplares()));

  protected modoModal = signal<'nuevo' | 'modificar' | null>(null);
  protected confirmacion = signal<Confirmacion | null>(null);
  protected codigoAnterior = signal<number | null>(null);

  form = new FormGroup({
    codinv: new FormControl<number | null>(null, [Validators.required, Validators.min(1)])
  });

  ngOnInit() {
    forkJoin({
      areas: this.areaService.activos(),
      editoriales: this.editorialService.activos(),
      tipos: this.tipoService.activos()
    }).subscribe({
      next: (catalogos) => {
        this.areas.set(catalogos.areas);
        this.editoriales.set(catalogos.editoriales);
        this.tipos.set(catalogos.tipos);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
    this.listarTextos();
  }

  listarTextos(pagina: number = this.paginaTextos()) {
    this.textoService.buscar(this.filtroTexto, Number(this.editorialFiltro), Number(this.areaFiltro), Number(this.tipoFiltro), this.estadoTextoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaTextos.set(resultado.content);
        this.paginaTextos.set(resultado.pagina);
        this.totalPaginasTextos.set(resultado.totalPaginas);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  buscarTextos() {
    this.listarTextos(0);
  }

  irAPaginaTextos(pagina: number) {
    if (pagina < 0 || pagina >= this.totalPaginasTextos()) { return }
    this.listarTextos(pagina);
  }

  nombresTipos(texto: Texto): string {
    return texto.tipos.map(t => t.tipo.nombre).join(', ');
  }

  seleccionarTexto(texto: Texto) {
    this.textoSeleccionado.set(texto);
    this.listarEjemplares(0);
  }

  listarEjemplares(pagina: number = this.paginaEjemplares()) {
    const texto = this.textoSeleccionado();
    if (!texto) { return }
    this.ejemplarService.buscarPorTexto(texto.codt, this.estadoEjemplarFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaEjemplares.set(resultado.content);
        this.paginaEjemplares.set(resultado.pagina);
        this.totalPaginasEjemplares.set(resultado.totalPaginas);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  irAPaginaEjemplares(pagina: number) {
    if (pagina < 0 || pagina >= this.totalPaginasEjemplares()) { return }
    this.listarEjemplares(pagina);
  }

  abrirModalNuevo() {
    if (!this.textoSeleccionado()) {
      this.notificacion.error('Seleccione un texto para registrar sus ejemplares.');
      return;
    }
    this.codigoAnterior.set(null);
    this.form.reset({ codinv: null });
    this.modoModal.set('nuevo');
  }

  abrirModalModificar(ejemplar: Ejemplar) {
    this.codigoAnterior.set(ejemplar.codinv);
    this.form.reset({ codinv: null });
    this.modoModal.set('modificar');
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
      ? '¿Seguro de guardar el ejemplar?'
      : '¿Seguro de modificar el número de inventario?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const codinv = Number(this.form.value.codinv);
    const anterior = this.codigoAnterior();
    const texto = this.textoSeleccionado();
    if (!texto) { return }
    const peticion = anterior
      ? this.ejemplarService.cambiarCodigo(anterior, codinv)
      : this.ejemplarService.crear(codinv, texto.codt);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(anterior ? 'Número de inventario modificado.' : 'Ejemplar ' + codinv + ' registrado.');
        this.cerrarModal();
        this.listarEjemplares();
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  eliminarDesdeBoton(ejemplar: Ejemplar) {
    this.pedirConfirmacion('¿Seguro de eliminar el ejemplar?', () => {
      this.ejemplarService.darDeBaja(ejemplar.codinv).subscribe({
        next: () => {
          this.notificacion.exito('Se dio de baja el ejemplar ' + ejemplar.codinv);
          this.listarEjemplares();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  habilitarDesdeBoton(ejemplar: Ejemplar) {
    this.pedirConfirmacion('¿Seguro de habilitar el ejemplar?', () => {
      this.ejemplarService.habilitar(ejemplar.codinv).subscribe({
        next: () => {
          this.notificacion.exito('Se habilitó el ejemplar ' + ejemplar.codinv);
          this.listarEjemplares();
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
