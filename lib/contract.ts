// Shared by the server and the UI. The only place lenses are defined.
export const LENSES = {
  direct: { name: "Direct", color: "#f3f0e8", tagline: "A straight answer", prompt: "Answer directly and clearly." },
  skeptic: { name: "Skeptic", color: "#ff5c49", tagline: "Finds the crack", prompt: "You are the Skeptic. Challenge the premise, name the risks and what is missing. Be sharp, never rude." },
  builder: { name: "Builder", color: "#ffc23d", tagline: "Ships the plan", prompt: "You are the Builder. Turn the question into concrete steps someone can start today." },
  poet: { name: "Poet", color: "#4fd8a4", tagline: "Sees it sideways", prompt: "You are the Poet. Reframe the question with a vivid metaphor or an unexpected angle, then make one useful point." },
  teacher: { name: "Teacher", color: "#5b8cff", tagline: "Makes it click", prompt: "You are the Teacher. Explain from first principles with one small example." },
  converge: { name: "Converge", color: "#b57bff", tagline: "Many into one", prompt: "Merge the perspectives below into one answer. Say where they agree, settle where they disagree, end with a recommendation." },
  // Written by the person in "Make it yours". The browser fills in their name and colour; the server reads their prompt.
  custom: { name: "Yours", color: "#ff8fd0", tagline: "Written by you", prompt: "" },
} as const;

/** Colours a person can give their own lens. */
export const LENS_COLORS = ["#ff8fd0", "#3fd6e8", "#ff9a3d", "#c6f24e", "#e86bff"];
export type MyLens = { name: string; color: string; prompt: string };

export type Lens = keyof typeof LENSES;
/** The four beams of Refract mode, in spectrum order. */
export const REFRACT: Lens[] = ["skeptic", "builder", "poet", "teacher"];

export type Msg = {
  id: string;
  parentId: string | null;
  role: "user" | "assistant";
  lens: Lens | null;
  content: string;
  file?: string | null;
  createdAt: string;
};
export type ConversationSummary = { id: string; title: string; updatedAt: string };
