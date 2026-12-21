# L02. El ciclo de scan y el modelo de ejecución por OB (con puente desde Studio 5000)

> Módulo M01 · Prerrequisitos: L01 · Duración estimada: 3 h · Versión: TIA Portal V21

## Objetivo

Al terminar esta lección podrás:

1. Describir las fases del ciclo de la S7-1200 G2 (escribir salidas, leer entradas, ejecutar los OB de ciclo) y predecir con eso el resultado de una lógica.
2. Explicar el tiempo de ciclo: vigilancia de tiempo máximo, tiempo mínimo, carga de comunicación y qué pasa si se excede.
3. Elegir el tipo de OB correcto (ciclo, interrupción cíclica, hardware, arranque, error) según su prioridad.
4. Traducir tareas, programas, rutinas y AOI de Studio 5000 a OB, grupos, FB/FC y DB de TIA Portal.

## Prerrequisitos

- L01: proyecto `EstacionLlenado` con `PLC_Estacion` (CPU 1214C G2, FW V4.1) corriendo en PLCSIM.
- Ladder básico de Studio 5000 (contactos, bobinas, tareas).

## Por qué importa

Casi todas las fallas "misteriosas" que verás en planta se explican con el ciclo: una salida que parpadea porque dos redes la escriben, un pulso de sensor que el programa nunca ve porque dura menos que un ciclo, un PID inestable porque corre en el ciclo libre en vez de un periodo fijo, una CPU que se va a STOP por exceder el tiempo de ciclo. Además, vienes de Studio 5000: las ideas son parecidas pero los nombres y algunas reglas no, y un error de traducción aquí se arrastra todo el curso.

## El ciclo de la S7-1200 G2, fase por fase

El manual de la S7-1200 G2 describe así cada ciclo en RUN (S31, S12):

1. **Escribir salidas**: la CPU toma los valores de la imagen de proceso de salidas (las direcciones `%Q`) y los escribe en las salidas físicas de la CPU, de las signal boards (SB) y de los módulos (SM) configurados con actualización automática, que es la opción por defecto.
2. **Leer entradas**: copia el estado de las entradas físicas a la imagen de proceso de entradas (`%I`).
3. **Ejecutar el programa**: corre todos los OB de ciclo de programa (program cycle OB) con los FC y FB que llaman, del primero al último. Si hay varios OB de ciclo, se ejecutan en orden numérico, empezando por el número menor; `Main` (OB1) es el de por defecto.
4. **Comunicación y autodiagnóstico**: no son una fase fija al final; ocurren periódicamente durante todo el ciclo y pueden interrumpir al programa (S31).

El manual del S7-1500 describe el mismo modelo empezando por la actualización de la imagen de entradas y terminando con la de salidas (S11). No es una contradicción: es el mismo círculo visto desde otro punto. Lo que importa es que **entre la lectura de entradas y la escritura de salidas corre tu programa completo**.

Tres consecuencias que debes tener presentes desde hoy:

- **El programa no lee el sensor, lee la foto del sensor.** Si una entrada cambia a la mitad del ciclo, el programa no lo ve hasta el siguiente. Si un pulso dura menos que un ciclo, puede perderse.
- **Las salidas no salen cuando la bobina se activa, sino al inicio del siguiente ciclo.** Por eso, si dos redes escriben la misma salida, **gana la última escritura del ciclo**: es la que queda en la imagen cuando se copia a la salida física.
- **Existe el acceso inmediato.** Agregar `:P` a una dirección (por ejemplo `%I0.0:P`) lee el valor físico en ese instante sin pasar por la imagen de proceso; las lecturas `:P` son de solo lectura en entradas y no modifican la imagen (S31). Se usa en casos puntuales, no como costumbre.

La G2 tiene 32 imágenes de proceso parciales (PIP0 a PIP31); PIP0 es la de por defecto y se actualiza en cada ciclo, y las demás se asignan a OB de interrupción (S31). Para este curso basta PIP0.

## Tiempo de ciclo: máximo, mínimo y carga de comunicación

Las propiedades de la CPU tienen una sección **Cycle** en la configuración del dispositivo (Device configuration) (S31) [verificado en manual G2 de V20, pendiente confirmar en V21]:

| Parámetro | Rango | Valor por defecto en G2 | Qué hace |
|---|---|---|---|
| Tiempo máximo de ciclo (cycle monitoring time) | 1 a 6000 ms | 150 ms | Siempre activo. Si un ciclo lo excede, se genera un error de tiempo. |
| Tiempo mínimo de ciclo | 1 ms al máximo | Activado, 1 ms | La CPU espera al terminar los OB de ciclo hasta cumplirlo; ese tiempo lo usa para diagnóstico y comunicación. |
| Carga de comunicación (Communication load) | porcentaje | 50% en G2 (en S7-1200 clásica era 20%) | Porcentaje del tiempo dedicado a comunicación. |

Fuentes: S31 (rangos y valores), S16 (lista de verificación de migración: mínimo activado por defecto en G2, carga de comunicación 50% en G2 con V20). El manual sugiere bajar la carga de comunicación si usas muchos OB de mayor prioridad, y aclara que la comunicación tiene prioridad 15 en la G2 (S31).

Qué pasa si excedes el tiempo máximo (S31):

- Si existe el OB de error de tiempo (Time error interrupt, **OB 80**), la CPU lo ejecuta.
- Si no existe y nunca se cargó, la CPU ignora el primer exceso y sigue en RUN; si en el mismo ciclo se llega a dos veces el tiempo máximo, escribe en el buffer de diagnóstico y pasa a STOP.
- Si el OB 80 se cargó antes y luego se borró, la CPU pasa a STOP al primer evento de tiempo.
- La instrucción `RE_TRIGR` reinicia la vigilancia, pero solo mientras el ciclo dure menos de diez veces el máximo configurado; dos excesos en el mismo ciclo sin reinicio mandan a STOP aunque exista OB 80.

Conclusión de integrador: el tiempo máximo no es un número para "subir hasta que deje de fallar"; es una alarma de que algo en tu programa (un bucle, una espera) está mal diseñado.

## El modelo de ejecución por OB y sus prioridades

Un OB (organization block) es la interfaz entre el sistema operativo y tu programa: cada OB está ligado a un evento. Prioridades en la S7-1200 G2, de 1 (la más baja) a 26 (S31, S12):

| Evento / OB | Cuántos | Prioridad | Uso típico en la estación |
|---|---|---|---|
| Ciclo de programa (`Main`, OB1) | 1 evento, varios OB | 1 | Toda la lógica normal |
| Arranque (Startup) | 1 evento, varios OB | 1 | Inicializar valores al pasar de STOP a RUN |
| Interrupción cíclica (Cyclic interrupt; el manual usa OB 30 de ejemplo) | hasta 20 | 8 a 17 | Lazos con periodo fijo (PID), muestreo analógico |
| Interrupción de hardware (Hardware interrupt) | hasta 50 eventos | 16 | Flanco de un sensor rápido |
| Error de tiempo (OB 80) | 1 | 22 | Reaccionar a ciclo excedido |
| Error de diagnóstico | 1 | 5 | Falla de canal o módulo (L16) |
| Falla de rack o estación / extraer o insertar módulos | 1 c/u | 6 | Periferia PROFINET (L16, L20) |
| Error de programación / error de acceso a E/S | 1 c/u | 7 | Errores dentro del código |

Reglas que salen de la tabla (S31):

- Un evento de mayor prioridad interrumpe al OB que esté corriendo; este continúa cuando termina el otro. OB1 tiene prioridad 1: casi todo lo puede interrumpir.
- Eventos de igual prioridad se atienden en orden de llegada.
- Cada tipo de evento tiene su cola; si se llena, el siguiente evento se pierde y se genera un error de tiempo.
- El OB de arranque corre una vez en cada paso de STOP a RUN. Durante el arranque las interrupciones se encolan y no hay vigilancia de ciclo. Su información de arranque trae `LostRetentive` y `LostRTC` (S31, S12).
- La interrupción cíclica tiene resolución de microsegundos en la G2 (en la S7-1200 clásica se configuraba en milisegundos), un desfase (phase shift) opcional para que dos OB cíclicos no coincidan, y su periodo se cambia en las propiedades del OB, pestaña "Cyclic interrupt" (S31, S30) [verificado en manual G2 de V20, pendiente confirmar en V21].
- La G2 sí tiene OB de error de programación y de acceso a E/S (en el manual: OB 121 y OB 122), que la S7-1200 clásica no tenía (S31).

Si usas la S7-1500 (con STEP 7 Professional): el modelo es el mismo y las cifras cambian; el manual de ciclo del S7-1500 indica también 1 ms como tiempo mínimo por defecto (S11).

## Puente desde Studio 5000

La correspondencia de estructuras la propone Hans Schrynemakers (K02); la columna de criterio es de este curso.

| Studio 5000 | TIA Portal | Lo que cambia y te puede morder |
|---|---|---|
| Continuous task | OB de ciclo (`Main`, OB1) | En TIA puedes tener varios OB de ciclo; corren en orden de número. |
| Periodic task | OB de interrupción cíclica | Prioridad 8-17 en G2; si su código dura más que su periodo, se pierden eventos. |
| Event task | OB de interrupción de hardware | Se liga a un evento de un canal (flanco de entrada, contador rápido). |
| Program (contenedor dentro de una tarea) | Grupo de bloques (carpeta) | Según K02, los grupos solo organizan, nunca "se ejecutan", y se ordenan alfabéticamente. Lo que se ejecuta es lo que llama el OB. |
| Routine | FC o FB | En TIA nada corre si no se llama desde un OB (o desde un bloque que un OB llama). |
| Add-On Instruction | FB con DB de instancia | Los datos persistentes del FB viven en su DB de instancia (L07, L08). |
| Controller tags | DB globales (y tabla de tags para E/S) | Siemens recomienda DB globales en lugar de marcas `%M` (S09). |
| Program tags | Variables Static de un FB y Temp | Temp se pierde al terminar el bloque (L07). |
| UDT | PLC data type (UDT) | L09. |

Dos afirmaciones de K02 que debes tomar con criterio: que las CPU Siemens logran ciclos de 1 ms frente a tareas periódicas de 10 ms consideradas rápidas en Rockwell, y que los FB se pueden modificar sin parar la CPU, a diferencia de las AOI [fuente única]. La segunda depende de qué cambies y de cómo cargues; se revisa en L16. Además, K02 lista números de OB del estilo S7-300/400 (por ejemplo, rangos fijos para interrupciones cíclicas); en la G2 usa la tabla de arriba y el número que TIA asigna al crear el OB.

## Ejemplo en PLCSIM

Vas a medir el ciclo con el propio programa y a comprobar "gana la última escritura".

Preparación (bloques de demostración, no forman parte de la estación; bórralos al terminar):

1. Crea un DB global `DB_ScanDemo` con `cycleCount` (DInt), `cyclicCount` (DInt), `lastCycleCount` (DInt) y `cyclesPer100ms` (DInt).
2. Crea un OB de interrupción cíclica con periodo de 100 ms (TIA propone el número; el manual usa OB 30 como ejemplo) (S31).
3. Si aún no tienes la tabla de tags de L03, declara temporalmente `startPb`, `resetPb` (entradas) y `lampRun` (salida) en la tabla por defecto; en L03 los moverás a `IO_Estacion`.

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
2. En las propiedades de la CPU, sección Cycle, cambia el tiempo mínimo de ciclo a 10 ms, compila y carga.
   - Esperado: `cyclesPer100ms` baja a alrededor de 10. Acabas de ver el tiempo mínimo de ciclo en acción. Regrésalo a su valor por defecto (activado, 1 ms) al terminar.
3. En PLCSIM, pon `startPb` = 1 y `resetPb` = 0 (puedes usar una SIM table; se formaliza en L14; Hegamurl la muestra en H09, 15:21-16:17).
   - Esperado: `lampRun` = 0. La red 3 sobrescribe a la red 2.
4. Pon `resetPb` = 1.
   - Esperado: `lampRun` = 1 sin importar `startPb`. "Gana la última escritura del ciclo".

## Práctica

Entregable: documento `L02-ciclo.md` en tu carpeta del proyecto con:

1. La tabla de equivalencias Studio 5000 → TIA de esta lección, completada con un ejemplo de tu proyecto de semáforo de Udemy (qué rutina sería FC y cuál FB).
2. Predicción escrita, antes de simular, del resultado de estos tres programas; después simúlalos y anota si acertaste:
   - a) Red 1: `startPb` → bobina `conveyorRun`. Red 2: `stopPb` NC → bobina `conveyorRun`. ¿Qué hace la banda con `startPb` = 1 y `stopPb` = 1?
   - b) Una entrada que en PLCSIM pones en 1 y regresas a 0 muy rápido. ¿Siempre la verá el programa? ¿De qué depende?
   - c) El OB cíclico de 100 ms escribe `lampFault` := 1 y OB1 escribe `lampFault` := 0 en cada ciclo. ¿Qué verías en la salida física?
3. Para la estación: decide qué partes irán en OB1 y cuáles en un OB cíclico (pista: el escalamiento del nivel `tankLevelRaw` y un eventual PID son candidatos a periodo fijo).
4. Borra `DB_ScanDemo` y el OB cíclico de demostración, guarda y crea un `.zap21` fechado.

## Errores comunes

| Error | Por qué ocurre | Cómo evitarlo |
|---|---|---|
| Creer que la instrucción lee el sensor "en ese momento" | El programa trabaja con la imagen de proceso (S31) | Razonar siempre con la foto del ciclo; `:P` solo si de verdad se justifica |
| Escribir una salida en dos redes o en dos OB | La última escritura del ciclo manda | Una sola escritura por salida (regla que se formaliza en L06) |
| Poner lógica lenta o bucles en un OB cíclico rápido | Si el OB tarda más que su periodo, se pierden eventos y hay error de tiempo (S31) | Periodo realista y código corto en OB cíclicos |
| Subir el tiempo máximo de ciclo para "quitar" el STOP | Esconde un problema de diseño | Encontrar qué alarga el ciclo |
| Suponer que el orden de OB1 es como el orden de programas en Rockwell | En TIA solo corre lo que se llama, en el orden de las llamadas | Diagrama de llamadas en el README (L23) |
| Copiar números de OB de material de S7-300/400 | Los rangos cambian por familia | Usar el número que TIA asigna |

## Tabla de decisión: ¿en qué OB va esta lógica?

| Si la lógica... | Ponla en | Por qué |
|---|---|---|
| Es secuencia, interbloqueos, modos, HMI | OB de ciclo (`Main`) a través de `FB_Station` | Es la mayoría del programa |
| Necesita periodo constante (PID, filtro, integración de caudal) | OB de interrupción cíclica | El tiempo entre ejecuciones es fijo |
| Debe reaccionar a un flanco más corto que el ciclo | OB de interrupción de hardware | No depende del ciclo |
| Debe inicializar valores al arrancar | OB de arranque | Corre una vez en STOP → RUN |
| Debe decidir qué hacer si el ciclo se excede | OB 80 | Si no existe, la CPU puede ir a STOP |
| Debe reaccionar a una tarjeta o estación que falla | OB de diagnóstico / falla de rack | Se programa en L16 |

## Puntos clave

- Ciclo de la G2: escribir salidas, leer entradas, ejecutar los OB de ciclo; comunicación y diagnóstico ocurren a lo largo del ciclo.
- Gana la última escritura del ciclo; una salida se escribe en un solo lugar.
- Tiempo máximo por defecto 150 ms (1-6000 ms), mínimo activado en 1 ms en la G2; exceder el máximo puede llevar a STOP.
- Prioridades de 1 a 26: OB1 tiene la más baja; las interrupciones cíclicas van de 8 a 17.
- Del mundo Rockwell: tarea continua → OB1, periódica → interrupción cíclica, evento → interrupción de hardware, AOI → FB con DB de instancia.

## Quiz

1. Enumera en orden las fases del ciclo de la S7-1200 G2 según su manual.
2. Tu ciclo pasa de 2 ms a 180 ms después de agregar un bucle. Con la configuración por defecto, ¿qué puede pasar y qué haces?
3. ¿Para qué sirve el tiempo mínimo de ciclo y cuál es su valor por defecto en la G2?
4. Tienes que correr un PID del nivel del tanque cada 100 ms. ¿Qué OB usas y por qué no OB1?
5. ¿Cuál es el equivalente en TIA Portal de una AOI de Studio 5000?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Escribir la imagen de salidas a las salidas físicas, leer las entradas físicas a la imagen de entradas y ejecutar los OB de ciclo en orden numérico; la comunicación y el autodiagnóstico ocurren periódicamente durante el ciclo (S31).
2. 180 ms excede el máximo por defecto de 150 ms: se genera un error de tiempo; si no hay OB 80 y nunca se cargó, la CPU tolera el primer exceso, pero dos excesos en el mismo ciclo la mandan a STOP (S31). Lo correcto es corregir el bucle, no subir el límite.
3. Hace que la CPU espere al final de los OB de ciclo hasta cumplir ese tiempo, para tener un ciclo más estable; el tiempo sobrante se usa para comunicación y diagnóstico. En la G2 está activado y vale 1 ms por defecto (S31, S16).
4. Un OB de interrupción cíclica de 100 ms, porque el tiempo entre ejecuciones es constante; en OB1 el intervalo varía con la carga y la comunicación (S31).
5. Un FB con su DB de instancia (K02).

</details>

## Para profundizar

- **Bee (B01)**: cap. 2, págs. 38-62 impresas (PDF 55-79): estructura del programa, estructura de llamadas y dependencias. Cap. 4, págs. 112-115 (PDF 129-132): diferencias entre Siemens y otros PLC. Bee usa S7-1500/V17; los valores de ciclo de la G2 de esta lección vienen de su manual.
- **Hegamurl**: H01 "PLC Programming (Beginner Intro)" (V15), 02:54: OB1 y su ejecución cíclica automática. H09 (V20), 15:21-16:17: SIM tables, que usas en el ejemplo.

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Fases del ciclo de la G2, `:P`, PIP0-PIP31 | Verificado en manual G2 (colección V20 y PDF V1.0) | S31, S12 |
| Rangos y valores por defecto de tiempo máximo y mínimo; comportamiento sin OB 80; `RE_TRIGR` | Verificado en manual G2 | S31 |
| Mínimo activado y carga de comunicación 50% por defecto en G2 | Verificado (guía de migración, con TIA V20) | S16, S31 |
| Tabla de prioridades de OB de la G2 | Verificado en manual G2 | S31, S12 |
| Sección "Cycle" en propiedades de la CPU; pestaña "Cyclic interrupt" en propiedades del OB | [verificado en manual G2 de V20, pendiente confirmar en V21] | S31 |
| Resolución en µs de interrupciones cíclicas en G2 | Verificado | S31, S30 |
| Equivalencias Studio 5000 → TIA | [fuente única] para el mapeo de nombres | K02 |
| Ciclos de 1 ms vs 10 ms y FB modificables sin STOP | [fuente única] | K02 |
| Bloques `DB_ScanDemo` y OB cíclico de demostración | Agregados por esta lección, solo para demostración; se borran en la práctica | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 | https://cache.industry.siemens.com/dl/files/040/90885040/att_970576/v1/81318674_Programming_guideline_DOC_v16_en.pdf |
| S11 | Siemens AG | SIMATIC S7-1500 Cycle and response times, Function Manual | https://cache.industry.siemens.com/dl/files/558/59193558/att_112303/v1/s71500_cycle_and_reaction_times_function_manual_en-US_en-US.pdf |
| S12 | Siemens AG | S7-1200 G2: Program cycle OB; Processing the scan cycle in RUN mode; Event execution priorities and queuing; Cyclic interrupt OB; Startup OB | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/organization-blocks-obs/program-cycle-ob |
| S16 | Siemens AG | SIMATIC S7-1200 G2 Migration Guideline V1.3 | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S30 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S31 | Siemens AG | S7-1200 G2 Programmable Logic Controller, System Manual V1.0 01/2025 (4.4.4-4.4.7, 4.4.5.6) | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/processing-the-scan-cycle-in-run-mode |
| K02 | Hans Schrynemakers | Structuring PLC Applications: Rockwell Studio 5000 vs. Siemens TIA Portal | https://www.plcskilltree.com/blog/structuring-plc-applications-rockwell-studio-5000-vs-siemens-tia-portal |
| H01 | Hegamurl | TIA Portal: PLC Programming (Beginner Intro) | https://www.youtube.com/watch?v=40wUdqGZ2rw |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
