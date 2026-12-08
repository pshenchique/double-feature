import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Double Feature',
    description: 'See how your Letterboxd taste compares with another member.',
    permissions: ['storage'],
  },
});
