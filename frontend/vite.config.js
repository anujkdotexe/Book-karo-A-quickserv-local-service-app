import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  // JSX lives in .js files, so the dev server has to be told to parse it
  plugins: [react({
    parserConfig: (id) =>
      /\/src\/.*\.js$/.test(id) ? { syntax: 'ecmascript', jsx: true } : undefined,
  })],
  optimizeDeps: {
    esbuildOptions: {
      loader: { '.js': 'jsx' },
    },
  },
  server: {
    port: 3000,
    open: true
  },
  build: {
    outDir: 'build',
  },
  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.js$/,
    exclude: [],
  }
});
