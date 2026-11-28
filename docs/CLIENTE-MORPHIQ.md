# Cliente «Morphiq» (el maestro) en las apps de Windows y Android

PAR-2, fase 3. Rama `par2/cliente-morphiq`. El maestro es un cliente más de este repo: `clientes/morphiq.json`
(id `morphiq`, «Morphiq POS», appId `mx.morphiq.pos.maestro`, `https://www.pos-mh-astral-systems.com`, canal
`canal-morphiq`, releases `morphiq-vX.Y.Z`, firma «Hecho por MORPHIQ»). Nada de Don Poncho se tocó:
`clientes/don-poncho.json`, `clientes/don-poncho/`, su canal, sus releases y su página son los mismos.

En el maestro la marca que ve el cliente final dentro del POS es la de cada negocio; la app sólo lleva la de
Morphiq en su ícono, su nombre y sus pantallas internas (Diagnóstico, Sin internet, Acerca de).

## 1 · Qué se hizo

| # | Commit | Qué |
| --- | --- | --- |
| F3.1 | merge de `origin/dp-24-permiso-usb` | El filtro `USB_DEVICE_ATTACHED` (clases 7 y 255) es genérico: no trae nada del cliente. Se trajo con merge para que el maestro quede al nivel de Don Poncho en impresión USB. Sin subir la versión (falta probarlo en el aparato, igual que en esa rama). |
| F3.2 | `clientes/morphiq*`, `preparar-cliente.mjs`, `estilos.css` | La ficha, el ícono y el logo; los colores de las pantallas salen de la ficha; el nombre se valida como carpeta de Windows. |
| F3.3 | `electron/`, `android/`, `puente/` | Lo fijo en código compartido pasa a salir de la ficha (ver inventario) y pruebas con cada cliente. |
| F3.4 | `descargas/`, docs | La página de descargas por cliente (GitHub falso por cliente, construcción sin tocar GitHub, e2e por cliente) y estos documentos. |

### Marca de Morphiq

- Ícono (`clientes/morphiq/icono-512.png`, 512×512) y logo (`logo.png`, 600×600): el logo de Morphiq (sólo el
  isotipo, `LOGO.png`) centrado, con margen (74 % y 76 % del lado) sobre un cuadrado claro `#eef2f8`, porque la M es
  negra y se perdería en un fondo oscuro. No se usó el wordmark: es de letras plateadas sobre transparente y no
  cabe en un cuadrado.
- Colores sacados de los píxeles del propio logo: acento `#0166e4` (el azul del aro), fondo `#1a1d23` (el negro de
  la M), texto `#eef2f8`. Contraste del texto sobre el acento 4.65 (AA; el de Don Poncho es 4.75) y del texto
  sobre el fondo mayor a 7: lo vigila una prueba.
- El logo original vive fuera del repo; aquí sólo van los dos PNG derivados.

### Dominio permitido y redirecciones del mismo sitio

- `dominio` es `www.pos-mh-astral-systems.com`, **host exacto**. La app arranca en esa URL, así que el apex
  (que redirige a `www`) no hace falta y no se abre.
- Qué pasa si algo apunta al apex: dentro de la app (pantalla completa) la navegación se **bloquea**; con la
  ventana normal se abre en el navegador del sistema. No hay bucle: el POS ya está en `www`. Sólo fallaría si la
  propia web redirigiera de `www` hacia el apex (al revés de lo acordado); entonces habría que decidirlo con la
  dirección, no abrir el apex a ciegas.
- Pruebas: el puente (Electron y Android) se expone a `www.pos-mh-astral-systems.com` y se niega al dominio de Don
  Poncho, al apex sin `www.`, a subdominios, a `http`, a puertos ajenos y a los trucos de URL
  (`electron/pruebas/clientes.test.js`, `OrigenPorClienteTest.kt`).

## 2 · Inventario de lo del cliente fuera de `clientes/`

Origen: `git grep` de «Don Poncho», `don-poncho`, `donponcho`, `vercel.app` y los tres colores sobre `origin/main`.

| Archivo:línea (en `origin/main`) | Qué era | Qué se hizo |
| --- | --- | --- |
| `compartido/pantallas/estilos.css:3-5` | Los colores de Don Poncho como valores de las pantallas | Marcadores que `preparar-cliente` llena con `colores` de la ficha. Con don-poncho sale el mismo archivo. Los tres tintes de respaldo para navegadores sin `color-mix` (`:6-8`) son grises neutros de fondo oscuro y viven en `preparar-cliente.mjs` (`TINTES_DE_RESPALDO`); no son de ningún cliente. |
| `electron/principal/ventana.js:53` | `backgroundColor: '#161614'` | `cliente.colores.fondo`. |
| `electron/principal/archivos.js:21` (y comentarios `:5`, `:161`) | Carpeta de los cortes `Documentos\POS Don Poncho\Cortes` fija | `crearArchivos({ carpetaDeLaApp })`, con `cliente.nombre`; sin nombre válido (o con una ruta) no arranca. `preparar-cliente` valida que el nombre sirva de carpeta de Windows. |
| `electron/principal/humo.js:269` | La prueba de humo buscaba «POS Don Poncho» | El nombre del cliente. |
| `electron/herramientas/preparar.js:2,6`, `construir.js` | `don-poncho` por omisión | Se dice el cliente (argumento o `CLIENTE`); sin él, error. Así no se arma la app de uno creyendo que es la de otro. |
| `android/package.json:7-9`, `scripts/probar.mjs:11`, `construir.mjs:5,15,42`, `preparar.mjs:5` | `don-poncho` por omisión y en los ejemplos | Sin cliente por omisión (`npm run construir -- <cliente>`); ejemplos genéricos. `construir.mjs` ya no confunde `--depuracion` con el cliente. |
| `android/LEEME.md:25-26` | Ejemplo con Don Poncho | Genérico. |
| `descargas/herramientas/github-falso.mjs:13-21` | Prefijo, instaladores y canal de Don Poncho fijos | Salen de la ficha (`CLIENTE`). |
| `descargas/e2e/*.spec.mjs`, `playwright.config.mjs` | Nombres, tag y dominio de Don Poncho | Salen de la ficha (`e2e/cliente.mjs`, `CLIENTE`). |
| `descargas/construir.mjs:5,52`, `LEEME.md`, `humo.mjs:6`, `servidor-local.mjs:6` | Ejemplos con Don Poncho | Genéricos; el LEEME conserva lo de Don Poncho como «Don Poncho: …». |
| `puente/contrato.d.ts:18,298,300`, `README.md:33` | `Documentos\POS Don Poncho\Cortes` | `Documentos\<nombre del cliente>\Cortes` (y su prueba del contrato). |
| `README.md:16`, `INSTALAR.md` | Página y guía sólo de Don Poncho | Hablan «del cliente»; lo de Don Poncho se queda como ejemplo. |
| `android/.../ActualizadorAndroid.kt:39`, `EscPos.kt:36`, `descargas/src/releases.mjs:73-74`, `cliente.mjs:44` | Ejemplos dentro de comentarios y de un mensaje de error | **Se quedan**: son ejemplos, no valores. |
| Pruebas con datos de ejemplo de Don Poncho (`electron/pruebas/*.test.js`, `android/pruebas/construccion.test.mjs`, `descargas/pruebas/{app,releases,formato-y-cliente}.test.mjs`, `OrigenPermitidoTest.kt`, `EscPosTest.kt`, `ActualizacionTest.kt`) | Fixtures de código genérico | **Se quedan** (son pruebas de Don Poncho y de las funciones genéricas). La cobertura por cliente está en `clientes.test.js`, `clientes.test.mjs` (android y descargas), `OrigenPorClienteTest.kt` y `scripts/pruebas/`. |
| `clientes/don-poncho.json`, `clientes/don-poncho/` | Ficha, ícono y logo de Don Poncho | **No se tocan.** |

Lo que no tuvo que cambiar: el código Kotlin y el de Android ya eran genéricos (`BuildConfig`/`generado/cliente.json`);
`descargas/src/*` ya recibía todo de la ficha.

## 3 · Evidencia (comando → resultado)

Todas las cifras son de esta máquina; «antes» es `origin/main` (con el mismo cliente), «después» es esta rama.

### Don Poncho no cambia, byte por byte

```
bash D:/mpos-tmp/par2/apps/generar.sh <árbol de origin/main> D:/mpos-tmp/par2/apps/antes   don-poncho
bash D:/mpos-tmp/par2/apps/generar.sh <árbol de la rama>     D:/mpos-tmp/par2/apps/despues don-poncho
diff -r D:/mpos-tmp/par2/apps/antes D:/mpos-tmp/par2/apps/despues      →  (vacío)
```

`generar.sh` corre `scripts/preparar-cliente.mjs don-poncho`, `android/scripts/preparar.mjs don-poncho` (recursos de
Android y `capacitor.config.json`) y `descargas/construir.mjs` (`.vercel/output` completo: función empacada, `config.json`,
imágenes y rutas) y copia todo a las dos carpetas (43 archivos). Los dos árboles se sacaron con `git archive`
(así no cuentan las diferencias de fin de línea del checkout de Windows). Dos precisiones:
- `config.json` de la función lleva dos marcas de hora (`construidoEn`, `obtenidaEn`); se quitan antes de comparar
  (dos corridas seguidas del mismo árbol ya difieren sólo en ellas).
- La construcción de `descargas/` lee GitHub. Para no tocarlo, las dos corridas usan el mismo GitHub falso local; para
  poder hacerlo, el «antes» lleva el mismo cambio de `construir.mjs` que la rama (leer los ajustes de prueba y
  la carpeta de salida). Es el único parche al «antes».

### Pruebas, antes y después

| Juego | `origin/main` + don-poncho (antes) | Rama + don-poncho | Rama + morphiq |
| --- | --- | --- | --- |
| Electron (`npm test`) | 125 pruebas, 123 ok, 0 fallan, 2 omitidas | 139, 138 ok, 0 fallan, 1 omitida | 139, 138 ok, 0 fallan, 1 omitida |
| Android, guion y construcción (`npm run probar:puente`) | 39 ok | 52 ok (3 son del DP-24 que trajo el merge, 10 nuevas) | 52 ok |
| Android JUnit (`npm run probar -- <cliente>`) | 132 ok, 0 fallan | 134 ok, 0 fallan | 134 ok, 0 fallan |
| Descargas, unitarias (`npm test`) | 48 ok | 58 ok | 58 ok |
| Descargas, e2e Playwright (`CLIENTE=<id> npm run e2e`) | 14 pruebas (no se pudo correr: ver abajo) | 14 ok | 14 ok |
| `scripts/pruebas` (`npm test` en la raíz) | no existía | 7 ok | 7 ok |

- Electron «omitidas»: antes 2 (el ayudante y los fuses se omiten si no hay `ayudante.exe` compilado); ahora la del
  ayudante corre y pasa porque se compiló al construir el `.exe`. La de los fuses sigue omitida (no hay
  `electron.exe` en el lugar que busca).
- El e2e de `origin/main` construye la página leyendo el GitHub de verdad y espera enlaces a él; sin tocar GitHub no
  se puede correr tal cual. Su lista (`playwright test --list`) son 14 pruebas, las mismas 14 de la rama; en la rama
  la construcción es contra un GitHub falso (`npm run build:local`) y el test «GitHub caído» comprueba la versión
  «de fábrica» de esa construcción.
- «Con el cliente»: las pruebas de Electron y de Android se corrieron con `generado/` de ese cliente preparado, y las
  que importan (`clientes.test.*`, `OrigenPorClienteTest.kt`) recorren **todas** las fichas de `clientes/`.

### Pruebas nuevas con el puente simulado (cada una corre con don-poncho y con morphiq)

- `electron/pruebas/clientes.test.js`: ventana (nombre y fondo del cliente); puente expuesto sólo a su dominio y
  `ORIGEN` para el del otro cliente, subdominios, `http`, `about:blank` y el apex sin `www.`; navegación y permisos
  (cámara sólo para su dominio); cortes en `Documentos\<nombre>\Cortes`; **ticket, cajón y página de prueba por el
  ayudante simulado** con el nombre del cliente y sin el del otro; las herramientas no tienen cliente por omisión.
  (Las pruebas de impresora de red, USB y Bluetooth simuladas que ya existían —`red.test.js`, `servicio.test.js`,
  `driver.test.js` y los `*Test.kt` de transportes— no dependen del cliente y siguen en verde.)
- `android/pruebas/clientes.test.mjs`: Capacitor (`allowNavigation` sólo el dominio, fondo, WebView no depurable),
  recursos de Android, acceso directo al paquete del cliente (y al de depuración), nombre del APK y ficha de
  actualización, `preparar` a una carpeta temporal, y que los guiones no fijan cliente.
- `OrigenPorClienteTest.kt` (JUnit): lee las fichas reales y comprueba el origen permitido de cada una.
- `descargas/pruebas/clientes.test.mjs`: la página de cada cliente (nombre, firma, colores, POS en iPhone, enlaces al
  prefijo de su tag, contraste AA) sin nada de los demás, y `construir.mjs` contra un GitHub falso por cliente.
- `scripts/pruebas/preparar-cliente.test.mjs`: con morphiq no queda nada de Don Poncho en lo generado (nombre,
  dominio, appId, canal, colores, ícono), y al revés; colores por ficha; el nombre como carpeta de Windows.

### Mutantes (se rompió a mano la línea que arregla; la prueba se puso roja; se restauró)

| Línea rota | Prueba que se puso roja |
| --- | --- |
| `estilos.css`: `--fondo: {{fondo}}` → `#161614` | «Morphiq: lo generado no lleva NADA de Don Poncho» y «los colores salen del cliente» |
| `preparar-cliente.mjs`: no empujar el motivo del nombre | «el nombre … debe servir como carpeta de Windows» |
| `archivos.js`: carpeta `'POS Don Poncho'` fija otra vez | «la carpeta de los cortes es la del CLIENTE» y «sin nombre de carpeta…» |
| `ventana.js`: `backgroundColor: '#161614'` | `[morphiq] la ventana lleva el nombre y el color…` |
| `origen.js`: aceptar cualquier host que termine igual | los 3 de puente y navegación de ambos clientes |
| `electron/herramientas/preparar.js`: `|| 'don-poncho'` | «las herramientas de construcción no tienen cliente por omisión» |
| `android/scripts/probar.mjs`: `?? 'don-poncho'` | «los guiones de Android no tienen cliente por omisión» |
| `OrigenPermitido.kt`: `endsWith` en vez de host exacto | `OrigenPorClienteTest` y 2 de `OrigenPermitidoTest` |
| `descargas/src/cliente.mjs`: `-Setup-` → `-Instalador-` | «construir.mjs … deja su página lista» |
| `descargas/src/cliente.mjs`: prefijo fijo `don-poncho-v` | «construir.mjs … deja su página lista» (morphiq) |

## 4 · Cómo se compiló (sin firmar y sin publicar)

- **Windows, hecho:** `node herramientas/construir.js morphiq` (en `electron/`) → `salida/Morphiq-POS-Setup-1.0.2.exe`
  (121 980 177 bytes), su `.blockmap` y `latest.yml` (anuncia 1.0.2). Sin firma de código, como el de Don Poncho. Dentro
  del `app.asar`: `generado/cliente.json` es el de Morphiq y no hay rastro de Don Poncho en lo propio de la app
  (se revisó con `asar extract` y `grep`; quedaban dos comentarios de `archivos.js`, ya corregidos en el código; el `.exe` de prueba es anterior a esa corrección). Los instaladores
  no se subieron al repo (`salida/` está en `.gitignore`).
- **Android, hecho hasta la depuración:** `npm run construir:depuracion -- morphiq` →
  `salida/Morphiq-POS-1.0.2-depuracion.apk` (4 608 060 bytes). `aapt dump badging`: paquete
  `mx.morphiq.pos.maestro.debug`, versión 1.0.2-depuracion (código 4), nombre «Morphiq POS · depuración», con el
  filtro USB. **No se construyó el `.apk` de release**: pide el keystore (`MORPHIQ_FIRMA`), que no se tocó.

## 5 · Pasos para la dirección (sin secretos)

Versión propuesta para el primer release: **1.0.2 (versionCode 4)**. `version.json` es de todos los clientes: subirlo
cambiaría también lo generado para Don Poncho, y eso no se tocó en esta fase. El tag es `morphiq-v1.0.2` y el canal
`canal-morphiq`.

Desde la raíz del repo (`morphiq-pos-apps`), con la rama ya integrada:

```bash
# 0 · Pruebas (opcional pero recomendado)
npm test
(cd electron && npm ci && npm test)
(cd android && npm ci && npm run probar:puente && npm run probar -- morphiq)
(cd descargas && npm ci && npm test && CLIENTE=morphiq npm run build:local && CLIENTE=morphiq npm run e2e)

# 1 · Preparar el cliente (lo hacen solos los comandos de abajo; sirve para revisar lo generado)
node scripts/preparar-cliente.mjs morphiq

# 2 · Windows: instalador, latest.yml y blockmap en electron/salida/
(cd electron && npm ci && npm run construir -- morphiq)

# 3 · Android: APK firmada y android.json en android/salida/
#     firma.properties (storeFile, storePassword, keyAlias, keyPassword) vive FUERA del repo
(cd android && npm ci && MORPHIQ_FIRMA="<ruta>/firma.properties" MORPHIQ_NOTAS="Primera versión de Morphiq POS" npm run construir -- morphiq)

# 4 · Huellas: una carpeta con los dos instaladores y su SHA256SUMS.txt (formato «huella *archivo»)
mkdir -p salida-morphiq
cp electron/salida/Morphiq-POS-Setup-1.0.2.exe electron/salida/Morphiq-POS-Setup-1.0.2.exe.blockmap electron/salida/latest.yml salida-morphiq/
cp android/salida/Morphiq-POS-1.0.2.apk android/salida/android.json salida-morphiq/
(cd salida-morphiq && sha256sum --binary Morphiq-POS-Setup-1.0.2.exe Morphiq-POS-1.0.2.apk > SHA256SUMS.txt)

# 5 · El canal de actualización: lo que leen las apps instaladas (latest.yml, android.json y los dos instaladores)
gh release create canal-morphiq --repo M1gu3hb/morphiq-pos-apps --latest=false \
  --title "Canal de actualización de Morphiq POS" --notes "Archivos que leen las apps de Morphiq POS para actualizarse. No es una descarga: ver morphiq-vX.Y.Z." \
  salida-morphiq/latest.yml salida-morphiq/android.json \
  salida-morphiq/Morphiq-POS-Setup-1.0.2.exe salida-morphiq/Morphiq-POS-Setup-1.0.2.exe.blockmap salida-morphiq/Morphiq-POS-1.0.2.apk

# 6 · El release de la versión: de aquí baja la página de descargas
gh release create morphiq-v1.0.2 --repo M1gu3hb/morphiq-pos-apps --title "Morphiq POS 1.0.2" --notes "Primera versión de Morphiq POS para Windows y Android." \
  salida-morphiq/Morphiq-POS-Setup-1.0.2.exe salida-morphiq/Morphiq-POS-Setup-1.0.2.exe.blockmap salida-morphiq/Morphiq-POS-1.0.2.apk salida-morphiq/SHA256SUMS.txt
```

Versiones siguientes: construir (pasos 2 a 4), subir al canal con `gh release upload canal-morphiq <archivos> --clobber`
(`latest.yml` y `android.json` **al final**, cuando ya están los instaladores) y crear `morphiq-vX.Y.Z` como en el paso 6.
Los `.exe` y los `.apk` del canal son los que descargan las apps al actualizarse (la URL del instalador es relativa al
canal); los del release `morphiq-vX.Y.Z` son los de la página.

Firmar el APK: Android sólo deja actualizar encima si se firma siempre con la misma llave. Hay que decidir ya si se usa
la misma que la de Don Poncho o una de Morphiq, porque después no se puede cambiar sin que se desinstale la app.

### Página de descargas de Morphiq (Vercel)

La construye y la despliega la dirección en un proyecto de Vercel propio. **Primero tiene que existir el canal**
(paso 5): al construir se lee la versión vigente, y si no hay ninguna la construcción falla a propósito.

- Nombre sugerido del proyecto: `morphiq-apps` (equipo `mh-astral-systems`), repo `M1gu3hb/morphiq-pos-apps`, rama `main`.
- *Root Directory*: `descargas`. *Framework*: Other.
- *Install Command*: `npm ci`. *Build Command*: `npm run build` (los dos ya vienen en `descargas/vercel.json`).
- *Output*: no hay carpeta de salida que poner: `construir.mjs` deja todo en `.vercel/output` (Build Output API:
  estáticos en `static/` y una función en `functions/index.func/`).
- Variable de entorno: `CLIENTE=morphiq` (no es secreta). No hay tokens ni secretos.
- `descargas/vercel.json` (sin cambios): `ignoreCommand` evita desplegar si no cambió `descargas/` ni `clientes/`.
- Comando de construcción local para revisar: `cd descargas && CLIENTE=morphiq npm run build:local`
  (contra un GitHub falso, página de prueba, no se despliega) y, ya desplegada,
  `CLIENTE=morphiq BASE_URL=<la página> npm run e2e` y `BASE_URL=<la página> npm run humo`.
- Volver atrás: *Instant Rollback* en Vercel, como el de Don Poncho.

## 6 · Lo que no se cerró

- **`.apk` de release y su firma:** no se construyó (pide keystore). La de depuración sí.
- **Pruebas contra el POS real:** `npm run humo` de Electron abre el POS de producción y no se corrió (sin red a
  producción en esta fase); tampoco se probó el `.exe` ni el `.apk` en un aparato ni con una impresora real. La
  impresión se probó con el puente simulado.
- **El apex** (`pos-mh-astral-systems.com`): no se abre en la app a propósito (ver arriba); no se comprobó que
  redirija a `www` porque eso es mirar la producción.
- **Página de descargas de Morphiq:** probada en local con GitHub falso; no se desplegó ni se probó contra el canal
  real (no existe todavía).
- **e2e de `origin/main`:** no se pudo correr tal cual (construye contra GitHub); ver la tabla.
- **Una lectura a GitHub que no debía:** al armar la comparación del «antes» (la primera corrida), `construir.mjs` de
  `origin/main` leyó los releases públicos de este repo (sólo GET, sin token, nada se escribió) porque aún no tenía
  forma de apuntar a un GitHub falso. Se detectó y las corridas que valen usan el falso. Además `electron-builder`
  bajó de su caché/Internet el zip de Electron al empaquetar el `.exe`.

## 7 · Lo que también le aplica a Don Poncho

- El filtro USB del DP-24 ya es suyo (viene de su rama): el merge sólo lo iguala en el maestro. Sigue sin subir de versión.
- Las apps de Don Poncho no cambian en nada observable; lo que sí cambia al integrar esta rama:
  - los comandos de construcción **ya no tienen cliente por omisión**: `npm run construir -- don-poncho` (Android y
    Windows) o `CLIENTE=don-poncho` (descargas);
  - el nombre de la carpeta de los cortes sigue siendo «POS Don Poncho» (sale ahora de su `nombre`), y `nombre` pasó a
    validarse como carpeta de Windows (el de Don Poncho es válido);
  - `descargas/vercel.json` mira `clientes/`: al agregar `clientes/morphiq*` el proyecto de Don Poncho volverá a
    desplegar una vez la misma página (inofensivo).
- Si Don Poncho quiere la misma comprobación por cliente que se agregó aquí (`clientes.test.*`, `scripts/pruebas`),
  ya la tiene al integrar esta rama: corre sobre las dos fichas.
