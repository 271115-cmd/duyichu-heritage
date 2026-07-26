import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main:      resolve(__dirname, 'index.html'),
        heritage:  resolve(__dirname, 'heritage.html'),
        menu:      resolve(__dirname, 'menu.html'),
        gifts:     resolve(__dirname, 'gifts.html'),
        contact:   resolve(__dirname, 'contact.html'),
        scene:     resolve(__dirname, 'scene.html'),
        experience: resolve(__dirname, 'experience-v4.html'),
        tour:      resolve(__dirname, 'tour.html'),
        visit:     resolve(__dirname, 'visit.html'),
        shop:      resolve(__dirname, 'shop.html'),
        product:   resolve(__dirname, 'product.html'),
      },
    },
  },
});
