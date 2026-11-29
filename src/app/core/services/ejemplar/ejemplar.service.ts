import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Ejemplar, EjemplarLibre } from '../../models/ejemplar.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class EjemplarService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/ejemplares`;

  buscarPorTexto(codt: number, estado: string, pagina: number): Observable<Pagina<Ejemplar>> {
    const params = new HttpParams().set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Ejemplar>>(`${this.apiUrl}/texto/${codt}`, { params });
  }

  buscarLibres(filtro: string = ''): Observable<EjemplarLibre[]> {
    return this.http.get<EjemplarLibre[]>(`${this.apiUrl}/libres`, { params: { filtro } });
  }

  crear(codinv: number, codt: number): Observable<Ejemplar> {
    return this.http.post<Ejemplar>(this.apiUrl, { codinv, codt });
  }

  cambiarCodigo(anterior: number, nuevo: number): Observable<Ejemplar> {
    return this.http.put<Ejemplar>(`${this.apiUrl}/${anterior}`, {}, { params: { nuevo } });
  }

  darDeBaja(codinv: number): Observable<Ejemplar> {
    return this.http.delete<Ejemplar>(`${this.apiUrl}/${codinv}`);
  }

  habilitar(codinv: number): Observable<Ejemplar> {
    return this.http.put<Ejemplar>(`${this.apiUrl}/${codinv}/habilitar`, {});
  }
}
