# L10. Máquinas de estado: estados con nombre, transiciones gestionadas y modos

> Módulo M03 · Prerrequisitos: L09; L11 en paralelo (sintaxis de CASE) · Duración estimada: 4 a 5 horas · Entorno: TIA Portal V20 + S7-PLCSIM V20 (STEP 7 Basic) · CPU de referencia: S7-1200 G2 (CPU 1214C G2) · Cambios en V21 marcados

## Objetivo

Al terminar esta lección podrás:

1. Implementar la secuencia de la estación (esperar botella → posicionar → llenar → tapar → liberar) como máquina de estados en SCL con CASE.
2. Dar nombre a los estados con constantes locales y explicar por qué en tu S7-1200 G2 no se usan los tipos de valores con nombre (named value data types), que en V20 y V21 son solo S7-1500.
3. Gestionar transiciones en un solo lugar, con prioridad clara para falla, modo manual y paro, y escribir las salidas desde una tabla de salidas por estado.
4. Predecir qué hace la máquina al volver de STOP a RUN a mitad del ciclo.

## Prerrequisitos

- L09: objetos `FB_Conveyor`, `FB_Valve`, `FB_Cylinder` con sus UDT en `DB_Hmi`.
- L08: `DB_Recipe.activeRecipe` (`fillTime`, `settleTime`).
- L11 en paralelo: si nunca has escrito SCL, lee primero en L11 las secciones de sintaxis mínima y de CASE. Aquí se usa SCL sin explicar cada símbolo.

## Por qué importa

La forma "Ladder de mantenimiento" de hacer una secuencia es un puñado de bits set/reset que se activan unos a otros. Funciona el día de la prueba y se vuelve imposible de diagnosticar el día que una botella se atora: hay seis bits encendidos y nadie sabe en qué paso está la máquina. Una máquina de estados responde siempre a una pregunta: **¿en qué estado estoy?** Un solo número, visible en la HMI, en la tabla de observación y en el Trace.

Bee resume tres ideas que esta lección aplica: estados con valores numéricos espaciados, transiciones gestionadas en un solo punto y salidas escritas según el estado, no dentro de las transiciones (B01, cap. 15, págs. 382-386).

## Decisión para tu CPU: constantes, no named value types

STEP 7 permite declarar **tipos de datos con valores con nombre** (named value data types, NVT): un tipo basado en un entero cuyos valores tienen nombre, ideal para estados. Siemens incluso publica un ejemplo de máquina de estados con NVT (S41). Pero:

- Los NVT solo existen dentro de **software units**, y tanto el manual de V20 ("Declaring named value data types (S7-1500)") como el de V21 los marcan como **S7-1500** (S41).
- La página comparativa del G2 de V21 lo dice directo: a diferencia del S7-1500, el S7-1200 G2 no soporta software units ni named values (S40).

Por eso, en tu 1214C G2, los estados son **constantes locales** en la sección Constant de `FB_Station`. Es justo lo que recomiendan la guía de programación (constantes de usuario para instrucciones CASE, S09 2.12) y la guía de estilo (nunca números mágicos; constantes en MAYÚSCULAS, S10 4.2.2). El CASE de SCL acepta constantes locales y globales como etiquetas (S46, "CASE").

> **Si usas S7-1500 (STEP 7 Professional).** Puedes declarar los estados en un documento `.nvt` dentro de una software unit, con la sintaxis `nvtStationState : Int (IDLE := 0, WAIT_BOTTLE := 10, ...) := IDLE;` y referirlos como `nvtStationState#FILL`. En V20 ya se observan en línea con su nombre y se pueden usar como tipos de librería (S01, novedades V20). No aplica a tu G2.

> **En V21:** los NVT suman vista de detalles, control directo en tablas de observación con el valor con nombre, comentarios como tooltip y actualización automática de referencias al renombrarlos (S01). Siguen siendo solo S7-1500.

## Diseño: diagrama, transiciones y salidas

Los estados y valores vienen de `convenciones.md`. El espaciado de 10 en 10 deja lugar para insertar estados sin renumerar.

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> WAIT_BOTTLE: flanco de marcha y autoSel = 1
  WAIT_BOTTLE --> POSITION: bottleAtFill
  WAIT_BOTTLE --> IDLE: paro pedido (fin de ciclo)
  POSITION --> FILL: tiempo >= settleTime
  FILL --> CAP: tiempo >= fillTime
  CAP --> RELEASE: tapador bajó y regresó arriba
  RELEASE --> WAIT_BOTTLE: bottleAtExit y no bottleAtFill
  RELEASE --> FAULT: tiempo >= RELEASE_TIMEOUT
  MANUAL --> IDLE: autoSel = 1
  FAULT --> IDLE: reset y causa eliminada
  note right of FAULT: desde cualquier estado si hay falla o eStopOk = 0
  note right of MANUAL: desde cualquier estado salvo FAULT si autoSel = 0
```

**Prioridades globales** (se evalúan después del CASE y lo sobrescriben):

| Prioridad | Condición | Destino |
|---|---|---|
| 1 | `eStopOk` = 0, falla de cualquier equipo o tiempo de paso excedido | `FAULT` |
| 2 | `autoSel` = 0 (y no estoy en FAULT) | `MANUAL` |
| 3 | Paro pedido | Se enclava y se atiende en `WAIT_BOTTLE` (paro a fin de ciclo) |

Decisión de diseño: el botón de paro **no** aborta un llenado a la mitad; termina la botella y se detiene en el límite del ciclo. Lo que aborta de inmediato es la falla o el paro de emergencia. Recuerda (D8): aquí `eStopOk` es una entrada estándar simulada; en una máquina real el paro de emergencia exige tecnología de seguridad (F-CPU, F-I/O) y no se resuelve con esta lógica.

**Tabla de salidas por estado** (la única fuente de verdad de lo que hace cada estado):

| Estado | `conveyor.cmd.autoRun` | `stopperExtend` | `valveFill.cmd.autoOpen` | `capper.cmd.autoExtend` | `lampRun` | `lampFault` | `manMode` equipos |
|---|---|---|---|---|---|---|---|
| IDLE (0) | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| WAIT_BOTTLE (10) | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| POSITION (20) | 0 | 1 | 0 | 0 | 1 | 0 | 0 |
| FILL (30) | 0 | 1 | 1 | 0 | 1 | 0 | 0 |
| CAP (40) | 0 | 1 | 0 | 1 hasta llegar abajo | 1 | 0 | 0 |
| RELEASE (50) | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| MANUAL (800) | (HMI) | 1 | (HMI) | (HMI) | 0 | 0 | 1 |
| FAULT (900) | 0 | 1 | 0 | 0 | 0 | 1 | 0 |

El stopper extendido es el estado seguro (retiene botellas); por eso está en 1 en todo salvo RELEASE.

## Interfaz de `FB_Station`

Crea `FB_Station` de nuevo, ahora en SCL (renombra la versión LAD de L09 como `FB_StationOld` para consultarla y bórrala al terminar).

| Sección | Nombre | Tipo | Valor/comentario |
|---|---|---|---|
| Constant | `IDLE`, `WAIT_BOTTLE`, `POSITION`, `FILL`, `CAP`, `RELEASE`, `MANUAL`, `FAULT` | Int | 0, 10, 20, 30, 40, 50, 800, 900 |
| Constant | `RELEASE_TIMEOUT` | Time | T#8S |
| Constant | `STATE_TIMER_MAX` | Time | T#1H (tope del cronómetro de estado) |
| Static | `statState`, `statNextState` | Int | Estado actual y siguiente; **no retentivos** |
| Static | `statStateChanged` | Bool | 1 durante el ciclo siguiente a una transición |
| Static | `statStopReq`, `statResetReq` | Bool | Paro y reset enclavados |
| Static | `statStepTimeout`, `statCapDown` | Bool | Falla de tiempo de paso; el tapador ya llegó abajo |
| Static | `instStateTimer` | TON_TIME | Cronómetro de tiempo en el estado |
| Static | `instStartEdge`, `instResetEdge` | R_TRIG | Flancos de marcha y reset |
| Static | `instConveyor`, `instFillValve`, `instCapper` | FB_Conveyor, FB_Valve, FB_Cylinder | Multiinstancias (L09) |
| Temp | `tempFaultCond`, `tempManual` | Bool | Condiciones calculadas en el ciclo |

`FB_Station` es la excepción documentada de L07: lee tags de `IO_Estacion`, `DB_Hmi` y `DB_Recipe`.

## Código

```scl
REGION Entradas y condiciones globales
  // eStopOk es una entrada estándar simulada (D8); NO es una función de seguridad.
  #tempFaultCond := NOT "eStopOk"
    OR "DB_Hmi".conveyor.sts.fault
    OR "DB_Hmi".valveFill.sts.fault
    OR "DB_Hmi".capper.sts.fault
    OR #statStepTimeout;

  #instStartEdge(CLK := "startPb" OR "DB_Hmi".cmd.start);
  #instResetEdge(CLK := "resetPb" OR "DB_Hmi".cmd.reset);

  // stopPb es NC: 0 = paro pedido o cable roto
  IF NOT "stopPb" OR "DB_Hmi".cmd.stop THEN
    #statStopReq := TRUE;
  END_IF;
END_REGION

REGION Cronometro de estado
  // IN = 0 durante un ciclo despues de cada transicion: reinicia ET
  #instStateTimer(IN := NOT #statStateChanged,
                  PT := #STATE_TIMER_MAX);
END_REGION

REGION Transiciones de la secuencia
  #statNextState := #statState;

  CASE #statState OF
    #IDLE:
      #statStopReq := FALSE;
      IF #instStartEdge.Q AND "autoSel" AND NOT #tempFaultCond THEN
        #statNextState := #WAIT_BOTTLE;
      END_IF;

    #WAIT_BOTTLE:
      IF #statStopReq THEN
        #statNextState := #IDLE;
      ELSIF "bottleAtFill" THEN
        #statNextState := #POSITION;
      END_IF;

    #POSITION:
      IF #instStateTimer.ET >= "DB_Recipe".activeRecipe.settleTime THEN
        #statNextState := #FILL;
      END_IF;

    #FILL:
      IF #instStateTimer.ET >= "DB_Recipe".activeRecipe.fillTime THEN
        #statNextState := #CAP;
      END_IF;

    #CAP:
      IF "DB_Hmi".capper.sts.extended THEN
        #statCapDown := TRUE;
      END_IF;
      IF #statCapDown AND "DB_Hmi".capper.sts.retracted THEN
        #statNextState := #RELEASE;
      END_IF;

    #RELEASE:
      IF "bottleAtExit" AND NOT "bottleAtFill" THEN
        "DB_Hmi".prodCounter := "DB_Hmi".prodCounter + 1;
        #statNextState := #WAIT_BOTTLE;
      ELSIF #instStateTimer.ET >= #RELEASE_TIMEOUT THEN
        #statStepTimeout := TRUE;   // la botella no llego a B3
      END_IF;

    #MANUAL:
      IF "autoSel" THEN
        #statNextState := #IDLE;
      END_IF;

    #FAULT:
      IF #instResetEdge.Q THEN
        #statResetReq := TRUE;
      END_IF;
      IF #statResetReq THEN
        #statStepTimeout := FALSE;
      END_IF;
      IF #statResetReq AND NOT #tempFaultCond THEN
        #statNextState := #IDLE;
      ELSIF #statResetReq AND NOT #instResetEdge.Q THEN
        // Reset sin exito (la causa sigue): se descarta y hara falta otro reset.
        // Evita que la maquina se recupere sola cuando la causa desaparezca.
        #statResetReq := FALSE;
      END_IF;

    ELSE
      // Estado invalido: nunca deberia ocurrir (regla de S10: CASE con ELSE)
      #statNextState := #FAULT;
  END_CASE;
END_REGION

REGION Transiciones globales (prioridad sobre la secuencia)
  IF #tempFaultCond AND #statState <> #FAULT THEN
    #statNextState := #FAULT;
  ELSIF NOT "autoSel" AND #statNextState <> #FAULT THEN
    #statNextState := #MANUAL;
  END_IF;
END_REGION

REGION Aplicar transicion (unico lugar donde cambia statState)
  #statStateChanged := (#statNextState <> #statState);
  IF #statStateChanged THEN
    #statCapDown := FALSE;
    #statResetReq := FALSE;
    #statState := #statNextState;
  END_IF;
END_REGION

REGION Salidas por estado (tabla de salidas)
  #tempManual := (#statState = #MANUAL);

  "DB_Hmi".conveyor.cmd.autoRun := (#statState = #WAIT_BOTTLE)
    OR (#statState = #RELEASE);
  "DB_Hmi".valveFill.cmd.autoOpen := (#statState = #FILL);
  "DB_Hmi".capper.cmd.autoExtend := (#statState = #CAP) AND NOT #statCapDown;

  "DB_Hmi".conveyor.cmd.manMode := #tempManual;
  "DB_Hmi".valveFill.cmd.manMode := #tempManual;
  "DB_Hmi".capper.cmd.manMode := #tempManual;

  "DB_Hmi".conveyor.cmd.reset := #statResetReq;
  "DB_Hmi".valveFill.cmd.reset := #statResetReq;
  "DB_Hmi".capper.cmd.reset := #statResetReq;

  "stopperExtend" := (#statState <> #RELEASE);
  "lampRun" := (#statState >= #WAIT_BOTTLE) AND (#statState <= #RELEASE);
  "lampFault" := (#statState = #FAULT);
END_REGION

REGION Objetos de equipo
  #instConveyor(permit := "eStopOk",
                jamSensor := "bottleAtExit",
                runOut => "conveyorRun",
                conv := "DB_Hmi".conveyor);

  #instFillValve(interlockOk := "eStopOk" AND "bottleAtFill",
                 openOut => "fillValveOpen",
                 valve := "DB_Hmi".valveFill);

  #instCapper(atRetracted := "capperUp",
              atExtended := "capperDown",
              interlockOk := "eStopOk",
              extendOut => "capperExtend",
              cyl := "DB_Hmi".capper);
END_REGION

REGION Estado hacia la HMI y pulsos de comandos
  "DB_Hmi".sts.state := #statState;
  "DB_Hmi".sts.faultActive := (#statState = #FAULT);
  "DB_Hmi".sts.bottleCount := "DB_Hmi".prodCounter;   // copia del contador retentivo (L08)
  "DB_Hmi".cmd.start := FALSE;
  "DB_Hmi".cmd.stop := FALSE;
  "DB_Hmi".cmd.reset := FALSE;
END_REGION
```

Cómo leerlo como integrador:

- **Transiciones gestionadas.** Dentro del CASE nadie cambia `statState`; solo se propone `statNextState`. El cambio real ocurre en un único lugar y deja una huella (`statStateChanged`) que reinicia el cronómetro. Cuando algo falle, buscas un solo punto.
- **Salidas separadas de transiciones.** Cada salida o comando se escribe una vez, como comparación con el estado. Si quieres saber cuándo se abre la válvula, lees una línea, no diez redes.
- **El `ELSE` del CASE.** La guía de estilo lo exige para detectar errores en tiempo de ejecución (S10, 4.3.2).
- **Lanzar la falla de tiempo de paso** con `statStepTimeout` hace que la siguiente evaluación global lleve a FAULT; el reset la borra.
- **Reset en dos ciclos.** En el ciclo del flanco, `statResetReq` manda `cmd.reset` a los equipos, que borran sus fallas si la causa ya no existe. En el ciclo siguiente se vuelve a evaluar `tempFaultCond`: si ya no hay causa, se pasa a IDLE; si la causa sigue, el pedido de reset se descarta. Así la máquina nunca se recupera sola cuando la causa desaparece más tarde.

## Qué pasa al volver de STOP a RUN

`statState` está en Static **no retentivo**. En la transición STOP → RUN los tags no retentivos toman su valor de arranque (S44), así que la máquina arranca en `IDLE` (0) aunque se haya detenido a mitad del llenado, con todas las salidas de la tabla de IDLE. Es lo que quieres: la botella a medio llenar la retira el operador y se arranca de nuevo con la marcha. Si hubieras marcado el estado como retentivo, la máquina "seguiría" llenando tras un corte, sin saber qué pasó durante el corte. Regla: **el estado de una secuencia nunca es retentivo** (L08).

## Ejemplo en PLCSIM

Objetivo: recorrer la secuencia completa y llevarla a falla. L14 te enseñará a automatizar esto con secuencias de PLCSIM; aquí lo haces a mano con una SIM table o tabla de observación.

Prepara una tabla `PruebaSecuencia` con: `"DB_Hmi".sts.state`, `"autoSel"`, `"startPb"`, `"stopPb"`, `"resetPb"`, `"eStopOk"`, `"bottleAtFill"`, `"bottleAtExit"`, `"capperUp"`, `"capperDown"`, `"conveyorRun"`, `"stopperExtend"`, `"fillValveOpen"`, `"capperExtend"`, `"DB_Hmi".sts.bottleCount`.

Valores iniciales: `eStopOk` = 1, `stopPb` = 1 (NC sin presionar), `autoSel` = 1, `capperUp` = 1, resto en 0.

| Paso | Acción en la tabla | Estado esperado | Salidas esperadas |
|---|---|---|---|
| 1 | Ninguna | 0 IDLE | stopper 1, demás 0 |
| 2 | Pulso en `startPb` | 10 WAIT_BOTTLE | banda 1 tras 2 s (retardo de `FB_Conveyor`) |
| 3 | `bottleAtFill` = 1 | 20 POSITION | banda 0 |
| 4 | Esperar 0.5 s | 30 FILL | válvula 1 |
| 5 | Esperar 3 s | 40 CAP | válvula 0, `capperExtend` 1 |
| 6 | `capperUp` = 0, luego `capperDown` = 1 | 40 CAP | `capperExtend` 0 (ya llegó abajo) |
| 7 | `capperDown` = 0, luego `capperUp` = 1 | 50 RELEASE | stopper 0, banda 1 |
| 8 | `bottleAtFill` = 0, `bottleAtExit` = 1 | 10 WAIT_BOTTLE | `sts.bottleCount` +1; stopper 1 |
| 9 | `bottleAtExit` = 0 | 10 | Botella retirada de la salida |

Pruebas de falla:

| Caso | Cómo provocarlo | Esperado |
|---|---|---|
| Atasco en liberación | En RELEASE, no actives `bottleAtExit` durante 8 s | 900 FAULT, `lampFault` 1, banda 0, stopper 1 |
| Tapador que no baja | En CAP, deja `capperDown` en 0 más de 3 s | `"DB_Hmi".capper.flt.extendTimeout` = 1 → FAULT |
| Paro de emergencia | `eStopOk` = 0 en FILL | FAULT inmediato, válvula 0 |
| Reset con causa | Pulso en `resetPb` con `eStopOk` = 0; después `eStopOk` = 1 sin nuevo reset | Se queda en FAULT en ambos momentos: no se recupera sola |
| Reset sin causa | `eStopOk` = 1 y pulso en `resetPb` | IDLE |
| Paro a fin de ciclo | `stopPb` = 0 durante FILL, luego 1 | Termina la botella y queda en IDLE al llegar a WAIT_BOTTLE |
| Manual | `autoSel` = 0 en cualquier estado | 800 MANUAL; los equipos obedecen sus `cmd.man*` |
| STOP/RUN a mitad | En FILL, pasa la CPU a STOP y a RUN | 0 IDLE, válvula cerrada |

Con "Monitoring on/off" en el editor SCL verás junto a cada línea el valor de las variables y el resultado True/False de cada IF; las líneas que no se ejecutan aparecen en gris (S46, "Program status display for SCL programs"). Así sabes qué rama del CASE está activa.

> **Solo S7-1500 / STEP 7 Professional: GRAPH.** GRAPH es el lenguaje secuencial de Siemens (pasos, transiciones y acciones con calificadores, con el diagrama de pasos visible en línea). La comparación del G2 en V20 lista como lenguajes solo LAD, FBD, SCL y CEM, y en V21 GRAPH está documentado solo para S7-300/400/1500 y la página del G2 confirma que no soporta GRAPH ni STL (S40; S41, índice "Programming a PLC"). Tampoco admite descarga sin reinicialización (S44). No hay práctica de GRAPH en este curso; si quieres conocerlo para cuando te toque una S7-1500, Bee lo cubre en el cap. 5, págs. 154-168 (V17, S7-1500) y Hegamurl en H08 (V15/V16): pasos y transiciones en 03:51, calificador N en 12:56, modo automático en 27:50. La máquina de estados con CASE de esta lección corre en cualquier CPU y es la que verás en la mayoría de los S7-1200.

## Práctica

Entregable que hace crecer `EstacionLlenado`:

1. Implementa `FB_Station` en SCL con el código de la lección, llamado desde `Main` con la instancia única `instStation`. Quedan fuera las Static de L05 que la secuencia sustituye: `instFillPulse` (el llenado ahora lo cronometra el estado FILL) e `instBottleCounter` (ahora se incrementa `"DB_Hmi".prodCounter` al liberar cada botella). Si en L08 copiaste el valor del CTU a `prodCounter`, ese valor se conserva porque `prodCounter` es retentivo.
2. Guarda en tu repositorio `docs/maquina-de-estados.md` con el diagrama mermaid, la tabla de prioridades y la tabla de salidas por estado.
3. Ejecuta las 9 filas de la prueba normal y las 8 de falla. Anota en una tabla resultado esperado, resultado obtenido y captura.
4. Extensión: agrega un comando manual del stopper (`"DB_Hmi".cmd.manStopperRetract`) que solo actúe en MANUAL y actualiza la tabla de salidas.
5. Agrega un comentario de bloque con el encabezado de S10 y la nota de la excepción de globales.

Criterio de aceptación: la secuencia completa funciona; cada falla lleva a FAULT con salidas seguras; el reset solo funciona sin causa; STOP/RUN reinicia en IDLE; no hay ningún número de estado escrito a mano fuera de la sección Constant.

## Errores comunes

| Error | Consecuencia | Corrección |
|---|---|---|
| Estados como números mágicos (`IF #statState = 30`) | Nadie sabe qué es el 30; renumerar rompe todo | Constantes locales (NVT solo en S7-1500) |
| Cambiar `statState` en varios lugares | Transiciones imposibles de rastrear | Proponer `statNextState`; aplicar en un solo punto |
| Escribir salidas dentro de las transiciones | Salidas que se quedan activas al cambiar de estado | Tabla de salidas por estado, una escritura por salida |
| Sin estado de falla ni de arranque definido | Tras una falla la máquina queda en un estado intermedio | IDLE y FAULT explícitos; prioridad de falla global |
| Olvidar el `ELSE` del CASE | Un valor corrupto deja la máquina congelada sin aviso | `ELSE` → FAULT (S10, 4.3.2) |
| Estado retentivo | Tras un corte "sigue" llenando | Static no retentivo |
| Reset que borra la falla con la causa presente | Rearranque en falla | Reset enclavado + condición sin causa |
| Paro que aborta a mitad del llenado sin pensarlo | Botellas a medio llenar en cada paro | Paro a fin de ciclo; falla y paro de emergencia, inmediatos |
| Creer que `eStopOk` en lógica estándar es seguridad | Riesgo para personas | Tecnología de seguridad certificada en máquina real (D8) |

## Plantilla: especificación de una máquina de estados

| Campo | Contenido |
|---|---|
| Estados | Nombre, valor (espaciado de 10), significado |
| Estado de arranque | Normalmente IDLE; qué pasa tras STOP/RUN y tras un corte |
| Estado de falla | Qué salidas van a estado seguro; condición de salida (reset sin causa) |
| Modos | Auto, Manual, otros; desde qué estados se entra |
| Transiciones | Origen → destino, condición, y si tiene tiempo máximo |
| Prioridades globales | Orden: falla > manual > paro |
| Tabla de salidas | Estado × cada salida o comando |
| Supervisiones de tiempo | Estado, tiempo máximo, falla que genera |
| Contadores y registros | Qué se cuenta y en qué transición |
| Casos de prueba | Camino normal + un caso por falla + STOP/RUN + paro a mitad |

## Puntos clave

- Un solo número dice dónde está la máquina; hazlo visible en `DB_Hmi.sts.state`.
- Estados con nombre: en S7-1200 G2 con constantes locales; los NVT son solo S7-1500 con software units (V20 y V21).
- Transiciones propuestas en el CASE, aplicadas en un solo lugar; salidas calculadas desde el estado en una tabla.
- Falla > manual > paro: las prioridades globales se evalúan después del CASE y lo sobrescriben.
- El estado no es retentivo: tras STOP/RUN la máquina arranca en IDLE.

## Quiz

1. ¿Por qué en tu CPU 1214C G2 los estados se declaran como constantes locales y no como named value data types?
2. ¿Qué es una transición gestionada y qué ventaja tiene para el diagnóstico?
3. ¿Dónde se escriben las salidas en esta máquina de estados y por qué ahí?
4. La CPU pasa de STOP a RUN mientras la estación está en FILL. ¿En qué estado arranca y por qué?
5. ¿Cuándo sería razonable usar GRAPH en lugar de CASE, y por qué no aplica a tu proyecto?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Porque en V20 y V21 los NVT solo existen dentro de software units, que son exclusivas de S7-1500; Siemens indica expresamente que el S7-1200 G2 no soporta software units ni named values (S40; S41). Las constantes locales dan el mismo beneficio de legibilidad y el CASE las acepta como etiquetas (S46).
2. Que las condiciones solo proponen el siguiente estado (`statNextState`) y el cambio real de `statState` ocurre en un único lugar, que además marca `statStateChanged`. Para diagnosticar, hay un solo punto donde cambia el estado, y las prioridades globales quedan explícitas.
3. En la región "Salidas por estado", cada una una sola vez y como función del estado actual. Así una salida no puede quedarse encendida por haberse escrito en una transición, y para saber cuándo se activa basta leer una línea (B01 cap. 15; S10 4.1.5).
4. En IDLE (0): `statState` es Static no retentivo y en STOP → RUN los no retentivos toman su valor de arranque (S44). La válvula queda cerrada según la tabla de IDLE.
5. En secuencias largas en S7-1500, donde el equipo de mantenimiento ya trabaja con GRAPH y se aprovecha su visualización de pasos en línea. No aplica porque GRAPH es solo S7-300/400/1500 y la comparación del G2 (V20 y V21) no lo incluye (S40).

</details>

## Para profundizar

- **Bee** (B01): cap. 15, págs. 382-386 (secuencias: valores numéricos, transiciones gestionadas, salidas); cap. 5, págs. 154-168 (GRAPH). Bee trabaja en V17 y con S7-1500. En el PDF, suma 17.
- **Hegamurl**: H08 "Sequential Programming (S7-GRAPH)", 03:51 (pasos y transiciones), 12:56 (calificador N), 27:50 (modo automático). V15/V16 y S7-1500: no reproducible en tu G2.
- **Siemens**: ejemplo de máquina de estados con NVT (S41) para cuando trabajes con S7-1500.

## Estado de verificación

Tu entorno es V20. **Verificado en V20 y V21**: releído en ambas documentaciones. **Verificado en V21 [pendiente confirmar en V20]**: leído en la documentación V21; el resumen de novedades de V20 y V21 (S01) no reporta cambios en ese tema, pero la página V20 no se releyó. Si en tu V20 ves algo distinto, anótalo en tu bitácora.

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| NVT solo dentro de software units; documentación marcada S7-1500; sintaxis `Tipo : Base (NOMBRE := valor, ...) := default` y uso `Tipo#NOMBRE` | Verificado en V20 (título del manual V20) y V21 | S41 |
| S7-1200 G2 no soporta software units / named values, GRAPH ni STL | Verificado en V20 (lenguajes del G2: LAD, FBD, SCL, CEM) y V21 | S40; índice "Programming a PLC" V21 (GRAPH: S7-300, S7-400, S7-1500) |
| NVT controlables con su nombre en tablas de observación (S7-1500) | Novedad de V21 (What's new V21) | S01 |
| CASE acepta constantes locales y globales como etiquetas; sintaxis IF/CASE | Verificado en V21 [pendiente confirmar en V20] | S46 |
| CASE con ELSE obligatorio; CASE en lugar de varios ELSIF | Guía de estilo 2015 | S10 |
| TON_TIME en Static como multiinstancia; llamada `#instancia(IN := ..., PT := ...)` | Verificado en V21 [pendiente confirmar en V20] | S46 ("TON") |
| No retentivos toman su start value en STOP → RUN | Verificado en V21 [pendiente confirmar en V20] | S44 |
| Descarga sin reinicialización no disponible para bloques GRAPH | Verificado en V21 [pendiente confirmar en V20] | S44 |
| Program status de SCL: valores por línea, True/False en IF, líneas no ejecutadas en gris | Verificado en V20 y V21 | S46 |
| Que el editor permita "renombrar" un FB LAD y crear otro en SCL con el mismo nombre | Procedimiento general; no se leyó página específica | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21 — SIMATIC STEP 7 (y What's new in TIA Portal V20 — SIMATIC STEP 7) | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/changes-in-previous-versions-of-tia-portal/what-s-new-in-tia-portal-v20/simatic-step-7 · https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500, V1.6 | https://support.industry.siemens.com/cs/ww/en/view/81318674 |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500, V1.1 | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S40 | Siemens AG | STEP 7 V20: Comparison with S7-1200 CPUs (G2) · STEP 7 V21: Automation system S7-1200 G2 compared with S7-1200 and S7-1500 | https://docs.tia.siemens.cloud/r/en-us/v20/functional-description-of-s7-1200-g2-cpus/comparison-with-s7-1200-cpus · https://docs.tia.siemens.cloud/r/en-us/v21/functional-description-of-s7-1200-g2-cpus-s7-1200-g2/automation-system-s7-1200-g2-compared-with-s7-1200-and-s7-1500-s7-1200-g2 |
| S41 | Siemens AG | STEP 7 V21: Named value data types (S7-1500) — Basics; Creating; Application example: state machines; índice "Programming a PLC" | https://docs.tia.siemens.cloud/r/en-us/v21/data-types/named-value-data-types-s7-1500/basics-of-named-value-data-types-s7-1500 · https://docs.tia.siemens.cloud/r/en-us/v21/declaring-named-value-data-types-s7-1500/creating-named-value-data-types-s7-1500 · https://docs.tia.siemens.cloud/r/en-us/v21/data-types/named-value-data-types-s7-1500/application-example-creating-state-machines-with-named-value-data-types-s7-1500 · https://docs.tia.siemens.cloud/r/en-us/v21/programming-a-plc |
| S44 | Siemens AG | STEP 7 V21: Loading snapshots as actual values; Basic information on loading block extensions without reinitialization | https://docs.tia.siemens.cloud/r/en-us/v21/programming-data-blocks/online-and-diagnostic-functions-for-data-blocks/loading-snapshots-as-actual-values · https://docs.tia.siemens.cloud/r/en-us/v21/compiling-and-downloading-plc-programs/downloading-blocks-for-s7-1200/1500-s7-1200-s7-1500-s7-1200-g2/loading-block-extensions-without-reinitialization-s7-1200-s7-1500-s7-1200-g2/basic-information-on-loading-block-extensions-without-reinitialization-s7-1200-s7-1500-s7-1200-g2 |
| S46 | Siemens AG | STEP 7 V21: SCL (S7-1200, S7-1500, S7-1200 G2) — CASE, TON; Program status display for SCL programs | https://docs.tia.siemens.cloud/r/en-us/v21/scl-s7-1200-s7-1500-s7-1200-g2/program-control-operations-s7-1200-s7-1500-s7-1200-g2/case-create-multiway-branch-s7-1200-s7-1500-s7-1200-g2 · https://docs.tia.siemens.cloud/r/en-us/v21/scl-s7-1200-s7-1500-s7-1200-g2/timer-operations-s7-1200-s7-1500-s7-1200-g2/ton-generate-on-delay-s7-1200-s7-1500-s7-1200-g2 · https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-program-status/examples-of-program-status-display/program-status-display-for-scl-programs |
| H08 | Hegamurl | TIA Portal: Sequential Programming (S7-GRAPH) | https://www.youtube.com/watch?v=CefjNWi0g9s |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17, 2022) | Libro del alumno (PDF local) |
