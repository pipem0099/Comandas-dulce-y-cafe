# Reglas de arquitectura (para no repetir errores)

## Dinero: nunca se guarda una cuenta "entera" desde una copia vieja
Dos dispositivos pueden tocar la misma cuenta a la vez (caja y administración, dos pestañas). Si cada uno guarda la cuenta completa, **el último borra lo del primero** (un pago, una propina, un descuento).
- Para cambiar campos: `parcharCuenta(id, { campo: valor })` o `parcharCuenta(id, (cuentaActual) => nuevaCuenta)` (`src/cuentasOps.js`).
- Propina en "Por producto": `src/propinaSplit.js` (puro). Modo **proporcional** (propina × lo que consumió ÷ subtotal) o **equitativa** (propina ÷ N pagadores); la última persona absorbe el redondeo. El modo y N se guardan en la cuenta (`propinaModo`, `propinaPagadores`) junto con el primer pago (`aplicarPagos(..., { extra })`) y cada pago guarda su `propinaMonto`.
- Cuentas pendientes (saldos deudores): la cuenta pasa a `estado: "pendiente"` (la mesa queda libre porque la sala solo ocupa mesas con cuentas `abierta`) y se crea `deudas/{d-cuentaId}` con el cliente, el saldo, copia de lo consumido y los cobros. Lógica pura en `src/deudas.js`; escrituras en `src/deudasOps.js`; pantalla `Caja → Pendientes` (`src/pantallas/Pendientes.jsx`). Los cobros tardíos entran a `cuenta.pagos` con la hora de HOY, así el arqueo del turno actual los suma sin tocar turnos ya cerrados. Cajero: crea y cobra (el saldo solo baja). Administrador: además condona (con motivo), ve las resueltas y descarga el Excel. La app solo descarga las deudas pendientes (`subscribeCollectionWhere`, índice `estado`).
- Carga diferida (`src/cargaDiferida.js`): cada pantalla (Mesero, Cocina, Caja, Reservas, Menú, Mesas, Equipo, Respaldos, Análisis y las pestañas Inventario, Historial y Reportes) se descarga solo al usarse, y las librerías grandes van en archivos aparte (`vendor-react`, `vendor-firebase`, `vendor-graficas`; el Excel `xlsx` se baja solo al exportar). La descarga inicial pasó de ~480 KB a ~190 KB comprimidos más la pantalla del rol. Si una pantalla no se puede bajar (señal mala o versión nueva publicada), se reintenta una vez y la app se recarga una sola vez.
- Modo sin conexión (`public/sw.js` + `vite.config.js`): el build genera `precache.json` con todos los archivos de la app y el service worker los guarda (la "cáscara"). Abrir la app: red primero (3 s máximo) y, si no hay internet, la copia guardada. Los archivos con hash salen de la copia. **Los datos nunca se guardan en el service worker**: pedidos, cuentas y turnos viajan siempre directo a Firebase, que conserva lo pendiente y lo sube al volver la conexión. Al publicar una versión nueva se instala sola y borra la anterior. `/sw.js`, `/precache.json` e `/index.html` deben servirse sin caché (ya está en `netlify.toml`).
- Diseño: los colores de chips, botones secundarios y el texto sobre el color de marca salen de variables (`theme.js`); el texto del botón activo se elige solo (blanco u oscuro) para que siempre tenga contraste de 4,5 o más (`src/contraste.js`). Los botones pequeños llevan la clase `toque44` (área de toque de 44 px sin cambiar su tamaño visual).
- Campos propios (`src/componentes/Campos.jsx`): `Selector` (lista), `CampoFecha` (calendario) y `CampoHora` reemplazan los del sistema (Android/iOS), que sacaban a la persona de la app y se veían distintos en cada teléfono. No debe volver a usarse `<select>`, `type="date"` ni `type="time"`. `CampoFecha` acepta `marcas={{ "2026-11-24": "ok" | "alerta" }}` y `leyenda` para pintar días (verde/rojo, siempre con punto y texto accesible; lo usa «Propinas → Fechas propias»). Con `vistaPrevia={(clave) => contenido|null}`, mantener presionado (táctil, ~450 ms) o doble clic (mouse) un día de color abre una tarjeta flotante con desenfoque (`.peek` en `index.css`); Esc o tocar fuera la cierra, y un día neutro no abre nada. El detalle de un día dentro de Análisis es `componentes/DetalleDiaHoja.jsx` (hoja flotante; no navega a Caja). Lógica pura en `src/fechas.js` y `src/horas.js` (horas en formato «4:00 – 5:00 p. m.» y orden que empieza cuando abre el negocio).
- Chips y pestañas: el estado ACTIVO es un tinte suave del color de marca (`--chip-on-bg`, `--chip-on-fg`, `--chip-on-line`), calculado en `theme.js` con `fichaActiva()` para que el texto siempre tenga contraste de 4,5 o más en los 9 colores y en claro y oscuro. Los botones secundarios (`--btn2-bg`) son más claros que la tarjeta donde se apoyan (nunca más oscuros: se verían hundidos).
- Trabajo sin conexión (`src/sinConexion/`, integrado en `firebase.js`): copia local (IndexedDB) de lo último que mandó el servidor, para abrir la app sin internet; bandeja de cambios pendientes (pedidos, cobros, turnos...) que se guardan en el equipo, se ven encima de la copia y se envían solos y en orden al volver la conexión. Las cuentas y deudas se **fusionan** con lo que pasó en el servidor (`fusion.js`): los pagos de dos dispositivos se unen sin repetir y un choque grave (la cuenta ya se cerró desde otro dispositivo) NO se aplica y queda en un aviso para que un administrador lo revise. Al cerrar sesión se borra la copia de datos pero no los cambios pendientes. Límite: sin internet los dispositivos no se ven entre sí (la cocina no recibe el pedido hasta que vuelva la conexión). El respaldo diario y la marca de inicialización no corren sin conexión (se guardaría un respaldo vacío).
- Impresión térmica (`src/termica/`): generador ESC/POS con tildes (CP858), tickets de cuenta y de cocina armados con los mismos datos del comprobante, y conexión por Bluetooth (BLE), USB, puerto serie o RawBT (Android). La impresora se guarda en cada equipo (Mi cuenta → Impresora de tickets). Impresión automática de pedidos nuevos en el equipo de la cocina. **No se ha probado con una impresora física**: usar «Probar impresión» al configurarla.
- Datos para factura (`src/facturacion/`): captura y valida (con dígito de verificación del NIT) los datos del cliente, los muestra en el comprobante y los exporta en la hoja «Para facturación» del Excel. **No emite factura electrónica válida ante la DIAN**: eso exige un proveedor tecnológico autorizado, que no está conectado.
- Pruebas en navegador real (`tools/e2e/`): `npm run e2e` construye una versión de prueba con un Firebase simulado (que guarda entre recargas y permite cortar la conexión) y la recorre en Chromium en celular, tablet y computador: arranque, pedidos, **trabajo sin internet con recarga y reconexión**, calendario propio, contraste de todos los botones y desbordes de pantalla. Requiere Chromium (`npx playwright-core install chromium`, o `CHROME_PATH` con la ruta de tu Chrome).
- Para cobrar: `actualizarCuenta(id, (actual) => aplicarPagos(actual, …))` (`src/cobros.js`). Es una **transacción**: trabaja sobre la versión más reciente del servidor, suma el pago al de otro dispositivo y rechaza cobrar una cuenta que ya está pagada.
- Deshacer un cobro quita **solo** los pagos recién hechos (`deshacerPagos`), no restaura una copia vieja.
- `npm run revisar` falla si alguien vuelve a escribir `saveCuenta({ ...cuenta, … })`.
- Las cuentas nuevas de mesa usan un id previsible (`idCuentaNueva`: mesa + día + número): dos meseros abriendo la misma mesa a la vez generan el mismo id y queda UNA cuenta.

## Pedido + inventario en una sola escritura
`saveOrder(pedido, deltaStock)` guarda el pedido y mueve el inventario juntos (`guardarPedidoYStock`): o pasan los dos o ninguno.
(Pendiente: cancelar una cuenta completa todavía devuelve el inventario en un segundo paso.)

## Lecturas fallidas
Si una lectura de menú, mesas o configuración falla, la pantalla muestra los datos de fábrica y **se bloquea guardar encima** (`lecturasFallidas` en `firebase.js`), para no pisar los datos reales.

## Bitácora de control
`registrarAuditoria` firma cada cancelación, descuento, pedido cancelado y pago/cancelación deshecho con el uid real y la hora del **servidor** (no la del celular). Reglas: solo crear, nadie edita ni borra, solo el administrador lee.

## Rendimiento
- `cuentaOrders` usa un índice por cuenta (`src/dinero.js`): sumar miles de cuentas ya no es cuadrático.
- La app se repinta cada 15 s (antes cada segundo).
- "Análisis y control" carga solo los últimos 120 días, no todo el historial.

## Pruebas y revisiones (`npm run verificar`)
_Además de los scripts de `tools/`, `npm run e2e` construye la app (más una segunda versión) y la prueba en un navegador real con Firebase simulado: `tools/e2e/e2e.mjs`._
`reglas:probar` · `menu-foto:probar` · `seguridad:probar` · `analitica:probar` · `cobros:probar` · `deudas:probar` · `diseno:probar` · `offline:probar` · `sinconexion:probar` · `termica:probar` · `facturacion:probar` · `accesibilidad:revisar` · `humo:probar` (pantallas en navegador simulado) · `revisar` (revisión estática sin dependencias) · `vite build`.

## Aviso «Hay una versión nueva» (nunca recarga solo)
- Cada compilación lleva un `buildId` (hash del contenido de `src/`, `public/` e `index.html`, calculado en `vite.config.js`). Se mete en el paquete (`src/buildId.js`) y se copia a `/precache.json` junto con `version` y `archivos`.
- `src/versionApp.js` (lógica pura) compara el `buildId` que corre con el de `/precache.json` (pedido sin caché) al iniciar, al volver el foco a la pestaña, al recuperar internet y cada 5 min (mínimo 15 s entre revisiones). `src/componentes/AvisoVersion.jsx` muestra «Hay una versión nueva» · «Actualizar» solo si hay versión nueva **y** `navigator.onLine`. Sin amarillo (es de alertas).
- `public/sw.js`: una versión nueva del service worker **espera** (no hace `skipWaiting` sola) cuando ya había uno activo; solo toma el control al recibir `{ tipo: "SALTAR_ESPERA" }`. En la primera instalación sí se activa de inmediato.
- `src/actualizarApp.js`: al pulsar «Actualizar» busca el service worker nuevo, espera a que termine de guardarse, le manda `SALTAR_ESPERA`, espera `controllerchange` y recarga. Los pendientes sin internet viven en IndexedDB (`src/sinConexion/`), que la recarga no toca.
- Pruebas: `npm run version:probar` (lógica), `probar-offline` (service worker) y E2E «Versión nueva» (`tools/e2e/segunda-version.mjs` crea `dist-e2e-v2`, otra versión publicada; el servidor de pruebas cambia de carpeta con `cambiarCarpeta`).

## Comanda impresa desde el equipo del mesero
- Opción **local** de cada equipo (`termica:config.imprimirAlEnviar`, en «Impresora de tickets»). Si está activa y hay impresora, al enviar un pedido (o modificarlo) sale la comanda, con o sin internet.
- Cada pedido es una **ronda** (`numeroRonda`). Eventos de impresión: `n` (comanda del pedido; solo sus productos nuevos, con «Ronda N» desde la 2) y `aj-<hora>` (ticket de **ajuste**: `+` lo agregado, `-` lo cancelado, calculado por `diferenciasPedido`).
- Datos nuevos en `orders/$id` (validados en `tools/generar-reglas.mjs`): `impresiones/{clave}` = `{ ts, por, equipo? }` y `ultimoAjuste` = `{ ts, agregados[], cancelados[], notas?, notaGeneral? }`.
- **Deduplicación**: la marca se anota **solo cuando la impresora confirmó** (`crearServicioComandas`). Las marcas llevan un *ámbito*: `n` = se imprimió todo el pedido (nadie más lo repite); `n_<estación>-<piso>` = esa pantalla de Cocina imprimió su parte (las demás siguen con la suya). Cocina espera 6 s desde que ve el pedido (el mesero alcanza a imprimir y marcar) y vuelve a mirar el pedido justo antes de imprimir. Si la impresora falla, el pedido se envía igual y sale una alerta con «Reintentar»; «Reimprimir comanda» (detalle del pedido) no toca las marcas.
- La lógica está en `src/termica/comandaMesero.js` (pura, probada con `npm run comanda:probar`); `src/termica/imprimirComandas.js` la une a la impresora real y a Firebase.

## Pisos, varias cajas y destino de cada pedido
Ver `docs/PISOS-Y-CAJAS.md` (datos: `config.pisos/planos/cajas`, `mesa.piso`, `turno.cajaId`, `pago.cajaId`, `item.estacion/pisoPrep/pisoEntrega`).

## Facturación electrónica (DIAN)
Multi-proveedor (Simulado, Factus, Alegra, Siigo, Dataico) y configurable por el administrador desde la app. Guía completa: `docs/FACTURACION_DIAN.md`.
- Lógica pura en `tools/facturacion/` (motor tributario en centavos enteros, configuración, cifrado AES-256-GCM, idempotencia, servicio) con pruebas Node (`npm run fiscal:probar`). Adaptadores en `src/facturacion/adaptadores/`.
- Los montos los recalcula el servidor (`netlify/functions/facturacion.mjs`); el navegador nunca manda cifras ni lee secretos. Un documento por cuenta (`facturacion/documentos/{cuentaId}`), reservado con transacción: **nunca dos facturas por cuenta**.
- Las credenciales viven cifradas en `facturacionSecretos/{pruebas|produccion}` (reglas: ningún cliente web lee ni escribe); catálogo sincronizado y mapeo de conceptos por ambiente en `facturacion/catalogo/{modo}` y `facturacion/mapeo/{modo}` (solo los escribe la función; cero IDs fijos en el código). Ver `tools/probar-reglas.mjs`.
- v23: emisor con DV módulo 11, alertas de resolución/folios y tope POS de 5 UVT (`tools/facturacion/{emisor,alertas,mapeo,errores}.mjs`), tirilla térmica con CUFE y QR (`src/termica/tickets.js`), Nota Crédito que revierte la caja (`src/facturacion/reversos.js`).
- Sin internet, la factura entra en la bandeja (`tipo: "facturacion"`) y se envía sola al volver, sin duplicar.
- Anular (Nota Crédito) es solo administrador, con motivo, y queda en la bitácora.

## Pendiente a propósito (necesita internet, consola de Google o un navegador para probarlo)
App Check y restricción de la API key (consola de Google) · migrar `xlsx` (requiere regenerar `package-lock.json`) · pasar la CSP de "solo reportar" a "aplicar" (probar antes en un navegador) · partir los componentes grandes (`Mesero.jsx`, `CuentaMesa.jsx`, `Turno.jsx`, `inventario.jsx`) · cancelar cuenta con inventario atómico.

## Error Boundary por pestaña (Análisis)
`LimiteErrores` tiene dos modos: el global (`main.jsx`, pantalla completa) y `compacto`, que se usa dentro de una pantalla. En `Analisis.jsx` envuelve el contenido de las pestañas con `key={tab}`: si una pestaña falla al dibujarse, solo ella muestra «No se pudo mostrar esta pestaña» (con «Intentar de nuevo»); la cabecera y las demás pestañas siguen funcionando, y al cambiar de pestaña se reinicia. El error se reporta con origen `analisis:<pestaña>`. Se puede usar igual en otras pantallas con pestañas.

## Listas largas: secciones plegables y ancho máximo
- `SeccionR` (en `ReportesExtra.jsx`) envuelve cada bloque de Reportes (Top 5, Comparado, Ventas por día, por día de la semana, por categoría, se piden juntos, por mesero). Abiertos al entrar: Top 5 y Comparado; el resto cerrado, con una línea de resumen visible (p. ej. «7 días · $321.500»). El texto de ayuda (antes un ⓘ) es la primera línea del cuerpo.
- `FilaDato` y `styles.histRow` (Años/Meses/Días del Historial) tienen `maxWidth: 640`: en pantallas anchas el valor queda cerca del nombre. En móvil no cambia nada.
- Caja → Resumen → «Turnos anteriores»: cada mes es un acordeón; solo el más reciente abre al entrar y muestra los 3 turnos más nuevos, con «Ver los N turnos restantes» (estado `mesesCompletos` en `Turno.jsx`).

## «Ahora» en Análisis (`useAhora`)
`Analisis.jsx` ya no congela la hora al abrir. `useAhora()` (`src/useAhora.js`) la renueva cada 5 minutos y al volver a la app si pasó más de 1 minuto, y no corre con la pestaña oculta. Así «hoy», «últimos 7 días», Semana y Costos siguen al día sin recalcular a cada rato.

## Fallos tolerados (`fallos.js`)
Algunos errores no deben mostrarse ni frenar el trabajo, pero tampoco tragarse en silencio. `fallo(origen, error)` (`src/fallos.js`, sin dependencias) los deja en consola y en «Errores de la app» (Respaldos y datos), con las reglas de `errores.js`: sin repetir el mismo en 30 min y pocos por vez. Hoy lo usan: `impresion:marca` (se imprimió pero no se pudo anotar la marca; podría reimprimirse), `espejo:guardar` (no se pudo guardar la copia para abrir sin internet) y `sesion:vaciar-copia` (al cerrar sesión no se pudo borrar la copia local). Los demás `catch` vacíos revisados son a propósito (localStorage, vibración, pantalla completa…) y llevan un comentario que lo dice.

## Pruebas de pantalla (humo)
`tools/humo/analisis.humo.jsx` cubre las secciones plegables, el ancho de las filas y el Error Boundary por pestaña. Se actualizaron tres pruebas que habían quedado viejas: la fecha corta (`fechaCorta` oculta el año si es el actual, así que ya no se compara con un texto fijo), la hora (ahora son ruedas con «Listo») y el menú (las categorías entran plegadas). `firebase-stub.js` suma las funciones de facturación, bitácora y reparto de propinas que las pantallas importan.

## Propinas: panorama en el calendario, vacío útil y aviso a la vista
- La leyenda del calendario de «Fechas propias» dice cuántos días hay de cada color y cuánto suman los pendientes («Por repartir · 2 días · $7.000»). Se calcula con todo el historial, igual que los colores.
- Si el período no tiene propinas, el aviso ya no es un callejón sin salida: indica dónde mirar (días con color en el calendario, o «Fechas propias»).
- Tras repartir o anular, el aviso de confirmación se desplaza a la vista (`refMensaje`).

## Estados vacíos y paso siguiente (cierre de UX)
- Análisis → Resumen: sin ventas en el período dice «Todavía no hay ventas hoy / en los últimos 7 días / este mes» (o «aparecerán aquí apenas se cobre la primera cuenta»), y no pide anotar personas cuando todavía no hay cuentas.
- Análisis → Productos: distingue «hay ventas, pero sin costo cargado» (lleva a Costos) de «no hay ventas en los últimos N días».
- Propinas: tras repartir, el aviso trae el monto y un botón «Ver el reparto hecho» que lleva a la lista de repartos del período.

## Reportes en cuatro bloques y detalle sin salir (v23.28)
- `ReportesExtra.jsx` ordena el cuerpo del reporte en bloques con título propio (`Grupo`): «¿Vamos mejor o peor?», «¿Cuándo se vende?» (hora, día, día de la semana), «¿Qué se vende?» (Top 5, categorías, se piden juntos) y «¿Quién vende?» (meseros). Cada bloque tiene secciones plegables (`SeccionR`) con una línea de resumen. `Reportes.jsx` le pasa por props la gráfica, el Top 5 y los meseros (`grafico`, `top5`, `meseros`).
- Tocar una categoría o un producto abre `DetalleVentaHoja` (cálculo en `detalleVenta`, `analiticaReportes.js`) encima de la pantalla; ir a Menú y precios es un botón dentro de la hoja. Igual que el detalle de un día.
- `FilaDato` acepta `varias` para que el nombre baje de línea en vez de cortarse con «…» (se usa en «se piden juntos» y categorías).
- Propinas → Fechas propias: Desde y Hasta van en dos columnas con su etiqueta; el título usa fechas cortas.
- Peek del calendario: `.peek` y `.peek-tarjeta` tienen `user-select: none` (al dejar presionado no se selecciona texto).
- Cobro (`CuentaMesa.jsx`): la línea del descuento dice solo «Descuento 10% −$900». Motivo y quién lo aplicó siguen guardados y salen en los reportes. «Quitar» está dentro de «Propina y descuento», en una fila como la de «Cambiar propina».

## Detalle del día compartido
`src/componentes/DetalleDiaCuerpo.jsx` es el cuerpo del detalle de un día (cobrado por método, cuentas cobradas con filtro de descuentos, pagos divididos, comprobante, factura y productos vendidos). Lo usan `Historial.jsx` (en pantalla, con `soloDescuentoInicial` para la llegada desde la alerta de descuentos) y `DetalleDiaHoja.jsx` (hoja de Análisis). Cada uno pone su propio encabezado. Cambiar el detalle de un día se hace en un solo lugar. Prueba: `tools/humo/analisis.humo.jsx`.

## Cálculos del reporte en un solo módulo
Los cálculos de «Reportes» ya no viven dentro de la pantalla: `src/analiticaReportes.js` tiene `limitesDeRango`, `ventasPorHora`, `ventasPorProducto`, `productosTop`, `ventasPorMesero` y `totalesDelRango`, junto a los que ya había (`porDia`, `porCategoria`, `detalleVenta`, `comparativaPeriodo`…). `Reportes.jsx` solo los llama y dibuja. Están probados en `tools/probar-analitica.mjs` (`npm run analitica:probar`, parte de la verificación de Netlify).
Pendiente a propósito: existen dos «comparar» (`analitica.js` para alertas, con mínimo de cuentas y banda; `analiticaReportes.js` para el reporte, que siempre da el porcentaje). Tienen reglas distintas, no se unen sin decidir cuál manda.

## CuentaMesa partido (parte 1)
`CuentaMesa.jsx` pasó de 878 a ~790 líneas. Cuatro bloques que solo dibujan viven en `src/pantallas/cuenta/`: `RondasCuenta` (pedidos por ronda), `PagosRegistrados`, `HojaSaldoPendiente` (campos del cliente; el estado y el guardado siguen en `CuentaMesa`) y `CancelarCuentaCaja` (motivo y confirmación). El estado del cobro (método, propina, descuento, partes) sigue junto porque todo se toca entre sí; separarlo es el siguiente paso y conviene hacerlo con un hook (`useCobro`) en una ronda aparte, porque ahí está el riesgo de cobrar mal. Cubierto por `tools/humo/cuenta.humo.jsx` y la revisión de variables sin definir.

## Mesero partido (parte 1)
`Mesero.jsx` pasó de 1082 a ~980 líneas. La pantalla de mesas se dibuja ahora con piezas de `src/pantallas/mesero/`: `GrillaMesas` (cuadrícula y mesas juntas), `ParaServirAhora`, `ExternosLista` (para llevar y domicilios), `SelectorPisos` y `HojaLiberarMesa`. Solo dibujan; el estado y las acciones (servir, liberar, abrir mesa) siguen en `MeseroView`. Lo que falta es la vista de una mesa abierta (`if (selectedMesa)`, ~400 líneas), que comparte mucho estado con el pedido. Prueba: `tools/humo/mesero.humo.jsx`.

## Estilos a clases (parte 1: Reportes)
Los estilos fijos de Reportes pasaron de `style={{…}}` a clases en `src/index.css` (sección «Reportes»): `rep-grupo*`, `rep-nota`, `rep-semana*` (lo que va por día de la semana) y `rep-sin-costo*` (el aviso de que faltan costos). Lo que depende de un dato (el ancho de una barra, un color según el nivel) sigue en línea. Regla para seguir: lo fijo va a una clase con las variables del tema; lo que cambia con los datos queda en `style`. Las pestañas de período se generan de una lista (`RANGOS`). `ReportesExtra.jsx` quedó con 1 estilo en línea (el ancho de la barra) y `Reportes.jsx` con 13. Quedan por mover: `Analisis.jsx` (101), `Mesero.jsx`, `CuentaMesa.jsx` y el resto.

## Estilos a clases (parte 2: Análisis)
En `Analisis.jsx` las cuatro piezas que se repetían (`caja`, `titulo`, `nota`, `boton`) pasaron a clases de `index.css`: `an-caja`, `an-titulo`, `an-nota` (con `suave` y `rojo`) y `an-boton`. 35 usos dejaron de repetir el estilo; lo que cambia por caso (un margen, un color según el dato) sigue en `style`. `caja` y `titulo` quedan como constantes solo porque `<Plegable>` las recibe como estilo. Comprobado con capturas de las 5 pestañas, antes y después: idénticas pixel por pixel.

## Estilos a clases (parte 3: Mesero)
En `Mesero.jsx` y `mesero/*` los estilos fijos pasaron a clases `ms-*` de `index.css` (títulos de hoja, buscador con lupa, lista de «cambiar por otro», colores de estado «en cocina / para servir / todo servido», filas y columnas con separación). `Mesero.jsx` bajó de 59 a 40 estilos en línea; los que quedan dependen de un dato (activo/inactivo, colores por estado) o mezclan un token de `estilos.js`. Las pruebas de `mesero.humo.jsx` comprueban con el estilo calculado que el título y la cabecera de «Para servir» conservan tamaño, peso y disposición.

## Estilos a clases (parte 4: Cuenta y cobro)
En `CuentaMesa.jsx` y `cuenta/*` las piezas fijas pasaron a clases `cu-*` de `index.css` (filas de botones con separación, saldo grande, valores junto a un botón, notas del descuento). `CuentaMesa.jsx` bajó de 54 a 35 estilos en línea. No se tocó ningún estilo que dependa del estado del cobro (método elegido, botón habilitado, pestaña activa): esos siguen en línea a propósito. Ya con esto, lo que queda en `style` son casi solo valores que cambian con los datos.

## Usuarios fantasma y avisos del mesero
**Usuarios que no aparecían en Equipo.** `superposicion.js` (la capa que muestra lo pendiente sin internet) identificaba cada registro por `id`; los perfiles se identifican por `uid`. Con un solo perfil no se notaba, pero al agregar a alguien todos caían en la misma llave («undefined») y la lista quedaba con una sola persona: el nuevo existía en la base (podía entrar) pero no se veía. Ahora `llaveDe()` usa `id` y, si no hay, `uid`. Prueba en `tools/probar-sinconexion.mjs` (41/41, parte de la verificación de Netlify).
**Avisos del mesero.** El mesero ya sonaba, pero solo por las cuentas que él mismo había abierto, y no había dónde ver ni cambiar el sonido. Ahora hay un botón «Avisos» junto al título de Mesas (`mesero/HojaAvisosMesero.jsx`): sonido activado/silenciado, tono y de qué mesas avisar («Todas las mesas», por defecto, o «Solo mis mesas»). Esa misma opción decide qué muestra «Para servir ahora». Se guarda por dispositivo (`avisos.js`: `leerAvisosMesero`). La hoja de sonido es compartida con Cocina (`componentes/HojaSonido.jsx`).
