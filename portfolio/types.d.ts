declare const BUNDLE: Readonly<Record<string, string>>;
declare module "*/src/constants/index.js" {
  export const projects: Array<{
    name: string;
    description: string;
    image: string;
    tags: { name: string }[];
    live_link: string;
    source_code_link: string;
  }>;
  export const experiences: Array<{
    title: string;
    company_name: string;
    date: string;
    points: string[];
  }>;
  export const testimonials: Array<{
    name: string;
    designation: string;
    company: string;
    testimonial: string;
  }>;
  export const technologies: { name: string }[];
  export const services: { title: string }[];
}
