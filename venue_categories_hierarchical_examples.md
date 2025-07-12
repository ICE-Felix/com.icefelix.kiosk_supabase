# Venue Categories Hierarchical API Examples

## Overview
The venue categories API now supports hierarchical display with parent-child relationships, perfect for creating hierarchical checkboxes and tree structures.

## Supported Parameter Formats

### 1. Get Top-Level Categories (Parent Categories)
```bash
GET /functions/v1/venue_categories?parent_id=is.null
```

### 2. Get Subcategories of Specific Parent
```bash
# PostgREST format
GET /functions/v1/venue_categories?parent_id=eq.123e4567-e89b-12d3-a456-426614174000

# Direct UUID format (also supported)
GET /functions/v1/venue_categories?parent_id=123e4567-e89b-12d3-a456-426614174000
```

### 3. Get Full Hierarchical Structure
```bash
GET /functions/v1/venue_categories?hierarchy=true
```

## Response Examples

### Flat Response (Traditional)
```bash
GET /functions/v1/venue_categories?parent_id=is.null
```

**Response:**
```json
{
  "data": [
    {
      "id": "parent-1-uuid",
      "name": "Restaurants",
      "parent_id": null,
      "active": true,
      "level": 0,
      "has_children": true,
      "created_at": "2024-01-01T00:00:00Z"
    },
    {
      "id": "parent-2-uuid", 
      "name": "Entertainment",
      "parent_id": null,
      "active": true,
      "level": 0,
      "has_children": true,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "meta": {
    "pagination": {...},
    "filters": {
      "parent_id": "is.null",
      "search": null,
      "hierarchy": false
    }
  }
}
```

### Hierarchical Response (Nested)
```bash
GET /functions/v1/venue_categories?hierarchy=true
```

**Response:**
```json
{
  "data": [
    {
      "id": "parent-1-uuid",
      "name": "Restaurants",
      "parent_id": null,
      "active": true,
      "level": 0,
      "has_children": true,
      "children": [
        {
          "id": "child-1-uuid",
          "name": "Fast Food",
          "parent_id": "parent-1-uuid",
          "active": true,
          "level": 1,
          "has_children": false,
          "children": []
        },
        {
          "id": "child-2-uuid",
          "name": "Fine Dining",
          "parent_id": "parent-1-uuid", 
          "active": true,
          "level": 1,
          "has_children": true,
          "children": [
            {
              "id": "grandchild-1-uuid",
              "name": "Italian",
              "parent_id": "child-2-uuid",
              "active": true,
              "level": 2,
              "has_children": false,
              "children": []
            }
          ]
        }
      ]
    }
  ],
  "meta": {
    "hierarchical": true,
    "total_categories": 1,
    "filters": {
      "search": null,
      "hierarchy": true
    }
  }
}
```

## Building Hierarchical Checkboxes

### Frontend Implementation Example (React)

```javascript
const CategoryCheckbox = ({ category, selectedIds, onToggle, level = 0 }) => {
  const indentStyle = { marginLeft: `${level * 20}px` };
  
  return (
    <div style={indentStyle}>
      <label>
        <input
          type="checkbox"
          checked={selectedIds.includes(category.id)}
          onChange={() => onToggle(category.id)}
        />
        {category.name}
        {category.has_children && ` (${category.children?.length || 0} subcategories)`}
      </label>
      
      {/* Render children */}
      {category.children && category.children.map(child => (
        <CategoryCheckbox
          key={child.id}
          category={child}
          selectedIds={selectedIds}
          onToggle={onToggle}
          level={level + 1}
        />
      ))}
    </div>
  );
};

// Usage
const CategorySelector = () => {
  const [categories, setCategories] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    // Fetch hierarchical data
    fetch('/functions/v1/venue_categories?hierarchy=true')
      .then(res => res.json())
      .then(data => setCategories(data.data));
  }, []);

  const handleToggle = (categoryId) => {
    setSelectedIds(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  return (
    <div>
      <h3>Select Categories</h3>
      {categories.map(category => (
        <CategoryCheckbox
          key={category.id}
          category={category}
          selectedIds={selectedIds}
          onToggle={handleToggle}
        />
      ))}
    </div>
  );
};
```

## API Usage Patterns

### 1. Load-on-Demand (Lazy Loading)
```javascript
// First, load top-level categories
const topLevel = await fetch('/functions/v1/venue_categories?parent_id=is.null');

// Then, load children when parent is expanded
const children = await fetch(`/functions/v1/venue_categories?parent_id=eq.${parentId}`);
```

### 2. Full Hierarchy (All at Once)
```javascript
// Load complete tree structure
const fullTree = await fetch('/functions/v1/venue_categories?hierarchy=true');
```

### 3. Search within Hierarchy
```javascript
// Search with hierarchy maintained
const searchResults = await fetch('/functions/v1/venue_categories?hierarchy=true&search=restaurant');
```

## Use Cases

### ✅ Perfect For:
- **Hierarchical Checkboxes** - Multi-level category selection
- **Tree Views** - Expandable/collapsible category trees  
- **Navigation Menus** - Multi-level category menus
- **Filter Panels** - Nested category filters
- **Admin Interfaces** - Category management with parent-child relationships

### 🎯 Examples:
- Venue type selection (Restaurant → Fast Food → Burgers)
- Location categories (Country → State → City)
- Product categories (Electronics → Computers → Laptops)
- Service categories (Health → Medical → Specialists)

## Parameter Summary

| Parameter | Value | Description | Example |
|-----------|-------|-------------|---------|
| `parent_id` | `is.null` | Top-level categories only | `?parent_id=is.null` |
| `parent_id` | `eq.{uuid}` | Children of specific parent | `?parent_id=eq.123e4567...` |
| `parent_id` | `{uuid}` | Children of specific parent (direct) | `?parent_id=123e4567...` |
| `hierarchy` | `true` or `1` | Full nested structure | `?hierarchy=true` |
| `search` | `{term}` | Search within categories | `?search=restaurant` |

## Benefits

1. **Flexible Querying** - Support for both PostgREST and direct formats
2. **Hierarchical Structure** - Proper parent-child relationships with nesting
3. **Level Indicators** - `level` field shows depth in hierarchy
4. **Children Info** - `has_children` and `children` fields for UI logic
5. **Search Integration** - Search works across hierarchical data
6. **Performance Options** - Choose between lazy loading vs full tree loading

This implementation provides everything needed for building rich hierarchical user interfaces while maintaining API flexibility and performance. 