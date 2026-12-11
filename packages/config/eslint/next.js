const reactConfig = require('./react.js')

module.exports = {
  ...reactConfig,
  extends: [
    ...reactConfig.extends,
    'next/core-web-vitals',
  ],
  rules: {
    ...reactConfig.rules,
    // Next.js specific
    '@next/next/no-html-link-for-pages': 'error',
    '@next/next/no-img-element': 'error',
    '@next/next/no-page-custom-font': 'warn',
    '@next/next/no-script-component-in-head': 'error',
    '@next/next/no-unwanted-polyfillio': 'warn',
  },
}