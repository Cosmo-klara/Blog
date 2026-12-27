import { type CollectionEntry, type CollectionKey, getCollection } from 'astro:content'

type Collections = CollectionEntry<CollectionKey>[]

export const prod = import.meta.env.PROD

/** Note: this function filters out draft posts based on the environment */
export async function getBlogCollection(contentType: CollectionKey = 'blog') {
  return await getCollection(contentType, ({ data }: CollectionEntry<typeof contentType>) => {
    // Not in production & draft is not false
    return prod ? !data.draft : true
  })
}

export function groupCollectionsByYear(collections: Collections) {
  const groups = new Map<number, Collections>()
  for (const post of collections) {
    const year = (post.data.updatedDate ?? post.data.publishDate).getFullYear()
    const group = groups.get(year)
    if (group) group.push(post)
    else groups.set(year, [post])
  }
  return Array.from(groups).sort(([a], [b]) => b - a)
}

export function sortMDByDate(collections: Collections): Collections {
  return [...collections].sort((a, b) => {
    const aDate = (a.data.updatedDate ?? a.data.publishDate).getTime()
    const bDate = (b.data.updatedDate ?? b.data.publishDate).getTime()
    return bDate - aDate
  })
}

/** Note: This function doesn't filter draft posts, pass it the result of getAllPosts above to do so. */
export function getAllTags(collections: Collections) {
  return collections.flatMap((collection) => [...collection.data.tags])
}

/** Note: This function doesn't filter draft posts, pass it the result of getAllPosts above to do so. */
export function getUniqueTags(collections: Collections) {
  return [...new Set(getAllTags(collections))]
}

export function groupPostsByTag(posts: Collections) {
  const groups = new Map<string, Collections>()
  for (const post of posts) {
    for (const tag of post.data.tags) {
      const group = groups.get(tag)
      if (group) group.push(post)
      else groups.set(tag, [post])
    }
  }
  return groups
}

/** Note: This function doesn't filter draft posts, pass it the result of getAllPosts above to do so. */
export function getUniqueTagsWithCount(collections: Collections): [string, number][] {
  return [
    ...getAllTags(collections).reduce(
      (acc, t) => acc.set(t, (acc.get(t) || 0) + 1),
      new Map<string, number>()
    )
  ].sort((a, b) => b[1] - a[1])
}
