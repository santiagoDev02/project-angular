import { Component, inject, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { LoginService } from '../../core/services/login/login.service';
import { RolService } from '../../core/services/rol/rol.service';
import { UsuarioService } from '../../core/services/usuario/usuario.service';
import { PersonaService } from '../../core/services/persona/persona.service';
import { NotificacionService } from '../../core/services/notificacion/notificacion.service';
import { Perfil } from '../../core/models/perfil.interface';
import { FormControl, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { PrestamoService } from '../../core/services/prestamo/prestamo.service';
import { Prestamo, PrestamoRequest } from '../../core/models/prestamo.interface';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout implements OnInit {
  private readonly loginService = inject(LoginService);
  private readonly rolService = inject(RolService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly usuarioService = inject(UsuarioService);
  private readonly personaService = inject(PersonaService);
  private readonly prestamoService = inject(PrestamoService);
  private readonly notificacion = inject(NotificacionService);

  protected perfil = signal<Perfil | null>(null);
  protected modalFoto = signal(false);
  protected vistaPreviaFoto = signal<string>('assets/usuario.png');
  protected nombreNuevaFoto = signal<string>('');
  private archivoNuevaFoto: File | null = null;

  estaConectado: boolean = false;
  nombreUsuario: string = 'Invitado';
  fechaLiteral: string = '';
  anioActual: number = new Date().getFullYear();
  errorCredenciales: boolean = false;
  rolesUsuario: string[] = [];
  rolSeleccionado: string = '';
  menusActivos: any[] = [];

  loginForm = new FormGroup({
    username: new FormControl('', [Validators.required]),
    password: new FormControl('', [Validators.required])
  });

  ngOnInit() {
    this.verificarSesion();
    this.obtenerFechaLiteral(new Date());
  }

  cambiarRol() {
    if (!this.rolSeleccionado) {
      this.menusActivos = [];
      return;
    }

    console.log("Consultando menús para el rol:", this.rolSeleccionado);

    this.rolService.obtenerMenusPorRol(this.rolSeleccionado).subscribe({
      next: (datosDelBackend: any) => {
        this.menusActivos = datosDelBackend;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error al traer los menús', err);
        this.menusActivos = [];
      }
    });
  }

  verificarSesion() {
    const session = this.loginService.getCurrentLocal('currentUser');
    console.log("Datos de la sesión:", session);

    if (session && session.jwt) {
      this.estaConectado = true;
      this.nombreUsuario = session.login;

      this.rolesUsuario = session.roles || [];
      
      if (session.fecha) {
        this.obtenerFechaLiteral(session.fecha);
      } else {
        this.fechaLiteral = '';
      }

      if (this.rolesUsuario.length > 0) {
        this.rolSeleccionado = this.rolesUsuario[0];
        this.cambiarRol();
      }
      this.cargarPerfil();
    } else {
      this.estaConectado = false;
      this.nombreUsuario = 'Invitado'
      this.rolesUsuario = [];
      this.menusActivos = [];
      this.fechaLiteral = '';
      this.perfil.set(null);
    }
  }

  cargarPerfil() {
    this.usuarioService.perfil().subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
        this.cdr.detectChanges();
      },
      error: () => this.perfil.set(null)
    });
  }

  nombreCompleto(): string {
    const perfil = this.perfil();
    if (!this.estaConectado) {
      return 'Invitado';
    }
    if (!perfil) {
      return this.nombreUsuario;
    }
    return [perfil.nombre, perfil.ap, perfil.am].filter(parte => parte).join(' ');
  }

  fotoPerfil(): string {
    return this.personaService.urlFoto(this.perfil()?.foto);
  }

  fotoPorDefecto(event: Event) {
    (event.target as HTMLImageElement).src = 'assets/usuario.png';
  }

  abrirCambiarFoto() {
    this.archivoNuevaFoto = null;
    this.nombreNuevaFoto.set('');
    this.vistaPreviaFoto.set(this.fotoPerfil());
    this.modalFoto.set(true);
  }

  cerrarCambiarFoto() {
    this.modalFoto.set(false);
  }

  seleccionarNuevaFoto(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) { return }
    if (!archivo.type.startsWith('image/')) {
      this.notificacion.error('El archivo seleccionado debe ser una imagen');
      input.value = '';
      return;
    }
    this.archivoNuevaFoto = archivo;
    this.nombreNuevaFoto.set(archivo.name);
    this.vistaPreviaFoto.set(URL.createObjectURL(archivo));
  }

  guardarNuevaFoto() {
    const perfil = this.perfil();
    if (!perfil || !this.archivoNuevaFoto) { return }
    this.personaService.subirFoto(perfil.codper, this.archivoNuevaFoto).subscribe({
      next: (persona) => {
        this.perfil.set({ ...perfil, foto: persona.foto });
        this.notificacion.exito('Foto actualizada.');
        this.cerrarCambiarFoto();
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  obtenerFechaLiteral(_fecha: any) {
    const fechaActual = new Date();
    const opciones: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };

    const fechaFormateada = fechaActual.toLocaleDateString('es-BO', opciones);
    this.fechaLiteral = fechaFormateada.charAt(0).toUpperCase() + fechaFormateada.slice(1);
  }

  procesarLogin() {
    this.errorCredenciales = false;

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    const user = this.loginForm.get('username')?.value;
    const pass = this.loginForm.get('password')?.value;

    this.loginService.getLogin(user!, pass!).subscribe({
      next: (data: any) => {
        if (data.jwt) {
          this.loginService.setCurrentLocal('currentUser', data);
          this.verificarSesion();
          this.notificacion.exito(data.message);

          document.getElementById('btnCerrarModal')?.click();
          this.cdr.detectChanges();

        } else {
          this.errorCredenciales = true;
        }
      },
      error: (err) => {
        console.log('Error de login', err);
        this.errorCredenciales = true;
      }
    })
  }

  cerrarSesion() {
    localStorage.removeItem('currentUser');
    this.verificarSesion();
    this.loginForm.reset();

    this.cdr.detectChanges();
    this.router.navigate(['/']);
  }

  cancelarLogin() {
    this.loginForm.reset();
    this.errorCredenciales = false;
  }
}
