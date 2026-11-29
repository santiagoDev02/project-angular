import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Texto, TextoRequest } from '../../models/texto.interface';
import { Pagina } from '../../models/pagina.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TextoService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/textos`;

  buscar(filtro: string, code: number, coda: number, codtipo: number, estado: string, pagina: number): Observable<Pagina<Texto>> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('code', code)
      .set('coda', coda)
      .set('codtipo', codtipo)
      .set('estado', estado === 'T' ? '-1' : estado)
      .set('pagina', pagina);
    return this.http.get<Pagina<Texto>>(`${this.apiUrl}/buscar`, { params });
  }

  buscarDigitales(titulo: string, autor: string, code: number, coda: number, codtipo: number, pagina: number): Observable<Pagina<Texto>> {
    const params = new HttpParams()
      .set('titulo', titulo)
      .set('autor', autor)
      .set('code', code)
      .set('coda', coda)
      .set('codtipo', codtipo)
      .set('pagina', pagina);
    return this.http.get<Pagina<Texto>>(`${this.apiUrl}/digitales`, { params });
  }

  getPorCodigo(codt: number): Observable<Texto> {
    return this.http.get<Texto>(`${this.apiUrl}/${codt}`);
  }

  crear(datos: TextoRequest): Observable<Texto> {
    return this.http.post<Texto>(this.apiUrl, datos);
  }

  actualizar(codt: number, datos: TextoRequest): Observable<Texto> {
    return this.http.put<Texto>(`${this.apiUrl}/${codt}`, datos);
  }

  darDeBaja(codt: number): Observable<Texto> {
    return this.http.delete<Texto>(`${this.apiUrl}/${codt}`);
  }

  habilitar(codt: number): Observable<Texto> {
    return this.http.put<Texto>(`${this.apiUrl}/${codt}/habilitar`, {});
  }

  subirDocumento(codt: number, archivo: File): Observable<Texto> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<Texto>(`${this.apiUrl}/${codt}/documento`, formData);
  }

  urlDocumento(codt: number): string {
    return `${this.apiUrl}/${codt}/documento`;
  }
}
