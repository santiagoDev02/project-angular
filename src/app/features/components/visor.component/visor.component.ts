import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TextoService } from '../../../core/services/texto/texto.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Texto } from '../../../core/models/texto.interface';

@Component({
  selector: 'app-visor',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './visor.component.html',
  styleUrl: './visor.component.css'
})
export class VisorComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly textoService = inject(TextoService);
  private readonly notificacion = inject(NotificacionService);

  protected texto = signal<Texto | null>(null);
  protected urlDocumento = signal<SafeResourceUrl | null>(null);
  protected urlDescarga = signal<string>('');

  ngOnInit() {
    const codt = Number(this.route.snapshot.paramMap.get('codt'));
    this.textoService.getPorCodigo(codt).subscribe({
      next: (texto) => {
        this.texto.set(texto);
        const url = this.textoService.urlDocumento(codt);
        this.urlDescarga.set(url);
        this.urlDocumento.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  autores(texto: Texto): string {
    const nombres = texto.autores.map(a => [a.nombre, a.ap, a.am].filter(p => p).join(' '));
    return nombres.length ? nombres.join(', ') : 'Autor desconocido';
  }
}
