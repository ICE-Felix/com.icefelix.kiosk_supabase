import { SupabaseClient } from "../supabaseClient.ts";
import { SupabaseAdmin } from "../supabaseAdmin.ts";
import type { Tables as _Tables } from "./events.types.ts";

export type EventRow = _Tables<"events">;
export type EventInsert = import("./events.types.ts").TablesInsert<"events">;
export type EventUpdate = import("./events.types.ts").TablesUpdate<"events">;

export type EnrichedEvent = EventRow & {
    event_type_name?: string;
    venue_name?: string;
    image_url?: string;
    image_error?: string;
};

export interface PaginationMeta {
    total: number;
    limit: number;
    offset: number;
    page: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
}

export interface EventsQuery {
    event_type_id?: string;
    venue_id?: string;
    search?: string;
    start?: string;
    end?: string;
    limit?: number;
    offset?: number;
    page?: number;
}

function trimOrNull(value: unknown): string | null {
    if (typeof value === "string") {
        const t = value.trim();
        return t.length > 0 ? t : null;
    }
    return value === null || value === undefined ? null : String(value);
}

export class SupabaseEventsService {
    static async getById(
        client: SupabaseClient,
        id: string,
    ): Promise<EventRow | null> {
        const { data, error } = await client
            .from("events")
            .select("*")
            .eq("id", id)
            .is("deleted_at", null)
            .single();
        if (error) throw error;
        return data as EventRow;
    }

    static async list(
        client: SupabaseClient,
        query: EventsQuery,
    ): Promise<{ data: EventRow[]; pagination: PaginationMeta }> {
        const limit = query.limit && query.limit > 0 && query.limit <= 100
            ? query.limit
            : 20;
        const page = query.page && query.page >= 1
            ? query.page
            : (query.offset !== undefined
                ? Math.floor(query.offset / limit) + 1
                : 1);
        const offset = query.offset !== undefined
            ? query.offset
            : (page - 1) * limit;

        let countQuery = client
            .from("events")
            .select("*", { count: "exact", head: true })
            .is("deleted_at", null);

        let dataQuery = client
            .from("events")
            .select("*")
            .is("deleted_at", null);

        if (query.event_type_id) {
            countQuery = countQuery.eq("event_type_id", query.event_type_id);
            dataQuery = dataQuery.eq("event_type_id", query.event_type_id);
        }
        if (query.venue_id) {
            countQuery = countQuery.eq("venue_id", query.venue_id);
            dataQuery = dataQuery.eq("venue_id", query.venue_id);
        }
        if (query.start) {
            countQuery = countQuery.gte("start", query.start);
            dataQuery = dataQuery.gte("start", query.start);
        }
        if (query.end) {
            countQuery = countQuery.lte("end", query.end);
            dataQuery = dataQuery.lte("end", query.end);
        }
        if (query.search && query.search.trim().length > 0) {
            const pattern = `%${query.search.trim()}%`;
            try {
                // PostgREST OR syntax
                countQuery = countQuery.or(
                    `title.ilike.${pattern},description.ilike.${pattern},agenda.ilike.${pattern}`,
                );
                dataQuery = dataQuery.or(
                    `title.ilike.${pattern},description.ilike.${pattern},agenda.ilike.${pattern}`,
                );
            } catch {
                countQuery = countQuery.ilike("title", pattern);
                dataQuery = dataQuery.ilike("title", pattern);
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

        return { data: (data || []) as EventRow[], pagination };
    }

    static async create(
        client: SupabaseClient,
        payload: Partial<EventInsert>,
    ): Promise<EventRow> {
        const insertData: Partial<EventInsert> = {
            title: trimOrNull(payload.title ?? null),
            description: trimOrNull(payload.description ?? null),
            event_type_id: payload.event_type_id ?? null,
            venue_id: payload.venue_id ?? null,
            schedule_type: trimOrNull(payload.schedule_type ?? null),
            theme: trimOrNull(payload.theme ?? null),
            agenda: trimOrNull(payload.agenda ?? null),
            price: trimOrNull(payload.price ?? null),
            contact_person: trimOrNull(payload.contact_person ?? null),
            phone_no: trimOrNull(payload.phone_no ?? null),
            email: trimOrNull(payload.email ?? null),
            capacity: trimOrNull(payload.capacity ?? null),
            status: trimOrNull(payload.status ?? null),
            event_image_id: payload.event_image_id ?? null,
            start: payload.start ?? null,
            end: payload.end ?? null,
            address: trimOrNull(payload.address ?? null),
            location_latitude: trimOrNull(payload.location_latitude ?? null),
            location_longitude: trimOrNull(payload.location_longitude ?? null),
        };

        const { data, error } = await client
            .from("events")
            .insert(insertData)
            .select()
            .single();

        if (error) throw error;
        return data as EventRow;
    }

    static async update(
        client: SupabaseClient,
        id: string,
        changes: Partial<EventUpdate>,
    ): Promise<EventRow> {
        const updateData: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
        };

        const set = <K extends keyof EventUpdate>(
            key: K,
            value: EventUpdate[K],
            transform?: (v: unknown) => unknown,
        ) => {
            if (value !== undefined) {
                updateData[key as string] = transform
                    ? transform(value)
                    : value;
            }
        };

        set(
            "title",
            changes.title,
            (v) =>
                typeof v === "string"
                    ? (v.trim().length > 0 ? v.trim() : null)
                    : v,
        );
        set(
            "description",
            changes.description,
            (v) =>
                typeof v === "string"
                    ? (v.trim().length > 0 ? v.trim() : null)
                    : v,
        );
        set("event_type_id", changes.event_type_id);
        set("venue_id", changes.venue_id);
        set("schedule_type", changes.schedule_type);
        set("theme", changes.theme);
        set("agenda", changes.agenda);
        set("price", changes.price);
        set("contact_person", changes.contact_person);
        set("phone_no", changes.phone_no);
        set("email", changes.email);
        set("capacity", changes.capacity);
        set("status", changes.status);
        set("event_image_id", changes.event_image_id);
        set("start", changes.start);
        set("end", changes.end);
        set(
            "address",
            changes.address,
            (v) =>
                typeof v === "string"
                    ? (v.trim().length > 0 ? v.trim() : null)
                    : v,
        );
        set(
            "location_latitude",
            changes.location_latitude,
            (v) =>
                typeof v === "string"
                    ? (v.trim().length > 0 ? v.trim() : null)
                    : v,
        );
        set(
            "location_longitude",
            changes.location_longitude,
            (v) =>
                typeof v === "string"
                    ? (v.trim().length > 0 ? v.trim() : null)
                    : v,
        );

        const { data, error } = await client
            .from("events")
            .update(updateData)
            .eq("id", id)
            .is("deleted_at", null)
            .select()
            .single();

        if (error) throw error;
        return data as EventRow;
    }

    static async softDelete(
        client: SupabaseClient,
        id: string,
    ): Promise<{ deleted: boolean; id: string }> {
        const { data, error } = await client
            .from("events")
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

            // fallback: list bucket to try to find file
            const { data: files } = await adminClient.storage.from(bucket).list(
                "",
                { limit: 1000, offset: 0 },
            );
            const found = (files || []).find((
                f: { id?: string; name: string },
            ) => f.id === id || f.name.includes(id));
            return found || null;
        } catch (_e) {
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

    static async uploadEventImage(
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
                .from("events-images")
                .upload(uploadFileName, fileData);
            if (!uploadData) return null;

            const url = this.buildPublicImageUrl(
                "events-images",
                uploadData.path,
            );
            const storageId = (uploadData as { id?: string }).id;
            return { path: uploadData.path, url: url || "", id: storageId };
        } catch (_e) {
            return null;
        }
    }

    static async getEventTypeName(
        client: SupabaseClient,
        eventTypeId: string | null,
    ): Promise<string | undefined> {
        if (!eventTypeId) return undefined;
        const { data, error } = await client
            .from("event_types")
            .select("name")
            .eq("id", eventTypeId)
            .single();
        if (error) return undefined;
        return (data as { name: string | null })?.name || undefined;
    }

    static async getVenueName(
        client: SupabaseClient,
        venueId: string | null,
    ): Promise<string | undefined> {
        if (!venueId) return undefined;
        const { data, error } = await client
            .from("venues")
            .select("name")
            .eq("id", venueId)
            .single();
        if (error) return undefined;
        return (data as { name: string | null })?.name || undefined;
    }

    static async getVenueLocation(
        client: SupabaseClient,
        venueId: string | null,
    ): Promise<
        {
            address: string | null;
            location_latitude: string | null;
            location_longitude: string | null;
        } | null
    > {
        if (!venueId) return null;
        const { data, error } = await client
            .from("venues")
            .select("address, location_latitude, location_longitude")
            .eq("id", venueId)
            .single();
        if (error) return null;
        return data as {
            address: string | null;
            location_latitude: string | null;
            location_longitude: string | null;
        };
    }

    static async resolveLocationData(
        client: SupabaseClient,
        payload: {
            venue_id?: string | null;
            address?: string | null;
            location_latitude?: string | null;
            location_longitude?: string | null;
        },
    ): Promise<
        {
            address: string | null;
            location_latitude: string | null;
            location_longitude: string | null;
        }
    > {
        // If venue_id is provided, get location from venue
        if (payload.venue_id) {
            const venueLocation = await this.getVenueLocation(
                client,
                payload.venue_id,
            );
            if (venueLocation) {
                return venueLocation;
            }
        }

        // Otherwise, use location data from payload
        return {
            address: trimOrNull(payload.address ?? null),
            location_latitude: trimOrNull(payload.location_latitude ?? null),
            location_longitude: trimOrNull(payload.location_longitude ?? null),
        };
    }

    static async enrichEventRow(
        client: SupabaseClient,
        row: EventRow,
        uploadedImagePath?: string,
    ): Promise<EnrichedEvent> {
        const enriched: EnrichedEvent = { ...row };

        // names
        const [eventTypeName, venueName] = await Promise.all([
            this.getEventTypeName(client, row.event_type_id),
            this.getVenueName(client, row.venue_id),
        ]);
        if (eventTypeName) enriched.event_type_name = eventTypeName;
        if (venueName) enriched.venue_name = venueName;

        // image
        if (uploadedImagePath) {
            const url = this.buildPublicImageUrl(
                "events-images",
                uploadedImagePath,
            );
            if (url) enriched.image_url = url;
            return enriched;
        }

        if (row.event_image_id) {
            const obj = await this.getStorageObjectById(
                "events-images",
                row.event_image_id,
            );
            if (obj?.name) {
                const url = this.buildPublicImageUrl("events-images", obj.name);
                if (url) enriched.image_url = url;
            } else {
                enriched.image_error = "Image file not found";
            }
        }

        return enriched;
    }

    static async listEnriched(
        client: SupabaseClient,
        query: EventsQuery,
    ): Promise<{ data: EnrichedEvent[]; pagination: PaginationMeta }> {
        const { data, pagination } = await this.list(client, query);
        const enriched = await Promise.all(
            data.map((row) => this.enrichEventRow(client, row)),
        );
        return { data: enriched, pagination };
    }
}
