# L05. Temporizadores y contadores IEC como multiinstancia

> Módulo M02 · Prerrequisitos: L04 · Duración estimada: 3 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Elegir entre `TON`, `TOF`, `TP` y `TONR` leyendo el comportamiento que documenta Siemens, y usar `CTU`/`CTD`/`CTUD`.
2. Explicar dónde vive la memoria de un temporizador IEC y por qué cada llamada necesita su propia instancia.
3. Declarar temporizadores y contadores como **multiinstancia** en el Static de un FB, en lugar de dejar DB de instancia sueltos.
4. Agregar a la estación el retardo de arranque, la supervisión de atasco y el contador de botellas.

## Prerrequisitos

- L04: arranque/paro de la banda con `DB_Ladder`, flancos y una sola escritura por salida.

## Por qué importa

En Studio 5000 cada timer es un tag que declaras tú. En TIA Portal cada temporizador IEC es una pequeña instancia de bloque con su propia memoria, y si no decides dónde vive, TIA la crea por ti como un DB suelto. Un proyecto con treinta DB llamados como el temporizador que los creó es la marca de un programador que no planeó. Siemens lo pone como regla en su guía de estilo: multiinstancias en lugar de instancias únicas (S10). Esta lección te enseña a hacerlo bien desde el primer temporizador.

## Los cuatro temporizadores IEC según V21

Resumen del comportamiento documentado para S7-1200, S7-1500 y S7-1200 G2 (S35):

| Instrucción | Arranca con | Q vale 1 | Al caer IN | ET |
|---|---|---|---|---|
| `TON` (retardo a la conexión) | Flanco positivo en IN | Cuando ET llega a PT y mientras IN siga en 1 | Q y ET se resetean de inmediato | Cuenta de 0 a PT |
| `TOF` (retardo a la desconexión) | Q sube con el flanco positivo de IN; el tiempo corre al **caer** IN | Desde que IN sube hasta que PT termina después de la caída | Arranca el conteo; si IN regresa a 1 antes de PT, se resetea y Q sigue en 1 | Se queda en su último valor hasta que IN vuelve a 1 |
| `TP` (pulso) | Flanco positivo en IN | Durante PT exactos, pase lo que pase con IN | No afecta el pulso en curso; un flanco nuevo durante el pulso no lo reinicia | Se resetea al terminar PT, cuando IN ya está en 0 |
| `TONR` (acumulador) | Flanco positivo en IN | Cuando el tiempo acumulado llega a PT; se queda en 1 hasta R | Pausa y conserva el acumulado | Acumula entre activaciones; R lo pone en 0 |

Detalles de Siemens que importan en la práctica (S35):

- PT debe ser positivo. En la S7-1500, PT y ET pueden ser `TIME` o `LTIME` (S35). En el curso se usa `TIME`: alcanza para tiempos de máquina de milisegundos a días y mantiene el código portable a S7-1200.
- Q y ET se actualizan cuando la instrucción se llama (si están conectados) o cuando se accede a ellos. Un temporizador que se deja de llamar no "sigue corriendo" a la vista.
- Cada llamada necesita su propia instancia de datos.
- Reinicializar los valores de un temporizador mientras corre (por ejemplo cargando con reinicialización, cargando un snapshot o forzando sus valores) altera la medición de tiempo; Siemens advierte que puede causar daños y pide asegurar que la planta esté en estado seguro y el temporizador terminado. Esto vuelve a aparecer en L16.

Para un PT de `T#10s`, una frase por temporizador:

- `TON`: "Q sube si IN lleva 10 s en 1".
- `TOF`: "Q baja 10 s después de que IN cae".
- `TP`: "Q dura 10 s por cada flanco, aunque IN se suelte".
- `TONR`: "Q sube cuando IN acumuló 10 s en total; solo R lo regresa".

## Contadores IEC

| Instrucción | Comportamiento (S35) |
|---|---|
| `CTU` | CV sube 1 en cada **flanco positivo** de CU; Q = 1 cuando CV ≥ PV; mientras R = 1, CV se mantiene en 0; CV se detiene en el máximo de su tipo (32767 en INT) |
| `CTD` | Cuenta hacia abajo |
| `CTUD` | Cuenta arriba y abajo |

Dos consecuencias para tu programa de L04. Primero, `CTU` ya detecta el flanco en CU: no necesitas un contacto `P` delante. Segundo, Siemens recomienda usar cada contador en un solo punto del programa (S35); si dos redes "alimentan" el mismo contador, cuenta de más o de menos.

## Dónde vive la memoria: instancia única, multiinstancia o en un DB

Un temporizador IEC guarda IN anterior, PT, ET y Q en una estructura. En la S7-1500 esa estructura es de tipo `IEC_TIMER`, `IEC_LTIMER` o del tipo específico (`TON_TIME`, `TON_LTIME` y sus equivalentes para `TP`, `TOF` y `TONR`), y puede estar en un DB o como variable Static de un bloque (S35). Para contadores, tipos como `IEC_COUNTER` o `CTU_INT` (S35). En la estación se usan `TON_TIME`, `TP_TIME` y `CTU_INT`.

> **Si usas S7-1200 G2:** la documentación de V21 lista para S7-1200 solo `TIME` en PT y ET y las instancias `IEC_TIMER` o `TON_TIME` (y equivalentes); la página incluye a la G2 en su título pero no da tipos específicos para ella, así que el uso de `LTIME` en la G2 no está verificado (S35). Con los tipos `..._TIME` del curso no hay diferencia.

Al insertar un temporizador en una red, TIA abre el diálogo **"Call options"** para que elijas el tipo de instancia: **"Single instance"**, **"Multi instance"** o **"Parameter instance"**; con la opción "Change instance" del menú contextual de la llamada se cambia después, y las instancias anteriores no se borran solas (S36) [verificado en V20, pendiente confirmar en V21]. La opción de multiinstancia solo aparece si estás dentro de un FB.

| Opción | Dónde queda la memoria | Cuándo usarla en este curso |
|---|---|---|
| Single instance | Un DB de instancia nuevo por cada temporizador | Nunca para temporizadores; solo para el FB de más alto nivel |
| Multi instance | Dentro del Static del FB que lo llama | Siempre: timers, contadores, `R_TRIG` |
| Parameter instance | La pasa quien llama por InOut | No se usa en el curso |

Siemens lo justifica así: las multiinstancias permiten bloques cerrados, como un FB con su temporizador de vigilancia integrado (S10), reducen el número de DB y sirven para funciones locales como temporizadores, contadores y evaluación de flancos (S09, cap. 3.2.5). La página de V21 sobre temporizadores IEC recomienda declararlos en el bloque que los llama, como variables locales (multiinstancia) (S35). La guía de estilo pide el prefijo `inst` para instancias: `instStartDelay`, `instJamTimer` (S10).

## Tu primer FB: `FB_Station` como casa de las multiinstancias

Para tener multiinstancias necesitas un FB. En esta lección creas `FB_Station`, el bloque de la máquina definido en `convenciones.md`, sin entrar todavía en el detalle de interfaces (eso es L07). Por ahora tiene solo variables Static y se llama desde `Main` con su DB de instancia único `instStation`.

Static de `FB_Station` al terminar la lección:

| Nombre | Tipo | Viene de |
|---|---|---|
| `statConveyorMem` | Bool | `DB_Ladder.conveyorMem` (L04) |
| `statEdgeBottleAtExit` | Bool | `DB_Ladder.edgeBottleAtExit` (L04); ya no hace falta si usas `CTU` |
| `statJam` | Bool | Nuevo: falla de atasco enclavada |
| `instStartDelay` | `TON_TIME` | Nuevo: retardo de arranque |
| `instFillPulse` | `TP_TIME` | Nuevo: pulso de llenado (demostración) |
| `instJamTimer` | `TON_TIME` | Nuevo: supervisión de atasco |
| `instBottleCounter` | `CTU_INT` | Reemplaza a `DB_Ladder.pieceCount` |

## Ejemplo en PLCSIM

Parte A, la forma que no quieres (para verla una vez):

1. En `Main`, inserta un `TON` en una red nueva con IN = `"DB_Ladder".conveyorMem` y PT = `T#2s`. En "Call options" acepta **Single instance**.
2. Observa el árbol del proyecto: en Program blocks apareció un DB de instancia para ese temporizador.
3. Carga a PLCSIM, arranca la banda como en L04 y abre ese DB en modo monitoreo.
   - Esperado: ET sube de 0 a 2 s y Q pasa a 1; al parar la banda, Q y ET vuelven a 0.

Parte B, la forma correcta:

1. Crea el FB `FB_Station` (LAD) y declara las variables Static de la tabla anterior.
2. Mueve a `FB_Station` las redes de L04, cambiando las referencias de `DB_Ladder` por las Static (`#statConveyorMem`).
3. En `Main`, deja una sola red: la llamada a `FB_Station` con DB de instancia `instStation`.
4. Borra el TON de la parte A con su DB, y borra `DB_Ladder`.
5. Dentro de `FB_Station`:

| Red | Contactos/condiciones | Bobina/instrucción | Comentario |
|---|---|---|---|
| 1 | S: `startPb` AND `bottleAtInfeed`. R1: `stopPb` NC OR `eStopOk` NC OR `bottleAtExit` OR `#statJam` | `SR` sobre `#statConveyorMem` | Marcha/paro de L04 más paro por atasco |
| 2 | `#statConveyorMem` (IN) | `#instStartDelay` (`TON`, PT := `T#2s`) | Retardo de arranque |
| 3 | `#instStartDelay.Q` | `conveyorRun` (asignación) | Única escritura de M1 |
| 4 | `#statConveyorMem` AND `bottleAtFill` (IN) | `#instJamTimer` (`TON`, PT := `T#10s`) | B2 ocupado demasiado tiempo con la banda en marcha |
| 5 | S: `#instJamTimer.Q`. R1: `resetPb` | `SR` sobre `#statJam` | Falla enclavada hasta reset |
| 6 | `stopPb` AND `bottleAtFill` (IN) | `#instFillPulse` (`TP`, PT := `T#3s`); Q AND `stopPb` AND `eStopOk` → `fillValveOpen` | Demostración: en L10 el llenado lo manda el estado `FILL`. Un `TP` termina su pulso aunque IN caiga; por eso el paro y la emergencia se ponen también en la bobina |
| 7 | CU: `bottleAtExit`; R: `resetPb`; PV: 1000 | `#instBottleCounter` (`CTU`) | Conteo de botellas; sin contacto `P`: CTU ya detecta el flanco. Provisional: aquí el mismo `resetPb` que quita la falla borra el conteo; en una máquina real eso pierde el dato de producción, así que el reinicio del conteo debe ser un comando aparte (por ejemplo, desde la HMI) |
| 8 | `eStopOk` NC OR `#statJam` | `lampFault` (asignación) | Única escritura de H2 con sus dos causas |

Pasos y qué observar (SIM table de PLCSIM, `stopPb` = 1 y `eStopOk` = 1):

1. Arranca la banda (`bottleAtInfeed` = 1, pulso en `startPb`).
   - Esperado: `conveyorRun` sube 2 s después; en `instStation` ves `instStartDelay.ET` contando.
2. Pon `bottleAtFill` = 1 y no lo quites.
   - Esperado: `fillValveOpen` = 1 durante 3 s exactos y baja aunque B2 siga en 1 (TP). A los 10 s, `statJam` = 1, la banda para y `lampFault` = 1.
3. `bottleAtFill` = 0 y pulso en `resetPb`.
   - Esperado: `statJam` = 0 y `lampFault` = 0; la banda no arranca sola: requiere nuevo `startPb`.
4. Cinco pulsos en `bottleAtExit` (antes de cada uno, arranca la banda; B3 la para).
   - Esperado: `instBottleCounter.CV` = 5. Un pulso en `resetPb` lo regresa a 0.
5. Prueba de "misma instancia dos veces": agrega temporalmente una segunda llamada a `#instJamTimer` en otra red con otra condición.
   - Esperado: comportamiento errático de Q y ET, porque las dos llamadas comparten la memoria de flanco y de tiempo (S35). Borra la red.

## Práctica

Entregable: `FB_Station` con supervisión de atasco, retardo de arranque y contador.

1. Implementa las redes 1-8 en `FB_Station` con título y comentario por red.
2. Compara el árbol de Program blocks antes (parte A) y después (parte B); anota en `L05-timers.md` cuántos DB había y cuántos hay.
3. Escribe en la misma nota, para cada temporizador de la estación, por qué es `TON`, `TP` o `TOF` (usa la tabla de decisión).
4. Puente desde Studio 5000: anota cómo resolvías un retardo a la desconexión y un contador en tu proyecto de semáforo, y qué cambia ahora (instancia, tipos `TIME`, flanco interno de `CTU`).
5. Archiva `.zap21`.

## Errores comunes

| Error | Qué pasa | Cómo evitarlo |
|---|---|---|
| Aceptar "Single instance" en cada temporizador | Decenas de DB sueltos | Temporizadores dentro de un FB, como multiinstancia (S10) |
| Llamar dos veces a la misma instancia | Tiempos y flancos corruptos (S35) | Una instancia por llamada, con nombre propio |
| Esperar que un `TON` cuente con IN en 0 | Q nunca sube: el `TON` arranca con el flanco y se resetea al caer IN | Revisar la condición de IN en monitoreo |
| Confundir `TP` con `TON` | Pulsos donde querías retardos | Frase de una línea por temporizador |
| Escribir `T#10` sin unidad o con unidades equivocadas | Error de compilación o tiempo distinto | `T#10s`, `T#500ms`, `T#1m30s` |
| Inicializar IN antes de la llamada en lugar de en la llamada | El temporizador no ve el flanco (S35, recomendación IEC) | Conectar IN en la propia instrucción |
| Forzar o recargar valores de un temporizador en marcha | Medición alterada; riesgo en máquina real (S35) | Planta en estado seguro y temporizador terminado |
| Un `CTU` alimentado desde dos redes | Conteo incorrecto (S35) | Un solo punto de llamada |

## Tabla de decisión: qué temporizador o contador

| Necesito... | Uso | Ejemplo en la estación |
|---|---|---|
| Que algo ocurra solo si una condición se sostiene X tiempo | `TON` | Atasco: B2 ocupado más de 10 s |
| Retrasar el arranque de un equipo | `TON` | Banda 2 s después de la orden |
| Que algo siga activo X tiempo después de que la condición desaparece | `TOF` | Ventilador que sigue después de parar un motor |
| Un pulso de duración fija por cada evento | `TP` | Apertura de válvula por tiempo (demostración) |
| Sumar tiempo de operación con pausas | `TONR` | Horas de uso de la banda para mantenimiento |
| Contar eventos discretos | `CTU` | Botellas en B3 |
| Llevar un saldo que sube y baja | `CTUD` | Botellas dentro de la máquina (entran en B1, salen en B3) |

## Puntos clave

- `TON` retrasa la subida, `TOF` retrasa la bajada, `TP` da pulsos fijos, `TONR` acumula hasta su reset.
- Cada llamada a un temporizador o contador necesita su propia instancia.
- La forma correcta es la multiinstancia en el Static de un FB, con prefijo `inst`.
- `CTU` detecta el flanco en CU por sí mismo; úsalo en un solo lugar.
- Reinicializar un temporizador en marcha es un riesgo de seguridad, no solo un error de programa.

## Quiz

1. Explica en una frase cada uno: `TON`, `TOF`, `TP`, `TONR`.
2. ¿Qué es una multiinstancia y por qué Siemens la prefiere a una instancia única para un temporizador?
3. ¿Qué pasa si llamas dos veces la misma instancia de `TON` en redes distintas?
4. ¿Cómo monitoreas el tiempo transcurrido de `instJamTimer` en PLCSIM?
5. ¿Por qué no necesitas un contacto `P` delante de la entrada CU de un `CTU`?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. `TON`: Q sube cuando IN lleva PT en 1. `TOF`: Q baja PT después de que IN cae. `TP`: Q dura PT por cada flanco de IN, sin reiniciarse durante el pulso. `TONR`: Q sube cuando el tiempo acumulado con IN en 1 llega a PT, y solo R lo regresa (S35).
2. Es la memoria de una instancia guardada dentro del Static del FB que la llama, en vez de un DB propio. Siemens la prefiere porque permite bloques cerrados (FB con su temporizador), menos DB y un programa más fácil de reutilizar (S10, S09).
3. Las dos llamadas comparten la memoria de flanco, PT y ET: cada una altera lo que la otra necesita y Q/ET se vuelven erráticos. Siemens exige una instancia por llamada (S35).
4. Abriendo el DB de instancia `instStation` en modo monitoreo y viendo `instJamTimer.ET` y `.Q`, o monitoreando el bloque `FB_Station`; en L15 lo harás con una tabla de observación.
5. Porque `CTU` incrementa CV en cada flanco positivo de CU: la detección de flanco ya está dentro de la instrucción (S35).

</details>

## Para profundizar

- **Bee (B01)**: cap. 15, págs. 372-374 impresas (PDF 389-391): temporizadores de retardo en la práctica. Cap. 4, pág. 112 (PDF 129): temporizadores en Siemens frente a otros PLC.
- **Hegamurl**: H16 "How to use Timers (TON, TOF, TP, TONR)" (V15/V16) [sin minutos: el subtítulo automático del video no es legible].

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Comportamiento de `TON`, `TOF`, `TP`, `TONR`; tipos `TIME`/`LTIME` e instancias `IEC_TIMER`, `IEC_LTIMER`, `TON_TIME`, `TON_LTIME` en S7-1500; actualización de Q/ET; una instancia por llamada; advertencia de reinicialización | Verificado en V21 | S35 |
| Comportamiento de `CTU`, tipos, uso en un solo punto | Verificado en V21 | S35 |
| Recomendación de declarar timers IEC en el bloque que llama y no inicializar IN antes de la llamada | Verificado en V21 (página de recomendaciones S7-1200/S7-1500) | S35 |
| `LTIME` en S7-1200 G2 (recuadro) | No verificado (la documentación lo lista solo para S7-1500) | S35 |
| Diálogo "Call options" con Single/Multi/Parameter instance y "Change instance" | [verificado en V20, pendiente confirmar en V21] | S36 |
| Regla de multiinstancias y prefijo `inst` | Verificado (guía de estilo V1.1) | S10 |
| Multiinstancias para timers, contadores y flancos | Verificado (guía de programación V1.6) | S09 |
| Creación de `FB_Station` en L05 y migración de `DB_Ladder` a Static | Decisión del curso: `FB_Station` nace aquí y L07 le agrega su interfaz (`convenciones.md`) | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 (cap. 3.2.5 Multi-instances) | https://cache.industry.siemens.com/dl/files/040/90885040/att_970576/v1/81318674_Programming_guideline_DOC_v16_en.pdf |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500 V1.1 (4.1: prefijo inst, multiinstancias) | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S35 | Siemens AG | STEP 7 V21, LAD: Timer operations (TP, TON, TOF, TONR) y Counter operations (CTU); Programming recommendations: Using IEC timers and counters | https://docs.tia.siemens.cloud/r/en-us/v21/lad-s7-1200-s7-1500-s7-1200-g2/timer-operations-s7-1200-s7-1500-s7-1200-g2/ton-generate-on-delay-s7-1200-s7-1500-s7-1200-g2 |
| S35 | Siemens AG | (misma fuente) Using IEC timers and counters (S7-1200, S7-1500) | https://docs.tia.siemens.cloud/r/en-us/v21/programming-recommendations-s7-1200-s7-1500/using-iec-timers-and-counters-s7-1200-s7-1500 |
| S36 | Siemens AG | STEP 7: Displaying cross-references (V21) y Changing the instance type, diálogo "Call options" (página V20) | https://docs.tia.siemens.cloud/r/en-us/v20/creating-fbd-programs/inserting-fbd-elements/inserting-block-calls-in-fbd/changing-the-instance-type |
| H16 | Hegamurl | TIA Portal: How to use Timers (TON, TOF, TP, TONR) | https://www.youtube.com/watch?v=9OmEf2rRYgw |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
