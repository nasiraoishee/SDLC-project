// ============================================
// CART.JS - Cart Management Logic
// Phase 3: Cart Logic with localStorage
// ============================================

import { state, saveStateToStorage, updateCartCount } from './app.js';

// Initialize cart
export function initCart() {
    renderCart();
    console.log('🛒 Cart initialized');
}

// Toggle cart sidebar
export function toggleCartSidebar() {
    const cartSidebar = document.getElementById('cart-sidebar');
    const overlay = document.getElementById('overlay');
    
    if (cartSidebar && overlay) {
        cartSidebar.classList.toggle('active');
        overlay.classList.toggle('active');
        
        // Prevent body scroll when cart is open
        if (cartSidebar.classList.contains('active')) {
            document.body.style.overflow = 'hidden';
            renderCart(); // Refresh cart content
        } else {
            document.body.style.overflow = '';
        }
    }
}

// Render cart items
export function renderCart() {
    const cartItemsContainer = document.getElementById('cart-items');
    const totalAmountElement = document.getElementById('total-amount');
    
    if (!cartItemsContainer) return;
    
    // Clear existing items
    cartItemsContainer.innerHTML = '';
    
    // Check if cart is empty
    if (state.cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div style="text-align: center; padding: 40px 20px; color: #666;">
                <div style="font-size: 60px; margin-bottom: 15px;">🛒</div>
                <p style="font-size: 16px; margin-bottom: 10px;">Your cart is empty</p>
                <p style="font-size: 14px;">Add items to get started!</p>
            </div>
        `;
        if (totalAmountElement) {
            totalAmountElement.textContent = '₹0.00';
        }
        return;
    }
    
    // Render cart items
    state.cart.forEach(item => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.dataset.itemId = item.id; // Add data attribute for animation targeting
        cartItem.innerHTML = `
            <div class="cart-item-image">${item.emoji || '📦'}</div>
            <div class="cart-item-details">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-weight">${item.weight}</div>
                <div class="cart-item-price">₹${(item.price * item.quantity).toFixed(2)}</div>
                <div class="cart-item-actions">
                    <button class="qty-btn" onclick="window.decreaseQuantity(${item.id})">−</button>
                    <span class="qty-display">${item.quantity}</span>
                    <button class="qty-btn" onclick="window.increaseQuantity(${item.id})">+</button>
                    <button class="btn-remove" onclick="window.removeFromCart(${item.id})">Remove</button>
                </div>
            </div>
        `;
        cartItemsContainer.appendChild(cartItem);
    });
    
    // Calculate and display total
    const total = calculateTotal();
    if (totalAmountElement) {
        totalAmountElement.textContent = `₹${total.toFixed(2)}`;
    }
    
    // Update cart count
    updateCartCount();
}

// Calculate cart total
export function calculateTotal() {
    return state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

// Increase quantity
window.increaseQuantity = function(productId) {
    const item = state.cart.find(item => item.id === productId);
    if (item) {
        item.quantity += 1;
        saveStateToStorage();
        renderCart();
        console.log(`➕ Increased quantity for: ${item.name}`);
    }
};

// Decrease quantity
window.decreaseQuantity = function(productId) {
    const item = state.cart.find(item => item.id === productId);
    if (item) {
        if (item.quantity > 1) {
            item.quantity -= 1;
            saveStateToStorage();
            renderCart();
            console.log(`➖ Decreased quantity for: ${item.name}`);
        } else {
            // If quantity is 1, remove the item
            window.removeFromCart(productId);
        }
    }
};

// Remove item from cart
window.removeFromCart = function(productId) {
    const itemIndex = state.cart.findIndex(item => item.id === productId);
    if (itemIndex > -1) {
        const removedItem = state.cart[itemIndex];
        
        // Add removing animation
        const cartItemElement = document.querySelector(`[data-item-id="${productId}"]`);
        if (cartItemElement) {
            cartItemElement.classList.add('removing');
            setTimeout(() => {
                // Remove from array
                state.cart.splice(itemIndex, 1);
                saveStateToStorage();
                renderCart();
                showToast(`🗑️ ${removedItem.name} removed from cart`, 'info');
                console.log(`🗑️ Removed from cart: ${removedItem.name}`);
            }, 300);
        } else {
            // Fallback if element not found
            state.cart.splice(itemIndex, 1);
            saveStateToStorage();
            renderCart();
            showToast(`🗑️ ${removedItem.name} removed from cart`, 'info');
        }
    }
};

// Show toast notification (import from app.js or define here)
function showToast(message, type = 'success') {
    const existingToast = document.querySelector('.toast-notification');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerHTML = `<span>${message}</span>`;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Clear entire cart
export function clearCart() {
    state.cart = [];
    saveStateToStorage();
    renderCart();
    console.log('🗑️ Cart cleared');
}

// Get cart item count
export function getCartItemCount() {
    return state.cart.reduce((sum, item) => sum + item.quantity, 0);
}

// Get cart summary for checkout
export function getCartSummary() {
    const subtotal = calculateTotal();
    const deliveryFee = 0; // Free delivery
    const handlingCharge = 5;
    const discount = 0;
    const total = subtotal + deliveryFee + handlingCharge - discount;
    
    return {
        items: state.cart,
        subtotal,
        deliveryFee,
        handlingCharge,
        discount,
        total
    };
}
