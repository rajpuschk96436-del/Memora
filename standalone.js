import { readFile, writeFile } from "node:fs/promises";
const page = await readFile("dist/index.html", "utf8");
const script = /<script[^>]+src="\.\/([^"]+)"[^>]*><\/script>/;
const style = /<link[^>]+href="\.\/([^"]+\.css)"[^>]*>/;
const code = await readFile("dist/" + page.match(script)[1], "utf8");
const css = await readFile("dist/" + page.match(style)[1], "utf8");
const html = page
  .replace(script, "")
  .replace(style, () => "<style>" + css + "</style>")
  .replace(
    "</body>",
    () =>
      '<script type="module">' +
      code.replace(/<\/script/gi, "<\\/script") +
      "</script></body>",
  );
await writeFile("dist/Memora.html", html);
