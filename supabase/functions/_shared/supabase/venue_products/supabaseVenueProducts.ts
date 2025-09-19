import { SupabaseClient } from "../supabaseClient.ts";
import type {
    Tables as _Tables,
    TablesInsert as TablesInsert,
    TablesUpdate as TablesUpdate,
} from "./venue_products.types.ts";

export type VenueProductRow = _Tables<"venue_products">;
export type VenueProductInsert = TablesInsert<"venue_products">;
export type VenueProductUpdate = TablesUpdate<"venue_products">;
export type EnrichedVenueProduct = VenueProductRow & { venue_name?: string };

export interface PaginationMeta {
    total: number;
    limit: number;
    offset: number;
    page: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
}

export interface VenueProductsQuery {
    venue_id?: string;
    search?: string;
    limit?: number;
    offset?: number;
    page?: number;
}

export class SupabaseVenueProductsService {
    static async getById(
        client: SupabaseClient,
        id: string,
    ): Promise<EnrichedVenueProduct | null> {
        const { data, error } = await client
            .from("venue_products")
            .select("*")
            .eq("id", id)
            .is("deleted_at", null)
            .single();
        if (error) throw error;
        if (!data) return null;
        let venueName: string | undefined;
        const venueId = (data as VenueProductRow).venue_id as string | null;
        if (venueId) {
            const { data: venue } = await client
                .from("venues")
                .select("id,name")
                .eq("id", venueId)
                .single();
            venueName = (venue as { name?: string } | null)?.name || undefined;
        }
        return {
            ...(data as VenueProductRow),
            venue_name: venueName,
        } as EnrichedVenueProduct;
    }

    static async list(
        client: SupabaseClient,
        q: VenueProductsQuery,
    ): Promise<{ data: EnrichedVenueProduct[]; pagination: PaginationMeta }> {
        const limit = q.limit && q.limit > 0 && q.limit <= 100 ? q.limit : 20;
        const page = q.page && q.page >= 1
            ? q.page
            : (q.offset !== undefined ? Math.floor(q.offset / limit) + 1 : 1);
        const offset = q.offset !== undefined ? q.offset : (page - 1) * limit;

        let countQuery = client
            .from("venue_products")
            .select("*", { count: "exact", head: true })
            .is("deleted_at", null);

        let dataQuery = client
            .from("venue_products")
            .select("*")
            .is("deleted_at", null);

        if (q.venue_id) {
            countQuery = countQuery.eq("venue_id", q.venue_id);
            dataQuery = dataQuery.eq("venue_id", q.venue_id);
        }
        if (q.search && q.search.trim().length > 0) {
            const pattern = `%${q.search.trim()}%`;
            try {
                countQuery = countQuery.ilike("name", pattern);
                dataQuery = dataQuery.ilike("name", pattern);
            } catch {
                countQuery = countQuery.ilike("name", pattern);
                dataQuery = dataQuery.ilike("name", pattern);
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

        const rows = (data || []) as VenueProductRow[];
        const venueIds = Array.from(
            new Set(
                rows.map((r) => r.venue_id).filter((v): v is string => !!v),
            ),
        );
        let idToName: Record<string, string> = {};
        if (venueIds.length > 0) {
            const { data: venues } = await client
                .from("venues")
                .select("id,name")
                .in("id", venueIds as unknown as readonly string[]);
            if (venues && Array.isArray(venues)) {
                idToName = Object.fromEntries(
                    (venues as Array<{ id: string; name: string | null }>).map(
                        (v) => [v.id, v.name || ""],
                    ),
                );
            }
        }

        const enriched = rows.map((r) => ({
            ...r,
            venue_name: r.venue_id ? idToName[r.venue_id] : undefined,
        })) as EnrichedVenueProduct[];

        return { data: enriched, pagination };
    }

    static async create(
        client: SupabaseClient,
        payload: Partial<VenueProductInsert>,
    ): Promise<VenueProductRow> {
        const { data, error } = await client
            .from("venue_products")
            .insert(payload)
            .select()
            .single();
        if (error) throw error;
        return data as VenueProductRow;
    }

    static async update(
        client: SupabaseClient,
        id: string,
        changes: Partial<VenueProductUpdate>,
    ): Promise<VenueProductRow> {
        const updateData: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
        };
        for (const [k, v] of Object.entries(changes)) {
            if (v !== undefined) updateData[k] = v as unknown;
        }

        const { data, error } = await client
            .from("venue_products")
            .update(updateData)
            .eq("id", id)
            .is("deleted_at", null)
            .select()
            .single();
        if (error) throw error;
        return data as VenueProductRow;
    }

    static async softDelete(
        client: SupabaseClient,
        id: string,
    ): Promise<{ deleted: boolean; id: string }> {
        const { data, error } = await client
            .from("venue_products")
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
}
