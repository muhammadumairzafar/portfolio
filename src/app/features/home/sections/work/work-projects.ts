export interface WorkProject {
  slug: string;
  title: string;
  category: string;
  year: string;
  image: string;
  url?: string;
  /** Two-stop gradient used while the photo is loading / if it fails. */
  accent: [string, string];
}

/**
 * The slides of the work carousel.
 *
 * Images are remote for now so the section has something real to show.
 * Swap `image` for a local path (`images/work/lumina.jpg`) whenever the
 * real case-study shots are ready — the shader only needs a square-ish
 * source image with a bit of headroom.
 */
export const WORK_PROJECTS: WorkProject[] = [
  {
    slug: 'lumina',
    title: 'Lumina',
    category: 'SaaS Analytics',
    year: '2026',
    image:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=75',
    accent: ['#1338a8', '#55d6ff'],
  },
  {
    slug: 'kinetiq',
    title: 'Kinetiq',
    category: 'Fitness App',
    year: '2025',
    image:
      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1600&q=75',
    accent: ['#a33200', '#ffc857'],
  },
  {
    slug: 'souq',
    title: 'Souq',
    category: 'E-commerce',
    year: '2025',
    image:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=75',
    accent: ['#5b21b6', '#e879f9'],
  },
  {
    slug: 'atlas',
    title: 'Atlas',
    category: 'Travel Platform',
    year: '2024',
    image:
      'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1600&q=75',
    accent: ['#075985', '#4ade80'],
  },
  {
    slug: 'cadence',
    title: 'Cadence',
    category: 'Design System',
    year: '2024',
    image:
      'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1600&q=75',
    accent: ['#9d174d', '#fb7185'],
  },
  {
    slug: 'orbit',
    title: 'Orbit',
    category: 'AI Workspace',
    year: '2023',
    image:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=75',
    accent: ['#0c4a6e', '#818cf8'],
  },
];
