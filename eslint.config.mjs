import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';

const rules = {
  'react/no-unescaped-entities': 'off',
  '@typescript-eslint/no-unused-vars': [
    'error',
    { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
  ],
  // React-Compiler-era hooks rules: too strict for platform-state sync effects
  // (geo/theme/mounted detection) and for vendored React Bits sources.
  'react-hooks/set-state-in-effect': 'off',
  'react-hooks/refs': 'off',
};

const eslintConfig = [
  {
    ignores: [
      '.next/**',
      '.open-next/**',
      'node_modules/**',
      'public/**',
      'worker/dist/**',
      'data/projects.generated.json',
    ],
  },
  ...nextVitals,
  ...nextTs,
  prettier,
  { rules },
  {
    // Vendored React Bits components — kept close to upstream source.
    files: ['components/reactbits/**'],
    rules: {
      'react-hooks/rules-of-hooks': 'off',
      'react-hooks/exhaustive-deps': 'off',
      '@next/next/no-img-element': 'off',
    },
  },
];

export default eslintConfig;
