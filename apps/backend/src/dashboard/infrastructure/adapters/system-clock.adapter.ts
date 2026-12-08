import { Injectable } from '@nestjs/common';
import type { ClockPort } from '../../application/ports/clock.port';
import { todayLocalDate } from '../../domain/date-range';

@Injectable()
export class SystemClockAdapter implements ClockPort {
  now(): Date {
    return new Date();
  }

  todayLocal(): Date {
    return todayLocalDate(this.now());
  }
}
