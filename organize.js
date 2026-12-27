/**
 * File Organizer: sorts files in a folder into subfolders by extension.
 *
 * Preview:  node organize.js
 * Move:     node organize.js --move
 */
const fs = require("fs");
const path = require("path");

// Optional folder path from the command line; defaults to test-folder
const folderArg = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
const SOURCE_DIR = path.resolve(
  folderArg || path.join(__dirname, "test-folder"),
);

// Stop on a wrong path or a code project folder
const isProject = [".git", "package.json", "organize.js"].some((item) =>
  fs.existsSync(path.join(SOURCE_DIR, item)),
);

if ((folderArg && !fs.existsSync(SOURCE_DIR)) || isProject) {
  console.error(`Cannot organize this folder: ${SOURCE_DIR}`);
  process.exit(1);
}

const DRY_RUN = !process.argv.includes("--move"); // Safe by default
const SCAN_INTERVAL_MS = 3000;

const RULES = {
  Images: [".jpg", ".jpeg", ".png", ".gif", ".webp"],
  Documents: [".pdf", ".txt", ".doc", ".docx", ".xlsx", ".pptx", ".csv"],
  Music: [".mp3", ".wav"],
  Videos: [".mp4", ".mkv", ".mov"],
  Random: [".xyz"],
  Archives: [".zip", ".rar", ".7z"],
};

// Temporary files and partial downloads
const IGNORED_EXTENSIONS = [
  ".tmp",
  ".crdownload",
  ".part",
  ".partial",
  ".download",
];

const snapshots = new Map(); // File name -> size and modified time
const messages = new Map(); // File name -> last logged message

/** Logs a message only when it changes, to avoid repeated output. */
function log(name, message) {
  if (messages.get(name) === message) return;
  messages.set(name, message);
  console.log(`${name}: ${message}`);
}

function getCategory(ext) {
  const match = Object.keys(RULES).find((key) => RULES[key].includes(ext));
  return match || "Others";
}

/** Returns a path that does not overwrite an existing file. */
function getAvailablePath(dir, fileName) {
  const { name, ext } = path.parse(fileName);
  let candidate = path.join(dir, fileName);

  for (let i = 1; fs.existsSync(candidate); i++) {
    candidate = path.join(dir, `${name} (${i})${ext}`);
  }
  return candidate;
}

function shouldIgnore(entry) {
  const name = entry.name.toLowerCase();
  return (
    !entry.isFile() ||
    name.startsWith(".") ||
    name.startsWith("~$") || // Office lock files
    name === "desktop.ini" ||
    name === "thumbs.db" ||
    IGNORED_EXTENSIONS.includes(path.extname(name))
  );
}

function processFile(fileName) {
  const source = path.join(SOURCE_DIR, fileName);
  const { size, mtimeMs } = fs.statSync(source);
  const snapshot = `${size}:${mtimeMs}`;

  // Wait until the file is unchanged between two scans
  if (snapshots.get(fileName) !== snapshot) {
    snapshots.set(fileName, snapshot);
    return;
  }

  const category = getCategory(path.extname(fileName).toLowerCase());

  if (DRY_RUN) {
    log(fileName, `would move to ${category}`);
    return;
  }

  const targetDir = path.join(SOURCE_DIR, category);
  fs.mkdirSync(targetDir, { recursive: true });

  const destination = getAvailablePath(targetDir, fileName);
  fs.renameSync(source, destination);
  console.log(
    `Moved: ${fileName} -> ${path.relative(SOURCE_DIR, destination)}`,
  );

  snapshots.delete(fileName);
  messages.delete(fileName);
}

function scan() {
  try {
    fs.mkdirSync(SOURCE_DIR, { recursive: true }); // Recreate if deleted
    const entries = fs.readdirSync(SOURCE_DIR, { withFileTypes: true });
    const present = new Set(entries.map((entry) => entry.name));

    // Forget files that no longer exist
    for (const name of [...snapshots.keys()]) {
      if (!present.has(name)) {
        snapshots.delete(name);
        messages.delete(name);
      }
    }

    for (const entry of entries) {
      if (shouldIgnore(entry)) continue;
      try {
        processFile(entry.name);
      } catch (error) {
        log(entry.name, `failed, will retry (${error.code || error.message})`);
      }
    }
  } catch (error) {
    console.error(`Scan failed: ${error.message}`);
  }
}

console.log(
  `Watching ${path.basename(SOURCE_DIR)} (${DRY_RUN ? "preview" : "move"} mode). Press Ctrl+C to stop.`,
);
scan();
setInterval(scan, SCAN_INTERVAL_MS);
