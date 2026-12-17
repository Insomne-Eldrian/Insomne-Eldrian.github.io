/* Buscador y botón de orden para las páginas de categoría.

   Cómo se usa: a cualquier lista de tarjetas se le añade el atributo
   data-buscable (ya está puesto en las páginas de Programas, Juegos,
   Escritos y en todas sus subcategorías). Este script pone encima de
   la lista la cajita de búsqueda y el botón de orden, y no hace falta
   tocar nada más.

   - Búsqueda: busca por palabra en el nombre y la descripción de cada
     tarjeta. No distingue mayúsculas ni tildes ("resena" encuentra
     "Reseñas"). Si escribes varias palabras, la tarjeta debe tener todas.
   - Orden: el botón va rotando entre "Más recientes", "A → Z" y "Z → A".
     Para ordenar por fecha, cada tarjeta lleva su fecha así:
     data-fecha="2026-12-17" (año-mes-día). Las tarjetas sin fecha
     quedan al final. Si ninguna tarjeta de la lista tiene fecha, el
     botón solo rota entre A → Z y Z → A. */
(function () {
  var listas = document.querySelectorAll("[data-buscable]");
  var colador = new Intl.Collator("es", { sensitivity: "base" });

  /* Minúsculas y sin tildes, para comparar */
  function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  /* Nombre de la tarjeta sin los corchetes: "[Blog]" -> "Blog" */
  function nombreDe(tarjeta) {
    var h3 = tarjeta.querySelector("h3");
    return (h3 ? h3.textContent : tarjeta.textContent).replace(/^\s*\[|\]\s*$/g, "").trim();
  }

  function iniciar(lista) {
    var tarjetas = [];
    var hijos = lista.children;
    for (var i = 0; i < hijos.length; i++) {
      if (hijos[i].classList.contains("tarjeta")) tarjetas.push(hijos[i]);
    }

    var datos = tarjetas.map(function (t, i) {
      return {
        el: t,
        orden: i,
        nombre: nombreDe(t),
        fecha: t.getAttribute("data-fecha") || "",
        texto: normalizar(t.textContent)
      };
    });

    /* Modos de orden disponibles */
    var hayFechas = datos.some(function (d) { return d.fecha; });
    var modos = [];
    if (hayFechas) modos.push({ id: "fecha", etiqueta: "Más recientes" });
    modos.push({ id: "az", etiqueta: "A → Z" });
    modos.push({ id: "za", etiqueta: "Z → A" });
    var modoActual = -1; /* -1: el orden original de la página */

    /* --- Cajita de búsqueda y botón de orden --- */
    var barra = document.createElement("div");
    barra.className = "herramientas";

    var caja = document.createElement("div");
    caja.className = "buscador";
    var campo = document.createElement("input");
    campo.type = "text";
    campo.placeholder = "Buscar…";
    campo.autocomplete = "off";
    campo.setAttribute("aria-label", "Buscar");
    caja.appendChild(campo);

    var boton = document.createElement("button");
    boton.type = "button";
    boton.className = "ordenar";
    boton.setAttribute("aria-live", "polite");
    boton.title = "Cambiar el orden";

    var vacio = document.createElement("p");
    vacio.className = "sin-resultados";
    vacio.textContent = "Sin resultados.";
    vacio.hidden = true;

    barra.appendChild(caja);
    barra.appendChild(boton);
    lista.parentNode.insertBefore(barra, lista);
    lista.parentNode.insertBefore(vacio, lista);

    function etiquetaBoton() {
      boton.textContent = "[" + (modoActual < 0 ? "Ordenar" : modos[modoActual].etiqueta) + "]";
    }

    /* --- Filtrar --- */
    function filtrar() {
      var palabras = normalizar(campo.value).split(/\s+/).filter(Boolean);
      var filtrando = palabras.length > 0;
      var visibles = 0;

      datos.forEach(function (d) {
        var coincide = palabras.every(function (p) { return d.texto.indexOf(p) !== -1; });
        d.el.hidden = !coincide;
        if (coincide) visibles++;
      });

      /* Mientras se busca, se oculta lo que no sea una tarjeta
         (por ejemplo el aviso "Aún no hay proyectos aquí") */
      for (var i = 0; i < lista.children.length; i++) {
        var hijo = lista.children[i];
        if (!hijo.classList.contains("tarjeta")) hijo.hidden = filtrando;
      }
      vacio.hidden = !(filtrando && visibles === 0);
    }

    /* --- Ordenar --- */
    function ordenar() {
      var id = modoActual < 0 ? "" : modos[modoActual].id;
      var copia = datos.slice().sort(function (a, b) {
        var r = 0;
        if (id === "fecha") {
          if (a.fecha && b.fecha) r = a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0;
          else if (a.fecha) r = -1;
          else if (b.fecha) r = 1;
        } else if (id === "az") {
          r = colador.compare(a.nombre, b.nombre);
        } else if (id === "za") {
          r = colador.compare(b.nombre, a.nombre);
        }
        return r || a.orden - b.orden;
      });
      copia.forEach(function (d) { lista.appendChild(d.el); });
    }

    campo.addEventListener("input", filtrar);
    campo.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && campo.value) {
        campo.value = "";
        filtrar();
      }
    });
    boton.addEventListener("click", function () {
      modoActual = (modoActual + 1) % modos.length;
      etiquetaBoton();
      ordenar();
    });

    etiquetaBoton();
  }

  for (var i = 0; i < listas.length; i++) iniciar(listas[i]);
})();
