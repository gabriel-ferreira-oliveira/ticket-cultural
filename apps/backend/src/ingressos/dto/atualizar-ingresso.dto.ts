import { createUpdateDto } from '../../common/crud/create-update-dto';
import { EmitirIngressoDto } from './emitir-ingresso.dto';

/**
 * DTO de atualização exigido pelo CrudConfig e pelos metadados do CRUD.
 * A rota PATCH genérica fica bloqueada; o ingresso só muda por cancelamento,
 * troca ou reimpressão.
 */
export const AtualizarIngressoDto = createUpdateDto(EmitirIngressoDto);
