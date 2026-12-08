import { BadGatewayException, BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

export interface EnderecoCep {
  endereco: string;
  bairro: string;
}

@Injectable()
export class ViaCepService {
  async consultar(valor: string): Promise<EnderecoCep> {
    const cep = valor.replace('-', '');
    if (!/^\d{8}$/.test(cep)) throw new BadRequestException('CEP inválido');
    let response: Response;
    try {
      response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new BadGatewayException('Serviço de CEP indisponível');
    }
    if (!response.ok) throw new BadGatewayException('Serviço de CEP indisponível');
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new BadGatewayException('Resposta inválida do serviço de CEP');
    }
    if (typeof body !== 'object' || body === null) {
      throw new BadGatewayException('Resposta inválida do serviço de CEP');
    }
    const dados = body as Record<string, unknown>;
    if (dados.erro === true) throw new NotFoundException('CEP não encontrado');
    if (typeof dados.logradouro !== 'string' || typeof dados.bairro !== 'string') {
      throw new BadGatewayException('Resposta inválida do serviço de CEP');
    }
    return { endereco: dados.logradouro, bairro: dados.bairro };
  }
}
