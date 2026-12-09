import { z } from "zod";

export const disciplines = ["Architecture", "Interiors"];
export const sectors = ["Residential", "Commercial", "Hospitality"];
export const pageFields = {
  home: [
    ["headline", "Headline"], ["intro", "Introduction", true],
    ["philosophyTitle", "Philosophy heading"], ["statement", "Philosophy statement", true],
    ["philosophy", "Philosophy text", true]
  ],
  about: [
    ["title", "Page heading"], ["intro", "Introduction", true],
    ["whoTitle", "First section heading"], ["who", "First section text", true],
    ["whyTitle", "Second section heading"], ["why", "Second section text", true]
  ],
  services: [
    ["title", "Page heading"], ["intro", "Introduction", true], ["label", "Section label"],
    ["architectureTitle", "Architecture heading"], ["architecture", "Architecture text", true],
    ["architectureList", "Architecture services (one per line)", true],
    ["interiorsTitle", "Interiors heading"], ["interiors", "Interiors text", true],
    ["interiorsList", "Interiors services (one per line)", true]
  ],
  contact: [
    ["title", "Page heading"], ["intro", "Introduction", true],
    ["projectEmail", "New-project email"], ["email", "General enquiries email"],
    ["phone", "Phone number"], ["address", "Address", true],
    ["social", "Social link label"], ["socialUrl", "Social URL"], ["mapUrl", "Map URL"]
  ]
};

const text = z.string().trim().min(1).max(5000);
const optionalText = z.string().trim().max(5000);
const optionalUrl = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);
const image = z.string().regex(/^\/(design\/project-[1-8]\.png|media\/[a-f0-9-]{36})$/);

export const projectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  name: text, discipline: z.enum(disciplines), sector: z.enum(sectors), description: text,
  location: optionalText, area: optionalText, completion: optionalText,
  cover: image, coverAlt: text,
  gallery: z.array(z.object({ src: image, alt: text })).max(40)
});

export const contentSchema = z.object({
  revision: z.number().int().nonnegative(),
  pages: z.object(Object.fromEntries(Object.entries(pageFields).map(([page, fields]) => [
    page, z.object(Object.fromEntries(fields.map(([key]) => [key,
      key.endsWith("Url") ? optionalUrl : key.endsWith("Email") || key === "email"
        ? z.union([z.literal(""), z.email()]) : optionalText])))
  ]))),
  projects: z.array(projectSchema).max(200)
}).refine(({ projects }) => new Set(projects.map(({ slug }) => slug)).size === projects.length, {
  path: ["projects"], message: "Project URLs must be unique."
});

const examples = [
  ["Courtyard House", "Architecture", "Residential", "A shaded veranda opens onto a planted courtyard, bringing daylight and cross-ventilation into the rooms around it.", "Bengaluru", "2,400 sq ft"],
  ["The Brick House", "Architecture", "Residential", "A layered brick façade creates places for planting and shade while giving each floor a distinct relationship to the street.", "Bengaluru", "4,600 sq ft"],
  ["A Quiet Interior", "Interiors", "Residential", "A double-height living room brings everyday spaces together. Timber details and pale finishes carry light through the house.", "Mysuru", "1,800 sq ft"],
  ["Veranda Retreat", "Architecture", "Hospitality", "Deep roof overhangs and a generous veranda make outdoor living possible throughout the year.", "Coorg", "5,200 sq ft"],
  ["The Workroom", "Interiors", "Commercial", "Shared worktables and informal corners create space for concentrated work and conversation.", "Bengaluru", "3,100 sq ft"],
  ["Garden Rooms", "Interiors", "Hospitality", "Rooms are arranged around outdoor spaces, with tactile finishes and shaded openings connecting the interior to the garden.", "Goa", "3,800 sq ft"],
  ["Corner Studio", "Architecture", "Commercial", "An adaptable plan and a clearly marked corner entrance create a flexible workspace at street level.", "Bengaluru", "4,200 sq ft"],
  ["Lightwell House", "Interiors", "Residential", "A restrained palette gives daylight room to change the character of the interior throughout the day.", "Bengaluru", "2,100 sq ft"]
];

export const seed = {
  revision: 0,
  pages: {
    home: {
      headline: "Beauty lies in clarity",
      intro: "An architecture and interiors studio exploring the relationship between people, materials, and the places they inhabit.",
      philosophyTitle: "Philosophy",
      statement: "Clarity begins with understanding how a place is used.",
      philosophy: "We look closely at context, light, and the small rituals of everyday life. Our work explores how considered materials and simple forms can make a place feel more at home in its surroundings."
    },
    about: {
      title: "About the studio",
      intro: "Studio De Ismation explores architecture and interiors through a close reading of place, material, and daily life.",
      whoTitle: "Who are we?", who: "We approach each commission through conversation, observation, and drawing. This exhibition of sample work shows the kinds of spaces the portfolio is designed to present.",
      whyTitle: "Why us?", why: "We look for clear ideas that hold up at every scale, from the way a building meets the street to the detail of a handle."
    },
    services: {
      title: "What we do",
      intro: "Our work spans buildings and interiors, with a focus on how each project can respond to its setting and its uses.",
      label: "Services",
      architectureTitle: "Architecture", architecture: "Design for residential, commercial, and hospitality projects.",
      architectureList: "Concept design\nDesign development\nConstruction documentation",
      interiorsTitle: "Interiors", interiors: "Interior design grounded in layout, material, and light.",
      interiorsList: "Space planning\nMaterials and finishes\nFurniture and lighting"
    },
    contact: {
      title: "Get in touch", intro: "Tell us a little about your project and where you are in the process.",
      projectEmail: "projects@example.com", email: "studio@example.com", phone: "",
      address: "Bengaluru, India", social: "Instagram", socialUrl: "", mapUrl: ""
    }
  },
  projects: examples.map(([name, discipline, sector, description, location, area], index) => {
    const cover = "/design/project-" + (index + 1) + ".png";
    return {
      slug: name.toLowerCase().replaceAll(" ", "-"), name, discipline, sector, description, location, area,
      completion: "2025", cover, coverAlt: name + " reference image",
      gallery: [0, 1, 2, 3].map(offset => ({
        src: "/design/project-" + ((index + offset) % examples.length + 1) + ".png",
        alt: "Sample portfolio image " + (offset + 1)
      }))
    };
  })
};
