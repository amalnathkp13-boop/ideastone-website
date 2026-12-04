import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot, hydrateRoot } from "react-dom/client";
import { industries, steps } from "./content";
import {
  services,
  softwareServices,
  aiServices,
  hardwareServices,
} from "../lib/services.mjs";
import { track, setMeasurement, getMeasurementChoice } from "./analytics";
import { SERVICES } from "../lib/validation.mjs";
import EnquiryForm from "./Form";
import "./styles.css";
import "./site-motion.css";
import "./service-page.css";
import { useSiteMotion } from "./site-motion";
import SoftwareDemo, { VoicePreview } from "./SoftwareDemo";
import CapabilityShowcase, { CapabilityMosaic } from "./CapabilityShowcase";
import { routes } from "../lib/routes.mjs";
const Arrow = () => <span aria-hidden="true">↗</span>;
function Icon({ name }) {
  const shapes = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    people: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3M17 5a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-4-5" />
      </>
    ),
    code: (
      <>
        <path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18" />
      </>
    ),
    flow: (
      <>
        <rect x="9" y="2" width="6" height="5" rx="1" />
        <rect x="2" y="17" width="6" height="5" rx="1" />
        <rect x="16" y="17" width="6" height="5" rx="1" />
        <path d="M12 7v5M5 17v-5h14v5" />
      </>
    ),
    window: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M2 9h20M6 6.5h.1M9 6.5h.1M7 14l2 2-2 2M12 17h4" />
      </>
    ),
    chip: (
      <>
        <rect x="5" y="5" width="14" height="14" rx="2" />
        <rect x="9" y="9" width="6" height="6" rx="1" />
        <path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3" />
      </>
    ),
    cube: <path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10v10m0-10 9-5m-9 5L3 7" />,
    terminal: (
      <>
        <rect x="3" y="3" width="18" height="13" rx="2" />
        <path d="M12 16v5m-6 0h12m-9-12h6" />
      </>
    ),
    phone: (
      <path d="M8 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2a11 11 0 0 1-6-6l2-2-2-5Z" />
    ),
    printer: (
      <>
        <path d="M6 8V3h12v5M6 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <path d="M6 14h12v7H6zm3 3h6m-9-6h1" />
      </>
    ),
    compass: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z" />
      </>
    ),
  };
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name] || shapes.grid}
    </svg>
  );
}
function Logo() {
  return (
    <span className="logo-crop">
      <img
        src="/assets/ideastone-logo.jpg"
        alt="Ideastone Technologies"
        width="1254"
        height="1254"
      />
    </span>
  );
}
const sectionHeading = (num, eyebrow, title, description) => (
  <div className="section-heading">
    <div>
      <span className="eyebrow">
        <span className="section-number">{num}</span>
        {eyebrow}
      </span>
      <h2>{title}</h2>
    </div>
    {description && <p>{description}</p>}
  </div>
);
function ProductVisual({ crm = false }) {
  return (
    <div
      className={`product-visual ${crm ? "crm-visual" : ""}`}
      aria-label={
        crm
          ? "Illustration of a customer relationship workflow"
          : "Illustration of connected business operations"
      }
    >
      <span className="diagram-label">
        {crm ? "CUSTOMER JOURNEY" : "CONNECTED OPERATIONS"} / ILLUSTRATION
      </span>
      <div className="diagram-orbit" />
      <div className="diagram-core">
        <Icon name={crm ? "people" : "grid"} />
        <strong>{crm ? "CRM" : "IdeaERP"}</strong>
      </div>
      {(crm
        ? ["Enquiry", "Conversation", "Follow-up", "Relationship"]
        : ["People", "Processes", "Information", "Decisions"]
      ).map((x, i) => (
        <span className={`diagram-node node-${i}`} key={x}>
          <i />
          {x}
        </span>
      ))}
      <span className="diagram-footnote">
        {crm
          ? "A clearer path to your next conversation."
          : "One connected view of your business."}
      </span>
    </div>
  );
}
const serviceGroups = [
  {
    name: "Software & business systems",
    label: "Business software",
    items: softwareServices,
    id: "software-services",
    icon: "grid",
  },
  {
    name: "AI services",
    label: "AI & automation",
    items: aiServices,
    id: "ai-services",
    icon: "flow",
  },
  {
    name: "Hardware & fabrication",
    label: "Hardware & 3D printing",
    items: hardwareServices,
    id: "hardware",
    icon: "chip",
  },
];

function ServiceJumpLinks() {
  return (
    <nav className="service-jump-links" aria-label="Jump to service groups">
      {serviceGroups.map(({ label, id, icon, items }) => (
        <a href={"#" + id} key={id}>
          <span className="service-icon" aria-hidden="true">
            <Icon name={icon} />
          </span>
          <span>
            <strong>{label}</strong>
            <small>{items.length} services</small>
          </span>
          <span className="service-jump-arrow" aria-hidden="true">
            ↓
          </span>
        </a>
      ))}
    </nav>
  );
}

function ServicesSection({ full = false }) {
  return (
    <section
      className={
        "section services-section" + (full ? " service-directory" : "")
      }
      id="solutions"
    >
      <div className="container">
        {sectionHeading(
          "01",
          "WHAT WE DO",
          <>
            Complex challenges.
            <br />
            <span className="muted-heading">Practical solutions.</span>
          </>,
          "Explore business software, AI development, custom firmware, 3D printing and checkout hardware.",
        )}
        {serviceGroups.map(({ name, items, id }) => (
          <div
            className="service-group"
            tabIndex={full ? -1 : undefined}
            key={name}
            id={id}
          >
            <h3>{name}</h3>
            <div
              className={
                items.length === 4
                  ? "services-grid services-grid-wide"
                  : "services-grid"
              }
            >
              {items.map((service) => (
                <a
                  className="service-card"
                  href={"/solutions/" + service.slug}
                  key={service.slug}
                >
                  <div className="card-top">
                    <span className="service-icon" aria-hidden="true">
                      <Icon name={service.icon} />
                    </span>
                  </div>
                  <h4>{service.name}</h4>
                  <p>{full ? service.summary : service.short}</p>
                  <span className="card-link">
                    Explore solution <Arrow />
                  </span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
function ProductsSection({ full = false }) {
  return (
    <section className="section products-section" id="products">
      <div className="container">
        {sectionHeading(
          "02",
          "OUR PRODUCTS",
          <>
            Focused products.
            <br />
            <span className="muted-heading">Connected possibilities.</span>
          </>,
          "Explore the right starting point for your operations and customer relationships.",
        )}
        <div className="product-grid">
          {[false, true].map((crm) => (
            <article className="product-card" key={String(crm)}>
              <ProductVisual crm={crm} />
              <div className="product-copy">
                <div>
                  <span className="eyebrow">
                    {crm ? "CUSTOMER RELATIONSHIPS" : "BUSINESS OPERATIONS"}
                  </span>
                  <h3>
                    {crm ? "CRM" : "IdeaERP"}
                    <span className="small-diamond" />
                  </h3>
                  <p>
                    {crm
                      ? "Keep the customer at the centre of every conversation."
                      : "Bring your business into a more connected way of working."}
                  </p>
                </div>
                <a
                  className="circle-link"
                  href={crm ? "/products/crm" : "/products/ideaerp"}
                  aria-label={crm ? "Explore CRM" : "Explore IdeaERP"}
                >
                  <Arrow />
                </a>
              </div>
            </article>
          ))}
        </div>
        {full && (
          <p className="quiet-note">
            Tell us about your current systems and priorities. We’ll discuss the
            right scope, integrations, support and pricing for your
            requirements.
          </p>
        )}
      </div>
    </section>
  );
}
function IndustriesSection({ enquire }) {
  const [selected, setSelected] = useState(0);
  const item = industries[selected];
  return (
    <section className="section industries-section">
      <div className="container">
        {sectionHeading(
          "03",
          "INDUSTRIES",
          <>
            Different businesses.
            <br />
            <span className="muted-heading">The same drive forward.</span>
          </>,
          "Your industry brings its own challenges. Let’s talk about yours.",
        )}
        <div className="industry-layout">
          <div
            className="industry-tabs"
            role="tablist"
            aria-label="Industry use cases"
            aria-orientation="vertical"
          >
            {industries.map((x, i) => (
              <button
                key={x.name}
                role="tab"
                id={"industry-tab-" + i}
                aria-controls={"industry-panel-" + i}
                aria-selected={i === selected}
                tabIndex={i === selected ? 0 : -1}
                onClick={() => setSelected(i)}
                onKeyDown={(e) => {
                  if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
                    e.preventDefault();
                    const next =
                      e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? industries.length - 1
                          : (selected +
                              (e.key === "ArrowDown" ? 1 : -1) +
                              industries.length) %
                            industries.length;
                    setSelected(next);
                    document.getElementById("industry-tab-" + next)?.focus();
                  }
                }}
              >
                <span className="index">0{i + 1}</span>
                {x.name}
                <Arrow />
              </button>
            ))}
          </div>
          <div
            className="industry-panel"
            role="tabpanel"
            id={"industry-panel-" + selected}
            aria-labelledby={"industry-tab-" + selected}
            tabIndex="0"
          >
            <span className="eyebrow">
              A CONVERSATION ABOUT {item.name.toUpperCase()}
            </span>
            <h3>{item.tag}</h3>
            <p>{item.description}</p>
            <div className="industry-nodes" key={selected}>
              {item.nodes.map((n, i) => (
                <React.Fragment key={n}>
                  <span>
                    <i />
                    {n}
                  </span>
                  {i < 3 && <b aria-hidden="true">→</b>}
                </React.Fragment>
              ))}
            </div>
            <button
              className="text-link"
              onClick={() => enquire("General enquiry")}
            >
              Discuss your industry <Arrow />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
function Approach() {
  const [selected, setSelected] = useState(0);
  return (
    <section className="section approach-section">
      <div className="container">
        <div className="approach-intro">
          <span className="eyebrow">
            <span className="section-number">04</span>OUR APPROACH
          </span>
          <h2>
            Good technology
            <br />
            starts with <em>listening.</em>
          </h2>
          <p>
            A clear path from your first idea to a solution that works for your
            business. One considered step at a time.
          </p>
          <a className="text-link" href="/about">
            Get to know Ideastone <Arrow />
          </a>
        </div>
        <div className="process-list">
          {steps.map(([title, text], i) => (
            <div
              className={`process-step ${i === selected ? "expanded" : ""}`}
              key={title}
            >
              <h3>
                <button
                  aria-expanded={i === selected}
                  aria-controls={"step-" + i}
                  onClick={() => setSelected(i === selected ? -1 : i)}
                >
                  <span className="index">0{i + 1}</span>
                  {title}
                  <span className="process-plus">
                    {i === selected ? "−" : "+"}
                  </span>
                </button>
              </h3>
              <div id={"step-" + i} hidden={i !== selected}>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
function InnovationSection() {
  return (
    <section className="section innovation-section">
      <div className="container innovation-inner">
        <div className="innovation-art" aria-hidden="true">
          <div className="innovation-diamond d1" />
          <div className="innovation-diamond d2" />
          <div className="innovation-diamond d3" />
          <span className="innovation-cross c1">+</span>
          <span className="innovation-cross c2">+</span>
          <span className="eyebrow">IDEAS, MADE USEFUL.</span>
        </div>
        <div>
          <span className="eyebrow">
            <span className="section-number">05</span>INNOVATION WITH PURPOSE
          </span>
          <h2>
            New possibilities.
            <br />
            Real-world relevance.
          </h2>
          <p>
            Technology should earn its place. We explore automation, connected
            systems and new approaches through the lens of a practical business
            problem.
          </p>
          <a className="text-link" href="/innovation">
            Explore our thinking <Arrow />
          </a>
        </div>
      </div>
    </section>
  );
}
function ContactSection({ context }) {
  return (
    <section className="section contact-section" id="enquiry">
      <div className="container contact-layout">
        <div className="contact-intro">
          <span className="eyebrow">
            <span className="orange-diamond" />
            LET’S BUILD WHAT’S NEXT
          </span>
          <h2>
            Your next step
            <br />
            starts with a<br />
            <span>conversation.</span>
          </h2>
          <p>
            Have a challenge to solve or an idea to explore? Tell us what you
            have in mind.
          </p>
          <div className="direct-contact">
            <a href="mailto:info@ideastone.in">
              <span>EMAIL US</span>info@ideastone.in <Arrow />
            </a>
            <a href="tel:+917339676107">
              <span>CALL US</span>+91 73396 76107 <Arrow />
            </a>
          </div>
          <span className="contact-small">
            A real requirement. A human response.
          </span>
        </div>
        <EnquiryForm context={context} />
      </div>
    </section>
  );
}
function PageIntro({
  label,
  title,
  description,
  children,
  serviceIndex,
  service,
}) {
  return (
    <section
      className={
        "page-intro" +
        (serviceIndex
          ? " service-page-intro"
          : service
            ? " service-detail-intro"
            : "")
      }
    >
      <div className="container">
        <a className="breadcrumb" href={service ? "/solutions" : "/"}>
          {service ? "What we do" : "Home"} <span>/</span> {label}
        </a>
        <span className="eyebrow">
          {service ? (
            <span className="service-icon" aria-hidden="true">
              <Icon name={service.icon} />
            </span>
          ) : (
            <span className="orange-diamond" />
          )}
          {label.toUpperCase()}
        </span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
        {children}
        {serviceIndex && <ServiceJumpLinks />}
      </div>
      <span className="page-watermark" aria-hidden="true">
        ◇
      </span>
    </section>
  );
}

function App() {
  const path = location.pathname.replace(/\/$/, "") || "/";
  const requested = new URLSearchParams(location.search).get("service");
  const serviceForPage = services.find(
    ({ slug }) => path === "/solutions/" + slug,
  );
  const defaultContext = SERVICES.includes(requested)
    ? requested
    : serviceForPage?.name || "General enquiry";
  const [context, setContext] = useState(defaultContext);
  const [menu, setMenu] = useState(false),
    [privacy, setPrivacy] = useState(false),
    [measurement, setMeasurementState] = useState("unknown");
  const dialog = useRef(null),
    returnFocus = useRef(null);
  useEffect(() => {
    track("page_view");
    if (serviceForPage) track("service_view", serviceForPage.name);
    if (path.startsWith("/products/"))
      track("product_view", path.endsWith("ideaerp") ? "IdeaERP" : "CRM");
  }, [path, serviceForPage]);
  useLayoutEffect(() => {
    const navigation = performance.getEntriesByType("navigation")[0];
    if (navigation?.type === "back_forward") {
      const saved = history.state?.ideastoneScrollY;
      if (Number.isFinite(saved))
        window.scrollTo({ top: saved, behavior: "instant" });
      return;
    }
    if (!location.hash) return;
    document
      .getElementById(location.hash.slice(1))
      ?.scrollIntoView({ behavior: "instant" });
  }, [path]);
  useEffect(() => {
    const saveScroll = () => {
      try {
        history.replaceState(
          { ...history.state, ideastoneScrollY: scrollY },
          "",
        );
      } catch {
        // Some browsers disallow changing history after the document has deactivated.
      }
    };
    window.addEventListener("pageswap", saveScroll);
    window.addEventListener("pagehide", saveScroll);
    return () => {
      window.removeEventListener("pageswap", saveScroll);
      window.removeEventListener("pagehide", saveScroll);
    };
  }, []);
  useSiteMotion(path);
  useEffect(() => {
    const refreshChoice = () => setMeasurementState(getMeasurementChoice());
    refreshChoice();
    window.addEventListener("focus", refreshChoice);
    window.addEventListener("pageshow", refreshChoice);
    return () => {
      window.removeEventListener("focus", refreshChoice);
      window.removeEventListener("pageshow", refreshChoice);
    };
  }, []);
  useEffect(() => {
    if (privacy) {
      returnFocus.current = document.activeElement;
      dialog.current.showModal();
    } else if (dialog.current?.open) {
      dialog.current.close();
      returnFocus.current?.focus();
    }
  }, [privacy]);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const enquire = (service = defaultContext) => {
    track("primary_cta_click", service);
    setMenu(false);
    if (document.getElementById("enquiry")) {
      setContext(service);
      document.getElementById("enquiry").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
      setTimeout(
        () =>
          document
            .querySelector("#enquiry input[name=name]")
            ?.focus({ preventScroll: true }),
        350,
      );
    } else location.href = "/contact?service=" + encodeURIComponent(service);
  };
  const chooseMeasurement = (allow) => {
    const wasAllowed = getMeasurementChoice() === "yes";
    setMeasurement(allow);
    setMeasurementState(getMeasurementChoice());
    setPrivacy(false);
    if (allow && !wasAllowed) track("page_view");
  };
  const chooseFromNotice = (allow) => {
    chooseMeasurement(allow);
    document.getElementById("main")?.focus({ preventScroll: true });
  };
  const nav = [
    ["About us", "/about"],
    ["What we do", "/solutions"],
    ["Our products", "/products"],
    ["Industries", "/industries"],
    ["Innovation", "/innovation"],
    ["Contact us", "/contact"],
  ];
  const cta = (
    label = "Discuss your requirement",
    service = "General enquiry",
    type = "primary",
  ) => (
    <button className={`button ${type}`} onClick={() => enquire(service)}>
      {label}
      <Arrow />
    </button>
  );
  let body,
    title = routes["/"][0];
  if (path === "/")
    body = (
      <>
        <section className="hero hero-capabilities">
          <div className="container hero-inner">
            <div className="hero-copy">
              <h1>
                Software, AI
                <br />
                <span>&amp; hardware.</span>
              </h1>
              <p>
                Connect your operations, use AI to cut repetitive work, and get
                the devices and 3D-printed parts your business needs.
              </p>
              <div className="hero-actions">
                {cta("Discuss your project")}
                <a className="text-link" href="#our-work">
                  Explore our work <span aria-hidden="true">↓</span>
                </a>
              </div>
            </div>
            <CapabilityMosaic />
          </div>
        </section>
        <CapabilityShowcase />
        <section className="intro-section" id="intro">
          <div className="container intro-layout">
            <span className="eyebrow">THE IDEASTONE PERSPECTIVE</span>
            <div>
              <h2>
                Technology is only as good as
                <br className="desktop-break" />{" "}
                <span>what it helps you do.</span>
              </h2>
              <p>
                At Ideastone Technologies, we bring business understanding and
                digital thinking together. To simplify the complex. To connect
                what matters. And to help your next idea take shape.
              </p>
              <a href="/about" className="text-link">
                Meet Ideastone <Arrow />
              </a>
            </div>
          </div>
        </section>
        <ServicesSection />
        <ProductsSection />
        <IndustriesSection enquire={enquire} />
        <Approach />
        <InnovationSection />
        <ContactSection context={context} />
      </>
    );
  else if (path === "/solutions") {
    title = "What we do — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label="What we do"
          serviceIndex
          title={
            <>
              Built around
              <br />
              <span>your business.</span>
            </>
          }
          description="Explore business software, AI development, firmware for devices, 3D printing and checkout hardware."
        />
        <ServicesSection full />
        <section className="section" aria-labelledby="solutions-questions">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">COMMON QUESTIONS</span>
                <h2 id="solutions-questions">Where can we help?</h2>
              </div>
            </div>
            <div className="values-grid">
              <article>
                <h3>What business software can Ideastone build?</h3>
                <p>
                  We work on ERP, CRM, custom software and web applications. We
                  start by mapping your workflow and the information your team
                  needs to connect.
                </p>
              </article>
              <article>
                <h3>How can AI reduce repetitive work?</h3>
                <p>
                  We can assess tasks such as classifying requests, extracting
                  information and routing work. The design includes human review
                  for decisions and exceptions that need it.
                </p>
              </article>
              <article>
                <h3>Can you help with devices and physical parts?</h3>
                <p>
                  We discuss custom firmware, POS terminals and thermal receipt
                  printers, and quote 3D-printed prototypes, enclosures and
                  parts from your requirements.
                </p>
              </article>
            </div>
          </div>
        </section>
        <Approach />
        <ContactSection context={context} />
      </>
    );
  } else if (serviceForPage) {
    const service = serviceForPage;
    const voiceService = service.slug === "ai-voice-call-automation";
    title = service.name + " — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label={service.name}
          service={service}
          title={
            <>
              {service.short.split(" ").slice(0, -2).join(" ")}
              <br />
              <span>{service.short.split(" ").slice(-2).join(" ")}</span>
            </>
          }
          description={service.summary}
        >
          {cta(service.enquiryLabel || "Discuss " + service.name, service.name)}
        </PageIntro>
        {voiceService && (
          <>
            <div className="container voice-detail-preview">
              <VoicePreview />
            </div>
            <SoftwareDemo />
          </>
        )}
        <section
          className="section detail-section"
          id={voiceService ? "voice-service-overview" : undefined}
        >
          <div className="container detail-columns">
            <div>
              <span className="eyebrow">THE CHALLENGE</span>
              <h2>{service.problem}</h2>
              <p>{service.result}</p>
            </div>
            <div className="scope-panel">
              <span className="eyebrow">WHAT WE CAN DISCUSS</span>
              {service.scope.map((s, i) => (
                <div className="scope-row" key={s}>
                  <span className="index">0{i + 1}</span>
                  {s}
                  <span>✓</span>
                </div>
              ))}
              <p>
                Final scope, integrations, delivery, exclusions and support are
                agreed in your proposal.
              </p>
            </div>
          </div>
        </section>
        {!hardwareServices.includes(service) && <Approach />}
        <section className="inline-cta">
          <div className="container">
            <h2>Tell us what you need</h2>
            {cta(
              service.enquiryLabel || "Discuss " + service.name,
              service.name,
            )}
          </div>
        </section>
        <ContactSection context={context} />
      </>
    );
  } else if (path === "/products") {
    title = "Our products — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label="Our products"
          title={
            <>
              A focused start.
              <br />
              <span>A connected future.</span>
            </>
          }
          description="Explore IdeaERP and CRM, then discuss how the right product could fit your team, workflows and goals."
        />
        <ProductsSection full />
        <ContactSection context={context} />
      </>
    );
  } else if (["/products/ideaerp", "/products/crm"].includes(path)) {
    const crm = path.endsWith("crm"),
      name = crm ? "CRM" : "IdeaERP";
    title = name + " — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label={name}
          title={
            crm ? (
              <>
                Better conversations.
                <br />
                <span>Stronger relationships.</span>
              </>
            ) : (
              <>
                Your business.
                <br />
                <span>Better connected.</span>
              </>
            )
          }
          description={
            crm
              ? "Explore a clearer way to organise enquiries, customer conversations and follow-ups."
              : "Explore how a connected business system could bring your operations into focus."
          }
        >
          {cta("Discuss " + name, name)}
        </PageIntro>
        <section className="section">
          <div className="container product-detail">
            <ProductVisual crm={crm} />
            <div>
              <span className="eyebrow">START WITH YOUR WORKFLOW</span>
              <h2>
                {crm
                  ? "Keep the next step in view."
                  : "Bring your priorities together."}
              </h2>
              <p>
                {crm
                  ? "Tell us how your team receives enquiries, manages sales conversations and follows up. We’ll discuss the workflow, information and integrations you need."
                  : "Tell us about your teams, current tools and operational bottlenecks. We’ll discuss the workflows and information your business needs to connect."}
              </p>
              <div className="scope-panel">
                <span className="eyebrow">YOUR PRODUCT CONVERSATION</span>
                {[
                  "Business fit and agreed functionality",
                  "Current systems and integrations",
                  "Implementation, training and support",
                  "Pricing based on confirmed scope",
                ].map((x) => (
                  <div className="scope-row" key={x}>
                    <span>✓</span>
                    {x}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <ContactSection context={context} />
      </>
    );
  } else if (path === "/about") {
    title = "About us — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label="About us"
          title={
            <>
              Ideas need direction.
              <br />
              <span>Businesses need impact.</span>
            </>
          }
          description="We’re Ideastone Technologies. Our focus is on making technology useful, understandable and relevant to the business it serves."
        />
        <section className="section">
          <div className="container about-statement">
            <span className="eyebrow">OUR PERSPECTIVE</span>
            <h2>
              Start with the business.
              <br />
              Build with purpose.
              <br />
              <span className="muted-heading">Move forward together.</span>
            </h2>
            <p>
              Every business has its own way of working. We start by
              understanding yours: the people, the processes, and the challenge
              that needs solving. That understanding gives the technology a
              clear job to do.
            </p>
          </div>
        </section>
        <section className="section values-section">
          <div className="container">
            {sectionHeading(
              "01",
              "WHAT GUIDES THE WORK",
              "Clear thinking. Considered delivery.",
            )}
            <div className="values-grid">
              {[
                [
                  "Clarity first",
                  "The problem, scope and next step should be easy to understand.",
                ],
                [
                  "Purpose in every decision",
                  "Choose technology because it helps the business do something useful.",
                ],
                [
                  "Partnership throughout",
                  "Keep conversations open, make trade-offs visible and agree on what comes next.",
                ],
              ].map(([h, p], i) => (
                <article key={h}>
                  <span className="index">0{i + 1}</span>
                  <h3>{h}</h3>
                  <p>{p}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <Approach />
        <ContactSection context={context} />
      </>
    );
  } else if (path === "/industries") {
    title = "Industries — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label="Industries"
          title={
            <>
              Your world.
              <br />
              <span>Understood first.</span>
            </>
          }
          description="The best place to start is your real working day. Explore the kinds of workflows we can discuss for your industry."
        />
        <IndustriesSection enquire={enquire} />
        <ContactSection context={context} />
      </>
    );
  } else if (path === "/innovation") {
    title = "Innovation — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label="Innovation"
          title={
            <>
              New ideas.
              <br />
              <span>A practical purpose.</span>
            </>
          }
          description="Useful innovation starts with a question: what could make this work better?"
        />
        <InnovationSection />
        <section className="section">
          <div className="container">
            <div className="values-grid">
              {[
                [
                  "Workflow automation",
                  "Where could repeated work become a simpler, more reliable flow?",
                ],
                [
                  "Connected information",
                  "Where could the right information make a decision easier?",
                ],
                [
                  "Emerging technology",
                  "Where is a new approach worth exploring, and where is the simpler solution enough?",
                ],
              ].map(([h, p], i) => (
                <article key={h}>
                  <span className="index">0{i + 1}</span>
                  <h3>{h}</h3>
                  <p>{p}</p>
                </article>
              ))}
            </div>
            <p className="quiet-note">
              Have a use case in mind? We’ll discuss feasibility and limitations
              before defining a solution.
            </p>
          </div>
        </section>
        <ContactSection context={context} />
      </>
    );
  } else if (path === "/contact") {
    title = "Contact us — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label="Contact us"
          title={
            <>
              Tell us what’s next.
              <br />
              <span>We’re listening.</span>
            </>
          }
          description="No long questionnaires. No registration. Just tell us a little about yourself and what you need."
        />
        <ContactSection context={context} />
      </>
    );
  } else if (path === "/privacy") {
    title = "Privacy — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label="Privacy Policy"
          title={
            <>
              Your details.
              <br />
              <span>A clear purpose.</span>
            </>
          }
          description="How this website handles enquiry information and optional measurement."
        />
        <section className="section">
          <article className="container policy">
            <p className="eyebrow">UPDATED · 4 DECEMBER 2026</p>
            <h2>Enquiries</h2>
            <p>
              When you send an enquiry, we collect your name, email address,
              phone number, country code and requirement so Ideastone
              Technologies can respond. We also record the service you selected,
              source page, device category and enquiry reference.
            </p>
            <h2>Storage and follow-up</h2>
            {import.meta.env.VITE_FORM_ENDPOINT ? (
              <p>
                On this static website, the form sends your enquiry to
                FormSubmit for email delivery to info@ideastone.in. The website
                does not save it in an Ideastone database. We use the enquiry to
                respond and discuss relevant work.
              </p>
            ) : (
              <p>
                Enquiry records are saved in a private database. Team
                notifications and customer acknowledgements are queued after the
                record is saved. Access is limited to authorised operators. We
                use your enquiry to respond and discuss relevant work.
              </p>
            )}
            <h2>Optional measurement</h2>
            {import.meta.env.VITE_FORM_ENDPOINT ? (
              <p>
                Visitor measurement events are not collected on the current
                static hosting. The cookie remembers your preference, but
                allowing measurement does not turn on analytics here. No
                third-party analytics service is installed.
              </p>
            ) : (
              <p>
                Optional first-party measurement is off by default. If you allow
                it, we record page paths, selected service, device category, an
                anonymous session identifier and events such as starting a form
                or submitting an enquiry. We do not send names, email addresses,
                phone numbers or requirement text to analytics. No third-party
                analytics service is installed.
              </p>
            )}
            <button className="text-link" onClick={() => setPrivacy(true)}>
              Manage measurement preferences <Arrow />
            </button>
            <h2>Your choices</h2>
            <p>
              Contact <a href="mailto:info@ideastone.in">info@ideastone.in</a>{" "}
              for questions about your information, to request a correction or
              deletion, or to stop further contact. Enquiry information is kept
              for responding to your request and necessary business records.
            </p>
            <h2>Cookies and browser storage</h2>
            <p>
              A first-party cookie remembers your measurement choice for up to
              180 days. You can change your choice through Privacy choices.
              {import.meta.env.VITE_FORM_ENDPOINT
                ? " No analytics identifier is created on the current static hosting."
                : " When measurement is enabled, an anonymous identifier is kept in your tab’s session storage."}
              Campaign context used for enquiries is also kept in the current
              tab.
            </p>
            <h2>Contact</h2>
            <p>
              Ideastone Technologies
              <br />
              <a href="mailto:info@ideastone.in">info@ideastone.in</a>
              <br />
              <a href="tel:+917339676107">+91 73396 76107</a>
            </p>
          </article>
        </section>
      </>
    );
  }
  if (!body) {
    title = "Page not found — Ideastone Technologies";
    body = (
      <>
        <PageIntro
          label="404"
          title={
            <>
              A different direction.
              <br />
              <span>Let’s get you back.</span>
            </>
          }
          description="We couldn’t find this page. Explore our solutions or start a conversation."
        />
        <section className="section">
          <div className="container">
            <a className="button primary" href="/">
              Back to home <Arrow />
            </a>
          </div>
        </section>
      </>
    );
  }
  useEffect(() => {
    document.title = title;
  }, [title]);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="header">
        <div className="header-inner">
          <a
            href="/"
            className="brand"
            aria-label="Ideastone Technologies home"
          >
            <Logo />
          </a>
          <button
            className="menu-toggle"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            aria-controls="main-navigation"
            aria-label={menu ? "Close navigation" : "Open navigation"}
          >
            {menu ? (
              "Close ×"
            ) : (
              <>
                Menu <span>☰</span>
              </>
            )}
          </button>
          <nav
            id="main-navigation"
            className={menu ? "navigation is-open" : "navigation"}
            aria-label="Main navigation"
          >
            {nav.map(([label, url]) => (
              <a
                key={url}
                href={url}
                onClick={() => setMenu(false)}
                aria-current={
                  path === url || path.startsWith(url + "/")
                    ? "page"
                    : undefined
                }
              >
                {label}
              </a>
            ))}
            <button
              className="button primary mobile-nav-cta"
              onClick={() => enquire()}
            >
              Discuss your requirement <Arrow />
            </button>
          </nav>
          <button
            className="button primary header-cta"
            onClick={() => enquire()}
          >
            <span className="header-cta-text">Discuss your requirement</span>
            <span className="mobile-cta-text">Let’s talk</span>
            <Arrow />
          </button>
        </div>
      </header>
      {measurement === null && (
        <aside className="cookie-notice" aria-label="Cookie preferences">
          <h2>Cookie preferences</h2>
          <p>
            We use a cookie to remember your choice. Website measurement is
            optional.
          </p>
          <div className="cookie-actions">
            <button
              type="button"
              className="button secondary"
              onClick={() => chooseFromNotice(false)}
            >
              Essential only
            </button>
            <button
              type="button"
              className="button primary"
              onClick={() => chooseFromNotice(true)}
            >
              Allow measurement
            </button>
          </div>
          <a href="/privacy">Privacy Policy</a>
        </aside>
      )}
      <main id="main" tabIndex={-1}>
        {body}
      </main>
      <footer className="footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-brand">
              <a href="/" aria-label="Ideastone Technologies home">
                <Logo />
              </a>
              <p>
                Ideas into impact.
                <br />
                Technology with purpose.
              </p>
              <span className="eyebrow">LET’S MOVE FORWARD.</span>
            </div>
            <div>
              <span className="footer-label">EXPLORE</span>
              {nav.slice(0, 5).map(([label, url]) => (
                <a href={url} key={url}>
                  {label}
                </a>
              ))}
            </div>
            <div>
              <span className="footer-label">SOLUTIONS</span>
              <a href="/solutions#ai-services">AI services</a>
              {[softwareServices[0], ...hardwareServices].map((s) => (
                <a href={"/solutions/" + s.slug} key={s.slug}>
                  {s.name}
                </a>
              ))}
            </div>
            <div className="footer-connect">
              <span className="footer-label">START A CONVERSATION</span>
              <a href="mailto:info@ideastone.in">
                info@ideastone.in <Arrow />
              </a>
              <a href="tel:+917339676107">
                +91 73396 76107 <Arrow />
              </a>
              <a className="text-link" href="/contact">
                Discuss your requirement <Arrow />
              </a>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Ideastone Technologies.</span>
            <div>
              <a href="/privacy">Privacy Policy</a>
              <button onClick={() => setPrivacy(true)}>Privacy choices</button>
              <a href="#main">Back to top ↑</a>
            </div>
          </div>
        </div>
      </footer>
      <dialog
        ref={dialog}
        className="privacy-dialog"
        onCancel={() => setPrivacy(false)}
        onClick={(e) => {
          if (e.target === dialog.current) setPrivacy(false);
        }}
      >
        <button
          className="dialog-close"
          onClick={() => setPrivacy(false)}
          aria-label="Close privacy choices"
        >
          ×
        </button>
        <span className="eyebrow">YOUR CHOICE</span>
        <h2>Optional website measurement</h2>
        <p>
          {import.meta.env.VITE_FORM_ENDPOINT
            ? "Visitor measurement is not active on this static website. Your preference is remembered for future configuration."
            : "Help us understand which pages are useful and where the enquiry form could work better. We measure page and form events without collecting your contact details in analytics."}
        </p>
        <p>
          Currently:{" "}
          <strong>{measurement === "yes" ? "enabled" : "off"}</strong>
        </p>
        <div className="dialog-actions">
          <button
            className="button primary"
            onClick={() => chooseMeasurement(true)}
          >
            Allow measurement <Arrow />
          </button>
          <button
            className="button secondary"
            onClick={() => chooseMeasurement(false)}
          >
            Essential only
          </button>
        </div>
        <a href="/privacy">Read the Privacy Policy</a>
      </dialog>
    </>
  );
}
export { App };
if (typeof document !== "undefined") {
  const element = document.getElementById("root");
  if (element.hasChildNodes()) {
    hydrateRoot(element, <App />);
  } else {
    const root = createRoot(element);
    if (/^\/solutions(?:\/|$)/.test(location.pathname)) {
      // Make the incoming service icon available for the first navigation snapshot.
      flushSync(() => root.render(<App />));
    } else {
      root.render(<App />);
    }
  }
}
