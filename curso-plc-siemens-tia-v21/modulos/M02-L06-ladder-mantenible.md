# L06. Ladder mantenible: nombres, comentarios, referencias cruzadas y accesos solapados

> Módulo M02 · Prerrequisitos: L04, L05 · Duración estimada: 3 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Aplicar las reglas de nombres y comentarios de la guía de estilo de Siemens, y documentar las excepciones que decida el proyecto.
2. Encontrar en minutos todos los lugares donde se lee o escribe un tag, con la lista de referencias cruzadas de V21.
3. Detectar un acceso solapado (overlapping access), la causa típica de una salida que "se apaga sola".
4. Revisar tu programa con una lista de verificación de mantenibilidad antes de entregarlo.

## Prerrequisitos

- L04 y L05: `FB_Station` con marcha/paro, atasco, temporizadores y contador como multiinstancias.

## Por qué importa

Tu programa lo va a leer, a las 3 de la mañana y con la línea parada, un técnico de mantenimiento que no lo escribió. Hans Schrynemakers lo resume en criterios para programas fáciles de diagnosticar: lógica modular, poco anidamiento, datos agrupados en estructuras, nombres cortos y claros, escrituras fáciles de rastrear con referencias cruzadas, buena documentación y nada de lógica muerta (K04). Tú vienes de mantenimiento: sabes lo que es abrir un programa sin títulos ni comentarios. En una integradora, un programa así no pasa la revisión aunque funcione.

## Nombres: las reglas de Siemens y las del proyecto

La Programming Styleguide de Siemens distingue **reglas** (obligatorias) y **recomendaciones** (S10). Las que más pesan en Ladder:

| Regla o recomendación (S10) | Tipo | En la estación |
|---|---|---|
| Identificadores en inglés (EE. UU.) que reflejen significado y propósito | Regla | `bottleAtFill`, no `sensor2` ni `botellaLlenado` |
| camelCase: inicial minúscula, cada palabra nueva con mayúscula, sin separadores | Regla | `stopperExtend` |
| No usar dos identificadores que solo difieran en mayúsculas | Regla | No conviven `jamTimer` y `JamTimer` |
| Sin caracteres especiales ni espacios (á, ñ, ü) | Regla | `tankLevelRaw`, nunca `nivelTanqueAño` |
| Máximo 24 caracteres | Recomendación | `bottleAtInfeed` (14) |
| Abreviaturas estándar: Min, Max, Act, Prev, Pos, Ris (flanco de subida), Fal (de bajada), Old, Sim | Recomendación | `levelMax`, `posAct` |
| Nombres de bloque empiezan con mayúscula | Regla | `FB_Station`, `Main` |
| Prefijo `inst` para instancias; `stat` para Static; `temp` para Temp | Regla | `instJamTimer`, `statJam` |
| Constantes en MAYÚSCULAS con guion bajo | Regla | `FILL`, `MAX_BOTTLES` |
| Tablas de tags y de observación en PascalCase | Regla | `IoEstacion` según S10 |

Dos decisiones del curso se apartan de la guía, y la propia guía dice qué hacer en ese caso: **cada desviación se documenta**, y en proyectos de cliente mandan las reglas del cliente, también documentadas (S10, regla "documenting rule violations"):

1. Los bloques llevan prefijo de tipo con guion bajo (`FB_Station`, `FC_ScaleAnalog`, `DB_Hmi`), una convención muy usada para leer el tipo en el árbol del proyecto; S10 recomienda no usar separadores.
2. La tabla de tags se llama `IO_Estacion` (no `IoEstacion`), para que coincida con la lista de E/S del tablero.

Anota ambas en el comentario de `FB_Station` y en el README del portafolio (L23). Eso es lo que hace un integrador: no "romper" la guía en silencio, sino decidir y dejarlo escrito.

Del lado de Rockwell: K02 señala que en Studio 5000 los nombres de rutinas solo deben ser únicos dentro de su programa, mientras que en TIA Portal los nombres de OB, FB, FC y DB son únicos en todo el proyecto [fuente única]. Si traes la costumbre de repetir nombres como "Logic" en varios programas, aquí chocará.

## Comentarios que sirven

La guía de programación de Siemens enumera los niveles de comentario en LAD: comentario de bloque, título de red, comentario de red y comentarios en instrucciones; y recomienda usarlos porque el **título de red se sigue viendo aunque la red esté contraída** (S09, cap. 2.10). La guía de estilo pide además un encabezado en el comentario de cada bloque con: biblioteca, PLC probado con versión de firmware, versión de TIA Portal y restricciones de uso (S10).

| Nivel | Mal | Bien |
|---|---|---|
| Título de red | "Red 4" | "Supervisión de atasco en B2" |
| Comentario de red | "TON de 10 s" (repite la instrucción) | "Si B2 sigue ocupado 10 s con la banda en marcha, la botella está atorada: se enclava `statJam` y se para la banda" |
| Comentario de tag | "Entrada 0.1" | "S2 Botón de paro, NC: 1 = no presionado" |
| Encabezado de bloque | (vacío) | "Estación de llenado; probado en CPU 1511-1 PN FW V4.1 (PLCSIM); TIA Portal V21; llamar solo desde `Main`" |

Regla práctica: el comentario explica el **porqué** y la consecuencia en la máquina; la instrucción ya dice el **qué**. Hegamurl muestra dónde se escribe el título de red en H01 (10:25).

## Referencias cruzadas en V21

La lista de referencias cruzadas muestra qué objetos se usan, dónde y cómo se relacionan; desde cada entrada saltas al lugar de uso con un enlace (S36). Formas de abrirla, según la documentación de V21 (S36):

- Menú **Tools > Cross-reference**.
- Clic derecho sobre el objeto > **"Cross-references"**.
- Seleccionar el objeto en el árbol del proyecto y presionar **F11**.
- Vista rápida: clic derecho > **"Cross-reference information"**, que abre en la ventana de inspección la pestaña **Info > Cross-references**.

En la vista del inspector, la columna **Access** indica el tipo de acceso (lectura, escritura, llamada) y "Reference location" la red exacta (S36). Para el técnico de mantenimiento, esta es la pregunta clave: "¿quién escribe `conveyorRun`?". En un programa bien hecho, la respuesta es una sola red.

V21 agrega filtros nuevos a la búsqueda global para bloques de programa, que permiten filtrar por código y por interfaces y encontrar tags y señales usados en el código, incluso a través de los límites de los bloques (S01). La ubicación exacta de esos filtros no se verificó [ruta no verificada en V21].

Una advertencia de K04 que conviene conocer: si pasas una estructura completa a un bloque, la lista de referencias cruzadas ya no muestra qué miembro usa ese bloque y el rastreo se complica [fuente única]. Lo retomarás en L09 al diseñar interfaces con UDT.

## Accesos solapados: la salida que se apaga sola

Un **acceso solapado** ocurre cuando la dirección de un tag cae total o parcialmente dentro del espacio de direcciones de otro: por ejemplo, un tag de tipo Byte en el byte de salidas que contiene el bit de `conveyorRun` (S36; Hegamurl lo explica en H14, 04:13). La referencia cruzada de `conveyorRun` no muestra esa escritura, porque el programa nunca nombra `conveyorRun`: escribe el byte completo.

Procedimiento en V21 (S36):

1. Abre la lista de referencias cruzadas del objeto y pulsa el botón **"Check overlapping accesses"** de la barra de herramientas. Los objetos con acceso solapado se marcan con un símbolo en la columna Object.
2. Selecciona el objeto marcado y pulsa **"Show overlapping access"**. Se abre una segunda ventana con los accesos solapados.
3. Activa **"Write access only"** para ver solo los que escriben.

Limitaciones documentadas: funciona con un solo objeto seleccionado y la vista no se guarda; al reabrir la lista hay que repetir los pasos (S36). Hegamurl muestra la misma función en una versión anterior (H14, 05:38).

## Ejemplo en PLCSIM

Vas a provocar el problema y encontrarlo como lo haría mantenimiento.

1. Abre el Device overview y anota la dirección del byte de salidas del módulo DQ 16x24VDC/0.5A HF que contiene `conveyorRun` (canal 0). Las direcciones de los canales se derivan de la dirección de inicio del módulo (S73); la tuya es la de tu ejemplo y puede variar.
2. Crea una tabla de tags `Demo_L06` con un tag `outByteDemo` de tipo Byte en esa dirección de byte.
3. En `FB_Station` agrega al final una red sin título: contacto `resetPb` → `MOVE` `16#00` → `"outByteDemo"`.
4. Carga a PLCSIM. Arranca la banda (L04/L05) y espera a que `conveyorRun` = 1.
5. Da un pulso en `resetPb`.
   - Esperado: la banda se apaga "sola" durante el pulso y otras salidas del mismo byte también caen. `statConveyorMem` sigue en 1: la lógica de la banda no la apagó.
6. Diagnóstico como técnico: clic derecho sobre `conveyorRun` > "Cross-references".
   - Esperado: una sola escritura (la red de asignación en `FB_Station`). La lista no explica el síntoma.
7. Pulsa "Check overlapping accesses", selecciona `conveyorRun`, "Show overlapping access" y marca "Write access only".
   - Esperado: aparece `outByteDemo` con su escritura en la red del `MOVE`. Causa encontrada.
8. Borra la red y la tabla `Demo_L06`. Repite el paso 7: no debe haber solapamientos.

## Práctica

Entregable: `FB_Station` revisado con la lista de verificación de esta lección, con evidencia.

1. Aplica la lista de verificación a todo el proyecto y corrige cada hallazgo.
2. Escribe el encabezado de `FB_Station` (biblioteca, PLC y firmware, versión de TIA, restricciones) e incluye las dos desviaciones documentadas.
3. Para cada salida de `IO_Estacion`, abre "Cross-reference information" y verifica que la columna Access muestre una sola escritura. Captura la evidencia de `conveyorRun` y `lampFault`.
4. Ejecuta "Check overlapping accesses" sobre las salidas y registra el resultado (debe estar limpio).
5. Guarda la lista llena como `L06-revision.md`; la volverás a usar en L22 y como criterio de revisión en M09.
6. Archiva `.zap21`.

## Errores comunes

| Error | Consecuencia | Cómo evitarlo |
|---|---|---|
| Nombres crípticos o mezcla de español e inglés (`sensBot2`, `motorBanda`) | Nadie encuentra nada; búsquedas inútiles | Reglas de S10 y lista de E/S como única fuente de nombres |
| Comentarios que repiten la instrucción | Ruido; el técnico no aprende el porqué | Comentar la consecuencia en la máquina |
| Redes deshabilitadas o lógica de prueba que se queda | Confusión: "¿esto corre o no?" (K04) | Borrar y anotar el cambio en la bitácora |
| Escribir un tag en varios lugares | Gana la última escritura; síntomas intermitentes | Una sola escritura, verificada con la columna Access |
| No usar referencias cruzadas ni búsqueda global | Diagnóstico por adivinanza | F11 y "Cross-reference information" como reflejo |
| Escrituras por byte o palabra sobre E/S que tienen tags de bit | Acceso solapado invisible en la referencia normal | "Check overlapping accesses" antes de entregar |
| Anidar llamadas a muchos niveles | El técnico se pierde | K04 sugiere máximo 3-4 niveles [fuente única] |

## Lista de verificación de Ladder mantenible

| # | Punto | Cómo se verifica | Ok |
|---|---|---|---|
| 1 | Todos los tags en inglés, camelCase, sin caracteres especiales, ≤ 24 caracteres | Tablas de tags e interfaz de `FB_Station` | |
| 2 | Prefijos `inst`, `stat`, `temp`; constantes en mayúsculas | Interfaz de cada FB | |
| 3 | Desviaciones de la guía documentadas (prefijos de bloque, nombre de tabla) | Comentario de bloque y README | |
| 4 | Encabezado en cada bloque: biblioteca, PLC y firmware, versión de TIA, restricciones | Comentario de bloque | |
| 5 | Cada red con título descriptivo | Contraer todas las redes y leer solo títulos | |
| 6 | Comentarios explican el porqué | Lectura de un compañero | |
| 7 | Cada tag con comentario que incluye número de equipo | Tabla `IO_Estacion` | |
| 8 | Cada salida escrita en un solo lugar | Columna Access en "Cross-reference information" | |
| 9 | Sin accesos solapados | "Check overlapping accesses" | |
| 10 | Sin redes deshabilitadas, bits de prueba ni bloques sin llamar | Referencias cruzadas del bloque: sin "Used by" = bloque huérfano | |
| 11 | Anidamiento de llamadas razonable (3-4 niveles como máximo) | Estructura de llamadas | |
| 12 | Cada flanco y cada temporizador con su propia instancia o memoria | Interfaz de `FB_Station` | |

## Puntos clave

- Las reglas de nombres de Siemens son pocas y claras: inglés, camelCase, sin especiales, prefijos `inst`/`stat`/`temp`, constantes en mayúsculas.
- Lo que el proyecto decide distinto a la guía se documenta; en proyectos de cliente mandan las reglas del cliente.
- El título de red es lo único que se ve con la red contraída: que diga qué hace.
- En V21: Tools > Cross-reference, F11 o "Cross-reference information"; la columna Access dice quién escribe.
- "Check overlapping accesses" encuentra las escrituras por byte o palabra que la referencia normal no muestra.

## Quiz

1. Menciona tres reglas de nombres de la guía de estilo de Siemens.
2. ¿Qué es un acceso solapado y por qué la referencia cruzada normal de `conveyorRun` no lo muestra?
3. ¿Cómo encuentras en V21 todos los lugares donde se escribe `lampFault`?
4. El proyecto usa `FB_Station` aunque la guía recomienda no usar separadores. ¿Es un error? ¿Qué exige la guía?
5. ¿Por qué conviene limitar la profundidad de anidamiento de llamadas?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Cualquiera tres: identificadores en inglés con significado; camelCase sin separadores; sin caracteres especiales ni espacios; no repetir nombres que solo difieran en mayúsculas; bloques con mayúscula inicial; prefijos `inst`, `stat`, `temp`; constantes en mayúsculas (S10).
2. Es cuando la dirección de un tag cae dentro del área de otro, por ejemplo un Byte que incluye el bit de `conveyorRun`. El programa escribe el Byte, no `conveyorRun`, así que la referencia de `conveyorRun` no lo lista; hay que usar "Check overlapping accesses" (S36).
3. Clic derecho sobre `lampFault` > "Cross-reference information" y revisar la columna Access en Info > Cross-references, o abrir la lista completa con Tools > Cross-reference o F11 (S36). Después, "Check overlapping accesses" para descartar escrituras por byte.
4. No es un error si está decidido y documentado: la guía exige documentar cada desviación, y en proyectos de cliente mandan sus reglas, también documentadas (S10). Además, no usar separadores es una recomendación, no una regla.
5. Porque cada nivel extra obliga al técnico a abrir otro bloque para seguir una señal; K04 sugiere 3-4 niveles como máximo y preferir llamadas una junto a otra antes que una dentro de otra [fuente única].

</details>

## Para profundizar

- **Bee (B01)**: cap. 15, págs. 386-393 impresas (PDF 403-410): nombres y comentarios. Cap. 3, pág. 86 (PDF 103): referencias cruzadas. Escrito para V17; la ubicación de las funciones en V21 es la de esta lección.
- **Hegamurl**: H14 "Overlapping Access (Advanced Cross References)" (V16 aprox.), 04:13 (acceso solapado: byte que incluye el bit) y 05:38 (verificar accesos solapados). H01, 10:25 (título de red).
- **PLC Skill Tree** (contenido público): K03, los cuatro pasos para que un proyecto TIA no sea un desorden (nombres y estructura, modularidad, interfaces claras, mantenimiento constante).

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Reglas y recomendaciones de nombres, comentarios, prefijos, documentación de desviaciones | Verificado (guía de estilo V1.1, 2015; existe una V2.0 en alemán no leída) | S10 |
| Niveles de comentario en LAD; título visible con red contraída | Verificado (guía de programación V1.6) | S09 |
| Tools > Cross-reference; menú contextual "Cross-references"; F11; "Cross-reference information" > Info > Cross-references; columna Access | Verificado en V21 | S36 |
| "Check overlapping accesses", "Show overlapping access", "Write access only"; la vista no se guarda | Verificado en V21 | S36 |
| Filtros nuevos de búsqueda global en V21 | Verificado (existencia); [ruta no verificada en V21] | S01 |
| Unicidad de nombres en Rockwell vs TIA | [fuente única] | K02 |
| Anidamiento de 3-4 niveles; estructuras completas ocultan el uso en referencias cruzadas | [fuente única] | K04 |
| Direcciones de canal del DQ 16 HF derivadas de la dirección de inicio del módulo | Verificado (manual del módulo, 11/2015) | S73 |
| Tabla `Demo_L06` y tag `outByteDemo` | Agregados solo para la demostración; se borran | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21: SIMATIC STEP 7 (filtros de búsqueda global) | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 (cap. 2.10 Symbolic and comments) | https://cache.industry.siemens.com/dl/files/040/90885040/att_970576/v1/81318674_Programming_guideline_DOC_v16_en.pdf |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500 V1.1 (3.1, 3.3, 4.1, 4.2, 4.5) | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S36 | Siemens AG | STEP 7: Displaying cross-references (V21: Displaying the cross-reference list; Show/Filter overlapping accesses; Inspector window) y Changing the instance type (página V20) | https://docs.tia.siemens.cloud/r/en-us/v21/displaying-cross-references |
| S73 | Siemens AG | Digital output module DQ 16x24VDC/0.5A HF (6ES7522-1BH01-0AB0), Manual 11/2015 (A5E35683409-AA) | https://cache.industry.siemens.com/dl/files/717/109480717/att_861355/v1/s71500_dq_16x24vdc_0_5a_hf_manual_en-US_en-US.pdf |
| K02 | Hans Schrynemakers | Structuring PLC Applications: Rockwell Studio 5000 vs. Siemens TIA Portal | https://www.plcskilltree.com/blog/structuring-plc-applications-rockwell-studio-5000-vs-siemens-tia-portal |
| K03 | Hans Schrynemakers | Why Your TIA Portal Projects are Always A Mess (And How to Fix It) | https://www.plcskilltree.com/blog/why-your-tia-portal-projects-are-always-a-mess |
| K04 | Hans Schrynemakers | 7 Strategies for Designing Troubleshooting-Friendly PLC Applications | https://www.plcskilltree.com/blog/7-tips-for-designing-troubleshooting-friendly-PLC-applications |
| H01 | Hegamurl | TIA Portal: PLC Programming (Beginner Intro) | https://www.youtube.com/watch?v=40wUdqGZ2rw |
| H14 | Hegamurl | TIA Portal: Overlapping Access (Advanced Cross References) | https://www.youtube.com/watch?v=jj4vnTIWLak |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
