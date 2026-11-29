import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { PersonaService } from '../../../core/services/persona/persona.service';
import { UsuarioService } from '../../../core/services/usuario/usuario.service';
import { Persona } from '../../../core/models/persona.interface';

interface Confirmacion {
  mensaje: string;
  accion: () => void;
}

function passwordsIguales(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const repetir = group.get('repetir')?.value;
  return password === repetir ? null : { noCoinciden: true };
}

@Component({
  selector: 'app-persona',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './persona.component.html',
  styleUrl: './persona.component.css'
})
export class PersonaComponent implements OnInit {
  private readonly personaService = inject(PersonaService);
  private readonly usuarioService = inject(UsuarioService);

  filtroTexto: string = '';
  tipoPersonalFiltro: string = 'T';
  estadoFiltro: string = '1';

  protected listaPersonas = signal<Persona[]>([]);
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
  protected personaVer = signal<Persona | null>(null);
  protected personaAcceso = signal<Persona | null>(null);
  protected confirmacion = signal<Confirmacion | null>(null);

  private archivoFoto: File | null = null;
  protected vistaPreviaFoto = signal<string>('assets/usuario.png');
  protected nombreFoto = signal<string>('');

  personaForm: FormGroup;
  accesoForm: FormGroup;

  constructor() {
    this.personaForm = new FormGroup({
      codper: new FormControl<number | null>(null),
      ci: new FormControl('', [Validators.pattern('^[0-9]*$')]),
      nombre: new FormControl('', [Validators.required, Validators.maxLength(60)]),
      ap: new FormControl('', [Validators.maxLength(40)]),
      am: new FormControl('', [Validators.maxLength(40)]),
      genero: new FormControl('M', [Validators.required]),
      tipoper: new FormControl('A', [Validators.required]),

      telefonos: new FormArray([this.crearTelefonoGroup()])
    });

    this.accesoForm = new FormGroup({
      username: new FormControl('', [Validators.required, Validators.maxLength(15)]),
      password: new FormControl('', [Validators.required, Validators.minLength(4)]),
      repetir: new FormControl('', [Validators.required])
    }, { validators: passwordsIguales });
  }

  ngOnInit() {
    this.listarPersonas();
  }

  listarPersonas(pagina: number = this.paginaActual()) {
    this.personaService.buscarPersonas(this.filtroTexto, this.tipoPersonalFiltro, this.estadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.listaPersonas.set(resultado.content);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
      },
      error: (err) => {
        console.error('Error al traer las personas de la base de datos', err);
      }
    });
  }

  buscarPersonas() {
    this.listarPersonas(0);
  }

  irAPagina(pagina: number) {
    if (pagina < 0 || pagina >= this.totalPaginas()) { return }
    this.listarPersonas(pagina);
  }

  urlFoto(foto: string | null | undefined): string {
    return this.personaService.urlFoto(foto);
  }

  fotoPorDefecto(event: Event) {
    (event.target as HTMLImageElement).src = 'assets/usuario.png';
  }

  get telefonosArray(): FormArray {
    return this.personaForm.get('telefonos') as FormArray;
  }

  crearTelefonoGroup(numero: string = ''): FormGroup {
    return new FormGroup({
      numero: new FormControl(numero, [Validators.maxLength(20)])
    });
  }

  agregarTelefono() {
    this.telefonosArray.push(this.crearTelefonoGroup());
  }

  eliminarTelefono(index: number) {
    this.telefonosArray.removeAt(index);
  }

  abrirModalNuevo() {
    this.personaForm.reset({
      codper: null, ci: '', nombre: '', ap: '', am: '', genero: 'M', tipoper: 'A'
    });
    this.telefonosArray.clear();
    this.telefonosArray.push(this.crearTelefonoGroup());
    this.limpiarFoto(null);
    this.modoModal.set('nuevo');
  }

  abrirModalModificar(codper: number) {
    this.personaService.getPersonaByCodper(codper).subscribe({
      next: (persona) => {
        this.personaForm.reset({
          codper: persona.codper,
          ci: persona.datos?.ci ?? '',
          nombre: persona.nombre,
          ap: persona.ap,
          am: persona.am,
          genero: persona.genero,
          tipoper: persona.tipoper
        });
        this.telefonosArray.clear();
        const telefonos = persona.telefonos ?? [];
        if (telefonos.length > 0) {
          telefonos.forEach(tel => this.telefonosArray.push(this.crearTelefonoGroup(tel.numero)));
        } else {
          this.telefonosArray.push(this.crearTelefonoGroup());
        }
        this.limpiarFoto(persona.foto);
        this.modoModal.set('modificar');
      },
      error: (err) => {
        console.error('Error al obtener la persona:', err);
        alert(this.mensajeDeError(err));
      }
    });
  }

  cerrarModalPersona() {
    this.modoModal.set(null);
  }

  seleccionarFoto(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) { return }
    if (!archivo.type.startsWith('image/')) {
      alert('El archivo seleccionado debe ser una imagen');
      input.value = '';
      return;
    }
    this.archivoFoto = archivo;
    this.nombreFoto.set(archivo.name);
    this.vistaPreviaFoto.set(URL.createObjectURL(archivo));
  }

  private limpiarFoto(foto: string | null) {
    this.archivoFoto = null;
    this.nombreFoto.set(foto ?? 'Sin foto');
    this.vistaPreviaFoto.set(this.urlFoto(foto));
  }

  guardarPersona() {
    if (this.personaForm.invalid) {
      this.personaForm.markAllAsTouched();
      return;
    }
    const mensaje = this.modoModal() === 'nuevo'
      ? '¿Seguro de guardar los datos de la nueva persona?'
      : '¿Seguro de modificar los datos de la persona?';
    this.pedirConfirmacion(mensaje, () => this.enviarDatos());
  }

  private enviarDatos() {
    const form = this.personaForm.value;
    const ci = String(form.ci ?? '').trim();
    const datosParaGuardar = {
      "datos": ci ? { "ci": Number(ci) } : null,
      "nombre": form.nombre,
      "ap": form.ap,
      "am": form.am,
      "genero": form.genero,
      "tipoper": form.tipoper,
      "estado": 1,
      "telefonos": (form.telefonos as { numero: string }[]).filter(tel => tel.numero?.trim())
    };

    const peticion = form.codper
      ? this.personaService.actualizarPersona(form.codper, datosParaGuardar)
      : this.personaService.crearPersona(datosParaGuardar);

    peticion.subscribe({
      next: (personaGuardada) => {
        console.log('¡Servidor respondió con éxito!', personaGuardada);
        if (this.archivoFoto) {
          this.subirFoto(personaGuardada.codper, this.archivoFoto);
        } else {
          this.cerrarModalPersona();
          this.listarPersonas();
        }
      },
      error: (err) => {
        console.error('Error al guardar la persona:', err);
        alert(this.mensajeDeError(err));
      }
    });
  }

  private subirFoto(codper: number, archivo: File) {
    this.personaService.subirFoto(codper, archivo).subscribe({
      next: () => {
        this.cerrarModalPersona();
        this.listarPersonas();
      },
      error: (err) => {
        console.error('Error al subir la foto:', err);
        alert('Los datos se guardaron, pero no se pudo subir la foto: ' + this.mensajeDeError(err));
        this.cerrarModalPersona();
        this.listarPersonas();
      }
    });
  }

  eliminarDesdeBoton(persona: Persona) {
    this.pedirConfirmacion('¿Seguro de Eliminar Datos de la Persona?', () => {
      this.personaService.darDeBajaPersona(persona.codper).subscribe({
        next: () => this.listarPersonas(),
        error: (err) => {
          console.error('Error al intentar eliminar:', err);
          alert(this.mensajeDeError(err));
        }
      });
    });
  }

  habilitarDesdeBoton(persona: Persona) {
    this.pedirConfirmacion('¿Seguro de Habilitar a la Persona?', () => {
      this.personaService.habilitarPersona(persona.codper).subscribe({
        next: () => this.listarPersonas(),
        error: (err) => {
          console.error('Error al habilitar:', err);
          alert(this.mensajeDeError(err));
        }
      });
    });
  }

  verPersona(codper: number) {
    this.personaService.getPersonaByCodper(codper).subscribe({
      next: (persona) => this.personaVer.set(persona),
      error: (err) => {
        console.error('Error al obtener la persona:', err);
        alert(this.mensajeDeError(err));
      }
    });
  }

  cerrarVer() {
    this.personaVer.set(null);
  }

  imprimir() {
    const contenido = document.getElementById('areaImpresion')?.innerHTML;
    const ventana = window.open('', '_blank', 'width=800,height=600');
    if (!contenido || !ventana) { return }
    ventana.document.write(`
      <html>
        <head>
          <title>Datos de la Persona</title>
          <base href="${document.baseURI}">
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            img { width: 120px; height: 120px; object-fit: cover; border-radius: 8px; }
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

  abrirAcceso(persona: Persona) {
    this.accesoForm.reset({ username: persona.login ?? '', password: '', repetir: '' });

    if (persona.login) {
      this.accesoForm.get('username')?.disable();
    } else {
      this.accesoForm.get('username')?.enable();
    }
    this.personaAcceso.set(persona);
  }

  cerrarAcceso() {
    this.personaAcceso.set(null);
  }

  guardarAcceso() {
    const persona = this.personaAcceso();
    if (!persona) { return }
    if (this.accesoForm.invalid) {
      this.accesoForm.markAllAsTouched();
      return;
    }
    const { username, password } = this.accesoForm.getRawValue();
    const mensaje = persona.login
      ? '¿Seguro de modificar el password de ' + persona.login + '?'
      : '¿Seguro de asignar los datos de acceso a ' + persona.nombre + '?';

    this.pedirConfirmacion(mensaje, () => {
      const peticion = persona.login
        ? this.usuarioService.modificarPassword(persona.login, password)
        : this.usuarioService.asignarAcceso(persona.codper, username.trim(), password);

      peticion.subscribe({
        next: (respuesta) => {
          console.log(respuesta);
          this.cerrarAcceso();
          this.listarPersonas();
        },
        error: (err) => {
          console.error('Error al guardar los datos de acceso:', err);
          alert(this.mensajeDeError(err));
        }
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

  private mensajeDeError(err: HttpErrorResponse): string {
    return err.error?.message || 'Ocurrió un error. Revisa la consola.';
  }
}
