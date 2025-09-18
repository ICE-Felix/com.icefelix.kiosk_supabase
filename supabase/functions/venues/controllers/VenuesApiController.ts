import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";
import {
  type EnrichedVenue,
  SupabaseVenuesService,
} from "../../_shared/supabase/venues/supabaseVenues.ts";
import type {
  Tables as _Tables,
  TablesInsert as _TablesInsert,
  TablesUpdate as _TablesUpdate,
} from "../../_shared/supabase/venues/venues.types.ts";

// Request payload (subset of DB fields + upload helpers)
type VenueRow = _Tables<"venues">;
type VenueInsertPayload = _TablesInsert<"venues"> & {
  image_file?: File | Blob;
  image_base64?: string;
  venue_category_id?: string[] | string | null;
  attribute_ids?: string[] | string | null;
};
type VenueUpdatePayload = _TablesUpdate<"venues"> & {
  image_file?: File | Blob;
  image_base64?: string;
  venue_category_id?: string[] | string | null;
  attribute_ids?: string[] | string | null;
};

function toArrayOrNull(
  value: string[] | string | null | undefined,
): string[] | null {
  if (value === undefined || value === null) return null;
  if (Array.isArray(value)) return value;
  return value.trim().length > 0 ? [value.trim()] : null;
}

function normalizeBoolean(
  value: boolean | string | number | null | undefined,
): boolean | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    return value === "1" || value.toLowerCase() === "true";
  }
  if (typeof value === "number") return value === 1;
  return null;
}

export class VenuesApiController
  extends Controller<VenueInsertPayload | VenueUpdatePayload> {
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("VenuesAPI GET", { id });
    const { client } = await AuthenticationService.authenticate(_req!);

    if (id) {
      try {
        const row = await SupabaseVenuesService.getById(client, id);
        if (!row) {
          return ResponseService.error(
            "Venue not found",
            "NOT_FOUND",
            404,
            undefined,
            ResponseType.API,
          );
        }
        const enriched = await SupabaseVenuesService.enrichVenueRow(
          client,
          row,
        );
        return ResponseService.success(
          enriched,
          200,
          undefined,
          ResponseType.API,
        );
      } catch (error: unknown) {
        return ResponseService.error(
          "Error fetching venue",
          "VENUES_GET_BY_ID_ERROR",
          400,
          { error: error instanceof Error ? error.message : String(error) },
          ResponseType.API,
        );
      }
    }

    // list with filters
    const url = new URL(_req!.url);
    const venue_category_id = url.searchParams.get("venue_category_id") ||
      undefined;
    const include_subcategories_param = url.searchParams.get(
      "include_subcategories",
    );
    const include_subcategories = include_subcategories_param !== "false" &&
      include_subcategories_param !== "0";
    const attribute_ids_raw = url.searchParams.get("attribute_ids") ||
      undefined;
    const attribute_ids = attribute_ids_raw
      ? (attribute_ids_raw.includes(",")
        ? attribute_ids_raw.split(",").map((s) => s.trim()).filter((s) =>
          s.length > 0
        )
        : [attribute_ids_raw.trim()])
      : undefined;
    const search = url.searchParams.get("search") || undefined;
    const limit = url.searchParams.get("limit")
      ? parseInt(url.searchParams.get("limit")!, 10)
      : undefined;
    const offset = url.searchParams.get("offset")
      ? parseInt(url.searchParams.get("offset")!, 10)
      : undefined;
    const page = url.searchParams.get("page")
      ? parseInt(url.searchParams.get("page")!, 10)
      : undefined;

    try {
      const { data, pagination } = await SupabaseVenuesService.listEnriched(
        client,
        {
          venue_category_id,
          include_subcategories,
          attribute_ids,
          search,
          limit,
          offset,
          page,
        },
      );
      return ResponseService.success(
        data,
        200,
        {
          pagination,
          filters: {
            venue_category_id,
            include_subcategories,
            attribute_ids: attribute_ids_raw || undefined,
            search,
          },
        },
        ResponseType.API,
      );
    } catch (error: unknown) {
      return ResponseService.error(
        "Error fetching venues",
        "VENUES_GET_LIST_ERROR",
        400,
        { error: error instanceof Error ? error.message : String(error) },
        ResponseType.API,
      );
    }
  }

  override async post(
    data: VenueInsertPayload,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenuesAPI POST", { data });
    const { client } = await AuthenticationService.authenticate(_req!);

    // Handle image upload if provided
    let imageStoragePath: string | null = null;
    let imageStorageId: string | null = null;
    if (data.image_file || data.image_base64) {
      const imageData = data.image_file || data.image_base64!;
      const fileName = data.image_file instanceof File
        ? data.image_file.name
        : "uploaded-image.jpg";
      const uploadResult = await SupabaseVenuesService.uploadVenueImage(
        client,
        imageData,
        fileName,
      );
      if (uploadResult) {
        imageStoragePath = uploadResult.path;
        imageStorageId = uploadResult.id || null;
      }
    }

    // Prepare payload according to DB types
    const payload = {
      name: data.name?.trim() ?? null,
      description: data.description?.trim() ?? null,
      contact_id: data.contact_id ?? null,
      venue_category_id: toArrayOrNull(data.venue_category_id) ?? null,
      attribute_ids: toArrayOrNull(data.attribute_ids) ?? null,
      location_latitude: data.location_latitude?.trim() ?? null,
      location_longitude: data.location_longitude?.trim() ?? null,
      address: data.address?.trim() ?? null,
      phone_no: data.phone_no?.trim() ?? null,
      email: data.email?.trim() ?? null,
      order_display: data.order_display ?? null,
      is_active: normalizeBoolean(data.is_active),
      business_hours: data.business_hours ?? null,
      image_featured_id: imageStorageId ?? data.image_featured_id ?? null,
    } as const;

    try {
      const created = await SupabaseVenuesService.create(
        client,
        payload as unknown as Record<string, unknown>,
      );
      const enriched = await SupabaseVenuesService.enrichVenueRow(
        client,
        created,
        imageStoragePath || undefined,
      );
      return ResponseService.created(
        enriched as EnrichedVenue,
        created.id,
        ResponseType.API,
      );
    } catch (error: unknown) {
      return ResponseService.error(
        "Error creating venue",
        "VENUES_CREATE_ERROR",
        400,
        { error: error instanceof Error ? error.message : String(error) },
        ResponseType.API,
      );
    }
  }

  override async put(
    id: string,
    data: VenueUpdatePayload,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenuesAPI PUT", { id, data });
    const { client } = await AuthenticationService.authenticate(_req!);

    let imageStoragePath: string | null = null;
    let imageStorageId: string | null = null;
    if (data.image_file || data.image_base64) {
      const imageData = data.image_file || data.image_base64!;
      const fileName = data.image_file instanceof File
        ? data.image_file.name
        : "uploaded-image.jpg";
      const uploadResult = await SupabaseVenuesService.uploadVenueImage(
        client,
        imageData,
        fileName,
      );
      if (uploadResult) {
        imageStoragePath = uploadResult.path;
        imageStorageId = uploadResult.id || null;
      }
    }

    const changes: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.name !== undefined) {
      changes.name = data.name ? data.name.trim() : null;
    }
    if (data.description !== undefined) {
      changes.description = data.description ? data.description.trim() : null;
    }
    if (data.location_latitude !== undefined) {
      changes.location_latitude = data.location_latitude
        ? data.location_latitude.trim()
        : null;
    }
    if (data.location_longitude !== undefined) {
      changes.location_longitude = data.location_longitude
        ? data.location_longitude.trim()
        : null;
    }
    if (data.phone_no !== undefined) {
      changes.phone_no = data.phone_no ? data.phone_no.trim() : null;
    }
    if (data.email !== undefined) {
      changes.email = data.email ? data.email.trim() : null;
    }
    if (data.address !== undefined) {
      changes.address = data.address ? data.address.trim() : null;
    }
    if (data.order_display !== undefined) {
      changes.order_display = data.order_display;
    }
    if (data.contact_id !== undefined) {
      changes.contact_id = data.contact_id || null;
    }
    if (data.venue_category_id !== undefined) {
      changes.venue_category_id = toArrayOrNull(data.venue_category_id);
    }
    if (data.attribute_ids !== undefined) {
      changes.attribute_ids = toArrayOrNull(data.attribute_ids);
    }
    if (data.is_active !== undefined) {
      changes.is_active = normalizeBoolean(data.is_active);
    }
    if (data.business_hours !== undefined) {
      changes.business_hours = data.business_hours;
    }
    if (data.image_featured_id !== undefined || imageStorageId) {
      changes.image_featured_id = imageStorageId || data.image_featured_id ||
        null;
    }

    try {
      const updated = await SupabaseVenuesService.update(
        client,
        id,
        changes as unknown as Record<string, unknown>,
      );
      const enriched = await SupabaseVenuesService.enrichVenueRow(
        client,
        updated,
        imageStoragePath || undefined,
      );
      return ResponseService.success(
        enriched as EnrichedVenue,
        200,
        undefined,
        ResponseType.API,
      );
    } catch (error: unknown) {
      return ResponseService.error(
        "Error updating venue",
        "VENUES_UPDATE_ERROR",
        400,
        { error: error instanceof Error ? error.message : String(error) },
        ResponseType.API,
      );
    }
  }

  override async delete(id: string, _req?: Request): Promise<Response> {
    this.logAction("VenuesAPI DELETE", { id });
    const { client } = await AuthenticationService.authenticate(_req!);

    try {
      const result = await SupabaseVenuesService.softDelete(client, id);
      return ResponseService.success(result, 200, undefined, ResponseType.API);
    } catch (error: unknown) {
      return ResponseService.error(
        "Error deleting venue",
        "VENUES_DELETE_ERROR",
        400,
        { error: error instanceof Error ? error.message : String(error) },
        ResponseType.API,
      );
    }
  }
}
