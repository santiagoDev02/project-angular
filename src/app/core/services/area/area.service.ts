import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Area } from '../../models/area.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AreaService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/areas`;

  activos(): Observable<Area[]> {
    return this.http.get<Area[]>(`${this.apiUrl}/activos`);
  }

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<Area>> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('estado', estado === 'T' ? '-1' : estado)
      .set('pagina', pagina);
    return this.http.get<Pagina<Area>>(`${this.apiUrl}/buscar`, { params });
  }

  getPorCodigo(codigo: number): Observable<Area> {
    return this.http.get<Area>(`${this.apiUrl}/${codigo}`);
  }

  crear(datos: Partial<Area>): Observable<Area> {
    return this.http.post<Area>(this.apiUrl, datos);
  }

  actualizar(codigo: number, datos: Partial<Area>): Observable<Area> {
    return this.http.put<Area>(`${this.apiUrl}/${codigo}`, datos);
  }

  darDeBaja(codigo: number): Observable<Area> {
    return this.http.delete<Area>(`${this.apiUrl}/${codigo}`);
  }

  habilitar(codigo: number): Observable<Area> {
    return this.http.put<Area>(`${this.apiUrl}/${codigo}/habilitar`, {});
  }
}
