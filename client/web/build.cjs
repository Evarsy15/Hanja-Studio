const fs = require("node:fs");
const icons =
  "House,NotebookPen,ChevronDown,BookOpen,Bookmark,PenLine,Layers,History,Settings,Shuffle,ArrowRight,ArrowLeft,Check,X,ChevronRight,CalendarDays,Upload,Search,Undo2,Trash2,Eye,RotateCcw,ListChecks,Plus,Grid2X2,BookMarked,Download,Brush,Sun,ChevronLeft,Clock3,CheckCircle2,CircleCheck,SlidersHorizontal,Library,GraduationCap,SquarePen".split(
    ",",
  );
const js = require("esbuild").buildSync({
  stdin: {
    contents: `import { createIcons,${icons} } from "lucide"; window.drawIcons=()=>createIcons({icons:{${icons}}})`,
    resolveDir: __dirname,
  },
  bundle: true,
  write: false,
  minify: true,
}).outputFiles[0].text;
const read = (f) => fs.readFileSync(f, "utf8");
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync(
  "dist/index.html",
  `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:"><title>Hanja Studio</title><style>${read("style.css")}</style><body><aside></aside><main></main><dialog></dialog><script>${js}
const cards = ${JSON.stringify(require("./catalog.cjs")).replaceAll("<", "\\u003c")};
${["profile", "data", "landscape", "pen", "quizzes", "study", "cycle", "app"].map((x) => read(x + ".js")).join("\n;\n")}
</script><!-- ${read("node_modules/lucide/LICENSE").replaceAll("--", "—")} --></body></html>`,
);
