import { SVG } from "./svg";

export const SKILLS = [
  { name: "Python", color: "#387EB8", group: "Programming Languages", svg: SVG.PY },
  { name: "JavaScript", color: "#F7DF1E", group: "Programming Languages", svg: SVG.JS },

  { name: "HTML5", color: "#E34F26", group: "Frontend", svg: SVG.HTML5 },
  { name: "CSS3", color: "#1572B6", group: "Frontend", svg: SVG.CSS3 },
  { name: "React.js", color: "#61DAFB", group: "Frontend", svg: SVG.REACT },
  { name: "Tailwind CSS", color: "#38BDF8", group: "Frontend", svg: SVG.TW },
  { name: "Bootstrap", color: "#7952B3", group: "Frontend", svg: SVG.BS },

  { name: "Node.js", color: "#3C873A", group: "Backend", svg: SVG.NODE },
  { name: "Express.js", color: "#94A3B8", group: "Backend", svg: SVG.EXPRESS },

  { name: "MongoDB", color: "#47A248", group: "Database", svg: SVG.MONGO },
  { name: "MySQL", color: "#00758F", group: "Database", svg: SVG.MYSQL },

  { name: "Git", color: "#F05032", group: "Tools", svg: SVG.GIT },
  { name: "Visual Studio Code", color: "#007ACC", group: "Tools", svg: SVG.VSCODE },
  { name: "Postman", color: "#FF6C37", group: "Tools", svg: SVG.POSTMAN },
];

export const SKILL_CATEGORIES = [
  { id: "Programming Languages", accent: "#38bdf8", desc: "Core problem-solving & scripting languages" },
  { id: "Frontend", accent: "#a855f7", desc: "Responsive UI engineering & modern styling" },
  { id: "Backend", accent: "#10b981", desc: "REST APIs, JWT auth & server runtimes" },
  { id: "Database", accent: "#0ea5e9", desc: "NoSQL document & relational SQL stores" },
  { id: "Tools", accent: "#f59e0b", desc: "Version control, IDE & API testing workflows" },
];
