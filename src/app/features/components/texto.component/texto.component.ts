import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { TextoService } from '../../../core/services/texto/texto.service';
import { AreaService } from '../../../core/services/area/area.service';
import { EditorialService } from '../../../core/services/editorial/editorial.service';
import { TipoService } from '../../../core/services/tipo/tipo.service';
import { AutorService } from '../../../core/services/autor/autor.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Texto, TextoRequest } from '../../../core/models/texto.interface';
import { Area } from '../../../core/models/area.interface';
import { Editorial } from '../../../core/models/editorial.interface';
import { Tipo } from '../../../core/models/tipo.interface';
import { Autor } from '../../../core/models/autor.interface';
import { Confirmacion, ConfirmacionComponent } from '../../../shared/components/confirmacion.component/confirmacion.component';

@Component({
  selector: 'app-texto',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmacionComponent],
  templateUrl: './texto.component.html',
  styleUrl: './texto.component.css'
})
export class TextoComponent implements OnInit {
  private readonly textoService = inject(TextoService);
  private readonly areaService = inject(AreaService);
  private readonly editorialService = inject(EditorialService);
  private readonly tipoService = inject(TipoService);
  private readonly autorService = inject(AutorService);
  private readonly notificacion = inject(NotificacionService);

  filtroTexto: string = '';
  editorialFiltro: number = 0;
  areaFiltro: number = 0;
  tipoFiltro: number = 0;
  estadoFiltro: string = '1';

  protected areas = signal<Area[]>([]);
  protected editoriales = signal<Editorial[]>([]);
  protected tipos = signal<Tipo[]>([]);
  protected autores = signal<Autor[]>([]);

  protected listaTextos = signal<Texto[]>([]);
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
  protected textoVer = signal<Texto | null>(null);
  protected confirmacion = signal<Confirmacion | null>(null);
  protected documentoActual = signal<string | null>(null);
  protected nombreDocumento = signal<string>('');
  private archivoDocumento: File | null = null;
  private codigoEditando: number | null = null;

  form = new FormGroup({
    titulo: new FormControl('', [Validators.required, Validators.maxLength(150)]),
    isbn: new FormControl('', [Validators.maxLength(20)]),
    edicion: new FormControl<number | null>(null, [Validators.min(1)]),
    fechapub: new FormControl(''),
    coda: new FormControl<number | null>(null, [Validators.required]),
    code: new FormControl<number | null>(null, [Validators.required]),
    codtipo: new FormControl<number | null>(null, [Validators.required]),
    resumen: new FormControl('', [Validators.maxLength(1000)]),
    autores: new FormArray<FormControl<number | null>>([])
  });

  get autoresArray(): FormArray<FormControl<number | null>> {
    return this.form.controls.autores;
  }

  protected tipoSeleccionado(): Tipo | undefined {
    return this.tipos().find(t => t.codtipo === Number(this.form.value.codtipo));
  }

  ngOnInit() {
    forkJoin({
      areas: this.areaService.activos(),
      editoriales: this.editorialService.activos(),
      tipos: this.tipoService.activos(),
      autores: this.autorService.activos()
    }).subscribe({
      next: (catalogos) => {
        this.areas.set(catalogos.areas);
        this.editoriales.set(catalogos.editoriales);
        this.tipos.set(catalogos.tipos);
        this.autores.set(catalogos.autores);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
    this.listar();
  }

  listar(pagina: number = this.paginaActual()) {
    this.textoService.buscar(this.filtroTexto, Number(this.editorialFiltro), Number(this.areaFiltro), Number(this.tipoFiltro), this.estadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaTextos.set(resultado.content);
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

  nombreAutor(autor: Autor): string {
    return [autor.ap, autor.am, autor.nombre].filter(parte => parte).join(' ');
  }

  nombresTipos(texto: Texto): string {
    return texto.tipos.map(t => t.tipo.nombre).join(', ');
  }

  tieneDocumento(texto: Texto): boolean {
    return texto.tipos.some(t => !!t.docum);
  }

  agregarAutor(codigo: number | null = null) {
    this.autoresArray.push(new FormControl<number | null>(codigo, [Validators.required]));
  }

  quitarAutor(indice: number) {
    this.autoresArray.removeAt(indice);
  }

  abrirModalNuevo() {
    this.codigoEditando = null;
    this.form.reset({ titulo: '', isbn: '', edicion: null, fechapub: '', coda: null, code: null, codtipo: null, resumen: '' });
    this.autoresArray.clear();
    this.agregarAutor();
    this.limpiarDocumento(null);
    this.modoModal.set('nuevo');
  }

  abrirModalModificar(codt: number) {
    this.textoService.getPorCodigo(codt).subscribe({
      next: (texto) => {
        this.codigoEditando = texto.codt;
        this.form.reset({
          titulo: texto.titulo,
          isbn: texto.isbn ?? '',
          edicion: texto.edicion,
          fechapub: texto.fechapub ?? '',
          coda: texto.area.coda,
          code: texto.editorial.code,
          codtipo: texto.tipos[0]?.tipo.codtipo ?? null,
          resumen: texto.resumen ?? ''
        });
        this.autoresArray.clear();
        texto.autores.forEach(autor => this.agregarAutor(autor.coda));
        if (texto.autores.length === 0) { this.agregarAutor() }
        this.limpiarDocumento(texto.tipos.find(t => t.docum)?.docum ?? null);
        this.modoModal.set('modificar');
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  cerrarModal() {
    this.modoModal.set(null);
  }

  seleccionarDocumento(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) { return }
    if (!archivo.name.toLowerCase().endsWith('.pdf')) {
      this.notificacion.error('El documento digital debe ser un archivo PDF');
      input.value = '';
      return;
    }
    this.archivoDocumento = archivo;
    this.nombreDocumento.set(archivo.name);
  }

  private limpiarDocumento(docum: string | null) {
    this.archivoDocumento = null;
    this.documentoActual.set(docum);
    this.nombreDocumento.set(docum ?? '');
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notificacion.error('Revise los campos obligatorios: título, área, editorial, tipo y autores.');
      return;
    }
    const tipo = this.tipoSeleccionado();
    if (tipo?.sw === 1 && !this.archivoDocumento && !this.documentoActual()) {
      this.notificacion.error('Este tipo requiere subir un documento digital (PDF).');
      return;
    }
    const mensaje = this.modoModal() === 'nuevo'
      ? '¿Seguro de guardar los datos del texto?'
      : '¿Seguro de modificar los datos del texto?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const valor = this.form.value;
    const datos: TextoRequest = {
      titulo: valor.titulo?.trim() ?? '',
      isbn: valor.isbn?.trim() || null,
      edicion: valor.edicion ? Number(valor.edicion) : null,
      fechapub: valor.fechapub || null,
      coda: Number(valor.coda),
      code: Number(valor.code),
      codtipo: Number(valor.codtipo),
      resumen: valor.resumen?.trim() || null,
      autores: (valor.autores ?? []).filter((codigo): codigo is number => codigo !== null).map(Number)
    };
    const peticion = this.codigoEditando
      ? this.textoService.actualizar(this.codigoEditando, datos)
      : this.textoService.crear(datos);

    peticion.subscribe({
      next: (texto) => {
        const tipo = this.tipoSeleccionado();
        if (tipo?.sw === 1 && this.archivoDocumento) {
          this.subirDocumento(texto.codt, this.archivoDocumento);
        } else {
          this.notificacion.exito(this.codigoEditando ? 'Datos del texto modificados.' : 'Texto registrado correctamente.');
          this.cerrarModal();
          this.listar();
        }
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  private subirDocumento(codt: number, archivo: File) {
    this.textoService.subirDocumento(codt, archivo).subscribe({
      next: () => {
        this.notificacion.exito('Texto y documento digital guardados.');
        this.cerrarModal();
        this.listar();
      },
      error: (err) => {
        this.notificacion.errorHttp(err, 'Los datos se guardaron, pero no se pudo subir el documento: ');
        this.cerrarModal();
        this.listar();
      }
    });
  }

  eliminarDesdeBoton(texto: Texto) {
    this.pedirConfirmacion('¿Seguro de eliminar datos del texto?', () => {
      this.textoService.darDeBaja(texto.codt).subscribe({
        next: () => {
          this.notificacion.exito('Se dio de baja el texto ' + texto.titulo);
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  habilitarDesdeBoton(texto: Texto) {
    this.pedirConfirmacion('¿Seguro de habilitar el texto?', () => {
      this.textoService.habilitar(texto.codt).subscribe({
        next: () => {
          this.notificacion.exito('Se habilitó el texto ' + texto.titulo);
          this.listar();
        },
        error: (err) => this.notificacion.errorHttp(err)
      });
    });
  }

  verTexto(codt: number) {
    this.textoService.getPorCodigo(codt).subscribe({
      next: (texto) => this.textoVer.set(texto),
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  cerrarVer() {
    this.textoVer.set(null);
  }

  urlDocumento(codt: number): string {
    return this.textoService.urlDocumento(codt);
  }

  imprimir() {
    const contenido = document.getElementById('areaImpresionTexto')?.innerHTML;
    const ventana = window.open('', '_blank', 'width=800,height=600');
    if (!contenido || !ventana) { return }
    ventana.document.write(`
      <html>
        <head>
          <title>Datos del Texto</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            a { display: none; }
            table { border-collapse: collapse; width: 100%; margin-top: 16px; }
            th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; vertical-align: top; }
            th { background: #f2f2f2; width: 30%; }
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
