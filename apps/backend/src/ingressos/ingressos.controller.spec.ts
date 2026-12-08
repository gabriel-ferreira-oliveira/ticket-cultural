import { HttpStatus } from '@nestjs/common';
import { OPERATION_KEY } from '../auth/permissions/operation.decorator';
import type { AuthenticatedUser } from '../common/crud/crud.types';
import { BusinessException } from '../common/exceptions/business.exception';
import type {
  ComprovanteIngressoDto,
  EventoResumoDto,
  IngressoDto,
} from '@repo/utils';
import { IngressosController } from './ingressos.controller';
import type { IngressosService } from './ingressos.service';

const USUARIO: AuthenticatedUser = {
  id: 99,
  email: 'operador@uec.br',
  nome: 'Operador',
};

const ingresso = {
  id: 1,
  numero: '2026-000001',
} as unknown as IngressoDto;

const comprovante = {
  numero: '2026-000001',
  viasImpressas: 2,
} as ComprovanteIngressoDto;

const evento = {
  id: 'evento-1',
  titulo: 'Concerto',
  inicio: '2026-12-08T20:00:00.000Z',
  fim: '2026-12-08T22:00:00.000Z',
  antecedenciaEmissaoHoras: 24,
  toleranciaEmissaoMinutos: 15,
  status: 'NAO_INICIADO',
  janelaEmissaoAberta: true,
} as EventoResumoDto;

describe('IngressosController', () => {
  let controller: IngressosController;
  let service: {
    emitir: jest.Mock;
    reimprimir: jest.Mock;
    cancelar: jest.Mock;
    trocar: jest.Mock;
    obterComprovante: jest.Mock;
    listarEventosDisponiveis: jest.Mock;
    obterEvento: jest.Mock;
  };

  beforeEach(() => {
    service = {
      emitir: jest.fn().mockResolvedValue(ingresso),
      reimprimir: jest.fn().mockResolvedValue(comprovante),
      cancelar: jest.fn().mockResolvedValue(ingresso),
      trocar: jest.fn().mockResolvedValue(ingresso),
      obterComprovante: jest.fn().mockResolvedValue(comprovante),
      listarEventosDisponiveis: jest.fn().mockResolvedValue([evento]),
      obterEvento: jest.fn().mockResolvedValue(evento),
    };
    controller = new IngressosController(
      service as unknown as IngressosService,
    );
  });

  it('exige as permissões corretas em cada rota', () => {
    const metadata = (nome: string): unknown =>
      Reflect.getMetadata(
        OPERATION_KEY,
        (IngressosController.prototype as unknown as Record<string, object>)[
          nome
        ],
      );

    expect(metadata('create')).toBe('ingressos:emitir');
    expect(metadata('reimprimir')).toBe('ingressos:reimprimir');
    expect(metadata('cancelar')).toBe('ingressos:cancelar');
    expect(metadata('trocarAssento')).toBe('ingressos:trocar-assento');
    expect(metadata('comprovante')).toBe('ingressos:read');
    expect(metadata('eventosDisponiveis')).toBe('ingressos:emitir');
    expect(metadata('evento')).toBe('ingressos:read');
    expect(metadata('findAll')).toBe('ingressos:read');
  });

  it('delega a emissão, a reimpressão, o cancelamento, a troca e o comprovante', async () => {
    const dto = {
      eventoId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
      espectadorId: 1,
      assentos: [{ assentoId: 'assento-a1' }],
    };

    await controller.create(dto, USUARIO);
    expect(service.emitir).toHaveBeenCalledWith(dto, USUARIO);

    const reimpressao = { motivo: 'PERDA_DANO' as const, version: 1 };
    await controller.reimprimir(1, reimpressao, USUARIO);
    expect(service.reimprimir).toHaveBeenCalledWith(1, reimpressao, USUARIO);

    const cancelamento = { motivo: 'Desistência', version: 1 };
    await controller.cancelar(1, cancelamento, USUARIO);
    expect(service.cancelar).toHaveBeenCalledWith(1, cancelamento, USUARIO);

    const troca = {
      assentos: [{ assentoId: 'assento-a2' }],
      version: 1,
    };
    await controller.trocarAssento(1, troca, USUARIO);
    expect(service.trocar).toHaveBeenCalledWith(1, troca, USUARIO);

    await controller.comprovante(1);
    expect(service.obterComprovante).toHaveBeenCalledWith(1);

    await controller.eventosDisponiveis();
    expect(service.listarEventosDisponiveis).toHaveBeenCalled();

    await controller.evento('evento-1');
    expect(service.obterEvento).toHaveBeenCalledWith('evento-1');
  });

  it('responde 405 para PATCH e DELETE genéricos', () => {
    for (const operacao of [
      () => controller.update(1, {}, USUARIO),
      () => controller.remove(1, undefined, USUARIO),
    ]) {
      let capturado: unknown;
      try {
        void operacao();
      } catch (erro) {
        capturado = erro;
      }
      expect(capturado).toBeInstanceOf(BusinessException);
      const excecao = capturado as BusinessException;
      expect(excecao.code).toBe('TICKET_WRITE_NOT_ALLOWED');
      expect(excecao.getStatus()).toBe(HttpStatus.METHOD_NOT_ALLOWED);
    }
  });
});
