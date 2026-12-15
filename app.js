"use strict";

const configuracion = {
  // Tu buzón real; se usa para el correo directo y el modo borrador.
  correo: "",
  // Opcional: URL HTTPS del formulario configurado en Formspree.
  // Ejemplo de formato: https://formspree.io/f/TU_ID
  endpoint: ""
};

const navegacion = document.querySelector("#navegacion");
const menu = document.querySelector(".menu");
const movil = window.matchMedia("(max-width: 760px)");
const formulario = document.querySelector("#consulta");
const tema = formulario.elements.tema;
const estado = document.querySelector("#estado");
const boton = document.querySelector("#enviar");
const correoDirecto = document.querySelector("#correo-directo");
const correo = configuracion.correo.trim();
const endpoint = configuracion.endpoint.trim();

function mostrarMenu(abierto) {
  navegacion.hidden = movil.matches && !abierto;
  menu.setAttribute("aria-expanded", String(movil.matches && abierto));
}

mostrarMenu(false);
movil.addEventListener("change", () => mostrarMenu(false));
menu.addEventListener("click", () => {
  mostrarMenu(menu.getAttribute("aria-expanded") !== "true");
});
navegacion.addEventListener("click", (evento) => {
  if (evento.target.closest("a")) mostrarMenu(false);
});
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    mostrarMenu(false);
    menu.focus();
  }
});

document.querySelectorAll("[data-tema]").forEach((enlace) => {
  enlace.addEventListener("click", () => {
    tema.value = enlace.dataset.tema;
  });
});

if (correo) {
  correoDirecto.href = `mailto:${correo}`;
  correoDirecto.hidden = false;
}

const etiquetaBoton = endpoint ? "Enviar consulta ↗" : "Preparar correo ↗";
boton.textContent = etiquetaBoton;

function informar(mensaje, tipo = "info") {
  estado.textContent = mensaje;
  estado.dataset.tipo = tipo;
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = new FormData(formulario);
  const nombre = String(datos.get("nombre") || "").trim();
  const mensaje = String(datos.get("mensaje") || "").trim();
  const email = String(datos.get("email") || "").trim();
  const motivo = String(datos.get("tema") || "");

  if (!nombre || !mensaje) {
    informar("Completa tu nombre y el mensaje antes de continuar.", "error");
    formulario.elements[nombre ? "mensaje" : "nombre"].focus();
    return;
  }

  if (!endpoint) {
    if (!correo) {
      informar("El correo de contacto aún no está configurado. No se envió ningún mensaje.", "error");
      return;
    }
    const asunto = encodeURIComponent(`Consulta consular: ${motivo}`);
    const cuerpo = encodeURIComponent(
      `Nombre: ${nombre}\r\nCorreo: ${email}\r\nTema: ${motivo}\r\n\r\n${mensaje}`
    );
    informar("Se abrirá un borrador en tu aplicación de correo. Revísalo y pulsa Enviar allí.");
    window.location.href = `mailto:${correo}?subject=${asunto}&body=${cuerpo}`;
    return;
  }

  boton.disabled = true;
  boton.textContent = "Enviando…";
  informar("Enviando tu consulta…");

  const control = new AbortController();
  const limite = window.setTimeout(() => control.abort(), 15000);

  try {
    const respuesta = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ nombre, email, tema: motivo, mensaje }),
      signal: control.signal
    });

    if (!respuesta.ok) throw new Error("Solicitud no confirmada");

    formulario.reset();
    informar("El servicio de contacto recibió tu consulta. Gracias por escribirnos.");
  } catch {
    informar(
      correo
        ? "No pude confirmar el envío. Tu mensaje sigue aquí. Puedes intentar de nuevo o escribir por correo directo."
        : "No pude confirmar el envío. Tu mensaje sigue aquí; revisa tu conexión e inténtalo de nuevo.",
      "error"
    );
  } finally {
    window.clearTimeout(limite);
    boton.disabled = false;
    boton.textContent = etiquetaBoton;
  }
});
