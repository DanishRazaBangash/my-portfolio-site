/**
 * JSON-LD builders for the project pages.
 *
 * Imported by BOTH server.js — for the copy injected into the HTML, which is
 * what crawlers actually read — and SEOMeta, for the copy React re-emits after
 * a client-side navigation. Sharing one builder is what guarantees the two
 * copies carry byte-identical @ids: matching @ids merge into a single entity,
 * while differing ones create competing duplicates of the same product.
 *
 * Projects live in Mongo now, so every builder below takes the already-fetched
 * project object/array as a parameter instead of reading a static catalogue —
 * the caller (server.js after its own query, or a page after its own api.get)
 * already has the data in hand. Plain ESM, no dependencies, no JSX.
 */

/** Stable @id for a project, identical on the home page, the index and its own
 *  page. Everything else keys off this. */
export const projectId = (domain, slug) => `${domain}/projects/${slug}#project`

/**
 * One project as a schema.org node.
 *
 * `detailed` is the difference between the page that IS about this project and
 * the pages that merely mention it. The detail page emits the full node; the
 * home page and the index emit the identifying subset, so they reinforce the
 * same entity without restating (and risking contradicting) its description.
 */
export function projectNode(p, { domain, personId }, { detailed = false } = {}) {
  const pageUrl = `${domain}/projects/${p.slug}`
  const node = {
    '@type': p.schemaType,
    '@id': projectId(domain, p.slug),
    name: p.name,
    // For something deployed, `url` is where the thing lives; the page that
    // describes it is mainEntityOfPage. Collapsing the two loses the deployment.
    url: p.liveUrl || pageUrl,
    mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
    author: { '@id': personId },
    creator: { '@id': personId },
  }

  // applicationCategory/operatingSystem/offers only mean anything for something
  // you can go and run. A source-only entry gets none of them.
  //
  // These go on the identifying subset too, not just the detail page: Google
  // validates every WebApplication node it finds as a Software App, wherever it
  // appears, and rejects one carrying fewer than two of offers /
  // applicationCategory / operatingSystem / aggregateRating. Without them, the
  // home page and /projects reported every project as an invalid item.
  if (p.schemaType === 'WebApplication') {
    node.applicationCategory = p.appCategory
    node.operatingSystem = 'Web'
    node.offers = { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  }
  if (!detailed) return node

  const image = p.screenshot.startsWith('http') ? p.screenshot : `${domain}${p.screenshot}`

  node.alternateName = `${p.name} — ${p.tagline}`
  node.description = p.description
  node.image = image
  node.screenshot = image
  node.dateModified = p.updatedAt
  node.sameAs = [p.liveUrl, p.githubUrl].filter(Boolean)
  if (p.githubUrl) node.codeRepository = p.githubUrl
  if (p.tech?.length) node.keywords = p.tech.join(', ')
  return node
}

/** Every project, identifying subset — for the home page's graph. */
export function allProjectNodes(projects, ids) {
  return projects.map((p) => projectNode(p, ids))
}

/** Graph for /projects. `projects` is the fetched, published list. */
export function projectsIndexGraph(projects, { domain, personId, siteId, title, description }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${domain}/projects#webpage`,
        url: `${domain}/projects`,
        name: title,
        description,
        inLanguage: 'en',
        isPartOf: { '@id': siteId },
        about: { '@id': personId },
        mainEntity: { '@id': `${domain}/projects#list` },
        breadcrumb: { '@id': `${domain}/projects#breadcrumb` },
      },
      {
        '@type': 'ItemList',
        '@id': `${domain}/projects#list`,
        numberOfItems: projects.length,
        itemListElement: projects.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${domain}/projects/${p.slug}`,
          name: p.name,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${domain}/projects#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${domain}/` },
          { '@type': 'ListItem', position: 2, name: 'Projects' },
        ],
      },
      ...allProjectNodes(projects, { domain, personId }),
    ],
  }
}

/** Graph for /projects/:slug. `p` is the already-fetched project object;
 *  returns null if it's falsy so call sites keep their existing 404 branch. */
export function projectDetailGraph(p, { domain, personId, siteId }) {
  if (!p) return null
  const pageUrl = `${domain}/projects/${p.slug}`
  const image = p.screenshot.startsWith('http') ? p.screenshot : `${domain}${p.screenshot}`

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${p.name} — ${p.tagline}`,
        description: p.description,
        inLanguage: 'en',
        isPartOf: { '@id': siteId },
        primaryImageOfPage: { '@id': `${pageUrl}#image` },
        mainEntity: { '@id': projectId(domain, p.slug) },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        dateModified: p.updatedAt,
        author: { '@id': personId },
      },
      {
        '@type': 'ImageObject',
        '@id': `${pageUrl}#image`,
        url: image,
        contentUrl: image,
        width: 1200,
        height: 675,
        caption: p.screenshotAlt,
      },
      projectNode(p, { domain, personId }, { detailed: true }),
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${domain}/` },
          { '@type': 'ListItem', position: 2, name: 'Projects', item: `${domain}/projects` },
          { '@type': 'ListItem', position: 3, name: p.name },
        ],
      },
    ],
  }
}
