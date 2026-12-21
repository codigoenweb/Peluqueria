import Usuario from '../modelos/usuario.modelo.js';
import { verificarJwt, analizarCookies } from '../utilidades/jwt.js';
import { AppError } from '../utilidades/AppError.js';

export const COOKIE_NOMBRE = 'sesion_aurora';

export const limpiarCookie = (respuesta) => {
  respuesta.clearCookie(COOKIE_NOMBRE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
};

export const verificarAutenticacion = async (peticion, respuesta, siguiente) => {
  try {
    const cookies = analizarCookies(peticion.headers.cookie);
    const token = cookies[COOKIE_NOMBRE];
    if (!token) {
      return siguiente(
        new AppError('No autorizado. Inicia sesión.', {
          codigoEstado: 403,
          origen: 'middleware:autenticacion',
          codigo: 'NO_AUTORIZADO',
        })
      );
    }

    const decodificado = verificarJwt(token);
    if (!decodificado || !decodificado.sujeto) {
      limpiarCookie(respuesta);
      return siguiente(
        new AppError('Sesión inválida o expirada.', {
          codigoEstado: 403,
          origen: 'middleware:jwt',
          codigo: 'TOKEN_INVALIDO_O_EXPIRADO',
        })
      );
    }

    const usuario = await Usuario.findById(decodificado.sujeto);
    if (!usuario) {
      limpiarCookie(respuesta);
      return siguiente(
        new AppError('Usuario no encontrado o sesión inválida.', {
          codigoEstado: 404,
          origen: 'middleware:autenticacion',
          codigo: 'USUARIO_NO_ENCONTRADO',
        })
      );
    }

    peticion.usuario = usuario;
    siguiente();
  } catch (error) {
    siguiente(
      new AppError(`Error de autenticación: ${error.message}`, {
        codigoEstado: 500,
        origen: 'middleware:autenticacion',
        codigo: 'MIDDLEWARE_ERROR_AUTENTICACION',
      })
    );
  }
};

export const verificarTitular = (peticion, _respuesta, siguiente) => {
  if (!peticion.usuario || peticion.usuario.rol !== 'titular') {
    return siguiente(
      new AppError('Acceso denegado. Solo el administrador puede realizar esta acción.', {
        codigoEstado: 403,
        origen: 'middleware:autenticacion',
        codigo: 'PROHIBIDO_SOLO_TITULAR',
      })
    );
  }
  siguiente();
};

export const protegerPaginaAdmin = async (peticion, respuesta, siguiente) => {
  try {
    const cookies = analizarCookies(peticion.headers.cookie);
    //Decodificada significa que un dato o mensaje que estaba escrito en un código especial fue traducido de vuelta a su forma original y legible.dificada
    const decodificada = verificarJwt(cookies[COOKIE_NOMBRE]);
    if (!decodificada || !decodificada.sujeto) {
      return respuesta.redirect('/');
    }
    const usuario = await Usuario.findById(decodificada.sujeto);
    if (!usuario || usuario.rol !== 'titular') {
      return respuesta.redirect('/');
    }
    siguiente();
  } catch {
    return respuesta.redirect('/');
  }
};
