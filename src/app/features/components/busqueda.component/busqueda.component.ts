import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TextoService } from '../../../core/services/texto/texto.service';
import { AreaService } from '../../../core/services/area/area.service';
import { EditorialService } from '../../../core/services/editorial/editorial.service';
import { TipoService } from '../../../core/services/tipo/tipo.service';
import { NotificacionService } from '../../../core/services/notificacion/notificacion.service';
import { Texto } from '../../../core/models/texto.interface';
import { Area } from '../../../core/models/area.interface';
import { Editorial } from '../../../core/models/editorial.interface';
import { Tipo } from '../../../core/models/tipo.interface';

@Component({
  selector: 'app-busqueda',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './busqueda.component.html',
  styleUrl: './busqueda.component.css'
})
export class BusquedaComponent implements OnInit {
  private readonly textoService = inject(TextoService);
  private readonly areaService = inject(AreaService);
  private readonly editorialService = inject(EditorialService);
  private readonly tipoService = inject(TipoService);
  private readonly notificacion = inject(NotificacionService);

  titulo: string = '';
  autor: string = '';
  areaFiltro: number = 0;
  editorialFiltro: number = 0;
  tipoFiltro: number = 0;

  protected areas = signal<Area[]>([]);
  protected editoriales = signal<Editorial[]>([]);
  protected tipos = signal<Tipo[]>([]);

  protected resultados = signal<Texto[]>([]);
  protected paginaActual = signal(0);
  protected totalPaginas = signal(0);
  protected totalElementos = signal(0);
  protected paginas = computed(() => {
    const total = this.totalPaginas();
    const inicio = Math.max(0, Math.min(this.paginaActual() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  ngOnInit() {
    forkJoin({
      areas: this.areaService.activos(),
      editoriales: this.editorialService.activos(),
      tipos: this.tipoService.activos()
    }).subscribe({
      next: (catalogos) => {
        this.areas.set(catalogos.areas);
        this.editoriales.set(catalogos.editoriales);
        this.tipos.set(catalogos.tipos.filter(t => t.sw === 1));
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
    this.buscar();
  }

  buscar(pagina: number = 0) {
    this.textoService.buscarDigitales(this.titulo, this.autor, Number(this.editorialFiltro), Number(this.areaFiltro), Number(this.tipoFiltro), pagina).subscribe({
      next: (resultado) => {
        this.resultados.set(resultado.content);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
      },
      error: (err) => this.notificacion.errorHttp(err)
    });
  }

  limpiar() {
    this.titulo = '';
    this.autor = '';
    this.areaFiltro = 0;
    this.editorialFiltro = 0;
    this.tipoFiltro = 0;
    this.buscar();
  }

  irAPagina(pagina: number) {
    if (pagina < 0 || pagina >= this.totalPaginas()) { return }
    this.buscar(pagina);
  }

  autores(texto: Texto): string {
    const nombres = texto.autores.map(a => [a.nombre, a.ap, a.am].filter(p => p).join(' '));
    return nombres.length ? nombres.join(', ') : 'Autor desconocido';
  }

  tiposTexto(texto: Texto): string {
    return texto.tipos.map(t => t.tipo.nombre).join(', ');
  }
}
