export interface ClockPort {
  now(): Date;
  todayLocal(): Date;
}

export const CLOCK_PORT = Symbol('CLOCK_PORT');
