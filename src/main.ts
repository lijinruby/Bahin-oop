import { DatabaseStore } from './services/Storage.js';
import { App } from './ui/App.js';

new App(new DatabaseStore());
