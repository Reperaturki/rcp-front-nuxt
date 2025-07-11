// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // ssr: true,
  compatibilityDate: "2024-11-01",
  devtools: { enabled: true },

  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_API_URL || "http://localhost:4000/",
    },
  },

  build: {
    transpile: ["vue-toastification"],
  },

  dev: true,

  devServer: {
    host: "0.0.0.0",
  },

  modules: [
    "@nuxt/ui",
    "@nuxt/fonts",
    "@nuxt/icon",
    "@nuxt/image",
    "@nuxt/scripts",
    "@pinia/nuxt",
  ],

  css: ["~/assets/css/main.css"],

  colorMode: {
    classSuffix: "",
    preference: "system",
    fallback: "light",
  },

  routeRules: {
    "/api/**": {
      cors: true,
    },
  },
});
