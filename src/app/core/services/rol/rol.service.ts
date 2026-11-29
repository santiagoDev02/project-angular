import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { inject, Injectable } from '@angular/core';
import { Rol } from '../../models/rol.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class RolService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/roles`;

  obtenerMenusPorRol(rol: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${rol}/menus`);
  }

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<Rol>> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('estado', estado === 'T' ? '-1' : estado)
      .set('pagina', pagina);
    return this.http.get<Pagina<Rol>>(`${this.apiUrl}/buscar`, { params });
  }

  getPorCodigo(codigo: number): Observable<Rol> {
    return this.http.get<Rol>(`${this.apiUrl}/codigo/${codigo}`);
  }

  crear(datos: Partial<Rol>): Observable<Rol> {
    return this.http.post<Rol>(this.apiUrl, datos);
  }

  actualizar(codigo: number, datos: Partial<Rol>): Observable<Rol> {
    return this.http.put<Rol>(`${this.apiUrl}/${codigo}`, datos);
  }

  darDeBaja(codigo: number): Observable<Rol> {
    return this.http.delete<Rol>(`${this.apiUrl}/${codigo}`);
  }

  habilitar(codigo: number): Observable<Rol> {
    return this.http.put<Rol>(`${this.apiUrl}/${codigo}/habilitar`, {});
  }
}
