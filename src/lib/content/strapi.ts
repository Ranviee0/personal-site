import type { Loader } from 'astro/loaders';
import { defaultLocale } from '../../config/i18n';

/*
 * Strapi 5 posts, merged into the `posts` collection next to the local
 * Markdown files, so lists, archives, tags, search and RSS need no changes.
 *
 * Expected Strapi collection type "Post" (API ID `post` / `posts`):
 *   title        Text, required
 *   slug         UID, attached to title (becomes /posts/<slug>/)
 *   body         Rich text (Markdown), not Blocks, so the theme's Markdown
 *                features (tabs, alerts, galleries, math, mermaid) still work
 *   description  Text
 *   date         Date (falls back to the publish date)
 *   updatedDate  Date
 *   tags         Text, comma-separated ("travel, australia"), or JSON array
 *   cover        Media, single image
 *   toc, comments, math, mermaid, gallery, lightbox   Boolean, all optional
 *
 * Series (subposts), both optional:
 *   post         Relation, Many-to-one, Post → Post ("Post has many Posts"):
 *                the part's parent; the inverse field (`posts`) is not read
 *   order        Number (integer), the part's place in its series
 *
 * A post with no parent is a standalone post or the first page of a series;
 * a post with a parent becomes a part at /posts/<parent-slug>/<slug>/, the
 * same id a local `posts/th/<parent-slug>/<slug>.md` gets. Series are one
 * level deep: the parent must not have a parent of its own.
 *
 * Only published entries are fetched, so publish the parent before its
 * parts. A local post wins over a Strapi post with the same slug.
 */

type StrapiPost = {
  documentId: string;
  slug?: string | null;
  title?: string | null;
  body?: unknown;
  description?: string | null;
  date?: string | null;
  updatedDate?: string | null;
  publishedAt?: string | null;
  tags?: string | string[] | null;
  cover?: { url?: string | null } | null;
  order?: number | null;
  /** The series parent (see `post` above). */
  post?: { documentId?: string; slug?: string | null } | null;
} & Partial<Record<(typeof flags)[number], boolean | null>>;

const flags = ['toc', 'comments', 'math', 'mermaid', 'gallery', 'lightbox'] as const;

/** A post's parent, ignoring a post set as its own parent (easy to do in the admin). */
function parentOf(entry: StrapiPost) {
  return entry.post && entry.post.documentId !== entry.documentId ? entry.post : undefined;
}

async function fetchPosts(url: string, token: string | undefined) {
  const posts: StrapiPost[] = [];
  for (let page = 1, pageCount = 1; page <= pageCount; page += 1) {
    const query = new URLSearchParams({
      populate: '*',
      'pagination[page]': String(page),
      'pagination[pageSize]': '100'
    });
    const endpoint = `${url}/api/posts?${query}`;
    let response: Response;
    try {
      response = await fetch(endpoint, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
    } catch (error) {
      throw new Error(
        `Could not reach Strapi at ${url} (${(error as Error).message}). Start Strapi, or unset STRAPI_URL to build from local Markdown only.`
      );
    }
    if (response.status === 404) {
      throw new Error(
        `Strapi has no /api/posts at ${url}. Create "Post" as a Collection Type (a Single Type lives at /api/post and holds only one entry).`
      );
    }
    if (!response.ok) {
      throw new Error(`Strapi answered ${response.status} ${response.statusText} for ${endpoint}`);
    }
    const json = (await response.json()) as {
      data: StrapiPost[];
      meta?: { pagination?: { pageCount?: number } };
    };
    posts.push(...json.data);
    pageCount = json.meta?.pagination?.pageCount ?? 1;
  }
  return posts;
}

export function withStrapiPosts(local: Loader, options: { url?: string; token?: string }): Loader {
  return {
    name: 'posts-with-strapi',
    async load(context) {
      // The glob loader deletes every entry it did not load itself, so it runs
      // first; this also drops Strapi posts left over from the previous build.
      await local.load(context);

      const url = options.url?.replace(/\/+$/, '');
      if (!url) return;

      const { store, parseData, renderMarkdown, generateDigest, logger } = context;
      // Strapi's own upload provider returns paths like /uploads/photo.jpg.
      const absolute = (path: string) => (/^(https?:)?\/\//.test(path) ? path : `${url}${path}`);

      const posts = await fetchPosts(url, options.token);
      const byDocumentId = new Map(posts.map((post) => [post.documentId, post]));
      // What the glob loader filled, taken before any Strapi post is added.
      const localIds = new Set(store.keys());
      let loaded = 0;
      for (const post of posts) {
        const slug = post.slug?.trim();
        if (!slug) {
          logger.warn(`Skipping Strapi post ${post.documentId}: it has no slug.`);
          continue;
        }
        let id = `${defaultLocale}/${slug}`;
        const link = parentOf(post);
        if (post.post && !link) {
          logger.warn(
            `Strapi post "${slug}" is set as its own parent; treating it as having none.`
          );
        }
        if (link) {
          const parent = link.documentId ? byDocumentId.get(link.documentId) : undefined;
          const parentSlug = parent?.slug?.trim();
          if (!parent || !parentSlug) {
            logger.warn(
              `Skipping Strapi post "${slug}": its parent is not published or has no slug.`
            );
            continue;
          }
          if (parentOf(parent)) {
            logger.warn(
              `Skipping Strapi post "${slug}": its parent "${parentSlug}" is itself a part of a series. Series are one level deep.`
            );
            continue;
          }
          if (localIds.has(`${defaultLocale}/${parentSlug}`)) {
            logger.warn(
              `Skipping Strapi post "${slug}": its parent "${parentSlug}" lost to a local post with that slug.`
            );
            continue;
          }
          id = `${defaultLocale}/${parentSlug}/${slug}`;
        }
        if (store.has(id)) {
          logger.warn(`Skipping Strapi post "${slug}": a local post already uses that slug.`);
          continue;
        }

        if (post.body != null && typeof post.body !== 'string') {
          throw new Error(
            `Strapi post "${slug}": body is not Markdown text. Make the Post "body" field "Rich text (Markdown)", not "Rich text (Blocks)".`
          );
        }
        const body = (post.body ?? '').replace(
          /\]\((\/uploads\/[^)\s]+)/g,
          (_, path) => `](${url}${path}`
        );
        const tags = Array.isArray(post.tags) ? post.tags : (post.tags ?? '').split(',');
        const data = await parseData({
          id,
          data: {
            title: post.title,
            description: post.description || undefined,
            date: post.date || post.publishedAt,
            updatedDate: post.updatedDate || undefined,
            cover: post.cover?.url ? absolute(post.cover.url) : undefined,
            tags: tags.map((tag) => String(tag).trim()).filter(Boolean),
            order: typeof post.order === 'number' ? post.order : undefined,
            ...Object.fromEntries(
              flags.filter((flag) => typeof post[flag] === 'boolean').map((f) => [f, post[f]])
            )
          }
        });

        store.set({
          id,
          data,
          body,
          rendered: await renderMarkdown(body),
          digest: generateDigest(post)
        });
        loaded += 1;
      }
      logger.info(`Loaded ${loaded} of ${posts.length} published Strapi post(s).`);
    }
  };
}
