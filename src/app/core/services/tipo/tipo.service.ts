import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Tipo } from '../../models/tipo.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TipoService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/tipos`;

  activos(): Observable<Tipo[]> {
    return this.http.get<Tipo[]>(`${this.apiUrl}/activos`);
  }

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<Tipo>> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('estado', estado === 'T' ? '-1' : estado)
      .set('pagina', pagina);
    return this.http.get<Pagina<Tipo>>(`${this.apiUrl}/buscar`, { params });
  }

  getPorCodigo(codigo: number): Observable<Tipo> {
    return this.http.get<Tipo>(`${this.apiUrl}/${codigo}`);
  }

  crear(datos: Partial<Tipo>): Observable<Tipo> {
    return this.http.post<Tipo>(this.apiUrl, datos);
  }

  actualizar(codigo: number, datos: Partial<Tipo>): Observable<Tipo> {
    return this.http.put<Tipo>(`${this.apiUrl}/${codigo}`, datos);
  }

  darDeBaja(codigo: number): Observable<Tipo> {
    return this.http.delete<Tipo>(`${this.apiUrl}/${codigo}`);
  }

  habilitar(codigo: number): Observable<Tipo> {
    return this.http.put<Tipo>(`${this.apiUrl}/${codigo}/habilitar`, {});
  }
}
