# L22. Especificación, arquitectura y plan de pruebas del proyecto final

> Módulo M08 · Prerrequisitos: L10, L15, L16, L19 (idealmente L21) · Duración estimada: 5 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección tendrás:

1. Una especificación funcional de la estación `EstacionLlenado` que otra persona podría programar sin preguntarte nada.
2. La arquitectura de software cerrada (bloques, datos, red) en un diagrama.
3. Una matriz de pruebas con criterios de aceptación medibles, ejecutada en S7-PLCSIM con evidencia.

## Prerrequisitos

- L10: máquina de estados de `FB_Station`.
- L14-L16: secuencias de PLCSIM, tablas de observación, Trace, buffer de diagnóstico.
- L17-L19: HMI Unified Comfort Panel y alarmas.
- L20-L21: red y, si lo hiciste, I-device con el supervisor.

## Por qué importa

En una integradora la especificación funcional es el documento que se firma con el cliente: define qué hace la máquina, qué no hace y cómo se demuestra que cumple. La prueba de aceptación en fábrica se corre contra ese documento. Si tú escribes la especificación después de programar, terminas describiendo lo que hiciste y no lo que había que hacer, y las pruebas solo confirman el "camino feliz". En una entrevista, un proyecto con especificación y matriz de pruebas dice "esta persona sabe trabajar como integrador", algo que un programa suelto no dice.

Esta lección no agrega funciones nuevas a la máquina: ordena lo que construiste en 21 lecciones y lo pone a prueba.

## Qué debe contener una especificación funcional

Los criterios vienen de lo que ya aplicaste: estructura y nombres claros y una interfaz por objeto (K03, S10), diseño fácil de diagnosticar con lógica modular y datos estructurados (K04), salidas escritas una sola vez por ciclo y CASE con ELSE (S10), y la secuencia con transiciones gestionadas (B01, cap. 15). La especificación los vuelve verificables.

| Sección | Pregunta que contesta | De dónde sale |
|---|---|---|
| Alcance y exclusiones | ¿Qué hace la máquina y qué no? | Decisiones del curso (D8, D10) |
| Lista de E/S | ¿Qué señales hay y en qué estado eléctrico normal? | `convenciones.md`, L03, L20 |
| Modos de operación | ¿Qué hacen Auto, Manual, paro y reset? | L10 |
| Secuencia | ¿Qué estados, transiciones y salidas por estado? | L10 |
| Interbloqueos y estado seguro | ¿Qué nunca debe pasar? ¿A qué estado van las salidas ante falla? | L10, L16 |
| Alarmas | ¿Qué fallas detecta y qué hace el operador? | L19 |
| Interfaces | HMI, supervisor, red | L17, L21 |
| Limitaciones | ¿Qué no se probó o no está cubierto? | Este documento |

### Paro de emergencia: una limitación que se escribe

Por la decisión D8, `eStopOk` es una entrada estándar simulada. En una máquina real, el paro de emergencia es una función de seguridad que exige tecnología de seguridad certificada y una evaluación de riesgos; no se resuelve con lógica estándar. Tu especificación lo dice explícitamente en "Limitaciones". Escribirlo no es una debilidad del portafolio: es una señal de criterio.

## Plantilla: especificación funcional

Cópiala en `docs/especificacion-funcional.md` y llénala.

```markdown
# Especificación funcional — Estación de llenado y tapado (EstacionLlenado)

Versión: 1.0 · Fecha: AAAA-MM-DD · Autor: (tu nombre)
Plataforma: TIA Portal V21 (Update __), STEP 7 Professional V21, CPU 1511-1 PN
(FW ____), S7-PLCSIM V21, WinCC Unified V21 con Unified Comfort Panel (modelo de
L17), periferia ET 200SP, supervisor de línea CPU 1511-1 PN (I-device).
Estado: probado solo en simulación.

## 1. Alcance
La estación recibe botellas vacías por banda, las detiene en la posición de
llenado, las llena por tiempo según receta, las tapa con un cilindro y las libera.

### 1.1 Fuera de alcance
- Funciones de seguridad (paro de emergencia certificado): la señal eStopOk se
  simula como entrada estándar. Una máquina real requiere tecnología de seguridad.
- Control de calidad, rechazo de botellas, trazabilidad por lote.

## 2. Lista de E/S
(Copia la tabla de convenciones.md con las direcciones reales de tu ET 200SP.)

## 3. Modos de operación
| Modo | Cómo se entra | Qué permite | Cómo se sale |
|---|---|---|---|
| Auto | autoSel = 1, sin fallas, startPb | Ciclo completo | stopPb, falla, autoSel = 0 |
| Manual | autoSel = 0 en cualquier estado salvo FAULT | Mover cada actuador desde la HMI con interbloqueos | autoSel = 1 |
| Falla | Cualquier condición de la sección 6 | Nada; salidas a estado seguro | resetPb con la causa eliminada |

## 4. Secuencia (FB_Station)
(Diagrama mermaid de L10 + tabla de transiciones.)
| Estado | Salidas activas | Condición de transición | Siguiente | Tiempo máximo |
|---|---|---|---|---|
| IDLE | — | startPb, autoSel, stopPb sin presionar y sin fallas | WAIT_BOTTLE | — |
| WAIT_BOTTLE | conveyorRun, stopperExtend | bottleAtFill | POSITION | Sin tiempo máximo: esperar botella es operación normal (L10, L14 caso 2). El atasco lo vigila `FB_Conveyor` en la salida B3 (`par.jamTime`) |
| POSITION | stopperExtend | botella estable __ ms y nivel suficiente | FILL (botella retirada: WAIT_BOTTLE; paro: IDLE) | Sin tiempo máximo: con nivel bajo espera aquí (L12) |
| FILL | stopperExtend, fillValveOpen | tiempo de receta cumplido | CAP (botella retirada: FAULT) | — |
| CAP | stopperExtend, capperExtend | capperDown y luego capperUp | RELEASE (botella retirada: FAULT) | __ s |
| RELEASE | conveyorRun | bottleAtExit = 1 y bottleAtFill = 0 | WAIT_BOTTLE (con paro pedido, de ahí a IDLE) | __ s |
| FAULT | lampFault | resetPb y causa eliminada | IDLE | — |

## 5. Interbloqueos y estado seguro
- fillValveOpen solo con bottleAtFill = 1 y stopperExtend = 1.
- capperExtend nunca con conveyorRun = 1.
- Estado seguro: conveyorRun, fillValveOpen y capperExtend en 0; stopperExtend ___ (decide y justifica).
- stopPb = 0 (NC: botón presionado o cable roto) lleva a paro controlado: termina la
  botella en curso y queda en IDLE. Solo eStopOk = 0 o una falla cortan el llenado.

## 6. Fallas y alarmas
| Código | Condición | Clase | Reacción | Acción del operador |
|---|---|---|---|---|
| 1 | Botella en B3 más de __ s con la banda en marcha | Falla | FAULT | Retirar la botella y revisar B3 |
| 2 | Cilindro no llega a capperDown en __ s | Falla | FAULT | Revisar aire y B5 |
| 3 | Nivel de tanque bajo | Advertencia | No llena: espera en POSITION | Rellenar tanque |
| 4 | Falla de estación IO_Estacion (DB_Diag.ioStationOk = 0) | Falla | FAULT | Revisar red y alimentación |
| 5 | Enlace con supervisor caído (useSupervisor = 1 y instLineLink.linkOk = 0) | Advertencia | Termina ciclo y queda en IDLE | Revisar supervisor |
| 6 | Botella retirada en FILL o CAP | Falla | FAULT | Retirar la botella incompleta y revisar B2 |
| 7 | Señal de nivel en zona de falla | Falla | FAULT | Revisar LT1 y su cableado |

## 7. Interfaces
- HMI (HMI_Estacion, Unified Comfort Panel): DB_Hmi (comandos y estados), DB_Recipe.
- Supervisor (PLC_Supervisor, CPU 1511-1 PN): áreas TA_LineToStation y
  TA_StationToLine (ver docs/intercambio-plc.md).
- Periferia: IO_Estacion (ET 200SP), falla de estación vigilada por OB 86 y DB_Diag.

## 8. Limitaciones y supuestos
- Todo se probó en S7-PLCSIM y en la simulación de la HMI; nada en hardware real.
- (Agrega lo que no pudiste probar, p. ej. el intercambio I-device entre instancias.)
```

## Arquitectura de software

Con los nombres de `convenciones.md`, la arquitectura queda así. El diagrama va en `docs/arquitectura.md`.

```mermaid
graph TD
  OB1[Main OB1] --> FBS[FB_Station / instStation]
  OB86[OB86 Rack or Station Failure] --> DIAG[DB_Diag]
  FBS --> CONV[instConveyor: FB_Conveyor]
  FBS --> VALVE[instFillValve: FB_Valve]
  FBS --> CYL[instCapper: FB_Cylinder]
  FBS --> TANK[instTank: FB_Tank]
  TANK --> SCALE[FC_ScaleAnalog]
  FBS --> LINK[instLineLink: FB_LineLink]
  HMIDB[DB_Hmi] <--> FBS
  RECIPE[DB_Recipe] --> FBS
  DIAG --> FBS
  subgraph Red PROFINET
    SUP[PLC_Supervisor CPU 1511-1 PN] <-->|I-device: TA_LineToStation / TA_StationToLine| PLC[PLC_Estacion CPU 1511-1 PN]
    PLC --> IO[IO_Estacion ET 200SP]
    HMI[HMI_Estacion Unified Comfort Panel] --> PLC
  end
```

Los nombres de instancia (`instConveyor`, `instFillValve`, `instCapper`, `instTank`) siguen el prefijo `inst` de la guía de estilo (S10); si en L09-L12 usaste otros, el diagrama usa los tuyos.

Tres reglas para revisar el diagrama contra tu proyecto (K04, S10): cada salida física se escribe en un solo lugar; ningún FB de equipo lee tags globales, todo entra por su interfaz; el anidamiento no pasa de tres o cuatro niveles.

Dos datos de la red que la especificación debe reflejar: la CPU 1511-1 PN tiene una interfaz PROFINET (X1) con dos puertos y admite hasta 128 IO devices (S90), así que la arquitectura tiene holgura de sobra; y ante una falla del enlace con el supervisor, ambas CPU reciben OB 86 y la estación no debe confiar en lo que quede en su área de entrada (S91, L21). Por eso la falla 5 de la especificación depende de `instLineLink.linkOk` y no de los datos recibidos.

> **Si usas S7-1200 G2:** cambia las dos CPU del diagrama y de la línea "Plataforma" por CPU 1214C G2 (FW ____) y anota STEP 7 en la edición que uses. En la G2 el I-device conserva el último valor de sus entradas al perder la red (S61): agrégalo a la sección 8 de la especificación y verifica que T15 lo cubre. La 1214C G2 maneja hasta 31 IO devices, 30 si además es I-device como aquí (S61); para esta arquitectura alcanza.

## Criterios de aceptación y matriz de pruebas

Un **criterio de aceptación** es una condición observable que decide si la prueba pasa: "la válvula se cierra" no lo es; "`fillValveOpen` pasa a 0 en el mismo ciclo en que `eStopOk` = 0, visible en el Trace" sí lo es. Cada caso tiene precondición, estímulo, resultado esperado, criterio y evidencia.

## Plantilla: matriz de pruebas

Cópiala en `docs/pruebas.md`. Mínimo 15 casos; estos cubren lo esencial.

> **De dónde vienen tus casos P-xx.** En L14-L19 fuiste creando casos con IDs P-01 a P-13. Esta matriz los reúne con IDs T01-T20; al copiarla, pasa cada P-xx a su T correspondiente y anota el ID anterior en la columna Evidencia para no perder el rastro. Si en L14-L15 creaste casos P-02 a P-06 propios, agrégalos al final como T21 en adelante.
>
> | Caso de M05-M06 | Lección | Pasa a |
> |---|---|---|
> | P-01 Ciclo normal en automático | L14 | T01 |
> | P-07 Falla de módulo durante `FILL` | L16 | T14 (agrega una fila T14b si quieres distinguir módulo y estación) |
> | P-08 Falla de estación en `IDLE` | L16 | T14 |
> | P-09 Marcha y paro desde HMI | L17 | T01 y T03 |
> | P-10 Operación manual de válvula desde faceplate | L18 | T11 |
> | P-11 Alarma discreta | L19 | T06 o T07 |
> | P-12 Alarma analógica | L19 | T16 |
> | P-13 Alarma de PLC por falla de E/S | L19 | T14 |

| ID | Tipo | Precondición | Estímulo (secuencia o SIM table) | Resultado esperado | Criterio de aceptación | Evidencia | Resultado |
|---|---|---|---|---|---|---|---|
| T01 | Normal | IDLE, Auto, sin fallas, receta 1 | `startPb` pulso; secuencia de botellas | Ciclo completo | 5 botellas, `bottleCount` +5, sin alarmas | Trace + captura HMI | |
| T02 | Normal | Ciclo en FILL | Esperar | Válvula abierta el tiempo de receta | Tiempo medido en Trace = receta ± 1 ciclo | Trace | |
| T03 | Paro | Ciclo en FILL | `stopPb` = 0 | Paro a fin de ciclo (L10) | Termina la botella, `bottleCount` +1 y estado IDLE; no toma otra | Trace | |
| T04 | Paro | Ciclo en CAP | `stopPb` = 0 | Paro a fin de ciclo | El tapador completa la carrera, sale la botella y queda en IDLE | Trace | |
| T05 | Seguridad simulada | Ciclo en marcha | `eStopOk` = 0 | Estado seguro | `conveyorRun`, `fillValveOpen` y `capperExtend` = 0 en el mismo ciclo; `stopperExtend` y `lampFault` = 1 | Tabla de observación | |
| T06 | Falla | WAIT_BOTTLE con botella en la salida | No retirar la botella: `bottleAtExit` = 1 con la banda en marcha | A01 atasco en la salida (`conveyor.flt.jam`) | FAULT a los 10 s (`jamTime`) ± 0.1 s | Buffer/alarma HMI | |
| T07 | Falla | CAP | `capperDown` nunca llega | Alarma de cilindro | FAULT a los __ s | Alarma HMI | |
| T08 | Falla de sensor | Cualquiera | `stopPb` = 0 permanente (cable roto) | No arranca | `startPb` no tiene efecto | Captura | |
| T09 | Reset | FAULT por T06 | Quitar causa, `resetPb` | Regresa a IDLE | IDLE solo si la causa ya no existe | Trace | |
| T10 | Reset inválido | FAULT con causa activa | `resetPb` | Sigue en FAULT | Estado = 900 | Captura | |
| T11 | Manual | IDLE, `autoSel` = 0 | Comandos desde HMI | Actuadores se mueven con interbloqueos | `capperExtend` bloqueado con banda en marcha | Captura HMI | |
| T12 | Cambio de modo | Ciclo en FILL | `autoSel` = 0 | Comportamiento definido | Según especificación 3 | Trace | |
| T13 | Arranque | Instancia de PLCSIM apagada a mitad de ciclo | Encender y RUN | Arranque seguro | Estado inicial IDLE; solo `stopperExtend` = 1, las demás salidas en 0 | Buffer + captura | |
| T14 | Red | Ciclo en marcha | Evento de PLCSIM "Rack or station failure (OB 86)" sobre `IO_Estacion` (L20) | FAULT | `DB_Diag.ioStationOk` = 0 y alarma | Buffer de diagnóstico | |
| T15 | Supervisor | `useSupervisor` = 1, `lineEnable` = 1, enlace vivo | Detener heartbeat | Advertencia, no inicia ciclo nuevo | `linkOk` = 0 a los 2 s | SIM table | |
| T16 | Analógica | Auto, WAIT_BOTTLE, tanque en nivel normal | `tankLevelRaw` a valor de nivel bajo y llega una botella | Advertencia; no llena | Estado se queda en POSITION con `fillValveOpen` = 0; al subir el nivel, llena | Alarma HMI | |
| T17 | Receta | IDLE | Cambiar receta en HMI | Nuevo tiempo de llenado | Medido en Trace | Trace | |
| T18 | Falla | Ciclo en FILL | `bottleAtFill` = 0 | A07 botella retirada | `fillValveOpen` = 0 en el mismo ciclo, FAULT en el siguiente; `capperExtend` nunca pasa a 1 | Trace | |
| T19 | Paro | POSITION en espera por nivel bajo | `stopPb` = 0 | Paro inmediato | Estado IDLE sin abrir la válvula | Trace | |
| T20 | Rearranque | MANUAL con la banda pedida desde la HMI | `eStopOk` = 0, luego 1 y `resetPb` | Nada se mueve solo | Regresa a MANUAL con `manRun` = 0 y `conveyorRun` = 0 hasta un pedido nuevo | Trace | |

Hegamurl muestra cómo armar una secuencia de inicialización para que cada prueba arranque del mismo estado (H10, 10:28-12:25): úsala al inicio de cada caso para que las pruebas sean repetibles.

## Ejemplo en PLCSIM

**Ejecutar el plan completo como lo harías en una prueba de aceptación.**

1. Recupera el proyecto en una carpeta limpia desde el último archivo comprimido y anota versión de TIA, de PLCSIM y de firmware.
2. Compila hardware y software sin errores ni advertencias sin explicar.
3. Arranca las simulaciones en el orden correcto y carga el `PLC_Estacion`. Con una sola PLC, sigue el orden de L17 (simulación de WinCC Unified y después PLCSIM, S06). Si además simulas `PLC_Supervisor` para T15, la ayuda de PLCSIM V21 recomienda arrancar todas las simulaciones de PLC antes que la HMI y, si la conexión se comporta raro, cerrar y reabrir la HMI con las PLC activas (S50, 8.22). Anota en `docs/pruebas.md` qué orden usaste.
4. Para cada caso: corre la secuencia de inicialización (H10), aplica el estímulo con la secuencia de PLCSIM o la SIM table (L14), registra con Trace o tabla de observación (L15) y, en los casos de falla, revisa el buffer de diagnóstico (L16).
5. Llena la columna "Resultado" con Pasa / No pasa y el nombre del archivo de evidencia (`evidencia/T03-trace.png`).
6. Por cada "No pasa": abre un registro en `docs/pruebas.md` (qué falló, causa, corrección, re-prueba). No corrijas sin registrar.

**Qué observar**: que ninguna salida peligrosa quede activa en FAULT, que el reset solo funcione con la causa eliminada (T10) y que el arranque después de apagar la instancia sea seguro (T13).

**Resultado esperado**: una matriz con todos los casos en Pasa o con su no conformidad documentada.

## Práctica

Entregables en el repositorio del portafolio (los publicas en L23):

1. `docs/especificacion-funcional.md` completo, incluida la sección de limitaciones.
2. `docs/arquitectura.md` con el diagrama mermaid y la lista de bloques con una línea de descripción cada uno.
3. `docs/pruebas.md` con al menos 15 casos ejecutados y evidencia en `evidencia/`.
4. `docs/maquina-de-estados.md` con el diagrama y la tabla de transiciones de L10 actualizados.
5. Una revisión cruzada: con las referencias cruzadas de TIA, confirma que cada salida de la lista de E/S se escribe en un solo lugar; anota el resultado.

## Errores comunes

- **Especificar después de programar**: el documento describe el código, no la necesidad.
- **Casos sin criterio de aceptación**: "funciona bien" no se puede auditar.
- **Probar solo el ciclo normal**: los errores reales están en paro a mitad de ciclo, reset y arranque (T03, T09, T13).
- **No probar sensores en su estado eléctrico real**: un `stopPb` NC con cable roto debe impedir el arranque (T08). Es el error que cometió la IA en el video de Hegamurl (H12, 13:03), y una revisión debe atraparlo.
- **Presentar `eStopOk` como función de seguridad**: es una señal estándar simulada (D8).
- **Corregir sin registrar**: pierdes la trazabilidad que pide un cliente.

## Checklist de revisión antes de dar por cerrado el proyecto

| # | Pregunta | Sí/No |
|---|---|---|
| 1 | ¿La especificación se escribió antes de la última ronda de cambios y está al día? | |
| 2 | ¿Cada salida se escribe una sola vez? | |
| 3 | ¿Todos los estados y el ELSE del CASE están cubiertos por al menos una prueba? | |
| 4 | ¿Hay prueba de paro, reset válido, reset inválido y arranque? | |
| 5 | ¿Cada alarma tiene texto, clase y acción del operador? | |
| 6 | ¿Las limitaciones (seguridad, simulación) están escritas? | |
| 7 | ¿Las versiones de TIA, PLCSIM y firmware están anotadas? | |

## Puntos clave

- La especificación define qué se prueba; se escribe antes y se mantiene al día.
- Un criterio de aceptación es observable y medible.
- La matriz de pruebas cubre normal, paro, falla, reset, arranque, red y receta.
- El paro de emergencia real necesita tecnología de seguridad; en este proyecto se documenta como limitación.
- Todo lo probado en PLCSIM se declara como probado en simulación.

## Quiz

1. Menciona cinco secciones de una especificación funcional.
2. Reescribe como criterio de aceptación: "la válvula se cierra con el paro de emergencia".
3. ¿Por qué incluir un caso de reset con la causa de falla todavía activa?
4. ¿Qué debe decir la especificación sobre `eStopOk` y por qué?
5. ¿Qué tres datos documentas en cada caso de prueba además del resultado?
6. ¿Por qué la falla "enlace con supervisor caído" se detecta con `instLineLink.linkOk` y no revisando si `recipeId` cambió?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Alcance y exclusiones, lista de E/S, modos de operación, secuencia, interbloqueos y estado seguro, alarmas, interfaces y limitaciones (cualquiera cinco).
2. Por ejemplo: "`fillValveOpen` pasa a 0 en el mismo ciclo en que `eStopOk` = 0, verificado en el Trace". Debe ser observable y tener un límite.
3. Porque un reset que regresa a IDLE con la falla presente permite rearrancar una máquina en condición insegura; la prueba demuestra que el reset depende de la causa.
4. Que es una entrada estándar simulada y que una máquina real requiere tecnología de seguridad y evaluación de riesgos (decisión D8). Así nadie confunde la lógica estándar con una función de seguridad.
5. Precondición, estímulo y criterio de aceptación, más la evidencia (archivo de Trace o captura).
6. Porque ante una falla de red ambas CPU 1511-1 PN reciben OB 86, pero la documentación leída no garantiza qué valor queda en el área de entrada de la estación, y esos valores solo vuelven a ser válidos tras el OB 83 (S91). El heartbeat detecta el enlace caído sin depender de los datos (L21).

</details>

## Para profundizar

- **Bee**: cap. 6, págs. 184-211 (planeación de interfaces y objetos de control estándar); cap. 15, págs. 394-400 (documentación y soporte).
- **Hegamurl**: H10 "PLC Simulation Sequences", 10:28-12:25 (secuencias de inicialización para pruebas repetibles); H12 "FREE AI-Code Generation", 13:03 (paros NC no considerados: el tipo de falla que la matriz debe atrapar).

## Estado de verificación

| Elemento | Estado |
|---|---|
| Plantillas, criterios y matriz | Contenido propio del curso, basado en S10, K03, K04 y B01 |
| Funciones de PLCSIM, Trace y tablas usadas en las pruebas | Verificadas en sus lecciones (L14-L16); esta lección no agrega rutas de menú |
| Apagar y encender la instancia de PLCSIM (T13) | Función de PLCSIM descrita en L08/L14 |
| Arquitectura con CPU 1511-1 PN, ET 200SP, Unified Comfort Panel e I-device | Configuración verificada en L20-L21 (S66, S90); comportamiento ante falla del enlace (S91, edición 11/2022) |
| Orden de arranque de simulaciones | Con una PLC: S06 (WinCC Unified V21). Con varias PLC y HMI: S50, 8.22 (PLCSIM V21). Las dos recomendaciones se combinan como se indica en el paso 3 |
| Recuadro S7-1200 G2 (retención de entradas, 31/30 IO devices) | S61 (manual G2, época V20) |
| Nombres de instancia `instConveyor`, `instFillValve`, `instCapper`, `instTank`, `instLineLink` | Propuestos aquí con el prefijo de S10; confirmar contra L09-L12 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500, V1.1 | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500, V1.6 | https://support.industry.siemens.com/cs/attachments/90885040/81318674_Programming_guideline_DOC_v16_en.pdf |
| S20 | Siemens AG (SCE) | SCE course overview 2026 | https://assets.new.siemens.com/siemens/assets/api/uuid:55862ae4-35dc-4fef-93b6-d1a3403de7c5/sce-course-overview-en.pdf |
| S66 | Siemens AG | STEP 7 V21: Configuring the I-device; Rules for creating transfer areas | https://docs.tia.siemens.cloud/r/en-us/v21/editing-devices-and-networks/creating-configurations/configuring-profinet-io/special-profinet-configurations/configuring-i-devices/configuring-the-i-device |
| S90 | Siemens AG | Hoja técnica SIPLUS S7-1500 CPU 1511-1 PN 6AG1511-1AL03-2AB0 (basada en 6ES7511-1AL03-0AB0), 13-feb-2026 | https://docs.rs-online.com/356c/A700000015310977.pdf |
| S91 | Siemens AG | PROFINET with STEP 7, Function Manual, 11/2022 (A5E03444486-AM), 6.2.7 | https://cache.industry.siemens.com/dl/files/856/49948856/att_897210/v1/profinet_step7_v18_function_manual_en-US_en-US.pdf |
| S06 | Siemens AG | Simulating a project (RT Unified), WinCC Unified V21 | https://docs.tia.siemens.cloud/r/en-us/v21/simulate-runtime-rt-unified/simulating-unified-pc-rt-unified/simulating-a-project-rt-unified |
| S50 | Siemens AG | S7-PLCSIM online help, Operating Manual, V21, 11/2025 (A5E46238743-AJ), 8.22 | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S61 | Siemens AG | SIMATIC S7-1200 G2 System Manual V1.0.1 | https://cache.industry.siemens.com/dl/files/293/109988293/att_1327503/v1/S71200_G2_system_manual_en-US_en-US.pdf |
| K03 | Hans Schrynemakers | Why Your TIA Portal Projects are Always A Mess (And How to Fix It) | https://www.plcskilltree.com/blog/why-your-tia-portal-projects-are-always-a-mess |
| K04 | Hans Schrynemakers | 7 Strategies for Designing Troubleshooting-Friendly PLC Applications | https://www.plcskilltree.com/blog/7-tips-for-designing-troubleshooting-friendly-PLC-applications |
| H10 | Hegamurl | TIA Portal: PLC Simulation Sequences (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=Xw1Wt-HuHis |
| H12 | Hegamurl | TIA Portal: FREE AI-Code Generation | https://www.youtube.com/watch?v=MZkDtS6_bGs |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | Libro del alumno (PDF local) |
