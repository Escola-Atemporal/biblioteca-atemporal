import "server-only";

type Lesson = {
  title: string;
  reading: string;
  situation: string[];
  questions: string[];
  result: string;
  plan: string[];
};

export type Reading = { title: string; url: string; description: string };
type Course = {
  intro: string;
  lessons: Lesson[];
  materials: Reading[];
  references: Reading[];
  criteria: string[];
  followUp: string;
  followQuestions: string[];
  continuation: string;
  nextResources: Reading[];
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function listOf<T>(value: unknown, check: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.length > 0 && value.every(check);
}

function lesson(value: unknown): value is Lesson {
  return record(value) && text(value.title) && text(value.reading) && text(value.result)
    && listOf(value.situation, text) && listOf(value.questions, text) && listOf(value.plan, text);
}

function reading(value: unknown): value is Reading {
  return record(value) && text(value.title) && text(value.description)
    && text(value.url) && value.url.startsWith("https://") && URL.canParse(value.url);
}

// The editorial draft and institutional file links are private service configuration.
export function getLetramentoIA(): Course | null {
  try {
    const value: unknown = JSON.parse(process.env.BIBLIOTECA_LETRAMENTO_IA ?? "null");
    if (!record(value) || !text(value.intro) || !listOf(value.lessons, lesson) || value.lessons.length !== 4
      || !listOf(value.materials, reading) || !listOf(value.references, reading)
      || !listOf(value.criteria, text) || !text(value.followUp) || !listOf(value.followQuestions, text)
      || !text(value.continuation) || !listOf(value.nextResources, reading)) return null;
    return {
      intro: value.intro, lessons: value.lessons, materials: value.materials, references: value.references,
      criteria: value.criteria, followUp: value.followUp, followQuestions: value.followQuestions,
      continuation: value.continuation, nextResources: value.nextResources,
    };
  } catch {
    return null;
  }
}
