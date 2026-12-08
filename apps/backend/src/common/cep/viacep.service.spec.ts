import { ViaCepService } from './viacep.service';

describe('ViaCepService', () => {
  afterEach(() => jest.restoreAllMocks());

  it('retorna logradouro e bairro ao consultar CEP formatado', async () => {
    const consulta = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ logradouro: 'Praça da Sé', bairro: 'Sé' }),
    } as Response);
    await expect(new ViaCepService().consultar('01001-000')).resolves.toEqual({
      endereco: 'Praça da Sé', bairro: 'Sé',
    });
    expect(consulta).toHaveBeenCalledWith('https://viacep.com.br/ws/01001000/json/', expect.any(Object));
  });

  it('recusa CEP inválido antes da consulta', async () => {
    const consulta = jest.spyOn(global, 'fetch');
    await expect(new ViaCepService().consultar('123')).rejects.toThrow();
    expect(consulta).not.toHaveBeenCalled();
  });

  it('rejeita CEP inexistente e erro de comunicação', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({ ok: true, json: async () => ({ erro: true }) } as Response)
      .mockRejectedValueOnce(new Error('rede'));
    await expect(new ViaCepService().consultar('99999999')).rejects.toThrow();
    await expect(new ViaCepService().consultar('01001000')).rejects.toThrow();
  });
});
