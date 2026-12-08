import { HttpStatus, Injectable } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import type {
  CriarDependenteInput,
  CriarEspectadorRapidoInput,
  DependenteResumo,
  EspectadorResumo,
} from '../../application/ports/espectador.port';

const LIMITE_DEPENDENTES = 4;

@Injectable()
export class DemoEspectadorStore {
  private readonly espectadores: EspectadorResumo[] = [
    {
      id: 1,
      nome: 'Maria Souza',
      cpf: '12345678901',
      dataNascimento: new Date('1990-05-10T00:00:00.000Z'),
      ativo: true,
      necessidade: null,
      dependentes: [
        {
          id: 1,
          nome: 'João Souza',
          dataNascimento: new Date('2015-03-12T00:00:00.000Z'),
          grauParentesco: 'Filho',
          necessidade: null,
        },
        {
          id: 2,
          nome: 'Ana Souza',
          dataNascimento: new Date('2017-08-20T00:00:00.000Z'),
          grauParentesco: 'Filha',
          necessidade: 'CADEIRANTE',
        },
      ],
    },
    {
      id: 2,
      nome: 'Carlos Lima',
      cpf: '98765432100',
      dataNascimento: new Date('1985-02-14T00:00:00.000Z'),
      ativo: true,
      necessidade: 'OBESIDADE',
      dependentes: [],
    },
  ];

  private proximoEspectadorId = 3;
  private proximoDependenteId = 3;

  buscarPorCpfOuNome(termo: string): EspectadorResumo[] {
    const texto = termo.trim().toLowerCase();
    if (!texto) {
      return this.espectadores.slice(0, 20);
    }

    const digitos = texto.replace(/\D/g, '');
    return this.espectadores
      .filter(
        (espectador) =>
          (digitos.length > 0 && espectador.cpf.includes(digitos)) ||
          espectador.nome.toLowerCase().includes(texto),
      )
      .slice(0, 20);
  }

  buscarPorId(id: number): EspectadorResumo | null {
    return this.espectadores.find((espectador) => espectador.id === id) ?? null;
  }

  criarRapido(dados: CriarEspectadorRapidoInput): EspectadorResumo {
    const cpf = dados.cpf.replace(/\D/g, '');
    if (this.espectadores.some((espectador) => espectador.cpf === cpf)) {
      throw new BusinessException(
        'Já existe um espectador com este CPF',
        'TICKET_SPECTATOR_INVALID',
        HttpStatus.CONFLICT,
        'cpf',
      );
    }

    const espectador: EspectadorResumo = {
      id: this.proximoEspectadorId++,
      nome: dados.nome.trim(),
      cpf,
      dataNascimento: dados.dataNascimento,
      ativo: true,
      necessidade: dados.necessidade ?? null,
      dependentes: [],
    };
    this.espectadores.push(espectador);
    return espectador;
  }

  adicionarDependente(
    espectadorId: number,
    dados: CriarDependenteInput,
  ): DependenteResumo {
    const espectador = this.buscarPorId(espectadorId);
    if (!espectador) {
      throw new BusinessException(
        'Espectador não encontrado',
        'TICKET_SPECTATOR_INVALID',
        HttpStatus.NOT_FOUND,
        'espectadorId',
      );
    }

    if (espectador.dependentes.length >= LIMITE_DEPENDENTES) {
      throw new BusinessException(
        'Cada titular pode possuir no máximo 4 dependentes',
        'TICKET_DEPENDENT_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'dependentes',
      );
    }

    if (!this.ehMenorDeIdade(dados.dataNascimento)) {
      throw new BusinessException(
        'Apenas menores de 18 anos podem ser cadastrados como dependentes',
        'TICKET_DEPENDENT_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'dataNascimento',
      );
    }

    const dependente: DependenteResumo = {
      id: this.proximoDependenteId++,
      nome: dados.nome.trim(),
      dataNascimento: dados.dataNascimento,
      grauParentesco: dados.grauParentesco.trim(),
      necessidade: dados.necessidade ?? null,
    };
    espectador.dependentes.push(dependente);
    return dependente;
  }

  private ehMenorDeIdade(dataNascimento: Date): boolean {
    const hoje = new Date();
    if (dataNascimento.getTime() > hoje.getTime()) {
      return false;
    }

    const dezoitoAnos = new Date(dataNascimento);
    dezoitoAnos.setFullYear(dezoitoAnos.getFullYear() + 18);
    return dezoitoAnos.getTime() > hoje.getTime();
  }
}
