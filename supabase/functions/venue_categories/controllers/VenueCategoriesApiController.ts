import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";
import { SupabaseClient } from "../../_shared/supabase/supabaseClient.ts";

// Define resource data interface
interface VenueCategoriesData {
  name: string;
  parent_id?: string | null; // UUID for levels 2&3, null for level 1
  level: number; // 1=parent, 2=subcategory, 3=filter
  active?: boolean | string | number;
  [key: string]: unknown;
}
// Interface for the enriched response data
interface VenueCategoryResponseData extends VenueCategoriesData {
  parent_name?: string;
  children?: VenueCategoryResponseData[];
  has_children?: boolean;
  level_name?: string; // Human-readable level name
  full_path?: string; // Full category path (e.g., "Ateliere si cursuri > Limbi > Engleza")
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

  // Helper method to get level name
  private getLevelName(level: number): string {
    switch (level) {
      case 1: return "Parent Category";
      case 2: return "Subcategory";
      case 3: return "Filter Option";
      default: return "Unknown Level";
    }
  }

  // Helper method to validate level-parent relationship
  private async validateLevelParentConsistency(
    client: SupabaseClient, 
    level: number, 
    parent_id?: string | null
  ): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    // Level 1 (Parent) cannot have a parent
    if (level === 1 && parent_id) {
      errors.push("Level 1 (Parent Category) cannot have a parent_id");
    }

    // Level 2 and 3 must have a parent
    if ((level === 2 || level === 3) && !parent_id) {
      errors.push(`Level ${level} (${this.getLevelName(level)}) must have a parent_id`);
    }

    // If parent_id is provided, validate the parent's level
    if (parent_id && level > 1) {
      try {
        const { data: parent, error } = await client
          .from("venue_categories")
          .select("id, level")
          .eq("id", parent_id)
          .is("deleted_at", null)
          .single();

        if (error || !parent) {
          errors.push("Parent category not found");
        } else {
          const expectedParentLevel = level - 1;
          if (parent.level !== expectedParentLevel) {
            errors.push(
              `Level ${level} (${this.getLevelName(level)}) can only have a Level ${expectedParentLevel} (${this.getLevelName(expectedParentLevel)}) parent, but parent is Level ${parent.level} (${this.getLevelName(parent.level)})`
            );
          }
        }
      } catch (error) {
        errors.push("Error validating parent category");
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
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

  // Validate level (required field)
  if (data.level === undefined || data.level === null) {
    errors.push("level is required");
  } else if (typeof data.level !== "number" || ![1, 2, 3].includes(data.level)) {
    errors.push("level must be 1 (Parent Category), 2 (Subcategory), or 3 (Filter Option)");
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

    // Validate level if present
    if (data.level !== undefined) {
      if (typeof data.level !== "number" || ![1, 2, 3].includes(data.level)) {
        errors.push("level must be 1 (Parent Category), 2 (Subcategory), or 3 (Filter Option)");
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
        return { parent_name: null, full_path: null };
      }
  
      // Get parent data if this category has a parent
      let parentData = null;
      if (venueCategoryItem.parent_id) {
        const { data, error } = await client
          .from('venue_categories')
          .select('id, name, parent_id, level')
          .eq('id', venueCategoryItem.parent_id)
          .single();
        
        if (!error && data) {
          parentData = data;
        }
      }
      
      // Build full path by traversing up the hierarchy
      const fullPath = await this.buildFullPath(client, venueCategoryItem);
      
      return {
        parent_name: parentData?.name || null,
        full_path: fullPath
      };
    }

    // Helper method to build full path by traversing up the hierarchy
    private async buildFullPath(client: SupabaseClient, category: any): Promise<string> {
      const pathParts: string[] = [];
      let currentCategory = category;
      const visitedIds = new Set<string>(); // Prevent infinite loops
      
      // Build path from current category up to root
      while (currentCategory && !visitedIds.has(currentCategory.id)) {
        visitedIds.add(currentCategory.id);
        pathParts.unshift(currentCategory.name);
        
        // If this category has a parent, fetch it
        if (currentCategory.parent_id) {
          try {
            const { data: parentCategory, error } = await client
              .from('venue_categories')
              .select('id, name, parent_id, level')
              .eq('id', currentCategory.parent_id)
              .is('deleted_at', null)
              .single();
            
            if (!error && parentCategory) {
              currentCategory = parentCategory;
            } else {
              // Parent not found or error, break the loop
              break;
            }
          } catch (error) {
            console.error("Error fetching parent category:", error);
            break;
          }
        } else {
          // No parent, we've reached the root
          break;
        }
      }
      
      return pathParts.join(' -> ');
    }
  
          // Helper method to enrich venue category data with computed fields
     private async enrichVenueCategoryData(client: SupabaseClient, venueCategoryItem: any): Promise<VenueCategoryResponseData> {
      const enriched: VenueCategoryResponseData = { ...venueCategoryItem };

      // Get related data
      const relatedData = await this.getRelatedData(client, venueCategoryItem);

      // Add parent_name - only for Level 2 (Subcategories)
      // Level 1 (Parent Categories) and Level 3 (Filter Options) don't have parent_name
      if (venueCategoryItem.level === 2 && relatedData.parent_name) {
        enriched.parent_name = relatedData.parent_name;
      }

      // Add level_name
      enriched.level_name = this.getLevelName(venueCategoryItem.level);

      // Add full_path
      enriched.full_path = relatedData.full_path;

      // Check if this category has children
      try {
        const { data: children, error } = await client
          .from('venue_categories')
          .select('id')
          .eq('parent_id', venueCategoryItem.id)
          .is('deleted_at', null)
          .limit(1);

        enriched.has_children = !error && children && children.length > 0;
      } catch (error) {
        enriched.has_children = false;
      }

      // Add URL for dropdown navigation based on level and if has children
      if (enriched.has_children) {
        const baseUrl = "/functions/v1/venue_categories";
        if (venueCategoryItem.level === 1) {
          // Level 1 (Parent) -> get Level 2 (Subcategories) 
          enriched.url = `${baseUrl}?parent_id=${venueCategoryItem.id}&level=eq.2`;
        } else if (venueCategoryItem.level === 2) {
          // Level 2 (Subcategory) -> get Level 3 (Filter Options)
          enriched.url = `${baseUrl}?parent_id=${venueCategoryItem.id}&level=eq.3`;
        }
        // Level 3 categories don't get URLs since they have no children
      }

      return enriched;
    }

    // Helper method to build hierarchical data structure
    private async buildHierarchicalData(client: SupabaseClient): Promise<VenueCategoryResponseData[]> {
      // First, get all categories, ordered by level then name
      const { data: allCategories, error } = await client
        .from("venue_categories")
        .select("*")
        .eq("active", true) // Only get active categories
        .is("deleted_at", null)
        .order("level", { ascending: true })
        .order("name", { ascending: true });

      if (error || !allCategories) {
        console.error("Error fetching categories for hierarchy:", error);
        return [];
      }

      // Separate categories by level
      const level1Categories = allCategories.filter((cat: any) => cat.level === 1);
      const level2Categories = allCategories.filter((cat: any) => cat.level === 2);  
      const level3Categories = allCategories.filter((cat: any) => cat.level === 3);

      // Enrich level 1 categories (Parent Categories)
      const enrichedLevel1 = await Promise.all(
        level1Categories.map(async (category: any) => {
          const enriched = await this.enrichVenueCategoryData(client, category);
          enriched.children = [];
          return enriched;
        })
      );

      // Build the three-level hierarchy
      for (const level1Category of enrichedLevel1) {
        // Find level 2 children (Subcategories)
        const level2Children = level2Categories.filter((cat: any) => cat.parent_id === level1Category.id);
        
        for (const level2Category of level2Children) {
          const enrichedLevel2 = await this.enrichVenueCategoryData(client, level2Category);
          enrichedLevel2.children = [];
          
          // Find level 3 children (Filter Options)
          const level3Children = level3Categories.filter((cat: any) => cat.parent_id === level2Category.id);
          
          for (const level3Category of level3Children) {
            const enrichedLevel3 = await this.enrichVenueCategoryData(client, level3Category);
            enrichedLevel2.children!.push(enrichedLevel3);
          }
          
          // Sort level 3 children
          enrichedLevel2.children!.sort((a, b) => a.name.localeCompare(b.name));
          level1Category.children!.push(enrichedLevel2);
        }
        
        // Sort level 2 children
        level1Category.children!.sort((a, b) => a.name.localeCompare(b.name));
      }

      return enrichedLevel1;
    }

    // Helper method to flatten hierarchical data for display
    private flattenHierarchy(categories: VenueCategoryResponseData[], level = 0): VenueCategoryResponseData[] {
      const flattened: VenueCategoryResponseData[] = [];
      
      categories.forEach(category => {
        // Add the category with its level
        const flatCategory = { ...category };
        delete flatCategory.children; // Remove children from flattened version
        flattened.push(flatCategory);
        
        // Add children recursively
        if (category.children && category.children.length > 0) {
          flattened.push(...this.flattenHierarchy(category.children, level + 1));
        }
      });
      
      return flattened;
    }

    // Helper method to get categories by level
    private async getCategoriesByLevel(
      client: SupabaseClient,
      level: number,
      parent_id?: string
    ): Promise<VenueCategoryResponseData[]> {
      console.log(`DEBUG getCategoriesByLevel: level=${level}, parent_id=${parent_id}`);
      
      let query = client
        .from("venue_categories")
        .select("*")
        .eq("level", level)
        .is("deleted_at", null)
        .order("name", { ascending: true });

      if (parent_id) {
        console.log(`DEBUG: Adding parent_id filter: ${parent_id}`);
        query = query.eq("parent_id", parent_id);
      } else if (level === 1) {
        console.log(`DEBUG: Level 1 - adding parent_id is null filter`);
        // Level 1 categories should have no parent
        query = query.is("parent_id", null);
      }

      console.log(`DEBUG: Executing query for level ${level}...`);
      const { data, error } = await query;

      if (error) {
        console.error(`Error fetching level ${level} categories:`, error);
        return [];
      }

      if (!data) {
        console.log(`DEBUG: No data returned for level ${level}`);
        return [];
      }

      console.log(`DEBUG: Found ${data.length} raw records for level ${level}`);
      console.log(`DEBUG: Raw data sample:`, data.length > 0 ? data[0] : 'No records');

      // Enrich the categories
      const enrichedCategories = await Promise.all(
        data.map(async (category: any) => {
          return await this.enrichVenueCategoryData(client, category);
        })
      );

      console.log(`DEBUG: Returning ${enrichedCategories.length} enriched categories`);
      return enrichedCategories;
    }
  

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("VenueCategoriesAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    // Extract query parameters from the request URL
    let parentIdFilter: string | null = null;
    let parentIdValue: string | null = null;
    let levelFilter: number | null = null;
    let searchTerm: string | null = null;
    let hierarchical = false;
    let limit = 20; // Default limit
    let offset = 0; // Default offset
    let page: number | null = 1;

    if (_req) {
      const url = new URL(_req.url);
      const parentIdParam = url.searchParams.get('parent_id');
      const hierarchyParam = url.searchParams.get('hierarchy');
      const levelParam = url.searchParams.get('level');
      searchTerm = url.searchParams.get('search');
      
      console.log("DEBUG: Raw URL parameters:", {
        parent_id: parentIdParam,
        hierarchy: hierarchyParam,
        level: levelParam,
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

      // Handle level filtering (supports both direct number and PostgREST eq.N format)
      if (levelParam) {
        let parsedLevel: number;
        
        if (levelParam.startsWith('eq.')) {
          // Handle PostgREST format: eq.1, eq.2, eq.3
          parsedLevel = parseInt(levelParam.substring(3), 10);
        } else {
          // Handle direct number format: 1, 2, 3
          parsedLevel = parseInt(levelParam, 10);
        }
        
        if (!isNaN(parsedLevel) && [1, 2, 3].includes(parsedLevel)) {
          levelFilter = parsedLevel;
        }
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
      levelFilter,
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
            child.name.toLowerCase().includes(searchLower) ||
            (child.children && child.children.some(grandchild =>
              grandchild.name.toLowerCase().includes(searchLower)
            ))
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

    // Handle level-based request (bypasses normal filtering)
    if (levelFilter && !parentIdValue) {
      // Only use level-based filtering when no parent_id is specified
      // When parent_id is also specified, use regular filtering for better debugging
      console.log("DEBUG: Building level-based response for level:", levelFilter);
      
      const levelData = await this.getCategoriesByLevel(client, levelFilter, undefined);
      console.log("DEBUG: getCategoriesByLevel returned:", levelData.length, "items");
      
      // Apply search filter to level data if provided
      let filteredData = levelData;
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        filteredData = levelData.filter(category => 
          category.name.toLowerCase().includes(searchLower)
        );
      }
      
      return ResponseService.success(
        filteredData,
        200,
        {
          level: levelFilter,
          level_name: this.getLevelName(levelFilter),
          total_categories: filteredData.length,
          filters: {
            level: levelFilter,
            parent_id: null,
            search: searchTerm
          }
        },
        ResponseType.API,
      );
    }

    // Add level filter if provided (for regular queries)
    if (levelFilter && !hierarchical) {
      console.log("DEBUG: Adding level filter to regular query:", levelFilter);
      query = query.eq("level", levelFilter);
      countQuery = countQuery.eq("level", levelFilter);
    }

    // Add parent_id filter if provided
    if (parentIdFilter) {
      console.log("DEBUG: Adding parent_id filter to regular query:", parentIdFilter, "value:", parentIdValue);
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
    if (levelFilter) logParams.push(`level: ${levelFilter} (${this.getLevelName(levelFilter)})`);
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
    console.log("DEBUG: Final query filters applied - level:", levelFilter, "parent_id:", parentIdValue);
    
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
        if (data && data.length > 0) {
          console.log("DEBUG: First record sample:", {
            id: data[0].id,
            name: data[0].name,
            level: data[0].level,
            parent_id: data[0].parent_id,
            active: data[0].active
          });
        }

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
              level: levelFilter,
              level_name: levelFilter ? this.getLevelName(levelFilter) : null,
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
              level: levelFilter,
              level_name: levelFilter ? this.getLevelName(levelFilter) : null,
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

    // Validate venue category data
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

    // Validate level-parent consistency
    const consistencyValidation = await this.validateLevelParentConsistency(
      client,
      data.level,
      data.parent_id
    );
    if (!consistencyValidation.isValid) {
      return Promise.resolve(ResponseService.error(
        "Level-parent consistency validation failed",
        "VALIDATION_ERROR",
        400,
        { errors: consistencyValidation.errors },
        ResponseType.API,
      ));
    }

    // Prepare data for insertion (trim strings)
    const venueCategoryData: Record<string, any> = {
      name: data.name.trim(),
      level: data.level,
    };

    // Handle parent_id based on level
    if (data.level === 1) {
      // Level 1 (Parent Categories) should always have parent_id as null
      venueCategoryData.parent_id = null;
    } else {
      // Level 2 and 3 use the provided parent_id
      venueCategoryData.parent_id = data.parent_id || null;
    }

    // Add active flag if provided (default to true if not specified)
    venueCategoryData.active = data.active !== undefined ? this.convertBooleanValue(data.active) : true;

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

    // Get current category data for validation and parent_id handling
    let currentCategory: any = null;
    if (data.level !== undefined || data.parent_id !== undefined) {
      // First, get the current category data to determine what level/parent_id to validate
      const { data: fetchedCategory, error: fetchError } = await client
        .from("venue_categories")
        .select("level, parent_id")
        .eq("id", id)
        .is("deleted_at", null)
        .single();

      if (fetchError || !fetchedCategory) {
        return Promise.resolve(ResponseService.error(
          "Category not found for validation",
          "NOT_FOUND",
          404,
          undefined,
          ResponseType.API,
        ));
      }

      currentCategory = fetchedCategory;

      // Use the updated values or fall back to current values
      const levelToValidate = data.level !== undefined ? data.level : currentCategory.level;
      const parentIdToValidate = data.parent_id !== undefined ? data.parent_id : currentCategory.parent_id;

      // Validate level-parent consistency
      const consistencyValidation = await this.validateLevelParentConsistency(
        client,
        levelToValidate,
        parentIdToValidate
      );
      if (!consistencyValidation.isValid) {
        return Promise.resolve(ResponseService.error(
          "Level-parent consistency validation failed",
          "VALIDATION_ERROR",
          400,
          { errors: consistencyValidation.errors },
          ResponseType.API,
        ));
      }
    }

    // Prepare data for update (only include fields that were sent)
    const venueCategoryData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Only add name field if it was provided in the request
    if (data.name !== undefined) {
      venueCategoryData.name = data.name.trim();
    }

    // Add level if provided
    if (data.level !== undefined) {
      venueCategoryData.level = data.level;
    }

    // Handle parent_id based on level (if level is being updated or current level)
    if (data.parent_id !== undefined || data.level !== undefined) {
      const levelToUse = data.level !== undefined ? data.level : (currentCategory?.level || 1);
      if (levelToUse === 1) {
        // Level 1 (Parent Categories) should always have parent_id as null
        venueCategoryData.parent_id = null;
      } else {
        // Level 2 and 3 use the provided parent_id
        venueCategoryData.parent_id = data.parent_id || null;
      }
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