# L08. Bloques de datos: globales, de instancia, optimizados y retentivos

> Módulo M03 · Prerrequisitos: L07 · Duración estimada: 3 horas · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Distinguir DB global y DB de instancia, y decidir qué dato va en cada uno.
2. Explicar el acceso optimizado y por qué es el estándar en S7-1500.
3. Predecir qué valores sobreviven a un STOP/RUN, a un corte de energía y a una descarga, según la retentividad y los valores de arranque.
4. Sustituir las marcas (%M) del proyecto por DB globales y crear `DB_Hmi` y `DB_Recipe` con el tipo `typeRecipe`.

## Prerrequisitos

- L07: `FB_Station` con la multiinstancia `instConveyor`; sabes qué es Static y qué es Temp.
- Saber abrir una SIM table o una tabla de observación en PLCSIM (uso básico desde M02).

## Por qué importa

El escenario clásico de puesta en marcha: el técnico ajustó durante dos días el tiempo de llenado hasta que las botellas salieron perfectas. Llega el integrador, descarga un cambio menor y la máquina regresa a los valores de fábrica. Nadie anotó los buenos. Eso pasa por no entender tres cosas que esta lección separa: **valor de arranque**, **valor actual** y **retentividad**.

La segunda razón es de arquitectura. Las marcas (%M) son memoria global, sin estructura y dependiente del hardware: cada CPU tiene un área de marcas de tamaño distinto. Siemens recomienda no usarlas y trabajar con DB globales (S09, 3.4.2 y 4.2), y lo incluye entre sus diez recomendaciones más importantes (S09, cap. 7).

## Puente desde Studio 5000

| Studio 5000 | TIA Portal | Nota |
|---|---|---|
| Controller tags | DB global | Accesible desde todo el programa (K02) |
| Tag de respaldo de una AOI | DB de instancia o multiinstancia | Su estructura la define el FB, no tú |
| Program tags | Static/Temp del bloque | |

Un detalle que no tiene equivalente directo: en TIA tú decides, tag por tag, qué se conserva tras un corte de energía. No supongas que funciona como en la plataforma que conoces; aquí se configura explícitamente.

## Dos tipos de DB

La documentación de STEP 7 distingue (S44, "Basic principles for programming of data blocks"):

| | DB global | DB de instancia |
|---|---|---|
| Quién lo usa | Cualquier bloque | Un FB concreto (una llamada) |
| Quién define su estructura | Tú, en su tabla de declaración, o un PLC data type | La interfaz del FB; no se edita en el DB |
| Qué contiene | Solo datos estáticos | Input, Output, InOut y Static del FB; las Temp no aparecen |
| Qué sí puedes cambiar ahí | Todo | Valores de arranque específicos de esa instancia |
| En la estación | `DB_Hmi`, `DB_Recipe` | `instStation` (y adentro, `instConveyor`) |

Regla de diseño: los datos de un equipo viven en el FB que lo controla (instancia); los datos que comparten varias partes del programa o la HMI viven en un DB global. Y nadie escribe en el DB de instancia de otro FB: solo el FB dueño debe cambiar sus datos (S09, 3.2.4 y 3.4.1).

Los "ARRAY data blocks" (un DB que es un solo arreglo) existen en S7-1500 (S44), pero no admiten la descarga de ampliaciones sin reinicialización (S44). No los necesitas: en este curso el arreglo se declara dentro de un DB global normal, como harás en L12.

## Acceso optimizado frente a estándar

En S7-1200/1500 los bloques nuevos se crean con acceso optimizado por defecto (S45, "Setting up block access"). La diferencia (S45, "Basics of block access"; S09, 2.6):

| | Optimizado | Estándar |
|---|---|---|
| Dirección fija (columna "Offset") | No; solo nombre simbólico | Sí, p. ej. `DB1.DBW2` |
| Retentividad | Por tag individual | Todo el DB o nada |
| Indexado de ARRAY | Sí | No |
| Superposición con AT | No | Sí |
| Reserva de memoria para descargar sin reinicializar | Sí (100 bytes por defecto) | No |
| Errores por acceso absoluto desde HMI | No posibles | Posibles |
| Por qué existe | Es el modo nativo de S7-1200/1500 | Compatibilidad con S7-300/400 |

Dos advertencias de Siemens: mezclar bloques optimizados y estándar obliga a la CPU a copiar estructuras en las llamadas (pierdes la ventaja de InOut por referencia) y puede provocar que valores escritos por la HMI se sobrescriban; usa el mismo tipo de acceso en los bloques que se comunican (S09, 2.6.5; S10, 4.1.5). En este curso todo es optimizado. Si algún día tienes que hacer un intercambio por direcciones con un equipo de terceros, será una decisión documentada y aislada.

## Valor por defecto, valor de arranque y valor actual

La tabla de declaración de un DB tiene columnas que conviene leer con calma (S44, "Structure of the declaration table for data blocks"):

| Columna | Qué es | Dónde se cambia |
|---|---|---|
| Default value | El valor que trae el tag desde la interfaz del FB o desde el PLC data type | Solo en el FB o en el UDT |
| Start value | El valor que toma el tag al arrancar la CPU | En el DB (en DB de instancia, por instancia) |
| Monitor value | El valor actual en la CPU | Solo se ve en línea con "Monitor" |
| Snapshot | Copia de los valores actuales tomada desde la CPU | Botón "Snapshot" |
| Retain | Marca el tag como retentivo | En el DB global optimizado, por tag |
| Accessible / Writable from HMI/OPC UA/Web API | Si la HMI y otros clientes pueden leerlo o escribirlo | Por tag |
| Setpoint | Marca valores que se ajustan en puesta en marcha | Por tag |

Si no defines un valor de arranque, el tag toma el valor por defecto; si tampoco hay, el del tipo de dato (FALSE para Bool) (S44, "Basic information on start values").

## Retentividad: qué sobrevive a qué

Un tag retentivo conserva su valor en un corte de energía: al caer la alimentación, la CPU copia los datos retentivos a memoria no volátil (S09, 3.5). Al arrancar, los retentivos conservan su valor y los demás toman su valor de arranque (S44).

Cómo se configura (S45):

- **DB global optimizado:** casilla "Retain" por tag. En tags estructurados (UDT, ARRAY), la retentividad aplica a toda la estructura (S44, "Setting retentivity in a global data block").
- **FB optimizado:** en la interfaz eliges para cada tag "Retain", "Non-retain" o "Set in IDB". Las estructuras en InOut nunca son retentivas (S45, "Setting the retentivity of local tags").
- **Recomendación:** no uses "Set in IDB". Decide la retentividad en el FB; "Set in IDB" aumenta el tiempo de procesamiento (S09, 3.5), y además impide la opción de descarga de V21 (S7-1500) que se describe abajo (S01).

Capacidad: la CPU 1511-1 PN tiene un área retentiva de hasta 216 Kbytes en total para marcas, temporizadores, contadores, DB y datos de tecnología (S49). Sobra para recetas y contadores, pero eso no es razón para guardar todo "por si acaso" (ver errores comunes).

| Evento | Tag retentivo | Tag no retentivo |
|---|---|---|
| STOP → RUN | Conserva su valor | Toma su valor de arranque (S44) |
| Corte de energía y arranque | Conserva su valor (S09, 3.5) | Toma su valor de arranque |
| Descarga del programa | Si cambias la estructura del DB, se reinicializa salvo que uses la reserva de memoria o "Keep actual values" (ver abajo; L16) | Igual |
| "Load start values as actual values" (en línea) | Se sobrescribe con el valor de arranque | Se sobrescribe (S44) |
| Restablecer a valores de fábrica / borrado total | Se pierde (S09, 3.5) | Se pierde |

> **Si usas S7-1200 G2:** la CPU 1214C G2 tiene 20 Kbytes de memoria retentiva y, según su manual, descargar no borra ni cambia los valores existentes en la memoria retentiva (S47). Como el S7-1200, no tiene selector RUN/STOP físico: pasar de STOP a RUN requiere un comando en línea (por ejemplo desde TIA Portal) o configurar el arranque automático tras energizar (S40).

## Descargar sin perder valores: dos caminos

V21 te da dos caminos para ampliar un DB que ya está en producción sin perder sus valores actuales. Tienen nombres casi idénticos y **no se combinan**.

### Camino 1: la reserva de memoria (todas las CPU S7-1200/1500)

Los bloques optimizados traen una **reserva de memoria** de 100 bytes. Si la activas antes de agregar tags nuevos, puedes descargar el bloque modificado sin pasar la CPU a STOP y sin tocar los valores de los tags que ya estaban cargados. Funciona en S7-1200 desde V4 y en S7-1500 (S44); no aplica a bloques GRAPH, CEM, ProDiag ni ARRAY DB (S44).

Procedimiento (S44, "Activating memory reserve"):

1. El bloque ya está compilado y cargado.
2. Abre el bloque y pulsa en su barra de herramientas el botón **"Keep actual values"**. Con eso se activa la reserva.
3. Declara los tags nuevos: se guardan en la reserva.
4. Compila y descarga normalmente.

Mientras la reserva está activa ya no puedes borrar tags existentes ni cambiar sus propiedades, salvo valor por defecto, valor de arranque y comentario (S44).

### Camino 2: "Keep actual values" en el diálogo de carga (S7-1500 FW V4.1)

Novedad de V21: al descargar, el diálogo **"Load preview"** ofrece la acción "Keep actual values" (mismo nombre que el botón del camino 1, distinta función). Permite cargar DB con **cambios estructurales**, por ejemplo un tag nuevo en medio de una estructura, sin reinicializar los valores actuales (S01) [fuente única, oficial]. Condiciones que da Siemens:

| Requisito o límite | Detalle (S01) |
|---|---|
| Hardware | S7-1500 con firmware V4.1 |
| Bloques | DB con acceso optimizado; si eliges la acción, aplica a todos los DB que se cargan |
| Tipos de datos | Elementales, String, arreglos, estructuras, multiinstancias, UDT y named value data types |
| No se ofrece si cambias | Dimensiones de arreglo, longitud de String, tipo de dato o retentividad |
| No se ofrece si | La reserva de memoria está activa; el DB contiene referencias o tipos de parámetro; hay tags con "Set in IDB" |
| Efectos | El tiempo de ciclo puede subir durante la carga; con HMI, Web server u OPC UA quizá tengas que volver a cargar |

Criterio del curso: en tu S7-1500 usa el camino 2 y deja la reserva de memoria desactivada; el camino 1 queda para CPU que no cumplen los requisitos. Que S7-PLCSIM V21 ofrezca la acción del camino 2 no se verificó: compruébalo en la práctica. L16 profundiza en tipos de descarga.

> **Si usas S7-1200 G2:** el camino 2 no existe para tu CPU. La documentación V21 incluye al G2 en la reserva de memoria (camino 1) y la página comparativa confirma que el G2 admite la carga sin reinicialización (S44; S40).

## Ejemplo en PLCSIM

Objetivo: ver qué sobrevive y qué no.

1. Crea el PLC data type `typeRecipe` (en "PLC data types", "Add new data type"; S48):

   | Nombre | Tipo | Default | Comentario |
   |---|---|---|---|
   | `name` | String[20] | `'BOT500'` | Nombre corto de la receta |
   | `fillTime` | Time | `T#3S` | Tiempo de válvula abierta |
   | `fillVolumeMl` | Real | `500.0` | Volumen nominal (informativo hasta L12) |
   | `settleTime` | Time | `T#500MS` | Espera en POSITION antes de llenar (L10) |

2. Crea el DB global `DB_Recipe` (optimizado) con:

   | Nombre | Tipo | Start value | Retain |
   |---|---|---|---|
   | `activeRecipe` | `"typeRecipe"` | (del UDT) | Sí |
   | `recipeNo` | Int | 1 | Sí |
   | `testCounter` | DInt | 0 | No |

3. Compila, descarga a la instancia de PLCSIM y pon la CPU en RUN.
4. En una tabla de observación modifica `"DB_Recipe".activeRecipe.fillTime` a `T#4S`, `recipeNo` a 2 y `testCounter` a 1234.
5. Pasa la CPU simulada a STOP y luego a RUN desde PLCSIM o desde TIA.
6. **Resultado esperado:** `fillTime` sigue en 4 s y `recipeNo` en 2 (retentivos); `testCounter` regresa a 0 (su valor de arranque).
7. Abre `DB_Recipe` en línea, pulsa "Snapshot" y después, en la barra del DB, "Copy snapshots to start values > All values" (S44). Observa que la columna "Start value" ahora muestra 4 s: el ajuste de puesta en marcha quedó en el proyecto offline. Guarda.
8. Experimento libre: apaga y enciende la instancia de PLCSIM y anota qué conserva. [comportamiento de retentividad al apagar la instancia de S7-PLCSIM V21 no verificado en documentación; regístralo en tu bitácora].

Si algo no coincide, revisa que el DB sea optimizado (si es estándar, la casilla "Retain" marca todo el DB a la vez).

## Práctica

Entregable que hace crecer `EstacionLlenado`:

1. **`typeRecipe` y `DB_Recipe`** como en el ejemplo, con un comentario en cada tag.
2. **`DB_Hmi`** (global, optimizado), interfaz con la HMI. Primera versión, con los nombres que usarán L17-L19:

   | Nombre | Tipo | Retain | Comentario |
   |---|---|---|---|
   | `cmd` | Struct | No | Comandos que escribe la HMI |
   | `cmd.start` | Bool | | Marcha (pulso: el PLC lo regresa a FALSE tras leerlo) |
   | `cmd.stop` | Bool | | Paro (pulso) |
   | `cmd.reset` | Bool | | Reset de fallas (pulso) |
   | `sts` | Struct | No | Estados que la HMI solo lee |
   | `sts.state` | Int | | Estado actual de la secuencia (L10) |
   | `sts.faultActive` | Bool | | Hay una falla activa |
   | `sts.bottleCount` | DInt | | Copia del contador de producción para la HMI |
   | `prodCounter` | DInt | **Sí** | Contador de producción (fuente de verdad, retentivo) |

   ¿Por qué el contador retentivo va fuera de `sts`? Porque en un DB global optimizado la marca "Retain" de un tag estructurado aplica a **toda** la estructura (S44): si marcaras `sts` como retentiva, `sts.state` también sobreviviría a un corte, y el estado de una secuencia no debe ser retentivo (L10). Por eso `prodCounter` es un tag suelto retentivo y `FB_Station` copia su valor a `sts.bottleCount` en cada ciclo. En L09 le agregarás las estructuras de los equipos. Desmarca "Writable from HMI/OPC UA/Web API" en `sts` y en `prodCounter`: la HMI solo los lee (S44).
3. **Adiós a las marcas.** Con referencias cruzadas, confirma que no quedan %M ni restos de `DB_Ladder` (que L05 eliminó). Los auxiliares internos viven en Static de `FB_Station`; lo que deba ver la HMI pasa a `DB_Hmi`. Si usaste la memoria de marcas de ciclo (clock memory), documenta por qué o reemplázala; Siemens recomienda evitar memoria dependiente del hardware (S09, 3.4.2 y 4.3).
4. **Arranque y paro desde HMI** en `FB_Station`: amplía las condiciones que armaste en L07. `start` de `instConveyor` = (`"startPb"` OR `"DB_Hmi".cmd.start`) AND `"bottleAtInfeed"`; `stop` = NOT `"stopPb"` OR `"DB_Hmi".cmd.stop` OR `"bottleAtExit"` OR `#statJam`; el reset de `#statJam` pasa a ser `"resetPb"` OR `"DB_Hmi".cmd.reset`. Al final de `FB_Station`, pon `cmd.start`, `cmd.stop` y `cmd.reset` en FALSE para que funcionen como pulsos (la HMI los escribe en 1). Copia `"DB_Hmi".prodCounter` a `"DB_Hmi".sts.bottleCount`. El contador `instBottleCounter` (CTU_INT) que hiciste en L05 se sustituye en L10 por un incremento de `prodCounter` al liberar cada botella; mientras tanto, deja el CTU y copia su valor actual a `prodCounter`.
5. Agrega a `DB_Recipe` un tag `lastChange : DTL` y descarga eligiendo "Keep actual values" en "Load preview" (camino 2). Comprueba que `fillTime` conserva su valor. Si la acción no aparece con tu instancia de PLCSIM, anota el motivo, activa la reserva de memoria (camino 1) y repite.

Criterio de aceptación: tras STOP/RUN la receta y el contador de producción se conservan; la banda arranca y para tanto con los botones como con `DB_Hmi`; no queda ninguna %M sin justificar.

## Errores comunes

| Error | Consecuencia | Corrección |
|---|---|---|
| Usar marcas %M para todo | Programa atado al hardware, sin estructura | DB globales y Static (S09, 4.2) |
| DB global "basurero" con 300 tags sueltos | Nadie sabe qué es de quién | Un DB por función (`DB_Hmi`, `DB_Recipe`) y estructuras/UDT |
| Confundir valor de arranque con valor actual | Cambias el start value en TIA y crees que la CPU ya lo tiene | El start value aplica al arrancar o al cargarlo explícitamente |
| Descargar con cambios estructurales sin revisar "Load preview" | Se reinicializan los valores de puesta en marcha | Snapshot antes; "Keep actual values" (S7-1500 FW V4.1) o reserva de memoria; anotar ajustes |
| Todo retentivo "por si acaso" | Consumes el área retentiva (216 KB en la 1511-1 PN, 20 KB en la 1214C G2) y la máquina arranca en estados viejos | Solo recetas, contadores y ajustes |
| Una secuencia (estado) retentiva | Tras un corte la máquina "sigue" a medio llenado | El estado no es retentivo; arranca en IDLE (L10) |
| "Set in IDB" en FB | Más tiempo de ciclo, y en S7-1500 impide la carga con "Keep actual values" | Decidir en el FB (S09, 3.5; S01) |
| Mezclar acceso optimizado y estándar sin razón | Copias ocultas, datos de HMI sobrescritos | Mismo acceso en bloques que se comunican (S09, 2.6.5) |
| Escribir en el DB de instancia de otro FB | Dependencias ocultas | Intercambio por interfaz (S09, 3.4.1) |

## Checklist: ¿dónde vive este dato?

| Pregunta | Sí | Destino |
|---|---|---|
| ¿Solo lo usa un equipo y debe sobrevivir entre ciclos? | | Static del FB del equipo |
| ¿Es intermedio y se usa en el mismo ciclo? | | Temp |
| ¿Lo leen o escriben la HMI u otro bloque? | | `DB_Hmi` (o el DB global de su función) |
| ¿Es un ajuste de proceso que el operador cambia? | | `DB_Recipe`, retentivo |
| ¿Debe sobrevivir a un corte de energía? | | Marca "Retain"; justifícalo en el comentario |
| ¿Es el estado de una secuencia? | | Static, **no** retentivo |
| ¿Es un valor fijo? | | Constante local o global, no un tag |
| ¿Lo escribe solo la HMI? | | Deja "Writable from HMI" activo solo en ese tag |
| ¿Está en una %M? | | Muévelo; si se queda, documenta por qué |

## Puntos clave

- DB global para lo compartido; DB de instancia (o multiinstancia) para lo de un equipo; nadie escribe en el DB de instancia ajeno.
- Optimizado es el modo nativo de S7-1500: retentividad por tag, indexado de arreglos y carga de ampliaciones sin reinicializar.
- Valor de arranque ≠ valor actual. Snapshot y "Copy snapshots to start values" guardan los ajustes de puesta en marcha en el proyecto.
- Retentivo solo lo que debe sobrevivir a un corte: recetas y contadores, no estados de secuencia.
- Para ampliar un DB sin perder valores hay dos caminos que no se combinan: "Keep actual values" en "Load preview" (V21, S7-1500 FW V4.1) o la reserva de memoria (S7-1200/1500).

## Quiz

1. Menciona tres ventajas del acceso optimizado sobre el estándar.
2. Cambiaste en TIA el valor de arranque de `fillTime` de 3 s a 5 s y lo descargaste, pero la tabla de observación sigue mostrando 4 s. ¿Por qué puede pasar y qué opción usas si de verdad quieres 5 s ahora?
3. Tras un STOP/RUN, ¿qué valor tiene `testCounter` del ejemplo y por qué?
4. ¿Por qué Siemens recomienda DB globales en lugar de marcas?
5. Quieres agregar un tag a `DB_Recipe` en plena producción sin perder los valores. ¿Qué dos caminos tienes en V21 y qué limitación tiene cada uno?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Cualquiera de estas: retentividad por tag; indexado de arreglos; acceso siempre simbólico, sin errores por direcciones absolutas desde la HMI; almacenamiento organizado por el sistema para acceso rápido; reserva de memoria para descargar ampliaciones sin reinicializar (S45; S09, 2.6).
2. El tag es retentivo (o la descarga no reinicializó el DB): el valor actual sigue siendo el de la CPU, y el valor de arranque solo se aplica al arrancar o al cargarlo explícitamente. Si quieres 5 s ahora, usa "Load start values as actual values" en el DB en línea (con la máquina en estado seguro, como advierte Siemens) o modifica el valor desde una tabla de observación (S44).
3. 0. Es no retentivo, y en la transición STOP → RUN los tags no retentivos toman su valor de arranque (S44).
4. Las marcas dependen del hardware (cada CPU tiene un área distinta) y no son optimizadas; los DB globales optimizados son más potentes, estructurados y portables (S09, 3.4.2 y 4.2).
5. Camino 2 (tu S7-1500 con FW V4.1): agregas el tag y en "Load preview" eliges "Keep actual values"; no se ofrece si cambias dimensiones de arreglo, longitud de String, tipo de dato o retentividad, ni con la reserva de memoria activa (S01). Camino 1 (cualquier S7-1200/1500): activas la reserva con el botón "Keep actual values" de la barra del bloque, agregas el tag y descargas; mientras esté activa no puedes borrar tags ni cambiar sus propiedades, salvo valor por defecto, valor de arranque y comentario (S44).

</details>

## Para profundizar

- **Bee** (B01): cap. 2, págs. 54-56 (datos optimizados y no optimizados); cap. 13, págs. 343-350 (retener datos, descarga sin reinicialización, snapshots). Bee usa V17 y S7-1500; la acción "Keep actual values" del diálogo "Load preview" es posterior al libro (V21, S7-1500 FW V4.1). En el PDF, suma 17.
- **Hegamurl**: H18 "DB's (Data Blocks)... why and how?!" (aprox. 03:09-03:50 DB global frente a DB de instancia; 13:29-15:22 snapshots de valores actuales; 16:06 valores de arranque) [minutos aproximados: el subtítulo automático del video está mal reconocido]; H19 "Function Block Instances (Single, Multi, Parameter)" (aprox. 03:22 instancia única (single instance); 08:52-10:00 instancia como parámetro; 15:23 multiinstancia) [minutos aproximados: el subtítulo automático del video está mal reconocido]. Ambos en V15/V16.
- **Siemens**: Programming Guideline (S09), 2.6, 3.2.7-3.2.8, 3.5 y 4.2.

## Estado de verificación

Tu entorno es TIA Portal V21 con CPU S7-1500. "Verificado en V21" significa que la ruta o el comportamiento se leyó en la documentación `/v21/` de Siemens; lo que viene de guías anteriores (S09 de 2018, S10 de 2015) se marca así. Los recuadros "Si usas S7-1200 G2" se verificaron en la documentación del G2 indicada.

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Tipos de DB, contenido del DB de instancia, ARRAY DB en S7-1500 y sin carga de ampliaciones sin reinicializar | Verificado en V21 | S44 |
| Columnas de la tabla de declaración (Start value, Snapshot, Retain, Accessible/Writable from HMI/OPC UA/Web API, Setpoint) | Verificado en V21 | S44 |
| Retentividad por tag en DB global optimizado; en estructuras aplica a todo | Verificado en V21 | S44 |
| Retain / Non-retain / Set in IDB en la interfaz del FB; InOut estructurado nunca retentivo | Verificado en V21 | S45 |
| Valores no retentivos toman su start value en STOP → RUN | Verificado en V21 | S44 ("Loading snapshots as actual values") |
| "Snapshot", "Copy snapshots to start values > All values", "Load start values as actual values" | Verificado en V21 | S44 |
| Reserva de memoria 100 bytes; activación con el botón "Keep actual values" de la barra del bloque; S7-1200 V4+, S7-1500 y G2; excluye GRAPH, CEM, ProDiag y ARRAY DB | Verificado en V21 | S44; S40 |
| Acción "Keep actual values" del diálogo "Load preview": requisitos (S7-1500 FW V4.1, DB optimizados), tipos soportados, exclusiones y restricciones | Verificado en What's new V21 [fuente única, oficial] | S01 |
| Que S7-PLCSIM V21 ofrezca la acción "Keep actual values" de "Load preview" | No verificado | — |
| Área retentiva de hasta 216 Kbytes en CPU 1511-1 PN (FW V4.1) | Verificado en la colección de manuales S7-1500 V21 | S49 |
| Memoria retentiva de 20 Kbytes en CPU 1214C G2; la descarga no borra la memoria retentiva (recuadro) | Verificado en manual G2 (colección V20) | S47 |
| G2 sin selector RUN/STOP (recuadro) | Verificado en V21 | S40 |
| "Add new data type" en "PLC data types" | Verificado en V21 | S48 |
| Comportamiento de la retentividad al apagar/encender una instancia de S7-PLCSIM V21 | No verificado | — |
| Que cambiar solo el start value y descargar no altere el valor actual en todos los casos | No verificado; la lección lo presenta como posibilidad y da el método verificado ("Load start values as actual values") | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21 — SIMATIC STEP 7 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500, V1.6 | https://support.industry.siemens.com/cs/ww/en/view/81318674 |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500, V1.1 | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S40 | Siemens AG | STEP 7 V21: Automation system S7-1200 G2 compared with S7-1200 and S7-1500 | https://docs.tia.siemens.cloud/r/en-us/v21/functional-description-of-s7-1200-g2-cpus-s7-1200-g2/automation-system-s7-1200-g2-compared-with-s7-1200-and-s7-1500-s7-1200-g2 |
| S44 | Siemens AG | STEP 7 V21: Programming data blocks (principios, tabla de declaración, start values, retentividad, snapshots) y Loading block extensions without reinitialization | https://docs.tia.siemens.cloud/r/en-us/v21/programming-data-blocks/basic-principles-for-programming-of-data-blocks · https://docs.tia.siemens.cloud/r/en-us/v21/programming-data-blocks/structure-of-the-declaration-table-for-data-blocks · https://docs.tia.siemens.cloud/r/en-us/v21/programming-data-blocks/setting-retentivity/setting-retentivity-in-a-global-data-block · https://docs.tia.siemens.cloud/r/en-us/v21/programming-data-blocks/online-and-diagnostic-functions-for-data-blocks/copying-the-snapshot-to-the-start-values · https://docs.tia.siemens.cloud/r/en-us/v21/compiling-and-downloading-plc-programs/downloading-blocks-for-s7-1200/1500-s7-1200-s7-1500-s7-1200-g2/loading-block-extensions-without-reinitialization-s7-1200-s7-1500-s7-1200-g2/activating-memory-reserve-s7-1200-s7-1500-s7-1200-g2 · https://docs.tia.siemens.cloud/r/en-us/v21/compiling-and-downloading-plc-programs/downloading-blocks-for-s7-1200/1500-s7-1200-s7-1500-s7-1200-g2/loading-block-extensions-without-reinitialization-s7-1200-s7-1500-s7-1200-g2/basic-information-on-loading-block-extensions-without-reinitialization-s7-1200-s7-1500-s7-1200-g2 |
| S45 | Siemens AG | STEP 7 V21: Basics of block access; Setting up block access; Setting the retentivity of local tags | https://docs.tia.siemens.cloud/r/en-us/v21/programming-basics/blocks-in-the-user-program/blocks-with-optimized-access/basics-of-block-access · https://docs.tia.siemens.cloud/r/en-us/v21/declaring-the-block-interface/rules-for-declaring-the-block-interface/setting-the-retentivity-of-local-tags |
| S49 | Siemens AG | Manual Collection S7-1500/ET 200MP (V21): CPU 1511-1 PN (6ES7511-1AL03-0AB0) Technical specifications | https://docs.tia.siemens.cloud/r/simatic_s7_1500_et_200mp_manual_collection_enus_21/device-specific-information/central-processing-units/cpu-1511-1-pn-6es7511-1al03-0ab0/technical-specifications/technical-specifications |
| S47 | Siemens AG | S7-1200 G2 manual collection V20: CPU 1214C general specifications; Notes about retentive memory (recuadro G2) | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/technical-specifications/cpu-1214c/general-specifications-and-features · https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/cpu-memory/notes-about-retentive-memory |
| S48 | Siemens AG | STEP 7 V21: Data types — Basics of PLC data types (UDT); Programming recommendations — Using PLC data types (UDT) | https://docs.tia.siemens.cloud/r/en-us/v21/data-types/plc-data-types-udt/basics-of-plc-data-types-udt · https://docs.tia.siemens.cloud/r/en-us/v21/programming-recommendations-s7-1200-s7-1500/using-plc-data-types-udt-s7-1200-s7-1500 |
| K02 | Hans Schrynemakers | Structuring PLC Applications: Rockwell Studio 5000 vs. Siemens TIA Portal | https://www.plcskilltree.com/blog/structuring-plc-applications-rockwell-studio-5000-vs-siemens-tia-portal |
| H18 | Hegamurl | TIA Portal: DB's (Data Blocks)... why and how?! | https://www.youtube.com/watch?v=osuiU0Rn4OM |
| H19 | Hegamurl | TIA Portal: Function Block Instances (Single, Multi, Parameter) | https://www.youtube.com/watch?v=an3sUW6j0vY |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17, 2022) | Libro del alumno (PDF local) |
