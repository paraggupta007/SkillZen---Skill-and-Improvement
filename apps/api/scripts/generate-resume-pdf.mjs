// Generates Parag Gupta's ATS-friendly one-page resume PDF.
// Usage (from the repository root, after `npm ci`):
//   node apps/api/scripts/generate-resume-pdf.mjs [output.pdf]
// Default output: docs/Parag_Gupta_Resume_ATS.pdf
// Fonts: Carlito (metric-compatible with Calibri, SIL OFL). If FONTS_DIR does not contain the
// four Carlito TTFs, the script downloads them once from google/fonts with `gh api`.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import PDFDocument from "pdfkit";

const OUT = resolve(process.argv[2] || "docs/Parag_Gupta_Resume_ATS.pdf");
const FONT_DIR = process.env.FONTS_DIR || "/tmp/pdfwork/fonts";
const FONT_FILES = [
  "Carlito-Regular.ttf",
  "Carlito-Bold.ttf",
  "Carlito-Italic.ttf",
  "Carlito-BoldItalic.ttf",
  "OFL.txt",
];
if (!FONT_FILES.every((f) => existsSync(join(FONT_DIR, f)))) {
  mkdirSync(FONT_DIR, { recursive: true });
  for (const f of FONT_FILES) {
    const data = execFileSync(
      "gh",
      [
        "api",
        `repos/google/fonts/contents/ofl/carlito/${f}`,
        "-H",
        "Accept: application/vnd.github.raw",
      ],
      { maxBuffer: 16 * 1024 * 1024 },
    );
    writeFileSync(join(FONT_DIR, f), data);
  }
}
mkdirSync(dirname(OUT), { recursive: true });

const PAGE_W = 612;
const PAGE_H = 792;
const LEFT = 36;
const RIGHT = PAGE_W - 36;
const WIDTH = RIGHT - LEFT;
const TOP = 28;
const MAX_Y = PAGE_H - 30;

const NAVY = "#1F3864";
const BODY = "#1A1A1A";
const MUTED = "#3B3B3B";
const LINK = "#0B4FC4";
const DARK = "#0F172A";

const LINKS = {
  email: "mailto:paragpggupta@gmail.com",
  phone: "tel:+919557758581",
  linkedin: "https://www.linkedin.com/in/parag-gupta-modinagar/",
  github: "https://github.com/paraggupta007",
  leetcode: "https://leetcode.com/u/paraggupta007/",
  code360: "https://www.naukri.com/code360/profile/paraggupta",
  skillzenLive: "https://skill-zen-skill-and-improvement-vnj.vercel.app/",
  skillzenRepo:
    "https://github.com/paraggupta007/SkillZen---Skill-and-Improvement",
  ragRepo: "https://github.com/paraggupta007/rag-assistant",
  expenseRepo: "https://github.com/paraggupta007/expense-reimbursement",
  certIitm:
    "https://digitalskills.iitmpravartak.org.in/verify/cert/DSA107123_445",
  certPhase1: "https://certificate.codingninjas.com/view/bde47e1e87ff1611",
  certWebGenAi: "https://certificate.codingninjas.com/view/bde6e939997e4f7c",
};

const doc = new PDFDocument({
  size: "LETTER",
  margins: { top: TOP, bottom: 30, left: LEFT, right: 36 },
  tagged: true,
  lang: "en-US",
  displayTitle: true,
  info: {
    Title: "Parag Gupta - Resume",
    Author: "Parag Gupta",
    Subject: "Resume: Entry-Level Software Engineer / Full-Stack Developer",
    Keywords:
      "Parag Gupta, Software Engineer, Full-Stack Developer, Java, JavaScript, TypeScript, React, Next.js, Node.js, Express, Spring Boot, PostgreSQL, Drizzle ORM, REST API, Gemini AI, RAG, Git, GitHub",
    Creator: "Parag Gupta",
  },
  autoFirstPage: true,
});
doc.registerFont("Regular", `${FONT_DIR}/Carlito-Regular.ttf`);
doc.registerFont("Bold", `${FONT_DIR}/Carlito-Bold.ttf`);
doc.registerFont("Italic", `${FONT_DIR}/Carlito-Italic.ttf`);
doc.registerFont("BoldItalic", `${FONT_DIR}/Carlito-BoldItalic.ttf`);

const chunks = [];
let pages = 1;
doc.on("pageAdded", () => {
  pages += 1;
});
doc.on("data", (c) => chunks.push(c));
doc.on("end", () => {
  writeFileSync(OUT, Buffer.concat(chunks));
  console.log(
    "WROTE",
    OUT,
    "pages=",
    pages,
    "finalY=",
    y.toFixed(2),
    "MAX_Y=",
    MAX_Y,
  );
  if (warnings.length) {
    console.error(
      "Layout warnings (fix before using the PDF):\n" + warnings.join("\n"),
    );
    process.exitCode = 1;
  }
});

let y = TOP;
const warnings = [];
const allBullets = [];

const root = doc.struct("Document");
doc.addStructure(root);

const widthOf = (text, font = "Regular", size = 9.5) => {
  doc.font(font).fontSize(size);
  return doc.widthOfString(text);
};

function run(
  x,
  top,
  text,
  { font = "Regular", size = 9.5, color = BODY, link = null } = {},
) {
  doc.font(font).fontSize(size).fillColor(color);
  doc.text(text, x, top, { lineBreak: false });
  const w = doc.widthOfString(text);
  if (link) doc.link(x, top + 0.5, w, size * 1.06, link);
  return w;
}

function runs(x, top, parts, defaultSize = 9.5) {
  let cx = x;
  for (const p of parts) {
    cx += run(cx, top, p.text, {
      font: p.font || "Regular",
      size: p.size || defaultSize,
      color: p.color || BODY,
      link: p.link || null,
    });
  }
  return cx - x;
}

function extent(parts, defaultSize = 9.5) {
  return parts.reduce(
    (sum, p) =>
      sum + widthOf(p.text, p.font || "Regular", p.size || defaultSize),
    0,
  );
}

function centeredRuns(top, parts, defaultSize = 9.5) {
  const total = extent(parts, defaultSize);
  if (total > WIDTH + 0.5)
    warnings.push(
      `CENTered too wide (${total.toFixed(1)}): ${parts.map((p) => p.text).join("")}`,
    );
  runs(LEFT + Math.max(0, (WIDTH - total) / 2), top, parts, defaultSize);
  return total;
}

function addElement(tag, drawFn, parent = root) {
  const el = doc.struct(tag, [drawFn]);
  parent.add(el);
  return el;
}

function sectionHeading(title) {
  y += 2.4;
  const top = y;
  addElement("H2", () => {
    doc.font("Bold").fontSize(10.4).fillColor(NAVY);
    doc.text(title, LEFT, top, { lineBreak: false, characterSpacing: 0.2 });
  });
  const ruleY = top + 11.8;
  doc.save();
  doc.markContent("Artifact", { type: "Layout" });
  doc
    .moveTo(LEFT, ruleY)
    .lineTo(RIGHT, ruleY)
    .lineWidth(0.7)
    .strokeColor(NAVY)
    .stroke();
  doc.endMarkedContent();
  doc.restore();
  y = ruleY + 3.2;
}

function paragraph(
  text,
  { size = 9.3, lineGap = 0.9, color = BODY, font = "Regular", gap = 0 } = {},
) {
  const top = y;
  doc.font(font).fontSize(size);
  const h = doc.heightOfString(text, { width: WIDTH, lineGap });
  addElement("P", () => {
    doc.font(font).fontSize(size).fillColor(color);
    doc.text(text, LEFT, top, { width: WIDTH, lineGap });
  });
  y = top + h + gap;
  return h;
}

function bullet(text, { size = 9.25, lineGap = 0.7, gap = 0.35 } = {}) {
  const x = LEFT;
  const bodyX = x + 16;
  const bodyW = WIDTH - 16;
  doc.font("Regular").fontSize(size);
  const h = doc.heightOfString(text, { width: bodyW, lineGap });
  const top = y;
  const li = doc.struct("LI");
  li.add(
    doc.struct("Lbl", [
      () => {
        doc.font("Regular").fontSize(size).fillColor(BODY);
        doc.text("•", x + 5, top, { lineBreak: false });
      },
    ]),
  );
  li.add(
    doc.struct("LBody", [
      () => {
        doc.font("Regular").fontSize(size).fillColor(BODY);
        doc.text(text, bodyX, top, { width: bodyW, lineGap });
      },
    ]),
  );
  li.end();
  const l = doc.struct("L");
  l.add(li);
  l.end();
  root.add(l);
  y = top + h + gap;
  allBullets.push({
    text,
    w: widthOf(text, "Regular", size),
    bodyW,
    h,
    lines: Math.round(h / (size * 1.2 + lineGap)),
  });
  return h;
}

function bulletRuns(parts, { size = 9.2, gap = 0.55 } = {}) {
  const x = LEFT;
  const bodyX = x + 16;
  const bodyW = WIDTH - 16;
  const total = extent(parts, size);
  if (total > bodyW + 0.5)
    warnings.push(
      `BULLET RUNS too wide (${total.toFixed(1)}/${bodyW}): ${parts.map((p) => p.text).join("")}`,
    );
  const top = y;
  const li = doc.struct("LI");
  li.add(
    doc.struct("Lbl", [
      () => {
        doc.font("Regular").fontSize(size).fillColor(BODY);
        doc.text("•", x + 5, top, { lineBreak: false });
      },
    ]),
  );
  li.add(
    doc.struct("LBody", [
      () => {
        runs(bodyX, top, parts, size);
      },
    ]),
  );
  li.end();
  const l = doc.struct("L");
  l.add(li);
  l.end();
  root.add(l);
  y = top + size * 1.18 + gap;
}

function titleWithMeta(title, meta) {
  const top = y;
  addElement("H3", () => {
    runs(
      LEFT,
      top,
      [{ text: title, font: "Bold", color: DARK, size: 9.7 }],
      9.7,
    );
    if (meta) {
      const mw = widthOf(meta, "Regular", 8.8);
      doc.font("Regular").fontSize(8.8).fillColor(MUTED);
      doc.text(meta, RIGHT - mw, top + 0.4, { lineBreak: false });
    }
  });
  y = top + 11.2;
}

function stack(text) {
  paragraph(text, { size: 8.7, font: "Italic", color: MUTED, gap: 0.45 });
}

function linkRow(parts) {
  const total = extent(parts, 9.0);
  if (total > WIDTH + 0.5)
    warnings.push(
      `LINK ROW too wide (${total.toFixed(1)}): ${parts.map((p) => p.text).join("")}`,
    );
  const top = y;
  addElement("P", () => {
    runs(LEFT, top, parts, 9.0);
  });
  y = top + 10.35;
}

// ============================== HEADER ==============================
{
  const top = y;
  addElement("H1", () => {
    doc.font("Bold").fontSize(21).fillColor(NAVY);
    doc.text("PARAG GUPTA", LEFT, top, {
      width: WIDTH,
      align: "center",
      characterSpacing: 0.7,
      lineBreak: false,
    });
  });
  y = top + 25.0;
}
{
  const top = y;
  addElement("P", () => {
    doc.font("Bold").fontSize(10.1).fillColor(NAVY);
    doc.text(
      "Entry-Level Software Engineer  |  Full-Stack Developer",
      LEFT,
      top,
      { width: WIDTH, align: "center", lineBreak: false },
    );
  });
  y = top + 13.2;
}
{
  const top = y;
  addElement("P", () =>
    centeredRuns(
      top,
      [
        { text: "Modinagar, Uttar Pradesh, India", color: BODY, size: 8.9 },
        { text: "  |  ", color: MUTED, size: 8.9 },
        { text: "+91 9557758581", color: BODY, size: 8.9, link: LINKS.phone },
        { text: "  |  ", color: MUTED, size: 8.9 },
        {
          text: "paragpggupta@gmail.com",
          color: LINK,
          size: 8.9,
          link: LINKS.email,
        },
      ],
      8.9,
    ),
  );
  y = top + 11.0;
}
{
  const top = y;
  addElement("P", () =>
    centeredRuns(
      top,
      [
        { text: "LinkedIn: ", font: "Bold", color: BODY, size: 8.9 },
        {
          text: "linkedin.com/in/parag-gupta-modinagar",
          color: LINK,
          size: 8.9,
          link: LINKS.linkedin,
        },
        { text: "  |  GitHub: ", font: "Bold", color: BODY, size: 8.9 },
        {
          text: "github.com/paraggupta007",
          color: LINK,
          size: 8.9,
          link: LINKS.github,
        },
        { text: "  |  LeetCode: ", font: "Bold", color: BODY, size: 8.9 },
        {
          text: "leetcode.com/u/paraggupta007",
          color: LINK,
          size: 8.9,
          link: LINKS.leetcode,
        },
      ],
      8.9,
    ),
  );
  y = top + 11.0;
}
{
  const top = y;
  addElement("P", () =>
    centeredRuns(
      top,
      [
        {
          text: "Coding Ninjas (Code360): ",
          font: "Bold",
          color: BODY,
          size: 8.9,
        },
        {
          text: "naukri.com/code360/profile/paraggupta",
          color: LINK,
          size: 8.9,
          link: LINKS.code360,
        },
      ],
      8.9,
    ),
  );
  y = top + 11.0;
}

// ============================== SUMMARY ==============================
sectionHeading("PROFESSIONAL SUMMARY");
paragraph(
  "Computer Science undergraduate (B.Tech, 2027) seeking an entry-level Software Engineer / Full-Stack Developer role. Hands-on experience building full-stack and AI-powered web applications, including a personalized AI mock interview platform and a mental-health support chatbot, with React, TypeScript, Node.js, Express, PostgreSQL and Java/Spring Boot. Strong foundation in Data Structures & Algorithms (Java), REST APIs, responsive UI design and analytical problem-solving. Core skills: JavaScript, TypeScript, React, Node.js, Express, Java, PostgreSQL, HTML5/CSS3.",
  { size: 9.2, lineGap: 0.72 },
);

// ============================== SKILLS ==============================
sectionHeading("TECHNICAL SKILLS");
{
  const rows = [
    [
      "Languages",
      "Java, JavaScript, TypeScript, SQL, C, Python (basic), HTML5, CSS3",
    ],
    [
      "Frontend",
      "React, Next.js, React Router, TanStack Query, Zustand, Tailwind CSS, Bootstrap, Responsive UI",
    ],
    [
      "Backend",
      "Node.js, Express, REST APIs, Spring Boot, Spring Security, JWT Authentication, Server-Sent Events (SSE)",
    ],
    ["Databases", "PostgreSQL, Drizzle ORM, Neon, H2"],
    [
      "AI / GenAI",
      "Gemini AI, Groq, OpenRouter, Retrieval-Augmented Generation (RAG), Prompt Engineering",
    ],
    [
      "Tools & DevOps",
      "Git, GitHub, GitHub Actions (CI), Vercel, Vitest, Maven, ESLint, Prettier, Swagger/OpenAPI",
    ],
    [
      "Core CS",
      "Data Structures & Algorithms (Java), OOP, DBMS, Operating Systems, Computer Networks",
    ],
    [
      "Soft Skills",
      "Team collaboration, analytical problem-solving, time management, written communication",
    ],
  ];
  for (const [label, value] of rows) {
    const parts = [
      { text: `${label}: `, font: "Bold", color: DARK, size: 9.2 },
      { text: value, size: 9.2, color: BODY },
    ];
    const total = extent(parts, 9.2);
    if (total > WIDTH + 0.5)
      warnings.push(`SKILL ROW too wide (${total.toFixed(1)}): ${label}`);
    const top = y;
    addElement("P", () => {
      runs(LEFT, top, parts, 9.2);
    });
    y = top + 10.15;
  }
  y += 0.3;
}

// ============================== EDUCATION ==============================
sectionHeading("EDUCATION");
{
  const top = y;
  addElement("P", () =>
    runs(
      LEFT,
      top,
      [
        {
          text: "B.Tech in Computer Science & Engineering",
          font: "Bold",
          color: DARK,
          size: 9.3,
        },
        {
          text: " — GL Bajaj Group of Institutions, Mathura  |  2023 – 2027  |  76.3% (till 6th semester)",
          size: 9.3,
        },
      ],
      9.3,
    ),
  );
  y = top + 11.1;
  y += 0.4;
  paragraph(
    "Coursework: Data Structures & Algorithms, OOP, DBMS, Operating Systems, Computer Networks, Web Development.",
    { size: 8.9, color: MUTED },
  );
  y += 1.4;
  const top2 = y;
  addElement("P", () =>
    runs(
      LEFT,
      top2,
      [
        { text: "Class XII, CBSE", font: "Bold", color: DARK, size: 9.3 },
        {
          text: " — TRM Public School, Modinagar  |  2023  |  87.8%",
          size: 9.3,
        },
      ],
      9.3,
    ),
  );
  y = top2 + 11.1;
  y += 0.4;
  const top3 = y;
  addElement("P", () =>
    runs(
      LEFT,
      top3,
      [
        { text: "Class X, CBSE", font: "Bold", color: DARK, size: 9.3 },
        { text: " — TRM Public School, Modinagar  |  2021  |  85%", size: 9.3 },
      ],
      9.3,
    ),
  );
  y = top3 + 11.1;
}

// ============================== INTERNSHIPS & TRAINING ==============================
sectionHeading("INTERNSHIPS & TRAINING");
{
  const top = y;
  addElement("P", () =>
    runs(
      LEFT,
      top,
      [
        {
          text: "Coding Ninjas – IITM Pravartak",
          font: "Bold",
          color: DARK,
          size: 9.6,
        },
        { text: "  |  Student Trainee  |  Mar 2025 – Dec 2026", size: 9.6 },
      ],
      9.6,
    ),
  );
  y = top + 11.0;
  paragraph(
    "Full Stack Web Development with DSA (Blended Training & Internship)",
    { size: 8.9, font: "Italic", color: MUTED, gap: 1.0 },
  );
  bullet(
    "Gaining structured training in full-stack web development and Data Structures & Algorithms using Java.",
  );
  bullet(
    "Building practical projects to reinforce both frontend and backend engineering concepts.",
  );
  bullet(
    "Solved 325+ coding problems in Java on Code360 and earned Ace Coder, Code Crusader and Consistent Coder badges.",
  );
}

// ============================== PROJECTS ==============================
sectionHeading("PROJECTS");

titleWithMeta("SkillZen – AI Mock Interview Platform", "Ongoing");
stack(
  "React, TypeScript, Vite, Tailwind CSS, Node.js, Express, PostgreSQL, Drizzle ORM, Gemini AI, Groq, OpenRouter, Vercel",
);
linkRow([
  { text: "Live Demo: ", font: "Bold", color: MUTED },
  {
    text: "skill-zen-skill-and-improvement-vnj.vercel.app",
    color: LINK,
    link: LINKS.skillzenLive,
  },
  { text: "  |  GitHub: ", font: "Bold", color: MUTED },
  {
    text: "github.com/paraggupta007/SkillZen---Skill-and-Improvement",
    color: LINK,
    link: LINKS.skillzenRepo,
  },
]);
bullet(
  "Built an AI-powered mock interview platform that generates personalized questions from role, difficulty and job description.",
);
bullet(
  "Implemented JWT cookie authentication, streamed AI questions via SSE, per-answer evaluation and PDF reports.",
);
bullet(
  "Integrated resume PDF parsing, skill analysis, scored mock tests, voice transcription and rate limiting.",
);
y += 0.85;

titleWithMeta("Policy & Reimbursement RAG Assistant", null);
stack(
  "Java 21, Spring Boot 3, REST APIs, Retrieval-Augmented Generation (RAG), Maven",
);
linkRow([
  { text: "GitHub: ", font: "Bold", color: MUTED },
  {
    text: "github.com/paraggupta007/rag-assistant",
    color: LINK,
    link: LINKS.ragRepo,
  },
]);
bullet(
  "Built a Spring Boot AI assistant that answers employee policy questions using retrieval-augmented generation (RAG).",
);
bullet(
  "Implemented document chunking, hashed embeddings, hybrid vector + BM25 search, reranking and cited answers.",
);
y += 0.85;

titleWithMeta("Expense Reimbursement Platform", null);
stack(
  "Java, Spring Boot, Spring Security, REST APIs, Spring Data JPA, H2, Swagger/OpenAPI, Maven",
);
linkRow([
  { text: "GitHub: ", font: "Bold", color: MUTED },
  {
    text: "github.com/paraggupta007/expense-reimbursement",
    color: LINK,
    link: LINKS.expenseRepo,
  },
]);
bullet(
  "Built a backend service with 16 REST endpoints for expense claims, receipt uploads and manager approvals.",
);
bullet(
  "Implemented role-based access control, multi-currency conversion, audit logging and duplicate-request prevention.",
);
y += 0.85;

titleWithMeta("Nirvaan", "Ongoing");
stack("Web, AI Chatbot – mental health support platform for students");
bullet(
  "Developing an AI-powered chatbot that provides real-time psychological support in a stigma-free environment.",
);
bullet(
  "Integrating a counsellor-connect module linking students to mental health practitioners with privacy-first, accessible UI design.",
);
y += 0.85;

titleWithMeta("JustChill Music Player", null);
stack(
  "HTML, CSS, JavaScript – responsive web-based music player with full audio playback controls",
);
bullet(
  "Implemented play, pause, skip and volume controls with a clean, responsive cross-device UI; planned future ad-control enhancement.",
);

// ============================== CERTIFICATIONS & ACHIEVEMENTS ==============================
sectionHeading("CERTIFICATIONS & ACHIEVEMENTS");
bulletRuns(
  [
    {
      text: "Training and Internship Certification in Full Stack Web Development with Gen AI + DSA — ",
      size: 9.2,
    },
    { text: "IITM Pravartak", color: LINK, link: LINKS.certIitm, size: 9.2 },
  ],
  { size: 9.2 },
);
bulletRuns(
  [
    { text: "Phase 1 of TechVarsity — ", size: 9.2 },
    { text: "Coding Ninjas", color: LINK, link: LINKS.certPhase1, size: 9.2 },
  ],
  { size: 9.2 },
);
bulletRuns(
  [
    { text: "Web Development | Generative AI — ", size: 9.2 },
    { text: "Coding Ninjas", color: LINK, link: LINKS.certWebGenAi, size: 9.2 },
  ],
  { size: 9.2 },
);

// ============================== REPORT ==============================
if (y > MAX_Y) warnings.push(`OVERFLOW: final y ${y.toFixed(1)} > ${MAX_Y}`);
console.log(`final y: ${y.toFixed(2)} / ${MAX_Y}`);
for (const b of allBullets) {
  if (b.lines > 1)
    console.log(`MULTILINE (${b.w.toFixed(0)}/${b.bodyW}): ${b.text}`);
}
doc.end();
