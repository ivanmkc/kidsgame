import { defineConfig } from 'vitest/config';

// react-native ships untranspiled Flow — alias to react-native-web (the
// shipped surface anyway) so tests can import modules that touch RN.
// Image assets are stubbed: tests never need real pixel data.
export default defineConfig({
  resolve: {
    alias: { 'react-native': 'react-native-web' },
  },
  plugins: [
    {
      name: 'stub-image-assets',
      enforce: 'pre',
      resolveId(id) {
        if (id.replace(/\.tsx?$/, '').endsWith('assets/images')) return '\0stub-images';
        return null;
      },
      load(id) {
        if (id !== '\0stub-images') return null;
        return `const p = new Proxy({}, { get: () => ({ uri: 'stub.png' }) });
export const SPOTIT_ICONS = p;
export const LISTEN_SPRITES = p;
export const SPOTIT_SHADOWS = p;
export const SCENE_IMAGES = p;
export const SCENE_THUMBS = p;
export const UI_IMAGES = p;
export const GALLERY = p;
export const GUIDE_PORTRAITS = p;
export const MUSICBOX_IMAGES = p;
export const DRESSUP_ICONS = p;
export const RHYME_SPRITES = Object.fromEntries(['sun','bun','cake','snake','bear','pear','moon','spoon','tree','bee','house','mouse','hat','bat','sock','rock','clock','box','whale','snail','jar','coat','boat','goat'].map(k => [k, { uri: "stub.png" }]));`;
      },
    },
  ],
  test: {
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**', '.claude/**'],
    environment: 'node',
  },
});
