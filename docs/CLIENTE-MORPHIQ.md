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
bash <carpeta-de-trabajo>/generar.sh <árbol de origin/main> <carpeta-de-trabajo>/antes   don-poncho
bash <carpeta-de-trabajo>/generar.sh <árbol de la rama>     <carpeta-de-trabajo>/despues don-poncho
diff -r <carpeta-de-trabajo>/antes <carpeta-de-trabajo>/despues      →  (vacío)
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

- **Windows, hecho:** `node herramientas/construir.js morphiq` (en `electron/`) → `salida-morphiq/Morphiq-POS-Setup-1.0.2.exe`
  (121 980 177 bytes), su `.blockmap` y `latest.yml` (anuncia 1.0.2). Sin firma de código, como el de Don Poncho. Dentro
  del `app.asar`: `generado/cliente.json` es el de Morphiq y no hay rastro de Don Poncho en lo propio de la app
  (se revisó con `asar extract` y `grep`; quedaban dos comentarios de `archivos.js`, ya corregidos en el código; el `.exe` de prueba es anterior a esa corrección). Los instaladores
  no se subieron al repo (`salida/` y `salida-*/` están en `.gitignore`).
- **Android, hecho hasta la depuración:** `npm run construir:depuracion -- morphiq` →
  `salida-morphiq/Morphiq-POS-1.0.2-depuracion.apk` (4 608 060 bytes). `aapt dump badging`: paquete
  `mx.morphiq.pos.maestro.debug`, versión 1.0.2-depuracion (código 4), nombre «Morphiq POS · depuración», con el
  filtro USB. **No se construyó el `.apk` de release**: pide el keystore (`MORPHIQ_FIRMA_MORPHIQ`), que no se tocó.

## 5 · Pasos para la dirección (sin secretos)

Versión propuesta para el primer release: **1.0.2 (versionCode 4)**. `version.json` es de todos los clientes: subirlo
cambiaría también lo que arma Don Poncho en su próxima construcción (no su canal ya publicado), y eso no se tocó. El
tag es `morphiq-v1.0.2` y el canal `canal-morphiq`.

### Orden completo de publicación (y qué no se puede deshacer)

| # | Paso | Se deshace |
| --- | --- | --- |
| 0 | Pruebas y `preparar` | Sí (no publica nada) |
| 1 | **Crear la llave propia del maestro y escribir su huella pública en la ficha** | **IRREVERSIBLE**: ver abajo |
| 2 | `.exe` (Windows) | Sí (es un archivo local) |
| 3 | APK firmada (Android) | Sí mientras no se instale; la llave que la firma, no |
| 4 | `SHA256SUMS.txt` | Sí |
| 5 | Canal `canal-morphiq` | **Difícil de deshacer** con apps instaladas: lo que digan `latest.yml` y `android.json` lo siguen las apps |
| 6 | Release `morphiq-v1.0.2` | Sí (se borra el release) |
| 7 | Proyecto de Vercel `morphiq-apps` | Sí (*Instant Rollback* o borrar el proyecto) |

- **Irreversible: la llave con la que se firma la APK.** Una vez que una APK firmada con ella está instalada en un
  aparato, Android sólo deja actualizar encima con la MISMA llave; cambiarla obliga a desinstalar y reinstalar. Y si se
  pierde, esas instalaciones no se pueden actualizar nunca. Respaldo de la llave: fuera del repo y fuera de esta
  máquina, antes de publicar nada.
- **Difícil de deshacer: el canal.** Con apps instaladas, un `latest.yml` o un `android.json` equivocado (de otro
  cliente, con otra versión) se propaga solo a todas. Suban siempre desde la carpeta del cliente
  (`electron/salida-morphiq/`, `android/salida-morphiq/`; `salida/` es sólo de Don Poncho) y revisen que el archivo sea
  el suyo antes de subir.
- El resto (releases, proyecto de Vercel) se borra o se revierte.

### La llave propia del maestro (paso 1)

El maestro firma con **su propia llave**, distinta de la de Don Poncho: cada app tiene su radio de daño y su ciclo de
vida. Comandos (sin valores; la contraseña y la ruta las escribe la dirección, nunca van al repo ni a un registro):

```bash
# 1a · Crear el keystore (fuera del repo). Pide la contraseña en la terminal. Con -storetype PKCS12 (el formato
#      que usa Java 9 en adelante) la llave y el almacén comparten UNA sola contraseña.
keytool -genkeypair -v -storetype PKCS12 -keystore "<ruta-fuera-del-repo>/morphiq.p12" -alias "<alias>" \
  -keyalg RSA -keysize 4096 -validity 10000

# 1b · firma.properties (fuera del repo) con estas cuatro líneas, llenadas por la dirección. En PKCS12 las dos
#      contraseñas son LA MISMA (la que se tecleó en 1a):
#      storeFile=<ruta-fuera-del-repo>/morphiq.p12
#      storePassword=<la contraseña>
#      keyAlias=<alias>
#      keyPassword=<la misma contraseña>

# 1c · Sacar la huella PÚBLICA (SHA-256) del certificado:
keytool -list -v -keystore "<ruta-fuera-del-repo>/morphiq.p12" -alias "<alias>"
#      → copiar la línea «SHA256:» (64 dígitos hexadecimales, con o sin dos puntos)
```

La huella es pública (no es la llave): se escribe en `clientes/morphiq.json`, campo **`firmaSha256`** (el campo
`firma` ya es el texto del copyright «Hecho por MORPHIQ»; por eso la huella tiene su propio campo). Está declarado y
**vacío** a propósito: mientras esté vacío, la construcción del release de Morphiq se niega con «falta `firmaSha256`
en la ficha: la dirección la escribe al crear la llave» (la depuración sí construye). Con la huella escrita,
`construir.mjs` compara la del APK firmado (`apksigner verify --print-certs`, de las build-tools del SDK) contra la
de la ficha ANTES de copiar nada a la carpeta de salida, y falla si no coincide.

**Paso 1d · la huella se confirma y se une a `main` ANTES de publicar nada.** Escribirla en el archivo no basta: se
hace un commit con `clientes/morphiq.json` y se une a `main` (por pull request, como todo). Quien construya desde
una copia sin la huella verá «falta `firmaSha256`» y no podrá publicar; quien construya desde otra rama sin ella
publicaría sin que nada compare la llave. Sólo con la huella en `main` se corren los pasos 2 a 7.

La firma es **por cliente**: Don Poncho sigue con `MORPHIQ_FIRMA`; Morphiq usa `MORPHIQ_FIRMA_MORPHIQ` y
`MORPHIQ_FIRMA` a secas **no** se acepta para él (falla diciendo cuál poner). Así una terminal con la llave de un
cliente no firma la app de otro.

> **AVISO · la huella sólo protege a los clientes que la declaran.** La ficha de Don Poncho no trae `firmaSha256`
> (no se toca) y su construcción no la compara con nada. Una terminal que tenga `MORPHIQ_FIRMA` apuntando a la
> llave del **maestro** firmaría la APK de Don Poncho sin avisar, y las apps ya instaladas la rechazarían al
> actualizar. La dirección contraria sí está cerrada (la llave de Don Poncho en `MORPHIQ_FIRMA_MORPHIQ` falla por la
> huella). Se acepta así porque cerrarlo pediría tocar su ficha. **Para construir a Don Poncho sin riesgo:** abrir
> una terminal NUEVA y limpia, sin las variables `MORPHIQ_FIRMA_*` del maestro, definir SÓLO `MORPHIQ_FIRMA` con
> el `firma.properties` de Don Poncho (`echo` de la variable para comprobar que apunta a su archivo, nunca a un
> archivo del maestro) y correr `npm run construir -- don-poncho`. Cerrar esa terminal al terminar.

### Los comandos

Desde la raíz del repo (`morphiq-pos-apps`), con la rama ya integrada:

```bash
# 0 · Pruebas (opcional pero recomendado)
npm test
(cd electron && npm ci && npm test)
(cd android && npm ci && npm run probar:puente && npm run probar -- morphiq)
(cd descargas && npm ci && npm test && CLIENTE=morphiq npm run build:local && CLIENTE=morphiq npm run e2e)

# 0b · Preparar el cliente (lo hacen solos los comandos de abajo; sirve para revisar lo generado)
node scripts/preparar-cliente.mjs morphiq

# 2 · Windows: instalador, latest.yml y blockmap en electron/salida-morphiq/
(cd electron && npm ci && npm run construir -- morphiq)

# 3 · Android: APK firmada y android.json en android/salida-morphiq/ (con la llave del paso 1)
#     firma.properties (storeFile, storePassword, keyAlias, keyPassword) vive FUERA del repo
(cd android && npm ci && MORPHIQ_FIRMA_MORPHIQ="<ruta>/firma.properties" MORPHIQ_NOTAS="Primera versión de Morphiq POS" npm run construir -- morphiq)

# 4 · Huellas: una carpeta con los dos instaladores y su SHA256SUMS.txt (formato «huella *archivo»)
mkdir -p salida-morphiq
cp electron/salida-morphiq/Morphiq-POS-Setup-1.0.2.exe electron/salida-morphiq/Morphiq-POS-Setup-1.0.2.exe.blockmap electron/salida-morphiq/latest.yml salida-morphiq/
cp android/salida-morphiq/Morphiq-POS-1.0.2.apk android/salida-morphiq/android.json salida-morphiq/
(cd salida-morphiq && sha256sum --binary Morphiq-POS-Setup-1.0.2.exe Morphiq-POS-1.0.2.apk > SHA256SUMS.txt)

# 5 · El canal de actualización: lo que leen las apps instaladas (latest.yml, android.json y los dos instaladores)
gh release create canal-morphiq --repo M1gu3hb/morphiq-pos-apps --latest=false \
  --title "Canal de actualización de Morphiq POS" --notes "Archivos que leen las apps de Morphiq POS para actualizarse. No es una descarga: ver morphiq-vX.Y.Z." \
  salida-morphiq/Morphiq-POS-Setup-1.0.2.exe salida-morphiq/Morphiq-POS-Setup-1.0.2.exe.blockmap salida-morphiq/Morphiq-POS-1.0.2.apk \
  salida-morphiq/latest.yml salida-morphiq/android.json
#    Primero los instaladores; al FINAL latest.yml y android.json (lo que mira una app instalada).

# 6 · El release de la versión: de aquí baja la página de descargas
gh release create morphiq-v1.0.2 --repo M1gu3hb/morphiq-pos-apps --title "Morphiq POS 1.0.2" --notes "Primera versión de Morphiq POS para Windows y Android." \
  salida-morphiq/Morphiq-POS-Setup-1.0.2.exe salida-morphiq/Morphiq-POS-Setup-1.0.2.exe.blockmap salida-morphiq/Morphiq-POS-1.0.2.apk salida-morphiq/SHA256SUMS.txt
```

Versiones siguientes: construir (pasos 2 a 4), subir al canal con `gh release upload canal-morphiq <archivos> --clobber`
(`latest.yml` y `android.json` **al final**, cuando ya están los instaladores; en la primera publicación, el
comando del paso 5 ya los pone al final de la lista) y crear `morphiq-vX.Y.Z` como en el paso 6.
Los `.exe` y los `.apk` del canal son los que descargan las apps al actualizarse (la URL del instalador es relativa al
canal); los del release `morphiq-vX.Y.Z` son los de la página.

### Página de descargas de Morphiq (Vercel)

La construye y la despliega la dirección en un proyecto de Vercel propio. **Antes de su primera construcción tienen que
existir el canal (paso 5) Y el release de la versión (paso 6)**: al construir se lee la versión vigente del release
`morphiq-v<versión>`, y si no existe (o sólo existe el canal) la construcción falla a propósito con «No se pudo leer
ninguna versión». **Si Vercel salta el primer despliegue** (su `ignoreCommand` no ve cambios en `descargas/`, `clientes/`
ni `compartido/`), se redespliega a mano desde el panel de Vercel (*Redeploy*), una vez hechos los pasos 5 y 6.

- Nombre sugerido del proyecto: `morphiq-apps` (equipo `mh-astral-systems`), repo `M1gu3hb/morphiq-pos-apps`, rama `main`.
- *Root Directory*: `descargas`. *Framework*: Other.
- **Activar «Include source files outside of the Root Directory in the Build Step»** (Settings → General → Root
  Directory). `descargas` lee `../clientes` y `../compartido`; sin esa opción la construcción falla.
- *Install Command*: `npm ci`. *Build Command*: `npm run build` (los dos ya vienen en `descargas/vercel.json`).
- *Output*: no hay carpeta de salida que poner: `construir.mjs` deja todo en `.vercel/output` (Build Output API:
  estáticos en `static/` y una función en `functions/index.func/`).
- Variable de entorno: `CLIENTE=morphiq` (no es secreta). No hay tokens ni secretos.
- `descargas/vercel.json`: `ignoreCommand` evita desplegar si no cambió `descargas/`, `clientes/` ni `compartido/`.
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
  **La próxima construcción de Don Poncho desde `main` llevará ese filtro USB del DP-24** (`USB_DEVICE_ATTACHED`,
  clases 7 y 255; la 255 es amplia: cualquier dispositivo de esa clase trae la app al frente). Se prueba en su aparato
  (el iMin) con la impresora USB ANTES de publicar esa versión, y se acota a fabricante/producto cuando se conozcan.
- Las apps de Don Poncho no cambian en nada observable; lo que sí cambia al integrar esta rama:
  - los comandos de construcción **ya no tienen cliente por omisión**: `npm run construir -- don-poncho` (Android y
    Windows) o `CLIENTE=don-poncho` (descargas);
  - el nombre de la carpeta de los cortes sigue siendo «POS Don Poncho» (sale ahora de su `nombre`), y `nombre` pasó a
    validarse como carpeta de Windows (el de Don Poncho es válido);
  - `descargas/vercel.json` mira `clientes/`: al agregar `clientes/morphiq*` el proyecto de Don Poncho volverá a
    desplegar una vez la misma página (inofensivo).
- Si Don Poncho quiere la misma comprobación por cliente que se agregó aquí (`clientes.test.*`, `scripts/pruebas`),
  ya la tiene al integrar esta rama: corre sobre las dos fichas.

## 8 · Arreglos de la revisión

Cambios pedidos por la revisión de la rama (commits `PAR-2.F3.5` a `PAR-2.F3.8`). Regla de oro: **nada de Don Poncho
cambia**; `clientes/don-poncho.json` y `clientes/don-poncho/` no se tocaron.

### Qué se arregló

| Hallazgo | Arreglo | Dónde |
| --- | --- | --- |
| H-1 · la salida era compartida | Cada cliente escribe en su carpeta: `salida/` (don-poncho, como siempre) y `salida-<id>/` (los demás), en `electron/` y en `android/`; el borrado previo sólo toca la suya | `compartido/salida.cjs`, `electron/electron-builder.config.js`, `electron/herramientas/construir.js`, `android/scripts/construir.mjs` |
| H-2 · una sola llave para todos | `don-poncho` lee `MORPHIQ_FIRMA`; los demás `MORPHIQ_FIRMA_<ID>` y `MORPHIQ_FIRMA` a secas no vale para ellos. La ficha puede declarar `firmaSha256` y se compara con la de la APK firmada (`apksigner verify --print-certs`) antes de copiar nada; en un cliente nuevo es obligatoria para el release | `android/scripts/construir.mjs`, `clientes/morphiq.json` (declarada y vacía) |
| H-3 · validación duplicada | Una sola, compartida por `preparar-cliente`, Electron, Android y descargas; y una prueba que exige `id`, `appId`, `dominio`, `canal` y `repo+canal` únicos | `compartido/ficha.mjs`, `scripts/pruebas/ficha.test.mjs` |
| H-4, H-6, H-5 · la guía | Pasos 5 y 6 antes de la página, redespliegue a mano, sin rutas locales, orden de publicación con lo irreversible, comandos de la llave propia, nota del filtro USB del DP-24 | esta guía (§5 y §7) |

Una diferencia con lo pedido: la ficha ya trae `firma` como texto (el copyright «Hecho por MORPHIQ») y la ficha de
Don Poncho no se toca, así que la huella no puede ser `firma.sha256`: es el campo propio **`firmaSha256`**. El mensaje
de la negativa dice `falta` + `firmaSha256`.

### Evidencia (comando → resultado)

Antes = rama en `0c541a5`; después = esta rama. Todo con los dos clientes.

| Comando | Antes | Después |
| --- | --- | --- |
| `cd electron && npm test` | 139 pruebas, 138 ok, 1 omitida | 142 pruebas, 141 ok, 0 fallan, 1 omitida |
| `cd android && npm run probar:puente` | 52 ok | 66 ok, 0 fallan |
| Android JUnit, `gradlew --offline cleanTestDebugUnitTest testDebugUnitTest` (sin red) con `generado` de don-poncho y de morphiq | 134 ok | 134 ok y 134 ok, 0 fallan, 0 omitidas |
| `cd descargas && npm test` | 58 ok | 58 ok |
| `npm test` (raíz) | 7 ok | 47 ok, 0 fallan |

La prueba de la construcción de Android usa los bordes simulados (Gradle, `cap sync`, `preparar` y un `apksigner`
simulado que contesta la huella que se le diga): no se firmó nada, no se tocó ninguna llave, nada salió a la red real.

### Mutantes (se rompió a mano la línea que arregla; la prueba se puso roja; se restauró desde una copia)

| Línea rota | Pruebas que se pusieron rojas |
| --- | --- |
| `salida.cjs`: la carpeta es siempre `salida` | 3 de 4 de `android/pruebas/salida.test.mjs` |
| `electron-builder.config.js`: `output: 'salida'` fijo | 2 de 3 de `electron/pruebas/salida.test.js` |
| `construir.mjs`: leer siempre `MORPHIQ_FIRMA` | 6 de `firma.test.mjs` |
| `construir.mjs`: no comparar la huella | 3 de `firma.test.mjs` |
| `construir.mjs`: no exigir la huella a un cliente nuevo | 1 de `firma.test.mjs` |
| `ficha.mjs`: no exigir `id` = nombre de archivo | falla `ficha.test.mjs` |
| `ficha.mjs`: no validar `releases.canal` | 2 de `ficha.test.mjs` |
| `morphiq.json`: el `canal` de Don Poncho | las 2 pruebas de unicidad de canal |
| `morphiq.json`: el `appId` de Don Poncho | la de unicidad de `appId` |

### Don Poncho, byte por byte

Se sacaron con `git archive` los árboles de `origin/main` («antes») y de esta rama («después») y en cada uno se corrió
`scripts/preparar-cliente.mjs don-poncho`, `android/scripts/preparar.mjs don-poncho` y `descargas/construir.mjs` (con
el mismo GitHub falso local; el «antes» lleva el mismo parche de `construir.mjs` y `montar.mjs` que ya se explicó en
§3):

```
diff -r antes despues                                  →  (vacío; 43 archivos, mismo sha256 del conjunto)
git diff origin/main HEAD -- clientes/don-poncho.json clientes/don-poncho   →  0 líneas
configuración de electron-builder evaluada con la ficha de don-poncho      →  idéntica (output = "salida", artifactName, canal)
git diff origin/main HEAD -- android/android/app/build.gradle              →  0 líneas
```

Cubre `electron/generado`, `android/generado`, `android/www`, `capacitor.config.json`, los recursos de Android
(`generado/` y `generado-debug/`), la página de descargas (`.vercel/output`), el nombre del instalador y de la APK, y
la carpeta de salida (`salida/`).

### Lo que no se cerró

- `apksigner` real: la comparación de la huella se probó con un `apksigner` simulado y su salida de texto; no se corrió
  el de verdad (no hay llave del maestro ni se firmó nada). Hay que probarla con la primera APK firmada.
- La llave propia del maestro y su huella: las crea la dirección (§5); `firmaSha256` queda vacía.
- `descargas/src/cliente.mjs` ahora importa `../../compartido/ficha.mjs` (fuera de su carpeta): el proyecto de Vercel
  necesita «incluir archivos fuera del Root Directory» (lo normal), igual que ya lo necesita para leer `../clientes`.
  No se desplegó nada para comprobarlo.
- `version.json` sigue compartido (H-6): sólo se documenta.

### Lo que también le aplica a Don Poncho

- Su carpeta de salida y su variable de firma no cambian; el control de la huella existe para él pero es opcional
  (si algún día declara `firmaSha256` en su ficha, también se compara).
- La próxima construcción de Don Poncho desde `main` lleva el filtro USB del DP-24: probarlo en su aparato antes de publicar.

## 9 · Tercera vuelta

Respuesta a la segunda revisión (R2-1 a R2-8), commits `PAR-2.F3.9` a `PAR-2.F3.12`. Regla de oro: `clientes/don-poncho.json`
y `clientes/don-poncho/` no se tocaron, y lo generado para `don-poncho` es idéntico a `origin/main`.

| Hallazgo | Qué se hizo | Dónde |
| --- | --- | --- |
| R2-2 · la CLI mandaba a `salida/` | `mensajeFinal()` dice la carpeta real (`salida-morphiq/…`); para `don-poncho` el texto es el de siempre | `android/scripts/construir.mjs`, `android/pruebas/salida.test.mjs` |
| R2-3 · el mutante del host exacto vivía | Casos donde `dominio` y `url` cambian juntos (comodín, punto final, una sola etiqueta): sólo la regla del host exacto los rechaza | `scripts/pruebas/ficha.test.mjs` |
| R2-4 · url con puerto o credenciales; repo con `..` | `validarFicha` rechaza `url` con puerto distinto de 443, con `usuario:clave@`, y un `releases.repo` con tramos `.`/`..` | `compartido/ficha.mjs` |
| R2-6 · unicidad incompleta | `fichasQueSePisan()` cubre además `nombre` y `canal` sin distinguir mayúsculas y `appId` contra `<appId>.debug` de otra ficha (en los dos sentidos); se prueba con fichas mutadas | `compartido/ficha.mjs`, `ficha.test.mjs` |
| R2-8 · nombres que Windows no admite | Se rechazan `CON.txt` (reservado con extensión), los nombres sin letra ni número (`---`) y los controles de dirección de texto (U+202E…); los de control ya se rechazaban | `compartido/ficha.mjs` |
| R2-5 · `ignoreCommand` | Ahora `git diff --quiet HEAD^ HEAD -- . ../clientes ../compartido`. **Decisión:** sólo cambia CUÁNDO se redespliega (también si cambia `compartido/`), no lo que se construye (la salida de `descargas` para `don-poncho` es igual byte por byte salvo las dos marcas de hora). Esa rama ya redesplegaba una vez al unirse (cambió `descargas/`). Si se prefiere no tocar `vercel.json`, se revierte esa línea y un cambio sólo en `compartido/` se redespliega a mano | `descargas/vercel.json`, `descargas/pruebas/vercel.test.mjs` |
| R2-1 · la huella sólo protege a quien la declara | Se acepta y se documenta (no se toca la ficha del cliente de origen): aviso en §5 y cómo construirlo sin riesgo (terminal limpia, sólo `MORPHIQ_FIRMA`) | §5 |
| R2-7 · la guía | `-storetype PKCS12` y una sola contraseña; el paso 5 con los instaladores primero y `latest.yml`/`android.json` al final; paso 1d (la huella se une a `main` ANTES de publicar); opción de Vercel «Include source files outside of the Root Directory» | §5 |

### Evidencia (comando → resultado, con los dos clientes)

| Comando | Antes (`c13fead`) | Después |
| --- | --- | --- |
| `node --test scripts/pruebas/ficha.test.mjs` (con las pruebas nuevas, ANTES del código) | 44 ok, 23 rojas | 67 ok, 0 rojas |
| `npm test` (raíz) | 47 ok | 74 ok, 0 fallan |
| Electron `npm test` (morphiq / don-poncho) | 142, 141 ok, 1 omitida | 142, 141 ok, 0 fallan, 1 omitida (los dos) |
| Android `npm run probar:puente` (morphiq / don-poncho) | 66 ok | 67 ok y 67 ok, 0 fallan |
| Android JUnit `gradlew --offline --no-daemon cleanTestDebugUnitTest testDebugUnitTest` (morphiq / don-poncho) | 134 ok | 134 ok y 134 ok, 0 fallos, 0 errores, 0 omitidas |
| `cd descargas && npm test` | 58 ok | 60 ok, 0 fallan |
| Descargas `CLIENTE=<id> npm run build:local` + `npm run e2e` (GitHub falso; morphiq / don-poncho) | 14 ok | 14 ok y 14 ok |

(El aviso «GitHub no respondió bien» del e2e es la prueba de degradación contra el GitHub falso apagado; no sale a Internet.)

### Mutantes (a mano, restaurado desde una copia fuera del repo; archivo idéntico con `cmp`)

| Línea rota | Pruebas rojas |
| --- | --- |
| `ficha.mjs`: `HOST.test(dominio)` → «es un texto» (R2-3) | 6 |
| `ficha.mjs`: no exigir `url.port === ''` | 2 |
| `ficha.mjs`: no exigir sin credenciales | 2 |
| `ficha.mjs`: `repo` sin revisar tramos `.`/`..` | 4 |
| `ficha.mjs`: no rechazar controles de dirección de texto | 2 |
| `ficha.mjs`: reservado sólo si el nombre entero es `CON` (sin `.split('.')`) | 2 |
| `ficha.mjs`: no exigir una letra o número en el `nombre` | 2 |
| `ficha.mjs`: `nombre` con mayúsculas distintas en la unicidad | 1 |
| `ficha.mjs`: `canal` con mayúsculas distintas en la unicidad | 1 |
| `ficha.mjs`: sin comparar `appId` con `appId.debug` | 2 |
| `ficha.mjs`: quitar la regla de `appId` | 1 |
| `construir.mjs`: el mensaje final siempre dice `salida/` (R2-2) | 1 |
| `vercel.json` sin `../compartido` (R2-5; es el estado de antes del arreglo) | 1 |

### Don Poncho, byte por byte (al final)

`git archive` de `origin/main` y de esta rama; en cada uno `scripts/preparar-cliente.mjs don-poncho`,
`electron/herramientas/preparar.js don-poncho` y `android/scripts/preparar.mjs don-poncho`:

```
diff -r electron/generado, android/generado, android/www, android/capacitor.config.json   →  idénticos (los 4)
git diff origin/main HEAD -- clientes/don-poncho.json clientes/don-poncho                  →  0 líneas
descargas: CLIENTE=don-poncho build:local en c13fead y en HEAD, diff -rq de .vercel/output →  sólo difieren dos marcas de hora (obtenidaEn, construidoEn)
```

### Lo que no se cerró

- R2-1 sigue siendo un riesgo aceptado: cerrarlo por código pediría que la ficha de Don Poncho declare su huella o
  cruzar las huellas de todas las fichas; el encargo prohíbe tocar la ficha y se dejó como aviso en la guía.
- `descargas/vercel.json` y la opción de Vercel de incluir archivos fuera del directorio raíz: no se comprobaron en
  el proyecto real (remoto).
- Dominios IP y punycode se siguen aceptando (no era parte de lo pedido).

### Lo que también le aplica a Don Poncho

- Su `ignoreCommand` ahora también mira `../compartido`: al integrar esta rama redespliega una vez (ya lo hacía) y
  después cuando cambie la validación de la ficha, que su página importa.
- Su ficha pasa la validación nueva (sin puerto, sin credenciales, repo `dueño/repo`, nombre válido, no choca con
  ninguna otra).
- La advertencia de R2-1 es SU protección: construirlo con una terminal limpia y sólo `MORPHIQ_FIRMA`.
