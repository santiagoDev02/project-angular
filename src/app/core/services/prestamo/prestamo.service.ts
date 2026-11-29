import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DetallePrestamo, Estudiante, FiltroPrestamos, Prestamo, PrestamoRequest } from '../../models/prestamo.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PrestamoService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/prestamos`;

  buscar(filtro: FiltroPrestamos, pagina: number): Observable<Pagina<Prestamo>> {
    let params = new HttpParams()
      .set('estudiante', filtro.estudiante)
      .set('estado', filtro.estado === 'T' ? '-1' : filtro.estado)
      .set('situacion', filtro.situacion ?? 'T')
      .set('pagina', pagina);
    if (filtro.fini) { params = params.set('fini', filtro.fini) }
    if (filtro.ffin) { params = params.set('ffin', filtro.ffin) }
    if (filtro.codinv) { params = params.set('codinv', filtro.codinv) }
    return this.http.get<Pagina<Prestamo>>(`${this.apiUrl}/buscar`, { params });
  }

  getPorCodigo(codp: number): Observable<Prestamo> {
    return this.http.get<Prestamo>(`${this.apiUrl}/${codp}`);
  }

  detalle(codp: number): Observable<DetallePrestamo[]> {
    return this.http.get<DetallePrestamo[]>(`${this.apiUrl}/${codp}/detalle`);
  }

  estudiantes(filtro: string = ''): Observable<Estudiante[]> {
    return this.http.get<Estudiante[]>(`${this.apiUrl}/estudiantes`, { params: { filtro } });
  }

  crear(datos: PrestamoRequest): Observable<Prestamo> {
    return this.http.post<Prestamo>(this.apiUrl, datos);
  }

  darDeBaja(codp: number): Observable<Prestamo> {
    return this.http.delete<Prestamo>(`${this.apiUrl}/${codp}`);
  }

   misPrestamos(): Observable<Prestamo[]> {
    return this.http.get<Prestamo[]>(`${this.apiUrl}/mis-prestamos`);
  }
}
