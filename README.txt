## Instalación y ejecución
1. Ejecuta `npm install`
2. Copia `.env.ejemplo` a `.env` y completa `MONGODB_ENLACE`, `JWT_SECRET` , `RESEND_API_KEY`, RESEND_API_KEY, EMAIL_FROM, APP_URL.
3. Ejecuta `npm run dev` y abre `http://localhost:3000`.



## Estructura del Proyecto
    carpeta proyecto/ 
    |
    |
    |──public/
    |    |─── imagenes
    |    |─── css
    |    |─── js
    |    | index.html
    |    | admin.html 
    |
    |──scr/
    |   |── config
    |   |── rutas
    |   |── middlewares
    |   |── controladores
    |   |── modelos
    |   └── utilidades
    |
    |package.json
    |.env
    |server.js




## Para generar un JWT aleatorio

node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"


