// Builds the static site in dist/ (GitHub Pages or any static host) from the hand-written pages in
// site/ plus the shared content in lib/. Every page is plain HTML with its text in the markup, so
// search engines and AI crawlers that do not run JavaScript read the full content.
//
// For every route it writes:
//   - an HTML page with its own title, description, canonical URL, Open Graph tags and JSON-LD
//   - a plain-text Markdown twin (/about.md, /solutions/3d-printing.md ...) for AI agents
// It also writes llms.txt (index of the Markdown twins), llms-full.txt (all of them in one file),
// 404.html, CNAME, robots.txt and sitemap.xml.
//
// The Markdown twins carry the same text as the pages. Nothing is shown to AI agents that people
// do not see, so this is not cloaking.
import { readFile, writeFile, mkdir, rm, cp } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { routes } from "../lib/routes.mjs";
import { services, softwareServices, aiServices, hardwareServices } from "../lib/services.mjs";
import { faqsForPath } from "../lib/faqs.mjs";
import { pages as textPages } from "../lib/pages.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const site = join(root, "site");
const dist = join(root, "dist");
const origin = (process.env.APP_ORIGIN || "https://www.ideastone.in").replace(/\/$/, "");
const indexing = process.env.PUBLIC_INDEXING === "true";
const formEndpoint = process.env.VITE_FORM_ENDPOINT || "";
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ldJson = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

const ORG_ID = origin + "/#organization";
const SITE_ID = origin + "/#website";
const logo = origin + "/assets/ideastone-logo.jpg";
const organization = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: "Ideastone Technologies",
  alternateName: "Ideastone",
  url: origin + "/",
  logo: { "@type": "ImageObject", url: logo, width: 1254, height: 1254 },
  image: logo,
  email: "info@ideastone.in",
  telephone: "+91-73396-76107",
  description:
    "Ideastone Technologies builds business software (ERP, CRM, custom software, web applications, process automation), AI solutions (AI-driven software, AI automation, AI-enabled apps, AI voice call automation) and hardware (custom firmware, POS terminals, thermal receipt printers, 3D printing) for businesses.",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    email: "info@ideastone.in",
    telephone: "+91-73396-76107",
    areaServed: "IN",
    availableLanguage: ["en"],
  },
  knowsAbout: services.map((s) => s.name),
  makesOffer: services.map((s) => ({
    "@type": "Offer",
    itemOffered: { "@type": "Service", name: s.name, url: origin + "/solutions/" + s.slug },
  })),
};
const website = {
  "@type": "WebSite",
  "@id": SITE_ID,
  url: origin + "/",
  name: "Ideastone Technologies",
  publisher: { "@id": ORG_ID },
  inLanguage: "en-IN",
};

function breadcrumb(path, title) {
  const items = [{ name: "Home", url: origin + "/" }];
  if (path.startsWith("/solutions/")) items.push({ name: "What we do", url: origin + "/solutions" });
  if (path.startsWith("/products/")) items.push({ name: "Our products", url: origin + "/products" });
  if (path !== "/") items.push({ name: title.split(" — ")[0], url: origin + path });
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

function structuredData(path, [title, description]) {
  const page = {
    "@type": path === "/contact" ? "ContactPage" : path === "/about" ? "AboutPage" : "WebPage",
    "@id": origin + path + "#webpage",
    url: origin + path,
    name: title,
    description,
    isPartOf: { "@id": SITE_ID },
    about: { "@id": ORG_ID },
    inLanguage: "en-IN",
  };
  const graph = [organization, website, page];
  if (path !== "/") graph.push(breadcrumb(path, title));
  const service = services.find((s) => "/solutions/" + s.slug === path);
  if (service)
    graph.push({
      "@type": "Service",
      "@id": origin + path + "#service",
      name: service.name,
      serviceType: service.name,
      description: service.summary + " " + service.result,
      provider: { "@id": ORG_ID },
      areaServed: { "@type": "Country", name: "India" },
      url: origin + path,
    });
  if (path === "/products/ideaerp" || path === "/products/crm")
    graph.push({
      "@type": "SoftwareApplication",
      name: path.endsWith("crm") ? "Ideastone CRM" : "IdeaERP",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description,
      publisher: { "@id": ORG_ID },
      url: origin + path,
    });
  const faqs = faqsForPath(path);
  if (faqs)
    graph.push({
      "@type": "FAQPage",
      "@id": origin + path + "#faq",
      mainEntity: faqs.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    });
  return { "@context": "https://schema.org", "@graph": graph };
}

// ---- Page bodies -------------------------------------------------------------------------

// Hand-written pages in site/, by route.
const sourcePages = {
  "/": "index.html",
  "/about": "about.html",
  "/solutions": "services.html",
  "/products": "products.html",
  "/industries": "industries.html",
  "/approach": "approach.html",
  "/contact": "contact.html",
};
const groups = [
  ["Business software", softwareServices],
  ["AI services", aiServices],
  ["Hardware and fabrication", hardwareServices],
];

// Header, footer and the closing call to action come from about.html, so generated pages match.
const about = await readFile(join(site, "about.html"), "utf8");
const [shellTop, shellRest] = about.split('<main id="main">');
const shellBottom = shellRest.slice(shellRest.indexOf("</main>"));
const cta = shellRest.slice(shellRest.indexOf('<section class="contact cta"'), shellRest.indexOf("</main>"));
const shell = (main) =>
  shellTop.replace(/ aria-current="page"/g, "") + '<main id="main">\n' + main + shellBottom;

const faqList = (faqs) =>
  `<div class="faq__list">${faqs
    .map(({ q, a }) => `<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`)
    .join("")}</div>`;
const faqSection = (faqs) => `
  <section class="faq" id="faq" aria-labelledby="faq-title">
    <div class="wrap faq__grid">
      <div class="faq__intro">
        <p class="meta mono">Frequently asked questions</p>
        <h2 class="h2" id="faq-title">Questions, answered.</h2>
        <div class="glslot glslot--flow" data-gl="ask" data-gl-track="[data-gl=ask]" aria-hidden="true"></div>
      </div>
      ${faqList(faqs)}
    </div>
  </section>
`;

function servicePage(s, group) {
  return (
    `
  <section class="industries" aria-labelledby="svc-title">
    <div class="wrap">
      <p class="meta mono">${escape(group)}</p>
      <h1 class="h2" id="svc-title">${escape(s.name)}</h1>
      <p class="industries__lede">${escape(s.summary)}</p>
      <div class="glslot" data-gl="diamond" data-gl-track="[data-gl=diamond]" aria-hidden="true"></div>
    </div>
  </section>
  <section class="approach" aria-labelledby="scope-title">
    <div class="approach__pin">
      <div class="wrap approach__grid">
        <div class="approach__intro">
          <p class="meta mono">The challenge</p>
          <h2 class="h2" id="scope-title">${escape(s.problem)}</h2>
          <p>${escape(s.result)}</p>
          <p class="meta mono">What we can discuss</p>
        </div>
        <div class="steps">
          <div class="steps__rail" aria-hidden="true"><span class="steps__fill"></span><span class="steps__mark"></span></div>
          <ol class="steps__list">
            ${s.scope.map((x, i) => `<li><span class="mono">0${i + 1}</span><h3>${escape(x)}</h3></li>`).join("")}
          </ol>
        </div>
      </div>
    </div>
  </section>
  <section class="prose">
    <div class="wrap">
      <p>Final scope, integrations, delivery, exclusions and support are agreed in your proposal.</p>
      ${s.enquiryHint ? `<h2>What to include in your enquiry</h2>\n      <p>${escape(s.enquiryHint)}</p>` : ""}
    </div>
  </section>
` +
    cta
      .replace('href="contact.html"', `href="contact.html?topic=${encodeURIComponent(s.name)}"`)
      .replace(">Discuss your project<", `>${escape(s.enquiryLabel || "Discuss your project")}<`)
  );
}

function textPage(rows) {
  const [[, title], [, lede], ...rest] = rows;
  return (
    `
  <section class="industries" aria-labelledby="page-title">
    <div class="wrap">
      <h1 class="h2" id="page-title">${escape(title)}</h1>
      <p class="industries__lede">${escape(lede)}</p>
    </div>
  </section>
  <section class="prose">
    <div class="wrap">
      ${rest.map(([tag, text]) => `<${tag}>${escape(text)}</${tag}>`).join("\n      ")}
    </div>
  </section>
` + cta
  );
}

// Every service, grouped, so each service page is one link from "What we do".
const allServices = `
  <section class="industries" aria-labelledby="all-services">
    <div class="wrap">
      <p class="meta mono">All services</p>
      ${groups
        .map(
          ([name, list], g) => `<h2 class="h3"${g ? "" : ' id="all-services"'}>${escape(name)}</h2>
      <ul class="ind-list">
        ${list
          .map(
            (s) =>
              `<li><a href="solutions/${s.slug}.html"><span class="mono">${String(services.indexOf(s) + 1).padStart(2, "0")}</span>${escape(s.name)}</a></li>`,
          )
          .join("\n        ")}
      </ul>`,
        )
        .join("\n      ")}
    </div>
  </section>
`;

// Relative links in site/ work when the folder is opened directly. On the live site every link is
// root-absolute and uses clean URLs (/about, not about.html).
const cleanPath = { "index.html": "/", "services.html": "/solutions" };
const absolute = (html) =>
  html.replace(
    /(href|src)="(?!https?:|#|mailto:|tel:|\/|data:)([^"#?]+)([#?][^"]*)?"/g,
    (_, attr, p, rest = "") =>
      `${attr}="${p.endsWith(".html") ? (cleanPath[p] ?? "/" + p.slice(0, -5)) : "/" + p}${rest}"`,
  );

const topics = ["General enquiry", "IdeaERP", "CRM", ...services.map((s) => s.name)];

async function body(path) {
  const service = services.find((s) => "/solutions/" + s.slug === path);
  if (service) return shell(servicePage(service, groups.find(([, l]) => l.includes(service))[0]));
  if (textPages[path]) return shell(textPage(textPages[path]));
  let html = await readFile(join(site, sourcePages[path]), "utf8");
  if (path === "/solutions") html = html.replace('<section class="contact cta"', allServices + '  <section class="contact cta"');
  if (path === "/contact")
    html = html
      .replace(/(<select name="topic">)[\s\S]*?(<\/select>)/, `$1${topics.map((t) => `<option>${escape(t)}</option>`).join("")}$2`)
      .replace('<form class="enquiry"', `<form class="enquiry" data-endpoint="${escape(formEndpoint)}" data-hints="${escape(JSON.stringify(Object.fromEntries(services.filter((s) => s.enquiryHint).map((s) => [s.name, s.enquiryHint]))))}"`);
  return html;
}

function render(path, meta, html) {
  const [title, description] = meta;
  const faqs = faqsForPath(path);
  if (faqs)
    html = html.includes('class="faq"')
      ? html.replace(/<div class="faq__list">[\s\S]*?<\/div>/, faqList(faqs))
      : html.replace('<section class="contact cta"', faqSection(faqs) + '  <section class="contact cta"');
  const url = origin + path;
  const head = [
    `<meta name="robots" content="${indexing ? "index,follow,max-snippet:-1,max-image-preview:large" : "noindex,nofollow"}"/>`,
    `<link rel="icon" type="image/svg+xml" href="/favicon.svg"/><link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png"/><link rel="icon" type="image/x-icon" href="/favicon.ico"/><link rel="apple-touch-icon" href="/favicon-96.png"/>`,
    `<link rel="canonical" href="${escape(url)}"/>`,
    `<link rel="alternate" type="text/markdown" title="Plain-text version" href="${origin}${mdFor(path)}"/>`,
    `<link rel="alternate" type="text/plain" title="LLM summary" href="${origin}/llms.txt"/>`,
    `<meta property="og:type" content="website"/>`,
    `<meta property="og:site_name" content="Ideastone Technologies"/>`,
    `<meta property="og:locale" content="en_IN"/>`,
    `<meta property="og:title" content="${escape(title)}"/>`,
    `<meta property="og:description" content="${escape(description)}"/>`,
    `<meta property="og:url" content="${escape(url)}"/>`,
    `<meta property="og:image" content="${logo}"/>`,
    `<meta property="og:image:width" content="1254"/>`,
    `<meta property="og:image:height" content="1254"/>`,
    `<meta property="og:image:alt" content="Ideastone Technologies logo"/>`,
    `<meta name="twitter:card" content="summary"/>`,
    `<meta name="twitter:title" content="${escape(title)}"/>`,
    `<meta name="twitter:description" content="${escape(description)}"/>`,
    `<meta name="twitter:image" content="${logo}"/>`,
    ldJson(structuredData(path, meta)),
  ].join("\n");
  return absolute(html)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escape(description)}">`)
    .replace("</head>", head + "\n</head>");
}

// ---- Plain-text twin for AI agents -------------------------------------------------------

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", copy: "©" };
const decode = (s) =>
  s.replace(/&(#\d+|\w+);/g, (m, e) => (e[0] === "#" ? String.fromCharCode(+e.slice(1)) : (entities[e] ?? m)));
const mark = { h1: "# ", h2: "## ", h3: "### ", summary: "### ", li: "- ", p: "" };
const voids = new Set(["img", "input", "br", "hr", "meta", "link"]);
// figure: the illustrated examples hold made-up sample values (an order number, an amount).
const skipped = new Set(["form", "svg", "script", "style", "button", "figure"]);

// ponytail: tag walker for this repo's own tidy markup, not a general HTML parser. Use a real
// parser if pages ever come from outside.
function toMarkdown(html) {
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  const lines = [];
  let buf = "", prefix = "", skip = 0, link = null, inItem = false, label = false;
  const flush = () => {
    const text = decode(buf).replace(/\s+/g, " ").replace(/[:\s]+$/, "").trim();
    if (text) lines.push(prefix + text);
    buf = "";
    prefix = "";
  };
  for (const [, close, tag, attrs, text] of main.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/gi)) {
    if (text !== undefined) {
      if (!skip) buf += text;
      continue;
    }
    if (voids.has(tag)) continue;
    if (skip) {
      skip += close ? -1 : 1;
      continue;
    }
    if (!close && (skipped.has(tag) || attrs.includes('aria-hidden="true"'))) {
      skip = 1;
      continue;
    }
    if (tag === "a") {
      if (!close) link = { at: buf.length, href: /href="([^"]*)"/.exec(attrs)?.[1] };
      else if (link?.href && !link.href.startsWith("#")) {
        const href = link.href.startsWith("/") ? origin + link.href : link.href;
        buf = buf.slice(0, link.at) + "[" + buf.slice(link.at).replace(/\s+/g, " ").trim() + "](" + decode(href) + ") ";
      }
    } else if (tag === "span") {
      // Number labels ("01") sit in their own span with no space after them in the markup.
      if (close && label) buf += " ";
      label = !close && attrs.includes("mono");
    } else if (inItem && tag !== "li") {
      // A heading and its description inside one list item stay on one line: "Heading: description".
      if (close && tag === "h3") buf += ": ";
    } else if (tag in mark) {
      flush();
      inItem = !close && tag === "li";
      if (!close) prefix = mark[tag];
    } else flush();
  }
  flush();
  // Blank line between blocks, single line break between list items.
  return lines.reduce((out, line, i) => out + (i ? (line.startsWith("- ") && lines[i - 1].startsWith("- ") ? "\n" : "\n\n") : "") + line, "");
}

const mdFor = (path) => (path === "/" ? "/index.md" : path + ".md");
const fileFor = (path) => (path === "/" ? "index.html" : path.slice(1) + ".html");
const contactLine = `Ideastone Technologies · info@ideastone.in · +91 73396 76107 · ${origin}/contact`;

// ---- Write everything ----------------------------------------------------------------------

await rm(dist, { recursive: true, force: true });
await cp(site, dist, { recursive: true });
await rm(join(dist, "services.html"));
for (const f of ["favicon.svg", "favicon-96.png", "favicon.ico"]) await cp(join(root, "public", f), join(dist, f));
await cp(join(root, "public", "assets", "ideastone-logo.jpg"), join(dist, "assets", "ideastone-logo.jpg"));

const markdown = {};
for (const [path, meta] of Object.entries(routes)) {
  const html = render(path, meta, await body(path));
  await mkdir(dirname(join(dist, fileFor(path))), { recursive: true });
  await writeFile(join(dist, fileFor(path)), html);
  markdown[path] = `${toMarkdown(html)}\n\n---\n\nWeb page: ${origin}${path}\n${contactLine}\n`;
  await writeFile(join(dist, mdFor(path).slice(1)), markdown[path]);
}

await writeFile(
  join(dist, "404.html"),
  absolute(
    shell(`
  <section class="industries" aria-labelledby="nf-title">
    <div class="wrap">
      <h1 class="h2" id="nf-title">Page not found</h1>
      <p class="industries__lede">This page could not be found. <a class="inline" href="index.html">Go to the home page.</a></p>
    </div>
  </section>
`),
  )
    .replace(/<title>[\s\S]*?<\/title>/, "<title>Page not found — Ideastone Technologies</title>")
    .replace("</head>", '<meta name="robots" content="noindex,nofollow"/>\n<link rel="icon" type="image/svg+xml" href="/favicon.svg"/><link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png"/><link rel="icon" type="image/x-icon" href="/favicon.ico"/><link rel="apple-touch-icon" href="/favicon-96.png"/>\n</head>'),
);
await writeFile(join(dist, "CNAME"), new URL(origin).hostname + "\n");
await writeFile(join(dist, ".nojekyll"), "");

// llms.txt: a plain-language map of the site for AI assistants (https://llmstxt.org). Links go to
// the Markdown twins, which load fast and hold only text.
const md = (path) => origin + mdFor(path);
const llms = [
  "# Ideastone Technologies",
  "",
  "> " + organization.description,
  "",
  "Contact: info@ideastone.in · +91 73396 76107 · " + origin + "/contact",
  "",
  `Every page of ${origin} has a plain-text Markdown version at the same address with .md added. The whole site in one file: ${origin}/llms-full.txt`,
  "",
  ...groups.flatMap(([name, list]) => [
    "## " + name,
    "",
    ...list.map((s) => `- [${s.name}](${md("/solutions/" + s.slug)}): ${s.summary}`),
    "",
  ]),
  "## Products",
  "",
  `- [IdeaERP](${md("/products/ideaerp")}): ${routes["/products/ideaerp"][1]}`,
  `- [CRM](${md("/products/crm")}): ${routes["/products/crm"][1]}`,
  "",
  "## Company",
  "",
  `- [About us](${md("/about")}): ${routes["/about"][1]}`,
  `- [Our approach](${md("/approach")}): ${routes["/approach"][1]}`,
  `- [Industries](${md("/industries")}): ${routes["/industries"][1]}`,
  `- [Contact](${md("/contact")}): ${routes["/contact"][1]}`,
  "",
  "## FAQ",
  "",
  ...faqsForPath("/").flatMap(({ q, a }) => ["### " + q, "", a, ""]),
].join("\n");
await writeFile(join(dist, "llms.txt"), llms);
await writeFile(join(dist, "llms-full.txt"), Object.values(markdown).join("\n\n"));

if (indexing) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = Object.keys(routes)
    .map((p) => `<url><loc>${origin}${p}</loc><lastmod>${today}</lastmod></url>`)
    .join("");
  await writeFile(
    join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
  );
  // Search engines and AI answer engines are welcome; name the main AI crawlers explicitly.
  const aiBots = [
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Perplexity-User",
    "Google-Extended",
    "Applebot-Extended",
    "Bingbot",
  ];
  await writeFile(
    join(dist, "robots.txt"),
    "User-agent: *\nAllow: /\n\n" +
      aiBots.map((b) => `User-agent: ${b}\nAllow: /\n`).join("\n") +
      `\nSitemap: ${origin}/sitemap.xml\n`,
  );
} else await writeFile(join(dist, "robots.txt"), "User-agent: *\nDisallow: /\n");

// One runnable check: every page must carry its text in the HTML and in its Markdown twin.
for (const [path, [title]] of Object.entries(routes)) {
  const html = await readFile(join(dist, fileFor(path)), "utf8");
  if (!/<h1[\s>]/.test(html)) throw new Error(`${path}: no <h1> in the built page`);
  if (!html.includes(escape(title))) throw new Error(`${path}: title missing`);
  if (!markdown[path].startsWith("# ") && !markdown[path].includes("\n# ")) throw new Error(`${path}: Markdown twin has no heading`);
  if (/(href|src)="(?!https?:|#|mailto:|tel:|\/|data:)/.test(html)) throw new Error(`${path}: relative link left in page`);
}
console.log(`Static site: ${Object.keys(routes).length} pages, each with a Markdown twin, for ${origin}`);
