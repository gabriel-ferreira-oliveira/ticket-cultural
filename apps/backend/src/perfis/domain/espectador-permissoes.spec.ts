import { perfilPode } from './matriz-permissoes-rf007';

describe('permissões de espectador', () => {
  it('permite ao funcionário cadastrar, editar e buscar, mas não listar ou desabilitar', () => {
    for (const permissao of ['espectadores:cadastrar', 'espectadores:editar', 'espectadores:buscar'] as const) {
      expect(perfilPode(1, permissao)).toBe(true);
    }
    expect(perfilPode(1, 'espectadores:listar')).toBe(false);
    expect(perfilPode(1, 'espectadores:desabilitar')).toBe(false);
  });

  it('permite ao administrador listar e desabilitar', () => {
    expect(perfilPode(2, 'espectadores:listar')).toBe(true);
    expect(perfilPode(2, 'espectadores:desabilitar')).toBe(true);
  });
});
