# Capítulo extra. Oportunidades no exploradas: qué sigue después del curso

> Capítulo opcional · Prerrequisitos: haber terminado el proyecto final (L22-L23) · Entorno: TIA Portal V21 + S7-1500 · Escrito el 2026-12-22

El curso te deja en un punto concreto: sabes programar, probar en PLCSIM, hacer HMI, configurar PROFINET y documentar un proyecto en GitHub. Este capítulo no enseña una técnica nueva paso a paso; señala cinco huecos entre lo que el curso cubre y lo que una integradora empieza a pedir, y cómo atacar cada uno con la estación de llenado que ya tienes. Es un mapa para tus siguientes meses, no una lección más.

Cómo leer la confianza de cada sección:

- **Alta**: documentación oficial de Siemens leída.
- **Media**: documento oficial visto solo en extracto de buscador, o fuente técnica de terceros que coincide con Siemens.
- **Baja**: una sola fuente no oficial; tómalo como pista, no como dato.

## 1. Puesta en marcha virtual de tu propia estación

**Qué es.** Conectar tu programa a un modelo simulado de la máquina (motores, sensores, válvulas) para probarlo como si estuviera cableado, antes de tener hardware. Siemens lo hace con SIMIT acoplado a S7-PLCSIM Advanced.

**Por qué es un hueco.** En el curso tú eres el "proceso": mueves las entradas a mano o con secuencias de PLCSIM (L14). Un modelo de planta responde solo: la botella avanza si la banda corre, el nivel baja si la válvula abre.

**El dato que importa.** Siemens publica un ejemplo de aplicación de puesta en marcha virtual con SIMIT, S7-PLCSIM Advanced y SIMOSIM Advanced cuya máquina demo es justamente una **estación que llena y tapa botellas sobre una banda** (ID 109827359, X01). Es casi tu proyecto final: puedes comparar tu arquitectura con la de Siemens.

**Cómo empezar con lo que tienes.**

1. Descarga el ejemplo 109827359 y lee su documento antes de instalar nada.
2. Compara su estructura de bloques con tu `FB_Station` y tu lista de E/S (L03, L22).
3. Para correrlo necesitas SIMIT y S7-PLCSIM Advanced con licencia. Recuerda la regla del curso: PLCSIM Advanced **no** simula PROFINET IO ni I-device (S19, 2.7.1), así que la parte de L21 seguiría fuera.

**Confianza:** alta para la existencia y el tema del ejemplo (X01); media para los detalles del flujo de SIMIT, que vienen de terceros (X02).

## 2. Pruebas automáticas en lugar de la matriz a mano

**Qué es.** Escribir los casos T01-T19 de L22 como pruebas que se ejecutan solas y entregan un reporte, igual que las pruebas unitarias en software.

**Por qué es un hueco.** Tu matriz de pruebas es manual: tú disparas, observas y anotas. Funciona, pero no se repite sola cada vez que cambias un bloque.

**Lo que existe.** TIA Portal Test Suite tiene:

- **Application test**: prueba bloques (FB/FC) o la aplicación completa usando S7-PLCSIM Advanced. Desde V16 puede crear la instancia de PLCSIM Advanced por cada caso de prueba (modo *SystemManagedPLCSIMInstance*) y desde V19 también usar una instancia que tú preparas (*ExternallyManagedPLCSIMInstance*) (X03).
- **System test**: pruebas por la interfaz de servidor OPC UA de la S7-1200/S7-1500, como cliente; permite pruebas de caja negra, software-in-the-loop con PLCSIM Advanced y hardware-in-the-loop (X04).
- **Style guide**: reglas de nombres para bloques y tipos (X04).
- En V21, según la ficha de SiePortal, se agregó el rol "Edit Test Suite Data" para proteger pruebas y reglas, y el soporte de S7-1200 G2 en application test gracias a PLCSIM Advanced V8 (X05) [visto solo en extracto del buscador].

**Cómo empezar con lo que tienes.**

1. Elige `FB_Valve` (L09): es pequeño y tiene interfaz clara.
2. Escribe tres casos en papel con el formato de L14 (precondición, estímulo, criterio).
3. Si tu licencia incluye Test Suite y PLCSIM Advanced, conviértelos en un application test. Si no, la versión manual ya es buena práctica: lo valioso es pensar en casos repetibles.
4. Agrega a tu README (L23) una sección "Cómo probé esto" con el resultado.

**Confianza:** alta para application test, system test y style guide (X03, X04, documentos de Siemens); media para lo nuevo de V21 (X05, extracto).

## 3. Sacar datos de la máquina hacia IT: OPC UA y MQTT

**Qué es.** Publicar datos de producción (botellas llenadas, fallas, nivel del tanque) hacia sistemas de planta o de nube.

**Por qué es un hueco.** El curso conecta PLC con HMI y PLC con PLC (L17-L21). Las plantas nuevas piden además datos para MES, tableros e indicadores.

**Lo que existe.**

- La S7-1500 trae servidor OPC UA integrado, que es la vía estándar para que otro sistema lea tus variables (X06).
- Para MQTT, Siemens ofrece una librería gratuita (conocida como LMQTT) que implementa un cliente MQTT sobre las instrucciones de comunicación abierta (TCON, TSEND, TRCV); el PLC abre la conexión con el broker y publica (X06, X07). Los números de entrada de soporte y los firmwares mínimos que citan esas fuentes son de terceros: confírmalos en SiePortal antes de usarlos.

**Cómo empezar con lo que tienes.**

1. Define tres datos para publicar: `bottleCount`, estado de la máquina (#statState) y alarma activa.
2. Activa el servidor OPC UA en la CPU de tu proyecto y revisa en la ayuda de V21 cómo exponer solo esas variables [ruta no verificada en V21].
3. Lee las variables con un cliente OPC UA gratuito en tu PC.
4. Opcional: repite con MQTT hacia un broker local en tu PC.

**Confianza:** media (X06 y X07 son fuentes técnicas de terceros; coinciden entre sí y citan documentación de Siemens que no se leyó).

## 4. Control de versiones de verdad: revisar cambios, no solo guardarlos

**Qué es.** Usar la exportación SIMATIC SD de L23 para que cada cambio del PLC sea un *commit* legible y revisable, como en un equipo de software.

**Por qué es un hueco.** En L23 exportas para tener el código en GitHub. El paso siguiente es trabajar así: una rama por cambio, comparar diferencias de bloques en texto y pedir revisión antes de cargar.

**Lo que existe.** Siemens publica el repositorio `siemens/tia-portal-ai-extensions`, con 32 habilidades basadas en TIA Portal Openness para V21 (S63). Junto con Openness, permite automatizar tareas de ingeniería: exportar, comparar y documentar.

**Cómo empezar con lo que tienes.**

1. Haz un cambio pequeño en `FB_Conveyor` en una rama nueva.
2. Exporta con SIMATIC SD y revisa en GitHub qué líneas cambiaron.
3. Escribe el mensaje del *commit* como en L23 ("qué y por qué").
4. Cuando domines esto, explora en S63 qué tareas de exportación se pueden automatizar, siempre sobre la "copia para IA" de L01.

**Confianza:** alta (S63 y L23).

## 5. IA en ingeniería, con disciplina

**Qué es.** Usar asistentes que leen tu proyecto (Talk2Tia, el Eigen Engineering Agent de Siemens) para revisar, documentar o encontrar errores.

**Por qué es un hueco.** Pocas personas saben usar estas herramientas sin riesgo. Tu ventaja después de M09 no es "saber usar IA", sino saber **acotarla**: solo lectura, sobre una copia, sin cargar a un PLC real y validando cada respuesta.

**Lo que existe.** TIA Portal V21.1 se conecta al Eigen Engineering Agent (S02, S04); Talk2Tia declara V21 y ofrece un perfil de solo lectura (O02). Recuerda que en V21.1 las licencias y el manejo de proyectos cambian (S02, S04).

**Cómo empezar con lo que tienes.** Repite el laboratorio de L25 una vez al mes sobre tu proyecto final y lleva una bitácora de qué sugerencias aceptaste y cuáles rechazaste, con la razón. Esa bitácora vale más en una entrevista que decir que usas IA.

**Confianza:** alta para lo que ya cubre M09 (S02, S04, S63, O02); lo demás es criterio de este curso.

## Contexto de mercado (pista, no dato)

Varias publicaciones de 2026 asocian el nearshoring en México con más demanda de automatización y de personas que programen PLC, sobre todo en el Bajío y el norte (X08, X09). Son fuentes no oficiales y sus cifras no se verificaron, así que no se repiten aquí. Lo útil es la dirección: puesta en marcha virtual, pruebas y datos hacia IT (secciones 1 a 3) son justo lo que diferencia a un integrador junior de uno que solo "programa escaleras".

## Plan sugerido para los siguientes 3 meses

| Mes | Oportunidad | Entregable para tu portafolio |
|---|---|---|
| 1 | Pruebas repetibles (sección 2) y control de versiones (sección 4) | Tres casos de prueba de `FB_Valve` y un cambio revisado por rama en GitHub |
| 2 | Datos hacia IT (sección 3) | Variables de la estación leídas por OPC UA desde tu PC, con capturas |
| 3 | Puesta en marcha virtual (sección 1), si consigues las licencias; si no, IA con disciplina (sección 5) | Comparación de tu estación con el ejemplo 109827359, o bitácora de IA de tres meses |

## Fuentes de este capítulo

| ID | Autor u organización | Título | Enlace | Lectura |
|---|---|---|---|---|
| X01 | Siemens AG | Virtual Commissioning with SIMIT, S7-PLCSIM Advanced and SIMOSIM Advanced (ID 109827359) | https://support.industry.siemens.com/cs/document/109827359/virtual-commissioning-with-simit-s7-plcsim-advanced-and-simosim-advanced | Descripción de la entrada |
| X02 | Industrial Monitor Direct | Connecting Siemens NX MCD to S7-1200: OPC UA, PLCSIM, SIMIT HIL | https://industrialmonitordirect.com/blogs/knowledgebase/connecting-siemens-nx-mcd-to-s7-1200-opc-ua-plcsim-simit-hil | Extracto |
| X03 | Siemens AG | TIA Portal Test Suite V19, Readme | https://support.industry.siemens.com/cs/attachments/109963843/Readme_TIAPortal_TestSuiteAdvanced.pdf | Extracto |
| X04 | Siemens AG | TIA Portal Test Suite V18 Update 1, Readme | https://support.industry.siemens.com/cs/attachments/109820802/TIA_Portal_TestSuiteAdvanced_V18_Update_1.pdf | Extracto |
| X05 | Siemens AG | TIA Portal Test Suite, ficha en SiePortal ("New with V21") | https://sieportal.siemens.com/en-ww/products-services/10370473?tree=CatalogTree | Solo extracto del buscador [fuente única] |
| X06 | Industrial Monitor Direct | Connecting Siemens S7 PLCs to Web Apps via OPC UA and MQTT | https://industrialmonitordirect.com/blogs/knowledgebase/connecting-siemens-s7-plcs-to-web-apps-via-opc-ua-and-mqtt | Extracto |
| X07 | ConnectMQ | Siemens S7 MQTT: Publish S7-1200/1500 PLC Data | https://connectmq.com/blog/siemens-s7-mqtt | Extracto |
| X08 | BorderlessCV | From Assembly to Automation: A 2026 Skills Analysis of Mexico's Robotics Transition | https://www.borderlesscv.com/en/from-assembly-to-automation-a-2026-skills-analysis-of-mexicos-robotics-transition | Extracto [baja] |
| X09 | Capitalrobotia | Nearshoring en México: oportunidades, desafíos y perspectivas en 2026 | https://capitalrobotia.com.mx/blog/blog-1/nearshoring-en-mexico-14 | Extracto [baja] |
| S02, S04, S19, S63, O02 | Ver `fuentes.md` | Fuentes del curso ya inventariadas | — | — |
