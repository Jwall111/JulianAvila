# L23. Portafolio en GitHub: SIMATIC SD, README, diagramas y video demo

> Módulo M08 · Prerrequisitos: L22 · Duración estimada: 4 h · Entorno: TIA Portal V21 (STEP 7 Professional, WinCC Unified) + S7-PLCSIM V21 · CPU base S7-1500

## Objetivo

Al terminar esta lección tendrás:

1. Tu código PLC exportado como texto legible con SIMATIC SD (Source Documents) y versionado con Git.
2. Un repositorio público `tia-estacion-llenado` con estructura profesional, README para reclutadores, `.gitignore` y el archivo comprimido del proyecto como respaldo.
3. Un video demo de 3 a 5 minutos grabado con PLCSIM y la HMI simulada.

## Prerrequisitos

- L22: especificación, arquitectura y matriz de pruebas en `docs/`.
- Una cuenta de GitHub y Git instalado en tu PC (Siemens no entrega el programa de control de versiones; S68).
- La opción TIA Portal Openness instalada y tu usuario de Windows en el grupo "Siemens TIA Openness" (lo revisaste en L01; S69, S08).

## Por qué importa

El proyecto de TIA Portal es binario: quien no tiene TIA, o no tiene tu versión, no puede leerlo. Un reclutador o un ingeniero de la integradora va a abrir tu repositorio desde el navegador, cinco minutos, y lo que vea ahí es tu carta de presentación. Hasta V20 eso obligaba a capturas de pantalla. En V21 Siemens agregó SIMATIC SD: bloques LAD, FBD y SCL, DB y tipos de datos como texto que se puede leer, comparar y versionar con Git (S01, S67). Es la diferencia entre "subí un .zap" y "aquí está mi código, con historia de cambios".

## Qué exporta SIMATIC SD en tu V21

Según la documentación de STEP 7 V21 (S67), SIMATIC SD convierte bloques LAD, FBD y SCL, bloques de datos y PLC data types en archivos de texto editables fuera de TIA Portal, administrables en sistemas de control de versiones como Git. La función está disponible para CPU de las familias S7-1200 y S7-1500 (S67): tu CPU 1511-1 PN está cubierta.

> **Si usas S7-1200 G2:** la sección de la documentación V21 incluye explícitamente al S7-1200 G2 en su título (S67); esa página no publica un requisito de firmware.

| Se exporta en V21 | No se exporta |
|---|---|
| OB, FB, FC en LAD, FBD y SCL | Bloques con protección de know-how o contra escritura |
| Bloques de datos | Supervisiones y alarmas de PLC |
| PLC data types (aparecen como TYPE) | Construcción AT |
| | Definiciones SiVArc |
| | Configuración de hardware: **disponible en V21.1, no en tu V21** (S04) |

Por cada bloque se generan (S67, S63):

- `NombreBloque.s7dcl`: el código. Pragmas, nombre y tipo de bloque, interfaz, redes y fin de bloque.
- `NombreBloque.s7res`: textos del usuario (comentarios multilingües) en formato YAML; solo se crea si el bloque tiene comentarios multilingües (S67).

Así se ve una red LAD en un `.s7dcl`, según el ejemplo que publica Siemens en su repositorio de skills de Openness (S63). Es ilustrativo, no un archivo de tu proyecto:

```text
{ S7_Language := "LAD" }
NETWORK
    RUNG wire#powerrail
        Contact( #Input1 )
        Coil( #Output1 )
    END_RUNG
END_NETWORK
```

Restricciones que tienes que conocer antes de confiar en el ida y vuelta (S67):

- Al importar, un bloque o tipo con el mismo nombre se sobrescribe.
- Los OB pierden su tipo: se importan como OB de ciclo con número automático. Para OB que no son cíclicos (como el OB 86 de L20), créalos del tipo correcto y pega el código.
- La configuración "IEC Check" no se exporta.
- Los bloques LAD creados antes de TIA Portal V20 Update 4 deben regenerarse.
- En los textos YAML, los que contengan `#`, `:` o un `%` inicial van entre comillas simples.

Para tu portafolio, SIMATIC SD es para **leer y versionar**. El proyecto de verdad sigue siendo el de TIA Portal y su archivo comprimido.

## Cómo exportar: Version Control Interface

En V21 la exportación a SIMATIC SD desde la interfaz se hace con el **Version Control Interface (VCI)** (S67, S68):

1. VCI viene incluido con TIA Portal Openness; no requiere instalación aparte (S68). La documentación de Openness da STEP 7 Professional como ejemplo de producto con el que se usa (S69), que es tu edición, y Openness no tiene licencia propia: usa las licencias de los productos que toca (S63). Este es el camino principal de tu portafolio.
2. Crea un workspace: en el árbol del proyecto abre "Version control interface" y haz doble clic en "Add new workspace"; renómbralo con el menú contextual "Rename" (S68). Nómbralo `repo-portafolio`.
3. Configura el workspace para que su ruta sea la carpeta `src/plc` de tu repositorio (diálogo "Configure workspace", S68). El idioma del workspace no se puede cambiar después (S68).
4. Fija el formato: en la configuración del VCI, "Export formats", selecciona "SIMATIC SD (s7dcl, s7res)". La página V21 de SIMATIC SD escribe la ruta como "Extras > Settings > Version Control Interface > Export formats" (S67); "Extras" es el nombre del menú en alemán: en tu interfaz en inglés busca el menú equivalente [ruta no verificada en V21 con interfaz en inglés]. El VCI debe estar cerrado al cambiar el formato (S67).
5. Exporta: arrastra los bloques y tipos al workspace o usa el menú contextual "Export in the workspace" (S67). Los archivos quedan en la ruta del workspace.

Formatos por tipo de objeto en el VCI de V21 (S68):

| Objeto | Formatos disponibles |
|---|---|
| Bloques LAD y FBD | XML o SIMATIC SD |
| Bloques SCL | XML, `.scl` o SIMATIC SD |
| Bloques de datos | XML, `.db` o SIMATIC SD |
| PLC data types | XML, `.udt` o SIMATIC SD |
| GRAPH | Solo XML |
| Tablas de tags | Solo XML |
| Objetos tecnológicos | Solo XML |

Dos datos que evitan confusiones: TIA Portal **no** habla con Git; el VCI solo sincroniza archivos con una carpeta, y tú haces `git add` y `git commit` por fuera (S68). Y los archivos "checked in" en algunos sistemas de versiones quedan protegidos contra escritura, así que deben estar disponibles antes de exportar (S68); con Git normalmente no aplica.

Nota: si en el árbol del proyecto no aparece la carpeta "Version control interface", lo más probable es que la opción Openness no se haya instalado; agrégala modificando la instalación (L01) y vuelve a abrir el proyecto [causa probable, no documentada como tal en S68].

## Estructura del repositorio

```text
tia-estacion-llenado/
├── README.md
├── .gitignore
├── LICENSE                      (opcional, licencia de tu propio código)
├── tia/
│   └── EstacionLlenado_V21.zap21   (archivo comprimido del proyecto, respaldo)
├── src/
│   └── plc/                     (workspace del VCI: .s7dcl, .s7res, .xml)
├── docs/
│   ├── especificacion-funcional.md
│   ├── arquitectura.md
│   ├── maquina-de-estados.md
│   ├── lista-es.md
│   ├── red.md
│   ├── intercambio-plc.md
│   ├── pruebas.md
│   ├── manual-operador-hmi.md
│   ├── bitacora-ia.md           (se llena en L25)
│   └── gsd/                     (GSD exportado del I-device, L21)
├── evidencia/                   (capturas, Trace, buffer de diagnóstico)
└── media/
    └── video-demo.md            (enlace al video y guion)
```

La extensión del archivo comprimido lleva el número de versión: en V21 es `.zap21` (O01). Archívalo como aprendiste en L01 y H15.

## Plantilla: README del repositorio

```markdown
# Estación de llenado y tapado de botellas — TIA Portal V21

Proyecto de portafolio: control de una estación de llenado y tapado con
S7-1500 (CPU 1511-1 PN), periferia ET 200SP por PROFINET, HMI WinCC Unified
en un Unified Comfort Panel y enlace I-device con un supervisor de línea.

> **Todo el proyecto se probó únicamente en simulación** (S7-PLCSIM V21 y
> simulación de WinCC Unified). No se ha descargado a hardware real. El paro de
> emergencia es una entrada estándar simulada; una máquina real requiere
> tecnología de seguridad y evaluación de riesgos.

## Video demo
[Ver video (4 min)](ENLACE) — ciclo normal, falla y recuperación, alarmas.

## Qué demuestra este proyecto
- Programación estructurada: FB/DB/UDT, objetos estándar, máquina de estados.
- Ladder y SCL según la guía de estilo de Siemens.
- HMI WinCC Unified con navegación, faceplates y alarmas.
- PROFINET: nombres, IP, topología, I-device con contrato de datos y heartbeat.
- Plan de pruebas con 17 casos y evidencia.

## Plataforma
| Componente | Versión |
|---|---|
| TIA Portal | V21 Update __ |
| STEP 7 | Professional V21 |
| CPU | CPU 1511-1 PN (referencia ____), FW ____ |
| Supervisor | CPU 1511-1 PN, FW ____ |
| S7-PLCSIM | V21 |
| HMI | WinCC Unified V21, Unified Comfort Panel (modelo ____) |

## Cómo reproducir la simulación
1. Recupera `tia/EstacionLlenado_V21.zap21` con TIA Portal V21.
2. Compila hardware y software.
3. Inicia la simulación de WinCC Unified y después S7-PLCSIM; carga PLC_Estacion.
   Si también simulas PLC_Supervisor, arranca las dos PLC antes que la HMI
   (ver docs/pruebas.md).
4. Ejecuta la secuencia de prueba T01 (ver docs/pruebas.md).

## Leer el código sin TIA Portal
`src/plc/` contiene los bloques exportados como SIMATIC SD (.s7dcl/.s7res).
Las tablas de tags están en XML. La configuración de hardware y la HMI solo
están en el archivo .zap21 (en V21 SIMATIC SD no exporta hardware).

## Documentación
- [Especificación funcional](docs/especificacion-funcional.md)
- [Arquitectura](docs/arquitectura.md) · [Máquina de estados](docs/maquina-de-estados.md)
- [Lista de E/S](docs/lista-es.md) · [Red](docs/red.md) · [Intercambio PLC-PLC](docs/intercambio-plc.md)
- [Pruebas](docs/pruebas.md) · [Manual de operador](docs/manual-operador-hmi.md)
- [Bitácora de IA](docs/bitacora-ia.md)

## Limitaciones conocidas
- Probado solo en simulación.
- (Lista lo que no se pudo probar, p. ej. el intercambio cíclico I-device entre dos instancias de PLCSIM.)

## Autor
(Nombre) — Ingeniero mecatrónico. (LinkedIn) · (correo)
```

## Plantilla: .gitignore

```gitignore
# Carpeta de trabajo del proyecto TIA abierto (se publica solo el .zap21 en tia/)
/proyecto-tia/

# Temporales de Windows y de Office
Thumbs.db
desktop.ini
~$*
*.tmp
*.bak

# Configuraciones locales que pueden contener rutas, usuarios o secretos
*.local.json
.env

# Videos pesados: súbelos a YouTube o similar y enlázalos
*.mp4
*.mkv
```

Lo que **nunca** va al repositorio, aunque `.gitignore` no lo atrape: archivos de licencias del Automation License Manager, instaladores de Siemens, GSDML o librerías de terceros sin permiso de redistribución, proyectos o datos de clientes y contraseñas. Antes del primer `git push`, revisa la lista con `git status`. Si el VCI crea archivos auxiliares en `src/plc`, revísalos también antes de decidir si se versionan.

## Commits que se leen bien

| Mal | Bien |
|---|---|
| `cambios` | `FB_Cylinder: agrega tiempo máximo de bajada (T07)` |
| `update` | `docs/pruebas: T03-T05 ejecutados, T04 no pasa` |
| `fix` | `FB_Station: reset solo con causa eliminada (corrige T10)` |

Un commit por cambio lógico; el mensaje dice qué y por qué. Después de cada exportación desde el VCI, `git diff` te muestra exactamente qué redes cambiaron: esa es la ventaja de tener texto.

## Ejemplo en PLCSIM

**Grabar el video demo con PLCSIM y la HMI simulada.**

1. Prepara: recupera el proyecto desde `tia/`, compila, inicia la simulación de WinCC Unified y después PLCSIM (L17; si simulas también `PLC_Supervisor`, usa el orden de L22). Cierra ventanas que no van en el video.
2. Abre una SIM table con los sensores y una secuencia de PLCSIM que alimente botellas (L14).
3. Graba la pantalla siguiendo el guion de abajo. Ensaya una vez sin grabar.
4. Revisa que se vea el estado de `FB_Station` (HMI o tabla de observación) y que las alarmas se lean.

**Resultado esperado**: un video de 3 a 5 minutos que muestre el ciclo normal, una falla, la alarma, el reset y la recuperación.

### Plantilla: guion del video demo (4 min)

| Tiempo | Qué se ve | Qué dices |
|---|---|---|
| 0:00-0:20 | README en GitHub | "Estación de llenado y tapado en TIA Portal V21 con S7-1500 y WinCC Unified. Todo probado en simulación." |
| 0:20-0:50 | Diagrama de arquitectura | Bloques, objetos estándar y red PROFINET con I-device |
| 0:50-1:50 | HMI + PLCSIM: ciclo normal de 2-3 botellas | Estados de la secuencia y conteo |
| 1:50-2:40 | Falla de atasco (T06) | Alarma con texto claro, salidas a estado seguro, reset que solo funciona sin la causa |
| 2:40-3:20 | Falla de la estación ET 200SP (T14) | Buffer de diagnóstico y reacción del programa |
| 3:20-3:45 | `git diff` de un `.s7dcl` | "El código se versiona como texto con SIMATIC SD" |
| 3:45-4:00 | Matriz de pruebas | "17 casos con evidencia; limitaciones documentadas" |

## Práctica

1. Repositorio `tia-estacion-llenado` creado con la estructura de arriba.
2. Workspace del VCI exportando a `src/plc` en SIMATIC SD; primer commit con todos los bloques y tipos.
3. README con la plataforma exacta y la advertencia de "probado solo en simulación".
4. `.zap21` en `tia/`, `.gitignore` revisado con `git status`.
5. `docs/manual-operador-hmi.md`: pantallas, modos y qué hacer ante cada alarma (usa el catálogo de L19).
6. Video subido y enlazado.

## Errores comunes

- **Subir solo el binario**: nadie lo lee sin TIA y sin tu versión.
- **Prometer de más en el README**: si no dice "probado en simulación", parece que la máquina existe.
- **Creer que SIMATIC SD exporta todo**: en V21 no exporta hardware, alarmas de PLC ni bloques protegidos (S67, S04).
- **Reimportar OB sin revisar su tipo**: se vuelven OB de ciclo (S67).
- **No anotar la versión exacta** de TIA, update y firmware.
- **Subir licencias, instaladores o material de clientes.**

## Checklist del reclutador (revisa tu repo con estos ojos)

| # | En menos de 5 minutos, ¿puede…? | Sí/No |
|---|---|---|
| 1 | …entender qué hace la máquina leyendo el README? | |
| 2 | …ver el video sin descargar nada? | |
| 3 | …leer un FB en el navegador (`src/plc`)? | |
| 4 | …ver cómo probaste (matriz con evidencia)? | |
| 5 | …saber qué versión de TIA necesita para abrirlo? | |
| 6 | …ver que distingues simulación de máquina real? | |

## Puntos clave

- SIMATIC SD en V21 exporta bloques LAD/FBD/SCL, DB y tipos a `.s7dcl` + `.s7res`; el hardware llega hasta V21.1.
- El VCI sincroniza con una carpeta; Git trabaja por fuera.
- El `.zap21` es el respaldo completo; el texto es para leer y versionar.
- README con plataforma exacta, cómo reproducir y "probado solo en simulación".
- Un video corto vale más que diez capturas.

## Quiz

1. ¿Qué archivos genera SIMATIC SD por bloque y qué contiene cada uno?
2. ¿Qué objetos de tu proyecto no puedes exportar con SIMATIC SD en V21?
3. ¿TIA Portal hace los commits de Git? Explica el papel del VCI.
4. ¿Qué pasa con el OB 86 si lo exportas e importas con SIMATIC SD?
5. Menciona tres cosas que nunca deben ir al repositorio.
6. ¿De qué componente depende la carpeta "Version control interface" y por qué tu instalación la tiene cubierta?

## Respuestas del quiz

<details>
<summary>Ver respuestas</summary>

1. `.s7dcl` con el código (pragmas, interfaz, redes) y `.s7res` con los comentarios multilingües en YAML; el `.s7res` solo aparece si hay comentarios multilingües (S67).
2. Configuración de hardware (llega en V21.1, no en tu V21), bloques protegidos, supervisiones y alarmas de PLC; además, las tablas de tags solo salen en XML por el VCI (S67, S68, S04).
3. No. El VCI sincroniza objetos del proyecto con archivos en una carpeta (workspace); TIA no interactúa con el programa de control de versiones. Tú haces `git add`, `commit` y `push` (S68).
4. Pierde su tipo: se importa como OB de ciclo con número automático. Hay que crear el OB del tipo correcto y pegar el código (S67).
5. Licencias, instaladores de Siemens, proyectos o datos de clientes, contraseñas, GSDML o librerías de terceros sin permiso (cualquiera tres).
6. De TIA Portal Openness: el VCI viene incluido con Openness (S68). La documentación de Openness da STEP 7 Professional como producto de ejemplo (S69) y Openness no tiene licencia propia (S63); solo debes tener la opción instalada y tu usuario en el grupo "Siemens TIA Openness" (S08).

</details>

## Para profundizar

- **Bee**: cap. 15, pág. 399 (archivo de documentación).
- **Hegamurl**: H15 "Archive and Retrieve Projects", 01:25 (archivar) y 04:10 (recuperar), grabado en V16.

## Estado de verificación

| Elemento | Estado |
|---|---|
| Qué exporta SIMATIC SD, `.s7dcl`/`.s7res`, restricciones (OB, IEC Check, protegidos, AT) | Verificado en V21 (S67) |
| Disponible para S7-1200 y S7-1500 (tu CPU 1511-1 PN); S7-1200 G2 en el título de la sección | Verificado en V21 (S67); sin requisito de firmware publicado en esa página |
| Hardware en SIMATIC SD | Solo V21.1 (S04) |
| VCI incluido con Openness; "Add new workspace"; formatos por objeto; TIA no interactúa con Git | Verificado en V21 (S68) |
| Ruta de menú del formato de exportación | La página V21 dice "Extras > Settings > Version Control Interface > Export formats" (S67) [ruta no verificada en V21 con interfaz en inglés] |
| Openness y VCI con STEP 7 Professional | Cubierto: S69 da STEP 7 Professional como ejemplo de producto; Openness sin licencia propia (S63). La presencia de la carpeta VCI en tu instalación se confirma en la práctica |
| Causa "falta la opción Openness" cuando no aparece la carpeta VCI | Inferencia a partir de S68 (VCI incluido con Openness) [no documentada como diagnóstico] |
| Extensión `.zap21` | [fuente única] O01 (Talk2Tia); confirma en tu instalación |
| Ejemplo de red LAD en `.s7dcl` | [fuente única] S63 (repositorio oficial de Siemens) |

## Fuentes

| ID | Autor u organización | Título | Enlace |
|---|---|---|---|
| S67 | Siemens AG | STEP 7 V21: Exporting and importing blocks in SIMATIC SD format (S7-1200, S7-1500, S7-1200 G2) | https://docs.tia.siemens.cloud/r/en-us/v21/creating-and-managing-blocks/exporting-and-importing-blocks-in-simatic-sd-format-s7-1200-s7-1500-s7-1200-g2/exporting-and-importing-blocks-in-simatic-sd-format-s7-1200-s7-1500-s7-1200-g2 |
| S68 | Siemens AG | TIA Portal V21: Using TIA Portal Version Control Interface (basics, overview of export formats, creating workspaces) | https://docs.tia.siemens.cloud/r/en-us/v21/using-tia-portal-version-control-interface/tia-portal-version-control-interface-basics · https://docs.tia.siemens.cloud/r/en-us/v21/using-tia-portal-version-control-interface/settings-for-the-version-control-interface/setting-the-export-format/overview-of-export-formats · https://docs.tia.siemens.cloud/r/en-us/v21/using-tia-portal-version-control-interface/creating-and-configuring-a-workspace/creating-workspaces |
| S69 | Siemens AG | TIA Portal Openness V21.1: Requirements for TIA Portal Openness; Installing TIA Portal Openness | https://docs.tia.siemens.cloud/r/en-us/v21.1/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/requirements-for-tia-portal-openness |
| S63 | Siemens AG | tia-portal-ai-extensions (GitHub), skill `simatic-sd` y `licensing-and-firewall` | https://github.com/siemens/tia-portal-ai-extensions |
| S08 | Siemens AG | Adding users to the "Siemens TIA Openness" user group | https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/basics/installation/adding-users-to-the-siemens-tia-openness-user-group |
| S01 | Siemens AG | What's new in V21 | https://docs.tia.siemens.cloud/r/en-us/v21/what-s-new-in-tia-portal/what-s-new-in-v21 |
| S04 | Siemens AG | Continuous access to new software: Siemens ends project upgrades in TIA Portal within the V21 line (V21.1) | https://press.siemens.com/global/en/node/7501 |
| S03 | Siemens AG | Liesmich TIA Portal Updates (V21) | https://docs.tia.siemens.cloud/r/de-de/v21-updates/liesmich-tia-portal-updates |
| O01 | InsideApp S.r.l. | Talk2Tia (catálogo de herramientas: archivo `.zap21`) | https://github.com/insideapp-srl/talk2tia |
| K03 | Hans Schrynemakers | Why Your TIA Portal Projects are Always A Mess | https://www.plcskilltree.com/blog/why-your-tia-portal-projects-are-always-a-mess |
| H15 | Hegamurl | TIA Portal: Archive and Retrieve Projects | https://www.youtube.com/watch?v=hNMcCgKdKe0 |
| B01 | Liam Bee (Packt) | PLC and HMI Development with Siemens TIA Portal | Libro del alumno (PDF local) |
