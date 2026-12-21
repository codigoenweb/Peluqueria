
export function mostrarToast(mensaje, tipo = "info", duracion = 3500) {

    // Buscar diálogos abiertos
    const dialogoAbierto = document.querySelector("dialog[open]");

    // Elegir dónde colocar el toast
    const destino = dialogoAbierto || document.body;

    // Buscar o crear contenedor
    let contenedorToast = destino.querySelector("#contenedor-toast");

    if (!contenedorToast) {
        contenedorToast = document.createElement("div");
        contenedorToast.id = "contenedor-toast";
        contenedorToast.className = "contenedor-toast";
        destino.appendChild(contenedorToast);
    }

    const iconos = {
        exito: "✓",
        error: "✕",
        advertencia: "⚠",
        info: "ℹ"
    };

    const toast = document.createElement("div");
    toast.className = `toast toast-${tipo}`;

    const icono = document.createElement("span");
    icono.className = "toast-icono";
    icono.textContent = iconos[tipo] || iconos.info;

    const texto = document.createElement("span");
    texto.className = "toast-mensaje";
    texto.textContent = mensaje;

    const cerrar = document.createElement("button");
    cerrar.type = "button";
    cerrar.className = "toast-cerrar";
    cerrar.textContent = "×";
    cerrar.setAttribute("aria-label", "Cerrar notificación");

    toast.append(icono, texto, cerrar);
    contenedorToast.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add("toast-visible");
    });

    function cerrarToast() {
        toast.classList.remove("toast-visible");
        setTimeout(() => toast.remove(), 300);
    }

    cerrar.addEventListener("click", cerrarToast);

    if (duracion > 0) {
        setTimeout(cerrarToast, duracion);
    }
}
