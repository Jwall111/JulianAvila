# L11. SCL esencial: sintaxis, IF, CASE y REGION

> Módulo M04 · Prerrequisitos: L07 · Duración estimada: 3 horas · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Leer y escribir SCL con la sintaxis que usa TIA Portal (`#local`, `"Global"`, `:=`, `;`).
2. Elegir entre IF/ELSIF, CASE y asignación booleana directa.
3. Organizar un bloque largo con REGION y comentarios según la guía de estilo de Siemens.
4. Monitorear un bloque SCL en línea y saber qué rama se ejecutó.

## Prerrequisitos

- L07: interfaz de bloques (Input, Output, InOut, Temp, Static, Constant).
- Haber visto el código de `FB_Station` en L10 (se cursan en paralelo; aquí entiendes cada símbolo).

## Por qué importa

Ladder es excelente para lógica de bits y para que el técnico siga una señal con la vista. Pero en cuanto aparecen cálculos, comparaciones encadenadas, estados o arreglos, Ladder se llena de cajas MOVE, CMP y variables auxiliares. Siemens recomienda SCL como lenguaje preferente para bloques por legibilidad, sin desventaja de rendimiento frente a los demás lenguajes, y deja LAD/FBD para interconectar bloques y para lógica binaria donde el personal de servicio necesita diagnóstico rápido (S10, 4.1.3). Hegamurl opina distinto: usa SCL solo para funciones específicas y prefiere lenguajes gráficos para el resto (H07, 00:27). Las dos posturas conviven en la industria; L13 te da una tabla para decidir caso por caso.

Para ti hay un atajo: SCL es la implementación de Siemens del Texto Estructurado (ST) de IEC 61131-3 (S10, 1). Si viste ST en Studio 5000, la lógica es la misma; cambian detalles de notación.

## Sintaxis mínima de SCL en TIA Portal

| Elemento | Cómo se escribe | Ejemplo |
|---|---|---|
| Variable local (interfaz del bloque) | `#nombre` | `#statState` |
| Tag global o miembro de DB | Entre comillas dobles | `"startPb"`, `"DB_Hmi".sts.state` |
| Asignación | `:=` | `#tempRun := TRUE;` |
| Comparación igual / distinto | `=` / `<>` | `IF #statState = #FILL THEN` |
| Lógicos | `AND`, `OR`, `XOR`, `NOT` | `NOT "stopPb"` |
| Fin de instrucción | `;` | |
| Comentario de línea | `//` | `// paro NC` |
| Comentario de bloque | `(* ... *)` o `/* ... */` | |
| Constantes tipadas | `T#3S`, `INT#5`, `16#00FF` | `#statTimeout := T#3S;` |
| Llamada a FB (multiinstancia) | `#instancia(entrada := ..., salida => ...);` | `#instStartEdge(CLK := "startPb");` |
| Leer salida de instancia | `#instancia.Q` | `IF #instStartEdge.Q THEN` |
| Llamada a FC con retorno | `#x := "FC_Nombre"(...);` | L12 |

TIA escribe automáticamente el `#` y las comillas cuando eliges una variable con autocompletado; si escribes el nombre sin ellos, el editor los agrega al reconocerla. Cuando arrastras una instrucción desde la tarjeta "Instructions", el editor inserta la plantilla de llamada con todos los parámetros y, al terminar la línea, la reduce a los que llenaste (S09, 3.10.1). [Comportamiento descrito en la guía 2018; no se verificó en una página V21].

Interfaz en texto: en V21 la interfaz de un bloque SCL se puede ver en forma de tabla (por defecto) o en forma textual con secciones `VAR_INPUT ... END_VAR`, `VAR_OUTPUT`, `VAR_IN_OUT`, `VAR` (Static), `VAR_TEMP` y `VAR CONSTANT`. La vista por defecto para bloques nuevos se elige en "Options > Settings > PLC programming > SCL", en "Default settings for new blocks > Block interface" (S45, "Selecting tabular or textual representation of the block interface"; "Declaration sections"). La vista textual es cómoda si vienes de ST en Rockwell, porque se parece a una declaración de texto. En el curso usamos tablas para que las capturas coincidan con Bee y Hegamurl.

## IF, ELSIF, ELSE

Forma general (S46, "IF"):

```scl
IF #tempLevelPct >= #HIGH_LIMIT THEN
  #statHigh := TRUE;
ELSIF #tempLevelPct <= (#HIGH_LIMIT - #HYSTERESIS) THEN
  #statHigh := FALSE;
ELSE
  ; // zona de histeresis: conserva el valor
END_IF;
```

Reglas de la guía de estilo (S10, 4.3.1-4.3.2):

- Entre la condición y la instrucción siempre hay salto de línea; nunca `IF x THEN y := 1; END_IF;` en una sola línea.
- Cada instrucción dentro de una estructura de control va indentada; la indentación es de **dos espacios**, sin tabuladores.
- Espacio antes y después de cada operador binario y de `:=`.
- Expresiones compuestas siempre entre paréntesis para que el orden sea evidente.
- Si una condición no cabe en una línea, cada condición parcial va en su propia línea, con el operador al inicio, y `THEN` en su propia línea al nivel del `IF`.

```scl
IF (#statState = #FILL)
  AND "bottleAtFill"
  AND NOT "DB_Hmi".valveFill.sts.fault
THEN
  "DB_Hmi".valveFill.cmd.autoOpen := TRUE;
END_IF;
```

### El IF innecesario

El error más común de quien viene de Ladder es pensar todo como IF-THEN-ELSE. Siemens lo señala explícitamente (S09, 3.10.11):

```scl
// Mal: cuatro lineas para asignar un booleano
IF #permitOk AND #requestOn THEN
  #tempRun := TRUE;
ELSE
  #tempRun := FALSE;
END_IF;

// Bien: una asignacion directa
#tempRun := #permitOk AND #requestOn;
```

Ojo con la variante peligrosa: un IF **sin** ELSE que solo pone TRUE se comporta como un set (la variable nunca regresa a FALSE). Si eso quieres, documéntalo; si no, usa asignación directa.

## CASE

CASE ejecuta una rama según el valor de una expresión entera o de cadena de bits; las etiquetas pueden ser valores, rangos (`15..20`), listas (`10, 11, 15..20`) y constantes locales o globales (S46, "CASE"). Cuando se ejecuta una rama, el CASE termina: si los valores se traslapan, gana la primera rama que coincide (S09, 3.10.6).

```scl
CASE #statState OF
  #IDLE:
    ; // instrucciones
  #WAIT_BOTTLE, #POSITION:
    ; // dos estados con la misma accion
  #FILL..#RELEASE:
    ; // rango (cuidado: depende de la numeracion)
  ELSE
    ; // valor inesperado: generar falla
END_CASE;
```

Reglas: usa CASE en lugar de varios ELSIF cuando comparas la misma variable contra varios valores, y **siempre** escribe la rama `ELSE`, para detectar valores inesperados en tiempo de ejecución (S10, 4.3.2). La documentación de STEP 7 dice que `ELSE` es opcional; la guía de estilo lo hace obligatorio, y ese es el criterio del curso.

| Situación | Usa |
|---|---|
| Una misma variable comparada contra varios valores (estado, modo, código de receta) | CASE |
| Condiciones distintas con prioridad (falla antes que manual, manual antes que paro) | IF / ELSIF en el orden de prioridad |
| Un booleano que depende de otros | Asignación directa |
| Un valor numérico con límites | IF con histéresis, o MIN/MAX |

## REGION

`REGION nombre ... END_REGION` divide el código en áreas con nombre que se pueden contraer y expandir; las regiones se pueden anidar (S46, "REGION"; S09, 3.10.4). Siemens recomienda estructurar con REGION todos los bloques SCL. En `FB_Station` (L10) cada región corresponde a una fase del ciclo del bloque: entradas, cronómetro, transiciones, prioridades globales, aplicar transición, salidas, objetos, HMI. Es la estructura que el técnico encontrará en todos tus bloques.

Convención del curso para nombres de región: frase corta en español, sin acentos (los acentos y la ñ en identificadores están prohibidos por la guía, S10 3.3.1; en nombres de región y comentarios se permiten, pero evitarlos ahorra problemas de codificación al exportar a texto en L23).

## Comentarios y encabezado

- Solo comentarios `//` dentro del código: así puedes comentar bloques enteros con `(* *)` al depurar (S10, 4.1.4).
- El comentario explica **por qué**, no repite la instrucción. `// stopPb es NC: 0 = paro o cable roto` sirve; `// si stopPb es 0` no.
- Cada bloque SCL empieza con el encabezado de la guía: compañía, biblioteca, probado con (CPU y firmware), versión de TIA, restricciones, requisitos, funcionalidad y tabla de cambios (S10, 4.1.4):

```scl
//=============================================================================
// Proyecto: EstacionLlenado
//-----------------------------------------------------------------------------
// Library:       (ninguna; bloque de proyecto)
// Tested with:   CPU 1511-1 PN FW V4.1 (S7-PLCSIM V21)
// Engineering:   TIA Portal V21
// Restrictions:  Llamar una sola vez por ciclo desde Main (OB1)
// Requirements:  DB_Hmi, DB_Recipe, tabla IO_Estacion
// Functionality: Secuencia de llenado y tapado; modos Auto/Manual; fallas
//-----------------------------------------------------------------------------
// Change log table:
// Version  Date        Expert in charge  Changes applied
// 00.03.00 dd.mm.aaaa  (tu nombre)        Secuencia en SCL (L10)
//=============================================================================
```

La guía pide además el idioma inglés para identificadores y comentarios (S10, 3.2-3.3). En el curso los identificadores van en inglés (convenciones) y los comentarios pueden ir en español si todo el proyecto es consistente: la guía también dice que los requisitos del cliente final tienen prioridad y que se documentan (S10, 3.1). En una integradora con clientes en México, pregunta al inicio del proyecto qué idioma pide el cliente.

## Ejemplo en PLCSIM

Objetivo: ver en línea qué rama se ejecuta.

1. Crea un FB de prueba `FB_ModeDemo` en SCL. Interfaz: Input `autoSel`, `manReq`, `faultActive` (Bool); Output `mode` (Int); Constant `MODE_OFF` = 0, `MODE_AUTO` = 1, `MODE_MANUAL` = 2, `MODE_FAULT` = 9; Static `statModeText` (String[20]).
2. Código:

```scl
REGION Seleccion de modo (prioridad: falla > manual > auto)
  IF #faultActive THEN
    #mode := #MODE_FAULT;
  ELSIF NOT #autoSel OR #manReq THEN
    #mode := #MODE_MANUAL;
  ELSE
    #mode := #MODE_AUTO;   // aqui autoSel ya es 1 y no hay pedido manual
  END_IF;
END_REGION

REGION Texto para diagnostico
  CASE #mode OF
    #MODE_AUTO:
      #statModeText := 'AUTO';
    #MODE_MANUAL:
      #statModeText := 'MANUAL';
    #MODE_FAULT:
      #statModeText := 'FAULT';
    ELSE
      #statModeText := 'INVALID';   // MODE_OFF u otro valor inesperado
  END_CASE;
END_REGION
```

3. Llámalo desde `Main` como instancia única `instModeDemo` con entradas de una tabla de prueba. Compila, descarga a PLCSIM, RUN.
4. Abre el bloque y activa "Monitoring on/off". A la derecha del código aparece una tabla con el valor de las variables por línea; en las líneas con IF verás "True" o "False", y las líneas que no se ejecutaron aparecen en gris (S46, "Program status display for SCL programs").
5. Cambia `autoSel`, `manReq` y `faultActive` desde la tabla y observa cómo se "mueve" la rama activa.
6. **Qué esperar:** con `faultActive` = 1 solo la primera rama está activa aunque `autoSel` = 1 (prioridad). Si alguna celda muestra tres signos de interrogación en fondo amarillo, activa "Create extended status information" en las propiedades del bloque y vuelve a descargar (S46).
7. Comprueba el orden de prioridad: con `autoSel` = 0 y `faultActive` = 0, `mode` = 2 aunque `manReq` = 0.

En tu S7-1500 también existen los puntos de parada (breakpoints) para SCL: ejecutas instrucción por instrucción desde un breakpoint con "Run" o "Run to cursor" (S46, "Testing with breakpoints"). Úsalos con cuidado: al llegar a un breakpoint la CPU pasa a HOLD, las salidas conservan su último estado sin ir a valores seguros, el tiempo de ciclo puede crecer y Siemens prohíbe usarlos con la planta en operación (S46). Que S7-PLCSIM V21 los soporte no se verificó. En el curso depuras SCL con el estado del programa (program status), tablas de observación y Trace (L15).

> **Si usas S7-1200 G2:** no hay breakpoints (S40); el estado del programa, las tablas de observación y Trace son tus herramientas.

Borra `FB_ModeDemo` al terminar.

## Práctica

Entregable que hace crecer `EstacionLlenado`:

1. **Revisión de estilo de `FB_Station`.** Pasa la checklist de abajo por todo el bloque de L10 y corrige lo que falle. Agrega el encabezado de bloque.
2. **Región de modos.** Extrae a una región `Modos` el cálculo de `tempManual` y de las prioridades globales, con IF/ELSIF en orden de prioridad y asignaciones booleanas directas donde aplique. Agrega `"DB_Hmi".cmd.manModeReq` (Bool) para que la HMI pueda pedir manual aunque el selector esté en Auto. Es un nivel, no un pulso: `FB_Station` limpia `cmd.start`, `cmd.stop` y `cmd.reset`, pero no este; documenta la decisión en `docs/maquina-de-estados.md`.
3. **`FB_Valve` en SCL.** Escribe una versión SCL de `FB_Valve` (misma interfaz, en un bloque de prueba `FB_ValveScl`). Prueba en PLCSIM que se comporta igual que la versión LAD con los mismos casos de L09. Compara legibilidad y anota tu opinión; en L13 decidirás cuál queda como estándar.

Criterio de aceptación: `FB_Station` pasa la checklist completa; con `cmd.manModeReq` = 1 la estación va a MANUAL; `FB_ValveScl` pasa los mismos casos de prueba que `FB_Valve`.

## Errores comunes

| Error | Síntoma | Corrección |
|---|---|---|
| `=` en lugar de `:=` para asignar | Error de compilación o comparación sin efecto | `:=` asigna, `=` compara |
| Olvidar `;` o `END_IF;` | Errores en cascada en las líneas siguientes | Revisar la primera marca roja |
| IF anidados para comparar un estado | Escalera de ELSIF ilegible | CASE (S10, 4.3.2) |
| IF sin ELSE para asignar un booleano | La variable se queda en TRUE para siempre (un set oculto) | Asignación directa |
| Asignar la misma variable en ramas distintas sin cubrir todos los casos | En algún caso conserva el valor viejo | Valor por defecto antes del IF o ELSE explícito |
| CASE sin `ELSE` | Un valor inesperado pasa en silencio | `ELSE` con generación de falla |
| Rangos de CASE que se traslapan | Una rama nunca se ejecuta | Recordar que gana la primera coincidencia (S09, 3.10.6) |
| Bloque de 300 líneas sin REGION | Nadie encuentra nada | REGION por fase del bloque |
| Tabuladores mezclados con espacios | Indentación rota al exportar | Dos espacios (S10, 3.2) |

## Checklist de estilo SCL (de la guía de Siemens)

| # | Regla | Fuente |
|---|---|---|
| 1 | Encabezado de bloque con versión y tabla de cambios | S10, 4.1.4 |
| 2 | Identificadores en inglés y camelCase; sin acentos ni ñ; máximo ~24 caracteres | S10, 3.3.1 |
| 3 | Prefijos `stat`, `temp`, `inst`; parámetros formales sin prefijo; constantes en MAYÚSCULAS | S10, 4.1.5 y 4.2 |
| 4 | Ningún número mágico distinto de 0: constantes | S10, 4.2.2 |
| 5 | Salto de línea entre condición e instrucción; `THEN` en línea propia si la condición es larga | S10, 4.3.2 |
| 6 | Indentación de dos espacios, sin tabuladores | S10, 3.2 y 4.3.2 |
| 7 | Espacio alrededor de operadores y de `:=`; expresiones entre paréntesis | S10, 4.3.1 |
| 8 | CASE en lugar de cadenas de ELSIF sobre la misma variable; siempre con `ELSE` | S10, 4.3.2 |
| 9 | Sin IF innecesarios para asignar booleanos | S09, 3.10.11 |
| 10 | Cada Temp escrita antes de leerse | S10, 4.2.5 |
| 11 | Cada salida escrita una vez, al final | S10, 4.1.5 |
| 12 | REGION por fase; solo comentarios `//` en el código | S09, 3.10.4; S10, 4.1.4 |
| 13 | Líneas de máximo 80 caracteres | S10, 4.1.2 |
| 14 | Códigos de error de bloques llamados siempre evaluados | S10, 4.3.3 |

## Puntos clave

- SCL es el ST de IEC 61131-3 con notación de TIA: `#local`, `"Global"`, `:=` para asignar, `=` para comparar.
- CASE para una variable contra varios valores, siempre con `ELSE`; IF/ELSIF para prioridades; asignación directa para booleanos.
- REGION por fase del bloque y encabezado con versión: así se ve un bloque de integrador.
- Depura SCL con el estado del programa línea por línea; los breakpoints de S7-1500 congelan la CPU en HOLD y nunca se usan con la máquina en operación.
- La guía de Siemens prefiere SCL para bloques y LAD para interconectar y para lógica binaria de diagnóstico; no hay una sola respuesta (L13).

## Quiz

1. ¿Cuándo conviene CASE en lugar de una cadena de ELSIF?
2. ¿Qué hace `REGION` y qué beneficio tiene en un bloque largo?
3. Reescribe sin IF: "si `#a` y `#b` son verdaderos, `#c` es verdadero; si no, falso".
4. ¿Qué tipo de comentarios recomienda la guía de estilo dentro del código SCL y por qué?
5. En el program status de un bloque SCL, una línea aparece en gris. ¿Qué significa?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Cuando comparas la misma variable (estado, modo, código) contra varios valores constantes. El programa queda más claro y CASE salta directo a la rama correspondiente (S10, 4.3.2; S09, 3.10.6). Si las condiciones son distintas y tienen prioridad, sigue siendo IF/ELSIF.
2. Agrupa código en un área con nombre que se puede contraer y expandir; las regiones se pueden anidar. Da visión general, navegación fácil y permite plegar lo que ya está terminado (S46; S09, 3.10.4).
3. `#c := #a AND #b;` (S09, 3.10.11).
4. Solo comentarios de línea `//`, para poder comentar secciones enteras con `(* *)` al depurar sin conflictos de anidamiento (S10, 4.1.4).
5. Que ese código no se ejecutó en el ciclo observado: por ejemplo, la rama de un IF cuya condición fue falsa o una rama del CASE que no coincidió (S46).

</details>

## Para profundizar

- **Bee** (B01): cap. 5, págs. 145-154 (Structured Control Language); cap. 15, págs. 375-376 (IF) y 390 (comentarios en SCL). Bee usa V17; la sintaxis es la misma en V21. En el PDF, suma 17.
- **Hegamurl**: H07 "IF THEN ELSE ELSIF in SCL" (V15/V16), 00:27 (cuándo usar SCL, opinión del autor), 03:22 (plantilla de IF), 14:21-15:19 (ELSE y ELSIF).
- **Siemens**: Programming Styleguide (S10), cap. 3 y 4.3; Programming Guideline (S09), 3.10.

## Estado de verificación

Tu entorno es TIA Portal V21 con CPU S7-1500. "Verificado en V21" significa que la ruta o el comportamiento se leyó en la documentación `/v21/` de Siemens; lo que viene de guías anteriores (S09 de 2018, S10 de 2015) se marca así. Los recuadros "Si usas S7-1200 G2" se verificaron en la documentación del G2 indicada.

| Afirmación o ruta | Estado | Fuente |
|---|---|---|
| Sintaxis y forma de IF/ELSIF/ELSE; CASE con valores, rangos, listas y constantes locales/globales; ELSE opcional | Verificado en V21 | S46 |
| REGION: sintaxis, regiones con nombre | Verificado en V21 | S46 |
| Program status SCL: tabla por línea, True/False en IF, gris si no se ejecuta, "???" en amarillo y "Create extended status information" | Verificado en V21 | S46 |
| Interfaz textual y "Options > Settings > PLC programming > SCL" → "Default settings for new blocks > Block interface" | Verificado en V21 | S45 |
| Secciones textuales VAR_INPUT, VAR_OUTPUT, VAR_IN_OUT, VAR_TEMP, VAR, VAR CONSTANT | Verificado en V21 | S45 |
| Breakpoints en S7-1500 (desde FW V2.5) para SCL y STL, también dentro de bloques LAD/FBD; "Run", "Run to cursor"; advertencias (HOLD, salidas sin valor seguro, no en operación) | Verificado en V21 | S46 |
| Que S7-PLCSIM V21 soporte breakpoints | No verificado | — |
| G2 sin breakpoints (recuadro) | Verificado en V21 | S40 |
| Plantilla de llamada que se expande y reduce (CTRL+SHIFT+SPACE) | Descrito en S09 (2018); no verificado en V21 | S09 |
| Reglas de estilo (indentación, operadores, CASE con ELSE, comentarios, encabezado) | Guía de estilo 2015 | S10 |
| Ajuste de tabulador a dos espacios en TIA | Pedido por S10; ruta del ajuste no verificada [ruta no verificada en V21] | S10 |
| SCL preferente para bloques (S10) frente a SCL solo para funciones específicas (H07) | Dos fuentes con posturas distintas | S10; H07 |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S09 | Siemens AG | Programming Guideline for S7-1200/1500, V1.6 | https://support.industry.siemens.com/cs/ww/en/view/81318674 |
| S10 | Siemens AG | Programming Styleguide for S7-1200/S7-1500, V1.1 | https://cache.industry.siemens.com/dl/files/084/109478084/att_851379/v1/81318674_Programming_Styleguide_DOCU_v11_en.pdf |
| S40 | Siemens AG | STEP 7 V21: Automation system S7-1200 G2 compared with S7-1200 and S7-1500 | https://docs.tia.siemens.cloud/r/en-us/v21/functional-description-of-s7-1200-g2-cpus-s7-1200-g2/automation-system-s7-1200-g2-compared-with-s7-1200-and-s7-1500-s7-1200-g2 |
| S45 | Siemens AG | STEP 7 V21: Selecting tabular or textual representation of the block interface; Declaration sections | https://docs.tia.siemens.cloud/r/en-us/v21/declaring-the-block-interface/selecting-tabular-or-textual-representation-of-the-block-interface · https://docs.tia.siemens.cloud/r/en-us/v21/declaring-the-block-interface/declare-block-interface-in-the-textual-view/declaration-sections |
| S46 | Siemens AG | STEP 7 V21: SCL — IF, CASE, REGION; Program status display for SCL programs; Testing with breakpoints (Introduction; Rules; Safety information) | https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-breakpoints-s7-300-s7-400-s7-1500/introduction-to-testing-with-breakpoints-s7-300-s7-400-s7-1500 · https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-breakpoints-s7-300-s7-400-s7-1500/safety-information-for-testing-with-breakpoints-s7-300-s7-400-s7-1500 · https://docs.tia.siemens.cloud/r/en-us/v21/scl-s7-1200-s7-1500-s7-1200-g2/program-control-operations-s7-1200-s7-1500-s7-1200-g2/if-run-conditionally-s7-1200-s7-1500-s7-1200-g2 · https://docs.tia.siemens.cloud/r/en-us/v21/scl-s7-1200-s7-1500-s7-1200-g2/program-control-operations-s7-1200-s7-1500-s7-1200-g2/case-create-multiway-branch-s7-1200-s7-1500-s7-1200-g2 · https://docs.tia.siemens.cloud/r/en-us/v21/scl-s7-1200-s7-1500-s7-1200-g2/program-control-operations-s7-1200-s7-1500-s7-1200-g2/region-structure-program-code-s7-1200-s7-1500-s7-1200-g2 · https://docs.tia.siemens.cloud/r/en-us/v21/testing-the-user-program/testing-with-program-status/examples-of-program-status-display/program-status-display-for-scl-programs |
| H07 | Hegamurl | TIA Portal: IF THEN ELSE ELSIF in SCL | https://www.youtube.com/watch?v=kc4BmLucoXw |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal (V17, 2022) | Libro del alumno (PDF local) |
