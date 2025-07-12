# Venue Categories Filtering Implementation

## Overview
Enhanced the venue categories Edge Function with comprehensive filtering capabilities, specifically adding support for `parent_id` filtering including the ability to query top-level categories where `parent_id IS NULL`.

## Key Features Implemented

### 1. Parent ID Filtering
- **URL**: `functions/v1/venue_categories?parent_id=is.null`
- **SQL Equivalent**: `SELECT * FROM venue_categories WHERE parent_id IS NULL`
- **Purpose**: Retrieve only top-level categories (categories without a parent)

### 2. Search Functionality
- **URL**: `functions/v1/venue_categories?search=restaurant`
- **SQL Equivalent**: `SELECT * FROM venue_categories WHERE name ILIKE '%restaurant%'`
- **Purpose**: Search categories by name (case-insensitive)

### 3. Pagination Support
- **URL**: `functions/v1/venue_categories?limit=10&page=2`
- **Purpose**: Paginate through results with customizable page sizes

### 4. Combined Filters
- **URL**: `functions/v1/venue_categories?parent_id=is.null&search=food&limit=5`
- **Purpose**: Apply multiple filters simultaneously

## Implementation Details

### Changes Made to VenueCategoriesApiController.ts

#### 1. Added URL Parameter Parsing
```typescript
// Extract query parameters from the request URL
let parentIdFilter: string | null = null;
let searchTerm: string | null = null;
let limit = 20; // Default limit
let offset = 0; // Default offset
let page: number | null = 1;
```

#### 2. Enhanced GET Method
- Added support for parsing multiple query parameters
- Implemented filtering logic for `parent_id` and search terms
- Added pagination with both `offset` and `page` parameter support
- Added response metadata including pagination info and applied filters

#### 3. Filtering Logic
```typescript
// Add parent_id filter if provided
if (parentIdFilter) {
  if (parentIdFilter === 'is.null') {
    query = query.is("parent_id", null);
    countQuery = countQuery.is("parent_id", null);
  } else {
    query = query.eq("parent_id", parentIdFilter);
    countQuery = countQuery.eq("parent_id", parentIdFilter);
  }
}

// Add search filter if provided
if (searchTerm) {
  const searchPattern = `%${searchTerm}%`;
  query = query.ilike("name", searchPattern);
  countQuery = countQuery.ilike("name", searchPattern);
}
```

#### 4. Enhanced Validation
- Added UUID validation for `parent_id` field
- Added validation for `active` boolean field
- Enhanced both create and update validation methods

#### 5. Enhanced POST and PUT Methods
- Added support for `parent_id` field in creation and updates
- Added support for `active` field in creation and updates
- Improved data handling for optional fields

## API Usage Examples

### Get All Categories
```bash
GET /functions/v1/venue_categories
```

### Get Top-Level Categories Only
```bash
GET /functions/v1/venue_categories?parent_id=is.null
```

### Get Categories with Specific Parent
```bash
GET /functions/v1/venue_categories?parent_id=123e4567-e89b-12d3-a456-426614174000
```

### Search Categories
```bash
GET /functions/v1/venue_categories?search=restaurant
```

### Combined Filters with Pagination
```bash
GET /functions/v1/venue_categories?parent_id=is.null&search=food&limit=10&page=1
```

## Response Format

The API now returns enriched responses with pagination metadata:

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Category Name",
      "parent_id": null,
      "active": true,
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z",
      "deleted_at": null,
      "parent_name": null
    }
  ],
  "meta": {
    "pagination": {
      "total": 10,
      "limit": 20,
      "offset": 0,
      "page": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrevious": false
    },
    "filters": {
      "parent_id": "is.null",
      "search": null
    }
  }
}
```

## Query Parameters

| Parameter | Description | Example |
|-----------|-------------|---------|
| `parent_id` | Filter by parent category ID | `is.null` or `uuid` |
| `search` | Search categories by name | `restaurant` |
| `limit` | Number of results per page (max 100) | `10` |
| `offset` | Number of results to skip | `20` |
| `page` | Page number (alternative to offset) | `2` |

## Special Values

- `parent_id=is.null` - Returns categories where parent_id IS NULL (top-level categories)
- `parent_id=<uuid>` - Returns categories with the specified parent_id

## Testing

A test script has been created at `test_venue_categories_filter.sh` that demonstrates:
- All filtering options
- Sample curl commands
- Expected response formats
- Query parameter combinations

## Benefits

1. **Hierarchical Navigation**: Easy retrieval of top-level categories vs subcategories
2. **Search Capability**: Find categories by name across the entire hierarchy
3. **Scalability**: Pagination prevents large result sets from overwhelming the API
4. **Flexibility**: Multiple filters can be combined for precise queries
5. **Metadata**: Response includes pagination and filter information for frontend implementation

## Database Schema Assumptions

The implementation assumes the `venue_categories` table has the following structure:
- `id` (UUID, Primary Key)
- `name` (VARCHAR, Required)
- `parent_id` (UUID, Optional, Foreign Key to venue_categories.id)
- `active` (BOOLEAN, Optional)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)
- `deleted_at` (TIMESTAMP, for soft deletes)

## Next Steps

1. Test the API with your actual database
2. Update the Supabase URL and API key in the test script
3. Verify that the database schema matches the expected structure
4. Consider adding additional indexes on `parent_id` and `name` columns for better performance
5. Test with hierarchical data to ensure the filtering works correctly

This implementation provides a robust foundation for hierarchical category management with comprehensive filtering capabilities. 