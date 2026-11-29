import { Injectable, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { toValidationException } from '../crud/pipes/validation-errors';

/**
 * Validação global usada pela aplicação e pelos testes que sobem o AppModule.
 * Mantém o contrato `VALIDATION_ERROR` com `details` por campo.
 */
@Injectable()
export class AppValidationPipe extends ValidationPipe {
  constructor() {
    super({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors: ValidationError[]) =>
        toValidationException(errors),
    });
  }
}
