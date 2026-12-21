export const AVATAR_POR_DEFECTO = 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490981/avatar-2.avif'; 
export const SERVICIO_IMG_POR_DEFECTO = 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796491164/general.jpg';

export const esUrlHttpValida = (url) => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const validarImagenUrl = (url, fallbackUrl) => {
  const limpia = (url || '').trim();
  if (!esUrlHttpValida(limpia)) {
    return Promise.resolve(fallbackUrl);
  }

  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => {
      img.src = '';
      resolve(fallbackUrl);
    }, 4000);

    img.onload = () => {
      clearTimeout(timer);
      resolve(limpia);
    };

    img.onerror = () => {
      clearTimeout(timer);
      resolve(fallbackUrl);
    };

    img.src = limpia;
  });
};