import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";
import { SupabaseClient } from "../../_shared/supabase/supabaseClient.ts";

// Define resource data interface
interface VenueCategoriesData {
  name: string;
  parent_id?: string;
  active?: boolean | string | number;
  [key: string]: unknown;
}
// Interface for the enriched response data
interface VenueCategoryResponseData extends VenueCategoriesData {
  parent_name?: string;
  children?: VenueCategoryResponseData[];
  level?: number;
  has_children?: boolean;
}

export class VenueCategoriesApiController extends Controller<VenueCategoriesData> {
  
  // UUID validation helper
  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  // Boolean conversion helper
  private convertBooleanValue(value: any): boolean {
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "string") {
      return value === "1";
    }
    if (typeof value === "number") {
      return value === 1;
    }
    return false;
  }

   // Validation method
  private validateVenueCategoriesData(data: VenueCategoriesData,): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate required fields
  if (
      !data.name || typeof data.name !== "string" ||
      data.name.trim() === ""
  ) {
      errors.push("name is required and must be a non-empty string");
  }

  // Validate parent_id if provided
  if (data.parent_id !== undefined && data.parent_id !== null) {
    if (typeof data.parent_id === "string" && !this.isValidUUID(data.parent_id)) {
      errors.push("parent_id must be a valid UUID");
    }
  }

  // Validate active if provided
  if (data.active !== undefined) {
    if (typeof data.active !== "boolean" && 
        typeof data.active !== "string" && 
        typeof data.active !== "number") {
      errors.push("active must be a boolean, string ('1'/'0'), or number (1/0)");
    } else if (typeof data.active === "string" && 
               data.active !== "1" && 
               data.active !== "0") {
      errors.push("active string value must be '1' or '0'");
    } else if (typeof data.active === "number" && 
               data.active !== 1 && 
               data.active !== 0) {
      errors.push("active number value must be 1 or 0");
    }
  }

  return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validation method for updates (only validates present fields)
  private validateVenueCategoriesDataForUpdate(
    data: Partial<VenueCategoriesData>,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate name if present
    if (data.name !== undefined) {
      if (
        !data.name || typeof data.name !== "string" ||
        data.name.trim() === ""
      ) {
        errors.push("name must be a non-empty string");
      }
    }

    // Validate parent_id if present
    if (data.parent_id !== undefined && data.parent_id !== null) {
      if (typeof data.parent_id === "string" && !this.isValidUUID(data.parent_id)) {
        errors.push("parent_id must be a valid UUID");
      }
    }

    // Validate active if present
    if (data.active !== undefined) {
      if (typeof data.active !== "boolean" && 
          typeof data.active !== "string" && 
          typeof data.active !== "number") {
        errors.push("active must be a boolean, string ('1'/'0'), or number (1/0)");
      } else if (typeof data.active === "string" && 
                 data.active !== "1" && 
                 data.active !== "0") {
        errors.push("active string value must be '1' or '0'");
      } else if (typeof data.active === "number" && 
                 data.active !== 1 && 
                 data.active !== 0) {
        errors.push("active number value must be 1 or 0");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

     // Helper method to get related data separately
     private async getRelatedData(client: SupabaseClient, venueCategoryItem: any): Promise<any> {
      if (!venueCategoryItem) {
        return { parent_name: null };
      }
  
      const promises = [];
  
      // Get category data
      if (venueCategoryItem.parent_id) {
        promises.push(
          client
            .from('venue_categories')
            .select('id, name')
            .eq('id', venueCategoryItem.parent_id)
            .single()
            .then(({ data, error }) => ({ parent_name: error ? null : data }))
        );
      } else {
        promises.push(Promise.resolve({ parent_name: null }));
      }
  
      const results = await Promise.all(promises);
      return Object.assign({}, ...results);
    }
  
          // Helper method to enrich venue category data with computed fields
     private async enrichVenueCategoryData(client: SupabaseClient, venueCategoryItem: any): Promise<VenueCategoryResponseData> {
      const enriched: VenueCategoryResponseData = { ...venueCategoryItem };

      // Get related data
      const relatedData = await this.getRelatedData(client, venueCategoryItem);

      // Add parent_name
      if (relatedData.parent_name?.name) {
        enriched.parent_name = relatedData.parent_name.name;
      }

      return enriched;
    }

    // Helper method to build hierarchical data structure
    private async buildHierarchicalData(client: SupabaseClient): Promise<VenueCategoryResponseData[]> {
      // First, get all categories
      const { data: allCategories, error } = await client
        .from("venue_categories")
        .select("*")
        .is("deleted_at", null)
        .order("name", { ascending: true });

      if (error || !allCategories) {
        console.error("Error fetching categories for hierarchy:", error);
        return [];
      }

      // Enrich all categories
      const enrichedCategories = await Promise.all(
        allCategories.map(async (category: any) => {
          const enriched = await this.enrichVenueCategoryData(client, category);
          enriched.children = [];
          enriched.level = 0;
          enriched.has_children = false;
          return enriched;
        })
      );

      // Create a map for quick lookup
      const categoryMap = new Map<string, VenueCategoryResponseData>();
      enrichedCategories.forEach(category => {
        categoryMap.set(category.id!, category);
      });

      // Build hierarchy
      const rootCategories: VenueCategoryResponseData[] = [];

      enrichedCategories.forEach(category => {
        if (!category.parent_id) {
          // Root category
          category.level = 0;
          rootCategories.push(category);
        } else {
          // Child category
          const parent = categoryMap.get(category.parent_id);
          if (parent) {
            category.level = (parent.level || 0) + 1;
            parent.children!.push(category);
            parent.has_children = true;
          }
        }
      });

      // Sort children recursively
      const sortChildren = (categories: VenueCategoryResponseData[]) => {
        categories.sort((a, b) => a.name.localeCompare(b.name));
        categories.forEach(category => {
          if (category.children && category.children.length > 0) {
            sortChildren(category.children);
          }
        });
      };

      sortChildren(rootCategories);
      return rootCategories;
    }

    // Helper method to flatten hierarchical data for display
    private flattenHierarchy(categories: VenueCategoryResponseData[], level = 0): VenueCategoryResponseData[] {
      const flattened: VenueCategoryResponseData[] = [];
      
      categories.forEach(category => {
        // Add the category with its level
        const flatCategory = { ...category };
        flatCategory.level = level;
        delete flatCategory.children; // Remove children from flattened version
        flattened.push(flatCategory);
        
        // Add children recursively
        if (category.children && category.children.length > 0) {
          flattened.push(...this.flattenHierarchy(category.children, level + 1));
        }
      });
      
      return flattened;
    }
  

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("VenueCategoriesAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    // Extract query parameters from the request URL
    let parentIdFilter: string | null = null;
    let parentIdValue: string | null = null;
    let searchTerm: string | null = null;
    let hierarchical = false;
    let limit = 20; // Default limit
    let offset = 0; // Default offset
    let page: number | null = 1;

    if (_req) {
      const url = new URL(_req.url);
      const parentIdParam = url.searchParams.get('parent_id');
      const hierarchyParam = url.searchParams.get('hierarchy');
      searchTerm = url.searchParams.get('search');
      
      console.log("DEBUG: Raw URL parameters:", {
        parent_id: parentIdParam,
        hierarchy: hierarchyParam,
        search: searchTerm,
        limit: url.searchParams.get('limit'),
        offset: url.searchParams.get('offset'),
        page: url.searchParams.get('page'),
        fullUrl: _req.url
      });
      
      // Handle hierarchy parameter
      if (hierarchyParam && (hierarchyParam === 'true' || hierarchyParam === '1')) {
        hierarchical = true;
      }
      
      // Handle parent_id filtering
      if (parentIdParam) {
        if (parentIdParam === 'is.null') {
          parentIdFilter = 'is.null';
        } else if (parentIdParam.startsWith('eq.')) {
          // Handle PostgREST format: eq.{uuid}
          parentIdValue = parentIdParam.substring(3);
          parentIdFilter = 'eq';
        } else {
          // Handle direct UUID format
          parentIdValue = parentIdParam;
          parentIdFilter = 'eq';
        }
      }
      
      // Parse pagination parameters
      const limitParam = url.searchParams.get('limit');
      const offsetParam = url.searchParams.get('offset');
      const pageParam = url.searchParams.get('page');

      if (limitParam) {
        const parsedLimit = parseInt(limitParam, 10);
        if (!isNaN(parsedLimit) && parsedLimit > 0 && parsedLimit <= 100) {
          limit = parsedLimit;
        }
      }

      if (offsetParam) {
        const parsedOffset = parseInt(offsetParam, 10);
        if (!isNaN(parsedOffset) && parsedOffset >= 0) {
          offset = parsedOffset;
        }
      }

      if (pageParam) {
        const parsedPage = parseInt(pageParam, 10);
        if (!isNaN(parsedPage) && parsedPage >= 1) {
          page = parsedPage;
          offset = (page - 1) * limit;
        }
      }

      // Clean and validate search term
      if (searchTerm) {
        searchTerm = searchTerm.trim();
        if (searchTerm.length === 0) {
          searchTerm = null;
        }
      }
    }

    console.log("DEBUG: Processed parameters:", {
      parentIdFilter,
      parentIdValue,
      hierarchical,
      searchTerm,
      limit,
      offset,
      page
    });

    if (id) {
      console.log(`API: Fetching venue category with id: ${id}`);
      return client
        .from("venue_categories")
        .select("*")
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(async ({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching venue category",
              error.code,
              400,
              error,
              ResponseType.API,
            );
          }

          if (!data) {
            return ResponseService.error(
              "Venue category not found",
              "NOT_FOUND",
              404,
              undefined,
              ResponseType.API,
            );
          }

          const enrichedData = await this.enrichVenueCategoryData(client, data);

          return ResponseService.success(
            enrichedData,
            200,
            undefined,
            ResponseType.API,
          );
        });
    }

    // Build base query for counting total items
    let countQuery = client
      .from("venue_categories")
      .select("*", { count: "exact", head: true })
      .is("deleted_at", null);

    // Build query for fetching multiple venue categories
    let query = client
      .from("venue_categories")
      .select("*")
      .is("deleted_at", null);

    // Handle hierarchical request first (bypasses normal filtering)
    if (hierarchical) {
      console.log("DEBUG: Building hierarchical response");
      const hierarchicalData = await this.buildHierarchicalData(client);
      
      // Apply search filter to hierarchical data if provided
      let filteredData = hierarchicalData;
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        filteredData = hierarchicalData.filter(category => 
          category.name.toLowerCase().includes(searchLower) ||
          (category.children && category.children.some(child => 
            child.name.toLowerCase().includes(searchLower)
          ))
        );
      }
      
      return ResponseService.success(
        filteredData,
        200,
        {
          hierarchical: true,
          total_categories: filteredData.length,
          filters: {
            search: searchTerm,
            hierarchy: true
          }
        },
        ResponseType.API,
      );
    }

    // Add parent_id filter if provided
    if (parentIdFilter) {
      console.log("DEBUG: Adding parent_id filter:", parentIdFilter, "value:", parentIdValue);
      if (parentIdFilter === 'is.null') {
        query = query.is("parent_id", null);
        countQuery = countQuery.is("parent_id", null);
      } else if (parentIdFilter === 'eq' && parentIdValue) {
        query = query.eq("parent_id", parentIdValue);
        countQuery = countQuery.eq("parent_id", parentIdValue);
      }
    }

    // Add search filter if provided
    if (searchTerm) {
      console.log("DEBUG: Adding search filter:", searchTerm);
      const searchPattern = `%${searchTerm}%`;
      query = query.ilike("name", searchPattern);
      countQuery = countQuery.ilike("name", searchPattern);
    }

    // Log the current operation
    const logParams: string[] = [];
    if (parentIdFilter) {
      if (parentIdFilter === 'is.null') {
        logParams.push(`parent_id: is.null`);
      } else if (parentIdFilter === 'eq' && parentIdValue) {
        logParams.push(`parent_id: eq.${parentIdValue}`);
      }
    }
    if (hierarchical) logParams.push(`hierarchy: true`);
    if (searchTerm) logParams.push(`search: "${searchTerm}"`);
    logParams.push(`limit: ${limit}, offset: ${offset}`);

    if (logParams.length > 0) {
      console.log(`API: Fetching venue categories with ${logParams.join(', ')}`);
    } else {
      console.log(`API: Fetching all venue categories with pagination (limit: ${limit}, offset: ${offset})`);
    }

    // Get total count first
    console.log("DEBUG: Executing count query...");
    const countResult = await countQuery;
    console.log("DEBUG: Count query result:", countResult);
    const totalCount = countResult.count || 0;

    // Apply pagination and execute main query
    console.log("DEBUG: Executing main query with range:", { offset, end: offset + limit - 1 });
    return query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)
      .then(async ({ data, error }) => {
        if (error) {
          console.log("DEBUG: Query error:", error);
          return ResponseService.error(
            "Error fetching venue categories",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        console.log("DEBUG: Raw data from database:", data);
        console.log("DEBUG: Data length:", data?.length);

        // Check if data exists and is an array
        if (!data || !Array.isArray(data)) {
          console.log("No data returned or data is not an array");
          return ResponseService.success(
            [],
            200,
            {
              pagination: {
                total: totalCount,
                limit: limit,
                offset: offset,
                page: page || Math.floor(offset / limit) + 1,
                totalPages: Math.ceil(totalCount / limit),
                hasNext: offset + limit < totalCount,
                hasPrevious: offset > 0
              },
              filters: {
              parent_id: parentIdFilter === 'is.null' ? 'is.null' : (parentIdFilter === 'eq' && parentIdValue ? `eq.${parentIdValue}` : null),
              search: searchTerm,
              hierarchy: hierarchical
            }
            },
            ResponseType.API,
          );
        }

        // Enrich all venue categories items
        const enrichedData = await Promise.all(
          data.map(async (venueCategoryItem: any) => {
            console.log("Processing venueCategoryItem:", venueCategoryItem);
            if (!venueCategoryItem) {
              console.log("venueCategoryItem is null or undefined");
              return null;
            }
            return await this.enrichVenueCategoryData(client, venueCategoryItem);
          })
        );

        // Filter out null values
        const validEnrichedData = enrichedData.filter(item => item !== null);

        // Return data with pagination metadata
        return ResponseService.success(
          validEnrichedData,
          200,
          {
            pagination: {
              total: totalCount,
              limit: limit,
              offset: offset,
              page: page || Math.floor(offset / limit) + 1,
              totalPages: Math.ceil(totalCount / limit),
              hasNext: offset + limit < totalCount,
              hasPrevious: offset > 0
            },
            filters: {
              parent_id: parentIdFilter === 'is.null' ? 'is.null' : (parentIdFilter === 'eq' && parentIdValue ? `eq.${parentIdValue}` : null),
              search: searchTerm,
              hierarchy: hierarchical
            }
          },
          ResponseType.API,
        );
      });
  }

  override async post(
    data: VenueCategoriesData,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenueCategoriesAPI POST", { data });

    // Validate news category data
    const validation = this.validateVenueCategoriesData(data);
    if (!validation.isValid) {
      return Promise.resolve(ResponseService.error(
        "Validation failed",
        "VALIDATION_ERROR",
        400,
        { errors: validation.errors },
        ResponseType.API,
      ));
    }

    const { client } = await AuthenticationService.authenticate(_req!);

    // Prepare data for insertion (trim strings)
    const venueCategoryData: Record<string, any> = {
      name: data.name.trim(),
    };

    // Add parent_id if provided
    if (data.parent_id !== undefined) {
      venueCategoryData.parent_id = data.parent_id || null;
    }

    // Add active flag if provided
    if (data.active !== undefined) {
      venueCategoryData.active = this.convertBooleanValue(data.active);
    }

    console.log("API: Creating new venue category", venueCategoryData);

    return client
      .from("venue_categories")
      .insert(venueCategoryData)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating venue category",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        return ResponseService.created(
          data,
          data.id,
          ResponseType.API,
        );
      });
  }

  override async put(
    id: string,
    data: Partial<VenueCategoriesData>,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenueCategoriesAPI PUT", { id, data });

    // Validate venue category data (only validates present fields)
    const validation = this.validateVenueCategoriesDataForUpdate(data);
    if (!validation.isValid) {
      return Promise.resolve(ResponseService.error(
        "Validation failed",
        "VALIDATION_ERROR",
        400,
        { errors: validation.errors },
        ResponseType.API,
      ));
    }

    const { client } = await AuthenticationService.authenticate(_req!);

    // Prepare data for update (only include fields that were sent)
    const venueCategoryData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Only add name field if it was provided in the request
    if (data.name !== undefined) {
      venueCategoryData.name = data.name.trim();
    }

    // Add parent_id if provided
    if (data.parent_id !== undefined) {
      venueCategoryData.parent_id = data.parent_id || null;
    }

    // Add active flag if provided
    if (data.active !== undefined) {
      venueCategoryData.active = this.convertBooleanValue(data.active);
    }

    console.log(`API: Updating venue category with id: ${id}`, venueCategoryData);

    return client
      .from("venue_categories")
      .update(venueCategoryData)
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating venue category",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        return ResponseService.success(
          data,
          200,
          undefined,
          ResponseType.API,
        );
      });
  }
  
  override async delete(id: string, _req?: Request): Promise<Response> {
    this.logAction("VenueCategoriesAPI DELETE", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    console.log(`API: Soft deleting venue category with id: ${id}`);

    return client
      .from("venue_categories")
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error deleting venue category",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        return ResponseService.success(
          { deleted: true, id: data.id },
          200,
          undefined,
          ResponseType.API,
        );
      });
  }
}