# ASSET ATTRIBUTION — CampusFixIt Photography Registry

All photographs utilized across CampusFixIt are authentic real-world photographs sourced from Unsplash under the [Unsplash License](https://unsplash.com/license) (freely usable for commercial and non-commercial purposes with no permission or attribution required, though attribution is gratefully provided below).

None of the assets are AI-generated, and none are hotlinked to external CDNs. All assets are stored locally in the `public/images/` directory in optimized WebP format.

---

## 1. Campus Facilities & Architectural Photography

| Asset Path | Title / Description | Photographer | Source Platform | Source URL | License |
|---|---|---|---|---|---|
| `/images/campus/hero-campus.webp` | University Quad & Academic Hall | Vasily Kolotusha | Unsplash | https://unsplash.com/photos/e08756dedf3f | Unsplash License (Free to use) |
| `/images/campus/corridor.webp` | University Academic Corridor & Lockers | Scott Webb | Unsplash | https://unsplash.com/photos/520aed937b7b | Unsplash License (Free to use) |
| `/images/campus/classroom.webp` | Tiered Lecture Hall & Desks | Ismail Sallam | Unsplash | https://unsplash.com/photos/3755977927d7 | Unsplash License (Free to use) |

---

## 2. Maintenance Categories Photography

| Asset Path | Category | Description | Photographer | Source Platform | Source URL | License |
|---|---|---|---|---|---|---|
| `/images/categories/electrical.webp` | Electrical | Electrician inspecting commercial breaker panel | Emmanuel Ikwuegbu | Unsplash | https://unsplash.com/photos/08b45d6a269e | Unsplash License |
| `/images/categories/plumbing.webp` | Plumbing | Commercial plumbing pipes and water fittings | panumas nikhomkhai | Unsplash | https://unsplash.com/photos/c3400ca199e7 | Unsplash License |
| `/images/categories/furniture.webp` | Furniture | Study desks and classroom chairs | Jason Goodman | Unsplash | https://unsplash.com/photos/7b1fbfd1e4e0 | Unsplash License |
| `/images/categories/civil.webp` | Civil & Masonry | Civil engineering & building structural maintenance | Ricardo Gomez Angel | Unsplash | https://unsplash.com/photos/35680f356dfd | Unsplash License |
| `/images/categories/lab-equipment.webp` | Lab Equipment | Scientific research glassware & lab instruments | National Cancer Institute | Unsplash | https://unsplash.com/photos/543bc11b234d | Unsplash License |
| `/images/categories/it-network.webp` | IT and Network | Computer workstation lab with networked screens | Clement Helardot | Unsplash | https://unsplash.com/photos/14dd9538aa97 | Unsplash License |
| `/images/categories/sanitation.webp` | Sanitation | Campus custodial supplies and clean hallway | Anton | Unsplash | https://unsplash.com/photos/cfe5211fd8bf | Unsplash License |

---

## 3. Usage Rules & Guidelines

- **No Fabricated Evidence**: These stock photographs are strictly utilized for UI presentation (hero backgrounds, facility context, and category selector thumbnails). They are **never** substituted for actual student or staff submitted damage verification evidence.
- **Local Optimization**: All images are served directly from the `/public` root via Next.js `<Image />` component with `loading="lazy"`, explicit dimensions, and responsive `sizes` attributes to prevent Cumulative Layout Shift (CLS).
- **Privacy & Safety**: In accordance with `docs/SECURITY.md`, authentic damage photos uploaded by campus users in production remain stored in private object storage (S3/R2) with short-lived signed URLs and are never made publicly browsable.
