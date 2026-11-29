import { Component, input, output } from '@angular/core';

export interface Confirmacion {
  mensaje: string;
  accion: () => void;
}

@Component({
  selector: 'app-confirmacion',
  templateUrl: './confirmacion.component.html',
  styleUrl: './confirmacion.component.css'
})
export class ConfirmacionComponent {
  readonly mensaje = input.required<string>();
  readonly aceptar = output<void>();
  readonly cancelar = output<void>();
}
