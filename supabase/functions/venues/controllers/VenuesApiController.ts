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

import {
  applyOverrides,
  buildPayloadBase,
  normalizeBoolean,
  toArrayOrNull,
} from "../../_shared/utils/payload.ts";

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

    // Build payload base
    const payloadBase = buildPayloadBase(data as Record<string, unknown>, {
      exclude: ["image_file", "image_base64"],
    });
    // Apply overrides
    const payloadWithOverrides = applyOverrides(
      payloadBase,
      data as Record<string, unknown>,
      {
        venue_category_id: (_current, d) =>
          toArrayOrNull(
            d["venue_category_id"] as string[] | string | null | undefined,
          ),
        attribute_ids: (_current, d) =>
          toArrayOrNull(
            d["attribute_ids"] as string[] | string | null | undefined,
          ),
        is_active: (_current, d) =>
          normalizeBoolean(
            d["is_active"] as boolean | string | number | null | undefined,
          ),
        image_featured_id: (_current) =>
          imageStorageId ?? data.image_featured_id ?? null,
        card_details: (_current, d) =>
          d["card_details"] !== undefined
            ? (typeof d["card_details"] === "string" ? d["card_details"] : null)
            : undefined,
      },
    );

    const payload = payloadWithOverrides as Partial<_TablesInsert<"venues">>;

    try {
      const created = await SupabaseVenuesService.create(client, payload);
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

    // Build changes base
    const changesBase = buildPayloadBase(data as Record<string, unknown>, {
      exclude: ["image_file", "image_base64"],
    });
    changesBase["updated_at"] = new Date().toISOString();
    // Apply overrides
    const changesWithOverrides = applyOverrides(
      changesBase,
      data as Record<string, unknown>,
      {
        venue_category_id: (_current, d) =>
          d["venue_category_id"] !== undefined
            ? toArrayOrNull(
              d["venue_category_id"] as string[] | string | null | undefined,
            )
            : undefined,
        attribute_ids: (_current, d) =>
          d["attribute_ids"] !== undefined
            ? toArrayOrNull(
              d["attribute_ids"] as string[] | string | null | undefined,
            )
            : undefined,
        is_active: (_current, d) =>
          d["is_active"] !== undefined
            ? normalizeBoolean(
              d["is_active"] as boolean | string | number | null | undefined,
            )
            : undefined,
        image_featured_id: (_current) =>
          imageStorageId !== null || data.image_featured_id !== undefined
            ? (imageStorageId || data.image_featured_id || null)
            : undefined,
        card_details: (_current, d) =>
          d["card_details"] !== undefined
            ? (typeof d["card_details"] === "string" ? d["card_details"] : null)
            : undefined,
      },
    );

    const changes: Partial<_TablesUpdate<"venues">> =
      changesWithOverrides as Partial<_TablesUpdate<"venues">>;

    try {
      const updated = await SupabaseVenuesService.update(client, id, changes);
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
