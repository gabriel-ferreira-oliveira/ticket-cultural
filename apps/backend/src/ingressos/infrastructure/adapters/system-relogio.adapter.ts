import { Injectable } from '@nestjs/common';
import { RelogioPort } from '../../application/ports/relogio.port';

@Injectable()
export class SystemRelogioAdapter implements RelogioPort {
  agora(): Date {
    return new Date();
  }
}
