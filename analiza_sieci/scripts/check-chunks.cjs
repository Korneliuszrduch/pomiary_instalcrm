const fs = require("fs");
const path = "dist/assets";
const files = fs.readdirSync(path);
const leads = files.find((x) => x.startsWith("LeadsPage") && x.endsWith(".js"));
const index = files.find((x) => x.startsWith("index") && x.endsWith(".js"));
const recharts = files.find((x) => x.startsWith("recharts") && x.endsWith(".js"));
const s = fs.readFileSync(path + "/" + leads, "utf8");
console.log("leads", leads, s.length);
console.log("recharts file", recharts);
console.log("leads includes 'recharts-':", s.includes("recharts-"));
console.log("leads dynamic import recharts asset:", /import\([^)]*recharts/.test(s));
const i = s.indexOf("recharts");
console.log("first recharts context:", i >= 0 ? s.slice(Math.max(0, i - 50), i + 50) : "(none)");
console.log(
  "js sizes:\n" +
    files
      .filter((f) => f.endsWith(".js"))
      .map((f) => f + "\t" + fs.statSync(path + "/" + f).size)
      .join("\n")
);
