import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({plugins:[react(),VitePWA({registerType:'autoUpdate',includeAssets:['favicon.svg','favicon-32.png','apple-touch-icon.png','logo-icon.svg'],manifest:{name:'STUDYFLOW AZ',short_name:'StudyFlow',lang:'az',start_url:'/',display:'standalone',background_color:'#0D1117',theme_color:'#0D1117',icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]}})]})
