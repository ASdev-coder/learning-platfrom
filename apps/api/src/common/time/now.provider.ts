import { type Provider } from '@nestjs/common';

/** Injection token for the current time; tests replace it with a fixed date. */
export const NOW = Symbol('NOW');

export const nowProvider: Provider<Date> = { provide: NOW, useFactory: () => new Date() };
