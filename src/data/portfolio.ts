export interface ProjectItem {
  id: 'kopy-notes'
  title: string
  subtitle: string
  year: string
  category: string
  stars: number
  forks: number
  stack: string[]
  summary: string
  architecture: string[]
  liveUrl: string
  liveLabel: string
  repoUrl: string
  license: string
}

export interface SocialLinkItem {
  id: 'github' | 'linkedin' | 'x'
  label: string
  handle: string
  href: string
}

export const PROFILE = {
  brandName: 'aditya',
  fullName: 'Aditya Singh',
  handle: '@adixxdev',
  studio: 'ADIxINFINITY',
  location: 'India',
  email: 'techdesh5@gmail.com',
  avatarUrl: 'https://avatars.githubusercontent.com/u/128614541?v=4',
  statusLabel: 'Open to work',
  headline: 'Building offline-first tools and clean web systems',
  bio: 'Full-stack developer and founder of ADIxINFINITY. Crafting local-first desktop, mobile, and web software with TypeScript, React, and Python.',
  aboutMe:
    'A student from a small city, self-taught dev. Maybe nothing left in tech to explore — from AI fine-tuning to app development to kernel-level changes, all done with more than 3 years of experience.',
  aboutHighlight: 'Knows Git and deployments better than AI.',
  experienceLabel: '3+ yrs exp',
  githubProfileUrl: 'https://github.com/ADIxxDEV',
  githubReposUrl: 'https://github.com/ADIxxDEV?tab=repositories',
  siteUrl: 'https://adixxdev.github.io',
  repoCount: 22,
  followersCount: 7,
} as const

export const KOPY_NOTES: ProjectItem = {
  id: 'kopy-notes',
  title: 'Kopy Notes',
  subtitle:
    'Offline-first teaching whiteboard for browsers, Windows, and Android smartboards.',
  year: '2026',
  category: 'Flagship · Open source',
  stars: 10,
  forks: 2,
  stack: ['TypeScript', 'Electron', 'Capacitor', 'Offline-first'],
  summary:
    'Built so educators can open and teach immediately with zero account, subscription, or external API dependency. Lessons stay local in editable .kopy archives with automatic recovery and optional folder sync.',
  architecture: [
    'Pressure-sensitive ink engine with pencil, brush, crayon, highlighter, and smart shape recognition',
    'Built-in transparent geometry instruments (ruler, set square, protractor, compass) and offline periodic table',
    'Imports PDF, DOCX, PPTX, ODP, and images as slides with customizable edge-docked controls',
    'Single TypeScript codebase shipping to Web, Windows installers via Electron, and Android smartboards via Capacitor',
  ],
  liveUrl: 'https://kopy-notes.netlify.app',
  liveLabel: 'Live app',
  repoUrl: 'https://github.com/ADIxxDEV/kopy-notes',
  license: 'MIT',
}

export const STACK_CELLS = [
  { label: 'Frontend', value: 'TypeScript, React, Next.js' },
  { label: 'Apps', value: 'Electron, Capacitor' },
  { label: 'Backend', value: 'Node.js, Python, Workers' },
  { label: 'Data & Edge', value: 'MongoDB, Firebase, Vercel' },
] as const

export const SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'github',
    label: 'GitHub',
    handle: '@ADIxxDEV',
    href: 'https://github.com/ADIxxDEV',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: 'in/ADIxxDEV',
    href: 'https://linkedin.com/in/ADIxxDEV',
  },
  {
    id: 'x',
    label: 'X',
    handle: '@adi_x_dev',
    href: 'https://x.com/adi_x_dev',
  },
]
