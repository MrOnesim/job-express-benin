import type { Config } from 'tailwindcss'
import baseConfig from '@job-express/config/tailwind/base.js'

const config: Config = {
  ...baseConfig,
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    ...baseConfig.theme,
    extend: {
      ...baseConfig.theme.extend,
    },
  },
  plugins: [
    ...(baseConfig.plugins || []),
    require('tailwindcss-animate'),
  ],
}

export default config