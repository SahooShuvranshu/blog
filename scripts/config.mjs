export const siteConfig = {
  title: "Shuvransu Sekhar Sahoo's Blog",
  siteName: "Shuvransu Sekhar Sahoo | Blog",
  tagline: "Data Scientist & ML Developer sharing articles on AI tools, Python, Linux, and real-world builds.",
  description: "Explore articles on data science, machine learning, AI tools, Python, Linux, and web development by Shuvransu Sekhar Sahoo.",
  keywords: "Shuvransu Sekhar Sahoo, Blog, Data Scientist, Machine Learning, Python, AI, Linux, Web Development, Programming, Tutorials",
  author: "Shuvransu Sekhar Sahoo",
  shortName: "Shuvransu",
  handle: "ItsCrystal",
  location: "Odisha, India",
  organization: "Crystal Studio Labs",
  organizationUrl: "https://github.com/Crystal-Studio-Labs",
  authorUrl: "https://sahooshuvranshu.is-a.dev",
  slotUrl: "https://sahooshuvranshu.is-a.dev/slot/",
  socialsUrl: "https://sahooshuvranshu.is-a.dev/socials/",
  slotUrl: "https://sahooshuvranshu.is-a.dev/slot/",
  baseUrl: "https://sahooshuvranshu.is-a.dev/blog",
  email: "contact@sahooshuvranshu.is-a.dev",
  repoUrl: "https://github.com/SahooShuvranshu/blog",
  githubProfile: "https://github.com/SahooShuvranshu",
  twitterHandle: "@Its_Shuvranshu",
  avatarUrl: "https://avatars.githubusercontent.com/u/70892515?v=4",
  ogImage: "https://sahooshuvranshu.is-a.dev/blog/images/social-preview.jpg?v=2",
  ogImageType: "image/jpeg",
  ogImageAlt: "Shuvransu's Tech Blog — AI, Machine Learning, Python & Systems Notes",
  ogLocale: "en_US",
  themeColor: "#5865f2",
  language: "en-US",
  // Enable Giscus once GitHub Discussions is turned on for SahooShuvranshu/blog
  // Get repoId and categoryId from https://giscus.app/
  giscus: {
    enabled: false,
    repo: "SahooShuvranshu/blog",
    repoId: "",
    category: "Announcements",
    categoryId: "",
    mapping: "pathname",
    theme: "dark_dimmed",
    lang: "en"
  }
};

export const CSP_META = [
  "default-src 'self'",
  "img-src 'self' https://sahooshuvranshu.is-a.dev https://avatars.githubusercontent.com https: data:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' https://giscus.app https://static.cloudflareinsights.com",
  "frame-src https://giscus.app",
  "connect-src 'self' https://giscus.app https://cloudflareinsights.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'"
].join("; ");
