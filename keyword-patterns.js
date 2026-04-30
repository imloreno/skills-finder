(() => {
   function escapeRegexValue(value) {
      return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
   }

   function buildKeywordPatterns(keywords) {
      return Object.freeze(
         [...keywords]
            .sort((left, right) => right.length - left.length)
            .map(
               (keyword) =>
                  new RegExp(
                     `(?<![\\p{L}\\p{N}])${escapeRegexValue(keyword)}(?![\\p{L}\\p{N}])`,
                     "giu",
                  ),
            ),
      );
   }

   const POSITIVE_WORD_PATTERNS = buildKeywordPatterns([
      "FullStack",
      "Full-Stack",
      "Next.js",
      "Front-End",
      "Tailwind",
      "MySQL",
      "Postgres",
      "Docker",
      "CI/CD",
      "Full Stack",
      "TypeScript",
      "React.js",
      "React",
      "React Native",
      "Java",
      "Spring",
      "Boot",
      "PostgreSQL",
      "MongoDB",
      "JavaScript",
      "Redux",
      "Python",
      "Django",
      "AWS",
      "EC2",
      "Aurora",
      "RDS",
      "DynamoDB",
      "Lambdas",
      "Microservices",
      "Serverless",
      "Architecture",
      "Micro-frontend",
      "Frontend",
      "Development",
      "Backend",
      "Spec-driven",
      "SDD",
      "Database",
      "Migration",
      "Legacy",
      "System",
      "Reports",
      "Dashboard",
      "Performance",
      "Optimization",
      "Application",
      "Production",
      "On-call",
      "React",
      "Chart",
      "Library",
      "Remote",
      "US",
      "HTML",
      "CSS",
      "Tailwind",
      "LATAM",
      "Timezone",
      "English",
      "B2",
      "Spanish",
      "Certifications",
      "Senior",
      "Self-taught",
   ]);

   const NEGATIVE_WORD_PATTERNS = buildKeywordPatterns([
      "Angular",
      "assure",
      "Azure",
      "Kubernetes",
      "vue",
      "rust",
      "swift",
      "c++",
      "c#",
      "Tech Lead",
      "Tech-Lead",
      "Technical Lead",
      "Team Lead",
      "Golang",
      ".net",
      "PHP",
      "Kotlin",
      "Android",
      "iOS",
      "mobile",
      "prisma",
      "flutter",
      "dart",
      "magento",
   ]);

   const ORANGE_WORD_PATTERNS = buildKeywordPatterns([
      "Principal",
      "Node.js",
      "Nodejs",
      "Node",
      "exclusive",
      "excluyent",
      "exclusivo",
      "exclusiva",
      "excluyente",
      "Bachelor",
   ]);

   const PURPLE_WORD_PATTERNS = buildKeywordPatterns([
      "Artificial Intelligence",
      "Natural Language Processing",
      "React Native",
      "Agentic",
      "Agents",
      "Agent",
      "AI",
      "Assisted",
      "Chatbot",
      "Natural Language",
      "Processing",
      "MCP",
      "Claude",
      "Opencode",
      "Cursor",
   ]);

   globalThis.LinkedInKeywordHighlighterPatterns = Object.freeze({
      POSITIVE_WORD_PATTERNS,
      NEGATIVE_WORD_PATTERNS,
      ORANGE_WORD_PATTERNS,
      PURPLE_WORD_PATTERNS,
   });
})();
