// ============================================
// CHECKOUT.JS - Checkout Page Logic
// Phase 3: Checkout & Address Management
// ============================================

import { state } from './app.js';
import { getCartSummary } from './cart.js';
import { createCheckoutSession } from './stripe-handler.js';

// Initialize checkout page
document.addEventListener('DOMContentLoaded', () => {
    // Only run on checkout page
    if (!window.location.pathname.includes('checkout.html')) return;
    
    console.log('💳 Initializing checkout page');
    
    // Check if cart is empty
    if (state.cart.length === 0) {
        alert('Your cart is empty! Redirecting to home page...');
        window.location.href = 'index.html';
        return;
    }
    
    // Load cart summary
    loadCartSummary();
    
    // Setup address form
    setupAddressForm();
    
    // Setup place order button
    setupPlaceOrderButton();
    
    // Setup promo code
    setupPromoCode();
});

// Load and display cart summary
function loadCartSummary() {
    const cartSummary = getCartSummary();
    const checkoutCartItems = document.getElementById('checkout-cart-items');
    const itemsTotal = document.getElementById('items-total');
    const handlingCharge = document.getElementById('handling-charge');
    const discountAmount = document.getElementById('discount-amount');
    const grandTotal = document.getElementById('grand-total');
    
    // Render cart items
    if (checkoutCartItems) {
        checkoutCartItems.innerHTML = cartSummary.items.map(item => `
            <div class="cart-item-summary">
                <div>
                    <strong>${item.name}</strong>
                    <div style="font-size: 13px; color: #666;">${item.weight} × ${item.quantity}</div>
                </div>
                <span>₹${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `).join('');
    }
    
    // Update bill details
    if (itemsTotal) itemsTotal.textContent = `₹${cartSummary.subtotal.toFixed(2)}`;
    if (handlingCharge) handlingCharge.textContent = `₹${cartSummary.handlingCharge.toFixed(2)}`;
    if (discountAmount) discountAmount.textContent = `- ₹${cartSummary.discount.toFixed(2)}`;
    if (grandTotal) grandTotal.textContent = `₹${cartSummary.total.toFixed(2)}`;
    
    // Save total to localStorage for success page
    localStorage.setItem('cartTotal', cartSummary.subtotal.toFixed(2));
    
    console.log('✅ Cart summary loaded:', cartSummary);
}

// Setup address form
function setupAddressForm() {
    const btnAddAddress = document.getElementById('btn-add-address');
    const addressForm = document.getElementById('address-form');
    const btnCancelAddress = document.getElementById('btn-cancel-address');
    const newAddressForm = document.getElementById('new-address-form');
    
    // Show address form
    if (btnAddAddress) {
        btnAddAddress.addEventListener('click', () => {
            if (addressForm) {
                addressForm.style.display = 'block';
                addressForm.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }
    
    // Cancel address form
    if (btnCancelAddress) {
        btnCancelAddress.addEventListener('click', () => {
            if (addressForm) {
                addressForm.style.display = 'none';
            }
            if (newAddressForm) {
                newAddressForm.reset();
            }
        });
    }
    
    // Submit new address
    if (newAddressForm) {
        newAddressForm.addEventListener('submit', (e) => {
            e.preventDefault();
            handleAddressSubmit(newAddressForm);
        });
    }
}

// Handle address form submission
function handleAddressSubmit(form) {
    const formData = new FormData(form);
    const addressData = {
        name: formData.get('name'),
        phone: formData.get('phone'),
        addressLine: formData.get('address-line'),
        area: formData.get('area'),
        city: formData.get('city'),
        pincode: formData.get('pincode'),
        state: formData.get('state'),
        type: formData.get('address-type')
    };
    
    console.log('📍 New address submitted:', addressData);
    
    // In a real app, this would save to backend
    // For now, just create a new address card
    addAddressCard(addressData);
    
    // Hide form and reset
    const addressForm = document.getElementById('address-form');
    if (addressForm) addressForm.style.display = 'none';
    form.reset();
    
    // Show success message
    alert('Address added successfully!');
}

// Add new address card to the list
function addAddressCard(addressData) {
    const addressList = document.getElementById('address-list');
    if (!addressList) return;
    
    const typeIcons = {
        'home': '🏠',
        'office': '💼',
        'other': '📍'
    };
    
    const addressCard = document.createElement('label');
    addressCard.className = 'address-card';
    addressCard.innerHTML = `
        <input type="radio" name="address" value="new" class="address-radio">
        <div class="address-content">
            <div class="address-type">${typeIcons[addressData.type]} ${addressData.type.charAt(0).toUpperCase() + addressData.type.slice(1)}</div>
            <div class="address-details">
                <p><strong>${addressData.name}</strong></p>
                <p>${addressData.addressLine}, ${addressData.area}</p>
                <p>${addressData.city}, ${addressData.state} - ${addressData.pincode}</p>
                <p>Phone: ${addressData.phone}</p>
            </div>
            <div class="address-actions">
                <button class="btn-edit" onclick="alert('Edit functionality coming soon!')">Edit</button>
                <button class="btn-delete" onclick="this.closest('.address-card').remove()">Delete</button>
            </div>
        </div>
    `;
    
    addressList.appendChild(addressCard);
    
    // Auto-select the new address
    const radioInput = addressCard.querySelector('input[type="radio"]');
    if (radioInput) radioInput.checked = true;
}

// Setup place order button
function setupPlaceOrderButton() {
    const btnPlaceOrder = document.getElementById('btn-place-order');
    
    if (btnPlaceOrder) {
        btnPlaceOrder.addEventListener('click', async () => {
            await handlePlaceOrder();
        });
    }
}

// Handle place order
async function handlePlaceOrder() {
    const btnPlaceOrder = document.getElementById('btn-place-order');
    
    // Validate address selection
    const selectedAddress = document.querySelector('input[name="address"]:checked');
    if (!selectedAddress) {
        alert('Please select a delivery address');
        return;
    }
    
    // Get selected payment method
    const selectedPayment = document.querySelector('input[name="payment"]:checked');
    if (!selectedPayment) {
        alert('Please select a payment method');
        return;
    }
    
    const paymentMethod = selectedPayment.value;
    
    // Disable button and show loading
    if (btnPlaceOrder) {
        btnPlaceOrder.disabled = true;
        btnPlaceOrder.textContent = 'Processing...';
    }
    
    try {
        if (paymentMethod === 'online') {
            // Stripe payment
            console.log('💳 Processing online payment...');
            await createCheckoutSession();
        } else {
            // Cash on delivery
            console.log('💵 Processing COD order...');
            
            // Simulate order processing
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Clear cart and redirect to success page
            localStorage.removeItem('blinkitCart');
            window.location.href = 'success.html';
        }
    } catch (error) {
        console.error('❌ Error placing order:', error);
        alert('Failed to place order. Please try again.');
        
        // Re-enable button
        if (btnPlaceOrder) {
            btnPlaceOrder.disabled = false;
            btnPlaceOrder.textContent = 'Place Order';
        }
    }
}

// Setup promo code functionality
function setupPromoCode() {
    const btnApplyPromo = document.getElementById('btn-apply-promo');
    const promoInput = document.getElementById('promo-input');
    
    if (btnApplyPromo && promoInput) {
        btnApplyPromo.addEventListener('click', () => {
            const promoCode = promoInput.value.trim().toUpperCase();
            
            if (!promoCode) {
                alert('Please enter a promo code');
                return;
            }
            
            // Check promo code
            applyPromoCode(promoCode);
        });
    }
}

// Apply promo code
function applyPromoCode(code) {
    const validPromoCodes = {
        'BLINKIT10': 10,
        'FIRST20': 20,
        'SAVE50': 50
    };
    
    const discountAmount = validPromoCodes[code];
    
    if (discountAmount) {
        // Apply discount
        const discountElement = document.getElementById('discount-amount');
        const grandTotalElement = document.getElementById('grand-total');
        const itemsTotalElement = document.getElementById('items-total');
        
        if (discountElement && grandTotalElement && itemsTotalElement) {
            const currentTotal = parseFloat(itemsTotalElement.textContent.replace('₹', ''));
            const handlingCharge = 5;
            const newTotal = currentTotal + handlingCharge - discountAmount;
            
            discountElement.textContent = `- ₹${discountAmount.toFixed(2)}`;
            grandTotalElement.textContent = `₹${newTotal.toFixed(2)}`;
            
            alert(`🎉 Promo code applied! You saved ₹${discountAmount}`);
            
            // Disable promo input
            const promoInput = document.getElementById('promo-input');
            const btnApplyPromo = document.getElementById('btn-apply-promo');
            if (promoInput) promoInput.disabled = true;
            if (btnApplyPromo) {
                btnApplyPromo.disabled = true;
                btnApplyPromo.textContent = 'Applied';
            }
        }
    } else {
        alert('❌ Invalid promo code. Try: BLINKIT10, FIRST20, or SAVE50');
    }
}
