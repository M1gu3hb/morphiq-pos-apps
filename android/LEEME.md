# App de Android

Capacitor 7.6.10 + un plugin propio en Kotlin (`MorphiqApp`). Abre sólo el POS de producción del
cliente y le entrega a la impresora los bytes que arma la página. Contrato: `../puente/contrato.d.ts`.

## Construir

Requisitos: Node 24, JDK 21 y el SDK de Android (`platforms/android-36`). Si falta `ANDROID_HOME`,
los guiones usan `%LOCALAPPDATA%\Android\Sdk`.

```bash
cd android
npm install
MORPHIQ_FIRMA="<ruta>/firma.properties" npm run construir -- don-poncho         # APK firmada → salida/
MORPHIQ_FIRMA_<ID>="<ruta>/firma.properties" npm run construir -- <cliente>     # otro cliente → salida-<id>/ (p. ej. MORPHIQ_FIRMA_MORPHIQ)
npm run probar -- <cliente>                                               # pruebas JVM (JUnit)
```

`firma.properties` (llaves `storeFile`, `storePassword`, `keyAlias`, `keyPassword`) vive FUERA del
repo; sin `MORPHIQ_FIRMA` el build `release` se detiene con un mensaje y nunca firma con la llave de
depuración. la carpeta del cliente (`salida/` en don-poncho, `salida-<id>/` en los demás; construir uno no toca lo de otro) queda con `POS-<cliente>-<version>.apk` y `android.json` (con el sha256 real),
que se sube al canal de GitHub Releases del cliente.

## Variante de depuración (sólo para Miguel y para quien depura)

`npm run construir:depuracion -- <cliente>` (o `node scripts/construir.mjs <cliente> --depuracion`) corre `assembleDebug` y deja
`salida-<id>/…-depuracion.apk` (`salida/` en don-poncho). Es OTRA app: paquete `<appId>.debug`, nombre «<nombre del cliente> ·
depuración», firmada con la llave de depuración local de Android (no pide `MORPHIQ_FIRMA`), con el WebView
depurable (`chrome://inspect` por USB) y sin buscar actualizaciones. La `release` nunca es depurable
(`debuggable false` y `setWebContentsDebuggingEnabled(BuildConfig.DEBUG)`; lo vigila `pruebas/construccion.test.mjs`).

**NUNCA se sube al canal de actualización ni se instala al personal.** El guion no escribe `android.json` para ella.

## Pruebas

`npm run probar` (JUnit de la lógica) y `npm run probar:puente` (el guion del puente, las sondas de
compatibilidad y el guion de construcción).

## Cómo está armado

- Todo lo del cliente sale de `generado/cliente.json` (lo deja `scripts/preparar-cliente.mjs` de la
  raíz). `scripts/preparar.mjs` escribe `capacitor.config.json` y los recursos de Android del cliente
  (nombre, colores, ícono, acceso directo); Gradle lee de ahí `applicationId`, versión, dominio, URL
  y canal de actualización.
- Sin `server.url` en `capacitor.config.json`: con él, Capacitor 7 sólo sirve en local la página de
  error y Diagnóstico no abriría. `MainActivity` carga el POS (`cliente.url`) y las pantallas
  internas viven en `https://localhost`.
- `src/main/java/mx/morphiq/pos/app/logica/`: lo puro (origen permitido, cola, ESC/POS, versiones,
  ajustes, errores, red) con pruebas JVM. `hardware/`: USB y Bluetooth. `puente/`: el plugin, la
  inyección de `window.MorphiqApp` (`assets/morphiq-app-puente.js`) y los diálogos.
- Probar en un aparato: instalar la APK, abrir Diagnóstico (primer arranque o mantener presionado el
  ícono) y usar «Página de prueba» y «Abrir cajón» en cada impresora.
