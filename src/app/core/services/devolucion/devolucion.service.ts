import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Devolucion } from '../../models/devolucion.interface';
import { DetallePrestamo, FiltroPrestamos } from '../../models/prestamo.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DevolucionService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/devoluciones`;

  buscar(filtro: FiltroPrestamos, pagina: number): Observable<Pagina<Devolucion>> {
    let params = new HttpParams()
      .set('estudiante', filtro.estudiante)
      .set('estado', filtro.estado === 'T' ? '-1' : filtro.estado)
      .set('pagina', pagina);
    if (filtro.fini) { params = params.set('fini', filtro.fini) }
    if (filtro.ffin) { params = params.set('ffin', filtro.ffin) }
    return this.http.get<Pagina<Devolucion>>(`${this.apiUrl}/buscar`, { params });
  }

  detalle(codd: number): Observable<DetallePrestamo[]> {
    return this.http.get<DetallePrestamo[]>(`${this.apiUrl}/${codd}/detalle`);
  }

  registrar(codp: number, ejemplares: number[]): Observable<Devolucion> {
    return this.http.post<Devolucion>(this.apiUrl, { codp, ejemplares });
  }

  anular(codd: number): Observable<Devolucion> {
    return this.http.delete<Devolucion>(`${this.apiUrl}/${codd}`);
  }
}
