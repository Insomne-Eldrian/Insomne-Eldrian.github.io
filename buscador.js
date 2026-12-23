/* Buscador y desplegable de orden para las páginas interiores
   (Programas, Aplicaciones, Juegos completos, Demos, Reseñas, Devlog
   y Blog). No se usa en las páginas de categoría (Programas, Juegos,
   Escritos), que solo muestran sus subcategorías.

   Cómo se usa: a la lista de tarjetas se le añade el atributo
   data-buscable (ya está puesto en esas siete páginas). Este script pone
   encima de la lista la cajita de búsqueda y el botón de orden, y no hace
   falta tocar nada más.

   - Búsqueda: busca por palabra en el nombre y la descripción de cada
     tarjeta. No distingue mayúsculas ni tildes ("resena" encuentra
     "Reseñas"). Si escribes varias palabras, la tarjeta debe tener todas.
   - Orden: el botón despliega una lista con estas opciones:
       Predeterminado  → el orden en que están escritas en el HTML
       A → Z / Z → A   → alfabético por nombre
       Más recientes / Más antiguos → por fecha
     Para ordenar por fecha, cada tarjeta lleva su fecha así:
     data-fecha="2026-12-17" (año-mes-día). Las tarjetas sin fecha
     quedan siempre al final.
   Para quitar o cambiar una opción, edita la lista OPCIONES de abajo. */
(function () {
  var OPCIONES = [
    { id: "defecto", etiqueta: "Predeterminado" },
    { id: "az", etiqueta: "A → Z" },
    { id: "za", etiqueta: "Z → A" },
    { id: "nuevos", etiqueta: "Más recientes" },
    { id: "viejos", etiqueta: "Más antiguos" }
  ];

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

  function iniciar(lista, numero) {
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

    /* --- Cajita de búsqueda --- */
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

    /* --- Desplegable de orden --- */
    var contenedor = document.createElement("div");
    contenedor.className = "ordenar-caja";

    var boton = document.createElement("button");
    boton.type = "button";
    boton.className = "ordenar";
    boton.setAttribute("aria-haspopup", "listbox");
    boton.setAttribute("aria-expanded", "false");
    var idLista = "ordenar-lista-" + numero;
    boton.setAttribute("aria-controls", idLista);

    var panel = document.createElement("div");
    panel.className = "ordenar-lista";
    panel.id = idLista;
    panel.setAttribute("role", "listbox");
    panel.setAttribute("aria-label", "Ordenar por");
    panel.hidden = true;

    var botonesOpcion = OPCIONES.map(function (op) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ordenar-opcion";
      b.setAttribute("role", "option");
      b.setAttribute("data-orden", op.id);
      b.textContent = "[" + op.etiqueta + "]";
      panel.appendChild(b);
      return b;
    });

    contenedor.appendChild(boton);
    contenedor.appendChild(panel);

    var vacio = document.createElement("p");
    vacio.className = "sin-resultados";
    vacio.textContent = "Sin resultados.";
    vacio.hidden = true;

    barra.appendChild(caja);
    barra.appendChild(contenedor);
    lista.parentNode.insertBefore(barra, lista);
    lista.parentNode.insertBefore(vacio, lista);

    /* Marca invisible donde terminan las tarjetas: al ordenar se colocan
       antes de ella, y lo que escribas después se queda en su sitio */
    var fin = document.createTextNode("");
    if (tarjetas.length) lista.insertBefore(fin, tarjetas[tarjetas.length - 1].nextSibling);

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
    function comparar(id, a, b) {
      var r = 0;
      if (id === "az") {
        r = colador.compare(a.nombre, b.nombre);
      } else if (id === "za") {
        r = colador.compare(b.nombre, a.nombre);
      } else if (id === "nuevos" || id === "viejos") {
        if (a.fecha && b.fecha) {
          r = a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0;
          if (id === "nuevos") r = -r;
        } else if (a.fecha) {
          r = -1; /* sin fecha siempre al final */
        } else if (b.fecha) {
          r = 1;
        }
      }
      return r || a.orden - b.orden;
    }

    function elegir(id) {
      datos.slice().sort(function (a, b) { return comparar(id, a, b); })
        .forEach(function (d) { lista.insertBefore(d.el, fin); });
      marcar(id);
    }

    /* Señala la opción elegida y la escribe en el botón */
    function marcar(id) {
      botonesOpcion.forEach(function (b) {
        b.setAttribute("aria-selected", b.getAttribute("data-orden") === id ? "true" : "false");
      });
      var etiqueta = "Ordenar";
      OPCIONES.forEach(function (op) { if (op.id === id && id !== "defecto") etiqueta = op.etiqueta; });
      boton.textContent = "[" + etiqueta + "]";
    }

    /* --- Abrir y cerrar el desplegable --- */
    function abierto() { return !panel.hidden; }

    function abrir() {
      panel.hidden = false;
      boton.setAttribute("aria-expanded", "true");
    }

    function cerrar(devolverFoco) {
      panel.hidden = true;
      boton.setAttribute("aria-expanded", "false");
      if (devolverFoco) boton.focus();
    }

    function enfocarOpcion(i) {
      var n = botonesOpcion.length;
      botonesOpcion[(i + n) % n].focus();
    }

    boton.addEventListener("click", function () {
      if (abierto()) cerrar(false);
      else abrir();
    });

    boton.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        abrir();
        enfocarOpcion(e.key === "ArrowDown" ? 0 : botonesOpcion.length - 1);
      }
    });

    panel.addEventListener("click", function (e) {
      var b = e.target.closest(".ordenar-opcion");
      if (!b) return;
      elegir(b.getAttribute("data-orden"));
      cerrar(true);
    });

    panel.addEventListener("keydown", function (e) {
      var i = botonesOpcion.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); enfocarOpcion(i + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); enfocarOpcion(i - 1); }
      else if (e.key === "Home") { e.preventDefault(); enfocarOpcion(0); }
      else if (e.key === "End") { e.preventDefault(); enfocarOpcion(botonesOpcion.length - 1); }
      else if (e.key === "Tab") { cerrar(false); }
    });

    /* Al hacer clic fuera, o al pulsar Escape, se cierra */
    document.addEventListener("click", function (e) {
      if (abierto() && !contenedor.contains(e.target)) cerrar(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && abierto()) cerrar(true);
    });

    campo.addEventListener("input", filtrar);
    campo.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && campo.value) {
        campo.value = "";
        filtrar();
      }
    });

    marcar("defecto"); /* al cargar no se mueve ninguna tarjeta */
  }

  for (var i = 0; i < listas.length; i++) iniciar(listas[i], i);
})();
