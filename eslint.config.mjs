import nextConfig from 'eslint-config-next/core-web-vitals'

const config = [
  ...nextConfig,
  {
    ignores: ['.next/**', 'node_modules/**', 'public/**'],
  },
  {
    rules: {
      // Logos and the sheet print are local files in fixed boxes. next/image would wrap them.
      '@next/next/no-img-element': 'off',
    },
  },
]

export default config
