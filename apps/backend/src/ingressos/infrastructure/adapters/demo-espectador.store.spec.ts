import { BusinessException } from '../../../common/exceptions/business.exception';
import { DemoEspectadorStore } from './demo-espectador.store';

const anosAtras = (anos: number): Date => {
  const data = new Date();
  data.setFullYear(data.getFullYear() - anos);
  return data;
};

describe('DemoEspectadorStore', () => {
  let store: DemoEspectadorStore;

  beforeEach(() => {
    store = new DemoEspectadorStore();
  });

  it('busca por nome parcial e por CPF', () => {
    expect(store.buscarPorCpfOuNome('maria')).toHaveLength(1);
    expect(store.buscarPorCpfOuNome('123')).toHaveLength(1);
    expect(store.buscarPorCpfOuNome('98765432100')).toHaveLength(1);
    expect(store.buscarPorCpfOuNome('')).toHaveLength(2);
  });

  it('cria um espectador com id incremental e necessidade', () => {
    const criado = store.criarRapido({
      nome: 'Novo Espectador',
      cpf: '11122233344',
      dataNascimento: anosAtras(30),
      telefone: '62999990000',
      cep: '74000-000',
      endereco: 'Rua A, 1',
      bairro: 'Centro',
      necessidade: 'OBESIDADE',
    });

    expect(criado).toMatchObject({
      id: 3,
      nome: 'Novo Espectador',
      cpf: '11122233344',
      ativo: true,
      necessidade: 'OBESIDADE',
      dependentes: [],
    });
    expect(store.buscarPorId(3)).toMatchObject({ nome: 'Novo Espectador' });
  });

  it('impede CPF duplicado', () => {
    expect(() =>
      store.criarRapido({
        nome: 'Duplicada',
        cpf: '12345678901',
        dataNascimento: anosAtras(30),
        telefone: '62999990000',
        cep: '74000-000',
        endereco: 'Rua A, 1',
        bairro: 'Centro',
      }),
    ).toThrow(BusinessException);
  });

  it('adiciona dependente menor de 18 anos', () => {
    const dependente = store.adicionarDependente(1, {
      nome: 'Pedro Souza',
      dataNascimento: anosAtras(10),
      grauParentesco: 'Filho',
      necessidade: 'CADEIRANTE',
    });

    expect(dependente).toMatchObject({
      nome: 'Pedro Souza',
      grauParentesco: 'Filho',
      necessidade: 'CADEIRANTE',
    });
    expect(store.buscarPorId(1)?.dependentes).toHaveLength(3);
  });

  it('rejeita dependente maior de 18 anos e data futura', () => {
    expect(() =>
      store.adicionarDependente(1, {
        nome: 'Adulto',
        dataNascimento: anosAtras(20),
        grauParentesco: 'Irmão',
      }),
    ).toThrow(BusinessException);

    expect(() =>
      store.adicionarDependente(1, {
        nome: 'Futuro',
        dataNascimento: new Date(Date.now() + 86_400_000),
        grauParentesco: 'Filho',
      }),
    ).toThrow(BusinessException);
  });

  it('respeita o limite de 4 dependentes', () => {
    store.adicionarDependente(1, {
      nome: 'Terceiro',
      dataNascimento: anosAtras(8),
      grauParentesco: 'Filho',
    });
    store.adicionarDependente(1, {
      nome: 'Quarto',
      dataNascimento: anosAtras(7),
      grauParentesco: 'Filho',
    });

    expect(() =>
      store.adicionarDependente(1, {
        nome: 'Quinto',
        dataNascimento: anosAtras(6),
        grauParentesco: 'Filho',
      }),
    ).toThrow(BusinessException);
  });

  it('rejeita dependente para titular inexistente', () => {
    expect(() =>
      store.adicionarDependente(999, {
        nome: 'Sem titular',
        dataNascimento: anosAtras(8),
        grauParentesco: 'Filho',
      }),
    ).toThrow(BusinessException);
  });
});
