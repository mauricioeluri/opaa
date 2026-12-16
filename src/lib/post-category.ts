export const postCategories: Record<string, string> = {
  community: 'Informação e comunidade',
  campaign: 'Campanhas e eventos',
  transparency: 'Resultados e transparência',
  care: 'Saúde e cuidados',
}

/** The name of a post category ("Publicações" for one the site does not know). */
export const getPostCategoryLabel = (category: string) =>
  postCategories[category] ?? 'Publicações'
