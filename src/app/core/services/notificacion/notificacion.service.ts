import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

export interface Notificacion {
  id: number;
  tipo: 'exito' | 'error';
  mensaje: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificacionService {
  private siguienteId = 0;
  readonly notificaciones = signal<Notificacion[]>([]);

  exito(mensaje: string) {
    this.mostrar('exito', mensaje);
  }

  error(mensaje: string) {
    this.mostrar('error', mensaje);
  }

  errorHttp(err: HttpErrorResponse, prefijo: string = '') {
    this.error(prefijo + this.mensajeDelBackend(err));
  }

  cerrar(id: number) {
    this.notificaciones.update(lista => lista.filter(n => n.id !== id));
  }

  private mostrar(tipo: Notificacion['tipo'], mensaje: string) {
    const id = this.siguienteId++;
    this.notificaciones.update(lista => [...lista, { id, tipo, mensaje }]);
    setTimeout(() => this.cerrar(id), tipo === 'error' ? 6000 : 4000);
  }

  private mensajeDelBackend(err: HttpErrorResponse): string {
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor.';
    }
    return err.error?.message || 'Ocurrió un error inesperado (' + err.status + ').';
  }
}
