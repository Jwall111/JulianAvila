# L17. Primera HMI WinCC Unified conectada a PLCSIM

> Módulo M06 · Prerrequisitos: L08, L14 · Duración estimada: 3-4 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

- Elegir el panel de la estación entre los que cubre tu licencia de WinCC y justificarlo con la documentación de Siemens.
- Agregar `HMI_Estacion` (MTP700 Unified Comfort), conectarla a `PLC_Estacion` y ligar tags HMI al `DB_Hmi`.
- Crear la pantalla principal de operación (estado, marcha/paro, nivel del tanque).
- Simular la HMI junto con S7-PLCSIM y operar la estación desde el navegador.

## Prerrequisitos

- L08: `DB_Hmi` como interfaz con la HMI.
- L14: `PLC_Estacion` (CPU 1511-1 PN) en S7-PLCSIM.
- Revisión de L01: en el Automation License Manager confirma que aparece tu licencia de WinCC Comfort / Unified además de STEP 7 Professional, y que instalaste el componente "SIMATIC WinCC Unified Runtime" (lo pide la simulación, S06).

## Por qué importa

Hasta ahora la máquina solo la operabas tú, desde tablas. El operador no abre TIA Portal: toca una pantalla. En la integradora, la HMI es lo que el cliente ve y juzga en la prueba de aceptación, y también donde se esconden fallas de diseño: botones que se quedan "pegados", datos ligados a marcas sueltas, pantallas que nadie entiende.

Vienes sin experiencia en HMI, así que vamos directo a la arquitectura correcta: **la HMI solo habla con `DB_Hmi`**. Nunca escribe entradas físicas ni marcas sueltas. Es el mismo principio de interfaces limpias de L07 aplicado a la pantalla.

## Qué panel usar (decisión D2)

El manual de instalación de TIA Portal V21 trae la tabla oficial de licencias y dispositivos (S51, cap. 3.2). Extracto:

| Licencia | Unified PC | **Unified Comfort Panels** | Unified Basic Panels | Comfort Panels (clásicos) | Basic Panels (clásicos) |
|---|---|---|---|---|---|
| WinCC Basic | No | No | Sí | No | Sí |
| WinCC Unified Basic ES | No | No | Sí | No | Sí |
| WinCC Comfort | No | **Sí** | Sí | Sí | Sí |
| WinCC Unified Comfort ES | No | **Sí** | Sí | Sí | Sí |

Tu licencia de WinCC Comfort / Unified cubre Unified Comfort Panels y también Comfort Panels clásicos, que usarás en L19A. Unified PC no aparece cubierto en estas filas; no lo necesitas para el curso.

**Panel de referencia del curso: MTP700 Unified Comfort** (7"). Siemens lo documenta en las instrucciones de servicio de los Unified Comfort Panels con los números de artículo **6AV2128-3GB06-0AX1** (con logotipo Siemens; también existe la versión anterior -0AX0) y 6AV2128-3GB36-0AX1 (sin logotipo), configurables con "SIMATIC WinCC Unified V18 software or higher" (S80, edición TIA V19, 11/2023). En el diálogo de agregar dispositivo elige el número de artículo del equipo que tendrías en el tablero; para el curso, 6AV2128-3GB06-0AX1. Qué versión de dispositivo te ofrece el catálogo de tu V21 no se verificó [no verificado en V21]: toma la más reciente que aparezca y anótala en `ENTORNO.md`.

Por qué 7": es un tamaño típico de máquina pequeña, y Siemens indica que el recorte de montaje del MTP700 Unified Comfort es compatible con el del TP700 Comfort (S80), el panel clásico que usarás en L19A. Ese dato importa en planta: cambiar un TP700 Comfort por un MTP700 Unified Comfort no obliga a recortar de nuevo la puerta del tablero (la profundidad del equipo sí puede variar, S80).

> **Alternativa económica: MTP700 Unified Basic** (6AV2123-3GB32-0AW0, S52). También lo cubre tu licencia. Tiene límites de configuración ajustados para su categoría: por ejemplo, 50 scripts JavaScript y 5 objetos de "Controls" por pantalla según el manual V20 (S52) [verificado en V20, pendiente confirmar en V21], y la página V21 de simulación (S06) no lo menciona. Si eliges el Basic, revisa esos límites en L18 y L19.

> Bee (cap. 9) y Hegamurl (H05) usan **Comfort Panels** con WinCC clásico. Los conceptos de conexión, tags y simulación te sirven; los editores y objetos de Unified son distintos. La lección L19A trata Comfort y la practicarás completa con un TP700 Comfort.

## La interfaz: DB_Hmi

`DB_Hmi` (global, acceso optimizado) ya tiene todo lo que la pantalla principal necesita desde L08, L09 y L12. Estos son los tags que liga esta lección:

| Tag en `DB_Hmi` | Tipo | Quién escribe | Uso |
|---|---|---|---|
| `cmd.start` | Bool | HMI pone 1, PLC lo regresa a 0 | Marcha desde pantalla |
| `cmd.stop` | Bool | HMI pone 1, PLC lo regresa a 0 | Paro desde pantalla |
| `cmd.reset` | Bool | HMI pone 1, PLC lo regresa a 0 | Reset de fallas |
| `sts.state` | Int | PLC | Estado de `FB_Station` (L10) |
| `sts.faultActive` | Bool | PLC | Hay una falla activa (L08) |
| `sts.bottleCount` | DInt | PLC | Botellas terminadas, copia de `prodCounter` (L08) |
| `tank.sts.levelLiters` | Real | PLC | Nivel escalado por `FB_Tank` (L12) |

Patrón de comando con borrado en la PLC: la HMI solo pone el bit en 1; la PLC lo lee y lo regresa a 0. Así el bit no se queda pegado aunque se pierda la comunicación a la mitad de un clic. El código de `FB_Station` de L10 ya lo hace, no tienes que agregar nada:

- En la región "Entradas y condiciones globales", los flancos de marcha y reset se toman de `"startPb" OR "DB_Hmi".cmd.start` y `"resetPb" OR "DB_Hmi".cmd.reset`, y el paro se enclava con `NOT "stopPb" OR "DB_Hmi".cmd.stop`.
- Al final del bloque, la región "Estado hacia la HMI y pulsos de comandos" pone `cmd.start`, `cmd.stop` y `cmd.reset` en FALSE.

Lo importante es que el paro físico NC (`stopPb`) siga mandando aunque la HMI falle: entra por la misma condición, sin pasar por la pantalla.

## Conexión, tags y pantalla

1. **Agregar el panel.** En el árbol del proyecto, "Add new device" y en la categoría de HMI busca el MTP700 Unified Comfort por número de artículo (6AV2128-3GB06-0AX1); nómbralo `HMI_Estacion` [ruta no verificada en V21].
2. **Conexión HMI-PLC.** Asigna al panel la IP 192.168.0.10 (plan de IP de `convenciones.md`: `PLC_Estacion` 192.168.0.1, `IO_Estacion` .2, `PLC_Supervisor` .20). En Devices & networks, conecta la interfaz PROFINET del panel a la misma subred que `PLC_Estacion` y crea la conexión HMI entre ambos [ruta no verificada en V21]. Hegamurl lo muestra con un Comfort Panel en V15 (H05, 04:23); la idea es la misma.
3. **Tags HMI.** En el editor **"HMI tags"** crea cada tag, elige la conexión a la PLC en "Connection" y liga el tag de PLC correspondiente de `DB_Hmi` (procedimiento descrito por Siemens en V21 para tags ligados a la PLC, S58). Para la PLC, los tags de `DB_Hmi` deben tener activo "Accessible from HMI"; si no, ni la HMI ni PLCSIM los ven (S50, 8.20).
4. **Pantalla `Main`.** Coloca: un campo de texto o lista de textos con el estado (`sts.state`), botones "Marcha", "Paro" y "Reset", un campo de salida con `tank.sts.levelLiters` y el contador de botellas (`sts.bottleCount`). En cada botón, en "Events", usa **"Click left mouse button"** (nombre de evento verificado en V21, S58) para poner en 1 el tag del comando. La función exacta para escribir un tag desde el evento no se verificó en V21 [ruta no verificada en V21]: búscala en las funciones de sistema del evento o en las plantillas de código "HMIRuntime".
5. **Usuario.** Configura al menos un usuario en el editor de usuarios y roles: la simulación lo exige para entrar al runtime (S06).

## Simulación: HMI + PLCSIM en tu PC

Lo que dice Siemens para WinCC Unified V21 (S06, "Simulating a project (RT Unified)"):

- **Requisitos:** componente "SIMATIC WinCC Unified Runtime" instalado en la PC de ingeniería; proyecto abierto; PLC y HMI compilan sin errores; usuario configurado. Si no instalaste tú TIA Portal o PLCSIM, tu usuario de Windows necesita los grupos PlcSimUsers, RTIL Tracing Users, Siemens TIA Engineer, SIMATIC HMI y SIMATIC HMI VIEWER.
- **Arranque:** menú contextual del HMI "Start simulation", botón de la barra, **Online > Simulation > Start**, o en la vista Portal "Visualization > Simulate device".
- **Orden:** "Inicia siempre la simulación en WinCC y después S7-PLCSIM."
- **Acceso:** si el navegador no se abre, entra a `https://localhost`, elige "WinCC Unified RT" e inicia sesión.
- **Detener:** **Online > Stop runtime/simulation**.
- **Licencia:** sin licencia de runtime aparece una alarma y la simulación corre en modo demo, con un recordatorio cada hora (S06). El manual de instalación agrega que la simulación de WinCC Runtime puede requerir las licencias de runtime correspondientes (S51). Revisa en el Automation License Manager si tu caso queda en modo demo; para aprender, el modo demo basta.

Esta página de Siemens está precisamente bajo "Unified Comfort Panel" y "Unified PC" (S06), así que aplica de forma directa a tu MTP700 Unified Comfort.

**Conflicto entre manuales sobre el orden:** el manual de PLCSIM V21 recomienda arrancar **todas** las simulaciones de PLC antes de la HMI cuando hay varias PLC, y si ves conexiones raras, cerrar y reiniciar la HMI con las PLC simuladas activas (S50, 8.22). Para una sola PLC sigue a S06 (primero WinCC); si la HMI no conecta, aplica el remedio de S50: deja PLCSIM corriendo y reinicia la simulación de la HMI.

Otros detalles del manual de PLCSIM (S50, cap. 8): la HMI simulada debe tener firmware 14.0.0.0 o superior; no se puede simular con niveles de protección por contraseña configurados para la PLC (quítalos durante la simulación); los arreglos en tags HMI pueden mostrarse como "####".

## Ejemplo en PLCSIM

1. Compila `PLC_Estacion` y `HMI_Estacion`.
2. Arranca la simulación de `HMI_Estacion` (Online > Simulation > Start). **Qué observar:** se abre el navegador en `https://localhost` y pide usuario.
3. Arranca la simulación de `PLC_Estacion` y ponla en RUN. Ejecuta `SEQ_00_Init` (L14).
4. Entra con tu usuario. **Resultado esperado:** la pantalla `Main` muestra estado `IDLE` y el nivel del tanque (si la ves en el tamaño del MTP700, es tu primera revisión de legibilidad).
5. Presiona "Marcha" en el navegador. **Qué observar** en una tabla de observación: `"DB_Hmi".cmd.start` dura un ciclo en 1 y regresa a 0; `sts.state` pasa a `WAIT_BOTTLE` (10) y `conveyorRun` = 1 tras el retardo de arranque de 2 s.
6. En la SIM table pon `stopPb` = 0 (paro físico). **Resultado esperado:** la máquina para aunque la HMI no haya hecho nada.
7. Corre `SEQ_01_CicloNormal` y mira el contador de botellas subir en la pantalla.
8. Detén con Online > Stop runtime/simulation.

## Práctica

Entregable: pantalla `Main` de la estación con estado en texto, botones Marcha/Paro/Reset con patrón de borrado en PLC, nivel en litros, contador de botellas y lámparas de marcha/falla; todo ligado a `DB_Hmi`. Agrega al plan de pruebas el caso P-09 "Marcha y paro desde HMI" y una captura de la pantalla simulada en `docs/hmi/main.png`.

## Errores comunes

- **Elegir un panel distinto del que irá en el tablero** (otro tamaño, otro número de artículo o versión): el proyecto compila, pero al cargarlo al equipo real tendrás que cambiar el dispositivo y revisar pantallas. Usa el número de artículo de la lista de materiales.
- **Arrancar las simulaciones en un orden que no conecta.** Usa el de S06 y, si falla, el remedio de S50 8.22.
- **Ligar la HMI a entradas físicas o marcas sueltas.** Todo pasa por `DB_Hmi`.
- **Botones que escriben 1 y nadie regresa a 0.** La PLC limpia el comando.
- **Tags sin "Accessible from HMI".** No aparecen en la HMI ni en PLCSIM (S50, 8.20).
- **No configurar usuario.** No puedes entrar al runtime (S06).
- **Abusar de scripts.** Usa funciones de sistema y lógica en la PLC antes que JavaScript; si eliges el MTP700 Unified Basic alternativo, solo admite 50 scripts (S52).

## Checklist: HMI lista para simular

- [ ] Panel cubierto por la licencia (tabla S51) y número de artículo igual al de la lista de materiales
- [ ] Conexión HMI-PLC en la misma subred
- [ ] Todos los tags HMI apuntan a `DB_Hmi`
- [ ] Comandos con borrado en PLC; paro físico NC independiente de la HMI
- [ ] Usuario configurado
- [ ] Sin protección por contraseña de la PLC durante la simulación
- [ ] PLC y HMI compilan sin errores
- [ ] Simulación: HMI primero, PLCSIM después; si no conecta, reiniciar HMI

## Puntos clave

- Tu licencia de WinCC Comfort / Unified cubre Unified Comfort Panels y Comfort Panels clásicos (S51); el panel del curso es el MTP700 Unified Comfort (S80).
- La HMI solo habla con `DB_Hmi`; la PLC limpia los comandos.
- Simulación Unified: Online > Simulation > Start, `https://localhost`, usuario obligatorio.
- El paro físico nunca depende de la HMI.

## Quiz

1. Según la tabla de S51, ¿qué licencias de WinCC V21 permiten configurar un Unified Comfort Panel, y por qué con WinCC Basic no podrías?
2. ¿En qué orden arrancas la simulación de la HMI Unified y de PLCSIM, y qué haces si no conectan?
3. ¿Qué pasa si simulas sin licencia de runtime Unified?
4. ¿Por qué usar un `DB_Hmi` en lugar de ligar la HMI a las entradas físicas?
5. ¿Por qué la PLC, y no la HMI, regresa a 0 el bit de comando?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. WinCC Comfort y WinCC Unified Comfort ES (en el extracto de la tabla). WinCC Basic solo cubre Unified Basic Panels y Basic Panels clásicos (S51).
2. Según S06: primero la simulación de WinCC y después S7-PLCSIM. Si la comunicación falla, deja PLCSIM corriendo y reinicia la simulación de la HMI, como indica S50 8.22.
3. Aparece una alarma y la simulación corre en modo demo, con recordatorio cada hora (S06).
4. Porque separa la lógica de la pantalla: el programa decide qué hace un comando, las entradas físicas siguen reflejando el proceso, y la HMI se puede cambiar sin tocar el programa. Además, las entradas las sobrescribe la imagen de proceso en cada ciclo (L02).
5. Porque si la comunicación se corta entre "presionar" y "soltar", un bit que depende de la HMI se queda en 1. Si la PLC lo limpia después de leerlo, el comando dura exactamente un ciclo.

</details>

## Para profundizar

- **Bee**, cap. 9, págs. 256-270 (entorno HMI, con Comfort Panel) y cap. 14, págs. 360-369 (conexiones y simulación de una HMI Unified). Escrito para V17.
- **Siemens**, instrucciones de servicio de Unified Comfort Panels (S80): alcance, números de artículo y compatibilidad de montaje con los Comfort Panels.
- **Hegamurl**, H05 "HMI/TP Integration" (Comfort, V15): 04:23 (conexión), 06:22 (tags), 11:18-13:13 (eventos de botón), 17:15 (campo E/S), 22:15-26:21 (simulación con PLCSIM). En Unified cambian los editores y los nombres de eventos.

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| Tabla de licencias y dispositivos (WinCC Comfort / Unified Comfort ES → Unified Comfort Panels) | Verificado en V21 | S51 |
| MTP700 Unified Comfort: 6AV2128-3GB06-0AX1 / -0AX0 / 3GB36-0AX1, WinCC Unified V18 o superior | Verificado en manual de servicio TIA V19 (11/2023), no en catálogo V21 | S80 |
| Recorte de montaje MTP700 Unified Comfort compatible con TP700 Comfort | Verificado (manual TIA V19) | S80 |
| Versión de dispositivo del MTP700 Unified Comfort que ofrece el catálogo V21 | No verificado | — |
| Requisitos, arranque, orden, `https://localhost`, detención y modo demo de la simulación Unified (Unified Comfort Panel y Unified PC) | Verificado en V21 [fuente única, oficial] | S06 |
| MTP700 Unified Basic (alternativa): artículo y límites | [verificado en V20, pendiente confirmar en V21] | S52 |
| Orden recomendado por PLCSIM con varias PLC | Verificado en V21; conflicto con S06 documentado | S50 8.22 |
| Editor "HMI tags" y campo "Connection" | Verificado en V21 | S58 |
| Evento "Click left mouse button" | Verificado en V21 | S58 |
| Add new device > MTP700 Unified Comfort; conexión en Devices & networks; función para escribir tag desde evento | [ruta no verificada en V21] | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S51 | Siemens AG | Installation, Programming and Operating Manual, TIA Portal V21 (cap. 3, licencias) | https://cache.industry.siemens.com/dl/files/774/109989774/att_1350725/v1/Install_STEP7_WinCC_V21_enUS.pdf |
| S80 | Siemens AG | SIMATIC HMI Unified Comfort Panels, Operating Instructions, TIA V19 (11/2023), A5E46641217-AE (alcance y números de artículo; compatibilidad de montaje) | https://cache.industry.siemens.com/dl/files/164/109826164/att_1161674/v1/HWUnifiedComfortPanelsenUS_en-US.pdf |
| S52 | Siemens AG | Bediengeräte Unified Basic Panels, Betriebsanleitung TIA V20 (12/2024), A5E52645531-AC (solo para la alternativa Unified Basic) | https://cache.industry.siemens.com/dl/files/042/109977042/att_1309016/v1/HWUnifiedBasicPanelsdeDE_de-DE.pdf |
| S06 | Siemens AG | Simulating a project (RT Unified), WinCC Unified V21 | https://docs.tia.siemens.cloud/r/en-us/v21/simulate-runtime-rt-unified/simulating-unified-pc-rt-unified/simulating-a-project-rt-unified |
| S50 | Siemens AG | S7-PLCSIM online help V21 (cap. 8) | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S58 | Siemens AG | WinCC Unified V21: Configuring screens (faceplates, Using a PLC user data type; Example: Configure the system function "Screen change") | https://docs.tia.siemens.cloud/r/en-us/v21/configuring-screens-rt-unified/configuring-faceplates-rt-unified/editing-faceplates-rt-unified/configuring-tags-in-the-faceplate-type-rt-unified/using-user-data-types-rt-unified/using-a-plc-user-data-type-rt-unified ; https://docs.tia.siemens.cloud/r/en-us/v21/configuring-screens-rt-unified/triggering-events-rt-unified/example-configure-the-system-function-screen-change-rt-unified |
| H05 | Hegamurl | TIA Portal: HMI/TP Integration | https://www.youtube.com/watch?v=cUN7lic-1hE |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), caps. 9 y 14 | Libro del alumno |
