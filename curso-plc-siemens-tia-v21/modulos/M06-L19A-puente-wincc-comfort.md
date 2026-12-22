# L19A. Puente a WinCC Comfort: mantener y modificar Comfort Panels en planta

> Módulo M06 · Prerrequisitos: L17, L18, L19 · Duración estimada: 3 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

> **Licencia.** Según la tabla oficial de TIA Portal V21, la licencia **WinCC Comfort** (y también WinCC Unified Comfort ES) permite configurar Comfort Panels clásicos además de Unified Comfort Panels (S51). Con tu licencia de WinCC Comfort / Unified esta lección se practica **completa con un Comfort Panel real del catálogo: el TP700 Comfort**.

## Objetivo

Al terminar esta lección podrás:

- Reconocer en un proyecto de planta un Comfort Panel y ubicar sus pantallas, tags, alarmas, faceplates y scripts.
- Explicar las diferencias prácticas entre WinCC clásico (Comfort/Basic Panels) y WinCC Unified.
- Conectar un TP700 Comfort a `PLC_Estacion` (CPU 1511-1 PN) en PLCSIM y reproducir la pantalla `Main` de L17 y una alarma de L19.
- Decidir, con una tabla, cuándo conviene mantener un Comfort Panel y cuándo proponer la migración a Unified.

## Prerrequisitos

- L17: pantalla `Main` en Unified ligada a `DB_Hmi`.
- L18: faceplates y navegación; L19: catálogo de alarmas.
- L14: `PLC_Estacion` simulando en PLCSIM.

## Por qué importa

Tu curso usa Unified porque es la línea hacia donde Siemens empuja (S01, S02). Pero en las plantas de México vas a encontrar muchísimos Comfort Panels (KTP/TP de generaciones anteriores) funcionando, y tu primer trabajo de integradora probablemente sea "agrégale una pantalla a la HMI existente" o "cambia este texto de alarma", no un proyecto nuevo. Además, el libro de Bee (caps. 9-12) y los videos de Hegamurl (H05, H06, H26) están hechos con Comfort: entender esa tecnología te permite aprovecharlos.

El criterio de integrador aquí es doble: no romper lo que funciona en el cliente y saber cuándo proponer modernizar.

## Lo que existe en V21 para WinCC clásico

- El Readme de los Updates de V21 lista como productos válidos WinCC Basic/Comfort/Advanced/Professional V21 junto con WinCC Unified Comfort/PC V21 (S03): **la línea clásica sigue en V21**.
- La ayuda V21 mantiene secciones propias para la línea clásica, con títulos como "Working with alarms (Basic Panels, Panels, Comfort Panels, RT Advanced, RT Professional)" y "Creating screens (Basic Panels, Panels, Comfort Panels, RT Advanced, RT Professional)" (S54). Es decir, **Basic Panels y Comfort Panels comparten la misma familia de editores clásicos**; lo que cambia es el alcance de funciones por equipo.
- La licencia WinCC Comfort V21 también es válida para WinCC Basic/Comfort desde V11 y para WinCC Unified Basic/Comfort de varias versiones (S51). Para ti significa que puedes abrir, editar y compilar proyectos Comfort de clientes, siempre que la versión de TIA del proyecto lo permita (ver abajo).

## Comfort (clásico) frente a Unified: tabla de diferencias

| Aspecto | Comfort Panel (WinCC clásico) | Unified (curso) | Fuente / estado |
|---|---|---|---|
| Licencia de ingeniería | WinCC Comfort o superior | Unified Comfort: WinCC Comfort o Unified Comfort ES (tu caso cubre ambos) | S51, verificado V21 |
| Equipo de 7" de referencia | TP700 Comfort, 6AV2124-0GC01-0AX0 | MTP700 Unified Comfort, 6AV2128-3GB06-0AX1 | S81, S80 |
| Montaje | — | El recorte de montaje del MTP700 Unified Comfort es compatible con el del TP700 Comfort; la profundidad puede variar | S80 |
| Runtime y acceso | Runtime clásico del panel | Runtime web; en simulación se abre en el navegador (`https://localhost`) | S06 verificado V21; runtime clásico según Bee cap. 9 |
| Scripts | VBScript (en los equipos que lo soportan) | JavaScript | Unified: S58; VBScript: Bee cap. 10 [no verificado en V21] |
| Faceplates | Faceplates clásicos en librería | Tipos de faceplate versionados en la librería de proyecto, interfaz de tags/propiedades/eventos, pop-ups por script | Unified: S58; clásico: Bee cap. 11 |
| Alarmas | Alarmas discretas y analógicas, clases clásicas | Discretas/analógicas, clases predefinidas Unified, alarm indicator/line | Unified: S57; clásico: H06 y Bee cap. 12 |
| Simulación | Simulación de runtime del panel en la PC junto con PLCSIM | Simulación Unified (WinCC primero, luego PLCSIM) en el navegador | S82 (V14 SP1); H05 22:15-26:21 (V15); S06 |
| Datos de receta | Recetas (clásico) | Parameter sets | Unified: S52 (V20, Unified Basic); clásico según Bee [no verificado en V21] |
| Alarmas desde una S7-1500 | Fuera del alcance de esta lección [no verificado para Comfort en V21] | `Program_Alarm` con gestión central y actualización automática (L19) | S85, S86 |
| Proyectos y objetos | No se cargan tal cual en un panel Unified | — | Ver migración |

Regla práctica: **los conceptos se transfieren** (DB de interfaz, faceplate como objeto estándar, catálogo de alarmas, simulación con PLCSIM); **los editores, objetos y scripts no**.

## Abrir un proyecto Comfort de planta sin romper nada

1. **Nunca trabajes sobre el original del cliente.** Recupera el .zap en una carpeta aparte (L01).
2. **Anota la versión de TIA Portal del proyecto.** V21 solo actualiza proyectos V14 o superiores (S01). Actualizar un proyecto a V21 lo deja en V21: si la planta usa una versión anterior, ya no podrán abrirlo. Antes de actualizar, acuerda con el cliente qué versión se queda.
3. **Revisa licencias, las tuyas y las del cliente.** Tu WinCC Comfort cubre Comfort Panels (S51); pero si el proyecto del cliente incluye un equipo de otra categoría (por ejemplo, un PC con WinCC Runtime Advanced o Professional), comprueba en la tabla de S51 si tu licencia lo cubre antes de prometer el cambio.
4. **Lee en este orden:** conexiones HMI-PLC → tags HMI (a qué DB o marcas apuntan) → pantalla de inicio y navegación → alarmas (clases y textos) → faceplates de la librería → scripts. Es el mismo orden en que construiste L17-L19.
5. **Haz una lista de riesgos:** tags ligados a marcas sueltas o a entradas físicas, botones que escriben 1 sin regresarlo a 0, scripts que escriben al proceso, textos de alarma inútiles. Son los errores comunes de L17-L19, ahora como checklist de auditoría.

## Migración Comfort → Unified: lo que documenta Siemens

Lo que se pudo confirmar, con sus límites:

- Siemens publica una guía de transición "de WinCC Comfort a WinCC Unified" para Comfort Panels y Unified Comfort Panels, ID 109768002, versión V4.0 (06/2023), en alemán (S59). **Su contenido no se leyó**: el enlace del PDF devolvió "410 Gone" al descargarlo; solo se vieron sus metadatos en el buscador [no verificado: contenido].
- Siemens ofrece el add-in **Data2Unified**, que según la descripción de su manual usa la interfaz Openness de TIA Portal para extraer el contenido de los dispositivos origen y recrearlo en el dispositivo Unified, y que está en desarrollo continuo para cubrir más elementos (S59). **El manual no se leyó** (la descarga falló), y un foro de Siemens indica que no hace todo el trabajo automáticamente [fuente única, foro] [no verificado].

Conclusión honesta: **la migración no es "cambiar de dispositivo y listo"**. Planéala como un proyecto: inventario de pantallas, tags, alarmas, faceplates y scripts; qué se convierte con herramienta y qué se rehace; pruebas completas en PLCSIM como en L22. Si te toca, lee primero la versión vigente de la guía 109768002 en Siemens Industry Online Support.

## Ejemplo en PLCSIM

Usas un **TP700 Comfort** (7" Touch Panel, artículo **6AV2124-0GC01-0AX0**, según las instrucciones de servicio de Comfort Panels de Siemens, S81), el panel clásico del mismo tamaño que tu MTP700 Unified Comfort y con recorte de montaje compatible (S80). Así comparas tecnologías con el mismo formato de pantalla.

1. **Copia de trabajo.** Duplica `EstacionLlenado` como `EstacionLlenado_clasico` para no mezclar paneles.
2. **Agrega el panel** `HMI_Clasico`: en "Add new device", categoría HMI, busca el TP700 Comfort por número de artículo (6AV2124-0GC01-0AX0) y elige la versión de dispositivo más reciente que ofrezca tu catálogo V21 [ruta y versión no verificadas en V21]. Conéctalo a `PLC_Estacion` en la misma subred PROFINET (por ejemplo 192.168.0.11, para no chocar con el .10 de `HMI_Estacion`). Hegamurl muestra cómo agregar y conectar un Comfort Panel en V15 (H05, 01:29 y 04:23).
3. **Tags.** Crea los tags HMI ligados a `DB_Hmi`: `cmd.start`, `cmd.stop`, `cmd.reset`, `sts.state`, `sts.bottleCount` y el nivel `tank.sts.levelLiters` (H05, 06:22 y 20:13).
4. **Pantalla `Main` equivalente a L17.** Botones con evento para poner en 1 el comando (H05, 11:18-13:13), campo de salida del nivel (H05, 17:15) y estado como texto. **Qué observar:** en el editor clásico los nombres de eventos y funciones de sistema no son los de Unified; anota las diferencias.
5. **Alarmas.** Una alarma discreta A01 (atasco) sobre `alarms.word1` bit 0, como en L19 (H06, 03:27-04:26), y una analógica W01 de nivel bajo (H06, 13:18-16:24). **Qué observar:** dónde se elige la clase (H06, 06:30) y cómo se acusa (H06, 12:23) frente a Unified.
6. **Simula.** Una nota de aplicación de Siemens (escrita para WinCC V14 SP1) describe el flujo con PLCSIM: arrancar la simulación de la PLC con el botón de simulación de la barra (STEP 7 avisa que se desactivan las demás interfaces online), cargar el programa con la interfaz PG/PC "PLCSIM" y después seleccionar el HMI y arrancar su simulación con el mismo botón; el panel se opera con el mouse (S82). Hegamurl lo muestra con un Comfort Panel en V15 (H05, 22:15-26:21). Observa que este orden (PLC primero) es el contrario al que pide S06 para Unified (WinCC primero): sigue cada uno para su tecnología.
7. **Licencia de la simulación.** S82 (V14 SP1) dice que la simulación de Basic Panels, Comfort Panels y PC Runtime no requiere licencia; el manual de instalación V21 dice que la simulación de WinCC Runtime puede requerir las licencias de runtime y que sin licencia válida puedes activarla por una hora (S51). Son fuentes de versiones distintas [conflicto no resuelto]: anota en `ENTORNO.md` qué mensaje de licencia te muestra tu V21, si alguno.
8. **Resultado esperado:** "Marcha" en el TP700 Comfort mueve `FB_Station` a `WAIT_BOTTLE` exactamente igual que el MTP700 Unified Comfort, porque los dos hablan con el mismo `DB_Hmi`. Provoca el atasco como en L19 (deja `bottleAtExit` en 1 más de 10 s con la banda en marcha) y acusa A01 en el panel clásico.
9. **Conclusión del experimento:** cambiaste de tecnología de HMI sin tocar una línea de PLC. Esa es la ganancia de la interfaz `DB_Hmi`.

> Si usas el MTP700 Unified Basic como `HMI_Estacion`: la comparación sigue siendo válida; la contraparte clásica económica sería un Basic Panel, que tu licencia también cubre (S51).

## Práctica

1. `docs/hmi/comparativo-clasico-unified.md`: tu propia tabla de diferencias con lo que viste en el ejemplo (eventos, funciones de sistema, alarmas, simulación), con capturas de ambos paneles.
2. Checklist de auditoría de un proyecto Comfort de planta (la de abajo) aplicada a tu `HMI_Clasico` (TP700 Comfort).
3. Una página `docs/hmi/propuesta-migracion.md` con la tabla de decisión llenada para un caso hipotético: TP700 Comfort de 2016 en una línea de llenado que el cliente quiere ampliar, con la opción de reemplazarlo por un MTP700 Unified Comfort en el mismo recorte (S80).

## Errores comunes

- **Actualizar el proyecto del cliente a V21 sin acordarlo**: la planta ya no podrá abrirlo con su versión (S01: V21 actualiza desde V14).
- **Trabajar sobre el original** en lugar de una copia recuperada del .zap.
- **Suponer que cualquier equipo del proyecto del cliente está cubierto por tu licencia.** WinCC Comfort cubre Comfort y Unified Comfort Panels; revisa la tabla de S51 para otros equipos.
- **Arrancar la simulación clásica en el orden de Unified sin pensar.** La nota de Siemens para Comfort arranca primero la PLC (S82); la de Unified, primero WinCC (S06).
- **Prometer una migración automática.** Siemens documenta herramienta y guía, pero la conversión no es completa [ver S59].
- **Copiar scripts VBScript a Unified.** Unified usa JavaScript; se reescriben.
- **Cambiar tags de la HMI sin revisar la PLC**: un tag HMI renombrado o ligado a otra marca puede dejar un botón "muerto".

## Tabla de decisión: mantener Comfort o migrar a Unified

| Pregunta | Si la respuesta es sí | Inclina hacia |
|---|---|---|
| ¿El cambio es pequeño (textos, una pantalla, un tag)? | Mantener y documentar | Mantener |
| ¿El cliente tiene la licencia y la versión de TIA del proyecto, y no quiere actualizar? | Trabajar en su versión | Mantener |
| ¿El panel o su software tienen fin de soporte, o faltan refacciones? | Planear modernización | Migrar |
| ¿Existe un equipo Unified que entra en el mismo recorte del tablero (p. ej. TP700 Comfort → MTP700 Unified Comfort)? | La obra mecánica es menor | Migrar |
| ¿Se requieren funciones que solo da Unified (acceso web, JavaScript, faceplates versionados con UDT, parameter sets)? | Evaluar migración | Migrar |
| ¿La ampliación duplica pantallas y alarmas existentes? | Momento natural para rehacer con estándar | Migrar |
| ¿No hay tiempo de pruebas completas antes del arranque? | No migrar a ciegas | Mantener ahora, migrar después |

Checklist de auditoría de un proyecto Comfort de planta:

- [ ] Versión de TIA del proyecto y del cliente anotadas
- [ ] Copia de trabajo recuperada del .zap
- [ ] Licencias necesarias identificadas
- [ ] Tags HMI: ¿apuntan a DB de interfaz o a marcas/entradas?
- [ ] Botones: ¿quién regresa los comandos a 0?
- [ ] Alarmas: ¿textos útiles, clases correctas, bits únicos?
- [ ] Scripts: ¿escriben al proceso? ¿están documentados?
- [ ] Faceplates: ¿tipos en librería o copias sueltas?

## Puntos clave

- Para editar Comfort Panels necesitas WinCC Comfort o superior (S51); tu licencia lo cubre y practicas con un TP700 Comfort (S81).
- Comfort y Unified Comfort se simulan con PLCSIM, pero con flujos distintos (S82 y S06).
- Lo que se transfiere es la arquitectura (`DB_Hmi`, objetos estándar, catálogo de alarmas), no los objetos ni los scripts.
- Migrar a Unified es un proyecto con inventario y pruebas, no un clic.

## Quiz

1. ¿Qué licencias de WinCC V21 permiten configurar un Comfort Panel, y cuál es tu situación?
2. ¿Por qué no debes actualizar a V21 el proyecto Comfort del cliente sin acordarlo?
3. Menciona tres diferencias entre WinCC clásico y Unified que afectan al trabajo diario.
4. ¿Por qué el TP700 Comfort de tu práctica pudo operar la misma máquina sin cambiar la PLC?
5. Da dos señales de que conviene proponer migrar a Unified y una de que conviene mantener el Comfort Panel.
6. ¿En qué orden arrancaste la simulación del TP700 Comfort y PLCSIM, y en qué se diferencia del orden para Unified?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. WinCC Comfort, WinCC Advanced, WinCC Professional y WinCC Unified Comfort ES / Unified PC ES (según la tabla de S51). Tu licencia de WinCC Comfort / Unified lo cubre; WinCC Basic no (solo Basic Panels clásicos y Unified Basic Panels).
2. Porque el proyecto queda en V21 y la planta ya no lo podrá abrir con su versión anterior; además V21 solo actualiza proyectos V14 o superiores (S01). Se acuerda la versión antes y se trabaja sobre una copia.
3. Por ejemplo: scripts (VBScript en clásico frente a JavaScript en Unified), runtime (clásico frente a runtime web con acceso por navegador), faceplates (versionados con interfaz de tags/propiedades/eventos en Unified), clases y objetos de alarma distintos, recetas frente a parameter sets.
4. Porque ambas HMI solo leen y escriben `DB_Hmi`; la lógica vive en la PLC y la interfaz es la misma.
5. Migrar: fin de soporte o falta de refacciones del panel; ampliación grande que duplica pantallas y alarmas; necesidad de funciones de Unified; existe un equipo Unified para el mismo recorte. Mantener: cambio pequeño, o no hay tiempo para pruebas completas antes del arranque.
6. Según la nota de Siemens para Comfort (V14 SP1), primero la PLC en PLCSIM (cargando con la interfaz "PLCSIM") y después la simulación del HMI (S82). Para Unified V21, Siemens pide primero la simulación de WinCC y después PLCSIM (S06).

</details>

## Para profundizar

- **Siemens**, nota de aplicación 109748099 (S82): simulación de HMI con PLCSIM, escrita para V14 SP1 pero con el flujo que sigues hoy con el TP700 Comfort.
- **Bee**, cap. 9, págs. 256-270 (entorno HMI con Comfort Panel), cap. 10, págs. 272-290 (propiedades, eventos, scripts), cap. 11, págs. 292-304 (faceplates), cap. 12, págs. 306-330 (navegación y alarmas). Todo en V17 y WinCC clásico: aquí es lectura directa, no solo de apoyo.
- **Hegamurl**, H05 "HMI/TP Integration" (Comfort, V15): 01:29 (agregar Comfort Panel), 04:23 (conexión), 06:22 (tags), 11:18-13:13 (eventos de botón), 14:14 (switch), 17:15 (campo E/S), 20:13 (tags HMI), 22:15-26:21 (simulación con PLCSIM).
- **Hegamurl**, H06 "HMI Easy Alarms" (Comfort, V15): 03:27-04:26, 06:30, 07:26, 12:23, 13:18-16:24.
- **Hegamurl**, H26 "HMI Faceplates Part 3 - UDT implementation" (02:13 crear la UDT (start, stop, nivel de apertura); 05:53 llevar la UDT a la librería del proyecto para que la HMI la vea; 07:19 elegir la UDT en la interfaz del faceplate; 12:27 liberar versión y ligar cada instancia a su válvula).

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| WinCC Comfort / Unified Comfort ES cubren Comfort Panels y Unified Comfort Panels | Verificado en V21 | S51 |
| TP700 Comfort = 6AV2124-0GC01-0AX0 | Verificado (instrucciones de servicio 07/2022) | S81 |
| Recorte de montaje MTP700 Unified Comfort compatible con TP700 Comfort | Verificado (manual TIA V19) | S80 |
| Flujo de simulación Comfort + PLCSIM (PLC primero, interfaz PLCSIM, botón de simulación) | Verificado en V14 SP1, no en V21 | S82 |
| Licencia de la simulación de Comfort Panel en V21 | Conflicto: S82 (V14 SP1) sin licencia; S51 (V21) puede requerir licencia de runtime | S82, S51 |
| Línea clásica (WinCC Basic/Comfort/Advanced/Professional) vigente en V21 | Verificado en V21 | S03 |
| Secciones de ayuda V21 compartidas por Basic Panels y Comfort Panels | Verificado (títulos de sección V21) | S54 |
| V21 actualiza proyectos desde V14 | Verificado en V21 [fuente única, oficial] | S01 |
| VBScript en Comfort; recetas en clásico | No verificado en V21 (Bee, V17) | B01 |
| Guía de transición Comfort → Unified (109768002) | Solo metadatos; contenido no leído | S59 |
| Data2Unified vía Openness | Solo descripción del buscador; manual no leído | S59 |
| Agregar el TP700 Comfort y su versión de dispositivo en el catálogo V21; conexión y editores del panel clásico en V21 | [ruta no verificada en V21] (H05 en V15) | H05 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S51 | Siemens AG | Installation, Programming and Operating Manual, TIA Portal V21 (cap. 3, licencias) | https://cache.industry.siemens.com/dl/files/774/109989774/att_1350725/v1/Install_STEP7_WinCC_V21_enUS.pdf |
| S03 | Siemens AG | Liesmich TIA Portal Updates (V21) | https://docs.tia.siemens.cloud/r/de-de/v21-updates/liesmich-tia-portal-updates |
| S54 | Siemens AG | WinCC V21 Help: Working with alarms / Creating screens (Basic Panels, Panels, Comfort Panels, RT Advanced, RT Professional) | https://docs.tia.siemens.cloud/r/en-us/v21/working-with-alarms-basic-panels-panels-comfort-panels-rt-advanced-rt-professional |
| S59 | Siemens AG | Recursos de transición Comfort → Unified: Leitfaden zum Umstieg von WinCC Comfort auf WinCC Unified V4.0 (06/2023, ID 109768002) y Data2Unified Manual V1.1 (ID 109770510) | https://support.industry.siemens.com/cs/ww/en/view/109768002 ; https://cache.industry.siemens.com/dl/files/510/109770510/att_1026678/v1/109770510_Data2Unified_Manual_DOC_V11_en.pdf |
| S01 | Siemens AG | What's new in V21 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21 |
| S02 | Siemens AG | What's new in TIA Portal V21.1 | https://docs.tia.siemens.cloud/r/en-us/v21.1/what-s-new-in-tia-portal?contentId=XTbdzoW~ePq2u~BZAEtfvg |
| S06 | Siemens AG | Simulating a project (RT Unified), V21 | https://docs.tia.siemens.cloud/r/en-us/v21/simulate-runtime-rt-unified/simulating-unified-pc-rt-unified/simulating-a-project-rt-unified |
| S80 | Siemens AG | SIMATIC HMI Unified Comfort Panels, Operating Instructions, TIA V19 (11/2023), A5E46641217-AE | https://cache.industry.siemens.com/dl/files/164/109826164/att_1161674/v1/HWUnifiedComfortPanelsenUS_en-US.pdf |
| S81 | Siemens AG | SIMATIC HMI Comfort Panels, Operating Instructions, 07/2022, A5E36770603-AE | https://cache.industry.siemens.com/dl/files/233/49313233/att_904646/v1/HWComfortPanelsenUS_en-US.pdf |
| S82 | Siemens AG (SIOS 109748099) | Simulating HMI projects in connection with SIMATIC controllers and PLCSIM, V1.0 (01/2018), WinCC V14 SP1 | https://cache.industry.siemens.com/dl/files/099/109748099/att_937958/v2/109748099_HMI_PLCSIM_DOC_en.pdf |
| S85, S86 | Siemens AG | WinCC Unified V21: alarmas de PLC; STEP 7 V21: Creating program alarms (S7-1500) | Ver L19 |
| S57, S58 | Siemens AG | WinCC Unified V21 alarmas, faceplates, cambio de pantalla | Ver L17-L19 |
| H05 | Hegamurl | TIA Portal: HMI/TP Integration | https://www.youtube.com/watch?v=cUN7lic-1hE |
| H06 | Hegamurl | TIA Portal: HMI Easy Alarms | https://www.youtube.com/watch?v=nMGtGfOX_2U |
| H26 | Hegamurl | TIA Portal: HMI Faceplates Part 3 - UDT implementation | https://www.youtube.com/watch?v=vxVSMVLh2Mw |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), caps. 9-12 | Libro del alumno |
