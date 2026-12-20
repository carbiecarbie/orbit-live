const fs = require("node:fs");
for (const mode of ["accelerated", "software"]) {
  const { metrics, report, gpu } = JSON.parse(
    fs.readFileSync(".test-output/" + mode + ".json"),
  );
  console.log(mode, "GPU video feature", gpu.video_encode);
  for (const phase of [...new Set(metrics.map((x) => x.phase))]) {
    const rows = metrics.filter((x) => x.phase === phase).slice(1);
    if (!rows.length) continue;
    const avg = (key) => rows.reduce((acc, x) => acc + x[key], 0) / rows.length;
    const sample = report.find((x) => x.name === phase);
    console.log(
      phase,
      avg("cpu").toFixed(3) + "%",
      (avg("rss") / 1024).toFixed(0) + " MiB",
      sample?.frames ?? 0,
      "frames",
      rows.length,
      "samples",
    );
  }
}
