import type { Config } from "@measured/puck";
import type { CSSProperties, ReactNode } from "react";
import { Check } from "lucide-react";

type Heading = { title: string; description: string };
export type SectionProps = {
  Features: Heading & { items: { title: string; description: string }[] };
  Statistics: Heading & { items: { value: string; label: string }[] };
  Testimonials: Heading & { items: { quote: string; name: string; role: string }[] };
  FAQ: Heading & { items: { question: string; answer: string }[] };
  ImageText: Heading & {
    imageUrl: string;
    imageAlt: string;
    imageSide: string;
    buttonLabel: string;
    buttonUrl: string;
  };
  Team: Heading & {
    items: { name: string; role: string; bio: string; imageUrl: string; imageAlt: string }[];
  };
};

const muted: CSSProperties = { color: "var(--site-muted)" };
const panel: CSSProperties = {
  backgroundColor: "var(--site-surface)",
  border: "1px solid color-mix(in srgb, var(--site-fg) 15%, transparent)",
  borderRadius: "var(--site-radius)",
};
function Section({ title, description, children }: Heading & { children: ReactNode }) {
  return (
    <section
      className="px-6 py-16 sm:px-10 lg:px-16"
      style={{ backgroundColor: "var(--site-bg)", color: "var(--site-fg)" }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 max-w-2xl">
          {title && <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>}
          {description && (
            <p className="mt-3 leading-relaxed" style={muted}>
              {description}
            </p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
const headings = {
  title: { type: "text" as const, label: "Section title" },
  description: { type: "textarea" as const, label: "Description" },
};

export const sectionComponents: Config<SectionProps>["components"] = {
  Features: {
    label: "Features",
    fields: {
      ...headings,
      items: {
        type: "array",
        label: "Features",
        arrayFields: {
          title: { type: "text", label: "Title" },
          description: { type: "textarea", label: "Description" },
        },
        defaultItemProps: {
          title: "Feature",
          description: "Describe what makes your service different.",
        },
      },
    },
    defaultProps: {
      title: "Why choose us",
      description: "Introduce the benefits of working with your business.",
      items: [
        {
          title: "Personal service",
          description: "Tell visitors how you tailor your service to their needs.",
        },
        { title: "Attention to detail", description: "Explain the care that goes into your work." },
        {
          title: "Easy to get started",
          description: "Describe the first step for a new customer.",
        },
      ],
    },
    render: ({ title, description, items }) => (
      <Section title={title} description={description}>
        <div className="grid gap-6 md:grid-cols-3">
          {items.map((item, i) => (
            <div key={i} className="p-6" style={panel}>
              <Check
                className="mb-4 size-5"
                style={{ color: "var(--site-brand)" }}
                aria-hidden="true"
              />
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed" style={muted}>
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </Section>
    ),
  },
  Statistics: {
    label: "Statistics",
    fields: {
      ...headings,
      items: {
        type: "array",
        label: "Statistics",
        arrayFields: {
          value: { type: "text", label: "Value" },
          label: { type: "text", label: "Label" },
        },
        defaultItemProps: { value: "—", label: "Add a verified business fact" },
      },
    },
    defaultProps: {
      title: "Our business in numbers",
      description: "Replace these examples with your verified figures before publishing.",
      items: [
        { value: "—", label: "Years of experience" },
        { value: "—", label: "Customers served" },
        { value: "—", label: "Team members" },
      ],
    },
    render: ({ title, description, items }) => (
      <Section title={title} description={description}>
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, i) => (
            <div key={i} className="border-l pl-5" style={{ borderColor: "var(--site-brand)" }}>
              <dt className="text-sm" style={muted}>
                {item.label}
              </dt>
              <dd className="mt-2 text-4xl font-semibold">{item.value}</dd>
            </div>
          ))}
        </dl>
      </Section>
    ),
  },
  Testimonials: {
    label: "Testimonials",
    fields: {
      ...headings,
      items: {
        type: "array",
        label: "Testimonials",
        arrayFields: {
          quote: { type: "textarea", label: "Quote" },
          name: { type: "text", label: "Customer name" },
          role: { type: "text", label: "Context or role" },
        },
        defaultItemProps: {
          quote: "Add a real customer quote with their permission.",
          name: "Customer name",
          role: "",
        },
      },
    },
    defaultProps: {
      title: "What our customers say",
      description: "Add genuine customer feedback before publishing.",
      items: [
        {
          quote: "Add a real customer quote with their permission.",
          name: "Customer name",
          role: "",
        },
      ],
    },
    render: ({ title, description, items }) => (
      <Section title={title} description={description}>
        <div className="grid gap-6 md:grid-cols-3">
          {items.map((item, i) => (
            <figure key={i} className="p-6" style={panel}>
              <blockquote className="leading-relaxed">“{item.quote}”</blockquote>
              <figcaption className="mt-5 text-sm">
                <span className="font-semibold">{item.name}</span>
                {item.role && (
                  <span className="mt-1 block" style={muted}>
                    {item.role}
                  </span>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>
    ),
  },
  FAQ: {
    label: "Frequently asked questions",
    fields: {
      ...headings,
      items: {
        type: "array",
        label: "Questions",
        arrayFields: {
          question: { type: "text", label: "Question" },
          answer: { type: "textarea", label: "Answer" },
        },
        defaultItemProps: { question: "Your question", answer: "Your answer" },
      },
    },
    defaultProps: {
      title: "Frequently asked questions",
      description: "Help visitors find the information they need.",
      items: [
        {
          question: "How do I get started?",
          answer: "Describe how customers can contact or book with your business.",
        },
        {
          question: "Where can I find your prices?",
          answer: "Explain your pricing or direct visitors to your services page.",
        },
      ],
    },
    render: ({ title, description, items }) => (
      <Section title={title} description={description}>
        <div className="max-w-3xl">
          {items.map((item, i) => (
            <details
              key={i}
              className="border-b py-5"
              style={{ borderColor: "color-mix(in srgb, var(--site-fg) 18%, transparent)" }}
            >
              <summary
                className="cursor-pointer rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{ outlineColor: "var(--site-brand)" }}
              >
                {item.question}
              </summary>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed" style={muted}>
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </Section>
    ),
  },
  ImageText: {
    label: "Image & text",
    fields: {
      ...headings,
      imageUrl: { type: "text", label: "Image URL" },
      imageAlt: { type: "text", label: "Image description" },
      imageSide: {
        type: "radio",
        label: "Image position",
        options: [
          { label: "Left", value: "left" },
          { label: "Right", value: "right" },
        ],
      },
      buttonLabel: { type: "text", label: "Button text" },
      buttonUrl: { type: "text", label: "Button URL" },
    },
    defaultProps: {
      title: "Our story",
      description: "Share your business story, approach, or a service in more detail.",
      imageUrl: "",
      imageAlt: "",
      imageSide: "left",
      buttonLabel: "",
      buttonUrl: "",
    },
    render: ({ title, description, imageUrl, imageAlt, imageSide, buttonLabel, buttonUrl }) => (
      <section
        className="px-6 py-16 sm:px-10 lg:px-16"
        style={{ backgroundColor: "var(--site-bg)", color: "var(--site-fg)" }}
      >
        <div
          className={`mx-auto grid max-w-6xl items-center gap-10 ${imageUrl ? "md:grid-cols-2" : ""}`}
        >
          {imageUrl && (
            <img
              src={imageUrl}
              alt={imageAlt}
              width={800}
              height={600}
              loading="lazy"
              className={`aspect-[4/3] w-full object-cover ${imageSide === "right" ? "md:order-2" : ""}`}
              style={{ borderRadius: "var(--site-radius)" }}
            />
          )}
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
            <p className="mt-4 whitespace-pre-line leading-relaxed" style={muted}>
              {description}
            </p>
            {buttonLabel && buttonUrl && (
              <a
                href={buttonUrl}
                className="mt-6 inline-flex px-6 py-3 text-sm font-semibold"
                style={{
                  backgroundColor: "var(--site-brand)",
                  color: "var(--site-bg)",
                  borderRadius: "var(--site-radius)",
                }}
              >
                {buttonLabel}
              </a>
            )}
          </div>
        </div>
      </section>
    ),
  },
  Team: {
    label: "Team",
    fields: {
      ...headings,
      items: {
        type: "array",
        label: "Team members",
        arrayFields: {
          name: { type: "text", label: "Name" },
          role: { type: "text", label: "Role" },
          bio: { type: "textarea", label: "Biography" },
          imageUrl: { type: "text", label: "Photo URL" },
          imageAlt: { type: "text", label: "Photo description" },
        },
        defaultItemProps: {
          name: "Team member",
          role: "Role",
          bio: "Introduce this team member.",
          imageUrl: "",
          imageAlt: "",
        },
      },
    },
    defaultProps: {
      title: "Meet the team",
      description: "Introduce the people behind your business.",
      items: [
        {
          name: "Team member",
          role: "Role",
          bio: "Introduce this team member.",
          imageUrl: "",
          imageAlt: "",
        },
      ],
    },
    render: ({ title, description, items }) => (
      <Section title={title} description={description}>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <article key={i} className="overflow-hidden" style={panel}>
              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.imageAlt || item.name}
                  width={600}
                  height={600}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              )}
              <div className="p-6">
                <h3 className="text-lg font-semibold">{item.name}</h3>
                <p className="mt-1 text-sm" style={{ color: "var(--site-brand)" }}>
                  {item.role}
                </p>
                <p className="mt-3 text-sm leading-relaxed" style={muted}>
                  {item.bio}
                </p>
              </div>
            </article>
          ))}
        </div>
      </Section>
    ),
  },
};
