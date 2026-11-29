import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ItemAsignado, UsuarioItem } from '../../models/asignacion.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

export type TipoAsignacion = 'procesos' | 'menus' | 'roles';

@Injectable({
  providedIn: 'root'
})
export class AsignacionService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/asignaciones`;

  private readonly rutas: Record<TipoAsignacion, { padre: string, hijo: string }> = {
    procesos: { padre: 'menus', hijo: 'procesos' },
    menus: { padre: 'roles', hijo: 'menus' },
    roles: { padre: 'usuarios', hijo: 'roles' }
  };

  usuarios(filtro: string, pagina: number): Observable<Pagina<UsuarioItem>> {
    const params = new HttpParams().set('filtro', filtro).set('pagina', pagina);
    return this.http.get<Pagina<UsuarioItem>>(`${this.apiUrl}/usuarios`, { params });
  }

  listar(tipo: TipoAsignacion, padre: string, filtro: string, asignado: string, pagina: number): Observable<Pagina<ItemAsignado>> {
    const ruta = this.rutas[tipo];
    const params = new HttpParams().set('filtro', filtro).set('asignado', asignado).set('pagina', pagina);
    return this.http.get<Pagina<ItemAsignado>>(`${this.apiUrl}/${ruta.padre}/${padre}/${ruta.hijo}`, { params });
  }

  asignar(tipo: TipoAsignacion, padre: string, hijo: string, asignado: boolean): Observable<string> {
    const ruta = this.rutas[tipo];
    return this.http.put<{ message: string }>(`${this.apiUrl}/${ruta.padre}/${padre}/${ruta.hijo}/${hijo}`, {}, { params: { asignado } }).pipe(
      map(response => response.message)
    );
  }
}
