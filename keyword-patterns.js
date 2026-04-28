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
    "Product",
    "Order",
    "Management",
    "Spec-driven",
    "Design",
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
    "SOLID",
    "Remote",
    "US",
    "LATAM",
    "Timezone",
    "English",
    "B2",
    "Spanish",
    "Certifications",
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
    ".net",
  ]);

  const ORANGE_WORD_PATTERNS = buildKeywordPatterns(["Principal", "Node.js"]);

  const PURPLE_WORD_PATTERNS = buildKeywordPatterns([
    "Artificial Intelligence",
    "Natural Language Processing",
    "Agentic",
    "Agents",
    "Agent",
    "AI",
    "Assisted",
    "Chatbot",
    "Natural",
    "Language",
    "Processing",
    "MCP",
    "Skills",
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
