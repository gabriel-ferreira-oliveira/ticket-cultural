import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import type { ComprovanteIngressoDto } from '@repo/utils';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { IngressosService } from './ingressos.service';

@Component({
  selector: 'app-comprovante-page',
  standalone: true,
  imports: [ButtonComponent, DatePipe],
  templateUrl: './comprovante-page.component.html',
  styleUrl: './comprovante-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComprovantePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ingressosService = inject(IngressosService);

  readonly comprovante = signal<ComprovanteIngressoDto | null>(null);
  readonly erro = signal<string | null>(null);
  readonly carregando = signal(true);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.erro.set('Ingresso não informado');
      this.carregando.set(false);
      return;
    }

    this.ingressosService.comprovante(id).subscribe({
      next: (comprovante) => {
        this.comprovante.set(comprovante);
        this.carregando.set(false);
        if (this.route.snapshot.queryParamMap.get('imprimir') === '1') {
          setTimeout(() => this.imprimir(), 150);
        }
      },
      error: (erro: unknown) => {
        this.carregando.set(false);
        this.erro.set(this.mensagemErro(erro));
      },
    });
  }

  imprimir(): void {
    window.print();
  }

  voltar(): void {
    void this.router.navigate(['/ingressos']);
  }

  private mensagemErro(erro: unknown): string {
    if (erro instanceof HttpErrorResponse) {
      const body = erro.error as { message?: string } | null;
      return body?.message ?? 'Não foi possível carregar o comprovante';
    }
    return 'Não foi possível carregar o comprovante';
  }
}
