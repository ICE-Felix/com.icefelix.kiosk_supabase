import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";

// Define resource data interface
interface VenueCategoriesData {
  name: string;
  [key: string]: unknown;
}

export class VenueCategoriesWebController extends Controller<VenueCategoriesData> {
  // Core Web methods
  override get(id?: string, _req?: Request): Promise<Response> {
    this.logAction('VenueCategoriesWeb GET', { id });
    
    if (id) {
      console.log(`Web: Fetching venue category with id: ${id}`);
      // Web-specific resource retrieval logic, possibly returning HTML
      return Promise.resolve(ResponseService.success({ 
        id, 
        data: "Venue Category Web Resource data", 
        html: "<div>Venue Category Resource Details</div>" 
      },
      200,
      undefined,
      ResponseType.WEB
      ));
    }
    
    console.log("Web: Fetching all venue categories");
    // Web-specific resources retrieval logic
    return Promise.resolve(ResponseService.success({ 
      resources: ["Venue_Category_Web_Resource1", "Venue_Category_Web_Resource2"], 
      html: "<ul><li>Venue Category Resource 1</li><li>Venue Category Resource 2</li></ul>" 
    },
    200,
    undefined,
    ResponseType.WEB
    ));
  }
  
  override post(data: VenueCategoriesData, _req?: Request): Promise<Response> {
    this.logAction('VenueCategoriesWeb POST', { data });
    console.log("Web POST data:", data);
    
    // Validate required fields
    if (!data.requiredField) {    
      console.log("Missing required field in data:", data);
      return Promise.resolve(ResponseService.error(
        "Missing required field",
        "MISSING_FIELD",
        400,
        { field: "requiredField" },
        ResponseType.WEB
      ));
    }

    console.log("Web: Creating new venue category", data);
    // Web-specific resource creation logic
    return Promise.resolve(ResponseService.created(
      { ...data, redirect: "/venue_categories" },
      "new-venue-category-web-id",
      ResponseType.WEB
    ));
  }
  
  override put(id: string, data: VenueCategoriesData, _req?: Request): Promise<Response> {
    this.logAction('VenueCategoriesWeb PUT', { id, data });
    
    console.log(`Web: Updating venue category with id: ${id}`);
    // Web-specific resource update logic
    return Promise.resolve(ResponseService.success({ 
      ...data, 
      id, 
      updated: true,
      redirect: `/venue_categories/${id}`
    },
    200,
    undefined,
    ResponseType.WEB
    ));
  }
  
  override delete(id: string, _req?: Request): Promise<Response> {
      this.logAction('VenueCategoriesWeb DELETE', { id });
    
    console.log(`Web: Deleting venue category with id: ${id}`);
    // Web-specific resource deletion logic
    return Promise.resolve(ResponseService.success({ 
      deleted: true, 
      id, 
      redirect: "/venue_categories",
      message: "Venue category deleted successfully"
    },
    200,
    undefined,
    ResponseType.WEB
    ));
  }
} 