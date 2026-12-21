# L24. MCP, TIA Portal Openness, Talk2Tia y Eigen Engineering Agent: qué son y qué riesgos tienen

> Módulo M09 · Prerrequisitos: L22 · Duración estimada: 2.5 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección podrás:

1. Explicar la cadena modelo de IA → cliente MCP → servidor MCP → TIA Portal Openness → TIA Portal, y qué puede hacer cada eslabón.
2. Distinguir cuatro ofertas reales: Talk2Tia (servidor MCP de terceros), las skills de Openness que publica Siemens en GitHub, el Eigen Engineering Agent de Siemens y otros servidores MCP de la comunidad.
3. Construir una matriz de riesgos y escribir tu política personal de uso de IA en ingeniería.

## Prerrequisitos

- L22: tienes un proyecto especificado y probado. La IA se evalúa contra eso, no contra tu intuición.

## Por qué importa

Las integradoras ya están probando asistentes de IA para escribir SCL, documentar proyectos y revisar estilo. Quien entra hoy al gremio va a oír "conéctale la IA al TIA" en su primer mes. La pregunta profesional no es si la IA programa, sino **qué permisos le das, sobre qué copia y quién revisa**. Un error en una hoja de cálculo se corrige; un error descargado a una CPU mueve una máquina. Esta lección te da el vocabulario y los criterios; L25 los pone en práctica sin riesgo.

## La cadena completa

| Eslabón | Qué es | Ejemplo | Qué controla |
|---|---|---|---|
| Modelo de IA | Genera texto y decide qué herramienta pedir | El modelo detrás de tu asistente | Nada por sí solo: solo propone |
| Host y cliente MCP | La aplicación que conversa contigo y habla con servidores MCP | Claude Code, Claude Desktop | Pide tu consentimiento antes de ejecutar herramientas |
| Servidor MCP | Programa local que expone herramientas | Talk2Tia | Qué herramientas existen y con qué parámetros |
| TIA Portal Openness | API oficial de Siemens para automatizar TIA Portal | Biblioteca .NET | Qué se puede hacer en el proyecto |
| TIA Portal y la CPU | El proyecto abierto y, si se va en línea, la CPU o PLCSIM | `EstacionLlenado` | El efecto real |

### MCP en cinco minutos

El Model Context Protocol es un protocolo abierto sobre JSON-RPC 2.0 entre **hosts** (la aplicación de IA), **clientes** (conectores dentro del host) y **servidores** (servicios que aportan contexto y capacidades) (O03). Un servidor ofrece tres primitivas:

| Primitiva | Para qué |
|---|---|
| Resources | Contexto y datos para el usuario o el modelo |
| Prompts | Mensajes y flujos plantilla para el usuario |
| Tools | Funciones que el modelo puede ejecutar |

La sección de seguridad de la especificación es la base de todo este módulo (O03): los usuarios deben consentir explícitamente y entender todo acceso a datos y toda operación; "Tools represent arbitrary code execution and must be treated with appropriate caution"; las descripciones de las herramientas se consideran no confiables salvo que vengan de un servidor confiable; y el host debe obtener consentimiento explícito antes de invocar cualquier herramienta. MCP no puede hacer cumplir esto a nivel protocolo: depende de las implementaciones (O03). Traducido: la seguridad la diseñas tú.

### TIA Portal Openness: la puerta oficial

Openness es la API de Siemens para automatizar flujos de ingeniería. Lo que importa para la seguridad:

- Viene integrada en TIA Portal; la instalación crea el grupo local de Windows "Siemens TIA Openness" y un administrador debe agregar a cada usuario (S69, S08).
- Cuando una aplicación desconocida intenta conectarse, TIA Portal pide al usuario permitir o negar el acceso de esa aplicación: es el firewall de Openness (S63). Talk2Tia lo muestra como el diálogo de acceso que confirmas al conectarte (O01).
- Una aplicación solo alcanza instancias de TIA Portal que corren con el mismo usuario de Windows (S63).
- No hay licencia propia de Openness, pero las funciones usan las licencias de los productos que tocan (S63). La documentación de requisitos menciona como ejemplos STEP 7 Professional y WinCC Professional (S69): tu STEP 7 Professional V21 está cubierto. Lo que sí depende de tu instalación es que la opción Openness esté instalada y tu usuario esté en el grupo (L01); `talk2tia --doctor` lo comprueba en L25.
- Openness V21 usa .NET Framework 4.8 (S07).

## Cuatro ofertas que vas a encontrar

### Talk2Tia (InsideApp, Italia)

Servidor MCP de código abierto que usa Openness (O01, O02):

- Versión 1.3.0 (21-dic-2026), licencia MIT con un aviso adicional de responsabilidad para uso industrial; no está afiliado a Siemens.
- Requiere "TIA Portal V21 with the TIA Portal Openness option installed" (O02) y lee los ensamblados de `V21\net48`; no menciona V21.1 en ninguna parte del repositorio. Tu TIA Portal V21 es exactamente la versión que declara: aplica sin condición. La documentación no pide una edición concreta de STEP 7 (O02).
- 125 herramientas agrupadas en toolsets (`portal`, `hardware`, `plc`, `online`, `diagnostics`, `diagnostics_write`, `library`, `hmi`, `object`).
- El README advierte que los cambios son en vivo sobre el proyecto abierto y quedan sin guardar hasta que guardas.
- Perfil `readonly`: expone solo herramientas de lectura más las necesarias para trabajar sin cambiar nada: conectarse, abrir y cerrar proyectos, **configurar la conexión en línea, ir online y offline** y tomar instantáneas de DB. Excluye escribir código, tags o hardware, guardar, compilar, cambios de librería, descargas y `obj_set`/`obj_invoke`/`obj_create` (O02).
- Configuración: se seleccionan herramientas en orden `toolsets` → `profile` → `allow` → `deny`, y `deny` siempre gana; un nombre desconocido en `allow` o `deny` detiene el servidor con error (O02).
- `plc_download` requiere aprobación explícita y `confirm=true`, no detiene la CPU salvo `allowStop=true` y no reinicializa DB salvo `reinitializeDataBlocks=true` (O02).
- El diagnóstico por Web API declara soporte para CPU S7-1500 y ET 200SP, S7-1200 G2 y PLCSIM Advanced con servidor web; el buffer de diagnóstico y las alarmas exigen firmware S7-1500 V3.0 o superior (O02). Tu CPU 1511-1 PN real estaría soportada. La documentación no menciona S7-PLCSIM estándar, y la ayuda de PLCSIM V21 indica que el servidor web solo funciona con instancias Advanced en modo TCP/IP (S50, 4.7.2). Conclusión práctica: en el laboratorio de L25, con PLCSIM estándar, la Web API no se usa.
- Instalador firmado; con la opción "Just for me" se actualiza en silencio al terminar las sesiones (O01).

Todo lo anterior viene del mismo publicador: es [fuente única] y se presenta como "según InsideApp".

> **Si usas S7-1200 G2:** nada cambia en esta lección. La Web API de Talk2Tia también declara la S7-1200 G2 (O02), el Eigen Engineering Agent admite toda la familia S7-1200 (S62) y el laboratorio de L25 sigue sin usar la Web API.

### Skills de Openness publicadas por Siemens (hueco resuelto)

El blog de AnyAutomation mencionaba que Siemens publica "skills" para asistentes de programación (O40). El repositorio oficial existe: `github.com/siemens/tia-portal-ai-extensions` (S63). Lo que dice su README:

- Plugin "TIA Portal Openness Development Kit" con 32 skills, licencia MIT, Copyright Siemens AG.
- Son instrucciones, patrones de código, referencias y plantillas para asistentes que **programan contra Openness** en C#. "They are not executable libraries": instalarlas no conecta con TIA Portal ni cambia un proyecto.
- Basadas en TIA Portal V21; cliente verificado: GitHub Copilot CLI; otros clientes compatibles no están verificados.

Uso para ti: material de referencia de alta calidad (por ejemplo, la skill `simatic-sd` describe el formato que usaste en L23), no un asistente dentro de tu proyecto.

### Eigen Engineering Agent (Siemens)

Antes "Engineering Copilot TIA"; la página del producto anterior redirige al nuevo (S18). Según la documentación del producto v1.1 (julio 2026, S62):

- Aplicación local que corre como add-in de TIA Portal más un backend de IA en la nube de Siemens (región Europa o EE. UU.).
- TIA Portal V19 Update 5 o superior, V20 Update 4 o superior, o V21; PLC de toda la familia S7-1200 y S7-1500; HMI solo WinCC Unified Comfort Panels. Tu entorno cumple los tres: V21, CPU 1511-1 PN y Unified Comfort Panel. Los demás requisitos de abajo dependen de ti, no de tu software.
- Requiere conexión permanente a internet; sin modo offline.
- Los archivos del proyecto quedan en tu PC y se leen por Openness; a la nube viajan las consultas y el contexto relevante, que no se guardan después de procesarse.
- Prohibido para programación de seguridad (fail-safe, PROFIsafe) y aplicaciones donde un error pueda causar lesiones; todo código generado debe revisarlo un ingeniero calificado.
- Licencia por usuario nombrado; se obtiene con una Industry Organization Account.

Hans Schrynemakers documenta que la prueba gratis de un mes se convierte en suscripción anual si no la cancelas a tiempo (K06). Las cifras de mejora de la página (2-5x, hasta 80%, hasta 50%) son afirmaciones comerciales (S18).

### Otros servidores MCP para TIA

Existen otros (T-IA Connect, TiaCommander, vscode-tiaportal-mcp y más) con licencias y versiones distintas (O04). No se leyeron sus repositorios; el curso no los usa.

## Ejemplo en PLCSIM

Esta lección no tiene simulación ejecutable: es un **análisis de caso** documentado. Hegamurl pidió a una IA generar SCL para una estación simulada con PLCSIM (H12):

1. Mira H12 en 01:30: le da a la IA la lista de E/S como contexto. Anota qué información le dio y cuál faltó (estado eléctrico de cada señal).
2. En 13:03, la IA no consideró que el paro y el paro de emergencia son contactos NC. Compáralo con tu `stopPb` (NC: 1 = no presionado). ¿Qué prueba de tu matriz de L22 lo habría atrapado? (T08.)
3. En 17:03 aparece una condición de carrera. Identifica qué regla de tu especificación la evita (una sola escritura por salida, transiciones gestionadas).
4. En 17:34 el autor concluye que no es un reemplazo completo.

**Resultado esperado**: una nota de media página en `docs/bitacora-ia.md` con los tres errores, la prueba que los detecta y la lección: compilar no es probar.

## Práctica

1. Llena la matriz de riesgos de abajo para tu caso (proyecto de portafolio, PC personal, sin hardware).
2. Escribe `docs/politica-ia.md` a partir de la plantilla, firmada y fechada.
3. Agrega a `docs/bitacora-ia.md` el análisis del caso H12.

## Errores comunes

- **Creer que compilar es funcionar**: la IA de H12 generó código que compila y no respeta los paros NC.
- **Dar perfil completo "para ir más rápido"**: Talk2Tia completo puede escribir, compilar, guardar y descargar (O01).
- **Pensar que solo lectura es "sin riesgo"**: el perfil readonly de Talk2Tia puede ir en línea (O02).
- **Conectar la PC del laboratorio a una red con CPU reales.**
- **Confiar en descripciones de herramientas de un servidor desconocido** (O03).
- **Subir proyectos de clientes a servicios externos** sin autorización escrita: con cualquier asistente en la nube, el código que lee viaja al proveedor del modelo; con Eigen, las consultas y el contexto viajan a la nube de Siemens (S62).
- **No cancelar una prueba gratuita** que se renueva como suscripción anual (K06).

## Matriz de riesgos

| Herramienta | Publica | Licencia | Lee proyecto | Escribe proyecto | Compila | Va en línea | Descarga a CPU | Datos fuera de tu PC | Riesgo principal |
|---|---|---|---|---|---|---|---|---|---|
| Talk2Tia perfil completo | InsideApp | MIT + aviso | Sí | Sí | Sí | Sí | Sí, con `confirm=true` | Lo que el cliente MCP envíe al modelo | Cambios y descarga equivocados |
| Talk2Tia `readonly` + `deny` | InsideApp | MIT + aviso | Sí | No | No | Sí (online y comparación) | No | Igual | Ir en línea con una CPU real |
| Skills de Siemens | Siemens | MIT | No (son texto) | No | No | No | No | Lo que tú pegues | Código Openness mal revisado |
| Eigen Engineering Agent | Siemens | Suscripción por usuario | Sí (Openness) | Sí | Según función | No documentado en S62 | No documentado en S62 | Consultas y contexto a la nube de Siemens | Confianza ciega; costo de suscripción |
| Asistente sin conexión a TIA | Varios | Varias | Solo lo que pegues | No | No | No | No | Lo que pegues | Filtrar código de clientes |

Severidad × probabilidad, para tu caso:

| Riesgo | Severidad | Probabilidad en tu laboratorio | Control |
|---|---|---|---|
| Descarga a CPU real | Muy alta | Baja con controles | `readonly` + `deny: ["plc_download"]` + PC aislada |
| IA modifica el proyecto bueno | Alta | Media | Trabajar en copia recuperada |
| Hallazgo falso aceptado | Media | Alta | Revisión humana + prueba en PLCSIM |
| Fuga de código de cliente | Alta | Media | Solo proyectos propios |
| Suscripción no deseada | Baja | Media | Recordatorio de cancelación |

## Plantilla: política personal de uso de IA

```markdown
# Política de uso de IA en ingeniería — (tu nombre), (fecha)

1. La IA analiza y propone; yo decido, cambio, pruebo y firmo.
2. Solo trabajo con IA sobre copias recuperadas de proyectos propios o con
   autorización escrita del dueño del proyecto.
3. Herramientas conectadas a TIA Portal: perfil de solo lectura y descarga
   negada como segunda barrera. Nunca un perfil completo fuera de un
   laboratorio aislado.
4. Destino único: S7-PLCSIM. Nunca descargo a una CPU real con ayuda de IA.
   La PC del laboratorio no está conectada a redes con CPU reales.
5. Ningún archivo de configuración contiene IP de equipos reales.
6. Todo hallazgo se verifica a mano y todo cambio se prueba en PLCSIM con la
   matriz de pruebas antes de aceptarlo.
7. Todo queda en la bitácora: pregunta, respuesta, decisión y motivo.
8. Nunca uso IA en programación de seguridad.
9. Leo la licencia y el aviso de responsabilidad de cada herramienta antes de
   instalarla y anoto su versión.
```

## Puntos clave

- MCP conecta un modelo con herramientas; las herramientas son ejecución de código y requieren consentimiento.
- Openness es la puerta: grupo de Windows, firewall por aplicación y mismo usuario.
- Talk2Tia (V21, MIT, terceros) puede hacer casi todo; su perfil `readonly` aún puede ir en línea.
- Las skills de Siemens son guías para programar contra Openness, no un agente.
- Eigen es la oferta oficial: add-in + nube, internet obligatorio, nada de seguridad funcional.

## Quiz

1. ¿Qué es MCP y cuáles son las tres primitivas que ofrece un servidor?
2. ¿Qué requisito de Windows exige Openness y qué pasa cuando una aplicación nueva intenta conectarse?
3. ¿Qué incluye y qué excluye el perfil `readonly` de Talk2Tia?
4. ¿Qué publicó Siemens en `siemens/tia-portal-ai-extensions` y qué no hace?
5. ¿Qué requisitos y prohibiciones tiene el Eigen Engineering Agent según su documentación? ¿Cuáles cumple ya tu entorno?
6. Tu CPU 1511-1 PN está en la lista de la Web API de Talk2Tia. ¿Por qué no la usarás en el laboratorio de L25?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. Un protocolo abierto sobre JSON-RPC 2.0 entre hosts, clientes y servidores; un servidor ofrece resources, prompts y tools (O03).
2. Pertenecer al grupo local "Siemens TIA Openness" (S69, S08). Al conectarse una aplicación desconocida, TIA Portal pide permitir o negar su acceso (firewall de Openness, S63).
3. Incluye herramientas de lectura (bloques, tags, tipos, hardware, librerías, referencias cruzadas, comparación en línea, diagnóstico) y las necesarias para conectarse, abrir proyectos, configurar la conexión, ir online/offline e instantáneas de DB. Excluye escribir, guardar, compilar, cambios de librería, descargas, `obj_set`/`obj_invoke`/`obj_create` y acciones de runtime (O02).
4. Un plugin con 32 skills de Openness (MIT) para asistentes de programación, basado en V21 y verificado con GitHub Copilot CLI. No son ejecutables: no conectan con TIA Portal ni cambian proyectos (S63).
5. TIA Portal V19 U5+, V20 U4+ o V21; PLC S7-1200 o S7-1500; HMI solo Unified Comfort Panels; internet permanente; Industry Organization Account; licencia por usuario nombrado. Prohibido en programación de seguridad y aplicaciones donde un error pueda causar daño; el código debe revisarlo un ingeniero calificado (S62). Tu entorno ya cumple versión, PLC y HMI; cuenta, licencia e internet dependen de ti.
6. Porque en el laboratorio el único destino es S7-PLCSIM estándar, que la documentación de Talk2Tia no menciona, y PLCSIM solo ofrece servidor web en instancias Advanced en modo TCP/IP (O02, S50). Además, usar la Web API exigiría declarar una IP en la sección `plcs`, y el laboratorio no declara ninguna.

</details>

## Para profundizar

- **Bee**: sin equivalente; el libro es anterior a estas herramientas.
- **Hegamurl**: H12 "FREE AI-Code Generation", 01:30 (lista de E/S como contexto), 13:03 (paros NC no considerados), 17:03 (condición de carrera), 17:34 ("no es un reemplazo completo").

## Estado de verificación

| Elemento | Estado |
|---|---|
| Arquitectura y principios de seguridad de MCP | Verificado (O03) |
| Openness integrado, grupo "Siemens TIA Openness" | Verificado en V21.1 (S69) y V20 (S08) [pendiente página /v21/: devolvió error 401] |
| Firewall de Openness, mismo usuario, sin licencia propia | [fuente única] S63 (repositorio oficial de Siemens) |
| Openness con STEP 7 Professional | Cubierto: S69 da STEP 7 Professional como producto de ejemplo; Talk2Tia solo exige V21 con la opción Openness instalada (O02). La instalación de la opción se comprueba con `--doctor` en L25 |
| Web API de Talk2Tia: S7-1500 (FW V3.0+ para buffer y alarmas), ET 200SP, S7-1200 G2, PLCSIM Advanced con servidor web; sin mención de S7-PLCSIM estándar | [fuente única] O02, releída el 21-dic-2026 |
| Servidor web solo en instancias Advanced en modo TCP/IP | Verificado en la ayuda de S7-PLCSIM V21 (S50, 4.7.2) |
| Repositorio `siemens/tia-portal-ai-extensions` | Verificado leyendo el repositorio (S63; último commit 27-nov-2026) |
| Talk2Tia: versión, V21, perfil readonly, orden allow/deny, guardas de descarga, soporte Web API | [fuente única] O01/O02 (mismo publicador), leído en el repositorio el 21-dic-2026 |
| Talk2Tia y tu TIA Portal V21 | Declara V21 (O01, O02); aplica directamente. V21.1 no se menciona, irrelevante para tu instalación |
| Eigen: requisitos, arquitectura, prohibiciones | Verificado en la documentación v1.1 (S62); proceso de alta [fuente única] K06. Requisitos de software, PLC y HMI cumplidos por tu entorno (V21, S7-1500, Unified Comfort Panel) |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| O03 | Model Context Protocol | Specification 2025-11-25 | https://modelcontextprotocol.io/specification/2025-11-25 |
| O01 | InsideApp S.r.l. | Talk2Tia (README, LICENSE, SECURITY, CHANGELOG, docs) | https://github.com/insideapp-srl/talk2tia |
| O02 | InsideApp S.r.l. | Talk2Tia documentación | https://talk2tia.insideapp.it/docs |
| S63 | Siemens AG | tia-portal-ai-extensions: TIA Portal Openness Development Kit | https://github.com/siemens/tia-portal-ai-extensions |
| S62 | Siemens AG | Eigen Engineering Agent, Product Documentation v1.1 (julio 2026) | https://dq3yfnoirppqu.cloudfront.net/dex-assets/pdfs/Product_Documentation_Eigen_Engineering_Agent_v1.1.pdf |
| S18 | Siemens AG | Eigen Engineering Agent (página de producto) | https://www.siemens.com/en-us/products/tia-portal/eigen-engineering-agent/ |
| S69 | Siemens AG | TIA Portal Openness V21.1: Requirements; Installing TIA Portal Openness | https://docs.tia.siemens.cloud/r/en-us/v21.1/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/requirements-for-tia-portal-openness |
| S08 | Siemens AG | Adding users to the "Siemens TIA Openness" user group | https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/adding-users-to-the-siemens-tia-openness-user-group |
| S07 | Siemens AG | What's new in TIA Portal Openness? | https://docs.tia.siemens.cloud/r/en-us/v21.1/tia-portal-openness-api-for-automation-of-engineering-workflows/what-s-new-in-tia-portal-openness |
| S50 | Siemens AG | S7-PLCSIM online help, Operating Manual, V21, 11/2025 (A5E46238743-AJ), 4.7.2 | https://cache.industry.siemens.com/dl/files/161/109997161/att_1348284/v1/S7-PLCSIM_Help_en-US.pdf |
| S01 | Siemens AG | What's new in V21 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21 |
| S04 | Siemens AG | Comunicado V21.1 (Eigen Engineering Agent) | https://press.siemens.com/global/en/node/7501 |
| K06 | Hans Schrynemakers | How to Download and Install the Siemens Eigen Engineering Agent AI (Free Trial) | https://www.plcskilltree.com/blog/siemens-eigen-engineering-agent-free-trial |
| O04 | mcpservers.org | Listado de servidores MCP para TIA Portal | https://mcpservers.org/servers/heilingbrunner/vscode-tiaportal-mcp |
| O40 | AnyAutomation | AI in TIA Portal V21 (blog) | https://anyautomation.ch/en/blog/ai-in-tia-portal-v21 |
| H12 | Hegamurl | TIA Portal: FREE AI-Code Generation | https://www.youtube.com/watch?v=MZkDtS6_bGs |
