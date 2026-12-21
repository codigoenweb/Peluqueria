import crypto from 'node:crypto';

const obtenerSecreto = () => {
  return process.env.JWT_SECRET || 'aurora_dev_secret_key_change_in_production';
};

const codificarBase64Url = (entrada) => {
  const bufer = Buffer.isBuffer(entrada) ? entrada : Buffer.from(String(entrada), 'utf8');
  return bufer.toString('base64url');
};

const decodificarBase64Url = (texto) => {
  return Buffer.from(texto, 'base64url').toString('utf8');
};

export const firmarJwt = (cargaUtil, expiraEnSegundos = 7 * 24 * 60 * 60) => {
  const encabezado = { alg: 'HS256', typ: 'JWT' };
  const ahora = Math.floor(Date.now() / 1000);
  const cargaUtilCompleta = {
    ...cargaUtil,
    iat: ahora,
    exp: ahora + expiraEnSegundos,
  };

  const encabezadoCodificado = codificarBase64Url(JSON.stringify(encabezado));
  const cargaUtilCodificada = codificarBase64Url(JSON.stringify(cargaUtilCompleta));
  const datos = `${encabezadoCodificado}.${cargaUtilCodificada}`;

  const firma = crypto
    .createHmac('sha256', obtenerSecreto())
    .update(datos)
    .digest('base64url');

  return `${datos}.${firma}`;
};


export const verificarJwt = (token) => {
  if (!token || typeof token !== 'string') return null;
  const partes = token.split('.');
  if (partes.length !== 3) return null;

  const [encabezadoCodificado, cargaUtilCodificada, firma] = partes;
  const datos = `${encabezadoCodificado}.${cargaUtilCodificada}`;

  const firmaEsperada = crypto
    .createHmac('sha256', obtenerSecreto())
    .update(datos)
    .digest('base64url');

  const buferFirma = Buffer.from(firma);
  const buferEsperado = Buffer.from(firmaEsperada);
  if (buferFirma.length !== buferEsperado.length || !crypto.timingSafeEqual(buferFirma, buferEsperado)) {
    return null;
  }

  try {
    const cargaUtil = JSON.parse(decodificarBase64Url(cargaUtilCodificada));
    const ahora = Math.floor(Date.now() / 1000);
    if (cargaUtil.exp && cargaUtil.exp < ahora) {
      return null;
    }
    return cargaUtil;
  } catch {
    return null;
  }
};

/**{
  tema: "oscuro",     // nombre de la cookie: "tema", valor de la cookie: "oscuro"
  idioma: "es",       // nombre de la cookie: "idioma", valor de la cookie: "es"
  session_id: "12345" // nombre de la cookie: "session_id", valor de la cookie: "12345"
} */


export const analizarCookies = (cookieEncabezado = '') => {
  const cookies = {};
  if (!cookieEncabezado) return cookies;
  cookieEncabezado.split(';').forEach((elParNombreValor) => {
    const indice = elParNombreValor.indexOf('=');
    if (indice > -1) {
      const nombre = elParNombreValor.slice(0, indice).trim();
      const valor = elParNombreValor.slice(indice + 1).trim();
      try {
        cookies[nombre] = decodeURIComponent(valor);
      } catch {
        cookies[nombre] = valor;
      }
    }
  });
  return cookies;
};

/**
Concepto	Traducción	Qué es	Ejemplo práctico
encoded	Codificado	Datos convertidos a un formato seguro y estándar (como Base64 o URL-encoding) para transmitirse por internet sin romperse ni perder caracteres especiales.	eyJhbGciOiJIUzI1NiJ9 (un encabezado JWT codificado en Base64)
decoded	Decodificado	El proceso inverso: tomar ese texto codificado y traducirlo de vuelta a su estructura original para que el programa o un humano pueda leerlo.
 */