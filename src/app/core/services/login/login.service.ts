import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Data } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
@Injectable({
  providedIn: 'root',
})
export class LoginService {

  private readonly http = inject(HttpClient);

  private readonly urlApi = environment.apiUrl;

  private readonly ruta = '/auth/login';

  getLogin(xlogin: string, xpass: string): Observable<Data> {
    const body = {
      username: xlogin,
      password: xpass,
    };
    const httpOptions = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
    };
    return this.http.post<Data>(this.urlApi + this.ruta, body, httpOptions);
  }

  setCurrentLocal(sessionName: string, data: string): void {
    localStorage.setItem(sessionName, JSON.stringify(data));
  }

  getToken(): string {
    const session = this.getCurrentLocal<any>('currentUser');
    return session?.jwt ?? '';
  }

  getCurrentLocal<T = any>(sessionName: string): T | null {
    const data = localStorage.getItem(sessionName);
    return data ? (JSON.parse(data) as T) : null;
  }
}
