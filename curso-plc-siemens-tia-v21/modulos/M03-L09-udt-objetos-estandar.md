# L09. PLC data types (UDT) y objetos de control estándar

> Módulo M03 · Prerrequisitos: L08 · Duración estimada: 4 horas · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Modelar un equipo con un PLC data type (UDT) dividido en `cmd`, `sts`, `par` y `flt`.
2. Construir un objeto de control estándar (FB + UDT) que se pueda reutilizar en cualquier máquina y conectar a la HMI sin cambios.
3. Definir `typeConveyor`, `typeValve`, `typeCylinder` y `typeTank`, y crear `FB_Valve` y `FB_Cylinder`, además de refactorizar `FB_Conveyor`.

## Prerrequisitos

- L07: interfaz de FB, multiinstancias, InOut por referencia.
- L08: `DB_Hmi`, retentividad por estructura, valores de arranque y snapshot.

## Por qué importa

En L07 `FB_Conveyor` tenía cinco parámetros. Una válvula con modo manual, supervisión y reset necesita diez; un cilindro, quince. Con parámetros sueltos cada llamada se vuelve un tablero de conexiones donde es fácil equivocarse, y la HMI tiene que ligarse a quince tags distintos por equipo. Con un UDT, cada equipo es **un solo dato estructurado**: entra al FB por InOut, se liga a la HMI como un todo (faceplates en L18) y se observa completo en una tabla.

Esto es lo que una integradora llama "objetos estándar": cada tipo de equipo (banda, válvula, cilindro, tanque) tiene un FB y un UDT probados, con la misma forma de operarse. Bee dedica un capítulo completo a planearlos (B01, cap. 6) y Schrynemakers propone exactamente la división `Cfg/Par/Sts/Cmd/Flt` (K02).

## Puente desde Studio 5000

Schrynemakers compara el mismo UDT de banda en ambas plataformas (K02):

- En Studio 5000 necesitas un UDT separado para cada subestructura (`UDT_Conveyor_Cfg`, `UDT_Conveyor_Sts`, ...) y luego anidarlos.
- En TIA Portal puedes declarar `cmd`, `sts`, `par` y `flt` como `Struct` dentro de un solo PLC data type.

La AOI de Rockwell con su UDT asociado se traduce a FB + UDT por InOut. La diferencia práctica: en TIA el UDT vive en la carpeta "PLC data types" del proyecto y se cambia en un solo lugar; todas las ubicaciones de uso se actualizan (S48, "Basics of PLC data types (UDT)"; S09, 3.6.4).

## Struct o PLC data type

| | Struct anónima | PLC data type (UDT) |
|---|---|---|
| Dónde se define | En el tag que la usa | En "PLC data types", una vez para todo el proyecto |
| Si cambia | Hay que cambiar cada copia | Se actualizan todas las ubicaciones de uso |
| Compatible con otra estructura igual | No, aunque tenga los mismos campos | Sí, si es el mismo UDT |
| Rendimiento | La CPU revisa los tipos de cada componente en tiempo de ejecución | Mejor |
| Memoria | Cada Struct anónima es un objeto aparte que se carga en la CPU | Una descripción compartida |

Fuente de la tabla: S48 ("Basic information on STRUCT" y "Basics of PLC data types"). La guía de estilo es tajante: en el programa no se usan estructuras anónimas, solo PLC data types, con el prefijo `type` (S10, 4.2.4).

**Criterio del curso para las secciones internas.** La propia documentación de STEP 7 dice que una Struct declarada dentro de un UDT tiene más opciones de uso que una Struct directa en un tag (S48), y Schrynemakers recomienda Struct internas para no multiplicar tipos (K02). Por eso `cmd`, `sts`, `par` y `flt` van como Struct **dentro** de cada UDT. Si un día necesitas pasar solo `sts` a otro bloque o a un faceplate, promueves esa sección a su propio UDT (`typeValveSts`). Lo que no se permite es una Struct anónima suelta en un DB o en una interfaz.

Límite que conviene conocer: los UDT se pueden anidar hasta 8 niveles, y un ARRAY de UDT consume 3 de esos niveles (S48). Con la forma `typeX.seccion.campo` usas 2.

> **Si usas S7-1200 G2:** UDT, objetos estándar e InOut funcionan igual; Siemens indica que, salvo algunas excepciones, la programación y las instrucciones del G2 son idénticas a las del S7-1500 (S40). La precaución aparece al reutilizar un objeto como tipo de librería entre familias de CPU (L13).

## Anatomía de un objeto estándar

| Sección | Quién escribe | Quién lee | Contenido típico | Retentivo |
|---|---|---|---|---|
| `cmd` | La secuencia (`FB_Station`) y la HMI | El FB del equipo | Pedidos: automático, manual, reset | No |
| `sts` | Solo el FB del equipo | Secuencia, HMI | Estado real: abierto, en marcha, manual, falla | No |
| `par` | HMI o ingeniería | El FB del equipo | Tiempos de supervisión, retardos, límites | Ajustes: ver nota |
| `flt` | Solo el FB del equipo (lo borra el reset) | Secuencia, HMI, alarmas (L19) | Un Bool por causa de falla | No |

Reglas que hacen que el objeto sea estándar:

1. **El FB no conoce el cableado.** Recibe sensores y permisos por Input, entrega salidas físicas por Output, y todo lo demás por la InOut del UDT.
2. **Modo manual dentro del objeto.** El objeto decide entre el pedido automático y el manual según `cmd.manMode`. La secuencia nunca escribe salidas físicas.
3. **Las fallas se enclavan y se borran con `cmd.reset`**, y solo si la causa ya desapareció.
4. **La salida física se escribe una vez, al final**, y se bloquea con `sts.fault` y con el permiso (S10, 4.1.5).
5. **Nadie más escribe `sts` ni `flt`.** Si alguien de afuera necesita "forzar" algo, se agrega un `cmd`.

Nota sobre `par` y la retentividad: en un DB optimizado la retentividad de un tag estructurado aplica a toda la estructura (S44). Si marcas retentivo `"DB_Hmi".valveFill`, también conservarías los `cmd`, y eso no es deseable. Solución del curso: `DB_Hmi` no es retentivo, los parámetros se ajustan en puesta en marcha y se guardan con snapshot → "Copy snapshots to start values" (L08). Alternativa válida en proyectos grandes: un DB de parámetros retentivo separado.

## Los cuatro UDT de la estación

Créalos con "Add new data type" en la carpeta "PLC data types" (S48). Los tiempos son valores por defecto razonables para simulación; en una máquina real se ajustan.

**`typeConveyor`**

| Sección | Campo | Tipo | Default | Comentario |
|---|---|---|---|---|
| cmd | `autoRun` | Bool | FALSE | Marcha pedida por la secuencia |
| cmd | `manMode` | Bool | FALSE | 1 = obedece `manRun` |
| cmd | `manRun` | Bool | FALSE | Marcha manual (HMI) |
| cmd | `reset` | Bool | FALSE | Borra fallas |
| sts | `running` | Bool | | Mando al motor activo |
| sts | `manual` | Bool | | En modo manual |
| sts | `fault` | Bool | | Alguna falla activa |
| par | `startDelay` | Time | T#2S | Retardo de arranque |
| par | `jamTime` | Time | T#10S | Tiempo máximo con el sensor de atasco ocupado |
| flt | `jam` | Bool | | Botella detenida demasiado tiempo en el sensor vigilado |

**`typeValve`**

| Sección | Campo | Tipo | Default | Comentario |
|---|---|---|---|---|
| cmd | `autoOpen` | Bool | FALSE | Apertura pedida por la secuencia |
| cmd | `manMode` | Bool | FALSE | 1 = obedece `manOpen` |
| cmd | `manOpen` | Bool | FALSE | Apertura manual (HMI) |
| cmd | `reset` | Bool | FALSE | Borra fallas |
| sts | `isOpen` | Bool | | Mando de apertura activo |
| sts | `manual` | Bool | | En modo manual |
| sts | `fault` | Bool | | Alguna falla activa |
| par | `maxOpenTime` | Time | T#10S | Supervisión contra sobrellenado |
| flt | `openTooLong` | Bool | | Abierta más de `maxOpenTime` |

**`typeCylinder`** (cilindro de simple efecto con dos finales de carrera)

| Sección | Campo | Tipo | Default | Comentario |
|---|---|---|---|---|
| cmd | `autoExtend` | Bool | FALSE | Extender (bajar) pedido por la secuencia |
| cmd | `manMode` | Bool | FALSE | 1 = obedece `manExtend` |
| cmd | `manExtend` | Bool | FALSE | Extender manual (HMI) |
| cmd | `reset` | Bool | FALSE | Borra fallas |
| sts | `extended` | Bool | | En final de carrera extendido (abajo) |
| sts | `retracted` | Bool | | En final de carrera retraído (arriba) |
| sts | `moving` | Bool | | Entre finales de carrera |
| sts | `manual` | Bool | | En modo manual |
| sts | `fault` | Bool | | Alguna falla activa |
| par | `moveTimeout` | Time | T#3S | Tiempo máximo de carrera |
| flt | `extendTimeout` | Bool | | No llegó abajo a tiempo |
| flt | `retractTimeout` | Bool | | No llegó arriba a tiempo |
| flt | `sensorConflict` | Bool | | Ambos finales de carrera activos |

**`typeTank`** (lo usa `FB_Tank` en L12)

| Sección | Campo | Tipo | Default | Comentario |
|---|---|---|---|---|
| cmd | `reset` | Bool | FALSE | Borra fallas |
| sts | `levelLiters` | Real | | Nivel en litros (promediado) |
| sts | `levelPct` | Real | | Nivel en % de capacidad |
| sts | `low` | Bool | | Nivel bajo |
| sts | `high` | Bool | | Nivel alto |
| sts | `fault` | Bool | | Alguna falla activa |
| par | `rawMin` | Int | 0 | Valor crudo a 0 % (rango nominal del módulo) |
| par | `rawMax` | Int | 27648 | Valor crudo a 100 % (L12 explica el 27648) |
| par | `rawFaultLow` | Int | -691 | En este valor o menos hay falla de señal: 3.6 mA (L12) |
| par | `rawFaultHigh` | Int | 29376 | En este valor o más hay falla de señal: 21 mA (L12) |
| par | `capacityLiters` | Real | 200.0 | Capacidad del tanque |
| par | `lowLimitPct` | Real | 10.0 | Umbral de nivel bajo |
| par | `highLimitPct` | Real | 90.0 | Umbral de nivel alto |
| par | `hysteresisPct` | Real | 2.0 | Histéresis de las alarmas de nivel |
| flt | `sensorRange` | Bool | | Señal en zona de falla (cable roto o transmisor dañado) |

## Los objetos: interfaz y lógica

**`FB_Valve`** (LAD)

| Sección | Nombre | Tipo |
|---|---|---|
| Input | `interlockOk` | Bool |
| InOut | `valve` | `"typeValve"` |
| Output | `openOut` | Bool |
| Static | `statOpenReq` | Bool |
| Static | `instOpenTimer` | TON_TIME |

| Red | Contactos/condiciones | Bobina/instrucción | Comentario |
|---|---|---|---|
| 1 | (`valve.cmd.manMode` AND `valve.cmd.manOpen`) OR (NOT `valve.cmd.manMode` AND `valve.cmd.autoOpen`) | `statOpenReq` | Selección de modo |
| 2 | `statOpenReq` AND `interlockOk` | `instOpenTimer` (TON, PT := `valve.par.maxOpenTime`) | Supervisión de tiempo abierta |
| 3 | `instOpenTimer.Q` | S `valve.flt.openTooLong` | Enclava la falla |
| 4 | `valve.cmd.reset` AND NOT `statOpenReq` | R `valve.flt.openTooLong` | Reset solo sin pedido activo |
| 5 | `valve.flt.openTooLong` | `valve.sts.fault` | Resumen de fallas |
| 6 | `valve.cmd.manMode` | `valve.sts.manual` | |
| 7 | `statOpenReq` AND `interlockOk` AND NOT `valve.sts.fault` | `openOut`; en paralelo `valve.sts.isOpen` | Única escritura de la salida |

**`FB_Cylinder`** (LAD). Input `atRetracted`, `atExtended`, `interlockOk`; InOut `cyl : "typeCylinder"`; Output `extendOut`; Static `statExtendReq`, `instExtendTimer` y `instRetractTimer` (TON_TIME).

| Red | Contactos/condiciones | Bobina/instrucción | Comentario |
|---|---|---|---|
| 1 | Selección de modo igual que la válvula con `autoExtend`/`manExtend` | `statExtendReq` | |
| 2 | `statExtendReq` AND `interlockOk` AND NOT `atExtended` | `instExtendTimer` (PT := `cyl.par.moveTimeout`); Q → S `cyl.flt.extendTimeout` | Sin permiso no hay movimiento que supervisar |
| 3 | NOT `statExtendReq` AND NOT `atRetracted` | `instRetractTimer` (PT := `cyl.par.moveTimeout`); Q → S `cyl.flt.retractTimeout` | |
| 4 | `atRetracted` AND `atExtended` | S `cyl.flt.sensorConflict` | Sensor pegado o mal ajustado |
| 5 | `cyl.cmd.reset` AND NOT la causa de cada falla: NOT `instExtendTimer.Q`; NOT `instRetractTimer.Q`; NOT (`atRetracted` AND `atExtended`) | R de `extendTimeout`, `retractTimeout` y `sensorConflict`, una rama por falla | Regla 3: con la causa presente la falla no se borra ni un ciclo. Si se borrara, `FB_Station` vería la máquina sana, pasaría a IDLE y volvería a FAULT |
| 6 | OR de los tres `flt` | `cyl.sts.fault` | |
| 7 | `atExtended` → `cyl.sts.extended`; `atRetracted` → `cyl.sts.retracted`; NOT ambos → `cyl.sts.moving`; `cyl.cmd.manMode` → `cyl.sts.manual` | Asignaciones | |
| 8 | `statExtendReq` AND `interlockOk` AND NOT `cyl.sts.fault` | `extendOut` | Con falla el cilindro sube (estado seguro del tapador) |

**`FB_Conveyor` refactorizado.** Input `permit`, `jamSensor`; InOut `conv : "typeConveyor"`; Output `runOut`. Conserva el retardo de arranque de L07 (`par.startDelay`) y toma `autoRun` o `manRun` según `manMode`, igual que la válvula. El enclavamiento de L07 (`statRunLatch`) se elimina: `autoRun` y `manRun` son pedidos **por nivel** (la banda marcha mientras el pedido vale 1), y quien pide los mantiene: la secuencia de L10 escribe `autoRun` en cada ciclo según el estado, y en la HMI `manRun` será un interruptor, no un pulso (L10 lo borra al salir de MANUAL, para que un equipo no arranque solo al regresar). Así el objeto no necesita entrada de paro: quitar el pedido, perder `permit` o una falla lo detienen. Agrega además la falla `jam`: si `runOut` está activo y `jamSensor` permanece en 1 más de `conv.par.jamTime`, enclava `conv.flt.jam`; `conv.cmd.reset` la borra solo con `jamSensor` en 0 (la botella ya se retiró). En la estación, `jamSensor` es `"bottleAtExit"`: una botella que no se retira de la salida detiene la banda. Esto **sustituye** la supervisión de atasco que L05 puso en `FB_Station` (`statJam`, `instJamTimer`, B2 ocupado 10 s con la banda en marcha): borra esas dos Static y sus redes. ¿Por qué cambia el sensor? Desde L10 la secuencia detiene la banda con la botella en B2 a propósito, y el tiempo que tarda la botella en salir lo vigila el estado RELEASE con su propio límite; al objeto banda le queda vigilar lo que solo él puede ver: la salida bloqueada.

En `DB_Hmi` agrega: `conveyor : "typeConveyor"`, `valveFill : "typeValve"`, `capper : "typeCylinder"`, `tank : "typeTank"`. Llamadas desde `FB_Station`:

| Multiinstancia | Entradas físicas | InOut | Salida |
|---|---|---|---|
| `instConveyor` | `permit := "eStopOk"`, `jamSensor := "bottleAtExit"` | `"DB_Hmi".conveyor` | `"conveyorRun"` |
| `instFillValve` | `interlockOk := "eStopOk" AND "bottleAtFill"` | `"DB_Hmi".valveFill` | `"fillValveOpen"` |
| `instCapper` | `atRetracted := "capperUp"`, `atExtended := "capperDown"`, `interlockOk := "eStopOk" AND NOT "conveyorRun"` | `"DB_Hmi".capper` | `"capperExtend"` |

Los interbloqueos (la válvula solo abre con botella en B2; el tapador no baja con la banda en marcha) viven en la llamada, porque son de esta máquina; la supervisión de tiempo vive en el objeto, porque es de toda válvula.

## Ejemplo en PLCSIM

Objetivo: operar dos válvulas independientes usando solo su estructura.

1. Agrega a `DB_Hmi` un `valveTest : "typeValve"` y en `FB_Station` una segunda multiinstancia `instTestValve` de `FB_Valve` con `interlockOk := TRUE` y salida a una Static `statTestValveOut`.
2. Compila, descarga a PLCSIM, RUN.
3. Crea una tabla de observación (o SIM table) con `"DB_Hmi".valveFill` y `"DB_Hmi".valveTest` completos (puedes arrastrar la estructura y expandirla) y `"bottleAtFill"`.
4. Pon `valveTest.cmd.autoOpen` en 1. **Esperado:** `valveTest.sts.isOpen` = 1 y `valveFill` no cambia.
5. Deja `autoOpen` en 1 más de 10 s. **Esperado:** `valveTest.flt.openTooLong` = 1, `sts.fault` = 1, `sts.isOpen` = 0.
6. Pon `autoOpen` en 0 y da un pulso en `cmd.reset`. **Esperado:** la falla se borra. Repite el reset con `autoOpen` en 1: la falla no se borra (regla de la red 4).
7. Pon `valveFill.cmd.manMode` = 1 y `manOpen` = 1 con `"bottleAtFill"` en 0. **Esperado:** no abre (interbloqueo de la llamada). Con `"bottleAtFill"` en 1, abre.
8. Abre `instStation` en línea: verás `instFillValve` e `instTestValve` con sus propios `statOpenReq` y timers.

Al terminar, conserva `valveTest` e `instTestValve`: L18 los usa para validar el faceplate de válvula y ahí decides si los borras.

## Práctica

Entregable que hace crecer `EstacionLlenado`:

1. Crea `typeConveyor`, `typeValve`, `typeCylinder` y `typeTank` con comentario en cada campo.
2. Crea `FB_Valve` y `FB_Cylinder` y refactoriza `FB_Conveyor` a InOut con `typeConveyor`. Encabezado de bloque según S10 (versión 0.2.0).
3. Agrega las cuatro estructuras a `DB_Hmi` y conecta las tres multiinstancias en `FB_Station` como en la tabla de llamadas. Mientras no exista la secuencia (L10), `FB_Station` pone `autoRun`, `autoOpen` y `autoExtend` en FALSE; prueba todo en manual desde la tabla de observación.
4. Prueba cada objeto con una tabla de observación `TestEquipos` (PascalCase para tablas, S10 4.5): marcha/apertura manual, cada falla, reset con y sin causa.
5. Guarda tus parámetros ajustados con snapshot → "Copy snapshots to start values".

Criterio de aceptación: cada objeto se opera solo desde su estructura; cada falla se provoca, se ve en `flt`, bloquea la salida y se borra con reset solo cuando la causa desapareció; ninguna red de los FB lee tags globales.

## Errores comunes

| Error | Consecuencia | Corrección |
|---|---|---|
| UDT gigante "por si acaso" (40 campos sin uso) | Memoria y HMI llenas de basura; cada cambio es incompatible | Solo lo que el objeto usa hoy; versiona después (L13) |
| Cambiar un UDT usado en 30 lugares sin plan | Recompilación masiva y DB reinicializados en la siguiente descarga | Planear el cambio, snapshot antes, librería con versiones (L13) |
| Struct anónima en DB o interfaz | Copias incompatibles, peor rendimiento | UDT con prefijo `type` (S10, 4.2.4; S48) |
| UDT por Input en un FB | El FB trabaja sobre una copia; lo que escribe no regresa | InOut (S45; S10, 4.1.5) |
| La secuencia escribe `sts` o la salida física | Dos dueños para el mismo dato | La secuencia solo escribe `cmd` |
| Reset que borra la falla con la causa presente | La máquina rearranca en falla | Reset condicionado a que la causa desapareció |
| Sin datos para la HMI | En L18 hay que rehacer el UDT | `sts` y `flt` pensados desde hoy para el faceplate |
| Pasar toda la estructura y perder la traza en referencias cruzadas | No encuentras quién usa un campo | Ver nota abajo |

Nota de diagnóstico: Schrynemakers advierte que al pasar una estructura completa a un bloque, el uso interno de sus campos puede no aparecer en las referencias cruzadas; él recomienda acceso directo en bloques que se llaman una sola vez y paso por interfaz en los reutilizables (K04) [fuente única]. En el curso seguimos la guía de Siemens (todo por interfaz en objetos estándar), y compensamos con nombres consistentes y con los filtros de la búsqueda global de V21 para código e interfaces, que facilitan seguir una señal a través de bloques (S01).

## Plantilla: ficha de diseño de un objeto estándar

Llénala antes de programar cualquier objeto nuevo y guárdala en `docs/objetos/` de tu repositorio.

| Campo | Contenido |
|---|---|
| Objeto | `FB_<Nombre>` + `type<Nombre>`, versión |
| Equipo físico | Qué controla, entradas y salidas físicas (con estado eléctrico normal) |
| Entradas por Input | Sensores, permisos/interbloqueos (lógica positiva: 1 = OK) |
| Salidas por Output | Mandos físicos; estado seguro con falla |
| `cmd` | Pedidos automáticos, manuales, modo, reset |
| `sts` | Lo que la secuencia y la HMI necesitan saber |
| `par` | Tiempos y límites, con valor por defecto y unidades |
| `flt` | Una causa por Bool; condición de activación; condición de reset |
| Modos | Cómo decide entre automático y manual |
| Supervisiones | Timers y condiciones, con su parámetro |
| Prueba | Casos mínimos: operación normal, cada falla, reset con y sin causa |
| Qué no hace | Interbloqueos de máquina (van en la llamada), secuencia |

## Puntos clave

- Un equipo = un UDT con `cmd`, `sts`, `par`, `flt` + un FB que lo recibe por InOut.
- Nada de Struct anónimas sueltas; Struct internas dentro del UDT sí, y se promueven a UDT cuando se necesiten solas.
- El objeto decide el modo, supervisa, enclava fallas y escribe su salida una vez; la secuencia solo pide.
- Los interbloqueos propios de la máquina van en la llamada; las supervisiones propias del equipo, dentro del objeto.
- La retentividad aplica a toda la estructura: guarda los parámetros con snapshot o en un DB de parámetros aparte.

## Quiz

1. ¿Qué diferencia hay entre una Struct anónima y un PLC data type, y qué ventaja concreta tiene el segundo al cambiar la estructura?
2. ¿Por qué `typeValve` entra a `FB_Valve` como InOut y no como Input?
3. ¿Qué cuatro secciones tiene un objeto estándar del curso y quién escribe cada una?
4. ¿Por qué el interbloqueo "solo abrir con botella en B2" no está dentro de `FB_Valve`?
5. Menciona dos inconvenientes de abusar de los UDT.

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. La Struct anónima se define en el tag que la usa; el UDT se define una vez en "PLC data types". Si cambias el UDT, todas las ubicaciones de uso se actualizan automáticamente; con Struct anónimas hay que cambiar cada copia. Además las Struct anónimas no son compatibles con un UDT de la misma forma y cuestan rendimiento (S48).
2. Porque el FB tiene que escribir `sts` y `flt` de vuelta y leer `cmd`. Por Input recibiría una copia y lo que escribe no regresaría al DB; por InOut trabaja por referencia sobre los datos originales, sin copiar la estructura (S45; S10, 4.1.5).
3. `cmd` (la escriben la secuencia y la HMI), `sts` (solo el FB), `par` (HMI o ingeniería) y `flt` (solo el FB; se borra con `cmd.reset`).
4. Porque es una regla de esta máquina, no de toda válvula. Si se mete al objeto, el FB ya no sirve para una válvula de enjuague u otra máquina. Se conecta en `interlockOk` al llamarlo.
5. Cualquiera de estos: UDT con campos que nadie usa (memoria y HMI saturadas); cambios en un UDT muy usado que obligan a recompilar y pueden reinicializar DB; anidamiento excesivo que complica el diagnóstico y consume niveles (8 en UDT); dificultad para rastrear campos en referencias cruzadas cuando se pasa la estructura completa (B01 cap. 3; S48; K04).

</details>

## Para profundizar

- **Bee** (B01): cap. 3, págs. 64-89 (structs y UDT, buenas prácticas, inconvenientes y abuso de UDT); cap. 6, págs. 184-211 (objetos de control estándar: planeación de interfaces, flexibilidad, extensión). Es el mejor complemento de esta lección. Bee usa V17; el concepto es idéntico en V21. En el PDF, suma 17.
- **Hegamurl**: H20 "Data Types and How to know what you need!" [sin minutos: el subtítulo automático del video no es legible] (V16).
- **Siemens**: Programming Guideline (S09), 3.6.4-3.6.5; Programming Styleguide (S10), 4.1.5 y 4.2.4.

## Estado de verificación

Tu entorno es TIA Portal V21 con CPU S7-1500. "Verificado en V21" significa que la ruta o el comportamiento se leyó en la documentación `/v21/` de Siemens; lo que viene de guías anteriores (S09 de 2018, S10 de 2015) se marca así. Los recuadros "Si usas S7-1200 G2" se verificaron en la documentación del G2 indicada.

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Definición de UDT, actualización automática de usos, anidamiento de 8 niveles (ARRAY de UDT = 3 niveles) | Verificado en V21 | S48 |
| Desventajas de Struct anónimas (incompatibilidad, rendimiento, memoria); Struct dentro de UDT con más opciones | Verificado en V21 | S48 |
| "Add new data type" en la carpeta "PLC data types" | Verificado en V21 | S48 ("Using PLC data types (UDT)") |
| Estructuras en InOut por referencia | Verificado en V21 | S45 |
| Retentividad de un tag estructurado aplica a toda la estructura | Verificado en V21 | S44 |
| G2: programación e instrucciones idénticas a S7-1500 salvo excepciones (recuadro) | Verificado en V21 | S40 |
| Filtros de búsqueda global para código e interfaces en V21 | Novedad de V21 (What's new V21) | S01 |
| Prefijo `type`, UDT en lugar de Struct, estructuras por InOut | Guía de estilo 2015 | S10 |
| División Cfg/Par/Sts/Cmd/Flt; Struct internas en lugar de UDT por sección; Rockwell requiere UDT por subestructura | [fuente única] (K02) | K02 |
| Referencias cruzadas que no muestran el uso interno al pasar estructuras completas | [fuente única] (K04) | K04 |
| Que una tabla de observación permita arrastrar y expandir una estructura completa | No verificado (comportamiento habitual, sin página leída) | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21 — SIMATIC STEP 7 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500, V1.6 | https://support.industry.siemens.com/cs/ww/en/view/81318674 |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500, V1.1 | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S40 | Siemens AG | STEP 7 V21: Automation system S7-1200 G2 compared with S7-1200 and S7-1500 (recuadro G2) | https://docs.tia.siemens.cloud/r/en-us/v21/functional-description-of-s7-1200-g2-cpus-s7-1200-g2/automation-system-s7-1200-g2-compared-with-s7-1200-and-s7-1500-s7-1200-g2 |
| S44 | Siemens AG | STEP 7 V21: Setting retentivity in a global data block | https://docs.tia.siemens.cloud/r/en-us/v21/programming-data-blocks/setting-retentivity/setting-retentivity-in-a-global-data-block |
| S45 | Siemens AG | STEP 7 V21: Transfer parameter as copy or as pointer | https://docs.tia.siemens.cloud/r/en-us/v21/programming-basics/block-calls/parameter-transfer-at-block-call/transfer-parameter-as-copy-or-as-pointer |
| S48 | Siemens AG | STEP 7 V21: Basics of PLC data types (UDT); Basic information on STRUCT; Using PLC data types (UDT) | https://docs.tia.siemens.cloud/r/en-us/v21/data-types/plc-data-types-udt/basics-of-plc-data-types-udt · https://docs.tia.siemens.cloud/r/en-us/v21/data-types/struct-data-structure-anonymous-structures/basic-information-on-struct · https://docs.tia.siemens.cloud/r/en-us/v21/programming-recommendations-s7-1200-s7-1500/using-plc-data-types-udt-s7-1200-s7-1500 |
| K02 | Hans Schrynemakers | Structuring PLC Applications: Rockwell Studio 5000 vs. Siemens TIA Portal | https://www.plcskilltree.com/blog/structuring-plc-applications-rockwell-studio-5000-vs-siemens-tia-portal |
| K04 | Hans Schrynemakers | 7 Strategies for Designing Troubleshooting-Friendly PLC Applications | https://www.plcskilltree.com/blog/7-tips-for-designing-troubleshooting-friendly-PLC-applications |
| H20 | Hegamurl | Data Types and How to know what you need! | https://www.youtube.com/watch?v=QQIRjqPiDMU |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17, 2022) | Libro del alumno (PDF local) |
