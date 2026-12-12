import { services } from "./services.mjs";

export const routes = {
  "/": [
    "Business software, AI, hardware and 3D printing — Ideastone Technologies",
    "Explore IdeaERP, CRM and custom software, reduce repetitive work with AI, and get custom firmware, POS hardware and 3D-printed parts for your business.",
  ],
  "/about": [
    "About us — Ideastone Technologies",
    "Our approach to making technology useful, understandable and relevant to your business.",
  ],
  "/solutions": [
    "What we do — Ideastone Technologies",
    "Explore AI-driven software, AI automation, AI-enabled apps and AI voice call automation alongside business software, firmware, 3D printing and POS hardware.",
  ],
  ...Object.fromEntries(
    services.map(({ slug, name, summary }) => [
      "/solutions/" + slug,
      [name + " — Ideastone Technologies", summary],
    ]),
  ),
  "/products": [
    "Our products — Ideastone Technologies",
    "Explore IdeaERP and CRM, then discuss your business requirements.",
  ],
  "/products/ideaerp": [
    "IdeaERP — Ideastone Technologies",
    "Discuss a connected approach to your business operations with IdeaERP.",
  ],
  "/products/crm": [
    "CRM — Ideastone Technologies",
    "Explore a clearer way to organise enquiries, customer conversations and follow-ups.",
  ],
  "/industries": [
    "Industries — Ideastone Technologies",
    "Explore practical workflow conversations for manufacturing, retail, education and professional services.",
  ],
  "/approach": [
    "Our approach — Ideastone Technologies",
    "Good technology starts with listening. Six steps from understanding the problem to support after launch.",
  ],
  "/innovation": [
    "Innovation — Ideastone Technologies",
    "Explore new technology approaches with a practical business purpose.",
  ],
  "/contact": [
    "Contact us — Ideastone Technologies",
    "Contact info@ideastone.in, call +91 73396 76107, or send your business requirement.",
  ],
  "/privacy": [
    "Privacy — Ideastone Technologies",
    "How Ideastone handles the information you send through the website enquiry form.",
  ],
};
