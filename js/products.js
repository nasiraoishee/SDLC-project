// ============================================
// PRODUCTS.JS - Product Data & Filtering
// Phase 3: Product Listing & Filtering
// ============================================

import { state, saveStateToStorage, updateCartCount } from './app.js';
import { renderCart } from './cart.js';

let allProducts = [];
let filteredProducts = [];

// Initialize products page
document.addEventListener('DOMContentLoaded', async () => {
    // Only run on products page
    if (!window.location.pathname.includes('products.html')) return;
    
    console.log('📦 Initializing products page');
    
    // Load products
    await loadProducts();
    
    // Setup filters
    setupFilters();
    
    // Setup sorting
    setupSorting();
    
    // Handle URL parameters
    handleURLParams();
    
    // Listen for search updates
    document.addEventListener('searchUpdated', (e) => {
        state.searchQuery = e.detail;
        applyFilters();
    });
});

// Load products from JSON
async function loadProducts() {
    const loadingSpinner = document.getElementById('loading-spinner');
    const productsGrid = document.getElementById('products-grid');
    
    if (loadingSpinner) loadingSpinner.style.display = 'block';
    
    try {
        const response = await fetch('js/products.json');
        if (!response.ok) {
            throw new Error('Failed to load products');
        }
        
        const data = await response.json();
        allProducts = data.products;
        filteredProducts = [...allProducts];
        state.products = allProducts;
        
        console.log(`✅ Loaded ${allProducts.length} products`);
        
        // Render products
        renderProducts(filteredProducts);
        
    } catch (error) {
        console.error('❌ Error loading products:', error);
        if (productsGrid) {
            productsGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
                    <p style="color: #e74c3c; font-size: 18px;">Failed to load products</p>
                    <p style="color: #666; margin-top: 10px;">Please try refreshing the page</p>
                </div>
            `;
        }
    } finally {
        if (loadingSpinner) loadingSpinner.style.display = 'none';
    }
}

// Render products to grid
function renderProducts(products) {
    const productsGrid = document.getElementById('products-grid');
    const noProducts = document.getElementById('no-products');
    
    if (!productsGrid) return;
    
    // Clear grid
    productsGrid.innerHTML = '';
    
    // Check if no products
    if (products.length === 0) {
        if (noProducts) noProducts.style.display = 'block';
        return;
    }
    
    if (noProducts) noProducts.style.display = 'none';
    
    // Render each product
    products.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.dataset.productId = product.id;
        
        productCard.innerHTML = `
            <div class="product-image">${product.emoji}</div>
            <div class="product-name">${product.name}</div>
            <div class="product-weight">${product.weight}</div>
            <div class="product-price">₹${product.price.toFixed(2)}</div>
            <button class="btn-add-to-cart" onclick="window.addToCart(${product.id})">
                Add to Cart
            </button>
        `;
        
        productsGrid.appendChild(productCard);
    });
    
    console.log(`✅ Rendered ${products.length} products`);
}

// Setup filter checkboxes
function setupFilters() {
    const filterCheckboxes = document.querySelectorAll('.filter-checkbox');
    const clearFiltersBtn = document.getElementById('clear-filters');
    
    filterCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', applyFilters);
    });
    
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearAllFilters);
    }
}

// Apply all filters
function applyFilters() {
    // Get selected filters
    const selectedCategories = Array.from(document.querySelectorAll('input[name="category"]:checked'))
        .map(cb => cb.value);
    
    const selectedPriceRanges = Array.from(document.querySelectorAll('input[name="price"]:checked'))
        .map(cb => cb.value);
    
    const selectedBrands = Array.from(document.querySelectorAll('input[name="brand"]:checked'))
        .map(cb => cb.value);
    
    // Start with all products
    filteredProducts = [...allProducts];
    
    // Apply category filter
    if (selectedCategories.length > 0) {
        filteredProducts = filteredProducts.filter(product => 
            selectedCategories.includes(product.category)
        );
    }
    
    // Apply price range filter
    if (selectedPriceRanges.length > 0) {
        filteredProducts = filteredProducts.filter(product => {
            return selectedPriceRanges.some(range => {
                if (range === '0-50') return product.price < 50;
                if (range === '50-100') return product.price >= 50 && product.price < 100;
                if (range === '100-200') return product.price >= 100 && product.price < 200;
                if (range === '200-500') return product.price >= 200 && product.price < 500;
                if (range === '500+') return product.price >= 500;
                return true;
            });
        });
    }
    
    // Apply brand filter
    if (selectedBrands.length > 0) {
        filteredProducts = filteredProducts.filter(product => 
            selectedBrands.includes(product.brand.toLowerCase())
        );
    }
    
    // Apply search filter
    if (state.searchQuery) {
        filteredProducts = filteredProducts.filter(product =>
            product.name.toLowerCase().includes(state.searchQuery) ||
            product.category.toLowerCase().includes(state.searchQuery)
        );
    }
    
    // Apply current sorting
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        applySorting(sortSelect.value);
    } else {
        renderProducts(filteredProducts);
    }
    
    console.log(`🔍 Filters applied: ${filteredProducts.length} products`);
}

// Clear all filters
function clearAllFilters() {
    const filterCheckboxes = document.querySelectorAll('.filter-checkbox');
    filterCheckboxes.forEach(checkbox => {
        checkbox.checked = false;
    });
    
    state.searchQuery = '';
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.value = '';
    
    applyFilters();
    console.log('🧹 All filters cleared');
}

// Setup sorting
function setupSorting() {
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            applySorting(e.target.value);
        });
    }
}

// Apply sorting
function applySorting(sortType) {
    let sortedProducts = [...filteredProducts];
    
    switch (sortType) {
        case 'price-low':
            sortedProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            sortedProducts.sort((a, b) => b.price - a.price);
            break;
        case 'name':
            sortedProducts.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'relevance':
        default:
            // Keep original order
            break;
    }
    
    renderProducts(sortedProducts);
    console.log(`📊 Sorted by: ${sortType}`);
}

// Handle URL parameters
function handleURLParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const category = urlParams.get('category');
    const search = urlParams.get('search');
    
    // Update page title
    const categoryTitle = document.getElementById('category-title');
    const currentCategory = document.getElementById('current-category');
    
    if (category) {
        // Check the corresponding category checkbox
        const categoryCheckbox = document.querySelector(`input[name="category"][value="${category}"]`);
        if (categoryCheckbox) {
            categoryCheckbox.checked = true;
        }
        
        // Update title
        const categoryName = getCategoryName(category);
        if (categoryTitle) categoryTitle.textContent = categoryName;
        if (currentCategory) currentCategory.textContent = categoryName;
        
        state.selectedCategory = category;
    }
    
    if (search) {
        state.searchQuery = search.toLowerCase();
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.value = search;
        
        if (categoryTitle) categoryTitle.textContent = `Search results for "${search}"`;
    }
    
    // Apply filters after setting URL params
    applyFilters();
}

// Get category display name
function getCategoryName(category) {
    const categoryNames = {
        'vegetables': 'Vegetables & Fruits',
        'dairy': 'Dairy & Breakfast',
        'snacks': 'Snacks & Munchies',
        'beverages': 'Cold Drinks & Juices',
        'instant': 'Instant & Frozen',
        'bakery': 'Bakery & Biscuits',
        'cleaning': 'Cleaning Essentials',
        'personal': 'Personal Care'
    };
    return categoryNames[category] || 'All Products';
}

// Export for use in other modules
export { allProducts, filteredProducts, renderProducts };
