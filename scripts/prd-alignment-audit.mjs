import fs from "node:fs/promises";
import path from "node:path";

const repoRoot = process.cwd();
const scanRoots = ["docs", "frontend/src", "backend/src"];
const includeExtensions = new Set([".js", ".mjs", ".vue", ".md"]);
const acceptanceDocs = [
  "docs/SYSTEM_MANAGEMENT_ACCEPTANCE.md",
  "docs/MASTER_DATA_ACCEPTANCE.md",
  "docs/BUSINESS_OPERATIONS_ACCEPTANCE.md",
  "docs/WAREHOUSE_MANAGEMENT_ACCEPTANCE.md",
  "docs/REPORT_CENTER_ACCEPTANCE.md",
];

const patterns = [
  {
    name: "Mock preview backend return",
    regex: /mock-preview/i,
    hint: "打印链路仍在返回 mock 预览地址，优先改成真实预览对象。",
  },
  {
    name: "Legacy fake frontend copy",
    regex: /(Create User|Edit User|11 digits|SuperAdmin,Operator)/,
    hint: "旧演示组件仍保留英文原型文案，建议清理或正式接入。",
  },
  {
    name: "Half-finished marker",
    regex: /\bTODO\b|待实现|半成品|假数据/,
    hint: "发现待实现或假数据标记，需要和 PRD 验收状态交叉核对。",
  },
];

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const nextPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist") continue;
      files.push(...(await walk(nextPath)));
      continue;
    }
    if (includeExtensions.has(path.extname(entry.name))) {
      files.push(nextPath);
    }
  }
  return files;
}

function relative(filePath) {
  return path.relative(repoRoot, filePath).replaceAll("\\", "/");
}

async function collectFindings() {
  const files = [];
  for (const root of scanRoots) {
    const fullRoot = path.join(repoRoot, root);
    try {
      files.push(...(await walk(fullRoot)));
    } catch {
      // Ignore missing roots.
    }
  }

  const findings = [];
  for (const file of files) {
    const content = await fs.readFile(file, "utf8");
    const lines = content.split(/\r?\n/);
    lines.forEach((line, index) => {
      for (const pattern of patterns) {
        if (!pattern.regex.test(line)) continue;
        findings.push({
          type: pattern.name,
          file: relative(file),
          line: index + 1,
          excerpt: line.trim(),
          hint: pattern.hint,
        });
      }
    });
  }
  return findings;
}

async function main() {
  const findings = await collectFindings();
  const now = new Date().toISOString();

  console.log("# PRD Alignment Audit");
  console.log();
  console.log(`生成时间: ${now}`);
  console.log();
  console.log("## 基线文档");
  for (const file of acceptanceDocs) {
    console.log(`- ${file}`);
  }
  console.log(`- docs/PRD_PAGE_LAYOUT_INTERACTION_SPEC.md`);
  console.log();

  console.log("## 代码残留扫描");
  if (!findings.length) {
    console.log("- 未发现命中的 mock / stub / legacy 线索。");
    return;
  }

  const grouped = new Map();
  for (const finding of findings) {
    if (!grouped.has(finding.type)) grouped.set(finding.type, []);
    grouped.get(finding.type).push(finding);
  }

  for (const [type, items] of grouped) {
    console.log(`### ${type}`);
    for (const item of items.slice(0, 20)) {
      console.log(`- ${item.file}:${item.line}`);
      console.log(`  片段: ${item.excerpt}`);
      console.log(`  建议: ${item.hint}`);
    }
    if (items.length > 20) {
      console.log(`- 其余 ${items.length - 20} 条请继续按同类问题收口。`);
    }
    console.log();
  }

  console.log("## 建议执行顺序");
  console.log("1. 先修复 active page 正在使用的 mock / fake backend 链路。");
  console.log("2. 再清理未接主流程但仍可能误导开发的 legacy fake frontend。");
  console.log("3. 每完成一轮后，同步更新 docs/PRD_ALIGNMENT_EXECUTION_BOARD.md。");
}

main().catch((error) => {
  console.error("[prd-alignment-audit] failed");
  console.error(error);
  process.exitCode = 1;
});
