# Venue Categories Three-Level Hierarchy API

## Overview
The VenueCategoriesApiController has been updated to support a three-level hierarchy system for venue categories:

- **Level 1**: Parent Categories (e.g., "Ateliere si cursuri", "Restaurante") 
- **Level 2**: Subcategories (e.g., "Limbi", "Arte" under "Ateliere si cursuri")
- **Level 3**: Filter Options (e.g., "Engleza", "Franceza", "Germana" under "Limbi")

## Database Schema
```sql
venue_categories:
- id (UUID, primary key)
- name (string, category/subcategory/filter name)
- parent_id (UUID, references venue_categories.id, nullable)
- level (integer: 1=parent, 2=subcategory, 3=filter)
- active (boolean)
- created_at, updated_at, deleted_at (timestamps)
```

## Sample Data Structure
```sql
-- Level 1: Parent Categories
INSERT INTO venue_categories (id, name, parent_id, level, active) VALUES
('11111111-1111-1111-1111-111111111111', 'Ateliere si cursuri', NULL, 1, true),
('22222222-2222-2222-2222-222222222222', 'Restaurante', NULL, 1, true);

-- Level 2: Subcategories  
INSERT INTO venue_categories (id, name, parent_id, level, active) VALUES
('33333333-3333-3333-3333-333333333333', 'Limbi', '11111111-1111-1111-1111-111111111111', 2, true),
('44444444-4444-4444-4444-444444444444', 'Arte', '11111111-1111-1111-1111-111111111111', 2, true);

-- Level 3: Filter Options
INSERT INTO venue_categories (id, name, parent_id, level, active) VALUES
('55555555-5555-5555-5555-555555555555', 'Engleza', '33333333-3333-3333-3333-333333333333', 3, true),
('66666666-6666-6666-6666-666666666666', 'Franceza', '33333333-3333-3333-3333-333333333333', 3, true),
('77777777-7777-7777-7777-777777777777', 'Germana', '33333333-3333-3333-3333-333333333333', 3, true);
```

## API Usage Examples

### 1. Creating Categories

#### Create a Level 1 Parent Category
```json
POST /functions/v1/venue_categories
{
  "name": "Ateliere si cursuri",
  "level": 1,
  "active": true
  // Note: parent_id is automatically set to null for level 1 categories
}
```

**Alternative (explicitly setting parent_id to null):**
```json
POST /functions/v1/venue_categories
{
  "name": "Ateliere si cursuri",
  "parent_id": null,
  "level": 1,
  "active": true
}
```

#### Create a Level 2 Subcategory
```json
POST /functions/v1/venue_categories
{
  "name": "Limbi",
  "parent_id": "11111111-1111-1111-1111-111111111111",
  "level": 2,
  "active": true
}
```

#### Create a Level 3 Filter Option
```json
POST /functions/v1/venue_categories
{
  "name": "Engleza",
  "parent_id": "33333333-3333-3333-3333-333333333333",
  "level": 3,
  "active": true
}
```

### 2. Fetching Categories

#### Get All Categories with Full Hierarchy
```bash
GET /functions/v1/venue_categories?hierarchy=true
```
Returns a nested structure with all three levels.

#### Get Categories by Level
```bash
# Get all Level 1 (Parent) categories - Direct format
GET /functions/v1/venue_categories?level=1

# Get all Level 1 (Parent) categories - PostgREST format
GET /functions/v1/venue_categories?level=eq.1

# Get all Level 2 (Subcategories) for a specific parent
GET /functions/v1/venue_categories?level=eq.2&parent_id=11111111-1111-1111-1111-111111111111

# Get all Level 3 (Filter Options) for a specific subcategory
GET /functions/v1/venue_categories?level=eq.3&parent_id=33333333-3333-3333-3333-333333333333
```

#### Get Categories by Parent ID (Traditional)
```bash
# Get all direct children of a category
GET /functions/v1/venue_categories?parent_id=11111111-1111-1111-1111-111111111111

# Get only root categories (no parent)
GET /functions/v1/venue_categories?parent_id=is.null
```

#### Search Categories
```bash
# Search across all levels
GET /functions/v1/venue_categories?search=limbi

# Search within a specific level
GET /functions/v1/venue_categories?level=2&search=arte

# Search within hierarchy view
GET /functions/v1/venue_categories?hierarchy=true&search=engleza
```

### 3. PostgREST-Style API Usage

The API supports PostgREST-style filtering syntax for better integration with Supabase's standard query patterns:

```bash
# Get Level 1 (Parent) categories
GET /functions/v1/venue_categories?level=eq.1

# Get Level 2 (Subcategories) categories  
GET /functions/v1/venue_categories?level=eq.2

# Get Level 3 (Filter Options) categories
GET /functions/v1/venue_categories?level=eq.3

# Combine with parent_id filtering
GET /functions/v1/venue_categories?level=eq.2&parent_id=eq.11111111-1111-1111-1111-111111111111

# Get root categories (no parent)
GET /functions/v1/venue_categories?parent_id=is.null&level=eq.1

# Search within a specific level
GET /functions/v1/venue_categories?level=eq.2&search=limbi
```

### 4. Updating Categories

#### Update Category Name
```json
PUT /functions/v1/venue_categories/{id}
{
  "name": "Updated Category Name"
}
```

#### Edit a Parent Category (Level 1)
```json
PUT /functions/v1/venue_categories/{id}
{
  "name": "Updated Parent Category Name",
  "level": 1,
  "active": true
  // Note: parent_id is automatically set to null for level 1 categories
}
```

#### Move Category to Different Parent (with level validation)
```json
PUT /functions/v1/venue_categories/{id}
{
  "parent_id": "new-parent-uuid",
  "level": 2
}
```

#### Change Active Status  
```json
PUT /functions/v1/venue_categories/{id}
{
  "active": false
}
```

### 5. Response Format

#### Enriched Category Response

**Level 2 (Subcategory) Response:**
```json
{
  "id": "33333333-3333-3333-3333-333333333333",
  "name": "Limbi",
  "parent_id": "11111111-1111-1111-1111-111111111111",
  "level": 2,
  "active": true,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z",
  "parent_name": "Ateliere si cursuri",
  "level_name": "Subcategory",
  "full_path": "Ateliere si cursuri -> Limbi",
  "has_children": true
}
```

**Level 3 (Filter Option) Response:**
```json
{
  "id": "55555555-5555-5555-5555-555555555555",
  "name": "Engleza",
  "parent_id": "33333333-3333-3333-3333-333333333333",
  "level": 3,
  "active": true,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z",
  "level_name": "Filter Option",
  "full_path": "Ateliere si cursuri -> Limbi -> Engleza",
  "has_children": false
}
```

**Note:** `parent_name` is only populated for Level 2 (Subcategories) to show their Level 1 parent. Level 1 (Parent Categories) and Level 3 (Filter Options) do not have `parent_name` field.

#### Hierarchical Response
```json
[
  {
    "id": "11111111-1111-1111-1111-111111111111",
    "name": "Ateliere si cursuri",
    "level": 1,
    "level_name": "Parent Category",
    "children": [
      {
        "id": "33333333-3333-3333-3333-333333333333",
        "name": "Limbi",
        "level": 2,
        "level_name": "Subcategory",
        "children": [
          {
            "id": "55555555-5555-5555-5555-555555555555",
            "name": "Engleza",
            "level": 3,
            "level_name": "Filter Option"
          }
        ]
      }
    ]
  }
]
```

## Validation Rules

### Level-Parent Consistency
- **Level 1**: Cannot have a parent_id (automatically set to null)
- **Level 2**: Must have a parent_id that references a Level 1 category
- **Level 3**: Must have a parent_id that references a Level 2 category

**Note:** When creating or editing Level 1 (Parent) categories, you can either:
1. Omit the `parent_id` field entirely - it will be automatically set to `null`
2. Explicitly set `parent_id: null` - both approaches work the same way

### Field Validation
- **name**: Required, non-empty string
- **level**: Required, must be 1, 2, or 3
- **parent_id**: Valid UUID or null (depending on level)
- **active**: Boolean, string ('1'/'0'), or number (1/0)

## Error Handling

### Common Validation Errors
```json
{
  "error": "Level-parent consistency validation failed",
  "errors": [
    "Level 1 (Parent Category) cannot have a parent_id",
    "Level 3 (Filter Option) can only have a Level 2 (Subcategory) parent"
  ]
}
```

## Query Parameters Summary

| Parameter | Description | Example |
|-----------|-------------|---------|
| `hierarchy` | Get nested hierarchy structure | `?hierarchy=true` |
| `level` | Filter by level (1, 2, or 3) | `?level=2` or `?level=eq.2` |
| `parent_id` | Filter by parent category | `?parent_id=uuid` or `?parent_id=is.null` |
| `search` | Search category names | `?search=limbi` |
| `limit` | Pagination limit (max 100) | `?limit=20` |
| `offset` | Pagination offset | `?offset=40` |
| `page` | Page number (alternative to offset) | `?page=2` |

## Best Practices

1. **Always specify level** when creating categories to ensure proper hierarchy
2. **Use hierarchy=true** for navigation menus and category trees
3. **Use level filtering** for step-by-step category selection UIs
4. **Include full_path** in responses for breadcrumb navigation
5. **Check has_children** to determine if expand/collapse UI is needed
6. **Validate level-parent consistency** before allowing category moves
7. **Set active=false** instead of deleting categories to maintain referential integrity

## Frontend Integration Examples

### Category Selector Component
```javascript
// Get parent categories for first dropdown
fetch('/functions/v1/venue_categories?level=1&active=true')

// Get subcategories when parent is selected  
fetch(`/functions/v1/venue_categories?level=2&parent_id=${parentId}&active=true`)

// Get filter options when subcategory is selected
fetch(`/functions/v1/venue_categories?level=3&parent_id=${subcategoryId}&active=true`)
```

### Navigation Tree
```javascript
// Get full hierarchy for navigation
fetch('/functions/v1/venue_categories?hierarchy=true&active=true')
```

### Breadcrumb Navigation
The `full_path` field provides ready-to-use breadcrumb text:
```javascript
// Response includes: "full_path": "Ateliere si cursuri -> Limbi -> Engleza"
const breadcrumbs = category.full_path.split(' -> ');
```