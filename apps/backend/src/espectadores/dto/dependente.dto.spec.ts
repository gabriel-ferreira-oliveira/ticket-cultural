import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CriarDependenteDto } from './dependente.dto';
import { CriarEspectadorDto } from './espectador.dto';

describe('DTO de dependente', () => {
  const dependente = {
    nomeCompleto: 'Maria',
    dataNascimento: '2020-01-01',
    grauParentesco: 'Filha',
    possuiDeficiencia: false,
  };

  it('aceita cadastro válido com dependente na validação HTTP', async () => {
    const dto = plainToInstance(CriarEspectadorDto, {
      nome: 'Mauricio',
      cpf: '12345678909',
      dataNascimento: '2001-05-12',
      telefone: '6299585563',
      email: 'mauricio@example.com',
      sexo: 'Masculino',
      cep: '01001000',
      endereco: 'Praça da Sé',
      bairro: 'Sé',
      possuiDeficiencia: false,
      dependentes: [{ ...dependente, possuiDeficiencia: true, tipoDeficienciaId: 1 }],
    });
    expect(await validate(dto, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);
  });

  it('rejeita idPessoa enviado pelo cliente', async () => {
    const dto = plainToInstance(CriarEspectadorDto, { idPessoa: 1 });
    const erros = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
    expect(erros.some((erro) => erro.property === 'idPessoa')).toBe(true);
  });

  it('rejeita CPF enviado indevidamente', async () => {
    const dto = plainToInstance(CriarDependenteDto, {
      ...dependente,
      cpf: '52998224725',
    });
    const erros = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(erros.some((erro) => erro.property === 'cpf')).toBe(true);
  });

  it('rejeita mais de quatro dependentes no cadastro do titular', async () => {
    const dto = plainToInstance(CriarEspectadorDto, {
      nome: 'Ana',
      cpf: '52998224725',
      email: 'ana@example.com',
      dataNascimento: '1990-01-01',
      telefone: '62999999999',
      cep: '74000000',
      dependentes: Array.from({ length: 5 }, () => dependente),
    });
    const erros = await validate(dto);
    expect(
      erros.some(
        (erro) =>
          erro.property === 'dependentes' && erro.constraints?.arrayMaxSize,
      ),
    ).toBe(true);
  });
});
