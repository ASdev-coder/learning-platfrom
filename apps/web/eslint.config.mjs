import react from '@edtech/eslint-config/react';

export default [
  ...react,
  {
    // shadcn/ui files export variants next to components by design; the route table and
    // test utilities are not fast-refresh modules.
    files: ['src/components/ui/**/*.tsx', 'src/app/router.tsx', 'src/test/**/*.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
];
