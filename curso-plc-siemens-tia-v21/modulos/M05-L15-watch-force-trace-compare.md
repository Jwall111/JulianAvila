# L15. Tablas de observación y forzado, Trace y comparación online/offline

> Módulo M05 · Prerrequisitos: L14 · Duración estimada: 3-4 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

- Crear una tabla de observación (Watch table) de mantenimiento y modificar valores con y sin disparador (trigger).
- Distinguir modificar de forzar, forzar solo periferia y quitar un forzado de forma segura.
- Detener la ejecución de un bloque SCL con un punto de parada (breakpoint) y avanzar paso a paso, una herramienta de S7-1500.
- Grabar un Trace del llenado y medir un retardo en la gráfica.
- Comparar el proyecto offline con la CPU simulada antes de descargar.

## Prerrequisitos

- L14: `PLC_Estacion` (CPU 1511-1 PN) corriendo en S7-PLCSIM con la secuencia `SEQ_01_CicloNormal`.
- L08 y L12: `DB_Recipe` y `FB_Tank` existen (el Trace usa el nivel del tanque).

## Por qué importa

En mantenimiento ya viviste esto: alguien "puenteó" un sensor, se fue el turno y nadie lo quitó. En TIA Portal el equivalente es un forzado olvidado, y es una de las causas clásicas de accidentes y de horas perdidas de diagnóstico. En Studio 5000 tenías el indicador de "Forces" en la barra del controlador; en TIA Portal el forzado vive en la CPU, no en la tabla, y cerrar la tabla no lo quita.

La segunda razón es la evidencia. Una tabla de observación te dice el valor ahora; un Trace te dice qué pasó ciclo a ciclo, que es lo que necesitas para encontrar un retardo o una condición de carrera. Y la comparación online/offline es tu seguro antes de cualquier descarga: te dice qué hay en la CPU que no está en tu proyecto, y al revés.

## Tablas de observación: monitorear y modificar

**Crear la tabla** (verificado en V21, S53): en la vista de proyecto, abre la CPU en el árbol del proyecto, carpeta **"Watch and force tables"** > doble clic en **"Add new watch table"**. En la columna "Name" o "Address" escribes el tag; en "Display format" eliges el formato.

Comandos de modificación que Siemens documenta en V21 (S53, "Introduction to modifying tags"):

| Comando | Qué hace | Detalle importante |
|---|---|---|
| Modify to "0" / Modify to "1" | Pone el operando seleccionado en 0 o 1 | Para bits |
| Modify now | Modifica de inmediato todos los operandos activados de la tabla | Una sola vez |
| Modify selection now | Modifica de inmediato solo lo seleccionado | Una sola vez |
| Modify with trigger | Modifica en un punto definido del ciclo | Solo en modo ampliado; no confirma si se ejecutó |
| Enable peripheral outputs | Quita el bloqueo de salidas de periferia para modificarlas en STOP | Solo modo ampliado, CPU en STOP y sin forzado activo. **No aplica a tu S7-1500** (ver abajo) |

Para **Modify with trigger** (S53): marca las filas, cambia a modo ampliado con el icono "Show/hide advanced settings columns", elige el modo en la columna "Modify with trigger" y ejecuta **Online > Modify > Modify with trigger**. Las opciones de disparo son: Permanent; Permanently, at start of scan cycle; Once only, at start of scan cycle; Permanently, at end of scan cycle; Once only, at end of scan cycle; Permanently, at transition to STOP; Once only, at transition to STOP.

Por qué importa el punto del ciclo (conecta con L02): si modificas un tag que el programa escribe en cada ciclo, en el siguiente ciclo el programa lo sobrescribe. Modificar es un "empujón" de un instante; si tu lógica escribe ese tag, el empujón dura nada. Eso no es una falla de TIA: es el ciclo de scan funcionando.

**"Enable peripheral outputs" y la S7-1500.** La página V21 de esta función dice textualmente que está disponible en la tabla de observación en modo ampliado "and only for CPUs of the S7-300/400 and S7-1200 family" (S84). No nombra a la S7-1500, así que con tu 1511-1 PN **no cuentes con modificar salidas en STOP**: para probar el cableado de una salida, la CPU debe estar en RUN con la lógica que la gobierna, o se usa la tabla de forzado (abajo) con el procedimiento de seguridad. Cuando sí está disponible (S7-1200), la función se desactiva sola si la CPU sale de STOP o se corta la conexión online (S84).

> **Si usas S7-1200 G2:** la página dice "S7-1200 family" sin nombrar a la G2 (S84), y las decisiones del curso (D1) la tratan como no soportada en la G2 [no verificado en una página V21]. Compruébalo: en modo ampliado, con la CPU en STOP, mira si el menú contextual de la tabla ofrece "Enable peripheral outputs".

Advertencias oficiales (S53): modificar no se puede deshacer; si modificas el mismo operando con valores distintos en varias tablas, gana el último; controlar salidas de periferia desde la tabla puede provocar un time-out y la CPU pasa a STOP.

**Novedad V21**: puedes controlar en la tabla de observación los tags de un tipo de datos con valores con nombre (named value data types) usando sus valores con nombre, por ejemplo escribir `FILL` en lugar de `30` (S01, What's new STEP 7) [fuente única, oficial]. Si en L10 declaraste los estados como tipo con valores con nombre, aprovéchalo.

## Tabla de forzado: solo periferia y con disciplina

Según Siemens V21 (S53, "Introduction for testing with the force table"):

- Forzar es asignar un valor **permanente**. Independientemente de la CPU, **solo se fuerza periferia**: entradas y salidas de periferia con `:P`, por ejemplo `"bottleAtFill":P`. Un `:P` no puede ser una marca (M).
- Para forzar: abre la tabla de forzado, escribe direcciones y valores, marca las casillas y ejecuta **Online > Force > Force all**; confirma con "Yes". Aparece una **"F" roja** en la primera columna.
- Para quitarlo: **Online > Force > Stop forcing**. La dirección forzada debe estar visible en la tabla de forzado activa.
- **Cerrar la tabla no detiene el forzado. Cortar la conexión online tampoco.**
- Antes de forzar, asegúrate de que nadie más esté forzando la misma CPU. En las CPU que tienen "Enable peripheral outputs" (no la S7-1500), mientras esa función está activa no se puede forzar (S84).

Y desde el lado del simulador: los valores forzados desde STEP 7 tienen prioridad sobre las operaciones de PLCSIM (S50, 6.2.3). Por eso, en L14 la primera casilla de la lista previa a cada sesión era "tabla de forzado vacía".

> Seguridad: en este curso solo modificas y fuerzas contra S7-PLCSIM. En una CPU real, modificar, forzar o descargar requiere el procedimiento de cambio de la planta y la autorización del responsable; Siemens advierte que un forzado incorrecto puede dañar personas y maquinaria (S53).

> Puente Studio 5000: en Logix forzabas y habilitabas los forces por controlador. En TIA el concepto equivalente es la tabla de forzado por CPU; la diferencia práctica es que en TIA solo fuerzas periferia (`:P`), no tags internos.

## Puntos de parada (breakpoints): ejecutar SCL paso a paso

Esta herramienta es una de las ventajas de tu CPU base. La ayuda V21 la titula "Testing with breakpoints (S7-300, S7-400, S7-1500)" (S83). Lo que documenta Siemens:

| Aspecto | Qué dice V21 (S83) |
|---|---|
| Qué hace | Ejecuta un bloque instrucción por instrucción. Activas los puntos de parada, la CPU corre hasta el primero y luego continúas con "Run" o "Run to cursor" (los modos de paso "Step over/into/out" son solo de S7-300/400) |
| Lenguajes | **STL y SCL**. LAD/FBD no se prueban directamente; sí el código SCL o STL insertado dentro de un bloque LAD/FBD |
| CPU y firmware | S7-1500 con firmware **V2.5 o superior** (tu 1511-1 PN con FW V4.1 cumple); los bloques compilados con versiones anteriores deben recompilarse |
| Cuántos | Puedes poner los que quieras en el código, pero cuántos se pueden **activar** a la vez depende de la CPU |
| Persistencia | Se pierden al cortar la conexión online y **no se guardan** en el proyecto |
| Validez en S7-1500 | El compilador optimiza el código; un punto de parada en código optimizado puede quedar marcado como "invalid". En SCL no se admiten al inicio o al final de estructuras de control (`END_IF`, `END_CASE`, `END_FOR`, etc.) |
| Tags | Hay una sección "Monitoring tags when the breakpoint is reached (S7-1500)" para ver valores en ese instante |

Siemens advierte que con puntos de parada **interfieres con el proceso en marcha** (S83). Su página de seguridad (la misma que cita L11) es concreta: al llegar a un punto de parada la CPU pasa a **HOLD**, las salidas **conservan su último estado sin ir a valores seguros**, el tiempo de ciclo puede crecer y no se deben usar con la planta en operación (S46). Por eso, en este curso, **solo contra PLCSIM**. En una máquina real, un programa detenido a la mitad deja salidas en un estado que nadie planeó.

El manual de PLCSIM V21 no menciona explícitamente puntos de parada con instancias simuladas [no verificado en PLCSIM]: el ejemplo de abajo es el experimento que lo confirma en tu instalación. Los comandos para poner, activar y borrar puntos de parada están en el editor de programa; sus secciones en la ayuda se llaman "Setting breakpoints", "Enabling breakpoints", "Deleting breakpoints" y "'Run to cursor' function" (S83), pero la ruta exacta de menú no se verificó [ruta no verificada en V21].

> **Si usas S7-1200 G2:** la sección de V21 nombra solo S7-300, S7-400 y S7-1500 (S83); no cuentes con puntos de parada en la G2. Tu herramienta será la tabla de observación con "Modify with trigger" y el Trace.

Consecuencia de diseño: el paso a paso existe solo para SCL/STL, otra razón para escribir en SCL la lógica que más vas a depurar (L11-L13).

## Trace: el osciloscopio de la PLC

El Trace graba señales en la CPU, ciclo a ciclo, y luego las ves en una gráfica. Datos de V21 para tu familia S7-1500 (S55, "Quantity structure" y páginas relacionadas):

| Aspecto | S7-1500 (tu 1511-1 PN, FW V4.1) | Nota |
|---|---|---|
| Traces instalados (máx.) | Al menos 42, según el tipo de CPU | El valor exacto de tu CPU lo marca TIA |
| Señales por configuración (máx.) | **64** desde firmware V3.0 (16 con firmware anterior) | Si copias una configuración a una CPU con menor límite, no se carga hasta borrar señales |
| Trace de largo plazo | Sí; desde STEP 7 V18, hasta dos grabaciones de largo plazo simultáneas | Útil para fallas intermitentes |
| Project trace | Sí (sección "Project trace (S7-1500)") | Usa la misma estructura de cantidades que el dispositivo |
| Áreas grabables | Imagen de proceso de entradas y salidas, marcas, DB, periferia | No se graban tags del área InOut de un FB |
| Momento de grabación | Al final del OB elegido, después del programa de usuario | "Recording levels" |
| Persistencia | La configuración se conserva al apagar; los valores grabados se pierden al reiniciar | "Lifetime..." |

Lo que no encontré en V21 es una página que confirme el Trace contra una instancia de S7-PLCSIM [no verificado en PLCSIM]. Pruébalo en el ejemplo; si tu simulación no lo admite, usa como plan B una tabla de observación con "Monitor with trigger" y anota los valores, o la evidencia del Activity Log de L14.

> **Si usas S7-1200 G2:** la tabla de V21 habla de "S7-1200" (desde FW V4.0): 21 traces instalados, **16 señales** por configuración, **sin** trace de largo plazo, y sin los tipos LWORD, LINT, ULINT, LTIME, LTOD y LDT (S55). No nombra por separado a la G2 [no verificado para G2], aunque la guía de migración de la G2 sí incluye pasar "Trace Tables" de una S7-1200 a la G2, lo que indica que la G2 tiene Trace (S16).

**Disparadores (trigger events)** documentados en V21 (S55): para bits, =TRUE, =FALSE, Rising edge, Falling edge; para números, Rising signal, Falling signal, In the range, Outside of the range, = bit pattern, <> bit pattern; para enteros, = value y <> value; y Value change para todos los tipos. Las detecciones de flanco necesitan al menos dos ciclos tras activar.

**Configuración**: la editas offline; online se muestra solo lectura (S55, "Layout of the trace user interface"). En la pestaña "Configuration" están las áreas Signals, Event recording y Recording conditions. La ruta exacta para crear un Trace nuevo en el árbol del proyecto y los nombres de los botones para transferirlo a la CPU y activarlo no aparecen como texto en las páginas V21 que leí [ruta no verificada en V21]: búscalos como iconos en la barra del editor de Trace.

**Novedad V21**: el Trace también puede registrar eventos de objetos tecnológicos de Motion Control V9.0 o superior (S01). No aplica a la estación, pero es de lo que te preguntarán si la integradora hace motion.

## Comparación online/offline

Verificado en V21 (página de la ayuda en español, S56): en el árbol del proyecto selecciona `PLC_Estacion` y en el menú contextual elige **"Comparar > offline/online"** (con la interfaz en inglés el comando equivalente es "Compare > Offline/online"). Si no hay conexión online, aparece el diálogo para establecerla. Se abre el **editor de comparación** (comparison editor) con:

- Símbolos de estado por objeto: idénticos, diferentes, solo offline, solo online, resultado desconocido (por ejemplo, por falta de derechos de acceso a una CPU protegida o carga con una versión anterior a V14), y criterio de comparación desactivado.
- Botones de barra: mostrar solo los objetos diferentes, iniciar comparación detallada (no disponible para todos los objetos), actualizar la vista, definir criterios de comparación y **ejecutar acciones** para sincronizar.
- Columnas útiles: sello de tiempo de interfaz y de código, lenguaje, memoria de carga y de trabajo.

Regla de integrador: **comparar antes de descargar, y guardar la evidencia.** Si en la CPU hay algo que no está en tu proyecto (por ejemplo, un cambio hecho en planta por otra persona), descargar lo borra.

## Ejemplo en PLCSIM

1. **Tabla de mantenimiento.** Crea `WT_Mantenimiento` con líneas de comentario como separadores: "Entradas", "Salidas", "Secuencia", "Receta". Agrega `startPb`, `stopPb`, `eStopOk`, `bottleAtFill`, `conveyorRun`, `fillValveOpen`, la variable de estado de `FB_Station` (dentro de `instStation`) y el tiempo de llenado de `DB_Recipe`. Activa "Monitor all". **Qué observar:** con `SEQ_01_CicloNormal` corriendo en PLCSIM, el estado avanza 10 → 20 → 30 → 40 → 50.
2. **Modificar un parámetro.** Cambia el tiempo de llenado en `DB_Recipe` con "Modify now". **Resultado esperado:** el siguiente llenado dura el nuevo tiempo. Ahora intenta modificar `fillValveOpen` a 1 en `IDLE`: **resultado esperado:** regresa a 0 en el siguiente ciclo, porque `FB_Valve` la escribe.
3. **Forzado controlado.** En una tabla de forzado nueva, fuerza `"bottleAtFill":P` = 1 y ejecuta "Force all". Observa la F roja. En la SIM table de PLCSIM pon `bottleAtFill` = 0: **resultado esperado:** el programa sigue viendo 1, porque el forzado manda. Cierra la tabla de forzado, vuelve a abrirla: el forzado sigue. Quítalo con "Stop forcing".
4. **Punto de parada en SCL.** Abre online el bloque SCL de `FB_Tank` (L12) o la región SCL de `FB_Station` donde se calcula el nivel o se evalúa el `CASE` de estados. Pon un punto de parada en la primera instrucción dentro de la rama de `FILL` (no en `END_CASE`, que no es válido) y actívalo. Corre `SEQ_01_CicloNormal`. **Qué observar:** si la ejecución se detiene en esa línea y ves los valores de los tags locales en ese instante (S83). Avanza con "Run" o "Run to cursor", luego desactiva y borra el punto de parada. **Si PLCSIM no lo permite** o el punto de parada sale como "invalid", anótalo en `ENTORNO.md`: es un resultado válido del experimento.
5. **Trace del llenado.** Configura un Trace con `fillValveOpen`, el nivel escalado de `FB_Tank` y el estado de la secuencia (con tu S7-1500 te sobran señales: hasta 64); grabación al final de `Main` (OB1); disparo "Rising edge" de `fillValveOpen`. Corre el ciclo normal. **Qué observar:** el tiempo entre el flanco de la válvula y el primer cambio del nivel. En PLCSIM ese retardo es el que tú simulaste; en planta sería el del proceso real.
6. **Comparación.** Cambia offline el comentario de una red de `FB_Station` y un valor de arranque de `DB_Recipe`, compila sin descargar y ejecuta la comparación offline/online. **Resultado esperado:** ambos objetos aparecen como diferentes; con la comparación detallada ves exactamente qué cambió.

## Práctica

1. Tabla `WT_Mantenimiento` agrupada y comentada (cada línea con comentario que diga qué es y qué valor es normal).
2. Trace del ciclo completo guardado en el proyecto, con una captura en `pruebas/evidencia/trace-llenado.png`.
3. Reporte `pruebas/comparacion-online-offline.md`: fecha, objetos diferentes, decisión tomada (descargar, subir o dejar igual) y por qué.
4. Agrega a tu plan de pruebas de L14 la columna "Evidencia (tabla/Trace)".
5. En `ENTORNO.md`, una línea con el resultado del experimento de puntos de parada en PLCSIM (funciona / no funciona / "invalid").

## Errores comunes

- **Dejar forzados activos.** Cerrar la tabla o desconectarte no los quita (S53).
- **Forzar en lugar de corregir la lógica.** Un forzado es una herramienta de prueba temporal, no una solución.
- **Creer que un valor modificado "se queda".** Si el programa escribe ese tag, lo sobrescribe en el siguiente ciclo.
- **Modificar el mismo tag desde dos tablas.** Gana la última escritura (S53).
- **Intentar forzar una marca o un tag de DB.** Solo se fuerza periferia (`:P`) (S53).
- **Descargar sin comparar antes.** Puedes borrar cambios hechos en la CPU que no están en tu proyecto.
- **Grabar en el Trace un parámetro InOut de un FB.** No está soportado (S55).
- **Dejar puntos de parada activos y esperar que "se guarden".** Se pierden al desconectarte y no se guardan en el proyecto (S83); documenta dónde los pusiste.
- **Buscar "Enable peripheral outputs" en la S7-1500.** V21 la ofrece solo para S7-300/400 y S7-1200 (S84).

## Checklist: antes de entregar una sesión de pruebas o de dejar la máquina

- [ ] Tabla de forzado abierta y sin F rojas ("Stop forcing" ejecutado)
- [ ] Puntos de parada desactivados y borrados (S7-1500)
- [ ] "Enable peripheral outputs" desactivado (solo si trabajas con S7-1200 u otra CPU que la tenga)
- [ ] Ninguna tabla con "Modify with trigger: Permanent" activo
- [ ] Comparación offline/online sin diferencias inesperadas, con reporte guardado
- [ ] Trace y capturas guardados como evidencia
- [ ] Bitácora: qué se modificó, por qué y quién lo regresó

## Puntos clave

- Modificar es momentáneo y el programa puede sobrescribirlo; forzar es permanente, solo para periferia y vive en la CPU.
- El forzado se quita con "Stop forcing", no cerrando la tabla.
- Los puntos de parada (S7-1500, FW V2.5 o superior) ejecutan SCL/STL paso a paso; no se guardan en el proyecto.
- "Enable peripheral outputs" no está documentada para S7-1500 en V21.
- El Trace graba al final del OB elegido; en S7-1500 con FW V3.0 o superior, hasta 64 señales por configuración y trace de largo plazo.
- Compara online/offline antes de cada descarga.

## Quiz

1. ¿Cuál es la diferencia entre modificar y forzar en TIA Portal V21?
2. ¿Cómo sabes en la tabla de forzado que un operando está forzado, y qué pasa si cierras la tabla?
3. ¿Para qué sirve elegir "Once only, at start of scan cycle" en "Modify with trigger"?
4. En la comparación offline/online un bloque aparece con estado "solo online". ¿Qué significa y qué riesgo tiene descargar sin pensarlo?
5. ¿Cuándo usarías un Trace en lugar de una tabla de observación?
6. ¿Qué lenguajes puedes depurar con puntos de parada en tu 1511-1 PN y qué pasa con ellos al cerrar la conexión online?
7. Quieres comprobar el cableado de `conveyorRun` con la CPU en STOP usando "Enable peripheral outputs". ¿Puedes hacerlo con tu S7-1500 según la ayuda V21?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Modificar escribe un valor una vez (o en el punto del ciclo elegido) y el programa puede sobrescribirlo; forzar asigna un valor permanente, solo a periferia (`:P`), y se mantiene hasta ejecutar "Stop forcing" (S53).
2. Aparece una "F" roja en la primera columna. Cerrar la tabla no detiene el forzado, ni tampoco cortar la conexión online (S53).
3. Para escribir el valor en un punto definido del ciclo y una sola vez, por ejemplo antes de que el programa lea las entradas, evitando que el valor quede a medio ciclo.
4. Que el objeto existe en la CPU pero no en tu proyecto. Si descargas sin decidir qué hacer, puedes borrar algo que alguien cargó en la CPU; primero investiga, sube o documenta (S56).
5. Cuando necesitas ver la evolución en el tiempo, ciclo a ciclo (retardos, flancos de un solo ciclo, condiciones de carrera); la tabla solo muestra el valor actual con la frecuencia de refresco del monitoreo.
6. SCL y STL (y código SCL/STL insertado en bloques LAD/FBD); LAD/FBD puros no. Al cortar la conexión online los puntos de parada se desactivan, y no se guardan en el proyecto (S83).
7. No según V21: la función se documenta solo para S7-300/400 y S7-1200 (S84). En S7-1500 pruebas la salida con la CPU en RUN, con la lógica o con un forzado controlado, siempre con el procedimiento de seguridad.

</details>

## Para profundizar

- **Bee**, cap. 7, págs. 220-223 (tablas de observación y forzado) y cap. 1, págs. 31-35 (entorno de prueba online, breakpoints, call hierarchy). Escrito para V17; los conceptos aplican. Los breakpoints que menciona son de S7-1500 y **sí aplican a tu CPU base** (en V21 la sección se titula "Testing with breakpoints (S7-300, S7-400, S7-1500)", S83).
- **Hegamurl**, H02 "PLC Simulation (PLCSIM S7-1500)", 06:22 (ir online y monitorear, V15; misma familia que tu CPU base).
- **Hegamurl**, H14 "Overlapping Access", 05:38 (referencias cruzadas como herramienta de diagnóstico).

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| "Watch and force tables" > "Add new watch table" | Verificado en V21 | S53 |
| Comandos de modificación y opciones de "Modify with trigger"; Online > Modify > Modify with trigger | Verificado en V21 | S53 |
| Solo periferia `:P` en forzado; Online > Force > Force all / Stop forcing; F roja; persistencia al cerrar tabla o desconectar | Verificado en V21 | S53 |
| Forzados de STEP 7 prevalecen sobre PLCSIM | Verificado en V21 | S50 6.2.3 |
| NVT controlables en tablas de observación | Verificado en V21 [fuente única, oficial] | S01 |
| Cantidades del Trace para S7-1500 (≥42 traces, 64 señales desde FW V3.0, 2 de largo plazo desde V18) y para S7-1200 | Verificado en V21 | S55 (Quantity structure) |
| Trace en PLCSIM | No verificado | — |
| Trace en S7-1200 G2 | Indicio: la guía de migración G2 transfiere Trace Tables; cantidades G2 no verificadas | S16 |
| Breakpoints: S7-300/400/1500, FW ≥ V2.5, STL/SCL, no se guardan, se pierden al desconectar, reglas de validez en SCL | Verificado en V21 | S83 |
| Estado de la CPU durante la parada (HOLD, salidas con su último valor, sin valores seguros) | Verificado en V21 (página de seguridad de breakpoints) | S46 |
| Breakpoints con PLCSIM; ruta de menú | No verificado | — |
| "Enable peripheral outputs" solo S7-300/400 y S7-1200 (no S7-1500) | Verificado en V21 | S84 |
| Crear Trace y botones de transferencia/activación | [ruta no verificada en V21] | — |
| "Comparar > offline/online" y editor de comparación | Verificado en V21 (página es-ES); etiqueta inglesa inferida | S56 |
| "Enable peripheral outputs" en S7-1200 G2 | No verificado (la página dice "S7-1200 family" sin nombrar G2) | S84 |
| Indicador de forzado en la CPU física (LED) | No verificado; no se afirma | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S53 | Siemens AG | STEP 7 V21 Help: Testing the user program (watch table, force table) | https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program |
| S55 | Siemens AG | Trace V21: S7-1200/1500 CPUs (recordable variables, quantity structure, recording levels, trigger event) | https://docs.tia.siemens.cloud/r/en-us/v21/s7-1200/1500-cpus-s7-1200-s7-1500 ; https://docs.tia.siemens.cloud/r/en-us/v21/s7-1200/1500-cpus-s7-1200-s7-1500/quantity-structure-s7-1200-s7-1500 |
| S83 | Siemens AG | STEP 7 V21 Help: Testing with breakpoints (S7-300, S7-400, S7-1500): Introduction; Rules for testing with breakpoints | https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-breakpoints-s7-300-s7-400-s7-1500/introduction-to-testing-with-breakpoints-s7-300-s7-400-s7-1500 ; https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-breakpoints-s7-300-s7-400-s7-1500/rules-for-testing-with-breakpoints-s7-300-s7-400-s7-1500 |
| S46 | Siemens AG | STEP 7 V21: Testing with breakpoints, Safety information | https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-breakpoints-s7-300-s7-400-s7-1500/safety-information-for-testing-with-breakpoints-s7-300-s7-400-s7-1500 |
| S84 | Siemens AG | STEP 7 V21 Help: Enable peripheral outputs (watch table) | https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-the-watch-table/modifying-tags-in-the-watch-table/enable-peripheral-outputs |
| S16 | Siemens AG (SIOS 109986503) | SIMATIC S7-1200 G2 Migration Guideline V1.3 (05/2026), 4.6 Transfer Watch, Force and Trace Tables | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S56 | Siemens AG | TIA Portal V21: Realización de una comparación offline/online; Resumen del editor de comparación (es-ES) | https://docs.tia.siemens.cloud/r/es-es/v21/edicion-de-los-datos-de-proyecto/comparar-datos-de-proyecto/realizacion-de-una-comparacion-offline/online |
| S50 | Siemens AG | S7-PLCSIM online help V21 | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S01 | Siemens AG | What's new in V21 – SIMATIC STEP 7 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| H02 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500) | https://www.youtube.com/watch?v=c6RNn3z00Fs |
| H14 | Hegamurl | TIA Portal: Overlapping Access (Advanced Cross References) | https://www.youtube.com/watch?v=jj4vnTIWLak |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), caps. 1 y 7 | Libro del alumno |
