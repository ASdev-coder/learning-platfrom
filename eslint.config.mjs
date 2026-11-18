// Root config: applies to root-level JS/TS files. Each workspace has its own eslint.config.mjs,
// which ESLint 10 uses for files inside it (config lookup starts from each file's directory).
import base from '@edtech/eslint-config/base';

export default [...base];
