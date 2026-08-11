# FitTrack — Registro de progreso físico (PWA)

Aplicación web progresiva, en español, para registrar entrenamientos, comidas,
peso, medidas, fotos de progreso y hábitos diarios. Funciona completamente en
tu navegador: **no requiere cuenta, servidor externo, suscripción ni conexión
después de la primera carga**. Todos los datos se guardan solo en tu
dispositivo.

## Tecnología

React + TypeScript · Vite · Tailwind CSS · Dexie.js (IndexedDB) · Recharts ·
vite-plugin-pwa · Lucide React.

---

## 1. Instalar dependencias

Necesitas [Node.js](https://nodejs.org) 18 o superior instalado.

```bash
cd fitapp
npm install
```

## 2. Iniciar el proyecto en modo desarrollo

```bash
npm run dev
```

Abre la URL que aparece en la terminal (normalmente `http://localhost:5173`).
Para probarla desde tu celular en la misma red Wi-Fi, usa la URL de tipo
`http://TU-IP-LOCAL:5173` que también muestra la terminal (el servidor ya
está configurado con `host: true`).

## 3. Generar la versión de producción

```bash
npm run build
```

Esto crea la carpeta `dist/` con la aplicación optimizada, el *service
worker* y el `manifest.webmanifest` ya generados por `vite-plugin-pwa`. Para
probar esa versión localmente:

```bash
npm run preview
```

Para usarla "de verdad" como PWA instalable necesitas servir la carpeta
`dist/` mediante HTTPS (o `localhost`, que el navegador trata como seguro).
Puedes subir `dist/` a cualquier hosting estático (Netlify, Vercel, GitHub
Pages, Cloudflare Pages, o tu propio servidor) — la app seguirá sin depender
de backend alguno, solo necesitas un lugar que sirva archivos estáticos.

---

## 4. Instalar la PWA en tu celular

### Android (Chrome)
1. Abre la app en Chrome.
2. Toca el menú (⋮) → **Instalar aplicación** (o aparecerá un aviso
   automático "Añadir a pantalla de inicio").
3. Confirma. El ícono de FitTrack aparecerá en tu pantalla de inicio y se
   abrirá en modo standalone (sin la barra del navegador).

### iPhone / iPad (Safari)
1. Abre la app en Safari (debe ser Safari, no Chrome, para instalar en iOS).
2. Toca el botón de **Compartir** (el cuadrado con la flecha hacia arriba).
3. Selecciona **Añadir a pantalla de inicio**.
4. Confirma el nombre y toca **Añadir**.

En ambos casos, una vez instalada, la app funciona sin conexión después de
haberse cargado la primera vez.

---

## 5. Copia de seguridad y restauración de datos

Desde **Configuración**:

- **Crear backup completo (ZIP)**: incluye perfil, rutinas, entrenamientos,
  ejercicios, comidas, peso, hábitos, fotos, thumbnails y un manifiesto de versión.
- **Importar backup**: valida todo el contenido antes de escribir y permite
  elegir entre combinar por ID o reemplazar todos los datos actuales.
- **Exportar a CSV**: genera archivos `.csv` (entrenamientos, comidas, peso y
  medidas, hábitos) para abrir en Excel, Google Sheets o Numbers.
- Los backups ZIP sí incluyen las fotos de progreso comprimidas.

## Funcionalidades destacadas

- Apariencia configurable con cuatro colores, densidad ajustable y secciones de Inicio visibles u ocultas.
- Objetivos editables de calorías, macros, agua, sueño, pasos, entrenamientos y registros de peso.
- Catálogo local de 150 alimentos frecuentes, selección por gramos, mililitros o porciones y cálculo automático de calorías desde los macros.
- Catálogo de ejercicios comunes, alta rápida dentro del entrenamiento y rutinas plegables con edición y agregado de ejercicios en el mismo flujo.
- Rutinas reutilizables y repetición rápida de entrenamientos.
- Steppers, referencia de la sesión anterior, check general sincronizado y temporizador de descanso directo sin confirmaciones.
- Progresión derivada por ejercicio: mejor peso, 1RM estimado y récords por repeticiones.
- Objetivos y resumen semanal, calendario de actividad y comparador de fotos.
- Unidades métricas e imperiales manteniendo almacenamiento normalizado.
- Recordatorios semanales mediante archivos `.ics` y funcionamiento offline.

## 6. ¿Dónde y cómo se guardan los datos?

Toda la información se guarda **localmente en tu dispositivo**, en una base
de datos del navegador llamada **IndexedDB** (gestionada mediante la
librería Dexie.js), dentro de una base llamada `fittrack-db`. Nada se envía
a internet ni a ningún servidor: la app no tiene backend.

Esto significa que:
- Los datos persisten aunque cierres la app o recargues la página.
- Los datos **son específicos de este navegador y este dispositivo**. Si
  usas la app en otro celular o borras los datos del navegador, no verás la
  misma información — por eso es importante exportar copias de seguridad
  periódicamente.
- Borrar el historial/datos de navegación de Chrome o Safari puede eliminar
  esta base de datos, así que evita usar el modo incógnito para el uso
  habitual de la app.

---

## Estructura del proyecto

```
fitapp/
├── public/icons/          Íconos de la PWA
├── src/
│   ├── components/
│   │   ├── layout/        AppShell (navegación inferior / barra lateral)
│   │   └── ui/             Card, Button, Input, Modal, ProgressBar, etc.
│   ├── db/                 Esquema Dexie, utilidades e datos de ejemplo
│   ├── hooks/               useProfile, useDarkMode, useToast, useConfirm…
│   ├── pages/               Dashboard, Workouts, WorkoutSession, Meals,
│   │                        WeightMeasures, Progress, Habits, Photos, Settings
│   ├── services/            Exportar/importar JSON, exportar CSV
│   ├── types/                Tipos TypeScript de todas las entidades
│   └── utils/                Fechas, cálculos (volumen, macros, promedios)
└── vite.config.ts           Configuración de Vite y de la PWA
```

## Verificación antes de usar en producción

Antes de dar por terminado el proyecto, comprueba localmente:

- [ ] `npm run build` compila sin errores.
- [ ] La navegación entre las 8 pantallas funciona (barra inferior en
      celular, barra lateral en pantallas grandes).
- [ ] Los datos se guardan en IndexedDB (Herramientas de desarrollador →
      Aplicación → IndexedDB → `fittrack-db`).
- [ ] Los datos persisten después de recargar la página.
- [ ] La exportación e importación de JSON funcionan de ida y vuelta.
- [ ] Tras `npm run build && npm run preview`, Chrome ofrece "Instalar
      aplicación" y la app abre sin conexión después de la primera carga.
- [ ] La interfaz se ve y funciona bien en una pantalla de celular (375px
      de ancho aprox.).

## Posibles mejoras futuras

- Sincronización opcional y cifrada entre dispositivos (siempre como
  función adicional, nunca obligatoria).
- Integración opcional futura con las fuentes nativas de salud del celular; el registro manual de sueño y pasos ya está disponible.
- Escaneo opcional y local de códigos de barras para alimentos envasados.
- Más porciones regionales y alimentos específicos de cada país hispanohablante.
