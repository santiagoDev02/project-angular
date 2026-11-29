import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Autor } from '../../models/autor.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AutorService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/autores`;

  activos(): Observable<Autor[]> {
    return this.http.get<Autor[]>(`${this.apiUrl}/activos`);
  }

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<Autor>> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('estado', estado === 'T' ? '-1' : estado)
      .set('pagina', pagina);
    return this.http.get<Pagina<Autor>>(`${this.apiUrl}/buscar`, { params });
  }

  getPorCodigo(codigo: number): Observable<Autor> {
    return this.http.get<Autor>(`${this.apiUrl}/${codigo}`);
  }

  crear(datos: Partial<Autor>): Observable<Autor> {
    return this.http.post<Autor>(this.apiUrl, datos);
  }

  actualizar(codigo: number, datos: Partial<Autor>): Observable<Autor> {
    return this.http.put<Autor>(`${this.apiUrl}/${codigo}`, datos);
  }

  darDeBaja(codigo: number): Observable<Autor> {
    return this.http.delete<Autor>(`${this.apiUrl}/${codigo}`);
  }

  habilitar(codigo: number): Observable<Autor> {
    return this.http.put<Autor>(`${this.apiUrl}/${codigo}/habilitar`, {});
  }
}
