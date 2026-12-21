import express from "express";
import path from "node:path";
import { validarUrlMiddleware} from './src/middlewares/validaciones.middleware.js';
import {noEncontradoMiddleware } from './src/middlewares/noEncontrado.middleware.js';
import { manejoErroresMiddleware } from './src/middlewares/error.middleware.js';
import { conectarBD } from "./src/config/db.js";
import {datosIniciales} from './src/config/datosIniciales.js';

import rutaEstilista from './src/rutas/estilista.ruta.js';
import rutaAutenticacion from './src/rutas/autenticacion.ruta.js';
import rutaReserva from './src/rutas/reserva.ruta.js';
import rutaServicio from './src/rutas/servicio.ruta.js';
import {protegerPaginaAdmin} from './src/middlewares/autenticacion.middleware.js';



const app = express();

const PORT = process.env.PORT || 3000;
// Obtiene la ruta absoluta de la carpeta actual y le suma el archivo Para node.js v20+
const publicDir = path.join(import.meta.dirname, 'public');
app.set('trust proxy', 1);
/*le dice a tu aplicación que confíe en el primer proxy inverso (como Nginx, Cloudflare o el balanceador de carga de tu proveedor en la nube) que está delante de ella*/
/**req.ip y req.ips pasan a mostrar la IP del usuario en lugar de la IP interna del proxy. Esto es clave para rate limiting (limitar peticiones), registros o bloqueos por IP. */
/**Cuando tu app corre detrás de un proxy inverso, la conexión directa llega desde el proxy y no desde el usuario final. Activar esta opción permite que Express lea las cabeceras (X-Forwarded-*) que añade el proxy para saber los datos reales de la petición. */

// Para el caso de que no se configuren las variables de entorno que se necesitan para funcionar

for (const palabraClave of ['MONGODB_ENLACE', 'JWT_SECRET','RESEND_API_KEY','EMAIL_FROM','APP_URL']){
    if(!process.env[palabraClave]){
        console.log(`Falta configurar ${palabraClave} en el archivo .env`);
        //sale
        process.exit(1);
    }
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET debe tener al menos 32 caracteres.');
  process.exit(1);
}






app.use(express.json({ limit: '1mb' }));



// Inicialización garantizada de BD + Seed antes de procesar tráfico (Render y Vercel)
let promesaArranque = null;
const asegurandoArranque = () => {
  if (!promesaArranque) {
    promesaArranque = (async () => {
      await conectarBD();
      await datosIniciales();
    })().catch((err) => {
      promesaArranque = null;
      throw err;
    });
  }
  return promesaArranque;
};



// Validación temprana de URLs y parseo seguro de JSON
app.use(validarUrlMiddleware);



// 👇 AGREGÁ ESTE MIDDLEWARE AQUÍ (antes de las rutas de la API)
app.use( async (_req, _res, next) => {
  try {
    await asegurandoArranque();
    next();
  } catch (error) {
    next(error); // Pasa el error a tu manejoErroresMiddleware
  }
});


// Protección de /admin.html en servidor mediante cookie JWT
app.get('/admin.html',protegerPaginaAdmin );

// Archivos estáticos
app.use(express.static(publicDir,{extensions:['html']}));



// Rutas API
app.use('/api/autenticacion',rutaAutenticacion);
app.use('/api/estilistas',rutaEstilista);
app.use('/api/servicios',rutaServicio);
app.use('/api/reservas',rutaReserva);


// Control de rutas inexistentes (evita errores en cualquier URL) y manejador global con origen
app.use(noEncontradoMiddleware);
app.use( manejoErroresMiddleware );



// En Render / Node tradicional: conecta BD, ejecuta la alimentacion y recién ahí escucha el puerto
if (!process.env.VERCEL) {
  (async () => {
    try {
      await asegurandoArranque();
      app.listen(PORT, () => {
        console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
      });
    } catch (error) {
      console.error(
        `💥 Error fatal al iniciar [origin=${error.origin || 'boot'}]: ${error.message}`
      );
      process.exit(1);
    }
  })();
}

// Exportación por defecto requerida por Vercel Serverless Functions
export default app;
