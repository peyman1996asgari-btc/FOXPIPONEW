import { defineConfig, mergeConfig } from 'vitest/config';
import vite from './vite.config';

export default mergeConfig(vite, defineConfig({ test: { include: ['src/**/*.test.{ts,tsx}'], setupFiles: ['src/test/setup.ts'] } }));
