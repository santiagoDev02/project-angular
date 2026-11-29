import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Perfil } from '../../models/perfil.interface';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/usuarios`;

  asignarAcceso(codper: number, username: string, password: string): Observable<string> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/persona/${codper}`, { username, password }).pipe(
      map(response => response.message)
    );
  }

  modificarPassword(login: string, password: string): Observable<string> {
    return this.http.put<{ message: string }>(`${this.apiUrl}/${login}/password`, { password }).pipe(
      map(response => response.message)
    );
  }

  perfil(): Observable<Perfil> {
    return this.http.get<Perfil>(`${this.apiUrl}/perfil`);
  }
}
