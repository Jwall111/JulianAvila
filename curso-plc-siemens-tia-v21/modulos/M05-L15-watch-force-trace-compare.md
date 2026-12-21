# L15. Tablas de observación y forzado, Trace y comparación online/offline

> Módulo M05 · Prerrequisitos: L14 · Duración estimada: 3 h · Versión: TIA Portal V21

## Objetivo

Al terminar esta lección podrás:

- Crear una tabla de observación (Watch table) de mantenimiento y modificar valores con y sin disparador (trigger).
- Distinguir modificar de forzar, forzar solo periferia y quitar un forzado de forma segura.
- Grabar un Trace del llenado y medir un retardo en la gráfica.
- Comparar el proyecto offline con la CPU simulada antes de descargar.

## Prerrequisitos

- L14: `PLC_Estacion` (CPU 1214C G2) corriendo en S7-PLCSIM con la secuencia `SEQ_01_CicloNormal`.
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
| Enable peripheral outputs | Quita el bloqueo de salidas de periferia | Solo modo ampliado, CPU en STOP y sin forzado activo |

Para **Modify with trigger** (S53): marca las filas, cambia a modo ampliado con el icono "Show/hide advanced settings columns", elige el modo en la columna "Modify with trigger" y ejecuta **Online > Modify > Modify with trigger**. Las opciones de disparo son: Permanent; Permanently, at start of scan cycle; Once only, at start of scan cycle; Permanently, at end of scan cycle; Once only, at end of scan cycle; Permanently, at transition to STOP; Once only, at transition to STOP.

Por qué importa el punto del ciclo (conecta con L02): si modificas un tag que el programa escribe en cada ciclo, en el siguiente ciclo el programa lo sobrescribe. Modificar es un "empujón" de un instante; si tu lógica escribe ese tag, el empujón dura nada. Eso no es una falla de TIA: es el ciclo de scan funcionando.

Advertencias oficiales (S53): modificar no se puede deshacer; si modificas el mismo operando con valores distintos en varias tablas, gana el último; controlar salidas de periferia desde la tabla puede provocar un time-out y la CPU pasa a STOP.

**Novedad V21**: puedes controlar en la tabla de observación los tags de un tipo de datos con valores con nombre (named value data types) usando sus valores con nombre, por ejemplo escribir `FILL` en lugar de `30` (S01, What's new STEP 7) [fuente única, oficial]. Si en L10 declaraste los estados como tipo con valores con nombre, aprovéchalo.

## Tabla de forzado: solo periferia y con disciplina

Según Siemens V21 (S53, "Introduction for testing with the force table"):

- Forzar es asignar un valor **permanente**. Independientemente de la CPU, **solo se fuerza periferia**: entradas y salidas de periferia con `:P`, por ejemplo `"bottleAtFill":P`. Un `:P` no puede ser una marca (M).
- Para forzar: abre la tabla de forzado, escribe direcciones y valores, marca las casillas y ejecuta **Online > Force > Force all**; confirma con "Yes". Aparece una **"F" roja** en la primera columna.
- Para quitarlo: **Online > Force > Stop forcing**. La dirección forzada debe estar visible en la tabla de forzado activa.
- **Cerrar la tabla no detiene el forzado. Cortar la conexión online tampoco.**
- Antes de forzar, asegúrate de que nadie más esté forzando la misma CPU. Si "Enable peripheral outputs" está activo, no se puede forzar.

Y desde el lado del simulador: los valores forzados desde STEP 7 tienen prioridad sobre las operaciones de PLCSIM (S50, 6.2.3). Por eso, en L14 la primera casilla de la lista previa a cada sesión era "tabla de forzado vacía".

> Seguridad: en este curso solo modificas y fuerzas contra S7-PLCSIM. En una CPU real, modificar, forzar o descargar requiere el procedimiento de cambio de la planta y la autorización del responsable; Siemens advierte que un forzado incorrecto puede dañar personas y maquinaria (S53).

> Puente Studio 5000: en Logix forzabas y habilitabas los forces por controlador. En TIA el concepto equivalente es la tabla de forzado por CPU; la diferencia práctica es que en TIA solo fuerzas periferia (`:P`), no tags internos.

## Trace: el osciloscopio de la PLC

El Trace graba señales en la CPU, ciclo a ciclo, y luego las ves en una gráfica. Datos de V21 para la familia S7-1200 (S55):

| Aspecto | S7-1200 | Nota |
|---|---|---|
| Firmware mínimo | V4.0 | Tabla "Quantity structure" |
| Traces instalados (máx.) | 21 | |
| Señales por configuración (máx.) | 16 | S7-1500 llega a 64 con FW V3.0 |
| Trace de largo plazo | No soportado | Solo S7-1500 |
| Áreas grabables | Imagen de proceso de entradas y salidas, marcas, DB, periferia | No se graban tags del área InOut de un FB |
| Tipos no soportados en S7-1200 | LWORD, LINT, ULINT, LTIME, LTOD, LDT | |
| Momento de grabación | Al final del OB elegido, después del programa de usuario | "Recording levels" |
| Persistencia | La configuración se conserva al apagar; los valores grabados se pierden al reiniciar | "Lifetime..." |

La documentación V21 habla de "S7-1200" y no menciona por separado a la S7-1200 G2 [no verificado para G2]. Tampoco encontré en V21 una página que confirme el Trace contra una instancia de S7-PLCSIM ni que el Trace esté incluido en STEP 7 Basic [no verificado]. Pruébalo: si tu instalación no lo ofrece para la 1214C G2 en simulación, usa como plan B una tabla de observación con "Monitor with trigger" y anota los valores.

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
4. **Trace del llenado.** Configura un Trace con `fillValveOpen`, el nivel escalado de `FB_Tank` y el estado de la secuencia; grabación al final de `Main` (OB1); disparo "Rising edge" de `fillValveOpen`. Corre el ciclo normal. **Qué observar:** el tiempo entre el flanco de la válvula y el primer cambio del nivel. En PLCSIM ese retardo es el que tú simulaste; en planta sería el del proceso real.
5. **Comparación.** Cambia offline el comentario de una red de `FB_Station` y un valor de arranque de `DB_Recipe`, compila sin descargar y ejecuta la comparación offline/online. **Resultado esperado:** ambos objetos aparecen como diferentes; con la comparación detallada ves exactamente qué cambió.

## Práctica

1. Tabla `WT_Mantenimiento` agrupada y comentada (cada línea con comentario que diga qué es y qué valor es normal).
2. Trace del ciclo completo guardado en el proyecto, con una captura en `pruebas/evidencia/trace-llenado.png`.
3. Reporte `pruebas/comparacion-online-offline.md`: fecha, objetos diferentes, decisión tomada (descargar, subir o dejar igual) y por qué.
4. Agrega a tu plan de pruebas de L14 la columna "Evidencia (tabla/Trace)".

## Errores comunes

- **Dejar forzados activos.** Cerrar la tabla o desconectarte no los quita (S53).
- **Forzar en lugar de corregir la lógica.** Un forzado es una herramienta de prueba temporal, no una solución.
- **Creer que un valor modificado "se queda".** Si el programa escribe ese tag, lo sobrescribe en el siguiente ciclo.
- **Modificar el mismo tag desde dos tablas.** Gana la última escritura (S53).
- **Intentar forzar una marca o un tag de DB.** Solo se fuerza periferia (`:P`) (S53).
- **Descargar sin comparar antes.** Puedes borrar cambios hechos en la CPU que no están en tu proyecto.
- **Grabar en el Trace un parámetro InOut de un FB.** No está soportado (S55).

## Checklist: antes de entregar una sesión de pruebas o de dejar la máquina

- [ ] Tabla de forzado abierta y sin F rojas ("Stop forcing" ejecutado)
- [ ] "Enable peripheral outputs" desactivado
- [ ] Ninguna tabla con "Modify with trigger: Permanent" activo
- [ ] Comparación offline/online sin diferencias inesperadas, con reporte guardado
- [ ] Trace y capturas guardados como evidencia
- [ ] Bitácora: qué se modificó, por qué y quién lo regresó

## Puntos clave

- Modificar es momentáneo y el programa puede sobrescribirlo; forzar es permanente, solo para periferia y vive en la CPU.
- El forzado se quita con "Stop forcing", no cerrando la tabla.
- El Trace graba al final del OB elegido; en S7-1200 hasta 16 señales por configuración.
- Compara online/offline antes de cada descarga.

## Quiz

1. ¿Cuál es la diferencia entre modificar y forzar en TIA Portal V21?
2. ¿Cómo sabes en la tabla de forzado que un operando está forzado, y qué pasa si cierras la tabla?
3. ¿Para qué sirve elegir "Once only, at start of scan cycle" en "Modify with trigger"?
4. En la comparación offline/online un bloque aparece con estado "solo online". ¿Qué significa y qué riesgo tiene descargar sin pensarlo?
5. ¿Cuándo usarías un Trace en lugar de una tabla de observación?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Modificar escribe un valor una vez (o en el punto del ciclo elegido) y el programa puede sobrescribirlo; forzar asigna un valor permanente, solo a periferia (`:P`), y se mantiene hasta ejecutar "Stop forcing" (S53).
2. Aparece una "F" roja en la primera columna. Cerrar la tabla no detiene el forzado, ni tampoco cortar la conexión online (S53).
3. Para escribir el valor en un punto definido del ciclo y una sola vez, por ejemplo antes de que el programa lea las entradas, evitando que el valor quede a medio ciclo.
4. Que el objeto existe en la CPU pero no en tu proyecto. Si descargas sin decidir qué hacer, puedes borrar algo que alguien cargó en la CPU; primero investiga, sube o documenta (S56).
5. Cuando necesitas ver la evolución en el tiempo, ciclo a ciclo (retardos, flancos de un solo ciclo, condiciones de carrera); la tabla solo muestra el valor actual con la frecuencia de refresco del monitoreo.

</details>

## Para profundizar

- **Bee**, cap. 7, págs. 220-223 (tablas de observación y forzado) y cap. 1, págs. 31-35 (entorno de prueba online, breakpoints, call hierarchy). Escrito para V17; los conceptos aplican. Los breakpoints que menciona son de S7-1500 (en V21 la sección se titula "Testing with breakpoints (S7-300, S7-400, S7-1500)"), no aplican a tu 1214C G2.
- **Hegamurl**, H02 "PLC Simulation (PLCSIM S7-1500)", 06:22 (ir online y monitorear, V15).
- **Hegamurl**, H14 "Overlapping Access", 05:38 (referencias cruzadas como herramienta de diagnóstico).

## Estado de verificación

| Afirmación / ruta | Estado | Fuente |
|---|---|---|
| "Watch and force tables" > "Add new watch table" | Verificado en V21 | S53 |
| Comandos de modificación y opciones de "Modify with trigger"; Online > Modify > Modify with trigger | Verificado en V21 | S53 |
| Solo periferia `:P` en forzado; Online > Force > Force all / Stop forcing; F roja; persistencia al cerrar tabla o desconectar | Verificado en V21 | S53 |
| Forzados de STEP 7 prevalecen sobre PLCSIM | Verificado en V21 | S50 6.2.3 |
| NVT controlables en tablas de observación | Verificado en V21 [fuente única, oficial] | S01 |
| Cantidades, tipos y momento de grabación del Trace para S7-1200 | Verificado en V21 (sin mención de G2) | S55 |
| Trace en S7-1200 G2, en PLCSIM y en STEP 7 Basic | No verificado | — |
| Crear Trace y botones de transferencia/activación | [ruta no verificada en V21] | — |
| "Comparar > offline/online" y editor de comparación | Verificado en V21 (página es-ES); etiqueta inglesa inferida | S56 |
| Indicador de forzado en la CPU física (LED) | No verificado; no se afirma | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S53 | Siemens AG | STEP 7 V21 Help: Testing the user program (watch table, force table) | https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program |
| S55 | Siemens AG | Trace V21: S7-1200/1500 CPUs (recordable variables, quantity structure, recording levels, trigger event) | https://docs.tia.siemens.cloud/r/en-us/v21/s7-1200/1500-cpus-s7-1200-s7-1500 |
| S56 | Siemens AG | TIA Portal V21: Realización de una comparación offline/online; Resumen del editor de comparación (es-ES) | https://docs.tia.siemens.cloud/r/es-es/v21/edicion-de-los-datos-de-proyecto/comparar-datos-de-proyecto/realizacion-de-una-comparacion-offline/online |
| S50 | Siemens AG | S7-PLCSIM online help V21 | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S01 | Siemens AG | What's new in V21 – SIMATIC STEP 7 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| H02 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500) | https://www.youtube.com/watch?v=c6RNn3z00Fs |
| H14 | Hegamurl | TIA Portal: Overlapping Access (Advanced Cross References) | https://www.youtube.com/watch?v=jj4vnTIWLak |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17), caps. 1 y 7 | Libro del alumno |
