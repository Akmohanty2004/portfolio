import profilePhoto from "../assets/Picture1.jpg";
import fullBodyPhoto from "../assets/image.png";
import resumePdf from "../assets/Ashis_Kumar_Mohanty.pdf";

import daySunriseMountains from "../assets/scenes/day_sunrise_mountains.jpg";
import dayMeadowBirds from "../assets/scenes/day_meadow_birds.jpg";
import nightNebulaPlanet from "../assets/scenes/night_nebula_planet.jpg";
import nightOrbitalPlatform from "../assets/scenes/night_orbital_platform.jpg";
import nightSpiralGalaxy from "../assets/scenes/night_spiral_galaxy.jpg";
import holoGalleryCards from "../assets/scenes/holo_gallery_cards.jpg";
import projectsShowcaseGrid from "../assets/scenes/projects_showcase_grid.jpg";

export const SCENE_ART = {
  daySunriseMountains,
  dayMeadowBirds,
  nightNebulaPlanet,
  nightOrbitalPlatform,
  nightSpiralGalaxy,
  holoGalleryCards,
  projectsShowcaseGrid,
};

export const PROFILE = {
  name: "Ashis Kumar Mohanty",
  brandShort: "AKM",
  heroSubtitle: "MERN Stack Developer Student",
  heroDesignation: "MERN Stack Developer | Software Engineer | AI/ML Enthusiast",
  heroTagline: "Turning Ideas Into Reality Through Code.",
  typingRoles: [
    "MERN Stack Developer",
    "Frontend Developer",
    "Software Engineer",
    "AI/ML Enthusiast",
  ],
  summary:
    "Passionate B.Tech Computer Science graduate with hands-on experience in React.js, JavaScript, Tailwind CSS, Python, and AI/ML projects. Skilled in building responsive web applications and intelligent solutions, with a strong interest in learning new technologies and solving real-world problems. Eager to contribute, grow, and make an impact in a professional software development environment.",
  email: "ashiskumarmohanty738@gmail.com",
  phone: "+91 9938776630",
  phoneHref: "tel:+919938776630",
  whatsappNumber: "919938776630",
  location: "Bhubaneswar, Odisha, India",
  linkedin: "https://www.linkedin.com/in/ashis-kumar-mohanty-5340122ab",
  github: "https://github.com/Akmohanty2004",
  portfolioUrl: "https://myprotfolioashis.netlify.app/",
  languages: ["English", "Hindi", "Odia"],
  photo: profilePhoto,
  fullBodyPhoto,
  resumePdf,
  resumeFileName: "Ashis_Kumar_Mohanty_Resume.pdf",
};

export const NAV_SECTIONS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "education", label: "Education" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "certifications", label: "Certifications" },
  { id: "contact", label: "Contact" },
  { id: "thankyou", label: "Thank You" },
];

export const EDUCATION = {
  degree: "Bachelor of Technology (B.Tech)",
  branch: "Computer Science Engineering",
  college: "Gandhi Institute for Technology (GIFT Autonomous)",
  location: "Bhubaneswar, Odisha, India.",
  duration: "2022–2026",
  cgpa: "8.30",
  highlights: [
    "Data Structures & Algorithms",
    "Database Management Systems",
    "Operating Systems & Networks",
    "Full-Stack Web & AI/ML Engineering",
  ],
};

export const INTERNSHIPS = [
  {
    id: "asp-ol-media",
    badge: "EXPERIENCE 01",
    company: "ASP OL MEDIA PVT. LTD.",
    location: "Nagpur",
    duration: "2025–2026",
    position: "Software Engineer Intern",
    theme: "email",
    color: "#38bdf8",
    description:
      "Worked with different email marketing tools, including SMTP, BIRD, and UNLAYER, for testing and designing email templates for foreign clients.",
    tools: ["SMTP", "BIRD", "UNLAYER", "Client Email Systems"],
  },
  {
    id: "techzex",
    badge: "EXPERIENCE 02",
    company: "Techzex Pvt. Ltd.",
    location: "Bhubaneswar",
    duration: null,
    position: "EdTech Research Intern",
    theme: "calculator",
    color: "#a855f7",
    description:
      "Evaluated the impact of educational technology on academic performance. Tested the hypothesis that providing scientific calculators improves undergraduate first-year students' formal reasoning skills, analyzing student outcomes to deliver data-driven insights for STEM curriculum enhancement.",
    tools: ["Scientific Calculators", "Educational Analytics", "STEM Insights"],
  },
  {
    id: "cttc",
    badge: "EXPERIENCE 03",
    company: "Central Tool Room & Training Centre",
    location: "Bhubaneswar",
    duration: null,
    position: "Computer Vision Intern",
    theme: "vision",
    color: "#22d3ee",
    description:
      "Developed a computer vision model to detect and classify five distinct object types. Managed the data engineering lifecycle, curated a 1,000-image dataset, and optimized webcam hardware and lighting conditions to maximize real-time visualization and accuracy.",
    tools: ["Python", "OpenCV", "1,000-Image Dataset", "Webcam Optimization"],
  },
];

export const PROJECTS = [
  {
    id: "face-detection",
    badge: "PROJECT 01",
    title: "Face Detection Model",
    category: "AI & Machine Learning",
    technologies: ["Python", "OpenCV", "Machine Learning"],
    color: "#38bdf8",
    description:
      "Developed a Face Detection Model using Python, OpenCV, and Machine Learning techniques. Collected and processed image datasets to train and test the model for accurate face detection. Utilized a webcam for real-time face recognition and detection under different lighting conditions, improving the model's performance and visualization. The system can identify and track faces efficiently, making it suitable for attendance, security, and monitoring applications.",
    artwork: nightOrbitalPlatform,
    images: [
      "https://assets.unlayer.com/projects/0/1781098169310-0f977463-4d12-4590-9c84-54411dc59f63.jpeg",
    ],
    liveDemo: null,
    githubFrontend: null,
    githubBackend: null,
    githubRepo: null,
  },
  {
    id: "object-detection",
    badge: "PROJECT 02",
    title: "Object Detection Model",
    category: "AI & Machine Learning",
    technologies: ["Python", "Computer Vision", "Webcam"],
    color: "#f472b6",
    description:
      "Created an object detection model using collected datasets. Collected approximately 200 images per object across five different object types. Used a webcam for better visualization and proper lighting conditions.",
    artwork: nightNebulaPlanet,
    images: [
      "https://assets.unlayer.com/projects/0/1781098353034-4526e49d-87fc-40fa-9432-82ada3d48471.jpeg",
      "https://upload.wikimedia.org/wikipedia/commons/3/38/Detected-with-YOLO--Schreibtisch-mit-Objekten.jpg",
    ],
    liveDemo: null,
    githubFrontend: null,
    githubBackend: null,
    githubRepo: null,
  },
  {
    id: "exam-management",
    badge: "PROJECT 03",
    title: "Exam Management System (ExamHub)",
    category: "Full-Stack MERN Application",
    technologies: ["MongoDB", "Express.js", "React.js", "Node.js"],
    color: "#10b981",
    description:
      "The platform delivers comprehensive assessment management with three role-based dashboards, webcam-proctored exams, automated grading, and real-time violation detection.",
    features: [
      "JWT authentication & OTP verification",
      "Question bank with multiple file import options",
      "Interactive analytics charts & certificate generation",
      "PDF and Excel reporting & scheduled result publishing",
      "Exam creation with customizable security settings",
    ],
    artwork: projectsShowcaseGrid,
    images: [
      "https://assets.unlayer.com/projects/0/1783622250379-Screenshot%202026-07-03%20204027.png",
      "https://assets.unlayer.com/projects/0/1783622866065-graph.png",
      "https://assets.unlayer.com/projects/0/1783622213998-profile.png",
      "https://assets.unlayer.com/projects/0/1783622679337-Screenshot%202026-07-10%20001333.png",
    ],
    liveDemo: "https://online-exam-platform-frontend-zerv.vercel.app/login",
    backendApi: "https://online-exam-platform-server.vercel.app/",
    githubFrontend: "https://github.com/Akmohanty2004/Online_Exam_Platform_Frontend",
    githubBackend: "https://github.com/Akmohanty2004/Online_Exam_Platform_Server",
  },
  {
    id: "gaming-website",
    badge: "PROJECT 04",
    title: "Responsive Gaming Website",
    category: "Frontend Development",
    technologies: ["HTML5", "CSS3", "JavaScript", "React.js", "Tailwind CSS"],
    color: "#a855f7",
    description:
      "Designed and developed a responsive gaming website to showcase projects, skills, and achievements. Built a clean, responsive interface using React and Tailwind, added smooth navigation between sections, and organized content for easy readability.",
    artwork: holoGalleryCards,
    images: [],
    liveDemo: null,
    githubFrontend: null,
    githubBackend: null,
  },
  {
    id: "waste-management",
    badge: "PROJECT 05",
    title: "Waste Management System (Bharat Fix)",
    category: "Full-Stack MERN Application",
    technologies: ["MongoDB", "Express.js", "React.js", "Node.js"],
    color: "#22d3ee",
    description:
      "Developed a Waste Management System using the MERN stack featuring civic waste reporting with location & photo, cleaner job acceptance, verification workflow, and transparent automated payment distribution.",
    features: [
      "Waste reporting with location & photo + cleaner job acceptance",
      "Verification system & secure authentication",
      "Payment distribution: 90% cleaners · 8% platform · 2% reward points",
      "Wallet management, points redemption, AI chatbot & admin analytics",
    ],
    artwork: nightSpiralGalaxy,
    images: [
      "https://assets.unlayer.com/projects/0/1781036074405-Screenshot%202026-05-15%20010813.png",
      "https://assets.unlayer.com/projects/0/1781036272130-Screenshot%202026-05-15%20011439.png",
      "https://assets.unlayer.com/projects/0/1781036312765-Screenshot%202026-05-15%20011208.png",
      "https://assets.unlayer.com/projects/0/1781036385079-Screenshot%202026-05-15%20011254.png",
    ],
    liveDemo: null,
    githubFrontend: null,
    githubBackend: null,
  },
];

export const CERTIFICATIONS = [
  {
    title: "Industrial 4.0 and IoT",
    issuer: "NPTEL Online Certification — IIT Kharagpur",
    badge: "IIT Kharagpur",
    color: "#38bdf8",
    icon: "🏆",
  },
  {
    title: "Embedded System Design",
    issuer: "NPTEL Online Certification — IIT Kharagpur",
    badge: "IIT Kharagpur",
    color: "#a855f7",
    icon: "🥇",
  },
  {
    title: "CISCO Networking Academy",
    issuer: "Course completed at GIFT (Autonomous), Bhubaneswar",
    badge: "CISCO",
    color: "#10b981",
    icon: "🌐",
  },
];
