import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, map } from 'rxjs';
import { AsignacionService, TipoAsignacion } from '../../../core/services/asignacion/asignacion.service';
import { MenuService } from '../../../core/services/menu/menu.service';
import { RolService } from '../../../core/services/rol/rol.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { ItemAsignado } from '../../../core/models/asignacion.interface';
import { Pagina } from '../../../core/models/pagina.interface';

interface ItemPadre {
  codigo: string;
  nombre: string;
}

interface Configuracion {
  titulo: string;
  tituloPadre: string;
  tituloHijo: string;
  columnaPadre: string;
  columnaHijo: string;
  icono: string;
}

const CONFIGURACIONES: Record<TipoAsignacion, Configuracion> = {
  procesos: { titulo: 'Asignación Procesos a Menú', tituloPadre: 'Lista de Menús', tituloHijo: 'Lista de Procesos', columnaPadre: 'Lista de menús', columnaHijo: 'Lista de procesos', icono: 'bi-diagram-3' },
  menus: { titulo: 'Asignación Menús a Rol', tituloPadre: 'Lista de Roles', tituloHijo: 'Lista de Menús', columnaPadre: 'Lista de roles', columnaHijo: 'Lista de menús', icono: 'bi-menu-button-wide' },
  roles: { titulo: 'Asignación Roles a Usuario', tituloPadre: 'Lista de Usuarios', tituloHijo: 'Lista de Roles', columnaPadre: 'Lista de usuarios', columnaHijo: 'Lista de roles', icono: 'bi-person-gear' }
};

function rangoPaginas(actual: number, total: number): number[] {
  const inicio = Math.max(0, Math.min(actual - 2, total - 5));
  const fin = Math.min(total, inicio + 5);
  return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
}

@Component({
  selector: 'app-asignacion',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './asignacion.component.html',
  styleUrl: './asignacion.component.css'
})
export class AsignacionComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly asignacionService = inject(AsignacionService);
  private readonly menuService = inject(MenuService);
  private readonly rolService = inject(RolService);
  private readonly notificacion = inject(NotificacionService);

  protected tipo: TipoAsignacion = 'procesos';
  protected config: Configuracion = CONFIGURACIONES.procesos;

  filtroPadre: string = '';
  filtroHijo: string = '';
  asignadoFiltro: string = 'T';

  protected padres = signal<ItemPadre[]>([]);
  protected paginaPadres = signal(0);
  protected totalPaginasPadres = signal(0);
  protected paginasPadres = computed(() => rangoPaginas(this.paginaPadres(), this.totalPaginasPadres()));

  protected padreSeleccionado = signal<ItemPadre | null>(null);
  protected hijos = signal<ItemAsignado[]>([]);
  protected paginaHijos = signal(0);
  protected totalPaginasHijos = signal(0);
  protected paginasHijos = computed(() => rangoPaginas(this.paginaHijos(), this.totalPaginasHijos()));

  ngOnInit() {
    this.route.data.subscribe(data => {
      this.tipo = data['tipo'] as TipoAsignacion;
      this.config = CONFIGURACIONES[this.tipo];
      this.filtroPadre = '';
      this.filtroHijo = '';
      this.asignadoFiltro = 'T';
      this.padreSeleccionado.set(null);
      this.hijos.set([]);
      this.totalPaginasHijos.set(0);
      this.listarPadres(0);
    });
  }

  private consultarPadres(pagina: number): Observable<Pagina<ItemPadre>> {
    if (this.tipo === 'procesos') {
      return this.menuService.buscar(this.filtroPadre, '1', pagina).pipe(
        map(p => ({ ...p, content: p.content.map(m => ({ codigo: String(m.codm), nombre: m.nombre })) })));
    }
    if (this.tipo === 'menus') {
      return this.rolService.buscar(this.filtroPadre, '1', pagina).pipe(
        map(p => ({ ...p, content: p.content.map(r => ({ codigo: String(r.codr), nombre: r.nombre })) })));
    }
    return this.asignacionService.usuarios(this.filtroPadre, pagina).pipe(
      map(p => ({ ...p, content: p.content.map(u => ({ codigo: u.login, nombre: u.nombre + ' (' + u.login + ')' })) })));
  }

  listarPadres(pagina: number = this.paginaPadres()) {
    this.consultarPadres(pagina).subscribe({
      next: (resultado) => {
        this.padres.set(resultado.content);
        this.paginaPadres.set(resultado.pagina);
        this.totalPaginasPadres.set(resultado.totalPaginas);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  irAPaginaPadres(pagina: number) {
    if (pagina < 0 || pagina >= this.totalPaginasPadres()) { return }
    this.listarPadres(pagina);
  }

  seleccionarPadre(padre: ItemPadre) {
    this.padreSeleccionado.set(padre);
    this.listarHijos(0);
  }

  listarHijos(pagina: number = this.paginaHijos()) {
    const padre = this.padreSeleccionado();
    if (!padre) { return }
    this.asignacionService.listar(this.tipo, padre.codigo, this.filtroHijo, this.asignadoFiltro, pagina).subscribe({
      next: (resultado) => {
        this.hijos.set(resultado.content);
        this.paginaHijos.set(resultado.pagina);
        this.totalPaginasHijos.set(resultado.totalPaginas);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  irAPaginaHijos(pagina: number) {
    if (pagina < 0 || pagina >= this.totalPaginasHijos()) { return }
    this.listarHijos(pagina);
  }

  alternar(hijo: ItemAsignado) {
    const padre = this.padreSeleccionado();
    if (!padre) { return }
    const asignar = !hijo.asignado;
    this.asignacionService.asignar(this.tipo, padre.codigo, hijo.codigo, asignar).subscribe({
      next: (mensaje) => {
        this.notificacion.exito(mensaje + ': ' + hijo.nombre);
        if (this.asignadoFiltro === 'T') {
          this.hijos.update(lista => lista.map(h => h.codigo === hijo.codigo ? { ...h, asignado: asignar } : h));
        } else {
          this.listarHijos();
        }
      },
      error: (err) => {
        this.notificacion.errorHttp(err);
        this.listarHijos();
      }
    });
  }
}
