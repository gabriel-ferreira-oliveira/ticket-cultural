import { preencherBairro } from './preencher-bairro';
import { CepConsultaPort } from './ports/cep-consulta.port';

describe('preencherBairro', () => {
  it('consulta o CEP normalizado e devolve o bairro fornecido pelo serviço', async () => {
    const consultar = jest.fn().mockResolvedValue({ bairro: 'Centro' });
    const servico: CepConsultaPort = { consultar };
    await expect(preencherBairro('74000-000', servico)).resolves.toBe('Centro');
    expect(consultar).toHaveBeenCalledWith('74000000');
  });

  it('não consulta o serviço quando o CEP é inválido', async () => {
    const consultar = jest.fn().mockResolvedValue({ bairro: 'Centro' });
    await expect(preencherBairro('123', { consultar })).rejects.toThrow();
    expect(consultar).not.toHaveBeenCalled();
  });

  it('propaga falha do serviço de CEP', async () => {
    const consultar = jest.fn().mockRejectedValue(new Error('Indisponível'));
    await expect(preencherBairro('74000000', { consultar })).rejects.toThrow('Indisponível');
  });
});
