// ============================================
// APP.JS - Main Entry Point
// Phase 2: Frontend Architecture
// ============================================

// Global State Management
export const state = {
    cart: [],
    userLocation: null,
    products: [],
    selectedCategory: null,
    searchQuery: '',
    filters: {
        categories: [],
        priceRange: [],
        brands: []
    }
};

// Import modules
import { initCart, renderCart, toggleCartSidebar } from './cart.js';

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Blinkit App Initialized');
    
    // Load cart from localStorage
    loadStateFromStorage();
    
    // Initialize cart functionality
    initCart();
    
    // Set up event listeners
    setupEventListeners();
    
    // Render cart count
    updateCartCount();
    
    // Initialize page-specific functionality
    initializePage();
});

// Load state from localStorage
function loadStateFromStorage() {
    const savedCart = localStorage.getItem('blinkitCart');
    if (savedCart) {
        try {
            state.cart = JSON.parse(savedCart);
            console.log('✅ Cart loaded from localStorage:', state.cart);
        } catch (error) {
            console.error('Error parsing cart from localStorage:', error);
            state.cart = [];
        }
    }
    
    const savedLocation = localStorage.getItem('blinkitLocation');
    if (savedLocation) {
        state.userLocation = savedLocation;
    }
}

// Save state to localStorage
export function saveStateToStorage() {
    localStorage.setItem('blinkitCart', JSON.stringify(state.cart));
    if (state.userLocation) {
        localStorage.setItem('blinkitLocation', state.userLocation);
    }
}

// Setup global event listeners
function setupEventListeners() {
    // Cart toggle button
    const cartToggle = document.getElementById('cart-toggle');
    if (cartToggle) {
        cartToggle.addEventListener('click', () => {
            toggleCartSidebar();
        });
    }
    
    // Close cart button
    const closeCart = document.getElementById('close-cart');
    if (closeCart) {
        closeCart.addEventListener('click', () => {
            toggleCartSidebar();
        });
    }
    
    // Overlay click
    const overlay = document.getElementById('overlay');
    if (overlay) {
        overlay.addEventListener('click', () => {
            toggleCartSidebar();
        });
    }
    
    // Search functionality
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                handleSearch(e.target.value);
            }, 500); // 500ms debounce
        });
    }
    
    // Checkout button in cart
    const checkoutBtn = document.getElementById('btn-checkout');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            if (state.cart.length === 0) {
                alert('Your cart is empty! Add some items first.');
                return;
            }
            window.location.href = 'checkout.html';
        });
    }
    
    // Location selector
    const locationInput = document.querySelector('.location-input');
    if (locationInput) {
        locationInput.addEventListener('change', (e) => {
            state.userLocation = e.target.value;
            saveStateToStorage();
            console.log('📍 Location updated:', state.userLocation);
        });
    }
}

// Handle search with debouncing
function handleSearch(query) {
    state.searchQuery = query.toLowerCase().trim();
    console.log('🔍 Searching for:', state.searchQuery);
    
    // If on products page, filter products
    if (window.location.pathname.includes('products.html')) {
        const event = new CustomEvent('searchUpdated', { detail: state.searchQuery });
        document.dispatchEvent(event);
    } else if (state.searchQuery) {
        // Redirect to products page with search query
        window.location.href = `products.html?search=${encodeURIComponent(state.searchQuery)}`;
    }
}

// Update cart count badge
export function updateCartCount() {
    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
        const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;
        
        // Add pulse animation on update
        cartCount.style.transform = 'scale(1.2)';
        setTimeout(() => {
            cartCount.style.transform = 'scale(1)';
        }, 200);
    }
}

// Initialize page-specific functionality
function initializePage() {
    const path = window.location.pathname;
    
    if (path.includes('index.html') || path.endsWith('/')) {
        // Home page - load trending products
        loadTrendingProducts();
    } else if (path.includes('products.html')) {
        // Products page - handled by products.js
        console.log('📦 Products page detected');
    } else if (path.includes('checkout.html')) {
        // Checkout page - handled by checkout.js
        console.log('💳 Checkout page detected');
    }
}

// Load trending products for home page
async function loadTrendingProducts() {
    const trendingContainer = document.getElementById('trending-products');
    if (!trendingContainer) return;
    
    try {
        // This will be replaced with actual API call
        const response = await fetch('js/products.json');
        const data = await response.json();
        
        state.products = data.products;
        
        // Get trending products (first 8)
        const trendingProducts = data.products.slice(0, 8);
        
        // Render products
        trendingContainer.innerHTML = trendingProducts.map(product => `
            <div class="product-card" data-product-id="${product.id}">
                <div class="product-image">${product.emoji}</div>
                <div class="product-name">${product.name}</div>
                <div class="product-weight">${product.weight}</div>
                <div class="product-price">₹${product.price.toFixed(2)}</div>
                <button class="btn-add-to-cart" onclick="window.addToCart(${product.id})">
                    Add to Cart
                </button>
            </div>
        `).join('');
        
        console.log('✅ Trending products loaded:', trendingProducts.length);
    } catch (error) {
        console.error('❌ Error loading products:', error);
        trendingContainer.innerHTML = '<p>Unable to load products. Please try again.</p>';
    }
}

// Global function to add to cart (called from HTML)
window.addToCart = function(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) {
        console.error('Product not found:', productId);
        showToast('❌ Product not found', 'error');
        return;
    }
    
    // Check if product already in cart
    const existingItem = state.cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
        showToast(`📦 ${product.name} quantity updated!`, 'success');
    } else {
        state.cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            weight: product.weight,
            emoji: product.emoji,
            quantity: 1
        });
        showToast(`✅ ${product.name} added to cart!`, 'success');
    }
    
    // Save to localStorage
    saveStateToStorage();
    
    // Update UI
    updateCartCount();
    renderCart();
    
    // Visual feedback on button
    const button = event.target;
    if (button) {
        button.classList.add('adding');
        button.textContent = 'Added!';
        setTimeout(() => {
            button.classList.remove('adding');
            button.textContent = 'Add to Cart';
        }, 1000);
    }
    
    // Animate cart button
    animateCartButton();
    
    console.log('✅ Added to cart:', product.name);
};

// Show toast notification
function showToast(message, type = 'success') {
    // Remove existing toast if any
    const existingToast = document.querySelector('.toast-notification');
    if (existingToast) {
        existingToast.remove();
    }
    
    // Create toast element
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerHTML = `
        <span>${message}</span>
    `;
    
    // Add to body
    document.body.appendChild(toast);
    
    // Show toast
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    // Hide and remove toast after 3 seconds
    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

// Animate cart button
function animateCartButton() {
    const cartBtn = document.getElementById('cart-toggle');
    if (cartBtn) {
        cartBtn.classList.add('pulse');
        setTimeout(() => {
            cartBtn.classList.remove('pulse');
        }, 300);
    }
}

// Export state for other modules
export { state as default };
