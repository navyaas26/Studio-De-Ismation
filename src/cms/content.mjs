import { z } from "zod";

export const disciplines = ["Architecture", "Interiors"];
export const sectors = ["Residential", "Commercial", "Hospitality"];

const teamDefaults = {
  teamTitle: "Team / Founder", founderName: "Founder Name", founderRole: "Principal Architect",
  founderBio: "", founderPortrait: "", founderPortraitAlt: ""
};
const processDefaults = {
  processTitle: "Process",
  processFirstTitle: "Understanding the brief",
  processFirst: "We start with the people who will use the space, the site, and the brief.",
  processSecondTitle: "Developing the design",
  processSecond: "We develop the concept through plans, materials, and details."
};
const addedFieldDefaults = { ...teamDefaults, ...processDefaults };

export const pageFields = {
  home: [
    ["headline", "Headline"], ["intro", "Introduction", true],
    ["philosophyTitle", "Philosophy heading"], ["statement", "Philosophy statement", true],
    ["philosophy", "Philosophy text", true]
  ],
  about: [
    ["title", "Page heading"], ["intro", "Introduction", true],
    ["whoTitle", "First section heading"], ["who", "First section text", true],
    ["whyTitle", "Second section heading"], ["why", "Second section text", true],
    ["teamTitle", "Team section heading"], ["founderName", "Founder name"], ["founderRole", "Founder role"],
    ["founderPortrait", "Founder portrait", "image"], ["founderPortraitAlt", "Founder portrait description"],
    ["founderBio", "Founder bio", true]
  ],
  services: [
    ["title", "Page heading"], ["intro", "Introduction", true], ["label", "Section label"],
    ["architectureTitle", "Architecture heading"], ["architecture", "Architecture text", true],
    ["architectureList", "Architecture services (one per line)", true],
    ["interiorsTitle", "Interiors heading"], ["interiors", "Interiors text", true],
    ["interiorsList", "Interiors services (one per line)", true],
    ["processTitle", "Process section heading"], ["processFirstTitle", "First step heading"],
    ["processFirst", "First step description", true], ["processSecondTitle", "Second step heading"],
    ["processSecond", "Second step description", true]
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
const image = z.string().regex(/^\/(design\/project-[1-8](?:\.png|-[2-4]\.webp)|design\/project-3-portrait-(?:stair|window-seat)\.webp|media\/[a-f0-9-]{36})$/);

function pageFieldSchema(key, format) {
  if (format === "image") return z.union([z.literal(""), image]).default(addedFieldDefaults[key]);
  if (key.endsWith("Url")) return optionalUrl;
  if (key.endsWith("Email") || key === "email") return z.union([z.literal(""), z.email()]);
  return Object.hasOwn(addedFieldDefaults, key) ? optionalText.default(addedFieldDefaults[key]) : optionalText;
}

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
    page, z.object(Object.fromEntries(fields.map(([key, , format]) => [key, pageFieldSchema(key, format)])))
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

const examplePhotoDescriptions = [
  [
    "Timber veranda overlooking a planted courtyard and brick house",
    "Veranda seating beside wooden columns and tropical planting",
    "Living room opening directly onto the courtyard garden",
    "Stone steps and a leafy planter beside a sunlit brick wall"
  ],
  [
    "Brick townhouse with deep-set windows and a perforated brick screen",
    "Shaded entrance framed by brick latticework and greenery",
    "Upper brick facade with a planted balcony seen through trees",
    "Terrace seating beneath a brick screen that filters the sunlight"
  ],
  [
    "Double-height living room with oak details and tall garden windows",
    "Linen sofas and timber chairs beneath an open mezzanine"
  ],
  [
    "Low-roofed timber retreat set among dense hillside planting",
    "Shaded veranda beneath deep timber roof eaves",
    "Open lounge looking out toward the green hillside",
    "Stone threshold and timber posts beside tropical foliage"
  ],
  [
    "Shared timber worktables beside tall windows in an open studio",
    "Olive upholstered bench and a woven chair in a quiet work nook",
    "Glazed meeting room with timber walls and green seating",
    "Sunlit timber work surface beside a planted window ledge"
  ],
  [
    "Warm plaster guest room with timber doors opening to a tropical garden",
    "Shaded lounge with woven seating and garden views",
    "Tropical planting framed by a timber opening from inside the room",
    "Teak, woven textures and pale stone at a garden-side threshold"
  ],
  [
    "Two-storey concrete studio with tall windows and a glazed corner entrance",
    "Glass-fronted workspace beside a planted sidewalk",
    "View through the glazed entrance toward the studio stairs",
    "Greenery and dappled shadows along the concrete frontage"
  ],
  [
    "Daylit interior courtyard framed by pale plaster and stone",
    "Quiet seating area beside the central lightwell",
    "Stairway lit by a shaft of natural light",
    "Shadows across a pale stone threshold beside a courtyard tree"
  ]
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
      whyTitle: "Why us?", why: "We look for clear ideas that hold up at every scale, from the way a building meets the street to the detail of a handle.",
      ...teamDefaults
    },
    services: {
      title: "What we do",
      intro: "Our work spans buildings and interiors, with a focus on how each project can respond to its setting and its uses.",
      label: "Services",
      architectureTitle: "Architecture", architecture: "Design for residential, commercial, and hospitality projects.",
      architectureList: "Concept design\nDesign development\nConstruction documentation",
      interiorsTitle: "Interiors", interiors: "Interior design grounded in layout, material, and light.",
      interiorsList: "Space planning\nMaterials and finishes\nFurniture and lighting",
      ...processDefaults
    },
    contact: {
      title: "Get in touch", intro: "Tell us a little about your project and where you are in the process.",
      projectEmail: "projects@example.com", email: "studio@example.com", phone: "",
      address: "Bengaluru, India", social: "Instagram", socialUrl: "", mapUrl: ""
    }
  },
  projects: examples.map(([name, discipline, sector, description, location, area], index) => {
    const imageBase = `/design/project-${index + 1}`;
    const cover = `${imageBase}.png`;
    const photos = examplePhotoDescriptions[index];
    const gallery = photos.map((alt, photoIndex) => ({
      src: photoIndex === 0 ? cover : `${imageBase}-${photoIndex + 1}.webp`,
      alt
    }));
    if (name === "A Quiet Interior") {
      gallery.splice(1, 0,
        { src: `${imageBase}-portrait-stair.webp`, alt: "Portrait view of timber stairs and a dark railing beside tall windows" },
        { src: `${imageBase}-portrait-window-seat.webp`, alt: "Portrait view of a linen window seat with an open book and a slatted oak screen" }
      );
    }
    return {
      slug: name.toLowerCase().replaceAll(" ", "-"), name, discipline, sector, description, location, area,
      completion: "2025", cover, coverAlt: photos[0],
      gallery
    };
  })
};
