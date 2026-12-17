import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { catalogue, candidates } from '@d23/library-core/catalogue';
import owned from './data/catalogue.json';
import pool from './data/candidates.json';
catalogue.parse(owned);
candidates.parse(pool);
export default defineConfig({ base: '/library/', plugins: [react()] });
