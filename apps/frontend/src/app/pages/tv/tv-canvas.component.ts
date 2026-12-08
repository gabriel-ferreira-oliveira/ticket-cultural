import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  input,
  viewChild,
} from '@angular/core';
import type { TvQuadro } from '../../core/tv/tv-projecao';

@Component({
  selector: 'app-tv-canvas',
  standalone: true,
  template: `<canvas #canvas aria-hidden="true"></canvas>`,
  styleUrl: './tv-canvas.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TvCanvasComponent implements OnDestroy {
  readonly quadro = input.required<TvQuadro>();

  private readonly canvasRef =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    afterNextRender(() => {
      const canvas = this.canvasRef().nativeElement;
      this.resizeObserver = new ResizeObserver(() => this.desenhar());
      this.resizeObserver.observe(canvas);
      this.desenhar();
    });

    effect(() => {
      this.quadro();
      queueMicrotask(() => this.desenhar());
    });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  private desenhar(): void {
    const canvas = this.canvasRef().nativeElement;
    const contexto = canvas.getContext('2d');
    if (!contexto) return;

    const larguraCss = canvas.clientWidth || 1;
    const alturaCss = canvas.clientHeight || 1;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(larguraCss * dpr));
    canvas.height = Math.max(1, Math.round(alturaCss * dpr));

    contexto.setTransform(1, 0, 0, 1, 0, 0);
    contexto.fillStyle = '#0f1524';
    contexto.fillRect(0, 0, canvas.width, canvas.height);

    const quadro = this.quadro();
    const [vx, vy, vw, vh] = quadro.viewBox;
    const escalaX = canvas.width / vw;
    const escalaY = canvas.height / vh;
    contexto.setTransform(
      escalaX,
      0,
      0,
      escalaY,
      -vx * escalaX,
      -vy * escalaY,
    );

    for (const poligono of quadro.poligonos) {
      if (poligono.pontos.length < 3) continue;
      contexto.beginPath();
      contexto.moveTo(poligono.pontos[0].x, poligono.pontos[0].y);
      for (let indice = 1; indice < poligono.pontos.length; indice += 1) {
        contexto.lineTo(poligono.pontos[indice].x, poligono.pontos[indice].y);
      }
      contexto.closePath();
      contexto.fillStyle = poligono.fill;
      contexto.fill();
      if (poligono.stroke) {
        contexto.strokeStyle = poligono.stroke;
        contexto.lineWidth = poligono.strokeWidth ?? 1;
        contexto.stroke();
      }
    }

    for (const texto of quadro.textos) {
      contexto.fillStyle = texto.cor;
      contexto.font = `${texto.peso} ${texto.tamanho}px Inter, Arial, sans-serif`;
      contexto.textAlign = texto.ancora ?? 'start';
      contexto.textBaseline = 'middle';
      contexto.letterSpacing =
        texto.espacamento !== undefined ? `${texto.espacamento}px` : '0px';
      contexto.fillText(texto.texto, texto.x, texto.y);
    }

    for (const destaque of quadro.destaques) {
      contexto.beginPath();
      contexto.arc(
        destaque.centro.x,
        destaque.centro.y,
        destaque.raio,
        0,
        Math.PI * 2,
      );
      contexto.strokeStyle = '#fde68a';
      contexto.lineWidth = 3;
      contexto.stroke();

      const numero = destaque.assentoId.replace(/^[A-K]/, '');
      contexto.fillStyle = '#fbbf24';
      contexto.font = '700 13px Inter, Arial, sans-serif';
      contexto.textAlign = 'center';
      contexto.textBaseline = 'middle';
      contexto.letterSpacing = '0px';
      contexto.fillText(
        numero,
        destaque.centro.x,
        destaque.centro.y + Math.max(4, destaque.raio * 0.35),
      );
    }
  }
}
