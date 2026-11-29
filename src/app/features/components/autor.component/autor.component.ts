import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AutorService } from '../../../core/services/autor/autor.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Autor } from '../../../core/models/autor.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-autor',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './autor.component.html',
  styleUrl: './autor.component.css'
})
export class AutorComponent implements OnInit {
  private readonly autorService = inject(AutorService);
  private readonly notificacion = inject(NotificacionService);

  filtroTexto: string = '';
  estadoFiltro: string = '1';

  protected listaAutores = signal<Autor[]>([]);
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
  protected autorVer = signal<Autor | null>(null);
  protected confirmacion = signal<Confirmacion | null>(null);
  private codigoEditando: number | null = null;

  form = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.maxLength(60)]),
    ap: new FormControl('', [Validators.maxLength(40)]),
    am: new FormControl('', [Validators.maxLength(40)]),
    genero: new FormControl('M')
  }, );

  ngOnInit() {
    this.listar();
  }

  listar(pagina: number = this.paginaActual()) {
    this.autorService.buscar(this.filtroTexto, this.estadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaAutores.set(resultado.content);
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

  nombreCompleto(autor: Autor): string {
    return [autor.ap, autor.am, autor.nombre].filter(parte => parte).join(' ');
  }

  textoGenero(genero: string | null): string {
    if (genero === 'F') { return 'Femenino' }
    if (genero === 'M') { return 'Masculino' }
    return 'Sin registrar';
  }

  abrirModalNuevo() {
    this.codigoEditando = null;
    this.form.reset({ nombre: '', ap: '', am: '', genero: 'M' });
    this.modoModal.set('nuevo');
  }

  abrirModalModificar(codigo: number) {
    this.autorService.getPorCodigo(codigo).subscribe({
      next: (autor) => {
        this.codigoEditando = autor.coda;
        this.form.reset({ nombre: autor.nombre, ap: autor.ap ?? '', am: autor.am ?? '', genero: autor.genero ?? 'M' });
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
      ? '¿Seguro de guardar los datos del autor?'
      : '¿Seguro de modificar los datos del autor?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const valor = this.form.value;
    const datos = {
      nombre: valor.nombre?.trim() ?? '',
      ap: valor.ap?.trim() || null,
      am: valor.am?.trim() || null,
      genero: valor.genero || null
    };
    const peticion = this.codigoEditando
      ? this.autorService.actualizar(this.codigoEditando, datos)
      : this.autorService.crear(datos);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(this.codigoEditando ? 'Datos del autor modificados.' : 'Autor registrado correctamente.');
        this.cerrarModal();
        this.listar();
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  eliminarDesdeBoton(autor: Autor) {
    this.pedirConfirmacion('¿Seguro de eliminar el autor?', () => {
      this.autorService.darDeBaja(autor.coda).subscribe({
        next: () => {
          this.notificacion.exito('Se dio de baja al autor ' + this.nombreCompleto(autor));
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  habilitarDesdeBoton(autor: Autor) {
    this.pedirConfirmacion('¿Seguro de habilitar el autor?', () => {
      this.autorService.habilitar(autor.coda).subscribe({
        next: () => {
          this.notificacion.exito('Se habilitó al autor ' + this.nombreCompleto(autor));
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  verAutor(codigo: number) {
    this.autorService.getPorCodigo(codigo).subscribe({
      next: (autor) => this.autorVer.set(autor),
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  cerrarVer() {
    this.autorVer.set(null);
  }

  imprimir() {
    const contenido = document.getElementById('areaImpresionAutor')?.innerHTML;
    const ventana = window.open('', '_blank', 'width=800,height=600');
    if (!contenido || !ventana) { return }
    ventana.document.write(`
      <html>
        <head>
          <title>Datos del Autor</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            table { border-collapse: collapse; width: 100%; margin-top: 16px; }
            th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; }
            th { background: #f2f2f2; width: 35%; }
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

  verificarApellidos(){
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
