import { SupabaseClient } from "../supabaseClient.ts";
import { SupabaseAdmin } from "../supabaseAdmin.ts";
import type {
    Tables as _Tables,
    TablesInsert,
    TablesUpdate,
} from "./venues.types.ts";

export type VenueRow = _Tables<"venues">;
export type VenueInsert = TablesInsert<"venues">;
export type VenueUpdate = TablesUpdate<"venues">;

export interface PaginationMeta {
    total: number;
    limit: number;
    offset: number;
    page: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
}

export interface VenuesQuery {
    venue_category_id?: string;
    include_subcategories?: boolean;
    attribute_ids?: string[];
    search?: string;
    limit?: number;
    offset?: number;
    page?: number;
}

export interface EnrichedVenue extends VenueRow {
    venue_category_titles?: string[];
    attribute_names?: string[];
    contact_name?: string;
    image_url?: string;
    image_error?: string;
}

export class SupabaseVenuesService {
    static async getById(
        client: SupabaseClient,
        id: string,
    ): Promise<VenueRow | null> {
        const { data, error } = await client
            .from("venues")
            .select("*")
            .eq("id", id)
            .is("deleted_at", null)
            .single();
        if (error) throw error;
        return data as VenueRow;
    }

    private static async getAllSubcategoryIds(
        client: SupabaseClient,
        parentCategoryId: string,
    ): Promise<string[]> {
        const { data: allCategories, error } = await client
            .from("venue_categories")
            .select("id, parent_id")
            .is("deleted_at", null);
        if (error || !allCategories) return [];

        const getAllDescendants = (parentId: string): string[] => {
            const children = allCategories.filter((c) =>
                c.parent_id === parentId
            );
            let descendants = children.map((c) => c.id);
            children.forEach((child) => {
                descendants = [...descendants, ...getAllDescendants(child.id)];
            });
            return descendants;
        };

        return getAllDescendants(parentCategoryId);
    }

    static async list(
        client: SupabaseClient,
        q: VenuesQuery,
    ): Promise<{ data: VenueRow[]; pagination: PaginationMeta }> {
        const limit = q.limit && q.limit > 0 && q.limit <= 100 ? q.limit : 20;
        const page = q.page && q.page >= 1
            ? q.page
            : (q.offset !== undefined ? Math.floor(q.offset / limit) + 1 : 1);
        const offset = q.offset !== undefined ? q.offset : (page - 1) * limit;

        let countQuery = client
            .from("venues")
            .select("*", { count: "exact", head: true })
            .is("deleted_at", null);

        let dataQuery = client
            .from("venues")
            .select("*")
            .is("deleted_at", null);

        if (q.venue_category_id) {
            const includeSubs = q.include_subcategories !== false;
            if (includeSubs) {
                const subIds = await this.getAllSubcategoryIds(
                    client,
                    q.venue_category_id,
                );
                const allIds = [q.venue_category_id, ...subIds];
                dataQuery = dataQuery.overlaps("venue_category_id", allIds);
                countQuery = countQuery.overlaps("venue_category_id", allIds);
            } else {
                dataQuery = dataQuery.contains("venue_category_id", [
                    q.venue_category_id,
                ]);
                countQuery = countQuery.contains("venue_category_id", [
                    q.venue_category_id,
                ]);
            }
        }

        if (q.attribute_ids && q.attribute_ids.length > 0) {
            dataQuery = dataQuery.overlaps("attribute_ids", q.attribute_ids);
            countQuery = countQuery.overlaps("attribute_ids", q.attribute_ids);
        }

        if (q.search && q.search.trim().length > 0) {
            const pattern = `%${q.search.trim()}%`;
            try {
                dataQuery = dataQuery.or(
                    `name.ilike.${pattern},description.ilike.${pattern}`,
                );
                countQuery = countQuery.or(
                    `name.ilike.${pattern},description.ilike.${pattern}`,
                );
            } catch {
                dataQuery = dataQuery.ilike("name", pattern);
                countQuery = countQuery.ilike("name", pattern);
            }
        }

        const countRes = await countQuery;
        const total = countRes.count || 0;

        const { data, error } = await dataQuery
            .order("created_at", { ascending: false })
            .range(offset, offset + limit - 1);
        if (error) throw error;

        const pagination: PaginationMeta = {
            total,
            limit,
            offset,
            page,
            totalPages: Math.ceil(total / limit),
            hasNext: offset + limit < total,
            hasPrevious: offset > 0,
        };

        return { data: (data || []) as VenueRow[], pagination };
    }

    static async create(
        client: SupabaseClient,
        payload: Partial<VenueInsert>,
    ): Promise<VenueRow> {
        const { data, error } = await client
            .from("venues")
            .insert(payload)
            .select()
            .single();
        if (error) throw error;
        return data as VenueRow;
    }

    static async update(
        client: SupabaseClient,
        id: string,
        changes: Partial<VenueUpdate>,
    ): Promise<VenueRow> {
        const { data, error } = await client
            .from("venues")
            .update({ ...changes, updated_at: new Date().toISOString() })
            .eq("id", id)
            .is("deleted_at", null)
            .select()
            .single();
        if (error) throw error;
        return data as VenueRow;
    }

    static async softDelete(
        client: SupabaseClient,
        id: string,
    ): Promise<{ deleted: boolean; id: string }> {
        const { data, error } = await client
            .from("venues")
            .update({
                deleted_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            })
            .eq("id", id)
            .is("deleted_at", null)
            .select()
            .single();
        if (error) throw error;
        return { deleted: true, id: (data as { id: string }).id };
    }

    static async getStorageObjectById(
        bucket: string,
        id: string,
    ): Promise<{ id?: string; name?: string; metadata?: unknown } | null> {
        try {
            const adminClient = SupabaseAdmin.initialize();
            const { data, error } = await adminClient
                .schema("storage")
                .from("objects")
                .select("id, name, metadata")
                .eq("id", id)
                .single();
            if (!error) {
                return data as {
                    id?: string;
                    name?: string;
                    metadata?: unknown;
                };
            }

            const { data: files } = await adminClient.storage.from(bucket).list(
                "",
                { limit: 1000, offset: 0 },
            );
            const found = (files || []).find((
                f: { id?: string; name: string },
            ) => f.id === id || f.name.includes(id));
            return found || null;
        } catch {
            return null;
        }
    }

    static buildPublicImageUrl(
        bucket: string,
        objectPath: string,
    ): string | null {
        const supabaseUrl = Deno.env.get("SUPABASE_URL") as string | undefined;
        if (!supabaseUrl) return null;
        return `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
    }

    static async uploadVenueImage(
        client: SupabaseClient,
        imageData: File | Blob | string,
        fileName: string,
    ): Promise<{ path: string; url: string; id?: string } | null> {
        try {
            let fileData: File | Blob;
            if (typeof imageData === "string") {
                const base64Data = imageData.replace(
                    /^data:image\/[a-z]+;base64,/,
                    "",
                );
                const bytes = Uint8Array.from(
                    atob(base64Data),
                    (c) => c.charCodeAt(0),
                );
                fileData = new Blob([bytes], { type: "image/jpeg" });
            } else {
                fileData = imageData;
            }

            const uploadFileName = `${Date.now()}-${fileName}`;
            const { data: uploadData } = await client.storage
                .from("venue-images")
                .upload(uploadFileName, fileData);
            if (!uploadData) return null;

            const url = this.buildPublicImageUrl(
                "venue-images",
                uploadData.path,
            );
            const storageId = (uploadData as { id?: string }).id;
            return { path: uploadData.path, url: url || "", id: storageId };
        } catch {
            return null;
        }
    }

    static async enrichVenueRow(
        client: SupabaseClient,
        row: VenueRow,
        uploadedImagePath?: string,
    ): Promise<EnrichedVenue> {
        const enriched: EnrichedVenue = { ...row };

        const promises: Array<Promise<void>> = [];

        // Categories
        if (
            Array.isArray(row.venue_category_id) &&
            row.venue_category_id.length > 0
        ) {
            promises.push((async () => {
                const { data } = await client
                    .from("venue_categories")
                    .select("id, name")
                    .in(
                        "id",
                        row.venue_category_id as unknown as readonly string[],
                    );
                if (data && Array.isArray(data)) {
                    enriched.venue_category_titles = data.map((
                        c: { id: string; name: string | null },
                    ) => c.name || "");
                }
            })());
        }

        // Attributes
        if (Array.isArray(row.attribute_ids) && row.attribute_ids.length > 0) {
            promises.push((async () => {
                const { data } = await client
                    .from("venue_general_attributes")
                    .select("id, type, value")
                    .in(
                        "id",
                        row.attribute_ids as unknown as readonly string[],
                    );
                if (data && Array.isArray(data)) {
                    enriched.attribute_names = data.map((
                        a: { type: string | null; value: string | null },
                    ) => `${a.type ?? ""} ${a.value ?? ""}`.trim());
                }
            })());
        }

        // Contact name
        if (row.contact_id) {
            promises.push((async () => {
                const { data } = await client
                    .from("contacts")
                    .select("first_name, last_name")
                    .eq("id", row.contact_id)
                    .single();
                if (data) {
                    const first =
                        (data as { first_name?: string | null }).first_name ||
                        "";
                    const last =
                        (data as { last_name?: string | null }).last_name || "";
                    const name = `${first} ${last}`.trim();
                    if (name.length > 0) enriched.contact_name = name;
                }
            })());
        }

        // Image URL
        if (uploadedImagePath) {
            const url = this.buildPublicImageUrl(
                "venue-images",
                uploadedImagePath,
            );
            if (url) enriched.image_url = url;
        } else if (row.image_featured_id) {
            const obj = await this.getStorageObjectById(
                "venue-images",
                row.image_featured_id,
            );
            if (obj?.name) {
                const url = this.buildPublicImageUrl("venue-images", obj.name);
                if (url) enriched.image_url = url;
            } else {
                enriched.image_error = "Image file not found";
            }
        }

        await Promise.all(promises);
        return enriched;
    }

    static async listEnriched(
        client: SupabaseClient,
        q: VenuesQuery,
    ): Promise<{ data: EnrichedVenue[]; pagination: PaginationMeta }> {
        const { data, pagination } = await this.list(client, q);
        const enriched = await Promise.all(
            data.map((row) => this.enrichVenueRow(client, row)),
        );
        return { data: enriched, pagination };
    }
}
