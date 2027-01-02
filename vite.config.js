import { readFileSync } from 'node:fs';
import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [{
    name: 'inline-loader-plaque',
    transformIndexHtml(html) {
      if (!html.includes('id="loader-plaque"')) return html;
      // Keep the loading mark out of setupPlaque's asynchronous image swap.
      const svg = readFileSync(resolve(__dirname, 'src/site/loader-plaque.svg'), 'utf8')
        .trim().replace('<svg ', '<svg class="plaque-img" aria-hidden="true" style="display:block" ');
      const result = html.replace(/<div data-plaque="plaque-img" id="loader-plaque">\s*<div class="loader-brand">[^<]*<\/div>\s*<\/div>/,
        () => '<div id="loader-plaque">' + svg + '</div>');
      if (result === html) throw new Error('Unexpected loader plaque markup');
      return result;
    },
  }],
  build: {
    rollupOptions: {
      input: {
        main:      resolve(__dirname, 'index.html'),
        heritage:  resolve(__dirname, 'heritage.html'),
        shaomai:   resolve(__dirname, 'shaomai.html'),
        process:   resolve(__dirname, 'process.html'),
        master:    resolve(__dirname, 'master.html'),
        menu:      resolve(__dirname, 'menu.html'),
        scene:     resolve(__dirname, 'scene.html'),
        experience: resolve(__dirname, 'experience-v4.html'),
        tour:      resolve(__dirname, 'tour.html'),
        visit:     resolve(__dirname, 'visit.html'),
        reserve:   resolve(__dirname, 'reserve.html'),
        faq:       resolve(__dirname, 'faq.html'),
        shop:      resolve(__dirname, 'shop.html'),
        product:   resolve(__dirname, 'product.html'),
        archives:  resolve(__dirname, 'archives.html'),
        cookies:   resolve(__dirname, 'cookies.html'),
        privacy:   resolve(__dirname, 'privacy.html'),
        terms:     resolve(__dirname, 'terms.html'),
        accessibility: resolve(__dirname, 'accessibility.html'),
        careers:   resolve(__dirname, 'careers.html'),
        sitemap:   resolve(__dirname, 'sitemap.html'),
        bag:       resolve(__dirname, 'bag.html'),
        wishlist:  resolve(__dirname, 'wishlist.html'),
        account:   resolve(__dirname, 'account.html'),
        sustainability: resolve(__dirname, 'sustainability.html'),
        legalNotice:    resolve(__dirname, 'legal-notice.html'),
      },
    },
  },
});
