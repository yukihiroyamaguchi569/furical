import { createApp } from 'vue'
import App from './App.vue'

createApp(App, {
  getStorage: () => localStorage,
  createId: () => crypto.randomUUID(),
}).mount('#app')
