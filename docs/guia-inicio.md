# DiverOS — Guía de inicio rápido

DiverOS es un sistema operativo minimalista diseñado para correr íntegramente en la terminal. Su interfaz principal, DiverTUI, está construida sobre el motor de renderizado @opentui/react y ofrece una experiencia completamente basada en texto.

## Requisitos del sistema

- CPU: x86_64 o ARM64 (Apple Silicon compatible)
- RAM: mínimo 512 MB, recomendado 2 GB
- Almacenamiento: 1 GB libre para la instalación base
- Terminal: cualquier emulador compatible con ANSI escape codes (iTerm2, Alacritty, Kitty, tmux)
- Runtime: Bun >= 1.0 o Node.js >= 20

## Instalación

La instalación de DiverOS se realiza mediante el instalador oficial:

```bash
curl -fsSL https://install.diveros.dev | bash
```

El instalador detecta automáticamente la arquitectura del sistema, descarga los binarios necesarios y configura el entorno de ejecución.

Para verificar la instalación:

```bash
diver --version
# DiverOS 1.4.2 (runtime: bun 1.3.10)
```

## Primer arranque

Al ejecutar DiverTUI por primera vez aparece el menú principal con dos opciones:

- **Ingest documents**: carga y procesa documentos en la base de conocimiento local
- **Open Chat**: abre el asistente conversacional conectado a la base de conocimiento

Navega con las teclas de flecha o `j`/`k` (estilo Vim). Pulsa `Enter` para seleccionar y `q` para salir.

## Estructura de directorios

```
~/.diveros/
├── config.toml       # configuración principal
├── chroma/           # base de datos vectorial local
├── docs/             # documentos ingestados por el usuario
└── logs/             # registros de ejecución
```

## Actualización

DiverOS se actualiza con un solo comando:

```bash
diver update
```

El sistema descarga la nueva versión, migra la configuración y reinicia el proceso automáticamente sin perder el estado del chat ni la base de conocimiento.
