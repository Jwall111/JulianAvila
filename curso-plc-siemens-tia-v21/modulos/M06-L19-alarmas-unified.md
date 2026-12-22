# L19. Alarmas: discretas, analógicas, clases y alarmas desde el PLC

> Módulo M06 · Prerrequisitos: L16, L17 · Duración estimada: 3-4 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

- Diseñar un catálogo de alarmas de la estación (texto, clase, causa, acción del operador).
- Configurar alarmas discretas y analógicas en WinCC Unified V21 con sus disparadores.
- Elegir la clase de alarma correcta según si debe acusarse o no.
- Mostrar alarmas con el control de alarmas (alarm control), el indicador (alarm indicator) y la línea de alarmas (alarm line).
- Generar una alarma desde el PLC con `Program_Alarm` en tu S7-1500 y hacerla llegar al runtime Unified, y saber qué aporta ProDiag.
- Decidir, alarma por alarma, si conviene definirla en la HMI o en el PLC.

## Prerrequisitos

- L16: `DB_Diag.ioFault` y el estado `FAULT` en `FB_Station`.
- L17: `HMI_Estacion` (MTP700 Unified Comfort) simulando con PLCSIM y `PLC_Estacion` (CPU 1511-1 PN); L18: pantalla `Alarms`.
- L12: nivel del tanque escalado en litros.

## Por qué importa

Una alarma es un mensaje para alguien que está ocupado. "Error 3" no le dice nada al operador de turno nocturno; "Atasco en estación de llenado: botella no llegó a B2 en 5 s. Retire la botella y presione Reset" le dice qué pasó, dónde y qué hacer. En mantenimiento seguro te tocó llegar a una máquina con 40 alarmas activas y ninguna útil. El diseño de alarmas es donde se nota quién pensó en el operador.

Una alarma que "parpadea" cada segundo no solo molesta: para el Unified Basic Panel, Siemens indica que escribir demasiadas alarmas en poco tiempo al buffer reduce la vida de la memoria interna y recomienda revisar cantidad y frecuencia (S52, cap. 8.13) [verificado en V20 para Unified Basic; no verificado para tu Unified Comfort]. Aunque tu panel sea otro, el criterio es el mismo: alarmas que oscilan se filtran en la PLC.

## Tipos de alarma en Unified V21

| Tipo | Qué es | Dónde se configura | Fuente |
|---|---|---|---|
| Discreta (discrete alarm) | Cambio de estado de un bit de un tag | Editor "HMI alarms", pestaña "Discrete alarms" | S57 |
| Analógica (analog alarm) | Violación de un límite de un valor | Editor "HMI alarms", pestaña "Analog Alarms" | S57 |
| Alarma de PLC definida por el usuario | Se crea en STEP 7 y la PLC la envía a la HMI con sello de tiempo y valores | STEP 7 (gestión central de alarmas en la PLC) | S57 |
| Alarmas de sistema | Estados del dispositivo y del controlador (comunicación, operación) | Predefinidas | S57 |

**Alarmas desde el PLC en tu caso.** La página de V21 "User-defined PLC alarms (RT Unified)" dice que WinCC Unified admite alarmas de PLC solo desde una **SIMATIC S7-1500**, actualizadas automáticamente por la gestión central de alarmas de la PLC, a partir de firmware 2.0 (S57, S85). Tu 1511-1 PN con FW V4.1 cumple. Por eso en esta lección usas **las dos vías**: alarmas HMI (discretas y analógicas) alimentadas por bits y valores que calcula la PLC, y alarmas generadas en el PLC con `Program_Alarm` (sección "Alarmas desde el PLC" más abajo).

## Clases de alarma

La clase define el aspecto (colores y parpadeo por estado) y el modelo de acuse: sin acuse, acuse simple, o acuse y confirmación (S57). Estados con color configurable: Incoming, Incoming/outgoing, Incoming/acknowledged, Incoming/outgoing/acknowledged.

Clases predefinidas útiles para la estación (S57, "Alarm classes (RT Unified)"):

| Clase | Acuse | Uso en la estación |
|---|---|---|
| `Alarm` | Debe acusarse | Fallas que detienen la máquina (`FAULT`) |
| `Warning` | Debe acusarse | Condiciones que requieren atención sin parar (nivel bajo) |
| `Notification` | No requiere acuse | Avisos de operación (receta cambiada) |
| `Information` | Sin estado saliente, sin acuse, solo registro | Eventos para la bitácora |
| `AlarmWithReset` / `WarningWithReset` | Acuse y reset | Cuando el proceso exige confirmación explícita |

Las clases predefinidas están protegidas contra escritura y no se borran; puedes cambiar colores. Puedes crear clases propias (nombre, máquina de estados, prioridad, registro opcional) (S57). Si usas el Unified Basic Panel alternativo, admite hasta 32 clases (S52, V20).

## Configurar una alarma discreta

Procedimiento V21 (S57, "Configuring discrete alarms" y "Configure trigger"):

1. Abre el editor **"HMI alarms"**, pestaña **"Discrete alarms"**, doble clic en "<Add>". Nombre de hasta 128 caracteres.
2. En el Inspector, "Properties > General": clase (por defecto "Alarm") y prioridad 0-16.
3. En "Properties > Trigger": elige el **tag** y el **bit** que disparan la alarma; opcionalmente, flanco de subida o de bajada.

Tipos permitidos para el tag de disparo: Bool; Byte, Word, DWord, LWord; arreglos de Byte/Word/DWord/LWord; arreglos de enteros con y sin signo (S57). **Cada uso de un tag de disparo requiere un bit distinto.** S01 indica que V21 amplía las alarmas discretas a tags enteros; la lista de tipos de la página lo refleja en arreglos de enteros [detalle de tipos escalares no verificado].

Tip oficial: puedes crear las alarmas discretas desde el editor "HMI tags", pestaña "Discrete alarms" del tag (S57).

## Configurar una alarma analógica

1. "HMI alarms" > pestaña **"Analog Alarms"** > "<Add new>"; clase y prioridad.
2. "Properties > Trigger": tag y límite; tipos permitidos: Int, Real, LReal, SInt, USInt, UInt, UDInt, ULInt.
3. Modo ("Mode"): Less, Greater, Equal, Not equal, Less or equal, Greater or equal (S57).

Restricciones (S57): un tag solo puede vigilarse con un procedimiento de alarma (analógico **o** discreto); no uses los tags de disparo para otra cosa. Histéresis y retardo no aparecen en las páginas V21 consultadas [no verificado]: si el nivel oscila en el límite, filtra en la PLC.

## Mostrar alarmas

| Objeto | Qué hace (V21) | Fuente |
|---|---|---|
| Alarm control | Lista de alarmas con acuse, filtros, columnas, alarmas registradas | S57 |
| Alarm indicator | Icono + contador de alarmas pendientes; modo pop-up (por defecto) o "Show always"; evento "Alarm state - button touched" para abrir el control de alarmas, por ejemplo con la función de sistema "OpenAlarmControlFromIndicator" | S57 |
| Alarm line | Una línea con hasta 3 alarmas activas; solo muestra, **no permite seleccionar ni acusar**; soportado desde V20 Upd2; no se puede usar dentro de faceplates | S57 |

Ninguna de estas páginas indica qué paneles los soportan [no verificado por panel]; compruébalo al insertarlos en tu MTP700 Unified Comfort. Si usas el Unified Basic Panel alternativo, recuerda que admite 5 objetos de "Controls" por pantalla (S52, V20).

Diseño recomendado: alarm indicator y alarm line en la barra común (`FP_NavBar` de L18 no puede contener la alarm line, porque no se admite en faceplates; ponla directamente en cada pantalla o en un área común), y el alarm control completo en la pantalla `Alarms`.

## Lado PLC: bits de alarma con criterio

```scl
// En FB_Station: palabra de alarmas para la HMI (no se enclava aquí;
// el enclavamiento de la falla lo hace la maquina de estados en FAULT)
"DB_Hmi".alarms.word1.%X0 := "DB_Hmi".conveyor.flt.jam;    // A01 atasco en la salida (B3)
// %X1 reservado: A02 (falla de E/S) se genera en el PLC con instAlarmIoFault (Program_Alarm)
"DB_Hmi".alarms.word1.%X2 := NOT "eStopOk";                // A03 paro de emergencia
"DB_Hmi".alarms.word1.%X3 := "DB_Hmi".capper.flt.extendTimeout
                             OR "DB_Hmi".capper.flt.retractTimeout;  // A04 tapador no llega
"DB_Hmi".alarms.word1.%X4 := #statStepTimeout;             // A05 la botella no llego a B3 en RELEASE
"DB_Hmi".alarms.word1.%X5 := #statBottleLost;              // A07 botella retirada en FILL o CAP
"DB_Hmi".alarms.word1.%X6 := "DB_Hmi".tank.flt.sensorRange;     // A08 senal de nivel en falla
"DB_Hmi".alarms.word1.%X7 := "DB_Hmi".valveFill.flt.openTooLong; // A09 valvula abierta de mas
"DB_Hmi".alarms.word1.%X8 := "DB_Hmi".capper.flt.sensorConflict; // A10 B4 y B5 activos a la vez
```

(`alarms.word1` es un `Word` nuevo en `DB_Hmi`. La falla de E/S de L16 y L20 (módulo, módulo retirado o estación) entra por A02. Las demás causas son las fallas que ya existen: `flt` de los objetos de L09 y las fallas de tiempo de paso y de botella perdida de L10. A06 es la alarma analógica de nivel alto, por eso no tiene bit.) Revisa que cada causa de `tempFaultCond` tenga su alarma: si la máquina puede parar por algo que la HMI no muestra, el operador se queda sin saber qué hacer. Un bit por alarma, nunca reutilizado, y el texto de la alarma documenta el número. Un bit reservado se queda reservado: no lo reasignes a otra alarma.

## Alarmas desde el PLC: Program_Alarm y gestión central

Con una S7-1500 la alarma puede nacer en el programa, no en la HMI. Ventajas que documenta Siemens para Unified: la PLC envía la alarma con su sello de tiempo y valores de proceso, la clase se asigna en STEP 7, y con la actualización automática ya no tienes que volver a cargar la HMI cuando cambias alarmas del PLC (S57, S85).

**Paso 1: crear la alarma en el FB** (S86, "Creating program alarms (S7-1500)"):

1. Abre el FB donde vive la condición (para la estación, `FB_Station`).
2. Inserta la llamada a **`Program_Alarm`**, que está en la task card "Instructions", en **"Extended instructions" > "Alarms"**. La interfaz de la alarma se crea automáticamente en el área "Static" del FB, es decir, como multiinstancia.
3. Si quieres, renómbrala en el diálogo que aparece. Para seguir la convención de multiinstancias (`inst`), usa `instAlarmIoFault`.
4. En S7-1500 debes indicar la **clase de alarma** al crearla (S86).

La página V21 consultada no nombra los parámetros de entrada de `Program_Alarm` ni describe los valores asociados [no verificado]: conecta la entrada de disparo que TIA muestra en la llamada a `"DB_Diag".ioFault` y escribe el texto de la alarma en el editor de alarmas del PLC. No uses valores asociados hasta revisarlos en la ayuda de tu instalación.

**Paso 2: activar la gestión central y la actualización automática** (S85, "Configuring automatic updates of PLC alarms on the HMI device"):

| Requisito | Dónde |
|---|---|
| Conexión HMI entre el panel y una S7-1500 (desde FW 2.0) | Conexión de L17 |
| Opción **"Central alarm management in the PLC"** activa | Propiedades de la CPU |
| Alarmas de PLC configuradas en STEP 7 y un alarm control en la HMI | Paso 1 y pantalla `Alarms` |
| Los mismos idiomas (tres o menos) en la PLC y en la HMI | Idiomas del proyecto |
| Opción **"Automatic update"** activa para esa conexión | "Runtime settings" del panel; Siemens indica que viene activa por defecto para conexiones S7-1500 |

Sin "Automatic update", la HMI no recibe alarmas de PLC por esa conexión; si falta un texto en el idioma del panel, verás "##Text missing##" (S85). Las clases de visualización (display classes), asignadas en STEP 7, deciden qué panel muestra qué alarmas; puedes activar hasta 17 por dispositivo (S57).

**Qué no se verificó:** que las alarmas de `Program_Alarm` lleguen al runtime Unified cuando la PLC es una instancia de S7-PLCSIM [no verificado en PLCSIM]. Es el paso 6 del ejemplo.

### ProDiag en una frase (y su licencia)

ProDiag es la supervisión de máquina integrada en STEP 7 para S7-1500: defines supervisiones sobre operandos y STEP 7 genera las alarmas. Requisitos en V21: **STEP 7 Professional** y **CPU S7-1500 con firmware V2.0 o superior** (S87). Licencia: solo se cuenta el número de supervisiones instanciadas en el código; **las primeras 25 son gratuitas** y después se necesita una licencia por cada bloque de hasta 250 (S87). V21 agrega nombre y etiqueta de instancia por supervisión para textos de alarma más claros (S01). En este curso no lo implementas: con la estación cabes en el límite gratuito, pero ProDiag merece su propio proyecto. Bee lo trata en el cap. 12.

### ¿Alarma HMI o alarma de PLC?

| Criterio | Alarma HMI (discreta/analógica) | Alarma de PLC (`Program_Alarm`) |
|---|---|---|
| Dónde se define el texto | Proyecto de la HMI | Programa de la PLC |
| Sello de tiempo | El del panel al detectar el cambio | El de la PLC, con valores de proceso (S57) |
| Cambiar una alarma | Recargar la HMI | Con "Automatic update", sin recargar la HMI (S85) |
| Varios paneles ven la misma alarma | Se configura en cada HMI | Una vez en la PLC; clases de visualización por panel |
| Aplica a | Cualquier PLC conectada | S7-1500 (FW ≥ 2.0) con Unified (S57) |

Decisión de diseño para la estación: las alarmas de proceso que ya calculas en bits (atasco, cilindro, nivel) quedan como alarmas HMI, para que practiques ambas configuraciones; la falla de E/S (A02), que nace en el OB82 de L16, pasa a ser alarma de PLC con `instAlarmIoFault`. **Una alarma vive en un solo lugar**: por eso el bit 1 de `alarms.word1` queda reservado.

> **Si usas S7-1200 G2:** la guía de migración de la G2 dice que sus instrucciones de alarma tienen "S7-1500 functionality" (S16), pero la página V21 de Unified solo admite alarmas de PLC desde S7-1500 y aclara que las S7-1200 no soportan la gestión central de alarmas (S57, S85). No se verificó si una G2 entrega alarmas de PLC a un runtime Unified [no verificado para G2]: con la G2, usa alarmas HMI alimentadas por bits, como en la primera parte de esta lección. ProDiag es solo S7-1500 (S87).

## Ejemplo en PLCSIM

1. Configura en "HMI alarms": A01, A03-A05 y A07-A10 discretas sobre `alarms.word1` (bits 0 y 2 a 8), clase `Alarm`; analógica W01 "Nivel bajo del tanque" (`tank.sts.levelLiters`, Less, clase `Warning`) y analógica A06 "Nivel alto del tanque" (Greater, clase `Alarm`).
2. En `Alarms` coloca el alarm control; en `Main`, el alarm indicator y la alarm line.
3. Arranca la simulación (HMI primero, luego PLCSIM). Ejecuta `SEQ_00_Init`.
4. **Atasco:** corre `SEQ_01_CicloNormal` sin la fila 9 (no retires la botella de la salida: `bottleAtExit` se queda en 1 con la banda en marcha). **Resultado esperado:** a los 10 s `FB_Conveyor` enclava `flt.jam`, la máquina va a `FAULT`, A01 llega (Incoming), el indicador cuenta 1 y la alarm line la muestra. Acúsala en el alarm control: pasa a Incoming/acknowledged. Retira la condición y presiona Reset: pasa a saliente.
5. **Nivel:** en la SIM table baja `tankLevelRaw` hasta que el nivel escalado cruce el límite. **Resultado esperado:** llega W01; súbelo de nuevo y observa la salida.
6. **Falla de módulo (alarma de PLC):** con `instAlarmIoFault` en `FB_Station`, "Central alarm management in the PLC" activa y "Automatic update" en la conexión, descarga PLC y HMI, y dispara el evento de diagnóstico de L16. **Resultado esperado:** la máquina va a `FAULT` y A02 aparece en el alarm control con el sello de tiempo de la PLC. **Si no aparece** en simulación, revisa idiomas y opciones de S85; si todo está bien y aun así no llega, anótalo en `ENTORNO.md` como límite de la simulación (no verificado) y deja A02 temporalmente como alarma HMI en el bit 1 reservado, documentando la desviación.
7. Cambia el texto de A02 en el PLC, descarga solo la PLC y vuelve a disparar el evento. **Qué observar:** si el nuevo texto llega sin recargar la HMI (actualización automática, S85).
8. Intenta acusar desde la alarm line. **Resultado esperado:** no se puede; está documentado como solo visualización (S57).

## Práctica

Entregable: catálogo `docs/alarmas.md` con la plantilla de abajo (A01-A10 y dos advertencias) y su configuración en el proyecto. Agrega al plan de pruebas los casos P-11 a P-13 (una alarma discreta, una analógica y la alarma de PLC por falla de E/S) con llegada, acuse y salida como criterio de aceptación. En el catálogo, agrega la columna "Origen" (HMI o PLC). Este catálogo es la base del manual de operador de L23.

## Errores comunes

- **Textos inútiles** ("Error 3", "Falla general").
- **Una sola clase para todo**: el operador no distingue qué para la máquina.
- **Alarmas que se acusan solas** o que no se pueden acusar porque la clase es incorrecta.
- **Reutilizar un bit** de disparo en dos alarmas (S57 lo prohíbe).
- **Vigilar el mismo tag con alarma analógica y discreta** (S57).
- **Alarmas que parpadean** por un valor que oscila en el límite: filtra en la PLC; además desgastan la memoria del panel (S52).
- **Definir la misma alarma en la HMI y en el PLC.** El operador la ve dos veces y acusa dos veces; una alarma vive en un solo lugar.
- **Olvidar "Central alarm management in the PLC" o "Automatic update".** Sin ellas no llegan las alarmas de PLC (S85).
- **Idiomas distintos en PLC y HMI.** Aparece "##Text missing##" (S85).
- **Crecer ProDiag sin contar supervisiones.** Más de 25 instanciadas requieren licencia (S87).

## Plantilla: catálogo de alarmas

| ID | Texto para el operador | Clase | Tipo y disparo | Causa probable | Acción del operador | Reacción de la máquina |
|---|---|---|---|---|---|---|
| A01 | Atasco en la salida: hay una botella en B3 desde hace más de 10 s con la banda en marcha | Alarm | Discreta, `alarms.word1` bit 0 (`conveyor.flt.jam`) | Botella no retirada, caída en la salida o sensor B3 sucio | Retirar la botella, limpiar B3, Reset | `FAULT`, banda parada |
| A02 | Falla de E/S: módulo dañado, retirado o estación sin comunicación | Alarm (clase del PLC) | Alarma de PLC, `instAlarmIoFault` (`Program_Alarm`) disparada por `DB_Diag.ioFault`; bit 1 de `alarms.word1` reservado | Cableado o módulo dañado | Llamar a mantenimiento | `FAULT` |
| A03 | Paro de emergencia activado | Alarm | Discreta, bit 2 | Botón de emergencia o cadena abierta | Verificar causa, liberar, Reset | Salidas en estado seguro |
| A07 | Botella retirada durante el llenado o tapado | Alarm | Discreta, bit 5 (`statBottleLost`) | Botella caída o retirada, sensor B2 sucio | Retirar la botella incompleta, revisar B2, Reset | `FAULT`, válvula cerrada |
| A08 | Señal del sensor de nivel LT1 en falla | Alarm | Discreta, bit 6 (`tank.flt.sensorRange`) | Cable roto o transmisor dañado | Llamar a mantenimiento; Reset con la señal normal | `FAULT` |
| W01 | Nivel bajo del tanque | Warning | Analógica, `tank.sts.levelLiters` Less | Falta producto | Rellenar tanque | Termina la botella en curso; la siguiente espera en `POSITION` |
| … | | | | | | |

Reglas del catálogo: texto que diga qué, dónde y qué hacer; un bit por alarma; clase según si para la máquina; acción ejecutable por el operador; origen único (HMI o PLC).

## Puntos clave

- Discretas por bit, analógicas por límite; cada bit de disparo se usa una sola vez.
- La clase define colores y acuse: `Alarm`/`Warning` se acusan, `Notification` no.
- Alarm line solo muestra; el acuse se hace en el alarm control.
- Con tu S7-1500, `Program_Alarm` genera alarmas en el PLC que llegan a Unified con "Central alarm management in the PLC" y "Automatic update"; ProDiag requiere STEP 7 Professional y es gratuito hasta 25 supervisiones.
- Con S7-1200 G2 + Unified, las alarmas se configuran en la HMI y la PLC aporta bits y valores.

## Quiz

1. ¿Qué diferencia hay entre una alarma discreta y una analógica en Unified V21?
2. ¿Qué define una clase de alarma? Da un ejemplo de clase que requiere acuse y una que no.
3. ¿Qué tipos de dato acepta el tag de disparo de una alarma discreta en V21?
4. ¿Qué muestra un alarm indicator y qué puede hacer el operador al tocarlo?
5. ¿Qué configuras para que una alarma `Program_Alarm` de tu 1511-1 PN aparezca en el alarm control del MTP700 Unified Comfort?
6. ¿Por qué A02 no debe existir a la vez como alarma HMI y como alarma de PLC?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. La discreta se dispara por el estado de un bit de un tag; la analógica por la violación de un límite con un modo (Less, Greater, Equal, etc.) (S57).
2. El aspecto por estado y el modelo de acuse (sin acuse, acuse simple, acuse y confirmación). `Alarm` y `Warning` deben acusarse; `Notification` no (S57).
3. Bool; Byte, Word, DWord, LWord; arreglos de esos tipos y arreglos de enteros con y sin signo (S57).
4. Si hay alarmas pendientes y cuántas (icono y contador). Con el evento "Alarm state - button touched" se puede abrir el control de alarmas, por ejemplo con "OpenAlarmControlFromIndicator" (S57).
5. `Program_Alarm` dentro de un FB (Extended instructions > Alarms) con su clase de alarma; "Central alarm management in the PLC" activa en las propiedades de la CPU; "Automatic update" activa en los Runtime settings del panel para esa conexión; los mismos idiomas (tres o menos) en PLC y HMI; y un alarm control en la HMI (S85, S86).
6. Porque el operador la vería y acusaría dos veces y nadie sabría cuál es la fuente de verdad; además, al cambiar el texto en un lado, el otro queda desactualizado. Un origen por alarma.

</details>

## Para profundizar

- **Bee**, cap. 12, págs. 310-330 (controles de alarma, clases, alarm tags, alarmas desde PLC, supervisiones). V17 y en buena parte WinCC clásico; las alarmas desde PLC y las supervisiones ProDiag **aplican a tu S7-1500**.
- **Hegamurl**, H06 "HMI Easy Alarms" (Comfort, V15): 03:27-04:26 (alarmas discretas con tag entero y bit), 06:30 (clase), 07:26 (prueba), 12:23 (acuse), 13:18-16:24 (analógicas). Los editores de Comfort se parecen, pero los nombres de clases y objetos de Unified son otros.

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| Editor "HMI alarms", pestañas "Discrete alarms" y "Analog Alarms", "Properties > Trigger", prioridad 0-16, 128 caracteres | Verificado en V21 | S57 |
| Tipos de disparo y modos de alarma analógica; restricciones de uso de tags | Verificado en V21 | S57 |
| Clases predefinidas y su acuse | Verificado en V21 | S57 |
| Alarm indicator y alarm line (comportamiento y restricciones) | Verificado en V21 | S57 |
| Alarmas de PLC solo S7-1500 FW ≥ 2.0 en Unified | Verificado en V21 (oficial, dos páginas) | S57, S85 |
| "Central alarm management in the PLC", "Automatic update" en Runtime settings, idiomas, "##Text missing##", S7-1200 sin gestión central | Verificado en V21 | S85 |
| `Program_Alarm` en Extended instructions > Alarms, interfaz en Static, clase obligatoria en S7-1500 | Verificado en V21 | S86 |
| Parámetros de `Program_Alarm` y valores asociados | No verificado | — |
| Alarmas de PLC con PLCSIM llegando a Unified | No verificado | — |
| ProDiag: STEP 7 Professional, S7-1500 FW ≥ V2.0, 25 supervisiones gratis, licencia por 250 | Verificado en V21 | S87 |
| Alarmas de PLC con S7-1200 G2 en Unified | No verificado (conflicto entre S16 y S57/S85) | S16, S57, S85 |
| Soporte de alarm indicator/line/control según el panel | No verificado (las páginas no lo indican) | — |
| Desgaste por alarmas frecuentes (Unified Basic) | [verificado en V20, pendiente confirmar en V21]; no verificado para Unified Comfort | S52 |
| Histéresis y retardo de alarmas analógicas | No verificado | — |
| Alarmas discretas con tags enteros escalares (novedad V21) | Mencionado en S01; detalle no verificado | S01 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S57 | Siemens AG | WinCC Unified V21: Configuring alarms (RT Unified): discrete/analog alarms, configure trigger, alarm classes, user-defined PLC alarms, alarm indicator, alarm line | https://docs.tia.siemens.cloud/r/en-us/v21/configuring-alarms-rt-unified |
| S85 | Siemens AG | WinCC Unified V21: User-defined PLC alarms (RT Unified); Configuring automatic updates of PLC alarms on the HMI device (RT Unified) | https://docs.tia.siemens.cloud/r/en-us/v21/configuring-alarms-rt-unified/basics-rt-unified/alarms-rt-unified/user-defined-alarms-rt-unified/user-defined-plc-alarms-rt-unified ; https://docs.tia.siemens.cloud/r/en-us/v21/configuring-alarms-rt-unified/sending-complete-alarms-from-the-controller-to-the-hmi-device-rt-unified/configuring-automatic-updates-of-plc-alarms-on-the-hmi-device-rt-unified |
| S86 | Siemens AG | STEP 7 V21 Help: Creating program alarms (S7-1500) | https://docs.tia.siemens.cloud/r/en-us/v21/configuring-alarms/creating-and-editing-alarms-s7-1500/creating-program-alarms-s7-1500 |
| S87 | Siemens AG | STEP 7 V21 Help: ProDiag (S7-1500): Software and hardware requirements; Notes on licenses | https://docs.tia.siemens.cloud/r/en-us/v21/supervision-of-machinery-and-plants-with-prodiag-s7-1500/system-requirements-for-prodiag-s7-1500/software-and-hardware-requirements-s7-1500 ; https://docs.tia.siemens.cloud/r/en-us/v21/supervision-of-machinery-and-plants-with-prodiag-s7-1500/system-requirements-for-prodiag-s7-1500/notes-on-licenses-s7-1500 |
| S16 | Siemens AG (SIOS 109986503) | SIMATIC S7-1200 G2 Migration Guideline V1.3 (05/2026), tabla 2-1 | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S52 | Siemens AG | Unified Basic Panels, Betriebsanleitung TIA V20 (12/2024) (solo alternativa Unified Basic) | https://cache.industry.siemens.com/dl/files/042/109977042/att_1309016/v1/HWUnifiedBasicPanelsdeDE_de-DE.pdf |
| S01 | Siemens AG | What's new in V21 (incl. SIMATIC STEP 7: ProDiag, nombre y etiqueta de instancia por supervisión) | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21 |
| S03 | Siemens AG | Liesmich TIA Portal Updates (V21), notas de WinCC Unified | https://docs.tia.siemens.cloud/r/de-de/v21-updates/liesmich-tia-portal-updates |
| H06 | Hegamurl | TIA Portal: HMI Easy Alarms | https://www.youtube.com/watch?v=nMGtGfOX_2U |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), cap. 12 | Libro del alumno |
