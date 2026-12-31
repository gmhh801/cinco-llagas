# Cinco Llagas · Contemplación 3D

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25745487.svg)](https://doi.org/10.5281/zenodo.25745487)

> *«La oración vocal ha de ir siempre acompañada y animada por la meditación; conviene rezar delante de un crucifijo que te inspire devoción, o tenerlo contigo, contemplarlo y besar la llaga correspondiente.»* — P. Pablo García, C.P., *«Nuestra» Pasión*

Aplicación web progresiva (**PWA**) y aplicación nativa para **Android (APK)**, **100 % offline-first**, hermana del [Devocionario Pasionista](https://github.com/gmhh801/devocionario-pasionista), dedicada a profundizar en la devoción propia de la **Congregación de la Pasión de Jesucristo (Misioneros Pasionistas)** mediante una **escena 3D interactiva en Three.js** sincronizada paso a paso con la oración.

- **Aplicación web (PWA 100 % offline):** https://gmhh801.github.io/cinco-llagas/
- **Aplicación Android (APK firmada con R8 + 3 widgets nativos, Android 6.0+):** [Descargar `Cinco-Llagas-3D-v1.2.0.apk`](https://github.com/gmhh801/cinco-llagas/releases/download/v1.2.0/Cinco-Llagas-3D-v1.2.0.apk) · [Ver lanzamientos](https://github.com/gmhh801/cinco-llagas/releases)
- **Versión actual:** `v1.2.0`
- **Edición digital, recopilación y diseño:** Geovani Misael Hernández ([ORCID `0009-0005-8161-5166`](https://orcid.org/0009-0005-8161-5166) · [Portafolio](https://gmhh801.github.io/))
- **Desarrollo técnico:** asistido por IA (Antigravity)

---

## Características principales

- **Escena 3D contemplativa en claroscuro (`src/scene/crucifixScene.js`):**
  - Escaneo fotogramétrico histórico del **Crucifijo italiano barroco en palisandro y madera de boj** (atr. Andrea Fantoni, c. 1700 — **The Hunt Museum**, licencia `CC BY 4.0`, optimizado a `2.5 MB` con WebP 2K + Draco 100 % offline en `public/modelos/crucifijo.glb`).
  - **Pegado automático por raycast a la superficie esculpida:** las 5 llagas quedan adheridas al milímetro sobre ambos empeines, ambas palmas y la costilla derecha desde cualquier ángulo de cámara.
  - **Cámara cinematográfica sincronizada** con cada misterio (*Pie izquierdo → Pie derecho → Mano izquierda → Mano derecha → Sagrado Costado*), iluminación cálida de vela votiva e incienso ascendente.
  - **Giroscopio contemplativo (activo por defecto, desactivable en `⚙`):** basado en el vector continuo de gravedad (`DeviceMotionEvent.accelerationIncludingGravity`) anclado a tu postura cómoda, sin saltos ni *gimbal lock*, con amplitud discreta alrededor de la llaga enfocada.
  - **Signo litúrgico de sangre en las heridas:** gotas carmesí sobrias que brotan lentamente desde cada herida (y **sangre y agua** en el Costado, Jn 19, 34), activo automáticamente los **viernes y durante la Hora Nona (15:00)**, o configurable de forma permanente en *Ajustes de oración*.
- **Oración sincronizada, silencio y atmósferas (`src/audio/meditationEngine.js`):**
  - **Audio neuronal Opus 100 % offline** para la *Forma tradicional* (*Nuevo Devoto de la Pasión*, pp. 234–236) y soporte completo para la modalidad *Con intenciones por 3 días* (*«Nuestra» Pasión*, P. Pablo García, C.P., pp. 194–198).
  - **Reproducción en segundo plano en Android y detección de volumen:** servicio nativo en primer plano (`mediaPlayback`) con notificación discreta y pausa rápida para continuar orando con la pantalla apagada o al minimizar la app, más aviso interactivo cuando el volumen multimedia del dispositivo está en silencio.
  - **Cuentas interactivas sincronizadas** al avanzar, retroceder o tocar manualmente, con **respuesta háptica nativa Android (`@capacitor/haptics`)** diferenciada para cada Gloria y Avemaría.
  - **Silencio contemplativo configurable** (`0 s`, `15 s`, `30 s`, `60 s`) tras proclamar cada llaga con anillo de respiración, cita bíblica y jaculatoria interior.
  - **Atmósferas locales Web Audio (0 KB):** *Capilla* (órgano modal pasionista), *Vigilia*, *Lluvia* y campanilla de monasterio.
- **Interfaz modular en 3 niveles y experiencia sin distracciones:**
  - **Nivel 1 · Esencial *(predeterminado)*:** el Crucificado 3D a pantalla completa, cero texto, botón translúcido `▶ / ⏸` con **anillo segmentado de los 5 Glorias** (y línea perimetral dorada decreciente si activas tiempo de silencio), botones discretos `↺` (con confirmación) y `⏭`, botón superior para **centrar y explorar libremente en 360°** e ícono `⚙` con deslizador de nivel, giroscopio contemplativo y háptica activados por defecto.
  - **Nivel 2 · Oración:** suma el texto de cada oración, las cuentas interactivas y el selector superior de las 5 Llagas.
  - **Nivel 3 · Profundo:** suma ficha contemplativa (Palabra de Dios, simbolismo y sentencias de **San Pablo de la Cruz**), **Modo Libre**, **Modo Oratorio**, control de velocidad y selector rápido de fondo sonoro.
  - **Tres widgets nativos de Android:**
    - **Contemplación (`4×2` redimensionable):** muestra la llaga sugerida del día con su jaculatoria, acento carmesí automático en viernes y Hora Nona (15:00), y botón **`▶ Orar`**.
    - **Cinco Símbolos (`1×1` transparente, sin texto):** ilumina en vivo la llaga que se está reproduciendo en segundo plano o la llaga recomendada del día.
    - **Velázquez (widget pictórico transparente):** muestra detalles en dominio público del *Cristo crucificado* de Diego Velázquez (Museo del Prado) sincronizados con tu llaga activa del día, la reproducción en vivo o el Rostro los domingos, con diálogo de elección al abrir.
  - **Reinicio inteligente cada 24 h (configurable en Opciones avanzadas):** conserva tu progreso durante la jornada y limpia cuentas automáticamente si transcurren 24 horas sin actividad.
  - **Identidad visual de la Colección Pasionista:** icono propio de cruz dorada con cinco destellos rubí sobre negro capilla (`#0B0808`), 15 mipmaps adaptativos de Android y banner Open Graph (`1200×630`) para compartir en WhatsApp y redes.
  - **Créditos y app hermana:** hoja dedicada en `⚙ Ajustes` con enlaces al ecosistema abierto y al **Devocionario Pasionista**.
  - **Opciones avanzadas del modelo 3D (separadas):** permite importar cualquier otro modelo `.glb` offline (IndexedDB) y calibrar sus 5 llagas con **cruceta de precisión `X, Y`**, vista previa de sangre y pegado automático por *raycast*.

---

## Instalación en Android (APK)

1. Descarga **[`Cinco-Llagas-3D-v1.2.0.apk`](https://github.com/gmhh801/cinco-llagas/releases/download/v1.2.0/Cinco-Llagas-3D-v1.2.0.apk)** desde la sección de [Releases](https://github.com/gmhh801/cinco-llagas/releases/tag/v1.2.0).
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
- **Obra pictórica del widget (`velazquez_*.webp`):** *Cristo crucificado* de **Diego Velázquez** (c. 1632, Museo Nacional del Prado, Madrid), detalles de las Cinco Llagas y del Rostro en dominio público (PD-Art, vía Wikimedia Commons).
- **Textos devocionales:** tradición litúrgica pasionista según *Nuevo Devoto de la Pasión* (Misioneros Pasionistas, México) y P. Pablo García Macho, C.P., *«Nuestra» Pasión* (Ediciones Misioneros Pasionistas, Provincia de Cristo Rey, México, 2015), más sentencias de las *Cartas de San Pablo de la Cruz*.
