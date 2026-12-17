/* Botón de retroceso: vuelve a la página de la que venías.
   Si no hay ninguna (se abrió la web directamente en esta
   página), lleva a Inicio. */
document.getElementById("atras").addEventListener("click", function () {
  if (history.length > 1) {
    history.back();
  } else if (location.pathname !== "/") {
    location.href = "/";
  }
});
