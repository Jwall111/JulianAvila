# L12. Arreglos, bucles y procesamiento analógico en SCL

> Módulo M04 · Prerrequisitos: L11 · Duración estimada: 4 horas · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Declarar arreglos (ARRAY) con límites definidos por constantes y recorrerlos con FOR sin salirte del rango.
2. Elegir entre FOR, WHILE y REPEAT, y explicar por qué un bucle largo es peligroso en un PLC.
3. Escalar una señal analógica cruda a unidades de ingeniería con NORM_X y SCALE_X, y detectar señales fuera de rango.
4. Crear `FC_ScaleAnalog` y `FB_Tank` (nivel escalado, promedio móvil y alarmas de nivel con histéresis), y un historial de las últimas botellas.

## Prerrequisitos

- L11: sintaxis SCL, IF, CASE, REGION.
- L09: `typeTank` ya definido en `DB_Hmi.tank`.
- L03: el tag `tankLevelRaw` (Int) asignado a un canal del módulo AI del S7-1500 definido en L03. En simulación da igual qué módulo sea: lo estimulas desde PLCSIM.

## Por qué importa

El sensor de nivel no entrega litros: entrega un número entero. Si el integrador anterior escribió `nivel := raw / 138` porque "así quedaba", el día que cambien el transmisor de 0-10 V por uno de 4-20 mA nadie sabrá de dónde salió el 138. El escalamiento analógico bien hecho tiene tres partes: un bloque reutilizable con los rangos como parámetros, detección de señal fuera de rango (cable roto, transmisor dañado) y filtrado.

Los arreglos aparecen en cuanto hay más de un dato del mismo tipo: muestras para un promedio, recetas, registro de las últimas botellas. Siemens los recomienda para cualquier manejo de datos en lugar de punteros (S09, 3.6.2 y cap. 7).

## Arreglos

Un ARRAY es un número fijo de elementos del mismo tipo; se accede con un índice que puede calcularse en tiempo de ejecución (S48, "Basic information on ARRAY"; S09, 3.6.2). En bloques optimizados los límites pueden ir de −2,147,483,648 a 2,147,483,647, y un arreglo puede tener hasta seis dimensiones (S48).

Cómo definir los límites (S48):

| Límite definido con | En un DB global o tabla de tags | En la interfaz de un bloque |
|---|---|---|
| Números fijos | Sí | Sí |
| Constantes globales (pestaña "User constants" de una tabla de tags) | Sí | Sí |
| Constantes locales del bloque | **No** | Sí |
| Límites variables `ARRAY[*]` | No | Sí (en FB solo en InOut) |

Consecuencia práctica: un arreglo dentro de un DB global (como el historial de esta lección) necesita una **constante global**; uno dentro de un FB puede usar una constante local. Los límites variables `ARRAY[*]` existen en bloques optimizados de S7-1500 (desde firmware 2.0) y S7-1200 (desde 4.2); en un FB solo se declaran en InOut (S48). En este curso no los usamos porque los tamaños son fijos.

Reglas de estilo (S10, 4.2.3):

- El nombre del arreglo va en **plural**: `samples`, `records`, `recipes`.
- El índice empieza en **0** y termina en una **constante**: `Array[0..AVG_UPPER] of Real`. Varias instrucciones del sistema trabajan con base cero y así no hay que recalcular índices.
- Para el índice usa una Temp de tipo DInt: es lo más rápido (S09, 3.6.2).

## Bucles

| Bucle | Termina cuando | Se ejecuta al menos una vez | Úsalo para |
|---|---|---|---|
| `FOR i := a TO b BY c DO` | El contador recorrió el rango | No si el rango está vacío | Recorrer un arreglo de tamaño conocido |
| `WHILE cond DO` | `cond` es falsa (se revisa antes) | No | Rara vez en PLC; búsquedas con condición de salida segura |
| `REPEAT ... UNTIL cond` | `cond` es verdadera (se revisa al final) | Sí | Igual que WHILE, con al menos una pasada |

Fuente: S09, 3.10.5; S46, "FOR".

Reglas del FOR en TIA Portal:

- El número de vueltas se fija al entrar al bucle; **el contador no se puede modificar dentro del bucle**: STEP 7 lo marca como error de sintaxis y no compila (S46, "FOR"). La guía 2018 decía que no tenía efecto y generaba una advertencia del compilador (S09, 3.10.7); hoy es error.
- Declara el contador en Temp por rendimiento (S46).
- `BY -1` recorre hacia atrás; si omites `BY`, el paso es 1 (S09, 3.10.8). No combines enteros con signo y sin signo en el mismo FOR, y con enteros sin signo no puedes ir hacia atrás (S46).
- `EXIT` sale del bucle; `CONTINUE` salta a la siguiente vuelta (S10, 4.3.2).

### El peligro del bucle en un PLC

Todo el bucle se ejecuta **dentro de un solo ciclo de scan** (L02). Mientras corre, la imagen de proceso de entradas no se actualiza y las salidas no se escriben. Dos consecuencias:

1. Un `WHILE NOT "bottleAtFill" DO ... END_WHILE;` nunca termina: el sensor no puede cambiar dentro del bucle, porque la imagen de entradas solo se lee al inicio del ciclo. El tiempo de ciclo crece hasta exceder la vigilancia de ciclo y la CPU reacciona con un evento de error de tiempo (S09, 2.14; L16).
2. Un FOR sobre miles de elementos alarga el tiempo de ciclo y con él la respuesta de toda la máquina.

Regla de integrador: en un PLC **no se espera dentro de un bucle**. Se espera con estados (L10). Los bucles son para recorrer datos de tamaño conocido y pequeño.

## Señales analógicas: de entero a unidades de ingeniería

Los módulos de entrada analógica del S7-1500 entregan el valor como entero de 16 bits con signo, y el valor digitalizado es el mismo para todos los módulos en el mismo rango nominal (S49). En rangos **unipolares** (0-20 mA, 4-20 mA, 0-10 V) el rango nominal es **0 a 27648**; de 27649 a 32511 es sobrerrango, 32767 desbordamiento, de −1 a −4864 subrango y −32768 subdesbordamiento. En rangos **bipolares** (±10 V, ±20 mA) el nominal es **−27648 a 27648**. Siemens llama escalamiento a convertir esos incrementos a la magnitud física (S49). Para eso STEP 7 trae NORM_X y SCALE_X: primero normalizas a un real entre 0.0 y 1.0 y después lo llevas al rango de ingeniería (S46).

> **Si usas S7-1200 G2:** la CPU 1214C G2 no tiene entradas analógicas integradas (S47, "General specifications"); `tankLevelRaw` viene del SM 1231 AI 8x14 bit (6ES7231-4HF50-0XB0) que define L03 (S31). Los rangos nominales son los mismos, 0..27648 en corriente y −27648..27648 en voltaje, y su manual también recomienda normalizar y luego escalar (S47, "Processing of analog values").

| Instrucción | Fórmula | Entrada | Salida |
|---|---|---|---|
| `NORM_X` | `OUT = (VALUE − MIN) / (MAX − MIN)` | Entero o real crudo | Real 0.0-1.0 (tipo por defecto REAL) |
| `SCALE_X` | `OUT = VALUE × (MAX − MIN) + MIN` | Real 0.0-1.0 | Por defecto **INT**; usa `SCALE_X_REAL` para obtener Real |

Fuente: S46, "NORM_X" y "SCALE_X". Detalles que muerden:

- `SCALE_X` sin sufijo devuelve INT: tus litros se redondean. Escribe `SCALE_X_REAL(...)`.
- En SCL estas instrucciones no generan EN/ENO automáticamente (S46). Si `MIN >= MAX`, ENO es 0 y el resultado no es confiable; valida los parámetros tú mismo.
- NORM_X no limita: un valor crudo de 30000 da más de 1.0. Limita el resultado y detecta aparte la señal en falla.

Ejemplo adaptado a la estación: el canal del nivel está en 4-20 mA (L03), cuyo rango nominal también es 0..27648 (0 = 4 mA, 27648 = 20 mA). Con un tanque de 200 L, un crudo de 13824 (12 mA) equivale a 100 L. El manual de procesamiento analógico del S7-1500 usa un ejemplo parecido: un tanque de 500 L medido con un rango bipolar de ±10 V (S49).

## `FC_ScaleAnalog`

### ¿Desde dónde es falla?

Un transmisor de 4-20 mA sano puede entregar un poco menos de 4 mA o un poco más de 20 mA. Si marcaras falla en cuanto el crudo sale de 0..27648, un tanque vacío que lee 3.98 mA pararía la máquina. La recomendación NAMUR NE 43 separa las dos cosas: la medición es válida entre 3.8 y 20.5 mA, y hay falla con 3.6 mA o menos y con 21 mA o más (O50). En el crudo de un canal 4-20 mA cada mA vale 27648 / 16 = 1728 cuentas:

| Corriente | Cuenta | Crudo | Qué hace el bloque |
|---|---|---|---|
| 3.6 mA | (3.6 − 4) × 1728 | −691 | Este valor o menos: falla |
| 4 mA | 0 | 0 | 0 % |
| 20 mA | 16 × 1728 | 27648 | 100 % |
| 21 mA | 17 × 1728 | 29376 | Este valor o más: falla |

Entre el límite nominal y el de falla, el nivel se limita a 0 % o 100 % sin parar la máquina. Los límites son parámetros porque dependen de la señal: en 0-20 mA y 0-10 V el cero no permite distinguir un cable roto por abajo. Si tu transmisor documenta otros valores de falla, usa los suyos.

### Interfaz y código

Función sin memoria: mismas entradas, mismo resultado. Devuelve el valor escalado como valor de función (en SCL, el valor de función se llama igual que la FC, S46 "Calling functions"; S45 "Block declaration and return value").

| Sección | Nombre | Tipo |
|---|---|---|
| Input | `rawValue` | Int |
| Input | `rawMin`, `rawMax` | Int |
| Input | `rawFaultLow`, `rawFaultHigh` | Int |
| Input | `engMin`, `engMax` | Real |
| Output | `outOfRange` | Bool |
| Temp | `tempNorm` | Real |
| Return | (valor de función) | Real |

```scl
// FC_ScaleAnalog: crudo de modulo analogico -> unidades de ingenieria
REGION Validacion de parametros
  IF #rawMax <= #rawMin THEN
    // Parametros invalidos: evita division entre cero en NORM_X
    #outOfRange := TRUE;
    #FC_ScaleAnalog := #engMin;
    RETURN;
  END_IF;
END_REGION

REGION Escalamiento
  // Falla solo en la zona de falla de la senal, no al salir del rango nominal
  #outOfRange := (#rawValue <= #rawFaultLow) OR (#rawValue >= #rawFaultHigh);

  #tempNorm := NORM_X(MIN := #rawMin, VALUE := #rawValue, MAX := #rawMax);
  #tempNorm := LIMIT(MN := 0.0, IN := #tempNorm, MX := 1.0);

  #FC_ScaleAnalog := SCALE_X_REAL(MIN := #engMin,
                                  VALUE := #tempNorm,
                                  MAX := #engMax);
END_REGION
```

`FC_ScaleAnalog` cumple la regla de L07: no lee ningún global. Sirve para cualquier entrada analógica de cualquier máquina.

## `FB_Tank`

Necesita memoria (muestras del promedio, falla enclavada), así que es FB. Se llama como multiinstancia `instTank` desde `FB_Station`.

| Sección | Nombre | Tipo | Comentario |
|---|---|---|---|
| Input | `rawValue` | Int | Valor crudo del transmisor |
| InOut | `tank` | `"typeTank"` | Estructura de L09 |
| Constant | `AVG_SAMPLES` | DInt | 10 |
| Constant | `AVG_UPPER` | DInt | 9 (= AVG_SAMPLES − 1) |
| Constant | `SAMPLE_TIME` | Time | T#100MS |
| Static | `statSamples` | Array[0..AVG_UPPER] of Real | Buffer circular |
| Static | `statIndex` | DInt | Siguiente posición a escribir |
| Static | `statFilled` | Bool | El buffer ya tiene AVG_SAMPLES muestras |
| Static | `instSampleTimer` | TON_TIME | Base de tiempo de muestreo |
| Temp | `tempLiters`, `tempSum` | Real | |
| Temp | `tempOutOfRange` | Bool | |
| Temp | `tempI` | DInt | Índice del FOR |

```scl
REGION Escalamiento y falla de senal
  #tempLiters := "FC_ScaleAnalog"(rawValue := #rawValue,
                                  rawMin := #tank.par.rawMin,
                                  rawMax := #tank.par.rawMax,
                                  rawFaultLow := #tank.par.rawFaultLow,
                                  rawFaultHigh := #tank.par.rawFaultHigh,
                                  engMin := 0.0,
                                  engMax := #tank.par.capacityLiters,
                                  outOfRange => #tempOutOfRange);

  IF #tempOutOfRange THEN
    #tank.flt.sensorRange := TRUE;
  ELSIF #tank.cmd.reset THEN
    #tank.flt.sensorRange := FALSE;
  END_IF;
  #tank.sts.fault := #tank.flt.sensorRange;
END_REGION

REGION Muestreo cada SAMPLE_TIME y promedio movil
  // Timer que se reinicia solo: Q dura un ciclo cada SAMPLE_TIME
  #instSampleTimer(IN := NOT #instSampleTimer.Q, PT := #SAMPLE_TIME);

  IF #instSampleTimer.Q THEN
    #statSamples[#statIndex] := #tempLiters;
    #statIndex := #statIndex + 1;
    IF #statIndex > #AVG_UPPER THEN
      #statIndex := 0;
      #statFilled := TRUE;
    END_IF;
  END_IF;

  IF #statFilled THEN
    #tempSum := 0.0;
    FOR #tempI := 0 TO #AVG_UPPER DO
      #tempSum := #tempSum + #statSamples[#tempI];
    END_FOR;
    #tank.sts.levelLiters := #tempSum / DINT_TO_REAL(#AVG_SAMPLES);
  ELSE
    #tank.sts.levelLiters := #tempLiters;   // arranque: sin promedio aun
  END_IF;
END_REGION

REGION Porcentaje y alarmas de nivel con histeresis
  IF #tank.par.capacityLiters > 0.0 THEN
    #tank.sts.levelPct := #tank.sts.levelLiters * 100.0 / #tank.par.capacityLiters;
  ELSE
    #tank.sts.levelPct := 0.0;
  END_IF;

  IF #tank.sts.levelPct <= #tank.par.lowLimitPct THEN
    #tank.sts.low := TRUE;
  ELSIF #tank.sts.levelPct >= (#tank.par.lowLimitPct + #tank.par.hysteresisPct) THEN
    #tank.sts.low := FALSE;
  END_IF;

  IF #tank.sts.levelPct >= #tank.par.highLimitPct THEN
    #tank.sts.high := TRUE;
  ELSIF #tank.sts.levelPct <= (#tank.par.highLimitPct - #tank.par.hysteresisPct) THEN
    #tank.sts.high := FALSE;
  END_IF;
END_REGION
```

Notas de diseño:

- **Buffer circular** en lugar de mover todo el arreglo en cada muestra: una escritura por muestra y un índice que da la vuelta.
- **Muestreo a tiempo fijo**: promediar 10 ciclos de scan seguidos (pocos milisegundos) casi no filtra. Con 100 ms, el promedio cubre 1 s. La alternativa más precisa es llamar al bloque desde un OB de interrupción cíclica (L02); aquí se mantiene en OB1 para no complicar la arquitectura.
- La histéresis evita que la alarma "parpadee" cuando el nivel oscila justo en el límite.

## Ejemplo en PLCSIM

1. Agrega a `FB_Station` la multiinstancia `instTank` y llámala en la región de objetos:

   ```scl
   #instTank(rawValue := "tankLevelRaw",
             tank := "DB_Hmi".tank);
   ```

2. Compila, descarga a PLCSIM, RUN. En una SIM table o tabla de observación pon `"tankLevelRaw"`, `"DB_Hmi".tank.sts` completo y `"DB_Hmi".tank.flt.sensorRange`.
3. Prueba estos valores y compara:

| `tankLevelRaw` | `levelLiters` esperado (200 L) | `levelPct` | Banderas |
|---|---|---|---|
| 0 | 0.0 | 0 % | `low` = 1 |
| 2764 | ≈20.0 (19.99) | ≈10 % (9.997 %) | `low` = 1 (justo debajo del límite de 10 %) |
| 13824 | 100.0 | 50 % | ninguna |
| 26000 | ≈188.1 | ≈94 % | `high` = 1 |
| 27648 | 200.0 | 100 % | `high` = 1 |
| 30000 | 200.0 (limitado) | 100 % | `flt.sensorRange` = 1, `sts.fault` = 1 |
| 28000 | 200.0 (limitado) | 100 % | `high` = 1, sin falla (≈20.2 mA) |
| −100 | 0.0 (limitado) | 0 % | `low` = 1, sin falla (≈3.94 mA) |
| −1000 | 0.0 (limitado) | 0 % | `low` = 1, `flt.sensorRange` = 1, `sts.fault` = 1 (≈3.42 mA) |

4. **Qué observar:** al saltar de 0 a 13824, `levelLiters` no salta: sube en escalones durante aproximadamente 1 s (10 muestras de 100 ms). Con 30000 la falla queda enclavada aunque regreses a 13824; se borra con un pulso en `"DB_Hmi".tank.cmd.reset`.
5. Baja lentamente de 60 % a 40 % y sube de nuevo: `low` y `high` no cambian en la zona intermedia; prueba alrededor de 90 % para ver la histéresis de 2 %.

## Práctica

Entregable que hace crecer `EstacionLlenado`:

1. Crea `FC_ScaleAnalog` y `FB_Tank` como en la lección, con encabezado de bloque (versión 0.1.0).
2. Integra el tanque a la secuencia de `FB_Station`:
   - `"DB_Hmi".tank.sts.fault` se suma a `tempFaultCond` (falla de sensor → FAULT).
   - En la región "Salidas por estado" agrega `"DB_Hmi".tank.cmd.reset := #statResetReq;`, igual que los otros tres objetos. Sin esa línea la falla del sensor queda enclavada y ningún reset saca a la estación de FAULT.
   - La transición POSITION → FILL exige además `NOT "DB_Hmi".tank.sts.low`: sin nivel no se llena y la estación espera en POSITION. Agrega la condición solo a la rama que lleva a FILL; el paro y la botella retirada (L10) van antes en el IF y así siguen funcionando durante la espera.
   - Actualiza la tabla de salidas y el diagrama de `docs/maquina-de-estados.md`.
3. **Historial de las últimas botellas.**
   - Crea el UDT `typeBottleRecord`: `bottleNo` (DInt), `fillTimeActual` (Time), `tankLevelLiters` (Real).
   - En una tabla de tags nueva `GlobalConstants`, pestaña "User constants" (S45, "Declaring global constants"), declara `HISTORY_UPPER` (DInt) = 9. Es DInt para que coincida con el tipo del contador `tempI` del FOR y no mezcles tipos.
   - Crea el DB global `DB_History` (optimizado, no retentivo) con `records : Array[0.."HISTORY_UPPER"] of "typeBottleRecord"`.
   - En `FB_Station`, en la transición RELEASE → WAIT_BOTTLE (donde ya incrementas `"DB_Hmi".prodCounter`), desplaza el historial y escribe el registro nuevo en la posición 0:

   ```scl
   FOR #tempI := "HISTORY_UPPER" TO 1 BY -1 DO
     "DB_History".records[#tempI] := "DB_History".records[#tempI - 1];
   END_FOR;
   "DB_History".records[0].bottleNo := "DB_Hmi".prodCounter;
   "DB_History".records[0].fillTimeActual := "DB_Recipe".activeRecipe.fillTime;
   "DB_History".records[0].tankLevelLiters := "DB_Hmi".tank.sts.levelLiters;
   ```

   (`tempI` es una Temp DInt nueva de `FB_Station`.) Recorrer hacia atrás evita sobrescribir un registro antes de copiarlo.
4. Prueba en PLCSIM: tres ciclos de botella y verifica que `records[0]` es la última y `records[2]` la primera.

Criterio de aceptación: la tabla de valores del ejemplo coincide; una falla de sensor lleva la estación a FAULT y, con la señal ya normal, un reset la saca; con nivel bajo la estación espera en POSITION y el paro la lleva a IDLE; el historial conserva las 10 últimas botellas en orden.

## Errores comunes

| Error | Consecuencia | Corrección |
|---|---|---|
| Índice fuera de rango (`records[10]` en un `Array[0..9]`) | Error de acceso en tiempo de ejecución registrado por la CPU (L16) | Límite superior como constante; FOR hasta esa constante |
| Recorrer `0 TO HISTORY_UPPER` al desplazar | Copias el mismo registro en todo el arreglo | Recorrer hacia atrás (`BY -1`) |
| Modificar el contador del FOR | Error de compilación | Usar EXIT o WHILE con condición segura |
| `WHILE` esperando un sensor | Ciclo eterno, error de tiempo de ciclo | Esperar con estados (L10) |
| FOR largo sin necesidad | Tiempo de ciclo alto | Buffer circular; procesar pocos elementos por ciclo |
| `SCALE_X` sin `_REAL` | Litros redondeados a entero | `SCALE_X_REAL` |
| Confundir rango crudo con unidades | `levelLiters` en "27648 litros" | Parámetros `rawMin/rawMax` y `engMin/engMax` explícitos |
| División entre cero (`capacityLiters` = 0, `rawMax` = `rawMin`) | Resultado inválido | Validar antes de dividir |
| Marcar falla apenas la señal sale del rango nominal | Paros falsos con el tanque vacío o lleno | Límites de falla aparte (`rawFaultLow`, `rawFaultHigh`) |
| Sin detección de fuera de rango | Un cable roto se lee como "tanque vacío" | `outOfRange` → falla enclavada |
| Promediar ciclos de scan consecutivos | Filtro inútil | Muestrear a tiempo fijo |

## Checklist: entrada analógica lista para producción

| # | Verificación |
|---|---|
| 1 | Tipo de señal y rango del módulo documentados en la lista de E/S (0-20 mA, 4-20 mA, 0-10 V) |
| 2 | `rawMin`/`rawMax` según la tabla de representación del módulo, no "a ojo" |
| 3 | Unidades de ingeniería y su rango en parámetros, con comentario |
| 4 | Escalamiento con NORM_X + `SCALE_X_REAL` en un bloque reutilizable |
| 5 | Límites de falla de señal separados del rango nominal → falla enclavada, con un reset que sí le llega al bloque |
| 6 | Resultado limitado al rango válido |
| 7 | Filtro (promedio o similar) con tiempo de muestreo definido |
| 8 | Alarmas de límite con histéresis |
| 9 | Prueba en PLCSIM con 0 %, 50 %, 100 %, sobrerrango y subrango |
| 10 | Valores probados anotados en la documentación de pruebas (L22) |

## Puntos clave

- Arreglos con índice desde 0 hasta una constante; en DB globales la constante tiene que ser global.
- FOR para recorrer datos de tamaño conocido; nunca esperar procesos dentro de un bucle.
- 0..27648 (rangos unipolares) y −27648..27648 (bipolares) son los rangos nominales de los módulos analógicos S7-1500 (y del G2); NORM_X normaliza y `SCALE_X_REAL` escala.
- Un bloque de escalamiento reutilizable, con validación de parámetros y límites de falla de señal, vale más que una fórmula "que quedaba".
- Buffer circular y muestreo a tiempo fijo para filtrar sin castigar el ciclo.

## Quiz

1. ¿Por qué el índice superior de un arreglo se declara como constante y por qué, en `DB_History`, esa constante tiene que ser global?
2. ¿Qué hacen NORM_X y SCALE_X, y qué pasa si usas `SCALE_X` sin sufijo para calcular litros?
3. Explica por qué `WHILE NOT "bottleAtFill" DO ; END_WHILE;` bloquea la CPU.
4. ¿Cómo recorres un arreglo hacia atrás en SCL y por qué se necesita al desplazar el historial?
5. Un transmisor de 4-20 mA con cable roto, ¿qué valor podría entregar y cómo lo detecta `FB_Tank`?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Para que el tamaño se cambie en un solo lugar y los bucles que lo recorren usen el mismo valor, sin números mágicos (S10, 4.2.3). En un DB global solo se aceptan constantes globales como límites; las constantes locales solo sirven en la interfaz de un bloque (S48).
2. NORM_X convierte el valor crudo a un real entre 0.0 y 1.0 según MIN y MAX; SCALE_X lo lleva al rango de ingeniería. `SCALE_X` sin sufijo devuelve INT por defecto, así que los litros se redondean; hay que usar `SCALE_X_REAL` (S46).
3. Todo el bucle se ejecuta dentro de un solo ciclo y la imagen de proceso de entradas no se actualiza hasta el siguiente ciclo, así que la condición nunca cambia. El tiempo de ciclo crece hasta disparar la vigilancia de tiempo de ciclo (S09, 2.14; L02).
4. Con `FOR #tempI := "HISTORY_UPPER" TO 1 BY -1 DO` (S09, 3.10.8). Al desplazar hacia índices mayores, si avanzas hacia adelante copias `records[0]` sobre `records[1]` y luego ese mismo valor sobre `records[2]`, y así sucesivamente; hacia atrás cada registro se copia antes de ser sobrescrito.
5. Un valor por debajo del rango nominal: subrango (de −1 a −4864) o subdesbordamiento (−32768), según la tabla de representación de rangos unipolares (S49). `FC_ScaleAnalog` lo marca con `outOfRange` si llega a `rawFaultLow` (−691, 3.6 mA) o menos, y `FB_Tank` enclava `flt.sensorRange`, lo que en la estación lleva a FAULT. Los valores exactos de diagnóstico de 4-20 mA dependen del módulo; consulta su tabla de representación.

</details>

## Para profundizar

- **Bee** (B01): cap. 15, pág. 374 (constructor AT) y págs. 376-380 (serialización). Bee no tiene un capítulo dedicado a escalamiento analógico. En el PDF, suma 17.
- **Hegamurl**: H22 "Analog Processing / NORM_X and SCALE_X" (aprox. 02:11-02:38 configurar el módulo y el canal analógico; 09:28-10:06 rango del valor analógico (27648); 15:47-15:56 escalado (SCALE)) [minutos aproximados: el subtítulo automático del video está mal reconocido] (V15/V16, incluye visualización en HMI); H07, 04:27 (uso de arreglos).
- **Siemens**: Programming Guideline (S09), 3.6.2 y 3.10.5-3.10.8; función de procesamiento analógico de la colección de manuales S7-1500 (S49), "Representation of analog values" y "Scaling analog values".

## Estado de verificación

Tu entorno es TIA Portal V21 con CPU S7-1500. "Verificado en V21" significa que la ruta o el comportamiento se leyó en la documentación `/v21/` de Siemens; lo que viene de guías anteriores (S09 de 2018, S10 de 2015) se marca así. Los recuadros "Si usas S7-1200 G2" se verificaron en la documentación del G2 indicada.

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| ARRAY: límites, hasta 6 dimensiones, constantes locales solo en interfaz de bloque, globales en DB | Verificado en V21 | S48 |
| `ARRAY[*]` en S7-1500 desde FW 2.0 y S7-1200 desde FW 4.2; en FB solo en InOut | Verificado en V21 | S48 |
| FOR: contador no modificable (error de sintaxis), contador en Temp, límites por tipo, sin mezclar con/sin signo | Verificado en V21 | S46 |
| FOR hacia atrás con BY; WHILE/REPEAT; DINT como índice | Guía 2018 | S09 |
| NORM_X y SCALE_X: fórmulas, tipo por defecto (REAL / INT), sufijo de tipo, sin EN/ENO automático en SCL | Verificado en V21 | S46 |
| Valor de función con el mismo nombre de la FC; llamada en expresión | Verificado en V21 | S46 ("Calling functions"); S45 |
| Representación analógica S7-1500: 16 bits con signo; unipolar 0..27648, sobrerrango 27649..32511, desbordamiento 32767, subrango −1..−4864, subdesbordamiento −32768; bipolar ±27648; ejemplo de escalamiento con tanque de 500 L | Verificado en la colección de manuales S7-1500/ET 200MP V21 | S49 |
| Límites de falla de señal: medición válida 3.8-20.5 mA, falla ≤ 3.6 mA y ≥ 21 mA (NAMUR NE 43, edición 2003) | Verificado en documentación de Beckhoff; la norma se revisó en 2021 y ese texto no se leyó | O50 |
| Crudos −691 y 29376 | Cálculo del curso con la escala de 1728 cuentas por mA | S49 |
| Número de artículo del módulo AI del S7-1500 | No se fija aquí: lo define L03 | — |
| G2: 1214C sin entradas analógicas; SM 1231 AI 8 6ES7231-4HF50-0XB0; mismos rangos; normalizar y luego escalar (recuadro) | Verificado en manual G2 (colección V20) | S47; S31 |
| Pestaña "User constants" de una tabla de tags para constantes globales | Verificado en V21 | S45 |
| Reacción exacta de la CPU ante un índice fuera de rango o exceso de tiempo de ciclo | No verificado en V21; se remite a L16 | S09 (S7-1200/1500 en 2018) |
| `LIMIT` y `DINT_TO_REAL` en SCL | Instrucciones estándar; no se leyó su página | — |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S09 | Siemens AG | Programming Guideline for S7-1200/1500, V1.6 | https://support.industry.siemens.com/cs/ww/en/view/81318674 |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500, V1.1 | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S45 | Siemens AG | STEP 7 V21: Declaring global constants; Block declaration and return value | https://docs.tia.siemens.cloud/r/en-us/v21/declaring-plc-tags/declaring-global-constants/declaring-global-constants |
| S46 | Siemens AG | STEP 7 V21: SCL — FOR, NORM_X, SCALE_X; Calling functions | https://docs.tia.siemens.cloud/r/en-us/v21/scl-s7-1200-s7-1500-s7-1200-g2/program-control-operations-s7-1200-s7-1500-s7-1200-g2/for-run-in-counting-loop-s7-1200-s7-1500-s7-1200-g2 · https://docs.tia.siemens.cloud/r/en-us/v21/scl-s7-1200-s7-1500-s7-1200-g2/conversion-operations-s7-1200-s7-1500-s7-1200-g2/norm_x-normalize-s7-1200-s7-1500-s7-1200-g2 · https://docs.tia.siemens.cloud/r/en-us/v21/scl-s7-1200-s7-1500-s7-1200-g2/conversion-operations-s7-1200-s7-1500-s7-1200-g2/scale_x-scale-s7-1200-s7-1500-s7-1200-g2 |
| S49 | Siemens AG | Manual Collection S7-1500/ET 200MP (V21): Analog value processing — Representation of analog values (Overview; Representation of input ranges); Scaling analog values | https://docs.tia.siemens.cloud/r/simatic_s7_1500_et_200mp_manual_collection_enus_21/comprehensive-information/i/o-function-manuals/analog-value-processing/representation-of-analog-values/overview · https://docs.tia.siemens.cloud/r/simatic_s7_1500_et_200mp_manual_collection_enus_21/comprehensive-information/i/o-function-manuals/analog-value-processing/representation-of-analog-values/representation-of-input-ranges · https://docs.tia.siemens.cloud/r/simatic_s7_1500_et_200mp_manual_collection_enus_21/comprehensive-information/i/o-function-manuals/analog-value-processing/what-you-should-know-about-analog-technology/scaling-analog-values |
| S31 | Siemens AG | S7-1200 G2 Programmable Logic Controller, System Manual V1.0 01/2025 (recuadro G2: SM 1231 AI 8) | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/technical-specifications/general-technical-specifications |
| S47 | Siemens AG | S7-1200 G2 manual collection V20: Processing of analog values; CPU 1214C general specifications (recuadro G2) | https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/plc-concepts-configuration-and-programming/program-structure/processing-of-analog-values · https://docs.tia.siemens.cloud/r/simatic_s7_1200_g2_manual_collection_enus_20/technical-specifications/cpu-1214c/general-specifications-and-features |
| S48 | Siemens AG | STEP 7 V21: Basic information on ARRAY | https://docs.tia.siemens.cloud/r/en-us/v21/data-types/array/basic-information-on-array |
| H07 | Hegamurl | TIA Portal: IF THEN ELSE ELSIF in SCL | https://www.youtube.com/watch?v=kc4BmLucoXw |
| H22 | Hegamurl | TIA Portal: Analog Processing / NORM_X and SCALE_X | https://www.youtube.com/watch?v=bSKgQRJbZ6g |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17, 2022) | Libro del alumno (PDF local) |
| O50 | Beckhoff Automation | NAMUR basic information (límites de NE 43) | https://infosys.beckhoff.com/english.php?content=..%2Fcontent%2F1033%2Fioanalogmanual%2F3904850187.html |
