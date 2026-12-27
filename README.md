# File Organizer

A dependency-free Node.js script that automatically sorts files into folders by type.

## Features

- Preview mode by default
- Works with `test-folder` or any folder you choose
- Keeps existing files by adding a number to duplicate names
- Skips hidden, temporary and partial download files

## Requirements

- Node.js

## Usage

```bash
node organize.js                          # preview test-folder
node organize.js --move                   # organize test-folder
node organize.js "path/to/folder"         # preview a custom folder
node organize.js "path/to/folder" --move  # organize a custom folder
```

Press `Ctrl+C` to stop.

## Categories

Images, Documents, Music, Videos, Archives, Random and Others.
