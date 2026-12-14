# Gestor de tareas (`task-manager`)

Aplicación web interactiva de gestión de tareas en español, desarrollada como proyecto de portafolio con **HTML5**, **CSS3** y **JavaScript** puro (`Vanilla JS`).

## Características principales

- **Creación y edición de tareas:** Añadir nuevas tareas con prioridad (*Baja*, *Media*, *Alta*) y fecha límite opcional, además de editar título, prioridad y fecha límite directamente en línea (*Editar / Guardar / Cancelar*).
- **Estadísticas en tiempo real:** Contador automático de **Total**, **Pendientes** y **Completadas**.
- **Fechas y alertas de vencimiento:** Registro de fecha y hora de creación (`createdAt`), detección visual de tareas vencidas (*Vencida*) y aviso de tareas próximas (*Tareas próximas*) con opción de ocultar.
- **Búsqueda, filtrado y ordenación:** Búsqueda instantánea por nombre, filtros por estado (*Todas*, *Activas*, *Completadas*) y ordenación por recientes, prioridad o fecha límite.
- **Eliminación segura y deshacer:** Confirmación antes de eliminar y barra de **Deshacer** para recuperar tareas eliminadas.
- **Importar y exportar CSV:** Exportación de tareas a archivo `.csv` compatible con Excel (UTF-8 BOM) e importación desde archivo `.csv`.
- **Modo oscuro / Modo claro:** Cambio de tema con persistencia en `localStorage` y respeto por la preferencia del sistema.
- **Persistencia local:** Almacenamiento automático de tareas y preferencias en `localStorage`.

## Tecnologías utilizadas

- **HTML5:** Estructura semántica, formularios, accesibilidad (`aria-*`) y entrada de archivos para CSV.
- **CSS3:** Variables CSS (`:root` y `[data-theme="dark"]`), diseño adaptable (*Responsive Design*) para móvil y escritorio.
- **JavaScript (Vanilla):** Gestión de estado, renderizado dinámico del DOM, filtrado, ordenación, exportación/importación CSV y `localStorage`.

## Estructura del proyecto

```text
task-manager/
├── index.html
├── styles.css
├── script.js
└── README.md
