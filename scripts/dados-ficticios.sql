-- Carga para desenvolvimento local. Não executar em produção.
-- Pré-requisitos: migrations aplicadas e backend iniciado uma vez para criar
-- os perfis e assentos. A senha dos usuários de teste é SenhaTeste@2026.
-- Todas as datas são relativas ao instante de execução (now() / current_date),
-- garantindo eventos passados, uma sessão aberta hoje e eventos futuros.
-- A carga não apaga dados. Se for executada novamente, interrompe com erro.
SET client_encoding TO 'UTF8';
BEGIN;

CREATE OR REPLACE FUNCTION pg_temp.cpf_ficticio(numero integer) RETURNS text
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  base text := lpad((710000000 + numero)::text, 9, '0');
  soma integer := 0;
  digito integer;
  i integer;
BEGIN
  FOR i IN 1..9 LOOP
    soma := soma + substring(base, i, 1)::integer * (11 - i);
  END LOOP;
  digito := (soma * 10) % 11;
  base := base || CASE WHEN digito = 10 THEN 0 ELSE digito END::text;
  soma := 0;
  FOR i IN 1..10 LOOP
    soma := soma + substring(base, i, 1)::integer * (12 - i);
  END LOOP;
  digito := (soma * 10) % 11;
  RETURN base || CASE WHEN digito = 10 THEN 0 ELSE digito END::text;
END $$;

DO $$
DECLARE
  senha_hash constant text := '$2b$10$4D80JPKoT9nagM9.oZQhbOvA20F2/2uqadjAcrxBMvUsxmsIiR2Ie';
  marcador constant text := '[CARGA FICTICIA TICKET CULTURAL V1]';
  assentos_livres uuid[];
  assento record;
  organizador_id uuid;
  evento_id uuid;
  evento_titulo text;
  evento_descricao text;
  evento_status text;
  evento_inicio timestamp;
  evento_fim timestamp;
  evento_antecedencia integer;
  evento_tolerancia integer;
  emissores_ids integer[] := ARRAY[]::integer[];
  espectadores_ids integer[] := ARRAY[]::integer[];
  espectadores_nomes text[] := ARRAY[]::text[];
  espectadores_cpfs text[] := ARRAY[]::text[];
  dependentes_ids integer[] := ARRAY[]::integer[];
  dependentes_nomes text[] := ARRAY[]::text[];
  pessoa_id integer;
  funcionario_id integer;
  emissor_id integer;
  espectador_id integer;
  dependente_id integer;
  ingresso_id integer;
  ingresso_dependente_id integer;
  numero_ingresso text;
  cpf text;
  nome text;
  email text;
  emitido_em_evento timestamp;
  total_espectadores integer;
  total_dependentes integer;
  dependentes_usados integer;
  indice_assento integer;
  idx_esp integer;
  offset_esp integer;
  total_ingressos integer := 0;
  total_ingressos_dep integer := 0;
  evento integer;
  i integer;
BEGIN
  IF EXISTS (SELECT 1 FROM eventos WHERE descricao LIKE marcador || '%')
     OR EXISTS (SELECT 1 FROM "Usuario" u WHERE u.email LIKE '%.carga-teste@example.test')
     OR EXISTS (SELECT 1 FROM espectador e WHERE e.email LIKE '%.carga-teste@example.test') THEN
    RAISE EXCEPTION 'A carga fictícia já existe ou há dados com o mesmo identificador. Nenhum dado foi inserido.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM perfis p WHERE p.id = 1 AND p.nome = 'Funcionário' AND p.ativo AND p."deletedAt" IS NULL)
     OR NOT EXISTS (SELECT 1 FROM perfis p WHERE p.id = 2 AND p.nome = 'Administrador' AND p.ativo AND p."deletedAt" IS NULL) THEN
    RAISE EXCEPTION 'Perfis padrão não encontrados. Inicie o backend para criar os perfis antes da carga.';
  END IF;
  SELECT o.id INTO organizador_id
  FROM organizadores o
  WHERE o.ativo AND o."deletedAt" IS NULL
  ORDER BY (lower(o.sigla) = 'secult') DESC, o."createdAt", o.id
  LIMIT 1;
  IF organizador_id IS NULL THEN
    RAISE EXCEPTION 'Nenhum organizador ativo encontrado. Cadastre ou ative um organizador antes da carga.';
  END IF;
  SELECT array_agg(a.id ORDER BY a.fila, a.numero) INTO assentos_livres
  FROM assentos a
  WHERE a.tipo = 'SIMPLES' AND a."deletedAt" IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM bloqueios_assento b
      WHERE b."assentoId" = a.id AND b.abrangencia = 'TODOS'
        AND b."desbloqueadoEm" IS NULL AND b."deletedAt" IS NULL
    );
  IF coalesce(array_length(assentos_livres, 1), 0) < 280 THEN
    RAISE EXCEPTION 'São necessários pelo menos 280 assentos simples disponíveis. Inicie o backend e confira os bloqueios.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM "Pessoa" p JOIN generate_series(1, 280) n
      ON regexp_replace(p.cpf, '[^0-9]', '', 'g') = pg_temp.cpf_ficticio(n)
  ) THEN
    RAISE EXCEPTION 'Um CPF da carga já existe no banco. Nenhum dado foi inserido.';
  END IF;

  -- 5 administradores e 15 funcionários adicionais aos já existentes.
  FOR i IN 1..20 LOOP
    cpf := pg_temp.cpf_ficticio(i);
    nome := CASE WHEN i <= 5 THEN 'Administrador Teste ' || lpad(i::text, 2, '0')
                 ELSE 'Funcionario Teste ' || lpad((i - 5)::text, 2, '0') END;
    email := CASE WHEN i <= 5 THEN 'admin' || lpad(i::text, 2, '0')
                  ELSE 'funcionario' || lpad((i - 5)::text, 2, '0') END || '.carga-teste@example.test';
    INSERT INTO "Pessoa" (nome, data_nascimento, cpf, cep, telefone, endereco, bairro)
    VALUES (
      nome,
      (current_date - ((22 + (i % 35)) * interval '1 year'))::date,
      cpf,
      '74003010',
      '62' || lpad(i::text, 9, '0'),
      'Praça Cívica',
      'Centro'
    )
    RETURNING id_pessoa INTO pessoa_id;
    INSERT INTO "Funcionario" (id_pessoa) VALUES (pessoa_id) RETURNING id_funcionario INTO funcionario_id;
    INSERT INTO "Usuario" (id_funcionario, senha_hash, id_perfil, email, "isSenhaTrocada", "isSenhaProvisoria")
    VALUES (funcionario_id, senha_hash, CASE WHEN i <= 5 THEN 2 ELSE 1 END, email, true, false)
    RETURNING id_usuario INTO emissor_id;
    emissores_ids := array_append(emissores_ids, emissor_id);
  END LOOP;

  -- Pool reutilizável de 260 espectadores e 65 dependentes (1 dependente a cada 4 titulares).
  FOR i IN 1..260 LOOP
    cpf := pg_temp.cpf_ficticio(i + 20);
    nome := 'Espectador Teste ' || lpad(i::text, 3, '0');
    email := 'espectador' || lpad(i::text, 3, '0') || '.carga-teste@example.test';
    INSERT INTO "Pessoa" (nome, data_nascimento, cpf, cep, telefone, endereco, bairro)
    VALUES (
      nome,
      (current_date - ((19 + (i % 40)) * interval '1 year'))::date,
      cpf,
      '74003010',
      '62' || lpad((i + 20)::text, 9, '0'),
      'Praça Cívica',
      'Centro'
    )
    RETURNING id_pessoa INTO pessoa_id;
    INSERT INTO espectador (id_pessoa, email, possui_deficiencia)
    VALUES (pessoa_id, email, false)
    RETURNING id_espectador INTO espectador_id;

    espectadores_ids := array_append(espectadores_ids, espectador_id);
    espectadores_nomes := array_append(espectadores_nomes, nome);
    espectadores_cpfs := array_append(espectadores_cpfs, cpf);

    IF i % 4 = 1 THEN
      INSERT INTO dependente (id_espectador, nome_completo, data_nascimento, grau_parentesco, possui_deficiencia)
      VALUES (
        espectador_id,
        'Dependente Teste ' || lpad(i::text, 3, '0'),
        (current_date - ((6 + (i % 8)) * interval '1 year'))::date,
        'Filho(a)',
        false
      )
      RETURNING id_dependente INTO dependente_id;
      dependentes_ids := array_append(dependentes_ids, dependente_id);
      dependentes_nomes := array_append(dependentes_nomes, 'Dependente Teste ' || lpad(i::text, 3, '0'));
    ELSE
      dependentes_ids := array_append(dependentes_ids, NULL::integer);
      dependentes_nomes := array_append(dependentes_nomes, NULL::text);
    END IF;
  END LOOP;

  -- 11 eventos dinâmicos relativos a now():
  -- 1..5: passados (Concluído, com ingressos emitidos na janela de cada sessão)
  -- 6: hoje (Não Iniciado, janela de emissão garantidamente ABERTA na hora da carga)
  -- 7..11: futuros (Não Iniciado, janela fechada para planejamento/bloqueios)
  FOR evento IN 1..11 LOOP
    evento_id := uuid_generate_v4();
    evento_antecedencia := CASE evento WHEN 5 THEN 1 ELSE 2 END;
    evento_tolerancia := CASE evento WHEN 9 THEN 20 ELSE 15 END;

    CASE evento
      WHEN 1 THEN
        evento_titulo := 'Quarta Cultural';
        evento_descricao := marcador || ' Apresentação cultural realizada há quatro semanas.';
        evento_status := 'Concluído';
        evento_inicio := date_trunc('day', now()) - interval '28 days' + interval '19 hours';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 150;
        total_dependentes := 30;
        offset_esp := 0;
      WHEN 2 THEN
        evento_titulo := 'Concerto Sinfônico de Abertura';
        evento_descricao := marcador || ' Concerto de música clássica com orquestra convidada.';
        evento_status := 'Concluído';
        evento_inicio := date_trunc('day', now()) - interval '21 days' + interval '20 hours';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 210;
        total_dependentes := 40;
        offset_esp := 35;
      WHEN 3 THEN
        evento_titulo := 'Mostra de Dança Contemporânea';
        evento_descricao := marcador || ' Espetáculo coreográfico regional.';
        evento_status := 'Concluído';
        evento_inicio := date_trunc('day', now()) - interval '14 days' + interval '19 hours 30 minutes';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 170;
        total_dependentes := 25;
        offset_esp := 70;
      WHEN 4 THEN
        evento_titulo := 'Quarta Cultural';
        evento_descricao := marcador || ' Edição semanal da Quarta Cultural na semana passada.';
        evento_status := 'Concluído';
        evento_inicio := date_trunc('day', now()) - interval '7 days' + interval '19 hours';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 190;
        total_dependentes := 35;
        offset_esp := 105;
      WHEN 5 THEN
        evento_titulo := 'Recital de Piano e Violoncelo';
        evento_descricao := marcador || ' Música de câmara em formato intimista.';
        evento_status := 'Concluído';
        evento_inicio := date_trunc('day', now()) - interval '2 days' + interval '19 hours';
        evento_fim := evento_inicio + interval '1 hour 30 minutes';
        total_espectadores := 120;
        total_dependentes := 20;
        offset_esp := 140;
      WHEN 6 THEN
        evento_titulo := 'Quarta Cultural — Sessão de Hoje';
        evento_descricao := marcador || ' Sessão com bilheteria aberta para testes de emissão ao vivo.';
        evento_status := 'Não Iniciado';
        evento_inicio := date_trunc('minute', now()) + interval '45 minutes';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 45;
        total_dependentes := 10;
        offset_esp := 180;
      WHEN 7 THEN
        evento_titulo := 'Noite de Teatro — Clássicos Goianos';
        evento_descricao := marcador || ' Peça teatral agendada para os próximos dias.';
        evento_status := 'Não Iniciado';
        evento_inicio := date_trunc('day', now()) + interval '2 days' + interval '19 hours 30 minutes';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 0;
        total_dependentes := 0;
        offset_esp := 0;
      WHEN 8 THEN
        evento_titulo := 'Quarta Cultural';
        evento_descricao := marcador || ' Próxima edição da Quarta Cultural.';
        evento_status := 'Não Iniciado';
        evento_inicio := date_trunc('day', now()) + interval '7 days' + interval '19 hours';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 0;
        total_dependentes := 0;
        offset_esp := 0;
      WHEN 9 THEN
        evento_titulo := 'Festival de Música Popular';
        evento_descricao := marcador || ' Encontro musical com atrações regionais.';
        evento_status := 'Não Iniciado';
        evento_inicio := date_trunc('day', now()) + interval '12 days' + interval '20 hours';
        evento_fim := evento_inicio + interval '2 hours 30 minutes';
        total_espectadores := 0;
        total_dependentes := 0;
        offset_esp := 0;
      WHEN 10 THEN
        evento_titulo := 'Quarta Cultural';
        evento_descricao := marcador || ' Edição futura da Quarta Cultural (teste de eventos homônimos).';
        evento_status := 'Não Iniciado';
        evento_inicio := date_trunc('day', now()) + interval '14 days' + interval '19 hours';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 0;
        total_dependentes := 0;
        offset_esp := 0;
      ELSE
        evento_titulo := 'Espetáculo Infantil de Férias';
        evento_descricao := marcador || ' Programação matinê voltada ao público infantil.';
        evento_status := 'Não Iniciado';
        evento_inicio := date_trunc('day', now()) + interval '21 days' + interval '16 hours';
        evento_fim := evento_inicio + interval '2 hours';
        total_espectadores := 0;
        total_dependentes := 0;
        offset_esp := 0;
    END CASE;

    INSERT INTO eventos (id, version, titulo, descricao, antecedencia_emissao_hora, tempo_tolerancia, status, data_horario_inicio, data_horario_fim, id_organizador)
    VALUES (evento_id, 1, evento_titulo, evento_descricao, evento_antecedencia, evento_tolerancia, evento_status, evento_inicio, evento_fim, organizador_id);

    indice_assento := 0;
    dependentes_usados := 0;

    FOR i IN 1..total_espectadores LOOP
      idx_esp := ((offset_esp + i - 1) % 260) + 1;
      espectador_id := espectadores_ids[idx_esp];
      nome := espectadores_nomes[idx_esp];
      cpf := espectadores_cpfs[idx_esp];
      emissor_id := emissores_ids[6 + ((i - 1) % 15)];

      emitido_em_evento := CASE
        WHEN evento = 6 THEN now() - ((1 + (i % 35)) * interval '1 minute')
        ELSE evento_inicio - ((5 + (i % 45)) * interval '1 minute')
      END;

      LOOP
        numero_ingresso := to_char(emitido_em_evento, 'YYYY') || '-' || lpad(nextval('ingressos_numero_seq')::text, 6, '0');
        EXIT WHEN NOT EXISTS (SELECT 1 FROM ingressos WHERE numero = numero_ingresso);
      END LOOP;

      INSERT INTO ingressos (version, evento_id, evento_titulo, evento_inicio, evento_fim, espectador_id,
        titular_nome, titular_cpf, numero, status, emitido_em, usuario_emissor_id)
      VALUES (1, evento_id::text, evento_titulo, evento_inicio, evento_fim, espectador_id,
        nome, cpf, numero_ingresso, 'VALIDO', emitido_em_evento, emissor_id)
      RETURNING id INTO ingresso_id;
      total_ingressos := total_ingressos + 1;

      indice_assento := indice_assento + 1;
      SELECT * INTO assento FROM assentos WHERE id = assentos_livres[indice_assento];
      INSERT INTO ingressos_assentos (version, ingresso_id, evento_id, assento_id, assento_identificacao, assento_tipo, status)
      VALUES (1, ingresso_id, evento_id::text, assento.id, assento.fila || assento.numero::text, assento.tipo, 'VALIDO');

      IF dependentes_ids[idx_esp] IS NOT NULL AND dependentes_usados < total_dependentes THEN
        dependentes_usados := dependentes_usados + 1;
        INSERT INTO ingressos_dependentes (version, ingresso_id, dependente_id, dependente_nome, grau_parentesco)
        VALUES (1, ingresso_id, dependentes_ids[idx_esp], dependentes_nomes[idx_esp], 'Filho(a)')
        RETURNING id INTO ingresso_dependente_id;

        indice_assento := indice_assento + 1;
        SELECT * INTO assento FROM assentos WHERE id = assentos_livres[indice_assento];
        INSERT INTO ingressos_assentos (version, ingresso_id, evento_id, assento_id, assento_identificacao, assento_tipo, ingresso_dependente_id, status)
        VALUES (1, ingresso_id, evento_id::text, assento.id, assento.fila || assento.numero::text, assento.tipo, ingresso_dependente_id, 'VALIDO');
        total_ingressos_dep := total_ingressos_dep + 1;
      END IF;
    END LOOP;
  END LOOP;

  RAISE NOTICE 'Carga concluída: 11 eventos dinâmicos (5 passados, 1 sessão aberta hoje, 5 futuros), % ingressos (% dependentes vinculados), 260 espectadores, 65 dependentes e 20 usuários.', total_ingressos, total_ingressos_dep;
END $$;

COMMIT;
