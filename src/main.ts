import { App } from './app.js';

const root = document.getElementById('game');
if (!root) throw new Error('Root element #game not found');

new App(root);
