export default defineNuxtConfig({
  compatibilityDate: '2025-05-26',
  ssr: false,
  modules: ['@nuxtjs/tailwindcss'],
  devServer: {
    port: 3333
  },
  app: {
    head: {
      title: 'Photo Triage',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ]
    }
  }
})
