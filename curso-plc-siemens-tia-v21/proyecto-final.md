# Proyecto final: estación de llenado y tapado de botellas

> Hoja única del proyecto. Reúne lo que está repartido en el temario (sección 5), L22 y L23. Si algo aquí no coincide con una lección, manda la lección; avísame para corregir esta hoja.

## Qué vas a entregar

Una estación de llenado y tapado de botellas programada en TIA Portal V21 sobre una CPU S7-1500 (CPU 1511-1 PN), probada en S7-PLCSIM V21, con HMI WinCC Unified, E/S remotas por PROFINET y documentada en un repositorio de GitHub que un reclutador pueda revisar en 5 minutos.

## La máquina

| Parte | Qué lleva | Dónde se aprende |
|---|---|---|
| Discretas | Banda (`conveyorRun`), stopper (`stopperExtend`), sensores de presencia (`bottleAtInfeed`, `bottleAtFill`, `bottleAtExit`), cilindro de tapado con fines de carrera (`capperUp`, `capperDown`), botones `startPb`, `stopPb` (NC), `resetPb`, selector `autoSel`, `eStopOk` | L03, L04 |
| Analógica | Nivel del tanque `tankLevelRaw`, escalado en SCL; tiempo o volumen de llenado por receta | L12 |
| Estructura | `FB_Station` coordina `FB_Conveyor`, `FB_Valve`, `FB_Cylinder` (tapadora y stopper) y `FB_Tank`, con tipos `typeConveyor`, `typeValve`, `typeCylinder`, `typeTank` | L07-L09 |
| Secuencia | Máquina de estados: IDLE 0, WAIT_BOTTLE 10, POSITION 20, FILL 30, CAP 40, RELEASE 50, MANUAL 800, FAULT 900 | L10 |
| HMI | WinCC Unified: pantallas Principal, Manual, Recetas, Alarmas y Diagnóstico; faceplates ligados a UDT; alarmas con clases | L17-L19 |
| Red | E/S en ET 200SP (`IO_Estacion`) por PROFINET; supervisor de línea (`PLC_Supervisor`) por I-device | L20, L21 |
| Diagnóstico | OB de error, buffer de diagnóstico, OB 86 y alarmas por falla de módulo o estación | L16, L20 |

**Limitaciones que debes escribir en tu especificación:**

- El paro de emergencia se simula como entrada estándar (`eStopOk`). Una máquina real exige CPU F y E/S de seguridad (decisión D8).
- El intercambio I-device entre dos instancias de PLCSIM no está confirmado en V21, y PLCSIM Advanced no simula PROFINET IO ni I-device (S19). Si no funciona, valida cada lado contra el contrato de datos (L21).

Nombres, direcciones IP y tipos completos: `convenciones.md`.

## Cómo crece la estación lección por lección

| Semana | Lecciones | Lo que agregas al proyecto `EstacionLlenado` |
|---|---|---|
| 1 | L01-L03 | Proyecto con la CPU en PLCSIM, `ENTORNO.md`, hardware y tabla de tags desde la lista de E/S |
| 2 | L04-L06 | Arranque y paro de la banda, conteo de botellas, `FB_Station` con supervisión de atasco y temporizadores, revisión de Ladder mantenible |
| 3 | L07-L10 | FB y FC con interfaces limpias, DB de instancia y globales, UDT de los objetos estándar, máquina de estados con modos |
| 4 | L11-L16 | Lógica en SCL, escalado analógico y recetas, primeros casos de prueba P-xx con secuencias de PLCSIM, Trace y diagnóstico de fallas |
| 5 | L17-L21 | HMI Unified con faceplates y alarmas, ET 200SP por PROFINET, enlace con el supervisor |
| 6 | L22-L25 | Especificación funcional, matriz de pruebas T01-T19, repositorio en GitHub, video y bitácora de IA |

## Entregables del repositorio

| Entregable | Contenido | Lección |
|---|---|---|
| README | Qué hace la máquina, versiones exactas de TIA y PLCSIM, cómo reproducir la simulación, capturas y enlace al video | L23 |
| Especificación funcional | Alcance, E/S, modos, secuencia, interbloqueos, fallas, interfaces y limitaciones | L22 |
| Diagrama de arquitectura | Bloques (OB, FB, FC, DB, UDT) y flujo de datos PLC-HMI-supervisor | L22 |
| Lista de E/S | Tag, dirección, tipo, descripción y estado eléctrico normal | L03 |
| Máquina de estados | Diagrama y tabla de transiciones y salidas por estado | L10, L22 |
| Pruebas en PLCSIM | Matriz T01-T19 con criterio de aceptación, resultado y evidencia; los casos P-xx de L14-L19 se renumeran con la tabla de L22 | L22 |
| Catálogo de alarmas | `docs/alarmas.md` con texto, clase y acción del operador | L19 |
| Manual de operador HMI | Pantallas, modos, alarmas y qué hacer ante cada una | L17-L19 |
| Código fuente | Exportación SIMATIC SD de bloques y tipos y el `.zap21` del proyecto como respaldo | L23 |
| Bitácora de IA | Resultado del laboratorio de L25: qué se aceptó y qué se rechazó | L25 |
| Video demo | 3-5 minutos: ciclo normal, falla y recuperación, alarmas en la HMI | L23 |

## Antes de dar el proyecto por cerrado

Revisión técnica (L22):

- [ ] La especificación está al día con la última ronda de cambios.
- [ ] Cada salida se escribe una sola vez.
- [ ] Todos los estados y el ELSE del CASE están cubiertos por al menos una prueba.
- [ ] Hay prueba de paro, reset válido, reset inválido y arranque.
- [ ] Cada alarma tiene texto, clase y acción del operador.
- [ ] Las limitaciones (seguridad y simulación) están escritas.
- [ ] Las versiones de TIA Portal, PLCSIM y firmware están anotadas.

Revisión con ojos de reclutador (L23). En menos de 5 minutos, ¿alguien puede…

- [ ] …entender qué hace la máquina leyendo el README?
- [ ] …ver el video sin descargar nada?
- [ ] …leer un FB en el navegador?
- [ ] …ver cómo probaste (matriz con evidencia)?
- [ ] …saber qué versión de TIA necesita para abrirlo?
- [ ] …ver que distingues simulación de máquina real?

## Después del proyecto

El capítulo extra "Oportunidades no exploradas" propone cómo seguir: puesta en marcha virtual de esta misma estación, pruebas automáticas, datos hacia OPC UA y MQTT, control de versiones con revisión de cambios e IA con disciplina.
