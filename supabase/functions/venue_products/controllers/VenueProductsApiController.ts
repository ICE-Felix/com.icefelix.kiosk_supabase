import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";
import {
    type EnrichedVenueProduct,
    SupabaseVenueProductsService,
} from "../../_shared/supabase/venue_products/supabaseVenueProducts.ts";
import type {
    TablesInsert as _TablesInsert,
    TablesUpdate as _TablesUpdate,
} from "../../_shared/supabase/venue_products/venue_products.types.ts";
import {
    applyOverrides,
    buildPayloadBase,
    normalizeBoolean,
} from "../../_shared/utils/payload.ts";

type VenueProductInsertPayload = _TablesInsert<"venue_products">;
type VenueProductUpdatePayload = _TablesUpdate<"venue_products">;

export class VenueProductsApiController
    extends Controller<VenueProductInsertPayload | VenueProductUpdatePayload> {
    override async get(id?: string, _req?: Request): Promise<Response> {
        this.logAction("VenueProductsAPI GET", { id });
        const { client } = await AuthenticationService.authenticate(_req!);

        if (id) {
            try {
                const row = await SupabaseVenueProductsService.getById(
                    client,
                    id,
                );
                if (!row) {
                    return ResponseService.error(
                        "Venue product not found",
                        "NOT_FOUND",
                        404,
                        undefined,
                        ResponseType.API,
                    );
                }
                return ResponseService.success(
                    row as EnrichedVenueProduct,
                    200,
                    undefined,
                    ResponseType.API,
                );
            } catch (error: unknown) {
                return ResponseService.error(
                    "Error fetching venue product",
                    "VENUE_PRODUCTS_GET_BY_ID_ERROR",
                    400,
                    {
                        error: error instanceof Error
                            ? error.message
                            : String(error),
                    },
                    ResponseType.API,
                );
            }
        }

        const url = new URL(_req!.url);
        const venue_id = url.searchParams.get("venue_id") || undefined;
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
            const { data, pagination } = await SupabaseVenueProductsService
                .list(
                    client,
                    { venue_id, search, limit, offset, page },
                );
            return ResponseService.success(
                data as EnrichedVenueProduct[],
                200,
                { pagination, filters: { venue_id, search } },
                ResponseType.API,
            );
        } catch (error: unknown) {
            return ResponseService.error(
                "Error fetching venue products",
                "VENUE_PRODUCTS_GET_LIST_ERROR",
                400,
                {
                    error: error instanceof Error
                        ? error.message
                        : String(error),
                },
                ResponseType.API,
            );
        }
    }

    override async post(
        data: VenueProductInsertPayload,
        _req?: Request,
    ): Promise<Response> {
        this.logAction("VenueProductsAPI POST", { data });
        const { client } = await AuthenticationService.authenticate(_req!);

        const base = buildPayloadBase(data as Record<string, unknown>);
        const payload = applyOverrides(base, data as Record<string, unknown>, {
            // Example override: normalize a potential boolean field if schema contains one in future
            active: (current, d) =>
                d["active"] !== undefined
                    ? normalizeBoolean(
                        d["active"] as
                            | boolean
                            | string
                            | number
                            | null
                            | undefined,
                    )
                    : current,
        }) as Partial<_TablesInsert<"venue_products">>;

        try {
            const created = await SupabaseVenueProductsService.create(
                client,
                payload,
            );
            return ResponseService.created(
                created as EnrichedVenueProduct,
                (created as { id: string }).id,
                ResponseType.API,
            );
        } catch (error: unknown) {
            return ResponseService.error(
                "Error creating venue product",
                "VENUE_PRODUCTS_CREATE_ERROR",
                400,
                {
                    error: error instanceof Error ? error.message : error,
                },
                ResponseType.API,
            );
        }
    }

    override async put(
        id: string,
        data: VenueProductUpdatePayload,
        _req?: Request,
    ): Promise<Response> {
        this.logAction("VenueProductsAPI PUT", { id, data });
        const { client } = await AuthenticationService.authenticate(_req!);

        const base = buildPayloadBase(data as Record<string, unknown>);
        const changes = applyOverrides(base, data as Record<string, unknown>, {
            active: (current, d) =>
                d["active"] !== undefined
                    ? normalizeBoolean(
                        d["active"] as
                            | boolean
                            | string
                            | number
                            | null
                            | undefined,
                    )
                    : current,
        }) as Partial<_TablesUpdate<"venue_products">>;

        try {
            const updated = await SupabaseVenueProductsService.update(
                client,
                id,
                changes,
            );
            return ResponseService.success(
                updated as EnrichedVenueProduct,
                200,
                undefined,
                ResponseType.API,
            );
        } catch (error: unknown) {
            return ResponseService.error(
                "Error updating venue product",
                "VENUE_PRODUCTS_UPDATE_ERROR",
                400,
                {
                    error: error instanceof Error
                        ? error.message
                        : String(error),
                },
                ResponseType.API,
            );
        }
    }

    override async delete(id: string, _req?: Request): Promise<Response> {
        this.logAction("VenueProductsAPI DELETE", { id });
        const { client } = await AuthenticationService.authenticate(_req!);
        try {
            const result = await SupabaseVenueProductsService.softDelete(
                client,
                id,
            );
            return ResponseService.success(
                result,
                200,
                undefined,
                ResponseType.API,
            );
        } catch (error: unknown) {
            return ResponseService.error(
                "Error deleting venue product",
                "VENUE_PRODUCTS_DELETE_ERROR",
                400,
                {
                    error: error instanceof Error
                        ? error.message
                        : String(error),
                },
                ResponseType.API,
            );
        }
    }
}
