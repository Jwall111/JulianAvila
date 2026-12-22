# L14. S7-PLCSIM V21: instancias, SIM tables y secuencias de prueba

> Módulo M05 · Prerrequisitos: L03, L04 (recomendado L10) · Duración estimada: 3 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

- Arrancar una instancia simulada de la `PLC_Estacion` (CPU 1511-1 PN) en S7-PLCSIM V21, guardarla en un *workspace* y saber qué hace y qué no hace un PLC simulado.
- Estimular entradas y leer salidas con SIM tables (tablas de simulación).
- Convertir casos de prueba en secuencias (Sequences) repetibles y revisar el Activity Log.
- Entregar un plan de pruebas de la estación con al menos 6 casos ejecutables.

## Prerrequisitos

- L03: proyecto `EstacionLlenado` con la `PLC_Estacion` configurada y la tabla de tags `IO_Estacion`.
- L04: lógica de bits de la banda (arranque/paro, stopper).
- Ideal: L10 (máquina de estados de `FB_Station`), porque las secuencias de esta lección recorren los estados `IDLE` → `RELEASE`.

## Por qué importa

En Studio 5000 probablemente probaste tu semáforo "a mano": forzabas un bit, veías la lámpara, y listo. En una integradora eso no alcanza: el cliente pregunta qué pasa si falta la botella, si el sensor se queda pegado o si alguien presiona paro a mitad del llenado. La diferencia entre un programador y un integrador es que el segundo **demuestra** que la máquina se comporta bien en esos casos, y lo puede repetir después de cada cambio.

S7-PLCSIM V21 trae dos herramientas para eso: las SIM tables, para estimular la PLC a mano, y las secuencias, para reproducir un proceso externo de forma automática. Siemens lo describe así: S7-PLCSIM permite depurar y validar programas sin hardware real y usar las herramientas de STEP 7 (tablas de observación, estado del programa, funciones online y de diagnóstico) contra la instancia simulada (S50, cap. 4).

## Qué es S7-PLCSIM V21 (y en qué se diferencia del que ves en Bee)

| Concepto | Qué dice Siemens para V21 | Fuente |
|---|---|---|
| Familias simuladas | S7-1500, S7-1200, **S7-1200 G2**, ET 200SP, ET 200pro, S7-1500R/H, Software Controller | S50, cap. 4 |
| Workspace | Contiene varias instancias y vistas de simulación (SIM views) con SIM tables, eventos y secuencias. Se guarda, se abre y se borra desde la carpeta en el Explorador | S50, 4.1-4.2 |
| Proyectos viejos | Los proyectos de S7-PLCSIM V17 o anteriores **no** se convierten a workspace | S50, 4.2 |
| Instancias estándar | Se pueden encender como máximo **dos** instancias estándar a la vez | S50, 5.2 |
| Tipo de licencia de la instancia | S7-1500, S7-1200 G2, ET 200SP, ET 200pro, S7-1500R/H y Software Controller pueden configurarse como instancia *Standard* o *Advanced*; la S7-1200 clásica solo como *Standard*. En el curso usas siempre *Standard* (D3) | S50, 5.3 |
| Comunicación | Modo "S7-PLCSIM Softbus (internal only)" para simulación local; los modos TCP/IP son solo para instancias Advanced | S50, 5.5 |
| Novedades V21 | Activity Log, pestaña Global Properties, secuencias en formato de tabla, vista Essentials ampliada | S05, S50 |
| Licencia | No necesitas licencias adicionales de PLCSIM si arrancas la simulación con "Online > Simulation" desde STEP 7 | S51, cap. 3 |

Importante para tus libros de apoyo: Bee (cap. 7) trabaja con la interfaz de PLCSIM de V17, organizada en proyectos de simulación. En V21 la interfaz se organiza en workspaces, SIM views y una pestaña Library a la derecha. Los conceptos (tabla de simulación, secuencia, eventos) se mantienen; los botones no. Hegamurl sí graba con PLCSIM V20 y **con una S7-1500** (H09, H10), la misma familia que tu CPU base y con la organización que describe el manual V21, así que sus videos te sirven para ubicarte visualmente.

### Lo que un PLC simulado NO es

Según Siemens (S50, 4.7), un PLC simulado puede comportarse distinto a uno real:

- El tiempo de ciclo y el momento exacto de las acciones no son los de un firmware real, porque PLCSIM corre en Windows. No valides tiempos críticos solo con PLCSIM.
- No simula todos los mensajes del buffer de diagnóstico (por ejemplo, batería o EPROM), aunque sí la mayoría de los errores de programa.
- No simula protección de acceso ni protección contra copia.
- No simula funciones que requieren tarjeta de memoria (data logging, recetas en tarjeta).
- El servidor web solo funciona con instancias Advanced en modo TCP/IP.

Tómalo como regla de integrador: **PLCSIM valida lógica, no tiempos ni hardware.**

> Regla de seguridad del curso: en todo el curso el único destino de descarga es S7-PLCSIM. Descargar a una CPU real en planta requiere un procedimiento de cambio aprobado y la autorización del responsable de la máquina; nunca lo hagas "para probar".

## Arrancar la simulación de la PLC_Estacion

Siemens documenta dos caminos equivalentes en V21:

1. En el árbol del proyecto selecciona `PLC_Estacion` y elige **Online > Simulation > Start** (S53, "Starting the simulation").
2. Botón "Start simulation" de la barra de herramientas, o clic derecho en la PLC > "Start simulation" (S50, 4.1).

En los diálogos de STEP 7 quizá tengas que: elegir la interfaz PG/PC "PLCSIM", aceptar el soporte de simulación, confiar en el dispositivo, presionar "Start search" y luego "Load" y "Finish" (S50, 4.1 y 5.1). Si S7-PLCSIM no estaba abierto, se crea un workspace con el nombre del proyecto TIA; si ya estaba abierto, la instancia se agrega al workspace actual. Ojo: arrancar la simulación dos veces para la misma PLC crea **dos** instancias (S50, nota en 4.2).

### Antes de la primera sesión: control de acceso y registro del entorno

Con tu licencia de STEP 7 Professional no hay un paso de licencia extra para PLCSIM: el manual de instalación V21 indica que no necesitas licencias adicionales de PLCSIM cuando arrancas la simulación con "Online > Simulation" (S51). Lo que sí debes preparar es que PLCSIM pueda **leer y escribir** tags de la CPU. El manual de PLCSIM V21 lo hace depender del firmware (S50, 8.2):

| Firmware de la CPU | Qué configurar en STEP 7 (S50, 8.2) |
|---|---|
| S7-1500 V3.0 o anterior | En "Access control", elegir "Full access (no protection)" o "Read access" |
| **S7-1500 V3.1 o posterior** (tu 1511-1 PN con FW V4.1) | Opción A: desactivar el control de acceso. Opción B: con control de acceso activo, en "Security settings" > "Users and Roles" dar al usuario anónimo (habilitado) acceso completo o solo lectura |

Para el curso basta la opción A **solo en el proyecto de simulación**; en un proyecto que va a planta, el control de acceso lo define la política de seguridad del cliente. Después anota en `ENTORNO.md`: versión de TIA (V21 y su Update), edición de STEP 7 (Professional), versión de PLCSIM, CPU (1511-1 PN) y firmware.

Hegamurl muestra el mismo arranque en V20 con una S7-1500 y advierte que, mientras simulas, la descarga va solo por la interfaz de PLCSIM (H09, 06:45-08:38 y 10:30).

> **Si usas S7-1200 G2:** el procedimiento de arranque es el mismo y la G2 también admite instancia *Standard* (S50, 5.3). La tabla de control de acceso de S50 8.2 no trae una fila para la G2 (lista S7-1500 y S7-1200 clásica hasta V4.7) [no verificado para G2]: si tu SIM table no escribe, revisa ahí primero. El Readme de PLCSIM V21 documenta además una restricción para "Upload as new station" con instancias G2 (1212/1214, V4.1), que exige poner la instancia en modo de comunicación "TCP/IP" (S05); cómo se combina eso con que los modos TCP/IP sean de instancias Advanced (S50, 5.5) no está verificado.

## SIM tables: estimular la máquina a mano

Una SIM table contiene tags, direcciones de E/S y de memoria para monitorear y modificar una instancia simulada; Siemens la describe como "similar" a una tabla de observación de STEP 7 (S50, 6.2.1). Datos clave de V21:

- Se crea en una SIM view desde la pestaña **Library** (clic en "+" junto a "SIM Table"). Hasta 16 SIM tables por SIM view y hasta 8 SIM views por workspace.
- En la pestaña **Properties** se define la vinculación a la instancia (Instance binding), las columnas visibles y la carga de tags: con "Load Selected Tags" cargas de golpe entradas, salidas o memoria.
- La pestaña **Tags** permite agregar tags de PLC y de DB. Limitación: de estructuras anidadas solo agregas hasta el primer nivel.
- Para modificar un valor escribes en la celda "Monitor/Modify State" y presionas Enter; para cambiar varios a la vez usas la columna "Consistent Modify".
- Puedes monitorear hasta 3 SIM tables al mismo tiempo.
- Si el nombre de la PLC aparece en rojo, la tabla perdió su vínculo con la instancia: corrígelo en Properties.
- **Los valores forzados desde STEP 7 mandan sobre PLCSIM** (S50, 6.2.3). Si un valor "no te obedece" en la SIM table, revisa la tabla de forzado (L15).

Diferencia práctica con una tabla de observación (Watch table): la SIM table vive en el simulador y actúa como si fuera el proceso (escribe en las entradas). La tabla de observación vive en el proyecto TIA y sirve igual con una CPU real (L15).

## Secuencias: el proceso externo en una tabla

Una secuencia simula el comportamiento de los dispositivos externos frente a tu programa en ejecución; se guarda con el workspace y se repite cuantas veces quieras (S50, 6.3). Lo que debes saber:

| Elemento | Comportamiento documentado en V21 (S50, 6.3) |
|---|---|
| Creación | SIM view > Library > "+" junto a "Sequence"; en Properties eliges nombre, "Instance Binding" e intervalo por defecto (mínimo 5 ms) |
| Filas | Primera fila: "Start" o "Wait for condition"; filas intermedias: "Set to value" (por defecto), "Wait for condition" o "Control frequency"; última fila: "Stop" |
| Tiempo | "Start" empieza en 00:00:00:000; cada fila siguiente usa 500 ms por defecto |
| Ejecución | Botón play abajo a la derecha. Si la instancia está en STOP o pausada, play la pone en RUN |
| Exclusividad | Solo una secuencia en ejecución por instancia (también H10, 14:15) |
| Edición | Solo se modifica con la secuencia detenida; puedes deshabilitar filas (icono de ojo) y repetir en bucle con un número de iteraciones |
| Advanced | S7-PLCSIM no admite secuencias para instancias Advanced |

Hegamurl crea secuencias en V20 (H10, 03:46-04:44) y recomienda una **secuencia de inicialización** que deje las entradas en un estado conocido antes de cada prueba (H10, 10:28-12:25). Adóptala: es lo que hace repetible una prueba.

### Activity Log

El Activity Log registra en orden cronológico los eventos y cambios de estado mientras usas PLCSIM; se guarda localmente en `%AppData%\Siemens\Automation\PLCSIM VXX\Logs` y por defecto oculta datos del usuario ("Activity Log data sanitization") (S50, 4.3) [fuente única: S50/S05, mismo fabricante]. Úsalo como evidencia de qué hiciste en la sesión de pruebas, no como registro del proceso.

## Ejemplo en PLCSIM

Tres casos de prueba sobre `FB_Station`. Usa los nombres de `convenciones.md`.

**Preparación**

1. Compila `PLC_Estacion` (hardware y software) y arranca la simulación (Online > Simulation > Start). Pon la instancia en RUN.
2. En PLCSIM, en la SIM view por defecto, crea la SIM table `ST_Estacion` y carga las entradas y salidas con "Load Selected Tags".
3. Pon el estado de reposo: `stopPb` = 1 (botón NC sin presionar), `eStopOk` = 1, `capperUp` = 1 (el tapador en reposo está arriba) y `tankLevelRaw` = 13824 (tanque a la mitad, para que L12 permita llenar). **Qué observar:** si olvidas `stopPb` o `eStopOk`, la máquina nunca arranca (es el error NC de L04 visto desde la prueba); si olvidas `capperUp`, `FB_Cylinder` cree que el tapador no regresó y la máquina va a FAULT a los 3 s.

**Caso 1: ciclo normal** (secuencia `SEQ_01_CicloNormal`)

| Fila | Acción | Tag | Parámetro | Intención |
|---|---|---|---|---|
| 1 | Start | — | — | Inicio |
| 2 | Set to value | `autoSel` | 1 | Modo automático |
| 3 | Set to value | `startPb` | 1 | Pulso de marcha |
| 4 | Set to value | `startPb` | 0 | Soltar botón |
| 5 | Set to value | `bottleAtFill` | 1 | Llega botella a B2 |
| 6 | Set to value | `capperUp` 0, `capperDown` 1 | (tras `settleTime` + `fillTime` de la receta) | Cilindro abajo |
| 7 | Set to value | `capperDown` 0, `capperUp` 1 | — | Cilindro arriba otra vez |
| 8 | Set to value | `bottleAtFill` 0, `bottleAtExit` 1 | (más de 2 s después: retardo de arranque de la banda) | Sale la botella |
| 9 | Set to value | `bottleAtExit` | 0 | El operador retira la botella (si se queda más de 10 s, `FB_Conveyor` marca atasco) |
| 10 | Stop | — | — | Fin |

Ajusta el tiempo de cada fila a tu receta. Las filas 6, 7 y 8 cambian dos tags a la vez: hazlo con dos filas "Set to value" seguidas con poco tiempo entre ellas. **Resultado esperado:** en una tabla de observación (L15) ves `FB_Station` recorrer `WAIT_BOTTLE` (10), `POSITION` (20), `FILL` (30), `CAP` (40), `RELEASE` (50) y volver a esperar botella; `fillValveOpen` solo está en 1 durante `FILL`.

**Caso 2: botella faltante.** Igual que el caso 1, pero sin la fila 5. **Esperado:** la estación se queda en `WAIT_BOTTLE` (10) con la banda corriendo y sin falla: en el diseño de L10, esperar botella es operación normal (la supervisión de atasco de L09 vigila la salida B3, no la espera). Si un cliente pidiera una alarma por falta de botellas, sería un requisito nuevo: un tiempo máximo en `WAIT_BOTTLE` que lleve a una advertencia. Anótalo como hallazgo de especificación.

**Caso 3: sensor de nivel congelado.** Fija `tankLevelRaw` a un valor constante con "Set to value" al inicio y no lo cambies durante el llenado. **Esperado:** si `FB_Tank` (L12) supervisa que el nivel baje al abrir la válvula, la máquina debe ir a `FAULT`; si no lo detecta, encontraste un hueco en la especificación, que también es un buen resultado de prueba.

Al terminar, abre el Activity Log y ubica la hora de cada ejecución.

## Práctica

Entregable que hace crecer `EstacionLlenado`:

1. Workspace de PLCSIM guardado con el nombre `EstacionLlenado_pruebas` (Workspace > Save as). Guárdalo con la instancia en STOP o apagada (ver Errores comunes).
2. Secuencia `SEQ_00_Init` que ponga todas las entradas en su estado de reposo: `stopPb` = 1, `eStopOk` = 1, `autoSel` = 1, `capperUp` = 1, `tankLevelRaw` = 13824 y los demás sensores y botones en 0.
3. Al menos 6 secuencias: ciclo normal, botella faltante, nivel congelado, paro a mitad de `FILL`, paro de emergencia (`eStopOk` = 0) durante `CAP`, y reinicio desde `FAULT` con `resetPb`.
4. Archivo `pruebas/plan-pruebas.md` en tu repositorio con la plantilla de abajo, llenada con resultado y fecha. Lo retomas en L22.

## Errores comunes

- **Probar solo el camino feliz.** Los casos de falla son los que el cliente revisa en la prueba de aceptación.
- **Guardar el workspace con la instancia en RUN.** Siemens documenta que la instancia puede no encender al reabrir el workspace si se guardó en RUN con escrituras frecuentes a la tarjeta SD virtual; apaga o pasa a STOP antes de guardar (S50, 8.3).
- **Tags que no aparecen en PLCSIM.** Si quitaste "Accessible from HMI" a un tag, después de descargar no estará disponible en PLCSIM (S50, 8.20).
- **No poder escribir tags desde PLCSIM.** Con S7-1500 FW V3.1 o posterior hay que desactivar el control de acceso o dar permisos al usuario anónimo para que PLCSIM lea y escriba (S50, 8.2). Ver la tabla de arriba.
- **Dejar la PC en suspensión.** La simulación puede detenerse y perderse la comunicación con STEP 7 (S50, 8.29).
- **Confundir PLCSIM con PLCSIM Advanced.** Comunicación con equipos externos reales, servidor web y escalado de tiempo virtual son de instancias Advanced (S50, 5.5 y 5.7; H09, 03:51-04:49).
- **NTP o DHCP en la CPU.** No se puede descargar a una instancia con sincronización NTP activa, ni simular instancias estándar con IP por DHCP (S50, 8.5 y 8.37).
- **Más de una secuencia por instancia.** Solo corre una a la vez (S50, 6.3; H10, 14:15).

## Plantilla: caso de prueba en PLCSIM

| Campo | Contenido |
|---|---|
| ID | P-01 |
| Nombre | Ciclo normal en automático |
| Precondición | `SEQ_00_Init` ejecutada; CPU en RUN; estado `IDLE` |
| Secuencia PLCSIM | `SEQ_01_CicloNormal` |
| Pasos manuales | Ninguno / describir |
| Criterio de aceptación | Estados 10→20→30→40→50→10 sin pasar por 900; `fillValveOpen` = 1 solo en 30 |
| Evidencia | Captura de tabla de observación o Trace (L15), hora en Activity Log |
| Resultado | Pasa / No pasa |
| Observaciones | |

Y una lista rápida antes de cada sesión:

- [ ] Control de acceso de la CPU configurado para PLCSIM (S50, 8.2) y entorno anotado en `ENTORNO.md`
- [ ] Proyecto compilado (hardware y software) y descargado a la instancia correcta
- [ ] Interfaz PG/PC en PLCSIM, sin CPU real conectada
- [ ] Tabla de forzado vacía (L15)
- [ ] `SEQ_00_Init` ejecutada
- [ ] Workspace guardado con la instancia en STOP

## Puntos clave

- S7-PLCSIM V21 simula la S7-1500 (y la S7-1200 G2) como instancia *Standard* y se usa sin licencia adicional si lo arrancas desde STEP 7 (S50, S51). Con FW V3.1 o posterior, ajusta el control de acceso para que PLCSIM lea y escriba.
- La SIM table simula el proceso; la tabla de observación observa el programa. Los forzados de STEP 7 tienen prioridad sobre PLCSIM.
- Una secuencia es un caso de prueba repetible: inicialización + estímulos + criterio de aceptación.
- PLCSIM valida lógica, no tiempos ni hardware.

## Quiz

1. ¿Qué cubre S7-PLCSIM (estándar) que no cubre, y qué necesitarías de S7-PLCSIM Advanced?
2. ¿En qué se diferencia una SIM table de una tabla de observación?
3. Tienes dos secuencias ligadas a la misma instancia. ¿Puedes correrlas en paralelo?
4. En tu SIM table pones `bottleAtFill` = 1 y el valor regresa a 0. Menciona dos causas posibles. ¿Y si la SIM table no deja escribir nada en tu 1511-1 PN con FW V4.1?
5. ¿Qué registra el Activity Log y dónde se guarda?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. PLCSIM estándar simula la CPU, SIM tables, secuencias y eventos, con comunicación local por Softbus. Para comunicarte con redes físicas reales (modos TCP/IP), usar el servidor web o escalar el tiempo virtual necesitas instancias Advanced (S50, 4.7, 5.5, 5.7).
2. La SIM table vive en PLCSIM y actúa sobre la instancia como si fuera el proceso; la tabla de observación vive en el proyecto TIA y funciona igual contra una CPU real. Siemens dice que la SIM table es "similar" a una tabla de observación (S50, 6.2.1).
3. No. Solo una secuencia por instancia a la vez; el botón de inicio se desactiva para las demás (S50, 6.3; H10, 14:15).
4. (a) Hay un forzado activo desde STEP 7, que tiene prioridad sobre PLCSIM; (b) una secuencia en ejecución escribe ese tag. También puede ser que la tabla perdió el vínculo con la instancia (nombre en rojo). Si no deja escribir nada, revisa el control de acceso: con S7-1500 V3.1 o posterior, desactívalo o da acceso completo al usuario anónimo (S50, 8.2).
5. Los eventos y cambios de estado significativos de la sesión de PLCSIM, en orden cronológico; se guarda localmente en `%AppData%\Siemens\Automation\PLCSIM VXX\Logs`, por idioma y fecha (S50, 4.3).

</details>

## Para profundizar

- **Bee**, cap. 7, págs. 213-236 (PLCSIM, tablas, capa de mapeo de entradas, interfaz de simulación). Ojo: describe la interfaz de V17; en V21 cambia la organización (workspaces, SIM views, pestaña Library).
- **Hegamurl**, H09 "PLC Simulation (PLCSIM S7-1500 V20)": 00:59-01:55 (variantes de PLCSIM), 06:45-08:38 (comunicación externa deshabilitada al simular), 15:21-16:17 (SIM tables), 17:15 (guardar workspace). Usa S7-1500, igual que tu CPU base.
- **Hegamurl**, H10 "PLC Simulation Sequences": 03:46-04:44 (crear secuencia), 10:28-12:25 (secuencia de inicialización), 14:15 (una sola secuencia activa).
- **Hegamurl**, H02 (V15, interfaz antigua): 10:15 (cargar tags del proyecto) y 14:59 (secuencias con condición de disparo), solo como referencia histórica.

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| Online > Simulation > Start | Verificado en V21 | S53 (Starting the simulation), S50 4.1 |
| Botón y menú contextual "Start simulation"; diálogos (PLCSIM, Start search, Load, Finish) | Verificado en V21 | S50 4.1, 5.1 |
| Workspace, SIM views, pestañas Library/Properties/Tags, "Load Selected Tags", "Consistent Modify" | Verificado en V21 | S50 4.2, 6.1-6.2 |
| Límites: 2 instancias estándar, 8 SIM views, 16 elementos, 3 SIM tables monitoreadas | Verificado en V21 | S50 5.2, 6.1, 6.2.3 |
| Acciones de secuencia, 500 ms por defecto, mínimo 5 ms, una por instancia | Verificado en V21 | S50 6.3 |
| Activity Log y su ruta | Verificado en V21 [fuente única, oficial] | S50 4.3, S05 |
| Sin licencia adicional de PLCSIM con Online > Simulation | Verificado en V21 [fuente única, oficial] | S51 cap. 3 |
| Tipos de licencia de instancia (Standard/Advanced) por familia, incluida S7-1500 | Verificado en V21 | S50 5.3 |
| Control de acceso para lectura/escritura de PLCSIM en S7-1500 V3.1 o posterior | Verificado en V21 | S50 8.2 |
| Firmware V4.1 de la CPU 1511-1 PN | Ver L16 (hoja de datos, extracto) | S88, S01 |
| Formato exacto del parámetro de "Wait for condition" | No verificado: revisa la ayuda en PLCSIM | — |
| Control de acceso para lectura/escritura en S7-1200 G2 | No verificado para G2 (el manual cubre S7-1500 y S7-1200 clásica) | S50 8.2 |
| Restricción "Upload as new station" con instancia G2 | Verificado en V21 (Readme) | S05 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S50 | Siemens AG | S7-PLCSIM online help, Operating Manual, V21, 11/2025 (A5E46238743-AJ) | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S51 | Siemens AG | Installation, Programming and Operating Manual, TIA Portal V21, 11/2025 (licencias y simulación) | https://cache.industry.siemens.com/dl/files/774/109989774/att_1350725/v1/Install_STEP7_WinCC_V21_enUS.pdf |
| S53 | Siemens AG | STEP 7 V21 Help: Starting the simulation / Testing the user program | https://docs.tia.siemens.cloud/r/en-us/v21/using-online-and-diagnostics-functions/simulating-devices-with-s7-plcsim/starting-the-simulation |
| S05 | Siemens AG | S7-PLCSIM Readme V21 | https://cache.industry.siemens.com/dl/files/163/109997163/att_1348297/v1/Readme_enUS_en-US.pdf |
| S88 | Siemens AG (hoja de datos generada por Siemens, copia de distribuidor) | Datasheet 6ES7511-1AL03-0AB0, CPU 1511-1 PN (FW V4.1); solo extracto del buscador | https://www.mouser.lt/datasheet/3/5917/10/6ES75111AL030AB0_datasheet_en.pdf |
| S01 | Siemens AG | What's new in V21 – SIMATIC STEP 7 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| H10 | Hegamurl | TIA Portal: PLC Simulation Sequences (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=Xw1Wt-HuHis |
| H02 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500), V15 | https://www.youtube.com/watch?v=c6RNn3z00Fs |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), cap. 7 | Libro del alumno |
