# L03. Hardware, direccionamiento y tabla de tags a partir de una lista de E/S

> Módulo M01 · Prerrequisitos: L01, L02 · Duración estimada: 3-4 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Configurar la CPU 1511-1 PN y sus módulos centrales de E/S a partir de la lista de E/S de la estación, sabiendo qué trae la CPU y qué no.
2. Entender cómo TIA Portal asigna direcciones de E/S y qué pasa cuando las cambias.
3. Construir la tabla de tags `IO_Estacion` (a mano y por importación desde Excel) y decidir qué tags son accesibles y escribibles desde la HMI.
4. Revisar las propiedades de la CPU y de los módulos que un integrador nunca deja "en default sin pensar": seguridad, marcas de sistema y de reloj, ciclo, rango analógico, reacción de salidas en STOP.

## Prerrequisitos

- L01: proyecto `EstacionLlenado` con `PLC_Estacion` (CPU 1511-1 PN, 6ES7511-1AL03-0AB0).
- L02: ciclo de scan e imagen de proceso.

## Por qué importa

La lista de E/S es el contrato entre el eléctrico y el programador. Si la configuración de hardware no la refleja exactamente, el programa puede estar "bien" y la máquina mal. En una integradora además se te va a pedir lo contrario: que un cambio de tablero (mover una entrada de borne o de módulo) no obligue a tocar el programa. Eso solo se logra si programas con símbolos y no con direcciones.

## Qué trae la CPU 1511-1 PN y qué no

Datos de la hoja de datos de la CPU (S74, variante SIPLUS basada en 6ES7511-1AL03-0AB0) y del manual de sistema S7-1500 (S70):

| Característica | CPU 1511-1 PN | Nota para el integrador |
|---|---|---|
| E/S integradas | **No tiene** | Todas las señales llegan por módulos centrales (en el mismo riel) o por periferia descentralizada (L20) |
| Módulos por rack | 32 como máximo (CPU + 31 módulos), en una sola fila | S70: el sistema S7-1500 tiene hasta 32 módulos que ocupan slots |
| Potencia al bus de fondo | La CPU alimenta 10 W | Si los módulos piden más, hace falta una fuente de sistema (PS) (S70, S74). TIA muestra el balance; en simulación no te detiene |
| Memoria de trabajo | 300 KB programa, 1.5 MB datos | Requiere SIMATIC Memory Card |
| Memoria retentiva | Hasta 216 KB en total (1.5 MB con la fuente PS 60W 24/48/60 V DC HF) | Para marcas, tiempos, contadores, DB y datos tecnológicos (S49, colección de manuales S7-1500 V21) |
| Imagen de proceso | 32 KB de entradas / 32 KB de salidas; 32 imágenes parciales | Todas las E/S están dentro de la imagen de proceso |
| PROFINET | 1 interfaz, 2 puertos con switch; IO-Controller e IO-Device | Se usa en L20 y L21 |
| Marcas de reloj | 8 bits en un byte | Ver propiedades de la CPU |
| Servidor web y servidor OPC UA | Sí | No se usan en el curso |

Firmware: usa el de L01 (V4.1 si tu catálogo lo ofrece; S75 [extracto de buscador]).

## Módulos de la estación

La lista de `convenciones.md` tiene 10 entradas digitales, 6 salidas digitales y 1 entrada analógica. Con tres módulos centrales de la familia S7-1500 cubres todo y quedas con reserva:

| Slot | Módulo | Número de artículo | Qué aporta | Fuente |
|---|---|---|---|---|
| 1 | CPU 1511-1 PN (`PLC_Estacion`) | 6ES7511-1AL03-0AB0 | Procesamiento, PROFINET | S74, S75 |
| 2 | DI 16x24VDC HF | 6ES7521-1BH00-0AB0 | 16 entradas digitales; retardo de entrada configurable de 0.05 a 20 ms, 3.2 ms por defecto | S72 |
| 3 | DQ 16x24VDC/0.5A HF | 6ES7522-1BH01-0AB0 | 16 salidas digitales; reacción configurable a STOP de la CPU | S73 |
| 4 | AI 8xU/I/RTD/TC ST | 6ES7531-7KF00-0AB0 | 8 entradas analógicas; `tankLevelRaw` en el canal 0 | S71 |

Reserva: 6 DI, 10 DQ y 7 AI para cambios de último momento. En una máquina real agregarías la fuente de carga de 24 V y, si el balance de potencia lo pide, una fuente de sistema en el slot 0; en simulación no hacen falta.

Dos parámetros de módulo que no se dejan en default sin pensar:

- **AI, tipo de medición**: el módulo viene configurado de fábrica en **tensión ±10 V** (S71). El transmisor de nivel LT1 se plantea como 4-20 mA a dos hilos, así que el canal 0 se cambia a **Current 2WMT (2-wire transmitter), 4 mA to 20 mA**. Desactiva los canales que no uses: el ciclo del módulo se acorta y evitas diagnósticos falsos (S71).
- **DQ, reacción a STOP de la CPU (Reaction to CPU STOP)**: opciones apagar (Turn off, por defecto), mantener el último valor o valor sustituto, por canal (S73). Para la estación, apagar: una válvula de llenado no debe quedarse abierta con la CPU en STOP.

> **Si usas S7-1200 G2:** la CPU 1214C G2 DC/DC/DC (6ES7214-1AH50-0XB0) trae **14 DI y 10 DQ integradas y ninguna entrada analógica** (la S7-1200 clásica traía 2 AI) (S31, S30, S16). Las 10 DI y 6 DQ de la estación caben en la CPU; para `tankLevelRaw` agrega un **SM 1231 AI 8x14 bit (6ES7231-4HF50-0XB0)** o, si son pocas analógicas, una SB 1231 AI 4x14 bit (6ES7231-4HD50-0XB0). Admite 2 signal boards al frente y hasta 10 módulos SM + CM, todos a la derecha y con los CM junto a la CPU; imagen de proceso de 1024 bytes por lado; 250 KB de programa, 750 KB de datos y 20 KB retentivos; 2 puertos PROFINET y hasta 31 dispositivos (S31).

## Asignación de la lista de E/S

| Tag | Tipo | Equipo | Dónde se cablea | Estado eléctrico normal |
|---|---|---|---|---|
| `startPb` | Bool | S1 | DI 16 HF, canal 0 | NA: 1 = presionado |
| `stopPb` | Bool | S2 | DI 16 HF, canal 1 | NC: 1 = no presionado |
| `resetPb` | Bool | S3 | DI 16 HF, canal 2 | NA |
| `autoSel` | Bool | S4 | DI 16 HF, canal 3 | 1 = Auto |
| `eStopOk` | Bool | S0 | DI 16 HF, canal 4 (simulada; ver nota de seguridad) | 1 = cadena cerrada |
| `bottleAtInfeed` | Bool | B1 | DI 16 HF, canal 5 | 1 = hay botella |
| `bottleAtFill` | Bool | B2 | DI 16 HF, canal 6 | 1 = hay botella |
| `bottleAtExit` | Bool | B3 | DI 16 HF, canal 7 | 1 = hay botella |
| `capperUp` | Bool | B4 | DI 16 HF, canal 8 | 1 = en posición |
| `capperDown` | Bool | B5 | DI 16 HF, canal 9 | 1 = en posición |
| `tankLevelRaw` | Int | LT1 | AI 8 ST, canal 0 (4-20 mA, 2 hilos) | 0 a 27648 en rango nominal (S71) |
| `conveyorRun` | Bool | M1 | DQ 16 HF, canal 0 | |
| `stopperExtend` | Bool | Y1 | DQ 16 HF, canal 1 | |
| `fillValveOpen` | Bool | Y2 | DQ 16 HF, canal 2 | |
| `capperExtend` | Bool | Y3 | DQ 16 HF, canal 3 | |
| `lampRun` | Bool | H1 | DQ 16 HF, canal 4 | |
| `lampFault` | Bool | H2 | DQ 16 HF, canal 5 | |

Nota de seguridad (decisión D8): `eStopOk` se simula como entrada estándar para fines didácticos. En una máquina real, el paro de emergencia exige tecnología de seguridad (CPU F y E/S de seguridad, que tu instalación de STEP 7 Safety permitiría configurar), pero queda fuera del alcance de este curso.

## Cómo asigna direcciones TIA Portal

Según el manual de sistema S7-1500 (S70) y los manuales de los módulos (S71, S72, S73):

- Al insertar los módulos, STEP 7 asigna automáticamente las direcciones de E/S y un identificador de hardware (HW identifier). **Las direcciones se pueden cambiar después; el HW identifier no** (S70). Las ves y las cambias en la **vista general del dispositivo (Device overview)** [ruta no verificada en V21].
- Cada módulo ocupa un área continua de direcciones según su volumen de datos, y por defecto queda en la imagen parcial 0 ("Automatic updating") (S70).
- DI 16: dos bytes de entrada, canales 0-7 en el primero y 8-15 en el segundo; la dirección de inicio es libre y los canales se derivan de ella. Si eliges la variante con estado de valor (QI), ocupa dos bytes más (S72). Para el curso, sin QI.
- DQ 16: dos bytes de salida con la misma lógica (S73).
- AI 8: cada canal entrega un valor de 16 bits (una palabra, `%IW`), consecutivos a partir de la dirección de inicio del módulo (S71).
- Valores analógicos en 4-20 mA (S71): 0 = 4 mA, 27648 = 20 mA (rango nominal); hasta 32511 (22.81 mA) es zona de sobrerrango, 32767 es desborde; por debajo de 0 y hasta -4864 (1.185 mA) es zona de subrango, y -32768 es subdesborde (típico de lazo abierto). Para pasar a unidades de ingeniería se normaliza y escala (`NORM_X` y `SCALE_X`), tema de L12.

No escribas direcciones "de memoria": mira las que TIA asignó en tu Device overview y cópialas a tu lista. Las que aparezcan en tu proyecto son las de tu ejemplo.

> **Si usas S7-1200 G2:** STEP 7 asigna las digitales en grupos de 8 puntos (1 byte) aunque el módulo no use todos, y las analógicas en grupos de 4 canales de 2 bytes cada uno; no te deja asignar direcciones de tamaño incorrecto o que choquen. El rango nominal analógico también es 0 a 27648 en corriente y -27648 a 27648 en tensión (S31).

## Propiedades de la CPU que no se dejan sin revisar

| Propiedad (sección del inspector) | Qué revisar | Fuente |
|---|---|---|
| Protection & Security | Al insertar una S7-1500 con FW V2.9 o posterior, el asistente de seguridad configura la protección de datos confidenciales de configuración, el modo de comunicación segura PG/PC y HMI y la protección de acceso; se puede volver a abrir desde la configuración de hardware (S76). La CPU ofrece cuatro niveles de acceso (acceso completo, lectura, solo HMI y sin acceso) y la desactivación de PUT/GET es una de las medidas de protección (S70). Revisa el estado de PUT/GET en tu V21 y déjalo desactivado salvo que un intercambio lo exija; documenta la decisión. | S76, S70 |
| System and clock memory | Si las activas, cada una ocupa un byte de marcas `%M`; la de reloj da 8 bits de frecuencias fijas (S74). Nada debe escribir en esos bytes. | S74, S31 |
| Cycle | Tiempo máximo 150 ms, mínimo 1 ms (L02) | S11 |
| Communication load | 50% por defecto (L02) | S11 |
| Startup | Comportamiento tras encender; qué hacer si la configuración real no coincide con la configurada (S70) | S70 |
| PROFINET interface | Dirección IP y nombre de dispositivo; se trata en L20 | S70 |
| OPC UA y Web server | La CPU los soporta (S74); quedan desactivados en el curso. No los actives "para probar" en una CPU de planta. | S74 |

Los nombres de las secciones del inspector vienen de la documentación de S7-1500 y del material de V17 [ruta no verificada en V21]. Hegamurl muestra el "nivel de protección" con una S7-1200 clásica en V15 (H03, 09:56); en las CPU actuales el esquema pasa por el asistente de seguridad, así que úsalo solo como idea general.

> **Si usas S7-1200 G2:** al insertarla también se lanza el asistente de seguridad; Siemens recomienda desactivar el control de acceso solo durante la puesta en marcha y con personal autorizado. En la G2 la opción "Only allow secure PG/PC and HMI communication" **no se puede desactivar** y PUT/GET viene desactivado por defecto (S16 [fuente única], S31). Las marcas de sistema dan `FirstScan`, `DiagStatusUpdate`, `AlwaysTRUE` y `AlwaysFALSE` (S31). La G2 **no tiene servidor OPC UA** en su manual V1.0 ni en la guía de migración; Siemens lo lista como función futura (S31, S16, S30).

## La tabla de tags en V21

En V21 la documentación describe así las tablas de tags (S37):

- Cada CPU tiene una **tabla de tags estándar** (no se borra, no se renombra) y puedes crear **tablas definidas por el usuario** para agrupar. La tabla **"All tags"** muestra todo junto.
- Columnas de la pestaña PLC tags: Name, Data type, Address, Retain, **Visible in HMI engineering**, **Accessible from HMI/OPC UA/Web API**, **Writable from HMI/OPC UA/Web API**, Supervision, Monitor value (solo online y con "Monitor all"), Comment.
- Otras pestañas: User constants y System constants (estas últimas, como los identificadores de hardware, solo en la estándar y en "All tags").

Criterio de integrador para las tres columnas de HMI:

| Tipo de tag | Visible en ingeniería HMI | Accesible | Escribible |
|---|---|---|---|
| Entradas físicas (`startPb`, sensores) | Sí (para mostrar estado) | Sí | **No**: la HMI nunca escribe una entrada |
| Salidas físicas (`conveyorRun`, válvulas) | Sí | Sí | **No**: los comandos van por `DB_Hmi` (L08, L17) |
| Analógica cruda (`tankLevelRaw`) | No (la HMI usa el valor escalado) | No (actívalo solo si un sistema externo, como OPC UA, necesita el valor crudo) | No |

Importar desde Excel (S37): con la tabla abierta, botón **Import**; eliges el archivo, si importas tags, constantes o ambos, y la sincronización **por nombre** o **por dirección** (los existentes con el mismo nombre o dirección se sobrescriben); errores y advertencias quedan en un registro. El archivo `.xlsx` debe tener una primera hoja `PLCTags` y una segunda `TagTableProperties`; los encabezados van en inglés y solo pueden ser: Name, Path, Data Type, Logical Address, Comment, Hmi Visible, Hmi Accessible, Hmi Writeable, Typeobject ID, Version ID (los dos últimos no se tocan a mano). Truco: exporta primero una tabla pequeña con el botón de exportar y úsala como plantilla. Si aparece el mensaje de "Missing version ID", Siemens indica poner la propiedad extendida `TIA_Version` = `1.0` en el archivo.

Puente desde Studio 5000: la tabla de tags cumple el papel que tus nombres de E/S y alias cumplían en tu proyecto de Rockwell; la diferencia importante es que aquí el nombre simbólico es el que usa todo el programa, y la dirección se puede mover sin tocar la lógica.

## Ejemplo en PLCSIM

Objetivo: probar que cada entrada de la lista llega al tag correcto.

1. En la vista de dispositivos, inserta a la derecha de `PLC_Estacion` los módulos de la tabla (DI 16 HF en el slot 2, DQ 16 HF en el 3, AI 8 ST en el 4). En el canal 0 del AI elige Current 2WMT, 4-20 mA; en la DQ deja "Turn off" como reacción a STOP. Compila.
2. Abre el Device overview y anota las direcciones asignadas a DI, DQ y AI.
3. Crea la tabla de tags `IO_Estacion` (fuera de la tabla estándar) y declara los 17 tags con sus direcciones y comentarios (el comentario incluye el equipo: "S2 Botón de paro, NC"). Borra los tags temporales que creaste en L02.
4. Carga a PLCSIM y pon RUN.
5. En PLCSIM, crea una SIM table y carga los tags del proyecto (Hegamurl lo muestra con S7-1500 en V15 en H02, 10:15, y en V20 en H09, 15:21-16:17).
6. En TIA Portal, abre `IO_Estacion` y activa "Monitor all" (S37).
7. Para cada entrada: cámbiala en la SIM table y observa la columna Monitor value de la tabla de tags.

Resultado esperado: cada entrada cambia solo su propio tag. Si al mover `bottleAtFill` cambia `bottleAtExit`, hay un error de dirección. Para `tankLevelRaw`, escribe 13824 en la SIM table: es la mitad de 27648, o sea 50% del rango (12 mA). Prueba también 32767: es el valor que verías con el transmisor en desborde.

Ojo con `stopPb`: déjala en 1 en la SIM table como estado normal de la máquina (botón NC no presionado). Si la dejas en 0, cuando programes en L04 verás la banda "que no arranca": no es un error de lógica, es que simulaste un paro presionado.

## Práctica

Entregable: hardware y tags de la estación listos para programar.

1. Configuración: `PLC_Estacion` (CPU 1511-1 PN) + DI 16x24VDC HF + DQ 16x24VDC/0.5A HF + AI 8xU/I/RTD/TC ST, compilada sin errores, con el canal 0 del AI en 4-20 mA y los canales sin uso desactivados.
2. Tabla `IO_Estacion` con los 17 tags, comentarios con número de equipo y columnas de HMI según el criterio de esta lección. Hazla en Excel con el formato de S37 e impórtala.
3. Cambia la dirección de inicio del módulo DI 16 en el Device overview y compila. Revisa en la tabla de tags si las direcciones de los tags se ajustaron solas a la nueva dirección o se quedaron en la anterior: este comportamiento no se verificó en la documentación de V21, así que tu observación es la respuesta [no verificado en V21]. Si se quedaron en la anterior, corrígelas en la tabla: es el único lugar que tocas, la lógica no cambia. Después regresa el módulo a su dirección original. Anota en `L03-hardware.md` qué pasó y si el HW identifier cambió (no debe cambiar, S70).
4. Registra en `ENTORNO.md` las decisiones del asistente de seguridad, el estado de PUT/GET y si activaste marcas de sistema o de reloj (y en qué byte).
5. Archiva `.zap21` fechado.

## Errores comunes

| Error | Consecuencia | Cómo evitarlo |
|---|---|---|
| Programar con `%I0.6` en lugar de `bottleAtFill` | Un cambio de cableado obliga a reescribir el programa | Símbolos siempre (S09, cap. 3.6) |
| Todo en la tabla estándar, sin comentarios | Nadie encuentra nada en planta | Tablas por función y comentario con número de equipo |
| Dejar el canal AI en ±10 V con un transmisor de 4-20 mA | Lecturas sin sentido o diagnóstico de canal (S71) | Configurar tipo y rango igual al del transmisor |
| Dejar canales analógicos sin uso activados | Ciclo de módulo más largo y diagnósticos falsos (S71) | Desactivarlos |
| Salidas con "Keep last value" en STOP sin analizarlo | Una válvula puede quedarse abierta con la CPU parada (S73) | "Turn off" salvo justificación documentada |
| Ignorar el balance de potencia del bus de fondo | En una máquina real, módulos sin alimentación suficiente (S70, S74) | Revisarlo en TIA y agregar PS si hace falta |
| Elegir un firmware distinto al del equipo real | La carga falla o pierdes funciones (S01) | Firmware del equipo real; V4.1 en el curso |
| Activar marcas de reloj y escribir en ese byte | Funciones corrompidas | Documentar el byte y no escribirlo |
| Dejar `Writable from HMI` en entradas y salidas | La HMI puede forzar la máquina | Comandos HMI solo por `DB_Hmi` |
| Abrir el acceso completo o PUT/GET "para que no moleste" y olvidarlo | CPU sin protección en planta (S70, S76) | Solo en puesta en marcha y documentado |

## Checklist de configuración de hardware y tags

- [ ] Número de artículo y firmware de cada módulo igual al del tablero real (o al de la lista de materiales).
- [ ] Balance de potencia del bus de fondo revisado (fuente de sistema si hace falta).
- [ ] Tipo y rango de cada canal analógico igual al del transmisor; canales sin uso desactivados.
- [ ] Reacción de las salidas a STOP de la CPU decidida y documentada.
- [ ] Device overview revisado; direcciones copiadas a la lista de E/S.
- [ ] Tabla `IO_Estacion` completa, con comentario y equipo en cada tag.
- [ ] Columnas de HMI: entradas y salidas físicas sin escritura.
- [ ] Asistente de seguridad completado; nivel de acceso y PUT/GET documentados.
- [ ] Marcas de sistema y reloj: desactivadas o documentadas con su byte.
- [ ] Reserva de E/S anotada (en la estación: 6 DI, 10 DQ, 7 AI).

## Puntos clave

- La CPU 1511-1 PN no tiene E/S integradas: la estación usa DI 16 HF, DQ 16 HF y AI 8 ST en el mismo rack.
- TIA asigna direcciones al insertar módulos; las cambias en el Device overview; el HW identifier no cambia.
- El AI viene en ±10 V de fábrica: el canal del nivel se configura en 4-20 mA (0 a 27648 nominal).
- Programar con símbolos permite mover direcciones sin tocar el programa.
- En V21 la tabla de tags controla visibilidad, acceso y escritura desde HMI/OPC UA/Web API; las E/S físicas no se escriben desde HMI.

## Quiz

1. ¿Qué diferencia hay entre la dirección `%I0.6` y el símbolo `bottleAtFill`, y cuál usas en el programa?
2. Cambias la dirección de inicio del módulo DI 16 en el Device overview. ¿Qué pasa con un programa escrito solo con símbolos, y qué pasa con el HW identifier del módulo?
3. El transmisor de nivel es de 4-20 mA a dos hilos. ¿Qué cambias en el AI 8xU/I/RTD/TC ST y qué valor crudo corresponde a 12 mA?
4. ¿Qué controlan las columnas "Accessible from HMI/OPC UA/Web API" y "Writable from HMI/OPC UA/Web API"?
5. ¿Qué reacción a STOP de la CPU eliges para la salida `fillValveOpen` y por qué?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. `%I0.6` es la posición en la imagen de entradas (la de tu ejemplo); `bottleAtFill` es el nombre simbólico ligado a esa dirección en la tabla de tags. En el programa se usa el símbolo, para que un cambio de dirección no obligue a tocar la lógica (S09).
2. La lógica no necesita cambios, porque el programa referencia nombres, no direcciones: lo único que debe apuntar a las direcciones nuevas es la tabla de tags (si TIA no las ajusta solas, las corriges ahí, en un solo lugar; la práctica 3 te dice qué hace tu V21). Luego compilas y cargas. El HW identifier no cambia: STEP 7 lo asigna al insertar el módulo y no se puede modificar (S70).
3. El canal viene en tensión ±10 V; se cambia a Current 2WMT, 4 a 20 mA (S71). 12 mA es la mitad del rango: 13824 (0 = 4 mA, 27648 = 20 mA).
4. Si HMI, OPC UA o Web API pueden acceder al tag en runtime, y si además pueden escribirlo (S37). En la estación, las E/S físicas son accesibles pero no escribibles.
5. "Turn off" (el valor por defecto, S73): con la CPU en STOP la válvula de llenado debe cerrarse. Mantener el último valor podría dejarla abierta y derramar producto.

</details>

## Para profundizar

- **Bee (B01)**: cap. 1, págs. 12-15 impresas (PDF 29-32): agregar y configurar dispositivos, con S7-1500 y V17, la misma familia de la CPU base.
- **Hegamurl**: H03 "Hardware Configuration" (V15, S7-1200 clásica), 02:25 (CPU compacta "C" y "PN"), 03:21 (elegir firmware), 06:10 (clock memory), 06:38-07:07 (direcciones de E/S), 08:59 (reasignar direcciones), 09:56 (nivel de protección; en las CPU actuales es otro esquema). H04 "PLC Tags" (V15), 02:54-03:50 (lista de E/S), 06:40 (nueva tabla de tags), 07:12 (tag con comentario), 09:40 (importar desde Excel), 11:07 (accesibilidad desde HMI/OPC UA). H02 (S7-1500), 10:15 (SIM table con tags del proyecto).

## Estado de verificación

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| CPU 1511-1 PN: sin E/S integradas, memoria, imagen de proceso, PROFINET, 10 W al bus, OPC UA y web server | Verificado (hoja de datos 02/2026, variante SIPLUS basada en 6ES7511-1AL03-0AB0) | S74 |
| CPU 1511-1 PN: memoria de trabajo 300 KB / 1.5 MB y área retentiva de 216 KB (1.5 MB con PS 60W HF) | Verificado en la colección de manuales S7-1500 V21 (corregido: antes decía 256 KB) | S49 |
| Hasta 32 módulos por rack; fuente de sistema si la potencia de la CPU no alcanza | Verificado (manual de sistema S7-1500, 2014) | S70 |
| DI 16x24VDC HF 6ES7521-1BH00-0AB0: 16 canales, retardo 0.05-20 ms (3.2 ms por defecto), 2 bytes (+2 con QI) | Verificado (manual de equipo 11/2026) | S72 |
| DQ 16x24VDC/0.5A HF 6ES7522-1BH01-0AB0: reacción a STOP (Turn off por defecto, último valor, sustituto) | Verificado (manual 11/2015) | S73 |
| AI 8xU/I/RTD/TC ST 6ES7531-7KF00-0AB0: ±10 V por defecto, 4-20 mA 2WMT, tabla 0/27648/32511/32767/-4864 | Verificado (manual 07/2014) | S71 |
| Asignación automática de direcciones, direcciones cambiables, HW identifier fijo, PIP0 por defecto | Verificado (manual de sistema S7-1500, 2014) | S70 |
| Device overview como lugar para cambiar direcciones | [ruta no verificada en V21] | — |
| Si los tags se ajustan solos al cambiar la dirección de un módulo | No verificado en V21 (la práctica 3 lo comprueba) | — |
| Asistente de seguridad en S7-1500 FW V2.9+ | [verificado en material de V17, pendiente confirmar en V21] | S76 |
| Cuatro niveles de acceso; desactivar PUT/GET como medida | Verificado (manual de sistema S7-1500, 2014) | S70 |
| Valor por defecto de PUT/GET en S7-1500 con V21 | No verificado | — |
| Secciones del inspector (Protection & Security, System and clock memory, Cycle, Startup) en V21 | [ruta no verificada en V21] | — |
| Datos de la S7-1200 G2 en los recuadros | Verificado (manual G2 V1.0, guía de migración, presentación técnica 2026); comunicación segura no desactivable [fuente única] | S31, S16, S30 |
| Columnas de la tabla de tags, tabla estándar, "All tags", "Monitor all" | Verificado en V21 | S37 |
| Importación desde Excel: botón Import, sincronización, formato `.xlsx` | Verificado en V21 | S37 |
| Botón de exportar de la tabla de tags (nombre exacto) | [ruta no verificada en V21] | — |
| SIM table "load project tags" | Solo en video (V15/V20) | H02, H09 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S01 | Siemens AG | What's new in V21: SIMATIC STEP 7 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21/simatic-step-7 |
| S09 | Siemens AG | Programming Guideline for S7-1200/1500 V1.6 (cap. 3.6 Symbolic addressing) | https://cache.industry.siemens.com/dl/files/040/90885040/att_970576/v1/81318674_Programming_guideline_DOC_v16_en.pdf |
| S11 | Siemens AG | SIMATIC S7-1500 Cycle and response times, Function Manual 02/2014 | https://cache.industry.siemens.com/dl/files/558/59193558/att_112303/v1/s71500_cycle_and_reaction_times_function_manual_en-US_en-US.pdf |
| S16 | Siemens AG | SIMATIC S7-1200 G2 Migration Guideline V1.3 | https://cache.industry.siemens.com/dl/files/503/109986503/att_1345406/v4/109986503_S7-1200G2_MigrationGuideline_DOC_en.pdf |
| S30 | Siemens AG | SIMATIC S7-1200 G2 Technical Data and Applications (2026) | https://assets.new.siemens.com/siemens/assets/api/uuid:b443c8fb-1a8c-42cc-8403-788d1565105c/SIMATIC-S7-1200-G2-Technical-data-and-applications_original.pdf |
| S31 | Siemens AG | S7-1200 G2 Programmable Logic Controller, System Manual V1.0 01/2025 | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/technical-specifications/general-technical-specifications |
| S37 | Siemens AG | STEP 7 V21, Declaring PLC tags: tag tables, import, formato `.xlsx` | https://docs.tia.siemens.cloud/r/en-us/v21/declaring-plc-tags/structure-of-the-plc-tag-tables |
| S49 | Siemens AG | Manual Collection S7-1500/ET 200MP (V21): CPU 1511-1 PN (6ES7511-1AL03-0AB0) Technical specifications | https://docs.tia.siemens.cloud/r/simatic_s7_1500_et_200mp_manual_collection_enus_21/device-specific-information/central-processing-units/cpu-1511-1-pn-6es7511-1al03-0ab0/technical-specifications/technical-specifications |
| S70 | Siemens AG | SIMATIC S7-1500, ET 200MP Automation System, System Manual 12/2014 (A5E03461182-AC): 3.x configuración, 6.1 direccionamiento, 8 protección | https://cache.industry.siemens.com/dl/files/792/59191792/att_856649/v1/s71500_et200mp_system_manual_en-US_en-US.pdf |
| S71 | Siemens AG | Analog input module AI 8xU/I/RTD/TC ST (6ES7531-7KF00-0AB0), Manual 07/2014 (A5E03484864-AC) | https://cache.industry.siemens.com/dl/files/205/59193205/att_112065/v1/s71500_ai_8xu_i_rtd_tc_st_manual_en-US_en-US.pdf |
| S72 | Siemens AG | DI 16x24VDC HF Digital Input Module (6ES7521-1BH00-0AB0), Equipment Manual 11/2026 (A5E03485952-AJ) | https://support.industry.siemens.com/cs/attachments/59193001/s71500_di_16x24vdc_hf_manual_en-US_en-US.pdf |
| S73 | Siemens AG | Digital output module DQ 16x24VDC/0.5A HF (6ES7522-1BH01-0AB0), Manual 11/2015 (A5E35683409-AA) | https://cache.industry.siemens.com/dl/files/717/109480717/att_861355/v1/s71500_dq_16x24vdc_0_5a_hf_manual_en-US_en-US.pdf |
| S74 | Siemens AG | Datenblatt 6AG1511-1AL03-2AB0, SIPLUS S7-1500 CPU 1511-1 PN basada en 6ES7511-1AL03-0AB0 (13.02.2026; copia en RS) | https://docs.rs-online.com/356c/A700000015310977.pdf |
| S75 | Siemens AG | Hoja de datos 6ES7511-1AL03-0AB0, CPU 1511-1 PN (inglés; copia Mouser; solo extracto de buscador) | https://www.mouser.lt/datasheet/3/5917/10/6ES75111AL030AB0_datasheet_en.pdf |
| S76 | Siemens AG (DI FA) | TIA Portal V17 Launch Webinar: Technical Highlights (05/2021), "Security Wizard" | https://assets.new.siemens.com/siemens/assets/api/uuid:1dbdbf0e-eb1c-429b-b043-2e78e818d8b2/v17-launch-webinar-tia-portal-v17-technical-highlights.pdf |
| H02 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500) | https://www.youtube.com/watch?v=c6RNn3z00Fs |
| H03 | Hegamurl | TIA Portal: Hardware Configuration | https://www.youtube.com/watch?v=lqHIKYUWXvs |
| H04 | Hegamurl | TIA Portal: PLC Tags | https://www.youtube.com/watch?v=eE-zqSo6biI |
| H09 | Hegamurl | TIA Portal: PLC Simulation (PLCSIM S7-1500 V20) | https://www.youtube.com/watch?v=tG7XShPeHG8 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | libro del alumno |
