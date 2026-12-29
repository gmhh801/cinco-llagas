# Cinco Llagas · Contemplación 3D

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25745487.svg)](https://doi.org/10.5281/zenodo.25745487)

> *«La oración vocal ha de ir siempre acompañada y animada por la meditación; conviene rezar delante de un crucifijo que te inspire devoción, o tenerlo contigo, contemplarlo y besar la llaga correspondiente.»* — P. Pablo García, C.P., *«Nuestra» Pasión*

Aplicación web progresiva (**PWA**) y aplicación nativa para **Android (APK)**, **100 % offline-first**, hermana del [Devocionario Pasionista](https://github.com/gmhh801/devocionario-pasionista), dedicada a profundizar en la devoción propia de la **Congregación de la Pasión de Jesucristo (Misioneros Pasionistas)** mediante una **escena 3D interactiva en Three.js** sincronizada paso a paso con la oración.

- **Aplicación web (PWA 100 % offline):** https://gmhh801.github.io/cinco-llagas/
- **Aplicación Android (APK firmada con R8, `4.5 MB`, Android 6.0+):** [Descargar `Cinco-Llagas-3D-v1.0.0.apk`](https://github.com/gmhh801/cinco-llagas/releases/download/v1.0.0/Cinco-Llagas-3D-v1.0.0.apk) · [Ver lanzamientos](https://github.com/gmhh801/cinco-llagas/releases)
- **Versión actual:** `v1.0.0`
- **Edición digital, recopilación y diseño:** Geovani Misael Hernández ([ORCID `0009-0005-8161-5166`](https://orcid.org/0009-0005-8161-5166) · [Portafolio](https://gmhh801.github.io/))
- **Desarrollo técnico:** asistido por IA (Antigravity)

---

## Características principales

- **Escena 3D contemplativa en claroscuro (`src/scene/crucifixScene.js`):**
  - Escaneo fotogramétrico histórico del **Crucifijo italiano barroco en palisandro y madera de boj** (atr. Andrea Fantoni, c. 1700 — **The Hunt Museum**, licencia `CC BY 4.0`, optimizado a `2.5 MB` con WebP 2K + Draco 100 % offline en `public/modelos/crucifijo.glb`).
  - **Pegado automático por raycast a la superficie esculpida:** las 5 llagas quedan adheridas al milímetro sobre ambos empeines, ambas palmas y la costilla derecha desde cualquier ángulo de cámara.
  - **Cámara cinematográfica sincronizada** con cada misterio (*Pie izquierdo → Pie derecho → Mano izquierda → Mano derecha → Sagrado Costado*), iluminación cálida de vela votiva e incienso ascendente.
  - **Giroscopio contemplativo opcional (desactivado por defecto):** basado en el vector continuo de gravedad (`DeviceMotionEvent.accelerationIncludingGravity`) anclado a tu postura cómoda, sin saltos ni *gimbal lock*, con amplitud discreta alrededor de la llaga enfocada.
  - **Signo litúrgico de sangre en las heridas:** gotas carmesí sobrias que brotan lentamente desde cada herida (y **sangre y agua** en el Costado, Jn 19, 34), activo automáticamente los **viernes y durante la Hora Nona (15:00)**, o configurable de forma permanente en *Ajustes de oración*.
- **Oración sincronizada, silencio y atmósferas (`src/audio/meditationEngine.js`):**
  - **Audio neuronal Opus 100 % offline** para la *Forma tradicional* (*Nuevo Devoto de la Pasión*, pp. 234–236) y soporte completo para la modalidad *Con intenciones por 3 días* (*«Nuestra» Pasión*, P. Pablo García, C.P., pp. 194–198).
  - **Cuentas interactivas sincronizadas** al avanzar, retroceder o tocar manualmente, con **respuesta háptica nativa Android (`@capacitor/haptics`)** diferenciada para cada Gloria y Avemaría.
  - **Silencio contemplativo configurable** (`0 s`, `15 s`, `30 s`, `60 s`) tras proclamar cada llaga con anillo de respiración, cita bíblica y jaculatoria interior.
  - **Atmósferas locales Web Audio (0 KB):** *Capilla* (órgano modal pasionista), *Vigilia*, *Lluvia* y campanilla de monasterio.
- **Profundización espiritual y experiencia sin distracciones:**
  - Ficha contemplativa por cada llaga con pasaje bíblico, simbolismo espiritual y sentencias verificadas de **San Pablo de la Cruz** (*Cartas a los Laicos*).
  - **Modo Contemplación Libre**, **Modo Oratorio** (oculta toda la interfaz), cortinilla de inicio ligera en paralelo con la carga Draco, pantalla de bienvenida al primer inicio y mini-tutorial interactivo vivo de 3 pasos.
  - **Opciones avanzadas del modelo 3D (separadas de los Ajustes de oración):** permite importar cualquier otro modelo `.glb` offline (IndexedDB) y calibrar sus 5 llagas con un toque.

---

## Instalación en Android (APK)

1. Descarga **[`Cinco-Llagas-3D-v1.0.0.apk`](https://github.com/gmhh801/cinco-llagas/releases/download/v1.0.0/Cinco-Llagas-3D-v1.0.0.apk)** desde la sección de [Releases](https://github.com/gmhh801/cinco-llagas/releases/tag/v1.0.0).
2. Ábrela desde tu gestor de descargas en Android (si es la primera vez, permite *Instalar aplicaciones desconocidas*).
3. Funciona **100 % sin conexión** (`com.pasionistasreg.cincollagas`, `minSdk 23`, `targetSdk 35`, compilada con R8).

---

## Desarrollo local, compilación y benchmarks

```bash
npm install
npm run dev              # Servidor local Vite
npm run build            # Compila PWA en dist-web/
./deploy-pages.sh        # Despliega dist-web/ en GitHub Pages (gh-pages)
./build-apk.sh           # Compila y firma la APK release con R8 en dist/
./benchmark-android.sh   # Mide arranque en frío, RAM PSS y gfxinfo vía ADB
```

---

## Créditos, fuentes y licencia

- **Código fuente de la aplicación** (HTML, CSS, JavaScript, escena Three.js, motor de audio y capa Capacitor): licencia **GNU General Public License v3.0 o posterior (`GPL-3.0-or-later`)** — ver [LICENSE](LICENSE).
- **Modelo 3D del Crucifijo (`public/modelos/crucifijo.glb`):** *Crucifix* (Italian rosewood and boxwood crucifix, attributed to Andrea Fantoni, ca. 1700), escaneo 3D de **The Hunt Museum** (Limerick, Irlanda), archivado en Zenodo (`record/18948596`) bajo licencia **Creative Commons Attribution 4.0 International (`CC BY 4.0`)**, optimizado para WebGL móvil (WebP 2K + compresión Draco).
- **Textos devocionales:** tradición litúrgica pasionista según *Nuevo Devoto de la Pasión* (Misioneros Pasionistas, México) y P. Pablo García Macho, C.P., *«Nuestra» Pasión* (Ediciones Misioneros Pasionistas, Provincia de Cristo Rey, México, 2015), más sentencias de las *Cartas de San Pablo de la Cruz*.
