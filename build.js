const { copyFile, mkdir, writeFile } = require("node:fs/promises");
const { join } = require("node:path");
const { readMuseumPage } = require("./server.js");

async function build() {
  const output = join(__dirname, "dist");
  await mkdir(output, { recursive: true });
  await Promise.all([
    writeFile(join(output, "index.html"), await readMuseumPage()),
    ...["musee.css", "musee.js"].map((file) => copyFile(join(__dirname, file), join(output, file)))
  ]);
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
