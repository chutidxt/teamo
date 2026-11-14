type Result<T> = { data: T[] | null; error: { message: string } | null };

/** Bound URL length and page through the configured 1,000-row API ceiling.
 * Callers must order each query by a unique key for stable range pagination.
 */
export async function readRelated<T>(ids: string[], query: (batch: string[], from: number, to: number) => PromiseLike<Result<T>>): Promise<T[]> {
  const rows: T[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    for (let from = 0; ; from += 1000) {
      const { data, error } = await query(batch, from, from + 999);
      if (error) throw new Error("Unable to load project details.");
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
  }
  return rows;
}
