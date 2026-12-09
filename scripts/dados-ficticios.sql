-- Carga para desenvolvimento local. Não executar em produção.
-- Pré-requisitos: migrations aplicadas e backend iniciado uma vez para criar
-- os perfis e assentos. A senha dos usuários de teste é SenhaTeste@2026.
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
  evento_inicio timestamp;
  evento_fim timestamp;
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
  total_espectadores integer;
  total_dependentes integer;
  indice_assento integer;
  indice_global integer := 0;
  evento integer;
  i integer;
BEGIN
  IF EXISTS (SELECT 1 FROM eventos WHERE descricao = marcador)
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
    SELECT 1 FROM "Pessoa" p JOIN generate_series(1, 590) n
      ON regexp_replace(p.cpf, '[^0-9]', '', 'g') = pg_temp.cpf_ficticio(n)
  ) THEN
    RAISE EXCEPTION 'Um CPF da carga já existe no banco. Nenhum dado foi inserido.';
  END IF;

  -- Cinco administradores e quinze funcionários, adicionais aos já existentes.
  FOR i IN 1..20 LOOP
    cpf := pg_temp.cpf_ficticio(i);
    nome := CASE WHEN i <= 5 THEN 'Administrador Teste ' || lpad(i::text, 2, '0')
                 ELSE 'Funcionario Teste ' || lpad((i - 5)::text, 2, '0') END;
    email := CASE WHEN i <= 5 THEN 'admin' || lpad(i::text, 2, '0')
                  ELSE 'funcionario' || lpad((i - 5)::text, 2, '0') END || '.carga-teste@example.test';
    INSERT INTO "Pessoa" (nome, data_nascimento, cpf, cep, telefone, endereco, bairro)
    VALUES (nome, DATE '1990-01-15', cpf, '01001000', '62' || lpad(i::text, 9, '0'), 'Praça da Sé', 'Sé')
    RETURNING id_pessoa INTO pessoa_id;
    INSERT INTO "Funcionario" (id_pessoa) VALUES (pessoa_id) RETURNING id_funcionario INTO funcionario_id;
    INSERT INTO "Usuario" (id_funcionario, senha_hash, id_perfil, email, "isSenhaTrocada", "isSenhaProvisoria")
    VALUES (funcionario_id, senha_hash, CASE WHEN i <= 5 THEN 2 ELSE 1 END, email, true, false)
    RETURNING id_usuario INTO emissor_id;
  END LOOP;

  -- Um ingresso agrupa o titular e, quando houver, um dependente.
  FOR evento IN 1..3 LOOP
    evento_id := uuid_generate_v4();
    evento_titulo := CASE evento WHEN 1 THEN 'Concerto de Cordas - Teste'
                                WHEN 2 THEN 'Noite de Teatro - Teste'
                                ELSE 'Dança e Cultura - Teste' END;
    evento_inicio := date_trunc('day', now()) + ((1 + (evento - 1) * 7) * interval '1 day') + interval '19 hours';
    evento_fim := evento_inicio + interval '2 hours';
    total_espectadores := CASE evento WHEN 1 THEN 200 WHEN 2 THEN 280 ELSE 90 END;
    total_dependentes := CASE evento WHEN 1 THEN 50 WHEN 2 THEN 0 ELSE 20 END;
    indice_assento := 0;
    INSERT INTO eventos (id, version, titulo, descricao, antecedencia_emissao_hora, tempo_tolerancia, status, data_horario_inicio, data_horario_fim, id_organizador)
    VALUES (evento_id, 1, evento_titulo, marcador, 400, 30, 'Não Iniciado', evento_inicio, evento_fim, organizador_id);

    FOR i IN 1..total_espectadores LOOP
      indice_global := indice_global + 1;
      cpf := pg_temp.cpf_ficticio(indice_global + 20);
      nome := 'Espectador Teste ' || lpad(indice_global::text, 3, '0');
      email := 'espectador' || lpad(indice_global::text, 3, '0') || '.carga-teste@example.test';
      INSERT INTO "Pessoa" (nome, data_nascimento, cpf, cep, telefone, endereco, bairro)
      VALUES (nome, DATE '1995-05-12', cpf, '01001000', '62' || lpad((indice_global + 20)::text, 9, '0'), 'Praça da Sé', 'Sé')
      RETURNING id_pessoa INTO pessoa_id;
      INSERT INTO espectador (id_pessoa, email, possui_deficiencia)
      VALUES (pessoa_id, email, false) RETURNING id_espectador INTO espectador_id;

      LOOP
        numero_ingresso := to_char(now(), 'YYYY') || '-' || lpad(nextval('ingressos_numero_seq')::text, 6, '0');
        EXIT WHEN NOT EXISTS (SELECT 1 FROM ingressos WHERE numero = numero_ingresso);
      END LOOP;
      INSERT INTO ingressos (version, evento_id, evento_titulo, evento_inicio, evento_fim, espectador_id,
        titular_nome, titular_cpf, numero, status, emitido_em, usuario_emissor_id)
      VALUES (1, evento_id::text, evento_titulo, evento_inicio, evento_fim, espectador_id,
        nome, cpf, numero_ingresso, 'VALIDO', now(), emissor_id)
      RETURNING id INTO ingresso_id;

      indice_assento := indice_assento + 1;
      SELECT * INTO assento FROM assentos WHERE id = assentos_livres[indice_assento];
      INSERT INTO ingressos_assentos (version, ingresso_id, evento_id, assento_id, assento_identificacao, assento_tipo, status)
      VALUES (1, ingresso_id, evento_id::text, assento.id, assento.fila || assento.numero::text, assento.tipo, 'VALIDO');

      IF i <= total_dependentes THEN
        nome := 'Dependente Teste ' || lpad(indice_global::text, 3, '0');
        INSERT INTO dependente (id_espectador, nome_completo, data_nascimento, grau_parentesco, possui_deficiencia)
        VALUES (espectador_id, nome, (current_date - ((6 + i % 7) * interval '1 year'))::date, 'Filho(a)', false)
        RETURNING id_dependente INTO dependente_id;
        INSERT INTO ingressos_dependentes (version, ingresso_id, dependente_id, dependente_nome, grau_parentesco)
        VALUES (1, ingresso_id, dependente_id, nome, 'Filho(a)') RETURNING id INTO ingresso_dependente_id;
        indice_assento := indice_assento + 1;
        SELECT * INTO assento FROM assentos WHERE id = assentos_livres[indice_assento];
        INSERT INTO ingressos_assentos (version, ingresso_id, evento_id, assento_id, assento_identificacao, assento_tipo, ingresso_dependente_id, status)
        VALUES (1, ingresso_id, evento_id::text, assento.id, assento.fila || assento.numero::text, assento.tipo, ingresso_dependente_id, 'VALIDO');
      END IF;
    END LOOP;
  END LOOP;
  RAISE NOTICE 'Carga concluída: 3 eventos, 570 ingressos, 570 espectadores, 70 dependentes e 20 usuários.';
END $$;

COMMIT;
