import type { User, Vendor } from "./types";

/** Demo accounts for local mode. In AWS mode these come from Cognito instead. */
export const SEED_USERS: User[] = [
  { id: "u-aarav", name: "Aarav Mehta", email: "aarav@example.com", role: "CUSTOMER" },
  { id: "u-meera", name: "Meera Iyer", email: "meera@example.com", role: "CUSTOMER" },
  { id: "u-pinecone", name: "Pinecone & Co.", email: "hello@pinecone.example", role: "VENDOR" },
  { id: "u-hearth", name: "Hearth & Holly", email: "hello@hearth.example", role: "VENDOR" },
  { id: "u-frostline", name: "Frostline Studio", email: "hello@frostline.example", role: "VENDOR" },
  { id: "u-tinsel", name: "The Tinsel Shed", email: "hello@tinselshed.example", role: "VENDOR" },
];

const RED_GOLD = ["#c8283f", "#e2a93b", "#f2b63c", "#fbfdfd"];
const ICE = ["#7fc4e8", "#d5dde2", "#fbfdfd", "#4a8fc0"];
const MAXI = ["#c8283f", "#2e7d5b", "#f2b63c", "#d5dde2", "#7fc4e8"];
const WARM = ["#e2a93b", "#c8283f", "#ffd98a"];

export const SEED_VENDORS: Vendor[] = [
  {
    id: "v-pinecone",
    ownerId: "u-pinecone",
    name: "Pinecone & Co.",
    tagline: "Classic reds and golds, lights wired by hand.",
    city: "Bengaluru",
    email: "hello@pinecone.example",
    phone: "+91 98450 00001",
    makingCharge: 1200,
    turnaroundDays: 4,
    portfolio: [
      { id: "p1", caption: "Family tree, 6 ft", art: { seed: 11, palette: RED_GOLD } },
      { id: "p2", caption: "Office lobby", art: { seed: 12, palette: RED_GOLD } },
      { id: "p3", caption: "Gold-only tabletop", art: { seed: 13, palette: WARM } },
    ],
  },
  {
    id: "v-hearth",
    ownerId: "u-hearth",
    name: "Hearth & Holly",
    tagline: "Big, loud, loving trees for big living rooms.",
    city: "Mumbai",
    email: "hello@hearth.example",
    phone: "+91 98200 00002",
    makingCharge: 1800,
    turnaroundDays: 6,
    portfolio: [
      { id: "p1", caption: "Maximalist 7 ft", art: { seed: 21, palette: MAXI } },
      { id: "p2", caption: "Green and gold", art: { seed: 22, palette: MAXI } },
      { id: "p3", caption: "Kids' corner tree", art: { seed: 23, palette: MAXI } },
      { id: "p4", caption: "Candy cane special", art: { seed: 24, palette: RED_GOLD } },
    ],
  },
  {
    id: "v-frostline",
    ownerId: "u-frostline",
    name: "Frostline Studio",
    tagline: "Icy blues, silver, and a lot of restraint.",
    city: "New Delhi",
    email: "hello@frostline.example",
    phone: "+91 98100 00003",
    makingCharge: 1500,
    turnaroundDays: 5,
    portfolio: [
      { id: "p1", caption: "Silver and ice", art: { seed: 31, palette: ICE } },
      { id: "p2", caption: "Minimal 5 ft", art: { seed: 32, palette: ICE } },
      { id: "p3", caption: "Apartment balcony", art: { seed: 33, palette: ICE } },
    ],
  },
  {
    id: "v-tinsel",
    ownerId: "u-tinsel",
    name: "The Tinsel Shed",
    tagline: "Fast, friendly, and easy on the wallet.",
    city: "Kolkata",
    email: "hello@tinselshed.example",
    phone: "+91 98300 00004",
    makingCharge: 900,
    turnaroundDays: 3,
    portfolio: [
      { id: "p1", caption: "Park Street classic", art: { seed: 41, palette: RED_GOLD } },
      { id: "p2", caption: "Midnight-mass tree", art: { seed: 42, palette: WARM } },
    ],
  },
];
