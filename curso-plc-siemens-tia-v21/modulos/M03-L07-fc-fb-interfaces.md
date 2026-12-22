# L07. FC y FB: interfaces, Temp y Static

> Módulo M03 · Prerrequisitos: L05, L06 · Duración estimada: 3 a 4 horas · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Decidir con criterio cuándo un trozo de lógica va en una función (FC) y cuándo en un bloque de función (FB).
2. Declarar una interfaz limpia (Input, Output, InOut, Temp, Static, Constant) y explicar la vida de cada sección.
3. Ampliar `FB_Station` (creado en L05): mover el arranque/paro de la banda a un nuevo `FB_Conveyor` y llamarlo como multiinstancia desde `FB_Station`.

## Prerrequisitos

- L05: `FB_Station` / `instStation` ya existen, con temporizadores IEC como multiinstancia (ya declaraste `instStartDelay` como `TON_TIME` en Static sin saber del todo por qué funcionaba).
- L06: nombres según la guía de estilo, una sola escritura por salida, referencias cruzadas.
- Proyecto `EstacionLlenado` con `PLC_Estacion` (S7-1500, CPU 1511-1 PN), tabla de tags `IO_Estacion` y `Main` (OB1).

## Por qué importa

En mantenimiento seguramente te tocó abrir un programa donde OB1 tenía 200 redes y la misma lógica de motor copiada diez veces con otros tags. Cuando falla el motor siete, nadie sabe si la copia siete es igual a las demás. La programación estructurada resuelve eso: escribes la lógica del equipo una vez, la pruebas una vez y la llamas tantas veces como equipos tengas, cada llamada con su propia memoria. Siemens lo pone como recomendación básica: dividir la función de la planta en unidades cada vez más pequeñas hasta tener funciones que se puedan usar varias veces con distintos parámetros, y definir las interfaces entre ellas (S09, 3.2).

En una integradora esto no es estilo, es dinero. Un objeto estándar probado se reutiliza en el siguiente proyecto, y un técnico que conoce `FB_Conveyor` entiende cualquier banda de cualquier máquina que hayan entregado.

## Puente desde Studio 5000

Si vienes de Allen-Bradley, ya conoces la idea con otros nombres. La tabla resume la equivalencia que propone Schrynemakers (K02) y lo que dice la documentación de Siemens (S45):

| Studio 5000 | TIA Portal | Diferencia que importa |
|---|---|---|
| Routine (con JSR) | FC o FB | En TIA una FC/FB tiene interfaz formal; no "ve" los tags de un programa como una rutina ve sus program tags. |
| Add-On Instruction (AOI) con su tag de respaldo | FB + DB de instancia (o multiinstancia) | Cada llamada a un FB tiene su propia memoria, igual que cada tag de AOI. |
| Program tags (locales) | Datos locales del bloque (Temp, Static) | En TIA lo local se limita a un bloque, no a un "programa". |
| Controller tags | DB global (L08) | |

Una afirmación de Schrynemakers que verás repetida en foros: un FB se puede modificar y descargar sin pasar la CPU a STOP, mientras que en su experiencia cualquier cambio de AOI exige parar la CPU (K02) [fuente única]. Tómala con matiz: en TIA la descarga sin parar depende de qué cambies y de la reserva de memoria del bloque (lo ves en L08 y L16).

## FC o FB: la diferencia real es la memoria

La documentación de STEP 7 lo dice sin rodeos: una FC es un bloque de código **sin memoria**. Como no tiene dónde guardar valores de sus parámetros, al llamarla hay que conectar todos sus parámetros formales (S45, "Functions (FCs)"). Un FB, en cambio, guarda sus parámetros de entrada, salida, InOut y sus variables Static en un **DB de instancia**, por eso se le llama bloque "con memoria" (S45, "Function blocks (FB)").

Esa memoria es la que decide:

| Pregunta | Si la respuesta es sí | Ejemplo en la estación |
|---|---|---|
| ¿Necesito recordar algo de un ciclo al siguiente (enclavamiento, flanco, timer, estado, contador)? | FB | Banda con enclavamiento, cilindro con supervisión de tiempo, secuencia |
| ¿Es un cálculo puro: mismas entradas, mismo resultado, siempre? | FC | Escalamiento analógico (`FC_ScaleAnalog`, L12) |
| ¿Quiero devolver un valor para usarlo dentro de una expresión SCL? | FC con valor de retorno (Return) | `#level := "FC_ScaleAnalog"(...)` |
| ¿Hay un timer IEC, un R_TRIG o un contador adentro? | FB (el timer vive en Static como multiinstancia) | Retardo de arranque de la banda |

Regla práctica de integrador: si dudas, es FB. Una FC que "necesita" guardar algo termina escribiendo en un DB global desde adentro, y eso rompe la reutilización (ver errores comunes).

## La interfaz, sección por sección

La interfaz de un bloque contiene los parámetros que ves al llamarlo y los datos locales que usa por dentro. Esta es la vista que documenta Siemens (S45, "Overview of the block interface"):

| Sección | Qué es | FC | FB | Dónde vive y cuánto dura |
|---|---|---|---|---|
| Input | Valores que el bloque lee | Sí | Sí | FB: copia en el DB de instancia |
| Output | Valores que el bloque escribe | Sí | Sí | FB: en el DB de instancia; se conserva entre ciclos |
| InOut | Se lee al llamar y se escribe de vuelta | Sí | Sí | Estructuras: se pasan por referencia (puntero) |
| Return | Valor de función | Sí | No | Solo FC |
| Temp | Resultados intermedios del ciclo actual | Sí | Sí | Pila local; dura **un ciclo** (una llamada) |
| Static | Datos que deben sobrevivir entre ciclos; aquí viven las multiinstancias | No | Sí | DB de instancia |
| Constant | Constantes con nombre | Sí | Sí | No aparecen en el DB de instancia |

Tres detalles que la mayoría aprende a golpes:

1. **Temp no guarda nada entre ciclos.** En bloques con acceso optimizado (lo normal en S7-1500 y S7-1200), las variables Temp se inicializan con su valor por defecto en cada llamada, así que el comportamiento es reproducible, no aleatorio (S09, 3.2.2-3.2.3 y 3.4.3). En bloques con acceso estándar el valor es indefinido. Siemens exige escribir cada Temp antes de leerla (S10, 4.2.5).
2. **Static solo existe en FB**, y es donde TIA guarda las multiinstancias. Cuando declaras un `TON_TIME` en Static, ese timer vive dentro del DB de instancia del FB que lo llama (S45, "Multi-instances").
3. **InOut con estructuras es por referencia.** En S7-1200/1500 los tipos elementales se pasan como copia y los estructurados en InOut como puntero; por eso Siemens recomienda declarar estructuras (UDT, ARRAY, STRING) en InOut (S45, "Transfer parameter as copy or as pointer"; S09, 3.3; S10, 4.1.5). Lo aprovecharás en L09.

### Reglas de interfaz de la guía de estilo

La Programming Styleguide (S10) agrega reglas que vuelven un bloque reutilizable:

- **Dentro de un bloque solo se usan datos locales.** Nada de leer tags de la tabla, DB globales ni constantes globales desde una FC/FB reutilizable; todo entra y sale por la interfaz (S10, 4.1.3; S09, 3.2.9 y 3.4.1).
- **Sin prefijo para parámetros formales** (`start`, `stop`, `run`), y prefijos `stat` y `temp` para los datos internos, para distinguir de un vistazo qué es interfaz y qué es interno (S10, 4.1.5 y 4.2.1).
- **Las salidas se escriben una sola vez por ciclo, al final del bloque**, usando una variable interna como representante (S10, 4.1.5).
- **Lo que necesitas observar al probar no va en Temp.** Las Temp no se pueden ver en tablas de observación ni en la HMI; el estado interno importante va en Static (S10, 4.1.3).
- **Nadie de afuera lee ni escribe las Static de un FB** (S10, 4.2.1; S09, 3.2.4).

Excepción documentada del curso: `FB_Station` es el bloque de "cableado" del proyecto. Es específico de esta máquina, no se reutiliza, y por eso se le permite leer los tags de `IO_Estacion` y los DB globales que vendrán en L08. Los objetos estándar (`FB_Conveyor`, `FB_Valve`, `FB_Cylinder`, `FB_Tank`, `FC_ScaleAnalog`) sí cumplen la regla al pie de la letra. La propia guía pide documentar cada excepción a una regla (S10, 3.1), así que pon este párrafo en el comentario de `FB_Station`.

## Instancias: una, varias o como parámetro

Cada llamada a un FB es una **instancia** y necesita su memoria (S45, "Function blocks (FB)"). TIA ofrece tres formas; al arrastrar un FB a una red se abre el diálogo "Call options" donde eliges (S45, "Multi-instances"):

| Tipo | Dónde queda la memoria | Cuándo usarlo |
|---|---|---|
| Instancia única (single instance) | Un DB de instancia propio (`instStation`) | El FB de más alto nivel llamado desde un OB |
| Multiinstancia | Dentro del Static del FB que llama | Todo lo que está debajo del FB de máquina: equipos, timers, flancos |
| Instancia como parámetro | La pasa el que llama por InOut | Casos avanzados; no se usa en este curso |

Siemens prefiere las multiinstancias a las instancias únicas: menos DB sueltos, programa más claro y fácil de copiar (S10, 4.1.3; S09, 3.2.5). Por eso la arquitectura del curso es `Main` → `FB_Station` (instancia única `instStation`) → multiinstancias `instConveyor`, `instFillValve`, `instCapper`, `instTank`.

```mermaid
graph TD
  OB1["Main (OB1)"] -->|"instancia única instStation"| ST["FB_Station"]
  ST -->|"Static: instConveyor"| CV["FB_Conveyor"]
  ST -.->|"L09"| VA["FB_Valve / FB_Cylinder"]
  ST -.->|"L12"| TK["FB_Tank"]
```

Límite que conviene conocer: la CPU 1511-1 PN admite una profundidad de anidamiento de 24 por clase de prioridad (S49). Schrynemakers recomienda no pasar de 3-4 niveles para que el diagnóstico siga siendo fácil (K04) [fuente única]. La estación usa 3.

> **Si usas S7-1200 G2:** la CPU 1214C G2 también admite 24 niveles por clase de prioridad (OB más 23) (S47, "Blocks, timers, and counters"). Todo lo demás de esta lección aplica igual.

## Diseño de `FB_Conveyor` (versión 1)

Primera versión, con parámetros elementales. En L09 la refactorizas a UDT.

| Sección | Nombre | Tipo | Comentario |
|---|---|---|---|
| Input | `start` | Bool | Petición de marcha (flanco o nivel) |
| Input | `stop` | Bool | Petición de paro, lógica positiva: 1 = parar |
| Input | `permit` | Bool | Permiso/interbloqueo: 0 = no puede marchar |
| Input | `startDelay` | Time | Retardo de arranque (por defecto `T#2S`) |
| Output | `run` | Bool | Mando al motor |
| Static | `statRunLatch` | Bool | Memoria de marcha (enclavamiento) |
| Static | `instStartDelay` | TON_TIME | Multiinstancia del retardo |

Fíjate en `stop`: el botón `stopPb` está cableado NC (1 = no presionado). Dentro del FB no queremos saber de cableado; queremos "1 = parar". La inversión se hace **en la llamada**: `stop := NOT "stopPb"`. Así el mismo FB sirve para un paro NA, un paro desde HMI o un paro por falla.

Lógica en LAD (FB_Conveyor):

| Red | Contactos/condiciones | Bobina/instrucción | Comentario |
|---|---|---|---|
| 1 | (`start` OR `statRunLatch`) AND NOT `stop` AND `permit` | `statRunLatch` (asignación) | Enclavamiento clásico, pero en Static |
| 2 | `statRunLatch` | `instStartDelay` (TON, IN; PT := `startDelay`) | Retardo de arranque como multiinstancia |
| 3 | `instStartDelay.Q` | `run` (asignación) | Única escritura de la salida, al final |

Llamada desde `FB_Station` (red en LAD), resumida:

| Parámetro | Conectado a |
|---|---|
| `start` | `"startPb"` AND `"bottleAtInfeed"` (en una red previa hacia una Temp `tempStartReq`) |
| `stop` | NOT `"stopPb"` OR `"bottleAtExit"` OR `#statJam` (en una red previa hacia una Temp `tempStopReq`: contacto NC de `stopPb` en paralelo con contactos NA de `bottleAtExit` y `#statJam`; o SCL network en L13) |
| `permit` | `"eStopOk"` |
| `startDelay` | `T#2S` |
| `run` | `"conveyorRun"` |

Las condiciones de la máquina (botella en B1, botella en B3, atasco) se arman en `FB_Station` y entran por `start` y `stop`: `FB_Conveyor` no sabe nada de botellas, solo de "arrancar" y "parar". Así la refactorización conserva exactamente las condiciones de marcha y paro que tenía L05.

### Refactorización: lo que sale de `FB_Station`

En L05 creaste `FB_Station` (instancia única `instStation`) y metiste en sus Static todo lo de la máquina: `statConveyorMem`, `statJam`, `instStartDelay`, `instJamTimer`, `instFillPulse` e `instBottleCounter`. Funcionaba, pero la lógica de la banda (marcha/paro con enclavamiento y retardo de arranque) quedó mezclada con la de la máquina: no puedes copiarla a otra estación sin llevarte todo. **Refactorizar** es cambiar la estructura sin cambiar el comportamiento, y es lo que haces ahora:

| Static de L05 en `FB_Station` | Destino en L07 | Por qué |
|---|---|---|
| `statConveyorMem` | `statRunLatch` dentro de `FB_Conveyor` | Es estado de la banda, no de la máquina |
| `instStartDelay` | `instStartDelay` dentro de `FB_Conveyor` | El retardo es parte del objeto banda |
| `statJam`, `instJamTimer` | Se quedan en `FB_Station` por ahora; en la red del atasco, `#statConveyorMem` se reemplaza por `#instConveyor.run` (la salida de la multiinstancia) | En L09 la detección de atasco pasa a `FB_Conveyor` como falla del objeto |
| `instFillPulse`, `instBottleCounter` | Se quedan por ahora | La máquina de estados de L10 los sustituye |

Criterio de éxito de una refactorización: la máquina se comporta **igual** que antes. Por eso la prueba de aceptación de la práctica es la misma de L05: pulso de marcha, 2 s de retardo, paro inmediato.

## Ejemplo en PLCSIM

Objetivo: ver con tus ojos por qué un enclavamiento no puede vivir en Temp.

1. En `PLC_Estacion` crea con el diálogo "Add new block" (doble clic en "Add new block" dentro de "Program blocks") una FC llamada `FC_LatchTemp` en LAD (S45, "Creating functions and function blocks"). Interfaz: Input `start`, `stop` (Bool); Output `run` (Bool); Temp `tempLatch` (Bool).
2. Red 1: (`start` OR `tempLatch`) AND NOT `stop` → `tempLatch`. Red 2: `tempLatch` → `run`.
3. Crea un FB `FB_LatchStatic` idéntico, pero con `statLatch` en Static en lugar de Temp.
4. En `Main` llama a los dos. Usa dos bits de un DB de prueba o dos entradas libres como `start` y `stop`, y dos bits de salida de prueba como `run` (anota en el comentario de la red que son temporales).
5. Compila, arranca la instancia de S7-PLCSIM, descarga y pon la CPU en RUN.
6. Activa la observación de `Main` con "Monitoring on/off" (S46, "Switching test with program status on/off"). Desde una SIM table (L14 la formaliza) da un pulso de 1 en `start`.

**Qué observar y qué esperar:**

- `FB_LatchStatic`: `run` se queda en 1 al soltar `start` y solo cae con `stop`. Abre `FB_LatchStatic_DB` en línea: `statLatch` está ahí, en 1.
- `FC_LatchTemp`: `run` dura exactamente lo que dura el pulso de `start`. Al soltarlo, cae. No es un error aleatorio: en un bloque optimizado la Temp arranca en su valor por defecto (FALSE) en cada llamada, así que la rama de enclavamiento nunca ve un 1 del ciclo anterior (S09, 3.4.3).
- Intenta agregar `tempLatch` a una tabla de observación: no puedes, porque las Temp no son observables (S10, 4.1.3). Es otra razón para que el estado viva en Static.

Hegamurl hace la misma demostración con otra lógica en H13 (04:16 la Temp pierde su valor; 08:26-09:51 la Static reservada en memoria). Su versión es V16; en V21 el comportamiento conceptual es el mismo.

Borra `FC_LatchTemp` y `FB_LatchStatic` al terminar: un programa de entrega no lleva bloques de prueba (L06, lógica muerta).

## Práctica

Entregable que hace crecer `EstacionLlenado`:

1. Crea `FB_Conveyor` (LAD) con la interfaz de la tabla de diseño. En el comentario del bloque usa el encabezado de la guía de estilo: biblioteca, probado con (CPU 1511-1 PN y versión de firmware), versión de TIA (V21), restricciones, funcionalidad y tabla de cambios con versión 0.1.0 (S10, 4.1.4).
2. Amplía `FB_Station` (ya existe desde L05 como instancia única `instStation` llamada desde `Main`; sigue en LAD, en L10 lo pasas a SCL): borra de sus Static `statConveyorMem` e `instStartDelay` y las redes de marcha/paro y retardo de la banda, como indica la tabla de refactorización.
3. Dentro de `FB_Station`, llama a `FB_Conveyor` como multiinstancia `instConveyor` (elige "Multi instance" en "Call options"). Conecta como en la tabla de llamada, con la inversión de `stopPb` en la llamada.
4. Prueba de reutilización: agrega una segunda multiinstancia `instConveyorTest` con su salida `run` conectada a una Static `statConveyorTestRun` de `FB_Station`. Comprueba en PLCSIM que cada instancia tiene su propio `statRunLatch` y su propio timer. Después borra `instConveyorTest`.
5. Revisa en las propiedades de `FB_Conveyor`, sección "Attributes", que "Optimized block access" esté activado; en S7-1200/1500 es el valor por defecto (S45, "Setting up block access").
6. Exporta una captura de la interfaz y de las tres redes para tu bitácora del proyecto.

Criterio de aceptación (el mismo comportamiento que en L05): con `autoSel` sin usar todavía, un pulso en `startPb` con botella en B1 arranca la banda tras 2 s, y sin botella en B1 no arranca; presionar `stopPb` (la entrada va a 0) la detiene de inmediato; una botella en B3 la detiene; un atasco (B2 ocupado 10 s con la banda en marcha) la detiene y enciende `lampFault` hasta `resetPb`; `eStopOk` = 0 la detiene y no permite rearranque hasta que regrese a 1 y haya un nuevo pulso de marcha.

Nota sobre el atasco: en L05 el temporizador de atasco empezaba a contar con la orden de marcha; ahora cuenta con `#instConveyor.run`, que sube 2 s después. Con la botella quieta en B2 la diferencia es de esos 2 s, y es más correcta: solo hay atasco si la banda realmente se mueve.

## Errores comunes

| Error | Síntoma | Corrección |
|---|---|---|
| Guardar estado en Temp | El enclavamiento "no agarra"; el flanco nunca se detecta | Estado en Static (FB) |
| Leer una Temp antes de escribirla | Valores de arranque raros o, en bloques no optimizados, basura | Inicializar cada Temp al inicio (S10, 4.2.5) |
| Leer `"stopPb"` o `"DB_Hmi"` desde dentro de `FB_Conveyor` | El bloque funciona solo en esta máquina; no se puede copiar ni hacer tipo de librería | Todo por la interfaz (S10, 4.1.3) |
| Diez parámetros Bool sueltos | Llamadas enormes, errores de conexión | Agrupar en UDT por InOut (L09) |
| Una instancia única por cada equipo en OB1 | Árbol de DB sueltos, difícil de copiar | Multiinstancias dentro del FB de máquina (S09, 3.2.5) |
| Llamar dos veces a la misma instancia | Dos equipos que "se pelean" la misma memoria | Una instancia por equipo |
| Invertir el NC dentro del FB | El FB queda atado a un cableado | Invertir en la llamada |
| Escribir `run` en varias redes | La última escritura gana (L02) | Una sola escritura al final |

## Tabla de decisión: FC o FB y qué sección usar

| Lo que necesitas | Bloque | Sección | Ejemplo |
|---|---|---|---|
| Cálculo sin memoria que devuelve un valor | FC | Input + Return | `FC_ScaleAnalog` |
| Lógica de un equipo con enclavamiento, timers o flancos | FB | Static para estado; timers como multiinstancia | `FB_Conveyor` |
| Pasar una estructura que el bloque lee y escribe | FC o FB | InOut | `typeConveyor` (L09) |
| Resultado intermedio que se usa y se olvida en el mismo ciclo | FC o FB | Temp, escrita antes de leerse | `tempStopReq` |
| Valor fijo con nombre (límites, estados) | FC o FB | Constant | `IDLE`, `FILL` (L10) |
| Dato que quieres ver en una tabla de observación o en la HMI | FB | Static u Output, nunca Temp | `statRunLatch` |
| Bloque de más alto nivel de la máquina | FB, instancia única | — | `FB_Station` / `instStation` |

## Puntos clave

- FC = sin memoria; FB = con memoria en su DB de instancia. Si necesitas recordar algo, es FB.
- Temp dura una llamada y en bloques optimizados arranca en su valor por defecto; Static sobrevive entre ciclos y es observable.
- Los bloques reutilizables solo hablan por su interfaz; las excepciones (como `FB_Station`) se documentan.
- Multiinstancias dentro de un FB de máquina en lugar de DB de instancia sueltos.
- Invierte la lógica de cableado (NC) en la llamada, no dentro del objeto estándar.

## Quiz

1. ¿Qué diferencia de fondo hay entre una FC y un FB, y qué consecuencia tiene al llamarlos?
2. En la `FC_LatchTemp` del ejemplo, ¿por qué `run` cae en cuanto se suelta `start`?
3. Un compañero declara la memoria de un flanco (`R_TRIG`) en Temp. ¿Qué pasa y cómo lo corriges?
4. ¿Qué significa que un parámetro InOut de tipo estructurado se pase "por referencia" y por qué Siemens lo recomienda?
5. ¿Por qué la guía de estilo prohíbe leer tags globales dentro de un FB reutilizable, y por qué `FB_Station` sí lo hace?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. La FC no tiene memoria propia; el FB guarda Input, Output, InOut y Static en su DB de instancia. Por eso a una FC hay que conectarle todos sus parámetros en cada llamada, mientras que un FB conserva valores entre ciclos y cada llamada necesita su instancia (S45).
2. Porque `tempLatch` es Temp: en un bloque optimizado se inicializa con su valor por defecto (FALSE) en cada llamada, así que la rama de enclavamiento nunca ve el 1 del ciclo anterior. Es reproducible, no aleatorio (S09, 3.4.3).
3. El `R_TRIG` es un FB del sistema que necesita memoria para comparar el valor actual con el del ciclo anterior. Esa memoria tiene que sobrevivir entre ciclos, y la documentación de STEP 7 ubica los datos de las multiinstancias en la sección Static del bloque que llama (S45). Corrección: declararlo en Static como multiinstancia (`instStartEdge : R_TRIG`) dentro de un FB, no en una FC.
4. El bloque recibe un puntero a los datos originales en lugar de una copia: lee y escribe directo sobre ellos, sin ocupar memoria extra para copiar. Para estructuras grandes eso ahorra memoria y tiempo (S45; S09, 3.3.2; S10, 4.1.5).
5. Porque un bloque que lee globales queda atado a un proyecto: no se puede copiar a otra máquina, ni protegerlo y usarlo como tipo de librería sin arrastrar esos globales (S10, 4.1.3; S09, 3.2.9). `FB_Station` es el bloque de cableado específico de esta máquina, no se reutiliza, y la excepción queda documentada en su comentario, como pide la guía (S10, 3.1).

</details>

## Para profundizar

- **Bee** (B01): cap. 2, págs. 48-62 (datos de instancia frente a globales y paso de datos por interfaces). Bee usa V17; los conceptos aplican igual en V21. En el PDF, suma 17 a cada página.
- **Hegamurl**: H13 "Static vs Temp Variables", 04:16 (Temp pierde su valor), 08:26-09:51 (Static reservada en memoria), 11:17 (resumen de diferencias); H17 "FC's and FB's When and How" (aprox. 06:30-07:42 interfaz del bloque (entradas, salidas); 25:57-26:28 instancia del FB y crear una instancia nueva) [minutos aproximados: el subtítulo automático del video está mal reconocido]; H23 "Functions (and how to reuse them)" (02:12 crear la FC de la banda y mover sus redes; 05:04 interfaz del bloque: entradas; 06:36 parámetros locales (#) frente a tags globales (%); 08:48 salidas, y la banda como InOut por el set/reset; 12:25 la misma FC llamada dos veces). Los tres videos están grabados en V15/V16.
- **Siemens**: Programming Guideline (S09), cap. 3.2-3.4; Programming Styleguide (S10), cap. 4.1-4.2.

## Estado de verificación

Tu entorno es TIA Portal V21 con CPU S7-1500. "Verificado en V21" significa que la ruta o el comportamiento se leyó en la documentación `/v21/` de Siemens; lo que viene de guías anteriores (S09 de 2018, S10 de 2015) se marca así. Los recuadros "Si usas S7-1200 G2" se verificaron en la documentación del G2 indicada.

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| FC sin memoria, todos los parámetros deben conectarse; FB con memoria en DB de instancia | Verificado en V21 | S45 |
| Secciones Input/Output/InOut/Return/Temp/Static/Constant y en qué bloque existen | Verificado en V21 | S45 ("Overview of the block interface") |
| Temp en bloque optimizado se inicializa con valor por defecto en cada llamada | Verificado en S09 (guía 2018, S7-1500 y S7-1200 FW V4+); V21 dice "retained for only one cycle" sin contradecirlo | S09; S45 |
| Diálogo "Add new block" con botones "Function block (FB)" / "Function (FC)" | Verificado en V21 | S45 ("Creating functions and function blocks") |
| Diálogo "Call options" al llamar un FB | Verificado en V21 | S45 ("Multi-instances") |
| Propiedades > "Attributes" > "Optimized block access"; optimizado por defecto en S7-1200/1500 | Verificado en V21 | S45 ("Setting up block access") |
| "Monitoring on/off" en la barra de herramientas | Verificado en V21 | S46 |
| Paso de parámetros: elementales por copia, estructurados en InOut por puntero | Verificado en V21 | S45 |
| Anidamiento de 24 por clase de prioridad en CPU 1511-1 PN (FW V4.1) | Verificado en la colección de manuales S7-1500 V21 | S49 |
| Anidamiento de 24 niveles (OB más 23) en CPU 1214C G2 (recuadro) | Verificado en manual G2 (colección V20, 12/2024) | S47 |
| Que las Temp no se puedan agregar a una tabla de observación | Según S10 (2015); no se verificó el mensaje exacto en V21 | S10 |
| FB modificable sin STOP frente a AOI que exige STOP | [fuente única] (K02) | K02 |
| Anidamiento máximo recomendado de 3-4 niveles | [fuente única] (K04) | K04 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S09 | Siemens AG | Programming Guideline for S7-1200/1500, V1.6 (2018) | https://support.industry.siemens.com/cs/ww/en/view/81318674 |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500, V1.1 (2015) | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S45 | Siemens AG | STEP 7 V21: Programming basics (Functions, Function blocks, Multi-instances, Transfer parameter as copy or as pointer, Setting up block access) y Declaring the block interface (Overview of the block interface) | https://docs.tia.siemens.cloud/r/en-us/v21/programming-basics/blocks-in-the-user-program/function-blocks-fb · https://docs.tia.siemens.cloud/r/en-us/v21/programming-basics/block-calls/instances/multi-instances · https://docs.tia.siemens.cloud/r/en-us/v21/programming-basics/block-calls/parameter-transfer-at-block-call/transfer-parameter-as-copy-or-as-pointer · https://docs.tia.siemens.cloud/r/en-us/v21/declaring-the-block-interface/overview-of-the-block-interface · https://docs.tia.siemens.cloud/r/en-us/v21/creating-and-managing-blocks/creating-blocks/creating-functions-and-function-blocks · https://docs.tia.siemens.cloud/r/en-us/v21/programming-basics/blocks-in-the-user-program/blocks-with-optimized-access/setting-up-block-access |
| S46 | Siemens AG | STEP 7 V21: Testing with program status (Switching test with program status on/off) | https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-program-status/switching-test-with-program-status-on/off |
| S49 | Siemens AG | Manual Collection S7-1500/ET 200MP (V21): CPU 1511-1 PN (6ES7511-1AL03-0AB0) Technical specifications | https://docs.tia.siemens.cloud/r/simatic_s7_1500_et_200mp_manual_collection_enus_21/device-specific-information/central-processing-units/cpu-1511-1-pn-6es7511-1al03-0ab0/technical-specifications/technical-specifications |
| S47 | Siemens AG | S7-1200 G2 Programmable Logic Controller, manual collection V20: CPU 1214C, Blocks, timers, and counters (recuadro G2) | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/technical-specifications/cpu-1214c/blocks-timers-and-counters |
| K02 | Hans Schrynemakers (PLC Skill Tree) | Structuring PLC Applications: Rockwell Studio 5000 vs. Siemens TIA Portal | https://www.plcskilltree.com/blog/structuring-plc-applications-rockwell-studio-5000-vs-siemens-tia-portal |
| K04 | Hans Schrynemakers (PLC Skill Tree) | 7 Strategies for Designing Troubleshooting-Friendly PLC Applications | https://www.plcskilltree.com/blog/7-tips-for-designing-troubleshooting-friendly-PLC-applications |
| H13 | Hegamurl | TIA Portal: Static vs Temp Variables | https://www.youtube.com/watch?v=bayULTiT_A0 |
| H17 | Hegamurl | TIA Portal: FC's and FB's When and How to use them | https://www.youtube.com/watch?v=B0KjK0C5Hi0 |
| H23 | Hegamurl | TIA Portal: Functions (and how to reuse them) | https://www.youtube.com/watch?v=C8nqdIif91E |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17, 2022) | Libro del alumno (PDF local) |
