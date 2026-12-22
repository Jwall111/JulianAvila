# L02. El ciclo de scan y el modelo de ejecución por OB (con puente desde Studio 5000)

> Módulo M01 · Prerrequisitos: L01 · Duración estimada: 3 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Describir las fases del ciclo de la S7-1500 (leer entradas, ejecutar los OB de ciclo, escribir salidas) y predecir con eso el resultado de una lógica.
2. Explicar el tiempo de ciclo: vigilancia de tiempo máximo, tiempo mínimo, carga de comunicación y qué pasa si se excede.
3. Elegir el tipo de OB correcto (ciclo, interrupción cíclica, hardware, arranque, error) según su prioridad.
4. Traducir tareas, programas, rutinas y AOI de Studio 5000 a OB, grupos, FB/FC y DB de TIA Portal.

## Prerrequisitos

- L01: proyecto `EstacionLlenado` con `PLC_Estacion` (CPU 1511-1 PN, 6ES7511-1AL03-0AB0) corriendo en PLCSIM.
- Ladder básico de Studio 5000 (contactos, bobinas, tareas).

## Por qué importa

Casi todas las fallas "misteriosas" que verás en planta se explican con el ciclo: una salida que parpadea porque dos redes la escriben, un pulso de sensor que el programa nunca ve porque dura menos que un ciclo, un PID inestable porque corre en el ciclo libre en vez de un periodo fijo, una CPU que se va a STOP por exceder el tiempo de ciclo. Además, vienes de Studio 5000: las ideas son parecidas pero los nombres y algunas reglas no, y un error de traducción aquí se arrastra todo el curso.

## El ciclo de la S7-1500, fase por fase

El manual de ciclo y tiempos de respuesta de la S7-1500 define un ciclo como la actualización de la imagen de proceso parcial 0 de entradas, el procesamiento del programa cíclico y la actualización de la imagen parcial 0 de salidas (S11). Fase por fase:

1. El sistema operativo arranca la medición del tiempo de ciclo.
2. **Leer entradas**: la CPU lee el estado de los módulos de entrada y lo escribe en la imagen de proceso de entradas (`%I`).
3. **Ejecutar el programa**: procesa el programa de usuario, es decir, los OB de ciclo de programa (program cycle OB) con los FC y FB que llaman. `Main` (OB1) es el de por defecto; la CPU 1511-1 PN admite hasta 100 OB de ciclo (S74).
4. **Escribir salidas**: la CPU escribe la imagen de proceso de salidas (`%Q`) en los módulos de salida.
5. El sistema operativo evalúa el tiempo de ciclo medido y vuelve a empezar.

La comunicación no es una fase fija al final: en la S7-1500 se procesa con prioridad 15 y puede interrumpir al programa (S11, S70).

Lo que importa es que **entre la lectura de entradas y la escritura de salidas corre tu programa completo**. Tres consecuencias que debes tener presentes desde hoy:

- **El programa no lee el sensor, lee la foto del sensor.** Si una entrada cambia a la mitad del ciclo, el estado se conserva en la imagen y el programa no lo ve hasta el siguiente ciclo (S70). Si un pulso dura menos que un ciclo, puede perderse.
- **Las salidas no salen cuando la bobina se activa, sino al final del ciclo.** Por eso, si dos redes escriben la misma salida, **gana la última escritura del ciclo**: es la que queda en la imagen cuando se copia al módulo.
- **Existe el acceso directo a periferia.** Agregar `:P` a una dirección (por ejemplo `%I0.0:P`) accede al módulo sin pasar por la imagen de proceso (S70). Se usa en casos puntuales, no como costumbre.

La S7-1500 divide la imagen de proceso en hasta 32 imágenes parciales (PIP0 a PIP31). PIP0 ("Automatic updating") se actualiza en cada ciclo y está asignada a OB1; las demás se asignan a otros OB al configurar los módulos, y las direcciones de un módulo solo pueden estar en una imagen parcial (S70, S11). Para este curso basta PIP0.

> **Si usas S7-1200 G2:** su manual describe el ciclo empezando por **escribir salidas** y luego leer entradas y ejecutar los OB de ciclo en orden numérico (S31). No es una contradicción: es el mismo círculo visto desde otro punto. La G2 también tiene 32 imágenes parciales y acceso `:P`; en sus entradas `:P` es de solo lectura y no modifica la imagen (S31).

## Tiempo de ciclo: máximo, mínimo y carga de comunicación

Las propiedades de la CPU tienen una sección **Cycle** en la configuración del dispositivo (Device configuration) [ruta no verificada en V21; la sección existe en STEP 7 según S11 y S31]. Valores documentados para la S7-1500 (S11):

| Parámetro | Valor por defecto en S7-1500 | Qué hace |
|---|---|---|
| Tiempo máximo de ciclo (cycle monitoring time) | 150 ms | La CPU vigila el ciclo; si lo excede, llama al OB de error de tiempo (OB 80). |
| Tiempo mínimo de ciclo | 1 ms | La CPU espera al terminar el programa hasta cumplirlo. Sirve para reducir la variación del ciclo y dejar tiempo a la comunicación. Revisa en tu V21 si la casilla viene activada [no verificado en V21]. |
| Carga de comunicación (Communication load) | 50% | Porcentaje del tiempo de procesamiento reservado a comunicación (prioridad 15). Con 50%, de cada 1 ms se usan hasta 500 µs para comunicar; con la carga al máximo, el ciclo real puede llegar al doble del ciclo sin comunicación. |

El rango exacto que acepta cada parámetro lo ves en la propia propiedad de tu CPU en V21.

Qué pasa si excedes el tiempo máximo en la S7-1500 (S11, S70):

- Si cargaste el OB de error de tiempo (Time error interrupt, **OB 80**), la CPU lo ejecuta y tu código decide la reacción.
- Si **no** cargaste OB 80, la CPU pasa a STOP al primer exceso del tiempo máximo.
- Si en el mismo ciclo se excede dos veces el tiempo de vigilancia, la CPU pasa a STOP **aunque exista OB 80**.
- La instrucción `RE_TRIGR` reinicia la vigilancia y con eso alarga el ciclo permitido (S11).

Ojo: estas reglas vienen del manual de ciclo de 2014 y del manual de sistema de 2014 (S11, S70); existe una edición de 2023 que no se leyó. Compruébalo en PLCSIM con el experimento de L16 antes de usarlo como argumento con un cliente.

Conclusión de integrador: el tiempo máximo no es un número para "subir hasta que deje de fallar"; es una alarma de que algo en tu programa (un bucle, una espera) está mal diseñado.

> **Si usas S7-1200 G2:** tiempo máximo 150 ms (rango 1 a 6000 ms) y mínimo **activado** en 1 ms por defecto; carga de comunicación 50% (en la S7-1200 clásica era 20%) (S31, S16). Diferencia importante: si no existe OB 80 y nunca se cargó, la G2 **ignora el primer exceso** y sigue en RUN; pasa a STOP si en el mismo ciclo llega a dos veces el máximo. Si el OB 80 se cargó y luego se borró, va a STOP al primer evento. `RE_TRIGR` solo funciona mientras el ciclo dure menos de diez veces el máximo (S31).

## El modelo de ejecución por OB y sus prioridades

Un OB (organization block) es la interfaz entre el sistema operativo y tu programa: cada OB está ligado a un evento. La S7-1500 maneja prioridades de 1 (la más baja) a 26 (la más alta) (S70). Tabla de eventos de la S7-1500 (S70; cantidades de la CPU 1511-1 PN según S74):

| Evento / OB | Números de OB | Prioridad (por defecto) | Si no hay OB | Uso típico en la estación |
|---|---|---|---|---|
| Ciclo de programa (`Main`, OB1) | 1, ≥ 123 (hasta 100) | 1 | — | Toda la lógica normal |
| Arranque (Startup) | 100, ≥ 123 (hasta 100) | 1 | — | Inicializar valores al pasar de STOP a RUN |
| Interrupción cíclica (Cyclic interrupt) | 30 a 38, ≥ 123 (hasta 20) | 2 a 24 (8 a 17, según la frecuencia) | — | Lazos con periodo fijo (PID), muestreo analógico |
| Interrupción de hardware (Hardware interrupt) | 40 a 47, ≥ 123 (hasta 50) | 2 a 26 (18) | Se ignora | Flanco de un sensor rápido |
| Error de tiempo | 80 | 22 | **STOP** si se excede el tiempo máximo de ciclo | Reaccionar a ciclo excedido |
| Interrupción de diagnóstico | 82 | 2 a 26 (5) | Se ignora | Falla de canal o módulo (L16) |
| Extraer/insertar módulos | 83 | 2 a 26 (6) | Se ignora | L16 |
| Falla de rack o estación | 86 | 2 a 26 (6) | Se ignora | Periferia PROFINET (L16, L20) |
| Error de programación (manejo global) | 121 | 2 a 26 (7) | **STOP** | Errores dentro del código |
| Error de acceso a E/S (manejo global) | 122 | 2 a 26 (7) | Se ignora | Acceso a un módulo que no responde |

Reglas que salen de la tabla (S70):

- Un evento de mayor prioridad interrumpe al OB que esté corriendo; este continúa cuando termina el otro. OB1 tiene prioridad 1: casi todo lo puede interrumpir.
- Eventos de igual prioridad se atienden en orden de llegada.
- La comunicación siempre tiene prioridad 15; Siemens indica asignar prioridad mayor a 15 a los OB que no deben ser interrumpidos por la comunicación.
- El OB de arranque corre en cada paso de STOP a RUN, en orden de número si hay varios. Durante el arranque la imagen de proceso no se actualiza (las entradas se leen con acceso directo) y todavía no hay vigilancia de tiempo de ciclo (S70).
- En una interrupción cíclica, si los eventos se acumulan, la CPU puede llamar al OB 80; el umbral se ajusta con los parámetros del OB "Enable time error" y "Event threshold for time error" (S70) [nombres verificados en manual 2014, pendiente confirmar en V21]. El periodo se cambia en las propiedades del OB, pestaña "Cyclic interrupt" [ruta no verificada en V21].
- Los números de la tabla son los que propone TIA; puedes usar números desde 123 para casi todos los tipos. Usa el número que TIA te asigna al crear el OB.

> **Si usas S7-1200 G2:** prioridades de 1 a 26, pero con otros valores por defecto: interrupción cíclica 8 a 17 (hasta 20 OB, resolución en microsegundos y desfase opcional), interrupción de hardware 16 (hasta 50 eventos), error de tiempo 22, diagnóstico 5, falla de rack 6, errores de programación y de acceso a E/S 7, comunicación 15. Su OB de arranque trae `LostRetentive` y `LostRTC` en la información de arranque. La G2 sí tiene OB 121 y OB 122, que la S7-1200 clásica no tenía (S31, S12, S30).

## Puente desde Studio 5000

La correspondencia de estructuras la propone Hans Schrynemakers (K02); la columna de criterio es de este curso.

| Studio 5000 | TIA Portal | Lo que cambia y te puede morder |
|---|---|---|
| Continuous task | OB de ciclo (`Main`, OB1) | En TIA puedes tener varios OB de ciclo; corren en orden de número. |
| Periodic task | OB de interrupción cíclica | Prioridad por defecto 8-17 en S7-1500; si su código dura más que su periodo, los eventos se acumulan y aparece el error de tiempo. |
| Event task | OB de interrupción de hardware | Se liga a un evento de un canal (flanco de entrada, contador). |
| Program (contenedor dentro de una tarea) | Grupo de bloques (carpeta) | Según K02, los grupos solo organizan, nunca "se ejecutan", y se ordenan alfabéticamente. Lo que se ejecuta es lo que llama el OB. |
| Routine | FC o FB | En TIA nada corre si no se llama desde un OB (o desde un bloque que un OB llama). |
| Add-On Instruction | FB con DB de instancia | Los datos persistentes del FB viven en su DB de instancia (L07, L08). |
| Controller tags | DB globales (y tabla de tags para E/S) | Siemens recomienda DB globales en lugar de marcas `%M` (S09). |
| Program tags | Variables Static de un FB y Temp | Temp se pierde al terminar el bloque (L07). |
| UDT | PLC data type (UDT) | L09. |

Dos afirmaciones de K02 que debes tomar con criterio: que las CPU Siemens logran ciclos de 1 ms frente a tareas periódicas de 10 ms consideradas rápidas en Rockwell, y que los FB se pueden modificar sin parar la CPU, a diferencia de las AOI [fuente única]. La segunda depende de qué cambies y de cómo cargues; se revisa en L16 (y V21 agrega "Keep actual values" para S7-1500 FW V4.1, S01). Además, K02 lista números de OB del estilo S7-300/400; en la S7-1500 usa la tabla de arriba y el número que TIA asigna al crear el OB.

## Ejemplo en PLCSIM

Vas a medir el ciclo con el propio programa y a comprobar "gana la última escritura".

Preparación (bloques de demostración, no forman parte de la estación; bórralos al terminar):

1. Crea un DB global `DB_ScanDemo` con `cycleCount` (DInt), `cyclicCount` (DInt), `lastCycleCount` (DInt) y `cyclesPer100ms` (DInt).
2. Crea un OB de interrupción cíclica con periodo de 100 ms (TIA propone el número, normalmente OB 30) (S70).
3. Como la CPU 1511-1 PN no tiene E/S integradas y los módulos se agregan en L03, declara temporalmente en la tabla de tags por defecto `startPb`, `resetPb` (entradas) y `lampRun` (salida) con direcciones libres (por ejemplo `%I0.0`, `%I0.1`, `%Q0.0`): en simulación la imagen de proceso existe aunque no haya módulo. En L03 los moverás a `IO_Estacion` con las direcciones reales de los módulos.

Lógica en `Main` (OB1), LAD:

| Red | Contactos/condiciones | Bobina/instrucción | Comentario |
|---|---|---|---|
| 1 | (siempre) | `ADD` `"DB_ScanDemo".cycleCount` + 1 → `"DB_ScanDemo".cycleCount` | Cuenta ciclos de OB1 |
| 2 | `startPb` NA | `lampRun` (bobina) | Primera escritura |
| 3 | `resetPb` NA | `lampRun` (bobina) | Segunda escritura: esta es la que manda |

Lógica en el OB cíclico de 100 ms:

| Red | Contactos/condiciones | Bobina/instrucción | Comentario |
|---|---|---|---|
| 1 | (siempre) | `ADD` `cyclicCount` + 1 → `cyclicCount` | Cuenta llamadas del OB cíclico |
| 2 | (siempre) | `SUB` `cycleCount` - `lastCycleCount` → `cyclesPer100ms` | Ciclos de OB1 en los últimos 100 ms |
| 3 | (siempre) | `MOVE` `cycleCount` → `lastCycleCount` | Guarda referencia |

Pasos y qué observar:

1. Compila, carga a PLCSIM y pon RUN. Abre `DB_ScanDemo` en modo monitoreo.
   - Esperado: `cyclicCount` sube 10 veces por segundo; `cycleCount` sube mucho más rápido; `cyclesPer100ms` muestra cuántos ciclos de OB1 caben en 100 ms. No tomes la cifra absoluta como la de una CPU real: el simulador corre sobre tu PC.
2. En las propiedades de la CPU, sección Cycle, activa el tiempo mínimo de ciclo en 10 ms, compila y carga.
   - Esperado: `cyclesPer100ms` baja a alrededor de 10. Acabas de ver el tiempo mínimo de ciclo en acción. Regrésalo a como estaba (anota en `ENTORNO.md` si venía activado o no) al terminar.
3. En PLCSIM, pon `startPb` = 1 y `resetPb` = 0 (puedes usar una SIM table; se formaliza en L14; Hegamurl la muestra con S7-1500 en H09, 15:21-16:17).
   - Esperado: `lampRun` = 0. La red 3 sobrescribe a la red 2.
4. Pon `resetPb` = 1.
   - Esperado: `lampRun` = 1 sin importar `startPb`. "Gana la última escritura del ciclo".

## Práctica

Entregable: documento `L02-ciclo.md` en tu carpeta del proyecto con:

1. La tabla de equivalencias Studio 5000 → TIA de esta lección, completada con un ejemplo de tu proyecto de semáforo de Udemy (qué rutina sería FC y cuál FB).
2. Predicción escrita, antes de simular, del resultado de estos tres programas; después simúlalos y anota si acertaste:
   - a) Red 1: contacto NA de `startPb` → bobina `conveyorRun`. Red 2: contacto NA de `stopPb` (el botón físico es NC, así que la entrada vale 1 mientras nadie lo presiona) → bobina `conveyorRun`. ¿Qué hace la banda con `startPb` = 0 y `stopPb` = 1, es decir, sin tocar ningún botón?
   - b) Una entrada que en PLCSIM pones en 1 y regresas a 0 muy rápido. ¿Siempre la verá el programa? ¿De qué depende?
   - c) El OB cíclico de 100 ms escribe `lampFault` := 1 y OB1 escribe `lampFault` := 0 en cada ciclo. ¿Qué verías en la salida física?
3. Para la estación: decide qué partes irán en OB1 y cuáles en un OB cíclico (pista: el escalamiento del nivel `tankLevelRaw` y un eventual PID son candidatos a periodo fijo).
4. Borra `DB_ScanDemo`, el OB cíclico de demostración y los tags temporales, guarda y crea un `.zap21` fechado.

## Errores comunes

| Error | Por qué ocurre | Cómo evitarlo |
|---|---|---|
| Creer que la instrucción lee el sensor "en ese momento" | El programa trabaja con la imagen de proceso (S70) | Razonar siempre con la foto del ciclo; `:P` solo si de verdad se justifica |
| Escribir una salida en dos redes o en dos OB | La última escritura del ciclo manda | Una sola escritura por salida (regla que se formaliza en L06) |
| Poner lógica lenta o bucles en un OB cíclico rápido | Los eventos se acumulan y aparece el error de tiempo (S70) | Periodo realista y código corto en OB cíclicos |
| No cargar OB 80 "porque nunca se excede el ciclo" | En la S7-1500, el primer exceso sin OB 80 manda a STOP (S11, S70) | Decidir conscientemente: OB 80 con reacción documentada, o aceptar el STOP |
| Subir el tiempo máximo de ciclo para "quitar" el STOP | Esconde un problema de diseño | Encontrar qué alarga el ciclo |
| Suponer que el orden de OB1 es como el orden de programas en Rockwell | En TIA solo corre lo que se llama, en el orden de las llamadas | Diagrama de llamadas en el README (L23) |
| Copiar números de OB o valores por defecto de material de otra familia | Prioridades y reacciones cambian entre S7-1500, S7-1200 G2 y S7-300/400 | Usar la tabla de tu CPU y el número que TIA asigna |

## Tabla de decisión: ¿en qué OB va esta lógica?

| Si la lógica... | Ponla en | Por qué |
|---|---|---|
| Es secuencia, interbloqueos, modos, HMI | OB de ciclo (`Main`) a través de `FB_Station` | Es la mayoría del programa |
| Necesita periodo constante (PID, filtro, integración de caudal) | OB de interrupción cíclica | El tiempo entre ejecuciones es fijo |
| Debe reaccionar a un flanco más corto que el ciclo | OB de interrupción de hardware | No depende del ciclo |
| Debe inicializar valores al arrancar | OB de arranque | Corre una vez en STOP → RUN |
| Debe decidir qué hacer si el ciclo se excede | OB 80 | Sin él, la S7-1500 va a STOP al primer exceso |
| Debe reaccionar a una tarjeta o estación que falla | OB de diagnóstico / falla de rack | Se programa en L16 |

## Puntos clave

- Ciclo de la S7-1500: leer entradas, ejecutar los OB de ciclo, escribir salidas; la comunicación (prioridad 15) interrumpe a lo largo del ciclo.
- Gana la última escritura del ciclo; una salida se escribe en un solo lugar.
- Tiempo máximo por defecto 150 ms, mínimo 1 ms, carga de comunicación 50%; en la S7-1500, exceder el máximo sin OB 80 lleva a STOP.
- Prioridades de 1 a 26: OB1 tiene la más baja; las interrupciones cíclicas van por defecto de 8 a 17 y las de hardware en 18.
- Del mundo Rockwell: tarea continua → OB1, periódica → interrupción cíclica, evento → interrupción de hardware, AOI → FB con DB de instancia.

## Quiz

1. Enumera en orden las fases del ciclo de la S7-1500 según su manual de ciclo.
2. Tu ciclo pasa de 2 ms a 180 ms después de agregar un bucle y no tienes OB 80. ¿Qué pasa en la CPU 1511-1 PN y qué haces? ¿Pasaría lo mismo en una S7-1200 G2?
3. ¿Para qué sirve el tiempo mínimo de ciclo y cuál es su valor por defecto en la S7-1500?
4. Tienes que correr un PID del nivel del tanque cada 100 ms. ¿Qué OB usas y por qué no OB1?
5. ¿Cuál es el equivalente en TIA Portal de una AOI de Studio 5000?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Arranca la medición del tiempo de ciclo, se leen las entradas a la imagen de entradas, se ejecuta el programa cíclico, se escribe la imagen de salidas a los módulos y se evalúa el tiempo de ciclo (S11). La comunicación, con prioridad 15, interrumpe durante el ciclo.
2. 180 ms excede el máximo por defecto de 150 ms. Sin OB 80, la S7-1500 pasa a STOP (S11, S70). Lo correcto es corregir el bucle, no subir el límite. En una S7-1200 G2 sin OB 80 que nunca se cargó, el primer exceso se ignora y solo dos excesos en el mismo ciclo la mandan a STOP (S31).
3. Hace que la CPU espere al terminar el programa hasta cumplir ese tiempo, para reducir la variación del ciclo y dejar tiempo a la comunicación. Su valor por defecto es 1 ms (S11).
4. Un OB de interrupción cíclica de 100 ms, porque el tiempo entre ejecuciones es constante; en OB1 el intervalo varía con la carga y la comunicación (S70, S11).
5. Un FB con su DB de instancia (K02).

</details>

## Para profundizar

- **Bee (B01)**: cap. 2, págs. 38-62 impresas (PDF 55-79): estructura del programa, estructura de llamadas y dependencias. Cap. 4, págs. 112-115 (PDF 129-132): diferencias entre Siemens y otros PLC. Bee usa S7-1500 y V17, igual que la CPU base del curso.
- **Hegamurl**: H01 "PLC Programming (Beginner Intro)" (V15), 02:54: OB1 y su ejecución cíclica automática. H09 (V20, S7-1500), 15:21-16:17: SIM tables, que usas en el ejemplo.

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Definición y fases del ciclo de la S7-1500 | Verificado (manual de ciclo, ed. 02/2014; existe ed. 2023 no leída) | S11 |
| Tiempo máximo 150 ms, mínimo 1 ms, carga de comunicación 50%, prioridad 15 de comunicación, `RE_TRIGR`, STOP sin OB 80 | Verificado (manual de ciclo 2014 y manual de sistema 2014) [pendiente confirmar en V21] | S11, S70 |
| Si la casilla de tiempo mínimo viene activada por defecto en S7-1500 | No verificado en V21 | — |
| Tabla de eventos, números de OB, prioridades y reacción sin OB de la S7-1500 | Verificado (manual de sistema S7-1500, ed. 12/2014) [pendiente confirmar en V21] | S70 |
| Cantidad de OB de la CPU 1511-1 PN (100 de ciclo, 20 cíclicos, 50 de hardware, 100 de arranque); 32 imágenes parciales | Verificado (hoja de datos 02/2026 de la variante SIPLUS basada en 6ES7511-1AL03-0AB0) | S74 |
| PIP0 a PIP31, acceso `:P`, arranque sin vigilancia de ciclo | Verificado (manual de sistema S7-1500, 2014) | S70 |
| Parámetros "Enable time error" y "Event threshold for time error" | Verificado en manual 2014, [ruta no verificada en V21] | S70 |
| Sección "Cycle" en propiedades de la CPU; pestaña "Cyclic interrupt" del OB | [ruta no verificada en V21] | — |
| Datos de la S7-1200 G2 en los recuadros | Verificado en manual G2 (colección V20) y guía de migración | S31, S12, S16, S30 |
| Equivalencias Studio 5000 → TIA | [fuente única] para el mapeo de nombres | K02 |
| Ciclos de 1 ms vs 10 ms y FB modificables sin STOP | [fuente única] | K02 |
| Bloques `DB_ScanDemo`, OB cíclico de demostración y tags temporales | Agregados por esta lección, solo para demostración; se borran en la práctica | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21: SIMATIC STEP 7 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 | https://cache.industry.siemens.com/dl/files/040/90885040/att_970576/v1/81318674_Programming_guideline_DOC_v16_en.pdf |
| S11 | Siemens AG | SIMATIC S7-1500 Cycle and response times, Function Manual 02/2014 (A5E03461504-02) | https://cache.industry.siemens.com/dl/files/558/59193558/att_112303/v1/s71500_cycle_and_reaction_times_function_manual_en-US_en-US.pdf |
| S12 | Siemens AG | S7-1200 G2: Program cycle OB; Event execution priorities and queuing; Startup OB | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/organization-blocks-obs/program-cycle-ob |
| S16 | Siemens AG | SIMATIC S7-1200 G2 Migration Guideline V1.3 | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S30 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S31 | Siemens AG | S7-1200 G2 Programmable Logic Controller, System Manual V1.0 01/2025 (4.4.4-4.4.7) | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/processing-the-scan-cycle-in-run-mode |
| S70 | Siemens AG | SIMATIC S7-1500, ET 200MP Automation System, System Manual 12/2014 (A5E03461182-AC): 6.1.3 Process images; 7.1 Events and OBs; 10.5 Operating modes | https://cache.industry.siemens.com/dl/files/792/59191792/att_856649/v1/s71500_et200mp_system_manual_en-US_en-US.pdf |
| S74 | Siemens AG | Datenblatt 6AG1511-1AL03-2AB0, SIPLUS S7-1500 CPU 1511-1 PN basada en 6ES7511-1AL03-0AB0 (13.02.2026; copia en RS, alemán) | https://docs.rs-online.com/356c/A700000015310977.pdf |
| K02 | Hans Schrynemakers | Structuring PLC Applications: Rockwell Studio 5000 vs. Siemens TIA Portal | https://www.plcskilltree.com/blog/structuring-plc-applications-rockwell-studio-5000-vs-siemens-tia-portal |
| H01 | Hegamurl | TIA Portal: PLC Programming (Beginner Intro) | https://www.youtube.com/watch?v=40wUdqGZ2rw |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
