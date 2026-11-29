import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { PaginaPersonas, Persona } from '../../models/persona.interface';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PersonaService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/personas`;

  private versionFotos = Date.now();

  obtenerPersonas(): Observable<Persona[]> {
    return this.http.get<Persona[]>(this.apiUrl);
  }

  buscarPersonas(filtro: string, tipo: string, estado: string, pagina: number): Observable<PaginaPersonas> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('tipo', tipo)
      .set('estado', estado === 'T' ? '-1' : estado)
      .set('pagina', pagina);
    return this.http.get<PaginaPersonas>(`${this.apiUrl}/buscar`, { params });
  }

  getPersonaByCodper(codper: number): Observable<Persona> {
    return this.http.get<Persona>(`${this.apiUrl}/${codper}`);
  }

  crearPersona(persona: any): Observable<Persona> {
    return this.http.post<Persona>(this.apiUrl, persona);
  }

  actualizarPersona(codper: number, persona: any): Observable<Persona> {
    return this.http.put<Persona>(`${this.apiUrl}/${codper}`, persona);
  }

  darDeBajaPersona(codper: number): Observable<Persona> {
    return this.http.delete<Persona>(`${this.apiUrl}/${codper}`);
  }

  habilitarPersona(codper: number): Observable<Persona> {
    return this.http.put<Persona>(`${this.apiUrl}/${codper}/habilitar`, {});
  }

  subirFoto(codper: number, archivo: File): Observable<Persona> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<Persona>(`${this.apiUrl}/${codper}/foto`, formData).pipe(
      tap(() => this.versionFotos = Date.now())
    );
  }

  urlFoto(foto: string | null | undefined): string {
    if (!foto || foto === 'default.jpg') {
      return 'assets/usuario.png';
    }
    return `${this.apiUrl}/foto/${foto}?v=${this.versionFotos}`;
  }
}
