# Convenciones del curso y del proyecto de la estación

Este archivo fija los nombres y decisiones que todas las lecciones comparten. Si una lección necesita algo que no está aquí, lo agrega siguiendo el mismo estilo y lo declara en su sección "Estado de verificación".

## Decisiones aprobadas (Fase 1, D1-D12)

| # | Decisión |
|---|---|
| D1 | **CPU de referencia: S7-1500 (CPU 1511-1 PN)** — el usuario tiene todas las ediciones (STEP 7 Professional). Recuadros "> **Si usas S7-1200 G2:** …" donde haya diferencias (p. ej. GRAPH solo S7-1500, "Keep actual values" solo S7-1500 FW V4.1, sin E/S analógicas integradas en 1214C G2, sin OPC UA por ahora, "Enable outputs in STOP" no soportado en G2). |
| D2 | HMI: **WinCC Unified con Unified Comfort Panel** como línea principal (el usuario tiene WinCC Comfort/Unified). L19A (puente a WinCC Comfort) se practica completa con un Comfort Panel. El MTP700 Unified Basic y los Basic Panels quedan como notas. |
| D3 | Simulador: S7-PLCSIM estándar. PLCSIM Advanced solo donde el estándar no alcance (se dice explícitamente). Advanced **no** simula PROFINET IO ni I-device (S19, 2.7.1): no es alternativa para L21. |
| D4 | **TIA Portal V21** (confirmado por el usuario en Help > Installed software, 2026-12-21; instalador del 18-dic con STEP 7 Professional + Safety, WinCC Unified y Startdrive). Rutas y comportamientos se verifican en documentación `/v21/`. Lo exclusivo de V21.1 se marca "disponible en V21.1, no en tu V21". Talk2Tia (V21) funciona sin instalar nada más: L25 sin condición de versión. |
| D5 | El usuario tiene **todas las ediciones**: STEP 7 Professional, WinCC Comfort/Unified y S7-PLCSIM. El curso no se limita a Basic. |
| D6 | 26 lecciones (L01-L25 más L19A) en 9 módulos, más el capítulo extra de oportunidades. |
| D7 | Interfaz de TIA Portal en inglés; el texto del curso en español de México con el término en inglés entre paréntesis. |
| D8 | Safety solo se menciona: el paro de emergencia se simula como entrada estándar y se advierte que una máquina real exige tecnología de seguridad. |
| D9 | GRAPH solo como demostración en L10. |
| D10 | Sin simulación 3D. |
| D11 | Proyecto: estación de llenado y tapado de botellas. |
| D12 | PC con Windows 10/11 x64; requisitos exactos de V21 se verifican en L01. |

## Proyecto

- Nombre del proyecto TIA: `EstacionLlenado`
- Repositorio de portafolio sugerido: `tia-estacion-llenado`
- Dispositivos: `PLC_Estacion` (S7-1500, CPU 1511-1 PN), `HMI_Estacion` (Unified Comfort Panel; el modelo se elige en L17), `IO_Estacion` (periferia descentralizada PROFINET, p. ej. ET 200SP, desde L20; verificar compatibilidad con S7-1200 G2), `PLC_Supervisor` (segunda CPU S7-1500, solo L21).
- Las direcciones absolutas (%I, %Q, %IW) las asigna TIA Portal al agregar los módulos. Las lecciones usan siempre los **nombres simbólicos** de abajo; si muestran una dirección, aclaran que es la de su ejemplo.

## Lista de E/S (tabla de tags `IO_Estacion`)

| Tag | Tipo | Equipo | Descripción | Estado eléctrico normal |
|---|---|---|---|---|
| `startPb` | Bool | S1 | Botón de marcha | NA: 1 = presionado |
| `stopPb` | Bool | S2 | Botón de paro | NC: 1 = NO presionado (0 = paro o cable roto) |
| `resetPb` | Bool | S3 | Botón de reset de fallas | NA |
| `autoSel` | Bool | S4 | Selector Auto (1) / Manual (0) | — |
| `eStopOk` | Bool | S0 | Cadena de paro de emergencia OK (simulada, ver D8) | 1 = cadena cerrada |
| `bottleAtInfeed` | Bool | B1 | Botella en la entrada | 1 = hay botella |
| `bottleAtFill` | Bool | B2 | Botella en posición de llenado | 1 = hay botella |
| `bottleAtExit` | Bool | B3 | Botella en la salida | 1 = hay botella |
| `capperUp` | Bool | B4 | Cilindro de tapado arriba | 1 = en posición |
| `capperDown` | Bool | B5 | Cilindro de tapado abajo | 1 = en posición |
| `tankLevelRaw` | Int | LT1 | Nivel del tanque, valor crudo del módulo analógico | escala nominal del módulo |
| `conveyorRun` | Bool | M1 | Motor de la banda | 1 = marcha |
| `stopperExtend` | Bool | Y1 | Stopper en la estación de llenado | 1 = extendido (detiene botella) |
| `fillValveOpen` | Bool | Y2 | Válvula de llenado | 1 = abierta |
| `capperExtend` | Bool | Y3 | Cilindro de tapado | 1 = baja |
| `lampRun` | Bool | H1 | Lámpara de máquina en marcha | — |
| `lampFault` | Bool | H2 | Lámpara de falla | — |

## Bloques y tipos

| Objeto | Tipo | Función | Aparece en |
|---|---|---|---|
| `Main` (OB1) | OB | Llama a `FB_Station` | L02 |
| `FB_Station` | FB | Secuencia/máquina de estados y modos; contiene las multiinstancias | L07, L10 |
| `FB_Conveyor` | FB | Objeto estándar banda | L07, L09 |
| `FB_Valve` | FB | Objeto estándar válvula | L09 |
| `FB_Cylinder` | FB | Objeto estándar cilindro con dos finales de carrera (tapado) | L09 |
| `FB_Tank` | FB | Nivel escalado, alarmas de nivel | L12 |
| `FC_ScaleAnalog` | FC | Escalamiento analógico reutilizable | L12 |
| `typeConveyor`, `typeValve`, `typeCylinder`, `typeTank` | PLC data type (UDT) | Secciones `cmd`, `sts`, `par`, `flt` | L09 |
| `typeRecipe` | UDT | Receta (tiempo/volumen de llenado, etc.) | L08 |
| `DB_Hmi` | DB global | Interfaz con la HMI (comandos y estados) | L08, L17 |
| `DB_Recipe` | DB global, retentivo | Recetas | L08 |
| `instStation` | DB de instancia | Instancia de `FB_Station` | L07 |

Prefijos de variables (de la Programming Styleguide de Siemens, S10): `inst` multiinstancias, `stat` estáticas, `temp` temporales, `type` para PLC data types; constantes en MAYÚSCULAS. Nombres en inglés y camelCase. En SCL, las variables locales llevan `#` y las globales van entre comillas, como las muestra TIA Portal.

## Estados de la secuencia (`FB_Station`)

| Nombre | Valor | Significado |
|---|---|---|
| `IDLE` | 0 | Máquina detenida, esperando marcha |
| `WAIT_BOTTLE` | 10 | Banda en marcha, esperando botella en B2 |
| `POSITION` | 20 | Stopper extendido, banda detenida, botella en posición |
| `FILL` | 30 | Válvula abierta por tiempo/volumen de receta |
| `CAP` | 40 | Cilindro baja y sube |
| `RELEASE` | 50 | Stopper retraído, banda en marcha hasta B3 |
| `MANUAL` | 800 | Modo manual (selector en 0) |
| `FAULT` | 900 | Falla: salidas a estado seguro, espera reset |

Los valores numéricos se declaran una sola vez (constantes o tipo de valores con nombre de V21, según L10) y nunca se escriben "a mano" en el código.

## Plantilla obligatoria de cada lección

```
# LXX. Título

> Módulo MXX · Prerrequisitos: … · Duración estimada: … · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo
## Prerrequisitos
## Por qué importa
## [Secciones de contenido]
## Ejemplo en PLCSIM
## Práctica
## Errores comunes
## [Herramienta de la lección: checklist, plantilla o tabla de decisión]
## Puntos clave
## Quiz
## Respuestas del quiz   (dentro de <details>)
## Para profundizar      (Bee: capítulo y páginas impresas; Hegamurl: video y minuto o [minuto no verificado])
## Estado de verificación (qué rutas de menú o comportamientos de V21 quedaron verificados y con qué fuente; qué no)
## Fuentes               (ID, autor u organización, título, enlace)
```

## Nombres agregados en Fase 2 (lote L20-L25)

| Objeto | Tipo | Función | Aparece en |
|---|---|---|---|
| `DB_Diag` | DB global | Estado de diagnóstico (`ioStationOk` Bool, arranque TRUE) | L16, L20 |
| OB86 "Rack or Station Failure" | OB | Reacción a falla de estación PROFINET | L20 |
| `FB_LineLink` / `instLineLink` | FB / multiinstancia en `FB_Station` | Intercambio con `PLC_Supervisor`, con `instWatchdog : TON_TIME` | L21 |
| Tabla de tags `IO_Linea` | Tags | Entradas desde supervisor: `lineHeartbeat`, `lineRecipeId`, `lineEnable`, `lineFaultReset`; salidas: `staHeartbeatEcho`, `staState`, `staBottleCount`, `staFaultCode` | L21 |
| `TA_LineToStation` (8 bytes), `TA_StationToLine` (12 bytes) | Áreas de transferencia I-device | | L21 |
| Multiinstancias de `FB_Station` | | `instConveyor`, `instFillValve`, `instCapper` (de `FB_Cylinder`), `instTank` | L22 |

Plan de IP de ejemplo: 192.168.0.1 `PLC_Estacion`, 192.168.0.2 `IO_Estacion`, 192.168.0.20 `PLC_Supervisor`; la HMI usa la que asigne L17.

## Nombres agregados en Fase 2 (lote L14-L19A)

- HMI de referencia: Unified Comfort Panel (D2 actualizado); el MTP700 Unified Basic queda como alternativa económica. IP HMI: 192.168.0.10.
- `DB_Diag`: además `moduleFault` (OB82), `modulePulled` (OB83), `ioFault` (resumen, lo escribe `FB_Station`), `lastFaultLaddr`, `faultCount` (L16).
- `DB_Hmi`: `cmd.start`, `cmd.stop`, `cmd.reset` (la PLC los regresa a FALSE), `sts.state`, `sts.faultActive`, `sts.bottleCount` (DInt, copia de `prodCounter`), `prodCounter` (L08); `conveyor`, `valveFill`, `capper`, `tank` (L09; el nivel está en `tank.sts.levelLiters`); `valveFill`, `valveTest` : `typeValve` (L18); `alarms.word1` (L19); `useSupervisor` (L21: 0 = estación sola, 1 = obedece al supervisor).
- `typeValve` usa `sts.isOpen` en L18 (alinear con L09).
- Secuencias PLCSIM: `SEQ_00_Init`, `SEQ_01_CicloNormal`; casos de prueba P-01 a P-13 en L14-L19; en el proyecto final (L22) se renumeran como T01-T20 con la tabla de equivalencias de L22.
- Variable de estado en `FB_Station`: `#statState`; constantes de estado con los nombres de la tabla de estados (p. ej. `#FAULT`).

## Nombres agregados en Fase 2 (lote L01-L06)

| Objeto | Tipo | Función | Aparece en |
|---|---|---|---|
| Hardware: CPU 1214C G2 DC/DC/DC `6ES7214-1AH50-0XB0`, FW V4.1 | Dispositivo | `PLC_Estacion` (14 DI / 10 DQ integradas, **sin analógicas**) | L01, L03 |
| SM 1231 AI 8x14 bit `6ES7231-4HF50-0XB0` | Módulo | Entrada analógica de `tankLevelRaw` (canal 0); la G2 no tiene AI integradas | L03 |
| `DB_ScanDemo` y OB de interrupción cíclica de 100 ms | DB global / OB | Solo demostración del ciclo; se borran al terminar L02 | L02 |
| `DB_Ladder` (`conveyorMem`, `edgeBottleAtExit`, `bottleExitPulse`, `pieceCount`) | DB global de trabajo | Memorias de L04; se elimina en L05 | L04 |
| `FB_Station` / `instStation` (creados en L05, sin interfaz todavía) | FB / DB de instancia | Casa de las multiinstancias desde L05; L07 lo formaliza | L05 |
| Static de `FB_Station` en L05: `statConveyorMem`, `statJam` (Bool); `instStartDelay`, `instJamTimer` (`TON_TIME`); `instFillPulse` (`TP_TIME`, demostración); `instBottleCounter` (`CTU_INT`) | Variables / multiinstancias | Marcha/paro, retardo de arranque 2 s, atasco en B2 10 s, conteo de botellas en B3 | L05 |
| `Demo_L06` / `outByteDemo` (Byte) | Tabla de tags / tag | Solo demostración de acceso solapado; se borran | L06 |
| Desviaciones documentadas de la guía de estilo (S10) | Convención | Prefijos de bloque con guion bajo (`FB_`, `FC_`, `DB_`) y nombre de tabla `IO_Estacion` en lugar de PascalCase | L06 |

## Nombres locales y de demostración (registrados el 2026-12-22)

Nombres que usan las lecciones dentro de un solo ejemplo. No forman parte del programa final de la estación salvo que se diga, y no deben reutilizarse con otro significado.

| Nombre | Lección | Qué es |
|---|---|---|
| `DB_ScanDemo` | L02 | DB de demostración del ciclo; se borra al terminar |
| `FC_LatchTemp`, `FB_LatchStatic`, `instConveyorTest` | L07 | Demostración Temp frente a Static |
| `instStartEdge`, `instResetEdge`, `instOpenEdge` | L07, L10, L11, L13 | Multiinstancias de detección de flanco |
| `instExtendTimer`, `instRetractTimer`, `instOpenTimer`, `instTestValve` | L09, L13 | Multiinstancias dentro de `FB_Cylinder` / `FB_Valve` y su prueba |
| `typeValveSts` | L09 | Subtipo de estado de `typeValve` |
| `instStateTimer`, `FB_StationOld`, `FB_StationGraph` | L10 | Temporizador de estado; versión previa y variante GRAPH (solo S7-1500) |
| `FB_ModeDemo`, `instModeDemo`, `FC_Nombre` | L11 | Ejemplos de sintaxis SCL |
| `DB_History`, `typeBottleRecord`, `instSampleTimer` | L12 | Historial de botellas con arreglos y muestreo |
| `FB_ValveScl`, `FC_DemoLang` | L11, L13 | Comparación de lenguajes |
| `statOpenCount` (DInt), `instOpenEdge` (R_TRIG) | L13 | Static nuevas de `FB_Valve` 1.1: contador de aperturas para mantenimiento |
| `LCurso` | L13 | Librería global del curso (prefijo L, máximo 8 caracteres) |
| `statBottleLost` | L10 | Static de `FB_Station`: botella retirada en FILL o CAP; lleva a FAULT (alarma A07, L19) |
| `rawFaultLow`, `rawFaultHigh` | L09, L12 | Parámetros de `typeTank`: límites de falla de la señal 4-20 mA (−691 y 29376) |
| `instAlarmIoFault` | L19 | Instancia de alarma de falla de E/S |
| `HMI_Clasico` (TP700 Comfort, IP 192.168.0.11) | L19A | Panel Comfort del puente |
