import bcrypt from 'bcryptjs';
import Usuario from '../modelos/usuario.modelo.js';
import { enviarCorreo } from '../utilidades/enviarCorreos.js';
import { firmarJwt, verificarJwt, analizarCookies } from '../utilidades/jwt.js';
import { AppError } from '../utilidades/AppError.js';
import { COOKIE_NOMBRE, limpiarCookie } from '../middlewares/autenticacion.middleware.js';

const SESION_SEGUNDOS_TIEMPO_VIDA = 7 * 24 * 60 * 60; // 7 días

const generarCodigo = () => String(Math.floor(100000 + Math.random() * 900000));

const depurarUsuario = (usuario) => ({
  id: usuario._id,
  nombre: usuario.nombre,
  email: usuario.email,
  telefono: usuario.telefono,
  rol: usuario.rol,
  verificado: usuario.verificado,
});

const adjuntarCookieAutenticacion = (respuesta, usuario) => {
  const token = firmarJwt(
    {
      sujeto: String(usuario._id),
      rol: usuario.rol,
      email: usuario.email,
    },
    SESION_SEGUNDOS_TIEMPO_VIDA
  );

  respuesta.cookie(COOKIE_NOMBRE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESION_SEGUNDOS_TIEMPO_VIDA * 1000,
    path: '/',
  });
};

export const obtenerUsuario = async (peticion, respuesta,siguiente) => {
  try {
    const cookies = analizarCookies(peticion.headers.cookie);
   
    const token = cookies[COOKIE_NOMBRE];

    if (!token) {
      return respuesta.json({ usuario: null });
    }

    const decodificado = verificarJwt(token);

   
   
    if (!decodificado || !decodificado.sujeto) {
      limpiarCookie(respuesta);
      return respuesta.json({ usuario: null });
    }

    const usuario = await Usuario.findById(decodificado.sujeto);
    if (!usuario) {
      limpiarCookie(respuesta);
      return respuesta.json({ usuario: null });
    }
  
    return respuesta.json({ usuario: depurarUsuario(usuario) });
  } catch (error) {
    return siguiente(
      new AppError(`Error al validar la sesión: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controller:autenticacion:obtenerUsuario',
        codigo: 'ERROR_OBTENER_USUARIO',
      })
    );
  }
};

export const logout = (_req, res) => {
  limpiarCookie(res);
  res.json({ message: 'Sesión cerrada correctamente.' });
};

export const registrar = async (peticion, respuesta,siguiente) => {
  try {
    const { nombre, email, contrasena, telefono } = peticion.body;
    if (!nombre || !email || !contrasena) {
      return siguiente(
        new AppError('Nombre, correo y contraseña son obligatorios.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:registrar',
          codigo: 'FALTAN_DATOS',
        })
      );
    }
    if (contrasena.length < 6) {
      return siguiente(
        new AppError('La contraseña debe tener al menos 6 caracteres.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:registrar',
          codigo: 'CONTRASEÑA_DEBIL',
        })
      );
    }

    const emailEstandarizado = email.toLowerCase().trim();

    const usuarioExistente = await Usuario.findOne({ email: emailEstandarizado });
    if (usuarioExistente) {
      return siguiente(
        new AppError('El correo ya está registrado.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:registrar',
          codigo: 'EMAIL_YA_EXISTE',
        })
      );
    }

    const contadorUsuarios = await Usuario.countDocuments();
    const rol = contadorUsuarios === 0 ? 'titular' : 'cliente';

    const contrasenaEncriptada = await bcrypt.hash(contrasena, 10);
    const  codigoVerificacion = generarCodigo();
    const  verificacionExpira = new Date(Date.now() + 30 * 60 * 1000);

    await Usuario.create({
      nombre,
      email: emailEstandarizado,
      telefono: telefono || '',
      contrasena:contrasenaEncriptada,
      rol,
      verificado: false,
      codigoVerificacion,
      verificacionExpira,
    });

    const appUrl = process.env.APP_URL || `${peticion.protocol}://${peticion.get('host')}`;
    const linkVerificacion = `${appUrl}/?verificarEmail=${encodeURIComponent(emailEstandarizado)}&code=${codigoVerificacion}`;


     await enviarCorreo({
       para: emailEstandarizado ,
       asunto: 'Verifica tu cuenta en Aurora Studio',
       texto: `Hola ${nombre}, tu código de verificación es: ${codigoVerificacion}. O haz clic en: ${linkVerificacion}`,
       html: `
         <div style="font-family: sans-serif; max-width: 500px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
           <h2 style="color: #008b8b;">✦ Bienvenido/a a Aurora Studio</h2>
           <p>Hola <strong>${nombre}</strong>,</p>
           <p>Tu cuenta fue creada como <strong>${rol === 'titular' ? 'Administrador/a del Salón' : 'Cliente'}</strong>. Usa el siguiente código para verificar tu correo electrónico:</p>
           <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; background: #f0fdfa; color: #008b8b; padding: 14px; border-radius: 8px; margin: 20px 0;">
             ${codigoVerificacion}
           </div>
           <p style="text-align: center;">
             <a href="${linkVerificacion}" style="background: #008b8b; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; display: inline-block;">Verificar Cuenta Automáticamente</a>
           </p>
           <p style="font-size: 12px; color: #64748b;">Este código vence en 30 minutos.</p>
         </div>
       `,
     });

    return respuesta.status(201).json({
      mensaje: 'Cuenta creada. Revisa tu correo electrónico para verificar tu clave/cuenta. Revisa el spam.',
      requiereVerificacion: true,
      email: emailEstandarizado,
      rol,
    });
  } catch (error) {
    if (error instanceof AppError) return siguiente(error);
    return siguiente(
      new AppError(error.message || 'Error al registrar el usuario.', {
        codigoEstado: 500,
        origen: 'controlador:autenticacion:registrar',
        codigo: 'ERROR_REGISTRAR',
      })
    );
  }
};

export const verificarEmail = async (peticion, respuesta,siguiente) => {
  try {
    const { email, codigo } = peticion.body;
    if (!email || !codigo) {
      return siguiente(
        new AppError('Correo y código son obligatorios.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:verificarEmail',
          codigo: 'FALTAN_DATOS',
        })
      );
    }

    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (!usuario) {
      return siguiente(
        new AppError('Usuario no encontrado.', {
          codigoEstado: 404,
          origen: 'controlador:autenticacion:verificarEmail',
          codigo: 'USUARIO_NO_ENCONTRADO',
        })
      );
    }

    if (usuario.verificado) {
      return respuesta.json({ mensaje: 'La cuenta ya está verificada. Puedes iniciar sesión.' });
    }

    if (usuario.codigoVerificacion!== String(codigo).trim() || usuario.verificacionExpira < new Date()) {
      return siguiente(
        new AppError('Código inválido o expirado.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:verificarEmail',
          codigo: 'CODIGO_VERIFICACION_INVALIDO',
        })
      );
    }

    usuario.verificado = true;
    usuario.codigoVerificacion = null;
    usuario.verificacionExpira = null;
    await usuario.save();

    adjuntarCookieAutenticacion(respuesta, usuario);

    return respuesta.json({
      mensaje: '¡Cuenta verificada correctamente!',
      usuario: depurarUsuario(usuario),
    });
  } catch (error) {
    return siguiente(
      new AppError(`Error al verificar la cuenta: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:autenticacion:verificarEmail',
        codigo: 'ERROR_VERIFICAR_MAIL',
      })
    );
  }
};

export const reenviarVerificacion = async (peticion, respuesta,siguiente) => {
  try {
    const { email } = peticion.body;
    const usuario = await Usuario.findOne({ email: email?.toLowerCase().trim() });
    if (!usuario) {
      return siguiente(
        new AppError('No existe una cuenta con ese correo.', {
          codigoEstado: 404,
          origen: 'controlador:autenticacion:reenviarVerificacion',
          codigo: 'USUARIO_NO_ENCONTRADO',
        })
      );
    }
    if (usuario.verificado) {
      return siguiente(
        new AppError('Esta cuenta ya está verificada.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:reenviarVerificacion',
          codigo: 'ALREADY_VERIFIED',
        })
      );
    }

    const codigoVerificacion = generarCodigo();
    usuario. codigoVerificacion =  codigoVerificacion;
    usuario.verificacionExpira = new Date(Date.now() + 30 * 60 * 1000);
    await usuario.save();

     await enviarCorreo({
       para: usuario.email,
       asunto: 'Nuevo código de verificación - Aurora Studio',
       texto: `Tu nuevo código de verificación es: ${codigoVerificacion}`,
       html: `<p>Hola <strong>${usuario.nombre}</strong>, tu nuevo código de verificación es: <strong>${codigoVerificacion}</strong></p>`,
     });

    return respuesta.json({ mensaje: 'Se envió un nuevo código de verificación a tu correo.' });
  } catch (error) {
    if (error instanceof AppError) return siguiente(error);
    return siguiente(
      new AppError(error.message || 'No se pudo reenviar el código.', {
        codigoEstado: 500,
        origen: 'controlador:autenticacion:reenviarVerificacion',
        codigo: 'ERROR_REENVIAR_CODIGO',
      })
    );
  }
};

export const login = async (peticion, respuesta,siguiente) => {
  try {
    const { email, contrasena } = peticion.body;
    if (!email || !contrasena) {
      return siguiente(
        new AppError('Ingresa correo y contraseña.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:login',
          codigo: 'FALTAN_CREDENCIALES',
        })
      );
    }

    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (!usuario) {
      return siguiente(
        new AppError('Credenciales inválidas.', {
          codigoEstado: 401,
          origen: 'controlador:autenticacion:login',
          codigo: 'CREDENCIALES_INVALIDAS',
        })
      );
    }

    const coincide = await bcrypt.compare(contrasena, usuario.contrasena);
    if (!coincide) {
      return siguiente(
        new AppError('Credenciales inválidas.', {
          codigoEstado: 401,
          origen: 'controlador:autenticacion:login',
          codigo: 'CREDENCIALES_INVALIDAS',
        })
      );
    }

    if (!usuario.verificado) {
      return siguiente(
        new AppError('Tu cuenta aún no está verificada. Revisa tu email o solicita un nuevo código. Revisa el spam.', {
          codigoEstado: 403,
          origen: 'controlador:autenticacion:login',
          codigo: 'CUENTA_NO_VERIFICADA',
          extra: {
            requiereVerificacion: true,
            email: usuario.email,
          },
        })
      );
    }

    adjuntarCookieAutenticacion(respuesta, usuario);

    return respuesta.json({ usuario: depurarUsuario(usuario) });

  } catch (error) {
    return siguiente(
      new AppError(`Error al iniciar sesión: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:autenticacion:login',
        codigo: 'ERROR_LOGIN',
      })
    );
  }
};

export const olvideContrasena = async (peticion, respuesta,siguiente) => {
  try {
    const { email } = peticion.body;
    if (!email) {
      return siguiente(
        new AppError('Ingresa tu correo electrónico.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:olvideContrasena',
          codigo: 'FALTA_EMAIL',
        })
      );
    }

    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (!usuario) {
      return siguiente(
        new AppError('No encontramos un usuario registrado con ese correo.', {
          codigoEstado: 404,
          origen: 'controlador:autenticacion:olvideContrasena',
          codigo: 'USUARIO_NO_ENCONTRADO',
        })
      );
    }

    const nuevoCodigo = generarCodigo();
    usuario.restablecerContrasenaToken = nuevoCodigo;
    usuario.restablecerContrasenaExpira = new Date(Date.now() + 30 * 60 * 1000);
    await usuario.save();

     await enviarCorreo({
       to: usuario.email,
       asunto: 'Recuperación de contraseña - Aurora Studio',
       texto: `Hola ${usuario.nombre}, tu código para restablecer la contraseña es: ${nuevoCodigo}`,
       html: `
         <div style="font-family: sans-serif; max-width: 500px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
           <h2 style="color: #008b8b;">Recuperación de Contraseña</h2>
           <p>Hola <strong>${usuario.nombre}</strong>,</p>
           <p>Recibimos una solicitud para restablecer tu clave. Usa este código:</p>
           <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; background: #fef3c7; color: #b45309; padding: 14px; border-radius: 8px; margin: 20px 0;">
             ${nuevoCodigo}
           </div>
           <p style="font-size: 12px; color: #64748b;">Válido por 30 minutos. Si no solicitaste este cambio, ignora este mensaje.</p>
         </div>
       `,
     });

    return respuesta.json({ mensaje: 'Te enviamos un código de recuperación a tu correo electrónico. Revisa el spam.' });
  } catch (error) {
    if (error instanceof AppError) return siguiente(error);
    return siguiente(
      new AppError(error.message || 'Error al procesar la solicitud de recuperación.', {
        codigoEstado: 500,
        origen: 'controlador:autenticacion:olvideContrasena',
        codigo: 'ERROR_OLVIDE_CONTRASEÑA',
      })
    );
  }
};

export const restablecerContrasena = async (peticion, respuesta,siguiente) => {
  try {
    const { email, codigo, nuevaContrasena } = peticion.body;
    if (!email || !codigo || !nuevaContrasena) {
      return siguiente(
        new AppError('Todos los campos son obligatorios.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:restablecerContrasena',
          codigo: 'FALTAN_DATOS',
        })
      );
    }
    if (nuevaContrasena.length < 6) {
      return siguiente(
        new AppError('La nueva contraseña debe tener al menos 6 caracteres.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:restablecerContrasena',
          codigo: 'CONTRASEÑA_DEBIL',
        })
      );
    }

    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (!usuario) {
      return siguiente(
        new AppError('Usuario no encontrado.', {
          codigoEstado: 404,
          origen: 'controlador:autenticacion:restablecerContrasena',
          codigo: 'USUARIO_NO_ENCONTRADO',
        })
      );
    }

    if (usuario.restablecerContrasenaToken !== String(codigo).trim() || usuario.restablecerContrasenaExpira < new Date()) {
      return siguiente(
        new AppError('Código de recuperación inválido o expirado.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:restablecerContrasena',
          codigo: 'CODIGO_RESETEO_INVALIDO',
        })
      );
    }

    usuario.contrasena = await bcrypt.hash(nuevaContrasena, 10);
    usuario.restablecerContrasenaToken = null;
    usuario.restablecerContrasenaExpira = null;
    usuario.verificado = true;
    await usuario.save();

    return respuesta.json({ mensaje: 'Contraseña restablecida con éxito. Ya puedes iniciar sesión.' });
  } catch (err) {
    return siguiente(
      new AppError(`Error al restablecer la contraseña: ${err.message}`, {
        codigoEstado: 500,
        origen: 'controlador:autenticacion:restablecerContrasena',
        codigo: 'RESET_CONTRASEÑA_ERROR',
      })
    );
  }
};

export const cambiarContrasena= async (peticion, respuesta,siguiente) => {
  try {
   
    const { actualContrasena, nuevaContrasena } = peticion.body;
    if (!actualContrasena || !nuevaContrasena) {
      return siguiente(
        new AppError('Debes completar la contraseña actual y la nueva.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:cambiarContrasena',
          codigo: 'FALTAN_CAMPOS',
        })
      );
    }
    if (nuevaContrasena.length < 6) {
      return siguiente(
        new AppError('La nueva contraseña debe tener al menos 6 caracteres.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:cambiarContrasena',
          codigo: 'CONTRASEÑA_DEBIL',
        })
      );
    }

    const coincide = await bcrypt.compare(actualContrasena, peticion.usuario.contrasena);
    if (!coincide) {
      return siguiente(
        new AppError('La contraseña actual es incorrecta.', {
          codigoEstado: 400,
          origen: 'controlador:autenticacion:cambiarContrasena',
          codigo: 'CONTRASEÑA_ACTUAL_INCORRECTA',
        })
      );
    }

    peticion.usuario.contrasena = await bcrypt.hash(nuevaContrasena, 10);
    await peticion.usuario.save();

    adjuntarCookieAutenticacion(respuesta, peticion.usuario);
    return respuesta.json({ mensaje: 'Contraseña actualizada correctamente.' });

  } catch (error) {
    return siguiente(
      new AppError(`Error al cambiar la contraseña: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:autenticacion:cambiarContrasena',
        codigo: 'ERROR_CAMBIAR_CONTRASEÑA',
      })
    );
  }
};


/**Te explico por qué cada línea funciona de diez en tu proyecto:
• httpOnly: true: Protege tu token contra ataques XSS (JavaScript del navegador no puede leerlo).
• sameSite: 'lax': Funciona impecable porque tu frontend y tu backend viven en el mismo dominio (aurora-gamma-inky.vercel.app).
• secure: process.env.NODE_ENV === 'production': En Vercel, NODE_ENV es automáticamente 'production', así que activa secure: true para HTTPS, mientras que en tu computadora (localhost con HTTP) queda en false y te deja probar sin problemas.
• path: '/': Hace que la cookie esté disponible en toda la web, tanto para las llamadas a /api/... como cuando entrás a /admin.html.
Solo recordá que cuando hagas el logout (respuesta.clearCookie), tenés que pasarle exactamente las mismas opciones (httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/') para que el navegador la borre correctamente en producción. */