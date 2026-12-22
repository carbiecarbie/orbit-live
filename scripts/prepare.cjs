const fs = require("node:fs"),
  sharp = require("sharp"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { draw, sizes } = require("./icon.cjs");
async function main() {
  fs.mkdirSync("build", { recursive: true });
  const icons =
    "mic mic-off video video-off monitor monitor-up screen-share screen-share-off settings-2 settings audio-lines arrow-up-right arrow-left chevron-down chevron-right play pause square phone phone-off x minus maximize-2 minimize-2 pin pin-off history clock-3 wallet volume-2 volume-x key-round lock shield-check plus copy trash-2 rotate-ccw circle-help activity panels-top-left messages-square headphones sliders-horizontal scan-line circle-check circle-alert zap leaf send keyboard radio tower-control panel-right-close panel-right-open eye eye-off captions power refresh-cw".split(
      " ",
    );
  const symbols = icons
    .concat(["smartphone", "qr-code", "wifi", "laptop", "scan", "languages"])
    .map((id) => {
      let f = "node_modules/lucide-static/icons/" + id + ".svg";
      if (!fs.existsSync(f)) {
        console.log("No icon", id);
        return "";
      }
      return (
        '<symbol id="' +
        id +
        '" viewBox="0 0 24 24">' +
        fs
          .readFileSync(f, "utf8")
          .split(/<svg[^>]*>/)[1]
          .split("</svg>")[0] +
        "</symbol>"
      );
    })
    .join("\n");
  fs.writeFileSync(
    "app/ui/icons.svg",
    '<svg xmlns="http://www.w3.org/2000/svg">' + symbols + "</svg>",
  );
  fs.copyFileSync(
    "node_modules/lucide-static/LICENSE",
    "app/LUCIDE-LICENSE.txt",
  );
  const ico = (await import("png-to-ico")).default;
  for (const [state, file] of [
    ["app", "build/icon.ico"],
    ["app", "app/ui/icon.ico"],
    ["idle", "app/ui/idle.ico"],
    ["live", "app/ui/live.ico"],
  ])
    fs.writeFileSync(
      file,
      await ico(
        await Promise.all(
          sizes.map((size) =>
            sharp(Buffer.from(draw(size, state)))
              .png()
              .toBuffer(),
          ),
        ),
      ),
    );
  fs.writeFileSync(
    "app/THIRD-PARTY.txt",
    ["openai", "ws", "zod", "undici"]
      .map(
        (name) =>
          name +
          "\n\n" +
          fs.readFileSync("node_modules/" + name + "/LICENSE", "utf8"),
      )
      .join("\n\n") +
      "\n\nqrcode-generator\n\n" +
      fs
        .readFileSync("LICENSE", "utf8")
        .replace(/^Copyright .*$/m, "Copyright (c) 2009 Kazuhiko Arase"),
  );
  execFileSync(
    path.join(
      process.env.WINDIR,
      "Microsoft.NET",
      "Framework64",
      "v4.0.30319",
      "csc.exe",
    ),
    [
      "/nologo",
      "/target:winexe",
      "/out:" + path.resolve("build/OrbitKey.exe"),
      "/win32icon:" + path.resolve("build/icon.ico"),
      path.resolve("scripts/Key.cs"),
    ],
    { stdio: "inherit" },
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
