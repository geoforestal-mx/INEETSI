// INEETSI — Interactividad del portal web (navegación, cartelera, modales y formularios)

document.addEventListener("DOMContentLoaded", () => {
  initHeader();
  initReveal();
  initActivities();
  initParticipaForm();

  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});

function initHeader() {
  const header = document.getElementById("siteHeader");
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("mainNav");

  const onScroll = () => {
    if (window.scrollY > 40) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }
}

function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  items.forEach((el) => observer.observe(el));
}

// ==========================================================================
// Cartelera de Actividades
// ==========================================================================
const ACTIVITIES = [
  {
    id: "marabunta-sierra",
    category: "taller",
    categoryLabel: "Museo Ambulante",
    date: "Sábado · 10:00 h",
    title: "Jornada del Museo Ambulante Marabunta Vagabunda",
    location: "ANP Parque Estatal Sierra Morelos, Toluca",
    modality: "Entrada libre · Familiar",
    description:
      "Mesas interactivas de biodiversidad del Eje Neovolcánico, observación con lupas, rocas volcánicas, juegos ecológicos y diálogo comunitario para infancias y familias."
  },
  {
    id: "humedal-laguna-angeles",
    category: "taller",
    categoryLabel: "Taller en Campo",
    date: "Sábado · 08:30 h",
    title: "Limpieza del Humedal Laguna de los Ángeles y Retiro de Lirio",
    location: "Laguna de los Ángeles, ANP Parque Estatal Sierra Morelos, Toluca",
    modality: "Voluntariado abierto",
    description:
      "Taller participativo de restauración de humedales y retiro manual de lirio acuático para mejorar la calidad del agua y proteger la fauna acuática de Sierra Morelos."
  },
  {
    id: "brigada-incendios",
    category: "restauracion",
    categoryLabel: "Brigada Forestal",
    date: "Sábado · 07:30 h",
    title: "Brigada Voluntaria: Prevención y Combate de Incendios Forestales",
    location: "ANP Parque Estatal Sierra Morelos, Toluca",
    modality: "Capacitación y campo",
    description:
      "Jornada de entrenamiento comunitario, apertura de brechas cortafuego, manejo de combustibles y protocolos seguros de prevención y atención a incendios forestales."
  },
  {
    id: "bioblitz-gbif",
    category: "ciencia",
    categoryLabel: "Recorrido Científico",
    date: "Domingo · 08:30 h",
    title: "Recorrido Científico de Reconocimiento de Biodiversidad",
    location: "Sendero Cerro de la Teresona – Tecaxic",
    modality: "Cupo 30 personas",
    description:
      "Caminata guiada de observación e identificación taxonómica de flora nativa, hongos, insectos y avifauna para alimentar los registros abiertos del Geoportal."
  },
  {
    id: "obra-agua",
    category: "restauracion",
    categoryLabel: "Restauración",
    date: "Próxima Jornada · 09:00 h",
    title: "Taller Práctico: Captación de Agua y Obras de Conservación",
    location: "San Francisco Tlalcilalcalpan, Almoloya de Juárez / Toluca",
    modality: "Trabajo en campo",
    description:
      "Visita técnica y mantenimiento comunitario de obras con gaviones, adobe y permacultura inspiradas en el Jagüey de Don Silvano para cosecha de agua pluvial."
  },
  {
    id: "reforestacion-nativa",
    category: "restauracion",
    categoryLabel: "Restauración",
    date: "Temporada de Lluvias · 08:00 h",
    title: "Reforestación Participativa con Especie Nativa",
    location: "Zona de amortiguamiento, Valle de Toluca",
    modality: "Voluntariado abierto",
    description:
      "Plantación técnica de pino, encino y especies nodrizas con evaluación previa de suelo, curvas de nivel y seguimiento de sobrevivencia comunitario."
  },
  {
    id: "taller-geomatica",
    category: "geomatica",
    categoryLabel: "Geomática",
    date: "Jueves · 17:30 h",
    title: "Mapeo Ambiental con QGIS, Esri Wayback y Datos GBIF",
    location: "Sesión Híbrida · Toluca, Edo. Méx.",
    modality: "Gratuito con registro",
    description:
      "Aprende a analizar cambios históricos de cobertura forestal, consultar registros de biodiversidad y construir cartografía participativa para defensa del territorio."
  },
  {
    id: "foro-politica",
    category: "ciencia",
    categoryLabel: "Política Ambiental",
    date: "Viernes · 16:00 h",
    title: "Mesa Participativa: Gobernanza del Agua y ANP en Toluca",
    location: "Espacio Comunitario Centro, Toluca",
    modality: "Diálogo abierto",
    description:
      "Encuentro entre vecinos, investigadores y autoridades locales para construir propuestas conjuntas de conservación del Parque Sierra Morelos y microcuencas urbanas."
  }
];

function initActivities() {
  const grid = document.getElementById("activitiesGrid");
  const filterButtons = document.querySelectorAll(".filter-pills .pill");
  const modal = document.getElementById("activityModal");
  const modalClose = document.getElementById("modalClose");
  const modalForm = document.getElementById("modalRegisterForm");
  const modalFeedback = document.getElementById("modalFeedback");

  if (!grid) return;

  function render(filter) {
    const filtered =
      filter === "all" ? ACTIVITIES : ACTIVITIES.filter((a) => a.category === filter);

    grid.innerHTML = filtered
      .map(
        (act) => `
        <article class="activity-card">
          <div class="activity-top">
            <span class="activity-date">${act.date}</span>
            <span class="activity-tag">${act.categoryLabel}</span>
          </div>
          <h3>${act.title}</h3>
          <p>${act.description}</p>
          <div class="activity-meta">
            <span><strong>Sede:</strong> ${act.location}</span>
          </div>
          <div class="activity-footer">
            <span class="activity-modality">${act.modality}</span>
            <button type="button" class="btn btn-sm btn-secondary" data-register="${act.id}">
              Pre-registro
            </button>
          </div>
        </article>
      `
      )
      .join("");

    grid.querySelectorAll("[data-register]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = ACTIVITIES.find((item) => item.id === btn.dataset.register);
        if (act) openModal(act);
      });
    });
  }

  function openModal(act) {
    document.getElementById("modalCategory").textContent = act.categoryLabel;
    document.getElementById("modalTitle").textContent = act.title;
    document.getElementById("modalMeta").textContent = `${act.date} · ${act.location} · ${act.modality}`;
    document.getElementById("modalDescription").textContent = act.description;
    modalFeedback.textContent = "";
    modalForm.reset();
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      render(btn.dataset.filter);
    });
  });

  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (modalForm) {
    modalForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("regName").value.trim();
      modalFeedback.textContent = `¡Gracias, ${name}! Tu pre-registro quedó guardado. Te confirmaremos los detalles y punto de encuentro por tu medio de contacto.`;
      modalForm.reset();
    });
  }

  render("all");
}

function initParticipaForm() {
  const form = document.getElementById("participaForm");
  const feedback = document.getElementById("formFeedback");
  if (!form || !feedback) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = document.getElementById("nombre").value.trim();
    const interes = document.getElementById("interes").value;
    feedback.textContent = `¡Gracias, ${nombre}! Recibimos tu solicitud sobre "${interes}". También puedes escribirnos directamente en Facebook (INEETSI) o Instagram (@marabunta.vagabunda).`;
    form.reset();
  });
}
