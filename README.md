# File Organizer

A dependency-free Node.js script that sorts files into folders by extension.

## Features
- Preview mode by default
- Never overwrites existing files
- Skips hidden, temporary and partial download files

## Usage
```bash
node organize.js         # preview
node organize.js --move  # move files
```

## How it works
The script checks `test-folder` every 3 seconds and organizes its top-level files once they stop changing.