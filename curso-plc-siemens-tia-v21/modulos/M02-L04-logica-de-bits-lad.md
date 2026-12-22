# L04. Lógica de bits en LAD: NA/NC frente al sensor real, set/reset y flancos

> Módulo M02 · Prerrequisitos: L02, L03 · Duración estimada: 3 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Elegir el contacto correcto en LAD a partir del **estado eléctrico real** de cada dispositivo de campo, empezando por el botón de paro NC.
2. Usar bobinas de asignación, set/reset y las cajas SR y RS sabiendo cuál domina.
3. Detectar flancos con el contacto P y con `R_TRIG`, y explicar por qué su memoria de flanco debe ser única.
4. Programar el arranque y paro de la banda de la estación con una sola escritura por salida.

## Prerrequisitos

- L02 (imagen de proceso, "gana la última escritura").
- L03 (tabla `IO_Estacion` con estado eléctrico normal de cada tag; entradas en el módulo DI 16x24VDC HF y salidas en el DQ 16x24VDC/0.5A HF de `PLC_Estacion`, CPU 1511-1 PN).

## Por qué importa

El error más caro de Ladder no es de sintaxis: es poner un contacto NC "porque el botón es NC". Hegamurl le pidió a una IA que generara el programa de una estación y la IA no consideró que el paro y el paro de emergencia estaban cableados NC (H12, 13:03) [fuente única]. Si una IA lo hace, un programador con prisa también. En planta, ese error significa una banda que no para o que nunca arranca, y un técnico de mantenimiento que pierde la confianza en tu programa.

## El contacto describe el estado lógico, no el dispositivo

La documentación de V21 define los contactos así (S35):

| Instrucción LAD | Conduce (pasa corriente) cuando el operando vale | En serie | En paralelo |
|---|---|---|---|
| Contacto normalmente abierto (NA, `--\| \|--`) | 1 | AND | OR |
| Contacto normalmente cerrado (NC, `--\|/\|--`) | 0 | AND | OR |

Lo que el contacto "pregunta" es el valor del bit en la imagen de entradas, no cómo está construido el botón. Por eso la regla es de dos pasos:

1. ¿Qué valor tiene el bit cuando el dispositivo está en su condición **normal**? Eso ya está en la columna "Estado eléctrico normal" de `convenciones.md`.
2. ¿Qué condición quiero que **permita** la acción? Uso el contacto que conduce en esa condición.

Aplicado al botón de paro `stopPb` (S2), cableado NC: sin presionar, el circuito está cerrado y la entrada vale 1; presionado o con el cable roto, vale 0. Quiero que la banda **pueda** seguir en marcha mientras no se presione: uso un contacto **NA** sobre `stopPb`. Si alguien presiona el paro o se corta el cable, el bit cae a 0, el contacto deja de conducir y la banda para. Por eso los paros se cablean NC: la falla del cable produce paro, no marcha.

Lo mismo con `eStopOk` (cadena de paro de emergencia, simulada según D8): 1 = cadena cerrada, contacto NA en la condición de marcha. Recuerda que en una máquina real el paro de emergencia no se resuelve con lógica estándar.

Hegamurl muestra el caso inverso con un sensor que manda 1 cuando **no** hay pieza (H01, 08:32-09:29): ahí el contacto que significa "hay pieza" es NC. En este curso evitamos esa confusión desde el nombre: todos los sensores de la estación se definieron con 1 = hay botella. Si un sensor real llega invertido, se corrige en el nombre o en el cableado de la lista de E/S, no con contactos NC sueltos por el programa.

## Bobinas, set/reset y cajas SR/RS

| Instrucción | Qué hace (S35) | Cuándo usarla |
|---|---|---|
| Asignación (`--( )--`) | Escribe el resultado lógico (RLO) en el operando cada vez que se ejecuta | La forma por defecto de escribir una salida |
| Asignación negada (`--(/)--`) | Escribe el RLO invertido | Rara vez; complica la lectura |
| Set (`--(S)--`) | Pone el operando en 1 si el RLO es 1; si no, no lo toca | Memorias que deben sostenerse |
| Reset (`--(R)--`) | Pone el operando en 0 si el RLO es 1 | Siempre en pareja con su set |
| Caja `SR` (entradas S y R1) | Si S = 1 y R1 = 1, **gana el reset** (operando en 0) | Marcha/paro: el paro domina |
| Caja `RS` (entradas R y S1) | Si R = 1 y S1 = 1, **gana el set** (operando en 1) | Casos donde perder el set sería peor que no resetear |

En ambas cajas, si las dos entradas están en 0 el operando conserva su valor, y la salida Q refleja el estado del operando (S35). Regla de integrador: para arranque y paro de motores, la caja `SR` (reset dominante) o una bobina sellada con el paro en serie; nunca una lógica en la que presionar marcha y paro a la vez arranque la máquina.

Un set sin reset alcanzable es un error clásico: si la condición de reset nunca puede cumplirse (por ejemplo, depende de un estado al que solo se llega con la banda parada), el bit queda en 1 hasta un reinicio. Antes de escribir un set, escribe su reset.

## Flancos: un ciclo de duración y una memoria única

Un flanco positivo convierte "la señal está en 1" en "la señal acaba de pasar de 0 a 1", válido durante un solo ciclo. Lo necesitas para contar botellas o para que un botón mantenido no repita su acción cada ciclo.

| Instrucción | Cómo guarda el estado anterior (S35) | Nota |
|---|---|---|
| Contacto `P` (scan operand for positive signal edge) | En un bit de memoria de flanco que tú indicas como segundo operando | Siemens pide que ese bit no se use más de una vez en el programa y que esté en un DB (área Static en FB) o en marcas |
| Contacto `N` | Igual, para flanco negativo | |
| `P_TRIG` / `N_TRIG` | Flanco del RLO, también con bit de memoria | |
| `R_TRIG` / `F_TRIG` | En su propia instancia (datos de instancia) | Se vuelve multiinstancia dentro de un FB (L05, L07) |

Un detalle de hardware que se suma al ciclo: el módulo DI 16x24VDC HF de la estación filtra cada entrada con un retardo configurable de 0.05 a 20 ms, 3.2 ms por defecto; una señal solo se reconoce si dura más que ese retardo (S72). Un pulso de sensor más corto que el retardo de entrada, o que un ciclo, no llega a la imagen y ningún flanco lo verá. En PLCSIM tú escribes directamente el valor de la entrada, así que no verás este filtro: esta limitación la descubrirías en la máquina real [criterio del curso; no verificado en la ayuda de PLCSIM].

Si dos contactos P comparten el mismo bit de memoria, cada uno sobrescribe el valor que el otro necesita y la detección se vuelve impredecible (S35). Por eso, en este curso cada flanco tiene un bit con nombre propio, por ejemplo `edgeBottleAtExit`, y cuando el código pase a un FB (L05) ese bit irá en Static.

## Dónde guardar las memorias mientras no hay FB

Todavía no tienes FB (el primero, `FB_Station`, aparece en L05 y se explica a fondo en L07), y Siemens recomienda no usar marcas `%M` sino DB globales (S09, cap. 4.2). Por ahora usarás un DB global de trabajo, `DB_Ladder`, con los bits internos de esta lección. En L05 su contenido pasa a las variables Static de `FB_Station` y `DB_Ladder` se borra.

| Variable en `DB_Ladder` | Tipo | Uso |
|---|---|---|
| `conveyorMem` | Bool | Memoria de marcha de la banda |
| `edgeBottleAtExit` | Bool | Memoria del flanco de B3 |
| `bottleExitPulse` | Bool | Pulso de un ciclo por cada botella que sale |
| `pieceCount` | DInt | Conteo provisional (en L05 se reemplaza por un contador IEC) |

## Ejemplo en PLCSIM

Lógica en `Main` (OB1), versión correcta:

| Red | Contactos/condiciones | Bobina/instrucción | Comentario |
|---|---|---|---|
| 1 | S: `startPb` NA AND `bottleAtInfeed` NA. R1: `stopPb` **NC** OR `eStopOk` **NC** OR `bottleAtExit` NA | Caja `SR` sobre `"DB_Ladder".conveyorMem` | Marcha con botella en B1; paro por S2 presionado (bit en 0), cadena abierta o botella en B3. Reset dominante |
| 2 | `"DB_Ladder".conveyorMem` NA | `conveyorRun` (asignación) | Única escritura de M1 |
| 3 | `"DB_Ladder".conveyorMem` NA | `stopperExtend` (asignación) | Y1 extendido mientras la banda corre. Solo demuestra la asignación directa: liberar la botella hacia B3 requiere la secuencia de L10 (estado `RELEASE`) |
| 4 | `bottleAtExit` contacto `P` con memoria `"DB_Ladder".edgeBottleAtExit` | `"DB_Ladder".bottleExitPulse` (asignación) | Un pulso por botella en B3 |
| 5 | `"DB_Ladder".bottleExitPulse` NA (EN) | `ADD` `pieceCount` + 1 → `pieceCount` | Conteo provisional |

Fíjate en la red 1: en la entrada R1, los contactos sobre `stopPb` y `eStopOk` son NC porque ahí la pregunta es "¿hay que resetear?", y eso ocurre cuando el bit vale 0. En una lógica de sello clásica (bobina con contacto de sello en paralelo con `startPb`), los mismos tags van con contacto NA en serie, porque la pregunta es "¿se permite seguir?". Las dos formas son correctas; mezclarlas sin pensar es lo que falla.

Pasos y qué observar:

1. Crea `DB_Ladder`, programa las 5 redes, compila y carga a PLCSIM; RUN.
2. En la SIM table: `stopPb` = 1 y `eStopOk` = 1 (estado normal), todo lo demás en 0.
3. `bottleAtInfeed` = 1 y un pulso en `startPb` (1 y luego 0).
   - Esperado: `conveyorRun` = 1 y `stopperExtend` = 1, y se sostienen al soltar `startPb`.
4. Pon `stopPb` = 0 (paro presionado).
   - Esperado: la banda para. Regresa `stopPb` a 1: la banda sigue parada hasta un nuevo `startPb`.
5. Con la banda en marcha, `bottleAtExit` = 1 y después 0.
   - Esperado: la banda para (reset por B3) y `pieceCount` sube exactamente 1, aunque dejes B3 en 1 varios segundos.
6. Prueba de dominancia: deja `startPb` = 1 fijo y pon `stopPb` = 0.
   - Esperado: la banda no arranca. Con `SR` gana el reset.

Versión incorrecta, para comparar: agrega una red 6 con `startPb` NA → `conveyorRun` (asignación). Repite el paso 3.

- Esperado: la banda solo corre mientras sostienes `startPb`. La red 6 es la última escritura del ciclo y manda (L02). Borra la red 6.

## Práctica

Entregable: arranque/paro de la banda y conteo de botellas, más una tabla de decisión documentada.

1. Implementa las redes 1-5 en el proyecto `EstacionLlenado` con título y comentario en cada red.
2. Agrega `lampRun` (H1) encendida mientras `conveyorMem` = 1 y `lampFault` (H2) encendida si `eStopOk` = 0. Una sola escritura por salida.
3. Completa en `L04-logica.md` la tabla "estado eléctrico → contacto" para los 10 tags de entrada (la herramienta de esta lección).
4. Puente desde Studio 5000: escribe junto a cada instrucción de la tabla "Bobinas, set/reset y cajas" la instrucción que usabas en Studio 5000 para lo mismo (XIC, XIO, OTE, OTL, OTU, ONS...) y comprueba en PLCSIM que el comportamiento coincide con el que documenta Siemens; anota cualquier diferencia que encuentres.
5. Archiva `.zap21`.

## Errores comunes

| Error | Qué pasa | Cómo evitarlo |
|---|---|---|
| Contacto NC sobre `stopPb` en la condición de marcha "porque el botón es NC" | La banda solo corre con el paro presionado, o no corre nunca (H12, 13:03) | Razonar con el valor del bit, no con el tipo de botón |
| Bobina doble (la misma salida en dos redes) | Gana la última escritura; la primera red "no hace nada" | Una sola escritura por salida; memoria intermedia si hay varias causas |
| Set sin reset alcanzable | Bit pegado en 1 | Escribir el reset junto con el set |
| Misma memoria de flanco en dos contactos P | Flancos que se pierden o se duplican (S35) | Un bit de memoria por flanco, con nombre |
| Memoria de flanco en una variable Temp | Se pierde al terminar el bloque | DB global ahora, Static en FB después |
| Copiar escalones de Rockwell tal cual (por ejemplo, ramas con salidas intermedias o varias bobinas mezcladas con contactos) | El editor de LAD de Siemens tiene sus propias reglas de qué redes son válidas: no lo acepta o la red se comporta distinto | Dibuja la red a partir de la lógica, no del escalón original; Bee explica qué redes son válidas en LAD de Siemens (cap. 4, págs. 112-114) |

## Tabla de decisión: estado eléctrico → contacto

| Dispositivo y cableado | Bit en condición normal | Para "permitir marcha" usa | Para "provocar paro/reset" usa |
|---|---|---|---|
| Botón de paro NC (`stopPb`) | 1 | NA | NC |
| Cadena de paro de emergencia OK (`eStopOk`) | 1 | NA | NC |
| Botón de marcha NA (`startPb`) | 0 | NA (es la orden) | — |
| Sensor de presencia, 1 = hay botella (`bottleAtFill`) | depende del proceso | NA si se requiere botella | NA si la botella provoca el paro |
| Sensor invertido, 1 = no hay pieza (caso H01) | 1 sin pieza | NC si se requiere pieza | NA si la ausencia provoca el paro |

Regla final: después de decidir, prueba en PLCSIM el estado normal, el estado activado y el cable roto (bit en 0).

## Puntos clave

- El contacto NA conduce con el bit en 1 y el NC con el bit en 0; el tipo de botón solo te dice qué valor tiene el bit.
- Paros cableados NC: el cable roto produce paro, y en la condición de marcha llevan contacto NA.
- `SR` = reset dominante, `RS` = set dominante; para marcha/paro, reset dominante.
- Cada flanco necesita su propia memoria, en un DB o en Static de un FB.
- Una salida, una escritura.

## Quiz

1. El botón de paro está cableado NC. ¿Qué contacto pones sobre `stopPb` en serie con la condición de marcha y por qué?
2. ¿Qué diferencia hay entre `SR` y `RS` cuando las dos entradas valen 1?
3. Escribes `conveyorRun` en la red 2 y en la red 7. ¿Qué valor llega a la salida física?
4. ¿Para qué sirve un flanco positivo en el conteo de botellas?
5. ¿Qué memoria necesita el contacto `P` y qué pasa si la compartes con otro contacto `P`?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Un contacto NA: sin presionar, el bit vale 1 y el contacto conduce; presionado o con cable roto, vale 0 y la marcha se interrumpe (S35). Un NC haría lo contrario.
2. En `SR` domina el reset: el operando queda en 0. En `RS` domina el set: el operando queda en 1 (S35).
3. El valor que escriba la red 7, porque es la última escritura del ciclo antes de copiar la imagen de salidas (L02).
4. Para contar una vez por botella: el flanco dura un solo ciclo, aunque el sensor siga en 1 mientras la botella está frente a él.
5. Un bit de memoria de flanco que guarda el estado del ciclo anterior, en un DB (Static en FB) o en marcas. Si se comparte, cada contacto sobrescribe el estado que el otro necesita y la detección deja de ser confiable; Siemens pide no usarlo más de una vez (S35).

</details>

## Para profundizar

- **Bee (B01)**: cap. 4, págs. 112-114 impresas (PDF 129-131): temporizadores y redes válidas en Ladder de Siemens frente a otros PLC. Cap. 5, págs. 123-135 (PDF 140-152): Ladder logic. Escrito para V17; las instrucciones de bits no cambian en V21 según la documentación de S35.
- **Hegamurl**: H01 "PLC Programming (Beginner Intro)" (V15), 03:50 (flip-flop SR), 08:32-09:29 (sensor que manda 1 sin pieza y contacto NC), 09:29 (rama OR en paralelo), 10:55 (asignación directa). H12 "FREE AI-Code Generation", 13:03 (la IA no consideró los paros NC).

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Comportamiento de contactos NA/NC, serie/paralelo | Verificado en V21 (LAD S7-1200/S7-1500/S7-1200 G2) | S35 |
| `SR` reset dominante, `RS` set dominante | Verificado en V21 | S35 |
| Contacto `P`: memoria única, en DB/Static o marcas | Verificado en V21 (la tabla de parámetros admite más áreas; se sigue la nota restrictiva) | S35 |
| `R_TRIG` guarda el estado en su instancia | Verificado en V21 | S35 |
| Recomendación de DB globales en lugar de marcas | Verificado (guía de programación V1.6) | S09 |
| Retardo de entrada del DI 16x24VDC HF (0.05-20 ms, 3.2 ms por defecto) | Verificado (manual de equipo 11/2026) | S72 |
| Error de la IA con paros NC | [fuente única] | H12 |
| Equivalencias con instrucciones de Studio 5000 | No se afirman; el alumno las verifica en la práctica | — |
| `DB_Ladder` | Agregado por esta lección (DB de trabajo de L04; se elimina en L05) | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 (cap. 4.2 No bit memory but global data blocks) | https://cache.industry.siemens.com/dl/files/040/90885040/att_970576/v1/81318674_Programming_guideline_DOC_v16_en.pdf |
| S35 | Siemens AG | STEP 7 V21, LAD (S7-1200, S7-1500, S7-1200 G2): Bit logic operations (Normally open/closed contact, Assignment, Set/Reset, SR, RS, P, N, P_TRIG, R_TRIG) | https://docs.tia.siemens.cloud/r/en-us/v21/lad-s7-1200-s7-1500-s7-1200-g2/bit-logic-operations-s7-1200-s7-1500-s7-1200-g2 |
| S72 | Siemens AG | DI 16x24VDC HF Digital Input Module (6ES7521-1BH00-0AB0), Equipment Manual 11/2026 (A5E03485952-AJ) | https://support.industry.siemens.com/cs/attachments/59193001/s71500_di_16x24vdc_hf_manual_en-US_en-US.pdf |
| H01 | Hegamurl | TIA Portal: PLC Programming (Beginner Intro) | https://www.youtube.com/watch?v=40wUdqGZ2rw |
| H12 | Hegamurl | TIA Portal: FREE AI-Code Generation | https://www.youtube.com/watch?v=MZkDtS6_bGs |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
