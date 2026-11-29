import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Menu } from '../../models/menu.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/menus`;

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<Menu>> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('estado', estado === 'T' ? '-1' : estado)
      .set('pagina', pagina);
    return this.http.get<Pagina<Menu>>(`${this.apiUrl}/buscar`, { params });
  }

  getPorCodigo(codigo: number): Observable<Menu> {
    return this.http.get<Menu>(`${this.apiUrl}/${codigo}`);
  }

  crear(datos: Partial<Menu>): Observable<Menu> {
    return this.http.post<Menu>(this.apiUrl, datos);
  }

  actualizar(codigo: number, datos: Partial<Menu>): Observable<Menu> {
    return this.http.put<Menu>(`${this.apiUrl}/${codigo}`, datos);
  }

  darDeBaja(codigo: number): Observable<Menu> {
    return this.http.delete<Menu>(`${this.apiUrl}/${codigo}`);
  }

  habilitar(codigo: number): Observable<Menu> {
    return this.http.put<Menu>(`${this.apiUrl}/${codigo}/habilitar`, {});
  }
}
