// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  srcDir: './',
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },

  runtimeConfig: {
    public: {
      apiBase:
        process.env.NUXT_ENV === 'development'
          ? process.env.DEV_API_URL
          : process.env.PROD_API_URL,
    },
  },

  build: {
    transpile: ['vue-toastification'],
  },

  devServer: {
    host: '0.0.0.0',
  },

  modules: [
    '@nuxt/ui',
    '@nuxt/fonts',
    '@nuxt/icon',
    '@pinia/nuxt',
  ],

  css: ['~/assets/css/main.css'],

  colorMode: {
    classSuffix: '',
    preference: 'system',
    fallback: 'light',
  },
});
