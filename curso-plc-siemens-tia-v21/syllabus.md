# Syllabus — PLC Siemens con TIA Portal V21: de Ladder básico a integrador

Curso completo y práctico en español de México. Este es el plan con el que se escribieron las 26 lecciones (Fase 1); si una ficha no coincide con su lección, manda la lección.

Las fuentes se citan por ID del inventario (`fuentes.md`). La terminología de TIA Portal se da en inglés entre paréntesis, como se usa en la industria en México, p. ej. "tabla de observación (Watch table)".

---

## 1. Perfil del alumno y criterios de éxito

### Perfil

- Ingeniero mecatrónico recién egresado en México, con práctica de mantenimiento industrial.
- Sabe Ladder básico aprendido en Allen-Bradley/Studio 5000 (curso de Udemy, proyecto de semáforo, arrancador paro/marcha en AutoCAD Electrical). Todavía no ha hecho HMI.
- Tiene el libro de Liam Bee (TIA Portal V17, 2022) y sigue a Hegamurl en YouTube (videos grabados sobre todo en V15/V16, más una serie reciente de PLCSIM V20 y un video de IA).
- Meta: entrar a una integradora de automatización.

### Qué implica eso para el diseño

- **No repetir** lo que Bee y Hegamurl ya explican bien: cada lección los asigna como apoyo con capítulo/página y minuto, y el curso se concentra en (a) lo que cambia en V21, (b) el criterio de integrador (estructura, pruebas, documentación) y (c) el puente desde Studio 5000.
- **Sin hardware**: todo se prueba en S7-PLCSIM y en la simulación de WinCC Unified.
- **Un solo hilo conductor**: la misma máquina (la estación del proyecto final, sección 5) crece módulo a módulo, de unas cuantas redes en Ladder a un proyecto documentado en GitHub.

### Criterios de éxito (lo que podrá hacer al terminar)

1. Explicar y razonar el ciclo de scan y el modelo de ejecución por OB.
2. Escribir Ladder limpio y mantenible.
3. Estructurar un programa con OB/FC/FB/DB/UDT y máquinas de estado.
4. Programar en SCL.
5. Crear una HMI WinCC Unified con alarmas y navegación (decisión Unified vs Comfort en la sección 6).
6. Probar y diagnosticar todo en PLCSIM: tablas de observación y forzado, Trace, buffer de diagnóstico, comparación online/offline.
7. Configurar una red PROFINET básica e integrar dispositivos (I-device, nombres de dispositivo, GSDML).
8. Entregar un proyecto final documentado en GitHub.
9. Usar IA (MCP, Talk2Tia, TIA Portal Openness) en un flujo seguro de solo lectura, sin descargar nunca a una PLC real.

---

## 2. Skill tree de competencias

### Qué se tomó del PLC Skill Tree público y qué es propio

- **De Hans Schrynemakers (solo estructura, contenido público y gratuito, K02-K05)**:
  - El orden general: primero PLC básico, después HMI básico, después estructura y temas avanzados (K05).
  - La secuencia de la rama "Estructura": nombres y estructura → modularizar → interfaces claras → mantenimiento (K03).
  - Los criterios para diseñar programas fáciles de diagnosticar: lógica modular, anidamiento limitado, datos en estructuras, escrituras fáciles de rastrear con referencias cruzadas (K04).
  - La idea de un "puente" explícito Rockwell → Siemens (K02), clave para este alumno.
  - Nota: el sitio no publica un árbol de habilidades gráfico; no se copió contenido de pago ni texto de los artículos.
- **Confirmación oficial del orden**: la oferta de cursos SCE de Siemens sigue la misma progresión: básico → avanzado → visualización → PROFINET → SCL/Graph → control (S20).
- **Propio de este curso**: las ramas Diagnóstico (con PLCSIM V21 como eje), Redes, Profesional (portafolio con SIMATIC SD y Git) e IA; la formulación de cada nodo como competencia observable; las dependencias.

### Nodos (competencias observables)

| Nodo | Rama / nivel | Competencia ("puede...") | Depende de | Lección(es) |
|---|---|---|---|---|
| F1 | Fundamentos 1 | Instalar TIA Portal V21 y PLCSIM desde fuentes oficiales, crear, archivar y recuperar un proyecto. | — | L01 |
| F2 | Fundamentos 1 | Explicar el ciclo de scan (imagen de proceso, ejecución, escritura de salidas, tiempo de ciclo) y predecir su efecto en una lógica dada. | F1 | L02 |
| F3 | Fundamentos 2 | Explicar el modelo de ejecución por OB (cíclico, interrupción cíclica, hardware, arranque, error), sus prioridades, y mapearlo a tareas de Studio 5000. | F2 | L02 |
| F4 | Fundamentos 2 | Configurar CPU y módulos, asignar direcciones y construir la tabla de tags a partir de una lista de E/S. | F1 | L03 |
| L1 | Lenguajes 1 | Programar lógica de bits en LAD (NA/NC según el sensor real, set/reset, flancos) sin bobinas duplicadas. | F2, F4 | L04 |
| L2 | Lenguajes 1 | Usar temporizadores y contadores IEC como multiinstancia. | L1 | L05 |
| L3 | Lenguajes 2 | Escribir Ladder mantenible: redes con título, comentarios, nombres según guía de estilo, sin accesos solapados. | L1 | L06 |
| E1 | Estructura 1 | Decidir entre FC y FB y declarar interfaces (Input/Output/InOut/Temp/Static/Constant). | L2 | L07 |
| E2 | Estructura 1 | Usar DB globales y de instancia, bloques optimizados, retentividad y multiinstancias. | E1 | L08 |
| E3 | Estructura 2 | Modelar un equipo con PLC data types (UDT) y crear un objeto de control estándar reutilizable. | E2 | L09 |
| E4 | Estructura 3 | Implementar una máquina de estados con estados nombrados, transiciones gestionadas y modos Manual/Auto. | E3, L4 | L10 |
| L4 | Lenguajes 2 | Programar en SCL con IF, CASE y REGION siguiendo la guía de estilo. | E1 | L11 |
| L5 | Lenguajes 3 | Manipular arreglos con FOR y escalar señales analógicas en SCL. | L4 | L12 |
| L6 | Lenguajes 3 | Elegir el lenguaje por caso de uso y combinar SCL dentro de LAD. | L3, L5 | L13 |
| E5 | Estructura 3 | Guardar bloques como tipos de librería con versiones. | E3 | L13 |
| D1 | Diagnóstico 1 | Simular la CPU en PLCSIM V21, estimular entradas con SIM tables y automatizar pruebas con secuencias. | F4, L1 | L14 |
| D2 | Diagnóstico 2 | Monitorear y modificar con tablas de observación, forzar con criterio, grabar Trace y comparar online/offline. | D1 | L15 |
| D3 | Diagnóstico 3 | Leer el buffer de diagnóstico, provocar fallas de hardware simuladas, programar OB de error y elegir el tipo de descarga. | D2, F3 | L16 |
| H1 | HMI 1 | Crear una HMI WinCC Unified conectada a la PLC y simularla junto con PLCSIM. | E2, D1 | L17 |
| H2 | HMI 2 | Diseñar navegación y reutilizar faceplates ligados a UDT. | H1, E3 | L18 |
| H3 | HMI 2 | Configurar alarmas discretas y analógicas, clases, acuse y alarmas generadas desde el PLC. | H1 | L19 |
| R1 | Redes 1 | Configurar una red PROFINET: IP, nombre de dispositivo, GSDML, topología. | F4 | L20 |
| R2 | Redes 2 | Intercambiar datos PLC-PLC con I-device y áreas de transferencia. | R1, E2 | L21 |
| P1 | Profesional 1 | Escribir la especificación funcional, la lista de E/S y el plan de pruebas de una máquina. | E4, D2, H3 | L22 |
| P2 | Profesional 2 | Publicar un proyecto en GitHub con fuentes SIMATIC SD, README, diagramas y video. | P1 | L23 |
| IA1 | IA 1 | Explicar MCP, TIA Portal Openness, Talk2Tia y Eigen Engineering Agent, y sus riesgos. | P1 | L24 |
| IA2 | IA 2 | Operar un flujo de IA de solo lectura sobre una copia del proyecto con PLCSIM como único destino y revisión humana. | IA1, D2 | L25 |

### Diagrama del árbol

```mermaid
graph TD
  subgraph Fundamentos
    F1[F1 Entorno y proyecto] --> F2[F2 Ciclo de scan]
    F2 --> F3[F3 Modelo de ejecucion OB]
    F1 --> F4[F4 Hardware y tags]
  end
  subgraph Lenguajes
    L1[L1 Logica de bits LAD] --> L2[L2 Timers y contadores]
    L1 --> L3[L3 Ladder mantenible]
    L4[L4 SCL esencial] --> L5[L5 Arreglos y analogicas]
    L3 --> L6[L6 Elegir lenguaje]
    L5 --> L6
  end
  subgraph Estructura
    E1[E1 FC y FB] --> E2[E2 Bloques de datos]
    E2 --> E3[E3 UDT y objeto estandar]
    E3 --> E4[E4 Maquina de estados]
    E3 --> E5[E5 Librerias y tipos]
  end
  subgraph Diagnostico
    D1[D1 PLCSIM] --> D2[D2 Watch Force Trace Compare]
    D2 --> D3[D3 Buffer OB de error descargas]
  end
  subgraph HMI
    H1[H1 HMI Unified + simulacion] --> H2[H2 Navegacion y faceplates]
    H1 --> H3[H3 Alarmas]
  end
  subgraph Redes
    R1[R1 PROFINET basico] --> R2[R2 I-device PLC-PLC]
  end
  subgraph Profesional
    P1[P1 Especificacion y pruebas] --> P2[P2 Portafolio GitHub]
  end
  subgraph IA
    IA1[IA1 MCP Openness Talk2Tia Eigen] --> IA2[IA2 Flujo seguro solo lectura]
  end
  F2 --> L1
  F4 --> L1
  L2 --> E1
  E1 --> L4
  L4 --> E4
  F4 --> D1
  L1 --> D1
  F3 --> D3
  E2 --> H1
  D1 --> H1
  E3 --> H2
  F4 --> R1
  E2 --> R2
  E4 --> P1
  D2 --> P1
  H3 --> P1
  P1 --> IA1
  D2 --> IA2
```

---

## 3. Arco narrativo

| Módulo | Papel en la historia (una frase) |
|---|---|
| M01 Fundamentos y entorno | Antes de escribir una sola red, entiendes cómo piensa la CPU (ciclo y OB) y traduces lo que ya sabes de Studio 5000 al mundo TIA. |
| M02 Ladder bien hecho | Tomas tu Ladder básico y lo vuelves de nivel profesional: correcto frente al sensor real, sin bobinas duplicadas y legible para el técnico de mantenimiento. |
| M03 Programación estructurada | Dejas de programar "un OB1 gigante" y modelas la máquina con FB, DB y UDT, hasta llegar a una máquina de estados. |
| M04 SCL | Agregas el lenguaje de texto para lo que Ladder hace mal (datos, arreglos, cálculos) y aprendes a elegir lenguaje por caso. |
| M05 Pruebas y diagnóstico con PLCSIM | Pruebas todo sin hardware y aprendes a encontrar fallas como lo harías en planta. |
| M06 HMI con WinCC Unified | Le das cara a la máquina: operación, navegación y alarmas que un operador entiende. |
| M07 PROFINET e integración | Sales de la CPU aislada: red, dispositivos y comunicación entre PLC, el trabajo diario de una integradora. |
| M08 Proyecto final y portafolio | Juntas todo en una máquina documentada que puedes enseñar en una entrevista. |
| M09 IA en automatización | Usas IA como asistente de análisis con reglas de seguridad de integrador: solo lectura, solo simulación, revisión humana siempre. |

---

## 4. Temario

25 lecciones en 9 módulos (ver supuesto D6 sobre el tamaño). Cada ficha es un plan; el texto, ejemplos y quices completos se escriben en Fase 2.

Formato de cada ficha: **Objetivo** · **Prerrequisitos** · **Ejemplo en PLCSIM** (qué se simula) · **Práctica** · **Errores comunes previstos** · **Quiz** (tema de 3-5 preguntas) · **Fuentes previstas** · **Bee** (capítulo y páginas impresas) · **Hegamurl** (video y minuto) · **Archivo**.

Notas generales:

- Todo menú o comportamiento específico de V21 se tomará de una fuente Siemens de V21. Cuando solo exista documentación V20, el texto llevará "[verificado en V20, pendiente confirmar en V21]".
- Bee está escrito para V17 y Hegamurl graba sobre todo en V15/V16: se usan como apoyo de conceptos, nunca como autoridad de menús V21.
- Páginas de Bee = páginas impresas del libro (en el PDF, sumar 17).

---

### M01 — Fundamentos y entorno

#### L01. TIA Portal V21: instalación, licencias y un proyecto bien cuidado

- **Objetivo**: instalar TIA Portal V21 (o V21.1) con S7-PLCSIM desde fuentes oficiales, entender el nuevo esquema de versiones y licencias, y crear, archivar y recuperar un proyecto.
- **Prerrequisitos**: ninguno; PC con Windows (requisitos de sistema de V21 por verificar en Fase 2).
- **Ejemplo en PLCSIM**: crear un proyecto vacío con una CPU, compilar y arrancar una instancia de PLCSIM para comprobar que la instalación está completa.
- **Práctica**: crear el proyecto base del curso ("Estación de llenado"), archivarlo (.zap) y recuperarlo en otra carpeta; documentar versiones instaladas en un archivo `ENTORNO.md`.
- **Errores comunes previstos**: descargar instaladores de sitios no oficiales (Hegamurl lo menciona como opción; el curso lo prohíbe); confundir V21.1 con un service pack; suponer que un proyecto V21 se abre en V20; no archivar antes de cambios grandes; mezclar el proyecto de trabajo con la copia para IA (se usará en M09).
- **Quiz**: qué cambia en V21.1 respecto a actualización de proyectos; de qué depende la licencia desde V21.1; qué proyectos se pueden actualizar a V21; diferencia entre archivar y guardar como; qué es un trial y sus límites de uso.
- **Fuentes previstas**: S01, S02, S04, S05, H15, H25, K06 (contraste: proceso de alta de software Siemens).
- **Bee**: cap. 1, págs. 4-35 (vistas Portal/Proyecto, árbol, librerías, entorno de prueba online).
- **Hegamurl**: H15 "Archive and Retrieve Projects", 01:25 (archivar) y 04:10 (recuperar); H25 "How to get SIEMENS TIA Portal V15..V20" (00:46 sitio oficial de Siemens y versión de prueba de 21 días; 18:00 ejecutar como administrador y Automation License Manager).
- **Archivo**: `modulos/M01-L01-entorno-tia-v21-licencias.md`

#### L02. El ciclo de scan y el modelo de ejecución por OB (con puente desde Studio 5000)

- **Objetivo**: explicar el ciclo (imagen de proceso de entradas → programa cíclico → imagen de salidas), el tiempo de ciclo y el papel de cada tipo de OB, y traducir tareas/programas/rutinas de Studio 5000 a OB/grupos/FB.
- **Prerrequisitos**: L01.
- **Ejemplo en PLCSIM**: un contador de ciclos en OB1 y un OB de interrupción cíclica (Cyclic interrupt) que incrementa otro contador; comparar los valores y observar cómo cambia el tiempo de ciclo al agregar carga; demostrar con dos redes que escriben la misma salida que "gana la última escritura del ciclo".
- **Práctica**: tabla de equivalencias Studio 5000 → TIA (Continuous task → OB1, Periodic task → OB de interrupción cíclica, Event task → OB de hardware, Routine → FB/FC, AOI → FB con DB de instancia, Controller tags → DB global); predecir el resultado de 3 programas cortos antes de simularlos.
- **Errores comunes previstos**: creer que la PLC "lee el sensor justo cuando la instrucción lo pide" (imagen de proceso); escribir una salida en dos sitios; poner lógica lenta en un OB cíclico rápido; ignorar la vigilancia de tiempo de ciclo máximo; suponer que el orden de OB1 es igual al orden de programas de Rockwell.
- **Quiz**: fases de un ciclo; qué alarga el tiempo de ciclo; para qué sirve el tiempo mínimo de ciclo; qué OB usarías para un PID a periodo fijo; equivalente de una AOI en TIA.
- **Fuentes previstas**: S11, S12, S09 (3.1-3.2), K02, H01, B01.
- **Bee**: cap. 2, págs. 38-62 (estructura, call structure, dependencias); cap. 4, págs. 112-115 (diferencias Siemens vs otros PLC: timers, redes válidas).
- **Hegamurl**: H01 "PLC Programming (Beginner Intro)", 02:54 (OB1 y ejecución cíclica automática).
- **Archivo**: `modulos/M01-L02-scan-cycle-y-obs.md`

#### L03. Hardware, direccionamiento y tabla de tags a partir de una lista de E/S

- **Objetivo**: configurar CPU y módulos, entender direcciones de E/S, construir tablas de tags desde una lista de E/S y decidir qué tags son accesibles desde HMI.
- **Prerrequisitos**: L01, L02.
- **Ejemplo en PLCSIM**: cargar la configuración de la estación (CPU de referencia, ver decisión D1) y verificar en una SIM table que cada entrada de la lista de E/S llega al tag correcto.
- **Práctica**: lista de E/S de la estación de llenado (sensores B1-B3, botones, válvula, motor de banda, nivel analógico) importada a una tabla de tags; reasignar una dirección y ver cómo se propaga.
- **Errores comunes previstos**: programar con direcciones absolutas en vez de símbolos; tablas de tags "default" desordenadas; olvidar comentarios; elegir firmware más nuevo que el del equipo real; activar memoria de marcas de ciclo (clock memory) sin documentarlo; dejar el nivel de protección sin revisar.
- **Quiz**: diferencia entre dirección y símbolo; qué pasa si cambias la dirección de un módulo; por qué elegir el firmware del equipo real; qué hace "Accessible from HMI/OPC UA/Web API"; para qué sirven varias tablas de tags.
- **Fuentes previstas**: S09 (3.6 direccionamiento simbólico), S16 (firmware G2), H03, H04, S12.
- **Bee**: cap. 1, págs. 12-15 (agregar y configurar dispositivos).
- **Hegamurl**: H03 "Hardware Configuration", 02:25 (CPU C/PN), 03:21 (firmware), 06:38-07:07 (direcciones), 09:56 (nivel de protección); H04 "PLC Tags", 06:40 (nueva tabla), 09:40 (importar desde Excel), 11:07 (accesibilidad desde HMI).
- **Archivo**: `modulos/M01-L03-hardware-y-tags.md`

---

### M02 — Ladder bien hecho

#### L04. Lógica de bits en LAD: NA/NC frente al sensor real, set/reset y flancos

- **Objetivo**: programar lógica de bits correcta respecto al estado eléctrico real de cada sensor, usar set/reset y detección de flancos, y evitar bobinas duplicadas.
- **Prerrequisitos**: L02, L03.
- **Ejemplo en PLCSIM**: arranque de banda con B1 + S1 (set), paro en B3 (reset) con un sensor que manda 1 cuando no hay pieza; stopper Y1 por asignación directa; comparar con una versión con la bobina escrita en dos redes.
- **Práctica**: implementar el arranque/paro de la banda de la estación y un conteo de piezas con flanco positivo; documentar en una tabla "estado eléctrico del sensor → contacto en LAD".
- **Errores comunes previstos**: usar contacto NC "porque el botón es NC" sin pensar en el estado lógico (el clásico error con paros NC); bobina doble; set sin reset alcanzable; usar flancos con la misma marca de memoria en dos lugares; redes que TIA no permite en LAD (diferencias con Rockwell).
- **Quiz**: cómo se programa un botón de paro cableado NC; diferencia SR vs RS; qué ocurre con dos bobinas a la misma salida; para qué sirve un flanco; qué memoria necesita una instrucción de flanco.
- **Fuentes previstas**: H01, S10, S09, H12 (13:03, el error de la IA con botones NC como caso real), B01.
- **Bee**: cap. 4, págs. 112-114 (timers y redes válidas en ladder); cap. 5, págs. 123-135 (Ladder logic).
- **Hegamurl**: H01, 03:50 (SR), 08:32-09:29 (sensor que manda 1 sin pieza y contacto NC), 09:29 (rama OR en paralelo), 10:55 (asignación directa).
- **Archivo**: `modulos/M02-L04-logica-de-bits-lad.md`

#### L05. Temporizadores y contadores IEC como multiinstancia

- **Objetivo**: usar TON, TOF, TP, TONR y contadores IEC correctamente, declarados como multiinstancia dentro de un FB en lugar de DB sueltos.
- **Prerrequisitos**: L04.
- **Ejemplo en PLCSIM**: retardo de arranque de banda (TON), tiempo de llenado (TP), alarma de atasco si B2 no cambia en X segundos; observar `ET` y `Q` en vivo.
- **Práctica**: agregar a la estación la supervisión de atasco y el contador de piezas, primero con DB de instancia sueltos y luego refactorizados a multiinstancia; comparar el árbol de bloques.
- **Errores comunes previstos**: un DB de instancia por cada timer en el nivel superior; reusar la misma instancia en dos llamadas; esperar que un TON cuente con la entrada en falso; confundir TP con TON; olvidar que el tipo de dato TIME/LTIME tiene unidades.
- **Quiz**: diferencia TON/TOF/TP/TONR; qué es una multiinstancia y por qué la recomienda Siemens; qué pasa si se llama dos veces la misma instancia; cómo se monitorea el tiempo transcurrido.
- **Fuentes previstas**: S09 (3.2.5 multiinstancias, 3.10.10 tiempos), S10 (regla de multiinstancias), H16, B01.
- **Bee**: cap. 15, págs. 372-374 (delay timers); cap. 4, pág. 112 (timers en Siemens).
- **Hegamurl**: H16 "How to use Timers (TON, TOF, TP, TONR)" [sin minutos: el subtítulo automático del video no es legible].
- **Archivo**: `modulos/M02-L05-timers-y-contadores.md`

#### L06. Ladder mantenible: nombres, comentarios, referencias cruzadas y accesos solapados

- **Objetivo**: aplicar la guía de estilo de Siemens y criterios de diagnóstico fácil para que un técnico de mantenimiento encuentre una falla en minutos.
- **Prerrequisitos**: L04, L05.
- **Ejemplo en PLCSIM**: provocar una salida que "se activa sola" por un acceso solapado (escritura de byte que incluye el bit) y encontrarla con referencias cruzadas.
- **Práctica**: revisar el programa de la estación con una lista de verificación (nombres camelCase y prefijos, título y comentario en cada red, una sola escritura por salida, sin lógica muerta, anidamiento limitado) y corregirlo.
- **Errores comunes previstos**: nombres crípticos o en spanglish inconsistente; comentarios que repiten la instrucción; lógica deshabilitada que se queda en el programa; escribir un tag en muchos lugares; no usar la búsqueda global ni las referencias cruzadas.
- **Quiz**: 3 reglas de nombres de la guía de estilo; qué es un acceso solapado; cómo encontrar todos los lugares donde se escribe un tag; por qué limitar la profundidad de anidamiento.
- **Fuentes previstas**: S10, S09 (2.10 simbólico y comentarios), K03, K04, H14, S01 (filtros de búsqueda global V21).
- **Bee**: cap. 15, págs. 386-393 (naming y comentarios); cap. 3, pág. 86 (cross-referencing).
- **Hegamurl**: H14 "Overlapping Access", 04:13 (acceso solapado), 05:38 (verificar accesos solapados); H01, 10:25 (título de red).
- **Archivo**: `modulos/M02-L06-ladder-mantenible.md`

---

### M03 — Programación estructurada

#### L07. FC y FB: interfaces, Temp y Static

- **Objetivo**: decidir cuándo usar FC o FB, declarar la interfaz correctamente y entender la vida de cada tipo de variable.
- **Prerrequisitos**: L05, L06.
- **Ejemplo en PLCSIM**: la misma lógica de "memoria de arranque" en un FC con Temp y en un FB con Static; observar que la versión Temp falla.
- **Práctica**: encapsular la banda transportadora en `FB_Conveyor` con interfaz limpia y llamarla dos veces (dos bandas) con instancias distintas.
- **Errores comunes previstos**: usar Temp para guardar estado; leer Temp antes de escribirla; acceder a tags globales desde dentro del bloque (rompe la reutilización); demasiados parámetros elementales en vez de estructuras; FB sin DB de instancia propio por equipo.
- **Quiz**: diferencia FC/FB; qué variable conserva su valor entre ciclos; qué es call-by-value vs call-by-reference (InOut); por qué la guía pide solo variables locales dentro del bloque.
- **Fuentes previstas**: S09 (3.2-3.4), S10 (reglas de interfaz y prefijos), H13, H17, H23, K02, B01.
- **Bee**: cap. 2, págs. 48-62 (instancia vs global, paso de datos por interfaces).
- **Hegamurl**: H13 "Static vs Temp Variables", 04:16, 08:26-09:51, 11:17; H17 "FC's and FB's When and How" (aprox. 06:30-07:42 interfaz del bloque (entradas, salidas); 25:57-26:28 instancia del FB y crear una instancia nueva) [minutos aproximados: el subtítulo automático del video está mal reconocido]; H23 "Functions (and how to reuse them)" (02:12 crear la FC de la banda y mover sus redes; 05:04 interfaz del bloque: entradas; 06:36 parámetros locales (#) frente a tags globales (%); 08:48 salidas, y la banda como InOut por el set/reset; 12:25 la misma FC llamada dos veces).
- **Archivo**: `modulos/M03-L07-fc-fb-interfaces.md`

#### L08. Bloques de datos: globales, de instancia, optimizados y retentivos

- **Objetivo**: usar DB globales y de instancia, entender el acceso optimizado, la retentividad y los valores de arranque, y reemplazar marcas (M) por DB.
- **Prerrequisitos**: L07.
- **Ejemplo en PLCSIM**: reiniciar la CPU simulada (STOP/RUN y apagado de instancia) y observar qué valores se conservan según la retentividad; cambiar un valor de arranque y descargar.
- **Práctica**: crear `DB_Recipe` (global, retentivo) y convertir las marcas usadas hasta ahora a un DB global de interfaz con la HMI.
- **Errores comunes previstos**: mezclar acceso optimizado y no optimizado sin razón; usar marcas M para todo; no distinguir valor de arranque y valor actual; descargar y perder valores de producción; DB global como "basurero".
- **Quiz**: ventajas del acceso optimizado; diferencia entre valor de arranque y actual; qué se conserva tras un STOP/RUN; por qué Siemens recomienda DB globales en lugar de marcas.
- **Fuentes previstas**: S09 (2.6, 3.2.7, 3.5, 4.2), S10, H18, H19, B01.
- **Bee**: cap. 2, págs. 54-56 (datos optimizados/no optimizados); cap. 13, págs. 343-350 (retener datos, descarga sin reinicialización, snapshots).
- **Hegamurl**: H18 "DB's (Data Blocks)... why and how?!" (aprox. 03:09-03:50 DB global frente a DB de instancia; 13:29-15:22 snapshots de valores actuales; 16:06 valores de arranque) [minutos aproximados: el subtítulo automático del video está mal reconocido]; H19 "Function Block Instances (Single, Multi, Parameter)" (aprox. 03:22 instancia única (single instance); 08:52-10:00 instancia como parámetro; 15:23 multiinstancia) [minutos aproximados: el subtítulo automático del video está mal reconocido].
- **Archivo**: `modulos/M03-L08-bloques-de-datos.md`

#### L09. PLC data types (UDT) y objetos de control estándar

- **Objetivo**: modelar un equipo con UDT (comandos, estados, parámetros, fallas) y construir un objeto de control estándar que pueda reutilizarse y conectarse a la HMI.
- **Prerrequisitos**: L08.
- **Ejemplo en PLCSIM**: `FB_Valve` con `typeValve` (Cmd/Sts/Par/Flt) instanciado para dos válvulas; operar todo desde una SIM table usando solo la estructura.
- **Práctica**: definir los UDT de banda, válvula y tanque de la estación; refactorizar `FB_Conveyor` para usar InOut con UDT.
- **Errores comunes previstos**: UDT gigantes "por si acaso"; cambiar un UDT usado en muchos lugares sin plan; estructuras anónimas (Struct) donde convenía UDT; pasar estructuras grandes por valor; no prever datos para la HMI.
- **Quiz**: diferencia Struct vs UDT; por qué pasar UDT como InOut; qué secciones debe tener un objeto estándar; inconvenientes de abusar de UDT.
- **Fuentes previstas**: S09 (3.6.4-3.6.5), S10 (prefijo `type`, UDT en vez de Struct), K02 (estructura Cfg/Par/Sts/Cmd/Flt), B01.
- **Bee**: cap. 3, págs. 64-89 (structs y UDT, buenas prácticas, inconvenientes); cap. 6, págs. 184-211 (objetos de control estándar).
- **Hegamurl**: H20 "Data Types and How to know what you need!" [sin minutos: el subtítulo automático del video no es legible].
- **Archivo**: `modulos/M03-L09-udt-objetos-estandar.md`

#### L10. Máquinas de estado: estados con nombre, transiciones gestionadas y modos

- **Objetivo**: implementar la secuencia de la estación como máquina de estados con CASE, estados con nombre (tipos *named value* de V21 o constantes) y transiciones controladas, más modos Manual/Auto y reinicio seguro.
- **Prerrequisitos**: L09; L11 se cursa en paralelo (CASE en SCL).
- **Ejemplo en PLCSIM**: correr la secuencia completa (esperar botella → posicionar → llenar → tapar → liberar) con una secuencia de PLCSIM que simula los sensores; provocar un atasco y verificar que el estado de falla se alcanza.
- **Práctica**: diagrama de estados (mermaid) + implementación; comparar brevemente con la misma secuencia en GRAPH (solo demostración, no se profundiza).
- **Errores comunes previstos**: estados como números mágicos; transiciones dispersas en muchas redes; salidas activadas en varios estados sin una tabla de salidas por estado; no definir estado de arranque ni de falla; olvidar el ELSE del CASE.
- **Quiz**: por qué usar estados con nombre; qué es una transición gestionada; dónde se escriben las salidas; qué pasa al volver de STOP a RUN a mitad de la secuencia; cuándo GRAPH es una alternativa razonable.
- **Fuentes previstas**: S01 (named value data types), S10 (CASE con ELSE), S09 (3.10.6 CASE), H08, B01. Marcar [fuente única] el uso de NVT específico de V21.
- **Bee**: cap. 15, págs. 382-386 (secuencias: valores numéricos, transiciones gestionadas, salidas); cap. 5, págs. 154-168 (GRAPH).
- **Hegamurl**: H08 "Sequential Programming (S7-GRAPH)", 03:51 (pasos y transiciones), 12:56 (calificador N), 27:50 (modo automático).
- **Archivo**: `modulos/M03-L10-maquinas-de-estado.md`

---

### M04 — SCL

#### L11. SCL esencial: sintaxis, IF, CASE y REGION

- **Objetivo**: escribir bloques SCL legibles con IF/ELSIF, CASE y REGION siguiendo la guía de estilo.
- **Prerrequisitos**: L07.
- **Ejemplo en PLCSIM**: selector de modo de operación en SCL; monitorear el bloque SCL en línea y ver qué rama se ejecuta.
- **Práctica**: reescribir en SCL la lógica de modos de la estación; aplicar la regla "condición e instrucción en líneas separadas" e indentación.
- **Errores comunes previstos**: IF anidados donde va CASE; asignaciones a la misma variable en ramas distintas sin cubrir todos los casos; usar `=` y `:=` al revés; IF innecesarios para asignar booleanos; sin REGION en bloques largos.
- **Quiz**: cuándo CASE en lugar de ELSIF; qué hace REGION; cómo se escribe una asignación booleana sin IF; cómo se comenta en SCL según la guía.
- **Fuentes previstas**: S09 (3.10 consejos SCL), S10 (reglas de instrucciones), H07, B01.
- **Bee**: cap. 5, págs. 145-154 (Structured Control Language); cap. 15, págs. 375-376 (IF) y 390 (comentarios en SCL).
- **Hegamurl**: H07 "IF THEN ELSE ELSIF in SCL", 00:27 (cuándo usar SCL), 03:22 (plantilla IF), 14:21-15:19 (ELSE/ELSIF).
- **Archivo**: `modulos/M04-L11-scl-esencial.md`

#### L12. Arreglos, bucles y procesamiento analógico en SCL

- **Objetivo**: manejar ARRAY con índices y constantes, usar FOR correctamente y escalar señales analógicas (normalización y escalamiento).
- **Prerrequisitos**: L11.
- **Ejemplo en PLCSIM**: simular el nivel del tanque como valor entero crudo desde una SIM table y escalarlo a litros; promedio móvil de 10 muestras en un arreglo.
- **Práctica**: bloque `FC_ScaleAnalog` reutilizable y un historial de las últimas N botellas en un arreglo de UDT.
- **Errores comunes previstos**: índice fuera de rango; modificar el contador del FOR dentro del bucle; bucles largos que alargan el ciclo; confundir rango crudo del módulo con unidades de ingeniería; divisiones entre cero.
- **Quiz**: por qué el índice termina en una constante; qué hace NORM_X y SCALE_X; riesgo de un FOR largo en el ciclo; cómo recorrer un arreglo hacia atrás.
- **Fuentes previstas**: S09 (3.6.2 ARRAY, 3.10.5-3.10.8 bucles), S10 (arreglos en plural, índice desde 0 hasta constante), H22, S11 (efecto en tiempo de ciclo).
- **Bee**: cap. 15, págs. 374 (AT constructor) y 376-380 (serialización).
- **Hegamurl**: H22 "Analog Processing / NORM_X and SCALE_X" (aprox. 02:11-02:38 configurar el módulo y el canal analógico; 09:28-10:06 rango del valor analógico (27648); 15:47-15:56 escalado (SCALE)) [minutos aproximados: el subtítulo automático del video está mal reconocido]; H07, 04:27 (uso de arreglos).
- **Archivo**: `modulos/M04-L12-arreglos-bucles-analogicas.md`

#### L13. Elegir lenguaje, SCL dentro de LAD y librerías con tipos versionados

- **Objetivo**: elegir LAD, SCL (o GRAPH) según el caso, insertar redes SCL dentro de LAD y guardar objetos estándar como tipos de librería con versiones.
- **Prerrequisitos**: L06, L12, L09.
- **Ejemplo en PLCSIM**: el mismo cálculo en LAD y en una red SCL dentro de LAD; actualizar una versión del tipo `FB_Valve` y ver cómo se actualizan las instancias.
- **Práctica**: crear la librería de proyecto del curso con `FB_Conveyor`, `FB_Valve` y sus UDT como tipos versionados; tabla de decisión "qué lenguaje para qué".
- **Errores comunes previstos**: escribir todo en SCL porque "es más moderno" (el técnico de planta no lo lee); librería sin versionado; editar una instancia en lugar del tipo; copiar y pegar bloques entre proyectos sin librería.
- **Quiz**: criterios para elegir LAD o SCL; diferencia entre copia maestra y tipo; qué ocurre al liberar una versión; ventajas de la librería global.
- **Fuentes previstas**: S09 (2.3, 3.6.7, 3.7), S10 (4.6 librerías), B01, K04.
- **Bee**: cap. 4, págs. 94-115 (lenguajes y cómo elegir); cap. 1, págs. 19-31 (instrucciones y librerías).
- **Hegamurl**: H07, 00:27 (SCL solo para funciones específicas, opinión del autor).
- **Archivo**: `modulos/M04-L13-elegir-lenguaje-y-librerias.md`

---

### M05 — Pruebas y diagnóstico con PLCSIM

#### L14. S7-PLCSIM V21: instancias, SIM tables y secuencias de prueba

- **Objetivo**: simular la CPU en PLCSIM V21, estimular entradas con SIM tables y automatizar casos de prueba con secuencias, incluyendo las novedades de V21 (Activity Log, Global Properties, secuencias en tabla).
- **Prerrequisitos**: L03, L04 (se usa desde M02 de forma básica; aquí se formaliza).
- **Ejemplo en PLCSIM**: tres casos de prueba como secuencias: ciclo normal, botella faltante, sensor de nivel congelado; revisar el Activity Log.
- **Práctica**: plan de pruebas de la estación con al menos 6 casos (normal, falla, paro, reinicio), cada uno como secuencia de PLCSIM.
- **Errores comunes previstos**: probar solo el "camino feliz"; dejar activada la simulación en el proyecto y luego intentar conectarse a una CPU real (la simulación deshabilita otras interfaces); confundir PLCSIM con PLCSIM Advanced; no guardar el workspace de simulación; más de una secuencia activa.
- **Quiz**: diferencia PLCSIM vs PLCSIM Advanced; qué hace una SIM table que no hace una tabla de observación; cómo se dispara una secuencia; qué registra el Activity Log.
- **Fuentes previstas**: S05, H09, H10, H02, B01, S02 (límites de simulación con protección de copia).
- **Bee**: cap. 7, págs. 213-236 (PLCSIM, watch tables, capa de mapeo de entradas, interfaz de simulación, proteger salidas).
- **Hegamurl**: H09 "PLC Simulation (PLCSIM S7-1500 V20)", 00:59-01:55 (variantes de PLCSIM), 06:45-08:38 (comunicación externa deshabilitada), 15:21-16:17 (SIM tables), 17:15 (workspace); H10 "PLC Simulation Sequences", 03:46-04:44 (crear secuencia), 10:28-12:25 (secuencia de inicialización); H02, 10:15 (cargar tags del proyecto) y 14:59 (secuencias, versión V15).
- **Archivo**: `modulos/M05-L14-plcsim-v21-pruebas.md`

#### L15. Tablas de observación y forzado, Trace y comparación online/offline

- **Objetivo**: monitorear y modificar valores con tablas de observación (incluido el control con valores con nombre de V21), forzar solo cuando procede, grabar un Trace y comparar online/offline.
- **Prerrequisitos**: L14.
- **Ejemplo en PLCSIM**: grabar un Trace del llenado (válvula, nivel, estado) y encontrar un retardo; modificar un parámetro de receta desde una tabla de observación; comparar el proyecto con la CPU simulada después de un cambio no descargado.
- **Práctica**: tabla de observación "de mantenimiento" de la estación (agrupada y comentada); Trace del ciclo completo; reporte de comparación online/offline.
- **Errores comunes previstos**: dejar forzados activos; forzar en lugar de corregir la lógica; modificar valores sin saber en qué punto del ciclo se escriben (triggers); creer que un valor modificado se queda (lo sobrescribe el programa); descargar sin comparar antes.
- **Quiz**: diferencia entre modificar y forzar; qué indica la CPU cuando hay un forzado activo; para qué sirve un trigger de observación; qué muestra la comparación online/offline; cuándo usar Trace en lugar de tabla de observación.
- **Fuentes previstas**: S13 (temas de V20: watch/force, triggers, comparación), S01 (NVT en watch tables, Trace de eventos), S09 (2.10.2 comentarios en tablas), B01. Menús: "[verificado en V20, pendiente confirmar en V21]" hasta leer las páginas V21 en Fase 2.
- **Bee**: cap. 7, págs. 220-223 (watch tables y forzado); cap. 1, págs. 31-35 (entorno de prueba online, breakpoints, call hierarchy).
- **Hegamurl**: H02, 06:22 (online y monitoreo); H14, 05:38 (referencias cruzadas en diagnóstico).
- **Archivo**: `modulos/M05-L15-watch-force-trace-compare.md`

#### L16. Diagnóstico de fallas: buffer, OB de error, eventos de hardware simulados y tipos de descarga

- **Objetivo**: leer el buffer de diagnóstico, provocar fallas de módulo/estación en PLCSIM, programar la reacción en OB de error, y elegir entre descarga normal, descarga sin reinicialización ("Keep actual values" en V21) y snapshots.
- **Prerrequisitos**: L15, L02.
- **Ejemplo en PLCSIM**: disparar la falla de un módulo de E/S con un evento de hardware de PLCSIM, ver la entrada en el buffer, la reacción del OB de error y la alarma; "reparar" y verificar recuperación.
- **Práctica**: rutina de diagnóstico de la estación (qué hace la máquina cuando falla una tarjeta); prueba de descarga de un cambio estructural de DB conservando valores (si la CPU de referencia lo permite) y uso de snapshot.
- **Errores comunes previstos**: CPU que pasa a STOP por no tener el OB de error; ignorar el buffer y "adivinar"; descargar con reinicialización y perder datos de producción; suponer que "Keep actual values" aplica a cualquier cambio (no aplica a cambios de tipo, longitud de String, dimensión de arreglo ni retentividad).
- **Quiz**: qué guarda el buffer de diagnóstico; qué OB atiende la falla de un rack/estación; requisitos de "Keep actual values" en V21; para qué sirve un snapshot; qué eventos de hardware puede simular PLCSIM.
- **Fuentes previstas**: S01 (Keep actual values, [fuente única]), S02 (borrado de snapshots), S09 (2.14 STOP por errores, 3.2.8), H11, B01.
- **Bee**: cap. 13, págs. 336-358 (descargas, acciones de carga, retentivos, descarga sin reinicialización, snapshots, upload).
- **Hegamurl**: H11 "PLC Simulation Hardware Events", 00:57-01:55 (tipos de eventos), 05:47-06:42 (provocar falla), 07:39 (reparar), 11:25 (OB de error), 09:31 (PLCSIM se cuelga: guardar trabajo antes).
- **Archivo**: `modulos/M05-L16-diagnostico-y-descargas.md`

---

### M06 — HMI con WinCC Unified

#### L17. Primera HMI WinCC Unified conectada a PLCSIM

- **Objetivo**: agregar un panel Unified, configurar la conexión con la PLC, crear tags y una pantalla de operación, y simular HMI + PLC en la PC.
- **Prerrequisitos**: L08, L14.
- **Ejemplo en PLCSIM**: arrancar primero la simulación de WinCC Unified y después PLCSIM; operar la banda desde el navegador (https://localhost) y ver el efecto en la CPU simulada.
- **Práctica**: pantalla principal de la estación con estados, botones de marcha/paro y nivel del tanque, ligada al DB de interfaz HMI.
- **Errores comunes previstos**: arrancar las simulaciones en orden inverso; ligar la HMI a marcas o entradas físicas en vez de a un DB de interfaz; botones que escriben 1 sin regresarlo a 0; tags HMI renombrados que ya no coinciden; no configurar usuario y no poder entrar al runtime.
- **Quiz**: orden de arranque de la simulación; qué pasa sin licencia de runtime; por qué un DB de interfaz HMI; diferencia entre tag HMI interno y externo; ciclo de adquisición.
- **Fuentes previstas**: S06 ([fuente única] orden de arranque y modo demo), S01, S03, H05, B01.
- **Bee**: cap. 9, págs. 256-270 (entorno HMI; en Bee con Comfort Panel); cap. 14, págs. 360-369 (conexiones, simular una HMI Unified).
- **Hegamurl**: H05 "HMI/TP Integration" (Comfort, V15), 04:23 (conexión), 06:22 (tags), 11:18-13:13 (eventos de botón), 17:15 (campo E/S), 22:15-26:21 (simulación con PLCSIM). Diferencias con Unified señaladas en la lección.
- **Archivo**: `modulos/M06-L17-hmi-unified-primera-pantalla.md`

#### L18. Navegación, plantillas y faceplates ligados a UDT

- **Objetivo**: diseñar una navegación clara (pantallas, popups) y crear un faceplate reutilizable para el objeto estándar (válvula/banda) ligado a su UDT.
- **Prerrequisitos**: L17, L09.
- **Ejemplo en PLCSIM**: abrir el faceplate de cada válvula desde la pantalla principal y operar cada instancia de forma independiente.
- **Práctica**: estructura de pantallas de la estación (Principal, Manual, Recetas, Alarmas, Diagnóstico) y faceplate de válvula con modos Auto/Manual.
- **Errores comunes previstos**: copiar y pegar objetos en vez de faceplate; faceplates con tags fijos en lugar de interfaz; navegación sin regreso; demasiada información por pantalla; ignorar la diferencia de faceplates Comfort vs Unified.
- **Quiz**: qué es un faceplate y su interfaz; cómo se liga a un UDT; ventajas de una plantilla de pantalla; cómo se cambia de pantalla en Unified.
- **Fuentes previstas**: S01 (faceplates y thresholds en Unified V21), S03 (propiedad "Aussetzbar" de faceplates), B01, K05 (HMI después de PLC). Menús de Unified: verificar en Fase 2.
- **Bee**: cap. 10, págs. 272-290 (propiedades, eventos, scripts); cap. 11, págs. 292-304 (faceplates V17); cap. 12, págs. 306-310 (navegación).
- **Hegamurl**: H05, 14:14 (switch) y 20:13 (tags HMI); H26 "HMI Faceplates Part 3 - UDT implementation" (02:13 crear la UDT (start, stop, nivel de apertura); 05:53 llevar la UDT a la librería del proyecto para que la HMI la vea; 07:19 elegir la UDT en la interfaz del faceplate; 12:27 liberar versión y ligar cada instancia a su válvula).
- **Archivo**: `modulos/M06-L18-navegacion-y-faceplates.md`

#### L19. Alarmas: discretas, analógicas, clases y alarmas desde el PLC

- **Objetivo**: configurar alarmas discretas y analógicas, clases y acuse en Unified, usar los nuevos objetos de V21 (alarm indicator, alarm line) y entender las alarmas generadas desde el PLC.
- **Prerrequisitos**: L17.
- **Ejemplo en PLCSIM**: provocar atasco, nivel alto y falla de módulo; verificar llegada, acuse y salida de cada alarma en el runtime simulado.
- **Práctica**: catálogo de alarmas de la estación (texto, clase, causa, acción para el operador) y su configuración.
- **Errores comunes previstos**: textos de alarma inútiles ("Error 3"); una sola clase para todo; alarmas que no se pueden acusar o que se acusan solas; bits de alarma reutilizados; no distinguir advertencia y falla.
- **Quiz**: diferencia alarma discreta y analógica; qué define una clase de alarma; qué tipos de datos acepta una alarma discreta en V21; qué muestra un alarm indicator; qué es una alarma generada en el PLC.
- **Fuentes previstas**: S01 (alarm indicator, alarm line, alarmas discretas con enteros, thresholds), S03 (notas de alarmas en Unified), H06, B01 (supervisiones ProDiag/PLC-driven).
- **Bee**: cap. 12, págs. 310-330 (controles de alarma, clases, alarm tags, alarmas desde PLC, supervisiones).
- **Hegamurl**: H06 "HMI Easy Alarms" (Comfort, V15), 03:27-04:26 (alarmas discretas), 06:30 (clase), 12:23 (acuse), 13:18-16:24 (analógicas).
- **Archivo**: `modulos/M06-L19-alarmas-unified.md`

---

### M07 — PROFINET e integración

#### L20. PROFINET básico: IP, nombre de dispositivo, GSDML y topología

- **Objetivo**: configurar una red PROFINET con un IO device (p. ej. ET 200SP), asignar IP y nombre de dispositivo, instalar un GSDML de terceros y entender la topología.
- **Prerrequisitos**: L03.
- **Ejemplo en PLCSIM**: periferia descentralizada configurada en el proyecto; simular la falla de la estación (evento de hardware) y ver el diagnóstico (enlaza con L16). Lo que PLCSIM no reproduce (asignación real del nombre en el equipo) se explica con capturas y documentación.
- **Práctica**: pasar las E/S de la estación a una ET 200SP; instalar un GSDML de ejemplo (fabricante de variador o válvulas) y revisar su versión.
- **Errores comunes previstos**: confundir dirección IP con nombre de dispositivo; nombres de dispositivo duplicados o que no coinciden con el proyecto; GSDML de versión equivocada; olvidar que PLCSIM no sustituye la puesta en marcha de red real.
- **Quiz**: qué identifica a un IO device en PROFINET; partes del nombre de archivo GSDML; qué pasa si el nombre no coincide; qué se puede probar en PLCSIM y qué no.
- **Fuentes previstas**: S15, S14, S20 (PROFINET en la progresión oficial), H03, H11, B01. Menús de asignación de nombre: "[pendiente confirmar en V21]".
- **Bee**: cap. 14, págs. 360-364 (conexiones, Devices & networks).
- **Hegamurl**: H03, 02:25 (CPU con PN); H11, 00:57-01:55 (falla de estación simulada).
- **Archivo**: `modulos/M07-L20-profinet-basico.md`

#### L21. Comunicación PLC-PLC con I-device

- **Objetivo**: configurar una CPU como I-device con áreas de transferencia, en el mismo proyecto y exportada como GSD para otro proyecto; conocer alternativas (PUT/GET, Open User Communication) solo a nivel de criterio.
- **Prerrequisitos**: L20, L08.
- **Ejemplo en PLCSIM**: dos instancias de PLCSIM (estación de llenado + línea/supervisor) intercambiando estado y receta. El intercambio I-device entre dos instancias de PLCSIM estándar no está confirmado en V21; si no funciona, la práctica se limita a configuración, compilación y validación de cada lado contra el contrato. PLCSIM Advanced **no** es alternativa: su manual indica que no simula PROFINET IO ni I-device (S19, V6.0 Upd1 03/2024, 2.7.1).
- **Práctica**: el supervisor envía la receta y recibe conteo y estado de la estación; exportar el I-device como GSD.
- **Errores comunes previstos**: áreas de transferencia con longitudes distintas en ambos lados; confundir entradas y salidas desde el punto de vista de cada CPU; usar PUT/GET sin considerar seguridad; no documentar el mapa de intercambio.
- **Quiz**: qué es un I-device; qué es un área de transferencia; cuándo exportar como GSD; ventajas del I-device frente a PUT/GET.
- **Fuentes previstas**: S14, S15, H21, H09 (PLCSIM soft bus entre dispositivos simulados).
- **Bee**: sin capítulo equivalente (Bee no cubre I-device); usar cap. 14, págs. 360-362 como repaso de conexiones.
- **Hegamurl**: H21 "IO-Devices / PLC-PLC Communication" (aprox. 07:01-08:04 activar el modo I-device y las áreas de transferencia; 09:03-09:53 qué salida del controlador llega a qué entrada del dispositivo) [minutos aproximados: el subtítulo automático del video está mal reconocido]; H09, 09:35 (PLCSIM soft bus).
- **Archivo**: `modulos/M07-L21-plc-plc-i-device.md`

---

### M08 — Proyecto final y portafolio

#### L22. Especificación, arquitectura y plan de pruebas del proyecto final

- **Objetivo**: escribir la especificación funcional de la estación, cerrar la arquitectura de software y ejecutar un plan de pruebas completo en PLCSIM.
- **Prerrequisitos**: L10, L15, L19 (idealmente L21).
- **Ejemplo en PLCSIM**: ejecución del plan de pruebas completo (secuencias de L14 + Trace de L15 + fallas de L16 + HMI de M06) con registro de resultados.
- **Práctica**: documento de especificación (alcance, lista de E/S, máquina de estados, modos, alarmas, interbloqueos), diagrama de arquitectura de bloques y matriz de pruebas con evidencia.
- **Errores comunes previstos**: especificar después de programar; pruebas sin criterio de aceptación; no probar paro/reinicio a mitad de ciclo; tratar el paro de emergencia como función de seguridad hecha en lógica estándar (fuera de alcance; se documenta como limitación).
- **Quiz**: qué debe contener una especificación funcional; qué es un criterio de aceptación; cómo se documenta una prueba; por qué el paro de emergencia real necesita tecnología de seguridad.
- **Fuentes previstas**: S10, S09, K03, K04, S20, B01, H12 (fallas típicas que una revisión debe atrapar).
- **Bee**: cap. 6, págs. 184-211 (planeación de interfaces estándar); cap. 15, págs. 394-400 (documentación y soporte).
- **Hegamurl**: H10, 10:28-12:25 (secuencias de inicialización para pruebas repetibles).
- **Archivo**: `modulos/M08-L22-proyecto-final-especificacion-y-pruebas.md`

#### L23. Portafolio en GitHub: SIMATIC SD, README, diagramas y video demo

- **Objetivo**: publicar el proyecto en GitHub de forma profesional, usando la exportación de texto SIMATIC SD de V21 para que el código sea legible y versionable, más el archivo .zap como respaldo.
- **Prerrequisitos**: L22.
- **Ejemplo en PLCSIM**: grabación del video demo con PLCSIM + HMI Unified simulada ejecutando el ciclo y una falla.
- **Práctica**: repositorio con README, diagrama de arquitectura, lista de E/S, máquina de estados (mermaid), resultados de pruebas, manual de operador HMI, fuentes SIMATIC SD (`.s7dcl`/`.s7res`) y enlace al video.
- **Errores comunes previstos**: subir solo el archivo binario del proyecto (nadie lo puede leer sin TIA); subir licencias, claves o librerías de terceros; README sin instrucciones para reproducir; commits sin mensaje útil; no anotar la versión exacta de TIA.
- **Quiz**: qué archivos genera SIMATIC SD por bloque; qué lenguajes exporta V21 en SIMATIC SD; qué no debe ir en el repositorio; qué debe tener el README para un reclutador.
- **Fuentes previstas**: S01 (SIMATIC SD V21), S02 y S04 (V21.1 agrega hardware), S03 (preparar para SIMATIC SD al actualizar), H15, K03.
- **Bee**: cap. 15, pág. 399 (archivo de documentación).
- **Hegamurl**: H15, 01:25 (archivar proyecto para respaldo).
- **Archivo**: `modulos/M08-L23-portafolio-github.md`

---

### M09 — IA en automatización (flujo seguro de solo lectura)

#### L24. MCP, TIA Portal Openness, Talk2Tia y Eigen Engineering Agent: qué son y qué riesgos tienen

- **Objetivo**: explicar la cadena modelo de IA → cliente MCP → servidor MCP (Talk2Tia) → API Openness → TIA Portal, comparar con la oferta oficial de Siemens (Eigen Engineering Agent, antes Engineering Copilot TIA) y analizar riesgos.
- **Prerrequisitos**: L22.
- **Ejemplo en PLCSIM**: ninguno ejecutable; análisis de un caso documentado: el video de Hegamurl donde la IA genera SCL para una estación simulada y comete errores (botones NC, condición de carrera).
- **Práctica**: matriz de riesgos (qué puede hacer cada herramienta: leer, escribir, compilar, descargar; quién lo publica; licencia; requisitos) y política personal de uso de IA para ingeniería.
- **Errores comunes previstos**: creer que el código generado "ya funciona" porque compila; dar a la IA acceso de escritura y descarga; conectar el servidor a una red con CPU reales; confiar en descripciones de herramientas de servidores no confiables; no leer la licencia y el aviso de responsabilidad; olvidar cancelar una prueba que se convierte en suscripción anual.
- **Quiz**: qué es MCP y sus tres primitivas; qué requisito de Windows exige Openness; qué incluye y qué excluye el perfil de solo lectura de Talk2Tia; quién publica Talk2Tia y bajo qué licencia; qué ofrece el Eigen Engineering Agent y cómo se obtiene.
- **Fuentes previstas**: O03, S07, S08, O01, O02, S18, S01, S04, K06, H12, O04.
- **Bee**: sin equivalente (libro anterior a estas herramientas).
- **Hegamurl**: H12 "FREE AI-Code Generation", 01:30 (lista de E/S como contexto), 13:03 (la IA no consideró paros NC), 17:03 (condición de carrera), 17:34 ("no es un reemplazo completo").
- **Archivo**: `modulos/M09-L24-ia-mcp-openness-talk2tia.md`

#### L25. Laboratorio seguro: análisis de solo lectura con Talk2Tia sobre una copia en PLCSIM

- **Objetivo**: ejecutar un flujo de IA de solo lectura que revise el proyecto final (estructura, guía de estilo, referencias cruzadas, comparación online con PLCSIM) sin posibilidad de escribir ni descargar, con revisión humana de cada propuesta.
- **Prerrequisitos**: L24, L15.
- **Ejemplo en PLCSIM**: la IA lee bloques y tags de la copia del proyecto, consulta la comparación online contra la instancia de PLCSIM y produce un reporte; el alumno decide qué corregir, lo corrige a mano en la copia y lo prueba en PLCSIM.
- **Práctica** (flujo seguro, obligatorio):
  1. Recuperar el .zap del proyecto final en una carpeta separada ("copia para IA"); el original no se abre durante el laboratorio.
  2. PC sin conexión a redes con CPU reales; la interfaz online del proyecto apunta solo a PLCSIM.
  3. Talk2Tia con `"profile": "readonly"` y además `"deny": ["plc_download"]` como segunda barrera; sin sección `plcs` (ninguna IP real para la Web API); verificar con `talk2tia --doctor`.
  4. Pedir a la IA análisis, nunca cambios: revisión de nombres contra la guía de estilo, escrituras múltiples, bloques sin comentario, diferencias online/offline.
  5. Cada hallazgo se revisa a mano; los cambios los hace el alumno en la copia, se prueban en PLCSIM y se registran en el repositorio con su commit.
  6. Bitácora: qué preguntó, qué respondió la IA, qué se aceptó o rechazó y por qué.
- **Errores comunes previstos**: usar el perfil completo "para ir más rápido"; olvidar que el perfil de solo lectura sí permite ir online (por eso el destino debe ser solo PLCSIM); abrir el proyecto original; aceptar el reporte sin verificarlo; compartir proyectos de clientes con servicios de IA externos.
- **Quiz**: cuáles son las dos barreras que impiden la descarga en la configuración del laboratorio; por qué se trabaja sobre una copia recuperada; qué hace `talk2tia --doctor`; qué principio de MCP exige consentimiento antes de invocar herramientas; qué evidencia queda en el repositorio.
- **Fuentes previstas**: O01, O02 ([fuente única] detalles del perfil), O03, S07, S08, H12, S06/S05 (simulación como destino).
- **Bee**: sin equivalente.
- **Hegamurl**: H12, 08:48-10:39 (importación de fuente externa y generación de bloques: lo que en este laboratorio NO se hace con IA, se hace a mano).
- **Archivo**: `modulos/M09-L25-laboratorio-ia-solo-lectura.md`

---

## 5. Proyecto final

### Máquina propuesta: estación de llenado y tapado de botellas

Elegida porque combina todo el alcance sin hardware y se parece a lo que una integradora entrega en México (alimentos y bebidas, cosmética, farmacéutica):

- **Discretas**: banda transportadora (motor), stopper, sensores de presencia B1-B3, cilindro de tapado con sensores de fin de carrera, botones de marcha/paro/reset, selector Manual/Auto, señal de paro de emergencia (simulada como entrada estándar; se documenta que una máquina real exige tecnología de seguridad, fuera de alcance).
- **Analógicas**: nivel del tanque (escalado en SCL), tiempo o volumen de llenado por receta.
- **Estructura**: `FB_Conveyor`, `FB_Valve`, `FB_Cylinder` (tapadora y stopper), `FB_Tank` como objetos estándar con UDT, coordinados por `FB_Station`; secuencia principal como máquina de estados con estados con nombre.
- **HMI Unified**: pantallas Principal, Manual, Recetas, Alarmas y Diagnóstico; faceplates; alarmas con clases.
- **Red**: E/S en una ET 200SP por PROFINET; I-device con un "supervisor de línea" (`PLC_Supervisor`); el intercambio entre dos instancias de PLCSIM no está confirmado en V21 y PLCSIM Advanced no simula I-device (D3, S19).
- **Diagnóstico**: OB de error, buffer, alarmas por falla de módulo/estación simulada.

### Entregables de portafolio (repositorio GitHub)

| Entregable | Contenido |
|---|---|
| README | Qué hace la máquina, versión exacta de TIA/PLCSIM, cómo reproducir la simulación, capturas, enlace al video. |
| Diagrama de arquitectura | Bloques (OB/FB/FC/DB/UDT) y flujo de datos PLC-HMI-supervisor (mermaid). |
| Lista de E/S | Tabla con tag, dirección, tipo, descripción y estado eléctrico normal. |
| Máquina de estados | Diagrama mermaid + tabla de transiciones y salidas por estado. |
| Pruebas en PLCSIM | Matriz de casos con criterio de aceptación, resultado y evidencia (secuencias, Trace, capturas). |
| Manual de operador HMI | Pantallas, modos, alarmas y qué hacer ante cada una. |
| Código fuente | Exportación SIMATIC SD (`.s7dcl`/`.s7res`) de bloques y tipos + .zap del proyecto como respaldo. |
| Bitácora de IA | Resultado del laboratorio L25 (qué se aceptó/rechazó). |
| Video demo | 3-5 minutos: ciclo normal, falla y recuperación, alarmas en la HMI. |

---

## 6. Supuestos y decisiones abiertas (para tu aprobación)

| # | Tema | Opciones | Recomendación | Por qué / qué falta verificar |
|---|---|---|---|---|
| D1 | CPU de referencia | (a) S7-1500 (p. ej. CPU 1511-1 PN) · (b) S7-1200 G2 (p. ej. 1214C) · (c) ambas | (a) S7-1500 como base, con recuadros de diferencias para S7-1200 G2 | "Keep actual values" de V21 exige S7-1500 FW V4.1 (S01); el diagnóstico Web API de Talk2Tia soporta S7-1500/G2/PLCSIM Advanced (O02); PLCSIM V21 simula ambas (S05, S17). Falta confirmar qué firmware de CPU ofrece V21 para el modelo elegido. |
| D2 | HMI | (a) WinCC Unified (Unified Comfort Panel o PC) · (b) WinCC Comfort clásico | (a) Unified como línea principal; Comfort solo como nota para mantenimiento de equipos existentes | Siemens dedica V21/V21.1 a facilitar la transición a Unified (S01, S02); Comfort sigue en V21 (S03). Bee y Hegamurl usan Comfort, así que el curso marcará diferencias. La simulación de Unified requiere el runtime Unified instalado; sin licencia corre en modo demo (S06). |
| D3 | Simulador | (a) S7-PLCSIM (incluido con STEP 7 según Hegamurl) · (b) S7-PLCSIM Advanced | (a) en todo el curso; (b) no sirve para L21 porque no simula PROFINET IO ni I-device (S19, 2.7.1); solo se menciona como opción para servidor web, Web API (L25) y comunicación TCP/IP entre instancias | No verificado: licencia de PLCSIM V21 (solo H02/H09) y comunicación I-device entre dos PLCSIM estándar. Corregido el 2026-12-22 con S19 V6.0 Upd1 (antes decía que Advanced era opcional para L21). PLCSIM Advanced V8.0 con G2 es [fuente única] (S21). |
| D4 | Versión de TIA | (a) V21 · (b) V21.1 | (b) V21.1 si es lo que ofrece el trial; el curso marca lo que sea exclusivo de V21.1 | V21.1 es la versión vigente desde nov-2026 (S04). Talk2Tia declara V21; Openness dice que apps V21 corren en V21.1 (S07), sin confirmación del autor. Si Talk2Tia no funciona en V21.1, L25 se hará con V21 o se limitará a la parte conceptual. |
| D5 | Licencias | (a) Trial de 21 días · (b) Licencia de empresa/escuela (SCE) · (c) Comprar | Planear el curso en bloques: hacer M01-M05 con trial y reservar el resto para cuando tengas acceso estable, o conseguir licencia por la integradora o la universidad | El trial de V21.1 de 21 días solo se confirmó por buscador; no se verificó si incluye la opción TIA Portal Openness (necesaria para Talk2Tia). Las licencias de prueba son para uso no productivo. |
| D6 | Tamaño del curso | 25 lecciones / 9 módulos (la guía Deep sugiere 12-18 lecciones y 4-7 módulos; el brief permite 18-26) | Mantener 25 | El alcance pide 9 áreas distintas (fundamentos, Ladder, estructura, SCL, HMI, diagnóstico, redes, proyecto, IA). Agruparlas en 7 módulos mezclaría temas que se evalúan por separado. |
| D7 | Idioma de la interfaz | TIA en inglés · TIA en español | Inglés, con términos en español en el texto | Así se usa en la industria en México y coincide con Bee y Hegamurl. |
| D8 | Safety | Mencionar · Profundizar | Solo mencionar (paro de emergencia como señal estándar simulada, con advertencia) | Fuera de alcance por el brief. |
| D9 | GRAPH | Demostración en L10 · Lección propia | Solo demostración | La máquina de estados con CASE es más portable y legible para el alumno que viene de Rockwell; GRAPH se ve en Bee cap. 5 y Hegamurl H08. |
| D10 | Simulación 3D (Factory I/O u otras) | Incluir · Excluir | Excluir | No se investigó; Hegamurl la usa en H12, pero no es necesaria para los criterios de éxito. |
| D11 | Máquina del proyecto final | Estación de llenado y tapado · otra (p. ej. clasificadora por color, mezcladora) | Estación de llenado y tapado | Cubre discretas, analógicas, secuencia, recetas, alarmas y red. Se acepta cambiarla si prefieres una máquina parecida a la de la integradora a la que aplicarás. |
| D12 | Requisitos de PC | — | Windows 10/11 x64 | No se leyeron los requisitos de sistema de V21; se verificarán en L01. |

---

### Decisiones finales aprobadas por el usuario (2026-12-21)

- **Aprobado**: inventario, skill tree y temario ("aprobado, sigue"), con D1, D3 y D6-D12 como se propusieron.
- **D2 (cambio)**: Unified sigue como HMI principal y se agrega la lección puente **L19A. Puente a WinCC Comfort: mantener y modificar Comfort Panels en planta** (`modulos/M06-L19A-puente-wincc-comfort.md`, prerrequisitos L17-L19). Total: 26 lecciones.
- **D4 (cambio)**: el curso se basa en **TIA Portal V21**, no V21.1: es la versión instalada del usuario y la única que declara Talk2Tia. Lo exclusivo de V21.1 se menciona como "disponible en V21.1, no en tu V21".
- **D1 (cambio)**: la licencia del usuario es **STEP 7 Basic**, así que la CPU de referencia pasa a ser **S7-1200 G2** (CPU 1214C G2). Lo exclusivo de S7-1500 se marca como tal.
- **D2 (ajuste por licencia)**: la HMI se define según lo que cubra WinCC Basic en V21 (a verificar: Basic Panels / Unified Basic Panels); L19A se mantiene.
- **D4 (corrección final)**: el entorno real del usuario es **TIA Portal V20 + S7-PLCSIM V20 + STEP 7 Basic**. El curso se ejecuta en V20 y marca en cada lección qué cambia en V21 (recuadros "En V21:"). L25 queda condicionada a instalar V21 (Talk2Tia solo V21).
- **D1/D2/D5 (corrección final de licencias)**: el usuario tiene todas las ediciones (STEP 7 Professional, WinCC Comfort/Unified, S7-PLCSIM). CPU base S7-1500 con recuadros para S7-1200 G2; HMI Unified Comfort; L19A práctica completa con Comfort Panel. D4 (versión) en espera de confirmación.
- **D5 (cambio)**: el usuario tiene **licencia completa de TIA Portal V21** (no trial). Se eliminan las consideraciones de vencimiento; L01 revisa qué productos cubre la licencia y que la opción Openness esté instalada.

Fase 1 lista para revisión. Cuando escribas "aprobado, sigue" (con los cambios que quieras en las decisiones D1-D12), se escriben las lecciones en `modulos/`, una por archivo.
