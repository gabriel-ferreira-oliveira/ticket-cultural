import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class OrganizadorConflitoVersaoError extends BusinessException {
  constructor() {
    super(
      'O registro foi alterado por outro usuário. Recarregue e tente novamente.',
      'OPTIMISTIC_LOCK_CONFLICT',
      HttpStatus.CONFLICT,
    );
    this.name = 'OrganizadorConflitoVersaoError';
  }
}
