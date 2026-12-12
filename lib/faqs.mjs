// Question-and-answer content for visitors, answer engines and FAQPage structured data.
// Answers use only facts stated elsewhere on the site. Keep each answer short and direct.
import { services, softwareServices, aiServices, hardwareServices } from "./services.mjs";

const list = (items) =>
  items.length > 1
    ? items.slice(0, -1).join(", ") + " and " + items[items.length - 1]
    : items[0];
// Lower-case the first letter unless the word is an acronym (AI, POS, CRM, ERP, 3D).
const lc = (t) => (/^[A-Z0-9]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const names = (group) => list(group.map((s) => lc(s.name)));

export const generalFaqs = [
  {
    q: "What does Ideastone Technologies do?",
    a:
      "Ideastone Technologies helps businesses with software, AI and hardware. We offer " +
      names(softwareServices) +
      "; AI services such as " +
      names(aiServices) +
      "; and " +
      names(hardwareServices) +
      ".",
  },
  {
    q: "What is IdeaERP?",
    a: "IdeaERP is Ideastone's business software for connecting operations. It brings teams, current tools and processes together so you get a clearer view of your business. We discuss business fit, integrations with your current systems, implementation, training and support, and price it on the confirmed scope.",
  },
  {
    q: "Does Ideastone offer a CRM?",
    a: "Yes. Ideastone's CRM organises enquiries, customer conversations and follow-ups so the next step is not missed. We start from how your team receives enquiries and follows up, then agree the workflow, information and integrations you need, with pricing based on confirmed scope.",
  },
  {
    q: "Can Ideastone automate phone calls with AI?",
    a: "Yes. Our AI voice call automation uses AI voice agents to handle routine phone conversations, capture details and hand off calls that need a person. We first define which conversations the agent should handle, what information it needs and when it should pass a call to your team.",
  },
  {
    q: "Does Ideastone supply POS hardware and thermal receipt printers?",
    a: "Yes. We discuss point-of-sale (POS) terminals, checkout hardware and thermal receipt printers that fit your billing software and counter setup. Share what runs at your counter today, your paper width, connection type and quantity, and we will suggest a compatible option and confirm availability.",
  },
  {
    q: "Does Ideastone offer 3D printing and custom firmware?",
    a: "Yes. We quote 3D-printed prototypes, enclosures and parts based on what the part needs to do. For devices, we develop custom firmware around your board, peripherals and required behaviour, with a development and test plan built on those requirements.",
  },
  {
    q: "Which industries does Ideastone work with?",
    a: "We work with manufacturing, retail and distribution, education and professional services. Typical conversations cover production planning and inventory, stock-to-customer flows, campus administration for institutions, and managing enquiries, projects and follow-ups.",
  },
  {
    q: "How does an Ideastone project work?",
    a: "Every project follows six steps: understand the problem and what success looks like, design the workflow and scope, build in focused stages with your feedback, test against agreed requirements, deploy with a planned rollout and handover, then support and improve as your needs evolve.",
  },
  {
    q: "How do I contact Ideastone Technologies?",
    a: "Email info@ideastone.in, call +91 73396 76107, or send your requirement through the enquiry form on www.ideastone.in/contact. No account or registration is needed; tell us a little about yourself and what you need, and a person will respond.",
  },
];

export function serviceFaqs(service) {
  const plain = lc(service.name);
  return [
    {
      q: "What does Ideastone's " + plain + " service do?",
      a:
        "With Ideastone, you can " +
        lc(service.summary) +
        " " +
        (/^An? /.test(service.result) ? "The result is " + lc(service.result) : service.result),
    },
    {
      q: "What can we discuss for " + plain + "?",
      a:
        "For " +
        plain +
        ", we can discuss " +
        service.scope.map(lc).slice(0, -1).join("; ") +
        "; and " +
        lc(service.scope.at(-1)) +
        ". Final scope, integrations, delivery, exclusions and support are agreed in your proposal.",
    },
    {
      q: "How do I start an enquiry about " + plain + "?",
      a:
        (service.enquiryHint ? service.enquiryHint + " " : "") +
        "Send the details through the enquiry form on this page, email info@ideastone.in or call +91 73396 76107.",
    },
  ];
}

export function faqsForPath(path) {
  if (path === "/" || path === "/contact") return generalFaqs;
  const service = services.find((s) => "/solutions/" + s.slug === path);
  if (service) return serviceFaqs(service);
  // Other pages reuse the general answers that match their subject, so each page answers its own questions.
  const starts = {
    "/about": ["What does Ideastone", "How do I contact"],
    "/solutions": ["What does Ideastone", "Can Ideastone automate", "Does Ideastone supply", "Does Ideastone offer 3D"],
    "/products": ["What is IdeaERP", "Does Ideastone offer a CRM"],
    "/products/ideaerp": ["What is IdeaERP"],
    "/products/crm": ["Does Ideastone offer a CRM"],
    "/industries": ["Which industries"],
    "/approach": ["How does an Ideastone project"],
  }[path];
  const picked = starts && generalFaqs.filter(({ q }) => starts.some((s) => q.startsWith(s)));
  return picked?.length ? picked : null;
}
