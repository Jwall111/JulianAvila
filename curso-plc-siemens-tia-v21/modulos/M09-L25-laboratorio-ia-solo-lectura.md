# L25. Laboratorio seguro: análisis de solo lectura con Talk2Tia sobre una copia en PLCSIM

> Módulo M09 · Prerrequisitos: L24, L15, L23 · Duración estimada: 3 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección habrás ejecutado, de principio a fin, un flujo de IA que:

1. Trabaja sobre una **copia recuperada** del proyecto final, nunca sobre el original.
2. Tiene **dos barreras** contra la descarga: perfil `readonly` de Talk2Tia y `deny` explícito de `plc_download`.
3. Usa **S7-PLCSIM como único destino** en línea, en una PC sin conexión a redes con CPU reales y sin ninguna IP real configurada en Talk2Tia.
4. Produce un reporte de revisión que tú verificas a mano, y cuyos cambios aceptados haces tú, pruebas en PLCSIM y registras en Git y en la bitácora.

## Prerrequisitos

- L24: cadena MCP-Openness, riesgos y tu política de uso.
- L15: comparación online/offline y tablas de observación.
- L23: repositorio con `src/plc` y `docs/bitacora-ia.md`.
- Talk2Tia 1.3.0 o posterior instalado desde los Releases oficiales o winget, con la firma de InsideApp verificada (O01).
- TIA Portal V21 con la opción TIA Portal Openness instalada: es el requisito que declara Talk2Tia (O02) y es tu instalación (L01). No necesitas otra versión ni otra licencia.
- Un cliente MCP (por ejemplo Claude Code). Tu usuario de Windows en el grupo "Siemens TIA Openness" (S69, O01).

## Por qué importa

Lo que vas a practicar no es "usar IA", es el **procedimiento de control** que una integradora seria exigiría antes de dejar que una herramienta automática toque un proyecto: copia de trabajo, mínimos permisos, destino controlado, revisión humana y trazabilidad. Es el mismo criterio que aplicas a un forzado o a una descarga en planta, ahora aplicado a un asistente. Si en una entrevista te preguntan "¿usas IA?", la mejor respuesta es este laboratorio y su bitácora.

## Qué significa "solo lectura" en Talk2Tia (y qué no)

Según la documentación de Talk2Tia (O02), el perfil `readonly`:

| Permite | Excluye |
|---|---|
| Leer bloques, tags, tipos, hardware, librerías, referencias cruzadas | Escribir código, tags o hardware |
| Comparar en línea (`plc_compare_online`) | Guardar el proyecto |
| Conectarse a TIA, abrir, seleccionar y cerrar proyectos | Compilar |
| **Configurar la conexión en línea (`online_configure`)** | Cambios de librería |
| **Ir en línea y fuera de línea** | Descargas (`plc_download`) |
| Instantáneas de valores de DB (`diag_db_snapshot`) | `obj_set`, `obj_invoke`, `obj_create` y acciones de runtime |

La implicación es seria: **solo lectura no significa fuera de línea**. Con el perfil `readonly`, el asistente puede configurar una conexión e ir en línea con la CPU que esté al otro lado; `plc_compare_online` incluso se conecta solo si hace falta (O02). Leer una CPU en producción ya es un acceso a un activo de planta, que en muchas fábricas exige permiso. Por eso, en este laboratorio:

- El único destino posible es PLCSIM: la PC no tiene cable ni Wi-Fi hacia redes con CPU reales (sí puede tener internet doméstico, que el cliente MCP necesita para hablar con el modelo).
- Negamos además `online_configure` y `online_accessible_devices`, para que la conexión la configures tú en TIA Portal y el asistente no pueda buscar equipos en la red.
- No hay sección `plcs` en la configuración: Talk2Tia no conoce ninguna IP. Su diagnóstico por Web API declara soporte para CPU S7-1500 reales (como tu 1511-1 PN), ET 200SP, S7-1200 G2 y PLCSIM Advanced con servidor web; S7-PLCSIM estándar no se menciona (O02), y en PLCSIM V21 el servidor web solo existe en instancias Advanced en modo TCP/IP (S50, 4.7.2). Así que en este laboratorio la Web API no se usa. Aunque tuvieras PLCSIM Advanced, no la actives aquí: exigiría declarar una IP en `plcs`, y la regla del laboratorio es ninguna IP.

## Las barreras del laboratorio

| # | Barrera | Qué evita | Cómo se verifica |
|---|---|---|---|
| 1 | Copia recuperada del `.zap21` en carpeta aparte | Que un error toque tu proyecto bueno | Ruta del proyecto abierto en TIA |
| 2 | PC sin acceso a redes con CPU reales | Ir en línea con una máquina | Revisión física de cables y redes Wi-Fi |
| 3 | Perfil `readonly` (`--read-only` y en el archivo) | Escritura, compilación, descarga | `talk2tia --doctor --config` |
| 4 | `deny: ["plc_download"]` | La descarga aunque alguien cambie el perfil | `deny` siempre gana (O02) |
| 5 | `deny` de `online_configure` y `online_accessible_devices` | Que el asistente elija destino o escanee la red | Mismo `--doctor` |
| 6 | Consentimiento por herramienta en el cliente MCP | Llamadas que no entendiste | Principio de MCP (O03) |
| 7 | Revisión humana + prueba en PLCSIM + bitácora | Aceptar un hallazgo falso | `docs/bitacora-ia.md` |

## Archivo de configuración del laboratorio

Guárdalo como `C:\lab-ia\talk2tia-lab.json` (fuera del repositorio). Solo usa claves documentadas por Talk2Tia (O02):

```json
{
  "profile": "readonly",
  "toolsets": ["plc", "online", "hardware"],
  "deny": ["plc_download", "online_configure", "online_accessible_devices"],
  "workDirectory": "C:\\lab-ia\\talk2tia-work",
  "updates": "notify"
}
```

Notas:

- No hay `allow`: no regresas ninguna herramienta, tampoco `plc_compile`.
- No hay `plcs`: ninguna IP.
- El toolset `portal` siempre está incluido (O02).
- Un nombre mal escrito en `deny` detiene el servidor con error (O02): si `--doctor` arranca, los nombres son válidos.
- Registra el servidor en Claude Code con el perfil forzado también por línea de comandos (el modo `--read-only` y la opción `--config` están documentados, O01 y O02):

```text
claude mcp add talk2tia-lab -- talk2tia --read-only --config C:\lab-ia\talk2tia-lab.json
```

## Ejemplo en PLCSIM

**Paso 0. Verificar el entorno (con TIA cerrado).**

```text
talk2tia --doctor --config C:\lab-ia\talk2tia-lab.json
```

Según la documentación, imprime el perfil, cuántas herramientas expone y el estado de cada PLC declarado (O02). Resultado esperado: perfil `readonly`, ninguna PLC declarada. Guarda la salida en `evidencia/L25-doctor.txt`. Si el diagnóstico indica que no hay acceso a Openness, revisa las dos causas que dependen de tu instalación: la opción Openness instalada y tu usuario en el grupo "Siemens TIA Openness" (L01, S69, S08). Tu versión (V21) y tu edición (STEP 7 Professional) no son el problema: Talk2Tia declara V21 (O01, O02) y la documentación de Openness da STEP 7 Professional como ejemplo (S69). Si no lo resuelves, usa el Plan B (abajo).

**Paso 1. Copia recuperada.** Con TIA Portal, recupera `tia/EstacionLlenado_V21.zap21` en `C:\lab-ia\EstacionLlenado_IA\` (como en L01 y H15, 04:10). Cierra el proyecto original; no lo abres durante el laboratorio.

**Paso 2. Aislamiento.** Desconecta el cable de cualquier red de planta o de laboratorio con CPU. Revisa las redes Wi-Fi guardadas. Anota en la bitácora cómo lo verificaste.

**Paso 3. PLCSIM como único destino.** Con la copia abierta: "Online" > "Simulation" > "Start" sobre `PLC_Estacion` (CPU 1511-1 PN, S65), carga y RUN. Usa una instancia estándar en modo "S7-PLCSIM Softbus (internal only)", que es solo comunicación local (S50, 5.5); no la cambies a un modo TCP/IP durante el laboratorio. Ve en línea una vez **tú mismo** desde TIA para que la conexión quede configurada hacia la interfaz de PLCSIM, y vuelve a fuera de línea. Después haz un cambio pequeño en la copia **sin descargarlo** (por ejemplo, el comentario de una red) para que la comparación tenga algo que encontrar.

**Paso 4. Conectar el asistente.** Abre el cliente MCP y pide: "Conéctate a TIA Portal y lista los proyectos abiertos". El asistente usará `portal_attach`; TIA Portal mostrará el diálogo de acceso de Openness: confírmalo (O01, S63). Verifica con `project_info` que la ruta es la de `C:\lab-ia\`. Pregunta: "¿Qué herramientas tienes que contengan download, write, save o compile?". Resultado esperado: ninguna.

**Paso 5. Pedir análisis, nunca cambios.** Prompts de ejemplo:

1. "Lista los bloques de PLC_Estacion con su lenguaje y si son consistentes."
2. "Lee FB_Station y revisa los nombres contra estas reglas: inglés, camelCase, prefijos inst/stat/temp, constantes en mayúsculas. Dame una tabla con hallazgo, ubicación y regla."
3. "Usa las referencias cruzadas para decirme en cuántos lugares se escribe conveyorRun, fillValveOpen y capperExtend."
4. "Lista las redes sin título ni comentario en FB_Station y FB_Cylinder."
5. "Revisa si la lógica considera que stopPb es NC (1 = no presionado)." (El error de H12, 13:03.)
6. "Compara el programa con la PLC en línea y dime qué objetos difieren." Resultado esperado: el bloque que cambiaste en el paso 3. Si la comparación falla porque negaste `online_configure`, hazla tú en TIA (L15) y anótalo: es una consecuencia aceptada de la barrera 5.

Cada vez que el cliente MCP te pida autorizar una herramienta, lee cuál es y con qué parámetros antes de aceptar (O03).

**Paso 6. Revisión humana.** Por cada hallazgo: ábrelo en TIA, decide si es real, y anota en la bitácora "Aceptado" o "Rechazado" con el motivo. Los hallazgos falsos también se anotan.

**Paso 7. Cambios a mano.** Los cambios aceptados los haces tú en la copia, compilas, descargas **tú** a PLCSIM desde TIA y corres los casos afectados de la matriz de L22. Si pasan, repites el cambio en tu proyecto de trabajo, vuelves a probar, exportas con el VCI (L23) y haces un commit que cite la entrada de la bitácora.

**Paso 8. Cierre.** Pide `portal_disconnect`, cierra la copia sin guardar lo que no hiciste tú, detén PLCSIM y quita el servidor `talk2tia-lab` del cliente si no lo vas a usar.

**Qué observar**: que ningún archivo del proyecto original cambió (fecha de modificación), que el asistente nunca tuvo herramientas de escritura y que todo cambio tiene prueba y commit.

### Plan B: análisis sobre texto, sin conexión a TIA

Si `--doctor` falla y no lo resuelves con la revisión del Paso 0, haz el mismo laboratorio sobre los archivos SIMATIC SD de `src/plc` (L23), o sobre capturas y la documentación si no pudiste exportar: el asistente lee archivos de texto, no se conecta a TIA ni a PLCSIM, y tú haces la comparación en línea a mano (L15). Es todavía más seguro y produce la misma bitácora.

### Plantilla: bitácora de IA

Cópiala en `docs/bitacora-ia.md`.

```markdown
# Bitácora de IA — EstacionLlenado

## Sesión AAAA-MM-DD
- Herramientas y versiones: Talk2Tia ____, cliente MCP ____, modelo ____,
  TIA Portal V21 Update __ (STEP 7 Professional), S7-PLCSIM V21,
  PLC_Estacion CPU 1511-1 PN FW ____ (instancia estándar, Softbus).
- Configuración: C:\lab-ia\talk2tia-lab.json (perfil readonly; deny plc_download,
  online_configure, online_accessible_devices; sin plcs). Salida de --doctor:
  evidencia/L25-doctor.txt
- Proyecto: copia recuperada en C:\lab-ia\EstacionLlenado_IA\ (original cerrado).
- Aislamiento verificado: (cómo).

| # | Pregunta (prompt) | Respuesta de la IA (resumen) | Verificación humana | Decisión | Motivo | Prueba / commit |
|---|---|---|---|---|---|---|
| 1 | | | | Aceptado / Rechazado | | T__ / abc1234 |

## Conclusiones
- Hallazgos útiles: __ de __.
- Falsos positivos: __.
- Qué no volvería a pedirle a la IA:
```

## Práctica

Entregables en el repositorio:

1. `docs/bitacora-ia.md` con al menos 6 preguntas, cada una con decisión y motivo.
2. `evidencia/L25-doctor.txt` y una captura de la comparación online/offline.
3. Al menos un cambio aceptado, probado en PLCSIM con su caso de la matriz y con commit que cite la bitácora; o, si ninguno fue útil, la explicación de por qué.
4. La configuración del laboratorio documentada en la bitácora (no subas el archivo si contiene rutas personales).

## Errores comunes

- **Usar el perfil completo "para ir más rápido"**: el asistente podría escribir, compilar, guardar y descargar (O01).
- **Olvidar que `readonly` puede ir en línea** (O02): por eso PLCSIM es el único destino y la PC está aislada.
- **Abrir el proyecto original** durante el laboratorio.
- **Aceptar el reporte sin verificarlo**: la IA de H12 cometió errores que compilan.
- **Dejar que la IA configure la conexión o escanee la red.**
- **Compartir proyectos de clientes** con un servicio de IA externo sin autorización escrita: el código que lee el asistente viaja al proveedor del modelo.
- **Aprobar herramientas sin leerlas** en el diálogo del cliente MCP.

## Tabla de riesgos del laboratorio y política aplicada

| Riesgo | Barrera | Riesgo residual |
|---|---|---|
| Descarga a CPU real | 2, 3, 4 | Muy bajo: tres barreras independientes |
| Conexión en línea a CPU real | 2, 5, sin `plcs` | Bajo |
| Cambio en el proyecto bueno | 1, 3 | Muy bajo |
| Hallazgo falso aceptado | 6, 7 | Bajo, si la bitácora se llena con honestidad |
| Fuga de información | Proyecto propio, política de L24 | Bajo para tu portafolio; alto si fuera de un cliente |
| Actualización silenciosa de Talk2Tia cambia el comportamiento | Versión anotada en la bitácora | Bajo |

Política aplicada (resumen de la de L24): solo lectura; copia recuperada; PLCSIM como único destino; nunca descarga a CPU real; ninguna IP real; `deny` de la descarga como segunda barrera; revisión humana y bitácora de todo cambio; ningún proyecto de cliente sin autorización.

## Puntos clave

- Solo lectura en Talk2Tia no es fuera de línea: el destino lo controlas tú.
- Barreras independientes: copia, aislamiento, `readonly`, `deny`, consentimiento, revisión.
- La IA analiza; tú decides, cambias, pruebas y registras.
- La bitácora es evidencia profesional para tu portafolio.
- Talk2Tia aplica directo a tu TIA Portal V21; si `--doctor` falla por la instalación de Openness, el Plan B sobre texto es igual de valioso.

## Quiz

1. ¿Cuáles son las dos barreras de configuración que impiden la descarga en este laboratorio?
2. ¿Por qué se trabaja sobre una copia recuperada y no sobre el proyecto de trabajo?
3. ¿Qué hace `talk2tia --doctor --config <ruta>`?
4. ¿Qué principio de MCP exige tu consentimiento antes de que el asistente use una herramienta?
5. ¿Qué evidencia del laboratorio queda en el repositorio?
6. ¿Por qué la instancia de PLCSIM del laboratorio se queda en modo Softbus y no en un modo TCP/IP?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. El perfil `readonly`, que excluye las descargas, y `deny: ["plc_download"]`, que gana sobre cualquier otra regla (O02). Además, la PC no tiene acceso a CPU reales.
2. Porque Talk2Tia trabaja en vivo sobre el proyecto abierto (O01) y cualquier error, de la herramienta o tuyo, debe caer en algo desechable; el original queda intacto.
3. Revisa el entorno y el archivo de configuración: imprime el perfil, cuántas herramientas expone y si responde cada PLC declarada; un nombre desconocido en `allow` o `deny` detiene el servidor (O02).
4. Tool Safety / User Consent and Control: las herramientas son ejecución arbitraria de código y el host debe obtener consentimiento explícito antes de invocar cualquiera (O03).
5. `docs/bitacora-ia.md`, la salida de `--doctor`, la captura de la comparación, los casos de prueba ejecutados y los commits que citan la bitácora.
6. Porque Softbus es comunicación local, solo dentro de la PC; los modos TCP/IP conectan a redes de comunicación físicas y solo los usan instancias Advanced (S50, 5.5). Quedarte en Softbus refuerza que PLCSIM sea el único destino posible.

</details>

## Para profundizar

- **Bee**: sin equivalente.
- **Hegamurl**: H12 "FREE AI-Code Generation", 08:48-10:39 (importar una fuente SCL externa y generar bloques: lo que en este laboratorio no hace la IA, lo haces tú a mano) y 13:03 (paros NC).

## Estado de verificación

| Elemento | Estado |
|---|---|
| Contenido del perfil `readonly`, orden `toolsets`-`profile`-`allow`-`deny`, `deny` gana, error por nombre desconocido | [fuente única] O02 (documentación de Talk2Tia, leída en el repositorio el 21-dic-2026) |
| `--read-only`, `--config`, `--doctor`, claves `workDirectory`, `updates`, `plcs` | [fuente única] O01/O02 |
| Nombres de herramientas `plc_download`, `online_configure`, `online_accessible_devices`, `plc_compare_online`, `portal_attach`, `project_info`, `portal_disconnect` | [fuente única] O01 (catálogo `docs/tools.md`) |
| Registro con `claude mcp add ... -- talk2tia` | O01 (README); el paso de argumentos extra (`--read-only --config`) no aparece literalmente en el README |
| Si el archivo de configuración acepta comentarios | No verificado: la plantilla no los usa |
| Talk2Tia con S7-PLCSIM estándar como destino de `plc_compare_online` | **No verificado**: la documentación no lo menciona; si falla, la comparación se hace en TIA (L15) |
| Requisito de Talk2Tia: "TIA Portal V21 with the TIA Portal Openness option installed"; sin requisito de edición de STEP 7 | [fuente única] O02, releída el 21-dic-2026; tu entorno V21 + STEP 7 Professional lo cumple (S69 da Professional como ejemplo) |
| Talk2Tia y V21 | Declara V21 (O01, O02); aplica sin condición de versión |
| Web API de Talk2Tia con S7-PLCSIM estándar | No mencionada en O02; servidor web de PLCSIM solo en instancias Advanced con TCP/IP (S50, 4.7.2). No se usa en el laboratorio |
| Modo Softbus = comunicación local; modos TCP/IP solo para instancias Advanced | Verificado en la ayuda de S7-PLCSIM V21 (S50, 5.5) |
| "Online" > "Simulation" > "Start" | Verificado en V21 (S65) |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| O01 | InsideApp S.r.l. | Talk2Tia (README, catálogo de herramientas, LICENSE, SECURITY) | https://github.com/insideapp-srl/talk2tia |
| O02 | InsideApp S.r.l. | Talk2Tia documentación (Configuration, Readonly profile, Safety) | https://talk2tia.insideapp.it/docs |
| O03 | Model Context Protocol | Specification 2025-11-25, Security and Trust & Safety | https://modelcontextprotocol.io/specification/2025-11-25 |
| S63 | Siemens AG | tia-portal-ai-extensions, skill `licensing-and-firewall` | https://github.com/siemens/tia-portal-ai-extensions |
| S69 | Siemens AG | TIA Portal Openness V21.1: Requirements; Installing TIA Portal Openness | https://docs.tia.siemens.cloud/r/en-us/v21.1/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/requirements-for-tia-portal-openness |
| S08 | Siemens AG | Adding users to the "Siemens TIA Openness" user group | https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/adding-users-to-the-siemens-tia-openness-user-group |
| S65 | Siemens AG | TIA Portal V21: Starting the simulation | https://docs.tia.siemens.cloud/r/en-us/v21/using-online-and-diagnostics-functions/simulating-devices-with-s7-plcsim/starting-the-simulation |
| S50 | Siemens AG | S7-PLCSIM online help, Operating Manual, V21, 11/2025 (A5E46238743-AJ), 4.7.2 y 5.5 | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S05 | Siemens AG | S7-PLCSIM Readme V21 | https://cache.industry.siemens.com/dl/files/163/109997163/att_1348297/v1/Readme_enUS_en-US.pdf |
| H12 | Hegamurl | TIA Portal: FREE AI-Code Generation | https://www.youtube.com/watch?v=MZkDtS6_bGs |
| H15 | Hegamurl | TIA Portal: Archive and Retrieve Projects | https://www.youtube.com/watch?v=hNMcCgKdKe0 |
