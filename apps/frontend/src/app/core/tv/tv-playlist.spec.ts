import { describe, expect, it } from 'vitest';
import {
  assinaturaSelecao,
  descreverSelecao,
  ladoDoAssento,
  playlistPara,
  proximaVista,
  vistaEhPerspectiva,
} from './tv-playlist';

describe('playlist da TV', () => {
  it('usa as três vistas de perspectiva para um assento', () => {
    expect(playlistPara(['D6'])).toEqual([
      'mapa_2d',
      'da_poltrona',
      'de_tras',
    ]);
  });

  it('usa as cinco vistas ambientes para zero ou vários assentos', () => {
    expect(playlistPara([])).toEqual([
      'mapa_2d',
      'isometrica',
      'do_palco',
      'lateral',
      'da_plateia',
    ]);
    expect(playlistPara(['G18', 'G19', 'G20'])).toEqual([
      'mapa_2d',
      'isometrica',
      'do_palco',
      'lateral',
      'da_plateia',
    ]);
  });

  it('recomeça no Mapa 2D quando a vista atual não pertence à nova playlist', () => {
    expect(proximaVista(playlistPara([]), 'da_poltrona')).toBe('mapa_2d');
    expect(proximaVista(playlistPara(['D6']), 'isometrica')).toBe('mapa_2d');
  });

  it('avança e volta ao início', () => {
    const playlist = playlistPara(['D6']);
    expect(proximaVista(playlist, 'mapa_2d')).toBe('da_poltrona');
    expect(proximaVista(playlist, 'de_tras')).toBe('mapa_2d');
  });

  it('identifica a perspectiva', () => {
    expect(vistaEhPerspectiva('da_poltrona')).toBe(true);
    expect(vistaEhPerspectiva('de_tras')).toBe(true);
    expect(vistaEhPerspectiva('mapa_2d')).toBe(false);
  });

  it('assina a seleção de forma estável', () => {
    expect(assinaturaSelecao(['G20', 'G18', 'G19'])).toBe('G18|G19|G20');
    expect(assinaturaSelecao(['G18', 'G19', 'G20'])).toBe('G18|G19|G20');
    expect(assinaturaSelecao([])).toBe('');
  });

  it('calcula o lado pela posição y, não pelo nome do bloco', () => {
    expect(ladoDoAssento(746)).toBe('lado esquerdo');
    expect(ladoDoAssento(450)).toBe('centro');
    expect(ladoDoAssento(174)).toBe('lado direito');
  });

  it('descreve um assento e um grupo consecutivo', () => {
    expect(descreverSelecao(['D6'])).toBe('Fileira D · assento 6');
    expect(descreverSelecao(['G18', 'G19', 'G20'])).toBe(
      'Fileira G · assentos 18 a 20',
    );
    expect(descreverSelecao(['G18', 'G20'])).toBe(
      'Fileira G · assentos 18 e 20',
    );
    expect(descreverSelecao(['D6', 'G18'])).toBe('Assentos D6 e G18');
    expect(descreverSelecao([])).toBe('Nenhum assento em seleção');
  });
});
