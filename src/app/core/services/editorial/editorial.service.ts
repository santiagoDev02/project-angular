import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Editorial } from '../../models/editorial.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class EditorialService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/editoriales`;

  activos(): Observable<Editorial[]> {
    return this.http.get<Editorial[]>(`${this.apiUrl}/activos`);
  }

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<Editorial>> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('estado', estado === 'T' ? '-1' : estado)
      .set('pagina', pagina);
    return this.http.get<Pagina<Editorial>>(`${this.apiUrl}/buscar`, { params });
  }

  getPorCodigo(codigo: number): Observable<Editorial> {
    return this.http.get<Editorial>(`${this.apiUrl}/${codigo}`);
  }

  crear(datos: Partial<Editorial>): Observable<Editorial> {
    return this.http.post<Editorial>(this.apiUrl, datos);
  }

  actualizar(codigo: number, datos: Partial<Editorial>): Observable<Editorial> {
    return this.http.put<Editorial>(`${this.apiUrl}/${codigo}`, datos);
  }

  darDeBaja(codigo: number): Observable<Editorial> {
    return this.http.delete<Editorial>(`${this.apiUrl}/${codigo}`);
  }

  habilitar(codigo: number): Observable<Editorial> {
    return this.http.put<Editorial>(`${this.apiUrl}/${codigo}/habilitar`, {});
  }
}
