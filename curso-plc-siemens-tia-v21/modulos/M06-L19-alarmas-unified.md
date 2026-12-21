# L19. Alarmas: discretas, analógicas, clases y alarmas desde el PLC

> Módulo M06 · Prerrequisitos: L16, L17 · Duración estimada: 3 h · Versión: TIA Portal V21

## Objetivo

Al terminar esta lección podrás:

- Diseñar un catálogo de alarmas de la estación (texto, clase, causa, acción del operador).
- Configurar alarmas discretas y analógicas en WinCC Unified V21 con sus disparadores.
- Elegir la clase de alarma correcta según si debe acusarse o no.
- Mostrar alarmas con el control de alarmas (alarm control), el indicador (alarm indicator) y la línea de alarmas (alarm line).
- Saber cuándo las alarmas se generan en el PLC y por qué en tu S7-1200 G2 con Unified usarás alarmas HMI.

## Prerrequisitos

- L16: `DB_Diag.ioFault` y el estado `FAULT` en `FB_Station`.
- L17: `HMI_Estacion` (MTP700 Unified Basic) simulando con PLCSIM; L18: pantalla `Alarms`.
- L12: nivel del tanque escalado en litros.

## Por qué importa

Una alarma es un mensaje para alguien que está ocupado. "Error 3" no le dice nada al operador de turno nocturno; "Atasco en estación de llenado: botella no llegó a B2 en 5 s. Retire la botella y presione Reset" le dice qué pasó, dónde y qué hacer. En mantenimiento seguro te tocó llegar a una máquina con 40 alarmas activas y ninguna útil. El diseño de alarmas es donde se nota quién pensó en el operador.

Y una advertencia de hardware que pocos conocen: Siemens indica que si se escriben demasiadas alarmas en poco tiempo al buffer de alarmas, se reduce la vida de la memoria interna del panel Unified Basic; recomienda revisar cantidad y frecuencia, y desactivar la persistencia del buffer si no se necesita (S52, cap. 8.13) [verificado en V20, pendiente confirmar en V21]. Una alarma que "parpadea" cada segundo no solo molesta: desgasta el equipo.

## Tipos de alarma en Unified V21

| Tipo | Qué es | Dónde se configura | Fuente |
|---|---|---|---|
| Discreta (discrete alarm) | Cambio de estado de un bit de un tag | Editor "HMI alarms", pestaña "Discrete alarms" | S57 |
| Analógica (analog alarm) | Violación de un límite de un valor | Editor "HMI alarms", pestaña "Analog Alarms" | S57 |
| Alarma de PLC definida por el usuario | Se crea en STEP 7 y la PLC la envía a la HMI con sello de tiempo y valores | STEP 7 (gestión central de alarmas en la PLC) | S57 |
| Alarmas de sistema | Estados del dispositivo y del controlador (comunicación, operación) | Predefinidas | S57 |

**Alarmas desde el PLC en tu caso.** La página de V21 "User-defined PLC alarms (RT Unified)" dice que WinCC Unified admite alarmas de PLC solo desde una **SIMATIC S7-1500 con firmware 2.0 o superior**, actualizadas automáticamente por la gestión central de alarmas de la PLC (opción "Central alarm management in the PLC" en la CPU y "Automatic update" en el runtime HMI) (S57) [fuente única, oficial]. No menciona S7-1200 ni S7-1200 G2. Por eso, en el curso usamos **alarmas HMI (discretas y analógicas) alimentadas por bits y valores que calcula la PLC**. Las alarmas de PLC y ProDiag que describe Bee (cap. 12) quedan como "solo S7-1500 / STEP 7 Professional" para esta combinación.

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

Las clases predefinidas están protegidas contra escritura y no se borran; puedes cambiar colores. Puedes crear clases propias (nombre, máquina de estados, prioridad, registro opcional) (S57). El Unified Basic Panel admite hasta 32 clases (S52).

## Configurar una alarma discreta

Procedimiento V21 (S57, "Configuring discrete alarms" y "Configure trigger"):

1. Abre el editor **"HMI alarms"**, pestaña **"Discrete alarms"**, doble clic en "<Add>". Nombre de hasta 128 caracteres.
2. En el Inspector, "Properties > General": clase (por defecto "Alarm") y prioridad 0-16.
3. En "Properties > Trigger": elige el **tag** y el **bit** que disparan la alarma; opcionalmente, flanco de subida o de bajada.

Tipos permitidos para el tag de disparo: Bool; Byte, Word, DWord, LWord; arreglos de Byte/Word/DWord/LWord; arreglos de enteros con y sin signo (S57). **Cada uso de un tag de disparo requiere un bit distinto.** S01 indica que V21 amplía las alarmas discretas a tags enteros; la lista de tipos que leí lo refleja en arreglos de enteros [detalle de tipos escalares no verificado].

Tip oficial: puedes crear las alarmas discretas desde el editor "HMI tags", pestaña "Discrete alarms" del tag (S57).

## Configurar una alarma analógica

1. "HMI alarms" > pestaña **"Analog Alarms"** > "<Add new>"; clase y prioridad.
2. "Properties > Trigger": tag y límite; tipos permitidos: Int, Real, LReal, SInt, USInt, UInt, UDInt, ULInt.
3. Modo ("Mode"): Less, Greater, Equal, Not equal, Less or equal, Greater or equal (S57).

Restricciones (S57): un tag solo puede vigilarse con un procedimiento de alarma (analógico **o** discreto); no uses los tags de disparo para otra cosa. Histéresis y retardo no aparecen en las páginas V21 que leí [no verificado]: si el nivel oscila en el límite, filtra en la PLC.

## Mostrar alarmas

| Objeto | Qué hace (V21) | Fuente |
|---|---|---|
| Alarm control | Lista de alarmas con acuse, filtros, columnas, alarmas registradas | S57 |
| Alarm indicator | Icono + contador de alarmas pendientes; modo pop-up (por defecto) o "Show always"; evento "Alarm state - button touched" para abrir el control de alarmas, por ejemplo con la función de sistema "OpenAlarmControlFromIndicator" | S57 |
| Alarm line | Una línea con hasta 3 alarmas activas; solo muestra, **no permite seleccionar ni acusar**; soportado desde V20 Upd2; no se puede usar dentro de faceplates | S57 |

Ninguna de estas páginas indica qué paneles los soportan [no verificado para Unified Basic Panel]. Recuerda que el Unified Basic Panel admite 5 objetos de "Controls" por pantalla (S52).

Diseño recomendado: alarm indicator y alarm line en la barra común (`FP_NavBar` de L18 no puede contener la alarm line, porque no se admite en faceplates; ponla directamente en cada pantalla o en un área común), y el alarm control completo en la pantalla `Alarms`.

## Lado PLC: bits de alarma con criterio

```scl
// En FB_Station: palabra de alarmas para la HMI (no se enclava aquí;
// el enclavamiento de la falla lo hace la maquina de estados en FAULT)
"DB_Hmi".alarms.word1.%X0 := #statJamDetected;            // A01 atasco B2
"DB_Hmi".alarms.word1.%X1 := "DB_Diag".ioFault;       // A02 falla E/S (L16)
"DB_Hmi".alarms.word1.%X2 := NOT "eStopOk";               // A03 paro de emergencia
"DB_Hmi".alarms.word1.%X3 := #statCapperTimeout;          // A04 cilindro no llega
"DB_Hmi".alarms.word1.%X4 := #statLevelFrozen;            // A05 nivel sin cambio al llenar
```

(`alarms.word1` es un `Word` en `DB_Hmi`; los `#stat...` son los bits de supervisión que creaste en L05, L10 y L12, con tus nombres.) Un bit por alarma, nunca reutilizado, y el texto de la alarma documenta el número.

## Ejemplo en PLCSIM

1. Configura en "HMI alarms": A01-A05 discretas sobre `alarms.word1` (bits 0-4), clase `Alarm`; analógica W01 "Nivel bajo del tanque" (`sts.levelLiters`, Less, clase `Warning`) y analógica A06 "Nivel alto del tanque" (Greater, clase `Alarm`).
2. En `Alarms` coloca el alarm control; en `Main`, el alarm indicator y la alarm line.
3. Arranca la simulación (HMI primero, luego PLCSIM). Ejecuta `SEQ_00_Init`.
4. **Atasco:** corre `SEQ_01_CicloNormal` sin la fila de `bottleAtFill` (caso 2 de L14). **Resultado esperado:** A01 llega (Incoming), el indicador cuenta 1, la alarm line la muestra. Acúsala en el alarm control: pasa a Incoming/acknowledged. Retira la condición y presiona Reset: pasa a saliente.
5. **Nivel:** en la SIM table baja `tankLevelRaw` hasta que el nivel escalado cruce el límite. **Resultado esperado:** llega W01; súbelo de nuevo y observa la salida.
6. **Falla de módulo:** dispara el evento de diagnóstico de L16. **Resultado esperado:** llega A02 y la máquina va a `FAULT`.
7. Intenta acusar desde la alarm line. **Resultado esperado:** no se puede; está documentado como solo visualización (S57).

## Práctica

Entregable: catálogo `docs/alarmas.md` con la plantilla de abajo (mínimo 8 alarmas: A01-A06 y dos advertencias) y su configuración en el proyecto. Agrega al plan de pruebas los casos P-11 a P-13 (una alarma discreta, una analógica, una por falla de E/S) con llegada, acuse y salida como criterio de aceptación. Este catálogo es la base del manual de operador de L23.

## Errores comunes

- **Textos inútiles** ("Error 3", "Falla general").
- **Una sola clase para todo**: el operador no distingue qué para la máquina.
- **Alarmas que se acusan solas** o que no se pueden acusar porque la clase es incorrecta.
- **Reutilizar un bit** de disparo en dos alarmas (S57 lo prohíbe).
- **Vigilar el mismo tag con alarma analógica y discreta** (S57).
- **Alarmas que parpadean** por un valor que oscila en el límite: filtra en la PLC; además desgastan la memoria del panel (S52).
- **Esperar alarmas de PLC con una S7-1200 G2 en Unified**: la página V21 solo las admite desde S7-1500 FW 2.0 (S57).

## Plantilla: catálogo de alarmas

| ID | Texto para el operador | Clase | Tipo y disparo | Causa probable | Acción del operador | Reacción de la máquina |
|---|---|---|---|---|---|---|
| A01 | Atasco en llenado: la botella no llegó a posición en el tiempo esperado | Alarm | Discreta, `alarms.word1` bit 0 | Botella caída o sensor B2 sucio | Retirar botella, limpiar B2, Reset | `FAULT`, banda parada |
| A02 | Falla en módulo de E/S | Alarm | Discreta, bit 1 | Cableado o módulo dañado | Llamar a mantenimiento | `FAULT` |
| A03 | Paro de emergencia activado | Alarm | Discreta, bit 2 | Botón de emergencia o cadena abierta | Verificar causa, liberar, Reset | Salidas en estado seguro |
| W01 | Nivel bajo del tanque | Warning | Analógica, `sts.levelLiters` Less | Falta producto | Rellenar tanque | Termina la botella en curso |
| … | | | | | | |

Reglas del catálogo: texto que diga qué, dónde y qué hacer; un bit por alarma; clase según si para la máquina; acción ejecutable por el operador.

## Puntos clave

- Discretas por bit, analógicas por límite; cada bit de disparo se usa una sola vez.
- La clase define colores y acuse: `Alarm`/`Warning` se acusan, `Notification` no.
- Alarm line solo muestra; el acuse se hace en el alarm control.
- Con S7-1200 G2 + Unified, las alarmas se configuran en la HMI y la PLC aporta bits y valores.

## Quiz

1. ¿Qué diferencia hay entre una alarma discreta y una analógica en Unified V21?
2. ¿Qué define una clase de alarma? Da un ejemplo de clase que requiere acuse y una que no.
3. ¿Qué tipos de dato acepta el tag de disparo de una alarma discreta en V21?
4. ¿Qué muestra un alarm indicator y qué puede hacer el operador al tocarlo?
5. ¿Qué es una alarma de PLC definida por el usuario y por qué no la usas con tu 1214C G2 en Unified?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. La discreta se dispara por el estado de un bit de un tag; la analógica por la violación de un límite con un modo (Less, Greater, Equal, etc.) (S57).
2. El aspecto por estado y el modelo de acuse (sin acuse, acuse simple, acuse y confirmación). `Alarm` y `Warning` deben acusarse; `Notification` no (S57).
3. Bool; Byte, Word, DWord, LWord; arreglos de esos tipos y arreglos de enteros con y sin signo (S57).
4. Si hay alarmas pendientes y cuántas (icono y contador). Con el evento "Alarm state - button touched" se puede abrir el control de alarmas, por ejemplo con "OpenAlarmControlFromIndicator" (S57).
5. Es una alarma que se define en STEP 7 y la PLC envía a la HMI con sello de tiempo y valores de proceso. La página V21 de Unified indica que solo se admite desde S7-1500 FW 2.0 o superior, sin mencionar S7-1200 G2 (S57); por eso usas alarmas HMI alimentadas por la PLC.

</details>

## Para profundizar

- **Bee**, cap. 12, págs. 310-330 (controles de alarma, clases, alarm tags, alarmas desde PLC, supervisiones). V17 y en buena parte WinCC clásico; las alarmas desde PLC y ProDiag aplican sobre todo a S7-1500.
- **Hegamurl**, H06 "HMI Easy Alarms" (Comfort, V15): 03:27-04:26 (alarmas discretas con tag entero y bit), 06:30 (clase), 07:26 (prueba), 12:23 (acuse), 13:18-16:24 (analógicas). Los editores de Comfort se parecen, pero los nombres de clases y objetos de Unified son otros.

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| Editor "HMI alarms", pestañas "Discrete alarms" y "Analog Alarms", "Properties > Trigger", prioridad 0-16, 128 caracteres | Verificado en V21 | S57 |
| Tipos de disparo y modos de alarma analógica; restricciones de uso de tags | Verificado en V21 | S57 |
| Clases predefinidas y su acuse | Verificado en V21 | S57 |
| Alarm indicator y alarm line (comportamiento y restricciones) | Verificado en V21 | S57 |
| Alarmas de PLC solo S7-1500 FW ≥ 2.0 en Unified | Verificado en V21 [fuente única, oficial] | S57 |
| Soporte de alarm indicator/line/control en Unified Basic Panel | No verificado | — |
| Límites del panel y desgaste por alarmas frecuentes | [verificado en V20, pendiente confirmar en V21] | S52 |
| Histéresis y retardo de alarmas analógicas | No verificado | — |
| Alarmas discretas con tags enteros escalares (novedad V21) | Mencionado en S01; detalle no verificado | S01 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S57 | Siemens AG | WinCC Unified V21: Configuring alarms (RT Unified): discrete/analog alarms, configure trigger, alarm classes, user-defined PLC alarms, alarm indicator, alarm line | https://docs.tia.siemens.cloud/r/en-us/v21/configuring-alarms-rt-unified |
| S52 | Siemens AG | Unified Basic Panels, Betriebsanleitung TIA V20 (12/2024) | https://cache.industry.siemens.com/dl/files/042/109977042/att_1309016/v1/HWUnifiedBasicPanelsdeDE_de-DE.pdf |
| S01 | Siemens AG | What's new in V21 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21 |
| S03 | Siemens AG | Liesmich TIA Portal Updates (V21), notas de WinCC Unified | https://docs.tia.siemens.cloud/r/de-de/v21-updates/liesmich-tia-portal-updates |
| H06 | Hegamurl | TIA Portal: HMI Easy Alarms | https://www.youtube.com/watch?v=nMGtGfOX_2U |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), cap. 12 | Libro del alumno |
