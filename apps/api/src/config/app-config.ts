import { ConfigService } from '@nestjs/config';

import { type EnvironmentVariables } from './env.validation';

/** Typed ConfigService: `config.get('JWT_SECRET', { infer: true })`. */
export type AppConfigService = ConfigService<EnvironmentVariables, true>;
