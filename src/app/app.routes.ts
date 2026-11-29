import { Routes } from '@angular/router';
import { LoginComponent } from './features/components/login.component/login.component';
import { PersonaComponent } from './features/components/persona.component/persona.component';
import { RolComponent } from './features/components/rol.component/rol.component';
import { UsuarioComponent } from './features/components/usuario.component/usuario.component';
import { AreaComponent } from './features/components/area.component/area.component';
import { EditorialComponent } from './features/components/editorial.component/editorial.component';
import { TipoComponent } from './features/components/tipo.component/tipo.component';
import { AutorComponent } from './features/components/autor.component/autor.component';
import { TextoComponent } from './features/components/texto.component/texto.component';
import { EjemplarComponent } from './features/components/ejemplar.component/ejemplar.component';
import { PrestamoComponent } from './features/components/prestamo.component/prestamo.component';
import { DevolucionComponent } from './features/components/devolucion.component/devolucion.component';
import { AnularDevolucionComponent } from './features/components/anular-devolucion.component/anular-devolucion.component';
import { MenuComponent } from './features/components/menu.component/menu.component';
import { AsignacionComponent } from './features/components/asignacion.component/asignacion.component';
import { BusquedaComponent } from './features/components/busqueda.component/busqueda.component';
import { VisorComponent } from './features/components/visor.component/visor.component';
import { MainLayout } from './layout/main-layout/main-layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: 'personas', component: PersonaComponent },
      { path: 'roles', component: RolComponent },
      { path: 'menus', component: MenuComponent },
      { path: 'usuarios', component: UsuarioComponent },
      { path: 'areas', component: AreaComponent },
      { path: 'editoriales', component: EditorialComponent },
      { path: 'tipos', component: TipoComponent },
      { path: 'autores', component: AutorComponent },
      { path: 'textos', component: TextoComponent },
      { path: 'ejemplares', component: EjemplarComponent },
      { path: 'prestamos', component: PrestamoComponent },
      { path: 'devoluciones', component: DevolucionComponent },
      { path: 'anular-devoluciones', component: AnularDevolucionComponent },
      { path: 'asignar-procesos', component: AsignacionComponent, data: { tipo: 'procesos' } },
      { path: 'asignar-menus', component: AsignacionComponent, data: { tipo: 'menus' } },
      { path: 'asignar-roles', component: AsignacionComponent, data: { tipo: 'roles' } },
      { path: 'busqueda', component: BusquedaComponent },
      { path: 'busqueda/:codt', component: VisorComponent },
      { path: '', redirectTo: 'busqueda', pathMatch: 'full' }
    ]
  }
];
